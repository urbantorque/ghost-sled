// Round 12, milestone 0, the F0 lane: the worth table (notes/r12-f0.md item 6; the brief's section 2 bar: every verb at
// least 0.3 s where the course offers it). The middling pilot (labpilots.ts trickster 'mid', with its own spender)
// races a field laid from the mountain's bundled pool round its own time (feellib.ts fieldAround, as the game lays
// one), so the draft is there to be had. Each seed rides once whole and once with each verb taken away (feellib.ts
// says how each is taken), the same seed, mountain and field; a verb's worth is the paired difference in finish time.
// Only pairs where both finish count. Two figures: the whole difference, and the clean one (each ride's time less what
// its hits cost by the timeline's method, feellib.ts hitCost: a lab pilot that hits a rock with a verb taken would
// often have missed it on another line, and those hits swamp a verb's own worth over a two-minute run). Beside each
// verb, how often the whole ride used it (where the course offers it).
//   npx tsx scripts/r12/feel-worth.ts --variants off,airBoost+softCap [--mountains ...] [--seeds 6] [--pilot mid|bot45]
import { mkdirSync, writeFileSync } from 'node:fs';
import { MOUNTAINS } from '../../src/sim/mountains';
import { type GTrack, OUT, type PilotName, TAKES, type Take, feelOf, fieldAround, med, mean, poolTracks, ride, seedOf, strip } from './feellib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const IDS = opt('mountains', MOUNTAINS.map((m) => m.id).join(',')).split(',');
const SEEDS = +opt('seeds', '6');
const VARIANTS = opt('variants', 'off').split(',');
const TK = opt('takes', TAKES.join(',')).split(',') as Take[];
const PILOT = opt('pilot', 'mid') as PilotName;
const DIR = `${OUT}/worth`;
mkdirSync(DIR, { recursive: true });

/** How often a whole ride used each verb (the course offering it, and the pilot taking it). */
function uses(r: Any): Record<string, number> {
  return {
    boost: r.dashes,
    draft: r.draftTicks / 60,
    tuck: NaN,
    drift: r.drifts.begun,
    drift1: r.drifts.paid[2] + r.drifts.paid[3],
    drift2: r.drifts.paid[3],
    pop: r.takeoffs.pop ?? 0,
    perfect: r.perfects,
    carve: NaN,
    wall: NaN,
  };
}

const fields = new Map<string, GTrack[]>();
for (const v of VARIANTS) {
  const feel = feelOf(v);
  const t0 = performance.now();
  const out: Any[] = [];
  for (const id of IDS) {
    const def = MOUNTAINS.find((m) => m.id === id);
    if (!def) throw new Error(`no mountain ${id}`);
    // The field: laid round today's middling time (two rides alone), the same for every variant so a candidate's
    // field is today's field.
    if (!fields.has(id)) {
      const anchor = med([0, 1].map((i) => ride(PILOT, def, seedOf(i)).seconds));
      fields.set(id, fieldAround(poolTracks(id), anchor));
    }
    const field = fields.get(id)!;
    for (let i = 0; i < SEEDS; i++) {
      const seed = seedOf(i);
      // (Counting a verb that has no event: the tuck's ticks, the carve's and the wall ride's style.)
      let tuckTicks = 0;
      let carves = 0;
      let walls = 0;
      const base = ride(PILOT, def, seed, {
        feel,
        field,
        after: (sim) => {
          const s = sim.s;
          if (s.grounded && s.action && !s.drifting && Math.abs(s.steer) < 0.3) tuckTicks++;
          for (const e of sim.events as Any[])
            if (e.type === 'style') {
              if (e.kind === 'carve') carves++;
              else if (e.kind === 'wallRide') walls++;
            }
        },
      });
      const u = uses(base);
      u.tuck = tuckTicks / 60;
      u.carve = carves;
      u.wall = walls;
      const row: Any = { id, seed, base: strip(base), uses: u, worth: {}, clean: {} };
      for (const take of TK) {
        const r = ride(PILOT, def, seed, { feel, field, take });
        row.worth[take] = base.finished && r.finished ? r.seconds - base.seconds : NaN;
        row.clean[take] = base.finished && r.finished ? r.seconds - r.hitCost - (base.seconds - base.hitCost) : NaN;
        row[`place_${take}`] = r.place;
      }
      out.push(row);
    }
  }
  const secs = (performance.now() - t0) / 1000;
  writeFileSync(`${DIR}/${PILOT}-${v}.json`, JSON.stringify({ pilot: PILOT, variant: v, feel, ids: IDS, seeds: SEEDS, rows: out, secs }));
  console.log(`\n${v}: ${out.length} seeds x ${TK.length + 1} rides in ${secs.toFixed(0)} s`);
  for (const k of ['clean', 'worth']) {
    console.log(`  ${k === 'clean' ? 'clean (hits taken out)' : 'whole'}: median paired s by mountain, all (mean)`);
    for (const take of TK) {
      const cells = IDS.map((id) => med(out.filter((r) => r.id === id).map((r) => r[k][take])));
      const all = out.map((r) => r[k][take]).filter((x: number) => Number.isFinite(x));
      console.log(`  ${take.padEnd(8)} ${cells.map((c) => (Number.isFinite(c) ? c.toFixed(2) : '-').padStart(10)).join('')}  ${med(all).toFixed(2)} (${mean(all).toFixed(2)})`);
    }
  }
  console.log(`  uses     ${IDS.map((id) => id.slice(0, 9).padStart(10)).join('')}`);
  for (const take of TK) {
    const cells = IDS.map((id) => mean(out.filter((r) => r.id === id).map((r) => r.uses[take])));
    console.log(`  ${take.padEnd(8)} ${cells.map((c) => (Number.isFinite(c) ? c.toFixed(1) : '-').padStart(10)).join('')}`);
  }
}
