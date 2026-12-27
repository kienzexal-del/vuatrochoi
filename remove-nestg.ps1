# ==============================================================================
# VUA TRO CHOI - NESTG LAUNCHER CLEANER & STEAM INJECTION REMOVER
# Usage (PowerShell Admin):
#   irm https://raw.githubusercontent.com/kienzexal-del/vuatrochoi/main/remove-nestg.ps1 | iex
# ==============================================================================

$ErrorActionPreference = 'SilentlyContinue'
$TargetDir = if ($env:NESTG_DIR) { $env:NESTG_DIR } else { 'D:\APP\nestg launcher' }
$Keyword = 'nestg'
$Timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'

$DesktopDir = [Environment]::GetFolderPath('Desktop')
if (-not $DesktopDir -or -not (Test-Path $DesktopDir)) { $DesktopDir = Join-Path $env:USERPROFILE 'Desktop' }
$BackupDir = Join-Path $DesktopDir "VTCH_NestG_Backup_$Timestamp"
$LogFile = Join-Path $DesktopDir "VTCH_NestG_CleanLog_$Timestamp.txt"

$script:Logs = New-Object System.Collections.Generic.List[string]
$script:BackupCreated = $false
$script:NeedReboot = $false

function Write-Log {
    param([string]$Msg, [string]$Color = 'Gray')
    $line = "[$(Get-Date -Format 'HH:mm:ss')] $Msg"
    $script:Logs.Add($line)
    Write-Host $line -ForegroundColor $Color
}

function Ensure-BackupDir {
    if (-not $script:BackupCreated) {
        New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
        $script:BackupCreated = $true
    }
}

function Quarantine-File {
    param([string]$FilePath, [string]$Reason)
    if (Test-Path -LiteralPath $FilePath) {
        Ensure-BackupDir
        $leaf = Split-Path -Leaf $FilePath
        $dest = Join-Path $BackupDir $leaf
        if (Test-Path -LiteralPath $dest) {
            $dest = Join-Path $BackupDir ("{0}_{1}" -f (Get-Random -Minimum 100 -Maximum 999), $leaf)
        }
        try {
            Move-Item -LiteralPath $FilePath -Destination $dest -Force -ErrorAction Stop
            Write-Log "  [QUARANTINED] $FilePath -> $dest ($Reason)" 'Yellow'
            return $true
        } catch {
            Write-Log "  [WARN] Could not move $FilePath : $($_.Exception.Message)" 'Red'
            return $false
        }
    }
    return $false
}

# Helper for MoveFileEx (delete locked files on next reboot)
$moveFileCode = @'
using System;
using System.Runtime.InteropServices;
public class VtchFileCleaner {
    [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
    public static extern bool MoveFileEx(string lpExistingFileName, string lpNewFileName, int dwFlags);
    public const int MOVEFILE_DELAY_UNTIL_REBOOT = 0x4;
}
'@
try { Add-Type -TypeDefinition $moveFileCode -ErrorAction SilentlyContinue } catch {}

function Force-RemovePath {
    param([string]$PathToRemove)
    if (-not (Test-Path -LiteralPath $PathToRemove)) { return }

    Write-Log "  Taking ownership & unlocking: $PathToRemove" 'Cyan'
    $isDir = Test-Path -LiteralPath $PathToRemove -PathType Container
    if ($isDir) {
        & takeown.exe /F "$PathToRemove" /R /D Y 2>&1 | Out-Null
        & icacls.exe "$PathToRemove" /grant "*S-1-5-32-544:F" /T /C /Q 2>&1 | Out-Null
        & attrib.exe -R -S -H "$PathToRemove\*" /S /D 2>&1 | Out-Null
        & attrib.exe -R -S -H "$PathToRemove" 2>&1 | Out-Null
    } else {
        & takeown.exe /F "$PathToRemove" 2>&1 | Out-Null
        & icacls.exe "$PathToRemove" /grant "*S-1-5-32-544:F" /C /Q 2>&1 | Out-Null
        & attrib.exe -R -S -H "$PathToRemove" 2>&1 | Out-Null
    }

    try {
        Remove-Item -LiteralPath $PathToRemove -Recurse -Force -ErrorAction Stop
        Write-Log "  [DELETED] $PathToRemove" 'Green'
    } catch {
        Write-Log "  [LOCKED] Direct delete failed for $PathToRemove, trying cmd rmdir..." 'Yellow'
        if ($isDir) {
            & cmd.exe /c "rd /s /q `"$PathToRemove`"" 2>&1 | Out-Null
        } else {
            & cmd.exe /c "del /f /q `"$PathToRemove`"" 2>&1 | Out-Null
        }
    }

    if (Test-Path -LiteralPath $PathToRemove) {
        Write-Log "  [REBOOT-DELETE] Still locked by OS/driver, scheduling delete on reboot: $PathToRemove" 'Red'
        if ($isDir) {
            Get-ChildItem -LiteralPath $PathToRemove -Recurse -Force -ErrorAction SilentlyContinue | Sort-Object { $_.FullName.Length } -Descending | ForEach-Object {
                [VtchFileCleaner]::MoveFileEx($_.FullName, $null, [VtchFileCleaner]::MOVEFILE_DELAY_UNTIL_REBOOT) | Out-Null
            }
        }
        [VtchFileCleaner]::MoveFileEx($PathToRemove, $null, [VtchFileCleaner]::MOVEFILE_DELAY_UNTIL_REBOOT) | Out-Null
        $script:NeedReboot = $true
    }
}

# 0. Check Admin
$currentPrincipal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $currentPrincipal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host ''
    Write-Host '[ERROR] Vui long mo PowerShell bang quyen ADMINISTRATOR (Run as Administrator) roi chay lai!' -ForegroundColor Red
    Write-Host ''
    return
}

