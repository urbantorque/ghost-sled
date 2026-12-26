import { describe, expect, it } from 'vitest';
import { ROSTER, riderByKey } from '../src/bot/roster';
import { GATES, LOSSES_FREE, gateOf, gateOn, groundOf, holderOf, rivalPace, sledWonFrom, slipsFor } from '../src/game/gates';
import { defaultSave, merge, type SaveData } from '../src/game/save';
import { TWELVE, duelOn, groundTime, lockText, mountainOpen, openFor, settleTwelve } from '../src/game/twelve';
import { nextMountain, openGate, openerOf, opensNext, unlockMark, UNLOCK_ORDER, type UnlockSave } from '../src/game/unlock';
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
    // (The short first run races nobody; the second is Bram's.)
    expect(duelOn(undefined, 0, every, 0)).toBeNull();
    expect(duelOn(undefined, 0, every, 1)).toMatchObject({ rider: { key: 'bram' } });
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

describe('a guard who keeps winning', () => {
  it('rides their own pace for the first three losses, then slips, and never quicker again', () => {
    const own = 120;
    const flat = rivalPace(own, 1.1, 0, 170);
    expect(flat).toEqual({ time: 132, pace: 1 / 1.1, lost: 0 });
    let was = flat.time;
    for (let losses = 0; losses < 12; losses++) {
      const p = rivalPace(own, 1.1, losses, 170);
      if (losses < LOSSES_FREE) expect(p.lost).toBe(0);
      else expect(p.lost).toBeGreaterThan(0);
      expect(p.time).toBeGreaterThanOrEqual(was);
      was = p.time;
    }
    // (By the seventh loss they finish behind your own best run here.)
    expect(rivalPace(own, 1.1, 6, 170).time).toBeGreaterThan(170);
  });

  it('gives nothing back to a player already quicker, or with no run to read', () => {
    expect(rivalPace(120, 1.1, 9, 125).lost).toBe(0);
    expect(rivalPace(120, 1.1, 9, null).lost).toBe(0);
  });

  it('loses the time in falls you can see, and none when there is nothing to lose', () => {
    expect(slipsFor(0)).toEqual({ n: 0, each: 0 });
    for (const lost of [0.6, 4, 9, 40]) {
      const s = slipsFor(lost);
      expect(s.n).toBeGreaterThanOrEqual(1);
      expect(s.n * s.each).toBeCloseTo(lost, 6);
    }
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
