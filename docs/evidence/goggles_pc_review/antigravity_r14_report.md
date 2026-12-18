# Antigravity Review — Round 14: OpenN3 Mod Tangzlol_FPV (Thai Menu PC Render Build)

- **Target commit:** `35777bd` (`d7a3419..35777bd`, detached clone `C:\Users\thani\openn3-review\r14-ag\repo`, untouched)
- **Diff reviewed:** `C:\Users\thani\openn3-review\r14-ag\changes_d7a3419_to_head.diff` (17 files, +434 / −5)
- **Upstream reference:** `C:\Users\thani\openn3-research\OpenN3Display` v0.4.2 (`38f6c0d`)
- **Toolchain used (scratch clone):** Node `v24.20.0`, GCC `16.2.0` (`C:\Users\thani\tools\w64devkit\bin`, invoked via `cc` / `gcc`)
- **Scratch workspace:** `C:\Users\thani\openn3-review\r14-ag\scratch` (`repo-copy`, `prod-build`, `verify_r14.mjs`, `pc-edge`)
- **Mode:** Read-only (no repo edits, no installs, no USB access, no push/deploy)

## Executive Summary

Commit `35777bd` adds a clean, self-contained, offline PC renderer (`goggles/thai/n3_menu_pc.c`), single-source layout dumper (`tools/dump-screens.mjs`), dependency-free PNG writer (`tools/png.mjs`), build runner (`tools/build-goggles-pc.mjs`), tests (`tests/goggles-pc.test.mjs`), docs/evidence PNGs, and a small reference section on `/goggles/`.

- **No BLOCKER or MAJOR findings.** Nothing writes to devices, roots, bypasses firmware, or adds external page requests.
- **Landing `35777bd`:** Safe to land. All 14 rendered PNGs are valid 1920×1080 truecolour RGB PNGs; all 4 committed samples in `docs/evidence/goggles_pc/` match the fresh render byte-for-byte and pixel-for-pixel; `screens.dump` matches `web/src/js/goggles-screens.js` `layout()` identically; C↔JS text pixel parity (`cross-c.test.mjs`) passes; production build succeeds (`0.1.0-dev-35777bda`, 35 files, CSP `self`-only).
- **Deploying the site (separate note):** Wait until `35777bd` is pushed/merged to `main` on GitHub before deploying the updated web page, because `goggles.pc_how` links to `.../blob/main/docs/THAI_MENU_PC.md` and `.../tree/main/goggles/thai`. (Live URL status was NOT RUN.)
- **Test-count note:** On a clean tree, actual results are **61 pass / 0 fail / 1 skip** with compiler on PATH (developer reported 62/0/0) and **58 pass / 0 fail / 4 skip** without compiler (developer reported 59/3 NOT RUN) because `tests/build.test.mjs:113` skips when the tree is clean.

---

## Checks & Evidence

### 1. Safety and Scope
- **Offline PC only, no device writes / root / firmware bypass:** Verified across the full diff. `goggles/thai/n3_menu_pc.c` includes only `<stdio.h>`, `<stdlib.h>`, `<string.h>`, and `"n3_thai.h"` (`fopen`/`fgets`/`fwrite`/`fclose`/`printf`/`fprintf`/`perror`). `tools/dump-screens.mjs`, `tools/png.mjs`, and `tools/build-goggles-pc.mjs` only read/write local files under `out/goggles/` and run `node`, `cc`/`gcc`/`clang`, and `out/n3_menu_pc(.exe)`. Zero USB, ADB, serial, network, or firmware code.
- **No third-party resource loads (CSP `self`-only):** Confirmed in `prod-build/_headers` (`default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'; object-src 'none'`). `tests/build.test.mjs` ("no request leaves the site") passed. The new URLs in `goggles.pc_how` are standard `<a href>` navigation links, not embedded/fetched assets.
- **Guide-not-installer & PC prototype labelling:** Confirmed in `prod-build` (`build.test.mjs` passed for home/app/guide/menu checks) and in `goggles.pc_note`, `docs/THAI_MENU_PC.md:58`, `goggles/thai/n3_menu_pc.c:125-126`, `docs/CHANGELOG.md:31`, and `docs/ROADMAP.md:10`. No claim of hardware verification.
- Minor wording over-claims/imprecisions are listed below (`docs/THAI_MENU_PC.md:57,79,80`, `en.json:264`, `th.json:264`).

