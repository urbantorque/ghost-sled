import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { synthesize } from '../src/audio/takes';

// Round 11 (the smooth3 lane): the crowd's cheer is made a slice at a time in a plain function (takes.ts cheerSlice),
// its voices' fields in a typed array, where it was made in the generator's own loop, which boxed every sample's doubles
// while unoptimized (about 45 MB of garbage for the one take). Its samples are the same, bit for bit: this is the hash
// of the take as the per-sample loop made it (all 17 takes were hashed before and after, and none moved).

const CHEER_AS_WAS = 'b2548e03a7df153c791eaf24e51f28fda2df1b0c098557c326b386f9607da129';

describe('the cheer take a slice at a time (round 11, smooth3)', () => {
  it('makes the same samples bit for bit as the per-sample loop it replaced', () => {
    const d = synthesize('cheer');
    expect(d.length).toBe(76800);
    expect(createHash('sha256').update(Buffer.from(d.buffer, d.byteOffset, d.byteLength)).digest('hex')).toBe(CHEER_AS_WAS);
  });
});
