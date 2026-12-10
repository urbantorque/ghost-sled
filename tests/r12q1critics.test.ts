import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Beat, GhostRef } from '../src/game/beats';
import { askLesson, HintCoach, lessonAsk, MOMENT_TIP_S, type HintCounts, type HintFrame } from '../src/game/hints';
import { DEST, MAX_THINGS, NEWS_MS, placeSteps, PLACE_HOLD_MS, RACE_WAIT_MS, RANK, TIE_MS, Voice, voiceClock, WORLD_FREE_RUN, type Ask, type Hooks } from '../src/game/voice';
import { allDots, tagAsk } from '../src/render/ghosts';
import { ChaosEvent } from '../src/sim/chaos';
import { CRASH_CURVE, sampleCurve } from '../src/game/timescale';
import { SCORE_RUN } from '../src/game/reached';
import { Teacher, type TeachSim } from '../src/game/teach';
import type { GameUI, HudTeach } from '../src/ui/contract';
import { BeatRouter } from '../src/ui/beatsui';
import { lineTag, WARD_TAG, type Fx } from '../src/ui/fx';
import { hudAsks, RIVAL_WORDS, type Hud } from '../src/ui/hud';
import { cardAsk, srWords, type Notices } from '../src/ui/notices';

// Round 12 (q1): the critics' review of wave A (shots/r12/critics/wave-a-q1.json, by its "n"), one test a major and the
// minors that a test can hold. The Voice runs on its own clock here, a frame 1/60 s, as in r12q1voice.test.ts.

const FRAME = 1000 / 60;

function rig(run = 3) {
  const v = new Voice();
  v.log = true;
  v.start(run);
  let t = 0;
  const step = (asks: Ask[] = [], ms = FRAME) => {
    t += ms;
    v.frame(t);
    return asks.map((a) => v.state(a));
  };
  return { v, step, now: () => t };
}

type CardIn = Parameters<typeof cardAsk>[0];
type Spec = CardIn['spec'];
/** A card's ask as notices.ts makes it, asked as soon as it is pushed. */
const card = (id: string, spec: Spec): Ask => ({ id, ...cardAsk({ spec, pri: 0, key: id, at: 0 }, 0) });
const warn = (): Ask => card('card:w', { type: 'warn', text: 'Avalanche! Outrun it', event: ChaosEvent.Avalanche });
const legend = (): Ask => card('card:l', { type: 'legend', name: 'The Long Night', line: 'Ride it out' });
const stage = (): Ask => card('card:s', { type: 'stage', name: 'Stage 2', time: '0:41.2', ghost: null, best: null, num: '2' });
const first = (): Ask => card('card:f', { type: 'first', what: 'lantern', glyph: 'lantern', text: 'Your lantern', sub: 'Each cell saves you' } as Spec);
const race = (): Ask => card('card:r', { type: 'race', text: 'Catch Juno Vale', kind: 'pool' } as Spec);

/** An event's hooks that note what happened to it. */
function heard() {
  const got = { shown: -1, cut: 0, dropped: false };
  let at = (): number => 0;
  const hooks = (now: () => number): Hooks => {
    at = now;
    return { show: () => (got.shown = at()), cut: () => got.cut++, drop: () => (got.dropped = true) };
  };
  return { got, hooks };
}

describe('n5: the hazard warning is right of way, never dropped', () => {
  it('goes up at the next settle over a set piece, a stage card or the chase, and through a reserve and the 1.5 s', () => {
    const a = warn();
    expect(a.rank).toBe(RANK.danger);
    expect(a.right).toBe(true);
    for (const holder of [legend(), stage(), { ...hudAsks().danger }]) {
      const { v, step, now } = rig();
      const ev = holder.id.startsWith('card:');
      const h = heard();
      if (ev) v.event(holder, { show: () => undefined });
      step(ev ? [] : [holder]);
      step(ev ? [] : [holder]);
      expect(v.holder('top')).toBe(holder.id);
      // (A lower thing just new, and the gate's row coming: the 1.5 s and a reserve are both in force.)
      v.event({ id: 'landing', place: 'top', rank: RANK.landing, words: 'Good landing', wait: 400 }, { show: () => undefined });
      v.reserve(RANK.row);
      v.event(a, h.hooks(now));
      step(ev ? [] : [holder]);
      expect(h.got.shown).toBe(now());
      expect(v.stands(a.id)).toBe(true);
    }
  });

  it('waits rather than drops when it cannot stand, and goes up when it can', () => {
    const { v, step, now } = rig();
    // (A second warning behind a first: equal rank, the first stands.)
    const one = warn();
    v.event(one, { show: () => undefined });
    step();
    const h = heard();
    v.event({ ...warn(), id: 'card:w2' }, h.hooks(now));
    for (let i = 0; i < 400; i++) step();
    expect(h.got.dropped).toBe(false);
    v.done(one.id);
    step();
    expect(h.got.shown).toBe(now());
  });
});

