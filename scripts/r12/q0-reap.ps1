# Round 12, the q0 lane: stops this lane's own playwright-cli daemons and their browsers that `close` no longer reaches
# (on 9 December an `open` reported failure while its browser came up, and the orphan held every lane's take for three
# minutes). Only sessions named r12-q0-*; daemon first, then its browser, as stopping-a-sitting says.
#   powershell -NoProfile -File scripts/r12/q0-reap.ps1
$d = @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*cliDaemon.js r12-q0-*' })
foreach ($p in $d) {
  $kids = @(Get-CimInstance Win32_Process -Filter "ParentProcessId=$($p.ProcessId)" | Where-Object { $_.Name -like 'chrom*' })
  try { Stop-Process -Id $p.ProcessId -Force -ErrorAction Stop; "stopped daemon $($p.ProcessId)" } catch { }
  foreach ($k in $kids) { try { Stop-Process -Id $k.ProcessId -Force -ErrorAction Stop; "stopped browser $($k.ProcessId)" } catch { } }
}
if ($d.Count -eq 0) { 'no r12-q0 daemons' }
