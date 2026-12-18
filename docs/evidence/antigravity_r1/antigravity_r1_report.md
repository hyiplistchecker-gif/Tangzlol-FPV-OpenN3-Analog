# Antigravity Review, Round 1 — OpenN3 Mod Tangzlol_FPV 0.1.0-dev

- **Reviewed commit**: `e7035456ce578d5c0bee2bdbf762fdb0f540961b` (`e703545`) at `C:\Users\thani\openn3-review\r1-ag\repo` (verified untouched: `git status --ignored -s` empty).
- **Upstream reference**: `C:\Users\thani\openn3-research\OpenN3Display` at tag `v0.4.2` (`38f6c0dc`).
- **Overall assessment**: **0 BLOCKER**, **0 MAJOR**, **12 MINOR**, **5 NOTE**. No safety, deployment, or licensing issue blocks deploying this static site to `https://tangzlol-fpv.com/OpenN3TangzlolFPV/` as an isolated Cloudflare Worker now. The C/goggles findings below apply only to the offline prototype (`goggles/thai/`) prior to future M5 device integration.

---

## 1. Safety (`web/src/js/{compat,device,status,oplock,integrity,usb,app,report,mock}.js`)

Verified against Owner rules:
- **No root / exploit / partition modification; writes disabled**: `BACKENDS` in `web/src/js/status.js:8` freezes `{ install: false, update: false, repair: false, uninstall: false, backup: false }`. `dashboard()` (`status.js:36-45`) unconditionally includes `"why.no_backend"` for all five write actions, and `app.js:87-95,195-200` marks them `aria-disabled="true"` with `why-list` reasons and implements click dispatch only for `check` and `report`.
- **WebUSB strictly read-only**: `web/src/js/usb.js:14-26` calls only `navigator.usb.requestDevice({ filters: [{ vendorId: 0x2ca3 }] })` and `navigator.usb.getDevices()`. `app.js:204-213` registers only `connect`/`disconnect` listeners. No `.open()`, `claimInterface`, `selectConfiguration`, `controlTransfer*`, `transferIn`, `transferOut`, or `isochronous*` calls exist in `web/src/js/`.
- **Fail-closed checks & N3/Goggles 3 disambiguation**: `device.js:11-20` requires `vendorId === 0x2ca3` and `productId === 0x0020`, refuses to treat VID/PID alone as N3 (`unknown("why.model_same_usb_id")`), tags `"N3"` in the USB string as `basis: "usb-name-unverified"`, and classifies Goggles 3/2/Integra as `"other-goggles"` (`status.unsupported`). `compat.js:21-42` enforces `devices === 1`, `model === "n3"`, `SUPPORTED_FIRMWARE = ["01.00.0900"]`, `battery >= 40` or `charging === true`, `backup === "verified"`, `pkg === "verified"`. `device.js:31` hides `serialNumber`, `integrity.js:26-58` validates SHA-256 manifests and device-tag binding, `oplock.js:9-25` refuses concurrent operations and propagates abort signals, and `app.js:204-214` handles `disconnect` and busy `beforeunload`.
- **No mock data in production & no off-site requests**: `tools/build.mjs:92` omits `mock.js` when `dev` is false, `config.dev` is `false` on built pages, CSP locks `connect-src 'self'` and `script-src 'self'`, and `report.js:19-58` keeps diagnostic logs in memory in English with `scrub()` stripping user paths/emails/12+ char alphanumeric IDs.

### Findings
- **MINOR** `web/src/js/app.js:158,166,170-176` — *USB-disconnect message overwritten on mid-check abort and stale progress bar*:
  - If USB disconnects while `connect()` is awaiting `paired()` in `inspect()`, the `disconnect` listener (`app.js:204-212`) shows `note("msg.disconnected", "bad")` and aborts the lock; `connect()` (`app.js:158`) then catches the abort error and overwrites the banner with `note("msg.error", "bad")` and marks step 3 failed. `check()` (`app.js:166`) omits updating the progress indicator on error, and `disconnect()` (`app.js:170-176`) leaves `#progress` visible. (Fail-closed state `state.lost = true` remains intact.)
  - **Fix**: In `connect()` and `check()`, treat `signal.aborted && state.lost` without overwriting `msg.disconnected`; hide `#progress` in `disconnect()`.
