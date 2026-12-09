<#
.SYNOPSIS
    Deploys from your PC: type-checks, pushes to BOTH GitHub repos, and syncs clean code to Y:\ (Jcsms).
.DESCRIPTION
    Usage: .\scripts\deploy-all.ps1
    After running this on your PC, run .\scripts\deploy-jcsms.ps1 on Jcsms to rebuild and restart PM2.
#>

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path $PSScriptRoot -Parent
Set-Location $ProjectRoot

Write-Host "1/3 Running TypeScript check..." -ForegroundColor Cyan
npx tsc --noEmit
if ($LASTEXITCODE -ne 0) { throw "TypeScript check failed! Aborting deploy." }

Write-Host "2/3 Pushing main to GitHub (michaelrocz/ARC + aljedar/jsfarc)..." -ForegroundColor Cyan
git push origin main
if ($LASTEXITCODE -ne 0) { throw "git push failed!" }

if (Test-Path "Y:\") {
    Write-Host "3/3 Syncing clean codebase to Y:\ (\\Jcsms\arc)..." -ForegroundColor Cyan
    robocopy "$ProjectRoot" "Y:\" /E /XD node_modules .next .git backups db-migration public\signatures /XF .env *.zip /R:2 /W:2 /NP /NFL /NDL
    if ($LASTEXITCODE -ge 8) { throw "robocopy to Y:\ failed with code $LASTEXITCODE" }
    Write-Host "`nSync complete! Now run .\scripts\deploy-jcsms.ps1 on Jcsms to rebuild & restart." -ForegroundColor Green
} else {
    Write-Warning "Y:\ drive not mapped. On Jcsms, run .\scripts\deploy-jcsms.ps1 to pull from GitHub & rebuild."
}
