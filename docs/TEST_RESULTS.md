# Test results

รันบน Windows 10, Node v24.20, w64devkit gcc (เครื่องของ Owner) ที่ commit `0ee64fe` — ผลดิบ: `docs/evidence/m1/`

## Unit / offline — PASS
| ชุด | ผล |
|---|---|
| `node --test "tests/*.test.mjs"` | **52 PASS / 0 FAIL / 0 skipped** (`node-test.txt`) |
| C: `test_n3_thai.c` (vectors 25, จุดตัด 379, ข้อความ 66) | **PASS** `fails=0` (`c-test.txt`) |
| cross-C: hash ภาพของ C = JS ทุกข้อความ 3 ขนาด | PASS (อยู่ใน 52 รายการ) |
| เวลาวาดเมนูทั้งชุดบน PC | อังกฤษ ≈ 1.25 ms, ไทย ≈ 1.15 ms — **เวลาบน PC เท่านั้น ไม่ใช่บนแว่น** |

## Browser, Local Preview (dev build) — PASS / MOCK ONLY
| รายการ | ผล | หลักฐาน |
|---|---|---|
| หน้าแรก ไทย | PASS | `01-home-th.jpg` |
| แอป ไม่มีแว่น: "เชื่อมต่อแว่นของคุณ" 3 ขั้น, ปุ่ม, ช่วยเหลือ 7 หัวข้อ | PASS | `02-app-th-no-device.jpg` |
| แอป แว่นจำลอง `n3-update`: สถานะ "มีเวอร์ชันใหม่", ปุ่มเขียนทั้งหมดกดไม่ได้พร้อมเหตุผล | **MOCK ONLY** | `03-app-th-mock-n3-update.jpg` |
| เมนูแว่นภาษาไทย (canvas, atlas เดียวกับ C) | PASS (ภาพจำลองบน PC) | `04-goggles-th-menu.jpg`, `07`/`08` (ภาพจาก C renderer) |
| แอป อังกฤษ | PASS | `05-app-en.jpg` |
| มือถือ 375 px + dark mode: ไม่มี scroll แนวนอนของหน้า (`scrollWidth` = 375) | PASS | `06-app-mobile-dark.jpg` |
| console error | ไม่มี | — |

## Antigravity
r1 PASS บน `e703545` (MINOR 12 แก้ใน `58cd880`) → r2 PASS บน `58cd880` (0/0/0, NOTE 5) — `docs/evidence/antigravity_r1`, `_r2`
หลัง `58cd880`: เพิ่ม test ลิงก์คู่มืออังกฤษ (53/53 PASS) และเอกสาร — ไม่เปลี่ยนเว็บที่ deploy

## Production (2026-12-18, `0.1.0-dev-58cd8803`) — PASS ยกเว้น service worker
ทุกหน้า 200, redirect, header, sha256 ของไฟล์, ไม่กระทบเว็บหลัก/GG3 — รายละเอียดใน DEPLOY.md, ภาพใน `docs/evidence/deploy_2026-12-18/`
service worker = NOT VERIFIED (browser pane ลงทะเบียนไม่ได้ ทั้งของเว็บนี้และเว็บ GG3)

## Hardware — NOT TESTED (HARDWARE_UAT.md ทุกข้อ)
ไม่มีผลใดในรุ่นนี้เป็น HARDWARE VERIFIED

## BLOCKED
- อ่าน Firmware/แบต/สถานะ Mod, ติดตั้ง/อัปเดต/ซ่อม/ถอน/สำรอง จากเว็บ — FEASIBILITY F-3
