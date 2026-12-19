# Antigravity review, round 15 — OpenN3 Mod Tangzlol_FPV: M5 stages A+B (Thai menu inside upstream's goggles renderer)

Read-only: do not modify any repository, install anything, touch USB devices or goggles, push or deploy. Scratch space:
`C:\Users\thani\openn3-review\r15-ag\scratch`. A C compiler is at `C:\Users\thani\tools\w64devkit\bin` (add it to PATH).
The Android NDK is at `C:\Users\thani\AppData\Local\Android\Sdk\ndk\27.2.12479018`. Node is on PATH. The build writes
only under the repo's `out/` (git-ignored) — run it in the review clone, never in the developer's repo.

Context: the Owner asked to plan and start M5: Thai menu on the real goggles. Done so far (PC only, nothing on goggles):
stage A = a patch to upstream OpenN3Display v0.4.2 `device/analog-sdr/n3_ui_draw.h` so its texts are translated and
drawn with our Thai mod files; stage B = cross-compiling upstream's `n3_analog_disp` for aarch64 with the patch.
The binary is NOT RUN on goggles and must not be shared until the Owner decides GPL section 7, OFL and the delivery
route (`docs/M5_PLAN.md`). Change: `93339ad` (clone, detached: `C:\Users\thani\openn3-review\r15-ag\repo`; diff
`aae9725..93339ad`: `C:\Users\thani\openn3-review\r15-ag\changes_aae9725_to_93339ad.diff`). Upstream v0.4.2 clone
(read-only, must stay clean): `C:\Users\thani\openn3-research\OpenN3Display` (38f6c0dc).

What was added:
- `goggles/m5/n3_ui_draw.thai.patch`: 7 hunks, all under `#ifdef N3_UI_THAI` (text width, stored text, ui_fit,
  ui_text_row, ui_up, the include, ui_warning size).
- `goggles/m5/n3_ui_thai.h`: n3_ui_tr (table lookup with %s/%u template matching), n3_ui_px, n3_ui_fit, n3_ui_ink_fits,
  n3_ui_text_row (same blending as upstream, glyphs from n3_thai.h).
- `goggles/thai/n3_menu_th.h` generated from `menu_th.tsv` by `tools/gen-menu-th.mjs`; `menu_th.tsv` drops 4 texts
  upstream does not have and adds 13 real warning/banner texts.
- `goggles/m5/test_n3_ui_thai.c`: includes upstream's `test_n3_ui.c` (main renamed) and adds Thai checks: every page,
  HUD, cards, search, every `warn` line as notice and banner; ink inside the blended areas; ink positions equal to
  `n3_th_draw`.
- `tools/build-goggles-m5.mjs` (npm `goggles:m5`): stage upstream `device/` -> `git apply` -> PC tests (upstream's
  draw/menu/hud suites without N3_UI_THAI, ours with it) -> NDK build to `out/m5/arm64` with README "NOT RUN".
- Web: `goggles-screens.js` warning rule mirrored (`WARN_BASE`, small size when marks leave the strip).
- `tests/goggles-m5.test.mjs`; docs `M5_PLAN.md`, ROADMAP, CHANGELOG, LICENSE_AUDIT, THIRD_PARTY_NOTICES.
- Developer: `node --test tests/*.test.mjs` = 67 pass / 0 fail with compiler + upstream clone + NDK; 63 pass / 4 NOT RUN
  without a compiler on PATH. Upstream suites 888/245/51 checks 0 failed; Thai 9825 checks 0 failed; NDK build 0
  warnings, 421800 bytes.

## Check
1. Safety and scope: nothing writes to a device, roots, bypasses firmware, or installs; the build is offline and only
   writes `out/`; the docs and README do not over-claim (NOT RUN on goggles, not hardware-verified); the delivery
   options in M5_PLAN D3 are presented fairly and nothing ships a root channel. Flag any over-claim.
2. Patch correctness: apply it to a clean 38f6c0dc copy yourself; with N3_UI_THAI undefined the preprocessed
   `n3_ui_draw.h` must be identical in behaviour to upstream. With it defined: memory safety of n3_ui_tr (bounds, cap,
   UTF-8 cut, template matching edge cases like empty %s, two args, no trailing literal), n3_ui_fit (cap vs
   `char fit[64]`/`[96]` callers), `ui_item.s[96]` capacity for every Thai text with args, n3_ui_text_row chroma pairs
   and bounds, thread-safety of ui_compose (no shared mutable state added), cost per row.
3. Tests: run the build and the tests. Are the Thai checks meaningful (could they pass while the goggles would show
   something wrong)? Is the ink-inside-area check right against `ui_on_row`/`ui_compose`? Is the pixel check vs
   `n3_th_draw` a fair parity proof?
4. Accuracy vs upstream: every `warn` line is a real v0.4.2 text; Thai is reasonable and keeps FPV terms; the warning
   rule matches between C and the web and does not change English output.
5. Licensing: GPL patch of upstream file with credit; OFL font embedded in the binary; the open GPL s.7 question is
   documented and nothing is distributed. THIRD_PARTY_NOTICES accurate.
6. Web regression: goggles preview still renders the same for its 7 scenes; production build OK.
7. Anything blocking landing `93339ad`, and whether the web part is safe to deploy.

Anything you did not run is NOT RUN. Label findings BLOCKER / MAJOR / MINOR / NOTE with file:line and a fix. Write the
report ONLY to `C:\Users\thani\openn3-review\r15-ag\antigravity_r15_report.md` and end it with exactly one line: PASS,
CONDITIONAL PASS or HOLD.
