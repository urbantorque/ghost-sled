# Round 12: the qa lane (milestone 6's QA on the round's candidate)

Written as I went. My brief is `notes/r12-briefs/qa.md`. The sections are the brief's, in its order. What the main lane
must decide and what needs a person are at the end.

## The candidate and the method

- **The candidate is 8c04eb90**, my branch with `round-12` merged in at c9c76afa: p1's pools, m1b, m2b and q4 on top of
  q3, f4 and j1. Its `src` and `tests` are exactly `round-12`'s c42f4959. Every figure here is on 8c04eb90 unless it
  says otherwise.
- **The first sitting is void.** It started on 9f215c37 on 15 December and ended in that night's blue screens (DECISIONS
  480), a few minutes into the first matrix session. Its stills are kept apart (`shots/r12/qa/void-15dec-matrix/`) and
  no figure here comes from them. What it left that still holds: the guidelines sweep of 9f215c37 (section 6, read
  again against 8c04eb90's diff) and the Safari check (section 7, checked again).
- **Round 11** is `main` at 6cf26432, checked out detached in a worktree of my own (`.claude/worktrees/r12-qa-r11`, its
  `node_modules` a junction to the main checkout's).
- **The suite:** not run here. The main lane's on the q4 merge with `0fe330a5` is the same code as 8c04eb90's `src` and
  `tests`: tsc clean, 188 files, 3,245 passed, 4 expected to fail (`shots/r12/main/suite-q4.log`, DECISIONS 484).
- **The brief's item 3** cites DECISIONS 451 for the old bests' mark. The main lane corrected it (15 December, about
  20:25): the mark is DECISIONS 454 item 2 and 467 (`save.ts` `oldRules` reads `replay.ts` `isWindowRecord`; a best set
  before the update says so until beaten). The saves are checked against that.
- **Builds, release only,** in the heavy slot with no browser open (`scripts/r12/qa-heavy.sh`, 17 December 15:27): the
  candidate to `dist/r12-qa` in my worktree, served by `vite preview` on 4946; round 11 to `dist/r12-qa-r11` in its
  worktree, on 4947.
- **The machine (DECISIONS 480):** I was the only lane running. Before every take: free memory 1.5 GB or more, no other
  Playwright or headless_shell browser (`shots/r12/qa/batch1.sh` waits for both; the take counts the browsers itself),
  and on mains, or on battery at 50% or more for the takes that give no time to compare (the laptop was off mains from
  15:48 to 16:35; section 1). 10 s or more between a give and the next take. The owner's OLED Care screensaver ran all
  afternoon and was left alone. The System log's 41, 1001 and 6008: none since 15 December 23:29 when I started at
  15:16, and none when the sitting ended at 17:24. The screensaver was running again from 16:59. A plain static server
  on 4948 (`scripts/playtest/r11-qa-static.cjs`) serves the candidate under `/ghost-sled/`, framed by a host page from
  another origin, for the stickers.
- **Everything is on the release builds,** with no `?debug` unless a section says so, the mock platform standing for
  the SDK (`?platform=mock&mockAds=1&mockAdDelay=1500`).
- **The browsers** are the installed Chrome and Edge through Playwright's `chrome` and `msedge` channels, Playwright's
  own temporary profile, headless, one at a time, each inside the browser slot only while open. The configs are round
  11's `qa-*` ones, without the autoplay switch. A fresh browser loads its origin once and waits 12 s first.
- **The tools** (`scripts/r12/qa-*`, new here):
  - `qa-session.js`, run per browser and size by `qa-session.sh` under the lane's playwright-cli session `r12-qa`:
    round 11's session (`scripts/playtest/r11-qa.js`) brought to round 12's screens. See section 1.
  - `qa-digest.mjs`: the matrix, Backspace, the console, the SDK's calls, the HUD's words by run, as markdown.
  - `qa-oldsave.cjs` and `qa-records.ts` (section 3); `qa-run.sh` runs a node probe inside a hold of the slot.
  - `qa-stair2.cjs` (17:20): q4's stair on fresh upright pages with no notch (`shots/r12/qa/stair2/`).
  - `qa-recheck.cjs` (17:13 to 17:16): what the matrix left open, on round 11 and the candidate: an old save's title
    at 907x510, the title at 320x568, Settings' focus, and the paid line read every frame (`shots/r12/qa/recheck/`).
  - `qa-mkfix.ts`: the fixtures moved to today (`shots/r12/qa/fixtures/`).
  - Round 11's probes, unchanged, for section 4: `r11-qa-audio.cjs`, `r11-qa-audioctl.cjs`, `r11-qa-stickers.cjs`.
- **Raw output:** `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/qa/`.

## 1. The matrix: CrazyGames' QA as they run it

Nine sessions on 8c04eb90, 17 December, one browser at a time through the slot: Chrome at 907x510 and 1920x1080 by keys,
800x450 and 1080x607 by touch, and a phone held sideways at 844x390 (touch, with a notch's safe area); Edge at the same
four sizes, by the same inputs. Each session is a first visit (three runs), a six-run save, the mid-50 save (five runs
on Lanternfall and Ember, the midgame ad, the rewarded offer, Details, the rooms), `?fps` both ways round, and the
Gablefall title reel. The phone session also rides the stair at 390x844 and 320x568, held upright.

Times: Chrome 907 15:31 to 15:39 and Chrome 800 15:40 to 15:48, on mains. The laptop came off mains at 15:48. Nothing in
the matrix is a time to compare, so the sessions went on on battery at 89 to 100%, the power written in
`shots/r12/qa/batch-rest2.log` beside each take: Chrome 1920, 1080 and the phone, then Edge 907. On mains again from
16:35: Edge 1920, 800 and 1080 (to 17:00). Free memory 2.6 to 5.3 GB at every take. No other Playwright browser was open
at any take. Each session took 443 to 548 s.

What I looked at myself: the stills named below, and every flagged screen's still. The rest is the script's audit (type
under 12 px, words cut or over words, controls out of sight, touch targets) and its word log. The digest is
`shots/r12/qa/matrix.md`; each session's stills and JSON are in `shots/r12/qa/matrix/<session>/`.

### What passed

- **The audit flags nothing real on the game's own screens,** in all nine. The one flag every session shows, the switch
  veil's "Lanternfall" over "The town of lanterns", is the italic title's box reaching into the line under it; the still
  is clean (as on 15 December). The `?fps` card's flags are item 4 below; the phone's title flags at 320 are my
  session's (item 7); its "Crouching is faster" over "Release to jump" at 5 s is one lesson leaving under the next (the
  still shows only the new one, `chrome-land844-first-run1-5s.png`).
- **Backspace closed every surface it should** in all nine: Daily and Cup, Progress, Settings (from the title and over
  the pause card), How to Ride (back to Settings and back to the pause card), the garage, photo mode, Watch Your Run,
  Details, the Almanac and The Twelve. It does nothing on the title and the results and leaves the pause card up, as
  DECISIONS 429 kept it. The one surface it should close and did not is the `?fps` card (below).
- **Run 1 says no names and no race words before 20 s** in every session (`scripts/r12/qa-digest.mjs`'s run 1 line). The
  first race word came at 20.2 s at 800 ("You passed Old Wren") and at 1080; at 907 only on the script's carry.
- **Details' focus (q4):** opened by a pointer, Details gives focus to the results' story (`section.gs9-story`) on
  close, and Space then raced, in all nine. Opened by keys (Tab to Details, Enter, Escape), focus came back to the
  Details button in the four sessions that reached it by Tab (Chrome and Edge at 907 and 1920).
- **The rooms by a pointer (q4):** Daily and Progress, opened by a click and closed by Backspace, give focus to the
  title's Ride in all nine.
- **The paid chip never stood beside its own paid line** in any of the nine, and in the recheck the line came on each
  pay with the chip gone (item 8 below).
- **The stair of tags on the narrowest phone (q4):** Lanternfall's first gate, each tag whole inside the screen, read on
  the stills. In fresh upright pages with no notch (`scripts/r12/qa-stair2.cjs`, 17:20, `shots/r12/qa/stair2/`): at
  320x568 the three tags stand as a stair of three lines, the leftmost arch's tag on top (`stair-320-row.png`); at
  390x844 they take two lines, the middle arch's tag above and the outer two below, each over its own side
  (`stair-390-row.png`). Every box inside the screen as the row rises and 1.2 s on (`stair2.json`). The phone
  session's stills (`chrome-land844-stair-390-row.png`, `-320-row.png`) show three-line stairs at both sizes, but
  that session kept the sideways phone's 47 px side insets when it stood the page upright (item 7 below).
- **The gate's row from 3.3 s (q4)** holds on the ground. Of 55 rows not carried past by the script, 49 stood 3.17 s or
  more before their gate (3.17 to 8.33 s; the watch samples every 100 ms). Lanternfall's first gate at 575 m: 3.58 to
  4.12 s in all nine. The short ones are under "what failed".
- **The Gablefall title reel shows its three riders on the roofs.** femi.glide is the reel's hero, drawn in the player's
  red; Kaito Mori and Juno Vale ride with her, 2,060 to 2,330 m down, in all nine sessions. On
  `matrix/chrome-907/chrome-907-reel-gablefall-1.png` all three are in sight on the snowy roofs: the hero in red at the
  front, Juno Vale named beside her, the third further up the ridge, the town and the viaduct beyond. At 844x390 two are
  in frame (`chrome-land844-reel-gablefall-2.png`). Answering p1's item 7: yes.
- **The hidden page:** a run paused when the page was hidden and the SDK heard nothing, in all nine.
- **`?fps`'s Copy** says "Copied" in all nine.

### What failed or is short

1. **The arch tag row runs off the left edge at 907x510.** On Frostfang's first gate the left tag is cut whole or in
   part and the middle one loses its disc. Chrome: `matrix/chrome-907/chrome-907-first-run2-row.png`,
   `chrome-907-six-run6-hud.png`; Edge: `matrix/edge-907/edge-907-first-run2-row.png` ("lantern refills after boosts"
   cut at the left edge). Whole at 800x450, 1080x607 and 1920x1080 (`chrome-1920-first-run2-row.png`). The void sitting
   of 15 December shows it too, so it is not q4's. The family critic named it among its worst three (section 5).
   When it happens: run 2 of a first visit opens with a jump, the camera swings right, and the first gate's arches
   stand left of centre as the row rises (in the still they are at about x 230 to 300). The row follows its arches,
   and `fitRow` keeps a row inside the screen's edges only on an upright screen or when it takes two lines
   (`src/render/archtags.ts` 489, `fitRow(ox, ow, w, placed, up, w < h)`). The sessions by keys met that moment (907 and
   1920, both browsers); at 1920 three tags are narrow against the screen and the row stays whole. The 800 and 1080
   sessions (touch) rose on the ground and never met it. With the arches near the middle the row is whole at
   907 (`chrome-907-mid-run1-row575.png`). The cause is my reading of the code; not compared with round 11.
2. **The gate's row is late when a race pill has just come.** On the first visit's run 3 (first gate at 110 m), when
   "Ravi_on_Fire 10 m ahead" rose at 2.5 s the row waited until 4.2 s (62 m, in the air) and stood 2.0 s before the gate
   (Chrome 907) and 2.1 s (Edge 1920). Where no pill came, the same run's row rose at 1.4 to 1.8 s and stood 3.6 to 4.8
   s. Two of two runs with the pill. No still at the rise; the word log is in each session's JSON (`words`,
   `first-run3`).
3. **At 907 by keys, a row that rises in the air stands short.** Chrome 907's rows rose at 2.2 to 2.3 s (37 to 39 m, in
   the air) on four runs and stood 2.75 to 2.83 s before the 110 m gate; the rider was at 18.5 m/s at the rise and 30 at
   the gate. The other sessions' rows rose on the ground at 1.3 s and stood 3.2 s or more. One more, Chrome 907 mid-run
   5, stood 1.73 s, but its speed (48 m/s on average) says the script may have carried it in small steps; I do not count
   it.
4. **The `?fps` card covers the results' moment** at 1920x1080 and 1080x607 mirrored, and at 844x390 the plain way
   round: `matrix/chrome-1920/chrome-1920-fps-mirror-card.png` ("First down the mo..." cut, "Your first finish here"
   hidden), `matrix/chrome-land844/chrome-land844-fps-card.png` (the whole left column under the card). The plain way at
   1080 covers the reward card instead (`chrome-1080-fps-card.png`). This is the sweep's B1 (section 6), seen. Only
   `?fps` shows the card.
5. **Backspace does not close the mirrored `?fps` card** (all nine). Its key listener is on the card itself
   (`src/ui/fpscard.ts` 624), and the card takes no focus when it comes; the plain one closed only because the script
   had pressed Copy first. The comment there says it closes as the top surface.
6. **Settings opened by a pointer gives focus to the page** (`body`) when Backspace closes it, in all nine, and a
   Tab after it leaves focus there; the rooms give it to Ride. Round 11 does the same (`shots/r12/qa/recheck/`, below):
   Settings opens by round 11's path (`src/ui/title.ts` 567, `ui.ts` 221), which q4 did not touch. Low.
7. **Withdrawn: the narrowest phone's title.** The phone session's stills at 320x568 cut the mountains' names
   ("Pinecre", "Frostfa" and four more), and at 390x844 "Lanternfall". That is my session: it keeps the sideways phone's notch,
   47 px each side, when it stands the page upright. A fresh 320x568 page with no notch has every name whole, on both
   rounds (`recheck/r12-B-title-320.png`, `recheck/r11-B-title-320.png`). The stair's stills carried the same 94 px
   less; a pass with no notch is in "what passed" above.
8. **Withdrawn: the paid line.** In the matrix the word log never read a "Combo +N" line: 53 pays, the chip saying each
   figure alone. A recheck that reads every frame, on a mid-50 run ridden by keys for 45 s with no carry
   (`scripts/r12/qa-recheck.cjs`), saw 3 pays and 3 "Combo" lines, none beside its chip's figure
   (`recheck/r12-D-combo-line.png`: "Combo +13,182" up, the chip gone). The matrix's mid runs are carried by the script
   at a fixed speed, and its watch samples every 100 ms on change; one of those hid the lines. q4's rule holds.
9. **"The crash slowed you" never came** in nine sessions. The script's crashes are its own (a fall, the lantern); none
   was followed by losing places in the 6 s. Not met, so not checked.
10. **Today's Daily on run 2:** not offered. The mid-50 save's first results offered "Race Suki Ember (On Ember)", a
    rung of The Twelve. By the rule that is right: `src/game/goals.ts` `primaryButton` puts a rematch, a near mission
    and a duel before the Daily. The Daily was ridden on run 5 ("Gold on today's Daily").

Also seen, not faults: the phone's notch is kept (safe area 47 px each side, 21 below); at 844x390 the first run's
"Crouching is faster" stands over "Release to jump" by 23 px for a moment as one card follows the other; the stair
part's two runs end in a reload, so the phone's SDK log has two starts without stops.

## 2. The console and the SDK

- **The console:** nothing in all nine sessions. No error, warning or page error, no failed request, and no log, info or
  debug line either.
- **The SDK, in order, the same in every session:** loadingStart, init (the mock), reportGameCompletedPercentage,
  loadingStop on each load; gameplayStart and gameplayStop around every run, paired (12 and 12); happytime 4 times (run
  1's finish, run 6's, a new best on the mid-50 save, the `?fps` run); the midgame ad once after run 4 (requestAd,
  adStarted, adFinished, then gameplayStart); the rewarded offer once (requestAd, adStarted, adFinished). The percentage
  climbs 0, 1, 2, 3 on the first visit and six-run save and reads 31 to 34 on the mid-50 save. Where a session's log
  opens with a loadingStart and no loadingStop, it is the script's own reload that clears the save (the step
  `first-clear`).
