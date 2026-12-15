// Round 12, the m2 lane: the bots' jobs on a throttled CPU, read (notes/r12-m2.md, "The jobs on a throttled CPU").
// After jobsready.js pages (scripts/r12/m2-pages.sh, `throttle` 1, 4 or 6, `dwell` 3 or 6, the Trial open), named
// jobs-t<throttle>-d<dwell>-<n>.json. For each page: the rate the throttle reached on the main thread and in a worker;
// every job (the Daily's and the Cup's are both "pool": a pool job posted before the Daily's field came is the Daily's),
// its post and its reply, or its end unanswered, against the title, Ride and each results; when each field came, from
// the first results' first frame, and whether before run 2; the mountain each run rode and the button Run Again
// followed. Then each throttle and stay: each job's time where it finished, and how many pages had each field by run 2.
//   node scripts/r12/m2-jobsum.cjs <dir>
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
const read = (f) => {
  const t = fs.readFileSync(f, 'utf8');
  const i = t.indexOf('{"');
  const k = t.indexOf('"{');
  return k >= 0 && (i < 0 || k < i) ? JSON.parse(JSON.parse(t.slice(k, t.lastIndexOf('"') + 1))) : JSON.parse(t.slice(i, t.lastIndexOf('}') + 1));
};
const s = (ms) => (ms === null || ms === undefined || !Number.isFinite(ms) ? '-' : (ms / 1000).toFixed(2));
const groups = {};
for (const f of fs.readdirSync(dir).filter((x) => /^jobs-.*\.json$/.test(x)).sort()) {
  let j;
  try {
    j = read(path.join(dir, f));
  } catch (e) {
    console.log(f, 'unreadable', String(e).slice(0, 100));
    continue;
  }
  const th = j.cfg.throttle || 1;
  const key = `${th}x, ${j.cfg.dwell} s`;
  const g = (groups[key] ??= { pages: 0, daily: [], cup: [], trial: [], titleDaily: [], dailyBy2: 0, cupBy2: 0, trialBy2: 0, run2: [], ended: { daily: 0, cup: 0, trial: 0 } });
  g.pages++;
  const title = (j.ph.find((p) => p[0] === 'title') || [])[1];
  const runs = j.ph.filter((p) => p[0] === 'run');
  const resultsPh = j.ph.filter((p) => p[0] === 'results');
  const ride = runs[0]?.[1];
  const r1 = j.results[0]?.resultsAt;
  const run2 = runs[1]?.[1];
  const dailyAt = j.ready.dailyReady;
  const jobs = [];
  for (const w of j.workers) {
    if (!/ghost\.worker/.test(w.url)) continue;
    const ev = w.kinds
      .map((k) => {
        const m = /^(<?)(\w+)@(\d+)$/.exec(k);
        return m ? { reply: m[1] === '<', type: m[2], at: +m[3] } : null;
      })
      .filter(Boolean)
      .filter((e) => e.type === 'pool' || e.type === 'trial');
    const open = [];
    for (const e of ev) {
      if (!e.reply) {
        const job = { type: e.type, post: e.at, done: null, ended: null };
        jobs.push(job);
        open.push(job);
      } else {
        const job = open.find((x) => x.type === e.type && x.done === null);
        if (job) {
          job.done = e.at;
          open.splice(open.indexOf(job), 1);
        }
      }
    }
    for (const job of open) job.ended = w.ended;
  }
  jobs.sort((a, b) => a.post - b.post);
  // (The Daily's job is every pool job posted until the first pool reply; the Cup's is posted in that reply's handler.)
  const firstPool = Math.min(...j.workers.flatMap((w) => w.kinds.filter((k) => k.startsWith('<pool@')).map((k) => +k.split('@')[1])));
  for (const job of jobs) job.name = job.type === 'trial' ? 'Trial' : !Number.isFinite(firstPool) || job.post <= firstPool ? 'Daily' : 'Cup';
  const cal = j.calib && j.calib.rate ? `main ${j.calib.rate.main}x, worker ${j.calib.rate.worker}x${j.calib.endRate ? ` (at the end: main ${j.calib.endRate.main}x, worker ${j.calib.endRate.worker}x)` : ''}` : '1x (no throttle)';
  console.log(`\n${f}: ${key}${j.cfg.workerSlow > 1 ? `, the worker slowed ${j.cfg.workerSlow}x (${j.workers.filter((w) => w.slowed).length} slowed)` : ''} | throttle reached: ${cal} | mountains ${runs.map((p) => p[2]).join(',')} | buttons ${j.results.map((r) => `${r.button0 ?? '-'}/${r.button ?? '-'}`).join(' ')} | errors ${j.errors.length}`);
  console.log(`  title up ${s(title)} s, Ride ${s(ride - title)} s after it; first results at ${s(r1)} s; run 2 under way ${s(run2 - r1)} s after them`);
  for (const job of jobs) {
    const rs = resultsPh.filter((p) => p[1] <= job.post);
    const where = job.post < ride ? `title +${s(job.post - title)}` : `results ${rs.length} +${s(job.post - (rs.slice(-1)[0]?.[1] ?? 0))}`;
    const out = job.done !== null ? `done in ${s(job.done - job.post)}` : job.ended !== null ? `ENDED after ${s(job.ended - job.post)}` : 'open at the end';
    console.log(`  ${job.name.padEnd(5)} posted ${where.padEnd(20)} ${out}`);
    if (job.done !== null) g[job.name.toLowerCase()].push(job.done - job.post);
    else if (job.ended !== null) g.ended[job.name.toLowerCase()]++;
    if (job.name === 'Daily' && job.post < ride) g.titleDaily.push(job.done !== null ? `done ${s(job.done - job.post)}` : `ended at ${s(job.ended - job.post)}`);
  }
  const fields = ['dailyReady', 'cupReady', 'trialReady'].map((k) => {
    const t = j.ready[k];
    if (t === undefined) return `${k.replace('Ready', '')} never`;
    const n = j.results.filter((r) => r.resultsAt <= t).length;
    if (run2 === undefined || t < run2) g[`${k.replace('Ready', '')}By2`]++;
    return `${k.replace('Ready', '')} ${t < ride ? `on the title (title +${s(t - title)})` : t < r1 ? `in run 1 (Ride +${s(t - ride)})` : `results 1 +${s(t - r1)} (${n} results up)`}${run2 !== undefined ? (t < run2 ? ', before run 2' : ', after run 2 began') : ''}`;
  });
  console.log('  fields:', fields.join(' | '));
  g.run2.push(runs[1]?.[2] ?? '-');
  if (j.sizes) console.log(`  sizes (JSON chars): Daily ${j.sizes.daily}, Cup ${j.sizes.cup}, Trial ${j.sizes.trial}, the save ${j.sizes.save}`);
  if (j.keep) console.log('  a kept field on the page\'s thread (ms at the page\'s throttle: written as JSON, stored, read, parsed):', Object.entries(j.keep).map(([k, v]) => `${k} ${v.stringify}, ${v.store}, ${v.read}, ${v.parse}`).join(' | '));
}
const med = (v) => (v.length ? [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] : NaN);
console.log('\n| throttle, stay | pages | the title\'s Daily | the Daily\'s job (s, done) | the Cup\'s | the Trial\'s | ended unanswered (D, C, T) | in by run 2 (D, C, T) | run 2 rode |');
console.log('|---|---|---|---|---|---|---|---|---|');
for (const [k, g] of Object.entries(groups)) {
  const list = (v) => (v.length ? `${v.map((x) => s(x)).join(', ')} (median ${s(med(v))})` : 'none done');
  console.log(`| ${k} | ${g.pages} | ${g.titleDaily.join('; ')} | ${list(g.daily)} | ${list(g.cup)} | ${list(g.trial)} | ${g.ended.daily}, ${g.ended.cup}, ${g.ended.trial} | ${g.dailyBy2}, ${g.cupBy2}, ${g.trialBy2} of ${g.pages} | ${g.run2.join(', ')} |`);
}
