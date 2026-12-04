# Round 11: rules every lane works to

You are one lane of round 11 of Ghost Sled. The main lane plans, merges and judges; you measure, build or design one
thing well. Read this file first, then your own brief in `notes/r11-briefs/` (your brief wins where it is more
specific).

## Read before you change anything

- `prompts/round-11-learn-by-riding.md`: the owner's brief and the source of truth for the round. Read all of it;
  sections 1 (the review, every line a hypothesis to check), 2 (the bars), 3 (the rules), 6 (what not to do) and 8 (the
  decisions) closely, and your own items in section 4.
- `DECISIONS.md` 433: the owner has handed the round's calls to the main lane. Section 8's defaults are starting
  positions, not limits: argue for anything better, with evidence, in your notes.
- `ART.md` sections 1 (locked colour roles) and 10 (the UI, the HUD and the words), and skim 15.
- `DECISIONS.md` 409 to 432 (round 10), above all 413, 420, 421, 425, 426, 429 and 430.
- `notes/r10-report.md`, and `notes/r10-lanes.md` for how round 10 ran.
- The files you own, before you edit them. The codebase is large and careful: match its style and its comments'
  voice, but write your notes in the round's plain voice (ART.md 10's words): short sentences, one idea each, no
  stacked possessives, no em dashes, no emoji, British spelling as found.

## Where you work

- Your worktree: `C:\Users\roger\OneDrive\Desktop\Ghost Sled\.claude\worktrees\r11-<lane>` on branch `r11-<lane>`, cut
  by hand from `round-11`. Its `node_modules` is a junction to the main checkout's: never delete through it. Work only
  there. Never edit the main checkout or another lane's worktree (reading another lane's notes and output is fine),
  except to write frames and raw output under the main checkout's `shots/r11/<lane>/` (git-ignored), always by its
  absolute path (`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/<lane>/`), never a relative one.
