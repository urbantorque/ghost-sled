// Round 12, the g1 lane (batch 16, 13 December): each jobsready.js page's jobs against the title, Ride, the first results
// and run 2, after scripts/r12/g1-jobs.sh: every Daily, Cup (both "pool") and Trial job's post, and its reply or its
// worker's end; whether the title's Daily finished before Ride; when each field was ready, from the first results, and
// whether before run 2 began; how soon run 2 was under way after Run Again. notes/r12-g1.md, "G3: the jobs on the merged
// build". node scripts/r12/g1-jobsread.cjs <out>/jobs
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
const read = (f) => { const t = fs.readFileSync(f, 'utf8'); const i = t.indexOf('{"'); const k = t.indexOf('"{'); return k >= 0 && (i < 0 || k < i) ? JSON.parse(JSON.parse(t.slice(k, t.lastIndexOf('"') + 1))) : JSON.parse(t.slice(i, t.lastIndexOf('}') + 1)); };
const s = (ms) => (ms === null || ms === undefined ? '-' : (ms / 1000).toFixed(2));
for (const f of fs.readdirSync(dir).filter((x) => /^jobs-.*\.json$/.test(x)).sort()) {
  let j; try { j = read(path.join(dir, f)); } catch (e) { console.log(f, 'unreadable', String(e).slice(0, 100)); continue; }
  const title = (j.ph.find((p) => p[0] === 'title') || [])[1];
  const runs = j.ph.filter((p) => p[0] === 'run');
  const ride = runs[0]?.[1];
  const r1 = j.results[0]?.resultsAt;
  const left1 = j.results[0]?.left;
  const run2 = runs[1]?.[1];
  const r1ph = (j.ph.find((p) => p[0] === 'results') || [])[1];
  // every job: its post, its reply or its worker's end
  const jobs = [];
  for (const w of j.workers) {
    if (!/ghost\.worker/.test(w.url)) continue;
    const ev = w.kinds.map((k) => { const m = /^(<?)(\w+)@(\d+)$/.exec(k); return m ? { reply: m[1] === '<', type: m[2], at: +m[3] } : null; }).filter(Boolean).filter((e) => e.type === 'pool' || e.type === 'trial');
    const open = [];
    for (const e of ev) {
      if (!e.reply) { const job = { type: e.type, post: e.at, done: null, ended: null, made: w.made }; jobs.push(job); open.push(job); }
      else { const job = open.find((x) => x.type === e.type && x.done === null); if (job) { job.done = e.at; open.splice(open.indexOf(job), 1); } }
    }
    for (const job of open) job.ended = w.ended;
  }
  jobs.sort((a, b) => a.post - b.post);
  console.log(`\n${f} side ${j.cfg.side} dwell ${j.cfg.dwell} | mountains ${runs.map((p) => p[2]).join(',')} | errors ${j.errors.length}`);
  console.log(`  title up ${s(title)} s, Ride's run ${s(ride)} s (${s(ride - title)} after the title); first results ${s(r1)} s; Run Again ${s(left1 - r1)} after them, run 2 under way ${s(run2 - left1)} after the press (${s(run2 - r1)} after the results)`);
  for (const job of jobs) {
    const rs = j.ph.filter((p) => p[0] === 'results' && p[1] <= job.post);
    const rel = job.post < ride ? `title +${s(job.post - title)}` : `results +${s(job.post - (rs.slice(-1)[0]?.[1] ?? 0))} (results ${rs.length})`;
    const out = job.done !== null ? `done in ${s(job.done - job.post)}${job.post < ride ? ` (${s(ride - job.done)} before Ride)` : ''}` : job.ended !== null ? `ENDED after ${s(job.ended - job.post)}` : 'open at the end';
    console.log(`  ${job.type.padEnd(5)} posted ${rel.padEnd(26)} ${out}${job.post >= r1ph ? `  [from the first results: post +${s(job.post - r1)}${job.done !== null ? `, reply +${s(job.done - r1)}` : ''}]` : ''}`);
  }
  const rd = (k) => (j.ready[k] === undefined ? null : j.ready[k]);
  const fields = ['dailyReady', 'cupReady', 'trialReady'].map((k) => {
    const t = rd(k);
    if (t === null) return `${k.replace('Ready', '')} never`;
    return `${k.replace('Ready', '')} ${t < ride ? 'on the title' : `+${s(t - r1)}`}${run2 !== undefined ? (t < run2 ? ' (before run 2)' : ' (AFTER run 2 began)') : ''}`;
  });
  console.log('  ready:', fields.join(' | '));
  console.log('  workers', j.workers.filter((w) => /ghost\.worker/.test(w.url)).map((w) => `${s(w.made)}-${w.ended === null ? 'kept' : s(w.ended)}`).join(' '), '| heaps', (j.heaps || []).map((h) => `${h.usedMB ?? '?'}`).join(','));
}
