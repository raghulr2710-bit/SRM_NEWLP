// Static export of a landing page for Meritto hosting.
//
//   1. npx next build                (from the repo root)
//   2. node tools/meritto-export/build.mjs ramapuram
//   Course content only (preserves the existing HTML and uploaded assets):
//      node tools/meritto-export/build.mjs ramapuram --courses-only
//
// Output: tools/meritto-export/out/<route>/ (index.html, css/, js/, images/, fonts/),
//   out/<route>/meritto/ (Meritto native-template upload kit, see kit.mjs) and out/<route>.zip
// All four campuses in one archive: node tools/meritto-export/bundle.mjs → out/merittolp.zip
import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parse, stringify, flattenLayers, filterSelectors, selectorClasses, scopeRules, scopeAllTo } from "./css.mjs";
import { zip as zipFiles, readTree } from "./zip.mjs";
import { buildKit } from "./kit.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const requireRoot = createRequire(path.join(ROOT, "package.json"));
const sharp = requireRoot("sharp");

const SITES = {
  ramapuram: {
    route: "srmist-ramapuram",
    name: "SRMIST Ramapuram",
    exportName: "ramapuramSite",
    fonts: { display: "var(--font-rmp2-display), system-ui, sans-serif", body: "var(--font-rmp2-body), system-ui, sans-serif" },
  },
  tiruchirappalli: {
    route: "srmist-tiruchirappalli",
    name: "SRMIST Tiruchirappalli",
    exportName: "tiruchirappalliSite",
    fonts: { display: "var(--font-trichy2-display), system-ui, sans-serif", body: "var(--font-trichy2-body), system-ui, sans-serif" },
  },
  easwari: {
    route: "easwari-engineering-college",
    name: "Easwari Engineering College",
    exportName: "easwariSite",
    fonts: { display: "var(--font-eec2-display), Georgia, serif", body: "var(--font-eec2-body), system-ui, sans-serif" },
  },
  trp: {
    route: "srm-trp-engineering-college",
    name: "SRM TRP Engineering College",
    exportName: "trpSite",
    fonts: { display: "var(--font-trp2-display), system-ui, sans-serif", body: "var(--font-trp2-body), system-ui, sans-serif" },
  },
};

const IMAGE_BUDGET = 5 * 1024 * 1024;
const MAX_W = 1600;

const key = process.argv[2];
const site = SITES[key];
if (!site) {
  console.error(`Usage: node build.mjs <${Object.keys(SITES).join("|")}>`);
  process.exit(1);
}
const OUT = path.join(HERE, "out", site.route);
const DIST = path.join(HERE, "dist");
const coursesOnly = process.argv.includes("--courses-only");
if (coursesOnly && !fs.existsSync(path.join(OUT, "index.html"))) {
  throw new Error("A course-only refresh requires an existing export");
}
if (!coursesOnly) fs.rmSync(OUT, { recursive: true, force: true });
for (const d of ["css", "js", "images", "fonts"]) fs.mkdirSync(path.join(OUT, d), { recursive: true });
fs.mkdirSync(DIST, { recursive: true });

