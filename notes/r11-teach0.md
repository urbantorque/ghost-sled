# Round 11, teach0 (T0): what a new player learns, and the teaching map

Status: in progress. Written as the lane goes; the latest section is the most recent work.

Milestone 0 changes nothing a player sees. This lane adds capture scripts under `scripts/playtest/` (`r11-teach-*`),
prototype pages under `prototypes/r11/` (the game never imports from there) and these notes. Nothing under `src/` or
`tests/` changes, so a release built from this branch is the round's base byte for byte.

## 1. Where everything is

- **The sheet:** `notes/r11-sheet.md` (the questions a critic sees; the answers and the marking kept apart).
- **The capture:** `scripts/playtest/r11-teach-capture.sh <name> keys touch` (the slot, polled every half second; one
  headless browser; the dev server on 4910) runs `r11-teach-capture.js`: runs 1 to 6 of a fresh save, on one save, no
  reload between runs. Raw JSON and frames in the main checkout's `shots/r11/teach0/<name>/`.
- **The board:** `node scripts/playtest/r11-teach-board.mjs <capture.json> <frames dir> <out dir>` turns a capture into
  what a critic reads: frames in order and `words.md`, the words on screen run by run with their times.
- **The bot probe:** `npx tsx scripts/playtest/r11-teach-botskill.ts` (headless, no browser): how a new player's
  lantern lights and wards on Pinecrest's first run.

## 2. How a new player was ridden (the pilot)

A capture must ride as a new player does: steer, crouch, jump, boost once a lantern is lit, fall now and then, and ride
through a charm arch. Round 10's capture held a pinned rider on the safe line (it never fell, never flew, never took a
light off the line) and reloaded the page after run 1, which emptied the save, so its runs 2 to 5 were a second first
run each time (notes/r10-first.md 7).

This capture sets the game's own human model (`src/bot/bot.ts`, the model the ghost pools were ridden by) on the run
as its input source, at a new player's skill (0.15 on runs 1 and 2, 0.2 on 3 and 4, 0.25 on 5 and 6), with what a new
player has not been told held back:

- **Steer:** on run 1 nothing until the steer lesson has been up a second; then a real arrow key (or a real drag on
  the left of a touch screen) and the bot steers.
- **The button:** never pressed until the crouch lesson shows; held 0.7 s after "Hold to crouch" shows and kept held
  (a crouch is faster) until "Release to jump", let go 0.35 s after that shows.
- **The boost:** never pressed until the boost lesson shows; then a real E (or a real tap on the lantern's button)
  0.8 s after it shows. After that the bot spends lanterns as its temperament says (it keeps some as wards).
- **Everything else** (lines, falls, tricks, which arch) is the bot's. The game's own input is still sampled, so a
  real key or touch counts as the game reads it. Ride and Run Again are clicked (keys) or tapped (touch).

What the pilot is not: a person. It does not read. It reacts to a lesson by the lesson's kind, not its words, so the
captures say what the game shows and when, not whether the words are understood: that is the critic's sheet (section
5).

## 3. A new player's lantern on run 1 (the bot probe, headless)

`r11-teach-botskill.ts`: the bot at skills 0.1, 0.2 and 0.3, four seeds each, on Pinecrest's first run (the first
run's own config), never boosting (a player not yet taught E).

| What | When, run 1 (seconds of riding) |
| --- | --- |
| The first charm gate | 5.2 to 5.7 s (then about 50 s and about 100 s) |
| The first combo banked | 7.8 to 17.2 s (9 to 15 banked a run) |
| The first lantern cell lit | 13.4 to 29.5 s (most 23 to 27 s) |
| The first ward | 16.8 to 118 s; 1 to 4 wards a run, in all 12 rides |
| A run's end | 137 to 163 s |

- Every one of the twelve rides lit all three cells and wasted charge at the cap (300) for part of the run.
- Lights and style fill it about half and half (lights 100 to 342, skill 135 to 306 of the charge taken).
- So a new player meets the lantern's whole story on run 1: it fills from the first seconds, it lights about 25 s in,
  and it saves them from a fall at least once. Today run 1 keeps the lantern off the HUD (DECISIONS 413, 420), and the
  boost waits for run 2.

## 4. Today's teaching, as a player meets it

