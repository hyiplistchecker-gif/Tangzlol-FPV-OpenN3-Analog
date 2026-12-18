# Test plan

หมวดผล: **PASS** · **FAIL** · **BLOCKED** · **NOT TESTED** · **MOCK ONLY** (ผ่านกับแว่นจำลอง) · **HARDWARE VERIFIED** (แว่นจริงเท่านั้น)
ผลกับแว่นจำลองไม่นับเป็น HARDWARE VERIFIED

## 1. Unit / offline (`node --test "tests/*.test.mjs"`, Node 20+)
| ไฟล์ | ครอบคลุม |
|---|---|
| `thai-shape.test.mjs` | vectors.tsv ทั้งหมด, การตัดที่ไม่แยกสระ |
| `goggles.test.mjs` | atlas, ความกว้าง/ตัด, layout ทุก scene ภาษาไทยไม่ล้น/ไม่ซ้อน/ไม่ถูกตัด, ขีดจำกัด byte ของ `ui_item`/`ui_row` |
| `cross-c.test.mjs` | compile `test_n3_thai.c` แล้วเทียบ hash ภาพของ C กับ JS ทุกข้อความ (ไม่มี `cc` = NOT RUN) |
| `logic.test.mjs` | identify, preflight, dashboard ทุกสถานะ, oplock, integrity, report scrub, usb อ่านอย่างเดียว, ไม่มี fetch ออกนอก |
| `i18n.test.mjs` | key th/en ตรงกัน, เครดิต + disclaimer ตรงตัวอักษร, คำต้องห้าม (ครับ/ค่ะ) |
| `build.test.mjs` | หน้า 2 ภาษา, เครดิตทุกหน้า, header, SW scope, ไม่มี mock ใน production |

## 2. Browser (Local Preview `http://localhost:4173/OpenN3TangzlolFPV/`)
- หน้าแรก/แอป/คู่มือ/เมนูแว่น/เกี่ยวกับ ทั้งไทยและอังกฤษ: แสดงผล, สลับภาษาไปหน้าเดียวกัน, ไม่มี error ใน console
- แอป ไม่มีแว่น: ปุ่มเขียนทั้งหมดกดไม่ได้พร้อมเหตุผล
- แอป `?mock=<scenario>` (dev): สถานะตรงกับ scenario (MOCK ONLY)
- มือถือ (375 px) และ dark mode

## 3. Production (หลัง deploy) — ตาม DEPLOY.md ข้อ 4

## 4. Hardware — HARDWARE_UAT.md (ต้องได้รับอนุญาตจาก Owner)
