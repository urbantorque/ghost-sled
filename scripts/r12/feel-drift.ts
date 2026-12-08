// Round 12, milestone 0, the F0 lane: a rider who drifts the corners (notes/r12-f0.md items 5, 6 and 7). The lab's
// pilots and the bot hardly drift (a charged drift let go 0.1 to 0.2 times a run, feel-lab.ts), so the drift's own
// candidates (flatDrift, lowDrift, and airBoost and softCap as they pay a drift) barely touch their rides. The owner
// will drift (the route asks for three corners), so this rides the middling pilot with a drifter's hands laid over it
// (RideOpts.hook, nothing in feellib.ts changed):
//   on the snow, not drifting, steering at three quarters of lock or more, over 18 m/s, with no lip or kicker's top
//   within 20 ticks: the button is held (the drift starts as the sim starts one, sim.ts groundStep);
//   drifting: held while the pilot still steers (a third of lock or more) and the drift has not reached `--tier`
//   (3 by default: it is let go when the corner ends), then let go for 2 ticks.
// The pilot's own presses pass through untouched otherwise. Against the pilot alone (the drift's worth: what drifting
// the corners gains or costs), per variant, over the same seeds. Light per variant; all eight mountains over a minute.
//   npx tsx scripts/r12/feel-drift.ts --variants off,flatDrift,lowDrift [--mountains ...] [--seeds 6] [--tier 3]
import { mkdirSync, writeFileSync } from 'node:fs';
import { MOUNTAINS } from '../../src/sim/mountains';
import { steerOf } from '../../src/sim/input';
import { OUT, feelOf, leavesWithin, med, mean, ride, seedOf, strip } from './feellib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const IDS = opt('mountains', MOUNTAINS.map((m) => m.id).join(',')).split(',');
const SEEDS = +opt('seeds', '6');
const TIER = +opt('tier', '3');
const VARIANTS = opt('variants', 'off').split(',');
const DIR = `${OUT}/drift`;
mkdirSync(DIR, { recursive: true });
const A = 1 << 4;

/** The drifter's hands over the pilot's: a closure per ride. */
function drifter(): (sim: Any, b: number) => number {
  let letGo = 0;
  return (sim, b) => {
    const s = sim.s;
    const st = steerOf(b);
    if (letGo > 0) {
      letGo--;
      return b & ~A;
    }
    if (s.tumble > 0 || !s.grounded) return b;
    if (s.drifting) {
      if (Math.abs(st) >= 1 / 3 && s.driftTier < TIER) return b | A;
      letGo = 1;
      return b & ~A;
    }
    if (Math.abs(st) >= 0.75 && s.speed > 18 && !leavesWithin(sim, 20)) return b | A;
    return b;
  };
}

const rowsAll: Any[] = [];
for (const v of VARIANTS) {
  const feel = feelOf(v);
  const t0 = performance.now();
  const rows: Any[] = [];
  for (const id of IDS) {
    const def = MOUNTAINS.find((m) => m.id === id);
    if (!def) throw new Error(`no mountain ${id}`);
    for (let i = 0; i < SEEDS; i++) {
      const seed = seedOf(i);
      const plain = strip(ride('mid', def, seed, { feel }));
      const d = strip(ride('mid', def, seed, { feel, hook: drifter() }));
      rows.push({ id, seed, plain, drift: d });
    }
  }
  const secs = (performance.now() - t0) / 1000;
  writeFileSync(`${DIR}/${v}-t${TIER}.json`, JSON.stringify({ variant: v, feel, tier: TIER, ids: IDS, seeds: SEEDS, rows, secs }));
  rowsAll.push({ v, rows });
  const both = rows.filter((r) => r.plain.finished && r.drift.finished);
  const per = (fn: (r: Any) => number) => mean(rows.map(fn));
  console.log(
    `${v.padEnd(22)} ${secs.toFixed(0)} s | drifting the corners: ${med(both.map((r) => r.drift.seconds - r.plain.seconds)).toFixed(2)} s (mean ${mean(both.map((r) => r.drift.seconds - r.plain.seconds)).toFixed(2)}; clean ${med(both.map((r) => r.drift.seconds - r.drift.hitCost - (r.plain.seconds - r.plain.hitCost))).toFixed(2)})` +
      ` | a run: begun ${per((r) => r.drift.drifts.begun).toFixed(1)}, reached t1+ ${per((r) => r.drift.drifts.reached[1] + r.drift.drifts.reached[2] + r.drift.drifts.reached[3]).toFixed(1)} t2+ ${per((r) => r.drift.drifts.reached[2] + r.drift.drifts.reached[3]).toFixed(1)} t3 ${per((r) => r.drift.drifts.reached[3]).toFixed(1)}, let go flat ${per((r) => r.drift.drifts.flat).toFixed(1)} lip ${per((r) => r.drift.drifts.lip).toFixed(1)}` +
      ` | pops ${per((r) => r.drift.takeoffs.pop ?? 0).toFixed(1)} (alone ${per((r) => r.plain.takeoffs.pop ?? 0).toFixed(1)}) | air ${(per((r) => r.drift.air) * 100).toFixed(0)}% | ground ${med(rows.map((r) => r.drift.groundMed)).toFixed(1)} s | pay tick ${med(rows.flatMap((r) => r.drift.driftPay)).toFixed(0)} | time ${med(rows.map((r) => r.drift.seconds)).toFixed(1)} s, hits ${per((r) => r.drift.hits).toFixed(1)}`,
  );
}
