# One-click first-time setup and start for a new admin panel project.
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File .\start.ps1
#   powershell -ExecutionPolicy Bypass -File .\start.ps1 -ProjectName "Client name"
#   powershell -ExecutionPolicy Bypass -File .\start.ps1 -ProjectName "Client" -DatabaseName client_db
#
# Re-running is safe: existing .env settings, dependencies, database and running apps are reused.
# Optional switches: -NoStart, -Wizard, -NoBrowser, -ForceInstall
param(
  [string]$ProjectName,
  [string]$DatabaseName,
  [string]$DatabaseUrl,
  [string]$MysqlUser = 'root',
  [string]$MysqlPassword,
  [string]$MysqlHost = '127.0.0.1',
  [int]$MysqlPort = 3306,
  [switch]$NoBrowser,
  [switch]$NoStart,
  [switch]$Wizard,
  [switch]$ForceInstall,
  [string]$SiteName,
  [ValidateSet('website', 'ceramic_tiles', 'other')] [string]$Category,
  [ValidateSet('domestic', 'international', 'other')] [string]$Audience,
  [string]$AdminName,
  [string]$AdminEmail,
  [string]$AdminPassword
)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
Set-Location $root

function Fail([string]$message) {
  Write-Host ''
  Write-Host "ERROR: $message" -ForegroundColor Red
  exit 1
}
function Slugify([string]$value) {
  if (-not $value) { return '' }
  $s = (($value.ToLower().Trim()) -replace '[^a-z0-9]+', '_').Trim('_')
  if ($s.Length -gt 60) { $s = $s.Substring(0, 60) }
  return $s
}
function ParseDbUrl([string]$url) {
  if (-not $url) { return $null }
  if ($url -notmatch '^mysql://([^:@/]+)(?::([^@]*))?@([^:/]+)(?::(\d+))?/([^?]*)$') { return $null }
  return @{
    User     = [uri]::UnescapeDataString($Matches[1])
    Password = [uri]::UnescapeDataString($Matches[2])
    Host     = $Matches[3]
    Port     = if ($Matches[4]) { $Matches[4] } else { '3306' }
    Database = $Matches[5]
  }
}
function BuildDbUrl([string]$user, [string]$password, [string]$hostName, [string]$port, [string]$db) {
  $u = [uri]::EscapeDataString($user)
  $p = if ($password) { ':' + [uri]::EscapeDataString($password) } else { '' }
  if (-not $port) { $port = '3306' }
  return "mysql://$u$p@${hostName}:${port}/$db"
}
function Get-EnvValue([string]$path, [string]$key) {
  if (-not (Test-Path $path)) { return '' }
  $pattern = '^' + [regex]::Escape($key) + '=(.*)$'
  foreach ($line in (Get-Content $path)) {
    if ($line -match $pattern) {
      $v = $Matches[1].Trim()
      if (($v.StartsWith('"') -and $v.EndsWith('"')) -or ($v.StartsWith("'") -and $v.EndsWith("'"))) {
        $v = $v.Substring(1, $v.Length - 2)
      }
      return $v
    }
  }
  return ''
}
function Set-EnvValue([string]$path, [string]$key, [string]$value) {
  $lines = @(Get-Content $path)
  $found = $false
  $pattern = '^' + [regex]::Escape($key) + '='
  for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match $pattern) {
      $lines[$i] = "$key=$value"
      $found = $true
    }
  }
  if (-not $found) { $lines += "$key=$value" }
  [System.IO.File]::WriteAllLines((Resolve-Path $path), $lines)
}
function New-RandomSecret() {
  $bytes = New-Object byte[] 32
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  return (-join ($bytes | ForEach-Object { $_.ToString('x2') }))
}
function Test-Port([int]$Port) {
  try {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
      $result = $client.BeginConnect('127.0.0.1', $Port, $null, $null)
      $ok = $result.AsyncWaitHandle.WaitOne(400, $false)
      if ($ok) { $client.EndConnect($result) }
      return $ok
    } finally {
      $client.Close()
    }
  } catch { return $false }
}
function Wait-Port([int]$port, [string]$name, [int]$seconds = 120) {
  $deadline = (Get-Date).AddSeconds($seconds)
  while ((Get-Date) -lt $deadline) {
    if (Test-Port $port) { return }
    Start-Sleep -Seconds 2
  }
  Fail "$name did not start on port $port. Check its terminal window for errors."
}
function Run-Npm([string]$dir, [string[]]$NpmArgs) {
  Push-Location (Join-Path $root $dir)
  try {
    & $script:npmCommand @NpmArgs
    if ($LASTEXITCODE -ne 0) { throw "npm $($NpmArgs -join ' ') failed in $dir" }
  } finally { Pop-Location }
}
function Start-App([string]$dir, [string]$task, [string]$title) {
  $winPath = Join-Path $root $dir
  Start-Process powershell -ArgumentList '-NoExit', '-Command', "`$host.UI.RawUI.WindowTitle='$title'; cd '$winPath'; npm run $task"
}
function Prompt-Text([string]$label, [string]$defaultValue) {
  if ($defaultValue) { $answer = Read-Host "$label ($defaultValue)" } else { $answer = Read-Host $label }
  if ($answer) { return $answer }
  return $defaultValue
}

