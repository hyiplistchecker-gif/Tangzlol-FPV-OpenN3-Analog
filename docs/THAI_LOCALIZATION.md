# Thai localization

## เว็บ
- ข้อความทั้งหมดอยู่ใน `web/src/i18n/th.json` (ค่าเริ่มต้น) และ `en.json` — key ต้องตรงกัน (test `i18n.test.mjs`)
- สำนวนตาม WEB_THAI_STYLE ของเว็บ GG3: ไม่ลงท้ายครับ/ค่ะ, ประโยคสั้น, บอกสิ่งที่ผู้ใช้ทำได้ต่อ
- ไม่แปล identifier, protocol, key, ชื่อไฟล์; log และรายงานปัญหาเป็นภาษาอังกฤษ
- คำ FPV คงเป็นอังกฤษ: Analog, DVR, OSD, HUD, VTX, NTSC, PAL, Raceband, MHz, FPS, O4, USB, Firmware
- ฟอนต์บนเว็บ: ฟอนต์ไทยของระบบ (ไม่โหลดฟอนต์จากภายนอก)

## อภิธานศัพท์ (ใช้ทั้งเว็บและแว่น)

| อังกฤษ | ไทย |
|---|---|
| Channel | ช่องสัญญาณ |
| Band | แบนด์ |
| Frequency | ความถี่ |
| Weak Signal / Weak signal | สัญญาณอ่อน |
| No Signal | ไม่พบสัญญาณ |
| Find my channel | ค้นหาช่องสัญญาณ |
| Picture | ตั้งค่าภาพ |
| Advanced | ตั้งค่าขั้นสูง |
| Leave Analog | ออกจาก Analog |
| Loading menu | กำลังโหลดเมนู |
| Dual (antenna) | ใช้สองเสา |
| Radio width | แบนด์วิดท์ |

รายการเต็ม 66 ข้อความของเมนูแว่น: `goggles/thai/menu_th.tsv` (คอลัมน์ english, thai, ตำแหน่ง)

## ภาษาไทยบนแว่น (ต้นแบบ)
- ฟอนต์: Noto Sans Thai Regular ขนาดเดียวกับ Latin ของต้นฉบับ (36/48/63 px) (Owner เลือก Regular 2026-12-18)
- การจัดรูปโดยไม่มี shaping engine: สระบน/วรรณยุกต์/สระล่างเป็นรูปตำแหน่งที่ build ไว้ใน atlas
  - วรรณยุกต์เหนือสระบนหรือก่อนสระอำ → HIGH
  - สระบน/วรรณยุกต์ข้างหางของ ป ฝ ฟ ฬ → LEFT (หรือ HIGHLEFT)
  - สระล่างใต้ ฎ ฏ → DROP; ญ ฐ ก่อนสระล่าง → ใช้รูปไม่มีเชิง (NOTAIL)
  - สระอำ แยกเป็น นิคหิต + สระอา
- ตัดข้อความ (`…`) ที่ขอบเขตตัวอักษรเท่านั้น ไม่แยกสระ/วรรณยุกต์ออกจากพยัญชนะ
- ความสูง: ต้องใช้ TH_UP {42,56,72} แทน `ui_up` {36,48,63} ของต้นฉบับ (ดู FEASIBILITY F-5)
- ความยาว: ทุกข้อความ ≤ 95 byte (`ui_item.s`), ค่าในแถว ≤ 57 byte (เหลือที่ให้ลูกศร `‹ ›` ใน buffer 64 byte)
- ภาพตัวอย่าง: หน้า "เมนูแว่น" บนเว็บ และ `docs/evidence/m1/` (ภาพจาก Local Preview)

## Owner ตัดสินแล้ว (2026-12-18)
- ใช้คำว่า **"Analog"** (ไม่ใช่ "อนาล็อก" แบบเว็บ/แว่น GG3)
- ฟอนต์บนแว่น **Noto Sans Thai Regular** (`NotoSansThai-Bold.ttf` เก็บไว้ใน repo แต่ไม่ได้ใช้)
