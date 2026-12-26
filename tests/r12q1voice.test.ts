import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lessonAsk, lessonTail } from '../src/game/hints';
import { doneTailMs, REVEAL_TIMING } from '../src/ui/timing';
import { dropClear, HUSHED_A, rowHits, SIDE_PX, sideClear } from '../src/render/archtags';
import { callAtS } from '../src/game/director';
import { arrived, DEST, HOLD_GATE_M, holdGateZ, PLACE_FROM_MS, PLACE_GAP_MS, PLACE_HOLD_MS, PLACE_STALE_MS, placeSteps, MAX_THINGS, NEWS_MS, RACE_FROM_S, RANK, ROW_LEAD_S, ROW_S, rowFrom, rowReserveFrom, TAKE_MS, Voice, type Ask } from '../src/game/voice';

// Round 12 (q1): the Voice, Q0's speaking order (notes/r12-q0.md "One speaking order"), on its own clock. A frame is
// 1/60 s; `run` steps the settle and has each speaker ask as it would in the game.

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

const pill: Ask = { id: 'pill', place: 'top', rank: RANK.pill, sys: 'race', words: 'Juno Vale 4 m ahead' };
const lesson: Ask = { id: 'lesson', place: 'low', rank: RANK.lesson, words: 'Space jump' };
const chip: Ask = { id: 'combo', place: 'top', rank: RANK.chip, words: 'x2 400 points' };

describe('the Voice, off', () => {
  it('grants everything at once outside a run, as the speakers did before it', () => {
    const v = new Voice();
    expect(v.state(pill)).toBe(true);
    let shown = 0;
    v.event({ id: 'a', place: 'top', rank: 1 }, { show: () => shown++ });
    v.event({ id: 'b', place: 'top', rank: 1 }, { show: () => shown++ });
    expect(shown).toBe(2);
  });
});

describe('two places, two things', () => {
  it('a state stands from the settle after it is asked, and goes the frame it is not', () => {
    const { v, step } = rig();
    expect(v.state(lesson)).toBe(false);
    expect(step([lesson])).toEqual([true]);
    expect(step([lesson])).toEqual([true]);
    // (Not asked in a frame: it goes at the settle after.)
    step([]);
    expect(v.stands('lesson')).toBe(true);
    step([]);
    expect(v.stands('lesson')).toBe(false);
  });

  it('each place holds one thing: a second in the top waits while the first is asked', () => {
    const { v, step } = rig();
    v.state(chip);
    step([chip]);
    step([chip], 2000);
    expect(step([chip, pill])).toEqual([true, false]);
    expect(step([chip, pill], 2000)).toEqual([true, false]);
    expect(v.holder('top')).toBe('combo');
  });

  it('a pill with its line counts two: the low waits until the line goes, and a higher rank there takes the line', () => {
    const { v, step } = rig();
    const pillL = { ...pill, rank: RANK.pillLine };
    const line: Ask = { id: 'raceline', place: 'top', rank: RANK.pillLine, joins: 'pill', words: 'Beat Juno in 200 m', sys: 'race' };
    v.state(pillL);
    step([pillL]);
    v.state(line);
    step([pillL, line], NEWS_MS);
    step([pillL, line], NEWS_MS);
    expect(v.count).toBe(2);
    const name: Ask = { id: 'name', place: 'low', rank: RANK.name, sys: 'name', words: 'Juno Vale' };
    expect(step([pillL, line, name], NEWS_MS)).toEqual([true, true, false]);
    // The lesson outranks the line: the line gives way (it has had its 0.6 s), the pill stays.
    expect(step([pillL, line, lesson], NEWS_MS)).toEqual([true, true, false]);
    expect(step([pillL, line, lesson])).toEqual([true, false, true]);
    expect(step([pillL, line, lesson], NEWS_MS)).toEqual([true, false, true]);
    expect(v.count).toBe(MAX_THINGS);
  });

  it('a thing riding under another goes with it', () => {
    const { v, step } = rig();
    const line: Ask = { id: 'raceline', place: 'top', rank: RANK.pillLine, joins: 'pill' };
    v.state(pill);
    step([pill]);
    v.state(line);
    step([pill, line], NEWS_MS);
    expect(v.stands('raceline')).toBe(true);
    step([line]);
    step([line]);
    expect(v.stands('raceline')).toBe(false);
  });
});

