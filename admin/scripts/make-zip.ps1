# Builds the shareable starter zip from the current working tree.
#
# Never included: node_modules, .git, build output (dist/build/.next), test results,
# uploaded media (admin-backend/storage), backups and every real .env file
# (only *.env.example templates are kept). Safe to share with any developer.
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File .\scripts\make-zip.ps1
#   powershell -ExecutionPolicy Bypass -File .\scripts\make-zip.ps1 -Out "D:\admin-starter.zip"
param([string]$Out)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
if (-not $Out) { $Out = Join-Path (Split-Path $root -Parent) 'admin-service-project-starter.zip' }
$Out = [System.IO.Path]::GetFullPath($Out)
$zipDir = Split-Path $Out -Parent
if ($zipDir -and -not (Test-Path $zipDir)) { New-Item -ItemType Directory -Path $zipDir -Force | Out-Null }

$stage = Join-Path ([IO.Path]::GetTempPath()) ('admin-zip-stage-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Path $stage | Out-Null

$excludeDirs = @(
  (Join-Path $root 'admin-backend\storage'),
  'node_modules', '.git', 'dist', 'build', '.next', 'out',
  'coverage', '.turbo', '.cache', 'test-results', 'playwright-report', 'results',
  'backups', 'certs', '.deploy', '.run', '.idea', '.vscode', '__pycache__'
)
$excludeFiles = @('.DS_Store', 'Thumbs.db', '*.log', '*.tsbuildinfo', '*.zip', '*.sqlite', '*.sqlite3')

try {
  robocopy $root $stage /E /NFL /NDL /NJH /NJS /NP /XD @excludeDirs /XF @excludeFiles | Out-Null
  if ($LASTEXITCODE -gt 7) { throw "robocopy failed with exit code $LASTEXITCODE" }

  # Belt-and-braces: strip any real env file or leftover cache directory that slipped through.
  Get-ChildItem $stage -Recurse -File -Force | ForEach-Object {
    $name = $_.Name
    $isEnv = ($name -like '.env*') -or ($name -like '*.env') -or ($name -like '*.env.*')
    $isExample = ($name -eq '.env.example') -or ($name -like '*.example') -or ($name -like '*.example.env')
    if ($isEnv -and -not $isExample) { Remove-Item $_.FullName -Force }
  }
  foreach ($dirName in @('node_modules', '.git', 'dist', 'build', 'coverage', 'playwright-report', 'test-results')) {
    Get-ChildItem $stage -Recurse -Directory -Force -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -eq $dirName } |
      Sort-Object { $_.FullName.Length } -Descending |
      ForEach-Object { Remove-Item $_.FullName -Recurse -Force -ErrorAction SilentlyContinue }
  }
  $storage = Join-Path $stage 'admin-backend\storage'
  if (Test-Path $storage) { Remove-Item $storage -Recurse -Force }

  # Portable entry names (forward slashes, no "./" prefix) that Windows Explorer accepts.
  Add-Type -AssemblyName System.IO.Compression
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  if (Test-Path $Out) { Remove-Item $Out -Force }
  $zip = [IO.Compression.ZipFile]::Open($Out, [IO.Compression.ZipArchiveMode]::Create)
  try {
    Get-ChildItem $stage -Recurse -File -Force | ForEach-Object {
      $rel = $_.FullName.Substring($stage.Length + 1).Replace('\', '/')
      [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $rel, [IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
  } finally { $zip.Dispose() }

  # Verify the zip does not contain anything that must not be shared.
  $checkZip = [IO.Compression.ZipFile]::OpenRead($Out)
  try {
    $badEntries = @()
    foreach ($entry in $checkZip.Entries) {
      $full = $entry.FullName
      $parts = $full.Split('/')
      $name = $parts[$parts.Length - 1]
      $inBadDir = $full.StartsWith('admin-backend/storage/')
      foreach ($part in $parts[0..([Math]::Max(0, $parts.Length - 2))]) {
        if (@('node_modules', '.git', 'dist', 'build', 'coverage', 'playwright-report', 'test-results') -contains $part) { $inBadDir = $true }
      }
      $isEnv = ($name -like '.env*') -or ($name -like '*.env') -or ($name -like '*.env.*')
      $isExample = ($name -eq '.env.example') -or ($name -like '*.example') -or ($name -like '*.example.env')
      if ($inBadDir -or ($isEnv -and -not $isExample)) { $badEntries += $full }
    }
    if ($badEntries.Count -gt 0) {
      throw ("Zip validation failed - excluded files found:`n" + ($badEntries -join "`n"))
    }
    $entryCount = $checkZip.Entries.Count
  } finally { $checkZip.Dispose() }

  Get-Item $Out | Select-Object FullName, @{n = 'Files'; e = { $entryCount } }, @{n = 'SizeMB'; e = { [math]::Round($_.Length / 1MB, 1) } }
} finally {
  if (Test-Path $stage) { Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue }
}
