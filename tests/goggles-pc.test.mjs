// SPDX-License-Identifier: GPL-3.0-or-later
// The PC build of our Thai menu mod renders every goggles screen offline. Needs a C compiler (cc/gcc/clang) on
// PATH; without one the test is skipped and reported as NOT RUN. Pixel parity of the text with the JavaScript
// (goggles font) renderer is covered by tests/cross-c.test.mjs; here we check the whole PC pipeline and its PNGs.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { ROOT, read } from "./helpers.mjs";
import { parseMenuTable, SCENES } from "../web/src/js/goggles-screens.js";
import { buildGogglesPc } from "../tools/build-goggles-pc.mjs";
import { encodePng, ppmToPng } from "../tools/png.mjs";

const cc = ["cc", "gcc", "clang"].find((c) => spawnSync(c, ["--version"]).status === 0);
const scenes = Object.keys(SCENES);

test("PNG writer round-trips a known image", () => {
  const png = encodePng(2, 1, Buffer.from([255, 0, 0, 0, 255, 0]));
  assert.equal(png.slice(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(png.readUInt32BE(16), 2);   // IHDR width
  assert.equal(png.readUInt32BE(20), 1);   // IHDR height
  const ppm = Buffer.concat([Buffer.from("P6\n2 1\n255\n"), Buffer.from([1, 2, 3, 4, 5, 6])]);
  assert.equal(ppmToPng(ppm).readUInt32BE(16), 2);
});

test("PC build renders every goggles screen to a 1920x1080 PNG", { skip: !cc && "NOT RUN: no C compiler on PATH" }, () => {
  const { pngs } = buildGogglesPc({ quiet: true });
  assert.equal(pngs.length, scenes.length * 2, "one PNG per scene per language");
  for (const name of scenes) for (const lang of ["en", "th"]) {
    const p = path.join(ROOT, "out", "goggles", `${name}.${lang}.png`);
    const b = fs.readFileSync(p);
    assert.equal(b.slice(0, 8).toString("hex"), "89504e470d0a1a0a", `${name}.${lang}: PNG signature`);
    assert.equal(b.readUInt32BE(16), 1920, `${name}.${lang}: width`);
    assert.equal(b.readUInt32BE(20), 1080, `${name}.${lang}: height`);
  }
});

test("the dump the renderer reads carries the Thai (and English) from menu_th.tsv", { skip: !cc && "NOT RUN: no C compiler on PATH" }, () => {
  buildGogglesPc({ quiet: true });
  const dump = read("out/goggles/screens.dump");
  const table = parseMenuTable(read("goggles/thai/menu_th.tsv"));
  assert.match(dump, /SCENE main th\n/);
  // a Thai menu label the main screen shows, drawn by the C mod, is in the th dump and not in the en dump
  const th = dump.slice(dump.indexOf("SCENE main th"), dump.indexOf("END", dump.indexOf("SCENE main th")));
  const en = dump.slice(dump.indexOf("SCENE main en"), dump.indexOf("END", dump.indexOf("SCENE main en")));
  assert.ok(th.includes(table.get("Channel").th) && !en.includes(table.get("Channel").th), "Channel is Thai in th, English in en");
  assert.ok(en.includes("Channel"), "Channel stays English in en");
});