describe('one new thing in any 1.5 s', () => {
  it('the second new thing waits out the 1.5 s', () => {
    const { v, step } = rig();
    v.state(chip);
    v.state(lesson);
    expect(step([chip, lesson])).toEqual([false, true]);
    let n = 1;
    while (!v.stands('combo')) {
      step([chip, lesson]);
      n++;
    }
    expect(n * FRAME).toBeGreaterThanOrEqual(NEWS_MS);
  });

  it('right of way goes at once, and takes its place from a lower rank at once', () => {
    const { v, step } = rig();
    v.state(chip);
    step([chip]);
    let shown = false;
    let cut = false;
    v.event({ id: 'line', place: 'top', rank: RANK.landing, words: 'Good landing', wait: 400 }, { show: () => undefined });
    step([chip]);
    v.event({ id: 'fall', place: 'top', rank: RANK.fall, right: true, words: 'Wipeout' }, { show: () => (shown = true), cut: () => (cut = true) });
    expect(step([chip])).toEqual([false]);
    expect(shown).toBe(true);
    expect(cut).toBe(false);
  });

  it('a thing gone and back with the same words inside a second is not new', () => {
    const { v, step } = rig();
    v.state(lesson);
    step([lesson]);
    step([]);
    step([], 300);
    expect(v.stands('lesson')).toBe(false);
    v.state(lesson);
    expect(step([lesson])).toEqual([true]);
    // A different lesson is new, and waits.
    const other = { ...lesson, words: 'Hold to crouch' };
    step([]);
    step([], 300);
    v.state(other);
    expect(step([other])).toEqual([false]);
  });

  it('digits aside: a figure changing is the same words', () => {
    const { v, step } = rig();
    v.state(chip);
    step([chip]);
    step([]);
    step([], 300);
    const more = { ...chip, words: 'x3 1,250 points' };
    v.state(more);
    expect(step([more])).toEqual([true]);
  });

  it('a standing thing changes its words in place only on the 1.5 s rule (change)', () => {
    const { v, step } = rig(3);
    v.state(pill);
    step([pill]);
    expect(v.change('pill', 'Juno Vale 2 m ahead')).toBe(true);
    expect(v.change('pill', 'Old Wren 2 m ahead')).toBe(false);
    step([pill], NEWS_MS);
    expect(v.change('pill', 'Old Wren 2 m ahead')).toBe(true);
  });
});

describe('rank, not arrival, settles a tie inside a frame', () => {
  it('of two events asked in one frame the higher rank is said, whatever came first', () => {
    const { v, step } = rig();
    const said: string[] = [];
    v.event({ id: 'landing', place: 'top', rank: RANK.landing, words: 'Good landing', wait: 400 }, { show: () => said.push('landing') });
    v.event({ id: 'stage', place: 'top', rank: RANK.stage, words: 'Stage 1', wait: 4000 }, { show: () => said.push('stage') });
    step();
    expect(said).toEqual(['stage']);
  });

  it('a flicker never stands: a state asked for less than its settle spends nothing', () => {
    const { v, step } = rig();
    const tag: Ask = { id: 'name', place: 'low', rank: RANK.name, words: 'Pip Thistle', settle: 150 };
    v.state(tag);
    step([tag]);
    step([]);
    // The take comes a frame later and is new: the flicker did not spend the 1.5 s.
    const said: string[] = [];
    v.event({ id: 'take', place: 'top', rank: RANK.take, words: 'Second Wind charm', wait: 1000 }, { show: () => said.push('take') });
    step();
    expect(said).toEqual(['take']);
    expect(v.drops).toHaveLength(0);
  });
});

