# Changelog

## 0.1.0-dev (M5 ขั้น A+B: เมนูไทยในตัววาดเมนูของต้นฉบับ) — 2026-12-19
- ตาม Owner "เริ่มวางแผน M5 เลย ทำเลย": แผนและสถานะใน `docs/M5_PLAN.md`
- `goggles/m5/n3_ui_draw.thai.patch`: patch `n3_ui_draw.h` ของ OpenN3Display v0.4.2 (ทุกจุดอยู่ใน `#ifdef N3_UI_THAI`) ให้วัด/ตัด/วาดข้อความผ่าน `goggles/m5/n3_ui_thai.h`
  (แปลด้วยตาราง `n3_menu_th.h` ที่สร้างจาก `menu_th.tsv` ด้วย `tools/gen-menu-th.mjs`, จับ `%s`/`%u` ได้, จัดรูปด้วย `n3_thai.h`)
- `tools/build-goggles-m5.mjs` (npm `goggles:m5`): คัด `device/` ของต้นฉบับที่ `38f6c0dc` → patch → เทสต์บน PC → build `n3_analog_disp` aarch64 (Android NDK) ที่ `out/m5/arm64`;
  **ไม่ได้รันบนแว่น (NOT RUN) และห้ามแจก** จนกว่า Owner จะตัดสินใจเรื่องสิทธิ์ GPL ข้อ 7, ฟอนต์ OFL และช่องทางส่งให้ผู้ใช้
- เทสต์ `tests/goggles-m5.test.mjs` + `goggles/m5/test_n3_ui_thai.c`: เทสต์ของต้นฉบับยังผ่าน (draw 888 / menu 245 / hud 51); เทสต์ไทย 9,825 ข้อ ทุกหน้า HUD การ์ด แจ้งเตือน banner,
  หมึกทุกตัวอยู่ในพื้นที่ที่แว่น blend, ตำแหน่งหมึกตรงกับ `n3_th_draw`
