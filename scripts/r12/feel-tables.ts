// Round 12, milestone 0, the F0 lane: the tables (notes/r12-f0.md items 1, 5 and 6) from the sweeps' raw output under
// shots/r12/f0/ (lab/, worth/, probes/), written as Markdown to shots/r12/f0/tables.md. Light: it only reads JSON.
//   npx tsx scripts/r12/feel-tables.ts
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { OUT, med, mean, pct } from './feellib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const read = (p: string): Any => JSON.parse(readFileSync(p, 'utf8'));
const L: string[] = [];
const say = (s = '') => L.push(s);
const n1 = (v: number, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '-');
const pc = (v: number) => (Number.isFinite(v) ? `${(v * 100).toFixed(0)}%` : '-');
const table = (head: string[], rows: string[][]) => {
  say(`| ${head.join(' | ')} |`);
  say(`|${head.map(() => '---').join('|')}|`);
  for (const r of rows) say(`| ${r.join(' | ')} |`);
  say();
};
const PILOTS = ['clumsy', 'novice', 'mid', 'expert', 'bot15', 'bot45', 'bot80'];
const SHORT: Record<string, string> = { pinecrest: 'Pinecrest', frostfang: 'Frostfang', ember: 'Ember', sakura: 'Sakura', lanternfall: 'Lanternfall', oldrun: 'Old Run', gullhaven: 'Gullhaven', gablefall: 'Gablefall' };

const labDir = `${OUT}/lab`;
const lab: Record<string, Any> = {};
if (existsSync(labDir)) for (const f of readdirSync(labDir)) if (f.endsWith('.json')) lab[f.slice(0, -5)] = read(`${labDir}/${f}`);

