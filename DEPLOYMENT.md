# Deploy — peak-client

คู่มือฉบับเต็ม (ครอบคลุมทั้ง client + server) อยู่ที่ repo `peak-server` → `docs/DEPLOYMENT.md`
เก็บไว้ที่เดียวเพื่อไม่ให้เอกสารสองชุดขัดกันเอง หน้านี้สรุปเฉพาะส่วนที่เกี่ยวกับ client

## สรุปเร็ว

| หัวข้อ | ค่า |
| --- | --- |
| URL | `http://dekdee2.informatics.buu.ac.th:9110` |
| พอร์ต | host `9110` → container `3000` |
| API ที่เรียก | `http://dekdee2.informatics.buu.ac.th:9111/api` |
| ไฟล์ env บน server | `~/peak-client/.env.production` |
| deploy | ทำมือบน server (ต้องอยู่ในเครือข่าย BUU หรือต่อ VPN) |

## Deploy

```bash
cd ~/peak-client && ./deploy.sh dev   # prod | uat | dev | all (ไม่ใส่ = prod)
```

แต่ละ env build จาก branch ของตัวเอง: dev ใช้ `develop`, uat ใช้ `uat`, prod ใช้ `main`
สคริปต์จะ checkout branch ของ env → build → start → รอจนหน้าเว็บตอบ ถ้าอยากสั่ง PROD เองทีละขั้น:

```bash
cd ~/peak-client && git fetch origin && git checkout -B main origin/main && docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

## ข้อควรระวังเฉพาะ client

**`NEXT_PUBLIC_API_URL` เป็นค่า build-time ไม่ใช่ runtime** — Next.js ฝังมันลงใน bundle ตอน `next build` เพราะฉะนั้น

- แก้ `.env.production` แล้วต้อง `up -d --build` ทุกครั้ง แค่ `restart` ไม่มีผล
- ค่าต้องเป็น URL ที่เบราว์เซอร์ของผู้ใช้เรียกถึงได้ — ห้ามใส่ `localhost` หรือชื่อ service ใน docker network
- ถ้าเปิดเว็บแล้วเห็น request วิ่งไปที่ `localhost:5000/api` แปลว่าตอน build ไม่ได้รับค่านี้ (ไฟล์ `.env.production` ไม่อยู่ หรือไม่ได้ส่งผ่าน `--env-file`) ค่า `localhost:5000` มาจาก default ใน `src/config/app.config.json`

`deploy.sh` ส่งไฟล์ `.env.production` ให้ Docker Compose อย่างชัดเจนด้วย `--env-file`
หากสั่ง compose เองต้องใส่ option นี้ด้วย:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

## compose ที่มี

| ไฟล์ | ใช้ตอนไหน |
| --- | --- |
| `docker-compose.yml` | ทดสอบ production build บนเครื่องตัวเอง |
| `docker-compose.dev.yml` | dev server + hot reload |
| `docker-compose.uat.yml` | UAT/staging |
| `docker-compose.prod.yml` | production บน dekdee2 |

พอร์ตแยกตาม env บน dekdee2 จึงรันพร้อมกันได้: PROD client `:9110` / server `:9111`, UAT client `:9150` / server `:9151`, DEV client `:9152` / server `:9153`
