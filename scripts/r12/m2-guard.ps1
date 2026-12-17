# Round 12, the m2 lane: is the machine fit for a timed page? (notes/r12-m2.md, "How each batch is taken")
# Prints "ok", or what is wrong, comma-separated: on battery, Dota 2 (it shares the GPU), more live Playwright browsers
# than -MaxBrowsers (each counted by its own process, as the slot counts them; a script's own browser is one), the CPU
# over -MaxCpu % over 2 s (load that is not ours). Then " | cpu N% | top: name N%, ..." (the busiest processes) for the
# batch's state log. (Round 12, the m2b lane, after DECISIONS 480: free memory under -MinFreeMb MB, or under the
# M2_MIN_FREE_MB environment variable when -MinFreeMb is not given, is unfit too; 0, the default, asks nothing. The
# free memory is printed after the CPU.)
#   powershell -NoProfile -File scripts/r12/m2-guard.ps1 -MaxBrowsers 1 -MaxCpu 60
param([int]$MaxBrowsers = 1, [int]$MaxCpu = 60, [int]$MinFreeMb = -1)
if ($MinFreeMb -lt 0) { $MinFreeMb = [int]$env:M2_MIN_FREE_MB }
$bad = @()
$b = Get-CimInstance Win32_Battery | Select-Object -First 1
if ($b -and $b.BatteryStatus -ne 2) { $bad += "battery (status $($b.BatteryStatus), $($b.EstimatedChargeRemaining)%)" }
if (Get-Process dota2 -ErrorAction SilentlyContinue) { $bad += 'dota2' }
$all = @(Get-CimInstance Win32_Process -Filter "Name like '%chrom%' or Name like 'msedge%' or Name like 'headless_shell%'")
$br = @($all | Where-Object { ($_.Name -like 'headless_shell*' -or $_.CommandLine -like '*playwright_chromiumdev_profile*') -and $_.CommandLine -notlike '*--type=*' })
if ($br.Count -gt $MaxBrowsers) { $bad += "browsers $($br.Count)" }
$s1 = @{}
Get-Process | ForEach-Object { $s1[$_.Id] = $_.TotalProcessorTime.TotalMilliseconds }
$cpu = [int]((Get-Counter '\Processor(_Total)\% Processor Time' -SampleInterval 1 -MaxSamples 2).CounterSamples | Measure-Object CookedValue -Average).Average
$n = [Environment]::ProcessorCount
$top = Get-Process | ForEach-Object { if ($s1.ContainsKey($_.Id)) { [pscustomobject]@{ n = $_.ProcessName; d = ($_.TotalProcessorTime.TotalMilliseconds - $s1[$_.Id]) } } } |
  Group-Object n | ForEach-Object { [pscustomobject]@{ n = $_.Name; d = ($_.Group | Measure-Object d -Sum).Sum } } |
  Where-Object { $_.n -ne 'Idle' } | Sort-Object d -Descending | Select-Object -First 4
$tops = ($top | ForEach-Object { "$($_.n) $([int]($_.d / 20 / $n))%" }) -join ', '
if ($cpu -gt $MaxCpu) { $bad += "cpu $cpu%" }
$free = [int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
if ($MinFreeMb -gt 0 -and $free -lt $MinFreeMb) { $bad += "memory $free MB free" }
$word = if ($bad.Count) { $bad -join ', ' } else { 'ok' }
"$word | cpu $cpu% | free $free MB | top: $tops"
