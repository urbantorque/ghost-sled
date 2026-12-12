// Round 12, f3 (notes/r12-f3.md, "The lines and the street"): the lamplit lines on Gablefall and the Old Run inside the
// window, as the lab's pilots and the game's bot ride them, and where those riders go where a line could stand.
//
//   npx tsx scripts/r12/f3-lines.ts [--seeds 8] [--mountains gablefall,oldrun] [--out <file.json>] [--off] [--glaze-u a,b,c,d,e]
//
// Every ride is a window run from run 2 (round 11's rules and lines, bit 30): the bot at 0.15, 0.45 and 0.8 (the
// 'racer' style f2-lines-probe.ts rides, the same seeds) and the lab's pilots (feellib.ts: the novice, the mid and the
// expert, which ride their own line and never aim for a lamp). Per line (its ground and its first lamp): rides it stood
// on, met (a first lamp taken), lit, put out and why. --off takes the bot's line-riding away (its lampAim made to give
// none), as f2's probe did for its before.
//
// Where the riders go:
//   Gablefall  each tick on the street's level (grounded under 1 m over it, s0-lib.ts's measure) in 10 m bins from the
//              end of Market Day to the start of the Washing Lines, and each ride's longest stretch there with no good
//              event (s0-lib.ts's GOOD, and a lamp taken counted too);
//   Old Run    across the glaze's bend each metre, how far up its outside wall each rider is (oldrun.ts wallU: 0 the
//              floor's edge, 1 the lip), grounded riders only.
process.env.FEEL_WINDOW = '1';
import { writeFileSync } from 'node:fs';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const SEEDS = +opt('seeds', '8');
const IDS = opt('mountains', 'gablefall,oldrun').split(',');
const OUTF = opt('out', '');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const main = async (): Promise<void> => {
  const { Bot } = await import('../../src/bot/bot');
  const { MOUNTAINS } = await import('../../src/sim/mountains');
  const { Sim } = await import('../../src/sim/sim');
  const { momentPlays } = await import('../../src/sim/moments');
  const { turnsOf, wallU } = await import('../../src/sim/oldrun');
  const { ride } = await import('./feellib');
  if (argv.includes('--off')) (Bot.prototype as Any).lampAim = () => null;
  // (--glaze-u a,b,c,d,e: the Old Run's window glaze lamps at these heights up the wall, for a lamp moved off a spark.)
  if (opt('glaze-u', '')) {
    const { GLAZE_W_U } = await import('../../src/sim/mech');
    opt('glaze-u', '').split(',').forEach((v, i) => ((GLAZE_W_U as number[])[i] = +v));
  }
  const POOL = (1 << 24) - 1;
  const GOOD = new Set(['style', 'light', 'skyGate', 'comboBank', 'dash', 'lantern', 'grind']);
  const out: Any[] = [];
  for (const id of IDS) {
    const def = MOUNTAINS.find((m) => m.id === id)!;
    const plays = momentPlays(new Sim({ seed: def.seed, chaos: { mood: 0, event: 0, seed: 1 }, sled: 0 } as Any).course);
    const market = plays.find((p) => p.key === 'marketday');
    const washing = plays.find((p) => p.key === 'washing');
    const zA = market ? Math.round(market.z1) : 0;
    const zB = washing ? Math.round(washing.z0) : 0;
    const bins = zB > zA ? new Array(Math.ceil((zB - zA) / 10)).fill(0) : [];
    // (The Old Run: the glaze's bend, the deepest the line could hang in: the line's own bend as mech.ts picks it.)
    const turn = id === 'oldrun' ? turnsOf(new Sim({ seed: def.seed, chaos: { mood: 0, event: 0, seed: 1 }, sled: 0 } as Any).course).find((t) => t.z0 > 2200 && t.z0 < 2300) : undefined;
    const prof: number[][] = turn ? Array.from({ length: Math.ceil(turn.len) + 1 }, () => []) : [];
    const rows: Any[] = [];
    const where: Record<string, string[]> = {};
    const watch = (sim: Any, who: string, quietIn: number[]): ((done?: boolean) => void) => {
      let lastGood = 0;
      let lastGoodZ = 0;
      let longest = 0;
      let span = '';
      let seenZ = -1;
      return (done = false) => {
        const s = sim.s;
        if (!done) {
          for (const e of sim.events as Any[]) if (GOOD.has(e.type) || (e.type === 'land' && (e.quality === 'perfect' || e.quality === 'clean')) || (e.type === 'moment' && (e.phase === 'won' || e.phase === 'step')) || (e.type === 'mech' && e.what === 'lamp')) {
              lastGood = sim.tick;
              lastGoodZ = s.z;
            }
          const c = sim.course;
          if (bins.length && s.z >= zA && s.z < zB && s.tumble === 0) {
            const base = c.baseY(s.z);
            if (c.streetAt(s.z) !== null && s.grounded && s.y - base < 1) bins[Math.floor((s.z - zA) / 10)]++;
            const q = (sim.tick - Math.max(lastGood, 0)) / 60;
            if (s.z > zA + 1 && q > longest) {
              longest = q;
              span = `${Math.round(Math.max(lastGoodZ, zA))}-${Math.round(s.z)}`;
            }
          } else if (s.z <= zA) {
            lastGood = sim.tick;
            lastGoodZ = s.z;
          }
          if (turn) {
            const k = Math.floor(s.z - turn.z0);
            if (k > seenZ && k >= 0 && k < prof.length) {
              seenZ = k;
              const w = wallU(c, s.x, s.z);
              if (s.grounded && s.tumble === 0) prof[k].push(w.side === turn.side ? w.u : -w.u);
            }
          }
          return;
        }
        if (bins.length) {
          quietIn.push(longest);
          (where[who] ??= []).push(`${longest.toFixed(1)}s@${span}`);
        }
        const m = sim.mx;
        const per = m.lines.map((l: Any) => ({ ground: l.ground, z: Math.round(l.lamps[0].z) }));
        rows.push({ who, finished: !!sim.finished, secs: sim.finished ? sim.s.finishTick / 60 : -1, lines: per, met: m.stats.met, lit: m.stats.lit, out: m.stats.out, lamps: m.stats.lamps, outs: { ...m.stats.outs }, byLine: m.byLine ?? null });
      };
    };
    const quiet: Record<string, number[]> = {};
    // Per line, what each ride did with it: met (its first lamp taken), lit, out. Read off the sim's events.
    const lineLog = (sim: Any): Map<number, { met: boolean; lit: boolean; out: string | null; lamps: number }> => {
      const log = new Map<number, { met: boolean; lit: boolean; out: string | null; lamps: number }>();
      const step = sim.step.bind(sim);
      sim.step = (input: number) => {
        step(input);
        for (const e of sim.events as Any[]) {
          if (e.type !== 'mech' || e.line === undefined) continue;
          const r = log.get(e.line) ?? { met: false, lit: false, out: null, lamps: 0 };
          if (e.what === 'lamp') {
            r.lamps++;
            r.met = true;
          } else if (e.what === 'lineLit') {
            r.lamps++;
            r.lit = true;
          } else if (e.what === 'lineOut') r.out = e.why ?? 'out';
          log.set(e.line, r);
        }
      };
      return log;
    };
    const per = new Map<string, Any>();
    const add = (who: string, sim: Any, log: Map<number, Any>): void => {
      for (const l of sim.mx.lines as Any[]) {
        const k = `${who}|${l.ground} ${Math.round(l.lamps[0].z)}`;
        const r = per.get(k) ?? { who, line: `${l.ground} ${Math.round(l.lamps[0].z)}`, rides: 0, met: 0, lit: 0, lamps: 0, outs: {} as Record<string, number> };
        const g = log.get(l.index);
        r.rides++;
        if (g?.met || g?.lit) r.met++;
        if (g?.lit) r.lit++;
        if (g) r.lamps += g.lamps;
        if (g?.out) r.outs[g.out] = (r.outs[g.out] ?? 0) + 1;
        per.set(k, r);
      }
    };
    for (const skill of [0.15, 0.45, 0.8]) {
      const who = `bot${Math.round(skill * 100)}`;
      quiet[who] = [];
      for (let i = 0; i < SEEDS; i++) {
        const seed = 1234 + i * 37;
        const sim = new Sim({ seed: def.seed, chaos: { mood: 0, event: 0, seed: (0x1234 + seed * 2654435761) >>> 0 }, sled: 0, charmPool: POOL, mech: { lines: true }, window: true } as Any) as Any;
        const log = lineLog(sim);
        const bot = new Bot(sim, { skill, seed: (def.seed ^ Math.round(skill * 1000) ^ (i * 7919)) >>> 0, sled: 0, name: 'Lab', style: 'racer', charmPool: POOL } as Any) as Any;
        const w = watch(sim, who, quiet[who]);
        while (!sim.s.crashed && !sim.finished && sim.tick < 60 * 600) {
          sim.step(bot.input());
          bot.observe();
          w();
        }
        w(true);
        add(who, sim, log);
      }
    }
    for (const pilot of ['novice', 'mid', 'expert'] as const) {
      quiet[pilot] = [];
      for (let i = 0; i < SEEDS; i++) {
        let w: ((done?: boolean) => void) | null = null;
        let log: Map<number, Any> | null = null;
        let simRef: Any = null;
        ride(pilot, def, 1234 + i * 37, {
          after: (sim: Any) => {
            if (!w) {
              simRef = sim;
              w = watch(sim, pilot, quiet[pilot]);
              log = new Map();
            }
            for (const e of sim.events as Any[]) {
              if (e.type !== 'mech' || e.line === undefined) continue;
              const r = log!.get(e.line) ?? { met: false, lit: false, out: null, lamps: 0 };
              if (e.what === 'lamp') {
                r.lamps++;
                r.met = true;
              } else if (e.what === 'lineLit') {
                r.lamps++;
                r.lit = true;
              } else if (e.what === 'lineOut') r.out = e.why ?? 'out';
              log!.set(e.line, r);
            }
            w();
          },
        });
        if (w && simRef) {
          (w as (done?: boolean) => void)(true);
          add(pilot, simRef, log!);
        }
      }
    }
    console.log(`${id}: lines ${[...new Set([...per.values()].map((r) => r.line))].join(', ')}`);
    for (const r of per.values()) console.log(`  ${r.who.padEnd(7)} ${r.line.padEnd(11)} met ${r.met}/${r.rides} lit ${r.lit} lamps ${r.lamps} out ${JSON.stringify(r.outs)}`);
    const fin = (who: string): string => {
      const rs = rows.filter((r) => r.who === who);
      const f = rs.filter((r) => r.finished);
      return `${f.length}/${rs.length} ${f.length ? (f.reduce((a, r) => a + r.secs, 0) / f.length).toFixed(1) : '-'} s`;
    };
    console.log(`  finished: ${[...new Set(rows.map((r) => r.who))].map((w) => `${w} ${fin(w)}`).join(', ')}`);
    if (bins.length) {
      const total = bins.reduce((a, b) => a + b, 0);
      console.log(`  on the street's level ${zA} to ${zB} m: ${(total / 60 / rows.length).toFixed(2)} s a ride; by 10 m (s, all riders): ${bins.map((b, k) => `${zA + k * 10}:${(b / 60).toFixed(1)}`).join(' ')}`);
      for (const [who, q] of Object.entries(quiet)) {
        const sorted = q.slice().sort((a, b) => a - b);
        console.log(`  ${who}: the longest quiet stretch there, median ${sorted[Math.floor(sorted.length / 2)]?.toFixed(1)} s, max ${sorted[sorted.length - 1]?.toFixed(1)} s, over 10 s ${q.filter((x) => x > 10).length} of ${q.length}`);
      }
    }
    if (turn) {
      const qs = prof.map((a) => {
        const s = a.slice().sort((x, y) => x - y);
        const q = (p: number): number => (s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN);
        return [q(0.25), q(0.5), q(0.75), s.length];
      });
      console.log(`  the glaze's bend ${Math.round(turn.z0)}+${Math.round(turn.len)} r${Math.round(turn.r)} side ${turn.side}: up its outside wall (p25 / median / p75, riders) every 5 m:`);
      console.log('   ' + qs.map((q, k) => (k % 5 === 0 ? `${Math.round(turn.z0) + k}:${q[0].toFixed(2)}/${q[1].toFixed(2)}/${q[2].toFixed(2)}(${q[3]})` : '')).filter(Boolean).join(' '));
    }
    for (const [who, w] of Object.entries(where)) console.log(`  ${who} quiet stretches: ${w.join(' ')}`);
    out.push({ id, per: [...per.values()], rows, bins, zA, zB, quiet, where, prof });
  }
  if (OUTF) writeFileSync(OUTF, JSON.stringify(out));
};
void main();