describe('waits, cuts and drops', () => {
  it('a higher rank takes a place once the lower has stood 0.6 s, and the lower is cut', () => {
    const { v, step } = rig();
    const said: string[] = [];
    let cut = 0;
    v.event({ id: 'l1', place: 'top', rank: RANK.landing, words: 'Good landing', wait: 400 }, { show: () => said.push('l1'), cut: () => cut++ });
    step();
    step([], NEWS_MS);
    v.event({ id: 'card', place: 'top', rank: RANK.stage, words: 'Stage 1', wait: 4000 }, { show: () => said.push('card') });
    step();
    expect(said).toEqual(['l1', 'card']);
    expect(cut).toBe(1);
  });

  it('under 0.6 s the lower keeps its place and the higher waits', () => {
    const { v, step } = rig();
    const said: string[] = [];
    v.event({ id: 'card', place: 'top', rank: RANK.stage, words: 'Stage 1', wait: 4000 }, { show: () => said.push('card') });
    step();
    v.event({ id: 'piece', place: 'top', rank: RANK.piece, right: false, words: 'The Ice Bridge', wait: 5000 }, { show: () => said.push('piece') });
    step([], TAKE_MS / 2);
    expect(said).toEqual(['card']);
    step([], NEWS_MS);
    expect(said).toEqual(['card', 'piece']);
  });

  it('an event that waits out its time is dropped, and the drop says where its fact goes', () => {
    const { v, step } = rig();
    const card: Ask = { id: 'piece', place: 'top', rank: RANK.piece, words: 'The Ice Bridge', wait: 5000 };
    v.event(card, { show: () => undefined });
    step();
    let dropped = false;
    v.event({ id: 'landing', place: 'top', rank: RANK.landing, words: 'Good landing +170', wait: 400, dest: 'the combo' }, { show: () => undefined, drop: () => (dropped = true) });
    step();
    step([], 200);
    expect(dropped).toBe(false);
    step([], 300);
    expect(dropped).toBe(true);
    expect(v.drops.map((d) => `${d.words} -> ${d.dest}`)).toEqual(['Good landing +170 -> the combo']);
  });

  it('a lesson known to be coming holds back new things under it (reserve)', () => {
    const { v, step } = rig();
    const said: string[] = [];
    v.reserve(RANK.lesson);
    v.event({ id: 'landing', place: 'top', rank: RANK.landing, words: 'Good landing', wait: 400 }, { show: () => said.push('landing') });
    step();
    expect(said).toEqual([]);
    step();
    expect(said).toEqual(['landing']);
  });

  // (Q6's count, run 1 at 69 s: the boost's lesson ticked and said its cost for 2.5 s, and a rival's name came up beside
  // it, with the combo: three things. The app keeps the lesson's tail with hints.ts lessonTail, app.ts updateHints: the
  // test runs that rule as the app does, frame by frame, and looks at when the name may stand.)
  it("a lesson done holds the low place while its check and the boost's cost are in sight: a rival's name waits", () => {
    expect(doneTailMs('dash')).toBe(900 + 1600 + 160);
    expect(doneTailMs('steer')).toBe(900 + 160);
    // (The critics' recheck n38: doneTailMs names the boost's lesson by its kind, 'dash'; hint.ts's LESSON map is the
    // fact. Only 'dash' maps to 'boost' there, or the cost's hold would drift from the lesson that says it.)
    const map = /const LESSON: Record<HintKind, Lesson> = \{([^}]*)\}/.exec(readFileSync('src/ui/hint.ts', 'utf8'));
    expect(map).not.toBeNull();
    const boosts = [...(map?.[1] ?? '').matchAll(/(\w+): 'boost'/g)].map((m) => m[1]);
    expect(boosts).toEqual(['dash']);
    const { v, step, now } = rig();
    const name: Ask = { id: 'name', place: 'low', rank: RANK.name, sys: 'name', words: 'Pip Thistle', settle: 150 };
    // The app's frame: the coach's lesson, ticked done at `doneAt`; the tail it keeps; the name asking all along.
    let tail: ReturnType<typeof lessonTail> = null as ReturnType<typeof lessonTail>;
    let said = null as 'dash' | null;
    const doneAt = 1000;
    let named = -1;
    let ended = -1;
    while (now() < 6000) {
      const t = now();
      const shown = t < doneAt ? 'dash' : null;
      const nowSaid = shown !== null && v.state(lessonAsk(shown)) ? shown : null;
      tail = lessonTail(tail, t >= doneAt && said === 'dash' ? 'dash' : undefined, said, nowSaid, t);
      if (tail) v.state(lessonAsk(tail.k));
      else if (ended < 0 && t >= doneAt) ended = t;
      said = nowSaid;
      const [n] = step([name]);
      if (n && named < 0) named = now();
    }
    expect(ended).toBeGreaterThanOrEqual(doneAt + doneTailMs('dash'));
    expect(named).toBeGreaterThanOrEqual(doneAt + doneTailMs('dash'));
    expect(named).toBeLessThan(ended + 400);
  });
});

