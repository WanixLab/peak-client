#!/usr/bin/env bash
# ==============================================================================
# deploy.sh — deploy peak-client บน dekdee2 ด้วยมือ
# ------------------------------------------------------------------------------
# ใช้:  ./deploy.sh
# ทำ:   ดึงโค้ดล่าสุด -> build image ใหม่ -> รัน -> เช็คว่าขึ้น
#
# หมายเหตุ: build ใหม่ทุกครั้งโดยตั้งใจ เพราะ NEXT_PUBLIC_API_URL ถูกฝังลง
#           bundle ตอน build — แค่ restart ไม่ทำให้ค่าใหม่มีผล
# ==============================================================================
set -euo pipefail

COMPOSE_FILE=docker-compose.prod.yml
ENV_FILE=.env.production
PORT=9110

cd "$(dirname "$0")"

if [ ! -f "$ENV_FILE" ]; then
  echo "ไม่พบ $ENV_FILE — ต้องมีไฟล์นี้ก่อน ไม่งั้น client จะยิง API ผิดที่" >&2
  exit 1
fi

echo "==> ดึงโค้ดล่าสุด"
git pull --ff-only

echo "==> build + start (ใช้เวลา 2-5 นาที)"
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d --build

echo "==> ล้าง image เก่า"
docker image prune -f

echo "==> รอหน้าเว็บตอบ"
for i in $(seq 1 18); do
  if curl -sS --max-time 5 -o /dev/null "http://localhost:$PORT" 2>/dev/null; then
    echo "client ขึ้นแล้วที่ :$PORT"
    exit 0
  fi
  echo "   รอ... ($i/18)"
  sleep 5
done

echo "client ไม่ตอบใน 90 วินาที — ดู log ด้วย:" >&2
echo "  docker compose --env-file $ENV_FILE -f $COMPOSE_FILE logs --tail=50 app" >&2
exit 1
