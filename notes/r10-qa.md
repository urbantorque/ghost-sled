# Round 10: the qa lane (CrazyGames' QA as they run it, the family test, round 9 against round 10)

Written as I went. What the main lane must decide and what needs a person are at the end.

## The job

My brief is `notes/r10-briefs/qa.md`: milestone 3's D5 and milestone 4's QA, on the whole round merged (c2511b8, every
lane in, DECISIONS 409 to 428). The game passes CrazyGames' QA as they run it, and round 10 reads as one family that
beats round 9.

## Builds and method

- **Round 10** is my branch, `r10-qa`, cut at c6ed21f (c2511b8 and the brief). Release build `dist/r10-qa`, served by
  `vite preview` on 4935.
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

Nine sessions, 38 screens each, every one shot and audited, every frame of the 907x510, 800x450 and 844x390 sessions
looked at by me as well as by the audit (and the 1920 and 1080 frames where the audit flagged something). Each session
is a first visit, three runs back to back, Home and each room and the garage, then a mid-50 save's switch, a run with
pause, settings and photo, the results with Details and Watch Your Run, the rooms, a book, The Twelve, settings, the
garage and a shelf, then the midgame and the Double Gifts offer on the mock platform, pressed and answered.

| browser, size, input | what failed |
|---|---|
| Chrome 907x510, keys and mouse | the console (section 2); a minor callout's points at 11.8 px ("Drift +150", run 1), **fixed** |
| Chrome 1920x1080, keys and mouse | the console; the switch: my press on a chip landed under a veil the auto tier raised on the title (below), so the session rode Ember; run again in `matrix2/` |
| Chrome 800x450, touch | the console |
| Chrome 1080x607, touch | the console |
| Edge 907x510, keys and mouse | the console; the callout's points at 11.8 px twice ("+150", "+120"), **fixed** |
| Edge 1920x1080, keys and mouse | nothing (no console line: the sound's context was made after the first press, below) |
| Edge 800x450, touch | the console |
| Edge 1080x607, touch | the console |
| Chrome 844x390 at DPR 2, touch, an iPhone's insets (section 3) | the console |

Everything else held at every size in both browsers:

- **No type under 12 px** but the callout's points above; **no touch target under 44 px** on any touch screen; no
  words cut; no control out of sight; the primary in sight on every screen that has one.
- **Words over words:** the audit flagged the travel veil at five sessions. I looked at each: the place's name in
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
  ad; never two starts or two stops in a row; `happytime` once a mountain opened (run 2 of a first visit) and on a
  mid-50 save's first finish on a mountain; `reportGameCompletedPercentage` 0, then 1 after the run that opened
  Frostfang, then 31 to 33 on the mid-50 save (forward only, whole numbers). `requestAd midgame` on Run Again once
  three runs and 3 minutes had passed, `adStarted` and `adFinished`, the next run starting after it; `requestAd
  rewarded` on Double Gifts, paid on `adFinished` ("Gifts Doubled" in the answer's frame from the third session on).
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

**Not clean.** Every first visit printed Chrome's autoplay warning 18 times before the first press, in Chrome and in
Edge, at every size (8 sessions of 9):

> The AudioContext was not allowed to start. It must be resumed (or created) after a user gesture on the page.

Nothing else, in any session: no error, no page error, no failed request, no other warning, from the first load to the
last answer, over nine sessions of five minutes. The mid-50 loads, which came after a press on the same origin, printed
none (Chrome lets an origin the player has pressed on start its sound).

**Where it comes from:** the load lane's early context (`engine.ts` `earlyContext()` in `prepare()`, DECISIONS 415),
made in the idle time once the title is up so the first tap only resumes it. 415 kept it on the load lane's word that
"a real Chrome prints one warning for it" and that "headless prints none". Both were read with the lanes' configs,
which carry `--autoplay-policy=no-user-gesture-required`; without that switch headless Chrome and Edge print it as a
real one does, and **18 times, not once**. Edge 1920x1080, the one clean first visit, pressed Ride before the idle
time came (its title took longer), so no early context was made. Section 9 has what makes the 18 and round 9's figure.

## 3. A full session on a phone held sideways

`land844` as the sizes lane made it (844x390 at DPR 2, touch, a Pixel user agent), with an iPhone held sideways's
insets through Chrome's own override (47 px left and right, 21 px at the foot; read back by the page as `0px 47px 21px
47px`), in Chrome, by touch only: the whole session of section 1, so more than the brief asks (a first visit through
three runs, every room, the garage, then the mid-50 save's switch to Gablefall, pause, photo, Details, the reel, the
rooms, the garage, the midgame and the offer). Frames in `matrix/chrome-land844/`; I looked at every one.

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
  why, and it is the one thing I would name: three emitters add their ask per second but **cap it at two a frame and
  drop what is over** (`world.ts` the spray, `moments.ts` the rail sparks and the wall spray: `acc += rate * dt * 60`,
  then `Math.min(2, acc)` and `acc = 0`). At 60 Hz a heavy ask is cut at two a frame; at 144 Hz it never reaches the
  cap. The gifts' glint (`world.ts` `glintAcc = 0` once over 0.06 s, not `-= 0.06`) flashes 15 times a second at 60
  Hz and about 16.5 at 165. A player alone would not see either; side by side, a 165 Hz screen throws a fuller spray in
  a big moment. A render fix (keep the remainder, cap by time), not mine.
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
- **What would differ on a real 144 Hz screen,** named: the fuller spray in a big moment (above). Nothing else in the
  picture or the HUD runs at a different speed by the code or by these runs. How it looks needs eyes on a fast screen.

## 8. The release build with `?debug`: three's shader logs

`?debug` on the release turns on three's `checkShaderErrors` (`world.ts` 506, DECISIONS 424), which prints a
program's info log as a warning, or its error, when the driver gives one. The release keeps those calls (the strings
are in the `meshes` chunk). Two runs, Chrome, ANGLE on D3D11, this laptop's Intel Arc:

- **The load lanes' release smoke** (`r10-load-smoke.js`, `?platform=mock&debug`, the lanes' 1280x720 config): a
  first visit's title and a ride, then a mid-50 save's switch to each of the eight and a ride on each. **No console
  line at all**: no shader error, no program log, no warning. Frames in `debug/`.
- **A whole session with `?debug`** (section 1's, Chrome 907x510): see below.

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
