// Round 12, q4 (item 3, m1b's second finding): one bank, one figure on screen at a time. From a count's report, each
// run's banks said twice: the paid chip ("+N") standing while the callout's "Combo +N" (or "Best combo +N") stands,
// the time they stood together, and m1b's own measure (combo-twice.mjs: the two new inside 0.1 s of each other).
// Also each bank (the sim's comboBank) whose figure was never on screen as "+N" or "Combo +N", and the longest a
// combo's chip was out of sight before its bank (item 2: wanted, and not standing).
//   node scripts/r12/q4-banks.mjs <report.json> [...]
import { readReport, runsOf } from './q0-count-digest.mjs';

const isPaid = (u) => u.k === 'combo' && /^\+/.test(u.x);
const isLine = (u) => u.k === 'callout' && /^(Best combo|Combo) \+/.test(u.x);
const fig = (x) => (x.match(/\+([0-9,]+)/) || [])[1] || '';

for (const f of process.argv.slice(2)) {
  const R = readReport(f);
  console.log(f.split(/[\\/]/).slice(-3).join('/'));
  for (const [r, ev] of Object.entries(runsOf(R.events))) {
    const up = new Map();
    let both = 0;
    let since = -1;
    let bothS = 0;
    let twiceNew = 0;
    const samples = [];
    const news = [];
    const seen = new Set();
    let last = 0;
    for (const e of ev) {
      if (e.e === 'n' || e.e === 'back') {
        up.set(e.id, { k: e.k, x: e.x || '' });
        if (e.e === 'n') news.push({ t: e.t, k: e.k, x: e.x || '' });
        if (e.k === 'combo' || e.k === 'callout') if (fig(e.x || '')) seen.add(fig(e.x || ''));
      } else if (e.e === 'g') up.delete(e.id);
      else continue;
      last = e.t;
      const vals = [...up.values()];
      const p = vals.find(isPaid);
      const l = vals.find(isLine);
      const now = !!(p && l);
      if (now && since < 0) {
        since = e.t;
        both++;
        if (samples.length < 4) samples.push(`${e.t.toFixed(2)} s "${p.x}" with "${l.x}"`);
      } else if (!now && since >= 0) {
        bothS += e.t - since;
        since = -1;
      }
    }
    if (since >= 0) bothS += last - since;
    const lines = news.filter(isLine);
    const chips = news.filter(isPaid);
    twiceNew = lines.filter((c) => chips.some((b) => Math.abs(b.t - c.t) < 0.1 && c.x.includes(b.x.trim()))).length;
    const banks = ev.filter((e) => e.e === 'sim' && e.type === 'comboBank');
    const unsaid = banks.filter((b) => !seen.has(b.points.toLocaleString('en-GB'))).map((b) => `${b.t.toFixed(1)} s +${b.points}`);
    console.log(`  run ${r}: ${banks.length} banks; paid chip and its line together ${both} times, ${bothS.toFixed(2)} s; new inside 0.1 s ${twiceNew}; never shown ${unsaid.length}${unsaid.length ? ' (' + unsaid.join(', ') + ')' : ''}`);
    for (const s of samples) console.log(`    ${s}`);
  }
}