describe('arrivals, by the save’s run', () => {
  it('run 1 holds the race and riders’ names until 20 s, run 2 until 6 s, run 3 not at all', () => {
    expect(arrived('race', 1, 19.9, false)).toBe(false);
    expect(arrived('race', 1, 20, false)).toBe(true);
    expect(arrived('name', 2, 5.9, false)).toBe(false);
    expect(arrived('name', 2, 6, false)).toBe(true);
    expect(arrived('race', 3, 0, false)).toBe(true);
  });

  it('chatter, graveyards, markers, "1 km" and "Survived" come from run 3, in quiet moments only', () => {
    expect(arrived('world', 2, 60, true)).toBe(false);
    expect(arrived('world', 3, 60, false)).toBe(false);
    expect(arrived('world', 3, 60, true)).toBe(true);
    expect(arrived('chatter', 4, 60, false)).toBe(true);
  });

  it('a race word on run 1 before 20 s waits and is dropped to the place, never said', () => {
    const { v, step } = rig(1);
    let said = false;
    v.event({ id: 'pass', place: 'top', rank: RANK.raceWord, sys: 'race', words: 'You passed Juno Vale', wait: 1000, dest: DEST.place }, { show: () => (said = true) });
    for (let i = 0; i < 90; i++) step();
    expect(said).toBe(false);
    expect(v.drops[0]).toMatchObject({ dest: DEST.place, why: 'arrival' });
  });

  it('a graveyard on run 3 stands only in a quiet moment', () => {
    const { v, step } = rig(3);
    const grave: Ask = { id: 'grave', place: 'low', rank: RANK.grave, sys: 'world', words: 'Quiet Drop' };
    v.state(lesson);
    step([lesson]);
    step([], 500);
    v.state(grave);
    expect(step([grave])).toEqual([false]);
    for (let i = 0; i < 200; i++) step([grave]);
    expect(v.stands('grave')).toBe(true);
  });
});

