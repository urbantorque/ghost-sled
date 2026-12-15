import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GhostManager, JOBS_AFTER_RESULTS_MS, jobsWait } from '../src/game/ghosts';
import { STORY_TIMING } from '../src/ui/sequence';

// Round 12 (the g1 lane, G3): the bot jobs (the Daily's, the Cup's and the Trial's riders) in one worker of their own,
// made once and kept while it idles; a run that starts with a job in it ends it, and the results free the jobs from their
// first frame (JOBS_AFTER_RESULTS_MS, 0 since round-12's merge: the 2.1 s G3 first held them cost fields and showed no
// frame's gain).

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
}

const was = (globalThis as { Worker?: unknown }).Worker;
beforeEach(() => {
  FakeWorker.made = [];
  (globalThis as { Worker?: unknown }).Worker = FakeWorker;
});
afterEach(() => {
  (globalThis as { Worker?: unknown }).Worker = was;
});

/** The manager, and its bots' workers (the first worker made is the race's replays'). */
function manager(): { g: GhostManager; bots: () => FakeWorker[] } {
  const g = new GhostManager();
  return { g, bots: () => FakeWorker.made.slice(1) };
}

describe('the bot jobs in one worker', () => {
  it('posts the jobs to one worker one at a time, in the order asked, and settles each from its own answer', async () => {
    // (Round 12, the j1 lane: one at a time, so a job let finish beside a run has none queued behind it in the worker.)
    const { g, bots } = manager();
    const got: string[] = [];
    const a = g.generatePool(1, 10, 2).then((x) => got.push(`a${x.length}`));
    const b = g.generatePool(3, 10, 4).then((x) => got.push(`b${x.length}`));
    const t = g.generateTrial('2026-W50').then((x) => got.push(`t${x.ghosts.length}`));
    expect(bots().length).toBe(1);
    const w = bots()[0];
    expect(w.posted.map((m) => m.type)).toEqual(['pool']);
    const ra = w.posted[0].reqId as number;
    // (Another job's answer, or one to an ask not yet made, settles nothing and posts nothing.)
    w.say({ type: 'pool', reqId: ra + 1, ghosts: [{}, {}] });
    expect(w.posted.length).toBe(1);
    w.say({ type: 'pool', reqId: ra, ghosts: [{}] });
    expect(w.posted.map((m) => m.type)).toEqual(['pool', 'pool']);
    const rb = w.posted[1].reqId as number;
    w.say({ type: 'pool', reqId: rb, ghosts: [{}, {}] });
    expect(w.posted.map((m) => m.type)).toEqual(['pool', 'pool', 'trial']);
    const rt = w.posted[2].reqId as number;
    expect(new Set([ra, rb, rt]).size).toBe(3);
    w.say({ type: 'trial', reqId: rt, ghosts: [], tallies: [] });
    await Promise.all([a, b, t]);
    expect(got).toEqual(['a1', 'b2', 't0']);
    // (A job that is done leaves the worker idle, and it is kept.)
    expect(w.ended).toBe(false);
  });

  it('posts each job’s message whole, as its ask made it: a field the runner does not know survives', () => {
    const { g, bots } = manager();
    const made: Msg[] = [];
    const botJob = (g as unknown as { botJob: (ask: (reqId: number) => Msg, answer: () => undefined, fail: null, resolve: () => void) => void }).botJob.bind(g);
    botJob((reqId) => {
      const m = { type: 'pool', reqId, seed: 1, count: 10, salt: 2, window: true, later: { kept: [1, 2] } };
      made.push(m);
      return m;
    }, () => undefined, null, () => undefined);
    const w = bots()[0];
    expect(w.posted.length).toBe(1);
    expect(w.posted[0]).toBe(made[0]);
    expect(w.posted[0]).toEqual({ type: 'pool', reqId: made[0].reqId, seed: 1, count: 10, salt: 2, window: true, later: { kept: [1, 2] } });
  });

  it('carries f2’s window to the kept worker on every job, the Daily’s and the Cup’s pools and the Trial’s field', async () => {
    const { g, bots } = manager();
    const first = g.generatePool(1, 10, 2, 3, 600);
    const w = bots()[0];
    w.say({ type: 'pool', reqId: w.posted[0].reqId, ghosts: [] });
    await first;
    // (The worker is kept: the next jobs go to it, their asks whole, each once the last is answered.)
    void g.generatePool(5, 12, 6);
    void g.generateTrial('2026-W50', 900);
    w.say({ type: 'pool', reqId: w.posted[1].reqId, ghosts: [] });
    expect(bots().length).toBe(1);
    expect(w.posted.map((m) => [m.type, m.window])).toEqual([
      ['pool', true],
      ['pool', true],
      ['trial', true],
    ]);
    expect(w.posted[0]).toMatchObject({ seed: 1, count: 10, salt: 2, budgetRuns: 3, maxTicks: 600 });
    expect(w.posted[2]).toMatchObject({ week: '2026-W50', maxTicks: 900 });
  });

  it('holds a job asked during a run, posts it when freed, and keeps an idle worker through the next run', async () => {
    const { g, bots } = manager();
    const first = g.generatePool(1, 10, 2);
    bots()[0].say({ type: 'pool', reqId: bots()[0].posted[0].reqId, ghosts: [] });
    await first;
    g.holdJobs(true);
    expect(bots()[0].ended).toBe(false);
    const held = g.generatePool(5, 10, 6);
    expect(bots()[0].posted.length).toBe(1);
    g.holdJobs(false);
    expect(bots().length).toBe(1);
    expect(bots()[0].posted.length).toBe(2);
    bots()[0].say({ type: 'pool', reqId: bots()[0].posted[1].reqId, ghosts: [{}] });
    expect((await held).length).toBe(1);
  });

  it('ends the worker when a run starts with a job in it, and posts the job again, to a new one, when freed', async () => {
    const { g, bots } = manager();
    const job = g.generatePool(1, 10, 2);
    const old = bots()[0];
    const oldReq = old.posted[0].reqId;
    g.holdJobs(true);
    expect(old.ended).toBe(true);
    g.holdJobs(false);
    expect(bots().length).toBe(2);
    const w = bots()[1];
    expect(w.posted.map((m) => m.type)).toEqual(['pool']);
    expect(w.posted[0].reqId).not.toBe(oldReq);
    // (The ended worker's answer, had it come, is no answer now.)
    w.say({ type: 'pool', reqId: oldReq, ghosts: [{}, {}, {}] });
    w.say({ type: 'pool', reqId: w.posted[0].reqId, ghosts: [{}] });
    expect((await job).length).toBe(1);
  });

  it('fails the jobs posted to a worker that fails, and sends the next to a new one', async () => {
    const { g, bots } = manager();
    const job = g.generatePool(1, 10, 2);
    bots()[0].onerror?.({});
    expect(await job).toEqual([]);
    expect(bots()[0].ended).toBe(true);
    const next = g.generatePool(2, 10, 2);
    expect(bots().length).toBe(2);
    bots()[1].say({ type: 'error', id: -(bots()[1].posted[0].reqId as number) });
    expect(await next).toEqual([]);
  });
});

