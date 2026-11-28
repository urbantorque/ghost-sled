# Ghost Sled, round 10: smooth, plain and clear, ready for CrazyGames

You're working on Ghost Sled, a downhill sled racer for the browser and CrazyGames, in this repo (Vite, TypeScript,
three.js). Round 9 is shipped on `main` and live at https://urbantorque.github.io/ghost-sled/: eight mountains, the
new title and screens, the garage as a place.

This is the last pass before a commercial release on CrazyGames. The owner's three asks:

1. **Performance.** Cut the lag without giving up much of the look. A player should never feel the game catch.
2. **Words.** Less text, and plainer. A lot of the game's copy reads like it was written by a model: long,
   comma-chained, poetic where it should be plain, full of names for things the player hasn't met.
3. **Design.** Instructions, screens, cards and HUDs that are well designed and intuitive. A new player should know
   what to do without reading.

This round adds nothing: no new mountains, systems, modes, pieces or currencies. It makes what exists feel smooth,
read clearly and look designed. Every system stays reachable, and nothing a save holds is taken away.

Before you change anything, read:

- the README (top to "Controls", then "Round 9: clear screens, a garage worth it, and three new mountains");
- ART.md sections 1 (locked colour roles) and 10 (the UI), and skim 15;
- DECISIONS.md 388 to 408 (round 9), above all 396, 399, 404, 406 and 407;
- `notes/r9-report.md` (what only scripts have seen, what needs a person);
- CrazyGames' requirements: https://docs.crazygames.com/requirements/intro/ and its technical, gameplay, quality and
  ads pages, and https://docs.crazygames.com/sdk/game/ (section 1 has the points that bite);
- the review frames in `shots/r10/review/` (local, gitignored; `scripts/playtest/r10-review.js` makes them again:
  `part: 'screens'` on the dev server with save fixtures, `part: 'lag'` on the live build).

Work on a branch `round-10`. Do not merge, push or publish without the owner's word.

**The round has one stop:** the end of milestone 0, where the owner approves the word list, a sample of the new voice,
the HUD direction and the ads decision. After that, run straight through, and record your reasoning in DECISIONS.md
(from 409) as you go.

---

## 1. Where the game stands (a quick review, to be checked)

### Performance

Measured on the owner's laptop. Every line is a hypothesis until milestone 0 profiles it.

- **The lag is hitches, not frame rate.** On the live build at the tier the game picks, a 40-second first ride runs at
  a 60 fps median, but on a desk the worst frame took 900 ms, with 2 frames over 100 ms. On a phone-sized window the
  worst took 1,250 ms, with 3 over 100 ms and 25 over 33 ms. Freezes of a second mid-ride are what players call lag.
  Likely causes: shaders compiling on first use (68 to 78 programs a mountain), textures uploading on first sight,
  music and set-piece assets arriving mid-run, garbage collection.
- **A big first script.** The main bundle is 3.09 MB of JavaScript, plus a 231 KB worker, a 227 KB three.js core and
  127 KB of CSS, all parsed before the title. On a 4 GB Chromebook, CrazyGames' own bar for "runs smoothly", parsing
  that much takes seconds.
- **Low is slow on a slow CPU.** At Low with the CPU throttled 6x (our stand-in for a cheap device), medians were 17
  to 23 fps on every mountain in round 9's sitting. Round 9 held level with round 8 there; neither is good enough.
- **Other figures:** draw calls 90 to 110 a frame on High, 42 to 52 on Low; Gullhaven draws 10 to 24% more than
  Pinecrest on Low; the Old Run on Ultra 57 to 59 fps; one High pass on Pinecrest at 47.
