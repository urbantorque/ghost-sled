import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { FLAG_GROUNDED, FRAME_STRIDE, F_FLAGS, F_Z, SAMPLE_EVERY } from '../src/game/ghostdata';
import { GhostManager, realStanding, trackStanding, type GhostEntry } from '../src/game/ghosts';
import { lineOf } from '../src/game/gates';
import { runGoal, runGoalWords } from '../src/game/goals';
import type { RunSummary } from '../src/game/missions';
import { OPENER_MIN, PACE_MIN } from '../src/game/pacer';
import { defaultSave } from '../src/game/save';
import { settleRun } from '../src/game/settle';
import { SHORT_STAGE, shortRun } from '../src/game/shortrun';
import { duelOn, mountainOpen } from '../src/game/twelve';
import { mergePiece } from '../src/render/landmarkKit';
import { SitePlan, pieceCtx, siteAir } from '../src/render/landmarks';
import { OverlookPlan } from '../src/render/overlook';
import { getPalette } from '../src/render/palette';
import { LINE_LIFT, stageFinish } from '../src/render/places';
import { Mood } from '../src/sim/chaos';
import { courseFor } from '../src/sim/course';
import { MOUNTAINS } from '../src/sim/mountains';
import { decodeLog } from '../src/sim/input';
import { applyLogEvent, recordFromString, recordToString, simConfigOf, type RunRecord } from '../src/sim/replay';
import { Sim } from '../src/sim/sim';
import type { ResultsModel } from '../src/ui/contract';
import { momentText, resultsMoment, storyButton } from '../src/ui/sequence';
import { titleRide } from '../src/ui/title';
import { openGate } from '../src/game/unlock';

// A save's very first run ends at the first stage's line (21 December 2026, the owner's word: "Shorten first run"):
// game/shortrun.ts. These pin when it is one, that nothing else about a run or a record moved, and what it is worth.

const PINE = MOUNTAINS[0];
// (The first stage ends past its big wall since 26 December 2026: 1,450 m until then.)
const LINE_Z = 1758;
// (Riders who reached the line: a pool may hold one who did not.)
const pool = (JSON.parse(readFileSync('src/data/ghosts/pinecrest.json', 'utf8')) as { ghosts: { record: string; finishTick: number }[] }).ghosts.filter((g) => g.finishTick > 0);
const fresh = () => defaultSave('Ada');

/** Rides a record's own inputs, to its end or `to` ticks. */
function rideLog(r: RunRecord, to = Infinity): { sim: Sim; events: string[] } {
  const sim = new Sim(simConfigOf(r));
  const log = decodeLog(r.inputs);
  const events: string[] = [];
  for (let t = 0; t < Math.min(to, log.inputs.length); t++) {
    for (const e of log.events.get(t) ?? []) applyLogEvent(sim, e);
    sim.step(log.inputs[t]);
    for (const e of sim.events) if (e.type === 'stage' || e.type === 'finish') events.push(`${e.type}@${sim.tick}`);
  }
  return { sim, events };
}

describe('when a run is the short one', () => {
  const ask = { mountain: 'pinecrest', friend: false, other: false };
  it('a new save on Pinecrest, and nothing else', () => {
    expect(shortRun(fresh(), ask)).toBe(true);
    expect(shortRun({ ...fresh(), runs: 1 }, ask)).toBe(false);
    for (const m of ['frostfang', 'daily', 'cup', 'trial']) expect(shortRun(fresh(), { ...ask, mountain: m })).toBe(false);
    expect(shortRun(fresh(), { ...ask, friend: true })).toBe(false);
    expect(shortRun(fresh(), { ...ask, other: true })).toBe(false);
  });
});

describe('the sim', () => {
  const rec = recordFromString(pool[0].record);

  it('ends the run at the first line, and rides to it as the whole course does', () => {
    const whole = rideLog(rec);
    expect(whole.sim.finished).toBe(true);
    expect(whole.sim.lineZ).toBe(whole.sim.course.finishZ);
    expect(whole.sim.endStage).toBe(whole.sim.course.stages.length - 1);
    const at = whole.sim.stageTicks[0];
    const cut = rideLog({ ...rec, endStage: SHORT_STAGE });
    expect(cut.sim.lineZ).toBe(LINE_Z);
    expect(cut.sim.finished).toBe(true);
    expect(cut.sim.s.finishTick).toBe(at);
    expect(cut.sim.stageTicks).toEqual([at]);
    expect(cut.events.filter((e) => e.startsWith('finish'))).toHaveLength(1);
    // Tick for tick the same ride until the line.
    expect(rideLog({ ...rec, endStage: SHORT_STAGE }, at - 1).sim.hash()).toBe(rideLog(rec, at - 1).sim.hash());
  });

  it('coasts to a stop past the line', () => {
    const { sim } = rideLog({ ...rec, endStage: SHORT_STAGE });
    for (let i = 0; i < 60 * 12; i++) sim.step(0);
    expect(sim.s.crashed).toBe(false);
    expect(sim.distance).toBeGreaterThan(LINE_Z + 40);
    expect(sim.distance).toBeLessThan(LINE_Z + 400);
  });

  it('is never written in a record, so a replay of one rides the whole course', () => {
    const back = recordFromString(recordToString({ ...rec, endStage: SHORT_STAGE }));
    expect(back.endStage).toBeUndefined();
    expect(new Sim(simConfigOf(back)).lineZ).toBe(4500);
  });

  it('a wreck on it still rides home to the town', () => {
    const { sim } = rideLog({ ...rec, endStage: SHORT_STAGE }, 600);
    expect(Sim.homewardFrom(sim).lineZ).toBe(4500);
  });
});

