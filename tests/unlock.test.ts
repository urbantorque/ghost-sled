import { describe, expect, it } from 'vitest';
import { ROSTER, riderByKey } from '../src/bot/roster';
import { GATES, gateOf, gateOn, groundOf, guardLead, holderOf, lineOf, sledWonFrom } from '../src/game/gates';
import { courseFor } from '../src/sim/course';
import { defaultSave, merge, type SaveData } from '../src/game/save';
import { TWELVE, duelOn, groundTime, lockText, mountainOpen, openFor, settleTwelve } from '../src/game/twelve';
import { nextMountain, openGate, openerOf, opensNext, startsAt, unlockMark, UNLOCK_ORDER, type UnlockSave } from '../src/game/unlock';
import { MOUNTAINS } from '../src/sim/mountains';
import { SLEDS } from '../src/sim/sleds';

// DECISIONS 517: a rider guards each mountain, and beating them opens the next. Everything open before that stays open.

const parseSave = (json: string, name: string): SaveData => merge(defaultSave(name), JSON.parse(json) as Partial<SaveData>, '2026-12-26');
const open = (d: UnlockSave): string[] => UNLOCK_ORDER.filter((m) => mountainOpen(d, m)).map((m) => m.id);
const best = (time: number) => ({ score: 1, distance: 4560, record: '', time });
/** A save from before the gates. */
const old = (over: Partial<SaveData>): string => {
  const d = { ...defaultSave('Old'), ...over } as Partial<SaveData>;
  delete d.gates;
  delete d.opened;
  if (over.opened !== undefined) d.opened = over.opened;
  return JSON.stringify(d);
};

describe('where a visit starts', () => {
  it('is the mountain just won, until it has been ridden, and otherwise the one last picked', () => {
    const d = defaultSave('You');
    expect(startsAt(d, 'pinecrest')).toBe('pinecrest');
    openGate(d, 'pinecrest');
    const next = opensNext('pinecrest')!.id;
    expect(startsAt(d, 'pinecrest')).toBe(next);
    expect(startsAt(d, next)).toBe(next);
    d.best[next] = best(120) as SaveData['best'][string];
    expect(startsAt(d, 'pinecrest')).toBe('pinecrest');
    expect(startsAt(d, 'lanternfall')).toBe('lanternfall');
  });
});

describe('the seven guards', () => {
  it('stand one on every mountain but the finale, in the order they open, and are of The Twelve', () => {
    expect(GATES.map((g) => g.on)).toEqual(UNLOCK_ORDER.map((m) => m.id));
    for (const g of GATES) expect(ROSTER.map((r) => r.key), g.rider).toContain(g.rider);
    expect(TWELVE.slice(0, 7).map((r) => r.key)).toEqual(GATES.map((g) => g.rider));
  });

  // (Two riders share the key 'wren'. Gablefall's came back for the Old Run's, who then had no ride there to race, and
  // Sakura could never have opened.)
  it('each has a finished ride on the ground they guard, so every gate can be raced', () => {
    for (const g of GATES) {
      const r = riderByKey(g.rider)!;
      expect(ROSTER).toContain(r);
      expect(MOUNTAINS[groundOf(r)].id).toBe(g.on);
      expect(groundTime(r), `${r.name} on ${g.on}`).not.toBeNull();
    }
  });

  it('hand over the five sleds nobody starts with, each once', () => {
    const won = GATES.map((g) => sledWonFrom(g.rider)).filter((s): s is number => s !== null);
    expect([...won].sort()).toEqual(SLEDS.slice(1).map((_, i) => i + 1));
    for (const s of won) expect(holderOf(s)?.rider.sled).toBe(s);
    expect(holderOf(0)).toBeNull();
  });

  it('are who a run there is against until they fall, whoever else is next', () => {
    const every = (): boolean => true;
    for (const g of GATES) expect(duelOn({ beaten: [] }, MOUNTAINS.findIndex((m) => m.id === g.on), every)).toMatchObject({ kind: 'duel', rider: { key: g.rider } });
    expect(duelOn(undefined, 0, every)).toMatchObject({ rider: { key: 'bram' } });
  });
});

