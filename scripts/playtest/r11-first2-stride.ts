// Round 11, first2 (item 7): does Long Stride fight run 1's crouch lesson? A save's first run offers Long Stride and Owl's
// Breath (game/charmpool.ts FIRST_RUN_POOL, the middle arch empty). Long Stride steers at 60% while crouched (sim.ts), on
// the run that teaches "Hold to crouch / Crouching is faster". This rides Pinecrest's first run with the game's own bot at
// the capture pilot's skill (0.15, as r11-teach1-capture.js rides run 1), the same seeds three ways: through Long Stride's
// arch, through Owl's Breath's, and through the empty middle, and counts what a new player feels of it: hard hits (bumps),
// the lantern's saves, the falls, the time, and how long it rode crouched while turning.
//   npx tsx scripts/playtest/r11-first2-stride.ts [runs]
import { writeFileSync } from 'node:fs';
import { ChaosEvent, Mood } from '../../src/sim/chaos';
import { CHARM } from '../../src/sim/charms';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';
import { Bot } from '../../src/bot/bot';
import { FIRST_RUN_POOL } from '../../src/game/charmpool';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const OUT = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/first2/stride.json';
const N = Number(process.argv[2] ?? 40);
const pine = MOUNTAINS.find((m) => m.id === 'pinecrest')!;

type Arm = 'stride' | 'owl' | 'none';
// (tuck: a new player told "Crouching is faster" holds the button on the snow from 3 s in, as the lesson asks, and lets
// go only where the bot would, to jump: the bot's own hands on the stick.)
function ride(k: number, arm: Arm, skill: number, tuck: boolean): Any {
  const chaos = { mood: Mood.None, event: ChaosEvent.None, seed: (0x5eed + k * 2654435761) >>> 0 };
  const sim = new Sim({ seed: pine.seed, chaos, sled: 0, charmPool: FIRST_RUN_POOL, charmGates: 1, firstRun: true, mech: { lines: false } }) as Any;
  const bot = new Bot(sim, { skill, seed: (4101 + k * 17) >>> 0, sled: 0, name: 'pilot' }) as Any;
  const g = sim.charmGates[0];
  const lane = arm === 'none' ? 1 : g.offers.indexOf(arm === 'stride' ? CHARM.stride : CHARM.owl);
  if (lane < 0) return null;
  bot.lanes[0] = lane;
  let bumps = 0;
  let bumpsCrouched = 0;
  let crouchTurn = 0;
  let crouch = 0;
  let afterGate = 0;
  while (sim.tick < 300 * 60 && !sim.s.crashed && !(sim.finished && sim.tick >= sim.s.finishTick + 30)) {
    let input = bot.input();
    if (tuck && sim.tick > 180 && sim.s.grounded && sim.s.tumble === 0) input |= 16;
    const action = (input & 16) !== 0;
    sim.step(input);
    bot.observe();
    const past = sim.s.z > g.z && !sim.finished;
    if (past) afterGate++;
    if (past && action && sim.s.grounded) {
      crouch++;
      if (Math.abs(sim.s.steer) >= 0.3) crouchTurn++;
    }
    for (const e of sim.events) {
      if (e.type === 'bump' && past) {
        bumps++;
        if (action) bumpsCrouched++;
      }
    }
  }
  return { k, arm, tuck, lane, took: g.pick, finished: !!sim.finished, crashed: !!sim.s.crashed, seconds: (sim.finished ? sim.s.finishTick : sim.tick) / 60, falls: sim.s.falls, wards: sim.stats.wards, bumps, bumpsCrouched, crouchS: crouch / 60, crouchTurnS: crouchTurn / 60, afterGateS: afterGate / 60 };
}

const rows: Any[] = [];
for (const tuck of [false, true]) {
  for (const skill of [0.15, 0.25]) {
    for (let k = 0; k < N; k++) {
      for (const arm of ['stride', 'owl', 'none'] as Arm[]) {
        const r = ride(k, arm, skill, tuck);
        // (Only rides that took the arch they rode for: a few drift back to the middle.)
        if (r && (arm === 'none' || r.took >= 0)) rows.push({ skill, ...r });
      }
    }
  }
}
const mean = (a: number[]): number => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const out: Any = { n: N, rows, summary: {} };
for (const tuck of [false, true]) for (const skill of [0.15, 0.25]) {
  for (const arm of ['stride', 'owl', 'none'] as Arm[]) {
    const rs = rows.filter((r) => r.skill === skill && r.arm === arm && r.tuck === tuck);
    const pick = (f: (r: Any) => number): number => +mean(rs.map(f)).toFixed(2);
    out.summary[`${tuck ? 'tuck' : 'bot'} ${skill} ${arm}`] = {
      runs: rs.length,
      took: [...new Set(rs.map((r) => r.took))],
      finished: rs.filter((r) => r.finished).length,
      crashed: rs.filter((r) => r.crashed).length,
      seconds: pick((r) => r.seconds),
      falls: pick((r) => r.falls),
      wards: pick((r) => r.wards),
      hits: pick((r) => r.falls + r.wards),
      bumps: pick((r) => r.bumps),
      bumpsCrouched: pick((r) => r.bumpsCrouched),
      crouchS: pick((r) => r.crouchS),
      crouchTurnS: pick((r) => r.crouchTurnS),
    };
  }
}
writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.summary, null, 1));