- **Size is fine:** the first download is 11.72 MB (CrazyGames' mobile homepage needs 20 MB or less) and the build
  94.69 MB of 250.
- **Never measured:** a real low-end Chromebook or phone, 144 and 165 Hz screens (CrazyGames checks both), memory over
  a long session, and CrazyGames' own iframe.

### Words

- **About 1,000 player-facing sentences** in the source, spread over five copy files (`momentcopy.ts`, `reelcopy.ts`,
  `hint.ts`, `charmcopy.ts`, `hints.ts`) and strings inline in every screen.
- **About 35 named things** a player can meet: Rider Rank, gifts, the flame and its ember, charms and charm gates,
  lanterns, flow, "at stake", stars, medals, mastery, stickers, the Almanac and its chapters, contracts, missions,
  form, The Twelve, duels, the grudge, the rival, showdowns, the Daily, the Cup, the league, Trials, the Long Night,
  mirrors, hours, stage lines, tracks, sets, the Lantern Row, wards, dashes, stomps and perfects. Most of them reach a
  new player within the first few runs, by name, before the player knows what they are.
- **What a player reads** (from the review captures):
  - A first finish's one button says "Today's Daily: keeps your flame lit". The player has met neither a Daily nor a
    flame.
  - The first reward card says "Reached Rider Rank 1: A second charm gate".
  - Details' "What it paid" lists ten XP lines ("Calendar day 1, 20 XP", "The day's first run, 200 XP").
  - A rival's bio: "Lights a lantern, spends it. Lights another. Spends it."
  - A garage tier: "A red diamond and scrolls inlaid on the crest, and red down the runners, that burn with your scarf
    in the flow".
  - The sled's track: "0 stages ridden on this sled. Each part opens once you have ridden enough of them; then you fit
    it for gifts."
  - The HUD: "AT STAKE", "level", "SHOWDOWN: Juno Vale", "Chase Suki Ember. Your rival this run."
  - Missions: "Ride through 4 spirit gates (II)", a numeral with no word. The results' screen-reader line: "11 of 12
    down..", a double full stop. Details: "You took 48.4 s from Old Wren in Stage 2."
- **Where it comes from:** the project's decision log is written in long, comma-chained, possessive sentences ("the
  run's reel's three best shots"), and that voice has leaked into the game.

### Design

- **The HUD leads with the wrong number.** On a first ride the score is the biggest figure on screen. For a racer,
  position and time matter more. Around them sit the time, distance, stage, a position pill, a duel pill ("level"),
  ghost name tags and the lantern meter. At run 50, "+425 ×3" and "1,275 AT STAKE" join them, never explained. On a
  desk mid-carve, four numbers sit along the top (39,497, +10,216, ×2, 20,432 "at stake") with "DEEP CARVE +192"
  under them. Meanwhile the flow trail's two arcs and the rider fill half the frame and hide the course ahead
  (`shots/r10/review/desk-12-hud-mid50-25s.png`).
- **Teaching is thin.** The first visit is one click to a ride, which meets CrazyGames' Full Launch rule. But the
  controls are taught only by small pills at the moment ("Hold, release at the lip"), and touch controls are not shown.
- **The results send a new player away.** A first finish leads to the Daily, and its reward cards name systems the
  player has not met. Four secondary buttons sit under the primary.
- **The rooms are lists of systems.** The Progress room is six named blocks, each with its own button and a line of
  copy.
- **CrazyGames sizes were never designed for.** Reviewers read the game at DPR 1 at 907×510, 1920×1080, 800×450
  (mobile) and 1080×607 (tablet). We designed and tested at 1280×720 and a 390×844 portrait phone. CrazyGames mobile
  is landscape first.
- **Escape is Back.** CrazyGames asks games not to rely on it, because Escape closes fullscreen. The code knows this
  (Backspace and on-screen Close work), but a player in fullscreen still has to press Escape twice.
- **No ads.** Revenue share needs ads served by the SDK. The SDK is wired (`src/platform/crazygames.ts`). "Watch Ad:
  Double Gifts" shows only on the dev build's mock platform.

---

## 2. What good means here (the bars)

Measure each one on the release build (`vite preview`), on both forms, before and after.

**Smooth:**
- **No hitches.** No frame over 100 ms in a three-minute run, first run included. At most 3 frames over 50 ms in that
  run, on High at 1x and on the phone at Medium. Measure at the tier the game picks and at each forced tier.
- **Switching mountains doesn't hitch.** No frame over 100 ms once the new mountain's run starts.
- **Low is playable on a cheap device.** At Low with the CPU throttled 6x, a 30 fps median on all eight mountains,
  95th percentile frame 45 ms or less.
- **High, Medium, Ultra and the phone hold 60 fps** on all eight.
- **The first script is lighter.** The JavaScript fetched before the title is 1.5 MB or less (from 3.09). The first
  frame is no slower, and Ride works within 2 s of the page loading at 4x CPU throttle.
- **Steady over time.** Physics, timing and animation are the same at 60, 144 and 165 Hz. Memory doesn't grow over 20
  runs in one session, and run 20 is no slower than run 1.
- **The look holds.** In blind pairs (round 9 against round 10, High stills of every mountain), a fresh critic picks
  round 9 in at most 1 of 3 pairs. Any cut that loses more goes back.

**Plain:**
- **One copy deck.** Every player-facing string lives in one place, under an id. A test fails if a screen renders text
  that isn't from it, which also makes translation possible later.
- **A short word list.** In a player's first 10 runs, at most 12 named game terms appear. Each is introduced once, in
  one short line, when it first matters. Every other system keeps its name but waits until the player reaches it.
- **Short lines.** No sentence over 14 words on any screen. HUD callouts 4 words or fewer, buttons 3 or fewer. Every
  number keeps its word.
- **No slop.** The list in section 6 has no hits (a script checks it).
- **A reader test.** A fresh critic, told to read as a 12-year-old CrazyGames player, says for each screen what it
  means and what to do next. 90% or more right.

**Clear:**
- **The first minute.** From the first visit, a new player steers, pops and crouches within 20 s, without reading
  a paragraph. Each control is taught on the snow, at the moment it's needed, with keyboard and touch glyphs. Teaching
  is skippable and never blocks.
- **The HUD.** At most four things always on screen, position and time first. Everything else shows up when it
  matters and is gone within 2 s, with at most one card at a time during a run.
- **The results.** A first finish's one button is Run Again, or the obvious next goal, never a system the player
  hasn't met. A reward card names something the player already understands.
- **CrazyGames sizes.** Every screen is readable and laid out at DPR 1 at 907×510, 800×450, 1080×607 and 1920×1080, as
  well as our own sizes. Touch targets are 44 px or more, reachable by thumb in landscape.
- **CrazyGames rules.**
  - No custom fullscreen button.
  - Nothing relies on Escape; Backspace, P and on-screen buttons do every job.
  - No console errors.
- **One family.** A family test across every screen and the HUD, and blind pairs of round 9 against round 10, won.

---

## 3. Rules for this round

- **The sim is closed.** The five and the three ride byte for byte. `tests/five.test.ts` and the ghost pools' replays
  hold at every commit. Performance work lives in render, audio, loading and UI.
- **Nothing is deleted from a save.** A system may wait until the player reaches it. Nothing a save holds goes away.
- **Look before cutting.** Every visual cut for speed is measured both ways: the frame time it saves, and a blind
  still pair. Cut where the eye doesn't go: far detail, particles, the field's glass, shadow updates.
- **Colour roles stay locked** (ART.md 1). ART.md 10 changes to describe whatever the HUD and screens become.
- **Lanes as round 9 ran them** (`notes/r9-lanes.md`): worktrees made by hand from `round-10`, Opus 5.5 at extra
  effort, one browser at a time through `scripts/playtest/browser-slot.sh`, the heavy slot for suites, builds and
  sittings, CRLF sources, and the commit trailer. Skip port 5040, which Windows holds.
- **Perf sittings** follow the memory's rules: mains power, the machine held awake, a fresh browser per Low pass,
  builds interleaved, nothing heavy running during a sitting. Compare only figures taken side by side.

---

## 4. The roadmap

### Milestone 0: ground truth (ends at the round's one stop)

- **P0 Where the time goes.** On the release build:
  - Profile a first ride and a mountain switch with a performance trace and the Long Animation Frames API. Name the
    cause of every frame over 50 ms: shader compile, texture upload, garbage collection, script, audio decode or
    asset load.
  - Profile Low at 6x per system on all eight (`scripts/playtest/systime.js`).
  - List what's in the 3.09 MB bundle, by module.
  - Check the auto tier: what it picks on a slow machine, and how fast it steps down.
  - Run at 144 Hz.
  - Write it up in `notes/r10-perf.md`, with the bars' figures today.
- **W0 Every word.** A script lists every player-facing string with its screen and moment, counted by screen. From
  it:
  - Propose the word list: the 12 terms a player learns in the first 10 runs, what each system is called, and where
    each later one is introduced.
  - Rewrite 20 real strings in the new voice, as a sample for the owner (the HUD callouts, a reward card, a mission, a
    bio, a garage tier, a first-run hint).
- **D0 The first ten minutes.** Play as a new player at CrazyGames' sizes (907×510, 800×450 landscape) and ours:
  - List every HUD element and every card, when it shows and why.
  - List every place the game relies on Escape.
  - Check the SDK calls against https://docs.crazygames.com/sdk/game/ (gameplayStart and gameplayStop,
    loadingStart and loadingStop, muteAudio, happytime, reportGameCompletedPercentage, the data module) and iOS
    audio resuming on a tap.
  - Sketch, as prototype pages under `prototypes/r10/`: the HUD, the first minute's teaching, and the first results.
