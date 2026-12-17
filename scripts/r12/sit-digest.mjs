// Round 12, the sitting (notes/r12-sit.md): the bars of section 2's "Frames to spare" from sit.sh's output, round 11
// against round 12, each figure beside its probe's machine (the .ok line). Medians throughout. The table's other rows are
// read by round 11's own readers (r10-smooth-bars.mjs, r11-perf2-matrix.mjs) over the same folders.
//   node scripts/r12/sit-digest.mjs [out-dir]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const OUT = process.argv[2] || 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r12/sit';
const HERE = dirname(fileURLToPath(import.meta.url));
const B = ['r11', 'r12'];
const read = (f) => {
  try {
    const s = readFileSync(f, 'utf8');
    const q = s.indexOf('"{');
    const o = s.indexOf('{"');
    return q >= 0 && (o < 0 || q < o) ? JSON.parse(JSON.parse(s.slice(q, s.lastIndexOf('"') + 1))) : JSON.parse(s.slice(o, s.lastIndexOf('}') + 1));
  } catch {
    return null;
  }
};
const okLine = (f) => {
  const k = f.replace(/\.json$/, '.ok');
  if (!existsSync(k)) return 'NOT OK';
  const t = readFileSync(k, 'utf8');
  const lab = [];
  if (/STALLED TWICE/.test(t)) lab.push("STALLED TWICE, the build's own");
  if (/ABLETON LIVE/.test(t)) lab.push('beside Ableton Live');
  if (/PLAYING/.test(t)) lab.push('beside the screensaver');
  const cpu = [...t.matchAll(/cpu (\d+)%/g)].map((m) => +m[1]);
  return `${lab.join(', ') || 'clean'}; cpu ${cpu.join('/')}%`;
};
const list = (d, re) => (existsSync(d) ? readdirSync(d).filter((f) => re.test(f) && !/\.stall\d\.json$/.test(f)).sort() : []);
const med = (a) => {
  const s = a.filter((x) => x != null).sort((x, y) => x - y);
  return s.length ? s[s.length >> 1] : null;
};
const q = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null;
};
const say = (s = '') => console.log(s);
const NAMES = ['Pinecrest', 'Frostfang', 'Ember Ridge', 'Sakura', 'Lanternfall', 'the Old Run', 'Gullhaven', 'Gablefall'];

// 1. Room at 1280x720.
say('## Room at 1280x720: the picked tier, the GPU median 13.5 ms or less on all eight\n');
say('| mountain | round 11 GPU p50 / p95 (tier, canvas) | round 12 GPU p50 / p95 (tier, canvas) | B - A | machine (r11; r12) |');
say('|---|---|---|---|---|');
const room = { r11: [], r12: [] };
for (let m = 0; m < 8; m++) {
  const cells = [];
  const mach = [];
  const p50 = {};
  for (const b of B) {
    const f = join(OUT, 'room', b, `m${m}.json`);
    const R = existsSync(f) ? read(f) : null;
    if (!R || !R.gpu) {
      cells.push('-');
      mach.push('-');
      continue;
    }
    p50[b] = R.gpu.p50;
    room[b].push({ m, p50: R.gpu.p50, tier: R.meta.tier });
    cells.push(`${R.gpu.p50.toFixed(2)} / ${R.gpu.p95.toFixed(2)} (${R.meta.tier}, ${R.meta.canvas.join('x')}, ${R.gpu.n} frames)`);
    mach.push(okLine(f));
  }
  say(`| ${NAMES[m]} | ${cells[0]} | ${cells[1]} | ${p50.r11 != null && p50.r12 != null ? (p50.r12 - p50.r11).toFixed(2) : '-'} | ${mach.join('; ')} |`);
}
for (const b of B) if (room[b].length) say(`\n${b}: ${room[b].filter((x) => x.p50 <= 13.5).length} of ${room[b].length} at 13.5 ms or less (${room[b].filter((x) => x.p50 > 13.5).map((x) => `${NAMES[x.m]} ${(x.p50 - 13.5).toFixed(2)} over`).join(', ') || 'none over'})`);

// 2. No hitch in a session.
say('\n## No hitch in a session: five runs from a first visit, no frame over 50 ms once the first title is up\n');
say('| build, session | over 50 ms after the title | of them the probe\'s own carry | over 50 without the carry | longest (moment) | by moment | machine |');
say('|---|---|---|---|---|---|---|');
for (const b of B) {
  for (const f of list(join(OUT, 'session', b), /^s\d+\.json$/)) {
    const p = join(OUT, 'session', b, f);
    let J;
    try {
      J = JSON.parse(execFileSync('node', [join(HERE, '../playtest/g1/session-digest.mjs'), p, '--json'], { encoding: 'utf8', maxBuffer: 1 << 26 }));
    } catch (e) {
      say(`| ${b} ${f} | unreadable |`);
      continue;
    }
    const ms = J.moments.filter((x) => x.moment !== 'load');
    const all = ms.reduce((a, x) => a + x.over50, 0);
    const carry = ms.filter((x) => x.moment === 'carry').reduce((a, x) => a + x.over50, 0);
    const top = ms.reduce((a, x) => (x.longest > (a ? a.longest : -1) ? x : a), null);
    const by = ms.filter((x) => x.over50).map((x) => `${x.moment} ${x.over50}`).join(', ');
    say(`| ${b} ${f.replace('.json', '')} | ${all} | ${carry} | ${all - carry} | ${top ? `${top.longest} (${top.moment})` : '-'} | ${by} | ${okLine(p)} |`);
  }
}

