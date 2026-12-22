/// <reference lib="webworker" />
import { generatePool, type PoolRun } from '../bot/pool';
import { trialFor } from '../game/trial';
import { trialField } from '../game/trialfield';
import { recordFromString, replayRecord } from '../sim/replay';
import { FALL_DOWN, FALL_FALLING, FALL_UP } from '../sim/sim';
import {
  F_AIRPITCH,
  F_AIRYAW,
  F_CARVE,
  F_FLAGS,
  F_HEADING,
  F_LEAN,
  F_SPEED,
  F_X,
  F_Y,
  F_Z,
  FLAG_CRASHED,
  FLAG_DASHING,
  FLAG_DRIFTING,
  FLAG_GROUNDED,
  FLAG_WARDED,
  FLAG_FALLING,
  FLAG_DOWN,
  FLAG_UP,
  FRAME_STRIDE,
  SAMPLE_EVERY,
  packTrick,
  WorkerIn,
  WorkerOut,
} from '../game/ghostdata';

// Replays ghost runs through the real Sim off the main thread and streams back compact
// trajectories. Also runs the bot to generate the Daily Mountain's fresh rivals.

const ctx = self as unknown as DedicatedWorkerGlobalScope;

function post(msg: WorkerOut, transfer: Transferable[] = []): void {
  ctx.postMessage(msg, transfer);
}

function replay(id: number, recordStr: string): void {
  try {
    const rec = recordFromString(recordStr);
    const cap = Math.ceil((rec.ticks + 4) / SAMPLE_EVERY) + 2;
    let frames = new Float32Array(cap * FRAME_STRIDE);
    let n = 0;
    const tricks: number[] = [];
    let crashTick = -1;
    const stageTicks: number[] = [];
    let finishTick = -1;
    const sim = replayRecord(rec, (s) => {
      for (const e of s.events) {
        // A ghost that finished is over the line, not wrecked there: the crash door stays shut for it.
        if (e.type === 'stage') stageTicks.push(e.tick);
        if (e.type === 'finish') finishTick = e.tick;
        if (e.type === 'land' && (e.quality === 'perfect' || e.halfTurns > 0 || e.flips > 0)) {
          tricks.push(s.tick, e.quality === 'perfect' ? 1 : e.quality === 'sketchy' ? 2 : 0, e.halfTurns, e.flips);
        }
        if (e.type === 'crash' && crashTick < 0) crashTick = s.tick;
      }
      if (s.tick % SAMPLE_EVERY !== 0) return;
      if ((n + 1) * FRAME_STRIDE > frames.length) {
        const grown = new Float32Array(frames.length * 2);
        grown.set(frames);
        frames = grown;
      }
      const st = s.s;
      const o = n * FRAME_STRIDE;
      frames[o + F_X] = st.x;
      frames[o + F_Y] = st.y;
      frames[o + F_Z] = st.z;
      frames[o + F_HEADING] = st.heading;
      frames[o + F_AIRYAW] = st.airYaw;
      frames[o + F_AIRPITCH] = st.airPitch;
      frames[o + F_LEAN] = st.lean;
      frames[o + F_SPEED] = st.speed;
      frames[o + F_FLAGS] = (st.grounded ? FLAG_GROUNDED : 0) | (st.drifting ? FLAG_DRIFTING : 0) | (st.crashed ? FLAG_CRASHED : 0) | (st.dash > 0 ? FLAG_DASHING : 0) | (st.ghost > 0 && st.dash === 0 ? FLAG_WARDED : 0) | (st.fall === FALL_FALLING ? FLAG_FALLING : st.fall === FALL_DOWN ? FLAG_DOWN : st.fall === FALL_UP ? FLAG_UP : 0) | (st.grounded ? 0 : packTrick(st.move, st.grab, st.grabTier));
      frames[o + F_CARVE] = st.carve;
      n++;
    });
    const out = frames.slice(0, n * FRAME_STRIDE);
    const tr = Int32Array.from(tricks);
    post(
      {
        type: 'trajectory',
        id,
        frames: out,
        samples: n,
        ticks: sim.tick,
        crashTick: crashTick >= 0 ? crashTick : sim.s.crashed ? sim.s.crashTick : -1,
        finishTick,
        stageTicks,
        score: sim.score,
        distance: sim.distance,
        tricks: tr,
      },
      [out.buffer, tr.buffer],
    );
  } catch (err) {
    post({ type: 'error', id, message: String(err) });
  }
}

/** Round 12 (the j1 lane): a bot job's progress, told to the page after each step, with the time on this worker's clock
 *  (ghosts.ts jobShare: a step's rate from the worker's own times, so a page too busy to hear each word at once still
 *  reads it right). */
function told(reqId: number): (done: number, of: number) => void {
  return (done, of) => post({ type: 'progress', reqId, done, of, at: performance.now() });
}

ctx.onmessage = (ev: MessageEvent<WorkerIn>) => {
  const msg = ev.data;
  if (msg.type === 'replay') {
    for (const job of msg.jobs) replay(job.id, job.record);
  } else if (msg.type === 'pool') {
    try {
      let runs: PoolRun[] = [];
      // Three signature riders join every Daily and Cup field, the same three for everyone on that course, and
      // two racers at the fast end (round 7's simfix: the quickest of six more runs, about a third more work in
      // this worker, for a rider two to six seconds up the road of the crowd's best).
      const ghosts = generatePool(msg.seed, msg.count, msg.salt, { budgetRuns: msg.budgetRuns, maxTicks: msg.maxTicks, riders: 3, fast: 2, fastTries: 3, report: (r) => (runs = r), window: msg.window === true, core: msg.core === true, progress: told(msg.reqId) });
      // The bot rides on past the line, so a pool ghost's `ticks` is no finish time: its Sim knows.
      const finish = new Map(runs.filter((r) => r.sim.finished).map((r) => [r.record.name, r.sim.s.finishTick]));
      post({ type: 'pool', reqId: msg.reqId, ghosts: ghosts.map((g) => ({ ...g, ...(finish.has(g.name) ? { finishTick: finish.get(g.name) } : {}) })) });
    } catch (err) {
      post({ type: 'error', id: -msg.reqId, message: String(err) });
    }
  } else if (msg.type === 'trial') {
    // (Round 8, the trials lane: the week's Trial field, every rider on the Trial's own rules, and each one's tally.)
    try {
      const runs = trialField(trialFor(msg.week), msg.maxTicks, msg.window === true, told(msg.reqId), msg.core === true);
      post({ type: 'trial', reqId: msg.reqId, ghosts: runs.map((r) => r.ghost), tallies: runs.map((r) => r.tally) });
    } catch (err) {
      post({ type: 'error', id: -msg.reqId, message: String(err) });
    }
  }
};