- **The stop.** The owner approves:
  - the word list and the voice sample;
  - the HUD and first-minute direction;
  - the ads decision (section 8);
  - the perf targets, with any changes P0 argues for.

### Milestone 1: smooth

- **P1 No hitches.**
  - Compile each mountain's shaders before its run (`renderer.compileAsync` behind the title's travel veil).
  - Upload textures before first sight.
  - Load set-piece props, the next stage's assets and music before they're needed.
  - Pool what's made each frame, and keep garbage out of the run.
  - Move album frames, sticker captures and clip buffers off the frame, or to the results.
  - On a mountain switch, do all the work behind the veil.
- **P2 A lighter first load.** Split the main bundle so the title loads only what the title needs. The rooms, books,
  garage UI, reel, clip, photo mode, jukebox and dev harness load when opened. Check what the ghost worker and
  three.js load first. Keep the first frame as it is or faster.
- **P3 Low and cheap devices.**
  - Cut per system what Low's profile shows costs time without showing: the field's glass at a distance, particle
    budgets, shadow and reflection updates, Gullhaven's sea on Low.
  - Add a resolution scaler on every tier that holds a frame-time target.
  - Make the auto tier step down within seconds on a slow device, and never up mid-run.
  - Cap device pixel ratio by tier.
  - Every cut has its blind pair.
