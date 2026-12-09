// Tiny static server for checking an export: node serve.mjs <route> [port]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
// "all" serves every export as a sub-folder (http://localhost:PORT/<route>/)
const dir = process.argv[2] === "all" ? path.join(HERE, "out") : path.join(HERE, "out", process.argv[2] || "srmist-ramapuram");
const port = Number(process.argv[3] || process.env.PORT || 4300);
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2" };
http
  .createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(dir, p);
    if (!f.startsWith(dir) || !fs.existsSync(f)) return res.writeHead(404).end("not found");
    res.writeHead(200, { "content-type": types[path.extname(f).toLowerCase()] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  })
  .listen(port, () => console.log(`serving ${dir} on http://localhost:${port}`));
