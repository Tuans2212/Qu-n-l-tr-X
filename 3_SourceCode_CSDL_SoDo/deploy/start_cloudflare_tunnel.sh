#!/usr/bin/env bash
set -euo pipefail

# Khoi chay he thong Quan ly Phong tro X kem Cloudflare Tunnel (Quick hoac Named Tunnel)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${PROJECT_ROOT}"

if [[ ! -f ".env" ]]; then
  echo "[LOI] Khong tim thay file .env tai ${PROJECT_ROOT}"
  echo "      Hay sao chep .env.example thanh .env va dien day du mat khau/khoa 64-hex truoc khi chay:"
  echo "      cp .env.example .env"
  exit 1
fi

echo "[1/3] Khoi chay 4 container Docker (PostgreSQL, MongoDB --auth, MinIO, Backend)..."
docker compose up -d --build

echo "[2/3] Cho API backend san sang tai http://127.0.0.1:8080/api/health ..."
MAX_RETRIES=30
READY=0
for i in $(seq 1 "${MAX_RETRIES}"); do
  if curl -fsS http://127.0.0.1:8080/api/health >/dev/null 2>&1; then
    READY=1
    echo "      Backend va 3 kho du lieu da san sang (lan kiem tra ${i}/${MAX_RETRIES})."
    break
  fi
  sleep 2
done

if [[ "${READY}" -ne 1 ]]; then
  echo "[LOI] Backend chua san sang sau $((MAX_RETRIES * 2)) giay. Kiem tra log bang: docker compose logs -f backend"
  exit 1
fi

if ! command -v cloudflared >/dev/null 2>&1; then
  echo "[LOI] Chua cai dat 'cloudflared' tren may."
  echo "      Ban co the:"
  echo "        - Cai tren macOS: brew install cloudflared"
  echo "        - Hoac dung container Cloudflare Tunnel co san:"
  echo "          docker compose -f docker-compose.yml -f deploy/docker-compose.tunnel.yml up -d"
  exit 1
fi

echo "[3/3] Khoi dong Cloudflare Tunnel..."
# Cho phep truyen token qua bien moi truong CLOUDFLARE_TUNNEL_TOKEN hoac tham so --token <TOKEN>
TOKEN="${CLOUDFLARE_TUNNEL_TOKEN:-}"
if [[ "${1:-}" == "--token" && -n "${2:-}" ]]; then
  TOKEN="$2"
fi

if [[ -n "${TOKEN}" ]]; then
  echo "      Che do: Named Tunnel (su dung CLOUDFLARE_TUNNEL_TOKEN)"
  exec cloudflared tunnel --no-autoupdate run --token "${TOKEN}"
else
  echo "      Che do: Quick Tunnel (URL cong khai tam thoi https://*.trycloudflare.com)"
  echo "      Nhan Ctrl+C de dung tunnel (cac container Docker van chay ngam)."
  echo "      Luu y: CORS backend da cho phep san *.trycloudflare.com va TRUST_CLOUDFLARED_PROXY=true."
  exec cloudflared tunnel --no-autoupdate --url http://127.0.0.1:8080
fi