### 2. Licensing and Credit
- **SPDX headers:** `goggles/thai/n3_menu_pc.c`, `goggles/thai/n3_thai.h`, `goggles/thai/gen_atlas.py`, `tools/dump-screens.mjs`, `tools/png.mjs`, `tools/build-goggles-pc.mjs`, and `tests/goggles-pc.test.mjs` all carry `SPDX-License-Identifier: GPL-3.0-or-later`.
- **Upstream `n3_ui_draw.h` approximation:** `n3_menu_pc.c` redrawing boxes and backdrop to approximate OpenN3Display v0.4.2 `device/analog-sdr/n3_ui_draw.h` (GPL-3.0-or-later) is consistent with GPL-3.0-or-later and is credited in `n3_menu_pc.c:123-124`, `THIRD_PARTY_NOTICES.md:26-28`, and `docs/THAI_MENU_PC.md:88-90`.
- **Fonts:**
  - `goggles/upstream/n3_ui_font.h`: `SPDX-License-Identifier: Apache-2.0` (Roboto Medium 2.137, Copyright 2011 Google Inc.), `goggles/upstream/LICENSE-Roboto.txt` present.
  - `goggles/thai/n3_ui_font_th.h`: `SPDX-License-Identifier: OFL-1.1` (Noto Sans Thai Regular, Copyright 2022 The Noto Project Authors), `goggles/thai/OFL-NotoSansThai.txt` present; `#include "n3_ui_font.h"` pulls in Roboto for Latin glyphs.
  - `THIRD_PARTY_NOTICES.md:20-28` accurately lists all files and licenses.
- Minor attribution gaps in `goggles.pc_note` and `docs/THAI_MENU_PC.md` are recorded below.
- Note: GPL-3.0 section 7 additional permission exception for linking `n3_thai.h` with closed DJI libraries (`docs/LICENSE_AUDIT.md:17-19`, `docs/ROADMAP.md:10`) is NOT required for this standalone offline PC renderer and remains appropriately tracked as a pre-M5 prerequisite.

### 3. Correctness
- **Strict compile check:** `gcc -O2 -std=c11 -Wall -Wextra -Wpedantic -I goggles/upstream -I goggles/thai goggles/thai/n3_menu_pc.c -o ..\n3_menu_pc_strict.exe` — exit `0`, **zero warnings**.
- **PC build (`npm.cmd run goggles:pc`):** exit `0`.
  - `dump-screens: 7 scenes x 2 languages -> out/goggles/screens.dump`
  - `compiled goggles/thai/n3_menu_pc.c with cc`
  - `rendered 14 screens -> out\goggles/<scene>.<lang>.png`
- **Test suite (`npm.cmd test`, GCC on PATH):** exit `0` — **62 tests, 61 pass, 0 fail, 1 skipped** (`a production build refuses an uncommitted tree when it must make the source archive # tree is clean`).
  - `C and JavaScript renderers agree, C shaping vectors pass` — PASS (`6966 ms`).
  - `PNG writer round-trips a known image` — PASS.
  - `PC build renders every goggles screen to a 1920x1080 PNG` — PASS.
  - `the dump the renderer reads carries the Thai (and English) from menu_th.tsv` — PASS.
