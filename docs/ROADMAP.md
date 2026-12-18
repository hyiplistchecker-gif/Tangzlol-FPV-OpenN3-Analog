# Roadmap

| Milestone | เนื้อหา | สถานะ (2026-12-19) |
|---|---|---|
| M0 | ศึกษาต้นฉบับ, feasibility, license audit, safety, แผนทดสอบ | เสร็จ (รอ Owner ตรวจรับ) |
| M1 | repo, เว็บไทย/อังกฤษ แบบเดียวกับเว็บ GG3, โลโก้, เครดิต, แว่นจำลองสำหรับทดสอบ UI, Local Preview | เสร็จ — v0.1.0-dev |
| M2 | WebUSB อ่านอย่างเดียว กับแว่น N3 จริง (ชื่ออุปกรณ์, การแยกรุ่น, ถอดสาย) | รอแว่นจริง + Owner (HARDWARE_UAT U-01…U-05) |
| M3 | ข้อมูล Firmware / แบตเตอรี่ / สถานะ Mod | **BLOCKED** — ต้องใช้ช่องทาง root ของต้นฉบับ (FEASIBILITY F-3) |
| M4 | ติดตั้ง / อัปเดต / ซ่อม / ถอน / สำรอง จากเว็บ | **BLOCKED** (เว็บไม่ root) — hand-off แล้ว: ส่วน `#install-howto` พาไปติดตั้งด้วยโปรแกรมต้นฉบับ (Owner directive 2026-12-18) |
| M5 | ภาษาไทยบนแว่น: build `n3_thai.h` + atlas เข้า `n3_analog_disp` ของต้นฉบับ, ทดสอบบนแว่น | ขั้น A (patch `n3_ui_draw.h` + เทสต์บน PC) และขั้น B (build `n3_analog_disp` aarch64 ด้วย NDK) เสร็จ — `docs/M5_PLAN.md`, `tools/build-goggles-m5.mjs`; **ยังไม่ได้รันบนแว่น (NOT RUN)**; รอ Owner ตัดสิน D1 สิทธิ์ GPL ข้อ 7, D2 ฟอนต์ OFL, D3 ช่องทางส่งให้ผู้ใช้ (แนะนำ PR เข้าต้นฉบับ = M6) ก่อนทดสอบบนแว่น (ขั้น C) |
| M6 | ส่งงานภาษาไทยให้ต้นฉบับ (PR) / ทำ build ภาษาไทยแยก | รอ Owner |
| M7 | ทดสอบผู้ใช้จริง (UAT) และรุ่น 1.0 | — |
