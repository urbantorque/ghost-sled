import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdDesk, type AdsState, type OfferFacts, type OfferState, REVIVE_MIN_M, learnFrom, pickOffer } from '../src/platform/ads';
import { AdPacing } from '../src/platform/pacing';
import type { Platform } from '../src/platform/platform';
import { completionPercent, happyFor } from '../src/platform/progress';
import { PAGES, xpToPage } from '../src/game/almanac';

// Round 10 (the cg lane, DECISIONS 413): the ads' pure rules (src/platform/ads.ts) and what the platform is told about
// progress (src/platform/progress.ts). No ad on a first finish; Double Gifts from the first garage purchase, one ad a
// reward; Revive once a session and never where Ride Again may play a midgame; no offer until the session has shown ads
// work, so a Basic Launch never shows one; an ad blocker's line where an offer would have been.

const MIN = 60000;

function facts(p: Partial<OfferFacts> = {}): OfferFacts {
  return { runs: 6, bought: true, gifts: 40, wreck: false, distance: 4500, reviveUsed: false, doubled: false, ...p };
}

function state(p: Partial<OfferState> = {}): OfferState {
  return { ...facts(p), ads: 'on', adblock: false, reviveOffered: false, midgameDue: false, ...p };
}

describe('which offer a results screen shows', () => {
  it('shows no ad on a first finish, before a first purchase, or until the session has shown ads work', () => {
    expect(pickOffer(state({ runs: 1 }))).toEqual({ offer: null, adblock: false });
    expect(pickOffer(state({ runs: 1, wreck: true, distance: 900 }))).toEqual({ offer: null, adblock: false });
    expect(pickOffer(state({ bought: false }))).toEqual({ offer: null, adblock: false });
    expect(pickOffer(state({ ads: 'unknown' }))).toEqual({ offer: null, adblock: false });
    expect(pickOffer(state()).offer).toBe('double');
  });

  it('shows nothing at all in a Basic Launch, not even the ad blocker line', () => {
    expect(pickOffer(state({ ads: 'off' }))).toEqual({ offer: null, adblock: false });
    expect(pickOffer(state({ ads: 'off', adblock: true, wreck: true, distance: 900 }))).toEqual({ offer: null, adblock: false });
  });

  it('offers Double Gifts only on a run that paid gifts, once a run', () => {
    expect(pickOffer(state({ gifts: 0 })).offer).toBeNull();
    expect(pickOffer(state({ doubled: true })).offer).toBeNull();
    // The second card of a revived run: its one rewarded ad is spent.
    expect(pickOffer(state({ wreck: true, reviveUsed: true })).offer).toBeNull();
  });

  it('offers Revive on a wreck past 120 m, once a session, never where a midgame may follow, one offer a screen', () => {
    const wreck = { wreck: true, distance: REVIVE_MIN_M + 1 };
    expect(pickOffer(state(wreck))).toEqual({ offer: 'revive', adblock: false });
    expect(pickOffer(state({ ...wreck, distance: REVIVE_MIN_M })).offer).toBe('double');
    expect(pickOffer(state({ ...wreck, reviveOffered: true })).offer).toBe('double');
    expect(pickOffer(state({ ...wreck, midgameDue: true })).offer).toBe('double');
    expect(pickOffer(state({ ...wreck, gifts: 0, midgameDue: true })).offer).toBeNull();
  });

  it('with an ad blocker says why in place of an offer, and only where one would have been', () => {
    expect(pickOffer(state({ adblock: true }))).toEqual({ offer: null, adblock: true });
    expect(pickOffer(state({ adblock: true, ads: 'unknown' }))).toEqual({ offer: null, adblock: true });
    expect(pickOffer(state({ adblock: true, gifts: 0 }))).toEqual({ offer: null, adblock: false });
    expect(pickOffer(state({ adblock: true, runs: 1 }))).toEqual({ offer: null, adblock: false });
    expect(pickOffer(state({ adblock: true, bought: false }))).toEqual({ offer: null, adblock: false });
  });
});

describe('what the SDK answers teach', () => {
  it('an ad shown or "none right now" means ads work; adsDisabled means a Basic Launch; the rest says nothing', () => {
    expect(learnFrom('unknown', { ok: true })).toBe('on');
    expect(learnFrom('unknown', { ok: false, code: 'adsDisabled' })).toBe('off');
    expect(learnFrom('on', { ok: false, code: 'adsDisabledBasicLaunch' })).toBe('off');
    expect(learnFrom('unknown', { ok: false, code: 'unfilled' })).toBe('on');
    expect(learnFrom('unknown', { ok: false, code: 'adCooldown' })).toBe('on');
    expect(learnFrom('off', { ok: false, code: 'unfilled' })).toBe('off');
    for (const code of ['adblock', 'other', 'timeout']) expect(learnFrom('unknown', { ok: false, code })).toBe('unknown');
  });
});

