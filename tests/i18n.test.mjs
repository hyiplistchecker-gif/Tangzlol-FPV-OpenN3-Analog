// SPDX-License-Identifier: GPL-3.0-or-later
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ROOT, json } from "./helpers.mjs";

const th = json("web/src/i18n/th.json"), en = json("web/src/i18n/en.json");

test("Thai and English have the same keys, none empty", () => {
  assert.deepEqual(Object.keys(th).sort(), Object.keys(en).sort());
  for (const [k, v] of Object.entries(th)) assert.ok(v.trim(), `th ${k}`);
  for (const [k, v] of Object.entries(en)) assert.ok(v.trim(), `en ${k}`);
});

test("Thai UI has no polite particles (WEB_THAI_STYLE)", () => {
  for (const [k, v] of Object.entries(th)) assert.doesNotMatch(v, /ครับ|ค่ะ|นะคะ/, k);
});

test("same links, tags and placeholders in both languages", () => {
  const shape = (v) => ({ links: (v.match(/href="[^"]+"/g) ?? []).sort(), code: (v.match(/<code>[^<]*<\/code>/g) ?? []).sort(), ph: (v.match(/\{\{\w+\}\}/g) ?? []).sort() });
  for (const k of Object.keys(th)) {
    // the Goggles 3 link points to the other language's page on purpose
    if (k === "msg.other_goggles") continue;
    assert.deepEqual(shape(th[k]), shape(en[k]), k);
  }
});

test("terms FPV pilots know stay in English in Thai text", () => {
  for (const term of ["Analog", "Firmware", "USB", "WebUSB", "DVR", "OpenN3Display", "Windows", "SHA-256"]) {
    for (const [k, v] of Object.entries(en)) if (v.includes(term) && !["meta.other_lang_label"].includes(k)) {
      const thai = th[k];
      if (term === "Firmware" && /firmware/i.test(thai)) continue;
      if (/[\u0e00-\u0e7f]/.test(thai)) assert.ok(thai.toLowerCase().includes(term.toLowerCase()), `${k}: ${term} missing in Thai`);
    }
  }
});

test("every key a page or script uses exists", () => {
  const used = new Set();
  const dir = path.join(ROOT, "web", "src");
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of walk(dir).filter((f) => /\.(html|js)$/.test(f))) {
    const s = fs.readFileSync(f, "utf8");
    for (const m of s.matchAll(/\{\{t:([\w.]+)\}\}/g)) used.add(m[1]);
    for (const m of s.matchAll(/\bt\("([\w.]+)"\)/g)) used.add(m[1]);
  }
  for (const k of used) assert.ok(k in th, `missing ${k}`);
  // keys built at run time
  for (const p of ["status.", "act.", "why.", "progress.", "integrity."]) assert.ok(Object.keys(th).some((k) => k.startsWith(p)));
});

test("the required Thai wording is there", () => {
  assert.equal(th["app.title"], "เชื่อมต่อแว่นของคุณ");
  assert.equal(th["app.connect"], "เชื่อมต่อแว่น");
  assert.equal(th["site.for"], "สำหรับ DJI Goggles N3");
  assert.equal(th["info.unknown"], "ไม่สามารถตรวจสอบได้");
  assert.equal(th["credit.disclaimer"], "โครงการนี้พัฒนาต่อยอดจาก OpenN3Display โดย Tangzlol_FPV เพื่อเพิ่มภาษาไทยและปรับปรุงประสบการณ์ใช้งานผ่านเว็บไซต์ ไม่มีส่วนเกี่ยวข้องและไม่ได้รับการรับรองจาก DJI หรือทีมผู้พัฒนาโครงการต้นฉบับ");
  for (const k of ["status.not_installed", "status.ready", "status.update", "status.needs_check", "status.unknown"]) assert.ok(th[k]);
  assert.deepEqual(["act.install", "act.update", "act.repair", "act.uninstall", "act.backup", "act.check", "act.report"].map((k) => th[k]),
    ["ติดตั้ง Analog", "อัปเดต", "ตรวจสอบและซ่อมแซม", "ถอนการติดตั้ง", "สำรองข้อมูล", "ตรวจสอบการเชื่อมต่อ", "ดาวน์โหลดรายงานปัญหา"]);
});
