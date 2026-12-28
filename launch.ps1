$ErrorActionPreference = 'Stop'
$appDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
$appFile = Join-Path $appDirectory 'index.html'
if (-not (Test-Path -LiteralPath $appFile)) { throw "SafeShe app file not found: $appFile" }
$appUrl = ([System.Uri]$appFile).AbsoluteUri
$browsers = @(
    (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),
    (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe'),
    (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe')
) | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
if ($browsers) {
    Start-Process -FilePath $browsers -ArgumentList @("--app=$appUrl",'--new-window') | Out-Null
} else {
    Start-Process -FilePath $appUrl | Out-Null
}
