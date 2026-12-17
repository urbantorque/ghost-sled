import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { STARTER_POOL } from '../src/sim/charms';
import { MOUNTAINS } from '../src/sim/mountains';
import { type RunRecord, decodeRecord, encodeRecord, readHeader, recordFromString, recordToString, replayRecord, simConfigOf } from '../src/sim/replay';

// Round 11 opens the sim once, without a SIM_VERSION bump (DECISIONS 435): a run with the new rules (the lamplit line
// and the ghosts' gift, src/sim/mech.ts) says so in its record, bit 28 of the u32 after the name, and bit 29 when its
// lines stood, and the record's format byte is 4 when bit 28 is set. A record without it is round 10's, and the new code
// must ride it exactly as round 10 did: every saved best, grudge, Climb, friend's link and bundled pool.

/** Round 10's records as round 10 replayed them: two bundled records a mountain that carry a stolen wisp (the steal is
 *  what the gift replaces, so they are the ones a careless opening would move), with the hash each replay ended on,
 *  captured by scripts/r11/old-records.ts on round-11 at b42ecab before the sim was touched. */
const ROUND10: Record<string, [number, number][]> = {
  pinecrest: [[0, 1260317222], [2, 1273396602]],
  frostfang: [[0, 3080939884], [1, 3282168143]],
  ember: [[1, 3000571927], [2, 2982150126]],
  sakura: [[1, 1096938914], [2, 2507212319]],
  lanternfall: [[0, 4176950439], [1, 1023664856]],
  oldrun: [[1, 1992074006], [2, 127946647]],
  gullhaven: [[0, 213373378], [1, 4178037945]],
  gablefall: [[0, 2832793348], [1, 3705109732]],
};

// (Round 12, p1: F3 made the bundled pools again on the window, so round 10's records are read from round 11's pools as
// they were bundled until then, kept byte for byte in tests/fixtures/pools-r11. The records and their hashes are the same.)
const poolOf = (id: string): { record: string }[] => (JSON.parse(readFileSync(join(process.cwd(), 'tests', 'fixtures', 'pools-r11', `${id}.json`), 'utf8')) as { ghosts: { record: string }[] }).ghosts;

const plain: RunRecord = {
  seed: MOUNTAINS[0].seed,
  chaos: { mood: Mood.None, event: ChaosEvent.None, seed: 77 },
  sled: 2,
  charmPool: STARTER_POOL,
  inputs: new Uint8Array([4, 4, 20, 20, 4]),
  ticks: 5,
  score: 12,
  distance: 3.4,
  name: 'Wren',
};

describe('round 10 records ride the new code exactly', () => {
  for (const m of MOUNTAINS) {
    it(`${m.id}: two round 10 records with a stolen wisp replay to the hash they always had`, () => {
      const pool = poolOf(m.id);
      for (const [i, hash] of ROUND10[m.id]) {
        const rec = recordFromString(pool[i].record);
        expect(rec.mech, `${m.id} ${i}`).toBeUndefined();
        expect(simConfigOf(rec).mech, `${m.id} ${i}`).toBeUndefined();
        expect(replayRecord(rec).hash(), `${m.id} ${i}`).toBe(hash);
      }
    }, 60_000);
  }

  it('a round 10 record encodes again to the bytes it came in (format 3, bits 28 to 31 clear)', () => {
    for (const m of MOUNTAINS) {
      const raw = poolOf(m.id)[0].record;
      const rec = recordFromString(raw);
      expect(recordToString(rec), m.id).toBe(raw);
    }
  });
});

describe('the record says which rules a run rode', () => {
  it('a run without the new rules is format 3, as round 10 wrote it', () => {
    const b = encodeRecord(plain);
    expect(b[2]).toBe(3);
    expect(decodeRecord(b).mech).toBeUndefined();
  });

  it('a run with the gift is format 4 with bit 28; with its lines too, bit 29', () => {
    for (const lines of [false, true]) {
      const b = encodeRecord({ ...plain, mech: { lines } });
      expect(b[2]).toBe(4);
      const o = 28 + plain.name.length;
      const word = (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
      expect((word >>> 28) & 1).toBe(1);
      expect((word >>> 29) & 1).toBe(lines ? 1 : 0);
      expect(word & 0xffffff).toBe(STARTER_POOL);
      const back = decodeRecord(b);
      expect(back.mech).toEqual({ lines });
      expect(simConfigOf(back).mech).toEqual({ lines });
      expect({ ...back, mech: undefined, inputs: [...back.inputs] }).toEqual({ ...plain, mech: undefined, inputs: [...plain.inputs] });
    }
  });

  it("a format 4 record's header reads as any other (a friend's link names its rider and distance)", () => {
    const h = readHeader(encodeRecord({ ...plain, mech: { lines: true } }));
    expect(h.name).toBe('Wren');
    expect(h.distance).toBeCloseTo(3.4);
    expect(h.ticks).toBe(5);
  });

  it('refuses what no game wrote: a 3 with bit 28, a 4 without it, a 4 with bit 31', () => {
    const at = 28 + plain.name.length + 3;
    const three = encodeRecord(plain);
    three[at] |= 0x10;
    expect(() => decodeRecord(three)).toThrow();
    const four = encodeRecord({ ...plain, mech: { lines: false } });
    const no28 = four.slice();
    no28[at] &= ~0x10;
    expect(() => decodeRecord(no28)).toThrow();
    // (Round 12: bit 30 is the window's, readable in a 4 with bit 28 (tests/encoding.test.ts); bit 31 is still no game's.)
    const hi = four.slice();
    hi[at] |= 0x80;
    expect(() => decodeRecord(hi)).toThrow();
  });
});
