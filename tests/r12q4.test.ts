// Round 12, q4 (notes/r12-q4.md): the screen's faults m1b found on the merged build after q3, and m2b's two send mends.
import { readFileSync } from 'node:fs';
import { BoxGeometry, Color, type BufferAttribute, type InstancedBufferAttribute, type InstancedMesh, type Mesh } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Bot } from '../src/bot/bot';
import type { Beat } from '../src/game/beats';
import { NEWS_SETTLE_MS, RANK, ROW_LEAD_S, ROW_S, rowDue, rowFrom, rowReserveDue, Voice, type Ask } from '../src/game/voice';
import { AIR_READY, COAST_REACH_M, DASH_COST, DASH_READY, EMBER_TICKS, fitRow, pointers, ROW_EXTRA_MAX, rowSpeed, STEP_COST, STONE_COST } from '../src/render/archtags';
import { MomentKit, sendFirst } from '../src/render/momentkit';
import { Particles } from '../src/render/particles';
import { SPIRIT_BIT } from '../src/sim/input';
import { coastFrom, coastTable } from '../src/sim/moments';
import { MOUNTAINS } from '../src/sim/mountains';
import { EMBER_STEP_TICKS, LANTERN, Sim, type SimConfig } from '../src/sim/sim';
import { CHARM } from '../src/sim/charms';
import { BeatRouter } from '../src/ui/beatsui';
import type { Fx } from '../src/ui/fx';
import type { Hud } from '../src/ui/hud';
import { openSheet, sheetGivesBack } from '../src/ui/kit9';
import { missSaid } from '../src/ui/momentcopy';
import type { Notices } from '../src/ui/notices';

const ATTRS = ['position', 'aVel', 'aColor', 'aSize', 'aAlpha', 'aKind'] as const;
const layerAttrs = (p: Particles, which: 'powder' | 'glow'): BufferAttribute[] => ATTRS.map((n) => p[which].points.geometry.getAttribute(n) as BufferAttribute);
const versions = (as: BufferAttribute[]): number[] => as.map((a) => a.version);
const emitN = (p: Particles, which: 'powder' | 'glow', n: number, life = 1): void => {
  for (let i = 0; i < n; i++) p[which].emit(i, 1, -i, 0, 1, 0, life, 0.2, 0.4, 1, 1, 1, 1, 0, 0);
};

describe('item 8: the particles send nothing while a layer has nothing alive (m2b, particles.ts Layer.update)', () => {
  it('an empty layer moves no buffer version and adds no range (a (0, 0) range sent the whole array)', () => {
    const p = new Particles(1800);
    const glow = layerAttrs(p, 'glow');
    const powder = layerAttrs(p, 'powder');
    const g0 = versions(glow);
    const p0 = versions(powder);
    for (let f = 0; f < 5; f++) p.update(1 / 60);
    expect(versions(glow)).toEqual(g0);
    expect(versions(powder)).toEqual(p0);
    for (const a of [...glow, ...powder]) expect(a.updateRanges).toEqual([]);
    expect(p.glow.points.geometry.drawRange.count).toBe(0);
  });

  it('a layer with some alive sends exactly its live range, every attribute', () => {
    const p = new Particles(1800);
    emitN(p, 'glow', 7);
    const glow = layerAttrs(p, 'glow');
    const g0 = versions(glow);
    p.update(1 / 60);
    glow.forEach((a, i) => {
      expect(a.version).toBe(g0[i] + 1);
      expect(a.updateRanges).toEqual([{ start: 0, count: 7 * a.itemSize }]);
    });
    expect(p.glow.points.geometry.drawRange.count).toBe(7);
  });

  it('the frame a layer empties sends nothing, and the next to hold some sends its range again', () => {
    const p = new Particles(1800);
    emitN(p, 'glow', 4, 0.05);
    const glow = layerAttrs(p, 'glow');
    p.update(1 / 60);
    const live = versions(glow);
    p.update(0.1);
    expect(p.glow.points.geometry.drawRange.count).toBe(0);
    expect(versions(glow)).toEqual(live);
    p.update(1 / 60);
    expect(versions(glow)).toEqual(live);
    emitN(p, 'glow', 2);
    p.update(1 / 60);
    glow.forEach((a, i) => {
      expect(a.version).toBe(live[i] + 1);
      expect(a.updateRanges).toEqual([{ start: 0, count: 2 * a.itemSize }]);
    });
  });
});

