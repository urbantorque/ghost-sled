// Round 12, f3 (notes/r12-f3.md, "The first gate's place", the critics' p1): can the player see the arches while
// their row stands? From run 2 the gate's row stands whole from three seconds out at the sled's speed (voice.ts
// rowFrom), over the arches. This rides the lab's pilots and bots on run 2 with the gate at a place and, every tick of
// the row's lead (from rowFrom out to 9 m short, where the tags start to fade), puts the chase lens where the camera
// puts it on a straight run and asks how much of each arch is in sight.
//
// The lens (render/speedfeel.ts and camera.ts): chaseBack(v) behind the sled plus the follow's lag of v / 9
// (FOLLOW_RATE); chaseUp(v) over the sled, plus the slope's clear (the eased fall times back plus lag, from 15 m/s, all
// of it by 28), plus the follow's lag in height (the height follows at 16 a second, not 9: the sled's drop over a
// sixteenth of a second). The pitch: the rider at chaseRow(v), the horizon's cap at 0.22 from the top, the FOV
// chaseFov(v), a wide screen's. Not modelled: the start's intro framing, the directed shots (vista, hero frame, set
// piece, a place's own framing), the follow's turns, a phone's taller frame, and trees, rocks and props in the way.
//
// Held against the game's own lens (f3-sightcam.js, a browser sitting on 13 December, Lanternfall's run 2, 360 frames from
// 220 m out to the arches): the model's lens stands 0 to 1.25 m lower over the sled than the game's (median 0.64 m, a
// composed place's lift there) and within 0.6 m of its distance back, so it errs toward hiding the arches. It reads the
// snow, not the drawing: what the renderer draws over an arch (a layer drawn after it) is the sitting's to see.
//
// An arch is in sight down to the lowest point of it that the line from the lens clears the snow to (course.ground,
// every metre along the line; the snow's horizon over the way), inside the frame. Each arch's height is the lowest of
// the three shapes, 4.3 m (charmgates.ts ARCH_TOP). "Shown" is the least of the three arches' shares in sight.
//
// Per place and rider, medians over the seeds (and the worst ride): shown at the row's first frame; the share of the
// lead with every arch at least half in sight; how many seconds out every arch stays at least half in sight to the
// fade without a break; the same for every arch whole (foot to top); and how tall the shortest arch stands on a
// 720-row frame at the row's first frame.
//
//   FEEL_WINDOW=1 npx tsx scripts/r12/f3-sight.ts --at lanternfall:110,lanternfall:575 --seeds 8 --out x.json
import { writeFileSync } from 'node:fs';
import { FIRST_GATE_Z, LANE_W } from '../../src/sim/charms';
import { MOUNTAINS } from '../../src/sim/mountains';
import { chaseBack, chaseFov, chaseRow, chaseUp } from '../../src/render/speedfeel';
import { type PilotName, ride, seedOf } from './feellib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
if (process.env.FEEL_WINDOW !== '1') throw new Error('ride with FEEL_WINDOW=1: the moved gate is the window\'s');
const SEEDS = +opt('seeds', '8');
const PILOTS = opt('pilots', 'novice,mid,expert,bot15,bot45,bot80').split(',') as PilotName[];
const AT = opt('at', 'lanternfall:575').split(',').map((s) => {
  const [id, z] = s.split(':');
  return { id, z: +z };
});

const FOLLOW_RATE = 9; // camera.ts
const HEIGHT_RATE = 16; // camera.ts: the chase height follows faster than the trail
const CLEAR_FROM = 15; // camera.ts
const CLEAR_FULL = 28;
const HORIZON = 0.22; // camera.ts: the horizon's cap, with no lift
const ARCH_TOP = 4.3; // charmgates.ts ARCH_TOP, the lowest of the three shapes
const FADE_M = 9; // archtags.ts OUT_M: the tags start to fade here
const HALF = 0.5;
const ROWS = 720;
const rowFrom = (v: number): number => Math.max(36, v * 3); // voice.ts
const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth01 = (x: number): number => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};
const med = (a: number[]): number => {
  const b = [...a].sort((x, y) => x - y);
  return b.length ? b[Math.floor(b.length / 2)] : NaN;
};
const f1 = (x: number): string => (Number.isFinite(x) ? x.toFixed(1) : '-');
const pc = (x: number): string => (Number.isFinite(x) ? `${Math.round(100 * x)}%` : '-');

/** The lowest height over the snow at (ax, az) that the lens c sees, past the snow between (every metre). */
function lowestSeen(course: Any, c: number[], ax: number, az: number, ga: number): number {
  const dx = ax - c[0];
  const dz = az - c[2];
  const d = Math.hypot(dx, dz);
  const n = Math.max(2, Math.ceil(d));
  let k = -Infinity;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (d * (1 - t) < 0.5) break;
    const s = (course.ground(c[0] + dx * t, c[2] + dz * t) - c[1]) / (d * t);
    if (s > k) k = s;
  }
  return Math.max(0, c[1] + k * d - ga);
}

interface Ride {
  first: number;
  half: number;
  halfFrom: number;
  wholeFrom: number;
  px: number;
  lead: number;
}

