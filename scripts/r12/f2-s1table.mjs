// Round 12, f2 (notes/r12-f2.md, "S1's odds, both stand-ins"): S1's odds table, round 10's rules (S0's digest) against a
// window digest (s0-digest.mjs --dir shots/r12/f2), all variants, the pool column from a second digest (the one whose
// scratch pools were replayed), and the band counts. Reads only.
//   node scripts/r12/f2-s1table.mjs <window digest.json> <pool digest.json> [<older window digest.json>]
import { readFileSync } from 'node:fs';
const base = JSON.parse(readFileSync('C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/s0/digest.json', 'utf8'));
const win = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const pool = JSON.parse(readFileSync(process.argv[3], 'utf8'));
const old = process.argv[4] ? JSON.parse(readFileSync(process.argv[4], 'utf8')) : null;
const pct = (d, k) => { const c = d && d.cells[k]; return c && c.met ? Math.round((100 * c.won) / c.met) : null; };
const met = (d, k) => { const c = d && d.cells[k]; return c ? c.met : 0; };
const inb = (x) => x !== null && x >= 35 && x <= 75;
let bw = 0, br = 0, bb = 0, both = 0, tw = 0, tr = 0, tb = 0, tboth = 0;
for (const p of base.pieces) {
  const k = (who) => `${p.id}/${p.index}/*/${who}`;
  const [f0, f1, b0, b1, q0, q1] = [pct(base, k('first')), pct(win, k('first')), pct(base, k('bot45')), pct(win, k('bot45')), pct(base, k('pool')), pct(pool, k('pool'))];
  const o = old ? ` [was ${pct(old, k('first'))} / ${pct(old, k('bot45'))}]` : '';
  const on = inb(f1) && inb(b1) ? 'both' : inb(f1) ? 'first' : inb(b1) ? 'bot45' : 'neither';
  if (inb(f1)) bw++; if (inb(f1) || inb(b1)) br++; if (inb(b1)) bb++; if (inb(f1) && inb(b1)) both++;
  if (inb(f0)) tw++; if (inb(f0) || inb(b0)) tr++; if (inb(b0)) tb++; if (inb(f0) && inb(b0)) tboth++;
  console.log(`| ${p.name} | ${f0} to **${f1}** | ${b0} to **${b1}** | ${q0} to **${q1}** (${met(pool, k('pool'))}) | ${on} |${o}`);
}
console.log(`\nfirst try in the band: ${bw} of 24 (round 10's rules ${tw}); either: ${br} (${tr}); bot45: ${bb} (${tb}); both: ${both} (${tboth})`);
