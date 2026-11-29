#requires -Version 5.1
param([string]$OutputDirectory = (Join-Path $PSScriptRoot 'dist'))
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$version = (Get-Content -LiteralPath (Join-Path $PSScriptRoot 'package.json') -Raw -Encoding UTF8 | ConvertFrom-Json).version
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
$runtimeFiles = @(
    '.gitignore','LICENSE','THIRD_PARTY_NOTICES.md','THIRD_PARTY_NOTICES.zh-CN.md',
    'index.html','app.js','i18n.js','style.css','app-icon.svg','app-icon.ico','app-icon-512.png','privacy.html','terms.html','help.html',
    'package.json','package-lock.json','server.mjs','workspace-files.mjs','workspace-agent.mjs','workspace-search-worker.mjs',
    'file-reader.mjs','document-worker.mjs','tunnel.mjs','oauth.mjs','skills.mjs','snapshots.mjs','history.mjs','errors.mjs',
    'Launch.ps1','Setup.ps1','Install-Tunnel.ps1','Login-Startup.ps1','pick-folder.ps1','secret.ps1','Start-WebAgy.cmd','Install-Dependencies.cmd'
)
foreach ($file in Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot 'licenses') -File -Recurse) {
    $runtimeFiles += $file.FullName.Substring($PSScriptRoot.Length + 1)
}
$sourceFiles = $runtimeFiles + @(
    '.gitattributes','llms.txt','Build.ps1','Pack.ps1','README.md','README.zh-CN.md','QUICKSTART.en.md',
    'SECURITY.md','SECURITY.zh-CN.md','CONTRIBUTING.md','CONTRIBUTING.zh-CN.md','CHANGELOG.md','CHANGELOG.zh-CN.md'
)
foreach ($folder in @('native','tests','docs','.github')) {
    foreach ($file in Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot $folder) -File -Recurse) { $sourceFiles += $file.FullName.Substring($PSScriptRoot.Length + 1) }
}
function Write-Package([string]$Destination, [string]$Prefix, [string[]]$Entries) {
    $stream = [IO.File]::Open($Destination, [IO.FileMode]::Create)
    $archive = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Create, $false)
    try {
        foreach ($relative in $Entries) {
            $source = Join-Path $PSScriptRoot $relative
            if (!(Test-Path -LiteralPath $source -PathType Leaf)) { throw ('Missing release file: ' + $relative) }
            $entryName = $Prefix + '/' + $relative.Replace('\','/')
            $null = [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $source, $entryName, [IO.Compression.CompressionLevel]::Optimal)
        }
    } finally { $archive.Dispose(); $stream.Dispose() }
}
$sourcePath = Join-Path $OutputDirectory ('WebAgy-' + $version + '-Source.zip')
Write-Package $sourcePath 'WebAgy-Source' $sourceFiles
$portableFiles = $runtimeFiles + @('WebAgy.exe','WebAgy.exe.config','WebAgy.WorkspaceHost.exe','.local\bin\node.exe',
    'runtime\webview2\Microsoft.Web.WebView2.Core.dll','runtime\webview2\Microsoft.Web.WebView2.WinForms.dll',
    'runtime\webview2\WebView2Loader.dll','runtime\webview2\LICENSE.txt')
foreach ($file in Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot 'node_modules') -File -Recurse -Force) { $portableFiles += $file.FullName.Substring($PSScriptRoot.Length + 1) }
$portablePath = Join-Path $OutputDirectory ('WebAgy-' + $version + '-Windows-x64.zip')
Write-Package $portablePath 'WebAgy' $portableFiles
$markers = @()
$configPath = Join-Path $PSScriptRoot '.local\state\config.json'
if (Test-Path -LiteralPath $configPath) {
    try { $private = ConvertFrom-Json -InputObject ([IO.File]::ReadAllText($configPath, [Text.Encoding]::UTF8)) -ErrorAction Stop }
    catch { throw 'Cannot parse private runtime configuration. Release validation stopped.' }
    $markers = @($private.key, $private.publicBase, $private.root) | Where-Object { $_ -and $_.Length -gt 8 }
}
$packages = @()
$localArchive = -join ([char[]]@(0x6D4B,0x8BD5,0x4F5C,0x54C1))
foreach ($artifact in @($sourcePath,$portablePath)) {
    $archive = [IO.Compression.ZipFile]::OpenRead($artifact)
    try {
        foreach ($entry in $archive.Entries) {
            if ($entry.FullName -match '/\.local/(?!bin/node\.exe$)' -or $entry.FullName -match '\.(encrypted|log|bak)$' -or $entry.FullName -match '/(config|running|history)\.json$' -or $entry.FullName -match '/(ngrok|cloudflared)\.exe$' -or ($entry.FullName.Split('/') | Where-Object { $_ -in $localArchive,'Test-Projects' })) { throw 'Private runtime data, local archive, or an unbundled client found in package.' }
            if ($entry.FullName -match '\.(md|html|css|js|mjs|json|ps1|cs|cmd|gitignore|gitattributes|yml|yaml|txt|svg|config|manifest)$' -or $entry.FullName -match '/LICENSE$') {
                $reader = [IO.StreamReader]::new($entry.Open())
                try { $text = $reader.ReadToEnd() } finally { $reader.Dispose() }
                foreach ($marker in $markers) { if ($text.Contains($marker)) { throw ('Private marker found in release entry: ' + $entry.FullName) } }
            }
        }
        $hashStream = [IO.File]::OpenRead($artifact)
        $algorithm = [Security.Cryptography.SHA256]::Create()
        try { $digest = [BitConverter]::ToString($algorithm.ComputeHash($hashStream)).Replace('-','') }
        finally { $algorithm.Dispose(); $hashStream.Dispose() }
        $packages += [ordered]@{file=[IO.Path]::GetFileName($artifact);bytes=(Get-Item -LiteralPath $artifact).Length;sha256=$digest;entries=$archive.Entries.Count;privateRuntimeExcluded=$true;privateMarkersAbsent=$true}
    } finally { $archive.Dispose() }
}
$report = [ordered]@{checkedAt=[DateTime]::UtcNow.ToString('o');version=$version;passed=$true;packages=$packages}
$report | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $OutputDirectory 'Package-Verification.json') -Encoding utf8
$packages | ForEach-Object { "$($_.sha256.ToLowerInvariant())  $($_.file)" } | Set-Content -LiteralPath (Join-Path $OutputDirectory 'SHA256SUMS.txt') -Encoding ascii
$report | ConvertTo-Json -Depth 5 -Compress
