import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dailyChaos, ofDay } from '../src/game/dailyboard';
import { runGoal, runGoalWords } from '../src/game/goals';
import { defaultSave } from '../src/game/save';
import { type FriendRun, SQUARES, SquareLog, TRIES, bestTry, dayTimes, friendToBeat, hoursLeft, keepFriend, loadToday, rollDay, settleTry, squareText, todayAim, todayView, topHalf, triesLeft, useTry } from '../src/game/today';
import { NARROW, NONE, WIDE } from '../src/sim/ghosttracks';
import { DAY_HILLS, dailyMountain, mountainById } from '../src/sim/mountains';
import { recordFromString } from '../src/sim/replay';
import { todayGo, todayLine, todayPill } from '../src/ui/todayui';

// Today's Race (DECISIONS 520): one hill and one sled for everyone, three tries, a time to beat, and a friend's link.

const DAY = '2026-12-24';
const NEXT = '2026-12-25';
const race = dailyMountain(DAY);
const keyOf = (n: number): string => new Date(Date.UTC(2026, 11, 1) + n * 86400000).toISOString().slice(0, 10);
const save = () => defaultSave('Ada');
const TIMES = [110, 114, 118, 121, 125, 129, 133, 137, 141, 146, 152, 160];
const friend = (name: string, time: number, key = `daily:${DAY}`): FriendRun => ({ key, name, time, record: `r-${name}` });
const at = (d: ReturnType<typeof save>, hour = 10) => todayView(d, race, TIMES, new Date(`${DAY}T${String(hour).padStart(2, '0')}:00:00Z`));
const ridden = (d: ReturnType<typeof save>, time: number | null, squares = 'nnnwwwfwnn') => {
  const k = useTry(d, DAY);
  settleTry(d, DAY, k, time, squares, TIMES);
};

describe("the day's hill and sled", () => {
  it('is a named mountain and one of the six sleds, the same for everyone, and never the same hill two days running', () => {
    let last = '';
    for (let n = 0; n < 200; n++) {
      const m = dailyMountain(keyOf(n));
      expect(dailyMountain(keyOf(n))).toEqual(m);
      expect(DAY_HILLS).toContain(m.hill);
      expect(m.seed).toBe(mountainById(m.hill)!.seed);
      expect(m.sled).toBeGreaterThanOrEqual(0);
      expect(m.sled).toBeLessThan(6);
      expect(m.hill, keyOf(n)).not.toBe(last);
      last = m.hill;
    }
  });

  it('goes to every hill and lends every sled', () => {
    const days = Array.from({ length: 60 }, (_, n) => dailyMountain(keyOf(n)));
    expect(new Set(days.map((m) => m.hill)).size).toBe(DAY_HILLS.length);
    expect(new Set(days.map((m) => m.sled)).size).toBe(6);
  });

  it('has twelve stored riders for every hill and sled, all on that sled, that hill and in clear weather', () => {
    const dir = new URL('../src/data/today/', import.meta.url);
    expect(readdirSync(dir).filter((f) => f.endsWith('.json'))).toHaveLength(DAY_HILLS.length * 6);
    for (const hill of DAY_HILLS)
      for (let sled = 0; sled < 6; sled++) {
        const file = new URL(`${hill}-${sled}.json`, dir);
        expect(existsSync(file), `${hill}-${sled}`).toBe(true);
        const p = JSON.parse(readFileSync(file, 'utf8')) as { ghosts: { name: string; sled: number; finishTick: number; record: string }[] };
        expect(p.ghosts, `${hill}-${sled}`).toHaveLength(12);
        expect(new Set(p.ghosts.map((g) => g.name)).size).toBe(12);
        for (const g of p.ghosts) {
          const r = recordFromString(g.record);
          expect([r.seed, r.sled, r.chaos.mood, r.chaos.event]).toEqual([mountainById(hill)!.seed, sled, 0, 0]);
          expect(g.finishTick).toBeGreaterThan(0);
        }
      }
  });

  it("knows a run of the day's race from any other run of the hill", () => {
    const rec = { seed: race.seed, sled: race.sled, chaos: dailyChaos(DAY) };
    expect(ofDay(rec, DAY)).toBe(true);
    expect(ofDay(rec, NEXT)).toBe(false);
    expect(ofDay({ ...rec, sled: (race.sled + 1) % 6 }, DAY)).toBe(false);
  });
});