Two captures of runs 1 to 6 on one fresh save each: touch at 800 x 450 (`cap1/touch`, Medium, 23:32 to 23:49) and keys
at 907 x 510 (`cap2/keys`, High). The digest of each (every lesson, card and teaching line, the lantern as the HUD drew
it, and the sim's moments, with times) is `shots/r11/teach0/<cap>/<form>-digest.md`, from
`scripts/playtest/r11-teach-digest.mjs`. The words below are as the sampler read them off the screen every 100 ms;
"(sim)" marks a moment the player does not see as words.

### Touch, runs 1 to 6 (cap1)

The pilot opened a new mountain every run, as the results' button offered: Pinecrest, Frostfang, Ember, the Daily,
The Old Run, Sakura. 0 console errors.

| Run | Where | What it taught (on screen) | The lantern | Charms | Wards (said) |
| --- | --- | --- | --- | --- | --- |
| 1 | Pinecrest, 166 s | "Drag to steer" 0.1 s; "Hold to crouch" 3.5 s (over the steer lesson's check); "Crouching is faster" 4.6 s; "Good jump" 10.7 s ("Release to jump" up under 0.1 s) | off the HUD; (sim) a cell lit 19.5 s, all three by 25.2 s | (sim) Comet's Tail taken at 5.3 s, said nowhere | 0: Comet's Tail never wards, so three falls with three lit cells were wipeouts |
| 2 | Frostfang, 145 s | at 25.6 s, one frame: the lesson "Tap to boost", the card "Lantern lit / Tricks fill it up", the lantern's button arriving | from 25.6 s; boosted at 26.4 s (the pilot's tap) | Second Wind taken at 9.2 s, its first gate unannounced; the offers line at 44.2 s (during Serac Gate) | 1 (1) at 84.5 s: "Your lantern saved you" |
| 3 | Ember, 141 s | nothing new | on from the start | Slipstream Lantern, first gate unannounced; offers line at 38.5 s (during Cinder Gate) | 0 |
| 4 | the Daily, 136 s | nothing new | on | offers line at 0.3 s (the opening view) and 43.1 s | 0 |
| 5 | The Old Run, 89 s | nothing new | on | offers lines at 22.4 s and 50.1 s (both during set pieces) | 0 |
| 6 | Sakura, 133 s | nothing new | on | offers lines at 37.1 s (during the avalanche) and 84.3 s (during Blossom Leap) | 2 (1): the one at 28.1 s, a set piece's loss, not said |

### What the captures show (touch; keys in its own subsection once ridden)

1. **The lantern fills, lights and wards on run 1 with nothing on screen.** Touch run 1: a cell lit at 19.5 s, all
   three by 25.2 s (a set piece's three rings lit two at once), then 140 s of a full lantern nobody can see or use.
2. **The run 1 arch can rewrite the lantern's rules, silently.** Three of the six starter charms change what the lantern
   does: Comet's Tail (it never saves you), Second Wind (a fall empties it), Guardian Wisp (a free hit, lights fill it
   slower), with Hearthstone (some back after a boost) a fourth. Run 1's arch answers with light and says nothing (413).
   Touch run 1 took Comet's Tail at 5.3 s, so its three falls at 38, 77 and 92 s, with three cells lit, were wipeouts:
   the ward could not happen. The keys smoke took Guardian Wisp at 2.9 s.
3. **The ward's only words can lose the line.** "Your lantern saved you" is a minor line (director.ts 1010, tone
   normal): a race word or a perfect landing holding the line keeps it off (fx.ts), and the combo the ward banks says
   "Combo +3,768" on the line next. Wards said on screen: touch 2 of 3; the keys smoke 0 of 1 (19.7 s, "You took the
   lead" held the line, then "Combo +3,768"). Nothing else says a ward happened: on run 1 the lantern's flash has no
   lantern to flash.
4. **Three new things in one frame.** Run 2's first lit cell brings the lantern, its card and the boost lesson at once
   (touch 25.6 s; keys 14.4 s with a ×5 combo up as well).
5. **The lights are never named.** "Tricks fill it up" is the only line about what fills the lantern; the marigold drops
   on the snow (about half the charge, section 3) are never said to. A set piece won adds "· Lantern lit" to its card
   ("Serac Gate Outran the fall · Lantern lit"), the one other source a player is shown.
6. **The combo says points and nothing else.** "×2 3,134 points", "Combo +3,134", "Best combo yet +42,490", "Don't
   fall". Its moves charge the lantern as they land, and nothing on screen links the two. No screen of the first six
   runs shows the points again: the results lead with the place and the time, Details with the race.
7. **The charm gate's line is the longest on the HUD, and comes at the wrong time.** "Ride through a charm. Owl's
   Breath (longer combos) · Guardian Wisp (a free hit) · Long Stride (a deep crouch)": 16 words on the one callout line
   (the bar is four), said 8 times in runs 2 to 6, 6 of them during a set piece or a chase. The first gate of every run
   (5 to 9 s in) was announced once in five runs (run 4, over the opening view at 0.3 s): the arch met first each run is
   ridden unexplained.
8. **Two lessons at once.** The steer lesson's check and "Hold to crouch" stand together for about a second (touch 3.5
   s; keys smoke 7.2 s, the pills overlapping).
9. **Runs 3 to 6 taught nothing new to this pilot.** It landed, drifted, spun, flipped and drafted by itself before
   their lessons came, so the coach counted them learned (the save's counts at the end: stomp 30, spin 7, drift 2, flip
   1, draft 1). A player who does not would meet them as section 5's table says.
10. **A frozen picture (for perf0 and the main lane).** Touch run 5, The Old Run's first ride, straight after a Daily:
    the picture held the start's opening view (the rider standing, arms out) for 15.8 s while the clock, the combo,
    the set piece's card and the lantern ran on (`cap1/touch/r5-000.1s` to `r5-015.1s`; the picture moves from
    `r5-015.8s`). Not this lane's to fix; written here because no other capture rides that path.
