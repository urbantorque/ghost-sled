// Round 12, f2 (notes/r12-f2.md, item 7, the sim's allocation pass): what the course's queries allocate, by function,
// read the way g0 read the release build (a sampling heap profile), but in node and on the course alone: the render's
// asks (the craters' ground every frame, the terrain's rows) are queries at points down the course, so a run of them is
// laid here: a warmed pass first (the run-5 state: sections laid, zones built), then the timed pass, the same points.
// With --sim, the sim's own: four of the mountain's pool records replayed to warm it (a fifth run's state), then pool
// records replayed for the timed span, KB a simulated second. NODE_OPTIONS=--no-turbo-inlining reads either as a page's
// optimiser may leave it, the hot path's callees not inlined (the browser's profile shows them allocating; node's
// inlined loop, nothing).
//   npx tsx scripts/r12/f2-alloc.ts [--mountains pinecrest,...] [--secs 4] [--tag before] [--sim]
import { Session } from 'node:inspector';
import { mkdirSync, writeFileSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { courseFor } from '../../src/sim/course';
import { recordFromString, replayRecord } from '../../src/sim/replay';
import { MOUNTAINS } from '../../src/sim/mountains';

const arg = (k: string, d: string): string => {
  const i = process.argv.indexOf('--' + k);
  return i >= 0 ? process.argv[i + 1] : d;
};
const IDS = arg('mountains', 'pinecrest,gullhaven,oldrun').split(',');
const SECS = Number(arg('secs', '4'));
const TAG = arg('tag', 'now');
const SIM = process.argv.includes('--sim');
const GHOSTS = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/.claude/worktrees/r12-f2/src/data/ghosts';
const OUT = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/f2/alloc';
mkdirSync(OUT, { recursive: true });

const sess = new Session();
sess.connect();
const post = <T>(m: string, p: object = {}): Promise<T> => new Promise((ok, no) => sess.post(m, p, (e, r) => (e ? no(e) : ok(r as T))));

type Node = { callFrame: { functionName: string; url: string; lineNumber: number }; selfSize: number; children: Node[] };
function bySelf(n: Node, out: Map<string, number>): void {
  if (n.selfSize) {
    const k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`;
    out.set(k, (out.get(k) ?? 0) + n.selfSize);
  }
  for (const c of n.children) bySelf(c, out);
}

/** A frame's asks, as the render makes them: 12 craters' ground at their points, and a terrain row of 33 points. */
function frame(c: ReturnType<typeof courseFor>, z: number, sink: { v: number }): void {
  for (let k = 0; k < 12; k++) {
    const zz = z - 30 + k * 7.3;
    const x = c.centerX(zz) + ((k * 37) % 13) - 6;
    sink.v += c.ground(x, zz);
  }
  const rz = z + 120;
  const cx = c.centerX(rz);
  const hw = c.halfWidth(rz);
  for (let i = 0; i <= 32; i++) sink.v += c.ground(cx - hw * 1.6 + (i / 32) * hw * 3.2, rz);
}

async function main(): Promise<void> {
  const rows: Record<string, unknown> = {};
  for (const id of IDS) {
    const m = MOUNTAINS.find((q) => q.id === id);
    if (!m) throw new Error(id);
    const c = courseFor(m.seed);
    const sink = { v: 0 };
    const finish = c.finishZ;
    const recs: string[] = SIM ? JSON.parse(readFileSync(`${GHOSTS}/${id}.json`, 'utf8')).ghosts.map((g: { record: string }) => g.record) : [];
    // The warm pass: the whole course at 30 m/s (what a run leaves built), twice, so the optimiser has settled; or
    // four runs replayed.
    if (SIM) for (let k = 0; k < 4; k++) sink.v += replayRecord(recordFromString(recs[k])).hash();
    else for (let pass = 0; pass < 2; pass++) for (let z = 0; z < finish; z += 0.5) frame(c, z, sink);
    await post('HeapProfiler.enable');
    await post('HeapProfiler.collectGarbage');
    await post('HeapProfiler.startSampling', { samplingInterval: 1024, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    const t0 = performance.now();
    // (A frame here: a sim tick with --sim, 60 a simulated second.)
    let frames = 0;
    let z = 0;
    let k = 4;
    const hashes: number[] = [];
    while (performance.now() - t0 < SECS * 1000) {
      if (SIM) {
        const sim = replayRecord(recordFromString(recs[k]), () => frames++);
        hashes.push(sim.hash());
        k = k + 1 < recs.length ? k + 1 : 4;
        continue;
      }
      frame(c, z, sink);
      frames++;
      z += 0.5;
      if (z >= finish) z = 0;
    }
    const secs = (performance.now() - t0) / 1000;
    const { profile } = await post<{ profile: { head: Node } }>('HeapProfiler.stopSampling');
    const by = new Map<string, number>();
    bySelf(profile.head, by);
    const total = [...by.values()].reduce((a, b) => a + b, 0);
    // (Per frame, as a game at 60 frames a second makes them: KB a second at 60 Hz.)
    const perFrame = total / frames;
    const top = [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => ({ fn: k, kbAt60: +((v / frames) * 60 / 1024).toFixed(1) }));
    rows[id] = { sim: SIM, hashes, frames, secs: +secs.toFixed(2), framesPerSec: Math.round(frames / secs), bytesPerFrame: Math.round(perFrame), kbPerSecAt60: +((perFrame * 60) / 1024).toFixed(1), top, sink: sink.v };
    console.log(`${id}: ${frames} frames in ${secs.toFixed(2)} s (${Math.round(frames / secs)}/s), ${Math.round(perFrame)} B a frame, ${((perFrame * 60) / 1024).toFixed(1)} KB a second at 60`);
    for (const t of top.slice(0, 8)) console.log(`   ${String(t.kbAt60).padStart(7)}  ${t.fn}`);
  }
  writeFileSync(`${OUT}/course-${TAG}.json`, JSON.stringify(rows, null, 1));
}
void main();
