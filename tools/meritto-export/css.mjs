// Minimal CSS parser/transformer for the static export.
// Handles minified output from Tailwind v4 / lightningcss and Bootstrap.

const BLOCK_AT = new Set(["media", "supports", "layer", "container", "scope", "starting-style", "document"]);

/** Index of the "}" that closes the block whose "{" is at i (i points at "{"). */
function matchBrace(s, i) {
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === "\\") j++;
    else if (c === '"' || c === "'") j = skipString(s, j);
    else if (c === "/" && s[j + 1] === "*") j = s.indexOf("*/", j + 2) + 1;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return j;
  }
  throw new Error("Unbalanced braces at " + i);
}
function skipString(s, i) {
  const q = s[i];
  for (let j = i + 1; j < s.length; j++) {
    if (s[j] === "\\") j++;
    else if (s[j] === q) return j;
  }
  return s.length;
}

export function parse(s) {
  const nodes = [];
  let i = 0;
  while (i < s.length) {
    // skip whitespace / comments
    if (/\s/.test(s[i])) { i++; continue; }
    if (s[i] === "/" && s[i + 1] === "*") { i = s.indexOf("*/", i + 2) + 2; continue; }
    // read prelude
    let j = i, paren = 0;
    for (; j < s.length; j++) {
      const c = s[j];
      if (c === "\\") j++;
      else if (c === '"' || c === "'") j = skipString(s, j);
      else if (c === "(") paren++;
      else if (c === ")") paren--;
      else if (paren === 0 && (c === "{" || c === ";")) break;
    }
    const prelude = s.slice(i, j).trim();
    if (s[j] === ";" || j >= s.length) {
      if (prelude) nodes.push({ type: "stmt", text: prelude });
      i = j + 1;
      continue;
    }
    const end = matchBrace(s, j);
    const body = s.slice(j + 1, end);
    if (prelude.startsWith("@")) {
      const name = prelude.slice(1).split(/[\s(]/)[0].toLowerCase();
      if (BLOCK_AT.has(name)) nodes.push({ type: "at", name, prelude, children: parse(body) });
      else nodes.push({ type: "raw", prelude, body });
    } else nodes.push({ type: "rule", sel: prelude, body });
    i = end + 1;
  }
  return nodes;
}

export function stringify(nodes) {
  return nodes
    .map((n) => {
      if (n.type === "stmt") return n.text + ";";
      if (n.type === "raw") return `${n.prelude}{${n.body}}`;
      if (n.type === "rule") return `${n.sel}{${n.body}}`;
      const inner = stringify(n.children);
      return inner ? `${n.prelude}{${inner}}` : "";
    })
    .join("");
}

/** Split at top-level occurrences of `sep` (outside (), [] and strings). */
export function splitTop(s, test) {
  const out = [];
  let depth = 0, last = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") i = skipString(s, i);
    else if (c === "\\") i++;
    else if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (depth === 0 && test(c, i)) {
      out.push(s.slice(last, i));
      last = i + 1;
    }
  }
  out.push(s.slice(last));
  return out;
}

/** Drop @layer wrappers (keeping their content in place) and @layer order statements. */
export function flattenLayers(nodes) {
  const out = [];
  for (const n of nodes) {
    if (n.type === "stmt" && /^@layer\b/.test(n.text)) continue;
    if (n.type === "at" && n.name === "layer") out.push(...flattenLayers(n.children));
    else if (n.type === "at") out.push({ ...n, children: flattenLayers(n.children) });
    else out.push(n);
  }
  return out;
}

export function walkRules(nodes, fn) {
  for (const n of nodes) {
    if (n.type === "rule") fn(n);
    else if (n.type === "at") walkRules(n.children, fn);
  }
}

