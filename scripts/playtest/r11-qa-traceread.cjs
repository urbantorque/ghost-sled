// Round 11, the qa lane (item 10): reads the traces r11-qa-trace.cjs wrote and names what fills the results' long
// frame. For each trace:
//   - the marks 'qa-finished' and 'qa-results' (the frames each phase was first seen in);
//   - the page's frames from 300 ms before the results to 1,000 ms after, as the gaps between the main thread's
//     animation frames (FireAnimationFrame / the rAF callbacks), with every gap over 40 ms listed;
//   - for each long gap, on each thread that worked in it (the renderer's main thread, its compositor and raster
//     threads, the GPU process's main thread, viz), the time each task name spent inside the gap (clipped to it; nested
//     names count inside their parents, so a parent and its children both show), the longest first;
//   - the compositor's own frame reports (PipelineReporter) that overlap the window and run over 40 ms, with their
//     stages' times.
//   node scripts/playtest/r11-qa-traceread.cjs <trace dir/> [tag ...] > report.md
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
let tags = process.argv.slice(3);
if (!tags.length) tags = fs.readdirSync(dir).filter((f) => /^(high|low|medium)-.*\.json$/.test(f)).map((f) => f.replace(/\.json$/, ''));
const out = [];
const ms = (us) => +(us / 1000).toFixed(1);

