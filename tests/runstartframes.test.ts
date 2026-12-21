import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Round 11 (the smooth4 lane): Ride's click does only the run's own setting up. The HUD comes up at the run's first
// frameRun, the frame of its first picture, and that frame writes it (updateHud), so the first frame it is shown in
// holds the new run; and the world's ghosts are set on the first frame after the click, which draws nothing, then
// restarted as beginRun restarted them (notes/r11-smooth4.md 2).

const app = readFileSync(resolve(process.cwd(), 'src/game/app.ts'), 'utf8').replace(/\r\n/g, '\n');
const bodyOf = (head: string): string => {
  const start = app.indexOf(head);
  expect(start, head).toBeGreaterThan(0);
  return app.slice(start, app.indexOf('\n  }\n', start));
};

describe("a run's start, frame by frame", () => {
  it('brings the HUD up on the first frameRun, before the frame writes it, and never on the click', () => {
    const start = bodyOf('  private startRun(again = false): boolean {');
    expect(start).not.toContain('this.ui.showHud(');
    expect(start).toContain('this.hudDue = d.runs + 1;');
    const fr = bodyOf('  private frameRun(dt: number): void {');
    const show = fr.indexOf('this.ui.showHud(this.hudDue);');
    expect(show).toBeGreaterThan(0);
    expect(fr.indexOf('this.hudDue = null;')).toBeGreaterThan(show);
    // (Before the world's frame and the HUD's own: the first frame it is up in is written.)
    expect(fr.indexOf('this.world.frame(')).toBeGreaterThan(show);
    expect(fr.indexOf('this.ui.updateHud(')).toBeGreaterThan(show);
  });

  it("sets the world's ghosts on the chain's first frame, before the mood's rebuild and the bodies", () => {
    const start = bodyOf('  private startRun(again = false): boolean {');
    const field = start.lastIndexOf('this.world.setGhostField(this.ghostField());');
    expect(field).toBeGreaterThan(start.indexOf('this.startNext = () => {'));
    expect(start.indexOf('this.world.ghosts.resetRun();')).toBeGreaterThan(field);
    expect(start.indexOf('if (this.world.settleMood()) this.startNext = bodies;')).toBeGreaterThan(field);
    // (The click's frame itself sets no ghost field: only a dev demo's narrowed field, and the chain sets it again.)
    const click = start.slice(0, start.indexOf('const pieces = (): void => {'));
    const sets = click.split('this.world.setGhostField(').length - 1;
    expect(sets).toBe(DEMO_SETS);
  });

  it('forgets a HUD still due when the game goes back to the title', () => {
    const back = app.indexOf('this.ui.hideHud();\n    // (Round 11, smooth4: a run left before its first picture does not bring the HUD up later.)\n');
    expect(back).toBeGreaterThan(0);
    expect(app.indexOf('this.hudDue = null;', back)).toBeLessThan(back + 140);
  });

  it("lays the HUD out once on the title's idle queue, and opens the sound's device as the boot veil's compile ends", () => {
    const boot = app.indexOf('    this.booting = true;\n');
    expect(boot).toBeGreaterThan(0);
    const veil = app.indexOf('if (this.world.warming) this.ui.titleVeil(this.mountain.id, mountainName(this.mountain.id), () => {});', boot);
    const sound = app.indexOf('if (this.world.warming) void this.world.whenWarm().then(() => this.audio.prepare());', boot);
    // (Asked for before the veil's own wait, which is asked for at the veil's turn: the device opens before it goes.)
    expect(veil).toBeGreaterThan(boot);
    expect(sound).toBeGreaterThan(veil);
    const warm = app.indexOf('later(() => this.ui.warmHud());', boot);
    expect(warm).toBeGreaterThan(app.indexOf('later(() => this.ui.loadRun());', boot));
    expect(app.indexOf('later(() => this.audio.prepare());', boot)).toBeGreaterThan(warm);
  });
});

/** The dev demo's own call (?demo=N), which narrows the field on the click: kept as it was. */
const DEMO_SETS = 1;
