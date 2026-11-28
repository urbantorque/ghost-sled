# Round 10, the play lane: the first ten minutes at CrazyGames' sizes

Milestone 0, D0's audit half. This file grows as the work lands. Status at the top of each section says what is from
the code and what is from captures. A finding from the code is marked (code); one a capture showed is marked (seen,
with the frame); one that only a script counted is marked (script).

Milestone 0 changes nothing a player sees. This lane adds scripts and headless configs only:
`scripts/playtest/r10-play.js`, `r10-play.sh`, `r10-play-bars.mjs` and `.playwright/cg-*-headless.config.json`. No
file under `src/` or `tests/` is touched, so a release built from this branch is the round's base byte for byte.

Output: frames and raw JSON under the main checkout's `shots/r10/play/` (git-ignored), named
`<form>-run<n>-<moment>.png`, one JSON per form and part in `shots/r10/play/raw/`.

## 1. The sizes, and what the layout keys on

Status: code; the layout each size gets is checked in the captures (section 5).

The headless configs (in this worktree, beside the two we had):

| Form | Config | Viewport | DPR | Input | Tier forced |
| --- | --- | --- | --- | --- | --- |
| cg907 | `cg-907-headless.config.json` | 907 x 510 | 1 | mouse, keys | High |
| cg1920 | `cg-1920-headless.config.json` | 1920 x 1080 | 1 | mouse, keys | High |
| cg800 | `cg-800-headless.config.json` | 800 x 450 | 1 | touch, a phone's user agent (`isMobile`) | Medium |
| cg1080 | `cg-1080-headless.config.json` | 1080 x 607 | 1 | touch, a tablet's user agent (`isMobile`) | Medium |
| desk | `cli-headless.config.json` | 1280 x 720 | 1 | mouse, keys | High |
| phone | `mobile-headless.config.json` | 390 x 844 | 2 | touch | Medium |

