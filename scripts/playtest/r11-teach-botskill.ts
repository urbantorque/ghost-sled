// Round 11, teach0: how a Bot of a new player's skill meets the lantern on Pinecrest's first run, never boosting
// (a player not yet taught E): when each cell lights, when the wards come, the charm gate, the combos banked.
//   npx tsx scripts/playtest/r11-teach-botskill.ts
import { Sim } from '../../src/sim/sim';
import { Bot } from '../../src/bot/bot';
import { MOUNTAINS } from '../../src/sim/mountains';
import { rollChaos } from '../../src/sim/chaos';
import { STARTER_POOL } from '../../src/sim/charms';
import { SPIRIT_BIT } from '../../src/sim/input';

const pine = MOUNTAINS[0];
const sec = (t: number): number => Math.round(t / 6) / 10;
for (const skill of [0.1, 0.2, 0.3]) {
  for (const seed of [11, 12, 13, 14]) {
    const chaos = rollChaos(pine.seed, 0);
    const sim = new Sim({ seed: pine.seed, chaos, sled: 0, charmPool: STARTER_POOL, firstRun: true });
    const bot = new Bot(sim, { skill, seed, sled: 0, name: 'probe' });
    const lit: number[] = [], wards: number[] = [], charm: number[] = [], banks: Array<[number, number]> = [];
    let fromLights = 0, fromSkill = 0;
    while (sim.tick < 60 * 60 * 4 && !sim.s.crashed && !sim.finished) {
      sim.step(bot.input() & ~SPIRIT_BIT);
      bot.observe();
      for (const e of sim.events) {
        if (e.type === 'lantern') lit.push(sec(sim.tick));
        if (e.type === 'ward') wards.push(sec(sim.tick));
        if (e.type === 'charm') charm.push(sec(sim.tick));
        if (e.type === 'comboBank') banks.push([sec(sim.tick), (e as { points: number }).points]);
      }
    }
    fromLights = Math.round(sim.stats.lit - sim.stats.litBySkill);
    fromSkill = Math.round(sim.stats.litBySkill);
    console.log(JSON.stringify({ skill, seed, end: sec(sim.tick), lit, wards, charm, fromLights, fromSkill, banks: banks.length, firstBank: banks[0], bigBank: Math.max(...banks.map((b) => b[1])) }));
  }
}
