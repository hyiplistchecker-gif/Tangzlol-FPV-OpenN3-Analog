# M1 evidence (2026-12-18, commit 0ee64fe)

- `node-test.txt` — ผลดิบ `node --test --test-reporter=spec "tests/*.test.mjs"` (52 pass)
- `c-test.txt` — ผลดิบ `test_n3_thai.exe vectors.tsv menu_th.tsv` (RENDER hash ทุกข้อความ, TIME, RESULT)
- `01`–`06` — ภาพหน้าจอจริงจาก Local Preview (`http://localhost:4173/OpenN3TangzlolFPV/`, dev build) ใน browser pane;
  `03` ใช้แว่นจำลอง (MOCK ONLY); `06` = viewport 375×812 + dark mode
- `07`, `08` — ภาพเมนูไทยที่ C renderer (`n3_thai.h`) วาดบน PC (แปลงจาก `menu_th.pgm`)
