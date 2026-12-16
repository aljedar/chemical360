<#
.SYNOPSIS
    Validates, commits, pushes to configured Git remotes, and syncs C:\Chemical 360 to \\Jcsms\chemical360.
.DESCRIPTION
    Usage:
      .\scripts\deploy-chemical360.ps1
      .\scripts\deploy-chemical360.ps1 -CommitMessage "feat: update invoice layout"
#>

param(
    [string]$CommitMessage = "",
    [string]$ServerShare = "\\Jcsms\chemical360",
    [switch]$SkipTypeCheck
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path $PSScriptRoot -Parent
Set-Location $ProjectRoot

if (-not $SkipTypeCheck) {
    $tscBin = Join-Path $ProjectRoot "node_modules\.bin\tsc.cmd"
    if (Test-Path $tscBin) {
        Write-Host "1/4 Running TypeScript check..." -ForegroundColor Cyan
        & $tscBin --noEmit
        if ($LASTEXITCODE -ne 0) { throw "TypeScript check failed! Aborting deploy." }
    } else {
        Write-Warning "1/4 node_modules not installed yet; skipping TypeScript check."
    }
}

$status = git status --porcelain
if ($status) {
    Write-Host "2/4 Committing local changes..." -ForegroundColor Cyan
    if (-not $CommitMessage) {
        $CommitMessage = "auto-sync: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
    }
    git add -A
    if ($LASTEXITCODE -ne 0) { throw "git add failed!" }
    git commit -m $CommitMessage
    if ($LASTEXITCODE -ne 0) { throw "git commit failed!" }
} else {
    Write-Host "2/4 Working tree clean, nothing new to commit." -ForegroundColor DarkGray
}

Write-Host "3/4 Pushing main to configured Git remotes..." -ForegroundColor Cyan
$remotes = @(git remote | Where-Object { $_.Trim() -ne "" })
if ($remotes.Count -eq 0) {
    throw "No Git remotes configured in $ProjectRoot."
}

foreach ($remote in $remotes) {
    Write-Host "  -> Pushing main to $remote..." -ForegroundColor Cyan
    git push $remote main
    if ($LASTEXITCODE -ne 0) { throw "git push $remote main failed!" }
}

if (Test-Path $ServerShare) {
    Write-Host "4/4 Syncing clean codebase to $ServerShare..." -ForegroundColor Cyan
    $excludeDirs = @("node_modules", ".next", ".git", "backups", "db-migration", "public\signatures")
    $excludeFiles = @(".env", ".env.*", "ecosystem.config.js", "*.zip", "*.log")
    & robocopy "$ProjectRoot" "$ServerShare" /E /XD @excludeDirs /XF @excludeFiles /R:2 /W:2 /NP /NFL /NDL | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "robocopy to $ServerShare failed with exit code $LASTEXITCODE" }
    Write-Host "Sync complete! Server auto-deploy will rebuild and restart chemical-360." -ForegroundColor Green
} else {
    Write-Warning "$ServerShare is not reachable. Git push completed; server will pull from GitHub if online."
}
