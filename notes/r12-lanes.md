# Round 12: rules every lane works to

You are one lane of round 12 of Ghost Sled. The main lane plans, merges and judges; you measure, build or design one
thing well. Read this file first, then your own brief in `notes/r12-briefs/` (your brief wins where it is more
specific).

## Read before you change anything

- `prompts/round-12-say-less-feel-more.md`: the owner's brief and the source of truth for the round. Read all of it.
  Read closely section 1 (the review: every line a hypothesis to check), section 2 (the bars), section 3 (the rules),
  section 6 (what not to do), section 8 (the decisions) and your own items in section 4.
- What the brief lists under "Before you change anything, read", as your own brief narrows it. Every lane reads
  `notes/r11-report.md` whole, and DECISIONS 433 to 449 (round 11), above all 435, 437, 443, 444, 445 and 447.
- `ART.md` section 1 (locked colour roles) and section 10 (the UI, the HUD and the words). Section 8 (camera and
  motion) and 13b if your brief names them.
- `notes/r11-lanes.md`: how round 11's lanes worked. This file replaces it for round 12.
- The files you own, before you edit them. The codebase is large and careful: match its style and its comments'
  voice. Write your notes in the round's plain voice (ART.md 10's words): short sentences, one idea each, no stacked
  possessives, no em dashes, no emoji, British spelling as found.

## The owner's word for milestone 0

- **Milestone 0 changes nothing a player sees.** It measures, prototypes and argues.
- **Every line of the brief's section 1 is a hypothesis.** Check each line your brief gives you. Say plainly where
  the review was right, where it was wrong and where it missed something, each with the figure or frame behind it.
- **No handling change goes into the game before the owner has ridden it.** F0's candidates live behind a config
  flag that is off by default, and the feel build turns them on only on the dev server.
- At the stop the owner gets `notes/r12-stop.md` from the main lane: what each lane found, today's figure for every bar
  in section 2, a recommendation on each of section 8's eleven decisions, and what in the brief should change. Write
  your notes so the main lane can lift those parts straight out: a section "Today's figures" (each bar of yours, its
  figure, its source), a section "Section 1, line by line" (right, wrong or missed, with the evidence) and a section
  "For the stop" (your recommendations, and what you would change in the brief).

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

## What holds in milestone 0

- **A release built from your branch is the round's base byte for byte,** apart from what you can name and justify.
  Say so in your notes, with the build's file list compared if you built one.
- **Game files change only for dev-only switches and probes.** Gate them on the dev server (`import.meta.env.DEV`),
  not on `?debug` alone: a release build honours `?debug` too. The one exception is F0's sim prototype: its code
  ships in the sim, behind a `SimConfig` field that is off by default, and it changes no statement a run takes with
  the field absent.
- **The sim is closed to every lane but F0 and S0.** F0 owns the handling prototype (`sim.ts`'s ground, air, cap, fall
  and release paths, and `src/game/input.ts` for the key ramp and the sensitivity). S0 may add a lab-only tuning
  object for set pieces (`moments.ts`), never in a record and never in a Sim the game makes, as mech0's `mechTune` was.
  Each adds one optional field to `SimConfig` and touches nothing of the other's. With every new field absent,
  `tests/five.test.ts`, `tests/r11open.test.ts`, `tests/r11mech.test.ts` and the whole suite stay green: prove it.
  Render, audio and UI never feed back into the sim.
- **Shared files.** `src/game/app.ts`, `save.ts`, `src/sim/sim.ts`'s `SimConfig`, `src/render/world.ts`,
  `src/ui/contract.ts`, `ui.ts` and `vite.config.ts` may be touched by more than one lane. Keep to your own lines, add
  rather than rewrite, never reformat or reorder, and list every hunk you made there in your notes.
