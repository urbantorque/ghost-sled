import { describe, expect, it } from 'vitest';
import { EIGHT_FROM, EIGHT_START, EIGHT_TURN, FIVE_TURN, MEASURES, trialFor, trialMountainId, weekIndex } from '../src/game/trial';
import { LEGS, startNight } from '../src/game/modes';
import { ALL_EVENTS, ChaosEvent, Mood, eventAllowed, rollChaos, withEvents } from '../src/sim/chaos';
import { MOUNTAINS } from '../src/sim/mountains';

// Round 9, the game making room for eight mountains (notes/r9-ground.md section 10), while the five's weeks, nights and
// rolls stay what they were until all three new mountains are registered and the main lane sets the week.

const registered = (id: string): boolean => MOUNTAINS.some((m) => m.id === id);

describe('the Trials turn', () => {
  it('turns over the five as before every week before EIGHT_FROM', () => {
    const until = EIGHT_FROM === null ? weekIndex('2032-W52') : weekIndex(EIGHT_FROM) - 1;
    for (let i = weekIndex('2026-W01'); i <= until; i++) expect(trialMountainId(i)).toBe(FIVE_TURN[(((i * 2) % 5) + 5) % 5]);
  });

  it('turns over all eight from EIGHT_FROM, every one of them registered, never the same two weeks running', () => {
    // Three a week steps through all eight.
    const seen = new Set<string>();
    for (let k = 0; k < 8; k++) seen.add(EIGHT_TURN[(k * 3 + EIGHT_START) % 8]);
    expect(seen.size).toBe(8);
    expect(EIGHT_TURN.slice(0, 5)).toEqual(FIVE_TURN);
    if (EIGHT_FROM === null) return;
    for (const id of EIGHT_TURN) expect(registered(id), id).toBe(true);
    const from = weekIndex(EIGHT_FROM);
    for (let i = from - 2; i < from + 60; i++) expect(trialMountainId(i + 1), `week ${i + 1}`).not.toBe(trialMountainId(i));
    // (Its first week's Trial is named: every mountain the turn reaches has its words.)
    expect(trialFor(EIGHT_FROM).name).not.toMatch(/undefined/);
  });
});

// Round 12 (r1): EIGHT_FROM and EIGHT_START are arguments, today's by default, so the turn holds for whatever pair is
// set: today's, R0's example ('2026-W53' with 5, which failed tests/trials.test.ts's four-week
// measure check in 16 of 37 windows when set as the constants), and others.
const PAIRS: ReadonlyArray<[string, number]> = [[EIGHT_FROM ?? '2026-W52', EIGHT_START], ['2026-W53', 5], ['2027-W02', 6], ['2027-W27', 7]];
const weekAt = (i: number): string => {
  // (The ISO week whose index is i: walk from a known week.)
  const base = weekIndex('2026-W01');
  const y = 2026 + Math.floor((i - base) / 53);
  for (let yy = y - 1; yy <= y + 1; yy++) for (let w = 1; w <= 53; w++) {
    const k = `${yy}-W${String(w).padStart(2, '0')}`;
    if (weekIndex(k) === i) return k;
  }
  throw new Error(`no week ${i}`);
};

// DECISIONS 496: the switch is published, so the weeks around it are fixed: a Trial ridden or linked keeps its mountain.
describe('the Trials turn, as published', () => {
  it('rides the five to 2026-W51, then the eight from Gablefall on', () => {
    const at = ['2026-W48', '2026-W49', '2026-W50', '2026-W51', '2026-W52', '2026-W53', '2027-W01', '2027-W02', '2027-W03', '2027-W04', '2027-W05', '2027-W06', '2027-W07'];
    const was = at.slice(0, 4).map((w) => trialFor(w, null).mountain);
    expect(at.map((w) => trialFor(w).mountain)).toEqual([...was, 'gablefall', 'pinecrest', 'sakura', 'oldrun', 'frostfang', 'lanternfall', 'gullhaven', 'ember', 'gablefall']);
    expect(was[3]).toBe('lanternfall');
  });

  it('never brings the Old Run, which has no landings, to a perfect-landing week', () => {
    const from = weekIndex('2026-W52');
    for (let i = from; i < from + 208; i++) if (trialMountainId(i) === 'oldrun') expect(MEASURES[i % 4], `week ${i}`).not.toBe('perfects');
  });
});

