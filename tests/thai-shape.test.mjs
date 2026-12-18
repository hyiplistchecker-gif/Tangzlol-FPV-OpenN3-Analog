// SPDX-License-Identifier: GPL-3.0-or-later
import test from "node:test";
import assert from "node:assert/strict";
import { read } from "./helpers.mjs";
import { shape, notation, cutOk } from "../web/src/js/thai-shape.js";

const vectors = read("goggles/thai/vectors.tsv").split(/\r?\n/).filter((l) => l && !l.startsWith("#")).map((l) => l.split("\t"));

test("shaping vectors (same file as the C test)", () => {
  assert.ok(vectors.length >= 25);
  for (const [input, want] of vectors) assert.equal(notation(shape(input)), want, input);
});

test("text without Thai is unchanged", () => {
  for (const s of ["Analog", "R5  -62 dB", "‹ 16:9 ›", "MP4 + HUD"]) {
    assert.deepEqual(shape(s).map((g) => g.cp), Array.from(s, (c) => c.codePointAt(0)));
    assert.ok(shape(s).every((g) => g.form === 0));
  }
});

test("no cut before a mark or a following vowel, none after a leading vowel", () => {
  const cps = (s) => Array.from(s, (c) => c.codePointAt(0));
  assert.equal(cutOk(cps("กิ"), 1), false);
  assert.equal(cutOk(cps("กำ"), 1), false);
  assert.equal(cutOk(cps("เก"), 1), false);
  assert.equal(cutOk(cps("กก"), 1), true);
});