describe('the three tries', () => {
  it('are three, each used from when it counts, and a page closed half way down has used one', () => {
    const d = save();
    expect(triesLeft(d, DAY)).toBe(TRIES);
    expect(useTry(d, DAY)).toBe(0);
    expect(triesLeft(d, DAY)).toBe(2);
    expect(at(d)).toMatchObject({ tries: [0], left: 2, best: null });
    ridden(d, 131.2);
    ridden(d, null);
    expect(at(d)).toMatchObject({ tries: [0, 131.2, 0], left: 0, best: 131.2 });
    expect(useTry(d, DAY)).toBe(-1);
    expect(bestTry(d.today)).toBe(131.2);
  });

  it("keep the quickest one's squares and how many of the day's ghosts it beats", () => {
    const d = save();
    ridden(d, 131.2, 'wwwwwwwwww');
    ridden(d, 119.5, 'nnnnnnnnnn');
    ridden(d, 140, 'ffffffffff');
    expect(at(d)).toMatchObject({ squares: 'nnnnnnnnnn', best: 119.5, beat: 9, of: 12 });
  });

  it('are new at midnight, and yesterday is said once and only while it was yesterday', () => {
    const d = save();
    ridden(d, 131.2);
    rollDay(d, NEXT);
    const v = todayView(d, dailyMountain(NEXT), TIMES, new Date(`${NEXT}T01:00:00Z`));
    expect(v).toMatchObject({ tries: [], left: 3, before: { day: DAY, time: 131.2, beat: 6, of: 12 } });
    rollDay(d, '2026-12-26');
    expect(todayView(d, dailyMountain('2026-12-26'), TIMES, new Date('2026-12-26T01:00:00Z')).before).toBeNull();
  });

  it('are read back from a save, and nonsense in one is dropped', () => {
    const d = save();
    loadToday(d, { today: { day: DAY, tries: [131.2, -4, 'x', 9], squares: 'nnnwwwfwnn', beat: 6, of: 12 }, friends: [friend('Mara', 112.6), { key: 3 }] }, DAY, () => true);
    expect(d.today).toEqual({ day: DAY, tries: [131.2, 0, 0], squares: 'nnnwwwfwnn', beat: 6, of: 12 });
    expect(d.friends).toHaveLength(1);
    loadToday(d, { today: { day: 'soon', tries: 3 }, dayBefore: 7, friends: 'all' }, DAY, () => true);
    expect([d.today, d.dayBefore, d.friends]).toEqual([undefined, undefined, undefined]);
  });

  it('start again at the hour everywhere at once', () => {
    expect(hoursLeft(new Date(`${DAY}T00:10:00Z`))).toBe(24);
    expect(hoursLeft(new Date(`${DAY}T23:50:00Z`))).toBe(1);
  });
});

describe('the times to beat', () => {
  it('say where the quicker half of the ghosts starts', () => {
    expect(topHalf(TIMES)).toBe(129);
    expect(topHalf([])).toBeNull();
    expect(dayTimes([{ finishTick: 7200 }, { finishTick: null }, { finishTick: 6600 }] as never)).toEqual([110, 120]);
  });

  it('put the friend just ahead first, then the top half, then your own best', () => {
    const d = save();
    keepFriend(d, friend('Mara', 112.6));
    keepFriend(d, friend('Pat', 127));
    expect(todayAim(at(d))).toMatchObject({ kind: 'friend', name: 'Pat', gap: null });
    ridden(d, 120);
    expect(friendToBeat(d, `daily:${DAY}`, 120)?.name).toBe('Mara');
    const aim = todayAim(at(d));
    expect(aim).toMatchObject({ kind: 'friend', name: 'Mara' });
    expect(aim && 'gap' in aim ? aim.gap : 0).toBeCloseTo(7.4);
    d.friends = [];
    expect(todayAim(at(d))).toEqual({ kind: 'best', time: 120 });
    const slow = save();
    ridden(slow, 150);
    expect(todayAim(at(slow))).toMatchObject({ kind: 'half', time: 129, gap: 21 });
  });

  it("keep one run a friend a place, and drop a day's with its day", () => {
    const d = save();
    keepFriend(d, friend('Mara', 112.6));
    keepFriend(d, friend('Mara', 111));
    keepFriend(d, friend('Mara', 130, 'ember'));
    expect(d.friends?.map((f) => [f.key, f.time])).toEqual([[`daily:${DAY}`, 111], ['ember', 130]]);
    rollDay(d, NEXT);
    expect(d.friends?.map((f) => f.key)).toEqual(['ember']);
  });
});