- **P4 Steady.**
  - Timing and animation the same at 144 and 165 Hz.
  - Tab switches and ad pauses resume cleanly.
  - No memory growth over 20 runs.

### Milestone 2: plain words

- **W1 The copy deck.** Move every string into one module, under ids, with the test from section 2. Write the voice
  rules into ART.md 10:
  - plain, short and second person;
  - verbs first on buttons;
  - numbers with their words;
  - no jargon before it's taught.
- **W2 The rewrite.** Every screen, against the word list and the voice. In order:
  - the HUD and its callouts;
  - the first-run hints;
  - the results and Details ("What it paid" becomes a sum and one line, not ten);
  - set-piece and reward cards;
  - the rooms and books;
  - missions (no bare numerals);
  - The Twelve's bios;
  - the garage (a tier says what it is in five words or fewer);
  - settings and notices.

  Fix the faults section 1 quotes.
- **W3 Systems arrive when reached.** Each system is introduced once, at its moment, in one line. Before that it
  doesn't name itself on any screen. Count the terms in a mid-1, mid-5 and mid-20 save's screens against the bar.
- **W4 Reader tests.** Fresh critics read as new players, as section 2 says. Fix the worst first, then run again.

### Milestone 3: clearly designed

- **D1 The first minute.**
  - Teach steer, pop and crouch on the snow, one prompt at a time, with keyboard and touch glyphs. Skippable, never
    blocking.
  - The first results' button is Run Again.
  - The second run teaches the next thing (the lantern), and so on, each from the word list.
- **D2 The HUD.**
  - Position and time lead; the score is secondary.
  - The lantern meter is explained by its first use.
  - Combos and "at stake" show only when they're about to matter, in words a player knows.
  - Callouts share one place and one style.
  - Landscape phone layouts at 800×450 and portrait.
- **D3 One card system.** Set pieces, rewards, notices and toasts share one size scale, one icon set and one motion,
  with at most one card at a time during a run.
- **D4 Every screen at CrazyGames sizes.**
  - The title, results, Details, rooms, books, garage, pause and settings at DPR 1 at 907×510, 800×450, 1080×607 and
    1920×1080, as well as ours.
  - Nothing relies on Escape.
  - Touch targets 44 px or more.
- **D5 Judged.** A family test across every screen and the HUD; blind pairs of round 9 against round 10; the
  web-design-guidelines check on every changed screen.

### Milestone 4: release on CrazyGames

- **The SDK, all of it:**
  - gameplayStart on a run's start, resume and revive; gameplayStop on menus, the results and pause, never on focus
    loss;
  - loadingStart and loadingStop;
  - muteAudio honoured over the game's own setting;
  - happytime at a win, sparingly;
  - reportGameCompletedPercentage from Rider Rank or mastery;
  - saves through the data module;
  - an adblock notice on any feature it disables, never a penalty.
