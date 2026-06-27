# start-r.ps1 - One-shot: stop old R, build & run the dockerised R service, wait for health.
# Run from anywhere:
#   powershell -ExecutionPolicy Bypass -File "<path>\r_service\start-r.ps1"

$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot   # always run from the r_service folder

Write-Host "==> [1/4] Stopping any old R on port 8787 ..."
Get-NetTCPConnection -LocalPort 8787 -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique |
    ForEach-Object { try { Stop-Process -Id $_ -Force -ErrorAction SilentlyContinue } catch {} }

if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "    created .env from .env.example"
}

Write-Host "==> [2/4] Checking Docker ..."
docker info 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Docker engine is not running." -ForegroundColor Red
    Write-Host "  1) Open 'Docker Desktop' from the Start menu." -ForegroundColor Red
    Write-Host "  2) Wait until the whale icon says 'Engine running'." -ForegroundColor Red
    Write-Host "  3) Re-run this script." -ForegroundColor Red
    exit 1
}

Write-Host "==> [3/4] Building & starting containers (first run may take a few minutes) ..."
docker compose down
docker compose up --build -d

Write-Host "==> [4/4] Waiting for R service to become healthy ..."
$ok = $false
for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep -Seconds 5
    try {
        $r = Invoke-WebRequest -Uri "http://localhost:8787/health" -UseBasicParsing -TimeoutSec 4
        if ($r.StatusCode -eq 200) { $ok = $true; break }
    } catch {}
    Write-Host ("    still starting... {0}s" -f ($i * 5))
}

Write-Host ""
docker compose ps
Write-Host ""
if ($ok) {
    Write-Host "[OK] R service healthy:  http://localhost:8787/health   and   https://localhost/health" -ForegroundColor Green
    Write-Host "     Reload the front-end and try again - the gprofiler2 error should be gone."
} else {
    Write-Host "[WARN] R service not healthy yet. See logs:  docker compose logs -f r-service" -ForegroundColor Yellow
}
