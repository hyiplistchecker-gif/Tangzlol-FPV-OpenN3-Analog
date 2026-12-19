// M5: upstream's goggles renderer with our Thai menu (tools/build-goggles-m5.mjs, goggles/m5).
// The build needs a clean OpenN3Display clone at v0.4.2 (OPENN3_UPSTREAM) and a C compiler; without them those
// tests are skipped (NOT RUN). Nothing here runs on goggles.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { menuThHeader, HEADER } from "../tools/gen-menu-th.mjs";
import { stage, pcTests, findCc, upstreamDir, UPSTREAM_COMMIT, armBuild, findNdk } from "../tools/build-goggles-m5.mjs";
import { GogglesFont } from "../web/src/js/goggles-font.js";
import { UI, WARN_BASE, parseMenuTable } from "../web/src/js/goggles-screens.js";
import { ROOT, read } from "./helpers.mjs";

test("n3_menu_th.h is what menu_th.tsv gives (node tools/gen-menu-th.mjs)", () => {
  assert.equal(fs.readFileSync(HEADER, "utf8"), menuThHeader());
});

const up = upstreamDir();
const haveUpstream = spawnSync("git", ["-C", up, "rev-parse", "HEAD"], { encoding: "utf8" }).stdout?.trim() === UPSTREAM_COMMIT;
const cc = findCc();

test("gen-menu-th refuses a table n3_ui_tr could misread (placeholders, length)", () => {
  assert.throws(() => menuThHeader("Stop %s\tหยุด\tvalue\n"), /placeholders/);
  assert.throws(() => menuThHeader("Stop\tหยุด %s\tvalue\n"), /placeholders/);
  assert.throws(() => menuThHeader("Trying %s, %u MHz\tลอง %u %s\twarn\n"), /placeholders/);
  assert.throws(() => menuThHeader("A %s %s %s\tก %s %s %s\twarn\n"), /placeholders/);
  assert.throws(() => menuThHeader(`Long\t${"ก".repeat(32)}\twarn\n`), /95-byte/);
  assert.throws(() => menuThHeader("Record\tบันทึก\trow\nRecord\tอัด\trow\n"), /twice/);
  assert.match(menuThHeader("Stop %s\tหยุด %s\tvalue\n"), /"Stop %s", "หยุด %s", "value"/);
});

test("menu table: the warning lines are upstream's own texts", { skip: haveUpstream ? false : "NOT RUN: no OpenN3Display v0.4.2 clone (OPENN3_UPSTREAM)" }, () => {
  const src = ["n3_analog_disp.c", "n3_dvr.h", "n3_ui_draw.h"].map((f) => fs.readFileSync(path.join(up, "device", "analog-sdr", f), "utf8")).join("\n");
  for (const [en, { where }] of parseMenuTable(read("goggles/thai/menu_th.tsv")))
    if (where === "warn" && !en.includes("%")) assert.ok(src.includes(`"${en}"`), `${en} is not a text of OpenN3Display v0.4.2`);
});

test("the warning size rule never changes an English warning (upstream has no such rule)", () => {
  const font = new GogglesFont(JSON.parse(read("web/src/assets/goggles-atlas.json")));
  let s = "";
  for (let c = 32; c < 127; c++) s += String.fromCharCode(c);
  const e = font.extent(UI.TEXT, s);
  assert.ok(-e.top <= WARN_BASE * UI.SCALE && e.bottom <= (UI.WARN_H - WARN_BASE) * UI.SCALE, JSON.stringify(e));
});

test("goggles build: upstream's tests unchanged and the Thai test pass on the patched source", { skip: !haveUpstream ? "NOT RUN: no OpenN3Display v0.4.2 clone (OPENN3_UPSTREAM)" : !cc ? "NOT RUN: no C compiler on PATH" : false }, () => {
  stage();
  const lines = pcTests(cc);
  assert.equal(lines.length, 4);
  for (const l of lines) assert.match(l, /^\w+: [1-9]\d* checks, 0 failed$/, l);
  assert.match(lines[3], /^thai: /);
});

test("goggles build: n3_analog_disp compiles for the goggles (aarch64) with the Thai menu", { skip: !haveUpstream ? "NOT RUN: no OpenN3Display v0.4.2 clone" : !findNdk() ? "NOT RUN: no Android NDK" : false }, () => {
  stage();
  const r = armBuild();
  assert.ok(r && r.bytes > 100000 && /^[0-9a-f]{64}$/.test(r.sha));
  assert.match(fs.readFileSync(path.join(ROOT, "out", "m5", "arm64", "README.txt"), "utf8"), /NOT RUN on goggles/);
});
