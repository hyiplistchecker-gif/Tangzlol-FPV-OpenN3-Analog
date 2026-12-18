# Roadmap

| Milestone | เนื้อหา | สถานะ (2026-12-18) |
|---|---|---|
| M0 | ศึกษาต้นฉบับ, feasibility, license audit, safety, แผนทดสอบ | เสร็จ (รอ Owner ตรวจรับ) |
| M1 | repo, เว็บไทย/อังกฤษ แบบเดียวกับเว็บ GG3, โลโก้, เครดิต, แว่นจำลองสำหรับทดสอบ UI, Local Preview | เสร็จ — v0.1.0-dev |
| M2 | WebUSB อ่านอย่างเดียว กับแว่น N3 จริง (ชื่ออุปกรณ์, การแยกรุ่น, ถอดสาย) | รอแว่นจริง + Owner (HARDWARE_UAT U-01…U-05) |
| M3 | ข้อมูล Firmware / แบตเตอรี่ / สถานะ Mod | **BLOCKED** — ต้องใช้ช่องทาง root ของต้นฉบับ (FEASIBILITY F-3) |
| M4 | ติดตั้ง / อัปเดต / ซ่อม / ถอน / สำรอง จากเว็บ | **BLOCKED** (เว็บไม่ root) — hand-off แล้ว: ส่วน `#install-howto` พาไปติดตั้งด้วยโปรแกรมต้นฉบับ (Owner directive 2026-12-18) |
| M5 | ภาษาไทยบนแว่น: build `n3_thai.h` + atlas เข้า `n3_analog_disp` ของต้นฉบับ, ทดสอบบนแว่น | ต้นแบบ PC + offline renderer เต็มทุกหน้าจอเสร็จ (`tools/build-goggles-pc.mjs`, `n3_menu_pc.c`, docs `THAI_MENU_PC.md`); ยังต้องการ Owner อนุมัติ + ข้อยกเว้น GPL ข้อ 7 (LICENSE_AUDIT) + toolchain ARM เพื่อลงแว่นจริง |
| M6 | ส่งงานภาษาไทยให้ต้นฉบับ (PR) / ทำ build ภาษาไทยแยก | รอ Owner |
| M7 | ทดสอบผู้ใช้จริง (UAT) และรุ่น 1.0 | — |
