// Round 10, the perf lane: section 2's "Smooth" bars with today's figures, from the JSON r10-smooth.sh's probes wrote.
//   node scripts/playtest/r10-smooth-bars.mjs "C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/perf/bars"
// Frame figures are over the run's frames (the game's phase 'run'); Low and the 60 fps rows skip each run's first 5 s
// (perf.js's warm-up). A bar's verdict is printed beside it; every figure from a lane is indicative only.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
const read = (f) => {
  try {
    const raw = readFileSync(join(dir, f), 'utf8');
    const at = raw.search(/^["{]/m);
    let v = JSON.parse(raw.slice(at < 0 ? 0 : at).trim());
    if (typeof v === 'string') v = JSON.parse(v);
    return v;
  } catch (e) {
    return { bad: String(e).slice(0, 120) };
  }
};
const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
const got = Object.fromEntries(files.map((f) => [f.replace(/\.json$/, ''), read(f)]));
const med = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[s.length >> 1] : null;
};
const q = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null;
};
const runFrames = (R, skipS = 0) => {
  const L = R.L;
  if (!L) return [];
  const out = [];
  let t = 0;
  let inRun = false;
  for (let i = 0; i < L.dts.length; i++) {
    if (L.ph[i] !== 1) {
      inRun = false;
      continue;
    }
    if (!inRun) {
      inRun = true;
      t = 0;
    }
    t += L.dts[i];
    if (t / 1000 >= skipS) out.push(L.dts[i]);
  }
  return out;
};
const ok = (b) => (b ? 'meets' : 'short');
const L = [];
const say = (s) => L.push(s);
say(`# The Smooth bars, today (${dir})\n`);

// The first script and Ride.
const loads = Object.keys(got).filter((k) => k.startsWith('load-'));
if (loads.length) {
  say(`## The first script is lighter; Ride works within 2 s at 4x\n`);
  say(`| probe | JS before the title (bytes, uncompressed) | first frame ms | Ride in the page ms | click to run ms | Ride works ms (in the page + click) | rounds |`);
  say(`|---|---|---|---|---|---|---|`);
  for (const k of loads) {
    const R = got[k];
    if (!R.rounds) {
      say(`| ${k} | ${R.bad || R.error || 'no rounds'} |`);
      continue;
    }
    const r = R.rounds;
    const works = r.map((x) => x.runAt);
    say(`| ${k} | ${med(r.map((x) => x.jsBeforeTitle)).toLocaleString('en-GB')} | ${med(r.map((x) => x.ff))} (${r.map((x) => x.ff).join(', ')}) | ${med(r.map((x) => x.rideIn))} | ${med(r.map((x) => x.clickToRun))} | ${med(works)} (${works.join(', ')}) | ${r.length} |`);
  }
  const r4 = got['load-4x'];
  if (r4 && r4.rounds) {
    const js = med(r4.rounds.map((x) => x.jsBeforeTitle));
    say(`\nBar: JS before the title 1.5 MB or less: ${(js / 1e6).toFixed(2)} MB, ${ok(js <= 1.5e6)}. Ride within 2 s at 4x: ${med(r4.rounds.map((x) => x.runAt))} ms, ${ok(med(r4.rounds.map((x) => x.runAt)) <= 2000)}.`);
    say(`Files before the title (round 1): ${r4.rounds[0].jsFiles.join('; ')}`);
    say(`Fetched later (round 1): ${r4.rounds[0].jsLater.join('; ') || 'none'}`);
  }
}

// Three minutes from a first run.
const threes = Object.keys(got).filter((k) => k.startsWith('three-'));
if (threes.length) {
  say(`\n## No hitches: three minutes of riding from a first run\n`);
  say(`| probe | tier at the end | run frames | over 100 ms | over 50 ms | over 33 ms | p50 | p95 | p99 | max | runs | tier changes in a run | bar |`);
  say(`|---|---|---|---|---|---|---|---|---|---|---|---|---|`);
  for (const k of threes) {
    const R = got[k];
    if (!R.sum) {
      say(`| ${k} | ${R.bad || R.error} |`);
      continue;
    }
    const s = R.sum;
    // (Round 10: and the tier never changes in a run.)
    const inRun = (R.L.tiers || []).filter((x) => x.ph === 'run' || x.ph === 'crashed' || x.ph === 'finished').length;
    say(`| ${k} | ${R.meta.tier} (dpr ${R.meta.dpr}) | ${s.frames} | ${s.over100} | ${s.over50} | ${s.over33} | ${s.p50} | ${s.p95} | ${s.p99} | ${s.max} | ${R.L.runs} | ${inRun} | ${ok(s.over100 === 0 && s.over50 <= 3 && inRun === 0)} |`);
  }
}