// Round 12 (q1, Q2 and Q4): the start hold and the gate's row, by the Voice's rule, whatever the gate's distance.
describe('the start hold and the gate row', () => {
  // (The reveal's whole time on screen: its card in, its hold, its collapse.)
  const REVEAL_S = (REVEAL_TIMING.T_LEAVE + REVEAL_TIMING.LEAVE_MS) / 1000;

  // (The critics, n15 and n20: a first gate moved out of the run-in would have taken every run 2's held start, its late
  // reveal, no reel, no 'go' and its race card dropped. In wave A every first gate stands at 110 m, f2's FIRST_GATE_Z
  // empty; 450 to 650 m are F0's first places, hypothetical, which f2 turned down.)
  it("holds the start for a first gate in the run-in (today's 110 m), never for one past it (a hypothetical 450 to 650 m)", () => {
    // (Round 11's 200 m, from timing; f2's wave B ground of 150 to 185 m holds, the critics' recheck n35.)
    expect(HOLD_GATE_M).toBe(200);
    expect(holdGateZ({ charmGates: [{ z: 110, offers: [3, -1, 12] }] })).toBe(110);
    for (const z of [160, 185]) expect(holdGateZ({ charmGates: [{ z, offers: [3, 7, 12] }] })).toBe(z);
    expect(holdGateZ({ charmGates: [{ z: 200, offers: [3, 7, 12] }] })).toBe(-1);
    for (const z of [450, 500, 650]) expect(holdGateZ({ charmGates: [{ z, offers: [3, 7, 12] }] })).toBe(-1);
    // One that offers nothing holds nothing.
    expect(holdGateZ({ charmGates: [{ z: 110, offers: [-1, -1, -1] }] })).toBe(-1);
    expect(holdGateZ({})).toBe(-1);
  });

  it("a normal start's line call waits for the race: run 2's at 6 s, not 2.2 s, so its card may stand", () => {
    const leave = REVEAL_TIMING.T_LEAVE / 1000;
    expect(callAtS({ hasReveal: true, revealLeaveS: leave, raceFromS: RACE_FROM_S[2] })).toBe(6);
    expect(callAtS({ hasReveal: true, revealLeaveS: leave, raceFromS: 0 })).toBeCloseTo(leave + 0.3);
    expect(callAtS({ hasReveal: false, revealLeaveS: 0 })).toBe(0.6);
    // (A held start lifted late keeps its own time.)
    expect(callAtS({ hasReveal: false, revealLeaveS: 0, callFromS: 9, raceFromS: 6 })).toBe(9);
  });

  // (Round 12, q4: and its settle, ROW_LEAD_S: three seconds at the speed now stood 2.95 s at a far gate, m1b's fifth.)
  it('stands the row from three seconds out at the sled\u2019s speed, never nearer than 36 m', () => {
    expect(rowFrom(45)).toBeCloseTo(45 * ROW_LEAD_S);
    expect(rowFrom(30)).toBeCloseTo(30 * ROW_LEAD_S);
    expect(rowFrom(5)).toBe(36);
    expect(ROW_LEAD_S).toBeGreaterThan(ROW_S);
    expect(rowReserveFrom(40)).toBeCloseTo(40 * ROW_LEAD_S + 40 * (NEWS_MS / 1000));
  });

  it('clears the callout line for the row, and holds lines off while it stands', () => {
    const { v, step } = rig(3);
    let cut = 0;
    v.event({ id: 'line:1', place: 'top', rank: RANK.landing, kind: 'line', words: 'Good landing' }, { show: () => undefined, cut: () => cut++ });
    step();
    expect(v.stands('line:1')).toBe(true);
    step([], 1600);
    const row: Ask = { id: 'row', place: 'low', rank: RANK.row, words: 'longer combos / a free hit / follow for light', hush: 'line' };
    step([row]);
    step([row]);
    expect(v.stands('row')).toBe(true);
    expect(v.stands('line:1')).toBe(false);
    expect(cut).toBe(1);
    let said = false;
    v.event({ id: 'line:2', place: 'top', rank: RANK.landing, kind: 'line', words: 'Air' }, { show: () => (said = true) });
    for (let i = 0; i < 60; i++) step([row]);
    expect(said).toBe(false);
  });

  // Q0's model, hypothetical: on Pinecrest with a gate at 500 m (run 2; f2 found no clear ground there that does not cost
  // the First Drop, and in wave A the gate stays at 110 m), the gate is ridden at about 16.2 s and the First Drop's card
  // is asked at 16.7 s, 2 s before its rings (18.7 s). The take and the card fall inside one 1.5 s: the Voice says the
  // take, and the card comes when the 1.5 s is out, a second before the rings, over the take.
  it("models a hypothetical Pinecrest gate at 500 m against the First Drop's card: the take is said, the card a second before the rings", () => {
    const { v, step, now } = rig(2);
    const pace = 38;
    const gateAt = 16_200;
    const rowAt = gateAt - ROW_S * 1000;
    const reserveAt = gateAt - (rowReserveFrom(pace) / pace) * 1000;
    const shows: Record<string, number> = {};
    const pillAsk: Ask = { id: 'pill', place: 'top', rank: RANK.pillLine, sys: 'race', words: 'Juno Vale 4 m ahead', settle: 150 };
    const row: Ask = { id: 'row', place: 'low', rank: RANK.row, words: 'longer combos / a free hit / follow for light', hush: 'line' };
    // (A gate at 500 m holds nothing, holdGateZ: the reveal goes at the start, as notices.ts forces it, until it leaves.)
    expect(holdGateZ({ charmGates: [{ z: 500, offers: [3, 7, 12] }] })).toBe(-1);
    v.force({ id: 'reveal', place: 'top', rank: RANK.reveal, words: 'reveal', fixed: true });
    // (And the start line's race card, asked when the race arrives, callAtS.)
    const callAt = callAtS({ hasReveal: true, revealLeaveS: REVEAL_TIMING.T_LEAVE / 1000, raceFromS: RACE_FROM_S[2] }) * 1000;
    let callAsked = false;
    let tookAsked = false;
    let cardAsked = false;
    let most = 0;
    while (now() < 20_000) {
      const t = now();
      if (t >= REVEAL_S * 1000 && v.stands('reveal')) v.done('reveal');
      const asks: Ask[] = [];
      if (t >= callAt && !callAsked) {
        callAsked = true;
        v.event({ id: 'call', place: 'top', rank: RANK.raceCard, sys: 'race', words: 'Catch Juno Vale', wait: 3000, dest: DEST.pill }, { show: () => (shows.call ??= now()) });
      }
      if (shows.call !== undefined && t - shows.call > 2600 && v.stands('call')) v.done('call');
      if (t >= 6000) asks.push(pillAsk);
      if (t >= reserveAt && t < rowAt) v.reserve(RANK.row);
      if (t >= rowAt && t < gateAt - 80) asks.push(row);
      if (t >= gateAt && !tookAsked) {
        tookAsked = true;
        v.event({ id: 'take', place: 'top', rank: RANK.take, kind: 'line', words: 'Second Wind: falls never end runs', wait: 1500, dest: DEST.howTo }, { show: () => (shows.take ??= now()) });
      }
      if (t >= gateAt + 500 && !cardAsked) {
        cardAsked = true;
        v.event({ id: 'card', place: 'top', rank: RANK.piece, words: 'First Drop: fly the high rings', wait: 5000, dest: DEST.details }, { show: () => (shows.card ??= now()) });
      }
      for (const a of asks) v.state(a);
      step();
      if (v.stands('row')) shows.row ??= now();
      if (v.stands('pill')) shows.pill ??= now();
      most = Math.max(most, v.count);
    }
    // The race comes at 6 s on run 2, with its start line's card; the row stands from its three seconds, the one new
    // thing then.
    expect(shows.call).toBeGreaterThanOrEqual(6000);
    expect(shows.call).toBeLessThan(6100);
    expect(shows.pill).toBeGreaterThanOrEqual(6000);
    expect(shows.row).toBeLessThanOrEqual(rowAt + 50);
    expect(most).toBeLessThanOrEqual(MAX_THINGS);
    // The take is said as the gate is ridden; the card waits out the 1.5 s and stands a second before the rings.
    expect(shows.take).toBeGreaterThanOrEqual(gateAt);
    expect(shows.take).toBeLessThan(gateAt + 100);
    expect(shows.card - shows.take).toBeGreaterThanOrEqual(NEWS_MS);
    expect(shows.card).toBeLessThanOrEqual(18_700 - 900);
    expect(v.drops.filter((d) => d.id === 'take' || d.id === 'card' || d.id === 'call')).toEqual([]);
  });
});

