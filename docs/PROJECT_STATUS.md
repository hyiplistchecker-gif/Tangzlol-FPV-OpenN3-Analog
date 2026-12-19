# Project status — 2026-12-18

รุ่น **0.1.0-dev** (Beta) · baseline ต้นฉบับ OpenN3Display v0.4.2 (`38f6c0dc`)

| Milestone | สถานะ |
|---|---|
| M0 ศึกษา/feasibility/license/safety | เสร็จ |
| M1 เว็บไทย/อังกฤษ + Local Preview + tests | เสร็จ — ชุดทดสอบเว็บผ่านทั้งหมด (skip เฉพาะเทสต์ที่ต้องมี compiler C หรือ tree ที่ยังไม่ commit), C PASS แยกด้วย gcc (strict flags) |
| ต้นแบบภาษาไทยบนแว่น | ต้นแบบ PC เสร็จ (ไม่ได้ทดสอบบนแว่น) |
| M2 WebUSB กับแว่นจริง | NOT TESTED — รอแว่นและ Owner |
| M3/M4 ข้อมูลแว่นและงานเขียนลงแว่น | BLOCKED (FEASIBILITY F-3) — M4 hand-off แล้ว: ส่วน `#install-howto` พาไปติดตั้งด้วยโปรแกรมต้นฉบับ |
| Antigravity review | r1 PASS (`e703545`) → r2 **PASS** (`58cd880`) → r3 CONDITIONAL (`c59d6c8`, 1 MAJOR parser) → r4 **PASS** (`c67fa2f`) → r5 **PASS** (`9dbb54d`, 3 MINOR ข้อความ) → r6 **PASS** (`fd71925`) → ตัดขั้นตรวจ SHA-256 ตาม Owner → r7 **PASS** (`8c3290d`, 0 finding) → r8 PASS (`daf7def`) → r9 PASS (`b9f21e6`) → r10 CONDITIONAL (`5f805c7`, 2 MAJOR: ยังสื่อว่าติดตั้งได้) → r11 **PASS** (`aca4665`) → หน้าแอป 8 ขั้น + Zadig → r12 CONDITIONAL (`c1f4d4e`, 1 MAJOR ภาพ Zadig) → r13 **PASS** (`951ea20`) |
| Deploy production | ล่าสุด 2026-12-19 รุ่น `0.1.0-dev-eff604c1` (M5 ขั้น A+B; เว็บเปลี่ยนเฉพาะกฎขนาดแถบเตือน; Antigravity r15 CONDITIONAL PASS → แก้ MINOR แล้ว), version `96b96dae-…` (DEPLOY.md). ก่อนหน้า: `5554f682` Thai menu PC build |

## ข้อจำกัดหลักที่ผู้ใช้ต้องรู้
- เว็บอ่านได้เฉพาะชื่อ USB; รุ่นที่แสดงยังไม่ยืนยันกับแว่นจริง (N3 กับ Goggles 3 ใช้ USB ID เดียวกัน)
- ติดตั้ง Analog ยังต้องใช้โปรแกรม Windows ของ OpenN3Display — หน้าแอปมีส่วน `#install-howto` พาไปติดตั้งทีละขั้น (เว็บไม่ root, ไม่เขียนลงแว่น)
- ภาษาไทยบนแว่นยังไม่มีบนแว่นจริง

## Owner ตัดสินแล้ว (2026-12-18)
- ใช้คำว่า "Analog"; ฟอนต์บนแว่น Noto Sans Thai Regular
- สร้าง repo สาธารณะ https://github.com/hyiplistchecker-gif/Tangzlol-FPV-OpenN3-Analog (branch `main`)

## รอ Owner ตัดสิน
1. ข้อยกเว้น GPL ข้อ 7 ให้ `n3_thai.h` (ก่อน M5)
2. อนุมัติ HARDWARE_UAT U-01…U-05 (ไม่เปลี่ยนแปลงแว่น)