- พบและแก้: วรรณยุกต์บนสระบน (เริ่ม, เพื่อ) หลุดขอบแถบเตือน 2 px → แถบเตือนใช้ตัวเล็กเมื่อหมึกไม่พอดี (เว็บพรีวิวใช้กฎเดียวกัน, ไม่กระทบข้อความอังกฤษ)
- `menu_th.tsv`: แก้คำที่ไม่ตรงกับต้นฉบับ (review MINOR #12) — ลบ 4 ข้อความที่ต้นฉบับไม่มี เพิ่มข้อความแจ้งเตือน/banner จริง 13 ข้อความ (รวม 75)
- Antigravity r15 = CONDITIONAL PASS (0 BLOCKER/MAJOR, 4 MINOR) แก้แล้ว: `n3_ui_tr` เติมเฉพาะ placeholder ที่จับได้จริง และ `gen-menu-th` ตรวจ `%s`/`%u`/ความยาว;
  buffer แปลทุกตัวเท่ากับ `ui_item.s` (96, มี `_Static_assert`); เทสต์ไทยเพิ่มเป็น 12,362 ข้อ (ระดับเทาและคู่สีตรงทุกพิกเซล, ทุกแถว, "Trying %s, %u MHz", banner 3 ชั้น, `draw_sharp`/`draw_rows_alone` ของต้นฉบับ);
  notices ระบุ `goggles/m5/`; คำว่า "ปิดเปิดแว่นใหม่เพื่อบันทึก" (NOTE)

## 0.1.0-dev (ต้นแบบเมนูไทย: mod + render บน PC) — 2026-12-18
- ตาม Owner: พัฒนาต้นแบบเมนูไทยต่อ โดยทำเป็น **PC build ของไฟล์ mod ของเราเอง** ที่ render ทุกหน้าจอออกมาเป็นภาพได้โดยไม่ต้องต่อแว่น เว็บเป็นตัวอ้างอิง เครดิตต้นฉบับ
- `goggles/thai/n3_menu_pc.c`: offline renderer วาดหน้าจอเต็ม (กล่อง + ข้อความไทย/อังกฤษ + HUD) จาก `n3_thai.h` + `n3_ui_font_th.h` ออกเป็น PPM
- `tools/dump-screens.mjs`: dump layout ทุกหน้าจอจาก `web/src/js/goggles-screens.js` (แหล่งเดียวของตำแหน่ง) → `out/goggles/screens.dump`
- `tools/png.mjs`: ตัวเขียน PNG (RGB, ใช้ zlib ของ Node ไม่มี dependency); `tools/build-goggles-pc.mjs`: รวบ 4 ขั้น (dump → compile → render → PNG), npm `goggles:pc`
- หน้า `/goggles/` เพิ่มส่วน "ไฟล์ mod และการ render บน PC" ลิงก์ไฟล์ mod + วิธี build + เครดิต (goggles.pc_*); docs `THAI_MENU_PC.md`; ภาพตัวอย่าง `docs/evidence/goggles_pc/`
- เทสต์ `tests/goggles-pc.test.mjs`: PNG writer, render ครบ 14 หน้าจอ 1920×1080, dump มีคำไทยจาก menu_th.tsv (ถ้าไม่มี C compiler = NOT RUN); พิกเซลข้อความ C↔JS ยังตรวจใน cross-c
- Antigravity review (goggles_pc_review) = **PASS** ไม่มี BLOCKER/MAJOR; เก็บ MINOR ที่คุ้มค่า: กันอินพุต dump/PNG ผิดรูป (n3_menu_pc.c คืน exit code, ตรวจ size/hex/ชื่อฉาก), เครดิต license ครบ (Noto Sans Thai SIL OFL 1.1, Roboto Medium Apache-2.0), แก้คำ "ทุกหน้าจอ"→"ทั้ง 7 หน้าจอตัวอย่าง", nosignal ตั้ง bars=0 (ไม่โชว์ขีดสัญญาณปลอม)
- ไม่แตะแว่น ไม่รูท ไม่เขียน firmware; ยังเป็นต้นแบบบน PC ยังไม่ได้ทดสอบกับแว่นจริง

## 0.1.0-dev (ขั้นตอนติดตั้งทีละขั้น + Zadig) — 2026-12-18
- ตาม Owner (ผู้ทดสอบบอกว่ายังงง: ไม่เห็นขั้น Zadig และที่ดาวน์โหลด, ไม่ชัดว่าต้องเลือก Interface 4): **หน้าแอปเปลี่ยนเป็น "ติดตั้ง Analog บน DJI Goggles N3 ทีละขั้น"**
  8 ขั้นเป็นการ์ดแยก มีสารบัญกดไปแต่ละขั้น และช่อง "ทำขั้นนี้แล้ว" (ไม่บันทึกอะไร): เตรียมของ → ดาวน์โหลด → เตรียมแว่น → เปิดโปรแกรม → Driver (Zadig) → Connect → ติดตั้ง Analog → ใช้งาน
- ขั้นดาวน์โหลด: ปุ่มลิงก์ตรงไปไฟล์ `OpenN3Display-Portable-Windows-x64.zip` v0.4.2 บน GitHub ต้นฉบับ (ในไฟล์มี Zadig 2.9 แล้ว) + ลิงก์ Releases และ Zadig 2.9 ของ libwdi
- ขั้น Zadig ยึดตามโปรแกรมต้นฉบับ v0.4.2 (`flow.py` zadig_view, `device.py`): Options > List All Devices → **BULK Interface (Interface 4)** → ตรวจ USB ID `2CA3 0020 04` → WinUSB → Install/Replace Driver;
  ห้ามแตะ Interface 0 (RNDIS) / Interface 8 (ADB); มี**ภาพจำลองหน้าต่าง Zadig วาดด้วย HTML/CSS** (ไม่ใช่ภาพหน้าจอจริง ระบุไว้ใต้ภาพ) ตัวเลขในภาพตรงกับข้อในขั้น
- ส่วนตรวจการเชื่อมต่อ WebUSB ย้ายลงไปใต้ขั้นตอน และบอกว่าไม่บังคับ; เมนู "เว็บแอป" → "ขั้นตอนติดตั้ง"; ปุ่มหน้าแรก "เริ่มติดตั้งทีละขั้น"; หน้าคู่มือข้อ 4 มีขั้น Zadig และลิงก์ไปหน้าขั้นตอน
- i18n: ลบ `install.title/lead/step1-3/warn` เพิ่ม `inst.*`; ชื่อหน้า app ใช้ `inst.title`
- แก้ตาม Antigravity r12 (CONDITIONAL, 1 MAJOR): ภาพจำลอง Zadig — เมนู List All Devices ห้อยใต้ Options (เดิมไปอยู่ใต้ Device), เลข 3 ไม่โดนตัดและไม่ทับลูกศร ▾, สีกล่องจาง #595959;
  MINOR: ปุ่ม Repair now (เดิม Repair), ขั้น 7 รีสตาร์ตโดยเสียบสายค้างไว้, ขั้น 8 "Loading menu" ราว 24 วินาที / กด Back ค้าง 1.2 วินาที / ยืนยัน Uninstall everything,
  ช่อง "ทำขั้นนี้แล้ว" ผูกกับหัวขั้นด้วย aria-describedby, `why.no_backend` บอก "ด้านบน" และไม่อ้างว่าเว็บอ่านข้อมูลนี้, แถว Backup ไม่แสดงเมื่อไม่ได้อ่านจริง,
  `msg.multiple` บอกให้ถอดให้เหลือเครื่องเดียว; NOTE: การ์ด SD (ไม่บังคับ), กรณีโปรแกรมขึ้น Turn off OTG Wired Connection, Couldn't read the goggles → Try again
- Antigravity r13: **PASS** บน `951ea20` (0 BLOCKER/MAJOR); แก้ MINOR `facts.backup?.ok` (Local Preview `?mock=goggles-3` ล่ม ไม่กระทบ production) และ NOTE: "Loading menu" ขึ้นหลังเริ่ม Analog ทุกครั้งถ้ากด OK เร็วเกินไป (ไม่ใช่แค่ครั้งแรก)
- เทสต์: ลิงก์ดาวน์โหลดตรง, ครบ 8 ขั้นพร้อมลิงก์สารบัญ, ขั้น Zadig ต้องมี List All Devices / BULK Interface (Interface 4) / 2CA3 0020 04 / WinUSB / Install Driver / Interface 0 / Interface 8

## 0.1.0-dev (เว็บช่วยแนะนำการติดตั้ง ไม่ใช่เว็บติดตั้ง) — 2026-12-18
- ตาม Owner: เน้นว่าเว็บนี้เป็น**ตัวช่วยแนะนำการติดตั้ง ไม่ใช่เว็บติดตั้ง** จนกว่า Mod ของเราจะเสร็จ — กล่องข้อความ `site.guide_only` ใต้หัวเรื่องหน้าแรกและบนสุดของหน้าแอป
- หัวเรื่องหน้าแรก `home.title` = "คู่มือติดตั้ง Analog FPV บน DJI Goggles N3 ภาษาไทย" (เดิม "…เป็นภาษาไทย" อ่านแล้วเหมือนแว่นเป็นไทย); `home.lead`, `site.description`,
  `install.title` ("คู่มือติดตั้ง / อัปเดต"), `dash.to_install` ใช้คำว่าแนะนำ/คู่มือ
- แก้ตาม Antigravity r10 (CONDITIONAL, 2 MAJOR): **เอาปุ่ม ติดตั้ง/อัปเดต/ซ่อมแซม/ถอนการติดตั้ง/สำรองข้อมูล ออกจากหน้าแอป** (เดิมเป็นปุ่มปิดพร้อมเหตุผล "ใช้ได้เมื่อ…" ซึ่งอ่านแล้วเหมือนจะกดได้ในบางกรณี) —
  `SHOWN_ACTIONS` แสดงเฉพาะปุ่มที่มี backend จริง ตอนนี้เหลือ "ตรวจสอบการเชื่อมต่อ" และ "ดาวน์โหลดรายงานปัญหา"; หน้าแรก "สิ่งที่รุ่นนี้ยังทำไม่ได้" → "สิ่งที่เว็บนี้ไม่ทำ"
- r10 MINOR/NOTE: เมนู "ภาษาไทยบนแว่น (ต้นแบบ)", หัวการ์ด "สถานะแว่น" (เดิม "จัดการ Analog"), หน้าเกี่ยวกับ + ประวัติรุ่น, หน้าคู่มือมีกล่อง guide-only และบอกว่าเมนูบนแว่นเป็นอังกฤษ,
  หัวเรื่อง/คำโปรยภาษาอังกฤษ "in Thai and English", Firmware "เว็บนี้ไม่อ่าน" (เดิม "ยังอ่านไม่ได้"), ป้ายจอจำลอง "ภาษาบนจอจำลอง"
- เทสต์: หน้าแรก หน้าแอป และหน้าคู่มือทั้งสองภาษาต้องมีข้อความนี้
- เทสต์: ไม่มี backend = ไม่มีปุ่มเขียนแว่น (`SHOWN_ACTIONS` = check, report); ทุกหน้ามีเมนู "(ต้นแบบ)"

## 0.1.0-dev (บอกภาษาเมนูบนแว่น) — 2026-12-18
- ส่วนติดตั้งบนหน้าแอปบอกชัดว่าเมนู Analog ที่โปรแกรมต้นฉบับติดตั้งลงแว่นเป็น**ภาษาอังกฤษ** ภาษาไทยบนแว่นยังเป็นต้นแบบบนคอมพิวเตอร์
  (ผู้ทดสอบที่เข้าหน้าแอปตรงจะไม่คาดว่าจะได้เมนูไทย) — key `install.lang` th/en ในกล่องสีกลาง (`.note`) + เทสต์เฉพาะส่วนติดตั้ง (Antigravity r8)

## 0.1.0-dev (install hand-off, ตัดขั้นตรวจไฟล์) — 2026-12-18
- **ตัดขั้น "ตรวจ SHA-256 ของไฟล์ ZIP"** ออกจากส่วนติดตั้งตามคำสั่ง Owner: การให้ผู้ใช้ไปคัดลอก hash จากหน้า Releases มาวางเองยุ่งยากเกินประโยชน์
  (ตอนลองจริง ไฟล์ของ Owner ตรงกับค่าทางการ v0.4.2 `964ef752…` แต่ช่องเทียบมีค่าทดสอบค้างอยู่ จึงขึ้น "ไม่ตรง")
  ลบ `handoff.js`, CSS ของตัวตรวจ, key `install.step2` / `install.verify.*` และเทสต์ `parseHash`; ขั้นตอนเหลือ 3 ข้อ (key เปลี่ยนเป็น step1–3)
- แก้ตาม Antigravity r6 (PASS, 1 MINOR): ปุ่ม **Use with this PC only** ข้ามทั้งเมนู Settings &gt; Analog บนแว่นและ Persistent Root (เปิด Analog ได้จากโปรแกรมเท่านั้น)
- เทสต์หน้าแอป: ต้องไม่มีช่องเลือกไฟล์/ตัวตรวจ และ `handoff.js` ต้องไม่ถูก ship

## 0.1.0-dev (install hand-off, review 3) — 2026-12-18
- แก้ตาม Antigravity r5 (PASS, 3 MINOR): ข้อ 4 เดิมบอกผิดว่า Uninstall อยู่หน้าเดียวกัน — ตามโค้ดต้นฉบับอยู่หน้า **Device**; ใช้ชื่อปุ่มจริง
  **Install Analog**, บอกว่า Persistent Root เปิด ADB ค้างไว้แม้รีสตาร์ต และปุ่ม **Use with this PC only** ข้ามขั้นนี้, เลือกเฉพาะ Interface 4 / MI_04 ใน Zadig;
  คำเตือนเพิ่ม "อย่าถอดสาย USB หรือปิดแว่นระหว่างติดตั้ง"; คู่มือข้อ 4 ตรงกับหน้าแอป (กด "ตัดการเชื่อมต่อ", ตั้ง OTG Wired Connection เป็น OFF,
  ห้ามถอดสายระหว่างติดตั้ง) และเลิกอ้างว่าเว็บ "แย่งการเชื่อมต่อ"
- `parseHash`: digest สองชุดที่คั่นด้วยเครื่องหมาย (`<hex> - <hex>`) = invalid (r5 NOTE)
- เทสต์: กรณีข้างบน + สแกน JS ทุกไฟล์ที่ build ออกมาว่าไม่มี `run_in_dji_services` / `rce_cmd` / `upgrade_test` / `vendor_push`

## 0.1.0-dev (install hand-off, review 2) — 2026-12-18
- ทบทวนข้อความส่วนติดตั้งเทียบกับ SETUP.md ของต้นฉบับ: แก้ข้อ 3 ที่คลาดเคลื่อน ("ปิดโปรแกรมที่ใช้ adb") เป็น ปิด OTG Wired Connection +
  กด "ตัดการเชื่อมต่อ" ในหน้านี้ + สาย USB-C ที่ส่งข้อมูลได้; ข้อ 4 บอกตามจริงว่าโปรแกรมสำรองไฟล์ vendor, ต้องแบต 40%+ และติด Persistent Root
  จนกว่าจะถอน; คำเตือนเพิ่ม "อย่าอัปเดต Firmware เป็น 01.00.1000+"; ตัดคำว่า "เท่านั้น" ที่อ้างเกินใน lead; note บอกว่า GitHub แสดงค่าเป็น `sha256:…`
- `parseHash` (Antigravity r4 MINOR/NOTE): ปฏิเสธการวางหลายบรรทัด/ส่วนท้ายที่เป็น hex ล้วน (ไม่หยิบ digest แรกเอง), ตัวคั่นล้วน = invalid,
  พิมพ์ label ค้าง = รอ; ไม่ hash ไฟล์ที่ถูกแทนที่แล้ว; คำเตือนรูปแบบผิดไม่หายเมื่อยกเลิกเลือกไฟล์/อ่านไฟล์ไม่ได้
- เทสต์: digest จริงของ v0.4.2 ในรูปแบบ GitHub, หลายบรรทัด, ตัวคั่นล้วน, label ค้าง; เทสต์หน้าแอปเช็คเฉพาะ token โค้ดอุปกรณ์ และเช็คว่าแจ้ง
  Persistent Root + ข้อจำกัด Firmware

## 0.1.0-dev (install hand-off) — 2026-12-18
- หน้าแอปเพิ่มส่วน "ติดตั้ง / อัปเดต ด้วยโปรแกรม OpenN3Display" (`#install-howto`) — ขั้นตอนส่งต่อการติดตั้งให้โปรแกรม Windows ของต้นฉบับ
  (ซึ่งมีช่องทาง root ที่โครงการนี้ไม่สร้าง) ตามคำสั่ง Owner 2026-12-18: เว็บไม่เขียนข้อมูลลงแว่นเอง
- ตัวตรวจ SHA-256 ของไฟล์ ZIP ที่ดาวน์โหลด (`handoff.js`): คำนวณในเบราว์เซอร์ล้วน ไม่ส่งไฟล์ออก ไม่แตะอุปกรณ์ เทียบกับค่าที่วางจากหน้า Releases ของต้นฉบับ
- ปุ่มติดตั้งในแดชบอร์ดยังกดไม่ได้ (เว็บไม่ root) แต่ `why.no_backend` ชี้ไปที่ขั้นตอนด้านล่าง; ลบ note เก่า `dash.upstream*` แทนด้วยปุ่มลิงก์ไปส่วนนี้
- เทสต์ใหม่: หน้าแอปทั้งสองภาษามีส่วน hand-off + ตัวตรวจ, ไม่มี path เขียนลงอุปกรณ์, `handoff.js` ไม่มี fetch/navigator.usb

## 0.1.0-dev — 2026-12-18
- เว็บไทย/อังกฤษ: หน้าแรก "เชื่อมต่อแว่นของคุณ", แอป (สถานะ + ปุ่ม + รายงานปัญหา), คู่มือ, เมนูแว่น, เกี่ยวกับ
- WebUSB อ่านชื่ออุปกรณ์อย่างเดียว; Firmware/แบต/สถานะ Mod แสดง "ไม่สามารถตรวจสอบได้"
- ปุ่มติดตั้ง/อัปเดต/ซ่อม/ถอน/สำรอง กดไม่ได้พร้อมเหตุผล (ไม่มีระบบรองรับในเว็บ — FEASIBILITY F-3)
- ต้นแบบภาษาไทยบนแว่น: `n3_thai.h`, atlas จาก Noto Sans Thai, 66 ข้อความเมนู, test C เทียบ JS
- อ้างอิง OpenN3Display v0.4.2 (`38f6c0dc`)
- แก้ตาม Antigravity รอบ 1 (PASS, MINOR 12): ลิงก์เว็บแอปในคู่มืออังกฤษ, คำอธิบายเว็บไม่อ้างเกินจริง, ข้อความถอดสายไม่ถูกทับ,
  ตรวจว่าแว่นยังเสียบอยู่, `n3_utf8` ปฏิเสธ UTF-8 ผิดรูป, `n3_th_fit` ไม่ตัดกลางตัวอักษร, ข้อความไทยพอดี buffer 32 byte,
  `build-info.json` ไม่ถูก upload, ลิขสิทธิ์ฟอนต์ใน atlas, disclaimer ไทยใน THIRD_PARTY_NOTICES
