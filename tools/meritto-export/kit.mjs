// Meritto native-template upload kit, built from a finished static export
// (out/<route>/index.html, css/, js/, images/, fonts/).
// Port of the prepare_meritto.py converter used for the live Meritto templates:
//   meritto/body.html            one Body block (Source mode), {{RegistrationForm}} mount
//   meritto/css/meritto.css      Bootstrap (scoped) + page styles + banner + platform dialogs
//   meritto/js/main-meritto.js   jQuery -> Bootstrap -> page runtime, with image-path resolver
//   meritto/images.zip           images without an outer images/ folder
//   meritto/fonts.zip            WOFF2 files at the root
//   meritto/favicon.ico, README.txt, meritto-upload-kit.zip, standalone-preview.zip
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { zip, readTree } from "./zip.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PANEL = "<!--register login panel-->{{RegistrationForm}}<!--end register login panel-->";
const PLACEHOLDER = "<!-- MERITTO REGISTRATION FORM: paste the form code here, inside this div -->";
const VOID = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function imageRuntime(names, referencePath) {
  const map = Object.fromEntries(names.map((n) => ["images/" + n, n]));
  return (
    "/*meritto-assets-start*/const merittoAssetNames=" +
    JSON.stringify(map) +
    ";const merittoReferencePath=" +
    JSON.stringify(referencePath) +
    ";const merittoBuildVersion=" +
    JSON.stringify(Math.floor(Date.now() / 1000).toString()) +
    String.raw`;
const merittoPublishedImages=Array.from(document.querySelectorAll('#lp-root img'));
const merittoPathForImage=image=>{
  if(image.closest('#meritto-form'))return null;
  const tagged=image.getAttribute('data-meritto-asset');
  if(tagged&&Object.prototype.hasOwnProperty.call(merittoAssetNames,'images/'+tagged))return tagged;
  const source=new URL(image.src,document.baseURI);
  for(const path of Object.values(merittoAssetNames)){
    if(source.pathname.endsWith('/'+path))return path;
  }
  return null;
};
const merittoReferenceImage=merittoPublishedImages.find(image=>merittoPathForImage(image));
if(!merittoReferenceImage)throw new Error('Meritto page images are missing. Paste body.html before loading main-meritto.js.');
const merittoScriptURL=document.currentScript&&document.currentScript.src;
// Meritto's CDN answers a missing image with a blank GIF and caches it for 90 days, so an image requested before
// its upload stays blank at that URL. Version every image like the script (new number on each Meritto publish).
const merittoVersion=(merittoScriptURL&&new URL(merittoScriptURL).search)||'?'+merittoBuildVersion;
let merittoImageBase;
if(merittoScriptURL&&/\/js\/[^/]+\.js$/.test(new URL(merittoScriptURL).pathname)){
  merittoImageBase=new URL('../images/',merittoScriptURL);
}else{
  const reference=new URL(merittoReferenceImage.src,document.baseURI);
  const referencePath=merittoPathForImage(merittoReferenceImage)||merittoReferencePath;
  if(!reference.pathname.endsWith('/'+referencePath))throw new Error('The preview image URL does not match the page asset folders.');
  reference.pathname=reference.pathname.slice(0,-referencePath.length);
  reference.search='';reference.hash='';
  merittoImageBase=reference;
}
const merittoResolveAsset=source=>{
  if(typeof source!=='string')return source;
  const parsed=new URL(source,document.baseURI);
  let key=source.replace(/^\/+/,'').split(/[?#]/,1)[0];
  if(!key.startsWith('images/')){
    const suffix=Object.keys(merittoAssetNames).find(path=>parsed.pathname.endsWith('/'+merittoAssetNames[path]));
    if(!suffix)return source;
    key=suffix;
  }
  if(!Object.prototype.hasOwnProperty.call(merittoAssetNames,key))return source;
  const expected=new URL(merittoAssetNames[key],merittoImageBase);
  if(/^(?:https?:)?\/\//.test(source)&&parsed.origin!==new URL(document.baseURI).origin&&parsed.origin!==expected.origin&&parsed.pathname!==expected.pathname)return source;
  const resolved=new URL(merittoAssetNames[key],merittoImageBase);
  resolved.search=merittoVersion;resolved.hash=parsed.hash;
  return resolved.href;
};
merittoPublishedImages.forEach(image=>{
  const path=merittoPathForImage(image);
  if(!path)return;
  const source=new URL(image.src,document.baseURI);
  const target=new URL(path,merittoImageBase);
  if(!image.getAttribute('data-meritto-asset')&&source.origin!==new URL(document.baseURI).origin&&source.origin!==target.origin&&source.pathname!==target.pathname)return;
  image.src=merittoResolveAsset('images/'+path+new URL(image.src,document.baseURI).search+new URL(image.src,document.baseURI).hash);
  image.removeAttribute('data-meritto-asset');
});
/*meritto-assets-end*/`
  );
}

