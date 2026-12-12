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
// (Re-captured twice since wave A's first pass. The critics' pass moved the first gates onto fair ground, Pinecrest's
// and Gullhaven's back to 110 m, and paid a showdown decided on the line; Gablefall and the Old Run did not move. The
// recheck held a moved gate to two seconds' approach at speed with no throw over it, and none stood, so Frostfang's,
// Ember's, Sakura's and Lanternfall's went back to 110 m and those four moved again; the other four did not.
// notes/r12-f2.md "The first gate's place, on fair ground". Wave B, f3, re-captured one: Gablefall's street line and
// the bot's pops down Market Day's street. The Old Run's glaze lamps moved too, but this ride takes none of them either
// way, and its print held; Lanternfall's first gate went to 575 m and back to 110 m (it waits on the arches' draw
// order), and its print with it. notes/r12-f3.md.)

const PRINT: Record<string, [string, number, number]> = {
  pinecrest: ['4328d678', 8491, 88710],
  frostfang: ['4c46e838', 8410, 123837],
  ember: ['2803a08f', 8070, 87340],
  sakura: ['2d8e324d', 7865, 81809],
  lanternfall: ['72600b80', 8237, 66058],
  oldrun: ['90f7627e', 5620, 24174],
  gullhaven: ['64aa5b85', 9000, 29382],
  gablefall: ['c2deaf3e', 7695, 46752],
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