// Round 12 (q1, Q3): the calm place.
// (Q6's count, run 3's second gate in the avalanche's chase at 907x510: the row's right tag stood over the unit's edge.)
describe("the gate's row beside the avalanche's unit", () => {
  const unit = [{ x0: 698, y0: 65, x1: 895, y1: 175 }];
  const xs = [250, 410, 610];
  const ws = [150, 160, 230];
  const hs = [26, 26, 26];
  it('moves aside along its line when the step down will not clear the unit, the least move that does', () => {
    expect(dropClear(xs, ws, hs, 150, unit)).toBeNull();
    expect(sideClear(xs, ws, hs, 150, unit, 907)).toBe(698 - 6 - 725);
  });
  // (The final count's touch form, 800x450, run 3's second gate 2 s out: the row from 113 to 683 px, the unit's mirror
  // from 590. It needed 99 px, over the first SIDE_PX's 96.)
  it('moves far enough on an 800 px screen, the row still inside it', () => {
    const tx = [193, 363, 567];
    const tw = [160, 167, 231];
    const dx = sideClear(tx, tw, hs, 150, [{ x0: 590, y0: 75, x1: 785, y1: 170 }], 800);
    expect(dx).toBe(590 - 6 - (567 + 231 / 2));
    expect(tx[0] - tw[0] / 2 + dx).toBeGreaterThanOrEqual(8);
  });
  it('stays where it is when nothing is under a box, or when no move inside the screen and SIDE_PX clears it', () => {
    expect(sideClear(xs, ws, hs, 150, [{ x0: 900, y0: 65, x1: 907, y1: 175 }], 907)).toBe(0);
    expect(sideClear(xs, ws, hs, 150, [{ x0: 0, y0: 65, x1: 907, y1: 175 }], 907)).toBe(0);
    expect(sideClear(xs, ws, hs, 150, [{ x0: 400, y0: 65, x1: 700, y1: 175 }], 907)).toBe(0);
  });
  // (The critics, n34: with the row never hushed, one that neither step clears drew over the box at full strength.)
  it('a row neither the step down nor the move aside clears is known to meet its box, and is drawn as a trace', () => {
    const wide = [{ x0: 400, y0: 65, x1: 700, y1: 175 }];
    expect(dropClear(xs, ws, hs, 150, wide)).toBeNull();
    const dx = sideClear(xs, ws, hs, 150, wide, 907);
    expect(Math.abs(dx)).toBeLessThanOrEqual(SIDE_PX);
    expect(rowHits(xs, ws, hs, 150, wide, dx)).toBe(true);
    expect(HUSHED_A).toBeLessThan(0.5);
    // (One the move clears is not a trace.)
    expect(rowHits(xs, ws, hs, 150, unit, sideClear(xs, ws, hs, 150, unit, 907))).toBe(false);
  });
});

