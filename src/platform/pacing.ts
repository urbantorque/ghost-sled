// Midgame ad pacing, on top of the SDK's own cooldown (CrazyGames serves at most one midgame every 3 minutes, and
// counts a rewarded ad in that time: https://docs.crazygames.com/sdk/video-ads/).
//
// Round 10 (the cg lane, DECISIONS 413): a midgame only between runs, at most every 3 minutes. Rules: none until
// `minRunsBeforeFirst` runs have ended and `minMsBeforeFirst` has passed since the session began (CrazyGames suggests
// 3 to 5 minutes of play before the first: https://docs.crazygames.com/resources/midgame-ads-pacing/); after any ad,
// wait for `minRunsBetween` more runs and `minMsBetween` of time. A rewarded ad counts as an ad shown, so a midgame
// never follows one straight away. Until round 10 the gap was 4 runs and 3.5 minutes, from the first 3 runs.

export interface AdPacingOptions {
  minRunsBeforeFirst?: number;
  /** Time from the session's start before the first midgame. */
  minMsBeforeFirst?: number;
  minRunsBetween?: number;
  minMsBetween?: number;
  /** When the session began, on the clock the game passes in (default 0). */
  startMs?: number;
}

export const MIDGAME_GAP_MS = 180000;

export class AdPacing {
  private readonly minRunsBeforeFirst: number;
  private readonly minMsBeforeFirst: number;
  private readonly minRunsBetween: number;
  private readonly minMsBetween: number;
  private readonly startMs: number;
  private runsTotal = 0;
  private runsSinceAd = 0;
  private lastAdMs = -Infinity;

  constructor(opts: AdPacingOptions = {}) {
    this.minRunsBeforeFirst = Math.max(0, opts.minRunsBeforeFirst ?? 3);
    this.minMsBeforeFirst = Math.max(0, opts.minMsBeforeFirst ?? MIDGAME_GAP_MS);
    this.minRunsBetween = Math.max(0, opts.minRunsBetween ?? 1);
    this.minMsBetween = Math.max(0, opts.minMsBetween ?? MIDGAME_GAP_MS);
    this.startMs = opts.startMs ?? 0;
  }

  /** Call when a run ends. */
  runEnded(): void {
    this.runsTotal++;
    this.runsSinceAd++;
  }

  /** Should we request a midgame ad now (between runs, on the Run Again transition)? */
  shouldShowMidgame(nowMs: number): boolean {
    if (this.runsTotal < this.minRunsBeforeFirst) return false;
    if (this.lastAdMs === -Infinity) return nowMs - this.startMs >= this.minMsBeforeFirst;
    return this.runsSinceAd >= this.minRunsBetween && nowMs - this.lastAdMs >= this.minMsBetween;
  }

  /** Call after a midgame or rewarded ad actually showed (rewarded ads also reset the midgame clock). */
  adShown(nowMs: number): void {
    this.lastAdMs = nowMs;
    this.runsSinceAd = 0;
  }
}