const all: Any[] = [];
for (const at of AT) {
  const m = MOUNTAINS.find((q) => q.id === at.id)!;
  const table = FIRST_GATE_Z as Record<string, number>;
  const was = table[at.id];
  if (at.z === 110) delete table[at.id];
  else table[at.id] = at.z;
  const lines: string[] = [];
  for (const pilot of PILOTS) {
    const rides: Ride[] = [];
    for (let i = 0; i < SEEDS; i++) {
      let px = NaN;
      let pz = NaN;
      let py = NaN;
      let ticks = 0;
      let halfTicks = 0;
      let leadT = -1;
      let lastNotHalf = -1;
      let lastNotWhole = -1;
      let first = NaN;
      let firstPx = NaN;
      let reachT = -1;
      ride(pilot, m, seedOf(i), {
        maxSeconds: at.z > 300 ? 45 : 16,
        after: (sim: Any) => {
          const s = sim.s;
          const g = sim.charmGates[0];
          const t = sim.tick / 60;
          if (Number.isFinite(px) && reachT < 0) {
            const v = s.speed;
            const left = g.z - s.z;
            if (left <= rowFrom(v) && left > FADE_M) {
              if (leadT < 0) leadT = t;
              let hx = s.x - px;
              let hz = s.z - pz;
              const hl = Math.hypot(hx, hz) || 1;
              hx /= hl;
              hz /= hl;
              const vy = (s.y - py) * 60;
              const course = sim.course;
              const back = chaseBack(v) + v / FOLLOW_RATE;
              const fall = Math.min(0.6, Math.max(0, (course.ground(s.x - hx * 6, s.z - hz * 6) - course.ground(s.x, s.z)) / 6));
              const clear = fall * back * smooth01((v - CLEAR_FROM) / (CLEAR_FULL - CLEAR_FROM));
              const cam = [s.x - hx * back, s.y + chaseUp(v) + clear - vy / HEIGHT_RATE, s.z - hz * back];
              const tanH = Math.tan(((chaseFov(v) * Math.PI) / 180) / 2);
              const dr = Math.hypot(s.x - cam[0], s.z - cam[2]);
              const elev = Math.atan2(s.y + 0.55 - cam[1], dr);
              const pitch = Math.max(elev - Math.atan(chaseRow(v) * tanH), -Math.atan((1 - 2 * HORIZON) * tanH));
              const ndcOf = (y: number, d: number): number => Math.tan(Math.atan2(y - cam[1], d) - pitch) / tanH;
              let shown = 1;
              let tall = Infinity;
              for (let k = 0; k < 3; k++) {
                const ax = g.x + (k - 1) * LANE_W;
                const ga = course.ground(ax, g.z);
                const da = Math.hypot(ax - cam[0], g.z - cam[2]);
                let low = lowestSeen(course, cam, ax, g.z, ga);
                // ...and inside the frame: what is seen of it runs from its lowest point over the snow and the frame's
                // bottom up to its top or the frame's top, whichever is lower (near the arches the top leaves the frame
                // while the rest of the arch fills it).
                let high = ARCH_TOP;
                while (high > low && ndcOf(ga + high, da) > 1) high -= 0.05;
                while (low < high && ndcOf(ga + low, da) < -1) low += 0.05;
                const share = clamp01((high - low) / ARCH_TOP);
                shown = Math.min(shown, share);
                tall = Math.min(tall, share > 0 ? ((ndcOf(ga + high, da) - ndcOf(ga + low, da)) * ROWS) / 2 : 0);
              }
              if (!Number.isFinite(first)) {
                first = shown;
                firstPx = tall;
              }
              ticks++;
              if (shown >= HALF) halfTicks++;
              else lastNotHalf = t;
              if (shown < 0.99) lastNotWhole = t;
            }
            if (s.z >= g.z) reachT = t;
          }
          px = s.x;
          pz = s.z;
          py = s.y;
        },
      });
      if (ticks === 0 || reachT < 0) continue;
      // (Seconds out are counted to the arches themselves, as the row's lead is.)
      rides.push({
        first,
        half: halfTicks / ticks,
        halfFrom: lastNotHalf < 0 ? reachT - leadT : reachT - lastNotHalf,
        wholeFrom: lastNotWhole < 0 ? reachT - leadT : reachT - lastNotWhole,
        px: firstPx,
        lead: reachT - leadT,
      });
    }
    const col = (f: (r: Ride) => number): number[] => rides.map(f);
    const row = {
      id: at.id,
      z: at.z,
      pilot,
      rides: rides.length,
      lead: med(col((r) => r.lead)),
      first: med(col((r) => r.first)),
      firstMin: Math.min(...col((r) => r.first)),
      half: med(col((r) => r.half)),
      halfMin: Math.min(...col((r) => r.half)),
      halfFrom: med(col((r) => r.halfFrom)),
      halfFromMin: Math.min(...col((r) => r.halfFrom)),
      wholeFrom: med(col((r) => r.wholeFrom)),
      wholeFromMin: Math.min(...col((r) => r.wholeFrom)),
      px: med(col((r) => r.px)),
    };
    all.push(row);
    lines.push(
      `  ${pilot.padEnd(7)} ${row.rides} rides, the lead ${f1(row.lead)} s: at the row's first frame ${pc(row.first)} of the arches in sight (worst ${pc(row.firstMin)}), the shortest ${f1(row.px)} rows tall; half in sight ${pc(row.half)} of the lead (worst ${pc(row.halfMin)}), from ${f1(row.halfFrom)} s out (worst ${f1(row.halfFromMin)}); whole from ${f1(row.wholeFrom)} s out (worst ${f1(row.wholeFromMin)})`,
    );
  }
  console.log(`${at.id} ${at.z} m:\n${lines.join('\n')}`);
  if (was === undefined) delete table[at.id];
  else table[at.id] = was;
}
const out = opt('out', '');
if (out) {
  writeFileSync(out, JSON.stringify(all, null, 1));
  console.log(`wrote ${out}`);
}
