// Round 10 (the cg lane, DECISIONS 413): the ads, in one place. The app asks this desk which offer a results screen
// shows and whether Run Again plays a midgame; the desk asks the platform for the ad. The rules, with the CrazyGames
// page each comes from (https://docs.crazygames.com/requirements/ads/ unless named):
//
// - No ad until the player has played a while ("Ads and purchases should not appear until the player has had a
//   reasonable amount of gameplay"): none on the save's first run (no ad on a first finish), and no rewarded offer
//   before the player's first garage purchase (the owner's word).
// - No offer until the session has shown that ads work. The SDK has no way to ask before an ad is requested
//   (https://docs.crazygames.com/sdk/video-ads/: Basic Launch is only ever an adsDisabled error), and a Basic Launch
//   game is rejected if a rewarded button does nothing. So the first midgame between runs is the test: once the SDK
//   has started an ad, or answered "no ad right now" (unfilled, adCooldown), the offers may show; if it answers
//   adsDisabled, nothing ever asks again and no ad button shows for the rest of the session.
// - One rewarded offer a screen, one rewarded ad a run, never chained: one ad for one reward, and after any ad the
//   next midgame waits 3 minutes (pacing.ts).
// - Double Gifts on a results screen whose run paid gifts. The reward only on adFinished; on adError the offer turns
//   into a quiet "No Ad Ready" until the next results (no second request from the same screen).
// - Revive: "Don't offer a rewarded ad every time the player dies" and, between two runs, a midgame with a restart or
//   a rewarded ad to keep playing, "but not both". So Revive is offered once a session at most, on a wreck past
//   120 m, and only on a screen whose Run Again would play no midgame; a screen that offered it plays none after it.
//   CrazyGames' own guide caps revives at once a session (https://docs.crazygames.com/resources/rewarded-ads-deep-dive/).
// - An ad blocker: the game plays as ever, and where an offer would have been the results say why there is none
//   ("Don't use popups", never a penalty).
// - The midgame only on Run Again between runs (pacing.ts: after 3 runs and 3 minutes, then at most every 3 minutes).

import { AdPacing, MIDGAME_GAP_MS } from './pacing';
import { urlParam } from './backend';
import type { Platform } from './platform';

/** A wreck must have gone this far for Revive to be worth an ad (as before round 10). */
export const REVIVE_MIN_M = 120;

/** What the session has learnt about ads: not yet asked, shown to work, or switched off (Basic Launch). */
export type AdsState = 'unknown' | 'on' | 'off';

/** One results screen, as the offers see it. */
export interface OfferFacts {
  /** The save's runs, this one counted: 1 on a first finish. */
  runs: number;
  /** The player has bought something in the garage. */
  bought: boolean;
  /** Gifts this run paid. */
  gifts: number;
  /** The run ended in a wreck, not over the line. */
  wreck: boolean;
  distance: number;
  /** A revive was asked for this run (one a run, used or not). */
  reviveUsed: boolean;
  /** The gifts of this run were doubled. */
  doubled: boolean;
}

export interface OfferState extends OfferFacts {
  ads: AdsState;
  adblock: boolean;
  /** Revive has been offered once this session. */
  reviveOffered: boolean;
  /** Run Again from this screen would play a midgame. */
  midgameDue: boolean;
}

export interface Offers {
  /** The one ad offer on this screen, or none. */
  offer: 'revive' | 'double' | null;
  /** An ad blocker is on where an offer would have been: the screen says so instead. */
  adblock: boolean;
}

const NONE: Offers = { offer: null, adblock: false };

/** The offer a results screen shows. Pure, for the tests. */
export function pickOffer(s: OfferState): Offers {
  if (s.runs <= 1 || !s.bought || s.ads === 'off') return NONE;
  // (A revive watched means this is the run's second card: its one rewarded ad is spent.)
  if (s.reviveUsed || s.doubled) return NONE;
  const revive = s.wreck && s.distance > REVIVE_MIN_M && !s.reviveOffered && !s.midgameDue;
  const double = s.gifts > 0;
  if (!revive && !double) return NONE;
  if (s.adblock) return { offer: null, adblock: true };
  if (s.ads !== 'on') return NONE;
  return { offer: revive ? 'revive' : 'double', adblock: false };
}

