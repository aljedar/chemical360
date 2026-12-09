<#
.SYNOPSIS
    Automated daily PostgreSQL backup for ARC System on local Windows server (Jcsms).
.DESCRIPTION
    Dumps the local PostgreSQL database using pg_dump custom format (.dump) and plain SQL (.sql),
    retains the last 30 days of backups, and optionally mirrors to a secondary backup folder.
#>

param(
    [string]$DbUrl = $env:DATABASE_URL,
    [string]$BackupDir = "C:\ARC-Backups",
    [string]$SecondaryBackupDir = "D:\Jedar-360-Daily Backup\arc-db-backups",
    [int]$RetentionDays = 30
)

$ErrorActionPreference = "Stop"

# Load DATABASE_URL from .env in project root if not passed
if (-not $DbUrl) {
    $envFile = Join-Path (Split-Path $PSScriptRoot -Parent) ".env"
    if (Test-Path $envFile) {
        Get-Content $envFile | ForEach-Object {
            if ($_ -match '^DATABASE_URL="?([^"]+)"?$') {
                $DbUrl = $matches[1]
            }
        }
    }
}

if (-not $DbUrl) {
    Write-Error "DATABASE_URL not found. Pass -DbUrl or configure .env."
    exit 1
}

# Strip Prisma-specific query params (e.g. ?schema=public) if present for pg_dump
$PgUrl = $DbUrl -replace '\?.*$', ''

# Locate pg_dump.exe
$PgDump = Get-Command pg_dump -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
if (-not $PgDump) {
    $PgDump = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin\pg_dump.exe" -ErrorAction SilentlyContinue |
        Sort-Object FullName -Descending |
        Select-Object -First 1 -ExpandProperty FullName
}

if (-not $PgDump) {
    Write-Error "pg_dump.exe not found. Ensure PostgreSQL is installed."
    exit 1
}

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$Timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$DumpFile = Join-Path $BackupDir "arc_jsf_$Timestamp.dump"

Write-Host "Starting backup to $DumpFile ..."
& $PgDump --format=custom --no-owner --no-acl --file="$DumpFile" "$PgUrl"
if ($LASTEXITCODE -ne 0) {
    Write-Error "pg_dump failed with exit code $LASTEXITCODE"
    exit $LASTEXITCODE
}

Write-Host "Backup completed: $DumpFile ($([math]::Round((Get-Item $DumpFile).Length / 1MB, 2)) MB)"

# Mirror to secondary backup drive if it exists
if ($SecondaryBackupDir -and (Test-Path (Split-Path $SecondaryBackupDir -Parent))) {
    New-Item -ItemType Directory -Force -Path $SecondaryBackupDir | Out-Null
    Copy-Item $DumpFile -Destination $SecondaryBackupDir -Force
    Write-Host "Mirrored backup to $SecondaryBackupDir"
}

# Prune backups older than $RetentionDays
$Cutoff = (Get-Date).AddDays(-$RetentionDays)
Get-ChildItem $BackupDir -Filter "arc_jsf_*.dump" | Where-Object { $_.LastWriteTime -lt $Cutoff } | Remove-Item -Force
