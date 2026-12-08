# Round 12, the g1 lane (g0's others.ps1 for its own session): live Playwright browsers on the machine that are not this lane's (a browser's own process, as
# the slot counts them, whose parent is not a playwright-cli daemon of the r12-g1 session). Another page on the GPU
# inflates the GPU's time by query (notes/r11-perf.md 3d), so a timed job waits for none.
$br = @(Get-CimInstance Win32_Process -Filter "Name like '%chrom%' or Name like 'msedge%' or Name like 'headless_shell%'" | Where-Object { ($_.Name -like 'headless_shell*' -or $_.CommandLine -like '*playwright_chromiumdev_profile*') -and $_.CommandLine -notlike '*--type=*' })
$n = 0
foreach ($b in $br) { $pp = Get-CimInstance Win32_Process -Filter "ProcessId=$($b.ParentProcessId)"; if (-not ($pp -and $pp.CommandLine -match 'r12-g1')) { $n++ } }
$n
