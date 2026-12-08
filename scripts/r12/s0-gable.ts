// Round 12, milestone 0, the s0 lane (notes/r12-s0.md, Gablefall's street): the review's six Gablefall bot rides
// (scripts/playtest/r12-timeline.ts: the game's bot at 0.15, 0.45 and 0.8, rides k = 1 and 2, the same chaos seeds, round
// 10's rules), ridden again with s0-lib.ts's watch, so the review's "nothing for 80 of the last 90 seconds" can be laid
// against where the sled was. Per 10 s: the mean speed, the good events (the review's own set), and the share of the
// bucket on the roofs, on the street's level and neither; the set pieces met and the street's places; each drop.
// Node only; a few seconds.
//   npx tsx scripts/r12/s0-gable.ts [--k 1,2] [--skills 0.15,0.45,0.8]
import { Bot } from '../../src/bot/bot';
import { ChaosEvent, Mood } from '../../src/sim/chaos';
import { MOUNTAINS } from '../../src/sim/mountains';
import { Sim } from '../../src/sim/sim';
import { Watcher } from './s0-lib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const POOL = (1 << 24) - 1;
const GOOD = new Set(['style', 'light', 'skyGate', 'comboBank', 'dash', 'lantern', 'grind']);
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const KS = opt('k', '1,2').split(',').map(Number);
const SKILLS = opt('skills', '0.15,0.45,0.8').split(',').map(Number);

const def = MOUNTAINS.find((m) => m.id === 'gablefall')!;
for (const skill of SKILLS)
  for (const k of KS) {
    const cfg: Any = { seed: def.seed, chaos: { mood: Mood.None, event: ChaosEvent.None, seed: (0x1234 + (9000 + k) * 2654435761) >>> 0 }, sled: 0, charmPool: POOL };
    const sim = new Sim(cfg) as Any;
    const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any) as Any;
    const w = new Watcher(sim, true) as Any;
    const B = 600;
    const bk: { good: number; v: number; n: number; roof: number; street: number; other: number; out: number; z0: number; z1: number; place: Record<string, number> }[] = [];
    while (sim.tick < 400 * 60 && !sim.s.crashed && !(sim.finished && sim.tick >= sim.s.finishTick + 30)) {
      sim.step(bot.input());
      bot.observe();
      w.after();
      const s = sim.s;
      const b = Math.floor(sim.tick / B);
      const x = (bk[b] = bk[b] || { good: 0, v: 0, n: 0, roof: 0, street: 0, other: 0, out: 0, z0: s.z, z1: s.z, place: {} });
      x.v += s.speed;
      x.n++;
      x.z1 = s.z;
      const inStreet = sim.course.streetAt(s.z) !== null;
      const pk = (w.place as { key: string; z0: number; z1: number }[]).find((q) => s.z >= q.z0 && s.z < q.z1);
      const name = pk ? pk.key : inStreet ? 'street' : 'open';
      x.place[name] = (x.place[name] ?? 0) + 1;
      const st = w.state as string;
      if (!inStreet) x.out++;
      else if (st === 'roof') x.roof++;
      else if (st === 'street') x.street++;
      else x.other++;
      for (const e of sim.events as Any[]) {
        let key = e.type as string;
        if (e.type === 'land') key = 'land:' + e.quality;
        if (e.type === 'moment') key = 'moment:' + e.phase;
        if (e.type === 'drift' && e.phase !== 'release') continue;
        if (e.type === 'dash' && e.phase !== 'start') continue;
        const good = GOOD.has(e.type) || key === 'land:perfect' || key === 'land:clean' || key === 'moment:won' || key === 'moment:step';
        if (!good) continue;
        x.good++;
      }
    }
    w.finish();
    w.closeStreet();
    const secs = (sim.finished ? sim.s.finishTick : sim.tick) / 60;
    console.log(`\n== gablefall bot ${skill} k${k}: ${sim.finished ? 'finished' : 'WRECKED'} in ${secs.toFixed(1)} s; longest with nothing good ${w.quiet.s.toFixed(1)} s from ${w.quiet.z0.toFixed(0)} to ${w.quiet.z1.toFixed(0)} m at ${w.quiet.v.toFixed(1)} m/s`);
    console.log('   10 s: mean speed | good | roofs/street/neither/outside the street (share of the bucket) | metres | where');
    bk.forEach((x, i) => {
      const f = (n: number): string => String(Math.round((100 * n) / x.n)).padStart(3);
      const where = Object.entries(x.place).sort((a, b) => b[1] - a[1]).map(([k2, v]) => `${k2} ${Math.round((100 * v) / x.n)}%`).join(', ');
      console.log(`   ${String(i * 10).padStart(3)} s  ${String(Math.round(x.v / x.n)).padStart(2)} m/s | ${String(x.good).padStart(2)} | ${f(x.roof)} ${f(x.street)} ${f(x.other)} ${f(x.out)} | ${x.z0.toFixed(0).padStart(4)}-${x.z1.toFixed(0).padStart(4)} | ${where}`);
    });
    const st = w.street;
    console.log(`   street: roofs ${st.roofS.toFixed(1)} s, street ${st.streetS.toFixed(1)} s, neither ${st.otherS.toFixed(1)} s; drops ${st.drops.length}: ${st.drops.map((d: Any) => `${d.z.toFixed(0)} m ${d.place} back ${d.back < 0 ? 'never' : d.back.toFixed(1) + ' s'}`).join('; ')}`);
    console.log(`   pieces: ${w.pieces.map((p: Any) => `${p.key} ${p.outcome} ${p.label}`).join(' | ')}`);
  }
