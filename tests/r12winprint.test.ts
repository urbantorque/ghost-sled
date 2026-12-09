import { describe, expect, it } from 'vitest';
import { runBot } from '../src/bot/bot';
import { MOUNTAINS } from '../src/sim/mountains';
import { recordFromString, recordToString, replayRecord } from '../src/sim/replay';

// Round 12, f2 (notes/r12-f2.md, "F1's road"): the window's fingerprint, as wave A leaves it. The game's bot at 0.55
// rides each of the eight inside the window (bit 30, round 11's rules and lines, every change this lane put behind the
// bit), and its hash, its ticks and its score are pinned. A record without the bit is pinned by tests/five.test.ts and
// never moves; this one moves only when the window's contents do. A failure here outside a change to the window means a
// merge moved it: find it. When F1 lands (WINDOW_FEEL gains the owner's switches), or anything else goes in behind the
// bit before the first window record ships, re-capture it once, here, with the reason in the notes. After that, never.

const PRINT: Record<string, [string, number, number]> = {
  pinecrest: ['79764456', 7778, 99044],
  frostfang: ['c26d8830', 8305, 53896],
  ember: ['99157f2c', 8203, 131608],
  sakura: ['8e754189', 8063, 65716],
  lanternfall: ['c200b3b1', 7921, 102324],
  oldrun: ['90f7627e', 5620, 24174],
  gullhaven: ['7f5672d9', 9000, 81460],
  gablefall: ['bbe6af3e', 7695, 46752],
};

describe("round 12: the window's fingerprint (re-pin when F1 lands)", () => {
  for (const m of MOUNTAINS) {
    it(`${m.id}`, () => {
      const { record, sim } = runBot(m.seed, { mood: 0, event: 0, seed: (m.seed ^ 0x5eed) >>> 0 }, { skill: 0.55, seed: (m.seed * 31 + 7) >>> 0, sled: 1, name: 'Window', charmPool: (1 << 24) - 1 }, 60 * 150, undefined, { window: true });
      expect(record.window).toBe(true);
      expect([(sim.hash() >>> 0).toString(16), record.ticks, record.score]).toEqual(PRINT[m.id]);
      expect(replayRecord(recordFromString(recordToString(record))).hash()).toBe(sim.hash());
    }, 60_000);
  }
});