# ---- 0. Prerequisites -------------------------------------------------------
Write-Host '1/7 Checking Node.js...'
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) { Fail 'Node.js 22.12+ is required. Install it from https://nodejs.org and run this script again.' }
$nodeVersion = [version]((& node -v) -replace '^v', '')
if ($nodeVersion -lt [version]'22.12') { Fail "Node.js 22.12+ is required (found $nodeVersion)." }
if (Get-Command npm.cmd -ErrorAction SilentlyContinue) { $script:npmCommand = 'npm.cmd' } else { $script:npmCommand = 'npm' }
if (Get-Command npx.cmd -ErrorAction SilentlyContinue) { $script:npxCommand = 'npx.cmd' } else { $script:npxCommand = 'npx' }

# ---- 1. Env files -----------------------------------------------------------
Write-Host '2/7 Env files...'
$backendEnv = Join-Path $root 'admin-backend\.env'
$webEnv = Join-Path $root 'admin-web\.env'
$hadBackendEnv = Test-Path $backendEnv
if (-not (Test-Path $backendEnv)) { Copy-Item (Join-Path $root 'admin-backend\.env.example') $backendEnv; Write-Host '  created admin-backend\.env' }
if (-not (Test-Path $webEnv)) { Copy-Item (Join-Path $root 'admin-web\.env.example') $webEnv; Write-Host '  created admin-web\.env' }

# ---- 2. Dependencies --------------------------------------------------------
Write-Host '3/7 Dependencies...'
foreach ($dir in @('admin-backend', 'admin-web')) {
  if ($ForceInstall -or -not (Test-Path (Join-Path $root "$dir\node_modules"))) {
    Write-Host "  installing $dir (npm ci)..."
    try { Run-Npm $dir @('ci') } catch { Fail $_.Exception.Message }
  } else {
    Write-Host "  $dir ready"
  }
}

# ---- 3. Project + database answers -----------------------------------------
$currentUrl = Get-EnvValue $backendEnv 'DATABASE_URL'
$currentJwt = Get-EnvValue $backendEnv 'JWT_ACCESS_SECRET'
$urlIsPlaceholder = (-not $currentUrl) -or ($currentUrl -match 'YOUR_PASSWORD') -or ($currentUrl -match 'change-me') -or ($currentUrl -match 'CHANGE_ME')
$fresh = (-not $hadBackendEnv) -or $urlIsPlaceholder
$explicitProject = $PSBoundParameters.ContainsKey('ProjectName') -or $PSBoundParameters.ContainsKey('DatabaseName') -or $PSBoundParameters.ContainsKey('DatabaseUrl')
$needProjectAnswers = $fresh -or $explicitProject

