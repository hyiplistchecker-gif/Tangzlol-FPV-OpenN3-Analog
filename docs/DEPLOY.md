# Deploy

ปลายทาง: `https://tangzlol-fpv.com/OpenN3TangzlolFPV/` (ไทย) · `/OpenN3TangzlolFPV/en/` (อังกฤษ)
Worker `tangzlol-fpv-openn3` แยกจากเว็บหลัก (`tangzlol-fpv`) และเว็บ GG3 (`tinkerglass-mod-tangzlol-fpv`)
**ทุก deploy ต้องได้รับอนุญาตจาก Owner**

## ห้ามกระทบ
เว็บร้านหลัก, TinkerGlass Mod Tangzlol_FPV, FPV Simulator, ERP, Authentication, ระบบชำระเงิน, Database, DNS, Worker อื่น
— config นี้สร้างเฉพาะ Worker ใหม่ + 2 route ที่ path `/OpenN3TangzlolFPV` ไม่แตะ DNS และ Worker อื่น

## ลำดับ
1. `node --test "tests/*.test.mjs"` ต้องผ่านทั้งหมด (มี `cc` ใน PATH เพื่อรัน cross-C ด้วย)
2. commit ให้สะอาด แล้ว `node tools/build.mjs` (production: ไม่มี mock, มี `source/<name>.tar.gz` ของ commit นั้น)
3. deploy ด้วย wrangler ของบัญชี Cloudflare ที่มีโดเมน (`C:\Users\thani\tools\wrangler`, ไม่ใช้ Cloudflare connector ของ Claude — คนละบัญชี):
   ```powershell
   C:\Users\thani\tools\wrangler\node_modules\.bin\wrangler.cmd deploy --config wrangler.jsonc
   ```
   บันทึก version id ที่ wrangler ตอบไว้ใน "บันทึกการ deploy" (ใช้ rollback)
4. ตรวจหลัง deploy (curl):
   - `/OpenN3TangzlolFPV/`, `/app/`, `/guide/`, `/goggles/`, `/about/` และชุดเดียวกันใต้ `/en/` = 200
   - `/OpenN3TangzlolFPV` (ไม่มี `/`) → 308 ไป `/OpenN3TangzlolFPV/`
   - header: `Permissions-Policy` มี `usb=(self)` **ค่าเดียว** (ถ้าเห็น `usb=()` แปลว่ามี rule ระดับโดเมนทับ → Owner ต้องยกเว้น path),
     `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`
   - static ของรุ่น (`static/<commit>/app.js` ฯลฯ) sha256 ตรงกับ `out/deploy/build-info.json`
   - `source/<name>.tar.gz` = 200
   - `/OpenN3TangzlolFPV_x` (path อื่น) ไม่ใช่ของ Worker นี้; เว็บหลัก `/th` = 200; เว็บ GG3 `/TinkerGlassModTangzlolFPV/` = 200

## บันทึกการ deploy
- 2026-12-19 (M5 ขั้น A+B): Owner สั่ง "เริ่มวางแผน M5 เลย ทำเลย" → `93339ad` (patch ตัววาดเมนูของต้นฉบับ + build aarch64, ไม่ขึ้นเว็บ;
  ส่วนเว็บมีเฉพาะกฎขนาดแถบเตือนใน goggles-screens.js) → Antigravity r15 **CONDITIONAL PASS** (0 BLOCKER/MAJOR, 4 MINOR) → แก้ MINOR `eff604c`
  → build จาก `eff604c` (tree สะอาด) → `wrangler deploy`
  - version id `96b96dae-1fdb-4e72-8faf-2831dcd7fb7a`, อัปโหลด 16/33 ไฟล์ (17 เดิมซ้ำ), รุ่น `0.1.0-dev-eff604c1`
  - curl: /, /goggles/, /en/goggles/, /app/, /about/ = 200; `static/eff604c1/goggles-screens.js` = 200 และมี WARN_BASE; ร้านหลัก /th = 200
  - binary แว่น (`out/m5/arm64`) ไม่ได้ขึ้นเว็บและไม่ได้แจก (NOT RUN บนแว่น)
