# Round 10, the cg lane: the SDK, the ads, Escape and CrazyGames' technical rules

Status: started 29 November 2026. Written as I go; each section says what is code, script or seen.

## 0. For the other lanes

- **`src/ui/deck/platform.ts` is this lane's** (the cg brief names it: the ad offers, the ad notices, the adblock line
  and the platform's toasts). The deck lane's brief also lists a `platform.ts`. To keep one file at the merge, the deck
  lane can leave it to this lane, or add its own ids to it after this lane merges.
- **Shared files** I touch are listed with every hunk in section 9.
- **The load lane**: the iOS unlock's extra gestures (`touchend`, `pointerup`) go inside `src/audio/engine.ts`'s unlock
  path. The `pointerdown` listener in `app.ts` that builds the engine stays yours.
