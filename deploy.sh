#!/usr/bin/env bash
# ==============================================================================
# deploy.sh — deploy peak-client บน dekdee2
# ------------------------------------------------------------------------------
# ใช้:  ./deploy.sh [prod|uat|dev ...]     (ไม่ใส่ = prod)
#       ./deploy.sh uat dev                 deploy หลาย env ต่อกัน
#       ./deploy.sh all                     deploy ทุก env
# ทำ:   ดึงโค้ดล่าสุด -> build image ใหม่ -> รัน -> เช็คว่าขึ้น
#
# หมายเหตุ: build ใหม่ทุกครั้งโดยตั้งใจ เพราะค่าใน app.setting.json และ
#           NEXT_PUBLIC_* ถูกฝังลง bundle ตอน build — แค่ restart ไม่มีผล
#           ถ้ามีไฟล์ .env.<env> จะส่งเข้า compose ด้วย (ใช้ทับค่า เช่น NEXT_PUBLIC_API_URL)
# ==============================================================================
set -euo pipefail

cd "$(dirname "$0")"

envs=("$@")
[ ${#envs[@]} -eq 0 ] && envs=(prod)
[ "${envs[0]}" = "all" ] && envs=(prod uat dev)

echo "==> ดึงโค้ดล่าสุด"
git pull --ff-only

deploy_one() {
  local env=$1 compose port env_file
  case "$env" in
    prod) compose=docker-compose.prod.yml; port=9110; env_file=.env.production ;;
    uat)  compose=docker-compose.uat.yml;  port=9150; env_file=.env.uat ;;
    dev)  compose=docker-compose.dev.yml;  port=9152; env_file=.env.dev ;;
    *) echo "ไม่รู้จัก env: $env (ใช้ prod | uat | dev | all)" >&2; return 1 ;;
  esac

  local args=(-f "$compose")
  [ -f "$env_file" ] && args=(--env-file "$env_file" "${args[@]}")

  echo "==> [$env] build + start (ใช้เวลา 2-5 นาที)"
  # compose ล้ม (เช่นชื่อ container ชน, network เต็ม) ต้องหยุด env นี้ทันที
  # ไม่งั้น health check ด้านล่างอาจไปเจอ container ตัวเก่าแล้วรายงานว่าผ่าน
  if ! docker compose "${args[@]}" up -d --build --remove-orphans; then
    echo "[$env] docker compose up ล้มเหลว" >&2
    return 1
  fi

  echo "==> [$env] รอหน้าเว็บตอบ"
  for i in $(seq 1 36); do
    if curl -sS --max-time 5 -o /dev/null "http://localhost:$port" 2>/dev/null; then
      echo "[$env] client ขึ้นแล้วที่ :$port"
      return 0
    fi
    echo "   รอ... ($i/36)"
    sleep 5
  done

  echo "[$env] client ไม่ตอบใน 3 นาที — log ล่าสุด:" >&2
  docker compose "${args[@]}" logs --tail=50 app >&2
  return 1
}

failed=()
for env in "${envs[@]}"; do
  deploy_one "$env" || failed+=("$env")
done

echo "==> ล้าง image เก่า"
docker image prune -f

if [ ${#failed[@]} -gt 0 ]; then
  echo "deploy ไม่สำเร็จ: ${failed[*]}" >&2
  exit 1
fi
echo "deploy สำเร็จ: ${envs[*]}"
