#requires -Version 5.1
param([Parameter(Mandatory)][ValidateSet('Status', 'Enable', 'Disable')][string]$Action)
$ErrorActionPreference = 'Stop'
$key = 'Software\Microsoft\Windows\CurrentVersion\Run'
$name = 'WebAgy'
$launcher = Join-Path $PSScriptRoot 'WebAgy.exe'
$command = '"' + $launcher + '" --startup'
$registry = if ($Action -eq 'Enable') {
    if (!(Test-Path -LiteralPath $launcher -PathType Leaf)) { throw 'The WebAgy launcher is missing.' }
    if ($command.Length -gt 260) { throw 'The WebAgy launcher path is too long for Windows startup.' }
    [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey($key)
} else {
    [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey($key, ($Action -eq 'Disable'))
}
try {
    if (!$registry) { Write-Output 'disabled'; return }
    if ($Action -eq 'Enable') {
        $registry.SetValue($name, $command, [Microsoft.Win32.RegistryValueKind]::String)
    } elseif ($Action -eq 'Disable' -and $registry.GetValue($name) -eq $command) {
        $registry.DeleteValue($name, $false)
    }
    if ($registry.GetValue($name) -eq $command) { Write-Output 'enabled' } else { Write-Output 'disabled' }
} finally { if ($registry) { $registry.Dispose() } }