describe('n0 and n14: a revive resumes the Voice', () => {
  it('resume() turns it on again with the run as it was', () => {
    const { v, step } = rig(2);
    v.event({ id: 'x', place: 'top', rank: RANK.landing, words: 'x', wait: 0 }, { show: () => undefined });
    v.event({ id: 'y', place: 'top', rank: RANK.landing, words: 'y', wait: 0 }, { show: () => undefined });
    step();
    const drops = v.drops.length;
    const t = v.t;
    v.stop();
    expect(v.on).toBe(false);
    v.resume();
    expect(v.on).toBe(true);
    expect(v.run).toBe(2);
    expect(v.t).toBe(t);
    expect(v.drops.length).toBe(drops);
    // (On again: a thing asked waits for the settle, it is not granted at once.)
    expect(v.state({ id: 'pill', place: 'top', rank: RANK.pill, words: 'Juno' })).toBe(false);
  });

  it("the app's revive resumes it (app.ts revive, after the results' hideHud stopped it)", () => {
    const src = readFileSync(new URL('../src/game/app.ts', import.meta.url), 'utf8');
    const at = src.indexOf('this.director.revive();');
    expect(at).toBeGreaterThan(0);
    expect(src.slice(at, at + 600)).toContain('voice.resume();');
  });
});

describe("n1, n31 and n45: the Voice's clock runs at a wreck", () => {
  it('counts sim ticks while riding, and render time while the sim stands', () => {
    expect(voiceClock(1000, 70, 60, true, 16)).toBeCloseTo(1000 + (10 * 1000) / 60);
    // (The sim stands at the wreck: its tick does not move; the crash beat's scaled time does.)
    expect(voiceClock(1000, 70, 70, false, 5)).toBe(1005);
    // (Paused: nothing. Never back.)
    expect(voiceClock(1000, 70, 70, false, 0)).toBe(1000);
    expect(voiceClock(1000, 60, 70, true, 16)).toBe(1000);
  });

  it("a wreck pass's line shows over your fall, and a waiting ask drops on time, while the sim stands", () => {
    const { v } = rig(3);
    let at = 0;
    let tick = 0;
    // Ten seconds riding, then the crash: the sim's tick stands, and the crash beat's render time runs the clock (held on
    // the impact, slow, then full speed from 0.6 s).
    for (let i = 0; i < 600; i++) {
      tick++;
      at = voiceClock(at, tick, tick - 1, true, FRAME);
      v.frame(at);
    }
    v.event({ id: 'fall', place: 'top', rank: RANK.fall, right: true, words: 'Wipeout', wait: 600 }, { show: () => undefined });
    const pass = heard();
    const news = heard();
    let frames = 0;
    let asked = false;
    while (frames < 240) {
      frames++;
      at = voiceClock(at, tick, tick, false, FRAME * sampleCurve(CRASH_CURVE, frames / 60));
      if (frames === 20 && !asked) {
        asked = true;
        // (A rider past your wreck: a race word. Race news of a rider not on the pill: rank 33, which cannot take the
        // top from your fall, waits its second and is dropped.)
        v.event({ id: 'pass', place: 'top', rank: RANK.raceWord, sys: 'race', words: 'Juno Vale passed you', wait: RACE_WAIT_MS, dest: DEST.place }, pass.hooks(() => frames));
        v.event({ id: 'news', place: 'top', rank: RANK.news, sys: 'race', words: 'Tess wiped out', wait: 1000, dest: DEST.none }, news.hooks(() => frames));
      }
      if (frames === 60) v.done('fall');
      v.frame(at);
    }
    // (The fall's line stood its second; the pass waited behind it, then the 1.5 s from the fall's going up, and went
    // up about 2 s into the wreck, as the riders came by.)
    expect(pass.got.shown).toBeGreaterThanOrEqual(60);
    expect(pass.got.shown).toBeLessThan(2.2 * 60);
    expect(news.got.dropped).toBe(true);
    expect(v.drops.map((d) => d.id)).toContain('news');
  });
});

