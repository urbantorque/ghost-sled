import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';

// Round 12 (the g1 lane, item 10): `?gpu` is retired (its pass queries opened inside the App's own frame query, and a
// timer query cannot nest, so it read nothing since round 11), and G0's pass probe stays the dev server's alone: a
// release build has no import of it.

describe('round 12 housekeeping: ?gpu retired, the pass probe dev-only', () => {
  const world = readFileSync('src/render/world.ts', 'utf8');

  it('reads no ?gpu switch', () => {
    expect(world).not.toMatch(/has\('gpu'\)/);
    expect(world).not.toContain('pipe.timer.on = true');
  });

  it('leaves no way in to the pass timer that reads nothing: no script turns it on, and README names G0’s probe', () => {
    // (Critics n10, n16, n28, n40: the pass timer reads nothing beside the App's frame query, however it is turned on.)
    expect(existsSync('scripts/playtest/gpuprobe.js')).toBe(false);
    const scripts: string[] = [];
    const walk = (d: string): void => {
      for (const f of readdirSync(d)) {
        const p = `${d}/${f}`;
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(m?js|ts|sh)$/.test(p)) scripts.push(p);
      }
    };
    walk('scripts/playtest');
    for (const f of scripts) {
      const s = readFileSync(f, 'utf8');
      expect(s, f).not.toMatch(/pipe\.timer;\s*\r?\n?\s*t\.on = true|pipe\.timer\.on = true/);
      expect(s, f).not.toMatch(/[?&]gpu&/);
    }
    const readme = readFileSync('README.md', 'utf8');
    expect(readme).not.toMatch(/\| `\?gpu` \|/);
    expect(readme).toMatch(/\| `\?g0` \|/);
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
  for (const f of ['scripts/playtest/g1/g1batch.sh', 'scripts/playtest/g6/g6.sh', 'scripts/playtest/g6/g6-build.sh', 'scripts/r12/g1-jobs.sh']) {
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

// (After the critics' recheck, the lanes file's rule: a take killed under Git Bash can return 0, and a caller that trusted
// it opened a browser with no slot, on 11 December at 12:12. A caller goes on only on the word the take prints, and closes
// its browser session only after a take it won: one that stops before its take, or a second script on the same port,
// closes nobody's browser.)
describe('the g1 and g6 scripts go on only on the word the take prints, and close only a browser they opened', () => {
  const browsers = ['scripts/playtest/g1/g1batch.sh', 'scripts/playtest/g6/g6.sh', 'scripts/r12/g1-jobs.sh'];
  for (const f of [...browsers, 'scripts/playtest/g6/g6-build.sh']) {
    it(f, () => {
      const lines = readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => !/^\s*#/.test(l));
      const at = (re: RegExp): number => lines.findIndex((l) => re.test(l));
      const heavy = !browsers.includes(f);
      // (Every take's word is read, and none is trusted by its exit code.)
      for (const l of lines.filter((x) => /"\$SLOT" take/.test(x))) expect(l, l).toMatch(/^\s*got=\$\(bash "\$SLOT" take(-heavy)? "\$LANE"\)\s*$/);
      const take = at(/got=\$\(bash "\$SLOT" take/);
      const word = at(heavy ? /\[ "\$got" = heavy \] \|\|/ : /\[\[ "\$got" (==|!=) slot\* \]\]/);
      expect(take).toBeGreaterThan(0);
      expect(word).toBe(take + 1);
      if (heavy) return;
      // (The session is closed in the exit trap only once HELD is set, and HELD only after the word, before the browser.)
      const closes = lines.filter((l) => /playwright-cli -s="\$S" close/.test(l));
      expect(closes.length).toBeGreaterThan(0);
      for (const l of closes) expect(l).toMatch(/^\s*\[ "\$HELD" = 1 \] && playwright-cli -s="\$S" close/);
      const held = lines.findIndex((l, i) => i > take && /^\s*HELD=1\s*$/.test(l));
      const open = at(/playwright-cli -s="\$S" open/);
      expect(held).toBeGreaterThan(word);
      expect(open).toBeGreaterThan(held);
    });
  }

  it('g6.sh names its browser session after its lane, not one name for every lane', () => {
    expect(readFileSync('scripts/playtest/g6/g6.sh', 'utf8')).toMatch(/^S="\$\{G6_SESSION:-\$LANE\}"$/m);
  });
});
