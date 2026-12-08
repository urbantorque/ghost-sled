// Round 12, the review behind prompts/round-12-say-less-feel-more.md: what a run holds, second by second, with no
// browser. The game's own bot (src/bot/bot.ts) rides the sim at three skills on three mountains, two rides each; the
// sim's events are counted in 10 s buckets with the mean speed, and each ride's time in the air, falls, drift releases
// and set pieces won and lost are printed. Round 10's rules (no lamplit lines, no field). Node only; a few seconds.
//   npx tsx scripts/playtest/r12-timeline.ts
import { ChaosEvent, Mood } from '../../src/sim/chaos';
import { Sim } from '../../src/sim/sim';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Bot } from '../../src/bot/bot';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const POOL = (1 << 24) - 1;
const GOOD = new Set(['style', 'light', 'skyGate', 'comboBank', 'dash', 'lantern', 'grind']);
const BAD = new Set(['fall', 'bump', 'scrape', 'smash', 'comboLost', 'ward', 'tumble']);

function ride(mi: number, skill: number, k: number) {
  const def = MOUNTAINS[mi];
  const cfg: Any = { seed: def.seed, chaos: { mood: Mood.None, event: ChaosEvent.None, seed: (0x1234 + (9000 + k) * 2654435761) >>> 0 }, sled: 0, charmPool: POOL };
  const sim = new Sim(cfg) as Any;
  const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any) as Any;
  const B = 600; // ticks a bucket (10 s)
  const buckets: { good: number; bad: number; v: number; n: number; air: number; kinds: Record<string, number> }[] = [];
  const counts: Record<string, number> = {};
  let lastGood = 0;
  let longestQuiet = 0;
  let quietOver5 = 0;
  const fallsAt: number[] = [];
  const fallLoss: number[] = [];
  let pending: { tick: number; v: number; z: number } | null = null;
  const vHist: number[] = [];
  let actionHeld = 0;
  let steerBusy = 0;
  while (sim.tick < 400 * 60 && !sim.s.crashed && !(sim.finished && sim.tick >= sim.s.finishTick + 30)) {
    const input = bot.input();
    sim.step(input);
    bot.observe();
    const s = sim.s;
    const b = Math.floor(sim.tick / B);
    const bk = (buckets[b] = buckets[b] || { good: 0, bad: 0, v: 0, n: 0, air: 0, kinds: {} });
    bk.v += s.speed;
    bk.n++;
    if (!s.grounded) bk.air++;
    vHist.push(s.speed);
    if (input & 16) actionHeld++;
    if ((input & 15) !== 4 && (input & 15) !== 0) steerBusy++;
    for (const e of sim.events as Any[]) {
      let key = e.type as string;
      if (e.type === 'land') key = 'land:' + e.quality;
      if (e.type === 'fall' && e.phase !== 'down') continue;
      if (e.type === 'moment') key = 'moment:' + e.phase;
      if (e.type === 'lantern') key = 'lantern:' + e.phase;
      if (e.type === 'dash' && e.phase !== 'start') continue;
      if (e.type === 'drift' && e.phase !== 'release') continue;
      counts[key] = (counts[key] || 0) + 1;
      const good = GOOD.has(e.type) || key === 'land:perfect' || key === 'land:clean' || key === 'moment:won' || key === 'moment:step';
      const bad = BAD.has(e.type) || key === 'land:sketchy' || key === 'moment:lost' || key === 'moment:miss';
      if (good) {
        bk.good++;
        const q = sim.tick - lastGood;
        if (q > longestQuiet) longestQuiet = q;
        if (q > 300) quietOver5++;
        lastGood = sim.tick;
      }
      if (bad) bk.bad++;
      if (good || bad) bk.kinds[key] = (bk.kinds[key] || 0) + 1;
      if (e.type === 'fall') {
        fallsAt.push(Math.round(s.z));
        const pre = vHist[Math.max(0, vHist.length - 30)];
        pending = { tick: sim.tick, v: pre, z: s.z };
      }
    }
    // (A fall's whole cost: from the fall until the sled is back at 90% of the speed it had half a second before it,
    // less the time that distance would have taken at that speed.)
    if (pending && sim.tick - pending.tick > 100 && s.speed >= pending.v * 0.9) {
      const dt = (sim.tick - pending.tick) / 60;
      const would = Math.abs(s.z - pending.z) / Math.max(1, pending.v);
      fallLoss.push(+(dt - would).toFixed(1));
      pending = null;
    }
  }
  const secs = (sim.finished ? sim.s.finishTick : sim.tick) / 60;
  const line = buckets.map((x) => `${String(Math.round(x.v / x.n)).padStart(2)}|${String(x.good).padStart(2)}+${x.bad}-`).join(' ');
  const air = buckets.reduce((a, x) => a + x.air, 0) / sim.tick;
  return { mountain: def.id, skill, finished: !!sim.finished, secs: +secs.toFixed(1), falls: sim.s.falls ?? fallsAt.length, fallsAt, fallLoss, score: sim.s.score ?? null, airShare: +air.toFixed(2), actionHeldShare: +(actionHeld / sim.tick).toFixed(2), longestQuietS: +(longestQuiet / 60).toFixed(1), quietOver5, counts, line };
}

const out: Any[] = [];
for (const mi of [0, 1, 7]) for (const skill of [0.15, 0.45, 0.8]) for (const k of [1, 2]) out.push(ride(mi, skill, k));
for (const r of out) {
  console.log(`\n== ${r.mountain} skill ${r.skill}: ${r.finished ? 'finished' : 'WRECKED'} in ${r.secs} s, falls ${r.falls} (lost ${JSON.stringify(r.fallLoss)} s), air ${r.airShare}, action held ${r.actionHeldShare}, longest stretch with nothing good ${r.longestQuietS} s (${r.quietOver5} over 5 s), score ${r.score}`);
  console.log('   per 10 s: mean speed | good events + bad events -');
  console.log('   ' + r.line);
  console.log('   ' + Object.entries(r.counts).sort((a: Any, b: Any) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
}
