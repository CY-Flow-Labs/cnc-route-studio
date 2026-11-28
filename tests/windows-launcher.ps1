$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
. (Join-Path $project '一鍵開啟CNC模擬器.ps1')

if (Test-Path (Join-Path $project 'dist')) { throw 'Run this smoke test in a fresh checkout.' }
if (Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue) {
    throw 'Port 4173 must be available for this test.'
}
$server = $null
try {
    $url = Start-CncPreview $project
    if ($url -ne 'http://127.0.0.1:4173/') { throw 'Unexpected preview URL.' }
    $serverId = (Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 4173 -State Listen).OwningProcess
    $server = Get-Process -Id $serverId
    if (-not (Test-Path (Join-Path $project 'dist/index.html'))) { throw 'First launch did not build the site.' }
    $again = Start-CncPreview $project
    if ($again -ne $url -or $server.HasExited) { throw 'Second launch did not reuse the listener.' }
} finally {
    if ($server -and -not $server.HasExited) { $server.Kill(); $server.WaitForExit() }
}

$foreign = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 4173)
$foreign.Start()
try {
    $refused = $false
    try { Start-CncPreview $project }
    catch { $refused = $_.Exception.Message -like '*4173*其他程式*' }
    if (-not $refused -or -not $foreign.Server.IsBound) { throw 'A foreign listener must be preserved and reported.' }
} finally {
    $foreign.Stop()
}
