import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Layer } from '../src/ui/dom';

// Round 11 (smooth3): a run's start from the results reads the new run only. The results card goes at once (dom.ts
// Layer.cut, ui.ts cutResults, app.ts startRun): over its 200 ms fade the run's first picture and the ten after it came
// up under the last results. And the race pill forgets the last run's rider as the HUD comes up (hud.ts show): a run's
// first rider waited RANK_SETTLE_MS to replace that name, with the pill already up, so run 2 opened on the last run's
// rider and gap (shots/r11/smooth3/s15).

class FakeEl {
  hidden = false;
  offsetWidth = 0;
  private readonly cls = new Set<string>();
  readonly classList = {
    add: (c: string) => void this.cls.add(c),
    remove: (c: string) => void this.cls.delete(c),
    contains: (c: string) => this.cls.has(c),
  };
  contains(): boolean {
    return false;
  }
}

describe('a run started from the results', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('HTMLElement', FakeEl);
    vi.stubGlobal('document', { activeElement: null });
    vi.stubGlobal('window', { setTimeout: (f: () => void, ms: number) => setTimeout(f, ms), clearTimeout: (t: number) => clearTimeout(t) });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('cuts the card: hidden at once, no exit played, and nothing of the fade left to land later', () => {
    const el = new FakeEl();
    const layer = new Layer(el as unknown as HTMLElement, 200);
    layer.show();
    expect(el.hidden).toBe(false);
    expect(el.classList.contains('is-in')).toBe(true);
    layer.cut();
    expect(layer.open).toBe(false);
    expect(el.hidden).toBe(true);
    expect(el.classList.contains('is-in')).toBe(false);
    expect(el.classList.contains('is-out')).toBe(false);
    // (A card shown again soon after is not hidden by the cut's own leftovers.)
    vi.advanceTimersByTime(100);
    layer.show();
    vi.advanceTimersByTime(300);
    expect(el.hidden).toBe(false);
  });

  it('cuts a card already fading, and one already gone', () => {
    const el = new FakeEl();
    const layer = new Layer(el as unknown as HTMLElement, 200);
    layer.show();
    layer.hide();
    expect(el.classList.contains('is-out')).toBe(true);
    expect(el.hidden).toBe(false);
    layer.cut();
    expect(el.hidden).toBe(true);
    expect(el.classList.contains('is-out')).toBe(false);
    layer.cut();
    expect(el.hidden).toBe(true);
  });

  it('leaves every other way out of the results its fade', () => {
    const el = new FakeEl();
    const layer = new Layer(el as unknown as HTMLElement, 200);
    layer.show();
    layer.hide();
    expect(el.hidden).toBe(false);
    vi.advanceTimersByTime(200);
    expect(el.hidden).toBe(true);
  });

  it('is what startRun does, right after hiding the results, and the HUD clears the gap as it comes up', () => {
    const app = readFileSync(resolve(process.cwd(), 'src/game/app.ts'), 'utf8');
    const start = app.indexOf('  private startRun(again = false): void {');
    const body = app.slice(start, app.indexOf('\n  }\n', start));
    const hide = body.indexOf('this.hideResults();');
    expect(hide).toBeGreaterThan(0);
    expect(body.indexOf('this.ui.cutResults();')).toBeGreaterThan(hide);
    const hud = readFileSync(resolve(process.cwd(), 'src/ui/hud.ts'), 'utf8');
    const show = hud.indexOf('  show(run?: number): void {');
    const showBody = hud.slice(show, hud.indexOf('\n  }\n', show));
    expect(showBody).toContain('this.gw.reset();');
    expect(showBody).toContain('this.gapOn.set(false);');
  });
});
