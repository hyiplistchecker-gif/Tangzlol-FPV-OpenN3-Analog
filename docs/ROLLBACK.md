# Rollback

Worker นี้มีแต่ไฟล์ static ไม่มีข้อมูลผู้ใช้ การย้อนจึงไม่เสียข้อมูล

## ย้อนไปรุ่นก่อน
```powershell
C:\Users\thani\tools\wrangler\node_modules\.bin\wrangler.cmd deployments list --name tangzlol-fpv-openn3
```
```powershell
C:\Users\thani\tools\wrangler\node_modules\.bin\wrangler.cmd rollback <version-id> --name tangzlol-fpv-openn3
```
หรือ checkout commit เดิม → `node tools/build.mjs` → deploy ใหม่ตาม DEPLOY.md

## เอาเว็บนี้ออกทั้งหมด (คืน path ให้เว็บหลัก)
```powershell
C:\Users\thani\tools\wrangler\node_modules\.bin\wrangler.cmd delete --name tangzlol-fpv-openn3
```
ลบ Worker และ route ทั้ง 2 รายการ — request ไปที่ `/OpenN3TangzlolFPV*` จะกลับไปที่เว็บหลักตามเดิม (ต้องได้รับอนุญาตจาก Owner)

## หลังย้อน
- curl หน้าแรกให้ได้รุ่นที่ต้องการ (ดูรุ่นท้ายหน้า) หรือ 404/หน้าเว็บหลักถ้าลบแล้ว
- service worker ของผู้ใช้: รุ่นใหม่กว่าที่ cache ไว้จะถูกแทนเมื่อโหลดหน้า (navigation เป็น network-first) — ไม่ต้องทำอะไร
- เว็บหลัก `/th` และเว็บ GG3 ยัง 200
