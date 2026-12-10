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

// (DECISIONS 456, after an orphaned hold blocked every lane 67 minutes: a script that takes a slot arms its give before
// the take, so any end gives the slot back, and turns a kill into an exit. Each step is a real line of the script, not a
// comment.)
describe('the g1 and g6 scripts that take a slot give it back on any end', () => {
  for (const f of ['scripts/playtest/g1/g1batch.sh', 'scripts/playtest/g6/g6.sh', 'scripts/playtest/g6/g6-build.sh']) {
    it(f, () => {
      const lines = readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => !/^\s*#/.test(l));
      const at = (re: RegExp): number => lines.findIndex((l) => re.test(l));
      const take = at(/"\$SLOT" take(-heavy)? /);
      const onExit = at(/^\s*trap .+ EXIT\s*$/);
      const onKill = at(/^\s*trap 'exit 143' TERM INT HUP\s*$/);
      expect(take).toBeGreaterThan(0);
      expect(onExit).toBeGreaterThanOrEqual(0);
      expect(onKill).toBeGreaterThanOrEqual(0);
      expect(onExit).toBeLessThan(take);
      expect(onKill).toBeLessThan(take);
      // (A server the script starts is started after the traps, so a kill stops it too.)
      const server = at(/g6-serve\.mjs/);
      if (server >= 0) expect(server).toBeGreaterThan(onKill);
    });
  }
});
