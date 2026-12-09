// All four campus exports in one archive (the format Meritto works from):
//   merittolp.zip
//     <route>/index.html, css/, js/, images/, fonts/, README.txt   standalone page
//     <route>/meritto/                                            native-template upload kit
// Run build.mjs for each campus first.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { zip, readTree } from "./zip.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "out");
const ROUTES = ["srmist-ramapuram", "srmist-tiruchirappalli", "easwari-engineering-college", "srm-trp-engineering-college"];

const files = {};
for (const r of ROUTES) {
  const dir = path.join(OUT, r);
  if (!fs.existsSync(path.join(dir, "meritto", "meritto-upload-kit.zip"))) throw new Error(`Build ${r} first (node build.mjs <campus>)`);
  for (const [n, b] of Object.entries(await readTree(dir))) files[`${r}/${n}`] = b;
}
const file = path.join(OUT, "merittolp.zip");
fs.writeFileSync(file, zip(files));
console.log(`${file} – ${Object.keys(files).length} files, ${(fs.statSync(file).size / 1048576).toFixed(2)} MB`);
