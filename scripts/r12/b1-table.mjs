// Round 12, the b1 lane (notes/r12-b1.md): the rewards' cost, before and after, from b1-shots.sh's logs (r12-b1-sp.js's
// `cost`): each reward's first trigger in a ride, its frame's script time, draws and programs, and the means of the
// 36 ticks before it and the 60 after.
//   node scripts/r12/b1-table.mjs <before prefixes> <after prefixes> [rides]
// A prefixes argument is a comma-separated list of path prefixes a ride's name is put after (".../pair/B-" reads
// .../pair/B-ff48.json); where two hold a ride, the later wins. A log of a reduced-motion ride is never read.
import { existsSync, readFileSync } from 'node:fs';

const [beforeArg, afterArg, ridesArg] = process.argv.slice(2);
const RIDES = (ridesArg || 'ff48,ff50,em41,em39,em42,pc46,sk42,sk48,lamps').split(',');
const read = (file) => {
  if (!existsSync(file)) return null;
  let j = JSON.parse(readFileSync(file, 'utf8'));
  if (typeof j === 'string') j = JSON.parse(j);
  return j && j.reduced !== true ? j : null;
};
const pick = (prefixes, ride) => {
  let got = null;
  for (const p of prefixes.split(',')) got = read(`${p}${ride}.json`) || got;
  return got;
};
const f1 = (x) => (x == null ? '–' : Number(x).toFixed(1));
const cell = (c) =>
  c
    ? `${f1(c.trigger.ms)} ms, ${c.trigger.calls} draws, ${c.trigger.programs} prog | ${f1(c.post.ms)} ms (max ${f1(c.post.maxMs)}), ${f1(c.post.calls)} draws (before it ${f1(c.pre.calls)}), prog ${c.pre.programs}→${c.post.programs}`
    : '– | –';
console.log('| reward (ride, tick) | before: trigger frame | before: the second after | after: trigger frame | after: the second after |');
console.log('|---|---|---|---|---|');
for (const ride of RIDES) {
  const b = pick(beforeArg, ride);
  const a = pick(afterArg, ride);
  const kinds = new Set([...Object.keys((a && a.cost) || {}), ...Object.keys((b && b.cost) || {})]);
  for (const k of kinds) {
    const cb = b && b.cost && b.cost[k];
    const ca = a && a.cost && a.cost[k];
    console.log(`| ${ride} ${k} @${(ca || cb).tick} | ${cell(cb)} | ${cell(ca)} |`);
  }
}
