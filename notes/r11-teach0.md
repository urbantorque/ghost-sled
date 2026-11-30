# Round 11, teach0 (T0): what a new player learns, and the teaching map

Status: done for milestone 0. Captures, mechanic table, sheet and today's scores, the teaching map, prototypes judged
blind in three rounds, and the recommendations (sections 9 and 10). What is still short is section 11.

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
- **The digest:** `node scripts/playtest/r11-teach-digest.mjs <capture.json>`: every lesson, card, teaching line and
  lantern state with its time, the sim's teaching moments, and each run's counts (wards and whether said, boosts,
  charms, two lessons at once). Digests: `shots/r11/teach0/cap1/touch-digest.md`, `cap2/keys-digest.md`.
- **The prototypes:** `prototypes/r11/index.html` (dev server: `npx vite --port 4910 --host 127.0.0.1 --strictPort`, then
  `http://127.0.0.1:4910/prototypes/r11/index.html`) lists every moment of the storyboard; `stage.html?s=<still>` is one
  moment as today drew it, `&v=map&...` as the map draws it (`map.ts` names each change). Stills in `prototypes/r11/stills/`,
  storyboards in `prototypes/r11/lists/`. Made by `r11-teach-capture.sh` with `stills: true`, `r11-teach-stills.mjs`,
  and shot by `r11-teach-protoshots.sh`; `r11-teach-story.mjs` and `r11-teach-pairs.mjs` make the critics' folders.
- **Everything captured** is in the main checkout's `shots/r11/teach0/`: `cap1/touch` and `cap2/keys` (runs 1 to 6),
  `board-touch` and `board-keys` (what today's critics read), `sheet/` (answers, key, marks), `stills1` to `stills3`,
  `proto0` to `proto2` (the pages shot), `story-*` and `pairs*` (what the prototypes' critics read; keys outside them).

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

### Keys, runs 1 to 6 (cap2)

Pinecrest twice (run 1 overtook 3 ghosts of 4), then Frostfang, Ember, Pinecrest again, The Old Run. 0 console errors.

| Run | Where | What it taught (on screen) | The lantern | Charms | Wards (said) |
| --- | --- | --- | --- | --- | --- |
| 1 | Pinecrest, 149 s | "A Steer D" 0.1 s; "Space Hold to crouch" 2.6 s; "Crouching is faster" 3.7 s; "Good jump" 10.1 s | off the HUD; (sim) a cell lit 10.2 s, three by 54.2 s | (sim) Guardian Wisp at 5.0 s, said nowhere | 1 (0): 15.8 s, its line taken by "Combo +952" |
| 2 | Pinecrest, 136 s | at 5.6 s, one frame: "E Press to boost", the card "Lantern lit / Tricks fill it up", the lantern with "E Boost"; boosted 6.5 s | from 5.6 s | Guardian Wisp, first gate unannounced; offers line at 38.0 s | 3 (1): 12.7 and 54.6 s lost to "Combo +"; 59.2 s said |
| 3 | Frostfang, 137 s | nothing new | on | offers lines at 0.1 s and 37.7 s (in Serac Gate) | 0 |
| 4 | Ember, 131 s | nothing new | on | offers line at 38.6 s (in a set piece) | 0 |
| 5 | Pinecrest, 128 s | nothing new | on | offers lines at 0.1, 38.9 and 82.4 s | 2 (0): both lost to "Combo +" |
| 6 | The Old Run, 95 s | nothing new | on | offers lines at 27.5 and 56.1 s (both in set pieces) | 0 |

### What the captures show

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
   (the bar is four), said 17 times in runs 2 to 6 of the two captures, 10 of them during a set piece or a chase (touch
   6 of 8, keys 4 of 9). The first gate of a run (5 to 9 s in) was announced 3 times in 10, each over the opening view
   in its first 0.3 s: the arch met first each run is ridden unexplained.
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

### Two browsers at once (reported by perf0, 23:32 on 30 November; and 00:02 to 00:03, 1 December)

perf0 reported this lane's browser open beside its own at 23:32, when this lane's touch capture took the slot (its log
says 23:32:21). That take was the first version: it made the slot's folder and wrote its owner file without reading it
back, the same race as the one below, which this lane saw itself. The main lane's rules since: never open a browser
without the slot held under the name that opens it; wait 15 s after a give before the next take; one batch a hold.

### A second incident: two browsers for about a minute (00:02 to 00:03, 1 December)

As perf0 gave the browser slot back, this lane's take (polling every half second) made the slot's folder, and its
owner file could not be written: the folder had gone again under it. The script took that for the slot and opened its
browser; course0 then took the slot as its own. For about a minute two headless browsers ran (this lane's capture had
shot 53 frames). On seeing course0 named in `who`, this lane stopped its capture, its run-code and its playwright
daemon and Chrome by process id (its own only), and threw the partial capture away. Nothing crashed. The take now
writes its owner file, waits 0.4 s and reads it back, and reads it once more before the browser opens; it never opens
one without its name on the slot. The shared `browser-slot.sh` writes its owner file without reading it back too: the
main lane may want the same read-back there.

## 6. Today's score on the sheet

How it ran: the board (`r11-teach-board.mjs`, runs 1 to 5, 22 frames a run at most plus each results screen and
Details: 125 frames on touch) and `words.md` (every word on screen with its time) went to a fresh critic (opus, extra
effort) as "a 12-year-old on a games website for the first time", with only the sheet's questions (section 1 of
`notes/r11-sheet.md`, question 10 left out). A second fresh critic marked its answers against the key and the rules
(sections 2 and 3), given nothing else; this lane marked them too. Answers, key and marks:
`shots/r11/teach0/sheet/`.

| Question | Touch: the answer, in short | Touch: this lane, the marker | Keys: the answer, in short | Keys: this lane, the marker |
| --- | --- | --- | --- | --- |
| 1. What the lantern is for | a boost you save up; it saved me once ("fairly sure, I only saw that once") | 1, 1 | the boost meter; it saved me once (fairly sure) | 1, 1 |
| 2. What fills it | tricks (sure), landings and spins (guess), set pieces won (fairly sure); "the little yellow drops... don't know" | 0.5, 0.5 | tricks and set pieces (sure); "the gold drops... guess" | 0.5, 0.5 |
| 3. The key, and what it does | tap the round Lantern button; a boost | 1, 1 | E; a speed boost | 1, 1 |
| 4. A crash with a lit cell | the lantern saves you, one cell goes | 1, 1 | it saves you, the meter goes down (fairly sure, once) | 1, 1 |
| 5. Ready at a glance | a cell solid yellow, the button's ring gold | 1, 1 | a cell solid gold, "E Boost" lit | 1, 1 |
| 6. What a combo is | tricks close together before the bar runs out; ×2, ×3 | 1, 1 | tricks chained, the × climbs (sure); the bar (guess) | 1, 1 |
| 7. What a combo gives | points (sure); "probably lantern fill... guess"; "I don't know what points are for" | 0.5, 0.5 | points (sure); "maybe lantern light... guess"; speed or place, "don't know" | 0.5, 0.5 |
| 8. How you lose one | a fall | 1, 1 | "probably by falling... a guess" | 0.5, 0.5 |
| 9. A charm gate | ride through one for its power; pick what suits you | 1, 1 | ride through for its charm; pick the power you want | 1, 1 |
| **Total** | | **8 of 9: 8.9 of 10** | | **7.5 of 9: 8.3 of 10** |

- **Today, by both markers: touch 8.9 of 10, keys 8.3.** The bar is 9 on each. (The keys marker called question 6 its
  closest call: 7 of 9, 7.8, by a stricter reading.)
- **What held them back:** on both, the lights (question 2) and the combo's link to the lantern (question 7), the two
  things no screen says; on keys, how a combo is lost (never seen lost, so a guess). Both answered the ward from one
  line seen once. Its "still unsure" list: whether a boost spends one cell or all; why run 1 had no lantern; what "Light
  stolen" and the yellow drops are; how to drift or spin on touch; what "2 falls left" counts.
- **How lucky the captures were:** both critics' answers about the ward rest on one line each, seen once (touch run 2 at
  84.6 s, keys run 2 at 59.2 s). Over both captures the ward's line showed for 3 of 9 wards (touch 2 of 3, keys 1 of
  6); in 5 of the 6 it missed, the "Combo +" line of the combo that same ward banked took the slot (keys run 1 15.8 s,
  run 2 12.7 and 54.6 s, run 5 13.4 and 63.6 s); the sixth fell in a set piece's loss (touch run 6 28.1 s). A capture
  without that one line would lose most of questions 1 and 4: today is between about 6.7 and 8.9 of 10 on one callout.
