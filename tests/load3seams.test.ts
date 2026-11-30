// Round 10, the load3 lane (notes/r10-load3.md): the first script's last two seams. Each mountain's light (palette.ts's
// per-mountain cases and tables) is a chunk of its own, light/<biome>light.ts, and the run's own render pieces are one
// (runpieces.ts). These hold what makes them chunks, and what the game reads before a light is in.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALT_HOURS, JOURNEY, LIGHT_IDS, PLACES, hasAltHour, hourOf, lightReady, setHour } from '../src/render/palette';
import { MOUNTAINS, biomeForSeed } from '../src/sim/mountains';

const src = (f: string): string => readFileSync(join(__dirname, '..', f), 'utf8');
function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(join(__dirname, '..', dir), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(p, out);
    else if (p.endsWith('.ts')) out.push(p);
  }
  return out;
}

describe('each mountain has a light of its own', () => {
  it('every mountain the game rides has one, and every one is in once loaded (tests/setup-light.ts)', () => {
    for (const m of MOUNTAINS) expect(LIGHT_IDS).toContain(biomeForSeed(m.seed));
    for (const b of LIGHT_IDS) {
      expect(lightReady(b)).toBe(true);
      expect(JOURNEY[b]?.length).toBeGreaterThan(0);
      expect(Array.isArray(PLACES[b])).toBe(true);
    }
  });

  it('which mountains have another hour is known before their lights are (hasAltHour), and matches them', () => {
    for (const b of LIGHT_IDS) expect(hasAltHour(b)).toBe(ALT_HOURS[b] !== undefined);
    setHour('alt');
    for (const b of LIGHT_IDS) expect(hourOf(b)).toBe(ALT_HOURS[b] ? 'alt' : 'day');
    setHour('day');
  });

  it('no module of the game imports a light statically, so each stays a chunk of its own', () => {
    for (const f of walk('src')) {
      if (f.startsWith('src/render/light/')) continue;
      const t = src(f);
      expect(t, f).not.toMatch(/^import [^;]*from '(\.\/|\.\.\/render\/)light\//m);
    }
    expect(src('src/render/palette.ts')).not.toMatch(/case '(alpine|blossom|glacier|volcanic|lantern|oldrun|gullhaven|gablefall)'/);
  });
});

describe("the run's own render pieces are a chunk of their own", () => {
  it('world.ts reads the chaos visuals, the landing aid, the lantern in the world and the charm gates as types only, and fetches them', () => {
    const w = src('src/render/world.ts');
    for (const m of ['chaos', 'landing', 'spirit', 'charmgates', 'runpieces']) expect(w).not.toMatch(new RegExp(`^import (?!type )[^;]*from '\\./${m}';`, 'm'));
    expect(w).toContain("import('./runpieces')");
    for (const f of walk('src')) {
      if (f === 'src/render/runpieces.ts' || /src\/render\/(chaos|landing|spirit|breaks|wardfx|skygates|charmgates)\.ts$/.test(f)) continue;
      // (A module in src/render names them './chaos'; one elsewhere '../render/chaos'. src/sim's own chaos.ts is the sim's.)
      const at = f.startsWith('src/render/') ? '\\./' : '\\.\\./render/';
      expect(src(f), f).not.toMatch(new RegExp(`^import (?!type )[^;]*from '${at}(chaos|landing|spirit|breaks|wardfx|skygates|charmgates)';`, 'm'));
    }
  });
});
