# Round 12, the g0 lane: state.sh's machine half (CPU, battery, live Playwright browsers, node processes).
$cpu = [int]((Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 1 -MaxSamples 2).CounterSamples | Measure-Object CookedValue -Average).Average
$b = Get-CimInstance Win32_Battery | Select-Object -First 1
$bat = if ($b) { "$($b.EstimatedChargeRemaining)% " + $(if ($b.BatteryStatus -eq 2) { 'mains' } else { "battery(status $($b.BatteryStatus))" }) } else { 'none' }
$all = @(Get-CimInstance Win32_Process -Filter "Name like '%chrom%' or Name like 'msedge%' or Name like 'headless_shell%'")
$br = @($all | Where-Object { ($_.Name -like 'headless_shell*' -or $_.CommandLine -like '*playwright_chromiumdev_profile*') -and $_.CommandLine -notlike '*--type=*' })
$daemons = @(Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" | Where-Object { $_.CommandLine -match 'cliDaemon' })
$sessions = ($daemons | ForEach-Object { if ($_.CommandLine -match '-s=([\w-]+)|--session[= ]([\w-]+)') { if ($matches[1]) { $matches[1] } else { $matches[2] } } else { '?' } }) -join ','
$node = @(Get-CimInstance Win32_Process -Filter "Name = 'node.exe'").Count
"cpu $cpu% | battery $bat | live playwright browsers $($br.Count) | cli daemons: $sessions | node processes $node"
