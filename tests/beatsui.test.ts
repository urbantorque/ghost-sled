import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CRASH_PACK_MAX_MS, CRASH_RESULTS_MS, CRASH_RESULTS_REDUCED_MS, FINISH_RESULTS_MS, finishWaitMs, type Beat, type GhostRef } from '../src/game/beats';
import { ChaosEvent } from '../src/sim/chaos';
import { BeatRouter, CLOSE_WORDS_MS, CLOSE_WORDS_REDUCED_MS, closeOf, momentPaid, splitWords } from '../src/ui/beatsui';
import { Fx, OWED_WAIT_MS } from '../src/ui/fx';
import { CHIP_SAY_MS, CHIP_SAY_WAIT_MS, Hud, hudAsks, LEAD_KEY, MANY_KEY, PAID_WAIT_MS, PaidHold, SLOW_WHY_MS, PillWords, sayKeep, sayStep, ScoreRide, SCORE_MS, writePaid, PassBook, type SayLine, type SideWord } from '../src/ui/hud';
import { Txt } from '../src/ui/dom';
import { cardAsk, COMBO_CARD, grudgeCopy, Notices } from '../src/ui/notices';
import { REVEAL_TIMING } from '../src/ui/timing';
import { ride } from '../src/ui/presence';
import { SCORE_RUN, scoreSaid } from '../src/game/reached';
import { DEST, NEWS_MS, PLACE_GAP_MS, RANK, Voice, voice, type Ask } from '../src/game/voice';
import { cardKey, Teacher } from '../src/game/teach';
import { tr } from '../src/ui/deck/hud';

// The overlay's half of the beats contract, against recording stand-ins for the HUD, the fx layer
// and the card slot: every beat the director emits lands in exactly one picture. (Round 10: passes,
// duel results and falls are lines on the one callout line; a race starting is a card; missions,
// rewards and unlocks wait for the results.)

type Call = [string, ...unknown[]];

function rig(firsts: string[] = [], hudMore: Record<string, unknown> = {}) {
  const calls: Call[] = [];
  const rec =
    (tag: string) =>
    (...a: unknown[]) => {
      calls.push([tag, ...a]);
    };
  const hud = {
    flashPass: rec('hud.flashPass'),
    news: rec('hud.news'),
    lead: rec('hud.lead'),
    say: rec('hud.say'),
    paceHit: rec('hud.paceHit'),
    showScore: rec('hud.showScore'),
    holdScore: rec('hud.holdScore'),
    flowState: rec('hud.flowState'),
    rankNow: rec('hud.rankNow'),
    raceStart: rec('hud.raceStart'),
    raceEnd: rec('hud.raceEnd'),
    runNo: 5,
    distanceNow: 1200,
    ...hudMore,
  } as unknown as Hud;
  const fx = { pop: rec('fx.pop'), side: rec('fx.side'), flowIn: rec('fx.flowIn'), stomp: rec('fx.stomp'), stamp: rec('fx.stamp'), cashIn: rec('fx.cashIn'), lost: rec('fx.lost'), retireStamp: rec('fx.retireStamp'), ward: rec('fx.ward'), gate: rec('fx.gate'), take: rec('fx.take') } as unknown as Fx;
  const notices = { toast: rec('notices.toast'), race: rec('notices.race'), passed: rec('notices.passed'), grudge: rec('notices.grudge'), grudgeSettled: rec('notices.grudgeSettled'), finale: rec('notices.finale'), unlock: rec('notices.unlock'), yieldToCrash: rec('notices.yieldToCrash'), stageLine: rec('notices.stageLine'), finish: rec('notices.finish'), marquee: rec('notices.marquee'), momentLive: rec('notices.momentLive'), momentDone: rec('notices.momentDone'), hasFirst: (w: string) => firsts.includes(w) } as unknown as Notices;
  const router = new BeatRouter(hud, fx, notices);
  return { calls, router, of: (tag: string) => calls.filter((c) => c[0] === tag) };
}

const mila: GhostRef = { id: 3, name: 'Mila', kind: 'grudge', dx: 1 };

// Round 11 (teach1, T1 and T2): a ward's line never loses the slot (fx.ward); the save's first ward and first paid combo
// are their first-time cards, so their lines are not said twice.
describe('the teaching map on the callout line', () => {
  const saved = { tick: 1, type: 'callout' as const, source: 'ward' as const, say: { label: 'Your lantern saved you', points: 0, tone: 'big' as const } };
  const bank = { tick: 1, type: 'bank' as const, points: 4296, mult: 3, origin: 1432, tier: 1 as const, header: null, bump: false };

  it('says a ward on its own line, never as a plain callout', () => {
    const r = rig();
    r.router.handle([saved]);
    expect(r.of('fx.ward')).toEqual([['fx.ward', 'Your lantern saved you']]);
    expect(r.of('fx.pop')).toHaveLength(0);
  });

  it('leaves the first ward and the first paid combo to their cards', () => {
    const r = rig(['ward', 'combo']);
    r.router.handle([saved, bank]);
    expect(r.of('fx.ward')).toHaveLength(0);
    expect(r.of('fx.cashIn')).toHaveLength(0);
    expect(r.of('hud.showScore')).toHaveLength(1);
    const plain = rig();
    plain.router.handle([bank]);
    expect(plain.of('fx.cashIn')).toHaveLength(1);
  });
});

describe('the new moments of a descent', () => {
  const base = { tick: 1 };

  it('a fall is "Wipeout", then how many falls are left once the rider is up, and nothing else', () => {
    const r = rig();
    r.router.handle([{ ...base, type: 'tumble', phase: 'start', cause: 'tree', left: 1, free: false, x: 0, z: 900, say: { label: 'Wipeout. 1 left', points: 0, tone: 'lost' } }]);
    expect(r.of('fx.pop').map((c) => [c[1], c[3]])).toEqual([['Wipeout', 'lost']]);
    expect(r.of('fx.retireStamp')).toHaveLength(1);
    expect(r.of('notices.yieldToCrash')).toHaveLength(0);
    expect(r.of('hud.say').map((c) => c[1])).toEqual(['Wipeout. 1\u00a0fall left']);
    r.router.handle([{ ...base, type: 'tumble', phase: 'end', cause: 'tree', left: 1, free: false, x: 0, z: 900 }]);
    expect(r.of('fx.pop').map((c) => c[1])).toEqual(['Wipeout', '1\u00a0fall left']);
    // A free fall (a charm's) costs none, so says no more.
    r.router.handle([{ ...base, type: 'tumble', phase: 'end', cause: 'tree', left: 1, free: true, x: 0, z: 900 }]);
    expect(r.of('fx.pop')).toHaveLength(2);
  });

  it('a fall with the lantern on the HUD and empty says so, and the lantern shows it (round 11, first2)', () => {
    const r = rig([], { lanternEmpty: true, lanternSpent: (...a: unknown[]) => r.calls.push(['hud.lanternSpent', ...a]) });
    r.router.handle([{ ...base, type: 'tumble', phase: 'start', cause: 'tree', left: 1, free: false, x: 0, z: 900 }]);
    expect(r.of('fx.pop').map((c) => [c[1], c[3]])).toEqual([['Wipeout: lantern not lit', 'lost']]);
    expect(r.of('hud.lanternSpent')).toHaveLength(1);
    expect(r.of('hud.say').map((c) => c[1])).toEqual(['Wipeout: lantern not lit. 1 fall left']);
  });

  it('a fall over a first cell part gold says no cell is full (round 12, q2)', () => {
    const p = rig([], { lanternEmpty: true, lanternPart: true, lanternSpent: () => undefined });
    p.router.handle([{ ...base, type: 'tumble', phase: 'start', cause: 'tree', left: 1, free: false, x: 0, z: 900 }]);
    expect(p.of('fx.pop').map((c) => c[1])).toEqual(['Wipeout: no save left']);
  });

  it('a set piece asking for a move the first runs do not teach is not asked on runs 1 and 2 (round 11, first2)', () => {
    const piece = (verb: string, phase: 'enter' | 'exit') => ({ ...base, type: 'marquee' as const, phase, key: 'oldtown', name: 'Old Town', verb: verb as 'steps', line: 'Perfect landings in a row', cam: 'low' as const, light: null, side: 1 as const, took: 2, total: 4, clean: false, won: false });
    const step = { ...base, type: 'moment' as const, key: 'oldtown', verb: 'steps' as const, phase: 'step' as const, n: 1, of: 3 };
    for (const runNo of [1, 2]) {
      const r = rig([], { runNo });
      r.router.handle([piece('steps', 'enter'), step, piece('steps', 'exit')]);
      expect(r.calls.filter((c) => String(c[0]).startsWith('notices.'))).toEqual([]);
    }
    // From run 3 it is asked, as before.
    const r3 = rig([], { runNo: 3 });
    r3.router.handle([piece('steps', 'enter'), step]);
    expect(r3.of('notices.marquee')).toHaveLength(1);
    expect(r3.of('notices.momentLive')).toHaveLength(1);
    // A piece that asks only for what run 1 teaches (the rings: a jump) is asked from run 2: run 1 asks none.
    const rings = { ...piece('rings', 'enter'), key: 'firstdrop', name: 'The First Drop', line: 'Fly the high rings' };
    const r1 = rig([], { runNo: 1 });
    r1.router.handle([rings]);
    expect(r1.of('notices.marquee')).toHaveLength(0);
    const r2 = rig([], { runNo: 2 });
    r2.router.handle([rings]);
    expect(r2.of('notices.marquee')).toHaveLength(1);
  });

  it("says a ghost's light in its pass's place only once the lantern is on the HUD (round 11, first2)", () => {
    // (The gift waits on a timer: the router reaches it through window.)
    const g = globalThis as unknown as { window?: unknown };
    const had = 'window' in g;
    if (!had) g.window = globalThis;
    const mila2: GhostRef = { id: 4, name: 'Mila', kind: 'pool', dx: 1 };
    const pass = { ...base, type: 'pass' as const, ghost: mila2, word: 'passed' as const, text: 'Passed', first: true, chain: 0, ladder: 1, octave: false, gifts: 5, muted: false };
    const steal = { ...base, type: 'steal' as const, ghost: mila2, gift: true };
    const off = rig([], { lanternShown: false });
    off.router.handle([steal, pass]);
    expect(off.of('fx.side')).toEqual([]);
    const on = rig([], { lanternShown: true });
    on.router.handle([steal, pass]);
    expect(on.of('fx.side').map((c) => (c[1] as { text: string }).text)).toEqual(['Light from Mila']);
    on.router.dropGift();
    // (Round 11, clear5: nor before the gift's tip has shown.)
    const untaught = rig([], { lanternShown: true, giftTaught: false });
    untaught.router.handle([steal, pass]);
    expect(untaught.of('fx.side').map((c) => (c[1] as { text: string }).text)).not.toContain('Light from Mila');
    untaught.router.dropGift();
    if (!had) delete g.window;
  });

  it('a stage line flashes its clock and both splits, in the race-gap grammar', () => {
    const r = rig();
    r.router.handle([{ ...base, type: 'stage', index: 0, name: 'The Cape', last: false, seconds: 72.46, vsGhost: { name: 'Mila', kind: 'pool', delta: 1.24 }, vsBest: -0.85 }]);
    // (Round 11, clear4: and its number, a small line over the name.)
    expect(r.of('notices.stageLine')).toEqual([['notices.stageLine', 'The Cape', '1:12.4', { text: '1.2\u00a0s behind Mila', kind: 'pool', name: 'Mila', tone: 'behind' }, '0.9\u00a0s ahead of your best', 'Stage 1']]);
  });

  it('flashes with nothing to compare, and leaves the last line to the finish', () => {
    const r = rig();
    r.router.handle([{ ...base, type: 'stage', index: 0, name: 'Stage 1', last: false, seconds: 70, vsGhost: null, vsBest: null }]);
    expect(r.of('notices.stageLine')[0].slice(3)).toEqual([null, null, 'Stage 1']);
    r.router.handle([{ ...base, type: 'stage', index: 2, name: 'Stage 3', last: true, seconds: 170, vsGhost: null, vsBest: 1 }]);
    expect(r.of('notices.stageLine')).toHaveLength(1);
  });

  it('the finish shows the time and the place', () => {
    const r = rig();
    r.router.handle([{ ...base, type: 'finish', bonus: 1400, seconds: 151.46, rank: 3, of: 6 }]);
    expect(r.of('notices.finish')).toEqual([['notices.finish', '2:31.4', 3, 6, FINISH_RESULTS_MS, undefined]]);
    // The banner band speaks for itself: said twice, it reads twice.
    expect(r.of('hud.say')).toHaveLength(0);
  });

  it('a close finish holds the card as long as the results wait for its beat (the main lane, at q1\'s merge)', () => {
    const r = rig();
    const close = { id: 2, name: 'Juno Vale', kind: 'pool' as const, gap: 0.2 };
    r.router.handle([{ ...base, type: 'finish', bonus: 1400, seconds: 151.46, rank: 3, of: 6, close } as Beat]);
    // (Round 12, q2: with its words for the card, after the beat's hold.)
    expect(r.of('notices.finish')).toEqual([['notices.finish', '2:31.4', 3, 6, finishWaitMs(true), expect.objectContaining({ won: true, name: 'Juno Vale' })]]);
  });

  it('splits read as a number and a word, never a bare sign', () => {
    expect(splitWords(72.46, 1.24, 'Mila')).toBe('1.2\u00a0s behind Mila');
    expect(splitWords(72.46, -0.85, 'your best')).toBe('0.9\u00a0s ahead of your best');
    expect(splitWords(72.46, 0.04, 'Mila')).toBe('Level with Mila');
    expect(splitWords(72.46, -0.02, 'Mila')).toBe('Level with Mila');
  });
});
const you: GhostRef = { id: 9, name: 'Noor Frostberg', kind: 'you', dx: -1 };
const pool: GhostRef = { id: 4, name: 'Tess', kind: 'pool', dx: 2 };

