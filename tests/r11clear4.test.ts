import { describe, expect, it } from 'vitest';
import type { Beat } from '../src/game/beats';
import { HintCoach, TIP_READ_S, type HintCounts, type HintFrame, type HintStep } from '../src/game/hints';
import { Teacher, type TeachSim } from '../src/game/teach';
import type { SimEvent } from '../src/sim/sim';
import { BeatRouter } from '../src/ui/beatsui';
import type { GameUI, HintKind, HudTeach } from '../src/ui/contract';
import type { Fx } from '../src/ui/fx';
import type { Hud } from '../src/ui/hud';
import type { Notices } from '../src/ui/notices';
import { lessonWords } from '../src/ui/hint';
import { th } from '../src/ui/deck/hint';
import { tr as tres } from '../src/ui/deck/results';
import { tr } from '../src/ui/deck/hud';
import { charmGist } from '../src/game/charmcopy';
import { CHARM } from '../src/sim/charms';
import { Vector3 } from 'three';
import { ChaseCamera, type CamTarget } from '../src/render/camera';

// Round 11, clear4: the last point of the first five minutes. The lantern's job said first, what fills it a tip under
// it; a crash's burst says fewer lines with the worst news kept; the gists read one way.

const DT = 1 / 60;
const ground = (o: Partial<HintFrame> = {}): HintFrame => ({
  dt: DT,
  timer: 20,
  steered: false,
  grounded: true,
  drifting: false,
  action: false,
  drafting: false,
  airTicks: 0,
  ttl: Infinity,
  runs: 0,
  z: 600,
  kickerAhead: false,
  lipIn: Infinity,
  straight: true,
  bend: false,
  heldLip: false,
  draftTarget: false,
  chased: false,
  ...o,
});

function play(c: HintCoach, h: HintCounts, frames: (i: number) => HintFrame, secs: number): Array<{ t: number; show: HintKind | null; st: HintStep }> {
  const out: Array<{ t: number; show: HintKind | null; st: HintStep }> = [];
  for (let i = 0; i < Math.round(secs * 60); i++) {
    const st = c.step(frames(i), h);
    for (const k of st.learned) h[k] = Math.max(1, h[k] ?? 0);
    if (st.show !== undefined) out.push({ t: i * DT, show: st.show, st });
  }
  return out;
}

describe("the lantern's job, and what fills it", () => {
  it('the card says the job, the save its answer, in the HUD four words', () => {
    expect(tr('card.lantern.line')).toBe('Each cell saves you');
    expect(tr('card.ward.line')).toBe('It took the crash');
    expect(tr('hud.call.wipeoutEmpty')).toBe('Wipeout: lantern not lit');
    expect(lessonWords('lights', 'keyboard')).toBe('Gold lights fill it');
    // (After reading 1: the boost's done words say what it cost; a stage card carries its number.)
    expect(th('hint.boost.done')).toBe('Costs one save');
    expect(tr('card.stage.k', { n: 2 })).toBe('Stage 2');
    // (The first results say its two jobs once more, in two short sentences: DECISIONS 513.)
    expect(tres('results.card.lanternWhy')).toBe('Gold lights fill it. It takes a crash for you, or gives a boost.');
  });

  it("the lights' tip comes at a gold light taken with the lantern on the HUD, and is done once read", () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    const c = new HintCoach();
    const got = play(c, h, () => ground({ lightsSince: 0.5 }), TIP_READ_S + 0.3);
    expect(got.map((x) => x.show)).toEqual(['lights', null]);
    expect(got[1].st.done).toBe('lights');
    expect(h.lights).toBe(1);
    // ...not once its moment has passed, and not under a race card just up.
    expect(play(new HintCoach(), { steer: 1, crouch: 1, pop: 1 }, () => ground({ lightsSince: 30 }), 1)).toEqual([]);
    expect(play(new HintCoach(), { steer: 1, crouch: 1, pop: 1 }, () => ground({ lightsSince: 0.5, raceCard: true }), 1)).toEqual([]);
    // (Round 12, q2: in the lantern's order: while the first cell fills, never over a lit one, which the card says next.)
    expect(play(new HintCoach(), { steer: 1, crouch: 1, pop: 1 }, () => ground({ lightsSince: 0.5, cells: 1 }), 1)).toEqual([]);
    expect(play(new HintCoach(), { steer: 1, crouch: 1, pop: 1 }, () => ground({ lightsSince: 0.5, cells: 0 }), 0.2).map((x) => x.show)).toEqual(['lights']);
  });

  it("comes before the combo's tip when both have their moment", () => {
    const h: HintCounts = { steer: 1, crouch: 1, pop: 1 };
    const got = play(new HintCoach(), h, () => ground({ runs: 1, lightsSince: 0.5, combo: true, comboClock: 1 }), 0.5);
    expect(got.map((x) => x.show)).toEqual(['lights']);
  });
});