- **The page hidden in a run:** paused, and the SDK heard nothing, in all nine.
- **The stickers' framed page** is in section 4.

## 3. Saves and records: every round 11 save and record still plays

### The records (`shots/r12/qa/records/`)

Each list replayed by each tree's own sim (`scripts/r12/qa-records.ts`), round 11's (6cf26432) and the candidate's,
in one hold of the heavy slot with no browser open (`scripts/r12/qa-heavy-records.sh`, 17 December 17:10 to 17:11).
"Byte-exact" is the record read and written again by the tree's own codec giving the same string. "The same ride" is
the same end tick, finish tick, score, z and sim hash on both trees.

| list | on round 11 | on the candidate |
| --- | --- | --- |
| round 11's pools, kept in `tests/fixtures/pools-r11` (405) | 405 byte-exact, none with bit 30, all as the pool says | 405 byte-exact, none with bit 30, all as the pool says; the same ride as round 11, 405 of 405 |
| each tree's bundled pools | round 11's 405: byte-exact, no bit 30 | p1's 406 (50 a mountain, 53 on Gablefall and Gullhaven): byte-exact, bit 30 on all 406 and decoded so, each riding to the ticks, finish and score its pool says |
| the fixtures' bests and grudges (42) | byte-exact, no bit 30 | byte-exact, no bit 30; the same ride, 42 of 42 |
| the old save's bests (5, below) | byte-exact, no bit 30 | byte-exact, no bit 30; the same ride, 5 of 5 |
| two live runs, 20 s by keys (below) | each replays to the live sim's hash at its tick | the same; the candidate's own run carries bit 30 |

