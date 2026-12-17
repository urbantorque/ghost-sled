// Round 12, q5 (the critic's n3): a count's report read in sim time. A take whose page stalled stretches its measured
// clock (\`t\`) against the ride's (the sim's 60 Hz \`tick\`); this writes a copy of the report with every event's \`t\`, and
// each run's stats' \`maxAt\`, put on the sim's clock: the tick at that moment read between the ticked events around it
// (the start, the sim's own events, the gate probes), so m1's readers (m1-table.mjs, m1b-sort.mjs, q5-leads.mjs) read
// the ride as it was. A stall between two ticked events is spread over them (they stand about 2 s apart). It also prints
// each run's measured-to-sim ratio, the measured span over the sim's, and its longest stall between ticked events.
//   node scripts/r12/q5-simtime.mjs <in report.json> <out report.json>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const [src, dst] = process.argv.slice(2);
let j = JSON.parse(readFileSync(src, 'utf8'));
const wasString = typeof j === 'string';
if (wasString) j = JSON.parse(j);
const runs = new Map();
let run = 0;
for (const e of j.events) {
  if (e.e === 'start') run = e.run;
  if (!runs.has(run)) runs.set(run, []);
  runs.get(run).push(e);
}
const lines = [];
for (const [n, evs] of runs) {
  // (Copied: the events' own `t` is rewritten below, and the brackets must stay on the measured clock.)
  const ticked = evs.filter((e) => e.tick != null && e.t != null).map((e) => ({ t: e.t, tick: e.tick }));
  if (ticked.length < 2) continue;
  const t0 = ticked[0].t;
  const k0 = ticked[0].tick;
  const simAt = (t) => {
    let i = ticked.findIndex((e) => e.t >= t);
    if (i < 0) i = ticked.length - 1;
    if (i === 0) i = 1;
    const a = ticked[i - 1], b = ticked[i];
    const k = a.tick + ((b.tick - a.tick) * (t - a.t)) / Math.max(1e-6, b.t - a.t);
    return t0 + (k - k0) / 60;
  };
  const a = ticked[0], z = ticked[ticked.length - 1];
  let worst = 0, at = 0;
  for (let i = 1; i < ticked.length; i++) {
    const dt = ticked[i].t - ticked[i - 1].t, ds = (ticked[i].tick - ticked[i - 1].tick) / 60;
    if (dt - ds > worst) { worst = dt - ds; at = ticked[i].t; }
  }
  const said = `run ${n}: measured ${(z.t - a.t).toFixed(2)} s over sim ${((z.tick - a.tick) / 60).toFixed(2)} s = ${((z.t - a.t) / ((z.tick - a.tick) / 60)).toFixed(3)}; the longest stall between ticked events ${worst.toFixed(2)} s at ${at.toFixed(1)} s`;
  const st = (j.stats || {})[n];
  const was = st && st.maxAt != null ? st.maxAt : null;
  for (const e of evs) if (e.t != null) e.t = Math.round(simAt(e.t) * 1000) / 1000;
  if (was != null) st.maxAt = Math.round(simAt(was) * 1000) / 1000;
  lines.push(said);
}
mkdirSync(dirname(dst), { recursive: true });
writeFileSync(dst, wasString ? JSON.stringify(JSON.stringify(j)) : JSON.stringify(j));
console.log(`${src}\n  ${lines.join('\n  ')}`);