/** The ads state an SDK answer teaches. An ad that started, or "none right now", says ads work this session. */
export function learnFrom(was: AdsState, outcome: { ok: true } | { ok: false; code: string }): AdsState {
  if (outcome.ok) return 'on';
  if (outcome.code === 'adsDisabled' || outcome.code === 'adsDisabledBasicLaunch') return 'off';
  if (outcome.code === 'unfilled' || outcome.code === 'adCooldown') return was === 'off' ? 'off' : 'on';
  return was;
}

function devBuild(): boolean {
  try {
    return import.meta.env.DEV === true;
  } catch {
    return false;
  }
}

export class AdDesk {
  private readonly pacing: AdPacing;
  private readonly now: () => number;
  /** Revive has been offered once this session. */
  private reviveOffered = false;
  /** The screen up now offered Revive: its Run Again plays no midgame. */
  private reviveHere = false;

  constructor(
    private readonly platform: Platform,
    opts: { now?: () => number; pacing?: AdPacing } = {},
  ) {
    this.now = opts.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
    // (Dev server only, for the captures: `?debug&adclock=<s>` stands for the 3 minutes. The release has none of it.)
    // (Absent, it is the 3 minutes: Number(null) would read as 0.)
    const raw = devBuild() ? urlParam('adclock') : null;
    const clock = raw === null || raw.trim() === '' ? NaN : Number(raw);
    const gap = Number.isFinite(clock) && clock >= 0 ? clock * 1000 : MIDGAME_GAP_MS;
    this.pacing = opts.pacing ?? new AdPacing({ startMs: this.now(), minMsBeforeFirst: gap, minMsBetween: gap });
  }

  /** An ad is asked for or playing: the game takes no input and starts nothing until it ends. */
  get busy(): boolean {
    return this.platform.adBusy;
  }

  /** A run has ended (Run Again's count for the pacing). */
  runEnded(): void {
    this.pacing.runEnded();
  }

  /** Whether Run Again from the screen up now would play a midgame. */
  midgameDue(): boolean {
    return this.platform.adsAvailable && this.platform.adsState !== 'off' && !this.reviveHere && this.pacing.shouldShowMidgame(this.now());
  }

  /** The offer this results screen shows. Remembers a Revive offered (once a session; no midgame after it). */
  offers(f: OfferFacts): Offers {
    // (The second card of a revived run is the same break: a midgame is still not due after it.)
    const here = this.reviveHere && f.reviveUsed;
    if (!here) this.reviveHere = false;
    const o = pickOffer({
      ...f,
      ads: this.platform.adsAvailable ? this.platform.adsState : 'off',
      adblock: this.platform.adblock,
      reviveOffered: this.reviveOffered,
      midgameDue: !here && this.midgameDue(),
    });
    if (o.offer === 'revive') {
      this.reviveOffered = true;
      this.reviveHere = true;
    }
    return o;
  }

  /** Run Again's break: a midgame when one is due, resolving when the next run may start; null when none is (the run
   *  starts at once). */
  between(): Promise<void> | null {
    const due = this.midgameDue();
    this.reviveHere = false;
    if (!due) return null;
    return this.platform.requestMidgame().then((r) => {
      if (r === 'shown') this.pacing.adShown(this.now());
    });
  }

  /** A rewarded ad for the offer pressed. True only once the ad finished. An ad that started counts for the pacing
   *  whatever its end (the player saw it), so no midgame follows it straight away. */
  async rewarded(): Promise<boolean> {
    const ok = await this.platform.requestRewarded();
    if (ok || this.platform.adStartedLast) this.pacing.adShown(this.now());
    return ok;
  }
}