describe('item 8: the moment kit sends only the instances it put (m2b, momentkit.ts end)', () => {
  const parts = (k: MomentKit): { glows: Mesh; decals: InstancedMesh } => {
    const [decals, glows] = k.root.children as [InstancedMesh, Mesh];
    return { glows, decals };
  };
  const at = (m: Mesh, n: string): InstancedBufferAttribute => m.geometry.getAttribute(n) as InstancedBufferAttribute;
  const c = new Color(1, 0.8, 0.4);

  it('sendFirst sets one range of the first n instances', () => {
    const k = new MomentKit();
    const a = at(parts(k).glows, 'aCenter');
    a.addUpdateRange(8, 4);
    const v = a.version;
    sendFirst(a, 3);
    expect(a.updateRanges).toEqual([{ start: 0, count: 12 }]);
    expect(a.version).toBe(v + 1);
  });

  it('glows, decals and a pool each send the used count, not the whole array', () => {
    const k = new MomentKit();
    const pool = k.pool(new BoxGeometry(1, 1, 1), 64);
    const { glows, decals } = parts(k);
    k.begin();
    for (let i = 0; i < 5; i++) k.glow(i, 2, i, 1, c);
    for (let i = 0; i < 3; i++) k.decalAt(i, 0, i, 1, 2, c);
    for (let i = 0; i < 2; i++) pool.put(i, 0, i, null, 1, 1, 1, c);
    k.end();
    for (const n of ['aCenter', 'aTint', 'aShape']) expect(at(glows, n).updateRanges).toEqual([{ start: 0, count: 5 * 4 }]);
    expect(at(glows, 'aCenter').array.length).toBe(440 * 4);
    expect(decals.instanceMatrix.updateRanges).toEqual([{ start: 0, count: 3 * 16 }]);
    expect(decals.instanceColor?.updateRanges).toEqual([{ start: 0, count: 3 * 3 }]);
    expect(at(decals, 'aKind').updateRanges).toEqual([{ start: 0, count: 3 }]);
    expect(decals.instanceMatrix.array.length).toBe(240 * 16);
    expect(pool.mesh.instanceMatrix.updateRanges).toEqual([{ start: 0, count: 2 * 16 }]);
    expect(pool.mesh.instanceColor?.updateRanges).toEqual([{ start: 0, count: 2 * 3 }]);
    // (What is drawn is as before: the counts stop each draw at the instances put.)
    expect((glows.geometry as unknown as { instanceCount: number }).instanceCount).toBe(5);
    expect(decals.count).toBe(3);
    expect(pool.mesh.count).toBe(2);
  });

  it('a frame that puts nothing sends nothing and hides each draw', () => {
    const k = new MomentKit();
    const pool = k.pool(new BoxGeometry(1, 1, 1), 64);
    const { glows, decals } = parts(k);
    const v = [at(glows, 'aCenter').version, decals.instanceMatrix.version, pool.mesh.instanceMatrix.version];
    k.begin();
    k.end();
    expect([at(glows, 'aCenter').version, decals.instanceMatrix.version, pool.mesh.instanceMatrix.version]).toEqual(v);
    expect(glows.visible || decals.visible || pool.mesh.visible).toBe(false);
  });

  it('each frame sends its own count: a smaller frame after a larger sends the smaller range', () => {
    const k = new MomentKit();
    const { glows } = parts(k);
    k.begin();
    for (let i = 0; i < 9; i++) k.glow(i, 2, i, 1, c);
    k.end();
    at(glows, 'aCenter').clearUpdateRanges();
    k.begin();
    k.glow(0, 2, 0, 1, c);
    k.end();
    expect(at(glows, 'aCenter').updateRanges).toEqual([{ start: 0, count: 4 }]);
  });
});

// ------------------------------------------------------------------------------------------- item 1: Space after Details