// ---------------------------------------------------------------- item 1: today, by pilot and mountain
const today = lab.off;
if (today) {
  say('## Item 1: today, by pilot and mountain');
  say();
  say(`From \`shots/r12/f0/lab/off.json\` (feel-lab.ts: ${today.seeds} seeds a pilot, the clumsy pilot ${today.clumsy}; round 11's rules; alone). ` +
    'Air: share of riding ticks off the snow. Ground: grounded stretches weighted by length (median / p90, s). Cut: share of riding ticks the cap cut speed; near: within 0.5 m/s of 46; lost: m/s the cap cut a run. Cap from: the first 10 s bucket from which every bucket holds 40 m/s. Drifts a run: begun, reached tier 1+ / 2+ / 3, let go on the flat / at a lip, lapsed. Falls a run and the timeline cost of each (median s).');
  say();
  const rows: string[][] = [];
  for (const id of today.ids)
    for (const p of PILOTS) {
      const rs = today.rides.filter((r: Any) => r.id === id && r.pilot === p);
      if (!rs.length) continue;
      const fin = rs.filter((r: Any) => r.finished);
      const per = (fn: (r: Any) => number) => mean(rs.map(fn));
      const tiers = (k: number) => per((r: Any) => r.drifts.reached.slice(k).reduce((a: number, b: number) => a + b, 0));
      rows.push([
        SHORT[id] ?? id,
        p,
        `${fin.length}/${rs.length}`,
        n1(med(fin.map((r: Any) => r.seconds))),
        pc(per((r: Any) => r.air)),
        `${n1(med(rs.map((r: Any) => r.groundMed)))} / ${n1(med(rs.map((r: Any) => r.groundP90)))}`,
        n1(per((r: Any) => Object.values(r.takeoffs as Record<string, number>).reduce((a, b) => a + b, 0) / (r.seconds / 60)), 0),
        `${pc(per((r: Any) => r.capCut))} / ${pc(per((r: Any) => r.capNear))}`,
        n1(per((r: Any) => r.capLost), 0),
        n1(med(rs.map((r: Any) => (r.capFrom < 0 ? NaN : r.capFrom))), 0),
        `${n1(per((r: Any) => r.drifts.begun))} · ${n1(tiers(1))}/${n1(tiers(2))}/${n1(tiers(3))} · ${n1(per((r: Any) => r.drifts.flat))}/${n1(per((r: Any) => r.drifts.lip))} · ${n1(per((r: Any) => r.drifts.lapsed))}`,
        `${n1(per((r: Any) => r.falls))} · ${n1(med(rs.flatMap((r: Any) => r.fallCost)))}`,
      ]);
    }
  table(['mountain', 'pilot', 'fin', 'time s', 'air', 'ground s', 'takeoffs/min', 'cut / near', 'lost m/s', 'cap from s', 'drifts: begun · t1+/t2+/t3 · flat/lip · lapsed', 'falls · cost s'], rows);
  // By pilot, all mountains.
  say('All eight, by pilot:');
  say();
  const prow: string[][] = [];
  for (const p of PILOTS) {
    const rs = today.rides.filter((r: Any) => r.pilot === p);
    if (!rs.length) continue;
    const per = (fn: (r: Any) => number) => mean(rs.map(fn));
    prow.push([
      p,
      `${rs.filter((r: Any) => r.finished).length}/${rs.length}`,
      pc(per((r: Any) => r.air)),
      `${pc(Math.min(...today.ids.map((id: string) => mean(rs.filter((r: Any) => r.id === id).map((r: Any) => r.air)))))} to ${pc(Math.max(...today.ids.map((id: string) => mean(rs.filter((r: Any) => r.id === id).map((r: Any) => r.air)))))}`,
      `${n1(med(rs.map((r: Any) => r.groundMed)))} / ${n1(med(rs.map((r: Any) => r.groundP90)))}`,
      `${pc(per((r: Any) => r.capCut))} / ${pc(per((r: Any) => r.capNear))}`,
      n1(per((r: Any) => r.capLost), 0),
      n1(per((r: Any) => r.drifts.begun)),
      n1(per((r: Any) => r.drifts.reached[1] + r.drifts.reached[2] + r.drifts.reached[3])),
      `${n1(per((r: Any) => r.drifts.flat))} / ${n1(per((r: Any) => r.drifts.lip))}`,
      n1(per((r: Any) => r.falls)),
      `${n1(med(rs.flatMap((r: Any) => r.fallCost)))} (p90 ${n1(pct(rs.flatMap((r: Any) => r.fallCost), 0.9))})`,
      `${n1(med(rs.flatMap((r: Any) => r.driftPay)), 0)} / ${n1(med(rs.flatMap((r: Any) => r.dashPay)), 0)}`,
    ]);
  }
  table(['pilot', 'fin', 'air', 'air by mountain', 'ground s', 'cut / near', 'lost m/s', 'drifts', 'charged', 'flat / lip', 'falls', 'fall cost s', 'pay ticks drift / dash'], prow);
}

