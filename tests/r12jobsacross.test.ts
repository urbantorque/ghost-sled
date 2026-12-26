import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RIDE_STEPS, generatePool } from '../src/bot/pool';
import type { WorkerIn, WorkerOut } from '../src/game/ghostdata';
import { GhostManager, JOB_KEPT_FROM, JOB_KEPT_STEPS, JOB_STALL_MS, JOB_STALL_STEPS, type JobPace, jobKept, jobShare, jobsMayFinish, jobsWait, poolAsk, trialAsk } from '../src/game/ghosts';
import { trialFor } from '../src/game/trial';
import { CROWD, RACERS, SIGNED, trialField } from '../src/game/trialfield';

// Round 12, the j1 lane (DECISIONS 473): a bot job past half its time when a run starts (Ride or Ride Again) is let finish
// beside the run, in the bots' kept worker, and its field is kept as if it had finished on the results. A job under half
// is ended as before and begun again at the next results. Its half is read from its own progress, as the worker tells it
// with the time on its own clock: the time it has run against the time its steps left would take at the rate it tells
// them now, so it holds on any CPU. A stall (a frozen worker) is no time run, and a worker silent too long is ended. A
// fresh save's first ride keeps every core. The field is the same, byte for byte, however it ends.

interface Msg {
  type: string;
  reqId?: number;
  [k: string]: unknown;
}

class FakeWorker {
  static made: FakeWorker[] = [];
  posted: Msg[] = [];
  ended = false;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  constructor() {
    FakeWorker.made.push(this);
  }
  postMessage(m: Msg): void {
    this.posted.push(m);
  }
  terminate(): void {
    this.ended = true;
  }
  say(m: unknown): void {
    this.onmessage?.({ data: m });
  }
  /** The job last posted to it. */
  get ask(): Msg {
    return this.posted[this.posted.length - 1];
  }
  /** Tells the last job's progress at `at` ms, as ghost.worker.ts does after each step (the page's clock and the
   *  worker's are one here, and the page hears it at once). */
  told(done: number, at: number, of = DAILY_STEPS): void {
    clock = Math.max(clock, at);
    this.say({ type: 'progress', reqId: this.ask.reqId, done, of, at });
  }
  /** A job's words to `at` ms after it was posted at `from`: its first ride, then `done` steps, at a steady rate. */
  ran(done: number, from: number, at: number, of = DAILY_STEPS): void {
    this.told(RIDE_STEPS, from + (at - from) / 10, of);
    this.told(done, at, of);
  }
  /** Past half its time: 3 s in, 40 steps of 65 (its rate leaves 1.8 s: 63%). */
  pastHalf(from = clock, of = DAILY_STEPS): void {
    this.ran(Math.round(of * 0.62), from, from + 3000, of);
  }
  /** Under half its time: 3 s in, 20 steps of 65 (its rate leaves 6.8 s: 31%). */
  underHalf(from = clock, of = DAILY_STEPS): void {
    this.ran(Math.round(of * 0.31), from, from + 3000, of);
  }
  /** Answers the last job as the worker would: the field it made. */
  answer(ghosts: unknown[] = [{ name: 'a' }]): unknown[] {
    const m = this.ask;
    this.say(m.type === 'trial' ? { type: 'trial', reqId: m.reqId, ghosts, tallies: [] } : { type: 'pool', reqId: m.reqId, ghosts });
    return ghosts;
  }
}

/** A Daily's job as the worker counts it: 25 rides (three signature riders, 16 of the crowd, two racers of three tries)
 *  of RIDE_STEPS each, and up to 15 kept riders' falls read again, one each. */
const DAILY_STEPS = 25 * RIDE_STEPS + 15;

/** The page's clock (performance.now()), ms: a job is posted at it, and a run's start reads it. */
let clock = 0;

