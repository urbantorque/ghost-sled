// Round 11, wave B, the course2 lane: the sound check's table from r11-course2-sound.sh's output (probe.ts renderPieces).
//   node scripts/playtest/r11-course2-soundtable.mjs <sound.json>
// Peaks and loudness in dBFS (loudness: the loudest 400 ms window's RMS). A sting passes when its peak is under the
// shared win's (or loss's) and nothing clips (peak under -1 dBFS); a step when its peak is under the shared steps' loudest;
// a machine when it is silent (under -90 dBFS) 1.5 to 2.5 s after each of its four releases.
import { readFileSync } from 'node:fs';

const raw = readFileSync(process.argv[2], 'utf8');
const outer = JSON.parse(raw.trim().startsWith('"') ? JSON.parse(raw) : raw);
const r = outer.res ?? outer;
if (outer.errors?.length) console.log('console:', outer.errors.join(' | '));
const g = (k) => r[k];
const sharedWon = g('shared.won.peak');
const sharedLost = g('shared.lost.peak');
const stepMax = Math.max(g('shared.step.gates.peak'), g('shared.step.rings.peak'));
console.log(`shared won: peak ${sharedWon}, loud ${g('shared.won.loud')}; shared lost: peak ${sharedLost}, loud ${g('shared.lost.loud')}`);
console.log(`shared steps: gates ${g('shared.step.gates.peak')}/${g('shared.step.gates.loud')}, rings ${g('shared.step.rings.peak')}/${g('shared.step.rings.loud')}`);
console.log('\n| Piece | Won sting peak / loud | Lost sting peak / loud | The win as played (shared + sting) peak / loud | Pass |');
console.log('| --- | --- | --- | --- | --- |');
const keys = [...new Set(Object.keys(r).filter((k) => k.startsWith('sting.')).map((k) => k.split('.')[1]))];
let fails = 0;
for (const k of keys) {
  const wp = g(`sting.${k}.won.peak`);
  const lp = g(`sting.${k}.lost.peak`);
  const ok = wp < sharedWon && lp < sharedLost && g(`decide.${k}.won.peak`) < -1;
  if (!ok) fails++;
  console.log(`| ${k} | ${wp} / ${g(`sting.${k}.won.loud`)} | ${lp} / ${g(`sting.${k}.lost.loud`)} | ${g(`decide.${k}.won.peak`)} / ${g(`decide.${k}.won.loud`)} | ${ok ? 'yes' : 'NO'} |`);
}
console.log('\n| Step | Peak / loud | Pass |');
console.log('| --- | --- | --- |');
for (const k of Object.keys(r).filter((x) => x.startsWith('step.') && x.endsWith('.peak'))) {
  const name = k.slice(5, -5);
  const ok = r[k] <= stepMax + 0.05 && r[k] < -1;
  if (!ok) fails++;
  console.log(`| ${name} | ${r[k]} / ${r[`step.${name}.loud`]} | ${ok ? 'yes' : 'NO'} |`);
}
console.log(`\nThe releases alone, 1.5 to 2.5 s on: the line ${g('machine.none.line.after')}, a crash ${g('machine.none.crash.after')}, a quit ${g('machine.none.quit.after')}`);
console.log('\n| Machine | Held (the second before) | After its decision (its decision alone) | the line | a crash | a quit | Pass |');
console.log('| --- | --- | --- | --- | --- | --- | --- |');
const mk = [...new Set(Object.keys(r).filter((k) => k.startsWith('machine.')).map((k) => k.split('.')[1]))].filter((k) => k !== 'none');
for (const k of mk) {
  const ends = ['decision', 'line', 'crash', 'quit'];
  const after = ends.map((e) => g(`machine.${k}.${e}.after`));
  // (Against the release's own cue alone in the same window: its decision's with no machine before it, and the line's,
  // a crash's and a quit's with none: a machine let go leaves nothing over them.)
  const ctrl = ends.map((e) => (e === 'decision' ? g(`machine.${k}.alone.after`) : g(`machine.none.${e}.after`)));
  const ok = after.every((a, i) => a < -90 || a <= ctrl[i] + 1) && g(`machine.${k}.decision.peak`) < -1;
  if (!ok) fails++;
  console.log(`| ${k} | ${g(`machine.${k}.decision.held`)} | ${after[0]} (${ctrl[0]}) | ${after.slice(1).join(' | ')} | ${ok ? 'yes' : 'NO'} |`);
}
console.log(`\n${fails} not passing`);
