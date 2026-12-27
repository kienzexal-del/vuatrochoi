$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Clear-Host
Write-Host ""
Write-Host " ===========================================================================" -ForegroundColor Cyan
Write-Host "   [VUA TRO CHOI] - CONG CU THU THAP LOG PHAN TICH LOI MAT KET NOI SCUM     " -ForegroundColor Cyan
Write-Host " ===========================================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host " [*] Cong cu chi doc log mang & log game SCUM (khong thu thap mat khau/key)." -ForegroundColor Gray
Write-Host " [*] Dang thu thap du lieu, vui long cho khoang 10-20 giay..." -ForegroundColor Yellow
Write-Host ""

$ts = Get-Date -Format "yyyyMMdd_HHmmss"
$desktop = [Environment]::GetFolderPath("Desktop")
if (-not $desktop -or -not (Test-Path $desktop)) { $desktop = $env:TEMP }
$outFile = Join-Path $desktop "VTCH_SCUM_Log_$ts.txt"

$sb = New-Object System.Text.StringBuilder
function Add-Line([string]$text = "") { [void]$sb.AppendLine($text) }
function Add-Section([string]$title) {
    Add-Line ""
    Add-Line ("=" * 78)
    Add-Line "  $title"
    Add-Line ("=" * 78)
}

Add-Line "VUA TRO CHOI - SCUM DISCONNECT DIAGNOSTIC LOG"
Add-Line "Timestamp : $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss zzz')"
Add-Line "OS        : $([System.Environment]::OSVersion.VersionString)"
Add-Line "IsAdmin   : $(([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator))"

# ---------------------------------------------------------------------------
# 1. VUA TRO CHOI SERVICE & WINDIVERT STATUS
# ---------------------------------------------------------------------------
Write-Host " [1/7] Kiem tra dich vu Vua Tro Choi & WinDivert..." -ForegroundColor Cyan
Add-Section "1. VUA TRO CHOI SERVICE & WINDIVERT"

$appDir = "C:\ProgramData\VuaTroChoi"
$gns = Get-CimInstance Win32_Process -Filter "Name='GameNetworkService.exe' OR Name='winws.exe'" -ErrorAction SilentlyContinue
if ($gns) {
    foreach ($p in $gns) {
        Add-Line "[RUNNING] $($p.Name) | PID=$($p.ProcessId)"
        Add-Line "  Path: $($p.ExecutablePath)"
        Add-Line "  Cmd : $($p.CommandLine)"
    }
} else {
    Add-Line "[NOT RUNNING] GameNetworkService.exe / winws.exe"
}

foreach ($drv in @("WinDivert", "WinDivert14", "BFE")) {
    $q = sc.exe query $drv 2>&1 | Out-String
    $state = ($q -split "`n" | Where-Object { $_ -match "STATE|1060" } | Select-Object -First 1)
    if ($state) { Add-Line "Service $drv : $($state.Trim())" }
}

foreach ($f in @("files\list-steam.txt", "files\exclude-games.txt")) {
    $fp = Join-Path $appDir $f
    if (Test-Path $fp) {
        $lines = Get-Content -Path $fp -ErrorAction SilentlyContinue
        Add-Line ""
        Add-Line "--- $f ($($lines.Count) lines) ---"
        $lines | Select-Object -First 120 | ForEach-Object { Add-Line "  $_" }
    } else {
        Add-Line "[MISSING] $fp"
    }
}

# ---------------------------------------------------------------------------
# 2. NETWORK ADAPTERS, DNS, PROXY, VPN, ISP
# ---------------------------------------------------------------------------
Write-Host " [2/7] Kiem tra card mang, DNS, Proxy, nha mang..." -ForegroundColor Cyan
Add-Section "2. NETWORK, DNS, PROXY & ISP"

$adapters = Get-NetAdapter -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Up' }
foreach ($a in $adapters) {
    $dns4 = (Get-DnsClientServerAddress -InterfaceIndex $a.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue).ServerAddresses -join ", "
    $dns6 = (Get-DnsClientServerAddress -InterfaceIndex $a.ifIndex -AddressFamily IPv6 -ErrorAction SilentlyContinue).ServerAddresses -join ", "
    Add-Line "Adapter: $($a.Name) ($($a.InterfaceDescription)) | Link=$($a.LinkSpeed)"
    Add-Line "  DNSv4: $dns4 | DNSv6: $dns6"
}

$inet = Get-ItemProperty "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings" -ErrorAction SilentlyContinue
Add-Line "WinINET ProxyEnable=$($inet.ProxyEnable) | ProxyServer=$($inet.ProxyServer)"

try {
    $ispJson = curl.exe -s --max-time 6 "http://ip-api.com/json/?fields=status,country,regionName,isp,org,as" 2>$null
    if ($ispJson) { Add-Line "ISP Info: $ispJson" }
} catch {}

