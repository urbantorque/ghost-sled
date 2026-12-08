// Round 12, the q0 lane (brief item 6): the worst moments, today against the order. For each moment, what stands today
// (the count's own log) and under the order (q0-order.mjs's model of the same log), with the count's nearest frame.
//   node scripts/r12/q0-moments.mjs <report.json> <run>:<t>[,<t>...] [<run>:<t>...]
import { basename } from 'node:path';
import { readReport, refresh, upAt } from './q0-count-digest.mjs';
import { applyOrder } from './q0-order.mjs';

const [file, ...asks] = process.argv.slice(2);
const R = readReport(file);
const ev = refresh(R.events || []);
const byRun = {};
let run = 0;
for (const e of ev) {
  if (e.e === 'start') run = e.run;
  if (run) (byRun[run] ||= []).push(e);
}
const placeAt = (es, t) => {
  let p = '';
  for (const e of es) if (e.e === 'p' && e.t <= t) p = e.p;
  return p;
};
for (const a of asks) {
  const [rs, ts] = a.split(':');
  const n = Number(rs);
  const es = byRun[n] || [];
  const O = applyOrder(es, n);
  for (const t of ts.split(',').map(Number)) {
    const today = [...upAt(es, t)];
    const order = O.standing(t).map((s) => `${s.k}: ${s.x}`);
    const shots = es.filter((e) => e.e === 'shot').sort((p, q) => Math.abs(p.t - t) - Math.abs(q.t - t));
    console.log(`\n${basename(file, '.json')} run ${n} at ${t} s (frame ${shots[0] ? shots[0].f : '-'}), place today ${placeAt(es, t)}, under the order ${O.placeAt ? O.placeAt(t) : '?'}`);
    console.log(`  today (${today.length}): ${today.join(' / ')}`);
    console.log(`  order (${order.length}): ${order.join(' / ')}`);
  }
}
