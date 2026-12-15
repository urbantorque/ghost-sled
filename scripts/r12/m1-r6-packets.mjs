// Round 12, the m1 lane (R6): the readers' packets from the R6 sitting's captures, each copied into a folder whose path
// names nothing, and the key (what each packet is, and the words the game put on screen, for the right answers) beside
// the lane's other keys, never in a folder a reader opens.
//   node scripts/r12/m1-r6-packets.mjs goal <starts dir> <out dir> <key.json>
//     Ten packets: two each on fresh, novice-1, mid-2 and novice-5, one each on mid-10 and mid-50 (r1's spread). Each is
//     the title (0-title.jpg) then the run's frames in order (1.jpg ...), from r12-r0-starts.js.
//   node scripts/r12/m1-r6-packets.mjs verdict <out dir> <key.json> <job dir>:<run> [...]
//     One packet a results frame (the capture's 4.5 s frame, r12-r0-capture.js), as 1.jpg, in the order given.
//   node scripts/r12/m1-r6-packets.mjs points <job dir> <out dir> <key.json> <run> [...]
//     One packet: the results of the runs given, in order, as 1.jpg ... (the sheet's keys capture, runs 1 to 5).
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const [mode, ...a] = process.argv.slice(2);
const report = (dir) => {
  for (const f of ['result.json', 'report.json']) {
    if (!existsSync(dir + f)) continue;
    let j = JSON.parse(readFileSync(dir + f, 'utf8'));
    if (typeof j === 'string') j = JSON.parse(j);
    return j;
  }
  return null;
};
const slash = (d) => (d.endsWith('/') ? d : d + '/');
const fresh = (d) => {
  rmSync(d, { recursive: true, force: true });
  mkdirSync(d, { recursive: true });
};

if (mode === 'goal') {
  const [src, out, keyFile] = [slash(a[0]), slash(a[1]), a[2]];
  const r = report(src);
  const saves = ['fresh', 'fresh', 'novice-1', 'novice-1', 'mid-2', 'mid-2', 'novice-5', 'novice-5', 'mid-10', 'mid-50'];
  const key = {};
  fresh(out);
  saves.forEach((save, i) => {
    const id = `reader-${String(i + 1).padStart(2, '0')}`;
    const d = `${out}${id}/`;
    mkdirSync(d, { recursive: true });
    const frames = readdirSync(src + save).filter((f) => /^run-.*\.jpg$/.test(f)).sort();
    copyFileSync(`${src}${save}/title.jpg`, `${d}0-title.jpg`);
    frames.forEach((f, k) => copyFileSync(`${src}${save}/${f}`, `${d}${k + 1}.jpg`));
    const L = r && r.loads ? r.loads.find((x) => x.save === save) : null;
    key[id] = { save, frames: ['title.jpg', ...frames], ride: L ? L.ride : null, runs: L ? L.runs : null, mountain: L ? L.mountain : null, words: L ? L.words : null };
  });
  writeFileSync(keyFile, JSON.stringify(key, null, 2));
  console.log(`goal: ${saves.length} packets in ${out}; key ${keyFile}`);
} else if (mode === 'verdict') {
  const [out, keyFile, ...picks] = [slash(a[0]), a[1], ...a.slice(2)];
  const key = {};
  fresh(out);
  picks.forEach((p, i) => {
    const k = p.lastIndexOf(':');
    const dir = slash(p.slice(0, k));
    const run = +p.slice(k + 1);
    const id = `reader-${String(i + 1).padStart(2, '0')}`;
    mkdirSync(`${out}${id}`, { recursive: true });
    copyFileSync(`${dir}r${run}-results-4.5s.jpg`, `${out}${id}/1.jpg`);
    const r = report(dir);
    const R = r ? r.runs.find((x) => x.n + ((r.cfg && r.cfg.from) || 1) - 1 === run) : null;
    const m = R && R.model ? R.model : null;
    key[id] = { src: `${dir}r${run}-results-4.5s.jpg`, run, words: R ? R.resultsWords : null, verdict: m ? m.verdict ?? null : null, mountain: m ? m.mountainId ?? m.mountain ?? null : null };
  });
  writeFileSync(keyFile, JSON.stringify(key, null, 2));
  console.log(`verdict: ${picks.length} packets in ${out}; key ${keyFile}`);
} else if (mode === 'points') {
  const [dir, out, keyFile, ...runs] = [slash(a[0]), slash(a[1]), a[2], ...a.slice(3).map(Number)];
  fresh(out);
  const r = report(dir);
  const key = { src: dir, runs: [] };
  runs.forEach((run, i) => {
    const names = [`r${run}-results-4.5s.jpg`, `r${run}-results-2.0s.jpg`, `r${run}-results-0.6s.jpg`];
    const f = names.find((x) => existsSync(dir + x));
    if (!f) throw new Error(`no results frame for run ${run} in ${dir}`);
    copyFileSync(dir + f, `${out}${i + 1}.jpg`);
    const R = r ? r.runs.find((x) => x.n === run) : null;
    key.runs.push({ run, frame: f, words: R ? R.resultsWords : null });
  });
  writeFileSync(keyFile, JSON.stringify(key, null, 2));
  console.log(`points: ${runs.length} frames in ${out}; key ${keyFile}`);
} else {
  console.log('usage: goal | verdict | points (see the head of this file)');
}