/** A sheet, its opener and the page, as kit9.ts openSheet touches them (no DOM in the suite). */
class El {
  inert = false;
  isConnected = true;
  readonly dataset: Record<string, string> = {};
  readonly classList = { add: (): void => undefined, remove: (): void => undefined };
  readonly kids: El[] = [];
  focused = 0;
  constructor(readonly doc: { activeElement: El | null; body: El | null }) {}
  addEventListener(): void {}
  querySelector(): null {
    return null;
  }
  contains(x: unknown): boolean {
    return x === this || this.kids.includes(x as El);
  }
  focus(): void {
    this.doc.activeElement = this;
    this.focused++;
  }
  blur(): void {
    if (this.doc.activeElement === this) this.doc.activeElement = this.doc.body;
  }
}

describe('item 1: Details and the title’s rooms give focus back only to an opener that held it (kit9.ts openSheet, sheetGivesBack)', () => {
  const page = () => {
    const doc: { activeElement: El | null; body: El | null; querySelector: () => null } = { activeElement: null, body: null, querySelector: () => null };
    const body = new El(doc);
    doc.body = body;
    doc.activeElement = body;
    vi.stubGlobal('document', doc);
    vi.stubGlobal('HTMLElement', El);
    vi.stubGlobal('requestAnimationFrame', (f: () => void) => f());
    vi.stubGlobal('CSS', { escape: (s: string) => s });
    const button = new El(doc);
    button.dataset.fk = 'details';
    const sheet = new El(doc);
    const back = new El(doc);
    sheet.kids.push(back);
    return { doc, body, button, sheet, back };
  };
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('pressed by a key (the button holds focus): focus goes back to it, as before', () => {
    const { doc, button, sheet } = page();
    button.focus();
    expect(sheetGivesBack(button as unknown as HTMLElement)).toBe(true);
    const close = openSheet(sheet as unknown as HTMLElement, button as unknown as HTMLElement, [], () => undefined, sheetGivesBack(button as unknown as HTMLElement));
    expect(doc.activeElement).toBe(sheet);
    close();
    expect(doc.activeElement).toBe(button);
  });

  // (The critic of q4, M2: a reader's click (NVDA and JAWS in browse mode, iOS VoiceOver) arrives as a pointer's, and left
  // focus on the page, the reader's place lost. The screen's default takes it: Space is still the game's there.)
  it('pressed by a pointer or a reader’s click: closed by Back or Escape, focus goes to the screen’s default, never the button', () => {
    const { doc, body, button, sheet, back } = page();
    const story = new El(doc);
    expect(sheetGivesBack(button as unknown as HTMLElement)).toBe(false);
    const close = openSheet(sheet as unknown as HTMLElement, button as unknown as HTMLElement, [], () => story.focus(), sheetGivesBack(button as unknown as HTMLElement));
    back.focus();
    close();
    expect(doc.activeElement).toBe(story);
    expect(doc.activeElement).not.toBe(body);
    expect(button.focused).toBe(0);
    // (With no default given, the sheet's own focus is let go.)
    const { doc: d2, body: b2, button: k2, sheet: s2, back: x2 } = page();
    const c2 = openSheet(s2 as unknown as HTMLElement, k2 as unknown as HTMLElement, [], () => undefined, false);
    x2.focus();
    c2();
    expect(d2.activeElement).toBe(b2);
  });

  // (The critic of q4, M1: Safari and Firefox on a Mac, and iOS, give a pressed button no focus, and a view in a room, How
  // to Ride and an album page open from inside a sheet or a menu, where keys are never the game's.)
  it('any other sheet gives focus back to its opener, held or not (openSheet gives by default)', () => {
    const { doc, button, sheet } = page();
    expect(doc.activeElement).not.toBe(button);
    const close = openSheet(sheet as unknown as HTMLElement, button as unknown as HTMLElement, [], () => undefined);
    close();
    expect(doc.activeElement).toBe(button);
    let calls = 0;
    for (const f of ['menus.ts', 'rooms.ts']) {
      const src = readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
      // (How to Ride, the album page, a view in a room: four arguments, the default.)
      for (const m of src.matchAll(/shut = openSheet\(([\s\S]*?)\n {4}\}\);/g)) {
        calls++;
        expect(m[1]).not.toMatch(/give|GivesBack/);
      }
    }
    expect(calls).toBe(3);
  });

  // (The critic's M1: the title's room opens after its module loads; a redraw of the title meanwhile swaps the door for
  // one with the same focus key, and a key's press read as a pointer's.)
  it('a control holding focus with the opener’s focus key counts as the opener (the title drawn again)', () => {
    const { doc, button } = page();
    const again = new El(doc);
    again.dataset.fk = 'details';
    again.focus();
    expect(sheetGivesBack(button as unknown as HTMLElement)).toBe(true);
    const other = new El(doc);
    other.dataset.fk = 'ride';
    other.focus();
    expect(sheetGivesBack(button as unknown as HTMLElement)).toBe(false);
  });

  it('Details and the title’s rooms read it as pressed, and give their own default on a pointer’s close', () => {
    const { doc, button, sheet } = page();
    const close = openSheet(sheet as unknown as HTMLElement, button as unknown as HTMLElement, [], () => undefined, true);
    close();
    expect(doc.activeElement).toBe(button);
    const res = readFileSync(new URL('../src/ui/results.ts', import.meta.url), 'utf8');
    // (Round 12, q5: on touch it gives back to the opener, kit9.ts sheetGivesBack's `touch`.)
    expect(res).toMatch(/if \(fresh\) this\.detGive = sheetGivesBack\(from, this\.inputMode === 'touch'\);/);
    expect(res).toMatch(/this\.detGive,\s*\);/);
    expect(res).toMatch(/if \(!this\.detGive && !this\.detQuiet\) this\.focusDefault\(\);/);
    const title = readFileSync(new URL('../src/ui/title.ts', import.meta.url), 'utf8');
    // (Read in openDoor, before the room's module loads.)
    const read = "const give = sheetGivesBack(from, m.inputMode === 'touch');";
    expect(title.indexOf(read)).toBeGreaterThan(-1);
    expect(title.indexOf(read)).toBeLessThan(title.indexOf("void import('./rooms')"));
    expect(title).toMatch(/if \(!give && this\.layer\.open\) this\.main\?\.querySelector<HTMLElement>\('\[data-fk="ride"\]'\)\?\.focus/);
    const rooms = readFileSync(new URL('../src/ui/rooms.ts', import.meta.url), 'utf8');
    expect(rooms).toMatch(/o\.give \?\? true,\s*\);/);
  });
});