- 2026-12-19 (Thai menu PC build): Owner สั่งทำต้นแบบเมนูไทยต่อเป็น PC build ของไฟล์ mod เราเอง ใช้เว็บเป็น reference ให้เครดิตต้นฉบับ →
  feature `35777bd` (n3_menu_pc.c + dump-screens + png.mjs + build-goggles-pc + เว็บส่วน "ไฟล์ mod และการ render บน PC") → Antigravity
  review (goggles_pc_review) **PASS** (0 BLOCKER/MAJOR) → เก็บ MINOR ที่คุ้มค่า `5554f68` (กันอินพุต dump/PNG, เครดิต OFL/Apache, nosignal
  bars=0, "ทั้ง 7 หน้าจอตัวอย่าง") → build จาก `5554f68` (tree สะอาด) → `wrangler deploy`
  - version id `faae8dc9-0843-4d1d-84a2-a2315f1090f5`, อัปโหลด 15/33 ไฟล์ (18 เดิมซ้ำ), รุ่น `0.1.0-dev-5554f682`
  - curl: th+en ทั้งหมด (/, /goggles/, /app/, /about/) = 200; `static/5554f682/goggles-screens.js` = 200; หน้า /goggles/ มีส่วนใหม่ +
    เครดิต (Noto Sans Thai SIL OFL 1.1, ลิงก์ goggles/thai, "ทั้ง 7 หน้าจอ")
  - ไม่กระทบที่อื่น: เว็บหลัก `/th` = 200
  - ยังไม่ push GitHub (รอ Owner); PC build เป็นต้นแบบ ยังไม่ทดสอบกับแว่นจริง
- 2026-12-18 (install hand-off): Owner สั่งพัฒนาต่อจน install บน web app ได้ → เลือกแนวทาง "ส่งต่อโปรแกรมต้นฉบับ" (เว็บไม่ root) →
  เพิ่มส่วน `#install-howto` + ตัวตรวจ SHA-256 ในเบราว์เซอร์ (`c59d6c8`) → Antigravity r3 **CONDITIONAL PASS** (1 MAJOR: parser SHA-256 ปล่อย
  prefix/hash เพี้ยนผ่าน) → แก้เป็น `parseHash` เข้มงวด + เทสต์ (`c67fa2f`) → r4 **PASS** (0 BLOCKER/MAJOR, 1 MINOR + 2 NOTE = harmless/fails-safe)
  → build จาก `c67fa2f` (tree สะอาด) → `wrangler deploy --config wrangler.jsonc`
  - version id `2e4259f5-40df-4251-b8cf-5ef979f2f68a`, อัปโหลด 16/34 ไฟล์ (18 เดิมซ้ำ), รุ่น `0.1.0-dev-c67fa2f8`
  - curl: หน้า th+en ทั้งหมด + `sw.js` = 200; bare path = 308; `build-info.json` = 404; `static/c67fa2f8/handoff.js` = 200 และ
    sha256 ตรงกับ build-info; handoff.js สด = รุ่น `parseHash` (ไม่มี fetch/XHR/navigator.usb); CSP self-only (`connect-src 'self'`),
    `Permissions-Policy: usb=(self), ...`, `nosniff`, `X-Frame-Options: DENY`, static `immutable`
  - ไม่กระทบที่อื่น: path สุ่ม → 404 เว็บหลัก, เว็บหลัก `/th` = 200, เว็บ GG3 = 200
  - ยังไม่ทดสอบ: service worker register ในเบราว์เซอร์จริง (ข้อจำกัด pane), WebUSB กับแว่นจริง (HARDWARE_UAT)
  - residual r4: 1 MINOR + 2 NOTE ใน `handoff.js` (multi-line SHA256SUMS รับเฉพาะบรรทัดแรก, separator-only → incomplete แทน invalid,
    เลี่ยง hash ซ้ำของไฟล์ที่ถูกแทนที่) — ทั้งหมด fails-safe ไม่บล็อก deploy; เป็น polish รอบหน้า
