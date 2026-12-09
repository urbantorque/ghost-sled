import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// Round 12 (the g1 lane, item 10): `?gpu` is retired (its pass queries opened inside the App's own frame query, and a
// timer query cannot nest, so it read nothing since round 11), and G0's pass probe stays the dev server's alone: a
// release build has no import of it.

describe('round 12 housekeeping: ?gpu retired, the pass probe dev-only', () => {
  const world = readFileSync('src/render/world.ts', 'utf8');

  it('reads no ?gpu switch', () => {
    expect(world).not.toMatch(/has\('gpu'\)/);
    expect(world).not.toContain('pipe.timer.on = true');
  });

  it('loads the pass probe only on the dev server', () => {
    const lines = world.split(/\r?\n/).filter((l) => l.includes("import('./postfx/passprobe')"));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^\s*if \(import\.meta\.env\.DEV\) void import\('\.\/postfx\/passprobe'\)/);
    expect(world).not.toMatch(/^import .*passprobe/m);
  });
});
