# Round 12, the g0 lane: state.sh's machine half (CPU and its top three processes, battery, live Playwright browsers,
# playwright-cli sessions, node processes).
$cpu = [int]((Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 1 -MaxSamples 2).CounterSamples | Measure-Object CookedValue -Average).Average
$b = Get-CimInstance Win32_Battery | Select-Object -First 1
$bat = if ($b) { "$($b.EstimatedChargeRemaining)% " + $(if ($b.BatteryStatus -eq 2) { 'mains' } else { "battery(status $($b.BatteryStatus))" }) } else { 'none' }
$all = @(Get-CimInstance Win32_Process -Filter "Name like '%chrom%' or Name like 'msedge%' or Name like 'headless_shell%'")
$br = @($all | Where-Object { ($_.Name -like 'headless_shell*' -or $_.CommandLine -like '*playwright_chromiumdev_profile*') -and $_.CommandLine -notlike '*--type=*' })
$owners = ($br | ForEach-Object { $pp = Get-CimInstance Win32_Process -Filter "ProcessId=$($_.ParentProcessId)"; if ($pp -and $pp.CommandLine -match '(fake-camera|cliDaemon|r1\d-[\w-]+|playwright test|[\w-]+\.m?js)') { $matches[1] } else { '?' } }) -join ','
$node = @(Get-CimInstance Win32_Process -Filter "Name = 'node.exe'").Count
"cpu $cpu% | battery $bat | live playwright browsers $($br.Count) ($owners) | node processes $node"