// 3. Garbage.
say('\n## Garbage: run 5 warmed, 8 MB a second or less (MiB, as r11-perf2-alloc.mjs counts)\n');
say('| build | probe | MB a second | machine |');
say('|---|---|---|---|');
for (const b of B) {
  for (const f of list(join(OUT, 'garbage', b), /^alloc\d+\.json$/)) {
    const p = join(OUT, 'garbage', b, f);
    const R = read(p);
    const A = R && R.marks && R.marks.alloc;
    say(`| ${b} | ${f.replace('.json', '')} | ${A ? (A.totalBytes / A.seconds / 1048576).toFixed(2) : '-'} | ${okLine(p)} |`);
  }
}

// 4. Low at 6x, as reached.
const runFrames = (R, skipS = 5) => {
  const L = R.L;
  const out = [];
  let t = -1;
  for (let i = 0; i < L.dts.length; i++) {
    if (L.ph[i] !== 1) {
      t = -1;
      continue;
    }
    t = t < 0 ? L.dts[i] : t + L.dts[i];
    if (t / 1000 >= skipS) out.push(L.dts[i]);
  }
  return out;
};
say('\n## Low at 6x on the Low a player reaches: a 30 fps median and a p95 of 45 ms or less on all eight\n');
for (const pass of ['', '-2']) {
  const rows = [];
  for (let m = 0; m < 8; m++) {
    const cells = [];
    for (const b of B) {
      const p = join(OUT, b + pass, `low6x-m${m}.json`);
      const R = existsSync(p) ? read(p) : null;
      if (!R || !R.L) {
        cells.push(null);
        continue;
      }
      const f = runFrames(R);
      const m50 = med(f);
      const p95 = q(f, 0.95);
      const mean = f.length / (f.reduce((a, x) => a + x, 0) / 1000);
      cells.push({ m50, p95, fps: 1000 / m50, mean, meets: 1000 / m50 >= 30 - 1e-9 && p95 <= 45, tier: R.meta.tier, aa: R.meta.antialias, from: R.reached && R.reached.from, n: f.length, mach: okLine(p) });
    }
    rows.push(cells);
  }
  if (!rows.some((r) => r[0] || r[1])) continue;
  say(`Pass ${pass ? 2 : 1}:\n`);
  say('| mountain | round 11 median ms / p95 (mean fps, frames) | bar | round 12 median ms / p95 (mean fps, frames) | bar | machine (r11; r12) |');
  say('|---|---|---|---|---|---|');
  rows.forEach((r, m) => {
    const c = (x) => (x ? `${x.m50} / ${x.p95} (${x.mean.toFixed(1)}, ${x.n}; ${x.from}→${x.tier}, aa ${x.aa})` : '-');
    say(`| ${NAMES[m]} | ${c(r[0])} | ${r[0] ? (r[0].meets ? 'meets' : 'short') : '-'} | ${c(r[1])} | ${r[1] ? (r[1].meets ? 'meets' : 'short') : '-'} | ${r.map((x) => (x ? x.mach : '-')).join('; ')} |`);
  });
  for (const [i, b] of B.entries()) {
    const got = rows.map((r) => r[i]).filter(Boolean);
    if (got.length) say(`\n${b}: ${got.filter((x) => x.meets).length} of ${got.length} meet both; the median at 30 fps or better on ${got.filter((x) => x.fps >= 30 - 1e-9).length}, the p95 at 45 ms or less on ${got.filter((x) => x.p95 <= 45).length}; frames over the mountains ${got.reduce((a, x) => a + x.n, 0)}`);
  }
  say('');
}

// 5. Load: the first script, the first frame, Ride works.
say('## Load: Ride works at 4x within 2.5 s of the load (toward 2), the first frame, the script before the title\n');
say('| pass | probe | round 11: Ride works ms, median (each) | first frame | JS before the title | round 12: Ride works ms, median (each) | first frame | JS before the title | machine (r11; r12) |');
say('|---|---|---|---|---|---|---|---|---|');
for (const pass of ['', '-2']) {
  for (const probe of ['load-4x', 'load-1x', 'load-4x-phone']) {
    const cells = [];
    const mach = [];
    for (const b of B) {
      const p = join(OUT, b + pass, `${probe}.json`);
      const R = existsSync(p) ? read(p) : null;
      if (!R || !R.rounds) {
        cells.push('- | - | -');
        mach.push('-');
        continue;
      }
      const r = R.rounds;
      cells.push(`${med(r.map((x) => x.runAt))} (${r.map((x) => x.runAt).join(', ')}) | ${med(r.map((x) => x.ff))} | ${(med(r.map((x) => x.jsBeforeTitle)) / 1024).toFixed(1)} KiB`);
      mach.push(okLine(p));
    }
    if (cells.every((c) => c.startsWith('-'))) continue;
    say(`| ${pass ? 2 : 1} | ${probe} | ${cells[0]} | ${cells[1]} | ${mach.join('; ')} |`);
  }
}

// 6. The script before the title as round 10 counted it: the entry and its modulepreloads, from each build's page.
say('\n## The script before the title (the entry and its modulepreloads, from each build\'s index.html)\n');
for (const b of B) {
  const d = join(OUT, `dist-${b}`);
  if (!existsSync(join(d, 'index.html'))) continue;
  const html = readFileSync(join(d, 'index.html'), 'utf8');
  const srcs = [...html.matchAll(/<script[^>]+src="([^"]+)"/g), ...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g)].map((m) => m[1]);
  let bytes = 0;
  for (const s of new Set(srcs)) {
    const p = join(d, s.replace(/^\.?\//, ''));
    if (existsSync(p)) bytes += readFileSync(p).length;
  }
  say(`- ${b}: ${(bytes / 1024).toFixed(1)} KiB over ${new Set(srcs).size} files`);
}
