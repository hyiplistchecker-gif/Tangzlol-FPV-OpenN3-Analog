// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: builds the site into out/deploy (or --out). No dependencies: Node 20+ only.
//   node tools/build.mjs            production build (no mock data)
//   node tools/build.mjs --dev      Local Preview build: adds the made-up goggles of mock.js
// Layout (Cloudflare Workers static assets, like TinkerGlass Mod Tangzlol_FPV): <out>/_headers, <out>/_redirects,
// <out>/OpenN3TangzlolFPV/{index.html, app/, guide/, goggles/, about/, en/..., static/<commit>/..., sw.js, source/}.
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "web", "src");
export const PAGES = [
  { id: "home", dir: "", title: "home.title" },
  { id: "app", dir: "app/", title: "inst.title" },
  { id: "guide", dir: "guide/", title: "guide.title" },
  { id: "goggles", dir: "goggles/", title: "goggles.title" },
  { id: "about", dir: "about/", title: "about.title" },
];
export const LANGS = ["th", "en"];

export const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self'", "img-src 'self' data: blob:", "font-src 'self'",
  "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'", "frame-ancestors 'none'", "base-uri 'self'",
  "form-action 'none'", "object-src 'none'",
].join("; ");

function git(...args) {
  const r = spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
}

export function build({ dev = false, out = path.join(ROOT, "out", "deploy"), base = "/OpenN3TangzlolFPV/", archive = !dev } = {}) {
  if (!base.startsWith("/") || !base.endsWith("/")) throw new Error("base must start and end with /");
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const commit = git("rev-parse", "--short=8", "HEAD") ?? "nocommit";
  const dirty = (git("status", "--porcelain") ?? "x") !== "";
  const version = `${pkg.version}-${commit}${dirty ? "-dirty" : ""}${dev ? "-preview" : ""}`;
  const staticRel = `static/${commit}${dirty ? "d" : ""}/`;
  const staticUrl = base + staticRel;
  const site = path.join(out, base.slice(1));
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(site, { recursive: true });

  const dicts = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(fs.readFileSync(path.join(SRC, "i18n", `${l}.json`), "utf8"))]));
  const partials = Object.fromEntries(["head", "foot"].map((p) => [p, fs.readFileSync(path.join(SRC, "partials", `${p}.html`), "utf8")]));
  const sourceName = `openn3-mod-tangzlol-fpv-${commit}-src.tar.gz`;
  const sourceUrl = base + "source/" + sourceName;
  const written = [];
  const write = (rel, data) => {
    const file = path.join(out, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
    written.push(rel.replaceAll("\\", "/"));
  };

  for (const lang of LANGS) {
    const dict = dicts[lang];
    const lbase = lang === "th" ? base : base + "en/";
    const otherBase = lang === "th" ? base + "en/" : base;
    for (const page of PAGES) {
      let html = fs.readFileSync(path.join(SRC, "pages", `${page.id}.html`), "utf8").replace(/\{\{>(\w+)\}\}/g, (_, p) => partials[p]);
      const config = { lang, base, lbase, static: staticUrl, version, commit, dev, dict };
      const vars = {
        base, lbase, static: staticUrl, version, commit, page: page.id, source: sourceUrl,
        other: otherBase + page.dir, other_lang: lang === "th" ? "en" : "th",
        url_th: base + page.dir, url_en: base + "en/" + page.dir,
        title: dict[page.title].replace(/<[^>]+>/g, ""),
        config: JSON.stringify(config).replace(/</g, "\\u003c"),
      };
      html = html.replace(/\{\{t:([\w.]+)\}\}/g, (_, k) => {
        if (!(k in dict)) throw new Error(`${lang}: missing text ${k} (page ${page.id})`);
        return dict[k];
      });
      for (let i = 0; i < 2; i++) html = html.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
      if (/\{\{/.test(html)) throw new Error(`${lang}/${page.id}: unreplaced ${html.match(/\{\{[^}]*\}\}/)[0]}`);
      write(path.join(base.slice(1), lang === "th" ? "" : "en", page.dir, "index.html"), html);
    }
    const manifest = {
      name: dict["site.name"], short_name: "OpenN3 TZ", description: dict["site.description"], lang,
      start_url: lbase + "app/", scope: base, display: "standalone", background_color: "#101114", theme_color: "#c8141b",
      icons: [{ src: staticUrl + "tangzlol-logo.png", sizes: "126x96", type: "image/png" }, { src: staticUrl + "tangzlol-logo-48.png", sizes: "63x48", type: "image/png" }],
    };
    write(path.join(base.slice(1), lang === "th" ? "" : "en", "manifest.webmanifest"), JSON.stringify(manifest, null, 2));
  }

  // static files of this version
  const statics = [];
  const copy = (from, name) => { write(path.join(base.slice(1), staticRel, name), fs.readFileSync(from)); statics.push(staticUrl + name); };
  for (const f of fs.readdirSync(path.join(SRC, "js"))) if (f.endsWith(".js") && (dev || f !== "mock.js")) copy(path.join(SRC, "js", f), f);
  copy(path.join(SRC, "css", "app.css"), "app.css");
  for (const f of fs.readdirSync(path.join(SRC, "assets"))) copy(path.join(SRC, "assets", f), f);
  copy(path.join(ROOT, "goggles", "thai", "menu_th.tsv"), "menu_th.tsv");

  const sw = fs.readFileSync(path.join(SRC, "sw.js"), "utf8")
    .replaceAll("{{version}}", version).replaceAll("{{base}}", base)
    .replace("{{precache}}", JSON.stringify(statics.filter((u) => !u.endsWith(".json")), null, 0));
  write(path.join(base.slice(1), "sw.js"), sw);

  const b = base.slice(0, -1);
  write("_headers", [
    `${base}*`,
    `  Content-Security-Policy: ${CSP}`,
    "  Permissions-Policy: usb=(self), camera=(), microphone=(), geolocation=(), payment=()",
    "  X-Content-Type-Options: nosniff",
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "  X-Frame-Options: DENY",
    "  Cache-Control: no-cache",
    `${base}static/*`,
    "  ! Cache-Control",
    "  Cache-Control: public, max-age=31536000, immutable",
    `${base}sw.js`,
    "  Service-Worker-Allowed: " + base,
    "",
  ].join("\n"));
  write("_redirects", `${b} ${base} 308\n${b}/en ${base}en/ 308\n`);

  let source = null;
  if (archive) {
    if (dirty) throw new Error("production build needs a clean, committed tree (the source archive must match the site)");
    const rel = path.join(base.slice(1), "source", sourceName);
    fs.mkdirSync(path.dirname(path.join(out, rel)), { recursive: true });
    const r = spawnSync("git", ["archive", "--format=tar.gz", `--prefix=openn3-mod-tangzlol-fpv-${commit}/`, "-o", path.join(out, rel), "HEAD"], { cwd: ROOT });
    if (r.status !== 0) throw new Error("git archive failed: " + r.stderr);
    written.push(rel.replaceAll("\\", "/"));
    source = rel;
  }

  const files = {};
  for (const rel of written) files[rel] = createHash("sha256").update(fs.readFileSync(path.join(out, rel))).digest("hex");
  const info = { version, commit, dirty, dev, base, static: staticUrl, source: source ? "/" + source.replaceAll("\\", "/") : null, files };
  fs.writeFileSync(path.join(out, "build-info.json"), JSON.stringify(info, null, 2));
  fs.writeFileSync(path.join(out, ".assetsignore"), "build-info.json\n.assetsignore\n");   // kept for checks, not uploaded
  return info;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = { dev: args.includes("--dev") };
  const o = args.indexOf("--out");
  if (o >= 0) opt.out = path.resolve(args[o + 1]);
  if (args.includes("--no-archive")) opt.archive = false;
  const info = build(opt);
  console.log(`built ${info.version} (${Object.keys(info.files).length} files) into ${opt.out ?? "out/deploy"}`);
}
