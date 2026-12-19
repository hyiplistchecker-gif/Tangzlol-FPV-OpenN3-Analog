# Antigravity Review — Round 15: OpenN3 Mod Tangzlol_FPV (M5 Stages A+B)

- **Commit reviewed**: `93339ad` (diff `aae9725..93339ad`, 16 files, +931 / -11 lines)
- **Review clone**: `C:\Users\thani\openn3-review\r15-ag\repo` (detached HEAD, clean before and after except git-ignored `out/`)
- **Upstream baseline**: `C:\Users\thani\openn3-research\OpenN3Display` at `38f6c0dcd09d975707f760bfec55e35827adbafa` (v0.4.2, clean before and after)
- **Tools available**: `gcc 16.2.0` (w64devkit), `node v24.20.0`. **Android NDK**: `C:\Users\thani\AppData\Local\Android\Sdk\ndk\27.2.12479018` **not found** in this environment (`ANDROID_NDK_HOME` and `ANDROID_NDK_ROOT` unset; `C:\Users\thani\AppData\Local\Android\Sdk` does not exist).
- **Mode**: Read-only (no repo edits, no installs, no USB/device access, no push/deploy). All temporary probes and build output written under `C:\Users\thani\openn3-review\r15-ag\scratch` (plus git-ignored `out/` inside the review clone).

---

## Executive Summary

**No BLOCKER and no MAJOR findings.** Stage A (the patch to upstream `n3_ui_draw.h`, `n3_ui_thai.h`, `n3_menu_th.h`, `menu_th.tsv`, `test_n3_ui_thai.c`, `gen-menu-th.mjs`, `build-goggles-m5.mjs`, and the web warning rule) is well-scoped, safe, clean, and verified on PC. Preprocessed `n3_ui_draw.h` without `-DN3_UI_THAI` is **byte-for-byte identical** to clean upstream `38f6c0dc`. All 7 web preview scenes render identically in both EN and TH, and the production web build succeeds cleanly.

**Stage B (NDK aarch64 cross-compile) is NOT RUN** in this review because the Android NDK path is absent here. Stage C (real goggles execution) is **NOT RUN** (as documented by the project). Four small MINOR hardening/coverage items and informational NOTEs are listed below.

- **Landing `93339ad`**: Safe to land (no blockers/majors; `out/` is git-ignored; nothing is installed or distributed).
- **Web part (`web/src/js/goggles-screens.js`)**: Safe to deploy (0 diffs across all 7 scenes, English warnings unchanged, production build OK).
- **Goggles binary (`out/m5/arm64/n3_analog_disp`)**: Must be re-verified with the NDK before any stage C test, and remains blocked on Owner decisions D1–D3 (GPL s.7, OFL notice bundling, delivery route) before any distribution or installation.

---

## Verification Results