/** Remove rules whose selectors become empty after `keepSel` filtering. */
export function filterSelectors(nodes, keepSel) {
  const out = [];
  for (const n of nodes) {
    if (n.type === "rule") {
      const parts = splitTop(n.sel, (c) => c === ",").filter((p) => keepSel(p.trim()));
      if (parts.length) out.push({ ...n, sel: parts.join(",") });
    } else if (n.type === "at") {
      const children = filterSelectors(n.children, keepSel);
      if (children.length) out.push({ ...n, children });
    } else out.push(n);
  }
  return out;
}

const ESC = /\\([0-9a-fA-F]{1,6}\s?|[\s\S])/g;
export const unescapeIdent = (s) => s.replace(ESC, (_, e) => (/^[0-9a-fA-F]/.test(e) && e.length > 1 ? String.fromCodePoint(parseInt(e, 16)) : e.length === 1 ? e : String.fromCodePoint(parseInt(e, 16))));

/** Class names referenced by a selector (unescaped). */
export function selectorClasses(sel) {
  const out = [];
  // ignore attribute selectors and strings
  // (escaped "\[" … "\]" belong to class names like lg:grid-cols-[…], not attribute selectors)
  const clean = sel.replace(/(?<!\\)\[(?:[^\]\\]|\\.)*\]/g, "[]");
  for (const m of clean.matchAll(/\.((?:[\w-]|\\[0-9a-fA-F]{1,6}\s?|\\[\s\S])+)/g)) {
    if (/^\d/.test(m[1])) continue; // numbers like 0.5 inside :nth-child etc.
    out.push(unescapeIdent(m[1]));
  }
  return out;
}

/**
 * Scope one selector to `scope` and keep it off `exclude` (an element and its subtree):
 *   ".a .b::before"  →  "#lp .a .b:not(:where(#x,#x *))::before"
 * Selectors for :root / :host / html / body stay global.
 */
export function scopeSelector(sel, scope, exclude) {
  const s = sel.trim();
  if (/^(?::root|:host|html|body)(?=$|[\s:.\[>+~,(])/.test(s)) return s;
  const not = exclude ? `:not(:where(${exclude},${exclude} *))` : "";
  // last compound = after the last top-level combinator
  let lastComb = -1, depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "\\") { i++; continue; }
    if (c === '"' || c === "'") { i = skipString(s, i); continue; }
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (depth === 0 && (c === " " || c === ">" || c === "+" || c === "~")) lastComb = i;
  }
  const head = s.slice(0, lastComb + 1);
  let tail = s.slice(lastComb + 1);
  // pseudo-element in the last compound (outside parentheses)
  let pe = -1;
  depth = 0;
  for (let i = 0; i < tail.length; i++) {
    const c = tail[i];
    if (c === "\\") { i++; continue; }
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (depth === 0 && c === ":" && (tail[i + 1] === ":" || /^:(before|after|first-line|first-letter)\b/.test(tail.slice(i)))) { pe = i; break; }
  }
  if (not) tail = pe >= 0 ? tail.slice(0, pe) + not + tail.slice(pe) : tail + not;
  return `${scope} ${head}${tail}`;
}

export function scopeRules(nodes, scope, exclude) {
  walkRules(nodes, (r) => {
    // keyframe steps are inside "raw" nodes, so only real rules reach here
    r.sel = splitTop(r.sel, (c) => c === ",").map((p) => scopeSelector(p, scope, exclude)).join(",");
  });
  return nodes;
}

/**
 * For Bootstrap: put everything under `scope`; html/body/:root rules apply to the scope element itself.
 * Pass scope as ":where(#id)" to keep Bootstrap's own specificity (so Meritto's form CSS can still override it).
 */
export function scopeAllTo(nodes, scope) {
  walkRules(nodes, (r) => {
    r.sel = splitTop(r.sel, (c) => c === ",")
      .map((p) => {
        const s = p.trim();
        const m = s.match(/^(?::root|html|body)(.*)$/);
        if (m) return `${scope}${m[1]}`;
        return `${scope} ${s}`;
      })
      .join(",");
  });
  return nodes;
}
