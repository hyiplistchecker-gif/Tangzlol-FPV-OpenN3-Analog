# Antigravity Review, Round 2 — OpenN3 Mod Tangzlol_FPV 0.1.0-dev

- **Reviewed commit**: `58cd8803007a5ea0d8ae918281086d05bb443e52` (`58cd880`) at `C:\Users\thani\openn3-review\r2-ag\repo` (verified untouched: `git status --ignored -s` empty).
- **Previous round**: Round 1 (`e703545`, **PASS**: 0 BLOCKER, 0 MAJOR, 12 MINOR, 5 NOTE).
- **Overall assessment**: **0 BLOCKER**, **0 MAJOR**, **0 MINOR**, **5 NOTE**. All 12 Round 1 MINOR fixes and 2 addressed Round 1 NOTEs in `58cd880` are correct, complete, and introduce no regressions. Nothing blocks building `58cd880` and deploying the static site to `https://tangzlol-fpv.com/OpenN3TangzlolFPV/` (Worker `tangzlol-fpv-openn3`).

---

## 1. Round 1 Fixes Verification

All 12 MINORs and 2 addressed NOTEs from Round 1 were verified directly in code and executed in an isolated scratch clone:

1. **Unplug during check & `inspect()` fail-closed (`web/src/js/app.js:59,129-133,164,169-173,179,186,222`)**:
   - **Correct and complete**: `inspect()` (`app.js:129-133`) now checks `if (!state.mock && !list.includes(device))`, sets `state.lost = true`, logs a warning, and throws `"lost: device not plugged in"`. This handles both `count === 0` (empty `getDevices()` result) and a device swap before the browser's `disconnect` event fires.
   - `connect()` (`app.js:164`) and `check()` (`app.js:179`) both route errors through `failed(err)` (`app.js:169-173`). When `state.lost` is `true` (either from the `disconnect` listener at `app.js:217-226` or from `inspect()`'s `!list.includes(device)` branch), `failed()` keeps `note("msg.disconnected", "bad")` and sets `$("progress").hidden = true`; otherwise it displays `note("msg.error", "bad")` and marks step 3 failed (`progress(STEPS.length - 1, true)`).
   - `disconnect()` (`app.js:186`) and the `disconnect` event listener (`app.js:222`) both hide `#progress`. Note also `connect()` resets `state.lost = false` at `app.js:159` once a device is chosen, so `state.lost` cannot leak from a prior disconnect into a subsequent connection.
   - Verified dynamically in scratch DOM/USB simulation (`app_flow_test.mjs`) across mid-check `disconnect` event, empty `getDevices()`, device replacement in `getDevices()`, and manual `disconnect()`.

2. **Report formatting & English status key (`web/src/js/app.js:59,195`, `web/src/js/report.js:36-37,51`)**:
   - **Correct and complete**: `render()` (`app.js:59`, invoked synchronously on startup at `app.js:255`) records `state.status = d.status`, and `report()` (`app.js:195`) passes `status: state.status` (e.g., `"status.unknown"`, `"status.update"`) rather than localized DOM text. `report.js:36-37` formats non-null object values via `Object.entries(v).map(([k, x]) => `${k}=${x}`).join(", ")`. Verified in `tests/logic.test.mjs:180-186` and `app_flow_test.mjs`.

3. **Prototype lookup guard (`web/src/js/integrity.js:30`)**:
   - **Correct and complete**: Replaced `!(name in files)` with `!Object.hasOwn(files, name)`.

4. **Service Worker clone guard (`web/src/sw.js:23`)**:
   - **Correct and complete**: `r.clone()` is now called only inside `if (r.ok)`.

5. **English guide link & metadata/home wording (`web/src/i18n/en.json:9,37,179`, `web/src/i18n/th.json:9,37,179`)**:
   - **Correct and complete**: `guide.s3.p` uses `{{lbase}}app/` in both languages (verified `/OpenN3TangzlolFPV/en/app/` in built `out/deploy/OpenN3TangzlolFPV/en/guide/index.html:45`; verified no unintended `{{base}}` remains in `web/src/`). `site.description` (`th.json:9`, `en.json:9`) accurately describes read-only USB checks, the guide, and the Thai prototype; `home.now_3` (`th.json:37`, `en.json:37`) explicitly specifies Noto Sans Thai and prototype status.

6. **Licences & font notices (`THIRD_PARTY_NOTICES.md:7`, `goggles/thai/gen_atlas.py:201-205`, `web/src/assets/goggles-atlas.json:1`)**:
   - **Correct and complete**: `THIRD_PARTY_NOTICES.md:7` includes the exact Thai non-affiliation disclaimer matching `README.md:15` and `th.json:22`. `gen_atlas.py:201-205` and regenerated `goggles-atlas.json` embed both copyright notices (`Copyright 2011 Google Inc.`, `Copyright 2022 The Noto Project Authors`) and license file pointers (`goggles/upstream/LICENSE-Roboto.txt`, `goggles/thai/OFL-NotoSansThai.txt`). Verified with `gen_atlas.py --check`.

7. **C UTF-8 decoder, `n3_th_fit` bounds/termination, and strict compile (`goggles/thai/n3_thai.h:22-154`, `goggles/thai/test_n3_thai.c:105-123,145`)**:
   - **Correct and complete**:
     - `n3_utf8` (`n3_thai.h:35-36`) rejects overlong 2/3/4-byte encodings (`c < 0x80`, `c < 0x800`, `c < 0x10000`), UTF-16 surrogates (`0xD800..0xDFFF`), and `c > 0x10FFFFu` by returning `0xFFFDu`, while stopping cleanly at NUL on truncated sequences.
     - `n3_th_fit` (`n3_thai.h:134-150`) returns immediately on `cap == 0` (no `size_t` underflow, 0 bytes written); for `cap >= 1`, initializes `n = len`, clamps `n = cap - 1` when `n >= cap` and walks down to a valid `n3_th_cut_ok` boundary (`n < cap` always holds, so `memcpy(out, s, n)` and `out[n] = 0` are always in bounds). It returns the un-ellipsized string only when `n == len && n3_th_width(size, out) <= max_px`. Otherwise the `while` loop (`n > 0 && (n + 4 > cap || n3_th_width(size, out) + dots > max_px)`) strictly decrements `n` via `do n--; ...` down to a `cut_ok` boundary (guaranteed termination in `<= len` steps at `n >= 0`), and `if (n + 4 <= cap)` appends `"..."` + NUL strictly within `cap` (producing `""` safely when shortened into `cap` 1..3).
     - All 15 functions in `n3_thai.h` are `static inline`, and `test_n3_thai.c:145` adds `(void)sink;`. Compiles cleanly under `gcc -O2 -std=c11 -Wall -Wextra -Werror` both standalone and in a partial-use translation unit calling only `n3_th_width`. Verified across 17 malformed UTF-8 cases and 1,088 `(cap 0..16, input, max_px)` cases with canary guard bytes (`edge_r2_test.c`: `fails=0`).

8. **Upstream `char[32]` buffers (`goggles/thai/menu_th.tsv:63-64`, `tests/goggles.test.mjs:50-58`, `docs/FEASIBILITY.md:38-39`)**:
   - **Correct and complete**: `"Checking %u MHz"` -> `"ตรวจ %u MHz"` (21 bytes for `5917`) and `"Trying %s, %u MHz"` -> `"ลอง %s, %u MHz"` (22 bytes for `R5`, `5917`), enforced by `tests/goggles.test.mjs:50-58` and documented in `docs/FEASIBILITY.md:38-39`.

9. **Excluding `build-info.json` from Worker assets (`tools/build.mjs:135`, `tests/build.test.mjs:99`)**:
   - **Correct and complete**: `tools/build.mjs:135` writes `out/deploy/.assetsignore` (`build-info.json\n.assetsignore\n`). Verified via `wrangler deploy --config wrangler.jsonc --dry-run` with `WRANGLER_LOG=debug` that Wrangler logs `Ignoring asset: .assetsignore` and `Ignoring asset: build-info.json`.

---

## 2. Whole-Site Safety, Deploy & Licence Re-Check

Re-checked the full `58cd880` tree; no regressions or new issues block deployment:
- **Safety**: `BACKENDS` (`web/src/js/status.js:8`) remains frozen all-`false`; WebUSB (`web/src/js/usb.js`) uses only `requestDevice({ filters: [{ vendorId: 0x2ca3 }] })`, `getDevices()`, and `connect`/`disconnect` listeners (no `.open()`, interface claim, or transfers); `mock.js` is absent from production `out/deploy`; `report.js` scrubs paths/emails/long IDs and omits `serialNumber`.
- **Deploy isolation**: `wrangler.jsonc:11-17` keeps `workers_dev: false`, `preview_urls: false`, and only the two routes `tangzlol-fpv.com/OpenN3TangzlolFPV` and `tangzlol-fpv.com/OpenN3TangzlolFPV/*`. `_headers` enforces self-only CSP, `Permissions-Policy: usb=(self)`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `no-cache` on HTML/SW, immutable 1-year caching on `/OpenN3TangzlolFPV/static/*`, and `Service-Worker-Allowed: /OpenN3TangzlolFPV/`. `_redirects` enforces 308 trailing-slash normalization.
- **Licence compliance**: `LICENSE` (GPL-3.0), `THIRD_PARTY_NOTICES.md`, `goggles/upstream/LICENSE-Roboto.txt`, `goggles/thai/OFL-NotoSansThai.txt`, unminified JS/CSS/HTML with SPDX headers, and `git archive HEAD` tarball at `/OpenN3TangzlolFPV/source/openn3-mod-tangzlol-fpv-58cd8803-src.tar.gz` linked from every page footer and About.

### Findings (Notes Only)
- **NOTE** `wrangler.jsonc:15-16` — *Bare route without trailing-slash + query string* (unchanged from R1): `/OpenN3TangzlolFPV?utm=...` misses the two routes (intentional tradeoff to avoid `/OpenN3TangzlolFPV*` matching unrelated paths on `tangzlol-fpv.com`).
- **NOTE** `wrangler.jsonc:8` — *`compatibility_date` remains `"2026-12-03"`* (unchanged from R1; no `main` Worker script is used).
- **NOTE** `docs/FEASIBILITY.md:40-41`, `web/src/js/goggles-screens.js:156,203-211`, `goggles/thai/menu_th.tsv:70` — *Deferred M5 goggles prototype items* (unchanged from R1, tracked in `FEASIBILITY.md:40-41`): `"Storage Full"` (`พื้นที่จัดเก็บเต็ม`) 2 px top overhang in `ui_warning`, box-top check in `checkLayout()`, `"No signal"` pill suppression on `closed`, and untranslated secondary/DVR strings. Fix in M5 before compiling into `n3_analog_disp`.
- **NOTE** `README.md:39` & `docs/PROJECT_STATUS.md:8` — *Stale test count `"52"`*: Adding the 32-byte buffer test in `tests/goggles.test.mjs:50-58` raised the suite to 53 tests (52 pass + 1 clean-tree skip on a clean commit). **Fix**: Update `"52"` to `"53"` in `README.md:39` and `docs/PROJECT_STATUS.md:8` (non-blocking).
- **NOTE** `tests/build.test.mjs:105-110` — *English guide link not asserted in test*: `tests/build.test.mjs:109` asserts `href="/OpenN3TangzlolFPV/app/"` in `guide/index.html`, but does not check `en/guide/index.html` for `href="/OpenN3TangzlolFPV/en/app/"` (verified manually in built output). **Fix**: Add an assertion for `en/guide/index.html` in `tests/build.test.mjs:109` (non-blocking).

---

## 3. Checks Run & Not Run

All checks were executed in an isolated clone at `C:\Users\thani\openn3-review\r2-ag\scratch\repo` (commit `58cd8803`); `C:\Users\thani\openn3-review\r2-ag\repo` remained untouched (`git status --ignored -s` empty).

- **Node test suite** (`node --test --test-reporter=spec "tests/*.test.mjs"`, Node `v24.20.0`, `gcc` `16.2.0` on `PATH`): **53 total — 52 PASS, 0 FAIL, 1 SKIPPED** (`a production build refuses an uncommitted tree when it must make the source archive`, skipped because the cloned commit `58cd8803` is clean; `cross-c.test.mjs` compiled and verified all 66×3 C-vs-JS pixel hashes and 25 shaping vectors).
- **C test standalone with strict flags** (`gcc -O2 -std=c11 -Wall -Wextra -Werror -I goggles/upstream -I goggles/thai goggles/thai/test_n3_thai.c -o ..\test_n3_thai_strict.exe`): **PASS** (0 compiler warnings/errors; `RESULT vectors=25 cuts=376 texts=66 fails=0`; `TIME en 1311.3 us`, `TIME th 1110.3 us` on PC).
- **Scratch adversarial C & JS checks** (`scratch/edge_r2_test.c` with `-Wall -Wextra -Werror`, partial-header compile calling only `n3_th_width`, and `scratch/app_flow_test.mjs`): **PASS** (`EDGE_R2 fails=0`, `Unused check exit: 0`, `APP_FLOW_TEST PASS`).
- **Atlas consistency check** (`C:\Users\thani\.venvs\tzmod\Scripts\python.exe goggles/thai/gen_atlas.py --check`): **PASS** (`atlas up to date`).
- **Production build** (`node tools/build.mjs`): **PASS** (`built 0.1.0-dev-58cd8803 (35 files) into out/deploy`; verified `out/deploy/.assetsignore` contains `build-info.json` and `.assetsignore`, `en/guide/index.html:45` links `/OpenN3TangzlolFPV/en/app/`, updated `manifest.webmanifest`, `mock.js` absent, and `source/openn3-mod-tangzlol-fpv-58cd8803-src.tar.gz` created from `HEAD`).
- **Wrangler deploy dry-run** (`WRANGLER_LOG=debug wrangler deploy --config wrangler.jsonc --dry-run`, Wrangler `4.173.1`): **PASS** (exit 0; matched both `tangzlol-fpv.com/OpenN3TangzlolFPV` and `tangzlol-fpv.com/OpenN3TangzlolFPV/*`; debug log confirmed `Ignoring asset: .assetsignore` and `Ignoring asset: build-info.json`).
- **Live Browser Local Preview (`tools/serve.mjs`)**: **NOT RUN** (no live browser started in R2; verified logic/built output and developer-reported preview checks).
- **Live Cloudflare Workers deployment & post-deploy HTTP checks (`docs/DEPLOY.md` §4, domain `Permissions-Policy`, Cloudflare Web Analytics CSP interaction)**: **NOT RUN** (read-only review).
- **Hardware WebUSB & real DJI Goggles N3 tests (`docs/HARDWARE_UAT.md` U-01…U-05, U-10) & M5 ARM build**: **NOT RUN** (no USB/goggles access).

PASS