for (const tag of tags) {
  const raw = JSON.parse(fs.readFileSync(path.join(dir, `${tag}.json`), 'utf8'));
  const ev = Array.isArray(raw) ? raw : raw.traceEvents;
  const threads = new Map();
  const procs = new Map();
  for (const e of ev) {
    if (e.ph !== 'M') continue;
    if (e.name === 'thread_name') threads.set(`${e.pid}:${e.tid}`, e.args.name);
    if (e.name === 'process_name') procs.set(e.pid, e.args.name);
  }
  const tname = (e) => `${procs.get(e.pid) || e.pid}/${threads.get(`${e.pid}:${e.tid}`) || e.tid}`;
  const marks = {};
  for (const e of ev) if (e.cat && e.cat.includes('blink.user_timing') && /^qa-/.test(e.name)) marks[e.name] = marks[e.name] ?? e.ts;
  out.push(`## ${tag}`, '');
  if (!marks['qa-results']) {
    out.push('No qa-results mark in the trace.', '');
    continue;
  }
  const R = marks['qa-results'];
  const lo = R - 300000;
  const hi = R + 1000000;
  out.push(`Marks (ms from the results mark): ${Object.entries(marks).map(([k, v]) => `${k} ${ms(v - R)}`).join(', ')}`, '');
  // The renderer's main thread: the one with the marks.
  const markEv = ev.find((e) => e.name === 'qa-results' && e.cat && e.cat.includes('blink.user_timing'));
  const mainKey = `${markEv.pid}:${markEv.tid}`;
  let mainTid = markEv.tid;
  // user_timing marks may sit on a thread of their own; the main thread is the renderer's CrRendererMain.
  for (const [k, v] of threads) if (v === 'CrRendererMain' && k.startsWith(markEv.pid + ':')) mainTid = Number(k.split(':')[1]);
  const rendererPid = markEv.pid;
  // Complete events (X) and B/E pairs, as [start, end, name, thread].
  const spans = [];
  const open = new Map();
  for (const e of ev) {
    if (e.ph === 'X' && e.dur != null) spans.push({ s: e.ts, e: e.ts + e.dur, name: e.name, th: tname(e), pid: e.pid, tid: e.tid, args: e.args });
    else if (e.ph === 'B') {
      const k = `${e.pid}:${e.tid}`;
      if (!open.has(k)) open.set(k, []);
      open.get(k).push(e);
    } else if (e.ph === 'E') {
      const st = open.get(`${e.pid}:${e.tid}`);
      const b = st && st.pop();
      if (b) spans.push({ s: b.ts, e: e.ts, name: b.name, th: tname(b), pid: b.pid, tid: b.tid, args: b.args });
    }
  }
  // Frames on the main thread: each animation frame's start.
  const af = spans
    .filter((x) => x.pid === rendererPid && x.tid === mainTid && (x.name === 'FireAnimationFrame' || x.name === 'AnimationFrame' || x.name === 'BeginMainThreadFrame'))
    .map((x) => x.s)
    .filter((t) => t >= lo - 200000 && t <= hi)
    .sort((a, b) => a - b);
  const starts = af.filter((t, i) => i === 0 || t - af[i - 1] > 2000);
  const gaps = [];
  for (let i = 1; i < starts.length; i++) gaps.push({ a: starts[i - 1], b: starts[i], d: starts[i] - starts[i - 1] });
  const inWin = gaps.filter((g) => g.b >= lo && g.a <= hi);
  out.push(
    `Main-thread frames in the window: ${inWin.length}; gaps (ms, from the results mark): ${inWin.map((g) => `${ms(g.a - R)}→${ms(g.d)}`).join(', ')}`,
    '',
  );
  const longs = inWin.filter((g) => g.d > 40000);
  for (const g of longs) {
    out.push(`### The ${ms(g.d)} ms frame from ${ms(g.a - R)} ms`, '');
    const by = new Map();
    for (const x of spans) {
      if (x.e <= g.a || x.s >= g.b) continue;
      const clip = Math.min(x.e, g.b) - Math.max(x.s, g.a);
      if (clip < 1000) continue;
      if (!by.has(x.th)) by.set(x.th, new Map());
      const m = by.get(x.th);
      m.set(x.name, (m.get(x.name) || 0) + clip);
    }
    const rows = [...by.entries()].map(([th, m]) => ({ th, top: [...m.entries()].sort((p, q) => q[1] - p[1]) })).sort((p, q) => (q.top[0] ? q.top[0][1] : 0) - (p.top[0] ? p.top[0][1] : 0));
    for (const r of rows.slice(0, 10)) out.push(`- ${r.th}: ${r.top.slice(0, 12).map(([n, t]) => `${n} ${ms(t)}`).join(', ')}`);
    // The longest single spans in the gap, wherever they ran.
    const big = spans
      .filter((x) => x.e > g.a && x.s < g.b && x.e - x.s > 8000)
      .sort((p, q) => q.e - q.s - (p.e - p.s))
      .slice(0, 16);
    out.push('', 'Longest single tasks touching it:', ...big.map((x) => `- ${x.th} ${x.name} ${ms(x.e - x.s)} ms at ${ms(x.s - R)}${x.args && x.args.data && x.args.data.url ? ' ' + String(x.args.data.url).slice(-60) : ''}${x.args && x.args.data && x.args.data.functionName ? ' fn ' + x.args.data.functionName : ''}`), '');
  }
  // The compositor's frame reports.
  const asyncOpen = new Map();
  const reps = [];
  for (const e of ev) {
    if (e.name !== 'PipelineReporter' && !(e.cat && e.cat.includes('cc') && (e.ph === 'b' || e.ph === 'e'))) continue;
    const k = `${e.name}:${e.id || (e.id2 && (e.id2.local || e.id2.global))}`;
    if (e.ph === 'b') asyncOpen.set(k, e);
    else if (e.ph === 'e') {
      const b = asyncOpen.get(k);
      if (b) {
        asyncOpen.delete(k);
        reps.push({ name: e.name, s: b.ts, e: e.ts, id: b.id || (b.id2 && (b.id2.local || b.id2.global)), args: b.args, th: tname(b) });
      }
    }
  }
  const pr = reps.filter((x) => x.name === 'PipelineReporter' && x.e > lo && x.s < hi && x.e - x.s > 40000).sort((p, q) => p.s - q.s);
  if (pr.length) {
    out.push('Compositor frame reports over 40 ms:');
    for (const x of pr.slice(0, 12)) {
      const st = reps.filter((y) => y.name !== 'PipelineReporter' && y.id === x.id && y.s >= x.s - 1 && y.e <= x.e + 1).sort((p, q) => p.s - q.s);
      const state = x.args && x.args.chrome_frame_reporter ? x.args.chrome_frame_reporter.state : x.args ? JSON.stringify(x.args).slice(0, 120) : '';
      out.push(`- ${ms(x.s - R)} ms, ${ms(x.e - x.s)} ms, ${x.th}, ${state}: ${st.map((y) => `${y.name} ${ms(y.e - y.s)}`).join(', ')}`);
    }
    out.push('');
  }
}
console.log(out.join('\n'));
