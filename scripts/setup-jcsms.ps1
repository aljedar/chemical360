<#
.SYNOPSIS
    1-Command Automated Setup for ARC System on Jcsms Windows Server.
.DESCRIPTION
    Run in PowerShell (As Administrator) inside the ARC folder on Jcsms:
      Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
      .\scripts\setup-jcsms.ps1
#>

param(
    [string]$NeonUrl,
    [string]$LocalPgUser = "arc_user",
    [string]$LocalPgPassword,
    [string]$NextAuthSecret
)

$ErrorActionPreference = "Stop"

# 1. Verify Administrator privileges
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Warning "Please run PowerShell as Administrator and re-run this script."
    exit 1
}

$ProjectRoot = Split-Path $PSScriptRoot -Parent
Set-Location $ProjectRoot
Write-Host "=== ARC System Jcsms Server Setup ===" -ForegroundColor Cyan
Write-Host "Project directory: $ProjectRoot"

function Refresh-Path {
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
}

# 2. Install Prerequisites via winget if missing
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "`n[1/7] Installing Node.js LTS..." -ForegroundColor Yellow
    winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
    Refresh-Path
} else {
    Write-Host "`n[1/7] Node.js already installed ($(node -v))" -ForegroundColor Green
}

$PgBinDir = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
if (-not $PgBinDir) {
    Write-Host "`n[2/7] Installing PostgreSQL 16 (please complete any installer prompt if shown)..." -ForegroundColor Yellow
    winget install --id PostgreSQL.PostgreSQL.16 -e --accept-source-agreements --accept-package-agreements
    Refresh-Path
    $PgBinDir = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
} else {
    Write-Host "`n[2/7] PostgreSQL already installed ($PgBinDir)" -ForegroundColor Green
}

if (-not (Get-Command cloudflared -ErrorAction SilentlyContinue)) {
    Write-Host "`n[3/7] Installing Cloudflare Tunnel (cloudflared)..." -ForegroundColor Yellow
    winget install --id Cloudflare.cloudflared -e --accept-source-agreements --accept-package-agreements
    Refresh-Path
} else {
    Write-Host "`n[3/7] cloudflared already installed" -ForegroundColor Green
}

# 3. Collect required credentials
if (-not $NeonUrl) {
    $NeonUrl = Read-Host "`nEnter your Neon DATABASE_URL (from your PC .env)"
}
if (-not $LocalPgPassword) {
    $LocalPgPassword = Read-Host "Enter password for local PostgreSQL user '$LocalPgUser'"
}
if (-not $NextAuthSecret) {
    $NextAuthSecret = Read-Host "Enter NEXTAUTH_SECRET (from your PC .env, or press Enter to generate new)"
    if (-not $NextAuthSecret) {
        $bytes = New-Object byte[] 32
        [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
        $NextAuthSecret = [Convert]::ToBase64String($bytes)
    }
}

# 4. Write .env on Jcsms
Write-Host "`n[4/7] Writing .env for local PostgreSQL + https://arcsystem.jsfgroups.com ..." -ForegroundColor Yellow
$EncodedPass = [System.Uri]::EscapeDataString($LocalPgPassword)
$LocalDbUrl = "postgresql://${LocalPgUser}:${EncodedPass}@localhost:5432/arc_jsf"

$EnvContent = @"
DATABASE_URL="$LocalDbUrl"
NEXTAUTH_URL="https://arcsystem.jsfgroups.com"
NEXTAUTH_SECRET="$NextAuthSecret"
"@
[System.IO.File]::WriteAllText((Join-Path $ProjectRoot ".env"), $EnvContent, [System.Text.UTF8Encoding]::new($false))

# 5. Migrate Neon DB -> Local PostgreSQL
Write-Host "`n[5/7] Exporting Neon DB and restoring into local PostgreSQL (arc_jsf)..." -ForegroundColor Yellow
$env:PGPASSWORD = $LocalPgPassword
& (Join-Path $PSScriptRoot "migrate-from-neon.ps1") -NeonUrl $NeonUrl -LocalPgUser $LocalPgUser -LocalDbName "arc_jsf"
$env:PGPASSWORD = $null

# 6. Install dependencies, build, and start with PM2
Write-Host "`n[6/7] Installing npm packages, generating Prisma, building Next.js, and starting PM2..." -ForegroundColor Yellow
if (-not (Get-Command pm2 -ErrorAction SilentlyContinue)) {
    npm install -g pm2
    Refresh-Path
}
npm install
npx prisma generate
npm run build

pm2 delete arc-jsf 2>$null | Out-Null
pm2 start npm --name "arc-jsf" -- start
pm2 save

# 7. Schedule daily automated backup at 2:00 AM
Write-Host "`n[7/7] Registering daily 2:00 AM database backup task..." -ForegroundColor Yellow
$BackupScript = Join-Path $PSScriptRoot "backup-db.ps1"
$Action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$BackupScript`""
$Trigger = New-ScheduledTaskTrigger -Daily -At 2:00AM
Register-ScheduledTask -TaskName "ARC-Daily-DB-Backup" -Action $Action -Trigger $Trigger -RunLevel Highest -Force | Out-Null

Write-Host "`n=== Jcsms App & Local DB Are LIVE on http://localhost:3000 ===" -ForegroundColor Green
Write-Host @"

Final 3 manual steps to cut over https://arcsystem.jsfgroups.com/ from Vercel:
  1. Run: cloudflared tunnel login
  2. Run: cloudflared tunnel create arc-jsf
     Then create C:\Users\$env:USERNAME\.cloudflared\config.yml (see scripts\SERVER_CUTOVER_GUIDE.md),
     run: cloudflared tunnel route dns arc-jsf arcsystem.jsfgroups.com
     and: cloudflared service install ; Start-Service cloudflared
  3. In Vercel Dashboard -> Project -> Settings -> Domains: remove arcsystem.jsfgroups.com
"@ -ForegroundColor Cyan
