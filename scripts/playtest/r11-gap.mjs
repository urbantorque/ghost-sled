// Round 11, the perf0 lane: reads r11-matrix.js ride probes (a folder) and prints, per probe, the run's frames a second,
// its frames over 21 ms and the GPU's median frame time in 5 s buckets from the run's start, the workers alive in each
// bucket, the scaler's steps, the title's own GPU time before Ride, and the machine's load over the probe
// (load.log, by wall clock). For High's first-run gap (notes/r11-perf.md 3).
//   node scripts/playtest/r11-gap.mjs <folder> [load.log]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const dir = process.argv[2];
const loadLog = process.argv[3] || 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/load.log';
const read = (f) => {
  const s = readFileSync(f, 'utf8');
  const q = s.indexOf('"{');
  const o = s.indexOf('{"');
  if (q >= 0 && (o < 0 || q < o)) return JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1)));
  return JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
};
const loads = existsSync(loadLog)
  ? readFileSync(loadLog, 'utf8').split('\n').filter(Boolean).map((l) => {
      const m = l.match(/^(\d\d):(\d\d):(\d\d) cpu (\d+) perf (\d+) gpu3d (\d+) bat (\S+) \| (.*?) \| gpu (.*)$/);
      return m ? { s: +m[1] * 3600 + +m[2] * 60 + +m[3], cpu: +m[4], perf: +m[5], gpu: +m[6], bat: m[7], top: m[8] } : null;
    }).filter(Boolean)
  : [];
const secOf = (hms) => { const [h, m, s] = hms.split(':').map(Number); return h * 3600 + m * 60 + s; };
const med = (a) => { const s = a.filter((x) => x != null && x >= 0).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const rows = [];
for (const f of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  let r;
  try { r = read(join(dir, f)); } catch (e) { console.log(f, 'unreadable'); continue; }
  const L = r.L;
  if (!L || !L.dts) continue;
  const [a, b] = r.windows.run || r.windows[Object.keys(r.windows)[0]];
  const buckets = [];
  let t = 0;
  for (let i = a; i < b; i++) {
    t += L.dts[i];
    const k = Math.floor(t / 5000);
    const bk = (buckets[k] ??= { n: 0, o21: 0, g: [], w: 0 });
    bk.n++;
    if (L.dts[i] > 21) bk.o21++;
    bk.g.push(L.gpu[i]);
    bk.w = Math.max(bk.w, L.wk[i]);
  }
  const title = med(L.gpu.slice(r.marks.title, r.marks.ride));
  const i0 = a;
  const sc = (L.scales || []).map((s) => `${((s.i - i0) / 60).toFixed(1)}s:${s.to}`).join(' ');
  // (Page times as seconds from the run's first frame: the ledger's start plus the frames before it.)
  let tRun = L.t0 || 0;
  for (let i = 0; i <= a; i++) tRun += L.dts[i];
  const rel = (x) => ((x - tRun) / 1000).toFixed(1);
  const wk = (L.workers || []).map((w) => `${w.kinds[0] ? w.kinds[0].split('@')[0] : '?'} ${rel(w.t0)}${w.released ? '>' + rel(w.released) : ''}-${w.end ? rel(w.end) : 'open'}${w.last ? ' last ' + rel(w.last) : ''}`).join('; ');
  const [c0, c1] = r.marks.clock || ['00:00:00', '00:00:00'];
  const ld = loads.filter((x) => x.s >= secOf(c0) && x.s <= secOf(c1));
  const lavg = ld.length ? `cpu ${Math.round(ld.reduce((x, y) => x + y.cpu, 0) / ld.length)}% gpu3d ${Math.round(ld.reduce((x, y) => x + y.gpu, 0) / ld.length)} bat ${ld[ld.length - 1].bat}` : 'no load';
  const s = r.sums.run || Object.values(r.sums)[0];
  rows.push({ f, fps: s.fps, o21: s.over21, o50: s.over50, o100: s.over100, gpu50: s.gpu50, title, sc, wk, lavg, buckets });
  console.log(`${f.padEnd(28)} fps ${s.fps} over21 ${s.over21} over50 ${s.over50} over100 ${s.over100} max ${s.max} | gpu run ${s.gpu50} title ${title} | ${lavg}`);
  console.log(`   over21/5s ${buckets.map((x) => (x ? x.o21 : 0)).join(',')}`);
  console.log(`   gpu50/5s  ${buckets.map((x) => (x ? med(x.g) : '-')).join(',')}`);
  console.log(`   workers/5s ${buckets.map((x) => (x ? x.w : 0)).join(',')} | scaler ${sc || 'none'} | ${wk}`);
  // (By place as well as time: the same metres in every probe, so a heavier stretch of course is not read as a slower
  // moment. GPU median and frames over 21 ms per 100 m, to 1,000 m.)
  const zb = [];
  for (let i = a; i < b; i++) {
    const z = L.z[i];
    if (z < 0 || z >= 1000) continue;
    const k = Math.floor(z / 100);
    const e = (zb[k] ??= { g: [], o: 0 });
    e.g.push(L.gpu[i]);
    if (L.dts[i] > 21) e.o++;
  }
  console.log(`   by 100 m gpu50/over21 ${zb.map((e, k) => (e ? `${k * 100}:${med(e.g)}/${e.o}` : '')).filter(Boolean).join(' ')}`);
  if (L.decodes && L.decodes.length) {
    const big = L.decodes.filter((d) => d.bytes > 200000);
    const mb = (big.reduce((s, d) => s + d.bytes, 0) / 1e6).toFixed(1);
    console.log(`   decodes over 200 KB: ${big.length} (${mb} MB) from ${big.length ? rel(Math.min(...big.map((d) => d.t0))) : '-'} to ${big.length ? rel(Math.max(...big.map((d) => d.end || 0))) : '-'} s; all ${L.decodes.length}`);
  }
}