- **Test suite (`npm.cmd test`, no C compiler on PATH):** exit `0` — **62 tests, 58 pass, 0 fail, 4 skipped** (3 `NOT RUN: no C compiler on PATH` + 1 `# tree is clean`).
- **Dump vs web layout (no drift):** `verify_r14.mjs` confirmed `out/goggles/screens.dump` matches `layout()` from `web/src/js/goggles-screens.js` byte-for-byte. Stats: `322` lines, max line `110` bytes (well under `line[1024]`), `0` non-integer coordinates, `0` malformed colors, `0` out-of-range sizes, `0` leading-space texts.
- **PNG writer & output validation (`verify_r14.mjs`):**
  - `tools/png.mjs` implements standard PNG signature, CRC32 (poly `0xedb88320`, init/xor `0xffffffff`, unsigned `>>> 0`), chunk framing (`len`, `type`, `data`, `crc`), IHDR (13 bytes, 8-bit RGB colour type 2, comp 0, filter 0, interlace 0), scanline filter byte `0`, `zlib.deflateSync` (level 9), and empty `IEND`.
  - All 14 rendered PNGs (`main`, `picture`, `advanced`, `loading`, `nosignal`, `search`, `leave` × `en`, `th`): valid signature, chunk order `IHDR(13),IDAT(...),IEND(0)`, CRC32 match on every chunk, `1920×1080` RGB8, exact decompressed size `1080 * (1920 * 3 + 1)` bytes, filter byte `0` on every row, zero trailing bytes.
  - All 4 committed samples in `docs/evidence/goggles_pc/` (`main.en.png`, `main.th.png`, `advanced.th.png`, `search.th.png`): **byte-identical and pixel-identical** to fresh output.
- **Visual inspection (via `read_file`):** Inspected `main.en.png`, `main.th.png`, `picture.th.png`, `advanced.th.png`, `loading.th.png`, `nosignal.th.png`, `search.th.png`, `leave.th.png`. Thai vowels and tone marks are cleanly placed with no clipping. Stacked title `ตั้งค่าขั้นสูง` (`advanced.th.png`) has `extTop=-53`, `TH_UP[1]=56`, `panelTop=102`, `clipTop=112`, `inkTop=115` → `13 px` clear top margin inside the panel.
- **Memory safety audit:**
  - `goggles/thai/n3_thai.h:22-38` (`n3_utf8`): safe on truncated UTF-8 (stops at NUL), overlong sequences, UTF-16 surrogates, and `> U+10FFFF` (returns `0xFFFDu`).
  - `goggles/thai/n3_menu_pc.c`: several unchecked input/parse cases exist on malformed dumps (reproduced `SCENE onlyone` and `BOX ... ff` in `verify_r14.mjs`); listed as `MINOR` below. None trigger on `tools/dump-screens.mjs` output.

### 4. Accuracy vs Upstream v0.4.2 (`38f6c0d`)
- All 44 `menu_th.tsv` entries rendered across the 7 `SCENES` match upstream `device/analog-sdr/n3_ui_draw.h` and `n3_analog_disp.c` verbatim.
- Hiding corner HUD pills while searching (`goggles-screens.js:170`, seen in `search.th.png`) matches upstream `n3_analog_disp.c:1203` (`.status_line = ic->show_osd && !searching`).
- Fit tests pass for all 7 scenes in both English (`UI.UP`) and Thai (`UI.TH_UP`) with zero overflow, overlap, truncation, or mark clipping.
- 4 upstream pages from `n3_menu.h` / `n3_ui_draw.h` (`MP_CHANNEL`, `MP_RECORDINGS`, `MP_NOSTICK`, `MP_ASK_SCAN`) are not in `SCENES` (so 22 of 66 `menu_th.tsv` strings are not rendered as full screens, though `cross-c.test.mjs` renders all 66).
- Pre-existing string discrepancies in `menu_th.tsv` (not changed in `35777bd`) are noted below.

### 5. Web + i18n
- `goggles.pc_title`, `goggles.pc_p`, `goggles.pc_how`, `goggles.pc_note`: exact key, `href`, `<code>`, and placeholder parity between `th.json` and `en.json` (`tests/i18n.test.mjs` PASS). No polite particles. FPV term rule respected.
- Accessibility (`web/src/pages/goggles.html:33-38`): clean `<section class="card">`, correct `<h2>` nesting under `<h1>`, descriptive link text (`docs/THAI_MENU_PC.md`, `goggles/thai`), inherits WCAG AA palette tokens and global `:focus-visible` ring from `web/src/css/app.css`.
- **Production build:** `node tools/build.mjs --out C:\Users\thani\openn3-review\r14-ag\scratch\prod-build` — exit `0`, `built 0.1.0-dev-35777bda (35 files)`, source archive `openn3-mod-tangzlol-fpv-35777bda-src.tar.gz` (`930,049` bytes). Zero regressions on home/app/guide/about pages or tests.

