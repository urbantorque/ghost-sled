import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Source scans (like purity.test.ts) for rules a refactor could quietly break: the guarded platform
// calls, the one ad path, and the pure game modules staying pure.

function code(path: string): string {
  // Comments stripped so prose that names a call does not count as one.
  return readFileSync(join(process.cwd(), path), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

/** The body of a class method `name(`...`) {` ... `}` (brace-matched), or '' when absent. */
function method(src: string, name: string): { start: number; end: number; body: string } {
  const re = new RegExp(`\\n\\s*(?:private |public |protected )?(?:async )?${name}\\([^)]*\\)(?::[^{]+)?\\{`);
  const m = re.exec(src);
  if (!m) return { start: -1, end: -1, body: '' };
  const open = m.index + m[0].length - 1;
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return { start: open, end: i, body: src.slice(open, i + 1) };
  }
  return { start: open, end: src.length, body: src.slice(open) };
}

function indexes(src: string, needle: string): number[] {
  const out: number[] = [];
  for (let i = src.indexOf(needle); i >= 0; i = src.indexOf(needle, i + 1)) out.push(i);
  return out;
}

const app = code('src/game/app.ts');

describe('app guards', () => {
  // Round 10 (the cg lane): happytime moved from a new best (persistRun) to the results' real achievements
  // (progress.ts happyFor), and the midgame is asked for through the ad desk (ads.ts between), still only from
  // runAgain().
  it('happytime is reached only from the results, for a real achievement, and the grudge settle', () => {
    const at = indexes(app, 'platform.happytime(');
    expect(at).toHaveLength(2);
    const results = method(app, 'showResults');
    const frame = method(app, 'frameRun');
    const fromResults = at.find((i) => i > results.start && i < results.end);
    expect(fromResults).toBeDefined();
    expect(app.slice(Math.max(0, fromResults! - 200), fromResults)).toMatch(/if \(happyFor\(/);
    expect(method(app, 'persistRun').body).not.toMatch(/happytime/);
    // The other is the grudgeSettled beat's handler.
    const other = at.find((i) => i !== fromResults)!;
    expect(other > frame.start && other < frame.end).toBe(true);
    expect(app.slice(Math.max(0, other - 200), other)).toMatch(/case 'grudgeSettled'/);
  });

  it('a midgame ad is requested only inside runAgain(), through the ad desk', () => {
    expect(indexes(app, 'requestMidgame')).toEqual([]);
    const at = indexes(app, 'ads.between(');
    expect(at.length).toBeGreaterThan(0);
    const ra = method(app, 'runAgain');
    expect(ra.start).toBeGreaterThan(0);
    for (const i of at) expect(i > ra.start && i < ra.end, `ads.between at ${i}`).toBe(true);
    const desk = code('src/platform/ads.ts');
    const between = method(desk, 'between');
    const asks = indexes(desk, 'requestMidgame(');
    expect(asks.length).toBe(1);
    expect(asks[0] > between.start && asks[0] < between.end).toBe(true);
  });

  it('every way into a run goes through ride(), runAgain() or restart()', () => {
    const calls = indexes(app, 'this.startRun(');
    expect(calls.length).toBeGreaterThan(0);
    const ride = method(app, 'ride');
    const again = method(app, 'runAgain');
    // (The greenlight review: Restart, from the pause card or R. Held to what the other two are: nothing while an ad or a
    // start is under way; and never from a Long Night's leg, whose lantern the legs before it filled. It asks for no ad:
    // ads.between is runAgain's alone, above.)
    const restart = method(app, 'restart');
    expect(restart.start).toBeGreaterThan(0);
    for (const i of calls) expect([ride, again, restart].some((m) => i > m.start && i < m.end), `startRun at ${i}`).toBe(true);
    const guard = app.slice(restart.start, restart.end);
    for (const held of ["this.phase !== 'run'", 'this.night', 'this.startNext', 'this.againWaits', 'this.ads.busy']) expect(guard.slice(0, guard.indexOf('return;')), held).toContain(held);
    expect(guard).toContain('this.startRun(true)');
    // (R takes it only with the pause card on top, never from under its Settings or How to Ride.)
    expect(app).toContain('else if (this.ui.pauseOnTop) this.restart();');
    // The UI's start handlers are those three.
    expect(app).toMatch(/onRestart:\s*\(\)\s*=>\s*this\.restart\(\)/);
    expect(app).toMatch(/onRide:\s*\(\)\s*=>\s*this\.ride\(\)/);
    expect(app).toMatch(/onRunAgain:\s*\(\)\s*=>\s*this\.runAgain\(\)/);
  });
});

describe('pure game modules', () => {
  const PURE = ['director', 'race', 'streak', 'finales', 'field', 'timescale', 'intensity', 'stake'];
  for (const name of PURE) {
    it(`${name}.ts imports nothing from the DOM, the UI runtime, render or audio`, () => {
      const src = code(`src/game/${name}.ts`);
      const imports = src.match(/^\s*import[^;]*;/gm) ?? [];
      for (const imp of imports) {
        const from = /from\s+['"]([^'"]+)['"]/.exec(imp)?.[1] ?? '';
        if (/^three/.test(from)) throw new Error(`${name}.ts imports three`);
        // (Round 10, wave B, the deck2 lane: the copy deck is words and plural rules, no DOM and no UI runtime, so a pure
        // module may say its words from it. The deck is held to that below.)
        if (/^\.\.\/ui\/deck\//.test(from)) continue;
        if (/\.\.\/(render|audio|ui|platform|workers)\//.test(from) || /^\.\/(app|input|quality|loop|ghosts)$/.test(from)) {
          // Types only (the contract's shapes), never runtime code.
          expect(/^\s*import\s+type\b/.test(imp), `${name}.ts: ${imp.trim()}`).toBe(true);
        }
      }
      for (const b of [/\bdocument\./, /\bwindow\./, /\blocalStorage\b/, /\brequestAnimationFrame\b/, /\bsetTimeout\b/, /\bperformance\.now\b/]) expect(src, `${name}.ts ${b}`).not.toMatch(b);
    });
  }

  it('the copy deck imports only the deck, the sim, the bot and the game layer’s types, and touches no DOM', () => {
    for (const f of readdirSync(join(process.cwd(), 'src/ui/deck')).filter((x) => x.endsWith('.ts'))) {
      const src = code(`src/ui/deck/${f}`);
      for (const imp of src.match(/^\s*import[^;]*;/gm) ?? []) {
        const from = /from\s+['"]([^'"]+)['"]/.exec(imp)?.[1] ?? '';
        const ok = /^\.\/[\w]+$/.test(from) || /^\.\.\/\.\.\/(sim|bot|data)\//.test(from) || (/^\.\.\/\.\.\/game\//.test(from) && /^\s*import\s+type\b/.test(imp));
        expect(ok, `deck/${f}: ${imp.trim()}`).toBe(true);
      }
      for (const b of [/\bdocument\./, /\bwindow\./, /\blocalStorage\b/, /\brequestAnimationFrame\b/, /\bsetTimeout\b/, /\bperformance\.now\b/]) expect(src, `deck/${f} ${b}`).not.toMatch(b);
    }
  });
});

describe('the results foot (round 10, DECISIONS 423)', () => {
  it('keeps an answered offer of gifts in its slot: the garage waits for the next results, so the foot never grows a row', () => {
    const render = method(code('src/ui/results.ts'), 'render').body;
    const garage = /garage:\s*([^\n]*?)\?\s*\(\)\s*=>\s*this\.hooks\.openGarage\(\)/.exec(render);
    expect(garage, 'the garage hook in render()').not.toBeNull();
    expect(garage![1]).toMatch(/!this\.pressed\.has\('double'\)/);
    expect(garage![1]).toMatch(/!\(m\.canDouble && !m\.doubled\)/);
  });
});