describe('n2 and n19: only a wreck pass steps the place without its hold', () => {
  const ghost: GhostRef = { id: 4, name: 'Juno Vale', kind: 'pool', dx: 0 };
  const route = (wreck: boolean | undefined) => {
    const calls: string[] = [];
    const hud = { rankNow: () => calls.push('rankNow'), wreckNow: () => calls.push('wreckNow'), flashPass: () => calls.push('flashPass'), say: () => undefined, runNo: 5 } as unknown as Hud;
    const fx = { as: () => undefined, pop: () => undefined, side: () => undefined } as unknown as Fx;
    const notices = { passed: () => undefined, yieldToCrash: () => undefined } as unknown as Notices;
    new BeatRouter(hud, fx, notices).handle([{ type: 'passedBy', tick: 1, ghost, muted: false, wreck } as Beat]);
    return calls;
  };

  it('the beat router flags a pass past your wreck, and no other', () => {
    expect(route(true)).toContain('wreckNow');
    expect(route(undefined)).not.toContain('wreckNow');
    expect(route(false)).not.toContain('wreckNow');
  });

  it('a pass undone inside its second never steps the place, so its words are never said (hud.ts placeWhy)', () => {
    // (3rd; passed at 10 s into 2nd; passed back at 10.5 s: the shown place never moves.)
    let shown = 3;
    let truth = 3;
    let wantAt = 0;
    const steps: number[] = [];
    for (let t = 9000; t < 14_000; t += FRAME) {
      const want = t >= 10_000 && t < 10_500 ? 2 : 3;
      if (want !== truth) {
        truth = want;
        wantAt = t;
      }
      if (truth !== shown && placeSteps(shown, wantAt, -1, -1e9, t, t, false)) {
        shown = truth;
        steps.push(t);
      }
    }
    expect(steps).toEqual([]);
    // (A wreck's pass steps at once.)
    expect(placeSteps(3, 10_000, -1, -1e9, 10_000, 10_000, true)).toBe(true);
    expect(placeSteps(3, 10_000, -1, -1e9, 10_000, 10_000 + PLACE_HOLD_MS - 1, false)).toBe(false);
  });
});