describe('the Trials turn, for any EIGHT_FROM and EIGHT_START', () => {
  for (const [from, start] of PAIRS) {
    it(`${from} from ${start}: the five before it, the eight from it, never the same mountain two weeks running`, () => {
      const at = weekIndex(from);
      for (let i = at - 30; i < at; i++) expect(trialMountainId(i, from, start)).toBe(FIVE_TURN[(((i * 2) % 5) + 5) % 5]);
      const seen = new Set<string>();
      for (let i = at; i < at + 8; i++) seen.add(trialMountainId(i, from, start));
      expect(seen.size).toBe(8);
      for (let i = at - 2; i < at + 60; i++) expect(trialMountainId(i + 1, from, start), `week ${i + 1}`).not.toBe(trialMountainId(i, from, start));
    });

    it(`${from} from ${start}: the measure turns every four weeks, the Old Run's perfect-landing week a style week`, () => {
      const at = weekIndex(from);
      for (let i = at - 4; i < at + 40; i++) {
        const t = trialFor(weekAt(i), from, start);
        const due = MEASURES[((i % 4) + 4) % 4];
        expect(t.measure, t.week).toBe(t.mountain === 'oldrun' && due === 'perfects' ? 'score' : due);
        expect(t.name, t.week).not.toMatch(/undefined/);
      }
    });
  }

  it('by default is the constants, and a null first week keeps the five for good', () => {
    for (let i = weekIndex('2026-W01'); i < weekIndex('2026-W01') + 200; i++) {
      expect(trialMountainId(i)).toBe(trialMountainId(i, EIGHT_FROM, EIGHT_START));
      expect(trialMountainId(i, null)).toBe(FIVE_TURN[(((i * 2) % 5) + 5) % 5]);
    }
    expect(trialFor('2027-W12')).toEqual(trialFor('2027-W12', EIGHT_FROM, EIGHT_START));
  });
});

describe("the Long Night's legs", () => {
  it('are the five and the five mirrored until all three new mountains are registered', () => {
    const all = ['oldrun', 'gullhaven', 'gablefall'].every(registered);
    const order = all ? ['pinecrest', 'frostfang', 'gablefall', 'ember', 'oldrun', 'sakura', 'gullhaven', 'lanternfall'] : ['pinecrest', 'frostfang', 'ember', 'sakura', 'lanternfall'];
    expect(LEGS).toEqual([...order, ...order].map((mountain, i) => ({ mountain, mirror: i >= order.length })));
    expect(LEGS[order.length - 1].mountain).toBe('lanternfall');
  });

  it("the Almanac's last night page opens every leg there is", () => {
    expect(startNight(1, 3)?.legs).toBe(3);
    expect(startNight(1, 6)?.legs).toBe(6);
    expect(startNight(1, 10)?.legs).toBe(LEGS.length);
    expect(startNight(1, 0)).toBeNull();
  });
});

describe("a mountain's events", () => {
  it('a roll with every event allowed is the roll as it was', () => {
    for (let s = 0; s < 500; s++) expect(rollChaos(s * 7919, 3, Mood.None, ALL_EVENTS)).toEqual(rollChaos(s * 7919, 3));
  });

  it('an event the mountain cannot meet is none, and nothing else about the roll moves', () => {
    const noAvalanche = ALL_EVENTS & ~(1 << ChaosEvent.Avalanche);
    let dropped = 0;
    for (let s = 0; s < 2000; s++) {
      const a = rollChaos(s * 104729, 2);
      const b = rollChaos(s * 104729, 2, Mood.None, noAvalanche);
      expect(b.mood).toBe(a.mood);
      expect(b.seed).toBe(a.seed);
      if (a.event === ChaosEvent.Avalanche) {
        dropped++;
        expect(b.event).toBe(ChaosEvent.None);
      } else expect(b.event).toBe(a.event);
      expect(eventAllowed(b.event, noAvalanche)).toBe(true);
    }
    expect(dropped).toBeGreaterThan(50);
    expect(withEvents({ mood: Mood.Comet, event: ChaosEvent.Yeti, seed: 3 }, noAvalanche & ~(1 << ChaosEvent.Yeti))).toEqual({ mood: Mood.Comet, event: ChaosEvent.None, seed: 3 });
  });
});
