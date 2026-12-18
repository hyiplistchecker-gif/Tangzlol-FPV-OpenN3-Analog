# Architecture

## ภาพรวม

```
เบราว์เซอร์ (Chrome/Edge, WebUSB)                 Cloudflare Worker "tangzlol-fpv-openn3" (static assets เท่านั้น)
  ├─ หน้า HTML ที่ build แล้ว (th + en/)  <──────  route tangzlol-fpv.com/OpenN3TangzlolFPV และ /OpenN3TangzlolFPV/*
  ├─ static/<commit>/*.js, app.css, atlas           _headers (CSP, Permissions-Policy usb=(self)), _redirects
  ├─ sw.js (scope /OpenN3TangzlolFPV/)              source/<commit>.tar.gz (GPL)
  └─ navigator.usb.requestDevice (อ่านชื่ออย่างเดียว)
```

ไม่มี backend, ไม่มีฐานข้อมูล, ไม่มี request ออกนอก origin (CSP `connect-src 'self'`)

## โมดูลเว็บ (`web/src/js/`, ES modules ไม่มี dependency)

| ไฟล์ | หน้าที่ |
|---|---|
| `i18n.js` | อ่าน config + คำแปลที่ build ฝังไว้ในหน้า, `t(key)` |
| `site.js` | เมนู (aria-current), ลงทะเบียน service worker (เฉพาะ production บน https) |
| `usb.js` | `support()`, `choose()` (filter VID 0x2CA3), `paired()` — ไม่เปิดอุปกรณ์ |
| `device.js` | `identify()` (N3 / Goggles 3 / ไม่ทราบ), `describe()` (ซ่อน serial), `deviceTag()` (SHA-256 12 hex) |
| `compat.js` | ค่าที่รองรับจากต้นฉบับ, `known/unknown`, `preflight()`, `compatibility()` |
| `status.js` | `BACKENDS` (false ทั้งหมด), `dashboard()` → สถานะ 6 แบบ + ปุ่มพร้อมเหตุผล |
| `oplock.js` | หนึ่งงานต่อครั้ง, กันกดซ้ำ, ยกเลิกได้ |
| `integrity.js` | `sha256hex`, `parseSums`, `verifyFiles`, `verifyBackup`, `backupFolder` |
| `report.js` | log ภาษาอังกฤษ, `scrub` (serial/path), `buildReport` |
| `app.js` | controller ของหน้า "แอป": progress 4 ขั้น, facts, ปุ่ม, เตือนถอดสาย/ออกจากหน้า, ดาวน์โหลดรายงาน |
| `mock.js` | **dev เท่านั้น** แว่นจำลอง 9 แบบ (`?mock=`) — ไม่อยู่ใน production build |
| `thai-shape.js`, `goggles-font.js`, `goggles-screens.js`, `goggles-page.js` | ต้นแบบเมนูแว่นภาษาไทย (กฎเดียวกับ `n3_thai.h`) วาดลง canvas |

## Build (`tools/build.mjs`)
- รวม partials + pages × 2 ภาษา → `out/deploy/OpenN3TangzlolFPV/{,en/}{,app/,guide/,goggles/,about/}index.html`
- static ไว้ใต้ `static/<commit>/` (cache immutable 1 ปี) — รุ่นใหม่ = path ใหม่ จึงไม่ค้าง cache
- `sw.js` ได้ VERSION/PRECACHE ของรุ่นนั้น; cache ชื่อ `openn3-tz-<version>` ลบ cache เก่าเมื่อ activate
- production: ต้อง working tree สะอาด, ใส่ `source/<name>.tar.gz` จาก `git archive`, เขียน `build-info.json` (sha256 ทุกไฟล์)

## ต้นแบบภาษาไทยบนแว่น (`goggles/thai/`)
- `gen_atlas.py` → `n3_ui_font_th.h` (C, `ui_font_th[3][N3_TH_SLOTS]`) และ `goggles-atlas.json` (เว็บ) จาก Noto Sans Thai
- `n3_thai.h` → `n3_th_next` (เลือกรูปตำแหน่ง), `n3_th_width`, `n3_th_fit` (ตัดโดยไม่แยกสระ), `n3_th_draw`
- slot = form × 128 + (cp − 0x0E00); forms: PLAIN, HIGH, LEFT, HIGHLEFT, DROP, NOTAIL; สระอำ = นิคหิต + สระอา
- C กับ JS ตรวจด้วย `vectors.tsv` ชุดเดียวกัน และ test `cross-c` เทียบ hash ของภาพที่วาดได้ทุกข้อความ
