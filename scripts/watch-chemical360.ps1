<#
.SYNOPSIS
    Automatic PC Watcher for C:\Chemical 360 (runs every 1 minute via Windows Task Scheduler).
.DESCRIPTION
    Checks C:\Chemical 360 for uncommitted changes or unpushed commits on main.
    When detected, debounces briefly and runs deploy-chemical360.ps1 to:
      1. Type-check (when node_modules is installed)
      2. Auto-commit & push main to all configured Git remotes
      3. Sync clean files to \\Jcsms\chemical360
#>

$ErrorActionPreference = "Continue"
$env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")

$ProjectRoot = Split-Path $PSScriptRoot -Parent
$DeployScript = Join-Path $PSScriptRoot "deploy-chemical360.ps1"
$LogDir = "C:\Chemical360-PC-Logs"
$LogFile = Join-Path $LogDir "autodeploy.log"
$LockFile = Join-Path $LogDir "autodeploy.lock"

New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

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

function Write-WatchLog($msg) {
    $line = "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $msg"
    Add-Content -Path $LogFile -Value $line -Encoding UTF8
}

try {
    $dirty = git status --porcelain
    $ahead = git rev-list origin/main..HEAD --count 2>$null
    if (-not $dirty -and ([int]$ahead -eq 0)) {
        exit 0
    }

    New-Item -ItemType File -Path $LockFile -Force | Out-Null
    Write-WatchLog "Changes detected (dirty=$([bool]$dirty), ahead=$ahead). Waiting 5s to debounce..."
    Start-Sleep -Seconds 5

    Write-WatchLog "Running deploy-chemical360.ps1..."
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $DeployScript 2>&1 | ForEach-Object {
        Write-WatchLog "$_"
    }

    if ($LASTEXITCODE -ne 0) {
        Write-WatchLog "ERROR: deploy-chemical360.ps1 exited with code $LASTEXITCODE"
    } else {
        Write-WatchLog "Auto-deploy cycle completed."
    }
} catch {
    Write-WatchLog "ERROR: $_"
} finally {
    Remove-Item $LockFile -Force -ErrorAction SilentlyContinue
}
