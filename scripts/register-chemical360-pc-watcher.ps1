<#
.SYNOPSIS
    One-time registration of the Chemical360-PC-AutoDeploy scheduled task on this PC.
.DESCRIPTION
    Run in PowerShell:
      powershell -ExecutionPolicy Bypass -File .\scripts\register-chemical360-pc-watcher.ps1
#>

$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path $PSScriptRoot -Parent
$ScriptPath = Join-Path $ProjectRoot "scripts\watch-chemical360.ps1"
$TaskName = "Chemical360-PC-AutoDeploy"

$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$ScriptPath`"" -WorkingDirectory $ProjectRoot
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes 1) -RepetitionDuration (New-TimeSpan -Days 3650)
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 15)

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null

Write-Host "Registered scheduled task '$TaskName' (every 1 minute) for $ProjectRoot" -ForegroundColor Green
Write-Host "Logs will be written to C:\Chemical360-PC-Logs\autodeploy.log" -ForegroundColor Cyan
