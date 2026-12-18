// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: Local Preview. Serves out/deploy on http://localhost:4173 with the same headers as
// _headers (CSP, Permissions-Policy) and the same redirects. localhost counts as a secure context, so WebUSB works.
//   node tools/build.mjs --dev && node tools/serve.mjs [--port 4173] [--dir out/deploy]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CSP } from "./build.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const port = Number(args[args.indexOf("--port") + 1]) || 4173;
const dir = path.resolve(args.includes("--dir") ? args[args.indexOf("--dir") + 1] : path.join(ROOT, "out", "deploy"));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".tsv": "text/tab-separated-values; charset=utf-8",
  ".gz": "application/gzip", ".svg": "image/svg+xml" };
const redirects = fs.existsSync(path.join(dir, "_redirects"))
  ? fs.readFileSync(path.join(dir, "_redirects"), "utf8").trim().split("\n").map((l) => l.split(" ")) : [];

http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const p = decodeURIComponent(url.pathname);
  const r = redirects.find(([from]) => from === p);
  if (r) { res.writeHead(Number(r[2]), { Location: r[1] }); return res.end(); }
  let file = path.join(dir, p);
  if (!file.startsWith(dir)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!p.endsWith("/")) { res.writeHead(307, { Location: p + "/" }); return res.end(); }
    file = path.join(file, "index.html");
  }
  if (!fs.existsSync(file) || path.basename(file).startsWith("_")) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("404"); }
  res.writeHead(200, {
    "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream",
    "Content-Security-Policy": CSP, "Permissions-Policy": "usb=(self)", "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-cache",
  });
  fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log(`Local Preview: http://localhost:${port}/OpenN3TangzlolFPV/  (serving ${dir})`));