# ---------------------------------------------------------------------------
# 3. SCUM GAME LOGS (%LOCALAPPDATA%\SCUM\Saved\Logs)
# ---------------------------------------------------------------------------
Write-Host " [3/7] Doc log game SCUM..." -ForegroundColor Cyan
Add-Section "3. SCUM GAME LOGS"

$scumLogDirs = @(
    (Join-Path $env:LOCALAPPDATA "SCUM\Saved\Logs"),
    (Join-Path $env:USERPROFILE "AppData\Local\SCUM\Saved\Logs")
) | Select-Object -Unique

$foundLogs = @()
foreach ($d in $scumLogDirs) {
    if (Test-Path $d) {
        $foundLogs += Get-ChildItem -Path $d -Filter "*.log" -File -ErrorAction SilentlyContinue
    }
}
$foundLogs = $foundLogs | Sort-Object LastWriteTime -Descending

$serverIPs = New-Object System.Collections.Generic.HashSet[string]

if ($foundLogs.Count -eq 0) {
    Add-Line "[NOT FOUND] Khong tim thay file log SCUM trong %LOCALAPPDATA%\SCUM\Saved\Logs"
} else {
    Add-Line "Found $($foundLogs.Count) log file(s):"
    foreach ($lf in ($foundLogs | Select-Object -First 5)) {
        Add-Line "  - $($lf.Name) | Size=$([math]::Round($lf.Length/1KB,1)) KB | Modified=$($lf.LastWriteTime.ToString('yyyy-MM-dd HH:mm:ss'))"
    }

    $pattern = "Disconnect|Lost|Timeout|Timed out|EAC|EasyAntiCheat|AntiCheat|BattlEye|Steam|Auth|UNetConnection|NetDriver|TravelFailure|Failure|Error|Warning.*Net|Socket|Packet|Kick|Reject|Closed|PendingNetGame|Browse|IpNetDriver|Beacon|EOS|Epic"
    foreach ($lf in ($foundLogs | Select-Object -First 2)) {
        Add-Line ""
        Add-Line ">>> FILTERED NETWORK/DISCONNECT LINES FROM: $($lf.Name) <<<"
        $allLines = Get-Content -Path $lf.FullName -ErrorAction SilentlyContinue
        # Extract candidate server IP:port
        foreach ($ln in $allLines) {
            if ($ln -match "\b(\d{1,3}(?:\.\d{1,3}){3}):(\d{4,5})\b") {
                $ip = $Matches[1]
                if ($ip -notmatch "^(127\.|0\.|10\.|192\.168\.|169\.254\.)") {
                    [void]$serverIPs.Add($ip)
                }
            }
        }
        $matched = $allLines | Where-Object { $_ -match $pattern }
        $matched | Select-Object -Last 140 | ForEach-Object { Add-Line $_ }

        Add-Line ""
        Add-Line ">>> LAST 120 RAW LINES OF: $($lf.Name) <<<"
        $allLines | Select-Object -Last 120 | ForEach-Object { Add-Line $_ }
    }
}

# ---------------------------------------------------------------------------
# 4. EASY ANTI-CHEAT (EAC) / EOS LOGS
# ---------------------------------------------------------------------------
Write-Host " [4/7] Doc log Easy Anti-Cheat (EAC / EOS)..." -ForegroundColor Cyan
Add-Section "4. EASY ANTI-CHEAT (EAC / EOS) LOGS"

$eacDirs = @(
    (Join-Path $env:APPDATA "EasyAntiCheat"),
    (Join-Path $env:LOCALAPPDATA "EasyAntiCheat"),
    (Join-Path $env:PROGRAMDATA "EasyAntiCheat")
)
$eacLogs = @()
foreach ($ed in $eacDirs) {
    if (Test-Path $ed) {
        $eacLogs += Get-ChildItem -Path $ed -Filter "*.log" -Recurse -File -ErrorAction SilentlyContinue
    }
}
$eacLogs = $eacLogs | Sort-Object LastWriteTime -Descending
if ($eacLogs.Count -eq 0) {
    Add-Line "[NONE] Khong tim thay file .log trong thu muc EasyAntiCheat."
} else {
    foreach ($el in ($eacLogs | Select-Object -First 2)) {
        Add-Line "--- $($el.FullName) (Modified: $($el.LastWriteTime.ToString('yyyy-MM-dd HH:mm:ss'))) ---"
        Get-Content -Path $el.FullName -Tail 80 -ErrorAction SilentlyContinue | ForEach-Object { Add-Line $_ }
    }
}

# ---------------------------------------------------------------------------
# 5. ACTIVE GAME CONNECTIONS & DNS CACHE
# ---------------------------------------------------------------------------
Write-Host " [5/7] Quet ket noi mang & DNS Cache cua SCUM/EAC/Steam..." -ForegroundColor Cyan
Add-Section "5. ACTIVE CONNECTIONS & DNS CACHE"

