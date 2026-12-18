// SPDX-License-Identifier: GPL-3.0-or-later
// The Thai menu on the goggles: atlas, every translation, every preview screen.
import test from "node:test";
import assert from "node:assert/strict";
import { read, json } from "./helpers.mjs";
import { GogglesFont } from "../web/src/js/goggles-font.js";
import { layout, checkLayout, parseMenuTable, SCENES, UI } from "../web/src/js/goggles-screens.js";

const atlas = json("web/src/assets/goggles-atlas.json");
const font = new GogglesFont(atlas);
const table = parseMenuTable(read("goggles/thai/menu_th.tsv"));
const th = (s) => table.get(s)?.th ?? s;

test("atlas: three sizes, every Thai letter, Latin unchanged from upstream", () => {
  assert.deepEqual(atlas.sizes.map((s) => s.px), [36, 48, 63]);
  for (const s of atlas.sizes) {
    for (let c = 0x0e01; c <= 0x0e5b; c++) if (c < 0x0e3b || c > 0x0e3e) assert.ok(s.thai[c - 0x0e00], `U+${c.toString(16)} at ${s.px}`);
    assert.equal(Object.keys(s.latin).length, 97);
  }
  const up = read("goggles/upstream/n3_ui_font.h");
  assert.match(up, /\{ 18, 27, 20, 1, -26, 4675 \}, \/\* 0 \*\//);  // a pinned upstream row
  assert.deepEqual(atlas.sizes[0].latin["48"].slice(0, 5), [18, 27, 20, 1, -26]);
});

test("marks have no advance; positional forms only move", () => {
  for (const s of [0, 1, 2]) {
    const plain = font.glyph(s, { form: 0, cp: 0x0e48 }), high = font.glyph(s, { form: 1, cp: 0x0e48 });
    assert.equal(plain.adv, 0);
    assert.ok(high.y < plain.y, "high tone is higher");
    const left = font.glyph(s, { form: 2, cp: 0x0e34 }), p = font.glyph(s, { form: 0, cp: 0x0e34 });
    assert.ok(left.x < p.x, "left form is further left");
    assert.equal(left.w, p.w);
  }
});

test("menu table: every entry translated, no polite particles, placeholders kept, fits upstream buffers", () => {
  assert.ok(table.size >= 60);
  for (const [en, { th: t }] of table) {
    assert.ok(t.trim(), en);
    assert.doesNotMatch(t, /ครับ|ค่ะ|คะ$/, en);
    assert.deepEqual(t.match(/%[sud]/g) ?? [], en.match(/%[sud]/g) ?? [], en);
    const bytes = new TextEncoder().encode(t.replace(/%s/g, "00:12").replace(/%u/g, "5917")).length;
    assert.ok(bytes <= UI.ITEM_BYTES, `${en}: ${t} is longer than a 95-byte item`);
    if (table.get(en).where === "value") assert.ok(bytes <= UI.ROW_VALUE_BYTES - 6, `${en}: ${t} too long for a row value with arrows`);
  }
});

// upstream formats these two into char[32] (n3_ui_draw.h ui_search_card "line", n3_analog_disp.c "trying"):
// 31 bytes with the longest values (a two-character channel, a four-digit frequency)
test("menu table: texts that upstream formats into 32-byte buffers fit them", () => {
  for (const [en, args] of [["Checking %u MHz", ["5917"]], ["Trying %s, %u MHz", ["R5", "5917"]]]) {
    const t = table.get(en)?.th;
    assert.ok(t, en);
    let i = 0;
    const bytes = new TextEncoder().encode(t.replace(/%[su]/g, () => args[i++])).length;
    assert.ok(bytes <= 31, `${en}: ${t} is ${bytes} bytes, upstream's buffer holds 31`);
  }
});

test("FPV terms stay English in the goggles menu", () => {
  for (const term of ["Analog", "NTSC", "MHz", "HUD", "MP4", "SD", "DJI", "PC"]) {
    for (const [en, { th: t }] of table) if (new RegExp(`\\b${term}\\b`).test(en)) assert.match(t, new RegExp(term), `${en} → ${t}`);
  }
});

for (const name of Object.keys(SCENES)) {
  test(`screen ${name}: Thai fits like the English (no overflow, overlap or cut), marks inside the proposed text box`, () => {
    const en = checkLayout(layout(name, font), font);
    for (const r of en) assert.deepEqual(r.issues, [], `upstream English already has ${r.issues} in ${r.s}`);
    const rows = checkLayout(layout(name, font, th), font, UI.TH_UP);
    for (const r of rows) {
      assert.deepEqual(r.issues, [], `${name}: "${r.s}" ${r.issues.join(",")}`);
      assert.equal(r.shortened, false, `${name}: "${r.s}" was shortened`);
    }
  });
}

test("every Thai text, at every size it can take, stays inside the proposed text box", () => {
  for (const [, { th: t }] of table) for (const z of [0, 1, 2]) {
    const e = font.extent(z, t);
    assert.ok(-e.top <= UI.TH_UP[z], `${t} at size ${z}: ${-e.top} rows above`);
    assert.ok(e.bottom <= UI.DOWN[z], `${t} at size ${z}: ${e.bottom} rows below`);
  }
});

test("finding recorded: upstream's text box (ui_up) is too short for stacked Thai marks", () => {
  const e = font.extent(1, "ตั้งค่าขั้นสูง");
  assert.ok(-e.top > UI.UP[1], "if this fails, upstream's box is enough and TH_UP can go");
});

test("fit never leaves a mark without its letter", () => {
  for (const [, { th: t }] of table) for (let max = 30; max < 400; max += 23) {
    const s = font.fit(1, t, max);
    if (s === t) continue;
    assert.ok(s.endsWith("..."));
    const head = s.slice(0, -3);
    assert.ok(t.startsWith(head));
    const next = t.codePointAt(head.length);
    assert.ok(!(next >= 0x0e31 && next <= 0x0e3a) && !(next >= 0x0e47 && next <= 0x0e4e) && next !== 0x0e32 && next !== 0x0e33, `${t} cut before U+${next?.toString(16)}`);
  }
});
