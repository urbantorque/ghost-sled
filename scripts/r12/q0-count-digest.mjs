// Round 12, the q0 lane: the count's score from q0-count.js's report (brief item 3, section 2's first bar).
//   node scripts/r12/q0-count-digest.mjs <report.json> [<report.json> ...] [--md out.md] [--json out.json]
// Per run (phase `run` only): the most things with words at once beyond the HUD's four, the frames over two (and the
// seconds), every 1.5 s window with more than one new thing (each new thing that comes inside 1.5 s of another, the
// clusters they make, and the most in any 1.5 s), every 2 s window where the place changed more than once (likewise),
// with a variant that counts a gate's row of arch tags as one thing. The worst moments name what was up and the
// nearest frame kept.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';

const args = process.argv.slice(2);
const files = [];
let mdOut = null;
let jsonOut = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--md') mdOut = args[++i];
  else if (args[i] === '--json') jsonOut = args[++i];
  else files.push(args[i]);
}

/** A report as playwright-cli wrote it (the run-code's JSON string, printed as a JSON string). */
export function readReport(f) {
  let r = JSON.parse(readFileSync(f, 'utf8'));
  if (typeof r === 'string') r = JSON.parse(r);
  return r;
}

const norm = (s) => s.replace(/[0-9][0-9,.]*/g, '#').replace(/\s+/g, ' ').trim();
/** What makes a thing new (the probe's rule, kept here so a log can be read again): its words, digits aside; the
 *  race pill and the edge chip are one rider's, so a new rider is new and its gap or side is not. */
