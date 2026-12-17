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
- **The machine (DECISIONS 480):** I was the only lane running. Before every take: free memory 1.5 GB or more, on mains,
  no other Playwright or headless_shell browser (`shots/r12/qa/batch1.sh` waits for all three; the take counts the
  browsers itself). 10 s or more between a give and the next take. The owner's OLED Care screensaver ran all afternoon
  and was left alone. The System log's 41, 1001 and 6008: none since 15 December 23:29 when I started at 15:16.
  A plain static server on 4948 (`scripts/playtest/r11-qa-static.cjs`) serves the candidate under `/ghost-sled/`, framed
  by a host page from another origin, for the stickers.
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
  - `qa-mkfix.ts`: the fixtures moved to today (`shots/r12/qa/fixtures/`).
  - Round 11's probes, unchanged, for section 4: `r11-qa-audio.cjs`, `r11-qa-audioctl.cjs`, `r11-qa-stickers.cjs`.
- **Raw output:** `C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/qa/`.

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
