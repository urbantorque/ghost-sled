// Round 10, the low lane: what the long frames of r10-smooth.js rides were spent on, from the Long Animation Frames
// entries its ledger keeps (every frame of 50 ms or more): each entry's scripts put down to source functions through
// the build's hidden maps (a script's character position read as a line and column of its chunk), summed by function,
// and what no script explains (the frame's own rendering, its style and layout, and time nothing in the page took).
//   node scripts/playtest/low/loaf.mjs <dist> <bar.json ...> [--from=5]
import { readFileSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { SourceMapConsumer } from 'source-map-js';

const args = process.argv.slice(2);
const dist = args[0];
const files = args.slice(1).filter((a) => !a.startsWith('--'));
const opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const FROM = Number(opt.from ?? 5);
const parse = (raw) => {
  const at = raw.search(/^["{]/m);
  let v = JSON.parse(raw.slice(at).trim());
  if (typeof v === 'string') v = JSON.parse(v);
  return v;
};
const chunks = new Map();
const chunk = (f) => {
  if (chunks.has(f)) return chunks.get(f);
  const p = join(dist, 'assets', f);
  let c = null;
  if (existsSync(p) && existsSync(p + '.map')) {
    const text = readFileSync(p, 'utf8');
    const starts = [0];
    for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) starts.push(i + 1);
    c = { starts, smc: new SourceMapConsumer(JSON.parse(readFileSync(p + '.map', 'utf8'))) };
  }
  chunks.set(f, c);
  return c;
};
const where = (s) => {
  const c = s.url ? chunk(s.url) : null;
  if (!c || s.pos < 0) return `${s.inv} ${s.fn || ''} ${s.url || ''}`.trim();
  let lo = 0;
  let hi = c.starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (c.starts[mid] <= s.pos) lo = mid;
    else hi = mid - 1;
  }
  const o = c.smc.originalPositionFor({ line: lo + 1, column: s.pos - c.starts[lo] });
  if (!o.source) return `${s.inv} ${s.url}`;
  return `${o.source.replace(/^(\.\.\/)+/, '').replace(/^.*node_modules\//, '')}:${o.line}${o.name ? ' ' + o.name : ''} (${s.type})`;
};
for (const f of files) {
  const R = parse(readFileSync(f, 'utf8'));
  const runAt = R.marks.runAt + FROM * 1000;
  const loaf = R.L.loaf.filter((e) => e.ph === 'run' && e.t >= runAt);
  const by = new Map();
  let total = 0;
  let scripted = 0;
  let render = 0;
  let style = 0;
  for (const e of loaf) {
    total += e.dur;
    render += e.render ? e.dur - e.render : 0;
    style += e.style;
    for (const s of e.scripts) {
      scripted += s.dur;
      const k = where(s);
      const x = by.get(k) || { ms: 0, n: 0, max: 0 };
      x.ms += s.dur;
      x.n++;
      x.max = Math.max(x.max, s.dur);
      by.set(k, x);
    }
  }
  console.log(`\n## ${basename(f)}: ${loaf.length} long frames in the run after ${FROM} s, ${total.toFixed(0)} ms; scripts ${scripted.toFixed(0)} ms, rendering ${render.toFixed(0)} ms (style and layout ${style.toFixed(0)}), the rest ${(total - scripted - render).toFixed(0)} ms`);
  console.log(`(frames: ${R.sum.frames}, over 50 ms ${R.sum.over50}, over 100 ms ${R.sum.over100}, dpr ${R.meta.dpr})\n`);
  console.log('| script | ms | n | longest |');
  console.log('|---|---|---|---|');
  for (const [k, x] of [...by].sort((a, b) => b[1].ms - a[1].ms).slice(0, Number(opt.top || 25))) console.log(`| ${k} | ${x.ms.toFixed(0)} | ${x.n} | ${x.max.toFixed(0)} |`);
}
