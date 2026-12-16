import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { courseFor } from '../src/sim/course';
import { COLLAPSE_SHARE, S1, fallPace, momentPlays, rollForVariant } from '../src/sim/moments';
import { MOUNTAINS } from '../src/sim/mountains';
import { isWindowRecord, recordFromString, replayRecord } from '../src/sim/replay';
import { Sim } from '../src/sim/sim';

// Round 12, f2 (notes/r12-f2.md, DECISIONS 454, milestone 4's S1): the set pieces' odds on a run inside the window, S0's
// lab-tested tunes. A run without the window rides round 11's plays, the very same objects.

const TUNED = new Set(['crevasse', 'cindergate', 'firstflame', 'labyrinth', 'lighthouse', 'seastacks']);

describe("round 12: S1's odds, inside the window", () => {
  it('a window run rides S1, a run without it round 11\'s plays, the same objects; untuned pieces are shared', () => {
    for (const m of MOUNTAINS) {
      const c = courseFor(m.seed);
      for (let v = 0; v < 3; v++) {
        const roll = rollForVariant(c, { mood: 0, event: 0, seed: 0x5eed + v }, v);
        const old = momentPlays(c, roll);
        const win = momentPlays(c, roll, true);
        expect(new Sim({ seed: m.seed, chaos: roll, sled: 0 }).plays).toBe(old);
        expect(new Sim({ seed: m.seed, chaos: roll, sled: 0, mech: { lines: true }, window: true }).plays).toBe(win);
        expect(win.length).toBe(old.length);
        win.forEach((p, i) => (TUNED.has(p.key) ? expect(p).not.toBe(old[i]) : expect(p).toBe(old[i])));
      }
    }
  });

  it('each tuned piece moves as S1 says, and nothing else on it', () => {
    const at = (id: string, key: string, variant: string): { old: any; win: any } => {
      const m = MOUNTAINS.find((q) => q.id === id)!;
      const c = courseFor(m.seed);
      for (let v = 0; v < 3; v++) {
        const roll = rollForVariant(c, { mood: 0, event: 0, seed: 0x77 }, v);
        const i = momentPlays(c, roll).findIndex((p) => p.key === key && p.variantKey === variant);
        if (i >= 0) return { old: momentPlays(c, roll)[i], win: momentPlays(c, roll, true)[i] };
      }
      throw new Error(`${key}:${variant}`);
    };
    for (const v of ['near', 'far', 'pair']) {
      const { old, win } = at('frostfang', 'crevasse', v);
      win.cars.forEach((car: any, i: number) => expect(car.pace).toBeCloseTo(old.cars[i].pace + S1.crevasse, 9));
      expect(win.pace).toBe(win.cars[0].pace);
    }
    expect(at('ember', 'cindergate', 'even').win.pace).toBeCloseTo(at('ember', 'cindergate', 'even').old.pace + 1, 9);
    expect(at('ember', 'cindergate', 'early').win.pace).toBeCloseTo(at('ember', 'cindergate', 'early').old.pace + 0.5, 9);
    const fl = at('lanternfall', 'firstflame', 'still');
    expect(fl.win.flameTicks).toBe(Math.round(fl.old.flameTicks * 0.855));
    const lab = at('oldrun', 'labyrinth', 'even');
    expect(lab.win.need).toBe(Math.round(lab.old.need * 0.94));
    const lh = at('gullhaven', 'lighthouse', 'sweep');
    expect(lh.win.gates[0].hw).toBe(S1.beamFirst);
    expect(lh.win.gates.slice(1)).toEqual(lh.old.gates.slice(1));
    expect(at('gullhaven', 'lighthouse', 'narrow').win.gates[0].hw).toBe(S1.beamFirstNarrow);
    const st = at('gullhaven', 'seastacks', 'wide');
    expect(st.win.targets[0].hw).toBe(S1.stacksFirst);
    expect(st.win.targets.slice(1)).toEqual(st.old.targets.slice(1));
    // The Serac Gate's fall: the sled's own speed onto the span inside the window, 0.86 of it without.
    const sg = at('frostfang', 'seracgate', 'chase').old;
    expect(fallPace(sg, 40)).toBeCloseTo(Math.max(sg.pace, COLLAPSE_SHARE * 40), 9);
    expect(fallPace(sg, 40, S1.share)).toBeCloseTo(Math.max(sg.pace, 40), 9);
  });

  it("Frostfang's two pool records the lab's s1 left short (Yuki Snowfield, Freya Drift) replay as ridden: old records keep old rules", () => {
    // (Round 12, p1: F3 made the bundled pools again on the window; these two are round 11's records, kept byte for byte
    // in tests/fixtures/pools-r11.)
    const pool = JSON.parse(readFileSync(join(__dirname, 'fixtures/pools-r11/frostfang.json'), 'utf8'));
    const list: { name: string; finishTick: number; record: string }[] = Array.isArray(pool) ? pool : pool.ghosts;
    for (const name of ['Yuki Snowfield', 'Freya Drift']) {
      const g = list.find((q) => q.name === name)!;
      expect(isWindowRecord(g.record)).toBe(false);
      let finish = -1;
      const sim = replayRecord(recordFromString(g.record), (s) => {
        for (const e of s.events) if (e.type === 'finish') finish = e.tick;
      });
      expect(sim.w).toBe(false);
      expect(finish, name).toBe(g.finishTick);
    }
  });
});
