import { describe, expect, it } from 'vitest';
import { linkLine, readChallengeLink } from '../src/game/challenge';
import { dailyChaos } from '../src/game/dailyboard';
import { linkPlace } from '../src/game/today';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { MOUNTAINS, dailyMountain, mountainById } from '../src/sim/mountains';
import { type RunRecord, recordToString } from '../src/sim/replay';

// A friend's link opens the course their run was ridden on, or says nothing about a course at all: a
// ghost on the wrong course is the one thing it must never do. Today's Race lasts its day, on a hill
// with a name (DECISIONS 520): a run of it opens today's race today, and the same hill as an ordinary race after that.

const TODAY = '2026-11-06';
const YESTERDAY = '2026-11-05';

const daily = dailyMountain(TODAY);
const named = [...MOUNTAINS];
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

  it("opens today's race", () => {
    expect(place(opened(dayRun(TODAY)))).toBe(daily);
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
  const rec = run(MOUNTAINS[1].seed);

  it('names a mountain, which never waits', () => {
    const l = linkLine(run(MOUNTAINS[1].seed), MOUNTAINS[1], MOUNTAINS[1]);
    expect(l).toMatchObject({ mountain: MOUNTAINS[1].name });
    expect(l?.waiting).toBeUndefined();
  });

  it('says nothing once Ride would ride another mountain: picked by hand', () => {
    expect(linkLine(rec, MOUNTAINS[1], MOUNTAINS[0])).toBeNull();
    expect(linkLine(run(MOUNTAINS[2].seed), MOUNTAINS[2], MOUNTAINS[0])).toBeNull();
  });

  it('gives a run that did not finish no time', () => {
    expect(linkLine(run(MOUNTAINS[1].seed, { distance: 2340 }), MOUNTAINS[1], MOUNTAINS[1])).toMatchObject({ distance: 2340, time: null });
  });
});
