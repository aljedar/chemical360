<#
.SYNOPSIS
    One-time registration of the Chemical360-AutoDeploy scheduled task on Jcsms.
.DESCRIPTION
    Run as Administrator inside D:\CHEMICAL360 on Jcsms:
      powershell -ExecutionPolicy Bypass -File .\scripts\register-chemical360-autodeploy.ps1
#>

$ErrorActionPreference = "Stop"

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Warning "Please run PowerShell as Administrator."
    exit 1
}

$ProjectRoot = Split-Path $PSScriptRoot -Parent
$ScriptPath = Join-Path $ProjectRoot "scripts\auto-deploy-chemical360.ps1"
$TaskName = "Chemical360-AutoDeploy"

$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$ScriptPath`"" -WorkingDirectory $ProjectRoot
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 1) -RepetitionDuration (New-TimeSpan -Days 3650)
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 15)

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null

Write-Host "Registered scheduled task '$TaskName' (every 1 minute) for $ProjectRoot" -ForegroundColor Green
Write-Host "Logs will be written to C:\Chemical360-Backups\deploy.log" -ForegroundColor Cyan
