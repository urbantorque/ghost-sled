// Round 12, the m1 lane: reads m1-gates.js's report (mode 'start'). For each mountain: the first gate's place, the row's
// lead (from the frame recorder: the tick the arch tags were first drawn to the tick the gate was met, at 60 ticks a
// second), the sled's speed there, the stills kept at 3, 2.5 and 2 s out (and 1.5 and 1), and the tags' boxes as drawn
// from the row's first frame to the gate: the nearest any box came to each edge of the screen.
//   node scripts/r12/m1-gates-read.mjs <result.json> [...]
import { readFileSync } from 'node:fs';

const NAMES = ['Pinecrest', 'Frostfang', 'Ember', 'Sakura', 'Lanternfall', 'Old Run', 'Gullhaven', 'Gablefall'];
for (const f of process.argv.slice(2)) {
  let j = JSON.parse(readFileSync(f, 'utf8'));
  if (typeof j === 'string') j = JSON.parse(j);
  const W = j.viewport.width;
  const H = j.viewport.height;
  console.log(`\n## ${j.tag} (${W}x${H}${j.touch ? ', touch' : ''})\n`);
  console.log('| Mountain | Gate at | Row up at (m) | Row\'s lead (s) | Speed at the gate (m/s) | Stills 3 / 2.5 / 2 s out | Nearest the edges: left, right, top, bottom (px) |');
  console.log('| --- | --- | --- | --- | --- | --- | --- |');
  for (const L of j.loads) {
    const name = NAMES[L.m] ?? `m${L.m}`;
    if (!L.crossTick) {
      console.log(`| ${name} | not met${L.title && /refused/.test(L.title) ? ' (the server was down)' : ''} | | | | | |`);
      continue;
    }
    const kept = (k) => {
      const s = L.stills.find((x) => !x.drop && (x.keep || '').split(',').includes(k));
      return s ? `${s.file} (${((L.crossTick - s.a.tick) / 60).toFixed(2)} s)` : 'none';
    };
    let l = Infinity, r = Infinity, t = Infinity, b = Infinity;
    for (const e of L.rec) {
      if (!e.rects || e.tick > L.crossTick) continue;
      for (const [x0, y0, x1, y1] of e.rects) {
        l = Math.min(l, x0);
        r = Math.min(r, W - x1);
        t = Math.min(t, y0);
        b = Math.min(b, H - y1);
      }
    }
    console.log(`| ${name} | ${L.gz} m | ${L.rowZ ?? '?'} | ${L.rowLeadS != null ? L.rowLeadS.toFixed(2) : '?'} | ${L.crossV ?? '?'} | ${['3s', '2.5s', '2s'].map(kept).join('; ')} | ${[l, r, t, b].join(', ')} |`);
  }
  const errs = (j.msgs || []).filter((m) => !/localStorage/.test(m.text));
  console.log(`\nConsole: ${errs.length} errors or warnings beyond the down server's pages${errs.length ? ': ' + errs.map((m) => `${m.at} ${m.type} ${m.text.slice(0, 120)}`).join(' / ') : ''}.`);
}
