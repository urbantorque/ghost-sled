// Round 11, the main lane after the sitting (DECISIONS 447): r11-main-ablate.js's output, a line a probe: the frame
// callback's script with the cost (kept) and without it (away), every other frame of one run, and what taking it away
// saved a frame (the means' difference, with its standard error, and the medians').
//   node scripts/playtest/r11-main-ablate.mjs <out-dir>
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  const t = fs.readFileSync(path.join(dir, f), 'utf8');
  const line = t.split('\n').find((x) => x.startsWith('"{') || x.startsWith('{'));
  if (!line) {
    console.log(`${f}: no result (${t.slice(0, 120).replace(/\s+/g, ' ')})`);
    continue;
  }
  let v = JSON.parse(line);
  if (typeof v === 'string') v = JSON.parse(v);
  const k = v.kept;
  const a = v.away;
  console.log(`${f.replace('.json', '').padEnd(18)} ${v.mountain} ${v.tier}  frames ${k.n}/${a.n}  mean ${k.mean} / ${a.mean}  median ${k.median} / ${a.median}  saved ${v.saved} ± ${v.savedSe} (median ${v.savedMedian})  paired ${v.paired ? `${v.paired.mean} ± ${v.paired.se} (n ${v.paired.n})` : '-'}${v.occ ? `  occ ${v.occ.marks} marks ${v.occ.measures} measures ${v.occ.ms} ms in ${v.occ.seconds} s` : ''}`);
}