/** A platform whose ad answers the test scripts: a midgame's or a rewarded's outcome sets what the session learnt. */
function fakePlatform(answer: { midgame: 'shown' | 'disabled' | 'unfilled'; rewarded?: boolean; started?: boolean }) {
  const asked: string[] = [];
  const p = {
    adsAvailable: true,
    adsState: 'unknown' as AdsState,
    adblock: false,
    adBusy: false,
    adStartedLast: false,
    requestMidgame: async () => {
      asked.push('midgame');
      if (answer.midgame === 'disabled') {
        p.adsState = 'off';
        return 'skipped' as const;
      }
      p.adsState = 'on';
      return answer.midgame === 'shown' ? ('shown' as const) : ('skipped' as const);
    },
    requestRewarded: async () => {
      asked.push('rewarded');
      p.adStartedLast = answer.started ?? answer.rewarded ?? true;
      return answer.rewarded ?? true;
    },
  };
  return { p, asked, platform: p as unknown as Platform };
}

function desk(platform: Platform, clock: { t: number }) {
  return new AdDesk(platform, { now: () => clock.t, pacing: new AdPacing({ startMs: 0 }) });
}

describe('the ads through a session', () => {
  it('a Basic Launch: the first midgame between runs answers adsDisabled, and no offer or ad is asked for again', async () => {
    const clock = { t: 0 };
    const f = fakePlatform({ midgame: 'disabled' });
    const ads = desk(f.platform, clock);
    for (let run = 1; run <= 3; run++) {
      clock.t += MIN;
      expect(ads.offers(facts({ runs: run + 10 })).offer).toBeNull();
      ads.runEnded();
      const ad = ads.between();
      if (run < 3) expect(ad).toBeNull();
      else await ad;
    }
    expect(f.asked).toEqual(['midgame']);
    for (let run = 4; run <= 12; run++) {
      clock.t += 4 * MIN;
      expect(ads.offers(facts({ runs: run + 10, wreck: run % 2 === 0, distance: 900 }))).toEqual({ offer: null, adblock: false });
      ads.runEnded();
      expect(ads.between()).toBeNull();
    }
    expect(f.asked).toEqual(['midgame']);
  });

  it('a Full Launch: no ad in the first 3 runs or 3 minutes, then a midgame, then offers; a midgame at most every 3 minutes', async () => {
    const clock = { t: 0 };
    const f = fakePlatform({ midgame: 'shown' });
    const ads = desk(f.platform, clock);
    // Runs 1 and 2 of a fresh save, then 3 quick ones: the first midgame waits for the 3 minutes too.
    for (let run = 1; run <= 4; run++) {
      clock.t += 40000;
      expect(ads.offers(facts({ runs: run, bought: run > 2 })).offer).toBeNull();
      ads.runEnded();
      expect(ads.between()).toBeNull();
    }
    clock.t = 3 * MIN;
    expect(ads.offers(facts({ runs: 5 })).offer).toBeNull();
    ads.runEnded();
    await ads.between();
    expect(f.asked).toEqual(['midgame']);
    // Ads work now: the next results offer Double Gifts. Watched, it holds the next midgame back 3 minutes.
    clock.t += MIN;
    expect(ads.offers(facts({ runs: 6 })).offer).toBe('double');
    expect(await ads.rewarded()).toBe(true);
    ads.runEnded();
    expect(ads.between()).toBeNull();
    clock.t += 2 * MIN;
    ads.runEnded();
    expect(ads.between()).toBeNull();
    clock.t += MIN;
    ads.runEnded();
    expect(ads.midgameDue()).toBe(true);
    await ads.between();
    expect(f.asked).toEqual(['midgame', 'rewarded', 'midgame']);
  });

  it('Revive once a session, and the screen that offered it plays no midgame on its Ride Again', async () => {
    const clock = { t: 0 };
    const f = fakePlatform({ midgame: 'shown' });
    const ads = desk(f.platform, clock);
    for (let i = 0; i < 3; i++) ads.runEnded();
    clock.t = 3 * MIN;
    await ads.between();
    // Just after a midgame no other is due, so a wreck's screen may offer Revive.
    clock.t += 30000;
    const wreck = facts({ runs: 9, wreck: true, distance: 800 });
    expect(ads.offers(wreck).offer).toBe('revive');
    // The player sits on the results past the 3 minutes and presses Ride Again: no midgame from this screen.
    clock.t += 4 * MIN;
    ads.runEnded();
    expect(ads.between()).toBeNull();
    // The next wreck's screen: Revive was offered this session, so Double Gifts; and a midgame is due again.
    expect(ads.offers(wreck).offer).toBe('double');
    ads.runEnded();
    expect(ads.between()).not.toBeNull();
    expect(f.asked).toEqual(['midgame', 'midgame']);
  });

  it('a revive watched: its second card offers nothing and its Ride Again plays no midgame', async () => {
    const clock = { t: 0 };
    const f = fakePlatform({ midgame: 'shown' });
    const ads = desk(f.platform, clock);
    for (let i = 0; i < 3; i++) ads.runEnded();
    clock.t = 3 * MIN;
    await ads.between();
    clock.t += 20000;
    expect(ads.offers(facts({ wreck: true, distance: 700 })).offer).toBe('revive');
    expect(await ads.rewarded()).toBe(true);
    clock.t += 4 * MIN;
    expect(ads.offers(facts({ wreck: false, reviveUsed: true })).offer).toBeNull();
    ads.runEnded();
    expect(ads.between()).toBeNull();
  });

  it('an unfilled first midgame still says ads work; an offer whose ad fails pays nothing', async () => {
    const clock = { t: 0 };
    const f = fakePlatform({ midgame: 'unfilled', rewarded: false });
    const ads = desk(f.platform, clock);
    for (let i = 0; i < 3; i++) ads.runEnded();
    clock.t = 3 * MIN;
    await ads.between();
    expect(ads.offers(facts()).offer).toBe('double');
    expect(await ads.rewarded()).toBe(false);
    // An unfilled ad shows nothing, so the pacing did not move: the next Ride Again may ask again.
    ads.runEnded();
    expect(ads.midgameDue()).toBe(true);
  });
});