### 6. Landing `35777bd` vs Deploying Web Changes
- **Landing `35777bd`:** Ready to land (0 BLOCKER, 0 MAJOR).
- **Deploying the website (separate decision):** Safe as a small reference section once **`35777bd` is pushed/merged to `main` on `hyiplistchecker-gif/Tangzlol-FPV-OpenN3-Analog`**. Deploying before pushing `35777bd` to `main` would leave the `docs/THAI_MENU_PC.md` link in `goggles.pc_how` returning 404 and `goggles/thai` missing `n3_menu_pc.c`.

---

## Findings

### MINOR

1. **Unchecked `size` index in `TEXT` causes OOB array read on malformed dumps** — `goggles/thai/n3_menu_pc.c:234,237`
   - `n3_th_draw` passes `size` straight to `n3_th_glyph` (`n3_thai.h:89,92,98-99`), which indexes `ui_font_th[size]` and `ui_font[size]` (length 3). A malformed dump with `size < 0` or `size > 2` causes UB/crash. `clipTop + clipH` on line 239 can also overflow signed `int` for extreme inputs.
   - **Fix:** Validate `size >= 0 && size <= 2 && clipH > 0` before calling `n3_th_draw`, and compute `y1` without overflow (e.g. `clipH > H - clipTop` or `int64_t`).

2. **Uninitialized `col[16]` and missing length/hex validation in `hex2`** — `goggles/thai/n3_menu_pc.c:196,229-231,233-234,238`
   - `hex2(col, 0/2/4)` assumes `col` has at least 6 hex digits. Reproduced with `BOX 10 10 20 20 3 ff` (exit 0, reads 4 uninitialized stack bytes past the NUL terminator). Non-hex input or leading `-` can yield out-of-range/negative RGB values.
   - **Fix:** Zero-init `char col[16] = "";`, add a helper requiring `strlen(col) == 6` and `isxdigit((unsigned char)col[i])` for all 6 chars (using `<ctype.h>`), and skip/fail invalid lines.

3. **Unchecked `sscanf` return on `SCENE` reuses stale `scene`/`lang`** — `goggles/thai/n3_menu_pc.c:222`
   - Reproduced with `SCENE onlyone` after `SCENE oktest th`: emitted `WROTE .../onlyone.th.ppm` with stale `lang="th"` and exit 0. Also does not reject `/` / `\` / `..` in `scene`/`lang`.
   - **Fix:** Require `sscanf(line + 6, "%63s %7s", scene, lang) == 2`, reject path separators / `..`, and treat malformed lines as errors.

4. **Silent write/parse failures and unchecked `snprintf` truncation** — `goggles/thai/n3_menu_pc.c:200-207,248-250`
   - `write_ppm` ignores `snprintf` truncation, `fopen` failure (still returns to `main`, exit 0), `fwrite`, and `fclose` errors. `main` ignores `ferror(f)`, unclosed `SCENE` (missing `END`), and `screens == 0`. `build-goggles-pc.mjs:379` would silently skip any missing PPM.
   - **Fix:** Check `snprintf` return (`< 0 || (size_t)len >= sizeof path`), check `fwrite`/`fclose`/`ferror(f)`, return a non-zero exit code on any error or `screens == 0`, and assert `ppms.length > 0` in `build-goggles-pc.mjs`.

5. **Minor `box()` input bounds and overflow guards** — `goggles/thai/n3_menu_pc.c:179-194`
   - `box()` does not reject `w <= 0 || h <= 0 || r < 0`, does not guard signed overflow in `y + h`, `x + w`, `r * r`, or `dx * dx + dy * dy`, and loops over off-screen coordinates unnecessarily.
   - **Fix:** Guard `w <= 0 || h <= 0`, clamp `r` (`if (r < 0) r = 0;`), clamp iteration bounds to `[0, H)` / `[0, W)`, and widen corner-radius multiplication to `long long` if needed.

6. **Trailing space before `%n` strips leading spaces from `TEXT`** — `goggles/thai/n3_menu_pc.c:234`
   - `"%d %d %d %15s %d %d %n"` consumes all whitespace before `%n`. None of the current dumped strings start with whitespace (`leadingSpaceTexts: 0`), so no current impact, but future strings with intentional leading spaces would shift left.
   - **Fix:** Use `"%d %d %d %15s %d %d%n"` and skip exactly one `' '` byte (`if (line[5 + n] == ' ') n++;`), or reject lines without that single delimiter. Also consider detecting lines longer than `sizeof line - 1` lacking `'\n'`.

7. **PNG/PPM input hardening** — `tools/png.mjs:486-522`
   - `encodePng` does not check `width > 0 && height > 0 && rgb.length === width * height * 3`. `ppmToPng` does not skip Netpbm `#` comments, does not check `Number.isInteger(width) && width > 0 && Number.isInteger(height) && height > 0`, does not verify `ppm[i]` is whitespace after `maxval` (line 518), and ignores trailing bytes.
   - **Fix:** Add basic dimension/byte-length checks and whitespace verification after `maxval` (and comment skipping if arbitrary P6 PPMs are ever passed).

