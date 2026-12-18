# Antigravity review, round 14 — OpenN3 Mod Tangzlol_FPV: Thai menu mod, PC render build

Read-only: do not modify any repository, install anything, touch USB devices, push or deploy. Scratch space:
`C:\Users\thani\openn3-review\r14-ag\scratch` (put any screenshots there; if your tools refuse that path, measure with
scripts). A C compiler is at `C:\Users\thani\tools\w64devkit\bin` (add to PATH to build the C renderer and run the C
tests). Node is on PATH.

Context: the site is deployed (r13 PASS, `0.1.0-dev-f387119d`). The Owner asked to keep developing the **Thai goggles
menu prototype**, done as a **PC build of our own mod files** (install/render on PC, no goggles), using the website as
the reference, crediting the original. This is a localization + offline-renderer change only: no device, no root, no
firmware writes. The change is `35777bd` (clone, detached: `C:\Users\thani\openn3-review\r14-ag\repo`; diff
`d7a3419..35777bd`: `C:\Users\thani\openn3-review\r14-ag\changes_d7a3419_to_head.diff`). Upstream v0.4.2 clone:
`C:\Users\thani\openn3-research\OpenN3Display` (38f6c0d).

What was added:
- `goggles/thai/n3_menu_pc.c`: offline renderer. Reads `out/goggles/screens.dump` and draws each N3 analog menu screen
  full-size (1920x1080) to a PPM. Thai/English text is drawn with our mod (`n3_thai.h` shaping + `n3_ui_font_th.h`
  font); boxes and the backdrop are redrawn to approximate upstream `device/analog-sdr/n3_ui_draw.h`.
- `tools/dump-screens.mjs`: dumps the layout from `web/src/js/goggles-screens.js` (one source of positions) so the C
  build and the website cannot drift.
- `tools/png.mjs`: dependency-free RGB PNG writer. `tools/build-goggles-pc.mjs`: dump -> compile (cc/gcc/clang) ->
  render -> PNG; npm `goggles:pc`.
- `web/src/pages/goggles.html` + `goggles.pc_*` keys (th/en): a section linking the mod files and the build steps with
  credit. `docs/THAI_MENU_PC.md`; sample screens in `docs/evidence/goggles_pc/`. CHANGELOG/ROADMAP/THIRD_PARTY_NOTICES.
- `tests/goggles-pc.test.mjs` (NOT RUN without a C compiler). Text pixel parity C<->JS stays in `cross-c.test.mjs`.
- Developer: 62 pass / 0 fail / 0 skip with the compiler on PATH; 59 pass / 3 NOT RUN without it; dev build OK; the
  rendered screens look correct (Thai vowels/tones placed, HUD, cards).

## Check
1. Safety and scope: confirm nothing writes to a device, roots, or bypasses firmware; the renderer and build are
   offline PC only; no new third-party page requests (CSP self-only); the site still says guide-not-installer and the
   goggles prototype is labelled a PC prototype, not hardware-verified. Flag any over-claim.
2. Licensing and credit: our Thai text/shaping/font files are GPL-3.0-or-later; `n3_menu_pc.c` drawing boxes/backdrop
   to approximate `n3_ui_draw.h` is consistent with GPL; Roboto (Apache-2.0) and Noto Sans Thai (OFL) credited;
   THIRD_PARTY_NOTICES, file headers and the web credit are correct and sufficient. Flag any missing attribution.
3. Correctness: build `tools/build-goggles-pc.mjs` and run the tests (compiler on PATH). Verify the dump matches the
   web layout (no drift), text pixel parity holds (cross-c), PNGs are valid 1920x1080, every scene x language renders,
   and `n3_menu_pc.c` is memory-safe (bounds, buffer sizes, sscanf, the %n parse of the TEXT line, UTF-8). Check the
   PNG writer (CRC, zlib, chunk order) is correct.
4. Accuracy vs upstream v0.4.2: the menu strings and screen structure match `n3_ui_draw.h` / `n3_analog_disp.c`; the
   Thai is reasonable and fits (goggles-screens fit check). Flag invented or wrong items.
5. Web + i18n: `goggles.pc_*` parity (links/code/placeholders), FPV-term rule, accessibility of the new section; no
   regression to the app/guide/home pages or their tests; production build OK.
6. Anything blocking landing `35777bd` (this is not being deployed automatically; the web change is a small reference
   section — note separately if it is safe to deploy).

Anything you did not run is NOT RUN. Label findings BLOCKER / MAJOR / MINOR / NOTE with file:line and a fix. Write the
report ONLY to `C:\Users\thani\openn3-review\r14-ag\antigravity_r14_report.md` and end it with exactly one line: PASS,
CONDITIONAL PASS or HOLD.