// Switches.
const sw = Object.keys(got).filter((k) => k.startsWith('switch-'));
if (sw.length) {
  say(`\n## Switching mountains doesn't hitch (frames over 100 ms once the new run starts; round 10: and from the click on the mountain to its run's 10th second)\n`);
  say(`| probe | on | run frames | over 100 ms | over 50 ms | max | longest title frames after the switch (ms) | click to the run's 10th s: over 100 ms | tier changes in a run | bar |`);
  say(`|---|---|---|---|---|---|---|---|---|---|`);
  for (const k of sw) {
    const R = got[k];
    if (!R.sum) {
      say(`| ${k} | ${R.bad || R.error} |`);
      continue;
    }
    const at = R.marks.switchAt && R.marks.switchAt.at;
    const title = R.L.long.filter((f) => f.ph === 'title' && at && f.t >= at).map((f) => Math.round(f.dt)).sort((a, b) => b - a).slice(0, 5);
    // (Round 10: the switch bar on the title too, from the click on the chip to the new run's 10th second.)
    const upto = R.marks.runAt + 10000;
    const span = R.L.long.filter((f) => at && f.t >= at && f.t <= upto && f.dt > 100).map((f) => Math.round(f.dt));
    const inRun = (R.L.tiers || []).filter((x) => x.ph === 'run' || x.ph === 'crashed' || x.ph === 'finished').length;
    say(`| ${k} | ${R.marks.switchAt ? R.marks.switchAt.now : '?'} | ${R.sum.frames} | ${R.sum.over100} | ${R.sum.over50} | ${R.sum.max} | ${title.join(', ')} | ${span.length}${span.length ? ` (${span.join(', ')})` : ''} | ${inRun} | ${ok(R.sum.over100 === 0 && span.length === 0 && inRun === 0)} |`);
  }
}

// Low at 6x.
const lows = Object.keys(got).filter((k) => k.startsWith('low6x-'));
if (lows.length) {
  say(`\n## Low at 6x: a 30 fps median and a 95th percentile frame of 45 ms or less, on all eight\n`);
  say(`| mountain | tier | frames | median ms (fps) | p95 ms | bar |`);
  say(`|---|---|---|---|---|---|`);
  for (const k of lows) {
    const R = got[k];
    if (!R.L) {
      say(`| ${k} | ${R.bad || R.error} |`);
      continue;
    }
    const f = runFrames(R, 5);
    const m = med(f);
    const p = q(f, 0.95);
    say(`| ${R.meta.mountain} | ${R.meta.tier} | ${f.length} | ${m} (${(1000 / m).toFixed(1)}) | ${p} | ${ok(1000 / m >= 30 && p <= 45)} |`);
  }
}

// 60 fps.
const six = Object.keys(got).filter((k) => k.startsWith('sixty-'));
if (six.length) {
  say(`\n## High, Medium, Ultra and the phone hold 60 fps on all eight\n`);
  say(`| probe | mountain | tier (dpr) | frames | median ms | fps (frames / s) | over 21 ms | p95 | bar |`);
  say(`|---|---|---|---|---|---|---|---|---|`);
  for (const k of six) {
    const R = got[k];
    if (!R.L) {
      say(`| ${k} | ${R.bad || R.error} |`);
      continue;
    }
    const f = runFrames(R, 5);
    const total = f.reduce((a, b) => a + b, 0) / 1000;
    const fps = f.length / Math.max(1e-6, total);
    const over = f.filter((x) => x > 21).length / Math.max(1, f.length);
    say(`| ${k} | ${R.meta.mountain} | ${R.meta.tier} (${R.meta.dpr}) | ${f.length} | ${med(f)} | ${fps.toFixed(1)} | ${(100 * over).toFixed(1)}% | ${q(f, 0.95)} | ${ok(fps >= 58)} |`);
  }
}

