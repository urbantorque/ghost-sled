// Round 10, the sizes lane: every screen's faults at every size, from the raw JSON of r10-sizes.js and r10-play.js
// (r10-sizes.sh writes them to <out>/raw/). A fault is what the brief's bar names: words cut off, words overlapping,
// words that leave their box, type under 12 px, a control under 44 px where touch is on, two controls crossing, a
// control within 8 px of the screen's edge where touch is on, the primary out of view, and Backspace not closing a
// surface. It prints one table a form (a row a screen) and, with --json, keeps every fault's detail.
//   node scripts/playtest/r10-sizes-table.mjs <out folder> [--json faults.json] [--md table.md]
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const flag = (k) => (args.indexOf(k) >= 0 ? args[args.indexOf(k) + 1] : null);
const dir = args.find((a, i) => !a.startsWith('--') && !['--json', '--md'].includes(args[i - 1]));
const raw = join(dir, 'raw');
const TOUCH = new Set(['cg800', 'cg1080', 'phone', 'land844', 'land740']);
const ORDER = ['cg907', 'cg821', 'cg800', 'cg1080', 'cg1920', 'desk', 'phone', 'land844', 'land740'];

const jobs = [];
for (const f of readdirSync(raw).filter((f) => f.endsWith('.json'))) {
  const txt = readFileSync(join(raw, f), 'utf8');
  const at = txt.indexOf('{');
  if (at < 0) continue;
  try {
    const q = txt.indexOf('"');
    let j = q >= 0 && q < at ? JSON.parse(txt.slice(q).trim()) : JSON.parse(txt.slice(at));
    if (typeof j === 'string') j = JSON.parse(j);
    jobs.push({ file: f, ...j });
  } catch (e) {
    console.log(`(skipped ${f}: ${String(e).slice(0, 80)})`);
  }
}

const out = { forms: {} };
const lines = [];
const say = (s = '') => {
  lines.push(s);
  console.log(s);
};
const short = (s, n = 26) => String(s).replace(/\s+/g, ' ').slice(0, n);
for (const form of ORDER) {
  const js = jobs.filter((j) => j.tag === form);
  if (!js.length) continue;
  const touch = TOUCH.has(form);
  const rows = [];
  for (const j of js) {
    for (const [name, a] of Object.entries(j.screens || {})) {
      if (!a || a.error) continue;
      const f = {
        cut: (a.cut || []).map((x) => short(x[0])),
        overlap: [...(a.overlaps || []).map((x) => `${short(x[0], 18)} / ${short(x[1], 18)}`), ...(a.ctlOverText || []).map((x) => `${short(x[0], 18)} over "${short(x[1], 18)}"`), ...(a.logoHits || []).map((x) => `${short(x[0], 18)} over the logo`)],
        // (The touch lantern's word stands under its round button by design: ART.md 10, the hud lane.)
        spill: (a.spills || []).filter((x) => x[1] !== 'gs-lantern').map((x) => `${short(x[0], 20)} (${x[2]} px out of ${x[1]})`),
        small: [...new Set((a.small || []).map((x) => `${short(x[0], 18)} ${x[1]}`))],
        targets: touch ? (a.smallTargets || []).map((x) => `${short(x[0], 18)} ${x[1]}x${x[2]}`) : [],
        crossing: (a.ctlOverlaps || []).map((x) => `${short(x[0], 16)} / ${short(x[1], 16)}`),
        // (A control half under a scroller's fold at the sheet's foot is the fold, not a control at the edge.)
        edge: touch ? (a.controls || []).filter((x) => x.inView && x.kept >= 0.97 && x.gaps && Math.min(...x.gaps) < 8).map((x) => `${short(x.name || x.fk, 16)} ${Math.min(...x.gaps)} px`) : [],
        primary: (a.primary || []).some((p) => p.inView === false) ? ['out of view'] : [],
      };
      const n = Object.values(f).reduce((s, v) => s + v.length, 0);
      rows.push({ screen: name, job: j.file, words: a.words, bottomGap: a.bottomGap, n, ...f });
    }
  }
  // (Backspace on the pause card and in a run does nothing by design: P and the pause button do those.)
  const keys = js.flatMap((j) => (j.keys || []).filter((k) => k.key === 'Backspace' && !['pause', 'run'].includes(k.surface)));
  const keyFails = keys.filter((k) => k.closed === false);
  const errors = js.reduce((s, j) => s + (j.errors || []).length, 0);
  out.forms[form] = { rows, keys, keyFails, errors };
  const faulty = rows.filter((r) => r.n);
  say(`\n## ${form}${touch ? ' (touch)' : ''}: ${rows.length} screens, ${faulty.length} with faults; Backspace closed ${keys.length - keyFails.length} of ${keys.length} surfaces; console errors ${errors}`);
  if (keyFails.length) say(`Backspace did not close: ${keyFails.map((k) => `${k.surface} (${k.before})`).join(', ')}`);
  say('');
  say('| Screen | Cut | Overlap | Out of its box | Under 12 px | Under 44 px (touch) | Controls crossing | At the edge (touch) | Bottom gap |');
  say('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const r of rows.sort((a, b) => a.screen.localeCompare(b.screen))) {
    const cell = (v) => (v.length ? `${v.length}: ${v.slice(0, 3).join('; ')}${v.length > 3 ? '; ...' : ''}` : '');
    say(`| ${r.screen} | ${cell(r.cut)} | ${cell(r.overlap)} | ${cell(r.spill)} | ${cell(r.small)} | ${cell(r.targets)} | ${cell(r.crossing)} | ${cell(r.edge)} | ${r.bottomGap ?? ''} |`);
  }
}
const md = flag('--md');
if (md) writeFileSync(md, lines.join('\n') + '\n');
const js = flag('--json');
if (js) writeFileSync(js, JSON.stringify(out, null, 1));