/** Body checks that Meritto's editor needs: balanced tags, unique IDs, one mount in #lp > #lp-root > #top > #enquire. */
function validateBody(body, imageNames) {
  const stack = [];
  const ids = new Set();
  const anchors = new Set();
  let mounts = 0;
  const clean = body.replace(/<!--[\s\S]*?-->/g, "");
  for (const m of clean.matchAll(/<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g)) {
    const [, close, rawTag, attrs, self] = m;
    const tag = rawTag.toLowerCase();
    if (close) {
      if (!stack.length || stack[stack.length - 1].tag !== tag) throw new Error(`Unbalanced Body closing tag: </${tag}>`);
      stack.pop();
      continue;
    }
    if (["html", "head", "body", "script", "link"].includes(tag)) throw new Error(`Body must be a fragment without <${tag}>.`);
    const id = attrs.match(/\bid="([^"]*)"/)?.[1];
    if (id !== undefined) {
      if (!id || ids.has(id)) throw new Error(`Empty or duplicate Body ID: ${id}`);
      ids.add(id);
    }
    if (id === "meritto-form") {
      mounts++;
      const chain = stack.map((s) => s.id).filter((x) => ["lp", "lp-root", "top", "enquire"].includes(x));
      if (tag !== "div" || chain.join(">") !== "lp>lp-root>top>enquire" || stack.some((s) => s.tag === "form"))
        throw new Error("The registration mount must be inside #top > #enquire, outside any form.");
    }
    const href = attrs.match(/\bhref="#([^"]+)"/)?.[1];
    if (tag === "a" && href) anchors.add(decodeURIComponent(href));
    if (tag === "img") {
      const src = attrs.match(/\bsrc="(\/images\/[^"?#]+)/)?.[1];
      if (src) {
        const member = src.slice("/images/".length);
        if (!imageNames.has(member) || attrs.match(/\bdata-meritto-asset="([^"]*)"/)?.[1] !== member)
          throw new Error(`Image does not match its upload ZIP member: ${src}`);
      }
    }
    if (!VOID.has(tag) && !self) stack.push({ tag, id });
  }
  if (stack.length) throw new Error(`Unclosed Body tag: <${stack[stack.length - 1].tag}>`);
  if (mounts !== 1 || body.split(PANEL).length !== 2 || body.split("{{RegistrationForm}}").length !== 2)
    throw new Error("Expected exactly one native registration token and mount.");
  const missing = [...anchors].filter((a) => !ids.has(a));
  if (missing.length) throw new Error(`Unknown Body anchor targets: ${missing.join(", ")}`);
}

