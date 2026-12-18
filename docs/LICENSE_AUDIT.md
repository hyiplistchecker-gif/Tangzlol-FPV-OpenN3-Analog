# License audit (2026-12-18)

ผลสรุป: repo นี้เป็น **GPL-3.0-or-later** ได้ และ deploy เว็บได้ โดยต้องเปิด source ของ commit ที่ deploy
(build ใส่ tar.gz ไว้ในเว็บให้อัตโนมัติ) — ไม่ใช่คำปรึกษาทางกฎหมาย

| รายการ | สัญญาอนุญาต | ใช้อย่างไร | เงื่อนไขที่ทำแล้ว | ความเสี่ยง / ค้าง |
|---|---|---|---|---|
| OpenN3Display v0.4.2 | GPL-3.0-or-later | อ้างค่าคงที่หน้าจอและข้อความเมนู, `LICENSE` | repo ใช้ GPL-3.0-or-later เหมือนกัน, เครดิตทุกหน้า, ระบุ baseline | — |
| `n3_ui_font.h` (Roboto Medium) | Apache-2.0 | คัดลอกไม่แก้; Latin ใน atlas JSON | `LICENSE-Roboto.txt` อยู่ข้างไฟล์, ระบุใน notices | — |
| Noto Sans Thai Regular/Bold | SIL OFL 1.1 | ไฟล์ TTF ใน repo; glyph ฝังใน atlas | `OFL-NotoSansThai.txt`, header ของไฟล์ที่ generate ระบุ OFL | OFL ห้ามขายฟอนต์เดี่ยว ๆ — ไม่ได้ขาย |
| Tangzlol-FPV-Mod-analog / tinkerglass | AGPL-3.0-or-later | อ่านเป็นแบบอ้างอิงเท่านั้น ไม่คัดลอกโค้ด | ให้เครดิต | กฎการจัดรูปไทยเป็นแนวคิดเดียวกันที่เขียนใหม่ (ผู้เขียนเดียวกัน) |
| โลโก้ Tangzlol_FPV | สงวนสิทธิ์ (Owner) | ภาพบนเว็บ | แยกไว้ใน notices ว่าไม่อยู่ใต้ GPL | — |
| OpenDJI, AnalG3N, djAI, OpenGoggles, analog-n3, E420Z, TinkerGlass, toolya | ตามแต่ละโครงการ (ดู notices ของต้นฉบับ) | ไม่ได้ใช้โค้ดหรือ binary ใด ๆ | เครดิตในหน้า About | — |

## ประเด็นที่ Owner ต้องตัดสินใจ
1. ~~Push repo สาธารณะ~~ — Owner อนุมัติ 2026-12-18: https://github.com/hyiplistchecker-gif/Tangzlol-FPV-OpenN3-Analog (source ยังอยู่คู่กับเว็บด้วย)
2. **ข้อยกเว้น GPL ข้อ 7 สำหรับ `n3_thai.h`** (ก่อน M5): ต้นฉบับให้สิทธิ์เพิ่มเติมให้ link กับไลบรารีปิดของ DJI
   (`dji_glasses`, `libduml_hal.so`, `libew_gls.so`) ในไฟล์ของตัวเอง ถ้าจะ compile `n3_thai.h` เข้า `n3_analog_disp`
   ไฟล์ของเราควรมีข้อความสิทธิ์เพิ่มเติมเดียวกัน ไม่เช่นนั้นการแจก binary ที่รวมกันอาจขัด GPL — ต้องให้ Owner (ผู้ถือลิขสิทธิ์) ตัดสิน
   (2026-12-19: build ได้แล้วแต่ยังไม่แจก ไฟล์ที่เข้า binary คือ `n3_thai.h`, `goggles/m5/n3_ui_thai.h`, `n3_menu_th.h`, `n3_ui_font_th.h` (OFL) — ดู `docs/M5_PLAN.md` D1/D2)
3. ส่งงานภาษาไทยกลับต้นฉบับ (PR ไป OpenN3Display) หรือไม่
