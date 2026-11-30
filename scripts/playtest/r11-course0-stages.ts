// Round 11, milestone 0, the course0 lane (notes/r11-course0.md): every mountain's three stages measured on their own,
// and how alike each stage is to the one before it. Node only, nothing in the game imports it; it reads src/sim and
// edits nothing. The measures are r9-courselib.ts's, cut at the stage lines instead of summed over the descent.
//   npx tsx scripts/playtest/r11-course0-stages.ts [--rides 6] [--json <file>]
// --rides N rides the lab's mid pilot N seeds a mountain (as lab.ts rides it) for the air share and flights per stage:
// a lab sweep, so the heavy slot. --rides 0 (the default) prints the course alone, in a second, no slot needed.
import { writeFileSync } from 'node:fs';
import { courseFor, type Course } from '../../src/sim/course';
import { placeOf } from '../../src/sim/oldrun';
import { gullPlaceOf, placesOf as gullPlaces } from '../../src/sim/gullhaven';
import { gablePlaceOf, placesOf as gablePlaces } from '../../src/sim/gablefall';
import { MOUNTAINS, courseFacts, ride, sample, seedOf, type RideFacts } from './r9-courselib';
import { type MountainDef, dailyMountain } from '../../src/sim/mountains';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const RIDES = +opt('rides', '0');
// --dailies N: as many Daily Mountains (one a day from 1 December 2026), whose acts are dealt in any order, measured
// for their back-to-back repeats alone (no rides).
const DAILIES = Array.from({ length: +opt('dailies', '0') }, (_, i) => {
  const d = new Date(Date.UTC(2026, 11, 1 + i));
  const def = dailyMountain(d.toISOString().slice(0, 10));
  // (Its id is the day's, so its rows stand apart in the tables; nothing reads it as a mountain's.)
  return { ...def, id: `daily-${d.toISOString().slice(5, 10)}` } as unknown as MountainDef;
});
const DEFS = [...MOUNTAINS, ...DAILIES];
const OUT = opt('json', 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course0/stages.json');

/** A kit mountain's own places (its sections are all one kind, so its parts are these), with their metres. */
function kitPlaces(id: string, c: Course): { name: string; z0: number; z1: number }[] {
  const out: { name: string; z0: number; z1: number }[] = [];
  const add = (name: string, f: () => { z0: number; z1: number }): void => {
    try {
      const p = f();
      out.push({ name, z0: Math.round(p.z0), z1: Math.round(p.z1) });
    } catch {
      /* a place this course does not lay */
    }
  };
  if (id === 'oldrun') for (const p of ['hotel', 'labyrinth', 'lead', 'hook'] as const) add(p, () => placeOf(c, p));
  if (id === 'gullhaven') {
    for (const p of ['cape', 'capeend', 'geos', 'great', 'shore'] as const) add(p, () => gullPlaceOf(c, p));
    const g = gullPlaces(c);
    out.push({ name: 'descent', z0: Math.round(g.descent), z1: Math.round(g.descent) }, { name: 'sheds', z0: Math.round(g.sheds), z1: Math.round(g.sheds) }, { name: 'harbour', z0: Math.round(g.harbour), z1: Math.round(g.harbour) });
  }
  if (id === 'gablefall') {
    for (const p of ['roofrun', 'candles', 'market', 'lamps', 'stairs'] as const) add(p, () => gablePlaceOf(c, p));
    const g = gablePlaces(c);
    out.push({ name: 'close', z0: Math.round(g.close.z0), z1: Math.round(g.close.z1) }, { name: 'quay', z0: Math.round(g.quay), z1: Math.round(g.quay) });
    g.gates.forEach((q, i) => out.push({ name: `gate${i}`, z0: Math.round(q.z0), z1: Math.round(q.z1) }));
  }
  return out.sort((a, b) => a.z0 - b.z0);
}

interface StageRow {
  id: string;
  stage: number;
  name: string;
  z0: number;
  z1: number;
  /** The sections in order inside the stage (kind:metres; * a threshold), the stage line's threshold apart. */
  parts: string[];
  /** The same, the kinds alone with the threshold and the start and finish left out: the stage's shape as written. */
  shape: string;
  places: string[];
  setPieces: string[];
  legends: string[];
  bends: number;
  turning: number;
  width: number;
  under12: number;
  over30: number;
  walled: number;
  slope: number;
  hazards: number;
  near: number;
  tall: number;
  kicks: number;
  leaps: number;
  glassM: number;
  iceM: number;
  air: number;
  flights: number;
  airSeconds: number;
}

const rows: StageRow[] = [];
const rideMap = new Map<string, RideFacts[]>();
for (const def of DEFS) {
  const c = courseFor(def.seed);
  const s = sample(c);
  const f = courseFacts(def, s);
  const places = kitPlaces(def.id, c);
  const rs: RideFacts[] = [];
  if (!def.id.startsWith('daily')) for (let i = 0; i < RIDES; i++) rs.push(ride('mid', def, seedOf(i), 900));
  rideMap.set(def.id, rs);
  for (const st of f.stages) {
    const a = Math.round(st.z0);
    const b = Math.min(s.z.length - 1, Math.round(st.z1));
    const km = (b - a) / 1000;
    const inSt = (z: number): boolean => z >= st.z0 && z < st.z1;
    const secs = f.sections.filter((q) => q.z1 > st.z0 + 1 && q.z0 < st.z1 - 1);
    const parts = secs.map((q) => `${q.kind}${q.gate ? '*' : ''}:${Math.round(Math.min(q.z1, st.z1) - Math.max(q.z0, st.z0))}`);
    const shape = secs
      .filter((q) => !q.gate && q.kind !== 'start' && q.kind !== 'finish' && Math.min(q.z1, st.z1) - Math.max(q.z0, st.z0) > 60)
      .map((q) => q.kind)
      .join(' ');
    const widths: number[] = [];
    let walled = 0;
    let glass = 0;
    let ice = 0;
    for (let i = a; i < b; i++) {
      widths.push(2 * s.hw[i]);
      if (s.limit[i] <= 5) walled++;
      if (s.glass[i]) glass++;
      if (s.ice[i]) ice++;
    }
    let turn = 0;
    for (let i = a + 10; i + 10 < b; i += 10) {
      const p = Math.atan2(s.sx[i] - s.sx[i - 10], 10);
      const q = Math.atan2(s.sx[i + 10] - s.sx[i], 10);
      turn += Math.abs(q - p);
    }
    const own = c.ledges.filter((l) => l.z >= st.z0 && l.z < st.z1).reduce((x, l) => x + l.height, 0);
    const hz = f.hazardZ.filter((h) => inSt(h.z));
    // (The mid pilot's flights over half a second whose take-off is in the stage, and its air ticks there.)
    let air = 0;
    let fl = 0;
    let airS = 0;
    for (const r of rs) {
      const list = (r as RideFacts & { flightList: { z0: number; z1: number; s: number }[] }).flightList;
      for (const q of list) {
        if (!inSt(q.z0)) continue;
        airS += q.s;
        if (q.s >= 0.5) fl++;
      }
    }
    if (rs.length) {
      airS /= rs.length;
      fl /= rs.length;
      // (Air share: air seconds over the stage's ridden seconds, the stage's seconds from the pilot's mean speed.)
      const speed = rs.reduce((x, r) => x + r.meanSpeed, 0) / rs.length;
      air = airS / ((b - a) / speed);
    }
    rows.push({
      id: def.id,
      stage: rows.filter((r) => r.id === def.id).length,
      name: st.name,
      z0: Math.round(st.z0),
      z1: Math.round(st.z1),
      parts,
      shape,
      places: places.filter((p) => p.z0 < st.z1 && p.z1 >= st.z0).map((p) => `${p.name}:${p.z0}-${p.z1}`),
      setPieces: f.setPieces.filter((p) => inSt(p.z0)).map((p) => `${p.key}(${p.verb}):${Math.round(p.z0)}-${Math.round(p.z1)}`),
      legends: f.legends.filter((p) => inSt(p.z0)).map((p) => `${p.key}:${Math.round(p.z0)}-${Math.round(p.z1)}`),
      bends: f.bendZ.filter(inSt).length / km,
      turning: (turn * 180) / Math.PI / km,
      width: widths.reduce((x, y) => x + y, 0) / widths.length,
      under12: widths.filter((w) => w < 12).length / widths.length,
      over30: widths.filter((w) => w > 30).length / widths.length,
      walled: walled / (b - a),
      slope: (s.y[a] - s.y[b] - own) / (b - a),
      hazards: hz.length / km,
      near: hz.filter((h) => h.group !== 'soft' && Math.abs(h.x) <= 6).length / km,
      tall: hz.filter((h) => h.group === 'tall').length / km,
      kicks: f.kicks.filter((k) => inSt(k.z)).length / km,
      leaps: f.leaps.filter((l) => inSt(l.z)).length,
      glassM: glass,
      iceM: ice,
      air,
      flights: fl,
      airSeconds: airS,
    });
  }
}

// How alike two stages are: the six measures, each within 15% of the other's (or within an absolute floor for the
// small ones), and whether their shapes as written are the same list of kinds.
const MEASURES: { k: keyof StageRow; floor: number }[] = [
  { k: 'bends', floor: 0.5 },
  { k: 'turning', floor: 6 },
  { k: 'width', floor: 2 },
  { k: 'hazards', floor: 6 },
  { k: 'walled', floor: 0.06 },
  { k: 'slope', floor: 0.02 },
];
if (RIDES) MEASURES.push({ k: 'air', floor: 0.02 });
function alike(a: StageRow, b: StageRow): { n: number; of: number; which: string[] } {
  const which: string[] = [];
  for (const m of MEASURES) {
    const x = a[m.k] as number;
    const y = b[m.k] as number;
    if (Math.abs(x - y) <= Math.max(m.floor, 0.15 * Math.max(Math.abs(x), Math.abs(y)))) which.push(String(m.k));
  }
  return { n: which.length, of: MEASURES.length, which };
}

/** Runs of two or more kinds in the same order in both shapes (the longest first): a stretch ridden twice. */
function sharedRuns(a: string, b: string): string[] {
  const x = a.split(' ');
  const y = b.split(' ');
  const out: string[] = [];
  for (let n = Math.min(x.length, y.length); n >= 2; n--)
    for (let i = 0; i + n <= x.length; i++) {
      const run = x.slice(i, i + n).join(' ');
      if (out.some((o) => o.includes(run))) continue;
      for (let j = 0; j + n <= y.length; j++) if (y.slice(j, j + n).join(' ') === run) {
        out.push(run);
        break;
      }
    }
  return out;
}

const f1 = (v: number, d = 1, w = 6): string => (Number.isFinite(v) ? v.toFixed(d) : '-').padStart(w);
const lines: string[] = [];
lines.push(`r11 course0: the stages, measured one by one (mid pilot rides a mountain: ${RIDES})`);
lines.push('');
lines.push('mountain     st  name                     metres      bends/km turn°/km width  <12m  >30m walled slope  haz/km near/km kicks/km leaps glass  air%  flights');
for (const r of rows) {
  lines.push(
    `${r.id.padEnd(12)} ${r.stage + 1}   ${r.name.padEnd(24)} ${String(r.z0).padStart(5)}-${String(r.z1).padEnd(5)} ${f1(r.bends, 2, 8)} ${f1(r.turning, 0, 8)} ${f1(r.width)} ${f1(r.under12 * 100, 0, 5)} ${f1(r.over30 * 100, 0, 5)} ${f1(r.walled * 100, 0, 5)}% ${f1(r.slope, 3)} ${f1(r.hazards, 1, 7)} ${f1(r.near, 1, 7)} ${f1(r.kicks, 2, 8)} ${String(r.leaps).padStart(5)} ${String(r.glassM).padStart(5)} ${RIDES ? f1(r.air * 100, 1, 5) : '    -'} ${RIDES ? f1(r.flights, 1, 6) : '     -'}`,
  );
}
lines.push('');
lines.push('THE PARTS, IN ORDER (kind:metres; * the threshold a charm gate stands on), THE PLACES AND THE SET PIECES');
for (const r of rows) {
  lines.push(`${r.id.padEnd(12)} ${r.stage + 1}  ${r.parts.join(' ')}`);
  if (r.places.length) lines.push(`${''.padEnd(15)} places: ${r.places.join(' ')}`);
  lines.push(`${''.padEnd(15)} set pieces: ${r.setPieces.join(' ') || '-'}   legends: ${r.legends.join(' ') || '-'}`);
}
lines.push('');
lines.push(`BACK TO BACK: each stage against the one before it (measures within 15%, of ${MEASURES.length}; the shape as written)`);
const pairs: { id: string; a: number; b: number; n: number; of: number; which: string[]; sameShape: boolean; runs: string[] }[] = [];
for (const def of DEFS) {
  const st = rows.filter((r) => r.id === def.id);
  for (let i = 1; i < st.length; i++) {
    const al = alike(st[i - 1], st[i]);
    const same = st[i - 1].shape === st[i].shape;
    const runs = sharedRuns(st[i - 1].shape, st[i].shape);
    pairs.push({ id: def.id, a: i, b: i + 1, ...al, sameShape: same, runs });
    lines.push(`${def.id.padEnd(12)} ${i}->${i + 1}  ${al.n}/${al.of} alike (${al.which.join(', ') || 'none'})  shape ${same ? 'THE SAME' : 'differs'}: "${st[i - 1].shape}" / "${st[i].shape}"${runs.length ? `  runs in both: ${runs.join('; ')}` : ''}`);
  }
  const al = alike(st[0], st[2]);
  lines.push(`${''.padEnd(12)} 1~3   ${al.n}/${al.of} alike (${al.which.join(', ') || 'none'})`);
}
lines.push('');
lines.push('EVERY STAGE AGAINST EVERY OTHER ON ITS MOUNTAIN AND ACROSS THE FIVE: the closest pairs (6 or more alike)');
const named = rows.filter((r) => !r.id.startsWith('daily'));
for (let i = 0; i < named.length; i++)
  for (let j = i + 1; j < named.length; j++) {
    const al = alike(named[i], named[j]);
    if (al.n >= Math.min(MEASURES.length, 6) - (RIDES ? 0 : 1)) lines.push(`  ${named[i].id} ${named[i].stage + 1} ~ ${named[j].id} ${named[j].stage + 1}: ${al.n}/${al.of}${named[i].shape === named[j].shape ? ', the same shape' : ''}`);
  }
const text = lines.join('\n');
console.log(text);
writeFileSync(OUT, JSON.stringify({ rides: RIDES, rows, pairs }, null, 1));
writeFileSync(OUT.replace(/\.json$/, '.txt'), text + '\n');