$dbUrl = $currentUrl
if ($needProjectAnswers) {
  $providedUrl = $null
  if ($PSBoundParameters.ContainsKey('DatabaseUrl') -and $DatabaseUrl) {
    $providedUrl = ParseDbUrl $DatabaseUrl
    if (-not $providedUrl) { Fail 'DatabaseUrl must look like mysql://user:password@host:3306/dbname' }
    if (-not $PSBoundParameters.ContainsKey('DatabaseName') -and $providedUrl.Database) { $DatabaseName = $providedUrl.Database }
  }
  if (-not $ProjectName) {
    $ProjectName = Read-Host 'Project name (for example: Atik Ceramics)'
    while (-not $ProjectName) { $ProjectName = Read-Host 'Project name (required)' }
  }
  $suggestedDb = if ($DatabaseName) { $DatabaseName } elseif ($fresh) { Slugify $ProjectName } else { '' }
  if (-not $DatabaseName) {
    if ($suggestedDb) { $DatabaseName = Prompt-Text 'Database name' $suggestedDb } else { $DatabaseName = Prompt-Text 'Database name' (Slugify $ProjectName) }
  }
  if (-not $DatabaseName) { $DatabaseName = Slugify $ProjectName }
  if (-not $DatabaseName) { $DatabaseName = 'project_db' }
  Write-Host "  project: $ProjectName"
  Write-Host "  database: $DatabaseName"

  if ($providedUrl) {
    $dbUrl = BuildDbUrl $providedUrl.User $providedUrl.Password $providedUrl.Host $providedUrl.Port $DatabaseName
  } else {
    $existingConn = ParseDbUrl $currentUrl
    if ($existingConn -and -not $urlIsPlaceholder) {
      $defUser = $existingConn.User
      $defHost = $existingConn.Host
      $defPort = $existingConn.Port
    } else {
      $defUser = $MysqlUser
      $defHost = $MysqlHost
      $defPort = "$MysqlPort"
    }

    for ($attempt = 1; $attempt -le 3; $attempt++) {
      $answer = Read-Host "MySQL user ($defUser)"
      $user = if ($answer) { $answer } else { $defUser }
      $answer = Read-Host 'MySQL password (leave empty if none)'
      $pass = if ($answer) { $answer } else { $MysqlPassword }
      $answer = Read-Host "MySQL host ($defHost)"
      $hostAnswer = if ($answer) { $answer } else { $defHost }
      $answer = Read-Host "MySQL port ($defPort)"
      $portAnswer = if ($answer) { $answer } else { $defPort }
      $dbUrl = BuildDbUrl $user $pass $hostAnswer $portAnswer $DatabaseName
      Write-Host '  checking the database connection...'
      $dbHelper = Join-Path $root 'scripts\setup-database.mjs'
      $dbOut = & node $dbHelper $dbUrl 2>&1
      if ($LASTEXITCODE -eq 0) { Write-Host "  $($dbOut -join ' ')"; break }
      if ($attempt -eq 3) { Fail ("Cannot create the database. Check MySQL is running and the details are correct.`n" + ($dbOut -join "`n")) }
      Write-Host '  Connection failed - please enter the MySQL details again.' -ForegroundColor Yellow
    }
  }
  if ($PSBoundParameters.ContainsKey('DatabaseUrl') -and $DatabaseUrl) {
    $dbHelper = Join-Path $root 'scripts\setup-database.mjs'
    $dbOut = & node $dbHelper $dbUrl 2>&1
    if ($LASTEXITCODE -ne 0) { Fail ("Cannot create the database.`n" + ($dbOut -join "`n")) }
    Write-Host "  $($dbOut -join ' ')"
  }
  Set-EnvValue $backendEnv 'DATABASE_URL' $dbUrl
  $quotedName = '"' + ($ProjectName -replace '"', '') + '"'
  Set-EnvValue $backendEnv 'PROJECT_NAME' $quotedName
  if (-not $currentJwt -or $currentJwt -match 'change-me' -or $currentJwt.Length -lt 16) {
    Set-EnvValue $backendEnv 'JWT_ACCESS_SECRET' (New-RandomSecret)
    Write-Host '  generated JWT_ACCESS_SECRET'
  }
} else {
  $existingConn = ParseDbUrl $currentUrl
  if ($existingConn) { $DatabaseName = $existingConn.Database }
  if (-not $ProjectName) { $ProjectName = Get-EnvValue $backendEnv 'PROJECT_NAME' }
  if (-not $ProjectName) { $ProjectName = $DatabaseName }
  if ($currentJwt -match 'change-me' -or $currentJwt.Length -lt 16) {
    Set-EnvValue $backendEnv 'JWT_ACCESS_SECRET' (New-RandomSecret)
  }
}
$dbChanged = ($currentUrl -ne $dbUrl) -and $needProjectAnswers

# ---- 4. Database schema -----------------------------------------------------
Write-Host '4/7 Prisma client + migrations...'
$backendPath = Join-Path $root 'admin-backend'
Push-Location $backendPath
try {
  & $script:npxCommand prisma generate
  if ($LASTEXITCODE -ne 0) { throw 'prisma generate failed' }
  & $script:npxCommand prisma migrate deploy
  if ($LASTEXITCODE -ne 0) { throw 'prisma migrate deploy failed' }
} catch {
  Pop-Location
  Fail $_.Exception.Message
} finally {
  if ((Get-Location).Path -eq $backendPath) { Pop-Location }
}

if ($NoStart) {
  Write-Host ''
  Write-Host 'Setup finished (-NoStart). Start the project with:'
  Write-Host '  powershell -ExecutionPolicy Bypass -File .\start.ps1'
  exit 0
}