- **MINOR** `web/src/js/app.js:57,125-141` — *`count === 0` race leaves `connected` true*:
  - If `paired(navigator.usb)` returns `0` devices before a `disconnect` event arrives, `facts.devices` is `known(0)` (so `preflight` blocks all writes with `why.no_device`), yet `connected` (`!!state.device && !state.lost`) remains `true` and `note("msg.connected")` is displayed.
  - **Fix**: Check `if (count === 0)` in `inspect()` and set `state.lost = true` with `note("msg.disconnected", "bad")`.
- **MINOR** `web/src/js/integrity.js:30` — *Prototype lookup via `in` operator in `verifyFiles`*:
  - `if (!(name in files))` checks `Object.prototype` properties (e.g., `"toString"` or `"constructor"`), so a crafted manifest key matching an inherited property would pass existence check and hit `sha256hex` instead of reporting `integrity.missing`.
  - **Fix**: Use `if (!Object.hasOwn(files, name))`.
- **MINOR** `web/src/js/report.js:36,49` & `web/src/js/app.js:182` — *Object stringification of `facts.analog` and localized `status` in report*:
  - `fact(facts?.[k])` (`report.js:36`) calls `String(f.value)` when `f.ok` is true; when `facts.analog` is `known({ installed, version, healthy })` (currently only in `--dev` mock scenarios), `buildReport()` emits `analog: [object Object]`. Additionally, `app.js:182` passes `$("status").textContent` (Thai when UI is Thai) to `buildReport()`, whereas `report.js` header notes technical lines stay English.
  - **Fix**: Format `facts.analog.value` explicitly (e.g. `installed=${v.installed}, version=${v.version}, healthy=${v.healthy}`) and pass the status i18n key or English status string alongside the log.

---

## 2. Deploy Safety (`tools/build.mjs`, `wrangler.jsonc`, `web/src/sw.js`, `web/src/js/site.js`)

