# Round 12: the feel build's route (F0, for the owner at the stop)

About fifteen minutes of riding on the dev server, 18 to 20 with the URL changes and your answers, in the order of
the brief's section 7. Each ride is a fresh page load of one URL, so today's ride and each switch's differ only by the
switch: the same Pinecrest, the same plain roll, the same field and the same save. The lab's verdicts and figures
behind each switch are in `notes/r12-f0.md`.

## Start it

From the worktree, in a terminal (Git Bash or PowerShell):

```
cd "C:\Users\roger\OneDrive\Desktop\Ghost Sled\.claude\worktrees\r12-f0"
npx vite --port 4930 --host 127.0.0.1 --strictPort
```

Wait for `Local: http://127.0.0.1:4930/`. The first load after the server starts can be slow while it prepares the
game's modules (not timed for this build); later loads are quick. Ride with whatever you will ride the release with
(keys, a pad, or touch on a phone on the same network, by the laptop's address and `--host 0.0.0.0` instead).

## How every URL is built

`http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=<switches>`

- `save=mid-20` rides on a fixture save (a middling player twenty runs in, with a Pinecrest best of 1:48 and its last
  runs between 1:52 and 2:06), held in the page. `127.0.0.1:4930` is an origin of its own, so the live site's save
  (on the live site's origin) is never within reach of this build; the guard keeps this origin's own save, whatever
  earlier dev rides left there, as it was. If the fixture does not load (a mistyped name), the page holds the save
  anyway and the tag says `save held` instead of `save mid-20`.
- `m=0` is Pinecrest. `roll=7` pins the run's roll: the first run of a page load is always a plain one (no mood, no
  event, no legend), and with the roll pinned the field, the charm gates and the course's chances are the same every
  load.
- `feel=` names the switches, comma-separated, in any case. `feel=off` is today's handling with the same guard and
  the same tag. A small tag in the bottom-left corner names what is on and that nothing is kept.
- **Reload the URL for every ride.** Never ride Run Again between two rides you want to compare: a second run in the
  same page rolls its own chaos and lays its field round the run you just rode. (On a page with a switch on, a new
  best keeps no "you" ghost, a sticker keeps no frame, and the challenge and reel buttons make no link: a record
  carries no switch, so it would replay on today's handling. The console says so.)
- **The field and the ghosts ride today's handling** (their records replay on today's sim), the same in every ride. A
  switch that makes you quicker beats them more often, and that is all it shows: judge the sled, not the race.
- **The charm gates: the right lane at the first gate, the left at the second, the right at the third, every ride.**
  On roll 7 with this save the first gate (110 m, 5 s in) offers Ember Step (left), Bark Skin (middle: it lowers the
  top speed to 45 m/s and takes a harder hit to floor you) and Paper Kite (right). With Paper Kite taken, the second (1,550
  m, about 50 s in) offers Whirlwind (left), Quick Feet and Comet's Tail, and with Whirlwind the third (3,050 m, about
  100 s in) offers Kite String, Featherfall and Owl's Breath (right). Paper Kite, Whirlwind and Owl's Breath change
  the tricks (grabs, spins, the combo), not a boost, a drift, the top speed, a ward or a fall. Rides 2 to 8 end before
  the second gate. (Quick Feet is a loss with quickUp on: quickUp already does what it does, and it still costs the
  part-lit cell on a fall. Comet's Tail makes dashes longer and faster and stops a full cell warding.)
- A whole Pinecrest run is about 2 to 2.5 minutes. "First stage" means ride to the first stage line (1,450 m, the
  banner, about 50 s in), then load the next URL.

## The route

| # | Time | URL | Ride | The question |
|---|---|---|---|---|
| 1 | 2:30 | <http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=off> | whole run | Today, once. Nothing to judge: this is the reference. |
| 2 | 1:00 | <http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=airBoost> | first stage, with a boost through the First Drop | Better, worse or the same? Would you notice it gone? |
| 3 | 1:00 | <http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=flatDrift> | first stage, plus two charged drifts on the start straight | same |
| 4 | 1:00 | <http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=softCap> | first stage, with a boost through the First Drop | same |
| 5 | 1:00 | <http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=quickUp> | first stage, fall once on purpose (a pine at the run's edge, 170 to 300 m) | same |
| 6 | 1:00 | <http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=jumpBuffer> | first stage | same (marked: in the lab it turns a stomper's every stomp into a jump) |
| 7 | 1:00 | keys or the d-pad: <http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=quickKeys>; mouse or touch: <http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=off&sens=1.5>; a stick: skip it | first stage | same |
| 8 | 1:00 | <http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=quietTuck> | first stage | same (marked: in the lab it costs the bot, which charges its jumps by holding) |
| 9 | 2:30 | the lab's set: <http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=airBoost,flatDrift,softCap,quickUp>; on keys: <http://127.0.0.1:4930/?debug&save=mid-20&m=0&roll=7&feel=airBoost,flatDrift,softCap,quickUp,quickKeys>; or the ones you liked | whole run | Together: better than today? |
| 10 | 2:30 | the same URL as ride 9 | whole run, with the drills below | the drills' questions |
| | ~14:30 | | | |

lowDrift (a drift's hop kept low) is in the build, `feel=lowDrift`, and off the route: the lab dropped it for
flatDrift.

### What to feel for, and where on Pinecrest it shows first

- **airBoost**: a boost or a drift's speed comes the moment you earn it, in the air too, not after you land. First
  through the First Drop's lips (the leap at about 620 m, landing between 640 and 820 m, about 23 to 28 s in): boost
  off the lip with a cell lit (the lab's pilots lit their first on the first jump's landing, about 370 m, and a second
  by about 660 m). Or let go of a charged drift on the flat: today it hops and the speed waits for the landing;
  with airBoost the speed comes in the hop. Not at the first jump (about 300 m): half a cell or less is lit there.
- **flatDrift**: letting go of a charged drift on the flat keeps you on the snow and the speed comes at once, instead
  of a hop and the speed after the landing. First on the start straight (0 to 300 m): hold the button and steer hard
  until the spray off the runners takes its first colour, a faint pale peach (the first tier, about half a second to a
  second in), then let go. Orange with sparks is the second tier, red the third. A drift let go before it takes colour
  has nothing to pay and hops as today.
- **softCap**: speed you earn (a boost, a drift, a big landing) carries you over the top speed, by up to 12 m/s, and
  eases back at 6 m/s a second, instead of being cut off at 46 m/s. On the snow the carry lasts about 2 s at most; in
  the air it holds as it was and eases after the landing. With a dash it adds to the dash's own 4 m/s over the top: up
  to about 62 m/s, against 50 today, and the two ease together, up to 12 m/s a second. First where the sled reaches top
  speed: the First Drop's last landing (about 800 m, 29 s in) if you boosted into it.
- **quickUp**: a fall is shorter (no lying in the snow, a quicker stand) and you push off with more speed. First at
  your fall on purpose: hit a pine at the run's edge between 170 and 300 m. No cell is lit there yet, so the hit is a
  fall and not a ward, and a fall before 700 m costs no get-up.
- **jumpBuffer** (marked): a press just before you touch down still pops when you let go just after, so a quick
  tap-and-release on the landing jumps. It also lets a press from the air count at a lip: land, roll straight off a lip
  still holding, and the lip's late pop fires as if you had pressed on the snow. First at the first landing (about 370
  m) if you tap as you land. The lab's middling pilot, which stomps every landing, pops 23 times a run with it instead
  of 6 and spends 62% of the run in the air instead of 29%; the bot, which does not, gains only 4 points of air. Ride it
  to feel whether a stomp that hops is what you wanted from a buffer.
- **quickKeys** (keys or the d-pad): a held key reaches full turn in 0.1 s instead of 0.2 s. First on the start
  straight's first correction. **sens=1.5** (mouse or touch): full turn in two thirds of today's travel. A stick is
  untouched by either.
- **quietTuck** (marked): letting go of a long straight crouch (over a second) leaves you on the snow instead of
  hopping. First on the start straight. The lab's bot is 3 to 5% slower with it, because it charges its jumps by
  holding long and was not taught otherwise; ride it to hear whether the hop at the end of a tuck bothers you at all.

### The drills (ride 10, on the set you liked; ride them on `feel=off` too if there is time)

- **Three drifts**, on snow: the start straight (0 to 300 m), and the end of the first stage (1,100 to 1,450 m, about
  37 to 48 s in), where the line swings left round 1,150 m and back right at the stage line. Pinecrest's course barely
  bends anywhere: steer hard one way, hold the button until the spray takes colour (pale peach, then orange with
  sparks, then red), let go and straighten. Did the speed come when you let go? (Mirror Lake, 1,750 to 2,100 m, is
  ice, one long slide: not the place to judge a drift.)
- **A boost at top speed**: boost through the First Drop and, as the last landing brings you to the top (about 800
  m), boost again with your next cell. **A boost after a ward**: with two cells lit, hit a pine: the first cell wards
  (you ride on at about 84% of your speed), then boost at once with the second. Was either worth a cell?
- **Two falls**: ride into a pine twice. A hit with a full cell lit is a ward, not a fall: spend your cells with
  boosts first, or take one fall on the start (170 to 300 m), where none is lit yet. A fall before 700 m costs no
  get-up; after it, each costs one of the three every run carries. Was the wait too long?

### Which steps ride a whole run

Rides 1, 9 and 10 ride the whole run (2 to 2.5 minutes each with the load). Rides 2 to 8 ride the first stage and
reload (about a minute each). If time is short, skip ride 8 (quietTuck) and ride 7 only on the input you play with.
