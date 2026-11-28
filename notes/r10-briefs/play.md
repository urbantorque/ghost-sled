You are the `play` lane of round 10 of Ghost Sled (a stylised downhill sled racer for the browser and CrazyGames:
Vite, TypeScript, three.js). Your job is the audit half of milestone 0's D0: **play the first ten minutes as a new
player at CrazyGames' sizes and ours, list every HUD element and card and when it shows, list every place the game
relies on Escape, check the SDK against CrazyGames' docs, and write section 2's "Clear" bars as scripts that print
today's figures.** The sketch lane designs the new HUD, first minute and first results from your lists while you work.

Repo: `C:\Users\roger\OneDrive\Desktop\Ghost Sled`. Your worktree: `...\.claude\worktrees\r10-play` on branch
`r10-play`. Read `notes/r10-lanes.md` in your worktree first; its rules hold (one browser on the machine through the
slot, shared with two other lanes, so batch; CRLF; the trailer; no edits to DECISIONS, README or ART; output under
`C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/play/`; your port 4930). Then read the brief
`prompts/round-10-ready-for-crazygames.md` (all; section 1 "Design", section 2 "Clear", section 4 D0, D1 to D5 and
milestone 4, section 8 items 1, 3, 8 and 9 closely), ART.md 10, DECISIONS 396, 399, 404 and 406, and
`src/platform/crazygames.ts`, `facade.ts`, `platform.ts`, `pacing.ts` and `mock.ts`. Then CrazyGames' pages:
https://docs.crazygames.com/requirements/intro/ and its technical, gameplay, quality and ads pages, and
https://docs.crazygames.com/sdk/game/ (and the SDK's data, ad, user and environment pages if the game uses them).

## The items

1. **Sizes.** Headless configs in your worktree for CrazyGames' reviewer sizes at DPR 1: 907x510, 1920x1080, 800x450
   (mobile, landscape, with touch and a mobile user agent) and 1080x607 (tablet, touch), beside ours (1280x720 and the
   390x844 DPR 2 phone). Note what the game's layout code keys on (width, height, aspect, pointer, touch) and which
   layout each size gets.
2. **The first ten minutes, as a new player.** A fresh save (`?debug&save=fresh` on your dev server, then the release
   build for anything timed), at 907x510 and 800x450 landscape, and at 1280x720 and the phone: the first visit to Ride,
   the first ride, its results, Run Again, runs 2 to 5, and the first rooms a new player would open. Use a pilot that
   plays (the pool's replay or the review script's pinned rider) and say which. Frames every few seconds during a
   ride and at every screen, named `<size>-<run>-<moment>.png`, with each screen's visible text and controls in one
   JSON per size (reuse `r10-review.js` and `r9-truth.js` where you can). From them:
   - **every HUD element**: what it is, where it sits at each size, when it appears and goes, how long it stays, what
     triggers it, its words, and whether a new player could know what it means; count what is always on screen and
     what shows at once at the busiest moment of each run;
   - **every card** (set pieces, rewards, notices, toasts, hint pills, the lantern meter's prompts, duels, showdowns):
     the same, and how many show at once;
   - **the teaching**: which controls are taught, when, with which glyphs, on which input (keyboard, touch, pad);
     whether touch controls are ever shown; how long until a new player has steered, popped and crouched;
   - **the results**: the first finish's buttons and cards, which systems they name, and which of those the player has
     met;
   - **every screen at the four CrazyGames sizes**: is it readable and laid out (cut text, overlap, scroll that hides
     the primary, text under 12 px at DPR 1); touch targets under 44 px, and whether they are thumb-reachable in
     landscape.
   Also mid-5, mid-20 and mid-50 fixtures for the HUD at a busier stage, at 907x510 and 800x450.
3. **Escape.** Every place the game relies on Escape: each screen, sheet, popover, pause, photo mode and the garage;
   what Escape, Backspace, P and the on-screen buttons each do there; what happens in fullscreen (Escape leaves
   fullscreen first). A table, with the code line for each handler. Is there any custom fullscreen button?
4. **The SDK against the docs.** For each call the docs ask for (gameplayStart and gameplayStop, loadingStart and
   loadingStop, muteAudio, happytime, reportGameCompletedPercentage if it exists in the current SDK, the data module,
   the ad module's midgame and rewarded calls with adStarted, adFinished and adError, adblock detection, the
   environment checks): where the game calls it today (file and line), when, and whether that matches the docs and
   section 4 milestone 4 (gameplayStart on a run's start, resume and revive; gameplayStop on menus, results and pause,
   never on focus loss). What the mock platform does that the real one does not. Whether "Watch Ad: Double Gifts"
   would show on CrazyGames today and why not. iOS audio: does audio resume on a tap after a suspend (read the audio
   core's unlock path; test what you can in the browser with a suspended context). List CrazyGames' requirements that
   bite this game (technical, gameplay, quality, ads, mobile), with the URL and whether the game meets each today.
5. **The clear bars, printing today's figures.** From section 2 "Clear", as scripts over your captures (or tests over
   the harness where they are pure): what is always on the HUD (at most four, position and time first), what shows
   at once mid-run and how long each transient stays (gone within 2 s, at most one card at a time), the first
   finish's one button and the systems its cards name, every screen at the four sizes (cut, overlap, text size), touch
   targets of 44 px or more, nothing relying on Escape, no custom fullscreen button, no console errors. Say what each
   script can and cannot tell.
6. **Check section 1 "Design" line by line:** what is right, what is wrong, what it missed, with the frame or the code
   line for each.

## Deliver

Commits on `r10-play`; `notes/r10-play.md` with the size table, the HUD and card inventories, the teaching timeline,
the first results' audit, every screen at the four sizes, the Escape table, the SDK table and the requirements that
bite, the bars and today's figures, the line-by-line check, and how to re-run everything. Write the HUD and card
inventories into your notes as soon as they exist: the sketch lane designs from them. Stop your server and close your
browser at the end. Your final message: what you found (biggest first), today's figures on every bar, the SDK's gaps,
and what the owner must decide (the ads decision's facts above all).
