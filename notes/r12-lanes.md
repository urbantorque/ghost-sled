# Round 12: rules every lane works to

You are one lane of round 12 of Ghost Sled. The main lane plans, merges and judges; you build, measure or design one
thing well. Read this file first, then your own brief in `notes/r12-briefs/` (your brief wins where it is more
specific).

## Read before you change anything

- `prompts/round-12-say-less-feel-more.md`: the owner's brief and the source of truth for the round. Read all of it.
  Read closely section 2 (the bars), section 3 (the rules), section 6 (what not to do), section 8 (the decisions) and
  your own items in section 4. Section 1 was a hypothesis: read it beside "Where the review was wrong" in the stop.
- `notes/r12-stop.md` (what milestone 0 found, and the stop's recommendations, taken for now as DECISIONS 454 says) and
  `notes/r12-checks.md` (the skeptics' corrections: where a lane's own figure did not survive, the checks have the one
  to use). Then the milestone 0 notes your brief names (`notes/r12-q0.md`, `r12-f0.md`, `r12-r0.md`, `r12-s0.md`,
  `r12-g0.md`, `r12-perf.md`, `r12-feel-route.md`), and DECISIONS 450 to 455.
- What the brief lists under "Before you change anything, read", as your own brief narrows it. Every lane reads
  `notes/r11-report.md` whole, and DECISIONS 433 to 449 (round 11), above all 435, 437, 443, 444, 445 and 447.
- `ART.md` section 1 (locked colour roles) and section 10 (the UI, the HUD and the words). Section 8 (camera and
  motion) and 13b if your brief names them.
- `notes/r11-lanes.md`: how round 11's lanes worked. This file replaces it for round 12.
- The files you own, before you edit them. The codebase is large and careful: match its style and its comments'
  voice. Write your notes in the round's plain voice (ART.md 10's words): short sentences, one idea each, no stacked
  possessives, no em dashes, no emoji, British spelling as found.

## The owner's word, and what it settles (DECISIONS 454)

- **Milestone 0 is over.** On 9 December, after the stop (`notes/r12-stop.md`), the owner said "merge and then keep
  going". Milestone 0's five branches are merged into `round-12`, and the round runs straight through (the brief's own
  rule), its reasoning in DECISIONS.md as it goes. `main` and the live game are untouched. `round-12` goes to `main`,
  and anything is pushed or published, only on the owner's word.
- **Section 8 as the round works to it** is in DECISIONS 454, item by item. It is the brief's defaults, the stop's three
  departures (the window does not wait on a handling pick; points leave the results' headline; EIGHT_FROM the week after
  the release), and the stop's readings of the bars. The owner is asked about the departures and the readings, and any
  of them may change. In short:
  - the sim opens once, behind the record's bit 30;
  - old bests are kept and marked as the old rules';
  - the first charm gate stays at 110 m with no tags on run 1, and moves out from run 2 (Gablefall and the Old Run
    stay at 110 m in wave A);
  - points leave the results' headline, and the running score and "Finish +N" leave the first ten runs;
  - "Call your rival" is built;
  - a close finish gets a beat of its own;
  - a near miss pays part of a lantern, in S0's form B;
  - at 1920x1080 room is won first;
  - the report card sits behind `?fps`;
  - the people pass is milestone 6's;
  - EIGHT_FROM is the week after the release.
- **No handling change goes into the game until the owner has ridden it and named it.** The owner has not named a
  switch yet. Until then F0's candidates stay as F0 built them: off, and dev-only. No lane tunes one, turns one on, or
  builds a change on one: that includes jumpBuffer and quietTuck. A new candidate a brief names (`f2`'s carve pay,
  and any drift switch its lab finds, as a switch of its own and never a tune of flatDrift or lowDrift; `b1`'s ward
  A/B) is built off and dev-only, for the owner's ride of the merged build (F5). The fifteen-minute ride
  the owner is asked for now is on F0's feel build, which has none of them. The sim's window opens for everything else
  anyway.
