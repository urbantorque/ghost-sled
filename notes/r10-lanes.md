# Round 10: rules every lane works to

You are one lane of round 10 of Ghost Sled. The main lane plans, merges and judges; you measure, build or design one
thing well. Read this file first, then your own brief in `notes/r10-briefs/` (your brief wins where it is more
specific).

## Read before you change anything

- `prompts/round-10-ready-for-crazygames.md`: the owner's brief and the source of truth for the round. Read all of it;
  sections 1 (the review, every line a hypothesis), 2 (the bars), 3 (the rules) and 6 (what not to do) closely, and
  your own items in section 4.
- `ART.md` sections 1 (locked colour roles) and 10 (the UI), and skim 15.
- `DECISIONS.md` 388 to 408 (round 9), above all 396, 399, 404, 406 and 407.
- `notes/r9-report.md` (what only scripts have seen; what needs a person), and `notes/r9-lanes.md` for how round 9 ran.
- The files you own, before you edit them. The codebase is large and careful: match its style and its comments'
  voice, but write your notes in the round's plain voice (section 6 of the brief): short sentences, one idea each, no
  stacked possessives, no em dashes, no emoji, British spelling as found.

## Where you work

- Your worktree: `C:\Users\roger\OneDrive\Desktop\Ghost Sled\.claude\worktrees\r10-<lane>` on branch `r10-<lane>`, cut
  by hand from `round-10`. Its `node_modules` is a junction to the main checkout's: never delete through it. Work only
  there. Never edit the main checkout or another lane's worktree (reading another lane's notes and output is fine),
  except to write frames and raw output under the main checkout's `shots/r10/<lane>/` (git-ignored), always by its
  absolute path (`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/<lane>/`), never a relative one.
- Commit to your branch as you go, small commits whose messages say what the owner (or a player) gets. End each with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never merge, rebase, push or deploy.
- Source files are CRLF. Use the Edit tool, or scripts that keep CRLF; never `sed -i` (Git Bash's rewrites CRLF as LF).
  Check `git diff --stat` for whole-file churn before you commit; a file rewritten to LF is a fault.
- Write `notes/r10-<lane>.md` in your worktree as you go (not only at the end): each finding with the measurement or
  frame behind it, what is still short, what the main lane must decide, and where your output is. Commit it often:
  other lanes read it while you work. Do not edit `DECISIONS.md`, `README.md`, `ART.md`, `ASSETS.md` or
  `LISTENING.md`: the main lane owns them; put the text you would add to them in your notes.

## What holds for the build lanes (milestones 1 to 4)

- **The owner's word is given** (DECISIONS 409 to 413). Read 409 to 413 first: they are your brief's ground, with the
  milestone 0 notes they cite (`notes/r10-perf.md`, `r10-words.md`, `r10-play.md`, `r10-sketch.md`) and the pages under
  `prototypes/r10/`. Where 413 and a milestone 0 note differ, 413 wins.
- **Every word you add or change goes in the deck.** `src/ui/deck/index.ts` is the core (`deckOf`, plurals, slots).
  Each screen gets its own file there (`hud.ts`, `hint.ts`, `results.ts`, `title.ts` ...), named in your brief; never
  write a player-facing string anywhere else. Words follow the voice (`notes/r10-words.md` 2) and the word list (413):
  no sentence over 14 words, HUD lines 4 words or fewer, buttons 3, numbers with their words, no term before its time.
- **A bar turns over in the commit that meets it.** The round's bars are `tests/r10plain.test.ts` and the scripts
  `scripts/playtest/r10-smooth.sh`, `r10-plain.ts` and `r10-play-bars.mjs`. When your work makes an `it.fails` pass,
  make it a plain `it` in the same commit.
- **Round 9's bars and tests hold at every commit** (`tests/r9screens.test.ts`, `r9words.test.ts`, `r9u4.test.ts`,
  `scripts/playtest/r9-screenbars.ts`). When your brief changes words that a test expects, change the test's expected
  words in the same commit and say why in its message.
- **Look before cutting.** A visual change for speed is measured both ways: the frame time it saves, and a blind pair
  judged by a fresh critic (`scripts/playtest/blind-pairs.mjs`). A cut stands if the critic picks the old look in at
  most 1 of 3 pairs.
- **Nothing a save holds is taken away.** `save.ts` gains only optional fields read by sanitising readers, and an old
  save always loads.

## What held for every lane in milestone 0

- **Milestone 0 changes nothing a player sees.** It measures, lists, writes bars and sketches. Game files change only
  for dev-only switches and probes behind the existing debug gate (`?debug`, dev server only), and a release built from
  your branch must be the round's base byte for byte apart from what you can name and justify. Say so in your notes.
- **The sim is closed.** Never edit `src/sim`, `src/bot` or `src/data/ghosts`. Render, audio and UI never feed back
  into the sim.
- **Shared files.** `src/game/app.ts`, `save.ts`, `spineview.ts`, `src/ui/contract.ts`, `ui.ts` and `vite.config.ts`
  may be touched by more than one lane. Keep to your own lines, add rather than rewrite, never reformat or reorder, and
  list every hunk you made there in your notes.
