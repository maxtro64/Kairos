$ErrorActionPreference = "Stop"

$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$bin = Join-Path $root ".local\postgres\pgsql-18.4\pgsql\bin"
$data = Join-Path $root ".local\postgres\data"
$work = Join-Path $root ".local\postgres"
$log = Join-Path $work "postgres-cmd.log"

if (!(Test-Path (Join-Path $bin "postgres.exe"))) {
  throw "Portable PostgreSQL binaries are missing. Expected: $bin"
}

if (!(Test-Path $data)) {
  throw "Portable PostgreSQL data directory is missing. Expected: $data"
}

New-Item -ItemType Directory -Force -Path $work | Out-Null

$pidFile = Join-Path $data "postmaster.pid"
if (Test-Path $pidFile) {
  $pidContent = Get-Content $pidFile -ErrorAction SilentlyContinue
  $oldPid = if ($pidContent) { [int]$pidContent[0] } else { 0 }
  if ($oldPid -and !(Get-Process -Id $oldPid -ErrorAction SilentlyContinue)) {
    Remove-Item -LiteralPath $pidFile -Force
  }
}

$env:PGPASSWORD = "secure_local_password"
& (Join-Path $bin "psql.exe") -h 127.0.0.1 -p 5432 -U kairos_user -d kairos -c "SELECT 1;" | Out-Null
if ($LASTEXITCODE -eq 0) {
  Write-Output "PostgreSQL is already running on 127.0.0.1:5432."
  exit 0
}

Remove-Item -LiteralPath $log -Force -ErrorAction SilentlyContinue
$postgres = Join-Path $bin "postgres.exe"
$args = "/c `"`"$postgres`" -D `"$data`" -p 5432 -c listen_addresses=127.0.0.1 -c autovacuum=off -c max_connections=8 -c shared_buffers=16MB -c fsync=off -c synchronous_commit=off > `"$log`" 2>&1`""

$psi = [System.Diagnostics.ProcessStartInfo]::new()
$psi.FileName = "C:\Windows\System32\cmd.exe"
$psi.Arguments = $args
$psi.WorkingDirectory = $work
$psi.UseShellExecute = $false
$psi.CreateNoWindow = $true
[System.Diagnostics.Process]::Start($psi) | Out-Null

Start-Sleep -Seconds 8
& (Join-Path $bin "psql.exe") -h 127.0.0.1 -p 5432 -U kairos_user -d kairos -c "SELECT current_user, current_database();"
