# Round 10, the sizes lane (milestone 3's D4): every screen at CrazyGames' sizes

Status: done for wave B. Every screen at 907x510, 800x450 (touch), 1080x607 (touch), 1920x1080, 1280x720, 821x462 and
the 390x844 phone (touch) shot before and after: no screen with words cut, overlapping or out of their box, no type
under 12 px and no control under 44 px where touch is on, at any size the brief names (section 4; the phone garage's
third tile is a rim by design). Backspace closes every surface at every size. Two fresh critics read 800x450 and
907x510 (6.7 and 6.9, then 6.6 and 6.9; their worst faults are outside layout, section 5). CSS only, in eleven sheets.
Green: `npx tsc --noEmit -p .` clean, and the full suite (heavy slot, `--maxWorkers=3`) 129 files, 2,274 passed, 4
expected failures.

Second pass (DECISIONS 423; sections 13 to 21): done. A phone held sideways (844x390 with an iPhone's insets, 740x360)
has its own title step and every screen was shot there; the sheets' fold has a scroll cue that shows only while there
is more; 1080x607, 1920x1080, 1280x720 and 821x462 were shot again, on the branch with round-10 merged in. One fault
left, at 844x390 only: the answered offer's card, which DECISIONS 423's change in results.ts removes (section 19).

The job (`notes/r10-briefs/sizes.md`): every screen reads and works at DPR 1 at 907x510, 800x450, 1080x607 and
1920x1080, and at ours (1280x720 and the 390x844 phone), by keys, mouse and touch. Nothing cut off, overlapping or out
of its box; no type under 12 px; no touch target under 44 px where touch is on; nothing relies on Escape.

## 1. How it is measured

- `scripts/playtest/r10-sizes.js` (new): every screen on a save fixture, each audited as the play lane's `r10-play.js`
  audits one (its words, type under 12 px, words cut or clipped, words overlapping, the controls and their boxes, the
  primary in view), with checks added:
  - words that leave their box (a pill, a button, a card);
  - two controls that cross, a control laid over words not its own, anything laid over the title's logo;
  - how near each control stands to the screen's edges.
  Backspace is pressed on every surface and what was on top before and after is kept. Its report has the play lane's
  shape, so `r10-play-bars.mjs` reads it too. Parts: `screens` (the title, both rooms and every view pushed in them, the
  books and an album page, a mountain's board, the garage and each shelf, settings, a run's HUD, the pause card,
  settings over it, photo mode, the results with the ad offer, Details, the reel, the offer pressed and answered, a
  second results with the ad blocker's line), `notices` (an offer whose ad breaks, its toast, the wait while a midgame
  is asked for) and `moments` (a ride shot when the fold, the hush and "behind you" show). An optional `safe` gives the
  page an iPhone's safe-area insets through Chrome's own override.
- `scripts/playtest/r10-sizes.sh`: one hold of the browser slot for many sizes, one browser at a time.
- `scripts/playtest/r10-sizes-table.mjs`: the faults as a table a size, a row a screen.
- `scripts/playtest/r10-play.js` (the play lane's, unchanged) for the first ride and its results at each size, read by
  `r10-play-bars.mjs`.
- Frames and raw JSON in the main checkout's `shots/r10/sizes/` (`before/`, `after/`).
- **The before** is the round's base for this lane, `round-10` at d43db23, served from a copy of that commit on this
  lane's port (`git archive d43db23` into the lane's scratch folder, `node_modules` a junction to the main checkout's),
  so the lane could edit while the before captures queued for the browser slot.

## 2. Before: each screen at each size (`round-10` at d43db23)

Captured on 30 November with the lane's scripts (`shots/r10/sizes/before/`, `table.md` and `faults.json` there). Seen:
I looked at the frames of every screen at 800x450, 907x510 and the phone, and at the title, results, garage, medals,
almanac and HUD at 1080x607, 1920x1080 and 1280x720. Script: the counts. Saves: fresh (the first ride and its results,
the first title), mid-5 (907x510, 800x450, the phone) and mid-50 (every size).

| Screen | 907x510 (keys) | 800x450 (touch) | 1080x607 (touch) | 1920x1080 | 1280x720 | 390x844 phone (touch) |
| --- | --- | --- | --- | --- | --- | --- |
| Title | 11 px: Ride's Space, the picked chip's best, the doors' lines ("13-day streak", "90 gifts") | **the two rows of chips over the logo's lower half** (mid-5 and mid-50, seen); the doors in two rows; 11 px as 907; the hour's halves 36 px and the mirror 42 px tall | 11 px as 907; hour 36, mirror 42 | none | 11 px (Space 11.3) | the chips' names 11 px (all eight); the doors' lines 11 px; hour 36, mirror 42 |
| Daily room | the seven days 11 px | the same | the same | none | the same | the same |
| Progress, league, album, album page, board | none | none | none | none | none | none |
| Medals | "Stages", "Run", "Locked" 11 px | the same | the same | none | the same, and each row's name and its line touch (line height 1: 8 rows) | the same as 907 |
| The Twelve | "Beaten", "Next", "Locked" 11 px | the same | the same | none | the same | the same |
| Almanac | none | its Ride buttons 36 px tall | the same | none | none | the same |
| Garage | **the sixth shelf, Sounds, out of sight** at the end of a scrolling row | **Sounds cut to "So"**; the six shelves and Town Lanterns 36 px tall | Sounds cut; tabs 36 px | none | none | the shelves 36 px tall; the third tile's rim (by design, ART.md 10) |
| Settings (title and pause) | none | the quality pills 36 px tall | the same | none | none | the same |
| Pause card | Settings, Photo and Home in three 80 px thirds: "Settings" against its edge, its glyph out of the pill (seen) | the same (seen) | none | none | none | none |
| Photo mode | **"26 mm" ran into "Tilt"**, the two sliders about 110 px wide, Grid's box over "Level" | the same, sliders 65 px wide and 30 px tall | the sliders 30 px tall | none | none | the sliders 30 px tall |
| HUD (a run at 6 s) | none | the race pill's "m" 11.5 px | none | none | none | "m" 11.5 px |
| Results | **the 2 by 2 did not line up**; the offer's box shrank to "Ad Loading…" and Photo grew (seen) | the same | the same | the same (seen) | the same | the same; the bottom row 12 px from the screen's edge |
| Details | none | none | none | none | none | none |
| The reel | its shot's small word ("In the air") 11 px | the same | the same | none | 11.9 px | none |
| Ad notices | **"No ad right now" over "Pip Thistle beaten"** at the top of the results (seen); after the broken ad the Garage joins the foot, which grows a row | the same | not shot | not shot | not shot | not shot |
| Backspace | closed every surface (the album page's close was miscounted: its sheet keeps the album's heading) | every surface | every surface | every surface | every surface | every surface |

Read with care:
- The touch lantern's word under its round button ("Boost") counts as leaving its box: it is drawn there by design
  (ART.md 10, the hud lane). So is the phone garage's third tile, a rim under the fade.
- In a run and on the pause card Backspace does nothing, by design (P and the pause button; the cg lane's table).
- The first lane's lessons on touch did not overlap at 800x450, 1080x607 or on the phone: steer's check leaves over the
  left thumb as "Hold to crouch" comes over the right (five samples at 1.9 to 2.7 s), and the jump's check leaves alone.
  A translucent disc behind "Release to jump" in the 800x450 frame at 9 s is the game's touch mark under the capture's
  held finger, not a lesson.
- The console was clean in every job (0 errors over 16 jobs).

## 3. What changed, for a player

Layout and type size only: no word, no rule of what a screen shows or when, no file under `src/game`, `src/sim` or
`src/bot`. CSS alone, in eleven sheets.

- **No type under 12 px.** The smallest step of the type scale (`--fs-xs`, a tag or a keycap) is 12 px at least, not
  11: the title's best and door lines, the Daily room's days, the medal wall's legend, The Twelve's "Beaten" and
  "Next". The keycaps (`.gs-kbd`, Ride's Space), the race pill's unit and words, the reel's shot word, the lessons'
  keycaps and the phone title's chip names and door lines are 12 px at least too.
- **Every control a thumb presses is 44 px tall where touch is on** (`pointer: coarse`): the hour's halves and the
  mirror under Ride, the garage's shelves and chips, the smaller secondary in a row (the Almanac's Ride, Town Lanterns,
  Watch), settings' quality pills, photo mode's two sliders. A mouse keeps the old sizes.
- **The title at 800x450 and 821x462** (a frame 480 px tall or less): the logo a step smaller (8.5 vmin, 32 to 46 px),
  the chips 52 px tall, two gaps tighter, so the chips stand under the logo, an iPhone's 21 px home bar inset included;
  under 900 px wide on a short frame the four doors keep one row by their words (their glyphs come back on a wider
  frame; the Garage door keeps its gifts' glyph). On any frame 520 px tall or less (907x510) the logo is a step smaller
  too (11 vmin), so its runner no longer stands 10 px over the chips.
- **The phone's title chips** are four equal to a row up to 430 px wide (round 9 had that under 390 only): at 12 px
  "Lanternfall" no longer fits a fifth of a 390 px phone. The picked chip keeps its ring and heavier name, and its best
  stands under Ride as before.
- **The garage's six shelves are two rows of three where one row does not fit** (a desk under 1366 px wide, a phone held
  upright under 390 px), every one in sight; from 1366 px and on a 390 px phone the one row stays as it was. On a short
  frame the strip of pieces keeps one whole row in sight.
- **The results' column is a step wider** at 800x450 to 1080x607 (380 px on a short frame, 35vw otherwise), so the
  offer's glyph, its Ad tag and "Double Gifts" keep room in half a row. Run Again's and Ride's reasons have 6 px above
  and below and balance their two lines; the place's fact balances its two lines.
- **The results' buttons are two equal columns.** The 2 by 2 lines up at every size, and the offer's box keeps its
  width when its words change ("Loading…", "Gifts Doubled", "No Ad Ready"). An odd count gives the first button (the
  offer or the garage) the row; the ad blocker's line has its own row.
- **A toast over the results stands clear of every word:** on a screen held sideways at the foot of the place's side,
  on the snow under the rider (the other side for a mirrored run); held upright under the place and the time.
- **The pause card's three buttons** are each as wide as their words at least; where three do not fit, Home takes its
  own row.
- **Photo mode on a frame up to 1000 px wide** gives the lens and the tilt a row of their own over the buttons.
- **The medal wall's rows** keep a little air between a mountain's name and its line.
- **The ad blocker's line** is at body size (14 px), not the quiet 12.

## 4. After: each screen at each size (this branch)

Captured on 30 November with the same scripts (`shots/r10/sizes/after/`, `table.md`, `faults.json` and `bars.txt`
there): every size's first ride, a mid-50 ride for the bars, every screen at mid-5 and mid-50, the ad's notices, the
HUD's moments, and the safe-area insets at 800x450 and on the phone. The critic sizes (800x450, 907x510) and the
phone's screens were shot again after the critic's fixes; 1080x607, 1920x1080, 1280x720 and 821x462 before the last of
them (the wraps, the reasons' padding, the shelves' rows at 1366 px), which change no fault the audit counts. Seen: the
frames of every screen at 800x450, 907x510 and the phone, and the title, results, garage, photo mode, pause, medals,
Almanac and notices at 1080x607, 1920x1080, 1280x720 and 821x462.

| Screen | 907x510 (keys) | 800x450 (touch) | 1080x607 (touch) | 1920x1080 | 1280x720 | 390x844 phone (touch) |
| --- | --- | --- | --- | --- | --- | --- |
| Title | none | none: the logo whole, the chips under it, the doors one row by their words; hour, mirror 44 px | none (the doors wrap to two rows; the column has the height) | none | none | none: four equal chips a row, names 12 px |
| Daily room, Progress, league, The Twelve, medals, board, Almanac, album, album page | none | none (the Almanac's Ride 44 px) | none | none | none (the medal rows' lines apart) | none |
| Garage | none: two rows of three shelves, all six in sight | none: shelves 44 px, one row of pieces always whole | none | none | none | none: one row of six, 44 px |
| Settings (title and pause) | none | none: quality pills 44 px | none | none | none | none |
| Pause card | none: Home on its own row | none | none | none | none | none |
| Photo mode | none: the lens and tilt on their own row | none: and the sliders 44 px tall | none | none | none | none |
| HUD (6 s, and the moments) | none | none: the race pill's unit 12 px | none | none | none | none |
| Results, its offer and its answers | none: two equal columns, the offer's box steady | none | none | none | none | none |
| Details, the reel | none | none: the reel's shot word 12 px | none | none | none | none |
| Ad notices | none: the toast on the snow under the rider | none | none | none (the travel veil's words caught mid-slide by the audit in one frame) | none | none: the toast under the place and the time |
| Backspace | every surface | every surface | every surface | every surface | every surface | every surface |
| Console | clean | clean | clean | clean | clean | clean |

Touch targets under 44 px where touch is on (the play bars' count over every control on every screen shot): 800x450
109 of 368 before, 0 of 534 after; 1080x607 70 of 252, 0 of 430; the phone 123 of 352, 0 of 532. A mouse keeps its 36 px pills (907x510, 821x462, 1280x720 and 1920x1080 count them, by
design).

## 5. The critics

How they ran: a fresh general-purpose agent (opus, extra effort) each round, given only a folder of frames numbered in
the order a player meets them (`a-` at 800x450 by touch, `b-` at 907x510 by mouse and keys), a one-line list of what
moment each frame is ("the title after about 50 runs", "the same results, a moment after pressing the button with AD on
it") and a neutral question: as a player who has just found the game on CrazyGames, for each frame what it is for and
what you would press, what you cannot read, what is hard to press, what looks broken, crowded or out of line, a score;
then the five worst problems. It was not told what changed, what the lane is for, or anything about the game.

**Round 1** (`shots/r10/sizes/critic1/`, the after captures before the critic's fixes; 56 frames). Mean 6.7 at
800x450, 6.9 at 907x510. Its five worst, and what came of each:

1. "On the phone there is no way to start the Daily from the Daily room" (a-07 against b-07). **Not a layout fault:**
   the capture opened the room before the Daily's field had loaded, and a block whose field is not in shows no button
   (ART.md 10, "nothing loading is shown"). The before capture at 800x450 has the Choose button.
2. Pressing the AD button turns the scene behind the results dark red, which "looks like a crash"; the wait before a
   midgame has nothing to press (a-23, b-23, a-29, b-29). **Not this lane's:** the cg lane's wait (the UI blocked from
   the ask to the end, the ad's own 15 s cap). For the main lane.
3. The phone's first screen is flat navy (a-01). **A capture artefact:** a fresh headless browser's first visit, its
   world still compiling (the smooth2 lane's wait; the title answers before the picture comes).
4. White text on pale snow: the title's quiet line, the ad blocker's line, photo mode's help, the locked chips' names.
   Each wears the ink halo (ART.md 10's scene text); I looked again and they read. **Done:** the ad blocker's line is
   at body size now (it was the quiet 12 px size).
5. Words breaking badly: "11 of / 12 down." in the results' fact, "perfectly." alone and tight to Run Again's edge,
   single words alone on a sheet's last line. **Done:** the fact's two lines balance, Run Again's and Ride's reasons
   balance and have 6 px of room above and below. (A no-orphan wrap on every sheet came and went: round 2 below.) The
   figure and its word should also be held by a non-breaking space in the
   deck (for deck2, section 8).

Also said, and what came of it: the logo's runner 10 px over the chips at 907x510 (done: the logo a step smaller on a
frame 520 px tall or less); the results' card jumping up about 50 px after the ad (the garage joins the foot once an
offer is answered: the first lane's rule, for the main lane, section 9); "✓ No Ad Ready" with a success tick (the cg
lane's glyph); the reel's "watch again" arrow read as Back; my time against the field's in Details (the capture carries
the rider to the line); every found sticker's painted card (the fixture keeps no frames); a ghost's tag over "Release
to jump" at 907x510 (the canvas labels and the lessons: the hud and first lanes'); the translucent disc behind
"Release to jump" at 800x450 (the capture's held finger).

**Round 2** (`shots/r10/sizes/critic2/`, a fresh critic, the same question, 57 frames shot after round 1's fixes). Mean
6.6 at 800x450, 6.9 at 907x510: the same as round 1, because its worst are outside layout or by design. Its five
worst, and what came of each:

1. "Panels cut content off at the bottom or under the header with no scroll cue" (settings' last toggle at 800x450, a
   room's last button, the medal wall's last row, a sliver of the garage's next row of pieces). **By design so far:** a
   sheet's body scrolls and fades at its edges (ART.md 10, round 9 U4), and the fold is where a row is half in sight.
   Both critics read it as cut off; a stronger scroll cue is a design call for the main lane (section 9).
2. The ad's wait and "✓ No Ad Ready" (the cg lane's; section 9), and Run Again leading to "Loading the ad…".
3. The HUD's canvas tags piled on the gate icons at 907x510 (the hud lane's labels), the capture's finger mark behind
   "Release to jump", the small "▲2" by the place (12 px; the hud lane's design).
4. The phone's first title with no picture (the capture's cold first visit) and the album's painted cards (the
   fixture).
5. **Layout:** the title's two rows of chips do not line up (the picked chip is twice as wide in its row and both rows
   end on one edge: ART.md 10, round 9's design, left as it is); and **figures split from their words**: "The Twelve:
   10 / of 12 beaten", "12 of / 13 stars". **Done:** those two came from this lane's own no-orphan wrap on the sheets
   (`text-wrap: pretty`, and `balance` on block headings), which moved a figure to dodge a lone last word. It is taken
   out (5bab1ec) and the lines wrap as before ("10 of 12 / beaten"). The real fix is the deck's non-breaking space
   inside "{n} of {m}" (section 8).

Also said: the phone's bottom row 13 px from the edge without insets (section 10), the reel's unlabelled back arrow and
its small shot word, the race times the capture's carry makes.

## 6. The web-design-guidelines check (every sheet this lane changed)

Run against Vercel's Web Interface Guidelines, fetched fresh (`command.md`), over the ten sheets' hunks:
`tokens.css`, `style.css`, `screens.css`, `kit9.css`, `story.css`, `garage.css`, `photo.css`, `adui.css`, `hint.css`,
`reel.css`, `rooms.css`.

- Passing: touch targets 44 px under a coarse pointer, and the controls already carry `touch-action: manipulation` and
  their tap highlight; no `transition: all`, no new motion (nothing to honour under reduced motion); no outline removed;
  every edge of a moved surface (the results' toasts, the garage's strip) sits on the safe-area gutters (`--sb`,
  `--sl`, `--sr`); `text-wrap: balance` on the short two-line fact and reasons (a no-orphan wrap on running lines was tried and taken out:
  without non-breaking spaces in the deck it split figures from their words); grid over
  measurement for the results' foot and the garage's shelves (`min-width: 0` on the grid's children); the doors whose
  glyph drops keep their words, so no control is left icon-only; the photo sliders keep their labels (`for`).
- Noted, not changed: the results' foot labels do not wrap or truncate (`white-space: nowrap` in a half-row cell). Each
  fits with room (section 8); a longer word would run out of its pill, and the lane's audit would flag it. A truncation
  guard (`overflow: hidden` on the label) would clip the descenders of a line set at line height 1, so it was tried and
  taken out.
- Outside the lane's files: `index.html`'s viewport has `maximum-scale=1, user-scalable=no`, which the guidelines list as
  an anti-pattern (zoom disabled). For a game in CrazyGames' frame a pinch must steer, not zoom, so it is left as built.

## 7. Escape, the lessons on touch, and the HUD's last fixes at every size

- **Backspace closed every surface at every size,** after as before: each room, each view pushed in a room (the
  league, The Twelve, medals, a mountain's board, the Almanac, the album and an album page), the garage, settings from
  the title and from the pause card, photo mode, Details and the reel (the key checks in each `screens` job; the pause
  card and a run answer P and the pause button by design). Escape is never needed.
- **The lessons on touch do not overlap** at 800x450, 1080x607 or on the phone, before or after: at most two lesson
  layers at once (5 to 7 samples a first ride), steer's check leaving over the left thumb while "Hold to crouch" comes
  over the right; upright, the two hang from opposite edges 16 px apart (seen, `phone-run1-03s.png`). On a phone
  narrower than 390 px they would close up: not shot.
- **"Behind you"** shows in the race pill from the first second of every size's first ride ("Old Wren 2 m behind you",
  51 to 62 samples a ride; its unit 12 px now, 11.5 before), seen at 800x450 and on the phone.
- **The hush** (the combo at half in the air, nothing new) was shot twice at every size in a mid-50 ride: the combo
  stays readable at half, and nothing else fades.
- **The fold** (a repeat folded into the callout line, kept no longer than 1.8 s) **was not shot.** No ride folded a line
  in any capture (eleven rides at seven sizes), and a fold made by saying one line twice through the game's own callout
  call did not come up either (in the air the line waited under a combo's pay line; `moment-fold-made` frames show
  none). What the play bars read: at most one callout line at a time in every ride at every size, and the longest a
  line stayed, its exit fade included, 1.4 to 2.2 s (the 2.0 to 2.2 s ones are a 1.8 s line and its fade, sampled every
  200 ms). The hud lane's tests hold the fold's 1.8 s.

- **Round 9's screen bars hold** on this branch (`r9-truth.js` through `r9-truth.sh` on the desk and the phone: the titles fresh, mid-5
  and mid-50 with the Cup and the Daily picked, the first results and Details, every mid-50 sheet; read by
  `r9-screenbars.ts`, raw in `shots/r10/sizes/r9truth/`): the title at run 50 37 words on the desk and 36 on the phone (bar
  40, met), the first results 34 and 33 (bar 35, met); one primary on the title, the results, Details, pause and photo, and none styled like one; no bare
  figure; Escape and the pad's B close every sheet (the pause card answers P, as built). The rooms and sheets carry no
  primary by design, as in round 9. `tests/r9screens.test.ts` is green in the suite. No word changed, so the counts are
  the deck's.

## 8. Lines that do not fit, or barely: for deck2 (the words are deck2's; nothing here rewrites one)

- **Figures split from their words** wherever a line wraps: "Suki Ember beaten. 11 of / 12 down." (the results' fact at
  907x510), "The Twelve: 10 of 12 / beaten" (Progress at 800x450), "…on its ladder, 12 of 13 / stars" (medals at
  800x450; with a no-orphan wrap these became "10 / of 12" and "12 of / 13"). The fact now balances its two lines, but
  each "{n} of {m}" and "{n} {unit}" should be held by non-breaking spaces in the deck (the voice's own rule: "Every
  figure keeps its word, joined by a non-breaking space"); then the sheets can take a no-orphan wrap.
- **The title's four doors at 800x450 and 821x462** keep one row by their words alone (their glyphs drop on a frame
  under 900 px wide and 520 px tall). "Daily and Cup" with its line "13-day streak" is the widest; the row has about
  50 px to spare at 800x450. A longer door name or a longer line under a door would wrap the doors to two rows, and two
  rows do not fit under the column there.
- **The results' offer** ("Ad" tag, "Double Gifts") stands in half a row: at 800x450 it has about 20 px to spare in the
  wider column, at 1080x607 about 18. "Double Gifts", "Gifts Doubled", "No Ad Ready" and "Revive" fit; a longer offer
  word would not.
- **The garage's shelves** are two rows of three on a desk under 1366 px wide and one row of six from 1366 px and on a
  phone held upright 390 px wide or more. The six words (Sled, Hats, Scarves, Trails, Paint, Sounds) fit both; a seventh shelf or a longer word
  ("Finishes" was one) would not fit the phone's row.
- **The Almanac's rows with a Ride button** at 800x450 ("Sakura Ridge, mirrored / Petal Chaser, a title to wear") run
  to four short lines beside the button. They fit; a shorter prize line would read better.
- **"Race The Hollow King"** (the first lane's note): fits Run Again at every size, its words at the long-label size.

## 9. What the main lane must decide

1. **The garage joins the results' foot once an offer is answered** (`results.ts`, the first lane's rule: the garage
   shows "until an offer of gifts stands where it would"). After "Gifts Doubled" or "No Ad Ready" the foot has five
   buttons, so it grows a row and the card and Run Again move up about 50 px (the critic saw it: a-24, b-24). The
   label change itself no longer moves anything. Two ways out, both a rule of what the screen shows, so not this lane's:
   the garage waits for the next results once an offer has stood on this one; or the answered offer leaves and the
   garage takes its place.
2. **The ad's wait** (the cg lane's): while a rewarded ad is asked for the scene behind the results goes dark red, and the
   wait between runs has nothing to press. The critic read both as a crash (its second worst). The UI is blocked by
   design (CrazyGames' rule), and the backend gives up after 15 s; whether to say how long, or keep the scene lit, is
   the main lane's call with the cg lane's notes.
3. **44 px only under a finger.** A mouse keeps the 36 px pills (the hour's halves, the quality pills, the garage's
   shelves). The brief's bar is for touch; WCAG's own floor is 24 px. Make them 44 everywhere if the family should
   match.
4. **ART.md 10's text** (section 12): the type floor (12 px, not 11), the phone's chips (four equal to a row under 430 px,
   not 390), the short title's doors by their words, the shelves in two rows, the results' two columns, the toasts'
   places.
5. **A scroll cue on the sheets.** Both critics read a sheet's fold (the row half in sight under the fade) as cut off,
   most at 800x450 where settings, Progress and the medal wall scroll. The fade is the only cue today (ART.md 10).
   A thin scrollbar, or a fold that always ends between rows, is a design call; this lane left the sheets as they are.
6. **The title's two rows of chips** do not line up column for column (the picked chip twice as wide in its row,
   round 9's design); a critic read it as out of line. Left as ART.md 10 has it.
7. **A phone held sideways shorter than 450 px** (an iPhone in landscape is 844x390, less its insets): not a bar size,
   and the title's column does not fit there (at the 480 px step it needs about 380 px; it has about 345). The CrazyGames app runs
   fullscreen, so a player can meet it. A third step (one row of chips that scrolls, or the doors beside Ride) is a
   design call.

## 10. What is still short

- **Only scripts, headless Chrome and two critics have seen it.** No real phone, iPhone, iPad, Android tablet, Safari or
  CrazyGames' frame. The safe areas were checked with Chrome's own inset override (an iPhone's 47 px notch and 34 px
  home bar upright, 47, 47 and 21 px on its side), not on a device: with them the results' bottom row stands 46 px
  from the edge upright and 33 px on its side. Without insets (Android, a desk) it stands 12 px from the edge, the
  gutter at that height.
- **A phone held sideways under 450 px tall** (an iPhone in landscape, 844x390): the title's column does not fit
  (section 9). Not a bar size; not shot.
- **Other CrazyGames sizes** were not shot but sit between those that were: 1216x684, 1077x606, 1366x768 and 1536x864
  (desktop), all taller than 520 px. 821x462 was shot (the first ride, every screen at mid-50) and is clean.
- **The fold was not shot** (section 7): its timing rests on the play bars and the hud lane's tests.
- **Text the canvas draws** (riders' tags, the edge chip) is outside the audit: a ghost's tag stood over "Release to
  jump" at 907x510 in one frame (the hud and first lanes').
- **Words a longer translation or a rename would push out**: section 8's tight places.
- **The ad's wait and the garage's late arrival in the results' foot** (section 9): the critic's second worst, not
  layout.

## 11. Every hunk, by file (against `round-10` at d43db23; line numbers are the base's)

None of the lane rules' shared files (`app.ts`, `save.ts`, `spineview.ts`, `contract.ts`, `ui.ts`, `vite.config.ts`) is
touched, and no TypeScript at all. Every hunk is CSS, in sheets other lanes also own; each is listed so a merge can be
checked line by line.

- `src/ui/tokens.css` (the system's): 81 the type unit's comment (nothing under 12 px); 83 `--fs-xs: max(12px, 0.76em)`
  (was 11 px).
- `src/ui/style.css` (the hud lane's HUD block and older rules):
  - 319 `.gs-kbd` `font-size: max(12px, 0.72em)`, with a comment;
  - 508 `.gs-ride-key` `font-size: max(12px, 0.54em)`;
  - 837, 841, 887 the race pill's unit, word and "vs" badge: `max(12px, ...)`;
  - after 2397 (`.gs-notices.is-over-results`): a landscape rule placing the results' toasts at the foot of the place's
    side, and its mirrored twin;
  - after 3525 (in the portrait block, after the title's toast dock): the results' toasts under the place and the time.
- `src/ui/screens.css` (the title's):
  - 525 `.gs9-ride` padding 6 px top and bottom;
  - after 672: a coarse-pointer rule, the hour's halves and the mirror 44 px;
  - 815 the phone's chip names 12 px; 894 the phone's door lines 12 px;
  - 909 to 911 the four-equal-chips rule for phones under 430 px (was 390), its comment;
  - after 940 (the 520 px block): the logo `clamp(36px, 11vmin, 60px)`;
  - after 952: a 480 px block (the logo, the chips' skies, two gaps) and a short-and-narrow block (the doors' glyphs
    off, their padding).
- `src/ui/kit9.css` (the kit's): after 514 a coarse-pointer rule (the smaller secondary and the quality pills 44 px); 610 and 612
  the pause card's buttons `flex: 1 1 auto`, with a comment.
- `src/ui/story.css` (the results'; the first lane's this wave): after 145 the fact `text-wrap: balance`; 176 the
  column `clamp(320px, 35vw, 440px)`; 282 `.gs9-go` padding 6 px top and bottom; after 311
  `.gs9-go-why` `text-wrap: balance`; 321 to 329 the foot as two equal columns (its comment, the grid, the buttons'
  padding, the odd count and the ad blocker's line on a row of their own); 580 the short-landscape column
  `min(380px, 46vw)`, with a comment.
- `src/ui/garage.css` (the garage's): after 437 a coarse-pointer rule (shelves and chips 44 px); after 546 a short-frame
  rule (the strip keeps one row) and the shelves as a 3 by 2 grid in a card under 1366 px wide in landscape and under
  390 px upright (the one-row rules above are untouched).
- `src/ui/photo.css` (photo mode's, the cg lane's last): 326 a narrow-landscape rule (the lens on its own row), a
  coarse-pointer rule (the sliders 44 px), the short-landscape comment reworded.
- `src/ui/adui.css` (the cg lane's): 122 the ad blocker's line at `--fs-m`, with a comment.
- `src/ui/hint.css` (the first lane's): 6 the comment, 67 the lesson keycap `max(12px, 0.78em)`.
- `src/ui/reel.css`: 48 the shot word `max(12px, 0.72em)`.
- `src/ui/rooms.css`: after 184 the medal wall's rows `gap: 2px; line-height: var(--lh-tight)`.

Scripts and configs (this lane's, new): `scripts/playtest/r10-sizes.js`, `r10-sizes.sh`, `r10-sizes-table.mjs`,
`.playwright/cg-821-headless.config.json`. No other lane's script is changed.

## 12. Text for ART.md 10 (for the main lane to put there)

To follow "One system (round 9...)", and to change "nothing in the HUD is under 11 px on a phone" to the first line here:

- **Every screen at CrazyGames' sizes (round 10).** Nothing is under 12 px at DPR 1, anywhere (the smallest size class,
  a tag or a keycap, is 12 px at least). Under a finger every control is 44 px tall at least; a mouse keeps the 36 px
  pills. A frame's edges are the safe-area insets plus the gutter (12 to 28 px), so an iPhone's notch and home bar stay
  clear.
- **The title on a short frame** (480 px tall or less, as CrazyGames' 800x450): the logo and the chips' skies a step
  smaller, so the chips stand under the logo, never over it; under 900 px wide the four doors keep one row by their
  words (the Garage door keeps its gifts' glyph). On a phone held upright narrower than 430 px the eight chips are four
  equal to a row and the pick is its ring and its heavier name.
- **The garage's shelves** are one row of pills where it fits (1366 px wide and up, a phone held upright 390 px wide or
  more) and two rows of three in a card where it does not, every shelf in sight.
- **The results' buttons under the one button** are two equal columns, so their splits line up and an offer whose words
  change keeps its box; an odd count gives the first the row, and the ad blocker's line has a row of its own. A toast
  over the results stands on the snow under the rider (held sideways) or under the place and the time (held upright),
  clear of every word.
- **Photo mode** on a frame up to 1000 px wide gives the lens and the tilt a row of their own over the buttons.

## 13. The second pass (DECISIONS 423)

DECISIONS 423 gave three of section 9's items back to this lane: the title's third step for a phone held sideways,
with every other screen shot there; a stronger scroll cue on the sheets; and the re-shoot of 1080x607, 1920x1080,
1280x720 and 821x462 after the last wraps. And one stale comment: hint.css said the old `.gs-hint` and `.gs-zone` rules
waited in style.css for the main lane to delete; they went in c2b932d, so the paragraph is gone. CSS only again, in six
sheets (`screens.css`, `kit9.css`, `garage.css`, `story.css`, `style.css`, `hint.css`).

How it is measured, added to section 1:
- Two forms in `r10-sizes.sh`: `land844` (844x390 at DPR 2, touch; an iPhone held sideways, its 47 px insets at each side
  and 21 px at the foot given by Chrome's own override through the job's `safe`) and `land740` (740x360 at DPR 2,
  touch, no insets: an Android). The table script counts both as touch forms.
- A part in `r10-sizes.js`, `cue`: each sheet that may scroll (settings, Progress, the medal wall, the Daily room, the
  Almanac) and, with `strip`, the title's chips, shot at the top, half way and the end, with what the page computes
  there: how far is left to scroll, the fade at each edge and the chevron's opacity. And `picks` on the `quick` part: the
  title with the Cup, the Trial and the Daily chosen, as round 9's `r9-truth.js` shoots it.
- The before is the branch's tip at f137d1d (round-10's cdbb463 for every sheet), served from a copy of it on this
  lane's port while the lane edited (`shots/r10/sizes/before2/`); the after is `shots/r10/sizes/after2/`.

## 14. A phone held sideways: 844x390 with an iPhone's insets, 740x360 bare

The column the title has there: 390 less 12 px at the top and 33 at the foot (the 21 px home bar and the gutter) is
345 px; 740x360 leaves 336. The 480 px step needs about 380.

**The way chosen: one row of chips that scrolls.** On a frame 430 px tall or less held sideways the eight chips are one
row, each as wide as its name, the picked one 136 px with its ring and its best; the row scrolls sideways under a fade
at an edge with more past it (the sheets' cue, section 15), snaps chip by chip, and where the browser can (Chrome 133 and
on, so Android) it opens on the pick, with the rim of the chip before it in sight. Everything else keeps its place in the
one column on the logo's side, 60vw wide: Ride under the chips, the hour and the mirror, the quiet line, the four doors
as 44 px pills by their words. Why this way:
- **The doors beside Ride** need Ride's 250 px and the four doors' 400: 650 px, wider than the column (506 px at 844 with
  its insets, 444 at 740), and the rest would stand over the rider ART.md 10 keeps on the right.
- **The doors at the screen's right edge** would stand on the picture itself, and nothing else on the title lives there.
- **Everything a step smaller** cannot find 40 to 45 px without taking the chips' skies or the logo under what reads.
- **One row of chips** gives back a row, about 60 px, and the chips are the one part of the title a player already
  swipes. Every chip can be reached: a thumb swipes the row, Tab and the pad move to a chip and bring it into view
  (padnav.ts scrolls what it focuses), a mouse wheel turns it (title.ts). Ride says which race or mountain is next; on
  Safari, where the row opens at its first chip, a pick past the fifth chip is out of sight until the row is swiped.
- 430 px, not 420: an iPhone Pro Max held sideways is 932x430, where the 480 step would have had 385 px for its 380.

Before and after, a row a screen (the iPhone at 844x390 with its insets, the Android at 740x360; "seen" where the
fault is one I saw that the audit does not count: a panel over words):

| Screen | 844x390, before | 844x390, after | 740x360, before | 740x360, after |
| --- | --- | --- | --- | --- |
| Title at mid-50 | **the two rows of chips over the logo** ("SLED" under them; two chips over the logo, audit and seen); Ride, the hour, the quiet line and the doors in sight | none: the logo whole, one row of chips under it, Ride, the hour and the mirror, the quiet line and the doors in sight | the same as 844 | none |
| Title, fresh and at mid-5 | none (mid-5 has no hour yet, so two rows fit) | none | none | none |
| Results | **the card and Details over the place's fact** (seen) | none: the moment ends 34 px short of the column (the fact in three lines, section 18) | none (22 px apart) | none |
| Results after an offer is answered | the card's top, "From the Almanac", off the screen (the garage joins the foot) | the same: DECISIONS 423's change in results.ts (the garage waits) keeps the foot at four, as the results row, which fits | none | none |
| Pause card | **Home under the card's edge**, in its own row | none: Settings, Photo and Home one row | **Settings and Photo cut, Home out of sight** | none: one row, nothing scrolls |
| Garage | **two rows of shelves left the card the piece's name**; its action under the fold | none: one row of six shelves, 23 px less above the card, the action under the piece's name and whole (a 10 px fade at the card's foot) | the same as 844 | none |
| Settings, Progress, the medal wall, the Daily room, the Almanac | folds under the static fade | the cue (section 15) | the same | the cue |
| The other rooms and views, the books, photo mode, the HUD, Details' list, the reel | none | none | none | none |
| Ad notices | not shot | see section 16 | not shot | see section 16 |
| Backspace | every surface (15) | every surface (25 over two saves) | every surface (15) | every surface (14) |
| Type under 12 px, touch targets under 44 px, console | none, none, clean | none, none, clean | none, none, clean | none, none, clean |

## 15. The scroll cue

Both critics read a sheet's fold, a row half in sight under an 18 px fade that was there whether or not anything
scrolled, as cut off. The cue now (kit9.css), CSS only:
- **The fade shows only at an edge with more past it,** and is deeper at the foot: 48 px over the last rows while there
  is more below, 20 px under the head once the body has scrolled, none at an end, none at all on a sheet with nothing to
  scroll. It follows the scroll itself (a scroll-driven animation on the body, `animation-timeline`, that moves the
  mask's two stops through two registered lengths), so it needs no script and no scrollbar: it is the cue where a phone
  hides its scrollbar.
- **A small chevron under the body** in the quiet words' colour (`--text-dim`, 10 px, no pill, nothing to press) says
  there is more below until the last row is in, then fades in the last 24 px of the scroll. It stands over the body's
  last 20 px, where the fade has taken the rows under it to a fifth, and above Details' one button where Details has
  one.
- **Where a platform draws a scrollbar (a desk's), it is a thin hairline** (`scrollbar-width: thin`, `--hair-strong` on
  nothing), not a grey bar on the ink. The headless captures draw none, so it is not in the frames.
- **The garage's strip and card** take the same fade at their own depths (12 and 22 px: the strip is one row of tiles
  tall on a short frame). Held upright the strip keeps its sideways fade.
- **Where a browser cannot follow a scroll** (before Chrome 115, Safari 26, Firefox 159) the static fade stands as it
  was. Every browser CrazyGames' players use in 2026 can.

What the page computed (`cue` jobs; "left" is how far there is still to scroll, fade the top and foot, chevron its
opacity):

| Sheet | 800x450 | The phone | 844x390 (insets) | 740x360 |
| --- | --- | --- | --- | --- |
| Settings | 53 px to scroll: at the top foot 48 and chevron 1; at the end foot 0, chevron 0 | nothing to scroll: no fade, no chevron | 134 px: as 800 | 143 px: as 800 |
| Progress | 392 px: top 0 and foot 48, chevron 1; half way 20 and 48; at the end 20 and 0, chevron 0 | 62 px: as 800 | 455 px: as 800 | 518 px: as 800 |
| The medal wall | 244 px: as Progress | nothing to scroll | 323 px: as Progress | 334 px: as Progress |
| The Daily room | 178 px: as Progress | nothing to scroll | 364 px: as Progress | 294 px: as Progress |
| The Almanac (it opens on the next reward) | 20 and 48, chevron 1, until the end | the same | the same | the same |
| The title's chips | (two rows) | (two rows of four) | 207 px; opens at its end on the pick: start 20, end 0 | 269 px; opens on the pick: 20 and 47 |

Seen: settings, Progress and the medal wall at 800x450 and on the phone, at each of the three places, and the same
sheets at 844x390 and 740x360; Details at 844x390 and 740x360 (the chevron over its last row, above Run Again).
The chevron sat beside settings' half-faded "Low" in the first look and read as a select's arrow; it was moved down
into the fade's last 20 px, where it stands under the words. On the medal wall it stands at the end of the last faded
row's line ("0 of 10 stars"), under the fade. Where the quality pills fall exactly at the fold (settings over the pause
card at 740x360) it still stands between the faded "Low" and "Medium"; they are at a fifth there, but it is the one
place the chevron could still be read as a select's arrow.

Still short for the cue: only Chrome has drawn it (headless, at DPR 1 and 2). Safari 26's and Firefox's scroll
timelines were not seen, and neither was a desk's real scrollbar (the captures draw none).

## 16. The web-design-guidelines check, second pass

Run again against the guidelines (`command.md`, fetched fresh) over this pass's hunks in `screens.css`, `kit9.css`,
`garage.css`, `story.css`, `style.css` and `hint.css`:
- Passing: the chips' row is a real scroll container (`overscroll-behavior-x: contain`, its scrollbar hidden as the
  phone's upright row has it) with a keyboard, pad and wheel way to every chip, not a swipe alone; touch targets 44 px
  (the doors) and 56 px (the chips); the cue changes no focus, hides nothing from a reader and takes no press
  (`pointer-events: none`); the scrollbar is themed, not hidden; no `transition: all`; every bound on a moved surface
  (the moment, the toast) is in the safe-area gutters.
- Noted, not changed: the fade's two stops are custom properties driven by the scroll, where the guidelines ask to
  animate only transform and opacity. It is tied to the scroll, not to time, and changes only in the first 24 px and the
  last 48 px of a scroll (the chevron is opacity alone); a mask is the only way to fade the rows themselves.
- Noted, not changed: on a short frame the garage card shows the piece's action before its lines (`order`), so the
  card's visual order differs from its reading order for those two parts; focus order is the same (the lines take no
  focus).

## 17. The last captures, on the merged tree (round-10 with smooth2 merged in)

The main session's restart at about 07:50 stopped this lane's captures half way, so everything was shot again after
round-10 was merged in (240ca81), into `shots/r10/sizes/final2/` (`after2/` holds the same captures from before the
merge and is superseded): every size's mid-50 screens; the first ride and its results at 1080x607, 1920x1080,
1280x720, 821x462 and 844x390; mid-5 at 1080x607, 1280x720, 844x390 and 740x360; the ad's notices at 1080x607,
1920x1080, 1280x720, 844x390, 740x360 and 800x450 with insets; the cue at 800x450, the phone, 844x390 and 740x360; the
sideways title fresh, at mid-5, at mid-50 and with the Daily picked (the fixture's week has no Choose for the Cup or a
Trial). The sideways mid-50 and mid-5 screens were shot once more after the garage's last fix (section 14).

| Size | Screens | With a fault | Backspace closed | Controls under 44 px (touch) | Type under 12 px | Console |
| --- | --- | --- | --- | --- | --- | --- |
| 907x510 (keys) | 26 | none | 14 of 14 | (a mouse: its 36 px pills, by design) | none | clean |
| 821x462 (keys) | 36 | none | 14 of 14 | (a mouse) | none | clean |
| 800x450 (touch, bare and with an iPhone's insets) | 55 | none | 28 of 28 | 0 of 333 | none | clean |
| 1080x607 (touch) | 61 | none | 24 of 24 | 0 of 419 | none | clean |
| 1920x1080 (keys) | 40 | none | 15 of 15 | (a mouse) | none | clean |
| 1280x720 (keys) | 62 | none | 25 of 25 | (a mouse) | none | clean |
| The phone (touch) | 26 | none | 14 of 14 | 0 of 165 | none | clean |
| 844x390 (touch, an iPhone's insets) | 65 | 2: the answered offer's card, section 19 | 25 of 25 | 0 of 370 | none | clean |
| 740x360 (touch) | 33 | none | 14 of 14 | 0 of 197 | none | clean |

Seen: the title, the results, Details, the garage, settings, the medal wall, Progress and the notices at every size;
every screen at 844x390 and 740x360; the first rides' frames at 1080x607, 1920x1080, 821x462 and 844x390. At 1080x607,
1920x1080 and 1280x720 the garage's card keeps its first-pass order (its action after its lines): the 520 px rule does
not reach them, and there everything stands in sight. The first ride at 844x390 carries the iPhone's insets of the jobs
before it (Chrome keeps its override on the page), as the before's did.

## 18. Lines that do not fit, or barely, second pass (for deck2)

- **The results' fact on a phone held sideways with an iPhone's insets** has 313 px for the whole moment at 844x390,
  so "Suki Ember beaten. 11 of 12 down." takes three lines beside "1st of 9" and splits "11 / of 12" (seen). With the
  non-breaking space section 8 asks for it would be "Suki Ember / beaten. / 11 of 12 down.". The word under the rule
  takes two ("FIRST DOWN THE MOUNTAIN / 0:10.1"). At 800x450 with the same insets (not a device's size: an iPhone on
  its side is 430 px tall or less) the moment has 290 px and the fact five short lines ("Suki / Ember / beaten. / 11 of
  / 12 down."), clear of the card where before the time ran under it. A shorter fact, or the rival's face left off on a
  frame that narrow, would give it two lines; that is a rule of what the screen shows, so it is left to deck2 and the
  main lane.
- **The sideways title's doors** keep one row by their words: about 100 px to spare at 844x390 and 45 at 740x360.
- **The garage's six shelves in one row** at 740x360 have little room past "Sounds" (the row scrolls before it cuts a
  word); a seventh shelf or a longer word would scroll it.
- **The pause card's Settings, Photo and Home** share one row at 740x360 with little to spare; a longer word moves Home
  to a row of its own again, under the card's fold there.

## 19. What the main lane must decide, second pass

1. **The answered offer at 844x390:** with the garage joining the foot after "Gifts Doubled" or "No Ad Ready", the card's
   first line goes off the top of a sideways phone ("From the Almanac", the audit's only fault there). DECISIONS 423's
   change in results.ts (the garage waits) keeps the foot at four, as the results it follows, which fit; worth one look
   at 844x390 once it lands.
2. **ART.md 10's text** gains section 20's lines: the sideways title, the scroll cue and its chevron (a new mark in the
   system, drawn in CSS, nothing to press), and the garage card's action before its lines on a short frame.
3. **Older browsers** (Safari before 26, so iPhones that stayed on iOS 18) keep the static fade and open the chips' row
   at its first chip, so a pick past the fifth is out of sight until the row is swiped. Nothing in CSS does better there
   without a script; a line in title.ts (`scrollIntoView` on the pick, once, when the title opens) would.

## 20. Text for ART.md 10, second pass (beside section 12's)

- **A phone held sideways (430 px tall or less).** The title keeps its one column on the logo's side, the logo whole;
  the eight chips are one row that scrolls, each as wide as its name, and opens on the pick where the browser can. The
  pause card's three buttons share one row; the garage's six shelves are one row in a wider sheet, and on any short
  frame (520 px or less) the piece's one action stands under its name, before its lines.
- **The scroll cue.** A sheet's body fades only at an edge with more past it (48 px at the foot, 20 under the head) and
  shows a small chevron in the quiet words' colour while there is more below; nothing that does not scroll fades. A
  desk's scrollbar is a thin hairline.
- **The results' moment and its toasts** never run past where the column and Details begin, whatever a frame's side
  insets.

## 21. Every hunk, second pass (against f137d1d, this lane's first-pass tip; line numbers are its)

- `src/ui/screens.css`: after 1003, the sideways block (430 px tall or less: the column 60vw, the chips one scrolling row
  that snaps and opens on the pick, their sizes, Ride 50 px, the doors 44 px, two gaps) and, under `@supports`, the
  row's fade.
- `src/ui/kit9.css`: 284, the sheet body's thin scrollbar; after 284, the cue (two registered lengths, three keyframes,
  and under `@supports` the sheet's timeline scope, the body's scroll timeline, its mask and animation, the order of
  what stands under the body, the chevron); after 629, the sideways pause card (its width, its head's padding, its
  body's gap and foot, Resume 50 px).
- `src/ui/garage.css`: in the 520 px block (562), the card's action before its lines; after 577, the sideways block (the
  sheet `min(440px, 56vw)`, the shelves one row, their padding, the head, the wallet's row, the shelves' margin, the
  strip 4.4em and the card's top padding) and, under `@supports`, the card's and the strip's fades (the card's 10 px on
  a sideways phone).
- `src/ui/story.css`: before 387, the moment's bound in landscape.
- `src/ui/style.css`: 2408, the results toast's bound (the same).
- `src/ui/hint.css`: 7 to 9, the stale paragraph out.
- Scripts and configs (this lane's): `r10-sizes.js` (the `cue` part, `picks`), `r10-sizes.sh` (two forms),
  `r10-sizes-table.mjs` (the two forms), `.playwright/land-844-headless.config.json`, `land-740-headless.config.json`.