describe('the calm place', () => {
  it('shows its first place at once, then steps on a change held PLACE_HOLD_MS, at most once in PLACE_GAP_MS, never before 6 s', () => {
    // (The first place shown: the grid slot.)
    expect(placeSteps(-1, 0, -1, -1e9, 100, 100, false)).toBe(true);
    // (Before 6 s: never, however long it has held.)
    expect(placeSteps(3, 0, 0, -1e9, PLACE_FROM_MS - 1, 5000, false)).toBe(false);
    // (Held under its hold: not yet; for it: yes.)
    expect(placeSteps(3, 10_000, 10_000, -1e9, 12_000, 10_000 + PLACE_HOLD_MS - 1, false)).toBe(false);
    expect(placeSteps(3, 10_000, 10_000, -1e9, 12_000, 10_000 + PLACE_HOLD_MS, false)).toBe(true);
    // (Stepped under PLACE_GAP_MS ago: not, even past a wreck.)
    expect(placeSteps(3, 10_000, 10_000, 10_500, 12_000, 10_500 + PLACE_GAP_MS - 1, true)).toBe(false);
    expect(placeSteps(3, 10_000, 10_000, 10_500, 12_000, 10_500 + PLACE_GAP_MS, false)).toBe(true);
  });

  it('a pack swapping places every half second still steps within PLACE_STALE_MS of the place going out of date', () => {
    // A rank that changes all the time never holds; the place shown steps once it has been out of date that long.
    const stale = 20_000;
    expect(placeSteps(4, stale + PLACE_STALE_MS - 200, stale, -1e9, 30_000, stale + PLACE_STALE_MS - 1, false)).toBe(false);
    expect(placeSteps(4, stale + PLACE_STALE_MS - 200, stale, -1e9, 30_000, stale + PLACE_STALE_MS, false)).toBe(true);
  });

  it('never stands the place out of date for more than 1.5 s in a run of churn (the bar)', () => {
    // A simulated pack: the true place changes every 300 to 1,300 ms from 6 s to 60 s; the shown place follows the rule.
    let seed = 7;
    const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let truth = 4;
    let next = 6000;
    let shown = -1;
    let wantAt = 0;
    let staleAt = -1;
    let stepped = -1e9;
    let longest = 0;
    for (let t = 0; t < 60_000; t += 1000 / 60) {
      if (t >= next) {
        truth = Math.max(1, Math.min(6, truth + (rnd() < 0.5 ? -1 : 1)));
        wantAt = t;
        next = t + 300 + rnd() * 1000;
      }
      staleAt = shown < 0 || truth === shown ? -1 : staleAt < 0 ? t : staleAt;
      if (truth !== shown && placeSteps(shown, wantAt, staleAt, stepped, t, t, false)) {
        if (shown >= 0) stepped = t;
        shown = truth;
        staleAt = -1;
      }
      if (staleAt >= 0 && t >= PLACE_FROM_MS) longest = Math.max(longest, t - Math.max(staleAt, PLACE_FROM_MS));
    }
    expect(longest).toBeLessThanOrEqual(1500);
  });
});

