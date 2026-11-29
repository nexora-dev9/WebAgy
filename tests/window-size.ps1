#requires -Version 5.1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$runtime = Join-Path $root 'runtime\webview2'
Add-Type -AssemblyName System.Drawing
foreach ($assembly in @('Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll')) {
    $null = [Reflection.Assembly]::LoadFrom((Join-Path $runtime $assembly))
}
$launcher = [Reflection.Assembly]::LoadFrom((Join-Path $root 'WebAgy.exe'))
$getBounds = $launcher.GetType('WebAgy+WorkbenchWindow', $true).GetMethod('DefaultBounds', [Reflection.BindingFlags]'NonPublic,Static')

function Check-WindowSize([string]$Name, [Drawing.Rectangle]$Display, [Drawing.Rectangle]$WorkingArea, [int]$Width, [int]$Height) {
    $window = $getBounds.Invoke($null, @($Display, $WorkingArea))
    if ($window.Width -ne $Width -or $window.Height -ne $Height -or !$WorkingArea.Contains($window)) {
        throw ('Unexpected default window on ' + $Name + ' ' + $window)
    }
    $horizontalMargins = ($window.Left - $WorkingArea.Left) - ($WorkingArea.Right - $window.Right)
    $verticalMargins = ($window.Top - $WorkingArea.Top) - ($WorkingArea.Bottom - $window.Bottom)
    if ([Math]::Abs($horizontalMargins) -gt 1 -or [Math]::Abs($verticalMargins) -gt 1) {
        throw ('The window is not centered on ' + $Name)
    }
    "$Name returned ${Width}x${Height}"
}

Check-WindowSize '720p' ([Drawing.Rectangle]::new(0,0,1280,720)) ([Drawing.Rectangle]::new(0,0,1280,680)) 790 605
Check-WindowSize '1080p secondary display' ([Drawing.Rectangle]::new(-1920,0,1920,1080)) ([Drawing.Rectangle]::new(-1872,0,1872,1080)) 1185 908
Check-WindowSize '1440p' ([Drawing.Rectangle]::new(0,0,2560,1440)) ([Drawing.Rectangle]::new(0,0,2560,1368)) 1580 1210
Check-WindowSize '4K secondary display' ([Drawing.Rectangle]::new(2560,-2160,3840,2160)) ([Drawing.Rectangle]::new(2560,-2064,3840,2064)) 2370 1815
Check-WindowSize 'portrait display' ([Drawing.Rectangle]::new(0,0,1080,1920)) ([Drawing.Rectangle]::new(0,0,1080,1872)) 667 510
Check-WindowSize 'height-limited workspace' ([Drawing.Rectangle]::new(0,0,2560,1440)) ([Drawing.Rectangle]::new(0,200,2560,900)) 1175 900
Check-WindowSize 'width-limited workspace' ([Drawing.Rectangle]::new(0,0,2560,1440)) ([Drawing.Rectangle]::new(76,0,1100,1368)) 1100 842
