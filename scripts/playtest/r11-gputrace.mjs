// Round 11, the perf0 lane: a large devtools trace read a line at a time (Playwright writes one event a line), for the
// GPU process: each second from the page's first frame, how busy each of its threads was (wall and thread time of the
// top-level tasks), and which named events took the GPU main thread's time in a stretch against another.
//   node scripts/playtest/r11-gputrace.mjs <trace.json> <first-frame page ms (meta.ff)> [secs=40] [a0,a1,b0,b1 seconds]
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
const [file, ffS, secsS, cmp] = process.argv.slice(2);
const SECS = Number(secsS || 40);
const [a0, a1, b0, b1] = (cmp || '0,4,20,24').split(',').map(Number);
const names = new Map();
const pnames = new Map();
const tops = [];
const byName = [new Map(), new Map()];
let mark = null;
const pending = [];
const rl = createInterface({ input: createReadStream(file), crlfDelay: Infinity });
for await (let line of rl) {
  line = line.trim();
  if (!line.startsWith('{')) continue;
  if (line.endsWith(',')) line = line.slice(0, -1);
  let e;
  try { e = JSON.parse(line); } catch { continue; }
  if (e.ph === 'M') {
    if (e.name === 'thread_name') names.set(`${e.pid}:${e.tid}`, e.args.name);
    if (e.name === 'process_name') pnames.set(e.pid, e.args.name);
    continue;
  }
  if (e.name === 'gs-first-frame' && mark === null) mark = e.ts;
  if (e.ph !== 'X' || e.dur == null) continue;
  pending.push([e.pid, e.tid, e.name, e.ts, e.dur, e.tdur ?? null, e.cat]);
}
const ff = Number(ffS);
// (The page's first frame on the trace clock; every second below is page time, as the probe's own marks are.)
const off = mark - ff * 1000;
const isTop = (n) => n === 'ThreadControllerImpl::RunTask' || n === 'RunTask' || n === 'ThreadPool_RunTask';
const busy = new Map();
const gpuPid = new Set([...pnames].filter(([, n]) => /gpu/i.test(n)).map(([p]) => p));
for (const [pid, tid, name, ts, dur, tdur] of pending) {
  if (!gpuPid.has(pid)) continue;
  const sec = Math.floor((ts - off) / 1e6);
  const th = names.get(`${pid}:${tid}`) || String(tid);
  if (isTop(name)) {
    const m = busy.get(th) || new Map();
    const c = m.get(sec) || [0, 0];
    c[0] += dur / 1000;
    c[1] += (tdur ?? 0) / 1000;
    m.set(sec, c);
    busy.set(th, m);
  } else if (/CrGpuMain|VizCompositor/.test(th)) {
    const s = (ts - off) / 1e6;
    const k = s >= a0 && s < a1 ? 0 : s >= b0 && s < b1 ? 1 : -1;
    if (k >= 0) byName[k].set(`${th} ${name}`, (byName[k].get(`${th} ${name}`) || 0) + dur / 1000);
  }
}
const ths = [...busy.keys()].filter((t) => [...busy.get(t).values()].some((v) => v[0] > 30)).sort();
console.log(`GPU process threads busy (ms a second, wall/thread), page seconds; first frame at page ${ff} ms`);
console.log('s | ' + ths.join(' | '));
for (let s = Math.floor(ff / 1000); s < Math.floor(ff / 1000) + SECS; s++) console.log(`${s} | ` + ths.map((t) => { const v = busy.get(t).get(s); return v ? `${Math.round(v[0])}/${Math.round(v[1])}` : '-'; }).join(' | '));
const top = (m) => [...m].sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, v]) => `  ${(v / Math.max(1, (k ? 1 : 1))).toFixed(0).padStart(6)} ms  ${k}`).join('\n');
console.log(`\nNamed events on the GPU main and compositor threads, page s ${a0} to ${a1}:\n${top(byName[0])}`);
console.log(`\nThe same, page s ${b0} to ${b1}:\n${top(byName[1])}`);