- Commit to your branch as you go, small commits whose messages say what the owner (or a player) gets. End each with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never merge, rebase, push or deploy.
- Source files are CRLF. Use the Edit tool, or scripts that keep CRLF; never `sed -i` (Git Bash's rewrites CRLF as LF).
  Check `git diff --stat` for whole-file churn before you commit; a file rewritten to LF is a fault.
- Write `notes/r11-<lane>.md` in your worktree as you go (not only at the end): each finding with the measurement or
  frame behind it, what is still short, what the main lane must decide (with your recommendation), and where your
  output is. Commit it often: other lanes read it while you work. Do not edit `DECISIONS.md`, `README.md`, `ART.md`,
  `ASSETS.md` or `LISTENING.md`: the main lane owns them; put the text you would add to them in your notes.

## What holds in milestone 0

- **Milestone 0 changes nothing a player sees.** It measures, lists, prototypes and argues. Game files change only for
  dev-only switches and probes behind the existing debug gate (`?debug`, dev server only), and, for the mech0 lane, a
  sim prototype behind a config flag that is off by default (its brief says how). A release built from your branch
  must be the round's base byte for byte apart from what you can name and justify. Say so in your notes.
- **The sim is closed to every lane but mech0,** and mech0's prototype keeps `tests/five.test.ts` green with the flag
  off. Render, audio and UI never feed back into the sim.
- **Shared files.** `src/game/app.ts`, `save.ts`, `src/ui/contract.ts`, `ui.ts` and `vite.config.ts` may be touched by
  more than one lane. Keep to your own lines, add rather than rewrite, never reformat or reorder, and list every hunk you
  made there in your notes.
- **The yardsticks.** The save fixtures (`?debug&save=fresh`, `mid-1` to `mid-100`, `novice-1` to `novice-100`; dev
  server only: they do not load in a release build, where a fresh save and `__gs.save.data` set by a probe stand in).
  The perf runner `scripts/playtest/r10-smooth.sh` with `r10-smooth.js` (its `look` option holds the title before Ride)
  and `r10-smooth-bars.mjs`; the QA session `r10-qa.sh` with `r10-qa.js`; the play bars `r10-play-bars.mjs`; the course
  lab `scripts/playtest/r9-courses.ts`; the blind pairs `scripts/playtest/blind-pairs.mjs`. The round 10 sitting's raw
  output is in the main checkout's `shots/r10/main/sit/`.
- **Prototype pages** go under `prototypes/r11/` (the game never imports from there). They may use captured frames of
  the game as backdrops. Colour roles are locked (ART.md 1): the rider owns vermillion, ghosts mint, marigold is the
  lantern's and the gifts'. Original work only, in Ghost Sled's own world: no other game's items, names, looks or sounds.
- **Green:** `npx tsc --noEmit -p .` and the tests you touched before every commit; the full `npx vitest run
  --maxWorkers=3` (in the heavy slot) before your last commit, if you touched anything under `src/` or `tests/`.
- **The console stays clean** on a cold start in every capture you make.

## What holds for the build lanes (wave A and after)

- **The calls are made** (DECISIONS 434 and 435). Read them first: they are your brief's ground, with the milestone 0
  notes they cite (`notes/r11-teach0.md`, `r11-perf.md`, `r11-mech0.md`, `r11-course0.md`) and the pages under
  `prototypes/r11/`. Where 435 and a milestone 0 note differ, 435 wins.
- **Every word you add or change goes in the deck** (`src/ui/deck/`, the screen's own file or the one your brief names),
  in round 10's voice (ART.md 10). The decknames and plain tests hold at every commit.
- **The sim is open to mech1 alone,** as 435 says: behind the record's bit 28, `tests/five.test.ts` and every old record
  replaying exactly. Every other lane: render, audio and UI never feed back into the sim.
- **Round 10's bars hold at every commit:** the HUD's four things, one callout line, one card; type 12 px and touch 44 px
  at CrazyGames' sizes; the console clean; no new draw per set piece on Low.
- **Look before cutting.** A visual change for speed is measured both ways (the frame time it saves, and a blind pair).
- **Nothing a save holds is taken away.** `save.ts` gains only optional fields read by sanitising readers.
- **Shared files** (`src/game/app.ts`, `director.ts`, `beats.ts`, `src/render/world.ts`, `src/ui/contract.ts`, `ui.ts`):
  keep to your own lines, add rather than rewrite, never reformat or reorder, and list every hunk you made there in
  your notes. Your brief names the files you own.
- **Ports in wave A:** teach1 4910, smooth1 4920, mech1 4930, course1 4950.
- **Wave B** (DECISIONS 436) works on the merged tree (round-11 at 95bbbce or later): first2 4911, perf2 4921, course2
  4951. **The sim is closed to every wave B lane** (the line's and the gift's numbers are frozen until the release by
  436; a lane that finds a sim change worth making writes it up as a recommendation with the lab's evidence). perf2 may
  change a hot path in any file for allocation or frame cost; in a file first2 or course2 owns, it keeps the hunk small
  and lists it. Read all four wave A notes (`notes/r11-teach1.md`, `r11-smooth1.md`, `r11-mech1.md`, `r11-course1.md`)
  for what the game now is; DECISIONS 436 has the calls on their open items.
- **Wave C** (DECISIONS 437) works on round-11 with wave B merged: clear3 4912, smooth3 4922, then qa 4935 and 4936.
  **The sim stays closed.** clear3 and smooth3 share the one browser: batch, and give the slot back between batches. clear4 (DECISIONS 439, port 4913) follows clear3 on round-11 with clear3 merged; smooth4 (DECISIONS 440, port 4923) follows smooth3 with it merged. clear4 and smooth4 share the one browser. clear5 (DECISIONS 441, port 4913) follows clear4 on round-11 with clear4 merged, beside smooth4; qa starts once both are merged. qa (DECISIONS 443, ports 4935 and 4936) starts from round-11 at
  3f3d3805 with every lane merged, alone on the machine. looks (DECISIONS 444, port 4937, `notes/r11-briefs/looks.md`)
  follows qa on round-11 with qa merged, alone on the machine; the main lane's quiet sitting follows looks (merged,
  DECISIONS 445), on round-11 against main, alone on the machine; it ran on 5 December, 01:15 to 06:04 (DECISIONS 446).
- **Stopping a capture:** stop the capture's own process (and its browser) by id, not only the shell that launched it.
  A loop orphaned by its stopped wrapper opened a second browser on 1 December. Every script that opens a browser
  takes the slot first under its own name and opens the browser only once `who` shows the slot is that name's.

## The machine (hard-won; see DECISIONS 365, 366, 384, 429, 430 and the memory notes they cite)

- Windows 11, Git Bash, Node 24, an Intel Arc 130V laptop GPU. It blue-screens under load (0xD1), once with only two
  browsers and a full-CPU node job. So:
  - **One playwright browser on the machine at a time.** Take the slot before you open one and give it back as soon
    as it is closed: `bash "C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh" take r11-<lane>`
    (it waits however long it takes) and `... give r11-<lane>`. Batch your captures so a slot is held minutes, not
    hours: three lanes share it. `take` is re-entrant per name, so each queued or background script that opens a
    browser takes it under its own name (`r11-<lane>-shots`). Poll for it quickly (every half second), and give it back
    between batches so the others get their turn.
  - **One heavy job on the machine at a time:** a full vitest (`--maxWorkers=3`, never more), a production build, a
    lab sweep or a long probe takes the heavy slot (`take-heavy r11-<lane>` / `give-heavy r11-<lane>`). Cap node
    workers. **Since the 3 December bugcheck (0xD1 with one browser up beside a build): never run a heavy job while
    any browser is open on the machine** (check `who`: slot1 free, or yours with your browser closed). Every take now
    waits until 10 s have passed since any lane's give. Since DECISIONS 443 a take of the free slot also waits while
    any playwright Chrome or Edge is open on the machine, a lane's or not: close yours before you give, or every take
    waits on it. A Chrome or Edge of the owner's own is not counted. Since DECISIONS 444 Playwright's own
    `headless_shell` counts too (another project's `playwright test` run opens one).
  - Only the headless configs (`.playwright/cli-headless.config.json` 1280x720, `.playwright/mobile-headless.config.json`
    390x844 DPR 2, `cg-907-headless`, the `qa-*` configs without the autoplay switch; make sibling configs for other
    sizes in your worktree if you need them), your own session name (`-s=r11-<lane>`), closed when done. **Never
    `playwright-cli close-all` or `kill-all`**: that is the main lane's, once, at the end.
  - **A fresh headless browser's first loads stall 9 to 13 s on any build.** Load your origin once before you time or
    judge anything.
  - **Playwright's `evaluate` is a user gesture.** It unlocks autoplay. A probe judging a first visit's console or sound
    must not evaluate or poll before its press (wait with `waitForTimeout`, press with `page.mouse.click`).
  - **Frame rates from a lane are indicative only.** Other lanes share the CPU and GPU. The bars' figures that count
    come from the main lane's quiet sitting. Cause-finding (what a long frame was spent on, counts and sizes) does not
    need quiet and is yours to settle.
  - Keep helper scripts and logs in your worktree or in your own scratch folder, never loose in a shared one.
  - If you stop a capture or server, stop its children too: list processes whose command line matches the script,
    `vite` or `cliDaemon` (`Get-CimInstance Win32_Process`) and stop yours (never another lane's or another project's;
    there are node scripts and a dev server on 5180 from another project on this machine, leave them alone).
- Serve with `npx vite --port <your port> --host 127.0.0.1 --strictPort` (dev) or build with
  `npx vite build --outDir dist/r11-<lane> --emptyOutDir` (heavy slot) and `npx vite preview --outDir dist/r11-<lane>
  --port <your port> --host 127.0.0.1 --strictPort`, in the background. Stop your server when you finish. Ports in
  milestone 0: teach0 4910, perf0 4920, mech0 4930, course0 4950; the main lane 4905. Never 5040 (Windows holds it),
  4173, 4387, 5180, 5190 or 4188 (other projects).
- **UI and prototype work** uses the design-taste-frontend skill (ART.md and these rules win where they differ), is
  looked at under playwright on a desk and a phone with the console read, and is checked against the
  web-design-guidelines skill before it is called done.

## How work is judged

- **Critics.** Every visual, screen, copy or design piece is judged by a fresh critic: a general-purpose subagent with
  `model: "opus"`, `effort: "xhigh"`, given ONLY what it needs (ART.md, the frames or pages, the strings) and a neutral
  question. Never tell it what you changed, which side is yours, what you hoped or your own conclusion. Blind pairs
  with `scripts/playtest/blind-pairs.mjs` (the new frame on a seeded side, the key kept outside the pairs folder). Fix
  what it finds, worst first, and look at your own frames yourself.
- **Never report something as seen that only a script has touched.** Say which.
- **Recommend.** Every question you leave for the main lane comes with your recommendation and the evidence for it.