// ----------------------------------------------------------------------------- item 4: the far gate's row, three seconds

describe('item 4: a gate’s row stands three seconds, its settle and a dash spent under it allowed for', () => {
  type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
  const POOL = (1 << 24) - 1;
  const run2 = (seed: number): SimConfig => ({ seed, chaos: { mood: 0, event: 0, seed: 77 }, sled: 0, charmPool: POOL, mech: { lines: true }, window: true });
  const row: Ask = { id: 'row', place: 'low', rank: RANK.row, words: 'longer combos / a free hit / follow for light', hush: 'line' };

  it('the speed reckoning carries the settle (voice.ts rowFrom)', () => {
    expect(rowFrom(30)).toBeCloseTo(30 * ROW_LEAD_S);
    expect(ROW_LEAD_S).toBeGreaterThanOrEqual(ROW_S + NEWS_SETTLE_MS / 1000);
  });

  it('a lantern full and no dash running reckons the dash it may spend, and the air its landing (archtags.ts rowSpeed)', () => {
    expect(DASH_COST).toBe(LANTERN);
    expect(STONE_COST).toBe(1.5 * LANTERN);
    expect(STEP_COST).toBe(0.7 * LANTERN);
    expect(EMBER_TICKS).toBe(EMBER_STEP_TICKS);
    const sim = (lantern: number, dash: number, grounded = true, o: { pool?: number; charm?: number; pair?: number; tumble?: number; since?: number } = {}) => ({
      s: { speed: 30, boostPool: o.pool ?? 0, drafting: false, lantern, dash, grounded, tumble: o.tumble ?? 0 },
      mood: { draft: 0 },
      has: (id: number) => id === o.charm,
      hasPair: (id: number) => id === o.pair,
      tick: 1000,
      perfectTick: 1000 - (o.since ?? 1000),
    });
    expect(rowSpeed(sim(LANTERN - 1, 0))).toBe(30);
    expect(rowSpeed(sim(LANTERN, 0))).toBe(30 + DASH_READY);
    // (A dash running is in its boost pool and its speed already.)
    expect(rowSpeed(sim(3 * LANTERN, 40))).toBe(30);
    expect(rowSpeed(sim(0, 0, false))).toBe(30 + AIR_READY);
    // (The critic of q4, minor 2: a dash or a landing, never both, and the two over the pool at most ROW_EXTRA_MAX.)
    expect(rowSpeed(sim(LANTERN, 0, false))).toBe(30 + DASH_READY);
    expect(rowSpeed(sim(LANTERN, 0, true, { pool: 6 }))).toBe(30 + ROW_EXTRA_MAX);
    expect(rowSpeed(sim(LANTERN, 0, true, { pool: 2 }))).toBe(30 + 2 + DASH_READY);
    // (A pool over the most is reckoned whole, as q2 had it.)
    expect(rowSpeed(sim(LANTERN, 0, true, { pool: 14 }))).toBe(30 + 14);
    // (A Stone Lantern's dash spends one and a half; Ember Step's 0.7, in the air or just after a perfect landing.)
    expect(rowSpeed(sim(LANTERN, 0, true, { charm: CHARM.stone }))).toBe(30);
    expect(rowSpeed(sim(STONE_COST, 0, true, { charm: CHARM.stone }))).toBe(30 + DASH_READY);
    expect(rowSpeed(sim(STEP_COST, 0, true, { charm: CHARM.step }))).toBe(30);
    expect(rowSpeed(sim(STEP_COST, 0, true, { charm: CHARM.step, since: EMBER_TICKS }))).toBe(30 + DASH_READY);
    expect(rowSpeed(sim(STEP_COST, 0, false, { charm: CHARM.step }))).toBe(30 + DASH_READY);
    // (Phoenix: down, half a dash comes with the get-up; down without it, none, and no lantern's dash while down.)
    expect(rowSpeed(sim(0, 0, true, { tumble: 30, pair: 2 }))).toBe(30 + DASH_READY / 2);
    expect(rowSpeed(sim(LANTERN, 0, false, { tumble: 30 }))).toBe(30);
  });

  /** A bot's ride to a run's second gate with a lantern kept full, the Voice settled each frame as the game does; with
   *  `dashAt` it spends a dash that many ticks after the row is due (its worst: as the row rises). The row's lead: from
   *  the tick it stands to the tick its gate is met. */
  const lead = (seed: number, skill: number, dashAt: number | null, old = false, fill = true): { lead: number; due: boolean } | null => {
    const sim = new Sim(run2(seed)) as Any;
    const g = sim.charmGates[1];
    if (!g) return null;
    const bot = new Bot(sim, { skill, seed: (seed ^ 77) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any) as Any;
    const v = new Voice();
    v.start(2);
    const table = coastTable(sim.course, g.z - COAST_REACH_M, g.z, true);
    let dueAt = -1;
    let standAt = -1;
    while (sim.tick < 60 * 150 && !sim.s.crashed) {
      v.frame((sim.tick * 1000) / 60);
      const dz = g.z - sim.s.z;
      if (g.lane >= 0 || dz <= 0) return standAt < 0 ? { lead: 0, due: dueAt >= 0 } : { lead: (sim.tick - standAt) / 60, due: true };
      // (Kept full until the dash: a rider coming to the gate with a dash to spend. Or kept empty: none to spend.)
      if (!fill) sim.s.lantern = 0;
      else if (dueAt < 0 || dashAt === null) sim.s.lantern = Math.max(sim.s.lantern, LANTERN);
      // (`old`: as the game reckoned it before, three seconds at the speed now and no dash or landing, its lead 3.25 s.)
      const ahead = old ? rowSpeed({ s: { ...sim.s, lantern: 0, grounded: true, tumble: 0 }, mood: sim.mood, has: (id: number) => sim.has(id) }) : rowSpeed(sim);
      const secs = dz <= COAST_REACH_M ? coastFrom(table, sim.s.z, g.z, ahead) : Infinity;
      const due = dueAt >= 0 || (old ? dz <= Math.max(36, ahead * ROW_S) || secs <= 3.25 : rowDue(dz, ahead, secs));
      if (!due && rowReserveDue(dz, ahead, secs)) v.reserve(RANK.row);
      if (due && dueAt < 0) dueAt = sim.tick;
      if (due && dz >= 3 && v.state(row) && standAt < 0) standAt = sim.tick;
      const dash = dashAt !== null && dueAt >= 0 && sim.tick === dueAt + dashAt;
      sim.step((bot.input() & ~SPIRIT_BIT) | (dash ? SPIRIT_BIT : 0));
      bot.observe();
    }
    return null;
  };

  // (The critic of q4, minor 2: and not far past three seconds. Measured on the final reckoning, every mountain: 3.02 to
  // 4.45 s, the longest a ride with a dash reckoned and never spent; the two added, a dash's and a landing's, stood 4.73.)
  const ROW_MAX_S = 4.5;
  for (const m of MOUNTAINS) {
    it(`${m.id}: the second gate’s row stands three seconds and not far past, a dash spent as it rises or none, a lantern or none`, () => {
      let rides = 0;
      for (const skill of [0.3, 0.6, 0.9]) {
        for (const [dashAt, fill] of [[null, false], [null, true], [0, true], [12, true], [30, true]] as const) {
          const r = lead(m.seed, skill, dashAt, false, fill);
          if (r === null || !r.due) continue;
          rides++;
          const what = `${m.id} bot ${skill} dash ${dashAt ?? 'none'}${fill ? '' : ', no lantern'}`;
          expect(r.lead, what).toBeGreaterThanOrEqual(ROW_S);
          expect(r.lead, what).toBeLessThanOrEqual(ROW_MAX_S);
        }
      }
      expect(rides).toBeGreaterThan(0);
    });
  }

  it('as reckoned before, a dash spent as the row rose, or a landing under it, left it short of three seconds (m1b: 2.66 s)', () => {
    let dash = 0;
    let air = 0;
    for (const m of MOUNTAINS) {
      const r = lead(m.seed, 0.9, 0, true);
      if (r !== null && r.due && r.lead < ROW_S) dash++;
      const q = lead(m.seed, 0.3, null, true, false);
      if (q !== null && q.due && q.lead < ROW_S) air++;
    }
    expect(dash).toBeGreaterThan(0);
    expect(air).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------------------- item 6: set pieces said once

describe('item 6: a piece not asked is not marked missed; a miss is said once', () => {
  it('Details and the verdict mark only the pieces this run asked (app.ts piecesAsked)', () => {
    const src = readFileSync(new URL('../src/game/app.ts', import.meta.url), 'utf8');
    // (The run's own number, as the HUD's: a revive's settle counts the run in the save mid-run, the critic of q4's minor 3.)
    expect(src).toMatch(/if \(p && pieceAsked\(p\.verb, this\.runNoNow\)\) \{\s*this\.piecesAsked\.add\(p\.key\);\s*this\.ridden\.pieces\.push/);
    expect(src).toMatch(/this\.hudDue = d\.runs \+ 1;\s*this\.runNoNow = d\.runs \+ 1;/);
    expect(src).toMatch(/return p && this\.piecesAsked\.has\(p\.key\) \?/);
    expect(src).toMatch(/this\.piecesAsked\.clear\(\);/);
  });

  it('a miss that leaves the count standing is not said where the result says the loss (momentcopy.ts missSaid)', () => {
    expect(missSaid('rings', 0, 0)).toBe(false);
    expect(missSaid('rings', 2, 2)).toBe(false);
    expect(missSaid('washing', 1, 1)).toBe(false);
    // (A gate's miss sends the count back, and a bad landing breaks a row: said, as before.)
    expect(missSaid('gates', 0, 3)).toBe(true);
    expect(missSaid('steps', 0, 2)).toBe(true);
    expect(missSaid('kindle', 2, 2)).toBe(true);
    expect(missSaid('slide', 0, 0)).toBe(true);
  });

  const router = () => {
    const calls: Array<[string, ...unknown[]]> = [];
    const rec =
      (tag: string) =>
      (...a: unknown[]) => {
        calls.push([tag, ...a]);
      };
    const hud = { say: rec('hud.say'), runNo: 2, distanceNow: 0 } as unknown as Hud;
    const fx = {} as unknown as Fx;
    const notices = { marquee: rec('notices.marquee'), momentLive: rec('notices.momentLive'), momentDone: rec('notices.momentDone'), hasFirst: () => false } as unknown as Notices;
    return { r: new BeatRouter(hud, fx, notices), lines: () => calls.filter((c) => c[0] === 'notices.momentLive' || c[0] === 'notices.momentDone').map((c) => c[2]) };
  };
  const enter = (verb: string, line: string) => ({ tick: 1, type: 'marquee', phase: 'enter', key: 'firstdrop', name: 'The First Drop', verb, line, cam: 'low', light: null, side: 1, took: 0, total: 0, clean: true, won: false }) as unknown as Beat;
  const mo = (verb: string, phase: string, n = 0, of = 3) => ({ tick: 2, type: 'moment', key: 'firstdrop', verb, phase, n, of }) as unknown as Beat;

  it('run 2’s rings: "0 of 3 rings", then "No ring flown" once, not "Missed a ring" a second before it', () => {
    const { r, lines } = router();
    r.handle([enter('rings', 'Fly through the rings')]);
    r.handle([mo('rings', 'start', 0)]);
    r.handle([mo('rings', 'miss', 0)]);
    r.handle([mo('rings', 'miss', 0)]);
    r.handle([mo('rings', 'miss', 0), mo('rings', 'lost', 0)]);
    const said = lines();
    expect(said.some((l) => /missed a ring/i.test(String(l)))).toBe(false);
    expect(said[0]).toMatch(/0\u00a0of\u00a03/);
    expect(said.at(-1)).toMatch(/ring/i);
  });

  it('a gate missed still says so: its count went back', () => {
    const { r, lines } = router();
    r.handle([enter('gates', 'Ride through every gate'), mo('gates', 'start', 0, 7), mo('gates', 'step', 1, 7), mo('gates', 'miss', 0, 7)]);
    expect(lines()).toEqual(['0\u00a0of\u00a07\u00a0gates', '1\u00a0of\u00a07\u00a0gates', 'Missed a gate']);
  });
});

describe('item 5: a stair of tags reads down as the arches stand across (archtags.ts fitRow)', () => {
  // (m1b's sixth finding, shots/r12/m1b/gates/lf-touch/lf-touch-m4-f148.jpg: Lanternfall's first gate on a 390 px phone,
  // arches at about 150, 195 and 245 px, tags 225, 185 and 230 px wide. The right arch's tag stood on top.)
  const cases: Array<[string, number[], number[], number]> = [
    ['390 upright', [150, 195, 245], [225, 185, 230], 390],
    ['320 upright', [120, 160, 200], [225, 185, 230], 320],
    ['two tags on 300', [120, 180], [200, 200], 300],
  ];
  for (const [name, xs, ws, w] of cases) {
    it(name, () => {
      const out: number[] = [];
      const up: number[] = [];
      const lines = fitRow(xs, ws, w, out, up, true);
      expect(lines).toBe(xs.length);
      // (Top line first: the arches' order, left to right.)
      const down = xs.map((_, k) => k).sort((a, b) => up[b] - up[a]);
      expect(down).toEqual(xs.map((_, k) => k));
      // (And the stair falls the way the arches go: each tag down the stair stands no further left than the one over it.)
      for (let k = 1; k < xs.length; k++) expect(out[k]).toBeGreaterThanOrEqual(out[k - 1]);
      for (let k = 0; k < xs.length; k++) {
        expect(out[k] - ws[k] / 2).toBeGreaterThanOrEqual(8 - 1e-9);
        expect(out[k] + ws[k] / 2).toBeLessThanOrEqual(w - 8 + 1e-9);
      }
      // (The lowest tag, the right arch's, points at its arch.)
      const pts: Array<number | null> = [];
      pointers(xs, out, ws, up, pts);
      const low = up.indexOf(0);
      expect(pts[low]).not.toBeNull();
    });
  }

  it('leaves a row on two lines (the middle tag over the outer two) and a landscape row as they were', () => {
    const out: number[] = [];
    const up: number[] = [];
    expect(fitRow([110, 195, 280], [167, 167, 167], 390, out, up, true)).toBe(2);
    expect(up).toEqual([0, 1, 0]);
    expect(fitRow([300, 450, 600], [190, 190, 190], 844, out, up)).toBe(1);
    expect(up).toEqual([0, 0, 0]);
  });
});
