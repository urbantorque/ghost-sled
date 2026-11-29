You are the `cg` lane of round 10 of Ghost Sled. Your job is milestone 4's SDK, the ads as the owner decided, Escape,
and CrazyGames' technical rules: **the game passes CrazyGames' review for a Full Launch, and breaks no rule in a Basic
Launch.**

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-cg` on branch `r10-cg`,
port 4970. Read `notes/r10-lanes.md` first (its build-lane rules hold), then DECISIONS 409 to 413 (413's ads decision
above all), then `notes/r10-play.md` 6, 7 and 8 (Escape, the SDK against the docs, the requirements that bite, with
file and line for each). Then the brief `prompts/round-10-ready-for-crazygames.md` sections 2 ("Clear"), 4 (milestone
4) and 6, and CrazyGames' pages the play lane cites (https://docs.crazygames.com/requirements/ads/ and
https://docs.crazygames.com/sdk/game/ first).

## Yours

- **The ads, as decided** (413): no ad on a first finish; rewarded Double Gifts on the results from the player's first
  garage purchase, never chained, never on adError; the midgame only on Run Again between runs, at most every 3
  minutes; Revive limited (decide the rule from the docs: not on every wreck, and never on a results screen where Run
  Again may play a midgame) and say why; no banners. The UI is blocked while an ad is asked for and plays (Run Again's
  keys today still reach `runAgain()`).
- **Basic Launch.** Every ad button is hidden when the SDK says ads are off (`adsDisabled`, the current name of the old
  `adsDisabledBasicLaunch`). Find how the game can know before showing a button, and test it with the mock
  (`?mockAdFail=adsDisabled`).
- **Adblock.** A short notice in the results where an offer would have been, never a popup and never a penalty.
- **The SDK:** `reportGameCompletedPercentage` from the player's level or mastery (forward only, 100 at a real end, the
  value sent at start); `happytime` only for a real achievement (not a new player's every early best); `loadingStart`
  as loading begins; the data module as today. Check each call against the docs again.
- **Escape.** Nothing relies on it: Backspace, P and on-screen buttons do every job. Backspace closes The Twelve,
  medals and the league (it does not today). Photo mode's help names Backspace, not Esc. Escape stays an extra Back
  outside fullscreen.
- **The technical rules:** `user-select: none` and `-webkit-touch-callout: none` on the body; iOS audio unlocks on
  `touchend` and `pointerup` too (the load lane builds the sound engine on idle; you own the unlock's gestures, in
  `src/audio/engine.ts`'s unlock path only).
- **Your deck file:** `src/ui/deck/platform.ts` for every word you add or change (the offers, the notices, the adblock
  line).

Not yours: the results' layout (the first lane; you change only whether an offer shows and what happens when it is
pressed), the HUD, the sound engine's start (the load lane), other screens' words (the deck lane).

## Prove it

On the dev server with CrazyGames' local SDK (the play lane found it loads on 127.0.0.1) and with the mock's failure
switches: a first finish shows no ad; Double Gifts appears after a first purchase and pays only on adFinished; a
midgame plays on Run Again no sooner than 3 minutes after the last; Basic Launch hides every offer; adblock shows the
notice; Backspace closes every surface (a table); the SDK's calls logged in order through a session. The console stays
clean. Tests for the pure rules (pacing, when an offer shows, the completion percentage).

## Deliver

Commits on `r10-cg`; `notes/r10-cg.md` (each requirement, what changed, how it was checked, every hunk in a shared
file, what only CrazyGames' QA tool or a real iPhone can check); your final message.
