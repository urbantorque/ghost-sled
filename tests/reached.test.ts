import { describe, expect, it } from 'vitest';
import { xpToPage } from '../src/game/almanac';
import { PICKER_ALL_RUN, UNSAID, shownMountains, SYSTEMS, dueNow, introOf, noteReached, reachAt, reachOf } from '../src/game/reached';
import { SAVE_KEY, SaveStore, defaultSave, type SaveData } from '../src/game/save';
import { sentences, slop, words } from '../scripts/playtest/r10-plain';

// Round 10 (W3): systems arrive when reached, each said once in one line. Since DECISIONS 512 there are few: medals open
// everything, so the Daily, The Twelve, the hours and the mirrors are named from run 3 and nothing else ever is.

const TODAY = '2026-11-29';
const NAMED_LATE = ['daily', 'twelve', 'hours', 'mirror'];

function save(runs: number, level = 0, over: Partial<SaveData> = {}): SaveData {
  const d = defaultSave('Rider');
  d.runs = runs;
  if (level > 0) d.rank = { xp: xpToPage(level), claimed: level };
  return Object.assign(d, over);
}

describe('what a screen may name', () => {
  it('names the Daily, The Twelve, the hours and the mirrors from run 3, and no other system on any run', () => {
    for (const run of [1, 2, 3, 10, 11, 30, 500]) {
      const r = reachAt(run);
      for (const s of SYSTEMS) expect(r[s], `${s} on run ${run}`).toBe(NAMED_LATE.includes(s) && run >= 3);
    }
  });

  it("reads the title's run as the runs done plus one", () => {
    expect(reachOf(save(0)).run).toBe(1);
    expect(reachOf(save(2)).daily).toBe(true);
    expect(reachOf(save(1)).daily).toBe(false);
  });
});

describe('each system said once', () => {
  it('says the Daily and The Twelve as run 3 is reached, and only what the save holds', () => {
    expect(dueNow(save(2, 1), TODAY)).toEqual(['daily', 'twelve']);
    // (The hours come with the first medals.)
    expect(dueNow(save(2, 2), TODAY)).toEqual(['daily', 'twelve', 'hours']);
    expect(dueNow(save(1, 3), TODAY)).toEqual([]);
  });

  it('marks what it said, so a second title says nothing, and no run brings more', () => {
    const d = save(2, 2);
    expect(noteReached(d, TODAY)).toHaveLength(3);
    expect(d.reached).toEqual(['daily', 'twelve', 'hours']);
    expect(noteReached(d, TODAY)).toEqual([]);
    for (d.runs of [10, 12, 20, 60]) expect(noteReached(d, TODAY), `run ${d.runs}`).toEqual([]);
  });

  it('never tells an old save what it already knows', () => {
    // (A save from before round 10, 50 runs in, has no list: everything named on the run before is read as said.)
    expect(dueNow(save(50, 30), TODAY)).toEqual([]);
    const d = save(50, 30);
    noteReached(d, TODAY);
    expect([...(d.reached ?? [])].sort()).toEqual([...NAMED_LATE].sort());
  });

  it('waits for a system the save does not hold yet, and says it once it opens', () => {
    const d = save(12, 1);
    noteReached(d, TODAY);
    expect(d.reached).not.toContain('hours');
    d.rank = { xp: xpToPage(2), claimed: 2 };
    expect(noteReached(d, TODAY)).toEqual(['hours']);
  });

  it('says each one in one plain line on its door', () => {
    const d = save(60, 40);
    d.flame = { last: TODAY, streak: 5, best: 5, ember: 1, days: 9 };
    for (const s of SYSTEMS) {
      const i = introOf(s, d);
      expect(i.line, s).toMatch(/^New: /);
      expect(['events', 'progress']).toContain(i.door);
      for (const se of sentences(i.line)) expect(words(se), i.line).toBeLessThanOrEqual(14);
      expect(slop(i.line).filter((h) => h.rule !== 'titleCase'), i.line).toEqual([]);
    }
  });
});

describe('the list in the save', () => {
  const store = (raw: unknown): SaveData => {
    const map = new Map<string, string>([[SAVE_KEY, JSON.stringify(raw)]]);
    return new SaveStore({ getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) } as unknown as Storage, 'x').data;
  };

  it('loads an old save with none written, and reads a list through its reader', () => {
    expect(store({ v: 1, name: 'Ilse', gifts: 30, runs: 4, best: {}, grudge: {}, missions: { active: [], cursor: 0, completed: 0 }, settings: {}, stats: {}, hints: {}, daily: {} }).reached).toBeUndefined();
    expect(store({ ...defaultSave('A'), reached: ['daily', 'daily', 7, '<b>', 'twelve', ''] }).reached).toEqual(['daily', 'twelve']);
  });
});

describe('the screens ask the reach', () => {
  it('names a level prize only once its system is named, and otherwise the level', async () => {
    const { prizeWords } = await import('../src/ui/deck/books');
    const album = { kind: 'feature', name: 'The Spirit Album' };
    expect(prizeWords(album, reachAt(2), true)).toBeNull();
    expect(prizeWords(album, reachAt(60), true)).toBeNull();
    expect(prizeWords({ kind: 'gate', name: 'A second power-up' }, reachAt(1), true)).toBe('a second power-up each run');
    expect(prizeWords({ kind: 'charm', name: 'Power-up: Ghost Grapple' }, reachAt(1))).toBe('The Ghost Grapple power-up');
  });

  it("keeps The Twelve and the ladder off the title's words before their runs", async () => {
    const { lockWords, placeWords } = await import('../src/ui/title');
    // (Round 10, wave B, DECISIONS 425: Lanternfall's lock names its level too.)
    const lf = { unlockText: 'Win 12 more medals or beat 11 more of The Twelve to unlock' };
    expect(lockWords(lf, reachAt(2))).toBe('Opens later in the game');
    expect(lockWords(lf, reachAt(3))).toBe('Win 12 more medals or beat 11 more of The Twelve to unlock');
    expect(placeWords({ rank: 3, rankOf: 12 }, reachAt(5))).toBe('3rd\u00a0of\u00a012\u00a0here');
    // (Medals are the ladder: a place is a place, on every run.)
    expect(placeWords({ rank: 3, rankOf: 12 }, reachAt(60))).toBe('3rd\u00a0of\u00a012\u00a0here');
  });
});

describe('the first titles (the greenlight review: cut, do not add)', () => {
  const chip = (id: string, locked: boolean) => ({ id, locked });
  const order = [chip('pinecrest', false), chip('frostfang', false), chip('gablefall', true), chip('ember', true), chip('sakura', true)];

  it('show the mountains open and the next to open, then all of them', () => {
    expect(shownMountains(order, 2, 'pinecrest').map((c) => c.id)).toEqual(['pinecrest', 'frostfang', 'gablefall']);
    expect(shownMountains(order, PICKER_ALL_RUN, 'pinecrest')).toHaveLength(order.length);
    expect(shownMountains(order, Number.POSITIVE_INFINITY, 'pinecrest')).toHaveLength(order.length);
  });

  it('never hide the one picked, and keep the order', () => {
    expect(shownMountains(order, 2, 'sakura').map((c) => c.id)).toEqual(['pinecrest', 'frostfang', 'gablefall', 'sakura']);
  });

  it('say only what there is to ride: a count of what you have is named in its room, with no line', () => {
    for (const s of UNSAID) expect(SYSTEMS).toContain(s);
    for (const s of ['daily', 'twelve', 'cup', 'trial', 'longNight'] as const) expect(UNSAID).not.toContain(s);
  });
});