| Check | Result | Evidence |
|---|---|---|
| Clean upstream patch apply (`38f6c0dc`) | PASS | `git apply --whitespace=nowarn --directory=clean_up` exited 0 |
| Preprocessed `n3_ui_draw.h` without `N3_UI_THAI` | PASS | Exact byte match: SHA-256 `77954651EEA38E68E7F7AD6BB08D6115861439D484480E36EE795A543643F4C4` (0 diff lines) |
| `node tools/gen-menu-th.mjs --check` | PASS | exit 0 |
| `node tools/build-goggles-m5.mjs` (PC tests) | PASS | `draw: 888 checks, 0 failed`, `menu: 245 checks, 0 failed`, `hud: 51 checks, 0 failed`, `thai: 9825 checks, 0 failed` |
| `node tools/build-goggles-m5.mjs` (NDK arm64) | **NOT RUN** | `goggles build: NOT RUN (no Android NDK found)` |
| `gcc -Wall -Wextra -Wshadow -DN3_UI_THAI -c test_n3_ui_thai.c` | PASS | exit 0, 0 warnings |
| `node --test "tests/*.test.mjs"` | PASS (2 skipped) | 67 tests: **65 pass, 0 fail, 2 skipped** (`tree is clean` archive test; `NOT RUN: no Android NDK`) |
| Reviewer scratch C probe (`probe2.c`) | PASS | 93 checks, 0 failed (UTF-8 cuts, `clip_warn` 92B, Y AA exact 0 diffs, UV chroma 0 bad, 3-area banners) |
| Reviewer scratch row-order invariance (`probe.c`) | PASS | Forward vs reverse `ui_compose` identical on `MP_CHANNEL` + Thai warning |
| `menu_th.tsv` vs upstream `device/analog-sdr/*.{c,h}` | PASS | All 16 `warn` lines (15 literal + `Trying %s, %u MHz`) exist verbatim in v0.4.2; 4 dropped strings absent from `n3_analog_disp.c`/`n3_dvr.h`/`n3_ui_draw.h` |
| Web 7-scene regression (`aae9725` vs `93339ad`) | PASS | 0 JSON layout diffs across all 7 scenes in both EN and TH |
| Web production build (`tools/build.mjs --out scratch/deploy`) | PASS | `built 0.1.0-dev-93339ad3 (35 files)`, exit 0; `source/` tarball has `0` entries under `out/` or `device/analog-sdr` |
| Clean repo check after review | PASS | `OpenN3Display` clean; review clone clean (only git-ignored `out/`) |
| Goggles hardware run / on-device FPS | **NOT RUN** | PC-only review; no USB/goggles touched |

---

## Check-by-Check Assessment

### 1. Safety and Scope
- No code writes to USB devices, roots goggles, bypasses firmware, or installs binaries.
- `tools/build-goggles-m5.mjs` is fully offline, verifies `UPSTREAM_COMMIT` (`38f6c0dc...`) and clean `device/`, stages into git-ignored `out/m5/`, and writes only under `out/m5/`.
- Docs (`docs/M5_PLAN.md`, `docs/ROADMAP.md`, `docs/CHANGELOG.md`, `docs/LICENSE_AUDIT.md`) and `build-goggles-m5.mjs` `README.txt` clearly mark stage B/C as **NOT RUN** on goggles, forbid sharing/installing until D1–D3 are decided, and note PC timings are not goggles timings. No over-claims found.
- `docs/M5_PLAN.md` D3 presents delivery options fairly: (1, recommended) upstream PR (M6) so users install via OpenN3Display without this project shipping root tooling; (2) self-repackaged Windows app explicitly flagged as carrying upstream's root channel and conflicting with the project spec; (3) manual per-file replacement explicitly marked unsupported.