- 2026-12-18: Owner สั่ง "ส่งให้ antigravity ตรวจสอบ ในขั้นที่ยอมรับได้แล้ว deploy" → Antigravity r1 PASS (`e703545`) → r2 **PASS** บน `58cd880`
  (BLOCKER/MAJOR/MINOR 0) → build จาก `58cd880` (tree สะอาด) → `wrangler deploy --config wrangler.jsonc`
  - Worker `tangzlol-fpv-openn3` (ใหม่), route 2 รายการ, version id `61bcb210-e0b2-4350-905f-0b8f6a08cab1`, 33 ไฟล์
    (`build-info.json` ไม่ถูก upload: 404)
  - curl: `/`, `/app/`, `/guide/`, `/goggles/`, `/about/` และชุดเดียวกันใต้ `/en/`, `sw.js`, manifest, source tar.gz, static = 200;
    `/OpenN3TangzlolFPV` → 308 ไป `/OpenN3TangzlolFPV/`; header `Permissions-Policy: usb=(self), ...` ค่าเดียว, CSP, nosniff,
    `X-Frame-Options: DENY`; static `immutable`; รุ่นในหน้า `0.1.0-dev-58cd8803`; static + sw.js 20 ไฟล์ sha256 ตรงกับ build-info
  - ไม่กระทบที่อื่น: `/OpenN3TangzlolFPV_x` ได้หน้า 404 ของเว็บหลัก (เหมือน path สุ่ม), เว็บหลัก `/th` = 200, เว็บ GG3 = 200
  - browser pane ของแอป Claude: หน้าแสดงถูก, `navigator.usb` มี, ไม่มีแว่นจำลอง; Cloudflare Web Analytics แทรก
    `static.cloudflareinsights.com/beacon.min.js` แต่ CSP บล็อก (console error 1 บรรทัด — ไม่มีการเก็บสถิติผ่านหน้านี้)
  - **service worker: ยังไม่ได้ยืนยัน** — ลงทะเบียนไม่ได้ใน browser pane ("unknown error when fetching the script")
    แต่ของเว็บ GG3 ที่เคยยืนยันใน Chrome จริงก็ล้มแบบเดียวกันใน pane → น่าจะเป็นข้อจำกัดของ pane (INFERRED); ต้องเปิดใน Chrome จริง
  - ยังไม่ได้ทดสอบ WebUSB กับแว่นจริง (HARDWARE_UAT)
- **2026-12-18 (รอบ 2) — `8c3290d` ตัดขั้นตรวจ SHA-256 ตาม Owner**: r5 PASS (`9dbb54d`, 3 MINOR ข้อความ) → แก้ (`fd71925`) → r6 PASS (1 MINOR)
  → Owner สั่งตัดขั้นตรวจไฟล์ ZIP + แก้ r6 MINOR (`8c3290d`) → r7 **PASS** (0 BLOCKER/MAJOR/MINOR/NOTE) → build จาก tree สะอาด → `wrangler deploy`
  - version id `27412708-d60e-46df-8b92-fda967d50e84`, อัปโหลด 15 ไฟล์ (18 เดิมซ้ำ), รุ่น `0.1.0-dev-8c3290da`
  - curl: `app/`, `en/app/`, `guide/`, `en/guide/`, `sw.js`, `static/8c3290da/app.js` = 200; `static/8c3290da/handoff.js` = 404
    และ `static/c67fa2f8/handoff.js` = 404 (ไม่เหลือรุ่นเก่า); หน้าแอปสดไม่มี `pkg-file`/`handoff.js`, มี `Settings &gt; Analog`;
    CSP self-only, `Permissions-Policy: usb=(self), ...`, `nosniff`, `X-Frame-Options: DENY`; เว็บหลัก `/th` = 200
  - ยังไม่ทดสอบ: WebUSB กับแว่นจริง (HARDWARE_UAT), การติดตั้งด้วยโปรแกรมต้นฉบับบนแว่นจริง