- **The working readings** (DECISIONS 454). Where one loosens a bar, report that bar both ways: as the brief writes
  it, and as read. The ones most lanes meet:
  - counted: a gate's row is one thing; words changing in place are not new; your own fall or save, and the avalanche
    closing in under 20 m (the main lane's reading, from Q0's right of way), are exempt from the 1.5 s rule. A pill with
    its line, and a lesson with its chip, still count as two;
  - the charm gate reads only if every arch's words stand in all three frames, shown for a rider's time;
  - the verdict is against the last run, and against the best when it moved.
- **The perf targets** (DECISIONS 454): the room bar is judged at full size with the scale pinned at 1, and says what
  state the page is in; the sharp bar over whole runs on Pinecrest, Frostfang and the Old Run.
- **Players see changes now.** Milestone 0's rule that a release is the round's base byte for byte is gone. Every change
  a player can see is named in your notes and judged by the round's bars and critics.

## Where you work

- Your worktree: `C:\Users\roger\OneDrive\Desktop\Ghost Sled\.claude\worktrees\r12-<lane>` on branch `r12-<lane>`, cut
  by hand from `round-12`. Its `node_modules` is a junction to the main checkout's: never delete through it. Work only
  there. Never edit the main checkout or another lane's worktree (reading another lane's notes and output is fine),
  except to write frames and raw output under the main checkout's `shots/r12/<lane>/` (git-ignored), always by its
  absolute path (`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/<lane>/`), never a relative one. Keep your
  scratch files there too, never in a shared scratch folder.
