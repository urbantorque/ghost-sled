#!/usr/bin/env bash
# Round 8: the laptop blue-screens under load (DECISIONS 365, notes/r8-lanes.md), so lanes share one browser slot (two until a crash with two on 21 November).
# Take a slot before opening a playwright browser and give it back when the browser is closed:
#   scripts/playtest/browser-slot.sh take <lane>      waits for the slot (one since 21 November) however long it takes, prints it
#   (Until 22 November a take gave up after 40 min, and callers that did not check went on to open a second browser.)
#   scripts/playtest/browser-slot.sh give <lane>      gives back whatever slot <lane> holds
#   scripts/playtest/browser-slot.sh who              lists the slots held, by whom and since when
# A slot is a directory under the main checkout's shots/r8/slots (mkdir is atomic, so two lanes never take the same
# one). A slot held for more than 4 hours is stale (a lane that died) and may be taken. (Round 11: 90 minutes until
# then, which let a take open a second browser beside a long hold. A take now reads its owner file back before it says
# the slot is its own, and a lane that has just given the slot waits 15 s before it may take it again, so the others
# get their turn.)
# (Round 11, 3 December, after a 0xD1 bugcheck three minutes after one lane gave the slot and another took it in the
# same second: every take waits until 10 s have passed since any lane gave the slot, so a closing browser's GPU process
# is gone before the next opens; every take polls every 0.5 s (a 20 s poll lost every race to slot-take.sh's 0.3 s);
# and a take whose caller has gone exits rather than taking the slot for nobody.)
#   scripts/playtest/browser-slot.sh take-heavy <lane>   the one heavy slot (a full vitest, a lab sweep, generate-ghosts,
#   scripts/playtest/browser-slot.sh give-heavy <lane>   a production build): one lane at a time on the whole machine
#   (take-heavy gives up after an hour with exit 2, and exits 3 if its caller has gone; take gives up after 6 hours.)
SLOTS="C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r8/slots"
mkdir -p "$SLOTS"
cmd="$1"; lane="$2"
now() { date +%s; }
# (Round 11, DECISIONS 442: an unread holder's time is a live hold, never a stale one. A `cut` killed mid-read gave 0,
# and a live hold was removed under clear4's open browser on 3 December.)
fresh() { case "$1" in ''|*[!0-9]*) return 0 ;; esac; [ $(( $(now) - $1 )) -le "$2" ]; }
# (Round 11, DECISIONS 442: a take waits while any playwright Chrome or Edge is open on the machine, a lane's or not:
# from 10:09 to 10:25 on 4 December one from outside Ghost Sled ran beside a lane's. Asked only when the slot is free.)
# (DECISIONS 444: Playwright's own headless_shell counts too, as a `playwright test` run opens one: another project's
# was missed on 4 December.)
# (Round 12, DECISIONS 451, the owner's word: a browser is counted by its own process, a playwright Chrome, Edge or
# headless_shell with no `--type=`, not by its children. A renderer left behind by a browser that had gone, PID 15836,
# another project's, held every take from 8 December, and 449 took the slot by hand past it. A count that cannot be
# read now counts as a browser open.)
pw_open() {
  local n
  n=$(powershell.exe -NoProfile -NonInteractive -Command "@(Get-CimInstance Win32_Process -Filter \"Name like '%chrom%' or Name like 'msedge%' or Name like 'headless_shell%'\" | Where-Object { (\$_.Name -like 'headless_shell*' -or \$_.CommandLine -like '*playwright_chromiumdev_profile*') -and \$_.CommandLine -notlike '*--type=*' }).Count" 2>/dev/null | tr -d '\r ')
  case "$n" in ''|*[!0-9]*) return 0 ;; esac
  [ "$n" -gt 0 ]
}
# (Round 12, DECISIONS 452: one short lock over a take's last look and its mkdir, shared by the browser take, the heavy
# take and slot-take.sh. On 9 December a browser take and a heavy take passed their looks in the same second and both
# took, twice (r12-g0's notes, "Incidents"). A lock older than 30 s is a take that died inside it.)
take_lock() {
  local m
  while ! mkdir "$SLOTS/take.lock" 2>/dev/null; do
    m=$(stat -c %Y "$SLOTS/take.lock" 2>/dev/null || echo 0)
    case "$m" in ''|*[!0-9]*) m=0 ;; esac
    [ "$m" != 0 ] && [ $(( $(now) - m )) -gt 30 ] && rmdir "$SLOTS/take.lock" 2>/dev/null
    sleep 0.2
  done
}
take_unlock() { rmdir "$SLOTS/take.lock" 2>/dev/null; }
# (Round 12, DECISIONS 455: a browser take polls every 0.5 s and a heavy take every 15 s, so with four lanes taking the
# browser by turns a heavy take would never win the gap between them. A waiting heavy take now leaves a want-heavy-<lane>
# file, touched on every poll, and a browser take waits while one is under 45 s old. A lane that gave the heavy slot
# under 2 minutes ago neither wants nor takes it, so the browser lanes get their turn between two heavy jobs.)
want_heavy() {
  local f m
  for f in "$SLOTS"/want-heavy-*; do
    [ -e "$f" ] || continue
    m=$(stat -c %Y "$f" 2>/dev/null)
    case "$m" in ''|*[!0-9]*) continue ;; esac
    [ $(( $(now) - m )) -le 45 ] && return 0
  done
  return 1
}
case "$cmd" in
  take-heavy)
    [ -z "$lane" ] && { echo "usage: take-heavy <lane>"; exit 1; }
    d="$SLOTS/heavy"; deadline=$(( $(now) + 3600 )); w="$SLOTS/want-heavy-$lane"
    while :; do
      if [ -f "$d/owner" ]; then
        [ "$(cut -d' ' -f1 "$d/owner")" = "$lane" ] && { rm -f "$w"; echo heavy; exit 0; }
        since=$(cut -d' ' -f2 "$d/owner" 2>/dev/null)
        # (Round 12, DECISIONS 466: a heavy hold is stale after 4 hours, as a browser slot is. Until 11 December it was 1 hour,
        # the same as this take's own wait, so a take that had waited its hour removed r1's live economy grid at 1 h 8 min,
        # and a suite and then a lane's browser ran beside it.)
        fresh "$since" 14400 || rm -rf "$d"
      fi
      # (Round 12, DECISIONS 450: never a heavy job beside an open browser. A heavy take also waits while a lane holds the
      # browser slot, and while any live playwright browser is open on the machine, ours or another project's. A live
      # browser is its own process, so a renderer left behind by a browser that has gone does not hold this take.)
      busy=0
      hgave=$(cat "$SLOTS/gave-heavy-$lane" 2>/dev/null || echo 0)
      case "$hgave" in ''|*[!0-9]*) hgave=0 ;; esac
      if [ $(( $(now) - hgave )) -lt 120 ]; then busy=1; else touch "$w"; fi
      [ -d "$SLOTS/slot1" ] && busy=1
      [ "$busy" = 0 ] && pw_open && busy=1
      # (DECISIONS 452: the last look and the mkdir under the lock the browser take shares, so the two never both take.)
      if [ "$busy" = 0 ]; then
        take_lock
        if [ ! -d "$SLOTS/slot1" ] && mkdir "$d" 2>/dev/null; then echo "$lane $(now)" > "$d/owner"; take_unlock; rm -f "$w"; echo heavy; exit 0; fi
        take_unlock
      fi
      [ "$(now)" -gt "$deadline" ] && { rm -f "$w"; echo "the heavy slot was not free for an hour"; exit 2; }
      kill -0 "$PPID" 2>/dev/null || { rm -f "$w"; echo "the caller has gone"; exit 3; }
      sleep 15
    done ;;
  give-heavy)
    d="$SLOTS/heavy"
    [ -f "$d/owner" ] && [ "$(cut -d' ' -f1 "$d/owner")" = "$lane" ] && rm -rf "$d" && echo "$(now)" > "$SLOTS/gave-heavy-$lane" && echo "gave heavy"; exit 0 ;;
  take)
    [ -z "$lane" ] && { echo "usage: take <lane>"; exit 1; }
    deadline=$(( $(now) + 6 * 3600 ))
    while :; do
      for s in 1; do  # one browser on the machine since the 21 November crash with two
        d="$SLOTS/slot$s"
        if [ -d "$d" ] && [ -f "$d/owner" ]; then
          since=$(cut -d' ' -f2 "$d/owner" 2>/dev/null)
          [ "$(cut -d' ' -f1 "$d/owner")" = "$lane" ] && { echo "slot$s"; exit 0; }
          fresh "$since" 14400 || rm -rf "$d"
        fi
        # (A lane that gave the slot under 15 s ago waits its turn.)
        gave=$(cat "$SLOTS/gave-$lane" 2>/dev/null || echo 0)
        anygave=$(cat "$SLOTS/gave-any" 2>/dev/null || echo 0)
        # (Round 12, DECISIONS 450: and never while a heavy job holds the heavy slot. DECISIONS 455: nor while one waits.)
        # (DECISIONS 452: the last look at the heavy slot and the mkdir under the lock the heavy take shares.)
        if [ $(( $(now) - gave )) -ge 15 ] && [ $(( $(now) - anygave )) -ge 10 ] && [ ! -d "$d" ] && [ ! -d "$SLOTS/heavy" ] && ! want_heavy && ! pw_open; then
          take_lock
          if [ ! -d "$SLOTS/heavy" ] && mkdir "$d" 2>/dev/null; then
            echo "$lane $(now)" > "$d/owner"
            take_unlock
            [ "$(cut -d' ' -f1 "$d/owner" 2>/dev/null)" = "$lane" ] && { echo "slot$s"; exit 0; }
          else
            take_unlock
          fi
        fi
      done
      [ "$(now)" -gt "$deadline" ] && { echo "no slot free after 6 hours"; exit 2; }
      kill -0 "$PPID" 2>/dev/null || { echo "the caller has gone"; exit 3; }
      sleep 0.5
    done ;;
  give)
    # (Round 12, j1: the gave stamps are written before the slot is removed, so a take that finds the slot free also
    # finds the stamp and waits its 10 s; written after, a take landed 2 s after a give.)
    for s in 1 2; do
      d="$SLOTS/slot$s"
      [ -f "$d/owner" ] && [ "$(cut -d' ' -f1 "$d/owner")" = "$lane" ] && echo "$(now)" > "$SLOTS/gave-$lane" && echo "$(now)" > "$SLOTS/gave-any" && rm -rf "$d" && echo "gave slot$s"
    done; exit 0 ;;
  who)
    if [ -f "$SLOTS/heavy/owner" ]; then read -r o t < "$SLOTS/heavy/owner"; echo "heavy: $o for $(( ($(now) - t) / 60 )) min"; else echo "heavy: free"; fi
    for f in "$SLOTS"/want-heavy-*; do
      [ -e "$f" ] || continue
      m=$(stat -c %Y "$f" 2>/dev/null); case "$m" in ''|*[!0-9]*) continue ;; esac
      [ $(( $(now) - m )) -le 45 ] && echo "heavy wanted by: ${f##*/want-heavy-} (its last look $(( $(now) - m )) s ago)"
    done
    for s in 1 2; do
      d="$SLOTS/slot$s"
      if [ -f "$d/owner" ]; then read -r o t < "$d/owner"; echo "slot$s: $o for $(( ($(now) - t) / 60 )) min"; else echo "slot$s: free"; fi
    done ;;
  *) echo "usage: take|give <lane>, or who"; exit 1 ;;
esac
