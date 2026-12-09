<#
.SYNOPSIS
    One-time Neon DB -> Local PostgreSQL migration script (run on Jcsms server).
.DESCRIPTION
    Dumps the full Neon production database into a .dump file and restores it into
    a fresh local PostgreSQL database without modifying Neon.
#>

param(
    [Parameter(Mandatory = $true)]
    [string]$NeonUrl,

    [Parameter(Mandatory = $false)]
    [string]$LocalPgUser = "postgres",

    [Parameter(Mandatory = $false)]
    [string]$LocalDbName = "arc_jsf",

    [Parameter(Mandatory = $false)]
    [string]$LocalPgHost = "localhost",

    [Parameter(Mandatory = $false)]
    [int]$LocalPgPort = 5432
)

$ErrorActionPreference = "Stop"

# Locate PostgreSQL bin tools (prefer PG 17+ for pg_dump against Neon 17, any local psql for restore)
$PgDirs = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin" -ErrorAction SilentlyContinue | Sort-Object { [int]($_.Parent.Name -replace '\D', '') } -Descending
if (-not $PgDirs) {
    Write-Error "PostgreSQL bin directory not found under C:\Program Files\PostgreSQL\*\bin"
    exit 1
}

$PgDumpBin = $PgDirs | Select-Object -First 1 -ExpandProperty FullName
$PgDump = Join-Path $PgDumpBin "pg_dump.exe"
$Psql = Join-Path ($PgDirs | Select-Object -Last 1 -ExpandProperty FullName) "psql.exe"

$BackupDir = "C:\ARC-Migration"
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

# Verify pg_dump is >= v17 (download portable PG 17 binaries if needed, no winget/installer required)
$DumpVer = (& $PgDump --version) -replace '.*?(\d+)\.\d+.*', '$1'
if ([int]$DumpVer -lt 17) {
    $Pg17Dir = Join-Path $BackupDir "pg17"
    $Pg17Exe = Join-Path $Pg17Dir "pgsql\bin\pg_dump.exe"
    if (-not (Test-Path $Pg17Exe)) {
        Write-Host "Found pg_dump v$DumpVer, downloading portable PostgreSQL 17.12 client tools (no installer)..." -ForegroundColor Yellow
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        $ZipPath = Join-Path $BackupDir "pg17.zip"
        $Url = "https://get.enterprisedb.com/postgresql/postgresql-17.12-1-windows-x64-binaries.zip"
        Invoke-WebRequest -Uri $Url -OutFile $ZipPath -UseBasicParsing
        Write-Host "Extracting portable PostgreSQL 17 tools..." -ForegroundColor Yellow
        Expand-Archive -Path $ZipPath -DestinationPath $Pg17Dir -Force
        Remove-Item $ZipPath -Force -ErrorAction SilentlyContinue
    }
    if (Test-Path $Pg17Exe) {
        $PgDump = $Pg17Exe
    } else {
        throw "Portable PostgreSQL 17 pg_dump.exe not found at $Pg17Exe"
    }
}

$DumpFile = Join-Path $BackupDir "neon_full_$(Get-Date -Format 'yyyyMMdd_HHmmss').sql"

Write-Host "1/3 Exporting full Neon database (read-only, plain SQL) to $DumpFile ..." -ForegroundColor Cyan
& $PgDump --format=plain --clean --if-exists --no-owner --no-acl --file="$DumpFile" "$NeonUrl"
if ($LASTEXITCODE -ne 0) { throw "pg_dump from Neon failed!" }

Write-Host "2/3 Checking local database '$LocalDbName' ..." -ForegroundColor Cyan
$exists = & $Psql -h $LocalPgHost -p $LocalPgPort -U $LocalPgUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$LocalDbName'"
if ($exists -ne "1") {
    & $Psql -h $LocalPgHost -p $LocalPgPort -U $LocalPgUser -d postgres -c "CREATE DATABASE $LocalDbName;"
}

Write-Host "3/3 Preparing PG 16-compatible SQL (UTF-8 no BOM) and restoring into '$LocalDbName' ..." -ForegroundColor Cyan
$CompatDumpFile = $DumpFile -replace '\.sql$', '.pg16.sql'
$Utf8NoBom = [System.Text.UTF8Encoding]::new($false)
$reader = [System.IO.StreamReader]::new($DumpFile, $Utf8NoBom)
$writer = [System.IO.StreamWriter]::new($CompatDumpFile, $false, $Utf8NoBom)
try {
    while ($null -ne ($line = $reader.ReadLine())) {
        if ($line -match '^SET transaction_timeout\s*=') { continue }
        $writer.WriteLine($line)
    }
} finally {
    $reader.Dispose()
    $writer.Dispose()
}

& $Psql -v ON_ERROR_STOP=1 -h $LocalPgHost -p $LocalPgPort -U $LocalPgUser -d $LocalDbName -f "$CompatDumpFile"
if ($LASTEXITCODE -ne 0) { throw "psql restore failed!" }
Write-Host "Migration complete! Backup file preserved at: $DumpFile" -ForegroundColor Green
