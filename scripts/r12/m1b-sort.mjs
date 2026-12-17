// Round 12, m1b (Q6's count, as read): m1's sort of the close pairs (m1-late-sort.mjs, below unchanged but for one
// thing) with a relabel read as DECISIONS 478 reads it. A relabel is a place step's words taking the last step's
// standing line in place (q3's mend, 59f832b3, told to the Voice at b24963db): the same callout line, one race word for
// another. m1's sort set it aside as words changing in place; the main lane's call (478, the critics' second recheck s1)
// is that it is a new thing to a reader. Both are given: "m1's sort" (a relabel in place) and "478" (a relabel new).
//   As written (the count's own): every new thing, the gate's row as one; pairs inside 1.5 s; the most in any 1.5 s.
//   As read: words that change in place are not new (a thing whose element was already up: the combo's chip taking its
//   paid figure, a reveal's lines growing, a lesson's tick), but a relabel under 478; your own fall or save, and the
//   avalanche closing in, are new but exempt from the 1.5 s rule; a pair 1.35 s or more apart is at the window's edge
//   and listed apart. A bank (the chip's paid figure "+N" and the callout's or card's "Combo +N") is counted apart. What
//   is left is listed: the pairs no reading accounts for.
//   node scripts/r12/m1b-sort.mjs <report.json> [...] [--list]
import { densest, runsOf, readReport } from './q0-count-digest.mjs';

const args = process.argv.slice(2);
const list = args.includes('--list');
const OWN = /Wipeout|saved you|falls? left|lantern not lit|Lantern lit|no cell full|took the crash/;
const CLOSING = (e) => e.k === 'avalanche' || e.k === 'danger';
const RACE = /passed you$|^You passed |^You took the lead$|^\d+ riders passed you$|^You passed \d+ riders$/;
const pairsOf = (xs) => {
  const out = [];
  for (let i = 1; i < xs.length; i++) if (xs[i].t - xs[i - 1].t < 1.5) out.push([xs[i - 1], xs[i]]);
  return out;
};
const paid = (e) => e.k === 'combo' && /^\+[0-9,]+$/.test((e.x || '').trim());
const said = (e) => (e.k === 'callout' || e.k === 'card') && /^Combo \+/.test(e.x || '');
function sortPairs(read) {
  const c = { own: 0, edge: 0, bank: 0, rest: [] };
  for (const [a, b] of read) {
    if (a.own || b.own) c.own++;
    else if ((paid(a) && said(b)) || (said(a) && paid(b))) c.bank++;
    else if (b.t - a.t >= 1.35) c.edge++;
    else c.rest.push(`${b.t.toFixed(2)} (+${(b.t - a.t).toFixed(2)}) ${a.k}: ${(a.x || '').slice(0, 34)}${a.relabel ? ' [relabel]' : ''} -> ${b.k}: ${(b.x || '').slice(0, 44)}${b.relabel ? ' [relabel]' : ''}`);
  }
  return c;
}
for (const f of args.filter((a) => !a.startsWith('--'))) {
  const R = readReport(f);
  console.log(`\n${f}`);
  for (const [run, ev] of Object.entries(runsOf(R.events))) {
    const up = new Map();
    const news = [];
    let lastArch = -9;
    for (const e of ev) {
      if (e.e === 'g') {
        up.delete(e.id);
        continue;
      }
      if (e.e !== 'n' && e.e !== 'back') continue;
      const prev = news[news.length - 1];
      const before = up.get(e.id);
      const was = !!before || (!!prev && prev.k === e.k && (e.k === 'lesson' || e.k === 'reveal') && e.t - prev.t < 1.5);
      // (478: one race word for another on the same standing line.)
      const relabel = !!before && e.k === 'callout' && RACE.test((before.x || '').trim()) && RACE.test((e.x || '').trim()) && before.x !== e.x;
      up.set(e.id, e);
      if (e.e !== 'n' || e.ph !== 'run') continue;
      if (e.k === 'arch') {
        const near = e.t - lastArch < 0.25;
        lastArch = e.t;
        if (near) continue;
      }
      news.push({ ...e, inPlace: was, relabel, own: OWN.test(e.x || '') || CLOSING(e) });
    }
    const written = pairsOf(news);
    const freshM1 = news.filter((n) => !n.inPlace && n.k !== 'score');
    const fresh478 = news.filter((n) => (!n.inPlace || n.relabel) && n.k !== 'score');
    const cM1 = sortPairs(pairsOf(freshM1));
    const c478 = sortPairs(pairsOf(fresh478));
    const mostM1 = densest(freshM1.filter((n) => !n.own).map((n) => n.t), 1.5);
    const most478 = densest(fresh478.filter((n) => !n.own).map((n) => n.t), 1.5);
    const relabels = news.filter((n) => n.relabel);
    console.log(`run ${run}: as written ${written.length} close pairs, most ${densest(news.map((n) => n.t), 1.5).most} new in 1.5 s; ${news.filter((n) => n.inPlace).length} changes in place (${relabels.length} relabels), ${news.filter((n) => !n.inPlace && n.k === 'score').length} of the score's`);
    console.log(`   m1's sort (a relabel in place): ${pairsOf(freshM1).length} close pairs: own ${cM1.own}, bank ${cM1.bank}, edge ${cM1.edge}, the rest ${cM1.rest.length}; most new in 1.5 s, the exempt aside: ${mostM1.most}${mostM1.at !== null ? ` from ${mostM1.at.toFixed(2)} s` : ''}`);
    console.log(`   478 (a relabel new): ${pairsOf(fresh478).length} close pairs: own ${c478.own}, bank ${c478.bank}, edge ${c478.edge}, the rest ${c478.rest.length}; most new in 1.5 s, the exempt aside: ${most478.most}${most478.at !== null ? ` from ${most478.at.toFixed(2)} s` : ''}`);
    for (const r of relabels) console.log(`   relabel ${r.t.toFixed(2)} s: ${up.get(r.id) ? '' : ''}${(r.x || '').slice(0, 44)}`);
    if (list) for (const r of c478.rest) console.log('     ' + r);
  }
}
