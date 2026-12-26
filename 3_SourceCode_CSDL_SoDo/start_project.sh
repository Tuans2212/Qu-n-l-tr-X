#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo "=================================================================="
echo "  HE THONG QUAN LY PHONG TRO X — PTTKHDT 2026 (HCMUE)"
echo "  Khoi chay tu dong da nen tang (macOS / Linux)"
echo "=================================================================="

if ! command -v docker >/dev/null 2>&1; then
  echo "[LOI] Khong tim thay Docker. Vui long cai Docker Desktop va thu lai."
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "[LOI] Docker Desktop chua chay. Vui long mo Docker Desktop roi chay lai ./start_project.sh"
  exit 1
fi

rand_hex() {
  local bytes="$1"
  if command -v openssl >/dev/null 2>&1; then
    openssl rand -hex "$bytes"
  elif command -v python3 >/dev/null 2>&1; then
    python3 -c "import secrets; print(secrets.token_hex($bytes))"
  elif command -v node >/dev/null 2>&1; then
    node -e "console.log(require('crypto').randomBytes($bytes).toString('hex'))"
  else
    echo "[LOI] Can openssl, python3 hoac node de sinh khoa ngau nhien." >&2
    exit 1
  fi
}

if [ ! -f .env ]; then
  echo "[1/3] Chua co file .env -> Dang tu dong tao tu .env.example voi khoa ngau nhien..."
  PG_ADMIN_PW="$(rand_hex 12)"
  PG_APP_PW="$(rand_hex 12)"
  MONGO_ROOT_PW="$(rand_hex 12)"
  MONGO_APP_PW="$(rand_hex 12)"
  MINIO_PW="$(rand_hex 12)"
  JWT_SEC="$(rand_hex 32)"
  MEDIA_SEC="$(rand_hex 32)"
  CCCD_KEY="$(rand_hex 32)"
  DEMO_PW="Ptx@2026#$(rand_hex 2)"

  awk \
    -v pg_adm="$PG_ADMIN_PW" \
    -v pg_app="$PG_APP_PW" \
    -v mg_root="$MONGO_ROOT_PW" \
    -v mg_app="$MONGO_APP_PW" \
    -v mn_pw="$MINIO_PW" \
    -v jwt_s="$JWT_SEC" \
    -v med_s="$MEDIA_SEC" \
    -v cccd_k="$CCCD_KEY" \
    -v demo_p="$DEMO_PW" '
    /^PG_ADMIN_PASSWORD=/     { print "PG_ADMIN_PASSWORD=" pg_adm; next }
    /^PG_APP_PASSWORD=/       { print "PG_APP_PASSWORD=" pg_app; next }
    /^MONGO_ROOT_PASSWORD=/   { print "MONGO_ROOT_PASSWORD=" mg_root; next }
    /^MONGO_APP_PASSWORD=/    { print "MONGO_APP_PASSWORD=" mg_app; next }
    /^MINIO_ROOT_PASSWORD=/   { print "MINIO_ROOT_PASSWORD=" mn_pw; next }
    /^JWT_SECRET=/            { print "JWT_SECRET=" jwt_s; next }
    /^MEDIA_TOKEN_SECRET=/    { print "MEDIA_TOKEN_SECRET=" med_s; next }
    /^CCCD_ENCRYPTION_KEY=/   { print "CCCD_ENCRYPTION_KEY=" cccd_k; next }
    /^DEMO_DEFAULT_PASSWORD=/ { print "DEMO_DEFAULT_PASSWORD=" demo_p; next }
    { print }
  ' .env.example > .env
  chmod 600 .env 2>/dev/null || true
  echo "      Da tao .env thanh cong (khong commit file nay len Git)."
else
  echo "[1/3] Da tim thay file .env hien co -> Giu nguyen cau hinh."
fi

echo "[2/3] Dang build & khoi dong 4 container (PostgreSQL, MongoDB, MinIO, Backend)..."
docker compose up -d --build

echo "[3/3] Dang cho Backend & 3 kho du lieu san sang..."
READY=0
for i in $(seq 1 45); do
  BODY="$(curl -fsS --max-time 3 http://127.0.0.1:8080/api/health 2>/dev/null || true)"
  if echo "$BODY" | grep -q '"postgres":true' && echo "$BODY" | grep -q '"mongodb":true' && echo "$BODY" | grep -q '"minio":true'; then
    READY=1
    break
  fi
  sleep 2
done

if [ "$READY" -ne 1 ]; then
  echo "[CANH BAO] Het thoi gian cho healthcheck (90s). Kiem tra log bang: docker compose logs -f"
  exit 1
fi

DEMO_VAL="$(grep '^DEMO_DEFAULT_PASSWORD=' .env | head -n1 | cut -d= -f2- || true)"

echo ""
echo "=================================================================="
echo "  HE THONG DA SAN SANG! (40 phong / 4 tang / anh that Nha Tot)"
echo "------------------------------------------------------------------"
echo "  Web 1 (Khach hang):   http://127.0.0.1:8080"
echo "  Web 2 (Noi bo):       http://127.0.0.1:8081"
echo "  Healthcheck 3 kho:    http://127.0.0.1:8080/api/health"
echo "  MinIO Console:        http://127.0.0.1:9001"
echo "------------------------------------------------------------------"
echo "  Tai khoan mau (26 TK):"
echo "    - Chu tro:          landlord"
echo "    - Quan ly tang 1-4: staff1, staff2, staff3, staff4"
echo "    - Ky thuat vien:    tech1, tech2"
echo "    - Khach thue/moi:   tenant101..tenant404, khach_moi1, khach_moi2"
echo "    - Mat khau chung:   ${DEMO_VAL}"
echo "------------------------------------------------------------------"
echo "  Chay kiem thu:  node tests/test_system.mjs && node tests/test_security.mjs"
echo "  Dung he thong:  docker compose down"
echo "=================================================================="
