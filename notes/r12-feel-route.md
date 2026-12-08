# Round 12: the feel build's route (F0, for the owner at the stop)

Fifteen minutes on the dev server, in the order of the brief's section 7. Each ride is a fresh page load of one URL, so
today's ride and each switch's differ only by the switch: the same Pinecrest, the same plain roll, the same field and
the same save. The lab's verdicts and figures behind each switch are in `notes/r12-f0.md`.

## Start it

From the worktree, in a terminal (Git Bash or PowerShell):

```
cd "C:\Users\roger\OneDrive\Desktop\Ghost Sled\.claude\worktrees\r12-f0"
npx vite --port 4930 --host 127.0.0.1 --strictPort
```

Wait for `Local: http://127.0.0.1:4930/`. The first page load on a fresh browser can take 10 to 15 s; later loads are
quick. Ride with whatever you will ride the release with (keys, a pad, or touch on a phone on the same network, by
the laptop's address and `--host 0.0.0.0` instead).

## How every URL is built

`http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=<switches>`

- `save=mid-20` rides on a fixture save (a middling player twenty runs in, with a Pinecrest best of 1:48 and its last
  runs between 1:52 and 2:06). It is held in the page: nothing you do on this build reaches your real save, and no run with a
  switch on keeps a best, a ghost, a medal, a Daily or Cup result, or an album frame anywhere.
- `m=0` is Pinecrest. `roll=7` pins the run's roll: the first run of a page load is always a plain one (no mood, no
  event, no legend), and with the roll pinned the field, the charm gates and the course's chances are the same every
  load.
- `feel=` names the switches, comma-separated, in any case. `feel=off` is today's handling with the same guard and
  the same tag. A small tag in the bottom-left corner names what is on and that nothing is kept.
- **Reload the URL for every ride.** Never ride Run Again between two rides you want to compare: a second run in the
  same page rolls its own chaos and lays its field round the run you just rode.
- A whole Pinecrest run is about 2 minutes. "First stage" means ride to the first stage line (1,450 m, the banner, about
  45 s in), then reload the next URL.

## The route

| # | Time | URL's `feel=` | Ride | The question |
|---|---|---|---|---|
| 1 | 2:30 | `off` | whole run | Today, once. Nothing to judge: this is the reference. |
| 2 | 1:00 | `airBoost` | first stage | Better, worse or the same? Would you notice it gone? |
| 3 | 1:00 | `flatDrift` | first stage, plus drift twice on the start straight | same |
| 4 | 1:00 | `softCap` | first stage | same |
| 5 | 1:00 | `quickUp` | first stage, fall once on purpose (ride into a tree after the first gate) | same |
| 6 | 1:00 | `jumpBuffer` | first stage | same (marked: the lab says it turns every stomp into a jump) |
| 7 | 1:00 | `quickKeys` (keys) or `off&sens=1.5` (mouse or touch) | first stage | same |
| 8 | 1:00 | `quietTuck` | first stage | same (marked: the lab says it costs riders who charge a long pop) |
| 9 | 2:30 | the ones you liked; the lab's set is `airBoost,flatDrift,softCap,quickUp` (add `quickKeys` on keys) | whole run | Together: better than today? |
| 10 | 2:30 | the same set | whole run, with the drills below | the drills' questions |
| | ~14:30 | | | |

### What to feel for, and where on Pinecrest it shows first

- **airBoost**: a boost or a drift's speed comes the moment you earn it, in the air too, not after you land. First at
  the first jump (about 300 m, 12 s in) if you boost off it, and through the First Drop's lips (600 to 830 m).
- **flatDrift**: letting go of a drift on the flat keeps you on the snow and the speed comes at once, instead of a hop
  and the speed after the landing. First on the start straight (0 to 300 m): hold the button, steer hard until the
  spray turns red (the first tier, about half a second to a second), let go. A drift let go before it charges has
  nothing to pay and hops as today.
- **softCap**: speed you earn (a boost, a drift, a big landing) carries you over the top speed and bleeds away over a
  few seconds, instead of being cut off at 46 m/s. First where the sled reaches top speed, on the First Drop's
  landings (about 770 m, 26 s in).
- **quickUp**: a fall is shorter (no lying in the snow, a quicker stand) and you push off with more speed. First at
  your fall after the first gate.
- **jumpBuffer** (marked): a press just before you touch down still pops when you let go just after, so a quick
  tap-and-release on the landing jumps. First at the first landing (about 365 m) if you tap as you land. The lab's
  middling pilot, which stomps every landing, pops 23 times a run with it instead of 6 and spends 62% of the run in
  the air instead of 29%: every stomp becomes a hop. Ride it to feel whether that is what you wanted from a buffer.
- **quickKeys**: a held key reaches full turn in 0.1 s instead of 0.2 s. First on the start straight's first
  correction. **sens=1.5**: the mouse or a touch drag reaches full turn in two thirds of today's travel.
- **quietTuck** (marked): letting go of a long straight crouch (over a second) leaves you on the snow instead of
  hopping. First on the start straight. The lab's bot loses 3 to 5% of its time with it, because it charges its jumps by
  holding long; ride it to hear whether the hop at the end of a tuck bothers you at all.

### The drills (ride 10, on the set you liked; ride them on `feel=off` too if there is time)

- **Three drifts**: the corners after Mirror Lake (about 1,850 to 2,250 m, a minute in) or any long bend. Hold the
  button and steer hard until it charges (the spray off the runners turns red, and throws sparks
  at the second tier), let go as the bend ends. Did the speed come when
  you let go?
- **A boost at full speed**: after the First Drop (about 800 m, at 46 m/s), with a cell lit. **A boost from a slow
  start**: straight after a fall, as you push off. Was either worth a cell?
- **Two falls**: ride into a tree twice (each fall after 700 m costs a get-up; the fixture has three). Was the wait too
  long?

### Which steps ride a whole run

Rides 1, 9 and 10 ride the whole run (2 to 2.5 minutes each with the load). Rides 2 to 8 ride the first stage and
reload (about a minute each). If time is short, skip ride 8 (quietTuck) and ride 7 only on the input you play with.
