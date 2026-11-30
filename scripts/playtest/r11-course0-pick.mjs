// Round 11, milestone 0, the course0 lane: the capture plan. From r11-course0-pool.ts's replays (pool.json) and
// r11-course0-stages.ts's stages (stages.json), the fewest pool riders, a plain sky each (no mood, no event), that between
// them win and lose every set piece, and the ticks and metres each one's run is shot at:
//   sp-<key>-1tell   the card's tick (the approach: z0 less 2.2 s of speed)
//   sp-<key>-2peak   the middle of its longest flight (an air verb), its middle step, or half way to the decision
//   sp-<key>-3won    0.67 s past the tick it is won (a set piece no pool rider wins has none)
//   sp-<key>-4lost   0.67 s past the tick it is lost (the nearest miss: the most marks of those who lost)
//   st-<id>-<stage>-a/b/c   each stage's start (170 m past its line, past the threshold), middle and end (80 m short)
//   node scripts/playtest/r11-course0-pick.mjs > plan.json
import { readFileSync } from 'node:fs';

const SH = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/course0/';
const pool = JSON.parse(readFileSync(SH + 'pool.json', 'utf8'));
const stages = JSON.parse(readFileSync(SH + 'stages.json', 'utf8')).rows;
const IDS = ['pinecrest', 'frostfang', 'ember', 'sakura', 'lanternfall', 'oldrun', 'gullhaven', 'gablefall'];
const AFTER = 40;

const plan = [];
for (const [m, id] of IDS.entries()) {
  const ghosts = JSON.parse(readFileSync(`src/data/ghosts/${id}.json`, 'utf8')).ghosts;
  const plain = new Set(ghosts.filter((g) => g.mood === 0 && g.event === 0 && g.finishTick > 0).map((g) => g.name));
  const pieces = pool[id];
  // What each plain rider can show: (piece index, outcome) pairs.
  const riders = new Map();
  pieces.forEach((p, i) => {
    for (const mt of p.meets) {
      if (!plain.has(mt.name) || !mt.outcome || mt.start < 0) continue;
      if (!riders.has(mt.demo)) riders.set(mt.demo, { demo: mt.demo, name: mt.name, can: new Map() });
      riders.get(mt.demo).can.set(`${i}:${mt.outcome}`, mt);
    }
  });
  const need = new Set();
  pieces.forEach((p, i) => {
    for (const o of ['won', 'lost']) if ([...riders.values()].some((r) => r.can.has(`${i}:${o}`))) need.add(`${i}:${o}`);
  });
  const missing = [];
  pieces.forEach((p, i) => {
    for (const o of ['won', 'lost']) if (!need.has(`${i}:${o}`)) missing.push(`${p.key} ${o}`);
  });
  // Greedy: the rider who shows the most still needed; ties to the nearer misses and the stronger rider.
  const chosen = [];
  const left = new Set(need);
  while (left.size) {
    let best = null;
    let bestScore = -1;
    for (const r of riders.values()) {
      let n = 0;
      let q = 0;
      for (const k of left)
        if (r.can.has(k)) {
          n++;
          const mt = r.can.get(k);
          if (k.endsWith('lost')) q += mt.of ? mt.n / mt.of : 0;
        }
      if (!n) continue;
      const score = n * 100 + q * 10 + (100 - r.demo) / 100;
      if (score > bestScore) {
        bestScore = score;
        best = r;
      }
    }
    if (!best) break;
    const takes = [...left].filter((k) => best.can.has(k));
    for (const k of takes) left.delete(k);
    chosen.push({ ...best, takes });
  }
  // Each chosen rider's shots; a piece's tell and peak from the rider who wins it, else from the one who loses it.
  const runs = chosen.map((r) => ({ m, id, demo: r.demo, name: r.name, shots: [] }));
  pieces.forEach((p, i) => {
    const wi = chosen.findIndex((r) => r.takes.includes(`${i}:won`));
    const li = chosen.findIndex((r) => r.takes.includes(`${i}:lost`));
    const src = wi >= 0 ? wi : li;
    if (src < 0) return;
    const mt = chosen[src].can.get(`${i}:${wi >= 0 ? 'won' : 'lost'}`);
    runs[src].shots.push({ name: `sp-${p.key}-1tell`, tick: mt.enter, note: `${p.verb} ${mt.variant}` });
    runs[src].shots.push({ name: `sp-${p.key}-2peak`, tick: mt.peak, note: `${p.verb} ${mt.variant}` });
    if (wi >= 0) {
      const w = chosen[wi].can.get(`${i}:won`);
      runs[wi].shots.push({ name: `sp-${p.key}-3won`, tick: w.decide + AFTER, note: `${p.verb} ${w.variant} won ${w.n}/${w.of}` });
    }
    if (li >= 0) {
      const l = chosen[li].can.get(`${i}:lost`);
      runs[li].shots.push({ name: `sp-${p.key}-4lost`, tick: l.decide + AFTER, note: `${p.verb} ${l.variant} lost ${l.n}/${l.of}` });
    }
  });
  // The stages, on the strongest chosen rider (all chosen riders finish).
  const strong = runs.reduce((a, b) => (b.demo < a.demo ? b : a), runs[0]);
  for (const st of stages.filter((s) => s.id === id)) {
    const n = st.stage + 1;
    strong.shots.push({ name: `st-${id}-${n}-a`, z: st.z0 + 170 });
    strong.shots.push({ name: `st-${id}-${n}-b`, z: Math.round((st.z0 + st.z1) / 2) });
    strong.shots.push({ name: `st-${id}-${n}-c`, z: st.z1 - 80 });
  }
  for (const r of runs) plan.push(r);
  process.stderr.write(`${id}: ${runs.length} runs (${runs.map((r) => `demo ${r.demo} ${r.shots.length} shots`).join(', ')})${missing.length ? `; none to show: ${missing.join(', ')}` : ''}\n`);
}
process.stdout.write(JSON.stringify(plan, null, 1));
