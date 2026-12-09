<#
.SYNOPSIS
    Rebuilds and restarts ARC System on Jcsms (D:\ARC).
.DESCRIPTION
    Usage on Jcsms: .\scripts\deploy-jcsms.ps1
    If D:\ARC is linked to Git, pulls latest main first; then installs deps, generates Prisma,
    builds Next.js, and restarts PM2 (arc-jsf).
#>

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path $PSScriptRoot -Parent
Set-Location $ProjectRoot

if (Test-Path (Join-Path $ProjectRoot ".git")) {
    Write-Host "1/4 Pulling latest main from GitHub..." -ForegroundColor Cyan
    git pull origin main
    if ($LASTEXITCODE -ne 0) { throw "git pull failed!" }
} else {
    Write-Host "1/4 No .git in $ProjectRoot (using synced files from Y:\)..." -ForegroundColor Yellow
}

Write-Host "2/4 Installing dependencies & generating Prisma client..." -ForegroundColor Cyan
npm install
npx prisma generate

Write-Host "3/4 Building Next.js production bundle..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { throw "npm run build failed!" }

Write-Host "4/4 Restarting PM2 (arc-jsf)..." -ForegroundColor Cyan
pm2 restart arc-jsf
pm2 status
Write-Host "`nJcsms deployment complete!" -ForegroundColor Green
