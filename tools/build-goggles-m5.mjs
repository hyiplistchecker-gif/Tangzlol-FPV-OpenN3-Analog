// SPDX-License-Identifier: GPL-3.0-or-later
// M5: upstream's goggles renderer (OpenN3Display v0.4.2, n3_analog_disp) with our Thai menu, built from source.
//   1. copies upstream's device/ from a clean clone at 38f6c0dc (OPENN3_UPSTREAM, default ../openn3-research/OpenN3Display)
//      to out/m5/src, applies goggles/m5/n3_ui_draw.thai.patch and adds our headers;
//   2. PC: upstream's own draw/menu/hud tests on the patched tree without N3_UI_THAI (the patch changes nothing
//      then), and goggles/m5/test_n3_ui_thai.c with it (needs cc, gcc or clang);
//   3. goggles (aarch64, Android NDK): n3_analog_disp with -DN3_UI_THAI to out/m5/arm64, when an NDK is found
//      (ANDROID_NDK_HOME, ANDROID_NDK_ROOT or the newest under %LOCALAPPDATA%/Android/Sdk/ndk); otherwise NOT RUN.
// Builds only. It copies nothing to goggles and installs nothing: the binary is for review, never run on goggles
// (NOT RUN) and not to be shared until the Owner decides the GPL section 7 question (docs/M5_PLAN.md).
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { menuThHeader, HEADER } from "./gen-menu-th.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const UPSTREAM_COMMIT = "38f6c0dcd09d975707f760bfec55e35827adbafa";
const OUT = path.join(root, "out", "m5");
const SRC = path.join(OUT, "src");
const SDR = path.join(SRC, "device", "analog-sdr");
const OURS = ["goggles/thai/n3_thai.h", "goggles/thai/n3_ui_font_th.h", "goggles/thai/n3_menu_th.h", "goggles/m5/n3_ui_thai.h"];
const exe = process.platform === "win32" ? ".exe" : "";

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", ...opts });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${path.basename(cmd)} ${args.slice(0, 3).join(" ")} … failed (${r.status}):\n${r.stdout ?? ""}${r.stderr ?? ""}`);
  return r;
}

export function upstreamDir() {
  return path.resolve(process.env.OPENN3_UPSTREAM || path.join(root, "..", "openn3-research", "OpenN3Display"));
}

export function findCc() {
  for (const cc of ["cc", "gcc", "clang"]) {
    const r = spawnSync(cc, ["--version"], { encoding: "utf8" });
    if (!r.error && r.status === 0) return cc;
  }
  return null;
}

export function findNdk() {
  const roots = [process.env.ANDROID_NDK_HOME, process.env.ANDROID_NDK_ROOT].filter(Boolean);
  const base = path.join(process.env.LOCALAPPDATA || "", "Android", "Sdk", "ndk");
  if (process.env.LOCALAPPDATA && fs.existsSync(base))
    roots.push(...fs.readdirSync(base).sort((a, b) => b.localeCompare(a, undefined, { numeric: true })).map((d) => path.join(base, d)));
  for (const r of roots) {
    const host = process.platform === "win32" ? "windows-x86_64" : process.platform === "darwin" ? "darwin-x86_64" : "linux-x86_64";
    const bin = path.join(r, "toolchains", "llvm", "prebuilt", host, "bin");
    if (fs.existsSync(path.join(bin, `clang${exe}`))) return { root: r, bin };
  }
  return null;
}

/** out/m5/src: upstream's device/ at UPSTREAM_COMMIT, patched, with our headers. */
export function stage() {
  const up = upstreamDir();
  const head = run("git", ["-C", up, "rev-parse", "HEAD"]).stdout.trim();
  if (head !== UPSTREAM_COMMIT) throw new Error(`${up} is at ${head}, want ${UPSTREAM_COMMIT} (OpenN3Display v0.4.2)`);
  const dirty = run("git", ["-C", up, "status", "--porcelain", "--", "device"]).stdout.trim();
  if (dirty) throw new Error(`${up}/device has local changes:\n${dirty}`);
  if (fs.readFileSync(HEADER, "utf8") !== menuThHeader()) throw new Error("goggles/thai/n3_menu_th.h is out of date: node tools/gen-menu-th.mjs");
  fs.rmSync(SRC, { recursive: true, force: true });
  fs.mkdirSync(SRC, { recursive: true });
  fs.cpSync(path.join(up, "device"), path.join(SRC, "device"), { recursive: true });
  // out/ is inside this repo: from a folder in it git apply would skip the paths; --directory places them
  const into = path.relative(root, SRC).split(path.sep).join("/");
  run("git", ["apply", "--whitespace=nowarn", `--directory=${into}`, path.join(root, "goggles", "m5", "n3_ui_draw.thai.patch")], { cwd: root });
  if (!fs.readFileSync(path.join(SDR, "n3_ui_draw.h"), "utf8").includes("n3_ui_thai.h")) throw new Error("the Thai patch did not apply");
  for (const f of OURS) fs.copyFileSync(path.join(root, f), path.join(SDR, path.basename(f)));
  fs.copyFileSync(path.join(root, "goggles", "m5", "test_n3_ui_thai.c"), path.join(SDR, "test_n3_ui_thai.c"));
  return SRC;
}

