# Round 10, the cg lane: the SDK, the ads, Escape and CrazyGames' technical rules

Status: done, 29 November 2026. Built, tested (the full suite green), played through on the dev server at five sizes
and looked at. Each line says whether it rests on code, a test, a script or a frame I looked at.

## 0. For the other lanes

- **`src/ui/deck/platform.ts` is this lane's** (the cg brief names it: the ad offers, their answers, the ad blocker's
  line and the wait while an ad loads). The deck lane's brief also lists a `platform.ts`. To keep one file at the merge,
  the deck lane can leave it to this lane, or add its ids to it after this lane merges.
- **The first lane** (`results.ts`): the offers still ride in the story's foot as `offers: HTMLElement[]`. This lane
  changed only their words (from the deck), the "Ad" tag in place of "Watch Ad:", the label of an answered offer, and
  one more element that can be in that array (the ad blocker's line, `.gs9-ad-note`). The game now sets at most one of
  `canRevive` and `canDouble`, and `adblockNote` (new, optional) in `ResultsModel`.
- **The load lane** (`engine.ts`): the iOS unlock's extra gestures (`touchend`, `pointerup`) are armed inside
  `unlock()` on its first call (`listenForGestures`). The `pointerdown` listener in `app.ts` that builds the engine
  stays yours; whoever builds the context, the first unlock arms them.
- **Every hunk in a shared file** is in section 6.
- **The merge** (checked with `git merge-tree` against `round-10` at de51b9b, after the smooth, load and deck lanes
  merged): one file conflicts, `src/game/app.ts`, in two places. Keep both sides in each:
  - the fields (near the director): take round-10's lazy `director` block whole, and in place of its last line,
    `private pacing = new AdPacing();`, put this branch's
    `private readonly ads = new AdDesk(getPlatform());` (with its comment). No other `this.pacing` or `this.adblock` is
    left in the merged file.
  - the top of `runAgain()`: this branch's busy guard first (`if (this.ads.busy) return;`), then round-10's
    `this.world.warming` wait (it calls `runAgain()` again, which meets the guard again).
  The deck lane made no `deck/platform.ts`, so that file adds cleanly. `photo.ts`, `engine.ts`, `contract.ts` and
  `results.ts` merge on their own.

## 1. Each requirement, what changed, how it was checked

### The ads (DECISIONS 413)

One desk decides them: `src/platform/ads.ts` (`AdDesk`, with `pickOffer` and `learnFrom` pure for the tests). The app
asks it which offer a results screen shows and whether Run Again plays a midgame; nothing else in the app decides an
ad.

| Rule | How it is built | Checked |
| --- | --- | --- |
| No ad on a first finish | No offer while the save's runs are 1; the midgame needs 3 runs of the session | test (`tests/ads.test.ts`), script (session, run 1) |
| Double Gifts from the first garage purchase | "Bought" is gifts spent: `lifetimeGifts > gifts`. Every gift credit raises both and every spend lowers only `gifts` (app.ts, ladder.ts, rank.ts, settle.ts, lanterns.ts, tracks.ts), so no save field is added and an old save that has bought reads as bought | test, script (session: none before the Watch Cap, then the offer) |
| Never chained | One rewarded ad a run (a revive watched or gifts doubled: no second offer); one ad a reward; after any ad the next midgame waits 3 minutes (pacing.ts counts a rewarded ad) | test |
| Never paid on adError | Unchanged: the reward only on `adFinished`. New: an offer whose ad fails turns into a quiet "No Ad Ready" until the next results (no second ask from the same screen), with a toast | test (facade), script (`fail`) |
| The midgame only on Run Again, at most every 3 minutes | `pacing.ts`: none until 3 runs have ended and 3 minutes have passed since the session began (CrazyGames suggests 3 to 5 minutes before the first); then 3 minutes and one run after the last ad. Until round 10: 4 runs and 3.5 minutes apart | test (`tests/platform.test.ts` AdPacing), script (session) |
| Revive limited | Once a session, on a wreck past 120 m, and only on a screen whose Run Again would play no midgame; the screen that offered it plays none after it, even if the player waits there past the 3 minutes. One offer a screen: Revive takes the slot when it qualifies, else Double Gifts | test, script (`revive`) |
| No banners | None (unchanged) | code |
| The UI blocked while an ad is asked for and plays | The facade tells the game from the ask to the end (`onAdBusy`). The overlay's root goes inert, a window capture listener swallows key presses, a layer over everything takes the pointer, and after 300 ms a pill says "Loading the ad…" (a polite live region). Focus goes back to the control that had it, so a keyboard player's next Space is not Run Again. The app's own paths check `ads.busy` too: Run Again, Home, Revive, Double Gifts, the input's presses and the pad. Today a second Run Again press during a midgame started the run under the ad | script (session: keys and clicks during each ad) |

Why Revive is once a session: the ads page says not to offer a rewarded ad every time the player dies, and that between
two levels a game may offer a midgame with a restart or a rewarded ad to keep playing, but not both
(https://docs.crazygames.com/requirements/ads/). CrazyGames' guide to rewarded ads caps revives at once a session
(https://docs.crazygames.com/resources/rewarded-ads-deep-dive/). A Revive that waits for a screen with no midgame due
meets the second rule; once a session meets the first and the guide.

### Basic Launch: how the game knows before it shows a button

- The SDK gives no way to ask. The docs name no flag (https://docs.crazygames.com/sdk/video-ads/: Basic Launch is only
  ever an `adsDisabled` error on a request), and the SDK script's own `ad` module has `requestAd`, `hasAdblock`,
  `isAdPlaying` and a deprecated `prefetchAd`, nothing else (read 29 November). Asking for an ad to find out would play
  one in a Full Launch.
- So **no offer shows until the session has shown ads work.** The first midgame between runs is the test. If the SDK
  starts an ad, or answers "none right now" (`unfilled`, `adCooldown`), ads work and the offers may show. If it answers
  `adsDisabled` (or the old `adsDisabledBasicLaunch`), the facade marks ads off for the session: nothing asks again and
  no ad button shows (`facade.ts` `adsState`, `ads.ts` `learnFrom`).
- The cost: in a Full Launch the first offer of a session waits for its first midgame (3 runs and 3 minutes). CrazyGames
  asks for a reasonable amount of play before the first ad anyway.
- The SDK names offline mode (the CrazyGames app) as a case where midgames are off and rewarded ads still work. This
  rule would show no offer there. The SDK build read today hard-codes offline and kids mode off, so it does not arise.
- Checked: test (a session that answers adsDisabled asks once and never again), script with the mock
  (`?platform=mock&mockAdFail=adsDisabled`, the `basic` job).

### Adblock

- With an ad blocker found (`hasAdblock` at boot, or an `adblock` error on an ad), the results show one quiet line where
  an offer would have been: "An ad blocker is on, so ad rewards are off." No popup, nothing taken away, and only on a
  screen that would have had an offer (so never on a first finish, before a first purchase, or in a Basic Launch).
- Checked: test, script and frames (`adblock`, `look`).

### The SDK

| Call | What changed | Checked |
| --- | --- | --- |
| `reportGameCompletedPercentage` | New. The level's experience toward the Almanac's last page (`progress.ts completionPercent`): whole numbers, 99 at most until page 50 opens, 100 only then. Sent at start from the save the platform holds, and after each run's settle. The facade sends it only when it rises (forward only); the first of a session is sent as it is, as the SDK asks. An SDK build without the call is logged, never thrown | test, script (the log) |
| `happytime` | A real achievement only (`progress.ts happyFor`): a mountain opened, a rider of The Twelve beaten or the crown, or the top of a mountain's ladder reached, on the results; a grudge settled, as it happens (unchanged). A best alone no longer sends it: a new player's early runs are bests nearly every time. The 120 s limit stays | test, code |
| `loadingStart` | Asked for as `start()` begins, before init; the facade holds it and the SDK hears it the moment init settles (the earliest the SDK can hear anything, since the game loads its script after the first frame). Before, the game asked only once init had settled | script (the log's order) |
| `loadingStop`, `gameplayStart`, `gameplayStop`, `muteAudio`, the data module, invite links | Unchanged, checked against the docs again (section 7 of `notes/r10-play.md` holds) | code |
| adError codes | `adsDisabled` is the SDK's name now and counts as a skip (it was an error) | test |

### Escape

What each key did, on the dev server at 1280x720 on the mid-50 fixture (script, `shots/r10/cg/raw/desk-keys.json`; the
key pressed with the surface open, then the top surface's heading read):

| Surface | Backspace | Escape | P | On screen |
| --- | --- | --- | --- | --- |
| Daily and Cup room | closes it (to the title) | the same | nothing | Close |
| Progress room | closes it | the same | nothing | Close |
| Almanac, over Progress | back to Progress | the same | nothing | Back |
| Spirit Album, over Progress | back to Progress | the same | nothing | Back |
| The Twelve, over Progress | back to Progress | the same | nothing | Back |
| Medals, over Progress | back to Progress | the same | nothing | Back |
| The league's table, over Daily and Cup | back to Daily and Cup | the same | nothing | Back |
| Garage | closes it | the same | nothing | Close |
| Settings | closes it | the same | nothing | Close |
| A run | nothing | nothing | pauses | the pause button |
| The pause card | nothing (it stays paused) | nothing | resumes | Resume |
| Photo mode, from pause | leaves, to the pause card | the same | leaves | Done |
| Details, over the results | back to the results | the same | nothing | Back |
| The ride home as a spirit (after a wreck, from Details) | ends it, back to the results | the same | the same | none; it ends by itself at the town |

Photo mode's help, read off the page: "Drag turns", "Right-drag moves", "Wheel zooms", "Enter saves", "Backspace done".
So nothing needs Escape: Backspace does every job Escape does, and P and the on-screen buttons do the rest.

- **A correction to milestone 0.** `notes/r10-play.md` 9 says Backspace did not close The Twelve, medals or the league
  at 907x510. It did: that capture counted the sheets on screen, and a view pushed in a room leaves the room, so the
  count stayed 1. The same check at 1920x1080 and 800x450, which read the top sheet's heading, saw each one close back
  to its room (`shots/r10/play/raw/cg1920-screens.json`, `cg800-screens.json`). This lane's `keys` capture reads the
  heading too.
- The one surface Backspace did not end was the ride home as a spirit (Escape and P did). It does now (`app.ts`).
- Photo mode's help names Backspace, not Esc, and its Done button's `aria-keyshortcuts` says Backspace.
- Escape stays an extra Back everywhere it was (DECISIONS 413, the brief's default).

### The technical rules

- **`user-select: none` and `-webkit-touch-callout: none` on the body were already there**, in `index.html`'s own
  style (`body { -webkit-user-select: none; -moz-user-select: none; -ms-user-select: none; user-select: none;
  -webkit-touch-callout: none; }`). Milestone 0 looked in `style.css` only. Checked in the page (session capture: the
  body's computed style).
- **iOS audio** resumes on `touchend` and `pointerup` too (`engine.ts` `listenForGestures`, armed by the first unlock): a
  context that is not running comes back on a touch's release, which iOS counts as a gesture; a running one costs one
  state check; a muted one stays parked. Checked: test (`tests/iosunlock.test.ts`) with a stub context. Chrome resumes
  without a fresh gesture, so no capture here can show it.

## 2. The words (`src/ui/deck/platform.ts`)

| Id | Words |
| --- | --- |
| `platform.offer.tag` | Ad |
| `platform.offer.double` | Double Gifts |
| `platform.offer.doubleAria` | Ad, Double Gifts: watch an ad to double the gifts from this run |
| `platform.offer.revive` | Revive |
| `platform.offer.reviveAria` | Ad, Revive: watch an ad to ride on from where you fell |
| `platform.offer.loading` | Loading… |
| `platform.offer.doubled` | Gifts Doubled |
| `platform.offer.none` | No Ad Ready |
| `platform.toast.noAd` | No ad right now. You keep the gifts from this run. |
| `platform.note.adblock` | An ad blocker is on, so ad rewards are off. |
| `platform.wait` | Loading the ad… |

The offer reads "Ad Double Gifts" with the video glyph: 3 words, where "Watch Ad: Double Gifts" was 4 (buttons are 3 or
fewer). The tag and the glyph say it is an ad; the other buttons beside it are the same rank and size. Gone: "Watch
Ad: ", "Revive Used" (shown when a revive's ad failed, which used nothing), "No Ad Right Now", "No ad available, so no
revive this run", "No ad available. Try again in a moment."

**The critic** (a fresh Opus critic at extra effort, given the voice rules, where each string shows and the strings,
asked to read them as a 12-year-old CrazyGames player): 20 of 22 on the first set. "No Ad Now" could read for a second
as "no ads now", an ad-free treat (1 of 2); "No ad right now, so no revive this time." sounded like a punishment and
gave no next step (1 of 2). Both changed as it suggested: "No Ad Ready", and one toast for either offer, "No ad right
now. You keep the gifts from this run.", which also drops the old Double Gifts toast's promise that an offer comes after
the next run (it does only on a run that paid gifts). It found no string that makes the ad seem required. It asked that
the wait never trap a player: the SDK backend gives up on an ad that never starts after 15 s (`crazygames.ts`
`AD_START_TIMEOUT_MS`), and the wait ends with it.

## 3. The captures

All on this lane's dev server (4970), headless Chrome through `scripts/playtest/r10-cg.sh`, one browser through the
slot. Raw JSON and frames in the main checkout's `shots/r10/cg/` (`raw/<form>-<job>.json`). "Script" means the page's
own state and the `[platform]` log, read by the script; "seen" means I looked at the frame. The console had no error
and no warning in any job.

### Batch 2 (desk, 1280x720), with `?adclock=5` standing for the 3 minutes where named

| Job | Platform | What happened (script) |
| --- | --- | --- |
| `double` | mock, `adclock=5`, mid-20 (has bought) | Runs 1 to 3: no offer (ads not yet shown to work). Run Again 3: `requestAd midgame`, `adStarted`, `adFinished`, then `gameplayStart`; keys and a click pressed during it, the run started only after `adFinished`, and the overlay root was inert with the wait up. Run 4: "AD Double Gifts". Pressed: `requestAd rewarded`, `adStarted`, `adFinished`; the wallet went 922 to 982 only then, and the offer read "Gifts Doubled". Run Again 4: no midgame |
| `basic` | mock, `mockAdFail=adsDisabled` | Runs 1 to 3: no offer. Run Again 3: `requestAd midgame`, `adError adsDisabled`, the run started (0.3 s). After it: ads off, no offer on runs 4 to 6 (run 5 a wreck: no Revive), and no ad asked for again |
| `adblock` | mock, `mockAdFail=adblock` | Every results: no offer, and the line "An ad blocker is on, so ad rewards are off." The game played on. The midgames answered `adblock` at once |
| `revive` | mock | After the first midgame, run 4 a wreck at 264 m: "AD Revive" alone. Pressed: the ad, then `gameplayStart` and the run went on from the wreck. Its second card: no offer. Its Run Again: no midgame |
| `fail` | mock, `mockAdFail=1` (an ad starts, then breaks) | Double Gifts pressed: `adStarted`, `adError other`; the wallet did not move; the offer read "No Ad Ready"; the toast said "No ad right now. You keep the gifts from this run." **Fault found:** the next Run Again played a midgame 2 s after that broken rewarded ad. Fixed in 176ee51 (an ad that started counts for the pacing); batch 4 ran it again |
| `localsdk` | CrazyGames' local SDK (`crazygames-local`) | The same as `double` on the real SDK: its midgame ("A midgame ad would appear here", 5 s), then Double Gifts paid only on `adFinished` (926 to 986) |
| `session` | CrazyGames' local SDK, fresh save, real time | **Fault found:** a midgame played on Run Again 3, 41 s in. The dev-only clock switch read an absent `?adclock` as 0, so on the dev server the 3 minutes were none. The release never reads the switch. Fixed in 176ee51; batch 4 ran the session again. What did hold: the first finish had no offer; the Watch Cap bought after run 1 (207 to 127 gifts); the body's computed `user-select` is `none` (Chrome has no `-webkit-touch-callout`, so it reads empty there) |
| `keys` | local SDK, mid-50 | The table in section 1 |

The SDK's calls, in order, from `localsdk` (seconds from the page's load): `loadingStart` (asked for at 0.7, the SDK
hears it at 1.4 as init settles), `init: crazygames-local`, `reportGameCompletedPercentage 14`, `loadingStop`, then a
`gameplayStart` and `gameplayStop` round each run, `happytime` once (run 1 opened something on this fixture), the
completion 15 then 16 as the level rose, `requestAd midgame`/`adStarted`/`adFinished` then `gameplayStart`, and
`requestAd rewarded`/`adStarted`/`adFinished`.

Frames looked at: the results with "AD Double Gifts" in the row beside Home and Photo, the same rank and size
(`desk-offers-run4-results.png`); "Gifts Doubled" and "+120 gifts" after it (`desk-offers-run4-double-after.png`); the
local SDK's midgame overlay over the scene with the results gone (`desk-offers-again3-ad-wait.png`); the ad blocker's
line under Home and Photo, above Details, quiet and readable (`desk-offers-run5-results.png`). (Batch 2's offers jobs
shared one frame name; later batches name frames by job.)

### Batch 4 (after 176ee51): the session in real time, the broken ad, the keys, the look at every size

| Job | What happened (script, and frames seen) |
| --- | --- |
| `session` (fresh save, real time) | The page was slow to load under the machine's load (other lanes), the SDK script missed its 2.5 s window, and the game fell back to the mock, as built (`init: mock (SDK unavailable)`); the mock in a dev build has ads. Run 1, the first finish: no offer. The Watch Cap bought after it (197 to 117 gifts). Runs 2 to 5: no offer and **no midgame, though 4 runs had ended, until 3 minutes of the session had passed**: Run Again 4 came at 163 s of the page's life and played none; Run Again 5 at 180 s played the first (`requestAd midgame`, `adStarted`, `adFinished`, then `gameplayStart`, the keys and clicks during it doing nothing). Run 6, a wreck right after: "AD Revive" alone; its Run Again: no midgame. Run 7: "AD Double Gifts" (Revive once a session). The next midgame: 185 s after the last ad finished. No error, no warning |
| `fail` (mock, an ad starts then breaks) | The broken rewarded ad: no pay, "No Ad Ready", the toast. The next Run Again 2.4 s later: **no midgame** (before 176ee51 it played one) |
| `keys` (local SDK, mid-50) | As in section 1, and now the ride home: Backspace, P and Escape each ended it, back to the results |
| `look` (mock with the ad 1.5 s late; 1280x720, 907x510, 1920x1080 on a desk, 800x450 touch, the phone) | Frames below and the critic |

**The frames, seen.** The offer, "[video] AD Double Gifts", stands in the row under Run Again at every size, 44 px tall,
the same rank as Photo and Details, its words whole (`desk-look-<size>-offer-results.png`, `cg800-look-800x450-…`,
`phone-look-390x844-…`). The ad blocker's line stands where it would have been, above Details. At 907x510 and on the
phone, while a rewarded ad was asked for, the wait's pill sat on Home and Photo, where the pressed offer already said
"Loading…": fixed in b231b7a (the pill shows only when nothing on screen says it).

**The critic** (a fresh Opus critic at extra effort, given ART.md 10's rules, CrazyGames' ad rules and ten frames, asked
to judge the offer, its state after the ad, the ad blocker's line and the wait): the offer 8 of 10 (clearly an ad and
optional, the same rank as its neighbours, 44 px at every size), after the ad 7, the ad blocker's line 7, the wait 6.
Its faults, worst first, and what I did:

1. The wait's runner track was 1.6:1 and showed no runner in the frame, so a slow fetch looked hung. The wait now sits
   mid-screen over an ink wash, with a hairline and a brighter track (167b546).
2. The ad blocker's line was about 3.9:1 on a warm scene at 800x450 (scene text with no panel). It now wears the game's
   ink halo (ART.md 10's rule for scene text) at weight 800 (167b546).
3. The "Ad" tag was 11 to 12 px with a 2:1 ring, the weakest-drawn thing in the button. Now 12 px or more with the
   secondary edge's ring (167b546).
4. "Gifts Doubled" read as greyed out, not as a reward. Now full strength, its check in marigold, the gifts' colour
   (167b546).
5. The row reflows when the offer's label changes, and the 2 by 2 grid's splits do not line up at 907, 800, 1920 and the
   phone, with the offer the widest secondary. Left to the first lane, which owns the results' layout.
6. On the phone the bottom row ends about 13 CSS px above the screen's edge: the home indicator on an iPhone. For the
   sizes lane, and a real iPhone.

### Batch 6 (after 167b546): the same frames again, seen

At 1280x720, 907x510, 1920x1080, 800x450 (touch) and the phone (`<form>-look3-<size>-*.png`): while a rewarded ad is
asked for, the row shows "[video] AD Loading…" and no pill covers it; the wait between runs is the pill mid-screen over
an ink wash, its runner track visible; "Gifts Doubled" stands at full strength with a marigold check; the ad blocker's
line holds on the warm 800x450 scene and on the phone. No console error or warning in any of the three jobs. I did not
send these to a second critic; the four faults it scored are each fixed as it described, and I looked at every frame.

### Not seen in a browser

- A Basic Launch on CrazyGames' own SDK (only the mock's `adsDisabled`), a real ad's timing, a real ad blocker, iOS
  audio: section 4.
- The release build (`vite build`): every capture is the dev server. The dev-only switches (`?adclock`,
  `?mockAdDelay`, the mock's ads) are behind `import.meta.env.DEV` or `?mockAds=1`, as the mock's were.

## 7. Tests

- `tests/ads.test.ts` (new, 15 tests): which offer a screen shows (first finish, before a purchase, before ads are
  shown to work, Basic Launch, Double Gifts once a run, Revive's rules, the ad blocker's line); what each SDK answer
  teaches; whole sessions through the desk (a Basic Launch asks once and never again; a Full Launch's 3 runs and 3
  minutes, then an offer, then 3 minutes after a rewarded ad; Revive once a session and no midgame after its screen; an
  unfilled first midgame); the ad clock (absent is 3 minutes) and a broken rewarded ad holding the midgame back; the
  completion percentage; happytime.
- `tests/platform.test.ts`: the AdPacing tests' expected gaps changed to the owner's 3 minutes; new facade tests (a
  Basic Launch learnt from `adsDisabled` and never asked again; the ad blocker kept; the busy bracket either way; the
  completion sent whole, clamped and forward only; a midgame that started counts as shown).
- `tests/iosunlock.test.ts` (new, 3 tests): the touch-release gestures armed once, a stopped context resumed, a muted
  one left parked.
- `tests/guards.test.ts`: the happytime and midgame guards follow the new paths.
- The full suite on this branch at 167b546, in the heavy slot with `--maxWorkers=3`: 123 files, 2,195 passed, 6
  expected failures (the round's plain bars, unchanged). `tsc --noEmit -p .` clean.

## 4. What only CrazyGames' QA tool or a real device can check

- **Basic Launch for real.** The local SDK on 127.0.0.1 runs as a Full Launch; only the mock's `adsDisabled` stands in
  for a Basic Launch here. In the QA tool, a Basic Launch game should show no offer at all, and its first midgame (after
  3 runs and 3 minutes, on Run Again) should log `adError midgame adsDisabled` and nothing after it.
- **A real ad's timing**: whether the wait's pill shows under the SDK's own ad layer (it steps aside once `adStarted`
  fires), and the 3-minute cooldown as the SDK counts it (`adCooldown` answers are skips, and say ads work).
- **An ad blocker**: whether `hasAdblock` says yes with the blockers CrazyGames' players use, and the line in the
  results.
- **iOS audio after an interruption** (a call, the app switcher) on a real iPhone in Safari and in the CrazyGames app.
- **`reportGameCompletedPercentage`**: what the platform does with it (restart offers, update notices).

## 5. For the main lane

- Text for DECISIONS (round 10, milestone 4's SDK and ads), in the round's voice:
  - *The ads, as 413 has them.* One desk (`src/platform/ads.ts`). No offer on a first finish or before the first garage
    purchase. No offer until the session's first midgame shows ads work, because the SDK cannot be asked: a Basic
    Launch's `adsDisabled` then hides every ad button for the session. One rewarded offer a screen and one rewarded ad
    a run. Revive once a session, on a wreck past 120 m, never where Run Again may play a midgame. The midgame on Run
    Again after 3 runs and 3 minutes, then at most every 3 minutes. The UI blocked from the ask to the end.
  - *Adblock.* One line where the offer would have been; nothing taken away.
  - *The SDK.* `reportGameCompletedPercentage` from the level toward the Almanac's last page, forward only, sent at
    start; `happytime` for a mountain opened, a rider of The Twelve beaten, a ladder's top or a grudge settled, never a
    best alone; `loadingStart` asked for as the start begins.
  - *Escape.* Backspace ends the ride home; photo mode teaches Backspace. Milestone 0's "Backspace did not close The
    Twelve, medals or the league" was a counting fault in the 907x510 capture.
- The plain bars' scripts leave ad offers out of their counts (`r9-screenbars.ts AD_OFFER`, which `r10-plain.ts`
  imports), from when only the dev server's mock showed them. They show on CrazyGames now. I taught `AD_OFFER` the new
  words so round 9's figures stay as they were; whether the round 10 plain bars should count them is the main lane's
  call. They meet the voice as written (3 words a button, no sentence over 14 words).

## 6. Every hunk in a shared file

Against `round-10` (e1197c7). Line numbers are the base's.

`src/game/app.ts` (every hunk adds or swaps a call; nothing is reordered or reformatted):

| Base line | Function | Hunk |
| --- | --- | --- |
| 6 | imports | `AdPacing` out; `AdDesk`, `completionPercent`, `happyFor`, `adWait`, `adWaitPlaying` and the platform deck's `tr as trAd` in |
| 186 | fields | `private pacing = new AdPacing()` becomes `private readonly ads = new AdDesk(getPlatform())` |
| 357 | fields | `private adblock` removed (the platform keeps the answer) |
| 467 to 471 | `start()` | `loadingStart()` moved before `enterTitle()` and `init()`; `reportCompletion(completionPercent(...))` after `save.rebind` |
| 482 | `start()` | `this.adblock = await hasAdblock()` becomes `await hasAdblock()` |
| 734 to 737 | `wireInput()` | the pad's menu press and the input's presses do nothing while `ads.busy` |
| 750 to 751 | `wireInput()` keydown | Backspace ends the ride home, beside Escape and P |
| 776 | `wirePlatformEvents()` | `adWaitPlaying(playing)` in the ad listener; a new `onAdBusy` listener (`adWait`, `releaseAll`) |
| 2278 to 2312 | `runAgain()`, `home()` | a busy guard at the top of each; `pacing.runEnded()` becomes `ads.runEnded()` (twice); the midgame through `ads.between()` |
| 2335 to 2347 | `revive()` | a busy guard; `ads.rewarded()` for `platform.requestRewarded()`; the toast from the deck; `pacing.adShown` gone (the desk does it) |
| 2367 to 2375 | `doubleGifts()` | the same, and on adError the offer is withdrawn (`canDouble = false`) instead of re-armed |
| 3103 to 3105 | `persistRun()` | the new-best happytime removed |
| 3247, 3256 | `showResults()`, The Twelve | `let duelWon`, set from the settle's pay |
| 3304 | `showResults()`, after `save.flush()` | `happyFor(...)` then `happytime()`; `reportCompletion(...)` |
| 3342 | `showResults()` | `const offer = this.ads.offers({...})` |
| 3382 to 3384, 3411 | the results model | `canRevive`, `canDouble`, `adblockNote` and `spine`'s swap from `offer` |

Other shared files:

| File and base line | Hunk |
| --- | --- |
| `src/ui/contract.ts` 369 | `ResultsModel.adblockNote?: boolean` (optional, new) |
| `src/ui/results.ts` 10 | imports `adNote`, `adTag` (`./adui`) and `tr as trAd` (`./deck/platform`) |
| `src/ui/results.ts` 211 to 214 | the offers' words from the deck, their aria labels, "No Ad Ready" for an answered one, `adNote()` pushed when `m.adblockNote` |
| `src/ui/results.ts` 302 to 306, 333 | `rewarded()`: an optional `aria` argument, the "Ad" tag in place of the "Watch Ad: " span, "Loading…" from the deck |
| `src/ui/photo.ts` 14, 182, 238 | the header comment, Done's `aria-keyshortcuts` and the help row: Backspace for Esc (the deck lane may move these words into `deck/photo.ts`; keep Backspace) |
| `src/audio/engine.ts` 383, after 407 | `unlock()` calls `listenForGestures()`; the field `gestures` and that method, right after `unlock()` |
| `scripts/playtest/r9-screenbars.ts` 89 | `AD_OFFER` knows the new offer words |
| `tests/platform.test.ts` 145 to 185, end | the AdPacing tests' expected gaps (3 minutes, DECISIONS 413); a new block of round 10 facade tests |
| `tests/guards.test.ts` 38 to 55 | the happytime and midgame guards follow the new paths |

New files, this lane's alone: `src/platform/ads.ts`, `src/platform/progress.ts`, `src/ui/adui.ts`, `src/ui/adui.css`,
`src/ui/deck/platform.ts`, `tests/ads.test.ts`, `tests/iosunlock.test.ts`, `scripts/playtest/r10-cg.js` and
`r10-cg.sh`. The platform layer's own files (`facade.ts`, `backend.ts`, `crazygames.ts`, `mock.ts`, `pacing.ts`,
`platform.ts`) are this lane's (the load lane's brief leaves the platform layer here).
