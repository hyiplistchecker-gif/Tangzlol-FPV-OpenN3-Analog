# CLAUDE.md — OpenN3 Mod Tangzlol_FPV

Owner: Tangzlol_FPV (เขียนไทย — ตอบเป็นภาษาไทย ศัพท์เทคนิคเป็นอังกฤษได้). เว็บไทยสำหรับ DJI Goggles N3 Analog
อ้างอิง OpenN3Display v0.4.2 (GPL-3.0-or-later). แยกจากโปรเจกต์ GG3 (`C:\Users\thani\Tangzlol-FPV-Mod-analog`) — ห้ามแก้ repo นั้น

## อ่านก่อน
`docs/PROJECT_STATUS.md` · `docs/FEASIBILITY.md` (ทำไมปุ่มเขียนทั้งหมดปิด) · `docs/SAFETY.md` · `docs/DEPLOY.md`

## ข้อห้าม (จากคำสั่ง Owner 2026-12-18)
- ไม่สร้างกลไก Root/Persistent Root, ไม่ใช้ช่องโหว่ยกระดับสิทธิ์, ไม่หลบการตรวจสอบ Firmware, ไม่แก้ Bootloader/System/Recovery/Partition
- WebUSB อ่านอย่างเดียว (ไม่ open/claim/transfer) — test ใน `logic.test.mjs` ตรวจ
- ไม่มี mock ใน production, ไม่มีปุ่มสำเร็จปลอม, mock ไม่นับเป็น HARDWARE VERIFIED
- ไม่ใช้ binary ของ GG3 กับ N3; ไม่ทดสอบที่เปลี่ยนแปลงแว่นจริงโดยไม่ได้รับอนุญาต
- ห้ามกระทบเว็บหลัก, เว็บ GG3, FPV Simulator, ERP, Auth, ชำระเงิน, Database, DNS, Worker อื่น
- push / deploy ทุกครั้งต้องได้รับอนุญาตจาก Owner; ห้ามแก้ history, ห้าม `git config --global`

## คำสั่ง
```bash
PATH=/c/Users/thani/tools/w64devkit/bin:$PATH node --test "tests/*.test.mjs"   # ต้องผ่านทั้งหมด (cc สำหรับ cross-C)
node tools/build.mjs --dev && node tools/serve.mjs                              # Local Preview :4173
node tools/build.mjs                                                             # production (tree ต้องสะอาด)
/c/Users/thani/.venvs/tzmod/Scripts/python.exe goggles/thai/gen_atlas.py         # สร้าง atlas ใหม่ (python ธรรมดาค้าง)
```
deploy: `C:\Users\thani\tools\wrangler\node_modules\.bin\wrangler.cmd deploy --config wrangler.jsonc` (บัญชี Cloudflare ที่มีโดเมน
ไม่ใช่ Cloudflare connector ของ Claude)

## Review
ส่ง Antigravity ตรวจบนสำเนาที่ทิ้งได้ (`C:\Users\thani\openn3-review\roundN\repo`) เก็บผลดิบใน `docs/evidence/antigravity_*/`
ไม่แก้ผลเดิม; ห้ามรีวิวเองแล้วเรียกว่า Antigravity; ผ่าน = ไม่มี BLOCKER/MAJOR ค้าง

## ภาษา
ข้อความเว็บใน `web/src/i18n/{th,en}.json` (key ต้องตรงกัน), สำนวนตาม WEB_THAI_STYLE ของเว็บ GG3: ไม่มีครับ/ค่ะ,
คำ FPV คงอังกฤษ, log อังกฤษ. แก้คำไทยต้องแก้อังกฤษด้วย และเพิ่มรายการใน version history ของหน้า About ทั้งสองภาษา