describe('a gate', () => {
  it('opens the next mountain when its guard falls, one at a time down the whole way, and never the finale', () => {
    const d: UnlockSave = { ghostsPassed: 0, gates: 1 };
    expect(open(d)).toEqual(['pinecrest']);
    for (let i = 0; i < GATES.length; i++) {
      expect(nextMountain(d)?.from.id ?? null).toBe(i < UNLOCK_ORDER.length - 1 ? UNLOCK_ORDER[i].id : null);
      openFor(d, riderByKey(GATES[i].rider));
      expect(open(d)).toHaveLength(Math.min(i + 2, UNLOCK_ORDER.length));
    }
    expect(mountainOpen(d, MOUNTAINS.find((m) => m.finale)!)).toBe(false);
  });

  it('is not opened by ghosts passed, by a rider who guards none, or by losing', () => {
    const d: UnlockSave = { ghostsPassed: 400, gates: 1 };
    openFor(d, riderByKey('juno'));
    openFor(d, null);
    expect(open(d)).toEqual(['pinecrest']);
    const out = settleTwelve({ beaten: [] }, { kind: 'duel', rider: riderByKey('bram')! }, { time: 150, distance: 4500 }, new Map([['Bram Oakhollow', { time: 140, distance: 4500 }]]));
    expect(out).toMatchObject({ fell: null, lost: true });
  });

  it('beaten out of turn never closes one already open', () => {
    const d: UnlockSave = { ghostsPassed: 0, gates: 1 };
    openGate(d, 'ember');
    expect(open(d)).toHaveLength(5);
    openGate(d, 'pinecrest');
    expect(open(d)).toHaveLength(5);
  });

  it('is named on every lock but the first and the finale, by who and where', () => {
    expect(UNLOCK_ORDER.map((m) => openerOf(m)?.id ?? null)).toEqual([null, 'pinecrest', 'frostfang', 'gablefall', 'ember', 'oldrun', 'sakura']);
    expect(openerOf({ id: 'lanternfall' })).toBeNull();
    expect(opensNext('gullhaven')).toBeNull();
    const fresh = defaultSave('Ada');
    expect(lockText(fresh, MOUNTAINS[1])).toBe('Beat Bram on Pinecrest to unlock');
    expect(lockText(fresh, MOUNTAINS.find((m) => m.id === 'sakura')!)).toBe('Beat Old Wren on Old Run to unlock');
  });
});

describe('a guard races you, not the clock', () => {
  it('goes into the last stretch in front of you, and a step further back each time they beat you', () => {
    expect(guardLead(0)).toBeGreaterThan(0);
    for (let losses = 0; losses < 9; losses++) expect(guardLead(losses + 1)).toBeLessThan(guardLead(losses));
    // (Behind you by the third race: nobody is stuck.)
    expect(guardLead(2)).toBeLessThan(0);
    expect(guardLead(8)).toBeLessThan(-40);
    // (The first guard is met by somebody who has never held the sled: Bram starts five steps down.)
    expect(guardLead(0, 'bram')).toBe(guardLead(5));
    expect(guardLead(0, 'pip')).toBe(guardLead(0));
  });

  it('ends short of the town on every guarded mountain, and only against its guard', () => {
    for (const g of GATES) {
      const m = MOUNTAINS.find((x) => x.id === g.on)!;
      expect(g.line).toBeLessThan(courseFor(m.seed, false).stages.length - 1);
      expect(lineOf(g.on, g.rider)).toBe(g.line);
    }
    expect(lineOf('pinecrest', 'pip')).toBeNull();
    expect(lineOf('lanternfall', 'bram')).toBeNull();
    expect(gateOf('bram')?.on).toBe('pinecrest');
    expect(gateOn('lanternfall')).toBeNull();
  });
});

describe('the save', () => {
  it('from before the gates keeps every mountain its finishes and its ghosts had opened', () => {
    const slow = parseSave(old({ runs: 3, best: { pinecrest: best(300), frostfang: best(290) } }), 'x');
    expect(open(slow)).toEqual(['pinecrest', 'frostfang', 'gablefall']);
    const quick = parseSave(old({ runs: 9, ghostsPassed: 25, best: { pinecrest: best(130) } }), 'x');
    expect(open(quick)).toHaveLength(6);
    // (A best that never reached the line opened nothing.)
    const fell = parseSave(old({ runs: 1, best: { pinecrest: { score: 1, distance: 900, record: '' } } }), 'x');
    expect(open(fell)).toEqual(['pinecrest']);
    // (Read once: loaded again it says the same, and its ghosts open nothing more.)
    const again = parseSave(JSON.stringify({ ...quick, ghostsPassed: 90 }), 'x');
    expect(open(again)).toEqual(open(quick));
  });

  it('from before the gates keeps the sleds it bought, and is given those of the riders it had beaten', () => {
    const d = parseSave(old({ runs: 9, ownedSleds: [0, 4], twelve: { beaten: ['bram', 'juno'] } }), 'x');
    expect([...d.ownedSleds].sort()).toEqual([0, 2, 4]);
  });

  it('keeps the mark and the losses across a save and a load, and reads broken ones as none', () => {
    const d = defaultSave('Ada');
    openGate(d, 'pinecrest');
    d.losses = { pip: 4 };
    const back = parseSave(JSON.stringify(d), 'Ada');
    expect(open(back)).toEqual(['pinecrest', 'frostfang']);
    expect(unlockMark(back)).toBe(4);
    expect(back.losses).toEqual({ pip: 4 });
    for (const opened of [-4, 'all', null]) expect(open(parseSave(JSON.stringify({ ...defaultSave('Ada'), opened }), 'Ada'))).toEqual(['pinecrest']);
    expect(parseSave(JSON.stringify({ ...defaultSave('Ada'), losses: { nobody: 3, pip: 'many' } }), 'Ada').losses ?? {}).toEqual({});
  });
});
