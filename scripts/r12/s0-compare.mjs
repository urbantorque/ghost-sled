// Round 12, milestone 0, the s0 lane (notes/r12-s0.md section 5): what a tune did. Lays digest-<tag>.json (s0-digest.mjs
// --tag <tag>) beside the baseline's digest.json, piece by piece and variant by variant, for the pilots both have, as
// won of met in % (today -> tuned). Only the pieces the tune rode are printed.
//   node scripts/r12/s0-compare.mjs <tag> [pilots, default first,bot45,pool]
import { readFileSync } from 'node:fs';

const SH = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/s0/';
// (Round 12, f2: a third argument names the folder the tuned digest is in, the window's under shots/r12/f2/.)
const [tag, who, dir] = process.argv.slice(2);
const pilots = (who ?? 'first,bot45,pool').split(',');
const base = JSON.parse(readFileSync(`${SH}digest.json`, 'utf8'));
const tuned = JSON.parse(readFileSync(`${dir ? dir.replace(/\/?$/, '/') : SH}digest-${tag}.json`, 'utf8'));
const pct = (c) => (c && c.met ? Math.round((100 * c.won) / c.met) : null);
const cell = (d, k) => d.cells[k];
console.log(`| Piece | Variant | ${pilots.map((p) => `${p}: today -> ${tag}`).join(' | ')} |`);
console.log(`|---|---|${pilots.map(() => '---:').join('|')}|`);
for (const p of base.pieces) {
  const keys = Object.keys(tuned.cells).filter((k) => k.startsWith(`${p.id}/${p.index}/`));
  if (!keys.length) continue;
  const variants = [...new Set(keys.map((k) => k.split('/')[2]))].sort((a, b) => (a === '*' ? -1 : b === '*' ? 1 : a < b ? -1 : 1));
  for (const v of variants) {
    const row = pilots.map((who) => {
      const k = `${p.id}/${p.index}/${v}/${who}`;
      const a = pct(cell(base, k));
      const b = pct(cell(tuned, k));
      if (a === null && b === null) return '-';
      const n = cell(tuned, k)?.met;
      return `${a ?? '-'} -> **${b ?? '-'}**${n ? ` (${n})` : ''}`;
    });
    console.log(`| ${v === '*' ? `**${p.name}**` : ''} | ${v === '*' ? 'all' : v} | ${row.join(' | ')} |`);
  }
}
