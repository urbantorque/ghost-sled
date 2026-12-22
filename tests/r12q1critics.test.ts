import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Beat, GhostRef } from '../src/game/beats';
import { askLesson, HintCoach, lessonAsk, MOMENT_TIP_S, type HintCounts, type HintFrame } from '../src/game/hints';
import { DEST, MAX_THINGS, NEWS_MS, placeSteps, PLACE_HOLD_MS, RACE_WAIT_MS, RANK, NEWS_SETTLE_MS, Voice, voiceClock, WORLD_FREE_RUN, type Ask, type Hooks } from '../src/game/voice';
import { allDots, edgeAsk, tagAsk } from '../src/render/ghosts';
import { ChaosEvent } from '../src/sim/chaos';
import { SCORE_RUN } from '../src/game/reached';
import { Teacher, type TeachSim } from '../src/game/teach';
import type { GameUI, HudTeach } from '../src/ui/contract';
import { BeatRouter } from '../src/ui/beatsui';
import { lineTag, WARD_TAG, type Fx } from '../src/ui/fx';
import { chipWanted, hudAsks, RIVAL_WORDS, type Hud } from '../src/ui/hud';
import { hudTeachOf } from '../src/game/teach';
import { cardAsk, srWords, type Notices } from '../src/ui/notices';

// Round 12 (q1): the critics' review of wave A (shots/r12/critics/wave-a-q1.json, by its "n"), one test a major and the
// minors that a test can hold. The Voice runs on its own clock here, a frame 1/60 s, as in r12q1voice.test.ts.

const FRAME = 1000 / 60;

