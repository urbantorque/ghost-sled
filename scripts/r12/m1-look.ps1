# One look at the machine for q2's guarded sitting: headless Chrome processes (any project), the top-level automation
# browsers' ids (a headless shell, or Chrome or Edge launched for automation: our configs launch Chrome by its channel),
# battery status, Dota 2, CPU load. Output: HS BAT DOTA CPU top:<ids> auto:
$p = Get-CimInstance Win32_Process
$hs = @($p | Where-Object { $_.Name -like 'headless_shell*' -or $_.Name -like 'chrome-headless-shell*' })
$isAuto = { param($c) $c -like '*--remote-debugging-pipe*' -or $c -like '*--remote-debugging-port*' -or $c -like '*--enable-automation*' -or $c -like '*--headless*' }
$top = @($p | Where-Object {
  $c = [string]$_.CommandLine
  $c -notlike '*--type=*' -and (($_.Name -like 'headless_shell*' -or $_.Name -like 'chrome-headless-shell*') -or (($_.Name -eq 'chrome.exe' -or $_.Name -eq 'msedge.exe' -or $_.Name -eq 'chromium.exe') -and (& $isAuto $c)))
} | ForEach-Object { $_.ProcessId })
$bat = (Get-CimInstance Win32_Battery).BatteryStatus
$dota = @(Get-Process dota2 -ErrorAction SilentlyContinue).Count
$cpu = (Get-CimInstance Win32_Processor).LoadPercentage
"$($hs.Count) $bat $dota $cpu top:$($top -join ',') auto:"