11. **Words with no meaning yet:** "Light stolen +300" (run 1 and 5), "In a ghost's wake +40" (every run), "Survived
    Tumbler's Gate"; and "You passed avalanche29 / vik_rides / Pip Thistle" while the place went 1st, 2nd, 3rd (the
    start's jostle), which the critic read as being passed.

### An incident

The first keys capture lost its runs 4 to 6: the page reloaded at run 3's finish, when this lane created
`prototypes/r11/tsconfig.json` under the running dev server (a tsconfig change makes Vite reload every page), and the
reload brought back the fixture's fresh save. Its frames of runs 1 to 3 are kept (`shots/r11/teach0/cap1/keys/`); the
keys capture was ridden again. The capture now brings the page's log over after every run, so a reload loses at most
the run it happens in, and says so. Lanes sharing a dev server with a capture: no tsconfig or HTML edits while it runs.

## 5. The mechanic table

Where each mechanic is first usable, first taught and its purpose first said, and what the HUD shows of it. "Code" is
read from the source at 9936d40; "seen" is in the captures (touch cap1, keys cap2; the run and second).

| Mechanic | First usable | First taught | Purpose first said | The HUD shows |
| --- | --- | --- | --- | --- |
| Steer | run 1, 0 s | run 1 at the gate: "A ← Steer → D" (keys), "Drag to steer" (touch) (code, seen) | not said; it is the act | nothing |
| Crouch | run 1, 0 s | run 1, the first straight once steer has gone: "Hold to crouch" (seen touch 3.5 s) | its check: "Crouching is faster" (seen 4.6 s) | nothing |
| Jump | run 1, the first lip | run 1, a second before a lip while held: "Release to jump" (code; seen for under 0.1 s on touch) | its check: "Good jump" | nothing |
| The lantern, and what fills it | run 1 from the first light or move (code: lights 6 or 25, style 2 to 18, a set piece's gate 6 to 15, ring 12, bell 8; seen a cell lit at 19.5 s) | never as a lesson; run 2's first lit cell brings the card "Lantern lit / Tricks fill it up" (code, seen touch r2 25.6 s) | "Tricks fill it up"; lights never; a set piece won says "· Lantern lit" | run 1 nothing; run 2 from its first lit cell; run 3 on always: three cells and "Lantern" (touch: a round button) |
| Boost (spends a lit cell) | run 1, at the first lit cell (seen 19.5 s) | run 2, the first lit cell, on the snow and out of a set piece: "E Press to boost" / "Tap to boost" (seen touch r2 25.6 s) | the word "boost"; never "faster" | the key cap "E Boost" once taught; the cells burn white while it runs |
| The ward (a lit cell takes a fall) | run 1, the first lit cell (seen in the bot probe on run 1 in 12 of 12 rides) | never taught | "Your lantern saved you" when it wins the callout line (seen 2 of 3 touch, 0 of 1 keys smoke) | the lantern's flash, only where the lantern is on screen (not run 1) |
| The combo | run 1, the first style move (seen 12.2 s) | never | never: points only ("×2 3,134 points", "Combo +3,134") | the chip once 3 moves or 1,500 at stake, its clock, "Don't fall"; the score 2 s after it pays |
| Perfect landing | run 1, any landing | run 3, a beat before touchdown on a long flight: "Tap when landing" (code; this pilot landed them first, so unseen) | "Good landing" runs 1 and 2, "Perfect landing" from run 3 | callout |
| The charm gate | run 1, about 5 s (seen 5.3 s) | never as a lesson; from run 2 the offers line as a gate comes up (16 words) and the take line "Owl's Breath charm: longer combos" | the gists in the offers line | three arches with glyphs in the world; a held charm's signal on the lantern |
| Drafting (a ghost's wake) | from the start, 1.5 to 14 m behind a ghost (code, `rivals.ts`) | run 4 or later, after the drift, spin and flip have had a run each: "Ride behind ghosts" (code; learned by doing here) | "In a ghost's wake +40" (seen every run); the slingshot never named | callout only |
| The race pill's gap | run 1 | never | never | "Juno Vale 10 m ahead", "10 m behind you" |
| Set pieces | run 1, about 20 s (The First Drop) | their own card: the name and the ask ("Fly all three rings") | the ask, then the count ("Ring 1 of 3") and the result | the large card and its chip |

### A second incident: two browsers for about a minute (00:02 to 00:03, 1 December)

As perf0 gave the browser slot back, this lane's take (polling every half second) made the slot's folder, and its
owner file could not be written: the folder had gone again under it. The script took that for the slot and opened its
browser; course0 then took the slot as its own. For about a minute two headless browsers ran (this lane's capture had
shot 53 frames). On seeing course0 named in `who`, this lane stopped its capture, its run-code and its playwright
daemon and Chrome by process id (its own only), and threw the partial capture away. Nothing crashed. The take now
writes its owner file, waits 0.4 s and reads it back, and reads it once more before the browser opens; it never opens
one without its name on the slot. The shared `browser-slot.sh` writes its owner file without reading it back too: the
main lane may want the same read-back there.