describe('n3 and n17: the lesson reserve, and a tip whose moment is spent waiting', () => {
  it('a lesson refused inside the 1.5 s holds back a lower thing that would take the tie, and goes up as its place frees', () => {
    const { v, step, now } = rig(3);
    const row: Ask = { id: 'row', place: 'low', rank: RANK.row, words: 'row', hush: 'line' };
    step([row]);
    step([row]);
    step([row], NEWS_MS);
    // A rider's name comes new, beside the row (the side place, from run 4: counted).
    const name: Ask = { id: 'name:1', place: 'side', rank: RANK.name, sys: 'name', words: 'Juno Vale', settle: 0 };
    v.state(name);
    step([row, name]);
    expect(v.stands('name:1')).toBe(true);
    // The lights tip is due; the low place is the row's. Its refusal reserves.
    expect(askLesson(v, 'lights')).toBe(false);
    const landing = heard();
    v.event({ id: 'landing', place: 'top', rank: RANK.landing, words: 'Good landing', wait: 400 }, landing.hooks(now));
    step([name]);
    // (The row goes as the lesson asks again: the lesson takes the tie, the landing does not.)
    expect(askLesson(v, 'lights')).toBe(false);
    step([name]);
    expect(askLesson(v, 'lights')).toBe(true);
    expect(landing.got.shown).toBe(-1);
  });

  it("the lights' tip comes after a row's 7 s, landing lines every 2 s: its 6 s count only while the Voice lets it", () => {
    const { v, step, now } = rig(1);
    const c = new HintCoach();
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    const row: Ask = { id: 'row', place: 'low', rank: RANK.row, words: 'row', hush: 'line' };
    let shown: string | null = null;
    let tipAt = -1;
    let tipSince = -1;
    let lightsSince = 0.5;
    let n = 0;
    step([row]);
    step([row]);
    for (let i = 0; i < 12 * 60; i++) {
      const t = now();
      lightsSince += 1 / 60;
      const f: HintFrame = { dt: 1 / 60, timer: 20, steered: false, grounded: true, drifting: false, action: false, drafting: false, airTicks: 0, ttl: Infinity, runs: 0, z: 600, kickerAhead: false, lipIn: Infinity, straight: true, bend: false, heldLip: false, draftTarget: false, chased: false, lightsSince, may: (k) => askLesson(v, k) };
      const st = c.step(f, h);
      for (const k of st.learned) h[k] = Math.max(1, h[k] ?? 0);
      if (st.show !== undefined) shown = st.show;
      if (shown === 'lights' && askLesson(v, shown) && tipAt < 0) {
        tipAt = t;
        tipSince = lightsSince;
      }
      if (t >= n * 2000) {
        n++;
        v.event({ id: `landing:${n}`, place: 'top', rank: RANK.landing, kind: 'line', words: 'Good landing', wait: 400 }, { show: () => undefined });
      }
      step(t < 7000 ? [row] : []);
    }
    expect(tipAt).toBeGreaterThanOrEqual(7000);
    expect(tipAt).toBeLessThan(7000 + NEWS_MS + 200);
    // (Past the tip's 6 s from the gold light: the time refused did not count.)
    expect(tipSince).toBeGreaterThan(MOMENT_TIP_S);
  });
});

describe('n4: riders are dots on runs 1 to 3 only', () => {
  it('from run 4 the declutter places them; the landing stamp dots them on any run', () => {
    for (const run of [1, 2, 3]) expect(allDots(false, { on: true, run })).toBe(true);
    expect(allDots(false, { on: true, run: WORLD_FREE_RUN })).toBe(false);
    expect(allDots(false, { on: true, run: 9 })).toBe(false);
    expect(allDots(false, { on: false, run: 1 })).toBe(false);
    expect(allDots(true, { on: true, run: 9 })).toBe(true);
  });
});

describe("n6, n50 and n86: under the avalanche's chase", () => {
  function chase(asks: (v: Voice, now: () => number) => void, chaseS = 22) {
    const { v, step, now } = rig(3);
    const danger = hudAsks().danger;
    step([danger]);
    step([danger]);
    expect(v.holder('top')).toBe('danger');
    asks(v, now);
    const t0 = now();
    while (now() < t0 + chaseS * 1000) step([danger]);
    const end = now();
    for (let i = 0; i < 60 * 8; i++) step();
    return { v, end };
  }

  it("a first-time card and the charm's take wait the chase out: then said, or the take to How to Ride, never lost", () => {
    for (const both of [false, true]) {
      const f = heard();
      const take = heard();
      const { v, end } = chase((v, now) => {
        if (both) v.event(first(), f.hooks(now));
        const tag = lineTag('big', undefined, { take: true });
        v.event({ id: 'take', place: 'top', rank: tag.rank, wait: tag.wait, dest: tag.dest, outlasts: tag.outlasts, words: 'Second Wind: falls never end runs' }, take.hooks(now));
      });
      // Nothing went in the chase's 22 s.
      expect(v.drops.filter((d) => d.t < end)).toEqual([]);
      if (both) {
        // The card goes up as the chase ends (it outranks the take); the take waits its 2.5 s behind it, and its fact
        // goes to How to Ride.
        expect(f.got.dropped).toBe(false);
        expect(f.got.shown).toBeGreaterThanOrEqual(end);
        expect(f.got.shown).toBeLessThan(end + 100);
        expect(take.got.shown < 0 ? v.drops.find((d) => d.id === 'take')?.dest : 'said').toMatch(/^(said|dest.howTo)$/);
      } else {
        expect(take.got.dropped).toBe(false);
        expect(take.got.shown).toBeGreaterThanOrEqual(end);
        expect(take.got.shown).toBeLessThan(end + 100);
      }
    }
  });

  it('a race card and a stage card drop to their places (the pill, the splits); a set piece takes the top from the chase', () => {
    const r = heard();
    const s = heard();
    const l = heard();
    const { v } = chase((v, now) => {
      v.event(race(), r.hooks(now));
      v.event(stage(), s.hooks(now));
      v.event(legend(), l.hooks(now));
    }, 10);
    expect(r.got.dropped).toBe(true);
    expect(s.got.dropped).toBe(true);
    expect(v.drops.map((d) => [d.id, d.dest])).toEqual(expect.arrayContaining([['card:r', DEST.pill], ['card:s', DEST.splits]]));
    // (As soon as the 1.5 s from the chase's coming up allows.)
    expect(l.got.shown).toBeGreaterThan(0);
    expect(l.got.shown).toBeLessThan(2 * FRAME + NEWS_MS + 100);
  });
});