// ---------------------------------------------------------------- item 5: each candidate against today
const vars = Object.keys(lab).filter((v) => v !== 'off');
if (today && vars.length) {
  say('## Item 5: each candidate against today');
  say();
  say('Same seeds, mountains and pilots as today (feel-lab.ts). Finish time: the mean of each paired ride\'s change (both finished), by pilot, how many rides the candidate moved at all, and the median of those. Best against middling: median time of the middling over the best, less 1 (bot 0.8 against 0.45, and the expert pilot against the mid one). The field\'s spread: the bot at nine skills alone, (slowest - quickest) / median finish, against today\'s.');
  say();
  const key = (r: Any) => `${r.id}|${r.pilot}|${r.seed}`;
  const base = new Map<string, Any>(today.rides.map((r: Any) => [key(r), r]));
  const spreadOf = (d: Any) =>
    mean(
      d.ids.map((id: string) => {
        const t = d.spread.filter((s: Any) => s.id === id && s.finished).map((s: Any) => s.seconds);
        return t.length > 1 ? (Math.max(...t) - Math.min(...t)) / med(t) : NaN;
      }),
    );
  const quicker = (d: Any, id: string, best: string, mid: string) => {
    const tb = med(d.rides.filter((r: Any) => r.id === id && r.pilot === best && r.finished).map((r: Any) => r.seconds));
    const tm = med(d.rides.filter((r: Any) => r.id === id && r.pilot === mid && r.finished).map((r: Any) => r.seconds));
    return tm / tb - 1;
  };
  const metric = (d: Any): Record<string, string> => {
    const mid = d.rides.filter((r: Any) => r.pilot === 'mid');
    const out: Record<string, string> = {};
    out['mid: air'] = pc(mean(mid.map((r: Any) => r.air)));
    out['mid: ground median / p90 s'] = `${n1(med(mid.map((r: Any) => r.groundMed)))} / ${n1(med(mid.map((r: Any) => r.groundP90)))}`;
    out['mid: cut / near the cap'] = `${pc(mean(mid.map((r: Any) => r.capCut)))} / ${pc(mean(mid.map((r: Any) => r.capNear)))}`;
    out['bot45: cut / near the cap'] = `${pc(mean(d.rides.filter((r: Any) => r.pilot === 'bot45').map((r: Any) => r.capCut)))} / ${pc(mean(d.rides.filter((r: Any) => r.pilot === 'bot45').map((r: Any) => r.capNear)))}`;
    out['mid: over the cap'] = pc(mean(mid.map((r: Any) => r.overCap)));
    for (const id of ['pinecrest', 'frostfang', 'oldrun'])
      if (d.ids.includes(id)) out[`best vs middling, ${SHORT[id]}: bot / pilot`] = `${pc(quicker(d, id, 'bot80', 'bot45'))} / ${pc(quicker(d, id, 'expert', 'mid'))}`;
    const cl = d.rides.filter((r: Any) => r.pilot === 'clumsy');
    out['clumsy: finish rate'] = pc(cl.filter((r: Any) => r.finished).length / Math.max(1, cl.length));
    out['clumsy: falls a run'] = n1(mean(cl.map((r: Any) => r.falls)));
    out["the field's spread"] = pc(spreadOf(d));
    for (const p of PILOTS) {
      const ch = d.rides
        .filter((r: Any) => r.pilot === p && r.finished)
        .map((r: Any) => {
          const b = base.get(key(r));
          return b && b.finished ? r.seconds / b.seconds - 1 : NaN;
        });
      const moved = ch.filter((x: number) => Number.isFinite(x) && Math.abs(x) > 1e-9);
      out[`finish time, ${p}`] =
        d === today
          ? n1(med(d.rides.filter((r: Any) => r.pilot === p && r.finished).map((r: Any) => r.seconds))) + ' s'
          : `${(mean(ch.filter((x: number) => Number.isFinite(x))) * 100).toFixed(1)}% (${moved.length} of ${ch.length} moved, median of those ${(med(moved) * 100).toFixed(1)}%)`;
    }
    out['drift release to pay, ticks (all pilots)'] = n1(med(d.rides.flatMap((r: Any) => r.driftPay)), 0);
    out['dash press to pay, ticks'] = n1(med(d.rides.flatMap((r: Any) => r.dashPay)), 0);
    out['drifts let go on the flat a run (bot45)'] = n1(mean(d.rides.filter((r: Any) => r.pilot === 'bot45').map((r: Any) => r.drifts.flat)));
    out['a fall, timeline cost s (all pilots: median, p90)'] = `${n1(med(d.rides.flatMap((r: Any) => r.fallCost)))}, ${n1(pct(d.rides.flatMap((r: Any) => r.fallCost), 0.9))}`;
    out['pops a run (mid)'] = n1(mean(mid.map((r: Any) => r.takeoffs.pop ?? 0)));
    out['pops a run (bot45)'] = n1(mean(d.rides.filter((r: Any) => r.pilot === 'bot45').map((r: Any) => r.takeoffs.pop ?? 0)));
    out['perfect landings a run (mid)'] = n1(mean(mid.map((r: Any) => r.perfects)));
    return out;
  };
  const cols = ['off', ...vars];
  const ms = cols.map((v) => metric(lab[v]));
  const keys = Object.keys(ms[0]);
  table(['', ...cols.map((c) => (c === 'off' ? 'today' : c))], keys.map((k) => [k, ...ms.map((m) => m[k] ?? '-')]));
}