describe('what the screens say', () => {
  it('names the try and what it is for, then Share, and with nothing to send goes back', () => {
    const d = save();
    expect(todayGo(at(d))).toMatchObject({ does: 'ride', verb: 'Ride' });
    ridden(d, 132);
    expect(todayGo(at(d))).toMatchObject({ does: 'ride', verb: 'Second Try' });
    expect(todayGo(at(d)).why.replace(/\u00A0/g, ' ')).toBe('3.0 s to the top half');
    keepFriend(d, friend('Mara', 130.4));
    ridden(d, null);
    expect(todayGo(at(d)).verb).toBe('Last Try');
    expect(todayGo(at(d)).why.replace(/\u00A0/g, ' ')).toBe('1.6 s to beat Mara');
    expect(todayPill(at(d)).text.replace(/\u00A0/g, ' ')).toBe('Today\u2019s Race: Mara beat you by 1.6 s');
    ridden(d, null);
    expect(todayGo(at(d))).toMatchObject({ does: 'share', verb: 'Share' });
    const none = save();
    for (let k = 0; k < 3; k++) ridden(none, null);
    expect(todayGo(at(none))).toMatchObject({ does: 'home', verb: 'Mountains' });
  });

  it('says on every mountain what is left of the day, and when the next one comes', () => {
    const d = save();
    const pill = (h = 10): string => todayPill(at(d, h)).text.replace(/\u00A0/g, ' ');
    expect(pill()).toMatch(/^Today\u2019s Race: /);
    ridden(d, 132);
    expect(pill()).toBe('Today\u2019s Race: 2 tries left');
    ridden(d, null);
    expect(pill()).toBe('Today\u2019s Race: 1 try left');
    ridden(d, null);
    expect(pill()).toBe('New hill in 14 hours');
  });

  it('counts the hours in plain words', () => {
    expect(todayLine(at(save(), 23))).toMatch(/New hill in 1\u00A0hour\.$/);
    expect(todayLine(at(save(), 10))).toMatch(/New hill in 14\u00A0hours\.$/);
  });

  it("says on a mountain who beat you there, by how much, while they are ahead", () => {
    const base = { key: 'ember', mi: 2, day: DAY, board: null, duel: null, final: false, called: null, rematch: null, grudge: null };
    expect(runGoalWords(runGoal(save(), { ...base, friend: 'Mara', friendBy: 1.62 })!)?.replace(/\u00A0/g, ' ')).toBe('Mara beat you by 1.6 s');
    expect(runGoalWords(runGoal(save(), { ...base, friend: 'Mara', friendBy: null })!)).toBe('Beat Mara here');
  });
});

describe('the ten squares', () => {
  it('are the ride in tenths: the narrow track, the wide one or open snow, and a fall over both', () => {
    const log = new SquareLog(1000);
    const step = (z: number, track: number, fall = 0) => log.step({ s: { z, fall, crashed: false, grounded: true }, onTrack: track, steerTick: 4 } as never);
    for (let z = 0; z < 1000; z += 2) step(z, z < 300 ? NARROW : z < 600 ? WIDE : NONE, z === 750 ? 1 : 0);
    expect(log.toString()).toBe('nnnwwwwfww');
    expect(log.toString()).toHaveLength(SQUARES);
    expect(log.ridden).toBe(true);
    expect([...squareText('nwf')]).toHaveLength(3);
  });
});