describe('n7 and n72: the last 300 m keeps the race pill', () => {
  it('the line to the finish rides under the pill whichever comes first, and stands alone with no pill', () => {
    for (const order of ['pill first', 'line first'] as const) {
      const { v, step } = rig(3);
      const { pill, toLine } = hudAsks();
      pill.rank = RANK.pillLine;
      pill.words = 'Juno Vale';
      const asks = order === 'pill first' ? [pill] : [toLine];
      step(asks);
      step(asks, NEWS_MS);
      step([pill, toLine], NEWS_MS);
      step([pill, toLine], NEWS_MS);
      expect(v.stands('pill')).toBe(true);
      expect(v.stands('toline')).toBe(true);
      expect(v.holder('top')).toBe('pill');
      expect(v.count).toBe(2);
    }
    const { v, step } = rig(3);
    const { toLine } = hudAsks();
    step([toLine]);
    step([toLine], 200);
    expect(v.holder('top')).toBe('toline');
  });
});

describe('n12: a double pass and a slingshot are passes', () => {
  it('only a race to a line, a duel won and a rider held off are said as they come', () => {
    expect([...RIVAL_WORDS].sort()).toEqual(['duelWon', 'heldOff', 'lineWon']);
    for (const w of ['passed', 'double', 'slung', 'tookBack', 'yourBest']) expect(RIVAL_WORDS.has(w)).toBe(false);
  });
});

// (n15 and n20, a far first gate starts the run as any other: r12q1voice.test.ts "the start hold and the gate row",
// holdGateZ with stub sims at 110 and 450 to 650 m, and callAtS for the start line's race card.)

