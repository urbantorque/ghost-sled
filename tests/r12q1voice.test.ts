import { describe, expect, it } from 'vitest';
import { arrived, MAX_THINGS, NEWS_MS, RANK, TAKE_MS, Voice, type Ask } from '../src/game/voice';

// Round 12 (q1): the Voice, Q0's speaking order (notes/r12-q0.md "One speaking order"), on its own clock. A frame is
// 1/60 s; `run` steps the settle and has each speaker ask as it would in the game.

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
    v.event({ id: 'pass', place: 'top', rank: RANK.raceWord, sys: 'race', words: 'You passed Juno Vale', wait: 1000, dest: 'the place' }, { show: () => (said = true) });
    for (let i = 0; i < 90; i++) step();
    expect(said).toBe(false);
    expect(v.drops[0]).toMatchObject({ dest: 'the place', why: 'arrival' });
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