/** (The news settle, a fresh thing's 150 ms, has its own tests; `settle` 0 holds the other rules without it.) */
function rig(run = 3, settle = 0) {
  const v = new Voice();
  v.log = true;
  v.settleMs = settle;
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
  it("counts sim ticks while riding, the wall's time while the sim stands at a wreck, and nothing on the results", () => {
    expect(voiceClock(1000, 70, 60, true, 16)).toBeCloseTo(1000 + (10 * 1000) / 60);
    // (The sim stands at the wreck: its tick does not move; the wall's time does, the results opening at wall times.)
    expect(voiceClock(1000, 70, 70, false, 5)).toBe(1005);
    // (Paused: nothing. Never back.)
    expect(voiceClock(1000, 70, 70, false, 0)).toBe(1000);
    expect(voiceClock(1000, 60, 70, true, 16)).toBe(1000);
    // (The critics' recheck n21: on the results nothing, so a revive goes on from where the clock stood.)
    expect(voiceClock(1000, 70, 70, false, 16, false)).toBe(1000);
    const src = readFileSync(new URL('../src/game/app.ts', import.meta.url), 'utf8');
    expect(src).toContain("voiceClock(this.voiceAt, sim.tick, this.voiceTick, riding, frozen ? 0 : dt * 1000, this.phase === 'crashed')");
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
      at = voiceClock(at, tick, tick, false, FRAME);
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
    // (Asked alone, not riding the crash's line (fx.ts wreckTag): the pass waited behind the fall, then the 1.5 s from the
    // fall's going up. Past the results' 1.15 s: in the game the results stop the Voice first, and it is dropped, logged,
    // the crash line naming it: beatsui.test.ts "a wreck's pass".)
    expect(pass.got.shown).toBeGreaterThanOrEqual(NEWS_MS / FRAME);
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
  it('a lesson refused inside the 1.5 s holds back lower things, and goes new first when the 1.5 s is out', () => {
    const { v, step, now } = rig(3, NEWS_SETTLE_MS);
    const row: Ask = { id: 'row', place: 'low', rank: RANK.row, words: 'row', hush: 'line' };
    for (let i = 0; i < 12; i++) step([row]);
    step([row], NEWS_MS);
    // A rider's name comes new, beside the row (the side place, from run 4: counted).
    const name: Ask = { id: 'name:1', place: 'side', rank: RANK.name, sys: 'name', words: 'Juno Vale', settle: 0 };
    v.state(name);
    for (let i = 0; i < 12; i++) step([row, name]);
    expect(v.stands('name:1')).toBe(true);
    const t1 = v.lastNew;
    // The lights tip is due; the low place is the row's. Its refusal reserves.
    expect(askLesson(v, 'lights')).toBe(false);
    const landing = heard();
    v.event({ id: 'landing', place: 'top', rank: RANK.landing, words: 'Good landing', wait: 2000 }, landing.hooks(now));
    // (The row goes; the lesson asks every frame. Inside the 1.5 s nothing new goes; at its end, the lesson first.)
    let at = -1;
    while (at < 0 && now() < t1 + 3000) {
      step([name]);
      if (askLesson(v, 'lights')) at = now();
    }
    expect(at - t1).toBeGreaterThanOrEqual(NEWS_MS);
    expect(at - t1).toBeLessThan(NEWS_MS + NEWS_SETTLE_MS + 4 * FRAME);
    expect(landing.got.shown).toBe(-1);
  });

  it("the lights' tip comes after a row's 7 s, landing lines every 2 s: its 6 s count only while the Voice lets it", () => {
    const { v, step, now } = rig(3);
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

describe("n7, n22 (the critics' recheck): a tip's refused time is its moment's", () => {
  it("time refused at one gold light does not stretch the next one's 6 s", () => {
    const { v, step } = rig(3);
    const c = new HintCoach();
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    let may = false;
    let setPiece = false;
    let shown: string | null = null;
    let lightsSince = 0.5;
    const frame = (): void => {
      lightsSince += 1 / 60;
      const f: HintFrame = { dt: 1 / 60, timer: 20, steered: false, grounded: true, drifting: false, action: false, drafting: false, airTicks: 0, ttl: Infinity, runs: 0, z: 600, kickerAhead: false, lipIn: Infinity, straight: true, bend: false, heldLip: false, draftTarget: false, chased: false, setPiece, lightsSince, may: (k) => may && askLesson(v, k) };
      const st = c.step(f, h);
      if (st.show !== undefined) shown = st.show;
      step();
    };
    // (The first gold light: the Voice refuses its tip 5 s, then a set piece runs 7 s: its moment goes unsaid.)
    for (let i = 0; i < 5 * 60; i++) frame();
    setPiece = true;
    for (let i = 0; i < 7 * 60; i++) frame();
    expect(shown).not.toBe('lights');
    // (The second: a set piece through its first 6.5 s. Then the Voice would let it, but its moment has gone: the first
    // moment's 5 s refused are not its own.)
    lightsSince = 0.5;
    for (let i = 0; i < 6.5 * 60; i++) frame();
    setPiece = false;
    may = true;
    for (let i = 0; i < 2 * 60; i++) frame();
    expect(shown).not.toBe('lights');
    // (A third, the Voice free: said.)
    lightsSince = 0.5;
    for (let i = 0; i < 60; i++) frame();
    expect(shown).toBe('lights');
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
// holdGateZ with stub sims at 110 m and a hypothetical 450 to 650 m (every first gate stays at 110 m in wave A), and
// callAtS for the start line's race card.)

describe("the recheck's sitting: a thing of no size frees no room", () => {
  it('is never taken for the budget: the score riding a card stays when a chip outranks it and a name gives way', () => {
    const { v, step } = rig(11);
    const card: Ask = { id: 'card', place: 'top', rank: RANK.stage, words: 'card' };
    const score: Ask = { id: 'score', place: 'side', rank: RANK.score, words: 'score', size: 0, part: true, joins: 'card' };
    const name: Ask = { id: 'name', place: 'low', rank: RANK.name, sys: 'name', words: 'Cleo' };
    const chip: Ask = { id: 'chip', place: 'side', rank: RANK.paid, words: 'chip' };
    let scoreUp = 0;
    let blinks = 0;
    let chipUp = false;
    for (let i = 0; i < 400; i++) {
      step();
      v.state(card);
      if (i > 10) {
        if (v.state(score)) scoreUp++;
        else if (scoreUp > 0) blinks++;
      }
      v.state(name);
      if (i > 250) chipUp = v.state(chip) || chipUp;
    }
    // (The chip stands, the name gave way for it, and the score never left: it frees no room.)
    expect(chipUp).toBe(true);
    expect(v.stands('name')).toBe(false);
    expect(v.stands('score')).toBe(true);
    expect(scoreUp).toBeGreaterThan(370);
    expect(blinks).toBe(0);
  });
});

describe('n18 and n55: the news window (DECISIONS 462: a settle by rank, no tie)', () => {
  // (Every new thing in these tests is checked against the bar as the brief writes it: never two inside 1.5 s.)
  const apart = (times: number[]): void => {
    const s = [...times].sort((a, b) => a - b);
    for (let i = 1; i < s.length; i++) expect(s[i] - s[i - 1]).toBeGreaterThanOrEqual(NEWS_MS);
  };

  it('things asked inside one settle compete and the highest goes new; a higher one after the settle waits out the 1.5 s', () => {
    expect(NEWS_SETTLE_MS).toBeLessThanOrEqual(150);
    const { v, step, now } = rig(3, NEWS_SETTLE_MS);
    const said: Record<string, number> = {};
    const ev = (id: string, rank: number, wait = 8000): void => v.event({ id, place: id === 'name' ? 'low' : 'top', rank, words: id, wait }, { show: () => (said[id] = now()) });
    step([], 2000);
    // A rider's name opens the settle; a race's result asked 0.1 s later is in it, and goes first by rank.
    ev('name', RANK.name);
    const t0 = now();
    step();
    step([], 100 - FRAME);
    ev('race', RANK.raceWord);
    while (said.race === undefined && now() < t0 + 1000) step();
    expect(said.name).toBeUndefined();
    expect(said.race - t0).toBeGreaterThanOrEqual(NEWS_SETTLE_MS);
    expect(said.race - t0).toBeLessThan(NEWS_SETTLE_MS + 2 * FRAME);
    // A landing then, and a higher race word 0.3 s after it (after its settle): both wait out the 1.5 s, and the name
    // with them; each comes in its own 1.5 s, the highest first.
    ev('landing', RANK.landing);
    step([], 300);
    ev('lead', RANK.raceWord + 1);
    // (Each line goes after its second, as a callout line does.)
    for (let i = 0; i < 500; i++) {
      step();
      for (const k of Object.keys(said)) if (now() - said[k] > 1000 && v.standing().some((x) => x.id === k)) v.done(k);
    }
    expect(said.lead - said.race).toBeGreaterThanOrEqual(NEWS_MS);
    expect(said.lead - said.race).toBeLessThan(NEWS_MS + NEWS_SETTLE_MS + 2 * FRAME);
    expect(said.landing - said.lead).toBeGreaterThanOrEqual(NEWS_MS);
    expect(said.name - said.landing).toBeGreaterThanOrEqual(NEWS_MS);
    apart(Object.values(said));
  });

  it('a change of words in place takes its turn in the settle by its rank', () => {
    const { v, step, now } = rig(3, NEWS_SETTLE_MS);
    const pill: Ask = { id: 'pill', place: 'top', rank: RANK.pill, sys: 'race', words: 'Juno Vale' };
    v.state(pill);
    for (let i = 0; i < 15; i++) step([pill]);
    expect(v.stands('pill')).toBe(true);
    step([pill], 2000);
    // (The pill asks to name another rider; chatter asked in the same settle is lower: the pill goes, chatter waits.)
    expect(v.change('pill', 'Mila')).toBe(false);
    let chat = -1;
    v.event({ id: 'chat', place: 'low', rank: RANK.chatter, words: 'chat', wait: 4000 }, { show: () => (chat = now()) });
    let changed = -1;
    for (let i = 0; i < 30 && changed < 0; i++) {
      step([pill]);
      if (v.change('pill', 'Mila')) changed = now();
    }
    expect(changed).toBeGreaterThan(0);
    for (let i = 0; i < 200; i++) step([pill]);
    expect(chat - changed).toBeGreaterThanOrEqual(NEWS_MS);
  });

  it("race words and race results wait out a 1.5 s gap, and are said, not dropped", () => {
    expect(lineTag('normal', 'pass', {}).wait).toBe(RACE_WAIT_MS);
    expect(RACE_WAIT_MS).toBeGreaterThan(NEWS_MS + NEWS_SETTLE_MS);
    const { v, step, now } = rig(3, NEWS_SETTLE_MS);
    const h = heard();
    let landed = -1;
    v.event({ id: 'landing', place: 'top', rank: RANK.landing, words: 'Good landing', wait: 400 }, { show: () => (landed = now()) });
    for (let i = 0; i < 33; i++) step();
    expect(landed).toBeGreaterThan(0);
    const tag = lineTag('big', 'lineWon', {});
    v.event({ id: 'won', place: 'top', rank: tag.rank, sys: tag.sys, words: 'You beat Juno', wait: tag.wait, dest: tag.dest }, h.hooks(now));
    for (let i = 0; i < 120; i++) step();
    expect(h.got.dropped).toBe(false);
    expect(h.got.shown - landed).toBeGreaterThanOrEqual(NEWS_MS);
  });

  // (The critics' recheck, n25: a lesson wanted in the same settle outranks a race word, which then waits a second 1.5 s.
  // Asked early in a 1.5 s, its 2 s run out first: it drops to the place, logged. The rule's cost, said in the notes.)
  it('a lesson and a race word in one settle: the lesson goes; the race word asked late in a 1.5 s is said after it', () => {
    const { v, step, now } = rig(3, NEWS_SETTLE_MS);
    let landed = -1;
    v.event({ id: 'landing', place: 'top', rank: RANK.landing, words: 'Good landing', wait: 400 }, { show: () => (landed = now()) });
    for (let i = 0; i < 12; i++) step();
    expect(landed).toBeGreaterThan(0);
    // (1.2 s on: a race word; the combo's tip is wanted too, refused inside the 1.5 s.)
    while (now() < landed + 1200) step();
    const h = heard();
    const tag = lineTag('normal', 'pass', {});
    v.event({ id: 'pass', place: 'top', rank: tag.rank, sys: tag.sys, words: 'You passed Juno', wait: tag.wait, dest: tag.dest }, h.hooks(now));
    let tip = -1;
    while (now() < landed + 6000) {
      step();
      if (tip < 0 && askLesson(v, 'dash')) tip = now();
      else if (tip >= 0 && now() - tip < 1000) askLesson(v, 'dash');
    }
    expect(tip - landed).toBeGreaterThanOrEqual(NEWS_MS);
    expect(h.got.dropped).toBe(false);
    expect(h.got.shown - tip).toBeGreaterThanOrEqual(NEWS_MS);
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

describe("at r1's merge (DECISIONS 467): an event's finale dropped is a row in Details' Your Run", () => {
  it('its card drops to detailsRun, never to nothing', () => {
    const f = card('card:fin', { type: 'finale', text: 'Outran the avalanche', sub: '+2,000 points', event: ChaosEvent.Avalanche } as Spec);
    expect(f.dest).toBe(DEST.detailsRun);
    expect(f.outlasts).toBe('danger');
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

  // (The critics' recheck, n8 and n10: the rival's edge chip and a crash marker name riders too; standing when the save's
  // line goes up, they go the frame it stands, and none comes up under it.)
  it("n8, n10 (recheck): a name tag, the edge chip and a crash marker standing give way to your save's line, and wait it out", () => {
    const marker = tagAsk({ id: '', place: 'low', rank: 0 }, 'mark:2', 'marker', 0, 'Old Wren wiped out here', null, 3);
    expect(marker.kind).toBe('name');
    const edge = edgeAsk();
    edge.words = 'Old Wren';
    expect(edge.kind).toBe('name');
    for (const other of [tagAsk({ id: '', place: 'low', rank: 0 }, 'name:4', 'ghost', -1, 'Old Wren', null, 3), edge, marker]) {
      const { v, step } = rig(3);
      step([other]);
      step([other], NEWS_MS);
      expect(v.stands(other.id)).toBe(true);
      v.event({ id: 'line', place: 'top', rank: WARD_TAG.rank, right: WARD_TAG.right, words: 'Your lantern saved you', hush: WARD_TAG.hush }, { show: () => undefined });
      step([other]);
      expect(v.stands('line')).toBe(true);
      expect(v.stands(other.id)).toBe(false);
      step([other], 400);
      expect(v.stands(other.id)).toBe(false);
    }
  });

  // (The critics' recheck, n36: the fall limit's card at the get-up hushes names for the fall line's 1.5 s, not its 2 s.)
  it("n36 (recheck): the first fall's card hushes riders' names for 1.5 s; the first save's for as long as it stands", () => {
    const falls = card('card:f', { type: 'first', what: 'falls', glyph: 'sled', text: '2 falls left', sub: 'Run out and the run ends' } as Spec);
    expect([falls.hush, falls.hushMs]).toEqual(['name', NEWS_MS]);
    const ward = card('card:w', { type: 'first', what: 'ward', glyph: 'lantern', text: 'Your lantern saved you', sub: 'It took the crash' } as Spec);
    expect(ward.hushMs).toBeUndefined();
    const { v, step, now } = rig(3);
    v.event(falls, { show: () => undefined });
    step();
    const up = now();
    expect(v.stands('card:f')).toBe(true);
    const name = tagAsk({ id: '', place: 'low', rank: 0 }, 'name:4', 'ghost', -1, 'Old Wren', null, 3);
    let back = -1;
    for (let i = 0; i < 150 && back < 0; i++) {
      step([name]);
      if (v.stands('name:4')) back = now();
    }
    // (Back with the card still up, once its 1.5 s are out and the 1.5 s rule kept.)
    expect(v.stands('card:f')).toBe(true);
    expect(back - up).toBeGreaterThanOrEqual(NEWS_MS);
    expect(back - up).toBeLessThan(NEWS_MS + 100);
  });

  // (The critics' recheck, n6 and n11: a right-of-way line beside a right-of-way card of another kind, either way round.)
  it("n6, n11 (recheck): your save's line stands beside the hazard's warning card, and the warning beside your fall's line", () => {
    const w = card('card:w:av', { type: 'warn', text: 'Avalanche! Outrun it', event: ChaosEvent.Avalanche } as Spec);
    expect(w.right).toBe(true);
    const save = { id: 'line:1', place: 'top' as const, rank: WARD_TAG.rank, right: true, kind: 'line', words: 'Your lantern saved you', hush: WARD_TAG.hush };
    const fall = { id: 'line:2', place: 'top' as const, rank: RANK.fall, right: true, kind: 'line', words: 'Wipeout', hush: 'name' };
    for (const [first, then] of [
      [w, save],
      [fall, w],
    ] as Array<[Ask, Ask]>) {
      const { v, step } = rig(3);
      v.event(first, { show: () => undefined });
      step();
      expect(v.stands(first.id)).toBe(true);
      v.event(then, { show: () => undefined });
      step();
      expect(v.stands(then.id)).toBe(true);
      expect(v.stands(first.id)).toBe(true);
    }
  });

  // (The critics' recheck, n1: the tip waited for its chip and the chip for the tip, so with hints on only the first
  // combo's card taught the combo.)
  it("n1 (recheck): from a fresh save with hints on, run 2's first combo of three moves brings its tip and chip together", () => {
    const { v, step, now } = rig(2, NEWS_SETTLE_MS);
    const coach = new HintCoach();
    // (A fresh save on its second run: run 1's lessons done, the combo never met nor its card.)
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    const seen: HintCounts = {};
    expect(hudTeachOf(h, seen, 1).combo).toBe(false);
    const chip = hudAsks().combo;
    let shown: string | null = null;
    let tip = -1;
    let both = -1;
    for (let i = 0; i < 6 * 60 && both < 0; i++) {
      const f: HintFrame = { dt: 1 / 60, timer: 30 + i / 60, steered: true, grounded: true, drifting: false, action: false, drafting: false, airTicks: 0, ttl: Infinity, runs: 1, z: 900, kickerAhead: false, lipIn: Infinity, straight: false, bend: false, heldLip: false, draftTarget: false, chased: false, combo: true, comboClock: 0.9, may: (k) => askLesson(v, k) };
      const st = coach.step(f, h);
      if (st.show !== undefined) shown = st.show;
      const lessonUp = shown === 'combo' && askLesson(v, 'combo');
      if (lessonUp && tip < 0) {
        tip = now();
        // (The app counts a tip seen as it shows: the HUD hears the combo taught, teach.ts sync.)
        seen.combo = 1;
      }
      chip.rank = v.stands('lesson:combo') ? RANK.lesson : RANK.chip;
      // (Untaught as far as the HUD has heard: the lesson alone brings the chip.)
      const want = chipWanted(true, v.stands('combo'), true, false, v.stands('lesson:combo'));
      step(want ? [chip] : []);
      if (v.stands('lesson:combo') && v.stands('combo') && both < 0) both = now();
    }
    expect(tip).toBeGreaterThan(0);
    expect(both).toBeGreaterThan(0);
    // (Together: the chip at its settle under the lesson, part of it, not a second new thing 1.5 s on.)
    expect(both - tip).toBeLessThan(250);
    expect(hudTeachOf(h, seen, 1).combo).toBe(true);
    // (Untaught, with no lesson up, the chip is not wanted; with the lesson up it is.)
    expect(chipWanted(true, false, true, false, false)).toBe(false);
    expect(chipWanted(true, false, true, false, true)).toBe(true);
  });
});