/** PC tests; null when there is no C compiler (NOT RUN). */
export function pcTests(cc = findCc()) {
  if (!cc) return null;
  const bin = path.join(OUT, "pc");
  fs.mkdirSync(bin, { recursive: true });
  const flags = ["-O2", "-Wall", "-Wextra", "-Wno-unused-function", "-I", SDR];
  const upstream = path.join(bin, `test_n3_ui${exe}`), thai = path.join(bin, `test_n3_ui_thai${exe}`);
  run(cc, [...flags, "-o", upstream, path.join(SDR, "test_n3_ui.c")]);
  run(cc, [...flags, "-DN3_UI_THAI", "-o", thai, path.join(SDR, "test_n3_ui_thai.c")]);
  const lines = [];
  for (const suite of ["draw", "menu", "hud"]) lines.push(run(upstream, [suite], { cwd: bin }).stdout.trim());
  lines.push(run(thai, [], { cwd: bin }).stdout.trim());
  return lines;
}

/** n3_analog_disp for the goggles; null when there is no NDK (NOT RUN). Flags as upstream's build_userspace.ps1. */
export function armBuild(ndk = findNdk()) {
  if (!ndk) return null;
  const dir = path.join(OUT, "arm64");
  fs.mkdirSync(dir, { recursive: true });
  const elf = path.join(OUT, "n3_analog_disp.elf"), out = path.join(dir, "n3_analog_disp");
  run(path.join(ndk.bin, `clang${exe}`), ["--target=aarch64-linux-android28", "-O3", "-mcpu=cortex-a55", "-mno-outline-atomics",
    "-Wall", "-Wextra", "-Werror=incompatible-pointer-types", "-I", path.join(SRC, "device", "pc-display", "include"), "-Wno-cpp",
    "-DN3_UI_THAI", "-o", elf, path.join(SDR, "n3_analog_disp.c"), "-ldl"]);
  run(path.join(ndk.bin, `llvm-strip${exe}`), ["-o", out, elf]);
  const bytes = fs.readFileSync(out);
  if (bytes.readUInt32BE(0) !== 0x7f454c46 || bytes[4] !== 2 || bytes.readUInt16LE(18) !== 183)
    throw new Error("n3_analog_disp is not a 64-bit ARM ELF");
  const sha = crypto.createHash("sha256").update(bytes).digest("hex");
  fs.writeFileSync(path.join(dir, "SHA256SUMS.txt"), `${sha}  n3_analog_disp\n`);
  fs.writeFileSync(path.join(dir, "README.txt"),
    `n3_analog_disp of OpenN3Display v0.4.2 (${UPSTREAM_COMMIT.slice(0, 8)}) with the Thai menu of OpenN3 Mod Tangzlol_FPV,\n` +
    `built by tools/build-goggles-m5.mjs with the NDK in ${path.basename(ndk.root)} (upstream used 26.1.10909125).\n` +
    `NOT RUN on goggles. Do not install or share: see docs/M5_PLAN.md (GPL section 7 permission still open).\n`);
  return { file: out, sha, bytes: bytes.length, ndk: path.basename(ndk.root) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  stage();
  console.log(`staged upstream ${UPSTREAM_COMMIT.slice(0, 8)} + Thai patch in ${path.relative(root, SRC)}`);
  const pc = pcTests();
  console.log(pc ? pc.join("\n") : "PC tests: NOT RUN (no C compiler on PATH)");
  const arm = armBuild();
  console.log(arm ? `goggles build: ${path.relative(root, arm.file)} (${arm.bytes} bytes, NDK ${arm.ndk}) sha256 ${arm.sha}\nNOT RUN on goggles.`
    : "goggles build: NOT RUN (no Android NDK found)");
}
