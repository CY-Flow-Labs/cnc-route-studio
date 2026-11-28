$ErrorActionPreference = 'Stop'

function Get-CncPreviewOwner($Port, $VitePath) {
    $listeners = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
        Where-Object { $_.LocalAddress -in @('127.0.0.1', '0.0.0.0', '::') })
    foreach ($listener in $listeners) {
        $process = Get-CimInstance Win32_Process -Filter "ProcessId = $($listener.OwningProcess)"
        $commandPattern = '(?:^|\s)"?' + [regex]::Escape($VitePath) + '"?\s+preview(?:\s|$)'
        if ($process.Name -ne 'node.exe' -or $process.CommandLine -notmatch $commandPattern) {
            throw "連接埠 $Port 已由其他程式使用。請釋放該連接埠後重試。"
        }
    }
    return ($listeners.Count -gt 0)
}

function Start-CncPreview($ProjectPath) {
    $port = 4173
    $url = "http://127.0.0.1:$port/"
    $vite = Join-Path $ProjectPath 'node_modules\vite\bin\vite.js'
    if (-not (Get-CncPreviewOwner $port $vite)) {
        if (-not (Test-Path -LiteralPath $vite -PathType Leaf)) {
            throw '請先在專案目錄執行 npm ci 安裝套件。'
        }
        if (-not (Test-Path -LiteralPath (Join-Path $ProjectPath 'dist\index.html') -PathType Leaf)) {
            Push-Location -LiteralPath $ProjectPath
            try {
                & npm.cmd run build | Out-Host
                if ($LASTEXITCODE -ne 0) { throw '建置失敗。請在專案目錄執行 npm run build 查看錯誤。' }
            } finally {
                Pop-Location
            }
        }
        $node = (Get-Command node.exe -ErrorAction Stop).Source
        Start-Process -FilePath $node -ArgumentList @(
            ('"{0}"' -f $vite), 'preview', '--host', '127.0.0.1', '--port', "$port", '--strictPort'
        ) -WorkingDirectory $ProjectPath -WindowStyle Hidden
    }
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        if (Get-CncPreviewOwner $port $vite) {
            try {
                $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
                if ($response.StatusCode -eq 200) { return $url }
            } catch {
                # The listener can appear before Vite finishes initializing.
            }
        }
        Start-Sleep -Milliseconds 250
    }
    throw '預覽伺服器未就緒。請在專案目錄執行 npm run preview 查看錯誤。'
}

if ($MyInvocation.InvocationName -ne '.') {
    try {
        $url = Start-CncPreview $PSScriptRoot
        Start-Process -FilePath $url
    } catch {
        Add-Type -AssemblyName PresentationFramework
        [void][System.Windows.MessageBox]::Show($_.Exception.Message, 'CNC 模擬器')
        exit 1
    }
}