$gameProcs = Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -match "SCUM|EasyAntiCheat|GameNetworkService|steam" }
if ($gameProcs) {
    $pids = $gameProcs.Id
    Add-Line "Active related processes:"
    foreach ($gp in $gameProcs) { Add-Line "  - $($gp.ProcessName) (PID=$($gp.Id))" }

    $conns = Get-NetTCPConnection -ErrorAction SilentlyContinue | Where-Object { $pids -contains $_.OwningProcess -and $_.RemoteAddress -notmatch "^(0\.0\.0\.0|127\.0\.0\.1|::|::1)$" }
    Add-Line ""
    Add-Line "Active TCP connections:"
    foreach ($c in ($conns | Select-Object -First 40)) {
        $pname = ($gameProcs | Where-Object { $_.Id -eq $c.OwningProcess } | Select-Object -First 1).ProcessName
        Add-Line "  TCP [$pname] $($c.LocalAddress):$($c.LocalPort) -> $($c.RemoteAddress):$($c.RemotePort) ($($c.State))"
    }

    $udps = Get-NetUDPEndpoint -ErrorAction SilentlyContinue | Where-Object { $pids -contains $_.OwningProcess }
    Add-Line "Active UDP endpoints count: $($udps.Count)"
} else {
    Add-Line "SCUM khong dang mo luc quet."
}

Add-Line ""
Add-Line "DNS Cache (SCUM / EAC / Epic / G-Portal / Steam / BattlEye):"
$dnsCache = Get-DnsClientCache -ErrorAction SilentlyContinue | Where-Object {
    $_.Entry -match "scum|gamepires|epic|eac|easy|g-portal|gportal|battlemetrics|battleye|steam|valve|akamai|cloudflare|amazon|aws"
} | Select-Object -First 80
foreach ($dc in $dnsCache) {
    Add-Line "  $($dc.Entry) -> $($dc.Data) (TTL=$($dc.TimeToLive))"
}

# ---------------------------------------------------------------------------
# 6. REACHABILITY TESTS (STEAM, EAC/EOS, BATTLEMETRICS, SCUM SERVER IPs)
# ---------------------------------------------------------------------------
Write-Host " [6/7] Kiem tra ket noi Steam, EAC/EOS & ping server SCUM..." -ForegroundColor Cyan
Add-Section "6. ENDPOINT REACHABILITY & SCUM SERVER PING"

$endpoints = @(
    @{ Name = "Steam Store"; Url = "https://store.steampowered.com/" },
    @{ Name = "Steam API"; Url = "https://api.steampowered.com/" },
    @{ Name = "Steam Community"; Url = "https://steamcommunity.com/" },
    @{ Name = "EAC CDN"; Url = "https://modules-cdn.eac-prod.on.epicgames.com/" },
    @{ Name = "Epic Online Services API"; Url = "https://api.epicgames.dev/" },
    @{ Name = "BattleMetrics API"; Url = "https://api.battlemetrics.com/" }
)
foreach ($ep in $endpoints) {
    $res = curl.exe -s -o NUL -w "HTTP=%{http_code} Time=%{time_total}s IP=%{remote_ip}" --max-time 6 $ep.Url 2>&1
    Add-Line ("  {0,-26} : {1}" -f $ep.Name, $res)
}

if ($serverIPs.Count -gt 0) {
    Add-Line ""
    Add-Line "Detected SCUM Server IP(s) from log:"
    foreach ($sip in ($serverIPs | Select-Object -First 3)) {
        Add-Line "--- Ping 5 packets to $sip ---"
        $pingOut = ping.exe -n 5 -w 1500 $sip 2>&1 | Out-String
        Add-Line $pingOut.Trim()
    }
} else {
    Add-Line ""
    Add-Line "No external SCUM server IP detected in log."
}

# ---------------------------------------------------------------------------
# 7. SAVE REPORT
# ---------------------------------------------------------------------------
Write-Host " [7/7] Dang luu file log ra Desktop..." -ForegroundColor Cyan
Add-Section "7. END OF DIAGNOSTIC LOG"
[System.IO.File]::WriteAllText($outFile, $sb.ToString(), [System.Text.Encoding]::UTF8)

try { Set-Clipboard -Value $outFile } catch {}

Write-Host ""
Write-Host " ===========================================================================" -ForegroundColor Green
Write-Host "   HOAN TAT! DA LUU FILE LOG PHAN TICH TAI:" -ForegroundColor Green
Write-Host "   $outFile" -ForegroundColor White
Write-Host " ===========================================================================" -ForegroundColor Green
Write-Host "   -> Hay gui file .txt nay cho Admin (Zalo/Telegram) de kiem tra ngay!" -ForegroundColor Yellow
Write-Host ""

try { Start-Process explorer.exe "/select,`"$outFile`"" } catch {}