/** Riders who all read you, each a straight run at `speed`, over a first line a third of the way down. */
function field(n: number, speed: number, line: number | null): GhostManager {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const samples = 6000;
  const f = new Float32Array(samples * FRAME_STRIDE);
  for (let i = 0; i < samples; i++) {
    f[i * FRAME_STRIDE + F_Z] = (speed * (i + 1) * SAMPLE_EVERY) / 60;
    f[i * FRAME_STRIDE + F_FLAGS] = FLAG_GROUNDED;
  }
  const g = new GhostManager();
  g.lineStage = line;
  g.setField(Array.from({ length: n }, (_, i) => ({ name: `r${i}`, kind: 'pool', score: 0, record: `rec${i}`, role: 'pack', reads: true })) as Array<Omit<GhostEntry, 'id'>>);
  const tickAt = (z: number) => Math.round((z / speed) * 60);
  for (const t of g.tracks) (g as unknown as { onMessage(m: unknown): void }).onMessage({ type: 'trajectory', id: t.entry.id, frames: f, samples, ticks: samples * SAMPLE_EVERY, crashTick: -1, finishTick: tickAt(4500), stageTicks: [tickAt(LINE_Z), tickAt(2950), tickAt(4500)], distance: 4560, tricks: new Int32Array(0) });
  return g;
}

describe('the ghosts of a short run', () => {
  it('stand at the line you race to, and keep their whole run for a rematch', () => {
    const g = field(5, 25, SHORT_STAGE);
    const whole = field(5, 25, null);
    for (const [i, t] of g.tracks.entries()) {
      expect(trackStanding(t).time).toBeLessThan(80);
      expect(trackStanding(whole.tracks[i]).time).toBeGreaterThan(170);
      expect(realStanding(t).time).toBe(realStanding(whole.tracks[i]).time);
    }
    // Read by the pacer, their times still move with their clocks.
    g.pace(60, 20, true, LINE_Z, 20);
    expect(trackStanding(g.tracks[0]).time).toBeLessThan(200);
  });

  it('wait for a rider who has stopped, where a whole run’s riders keep their floor', () => {
    const slowest = (g: GhostManager, z: number, open: number): number => {
      for (let tick = 30; tick < 60 * 40; tick += 15) g.pace(tick, Math.min(400, tick * 0.4), true, z, open);
      return Math.min(...g.tracks.slice(0, 4).map((t) => t.rate));
    };
    expect(slowest(field(5, 25, SHORT_STAGE), LINE_Z, 20)).toBeCloseTo(OPENER_MIN, 5);
    expect(slowest(field(5, 25, null), 4500, 1550)).toBeCloseTo(PACE_MIN, 5);
  });
});

describe('what it is worth', () => {
  const sum = (p: Partial<RunSummary> = {}): RunSummary => ({ mountain: 'pinecrest', biome: 'alpine', score: 4000, distance: LINE_Z, gifts: 12, lights: 20, perfects: 1, maxAirtime: 1, maxHalfTurns: 0, flips: 0, driftSeconds: 0, draftSeconds: 0, nearMisses: 0, bestCombo: 0, maxSpeed: 30, smashes: 0, gates: 0, yetiHop: false, outranAvalanche: false, ghostsPassed: 5, grudgeBeaten: false, chaos: false, seconds: 52, finished: false, finishSeconds: 0, tumbles: 0, wallRides: 0, grinds: 0, finishZ: 4500, ...p }) as RunSummary;
  const opens = (d: ReturnType<typeof fresh>) => MOUNTAINS.filter((m) => mountainOpen(d, m)).map((m) => m.id);

  it('opens no mountain, by its line or by the ghosts beaten to it; nor does a finish: only the guard beaten does', () => {
    const d = fresh();
    settleRun(d, sum({ short: true }), null, 'pinecrest');
    expect(d.runs).toBe(1);
    expect(d.ghostsPassed).toBe(0);
    expect(opens(d)).toEqual(['pinecrest']);
    settleRun(d, sum({ distance: 4500, ghostsPassed: 9, seconds: 160, finished: true, finishSeconds: 160 }), null, 'pinecrest');
    expect(opens(d)).toEqual(['pinecrest']);
    openGate(d, 'pinecrest');
    expect(opens(d)).toEqual(['pinecrest', 'frostfang']);
  });

  it('is Bram’s race: its goal is to beat them, and what that opens (DECISIONS 532)', () => {
    expect(duelOn(undefined, 0, () => true)).toMatchObject({ kind: 'duel', rider: { key: 'bram' } });
    expect(lineOf('pinecrest', 'bram')).toBe(SHORT_STAGE);
    const i = { key: 'pinecrest', mi: 0, day: '2026-12-21', biome: 'alpine', board: null, friend: null, duel: null, final: false, called: null, rematch: null, grudge: null };
    const g = runGoal(fresh(), i)!;
    expect(runGoalWords(g)).toBe('Beat Bram to open Frostfang');
    const t = titleRide({ firstVisit: true, selected: 'pinecrest', goal: g, mountains: [], twelve: null, daily: {}, missions: [] } as unknown as Parameters<typeof titleRide>[0]);
    expect(t.why).toBe('Beat Bram to open Frostfang');
  });
});

