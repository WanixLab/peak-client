#!/usr/bin/env bash
# ==============================================================================
# deploy.sh — deploy peak-client บน dekdee2
# ------------------------------------------------------------------------------
# ใช้:  ./deploy.sh [prod|uat|dev ...]     (ไม่ใส่ = prod)
#       ./deploy.sh uat dev                 deploy หลาย env ต่อกัน
#       ./deploy.sh all                     deploy ทุก env
# branch: prod=main, uat=uat, dev=develop (แต่ละ env build จาก branch ของตัวเอง)
# ทำ:   ดึงโค้ดล่าสุด -> build image ใหม่ -> รัน -> เช็คว่าขึ้น
#
# หมายเหตุ: build ใหม่ทุกครั้งโดยตั้งใจ เพราะค่าใน app.setting.json และ
#           NEXT_PUBLIC_* ถูกฝังลง bundle ตอน build — แค่ restart ไม่มีผล
#           ถ้ามีไฟล์ .env.<env> จะส่งเข้า compose ด้วย (ใช้ทับค่า เช่น NEXT_PUBLIC_API_URL)
# ==============================================================================
set -euo pipefail

# สคริปต์นี้ checkout branch อื่นระหว่างรัน ซึ่งเปลี่ยนตัวไฟล์นี้ด้วย
# จึงคัดลอกไปรันจากไฟล์ชั่วคราว ไม่ให้ bash อ่านโค้ดที่ถูกเปลี่ยนกลางทาง
REPO_DIR="${REPO_DIR:-$(cd "$(dirname "$0")" && pwd)}"
if [ -z "${DEPLOY_SELF_COPY:-}" ]; then
  tmp="$(mktemp)"
  cp "$0" "$tmp"
  REPO_DIR="$REPO_DIR" DEPLOY_SELF_COPY=1 exec bash "$tmp" "$@"
fi
cd "$REPO_DIR"

envs=("$@")
[ ${#envs[@]} -eq 0 ] && envs=(prod)
[ "${envs[0]}" = "all" ] && envs=(prod uat dev)

echo "==> ดึงโค้ดล่าสุด"
git fetch --prune origin

deploy_one() {
  local env=$1 compose port env_file branch
  case "$env" in
    prod) compose=docker-compose.prod.yml; port=9110; env_file=.env.production; branch=main ;;
    uat)  compose=docker-compose.uat.yml;  port=9150; env_file=.env.uat; branch=uat ;;
    dev)  compose=docker-compose.dev.yml;  port=9152; env_file=.env.dev; branch=develop ;;
    *) echo "ไม่รู้จัก env: $env (ใช้ prod | uat | dev | all)" >&2; return 1 ;;
  esac

  echo "==> [$env] checkout origin/$branch"
  if ! git checkout -f -B "$branch" "origin/$branch"; then
    echo "[$env] checkout branch $branch ไม่ได้" >&2
    return 1
  fi
  echo "[$env] build จาก $(git log -1 --oneline)"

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