export async function buildKit({ outDir, name }) {
  const read = (p) => fs.readFileSync(path.join(outDir, p), "utf8").replace(/^﻿/, "");
  const all = await readTree(path.join(outDir, "images"));
  const images = Object.fromEntries(Object.entries(all).filter(([n]) => !/\.ico$/i.test(n)));
  const imageNames = new Set(Object.keys(images));
  if (!imageNames.size) throw new Error("The page image directory is empty.");
  const fonts = await readTree(path.join(outDir, "fonts"));
  if (!Object.keys(fonts).length || Object.keys(fonts).some((n) => !/\.woff2$/i.test(n) || n.includes("/")))
    throw new Error("The font upload must contain only WOFF2 files at its root.");
  const favicon = fs.readFileSync(path.join(outDir, "images/favicon.ico"));

  // ---- body.html ----
  const page = read("index.html");
  const bm = page.match(/<body\b[^>]*>([\s\S]*?)<\/body\s*>/i);
  if (!bm) throw new Error("Cannot find the page body.");
  let body = bm[1]
    .replace(/<script\b(?=[^>]*\bsrc=["']js\/(?:jquery\.min|bootstrap\.bundle\.min|main)\.js["'])[^>]*>[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<link\b(?=[^>]*\brel=["'](?:preload|stylesheet)["'])[^>]*>/gi, "")
    .replace(/\b(src|href|poster)\s*=\s*(["'])(images\/[^"']+)\2/gi, (m, attr, q, src) => {
      const [p, ...rest] = src.split(/(?=[?#])/);
      const member = p.slice("images/".length);
      if (!imageNames.has(member)) return m;
      return `${attr}=${q}/images/${member}${rest.join("")}${q}` + (attr.toLowerCase() === "src" ? ` data-meritto-asset="${member}"` : "");
    })
    .trim();
  if (body.split(PLACEHOLDER).length !== 2) throw new Error("Expected one native registration mount placeholder.");
  body = body.replace(PLACEHOLDER, PANEL);
  validateBody(body, imageNames);
  const reference = body.match(/<img\b[^>]*\bsrc="\/images\/[^"]*"[^>]*\bdata-meritto-asset="([^"]+)"/i)?.[1];
  if (!reference) throw new Error("The image resolver needs a local reference image.");

  // ---- js/main-meritto.js ----
  let script = read("js/main.js");
  script = script.replace(/(["'])(images\/[^"'\s]+)\1/g, (m, q, p) => (imageNames.has(p.slice(7)) ? `merittoResolveAsset(${JSON.stringify(p)})` : m));
  let components = 0;
  script = script.replace(/(\("img",\{src:)([A-Za-z_$][\w$]*)(,)/g, (m, a, v, c) => (components++, `${a}merittoResolveAsset(${v})${c}`));
  if (!components) throw new Error("The image component changed; update kit.mjs before building.");
  if (!script.includes("hydrateRoot")) throw new Error("The page runtime no longer contains its React hydration entry.");
  script = imageRuntime([...imageNames].sort(), reference) + "\n" + script;
  script = "/*meritto-vendor-start*/\n" + [read("js/jquery.min.js"), read("js/bootstrap.bundle.min.js")].join("\n;\n") + "\n/*meritto-vendor-end*/\n;\n" + script;

  // ---- css/meritto.css ----
  const grid = body.match(/lg:grid-cols-\[minmax\(0,([\d.]+fr)\)_minmax\(0,([\d.]+fr)\)_minmax\(0,([\d.]+fr)\)\]/);
  if (!grid) throw new Error("Cannot find the hero grid columns.");
  const banner = fs.readFileSync(path.join(HERE, "meritto/banner.css"), "utf8").replace(/@GRID@/g, `minmax(0, ${grid[1]}) minmax(0, ${grid[2]}) minmax(300px, ${grid[3]})`);
  if (banner.includes("@GRID@")) throw new Error("Banner grid placeholder left unfilled");
  const styles = [read("css/bootstrap.min.css"), read("css/style.css"), banner, fs.readFileSync(path.join(HERE, "meritto/platform.css"), "utf8")].join("\n");

  // ---- README ----
  const prefixes = [...new Set([...imageNames].map((n) => n.split("/")[0] + "/..."))].join(", ");
  const example = [...imageNames].find((n) => /\/hero\//.test(n)) ?? [...imageNames][0];
  const readme = fs
    .readFileSync(path.join(HERE, "meritto/upload-readme.txt"), "utf8")
    .replace(/@NAME@/g, name)
    .replace(/@IMAGE_COUNT@/g, String(imageNames.size))
    .replace(/@FONT_COUNT@/g, String(Object.keys(fonts).length))
    .replace(/@PREFIXES@/g, prefixes)
    .replace(/@EXAMPLE@/g, example);

  const files = {
    "body.html": body + "\n",
    "images.zip": zip(images),
    "fonts.zip": zip(fonts),
    "favicon.ico": favicon,
    "css/meritto.css": styles,
    "js/main-meritto.js": script,
    "README.txt": readme,
  };

  // standalone preview: /images/ → images/ so it opens from a folder
  const head = page.slice(0, page.search(/<body\b[^>]*>/i)) + page.match(/<body\b[^>]*>/i)[0];
  const preview = {
    "index.html":
      head.replace(/<link\b[^>]*rel="stylesheet"[^>]*>\s*/gi, "").replace("</head>", '<link rel="stylesheet" href="css/meritto.css">\n</head>') +
      "\n" +
      body.replace(/(\b(?:src|href|poster)=")\/images\//g, "$1images/") +
      '\n<script src="js/main-meritto.js"></script>\n</body>\n</html>\n',
    "css/meritto.css": styles,
    "js/main-meritto.js": script,
    "images/favicon.ico": favicon,
    ...Object.fromEntries(Object.entries(images).map(([n, b]) => ["images/" + n, b])),
    ...Object.fromEntries(Object.entries(fonts).map(([n, b]) => ["fonts/" + n, b])),
  };

  const dir = path.join(outDir, "meritto");
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [n, b] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, n)), { recursive: true });
    fs.writeFileSync(path.join(dir, n), b);
  }
  execFileSync(process.execPath, ["--check", path.join(dir, "js/main-meritto.js")], { stdio: ["ignore", "ignore", "pipe"] });
  fs.writeFileSync(path.join(dir, "meritto-upload-kit.zip"), zip(files));
  fs.writeFileSync(path.join(dir, "standalone-preview.zip"), zip(preview));
  return { images: imageNames.size, fonts: Object.keys(fonts).length, cssKB: Math.round(Buffer.byteLength(styles) / 1024), jsKB: Math.round(Buffer.byteLength(script) / 1024) };
}
