# OpenN3 Mod Tangzlol_FPV

เว็บภาษาไทย (สลับเป็นภาษาอังกฤษได้) สำหรับผู้ใช้ **DJI Goggles N3** ที่ใช้ระบบรับภาพ Analog FPV 5.8GHz ของ
[OpenN3Display](https://github.com/nitinbngowda/OpenN3Display) และต้นแบบเมนูภาษาไทยบนแว่น (ทดสอบบน PC เท่านั้น)

- เว็บ: https://tangzlol-fpv.com/OpenN3TangzlolFPV/ · ฉบับอังกฤษ: https://tangzlol-fpv.com/OpenN3TangzlolFPV/en/
- รุ่น: **0.1.0-dev** (Beta) — สถานะเต็มอยู่ใน [docs/PROJECT_STATUS.md](docs/PROJECT_STATUS.md)

## เครดิต

Based on [OpenN3Display](https://github.com/nitinbngowda/OpenN3Display) by nitinbngowda
Thai localization and web interface by [Tangzlol_FPV](https://tangzlol-fpv.com)
Web application design and localization references: [Tangzlol-FPV-Mod-analog](https://github.com/hyiplistchecker-gif/Tangzlol-FPV-Mod-analog) · [tinkerglass](https://github.com/tinkerglass-org/tinkerglass)

> โครงการนี้พัฒนาต่อยอดจาก OpenN3Display โดย Tangzlol_FPV เพื่อเพิ่มภาษาไทยและปรับปรุงประสบการณ์ใช้งานผ่านเว็บไซต์ ไม่มีส่วนเกี่ยวข้องและไม่ได้รับการรับรองจาก DJI หรือทีมผู้พัฒนาโครงการต้นฉบับ

ระบบรับภาพ Analog บนแว่นเป็นงานของ OpenN3Display และโครงการที่ต้นฉบับอ้างถึง ได้แก่ OpenDJI, AnalG3N, djAI,
OpenGoggles, analog-n3 (Tamer Vassib), E420Z, TinkerGlass และ toolya — ไม่ใช่งานของ Tangzlol_FPV
รายละเอียดสัญญาอนุญาต: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) · [docs/LICENSE_AUDIT.md](docs/LICENSE_AUDIT.md)

## สิ่งที่เว็บทำได้ในรุ่นนี้ (ตามจริง)

| ทำได้ | ยังทำไม่ได้ (เหตุผลใน [docs/FEASIBILITY.md](docs/FEASIBILITY.md)) |
|---|---|
| ขอสิทธิ์ WebUSB และแสดงชื่ออุปกรณ์ที่ระบบปฏิบัติการรายงาน (อ่านอย่างเดียว ไม่เปิด ไม่ส่งคำสั่ง) | อ่าน Firmware, แบตเตอรี่, สถานะ Mod จากแว่น |
| บอกว่าตรวจอะไรไม่ได้ด้วยข้อความ "ไม่สามารถตรวจสอบได้" แทนการเดา | ติดตั้ง / อัปเดต / ซ่อมแซม / ถอนการติดตั้ง / สำรองข้อมูล จากเบราว์เซอร์ |
| คู่มือภาษาไทย, ตารางคำแปลเมนูแว่น, ตัวอย่างเมนูไทยวาดด้วย pixel atlas เดียวกับที่จะใช้บนแว่น | ภาษาไทยบนแว่นจริง (ต้นแบบผ่านบน PC แล้ว ยังไม่ได้ build เข้า `n3_analog_disp`) |
| สร้างรายงานปัญหา (log ภาษาอังกฤษ ไม่มี serial) บันทึกลงเครื่องผู้ใช้ | |

เว็บนี้เป็นตัวช่วยแนะนำการติดตั้ง ไม่ใช่เว็บติดตั้ง: หน้าแอปแสดงเฉพาะปุ่มที่ทำงานได้จริง (ตรวจสอบการเชื่อมต่อ, ดาวน์โหลดรายงานปัญหา) ไม่มีปุ่มติดตั้ง/อัปเดต/ซ่อม/ถอน/สำรอง และไม่มีปุ่มที่แสดงผลสำเร็จปลอม การติดตั้งจริงให้ใช้โปรแกรม OpenN3Display ของต้นฉบับ

## โครงสร้าง

```
web/src/        หน้าเว็บ (HTML partials, CSS, ES modules ไม่มี dependency), i18n/th.json + en.json
goggles/thai/   ต้นแบบภาษาไทยบนแว่น: n3_thai.h (C), gen_atlas.py, vectors.tsv, menu_th.tsv, test_n3_thai.c
goggles/upstream/  n3_ui_font.h + LICENSE-Roboto.txt จาก OpenN3Display v0.4.2 (ไม่แก้)
tools/          build.mjs (สร้างเว็บ), serve.mjs (Local Preview)
tests/          node --test (ชุดทดสอบเว็บ + เทียบผล C กับ JS)
docs/           เอกสารโครงการ
```

## คำสั่ง

ต้องมี Node 20 ขึ้นไป (ไม่มี npm dependency)

```powershell
node --test "tests/*.test.mjs"
```

```powershell
node tools/build.mjs --dev; node tools/serve.mjs
```

Local Preview: http://localhost:4173/OpenN3TangzlolFPV/ (ฉบับ dev มีแว่นจำลองผ่าน `?mock=n3-ready` ฯลฯ — ไม่มีใน production)

```powershell
node tools/build.mjs
```

production build ต้องรันจาก commit ที่สะอาด (ใส่ source tar.gz ของ commit นั้นไว้ในเว็บตาม GPL) — ดู [docs/DEPLOY.md](docs/DEPLOY.md)

ต้นแบบภาษาไทยบนแว่น (ต้องมี C compiler; atlas ต้องมี Python + Pillow):

```powershell
cc -O2 -std=c11 -I goggles/upstream -I goggles/thai goggles/thai/test_n3_thai.c -o out/test_n3_thai.exe
```

## สัญญาอนุญาต

GPL-3.0-or-later ([LICENSE](LICENSE)) เหมือนต้นฉบับ ยกเว้นไฟล์ที่ระบุใน [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
(Roboto: Apache-2.0, Noto Sans Thai: SIL OFL 1.1, โลโก้ Tangzlol_FPV: สงวนสิทธิ์)
