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
(ยังไม่มี)
