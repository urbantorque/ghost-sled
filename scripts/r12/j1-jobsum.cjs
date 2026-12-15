// Round 12, the j1 lane: the bots' jobs across Run Again, read (notes/r12-j1.md, "Measured"). After jobsready.js pages
// (scripts/playtest/g1/jobsready.js through scripts/r12/m2-pages.sh, the Trial open, the worker slowed with the throttle),
// named <side>-t<throttle>-d<dwell>-<n>.json, side a the base and b this lane's build. For each page: each job's every
// ask (by its reqId: a job ended and begun again is a new ask), where it was posted and where it finished or was ended,
// its progress at each run's start (the frame before, as the page saw it) and whether that start kept it; when each
// field came; the button each results showed as it came up and as Run Again was pressed; the mountain each run rode; and
// the frames of each run's first seconds, with a job finishing beside them or not. Then each side, throttle and stay:
// where the Daily first reached the results' button, how many pages ran each run on the Daily, and the frames.
//   node scripts/r12/j1-jobsum.cjs <dir> [first-seconds, default 5]
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
const FIRST = Number(process.argv[3] || 5) * 1000;
const read = (f) => {
  const t = fs.readFileSync(f, 'utf8');
  const i = t.indexOf('{"');
  const k = t.indexOf('"{');
  return k >= 0 && (i < 0 || k < i) ? JSON.parse(JSON.parse(t.slice(k, t.lastIndexOf('"') + 1))) : JSON.parse(t.slice(i, t.lastIndexOf('}') + 1));
};
const s = (ms) => (ms === null || ms === undefined || !Number.isFinite(ms) ? '-' : (ms / 1000).toFixed(2));
const pc = (x) => (Number.isFinite(x) ? `${Math.round(100 * x)}%` : '-');
// (ghosts.ts jobShare at a page time: the words heard by then, the rate over the later half of the steps told, from the
// worker's own times where the build tells them; its time run with stalls left out, and a job silent too long stalled.
// `early`: the rate from the first word and the page's time since the post, as 3a0b6c63 read it.)
const shareAt = (a, t, early = false) => {
  const heard = a.prog.filter((x) => x[2] <= t);
  if (!heard.length) return 0;
  const l = heard[heard.length - 1];
  if (l[0] >= l[1]) return 1;
  if (heard.length < 2) return 0;
  let k = 0;
  while (!early && k < heard.length - 2 && heard[k][0] * 2 < l[0]) k++;
  const f0 = heard[k];
  if (l[0] <= f0[0] || l[3] <= f0[3]) return 0;
  const step = (l[3] - f0[3]) / (l[0] - f0[0]);
  const left = (l[1] - l[0]) * step;
  if (early) return (t - a.post) / (t - a.post + left);
  const quiet = Math.max(0, t - l[2]);
  if (quiet > Math.max(20 * step, 2000)) return 0;
  let ran = Math.min(heard[0][2] - a.post, 32 * step) + Math.min(quiet, 8 * step);
  for (let i = 1; i < heard.length; i++) ran += Math.min(heard[i][3] - heard[i - 1][3], 4 * step * (heard[i][0] - heard[i - 1][0]));
  ran = Math.min(ran, t - a.post);
  return ran / (ran + left);
};
const med = (v) => (v.length ? [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] : NaN);
const groups = {};
const files = fs.readdirSync(dir).filter((x) => /^[ab]-t\d+-d\d+-\d+\.json$/.test(x)).sort();
for (const f of files) {
  let j;
  try {
    j = read(path.join(dir, f));
  } catch (e) {
    console.log(f, 'unreadable', String(e).slice(0, 100));
    continue;
  }
  const side = f[0];
  const th = j.cfg.throttle || 1;
  const key = `${side === 'a' ? 'before' : 'after'}, ${th}x, ${j.cfg.dwell} s`;
  const g = (groups[key] ??= { halfAt: [], pages: 0, dailyButton: [], dailyRun: [], ridesDaily: [0, 0, 0, 0, 0, 0], crossed: [], kept: 0, ended: 0, fieldsBy2: [0, 0, 0], beside: { on: [], off: [] } });
  g.pages++;
  const title = (j.ph.find((p) => p[0] === 'title') || [])[1];
  const runs = j.ph.filter((p) => p[0] === 'run');
  const res = j.ph.filter((p) => p[0] === 'results');
  // (Where a time falls: the title, a run (its countdown and ride, and its end beat) or a results, by the phases.)
  const where = (t) => {
    if (t === null || t === undefined) return '-';
    const r = runs.filter((p) => p[1] <= t).length;
    const q = res.filter((p) => p[1] <= t).length;
    if (r === 0) return `title +${s(t - title)}`;
    if (q >= r) return `results ${q} +${s(t - res[q - 1][1])}`;
    return `run ${r} +${s(t - runs[r - 1][1])}`;
  };
  // Every ask of every job, by its reqId.
  const asks = new Map();
  for (const w of j.workers) {
    if (!/ghost\.worker/.test(w.url) || !w.req) continue;
    for (const [dirn, type, reqId, at] of w.req) {
      const a = asks.get(reqId) ?? { reqId, type, post: null, done: null, ended: null, prog: [] };
      if (dirn === '>') a.post = at;
      else a.done = at;
      asks.set(reqId, a);
    }
    for (const a of asks.values()) if (a.post !== null && a.done === null && w.req.some((r) => r[2] === a.reqId) && w.ended !== null) a.ended = w.ended;
    for (const [reqId, done, of, at, told] of w.prog || []) asks.get(reqId)?.prog.push([done, of, at, told ?? at]);
  }
  const list = [...asks.values()].filter((a) => a.post !== null).sort((a, b) => a.post - b.post);
  const firstPoolDone = Math.min(...list.filter((a) => a.type === 'pool' && a.done !== null).map((a) => a.done));
  for (const a of list) a.name = a.type === 'trial' ? 'Trial' : !Number.isFinite(firstPoolDone) || a.post <= firstPoolDone ? 'Daily' : 'Cup';
  console.log(`\n${f}: ${key}, the worker slowed ${j.cfg.workerSlow}x | mountains ${runs.map((p) => p[2]).join(',')} | buttons (up/pressed) ${j.results.map((r) => `${r.button0 ?? '-'}/${r.button ?? '-'}`).join(' ')} | errors ${j.errors.length}`);
  console.log(`  title up ${s(title)} s; Ride ${s(runs[0]?.[1] - title)} s after it`);
  for (const a of list) {
    const out = a.done !== null ? `done ${where(a.done)} (${s(a.done - a.post)} s)` : a.ended !== null ? `ENDED ${where(a.ended)} (after ${s(a.ended - a.post)} s)` : 'open at the end';
    // (Each run start it lived through: its progress there, and whether it was kept.)
    const starts = runs
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p[1] > a.post && (a.done ?? a.ended ?? Infinity) > p[1] - 50)
      .map(({ p, i }) => {
        const before = p[3] && p[3][0] === a.reqId ? p[3] : null;
        const told = a.prog.filter((x) => x[2] <= p[1]).slice(-1)[0];
        const share = before && before[2] ? before[1] / before[2] : told ? told[0] / told[1] : 0;
        // (Ended at this start if its worker was ended before the next run's start. On a throttled page the hold comes at
        // the run's first frame of its own, up to 3 s after the phase changed, so the share judged is the last told
        // before the end, not the share as the phase changed.)
        const kept = !(a.ended !== null && a.ended < (runs[i + 1]?.[1] ?? Infinity) - 50);
        const judged = !kept ? a.prog.filter((x) => x[2] <= a.ended).slice(-1)[0] : null;
        // (Its share of its time as ghosts.ts jobShare reads it at the start: the time since it was posted, against that
        // and its steps left at the rate told since its first word, on the worker's clock where the build tells it.)
        const byTime = shareAt(a, p[1]);
        const endTime = !kept ? shareAt(a, a.ended) : null;
        if (side === 'b') {
          if (kept) g.kept++;
          else g.ended++;
        }
        if (side === 'b' && kept && a.done !== null) g.crossed.push({ share, into: a.done - p[1], run: i + 1, name: a.name, th });
        return `run ${i + 1}'s start ${s(p[1] - a.post)} s in${side === 'b' ? ` at ${pc(share)} of its steps, ${pc(byTime)} of its time` : ''}: ${kept ? 'kept' : `ended${side === 'b' ? ` (when ended, ${s(a.ended - p[1])} s on: ${judged ? pc(judged[0] / judged[1]) : '0%'} of its steps, ${pc(endTime)} of its time)` : ''}`}`;
      });
    // (In the browser: the share of its time gone when it told half its steps, for an ask that ran whole.)
    const half = a.prog.find(([d, n]) => d * 2 >= n);
    if (half && a.done !== null) g.halfAt.push({ name: a.name, at: (half[2] - a.post) / (a.done - a.post), read: shareAt(a, a.post + 0.5 * (a.done - a.post)), early: shareAt(a, a.post + 0.5 * (a.done - a.post), true) });
    console.log(`  ${a.name.padEnd(5)} #${a.reqId} posted ${where(a.post).padEnd(18)} ${out}${starts.length ? ` | ${starts.join('; ')}` : ''}`);
  }
  const run2 = runs[1]?.[1];
  const fields = ['dailyReady', 'cupReady', 'trialReady'].map((k, i) => {
    const t = j.ready[k];
    if (t === undefined) return `${k.replace('Ready', '')} never`;
    if (run2 === undefined || t < run2) g.fieldsBy2[i]++;
    return `${k.replace('Ready', '')} ${where(t)}`;
  });
  console.log('  fields:', fields.join(' | '));
  const firstButton = j.results.findIndex((r) => r.button0 === 'daily');
  const firstDaily = runs.findIndex((p) => p[2] === 'daily');
  g.dailyButton.push(firstButton >= 0 ? firstButton + 1 : null);
  g.dailyRun.push(firstDaily >= 0 ? firstDaily + 1 : null);
  runs.forEach((p, i) => p[2] === 'daily' && i < 6 && g.ridesDaily[i]++);
  console.log(`  the Daily first on the results' button at results ${firstButton >= 0 ? firstButton + 1 : 'never'}; first ridden on run ${firstDaily >= 0 ? firstDaily + 1 : 'never'}`);
  // The frames of each run's first seconds, and whether a job finished beside them: posted before the run began and
  // answered in it, let finish. (A job ended at the run's start ran into its first frame too, on either build: that is
  // no job beside it.)
  if (j.fr && j.fr.length) {
    const rows = [];
    runs.forEach((p, i) => {
      const t0 = p[1];
      const dts = j.fr.filter(([t]) => t / 10 > t0 && t / 10 <= t0 + FIRST).map(([, d]) => d / 10);
      if (dts.length < 5) return;
      const job = list.find((a) => a.post < t0 && a.done !== null && a.done > t0 + 50);
      const busy = job ? Math.min(FIRST, job.done - t0) : 0;
      const fps = (1000 * dts.length) / dts.reduce((x, y) => x + y, 0);
      const p95 = [...dts].sort((x, y) => x - y)[Math.floor(0.95 * dts.length)];
      const over = dts.filter((x) => x > 50).length;
      const at = j.fr.filter(([t]) => t / 10 > t0 && t / 10 <= t0 + FIRST).map(([t, d]) => [t / 10 - t0, d / 10]);
      if (side === 'b') (busy > 0 ? g.beside.on : g.beside.off).push({ fps, p95, over, n: dts.length, busy, at });
      rows.push(`run ${i + 1} ${fps.toFixed(1)} fps, p95 ${p95.toFixed(1)} ms, ${over} over 50 ms${busy > 0 ? ` (${job.name} beside it ${s(busy)} s)` : ''}`);
    });
    console.log(`  each run's first ${FIRST / 1000} s: ${rows.join(' | ')}`);
  }
}
console.log('\n| build, throttle, stay | pages | the Daily first on the button (results) | first ridden (run) | runs 1 to 6 on the Daily (pages) | fields in by run 2 (D, C, T) |');
console.log('|---|---|---|---|---|---|');
for (const [k, g] of Object.entries(groups)) {
  console.log(`| ${k} | ${g.pages} | ${g.dailyButton.map((x) => x ?? 'never').join(', ')} | ${g.dailyRun.map((x) => x ?? 'never').join(', ')} | ${g.ridesDaily.join(' ')} | ${g.fieldsBy2.join(', ')} of ${g.pages} |`);
}
console.log('\nThis build: the jobs at each run start, and those kept, where they finished');
for (const [k, g] of Object.entries(groups)) {
  if (!k.startsWith('after')) continue;
  const into = g.crossed.map((c) => c.into);
  console.log(`  ${k}: ${g.kept} kept, ${g.ended} ended; the kept that finished: ${g.crossed.map((c) => `${c.name} run ${c.run} at ${pc(c.share)}, done ${s(c.into)} s in`).join('; ') || 'none'}${into.length ? ` (median ${s(med(into))} s, the longest ${s(Math.max(...into))} s)` : ''}`);
  console.log(`    half its steps told at this share of its time (a whole ask, in the page): ${g.halfAt.map((h) => `${h.name} ${pc(h.at)}`).join(', ') || '-'}`);
  console.log(`    its time share as jobShare reads it when half its time had gone (a whole ask): ${g.halfAt.map((h) => `${h.name} ${pc(h.read)}`).join(', ') || '-'} (from its first word: ${g.halfAt.map((h) => pc(h.early)).join(', ') || '-'})`);
  const sum = (v) => (v.length ? `${v.length} runs: ${med(v.map((x) => x.fps)).toFixed(1)} fps median, p95 ${med(v.map((x) => x.p95)).toFixed(1)} ms median, ${v.reduce((x, y) => x + y.over, 0)} frames over 50 ms in ${v.reduce((x, y) => x + y.n, 0)}` : 'none');
  console.log(`    a run's first ${FIRST / 1000} s with a job finishing beside it: ${sum(g.beside.on)}; without: ${sum(g.beside.off)}`);
  // (The frames while the job ran on, from the run's start to its answer, against the same stretch of the runs with none.)
  if (g.beside.on.length) {
    const span = (v, upto) => {
      const d = v.flatMap((r) => r.at.filter(([t]) => t <= (upto ?? r.busy)).map(([, x]) => x));
      if (!d.length) return '-';
      const sd = [...d].sort((x, y) => x - y);
      return `${((1000 * d.length) / d.reduce((x, y) => x + y, 0)).toFixed(1)} fps, p95 ${sd[Math.floor(0.95 * sd.length)].toFixed(1)} ms, ${d.filter((x) => x > 50).length} over 50 ms in ${d.length}`;
    };
    const b = med(g.beside.on.map((r) => r.busy));
    console.log(`    while it ran on (${g.beside.on.map((r) => s(r.busy)).join(', ')} s): ${span(g.beside.on)}; the first ${s(b)} s of the runs with none: ${g.beside.off.length ? span(g.beside.off, b) : '-'}`);
  }
}
