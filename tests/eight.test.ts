import { describe, expect, it } from 'vitest';
import { ALL_EVENTS, ChaosEvent, Mood, eventAllowed, rollChaos, withEvents } from '../src/sim/chaos';

// Round 9, the game making room for eight mountains (notes/r9-ground.md section 10), while the five's weeks, nights and
// rolls stay what they were until all three new mountains are registered and the main lane sets the week.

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