- **Every record without bit 30 replays byte-exact** on the candidate, and rides as it did on round 11: 405 pool
  riders, 42 fixture records, 5 bests from a save round 11 wrote. No errors.
- **The live runs:** a run ridden 20 s by keys in round 11's build, and one in the candidate's, each snapshotted with
  the live sim's tick and hash. Each tree writes the run's record with its own codec and replays it to the same hash at
  the same tick (round 11's 1,228 ticks, the candidate's 1,220), on both trees. The candidate's record has bit 30 and
  decodes as a window record; round 11's has none.
- Two of the old save's five bests end short (Ember at 620 m, the Daily at 272 m). Both are runs my probe carried to
  the line in round 11's build, so their inputs alone do not reach it. They end at the same place on both trees.

### A round 11 save in the candidate (`shots/r12/qa/oldsave/`)

`scripts/r12/qa-oldsave.cjs`, Chrome 907x510, 17:01 to 17:04: the mid-50 fixture loaded into round 11's release build
on 4947, a run and the Daily ridden there, the save exported, then opened by the candidate on 4946.

- **The candidate reads it whole.** Its save object is round 11's key for key; the one difference is the order of
  two fields inside `contracts` (the same values).
- **The old bests are marked, as DECISIONS 454 item 2 and 467 say.** On the title each chip with a round 11 best reads
  "Your best is 1:48.1, set before the update" (Pinecrest, Frostfang, Ember, Sakura), and Ride says "Beat your best
  from before the update: 0:30.4" (`r12-title.png`). In the race the old best rides as "Your best, before the update"
  (`r12-run1-details.png`). Once beaten the mark goes: "Your best is 0:16.4", "Beat your best: 0:16.4".