describe('the bots’ queue when things fail', () => {
  it('fails every job when no worker can be made, and makes one for the next job when it can', async () => {
    const { g } = manager();
    (globalThis as { Worker?: unknown }).Worker = class {
      constructor() {
        throw new Error('no workers here');
      }
    };
    const pool = g.generatePool(1, 10, 2);
    const trial = g.generateTrial('2026-W50');
    expect(await pool).toEqual([]);
    expect(await trial).toEqual({ ghosts: [], tallies: [] });
    (globalThis as { Worker?: unknown }).Worker = FakeWorker;
    const next = g.generatePool(3, 10, 4);
    const w = FakeWorker.made[FakeWorker.made.length - 1];
    w.say({ type: 'pool', reqId: w.posted[0].reqId, ghosts: [{}] });
    expect((await next).length).toBe(1);
  });

  it('gives a Trial that the worker could not make its empty field, and the next job its own answer', async () => {
    const { g, bots } = manager();
    const trial = g.generateTrial('2026-W50');
    const pool = g.generatePool(1, 10, 2);
    const w = bots()[0];
    w.say({ type: 'error', id: -(w.posted[0].reqId as number) });
    expect(await trial).toEqual({ ghosts: [], tallies: [] });
    w.say({ type: 'pool', reqId: w.posted[1].reqId, ghosts: [{}, {}] });
    expect((await pool).length).toBe(2);
  });

  it('takes no error from a worker it ended at a run’s start, and fails the job posted to the next one when that fails', async () => {
    const { g, bots } = manager();
    const posted = g.generatePool(1, 10, 2);
    const old = bots()[0];
    // (A run starts: the worker with a job in it is ended and the job kept, unposted; one asked now waits too.)
    g.holdJobs(true);
    const asked = g.generatePool(5, 10, 6);
    // (The ended worker's error, had it come, fails nothing: it is no longer the bots'.)
    old.onerror?.({});
    g.holdJobs(false);
    const w = bots()[1];
    expect(w.posted.length).toBe(1);
    w.onerror?.({});
    expect(await posted).toEqual([]);
    expect(w.ended).toBe(true);
    // (The job behind it was never in that worker: it goes to a new one, and settles from its answer.)
    const next = bots()[2];
    expect(next.posted.length).toBe(1);
    next.say({ type: 'pool', reqId: next.posted[0].reqId, ghosts: [{}] });
    expect((await asked).length).toBe(1);
  });

  it('fails nothing when the idle kept worker fails while a run holds the queue, and posts the held job to a new one when freed', async () => {
    const { g, bots } = manager();
    const first = g.generatePool(1, 10, 2);
    const kept = bots()[0];
    kept.say({ type: 'pool', reqId: kept.posted[0].reqId, ghosts: [{}] });
    expect((await first).length).toBe(1);
    // (A run starts with the worker idle: it is kept. A job asked now is held; then the kept worker fails.)
    g.holdJobs(true);
    expect(kept.ended).toBe(false);
    let settled = false;
    const held = g.generatePool(5, 10, 6).then((x) => {
      settled = true;
      return x;
    });
    kept.onerror?.({});
    expect(kept.ended).toBe(true);
    await Promise.resolve();
    expect(settled).toBe(false);
    // (Nothing is posted while the run holds the queue: no worker is made for it yet.)
    expect(bots().length).toBe(1);
    g.holdJobs(false);
    expect(bots().length).toBe(2);
    const w = bots()[1];
    expect(w.posted.length).toBe(1);
    w.say({ type: 'pool', reqId: w.posted[0].reqId, ghosts: [{}, {}] });
    expect((await held).length).toBe(2);
  });

  it('takes no answer from a worker it ended: a late reply to an old ask settles nothing', async () => {
    const { g, bots } = manager();
    let settled = 0;
    const job = g.generatePool(1, 10, 2).then((x) => {
      settled++;
      return x;
    });
    const old = bots()[0];
    const oldReq = old.posted[0].reqId;
    g.holdJobs(true);
    old.say({ type: 'pool', reqId: oldReq, ghosts: [{}, {}, {}] });
    await Promise.resolve();
    expect(settled).toBe(0);
    g.holdJobs(false);
    const w = bots()[1];
    old.say({ type: 'pool', reqId: w.posted[0].reqId, ghosts: [{}, {}, {}] });
    await Promise.resolve();
    expect(settled).toBe(0);
    w.say({ type: 'pool', reqId: w.posted[0].reqId, ghosts: [{}] });
    expect((await job).length).toBe(1);
  });
});

