# Project status — 2026-12-18

รุ่น **0.1.0-dev** (Beta) · baseline ต้นฉบับ OpenN3Display v0.4.2 (`38f6c0dc`)

| Milestone | สถานะ |
|---|---|
| M0 ศึกษา/feasibility/license/safety | เสร็จ |
| M1 เว็บไทย/อังกฤษ + Local Preview + tests | เสร็จ — 53/53 unit PASS, C PASS (strict flags) |
| ต้นแบบภาษาไทยบนแว่น | ต้นแบบ PC เสร็จ (ไม่ได้ทดสอบบนแว่น) |
| M2 WebUSB กับแว่นจริง | NOT TESTED — รอแว่นและ Owner |
| M3/M4 ข้อมูลแว่นและงานเขียนลงแว่น | BLOCKED (FEASIBILITY F-3) |
| Antigravity review | r1 PASS (`e703545`, MINOR 12) → r2 **PASS** (`58cd880`, MINOR 0) |
| Deploy production | ขึ้นแล้ว 2026-12-18 รุ่น `0.1.0-dev-58cd8803` (DEPLOY.md) |

## ข้อจำกัดหลักที่ผู้ใช้ต้องรู้
- เว็บอ่านได้เฉพาะชื่อ USB; รุ่นที่แสดงยังไม่ยืนยันกับแว่นจริง (N3 กับ Goggles 3 ใช้ USB ID เดียวกัน)
- ติดตั้ง Analog ยังต้องใช้โปรแกรม Windows ของ OpenN3Display
- ภาษาไทยบนแว่นยังไม่มีบนแว่นจริง

## รอ Owner ตัดสิน
1. push repo สาธารณะ (source อยู่ในเว็บแล้วตาม GPL)
2. "Analog" หรือ "อนาล็อก"; Noto Sans Thai Regular หรือ Bold บนแว่น
3. ข้อยกเว้น GPL ข้อ 7 ให้ `n3_thai.h` (ก่อน M5)
4. อนุมัติ HARDWARE_UAT U-01…U-05 (ไม่เปลี่ยนแปลงแว่น)
