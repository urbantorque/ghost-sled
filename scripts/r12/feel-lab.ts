// Round 12, milestone 0, the F0 lane: the feel lab's sweep (notes/r12-f0.md items 1 and 5). For each mountain and each
// variant (today's rules, `off`, or a set of candidates, `airBoost+softCap`, with the lab's numbers as `softEase=2`):
// every lab pilot (clumsy, novice, mid, expert) and the bot at 0.15, 0.45 and 0.8, alone, over `--seeds` seeds (the
// clumsy pilot `--clumsy`), and the bot across nine skills for the field's spread. One JSON a variant under
// shots/r12/f0/lab/. Over a minute: the heavy slot.
//   npx tsx scripts/r12/feel-lab.ts --variants off,airBoost [--mountains pinecrest] [--seeds 4] [--clumsy 8]
import { mkdirSync, writeFileSync } from 'node:fs';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Bot } from '../../src/bot/bot';
import { Sim } from '../../src/sim/sim';
import { OUT, POOL, type PilotName, type RideOut, WINDOW, feelOf, ride, rollOf, seedOf, strip } from './feellib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const IDS = opt('mountains', MOUNTAINS.map((m) => m.id).join(',')).split(',');
const SEEDS = +opt('seeds', '4');
const CLUMSY = +opt('clumsy', '8');
const VARIANTS = opt('variants', 'off').split(',');
const PILOTS = opt('pilots', 'clumsy,novice,mid,expert,bot15,bot45,bot80').split(',') as PilotName[];
const SPREAD = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95];
const DIR = `${OUT}/lab`;
mkdirSync(DIR, { recursive: true });

/** The bot alone at a skill, to the line (as mech-lab rides the spread): its time, or Infinity. */
function botTime(def: { seed: number }, skill: number, k: number, feel: Any): { seconds: number; finished: boolean; falls: number } {
  const cfg: Any = { seed: def.seed, chaos: rollOf(9000 + k), sled: 0, charmPool: POOL, mech: { lines: true }, ...(WINDOW ? { window: true } : {}) };
  if (feel) cfg.feel = feel;
  const sim = new Sim(cfg) as Any;
  const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: 0, name: 'Lab', style: k % 2 ? 'stunt' : 'racer', charmPool: POOL } as Any) as Any;
  while (sim.tick < 600 * 60 && !sim.s.crashed && !sim.finished) {
    sim.step(bot.input());
    bot.observe();
  }
  return { seconds: (sim.finished ? sim.s.finishTick : sim.tick) / 60, finished: !!sim.finished, falls: sim.s.falls };
}

for (const v of VARIANTS) {
  const feel = feelOf(v);
  const t0 = performance.now();
  const rides: RideOut[] = [];
  const spread: { id: string; skill: number; seconds: number; finished: boolean; falls: number }[] = [];
  for (const id of IDS) {
    const def = MOUNTAINS.find((m) => m.id === id);
    if (!def) throw new Error(`no mountain ${id}`);
    for (const p of PILOTS) {
      const n = p === 'clumsy' ? CLUMSY : SEEDS;
      for (let i = 0; i < n; i++) rides.push(strip(ride(p, def, seedOf(i), { feel })));
    }
    SPREAD.forEach((skill, k) => spread.push({ id, skill, ...botTime(def, skill, k, feel) }));
  }
  const secs = (performance.now() - t0) / 1000;
  writeFileSync(`${DIR}/${v}.json`, JSON.stringify({ variant: v, feel, ids: IDS, seeds: SEEDS, clumsy: CLUMSY, rides, spread, secs }));
  console.log(`${v}: ${rides.length} rides, ${spread.length} bot runs in ${secs.toFixed(0)} s`);
}
