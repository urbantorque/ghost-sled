# Round 10: the report

The round's brief was `prompts/round-10-ready-for-crazygames.md`: make the game ready for its CrazyGames release and
add nothing new. Smooth (no hitches), plain (plain words in one copy deck), clear (the HUD, the first minute, the
results and the cards at CrazyGames' sizes), and released (the SDK and the ads). All of it is built and merged on
`round-10`; nothing is merged to `main`, pushed or published. Every figure below is a script's or a critic's: no person
has played the round. The decisions are DECISIONS 409 to 430; the look and the voice are ART.md 10.

## What changed for a player

- **It does not catch.** Nothing waits on a shader compile in a frame any more: every program the scene will draw is
  compiled behind the place's veil before the picture shows (DECISIONS 416), the title makes 84 programs where it made
  101, and the snow and the sky compile once, not twice (424). A cold first visit on this laptop rode in about 9 s where
  round 9 froze 20 to 34 s; a switch to a mountain waits behind its veil, not in a run. The auto tier never changes in a
  run and never climbs by itself on an integrated GPU; a resolution scaler holds the frame time by drawing fewer
  pixels, and takes a step back if it bought nothing (426). The props' and obstacles' meshes are freed; a run at 144 Hz
  ends on the same tick, metre and score as at 60 (429).
- **The title loads lighter.** The script fetched before the title is 2.49 MB, from 3.52 (415, 427, 428): the ghost
  pools, the sound engine's heavy half, the director, the run's worlds and UI, photo mode, each mountain's light and the
  charm gates are their own chunks, fetched once the title is up or when asked for. The CrazyGames loading screen ends
  when Ride can ride: a first visit opens under the place's veil with a bar filling under its name (424, 426).
- **Plain words, one deck.** Every word a player reads lives in the copy deck (`src/ui/deck/`, one file a screen),
  rewritten in one voice: plain words a 12-year-old uses, one idea a sentence and none over 14 words, "you" in the
  present tense, a button starting with its verb, every figure with its word, one name for one thing (level, boost and
  the lantern, perfect landing). The first ten runs name twelve things; every later system waits until it is reached
  and is said once, on its door (418, 425). A new player reading 63 screens at runs 1, 3, 11 and 21 read 98.4% right
  (428).
- **A HUD read at a glance.** Four things: the place (the biggest figure), the time, the lantern from run 2 and pause.
  Everything else comes when it matters and goes within 2 s: the score after a combo pays, the line to the finish, the
  race pill when a rider is near, the combo once it is worth keeping. One callout line of four words or fewer, one card
  at a time in one slot, and missions and rewards wait for the results (420).
- **The first minute teaches by doing.** Run 1 asks for steer, "Hold to crouch" and "Release to jump" on the snow at the
  moment each is needed, in the player's own keys or thumbs, each within 20 s; run 2 adds the boost, run 3 the
  landing. The first finish's one button is Run Again with the next goal under it ("Overtake 1 more ghost to open
  Frostfang"), and the screen names nothing the player has not met (421).
- **Every screen at CrazyGames' sizes.** 907x510, 800x450, 1080x607 and 1920x1080, a phone held upright, and a phone
  held sideways (844x390 with an iPhone's notch): no type under 12 px, every touch target 44 px or more, nothing cut,
  the primary always in sight (423, 426, 429).
- **Ready for CrazyGames.** The SDK's calls are right call by call (loading, gameplay, happytime sparingly, the
  completion percentage forward only, saves through the data module). The ads as the owner chose: no ad on a first
  finish; rewarded Double Gifts on the results from the first garage purchase, one a run, paid only when the ad
  finishes; a midgame on Run Again after 3 runs and 3 minutes and at most every 3 minutes after; no banners. A Basic
  Launch hides every ad button; an ad blocker gets one quiet line, nothing taken away (419). Backspace, P and the
  on-screen buttons do every job; Escape is an extra Back outside fullscreen.

## What was measured

- **The suite.** `round-10` at the last commit: tsc clean, 132 files and 2,347 tests green. The five's fingerprint (`tests/five.test.ts`)
  held at every merge.
- **The quiet sitting** (DECISIONS 430; `shots/r10/main/sit/`): this laptop on mains, held awake, nothing else of ours
  running, round 9's release build (`main`) against round 10's, each part on one and then the other, a fresh browser per
  probe (`scripts/playtest/r10-smooth.sh`). Medians.
  - **The first load.** The script before the title, the entry and its preloads, is 2.49 MB against 3.52 (the bar 2.5);
    everything fetched before the title appears, the ghost worker and the first mountain's pool and light included, is
    2.79 MB against 3.76. The first frame 555 and 494 ms against 780 and 856 at 1x, 1.14 and 1.12 s against 1.66 and
    2.18 at 4x CPU throttle (two passes each). Ride in the page and clicked: 1.3 and 1.1 s against 1.5 at 1x; 2.5 and
    2.6 s against 3.2 and 4.4 at 4x. **Short:** Ride working within 2 s at 4x.
  - **Three minutes from a first run.** At the tier the game picks, the desk had 1 frame over 100 ms (117 ms, the run's
    first frame) against 5 (the longest 1,083 ms, when round 9's tier changed in the run, twice); the phone config 0
    against 5. Forced High on the desk 1 (150 ms) against 1 (867 ms) and 1 over 50 against 9; the phone at Medium 0 over
    100 against 2. On every tier the one frame over 100 ms is the run's first (100 to 167 ms); Ultra and the phone's High
    add two or three of 100 to 133 ms in the run's first 1.3 s. **Short by that first frame:** "no frame over 100 ms".
  - **A switch.** Pinecrest to the Old Run, Gullhaven and Gablefall, and Ember to Sakura: the longest title frame after
    the click 0.1 to 0.4 s against 13.6 to 20.5 s; frames over 100 ms once the new run starts 0 or 1 against 3 to 6 (and
    a 17.4 s freeze in round 9's Gablefall run). **Short by one frame** on two of the four (133 ms, the run's first).
  - **Low at 6x** on all eight, 45 s each: round 10 met a 30 fps median and a 45 ms 95th percentile on 5 of 8 and then
    8 of 8, round 9 on 5 of 8 between them; by their own work (long animation frames in the run) round 10's second pass
    is 2.8 to 4.8 s a mountain against round 9's 3.5 to 7.9. Round 10's first two (Pinecrest and Frostfang, 11.6 and
    11.9 s) began with the CPU at 85% from outside the probe.
  - **60 fps.** Medium on all eight 59.5 to 60.0 frames a second; the phone config at its picked tier 60.0 on all eight
    (it picks Medium at DPR 1.5; round 9 picks High at DPR 2 and reads 53.0 to 58.6); Ultra 56.4 to 60.0. High on a first run ridden 2 s after the title 56.8 to 57.9 on seven and Gablefall 59.9, against round 9's 59.0 to 60.0; held 20 s on the title first, 58.3 to 58.9 (**open**, DECISIONS 430: not the idle queue, the cause not found).
  - **Twenty runs in one session:** the heap after GC 29.1 MB at run 1 and 38.7 at run 20, level from run 12 (38 to 39);
    the DOM, the listeners and the textures level; the geometries level within a mountain (121 to 147 by mountain); run
    20's frames as run 1's (16.7 and 16.8 ms).
  - **What the sitting cannot say:** the CPU read 85 and 92% at the start of two parts (the switches' browsers closing,
    by their timing), and Low's 6x throttle is this laptop's GPU with a slow CPU, not a cheap device.
- **QA as CrazyGames runs it** (DECISIONS 429): nine full sessions in Chrome and Edge at CrazyGames' four sizes and a
  phone held sideways passed but for the console, now clean; the SDK's calls right in every session; 144 and 165 Hz the
  same tick, metre and score at the line.
- **The look.** Blind pairs of High stills of all eight at 600 and 1,500 m, round 9 against round 10 at an equal page
  time: round 9 picked in 0 of 16 (the bar is at most 1 in 3). Low's cuts: the old picked in 0 of 30. The family test 8
  of 10.
- **The words.** One deck for every word on screen (the deck bar 100%); a new player reading 63 screens at runs 1, 3, 11
  and 21 read 98.4% right; the plain bars (sentences, HUD lines, buttons, terms in the first ten runs, slop) are plain
  tests now (`tests/r10plain.test.ts`).
- **The sizes.** Every screen at 907x510, 800x450, 1080x607, 1920x1080, a phone held upright and held sideways: no type
  under 12 px, no touch target under 44 px where touch is on, nothing cut, Backspace closing every sheet (423, 426,
  429).
- **The release.** `npm run release`'s three steps: `dist/ghost-sled.zip` 90.11 MB, the whole build 94.61 MB of 110, 98 files of 1,500, the initial download 11.64 MB of 20, the script before the title 2,436.5 KiB of 2,441.4. On the release build at 907x510, two first visits printed nothing in the console before or after the press, and a pressed Double Gifts spoke its wait to a screen reader and answered "Gifts Doubled".

## What only scripts have seen

- **Every ride**: the perf pilot, the lab's pilots and pool riders. Nobody has steered the new HUD, met the lessons with
  their own hands or read a card at speed.
- **Every screen on anything but headless Chrome and Edge on Windows**: no Safari or WebKit (not installed), no Firefox,
  no real phone, pad, AZERTY keyboard, screen reader or 144 Hz screen. The phone sizes are Chrome's emulation with an
  iPhone's insets.
- **The SDK and the ads** on the mock platform and CrazyGames' local SDK only: no real Full or Basic Launch, real ad, ad
  timing and cooldown, or real ad blocker.
- **The readers and the critics** are fresh model critics: the 12-year-old reader, the family test, the blind pairs.

## What needs a person

- **A first visit as a new player**: did you know what to do within 20 s, without reading? Do the lessons come at the
  right moment, and does anything feel like a tutorial in the way?
- **The words**: does any line read longer than it needs to, or talk down?
- **The HUD at speed**: can you read your place and your gap without looking away from the snow?
- **The ads on CrazyGames**: does a midgame between runs feel fair, and is Double Gifts worth a press?
- **Safari, a real phone held sideways and upright, a low-end device, a 144 Hz screen** (below).

## Open questions for the owner

1. **The Trials' switch to eight.** `EIGHT_FROM` (`src/game/trial.ts`) is still the placeholder '2028-W01' with
   `EIGHT_START` 5, as round 9 shipped: until that week the weekly Trial turns over the five. Name the week after the
   CrazyGames release, and the main lane sets it with an `EIGHT_START` whose first mountain is not the week before's. A
   week inside 2027-W11 to W40 changes `tests/five.test.ts`'s chaos digest, and its fingerprint is taken again.
2. **Safari.** WebKit is not installed here; downloading it for a Safari check needs your word. It would check the
   sound after an interruption on an iPhone, the sideways chip row's first open (fixed in code, unseen), the scroll
   cue's static fade before Safari 26, and the safe-area insets for real.
3. **Game covers** from the key art, if the Full Launch asks for them: not made this round.
4. **The family test's list** (DECISIONS 429), for a later round as this one adds nothing new: the pressed offer's
   dimmed pill and its keycap-like Ad tag, section heads set three ways, Watch Your Run's icon-only buttons, the phone
   title's doors without glyphs, a third corner radius, "E Boost" in marigold; and the Old Run, Gullhaven and Gablefall
   travel veils, which have no gradient of their own (the base's, since round 9).
5. **The snow spray at 144 Hz** asks for at most two puffs a frame, so a fast screen throws a fuller spray in big
   moments. A render fix, with eyes on a fast screen.
6. **Three smooth bars are short.** Ride working within 2 s of the load at 4x CPU throttle is 2.5 s (round 9: 3.2 to
   4.4); the run's first frame is 100 to 167 ms where the bar is no frame over 100 ms; and High on a first run ridden the
   moment the title can ride reads 57 to 58 fps where round 9 reads 59 to 60 (58.3 to 58.9 after a 20 s look; the cause is
   not found, DECISIONS 430). On this laptop the game picks Medium, which holds 60. Release with them, or a perf pass
   first?
7. **Real devices**: Low on the cheapest device you have, and a phone held both ways by thumb.

## The fifteen-minute route

On the release build: upload `dist/ghost-sled.zip` to the CrazyGames developer portal and open it in their QA tool,
or run `npm run build` and `npx vite preview` and open the address it prints in Chrome's device toolbar at 907x510 and
then at 800x450, held landscape. A private window is a first visit; `?debug&save=mid-50` loads a test save without
touching yours, and `&m=5`, `&m=6` and `&m=7` pick the Old Run, Gullhaven and Gablefall.

1. **A first visit (4 minutes), a private window, no switches.** Watch the loading end under Pinecrest's veil. Ride.
   Did you know what to do within 20 s, without reading? Did steer, crouch and jump each come when you needed it?
2. **Three runs back to back (4 minutes): Run Again twice.** Did it ever catch or stutter? Did each new thing (the
   lantern on run 2, the landing on run 3) arrive once, in words you understood?
3. **A switch to each new mountain and a ride (4 minutes): `?debug&save=mid-50`, then pick the Old Run, Gullhaven and
   Gablefall on the title in turn and ride each a little.** Did the veil hide the wait, and did the ride hitch?
4. **The results, a room and the garage (2 minutes).** After a run, read the results, open Details, then the Daily's
   room and the Garage. Is any line longer than it needs to be? Press Backspace from each: do you land where you were?
5. **Low (1 minute), on the cheapest device you have:** `?debug&save=mid-50&tier=low&m=6` (Gullhaven). Does it look
   made and run smoothly?

## Where things are

- **The decisions:** DECISIONS 409 to 430. **The look and the voice:** ART.md 10 (the HUD, the callout line and the
  card slot, the lessons, every screen at CrazyGames' sizes, the loading, the ads, the words).
- **Each lane's notes:** `notes/r10-*.md`: milestone 0's ground truth (`r10-perf.md`, `r10-words.md`, `r10-play.md`,
  `r10-sketch.md`); smooth (`r10-smooth.md`, `r10-smooth2.md`, `r10-low.md`); the first script (`r10-load.md`,
  `r10-load2.md`, `r10-load3.md`); the words (`r10-deck.md`, `r10-deck2.md`, `r10-deck3.md`); the screens
  (`r10-hud.md`, `r10-first.md`, `r10-sizes.md`); the release (`r10-cg.md`, `r10-qa.md`). The briefs are in
  `notes/r10-briefs/`, the lane rules in `notes/r10-lanes.md`.
- **The copy deck:** `src/ui/deck/`, one file a screen, `deck/names.ts` for the closed data's names. **The ads:**
  `src/platform/ads.ts` (the rules) and `src/ui/adui.ts` (the wait).
- **Captures** (git-ignored) under `shots/r10/`: each lane's folder, the main lane's checks and the sitting in
  `shots/r10/main/` (`sit/` for the sitting, `autoplay-nogesture/` for the console's fix).
- **New tools** in `scripts/playtest/`: `r10-smooth.sh` with `r10-smooth.js` and `r10-smooth-bars.mjs` (the smooth
  bars, a part at a time), `r10-qa.sh` with `r10-qa.js` (a CrazyGames session per browser and size),
  `r10-play-bars.mjs` (the clear bars), `r10-plain.ts` (the plain bars), `r10-fixture.ts` (the saves the sitting rides
  from).
