# Round 11: the qa lane (CrazyGames' QA as they run it, the family test, round 10 against round 11, the last readings)

Written as I went. The sections carry the brief's item numbers, in the order the work was done. What the main lane must
decide (14) and what needs a person (15) are at the end.

## In short

| What | The bar | Round 11 | |
| --- | --- | --- | --- |
| The matrix: Chrome and Edge, five sizes, keys, mouse and touch (1, 2) | nothing fails | nothing failed in nine sessions | met |
| The console and the SDK's calls (2, 9) | clean, in order | clean, in order; `?debug` on all eight mountains clean | met |
| Round 10's saves and records (3) | open and replay | read whole; six records replay alike | met |
| 144 and 165 Hz (4) | the same finish; nothing seen at another speed | the same finish; two things seen | 2 to fix |
| D5, the family test (5) | a family | 8 of 10 | met |
| D5, the stills' blind pairs (6a) | round 10 in at most 1 of 3 | 5 of 16 | met, just |
| D5, the HUD's blind pairs (6b) | round 10 in at most 1 of 3 | 4 of 10 | missed by one |
| D5, the sheet on keys (7) | 9 of 10 | 9 and 9 | met |
| D5, the sheet on touch (7) | 9 of 10 | 8.5 and 8.5 | missed by half |
| D5, the new-player critic (7) | a mean of 8 | 7 and 6, a mean of 6.5 | missed |
| The guidelines sweep (8) | | 4 faults, all small, none fixed here (14) | |
| The results' first half second (10) | name it; fix if paint | a worker's start, not paint | round 12 |
| The sound before a gesture (11) | no warning; sound on the press | no warning; the press's sound not recorded | a person |
| The stickers' worker (12) | loads, writes; fallbacks clean | loads and writes; both fallbacks write the same | met, one warning |
| The Spirit Train's card (13) | clear4's by 2 of 3 reverts | clear4's by 3 of 3 | reverts |

The two Hz faults: the app counts its air time by frames, so at 144 and 165 Hz every hop rings and the landing lesson
spends itself on hops; and The Span's plume emits by frames, so Medium's powder pool fills over Serac Gate. Fixes for
both are in section 14. No game code changed here.

## The job

My brief is `notes/r11-briefs/qa.md`: milestone 5's D5 and the round's QA, on the whole round merged (3f3d3805, every
lane in, DECISIONS 433 to 443). The game passes CrazyGames' QA as they run it, round 11 reads as one family that beats
round 10, and every save and record from round 10 still plays. The sheet and the new-player critic here are the round's
last readings (DECISIONS 443): one reading each, no fixes between.

## Builds and method

