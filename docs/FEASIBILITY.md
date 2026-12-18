# Feasibility — สิ่งที่ทำได้และข้อจำกัดทางเทคนิค (M0)

ระดับหลักฐาน: **CONFIRMED** (อ่านจากโค้ด/รันจริง) · **INFERRED** (อนุมานจากโค้ด) · **UNKNOWN**

## F-1 เว็บภาษาไทย/อังกฤษ, คู่มือ, เครดิต — ทำได้ (CONFIRMED)
static site ไม่มี dependency, deploy เป็น Worker แยกใต้ path `/OpenN3TangzlolFPV/` แบบเดียวกับเว็บ GG3

## F-2 WebUSB: ขอสิทธิ์และอ่านชื่ออุปกรณ์ — ทำได้ (CONFIRMED ในโค้ด, ยังไม่ได้ทดสอบกับแว่นจริง)
`navigator.usb.requestDevice({filters:[{vendorId:0x2CA3}]})` ให้ `productName`, `vendorId`, `productId`, `serialNumber`
โดยไม่ต้องเปิดอุปกรณ์ เว็บนี้ **ไม่** `open()`, `claimInterface()` หรือส่ง transfer ใด ๆ

## F-3 อ่าน Firmware / แบตเตอรี่ / สถานะ Mod และติดตั้ง/อัปเดต/ซ่อม/ถอน/สำรอง จากเบราว์เซอร์ — **ทำไม่ได้ภายใต้ข้อห้ามของโครงการ** (CONFIRMED จากโค้ดต้นฉบับ)
OpenN3Display v0.4.2 เข้าถึงแว่น N3 ผ่านช่องทางที่มาจากงานวิจัย root ของ OpenDJI:
- การติดตั้ง **bootstrap ด้วย RCE ของ OpenDJI**: `run_in_dji_services(...)` (`src/openn3display/device.py`) โหลด `tools/root/vendor_push.py`
  แล้วเรียก `vp.rce_cmd(...)` ส่ง DUML ผ่าน USB interface MI_04 เพื่อรันคำสั่ง shell เป็น root ใน `dji_services` (โค้ด `rce_cmd` ไม่ได้อยู่ใน OpenN3Display — ต้องมี checkout ของ OpenDJI แยก)
- แม้แต่ ADB root (`enable_adb_session`) ก็ต้องใช้ RCE ตัวนี้เปิดก่อน แล้วตั้ง **Persistent Root** ที่ `/cache/upgrade_test/`
- เขียนไฟล์ลง `/vendor/` (`mod_pc_display_exp.so`), `/cache/upgrade_test`, `/data/local/tmp`

การทำซ้ำสิ่งเหล่านี้ในเว็บคือการสร้างกลไก root / ใช้ช่องโหว่เพื่อยกระดับสิทธิ์ / หลบระบบตรวจสอบของ Firmware ซึ่งข้อกำหนดโครงการห้ามไว้
จึง **ไม่ทำ** และไม่หาทางอ้อม ผลในเว็บ:
- ข้อมูล Firmware, แบตเตอรี่, สถานะ Analog แสดง "ไม่สามารถตรวจสอบได้" เสมอ
- หน้าแอป**ไม่แสดง**ปุ่ม ติดตั้ง / อัปเดต / ซ่อมแซม / ถอนการติดตั้ง / สำรองข้อมูล (`SHOWN_ACTIONS` แสดงเฉพาะปุ่มที่มี backend จริง — ตั้งแต่ `aca4665`, Owner 2026-12-18: เว็บเป็นตัวช่วยแนะนำการติดตั้ง ไม่ใช่เว็บติดตั้ง) และชี้ไปที่ส่วน `#install-howto`
- **hand-off (Owner directive 2026-12-18)**: หน้าแอปมีส่วน `#install-howto` พาผู้ใช้ไปติดตั้งด้วยโปรแกรม OpenN3Display ต้นฉบับ (ที่ bundle `opendji/` DUML helper มาครบ)
  — ดาวน์โหลดจาก Releases → เตรียมแว่น (OTG Wired Connection OFF) → เปิดโปรแกรม → โปรแกรมทำขั้น root/ติดตั้งเอง เว็บไม่เขียนโค้ด privileged
  (เดิมมีขั้นตรวจ SHA-256 ของ ZIP ในเบราว์เซอร์ — Owner สั่งตัดออก 2026-12-18 เพราะการให้ผู้ใช้คัดลอก hash มาวางเองยุ่งยากเกินประโยชน์)
- โครงสร้าง (`status.js` `BACKENDS`, `oplock.js`, `integrity.js`, preflight ใน `compat.js`) เตรียมไว้แล้ว ถ้าอนาคตมีช่องทางที่ DJI
  อนุญาตหรือ Owner อนุมัติขอบเขตใหม่ จะเปิดได้ทีละปุ่มหลังมีหลักฐาน HARDWARE VERIFIED

