$TargetFile = "$PSScriptRoot\release-final\FleetPro-win32-x64\FleetPro.exe"
$ShortcutFile = "$env:USERPROFILE\Desktop\FleetPro.lnk"
$WScriptShell = New-Object -ComObject WScript.Shell
$Shortcut = $WScriptShell.CreateShortcut($ShortcutFile)
$Shortcut.TargetPath = $TargetFile
$Shortcut.WorkingDirectory = "$PSScriptRoot\release-final\FleetPro-win32-x64"
$Shortcut.Save()
Write-Host "Shortcut created at $ShortcutFile"
