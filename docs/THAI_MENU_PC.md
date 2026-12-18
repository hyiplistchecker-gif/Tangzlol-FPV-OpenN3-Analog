# ภาษาไทยบนแว่น — mod + render บน PC (prototype)

ต้นแบบเมนู Analog ภาษาไทยของ DJI Goggles N3 เป็น **ไฟล์ mod ของเราเอง** ที่คอมไพล์และ render ออกมาเป็นภาพได้บน PC
โดย**ไม่ต้องต่อแว่น** เว็บ (`/goggles/`) เป็นตัวอ้างอิงหน้าตาและลำดับเมนู ส่วน PC build พิสูจน์ว่าไฟล์ mod วาดหน้าจอจริงได้ด้วยตัวเอง
ยังเป็นต้นแบบบน PC **ยังไม่ได้ติดตั้งหรือทดสอบกับแว่นจริง** ค่าเวลาใด ๆ คือเวลาบนเครื่องที่รัน ไม่ใช่ของแว่น

## ไฟล์ mod ของเรา (GPL-3.0-or-later)
| ไฟล์ | หน้าที่ |
|---|---|
| `goggles/thai/n3_thai.h` | จัดรูปสระ/วรรณยุกต์ไทย (positional forms), ถอด UTF-8, และตัดคำโดยไม่แยกสระ/วรรณยุกต์ออกจากพยัญชนะ — ไม่ใช้ shaping engine และไม่ alloc |
| `goggles/thai/n3_ui_font_th.h` | ฟอนต์ไทย (Noto Sans Thai) + Latin (Roboto) เป็นพิกเซล สร้างโดย `gen_atlas.py` |
| `goggles/thai/menu_th.tsv` | คำแปลเมนู/HUD 66 ข้อความ (อังกฤษ → ไทย → ตำแหน่ง) |
| `goggles/thai/n3_menu_pc.c` | PC renderer: วาดหน้าจอเต็ม (กล่อง + ข้อความ) จากไฟล์ด้านบน ออกเป็น PPM |
| `goggles/thai/test_n3_thai.c` | เทสต์ shaping/ตัดคำ + เทียบพิกเซลข้อความกับฝั่ง JavaScript |

เว็บใช้ไฟล์ชุดเดียวกัน: `web/src/js/thai-shape.js` (กฎเดียวกับ `n3_thai.h`), `goggles-font.js` (atlas เดียวกัน),
`goggles-screens.js` (layout ทุกหน้าจอ) — C กับ JavaScript วาดข้อความพิกเซลตรงกัน (ตรวจใน `tests/cross-c.test.mjs` ด้วย `vectors.tsv`)

## build บน PC (ขั้นตอน "install on PC")
ต้องมี C compiler (`cc`, `gcc` หรือ `clang`) และ Node อยู่บน PATH
```
node tools/build-goggles-pc.mjs
```
ทำ 4 ขั้น:
1. `tools/dump-screens.mjs` อ่าน layout จาก `web/src/js/goggles-screens.js` (แหล่งเดียวของตำแหน่ง) เขียน `out/goggles/screens.dump` (พิกัดเป็นพิกเซลจอ 1920×1080)
2. คอมไพล์ `goggles/thai/n3_menu_pc.c` (มีแต่ไฟล์ mod ของเรา ไม่พึ่ง dependency)
3. รัน renderer → `out/goggles/<หน้าจอ>.<ภาษา>.ppm` ครบทุกหน้าจอ × (ไทย/อังกฤษ)
4. `tools/png.mjs` แปลง PPM → PNG (ใช้ zlib ของ Node ไม่มี dependency)

ได้ภาพที่ `out/goggles/`: `main`, `picture`, `advanced`, `loading`, `nosignal`, `search`, `leave` × `th`/`en`
เทสต์ pipeline นี้: `tests/goggles-pc.test.mjs` (ถ้าไม่มี C compiler = NOT RUN)

## สิ่งที่เป็นของเรา vs ของต้นฉบับ
- **ของเรา (mod):** ข้อความไทย การจัดรูปสระ/วรรณยุกต์ ฟอนต์ไทย และตัวตัดคำ
- **ของต้นฉบับ (เครดิต):** โครงเมนูและการวาดกล่อง/พื้นหลังใน `n3_menu_pc.c` และ `goggles-screens.js` ทำตามหน้าตาของ
  OpenN3Display v0.4.2 (`device/analog-sdr/n3_ui_draw.h`, GPL-3.0-or-later) เพื่อพรีวิว; glyph Latin คือ Roboto จาก
  `goggles/upstream/n3_ui_font.h` (Apache-2.0) การเขียน Analog ลงแว่นจริงยังเป็นงานของโปรแกรม Windows ต้นฉบับเท่านั้น

เครดิตและสัญญาอนุญาตเต็ม: `THIRD_PARTY_NOTICES.md`