Write-Host ''
Write-Host '====================================================================' -ForegroundColor Cyan
Write-Host '  VUA TRO CHOI - NESTG LAUNCHER CLEANER & STEAM UN-INJECTOR' -ForegroundColor Cyan
Write-Host '====================================================================' -ForegroundColor Cyan
Write-Log "Target folder : $TargetDir" 'White'
Write-Log "Keyword       : $Keyword" 'White'

$EscapedTarget = [regex]::Escape($TargetDir)

# 1. Stop Steam & Kill NestG processes
Write-Log ''
Write-Log '[1/6] Stopping Steam & killing NestG processes...' 'Cyan'

# Kill NestG processes first
$procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue
$killedCount = 0
foreach ($p in $procs) {
    $exe = [string]$p.ExecutablePath
    $cmd = [string]$p.CommandLine
    $pname = [string]$p.Name
    if (($exe -and ($exe -match $EscapedTarget -or $exe -match $Keyword)) -or
        ($cmd -and ($cmd -match $EscapedTarget -or $cmd -match $Keyword)) -or
        ($pname -match $Keyword)) {
        if ($p.ProcessId -ne $PID) {
            Write-Log "  [KILL] PID=$($p.ProcessId) Name=$($p.Name) Path=$exe" 'Yellow'
            & taskkill.exe /F /PID $p.ProcessId /T 2>&1 | Out-Null
            $killedCount++
        }
    }
}
if ($killedCount -eq 0) { Write-Log '  No running NestG process found.' 'DarkGray' }

# Close Steam to unlock any injected DLLs
foreach ($sp in @('steam', 'steamwebhelper', 'steamservice')) {
    $running = Get-Process -Name $sp -ErrorAction SilentlyContinue
    if ($running) {
        Write-Log "  [STOP STEAM] Stopping $sp to unlock injected DLLs..." 'Yellow'
        $running | Stop-Process -Force -ErrorAction SilentlyContinue
    }
}
Start-Sleep -Seconds 2

# 2. Stop & Remove Windows Services / Drivers pointing to NestG
Write-Log ''
Write-Log '[2/6] Checking Windows Services & Drivers...' 'Cyan'
$svcRemoved = 0
$services = Get-CimInstance Win32_Service -ErrorAction SilentlyContinue
foreach ($s in $services) {
    $sp = [string]$s.PathName
    $sn = [string]$s.Name
    $sd = [string]$s.DisplayName
    if ($sn -match '^(GameNetworkService|WinDivert|BFE)$') { continue }
    if (($sp -and ($sp -match $EscapedTarget -or $sp -match $Keyword)) -or ($sn -match $Keyword) -or ($sd -match $Keyword)) {
        Write-Log "  [REMOVE SERVICE] $($s.Name) ($($s.DisplayName)) -> $sp" 'Yellow'
        & sc.exe stop "$($s.Name)" 2>&1 | Out-Null
        Start-Sleep -Milliseconds 500
        & sc.exe delete "$($s.Name)" 2>&1 | Out-Null
        $svcRemoved++
    }
}
# Also check kernel driver registry keys under Services
Get-ChildItem 'HKLM:\SYSTEM\CurrentControlSet\Services' -ErrorAction SilentlyContinue | ForEach-Object {
    $kname = $_.PSChildName
    if ($kname -match '^(GameNetworkService|WinDivert|BFE)$') { return }
    $img = (Get-ItemProperty -LiteralPath $_.PSPath -Name 'ImagePath' -ErrorAction SilentlyContinue).ImagePath
    if (($img -and ($img -match $EscapedTarget -or $img -match $Keyword)) -or ($kname -match $Keyword)) {
        Write-Log "  [REMOVE DRIVER/SVC] $kname -> $img" 'Yellow'
        & sc.exe stop "$kname" 2>&1 | Out-Null
        Start-Sleep -Milliseconds 500
        & sc.exe delete "$kname" 2>&1 | Out-Null
        $svcRemoved++
    }
}
if ($svcRemoved -eq 0) { Write-Log '  No NestG services/drivers found.' 'DarkGray' }