// ---------------------------------------------------------------- item 6: the worth table
const wDir = `${OUT}/worth`;
if (existsSync(wDir)) {
  const files = readdirSync(wDir).filter((f) => f.endsWith('.json'));
  if (files.length) {
    say('## Item 6: the worth table');
    say();
    say('feel-worth.ts: the pilot races a field laid from the pool round its own time; each verb taken away from the same seed. Seconds lost without the verb (positive: the verb gains that much), median of the paired rides; "clean" takes each ride\'s hits out (their timeline cost), "whole" does not. Uses: how often the whole ride used the verb (boost: dashes; draft: seconds; tuck: seconds; drift: begun; drift1: let go at tier 2+; drift2: at tier 3; pop: pops; perfect: perfect landings; carve and wall: styles paid).');
    say();
    for (const f of files) {
      const d = read(`${wDir}/${f}`);
      say(`**${d.pilot}, ${d.variant === 'off' ? 'today' : d.variant}** (${d.seeds} seeds a mountain)`);
      say();
      const takes = Object.keys(d.rows[0].worth);
      const rows = takes.map((t) => {
        const cells = d.ids.map((id: string) => n1(med(d.rows.filter((r: Any) => r.id === id).map((r: Any) => r.clean[t])), 2));
        const all = d.rows.map((r: Any) => r.clean[t]);
        const whole = d.rows.map((r: Any) => r.worth[t]);
        const uses = mean(d.rows.map((r: Any) => r.uses[t]));
        return [t, ...cells, `**${n1(med(all), 2)}**`, n1(med(whole), 2), n1(uses)];
      });
      table(['verb', ...d.ids.map((id: string) => SHORT[id] ?? id), 'all, clean', 'all, whole', 'uses a run'], rows);
    }
  }
}