## F-4 แยก N3 กับ Goggles 3 จาก USB ID — ทำไม่ได้ (CONFIRMED)
ทั้งสองรุ่นใช้ VID `0x2CA3` PID `0x0020` (OpenN3Display `usb_state.py`: `VID_2CA3&PID_0020`; Tangzlol-FPV-Mod-analog
`contract/device.json`: vid 11427, pid 32) เว็บจึงเดารุ่นได้จาก `productName` เท่านั้น และแสดงเป็น "ยังไม่ยืนยัน" —
ต้องตรวจชื่อจริงบนแว่น N3 (HARDWARE_UAT U-02) ถ้าชื่อไม่มี "N3" เว็บจะบอกว่าแยกรุ่นไม่ได้ ไม่เดาให้

## F-5 ภาษาไทยบนแว่น — ทำได้ในระดับต้นแบบ PC (CONFIRMED บน PC, UNKNOWN บนแว่น)
- ต้นฉบับวาดข้อความ ASCII ด้วย pixel atlas (Roboto Medium 36/48/63 px, coverage 4 bit) ทีละตัว ไม่มี shaping engine
- ต้นแบบนี้เพิ่ม: UTF-8 decode, รูปตำแหน่งของสระบน/ล่าง/วรรณยุกต์เป็น slot เพิ่มใน atlas (pixel เดียวกัน offset ต่างกัน),
  การตัดข้อความที่ไม่แยกสระ/วรรณยุกต์ออกจากพยัญชนะ — ไม่มี allocation, ต้นทุนต่อตัวอักษร = lookup เพิ่ม 1 ครั้ง
- เวลาวาดเมนูไทยทั้งชุด (66 ข้อความ) บน PC ≈ 1.1 ms เทียบภาษาอังกฤษ ≈ 1.2 ms (เวลาบน PC ที่รันเท่านั้น ไม่ใช่บนแว่น)
- **ข้อค้นพบ**: วรรณยุกต์ซ้อนสระบนสูงถึง 41/54/70 แถวเหนือ baseline เกินกรอบ `ui_up` {36,48,63} ของต้นฉบับ
  ต้องเพิ่มเป็น {42,56,72} (TH_UP) เมื่อ build เข้าแว่น ไม่เช่นนั้นวรรณยุกต์บนสุดจะถูกตัด
- `ui_item.s` = 96 byte, buffer ของ `ui_row` = 64 byte, และ `char[32]` สองที่ (`line` ของ `ui_search_card`, `trying` ใน
  `n3_analog_disp.c`): ไทย UTF-8 ใช้ 3 byte/ตัว ข้อความแปลทั้งหมดผ่านขีดจำกัด (ตรวจใน test; สองข้อความหลังย่อเป็น "ตรวจ %u MHz", "ลอง %s, %u MHz")
- ค้างสำหรับ M5 (Antigravity r1): "พื้นที่จัดเก็บเต็ม" (Storage Full) สูง 53 px เหนือ baseline แต่กรอบ `ui_warning` มีที่ 51 px —
  ต้องเพิ่มความสูงกรอบเตือน 1–2 หน่วยเมื่อ build เข้าแว่น; ข้อความรองบางส่วน (Starting the receiver, DVR notices) ยังไม่ได้แปล
- ยังไม่ได้ build เข้า `n3_analog_disp` และยังไม่ได้ทดสอบบนแว่น (ต้องใช้ toolchain ARM ของต้นฉบับ + การติดตั้งด้วยโปรแกรมต้นฉบับ
  + อนุญาตจาก Owner) — ขั้น M5
- ห้ามใช้ binary ของ GG3 กับ N3: ต้นแบบนี้เป็น header C ที่ต้องคอมไพล์ร่วมกับซอร์ส N3 ของต้นฉบับ

## F-6 Backup integrity, หนึ่งงานต่อครั้ง, เตือนถอดสาย/ออกจากหน้า — ทำได้ (CONFIRMED ใน unit test / MOCK ONLY ใน UI)
มีโค้ดแล้ว (`integrity.js`, `oplock.js`, `app.js`) แต่ยังไม่มีงานจริงให้ใช้ เพราะ F-3

## F-7 ไม่มีข้อมูลส่วนตัวขึ้นเซิร์ฟเวอร์ — ทำได้ (CONFIRMED)
CSP `connect-src 'self'` และไม่มี endpoint ฝั่ง Worker; รายงานปัญหาสร้างบนเครื่อง ไม่มี serial (ใช้ hash 12 หลัก)
หมายเหตุ: โดเมน `tangzlol-fpv.com` เปิด Cloudflare Web Analytics อยู่ (ประสบการณ์จากเว็บ GG3) Cloudflare อาจแทรกสคริปต์
ซึ่ง CSP `script-src 'self'` ของเว็บนี้จะบล็อก — หน้า "เกี่ยวกับ" บอกไว้แล้วว่า Cloudflare อาจเก็บสถิติทั่วไปของโดเมน
