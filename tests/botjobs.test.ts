import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GhostManager } from '../src/game/ghosts';

// Round 12 (the g1 lane, G3): the bot jobs (the Daily's, the Cup's and the Trial's riders) in one worker of their own,
// made once and kept while it idles; a run that starts with a job in it ends it, and the results free the jobs on their
// button's beat, not on their first frame.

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
  it('posts every job to one worker in the order asked, and settles each from its own answer', async () => {
    const { g, bots } = manager();
    const got: string[] = [];
    const a = g.generatePool(1, 10, 2).then((x) => got.push(`a${x.length}`));
    const b = g.generatePool(3, 10, 4).then((x) => got.push(`b${x.length}`));
    const t = g.generateTrial('2026-W50').then((x) => got.push(`t${x.ghosts.length}`));
    expect(bots().length).toBe(1);
    const w = bots()[0];
    expect(w.posted.map((m) => m.type)).toEqual(['pool', 'pool', 'trial']);
    const [ra, rb, rt] = w.posted.map((m) => m.reqId as number);
    expect(new Set([ra, rb, rt]).size).toBe(3);
    w.say({ type: 'pool', reqId: rb, ghosts: [{}, {}] });
    w.say({ type: 'pool', reqId: ra, ghosts: [{}] });
    w.say({ type: 'trial', reqId: rt, ghosts: [], tallies: [] });
    await Promise.all([a, b, t]);
    expect(got).toEqual(['b2', 'a1', 't0']);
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

describe('the results free the bot jobs on their button’s beat (app.ts)', () => {
  const app = readFileSync(join(process.cwd(), 'src/game/app.ts'), 'utf8');
  const seq = readFileSync(join(process.cwd(), 'src/ui/sequence.ts'), 'utf8');

  it('holds them through the results’ first two seconds: the button’s beat, or a frame after its time', () => {
    expect(app).toMatch(/this\.ghosts\.holdJobs\(!\(this\.phase === 'title' \|\| this\.phase === 'boot' \|\| \(this\.phase === 'results' && this\.last >= this\.jobsFreeAt\)\)\);/);
    expect(app).toMatch(/this\.phase = 'results';\r?\n\s*this\.jobsFreeAt = this\.last \+ JOBS_AFTER_RESULTS_MS;/);
    expect(app).toMatch(/if \(kind === 'button'\) this\.jobsFreeAt = 0;/);
    const button = Number(/BUTTON_MS: (\d+)/.exec(seq)?.[1]);
    const after = Number(/const JOBS_AFTER_RESULTS_MS = (\d+);/.exec(app)?.[1]);
    expect(button).toBeGreaterThan(0);
    expect(after).toBeGreaterThanOrEqual(button);
    expect(after - button).toBeLessThanOrEqual(100);
  });
});
