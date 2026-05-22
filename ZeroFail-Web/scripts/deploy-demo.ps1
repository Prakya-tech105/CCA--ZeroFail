Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$composeFile = Join-Path $repoRoot 'docker-compose.yml'
$healthUrl = 'http://localhost:8080/health'

function Wait-For-Docker {
    $service = Get-Service -Name 'com.docker.service' -ErrorAction SilentlyContinue
    if ($service -and $service.Status -ne 'Running') {
        Start-Process 'C:\Program Files\Docker\Docker\Docker Desktop.exe' | Out-Null
    }

    $attempts = 0
    while ($attempts -lt 60) {
        try {
            docker version | Out-Null
            return
        } catch {
            Start-Sleep -Seconds 2
            $attempts++
        }
    }

    throw 'Docker Desktop did not become ready in time.'
}

Write-Host 'Starting Docker Desktop and waiting for the engine...'
Wait-For-Docker

Write-Host 'Building and starting the ZeroFail demo stack...'
Set-Location $repoRoot
docker compose -f $composeFile up -d --build

$attempts = 0
while ($attempts -lt 30) {
    try {
        $response = Invoke-RestMethod $healthUrl -TimeoutSec 5
        Write-Host "Proxy is live at $healthUrl"
        $response | ConvertTo-Json -Depth 5
        exit 0
    } catch {
        Start-Sleep -Seconds 2
        $attempts++
    }
}

throw 'The stack started, but the proxy health endpoint did not respond in time.'