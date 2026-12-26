import { describe, expect, it } from 'vitest';
import { linkLine, readChallengeLink } from '../src/game/challenge';
import { cupChaos, cupMountain, weekKey } from '../src/game/cup';
import { dailyChaos } from '../src/game/dailyboard';
import { pickField } from '../src/game/field';
import { linkPlace } from '../src/game/today';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { MOUNTAINS, dailyMountain, mountainById } from '../src/sim/mountains';
import { type RunRecord, recordToString } from '../src/sim/replay';

// A friend's link opens the course their run was ridden on, or says nothing about a course at all: a
// ghost on the wrong course is the one thing it must never do. A Cup lasts its week. Today's Race lasts its day, on a hill
// with a name (DECISIONS 520): a run of it opens today's race today, and the same hill as an ordinary race after that.

const TODAY = '2026-11-06';
const YESTERDAY = '2026-11-05';
const WEEK = weekKey(new Date(Date.UTC(2026, 10, 6)));
const LAST_WEEK = weekKey(new Date(Date.UTC(2026, 9, 30)));

const daily = dailyMountain(TODAY);
const cup = cupMountain(WEEK);
const named = [...MOUNTAINS, cup];
const place = (r: RunRecord) => linkPlace(r, daily, named);

function run(seed: number, over: Partial<RunRecord> = {}): RunRecord {
  return { seed, chaos: { mood: Mood.None, event: ChaosEvent.None, seed: 7 }, sled: 0, inputs: new Uint8Array([4, 0]), ticks: 9840, score: 21000, distance: 4500, name: 'Mila', ...over };
}

/** A record the way a link carries it. */
function opened(rec: RunRecord): RunRecord {
  const g = readChallengeLink(recordToString(rec))?.ghost;
  if (!g) throw new Error('no ghost');
  return g;
}

/** A run of a day's race: its hill, its sled, its weather, as the app rides it. */
const dayRun = (day: string, over: Partial<RunRecord> = {}): RunRecord => {
  const m = dailyMountain(day);
  return run(m.seed, { sled: m.sled, chaos: dailyChaos(day), ...over });
};

describe('the mountain a link opens', () => {
  it('opens every mountain on its own seed', () => {
    for (const m of MOUNTAINS) expect(place(opened(run(m.seed)))).toBe(m);
  });

  it("opens this week's Cup and today's race", () => {
    expect(place(opened(run(cup.seed)))).toBe(cup);
    expect(place(opened(dayRun(TODAY)))).toBe(daily);
  });

  it("opens nothing for an earlier week's Cup", () => {
    expect(place(opened(run(cupMountain(LAST_WEEK).seed)))).toBeNull();
  });

  it("opens another day's race on the hill it was ridden on, as an ordinary race", () => {
    expect(place(opened(dayRun(YESTERDAY)))).toBe(mountainById(dailyMountain(YESTERDAY).hill));
  });

  it("keeps an ordinary run of today's hill off today's race: another sled, or the hill's own weather", () => {
    const hill = mountainById(daily.hill);
    expect(place(opened(dayRun(TODAY, { sled: (daily.sled + 1) % 6 })))).toBe(hill);
    expect(place(opened(dayRun(TODAY, { chaos: { mood: Mood.None, event: ChaosEvent.None, seed: 7 } })))).toBe(hill);
  });
});

describe('what the title says about it', () => {
  const rec = run(cup.seed);

  it('names who and where on the Cup, with their finish', () => {
    const l = linkLine(rec, cup, cup, false);
    expect(l).toMatchObject({ name: 'Mila', mountain: 'the Weekly Cup', distance: 4500, time: 164, waiting: false });
  });

  it('says so while the Cup is still finding its rivals, and keeps the line', () => {
    expect(linkLine(rec, cup, cup, true)).toMatchObject({ mountain: 'the Weekly Cup', waiting: true });
  });

  it('names a mountain, which never waits', () => {
    const l = linkLine(run(MOUNTAINS[1].seed), MOUNTAINS[1], MOUNTAINS[1], false);
    expect(l).toMatchObject({ mountain: MOUNTAINS[1].name });
    expect(l?.waiting).toBeUndefined();
  });

  it("shows only the rider for an earlier week's Cup", () => {
    expect(linkLine(run(cupMountain(LAST_WEEK).seed), null, MOUNTAINS[0], false)).toEqual({ name: 'Mila', score: 21000, mountain: '', daily: true });
  });

  it('says nothing once Ride would ride another mountain: picked by hand, or a Cup that could not be got ready', () => {
    expect(linkLine(rec, cup, MOUNTAINS[0], false)).toBeNull();
    expect(linkLine(run(MOUNTAINS[2].seed), MOUNTAINS[2], MOUNTAINS[0], false)).toBeNull();
  });

  it('gives a run that did not finish no time', () => {
    expect(linkLine(run(cup.seed, { distance: 2340 }), cup, cup, false)).toMatchObject({ distance: 2340, time: null });
  });
});

describe('the ride a link opens', () => {
  it("puts the friend's ghost in the Cup's field, on the week's own mood", () => {
    const rec = run(cup.seed, { chaos: cupChaos(WEEK) });
    const chaos = cupChaos(WEEK);
    const field = pickField({ pool: [], kind: 'daily', mood: chaos.mood, event: chaos.event, count: 5, anchor: 0, seed: chaos.seed, bestScore: 0, you: null, grudge: null, friend: { name: rec.name, score: rec.score, record: recordToString(rec) }, promised: null });
    expect(field.filter((p) => p.kind === 'friend').map((p) => p.name)).toEqual(['Mila']);
  });
});