- **Ads, as the owner decides** (section 8). Rewarded "Double Gifts" on the results, never chained, never on the
  gameplay screen, never paid on adError. A midgame ad only between runs, never on a menu, settings or shop button,
  the game paused and muted until it ends (the SDK allows one every 3 minutes).
- **QA as CrazyGames runs it:**
  - Chrome and Edge, with a Safari check;
  - each iframe size at DPR 1;
  - 144 Hz;
  - no console errors;
  - a full session on a phone emulated in landscape.
- **Game covers** from the key art, if Full Launch asks for them (owner's call).
- **The release:** `npm run release` under the caps, `dist/ghost-sled.zip`, `notes/r10-report.md` and the owner's
  route. Publish only on the owner's word.

---

## 5. Order of value (if the round must be cut short)

1. P1 hitches and D1 the first minute.
2. M4's SDK compliance and the ads decision (a release needs them).
3. D2 the HUD and W3 systems arriving when reached (the first ten runs' words).
4. P3 Low on cheap devices and P2 the first load.
5. W1 and W2 the copy deck and the full rewrite.
6. D3 and D4 the cards and every screen at CrazyGames sizes.

---

## 6. What not to do

- **No new features**, mountains, systems, modes, menus, pieces or currencies.
- **Don't delete what a save holds.** Put off introducing it instead.
- **Don't touch the sim** or the ghost pools.
- **Don't cut quality a player would see** without measuring both ways.
- **Don't write like this** (the slop list W0's script checks):
  - poetic fragments in instructions ("Lights a lantern, spends it.");
  - triplets for rhythm;
  - "not X, but Y";
  - stacked possessives ("the run's reel's best shot");
  - comma chains over 14 words;
  - metaphors where a plain word works ("a whisker to find");
  - em dashes for drama;
  - exclamation marks on everything;
  - Title Case Sentences;
  - jargon before it's taught;
  - a numeral with no word ("(II)").
- **Don't rely on Escape.** No custom fullscreen button.
- **Don't put ads in play.** No ads during a run or on a menu, settings or shop button. Never reward on adError.
- **Don't trust a counter or a critic as a player.** Word counts and critics are tools, not verdicts.

---

## 7. The owner's play route (in the final report)

Fifteen minutes on the release build in CrazyGames' QA tool, or `vite preview` at 907×510 and at 800×450 in
landscape:

- **A first visit** as a new player: did you know what to do within 20 s, without reading?
- **Three runs back to back:** did it ever catch or stutter? Did each new thing arrive once, in words you understood?
- **A switch to each new mountain**, and a ride: did it hitch?
- **The results, a room and the garage:** is any line longer than it needs to be?
- **Low, on the cheapest device you have.**

---

## 8. Decisions for the owner

Defaults are in bold. The round uses the default unless the owner says otherwise.

1. **Ads.**
   - **Rewarded "Double Gifts" on the results, and a midgame ad between runs (the SDK allows one every 3 minutes). No
     banners.**
   - Or no ads, which means Basic Launch only and no revenue share.
2. **Systems a new player hasn't reached.**
   - **Each waits until reached and is introduced once. Nothing is removed.**
   - Or retire some systems from the screens altogether.
3. **The score on the HUD.**
   - **Under position and time.**
   - Or kept as the lead figure.
4. **Look against speed.**
   - **A cut stands if a blind critic picks the old look in at most 1 of 3 pairs.**
   - Or stricter.
5. **Low's target.**
   - **A 30 fps median at 6x throttle on all eight.**
   - Or a figure from P0's profile.
6. **The voice.**
   - **Plain, short, second person and present tense, with one sample approved at the stop.**
7. **Languages.**
   - **English only this round, every string in one deck ready to translate.**
   - Or add languages through the SDK's locale.
8. **Phones.**
   - **Landscape first (CrazyGames mobile is 800×450), with portrait kept.**
   - Or portrait first.
9. **Escape.**
   - **Kept as an extra Back when not in fullscreen; Backspace, P and on-screen buttons are the ones taught.**
10. **The Trials' switch to eight** (`EIGHT_FROM`, now a placeholder at 2028-W01).
    - **Set to the release week.**
