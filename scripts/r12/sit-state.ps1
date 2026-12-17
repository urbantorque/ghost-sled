# Round 12, the sitting (notes/r12-sit.md): the machine beside a part, one line, and whether it is fit for a timed take.
# The first word is "fit", or what is wrong, comma-separated: on battery; under -MinFreeMb MB free (1500); a live
# Playwright browser (each counted by its own process, as the slot counts them) beyond -MaxBrowsers (0 before a take:
# the lane's own is closed then). Then: the battery, the CPU over 2 s, free memory, the owner's OLED Care screensaver
# (any *.scr process), the owner's Ableton Live (its processes and their CPU seconds so far, so a part's share is the
# difference over its time), the live browsers, and the busiest processes. Nothing here stops or touches a process.
#   powershell -NoProfile -File scripts/r12/sit-state.ps1 [-MaxBrowsers 0] [-MinFreeMb 1500]
param([int]$MaxBrowsers = 0, [int]$MinFreeMb = 1500)
$bad = @()
$b = Get-CimInstance Win32_Battery | Select-Object -First 1
$bat = if ($b) { "$($b.EstimatedChargeRemaining)% " + $(if ($b.BatteryStatus -eq 2) { 'mains' } else { "battery(status $($b.BatteryStatus))" }) } else { 'none' }
if ($b -and $b.BatteryStatus -ne 2) { $bad += "battery" }
$all = @(Get-CimInstance Win32_Process -Filter "Name like '%chrom%' or Name like 'msedge%' or Name like 'headless_shell%'")
$br = @($all | Where-Object { ($_.Name -like 'headless_shell*' -or $_.CommandLine -like '*playwright_chromiumdev_profile*') -and $_.CommandLine -notlike '*--type=*' })
if ($br.Count -gt $MaxBrowsers) { $bad += "browsers $($br.Count)" }
$s1 = @{}
Get-Process | ForEach-Object { $s1[$_.Id] = $_.TotalProcessorTime.TotalMilliseconds }
$cpu = [int]((Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 1 -MaxSamples 2).CounterSamples | Measure-Object CookedValue -Average).Average
$n = [Environment]::ProcessorCount
$top = Get-Process | ForEach-Object { if ($s1.ContainsKey($_.Id)) { [pscustomobject]@{ n = $_.ProcessName; d = ($_.TotalProcessorTime.TotalMilliseconds - $s1[$_.Id]) } } } |
  Group-Object n | ForEach-Object { [pscustomobject]@{ n = $_.Name; d = ($_.Group | Measure-Object d -Sum).Sum } } |
  Where-Object { $_.n -ne 'Idle' } | Sort-Object d -Descending | Select-Object -First 3
$tops = ($top | ForEach-Object { "$($_.n) $([int]($_.d / 20 / $n))%" }) -join ', '
$free = [int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
if ($free -lt $MinFreeMb) { $bad += "memory $free MB" }
$saver = if (@(Get-CimInstance Win32_Process -Filter "Name like '%.scr'").Count) { 'screensaver PLAYING' } else { 'no screensaver' }
$live = @(Get-Process | Where-Object { $_.ProcessName -like 'Ableton Live*' })
$abl = if ($live.Count) { "ABLETON LIVE running ($($live.Count)), cpu-s $([math]::Round(($live | Measure-Object { $_.TotalProcessorTime.TotalSeconds } -Sum).Sum, 1))" } else { 'no Ableton Live' }
$word = if ($bad.Count) { $bad -join ', ' } else { 'fit' }
"$word | $bat | cpu $cpu% | free $free MB | $saver | $abl | live playwright browsers $($br.Count) | top: $tops"
