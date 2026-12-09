<#
.SYNOPSIS
    Automatic Git-to-Jcsms Deploy Watcher (runs every 1 minute via Windows Task Scheduler).
.DESCRIPTION
    Checks origin/main on GitHub. When a new commit is found:
      1. Pulls latest code (preserving .env and public/signatures).
      2. Runs npm install (if package-lock.json changed).
      3. Runs prisma generate (and prisma db push if schema.prisma changed).
      4. Runs npm run build.
      5. Restarts PM2 (arc-jsf) ONLY if the build succeeds.
#>

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path $PSScriptRoot -Parent
$LogDir = "C:\ARC-Backups"
$LogFile = Join-Path $LogDir "deploy.log"
$LockFile = Join-Path $LogDir "deploy.lock"

New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

# Prevent overlapping runs if a build is already in progress
if (Test-Path $LockFile) {
    $lockAge = (Get-Date) - (Get-Item $LockFile).LastWriteTime
    if ($lockAge.TotalMinutes -lt 15) {
        exit 0
    }
    Remove-Item $LockFile -Force -ErrorAction SilentlyContinue
}

Set-Location $ProjectRoot
if (-not (Test-Path (Join-Path $ProjectRoot ".git"))) {
    exit 0
}

function Write-DeployLog($msg) {
    $line = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $msg"
    Add-Content -Path $LogFile -Value $line -Encoding UTF8
}

try {
    git fetch origin main --quiet 2>$null
    $localSha = (git rev-parse HEAD).Trim()
    $remoteSha = (git rev-parse origin/main).Trim()

    if (-not $remoteSha -or $localSha -eq $remoteSha) {
        exit 0
    }

    New-Item -ItemType File -Path $LockFile -Force | Out-Null
    Write-DeployLog "New commit detected: $localSha -> $remoteSha. Starting deploy..."

    $changedFiles = git diff --name-only $localSha $remoteSha

    git pull origin main 2>&1 | Out-String | ForEach-Object { Write-DeployLog $_.Trim() }
    if ($LASTEXITCODE -ne 0) { throw "git pull failed" }

    if ($changedFiles -match 'package-lock\.json|package\.json') {
        Write-DeployLog "Dependencies changed — running npm install..."
        npm install 2>&1 | Out-String | ForEach-Object { Write-DeployLog $_.Trim() }
    }

    Write-DeployLog "Running prisma generate..."
    npx prisma generate 2>&1 | Out-String | ForEach-Object { Write-DeployLog $_.Trim() }

    if ($changedFiles -match 'prisma/schema\.prisma') {
        Write-DeployLog "Schema changed — running prisma db push..."
        npx prisma db push 2>&1 | Out-String | ForEach-Object { Write-DeployLog $_.Trim() }
    }

    Write-DeployLog "Running npm run build..."
    npm run build 2>&1 | Out-String | ForEach-Object { Write-DeployLog $_.Trim() }
    if ($LASTEXITCODE -ne 0) { throw "npm run build failed — keeping previous running build live." }

    Write-DeployLog "Build succeeded — restarting PM2 arc-jsf..."
    pm2 restart arc-jsf 2>&1 | Out-String | ForEach-Object { Write-DeployLog $_.Trim() }
    Write-DeployLog "Deploy complete for $remoteSha!"
}
catch {
    Write-DeployLog "ERROR: $_"
}
finally {
    Remove-Item $LockFile -Force -ErrorAction SilentlyContinue
}