# 3. Remove Scheduled Tasks
Write-Log ''
Write-Log '[3/6] Checking Scheduled Tasks...' 'Cyan'
$taskRemoved = 0
Get-ScheduledTask -ErrorAction SilentlyContinue | ForEach-Object {
    $t = $_
    $match = ($t.TaskName -match $Keyword) -or ($t.TaskPath -match $Keyword)
    if (-not $match -and $t.Actions) {
        foreach ($a in $t.Actions) {
            if (([string]$a.Execute -match $EscapedTarget) -or ([string]$a.Execute -match $Keyword) -or
                ([string]$a.Arguments -match $EscapedTarget) -or ([string]$a.Arguments -match $Keyword)) {
                $match = $true
                break
            }
        }
    }
    if ($match) {
        Write-Log "  [REMOVE TASK] $($t.TaskPath)$($t.TaskName)" 'Yellow'
        Unregister-ScheduledTask -TaskName $t.TaskName -TaskPath $t.TaskPath -Confirm:$false -ErrorAction SilentlyContinue
        $taskRemoved++
    }
}
if ($taskRemoved -eq 0) { Write-Log '  No NestG scheduled tasks found.' 'DarkGray' }

# 4. Clean Registry Run, Startup folders, IFEO, Uninstall entries
Write-Log ''
Write-Log '[4/6] Cleaning Startup, Registry Run, IFEO & Uninstall entries...' 'Cyan'
$regCleaned = 0

$runKeys = @(
    'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run',
    'HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce',
    'HKLM:\Software\Microsoft\Windows\CurrentVersion\Run',
    'HKLM:\Software\Microsoft\Windows\CurrentVersion\RunOnce',
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Run'
)
foreach ($rk in $runKeys) {
    if (Test-Path $rk) {
        $props = Get-ItemProperty -Path $rk -ErrorAction SilentlyContinue
        $props.PSObject.Properties | Where-Object { $_.Name -notmatch '^PS(Path|ParentPath|ChildName|Drive|Provider)$' } | ForEach-Object {
            $val = [string]$_.Value
            if (($_.Name -match $Keyword) -or ($val -match $EscapedTarget) -or ($val -match $Keyword)) {
                Write-Log "  [REMOVE REG RUN] $rk -> $($_.Name) = $val" 'Yellow'
                Remove-ItemProperty -Path $rk -Name $_.Name -Force -ErrorAction SilentlyContinue
                $regCleaned++
            }
        }
    }
}

# Check IFEO hijack on steam.exe
$ifeoPath = 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Image File Execution Options\steam.exe'
if (Test-Path $ifeoPath) {
    $dbg = (Get-ItemProperty -Path $ifeoPath -Name 'Debugger' -ErrorAction SilentlyContinue).Debugger
    if ($dbg) {
        Write-Log "  [REMOVE IFEO HIJACK] steam.exe Debugger = $dbg" 'Red'
        Remove-ItemProperty -Path $ifeoPath -Name 'Debugger' -Force -ErrorAction SilentlyContinue
        $regCleaned++
    }
}