describe('n18 and n55: the news window', () => {
  it('a higher rank asked inside 0.5 s of a lower one going new takes its turn as a tie, once', () => {
    const { v, step, now } = rig(3);
    const said: Record<string, number> = {};
    const ev = (id: string, rank: number, wait = 3000): void => v.event({ id, place: id === 'name' ? 'low' : 'top', rank, words: id, wait }, { show: () => (said[id] = now()) });
    ev('name', RANK.name);
    step();
    const t0 = now();
    step([], 200);
    ev('landing', RANK.landing);
    step();
    // (A third inside the same 1.5 s, higher still: the tie is spent; it waits the window out.)
    step([], 100);
    ev('race', RANK.raceWord);
    for (let i = 0; i < 120; i++) step();
    expect(said.landing - t0).toBeLessThan(TIE_MS);
    expect(said.race - said.landing).toBeGreaterThanOrEqual(NEWS_MS - FRAME);
    expect(said.race - said.landing).toBeLessThan(NEWS_MS + 100);
  });

  it("race words and race results wait out a 1.5 s gap, and are said, not dropped", () => {
    expect(lineTag('normal', 'pass', {}).wait).toBe(RACE_WAIT_MS);
    expect(RACE_WAIT_MS).toBeGreaterThan(NEWS_MS);
    const { v, step, now } = rig(3);
    const h = heard();
    v.event({ id: 'landing', place: 'top', rank: RANK.landing, words: 'Good landing', wait: 400 }, { show: () => undefined });
    step();
    step([], TIE_MS + 50);
    const tag = lineTag('big', 'lineWon', {});
    v.event({ id: 'won', place: 'top', rank: tag.rank, sys: tag.sys, words: 'You beat Juno', wait: tag.wait, dest: tag.dest }, h.hooks(now));
    for (let i = 0; i < 120; i++) step();
    expect(h.got.dropped).toBe(false);
    expect(h.got.shown).toBeGreaterThan(0);
  });

  it("race news of the pill's rider is a race word; of anyone else, news at 33, the first thing dropped", () => {
    const tags: Array<Record<string, unknown>> = [];
    const hud = { news: () => undefined, say: () => undefined, pillName: 'Juno Vale', runNo: 5 } as unknown as Hud;
    const fx = { as: (t: Record<string, unknown>) => tags.push(t), pop: () => undefined, side: () => undefined } as unknown as Fx;
    const r = new BeatRouter(hud, fx, {} as Notices);
    const juno: GhostRef = { id: 2, name: 'Juno Vale', kind: 'pool', dx: 0 };
    const tess: GhostRef = { id: 3, name: 'Tess', kind: 'pool', dx: 0 };
    r.handle([{ type: 'raceNews', tick: 1, ghost: juno, news: 'wipeout', text: 'Juno Vale wiped out', pan: 0, gain: 1 }]);
    r.handle([{ type: 'raceNews', tick: 2, ghost: tess, news: 'wipeout', text: 'Tess wiped out', pan: 0, gain: 1 }]);
    expect(tags).toEqual([
      { rank: RANK.raceWord, sys: 'race', wait: RACE_WAIT_MS, dest: DEST.pill },
      { rank: RANK.news, sys: 'race', wait: 1000, dest: DEST.none },
    ]);
    expect(RANK.news).toBeLessThan(RANK.pill);
    expect(RANK.news).toBeGreaterThan(RANK.name);
  });
});