// ---------- 1. facts from the Next production build ----------
const prerendered = path.join(ROOT, ".next/server/app", `${site.route}.html`);
if (!fs.existsSync(prerendered)) throw new Error(`Run "npx next build" first (${prerendered} missing)`);
const pre = fs.readFileSync(prerendered, "utf8");
const title = decode(pre.match(/<title>([^<]*)<\/title>/)[1]);
const description = decode(pre.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "");
const fontSource = coursesOnly ? fs.readFileSync(path.join(OUT, "index.html"), "utf8") : pre;
const fontClass = fontSource.match(/<div class="([^"]*_variable[^"]*)" style="--brand:/)[1];
const cssChunks = [...pre.matchAll(/<link rel="stylesheet" href="\/_next\/([^"]+\.css)"/g)].map((m) => path.join(ROOT, ".next", m[1]));

// ---------- 2. bundles ----------
const aliasPlugin = {
  name: "lp-aliases",
  setup(b) {
    const shim = (p) => path.join(HERE, "shims", p);
    const map = {
      "next/image": shim("image.jsx"),
      "next/script": shim("script.jsx"),
      "@/components/forms/EnquiryForm": shim("enquiry-form.jsx"),
      "@/components/common/Analytics": shim("analytics.jsx"),
    };
    b.onResolve({ filter: /^(next\/image|next\/script|@\/components\/forms\/EnquiryForm|@\/components\/common\/Analytics)$/ }, (a) => ({ path: map[a.path] }));
    b.onResolve({ filter: /^react-dom$/ }, (a) => (a.importer.startsWith(path.join(ROOT, "src")) ? { path: shim("react-dom.js") } : undefined));
    // only this campus's site config (the others would pull their data + section designs into main.js)
    const sitesFile = path.join(ROOT, "src/data/live/sites.ts");
    b.onLoad({ filter: /[\\/]data[\\/]live[\\/]sites\.ts$/ }, () => {
      const src = fs.readFileSync(sitesFile, "utf8");
      const inst = site.exportName.replace(/Site$/, "");
      const contents = src
        .replace(/^export const (\w+Site): LiveSiteConfig = \{[\s\S]*?^\};\r?\n?/gm, (block, name) => (name === site.exportName ? block : ""))
        .replace(/^import \{[^}]*\} from "@\/data\/institutions";/m, `import { ${inst} } from "@/data/institutions/${inst}";`);
      return { contents, loader: "ts", resolveDir: path.dirname(sitesFile) };
    });
    // _notes are our internal change log: never ship them in the public main.js
    b.onLoad({ filter: /[\\/]data[\\/]live[\\/][\w-]+\.json$/ }, (a) => {
      const data = JSON.parse(fs.readFileSync(a.path, "utf8"));
      delete data._notes;
      return { contents: JSON.stringify(data), loader: "json" };
    });
    b.onResolve({ filter: /^@\// }, async (a) => {
      const r = await b.resolve("./" + a.path.slice(2), { resolveDir: path.join(ROOT, "src"), kind: a.kind });
      return r.errors.length ? undefined : { path: r.path };
    });
  },
};
const appSource = `
import { LiveLanding } from "@/components/live/LiveLanding";
import { ${site.exportName} as site } from "@/data/live/sites";
const fonts = ${JSON.stringify({ className: fontClass, ...site.fonts })};
export function App() { return <LiveLanding site={site} fonts={fonts} />; }
`;
fs.writeFileSync(path.join(DIST, `app-${key}.jsx`), appSource);
fs.writeFileSync(
  path.join(DIST, `ssr-${key}.jsx`),
  `import { renderToString } from "react-dom/server";\nimport { App } from "./app-${key}.jsx";\nexport const render = () => renderToString(<App />);\n`,
);
fs.writeFileSync(
  path.join(DIST, `client-${key}.jsx`),
  `import { hydrateRoot } from "react-dom/client";
import { App } from "./app-${key}.jsx";
// keep Meritto's form nodes so the slot can put them back if React ever re-creates it
const slot = document.getElementById("meritto-form");
window.__merittoNodes = slot ? Array.from(slot.childNodes) : [];
hydrateRoot(document.getElementById("lp-root"), <App />);
`,
);
const common = {
  bundle: true,
  jsx: "automatic",
  loader: { ".js": "jsx" },
  plugins: [aliasPlugin],
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
  nodePaths: [path.join(ROOT, "node_modules")],
};
await esbuild.build({ ...common, entryPoints: [path.join(DIST, `ssr-${key}.jsx`)], outfile: path.join(DIST, `ssr-${key}.mjs`), platform: "node", format: "esm", packages: "bundle", banner: { js: 'import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);' } });
const { render } = await import(pathToFileURL(path.join(DIST, `ssr-${key}.mjs`)).href + `?t=${Date.now()}`);
let body = render();
await esbuild.build({
  ...common,
  entryPoints: [path.join(DIST, `client-${key}.jsx`)],
  outfile: path.join(OUT, "js/main.js"),
  platform: "browser",
  format: "iife",
  minify: true,
  target: ["es2020"],
  legalComments: "none",
  banner: { js: "var process=window.process||{env:{}};" },
});
let js = fs.readFileSync(path.join(OUT, "js/main.js"), "utf8");

