// Round 12, f3 (notes/r12-f3.md, "The first gate's ground"): every place a first charm gate could stand from run 2, on
// all eight, read both ways DECISIONS 461 left open.
//
//   as f2 wrote the rule   fair ground over two seconds of approach at the fastest the bots meet the place (nothing
//                          standing in the arches' span, no kicker, mogul, vent, rail, drop, gully, ice, narrows, set
//                          piece or legend within 30 m: gateground.ts groundAt), and no ride of the 96 thrown anywhere
//                          over it (a flight the ground made of 0.75 s or more, or a crash out of one);
//   as the main lane reads it   the same ground, and no more of the 96 thrown over its approach than over today's 110 m
//                          gate's on the same mountain.
//
// Beside each: how far it stands above the next set piece (f2 kept 240 m, the First Drop's lesson) and below the second
// gate, the time from the start at the bots' speeds, and what stands near the span.
//
//   npx tsx scripts/r12/f3-gates.ts [--mountains a,b] [--to 1700] [--out <dir>]
import { mkdirSync, writeFileSync } from 'node:fs';
import { START_GATE_Z } from '../../src/sim/charms';
import { CHUNK_LEN, type Course, courseFor } from '../../src/sim/course';
import { MOUNTAINS } from '../../src/sim/mountains';
import { momentPlays } from '../../src/sim/moments';
import { type Flown, PAST, type Place, RIDES, SPAN, gateRides, placeAt } from './gateground';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const IDS = opt('mountains', MOUNTAINS.map((m) => m.id).join(',')).split(',');
const TO = +opt('to', '1700');
const DIR = opt('out', 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/f3/gates');
mkdirSync(DIR, { recursive: true });

/** What stands just outside the arches' span over a place's approach (within 8 m of the far posts). */
function nearOf(c: Course, z: number, approach: number): string[] {
  const out: string[] = [];
  const z0 = z - approach;
  const z1 = z + PAST;
  for (let i = Math.floor(Math.max(0, z0) / CHUNK_LEN); i <= Math.floor(z1 / CHUNK_LEN); i++)
    for (const o of c.chunk(i).obstacles) {
      if (Math.max(o.z, o.z2) + o.r < z0 || Math.min(o.z, o.z2) - o.r > z1) continue;
      let off = Infinity;
      for (let k = 0; k <= 8; k++) {
        const x = o.x + ((o.x2 - o.x) * k) / 8;
        const zz = o.z + ((o.z2 - o.z) * k) / 8;
        const d = x - c.safeX(zz);
        if (Math.abs(d) < Math.abs(off)) off = d;
      }
      if (Math.abs(off) < SPAN + o.r + 8) out.push(`${o.kind} ${o.z.toFixed(0)} m ${off.toFixed(1)}`);
    }
  return out;
}

/** The time from the start (s) the rides reached z: p10, median, p90. */
function timeAt(rides: readonly Flown[], z: number): [number, number, number] {
  const t = rides.map((f) => (z < f.tick.length ? f.tick[z] : -1)).filter((x) => x >= 0).sort((a, b) => a - b);
  const q = (p: number): number => (t.length ? t[Math.min(t.length - 1, Math.floor(p * t.length))] / 60 : NaN);
  return [q(0.1), q(0.5), q(0.9)];
}

/** The thrown share on each of RIDES alone (both salts' rides of that condition). */
function eachOf(c: Course, rides: readonly Flown[], z: number): number[] {
  const half = rides.length / 2;
  const per = half / RIDES.length;
  return RIDES.map((_, i) => placeAt(c, [...rides.slice(i * per, (i + 1) * per), ...rides.slice(half + i * per, half + (i + 1) * per)], z).thrown);
}

const pc = (x: number): string => `${Math.round(x * 100)}%`;
const lines: string[] = [];
const say = (s: string): void => {
  lines.push(s);
  console.log(s);
};
const json: unknown[] = [];

for (const id of IDS) {
  const m = MOUNTAINS.find((q) => q.id === id);
  if (!m) throw new Error(`no mountain ${id}`);
  const c = courseFor(m.seed);
  const t0 = Date.now();
  const rides = gateRides(m.seed, TO);
  const plays = momentPlays(c).slice().sort((a, b) => a.z0 - b.z0);
  const gate1 = c.charmGateZs[1] ?? c.finishZ;
  const base = placeAt(c, rides, START_GATE_Z);
  const baseEach = eachOf(c, rides, START_GATE_Z);
  say(`${id}: ${rides.length} rides to ${TO} m (${rides.filter((f) => f.crashed).length} crashed) in ${((Date.now() - t0) / 1000).toFixed(1)} s; set pieces ${plays.map((p) => `${p.key} ${Math.round(p.z0)}-${Math.round(p.z1)}`).join(', ')}; the second gate ${gate1} m`);
  const t110 = timeAt(rides, START_GATE_Z);
  say(`  today's ${START_GATE_Z} m: ${base.speed.toFixed(0)} m/s, approach ${base.approach} m; ${base.ground.join('; ') || 'clear'}; thrown ${pc(base.thrown)} (${RIDES.map((r, i) => `${r.name} ${pc(baseEach[i])}`).join(', ')}); reached at ${t110.map((x) => x.toFixed(1)).join(' / ')} s`);
  const rows: { z: number; p: Place; strict: boolean; read: boolean; above: number; below: number; after: number; time: [number, number, number]; each: number[]; near: string[] }[] = [];
  for (let z = 150; z <= Math.min(TO - PAST - 60, gate1 - 100); z += 5) {
    const p = placeAt(c, rides, z);
    const next = plays.find((q) => q.z0 > z);
    const prev = plays.filter((q) => q.z1 < z).pop();
    const clear = p.ground.length === 0 && p.short * 4 <= rides.length;
    rows.push({
      z,
      p,
      strict: clear && p.thrown === 0,
      read: clear && p.thrown <= base.thrown,
      above: next ? Math.round(next.z0 - z) : Infinity,
      after: prev ? z - prev.z1 : Infinity,
      below: gate1 - z,
      time: timeAt(rides, z),
      each: clear ? eachOf(c, rides, z) : [],
      near: clear ? nearOf(c, z, p.approach) : [],
    });
  }
  const runsOf = (ok: (r: (typeof rows)[number]) => boolean): string => {
    const zs = rows.filter(ok).map((r) => r.z);
    const out: string[] = [];
    for (let i = 0; i < zs.length; i++) {
      let j = i;
      while (j + 1 < zs.length && zs[j + 1] === zs[j] + 5) j++;
      out.push(i === j ? `${zs[i]}` : `${zs[i]}-${zs[j]}`);
      i = j;
    }
    return out.join(', ') || 'nowhere';
  };
  say(`  clear ground (thrown aside): ${runsOf((r) => r.p.ground.length === 0)}`);
  say(`  passes as written (none thrown): ${runsOf((r) => r.strict)}`);
  say(`  passes as read (thrown no more than ${pc(base.thrown)}): ${runsOf((r) => r.read)}`);
  for (const r of rows.filter((q) => q.p.ground.length === 0)) {
    const mark = r.strict ? 'W' : r.read ? 'R' : '-';
    say(
      `   ${mark} ${r.z} m: ${r.p.speed.toFixed(0)} m/s, approach ${r.p.approach}; thrown ${pc(r.p.thrown)} (${r.each.map(pc).join('/')}), in a leap ${pc(r.p.leap)}${r.p.short ? `, ${r.p.short} short` : ''}; ${r.above === Infinity ? 'no piece after' : `${r.above} m above the next piece`}, ${r.after === Infinity ? 'none before' : `${r.after} m past the last`}, ${r.below} m above the second gate; reached ${r.time.map((x) => x.toFixed(1)).join(' / ')} s; near: ${r.near.join(', ') || 'nothing'}`,
    );
  }
  json.push({ id, base: { ...base, each: baseEach, time: t110 }, rows: rows.map((r) => ({ z: r.z, speed: r.p.speed, approach: r.p.approach, ground: r.p.ground, thrown: r.p.thrown, leap: r.p.leap, short: r.p.short, strict: r.strict, read: r.read, above: r.above, after: r.after, below: r.below, time: r.time, each: r.each, near: r.near })) });
}
writeFileSync(`${DIR}/gates.json`, JSON.stringify(json));
writeFileSync(`${DIR}/gates.txt`, lines.join('\n') + '\n');
