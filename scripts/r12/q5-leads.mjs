// Round 12, q5: every gate row's lead in a count's report (q0-count.js's events): the row's first tag new ("n", kind
// "arch") to the gate passed (the sim's "charm" event for that gate, else the row gone ("g") and its last 3 m at the
// speed of the gate's last still), each run's rows in order, with the speed and the air where the report has them.
// (The critic's n3: and each lead in sim time, the sim's tick at the row's rise read between the ticked events around
// it, so a take whose page stalled is read as the ride was: a stall between the two ticked events is spread over them.)
//   node scripts/r12/q5-leads.mjs <report.json> [...]
import { readFileSync } from 'node:fs';

for (const f of process.argv.slice(2)) {
  let j = JSON.parse(readFileSync(f, 'utf8'));
  if (typeof j === 'string') j = JSON.parse(j);
  console.log(f);
  let run = 0;
  const runs = {};
  for (const e of j.events) {
    if (e.e === 'start') run = e.run;
    if (run) (runs[run] ||= []).push(e);
  }
  for (const [n, evs] of Object.entries(runs)) {
    const ticked = evs.filter((e) => e.tick != null && e.t != null);
    const tickAt = (t) => {
      let i = ticked.findIndex((e) => e.t >= t);
      if (i < 0) return null;
      if (i === 0) return ticked[0].tick;
      const a = ticked[i - 1], b = ticked[i];
      return a.tick + ((b.tick - a.tick) * (t - a.t)) / Math.max(1e-6, b.t - a.t);
    };
    const rows = [];
    let open = null;
    let lastArch = -9;
    let lastV = 0;
    for (const e of evs) {
      if (e.e === 'gate') lastV = e.v;
      if (e.e === 'n' && e.k === 'arch') {
        if (e.t - lastArch > 0.25 && !open) open = { at: e.t, words: [] };
        if (open) open.words.push(e.x);
        lastArch = e.t;
      }
      if (open && e.e === 'g' && e.k === 'arch' && open.gone === undefined) open.gone = e.t;
      if (open && e.e === 'sim' && e.type === 'charm') {
        const t0 = tickAt(open.at);
        rows.push({ ...open, gate: e.gate, met: e.t, z: e.z, how: 'charm', simLead: t0 == null || e.tick == null ? null : (e.tick - t0) / 60 });
        open = null;
      } else if (open && open.gone !== undefined && e.t - open.gone > 1.5) {
        rows.push({ ...open, met: open.gone + 3 / Math.max(1, lastV), how: 'gone' });
        open = null;
      }
    }
    if (open && open.gone !== undefined) rows.push({ ...open, met: open.gone + 3 / Math.max(1, lastV), how: 'gone' });
    const cells = rows.map((r) => `${r.at.toFixed(2)} s -> ${(r.met - r.at).toFixed(2)} s${r.simLead != null ? ` (sim ${r.simLead.toFixed(2)} s)` : ''}${r.gate !== undefined ? ` (gate ${r.gate})` : ` (${r.how})`}`);
    console.log(`  run ${n}: ${rows.length} rows: ${cells.join('; ')}`);
  }
}
