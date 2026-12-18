# Safety

หลัก: **fail closed** — ถ้าไม่รู้ให้หยุดและบอกว่าไม่รู้ ไม่เดา ไม่แสดงผลสำเร็จก่อนตรวจจริง

## ข้อห้ามที่โครงการไม่ทำ (และเว็บไม่มีโค้ดทำ)
- ไม่พัฒนาเครื่องมือใช้ช่องโหว่เพื่อยกระดับสิทธิ์, ไม่สร้างกลไก Root หรือ Persistent Root, ไม่หลบระบบตรวจสอบของ Firmware
- ไม่แก้ Bootloader, System, Recovery, Partition Table; ไม่ตัดระบบตรวจสอบความปลอดภัยเดิมออก
- ไม่ใช้ binary ของ Goggles 3 (GG3) กับ N3
- ไม่ส่งข้อมูลแว่นหรือข้อมูลส่วนตัวขึ้นเซิร์ฟเวอร์; ไม่มี login, ไม่มีชำระเงิน
- ไม่มีข้อมูลจำลองใน production (`mock.js` ไม่ถูก copy ใน production build — test `build.test.mjs` ตรวจ)

## การป้องกันที่มีในโค้ด

| ข้อกำหนด | ที่ | สถานะ |
|---|---|---|
| WebUSB อ่านอย่างเดียว: ไม่ `open`/`claimInterface`/`transfer*`/`controlTransfer*` | `usb.js`; test ค้นหาคำสั่งเหล่านี้ทั้ง `web/src/js` | PASS (unit) |
| รุ่นต้องเป็น N3 จริง; ชื่อไม่ชัด = ไม่ยืนยัน; Goggles 3 = ไม่รองรับ | `device.js` `identify` | PASS (unit), HARDWARE NOT TESTED |
| Firmware ต้องอยู่ในรายการ (`01.00.0900`), แบต ≥ 40% หรือชาร์จอยู่, ตรวจไม่ได้ = ไม่ผ่าน | `compat.js` `preflight` | PASS (unit) |
| เสียบแว่นได้ครั้งละ 1 เครื่อง | `compat.js` (`why.many_devices`) | PASS (unit), MOCK ONLY (UI) |
| SHA-256 ของ package ตรงกับ `SHA256SUMS` ก่อนใช้ | `integrity.js` `verifyFiles` | PASS (unit) |
| backup ผูกกับแว่นเครื่องนั้น (tag จาก hash ของ serial) และตรวจ checksum ก่อนนับว่ามี | `integrity.js` `verifyBackup`, `backupFolder` | PASS (unit) |
| กันกดซ้ำ / ห้ามสองงานพร้อมกัน | `oplock.js` | PASS (unit) |
| เตือนเมื่อถอดสาย USB ระหว่างทำงาน | `app.js` (event `disconnect`) | MOCK ONLY |
| เตือนก่อนออกจากหน้าเมื่อมีงานค้าง | `app.js` (`beforeunload` เฉพาะตอน busy) | MOCK ONLY |
| ปุ่มที่ไม่มีระบบรองรับกดไม่ได้และบอกเหตุผล | `status.js` `BACKENDS` = false ทั้งหมด | PASS (unit + browser) |
| รายงานปัญหาไม่มี serial / path ของผู้ใช้ | `report.js` `scrub` | PASS (unit) |
| CSP self-only, `Permissions-Policy: usb=(self)`, nosniff, frame DENY | `tools/build.mjs`, `tools/serve.mjs` | PASS (unit), production: ตรวจหลัง deploy |
| Service worker จำกัด scope `/OpenN3TangzlolFPV/`, cache แยกตามรุ่น | `sw.js`, `site.js` | PASS (unit) |

## งานที่ต้องได้รับอนุญาตจาก Owner ก่อน
- การทดสอบใดที่เปลี่ยนแปลงแว่นจริง (ติดตั้ง, ภาษาไทยบนแว่น M5)
- เปิดปุ่มใดใน `BACKENDS` — ต้องมีช่องทางที่ไม่ขัดข้อห้ามข้างบน + HARDWARE VERIFIED ก่อน