# Check Startup folders
$startupDirs = @(
    (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Startup'),
    'C:\ProgramData\Microsoft\Windows\Start Menu\Programs\Startup'
)
$wsh = New-Object -ComObject WScript.Shell
foreach ($sd in $startupDirs) {
    if (Test-Path $sd) {
        Get-ChildItem -LiteralPath $sd -Force -ErrorAction SilentlyContinue | ForEach-Object {
            $hit = ($_.Name -match $Keyword)
            if (-not $hit -and $_.Extension -eq '.lnk') {
                try {
                    $sc = $wsh.CreateShortcut($_.FullName)
                    if (($sc.TargetPath -match $EscapedTarget) -or ($sc.TargetPath -match $Keyword) -or ($sc.Arguments -match $Keyword)) {
                        $hit = $true
                    }
                } catch {}
            }
            if ($hit) {
                Write-Log "  [REMOVE STARTUP] $($_.FullName)" 'Yellow'
                Remove-Item -LiteralPath $_.FullName -Force -ErrorAction SilentlyContinue
                $regCleaned++
            }
        }
    }
}

# Check Uninstall registry keys
$uninstallRoots = @(
    'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall',
    'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall',
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall'
)
foreach ($ur in $uninstallRoots) {
    if (Test-Path $ur) {
        Get-ChildItem -Path $ur -ErrorAction SilentlyContinue | ForEach-Object {
            $p = Get-ItemProperty -LiteralPath $_.PSPath -ErrorAction SilentlyContinue
            $blob = "$($_.PSChildName) $($p.DisplayName) $($p.InstallLocation) $($p.UninstallString)"
            if (($blob -match $Keyword) -or ($blob -match $EscapedTarget)) {
                Write-Log "  [REMOVE UNINSTALL KEY] $($_.PSPath) ($($p.DisplayName))" 'Yellow'
                Remove-Item -LiteralPath $_.PSPath -Recurse -Force -ErrorAction SilentlyContinue
                $regCleaned++
            }
        }
    }
}
if ($regCleaned -eq 0) { Write-Log '  No NestG registry/startup entries found.' 'DarkGray' }

# 5. Clean Steam Injection (Proxy DLLs, steam.cfg, NestG files in Steam folder)
Write-Log ''
Write-Log '[5/6] Scanning Steam directory for injected DLLs & hijacks...' 'Cyan'

$steamPaths = New-Object System.Collections.Generic.List[string]
$regSteam = (Get-ItemProperty 'HKCU:\Software\Valve\Steam' -Name 'SteamPath' -ErrorAction SilentlyContinue).SteamPath
if ($regSteam) {
    $norm = $regSteam -replace '/', '\'
    if (Test-Path -LiteralPath $norm) { $steamPaths.Add($norm) }
}
foreach ($fallback in @('C:\Program Files (x86)\Steam', 'D:\Steam', 'D:\Game\Steam', 'D:\Game\P steam')) {
    if ((Test-Path -LiteralPath (Join-Path $fallback 'steam.exe')) -and ($steamPaths -notcontains $fallback)) {
        $steamPaths.Add($fallback)
    }
}

# Classic Windows System32 proxy DLL names & known CN Steam injector DLLs that Valve NEVER ships in Steam root
$proxyDlls = @(
    'hid.dll', 'version.dll', 'winmm.dll', 'xinput1_4.dll', 'xinput1_3.dll',
    'dwmapi.dll', 'wsock32.dll', 'dinput8.dll', 'lpk.dll', 'uxtheme.dll',
    'wtsapi32.dll', 'netapi32.dll', 'iphlpapi.dll', 'winhttp.dll', 'dxgi.dll',
    'cloud_redirect.dll', 'OpenSteamTool.dll', 'steamtools.dll', 'GreenLuma_2024_x86.dll', 'GreenLuma_2024_x64.dll'
)

$steamCleaned = 0
foreach ($sDir in $steamPaths) {
    Write-Log "  Inspecting Steam folder: $sDir" 'White'

    # 5a. Check proxy DLLs
    foreach ($dll in $proxyDlls) {
        $full = Join-Path $sDir $dll
        if (Test-Path -LiteralPath $full) {
            $sig = Get-AuthenticodeSignature -FilePath $full -ErrorAction SilentlyContinue
            $signer = if ($sig -and $sig.SignerCertificate) { $sig.SignerCertificate.Subject } else { 'UNSIGNED' }
            if ($signer -notmatch 'Valve') {
                Quarantine-File -FilePath $full -Reason "Proxy DLL in Steam root (Signer: $signer)" | Out-Null
                $steamCleaned++
            }
        }
    }

    # 5b. Check any file/folder in Steam root or config matching nestg
    Get-ChildItem -LiteralPath $sDir -Force -ErrorAction SilentlyContinue | Where-Object { $_.Name -match $Keyword } | ForEach-Object {
        if ($_.PSIsContainer) {
            Force-RemovePath -PathToRemove $_.FullName
        } else {
            Quarantine-File -FilePath $_.FullName -Reason 'NestG file in Steam root' | Out-Null
        }
        $steamCleaned++
    }

    # 5c. Check steam.cfg (often used by CN injectors to block Steam auto-update)
    $steamCfg = Join-Path $sDir 'steam.cfg'
    if (Test-Path -LiteralPath $steamCfg) {
        $cfgText = Get-Content -LiteralPath $steamCfg -Raw -ErrorAction SilentlyContinue
        if ($cfgText -match 'BootStrapperInhibitAll|nestg|Inhibit') {
            Quarantine-File -FilePath $steamCfg -Reason 'steam.cfg blocking Steam updates/repair' | Out-Null
            $steamCleaned++
        }
    }

    # 5c2. Check OpenSteamTool / SteamTools plugin folder (config\stplug-in)
    $stPluginDir = Join-Path $sDir 'config\stplug-in'
    if (Test-Path -LiteralPath $stPluginDir) {
        Ensure-BackupDir
        $destPlugin = Join-Path $BackupDir 'stplug-in'
        try {
            Move-Item -LiteralPath $stPluginDir -Destination $destPlugin -Force -ErrorAction Stop
            Write-Log "  [QUARANTINED] $stPluginDir -> $destPlugin (OpenSteamTool/SteamTools Lua plugin dir)" 'Yellow'
            $steamCleaned++
        } catch {
            Write-Log "  [WARN] Could not move $stPluginDir : $($_.Exception.Message)" 'Red'
        }
    }

    # 5d. Check all unsigned DLLs directly in Steam root (report only if unknown)
    Get-ChildItem -LiteralPath $sDir -Filter '*.dll' -File -ErrorAction SilentlyContinue | ForEach-Object {
        $sig = Get-AuthenticodeSignature -FilePath $_.FullName -ErrorAction SilentlyContinue
        if (-not $sig -or $sig.Status -ne 'Valid') {
            Write-Log "  [INFO - UNSIGNED DLL IN STEAM] $($_.Name) (Size: $($_.Length) bytes, Modified: $($_.LastWriteTime))" 'Magenta'
        }
    }
}

# Check Desktop Steam shortcuts to ensure none were hijacked to NestG
$shortcutSearchDirs = @(
    $DesktopDir,
    'C:\Users\Public\Desktop',
    (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'),
    'C:\ProgramData\Microsoft\Windows\Start Menu\Programs'
)
foreach ($scDir in $shortcutSearchDirs) {
    if (Test-Path $scDir) {
        Get-ChildItem -LiteralPath $scDir -Filter '*.lnk' -Recurse -ErrorAction SilentlyContinue | ForEach-Object {
            try {
                $sc = $wsh.CreateShortcut($_.FullName)
                if (($_.Name -match $Keyword) -or ($sc.TargetPath -match $EscapedTarget) -or ($sc.TargetPath -match $Keyword)) {
                    Write-Log "  [REMOVE SHORTCUT] $($_.FullName) -> $($sc.TargetPath)" 'Yellow'
                    Remove-Item -LiteralPath $_.FullName -Force -ErrorAction SilentlyContinue
                    $steamCleaned++
                }
            } catch {}
        }
    }
}
if ($steamCleaned -eq 0) { Write-Log '  No obvious Steam injection files detected.' 'DarkGray' }

# 6. Delete Target Folder & AppData / ProgramData Traces
Write-Log ''
Write-Log '[6/6] Deleting NestG folder & AppData/ProgramData traces...' 'Cyan'

if (Test-Path -LiteralPath $TargetDir) {
    Force-RemovePath -PathToRemove $TargetDir
} else {
    Write-Log "  Target folder not found (already removed?): $TargetDir" 'DarkGray'
}

$traceRoots = @($env:APPDATA, $env:LOCALAPPDATA, 'C:\ProgramData', 'C:\APP', 'D:\APP')
foreach ($tr in $traceRoots) {
    if ($tr -and (Test-Path -LiteralPath $tr)) {
        Get-ChildItem -LiteralPath $tr -Force -ErrorAction SilentlyContinue | Where-Object { $_.Name -match $Keyword } | ForEach-Object {
            Force-RemovePath -PathToRemove $_.FullName
        }
    }
}

# Save log
$script:Logs | Out-File -FilePath $LogFile -Encoding UTF8 -Force

Write-Host ''
Write-Host '====================================================================' -ForegroundColor Green
Write-Host '  HOAN TAT GO BO NESTG LAUNCHER!' -ForegroundColor Green
Write-Host "  File log : $LogFile" -ForegroundColor White
if ($script:BackupCreated) {
    Write-Host "  File Steam da cach ly : $BackupDir" -ForegroundColor Yellow
}
if ($script:NeedReboot) {
    Write-Host '  [QUAN TRONG] Co file bi khoa boi driver -> KHOI DONG LAI MAY DE XOA SACH!' -ForegroundColor Red
} else {
    Write-Host '  Ban co the mo lai Steam (tu file steam.exe goc) de kiem tra.' -ForegroundColor Green
}
Write-Host '====================================================================' -ForegroundColor Green
Write-Host ''