describe('the minors', () => {
  it('n26: right of way is never dropped in the run: a fall behind a fall waits, and goes up', () => {
    const { v, step, now } = rig(3);
    v.event({ id: 'fall:1', place: 'top', rank: RANK.fall, right: true, words: 'Wipeout', wait: 600 }, { show: () => undefined });
    step();
    const h = heard();
    v.event({ id: 'save', place: 'top', rank: RANK.fall, right: true, words: 'Your lantern saved you', wait: 600 }, h.hooks(now));
    for (let i = 0; i < 120; i++) step();
    expect(h.got.dropped).toBe(false);
    v.done('fall:1');
    step();
    expect(h.got.shown).toBe(now());
  });

  it('n27: a forced thing takes the place only from a lower rank, and a fixed one is never taken; it stays counted', () => {
    const { v, step } = rig(3);
    v.event({ id: 'fall', place: 'top', rank: RANK.fall, right: true, words: 'Wipeout' }, { show: () => undefined });
    step();
    v.force({ id: 'reveal', place: 'top', rank: RANK.reveal, words: 'reveal', fixed: true });
    expect(v.stands('fall')).toBe(true);
    expect(v.stands('reveal')).toBe(true);
    expect(v.count).toBe(2);
    v.done('fall');
    // (Right of way stands beside the fixed reveal; a set piece's card waits for it.)
    const piece = heard();
    v.event(legend(), piece.hooks(() => 1));
    step();
    expect(v.stands('card:l')).toBe(false);
    v.event(warn(), { show: () => undefined });
    step();
    expect(v.stands('card:w')).toBe(true);
    expect(v.stands('reveal')).toBe(true);
  });

  it("n28 and n76: a standing state takes a change of its joins or under in place, never leaving", () => {
    const { v, step } = rig(3);
    const a: Ask = { id: 'lesson:charm', place: 'low', rank: RANK.lesson, words: 'charm' };
    step([a]);
    step([a], NEWS_MS);
    expect(v.stands(a.id)).toBe(true);
    const b: Ask = { ...a, under: 'row' };
    v.state(b);
    expect(v.standing().find((s) => s.id === a.id)).toBeDefined();
    step([b]);
    expect(v.stands(a.id)).toBe(true);
  });

  it("n29: a friend's challenge beaten is a race's result, waiting out a gap, its fact the results'", () => {
    const tags: Array<Record<string, unknown>> = [];
    const fx = { as: (t: Record<string, unknown>) => tags.push(t), pop: () => undefined } as unknown as Fx;
    const hud = { say: () => undefined, runNo: 5 } as unknown as Hud;
    new BeatRouter(hud, fx, {} as Notices).handle([{ type: 'friendBeaten', tick: 1, name: 'Mila', distance: 640 }]);
    expect(tags).toEqual([{ rank: RANK.raceWord, wait: RACE_WAIT_MS, dest: DEST.results }]);
  });

  it('n30 and n46: "New best score" waits for the results on runs 1 to 10, where the score is hidden', () => {
    const said = (runNo: number): string[] => {
      const got: string[] = [];
      const fx = { pop: (l: string) => got.push(l), as: () => undefined } as unknown as Fx;
      const hud = { say: () => undefined, showScore: () => undefined, runNo } as unknown as Hud;
      new BeatRouter(hud, fx, {} as Notices).handle([{ type: 'newBest', tick: 1, score: 9000 }]);
      return got;
    };
    expect(said(5)).toEqual([]);
    expect(said(SCORE_RUN - 1)).toEqual([]);
    expect(said(SCORE_RUN)).toEqual(['New best score']);
  });

  it('n32 and n49: with hints off the combo chip is taught from the first run, so a paid combo leaves its figure', () => {
    const sim: TeachSim = { s: { z: 0, lantern: 0 }, stats: { litBySkill: 0 }, combo: { active: false }, charmGates: [] };
    const got = (off: boolean): HudTeach | undefined => {
      const teach: HudTeach[] = [];
      const u = { teach: (t: HudTeach) => teach.push(t) } as unknown as GameUI;
      new Teacher().begin(0, {}, {}, sim, u, off);
      return teach.at(-1);
    };
    expect(got(true)?.combo).toBe(true);
    expect(got(false)?.combo).not.toBe(true);
  });

  it('n33: a card dropped unseen still reaches a screen reader, with its line', () => {
    expect(srWords({ type: 'legend', name: 'The Long Night', line: 'Ride it out' })).toBe('The Long Night. Ride it out');
    expect(srWords({ type: 'stage', name: 'Stage 2', time: '0:41.2', ghost: null, best: null, num: '2' })).toBe('Stage 2 0:41.2');
    expect(srWords({ type: 'race', text: 'Catch Juno Vale', sub: 'She is 4 s ahead', kind: 'pool' } as Spec)).toBe('Catch Juno Vale. She is 4 s ahead');
    expect(srWords({ type: 'finish', time: '1:12', rank: 2, of: 6 })).toBe('');
  });

  it('n37: the running score is a counted thing beside the places, never one of them', () => {
    const { v, step } = rig(11);
    const { score, pill } = hudAsks();
    expect(score.place).toBe('side');
    pill.words = 'Juno Vale';
    step([pill, score]);
    step([pill, score], NEWS_MS);
    step([pill, score], NEWS_MS);
    expect(v.stands('pill')).toBe(true);
    expect(v.stands('score')).toBe(true);
    expect(v.holder('top')).toBe('pill');
    expect(v.count).toBe(MAX_THINGS);
  });

  it("n43: a grudge's card brings its rider's tag, at the card's rank; from run 4 other riders stand beside it", () => {
    const grudge = card('card:g', { type: 'toast', text: 'Payback: Mila', tone: 'grudge', name: 'Mila' } as Spec);
    expect(grudge.rank).toBe(RANK.raceCard);
    expect(grudge.sys).toBe('race');
    const a = tagAsk({ id: '', place: 'low', rank: 0 }, 'name:3', 'ghost', -1, 'Mila', grudge, 2);
    expect([a.rank, a.place, a.sys, a.kind]).toEqual([RANK.raceCard, 'low', 'name', 'name']);
    expect(tagAsk({ id: '', place: 'low', rank: 0 }, 'name:3', 'ghost', -1, 'Mila', null, 2).rank).toBe(RANK.name);
    // (A rider not the rival: the low place's on runs 1 to 3, beside it, counted, from run 4.)
    expect(tagAsk({ id: '', place: 'low', rank: 0 }, 'name:5', 'ghost', 0, 'Tess', grudge, 3).place).toBe('low');
    expect(tagAsk({ id: '', place: 'low', rank: 0 }, 'name:5', 'ghost', 0, 'Tess', grudge, 4).place).toBe('side');
    expect(tagAsk({ id: '', place: 'low', rank: 0 }, 'name:5', 'ghost', 0, 'Tess', grudge, 4).rank).toBe(RANK.name);
    // (A graveyard ahead arrives with the race, over a name.)
    const g = tagAsk({ id: '', place: 'low', rank: 0 }, 'grave:0', 'grave', 0, "Tumbler's Gate", null, 1);
    expect([g.rank, g.sys]).toEqual([RANK.grave, 'grave']);
    expect(RANK.grave).toBeGreaterThan(RANK.name);
  });

  it("n56: the first jump's lesson is the Voice's, right of way at a lip; your fall's line hushes riders' names", () => {
    expect(lessonAsk('pop').right).toBe(true);
    const { v, step } = rig(3);
    v.event({ id: 'fall', place: 'top', rank: RANK.fall, right: true, words: 'Wipeout', hush: 'name' }, { show: () => undefined });
    step();
    const name = tagAsk({ id: '', place: 'low', rank: 0 }, 'name:3', 'ghost', -1, 'Pip Thistle', null, 3);
    step([name]);
    step([name], 200);
    expect(v.stands('name:3')).toBe(false);
    v.done('fall');
    step([name], NEWS_MS);
    step([name]);
    expect(v.stands('name:3')).toBe(true);
  });

  it("n56 (the smoke): your save's line and your first save's card hush riders' names too, as a fall's line does", () => {
    // (The final smoke, touch run 3 at 29.5 s: "Old Wren" drawn over "Your lantern saved you".)
    expect([WARD_TAG.rank, WARD_TAG.right, WARD_TAG.hush]).toEqual([RANK.fall, true, 'name']);
    const ward = card('card:w', { type: 'first', what: 'ward', glyph: 'lantern', text: 'Your lantern saved you', sub: 'It took the crash' } as Spec);
    expect([ward.right, ward.hush]).toEqual([true, 'name']);
    expect(first().hush).toBeUndefined();
    for (const said of [{ id: 'line', place: 'top' as const, rank: WARD_TAG.rank, right: WARD_TAG.right, words: 'Your lantern saved you', hush: WARD_TAG.hush }, ward]) {
      const { v, step } = rig(3);
      const name = tagAsk({ id: '', place: 'low', rank: 0 }, 'name:4', 'ghost', -1, 'Old Wren', null, 3);
      v.event(said, { show: () => undefined });
      step();
      step([name]);
      step([name], 200);
      expect(v.stands('name:4')).toBe(false);
      v.done(said.id);
      step([name], NEWS_MS);
      step([name]);
      expect(v.stands('name:4')).toBe(true);
    }
  });

  it("n57: the combo's lesson comes only with its chip, and the two stand together", () => {
    const { v, step } = rig(1);
    expect(askLesson(v, 'combo')).toBe(false);
    step();
    expect(v.stands('lesson:combo')).toBe(false);
    const { combo } = hudAsks();
    step([combo]);
    step([combo], NEWS_MS);
    expect(v.stands('combo')).toBe(true);
    askLesson(v, 'combo');
    step([combo]);
    expect(askLesson(v, 'combo')).toBe(true);
    // (While the lesson stands the chip takes its rank, hud.ts: nothing under it takes either's place.)
    combo.rank = RANK.lesson;
    step([combo, lessonAsk('combo')], NEWS_MS);
    expect(v.stands('combo')).toBe(true);
    expect(v.stands('lesson:combo')).toBe(true);
  });
});