- **A new best is written as a window record (bit 30)**: the beaten Ember best and a first best on Gablefall both read
  as window records by the candidate's codec, byte-exact; the old Ember best read as none. The Gablefall best's ghost
  rides in the next race.
- **The console:** nothing from either build.
- **Seen on the old save's first title, at 907x510:** the mountain chips stand over the logo's "SLED"
  (`shots/r12/qa/oldsave/r12-title.png`, `r12-title-mtn.png`). This save's Garage button carries a "New" badge and
  "595 gifts", Settings wraps to a row of its own, and the whole column climbs into the logo. The candidate's own mid-50
  save at the same size, with no badge, fits (`matrix/chrome-907/chrome-907-mid-title.png`). The audit does not see
  it (the logo is not text). This is the first screen a returning player meets on CrazyGames' usual size. **Round 11
  does the same** with the same save (`shots/r12/qa/recheck/r11-A-oldsave-title-907.png`; the logo's box 39 px into
  the chips' on both, `recheck/recheck.json`), so it is not round 12's.

## 4. The sound before a gesture and the stickers' worker

On 8c04eb90's release build, 17 December 17:04 to 17:10, on mains, one browser at a time through the slot. Round 11's
probes unchanged (`scripts/playtest/r11-qa-audio.cjs`, `r11-qa-audioctl.cjs`, `r11-qa-stickers.cjs`). Real Chrome
159.0.8154.59 and Edge 159.0.4402.55, each origin warmed first, nothing touching the page before the press (a real
mouse click on Ride found through the DOM).

### The sound (`shots/r12/qa/audio/`, `shots/r12/qa/audioctl/`)

- **No autoplay warning in either browser.** Before the press the log holds only the platform's four debug lines
  (loadingStart, init, reportGameCompletedPercentage 0, loadingStop); after it, gameplayStart. As round 11.
- **The context is made under the veil, suspended, and quickly.** Chrome made it 2.3 s into the load, Edge 2.1 s, both
  suspended until the press. The constructor took 41.7 ms (Chrome) and 41.8 ms (Edge) on the page's thread. Round 11's
  one watch item was 1,224 ms and 738 ms on a failing device; on a healthy one it is 42 ms, so that was the machine.
- **After the press the game's context runs** in both: its clock at 2.52 s (Chrome) and 2.48 s (Edge) three seconds
  after the press, 4.53 and 4.49 at five. Round 11 read 2.51 and 2.55, 4.52 and 4.57. A bare page on the same browsers
  has its tone through at -29 dB and its clock 0.31 and 0.36 s behind its click, so the device works.
- **The first sound comes 587 ms after the press (Chrome) and 585 ms (Edge)**, read from the game's own output: silent
  (-200 dB) to 571 ms, then -34.8 dB at 587 ms and about -34 dB after. About 0.3 s of that is the device opening, as the
  bare page shows. Whether the press's sound is heard to land on the press still needs a person with ears.

### The stickers' worker (`shots/r12/qa/stickers/`)

Chrome 907x510. The release build served under `/ghost-sled/` by `r11-qa-static.cjs` on `localhost:4948`, framed by a
host page on another origin (`127.0.0.1:4948/host.html`), as CrazyGames frames it. Three fresh contexts, each a first
visit's run 1 ridden by keys and carried to the line: as built, with `Worker` deleted, with `OffscreenCanvas` deleted.

| | the worker's chunk | stickers written | each one |
| --- | --- | --- | --- |
| as built | `ghost-sled/assets/thumb.worker-g_jxXd26.js`; 14 frames handed to it, 14 back | 14 | WebP, 320x200, 9.3 to 13.0 KB |
| no `Worker` | none made; the page's encoder | 15 (the same and a backflip this ride did) | WebP, 320x200, 9.0 to 13.0 KB |
| no `OffscreenCanvas` | none made; the page's encoder | 14 | WebP, 320x200, 9.2 to 13.0 KB |

- **The chunk loads under the release's base path, in a frame on another origin,** and writes the album's stickers; the
  ghosts' and the samples' workers load beside it. Every request the game made returned 200.
- **The console:** in all three, only my host page's two lines ("Allow attribute will take precedence over
  'allowfullscreen'", and a 404 for its missing `/favicon.ico`). Round 11's one warning with `Worker` deleted
  ("[ghosts] worker unavailable") is gone.
- Same chunk name as round 11 (`thumb.worker-g_jxXd26.js`): the worker did not change.

## 5. The family test: the question, written before it was asked

Written 15 December, 20:30, before the critic was asked. The critic is a fresh subagent (opus, extra effort) that has
not seen the code or the notes. It is given only `shots/r12/qa/family/`: ART.md sections 1 and 10 (`art-1-and-10.md`,
from 9f215c37), the frames, and this question (`question.md`). It is not told what changed, which round it is, or what
I hope.

> This folder holds frames of one browser game, a downhill sled racer, as a player meets it, and the game's art
> direction for its type, colour and interface (`art-1-and-10.md`: its section 1, the look, and section 10, the UI).
>
> `frames/` has screenshots at two sizes: `907x510-keys` (played with a keyboard and mouse) and `800x450-touch` (played
> by touch on a phone-sized screen). In each size they are numbered in the order a player meets them: `a` a first visit
> and its first three runs, `b` the same player's sixth run (with Settings, How to Ride and the pause card), `c` a
> player about fifty runs in (a run, pause, photo, the results and their Details, the replay, the rooms, the garage, an
> ad offer). The frames were taken by a script, so a few catch a screen mid-change.
>
> Read every screen and the HUD as one family: type, colour roles, pills, panels, icons, and motion where a still
> shows it. Look hardest at the pieces a player meets first and the newer-looking ones: the place and the words beside
> it when riders pass, the combo's chip, the row of tags over the arches, the run's goal card, the lantern and its
> cells, and the results' first lines and their one big button.
>
> Answer:
>
> 1. A score out of 10 for how well the whole reads as one family, and two or three sentences on why.
> 2. What holds the family together (a short list).
> 3. Everything that does not belong, worst first. For each: the frame names where you see it, what is off, and what in
>    the rest of the family it should match. Say when you are unsure.
> 4. Anything that differs between the two sizes that should not.
>
> Judge only from the frames and the art direction. Do not open any other file.

The bar: round 11's 8 of 10 (round 11's qa, section 5). Marked by the score, with the worst three named.