function sim(lantern = 0): TeachSim {
  return { s: { z: 0, lantern }, stats: { litBySkill: 0 }, combo: { active: false }, charmGates: [] };
}
function ui() {
  const teach: HudTeach[] = [];
  const u = { teach: (t: HudTeach) => void teach.push({ ...t }), first: () => true, lanternGain: () => undefined } as unknown as GameUI;
  return { u, teach };
}

describe("the wake's tip", () => {
  it('waits while you lead the race: "Stay in their wake" while 1st read as an order to drop back', () => {
    const h = (): HintCounts => ({ steer: 1, crouch: 1, pop: 1, lights: 1 });
    const wake = (leading: boolean) => play(new HintCoach(), h(), () => ground({ runs: 1, drafting: true, timer: 30, leading }), 1).map((x) => x.show);
    expect(wake(false)).toContain('draft');
    expect(wake(true)).not.toContain('draft');
  });
});

describe("run 1's lantern", () => {
  it('comes onto the HUD when it saves you, and the lights taken from then are the tip moment', () => {
    const t = new Teacher();
    const { u, teach } = ui();
    const h: Record<string, number> = { steer: 1, crouch: 1, pop: 1 };
    t.begin(0, h, {}, sim(), u);
    const light: SimEvent[] = [{ type: 'light', gain: 20 } as unknown as SimEvent];
    t.frame(0.1, light, sim(100), h, u);
    t.frame(9, light, sim(120), h, u);
    expect(teach.at(-1)?.lantern).toBe(false);
    expect(t.lightsSince).toBe(Infinity);
    t.frame(0.1, [{ type: 'ward', cause: 'tree', cells: 1 } as unknown as SimEvent], sim(20), h, u);
    expect(teach.at(-1)?.lantern).toBe(true);
    t.frame(0.1, light, sim(40), h, u);
    expect(t.lightsSince).toBe(0);
    t.frame(0.5, [], sim(40), h, u);
    expect(t.lightsSince).toBeCloseTo(0.5, 5);
  });
});

type Call = [string, ...unknown[]];
function rig(firsts: string[] = [], runNo = 3) {
  const calls: Call[] = [];
  const rec =
    (tag: string) =>
    (...a: unknown[]) => {
      calls.push([tag, ...a]);
    };
  const hud = { flashPass: rec('hud.flashPass'), news: rec('hud.news'), say: rec('hud.say'), showScore: rec('hud.showScore'), holdScore: rec('hud.holdScore'), flowState: rec('hud.flowState'), rankNow: rec('hud.rankNow'), lanternSpent: rec('hud.lanternSpent'), runNo, comboTaught: true, lanternEmpty: false } as unknown as Hud;
  const fx = { pop: rec('fx.pop'), side: rec('fx.side'), cashIn: rec('fx.cashIn'), lost: rec('fx.lost'), retireStamp: rec('fx.retireStamp'), ward: rec('fx.ward') } as unknown as Fx;
  const notices = { yieldToCrash: rec('notices.yieldToCrash'), passed: rec('notices.passed'), hasFirst: (w: string) => firsts.includes(w) } as unknown as Notices;
  return { calls, router: new BeatRouter(hud, fx, notices), of: (tag: string) => calls.filter((c) => c[0] === tag) };
}
const base = { tick: 100 };
const ghost = (id: number, name: string) => ({ id, name, kind: 'pool' as const });

