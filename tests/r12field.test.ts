import { describe, expect, it } from 'vitest';
import { anchorFor, recentFor } from '../src/game/field';
import { defaultSave, merge } from '../src/game/save';

// Round 12, f2 (notes/r12-f2.md): r1 adds a sibling of save.runTimes keyed the same way, runLast (a mountain's last run:
// finished, its time, its splits); what field.ts reads of runTimes (anchorFor, recentFor) must not change. Pinned on one
// save as round 11 reads it, and loaded again with r1's runLast beside it, and with a mountain's list as a window run
// appends to it (a time is a time: the window's runs are kept in the same list, with no mark).

const RT = { pinecrest: [131.2, 128.4, 126.9, 140.0, 125.5, 124.8], gullhaven: [150.3, 147.1], daily: [119.5] };
const WANT: Record<string, { anchor: number; recent: number[] }> = {
  pinecrest: { anchor: 126.9, recent: [128.4, 126.9, 140, 125.5, 124.8] },
  gullhaven: { anchor: 148.7, recent: [150.3, 147.1] },
  daily: { anchor: 119.5, recent: [119.5] },
  frostfang: { anchor: 140.415, recent: [] },
  oldrun: { anchor: 93.61, recent: [] },
};

describe('round 12: field.ts reads save.runTimes as round 11 did', () => {
  it('the anchor and the recent runs on a fixed save, every key', () => {
    for (const [k, w] of Object.entries(WANT)) {
      expect(anchorFor(RT, k)).toBeCloseTo(w.anchor, 9);
      expect(recentFor(RT, k)).toEqual(w.recent);
    }
  });

  it("merge keeps runTimes as stored, with r1's runLast beside them, so field.ts reads the same anchor and runs", () => {
    // (save.ts merge is the load: what a stored save becomes before app.ts hands field.ts its d.runTimes. r1's runLast,
    // in its own shape (r12-r1 save.ts LastRun), rides beside the times under its own key. On this branch merge drops it
    // unread; once r1 lands its loader reads it beside the times, and this test then pins that the times are untouched.)
    const stored = JSON.parse(JSON.stringify({ runTimes: RT, runLast: { pinecrest: { f: true, t: 95.3, ss: [30.1, 31.1, 34.1] }, gullhaven: { f: false } } }));
    const d = merge(defaultSave('A'), stored, '2026-12-11');
    for (const [k, w] of Object.entries(WANT)) {
      expect(anchorFor(d.runTimes ?? {}, k), k).toBeCloseTo(w.anchor, 9);
      expect(recentFor(d.runTimes ?? {}, k), k).toEqual(w.recent);
    }
    const bare = merge(defaultSave('A'), JSON.parse(JSON.stringify({ runTimes: RT })), '2026-12-11');
    expect(bare.runTimes).toEqual(d.runTimes);
  });

  it('an empty or missing list reads as no runs', () => {
    expect(anchorFor({}, 'pinecrest')).toBe(0);
    expect(recentFor({}, 'pinecrest')).toEqual([]);
    expect(recentFor(undefined as unknown as Record<string, number[]>, 'pinecrest')).toEqual([]);
  });
});
