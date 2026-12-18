# Antigravity review, round 1 — OpenN3 Mod Tangzlol_FPV 0.1.0-dev (new project, first release)

You are the only reviewer. Be careful and independent; read-only. Do not modify the repository, install anything, touch
USB devices, push or deploy. You may build and run tests in a scratch folder outside the repo (for example
`C:\Users\thani\openn3-review\r1-ag\scratch`).

## What
`C:\Users\thani\openn3-review\r1-ag\repo` (commit `e703545`, detached) is a new repository: a Thai website (English
switch) for users of DJI Goggles N3 running the analog receiver of OpenN3Display, plus an offline prototype of Thai text for
the goggles' analog menu. If you PASS it (no BLOCKER/MAJOR open), the Owner has ordered it deployed as a separate
Cloudflare Worker at https://tangzlol-fpv.com/OpenN3TangzlolFPV/ (Thai) and `/OpenN3TangzlolFPV/en/` (English), on the
same domain as the shop's main site and the Owner's Goggles 3 site (`/TinkerGlassModTangzlolFPV/`), which must not be
affected.

Upstream reference (read-only clone): `C:\Users\thani\openn3-research\OpenN3Display` at tag `v0.4.2` (`38f6c0dc`).
Start with `repo/README.md`, `docs/FEASIBILITY.md`, `docs/SAFETY.md`, `docs/LICENSE_AUDIT.md`, `docs/TEST_RESULTS.md`.

Owner's rules for this project (verify the code keeps them):
- No root / persistent root mechanism, no exploit for privilege escalation, no bypass of firmware security checks; never
  modify bootloader, system, recovery or partition table. Functions that would need these are reported as technical limits
  (FEASIBILITY F-3), so every write action (install, update, repair, uninstall, backup) is disabled with a reason.
- WebUSB read-only: the site may only request a device and read its descriptor fields; no open/claim/transfer.
- Fail closed: correct model; firmware on the supported list; battery >= upstream rule; never confuse N3 with Goggles 3 (same
  USB VID/PID); one device at a time; package SHA-256; backup integrity per device; double-click guard; no concurrent
  operations; USB-unplug alert; leave-page warning; never report success before verifying.
- No mock data in production; no button that shows a fake success; mock results never count as hardware verified.
- No personal data sent to a server; logs in English; Thai UI text without ครับ/ค่ะ; FPV terms stay English.
- Exact credit lines and Thai disclaimer on home, footer, About, README, THIRD_PARTY_NOTICES; upstream credits kept
  (OpenDJI, AnalG3N, djAI, OpenGoggles, analog-n3, E420Z, TinkerGlass, toolya); must not imply Tangzlol_FPV wrote the
  analog system.
- Deploy: Workers static assets with `_headers`/`_redirects`; base path `/OpenN3TangzlolFPV/`; CSP; `Permissions-Policy:
  usb=(self)`; service worker scope limited to the base path; cache invalidation per version; must not catch other paths of
  the domain (`wrangler.jsonc` routes).

Developer ran (Windows 10, Node 24.20, w64devkit gcc): `node --test "tests/*.test.mjs"` 52 pass / 0 fail;
`test_n3_thai.c` fails=0 (raw logs in `docs/evidence/m1/`). Production build (`node tools/build.mjs`) not yet run on this
commit; not deployed; nothing tested on real goggles.

## Check
1. Safety: any code path that writes to the goggles, opens/claims the USB device, sends data off-site, shows success
   without verification, or ships mock data in production; the fail-closed logic in `web/src/js/{compat,device,status,
   oplock,integrity,usb,app}.js`.
2. Deploy safety: `tools/build.mjs` output (`_headers`, `_redirects`, sw.js, manifest), `wrangler.jsonc` routes — anything
   that could affect other paths of `tangzlol-fpv.com`, break on Cloudflare, or leave users on a stale cached version.
3. Licence: GPL-3.0-or-later compliance for the site (source served with each build), Apache-2.0 Roboto, OFL Noto Sans
   Thai, credits and disclaimer exact and present everywhere required.
4. Honesty of the texts (Thai and English): no overclaim about what works; limits stated; suggest exact wording fixes.
5. Thai goggles prototype (`goggles/thai/`): correctness of the shaping rules and of the C header (memory safety, buffer
   bounds of `n3_th_fit`/`n3_th_draw`, UTF-8 decoding of bad input), and the claims in FEASIBILITY F-5.
6. Re-run what tests you can (`node --test "tests/*.test.mjs"`; the C test if you have a compiler).

Label every finding BLOCKER / MAJOR / MINOR / NOTE with file:line and a fix. A BLOCKER or MAJOR is anything that should
stop deploying this site now. Anything you did not run is NOT RUN. Write the report only to
`C:\Users\thani\openn3-review\r1-ag\antigravity_r1_report.md` and end it with one line: PASS, CONDITIONAL PASS or HOLD.
