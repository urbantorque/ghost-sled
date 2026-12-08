#!/usr/bin/env bash
# Round 8, the light lane: takes the one browser slot (two until 21 November) exactly as browser-slot.sh does (an atomic mkdir under
# the main checkout's shots/r8/slots, the same owner file, the same stale rule), asking every 0.3 s rather than
# every 20 s, so a lane that takes and gives back in a tight loop does not hold both slots between its own turns. Prints
# the slot; give it back with browser-slot.sh give <lane>.
# (Round 11, after a capture loop orphaned by its stopped wrapper took the slot through here on 1 December: the same
# rules as browser-slot.sh's take. A hold is stale only after 4 hours, not 90 minutes; the owner file is read back
# before the slot is called this lane's; and a lane that gave the slot under 15 s ago waits its turn. After the 3
# December bugcheck: 10 s after any lane's give before any take, a 0.5 s poll like browser-slot.sh's, and a take whose
# caller has gone exits.)
#   scripts/playtest/slot-take.sh <lane> [minutes]
SLOTS="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
lane="$1"; deadline=$(( $(date +%s) + ${2:-60} * 60 ))
[ -z "$lane" ] && { echo "usage: slot-take.sh <lane> [minutes]"; exit 1; }
mkdir -p "$SLOTS"
# (Round 11, DECISIONS 442: an unread holder's time is a live hold, never a stale one. A `cut` killed mid-read gave 0,
# and a live hold was removed under clear4's open browser on 3 December.)
fresh() { case "$1" in ''|*[!0-9]*) return 0 ;; esac; [ $(( $(date +%s) - $1 )) -le "$2" ]; }
# (Round 11, DECISIONS 442: a take waits while any playwright Chrome or Edge is open on the machine, a lane's or not:
# from 10:09 to 10:25 on 4 December one from outside Ghost Sled ran beside a lane's. Asked only when the slot is free.)
# (DECISIONS 444: Playwright's own headless_shell counts too, as a `playwright test` run opens one: another project's
# was missed on 4 December.)
# (Round 12, DECISIONS 451, the owner's word: a browser is counted by its own process, as browser-slot.sh counts it; a
# count that cannot be read counts as a browser open.)
pw_open() {
  local n
  n=$(powershell.exe -NoProfile -NonInteractive -Command "@(Get-CimInstance Win32_Process -Filter \"Name like '%chrom%' or Name like 'msedge%' or Name like 'headless_shell%'\" | Where-Object { (\$_.Name -like 'headless_shell*' -or \$_.CommandLine -like '*playwright_chromiumdev_profile*') -and \$_.CommandLine -notlike '*--type=*' }).Count" 2>/dev/null | tr -d '\r ')
  case "$n" in ''|*[!0-9]*) return 0 ;; esac
  [ "$n" -gt 0 ]
}
# (Round 12, DECISIONS 452: the same short lock as browser-slot.sh's, over the last look at the heavy slot and the mkdir,
# so a browser take here and a heavy take there never both take in the same second.)
take_lock() {
  local m
  while ! mkdir "$SLOTS/take.lock" 2>/dev/null; do
    m=$(stat -c %Y "$SLOTS/take.lock" 2>/dev/null || echo 0)
    case "$m" in ''|*[!0-9]*) m=0 ;; esac
    [ "$m" != 0 ] && [ $(( $(date +%s) - m )) -gt 30 ] && rmdir "$SLOTS/take.lock" 2>/dev/null
    sleep 0.2
  done
}
take_unlock() { rmdir "$SLOTS/take.lock" 2>/dev/null; }
# (DECISIONS 455: as browser-slot.sh's take, no take here while a heavy take waits: a want-heavy-<lane> file under 45 s old.)
want_heavy() {
  local f m
  for f in "$SLOTS"/want-heavy-*; do
    [ -e "$f" ] || continue
    m=$(stat -c %Y "$f" 2>/dev/null)
    case "$m" in ''|*[!0-9]*) continue ;; esac
    [ $(( $(date +%s) - m )) -le 45 ] && return 0
  done
  return 1
}
while :; do
  for s in 1; do  # one browser on the machine since the 21 November crash with two
    d="$SLOTS/slot$s"
    if [ -f "$d/owner" ]; then
      [ "$(cut -d' ' -f1 "$d/owner")" = "$lane" ] && { echo "slot$s"; exit 0; }
      since=$(cut -d' ' -f2 "$d/owner" 2>/dev/null)
      fresh "$since" 14400 || rm -rf "$d"
    fi
    gave=$(cat "$SLOTS/gave-$lane" 2>/dev/null || echo 0)
    anygave=$(cat "$SLOTS/gave-any" 2>/dev/null || echo 0)
    # (Round 12, DECISIONS 450: and never while a heavy job holds the heavy slot, as browser-slot.sh's take.)
    if [ $(( $(date +%s) - gave )) -ge 15 ] && [ $(( $(date +%s) - anygave )) -ge 10 ] && [ ! -d "$d" ] && [ ! -d "$SLOTS/heavy" ] && ! want_heavy && ! pw_open; then
      take_lock
      if [ ! -d "$SLOTS/heavy" ] && mkdir "$d" 2>/dev/null; then
        echo "$lane $(date +%s)" > "$d/owner"
        take_unlock
        [ "$(cut -d' ' -f1 "$d/owner" 2>/dev/null)" = "$lane" ] && { echo "slot$s"; exit 0; }
      else
        take_unlock
      fi
    fi
  done
  [ "$(date +%s)" -gt "$deadline" ] && { echo "no slot"; exit 2; }
  kill -0 "$PPID" 2>/dev/null || { echo "the caller has gone"; exit 3; }
  sleep 0.5
done
