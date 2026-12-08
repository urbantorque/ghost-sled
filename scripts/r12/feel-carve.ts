// Round 12, milestone 0, the F0 lane: carving (notes/r12-f0.md item 7). Does the snow hold the sled long enough to
// carve, and where not? For each mountain and stage: the share of riding time on the snow, the grounded stretches
// (weighted median and how many last 2 s or more: a carve's style needs 1.1 s of hard lock over 16 m/s, sim.ts), what
// ended each stretch (the ground falling away, `lip`; a release, `pop`; a geyser), and the carves paid. The middling
// pilot and the bot at 0.45, four seeds, per variant. Light: about a minute for all eight and three variants.
//   npx tsx scripts/r12/feel-carve.ts --variants off,flatDrift,quietTuck [--mountains ...] [--seeds 4]
import { writeFileSync } from 'node:fs';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';
import { OUT, type PilotName, feelOf, mean, ride, rollOf, seedOf } from './feellib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const IDS = opt('mountains', MOUNTAINS.map((m) => m.id).join(',')).split(',');
const SEEDS = +opt('seeds', '4');
const VARIANTS = opt('variants', 'off').split(',');
const PILOTS: PilotName[] = ['mid', 'bot45'];

const wq = (a: number[], p: number): number => {
  const s = a.filter((v) => v > 0).sort((x, y) => x - y);
  const total = s.reduce((x, y) => x + y, 0);
  let acc = 0;
  for (const v of s) {
    acc += v;
    if (acc >= total * p) return v;
  }
  return NaN;
};

const lines: string[] = [];
const say = (s: string) => {
  lines.push(s);
  console.log(s);
};
const json: Any[] = [];
for (const v of VARIANTS) {
  const feel = feelOf(v);
  say(`\n${v}: by mountain and stage (mid and bot45, ${SEEDS} seeds): ground share, stretch weighted median s, stretches of 2 s+ a stage, ended by lip / pop / geyser (share), carves a stage`);
  for (const id of IDS) {
    const def = MOUNTAINS.find((m) => m.id === id)!;
    const stages: number[] = (new Sim({ seed: def.seed, chaos: rollOf(0), sled: 0 } as Any) as Any).course.stages.map((s: Any) => s.z0);
    const per = stages.map(() => ({ ride: 0, ground: 0, stretches: [] as number[], long: 0, end: { lip: 0, pop: 0, geyser: 0 } as Record<string, number>, carves: 0, n: 0 }));
    for (const pilot of PILOTS)
      for (let i = 0; i < SEEDS; i++) {
        let run = 0;
        let runStage = 0;
        const seen = new Set<number>();
        ride(pilot, def, seedOf(i), {
          feel,
          after: (sim: Any) => {
            const s = sim.s;
            let k = 0;
            while (k + 1 < stages.length && s.z >= stages[k + 1]) k++;
            const c = per[k];
            if (!seen.has(k)) {
              seen.add(k);
              c.n++;
            }
            const riding = s.tumble === 0 && !s.finished && !s.crashed;
            if (riding) c.ride++;
            if (riding && s.grounded) {
              c.ground++;
              if (run === 0) runStage = k;
              run++;
            } else if (run > 0) {
              per[runStage].stretches.push(run / 60);
              if (run >= 120) per[runStage].long++;
              run = 0;
            }
            for (const e of sim.events as Any[]) {
              if (e.type === 'takeoff') c.end[e.kind] = (c.end[e.kind] ?? 0) + 1;
              else if (e.type === 'style' && e.kind === 'carve') c.carves++;
            }
          },
        });
      }
    const rows = per.map((c, k) => {
      const ends = c.end.lip + c.end.pop + c.end.geyser;
      const n = Math.max(1, c.n);
      return { stage: k, ground: c.ground / Math.max(1, c.ride), med: wq(c.stretches, 0.5), long: c.long / n, lip: c.end.lip / Math.max(1, ends), pop: c.end.pop / Math.max(1, ends), geyser: c.end.geyser / Math.max(1, ends), takeoffs: ends / n, carves: c.carves / n };
    });
    json.push({ variant: v, id, stages, rows });
    say(`  ${id.padEnd(12)} ${rows.map((r) => `s${r.stage}: ${(r.ground * 100).toFixed(0)}% ${r.med.toFixed(1)} s, ${r.long.toFixed(1)} long, ${r.takeoffs.toFixed(0)} takeoffs ${(r.lip * 100).toFixed(0)}/${(r.pop * 100).toFixed(0)}/${(r.geyser * 100).toFixed(0)}, carves ${r.carves.toFixed(1)}`).join(' | ')}`);
  }
  const all = json.filter((j) => j.variant === v).flatMap((j) => j.rows);
  say(`  all: ground ${(mean(all.map((r: Any) => r.ground)) * 100).toFixed(0)}%, 2 s+ stretches a stage ${mean(all.map((r: Any) => r.long)).toFixed(1)}, takeoffs ended by a pop ${(mean(all.map((r: Any) => r.pop)) * 100).toFixed(0)}%, carves a stage ${mean(all.map((r: Any) => r.carves)).toFixed(2)}`);
}
writeFileSync(`${OUT}/carve.json`, JSON.stringify(json));
writeFileSync(`${OUT}/carve.txt`, lines.join('\n') + '\n');