CrazyGames' gameplay page lists more sizes than the brief does
(https://docs.crazygames.com/requirements/gameplay/): desktop in the page 907x510, 1216x684, 1077x606 and 821x462;
desktop fullscreen 1366x768, 1920x1080, 1536x864 and 1280x720; mobile 800x450; tablet 1080x607. The smallest desktop
size is 821 x 462, not 907 x 510. D4 should add it: it is between our two short-landscape breakpoints (below).

What the layout keys on (code):

- **Aspect, first.** `(max-aspect-ratio: 1/1)` is the portrait layout (12 rules), `(min-aspect-ratio: 1/1)` the
  landscape one. In script, `innerWidth < innerHeight` is "tall" (`app.ts:119` the title reel, `hud.ts:1674` the HUD,
  `reelshow.ts:317`, `chaos.ts:506`). Every CrazyGames size is landscape, so every one gets the desk layout.
- **Height, in landscape.** `max-height: 560px` (`style.css:5125`, `6132`), `max-height: 520px` (`screens.css:936`,
  `story.css:570`), `max-height: 460px` (`photo.css:327`), `min-height: 561px` (`style.css:4113`). So 800x450 gets
  all three short rules; 907x510 gets the 560 and 520 rules; 1080x607 and up get none.
- **Width.** `min-width: 901px` in landscape (`style.css:3982`), `min-width: 1700px` (`story.css:595`), and four
  narrow-portrait rules (520, 420, 389, 339 px). 800x450 misses the 901 rule; 907x510 just makes it.
- **The type unit.** `--u` on the overlay is `clamp(14px, 8px + 0.9vmin, 18px)`; on the HUD, the notices and the fx
  layer in landscape it is `clamp(14px, 7.5px + 1.25vh, 22px)` (`style.css:592-601`, `hud.ts:1258-1268`). So the HUD's
  unit is 14 px at 450 and 510 high, 15.1 at 607, 16.5 at 720 and 21 at 1080. The overlay's unit is 14 px at every
  CrazyGames size but 1920x1080 (17.7). The smallest size class, `--fs-xs: max(11px, 0.76em)` (`tokens.css:83`, a
  tag or a keycap), is 11 px wherever the unit is under 15.8 px: at 907x510, 800x450, 1080x607 and the phone. That is
  under the brief's 12 px bar by design.
- **Pointer, not device.** `(pointer: coarse)` picks the input mode at boot (`input.ts:63`: touch, else keyboard),
  the quality guess (`quality.ts:45`: touch starts on Medium), hides Ultra in settings (`app.ts:1582`), and gives the
  garage's tabs 44 px (`style.css:5918`). `(hover: hover)` gates hover styles (9 rules). After boot the mode follows
  the last input used (`input.ts` pointerDown, keydown).
- **The SDK's device type** (`systemInfo.device.type`, `crazygames.ts:214`) is read but used only to pick
  `navigator.share` for a challenge link (`app.ts:2934`, `2950`). Nothing in the layout reads it. CrazyGames asks for
  the reverse: use systemInfo for device-specific layouts and not touch detection
  (https://docs.crazygames.com/requirements/technical/). `pointer: coarse` is not the `ontouchstart` or
  `maxTouchPoints` test the page names, and a touch laptop's primary pointer is fine, so the risk is small.

## 2. The HUD (pending captures)

## 3. The cards (pending captures)

## 4. The teaching (pending captures)

## 5. The first results, and every screen at the four sizes (pending captures)

## 6. Escape

Status: code, with the key checks in the captures to come.

No custom fullscreen button: nothing in `src/`, `index.html` or `public/` calls `requestFullscreen` (code).

| Surface | Escape | Backspace | P | On screen | Code |
| --- | --- | --- | --- | --- | --- |
| Title | nothing | nothing | nothing | the doors and Ride | `ui.ts:155-162` back() finds nothing to close |
| A room (Daily and Cup, Progress) | closes it | closes it | nothing | Close (`close-room`) | `ui.ts:161`, `kit9.ts:67` closeTopSheet |
| A view pushed in a room (league, The Twelve, medals, a mountain's board) | back to the room | back to the room | nothing | Back (`close-view`) | `kit9.ts:67` |
| The books (Almanac, Spirit Album; an album page over its contents) | closes the top one | the same | nothing | Close or Back (`close-books`, `close-page`) | `menus.ts:982-999` closeTop |
| Settings (from the title or the pause card) | closes it | closes it | nothing | Close or Back (`close-settings`) | `menus.ts:982` |
| The garage | closes it (its own handler) | closes it (back()) | nothing | Close | `garage.ts:115-121` (Escape only), `menus.ts:986` |
| The garage's purchase moment | any key or tap skips it | the same | the same | a tap | `garage.ts:115` comment |
| A run | nothing | nothing | pauses | the pause button (icon only, `aria-label` Pause) | `app.ts:749`, `hud.ts:836` |
| The pause card | nothing | nothing | resumes | Resume (with its P key on it), Settings, Photo, Home | `app.ts:749`, `menus.ts:286`, `menus.ts:982` (the pause card is not a sheet) |
| Photo mode | leaves | leaves | leaves | Done | `photo.ts:389`; its help lists "Esc done" (`photo.ts:238`), the one place the game teaches Escape |
| The results, first view | nothing | nothing | nothing | Run Again (Space, Enter), Home, Photo, Details | `app.ts:752-755` |
| Details | closes it | closes it | nothing | Back (`close-details`) | `results.ts:251`, `kit9.ts:67` |
| Watch Your Run (the reel) | skips it | skips it | nothing (Space and K pause it) | Skip | `reelui.ts:64-75` |
| Save Clip, recording | (the reel's keys) | | | Cancel | `reelui.ts` |
| The ride home as a spirit | ends it | nothing | ends it | none; it ends by itself at the town | `app.ts:751`, `app.ts:2494` |
| The pad | B closes the top sheet; Start pauses | | | | `padnav.ts`, `input.ts` header |

What this means for CrazyGames (code):

- **Nothing needs Escape.** Every surface that Escape closes also closes with Backspace and its own on-screen button,
  and the pause card has never answered Escape. The one surface with no on-screen way out is the ride home as a
  spirit: Escape or P end it, Backspace does not, and on touch it plays to the town (a few seconds over the line,
  `app.ts:2494`). It ends by itself, so it does not trap a player, but it is the one place Backspace does not work.
- **In fullscreen Escape leaves fullscreen first** (the browser takes it), so a player who uses it presses it twice.
  That is the brief's section 1 line, and it holds.
- **Photo mode's help teaches Escape** ("Esc done", `photo.ts:238`). Under section 8 item 9's default it should teach
  Backspace or P (both work there).
- **The pause button is a lone icon** with no word or key on it (`hud.ts:836-843`). It is the only way to pause on
  touch.

## 7. The SDK against the docs

Status: code, checked against https://docs.crazygames.com/sdk/game/, `/sdk/intro/`, `/sdk/video-ads/`, `/sdk/data/`,
`/sdk/user/` and `/sdk/banners/` (read 29 November 2026). Captures to come check what the dev server's platform is
and what the ad offers do.

| Call | What the docs ask | Where the game calls it, and when | Matches |
| --- | --- | --- | --- |
| SDK script | `crazygames-sdk-v3.js` in the page head, before the game | injected by `loadCrazySdk` (`crazygames.ts:90-103`) after the first frame, 2.5 s timeout | yes; the game falls back to the mock if it is late |
| `init()` | await it, on the loading screen | `facade.ts:179` (3 s timeout), from `app.ts:467` | yes |
| `environment` | call the SDK only in `local` or `crazygames`; in `disabled` every call throws | `facade.ts:188-197`: anything else keeps the mock | yes |
| `loadingStart()` | when loading begins | `app.ts:470`, once init has settled | late: the first course is already building by then (up to 5.5 s if the SDK is slow). Optional in the docs |
| `loadingStop()` | when loading is done and play is about to start | `app.ts:484`, when the title is interactive | yes |
| `gameplayStart()` | whenever play starts or resumes: start, resume, revive, next level | `app.ts:2179` (every run start: Ride, Run Again, a night's next leg), `2330` (unpause), `2361` (revive); the facade holds it while an ad is asked for or plays (`facade.ts:240-246`) | yes. Not sent for the ride home as a spirit (`app.ts:2425`), which the player steers outside the race: a judgement call |
| `gameplayStop()` | at every break: a menu, a level's end, pause; never on focus loss | `app.ts:3006` (the finish line), `3020` (a crash), `2314` (Home), `2325` (a pause the player asked for; a hidden tab pauses without it, `app.ts:765`), `facade.ts:222` (before any ad) | yes |
| `happytime()` | special achievements, sparingly; not level completions | `app.ts:3105` (a best that beats an older best, once a run), `app.ts:4283` (a grudge settled); at most once in 120 s (`facade.ts:117-122`) | mostly. A new player's early runs are bests nearly every time, so it fires about every other run then |
| `reportGameCompletedPercentage(n)` | 0 to 100; forward-moving; 100 at a meaningful end; the corrected value on game start | not called | missing. Milestone 4 asks for it from Rider Rank or mastery |
| `settings.muteAudio` and `addSettingsChangeListener` | the SDK's mute wins over the game's own sound toggle | `app.ts:477` at boot, `app.ts:778` the listener, both as the `'sdk'` mute reason; mutes stack (`engine.ts:471`), so Sound On cannot lift it | yes |
| `settings.disableChat` | disable chat if there is one | no chat | n/a |
| `ad.requestAd('midgame')` | at natural breaks; mute and pause on adStarted, resume on adFinished or adError; block the UI until one of them | `app.ts:2301-2307`, only on Run Again, paced by `pacing.ts` (none in a session's first 3 runs, then 4 runs and 3.5 min apart) | mostly. The results go, but Run Again's keys are not blocked while the ad is asked for (to check in the captures) |
| `ad.requestAd('rewarded')` | opt-in; reward only on adFinished; never on a gameplay screen; never on adError | Revive (`app.ts:2334`, a wreck's results past 120 m, once a run) and Double Gifts (`app.ts:2365`, any results with gifts) | reward only on adFinished: yes. See the ads facts below |
| adError codes | `adsDisabled` (replaces `adsDisabledBasicLaunch`), `unfilled`, `adblock`, `adCooldown`, `other` | `facade.ts:16` skips `adCooldown`, `unfilled`, `adsDisabledBasicLaunch` | a stale name: `adsDisabled` now counts as an error. It only changes the result's label: Run Again goes on either way |
| `ad.hasAdblock()` | the game must still work; a feature may be turned off for adblock users with a notice saying why (not a popup) | `app.ts:482` once at boot; the two offers hide (`app.ts:3382-3383`) | the offers hide with no notice |
| `data` getItem, setItem, removeItem | rely on the Data Module; read before writing; 1 MB; the "Progress Save" toggle must be on at submission | `crazygames.ts:117-189`: a one-time copy of `ghostsled.*` keys, then every save through it, spilling to localStorage on a failed write | yes. The owner ticks Progress Save at submission. The save's size against 1 MB is to check |
| `user.isUserAccountAvailable`, `getUser()` | show the username; null is a guest | `app.ts:479`: names the save's rider on a first run | yes |
| `user.systemInfo` | device type and locale for device-specific play | `crazygames.ts:207-215`; see section 1 | partly |
| `game.inviteLink`, `getInviteParam` | | `app.ts:2931`, `2941`, `790` | yes |
| `game.isOfflineMode`, `setGameContext`, banners | optional | not used | n/a (no banners is section 8's default) |

What the mock does that the real SDK does not (code, `mock.ts`):

- It has ads only on the dev build or with `?mockAds=1` (`mock.ts:147`). The CrazyGames backend has them always
  (`crazygames.ts:193`).
- Its ad is a 2 s overlay that always fills and starts at once (`mock.ts:177-207`). It never answers `adCooldown` or
  `unfilled` unless asked (`?mockAdFail=<code>`), and never answers with the SDK's own cooldown.
- Its adblock check is false unless `?mockAdFail=adblock`.
- Its happytime draws confetti (`mockfx.ts`); the site does that on CrazyGames.
- Its storage is localStorage alone: no 1 MB limit, no sync, no save debounce.
- Its device type is guessed from the user agent; its mute comes from `?mockMute=1` and never changes.

**Would "Watch Ad: Double Gifts" show on CrazyGames today? Yes** (code). The CrazyGames backend reports ads available
whatever the launch stage (`crazygames.ts:193`), and the offer shows on every results screen that paid gifts
(`app.ts:3383`) unless the adblock check said yes. It does not show on the live gh-pages build only because the SDK's
environment there is `disabled`, so the game keeps the mock, and the mock has no ads outside the dev build.

- In Full Launch it works as the docs ask: the reward only on adFinished, a toast on adError, one ad a reward.
- In **Basic Launch** CrazyGames serves no ads: the SDK answers `adsDisabled`. The game then shows "No ad available.
  Try again in a moment." and puts the button back (`app.ts:2368-2373`). Revive says "No ad available, so no revive
  this run" and goes. The ads page says a Basic Launch game with the ads SDK must run as if ads were off, with "no
  rewarded buttons without effect", or it is rejected (https://docs.crazygames.com/requirements/ads/). Today that is
  a rejection risk for a Basic Launch.

**iOS audio** (code). CrazyGames asks for `AudioContext.resume()` inside a user gesture, touchend or click, after an
interruption (https://docs.crazygames.com/requirements/technical/). The game calls `audio.unlock()` on `pointerdown`
at capture (`app.ts:757`), on `keydown` (`app.ts:748`), on the input's presses (`app.ts:737`) and on every button's
click through its UI sound (`dom.ts:79-81`, `app.ts:450-453`). `unlock()` resumes a context that is not running
(`engine.ts:382-406`). For a touch, the HTML spec counts `pointerup` and `touchend` as activation, not `pointerdown`,
so mid-run, where the only touches are steering on the canvas, a suspended context is asked to resume outside an
activation and Safari may refuse. It comes back on the next button press (pause, a results button). A `touchend` or
`pointerup` unlock would close the gap. Chrome lets a page with sticky activation resume without a fresh gesture, so a
Chrome test cannot show this; it needs an iPhone.

## 8. CrazyGames' requirements that bite

Status: code and docs (read 29 November 2026).

(pending)

## 9. The clear bars, and today's figures (pending)

## 10. Section 1 "Design", line by line (pending)

## 11. How to run it again (pending)