**Asked on 8c04eb90,** 17 December at 15:49, the question's words unchanged. The frames are Chrome's 907x510 and
800x450 sessions of that afternoon (111 frames, copied by `scripts/r12/qa-family.mjs`; `?fps` and the reel's Gablefall
shots left out), and `art-1-and-10.md` was taken again from 8c04eb90's ART.md (q4's lines in section 10).

### The answer: 8 of 10, level with round 11's bar, not over it

The critic read all 111 frames (its answer in brief: `shots/r12/qa/family/critic.txt`). Its reasons: the rooms, sheets,
results, pause card, Photo and Details hold one kit (one ink panel, one italic type voice, three button ranks, the colour
roles true to ART.md 1); the loss is in the newer HUD pieces at the top centre and in wrapping at 800 px.

**Its worst three, each checked on the still by me:**

1. **The combo's clock bar standing alone.** When the chip gives way (to the gate's row, a pass line or a card) a bare
   off-white bar is left at the top centre, with no ink, figure or count, the one HUD piece neither on ink nor haloed. It
   reads as a stray loading bar, and over "You passed Old Wren" as part of that line. Stills:
   `matrix/chrome-907/chrome-907-mid-run1-held.png` (the bar over the row), `matrix/chrome-800/chrome-800-first-run1-*`.
   This is q3's held chip as ART.md 10 has it (the clock only, `is-held`), so it is a look the main lane and the owner
   chose; the critic's mend is an ink track under the bar, or the bar gone while the top is taken. The owner's F5 items 5
   and 6 are on the same chip.
2. **The row of arch tags runs off the left edge at 907x510** and is whole at 800x450. On Frostfang's first gate the
   left arch's tag is off the screen whole and the middle one loses its disc and its first word: two of three charms
   cannot be read before the gate. Stills: `matrix/chrome-907/chrome-907-first-run2-row.png`,
   `chrome-907-six-run6-hud.png`. Also the right tags cross the rider. **I count this a fault, not a look:** ART.md 10 says
   every tag keeps its words. The first sitting's still of 15 December (9f215c37, `void-15dec-matrix`) shows the same, so
   it is not q4's. Section 1 says on which sessions it comes.
3. **The callout in two styles, and faint on bright sky.** The rider's name is set upright inside an italic line
   ("Sparky Greta" upright, "passed you" italic); ART.md 10 asks one size and one style. "Old Wren passed you"
   (`chrome-907-mid-run1-race.png`) and "Air +214" (`chrome-800-first-run1-10s.png`) almost vanish on the pale sky and
   snow: the halo does not hold. Both stills show it; whether the first is caught mid-fade the still cannot say.

