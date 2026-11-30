# Round 10: the qa lane (CrazyGames' QA as they run it, the family test, round 9 against round 10)

Written as I went. What the main lane must decide and what needs a person are at the end.

## The job

My brief is `notes/r10-briefs/qa.md`: milestone 3's D5 and milestone 4's QA, on the whole round merged (c2511b8, every
lane in, DECISIONS 409 to 428). The game passes CrazyGames' QA as they run it, and round 10 reads as one family that
beats round 9.

## Builds and method

- **Round 10** is my branch, `r10-qa`, cut at c6ed21f (c2511b8 and the brief). Release build `dist/r10-qa`, served by
  `vite preview` on 4935; my fixes' build `dist/r10-qa-fix`, served there for the fixes' after (section 9).
- **Round 9** is `main` (436ce7f), checked out detached in a scratch worktree of my own with its own `node_modules`
  junction, built to `dist/r9-qa` and served on 4936. The scratch worktree is removed at the end.
- **Everything is on the release builds**, with no `?debug` unless a section says so: the tier is the one the game
  picks, and the mock platform stands for the SDK (`?platform=mock&mockAds=1`, a Full Launch whose ads work, each ad
  1.5 s late so its wait is seen).
- **The browsers** are headless Chrome and Edge (Playwright's `chrome` and `msedge` channels), one at a time, each in
  the browser slot only while open. My configs (`.playwright/qa-<browser>-<size>.config.json`) are the lanes' headless
  GPU configs **without the `--autoplay-policy=no-user-gesture-required` switch** the lanes' configs carry, so the
  sound waits for a real press, as on CrazyGames. That switch hid a console warning from every lane (section 2).
- **The tools** (new here):
  - `scripts/playtest/r10-qa.js`, run per browser and size by `r10-qa.sh`: one full session. A first visit (the
    origin's storage cleared): the loading veil, the title, three runs back to back, each results screen, then Home, each
    room's door and the garage. Then a mid-50 save (the fixture moved to today, written into localStorage, as the
    release has no fixture switch): the title, a switch to a new mountain under its veil, a ride with pause, settings
    over it and photo mode, the results, Details and Watch Your Run, Daily and Cup, Progress, the Almanac, The Twelve,
    settings, the garage and a shelf, then runs until the 3 minutes pass so Run Again plays the midgame, and the Double
    Gifts offer it opens, pressed, its wait and its answer. Backspace is pressed on every surface. Every screen is shot
    and audited (type under 12 px, words cut or laid over words, controls out of sight, touch targets under 44 px on
    touch). Every console line is kept with the step it came in, and the SDK's calls are read from the mock's own
    `[platform]` lines.
  - The ride is real input: keys on a desk (A, D, Space held and let go), the mouse on run 2 (its position steers, its
    button crouches), the thumbs on touch (a drag on the left, a hold on the right). After 6 to 12 s the sled is carried
    to 90 m from the line along the safe line, as the lanes' captures do, so a session takes 5 to 6 minutes, not 25.
  - `scripts/playtest/r10-qa-digest.mjs`: the matrix, Backspace, the console and the SDK's calls, as markdown.
  - `scripts/playtest/r10-qa-fix.js`: the frames and console behind each fix, before and after.
- **Raw output:** `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/qa/` (`matrix/<browser>-<size>/` with each
  session's frames and JSON, `fix/`, `hz/`, `debug/`, `stills/`, `pairs/` with the key in `keys/`, `family/`).
  `matrix.md` is the digest in full: every screen of every session, Backspace on every surface, every console line,
  the SDK's calls in order.

## 1. QA as CrazyGames runs it: the matrix

Nine sessions, 38 screens each, every one shot and audited by the script. I looked at about 30 of the frames myself
(every one the audit flagged, and a spread of screens across the sizes and both browsers); the family critic looked at
54 more from the 907x510 and 800x450 Chrome sessions (section 5). The rest only the audit has read. Each session
is a first visit, three runs back to back, Home and each room and the garage, then a mid-50 save's switch, a run with
pause, settings and photo, the results with Details and Watch Your Run, the rooms, a book, The Twelve, settings, the
garage and a shelf, then the midgame and the Double Gifts offer on the mock platform, pressed and answered.

| browser, size, input | what failed |
|---|---|
| Chrome 907x510, keys and mouse | the console (section 2); a minor callout's points at 11.8 px ("Drift +150", run 1), **fixed** |
| Chrome 1920x1080, keys and mouse | the console; the switch: my press on a chip landed under a veil the auto tier raised on the title (below), so the session rode Ember; its mid-50 part run again (`matrix2/`): the switch to Gablefall under an 8 s veil, then nothing failed |
| Chrome 800x450, touch | the console |
| Chrome 1080x607, touch | the console |
| Edge 907x510, keys and mouse | the console; the callout's points at 11.8 px twice ("+150", "+120"), **fixed** |
| Edge 1920x1080, keys and mouse | nothing (its first visit printed no console line; section 2) |
| Edge 800x450, touch | the console |
| Edge 1080x607, touch | the console |
| Chrome 844x390 at DPR 2, touch, an iPhone's insets (section 3) | the console |

Everything else held at every size in both browsers:

- **No type under 12 px** but the callout's points above; **no touch target under 44 px** on any touch screen; no
  words cut; no control out of sight; the primary in sight on every screen that has one.
- **Words over words:** the audit flagged the travel veil at five sessions. I looked at three of them: the place's name in
  italic 900 has a line box that reaches into its line's, and in Edge 907 the chip under the opaque veil was counted.
  Nothing overlaps on screen.
- **Backspace closed every surface it should,** in both browsers at every size: Daily and Cup, Progress, settings,
  the garage (from the title and from a first visit's Home), settings over the pause card, photo mode (back to the
  pause card), Watch Your Run (back to Details), Details (back to the results), the Almanac and The Twelve (back to
  Progress). It does nothing on the title and the results, which have nothing to close. **It does not close the pause
  card**, in either browser: by design (`ui.ts` 335, round 9: "The pause card keeps P and Start"), and Escape does not
  close it either, so nothing there relies on Escape. P and the card's Resume resume. The brief lists pause among
  what Backspace closes, so the main lane may want it to resume too (section 10).
- **The SDK, in order, the same in every session:** `loadingStart` before init and `loadingStop` once the title can be
  ridden; `gameplayStart` on each run's start and on resume; `gameplayStop` on the results, on pause and before each
  ad; never two starts or two stops in a row; `happytime` when a mountain opened (run 2 of a first visit) and when
  the mid-50 save beat one of The Twelve; `reportGameCompletedPercentage` 0, then 1 after the run that opened
  Frostfang, then 31 to 33 on the mid-50 save (forward only, whole numbers). `requestAd midgame` on Run Again once
  three runs and 3 minutes had passed, `adStarted` and `adFinished`, the next run starting after it; `requestAd
  rewarded` on Double Gifts, paid on `adFinished` ("Gifts Doubled" in the answer's frame in every session after the first three, whose probe shot the answer too
  early).
- **The page hidden in a run** (`document.hidden` and `visibilitychange`, then a blur; from the fifth session on): the
  run paused and the SDK heard nothing, in all five sessions that ran it, as `app.ts` 908 means it to (CrazyGames keeps
  focus itself).
- **The click:** Ride to the run in 91 to 521 ms by the probe's own clock (it includes the probe's round trips), the
  title ready 1.9 to 2.9 s after a first visit's load on a warm HTTP cache, a switch's veil 0.7 to 1.4 s (9.6 s once, the
  Old Run at 800x450, its first switch in that browser).

Three things the sessions found that are not faults of a screen:

- **The midgame counts only runs ended by Run Again.** `app.ts` calls `ads.runEnded()` in `runAgain()` only, so a run
  that goes Home and Rides again does not count toward the three before the first midgame. My first mid-50 session
  went Home once and saw no midgame after three runs and 3 minutes; with a fourth run it came. It only delays an ad, so
  it is no player's fault, but 419 says "after 3 runs". For the main lane.
- **At 1920x1080 on this laptop the auto tier steps down early.** Edge went from Medium to Low between run 1 and its
  results; in Chrome a tier change on the title raised the place's veil over a title that was already up, about 4 s
  after it, and a chip pressed under it was not taken (`title.ts` `travel` returns while travelling). A player there
  sees the title, then the veil again. What the auto tier does is the perf lanes'; the frame is
  `matrix/chrome-1920/chrome-1920-mid-switch-veil.png`.
- **The first visit's title was ready in about 2 s, not 9,** because each browser loaded the origin once before the
  session (a fresh headless browser's first loads stall). The storage was cleared, so the save was a first visit's,
  but the HTTP and program caches were warm. The cold first visit is smooth2's and the main lane's quiet sitting's.

## 2. The console

**Not clean.** Eight of the nine first visits printed Chrome's autoplay warning 18 times within 1.5 s of the load,
before any press, in Chrome and in Edge, at every size:

> The AudioContext was not allowed to start. It must be resumed (or created) after a user gesture on the page.

Nothing else, in any session: no error, no page error, no failed request, no other warning, from the first load to the
last answer, over nine sessions of five minutes. The mid-50 loads, which came after presses on the same origin, printed
none.

**Where it comes from, and what is not settled.** Round 10 makes its AudioContext before any press: the load lane's
early context (`engine.ts` `earlyContext()` in `prepare()`, DECISIONS 415), made in the idle time once the title is up
so the first tap only resumes it. It is the only context the game makes before a press, and round 9, which made its
context in the first tap, printed no such line (below). 415 kept it on the load lane's word that "a real Chrome prints
one warning for it" and "headless prints none". Both were read with the lanes' configs, which carry
`--autoplay-policy=no-user-gesture-required`; without that switch headless Chrome and Edge print it as a real one
does, and **18 times, not once**. But it does not come every time:

| first visit, no autoplay switch | runs | printed the 18 |
|---|---|---|
| round 10, the session script (`r10-qa.js`), Chrome and Edge, every size, my fixes' build included | 13 | 11 |
| round 10, the probe script (`r10-qa-fix.js` `audio` and `firstload`), Chrome 907x510 | 4 | 0 |
| round 9, the session script and the probe script, Chrome 907x510 | 5 | 0 |

In the probe the context was made (suspended) 1 to 2 s after the load every time and still printed nothing over 10 s,
so making it is not by itself what prints the line; I could not pin what does in the time I had (the two scripts load
the page the same way; the session script is the one that also shoots and audits the page as it loads). The two
session runs with none were Edge at 1920x1080 and a Chrome run whose first Ride took 663 ms against 180 to 373 in the
runs that printed it. What is sure: a CrazyGames player on a first visit in Chrome or Edge can meet 18 console
warnings that round 9 never printed, and the remedy the load lane named (drop `earlyContext()`) removes the only
context made before a press. The main lane decides (section 10).

**Round 9 against round 10, a first visit by the same session script** (`audiotest/`, Chrome 907x510): round 9 printed
no autoplay warning but **12 WebGL warnings** in its third run, "GL_INVALID_VALUE: glGetProgramiv: Program object
expected": the fault smooth2 fixed (`gldeletes.ts`, DECISIONS 424). No round 10 run printed it, in 13 sessions in two
browsers and the release smoke.

## 3. A full session on a phone held sideways

`land844` as the sizes lane made it (844x390 at DPR 2, touch, a Pixel user agent), with an iPhone held sideways's
insets through Chrome's own override (47 px left and right, 21 px at the foot; read back by the page as `0px 47px 21px
47px`), in Chrome, by touch only: the whole session of section 1, so more than the brief asks (a first visit through
three runs, every room, the garage, then the mid-50 save's switch to Gablefall, pause, photo, Details, the reel, the
rooms, the garage, the midgame and the offer). Frames in `matrix/chrome-land844/`: the audit read all 38, and I looked
at five (the first lesson, the first results, Progress, the garage, the offer).

- **Nothing failed but the console's autoplay warning** (section 2). No type under 12 px, no touch target under 44 px,
  nothing cut, nothing under the insets: the lessons, the HUD's place and pause, the results' row and the sheets all
  stand inside the 47 px on each side. Backspace closed every surface as on the desk (the other touch sessions pressed
  the same keys; a keyboard on a phone is rare, and each sheet has its own Close).
- The title's chips scroll in one row and open on the pick; Ride, the hour, the quiet line and the doors are in sight
  (426). The first results keep Run Again, Home and Details in two even columns with the card whole.
- Ride to the run in 295 to 521 ms by the probe's clock; the page hidden in a run paused it and the SDK heard nothing.
- Not seen: a real phone (the insets, the thumbs, the sound after an interruption), Safari, the CrazyGames app.

## 4. 144 and 165 Hz

No real display of those rates is here. Two methods, as `notes/r10-perf.md` 5 had them, on the release build at Medium
(`r10-smooth.js` modes `hz` and `hzreal`; raw output in `hz/`).

**The virtual clock to the line.** A pool rider replayed as the player (`?demo=0`, the same inputs a tick) from a fresh
save, the page's `performance.now`, rAF and timers stepped at 1000/60, 1000/144 and 1000/165 ms a frame, read at the
first frame at or past 300, 900 and 1,500 m, then on to the line:

| mountain | rate | tick at the line | z at the line | score | virtual seconds, 300 m to the line |
|---|---|---|---|---|---|
| Pinecrest (m0) | 60 | 11,789 | 4,500.081 | 71,432 | 186.250 |
| | 144 | 11,789 | 4,500.081 | 71,432 | 186.229 |
| | 165 | 11,789 | 4,500.081 | 71,432 | 186.230 |
| Gablefall (m7) | 60 | 7,651 | 2,800.047 | 30,904 | 111.500 |
| | 144 | 7,651 | 2,800.047 | 30,904 | 111.486 |
| | 165 | 7,651 | 2,800.047 | 30,904 | 111.479 |

- **The same inputs finish in the same time at all three rates:** the same tick at the line, the same metre to the
  thousandth, the same score; the time from 300 m to the line within 21 ms (one 60 Hz frame: where the frames fall
  inside a tick). At 300, 900 and 1,500 m each rate stands on the same tick with the same x, z and speed to the fourth
  decimal. The sim is fixed-step (`loop.ts`), so this is by construction; the run checks it on the release.
- **The camera** is within 0.01 to 0.32 m between rates at the same tick (the render interpolating inside a tick), its
  field of view within 0.14 degrees. No drift over a whole run.
- **The particles** (live motes in each layer at the same tick) mostly differ by their own randomness, with no
  direction: the powder 31/41/41, 201/208/196 and 12/41/16 on Gablefall. One reading rose with the rate: Pinecrest at
  300 m, in a boost at 52 m/s, had 171, 198 and 224 glow motes at 60, 144 and 165 Hz (+16% and +31%). The code says
  why, and it is the one thing I would name: the snow spray (`world.ts`) adds its ask per second but **caps it at
  two a frame and drops what is over** (`sprayAcc += amount * dt * 60 * 1.6`, then `Math.min(2, sprayAcc)` and
  `sprayAcc = 0`). In a big moment (a boost, a drift with a trail's plume) the ask passes two a frame at 60 Hz and is
  cut; at 144 Hz each frame asks less than half as much and never reaches the cap. (The rail sparks and the wall spray
  in `moments.ts` have the same form but ask one a frame, under the cap, so they hold.) The gifts' glint (`world.ts`
  `glintAcc = 0` once over 0.06 s, not `-= 0.06`) flashes 15 times a second at 60 Hz and about 16.5 at 165. A player
  alone would not see either; side by side, a 165 Hz screen throws a fuller spray in a big moment. A render fix (keep
  the remainder, cap by time), not mine.
- What round 10 already fixed of the perf lane's list (r10-perf.md 5): the lens's speed blur is brought to a 60 Hz
  shutter both ways now (`lens.ts` 247: the streaks were 0.42 of their length at 144 Hz), and the weather's gust and
  the trail ribbons ease per second (`particles.ts` `follow`, `trailforms.ts` 586). The temporal reconstruction's
  blend is per frame, as every TAA's is.

**Real time at 60, 144 and 165 Hz** (a browser with no vsync or frame-rate cap, `cli-headless-unvsync`, and a shim that
hands rAF frames on at the rate on the real clock, so the page's timeline, its animations and timers run as on a screen
of that rate; a first run, the pilot, 20 s from 3 s in, Medium):

| asked | frames a second reached | HUD changes a second | draws a frame | sim ticks a second | time past the 100 ms cap |
|---|---|---|---|---|---|
| 60 Hz | 58.1 | 27.5 | 91.8 | 58.93 | 0 ms |
| 144 Hz | 91.6 | 23.1 | 92.2 | 51.16 | 2,625 ms (30 frames over 100) |
| 165 Hz | 59.7 | 27.2 | 91.1 | 58.42 | 500 ms (3 frames over 100) |

- **The HUD steps by time, not by frame:** its changes a second do not rise with the rate. Nothing in the HUD ran
  faster at the higher rates.
- This laptop, shared, reached only 92 and 60 frames a second when asked for 144 and 165 at Medium (the perf lane got
  135 on Low on a quieter machine), with long stalls that are this method's (a browser without vsync stalls when the
  GPU's queue fills). The sim's ticks a second fall only by the time those stalls carried past the app's 100 ms cap
  (`app.ts` `frame`), as the perf lane found: any frame over 100 ms drops its time past 100 ms from the run, at any
  rate, while the music keeps the audio clock.
- **What would differ on a real 144 Hz screen,** named: the fuller spray in a big moment (above). Nothing else I found, in
  the code I read or in these runs, runs at a different speed in the picture or the HUD. How it looks needs eyes on a fast screen.

## 5. D5, the family test

A fresh critic (opus, extra effort) was given ART.md 1 and 10 and 54 frames: every screen and the HUD from my Chrome
sessions at 907x510 (keys and mouse) and 800x450 (touch), named by screen in the order a player meets them (a first
visit and its three runs, then a player 50 runs in), and asked to read them as one family (type, colour roles, pills,
panels, icons, motion where a still shows it) and name what does not belong. Frames and the question in
`shots/r10/qa/family/`.

**Its score: 8 of 10.** "The sheets, buttons, type and colours read as one system. What lets it down is a set of
special cases, nearly all in the results and the HUD." What holds it together: one ink sheet (18 px corners, an italic
900 Title Case heading, a quiet Close at the top right), one primary (the vermillion pill with its glyph, italic caps,
its reason and its keycap), and the colour roles kept strictly (marigold only on gifts, the streak, the lantern and done
checks; mint only on ghosts; gold-white on the win and your best; vermillion only on the primary and on You).

What it named, worst first, with what I found when I looked:

1. **The pressed offer's wait, "AD Loading…"** (results, both sizes): a dimmed grey pill reads as a fourth button rank,
   a disabled one, and the "AD" tag is ringed like a keycap, so it reads as a key called AD. *Mine:* the dim is the
   offer's `aria-busy` state as the cg lane built it; the tag is `.gs9-ad-tag`. A design call for the main lane.
2. **Touch controls with no glyph and no word** (800x450 runs 1 and 2, right of centre). *Mine:* that is the ring drawn
   under the thumb while my probe held the right side to crouch, where a real thumb covers it. Not a control. No fault.
3. **Section heads set three ways:** tracked upright caps (the pause card's MISSIONS, settings' SOUND, Details' THE
   RACE, photo's LENS), italic 900 Title Case (Progress's Missions, Daily and Cup, the garage), and the results card's
   small grey sentence case ("Next mountain", "Level 27"). ART.md 10 asks the pause card to say the missions "as the
   Progress room says them". For the main lane.
4. **The Daily's results differ by size:** Run Again has no reason line on the desk and a card for the next prize,
   while the phone keeps "Today's goal" and only the bar. *Mine:* the two sessions rode different runs (the desk's
   fifth run won gold on the Daily; the phone's did not), so the data differs; not shown to be a size fault.
5. **Watch Your Run's pause and back are icon-only round buttons** beside worded Share and Skip, and Skip wears Close's
   ×. The letterbox is pure black, so the ink pills look muddy on it. For the main lane.
6. **The title's doors lose their glyphs on the phone** (800x450), the Garage door keeping its gift glyph. The sizes
   lane's layout. For the main lane.
7. **"E Boost" merges its key into a marigold pill** where every other keycap is a separate ink pill, and puts
   marigold on an action hint. Deck3's and the hud lane's choice (425, 428); for the main lane.
8. **Rider names change slant:** the edge chip sets "Juno Vale 25 m" all in italic; the race pill, the world's tags
   and the callouts keep names upright.
9. **The place numeral flashes mint on a place change** (white otherwise). Likely the change's own flash.
10. **A third corner radius, about 10 to 12 px,** on the garage tiles, the set piece card, the "Lantern lit" card, the
    two-line fact chip, the book's lit row, the Day chips and the results' thumbnails, against "two radii (full pills
    and 18 px cards)". By eye; for the main lane to measure.
11. **The travel veil:** Gullhaven (desk) and the Old Run (phone) wear the same blue-to-tan gradient. *Mine, checked in
    the code:* `screens.css` gives a veil of its own to Pinecrest, Frostfang, Ember, Sakura, Lanternfall, the Daily
    and the Cup, but none to the Old Run, Gullhaven or Gablefall, which fall back to the base gradient (Pinecrest's,
    nearly). Round 9 had the same gap (`main` has no such rules); round 10 makes it seen more, as the veil now stands
    while a switch compiles, with its bar. Three gradients from each place's sky: a design call, for the main lane.
12. **Quiet and secondary look alike inside sheets** (Close against All Twelve, Rewards, Pick the Daily; the results'
    Garage and Photo against Home and Details). The pause card tells them apart clearly.
13. **Scroll edges:** a list's top is cut hard under a sheet's heading (half a check disc in the book, a sliver of a
    bust in The Twelve); at the foot the cue's chevron sits on the last line ("ghosts", "found."); the Control Hints
    switch pokes past the sheet's lower corner at 800x450.
14. Minor: a stray white arc on the phone's lantern disc; the phone's reward card caught mid-entry; Nessa Lumen's
    yellow near gold-white and Suki Ember's coral near vermillion; on the desk the steer lesson is bottom centre but
    crouch and boost bottom right; "IN THE AIR" on the clip straddles the picture's lower edge.

Between the sizes it found what should not differ: the doors' glyphs, the Daily's results (data, as above), the
primary's keyboard ring on the desk in some frames and not others (focus follows the last control pressed), and the
lantern's name ("Boost" on the desk, unnamed or "Lantern" on the phone).

None of these is a small fix that leaves what a screen shows alone, so I made none of them; they are for the main lane
(section 10).

## 6. D5, the blind pairs: round 9 against round 10

**The stills** (`r10-qa-stills.sh` over the round's `stills.js` with `at`): both release builds, High, 1280x720, a pool
rider replayed as the player (`?demo=0`) on a virtual clock from the page's first script, Ride at 25 s on that clock
(an equal page time), each frame the first tick at or past 600 and 1,500 m, on all eight mountains. One fresh browser
per mountain held both builds, the order alternating, each origin loaded once first. **Both builds stood on the same
tick at every metre** (1,047 and 4,055 on Pinecrest, 1,809 and 3,465 on Gablefall, and so for all eight), so the sim, the course and the
rider are the same in each pair; no console line on either build. Frames in `stills/r9/high/` and `stills/r10/high/`.

**The pairs** (`blind-pairs.mjs`, all 16, the round 10 frame on a side chosen by a seeded hash, seed 11; the key in
`keys/pairs.json`, outside the folder the critic saw). A fresh critic (opus, extra effort) was told only that each pair
is the same moment of the same race rendered twice, which differences to set aside (pose, ghosts' places, a slight
camera difference, particles, labels), and asked to prefer A, B or "same" on the picture itself.

**Round 9 picked in 0 of 16.** "Same" in 15, round 10 in 1 (pair 02, Pinecrest at 1,500 m, low confidence: "a clean
blue shadow covers the foot of the bank and spills onto the floor ... makes the wall look solid"). The bar (round 9 in
at most 1 of 3) is met. In its words on the rest: "Identical apart from petals and the label" (Sakura), "the volcano's
lava streaks and smoke plume, the orange sky, the lava sea and the snow shading match" (Ember), "the house materials,
windows, street shadow and sky match" (Gablefall). It could not zoom (it was told to run nothing), so it judged each
pair whole at 1280x720. (The scorer prints "picked the old frame" for every "same"; read with the key, round 9 was
never preferred.)

## 7. The guidelines sweep (web-design-guidelines, over every screen file this round changed)

`git diff --name-only main round-10 -- src/ui` names 65 files (8,382 lines in, 6,589 out). The skill's rules (Vercel's
Web Interface Guidelines, fetched fresh) were read against the changed hunks of all 65: the 43 code and style files by
hunk, the 22 deck files by script for the copy rules plus spot reads. The read was delegated to a fresh agent and its
faults checked by me in the code before they are listed here. Six faults and ten nits; the deck has no "..." and every
apostrophe and quote a player reads is curly.

Faults (each checked in the code):

- `src/ui/adui.ts:64` and `:81`: `checkVisibility()` without a guard. Safari before 17.4 and Chrome before 105 have no
  such method, so on an older iPhone every ad's wait throws twice: once in the pill's timer (an uncaught error in the
  console) and once as the wait ends, where the platform's busy listener catches it and logs it, and the input is not
  released after the ad. `hint.ts:296` already guards it. **Fixed** (section 9).
- `src/ui/rooms.ts:225`, `src/ui/menus.ts:279`, `src/ui/photo.ts:188`: the words on the control changed this round
  (deck2 and deck3) but the name a screen reader or voice control reads did not, so the visible words are not in the
  name (WCAG 2.5.3): "Pick the Daily" is named "Choose today's Daily", the armed Home "Quit Run?" is named "Quit this
  run? Press again...", "Save With Card" is named "Save the photo with a card of your run and your name". A voice
  control user saying the words on the button gets nothing. **Fixed** (section 9).
- `src/ui/screens.css:1078` (a phone held sideways, 430 px tall or less): the chip rules there (`.gs9-strip.is-many >
  .gs9-chip.is-sel` and its siblings) set an inset hairline `box-shadow` with more weight than the focus ring's rule,
  so a chip focused by the keyboard or the pad shows no ring, and the strip's `overflow-x: auto` would clip the ring's
  outer 7 px anyway. **Fixed** (section 9).
- `src/ui/adui.ts:64`: when a pressed offer says "Loading…", the pill (the only live region) stays silent, and the
  offer's own words sit under the inert overlay root, so a screen reader hears nothing while the game waits. Not small:
  left for the main lane (section 10).

Nits (left as they are; for the main lane or a later round):

- `src/ui/deck/details.ts:107` "{left} gifts to go" and `src/ui/deck/hud.ts:103` "{km} km": a plain space between the
  figure and its word, where 423 asked for a non-breaking one. The callout line never wraps (`white-space: nowrap`), so
  only Details can show it.
- `src/ui/deck/garage.ts:41,42,62,129`: "Buy: {n} gifts", "Confirm {n} gifts", "Fit: {n} gifts", "Light: {n} gifts" are
  buttons not in Title Case (main had "Gifts"), and `src/ui/deck/rooms.ts:27,31,124`: three block headings in sentence
  case beside Title Case siblings. Deck3's call; 425's Title Case rule reads them as headings and buttons.
- `src/ui/menus.ts:864`: the round 6 sled sheet's list still builds its English aria-label ("Trade-offs against the
  ...") in code, beside a hard-coded baseline sentence. The garage is a place now, so this sheet is rarely or never
  reached; the deck bar does not see it.
- `src/ui/hud.ts:1015`: once the boost is taught, the lantern's name says "Press E to boost" on touch and on a pad too.
- `src/ui/hud.ts:1017` (the ward's flash) and `src/ui/style.css:1946` (the hush) animate `filter`, not transform or
  opacity. The hush's comment says why (its own fades must not fight it).
- `src/ui/kit9.css:342` and its siblings: the scroll cue animates custom properties that drive a `mask-image`, a repaint
  on each scroll frame. Scroll-driven, so only while a sheet scrolls.
- `src/ui/story.css:339` (unsure): the results' foot buttons are fixed half columns with `nowrap` words and no
  ellipsis; the comments leave 3 px for "Ad · Double Gifts", so a wider system font would spill the words out of the
  pill.

Checked clean: no `transition: all`, no bare `outline: none` without a ring in its place, zoom not disabled, paste not
blocked, new motion on transform and opacity through `play()` with its reduced-motion fade, layout reads in
`hud.measure`, `hint.measure` and the title strip not interleaved with writes, tabular figures for changing numbers, new
controls with `touch-action` and 44 px targets, edge layers on the safe-area variables, live regions over the lessons,
HUD, cards and the night's beat, decorative glyphs `aria-hidden`.

## 8. The release build with `?debug`: three's shader logs

`?debug` on the release turns on three's `checkShaderErrors` (`world.ts` 506, DECISIONS 424), which prints a
program's info log as a warning, or its error, when the driver gives one. The release keeps those calls (the strings
are in the `meshes` chunk). Two runs, Chrome, ANGLE on D3D11, this laptop's Intel Arc:

- **The load lanes' release smoke** (`r10-load-smoke.js`, `?platform=mock&debug`, the lanes' 1280x720 config): a
  first visit's title and a ride, then a mid-50 save's switch to each of the eight and a ride on each. **No console
  line at all**: no shader error, no program log, no warning. Frames in `debug/`.
- **A whole session with `?debug`** (section 1's, Chrome 907x510, `debug/session/`): the first visit and its three
  runs, the garage's scene, the switch to Gablefall, photo mode, the results' town, Watch Your Run, the rooms, the
  midgame and the offer, every program the session drew compiled with the check on. **No shader error or program log.**
  Its only console lines were the first visit's 18 autoplay warnings (section 2).

## 9. The fixes, each with its hunk

Four, each small and in its own commit, none changing what a screen shows or when beyond the fault itself. Before
is the merged round (`dist/r10-qa`), after is my branch at its last fix (`dist/r10-qa-fix`), both release builds,
probed by `r10-qa-fix.js` in Chrome; frames and JSON in `fix/before/` and `fix/after/`.

**1. The ad's wait on a browser without `checkVisibility`** (51824d9). Safari before 17.4 (an iPhone that stayed on
iOS 16 or early 17) and Chrome before 105 have no `Element.checkVisibility`. Stood in for by deleting it before the
game's first script, then a mid-50 run, its results with the Double Gifts offer, the offer pressed:

- before: `pageerror: TypeError: e.checkVisibility is not a function` as the wait's pill timer fired (300 ms after the
  press), uncaught; the wait's end calls it too, where the platform's listener would log it and skip releasing the
  input.
- after: no console line at all through the offer, its wait, the ad and its answer ("Gifts Doubled",
  `fix/after/oldsafari-answer.png`); the overlay root not inert after it.

```diff
--- a/src/ui/adui.ts
+++ b/src/ui/adui.ts
@@ -63,3 +63,4 @@ export function adWait(busy: boolean): void {
       // It speaks for the midgame, whose results have gone.)
-      if (Array.from(document.querySelectorAll<HTMLElement>('[aria-busy="true"]')).some((e) => e.checkVisibility())) return;
+      // (checkVisibility is Safari 17.4's, Chrome 105's: before them a pressed offer counts as shown, as hint.ts reads it.)
+      if (Array.from(document.querySelectorAll<HTMLElement>('[aria-busy="true"]')).some((e) => e.checkVisibility?.() ?? true)) return;
       const t = layer?.querySelector('.gs-adwait-t');
@@ -80,3 +81,3 @@ export function adWait(busy: boolean): void {
     const idle = document.activeElement === null || document.activeElement === document.body;
-    if (back?.isConnected && idle && back.checkVisibility() && !back.closest('[inert]')) back.focus({ preventScroll: true });
+    if (back?.isConnected && idle && (back.checkVisibility?.() ?? back.getClientRects().length > 0) && !back.closest('[inert]')) back.focus({ preventScroll: true });
   }
```

**2. Three controls named by their own words** (9992de3). The name a screen reader or voice control reads now starts
with the words on the button (WCAG 2.5.3); nothing on screen changes.

- before: "Pick the Daily" named "Choose today's Daily"; the armed Home "Quit Run?" named "Quit this run? Press again to
  leave with no results."; "Save With Card" named "Save the photo with a card of your run and your name". (The Cup's
  and the Trial's Pick were not on screen in the probe; they share the rule.)
- after: each name starts with its words: "Pick the Daily for today" (and "Pick the Cup for this week", "Pick the
  Trial for this week"), "Quit Run? Press again to leave with no results.", "Save With Card: your run and your name
  on the photo" (`fix/after/fix.json`, `names-*.png`).

```diff
--- a/src/ui/deck/pause.ts
+++ b/src/ui/deck/pause.ts
@@ -11,3 +11,3 @@ export const PAUSE = {
   'pause.quit': 'Quit Run?',
-  'pause.quitAria': 'Quit this run? Press again to leave with no results.',
+  'pause.quitAria': 'Quit Run? Press again to leave with no results.',
   'pause.missions.head': 'Missions',
--- a/src/ui/deck/photo.ts
+++ b/src/ui/deck/photo.ts
@@ -18,3 +18,3 @@ export const PHOTO = {
   'photo.card': 'Save With Card',
-  'photo.cardAria': 'Save the photo with a card of your run and your name',
+  'photo.cardAria': 'Save With Card: your run and your name on the photo',
   // ---- the help: what moves the view
--- a/src/ui/deck/rooms.ts
+++ b/src/ui/deck/rooms.ts
@@ -18,5 +18,5 @@ export const ROOMS = {
   'rooms.pick.trial': 'Pick the Trial',
-  'rooms.choose.daily': 'Choose today’s Daily',
-  'rooms.choose.cup': 'Choose this week’s Cup',
-  'rooms.choose.trial': 'Choose this week’s Trial',
+  'rooms.choose.daily': 'Pick the Daily for today',
+  'rooms.choose.cup': 'Pick the Cup for this week',
+  'rooms.choose.trial': 'Pick the Trial for this week',
   'rooms.medal.1': 'Bronze',
```

**3. A minor callout's points at 12 px** (467e208). At the HUD's smallest unit (14 px: 907x510, 800x450, a phone), a
minor line is 1.05 em and its points 0.8 of that.

- before: "+150" and "+120" at 11.8 px in run 1 of three sessions at 907x510 (`matrix/chrome-907/chrome-907-first-run1-5s.png`, "Drift
  +150"); a minor line built in the HUD's slot reads 14.7 px and its points 11.76 px (`fix/before/callout.png`).
- after: the built line's points read 12 px; a first visit on the fixed build at 907x510 showed "+150" and "+120" in
  run 1 with no type under 12 px anywhere in the session (`fix/after-session/chrome-907/chrome-907-first-run1-5s.png`).

```diff
--- a/src/ui/style.css
+++ b/src/ui/style.css
@@ -1997,3 +1997,4 @@
 .gs-call-pts {
-  font-size: 0.8em;
+  /* (Round 10, the qa lane: a minor line's points at the HUD's smallest unit, 14 px, were 11.8 px, under the floor.) */
+  font-size: max(12px, 0.8em);
   font-variant-numeric: tabular-nums;
```

**4. The chips' focus ring on a phone held sideways** (46ab08a, then cf35d02). At 844x390 (any landscape frame 430 px tall or less)
the strip's rules gave every chip an inset hairline that outweighed the ring's rule, and the strip clips outside a chip.

- before: the pad's mark on Ember and the keyboard's focus on Pinecrest (`:focus-visible` true) both computed
  `box-shadow: rgba(245, 243, 255, 0.1) 0px 0px 0px 1px inset` and no outline: no ring
  (`fix/before/chipfocus-key.png`).
- after: both draw the ring, ink, off-white and ink inward, whole round the chip and over its sky
  (`fix/after/chipfocus-key.png`, `chipfocus-pad.png`). A first try (46ab08a) drew it as an outline, which the sky,
  positioned, painted over in its top half; the follow-up (cf35d02) draws it on a layer over the chip. The hunk below is
  the two together.

```diff
--- a/src/ui/screens.css
+++ b/src/ui/screens.css
@@ -1096,2 +1096,16 @@
 
+  /* (Round 10, the qa lane: the keyboard's and the pad's ring, the focus ring's ink, off-white and ink drawn inward on a
+     layer over the chip's sky. The hairline above outweighs the ring's own rule, the strip clips anything outside a
+     chip, and the sky, positioned, paints over an outline.) */
+  .gs-ui .gs9-strip > .gs9-chip:focus-visible::after,
+  .gs-ui .gs9-strip > .gs9-chip.gs-pad-focus::after {
+    content: '';
+    position: absolute;
+    inset: 0;
+    z-index: 1;
+    border-radius: inherit;
+    box-shadow: inset 0 0 0 2px var(--c-ink), inset 0 0 0 4px var(--c-text), inset 0 0 0 6px var(--c-ink);
+    pointer-events: none;
+  }
+
   .gs9-ride {
```

**Not fixed, and why:** the autoplay warnings (a decision of 415's, section 10), Backspace on the pause card (by
design), the family test's list (each changes what a screen shows), the veils of the three round 9 mountains (new
colours are a design call), the two missing non-breaking spaces (no frame of mine shows them: the callout line never
wraps, and Details' "gifts to go" line was not in any Details I shot; deck2's pass, for the main lane).

**The suite** on my branch at its last commit of code (cf35d02), in the heavy slot: `npx vitest run --maxWorkers=3`,
132 files, 2,345 tests passed (`shots/r10/qa/vitest-final.txt`; the same before the ring's follow-up, `vitest.txt`);
`npx tsc --noEmit -p .` clean.

## 10. What the main lane must decide

1. **The first visit's autoplay warnings** (section 2). Eighteen console warnings on most first visits, in Chrome and
   Edge, from the early AudioContext (415). The brief's bar is no console error or warning anywhere; CrazyGames' rule
   names errors. The load lane's own remedy is one line: drop the `earlyContext()` call in `AudioEngine.prepare()`
   (`engine.ts`), and the first press opens the audio device again (40 to 490 ms on this laptop; the click bar is 0.25 s
   at 1x). I did not make it: it reverses a decision of 415 and moves a timing bar. Whether CrazyGames' frame lets the
   context run (an iframe allowed to autoplay, after the player's press on the portal's own page) only their QA tool
   can say.
2. **Backspace on the pause card.** It does nothing there, by design since round 9 (P, Start and Resume resume). The
   brief lists pause among what Backspace closes; nothing relies on Escape either way. Making Backspace resume is one
   line in `ui.ts` `back()` or the app's key handler, and a change to what the key does, so it is yours.
3. **The midgame's count of runs** (section 1): only a Run Again ends a run for the pacing, so a player who goes Home
   between runs meets the first midgame later than "after 3 runs". Harmless to the player; 419's wording or the code.
4. **The family test's list** (section 5), the larger ones: the pressed offer's dimmed "AD Loading…" pill and the AD tag
   that reads as a keycap; three styles of section head; the three round 9 mountains' travel veils (none of their own,
   the base gradient); Watch Your Run's icon-only round buttons; the title doors' glyphs gone on a phone; a third corner
   radius on tiles and small cards; "E Boost" in marigold.
5. **The fuller spray at 144 Hz** (section 4): the snow spray caps its ask at two a frame. A render lane's fix.
6. **The ad's wait for a screen reader** (section 7): the pill never speaks while a pressed offer says "Loading…" under
   the inert root.
7. **Text for ART.md 10, if wanted:** "The pause card is closed by P, Start or its Resume, not by Backspace" (if 2 stays
   as built), and the three veil gradients once chosen.

## 11. What needs a person

- **Safari.** WebKit is not installed here and needs the owner's word to download. What it would check: the AudioContext
  on an iPhone after an interruption (cg's open item), the sideways chip row's first open (fixed by load3 in code, unseen),
  the scroll cue's static fade before Safari 26, `checkVisibility` before Safari 17.4 (stood in for here by taking it away
  in Chrome; section 9), and the safe-area insets for real.
- **A real phone** held sideways and upright, by thumb: the insets, the touch rings, the lessons beside the thumbs, the
  sound after a call, the CrazyGames app's fullscreen.
- **A low-end device:** every figure here is this laptop's Intel Arc, shared, often on battery. At 1920x1080 the auto
  tier stepped to Low after one run in Edge and raised a veil over the title in Chrome; a cheaper GPU will meet that
  more.
- **CrazyGames' QA tool and their iframe:** the real SDK (not the mock) in their frame, a real Basic Launch, a real ad's
  timing and cooldown, a real ad blocker, whether their frame lets the early AudioContext run without its warning, and
  their console reading of a first visit.
- **A 144 or 165 Hz screen:** the sim and the HUD are proven the same by the clock; how the picture looks at speed, the
  spray above included, needs eyes on one.
