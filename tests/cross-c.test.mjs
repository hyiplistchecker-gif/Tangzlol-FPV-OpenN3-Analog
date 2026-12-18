// SPDX-License-Identifier: GPL-3.0-or-later
// The C renderer (goggles/thai/n3_thai.h, what would go on the goggles) and the JavaScript one draw the same pixels.
// Needs a C compiler (cc or gcc) on PATH; without one the test is skipped and reported as NOT RUN.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { ROOT, read, json } from "./helpers.mjs";
import { GogglesFont } from "../web/src/js/goggles-font.js";
import { parseMenuTable } from "../web/src/js/goggles-screens.js";

const cc = ["cc", "gcc", "clang"].find((c) => spawnSync(c, ["--version"]).status === 0);
test("C and JavaScript renderers agree, C shaping vectors pass", { skip: !cc && "NOT RUN: no C compiler on PATH" }, () => {
  const out = path.join(ROOT, "out");
  fs.mkdirSync(out, { recursive: true });
  const exe = path.join(out, process.platform === "win32" ? "test_n3_thai.exe" : "test_n3_thai");
  const c = spawnSync(cc, ["-O2", "-std=c11", "-Wall", "-I", "goggles/upstream", "-I", "goggles/thai", "goggles/thai/test_n3_thai.c", "-o", exe], { cwd: ROOT, encoding: "utf8" });
  assert.equal(c.status, 0, c.stderr);
  const r = spawnSync(exe, ["goggles/thai/vectors.tsv", "goggles/thai/menu_th.tsv"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout.split("\n").filter((l) => l.startsWith("FAIL")).join("\n"));
  const font = new GogglesFont(json("web/src/assets/goggles-atlas.json"));
  const fnv = (b) => { let h = 2166136261; for (const v of b) h = Math.imul(h ^ v, 16777619) >>> 0; return h.toString(16).padStart(8, "0"); };
  const renders = r.stdout.split(/\r?\n/).filter((l) => l.startsWith("RENDER "));
  assert.equal(renders.length, parseMenuTable(read("goggles/thai/menu_th.tsv")).size * 3);
  for (const line of renders) {
    const [, size, hash, ...text] = line.split(" ");
    const s = text.join(" ");
    const buf = new Uint8Array(1400 * 120);
    font.draw(buf, 1400, 120, Number(size), 10, 90, s);
    assert.equal(fnv(buf), hash, `size ${size}: ${s}`);
  }
  assert.match(r.stdout, /RESULT vectors=\d+ cuts=\d+ texts=\d+ fails=0/);
});