### 2. Patch Correctness & Memory/Thread Safety
- `goggles/m5/n3_ui_draw.thai.patch` has 7 hunks, all guarded by `#ifdef N3_UI_THAI` (`#include`, `ui_text_px`, `ui_up`, `ui_text_at`, `ui_fit`, `ui_text_row`, `ui_warning`). Preprocessed output with `N3_UI_THAI` undefined is byte-identical to upstream.
- `n3_ui_draw.h` call coverage: all text measurement, fitting, storage, and drawing paths (`ui_text_width`, `ui_text`, `ui_text_right`, `ui_row`, `ui_panel`, `ui_card`, `ui_search_card`, `ui_warning`, `ui_corners`, `ui_banner_at`) route through the patched helpers.
- `n3_ui_tr` bounds and UTF-8 handling: handles `cap == 0`, `cap == 1`, 2/3/4-byte UTF-8 fallback cuts (`(s[n] & 0xC0) == 0x80`), empty string, empty `%s`, non-digit `%u`, comma in `%s`, trailing garbage, and literal `%s` inside matched args (no double expansion). See MINOR #1 and MINOR #2 for two edge cases.
- `n3_ui_fit`: delegates to `n3_th_fit` with caller `cap` (`char fit[64]` in `ui_row`, `char fit[96]` in `ui_warning`/`ui_banner_at`) and `max * UI_SCALE`; verified with `cap=0`, `cap=4`, `cap=64` (shortens 92-byte Thai cleanly with `"..."` on grapheme boundary).
- `ui_item.s[96]` capacity: longest current Thai string (`"กำลังเล่นคลิป | ปุ่มใดก็ได้: ภาพสด"`) is **92 bytes** (93 with NUL), fitting `ui_item.s[96]` and `char fit[96]` with 3 bytes to spare.
- `n3_ui_text_row`: chroma pairs (`x = x0 & ~1`, `x += 2`, `x < 0 || x >= width` with even `width = 1920`) and `gy` bounds match upstream `ui_text_row`. Tested `x = -5`, `x = 1919`, exact 4-bit AA Y values (`aa_diff = 0`), and UV chroma pair coverage (`uv_bad = 0`).
- Thread safety of `ui_compose`: no shared mutable state added (`n3_ui_text_row` uses stack locals and `const` font tables only). Forward vs reverse row composition matches identically.
- Cost per row / frame (PC `gcc -O2`, w64devkit, `MP_PICTURE` 1920×1080, N=200): `ui_compose` = `0.9206 ms` (EN) vs `0.9709–0.9809 ms` (TH) (~5.5–6.5% slower, consistent with `docs/M5_PLAN.md:105`'s ~8%). `ui_draw` = `0.0093 ms` (EN) vs `0.0782–0.1185 ms` (TH) (see NOTE #1).
- `build-goggles-m5.mjs` NDK flags match upstream `device/analog-sdr/build_userspace.ps1:25-26` plus `-DN3_UI_THAI` (calling `clang --target=aarch64-linux-android28` directly instead of the `.cmd` wrapper). Not executed here (no NDK).

### 3. Tests
- `ink_inside()` in `goggles/m5/test_n3_ui_thai.c:520-543` checks every glyph's full bounding box (`left..left+g->w`, `top..top+g->h`) against `list.area[k]` in display pixels (`3 * first..3 * end`, `3 * left..3 * right`). Together with `draw_checked()` enforcing non-overlapping areas and checking `in_uv`, this is strictly tighter than `ui_on_row()` / `ui_compose()` clipping.
- `same_pixels()` is a fair parity proof for **Y-plane ink positions and clipping** against `n3_th_draw`, though it does not verify intermediate AA grey levels or UV chroma (see MINOR #3).

### 4. Accuracy vs Upstream
- All 15 literal `warn` lines and `"Trying %s, %u MHz"` appear verbatim in OpenN3Display v0.4.2 (`n3_analog_disp.c`, `n3_dvr.h`, `n3_ui_draw.h`).
- Dropped 4 strings: `"Starting receiver"`, `"No SD Card"`, `"Storage Full"` do not exist in v0.4.2; `"Recording"` exists only in `mod_n3_menu.c:412,486` (not drawn by `n3_analog_disp`), matching `menu_th.tsv`'s stated scope.
- Thai translations are natural, free of polite particles, and preserve FPV/technical terms (`Analog`, `NTSC`, `MHz`, `HUD`, `MP4`, `AVI`, `SD`, `DJI`, `PC`, `O4`, `Update`).
- Warning size rule matches between C (`n3_ui_draw.thai.patch:264-265`) and web (`web/src/js/goggles-screens.js:165-167`): 4 Thai warnings reach 53 px above the baseline at `UI_TEXT` (`กำลังเริ่มระบบรับภาพ`, `กำลังเริ่มแสดงภาพ`, `การบันทึกค้าง กำลังเริ่มใหม่`, `เปิดแว่นใหม่เพื่อบันทึก`) and drop to `UI_SMALL` (`41 px <= 45 px`). English ASCII never triggers the rule (`tests/goggles-m5.test.mjs:33-39`).

### 5. Licensing
- `goggles/m5/n3_ui_draw.thai.patch`, `n3_ui_thai.h`, `test_n3_ui_thai.c`, `n3_menu_th.h`, `gen-menu-th.mjs`, `build-goggles-m5.mjs` all carry `SPDX-License-Identifier: GPL-3.0-or-later` and credit OpenN3Display v0.4.2.
- `goggles/thai/n3_ui_font_th.h` carries `SPDX-License-Identifier: OFL-1.1` (Noto Sans Thai Regular); `goggles/thai/OFL-NotoSansThai.txt` is present.
- Open GPL-3.0 section 7 linking permission for `n3_thai.h`, `goggles/m5/n3_ui_thai.h`, and `n3_menu_th.h` (and OFL bundling requirement D2) are clearly documented in `docs/LICENSE_AUDIT.md` and `docs/M5_PLAN.md`; nothing is distributed, and `out/` is excluded from git and `source/*.tar.gz`.
- `THIRD_PARTY_NOTICES.md` accurately describes the patch context lines and M5 build flow (see MINOR #4).

### 6. Web Regression
- All 7 scenes (`main`, `picture`, `advanced`, `loading`, `nosignal`, `search`, `leave`) produce byte-identical JSON layout output between `aae9725` and `93339ad` in both EN and TH.
- Production build succeeds cleanly (`0.1.0-dev-93339ad3`, 35 files).

---

## Findings

### MINOR

1. **Unvalidated placeholder count in `n3_ui_tr` and `gen-menu-th.mjs`**
   - **Location**: `goggles/m5/n3_ui_thai.h:303-348`, `tools/gen-menu-th.mjs:25-48`
   - **Detail**: `n3_ui_match()` does not return how many placeholders (`n`) it populated, and `n3_ui_tr()` checks `k < 2` rather than `k < n`. All 75 current entries match (`tests/goggles.test.mjs:41` checks parity), but `gen-menu-th.mjs` itself does not enforce placeholder parity or the max-2 limit. A future malformed row where `th` has more `%s`/`%u` than `en` would read uninitialized `arg[k]`/`len[k]` (UB).
   - **Fix**: Have `n3_ui_match()` return the matched count (or `-1` on mismatch, `0` for exact match) and check `k < matched` in `n3_ui_tr()`; also assert `en`/`th` placeholder sequences match (and length `<= 2`) inside `menuThHeader()`.

2. **Buffer size asymmetry (`t[128]` vs `ui_item.s[96]`)**
   - **Location**: `goggles/m5/n3_ui_thai.h:366,373,382` vs `n3_ui_draw.thai.patch:230` (`ui_item.s[96]`)
   - **Detail**: `n3_ui_px`, `n3_ui_fit`, and `n3_ui_ink_fits` translate into `char t[128]`, whereas `ui_text_at` writes into `it->s[96]`. If a template translation ever expands to 96–127 UTF-8 bytes (reproduced in `scratch/probe2.c` with a synthetic 73-byte `"No signal on WWW..."`: `t[128]` returned 103-byte Thai while `it->s[96]` fell back to 73-byte English), the measured item width/box uses Thai while the drawn text falls back to English. No current entry triggers this (max is 92 bytes).
   - **Fix**: Either use `char t[96]` (matching `sizeof(((ui_item *)0)->s)`) in `n3_ui_px`/`n3_ui_fit`/`n3_ui_ink_fits`, or pass the destination cap explicitly (and add a `static_assert` / comment documenting the 95-byte cap).

3. **Test coverage gaps in `test_n3_ui_thai.c`**
   - **Location**: `goggles/m5/test_n3_ui_thai.c:554-580,597,630-677`
   - **Detail**:
     - `same_pixels()` only verifies Y-plane `!= 0` and full-opacity `255 -> 235`; it does not assert intermediate 4-bit AA grey levels or the UV chroma plane (`chroma = 1`). (Independently verified `aa_diff = 0`, `uv_bad = 0` on `"การบันทึกค้าง กำลังเริ่มใหม่"` in `scratch/probe2.c`.)
     - `same_pixels()` is called only for the last row (`row = rows - 1`) of each page in `thai_pages()`, and skipped for `"Trying R5, 5806 MHz"` and `"No signal on H3"`.
     - Upstream's `draw_sharp()` and `draw_rows_alone()` are not run with `-DN3_UI_THAI` (row-order invariance with Thai passed in `scratch/probe.c`).
     - `thai_banners()` tests 2 stacked banners, not 3 (matching `n3_analog_disp.c:1452-1458`; 3 stacked banners passed in `scratch/probe2.c`).
     - `Trying %s, %u MHz` is skipped in the `warn` loops (lines 634, 668) and never checked next to `MP_MAIN`/`MP_CHANNEL`.
     - `MP_RECORDINGS` is not tested with `"Stop recording first"`, `"Opening..."`, or `"Looking..."`.
   - **Fix**: Extend `test_n3_ui_thai.c` to check AA luma formula + UV pairs, call `same_pixels()` across all rows / `"Trying %s, %u MHz"` / 3-area banners, and add `draw_rows_alone()` + `draw_sharp()` equivalents.

4. **`goggles/m5/` not explicitly listed in `THIRD_PARTY_NOTICES.md` table**
   - **Location**: `THIRD_PARTY_NOTICES.md:19`
   - **Detail**: Line 19 enumerates `goggles/thai/*.c, *.h, *.py, *.tsv` and relies on "everything not listed below" for `goggles/m5/` (though line 26 explicitly credits `goggles/m5/n3_ui_draw.thai.patch`).
   - **Fix**: Add `goggles/m5/` to the path list on line 19 for clarity.

### NOTE

1. **Redundant `n3_ui_tr()` linear scans**: `ui_warning` and `ui_text_at` trigger up to ~7 linear scans of the 75-entry table per warning (and `ui_fit` outputs Thai that `ui_text_at`/`UI_ON_TEXT` scan again). On PC (`MP_PICTURE`, `gcc -O2`), `ui_draw` rose from `0.0093 ms` (EN) to `0.0782–0.1185 ms` (TH) (~8–13× slower; still small on PC), while `ui_compose` rose ~5.5–6.5% (`0.9206 ms` -> `0.9709–0.9809 ms`). Measure both `ui_draw` and `ui_compose` on goggles in stage C.
2. **Aliasing precondition**: `n3_ui_tr()` (`goggles/m5/n3_ui_thai.h:326-341`) uses `memmove` on fallback but `memcpy` on template matches. No current caller aliases `s == out`; document `out` must not overlap `s` on a matched template.
3. **Thai wording & headroom**: `goggles/thai/menu_th.tsv:79` `"เปิดแว่นใหม่เพื่อบันทึก"` is clear, though `"รีสตาร์ทแว่นเพื่อบันทึก"` or `"ปิดเปิดแว่นใหม่เพื่อบันทึก"` conveys power-cycling slightly more explicitly. Line 69 `"กำลังเล่นคลิป | ปุ่มใดก็ได้: ภาพสด"` is 92 bytes (only 3 bytes below the 95-byte `ui_item.s` limit).
4. **OFL notice packaging**: `tools/build-goggles-m5.mjs:986-989` rightly marks `out/m5/arm64/README.txt` "Do not install or share". If distribution is ever approved (`docs/M5_PLAN.md` D2), copy `goggles/thai/OFL-NotoSansThai.txt` into the distributed package alongside the binary.
5. **Doc precision**: `docs/M5_PLAN.md:101` accurately says ink positions (`ตำแหน่งหมึก`); `goggles/m5/test_n3_ui_thai.c:454` comment ("the pixels of each text where n3_th_draw ... puts them") is clear for placement, though mentioning "luma ink positions" avoids implying UV/AA values are asserted.
6. **Test count vs prompt**: Prompt stated `67 pass / 0 fail`; on this clean clone without the NDK, `node --test "tests/*.test.mjs"` ran 67 tests = **65 pass / 0 fail / 2 skipped** (dirty-tree archive test skipped because the tree is clean; arm64 NDK test skipped because no Android NDK is installed).
7. **Stage B NDK verification NOT RUN**: `C:\Users\thani\AppData\Local\Android\Sdk\ndk\27.2.12479018` does not exist in this environment, so the reported `0 warnings`, `421,800 bytes`, ELF header, and `SHA256SUMS.txt` output could not be re-verified here.

---

CONDITIONAL PASS
