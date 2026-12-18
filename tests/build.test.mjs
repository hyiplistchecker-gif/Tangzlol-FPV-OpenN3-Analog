// SPDX-License-Identifier: GPL-3.0-or-later
// The built site: both languages, credits everywhere they must be, headers, scope, no mock data in production.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { build, PAGES } from "../tools/build.mjs";

const tmp = (n) => fs.mkdtempSync(path.join(os.tmpdir(), `openn3-${n}-`));
const prodDir = tmp("prod"), devDir = tmp("dev");
const prod = build({ out: prodDir, archive: false }), dev = build({ out: devDir, dev: true });
const site = (dir, rel) => fs.readFileSync(path.join(dir, "OpenN3TangzlolFPV", rel), "utf8");
const pages = (dir) => PAGES.flatMap((p) => [["th", p.dir], ["en", "en/" + p.dir]]).map(([lang, rel]) => ({ lang, rel, html: site(dir, rel + "index.html") }));

test("every page exists in Thai and English with the right lang and language switch", () => {
  for (const { lang, rel, html } of pages(prodDir)) {
    assert.match(html, new RegExp(`<html lang="${lang}">`), rel);
    const other = lang === "th" ? `/OpenN3TangzlolFPV/en/${rel}` : `/OpenN3TangzlolFPV/${rel.replace(/^en\//, "")}`;
    assert.ok(html.includes(`class="lang" href="${other}"`), `${rel}: switch to ${other}`);
    assert.doesNotMatch(html, /\{\{/, rel);
  }
});

test("name, 'for DJI Goggles N3', Beta and credits on every page (header and footer)", () => {
  for (const { lang, rel, html } of pages(prodDir)) {
    assert.ok(html.includes("OpenN3 Mod Tangzlol_FPV"), rel);
    assert.ok(html.includes(lang === "th" ? "สำหรับ DJI Goggles N3" : "for DJI Goggles N3"), rel);
    assert.match(html, /class="badge beta"/, rel);
    for (const link of ["https://github.com/nitinbngowda/OpenN3Display", "https://tangzlol-fpv.com", "https://github.com/hyiplistchecker-gif/Tangzlol-FPV-Mod-analog", "https://github.com/tinkerglass-org/tinkerglass"])
      assert.ok(html.includes(`href="${link}"`), `${rel}: ${link}`);
    assert.match(html, /nitinbngowda/);
  }
  const homeTh = site(prodDir, "index.html");
  assert.ok(homeTh.includes("ไม่มีส่วนเกี่ยวข้องและไม่ได้รับการรับรองจาก DJI"));
  assert.match(homeTh, /class="card credit-card"/, "home has its own credit block");
});

test("about page: every credited project, license, source link, version history", () => {
  for (const rel of ["about/index.html", "en/about/index.html"]) {
    const html = site(prodDir, rel);
    for (const name of ["OpenDJI", "AnalG3N", "djAI", "OpenGoggles", "analog-n3", "E420Z", "TinkerGlass", "toolya", "free-visor", "OpenG3", "ArmasF31", "Roboto", "Noto Sans Thai", "GPL-3.0-or-later", "38f6c0d"])
      assert.ok(html.includes(name), `${rel}: ${name}`);
    assert.ok(html.includes(`/OpenN3TangzlolFPV/source/openn3-mod-tangzlol-fpv-${prod.commit}-src.tar.gz`));
    assert.match(html, /0\.1\.0-dev/);
  }
});

test("production has no mock data; the preview has it and says so", () => {
  const prodFiles = Object.keys(prod.files).join("\n");
  assert.doesNotMatch(prodFiles, /mock\.js/);
  for (const f of Object.keys(prod.files).filter((f) => f.endsWith(".js") || f.endsWith(".html")))
    assert.doesNotMatch(fs.readFileSync(path.join(prodDir, f), "utf8"), /MOCKSERIAL|n3-ready/, f);
  assert.match(site(prodDir, "app/index.html"), /"dev":false/);
  assert.match(Object.keys(dev.files).join("\n"), /mock\.js/);
  assert.match(site(devDir, "app/index.html"), /"dev":true/);
  assert.match(dev.version, /-preview$/);
});

test("headers: CSP self only, USB for this origin, static files immutable", () => {
  const h = fs.readFileSync(path.join(prodDir, "_headers"), "utf8");
  assert.match(h, /^\/OpenN3TangzlolFPV\/\*$/m);
  assert.match(h, /Content-Security-Policy: default-src 'self'; script-src 'self'/);
  assert.doesNotMatch(h, /unsafe-inline|unsafe-eval|\*\.|https:/);
  assert.match(h, /Permissions-Policy: usb=\(self\)/);
  assert.match(h, /frame-ancestors 'none'/);
  assert.match(h, /\/OpenN3TangzlolFPV\/static\/\*\n {2}! Cache-Control\n {2}Cache-Control: public, max-age=31536000, immutable/);
  const r = fs.readFileSync(path.join(prodDir, "_redirects"), "utf8");
  assert.match(r, /^\/OpenN3TangzlolFPV \/OpenN3TangzlolFPV\/ 308$/m);
  for (const line of (h + r).split("\n")) if (line.startsWith("/")) assert.ok(line.startsWith("/OpenN3TangzlolFPV"), `only our path: ${line}`);
});

test("service worker and PWA stay inside /OpenN3TangzlolFPV/, cache named by version", () => {
  const sw = site(prodDir, "sw.js");
  assert.ok(sw.includes(`const BASE = "/OpenN3TangzlolFPV/"`));
  assert.ok(sw.includes(`const VERSION = "${prod.version}"`));
  assert.match(sw, /startsWith\(BASE\)/);
  for (const u of JSON.parse(sw.match(/const PRECACHE = (\[.*\]);/)[1])) assert.ok(u.startsWith(prod.static), u);
  for (const lang of ["", "en/"]) {
    const m = JSON.parse(site(prodDir, lang + "manifest.webmanifest"));
    assert.equal(m.scope, "/OpenN3TangzlolFPV/");
    assert.ok(m.start_url.startsWith("/OpenN3TangzlolFPV/"));
  }
  assert.match(site(prodDir, "../OpenN3TangzlolFPV/static/" + prod.static.split("/static/")[1] + "site.js"), /register\(config\.base \+ "sw\.js", \{ scope: config\.base \}\)/);
});

test("no request leaves the site: every src and stylesheet is local", () => {
  for (const { rel, html } of pages(prodDir)) {
    for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      const u = m[1];
      if (/^<a|^https?:/.test(u)) continue;
      assert.ok(u.startsWith("/OpenN3TangzlolFPV/") || u.startsWith("#"), `${rel}: ${u}`);
    }
    for (const m of html.matchAll(/<(?:script|link|img)[^>]+(?:src|href)="(https?:[^"]+)"/g)) assert.fail(`${rel}: external ${m[1]}`);
  }
});

test("build-info lists a SHA-256 for every file written, and is not uploaded", () => {
  assert.match(fs.readFileSync(path.join(prodDir, ".assetsignore"), "utf8"), /^build-info.json$/m);
  const info = JSON.parse(fs.readFileSync(path.join(prodDir, "build-info.json"), "utf8"));
  assert.ok(Object.keys(info.files).length > 30);
  for (const [f, h] of Object.entries(info.files)) assert.match(h, /^[0-9a-f]{64}$/, f);
});

test("guide links to the original's setup and safety documents", () => {
  const g = site(prodDir, "guide/index.html");
  assert.ok(g.includes("https://github.com/nitinbngowda/OpenN3Display/releases"));
  assert.ok(g.includes("docs/SAFETY.md"));
  assert.ok(site(prodDir, "en/guide/index.html").includes('href="/OpenN3TangzlolFPV/en/app/"'), "English guide links to the English app");
  assert.ok(g.includes('href="/OpenN3TangzlolFPV/app/"'));
});

test("a production build refuses an uncommitted tree when it must make the source archive", { skip: prod.dirty ? false : "tree is clean" }, () => {
  assert.throws(() => build({ out: tmp("x") }), /clean, committed tree/);
});

test("app page hands install off to the original app (guide only, no file check, no device write)", () => {
  for (const rel of ["app/index.html", "en/app/index.html"]) {
    const h = site(prodDir, rel);
    assert.ok(h.includes('id="install-howto"'), `${rel}: hand-off section`);
    assert.ok(h.includes("https://github.com/nitinbngowda/OpenN3Display/releases"), `${rel}: releases link`);
    // the SHA-256 step was removed on the Owner's call (2026-12-18): no file input, no hash box
    assert.ok(!/type="file"|pkg-file|pkg-expected|handoff\.js/.test(h), `${rel}: no package-check step`);
    // no write path in the page's code; the copy names the original app as the one that installs,
    // and tells the user up front that installing adds Persistent Root and needs Firmware 01.00.0900
    assert.ok(!/navigator\.usb|requestDevice|run_in_dji_services|rce_cmd/i.test(h), `${rel}: no device code in the page`);
    assert.ok(h.includes("Persistent Root") && h.includes("01.00.1000"), `${rel}: discloses Persistent Root and the firmware limit`);
    // the goggles menu the original installs is English; Thai on the goggles is not shipped yet
    const i = h.indexOf('id="install-howto"'), sec = h.slice(i, h.indexOf("</section>", i));
    assert.ok(rel.startsWith("en/")
      ? /in <b>English<\/b>/.test(sec) && sec.includes("not on the goggles yet")
      : /เป็น<b>ภาษาอังกฤษ<\/b>/.test(sec) && sec.includes("ยังไม่ได้ติดตั้งบนแว่น"), `${rel}: install section says the goggles menu stays English`);
  }
});

test("install steps (Owner 2026-12-18): download link, Zadig with Interface 4 only, eight numbered steps", () => {
  for (const rel of ["app/index.html", "en/app/index.html"]) {
    const h = site(prodDir, rel);
    const i = h.indexOf('id="install-howto"'), sec = h.slice(i, h.indexOf("</section>", i));
    assert.ok(sec.includes('href="https://github.com/nitinbngowda/OpenN3Display/releases/download/v0.4.2/OpenN3Display-Portable-Windows-x64.zip"'), `${rel}: direct download`);
    for (let n = 1; n <= 8; n++) assert.ok(sec.includes(`id="step-${n}"`) && sec.includes(`href="#step-${n}"`), `${rel}: step ${n} and its link`);
    const z = sec.slice(sec.indexOf('id="step-5"'), sec.indexOf('id="step-6"'));
    for (const s of ["Zadig", "List All Devices", "BULK Interface (Interface 4)", "<code>2CA3</code> <code>0020</code> <code>04</code>", "WinUSB", "Install Driver", "Interface 0", "Interface 8"])
      assert.ok(z.includes(s), `${rel}: Zadig step names ${s}`);
    // the drawing is hidden from screen readers and captioned as not a screenshot; its menu hangs off Options
    assert.ok(/class="zw" aria-hidden="true"/.test(z) && /zw-opts"><span class="hl">Options <i>2<\/i><\/span><span class="zw-drop">/.test(z), `${rel}: Zadig drawing`);
    assert.ok(z.includes(rel.startsWith("en/") ? "not a real screenshot" : "ไม่ใช่ภาพหน้าจอจริง"), `${rel}: drawing caption`);
    for (const s of ["Replace Driver"]) assert.ok(z.includes(s), `${rel}: ${s}`);
    assert.ok(sec.includes("<b>Repair now</b>") && sec.includes("Uninstall everything"), `${rel}: upstream button names`);
    // each "done" checkbox is tied to its step heading
    for (let n = 1; n <= 8; n++) assert.ok(sec.includes(`id="step-${n}-h"`) && sec.includes(`aria-describedby="step-${n}-h"`), `${rel}: step ${n} checkbox label`);
  }
});

test("app page ships no install script", () => {
  const stat = path.join(prodDir, "OpenN3TangzlolFPV", "static");
  const dir = path.join(stat, fs.readdirSync(stat)[0]);
  assert.ok(!fs.existsSync(path.join(dir, "handoff.js")), "handoff.js is not shipped");
  // no emitted script carries the original's root channel
  for (const js of fs.readdirSync(dir).filter((n) => n.endsWith(".js")))
    assert.doesNotMatch(fs.readFileSync(path.join(dir, js), "utf8"), /run_in_dji_services|rce_cmd|upgrade_test|vendor_push/, js);
});

test("home, app and guide pages say the site is an install guide, not an installer", () => {
  for (const rel of ["index.html", "en/index.html", "app/index.html", "en/app/index.html", "guide/index.html", "en/guide/index.html"]) {
    const h = site(prodDir, rel);
    const ok = rel.startsWith("en/") ? h.includes("it is not an installer.</b>") : h.includes("ไม่ใช่เว็บติดตั้ง</b>");
    assert.ok(ok, `${rel}: guide-only notice`);
  }
});

test("every page labels Thai on the goggles as a prototype in the menu", () => {
  for (const p of ["", "app/", "guide/", "goggles/", "about/"]) for (const l of ["", "en/"]) {
    const h = site(prodDir, l + p + "index.html");
    assert.ok(l ? h.includes("Thai on the goggles (prototype)") : h.includes("ภาษาไทยบนแว่น (ต้นแบบ)"), l + p);
  }
});
