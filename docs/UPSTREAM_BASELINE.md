# Upstream baseline

ตรวจเมื่อ 2026-12-18 (อ่านอย่างเดียว: clone ไว้ที่ `C:\Users\thani\openn3-research\OpenN3Display` นอก repo นี้)

| โครงการ | ใช้เป็น | รุ่น / commit | สัญญาอนุญาต |
|---|---|---|---|
| OpenN3Display (nitinbngowda) | ต้นฉบับระบบ Analog บน N3, ค่าคงที่ของหน้าจอแว่น, ฟอนต์ Latin | tag `v0.4.2` = commit `38f6c0dcd09d975707f760bfec55e35827adbafa` (2026-12-17, "Release v0.4.2"); tag object `f855044…`; เป็น tag ล่าสุดตอนตรวจ | GPL-3.0-or-later (+ MIT สำหรับไฟล์จาก OpenDJI/djAI, Apache-2.0 สำหรับ Roboto) |
| Tangzlol-FPV-Mod-analog (TinkerGlass Mod Tangzlol_FPV, GG3) | แบบหน้าเว็บ, สำนวนไทย (WEB_THAI_STYLE), วิธี deploy | branch `tangzlol/main` = `5f03cf4d2843a77cb972758fc361a32ecf9f60dd` | AGPL-3.0-or-later |
| tinkerglass | อ้างอิงผ่าน fork ข้างบน | — | AGPL-3.0-or-later |

## สิ่งที่นำมาจาก OpenN3Display v0.4.2

| ไฟล์ในต้นฉบับ | ในโครงการนี้ | วิธี |
|---|---|---|
| `device/analog-sdr/n3_ui_font.h`, `LICENSE-Roboto.txt` | `goggles/upstream/` | คัดลอกไม่แก้ |
| `device/analog-sdr/n3_ui_draw.h` (PANEL_X 20, PANEL_Y 34, PANEL_W 272, PAD 14, HEAD_H 32, ROW_H 27, FOOT_H 24, WARN_Y 298, HUD_Y 326, RIGHT 620, scale ×3, ui_up {36,48,63}, ui_down {12,16,21}, `ui_item.s` = char[96], buffer ของ `ui_row` = char[64]) | `web/src/js/goggles-screens.js` | เขียนใหม่เป็น JS เพื่อจำลองหน้าจอ |
| `device/analog-sdr/n3_menu.h`, `n3_analog_disp.c` (ข้อความเมนู) | `goggles/thai/menu_th.tsv` | ข้อความอังกฤษ 66 รายการ + คำแปล |
| `compatibility.json` (target `e3t_zv300`, firmware `01.00.0900`, แบต ≥ 40% หรือกำลังชาร์จ) | `web/src/js/compat.js` | ค่าเดียวกัน |
| `src/openn3display/usb_state.py` (`VID_2CA3&PID_0020`) | `web/src/js/compat.js` | ค่าเดียวกัน |
| `LICENSE` (GPL-3.0) | `LICENSE` | คัดลอก |

## เมื่อต้นฉบับออกรุ่นใหม่

1. `git fetch --tags` ใน clone วิจัย แล้วดู `CHANGELOG.md`, `compatibility.json`, `n3_ui_draw.h`, `n3_menu.h`
2. ถ้าค่าคงที่หน้าจอหรือข้อความเมนูเปลี่ยน: แก้ `goggles-screens.js` / `menu_th.tsv` แล้วรัน test
3. ถ้า `n3_ui_font.h` เปลี่ยน: คัดลอกใหม่ แล้วรัน `gen_atlas.py` (atlas JSON มี Latin จาก header นี้)
4. แก้ `LATEST` ใน `web/src/js/mock.js` (ใช้เฉพาะแว่นจำลองของ dev) และบันทึกรุ่นใหม่ในไฟล์นี้
