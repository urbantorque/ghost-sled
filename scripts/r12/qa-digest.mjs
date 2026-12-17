// Round 12, the qa lane: round 11's digest (scripts/playtest/r11-qa-digest.mjs, below) for qa-session.sh's sessions,
// with round 12's pieces run by run (the page's watch) and each results' lines.
//   node scripts/r12/qa-digest.mjs <out root> [job ...]
// Round 11, the qa lane: round 10's digest (below) for r11-qa.sh's sessions, with what each run's new rules did
// (gifts given, the lamplit line met and lit) and the run-6 line.
// Round 10, the qa lane: the matrix from r10-qa.sh's sessions (browser by size by screen, what failed), the console,
// Backspace on every surface, the SDK's calls in order and the notes, as markdown.
//   node scripts/playtest/r10-qa-digest.mjs <out root> [job ...]
import fs from 'node:fs';
import path from 'node:path';

const root = process.argv[2];
let jobs = process.argv.slice(3);
if (!jobs.length) jobs = fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, `${d}.json`)));
const read = (j) => {
  try {
    let r = JSON.parse(fs.readFileSync(path.join(root, j, `${j}.json`), 'utf8'));
    if (typeof r === 'string') r = JSON.parse(r);
    return r;
  } catch (e) {
    return { error: String(e).slice(0, 200) };
  }
};
const out = [];
const faultsOf = (s) => {
  const f = [];
  if (s.error) f.push(`audit error ${s.error}`);
  if (s.small && s.small.length) f.push(`type under 12 px: ${s.small.map((x) => `"${x[0]}" ${x[1]}`).join(', ')}`);
  if (s.cut && s.cut.length) f.push(`cut: ${s.cut.map((x) => `"${x[0]}"`).join(', ')}`);
  if (s.overlaps && s.overlaps.length) f.push(`words over words: ${s.overlaps.map((x) => `"${x[0]}" / "${x[1]}"`).join(', ')}`);
  if (s.smallTargets && s.smallTargets.length) f.push(`touch targets under 44 px: ${s.smallTargets.map((x) => `${x[0]} ${x[1]}x${x[2]}`).join(', ')}`);
  if (s.outOfSight && s.outOfSight.length) f.push(`controls out of sight: ${s.outOfSight.join(', ')}`);
  if (s.primary && s.primary.some((p) => p[1] !== 'in sight')) f.push('the primary out of sight');
  return f;
};
const all = {};
for (const j of jobs) all[j] = read(j);
out.push('## The matrix', '');
out.push(`| screen | ${jobs.join(' | ')} |`, `|---|${jobs.map(() => '---').join('|')}|`);
const names = [];
for (const j of jobs) for (const n of Object.keys(all[j].screens || {})) if (!names.includes(n)) names.push(n);
for (const n of names) {
  const cells = jobs.map((j) => {
    const s = (all[j].screens || {})[n];
    if (!s) return 'not reached';
    const f = faultsOf(s);
    const con = (all[j].console || []).filter((x) => x.step === n).length;
    if (con) f.push(`${con} console`);
    return f.length ? f.join('; ').replace(/\|/g, '/') : 'ok';
  });
  out.push(`| ${n} | ${cells.join(' | ')} |`);
}
out.push('', '## Backspace', '');
for (const j of jobs) {
  const ks = all[j].keys || [];
  out.push(`- ${j}: ${ks.map((k) => `${k.surface} ${k.closed ? 'closed' : 'kept'} (${k.before} to ${k.after})`).join('; ')}`);
}
out.push('', '## The console (errors, warnings, page errors, failed requests)', '');
for (const j of jobs) {
  const c = all[j].console || [];
  const f = all[j].failed || [];
  out.push(`- ${j}: ${c.length} lines, ${f.length} failed requests, ${all[j].other ?? 0} other lines (log, info, debug)`);
  for (const x of c) out.push(`  - [${x.step}] ${x.type}: ${x.text}`);
  for (const x of f) out.push(`  - [${x.step}] ${x.status || x.err}: ${x.url}`);
}
out.push('', '## The SDK, in order', '');
for (const j of jobs) {
  const p = all[j].platform || [];
  // Two starts or two stops in a row would be a fault (the facade holds them; the mock logs what reaches it).
  let last = null;
  const twice = [];
  for (const x of p) {
    const k = /^gameplay(Start|Stop)/.exec(x.t);
    if (!k) continue;
    if (k[1] === last) twice.push(`${x.step} ${x.t}`);
    last = k[1];
  }
  out.push(`- ${j}: ${p.map((x) => x.t).join(', ')}${twice.length ? ` (twice in a row: ${twice.join(', ')})` : ''}`);
}
out.push('', '## The new rules, as the sim counted them', '');
for (const j of jobs) {
  const m = all[j].mech || {};
  out.push(`- ${j}: ${Object.entries(m).map(([k, v]) => (v ? `${k} gifts ${v.gifts}, lines ${v.lines}, lit ${v.stats.lit}, lamps ${v.stats.lamps}` : `${k} none`)).join('; ')}${all[j].sixLine ? `; run 6's first line ${JSON.stringify(all[j].sixLine)}` : ''}`);
}
// (Round 12: what the HUD said in each run, as the page's watch logged it: the first race pill, race word, name, held
// chip and gate row by the run's time, and each results' moment, verdict, try line and one button.)
out.push('', "## Round 12's pieces, run by run (the page's watch)", '');
const NAME = /[A-Z][a-z]+ [A-Z][a-z]+/;
for (const j of jobs) {
  const w = all[j].words || {};
  const lines = [];
  for (const [run, log] of Object.entries(w)) {
    const first = (f) => { const x = log.find(f); return x ? `${x.t} s (${x.z} m)` : 'never'; };
    const rows = log.filter((x) => x.row > 0);
    lines.push(`  - ${run}: pill ${first((x) => x.pill)}; a race word ${first((x) => /passed|took the lead|riders/i.test(x.call))}; a name in the callout ${first((x) => NAME.test(x.call))}; the chip held ${first((x) => x.chip === 'held')}; the gate row ${rows.length ? `${rows[0].t} s (${rows[0].z} m), up to ${Math.max(...rows.map((x) => x.row))} tags` : 'never'}; ${log.length} changes`);
  }
  out.push(`- ${j}:`, ...lines);
  const res = Object.entries(all[j].screens || {}).filter(([, s]) => s.res);
  for (const [n, s] of res) out.push(`  - ${n}: ${s.res.mo ?? '-'} / verdict: ${s.res.vd ?? '-'} / try: ${s.res.try ?? '-'} / button: ${s.res.go ?? '-'}${s.res.why ? ` (${s.res.why})` : ''}`);
  if (all[j].midGate) out.push(`  - the mid-50 save's first gate: ${JSON.stringify(all[j].midGate)}`);
  if (all[j].midRun2) out.push(`  - the mid-50 save's run 2: ${JSON.stringify(all[j].midRun2)}`);
  if (all[j].fps) out.push(`  - fps: ${JSON.stringify(all[j].fps)}`);
  // (8c04eb90, q4: the row's lead by gate, a paid chip beside its own paid line, "The crash slowed you", focus after
  // Details and a room, the Gablefall reel's riders and the stair of tags.)
  for (const [run, rows] of Object.entries(all[j].rows || {})) for (const r of rows) out.push(r.jump ? `  - ${run}: the row for the gate at ${r.gz} m rose at ${r.z} m; the sled was carried past it (no lead)` : `  - ${run}: the row for the gate at ${r.gz} m rose at ${r.z} m, ${r.lead} s before the sled reached it (${r.v} m/s at the rise, ${r.vAt} at the gate${r.pin ? ', carried' : ''}${r.air ? ', in the air' : ''}; dash ${r.dash}, lantern ${r.lantern})`);
  const both = [];
  const crash = [];
  for (const [run, log] of Object.entries(w)) for (const x of log) {
    const fig = (x.ct || '').match(/\+[\d,]+/);
    if (x.chip === 'paid' && fig && (x.call || '').includes('Combo ' + fig[0])) both.push(`${run} ${x.t} s "${x.call}" with the chip "${x.ct}"`);
    if (/crash slowed you/i.test(x.call || '')) crash.push(`${run} ${x.t} s "${x.call}"`);
  }
  out.push(`  - a paid chip beside its own paid line: ${both.length ? both.slice(0, 6).join('; ') : 'never'}`);
  out.push(`  - "The crash slowed you": ${crash.length ? crash.slice(0, 6).join('; ') : 'never'}`);
  if (all[j].focus) out.push(`  - focus: ${JSON.stringify(all[j].focus)}`);
  if (all[j].reel) out.push(`  - the Gablefall reel: ${all[j].reel.map((r) => (r.riders ? `${r.focus ?? '?'} in focus; ` + r.riders.map((p) => `${p.name} ${p.z} m y ${p.y}${p.done ? ' done' : ''}`).join(', ') : JSON.stringify(r))).join(' / ')}`);
  if (all[j].stair) out.push(`  - the stair: ${JSON.stringify(all[j].stair)}`);
}
out.push('', '## Notes and timings', '');
for (const j of jobs) {
  const r = all[j];
  const hid = r.hidden ? `; the page hidden in a run: ${r.hidden.paused ? 'paused' : 'not paused'}, the SDK heard ${r.hidden.sdk.length ? r.hidden.sdk.join(', ') : 'nothing'}` : '';
  out.push(`- ${j}: ${r.seconds ?? '?'} s; ${JSON.stringify(r.timings || {})}; ${(r.notes || []).join('; ')}${hid}${r.error ? '; ' + r.error : ''}`);
}
console.log(out.join('\n'));