describe('when the results free the bot jobs (ghosts.ts jobsWait)', () => {
  it('runs them on the boot and the title, and holds them in a run, the reel and the ride home', () => {
    expect(jobsWait('boot', 5000, -Infinity)).toBe(false);
    expect(jobsWait('title', 5000, -Infinity)).toBe(false);
    for (const phase of ['run', 'crashed', 'finished', 'reel', 'home']) expect(jobsWait(phase, 1e6, 0)).toBe(true);
  });

  it('frees them on the results’ first frame, and on the first frame of results back from the reel or the ride home', () => {
    const up = 10_000;
    expect(JOBS_AFTER_RESULTS_MS).toBe(0);
    expect(jobsWait('results', up, up)).toBe(false);
    expect(jobsWait('results', up + 60_000, up)).toBe(false);
    const back = up + 30_000;
    expect(jobsWait('results', back, back)).toBe(false);
    // (The reel and the ride home between hold them, as a run does.)
    expect(jobsWait('reel', back - 1, up)).toBe(true);
    expect(jobsWait('home', back - 1, up)).toBe(true);
  });

  it('does not wait for the story’s button beat (ui/sequence.ts), which starts nothing here', () => {
    // (The story's own figure, imported: the jobs are freed before its beat, whatever r1 makes of it.)
    expect(STORY_TIMING.BUTTON_MS).toBeGreaterThan(0);
    expect(JOBS_AFTER_RESULTS_MS).toBeLessThan(STORY_TIMING.BUTTON_MS);
    const app = readFileSync(join(process.cwd(), 'src/game/app.ts'), 'utf8').replace(/\r\n/g, '\n');
    const beat = app.slice(app.indexOf('private resultsBeat('));
    expect(beat.slice(0, beat.indexOf('\n  }'))).not.toMatch(/holdJobs|resultsAt|ghosts\./);
  });

  it('is the app’s rule on every way into the results: each one goes through resultsUp, and no beat frees them early', () => {
    const app = readFileSync(join(process.cwd(), 'src/game/app.ts'), 'utf8').replace(/\r\n/g, '\n');
    const sets = app.match(/this\.phase = 'results';/g) ?? [];
    expect(sets.length).toBe(1);
    const up = app.slice(app.indexOf('private resultsUp(): void {'));
    expect(up.slice(0, up.indexOf('\n  }'))).toMatch(/this\.phase = 'results';\n\s*this\.resultsAt = this\.last;/);
    expect(app.match(/this\.resultsUp\(\);/g)?.length).toBeGreaterThanOrEqual(3);
    expect(app).toMatch(/this\.ghosts\.holdJobs\(jobsWait\(this\.phase, this\.last, this\.resultsAt\), jobsMayFinish\(this\.save\.data\.runs\)\);/);
    expect(app).not.toMatch(/jobsFreeAt/);
  });
});