// 60, 144 and 165 Hz.
const hz = Object.keys(got).filter((k) => k.startsWith('hz-'));
for (const k of hz) {
  const R = got[k];
  if (!R.res) {
    say(`\n## ${k}: ${R.bad || R.error}`);
    continue;
  }
  const rates = Object.keys(R.res);
  const base = R.res[rates[0]];
  say(`\n## The same run at ${rates.join(', ')} Hz (${k}: a pool rider on a virtual clock)\n`);
  say(`| metre | ${rates.map((r) => `${r} Hz tick / x / speed`).join(' | ')} | sim equal | camera max diff (m) | HUD equal |`);
  say(`|---|${rates.map(() => '---').join('|')}|---|---|---|`);
  for (let i = 0; i < base.rows.length; i++) {
    const rs = rates.map((r) => R.res[r].rows[i]).filter(Boolean);
    if (rs.some((r) => r.end)) {
      say(`| ${base.rows[i].z} | ended |`);
      continue;
    }
    const eq = rs.every((r) => r.tick === rs[0].tick && r.simZ === rs[0].simZ && r.x === rs[0].x && r.speed === rs[0].speed);
    const cam = Math.max(...rs.map((r) => Math.max(...r.cam.map((v, j) => Math.abs(v - rs[0].cam[j])))));
    const hudEq = rs.every((r) => r.hud === rs[0].hud);
    say(`| ${base.rows[i].z} | ${rs.map((r) => `${r.tick} / ${r.x} / ${r.speed}`).join(' | ')} | ${eq ? 'yes' : 'NO'} | ${cam.toFixed(3)} | ${hudEq ? 'yes' : 'no'} |`);
  }
  say(`At the line: ${rates.map((r) => `${r} Hz: ${JSON.stringify(R.res[r].fin)}`).join('; ')}`);
  const diffs = [];
  for (let i = 0; i < base.rows.length; i++) {
    const rs = rates.map((r) => R.res[r].rows[i]).filter(Boolean);
    if (rs.length > 1 && rs.some((r) => r.hud !== rs[0].hud)) diffs.push(`${base.rows[i].z} m: ${rs.map((r) => JSON.stringify(r.hud).slice(0, 160)).join(' / ')}`);
  }
  if (diffs.length) say(`HUD text where it differs:\n${diffs.join('\n')}`);
}

// Real time at each rate.
const hzr = Object.keys(got).filter((k) => k.startsWith('hzreal-'));
if (hzr.length) {
  say(`
## Real time at 60, 144 and 165 Hz (no vsync, a rAF shim at the rate; the pilot on Medium)
`);
  say(`| probe | frames a second | sim ticks a second | HUD changes a second | draws a frame | draws a second | p50 ms | frames over 21 ms |`);
  say(`|---|---|---|---|---|---|---|---|`);
  for (const k of hzr) {
    const R = got[k];
    if (!R.res) {
      say(`| ${k} | ${R.bad || R.error} |`);
      continue;
    }
    for (const [hz, r] of Object.entries(R.res)) say(`| ${k} (${hz} Hz) | ${r.fps} | ${r.ticksPerS} | ${r.hudChangesPerS} | ${r.drawsPerFrame} | ${r.drawsPerS} | ${r.p50} | ${r.over21} |`);
  }
}

// Memory.
const mem = got.memory;
if (mem && mem.rows) {
  say(`\n## Steady over time: twenty runs in one session\n`);
  say(`| run | mountain | heap MB | DOM nodes | listeners | documents | programs | geometries | textures | scene objects | animations | p50 | p95 | over 50 |`);
  say(`|---|---|---|---|---|---|---|---|---|---|---|---|---|---|`);
  for (const r of mem.rows) say(`| ${r.run} | ${r.mountain} | ${r.heapMB} | ${r.domNodes} | ${r.listeners} | ${r.docs} | ${r.programs} | ${r.geo} | ${r.tex} | ${r.sceneObjects} | ${r.anims} | ${r.p50} | ${r.p95} | ${r.over50} |`);
  const a = mem.rows[0], b = mem.rows[mem.rows.length - 1];
  say(`\nRun ${b.run} against run 1: heap ${a.heapMB} to ${b.heapMB} MB, DOM ${a.domNodes} to ${b.domNodes}, listeners ${a.listeners} to ${b.listeners}, geometries ${a.geo} to ${b.geo}, textures ${a.tex} to ${b.tex}, p50 ${a.p50} to ${b.p50}, p95 ${a.p95} to ${b.p95}.`);
}
for (const [k, R] of Object.entries(got)) if (R.errors && R.errors.length) say(`\nConsole in ${k}: ${R.errors.slice(0, 6).join(' | ')}`);
console.log(L.join('\n'));