- Commit to your branch as you go: small commits whose messages say what the owner (or a player) gets. End each with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never merge, rebase, push or deploy.
- Source files are CRLF. Use the Edit tool, or scripts that keep CRLF; never `sed -i` (Git Bash's rewrites CRLF as LF).
  Check `git diff --stat` for whole-file churn before you commit; a file rewritten to LF is a fault.
- Write `notes/r12-<lane>.md` in your worktree as you go, not only at the end: each finding with the measurement or
  frame behind it, what is still short, what the main lane must decide (with your recommendation), and where your
  output is. Commit it often: other lanes read it while you work. Do not edit `DECISIONS.md`, `README.md`, `ART.md`,
  `ASSETS.md` or `LISTENING.md`: the main lane owns them. Put the text you would add to them in your notes.

## Wave A: who builds what (DECISIONS 455)

Five lanes, cut by hand from `round-12` after the merge. Each owns the files in its row. For a file in another lane's
row, or on the shared list below, add a hunk only where your brief names it. Keep to your own lines, and list the hunk
in your notes.

| Lane | The brief's items | Owns |
| --- | --- | --- |
| `q1` say less | Q1 to Q5, the run's own words (the score under the time, "Finish +N"), How to Ride's places for what the Voice drops, and Q6 on its branch | everything that speaks in a run: `src/game/hints.ts` (the Voice grows from `HintCoach`), `teach.ts` (with the start hold), `beats.ts` (but `b1`'s finish wait and `Feel`), `race.ts`, `reached.ts`, `charmcopy.ts`, `charmsignals.ts`, `graveyards.ts`, `director.ts`'s speaking, with the pill's rider (`out.rival`: one rider for the pill, the C11 ring and the camera; the arrivals hide the pill in the HUD, not the choice), `src/ui/hud.ts`, `notices.ts`, `fx.ts`, `beatsui.ts`, `hint.ts`, `howto.ts`, `src/render/archtags.ts`, `labels.ts`, the speaking half of `src/render/ghosts.ts` (the tags, the speech chip, the edge chip, graveyards, markers, line tags), and the deck's `hud.ts`, `hint.ts`, `howto.ts` and `names.ts` |
| `g1` frames | G1, G2 (the gold arcs; no floor rises before the room is won), G3 but for the allocation pass on `Course`, G4, G5, and G6's yardstick | the frame: `src/render/world.ts`'s draw order and passes, `post.ts`, `postfx/`, `src/game/quality.ts`, the scaler, `?fps` and the report card (its words in a deck file of its own), the bot jobs' lifecycle in `src/game/ghosts.ts` (how many workers, and when they start), `setCourse` and the run's first picture, the sound graph's making (`src/audio/engine.ts`'s unlock), the landing craters' course queries in `landing.ts`, and the best run's band (`src/render/materials.ts`'s snow shader, `distBand`, and `world.ts` `updateBands`) |
| `f2` the sim's window | F2, S1, the bot's fixes, the allocation pass on `Course`, bit 30, the carve's candidate, and F1's road, with no switch turned on | `src/sim/`, `src/bot/`, `src/workers/ghost.worker.ts`, the jobs' messages in `src/game/ghosts.ts` and `ghostdata.ts`, `field.ts`, `pacer.ts`, `trialfield.ts`, the record (`replay.ts`), the pools' scripts, the sim's tests, a set piece's result line (`src/ui/momentcopy.ts`, the deck's `pieces.ts`), and the window's field where the player's Sim is configured (`app.ts` `runExtra` and the Trial branch) |
| `r1` a reason and a verdict | R1's title and results half, R2, R4, R5's results half, the results' and the title's places for what the Voice drops, section 8 items 2 (the old rules' mark) and 11 (EIGHT_FROM), and R6 on its branch | `src/game/goals.ts`, `save.ts`'s new fields, `settle.ts`, `devsave.ts`, `src/game/trial.ts` (but `f2`'s `trialConfig` hunk), `missions.ts`, `twelve.ts`'s words, `src/ui/title.ts`, `results.ts`, `sequence.ts`, and the deck's `title.ts`, `results.ts`, `details.ts` and `missions.ts` |
| `b1` rewards with a body | F4, R3's close finish (its beat, the ghosts' pose clock, the results' wait), S2's beats (not its words), S3, then the First Drop's lip masts, run 1's opening shot and the chase's vista if time allows | the body: `src/render/camera.ts`, `src/game/timescale.ts`, `rumble.ts`, `director.ts`'s time and camera lines (the pulses), `Feel` and `IDLE_FEEL` in `beats.ts`, the camera's framing of the chosen rider (`frameRival`), the finish's wait (`beats.ts` `FINISH_RESULTS_MS` and `FINISH_SKIP_MS`, `app.ts` `crossedLine` and the skip), the ghosts' pose after the line (`app.ts` `frameRun`), the reward and win responses in `src/render/` (`wardfx.ts`, `landing.ts` but `g1`'s crater hunk, `moments.ts`, `momentkit.ts`, `lamplit.ts`, `verbworld.ts`, `spirit.ts`, the set pieces' render files), the stings in `src/audio/` (but `g1`'s unlock), and the vibration setting's row (`src/ui/settings.ts`, the deck's `settings.ts`, and the row's one rule in `kit9.css`) |

**Shared files** (more than one lane will touch them): `src/game/app.ts` (above all `runExtra`, `startRun`, `runAgain`,
`crossedLine`, `showResults` and `frameRun`), `save.ts`, `run.ts`, `beats.ts`, `director.ts`, `src/game/ghosts.ts`,
`src/render/ghosts.ts`, `src/workers/ghost.worker.ts`, `src/render/world.ts`, `landing.ts`, `src/audio/engine.ts`,
`src/ui/contract.ts`, `ui.ts`, `kit9.css` (`r1`'s screens, `b1`'s rumble row), `src/ui/deck/index.ts`,
`scripts/playtest/r10-words.ts` and `vite.config.ts`. Where two lanes' hunks meet in one function (`app.ts`'s `startRun`
and `frameRun` above all), keep yours small and say where it sits. `g1` slices its work inside `world.ts` with one-line
hunks in `app.ts`.

**What a lane needs from another before the merge:**
- `r1` builds the results' and the title's places for the facts `q1`'s Voice drops. `q1` writes the list of drops early
  in its notes, and `r1` reads it there.
- `f2` puts what a set piece paid and lit on the sim's moment event, and gives `momentLine` an optional argument for
  them. With it absent, `momentLine` returns the result line without the lantern's part (no " · Lantern lit"), so
  `beatsui.ts`'s call keeps working on every branch. The wiring needs both lanes' work (the Beat's fields,
  `director.ts`'s mapping, `beatsui.ts` passing them, and the lantern named only when one lit, from run 2 as today), so
  it lands in wave B with part credit said. In wave A, `q1` leaves `beatsui.ts`'s own " · Lantern lit" as it is, and
  `f2` keeps the `chip.out.*` ids and words in the deck's `pieces.ts` as they are, since `beatsui.ts` reads them.
- `r1` reads a best's rules through `f2`'s export, `isWindowRecord(record: string): boolean` in `replay.ts`: true when
  the record carries bit 30. An empty record counts as the old rules. Until `f2` merges, every best is the old rules':
  `r1` codes against a one-line stub in its own file (`save.ts`), and the main lane points it at `replay.ts` at the
  merge.
- `b1` exports the finish's wait from `beats.ts` as `finishWaitMs(close: boolean): number`, with `FINISH_RESULTS_MS`
  kept as the wait when the finish is not close. In wave A, `q1` makes its finish card's time (`notices.ts` `FINISH_MS`)
  and the score's (`beatsui.ts` `FINISH_SCORE_MS`) follow `FINISH_RESULTS_MS`, which exists today. The main lane joins
  them to `finishWaitMs` at the merge, with a test.
- `r1` keeps `save.runTimes` as it is (each mountain's last times, a `number[]`), and puts a crash's mark and the last
  run's splits in one sibling field keyed the same way. `f2`'s `field.ts` (`anchorFor`, `recentFor`) and `app.ts` (the
  field's anchor) read `runTimes`. What they read does not change, and a test says so.
- `g1` runs the bot's jobs from the results' first frame (`resultsUp`, `ghosts.ts` `jobsWait`), in one kept worker. Until
  DECISIONS 468 they waited 2.1 s, for the results' settle signal; no frame figure showed that wait's gain, and it
  starved the fields on short stays. `r1` keeps the "button" beat, fired once the card has settled; the jobs do not
  read it.
- `g1` reshapes the bot's worker, and `f2` adds the window's field to its jobs' messages. `g1` passes `WorkerIn` through
  whole, never field by field. `f2` adds a test that a Daily's and a Cup's job carries the field. The main lane merges
  `f2` before `g1`.
- The landing craters' garbage is `Course.ground` calls (`landing.ts` `Crater.place`). `g1` cuts how often they are
  called, and `f2` cuts what each call allocates. Each measures without the other's change, and the bar is judged on
  the merged build.
- `q1` owns which rider the pill names (`out.rival`), and `b1` owns how the camera frames that rider. If `q1` changes
  the choice's rule, it says so in its notes early, so `b1` frames the right rider.

**Wave B** starts once wave A is merged:
- the in-run words that need the Voice: the run's goal on the HUD, the gap to the rider ahead and the score's lift in
  the last 300 m, a close finish's words, part credit said (with the lantern's words wired, above), and what was jumped;
- Gablefall's and the Old Run's first gates;
- F1 and F3 on the owner's answer, and F5;
- the measuring lanes on the merged build (Q6, R6, S4, G6).
Milestone 6 follows.

As launched (DECISIONS 468, from `round-12` after `g1`'s merge): `q2` the run's words (`notes/r12-briefs/q2.md`),
`f3` the first gates and lines (`notes/r12-briefs/f3.md`), and `g1`'s follow-up on its own branch, the "Your best"
rails (445's grey: `src/render/trails.ts`'s rails, their dimming and glow cut-off from full-size pixels, as the band's).
The measuring lane comes after them, on the merged build.

## What holds from milestone 1 on

- **The rules of the round** (the brief's sections 3 and 6) hold, every line:
  - no new mechanic, mountain, mode, currency or menu;
  - no tutorial, modal or pause;
  - quieten by order, never by deletion, and nothing a save holds is taken away;
  - words go through the deck (`src/ui/deck/`), in ART.md 10's voice;
  - round 10's and round 11's HUD bars hold: four things always on, one callout line, one card, type at 12 px, touch
    at 44 px, and a clean console;
  - colour roles stay locked (ART.md 1);
  - look before cutting: every visual change for speed is measured both ways, by its frame time and a blind pair.
- **Time.** Nothing new slows the world (the feed channel) while the rider steers. Today's stops stay as they are: the
  stomp, the drift's tiers, the whisker, the stamp and the ward. A new response goes on the render channel, or on the
  feed channel only where the rider has nothing to steer and the sim may slow (a tumble). After the line the sim never
  slows (ART.md 8): the picture eases, and the ghosts' pose follows it. Every motion has its reduced-motion form.
- **The sim is `f2`'s alone.** It opens once, behind the record's bit 30 (DECISIONS 454). No other lane changes a
  statement a run takes. Render, audio and UI never feed back into the sim. Every record without bit 30 replays as it
  does today: `tests/five.test.ts`, `r11open`, `r11mech`, `r12feel`, `determinism` and `encoding` stay green, their
  existing cases unchanged but one: `r11open`'s "a 4 with bits 30 and 31" sets bit 30 (0x40) on a record the window
  makes readable. It moves to bit 31 (0x80), so it still refuses what no game wrote.
- **Dev-only probes and switches** are gated on the dev server (`import.meta.env.DEV`), not on `?debug` alone: a
  release build honours `?debug` too. Name every dev-only file that holds words in `scripts/playtest/r10-words.ts`'s
  `DEV_FILES`.
- **Tests.** Every rule you build gets a test. Run `npx tsc --noEmit -p .` and the tests you touched before every
  commit, light runs only (see the machine). Run the full suite (`npx vitest run --maxWorkers=3`) in the heavy slot
  before your last commit and before you report.
- **Words** are deck-ready: four words or fewer on the HUD, figures first ("3 of 7 gates"), no new term in the first
  ten runs, and the family test (a rider's words in a rider's colour).
- **UI work** uses the design-taste-frontend skill (ART.md and these rules win where they differ). It is looked at
  under playwright at 1280x720, 907x510 and 800x450, by keys and by touch, with the console read, and checked against
  the web-design-guidelines skill before it is called done.
- **The yardsticks.**
  - The save fixtures (`?debug&save=fresh`, `mid-1` to `mid-100`, `novice-1` to `novice-100`) run on the dev server
    only, held in the page so no real save is touched. On a release build a fresh save and `__gs.save.data` set by a
    probe stand in.
  - Milestone 0's tools are merged and yours to use:
    - Q0's count (`scripts/r12/q0-count.sh`, `q0-count-digest.mjs`) and its order model (`q0-order.mjs`). They write
      under `shots/r12/q0/` and name their browser session `r12-q0-...`, so add an output-folder and a session-name
      override before you run them (the ports and the lane already come from `Q0_BASE`, `MODS` and `Q0_LANE`);
    - F0's lab (`scripts/r12/feellib.ts` and the `feel-*.ts` scripts);
    - S0's odds lab (`scripts/r12/s0-*.ts`);
    - G0's per-pass probe (`src/render/postfx/passprobe.ts`, `?g0=`, dev only) and its batch scripts
      (`scripts/playtest/g0/`);
    - R0's walk capture (`scripts/playtest/r12-r0-capture.*`, the same caution as Q0's);
    - the prototype pages in `prototypes/r12/`. Q0's are `stage.html` and `seq.html`; R0's are `index.html` and
      `arc-stage.html`.
  - Round 11's yardsticks are listed in `notes/r11-lanes.md`: the perf runner `r10-smooth.*`, the sittings
    `r11-sit*.sh`, the QA session `r10-qa.*` and `r11-matrix.sh`, the course lab, mech1's lab and the blind pairs
    (`scripts/playtest/blind-pairs.mjs`, `--strip` for motion).
  - The garbage figure today is 13.6 MiB/s on a first run (13.2 at 30 s in). That is not round 11's run-5 "warmed"
    13.4. Take a run-5 warmed figure on `round-12`'s base before you claim a gain, and report MB/s by the function that
    allocates. The bar is judged on the merged build.
- **Merging.** You never merge, rebase, push or deploy. When your brief's items are done, your claims checked and your
  suite green, say so in your final message. The main lane puts your branch to fresh skeptics and merges it. If you
  need another lane's work before it is merged, say so in your notes and to the main lane: never copy it.
- **If you must stop early,** your brief's order says what comes first. Commit what is done, with its tests and its
  notes, and say plainly what is not.
- **Notes.** Write `notes/r12-<lane>.md` as you go and commit it often. Use these sections so the main lane can lift
  them straight out:
  - "What changed for a player": each change, what a player sees, and its commit;
  - "Measured": each bar of yours, today's figure and yours, each with its source and what else was running. A bar
    that a working reading loosens is given both ways;
  - "What is still short";
  - "For the main lane": every decision you leave, with your recommendation and the evidence;
  - "Shared-file hunks".

## The machine (hard-won; see DECISIONS 365, 366, 384, 429, 430, 442 to 444, 450)

- Windows 11, Git Bash, Node 24, an Intel Arc 130V laptop GPU. It blue-screens under load (0xD1), once with only one
  browser up beside a build. So:
  - **One playwright browser on the machine at a time.** Take the slot before you open one and give it back as soon as
    it is closed: `bash "C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh" take r12-<lane>`
    (it waits up to 6 hours, then exits 2, and exits 3 if its caller has gone: check its status, and never open a
    browser on a failed take) and `... give r12-<lane>`. Batch your captures so a slot is held minutes, not hours: five
    lanes share it. `take` is re-entrant per name, so each queued or background script that opens a browser takes it
    under its own name (`r12-<lane>-shots`), and opens the browser only once `who` shows the slot is that name's. Give
    it back between batches so the others get their turn.
  - **One heavy job on the machine at a time, and never beside an open browser.** These take the heavy slot
    (`take-heavy r12-<lane>` / `give-heavy r12-<lane>`):
    - a vitest run over a handful of files. Every vitest run uses `--maxWorkers=3` or fewer;
    - a production build;
    - generate-ghosts, scratch or not;
    - any sim or lab run over about 10 s, or using more than one process. Milestone 0's 43 s sweep beside a browser
      was a breach.
    The take's rules:
    - since 450 the heavy take waits while any lane holds the browser slot, and while any live playwright browser is
      open on the machine, ours or another project's. A browser take waits while the heavy slot is held;
    - never hold both. A browser probe, however long, takes only the browser slot;
    - `take-heavy` gives up after an hour with exit code 2. Check its status, and never run the job on a failed take;
    - keep each heavy hold under an hour. A hold older than that can be broken by the next take, which would put two
      heavy jobs on the machine. Split a longer job into holds.
    `tsc`, a handful of test files, and a one-process lab run of a few seconds (`r12-timeline.ts` is one) are light.
    - since 455 a waiting heavy take goes first: while one waits (`who` says "heavy wanted by"), no browser take
      starts. A lane that has just given the heavy slot waits 2 minutes before it may take it again, so the browser
      lanes get their turn. So give the browser slot back between batches, and expect a heavy job to slip in;
    - if you have waited over an hour for the heavy slot all the same, say so in your notes. The main lane watches the
      slots.
  - **Other projects share this machine.** Their Playwright browsers (`read-repeat.mjs` and others) run here, and the
    slot's take waits on them. Never stop, close or touch another project's processes, servers or browsers. Since
    DECISIONS 451 (the owner's word) a browser is counted by its own process, so a renderer left behind by a closed
    browser (PID 15836, another project's, from 8 December) no longer holds the take; leave it alone. Do everything
    that needs no browser first.
  - **Timed figures** (451): no quiet hours before milestone 6. Time what the machine allows, and mark every timed
    figure with what else was running. Round 11's quiet sitting (446, 447) stands beside a lane's figures for the bars
    that need quiet; the round's own sitting is milestone 6's.
  - Only the headless configs (`.playwright/cli-headless.config.json` 1280x720,
    `.playwright/mobile-headless.config.json` 390x844 DPR 2, `cg-907-headless`, the `qa-*` configs without the autoplay
    switch; make sibling configs for other sizes in your worktree if you need them), your own session name
    (`-s=r12-<lane>`), closed when done (`playwright-cli -s=r12-<lane> close`). **Never `playwright-cli close-all` or
    `kill-all`.** The owner's CLAUDE.md asks for `close-all` at the end of a task: in this round the task is the main
    lane's, so the main lane runs it, once, at the end. Other lanes' and other projects' browsers would die with it.
  - **The headless configs carry `--autoplay-policy=no-user-gesture-required`,** which unlocks sound without a press.
    A probe of the first press's sound or frame uses a `qa-*` config, which lacks it.
  - **A fresh headless browser's first loads stall 9 to 13 s on any build.** Load your origin once before you time or
    judge anything.
  - **Playwright's `evaluate` is a user gesture.** It unlocks autoplay. A probe judging a first visit's console or sound
    must not evaluate or poll before its press (wait with `waitForTimeout`, press with `page.mouse.click`).
  - **Frame rates from a lane are indicative only.** Other lanes and other projects share the CPU and GPU. Say what
    else was running (the slot's `who`, the CPU, the battery) beside every timed figure. Cause-finding (what a frame
    was spent on, counts and sizes, GPU time by query) does not need quiet and is yours to settle.
  - **The app's Browser pane runs no frames while the Claude window is out of view.** Never time or play the game
    there. Use the headless configs, or the sim with no browser.
- If you stop a capture or server, stop its children too: list processes whose command line matches the script,
  `vite` or `cliDaemon` (`Get-CimInstance Win32_Process`) and stop yours, top down (the script first, then its take,
  then its browser session). Never another lane's or another project's.
  - **Never kill a waiting take, and never TaskStop a chain and leave its children.** Under Git Bash a take killed from
    outside can return 0, and a caller that trusts the exit code opens a browser with no slot (r12-g1, 11 December: that
    browser held every take on the machine for 45 minutes). A caller checks the word the take prints (`slot1`, `heavy`),
    not only its exit code. Stop the outer script first, so its EXIT trap closes the session and gives the slot back.
  - **Every playwright-cli command runs inside a script that holds the slot,** a one-off `eval`, `goto` or `list` too:
    against a session that is not open, a command opens one. Never put backticks inside a double-quoted shell string
    (bash runs them: a `node -e "..."` with a quoted `playwright-cli open` opened a browser on 11 December).
  - **A heavy hold is stale after 4 hours** (DECISIONS 466; it was 1 hour, which let a waiting take remove a live
    economy grid). A heavy job longer than that gives the slot back and takes it again between parts.
- Serve with `npx vite --port <your port> --host 127.0.0.1 --strictPort` (dev) or build with `npx vite build --outDir
  dist/r12-<lane> --emptyOutDir` (heavy slot) and `npx vite preview --outDir dist/r12-<lane> --port <your port> --host
  127.0.0.1 --strictPort`, in the background. Stop your server when you finish. Ports: the main lane 4905, q1 4912 (and
  4913 for a second server), g1 4922, f2 4932, r1 4942, b1 4952; wave B's q2 4914 (and 4915), f3 4934. 4930 is
  the owner's feel build, and milestone 0's 4910,
  4920, 4940 and 4950 stay free. Never 5040 (Windows holds it), 4173, 4387, 5178, 5180, 5190 or 4188 (other projects).
- **UI and prototype work** uses the design-taste-frontend skill (ART.md and these rules win where they differ), is
  looked at under playwright on a desk and a phone with the console read, and is checked against the
  web-design-guidelines skill before it is called done.

## How work is judged

- **Critics.** Every visual, screen, copy or design piece is judged by a fresh critic: a general-purpose subagent with
  `model: "opus"`, `effort: "xhigh"`, given ONLY what it needs (ART.md's sections, the frames or pages, the strings) and
  a neutral question. Never tell it what you changed, which side is yours, what you hoped or your own conclusion. Blind
  pairs with `scripts/playtest/blind-pairs.mjs` (the new frame on a seeded side, the key kept outside the pairs
  folder). Fix what it finds, worst first, and look at your own frames yourself.
- **Readers.** A bar that says "a reader shown X says Y, 9 of 10" is ten fresh readers, or a fresh reader per item
  over ten items, each given only X and the question. Write the question and the right answers in your notes before
  you ask, and mark by them.
- **Never report something as seen that only a script has touched.** Say which.
- **Never trust a counter or a critic as a player** (section 6). Say what each figure can and cannot stand for.
- **Recommend.** Every question you leave for the main lane comes with your recommendation and the evidence for it.
