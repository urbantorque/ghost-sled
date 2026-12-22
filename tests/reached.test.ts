import { describe, expect, it } from 'vitest';
import { xpToPage } from '../src/game/almanac';
import { PICKER_ALL_RUN, UNSAID, shownMountains, NAMED_FROM, SYSTEMS, ALL_NAMED, dueNow, introOf, noteReached, reachAt, reachOf } from '../src/game/reached';
import { SAVE_KEY, SaveStore, defaultSave, type SaveData } from '../src/game/save';
import { sentences, slop, words } from '../scripts/playtest/r10-plain';

// Round 10 (W3): systems arrive when reached. The first ten runs name only the word list's twelve terms; the Daily and
// The Twelve come on run 3; every later system waits for run 11 and then comes one a run, each said once in one line.

const TODAY = '2026-11-29';

function save(runs: number, level = 0, over: Partial<SaveData> = {}): SaveData {
  const d = defaultSave('Rider');
  d.runs = runs;
  if (level > 0) d.rank = { xp: xpToPage(level), claimed: level };
  return Object.assign(d, over);
}

describe('what a screen may name', () => {
  it('names none of the later systems in the first ten runs, and the Daily and The Twelve from run 3', () => {
    for (let run = 1; run <= 10; run++) {
      const r = reachAt(run);
      for (const s of SYSTEMS) if (!['daily', 'twelve', 'contracts'].includes(s)) expect(r[s], `${s} on run ${run}`).toBe(false);
      expect(r.daily).toBe(run >= 3);
      expect(r.twelve).toBe(run >= 3);
    }
  });

  it('from run 11 brings the later systems one run at a time, never more than two together', () => {
    const at = new Map<number, string[]>();
    for (const s of SYSTEMS) if (NAMED_FROM[s] >= 11) at.set(NAMED_FROM[s], [...(at.get(NAMED_FROM[s]) ?? []), s]);
    expect(Math.min(...at.keys())).toBe(11);
    // (The Cup, its league and the Trial beside it are one block; the streak and its spare day one.)
    for (const [run, list] of at) expect(list.length, `run ${run}: ${list.join(', ')}`).toBeLessThanOrEqual(3);
    expect(reachAt(30)).toEqual({ ...ALL_NAMED, run: 30 });
  });

  it("reads the title's run as the runs done plus one", () => {
    expect(reachOf(save(0)).run).toBe(1);
    expect(reachOf(save(2)).daily).toBe(true);
    expect(reachOf(save(1)).daily).toBe(false);
  });
});

describe('each system said once', () => {
  it('says the Daily, its goals and The Twelve as run 3 is reached, and only what the save holds', () => {
    // (Level 2 opens the goals; level 1 does not.)
    expect(dueNow(save(2, 2), TODAY)).toEqual(['daily', 'contracts', 'twelve']);
    expect(dueNow(save(2, 1), TODAY)).toEqual(['daily', 'twelve']);
    expect(dueNow(save(1, 3), TODAY)).toEqual([]);
  });

  it('marks what it said, so a second title says nothing', () => {
    const d = save(2, 2);
    expect(noteReached(d, TODAY)).toHaveLength(3);
    expect(d.reached).toEqual(['daily', 'contracts', 'twelve']);
    expect(noteReached(d, TODAY)).toEqual([]);
    d.runs = 10;
    expect(noteReached(d, TODAY)).toEqual(['ladder']);
  });

  it('never tells an old save what it already knows', () => {
    // (A save from before round 10, 50 runs in, has no list: everything named on the run before is read as said.)
    expect(dueNow(save(50, 30), TODAY)).toEqual([]);
    const d = save(50, 30);
    noteReached(d, TODAY);
    expect(d.reached?.length).toBeGreaterThan(5);
  });

  it('waits for a system the save does not hold yet, and says it once it opens', () => {
    const d = save(12, 2);
    noteReached(d, TODAY);
    expect(d.reached).not.toContain('album');
    d.rank = { xp: xpToPage(3), claimed: 3 };
    expect(noteReached(d, TODAY)).toEqual(['album']);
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
    expect(prizeWords(album, reachAt(12), true)).toBe('the album');
    expect(prizeWords({ kind: 'gate', name: 'A second power-up' }, reachAt(1), true)).toBe('a second power-up each run');
    expect(prizeWords({ kind: 'charm', name: 'Power-up: Ghost Grapple' }, reachAt(1))).toBe('The Ghost Grapple power-up');
  });

  it("keeps The Twelve and the ladder off the title's words before their runs", async () => {
    const { lockWords, placeWords } = await import('../src/ui/title');
    // (Round 10, wave B, DECISIONS 425: Lanternfall's lock names its level too.)
    const lf = { unlockText: 'Reach level 22 or beat 11 more of The Twelve to unlock' };
    expect(lockWords(lf, reachAt(2))).toBe('Opens later in the game');
    expect(lockWords(lf, reachAt(3))).toBe('Reach level 22 or beat 11 more of The Twelve to unlock');
    expect(placeWords({ rank: 3, rankOf: 12 }, reachAt(5))).toBe('3rd\u00a0of\u00a012\u00a0here');
    expect(placeWords({ rank: 3, rankOf: 12 }, reachAt(11))).toBe('3rd\u00a0of\u00a012\u00a0on its ladder');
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