# ---- 5. Start apps ----------------------------------------------------------
Write-Host '5/7 Starting the apps...'
if (Test-Port 4000) {
  if ($dbChanged) {
    Write-Host '  database changed - restarting the API...'
    $listener = Get-NetTCPConnection -LocalPort 4000 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($listener) { Stop-Process -Id $listener.OwningProcess -Force -ErrorAction SilentlyContinue }
    Start-Sleep -Seconds 2
  }
}
if (Test-Port 4000) {
  Write-Host '  API already running on :4000'
} else {
  Start-App 'admin-backend' 'start:dev' 'Admin API'
  Wait-Port 4000 'API'
  Write-Host '  API started on :4000'
}
if (Test-Port 5173) {
  Write-Host '  Admin panel already running on :5173'
} else {
  Start-App 'admin-web' 'dev' 'Admin panel'
  Wait-Port 5173 'Admin panel'
  Write-Host '  Admin panel started on :5173'
}

# ---- 6. First-run base data -------------------------------------------------
Write-Host '6/7 Checking setup status...'
$status = $null
for ($i = 0; $i -lt 20; $i++) {
  try { $status = Invoke-RestMethod 'http://localhost:4000/api/v1/setup/status' -TimeoutSec 3; break } catch { Start-Sleep -Seconds 2 }
}
if ($null -eq $status -or $null -eq $status.data) { Fail 'The API did not answer on http://localhost:4000. Check the Admin API window for errors.' }

$openUrl = 'http://localhost:5173/login'
if ($status.data.needsSetup) {
  if ($Wizard) {
    Write-Host '  Database is empty - opening the setup wizard in your browser.'
    $openUrl = 'http://localhost:5173/setup/new-project'
  } else {
    if (-not $SiteName) { $SiteName = Prompt-Text 'Site name' $ProjectName }
    if (-not $Category) {
      $answer = Read-Host 'Category [1] Website [2] Ceramic tiles [3] Other (1)'
      if (-not $answer) { $answer = '1' }
      $Category = switch ($answer) { '2' { 'ceramic_tiles' } '3' { 'other' } default { 'website' } }
    }
    if (-not $Audience) {
      $answer = Read-Host 'Target audience [1] Domestic [2] International [3] Other (1)'
      if (-not $answer) { $answer = '1' }
      $Audience = switch ($answer) { '2' { 'international' } '3' { 'other' } default { 'domestic' } }
    }
    if (-not $AdminName) { $AdminName = Prompt-Text 'Admin name' 'Admin' }
    if (-not $AdminEmail) {
      $AdminEmail = Read-Host 'Admin email (admin@example.com)'
      if (-not $AdminEmail) { $AdminEmail = 'admin@example.com' }
    }
    if (-not $AdminPassword) {
      $AdminPassword = Read-Host 'Admin password (6+ characters)'
      while (-not $AdminPassword -or $AdminPassword.Length -lt 6) { $AdminPassword = Read-Host 'Admin password (6+ characters)' }
    }
    Write-Host '  creating the base data (settings, starter pages, administrator)...'
    $payload = @{
      projectName    = $ProjectName
      category       = $Category
      targetAudience = $Audience
      site           = @{ title = $SiteName }
      admin          = @{ name = $AdminName; email = $AdminEmail; password = $AdminPassword }
      starterPages   = $true
    } | ConvertTo-Json -Depth 5
    try {
      Invoke-RestMethod 'http://localhost:4000/api/v1/setup' -Method Post `
        -Body ([System.Text.Encoding]::UTF8.GetBytes($payload)) `
        -ContentType 'application/json; charset=utf-8' -TimeoutSec 60 | Out-Null
      Write-Host "  base data ready - sign in as $AdminEmail"
      $openUrl = 'http://localhost:5173/login'
    } catch {
      Write-Host "  automatic setup failed: $($_.Exception.Message)" -ForegroundColor Yellow
      if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message -ForegroundColor Yellow }
      Write-Host '  opening the setup wizard instead...'
      $openUrl = 'http://localhost:5173/setup/new-project'
    }
  }
} else {
  Write-Host '  Project is already set up.'
  $openUrl = 'http://localhost:5173'
}

# ---- 7. Ready ---------------------------------------------------------------
Write-Host ''
Write-Host '7/7 Ready.' -ForegroundColor Green
Write-Host ''
Write-Host "  Project      : $ProjectName"
Write-Host "  Database     : $DatabaseName"
Write-Host '  Admin panel  : http://localhost:5173'
Write-Host '  API          : http://localhost:4000/api/v1'
Write-Host '  API docs     : http://localhost:4000/docs'
if ($openUrl -eq 'http://localhost:5173/login' -and $AdminEmail) {
  Write-Host "  Sign in with : $AdminEmail"
}
Write-Host "  Open         : $openUrl"
if (-not $NoBrowser) {
  try { Start-Process $openUrl } catch { }
}
