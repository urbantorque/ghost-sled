// Round 12, m1b: race words against the place, from the count's own log (q3's check, `notes/r12-q3.md` "Race words",
// made again here: q3's tally scripts were in its scratchpad). A race word is a place step's words on the callout line
// ("Juno Vale passed you", "You passed Old Wren", "You took the lead", "2 riders passed you"); shown is each set of words
// put up, a relabel's new words too. A word is against the place when:
//   - its direction disagrees with the place's last step before it (within 2.5 s): "passed you" on a step up, "You
//     passed" on a step down;
//   - "You took the lead" stands while the place is not 1st;
//   - it still stands 0.3 s after a later place step that did not replace it (a stale word beside a later place).
// The shortest life of a step's words before a relabel or a later step took them is printed (q3's "flash", s2).
//   node scripts/r12/m1b-race.mjs <report.json> [...] [--list]
import { readReport, runsOf } from './q0-count-digest.mjs';

const args = process.argv.slice(2);
const list = args.includes('--list');
// (Round 12, q4: "The crash slowed you" is a step down's words too, put in place of "... passed you" after a save;
// without it, a relabel to it reads as the old words still standing.)
const RACE = /passed you$|^You passed |^You took the lead$|^The crash slowed you$/;
for (const f of args.filter((a) => !a.startsWith('--'))) {
  const R = readReport(f);
  console.log(`\n${f}`);
  for (const [run, ev] of Object.entries(runsOf(R.events))) {
    const steps = ev.filter((e) => e.e === 'p' && e.was !== '' && e.was !== undefined).map((e) => ({ t: e.t, p: Number(e.p), was: Number(e.was) }));
    const words = [];
    const open = new Map();
    for (const e of ev) {
      if (e.e === 'g' && open.has(e.id)) {
        open.get(e.id).end = e.t;
        open.delete(e.id);
      }
      if (e.e !== 'n' || e.k !== 'callout' || !RACE.test((e.x || '').trim())) continue;
      const before = open.get(e.id);
      if (before) {
        before.end = e.t;
        before.relabelled = true;
      }
      const w = { t: e.t, x: e.x.trim(), id: e.id, end: null, relabel: !!before };
      open.set(e.id, w);
      words.push(w);
    }
    const endT = ev.length ? ev[ev.length - 1].t : 0;
    let against = 0;
    const out = [];
    for (const w of words) {
      const end = w.end ?? endT;
      const why = [];
      const last = [...steps].reverse().find((s) => s.t <= w.t + 0.05 && w.t - s.t <= 2.5);
      if (last) {
        if (/passed you$|^The crash slowed you$/.test(w.x) && last.p < last.was) why.push(`"${w.x}" on a step up (${last.was} to ${last.p} at ${last.t.toFixed(2)})`);
        if (/^You passed /.test(w.x) && last.p > last.was) why.push(`"You passed" on a step down (${last.was} to ${last.p} at ${last.t.toFixed(2)})`);
      }
      const placeAt = (t) => { const s = [...steps].reverse().find((x) => x.t <= t); return s ? s.p : null; };
      if (w.x === 'You took the lead' && placeAt(w.t + 0.3) !== 1) why.push(`the lead beside ${placeAt(w.t + 0.3)}`);
      const later = steps.find((s) => s.t > w.t + 0.05 && s.t < end - 0.3);
      if (later) why.push(`stood ${(end - later.t).toFixed(2)} s past a later step (${later.was} to ${later.p} at ${later.t.toFixed(2)})`);
      if (why.length) against++;
      out.push(`${w.t.toFixed(2)} to ${end.toFixed(2)} (${(end - w.t).toFixed(2)} s)${w.relabel ? ' relabel' : ''}${w.relabelled ? ' [relabelled]' : ''}: ${w.x}${why.length ? '  AGAINST: ' + why.join('; ') : ''}`);
    }
    const flashes = words.filter((w) => w.relabelled).map((w) => (w.end - w.t));
    console.log(`run ${run}: ${words.length} race words shown (${words.filter((w) => w.relabel).length} relabels), ${against} against the place; place steps ${steps.length}${flashes.length ? `; relabelled after ${flashes.map((x) => x.toFixed(2)).join(', ')} s` : ''}`);
    if (list) for (const l of out) console.log('   ' + l);
  }
}