describe("a crash's burst", () => {
  it('says the save, the big combo it banked and the first rider past; leaves the small combo, the km and the rest to the HUD', () => {
    const r = rig(['ward']);
    const beats = [
      { ...base, type: 'callout', source: 'ward', say: { label: 'Your lantern saved you', points: 0, tone: 'big' } },
      { ...base, type: 'bank', points: 14928, mult: 8, origin: 1866, tier: 2, header: null, bump: false },
      { ...base, type: 'km', say: { label: '1 km', points: 0, tone: 'normal' } },
      { ...base, type: 'bank', points: 120, mult: 2, origin: 60, tier: 0, header: null, bump: false },
      { ...base, type: 'passedBy', ghost: ghost(2, 'Pip Thistle'), muted: false, wreck: false },
      { ...base, type: 'passedBy', ghost: ghost(3, 'Old Wren'), muted: false, wreck: false },
      { ...base, type: 'callout', source: 'clean', say: { label: 'Landed', points: 80, tone: 'normal' } },
    ] as unknown as Beat[];
    r.router.handle(beats);
    expect(r.of('fx.ward')).toHaveLength(0);
    expect(r.of('fx.cashIn').map((c) => (c[1] as { points: number }).points)).toEqual([14928]);
    expect(r.of('fx.pop')).toEqual([]);
    expect(r.of('hud.flashPass').map((c) => c[1])).toEqual(['Pip Thistle']);
    expect(r.of('hud.showScore').length).toBeGreaterThanOrEqual(1);
  });

  it('keeps the wipeout and the falls left (on a first ride, the falls left alone: the fall is seen)', () => {
    const tumble = [
      { ...base, type: 'tumble', phase: 'start', cause: 'tree', left: 2, free: false, x: 0, z: 900 },
      { ...base, type: 'tumble', phase: 'end', cause: 'tree', left: 2, free: false, x: 0, z: 900 },
    ] as unknown as Beat[];
    const first = rig([], 1);
    first.router.handle(tumble);
    expect(first.of('fx.pop').map((c) => String(c[1]).replace(/\u00A0/g, ' '))).toEqual(['2 falls left']);
    const r = rig();
    r.router.handle([
      { ...base, type: 'tumble', phase: 'start', cause: 'tree', left: 2, free: false, x: 0, z: 900 },
      { ...base, type: 'tumble', phase: 'end', cause: 'tree', left: 2, free: false, x: 0, z: 900 },
    ] as unknown as Beat[]);
    expect(r.of('fx.pop').map((c) => String(c[1]).replace(/ /g, ' '))).toEqual(['Wipeout', '2 falls left']);
  });
});

describe('the gists read one way', () => {
  it("say what Comet's Tail gains, what Hearthstone refills and how often Guardian Wisp saves", () => {
    expect(charmGist(CHARM.comet)).toBe('faster boosts, no saves');
    expect(charmGist(CHARM.hearth)).toBe('lantern refills after boosts');
    expect(charmGist(CHARM.wisp)).toBe('a save each stage');
    // (After reading 1: "unlimited falls" read as a promise on a run with no fall in it.)
    expect(charmGist(CHARM.second)).toBe('falls never end runs');
  });
});

describe("a run's opening shot", () => {
  const DOWN = new Vector3(0, 0, -1);
  const at = (z: number, o: Partial<CamTarget> = {}): CamTarget => ({ pos: new Vector3(0, 0, -z), dir: DOWN, speed: 15, steer: 0, airborne: false, boost: 0, ...o });
  const gap = (cam: ChaseCamera, z: number) => Math.hypot(cam.camera.position.x, cam.camera.position.z + z);
  function fromResults(mode: 'hero' | 'finish' | 'orbit'): ChaseCamera {
    const cam = new ChaseCamera();
    cam.setAspect(16 / 9);
    cam.ground = () => 0;
    // The last run's end, 4 km down the course, then its results' frame there.
    cam.mode = 'chase';
    for (let i = 0; i < 30; i++) cam.update(at(4400), 1 / 60);
    cam.mode = mode;
    for (let i = 0; i < 30; i++) cam.update(at(4400, { speed: 0 }), 1 / 60);
    return cam;
  }

  it('from run 2 on is a cut: the lens stands behind the rider on the first frame, at the chase framing', () => {
    for (const mode of ['hero', 'finish'] as const) {
      const cam = fromResults(mode);
      cam.mode = 'chase';
      cam.update(at(2, { intro: 1 }), 1 / 60);
      expect(gap(cam, 2)).toBeLessThan(5);
      // ...and a steer at once keeps it there (the hold never learns a fly-in).
      for (let i = 0; i < 60; i++) cam.update(at(2 + i * 0.25, { intro: 1, steer: 0.6 }), 1 / 60);
      expect(gap(cam, 2 + 59 * 0.25)).toBeLessThan(5);
    }
  });

  it("run 1 from the title's shot keeps its fly-in, and a steer in it no longer holds the lens out", () => {
    const cam = fromResults('orbit');
    cam.mode = 'chase';
    cam.update(at(2, { intro: 1 }), 1 / 60);
    expect(gap(cam, 2)).toBeGreaterThan(100);
    for (let i = 0; i < 90; i++) cam.update(at(2 + i * 0.25, { intro: 1, steer: 0.6 }), 1 / 60);
    expect(gap(cam, 2 + 89 * 0.25)).toBeLessThan(8);
  });
});