8. **Fragile Windows main-module check in `build-goggles-pc.mjs`** — `tools/build-goggles-pc.mjs:392`
   - `import.meta.url === \`file://${process.argv[1]}\`` never matches on Windows (`\` vs `/`), so it falls back to `process.argv[1]?.endsWith("build-goggles-pc.mjs")`.
   - **Fix:** Match `tools/build.mjs:139`: `process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)`.

9. **Compiler search list mismatch between `cross-c.test.mjs` and `goggles-pc`** — `tests/cross-c.test.mjs:13` vs `tools/build-goggles-pc.mjs:354`
   - `cross-c.test.mjs` checks `["cc", "gcc"]` only, whereas `build-goggles-pc.mjs` and `tests/goggles-pc.test.mjs:293` check `["cc", "gcc", "clang"]`. On a clang-only machine, `goggles-pc` runs while `cross-c` skips.
   - **Fix:** Include `"clang"` in `tests/cross-c.test.mjs:13` (or share a helper).

10. **Wording precision: "every screen" vs 7 of 11 upstream pages** — `docs/THAI_MENU_PC.md:57,80`, `web/src/i18n/en.json:264`, `web/src/i18n/th.json:264`
    - Copy states "every screen" / "ทุกหน้าจอ", while `SCENES` covers 7 screens (`main`, `picture`, `advanced`, `loading`, `nosignal`, `search`, `leave`) and omits upstream's `MP_CHANNEL`, `MP_RECORDINGS`, `MP_NOSTICK`, and `MP_ASK_SCAN` (leaving 22 of 66 `menu_th.tsv` entries unrendered in `out/goggles/`). `docs/THAI_MENU_PC.md:83` does list the 7 names explicitly.
    - **Fix:** Say "all 7 preview screens" / "ทั้ง 7 หน้าจอตัวอย่าง" (or note that channel grid / recordings / no-joystick / ask-scan are not yet included in `SCENES`).

11. **Incomplete font/license phrasing in web card and `THAI_MENU_PC.md`** — `web/src/i18n/en.json:266`, `web/src/i18n/th.json:266`, `docs/THAI_MENU_PC.md:60,64,79`
    - `goggles.pc_note` credits `Noto Sans Thai` without `(SIL OFL 1.1)` and omits `Roboto Medium (Apache-2.0)` (both are already credited on `/about/` and in `THIRD_PARTY_NOTICES.md`).
    - `docs/THAI_MENU_PC.md:60` heads the table `(GPL-3.0-or-later)` while listing `n3_ui_font_th.h` (which carries `SPDX-License-Identifier: OFL-1.1`), and line 64 omits `(SIL OFL 1.1)`.
    - `docs/THAI_MENU_PC.md:79` says "มีแต่ไฟล์ mod ของเรา ไม่พึ่ง dependency", while `n3_menu_pc.c` includes `-I goggles/upstream` and compiles against `goggles/upstream/n3_ui_font.h` (Apache-2.0 Roboto Medium from OpenN3Display v0.4.2).
    - **Fix:** Add `SIL OFL 1.1` and `Roboto Medium (Apache-2.0)` to `goggles.pc_note` (th/en); clarify `n3_ui_font_th.h`'s license in `THAI_MENU_PC.md:60,64` and note line 79 uses no *external libraries* beyond `goggles/upstream/n3_ui_font.h`.

12. **Pre-existing `menu_th.tsv` string drift vs upstream v0.4.2 (not introduced by `35777bd`)** — `goggles/thai/menu_th.tsv:67-70`
    - `"Starting receiver"` (`menu_th.tsv:67`) vs upstream `"Starting the receiver"` (`n3_analog_disp.c:1456`; also `"Starting the picture"` on line 1455).
    - `"No SD Card"` (`menu_th.tsv:69`) vs upstream `"No SD card, not recording"` (`n3_dvr.h:254`).
    - `"Storage Full"` (`menu_th.tsv:70`) vs upstream `"error:storage full"` (`n3_avc.h:667`).
    - `"Recording"` (`menu_th.tsv:68`) does not appear as a literal in `n3_ui_draw.h` (HUD shows red dot + timer; `"Recording"` appears in `mod_n3_menu.c:412,486`).
    - **Fix:** Reconcile in a localization pass if/when those banners/notices are added to `SCENES` or M5.

### NOTE

- **Rounded-corner antialiasing:** `goggles/thai/n3_menu_pc.c:183-190` uses hard binary rounded corners vs upstream's 16-point supersampled `ui_corner` (`n3_ui_draw.h:96-108`). Acceptable for an offline approximation.
- **Per-TEXT `memset(cov, 0, sizeof cov)`:** `goggles/thai/n3_menu_pc.c:236` zeroes 2 MB per text draw. Negligible on PC; fine for an offline renderer.
- **Pre-existing mock state on `nosignal` scene:** `web/src/js/goggles-screens.js:42,48` leaves `bars: 3` on `nosignal`, so `nosignal.th.png` shows 3 lit white signal bars above `"ไม่พบสัญญาณที่ R5"`. Consider setting `bars: 0` on `SCENES.nosignal`.
- **Minor a11y consistency:** `web/src/pages/goggles.html:33` omits `aria-labelledby` on `<section class="card">`, matching the existing two sections above it.
- **`THIRD_PARTY_NOTICES.md:22` wording:** Notes `(Latin glyphs from Roboto, inside the JSON)` — accurate for JSON; for `n3_ui_font_th.h`, Roboto enters via `#include "n3_ui_font.h"` (covered on line 20). Clear enough, optional polish.
- **Test-count discrepancy in developer summary:** Reported `62 pass / 0 fail / 0 skip` (with compiler) and `59 pass / 3 NOT RUN` (without). Clean-tree runs actually report `61 pass / 0 fail / 1 skip` and `58 pass / 0 fail / 4 skip` because `tests/build.test.mjs:113` skips when `prod.dirty` is false.
- **Repo clean state confirmed:** `git -C C:\Users\thani\openn3-review\r14-ag\repo status` remained clean after all checks (all builds/tests ran in `scratch/repo-copy`).