describe('what the platform is told about progress', () => {
  it('the completion percentage: 0 on a fresh save, forward with the level, 99 at most until the last page opens', () => {
    expect(completionPercent({})).toBe(0);
    expect(completionPercent({ rank: { xp: 0, claimed: 0 } })).toBe(0);
    const total = xpToPage(PAGES);
    expect(completionPercent({ rank: { xp: total / 2, claimed: 30 } })).toBe(50);
    expect(completionPercent({ rank: { xp: total * 2, claimed: PAGES - 1 } })).toBe(99);
    expect(completionPercent({ rank: { xp: total, claimed: PAGES } })).toBe(100);
    let last = -1;
    for (let xp = 0; xp <= total; xp += 997) {
      const p = completionPercent({ rank: { xp, claimed: 0 } });
      expect(p).toBeGreaterThanOrEqual(last);
      expect(Number.isInteger(p)).toBe(true);
      last = p;
    }
    // A strange save reads as nothing done, never as a number out of range.
    expect(completionPercent({ rank: { xp: Number.NaN, claimed: 0 } })).toBe(0);
    expect(completionPercent({ rank: { xp: -50, claimed: 0 } })).toBe(0);
  });

  it('happytime for a real achievement, never for a best alone', () => {
    expect(happyFor({ opened: 0, duelWon: false, ladderTop: false })).toBe(false);
    expect(happyFor({ opened: 1, duelWon: false, ladderTop: false })).toBe(true);
    expect(happyFor({ opened: 0, duelWon: true, ladderTop: false })).toBe(true);
    expect(happyFor({ opened: 0, duelWon: false, ladderTop: true })).toBe(true);
  });
});

afterEach(() => vi.unstubAllGlobals());

describe('the ad clock', () => {
  it('is 3 minutes unless the dev switch ?adclock=<s> says otherwise (an absent switch is not 0)', async () => {
    const clock = { t: 0 };
    const f = fakePlatform({ midgame: 'shown' });
    const ads = new AdDesk(f.platform, { now: () => clock.t });
    for (let i = 0; i < 3; i++) ads.runEnded();
    clock.t = 60000;
    expect(ads.between()).toBeNull();
    clock.t = 180000;
    await ads.between();
    expect(f.asked).toEqual(['midgame']);
    vi.stubGlobal('location', { search: '?debug&adclock=5' });
    const quick = new AdDesk(fakePlatform({ midgame: 'shown' }).platform, { now: () => clock.t });
    clock.t += 5000;
    for (let i = 0; i < 3; i++) quick.runEnded();
    expect(quick.midgameDue()).toBe(true);
  });

  it('a rewarded ad that started and then broke still holds the next midgame back 3 minutes', async () => {
    const clock = { t: 0 };
    const f = fakePlatform({ midgame: 'shown', rewarded: false, started: true });
    const ads = desk(f.platform, clock);
    for (let i = 0; i < 3; i++) ads.runEnded();
    clock.t = 200000;
    await ads.between();
    clock.t = 400000;
    expect(await ads.rewarded()).toBe(false);
    ads.runEnded();
    clock.t = 400000 + 179999;
    expect(ads.midgameDue()).toBe(false);
    clock.t = 400000 + 180000;
    expect(ads.midgameDue()).toBe(true);
  });
});
