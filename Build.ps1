#requires -Version 5.1
param([switch]$ToolsOnly, [string]$WebView2SdkDirectory)
$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path -LiteralPath $compiler)) { throw 'The Windows .NET Framework 4.x C# compiler is required.' }
$sourcePath = Join-Path $PSScriptRoot 'native\WebAgy.cs'
$iconPath = Join-Path $PSScriptRoot 'app-icon.ico'
& $compiler /nologo /target:exe /platform:x64 /optimize+ /reference:System.Web.Extensions.dll ('/out:' + (Join-Path $PSScriptRoot 'WebAgy.WorkspaceHost.exe')) (Join-Path $PSScriptRoot 'native\WorkspaceHost.cs')
if ($LASTEXITCODE) { throw 'Could not build the workspace helper.' }
if ($ToolsOnly) { Write-Output 'Built WebAgy.WorkspaceHost.exe.'; return }
$sdkVersion = '1.0.3856.49'
if (!$WebView2SdkDirectory) {
    $cache = Join-Path $PSScriptRoot ".local\webview2-sdk\$sdkVersion"
    $archive = Join-Path $cache 'sdk.zip'
    $WebView2SdkDirectory = Join-Path $cache 'package'
    if (!(Test-Path -LiteralPath (Join-Path $WebView2SdkDirectory 'runtimes\win-x64\native\WebView2Loader.dll'))) {
        New-Item -ItemType Directory -Path $cache -Force | Out-Null
        $uri = "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$sdkVersion/microsoft.web.webview2.$sdkVersion.nupkg"
        Invoke-WebRequest -UseBasicParsing -Uri $uri -OutFile $archive -TimeoutSec 60
        Expand-Archive -LiteralPath $archive -DestinationPath $WebView2SdkDirectory -Force
    }
}
$managedDirectory = @($WebView2SdkDirectory, (Join-Path $WebView2SdkDirectory 'lib\net462'), (Join-Path $WebView2SdkDirectory 'lib\net45')) |
    Where-Object { Test-Path -LiteralPath (Join-Path $_ 'Microsoft.Web.WebView2.WinForms.dll') } | Select-Object -First 1
if (!$managedDirectory) { throw 'The .NET Framework WebView2 assemblies are missing.' }
$sdkFiles = @(
    (Join-Path $managedDirectory 'Microsoft.Web.WebView2.Core.dll'),
    (Join-Path $managedDirectory 'Microsoft.Web.WebView2.WinForms.dll'),
    (Join-Path $WebView2SdkDirectory 'runtimes\win-x64\native\WebView2Loader.dll')
)
foreach ($file in $sdkFiles) {
    $item = Get-Item -LiteralPath $file
    $signature = Get-AuthenticodeSignature -LiteralPath $file
    if ($item.VersionInfo.FileVersion -ne $sdkVersion -or $signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation(?:,|$)') {
        throw ('Unexpected or unsigned WebView2 SDK file: ' + $item.Name)
    }
}
$runtime = Join-Path $PSScriptRoot 'runtime\webview2'
New-Item -ItemType Directory -Path $runtime -Force | Out-Null
Copy-Item -LiteralPath $sdkFiles -Destination $runtime -Force
$license = Join-Path $WebView2SdkDirectory 'LICENSE.txt'
if (Test-Path -LiteralPath $license) { Copy-Item -LiteralPath $license -Destination (Join-Path $runtime 'LICENSE.txt') -Force }
$manifest = Join-Path $PSScriptRoot 'native\WebAgy.manifest'
& $compiler /nologo /target:winexe /platform:x64 /optimize+ /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:System.Web.Extensions.dll ('/reference:' + ($sdkFiles[0..1] -join ',')) ('/win32icon:' + $iconPath) ('/win32manifest:' + $manifest) ('/out:' + (Join-Path $PSScriptRoot 'WebAgy.exe')) $sourcePath
if ($LASTEXITCODE) { throw 'Could not build the desktop launcher.' }
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'native\WebAgy.exe.config') -Destination $PSScriptRoot -Force
Write-Output 'Built WebAgy.exe.'
