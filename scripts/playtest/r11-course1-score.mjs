// Round 11, the course1 lane: scores a re-sort's answers against course0's keys (r11-course0-sort.mjs writes them).
//   node scripts/playtest/r11-course1-score.mjs verbs <answers.json> <keys/verbs2.json>
//     answers: { "Y01": { "verb": "gates", "conf": "high" }, ..., "pairs": [["Y03", "Y17"], ...] }
//     prints verbs named right (and at medium confidence or better), and the same verb on two mountains told apart
//     (a real pair is told apart when the critic names both sheets' verb right, or lists them as a pair).
//   node scripts/playtest/r11-course1-score.mjs same <answers.json> <keys/same.json>
//     answers: { "M1": "AB CD EF", ... } prints the pairwise calls right (15 a mountain) and the stages grouped right.
//   node scripts/playtest/r11-course1-score.mjs stages <answers.json> <keys/stages.json>
//     answers: { "S01": { "mountain": "ember", "stage": 2 }, ... } prints mountains and stages placed right.
import { readFileSync } from 'node:fs';

const [mode, ansFile, keyFile] = process.argv.slice(2);
const ans = JSON.parse(readFileSync(ansFile, 'utf8'));
const key = JSON.parse(readFileSync(keyFile, 'utf8'));
const SURE = new Set(['medium', 'medium-high', 'high']);

if (mode === 'verbs') {
  let right = 0;
  let sure = 0;
  const wrong = [];
  for (const [y, k] of Object.entries(key)) {
    const a = ans[y] ?? {};
    const ok = String(a.verb ?? '').toLowerCase() === k.verb;
    if (ok) right++;
    if (ok && SURE.has(String(a.conf ?? '').toLowerCase())) sure++;
    if (!ok) wrong.push(`${y} ${k.name} (${k.verb}) read as ${a.verb ?? '-'}`);
  }
  // The real pairs: the same verb on two mountains.
  const byVerb = {};
  for (const [y, k] of Object.entries(key)) (byVerb[k.verb] ??= []).push(y);
  const real = Object.entries(byVerb).filter(([, ys]) => ys.length === 2);
  const said = (ans.pairs ?? []).map((p) => [...p].sort().join(' '));
  let apart = 0;
  for (const [verb, ys] of real) {
    const listed = said.includes([...ys].sort().join(' '));
    const both = ys.every((y) => String(ans[y]?.verb ?? '').toLowerCase() === verb);
    if (listed || both) apart++;
    console.log(`pair ${verb}: ${ys.join(' ')} listed ${listed} both named ${both}`);
  }
  const n = Object.keys(key).length;
  console.log(`verbs named right ${right}/${n} (${((100 * right) / n).toFixed(1)}%), at medium or better ${sure}/${n}; same verb on two mountains told apart ${apart}/${real.length}`);
  for (const w of wrong) console.log('  ' + w);
} else if (mode === 'same') {
  let pairs = 0;
  let pairsRight = 0;
  let stages = 0;
  let stagesRight = 0;
  for (const [m, k] of Object.entries(key)) {
    const groups = String(ans[m] ?? '').trim().split(/\s+/).map((g) => g.toUpperCase());
    const said = {};
    groups.forEach((g, i) => [...g].forEach((ch) => (said[ch] = i)));
    const letters = Object.keys(k.letters);
    for (let i = 0; i < letters.length; i++)
      for (let j = i + 1; j < letters.length; j++) {
        const a = letters[i];
        const b = letters[j];
        pairs++;
        if ((k.letters[a] === k.letters[b]) === (said[a] !== undefined && said[a] === said[b])) pairsRight++;
      }
    for (const st of [1, 2, 3]) {
      stages++;
      const mine = letters.filter((l) => k.letters[l] === st).sort().join('');
      if (groups.some((g) => [...g].sort().join('') === mine)) stagesRight++;
    }
    console.log(`${m} ${k.id}: said ${groups.join(' ')}; truth ${[1, 2, 3].map((st) => letters.filter((l) => k.letters[l] === st).join('')).join(' ')}`);
  }
  console.log(`same stage or not: ${pairsRight}/${pairs} pairwise (${((100 * pairsRight) / pairs).toFixed(1)}%), stages grouped right ${stagesRight}/${stages}`);
} else if (mode === 'stages') {
  let m = 0;
  let st = 0;
  const n = Object.keys(key).length;
  for (const [s, k] of Object.entries(key)) {
    const a = ans[s] ?? {};
    if (String(a.mountain ?? '').toLowerCase() === k.id) m++;
    if (String(a.mountain ?? '').toLowerCase() === k.id && Number(a.stage) === k.stage) st++;
  }
  console.log(`mountain named right ${m}/${n} (${((100 * m) / n).toFixed(1)}%), stage placed ${st}/${n}`);
}
