# Starts the local stack: API and admin panel.
# MySQL is NOT started here: it runs as the Windows service on port 3306.
# Usage:  powershell -ExecutionPolicy Bypass -File .\dev.ps1
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$backend = Join-Path $root 'admin-backend'
$web = Join-Path $root 'admin-web'

function Wait-Port($port, $name, $seconds = 90) {
    $deadline = (Get-Date).AddSeconds($seconds)
    while ((Get-Date) -lt $deadline) {
        if (Test-NetConnection -ComputerName localhost -Port $port -InformationLevel Quiet -WarningAction SilentlyContinue) { return }
        Start-Sleep -Seconds 2
    }
    throw "$name did not start on port $port"
}

Write-Host '1/3 MySQL (Windows service)...'
Wait-Port 3306 'MySQL' 10

Write-Host '2/3 API on :4000...'
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd '$backend'; npm run start:dev"
Wait-Port 4000 'API'

Write-Host '3/3 Admin panel on :5173...'
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd '$web'; npm run dev"
Wait-Port 5173 'Admin panel'

Write-Host ''
Write-Host 'Admin panel : http://localhost:5173'
Write-Host 'API docs    : http://localhost:4000/docs'
Write-Host 'Mail inbox  : http://localhost:8025'