describe('BeatRouter', () => {
  it('prints the say of every beat that has no picture of its own in the callout slot', () => {
    const { router, of } = rig();
    const list: Beat[] = [
      { type: 'nearMiss', tick: 1, grade: 'whisker', gap: 0.2, side: 1, x: 0, z: 0, obs: 'pine', speed: 22, say: { label: 'Whisker', points: 120, tone: 'big' } },
      { type: 'nearMiss', tick: 2, grade: 'near', gap: 0.8, side: -1, x: 0, z: 0, obs: 'rock', speed: 20, say: { label: 'Near miss', points: 120, tone: 'normal' } },
      { type: 'km', tick: 3, km: 1, say: { label: '1 km', points: 0, tone: 'big' } },
      { type: 'flow', tick: 4, phase: 'in', say: { label: 'In the flow', points: 0, tone: 'big' } },
      { type: 'flow', tick: 5, phase: 'snuff', say: { label: 'Flow broken', points: 0, tone: 'lost' } },
      { type: 'newGround', tick: 6, z: 700, say: { label: 'New ground', points: 0, tone: 'best' } },
      { type: 'callout', tick: 7, source: 'drift', say: { label: 'Max drift', points: 300, tone: 'big' } },
      // No say, no picture: nothing.
      { type: 'driftRelease', tick: 8, tier: 3, x: 0, z: 0, heading: 0, driftDir: 1 },
      { type: 'crash', tick: 9, cause: 'tree', stake: 0, orbitFrom: null },
      { type: 'stompTick', tick: 10, step: 3, open: false },
    ];
    router.handle(list);
    expect(of('fx.pop').map((c) => c[1])).toEqual(['Whisker', 'Near miss', '1 km', 'Flow broken', 'New ground', 'Max drift']);
    expect(of('fx.pop')[0]).toEqual(['fx.pop', 'Whisker', 120, 'big']);
    // 'In the flow' is a line of its own, never a queued callout.
    expect(of('fx.flowIn')).toEqual([['fx.flowIn', 'In the flow']]);
  });

  it('gives streak broken, best combo pace, new best and a friend beaten their words', () => {
    // (From the run the running score is said, reached.ts SCORE_RUN: before it, "New best score" names a hidden figure.)
    const { router, of } = rig([], { runNo: SCORE_RUN });
    router.handle([
      { type: 'streakBroken', tick: 1, was: 3, say: { label: 'Streak broken', points: 0, tone: 'lost' } },
      { type: 'streakBroken', tick: 2, was: 4 },
      { type: 'bestComboPace', tick: 3, stake: 2400 },
      { type: 'newBest', tick: 4, score: 9000 },
      { type: 'friendBeaten', tick: 5, name: 'Mila', distance: 2340 },
    ]);
    expect(of('fx.pop').map((c) => [c[1], c[3]])).toEqual([
      ['Streak broken', 'lost'],
      ['Streak broken', 'lost'],
      ['Best combo pace', 'best'],
      ['New best score', 'best'],
      ['Beat Mila’s 2,340 m', 'big'],
    ]);
    // The friend's handle keeps its own case, possessive and all.
    expect(of('fx.pop')[4][4]).toBe('Mila’s');
    // The run's goal markers reach screen readers too (the callout layer is aria-hidden).
    expect(of('hud.say').map((c) => c[1])).toEqual(expect.arrayContaining(['New best score', 'Beat Mila’s 2,340 m']));
    expect(of('hud.paceHit')).toHaveLength(1);
    // A mid-run new best shows the score under the time, in gold-white.
    expect(of('hud.showScore')).toEqual([['hud.showScore', true]]);
  });

  it('heads a stomp with its own stamp and hands banks and lost combos their figures', () => {
    const { router, of } = rig();
    const lead = [{ label: '2 in a row', points: 0 }];
    router.handle([
      { type: 'stomp', tick: 1, streak: 2, late: false, title: 'Double stomp', lead, x: 0, z: 0, heading: 0, yetiHop: false },
      { type: 'bank', tick: 2, points: 9000, mult: 6, origin: 1500, tier: 2, header: null, bump: false },
      { type: 'comboLost', tick: 3, points: 4960, stake: 4960, best: true, crack: true, say: { label: 'Best combo lost', points: 4960, tone: 'lost' } },
      { type: 'comboLost', tick: 4, points: 120, stake: 120, best: false, crack: false },
    ]);
    expect(of('fx.stomp')).toEqual([['fx.stomp', 'Double stomp', lead, 2]]);
    expect(of('fx.cashIn')[0][1]).toMatchObject({ tier: 2, origin: 1500, points: 9000 });
    expect(of('fx.lost')).toEqual([
      ['fx.lost', 4960, 4960, true, true],
      ['fx.lost', 120, 120, false, false],
    ]);
    // Their says are never printed twice.
    expect(of('fx.pop')).toHaveLength(0);
  });

  it('retires a live stamp on a crash and on a broken streak, before the loss line', () => {
    const { router, calls } = rig();
    router.handle([
      { type: 'stomp', tick: 1, streak: 4, late: false, title: 'Quad stomp', lead: [{ label: '4 in a row', points: 0 }], x: 0, z: 0, heading: 0, yetiHop: false },
      { type: 'streakBroken', tick: 2, was: 4, say: { label: 'Streak broken', points: 0, tone: 'lost' } },
      { type: 'crash', tick: 3, cause: 'tree', stake: 900, orbitFrom: null },
      { type: 'comboLost', tick: 3, points: 900, stake: 900, best: false, crack: true },
    ]);
    expect(calls.filter((c) => c[0] !== 'hud.flowState').map((c) => c[0])).toEqual(['fx.stomp', 'fx.retireStamp', 'fx.pop', 'fx.retireStamp', 'notices.yieldToCrash', 'fx.lost']);
  });

  it('hands the race row back to the crash beat: a mission or unlock toast over it yields', () => {
    const { router, of } = rig();
    router.handle([{ type: 'crash', tick: 3, cause: 'tree', stake: 0, orbitFrom: null }]);
    expect(of('notices.yieldToCrash')).toHaveLength(1);
  });

  // (Round 11, clear4: a said pass of any kind, not only a wreck's: "Old Wren passed you" stood 0.2 s beside the place
  // it had not yet taken. A muted one leaves the place to its settle.)
  it("steps the place chip on a said pass's frame, before its 'passed you' flash; a muted one leaves it to the settle", () => {
    const { router, calls } = rig();
    router.handle([
      { type: 'passedBy', tick: 3, ghost: pool, muted: false },
      { type: 'passedBy', tick: 700, ghost: mila, muted: false, wreck: true },
      { type: 'passedBy', tick: 900, ghost: pool, muted: true },
    ]);
    expect(calls.map((c) => c.slice(0, 2))).toEqual([['hud.rankNow'], ['hud.flashPass', 'Tess'], ['hud.rankNow'], ['hud.flashPass', 'Mila']]);
  });

  it('retires a live stamp on a sketchy landing before its line, and leaves it for other callouts', () => {
    const { router, calls } = rig();
    router.handle([
      { type: 'stomp', tick: 1, streak: 1, late: false, title: 'Perfect landing', lead: [{ label: 'Stomp', points: 250 }], x: 0, z: 0, heading: 0, yetiHop: false },
      { type: 'callout', tick: 2, source: 'drift', say: { label: 'Max drift', points: 300, tone: 'big' } },
      { type: 'callout', tick: 40, source: 'sketchy', say: { label: 'Sketchy', points: 0, tone: 'lost' } },
    ]);
    expect(calls.map((c) => c[0])).toEqual(['fx.stomp', 'fx.pop', 'fx.retireStamp', 'fx.pop']);
  });

  it("retires a live stamp before 'Flow broken' (a sketchy landing's line in place of Sketchy), not for a wordless snuff or In the flow", () => {
    const { router, calls } = rig();
    router.handle([
      { type: 'stomp', tick: 1, streak: 2, late: false, title: 'Double stomp', lead: [{ label: '2 in a row', points: 0 }], x: 0, z: 0, heading: 0, yetiHop: false },
      { type: 'flow', tick: 2, phase: 'in', say: { label: 'In the flow', points: 0, tone: 'big' } },
      { type: 'flow', tick: 3, phase: 'snuff' },
      { type: 'flow', tick: 40, phase: 'snuff', say: { label: 'Flow broken', points: 0, tone: 'lost' } },
    ]);
    expect(calls.filter((c) => c[0] !== 'hud.flowState').map((c) => [c[0], c[1]])).toEqual([
      ['fx.stomp', 'Double stomp'],
      ['fx.flowIn', 'In the flow'],
      ['fx.retireStamp', undefined],
      ['fx.pop', 'Flow broken'],
    ]);
  });

  it('puts the flow state on the multiplier chip: on at In the flow, grey at a snuff, gone with the combo', () => {
    const { router, calls, of } = rig();
    router.handle([
      { type: 'stomp', tick: 1, streak: 2, late: false, title: 'Double stomp', lead: [{ label: '2 in a row', points: 0 }], x: 0, z: 0, heading: 0, yetiHop: false },
      // The line first (it waits out the stamp in fx), then the ring and the tag.
      { type: 'flow', tick: 1, phase: 'in', say: { label: 'In the flow', points: 0, tone: 'big' } },
      // A sketchy landing's 'Flow broken', then a wordless snuff (a crash's or a broken streak's).
      { type: 'flow', tick: 2, phase: 'snuff', say: { label: 'Flow broken', points: 0, tone: 'lost' } },
      { type: 'flow', tick: 3, phase: 'snuff' },
    ]);
    const order = calls.filter((c) => c[0] === 'fx.flowIn' || c[0] === 'hud.flowState').map((c) => `${c[0]}:${String(c[1])}`);
    expect(order).toEqual(['fx.flowIn:In the flow', 'hud.flowState:on', 'hud.flowState:snuff', 'hud.flowState:snuff']);

    // Flow-in is per combo: a bank, a lost combo and the crash take it at once.
    const b = rig();
    b.router.handle([
      { type: 'flow', tick: 1, phase: 'in', say: { label: 'In the flow', points: 0, tone: 'big' } },
      { type: 'bank', tick: 2, points: 9000, mult: 6, origin: 1500, tier: 2, header: null, bump: false },
      { type: 'flow', tick: 3, phase: 'in', say: { label: 'In the flow', points: 0, tone: 'big' } },
      { type: 'crash', tick: 4, cause: 'tree', stake: 900, orbitFrom: null },
      { type: 'comboLost', tick: 4, points: 900, stake: 900, best: false, crack: true },
    ]);
    expect(b.of('hud.flowState').map((c) => c[1])).toEqual(['on', 'off', 'on', 'off', 'off']);
    // Each 'off' follows its own picture: the cash-in, the stamp's retire, the crack.
    expect(b.calls.map((c) => c[0])).toEqual(['fx.flowIn', 'hud.flowState', 'fx.cashIn', 'hud.flowState', 'fx.flowIn', 'hud.flowState', 'fx.retireStamp', 'notices.yieldToCrash', 'hud.flowState', 'fx.lost', 'hud.flowState']);
    expect(of('fx.pop').map((c) => c[1])).toEqual(['Flow broken']);
  });

  it("says a duel's result on the line (held off, lost), and nothing for its close", () => {
    const { router, calls } = rig();
    router.handle([
      { type: 'duel', tick: 1, phase: 'open', ghost: pool, gifts: 0 },
      { type: 'duel', tick: 2, phase: 'heldOff', ghost: pool, gifts: 10 },
      { type: 'duel', tick: 3, phase: 'lost', ghost: mila, gifts: 0 },
      { type: 'duel', tick: 4, phase: 'closed', ghost: you, gifts: 0 },
    ]);
    expect(calls.filter((c) => c[0] !== 'hud.say').map((c) => c.slice(0, 2))).toEqual([
      ['hud.flashPass', 'Tess'],
      ['hud.news', 'Mila'],
    ]);
  });

  it('says shown passes on the line, keeps muted ones silent, and says a settled grudge as the race it was', () => {
    const { router, of } = rig();
    router.handle([
      { type: 'pass', tick: 1, ghost: pool, word: 'jostle', text: 'Passed', first: true, chain: 0, ladder: 1, octave: false, gifts: 5, muted: true },
      { type: 'grudgeSettled', tick: 2, ghost: mila, nemesis: true, after: 3, paid: 20 },
      { type: 'pass', tick: 2, ghost: mila, word: 'double', text: 'Double pass', first: true, chain: 2, ladder: 2, octave: false, gifts: 20, muted: false },
      { type: 'passedBy', tick: 3, ghost: pool, muted: false },
      { type: 'passedBy', tick: 4, ghost: pool, muted: true },
    ]);
    // (Round 11, first2: a grudge settled by a pass is said as a pass; "You beat" is the finish's alone.)
    expect(of('hud.flashPass')).toEqual([
      ['hud.flashPass', 'Mila', 'grudge', true, '', 'passed'],
      ['hud.flashPass', 'Mila', 'grudge', true, 'Double pass', 'double'],
      ['hud.flashPass', 'Tess', 'pool', false],
    ]);
    // Its reward waits for the results: no card in the run.
    expect(of('notices.grudgeSettled')).toEqual([]);
    expect(of('notices.grudge')).toEqual([]);
  });

  it("drops a race card naming a rider you pass, and never calls a rider already behind you", () => {
    const { router, of } = rig();
    const wren: GhostRef = { id: 7, name: 'Old Wren', kind: 'pool', dx: -1 };
    router.handle([
      // The start-line jostle (muted: no line) still puts Old Wren behind you.
      { type: 'pass', tick: 100, ghost: wren, word: 'jostle', text: 'Passed', first: true, chain: 0, ladder: 1, octave: false, gifts: 5, muted: true },
      { type: 'raceCall', tick: 130, ghost: wren, word: 'racing', sr: 'Racing Old Wren.' },
    ]);
    expect(of('notices.passed')).toEqual([['notices.passed', 'Old Wren']]);
    expect(of('notices.race')).toEqual([]);
    expect(of('hud.say')).toEqual([]);
    // Passed back, Old Wren is ahead again: the call is made.
    router.handle([
      { type: 'passedBy', tick: 200, ghost: wren, muted: true },
      { type: 'raceCall', tick: 210, ghost: wren, word: 'racing', sr: 'Racing Old Wren.' },
    ]);
    expect(of('notices.race')).toEqual([['notices.race', 'Catch Old Wren', 'pool', undefined, 'Old Wren']]);
    // A new run (its ticks start again) forgets who was behind in the last one.
    const next = rig();
    next.router.handle([{ type: 'pass', tick: 5000, ghost: wren, word: 'passed', text: 'Passed', first: true, chain: 0, ladder: 1, octave: false, gifts: 5, muted: false }]);
    next.router.handle([{ type: 'raceCall', tick: 40, ghost: wren, word: 'racing', sr: 'Racing Old Wren.' }]);
    expect(next.of('notices.race')).toHaveLength(1);
  });

  it('keeps a merged grudge wipeout off the line (the results say it) and puts no card up', () => {
    const { router, of } = rig();
    router.handle([{ type: 'grudgeSettled', tick: 2, ghost: mila, nemesis: false, after: 1, paid: 10, say: { label: 'Wiped out behind you', points: 0, tone: 'normal' } }]);
    expect(of('notices.grudgeSettled')).toEqual([]);
    expect(of('fx.pop')).toEqual([]);
    // (Round 11, first2: the wipeout behind you is the news it is, never "You beat Mila" with the race still on.)
    expect(of('hud.flashPass')).toEqual([]);
    expect(of('hud.news')).toEqual([['hud.news', 'Mila', 'grudge', 'Mila crashed behind you']]);
  });

  it('says a settled grudge in the words of what settled it: the finish alone is "You beat" (round 11, first2)', () => {
    const { router, of } = rig();
    const say = (label: string) => ({ label, points: 0, tone: 'normal' as const });
    router.handle([{ type: 'grudgeSettled', tick: 2, ghost: mila, nemesis: false, after: 1, paid: 10, say: say('Beaten to the line') }]);
    router.handle([{ type: 'grudgeSettled', tick: 3, ghost: mila, nemesis: false, after: 1, paid: 10, say: say('You won the race') }]);
    router.handle([{ type: 'grudgeSettled', tick: 4, ghost: mila, nemesis: false, after: 1, paid: 10, say: say('They held you off') }]);
    expect(of('hud.flashPass').map((c) => c[5])).toEqual(['lineWon', 'duelWon', 'heldOff']);
  });

  it('says a lost duel once, never by your own name, on the line', () => {
    const { router, of } = rig();
    router.handle([
      { type: 'duel', tick: 1, phase: 'lost', ghost: you, gifts: 0 },
      { type: 'raceNews', tick: 1, ghost: you, news: 'pulledAway', text: 'Noor Frostberg pulled ahead', pan: 0, gain: 0.6 },
    ]);
    expect(of('hud.news')).toEqual([['hud.news', 'Noor Frostberg', 'you', 'Your best pulled ahead']]);
  });

  it('keeps race news about your best as "Your best", and drops the unlock tease (the results say it)', () => {
    const { router, of } = rig();
    router.handle([
      { type: 'raceNews', tick: 1, ghost: you, news: 'pulledAway', text: 'Noor Frostberg pulled ahead', pan: 0, gain: 0.6 },
      { type: 'raceNews', tick: 2, ghost: pool, news: 'wipeout', text: 'Tess wiped out', pan: 0, gain: 1 },
      { type: 'raceNews', tick: 3, ghost: pool, news: 'unlockTease', text: '1 more ghost opens Frostfang Glacier', pan: 0, gain: 0 },
    ]);
    const news = of('hud.news');
    expect(news[0]).toEqual(['hud.news', 'Noor Frostberg', 'you', 'Your best pulled ahead']);
    expect(news[1]).toEqual(['hud.news', 'Tess', 'pool', 'Tess wiped out']);
    expect(news).toHaveLength(2);
  });

  it('starts a race to a line of light as a card and the pill, and ends it as a line', () => {
    const { router, of } = rig();
    const juno: GhostRef = { id: 6, name: 'Juno Vale', kind: 'pool', dx: 0 };
    router.handle([{ type: 'showdown', tick: 1, phase: 'start', ghost: juno, markerZ: 1495, say: { label: 'Showdown: Juno Vale', points: 0, tone: 'big' } }]);
    // 295 m to the line of light, from 1,200 m: said as 290 m, down to the 10 m (round 11, first2: never more than the line under the pill).
    expect(of('hud.raceStart')).toEqual([['hud.raceStart', 'Juno Vale', 1495, 1200]]);
    expect(of('notices.race')).toEqual([['notices.race', 'Beat Juno in 290\u00a0m', 'pool', 'Reach the pillars first']]);
    // Never the word "Showdown".
    expect(of('fx.pop')).toEqual([]);
    // (Round 11, first2: its own words, never the finish's. Won, the points' line says it, "First to the banner", so only
    // a reader hears this; lost, who got there.)
    router.handle([{ type: 'showdown', tick: 2, phase: 'won', ghost: juno, markerZ: 1495 }]);
    expect(of('hud.raceEnd')).toHaveLength(1);
    expect(of('fx.side').map((c) => (c[1] as { text: string }).text)).toEqual(['You took the pillars']);
    expect(of('hud.say').map((c) => c[1])).toContain('You took the pillars');
    router.handle([{ type: 'showdown', tick: 3, phase: 'lost', ghost: juno, markerZ: 1495 }]);
    expect(of('fx.side').map((c) => (c[1] as { text: string }).text)).toEqual(['You took the pillars', 'Juno Vale took the pillars']);
  });

  it('calls your own best "your best" in a race card (round 11, first2)', () => {
    const { router, of } = rig();
    router.handle([{ type: 'showdown', tick: 1, phase: 'start', ghost: you, markerZ: 1495 }]);
    expect(of('notices.race')).toEqual([['notices.race', 'Beat your best in 290 m', 'you', 'Reach the pillars first']]);
    expect(of('hud.say').map((c) => String(c[1]).replace(/\s/g, ' '))).toContain('Beat your best in 290 metres');
  });

  it('says a race to a line of light with little left to it with no card, its line under the pill alone (round 11, first2)', () => {
    const { router, of } = rig();
    const juno: GhostRef = { id: 6, name: 'Juno Vale', kind: 'pool', dx: 0 };
    // (60 m left, from 1,200 m: a start held for the run's first gate, said late.)
    router.handle([{ type: 'showdown', tick: 1, phase: 'start', ghost: juno, markerZ: 1260 }]);
    expect(of('hud.raceStart')).toHaveLength(1);
    expect(of('notices.race')).toEqual([]);
  });

  it('says nothing of a duel won with the rider a race to a line of light is on with (round 11, first2)', () => {
    vi.useFakeTimers({ toFake: ['performance'] });
    try {
      duelAfterRace();
    } finally {
      vi.useRealTimers();
    }
  });

  function duelAfterRace(): void {
    const { router, of } = rig();
    const juno: GhostRef = { id: 6, name: 'Juno Vale', kind: 'pool', dx: 0 };
    router.handle([{ type: 'showdown', tick: 1, phase: 'start', ghost: juno, markerZ: 1495 }]);
    router.handle([{ type: 'duel', tick: 2, phase: 'won', ghost: juno, gifts: 10 }]);
    router.handle([{ type: 'duel', tick: 3, phase: 'heldOff', ghost: juno, gifts: 10 }]);
    expect(of('hud.flashPass')).toEqual([]);
    // (A duel lost with that rider, and its "pulled away" news, are kept quiet too.)
    router.handle([{ type: 'duel', tick: 3, phase: 'lost', ghost: juno, gifts: 0 }, { type: 'raceNews', tick: 3, ghost: juno, news: 'pulledAway', text: 'Juno Vale pulled away', pan: 0, gain: 0.6 }]);
    expect(of('hud.news')).toEqual([]);
    router.handle([{ type: 'showdown', tick: 4, phase: 'lost', ghost: juno, markerZ: 1495 }]);
    // (Its result keeps its own key on the side line, so a pass of the same rider waits behind it.)
    expect((of('fx.side')[0][1] as { key: string }).key).not.toBe('Juno Vale');
    // (Round 11, clear5: a duel with that rider just after the race is decided is kept quiet too: the race's result
    // stands. "You got there first", then "You held off Old Wren" and the place stepping down, read as two answers.)
    router.handle([{ type: 'duel', tick: 5, phase: 'won', ghost: juno, gifts: 10 }]);
    expect(of('hud.flashPass')).toEqual([]);
    vi.advanceTimersByTime(10000);
    router.handle([{ type: 'duel', tick: 6, phase: 'won', ghost: juno, gifts: 10 }]);
    expect(of('hud.flashPass')).toEqual([['hud.flashPass', 'Juno Vale', 'pool', true, 'You won the race', 'duelWon']]);
  }

  it('routes duels, the lead, the start-line call, finales and the pops', () => {
    const { router, of } = rig();
    router.handle([
      { type: 'duel', tick: 1, phase: 'open', ghost: pool, gifts: 0 },
      { type: 'duel', tick: 2, phase: 'won', ghost: pool, gifts: 10 },
      { type: 'duel', tick: 3, phase: 'heldOff', ghost: you, gifts: 10 },
      { type: 'lead', tick: 4, of: 6 },
      { type: 'raceCall', tick: 5, ghost: mila, word: 'nemesis', sr: 'Nemesis Mila. Mila beat you 3 runs running.' },
      { type: 'finale', tick: 6, event: ChaosEvent.Avalanche, outcome: 'outran', text: 'Outran the avalanche', sub: '+2,000 style', gifts: 0, grade: 1, banner: true, stamp: false },
      { type: 'finale', tick: 7, event: ChaosEvent.Yeti, outcome: 'hopped', text: 'Yeti hop', sub: '+1,500', gifts: 0, grade: 1, banner: false, stamp: true },
      { type: 'finale', tick: 8, event: ChaosEvent.GiftStorm, outcome: 'caught', text: 'Caught 31 of 48', sub: null, gifts: 0, grade: 1, banner: false, stamp: false },
      { type: 'missionPop', tick: 9, id: 'pass1', text: 'Pass a ghost', reward: 25 },
      { type: 'unlockPop', tick: 10, id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier' },
    ]);
    expect(of('hud.say')).toEqual([
      // (Round 10, wave B: "Race with" read as one team; the reader test.)
      ['hud.say', 'Neck and neck: Tess'],
      ['hud.say', 'Nemesis Mila. Mila beat you 3 runs running.'],
    ]);
    expect(of('hud.flashPass')).toEqual([
      ['hud.flashPass', 'Tess', 'pool', true, 'You won the race', 'duelWon'],
      ['hud.flashPass', 'Noor Frostberg', 'you', true, 'They held you off', 'heldOff'],
    ]);
    expect(of('hud.lead')).toHaveLength(1);
    // A race starting: the rider named, on a small card, in plain words.
    expect(of('notices.race')).toEqual([['notices.race', 'Catch Mila', 'grudge', undefined, 'Mila']]);
    expect(of('notices.finale')).toEqual([['notices.finale', 'Outran the avalanche', '+2,000 style', ChaosEvent.Avalanche]]);
    expect(of('fx.stamp')).toEqual([['fx.stamp', 'Yeti hop', [{ label: 'Yeti hop', points: 1500 }]]]);
    expect(of('fx.pop')).toEqual([['fx.pop', 'Caught 31 of 48', 0, 'big']]);
    // Missions and unlocks wait for the results.
    expect(of('notices.toast')).toEqual([]);
    expect(of('notices.unlock')).toEqual([]);
  });
});

describe('grudgeCopy', () => {
  it('reads a nemesis down as one line with the gifts after a middle dot', () => {
    const c = grudgeCopy('Mila', true, 3, 20);
    // (Round 10: the deck's words; the grudge and the nemesis are never named.)
    expect(c.text).toBe('Payback');
    expect(c.note).toBe('after 3\u00a0runs');
    expect(c.sub).toBe('+20\u00a0gifts');
    expect(c.said).toBe('Payback. Beat Mila after 3\u00a0runs · +20\u00a0gifts');
  });

  it('settles a plain grudge with the name and its reward, a run count only past one run', () => {
    expect(grudgeCopy('Tess', false, 1, 10)).toEqual({ text: 'Payback', note: undefined, sub: '+10\u00a0gifts', said: 'Payback. Tess · +10\u00a0gifts' });
    expect(grudgeCopy('Tess', false, 2, 20).said).toBe('Payback. Tess after 2\u00a0runs · +20\u00a0gifts');
  });

  it('reads the moment that settled it after the name, and keeps it off the copy when absent', () => {
    expect(grudgeCopy('Tess', false, 1, 10, 'Wiped out behind you')).toEqual({ text: 'Payback', note: undefined, why: 'Wiped out behind you', sub: '+10\u00a0gifts', said: 'Payback. Tess. Wiped out behind you · +10\u00a0gifts' });
    expect(grudgeCopy('Mila', true, 3, 15, 'Wiped out behind you').said).toBe('Payback. Beat Mila after 3\u00a0runs. Wiped out behind you · +15\u00a0gifts');
    expect(grudgeCopy('Tess', false, 2, 10, '  ').why).toBeUndefined();
  });

  it('never prints an em or en dash, and formats big numbers', () => {
    const c = grudgeCopy('Mila', true, 12, 1200);
    expect(c.said).toBe('Payback. Beat Mila after 12\u00a0runs · +1,200\u00a0gifts');
    for (const s of [c.said, grudgeCopy('A', false, 1, 0).said]) expect(s).not.toMatch(/[–—]/);
  });
});

/**
 * Just enough DOM for the notice band: elements with classes, children and attributes, no layout and
 * no element.animate (motion's play() then skips each entry and exit, so a banner goes at once).
 */
class FakeEl {
  className = '';
  textContent = '';
  innerHTML = '';
  translate = true;
  parent: FakeEl | null = null;
  readonly children: FakeEl[] = [];
  readonly dataset: Record<string, string> = {};
  readonly style = { setProperty: (): void => undefined };
  private readonly attrs = new Map<string, string>();
  readonly classList = {
    add: (...cs: string[]): void => {
      for (const c of cs) if (!this.has(c)) this.className = `${this.className} ${c}`.trim();
    },
    remove: (...cs: string[]): void => {
      this.className = this.className
        .split(/\s+/)
        .filter((c) => c !== '' && !cs.includes(c))
        .join(' ');
    },
    toggle: (c: string, on?: boolean): boolean => {
      const want = on ?? !this.has(c);
      if (want) this.classList.add(c);
      else this.classList.remove(c);
      return want;
    },
    contains: (c: string): boolean => this.has(c),
    replace: (a: string, b: string): boolean => {
      if (!this.has(a)) return false;
      this.classList.remove(a);
      this.classList.add(b);
      return true;
    },
  };

  constructor(readonly tagName: string) {}

  private has(c: string): boolean {
    return this.className.split(/\s+/).includes(c);
  }

  get childElementCount(): number {
    return this.children.length;
  }

  setAttribute(k: string, v: string): void {
    this.attrs.set(k, v);
  }

  append(...kids: Array<FakeEl | string>): void {
    for (const k of kids) {
      if (typeof k === 'string') {
        this.textContent += k;
        continue;
      }
      k.remove();
      k.parent = this;
      this.children.push(k);
    }
  }

  replaceChildren(...kids: Array<FakeEl | string>): void {
    for (const c of this.children) c.parent = null;
    this.children.length = 0;
    if (kids.length > 0) {
      this.textContent = '';
      this.append(...kids);
    }
  }

  replaceWith(n: FakeEl): void {
    const p = this.parent;
    if (!p) return;
    n.remove();
    p.children[p.children.indexOf(this)] = n;
    n.parent = p;
    this.parent = null;
  }

  remove(): void {
    const p = this.parent;
    if (!p) return;
    p.children.splice(p.children.indexOf(this), 1);
    this.parent = null;
  }

  querySelector(): null {
    return null;
  }
}

describe('Notices at the crash', () => {
  // The crash beat owns the race row (r2phone-fresh-06 f12 to f96: 'GRUDGE SETTLED SparkleCedar +5
  // gifts', pushed by the run's end, covered the place chip stepping from 1st to 3rd and every wreck pass).
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('document', { createElement: (tag: string) => new FakeEl(tag) });
    vi.stubGlobal(
      'MutationObserver',
      class {
        observe(): void {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const band = () => {
    const parent = new FakeEl('div');
    const n = new Notices(parent as unknown as HTMLElement);
    /** The banner on stage, by its class ('k-grudge', 't-mission', 'gs-fin'), or null. */
    const up = (): string | null => (n.current as unknown as FakeEl | null)?.className ?? null;
    return { n, up, on: () => parent.classList.contains('gs-band-on') };
  };

  it('takes a grudge settled off the stage at the crash, and gives the band back', () => {
    const { n, up, on } = band();
    n.grudgeSettled('SparkleCedar', false, 1, 5);
    expect(up()).toContain('k-grudge');
    expect(on()).toBe(true);
    n.yieldToCrash();
    expect(up()).toBeNull();
    expect(on()).toBe(false);
  });

  it('drops a grudge settled waiting behind a finale, which keeps its turn', () => {
    const { n, up, on } = band();
    n.finale('Outran the avalanche', '+2,000 style', ChaosEvent.Avalanche);
    n.grudgeSettled('SparkleCedar', true, 3, 20);
    n.toast('Mission done: Pass a ghost', 'mission', '+25 gifts');
    expect(up()).toContain('gs-fin');
    n.yieldToCrash();
    // The finale is that crash's own story: it stays, and keeps its full time.
    expect(up()).toContain('gs-fin');
    vi.advanceTimersByTime(1000);
    expect(up()).toContain('gs-fin');
    vi.advanceTimersByTime(2000);
    // Nothing waited behind it any more: the band goes back to the race row.
    expect(up()).toBeNull();
    expect(on()).toBe(false);
  });

  it('never stages a grudge, mission or unlock toast that comes after the crash beat (the held settle)', () => {
    const { n, up, on } = band();
    n.yieldToCrash();
    n.grudgeSettled('SparkleCedar', false, 2, 5);
    n.toast('Grudge settled', 'grudge');
    n.toast('Mission done: Ride 800 m in one run', 'mission', '+25 gifts');
    n.unlock('Frostfang Glacier', 'glacier');
    expect(up()).toBeNull();
    expect(on()).toBe(false);
    vi.advanceTimersByTime(3000);
    expect(up()).toBeNull();
    // An event's warning and finale still take the band.
    n.finale('Caught 31 of 48', '+10 gifts', ChaosEvent.GiftStorm);
    expect(up()).toContain('gs-fin');
  });

  it('reopens the band for every banner once the results clear it (a revive starts clean)', () => {
    const { n, up } = band();
    n.yieldToCrash();
    n.grudgeSettled('SparkleCedar', false, 1, 5);
    expect(up()).toBeNull();
    n.clear();
    n.grudgeSettled('SparkleCedar', false, 1, 5);
    expect(up()).toContain('k-grudge');
    n.clear();
    n.toast('Mission done: Pass a ghost', 'mission');
    expect(up()).toContain('t-mission');
  });

  it('lets the latch run out on its own 2,500 ms after the crash (a Ride Again in the crash beat skips the results)', () => {
    // App.runAgain also takes the crashed phase, and startRun never clears the band: with no expiry the
    // next run would drop every mission, unlock and grudge banner it pushed.
    const { n, up } = band();
    n.yieldToCrash();
    vi.advanceTimersByTime(2499);
    n.toast('Mission done: Pass a ghost', 'mission', '+25 gifts');
    expect(up()).toBeNull();
    vi.advanceTimersByTime(1);
    n.toast('Mission done: Pass a ghost', 'mission', '+25 gifts');
    expect(up()).toContain('t-mission');
    vi.advanceTimersByTime(3000);
    expect(up()).toBeNull();
    n.grudgeSettled('SparkleCedar', false, 1, 5);
    expect(up()).toContain('k-grudge');
    vi.advanceTimersByTime(3000);
    n.unlock('Frostfang Glacier', 'glacier');
    expect(up()).toContain('t-unlock');
  });

  // (Round 11, clear3: the fall limit's card is asked at the get-up, the tumble's last frame often off the snow. Refused
  // in the air, the third reading met "2 falls left" bare.)
  it('takes the fall limit’s first card at a get-up off the snow, where the lantern’s waits', () => {
    ride.air = true;
    try {
      expect(band().n.first('lantern')).toBe(false);
      const { n } = band();
      expect(n.first('falls', 2)).toBe(true);
      expect(n.hasFirst('falls')).toBe(true);
    } finally {
      ride.air = false;
    }
  });
});

// Round 12 (q1): a card asks the Voice for the top (game/voice.ts): it goes up at the next settle, waits behind what
// outranks it, and one the race has not reached yet is dropped to its place, the drop logged.
describe('Notices with the Voice', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('document', { createElement: (tag: string) => new FakeEl(tag) });
    vi.stubGlobal(
      'MutationObserver',
      class {
        observe(): void {}
      },
    );
  });

  afterEach(() => {
    voice.stop();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const band = () => {
    const parent = new FakeEl('div');
    const n = new Notices(parent as unknown as HTMLElement);
    const up = (): string | null => (n.current as unknown as FakeEl | null)?.className ?? null;
    return { n, up };
  };
  /** Frames from `from` to `to` run ms, the timers with them (through a new thing's news settle, 150 ms). */
  const frames = (from: number, to: number): void => {
    for (let t = from; t <= to; t += 16) {
      vi.advanceTimersByTime(16);
      voice.frame(t);
    }
  };

  it("goes up at the Voice's next settle, holding the top", () => {
    voice.start(3);
    voice.frame(10_000);
    const { n, up } = band();
    n.warn('Avalanche!', ChaosEvent.Avalanche);
    expect(up()).toBeNull();
    voice.frame(10_016);
    expect(up()).not.toBeNull();
    expect(voice.holder('top')).toMatch(/^card:/);
  });

  it('a race card before the race arrives (run 1, 20 s) never goes up: its fact goes to the pill, and the drop is logged', () => {
    voice.start(1);
    voice.log = true;
    const { n, up } = band();
    voice.frame(5_000);
    n.race('Pip Thistle passed you', 'pool');
    for (let t = 5_016; t < 5_000 + 3_500; t += 16) {
      voice.frame(t);
      expect(up()).toBeNull();
    }
    expect(voice.drops.map((d) => [d.dest, d.why])).toContainEqual([DEST.pill, 'arrival']);
  });

  it('a card cut short by right of way goes back to wait, and comes up again when the top is free', () => {
    voice.start(3);
    voice.frame(10_000);
    const { n, up } = band();
    // (A set piece's card: the hazard's warning is the danger's own now, which a fall does not cut.)
    n.legend('The Long Night', 'Ride it out');
    frames(10_016, 10_200);
    const was = up();
    expect(was).not.toBeNull();
    vi.advanceTimersByTime(200);
    // (Your fall's moment takes the top at once.)
    voice.force({ id: 'fall', place: 'top', rank: RANK.fall, right: true, words: 'Wipeout' });
    expect(voice.holder('top')).toBe('fall');
    voice.done('fall');
    let back = false;
    for (let t = 10_300; t < 13_000 && !back; t += 16) {
      vi.advanceTimersByTime(16);
      voice.frame(t);
      back = voice.holder('top')?.startsWith('card:') === true;
    }
    expect(back).toBe(true);
  });

  // (Q6's count, run 3: the Ice Bridge's chip waited for the top, its result came, and it went up with the live chip's
  // 30 s: the result stood 14 s, until the next card.)
  it("a set piece's chip still waiting when its result comes goes up for the result's time, not the live chip's", () => {
    voice.start(3);
    voice.frame(10_000);
    // (The chase's instrument has just taken the top: the chip waits out the 1.5 s rule.)
    voice.force({ id: 'danger', place: 'top', rank: RANK.chase, words: 'avalanche' });
    const { n, up } = band();
    n.momentLive('The Ice Bridge', 'Right behind you');
    voice.frame(10_016);
    expect(up()).toBeNull();
    n.momentDone('The Ice Bridge', 'Made it across', true);
    let t = 10_016;
    while (up() === null && t < 12_000) {
      t += 16;
      vi.advanceTimersByTime(16);
      voice.frame(t);
    }
    expect(up()).not.toBeNull();
    expect(voice.holder('top')).toMatch(/^card:/);
    vi.advanceTimersByTime(2_500);
    expect(up()).toBeNull();
  });

  it('with the Voice off (the results, the title), a card goes up at once as before', () => {
    const { n, up } = band();
    n.warn('Avalanche!', ChaosEvent.Avalanche);
    expect(up()).not.toBeNull();
  });

  // (The critics, n5: the warning had lost its right of way, and waited behind a set piece's card or the gate's row.)
  it("the hazard's warning goes up at the next settle over a set piece's card or a stage card, a reserve in force", () => {
    for (const put of ['legend', 'stage'] as const) {
      voice.start(3);
      voice.frame(10_000);
      const { n, up } = band();
      if (put === 'legend') n.legend('The Long Night', 'Ride it out');
      else n.stageLine('Stage 2', '0:41.2', null, null, 'Stage 2');
      frames(10_016, 10_200);
      expect(up()).not.toBeNull();
      vi.advanceTimersByTime(100);
      // (The gate's row is coming.)
      voice.reserve(RANK.row);
      n.warn('Avalanche!', ChaosEvent.Avalanche);
      voice.frame(10_316);
      expect(up()).toContain('gs-warn');
      voice.stop();
    }
  });

  // (The critics, n26: right of way is never dropped in the run, in the card queue too.)
  it('a card of right of way queued behind another is never dropped in the run: it goes up when that one has gone', () => {
    voice.start(3);
    voice.log = true;
    voice.frame(10_000);
    const { n, up } = band();
    n.warn('Avalanche!', ChaosEvent.Avalanche);
    voice.frame(10_016);
    n.warn('Yeti!', ChaosEvent.Yeti);
    let t = 10_016;
    let yeti = false;
    while (t < 22_000 && !yeti) {
      t += 16;
      // (The first warning is said again for 4 s: its card stays.)
      if (t < 14_000 && t % 1000 < 16) n.warn('Avalanche!', ChaosEvent.Avalanche);
      vi.advanceTimersByTime(16);
      voice.frame(t);
      yeti = up()?.includes('e-yeti') === true;
    }
    expect(yeti).toBe(true);
    expect(t).toBeGreaterThan(14_000);
    expect(voice.drops).toEqual([]);
  });

  // (The critics, n13: "Finish +N" asked for the top alone, the finish's card outranked it, and it was dropped every time.)
  it('"Finish +N" rides under the finish card, and its figure reaches the screen', () => {
    voice.start(SCORE_RUN);
    voice.log = true;
    voice.frame(60_000);
    const { n, up } = band();
    const slot = new FakeEl('div');
    const noop = (): void => undefined;
    const hud = { calloutSlot: slot, onComboIn: null, draftSaid: false, comboShown: false, flowOn: false, flowNamed: false, beat: noop, showScore: noop, holdScore: noop, say: noop, rankNow: noop, runNo: SCORE_RUN } as unknown as Hud;
    const fx = new Fx(new FakeEl('div') as unknown as HTMLElement, hud);
    const router = new BeatRouter(hud, fx, n);
    router.handle([{ type: 'finish', tick: 1, bonus: 1500, seconds: 72.4, rank: 2, of: 6 }]);
    for (let t = 60_016; t < 61_000; t += 16) {
      vi.advanceTimersByTime(16);
      voice.frame(t);
    }
    expect(up()).toContain('gs-done');
    const text = (e: FakeEl): string => e.textContent + e.children.map(text).join(' ');
    expect(text(slot)).toContain('Finish');
    expect(text(slot)).toContain('+1,500');
    expect(voice.drops).toEqual([]);
    expect(voice.count).toBe(2);
  });
});

// Round 11 (clear3): nothing a new player reads in the first five minutes contradicts the run or names what was never told.
describe('the first five minutes say what was done', () => {
  const base = { tick: 1 };
  const call = (source: string, label: string, points = 80) => ({ ...base, type: 'callout' as const, source, say: { label, points, tone: 'normal' as const } }) as unknown as Beat;

  // (Round 12, q1: from run 11, reached.ts SCORE_RUN; before it the results say the points.)
  it('the finish says its points and holds the score up to the results', () => {
    const r = rig([], { runNo: SCORE_RUN });
    r.router.handle([{ ...base, type: 'finish', bonus: 13250, seconds: 147.1, rank: 6, of: 6 } as Beat]);
    expect(r.of('fx.pop').map((c) => [c[1], c[2]])).toEqual([['Finish', 13250]]);
    expect(r.of('hud.showScore')).toHaveLength(1);
  });

  it('in the first ten runs the finish says its place and time, not its points (a points Trial or a score mission says them)', () => {
    for (const runNo of [1, 3, SCORE_RUN - 1]) {
      const r = rig([], { runNo });
      r.router.handle([{ ...base, type: 'finish', bonus: 13250, seconds: 147.1, rank: 6, of: 6 } as Beat]);
      expect(r.of('fx.pop')).toEqual([]);
      expect(r.of('hud.showScore')).toHaveLength(0);
    }
    voice.points = true;
    try {
      const r = rig([], { runNo: 1 });
      r.router.handle([{ ...base, type: 'finish', bonus: 13250, seconds: 147.1, rank: 6, of: 6 } as Beat]);
      expect(r.of('fx.pop').map((c) => [c[1], c[2]])).toEqual([['Finish', 13250]]);
    } finally {
      voice.points = false;
    }
  });

  it('a fall with a cell lit under Comet’s Tail says why the lantern did not save it', () => {
    const r = rig([], { lanternEmpty: false });
    r.router.handle([{ ...base, type: 'tumble', phase: 'start', cause: 'tree', left: 2, free: false, x: 0, z: 900, noSave: true } as Beat]);
    expect(r.of('fx.pop').map((c) => c[1])).toEqual(['Comet’s Tail: no saves']);
  });

  it('the fall limit’s first card says the count, so the callout does not', () => {
    const up = { ...base, type: 'tumble', phase: 'end', cause: 'tree', left: 2, free: false, x: 0, z: 900 } as Beat;
    const r = rig(['falls']);
    r.router.handle([up]);
    expect(r.of('fx.pop')).toHaveLength(0);
    const later = rig();
    later.router.handle([up]);
    expect(later.of('fx.pop').map((c) => c[1])).toEqual(['2\u00a0falls left']);
  });

  it('a wake and a drift wait for their lessons, and a clean landing is "Landed" before run 3', () => {
    const r = rig([], { runNo: 2, wakeTaught: false, driftTaught: false });
    r.router.handle([call('draft', 'Ghost wake', 40), call('drift', 'Drift', 150), call('clean', 'Clean landing')]);
    expect(r.of('fx.pop').map((c) => c[1])).toEqual(['Landed']);
    const later = rig([], { runNo: 3, wakeTaught: true, driftTaught: true });
    later.router.handle([call('draft', 'Ghost wake', 40), call('drift', 'Drift', 150), call('clean', 'Clean landing')]);
    expect(later.of('fx.pop').map((c) => c[1])).toEqual(['Ghost wake', 'Drift', 'Clean landing']);
  });

  it('a wake’s boost waits with the wake, and a combo is not said by name before it is taught', () => {
    const bank = { ...base, type: 'bank', points: 840, mult: 2, origin: 420, tier: 1, header: null, bump: false } as unknown as Beat;
    const lost = { ...base, type: 'comboLost', points: 120, stake: 120, best: false, crack: false } as unknown as Beat;
    const r = rig([], { runNo: 1, wakeTaught: false, comboTaught: false });
    r.router.handle([call('slingshot', 'Wake boost', 200), bank, lost]);
    expect(r.of('fx.pop')).toHaveLength(0);
    expect(r.of('fx.cashIn')).toHaveLength(0);
    expect(r.of('fx.lost')).toHaveLength(0);
    expect(r.of('hud.showScore')).toHaveLength(1);
    const later = rig([], { runNo: 2, wakeTaught: true, comboTaught: true });
    later.router.handle([call('slingshot', 'Wake boost', 200), bank, lost]);
    expect(later.of('fx.pop').map((c) => c[1])).toEqual(['Wake boost']);
    expect(later.of('fx.cashIn')).toHaveLength(1);
    expect(later.of('fx.lost')).toHaveLength(1);
  });
});

describe('run 2’s set pieces read', () => {
  const mq = (verb: string, line: string) => ({ tick: 1, type: 'marquee', phase: 'enter', key: 'k', name: 'The Cable Cars', verb, line, cam: 'low', light: 'dawn', side: 1, took: 0, total: 0, clean: true, won: false }) as unknown as Beat;
  const mo = (verb: string, phase: string, n = 0, of = 2) => ({ tick: 2, type: 'moment', key: 'k', verb, phase, n, of }) as unknown as Beat;

  it('a race’s order waits for the machine to move, and says it then in place of its start chip', () => {
    const r = rig();
    r.router.handle([mq('race', 'Catch both cable cars')]);
    expect(r.of('notices.marquee')).toHaveLength(0);
    r.router.handle([mo('race', 'start')]);
    expect(r.of('notices.marquee').map((c) => c[2])).toEqual(['Catch both cable cars']);
    expect(r.of('notices.momentLive')).toHaveLength(0);
    r.router.handle([mo('race', 'step', 1, 2)]);
    expect(r.of('notices.momentLive').map((c) => c[2])).toEqual(['1\u00a0of\u00a02\u00a0cars']);
  });

  it('a gate missed stands until the result: the count from nought again is not said', () => {
    const r = rig();
    r.router.handle([mq('gates', 'Ride through every gate'), mo('gates', 'start', 0, 7), mo('gates', 'step', 1, 7), mo('gates', 'miss', 0, 7), mo('gates', 'step', 1, 7)]);
    expect(r.of('notices.momentLive').map((c) => c[2])).toEqual(['0\u00a0of\u00a07\u00a0gates', '1\u00a0of\u00a07\u00a0gates', 'Missed a gate']);
  });

  // Round 12 (q2): the decision's own pay, wired from the sim's moment event (director.ts), names a lit lantern only.
  const paid = (verb: string, phase: string, n: number, of: number, p: { paid: number; due: number; lit: boolean; short: number }) => ({ ...(mo(verb, phase, n, of) as object), ...p }) as unknown as Beat;
  it('q2: a decision says the lantern only when a cell lit, a part credit\'s too, from run 2; a win that lit none says the result alone', () => {
    const done = (runNo: number, beats: Beat[]): unknown[] => {
      const r = rig([], { runNo });
      r.router.handle([mq('rings', 'Fly every ring'), ...beats]);
      return r.of('notices.momentDone').map((c) => c[2]);
    };
    expect(done(2, [paid('rings', 'won', 3, 3, { paid: 100, due: 1, lit: true, short: 0 })])).toEqual(['All three rings \u00b7 Lantern lit']);
    expect(done(2, [paid('rings', 'won', 3, 3, { paid: 100, due: 1, lit: false, short: 0 })])).toEqual(['All three rings']);
    expect(done(2, [paid('rings', 'won', 3, 3, { paid: 0, due: 1, lit: false, short: 0 })])).toEqual(['All three rings']);
    expect(done(2, [paid('rings', 'lost', 2, 3, { paid: 50, due: 0.5, lit: true, short: 1 })])).toEqual(['One ring short \u00b7 Lantern lit']);
    expect(done(2, [paid('rings', 'lost', 2, 3, { paid: 50, due: 0.5, lit: false, short: 1 })])).toEqual(['One ring short']);
    // (Gates count again after a miss: the sim's own shortfall says how far short.)
    expect(done(2, [paid('gates', 'lost', 5, 7, { paid: 25, due: 0.25, lit: false, short: 2 })])).toEqual(['Two gates short']);
    // (Run 1 never names the lantern, for a piece it asks; its count stays.)
    expect(momentPaid({ phase: 'won', paid: 100, due: 1, lit: true, short: 0 }, 1)).toEqual({ paid: 100, due: 0, lit: false, short: 0 });
    expect(momentPaid({ phase: 'lost', paid: 50, due: 0.5, lit: true, short: 1 }, 1)).toEqual({ paid: 50, due: 0, lit: false, short: 1 });
    expect(momentPaid({ phase: 'step', paid: 50, due: 0.5, lit: true, short: 1 }, 2)).toBeUndefined();
    // (Round 12, q2, R1: the run's goal's card, and a call naming the goal's rider is the goal's card.)
    const r = rig();
    const ghost = { id: 1, name: 'Bram Oakhollow', kind: 'pool', dx: 0 };
    r.router.handle([
      { tick: 3, type: 'raceCall', ghost, word: 'rematch', sr: '', goal: { time: 143.6 } } as unknown as Beat,
      { tick: 4, type: 'goal', goal: { kind: 'unlock', key: 'k', name: 'Pinecrest', text: 'Frostfang' }, kind: 'pool' } as unknown as Beat,
    ]);
    expect(r.of('notices.race')).toEqual([
      ['notices.race', 'Beat Bram Oakhollow', 'pool', '2:23.6', 'Bram Oakhollow', true],
      ['notices.race', 'Reach the finish', 'pool', 'Frostfang opens', undefined, true],
    ]);
    // (No pay carried, a run without the window: the result alone, no "Lantern lit" of the router's own.)
    expect(done(2, [mo('rings', 'won', 3, 3)])).toEqual(['All three rings']);
  });
});

// Round 11 (clear5, DECISIONS 441): inside 60 m of a charm gate its arches' tags win over a stage card; a race started
// level with its rider says "Stay ahead"; a charm's take holds its whole life (Fx.take).
describe('round 11, clear5: the arches, the race card and the take', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('document', { createElement: (tag: string) => new FakeEl(tag) });
    vi.stubGlobal(
      'MutationObserver',
      class {
        observe(): void {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const band = () => {
    const parent = new FakeEl('div');
    const n = new Notices(parent as unknown as HTMLElement);
    const up = (): string | null => (n.current as unknown as FakeEl | null)?.className ?? null;
    const classes = (): string[] => {
      const out: string[] = [];
      const walk = (e: FakeEl): void => {
        out.push(e.className);
        for (const c of e.children) walk(c);
      };
      const cur = n.current as unknown as FakeEl | null;
      if (cur) walk(cur);
      return out;
    };
    return { n, up, classes };
  };
  const stage = (n: Notices) => n.stageLine('Timberline Glades', '0:42.2', { text: '0.1 s ahead of Old Wren', kind: 'pool', name: 'Old Wren', tone: 'ahead' }, '11.2 s ahead of your best', 'Stage 1');

  it('a stage card without its time before the arches waits for the gate, and goes up after it without its rider split', () => {
    const { n, up, classes } = band();
    // 90 m from the gate at 30 m/s: a second to the arches' 60 m, less than the card's two.
    expect(n.archAhead(90, 30)).toBe(false);
    stage(n);
    expect(up()).toBeNull();
    expect(n.archAhead(50, 30)).toBe(true);
    // Held past the stage's three seconds of waiting: its wait starts at the gate.
    vi.advanceTimersByTime(4000);
    expect(up()).toBeNull();
    n.archAhead(Infinity, 30);
    expect(up()).toContain('gs-line');
    // The race at the line has moved on by the gate: the split against Old Wren is gone, the best stays.
    expect(classes().some((c) => c.includes('is-split'))).toBe(false);
    expect(classes().some((c) => c.includes('k-you'))).toBe(true);
  });

  it('a stage card with its time before the arches goes up, and leaves at 60 m', () => {
    const { n, up } = band();
    n.archAhead(200, 30);
    stage(n);
    expect(up()).toContain('gs-line');
    vi.advanceTimersByTime(1200);
    n.archAhead(59, 30);
    expect(up()).toBeNull();
    // Not back after the gate: it had its moment.
    n.archAhead(Infinity, 30);
    expect(up()).toBeNull();
  });

  it('a race started level with its rider, or ahead, says "Stay ahead"; one behind its rider "Beat"', () => {
    const juno: GhostRef = { id: 6, name: 'Juno Vale', kind: 'pool', dx: 0 };
    const level = rig();
    level.router.handle([{ type: 'showdown', tick: 1, phase: 'start', ghost: juno, markerZ: 1495, ahead: 0.6 }]);
    expect(level.of('notices.race')).toEqual([['notices.race', 'Stay ahead of Juno', 'pool', 'Reach the pillars first']]);
    const behind = rig();
    behind.router.handle([{ type: 'showdown', tick: 1, phase: 'start', ghost: juno, markerZ: 1495, ahead: 2.5 }]);
    expect(behind.of('notices.race')).toEqual([['notices.race', 'Beat Juno in 290\u00a0m', 'pool', 'Reach the pillars first']]);
  });

  it("a charm's take is the take's own line (Fx.take), its offer near the gate the gate's", () => {
    const r = rig();
    r.router.handle([
      { type: 'charmGate', tick: 1, phase: 'near', gate: 0, offers: [1, 2, 3], id: -1, lane: -1, say: { label: 'Ride through one', points: 0, tone: 'normal' } },
      { type: 'charmGate', tick: 2, phase: 'take', gate: 0, offers: [1, 2, 3], id: 2, lane: 1, say: { label: 'Guardian Wisp charm: a save each stage', points: 0, tone: 'big' } },
    ] as unknown as Beat[]);
    expect(r.of('fx.gate').map((c) => c[1])).toEqual(['Ride through one']);
    expect(r.of('fx.take').map((c) => c[1])).toEqual(['Guardian Wisp charm: a save each stage']);
    expect(r.of('fx.pop')).toHaveLength(0);
  });

  it('the rider a stage card has just put you ahead of passing you is not said; another is, and so is that one later', () => {
    const r = rig();
    const stage = { tick: 1, type: 'stage', index: 0, name: 'Timberline Glades', last: false, seconds: 53.4, vsGhost: { name: 'Mila', kind: 'grudge', delta: -0.1 }, vsBest: null } as unknown as Beat;
    r.router.handle([stage]);
    vi.advanceTimersByTime(900);
    r.router.handle([{ type: 'passedBy', tick: 60, ghost: mila, muted: false }]);
    expect(r.of('hud.flashPass')).toEqual([]);
    r.router.handle([{ type: 'passedBy', tick: 61, ghost: pool, muted: false }]);
    expect(r.of('hud.flashPass').map((c) => c[1])).toEqual(['Tess']);
    vi.advanceTimersByTime(3000);
    r.router.handle([{ type: 'passedBy', tick: 300, ghost: mila, muted: false }]);
    expect(r.of('hud.flashPass').map((c) => c[1])).toEqual(['Tess', 'Mila']);
  });

  it('a rider said passing you is not said pulling ahead just after; later, or another rider, is', () => {
    const r = rig();
    r.router.handle([{ type: 'passedBy', tick: 1, ghost: mila, muted: false }]);
    vi.advanceTimersByTime(1500);
    const away = (tick: number, ghost: typeof mila) => ({ type: 'raceNews', tick, ghost, news: 'pulledAway', text: `${ghost.name} pulled ahead`, pan: 0, gain: 0.6 }) as unknown as Beat;
    r.router.handle([away(90, mila)]);
    r.router.handle([{ type: 'duel', tick: 91, phase: 'lost', ghost: mila, gifts: 0 }]);
    expect(r.of('hud.news')).toEqual([]);
    r.router.handle([away(92, pool)]);
    expect(r.of('hud.news').map((c) => c[1])).toEqual(['Tess']);
    vi.advanceTimersByTime(5000);
    r.router.handle([away(400, mila)]);
    expect(r.of('hud.news').map((c) => c[1])).toEqual(['Tess', 'Mila']);
  });

  it('a lamplit line whose card went up says why it stayed dark with no lamp taken; one never carded says nothing', () => {
    const r = rig();
    const line = (tick: number, phase: string, ln: number, n: number, why: string | null) => ({ type: 'lamplit', tick, phase, line: ln, n, of: 5, why, ground: 0, side: 0 }) as unknown as Beat;
    r.router.handle([line(1, 'near', 2, 0, null), line(90, 'out', 2, 0, 'boost')]);
    expect(r.of('notices.momentDone')).toEqual([['notices.momentDone', 'Lamplit line', 'Boosted: line dark', false]]);
    // (A line come upon after a fall gets no card, and is passed by in silence.)
    r.router.handle([line(400, 'out', 3, 0, 'miss')]);
    expect(r.of('notices.momentDone')).toHaveLength(1);
  });
});
// Round 12 (q1): the critics' recheck (shots/r12/critics/recheck-q1.json, by its "n"; DECISIONS 462), through the real Fx,
// Notices and beat router, with a Hud stand-in that runs the HUD's own score and paid-chip code each frame (hud.ts
// ScoreRide, PaidHold), as Hud.update does.
describe("The critics' recheck (q1)", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('document', { createElement: (tag: string) => new FakeEl(tag) });
    vi.stubGlobal(
      'MutationObserver',
      class {
        observe(): void {}
      },
    );
    vi.stubGlobal('requestAnimationFrame', () => 0);
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
  });

  afterEach(() => {
    voice.stop();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  const noop = (): void => undefined;
  const text = (e: FakeEl): string => e.textContent + ' ' + e.children.map(text).join(' ');
  let tick = 1;

  /** Run `run` on the Voice's clock from 10 s: the real Fx, Notices and router, the HUD's score and paid chip. */
  function sit(run: number, o: { taught?: boolean } = {}) {
    voice.start(run);
    voice.log = true;
    let t = 10_000;
    voice.frame(t);
    const slot = new FakeEl('div');
    const notices = new Notices(new FakeEl('div') as unknown as HTMLElement);
    const asks = hudAsks();
    const ride = new ScoreRide(asks.score);
    const hold = new PaidHold(asks.paid);
    const m = { score: 20_000 };
    let figure = -1;
    let scoreOn = false;
    let chipOn = false;
    // (Round 12, q3: the paid chip's figure as Hud.update writes it, every frame it stands, writePaid: the test reads the
    // chip's text, never the hold's figure, the critic's q1.)
    const chipEl = new FakeEl('span');
    const chipTxt = new Txt(chipEl as unknown as HTMLElement);
    const paidSt = { pts: -1 };
    // (Round 12, q2, decision 7: a cleared thing's name on the chip's line, as Hud.chipSay holds it; the frame's step is
    // the HUD's own, sayStep, the critics' second recheck k4.)
    let sayWant: { words: string; until: number; shown: () => void; missed: () => void } | null = null;
    let chipWords = '';
    const sayLine: SayLine = { key: '', until: -1e9, on: false };
    const hud = {
      calloutSlot: slot,
      onComboIn: null,
      draftSaid: false,
      comboShown: false,
      flowOn: false,
      flowNamed: false,
      comboTaught: o.taught ?? true,
      runNo: run,
      lanternEmpty: false,
      beat: noop,
      holdScore: noop,
      say: noop,
      rankNow: noop,
      flowState: noop,
      showScore: (_best = false, ms = SCORE_MS, join?: string, chip = false) => {
        if (scoreSaid(run, voice.points)) ride.show(performance.now(), ms, join, chip ? asks.paid.id : undefined);
      },
      paid: (points: number, under?: string, own?: boolean) => hold.paid(points, performance.now(), under, own),
      // (Hud.chipNear: the live chip, `comboShown` here, or one due; a paid figure standing is not, k1.)
      get chipNear(): boolean {
        return (this as unknown as { comboShown: boolean }).comboShown;
      },
      chipSay: (words: string, shown: () => void, missed: () => void) => {
        const was = sayWant;
        sayWant = { words, until: performance.now() + CHIP_SAY_WAIT_MS, shown, missed };
        was?.missed();
      },
    } as unknown as Hud;
    const fx = new Fx(new FakeEl('div') as unknown as HTMLElement, hud);
    const router = new BeatRouter(hud, fx, notices);
    /** States asked each frame (the avalanche's corner, a set piece's chip). */
    const states: Ask[] = [];
    const step = (ms = 16): void => {
      t += ms;
      vi.advanceTimersByTime(ms);
      voice.frame(t);
      for (const a of states) voice.state(a);
      const now = performance.now();
      const up = ride.frame(now);
      // (Its figure from the run's score as it comes up, Hud.update.)
      if (up && !scoreOn) figure = m.score;
      scoreOn = up;
      chipOn = hold.frame(now, hud.comboShown, false);
      writePaid(chipTxt, chipOn, hold.pts, paidSt);
      const w = sayWant;
      const act = sayStep(sayLine, w ? w.until : null, chipOn ? 'p' + hold.pts : hud.comboShown ? 'live' : '', false, now);
      if (w && act !== null) {
        sayWant = null;
        if (act === 'draw') {
          chipWords = w.words;
          w.shown();
        } else w.missed();
      }
    };
    /** Frames for `ms`, one at a time. */
    const warm = (ms: number): void => {
      const end = t + ms;
      while (t < end) step();
    };
    return {
      router,
      warm,
      fx,
      notices,
      m,
      states,
      step,
      t: () => t,
      said: () => text(slot),
      score: () => (scoreOn ? figure : -1),
      /** The paid chip's figure as its text says it (-1: no paid chip). */
      chip: () => (chipOn ? Number(chipEl.textContent.replace(/[^0-9]/g, '')) : -1),
      hud,
      chipSaid: () => chipWords,
      /** The name line shows this frame (sayStep). */
      chipLine: () => sayLine.on,
      card: () => (notices.current as unknown as FakeEl | null)?.className ?? null,
    };
  }
  const bank = (points: number): Beat => ({ type: 'bank', tick: ++tick, points, mult: 3, origin: Math.round(points / 3), tier: 1, header: null, bump: false }) as unknown as Beat;
  const pass = { text: 'Juno Vale passed you', tone: 'normal' as const, key: 'Juno Vale', name: 'Juno Vale', by: true, wreck: true };

  // (n0, n2: the pass was said after the results opened, a second new thing inside 1.5 s of "Combo lost".)
  // (Round 12, q3: m1's sheet, keys run 1 at 38 to 42 s: "Combo +16,065" waited behind the lantern's card while the chip
  // took the next pay's "+666", went up under it, and then took a third pay's 161 in a fold, "Combo +16,226", a figure
  // no chip showed. Both critics of Q6c: the figures disagree.)
  it('a paid figure ties to its combo: a new pay retires the last one\'s line, waiting or standing, and no paid line folds', () => {
    const s = sit(3);
    s.warm(2000);
    type Item = { label: string; points: number; vid?: string };
    const items = (): Item[] => (s.fx as unknown as { items: Item[] }).items.filter((c) => c.label.startsWith('Combo'));
    const seen = new Set<number>();
    let last = 0;
    const watch = (ms: number): void => {
      const end = s.t() + ms;
      while (s.t() < end) {
        s.step();
        // (Every paid line standing says the newest pay, the one the chip holds.)
        for (const c of items()) {
          seen.add(c.points);
          expect(c.points).toBe(last);
          if (s.chip() > 0) expect(s.chip()).toBe(c.points);
        }
      }
    };
    // A card has the top: the first pay's line waits behind it.
    s.notices.stageLine('Stage 1', '1:00.8', null, null, '1');
    watch(300);
    s.router.handle([bank(16_065)]);
    last = 16_065;
    watch(500);
    expect(items()).toEqual([]);
    // The next pay while it waits: it is withdrawn, its figure for Details, and the chip holds the new one.
    s.router.handle([bank(666)]);
    last = 666;
    expect(voice.drops.some((d) => d.words.startsWith('Combo') && d.why === 'cut')).toBe(true);
    // (The card outlasts its wait here: dropped to Details, as any paid line given no room.)
    watch(5000);
    expect(s.card()).toBeNull();
    // A pay with the top free goes up; a fourth while it stands: the third goes at once, the fourth is said alone, never
    // summed.
    s.router.handle([bank(2_220)]);
    last = 2_220;
    watch(1600);
    expect(items().length).toBe(1);
    // (The chip came up holding the third's figure; the fourth pays while it stands, and the chip says the fourth's from
    // the next frame: written only as the chip turned paid, it went on saying "+2,220" over "Combo +161", the critic's q1.
    // Round 12, q4: one bank, one figure: while the third's line stands the chip has given way to it, m1b's "+120" over
    // "Combo +120".)
    expect(s.chip()).toBe(-1);
    s.router.handle([bank(161)]);
    last = 161;
    expect(items()).toEqual([]);
    // (Round 12, q4: the fourth's figure comes on the chip or on its own line, whichever the Voice lets in first, never
    // both: the chip had given way to the third's line, so it comes back as a new thing.)
    let fourth = false;
    for (let i = 0; i < 200 && !fourth; i++) {
      s.step();
      const onLine = items().some((c) => c.points === 161);
      expect(onLine && s.chip() > 0).toBe(false);
      fourth = onLine || s.chip() === 161;
    }
    expect(fourth).toBe(true);
    watch(4000);
    expect(seen.has(2_220) && seen.has(161)).toBe(true);
    expect([...seen].every((p) => [666, 2_220, 161].includes(p))).toBe(true);
  });

  // (Round 12, q3: m1's sheet, keys run 1 at 150 to 155 s: "You took the lead" up beside 3rd, "Juno Vale passed you" said
  // 1.7 s after the step it explained, beside the 3rd it had made.)
  it('a place step retires the last step\'s words, standing or waiting; other words stay', () => {
    const s = sit(3);
    s.warm(2000);
    s.fx.side({ text: 'You took the lead', tone: 'big', key: LEAD_KEY, step: true });
    s.warm(300);
    expect(s.said()).toContain('You took the lead');
    s.fx.placeStepped();
    s.warm(50);
    expect((s.fx as unknown as { items: unknown[] }).items).toEqual([]);
    // Waiting (here behind the 1.5 s the lead line opened): withdrawn, its fact the place's.
    s.fx.side({ text: '2 riders passed you', tone: 'normal', key: MANY_KEY, by: true, step: true });
    s.warm(100);
    s.fx.placeStepped();
    expect(voice.drops.some((d) => d.why === 'cut' && d.dest === DEST.place)).toBe(true);
    s.warm(3000);
    expect(s.said()).not.toContain('riders passed you');
    // A pass not a step's reason (a race's result, said as it comes) stays.
    s.fx.side({ text: 'You held off Mila', tone: 'big', key: 'Mila' });
    s.warm(300);
    s.fx.placeStepped();
    s.warm(50);
    expect(s.said()).toContain('You held off Mila');
  });

  /** The HUD's own pass code (Hud.flashPass, placeWhy, stepWord, passWord, sayPass) on a stand-in, its words to the real
   *  Fx and its step, with the step's words, to Fx.placeStepped, as ui.ts wires them (run.hud.onSideLine,
   *  run.hud.onPlaceStep). */
  function passHud(s: ReturnType<typeof sit>, pill = '') {
    const proto = Hud.prototype as unknown as Record<'flashPass' | 'placeWhy' | 'stepWord' | 'passWord' | 'sayPass', (...a: unknown[]) => unknown>;
    const steps: number[] = [];
    const h = {
      book: new PassBook(),
      passWhy: null,
      rivalSaid: { name: '', at: -1e9 },
      pw: { wantName: pill },
      wreckNowF: false,
      say: noop,
      onSideLine: (w: SideWord) => s.fx.side(w),
      onPlaceStep: (w: SideWord | null) => {
        steps.push(performance.now());
        s.fx.placeStepped(w);
      },
      sayPass: proto.sayPass,
      passWord: proto.passWord,
      stepWord: proto.stepWord,
      placeWhy: proto.placeWhy,
    };
    return {
      h,
      steps,
      pass: (name: string, passed: boolean, word = 'passed'): void => void proto.flashPass.call(h, name, 'pool', passed, '', word),
      step: (prev: number, r: number): void => void proto.placeWhy.call(h, prev, r, performance.now(), 6),
    };
  }
  /** The line says each of `parts` (a rider's name is its own element, after the words). */
  const says = (s: ReturnType<typeof sit>, ...parts: string[]): boolean => parts.every((p) => s.said().includes(p));
  /** A race's result comes up: the next new thing waits out the 1.5 s between new things. */
  const busy = (s: ReturnType<typeof sit>, name: string): void => {
    s.fx.side({ text: `You held off ${name}`, tone: 'big', key: name, name });
    s.warm(300);
    expect(says(s, name)).toBe(true);
  };

  // (Round 12, q3: the critic's q6, the HUD's own paths: a place step retires the last step's words through the hook.)
  // (Round 12, q4, m1b's seventh finding: 2nd to 6th in 9 s after "Your lantern saved you", and nothing said why.)
  it('q4: the first step down inside SLOW_WHY_MS of a save says "The crash slowed you" in place of its words, once', () => {
    const s = sit(3);
    s.warm(2000);
    const p = passHud(s);
    (p.h as unknown as { slowAt: number }).slowAt = performance.now();
    s.warm(3000);
    p.pass('Juno Vale', false);
    p.step(2, 3);
    s.warm(300);
    expect(s.said()).toContain('The crash slowed you');
    expect(s.said()).not.toContain('Juno Vale');
    // (The next step down is named as before.)
    s.warm(2500);
    p.pass('Mika', false);
    p.step(3, 4);
    s.warm(300);
    expect(says(s, 'Mika')).toBe(true);
    voice.stop();
    // (Past SLOW_WHY_MS, a step up, or a step the place alone says: as before.)
    const late = sit(3);
    late.warm(2000);
    const q = passHud(late);
    (q.h as unknown as { slowAt: number }).slowAt = performance.now();
    late.warm(SLOW_WHY_MS + 100);
    q.pass('Juno Vale', false);
    q.step(2, 3);
    late.warm(300);
    expect(says(late, 'Juno Vale')).toBe(true);
    expect(late.said()).not.toContain('crash');
    (q.h as unknown as { slowAt: number }).slowAt = performance.now();
    late.warm(2500);
    q.pass('Mika', true);
    q.step(3, 2);
    late.warm(300);
    expect(late.said()).not.toContain('crash');
    voice.stop();
    // (And the router marks a save, the lantern's or a charm's.)
    const r = sit(3);
    let marks = 0;
    (r.hud as unknown as { slowedNow: () => void }).slowedNow = () => void marks++;
    r.router.handle([{ type: 'callout', tick: 1, source: 'ward', say: { label: 'Your lantern saved you', points: 0, tone: 'big' } } as Beat]);
    r.router.handle([{ type: 'callout', tick: 2, source: 'charmWard', say: { label: 'Guardian Wisp saved you', points: 0, tone: 'big' } } as Beat]);
    r.router.handle([{ type: 'callout', tick: 3, source: 'clean', say: { label: 'Landed', points: 50, tone: 'normal' } } as Beat]);
    expect(marks).toBe(2);
    voice.stop();
  });

  // (Round 12, q5, qa's sweep: the step of one said as the crash's is owed its pass back once on the screen, as the same
  // step said by the rider's name is.)
  it('q5: a single pass said as "The crash slowed you" leaves that rider owed a pass back, as the named step does', () => {
    const owes = (p: ReturnType<typeof passHud>, name: string): boolean => (p.h as unknown as { book: { owed: Set<string> } }).book.owed.has(name);
    const s = sit(3);
    s.warm(2000);
    const p = passHud(s);
    (p.h as unknown as { slowAt: number }).slowAt = performance.now();
    s.warm(2000);
    p.pass('Juno Vale', false);
    p.step(2, 3);
    s.warm(300);
    expect(s.said()).toContain('The crash slowed you');
    expect(owes(p, 'Juno Vale')).toBe(true);
    voice.stop();
    // (The same step named, as before.)
    const n = sit(3);
    n.warm(2000);
    const q = passHud(n);
    q.pass('Juno Vale', false);
    q.step(2, 3);
    n.warm(300);
    expect(says(n, 'Juno Vale')).toBe(true);
    expect(owes(q, 'Juno Vale')).toBe(true);
    voice.stop();
  });

  // (The critic of q4, M3, M4 and minor 5.)
  it('q4: a step is the crash\'s only for passes after the save; a reader hears who or how many; a duel\'s rider is named', () => {
    const heard = (p: ReturnType<typeof passHud>): string[] => {
      const out: string[] = [];
      (p.h as unknown as { say: (t: string) => void }).say = (t: string) => void out.push(t);
      return out;
    };
    // (M3: Juno passes you, then the crash and its save, then the step: Juno's pass, named.)
    const a = sit(3);
    a.warm(2000);
    const pa = passHud(a);
    pa.pass('Juno Vale', false);
    a.warm(300);
    (pa.h as unknown as { slowAt: number }).slowAt = performance.now();
    a.warm(700);
    pa.step(2, 3);
    a.warm(300);
    expect(says(a, 'Juno Vale')).toBe(true);
    expect(a.said()).not.toContain('crash');
    voice.stop();
    // (A step of two, one pass before the save and one after: the count, as before; both after: the crash's.)
    const b = sit(3);
    b.warm(2000);
    const pb = passHud(b);
    const hb = heard(pb);
    pb.pass('Juno Vale', false);
    b.warm(200);
    (pb.h as unknown as { slowAt: number }).slowAt = performance.now();
    b.warm(1000);
    pb.pass('Mika', false);
    pb.step(2, 4);
    b.warm(300);
    expect(b.said()).not.toContain('crash');
    expect(hb.join(' ').replace(/\u00a0/g, ' ')).toContain('2 riders passed you');
    b.warm(2500);
    pb.pass('Tess', false);
    b.warm(100);
    pb.pass('Old Wren', false);
    pb.step(4, 6);
    b.warm(300);
    expect(b.said()).toContain('The crash slowed you');
    // (M4: the reader hears the count with it.)
    expect(hb.slice(-2).map((t) => t.replace(/\u00a0/g, ' '))).toEqual(['The crash slowed you', '2 riders passed you']);
    voice.stop();
    // (A step of one: the reader hears the rider with it; the screen, the four words.)
    const c = sit(3);
    c.warm(2000);
    const pc = passHud(c);
    const hc = heard(pc);
    (pc.h as unknown as { slowAt: number }).slowAt = performance.now();
    c.warm(2000);
    pc.pass('Juno Vale', false);
    pc.step(2, 3);
    c.warm(300);
    expect(c.said()).toContain('The crash slowed you');
    expect(c.said()).not.toContain('Juno Vale');
    expect(hc).toEqual(['The crash slowed you', 'Juno Vale passed you']);
    voice.stop();
    // (Minor 5: in a duel, its rider passing you is named.)
    const d = sit(3);
    d.warm(2000);
    const pd = passHud(d);
    (pd.h as unknown as { duelName: string }).duelName = 'Juno Vale';
    (pd.h as unknown as { slowAt: number }).slowAt = performance.now();
    d.warm(2000);
    pd.pass('Juno Vale', false);
    pd.step(2, 3);
    d.warm(300);
    expect(says(d, 'Juno Vale')).toBe(true);
    expect(d.said()).not.toContain('crash');
    voice.stop();
  });

  it("a place step's hook retires the last step's words before the step's own are said", () => {
    const s = sit(3);
    s.warm(2000);
    const p = passHud(s);
    p.pass('Juno Vale', false);
    p.step(2, 3);
    expect(p.steps.length).toBe(1);
    s.warm(300);
    expect(says(s, 'Juno Vale', 'passed you')).toBe(true);
    s.warm(1800);
    p.pass('Mila Hart', false);
    p.step(3, 4);
    expect(p.steps.length).toBe(2);
    s.warm(300);
    expect(says(s, 'Juno Vale')).toBe(false);
    expect(says(s, 'Mila Hart', 'passed you')).toBe(true);
  });

  // (Round 12, q3: the critics' recheck r1: waiting at most 0.85 s, a step's words were dropped whenever anything new went
  // up in the 0.65 s before the step; run 11 by keys said 2 and dropped 15, "You passed your best" three times. They wait
  // out one 1.5 s gap again, RACE_WAIT_MS, an owed pass back OWED_WAIT_MS, and the next step settles them.)
  it("a step's words wait out one 1.5 s gap: a race's result 0.3 s before the step does not drop them", () => {
    const s = sit(3);
    s.warm(2000);
    busy(s, 'Pip Thistle');
    let shown = false;
    s.fx.side({ text: 'Juno Vale passed you', tone: 'normal', key: 'Juno Vale', name: 'Juno Vale', by: true, step: true, shown: () => (shown = true) });
    // (Granted about 1.55 s on, the 1.5 s since the result came up.)
    s.warm(1700);
    expect(shown).toBe(true);
    expect(says(s, 'Juno Vale', 'passed you')).toBe(true);
    expect(voice.drops.some((d) => d.words === 'Juno Vale passed you')).toBe(false);
  });

  it('your pass back of a rider whose pass of you was shown is said after a new thing just before its step', () => {
    const s = sit(3);
    s.warm(2000);
    const p = passHud(s);
    p.pass('Your best', false);
    p.step(3, 4);
    s.warm(300);
    expect(says(s, 'passed you')).toBe(true);
    expect(p.h.book.owed.has('Your best')).toBe(true);
    s.warm(3000);
    // m1's sheet: a line goes up, and 0.3 s later the step of your pass back.
    busy(s, 'Pip Thistle');
    p.pass('Your best', true);
    p.step(4, 3);
    s.warm(1700);
    expect(says(s, 'You passed', 'Your best')).toBe(true);
    expect(voice.drops.some((d) => d.dest === DEST.place && /Your best/.test(d.words))).toBe(false);
  });

  // (Round 12, q3, the critics' second recheck s3: the owed wait itself, past a card that outlasts the 2 s any race word
  // waits: m1's "Your best passed you" the last word said of that rider.)
  it('your owed pass back waits out a card standing past 2 s, and is said before 3.5 s', () => {
    expect(OWED_WAIT_MS).toBeGreaterThan(PLACE_GAP_MS);
    const s = sit(3);
    s.warm(2000);
    const p = passHud(s);
    p.pass('Your best', false);
    p.step(3, 4);
    s.warm(300);
    expect(p.h.book.owed.has('Your best')).toBe(true);
    s.warm(3000);
    // A race's card (rank 70, over any race word) takes the top and stands 2.8 s; 0.3 s in, the step of your pass back.
    voice.event({ id: 'card:probe', place: 'top', rank: RANK.raceCard, sys: 'race', words: 'Catch Pip Thistle', wait: 1000 }, { show: noop });
    s.warm(300);
    expect(voice.stands('card:probe')).toBe(true);
    p.pass('Your best', true);
    p.step(4, 3);
    const t0 = s.t();
    let at = -1;
    while (s.t() - t0 < 4000 && at < 0) {
      if (s.t() - t0 >= 2500 && voice.stands('card:probe')) voice.done('card:probe');
      s.step();
      if (says(s, 'You passed', 'Your best')) at = s.t() - t0;
    }
    expect(at).toBeGreaterThan(2000);
    expect(at).toBeLessThan(OWED_WAIT_MS);
    expect(voice.drops.some((d) => d.dest === DEST.place && /Your best/.test(d.words))).toBe(false);
  });

  // (Round 12, q3, the critics' second recheck s3: a rider past your wreck rides the crash's line or waits as its own,
  // never taking a standing step line in place; with no crash line up, the last wreck step's words go.)
  it("a wreck's step does not take the last step's line in place: those words go, and the wreck's ask anew", () => {
    const s = sit(3);
    s.warm(2000);
    const p = passHud(s);
    p.h.wreckNowF = true;
    type Item = { vid?: string; label: string };
    const items = (): Item[] => (s.fx as unknown as { items: Item[] }).items;
    p.pass('Juno Vale', false);
    p.step(3, 4);
    s.warm(300);
    expect(says(s, 'Juno Vale', 'passed you')).toBe(true);
    const line = items()[items().length - 1];
    const vid = line.vid ?? '';
    s.warm(500);
    p.pass('Mila Hart', false);
    p.step(4, 5);
    expect(items()).not.toContain(line);
    expect(voice.stands(vid)).toBe(false);
    // (Its own line asks the Voice, a new thing 1.5 s from the last.)
    expect(says(s, 'Mila Hart')).toBe(false);
    s.warm(1200);
    expect(says(s, 'Mila Hart', 'passed you')).toBe(true);
    expect(items()[items().length - 1]).not.toBe(line);
  });

  it("a step's words still waiting at the next step are withdrawn; standing, they take the new step's words in place", () => {
    const s = sit(3);
    s.warm(2000);
    const p = passHud(s);
    type Item = { vid?: string; label: string };
    const items = (): Item[] => (s.fx as unknown as { items: Item[] }).items;
    // Waiting behind a race's result: the next step withdraws them, its fact the place's.
    busy(s, 'Pip Thistle');
    p.pass('Juno Vale', false);
    p.step(2, 3);
    s.warm(200);
    p.pass('Mila Hart', false);
    p.step(3, 4);
    expect(voice.drops.some((d) => d.why === 'cut' && d.dest === DEST.place)).toBe(true);
    s.warm(3000);
    expect(says(s, 'Juno Vale')).toBe(false);
    s.warm(2000);
    // Granted late (1.2 s after their step, behind a race's result 0.3 s before it) and standing at the next step, 1.8 s
    // after the first: the new step's words take that line in place, no new line, and the Voice is told: new words are a
    // new thing (the critics' second recheck s1).
    busy(s, 'Old Wren');
    p.pass('Juno Vale', false);
    p.step(4, 5);
    s.warm(1650);
    expect(says(s, 'Juno Vale', 'passed you')).toBe(true);
    const line = items()[items().length - 1];
    const vid = line.vid ?? '';
    s.warm(150);
    const drops = voice.drops.length;
    p.pass('Tundra Xavi', false);
    p.step(5, 6);
    const at = s.t();
    expect(items()[items().length - 1]).toBe(line);
    expect(line.vid).toBe(vid);
    expect(says(s, 'Tundra Xavi', 'passed you')).toBe(true);
    expect(says(s, 'Juno Vale')).toBe(false);
    expect(voice.drops.length).toBe(drops);
    // (The Voice holds the new words, standing from now, and the rider shown passing you is owed a pass back.)
    const st = voice.standing().find((x) => x.id === vid);
    expect(st?.words).toMatch(/Tundra Xavi/);
    expect(st?.since).toBe(at);
    expect(p.h.book.owed.has('Tundra Xavi')).toBe(true);
    // (A card asked now waits out its 1.5 s from the new words, not from the old words' grant 0.15 s before.)
    let cardAt = -1;
    voice.event({ id: 'card:probe', place: 'top', rank: RANK.raceCard, sys: 'race', words: 'Catch Pip Thistle', wait: 3000 }, { show: () => (cardAt = s.t()) });
    // It stands its life again, and the card takes the top only after the 1.5 s.
    s.warm(1000);
    expect(says(s, 'Tundra Xavi')).toBe(true);
    while (cardAt < 0 && s.t() - at < 3000) s.step();
    expect(cardAt - at).toBeGreaterThanOrEqual(NEWS_MS);
    voice.done('card:probe');
  });

  it("a step's words that would take the line in place under a lesson's reserve let the old words go, and the place says it", () => {
    const s = sit(3);
    s.warm(2000);
    const p = passHud(s);
    type Item = { vid?: string; label: string };
    const items = (): Item[] => (s.fx as unknown as { items: Item[] }).items;
    p.pass('Juno Vale', false);
    p.step(4, 5);
    s.warm(300);
    expect(says(s, 'Juno Vale', 'passed you')).toBe(true);
    const line = items()[items().length - 1];
    s.warm(400);
    // A lesson is coming: no new thing under it, so no new words on a standing line either.
    voice.reserve(RANK.lesson);
    s.step();
    voice.reserve(RANK.lesson);
    expect(items()[items().length - 1]).toBe(line);
    p.pass('Tundra Xavi', false);
    p.step(5, 6);
    expect(items()).not.toContain(line);
    s.warm(50);
    expect(says(s, 'Juno Vale')).toBe(false);
    expect(says(s, 'Tundra Xavi')).toBe(false);
    expect(voice.drops.some((d) => d.dest === DEST.place && /Tundra Xavi/.test(d.words))).toBe(true);
    expect(p.h.book.owed.has('Tundra Xavi')).toBe(false);
  });

  // (Round 12, q3: the critic's q4: two ghosts come ready ahead step the place down two with no one going by.)
  it('a step of two places says how many only when that many passes were seen since the last', () => {
    const s = sit(3);
    s.warm(2000);
    const p = passHud(s);
    // No pass: ghosts come ready ahead. The place says it.
    p.step(3, 5);
    s.warm(400);
    expect(s.said()).not.toMatch(/riders/);
    s.warm(2000);
    // One pass and one ghost come ready: still the place's.
    p.pass('Juno Vale', false);
    p.step(5, 7);
    s.warm(400);
    expect(s.said()).not.toMatch(/riders|Juno/);
    s.warm(2000);
    // A pass undone before the step is no pass.
    p.pass('Pip Thistle', true);
    p.pass('Pip Thistle', false);
    p.pass('Mila Hart', true);
    p.pass('Old Wren', true);
    p.step(7, 5);
    s.warm(400);
    expect(s.said()).toContain('You passed 2\u00a0riders');
    s.warm(2000);
    p.pass('Pip Thistle', true);
    p.pass('Pip Thistle', false);
    p.pass('Mila Hart', false);
    p.step(5, 7);
    s.warm(400);
    expect(s.said()).not.toMatch(/riders passed you/);
  });

  // (Round 12, q3: the critic's q7: a rider was owed your pass back when their pass of you was asked, not seen; a pass back
  // said in a count or as a race's result left them owed; and a step's words replaced by a result were retired at the
  // next step.)
  it("a rider is owed your pass back only once their pass of you was seen, and the pass back is the step's reason", () => {
    const s = sit(3);
    s.warm(2000);
    const p = passHud(s);
    // Asked behind another new thing, and withdrawn by the next step before it was granted: not owed.
    busy(s, 'Pip Thistle');
    p.pass('Juno Vale', false);
    p.step(2, 3);
    expect(p.h.book.owed.has('Juno Vale')).toBe(false);
    s.warm(200);
    p.step(3, 2);
    s.warm(3000);
    expect(p.h.book.owed.has('Juno Vale')).toBe(false);
    expect(says(s, 'Juno Vale')).toBe(false);
    // Seen: owed.
    p.pass('Juno Vale', false);
    p.step(3, 4);
    s.warm(300);
    expect(says(s, 'Juno Vale', 'passed you')).toBe(true);
    expect(p.h.book.owed.has('Juno Vale')).toBe(true);
    s.warm(2000);
    // Your pass back of them, then another rider passed and passing you back: the pass back is the step's reason.
    p.pass('Juno Vale', true);
    p.pass('Mila Hart', true);
    p.pass('Mila Hart', false);
    p.step(4, 3);
    s.warm(300);
    expect(says(s, 'You passed', 'Juno Vale')).toBe(true);
    expect(p.h.book.owed.has('Juno Vale')).toBe(false);
    s.warm(2000);
    // Owed again; your pass back said in a count answers it.
    p.pass('Juno Vale', false);
    p.step(3, 4);
    s.warm(300);
    expect(p.h.book.owed.has('Juno Vale')).toBe(true);
    s.warm(2000);
    p.pass('Juno Vale', true);
    p.pass('Mila Hart', true);
    p.step(4, 2);
    s.warm(300);
    expect(s.said()).toContain('You passed 2\u00a0riders');
    expect(p.h.book.owed.has('Juno Vale')).toBe(false);
    s.warm(2000);
    // Owed again; a race's result answers it, said as it comes.
    p.pass('Juno Vale', false);
    p.step(2, 3);
    s.warm(300);
    expect(p.h.book.owed.has('Juno Vale')).toBe(true);
    p.pass('Juno Vale', true, 'duelWon');
    expect(p.h.book.owed.has('Juno Vale')).toBe(false);
  });

  it("a step's words replaced in place by a race's result are that result: the next step does not retire them", () => {
    const s = sit(3);
    s.warm(2000);
    s.fx.side({ text: 'Juno Vale passed you', tone: 'normal', key: 'Juno Vale', name: 'Juno Vale', by: true, step: true });
    s.warm(200);
    expect(says(s, 'Juno Vale', 'passed you')).toBe(true);
    s.fx.side({ text: 'You held off Juno Vale', tone: 'big', key: 'Juno Vale', name: 'Juno Vale' });
    s.warm(100);
    expect(says(s, 'held off', 'Juno Vale')).toBe(true);
    s.fx.placeStepped();
    s.warm(50);
    expect(says(s, 'held off', 'Juno Vale')).toBe(true);
  });

  // (Round 12, q3: the critics' recheck, q6: the step's words that replace a race word of the same rider in place run
  // their shown hook, and are a step's words from then on.)
  it("a step's words that take a race word's line in place say they were shown, and go at the next step", () => {
    const s = sit(3);
    s.warm(2000);
    s.fx.side({ text: 'You held off Juno Vale', tone: 'big', key: 'Juno Vale', name: 'Juno Vale' });
    s.warm(200);
    let shown = 0;
    s.fx.side({ text: 'Juno Vale passed you', tone: 'normal', key: 'Juno Vale', name: 'Juno Vale', by: true, step: true, shown: () => shown++ });
    expect(shown).toBe(1);
    s.warm(50);
    expect(says(s, 'Juno Vale', 'passed you')).toBe(true);
    s.fx.placeStepped(null);
    s.warm(50);
    expect(says(s, 'Juno Vale')).toBe(false);
  });

  it('a wreck\'s pass rides the crash\'s own line: said under "Combo lost" before the results open, nothing new after it', () => {
    for (const results of [CRASH_RESULTS_REDUCED_MS, CRASH_RESULTS_MS, CRASH_PACK_MAX_MS]) {
      for (const after of [0, 300, 700]) {
        const s = sit(3);
        s.warm(3000);
        const c = s.t();
        s.router.handle([{ type: 'comboLost', tick: ++tick, points: 840, stake: 840, best: false, crack: false } as unknown as Beat]);
        let lostNew = -1;
        let passAt = -1;
        let both = false;
        let asked = false;
        while (s.t() < c + results) {
          if (!asked && s.t() - c >= after) {
            asked = true;
            s.fx.side(pass);
          }
          s.step();
          if (lostNew < 0 && s.said().includes('Combo lost')) lostNew = voice.lastNew;
          // (The name in its own span: FakeEl writes it after the words.)
          if (passAt < 0 && s.said().includes('Juno Vale')) passAt = s.t();
          if (s.said().includes('Juno Vale') && s.said().includes('Combo lost')) both = true;
        }
        expect(lostNew).toBeGreaterThan(c);
        expect(passAt).toBeGreaterThan(0);
        expect(passAt).toBeLessThanOrEqual(c + results);
        // (One line: the pass is its part, not new, under its words.)
        expect(voice.lastNew).toBe(lostNew);
        expect(both).toBe(true);
        voice.stop();
        expect(voice.drops).toEqual([]);
      }
    }
  });

  it("with no line of the crash's own, a pass the 1.5 s holds back is dropped as the results open, logged for the results' crash line", () => {
    for (const results of [CRASH_RESULTS_REDUCED_MS, CRASH_RESULTS_MS]) {
      const s = sit(3);
      s.warm(3000);
      // (A landing's line just said: the 1.5 s runs past the results.)
      s.fx.pop('Good landing', 50, 'normal');
      s.step();
      s.step(200);
      const c = s.t();
      const news = voice.lastNew;
      s.step(300);
      s.fx.side(pass);
      while (s.t() < c + results) s.step();
      expect(s.said()).not.toContain('Juno Vale');
      expect(voice.lastNew).toBe(news);
      // (The results stop the Voice, Hud.hide: what still waits is dropped, logged; the results name who passed you.)
      voice.stop();
      expect(voice.drops.map((d) => [d.words, d.why, d.dest])).toEqual([['Juno Vale passed you', 'end', DEST.results]]);
    }
  });

  // (n3, n18: "a paid combo always leaves a trace" failed on runs 1 to 10.)
  it('a paid combo leaves its figure on screen from run 3: under the chase, under a set piece\'s chip, 0.5 s before a gate row, and before it is taught', () => {
    const danger = hudAsks().danger;
    const piece: Ask = { id: 'card:m', place: 'top', rank: RANK.piece, words: 'Beat the cable car' };
    const row: Ask = { id: 'row', place: 'low', rank: RANK.row, words: 'row', hush: 'line' };
    // (The first two rides say no combo at all: voice.ts heldBack, tests/firstwords.test.ts.)
    for (const run of [3, 5]) {
      for (const when of ['chase', 'piece', 'row', 'untaught'] as const) {
        const s = sit(run, { taught: when !== 'untaught' });
        if (when === 'chase') s.states.push(danger);
        if (when === 'piece') s.states.push(piece);
        s.warm(3000);
        if (when === 'chase') expect(voice.stands('danger')).toBe(true);
        if (when === 'piece') expect(voice.stands('card:m')).toBe(true);
        const b = s.t();
        s.router.handle([bank(4284)]);
        let seen = -1;
        let held = 0;
        while (s.t() < b + 3000) {
          if (when === 'row' && s.t() - b >= 500 && !s.states.includes(row)) s.states.push(row);
          s.step();
          // (Round 12, q4: the line counts up to the figure from its start, and the rig runs no frames for it; the chip gives
          // way while its line stands, and takes the figure back if a higher thing cuts the line short.)
          const line = /Combo\s+\+/.test(s.said());
          const chip = s.chip() === 4284;
          if ((line || chip) && seen < 0) seen = s.t();
          if (line || chip) held += 16;
        }
        // (Up within the 1.5 s, and read: a paid line's life or more.)
        expect(seen, `run ${run}, ${when}`).toBeGreaterThan(0);
        expect(seen - b, `run ${run}, ${when}`).toBeLessThan(NEWS_MS + 200);
        expect(held, `run ${run}, ${when}`).toBeGreaterThanOrEqual(1000);
        voice.stop();
      }
    }
  });

  // (n4, n26: from run 11 the finish showed the score short of its bonus, and a combo's score stood about 0.5 s.)
  it('on run 11 the finish shows the score with its bonus, under the card, until the results', () => {
    const s = sit(SCORE_RUN + 1);
    s.warm(3000);
    const f = s.t();
    s.router.handle([{ type: 'finish', tick: ++tick, bonus: 1500, seconds: 72.4, rank: 2, of: 6 } as unknown as Beat]);
    // (The sim adds the bonus on the finish tick; the HUD updates after the beats.)
    s.m.score = 21_500;
    let up = -1;
    let cardAt = -1;
    let fin = false;
    while (s.t() < f + FINISH_RESULTS_MS) {
      s.step();
      if (cardAt < 0 && s.card()?.includes('gs-done')) cardAt = s.t();
      if (s.score() > 0 && up < 0) up = s.t();
      if (up > 0) expect(s.score()).toBe(21_500);
      if (s.said().includes('+1,500')) fin = true;
    }
    expect(cardAt).toBeGreaterThan(0);
    expect(up - cardAt).toBeLessThanOrEqual(200);
    expect(fin).toBe(true);
    expect(voice.drops).toEqual([]);
  });

  it('on run 11 a bank shows "Combo +N" with the score within 0.2 s, for 1.5 s and more', () => {
    const s = sit(SCORE_RUN + 1);
    s.warm(3000);
    const b = s.t();
    s.router.handle([bank(4284)]);
    s.m.score = 24_284;
    let line = -1;
    let up = -1;
    let gone = -1;
    while (s.t() < b + 3000) {
      s.step();
      if (line < 0 && s.said().includes('Combo')) line = s.t();
      if (up < 0 && s.score() > 0) up = s.t();
      if (up > 0 && gone < 0 && s.score() < 0) gone = s.t();
    }
    expect(line).toBeGreaterThan(0);
    expect(Math.abs(up - line)).toBeLessThanOrEqual(200);
    expect((gone < 0 ? s.t() : gone) - up).toBeGreaterThanOrEqual(1500);
    expect(voice.drops).toEqual([]);
  });

  // (The score's time ran from the bank: a paid line held 1.3 s by the one-new-thing rule left the score 0.7 s. It runs from
  // when the score comes up with its line.)
  it('on run 11 a paid line held back by a landing said just before still brings the score, for 1.5 s and more', () => {
    const s = sit(SCORE_RUN + 1);
    s.warm(3000);
    voice.event({ id: 'land', place: 'top', rank: RANK.landing, words: 'Landed', wait: 1000 }, { show: noop });
    s.warm(200);
    expect(voice.stands('land')).toBe(true);
    const b = s.t();
    s.router.handle([bank(900)]);
    let line = -1;
    let up = -1;
    let gone = -1;
    while (s.t() < b + 4500) {
      s.step();
      if (s.t() >= b + 800 && voice.stands('land')) voice.done('land');
      if (line < 0 && s.said().includes('Combo')) line = s.t();
      if (up < 0 && s.score() > 0) up = s.t();
      if (up > 0 && gone < 0 && s.score() < 0) gone = s.t();
    }
    expect(line - b).toBeGreaterThan(1000);
    expect(Math.abs(up - line)).toBeLessThanOrEqual(200);
    expect((gone < 0 ? s.t() : gone) - up).toBeGreaterThanOrEqual(1500);
  });

  // (Seen in the recheck's sitting, touch run 11 on Gullhaven: set pieces' cards held the top past the paid line's 2.5 s
  // four times of five, and the bank showed no score. It rides the paid chip then.)
  it("on run 11 a paid line dropped under a set piece's card leaves the chip and the score with it", () => {
    const s = sit(SCORE_RUN + 1);
    s.states.push({ id: 'card:piece', place: 'top', rank: RANK.piece, words: 'The Sea Stacks' });
    s.warm(3000);
    const b = s.t();
    s.router.handle([bank(900)]);
    let chip = -1;
    let up = -1;
    let gone = -1;
    while (s.t() < b + 4500) {
      s.step();
      if (chip < 0 && s.chip() === 900) chip = s.t();
      if (up < 0 && s.score() > 0) up = s.t();
      if (up > 0 && gone < 0 && s.score() < 0) gone = s.t();
    }
    expect(s.said()).not.toContain('Combo');
    expect(voice.drops.some((d) => d.words === 'Combo')).toBe(true);
    expect(chip).toBeGreaterThan(0);
    expect(Math.abs(up - chip)).toBeLessThanOrEqual(200);
    expect((gone < 0 ? s.t() : gone) - up).toBeGreaterThanOrEqual(1500);
  });

  // (Seen in the recheck's second look, touch run 11 at 5.9 s: the combo untaught, the bank asks the score alone; lessons
  // new every 1.5 s refused it, and the chip came 3.5 s later without it.)
  it('on run 11 a bank before the combo is taught: the score rides the chip when it comes', () => {
    const s = sit(SCORE_RUN + 1, { taught: false });
    s.warm(3000);
    const b = s.t();
    s.router.handle([bank(900)]);
    let chip = -1;
    let up = -1;
    let n = 0;
    while (s.t() < b + 6000) {
      s.step();
      // (A lesson new every 1.4 s, as on Gullhaven's first slope.)
      if (s.t() >= b + 100 + n * 1400 && n < 2) {
        s.states.length = 0;
        s.states.push({ id: `lesson:l${n}`, place: 'top', rank: RANK.lesson, words: `Lesson ${n}` });
        n++;
      }
      if (s.t() >= b + 3000) s.states.length = 0;
      if (chip < 0 && s.chip() === 900) chip = s.t();
      if (up < 0 && s.score() > 0) up = s.t();
    }
    expect(chip).toBeGreaterThan(0);
    expect(up).toBeGreaterThan(0);
    expect(up - chip).toBeLessThanOrEqual(200);
  });

  // (Seen in the recheck's second look, keys run 11 at 44.3 s: a rider's tag new 0.3 s before the bank, then a lamplit
  // line's card in the next settle: the chip waited out both, past its 2.5 s, and the bank left nothing on screen.)
  it('on run 11 a bank between a new tag and a new card still leaves its figure and the score', () => {
    const s = sit(SCORE_RUN + 1);
    s.warm(3000);
    const t0 = s.t();
    s.states.push({ id: 'tag:cleo', place: 'side', rank: RANK.name, kind: 'name', words: 'Cleo_on_Fire' });
    s.warm(300);
    const b = s.t();
    s.router.handle([bank(900)]);
    let chip = -1;
    let up = -1;
    let card = false;
    while (s.t() < b + 7000) {
      s.step();
      if (!card && s.t() >= b + 1150) {
        card = true;
        s.states.push({ id: 'card:lamp', place: 'top', rank: RANK.piece, words: 'Lamplit line' });
      }
      if (chip < 0 && s.chip() === 900) chip = s.t();
      if (up < 0 && s.score() > 0) up = s.t();
    }
    expect(t0).toBeLessThan(b);
    expect(chip).toBeGreaterThan(0);
    expect(up).toBeGreaterThan(0);
    expect(Math.abs(up - chip)).toBeLessThanOrEqual(200);
  });

  // (Seen in the recheck's sitting, touch run 11: a new best score at the finish showed the score with nothing to ride, so
  // it was counted beside the card and "Finish +N", and waited 1.7 s for "Finish +N" to go.)
  it('on run 11 a new best score at the finish keeps the score riding the card: up with it', () => {
    const s = sit(SCORE_RUN + 1);
    s.warm(3000);
    const f = s.t();
    s.router.handle([{ type: 'finish', tick: ++tick, bonus: 1500, seconds: 72.4, rank: 2, of: 6 } as unknown as Beat, { type: 'newBest', tick: tick, score: 21_500 } as unknown as Beat]);
    s.m.score = 21_500;
    let up = -1;
    let cardAt = -1;
    while (s.t() < f + FINISH_RESULTS_MS) {
      s.step();
      if (cardAt < 0 && s.card()?.includes('gs-done')) cardAt = s.t();
      if (s.score() > 0 && up < 0) up = s.t();
    }
    expect(cardAt).toBeGreaterThan(0);
    expect(up - cardAt).toBeLessThanOrEqual(200);
  });

  // (Seen in the recheck's sitting, run 11 on Gullhaven: a lamplit line's card took the paid line's place after its 0.6 s,
  // and the score riding it went with it at 0.8 s. Once up it is one of the HUD's four, under the time: it stays.)
  it('on run 11 the score stays its time once up, when a higher card takes its paid line after 0.6 s', () => {
    const s = sit(SCORE_RUN + 1);
    s.warm(3000);
    const b = s.t();
    s.router.handle([bank(240)]);
    let line = -1;
    let up = -1;
    let gone = -1;
    let taken = -1;
    while (s.t() < b + 3000) {
      s.step();
      if (line < 0 && s.said().includes('Combo')) line = s.t();
      if (up < 0 && s.score() > 0) up = s.t();
      if (up > 0 && gone < 0 && s.score() < 0) gone = s.t();
      // (A higher card takes the top 0.7 s after the line: the hazard's warning, right of way, so at once; in the sitting a
      // set piece's card at 0.8 s.)
      if (line > 0 && s.t() >= line + 700 && s.states.length === 0) s.states.push({ id: 'card:warn', place: 'top', rank: RANK.danger, right: true, words: 'Rockfall ahead' });
      if (taken < 0 && s.states.length > 0 && voice.stands('card:warn')) taken = s.t();
    }
    expect(line).toBeGreaterThan(0);
    expect(taken).toBeGreaterThan(0);
    expect(taken - line).toBeLessThan(1000);
    expect(voice.stands('card:warn')).toBe(true);
    expect(Math.abs(up - line)).toBeLessThanOrEqual(200);
    expect((gone < 0 ? s.t() : gone) - up).toBeGreaterThanOrEqual(1500);
  });

  // (Seen in the recheck's sitting, run 11 of a save that had not met the combo's card: the bank's card stood with the
  // chip beside it, and the score, a counted side thing under both, never came up. Round 12, q4: the card says the figure,
  // "Combo +4,236", so the chip gives way to it while it stands: one bank, one figure.)
  it("on run 11 a bank that brings the combo's first-time card shows the score under the card, and its figure once", () => {
    const s = sit(SCORE_RUN + 1);
    s.warm(3000);
    const b = s.t();
    expect(s.notices.first('combo', 4236)).toBe(true);
    s.router.handle([bank(4236)]);
    s.m.score = 24_236;
    let card = -1;
    let up = -1;
    let chip = -1;
    let gone = -1;
    while (s.t() < b + 3000) {
      s.step();
      if (card < 0 && voice.stands(COMBO_CARD)) card = s.t();
      if (up < 0 && s.score() > 0) up = s.t();
      if (chip < 0 && s.chip() === 4236 && voice.stands(COMBO_CARD)) chip = s.t();
      if (up > 0 && gone < 0 && s.score() < 0) gone = s.t();
    }
    expect(card).toBeGreaterThan(0);
    expect(Math.abs(up - card)).toBeLessThanOrEqual(200);
    expect(chip).toBe(-1);
    expect(s.score()).toBe(-1);
    expect((gone < 0 ? s.t() : gone) - up).toBeGreaterThanOrEqual(1500);
    expect(voice.drops).toEqual([]);
  });

  // (n17, n19: "Finish +N" fell back to a landing's tag, and was dropped, when the finish card could not take the slot.)
  it('"Finish +N" has its own tag and rides the finish card, even with a set piece\'s card up at the line', () => {
    const s = sit(SCORE_RUN + 1);
    s.warm(3000);
    s.notices.legend('The Long Night', 'Ride it out');
    s.warm(400);
    expect(s.card()).not.toBeNull();
    s.router.handle([{ type: 'finish', tick: ++tick, bonus: 1500, seconds: 72.4, rank: 2, of: 6 } as unknown as Beat]);
    let fin = false;
    for (let i = 0; i < 90; i++) {
      s.step();
      if (s.said().includes('+1,500')) fin = true;
    }
    expect(s.card()).toContain('gs-done');
    expect(fin).toBe(true);
    expect(voice.drops.map((d) => d.words)).not.toContain('Finish');
  });

  // (n5, n20: the card queue did not keep the Voice's rules.)
  it('a first-time card preempted while it asks keeps its time, and under the chase waits it out in the queue', () => {
    const s = sit(3);
    s.states.push(hudAsks().danger);
    s.warm(3000);
    expect(voice.stands('danger')).toBe(true);
    expect(s.notices.first('lantern')).toBe(true);
    s.step();
    // (A race card comes over it while it asks: it goes back to the queue with its own 2 s, not to the bin.)
    s.notices.race('Catch Juno Vale', 'pool');
    // (A 12 s chase: past every wait the queue has.)
    for (let i = 0; i < 12 * 60; i++) s.step();
    expect(voice.drops.map((d) => d.id)).not.toContain('f:lantern');
    s.states.length = 0;
    let shown = -1;
    let gone = -1;
    for (let i = 0; i < 12 * 60 && gone < 0; i++) {
      s.step();
      const up = s.card()?.includes('gs-first') === true;
      if (up && shown < 0) shown = s.t();
      if (!up && shown > 0) gone = s.t();
    }
    expect(shown).toBeGreaterThan(0);
    // (Its own 2 s, not 0.9 s.)
    expect(gone - shown).toBeGreaterThanOrEqual(1900);
  });

  it('right of way is never cut from a full queue', () => {
    const s = sit(3);
    s.warm(3000);
    const q = (): string[] => (s.notices as unknown as { queue: Array<{ key: string }> }).queue.map((x) => x.key);
    // (Your first save's card up; a warning takes the slot and it goes back to wait; three race cards queue in front.)
    expect(s.notices.first('ward')).toBe(true);
    s.step();
    s.notices.warn('Avalanche!', ChaosEvent.Avalanche);
    s.step();
    expect(q()).toContain('f:ward');
    s.notices.race('Catch Juno Vale', 'pool');
    s.notices.race('Catch Old Wren', 'pool');
    s.notices.race('Catch Tess', 'pool');
    expect(q()).toHaveLength(3);
    expect(q()).toContain('f:ward');
    expect(voice.drops.map((d) => d.id)).toEqual(['r:Catch Tess']);
  });

  it('a stage card asking as the gate window opens goes back to wait for the gate, not out', () => {
    const s = sit(3);
    s.states.push(hudAsks().danger);
    s.warm(3000);
    s.notices.archAhead(400, 20);
    s.notices.stageLine('Stage 2', '0:41.2', null, null, '2');
    s.step();
    const n = s.notices as unknown as { queue: Array<{ key: string }>; cur: { key: string; asking?: boolean } | null };
    expect(n.cur?.asking).toBe(true);
    s.notices.archAhead(50, 20);
    expect(n.queue.map((x) => x.key)).toContain('s:Stage 2');
  });

  // Round 12 (q2): a clear named by what it jumped, at its landing: on the chip's line when a chip stands (decision 7 at the
  // critics' recheck), else the landing's line over its word; a kind marked once shown (v3); against a race word (v6).
  const jump = (kinds: string[]): Beat => ({ type: 'callout', tick: ++tick, source: 'cleared', over: kinds, say: { label: 'Jumped a log', points: 150, tone: 'normal' } }) as unknown as Beat;
  it('q2: with no chip, "Jumped a log" takes the top over the same landing\'s word, which goes to the combo', () => {
    for (const first of [true, false]) {
      const s = sit(3);
      s.warm(3000);
      const clean = { type: 'callout', tick: ++tick, source: 'clean', say: { label: 'Clean landing', points: 80, tone: 'normal' } } as unknown as Beat;
      const j = jump(['log']);
      s.router.handle(first ? [clean, j] : [j, clean]);
      let seen = false;
      let cleanSeen = false;
      for (let i = 0; i < 120; i++) {
        s.step();
        if (s.said().includes('Jumped a log')) seen = true;
        if (s.said().includes('Clean landing')) cleanSeen = true;
      }
      expect(seen).toBe(true);
      expect(cleanSeen).toBe(false);
      expect(s.chipSaid()).toBe('');
      voice.stop();
      expect(voice.drops.map((d) => [d.words, d.dest])).toEqual([['Clean landing', DEST.combo]]);
    }
    // (Its rank against the rest: over a landing, under the score, a race word and a paid line.)
    expect(RANK.jump).toBeGreaterThan(RANK.landing);
    expect(RANK.jump).toBeLessThan(RANK.score);
  });

  it('q2: with the live chip standing, the name rides the chip\'s line, no line of its own and nothing new; its points the chip\'s', () => {
    const s = sit(3);
    s.warm(3000);
    (s.hud as unknown as { comboShown: boolean }).comboShown = true;
    s.router.handle([jump(['log'])]);
    s.warm(500);
    expect(s.chipSaid()).toBe('Jumped a log');
    expect(s.chipLine()).toBe(true);
    expect(s.said()).not.toContain('Jumped');
    voice.stop();
    expect(voice.drops.filter((d) => /Jumped/.test(d.words))).toEqual([]);
  });

  it('q2: a paid figure standing as a later landing comes holds what was banked before it: the name is never under it, but its own line with its points (the critics\' second recheck k1)', () => {
    /** Until the chip holds `pts`, then `ms` on; the time it came up. */
    const upAt = (q: ReturnType<typeof sit>, pts: number, ms: number): number => {
      let up = -1;
      while (up < 0 && q.t() < 20_000) {
        q.step();
        if (q.chip() === pts) up = q.t();
      }
      q.warm(ms);
      return up;
    };
    // (The figure alone, its line gone or never up, as a later landing comes: the landing's own line, with its points.)
    const p = sit(3);
    p.warm(3000);
    p.hud.paid(4200);
    expect(upAt(p, 4200, 1000)).toBeGreaterThan(0);
    expect(p.chip()).toBe(4200);
    expect((p.hud as unknown as { chipNear: boolean }).chipNear).toBe(false);
    p.router.handle([jump(['rock'])]);
    let seen = '';
    let onChip = false;
    for (let i = 0; i < 90; i++) {
      p.step();
      if (seen === '' && p.said().includes('Jumped a rock')) seen = p.said();
      if (p.chipLine()) onChip = true;
    }
    expect(seen).toContain('150');
    expect(onChip).toBe(false);
    expect(p.chipSaid()).toBe('');
    // (Keys run 1 at 36.9 s of the recheck's sitting: "+12,448" over "Jumped a pine", the figure and its paid line up
    // 0.2 s before the jump. Now the name is its own line: it waits its 0.6 s under the paid line and drops for room,
    // unmarked, so the next clear of its kind names it; nothing under the figure.)
    // (Round 12, q4: with its line up the chip has given way to it, one bank, one figure: the jump comes 0.2 s into the line.)
    const q = sit(3);
    q.warm(3000);
    q.router.handle([bank(4200)]);
    let lineAt = -1;
    while (lineAt < 0 && q.t() < 20_000) {
      q.step();
      if (/Combo\s+\+/.test(q.said())) lineAt = q.t();
    }
    expect(lineAt).toBeGreaterThan(0);
    q.warm(200);
    expect(q.chip()).toBe(-1);
    q.router.handle([jump(['pine'])]);
    let qChip = false;
    for (let i = 0; i < 90; i++) {
      q.step();
      if (q.chipLine()) qChip = true;
    }
    expect(qChip).toBe(false);
    expect(q.chipSaid()).toBe('');
    voice.stop();
    expect(voice.drops.map((d) => [d.words, d.dest])).toContainEqual(['Jumped a pine', DEST.combo]);
  });

  // (Round 12, q4, m1b's third finding: "×7 6,552 points" went out of sight under a gate's row and the cards after it, and
  // its "Combo +8,568" waited 2.5 s under a set piece's card and was dropped: the run's biggest combo came back only as a
  // bare figure. A pay with its chip out of sight keeps its line waiting as long as the chip waits.)
  it('q4: a combo paid with its chip out of sight keeps its line waiting PAID_WAIT_MS, said as the top frees, the chip giving way', () => {
    const piece: Ask = { id: 'card:m', place: 'top', rank: RANK.piece, words: 'Train ridden' };
    for (const unseen of [false, true]) {
      const s = sit(3);
      (s.hud as unknown as { chipUnseen: boolean }).chipUnseen = unseen;
      s.warm(3000);
      s.states.push(piece);
      s.warm(400);
      expect(voice.stands('card:m')).toBe(true);
      const b = s.t();
      s.router.handle([bank(8568)]);
      let line = -1;
      let chip = -1;
      let both = false;
      while (s.t() < b + 6000) {
        if (s.t() - b >= 3500 && s.states.includes(piece)) s.states.splice(s.states.indexOf(piece), 1);
        s.step();
        const l = /Combo\s+\+/.test(s.said());
        if (l && line < 0) line = s.t();
        if (s.chip() === 8568 && chip < 0) chip = s.t();
        if (l && s.chip() > 0) both = true;
      }
      // (The chip holds the figure while its line waits, as before: F5's 5 and 6.)
      expect(chip - b, `unseen ${unseen}`).toBeLessThan(NEWS_MS + 200);
      expect(both, `unseen ${unseen}`).toBe(false);
      if (unseen) {
        expect(line - b).toBeGreaterThanOrEqual(3500);
        expect(line - b).toBeLessThan(PAID_WAIT_MS);
      } else expect(line).toBe(-1);
      voice.stop();
    }
  });

  // (The critic of q4, minor 1: retired as soon as the next combo's chip came up, a line inside its ordinary 2.5 s wait was
  // lost too; on a desk the row hushes lines only, and the chip stands beside it.)
  it('q4: a new combo coming up retires the last pay\'s line waiting past its ordinary wait, and a paid line cut short gives the chip its figure back', () => {
    const piece: Ask = { id: 'card:m', place: 'top', rank: RANK.piece, words: 'Train ridden' };
    const s = sit(3);
    (s.hud as unknown as { chipUnseen: boolean }).chipUnseen = true;
    s.warm(3000);
    s.states.push(piece);
    s.warm(400);
    s.router.handle([bank(8568)]);
    s.warm(1000);
    expect(voice.drops.some((d) => d.words.startsWith('Combo'))).toBe(false);
    // (Inside NEWS_MS and a second it waits on.)
    (s.hud as unknown as { onComboIn: () => void }).onComboIn();
    expect(voice.drops.some((d) => d.words.startsWith('Combo'))).toBe(false);
    s.warm(NEWS_MS + 100);
    (s.hud as unknown as { onComboIn: () => void }).onComboIn();
    expect(voice.drops.some((d) => d.words.startsWith('Combo') && d.why === 'cut')).toBe(true);
    voice.stop();
    // A paid line up, then a danger card (right of way, so no 1.5 s to wait) takes it 0.7 s in, before it has stood NEWS_MS:
    // the chip holds the figure on. (A new thing waits out the line's 1.5 s and finds it said, and a fall's line or a loss
    // line is the crash's, the critic's M5: those give nothing back, below.)
    const r = sit(3);
    r.warm(3000);
    r.router.handle([bank(4284)]);
    let lineAt = -1;
    while (lineAt < 0 && r.t() < 20_000) {
      r.step();
      if (/Combo\s+\+/.test(r.said())) lineAt = r.t();
    }
    expect(lineAt).toBeGreaterThan(0);
    expect(r.chip()).toBe(-1);
    while (r.t() < lineAt + 700) r.step();
    voice.event({ id: 'card:danger', place: 'top', rank: RANK.danger, right: true, words: 'Avalanche close', wait: 1000, dest: DEST.details }, { show: () => undefined });
    let back = -1;
    while (back < 0 && r.t() < lineAt + 4000) {
      r.step();
      if (r.chip() === 4284) back = r.t();
      if (back > 0) expect(/Combo\s+\+/.test(r.said())).toBe(false);
    }
    expect(back).toBeGreaterThan(0);
    expect(back - lineAt).toBeLessThan(NEWS_MS);
    voice.stop();
  });

  // (The critic of q4, M5: a paid line cut by a fall, a save or a loss line, or one that had stood its 1.5 s and said its
  // figure, gives nothing back: "+8,568" came up beside the wipeout or "Combo lost 2,300".)
  it('q4: a paid line cut by a fall, or after it has stood NEWS_MS, gives the chip nothing back', () => {
    const up = (s: ReturnType<typeof sit>): number => {
      let at = -1;
      while (at < 0 && s.t() < 30_000) {
        s.step();
        if (/Combo\s+\+/.test(s.said())) at = s.t();
      }
      return at;
    };
    // (A fall's line takes the top 0.7 s into the paid line.)
    const f = sit(3);
    f.warm(3000);
    f.router.handle([bank(8568)]);
    const at = up(f);
    expect(at).toBeGreaterThan(0);
    f.warm(700);
    voice.event({ id: 'fall', place: 'top', rank: RANK.fall, right: true, words: 'Wipeout', wait: 600, dest: DEST.results }, { show: () => undefined });
    for (let i = 0; i < 300; i++) {
      f.step();
      expect(f.chip()).toBe(-1);
    }
    voice.stop();
    // (A gate's row takes the top once the paid line has stood 1.55 s, inside its 1.75 s life: it had said its figure.)
    const r = sit(3);
    r.warm(3000);
    r.router.handle([bank(4284)]);
    const lineAt = up(r);
    r.warm(1550);
    r.states.push({ id: 'row', place: 'low', rank: RANK.row, words: 'row', hush: 'line' });
    for (let i = 0; i < 300; i++) {
      r.step();
      expect(r.chip()).toBe(-1);
    }
    expect(lineAt).toBeGreaterThan(0);
    voice.stop();
  });

  // (The critic of q4, M6: run 2, the card "Combo +1,240" up, a small combo banks +300 under it: before q4 the chip said
  // "+300" beside the card; given way to the card, it never showed.)
  it("q4: a second pay under the combo's first-time card keeps its chip beside the card, the card saying the first", () => {
    const s = sit(3);
    s.warm(3000);
    expect(s.notices.first('combo', 1240)).toBe(true);
    s.router.handle([bank(1240)]);
    let card = -1;
    while (card < 0 && s.t() < 20_000) {
      s.step();
      if (voice.stands(COMBO_CARD)) card = s.t();
      // (The card says the first pay: its chip gives way to it.)
      if (voice.stands(COMBO_CARD)) expect(s.chip()).toBe(-1);
    }
    expect(card).toBeGreaterThan(0);
    s.warm(300);
    expect(voice.stands(COMBO_CARD)).toBe(true);
    s.router.handle([bank(300)]);
    let second = false;
    for (let i = 0; i < 120 && !second; i++) {
      s.step();
      if (voice.stands(COMBO_CARD) && s.chip() === 300) second = true;
    }
    expect(second).toBe(true);
  });

  it('q2: a name is said once a run by its words: a charred pine after a pine is "Jumped over it" (the critics\' second recheck k5)', () => {
    const s = sit(3);
    s.warm(3000);
    s.router.handle([jump(['pine'])]);
    let pine = false;
    for (let i = 0; i < 60; i++) {
      s.step();
      if (s.said().includes('Jumped a pine')) pine = true;
    }
    expect(pine).toBe(true);
    s.warm(3000);
    s.router.handle([jump(['charpine'])]);
    let again = false;
    let over = false;
    for (let i = 0; i < 60; i++) {
      s.step();
      if (s.said().includes('Jumped a pine')) again = true;
      if (s.said().includes('Jumped over it')) over = true;
    }
    expect(again).toBe(false);
    expect(over).toBe(true);
  });

  it('q2: a kind is said once a run, marked once shown: under a race word the line waits its 0.6 s, drops, and the next clear names it', () => {
    const s = sit(3);
    s.warm(3000);
    // (A race word standing in the top, rank 65.)
    const race: Ask = { id: 'raceword', place: 'top', rank: RANK.raceWord, sys: 'race', words: 'You passed Juno Vale' };
    s.states.push(race);
    s.warm(200);
    s.router.handle([jump(['log'])]);
    let seen = false;
    for (let i = 0; i < 90; i++) {
      s.step();
      if (s.said().includes('Jumped a log')) seen = true;
    }
    expect(seen).toBe(false);
    expect(voice.drops.map((d) => [d.words, d.dest])).toContainEqual(['Jumped a log', DEST.combo]);
    // (The race word gone, the next clear of a log names it, now shown; the one after says "Jumped over it".)
    s.states.length = 0;
    s.warm(2000);
    s.router.handle([jump(['log'])]);
    seen = false;
    for (let i = 0; i < 90; i++) {
      s.step();
      if (s.said().includes('Jumped a log')) seen = true;
    }
    expect(seen).toBe(true);
    s.warm(2000);
    s.router.handle([jump(['log'])]);
    let generic = false;
    for (let i = 0; i < 90; i++) {
      s.step();
      if (s.said().includes('Jumped over it')) generic = true;
      expect(s.said()).not.toContain('Jumped a log');
    }
    expect(generic).toBe(true);
  });

  // Round 12 (q2, R3): a close finish's words on the finish card, after the beat's hold, never over it.
  it('q2: a close finish says who crossed first on the finish card once the hold is over, by the clocks\' tenths; reduced motion keeps the words', () => {
    const cardText = (s: ReturnType<typeof sit>): string => {
      const c = s.notices.current as unknown as FakeEl | null;
      return c ? text(c) : '';
    };
    // (gap: theirs less yours; the words' parts, as the card's spans hold them.)
    const cases: Array<[number, 'pool' | 'you', string[]]> = [
      // (The critics' recheck s4: four words, the name's counted: where the rider stood as you crossed, the pill's words.)
      [0.23, 'pool', ['Juno Vale', '0.2\u00a0s', 'behind']],
      // (Their 72.09 reads 1:12.0 on the clock against your 1:12.4: 0.4 s, as the results count it.)
      [-0.31, 'pool', ['Juno Vale', '0.4\u00a0s', 'ahead']],
      [0.04, 'pool', ['Juno Vale', 'just behind']],
      [-0.2, 'you', ['Your best', '0.2\u00a0s', 'ahead']],
      [0.2, 'you', ['Your best', '0.2\u00a0s', 'behind']],
    ];
    for (const [gap, kind, parts] of cases) {
      const s = sit(3);
      s.warm(3000);
      const f = s.t();
      s.router.handle([{ type: 'finish', tick: ++tick, bonus: 0, seconds: 72.4, rank: 2, of: 6, close: { id: 1, name: kind === 'you' ? 'Your best' : 'Juno Vale', kind, gap } } as unknown as Beat]);
      let early = false;
      while (s.t() < f + CLOSE_WORDS_MS - 100) {
        s.step();
        if (/ahead|behind/.test(cardText(s))) early = true;
      }
      expect(early, parts.join(' ')).toBe(false);
      s.warm(300);
      for (const w of parts) expect(cardText(s), parts.join(' ')).toContain(w);
    }
    // (In the pill's order, four words by ART.md 10's count with a two-word name: the critics' recheck s4.)
    for (const k of ['card.finish.won', 'card.finish.lost', 'card.finish.wonHair', 'card.finish.lostHair'] as const) {
      const line = tr(k, { name: 'Juno Vale', gap: '0.2 s' });
      expect(line.startsWith('Juno Vale '), line).toBe(true);
      expect(line.replace('0.2 s', '0.2').split(' ').length, line).toBe(4);
    }
    // (Their time under reduced motion; a dead heat says none.)
    expect(closeOf({ seconds: 72.4, close: { name: 'Juno Vale', kind: 'pool', gap: 0.23 } }, 1000, false)).toEqual({ won: true, name: 'Juno Vale', kind: 'pool', gap: '0.2\u00a0s', at: 1000 + CLOSE_WORDS_MS });
    expect(closeOf({ seconds: 72.4, close: { name: 'Juno Vale', kind: 'pool', gap: -0.31 } }, 1000, true)).toEqual({ won: false, name: 'Juno Vale', kind: 'pool', gap: '0.4\u00a0s', at: 1000 + CLOSE_WORDS_REDUCED_MS });
    expect(closeOf({ seconds: 72.4, close: { name: 'Juno Vale', kind: 'pool', gap: 0 } }, 1000, false)).toBeUndefined();
    expect(closeOf({ seconds: 72.4 }, 1000, false)).toBeUndefined();
    expect(CLOSE_WORDS_MS).toBeLessThan(finishWaitMs(true) - 1500);
    expect(CLOSE_WORDS_REDUCED_MS).toBeLessThan(finishWaitMs(false) - 1500);
  });

  // Round 12 (q2, the critics' recheck v7): the goal's card through the real router, Notices and Voice.
  const goalBeat = (): Beat => ({ type: 'goal', tick: ++tick, goal: { kind: 'unlock', key: 'k', name: 'Pinecrest', text: 'Frostfang' }, kind: 'pool' }) as unknown as Beat;
  const cardText = (s: ReturnType<typeof sit>): string => {
    const c = s.notices.current as unknown as FakeEl | null;
    return c ? text(c) : '';
  };
  it("q2: the goal's card asks rank 70 for 3 s, to the results: under a standing set piece's card it waits its 3 s and is dropped there", () => {
    // (A set piece's card stands, rank 80: the goal's card waits, and at 3 s is dropped to the results, never seen.)
    const s2 = sit(3);
    s2.warm(3000);
    s2.states.push({ id: 'piece', place: 'top', rank: RANK.piece, words: 'Tumbler’s Gate' });
    s2.warm(100);
    const at = s2.t();
    s2.router.handle([goalBeat()]);
    s2.step();
    // (It holds the slot while it asks: Notices.cur, with no element.)
    const cur = (s2.notices as unknown as { cur: { spec: Parameters<typeof cardAsk>[0]['spec']; pri: number; key: string; at: number; asking?: boolean } | null }).cur;
    const item = cur && cur.asking === true && /Reach the finish/.test(cur.key + JSON.stringify(cur.spec)) ? cur : undefined;
    expect(item).toBeTruthy();
    const ask = cardAsk(item as NonNullable<typeof item>, (item as NonNullable<typeof item>).at);
    expect([ask.rank, ask.wait, ask.dest]).toEqual([RANK.raceCard, 3000, DEST.results]);
    let seen = false;
    let droppedAt = -1;
    while (s2.t() < at + 3600) {
      s2.step();
      if (/Reach the finish/.test(cardText(s2))) seen = true;
      if (droppedAt < 0 && voice.drops.some((d) => /Reach the finish/.test(d.words))) droppedAt = s2.t() - at;
    }
    expect(seen).toBe(false);
    expect(droppedAt).toBeGreaterThanOrEqual(2950);
    expect(droppedAt).toBeLessThan(3200);
    expect(voice.drops.find((d) => /Reach the finish/.test(d.words))?.dest).toBe(DEST.results);
  });

  // Round 12 (q2, the critics' recheck v5): a start call naming another rider, then the goal's card, after the reveal and
  // its tail: both are said, each in its own 1.5 s, the card inside its 3 s.
  it("q2: a start call, then the goal's card, after the reveal's tail: each said, 1.5 s apart, the card inside its 3 s", () => {
    for (const tail of [REVEAL_TIMING.T_GOAL, REVEAL_TIMING.T_RULE, 300]) {
      const s = sit(3);
      s.warm(3000);
      const t0 = s.t();
      voice.force({ id: 'reveal', place: 'top', rank: RANK.reveal, words: 'reveal', fixed: true, tail });
      s.warm(REVEAL_TIMING.T_LEAVE + REVEAL_TIMING.LEAVE_MS);
      voice.done('reveal');
      // (The call at the reveal's leave and 0.3 s, app.ts liftStart; the goal's card once the call is said, the director.)
      s.warm(2240 - (s.t() - t0));
      s.router.handle([{ type: 'raceCall', tick: ++tick, ghost: { id: 7, name: 'Old Wren', kind: 'pool' }, word: 'racing', sr: '' } as unknown as Beat]);
      s.step();
      s.router.handle([goalBeat()]);
      let callAt = -1;
      let goalAt = -1;
      while (s.t() < t0 + 9000) {
        s.step();
        const w = cardText(s);
        if (callAt < 0 && /Catch Old Wren/.test(w)) callAt = s.t() - t0;
        if (goalAt < 0 && /Reach the finish/.test(w)) goalAt = s.t() - t0;
      }
      expect(callAt, String(tail)).toBeGreaterThan(0);
      expect(goalAt, String(tail)).toBeGreaterThan(0);
      // (The call waits out the reveal's tail: the 1.5 s from the last line, its settle, then the card's own 1.5 s.)
      expect(callAt, String(tail)).toBeGreaterThanOrEqual(tail + 1500);
      expect(goalAt - callAt, String(tail)).toBeGreaterThanOrEqual(1500);
      expect(goalAt - 2260, String(tail)).toBeLessThan(3000);
      expect(voice.drops.filter((d) => /Old Wren|ghosts/.test(d.words)), String(tail)).toEqual([]);
    }
  });

  // (Round 12, q2: the score's lift is at the line, not in the last 300 m: under the finish card, its part, the bonus in;
  // "on run 11 the finish shows the score with its bonus", above. The critics' recheck v1.)

  it('a first-time card cleared before it was ever on stage is un-marked, so the save meets it again', () => {
    const s = sit(3);
    const h: Record<string, number> = {};
    const teach = new Teacher();
    s.notices.onUnshown = (what) => teach.unmet(what, h);
    s.states.push(hudAsks().danger);
    s.warm(3000);
    // (Teacher.first marks it met as the card is taken.)
    expect(s.notices.first('lantern')).toBe(true);
    h[cardKey('lantern')] = 1;
    s.step();
    s.notices.yieldToCrash();
    expect(h[cardKey('lantern')]).toBeUndefined();
    // (And one that was on stage stays met.)
    const u = sit(3);
    const h2: Record<string, number> = { [cardKey('lantern')]: 1 };
    u.notices.onUnshown = (what) => teach.unmet(what, h2);
    u.warm(3000);
    expect(u.notices.first('lantern')).toBe(true);
    u.warm(200);
    expect(u.card()).toContain('gs-first');
    u.notices.yieldToCrash();
    expect(h2[cardKey('lantern')]).toBe(1);
  });

  // (Round 12, q5, qa's sweep: what a screen reader hears of cards put by unseen, read from the polite line.)
  const srOf = (n: Notices): string => ((n as unknown as { srEl: FakeEl }).srEl.textContent ?? '').trim();
  /** A set piece's card standing on the top the whole time (a state, as the avalanche's corner is asked). */
  const piece = (): Ask => ({ id: 'q5-piece', place: 'top', rank: RANK.piece, words: 'The avalanche' });

  it("a first-time card the Voice drops before it is on stage is not heard: it is asked again and heard as it goes up (q5)", () => {
    const s = sit(3);
    const unmet: string[] = [];
    s.notices.onUnshown = (what) => unmet.push(what);
    // (A set piece's card standing the whole time: the lantern's card waits under it until the Voice drops it.)
    s.states.push(piece());
    s.warm(3000);
    expect(s.notices.first('lantern')).toBe(true);
    for (let i = 0; i < 1200 && unmet.length === 0; i++) s.step();
    expect(unmet).toEqual(['lantern']);
    expect(voice.drops.some((d) => d.id.includes('first') || /lantern/i.test(d.words))).toBe(true);
    expect(srOf(s.notices)).toBe('');
  });

  it("a card once on stage, cut short and queued again, is not heard when it is let go: it was heard as it went up (q5, the critic's m5)", () => {
    const s = sit(3);
    s.warm(3000);
    s.notices.toast('Mission complete', 'mission', 'Pass 3 ghosts');
    for (let i = 0; i < 60; i++) s.step();
    type B = { seen?: boolean; spec: unknown };
    const n = s.notices as unknown as { cur: B | null; lose(q: B, now: number): void };
    const b = n.cur;
    expect(b?.seen).toBe(true);
    // (Let go stale from the queue, lose.)
    n.lose(b!, performance.now());
    expect(srOf(s.notices)).toBe('');
    // (One never on stage, let go, is heard, as before.)
    n.lose({ ...b!, seen: false }, performance.now());
    expect(srOf(s.notices)).toContain('Mission complete');
    voice.stop();
  });

  it("the Voice's drop of a card once on stage, cut short and asking again, is not heard either (q5, the critic's m5)", () => {
    const s = sit(3);
    s.warm(3000);
    type Hooks = { show?: () => void; cut?: () => void; drop?: () => void };
    const hooks: Hooks[] = [];
    const real = voice.event.bind(voice);
    const spy = vi.spyOn(voice, 'event').mockImplementation((ask: Ask, h?: Hooks) => {
      if (/Mission complete/.test(ask.words ?? '')) hooks.push(h ?? {});
      return real(ask, h as never);
    });
    s.notices.toast('Mission complete', 'mission', 'Pass 3 ghosts');
    for (let i = 0; i < 60; i++) s.step();
    const n = s.notices as unknown as { cur: { seen?: boolean } | null };
    expect(n.cur?.seen).toBe(true);
    // (Cut short with time left: it goes back to wait its turn and asks again.)
    hooks[hooks.length - 1].cut?.();
    for (let i = 0; i < 30 && hooks.length < 2; i++) s.step();
    expect(hooks.length).toBeGreaterThanOrEqual(2);
    // (The Voice drops its second ask: not heard, it was as it went up.)
    hooks[hooks.length - 1].drop?.();
    expect(srOf(s.notices)).toBe('');
    spy.mockRestore();
    voice.stop();
  });

  it('the queue put by at the line and at a crash is logged to the Voice, not heard (q5)', () => {
    // (Two toasts queued under a set piece's card, then the finish: neither is heard.)
    const s = sit(3);
    s.states.push(piece());
    s.warm(3000);
    s.notices.toast('Mission complete', 'mission', 'Pass 3 ghosts');
    s.notices.toast('Unlocked', 'unlock', 'Ember Run');
    s.step();
    expect(srOf(s.notices)).toBe('');
    const before = voice.drops.length;
    s.notices.finish('2:07.0', 1, 6);
    expect(voice.drops.length).toBeGreaterThan(before);
    expect(srOf(s.notices)).toBe('');
    // (And at a crash.)
    const u = sit(3);
    u.states.push(piece());
    u.warm(3000);
    u.notices.toast('Mission complete', 'mission', 'Pass 3 ghosts');
    u.step();
    expect(srOf(u.notices)).toBe('');
    const was = voice.drops.length;
    u.notices.yieldToCrash();
    expect(voice.drops.length).toBeGreaterThan(was);
    expect(srOf(u.notices)).toBe('');
  });
});

// Round 12 (q2, decision 7, seen at the recheck's sitting): a cleared thing's name stays with the chip it was drawn on.
describe("the chip's name line", () => {
  // (Round 12, q2, the critics' second recheck k1 and k4: the HUD's frame step, from source.)
  it('is drawn only on the live chip its landing went into; a paid figure standing alone sends it to its own line', () => {
    const line = (): SayLine => ({ key: '', until: -1e9, on: false });
    // (A paid figure standing as the name waits: not drawn, and missed once its wait is out.)
    const a = line();
    expect(sayStep(a, CHIP_SAY_WAIT_MS, 'p12448', false, 0)).toBeNull();
    expect(a.on).toBe(false);
    expect(sayStep(a, CHIP_SAY_WAIT_MS, 'p12448', false, CHIP_SAY_WAIT_MS)).toBe('miss');
    expect(a.on).toBe(false);
    // (No chip: missed at the wait's end, not before.)
    const b = line();
    expect(sayStep(b, CHIP_SAY_WAIT_MS, '', false, 100)).toBeNull();
    expect(sayStep(b, CHIP_SAY_WAIT_MS, '', false, CHIP_SAY_WAIT_MS)).toBe('miss');
    // (The live chip: drawn, kept as that combo pays inside CHIP_SAY_MS, gone at its end.)
    const c = line();
    expect(sayStep(c, CHIP_SAY_WAIT_MS, 'live', false, 0)).toBe('draw');
    expect([c.on, c.key]).toEqual([true, 'live']);
    expect(sayStep(c, null, 'p2121', false, 600)).toBeNull();
    expect([c.on, c.key]).toEqual([true, 'p2121']);
    expect(sayStep(c, null, 'p2121', false, CHIP_SAY_MS)).toBeNull();
    expect(c.on).toBe(false);
    // ("Don't fall" burning, or the reveal over the chip: not drawn, missed once the wait is out; one drawn hides under it.)
    const d = line();
    expect(sayStep(d, CHIP_SAY_WAIT_MS, 'live', true, 0)).toBeNull();
    expect(sayStep(d, CHIP_SAY_WAIT_MS, 'live', true, CHIP_SAY_WAIT_MS)).toBe('miss');
    expect(d.on).toBe(false);
    const e = line();
    expect(sayStep(e, CHIP_SAY_WAIT_MS, 'live', false, 0)).toBe('draw');
    expect(sayStep(e, null, 'live', true, 300)).toBeNull();
    expect(e.on).toBe(false);
    expect(sayStep(e, null, 'live', false, 600)).toBeNull();
    expect(e.on).toBe(true);
    // (The chip gone: the line goes, and a new combo's chip does not bring it back.)
    expect(sayStep(e, null, '', false, 700)).toBeNull();
    expect(e.on).toBe(false);
    expect(sayStep(e, null, 'live', false, 800)).toBeNull();
    expect(e.on).toBe(false);
  });

  it('keeps to its combo as it pays, and goes when the chip goes or shows another figure', () => {
    expect(sayKeep('live', 'live')).toBe('live');
    expect(sayKeep('live', 'p2121')).toBe('p2121');
    expect(sayKeep('p2121', 'p2121')).toBe('p2121');
    // ("Jumped a pine" under "+395", the next paid figure after a crash, at keys run 1 of the sitting: gone.)
    expect(sayKeep('p12448', 'p395')).toBeNull();
    expect(sayKeep('p12448', 'live')).toBeNull();
    expect(sayKeep('live', '')).toBeNull();
    expect(sayKeep('p395', '')).toBeNull();
  });
});

// Round 12 (q2, the critics' recheck c1): the race pill's words, the HUD's own (PillWords), with the real Voice.
describe('the race pill coming back in the last 300 m', () => {
  const FRAME = 1000 / 60;
  function rig() {
    const v = new Voice();
    v.start(11);
    const asks = hudAsks();
    const pw = new PillWords();
    let t = 0;
    let on = false;
    let drawn = '';
    /** One HUD frame with the pill wanted (`g`) or not (null), as Hud.update asks and draws it. */
    const frame = (g: { name: string; gap: number; secs?: number } | null, also: Ask[] = []): void => {
      t += FRAME;
      v.frame(t);
      for (const a of also) v.state(a);
      if (!g) {
        on = false;
        return;
      }
      const appearing = !on;
      asks.pill.words = appearing || pw.nameShown === '' ? g.name : pw.nameShown;
      on = v.state(asks.pill);
      if (!on) return;
      pw.frame(g, t, appearing, false, drawn === '', v);
      if (pw.drawName) drawn = g.name;
    };
    const ride = (ms: number, g: { name: string; gap: number; secs?: number } | null, also: Ask[] = []): void => {
      for (let e = 0; e < ms; e += FRAME) frame(g, also);
    };
    return { v, pw, frame, ride, drawn: () => drawn, on: () => on };
  }

  it('a pill that had hidden comes back on its new rider, side and seconds at once, not the rider it last named', () => {
    const s = rig();
    // (Pip Thistle 4 m ahead at 124.7 s; the pill hides; at 148.7 s, with the line to the finish just up, it comes back
    // for vik_rides: touch run 1 in the final count showed "Pip Thistle 4 m ahead" for 1.6 s.)
    s.ride(3000, { name: 'Pip Thistle', gap: 4 });
    expect(s.pw.words()).toBe('Pip Thistle 4 m ahead');
    s.ride(20000, null);
    const line = hudAsks().toLine;
    s.ride(400, null, [line]);
    let waited = 0;
    while (!s.on() && waited < 3000) {
      s.frame({ name: 'vik_rides', gap: 30, secs: 1.2 }, [line]);
      waited += FRAME;
    }
    expect(s.on()).toBe(true);
    expect(s.drawn()).toBe('vik_rides');
    expect(s.pw.words()).toBe('vik_rides 1.2 s ahead');
    // (Behind you, the other side, as touch run 2's "Tundra Xavi 23 m ahead" was when the rider stood behind.)
    const t = rig();
    t.ride(3000, { name: 'Tundra Xavi', gap: 23 });
    t.ride(20000, null);
    for (let e = 0; !t.on() && e < 3000; e += FRAME) t.frame({ name: 'Tundra Xavi', gap: -40, secs: 1.8 });
    expect(t.on()).toBe(true);
    expect(t.pw.words()).toBe('Tundra Xavi 1.8 s behind you');
  });

  it('a pill that stays up changes rider on the 1.5 s rule, and the gap beside a name is always its own', () => {
    const s = rig();
    s.ride(3000, { name: 'Juno Vale', gap: 12 });
    expect(s.pw.words()).toBe('Juno Vale 12 m ahead');
    // (A new rider: Juno keeps her words while the new name settles; nothing reads "Juno Vale 7 s".)
    let mixed = false;
    let at = -1;
    for (let e = 0; e < 3000; e += FRAME) {
      s.frame({ name: 'Bram Oakhollow', gap: -20, secs: 0.7 });
      const w = s.pw.words();
      if (w.startsWith('Juno Vale') && w !== 'Juno Vale 12 m ahead') mixed = true;
      if (at < 0 && w.startsWith('Bram')) at = e;
    }
    expect(mixed).toBe(false);
    expect(s.pw.words()).toBe('Bram Oakhollow 0.7 s behind you');
    expect(at).toBeGreaterThan(150);
  });
});

// Round 12 (q2, decision 8 at the critics' recheck): a paid figure the reveal hid is not shown again as it leaves.
describe('the reveal leaving', () => {
  const observers: Array<() => void> = [];
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('document', { createElement: (tag: string) => new FakeEl(tag) });
    vi.stubGlobal(
      'MutationObserver',
      class {
        constructor(cb: () => void) {
          observers.push(cb);
        }
        observe(): void {}
      },
    );
  });
  afterEach(() => {
    observers.length = 0;
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('tells the HUD once it has gone, and a paid figure that came up under it goes; one still waiting comes after', () => {
    voice.start(3);
    voice.frame(10_000);
    const n = new Notices(new FakeEl('div') as unknown as HTMLElement);
    let gone = 0;
    n.onRevealGone = () => gone++;
    const fire = (): void => {
      for (const cb of observers) cb();
    };
    (n.revealSlot as unknown as FakeEl).append(new FakeEl('div'));
    fire();
    expect(gone).toBe(0);
    (n.revealSlot as unknown as FakeEl).replaceChildren();
    fire();
    expect(gone).toBe(1);
    // (The HUD's side, Hud.revealGone itself on a HUD of its paid hold, the critics' second recheck k4: a figure up is
    // reset, a figure not yet up is kept.)
    const revealGone = (h: PaidHold): void => Hud.prototype.revealGone.call({ paidHold: h } as unknown as Hud);
    const v = new Voice();
    v.start(3);
    const hold = new PaidHold(hudAsks().paid);
    hold.paid(1380, 0);
    let t = 0;
    while (!hold.frame(t, false, false, v) && t < 3000) {
      t += 16;
      v.frame(t);
    }
    expect(hold.up).toBe(true);
    revealGone(hold);
    expect(hold.pts).toBe(0);
    expect(hold.frame(t + 16, false, false, v)).toBe(false);
    const wait = new PaidHold(hudAsks().paid);
    wait.paid(900, t);
    expect(wait.up).toBe(false);
    revealGone(wait);
    expect(wait.pts).toBe(900);
  });
});