- **The yardsticks.** The save fixtures (`?debug&save=fresh`, `mid-1` to `mid-100`, `novice-1` to `novice-100`; dev
  server only, the real save untouched; `scripts/playtest/r9-fixtures.ts` makes them). `scripts/playtest/r9-truth.js`
  (through `r9-truth.sh`) shoots and counts every screen, and its last frames and JSON are in the main checkout's
  `shots/r9/truth/`. `scripts/playtest/r10-review.js` made the round's review frames in `shots/r10/review/`.
  `scripts/playtest/r9-screenbars.ts` and `tests/r9screens.test.ts` hold round 9's screen bars. `perf.js`,
  `profile.js`, `systime.js`, `perf-r9.sh` and `perf-r9-low.sh` are the perf tools.
- **Bars written now fail today.** A bar from section 2 written as a test is marked so the suite stays green
  (`it.fails`, or a script outside `tests/` that prints today's figures and exits 0), and its header says so.
- **Prototype pages** go under `prototypes/r10/` (the game never imports from there). They may use captured frames of
  the game as backdrops. Colour roles are locked (ART.md 1): the rider owns vermillion, ghosts mint, marigold is the
  lantern's and the gifts'. Original work only. Nothing in what ships is an image, model or font file.
- **Green:** `npx tsc --noEmit -p .` and the tests you touched before every commit; the full `npx vitest run
  --maxWorkers=3` (in the heavy slot) before your last commit, if you touched anything under `src/` or `tests/`.
- **The console stays clean** on a cold start in every capture you make.

## The machine (hard-won; see DECISIONS 365, 366, 384 and the memory notes they cite)

- Windows 11, Git Bash, Node 24, an Intel Arc 130V laptop GPU. It blue-screens under load (0xD1), once with only two
  browsers and a full-CPU node job. So:
  - **One playwright browser on the machine at a time.** Take the slot before you open one and give it back as soon
    as it is closed: `bash "C:/Users/roger/OneDrive/Desktop/Ghost Sled/scripts/playtest/browser-slot.sh" take r10-<lane>`
    (it waits however long it takes) and `... give r10-<lane>`. Batch your captures so a slot is held minutes, not
    hours: three lanes share it. `take` is re-entrant per name, so each queued or background script that opens a
    browser takes it under its own name (`r10-<lane>-lag`, `r10-<lane>-shots`).
  - **One heavy job on the machine at a time:** a full vitest (`--maxWorkers=3`, never more), a production build, a
    lab sweep, a career run or a perf sitting takes the heavy slot (`take-heavy r10-<lane>` / `give-heavy r10-<lane>`).
    Cap node workers.
  - Only the headless configs (`.playwright/cli-headless.config.json` 1280x720, `.playwright/mobile-headless.config.json`
    390x844 DPR 2; make sibling configs for other sizes in your worktree if you need them), your own session name
    (`-s=r10-<lane>`), closed when done. **Never `playwright-cli close-all` or `kill-all`**: that is the main lane's,
    once, at the end.
  - **A fresh headless browser's first loads stall 9 to 13 s on any build.** Load your origin once before you time or
    judge anything.
  - **Frame rates from a lane are indicative only.** The laptop may be on battery, and other lanes share the CPU. The
    bars' figures that count come from the main lane's quiet sitting on mains power. Cause-finding (what a long frame
    was spent on, the bundle's contents, counts and sizes) does not need quiet and is yours to settle.
  - Keep helper scripts and logs in your worktree or in your own scratch folder, never loose in a shared one.
  - If you stop a capture or server, stop its children too: list processes whose command line matches the script,
    `vite`, `perf.js` or `cliDaemon` (`Get-CimInstance Win32_Process`) and stop yours (never another lane's or another
    project's; there are idle node scripts from another project on this machine, leave them alone).
- Serve with `npx vite --port <your port> --host 127.0.0.1 --strictPort` (dev) or build with
  `npx vite build --outDir dist/r10-<lane> --emptyOutDir` (heavy slot) and `npx vite preview --outDir dist/r10-<lane>
  --port <your port> --host 127.0.0.1 --strictPort`, in the background. Stop your server when you finish. Ports in milestone
  0: perf 4910, words 4920, play 4930, sketch 4950. The build lanes: smooth 4910, load 4920, first 4930, hud 4950,
  deck 4960, cg 4970, low 4980, sizes 4990; the main lane 4905. Never 5040 (Windows holds it), 4173, 4387, 5180, 5190 or 4188 (other
  projects).
- **UI and prototype work** uses the design-taste-frontend skill (ART.md and these rules win where they differ), is
  looked at under playwright on a desk and a phone with the console read, and is checked against the
  web-design-guidelines skill before it is called done.
- **CrazyGames' docs** are public pages: read them with WebFetch (or the web-fetch agent). Quote at most a short line;
  summarise the rest in your own words with the URL.

## How work is judged

- **Critics.** Every visual, screen or copy piece is judged by a fresh critic: a general-purpose subagent with
  `model: "opus"`, `effort: "xhigh"`, given ONLY what it needs (ART.md, the frames or pages, the strings) and a neutral
  question. Never tell it what you changed, which side is yours, what you hoped or your own conclusion. Blind pairs
  with `scripts/playtest/blind-pairs.mjs` (the new frame on a seeded side, the key kept outside the pairs folder). Fix
  what it finds, worst first, and look at your own frames yourself.
- **Never report something as seen that only a script has touched.** Say which.
