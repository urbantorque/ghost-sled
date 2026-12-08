// Round 12, the q0 lane (brief item 7): the prototypes' stills from a `stills` capture (q0-count.js). Each still's
// JSON goes to prototypes/r12/stills/ with what the speaking order lets stand at its moment (q0-order.mjs over that
// capture's own log), and its scene-alone frame beside it. A thing the order moved to a moment where today's game no
// longer had it up is named with the still it stood in, so the stage page can take its look from there.
//   node scripts/r12/q0-proto-data.mjs <stills report.json> <its frames dir> [<out dir>]
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyOrder } from './q0-order.mjs';
import { readReport, refresh } from './q0-count-digest.mjs';

const [repFile, framesDir, outArg] = process.argv.slice(2);
const out = outArg || 'prototypes/r12/stills';
mkdirSync(out, { recursive: true });
const rep = readReport(repFile);
rep.events = refresh(rep.events || []);
const norm = (s) => s.replace(/[0-9][0-9,.]*/g, '#').replace(/\s+/g, ' ').trim();
const byRun = {};
let cur = 0;
for (const e of rep.events || []) {
  if (e.e === 'start') cur = e.run;
  if (cur) (byRun[cur] ||= []).push(e);
}
const stills = Object.entries(rep.stills || {}).map(([tag, st]) => ({ tag, st })).filter((s) => s.st && !s.st.error);
const index = [];
for (const R of rep.runs || []) {
  const ev = byRun[R.n] || [];
  const o = applyOrder(ev.filter((e) => e.ph === undefined || e.ph === 'run' || e.e === 'p' || e.e === 'g'), R.n);
  const mine = stills.filter((s) => s.st.run === R.n).sort((a, b) => a.st.t - b.st.t);
  for (const { tag, st } of mine) {
    const standing = o.standing(st.t).map((s) => {
      // (A thing whose words change in place, the pill's "side by side" to "26 m ahead", the combo's figure, is the
      // same thing: the order's ask keeps its first words, the still has them as they stood at this moment.)
      const same = ['pill', 'combo', 'raceline', 'toline', 'avalanche', 'danger'].includes(s.k) ? st.units.filter((u) => u.k === s.k) : [];
      if (same.length === 1 && norm(same[0].x) !== norm(s.x)) s = Object.assign({}, s, { x: same[0].x });
      const here = st.units.some((u) => u.k === s.k && norm(u.x) === norm(s.x));
      let from = null;
      if (!here && !['tag', 'arch', 'say', 'grave', 'marker', 'line', 'edge'].includes(s.k)) {
        // The still nearest its own moment today in which it stood.
        let best = null;
        for (const m of mine) if (m.st.units.some((u) => u.k === s.k && norm(u.x) === norm(s.x)) && (!best || Math.abs(m.st.t - s.on) < Math.abs(best.st.t - s.on))) best = m;
        from = best ? best.tag : null;
      }
      return { id: s.id, k: s.k, x: s.x, slot: s.slot, from };
    });
    const place = o.placeAt(st.t);
    // A gate's offers as the run met it (a later gate's are drawn after the run starts, so the run's info has them unset).
    const gates = ((R.info && R.info.gates) || []).map((g) => {
      const met = ev.find((e) => e.e === 'gate' && e.gate === g.index && Array.isArray(e.offers));
      return met ? Object.assign({}, g, { offers: met.offers }) : g;
    });
    const data = Object.assign({}, st, { gates, order: { standing, place, hidePlaceDelta: !!place && place !== st.place } });
    writeFileSync(join(out, tag + '.json'), JSON.stringify(data));
    copyFileSync(join(framesDir, tag + '-bare.jpg'), join(out, tag + '-bare.jpg'));
    index.push({ tag, run: R.n, t: st.t, why: tag.replace(/^.*?-r\d+-[\d.]+s-/, ''), vw: st.vw, vh: st.vh, today: st.units.length, order: standing.length, todayUnits: st.units.map((u) => `${u.k}: ${u.x}`), orderUnits: standing.map((s) => `${s.k}: ${s.x}`), place: st.place, orderPlace: place });
  }
}
writeFileSync(join(out, `index-${rep.tag}.json`), JSON.stringify(index, null, 1));
console.log(`${index.length} stills for ${rep.tag}`);
