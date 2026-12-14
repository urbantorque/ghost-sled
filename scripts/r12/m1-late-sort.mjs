// Round 12, m1 (Q6's count, as read): the count's new things read by DECISIONS 454's readings, beside q1's sort of the
// close pairs (shots/r12/q1/late-sort.mjs, DECISIONS 465).
//   As written (the count's own): every new thing, the gate's row as one; pairs inside 1.5 s; the most in any 1.5 s.
//   As read: words that change in place are not new (a thing whose element was already up: the combo's chip taking its
//   paid figure, a reveal's lines growing, a lesson's tick); your own fall or save, and the avalanche closing in, are
//   new but exempt from the 1.5 s rule; a pair 1.35 s or more apart is at the window's edge (the probe marks a thing new
//   at a quarter of its fade-in) and listed apart. A bank (the chip's paid figure "+N" and the callout's or card's "Combo
//   +N", the repeated figure of DECISIONS 465) is counted apart: no reading makes it one. What is left is listed: the
//   pairs no reading accounts for.
//   node scripts/r12/m1-late-sort.mjs <report.json> [...] [--list]
import { densest, runsOf, readReport } from './q0-count-digest.mjs';

const args = process.argv.slice(2);
const list = args.includes('--list');
const OWN = /Wipeout|saved you|falls? left|lantern not lit|Lantern lit|no cell full|took the crash/;
const CLOSING = (e) => e.k === 'avalanche' || e.k === 'danger';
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
      // (In place: the element was up; or a lesson's next line, or a reveal's, replacing its own kind's inside 1.5 s.)
      const prev = news[news.length - 1];
      const was = up.has(e.id) || (!!prev && prev.k === e.k && (e.k === 'lesson' || e.k === 'reveal') && e.t - prev.t < 1.5);
      up.set(e.id, e);
      if (e.e !== 'n' || e.ph !== 'run') continue;
      if (e.k === 'arch') {
        const near = e.t - lastArch < 0.25;
        lastArch = e.t;
        if (near) continue;
      }
      news.push({ ...e, inPlace: was, own: OWN.test(e.x || '') || CLOSING(e) });
    }
    const pairsOf = (xs) => {
      const out = [];
      for (let i = 1; i < xs.length; i++) if (xs[i].t - xs[i - 1].t < 1.5) out.push([xs[i - 1], xs[i]]);
      return out;
    };
    const written = pairsOf(news);
    // (As read the score under the time is one of the HUD's four, q1's item 15: not a new thing.)
    const fresh = news.filter((n) => !n.inPlace && n.k !== 'score');
    const read = pairsOf(fresh);
    const c = { own: 0, edge: 0, bank: 0, rest: [] };
    const paid = (e) => e.k === 'combo' && /^\+[0-9,]+$/.test((e.x || '').trim());
    const said = (e) => (e.k === 'callout' || e.k === 'card') && /^Combo \+/.test(e.x || '');
    for (const [a, b] of read) {
      if (a.own || b.own) c.own++;
      else if ((paid(a) && said(b)) || (said(a) && paid(b))) c.bank++;
      else if (b.t - a.t >= 1.35) c.edge++;
      else c.rest.push(`${b.t.toFixed(2)} (+${(b.t - a.t).toFixed(2)}) ${a.k}: ${(a.x || '').slice(0, 34)} -> ${b.k}: ${(b.x || '').slice(0, 44)}`);
    }
    const counted = fresh.filter((n) => !n.own);
    const most = densest(counted.map((n) => n.t), 1.5);
    console.log(`run ${run}: as written ${written.length} close pairs, most ${densest(news.map((n) => n.t), 1.5).most} new in 1.5 s; as read ${news.filter((n) => n.inPlace).length} changes in place and ${news.filter((n) => !n.inPlace && n.k === 'score').length} of the score's not new, ${read.length} close pairs: own fall or save ${c.own}, a bank's two ${c.bank}, at the edge ${c.edge}, the rest ${c.rest.length}; most new in 1.5 s, the exempt aside: ${most.most}${most.at !== null ? ` from ${most.at.toFixed(2)} s` : ''}`);
    if (list) for (const r of c.rest) console.log('   ' + r);
  }
}