**The rest, in its order (each its own note, none checked as closely):** the verdict in two homes (inside the fact chip,
or a dim line under the headline); The Twelve's names in their accent on two screens and mint on two (Details' list, the
in-world tags); the Long Streamer scarf as the largest vermillion shape on screen; How to Ride's mouse glyphs beside the
HUD's "E Boost" key cap (most likely the script's clicks turning the input to the mouse while the cap stays on keys);
the "E Boost" cap filled marigold, the only filled key cap; the first lesson centred and the rest bottom right; the
combo's lantern cell reading as a padlock; a third corner radius on chips and tiles; icon-only buttons in the reel; the
mock's ad stand-in (a dev mock, not shipped); single words alone on a line (the results' "Gablefall at day's / end",
"The / Twelve" at 800, the pause card's missions at 800); gold arcs at the sled (a trail) muddying marigold; and three
words ("one lit part" for a cell, "Air +214", "13-day streak").

**Between the sizes:** the tag row clipped at 907 and whole at 800; at 800 the results' headline drops "on Pinecrest" to
a line of its own, and on Ember's results 2 (`chrome-800-mid-results2.png`) the verdict runs over the rider's hat; the
fact chip takes two or three lines at 800.

**Not seen:** the run's goal card ("Beat your best" over the time) is in no frame, so it was not judged.

## 6. The guidelines sweep (web-design-guidelines, over every screen file round 12 changed)

