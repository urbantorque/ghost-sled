// Round 11, teach0: a capture of runs 1 to 6 (r11-teach-capture.js) read for the notes: run by run, every lesson,
// card and teaching line as it showed, the lantern's state as the HUD drew it, and the sim's moments that teach (a cell
// lit, a ward, a boost, a charm taken, a fall), each with its time; and the counts the brief's bars ask about (each
// ward and whether its line showed, two lessons at once, the first boost's distance from its lesson).
//   node scripts/playtest/r11-teach-digest.mjs <capture.json>
import fs from 'node:fs';

let cap = JSON.parse(fs.readFileSync(process.argv[2], 'utf8').trim());
if (typeof cap === 'string') cap = JSON.parse(cap);
const rows = cap.timeline || [];
// (As the board does: rows before a run's pilot carry the run before's number; see r11-teach-board.mjs.)
{
  let idx = 0;
  for (const r of rows) {
    if (r.d && r.d.phase === 'run') idx++;
    if (idx > 0 && r.run === idx - 1) {
      r.run = idx;
      r.t = 0;
    }
  }
}
const ev = cap.events || [];
const out = [];
const f1 = (t) => (t === undefined ? '?' : Number(t).toFixed(1));
const summary = [];
for (const R of cap.runs) {
  const n = R.n;
  const mine = rows.filter((r) => r.run === n);
  const evs = ev.filter((e) => e.run === n);
  out.push(`### Run ${n}: ${R.info ? `${R.info.mountain}${R.info.firstRun ? ' (first run)' : ''}, ${R.info.gates} charm gate(s)` : ''}, ridden ${R.rideS} s, ${R.endPhase ?? ''}${R.note ? ` (${R.note})` : ''}`);
  out.push('');
  const items = [];
  let lastLan = '';
  for (const r of mine) {
    const d = r.d || {};
    if (d.lesson) items.push([r.t, `lesson "${d.lesson}"`]);
    if (d.ring) items.push([r.t, `thumb rings "${d.ring}"`]);
    if (d.card) items.push([r.t, `card "${d.card}"`]);
    if (d.callout && /saved|Combo|charm|Ride through|Wipeout|falls? left|lit|Lantern|wake|landing|Light|stolen/i.test(d.callout)) items.push([r.t, `callout "${d.callout}"`]);
    if (d.combo !== undefined && d.combo && !mine.some((x) => x !== r && x.t < r.t && x.d && x.d.combo)) items.push([r.t, `the combo first shows "${d.combo}"`]);
    if (d.lantern !== undefined) {
      const st = (d.lantern || 'off').replace(/^.*\[/, '[');
      if (st !== lastLan) items.push([r.t, `lantern ${d.lantern ? `"${d.lantern}"` : 'off the HUD'}`]);
      lastLan = st;
    }
  }
  for (const e of evs) {
    if (e.type === 'lit') items.push([e.t, `(sim) cell ${e.cells} lit`]);
    if (e.type === 'ward') items.push([e.t, `(sim) WARD (${e.cause}), ${e.cells} cell(s) left`]);
    if (e.type === 'boost') items.push([e.t, `(sim) boost, ${e.cells} cell(s) left`]);
    if (e.type === 'charm') items.push([e.t, `(sim) charm taken at gate ${e.gate} (id ${e.id})`]);
    if (e.type === 'fall') items.push([e.t, `(sim) fall (${e.cause}), ${e.left} get-ups`]);
    if (e.type === 'wreck') items.push([e.t, `(sim) WRECK (${e.cause})`]);
    if (e.type === 'comboLost') items.push([e.t, `(sim) combo lost (${e.points})`]);
    if (e.type === 'setpiece') items.push([e.t, `(sim) set piece ${e.index} ${e.phase}`]);
  }
  const banks = evs.filter((e) => e.type === 'comboBank');
  if (banks.length) items.push([banks[0].t, `(sim) first combo banked (${banks[0].points}, x${banks[0].mult}); ${banks.length} banked this run`]);
  items.sort((a, b) => a[0] - b[0]);
  for (const [t, s] of items) out.push(`- ${f1(t)} s: ${s}`);
  // The ward's line: did "Your lantern saved you" show within 2.5 s of each ward?
  const wards = evs.filter((e) => e.type === 'ward');
  const said = mine.filter((r) => r.d && r.d.callout && /saved you/.test(r.d.callout)).map((r) => r.t);
  const wardSaid = wards.map((w) => said.some((t) => t >= w.t - 0.3 && t <= w.t + 2.5));
  // Two lessons on screen at once (a lesson unit with two pills).
  const twoAt = mine.filter((r) => r.d && r.d.lesson && r.d.lesson.includes(' | ')).map((r) => `${f1(r.t)} s "${r.d.lesson}"`);
  out.push('');
  out.push(`Wards ${wards.length}, said on screen ${wardSaid.filter(Boolean).length}. Two lessons at once: ${twoAt.length ? twoAt.join('; ') : 'none'}.`);
  out.push(`Results: ${R.resultsWords ?? ''}`);
  out.push(`Pressed after: ${R.next ?? ''}`);
  out.push('');
  summary.push({ n, wards: wards.length, wardSaid: wardSaid.filter(Boolean).length, lit: evs.filter((e) => e.type === 'lit').length, boosts: evs.filter((e) => e.type === 'boost').length, charms: evs.filter((e) => e.type === 'charm').length, falls: evs.filter((e) => e.type === 'fall').length, banks: banks.length, twoLessons: twoAt.length });
}
out.push('| Run | Cells lit | Boosts | Wards (said) | Falls | Charms taken | Combos banked | Two lessons at once |');
out.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
for (const s of summary) out.push(`| ${s.n} | ${s.lit} | ${s.boosts} | ${s.wards} (${s.wardSaid}) | ${s.falls} | ${s.charms} | ${s.banks} | ${s.twoLessons} |`);
out.push('');
out.push(`Console errors: ${(cap.errors || []).length}; notes: ${(cap.notes || []).join('; ') || 'none'}; save at the end: ${JSON.stringify(cap.save || {})}`);
console.log(out.join('\n'));