// ---------- 3. asset paths: /assets/x → images/x ----------
// public/assets/x → images/x, public/img/x → images/img/x
const toLocal = (s) => s.replace(/(["'(\s,])\/assets\//g, "$1images/").replace(/(["'(\s,])\/img\//g, "$1images/img/");
body = toLocal(body);
js = toLocal(js);
fs.writeFileSync(path.join(OUT, "js/main.js"), js);

if (coursesOnly) {
  const kit = await buildKit({ outDir: OUT, name: site.name });
  const zip = await writeSiteZip();
  console.log(`Updated course bundle: ${path.join(OUT, "js/main.js")}`);
  console.log("Preserved existing HTML, styles, form slot, fonts and image assets.");
  console.log(`Meritto kit: ${path.join(OUT, "meritto")} (${kit.images} images, ${kit.fonts} fonts)`);
  console.log(`ZIP: ${zip}`);
  process.exit(0);
}

// ---------- 4. CSS ----------
const used = new Set();
for (const m of body.matchAll(/class="([^"]*)"/g)) m[1].split(/\s+/).forEach((c) => c && used.add(c));
for (const t of js.split(/[\s"'`\\]+/)) {
  if (!t) continue;
  used.add(t);
  for (const p of t.split(/\$\{|\}/)) p && used.add(p);
}
let css = cssChunks.map((f) => fs.readFileSync(f, "utf8")).join("\n");
// fonts: copy woff2 and point at ../fonts/
css = css.replace(/url\((["']?)\.\.\/media\/([^)"']+)\1\)/g, (_, q, file) => {
  fs.copyFileSync(path.join(ROOT, ".next/static/media", file), path.join(OUT, "fonts", file));
  return `url(../fonts/${file})`;
});
css = toLocal(css).replace(/url\((["']?)images\//g, "url($1../images/");
let tree = flattenLayers(parse(css));
tree = filterSelectors(tree, (sel) => selectorClasses(sel).every((c) => used.has(c)));
tree = scopeRules(tree, "#lp", "#meritto-form");
// Hero form card: no heading and no white box of our own – Meritto's form brings its own.
const FORM_CARD_CSS =
  "#lp #enquire{background:transparent;border:0;box-shadow:none;padding:0;border-radius:0}" +
  "#lp #enquire>h2,#lp #enquire>p{display:none}";
fs.writeFileSync(path.join(OUT, "css/style.css"), stringify(tree) + FORM_CARD_CSS);

const bsPath = path.join(HERE, "node_modules/bootstrap/dist/css/bootstrap.min.css");
let bs = parse(fs.readFileSync(bsPath, "utf8").replace(/\/\*#\s*sourceMappingURL[^*]*\*\//, ""));
bs = scopeAllTo(bs, ":where(#meritto-form)");
fs.writeFileSync(path.join(OUT, "css/bootstrap.min.css"), "/*! Bootstrap v4.6.2 (MIT) – scoped to #meritto-form */" + stringify(bs));
fs.copyFileSync(path.join(HERE, "node_modules/jquery/dist/jquery.min.js"), path.join(OUT, "js/jquery.min.js"));
fs.copyFileSync(path.join(HERE, "node_modules/bootstrap/dist/js/bootstrap.bundle.min.js"), path.join(OUT, "js/bootstrap.bundle.min.js"));
for (const f of ["js/jquery.min.js", "js/bootstrap.bundle.min.js"]) {
  const p = path.join(OUT, f);
  fs.writeFileSync(p, fs.readFileSync(p, "utf8").replace(/\/\/# sourceMappingURL=\S+/g, ""));
}

// ---------- 5. images ----------
const refs = new Set();
for (const text of [body, js, stringify(tree)]) for (const m of text.matchAll(/images\/([\w\-./%]+?\.(?:png|jpe?g|webp|svg|gif|avif|ico))/gi)) refs.add(decodeURIComponent(m[1]));
let total = 0;
const report = [];
for (const rel of [...refs].sort()) {
  const src = rel.startsWith("img/") ? path.join(ROOT, "public", rel) : path.join(ROOT, "public/assets", rel);
  const dst = path.join(OUT, "images", rel);
  if (!fs.existsSync(src)) {
    report.push(`MISSING ${rel}`);
    continue;
  }
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  const ext = path.extname(rel).toLowerCase();
  if ([".png", ".jpg", ".jpeg", ".webp"].includes(ext)) {
    const img = sharp(src);
    const meta = await img.metadata();
    let p = img.resize({ width: Math.min(meta.width, MAX_W), withoutEnlargement: true });
    p = ext === ".png" ? p.png({ palette: true, quality: 80, compressionLevel: 9, effort: 10 }) : ext === ".webp" ? p.webp({ quality: 72, effort: 6 }) : p.jpeg({ quality: 74, mozjpeg: true });
    const buf = await p.toBuffer();
    const orig = fs.statSync(src).size;
    fs.writeFileSync(dst, buf.length < orig ? buf : fs.readFileSync(src));
  } else fs.copyFileSync(src, dst);
  total += fs.statSync(dst).size;
}
const icon = path.join(ROOT, "src/app/favicon.ico");
if (fs.existsSync(icon)) {
  fs.copyFileSync(icon, path.join(OUT, "images/favicon.ico"));
  total += fs.statSync(icon).size;
}

// ---------- 6. index.html ----------
const html = `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="images/favicon.ico">
<link rel="stylesheet" href="css/bootstrap.min.css">
<link rel="stylesheet" href="css/style.css">
</head>
<body>
<div id="lp"><div id="lp-root">${body}</div></div>
<script src="js/jquery.min.js"></script>
<script src="js/bootstrap.bundle.min.js"></script>
<script src="js/main.js"></script>
</body>
</html>
`;
// Meritto's form goes inside <div id="meritto-form"></div> – mark the spot for their team
const marked = html.replace(
  /<div id="meritto-form" class="meritto-form"><\/div>/,
  `<div id="meritto-form" class="meritto-form"><!-- MERITTO REGISTRATION FORM: paste the form code here, inside this div --></div>`,
);
if (marked === html) throw new Error("Meritto form slot not found in the rendered page");
fs.writeFileSync(path.join(OUT, "index.html"), marked);
fs.copyFileSync(path.join(HERE, "README-meritto.txt"), path.join(OUT, "README.txt"));

// ---------- 7. checks + zip ----------
const count = (dir, re) => fs.readdirSync(path.join(OUT, dir)).filter((f) => re.test(f)).length;
const dirSize = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? dirSize(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
const imgSize = dirSize(path.join(OUT, "images"));
const php = fs.readdirSync(OUT, { recursive: true }).filter((f) => /\.php$/i.test(f) || (/\.(html|js)$/.test(f) && /<\?php/.test(fs.readFileSync(path.join(OUT, f), "utf8"))));
console.log(report.join("\n"));
console.log(`CSS files: ${count("css", /\.css$/)} (max 5)`);
console.log(`JS files:  ${count("js", /\.js$/)} (max 10)`);
console.log(`Images:    ${(imgSize / 1048576).toFixed(2)} MB (max 5 MB) in ${refs.size} files`);
console.log(`Fonts:     ${fs.readdirSync(path.join(OUT, "fonts")).length} files`);
console.log(`PHP:       ${php.length ? php.join(", ") : "none"}`);
if (imgSize > IMAGE_BUDGET) console.log("WARNING: images folder is over 5 MB");
const kit = await buildKit({ outDir: OUT, name: site.name });
console.log(`Meritto:   meritto/ kit – ${kit.images} images, ${kit.fonts} fonts, meritto.css ${kit.cssKB} KB, main-meritto.js ${kit.jsKB} KB`);
const zip = await writeSiteZip();
console.log(`ZIP:       ${zip} (${(fs.statSync(zip).size / 1048576).toFixed(2)} MB)`);

/** out/<route>.zip with forward-slash entry names (Compress-Archive on Windows PowerShell writes "\"). */
async function writeSiteZip() {
  const file = path.join(HERE, "out", `${site.route}.zip`);
  fs.writeFileSync(file, zipFiles(await readTree(OUT)));
  return file;
}

function decode(s) {
  return s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