describe('its results', () => {
  const ghost = (name: string, time: number) => ({ name, kind: 'pool' as const, score: 1, time, distance: 4560, passed: false });
  const model = (over: Partial<ResultsModel> = {}): ResultsModel => ({
    score: 4000, distance: 1570, finishZ: LINE_Z, guardLine: true, finish: { seconds: 52.3, medal: 0, splits: [], bestTime: null, newBest: false }, best: 4000, newBest: false, giftsEarned: 12, wallet: 12,
    ghosts: [ghost('Mika', 54), ghost('Rook', 55), ghost('Wren', 56)], ghostsPassed: 2, missions: [], crashCause: '', bestCombo: 0, perfects: 0, maxAir: 0, mountain: 'Pinecrest', where: 'Pinecrest', mood: '', canRevive: false, canDouble: false, doubled: false, canChallenge: false, unlocked: [], runs: 1,
    runAgainLabel: { text: 'The Full Run', aria: 'The full run of Pinecrest, down to the town' }, nextUnlock: { kind: 'mountain', name: 'Frostfang Glacier', biome: 'glacier', from: 'pinecrest' } as never, ...over,
  });

  it('a win is the line’s and not the mountain’s, and names the nearest rider', () => {
    const m = resultsMoment(model());
    expect(m.kind).toBe('win');
    expect(momentText(m).replace(/\u00a0/g, ' ')).toBe('0:52.3, 1.7 s ahead of Mika');
    expect(m.fact?.name).toBe('Mika');
  });

  it('won, leads to the sled and the mountain it won; lost, back to Bram', () => {
    const rival = (over: object) => ({ name: 'Bram', full: 'Bram Oakhollow', duel: true, won: true, gap: -0.6, sled: null, ...over }) as unknown as NonNullable<ResultsModel['rival']>;
    const FROST = { id: 'frostfang', name: 'Frostfang Glacier', tagline: 'Blue ice and wind' } as unknown as NonNullable<ResultsModel['unlockedMountains']>[number];
    expect(storyButton(model({ unlockedMountains: [FROST], runAgainLabel: undefined, rival: rival({ sled: { id: 1, name: 'Tea Tray' } }) }))).toMatchObject({ label: 'Ride It', why: 'On Frostfang' });
    expect(storyButton(model({ runAgainLabel: undefined, rival: rival({ won: false, gap: 1.2 }) }))).toMatchObject({ label: 'Again', why: 'Bram is waiting at the top' });
  });
});

describe('the arch at its line', () => {
  it('stands on Pinecrest’s first line, over the air, with nothing solid in the run but the paint', () => {
    const c = courseFor(PINE.seed, false, 3);
    const s = new SitePlan(c, Mood.None).stageSite(SHORT_STAGE);
    expect(s.z).toBe(LINE_Z);
    // (No overlook's fall under its towers.)
    const over0 = new OverlookPlan(c);
    for (const side of [-1, 1]) for (let e = 0; e <= 12; e += 2) expect(over0.drop(LINE_Z, side, e)).toBeLessThanOrEqual(0.01);
    const g = mergePiece(stageFinish(pieceCtx(c, s, getPalette('alpine', Mood.None), false, false)));
    const p = g.getAttribute('position');
    const cy = Math.cos(s.yaw);
    const sy = Math.sin(s.yaw);
    let over = 0;
    let bad = 0;
    for (let i = 0; i < p.count; i++) {
      const x = s.x + p.getX(i) * cy + p.getZ(i) * sy;
      const z = s.z + p.getX(i) * sy - p.getZ(i) * cy;
      const y = s.y + p.getY(i);
      if (c.edgeExcess(x, z) >= c.edgeLimit(z)) continue;
      if (y - c.ground(x, z) <= LINE_LIFT + 0.25) continue;
      over++;
      if (y < Math.max(siteAir(s, LINE_Z - 6, LINE_Z + 6), c.ground(x, z) + 6)) bad++;
    }
    expect(over).toBeGreaterThan(100);
    expect(bad).toBe(0);
    g.dispose();
  });
});