Verified in scratch production build (`node tools/build.mjs`) and `wrangler deploy --config wrangler.jsonc --dry-run`:
- **Domain isolation (`wrangler.jsonc:11-17`)**: `workers_dev: false`, `preview_urls: false`, and two explicit routes (`tangzlol-fpv.com/OpenN3TangzlolFPV` and `tangzlol-fpv.com/OpenN3TangzlolFPV/*`). Will not intercept `/`, `/th`, `/TinkerGlassModTangzlolFPV/`, `/OpenN3TangzlolFPV_*`, or DNS/other Workers. Static-assets-only Worker (`not_found_handling` defaults to `"none"`, no `main` script) returns 404 for unknown subpaths under `/OpenN3TangzlolFPV/*`.
- **Headers & redirects (`out/deploy/_headers`, `out/deploy/_redirects`)**:
  - `_headers` sets `Content-Security-Policy: default-src 'self'; script-src 'self'; ... frame-ancestors 'none'; ...`, `Permissions-Policy: usb=(self), camera=(), microphone=(), geolocation=(), payment=()`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Cache-Control: no-cache` on `/OpenN3TangzlolFPV/*`.
  - `/OpenN3TangzlolFPV/static/*` detaches `! Cache-Control` and sets `public, max-age=31536000, immutable`. UTF-8 pattern order (`*` `0x2A` < `s` `0x73`) ensures `/OpenN3TangzlolFPV/*` evaluates before `/OpenN3TangzlolFPV/static/*`, so `! Cache-Control` works as intended on Cloudflare Workers Static Assets.
  - `/OpenN3TangzlolFPV/sw.js` sets `Service-Worker-Allowed: /OpenN3TangzlolFPV/` while keeping `Cache-Control: no-cache`.
  - `_redirects` sets valid `308` redirects for `/OpenN3TangzlolFPV -> /OpenN3TangzlolFPV/` and `/OpenN3TangzlolFPV/en -> /OpenN3TangzlolFPV/en/`.
- **Service Worker & cache busting (`web/src/sw.js`, `web/src/js/site.js:9-11`, `tools/build.mjs:38-42`)**:
  - Registered only in production HTTPS (`!config.dev && location.protocol === "https:"`) at `/OpenN3TangzlolFPV/sw.js` with `scope: "/OpenN3TangzlolFPV/"`.
  - `sw.js:19` ignores non-GET, cross-origin, paths outside `/OpenN3TangzlolFPV/`, and `/source/`.
  - Static assets are versioned by 8-char git commit (`static/<commit>/`), HTML navigations use network-first, `PRECACHE` holds versioned static assets (excluding large JSON), `install` uses `skipWaiting()`, and `activate` purges older `openn3-tz-*` caches and calls `clients.claim()`.

### Findings
- **MINOR** `web/src/sw.js:23-26` — *Non-OK clone and unprecached offline fallback*:
  - Line 23 calls `r.clone()` before checking `if (r.ok)` (wasting a clone on non-2xx responses), and line 26 falls back to `caches.match(BASE)` even though `BASE` (`/OpenN3TangzlolFPV/`) is not in `PRECACHE` (only cached if visited online first).
  - **Fix**: Clone only inside `if (r.ok)` and optionally precache `BASE` or `${BASE}app/` if full offline cold-start is desired.
- **NOTE** `wrangler.jsonc:15-16` — *Bare route without trailing slash + query string*:
  - Because Cloudflare Workers route matching includes query strings and `tangzlol-fpv.com/OpenN3TangzlolFPV` has no trailing `*` (intentionally avoiding `/OpenN3TangzlolFPV*` catching `/OpenN3TangzlolFPV_x`), a request to `/OpenN3TangzlolFPV?utm=...` (no trailing `/`, with query) will bypass this Worker and hit the main site, whereas `/OpenN3TangzlolFPV/?utm=...` matches `/OpenN3TangzlolFPV/*`. Keep as an explicit tradeoff unless handled on the main site.
- **NOTE** `tools/build.mjs:134` — *`build-info.json` inside `assets.directory`*:
  - `build-info.json` is written at `out/deploy/build-info.json` without a `.assetsignore` file, so Wrangler bundles it as an extra root asset (though unreachable via `/OpenN3TangzlolFPV*` routes and `workers_dev: false`).
  - **Fix**: Write `build-info.json` outside `out/deploy/` or add `.assetsignore` containing `build-info.json`.
- **NOTE** `wrangler.jsonc:8` — *Compatibility date and observability*:
  - `compatibility_date` is `"2026-12-03"` rather than `"2026-12-18"` (current date), and `observability.enabled` / `observability.traces.enabled` are omitted (note: this Worker has no `main` script, only static assets).

---

## 3. Licence & Attribution

Verified against `LICENSE`, `THIRD_PARTY_NOTICES.md`, `goggles/upstream/LICENSE-Roboto.txt`, `goggles/thai/OFL-NotoSansThai.txt`, and upstream `OpenN3Display` v0.4.2:
- **GPL-3.0-or-later source compliance**: Repo carries `LICENSE` (GPLv3), unminified JS/CSS/HTML with `SPDX-License-Identifier: GPL-3.0-or-later`, and `tools/build.mjs:121-129` builds `/OpenN3TangzlolFPV/source/openn3-mod-tangzlol-fpv-<commit>-src.tar.gz` via `git archive HEAD` (verified all repo files, licenses, and notices present inside the tarball) and links it in every page footer and `about`.
- **Credits & disclaimers**: Exact credit lines (`Based on OpenN3Display by nitinbngowda`, `Thai localization and web interface by Tangzlol_FPV`, `Web application design and localization references: Tangzlol-FPV-Mod-analog · tinkerglass`) appear on `home.html`, `foot.html`, `about.html`, `README.md`, and `THIRD_PARTY_NOTICES.md`. Upstream credits (`OpenDJI`, `AnalG3N`, `djAI`, `OpenGoggles`, `analog-n3`, `E420Z`, `TinkerGlass`, `toolya`, plus `free-visor`, `OpenG3`, `ArmasF31`, `Roboto Medium`, `Noto Sans Thai`) match `OpenN3Display` v0.4.2 `README.md:241-248` and `THIRD_PARTY_NOTICES.md:54`. Clearly states the analog receiver is upstream's work, not Tangzlol_FPV's.
- **GPL Section 7 note**: `docs/LICENSE_AUDIT.md:17-19` accurately flags that `n3_thai.h` will need upstream's GPL-3.0 Section 7 linking permission before M5 compilation into `n3_analog_disp` (no device binaries are distributed now). `tangzlol-logo*.png` are clearly excluded from the GPL grant in `THIRD_PARTY_NOTICES.md:21`.

### Findings
- **MINOR** `THIRD_PARTY_NOTICES.md:3-5` — *Thai disclaimer text omitted in `THIRD_PARTY_NOTICES.md`*:
  - `THIRD_PARTY_NOTICES.md` includes the English non-affiliation disclaimer (`"It is based on OpenN3Display by nitinbngowda and is not affiliated with or endorsed by DJI or the OpenN3Display developers."`), whereas the exact Thai disclaimer string (`"โครงการนี้พัฒนาต่อยอดจาก OpenN3Display โดย Tangzlol_FPV..."`) appears in `README.md:15`, `home.html`, `foot.html`, `guide.html`, and `about.html`.
  - **Fix**: Add the Thai disclaimer paragraph alongside the English one in `THIRD_PARTY_NOTICES.md:3-5`.
- **MINOR** `goggles/thai/gen_atlas.py:201-203` (`web/src/assets/goggles-atlas.json`) — *Font copyright notices omitted inside JSON `"comment"`*:
  - `goggles-atlas.json` embeds Roboto Medium (Apache-2.0) and Noto Sans Thai (SIL OFL 1.1) bitmap glyphs and is served standalone over HTTP. Its `"comment"` mentions `Apache-2.0` and `OFL-1.1` but omits the copyright lines (`Copyright 2011 Google Inc.`, `Copyright 2022 The Noto Project Authors`) and license pointers (`OFL-NotoSansThai.txt`, `LICENSE-Roboto.txt`) (unlike `n3_ui_font_th.h:1-5`, which includes them; full license texts are inside the footer-linked `.tar.gz`).
  - **Fix**: Include both copyright notices and license filenames/links in `gen_atlas.py:201-203` and regenerate the atlas.

---

## 4. Honesty of Texts (Thai & English)

Verified across `web/src/i18n/th.json`, `web/src/i18n/en.json`, `README.md`, `docs/*`:
- Firmware limit (`01.00.0900` only; do not update to `01.00.1000+`), read-only WebUSB scope, disabled write actions with root-channel reasons, upstream OpenN3Display Windows app link, PC-only Thai prototype status, and unverified real-goggles hardware state are consistently stated.
- Thai UI copy contains zero polite particles (`ครับ`/`ค่ะ`/`คะ`/`นะคะ`) and preserves FPV/technical terms (`Analog`, `Firmware`, `USB`, `WebUSB`, `DVR`, `MHz`, `HUD`, `SHA-256`, `OpenN3Display`, `Windows`) in English.

### Findings
- **MINOR** `web/src/i18n/en.json:179` (`web/src/i18n/th.json:179`) — *English Guide links to Thai `/app/` page*:
  - `"guide.s3.p"` uses `<a href="{{base}}app/">`, which builds to `/OpenN3TangzlolFPV/app/` (Thai) even inside `/OpenN3TangzlolFPV/en/guide/index.html` (verified in built `en/guide/index.html:45`).
  - **Fix**: Change `{{base}}app/` to `{{lbase}}app/` in both `th.json:179` and `en.json:179`.
- **MINOR** `web/src/i18n/th.json:9`, `en.json:9` (and `en.json:37`) — *Metadata/manifest wording slightly overclaims "manage"*:
  - `site.description` (used in `<meta name="description">` and `manifest.webmanifest`) says `"ดูสถานะและจัดการ Analog FPV 5.8GHz"` / `"check and manage 5.8 GHz analog FPV"`, even though status reads (`Firmware`/`Battery`/`Analog`) and all management actions are disabled in `0.1.0-dev`. Additionally, `en.json:37` (`home.now_3`) says `"drawn with the goggles' own font and sizes"`, whereas Noto Sans Thai is a proposed prototype font not yet on the goggles (compare `th.json:37` and `goggles.lead`).
  - **Fix**: Update `site.description` to describe read-only USB connection checks, Thai guide, and Thai menu prototype; clarify `en.json:37` as `"drawn with the goggles' font sizes and Noto Sans Thai"`.

---

## 5. Thai Goggles Prototype (`goggles/thai/`, `web/src/js/{thai-shape,goggles-font,goggles-screens}.js`, FEASIBILITY F-5)

Verified shaping rules, atlas parity, C/JS cross-check, and upstream `OpenN3Display` constants/buffers:
- **Shaping logic (`n3_thai.h:55-79`, `thai-shape.js:17-45`)**: Correctly handles `PLAIN`/`HIGH`/`LEFT`/`HIGHLEFT`/`DROP`/`NOTAIL`, `ป ฝ ฟ ฬ` ascender avoidance, `ฎ ฏ` drop lower vowels, `ญ ฐ` tailless before lower vowels, `SARA AM` decomposition (`0x0E4D` + `0x0E32`) with high-tone promotion when preceding `SARA AM`, and `cutOk` boundaries. C and JS agree pixel-for-pixel across all 25 vectors and all 66 menu items at all 3 sizes (`cross-c.test.mjs` PASS).
- **FEASIBILITY F-5 claims (`docs/FEASIBILITY.md:31-41`)**: Verified against upstream `n3_ui_font.h` (36/48/63 px, 4-bit coverage), measured ascent peaks (`41/54/70` rows above baseline exceeding upstream `ui_up = {36, 48, 63}`, requiring `TH_UP = {42, 56, 72}`), and PC benchmark (~1.13 ms Thai vs ~1.27 ms English in our run; clearly labeled PC-only). **However**, two upstream buffer/box limits need fixes before M5:

### Findings
- **MINOR** `goggles/thai/n3_thai.h:22-35` — *`n3_utf8` accepts overlong sequences (including overlong NUL), surrogates, and `> 0x10FFFF`*:
  - `n3_utf8` does not validate canonical code-point bounds per UTF-8 byte length. Verified in scratch C test (`edge_test.c`): `"\xC0\x80ABC"` decodes `\xC0\x80` as `0`, causing `n3_th_next` (`n3_thai.h:62`) to return `0` and silently terminate `n3_th_width`/`n3_th_draw` (returning width `0` instead of decoding `0xFFFD` + `ABC`). Lead bytes `0xF5..0xF7` also satisfy `(c >> 3) == 30`, producing values `> 0x10FFFF`. (Truncated sequences at NUL safely stop before reading past `'\0'`.)
  - **Fix**: Reject `0xC0..0xC1`, `0xF5..0xFF`, overlong 3/4-byte sequences (`(n == 2 && c < 0x80) || (n == 3 && c < 0x800) || (n == 4 && c < 0x10000)`), UTF-16 surrogates (`c >= 0xD800 && c <= 0xDFFF`), and `c > 0x10FFFF` by returning `0xFFFDu`.
- **MINOR** `goggles/thai/n3_thai.h:130-145` — *`n3_th_fit` `cap == 0` underflow, mid-UTF-8 byte cut, and dropped `"..."`*:
  - (1) If `cap == 0`, `n = cap - 1` underflows `size_t` before `memcpy`/`out[n] = 0`. (2) When `strlen(s) >= cap`, `n = cap - 1` cuts without UTF-8 or Thai mark alignment; if `out` fits `max_px`, line 136 returns truncated invalid UTF-8 without `"..."` (verified in `edge_test.c`: `n3_th_fit(1, "กข", 5000, out2, 5)` wrote `e0 b8 81 e0`). (3) Line 141 breaks on `n3_th_width(size, out) + dots <= max_px || n == 0` without checking `n + 4 <= cap`; if `n` stops in `cap-3..cap-1`, line 143 skips appending `"..."` (verified: `n3_th_fit(1, "AAAAAAAAAAAAAAAA", 455, out, 16)` returned `"AAAAAAAAAAAAA"` with no `"..."`).
  - **Fix**: Guard `if (!cap) return out; if (cap == 1) { out[0] = 0; return out; }`, treat `strlen(s) >= cap` as requiring shortening, and require `n + 4 <= cap` inside the loop condition alongside `<= max_px`.
- **MINOR** `docs/FEASIBILITY.md:38`, `goggles/thai/menu_th.tsv:63-64`, `tests/goggles.test.mjs:42-44` — *Two translated strings exceed upstream `char[32]` buffers*:
  - `FEASIBILITY.md:38` and `goggles.test.mjs:42-44` checked only `ui_item.s` (`96` bytes) and `ui_row` (`64` bytes). However, upstream `OpenN3Display/device/analog-sdr/n3_ui_draw.h:532` (`ui_search_card`) uses `char line[32];` for `"Checking %u MHz"` -> `menu_th.tsv:63` `"กำลังตรวจ 5917 MHz"` is **36 bytes** (+ NUL = 37); and upstream `n3_analog_disp.c:1183,1187` uses `char trying[32];` for `"Trying %s, %u MHz"` -> `menu_th.tsv:64` `"กำลังลอง R5, 5917 MHz"` is **37 bytes** (+ NUL = 38). Both would truncate in M5 without enlarging those buffers.
  - **Fix**: Document the two `char[32]` buffers in `FEASIBILITY.md:38`, add a `31`-byte (or enlarged-buffer) check in `goggles.test.mjs`, and enlarge `line`/`trying` to `char[64]` when patching upstream in M5 (or shorten those two translations to <= 31 bytes).
- **MINOR** `web/src/js/goggles-screens.js:203-211` & `menu_th.tsv:70` — *`"Storage Full"` (`พื้นที่จัดเก็บเต็ม`) overhangs `ui_warning` box top by 2 px*:
  - `checkLayout()` validates `-ext.top <= up[t.size]` (clip window) rather than `t.base * UI.SCALE + ext.top >= inBox.y * UI.SCALE` (box top), and `SCENES` does not cover `"Storage Full"` (`พื้นที่จัดเก็บเต็ม`). Measuring the atlas shows `"พื้นที่จัดเก็บเต็ม"` reaches **53 px** above baseline at size 1, while upstream `ui_warning` (`n3_ui_draw.h:479`) puts the baseline at `UI_WARN_Y + 17` (**51 px** below pill top), clipping 2 px at the pill/area top edge unless `UI_WARN_H`/baseline or `ui_area` is adjusted in M5.
  - **Fix**: Add box-top containment checks in `checkLayout()`, include warning scenes (`Storage Full`, `No SD Card`, `Trying`) in `goggles-screens.js`, and adjust `ui_warning` height/baseline by +1–2 layout units in M5.
- **NOTE** `goggles/thai/test_n3_thai.c:115` & `goggles/thai/n3_thai.h:149` — *Compiler warnings under strict flags*:
  - Compiling `test_n3_thai.c` with `gcc -Wall -Wextra -Werror` fails on `test_n3_thai.c:115` (`-Wunused-but-set-variable` for `sink`); adding `(void)sink;` resolves it. `n3_thai.h:149` uses `static` rather than `static inline`, emitting `-Wunused-function` in C translation units that do not call `n3_th_draw`.
- **NOTE** `web/src/js/goggles-screens.js:156` & `goggles/thai/menu_th.tsv` — *Minor upstream parity gaps for future M5*:
  - `goggles-screens.js:156` renders the bottom `"No signal"` pill on `nosignal` (`page === "closed"`), whereas upstream `n3_ui_draw.h:558` suppresses it when `page == MP_CLOSED`. Additionally, secondary strings in `n3_analog_disp.c:1205,1388,1455-1456,1516` and `n3_dvr.h:254,337,398` (e.g. `"Starting the receiver"`, `"20 MHz (test)"`, `"Test picture..."`, `"Playing a clip..."`, DVR notices) are not yet in `menu_th.tsv`.

---

## 6. Checks Run & Not Run

All executions were performed in an isolated scratch copy (`C:\Users\thani\openn3-review\r1-ag\scratch\repo`, commit `e7035456`); the reviewed repository stayed untouched.

- **Node test suite** (`node --test --test-reporter=spec "tests/*.test.mjs"`, Node `v24.20.0`, `gcc` `16.2.0` on `PATH`): **52 total — 51 PASS, 0 FAIL, 1 SKIPPED** (`a production build refuses an uncommitted tree when it must make the source archive`, skipped because commit `e7035456` has a clean tree; `cross-c.test.mjs` compiled and verified all 66×3 C-vs-JS FNV hashes and 25 shaping vectors).
- **Production build** (`node tools/build.mjs`): **PASS** (`built 0.1.0-dev-e7035456 (35 files) into out/deploy`, verified `mock.js` excluded, `_headers`/`_redirects`/`sw.js`/`manifest.webmanifest`/`source/openn3-mod-tangzlol-fpv-e7035456-src.tar.gz` generated).
- **C test standalone** (`gcc -O2 -std=c11 -Wall -Wextra ... test_n3_thai.c`): **PASS** (`RESULT vectors=25 cuts=379 texts=66 fails=0`; `TIME en 1267.2 us`, `TIME th 1127.5 us` on PC; failed with `-Werror` due to unused-but-set `sink` at `test_n3_thai.c:115`).
- **Atlas consistency check** (`C:\Users\thani\.venvs\tzmod\Scripts\python.exe goggles/thai/gen_atlas.py --check`): **PASS** (`atlas up to date`).
- **Wrangler config/assets dry-run** (`wrangler deploy --config wrangler.jsonc --dry-run`, Wrangler `4.173.1`): **PASS** (matched both `tangzlol-fpv.com/OpenN3TangzlolFPV` and `tangzlol-fpv.com/OpenN3TangzlolFPV/*` routes to `out/deploy/OpenN3TangzlolFPV*`).
- **Live Browser Local Preview (`tools/serve.mjs`)**: **NOT RUN** (inspected committed screenshots in `docs/evidence/m1/` only).
- **Live Cloudflare Workers deployment & post-deploy HTTP header/route checks (`docs/DEPLOY.md` §4, domain-level `Permissions-Policy` check, Cloudflare Web Analytics CSP interaction)**: **NOT RUN** (forbidden by read-only review instructions).
- **Hardware WebUSB & real DJI Goggles N3 tests (`docs/HARDWARE_UAT.md` U-01…U-05, U-10) & M5 ARM build (`n3_analog_disp`)**: **NOT RUN** (no USB/device access; real N3 `productName` regex in `device.js:17` and on-goggles rendering remain unverified on hardware).

PASS
