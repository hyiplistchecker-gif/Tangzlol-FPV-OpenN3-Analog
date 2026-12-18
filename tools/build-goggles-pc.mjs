// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV: build our Thai N3 analog menu mod on a PC and render every menu screen to a PNG.
// No goggles are touched. This is the "install on PC" of the mod: it compiles our own files (goggles/thai/
// n3_thai.h, n3_ui_font_th.h) and draws the same screens the website previews (web/src/js/goggles-screens.js).
//
//   node tools/build-goggles-pc.mjs            # -> out/goggles/<scene>.<lang>.png  (+ .ppm)
//
// Steps: 1) dump the website's screen layout; 2) compile goggles/thai/n3_menu_pc.c with cc/gcc; 3) run it to
// write a PPM per screen; 4) convert each PPM to PNG. Needs a C compiler (cc or gcc) on PATH.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ppmToPng } from "./png.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "out", "goggles");
const run = (cmd, args) => spawnSync(cmd, args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

function findCc() {
  for (const c of ["cc", "gcc", "clang"]) if (spawnSync(c, ["--version"]).status === 0) return c;
  return null;
}

export function buildGogglesPc({ quiet = false } = {}) {
  const say = (m) => { if (!quiet) console.log(m); };
  const cc = findCc();
  if (!cc) throw new Error("no C compiler (cc, gcc or clang) on PATH");

  // 1) dump the website's layout
  const dump = run(process.execPath, ["tools/dump-screens.mjs"]);
  if (dump.status !== 0) throw new Error("dump-screens failed:\n" + dump.stderr);
  say(dump.stdout.trim());

  // 2) compile our mod's PC renderer
  fs.mkdirSync(OUT, { recursive: true });
  const exe = path.join(ROOT, "out", process.platform === "win32" ? "n3_menu_pc.exe" : "n3_menu_pc");
  const c = run(cc, ["-O2", "-std=c11", "-Wall", "-Wextra", "-I", "goggles/upstream", "-I", "goggles/thai",
    "goggles/thai/n3_menu_pc.c", "-o", exe]);
  if (c.status !== 0) throw new Error("compile failed:\n" + c.stderr);
  say(`compiled goggles/thai/n3_menu_pc.c with ${cc}`);

  // 3) render every screen to a PPM
  const r = run(exe, ["out/goggles/screens.dump", "out/goggles"]);
  if (r.status !== 0) throw new Error("renderer failed:\n" + r.stderr + r.stdout);
  const ppms = r.stdout.split(/\r?\n/).filter((l) => l.startsWith("WROTE ")).map((l) => l.slice(6).trim());

  // 4) PPM -> PNG
  if (ppms.length === 0) throw new Error("renderer wrote no screens");
  const pngs = [];
  for (const ppm of ppms) {
    const png = ppm.replace(/\.ppm$/, ".png");
    fs.writeFileSync(png, ppmToPng(fs.readFileSync(ppm)));
    pngs.push(png);
  }
  say(`rendered ${pngs.length} screens -> ${path.relative(ROOT, OUT)}/<scene>.<lang>.png`);
  return { exe, ppms, pngs };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    buildGogglesPc();
  } catch (e) {
    console.error("build-goggles-pc: " + e.message);
    process.exit(1);
  }
}