describe('the reveal\'s tail (round 12, q2)', () => {
  it('runs the 1.5 s from the reveal\'s last line: a card asked after the reveal goes only 1.5 s after its goal line', () => {
    const { v, step, now } = rig(3);
    let shown = -1;
    v.force({ id: 'reveal', place: 'top', rank: RANK.reveal, words: 'reveal', fixed: true, tail: REVEAL_TIMING.T_GOAL });
    const at = now();
    // (The reveal leaves before its tail is out of the 1.5 s, as it does in the game.)
    while (now() - at < 5000) {
      step();
      if (now() - at >= REVEAL_TIMING.T_LEAVE + REVEAL_TIMING.LEAVE_MS && v.stands('reveal')) v.done('reveal');
      if (now() - at >= 1200 && !v.stands('goal') && shown < 0) v.event({ id: 'goal', place: 'top', rank: RANK.raceCard, sys: 'race', words: 'Beat 2 more ghosts', wait: 3000, dest: DEST.results }, { show: () => (shown = now()) });
    }
    expect(shown - at).toBeGreaterThanOrEqual(REVEAL_TIMING.T_GOAL + NEWS_MS);
    expect(shown - at).toBeLessThan(REVEAL_TIMING.T_GOAL + NEWS_MS + 200);
  });

  // (The critics' recheck v4: a right of way granted inside the tail, a fall's line, put the news clock back and cut it.)
  it('a right of way granted inside the tail does not cut it short', () => {
    const { v, step, now } = rig(3);
    let shown = -1;
    v.force({ id: 'reveal', place: 'top', rank: RANK.reveal, words: 'reveal', fixed: true, tail: REVEAL_TIMING.T_GOAL });
    const at = now();
    let fell = false;
    while (now() - at < 5000) {
      step();
      if (!fell && now() - at >= 400) {
        fell = true;
        v.event({ id: 'fall', place: 'top', rank: RANK.fall, right: true, words: 'Wipeout', wait: 1000, dest: DEST.results }, { show: () => undefined });
      }
      if (now() - at >= REVEAL_TIMING.T_LEAVE + REVEAL_TIMING.LEAVE_MS && v.stands('reveal')) v.done('reveal');
      if (now() - at >= 1200 && !v.stands('goal') && shown < 0) v.event({ id: 'goal', place: 'low', rank: RANK.lesson, words: 'Space jump', wait: 5000, dest: DEST.howTo }, { show: () => (shown = now()) });
    }
    expect(shown - at).toBeGreaterThanOrEqual(REVEAL_TIMING.T_GOAL + NEWS_MS);
  });
});
