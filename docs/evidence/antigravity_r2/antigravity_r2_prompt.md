# Antigravity review, round 2 — OpenN3 Mod Tangzlol_FPV 0.1.0-dev: your round 1 fixes

You are the only reviewer. Read-only: do not modify the repository, install anything, touch USB devices, push or deploy.
You may build and run tests in a scratch folder outside the repo (e.g. `C:\Users\thani\openn3-review\r2-ag\scratch`).

## What
Your round 1 report (`C:\Users\thani\openn3-review\r1-ag\antigravity_r1_report.md`) gave **PASS** on `e703545`
(0 BLOCKER, 0 MAJOR, 12 MINOR, 5 NOTE). The developer fixed the MINORs in one commit, `58cd880`
(`C:\Users\thani\openn3-review\r2-ag\repo`, detached). Diff without the regenerated atlas JSON and evidence:
`C:\Users\thani\openn3-review\r2-ag\changes_e703545_to_58cd880.diff`. If you PASS `58cd880`, the Owner has ordered it
built and deployed to https://tangzlol-fpv.com/OpenN3TangzlolFPV/ (Worker `tangzlol-fpv-openn3`).

Claimed fixes:
- `web/src/js/app.js`: unplug during a check keeps "msg.disconnected" and hides the progress (`failed()`); `inspect()` fails
  closed when the chosen device is no longer in `getDevices()`; `disconnect()` hides the progress; the report gets the
  status key, not the localized text.
- `report.js`: object facts printed as `k=v`; `integrity.js`: `Object.hasOwn`; `sw.js`: clone only when ok.
- i18n th/en: guide link uses `{{lbase}}`; `site.description` and `home.now_3` no longer overclaim.
- `THIRD_PARTY_NOTICES.md`: Thai disclaimer added. `gen_atlas.py` + atlas JSON: copyright lines and licence files.
- `goggles/thai/n3_thai.h`: `n3_utf8` rejects overlong, surrogates, > U+10FFFF; `n3_th_fit` handles cap 0/1, never cuts
  inside a character when the text is longer than cap, keeps "..." room; all functions `static inline`.
  `test_n3_thai.c`: edge checks for these, `(void)sink` (now builds with `-Wall -Wextra -Werror`).
- `menu_th.tsv`: "Checking %u MHz" → "ตรวจ %u MHz", "Trying %s, %u MHz" → "ลอง %s, %u MHz" (fit upstream's char[32]);
  new test in `tests/goggles.test.mjs`.
- `tools/build.mjs`: writes `out/deploy/.assetsignore` (`build-info.json`, `.assetsignore`).
- Not fixed, recorded for M5 in `docs/FEASIBILITY.md` F-5: "Storage Full" overhang of the warning pill, untranslated
  secondary strings, the "No signal" pill parity. Not changed: the bare-route query NOTE, compatibility_date.

Developer ran (Windows, Node 24.20, gcc): `node --test "tests/*.test.mjs"` 53 pass / 0 fail; C test fails=0 with
`-Wall -Wextra -Werror`; Local Preview: mock connect shows "มีเวอร์ชันใหม่", English guide links to `/en/app/`, no console error.

## Check
1. Each fix is right and complete, and introduces no new problem (especially the new fail-closed branch in `inspect()`, the
   `failed()` path, and `n3_th_fit` termination and bounds for every cap).
2. Anything still blocking deploy, across the whole site (re-check safety, deploy config and licence quickly).
3. Re-run what you can (tests, C with strict flags, production build, `wrangler deploy --dry-run` to see that
   `build-info.json` is not uploaded).

Label every finding BLOCKER / MAJOR / MINOR / NOTE with file:line and a fix. Anything you did not run is NOT RUN. Write the
report only to `C:\Users\thani\openn3-review\r2-ag\antigravity_r2_report.md` and end it with one line: PASS, CONDITIONAL
PASS or HOLD.
