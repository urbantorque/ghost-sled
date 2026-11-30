// Round 11, teach0: a moment from another ride of the same run put into a storyboard (prototypes/r11/lists), when the
// storyboard's own ride never met it (the keys stills of the third capture had no ward in runs 1 to 3). The still must
// already be in prototypes/r11/stills; the entry goes after the run's first moment of `afterKind`, at that moment's time
// plus 2 s, and its `why` says where it came from.
//   node scripts/playtest/r11-teach-insert.mjs <form> <still name> <run> <afterKind> "<map query after s=...&v=map>" "<why>"
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , form, still, runArg, afterKind, mapQ, why] = process.argv;
const run = Number(runArg);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dir = path.join(root, 'prototypes/r11/lists');
const lists = {};
for (const which of ['map', 'today']) {
  const p = path.join(dir, `${form}-${which}.json`);
  const list = JSON.parse(fs.readFileSync(p, 'utf8'));
  const kept = list.filter((m) => !m.name.endsWith(still));
  const i = kept.findIndex((m) => m.run === run && m.kind === afterKind);
  const at = i >= 0 ? kept[i].t + 2 : 0;
  const kind = still.replace(/^.*s-/, '');
  const entry = which === 'map' ? { name: `map-${still}`, q: `s=${still}&v=map&${mapQ}`, run, t: at, kind, why } : { name: `today-${still}`, q: `s=${still}`, run, t: at, kind };
  kept.splice(i + 1, 0, entry);
  kept.sort((a, b) => a.run - b.run || a.t - b.t);
  fs.writeFileSync(p, JSON.stringify(kept, null, 1));
  lists[which] = kept;
}
fs.writeFileSync(path.join(dir, `${form}-all.json`), JSON.stringify([...lists.map, ...lists.today], null, 1));
fs.writeFileSync(path.join(dir, `${form}-extra.json`), JSON.stringify([...lists.map, ...lists.today].filter((m) => m.name.endsWith(still)), null, 1));
console.log(`${still} put into ${form}'s run ${run} after its ${afterKind}`);
