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

$ErrorActionPreference = "Continue"
$env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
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

    $schemaChanged = ($changedFiles -match 'prisma/schema\.prisma') -or (-not (Test-Path (Join-Path $ProjectRoot ".next\BUILD_ID")))

    if ($schemaChanged) {
        Write-DeployLog "Schema changed — stopping arc-jsf to unlock Prisma engine on Windows..."
        cmd /c "pm2 stop arc-jsf >> `"$LogFile`" 2>&1"

        Write-DeployLog "Running prisma db push..."
        cmd /c "npx prisma db push >> `"$LogFile`" 2>&1"
        if ($LASTEXITCODE -ne 0) { throw "prisma db push failed" }

        Write-DeployLog "Running prisma generate..."
        cmd /c "npx prisma generate >> `"$LogFile`" 2>&1"
        if ($LASTEXITCODE -ne 0) { throw "prisma generate failed" }
    }

    Write-DeployLog "Running next build..."
    cmd /c "npx next build >> `"$LogFile`" 2>&1"
    if ($LASTEXITCODE -ne 0) {
        if ($schemaChanged) { cmd /c "pm2 start arc-jsf >> `"$LogFile`" 2>&1" }
        throw "next build failed — keeping previous running build live."
    }

    Write-DeployLog "Build succeeded — starting/restarting PM2 arc-jsf..."
    cmd /c "pm2 restart arc-jsf >> `"$LogFile`" 2>&1"
    Write-DeployLog "Deploy complete for $remoteSha!"
}
catch {
    Write-DeployLog "ERROR: $_"
}
finally {
    Remove-Item $LockFile -Force -ErrorAction SilentlyContinue
}