const was = (globalThis as { Worker?: unknown }).Worker;
beforeEach(() => {
  FakeWorker.made = [];
  (globalThis as { Worker?: unknown }).Worker = FakeWorker;
  clock = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
});
afterEach(() => {
  (globalThis as { Worker?: unknown }).Worker = was;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/**
 * The app's frame as app.ts frameBody drives the jobs: `holdJobs(jobsWait(phase, now, resultsAt), jobsMayFinish(runs))`
 * every frame. A run's countdown and its ride are one phase, 'run' (app.ts startRun); its end beats are 'crashed' and
 * 'finished'; `runs` is the save's runs before this one (settle.ts counts a run at its results).
 */
class Session {
  readonly g = new GhostManager();
  phase = 'title';
  now = 1000;
  resultsAt = -Infinity;
  constructor(public runs = 50) {
    this.frame();
  }
  /** The bots' workers (the first worker made is the race's replays'). */
  get bots(): FakeWorker[] {
    return FakeWorker.made.slice(1);
  }
  get w(): FakeWorker {
    return this.bots[this.bots.length - 1];
  }
  frame(): void {
    this.now += 16;
    this.g.holdJobs(jobsWait(this.phase, this.now, this.resultsAt), jobsMayFinish(this.runs));
  }
  go(phase: string): void {
    this.phase = phase;
    if (phase === 'results') this.resultsAt = this.now;
    this.frame();
  }
  /** Ride or Ride Again: the run's first frame (its countdown). */
  ride(): void {
    this.go('run');
  }
  /** A run to its results: the finish's beat, then the results (where settle.ts counts it). */
  finish(): void {
    this.go('finished');
    this.runs++;
    this.go('results');
  }
}

/** A job posted at 0 that has told these words: its steps done, and the time on its worker's clock; the page heard each as
 *  it was told, unless `heard` says when it heard its first and its last. */
const pace = (told: [number, number][], of = DAILY_STEPS, heard?: [number, number]): JobPace => ({
  posted: 0,
  done: told.length ? told[told.length - 1][0] : 0,
  of,
  told,
  heard: heard ?? (told.length ? [told[0][1], told[told.length - 1][1]] : [0, 0]),
});

describe('the rule: a job’s half is its time, read from its own progress', () => {
  it('is the time it has run against the time its steps left would take at the rate it has told them', () => {
    expect(JOB_KEPT_FROM).toBe(0.5);
    // (Posted at 0, its first ride told at 1 s, 30 steps at 5 s: 1/7 s a step, 35 steps left, 5 s.)
    const j = pace([
      [RIDE_STEPS, 1000],
      [30, 5000],
    ]);
    expect(jobShare(j, 5000)).toBeCloseTo(0.5, 9);
    expect(jobKept(j, 5000)).toBe(true);
    expect(jobKept({ ...j, posted: 1 }, 5000)).toBe(false);
    // (The time since its last word counts as time run, up to four rides at its rate.)
    expect(jobShare(j, 5200)).toBeCloseTo(5200 / 10_200, 9);
  });

  it('counts its worker’s start and its first ride’s set-up as time run: a new worker’s Daily at 4x, 46% told, has run 51%', () => {
    // (b-t4-d6-1, notes/r12-j1.md: posted, its first ride told 1.48 s on, 30 steps of 65 at 6.57 s, and Ride Again.)
    const j = pace([
      [RIDE_STEPS, 1480],
      [30, 6570],
    ]);
    expect(30 / DAILY_STEPS).toBeLessThan(0.5);
    expect(jobShare(j, 6570)).toBeGreaterThan(0.5);
    expect(jobKept(j, 6570)).toBe(true);
    // (At 6x the same Daily had told 24 at 7.36 s, its first ride at 1.64 s: 41%, ended.)
    expect(
      jobKept(
        pace([
          [RIDE_STEPS, 1640],
          [24, 7360],
        ]),
        7360,
      ),
    ).toBe(false);
  });

  it('reads the rate its steps come at now, over the later half of those told: a slow start is behind it', () => {
    // (A new worker on a slow CPU: its first rides slow, 300 ms a step to 12 steps, then 100 ms a step to 30, at 5.8 s.
    // From its first word the rate is 171 ms a step and the job reads 49%; at its rate now, 100 ms, it has run 62%.)
    const j = pace([
      [RIDE_STEPS, 1000],
      [12, 4000],
      [30, 5800],
    ]);
    expect(jobShare(j, 5800)).toBeCloseTo(5800 / (5800 + 35 * 100), 9);
    expect(jobKept(j, 5800)).toBe(true);
    // (Every word counts toward the later half: at 40 steps the rate is read from the word at 20 or past it.)
    const k = pace([
      [RIDE_STEPS, 1000],
      [12, 4000],
      [20, 4800],
      [40, 6800],
    ]);
    expect(jobShare(k, 6800)).toBeCloseTo(6800 / (6800 + 25 * 100), 9);
  });

  it('holds on any CPU: a device that tells each step k times slower has run the same share at k times the time', () => {
    const words: [number, number][] = [
      [RIDE_STEPS, 1480],
      [14, 3900],
      [30, 6570],
    ];
    const j = pace(words);
    for (const k of [0.5, 2, 6]) {
      const slow = pace(words.map(([d, at]) => [d, at * k]));
      expect(jobShare(slow, 6570 * k)).toBeCloseTo(jobShare(j, 6570), 9);
    }
  });

  it('needs 30% of its steps told, however its time reads: a misread never leaves more than 70% of a job beside a run', () => {
    expect(JOB_KEPT_STEPS).toBe(0.3);
    // (Its first word slow, 15 rides in (a new worker on a busy page), then 100 ms a step: 19 steps of 65 at 4.7 s, 4.6 s
    // left, 51% of its time with 29% of its steps.)
    const j = pace([
      [RIDE_STEPS, 3000],
      [10, 3800],
      [19, 4700],
    ]);
    expect(19 / DAILY_STEPS).toBeLessThan(JOB_KEPT_STEPS);
    expect(jobShare(j, 4700)).toBeCloseTo(4700 / 9300, 9);
    expect(jobKept(j, 4700)).toBe(false);
    // (At 20 steps, 31%, it is kept.)
    expect(
      jobKept(
        pace([
          [RIDE_STEPS, 3000],
          [10, 3800],
          [20, 4800],
        ]),
        4800,
      ),
    ).toBe(true);
  });

  it('leaves a stall out of its time: a worker frozen 30 s early is not past half a few rides after it wakes', () => {
    // (The critic's j1: 150 ms a step; three words, then 30 s frozen (an app switch), then four more. Counted from its
    // post the stall is time run, its later rate 150 ms a step, and it reads 81% at 22% of its steps.)
    const words: [number, number][] = [
      [2, 1000],
      [4, 1300],
      [6, 1600],
      [8, 31_900],
      [10, 32_200],
      [12, 32_500],
      [14, 32_800],
    ];
    const j = pace(words);
    expect(32_900 / (32_900 + 51 * 150)).toBeGreaterThan(0.8);
    // (Its stall counts four times its two steps at its rate, 1.2 s: it has run 3.8 s of its 11.45.)
    expect(jobShare(j, 32_900)).toBeCloseTo(3800 / (3800 + 51 * 150), 9);
    expect(jobKept(j, 32_900)).toBe(false);
    // (Frozen before its first word: its post to its first word counts 32 steps at its rate at most, as long as a new
    // worker's start on a busy page and half again. At 24 steps, 37%, it reads 57%, not 85%: kept, 63% of it to come.)
    const late = pace([
      [2, 31_000],
      [4, 31_300],
      [6, 31_600],
      [8, 31_900],
      [10, 32_200],
      [24, 34_300],
    ]);
    expect(jobShare(late, 34_300)).toBeCloseTo((32 * 150 + 3300) / (32 * 150 + 3300 + 41 * 150), 9);
    // (At 14 steps, 22%, it is ended whatever it reads.)
    expect(jobKept(pace(late.told.slice(0, 5).concat([[14, 32_800]])), 32_800)).toBe(false);
    // (Frozen after its last word, and Ride Again as it wakes: four rides of the silence count, no more.)
    const quiet = pace([
      [2, 1000],
      [10, 2200],
      [20, 3700],
    ]);
    expect(jobShare(quiet, 3700 + 1900)).toBeCloseTo((3700 + 8 * 150) / (3700 + 8 * 150 + 45 * 150), 9);
  });

  it('counts a slow job’s own time in full: a new worker’s slow start and its words heard late behind a long frame', () => {
    // (At 6x: 250 ms a step, its first word 10 rides after its post on a busy page, words steady after; at half its time
    // the page heard its last word 1.5 rides ago, behind the run's long first frame.)
    const words: [number, number][] = [[2, 5000]];
    for (let d = 4; d <= 30; d += 2) words.push([d, 5000 + (d - 2) * 250]);
    const j = pace(words, DAILY_STEPS);
    const last = words[words.length - 1][1];
    const now = last + 750;
    // (Its true time: 12.75 s run, 35 steps left at 250 ms, 8.75 s: 59%.)
    expect(jobShare(j, now)).toBeCloseTo(now / (now + 35 * 250), 9);
    expect(jobKept(j, now)).toBe(true);
    // (A steady job at the 6x pages' pace, its first ride 2.5 s in: at 30 steps it has run 9.5 s of 18.25, kept; at 26,
    // 8.5 s of 18.25, ended.)
    const steady = (to: number): JobPace => {
      const w: [number, number][] = [[2, 2500]];
      for (let d = 4; d <= to; d += 2) w.push([d, 2500 + (d - 2) * 250]);
      return pace(w);
    };
    expect(jobShare(steady(30), 9500)).toBeCloseTo(9500 / 18_250, 9);
    expect(jobKept(steady(30), 9500)).toBe(true);
    expect(jobKept(steady(26), 8500)).toBe(false);
  });

  it('is stalled when it has been silent ten rides at its rate (and 2 s at least): under half, so a run’s start ends it', () => {
    expect(JOB_STALL_STEPS).toBe(20);
    expect(JOB_STALL_MS).toBe(2000);
    // (250 ms a step: twenty steps is 5 s. Past half while it talks; silent 5 s and a little, stalled.)
    const words: [number, number][] = [[2, 1000]];
    for (let d = 4; d <= 44; d += 2) words.push([d, 1000 + (d - 2) * 250]);
    const j = pace(words);
    const last = words[words.length - 1][1];
    expect(jobKept(j, last + 4999)).toBe(true);
    expect(jobShare(j, last + 5001)).toBe(0);
    // (A quick worker, 50 ms a step: twenty steps is 1 s, so 2 s holds it.)
    const quick: [number, number][] = [[2, 200]];
    for (let d = 4; d <= 44; d += 2) quick.push([d, 200 + (d - 2) * 50]);
    const q = pace(quick);
    const qLast = quick[quick.length - 1][1];
    expect(jobKept(q, qLast + 1999)).toBe(true);
    expect(jobKept(q, qLast + 2001)).toBe(false);
  });

  it('reads no rate from words its clock cannot tell apart: a clock clamped coarser than its steps never reads it whole', () => {
    // (The critic's j2: a privacy browser clamps performance.now() to 16.7 or 100 ms, and a quick laptop rides in 70.)
    expect(jobShare(pace([[2, 1000], [4, 1000]]), 1000)).toBe(0);
    expect(jobKept(pace([[2, 1000], [4, 1000]]), 1000)).toBe(false);
    // (A Daily at 35 ms a step, 2.3 s in all, its words timed on a clamped clock: it is never read whole before its
    // last step, and never kept before a third of its time has run.)
    for (const grain of [16.7, 100]) {
      const clamp = (t: number): number => Math.floor(t / grain) * grain;
      const told: [number, number][] = [];
      for (let d = 2; d < DAILY_STEPS; d += d < 50 ? 2 : 1) {
        const t = 50 + d * 35;
        told.push([d, clamp(t)]);
        const j: JobPace = { posted: 0, done: d, of: DAILY_STEPS, told: [...told], heard: [clamp(50 + 70), clamp(t)] };
        const share = jobShare(j, clamp(t));
        expect(share).toBeLessThan(1);
        if (t < (50 + DAILY_STEPS * 35) / 3) expect(jobKept(j, clamp(t))).toBe(false);
      }
    }
  });

  it('is under half while a job has told nothing, or one word only (no rate yet), and whole once it has told its last step', () => {
    expect(jobKept(pace([], 0), 60_000)).toBe(false);
    expect(jobKept(pace([]), 60_000)).toBe(false);
    expect(jobKept(pace([[40, 900]]), 60_000)).toBe(false);
    expect(jobShare(pace([[DAILY_STEPS, 900]]), 1000)).toBe(1);
  });

  it('reads the rate from the worker’s own times, so words a busy page hears together still read right', () => {
    const s = new Session();
    s.go('results');
    void s.g.generatePool(1, 10, 2);
    const w = s.w;
    // (The page hears the words together at 3 s; the worker told its first ride at 0.3 s and 20 steps at 2.9 s.)
    clock = 3000;
    w.say({ type: 'progress', reqId: w.ask.reqId, done: RIDE_STEPS, of: DAILY_STEPS, at: 300 });
    w.say({ type: 'progress', reqId: w.ask.reqId, done: 20, of: DAILY_STEPS, at: 2900 });
    s.ride();
    expect(w.ended).toBe(true);
  });

  it('lets a job finish on every run but a fresh save’s first', () => {
    expect(jobsMayFinish(0)).toBe(false);
    expect(jobsMayFinish(1)).toBe(true);
    expect(jobsMayFinish(50)).toBe(true);
  });

  it('is the app’s every frame, from the save’s runs before this one', () => {
    const app = readFileSync(join(process.cwd(), 'src/game/app.ts'), 'utf8');
    expect(app).toMatch(/this\.ghosts\.holdJobs\(jobsWait\(this\.phase, this\.last, this\.resultsAt\), jobsMayFinish\(this\.save\.data\.runs\)\);/);
    // (A run is counted at its results, not its start: settle.ts, so a fresh save's first ride reads 0.)
    const settle = readFileSync(join(process.cwd(), 'src/game/settle.ts'), 'utf8');
    expect(settle).toMatch(/if \(!prior\) d\.runs\+\+;/);
  });

  it('lands a field off the title as on it: an empty Trial puts the Trial down in a run too, so Ride never waits on it', () => {
    // (The critic's j3: app.ts generateTrial's answer. Before, the pick went down only on the title; a field let finish
    // beside a run lands off it, and an empty one left Ride waiting (rivalsComing) on a Trial not asked again that week.)
    const app = readFileSync(join(process.cwd(), 'src/game/app.ts'), 'utf8');
    const at = app.indexOf('void this.ghosts.generateTrial(');
    const then = app.slice(at, app.indexOf('});', at));
    expect(then).toMatch(/const picked = this\.trialPick;\s*if \(picked && !this\.trialReady\) this\.trialPick = false;\s*if \(picked && this\.phase === 'title'\) this\.showMountain\(\);/);
    // (The answer reads the phase only to redraw the title, twice; and Ride waits on a picked Trial not ready, which is
    // why the pick must go down wherever an empty field lands.)
    expect(then.match(/this\.phase === 'title'/g)?.length).toBe(2);
    expect(app).toMatch(/return \(this\.mountain === this\.daily && !this\.dailyReady\) \|\| \(this\.mountain === this\.cup && !this\.cupReady\) \|\| \(this\.trialPick && !this\.trialReady\);/);
  });
});

describe('a job past half across Ride Again', () => {
  it('finishes beside the run in the same worker, asked once, and its field is the answer to that one ask', async () => {
    const s = new Session();
    s.go('results');
    let field: unknown = null;
    const daily = s.g.generatePool(1, 10, 2, 16, 12_600).then((f) => (field = f));
    const w = s.w;
    w.pastHalf();
    s.ride();
    expect(w.ended).toBe(false);
    s.frame();
    // (Its answer comes in the run: the field is that answer, whole.)
    const made = w.answer([{ name: 'x' }, { name: 'y' }]);
    await daily;
    expect(field).toBe(made);
    expect(w.posted.filter((m) => m.type === 'pool').length).toBe(1);
    expect(s.bots.length).toBe(1);
  });

  it('starts no job after it while the run holds them: the next waits for the results, in the same kept worker', async () => {
    const s = new Session();
    s.go('results');
    const later: { cup?: Promise<unknown[]> } = {};
    // (As app.ts generateDaily asks the Cup's job from the Daily's answer.)
    const daily = s.g.generatePool(1, 10, 2).then(() => {
      later.cup = s.g.generatePool(3, 10, 4);
    });
    const w = s.w;
    w.ran(DAILY_STEPS - 3, 0, 3000);
    s.ride();
    w.answer();
    await daily;
    expect(later.cup).toBeDefined();
    s.frame();
    expect(w.posted.length).toBe(1);
    s.finish();
    expect(s.bots.length).toBe(1);
    expect(w.posted.map((m) => m.type)).toEqual(['pool', 'pool']);
    w.answer([{}, {}, {}]);
    expect((await later.cup!).length).toBe(3);
  });

  it('settles during the next run’s countdown, its ride or its end beat, and the next job goes at the results’ first frame', async () => {
    for (const at of ['run', 'ride', 'finished', 'crashed']) {
      FakeWorker.made = [];
      clock = 0;
      const s = new Session();
      s.go('results');
      let done = false;
      const job = s.g.generateTrial('2026-W50').then(() => (done = true));
      const w = s.w;
      w.pastHalf(0, 75);
      s.ride();
      if (at === 'ride') for (let i = 0; i < 120; i++) s.frame();
      if (at === 'finished' || at === 'crashed') s.go(at);
      const next = s.g.generatePool(5, 10, 6);
      w.answer([]);
      await job;
      expect(done).toBe(true);
      expect(w.ended).toBe(false);
      // (Nothing else is posted while the run, or its end beat, holds the jobs.)
      for (let i = 0; i < 10; i++) s.frame();
      expect(w.posted.length).toBe(1);
      s.go('results');
      expect(w.posted.map((m) => m.type)).toEqual(['trial', 'pool']);
      w.answer([{}]);
      expect((await next).length).toBe(1);
    }
  });

  it('ends a worker fallen silent, past half or not, and begins its job again at the next results in a new worker', async () => {
    const s = new Session();
    s.go('results');
    let field: unknown = null;
    const daily = s.g.generatePool(1, 10, 2).then((f) => (field = f));
    const old = s.w;
    old.pastHalf();
    // (It says nothing more: no answer, no error. A minute on, Ride Again.)
    clock += 60_000;
    s.ride();
    expect(old.ended).toBe(true);
    s.finish();
    const w = s.w;
    expect(w).not.toBe(old);
    expect(w.ask.type).toBe('pool');
    const made = w.answer([{ name: 'z' }]);
    await daily;
    expect(field).toBe(made);
  });

  it('takes no progress from a worker it has ended, nor progress for another job', () => {
    const s = new Session();
    s.go('results');
    void s.g.generatePool(1, 10, 2);
    const old = s.w;
    const oldReq = old.ask.reqId;
    old.underHalf();
    s.ride();
    expect(old.ended).toBe(true);
    s.finish();
    const w = s.w;
    expect(w).not.toBe(old);
    // (The ended worker's word for its old ask, or for the new one, and a word for no job in flight, change nothing.)
    old.say({ type: 'progress', reqId: oldReq, done: DAILY_STEPS, of: DAILY_STEPS, at: clock });
    old.say({ type: 'progress', reqId: w.ask.reqId, done: DAILY_STEPS, of: DAILY_STEPS, at: clock });
    w.say({ type: 'progress', reqId: (w.ask.reqId as number) + 7, done: DAILY_STEPS, of: DAILY_STEPS, at: clock });
    s.ride();
    expect(w.ended).toBe(true);
  });
});

describe('a job under half at Ride Again', () => {
  it('is ended as before, and begun again from the start at the next results, in a new worker', async () => {
    const s = new Session();
    s.go('results');
    const job = s.g.generatePool(1, 10, 2);
    const old = s.w;
    old.underHalf();
    s.ride();
    expect(old.ended).toBe(true);
    for (let i = 0; i < 30; i++) s.frame();
    expect(s.bots.length).toBe(1);
    s.finish();
    expect(s.bots.length).toBe(2);
    const w = s.w;
    expect(w.ask.reqId).not.toBe(old.ask.reqId);
    // (Begun again, it has told nothing: the next Ride Again ends it too, whatever the last worker had told.)
    s.ride();
    expect(w.ended).toBe(true);
    s.finish();
    s.w.answer([{}, {}]);
    expect((await job).length).toBe(2);
  });

  it('is ended when it has told nothing yet', () => {
    const s = new Session();
    s.go('results');
    void s.g.generatePool(1, 10, 2);
    const w = s.w;
    s.ride();
    expect(w.ended).toBe(true);
  });
});

describe('two Ride Agains in a row', () => {
  it('a job past half at the first, still running at the next results, is kept at the second and settles in run 3', async () => {
    const s = new Session();
    s.go('results');
    const job = s.g.generatePool(1, 10, 2);
    const w = s.w;
    w.pastHalf();
    s.ride();
    // (A short run: its results come before the job is done. The job runs on; nothing is posted beside it.)
    w.told(46, 3500);
    s.finish();
    expect(w.posted.length).toBe(1);
    w.told(52, 4000);
    s.ride();
    expect(w.ended).toBe(false);
    w.answer([{}, {}, {}, {}]);
    expect((await job).length).toBe(4);
    expect(s.bots.length).toBe(1);
  });

  it('a job ended at the first, begun again and under half at the second, is ended again and begun again after it', async () => {
    const s = new Session();
    s.go('results');
    const job = s.g.generatePool(1, 10, 2);
    s.w.underHalf();
    s.ride();
    s.finish();
    const second = s.w;
    second.underHalf();
    s.ride();
    expect(second.ended).toBe(true);
    s.finish();
    const third = s.w;
    expect(third).not.toBe(second);
    third.pastHalf();
    s.ride();
    expect(third.ended).toBe(false);
    third.answer([{}]);
    expect((await job).length).toBe(1);
  });
});

describe('leaving to the title', () => {
  it('a job kept across Ride Again runs on through the title, and the next goes as it answers (the title holds nothing)', async () => {
    const s = new Session();
    s.go('results');
    const later: { cup?: Promise<unknown[]> } = {};
    const daily = s.g.generatePool(1, 10, 2).then(() => {
      later.cup = s.g.generatePool(3, 10, 4);
    });
    const w = s.w;
    w.pastHalf();
    s.ride();
    // (The player leaves the run for the title: app.ts home.)
    s.go('title');
    expect(w.ended).toBe(false);
    expect(w.posted.length).toBe(1);
    w.answer();
    await daily;
    expect(w.posted.map((m) => m.type)).toEqual(['pool', 'pool']);
    w.answer([{}, {}]);
    expect((await later.cup!).length).toBe(2);
  });

  it('a job in flight when the results go to the title carries on untouched, and is judged afresh at the next Ride', () => {
    const s = new Session();
    s.go('results');
    void s.g.generatePool(1, 10, 2);
    const w = s.w;
    w.told(RIDE_STEPS, 300);
    s.go('title');
    expect(w.ended).toBe(false);
    for (let i = 0; i < 60; i++) s.frame();
    // (A slow stretch on the title: 20 steps at 3 s, so 45 more would take 6.8 s.)
    w.told(20, 3000);
    s.ride();
    expect(w.ended).toBe(true);
  });
});

describe('a fresh save', () => {
  it('its first ride ends the title’s job, past half or not, as before: the first ride keeps every core', () => {
    const s = new Session(0);
    void s.g.generatePool(1, 10, 2);
    const w = s.w;
    w.ran(DAILY_STEPS - 1, 0, 3000);
    s.ride();
    expect(w.ended).toBe(true);
  });

  it('from its first Ride Again the rule holds, by the job’s own progress: no job before it, no time kept from one', async () => {
    const s = new Session(0);
    s.ride();
    s.finish();
    expect(s.runs).toBe(1);
    // (The session's first job, in a manager that has never had one answered.)
    const job = s.g.generatePool(1, 10, 2);
    const w = s.w;
    w.pastHalf();
    s.ride();
    expect(w.ended).toBe(false);
    w.answer([{}, {}]);
    expect((await job).length).toBe(2);
  });
});

describe('the field is the one a job makes with no Ride Again', () => {
  it('the pool the worker answers is the pool made without a word of progress, byte for byte', async () => {
    const out: WorkerOut[] = [];
    const me: { postMessage: (m: WorkerOut) => void; onmessage: ((e: { data: WorkerIn }) => void) | null } = { postMessage: (m) => out.push(m), onmessage: null };
    vi.stubGlobal('self', me);
    await import('../src/workers/ghost.worker');
    const ask = poolAsk(11, 0x51ed, 3, 5, 3, 60 * 12);
    me.onmessage!({ data: ask });
    me.onmessage!({ data: trialAsk(12, '2026-W50', 60 * 6) });
    const pool = out.find((m) => m.type === 'pool') as Extract<WorkerOut, { type: 'pool' }>;
    const trial = out.find((m) => m.type === 'trial') as Extract<WorkerOut, { type: 'trial' }>;
    // (As the worker asks the pool, with nothing told.)
    const plain = generatePool(0x51ed, 3, 5, { budgetRuns: 3, maxTicks: 60 * 12, riders: 3, fast: 2, fastTries: 3, window: true, core: 3 });
    expect(JSON.stringify(pool.ghosts)).toBe(JSON.stringify(plain));
    const field = trialField(trialFor('2026-W50'), 60 * 6, true, undefined, 3);
    expect(JSON.stringify(trial.ghosts)).toBe(JSON.stringify(field.map((r) => r.ghost)));
    expect(JSON.stringify(trial.tallies)).toBe(JSON.stringify(field.map((r) => r.tally)));
    // (Each job told its progress before its answer, step by step, under its own ask.)
    for (const [reqId, answer] of [
      [11, pool],
      [12, trial],
    ] as const) {
      const told = out.filter((m): m is Extract<WorkerOut, { type: 'progress' }> => m.type === 'progress' && m.reqId === reqId);
      expect(told.length).toBeGreaterThan(5);
      expect(out.indexOf(told[told.length - 1])).toBeLessThan(out.indexOf(answer));
      for (let i = 1; i < told.length; i++) {
        expect(told[i].done).toBeGreaterThan(told[i - 1].done);
        expect(told[i].at).toBeGreaterThanOrEqual(told[i - 1].at);
      }
      expect(told[told.length - 1].done).toBeLessThanOrEqual(told[0].of);
    }
  });

  it('counts a ride RIDE_STEPS and a replay one, to the last step of a Trial, and of a pool that keeps every rider', () => {
    expect(RIDE_STEPS).toBe(2);
    const rides = SIGNED + CROWD + RACERS;
    const trial: number[][] = [];
    trialField(trialFor('2026-W50'), 60 * 4, true, (done, of) => trial.push([done, of]));
    expect(trial.length).toBe(rides * 2);
    expect(trial[0]).toEqual([RIDE_STEPS, rides * (RIDE_STEPS + 1)]);
    expect(trial[rides - 1][0]).toBe(rides * RIDE_STEPS);
    expect(trial[trial.length - 1]).toEqual([rides * (RIDE_STEPS + 1), rides * (RIDE_STEPS + 1)]);
    // (A pool counts up to every rider it may keep: two of the crowd, three signed, two racers here.)
    const pool: number[][] = [];
    const g = generatePool(0x51ed, 2, 5, { budgetRuns: 2, maxTicks: 60 * 12, riders: 3, fast: 2, fastTries: 3, window: true, progress: (d, n) => pool.push([d, n]) });
    const poolRides = 3 + 2 + 2 * 3;
    const of = poolRides * RIDE_STEPS + 2 + 3 + 2;
    expect(pool.every(([, n]) => n === of)).toBe(true);
    expect(pool[poolRides - 1][0]).toBe(poolRides * RIDE_STEPS);
    expect(pool.length).toBe(poolRides + g.length);
    expect(pool[pool.length - 1][0]).toBe(poolRides * RIDE_STEPS + g.length);
  });
});