// ---------------------------------------------------------------- the probes
const pDir = `${OUT}/probes`;
if (existsSync(pDir)) {
  const files = readdirSync(pDir).filter((f) => f.endsWith('.json'));
  if (files.length) {
    say('## Probes: a boost, a fall, and input to answer');
    say();
    say('feel-probes.ts, the middling pilot, paired branches from the same tick (see the script). Medians; n is the ticks probed.');
    say();
    const rows: string[][] = [];
    for (const f of files) {
      const d = read(`${pDir}/${f}`);
      const by = (sit: string, fn: (r: Any) => number) => med(d.rows.filter((r: Any) => r.sit === sit && r.boost).map(fn).filter((x: number) => Number.isFinite(x)));
      const nb = (sit: string) => d.rows.filter((r: Any) => r.sit === sit && r.boost).length;
      if (d.rows.some((r: Any) => r.boost))
        rows.push([
          d.variant === 'off' ? 'today' : d.variant,
          ...['cruise', 'slow', 'cap', 'air'].map((s) => `${n1(by(s, (r) => r.boost.seconds), 2)} s, ${n1(by(s, (r) => r.boost.metres), 0)} m, tick ${n1(by(s, (r) => r.boost.payLatency), 0)} (n ${nb(s)})`),
        ]);
    }
    if (rows.length) table(['boost from', 'cruise', 'slow start', 'at the cap', 'in the air'], rows);
    // (A fall and a ward, each counted only where the hit was what it says: feel-probes.ts forces each.)
    for (const k of ['fall', 'ward']) {
      const frows: string[][] = [];
      for (const f of files) {
        const d = read(`${pDir}/${f}`);
        const fl = d.rows.filter((r: Any) => r[k] && r[k].took === k);
        if (!fl.length) continue;
        const s = (sit: string) => fl.filter((r: Any) => r.sit === sit).map((r: Any) => r[k].seconds).filter((x: number) => Number.isFinite(x));
        const all = fl.map((r: Any) => r[k].seconds).filter((x: number) => Number.isFinite(x));
        const tried = d.rows.filter((r: Any) => r[k]).length;
        frows.push([d.variant === 'off' ? 'today' : d.variant, `${n1(med(s('cruise')), 2)} (n ${s('cruise').length})`, `${n1(med(s('cap')), 2)} (n ${s('cap').length})`, `${n1(pct(all, 0.25), 2)} to ${n1(pct(all, 0.75), 2)}`, `${n1(pct(all, 0.9), 2)}`, `${fl.length} of ${tried}`]);
      }
      if (frows.length) table([k === 'fall' ? 'a fall' : 'a ward', 'from cruise, s', 'at the cap, s', 'interquartile, s', 'p90, s', `the hit a ${k}`], frows);
    }
    for (const f of files) {
      const d = read(`${pDir}/${f}`);
      const st = d.rows.filter((r: Any) => r.steer);
      if (!st.length) continue;
      say(`Input to answer, ${d.variant === 'off' ? 'today' : d.variant} (ticks, the tick that reads the input counted as 1; cruise / at the cap):`);
      say();
      const devs = Object.keys(st[0].steer);
      table(
        ['device', 'steer level at full lock', 'sim steer at full lock', 'heading moves', 'velocity turned 3 degrees', 'half a metre aside'],
        devs.map((dv) => {
          const g = (sit: string, k: string) => n1(med(st.filter((r: Any) => r.sit === sit).map((r: Any) => r.steer[dv][k]).filter((x: number) => x > 0)), 0);
          return [dv, g('cruise', 'level'), g('cruise', 'lock'), g('cruise', 'heading'), `${g('cruise', 'deg3')} / ${g('cap', 'deg3')}`, `${g('cruise', 'metre')} / ${g('cap', 'metre')}`];
        }),
      );
    }
    const drows: string[][] = [];
    for (const f of files) {
      const d = read(`${pDir}/${f}`);
      const pops = d.rows.filter((r: Any) => r.pop);
      const dr = d.rows.filter((r: Any) => r.drift);
      if (!pops.length && !dr.length) continue;
      const hold = (k: string) => {
        const v = pops.map((r: Any) => r.pop[k]);
        const ticks = v.filter((x: Any) => typeof x === 'number' && x > 0);
        const none = v.filter((x: Any) => x === -1).length;
        return `${ticks.length ? n1(med(ticks), 0) : '-'}${none ? ` (no pop ${none} of ${v.length})` : ''}`;
      };
      const tier = (t: string) => {
        const v = dr.map((r: Any) => r.drift[t]).filter((x: Any) => x);
        const paid = v.filter((x: Any) => x.pay > 0).map((x: Any) => x.pay);
        return `${n1(med(paid), 0)} (popped ${v.filter((x: Any) => x.popped).length} of ${v.length}; +${n1(med(v.map((x: Any) => x.v6)), 1)} m/s in 6 ticks)`;
      };
      drows.push([d.variant === 'off' ? 'today' : d.variant, hold('hold30'), hold('hold70'), tier('tier1'), tier('tier2')]);
    }
    if (drows.length) table(['release', 'after a 0.5 s hold: tick of the pop', 'after 1.2 s', 'drift tier 1: tick paid', 'tier 2: tick paid'], drows);
  }
}

writeFileSync(`${OUT}/tables.md`, L.join('\n'));
console.log(`tables.md: ${L.length} lines`);