export const normK = (k, s) => (k === 'pill' || k === 'edge' ? norm(s).replace(/\s*(# [ms]\s*)?(ahead|behind you|behind|side by side)$/i, '').replace(/\s*# [ms]$/, '') : norm(s));

/** The log's appearances read again under normK: each `n` or `back` marked fresh or not (a thing whose words have
 *  not changed in normK's terms, or that stood with them inside the last second, is not new). */
export function refresh(ev) {
  const cur = new Map();
  const seen = new Map();
  const out = [];
  for (const e of ev) {
    if (e.e === 'n' || e.e === 'back') {
      const p = cur.get(e.id);
      const nx = normK(e.k, e.x);
      cur.set(e.id, e);
      if (p && normK(p.k, p.x) === nx) continue;
      const g = e.k + '|' + nx;
      const last = seen.get(g);
      const fresh = !(last !== undefined && e.t - last < 1.0);
      for (const [, u] of cur) seen.set(u.k + '|' + normK(u.k, u.x), e.t);
      out.push(Object.assign({}, e, { e: fresh ? 'n' : 'back' }));
    } else if (e.e === 'g') {
      const p = cur.get(e.id);
      if (p) seen.set(p.k + '|' + normK(p.k, p.x), e.t);
      cur.delete(e.id);
      out.push(e);
    } else out.push(e);
  }
  return out;
}

/** The most events inside any window of `w` s (sorted times; a window holds less than w s), and where it starts. */
export function densest(times, w) {
  let best = 0;
  let at = null;
  let j = 0;
  for (let i = 0; i < times.length; i++) {
    while (times[i] - times[j] >= w - 1e-9) j++;
    if (i - j + 1 > best) {
      best = i - j + 1;
      at = times[j];
    }
  }
  return { most: best, at };
}

/** Each event inside `w` s of the one before it (a window holding more than one), and the clusters they make. */
export function crowding(times, w) {
  const late = [];
  const clusters = [];
  let cur = null;
  for (let i = 0; i < times.length; i++) {
    if (i > 0 && times[i] - times[i - 1] < w - 1e-9) {
      late.push(times[i]);
      if (!cur) {
        cur = { from: times[i - 1], to: times[i], n: 2 };
        clusters.push(cur);
      } else {
        cur.to = times[i];
        cur.n++;
      }
    } else cur = null;
  }
  return { late, clusters };
}

/** A gate's row of arch tags (news inside 0.25 s of each other) as one. */
function rowsAsOne(news) {
  const out = [];
  let lastArch = -9;
  for (const n of news) {
    if (n.k === 'arch') {
      if (n.t - lastArch <= 0.25) {
        lastArch = n.t;
        continue;
      }
      lastArch = n.t;
    }
    out.push(n);
  }
  return out;
}

export function splitRuns(events) {
  const runs = {};
  let cur = 0;
  for (const e of events) {
    if (e.e === 'start') cur = e.run;
    if (!cur) continue;
    (runs[cur] ||= []).push(e);
  }
  return runs;
}

/** The log's runs, each read again by refresh() on its own (round 12, q1). Split first: each run's clock starts again
 *  at 0, so refresh() over the whole log carried the last run's things into the next as "stood inside the last second"
 *  and marked run 2's and run 3's first news as coming back, undercounting them. */
export function runsOf(events) {
  const runs = splitRuns(events);
  for (const k of Object.keys(runs)) runs[k] = refresh(runs[k]);
  return runs;
}

/** The set of things up at time t (from the n/back/g events). */
export function upAt(ev, t) {
  const up = new Map();
  for (const e of ev) {
    if (e.t > t) break;
    if (e.e === 'n' || e.e === 'back') up.set(e.id, e);
    else if (e.e === 'g') up.delete(e.id);
  }
  return Array.from(up.values()).map((e) => `${e.k}: ${e.x}`);
}

function nearestShot(ev, t) {
  let best = null;
  for (const e of ev) if (e.e === 'shot' && (!best || Math.abs(e.t - t) < Math.abs(best.t - t))) best = e;
  return best ? `${best.f}.jpg (${best.t.toFixed(1)} s)` : '(none)';
}

/** Seconds over two (from the count's changes, in phase run). */
function secondsOver(ev, k, end, key = 'c') {
  let s = 0;
  let lastT = 0;
  let lastC = 0;
  for (const e of ev) {
    if (e.e !== 'c') continue;
    if (lastC > k) s += e.t - lastT;
    lastT = e.t;
    lastC = e[key];
  }
  if (lastC > k) s += end - lastT;
  return s;
}

/**
 * Round 12 (q2, q1's item 15): the count read as the bars are read (DECISIONS 454, 465): the score under the time as one
 * of the HUD's four (the Voice's `size` 0 while it rides what pays it), and with `row` a gate's row of arch tags as one
 * thing (q1's rows-one.mjs). Rebuilt from the log's appearances (`n` and `back` put a thing up, `g` takes it down),
 * a frame's events at once (one time each), phase `run` only. The most at once and when, and the seconds over two.
 */
export function readWay(ev, o = {}) {
  const up = new Map();
  const count = () => {
    let n = 0;
    let arch = false;
    for (const k of up.values()) {
      if (k === 'score') continue;
      if (k === 'arch' && o.row) arch = true;
      else n++;
    }
    return n + (arch ? 1 : 0);
  };
  let most = 0;
  let at = null;
  let over2 = 0;
  let lastT = null;
  let lastC = 0;
  const ap = ev.filter((x) => x.e === 'n' || x.e === 'back' || x.e === 'g');
  for (let i = 0; i < ap.length; i++) {
    const e = ap[i];
    if (e.e === 'g') up.delete(e.id);
    else up.set(e.id, e.k);
    // (The frame's last appearance: the count stands.)
    const next = ap[i + 1];
    if (next && next.t === e.t) continue;
    if (lastT !== null && lastC > 2) over2 += e.t - lastT;
    const run = e.ph === undefined || e.ph === 'run';
    lastC = run ? count() : 0;
    lastT = e.t;
    if (lastC > most) [most, at] = [lastC, e.t];
  }
  return { most, at, over2 };
}

export function scoreRun(ev, stats) {
  const runEnd = ev.reduce((m, e) => (e.e !== 'sim' && e.ph !== 'finished' && e.t > m ? e.t : m), 0);
  const news = ev.filter((e) => e.e === 'n' && e.ph === 'run');
  const times = news.map((e) => e.t);
  const crowd = crowding(times, 1.5);
  const dense = densest(times, 1.5);
  const rows = rowsAsOne(news);
  const rowTimes = rows.map((e) => e.t);
  const crowdRows = crowding(rowTimes, 1.5);
  const denseRows = densest(rowTimes, 1.5);
  const places = ev.filter((e) => e.e === 'p' && e.p && e.was);
  const pt = places.map((e) => e.t);
  const pc = crowding(pt, 2);
  const pd = densest(pt, 2);
  const st = stats || {};
  // (Round 12, q2: the HUD's way, the score under the time one of the four.)
  const hw = readWay(ev);
  const hr = readWay(ev, { row: true });
  const newsH = news.filter((e) => e.k !== 'score');
  const crowdH = crowding(newsH.map((e) => e.t), 1.5);
  const denseH = densest(newsH.map((e) => e.t), 1.5);
  const out = {
    frames: st.frames,
    mostH: hw.most,
    mostHAt: hw.at,
    over2SH: hw.over2,
    mostR: hr.most,
    over2SR: hr.over2,
    newsH: newsH.length,
    newsLateH: crowdH.late.length,
    newsMost15H: denseH.most,
    most: st.max,
    mostAt: st.maxAt,
    mostUp: st.maxAt != null ? upAt(ev, st.maxAt + 0.0005) : [],
    mostShot: st.maxAt != null ? nearestShot(ev, st.maxAt) : null,
    over2: st.over2,
    over2Share: st.frames ? st.over2 / st.frames : 0,
    over2S: secondsOver(ev, 2, runEnd),
    over3: st.over3,
    hist: st.hist,
    hitches: st.hitches,
    maxGap: st.maxGap,
    news: news.length,
    newsLate: crowd.late.length,
    newsClusters: crowd.clusters.length,
    newsMost15: dense.most,
    newsMost15At: dense.at,
    newsMostWhat: dense.at != null ? news.filter((e) => e.t >= dense.at && e.t <= dense.at + 1.5).map((e) => `${e.t.toFixed(2)} ${e.k}: ${e.x}`) : [],
    newsMostShot: dense.at != null ? nearestShot(ev, dense.at + 0.75) : null,
    rowNews: rows.length,
    rowLate: crowdRows.late.length,
    rowClusters: crowdRows.clusters.length,
    rowMost15: denseRows.most,
    placeChanges: places.length,
    placeLate: pc.late.length,
    placeClusters: pc.clusters.length,
    placeMost2: pd.most,
    placeMost2At: pd.at,
    placeMostWhat: pd.at != null ? places.filter((e) => e.t >= pd.at && e.t <= pd.at + 2).map((e) => `${e.t.toFixed(2)} ${e.was}→${e.p}`) : [],
    placeMostShot: pd.at != null ? nearestShot(ev, pd.at + 1) : null,
    places: places.map((e) => `${e.t.toFixed(1)} ${e.was}→${e.p}`),
    end: runEnd,
  };
  return out;
}

const cli = !!process.argv[1] && process.argv[1].endsWith('q0-count-digest.mjs');
const all = {};
const md = [];
for (const f of cli ? files : []) {
  const rep = readReport(f);
  const runs = runsOf(rep.events || []);
  const tag =`${rep.tag} (${basename(dirname(f))})`;
  all[tag] = { viewport: rep.viewport, errors: rep.errors, warns: rep.warns, runs: {} };
  md.push(`### ${tag}, ${rep.viewport ? rep.viewport.width + 'x' + rep.viewport.height : ''}`);
  md.push('');
  md.push(`Console: ${(rep.errors || []).length} errors, ${(rep.warns || []).length} warnings. Load to Ride ${rep.loadToRideMs} ms.`);
  for (const e of (rep.errors || []).slice(0, 5)) md.push(`- error: ${e[1]}`);
  md.push('');
  md.push('| Run | Mountain, event | Frames | Most at once | Frames over two | s over two | New things | New inside 1.5 s of another | Most new in 1.5 s | (rows as one) | Place changes | Inside 2 s of another | Most in 2 s |');
  md.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const R of rep.runs || []) {
    const ev = runs[R.n] || [];
    const s = scoreRun(ev, (rep.stats || {})[R.n]);
    all[tag].runs[R.n] = Object.assign({ info: R.info, frames: R.frames, note: R.note }, s);
    const info = R.info || {};
    md.push(`| ${R.n} | ${info.mountain ?? '?'}, ${info.event ?? '-'} | ${s.frames} | ${s.most} at ${s.mostAt?.toFixed(1)} s | ${s.over2} (${(100 * s.over2Share).toFixed(0)}%) | ${s.over2S.toFixed(1)} of ${s.end.toFixed(0)} | ${s.news} | ${s.newsLate} in ${s.newsClusters} clusters | ${s.newsMost15} at ${s.newsMost15At?.toFixed(1)} s | ${s.rowLate}, most ${s.rowMost15} | ${s.placeChanges} | ${s.placeLate} in ${s.placeClusters} clusters | ${s.placeMost2} at ${s.placeMost2At?.toFixed(1)} s |`);
  }
  md.push('');
  // (Round 12, q2: the same runs with the score under the time as one of the HUD's four, q1's item 15.)
  md.push('With the score under the time as one of the HUD\'s four:');
  md.push('');
  md.push('| Run | Most at once | s over two | Most, row as one | s over two, row as one | New things | New inside 1.5 s of another | Most new in 1.5 s |');
  md.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const R of rep.runs || []) {
    const s = all[tag].runs[R.n];
    if (s) md.push(`| ${R.n} | ${s.mostH} at ${s.mostHAt?.toFixed(1)} s | ${s.over2SH.toFixed(1)} of ${s.end.toFixed(0)} | ${s.mostR} | ${s.over2SR.toFixed(1)} | ${s.newsH} | ${s.newsLateH} | ${s.newsMost15H} |`);
  }
  md.push('');
  for (const R of rep.runs || []) {
    const s = all[tag].runs[R.n];
    if (!s) continue;
    md.push(`- Run ${R.n}: most at once ${s.most} at ${s.mostAt?.toFixed(2)} s (${s.mostShot}): ${s.mostUp.join(' / ')}`);
    md.push(`  - Most new in 1.5 s: ${s.newsMost15} from ${s.newsMost15At?.toFixed(2)} s (${s.newsMostShot}): ${s.newsMostWhat.join(' / ')}`);
    md.push(`  - Most place changes in 2 s: ${s.placeMost2} from ${s.placeMost2At?.toFixed(2)} s (${s.placeMostShot}): ${s.placeMostWhat.join(', ')}`);
    md.push(`  - Places: ${s.places.join(', ')}`);
    md.push(`  - Frames by count: ${(s.hist || []).map((v, i) => `${i}: ${v || 0}`).join(', ')}; hitches over 50 ms: ${s.hitches}, longest ${s.maxGap} ms`);
  }
  md.push('');
}
if (cli) {
  const text = md.join('\n');
  if (mdOut) writeFileSync(mdOut, text);
  else console.log(text);
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(all, null, 1));
}