- **2026-12-18 (รอบ 3) — `aca4665` เว็บช่วยแนะนำการติดตั้ง ไม่ใช่เว็บติดตั้ง**: บอกภาษาเมนูบนแว่น (`daf7def`, r8 PASS → `b9f21e6`, r9 PASS)
  → Owner: เน้นว่าไม่ใช่เว็บติดตั้ง (`5f805c7`) → r10 CONDITIONAL (2 MAJOR: ปุ่มเขียนแว่นที่ปิดไว้ + "ยังทำไม่ได้") → เอาปุ่มเขียนแว่นออก + ปรับข้อความ (`aca4665`)
  → r11 **PASS** (0 BLOCKER/MAJOR, 4 MINOR + 4 NOTE ข้อความ/เอกสาร) → build จาก tree สะอาด → `wrangler deploy`
  - version id `83f75705-fe10-4c8d-9455-660f4d6a0268`, อัปโหลด 16 ไฟล์ (17 เดิมซ้ำ), รุ่น `0.1.0-dev-aca4665a`
  - curl: หน้า `/`, `app/`, `en/app/`, `guide/`, `en/guide/`, `about/`, `goggles/`, `sw.js`, `static/aca4665a/{app,status}.js` = 200;
    ข้อความ "ไม่ใช่เว็บติดตั้ง" / "it is not an installer" อยู่บนหน้าจริง; CSP self-only, `usb=(self)`; เว็บหลัก `/th` = 200
  - เบราว์เซอร์ (หน้าแอปจริง): ปุ่มมีแค่ "ตรวจสอบการเชื่อมต่อ" และ "ดาวน์โหลดรายงานปัญหา", กล่อง guide-only อยู่บนสุด, รุ่น `0.1.0-dev-aca4665a`
  - residual r11 (ไม่บล็อก): EN `why.no_backend` ยังขึ้นต้น "This version…" ในแถวข้อมูล, `msg.multiple` บอก "ทุกอย่างถูกปิด" แต่ 2 ปุ่มยังกดได้,
    ถ้อยคำ th/en ต่างกันเล็กน้อย, key ที่ไม่ได้ใช้ยังอยู่ใน `#site-config`
  - ยังไม่ทดสอบ: WebUSB กับแว่นจริง (HARDWARE_UAT), การติดตั้งด้วยโปรแกรมต้นฉบับบนแว่นจริง
- **2026-12-18 (รอบ 4) — `f387119` ขั้นตอนติดตั้งทีละขั้น + Zadig**: ผู้ทดสอบงง (ไม่เห็นขั้น Zadig/ที่ดาวน์โหลด, ไม่ชัดว่าต้อง Interface 4) → หน้าแอป 8 ขั้น (`c1f4d4e`)
  → r12 CONDITIONAL (1 MAJOR: ภาพจำลอง Zadig วางผิด) → แก้ (`951ea20`) → r13 **PASS** → แก้ MINOR/NOTE ของ r13 (`f387119`)
  - version id `00124acf-03ad-4bbe-944a-6aa631a6f910`, อัปโหลด 16 ไฟล์ (17 เดิมซ้ำ), รุ่น `0.1.0-dev-f387119d`
  - curl: `/`, `app/`, `en/app/`, `guide/`, `en/guide/`, `about/`, `goggles/`, `static/f387119d/{app.js,app.css}` = 200 (app.js ขึ้น 404 ครั้งแรกระหว่างกระจายไฟล์ แล้ว 200);
    หน้าแอปมี BULK Interface (Interface 4), ลิงก์ดาวน์โหลด v0.4.2, `step-8`; CSP self-only, `usb=(self)`; ร้านหลัก `/th` = 200
  - เบราว์เซอร์ (หน้าแอปจริง): 8 การ์ดขั้นตอน, เมนูในภาพ Zadig ห้อยใต้ Options, ปุ่มมีแค่ 2 ปุ่ม, รุ่น `0.1.0-dev-f387119d`;
    console มีแค่ CSP บล็อก beacon ของ Cloudflare Web Analytics ที่ zone ฉีดเข้ามา (เป็นแบบนี้มาก่อนแล้ว และตั้งใจให้บล็อก)
