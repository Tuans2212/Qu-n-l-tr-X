@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo ==================================================================
echo   HE THONG QUAN LY PHONG TRO X -- PTTKHDT 2026 (HCMUE)
echo   Khoi chay tu dong (Windows)
echo ==================================================================

where docker >nul 2>&1
if errorlevel 1 (
  echo [LOI] Khong tim thay Docker. Vui long cai Docker Desktop va thu lai.
  pause
  exit /b 1
)

docker info >nul 2>&1
if errorlevel 1 (
  echo [LOI] Docker Desktop chua chay. Vui long mo Docker Desktop roi chay lai start_project.bat
  pause
  exit /b 1
)

if not exist ".env" (
  echo [1/3] Chua co file .env - Dang tu dong tao tu .env.example voi khoa ngau nhien...
  powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "function RandHex($n) { $b = New-Object byte[] $n; [System.Security.Cryptography.RandomNumberGenerator]::Fill($b); return ([System.BitConverter]::ToString($b) -replace '-', '').ToLower() };" ^
    "$vals = @{ PG_ADMIN_PASSWORD=(RandHex 12); PG_APP_PASSWORD=(RandHex 12); MONGO_ROOT_PASSWORD=(RandHex 12); MONGO_APP_PASSWORD=(RandHex 12); MINIO_ROOT_PASSWORD=(RandHex 12); JWT_SECRET=(RandHex 32); MEDIA_TOKEN_SECRET=(RandHex 32); CCCD_ENCRYPTION_KEY=(RandHex 32); DEMO_DEFAULT_PASSWORD=('Ptx@2026#' + (RandHex 2)) };" ^
    "$lines = Get-Content -LiteralPath '.env.example' | ForEach-Object { $line = $_; $matched = $false; foreach ($k in $vals.Keys) { if ($line -like ($k + '=*')) { $line = $k + '=' + $vals[$k]; $matched = $true; break } }; $line };" ^
    "[System.IO.File]::WriteAllLines((Join-Path (Get-Location) '.env'), $lines, (New-Object System.Text.UTF8Encoding($false)))"
  if errorlevel 1 (
    echo [LOI] Khong the tao file .env tu dong.
    pause
    exit /b 1
  )
  echo       Da tao .env thanh cong.
) else (
  echo [1/3] Da tim thay file .env hien co - Giu nguyen cau hinh.
)

echo [2/3] Dang build va khoi dong 4 container (PostgreSQL, MongoDB, MinIO, Backend)...
docker compose up -d --build
if errorlevel 1 (
  echo [LOI] docker compose up that bai. Kiem tra Docker Desktop va cong 5433/27018/9000/8080/8081.
  pause
  exit /b 1
)

echo [3/3] Dang cho Backend va 3 kho du lieu san sang...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ok = $false; for ($i = 0; $i -lt 45; $i++) { try { $r = Invoke-RestMethod -Uri 'http://127.0.0.1:8080/api/health' -TimeoutSec 3; if ($r.postgres -and $r.mongodb -and $r.minio) { $ok = $true; break } } catch {}; Start-Sleep -Seconds 2 }; if (-not $ok) { exit 1 }"
if errorlevel 1 (
  echo [CANH BAO] Het thoi gian cho healthcheck (90s). Kiem tra log bang: docker compose logs -f
  pause
  exit /b 1
)

set "DEMO_VAL="
for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
  if "%%A"=="DEMO_DEFAULT_PASSWORD" set "DEMO_VAL=%%B"
)

echo.
echo ==================================================================
echo   HE THONG DA SAN SANG! (40 phong / 4 tang / anh that Nha Tot)
echo ------------------------------------------------------------------
echo   Web 1 (Khach hang):   http://127.0.0.1:8080
echo   Web 2 (Noi bo):       http://127.0.0.1:8081
echo   Healthcheck 3 kho:    http://127.0.0.1:8080/api/health
echo   MinIO Console:        http://127.0.0.1:9001
echo ------------------------------------------------------------------
echo   Tai khoan mau (26 TK):
echo     - Chu tro:          landlord
echo     - Quan ly tang 1-4: staff1, staff2, staff3, staff4
echo     - Ky thuat vien:    tech1, tech2
echo     - Khach thue/moi:   tenant101..tenant404, khach_moi1, khach_moi2
echo     - Mat khau chung:   %DEMO_VAL%
echo ------------------------------------------------------------------
echo   Chay kiem thu:  node tests/test_system.mjs ^&^& node tests/test_security.mjs
echo   Dung he thong:  docker compose down
echo ==================================================================
pause
