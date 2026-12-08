// Round 12, the q0 lane (brief items 7 and 8): the prototype frames to shoot, as one job list for q0-proto.sh.
//   node scripts/r12/q0-proto-jobs.mjs [<stills dir>=prototypes/r12/stills] > prototypes/r12/stills/jobs.json
// - seq: every still of runs 1 and 2's first 30 s, today and the order (keys: the new-player critic; touch: looked at);
// - gate: every gate still of runs 2 and 3 with the sketch's arches, the rest as today (the sketch's readers), and the
//   same with today's arches as the stage page draws them (checked by eye against the game's own frames);
// - page: seq.html itself at a desk's and a phone's size (the guidelines' look, the console read).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] || 'prototypes/r12/stills';
const jobs = [];
for (const form of ['keys', 'touch']) {
  const f = join(dir, `index-${form}.json`);
  if (!existsSync(f)) continue;
  const rows = JSON.parse(readFileSync(f, 'utf8'));
  for (const r of rows) {
    const w = r.vw || (form === 'keys' ? 907 : 800);
    const h = r.vh || (form === 'keys' ? 510 : 450);
    if (r.why === 'seq' && r.run <= 2) {
      jobs.push({ s: r.tag, v: 'today', arch: 'today', file: `seq/${r.tag}-today.jpg`, w, h });
      jobs.push({ s: r.tag, v: 'order', arch: 'sketch', file: `seq/${r.tag}-order.jpg`, w, h });
    }
    if (/^gate/.test(r.why) && r.run >= 2) {
      jobs.push({ s: r.tag, v: 'today', arch: 'sketch', file: `gate/${r.tag}-sketch.jpg`, w, h });
      jobs.push({ s: r.tag, v: 'today', arch: 'today', file: `gate/${r.tag}-today.jpg`, w, h });
    }
  }
}
for (const [w, h, name] of [[1280, 720, 'desk'], [390, 844, 'phone']]) {
  jobs.push({ url: 'prototypes/r12/seq.html?set=keys&run=1', file: `page/seq-${name}.png`, w, h });
}
process.stdout.write(JSON.stringify(jobs, null, 1));
console.error(`${jobs.length} jobs`);