---

## Items NOT RUN

- **Real DJI Goggles N3 hardware / USB / device verification:** NOT RUN (out of scope; offline PC prototype only).
- **Live HTTP verification of GitHub links in `goggles.pc_how` (`docs/THAI_MENU_PC.md`, `goggles/thai`):** NOT RUN (read-only offline review, no network calls).
- **Headless browser rendering / DevTools screenshot / axe a11y audit of `/goggles/`:** NOT RUN (inspected static built HTML/CSS/ARIA and rendered PNGs directly).
- **Dirty-tree guard test (`tests/build.test.mjs:113`):** NOT RUN (auto-skipped because the cloned tree is clean).
- **ASan/UBSan run & OOB `size` crash repro on `n3_menu_pc.c`:** NOT RUN (avoided intentionally triggering UB; identified by static inspection).
- **`clang` toolchain test path:** NOT RUN (tested GCC 16.2.0 via `w64devkit` only).
- **`goggles/thai/gen_atlas.py --check`:** NOT RUN (Python Pillow environment not checked; file untouched in `35777bd`).
- **Visual inspection of non-`main` English PNGs (`picture.en`, `advanced.en`, `loading.en`, `nosignal.en`, `search.en`, `leave.en`):** NOT RUN (all 14 PNGs passed structural/CRC/zlib validation; visually inspected `main.en` and all 7 Thai PNGs).

PASS