`git diff --stat 6cf26432 round-12 -- src/ui` names 40 files (3,904 lines in, 304 out; the list and the whole diff are
in `shots/r12/qa/sweep/`). The skill's rules (Vercel's Web Interface Guidelines, `command.md`) were fetched fresh by
two fresh agents (opus, extra effort), 15 December at about 20:10, and read against every changed hunk: one took the
run's words and the HUD (21 files: `hud.ts`, `fx.ts`, `notices.ts`, `beatsui.ts`, the hints, How to Ride, the style
sheets and their decks), the other the screens and `?fps`'s card (19 files: `fpscard.ts` and `.css`, the results, the
sequence, the title, settings, the menus and their decks). Their reports are `sweep/agent-a-hud.txt` and
`sweep/agent-b-screens.txt`. I read each fault below in the code at 9f215c37 before listing it, and again at 8c04eb90:
each still stands there (the line numbers below are 8c04eb90's; `fpscard.ts`, `story.css` and the decks are unchanged since).

**Three faults, all small, none a sighted player meets in an ordinary run.** No game code is changed here.

1. **`?fps`'s card covers the results' moment on a mirrored run** on a frame held sideways and taller than 510 px
   (`fpscard.ts` 279, `cardPlace`, with `story.css` 425 to 429). A mirrored run moves the moment (the place, the word,
   the time and the verdict) to the top right, `right: var(--sr)`, and the card's corner is `top: var(--st); right:
   var(--sr)`. `cardPlace` tests the corner only against Ride, which a mirrored run puts on the left, so it returns the
   corner untested against the moment. At 510 px or less (`SHORT_FRAME`) the card goes beside the moment, so 907x510 and
   800x450 are clear; 1080x607 and 1920x1080 are not. A tester's tool behind an address, so last on the list. The
   smallest mend: before the `shares` test, go `beside` when the moment's box meets the corner. The still is in
   section 1 where the session met a mirror.
2. **A screen reader hears a first-time card twice** when the Voice drops it before it is shown (`notices.ts` 804 to
   807, `lose`, and 1007, the drop hook). The drop says it through the polite `srEl` (`heard`) and un-marks it
   (`onUnshown`, `app.ts` 638 `teach.unmet`), so it is asked for again; when it goes up later, the polite `.gs-stage`
   says it again. Mend: no `heard()` for a first-time card that was never on stage.
3. **A screen reader hears the queue's dropped cards at the finish and at a crash** (`notices.ts` 625 `finish` and 678
   on, `yieldToCrash`: every queued card is lost with `drop = true`, so `heard()` says it). The finish's own comment says
   "Nothing else is news now", and `clear()` (651) passes `false` for that reason. `heard()` overwrites its line, so only
   the last is heard. Mend: log the drop to the Voice without `heard()` at these three places.

Nits (each read in the code; for the main lane's word pass, none urgent):

- "Make a ghost faster than your best your rival" (`deck/details.ts` 57, and `deck/results.ts` 245's "make a ghost
  faster than your best your rival here"): two possessive phrases back to back, hard to parse once. "Pick a ghost faster
  than your best as your rival" reads at once.
- "Trick chain worth {n}" (`deck/missions.ts` 52): a bare figure and no order, beside "Ride a wall" and "Land a
  backflip".
- "You lost {gap} to {name} in Stage {stage} alone." (`deck/details.ts` 26) has plain spaces where `lostIn` (30) keeps
  "alone." with its word by a non-breaking space.
- `?fps`'s card: "Select and copy" on a button (`deck/fps.ts` 50) where every button is Title Case; the label swap
  (Copy, Copied, Select and copy) resizes the button and moves Close; "12,345 frames over 1234 s" groups one figure and
  not the other (`fpscard.ts` 453 to 457, `String()` and `toFixed`); "{w} × {h}" with plain spaces in a cell that wraps
  anywhere; a browser without GPU timing (Safari, Firefox) draws three blank GPU cells, the reason in a paragraph after
  the table; the scrolling body holds nothing focusable.
- The goal card is said twice to a screen reader (`beatsui.ts` 396 and 408: `hud.say` and the polite stage).
- "under a tenth" is found by `/^less/` against the English deck text (`beatsui.ts` 786).
- The callout's part line (`fx.ts` 555, `.gs-call-sub`) inherits `nowrap` and is not fitted as the main line is, so a
  long friend's name in "X passed you" is not fitted to a phone; one sub at most only because a place steps 2 s apart.
- `hud.ts` 2505 to 2509 still toggles `is-gain` on the place, whose CSS round 12 removed: dead.
- Charm names in How to Ride have no `translate="no"` (`howto.ts` 78), where other names do; "Your best" on the close
  line is marked untranslatable (`notices.ts` 1079); a mirrored or other-hour reason on the title is marked whole
  (`title.ts` 438, 691), not its name alone.
- The pill's seconds and the close line's gap by `toFixed` (`hud.ts` 509, 516; `standing.ts`), not `fmt.ts`'s Intl
  one-decimal; the same in English.
- `results.ts` 178 to 182: the say's 60 ms timer is not kept with the screen's others.

Checked and clean, by both agents (their lists in full in the reports): every new motion is transform and opacity and
off under reduced motion; no `transition: all`; no outline removed; the card never takes focus on arrival and gives it
back on Close, Escape and Backspace; new spoken lines go through `Hud.say` (polite, batched) or the stage; decorative
glyphs are hidden with a spoken twin; type at 12 px or more on every new piece (`max(12px, ...)`); touch at 44 px;
tabular figures on the new figures; Intl on player-facing numbers; non-breaking spaces between every new figure and
its word; curly quotes and no "..."; Title Case on the new buttons, sentence case on the lines; HUD lines of four words
or fewer; no layout read in the per-frame path, and the new reads before the one write.

### The second pass: every screen file changed since 9f215c37

`git diff --stat 9f215c37 HEAD -- src/ui src/render/archtags.ts` at 8c04eb90 names 11 files, 274 lines in and 41 out
(q4's and the main lane's fix): `archtags.ts`, `beatsui.ts`, `deck/hud.ts`, `fx.ts`, `hud.ts`, `kit9.ts`,
`momentcopy.ts`, `notices.ts`, `results.ts`, `rooms.ts`, `title.ts` (`shots/r12/qa/sweep2/`: `stat.txt`, `ui.diff`). A
fresh agent (opus, read only, 17 December at about 15:20) fetched the guidelines again (WebFetch gave a summary, so it
took the same `command.md` whole by curl into its scratchpad) and read every hunk against the whole files. Its report in
brief: `sweep2/agent-q4.txt`. I read each finding below in the code before listing it.

**No fault a sighted player meets.** One focus point for screen readers on touch, and three nits:

1. **On touch, a screen reader that closes Details or a room is put on the screen's default, not back on the button it
   pressed** (`results.ts` 296 `detGive = sheetGivesBack(from)`, `title.ts` 571, `kit9.ts` 96). A tap, TalkBack's or
   VoiceOver's double tap included, arrives as a pointer's press, so `sheetGivesBack` is false: Details' close focuses the
   story (`results.ts` 340 `focusDefault`), and a reader swipes back through it to reach the foot; a room's close focuses
   Ride, not the door. q4 chose this for desk readers (the critic's M2: a reader lands inside the screen, not on the page)
   and to keep Space the game's; on touch there is no Space to keep. The agent's mend: give back to the opener when the
   input mode is touch. Not seen with a real reader (none here); the stills cannot show focus.
2. Nit: `kit9.ts` 134 to 138, the new blur after `onClose` never finds focus inside the sheet (both callers remove it
   first), and nothing catches focus left on the page when `onClose` places none.
3. Nit: a single pass said as "The crash slowed you" (`hud.ts` 1723) has no `shown` hook, so that rider is not owed a
   pass back, where the same step said by name is (`hud.ts` 1761, `shown: step ? () => this.book.shown(name)`). Your
   pass back of them then waits as any pass does. A reader did hear the name.
4. Nit: `fx.ts` 358 and 1086 both write the paid line's ordinary wait as `NEWS_MS + 1000`; the retire at 358 must equal
   the wait at 1086, so one constant.

Clean, by its reading: focus by keys and the pad (a key press keeps focus, `detail` 0, and goes back to its button);
`detQuiet` keeps the results' own redraws from moving focus; Escape and Backspace close through `closeTopSheet`, so the
default still comes; no focus style removed; the crash line through the HUD's polite region, batched with who or how
many; "The crash slowed you" four words, sentence case; the paid chip's figure through `fmt`; nothing new moves;
`rowSpeed`, `fitRow` and `PaidHold.frame` read no layout and make nothing per frame. The stair at 390 and 320 it could
not judge from code: section 1 has the stills.

## 7. Safari

**Playwright's WebKit is not installed on this machine.** `C:/Users/roger/AppData/Local/ms-playwright/` holds
`chromium-1194`, `chromium_headless_shell-1194`, two `ffmpeg` builds and `winldd-1007`, and no `webkit-*`
(15 December, 20:09, and again on 17 December at 15:59; `PLAYWRIGHT_BROWSERS_PATH` is not set). The brief's section 8 item 11 says WebKit is downloaded for
a check at milestone 6, and my brief says the owner's word is asked here first. I downloaded nothing. So nothing here
ran in Safari's engine. What a WebKit pass would look at first, from this round: `?fps`'s card without GPU timing (the
blank GPU row, section 6), the sound's start under the boot veil, the stickers' fallback encoder (section 4), How to
Ride's scroll, and the touch controls.

## What is still short

- **"The crash slowed you" was never met.** Nine sessions and the recheck rode no crash that cost places in the 6 s
  after it. The line is read in the code (section 6, nit 3), not seen.
- **Today's Daily on run 2 was not offered,** by the rule (section 1, item 10), so its button was not seen on run 2.
- **Safari:** nothing ran in WebKit (section 7).
- **The press's sound** was read from the game's output (587 ms after the press), not heard (section 4).
- **The tag row at 907** is not compared with round 11 at the same moment. The old save's title and Settings' focus
  are, and are the same on both rounds.
- **The matrix's mid runs are carried by the script** at a fixed speed, so their words, pays and rows are not a
  player's. The recheck rode one run by keys with no carry; a longer ridden pass would say more about the paid line and
  the crash line.
- **The stair** was read at 390x844 and 320x568 on Lanternfall's first gate only, carried at 30 m/s.

## For the main lane

### Pass or fail by section (all on 8c04eb90)

| section | verdict |
| --- | --- |
| 1. The matrix | Passes CrazyGames' checks (console, Backspace, the hidden page, the SDK) in nine sessions. Of q4's items: Details' focus passes both ways; the paid chip never beside its line passes; the stair passes; the row from 3.3 s holds on the ground and falls short in 6 of 55 rows; "The crash slowed you" not met. Faults 1, 2, 4, 6 and 7 below. |
| 2. The console and the SDK | Pass: nothing in the console, the SDK's calls paired and in order, the ads and happytime as round 11. |
| 3. Saves and records | Pass: every record without bit 30 byte-exact and riding as on round 11 (405 pool riders, 42 fixtures, 5 old bests); p1's 406 pool riders bit 30 and riding as their pools say; a round 11 save read whole, its bests marked until beaten, new bests written with bit 30. |
| 4. Sound and stickers | Pass: no autoplay warning, the context made under the veil in 42 ms, running after the press; the stickers' worker loads in a framed page, and both fallbacks write the same. |
| 5. The family test | 8 of 10 on the candidate: level with round 11's bar, not over it. |
| 6. The guidelines sweep | No fault a sighted player meets in the second pass; the first pass's three small faults still stand at 8c04eb90. |
| 7. Safari | Not run: WebKit is not installed and I downloaded nothing. |

### The faults, ranked

1. **The arch tag row runs off the left edge at 907x510**, CrazyGames' usual size, in Chrome and Edge: when run 2 of a
   first visit opens with a jump, a tag is cut at the edge. Older than q4 (the void sitting has it). The family
   critic's second worst. Stills: `shots/r12/qa/matrix/chrome-907/chrome-907-first-run2-row.png`,
   `shots/r12/qa/matrix/edge-907/edge-907-first-run2-row.png`. By my reading `fitRow` keeps a sideways screen's row
   inside the edges only on two lines (`src/render/archtags.ts` 489).
2. **The gate's row is held back by a race pill and stands 2.0 to 2.1 s before the gate,** not q4's 3.3 s: Gablefall's
   first gate on a first visit's run 3, both runs where "Ravi_on_Fire 10 m ahead" had just come (Chrome 907, Edge 1920).
   No still at the rise; the word logs are in `matrix/chrome-907/chrome-907.json` and `matrix/edge-1920/edge-1920.json`
   (`words`, `first-run3`), and the HUD after it is `matrix/chrome-907/chrome-907-first-run3-hud.png`.
3. **The family test's two looks** (the owner's to call): the combo's clock bar standing alone at the top centre
   (`matrix/chrome-907/chrome-907-mid-run1-held.png`; q3's held chip, the owner's F5 items 5 and 6), and the callout in
   two styles and faint on bright sky (`matrix/chrome-907/chrome-907-mid-run1-race.png`,
   `matrix/chrome-800/chrome-800-first-run1-10s.png`). Section 5.
4. **A row that rises with the rider in the air stands 2.75 to 2.83 s** (four runs, Chrome 907 by keys, the rider at
   18.5 m/s at the rise and 30 at the gate). No still at the rise; `matrix/chrome-907/chrome-907.json`, `rows`.
5. **An old save's first title at 907x510 puts the mountain chips over the logo's "SLED"** when the Garage carries its
   "New" badge and Settings wraps. Round 11 does the same with the same save, so not round 12's; but it is the first
   screen a returning player meets. Stills: `shots/r12/qa/oldsave/r12-title.png`,
   `shots/r12/qa/recheck/r11-A-oldsave-title-907.png`.
6. **`?fps`'s card covers the results' moment** at 1920 and 1080 mirrored (the sweep's B1), and at 844x390 the plain way
   round as well, where the short frame's "beside" still lands on the moment. Stills:
   `matrix/chrome-1920/chrome-1920-fps-mirror-card.png`, `matrix/chrome-land844/chrome-land844-fps-card.png`. Only
   `?fps` shows it.
7. **Backspace does not close the mirrored `?fps` card** (all nine): its keys are heard on the card only, and it takes
   no focus when it comes (`src/ui/fpscard.ts` 624). Still, the card as it came:
   `matrix/chrome-907/chrome-907-fps-mirror-card.png`.
8. **At 800x450 the results' verdict runs over the rider's hat** ("A new best time, 102.1 s quicker",
   `matrix/chrome-800/chrome-800-mid-results2.png`). The family critic's note; checked on the still.
9. **Settings opened by a click leaves focus on the page when Backspace closes it**, and a Tab after leaves it there.
   Round 11 the same. Low.
10. **The sweep's touch point and nits** (section 6): a screen reader on touch is put on the screen's default, not on
    the button it pressed; `kit9.ts` 134 to 138; the crash line's missing `shown` hook; `NEWS_MS + 1000` written twice.

Withdrawn after the recheck: the narrowest phone's cut names (my session's notch) and the paid line never seen (the
carried runs).

### What needs a person

- Safari on a real iPhone or iPad, or the owner's word to download Playwright's WebKit.
- Ears on the first press: is the sound heard on the press, about 0.6 s after it, or late?
- A real screen reader on a phone, for the sweep's touch point.
- The owner's eye on the family test's two looks (fault 3).
- A ridden crash that costs places, to see "The crash slowed you".