- **A critic is not a 12-year-old.** It read "Combos last 50% longer" on a charm and inferred that combos run out; it
  read a set piece's "· Lantern lit" and inferred that set pieces fill the lantern. Round 10's new-player critic scored
  the first rides 6.1 of 10. The sheet measures what the screens make possible to know, not what a child would.

## 7. The teaching map

What is taught, where and how, run by run and moment by moment. Each moment has its trigger (when the game may show
it), its words (deck-ready: four words or fewer on a lesson, a tip or a callout; a card's title and line as round 10's
cards have them) and what the HUD does. The deck ids are proposals for milestone 1.

### The rules every tip keeps (T3's one small system)

- **One lesson or tip on screen at a time,** glyphs first, four words or fewer. A tip waits until the lesson before it
  has gone, its check too (today the steer lesson's check and "Hold to crouch" stand together for a second).
- **Quiet moments only.** On the snow (a hop over a roller counts), out of a set piece (from 1 s before its first gate
  to its result card), no rider within 10 m (the race pill not up for nearness), no danger, set piece or first-time card
  in the slot but the tip's own (a race card may stand: a run's first gate comes while "Catch Old Wren" or "Beat Juno in
  310 m" is up, in the stills), 1.2 s after any lesson, never in the 6 s after itself, never while the avalanche chases.
- **It waits for its moment and drops when the moment passes.** The boost tip waits while a cell is lit; if the cell
  is spent another way (a ward) it waits for the next lit cell. Up 6 s, twice a run, three runs at most.
- **Once a save.** Done is done (the save's lesson counts, as today); a tip never comes back except in the "How to
  ride" sheet. Control Hints off turns off every tip; a first-time card's news ("Lantern lit") stays.
- **First-time cards** (the middle card: its glyph on a marigold disc, a title, a line) say what a thing is the first
  time it is met; tips say how to use it. The two never stand in the same second: the card first, its tip 1.2 s after
  the card goes.

### Run 1: the ride, and the lantern seen

| Moment | Trigger | On screen | Words (deck) | From today |
| --- | --- | --- | --- | --- |
| Steer | the gate | the lesson | as today (`hint.steer.*`) | kept |
| Crouch | the first straight, steer done and its check gone | the lesson | "Hold to crouch" | kept; waits for the check |
| Jump | a lip a second ahead, the button held | the lesson | "Release to jump" | kept |
| **The lantern on the HUD** | run 1: once its three lessons are done (the jump's check), or a cell lights first; later runs: from the start | the three cells (keys, top right) or the round button (touch), "Lantern" with them; each light taken flies a mote from the rider to the cell it fills; the filling cell's light has a bright rising edge | none | **moved from run 2** (413, 420): a new player's lantern fills from the first seconds and lights about 25 s in |
| A style move's charge | a trick, landing, carve or drift that charges it | one mote from the combo's chip (if it shows) or the rider to the lantern | none | new |
| **The first lit cell** | a cell lights for the first time on the save | the cell lifts and rings with its own beat and a chime; the first-time card | card: "Lantern lit" / "Gold lights fill it" (`card.lantern.line`) | **its line names the lights** (today "Tricks fill it up"); moved to run 1 |
| **The boost tip** | a cell lit, run 1's three lessons done (or spent for the run), quiet; otherwise the first quiet lit moment of run 2 | keys and pad: under the lantern, a caret up at it; touch: left of the button, a caret at it | keys "E  Press to boost", pad "X  Press to boost", touch "Tap to boost" (the player's own key, `hint.boost.*`) | **moved to the first lit cell, and to the lantern**: today run 2, at the foot of the screen on keys |
| After the boost | the boost spent | the key cap "E Boost" beside the cells from now on (today from run 3) | `hud.lantern.boost` | from the tip, any run |
| A boost | E or a tap with a cell lit | the cell spent burns down white from its top and streaks back to the sled; the cells burn white for the boost (today) | none | the streak is new |
| **The first ward** | the first ward of the save, whenever it comes | the lit cell that took the hit cracks open; its light arcs to the rider and rings the sled for a moment (the world's ward beat already slows the picture); the first-time card | card: "Your lantern saved you" / "It took the crash" | **new card**; today one minor callout line, which can lose the line |
| Every later ward | a ward | the crack, the arc and the ring; the callout | "Your lantern saved you" (`hud.call.saved`), raised to a line that never loses the slot: it waits at most 0.6 s behind a race word, and the "Combo +" line the ward brings waits behind it | today a minor line |
| The combo | 3 moves or 1,500 at stake (today) | the chip "×3 3,291 points" (today) with a small lantern cell on it that fills with the charge this combo's moves have sent; each move's mote flies on to the lantern | none new | the cell and the motes are new |
| **The first combo paid** | the first combo that pays on the save, run 1's lessons done | the first-time card in place of the callout; the score under the time for 2 s (today) | card: "Combo +4,296" / "Moves fill your lantern" | new (round 1's line, "Moves in a row multiply", left what a combo gives a guess) |
| Every later combo paid | a combo pays | today's callout | "Combo +4,296" | kept |
| The charm arches | run 1's gates | the arches answer with light; nothing said (today) | none | kept, **but run 1's arches give only charms that leave the lantern's rules alone** (section 9) |

### Run 2 on

| Moment | Trigger | On screen | Words (deck) | From today |
| --- | --- | --- | --- | --- |
| **The first charm gate** | the first gate of run 2, 60 m out (about 2 s), quiet | the tip in the lesson lane, the arch's glyph first; each arch wears its charm's gist as a tag over it, drawn as the riders' tags are | tip "Ride through one" (`hint.charm`); tags `charm.<key>.gist` ("a free hit", "longer combos", "a deep crouch") | **replaces the offers line** (16 words on the callout line, said in a set piece or a chase 6 times of 8, the first gate of each run unannounced) |
| Every later gate | a gate 60 m out | the tags over the arches; no line | the gists | the offers line goes |
| A charm taken | riding through an arch | the take line (today) | "Owl's Breath charm: longer combos" | kept |
| The boost tip, if run 1 never had a quiet lit moment | run 2's first quiet lit cell | as above | as above | |
| Perfect landing | run 3, as today | the lesson | "Tap when landing" | kept |
| **Drafting** | the first time in a ghost's wake, run 2 on, quiet but for that ghost | the tip, a ghost's glyph first | "Stay in their wake" | today run 4 or later behind the drift, spin and flip, or never, while "In a ghost's wake +40" shows from run 1 |
| The slingshot | the first slingshot out of a wake | the callout | "Slingshot +200" (today's style word) | kept |
| Drift, spin, flip | run 4 on, one a run (today) | the lesson | today's words | kept |
| **The new mechanic** | its first pickup (from run 6 by section 8's default) | its first-time card; then, if it needs a key, its tip in the player's own key, by its place on the HUD | its name and a four-word line; its tip | the slot is held for it |

### The deck, as the map has it (proposals for milestone 1)

| Id | Words | Where | Was |
| --- | --- | --- | --- |
| `card.lantern.title` | Lantern lit | the first lit cell's card | kept |
| `card.lantern.line` | Gold lights fill it | its line | "Tricks fill it up" (round 1 and 2: "Lights and tricks fill it") |
| `hint.boost.keys` / `.pad` / `.touch` | Press to boost / Press to boost / Tap here to boost | the boost tip, under the lantern or by its button | moved; touch's words new ("Tap to boost" left a critic unsure it meant the button) |
| `card.ward.title` | Your lantern saved you | the first ward's card | new (the callout's words) |
| `card.ward.line` | It took the crash | its line | new ("A lit cell takes a crash" used an untaught word) |
| `hud.call.saved` | Your lantern saved you | every later ward, a line that wins the slot | kept; raised |
| `card.combo.title` | Combo +{n} | the first combo paid | new |
| `card.combo.line` | Moves fill your lantern | its line | new |
| `hint.charm` | Ride through one | the first charm gate's tip, the arch's glyph first | new |
| `charm.<key>.gist` | a free hit, longer combos... | each arch's tag | kept; moved off the callout line |
| `charm.offers` | (off the HUD) | | "Ride through a charm. {list}" |
| `hint.draft` | Stay in their wake | the first wake's tip | "Ride behind ghosts" |
| `results.points.best` | Points {n} · your best here | the results, once a combo paid | new |
| `results.points.toBest` | Points {n} · {gap} to your best | the same, short of it | new |

### The results

- On a finish where a combo paid, the results say where the points went, once, in one line under the place's fact:
  "Points 15,942 · your best here" (or "· 2,000 to your best"). Missions and Trials are named only from their runs (the
  word list). Today no screen of the first six runs shows the points after the run.

### "How to ride" (T4: from the pause card and Settings)

One sheet, in the same words and glyphs the player was taught, each row only once its lesson or tip has shown:

| Row | Glyphs | Words |
| --- | --- | --- |
| Steer | A ← → D (keys), the left thumb's ring (touch), the stick (pad) | Steer |
| Crouch | Space, the right thumb's ring, A | Hold to crouch. Crouching is faster. |
| Jump | the same | Release to jump |
| Perfect landing | the same | Tap when landing |
| The lantern | the three cells | Lights and tricks fill it. |
| Boost | E, the lantern's button, X | Press to boost. It spends a lit cell. |
| Saved | the lantern | A lit cell takes a crash for you. |
| Combo | the chip | Moves in a row multiply. A fall loses it. Its moves fill your lantern. |
| Charms | the arch | Ride through one. It changes this run. |
| A ghost's wake | the ghost | Stay in their wake, then slingshot past. |
| Drift, spin, flip | as taught | as taught |
| The new mechanic | its glyph | its line |

### Where each piece goes (for milestone 1)

None of it touches the sim: every number the map shows is already in the sim's events or its state.

| Piece | Files | How |
| --- | --- | --- |
| The lantern from run 1 | `src/ui/hud.ts` (`LANTERN_RUN`, `lanternShown`, `lantern()`), `src/ui/notices.ts` (`first`) | on from the first charge on any run; the first-time card on the save's first lit cell (a save flag beside `hints`), not "run 2" |
| Motes to the lantern | a pooled fx layer (`src/ui/fx.ts` or a small canvas beside `figures.ts`) | on a `light` event (it carries x, y, z: project with the world's camera, as `riderScreen` is) or a `style` event with charge (`skillCharge` is exported and pure), a mote flies to the filling cell's box; a dozen pooled at most; costed at Low (P5's 0.5 ms) |
| A cell lit | `hud.ts`, `style.css` (`gs-lan-lit`) | the lift exists; add the ring and the chime (`src/audio`) |
| The boost tip | `src/game/hints.ts` (`LESSON_RUN.dash` 0, a new rule: run 1's three done or spent), `src/ui/hint.ts` | the keys' lesson anchored under the lantern's box, as the touch lesson already is to `[data-lesson-anchor="boost"]` |
| The key cap from the tip | `hud.ts` (`setBoostTaught`, `BOOST_RUN`) | taught when the tip shows, on any run |
| A boost, drawn | `hud.ts`, the fx layer | the spent cell burns down; one streak from the lantern's box to `riderScreen` |
| The first ward | `notices.ts` (`first('ward')`), `src/game/director.ts` (the ward's beat) | its card once a save; later wards' line a payoff tone that waits at most 0.6 s, and the same tick's "Combo +" waits behind it (`beatsui.ts` order) |
| A ward, drawn | `hud.ts`, the fx layer | the cell cracks; an arc from the lantern to `riderScreen`; the world's bubble round the sled is already there |
| The combo's cell | `hud.ts` (the combo row) | the charge its moves sent, summed by the app from `style` events with `skillCharge` |
| The first combo paid | `notices.ts` (`first('combo')`), `beatsui.ts` (`bank`) | the card in place of the callout, once a save, after run 1's lessons |
| The arches' gists | `src/render/charmgates.ts` (`crown()` gives each arch's top), the riders' tags' drawing (`src/render/ghosts.ts`) | a tag over each arch from 60 m out, in the tags' style with a marigold hairline |
| The offers line off | `director.ts` (the `charmGate` 'near' beat's `say`) | no line; the first gate's tip instead |
| The gate tip | `hints.ts` (a new kind, run 2 on, its arches on screen), `src/ui/deck/hint.ts` | "Ride through one", the arch glyph (a new path in `src/ui/icons.ts`) |
| Run 1's arches | `src/game/app.ts` (`runExtra` for the first run) | a first-run charm pool with nothing that changes the lantern (or no charm) |
| Drafting's tip | `hints.ts` (out of `LATE`, from run 2 at the first wake) | "Stay in their wake" |
| The results' points line | `src/ui/sequence.ts`, `src/ui/deck/results.ts` | once a run, where a combo paid |
| "How to ride" | the pause card and Settings (`src/ui/menus` files), its own deck | the rows of lessons and tips already shown (the save's counts and `hintsSeen`) |

## 8. The prototypes, and what blind critics made of them

### How the prototypes are made

- **Stills.** A capture with stills (`r11-teach-capture.sh <name> keys touch` with `R11_EXTRA="stills: true, runs: 3"`)
  rides runs 1 to 3 as the captures do, and at each moment the map changes (a lesson, the arches 35 to 60 m out, a cell
  lit, the boost, a ward, a combo showing, a combo paid, the offers line, a charm taken, a quiet moment every 15 s) it
  freezes the picture (the director's time scale at 0 on the sim and the render), shoots it with the UI, keeps the UI's
  DOM and the sim's state (the lantern's charge, the combo, the rider's place on screen, the arches' places on screen),
  and shoots the canvas alone. Its pilot also boosts at the first quiet lit moment once run 1's lessons are done, as the
  map's player would (a still taken just before: "preboost").
- **The stage** (`prototypes/r11/stage.html?s=<still>`) lays the game's own UI DOM back over the canvas-only frame with the
  game's own style sheets (tokens, style, phone, hint): that is "today". With `&v=map` and the map's changes named in the
  query (`map.ts`: `lan`, `tip`, `card`, `combo`, `arches`, `callout`), it is the same moment as the map draws it,
  nothing else moved. `r11-teach-stills.mjs` writes each still's frame and DOM to `prototypes/r11/stills/` and the map's
  storyboard to `prototypes/r11/lists/<form>-map.json`, each moment with the rule (section 7) that drew it.
- **The index** (`prototypes/r11/index.html`) lists every moment with Today and Map at its own size (907 x 510 keys,
  800 x 450 touch).
- The first keys stills hid the UI by its visibility, and the place and the race pill (which set their own) stayed drawn
  in the canvas-only frame, under the cards the map adds. The capture hides it by opacity now; the keys stills were
  ridden again.
- Two more reloads stopped touch stills 21 s and 4 s into run 1 (`stills3`, `stills4`). The cause: the stage loaded each
  still by `new URL(`./stills/${name}.json`, import.meta.url)`, which Vite turns into a glob of every still, so the stage
  module depended on every file in `prototypes/r11/stills/`, and writing a still (or editing a prototype module) while a
  capture rode on the same server reloaded every page on it, the game's too. The stage now fetches plain paths. Rule
  for a lane: never let a page's module graph reach files you write during a capture, and no module edits while one
  rides on the same server. The touch stills were ridden again (`stills5`).

### What was shown, and to whom

- **The pages:** the lantern's states (filling: motes from the rider to the filling cell, its rising edge bright; a
  cell lit: the lift, a ring, the card; ready: the lit cells and the key cap; spent on a boost: the cell burning down and
  a streak to the sled; spent on a ward: the cell cracked, an arc to the rider, the card), the combo's charge (a cell on
  the combo's chip, a mote on to the lantern) and its first payment (the card), and two first-time tips (the boost under
  the lantern or by its button; "Ride through one" with the arches' gists over them). Each over real frames at 907 x 510
  (keys) and 800 x 450 (touch, a phone held sideways), from `prototypes/r11/index.html`.
- **The storyboards:** runs 1 to 3 as the map draws them, every still of a stills capture (17 to 20 moments a run)
  rendered with the map's changes, then each run's results and Details as the game drew them, and `words.md` (each
  frame's words on screen). Keys: run 1 is the ride of `stills2` (the ride of `stills3` met no ward in three runs; see
  below), runs 2 and 3 of `stills3`. Touch: `stills5`. Folders `shots/r11/teach0/story-map-keys`, `story-map-touch`.
- **The control:** the same keys moments as the game draws them today (`story-today-keys`), read by a fresh critic, so the
  storyboard's own form (fewer frames, three runs) is measured apart from the map.
- **The blind pairs:** eight moments a form, today against the map, the map's side on a seeded side, the key in
  `shots/r11/teach0/keys/pairs1.json` (outside the critic's folder). The critic read ART.md 1 and 10 first and was asked
  which side would better help a new player understand what is going on and what to do, without getting in the way.

### Round 1

**Blind pairs: the map picked in 14 of 16** (keys 7 of 8, touch 7 of 8; the bar is 2 of 3). The two it lost were the same
moment on both forms: run 1 at 2 to 3 s, where the map's lantern arrives beside "Hold to crouch" ("B keeps to one
lesson; in A a lantern lighting in the corner competes with it, and its streak by the sun reads as flare"). Its other
notes, worst first:

- the gate tags' words are jargon ("wakes fill it", "lantern back", "a deep crouch") and sit over the view ahead;
- the card lines use a new term ("A lit cell takes a crash": "cell" is never introduced);
- the arc and streak lines cross the sky (in motion they would last a fraction of a second; in a still they read as
  lines);
- the chip's cell "reads as a battery icon" at its size;
- the lit ring spilled over the lantern's word;
- (today's, both sides) the first-time card's glyph sits on a 14% marigold tint, where ART.md 10 says a marigold disc;
  "You beat Juno Vale" against the deck's rule; five rows stacked at top centre at a race's start.

**The sheet, from the storyboards** (a fresh critic each, marked by this lane and by a fresh marker, who agreed on every
question):

| Storyboard | Q1 for | Q2 fills | Q3 key | Q4 crash | Q5 ready | Q6 combo | Q7 gives | Q8 lose | Q9 charm | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Keys, today (the control) | 0.5 | 0.5 | 0.5 | 0 | 1 | 1 | 0.5 | 0.5 | 1 | **5.5 of 9: 6.1** |
| Keys, the map | 1 | 1 | 1 | 1 | 1 | 1 | 0.5 | 0.5 | 1 | **8 of 9: 8.9** |
| Touch, the map | 1 | 1 | 1 | 1 | 1 | 1 | 0.5 | 1 | 1 | **8.5 of 9: 9.4** |

- **Same moments, today against the map: 6.1 to 8.9 on keys.** The map moved the lantern's two uses, what fills it,
  the key and the crash from guesses to sure; the critics named the first ward's card ("cause and effect in one frame")
  and the boost tip at the first lit cell as what taught them most.
- **What still held the map back:** what a combo gives (both: points sure, the lantern a guess: "a tiny lantern icon sat
  next to the combo score once") and, on keys, how a combo is lost (no combo was lost in that storyboard, so "Don't
  fall" alone left it a guess).
- **The storyboard is harder than a capture:** three runs and 17 to 20 frames a run against five runs and 22 frames.
  Today's capture of runs 1 to 5 scored 8.3 (keys) and 8.9 (touch); today's storyboard 6.1.

### Round 2 (the fixes, then fresh critics)

- The first combo paid's card line says what its moves give: "Its moves fill your lantern" (it said "Moves in a row
  multiply"; the multiplier shows on the chip).
- On run 1 the lantern waits for the three lessons (their first 8 s here) unless a cell lights first.
- One lit ring, closer to its cell; shorter mote trails, smaller motes.

**Blind pairs: the map picked in 16 of 16** (fresh critic, reshuffled sides). Its remaining notes: the gate tags'
words are untaught ("wakes fill it", "a free hit"); "Its moves fill your lantern" reads awkwardly ("Its" unclear); "cell"
is a term never taught; the arc and streak lines cross the view in a still; a paid combo as a card hides the race pill.

**The sheet** (fresh critics; this lane's marks, by the same rules):

| Storyboard | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Keys, the map | 0.5 | 0.5 | 1 | 1 | 1 | 1 | 1 | 0.5 | 1 | 7.5 of 9: 8.3 |
| Touch, the map | 1 | 1 | 0.5 | 1 | 1 | 1 | 1 | 0.5 | 1 | 8 of 9: 8.9 |

- Question 7 is now right on both ("Points... Light for your lantern ('Its moves fill your lantern'). Sure").
- The rest moved by half a point either way on the same frames: the keys critic called the boost "a guess that the boost
  runs on it" where round 1's was fairly sure, and the lights "half sure, because I don't know what a light is"; the
  touch critic was unsure the tip meant tapping the lantern itself ("Guess that you tap the lantern itself and not just
  anywhere"). One critic a storyboard is a noisy measure: four map readings so far score 8.3 to 9.4 (mean 8.9).
- What still stands in the way, from every reading: **what a "light" is** (the gold drops on the course are never named
  where they are), **what a boost looks like** (a still cannot show the speed; "I never actually saw a boost happen"),
  and **how a combo is lost** (no storyboard lost one; "Don't fall" alone leaves it a guess).

### Round 3 (the words)

- The first lit cell's card: "Lantern lit" / "Gold lights fill it" (the drops on the course are gold; the combo's card
  names the other half).
- The first ward's card: "Your lantern saved you" / "It took the crash" ("cell" was never taught).
- The first combo paid's card: "Combo +4,296" / "Moves fill your lantern".
- Touch's boost tip: "Tap here to boost", its caret at the button.

**The sheet** (fresh critics; marked by this lane and by a fresh marker, a stricter one than round 1's):

| Storyboard | Q1 | Q2 | Q3 | Q4 | Q5 | Q6 | Q7 | Q8 | Q9 | This lane | The marker |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Keys, the map | 1 | 1 | 1 | 1 | 1 | 1 (0.5) | 0.5 | 1 | 1 (0.5) | 8.5 of 9: 9.4 | 7 of 9: 7.8 |
| Touch, the map | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 0.5 | 1 (0.5) | 8.5 of 9: 9.4 | 8 of 9: 8.9 |

(The marker's mark in brackets where it differs, by half a point each time, so by the sheet's rule neither "lower stands".)

- **The lantern is now answered sure on every reading:** what it is for (both uses), what fills it (gold lights and
  moves), the key or the tap, the crash, ready at a glance. Both critics named the first ward's card as what taught
  them most, and the touch critic "Lantern lit / Gold lights fill it, then Tap here to boost, then Combo +4,242 / Moves
  fill your lantern, one right after another".
- **What the marker held back:** "why you'd pick a charm" marked a guess by both (Q9), the combo's clock a guess (Q6),
  the combo's lantern link "probably" on keys (Q7), and how a combo is lost (Q8, touch: never seen lost).

### What stands in the way of 9 of 10 on every reading

Six readings of the map's storyboards (three rounds, two forms) scored 7.8 to 9.4 (this lane's marks 8.3 to 9.4; the
markers' 7.8 to 9.4), against today's 6.1 on the same moments. The bar (9 on both) was met by this lane's marks in round
3 and by the stricter marker on neither form. What stands in the way:

1. **The measure moves by about a point on the same frames.** One critic and one marker a storyboard: the same answers'
   hedges ("pretty sure", "a guess") and a marker's reading of a question's core (is "why you'd pick one" part of Q9?)
   move a score by 0.5 to 1.5. Milestone 1 should read each form with two critics and two markers and report the mean,
   on the built game in motion.
2. **A still cannot show motion.** The motes and the boost's speed are motion; in stills a boost's streak was read as
   "a dotted line" and the critics were unsure they had seen a boost. In the game they are a second of light and speed.
3. **Some moments may never come in three runs:** no storyboard lost a combo (Q8 stayed a guess from "Don't fall"), and
   one keys ride met no ward in three runs once the boost was taught early (section 9 item 9).
4. **The charms' words** (Q9's "why"): the gists are still the deck's ("wakes fill it", "lantern back"), the next words
   pass (section 9 item 10).

## 9. Past the brief's defaults (item 6)

The owner handed the calls to the main lane (DECISIONS 433). Where the evidence says a default stands in the way of a
player understanding, this lane says so and recommends.

1. **The lantern belongs on run 1's HUD** (413 and 420 kept it off). A new player's lantern fills from the first
   seconds, lights about 25 s in and wards at least once on run 1 (section 3: 12 of 12 bot rides; touch run 1 lit all
   three by 25 s). Off the HUD, run 1's ward is said about a thing the player cannot see, when it is said at all. The
   four-thing HUD holds: run 1 shows the place, the time, the lantern and pause. **Recommend: on from the first light.**
2. **The boost at the first lit cell, which is on run 1.** Section 2's own bar: "Taught in the moment it can be used:
   the boost the first time a lantern is lit". The first lit cell comes 13 to 30 s into run 1, after run 1's three
   lessons (done by about 11 s in both captures). **Recommend: the boost tip at the first quiet lit moment, run 1 if
   one comes, else run 2**, under the lantern (keys) or by its button (touch), never in the same second as the lantern's
   card.
3. **Run 1's silent charm must not change the lantern.** Three of the six starter charms rewrite what the lantern does
   (Comet's Tail: it never saves you; Second Wind: a fall empties it; Guardian Wisp: lights fill it slower), Hearthstone
   a fourth; the run 1 arch hands one out with no words (413). Touch run 1 rode Comet's Tail: three falls with three lit
   cells, no ward, nothing said why. **Recommend: run 1's arches light and give nothing** (the first charm comes on run 2
   with its tip); failing that, run 1 offers only Owl's Breath. A game-layer change (the first run's charm pool), not the
   sim's.
4. **The charm offers line goes.** Sixteen words on the one callout line whose bar is four, said in a set piece or a
   chase 10 times of 17, and for a run's first gate 3 times in 10 (each over the opening view). The arches carry their
   own gists as tags (as the riders' tags are drawn); one tip, "Ride through one", once a save. **Recommend: replace
   it.**
5. **The ward's line must win the slot.** It is a minor line today (director.ts 1010): it showed for 3 wards of 9, and
   in 5 of the 6 misses the "Combo +" line of the combo the ward itself banked took the slot. **Recommend: a payoff line
   that waits at most 0.6 s and is never dropped**, and the first ward a first-time card.
6. **The combo needs no new reward in the run** (the brief's section 8, item 5's alternative). The lantern is not short for a new
   player: every bot ride capped it at 300 on run 1, and touch run 1 rode 140 s with three full cells it could not see.
   A combo that also paid charge would pay into a full lantern. What is missing is the link on screen (its moves already
   charge the lantern) and the points' purpose after the run. **Recommend section 8's default, made visible: the cell on
   the combo's chip, the motes, the first-paid card ("Moves in a row multiply") and one line on the results ("Points
   15,942 · your best here").**
7. **The twelve terms.** "Combo" has been on the HUD from run 1 since round 10 ("Combo +3,134", "Combo lost", "Best
   combo yet") but is not among the twelve; the word list introduces it with a mission. The map names it once, on the
   first combo paid. **Recommend counting it**, and, if a term must make room for it or the new mechanic, letting "XP"
   wait for run 11 (it shows only in Details' sum, below the fold in every capture here).
8. **Drafting earlier.** "In a ghost's wake +40" shows from run 1 every run; its lesson is last of four late lessons
   (run 7 at the earliest, or never). **Recommend: its tip at the first wake from run 2.**
9. **The boost taught early makes the ward rarer.** A player who boosts at the first lit cell spends what would have
   warded: the pilot boosting from run 1 met no ward in three keys runs (`stills3`) and its first only on run 2 on touch
   (`stills5`), where one never boosting warded 1 to 4 times on run 1 (section 3). So the ward cannot wait to be met:
   **recommend its first-time card whenever it comes (as the map has it) and the save named in "How to ride" from the
   first lit cell**, and, if milestone 1's sheet still finds question 4 short, a second line on the first lit cell's card
   after the boost tip ("Keep one: it saves you").
10. **The charms' gists are the next words pass.** Both blind critics' first change was the arches' words: "wakes fill
    it", "lantern back", "a deep crouch" and "a free hit" use things a new player has not met (a wake, "it", a hit as a
    thing). The map moves them onto the arches and off the callout line; their wording is the deck's
    (`charm.<key>.gist`), and the main lane should give them a reader round of their own.

## 10. What the main lane must decide (with this lane's recommendation)

1. **The teaching map (section 7) for milestone 1.** Recommend it as written, with round 3's words: the lantern on the
   HUD from run 1 once its lessons are done (or its first cell lights); "Lantern lit / Gold lights fill it"; the boost
   tip at the first quiet lit moment, under the lantern or by its button; the first ward ("Your lantern saved you / It
   took the crash") and the first combo paid ("Combo +4,296 / Moves fill your lantern") as first-time cards; the
   ward's line made a payoff that never loses the slot; the offers line replaced by the arches' tags and one tip;
   drafting's tip at the first wake from run 2; the results' points line; "How to ride". Evidence: blind pairs 14 and
   16 of 16; the sheet 6.1 (today) against 7.8 to 9.4 (the map) on the same moments.
2. **The measure for milestone 1's T5.** Recommend two critics and two markers a form, on captures of the built game
   (runs 1 to 5, as this lane's captures ride them), the mean reported: one reading moves by about a point.
3. **Run 1's arches** (section 9 item 3). Recommend: they light and give no charm; failing that, only Owl's Breath.
4. **The combo's reward** (the brief's section 8, item 5). Recommend the default made visible, no new reward in the
   run (section 9 item 6).
5. **The twelve terms.** Recommend counting "combo", and letting "XP" wait for run 11 if a term must make room.
6. **The frozen picture** on The Old Run's first ride after a Daily (section 4, finding 10): for perf0 or the main lane
   to reproduce and fix; it is 15.8 s of a run with no picture.
7. **The browser slot's take** (section 4's incidents): recommend `browser-slot.sh take` reads its owner file back
   before it reports the slot taken, and a wait of 15 s after a give before the same lane takes again (the main lane's
   rule since 03:10).
8. **The charms' gists** (section 9 item 10) and **"Light stolen"** (every critic's first confusion in a run's first
   second, said before anything is taught): a words pass for the deck lane or the main lane.

## 11. Still short

- **No person has played it.** The pilot is the game's own bot with a new player's ignorance held back; the critics are
  models reading frames and words. The sheet measures what the screens make it possible to know.
- **The storyboard is frames, not motion.** A mote's flight, a cell's lift and the ward's arc are drawn as one moment of
  each; how they read in motion at 60 fps (and whether they distract in a race) is milestone 1's to judge in the game.
- **The phone held upright (390 x 844)** was not captured or prototyped: the two forms are CrazyGames' 907 x 510 (keys)
  and 800 x 450 (touch, a phone held sideways).
- **The pad** was not captured; its glyphs follow the keys' (X for the boost).
- **Runs 3 to 6's late lessons** (the landing, drift, spin, flip, draft) were never seen: the pilot did them unasked.
- **The keys storyboard joins two rides:** run 1 from `stills2`, runs 2 and 3 from `stills3` (whose run 1 met no
  ward); its run 1 results ask for one more ghost for Frostfang, its run 2 is on another mountain (a critic noticed).
- **The stills folder** holds every capture's stills, those no list uses too (the first captures'); the lists in
  `prototypes/r11/lists/` name the ones the storyboards and pairs use.
- **The capture's words file** reads the HUD's units only: the canvas's words (ghosts' tags, the graveyards' signs, the
  edge chips) and the mood reveal's banner are in the frames, not in `words.md` (every critic noticed).
- **The pages' console:** the stage pages and the index logged nothing; the one 404 each shot run logged was Chrome's
  favicon request for the JSON list the script opens first (the harness, not a page).