- **Round 11** is my branch, `r11-qa`, cut at 09a2aa1b (3f3d3805 and the lanes' file). Release build `dist/r11-qa`
  (`npx vite build`, base `./`), served by `vite preview` on 4935. The worker chunks are in it
  (`assets/thumb.worker-g_jxXd26.js`, `assets/ghost.worker-DB1LxaXX.js`).
- **Round 10** is `main` (1e3068fd: round 10 and the round 11 brief), checked out detached in a worktree of my own
  (`.claude/worktrees/r11-qa-main`, its `node_modules` a junction to the main checkout's), built to `dist/r10-qa` and
  served on 4936. Removed at the end.
- **A dev server of my tree** on 4937, for one thing only: the sheet's pilot (`src/bot/bot.ts`) imported into the
  release page from another origin (section 7). **A plain static server** on 4938 (`r11-qa-static.cjs`) serves the
  release under `/ghost-sled/`, as gh-pages does, and a host page that frames it from another origin, as CrazyGames'
  iframe does (section 12).
- **The full suite at the start**, in the heavy slot with no browser open: `tsc` clean, 149 files and 2,530 tests
  passed (`shots/r11/qa/vitest-start.txt`), before any reading or pair below was taken.
- **Everything is on the release builds**, with no `?debug` unless a section says so, the mock platform standing for
  the SDK (`?platform=mock&mockAds=1&mockAdDelay=1500`).
- **The browsers** are the installed Chrome and Edge through Playwright's `chrome` and `msedge` channels, Playwright's
  own temporary profile, headless, one at a time, each inside the browser slot only while open. My configs
  (`.playwright/qa-<browser>-<size>.config.json`, round 10's) carry the lanes' GPU switches **without** the autoplay
  switch, so the sound waits for a real press as on CrazyGames. A fresh browser loads each origin once and waits 12 s
  before anything is timed.
- **The tools** (all new here, `scripts/playtest/`):
  - `r11-qa.js`, run per browser and size by `r11-qa.sh`: round 10's session with round 11's pieces. A first visit (the
    origin's storage cleared): the veil, the title, three runs (keys on a desk, the mouse on run 2, thumbs on touch),
    on runs 2 and 3 a ghost hunted for its gift (the sled held 2 to 25 m behind the nearest ghost and carried past it),
    each results screen, Home, each room's door and the garage. Then a save five runs in (`fixtures/novice-5.json`):
    Settings, How to Ride from Settings, run 6 carried into its first lamplit line along its lamps (the card, the
    chip, the line lit), pause, How to Ride from pause, the results. Then a mid-50 save (`fixtures/mid-50.json`, moved
    to today): the switch to a new mountain under its veil, a ride with pause, settings and photo, the results with
    Details and Watch Your Run, the Daily, Progress, the Almanac, The Twelve, settings, the garage and a shelf, then runs
    until 3 minutes pass so Run Again plays the midgame, and the Double Gifts offer, pressed, its wait and its answer.
    Backspace on every surface. Every screen shot and audited (type under 12 px, words cut or over words, controls out
    of sight, touch targets under 44 px), every console line kept with its step, the SDK's calls read from the mock's
    own lines, and what the sim counted of the new rules (gifts given, lines met and lit).
  - `r11-qa-digest.mjs`: the matrix, Backspace, the console, the SDK's calls and the new rules, as markdown.
  - Node probes through the slot (`r11-qa-run.sh` takes it, runs the probe, gives it back once its browser is closed;
    `r11-qa-launch.cjs` opens a lane config through the CLI's playwright-core): `r11-qa-audio.cjs` (section 11),
    `r11-qa-trace.cjs` and `r11-qa-traceread.cjs` (section 10), `r11-qa-stickers.cjs` (section 12),
    `r11-qa-oldsave.cjs` and `r11-qa-records.ts` (section 3), `r11-qa-hz.cjs` and `r11-qa-hinttrace.cjs` (section 4),
    `r11-qa-audioctl.cjs` (section 11).
  - `r11-qa-sheet.js` and `.sh`: clear5's capture on the release build (section 7). `r11-qa-strip.cjs`: frames tiled
    into a strip for a blind pair (section 6c).
- **Raw output:** `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/qa/` (`matrix/<browser>-<size>/`, `debug/`,
  `r10first/`, `family/`, `stills/`, `pairs/`, `train/`, `sheet/`, `first5/`, `audio/`, `audioctl/`, `trace/`,
  `stickers3/`, `oldsave/`, `hz/`, `hinttrace2/`, the keys of every blind pair in `keys/`).

## 8. The guidelines sweep (web-design-guidelines, over every screen file this round changed)

`git diff --name-only main round-11 -- src/ui` names 33 files (2,302 lines in, 232 out). The skill's rules (Vercel's
Web Interface Guidelines, fetched fresh) were read against every changed hunk of all 33 by a fresh agent; I checked each
of its faults in the code before listing it here. Four faults and eleven nits; the full report is
`shots/r11/qa/report-a6fde54dee75e9cb4.md`.

Faults (each checked in the code):

1. **How to Ride shows a mouse player the keys' words.** `howto.ts` has the ways `keys`, `pad` and `touch`, and
   `ui.ts setMode` toggles only `gs-touch-mode` and `gs-pad-mode`, so a player taught "Move to steer" by the mouse reads
   "Steer with A and D, or the arrows." with A and D caps. The deck's `howto.steer.mouse` ("Move the mouse to steer.")
   can never show. The file's own comment says "a mouse player reads the keys'", so it is a choice, but the deck line
   says it was meant to show. *Changes what a screen shows: for the main lane* (section 14). The fix is small: a
   `gs-mouse-mode` class and a `mouse` way with the pad's show and hide rules.
2. **"Lamplit line" is the one row name in How to Ride not in Title Case** (`deck/mech.ts` `sheet.line.name`), beside
   "Perfect Landing" and "A Ghost’s Wake"; the howto deck's own header says row names are. `'Lamplit Line'` for the
   sheet's key only (the card stays sentence case, as every card is). *A word on a screen: for the main lane.*
3. **A forced layout on every empty-lantern wipeout** (`hud.ts lanternSpent`, `void el.offsetWidth` to restart the
   cells' flicker), inside the frame, after the HUD's writes, on a frame that already carries the crash. Small: replay
   the flicker with `play()` on each cell, or re-add the class in the next frame. Rare (one per such wipeout).
4. **`--band-room` written on the UI's root inside the measure pass** (`hud.ts roomForBand`), after which
   `UI.measureOcc` reads rects and computed styles: one forced style and layout pass, and a style invalidation of the
   whole UI subtree (an inherited custom property on the root), each time the value changes. It returns early when the
   value is unchanged, so it costs only on a change (the score line showing or going, the place's width, the lantern
   arriving, a resize). Set it on `.gs-notices` (its only reader is `.gs-card` inside it), after `measureOcc`'s last
   read. For round 12 with the smooth work; not a fault a player sees.

Nits: "Lamp {n} of {of}" is the one step chip not figure-first (`deck/mech.ts`; every other count was turned
figure-first this round: "3 of 7 gates", "0 of 6 roofs"); "All five, lantern lit" and "all five lamps" where counts are
numerals elsewhere ("All 7 gates"); three names for one cell ("It spends one lit part" in How to Ride, "Each cell saves
you" on the lantern's card, "Costs one save" on the boost's tip; the howto deck's note that "cell" is never said is out
of date since DECISIONS 441); "Your rivals are being made." is passive where the button says "Making your rivals…";
Ride's accessible name changes when the rivals are ready with no live region (unsure it matters); "level {n}" and
"Stage {n}" can break between word and figure (low risk at these lengths); the finish bonus is said only in the
callout, which is hidden from readers (`beatsui.ts`); the charm save's flash animates `filter` (copied from the ward's
flash); `.gs10-chip` in `hint.css` is dead; the live chip line `.gs-mq-l` has no tabular figures, so "3 of 7 gates"
shifts as its figure changes; How to Ride's row names are spans, not headings.

Checked and clean: no "..." and no straight quotes in any added deck value; figures and their words joined by
non-breaking spaces on every new count; numbers grouped through `Intl`; Title Case on the new button and sheet; the How
to Ride sheet is a labelled modal dialog with an h2, traps focus, makes the page behind inert, returns focus to its
opener, closes on Escape, Backspace, the pad's B and the pause closing, and keeps its scroll to itself; the motes, the
lantern's ring, the combo's cell and the new glyphs are hidden from readers; every new save, light, race and line is
said through `hud.say` or the hint's own line; every new motion animates transform and opacity only, behind reduced
motion; nothing added uses `transition: all` or removes an outline.

## 5. D5, the family test

A fresh critic (opus, extra effort) was given ART.md 1 and 10 and 79 frames: every screen and the HUD from my Chrome
sessions at 907x510 (keys and mouse) and 800x450 (touch), named by screen in the order a player meets them (a first
visit and its three runs, the sixth run with Settings, How to Ride, the lamplit line and pause, then a player 50 runs
in), and asked to read them as one family (type, colour roles, pills, panels, icons, motion where a still shows it),
the new pieces above all, and name what does not belong. Frames and the question in `shots/r11/qa/family/`.

**Its score: 8 of 10** (round 10's critic gave round 10 the same). "The game reads clearly as one family. The ink
panels, full pills, italic 900 type and the three role colours (vermillion for you, mint for ghosts, marigold for the
lantern and gifts) are used the same way on the title, the HUD, every sheet, the results, Photo and the garage. The
newer pieces mostly fit: the lantern pill and its cells, the combo's small cell, the middle card's marigold disc, the
arch tags and How to Ride." What holds it: the ink surfaces with a hairline, two shapes (full pills, 18 px cards), one
type voice, the colour roles kept strictly, three button ranks, one keycap pill, mono line icons with small filled role
glyphs, every sheet built alike, one pressed state, and the lantern's cells the same in the HUD, the combo's cell, How
to Ride and the touch button.

What it named, worst first, with what I found when I looked:

1. **One-letter keys drawn as round caps** in How to Ride (A, D, E), where ART.md 10 says "one letter ("P") is a key
   as "Space" is, never a round cap", and the HUD's "E Boost" is a pill. *Mine:* true in How to Ride: the sheet's caps
   take the base `.gs-kbd` (2 em wide, 1.8 em tall), while the HUD's, the lessons' and the buttons' caps each set a
   wider minimum. The run 1 steer lesson's A and D, which it also named, are pills (2.9 em by 1.95 em); not a fault
   there. Section 14 has the CSS; the drift row's "Space D" in its 5.2 em glyph column is the catch.
2. **The top centre gets tall and says things twice:** the race card, the combo, a callout, a speech chip and a tip
   at once on touch run 1; "Lamplit line" on the card and again in the callout ("Lamplit line +600") at the lit beat;
   charm take lines of five to seven words ("Guardian Wisp charm: a save each stage"), the widest line on the HUD.
   *Mine:* as shown. The callout's four-word bar is ART.md's; the charm line and the line's points line are over it.
   For the main lane and round 12 (words beyond a fault are not mine).
3. **The lamplit line's card and chip break the card rules:** its second line is marigold before anything is won
   ("Clean, no boost", "Lamp 2 of 5", and the Roof Run's "0 of 6 roofs"), where marigold is meant to say won and every
   other card's second line is off-white; the large set-piece card is the same size as the first-time card and the
   race card; "Lamp 2 of 5" is noun first beside "0 of 6 roofs". *Mine:* the colour is the set pieces' chip colour as
   built (both pieces share it); the figure-first point is the guidelines sweep's nit too. For the main lane.
4. **"Catch Ivo Crag" is a one-off pill** at the top centre (a Daily's rival, 50 runs in): italic 900 larger than the
   race pill's name, no ghost glyph, no gap chip. *Mine:* unsure which piece it is meant to be; for the main lane.
5. **The place figure turns mint on a change**, even on reaching 1st, where mint is the ghosts' colour and a win is
   gold-white. Round 10's critic named the same (its 9). The change's own flash; for the main lane.
6. **Lessons on keys have two homes** (the steer lesson at the foot, crouch and the tips at the bottom right). The hint
   lane's placement beside the rider (ART.md 10); not a fault.
7. **Watch Your Run's round icon-only buttons** beside worded Share and Skip. Round 10's 5, still open.
8. **Card glyphs and thumbnails take a third radius** (the reward card's glyph tile, the mountain thumbnails, the
   graveyard tag a small-radius rectangle).
9. **The "AD" tag reads as a keycap.** Round 10's 1, still open.
10. **Arch tags are ink with words, rider tags mint-filled**; the row of arch tags runs off the left edge at 907x510
    (one tag cut, in the frame of a gate seen from its side).
11. **Two of The Twelve's discs land near role colours** (Suki Ember's flame on orange, Ivo Crag on gold). Unsure.
12. Small: "E Boost" filled marigold when ready (deck3's choice, round 10); PAUSED's underline off-white; the results'
    fact chip wider than its wrapped words; "Gablefall at day’s / end" with one word on its own line; "Pick the
    Daily" with a play glyph. Words: "Town Lamps" where ART.md says Town Lanterns; "one lit part" against cells and
    saves (the guidelines sweep's nit); "2 days in a row" and "13-day streak" for one flame.

Between the sizes it named: the speech chip's words smaller on touch ("You missed some lights." about 9 px at 800x450,
"Slow and steady." about 13 px at 907x510; the chip is drawn in the canvas at 12.5 px, so the audit cannot read it, and
the touch frame may have caught it growing in; worth a look on a phone); the lantern's word beside its cells on keys
and under the button on touch (the touch button's own layout); the lamplit line's tip ("Ride all five lamps") on touch
and not on keys (not shown to be the form: the keys sessions met the line on another moment, 907x510 with a wipeout
my probe's carry threw and 1920x1080 with "Survived Frost Mercy" as the card went up, and a tip waits for a quiet
one); How to Ride's rows in a different order from Settings and from pause
(a row added as run 6 taught the charm in between: the sheet lists what the save has been taught).

## 1. QA as CrazyGames runs it: the matrix

Nine sessions, 49 screens each (three of them the gift's and run 6's line, which some sessions met and some did not),
every one shot and audited by the script; `shots/r11/qa/matrix.md` is the digest in full. I looked at about 40 of
the frames myself (every one the audit flagged, the gift's and the line's in every session, How to Ride at each size,
and a spread across both browsers); the family critic read 79 more from the 907x510 and 800x450 Chrome sessions
(section 5). Each session is a first visit and its three runs, Home, each room and the garage; a sixth run with
Settings, How to Ride from Settings and from pause and its first lamplit line; then a mid-50 save's switch, a run with
the page hidden, pause, settings and photo, the results with Details and Watch Your Run, the rooms, a book, The Twelve,
settings, the garage and a shelf, the midgame and the Double Gifts offer, pressed and answered.

| browser, size, input | what failed |
|---|---|
| Chrome 907x510, keys and mouse | nothing |
| Chrome 1920x1080, keys and mouse | nothing |
| Chrome 800x450, touch | nothing |
| Chrome 1080x607, touch | nothing |
| Edge 907x510, keys and mouse | nothing |
| Edge 1920x1080, keys and mouse | nothing |
| Edge 800x450, touch | nothing |
| Edge 1080x607, touch | nothing |
| Chrome 844x390 at DPR 2, touch, an iPhone's insets (47 px each side, 21 px at the foot) | nothing |

Everything held at every size in both browsers:

- **No type under 12 px, no touch target under 44 px, no control out of sight, the primary in sight** on every screen
  that has one, in all nine sessions.
- **What the audit flagged, and what I found when I looked:** "words over words" on run 1's crouch lesson on every
  touch session ("Crouching is faster" over "Release to jump": the jump's line is in the DOM at no opacity under the
  crouch's, nothing overlaps on screen), on the travel veil and the sixth run's title (the place's name in italic 900
  has a line box that reaches into its line's, as in round 10); "cut" on run 2's weather word on touch ("Clear Skies",
  "Lantern Night", "Powder Day": the word is caught in its letter-spacing entrance, whole on screen). Nothing is cut or
  overlaps on screen in any of them.
- **The new pieces at every size:** the lantern and its cells, the combo's cell, the first-time cards, the arches'
  tags, the lamplit line's card ("Lamplit line / Clean, no boost"), its chip ("Lamp 2 of 5") and its lit beat ("All
  five, lantern lit", "Lamplit line +600"), and How to Ride from Settings and from pause, all in sight and whole. On the
  iPhone's insets the HUD, the lantern button and the sheet keep clear of the notch's 47 px.
- **The new rules, as the sim counted them:** a gift taken in 8 of 9 sessions (1 to 4 on the first visit's runs 2 and
  3; Chrome 907x510's hunt passed its ghosts too fast for one); run 6's first lamplit line met and lit in all nine
  (Frostfang, the edge line at 915 m, all five lamps). The gift's own line ("Light from …") was never said in these
  first visits, by design: it waits until the gift's tip ("Pass close for light") has shown (clear5, `beatsui.ts`), and
  a hunt on runs 2 and 3 meets the gift before its tip; the light still fills the lantern.
- **Backspace closed every surface it should**, in both browsers at every size: Daily and Cup, Progress, settings, the
  garage (from the title and from a first visit's Home), How to Ride (back to Settings, and back to the pause card),
  settings over the pause card, photo mode, Watch Your Run, Details, the Almanac and The Twelve. It does nothing on the
  title and the results, and leaves the pause card up, as DECISIONS 429 kept it (P, Start and Resume close it).
- **The SDK, in order, the same in every session** (section 2).
- **The page hidden in a run** (`document.hidden`, `visibilitychange`, then a blur): the run paused and the SDK heard
  nothing, in all nine, and the resume sent nothing either, so starts and stops stay paired.
- **The click:** the title ready 1.9 to 2.9 s after a first visit's load on a warm HTTP cache (each browser loaded the
  origin once first), Ride to the run in 31 to 265 ms by the probe's clock (its round trips in it), a switch's veil 1.3
  to 1.6 s.

## 2. The console and the SDK

**No console line in any session**: no error, warning, page error or failed request, and no log, info or debug line,
in all nine sessions and the `?debug` one. These sessions read the page before the first press (Playwright's
`evaluate` is a gesture), so they cannot see what a first visit prints before its press; section 11 is that test.

**The SDK's calls, the same order in every session:** `loadingStart` before `init`, `reportGameCompletedPercentage 0`,
and `loadingStop` once the title can be ridden; `gameplayStart` on each run's start and on a resume from the pause card,
`gameplayStop` on the results, on pause and before each ad, never two starts or two stops in a row; `happytime` when a
mountain opened (run 1 of a first visit opened Frostfang; run 6 opened the next); `reportGameCompletedPercentage` 0, 1,
2, 3, then 31 to 33 on the mid-50 save, forward only, whole numbers; `requestAd midgame` on Run Again once three runs
and 3 minutes had passed, `adStarted` and `adFinished`, the next run's `gameplayStart` after it; `requestAd rewarded` on
Double Gifts, paid on `adFinished` ("Gifts Doubled" in the answer's frame in all nine).

## 3. Round 10's saves and records on round 11

**Every round 10 save and record I could make still plays on round 11.** `r11-qa-oldsave.cjs`, one browser, Chrome
907x510:

- **A save made by round 10's own build.** The mid-50 fixture loaded into round 10 (4936), a run on Ember and the
  Daily ridden there so round 10 wrote its own records, bests and contracts; then that origin's whole save copied into
  round 11's (4935) before its first load. Round 11 read it whole: the name, gifts, sleds, Level 26, The Twelve at 11 of
  12, every best with its record, the settings (master 0.6, music 0.35, effects 0.8, Medium). It wrote it back with one
  difference: the day's contracts object with its keys in another order (the same values). Run 1 on Ember and the Daily
  ridden on round 11 from that save finished; a mountain round 10 never rode (Gablefall) took its first best. The
  charm gate, the lantern and the HUD came up on the old save as on a new one (`oldsave/r11-run1-field.png`), and
  Progress read it (`oldsave/r11-progress.png`). No console line.
- **The records, replayed by each tree's own sim** (`r11-qa-records.ts`, node, `src/sim/replay.ts` of each tree):
  round 10's four mountain bests (Pinecrest, Frostfang, Ember, Sakura, simVersion 10) and its Daily best ride the same on
  both trees, to the tick, the finish, the score and the sim's hash. (Ember's and the Daily's were carried to the line
  by the probe's pin, so they replay unfinished, the same on both.) With Ember's fixture best checked earlier
  (`fixture-records-r10.json`), six distinct round 10 records, six alike.
- **A round 11 record on round 10:** "unsupported run record version", as it should be (its head reads `R1ME` where
  round 10's read `R1MD`). Nothing reads a newer record on an older build, so this is only a note.

## 7. The last readings: the sheet and the new-player critic

**Method, clear5's.** `r11-qa-sheet.js` is clear5's capture driven on the release build (4935, High, 907x510): a first
visit, runs 1 to 6 ridden by clear5's pilot (`src/bot/bot.ts`, imported from my tree's dev server on 4937), keys and
then touch, a frame every 0.3 to 0.6 s with the HUD's words logged beside it. Run 2 holds the chaos seed 863172 (the
Spirit Train, event 4) on both forms. Each capture made into a board of 192 frames and `words.md`
(`r11-clear5-board.mjs <capture> <frames> <out> 28 8`, `shots/r11/qa/sheet/keys/` and `sheet/touch/`), with clear5's
`sheet-brief.md` and `sheet-questions.md` unchanged. Two fresh readers a form (opus, xhigh), given that folder only;
each reader's answers (`sheet/answers/`) marked by two fresh markers, given only the marker brief, sections 2 and 3 of
`sheet-answers-and-marking.md` (clear5's) and the answers. One reading each, nothing changed between. Both captures
clean: no console error or warning in either.

What the captures met. Keys: Pinecrest, Pinecrest (the train ridden, 7.6 s), Frostfang, Gablefall, Pinecrest, and run 6
on Pinecrest with three lamplit lines, all lit (30.0, 69.3, 87.3 s). Touch: Pinecrest, Pinecrest (the train ridden,
3.9 s), then Frostfang, Gablefall, Ember and The Old Run as the results' big button offered them, and run 6 met one
lamplit line in The Labyrinth and missed a lamp ("Missed a lamp", 71.2 s). No gift line ("Light from ...") on either
form: its tip never came first (section 1).

| Form | Reader | Marker 1 | Marker 2 | Stands |
| --- | --- | --- | --- | --- |
| Keys | 1 | 9 | 9 | 9 |
| Keys | 2 | 9 | 9 | 9 |
| Touch | 1 | 9 | 8.5 | 8.5 (half a point apart on Q9; the lower taken, as clear5 took it) |
| Touch | 2 | 8.5 | 8.5 | 8.5 |

**Keys 9 and 9: the bar (9 of 10) met. Touch 8.5 and 8.5: missed by half a point.** Against clear5's reading 3 (keys 9
and 9, touch 7.5 and 8.5), touch is up half a point a reader.

Where the marks went (every mark in `sheet/answers/marks-keys.md` and `marks-touch.md`):

- **Q8, half for all four.** Every crash on both forms was saved, by a cell or Guardian Wisp, and every combo paid; no
  reader saw one lost, so all four guessed "a fall" from "Don't fall".
- **Q10, half for all four.** Keys: both were sure the five lamps light the lantern, and quoted "Clean, no boost", but
  called what it means a guess (no line was broken on keys). Touch: the one line was broken ("Missed a lamp"), so both
  had the rule as a guess and never saw the reward.
- **Q6, half for touch reader 2:** "each move raises the multiplier" (it is every three).
- **Q9, half from one marker for touch reader 1:** the why marked a guess.

What the readers could not settle (to round 12 with the rest): what a crash does with no lit cell (no fall ever ended a
run, so "falls never end runs" names a rule no one met); how long a charm lasts and whether charms stack; what Comet's
Tail does to a full lantern (keys reader 1: "Why the lantern emptied with 'Comet's Tail: no saves'"); what "Lantern lit"
does to a full lantern; Gablefall's Roof Run, Market Day and Washing Lines leaving with no result said ("0 of 5 roofs"
for about 25 s, then gone); "You have beaten 1 of 12" beside "12 of 12 ghosts beaten" on run 6's results (keys); a
"Ride a wall" mission at 0 of 1 after "Held the wall" (touch); a ×6 9,216 combo paid as +9,208 (touch).

**The new-player critic, two readings: 7 and 6, mean 6.5, against a mean of 8. Missed.** Clear5's first-five method:
keys runs 1 and 2 of the same capture as a board of 88 frames and their words (`BOARD_FROM=0.1
r11-clear5-board.mjs ... 40 8 2`, `shots/r11/qa/first5/`), with `art-10.md` and clear5's `first5-question.md`, two fresh
critics (opus, xhigh). Their five worst, merged (both named the first four):

1. **The charms and the lantern contradict each other.** Three lowercase tags read at speed while a lesson, a rival's
   tag and a combo are up; "falls never end runs" names a rule never met; after Second Wind a crash still cracks a
   cell; after Comet's Tail ("faster boosts, no saves") the lantern shows full gold cells for 30 s, then a crash empties
   it with "Comet's Tail: no saves"; nothing on the HUD says which charms are held or which wins.
2. **Too much at once.** Run 1 at 12 to 21 s: the lantern, "Gold lights fill it", a ×2 combo before the word "combo",
   "Landed", the graveyard tag, three pass lines, "Survived ...", "Don't fall" and two cards. Run 2's first 7 s: places
   falling with no names, the rival's tag, three charm tags, a lesson, the "Your best" ghost, a combo, the charm line,
   then "CLEAR SKIES".
3. **Cards drawn over each other, and the top centre piled up.** Frame 074: "Train ridden" and the Stage 1 card in one
   cross-fade, neither readable (the same on touch, words at 50.4 s); five layers at 071 and 072; chips pointing into
   empty sky at a rider out of view ("Old Wren 5 m", 004, 065, 066).
4. **The First Drop's rings can't be read:** which rings count, then "0 of 3 rings", "Missed a ring", "Not every ring",
   and never how many were taken.
5. **Words and numbers that don't add up:** "You passed Pip Thistle" twice with no pass back between (55.2 and 56.6 s,
   74.1 and 75.4 s); the finish's points against the results' (52,844 and 52,917; 66,325 and 66,402); "lost 9.9 s to
   Old Wren in the last stretch" beside a 6.5 s gap; "your best score here" on a first run; "4 of 4 ghosts beaten" beside
   "7th of 9"; a ×8 combo gone at a crash with no "Combo +" line.

What helped most, both: the run 1 lessons in the player's keys, ticked as done; "Your lantern saved you / It took the
crash" at the first crash; "E Press to boost" then "Costs one save"; the pillars race; the race pill; Old Wren's "BEAT
YOU LAST RUN"; the results' one next goal ("Beat 2 more ghosts to open Frostfang"). Both found a word `words.md` missed:
the weather's "CLEAR SKIES" (the capture's logger reads the HUD's lines, not the weather word).

These are the round's last readings (DECISIONS 443): the worst lists go to round 12 as they stand.

## 10. The results' first half second, traced

`r11-qa-trace.cjs`: four first-visit runs on the release build (Chrome 907x510, qa-chrome-907), each ending under a
DevTools trace (the timeline's categories, the compositor's and the GPU process's) from about 1.8 s before the results
to 1.6 s after: High and Low, with the run's album frames kept (stickers) and taken away. `r11-qa-traceread.cjs` finds
the results mark and names what fills each frame over 40 ms. (Under the trace every frame is slower: the frame loop
alone runs 80 to 90 ms a frame here, so the figures are long against the untraced game; what fills them is the point.)

**It is not the card's paint.** Two things fill the first half second, in three of the four runs (Low with stickers had
no frame over 40 ms after the mark):

1. **Just before the mark, `showResults` itself:** one task of 290 to 375 ms from the finish's timer (the minified
   `setTimeout(() => { ... this.showResults() }, ...)` in `app.ts`'s finish), with 82 to 120 ms of layout inside it.
   The card's making, as smooth4 found it, slower under the trace.
2. **Just after the mark, a worker starting:** at the results the app lets go of the bot jobs a run holds
   (`app.ts` 4370, `ghosts.holdJobs(false)`; round 11's smooth1), and each job starts a fresh `ghost.worker`
   (`ghosts.ts` `botJob`, `new Worker(...)`). The worker's script is asked for 7 ms before the mark, and when its load
   answers, the page's thread sits in that answer (`Receive mojo message`,
   `blink.mojom.DedicatedWorkerHostFactoryClient`) for **188 ms** (High, no stickers), **483 ms** (High, stickers) and
   **307 ms** (Low, no stickers), with only 4 to 6 ms of its own CPU in it. That is smooth4's "frame of 100 to 217 ms
   with no script in it". The raster pool's tile work runs alongside (100 to 460 ms of `RasterTask`, off the page's
   thread), and the worker's own first job runs 500 to 700 ms on its thread after.

Nothing here is a filter, a backdrop blur, a shadow or an image decode, so I fixed nothing (the brief's rule). **To
round 12:** start the released jobs after the results' entrance (an idle callback, or the first frame after the card
has settled), or keep one bot worker for the session instead of one per job; then trace again. The traces are in
`shots/r11/qa/trace/` (open in DevTools' Performance panel), the reading in `trace-report.json` and the reader's output.

## 6. Round 10 against round 11: blind pairs

**The bar:** round 10 picked in at most 1 of 3 pairs. Every pair was made by `blind-pairs.mjs` (the new side by a seeded
hash, the key outside the folder the critic saw), and every critic was fresh (opus, xhigh), given only the folder and
a neutral question, never told which side is which or what changed.

### 6a. The stills: High, all eight mountains

`r10-qa-stills.sh` (round 10's, its wait after a give made 11 s): one fresh headless Chrome per mountain holds both
release builds, each loaded once first; a pool rider replayed on a virtual clock from the page's first script, Ride at
25 s, a 1280x720 still at 600 m and 1500 m (`?platform=mock&debug&tier=high&m=<m>`). 16 pairs
(`shots/r11/qa/pairs-stills/`, seed 11, key `keys/pairs-stills.json`), one fresh critic with a stills-only question
(`critic/stills-question.md`: the same race at the same metre, judge the picture, not the pose or the labels).

**Round 11 picked in 11 of 16, round 10 in 5: the bar (round 10 in at most 1 of 3) met, just (5 of 16).** Round 10's
five, as it said them:

- **Pinecrest at 600 m and 1500 m** (low both): round 10's "tree-dotted valley falling away" and its "snow-laden
  trees, cabins and a fence" against round 11's "big empty snow foreground". At 1500 m round 10's rider was in a
  tumble near the camera, so the two cameras stood apart.
- **Frostfang at 600 m** (medium-high): round 10's "stands full of crowds, blue crystal clusters"; round 11's
  foreground "a flat grey haze" and its side structures "plain white and teal blocks".
- **The Old Run at 600 m** (low-medium): round 11's pale hanging banners, "one cuts across the sunburst and a huge
  blurred one fills the top left" (a mast beside the camera: DECISIONS 443 already sends "the masts" to round 12).
- **Gablefall at 1500 m** (medium): "half of" round 11's frame "is a blank brown wall under flat snow", against round
  10's rooftops, chimneys, bunting and far viaduct.

Round 11 won its eleven on the set dressing in its frames: Ember's lantern posts and glowing cairns, Lanternfall's
stone lanterns and lit windows, the banners and pennants of Sakura, The Old Run and Gullhaven, Gullhaven's sea,
Frostfang's pennants at 1500 m, Gablefall's town panorama at 600 m (round 10's "a street hemmed in by large, flat
building walls").

**Item 9:** these sessions ran with `?debug`, High, on all eight mountains on both builds, and printed no console error
or warning (no shader log) in any (`stills/<r>/m<m>.json`); with the matrix's `?debug` session (section 1), nothing.
**With the HUD pairs below, round 10 was picked in 9 of 26, a little over a third.**

### 6b. The HUD in runs 1 to 3

**The run frames** (`blind-pairs.mjs`, seed 11, the key in `keys/pairs-hud.json`, outside the folder the critic saw;
sources in `pairs-src/`). Round 10's first visit was ridden by the same script at the same page times on its own release
(`r10first/`, Chrome 907x510 by keys and 800x450 by touch), and each of run 1 at 2, 5 and 10 s, run 2's and run 3's HUD
frame went against round 11's from the matrix: 10 pairs. A fresh critic (opus, extra effort) was told each pair is the
same second of play by the same script on two versions, that the plays can differ, and asked to judge the whole screen
as a new player meets it, A, B or "same". The plays did differ: the ghosts, the weather and, on run 3 at 907x510, the
mountain itself (round 10's run 3 rode Frostfang at dusk, round 11's Gablefall), so these pairs judge a moment of each
build's own first visit, not the same moment drawn twice.

**Round 10 picked in 4 of 10, round 11 in 5, "same" once. The bar (round 10 in at most 1 of 3) is missed, by one pair.**
What it said of the four round 10 won:

- **Run 1 at 10 s, touch (medium):** round 11's frame "stacks four messages at once in four places": the race card
  ("Stay ahead of Juno / Reach the pillars first"), "First Backflip", the ghost's "You missed some lights." and the
  lights' tip, "Gold lights fill it". "B's goal line is the better idea, but the screen is overloaded." The same crowding
  the family critic named (its 2) and both clear5 critics (run 1's top centre at 10 to 30 s).
- **Run 1 at 10 s, keys (medium):** round 11's frame is a fall ("3 falls left / Then your run ends", "Slow and steady."),
  "a punishing message to meet in the first runs"; round 10's a pass. My probe's keys threw that fall; the card is the
  round's own first-fall card.
- **Run 1 at 5 s, touch (medium):** round 10's caught the three charm arches standing clear ahead, round 11's the rider
  already through them. Timing.
- **Run 3, keys (medium):** round 11's Gablefall street "flat, washed-out", its arches cut by the frame's edge and two
  tags stacked; round 10's Frostfang at dusk with a lit lantern and "Press to boost" was "a highlight".

What it gave round 11: run 1 at 5 s on keys (high: round 10's camera looked back up the hill at the rider; round 11's
carves past the arches with "Hold to crouch"), run 2 on keys (round 10's white-out wall against round 11's blue canyon
with "Ride through one charm"), run 2 on touch, run 3 on touch, and run 1 at 2 s on touch (round 10's "Light stolen +300"
two seconds in, with no score showing). Its words on the pattern: round 11 loses where it "piles several messages onto
the same second, shows a fail-state warning, or fires an unexplained message", and wins where round 10's "camera or
exposure fails"; round 11's "timed control prompts tied to an action ('Hold to crouch', 'Press to boost', 'Tap when
landing') read well".

### 6c. The Spirit Train's card in motion, against clear4's (item 13)

One pair of strips (`r11-qa-strip.cjs`, 8 frames each, 4 a row at 453 px; `shots/r11/qa/train/`): the top row the
seconds around the card coming up, the bottom row the set piece's end, at matching offsets. Round 11's from the keys
sheet capture's run 2 (the card at 35.9 s, "Train ridden: 7.6 s / +7 gifts" at 46.8 s); clear4's (dc5b50eb) from
clear5's reading 0, run 2 on the same seed (the card at 29.6 s, "Train ridden: 9.1 s / +9 gifts" at 56.8 s). Three
fresh critics with the neutral art-10 (`critic/art-10-neutral-train.md`, the train's sentences taken out) and
`critic/train-question.md`. Key: round 11 on A.

**Clear4's picked by 3 of 3** (`keys/train.json`, `keys/picks-train.json`). By the brief's rule (2 of 3), **the card
reverts at the merge.** All three gave the same reasons:

- Round 11's card came up on the landing of a crash, under "Your lantern saved you", and was gone by 0:37.4; clear4's
  held 2 s over clean riding. (The card waits for the snow, and here the snow was the crash's landing: what waits for
  a landing arrives with the landing's own words.)
- Round 11's end: the Stage 1 card was up at 0:45.7, "Train ridden: 7.6 s" took the slot at 0:46.0, and at 0:46.8 the
  two cards were drawn over each other, neither readable, then "You passed Rosa Quill" and "You took the lead".
  Clear4's "Train ridden: 9.1 s" stood alone for about a second. The touch capture did the same (words at 50.4 s:
  "Train ridden: 3.9 s +3 gifts | Stage 1 Timberline Glades ..."), and both first-five critics named frame 074 (section
  7). This half is the train's seconds ending once it is out of reach (kept at the merge) meeting the stage gate,
  not the card's wording.
- Against clear4's: no train in sight when its card comes up (round 11's showed a mint glow at the left edge);
  "You took the lead" said twice around "2 km". Against both: no scale for the seconds, no marigold rim seen at 453 px.

**"Spirit Train went by" was not read:** neither form let go of the train (the pilot rode it, 7.6 s on keys and 3.9 s
on touch), so no frame holds the line. A strip of it wants a run that lets the train go; I had no slot time for a
third capture.

## 4. 144 and 165 Hz

### What steps per frame (the code read)

What the round changed that steps per frame rather than per second (a fresh agent read every changed file in render,
audio, game and ui against `main`, and I read each place it named; its report is
`shots/r11/qa/report-ac784d81d6ac32911.md`):

- **The Span's plume** (`verbworld.ts`, the falling bridge's powder over the fall line, new this round):
  `if (!ctx.low) spout(..., p.from === 1 ? 4 : 2, ...)` runs every frame the piece is up, and `spout` emits that many
  particles a call with no time in it. At 144 and 165 Hz the plume gets 2.4 and 2.75 times the particles a second
  (about 385 alive at 60 Hz, 920 and 1,060 at the higher rates, by its life of 1.6 s). On Medium the powder pool holds
  1,275 and reuses its oldest slots when full, so on a fast screen the plume also cuts short the sled's own spray and
  the piece's falling dust. Medium and High only (Low skips it). The line above it times its dust by a clock
  (`this.dust += ctx.dt`); the plume wants the same: `this.plumeT += ctx.dt; while (this.plumeT >= 1 / 60) {
  this.plumeT -= 1 / 60; spout(...) }`, at most three steps a frame.
- **The app's air time counts frames, not ticks** (`app.ts`, `if (!sim.s.grounded) this.airTicks++; else
  this.airTicks = 0;` once a frame; older code, but read by new code this round). Everything that reads it reads it as
  ticks (`airTicks / 60` seconds), so at 144 and 165 Hz a flight reads 2.4 and 2.75 times as long:
  - the set piece's landing lesson (`hints.ts`, new: `flight = airTicks / 60 + ttl`, shown when `ttl <= 0.9` and the
    flight is long enough) comes up on small hops at 144 Hz that it never shows on at 60, and each of those uses one of
    its three showings (`PIECE_SHOWS`);
  - the lens's big-air vista (`world.ts` hands `airTime: airTicks / 60` to the camera, a line this round touched)
    swings out on medium jumps;
  - the landing ring (`landing.ts`, `airTicks > 14`) shows from about 97 ms into a flight, not 233, so on small hops;
  - the stomp's metronome (`director.ts`) starts earlier and ticks on shorter flights: heard;
  - the jump lesson's grace ("Release to jump", `hints.ts`) drops from 200 to 83 ms, and the spin and flip lessons'
    `airTicks > 6` passes sooner (the `ttl` test rules those, so not seen).
  The sim counts its own ticks in the air (`sim.s.airTicks`, from takeoff), and `reel.ts` already counts per tick. The
  smallest fix keeps a tumble's air as now: count the ticks stepped this frame, `this.airTicks = sim.s.grounded ? 0 :
  this.airTicks + (sim.tick - this.airTickAt)`, with `this.airTickAt = sim.tick` after it (and both reset where the
  run starts). At 60 Hz, one tick a frame, it is the same count.
- **A possible stutter, unsure:** a landmark not yet built within three chunks of the rider is built in 6 ms slices a
  frame during a run (`landmarks.ts`, `NOW_MS = 6`). At 60 Hz that fits a frame; at 144 Hz it is 86% of one.
- **Not frame rate, but found on the way:** `lamplit.ts` hands the lamps' motes the sled's velocity times 1/60, where
  other callers hand metres a second, so the line's motes ride along at a sixtieth of the sled's speed and hang behind
  it. Unsure it is meant; for the main lane to look at.

Everything else new this round reads time, not frames: the lantern's motes (Web Animations, a gap on the clock), the
HUD's lantern and combo cell (the 48 ms page beat), the hints' timers (stepped by `dt`), the teaching, the callouts and
cards (the clock and timers), the lamplit line's lamps and flare, the arches' tags (by distance), the camera's piece
steps (`1 - exp(-dt k)`), the sled's spray (`sprayclock.ts`, 60 steps a second at any rate, round 10's finding mended),
the ghosts' gift light (first order in `dt`), the other set pieces (on beats, `ctx.time` or distance), the new sounds
(on beats and the audio clock), the CSS, and the auto tier (60 Hz thresholds in milliseconds).

### What the clock showed (measured)

`r11-qa-hz.cjs` on the release build (4935), headless, Medium, as `notes/r10-perf.md` 5 did it: storage cleared before each page
(not enough: see the lessons below), a pool rider replayed as the player (`?autoride=1&m=<n>&demo=0`), and a virtual clock (`performance.now`, rAF and
`setTimeout`) stepped at 1000/60, 1000/144 and 1000/165 ms a frame from the run's first tick to the line. Frostfang
(m1, which has The Span's plume in Serac Gate) and Pinecrest (m0, which has none). Six pages, `hz/hz.json`, read by
`hzread.cjs`:

- **The sim is the same at every rate.** At 900 m and 1,500 m the tick, z, x, speed and score agree to the last digit
  at 60, 144 and 165 Hz, and so does the line: Frostfang tick 6,360, 186,381 points; Pinecrest tick 6,143, 262,606.
  (On three pages the 300 m row was never reached: the run waits at its start for its rivals, made by a worker, and
  a worker's answer cannot arrive while one long evaluate holds the page, so the run sat at tick 0 for that row's
  whole step budget. The later rows and the line agree: the probe's start, not the sim.) No error or warning on any
  page.
- **The app's air count runs with the frame rate,** as the code read said. Over every flight, the app's count against
  the sim's own: 1.03 to 1.04 times at 60 Hz, 2.47 to 2.50 at 144 and 2.84 to 2.86 at 165.
  - The landing ring (`airTicks > 14`): on Frostfang 19 of the 28 flights rang at 60 Hz (18 of them were really
    longer than 14 ticks); at 144 and 165 Hz all 28 did. On Pinecrest 27, 28 and 29 of 32, against 24 real.
- **The Span's plume fills the powder pool.** Live powder particles sampled every 0.25 s of game time:

  | Frostfang | Serac Gate (the plume) | the other two pieces | the rest of the run |
  | --- | --- | --- | --- |
  | 60 Hz | mean 587, most 680 | mean 216 and 490 | mean 167, most 644 |
  | 144 Hz | mean 1,003, **most 1,269** | mean 245 and 522 | mean 183, most 1,036 |
  | 165 Hz | mean 1,054, **most 1,266** | mean 257 and 532 | mean 194, most 1,141 |

  Medium's pool holds 1,275, so at 144 and 165 Hz it was full over the bridge and reusing its oldest slots: the
  sled's own spray and the fall's dust are cut short there. On Pinecrest, with no plume, the rates are within noise
  of each other (piece means 187, 205 and 180; 305, 324 and 329; the most 835, 788 and 786).
- **The lessons seemed to differ by rate, and do not.** In `hz.json` Frostfang at 60 Hz showed steer at 9.9 m, the
  lights' tip at 132.9 m and 431 m, "Release to jump" at 265 m and 958.2 m and the combo's tip at 820.4 m; at 144 and
  165 Hz only the two jumps; Pinecrest none at any rate. But only the first page of the six had a fresh save. The probe
  cleared storage on a live page of the game, which then most likely wrote its own save back as it was left, so each
  later page began with the lessons the run before had taught (Pinecrest's three, ridden last, knew them all).
  `r11-qa-hinttrace.cjs` (`hinttrace2/`) rode Frostfang's run 1 again from a truly fresh save at 60 and 144 Hz, to
  tick 1,100, its frames stepped in short evaluates so the rivals' worker could answer: the same lessons at the same
  ticks at both rates (steer at tick 33 and 32 as the lens came within 10 m, the lights' tip at 383 and 840, "Release
  to jump" at 583, each gone at the same tick), and the same counts written to the save. The coach steps by time, as
  the code read said; nothing to fix.
- **The virtual clock's totals are not the run's time:** at the line they read 105.7 s and 324.0 s for the same
  Pinecrest run at 144 and 165 Hz; the difference is the start's wait (the 300 m row's 36,000 frames at 165 Hz is
  218 s). The run's own time is its ticks, the same at every rate.

## 11. The sound's device before a gesture

Real Chrome 158.0.8127.91 and real Edge 158.0.4370.45, Playwright's `chrome` and `msedge` channels, my qa configs
(no autoplay switch), each origin warmed first, then a first visit read from the CDP log only: nothing touched the page
before the press, which was a real mouse click on Ride found through the DOM domain. Two passes:
`r11-qa-audio.cjs` (`audio/`) and the control, `r11-qa-audioctl.cjs` (`audioctl/`), an hour apart.

- **No autoplay warning, in either browser, in either pass.** Before the press the log holds only the platform's four
  debug lines (`loadingStart`, `init: mock`, `reportGameCompletedPercentage 0`, `loadingStop`); after it,
  `gameplayStart`. Nothing for CrazyGames to see, so nothing to fix.
- **The context is made under the veil, as DECISIONS 442 meant.** The first pass wrapped `AudioContext`: Chrome made it
  2.1 s into the load, suspended (Chrome's rule before a gesture); Edge made it running and it was suspended 1.2 s
  later.
- **After the press the game's context runs, in both browsers** (the control): `running`, its clock at 2.51 s (Chrome)
  and 2.55 s (Edge) three seconds after the press, 4.52 and 4.57 at five. So its clock starts about 0.45 to 0.49 s
  after the press. A bare page on the same browsers, making a context in a click handler with a tone through it, has
  its clock 0.29 to 0.32 s behind the click and its analyser reads the tone (-29 dB, right for a 0.05 sine): this
  machine's headless audio works, and opening the device costs it about 0.3 s. One reading each: the game's extra 0.15
  to 0.2 s is not proven.
- **The first pass heard nothing, and its device was failing.** Its own recording context's clock sat at 0 (Chrome,
  "running") or suspended (Edge) through the whole recording; the game's context went to running 4.3 s after the press
  in Chrome and never ran in Edge, which printed "The AudioContext encountered an error from the audio device or the
  WebAudio renderer" 16.6 s after the press. The control an hour later ran clean in both browsers, the bare page as
  well, with no error. I read the first pass as the machine's audio device at the time, not the game.
- **One thing to watch:** in the first pass the `AudioContext` constructor itself took 1,224 ms (Chrome) and 738 ms
  (Edge) on the page's thread, under the veil. That was the pass whose device was failing, so it may be the machine;
  if it is not, making the context under the veil holds the boot for that long. Worth timing on a healthy machine
  (round 12).
- **Not done: the first press's sound recorded and heard to start on the press.** The pass with a working device read
  the clock, not the sound. Whether the press's sound lands on the press, about half a second of device opening after
  it, needs a person with ears (section 15).

## 12. The stickers' worker in the release build

`r11-qa-stickers.cjs` (`stickers3/`), Chrome 907x510: the release build served under `/ghost-sled/` by
`r11-qa-static.cjs` (as gh-pages serves it, `localhost:4938`) and framed by a host page on another origin
(`127.0.0.1:4938/host.html`, as CrazyGames' iframe frames it). Three fresh contexts, each a first visit's run 1 ridden
by keys for 16 s and carried to the line, then 8 s of the results' idle time: as built, with `Worker` deleted, and with
`OffscreenCanvas` deleted, by an init script. The album's IndexedDB records read back and each decoded.

| | the worker's chunk | stickers written | each one |
| --- | --- | --- | --- |
| as built | `ghost-sled/assets/thumb.worker-g_jxXd26.js`, 200; 14 frames handed to it, 14 back | 14 | WebP, 320x200, decodes |
| no `Worker` | none made; the page's encoder | 15 (the same 14 and a backflip this ride did) | WebP, 320x200, decodes |
| no `OffscreenCanvas` | none made; the page's encoder | 14, the same | WebP, 320x200, decodes |

- **The chunk is emitted and loads under the release's base path, in a frame on another origin,** and the album's
  stickers are written by it (`c:owl`, the twelve Pinecrest rivals' `rv:pinecrest:*` and the trick `t:emberTwist`).
- **Without either, the page's own encoder writes the same stickers** (9.0 to 12.9 KB each against 9.5 to 12.8 KB from
  the worker).
- **The console:** in all three, one line from my host page ("Allow attribute will take precedence over
  'allowfullscreen'", its iframe's own attributes) and one "Failed to load resource: 404" with no game request behind
  it (every request the game made returned 200). My host page has no icon and the static server answers
  `/favicon.ico` with 404; the game's own icon is a `data:` URL. So both lines are the harness's, not the game's.
- **With `Worker` deleted, the ghosts print one warning:** "[ghosts] worker unavailable ReferenceError: Worker is not
  defined" (`src/game/ghosts.ts`, its fallback to making the rivals on the page). Not the stickers' path, and no
  browser CrazyGames serves lacks `Worker`, so not a fault a player or their QA would meet; noted only because the
  brief asked for a clean console with `Worker` gone. A `console.info` would say the same without a warning's weight.
- **The first two passes timed out on the title,** and that was the probe: its frame finder matched the host page,
  whose own URL names the game's in its query, so it waited on a page with no game in it. Fixed in the probe (its own
  commit); the game was never at fault.

## 13. Fixes

**None to the game.** Every fault I found either changes what a screen shows or when (the brief sends those to the main
lane, section 14), or is not mine (the sim, the words beyond a fault). No game code changed, so no suite was owed
after the start's green one.

The lane's own tools, in their own commits on `r11-qa`:

- `daccf725`: the probes (section "Builds and method").
- `8f6f045d`: `r11-qa-run.sh` waits while any `headless_shell.exe` is open (the shared take sees only playwright
  Chrome and Edge, and another project's `playwright test` run had one open), before its take and again once it holds
  the slot; the stickers' probe says what its frame holds when the title never comes; the audio control.
- The last commit: the stickers' probe finds the game's frame, not the host page (its first two passes waited on the
  host page, whose URL names the game's in its query); `r11-qa-hinttrace.cjs` (section 4); these notes.

```diff
-        f = p.frames().find((x) => /ghost-sled/.test(x.url()));
+        f = p.frames().find((x) => x !== p.mainFrame() && /\/ghost-sled\//.test(x.url()));
```

## 14. What the main lane must decide

Each with my recommendation. The first five are small enough for this round's merge; the rest are round 12's.

1. **The Spirit Train's card** (section 6c). Clear4's was picked by 3 of 3, so by the brief's rule it goes back to
   clear4's timing at your merge. Half of what the critics named is not the timing: at the stage gate "Train ridden"
   and the Stage 1 card were drawn over each other on both forms, from the train's seconds ending once it is out of
   reach (kept at the merge) meeting the gate. *Recommend:* revert, then ride run 2 on seed 863172 once and look at the
   stage gate; if the two cards still share the slot, queue the train's result behind the stage card. "Spirit Train
   went by" is unread (no capture let the train go).
2. **The app's air count, per tick** (section 4, `app.ts`). At 144 and 165 Hz every hop rings (28 of 28 flights on
   Frostfang, against 18 real), the lens swings out on medium jumps, the stomp's beat ticks early and the set piece's
   landing lesson spends its three showings on hops. *Recommend: take it.* `this.airTicks = sim.s.grounded ? 0 :
   this.airTicks + (sim.tick - this.airTickAt); this.airTickAt = sim.tick;` with both reset where the run starts; at 60
   Hz the count is the same, so nothing a player at 60 Hz sees changes.
3. **The Span's plume on a clock** (section 4, `verbworld.ts`). At 144 and 165 Hz Medium's powder pool was full over
   Serac Gate (1,269 and 1,266 of 1,275, against 680 at 60 Hz), so the sled's spray and the fall's dust are cut there.
   *Recommend: take it,* as the dust line above it does: `this.plumeT += ctx.dt; while (this.plumeT >= 1 / 60) {
   this.plumeT -= 1 / 60; spout(...) }`, at most three steps a frame. A blind pair is not needed at 60 Hz (the same
   particles); a still at 144 Hz shows the difference.
4. **How to Ride's one-letter caps** (sections 5 and 8). The sheet's A, D and E are the base `.gs-kbd`, 2 em by 1.8 em,
   so they draw round, where ART.md 10 says a one-letter key is a pill like "Space". *Recommend: take it,* with a
   before and after frame: `.gs-ht-g .gs-kbd:not(.gs-pad-btn):not(.gs-pad-start) { min-width: 2.7em; }` in
   `howto.css`, and the 5.2 em glyph column checked against the drift row's "Space D", which is the one that may need
   it wider.
5. **"Lamplit Line" in Title Case** as How to Ride's row name (`deck/mech.ts sheet.line.name`), as every other row
   name is and the deck's header says. The card stays sentence case. *Recommend: take it* (one word).
6. **D5 is not met.** The family test (8 of 10), the stills (round 10 in 5 of 16) and the keys sheet (9 and 9) meet
   their bars; the HUD pairs (round 10 in 4 of 10, the bar 1 in 3), the touch sheet (8.5 and 8.5, the bar 9) and the
   new-player critic (a mean of 6.5, the bar 8) miss. *Recommend:* say so plainly in the round's close. The misses share
   their causes, which are round 12's first work: the top centre piled up and cards drawn over each other, the charms
   and the lantern contradicting each other (Comet's Tail's "no saves" beside full cells; no HUD for the charms held),
   and figures that disagree (item 7).
7. **Figures that disagree,** from the sheet and the first-five readers: the finish's points against the results'
   (52,844 and 52,917; 66,325 and 66,402); "lost 9.9 s to Old Wren in the last stretch" beside a 6.5 s gap; "your best
   score here" on a first run; "4 of 4 ghosts beaten" beside 7th of 9; "You have beaten 1 of 12" beside "12 of 12
   ghosts beaten"; a ×6 9,216 combo paid as +9,208; "Ride a wall" at 0 of 1 after "Held the wall"; "You passed Pip
   Thistle" said twice with no pass between. Not traced here (some may be the sim's). *Recommend:* round 12, as one
   piece: one source for each figure a screen shows.
8. **Gablefall's Roof Run, Market Day and Washing Lines leave with no result said** ("0 of 5 roofs" for about 25 s,
   then gone), and the First Drop's rings never say how many were taken. *Recommend:* round 12, with the set pieces'
   ends.
9. **The results' first half second** (section 10): not the card's paint. The bot jobs released at the results each
   start a `ghost.worker`, which holds the page's thread 188 to 483 ms. *Recommend:* round 12: start the jobs after
   the results' entrance (an idle callback, or the first frame after the card settles), or keep one worker for them.
10. **How to Ride for a mouse player** (section 8): a mouse player reads the keys' words; the deck's mouse line can
    never show. The file calls it a choice; the deck says otherwise. *Recommend:* round 12, decided one way: a
    `gs-mouse-mode` and a `mouse` way, or the deck line taken out.
11. **The lamplit line's card and chip** (section 5): marigold second lines before anything is won, and "Lamp 2 of 5"
    noun first beside "0 of 6 roofs". *Recommend:* round 12, with the card rules and run 1's top centre (DECISIONS 443).
12. **The lamplit line's motes** (section 4): handed the sled's velocity times 1/60, so they hang behind. *Recommend:*
    look at it with the line's owner; if they are meant to ride along, hand them metres a second.
13. **The `AudioContext` constructor under the veil** (section 11): 738 to 1,224 ms on the page's thread in the pass
    whose device was failing. *Recommend:* round 12: time it on a healthy machine; if it holds the boot, make the
    context on the first press instead.
14. **Two forced layouts** (section 8: `hud.ts lanternSpent` and `--band-room` on the root). *Recommend:* round 12,
    with the smooth work. Neither is a fault a player sees.
15. **The ghosts' warning with no `Worker`** (section 12). *Recommend:* leave it, or make it a `console.info`; no
    browser CrazyGames serves lacks `Worker`.
16. **The shared slot scripts** see playwright Chrome and Edge but not `headless_shell.exe` (another project's
    `playwright test` run had one open while my take waited). *Recommend:* widen `pw_open` as you said you would,
    after this lane's last take (done at 23:40).

## 15. What needs a person

- **Safari.** WebKit is not installed on this machine, and downloading it needs the owner's word, so nothing here ran
  in Safari or on iOS. CrazyGames' players on iPhones and iPads meet the game in Safari's engine: the sound's start
  under the boot veil (section 11), the stickers' worker and `OffscreenCanvas` (section 12: the page's own encoder is
  the path Safari takes where `OffscreenCanvas` is missing), the How to Ride sheet's scroll and the touch controls
  want a person with an iPhone.
- **A real phone held sideways.** My touch sessions are Chrome's touch emulation at 800x450 and 1080x607 and the iPhone
  insets at 844x390 (section 1). A thumb covers the lantern button and the steer ring as a probe's touch does not; the
  first-time cards over a thumb and the speech chips' size (section 5) want a phone in hand.
- **A low-end device.** This laptop's GPU carries Low and Medium easily; a five-year-old phone or a school laptop is
  where the lantern's motes, the lamplit line's lamps and the results' first second (section 10) would show their cost.
- **CrazyGames' QA tool.** The mock platform stands for the SDK (section 2); their own tool, with the real SDK and ads,
  is the last word on the calls' order and the ad flow.
- **A human ear on the first press and the new sounds.** No pass whose audio device worked recorded the first press's
  sound (section 11): the game's clock was running about half a second after the press, a bare page's 0.3 s. Whether
  the press's sound lands on the press, and whether the new sounds (the lantern's cells, the lamplit line's lamps,
  the ghosts' light, the train's finale) sit well in the mix, at 144 Hz or anywhere, need ears.