- **The yardsticks.** The save fixtures (`?debug&save=fresh`, `mid-1` to `mid-100`, `novice-1` to `novice-100`): dev
  server only, held in the page so no real save is touched. On a release build a fresh save and `__gs.save.data` set by
  a probe stand in. The perf runner `scripts/playtest/r10-smooth.sh` with `r10-smooth.js` and `r10-smooth-bars.mjs`;
  round 11's sittings `r11-sit.sh` and `r11-sit-alt.sh`; the profiles `r11-main-trace.*`; the QA session `r10-qa.sh`
  with `r10-qa.js` and qa's matrix `r11-matrix.sh`; the course lab `scripts/playtest/r9-courses.ts` with `labpilots.ts`;
  mech1's lab `scripts/r11/mech-lab.ts` and `mechlib.ts`; the review's own bot timeline
  `scripts/playtest/r12-timeline.ts`; the blind pairs `scripts/playtest/blind-pairs.mjs` (with `--strip` for motion).
  Round 11's captures are in the main checkout's `shots/r11/` (qa's first runs in `shots/r11/qa/`, the sitting in
  `shots/r11/main/sit/` and `fix5/`, the looks lane's strips in `shots/r11/looks/`).
- **Prototype pages** go under `prototypes/r12/` (the game never imports from there). They may use captured frames of
  the game as backdrops. Colour roles are locked (ART.md 1): the rider owns vermillion, ghosts mint, marigold is the
  lantern's and the gifts'. Original work only, in Ghost Sled's own world: no other game's items, names, looks or
  sounds.
- **Words** a prototype proposes are deck-ready (`src/ui/deck/`, ART.md 10's voice): four words or fewer on the HUD,
  figures first ("3 of 7 gates"), no new term in the first ten runs.
- **Green:** `npx tsc --noEmit -p .` and the tests you touched before every commit; the full
  `npx vitest run --maxWorkers=3` (in the heavy slot) before your last commit, if you touched anything under `src/` or
  `tests/`.
- **The console stays clean** on a cold start in every capture you make.

## The machine (hard-won; see DECISIONS 365, 366, 384, 429, 430, 442 to 444, 450)

- Windows 11, Git Bash, Node 24, an Intel Arc 130V laptop GPU. It blue-screens under load (0xD1), once with only one
  browser up beside a build. So:
  - **One playwright browser on the machine at a time.** Take the slot before you open one and give it back as soon as
    it is closed: `bash "C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh" take r12-<lane>`
    (it waits however long it takes) and `... give r12-<lane>`. Batch your captures so a slot is held minutes, not
    hours: five lanes share it. `take` is re-entrant per name, so each queued or background script that opens a
    browser takes it under its own name (`r12-<lane>-shots`), and opens the browser only once `who` shows the slot is
    that name's. Give it back between batches so the others get their turn.
  - **One heavy job on the machine at a time, and never beside an open browser.** A full vitest (`--maxWorkers=3`,
    never more), a production build, generate-ghosts, a lab sweep that runs over a minute or uses more than one
    process, or a long probe takes the heavy slot (`take-heavy r12-<lane>` / `give-heavy r12-<lane>`). Since 450 the
    heavy take waits while any lane holds the browser slot and while any live playwright browser is open on the
    machine, ours or another project's; and a browser take waits while the heavy slot is held. Never hold both. A
    lab run of a few seconds in one process (`r12-timeline.ts` is one) and `tsc` are light.
  - **Other projects share this machine.** Their Playwright browsers (`read-repeat.mjs` and others) run here, and the
    slot's take waits on them. Never stop, close or touch another project's processes, servers or browsers. Since
    DECISIONS 451 (the owner's word) a browser is counted by its own process, so a renderer left behind by a closed
    browser (PID 15836, another project's, from 8 December) no longer holds the take; leave it alone. Do everything
    that needs no browser first.
  - **Timed figures** (451): no quiet hours in milestone 0. Time what the machine allows, and mark every timed figure
    with what else was running. Round 11's quiet sitting (446, 447) stands beside a lane's figures for the bars that
    need quiet; the round's own sitting is milestone 6's.
  - Only the headless configs (`.playwright/cli-headless.config.json` 1280x720, `.playwright/mobile-headless.config.json`
    390x844 DPR 2, `cg-907-headless`, the `qa-*` configs without the autoplay switch; make sibling configs for other
    sizes in your worktree if you need them), your own session name (`-s=r12-<lane>`), closed when done. **Never
    `playwright-cli close-all` or `kill-all`**: that is the main lane's, once, at the end.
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
- Serve with `npx vite --port <your port> --host 127.0.0.1 --strictPort` (dev) or build with
  `npx vite build --outDir dist/r12-<lane> --emptyOutDir` (heavy slot) and `npx vite preview --outDir dist/r12-<lane>
  --port <your port> --host 127.0.0.1 --strictPort`, in the background. Stop your server when you finish (F0 leaves
  its feel build's dev server for the owner only if the main lane asks). Ports: the main lane 4905, Q0 4910, G0 4920,
  F0 4930, R0 4940, S0 4950. Never 5040 (Windows holds it), 4173, 4387, 5178, 5180, 5190 or 4188 (other projects).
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
