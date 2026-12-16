// Round 12, p1 (the first run's field, notes/r12-p1.md "Pinecrest's first minute"): how a save's first run lays its
// field (field.ts firstRoles and pickField) against the records it draws from, and how the first minute reads, on two
// sets of pools from the same pilots and seeds.
//   node --import tsx --import ./scripts/r12/f3-viteenv.mjs scripts/r12/p1-field.ts --before <dir> [--after <dir>]
//        [--mountain pinecrest] [--wide 12] [--live] [--rides] [--pilots clumsy-prompted,novice-prompted]
// For each set: the role windows round FIRST_RUN_PACE; the pool's riders near them, each with its time, its slow pace,
// and its metres on the race clock at 3, 6, 10, 20 and 30 s (the record replayed, a slow rider at its pace); then, seed
// by seed, the field as laid (role, time; the pacer's opener is the last reader, pacer.ts openerOf). With --rides, the
// first minute of each pilot on each seed: the pass as written (barFirstMinute: the first after the muted 6 s) and as
// read (barFirstMinuteRead: the first after run 1's 20 s quiet), your metres at 20 s and each rider's gap then.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { barFirstMinute, barFirstMinuteRead, fieldFor, firstRun, loadMods } from '../playtest/r8career';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const SETS = { before: opt('before', ''), after: opt('after', 'src/data/ghosts') };
const ID = opt('mountain', 'pinecrest');
const WIDE = Number(opt('wide', '12'));
const LIVE = argv.includes('--live');
const RIDES = argv.includes('--rides');
const PILOTS = opt('pilots', 'clumsy-prompted,novice-prompted').split(',');
const AT = [3, 6, 10, 20, 30];

const M: Any = await loadMods('.');
const ids: string[] = M.mountains.MOUNTAINS.map((m: Any) => m.id);
const mi = ids.indexOf(ID);
const a: number = M.field.FIRST_RUN_PACE[ID];
const fz: number = M.field.finishZOfKey(ID);
const seeds = Array.from({ length: WIDE }, (_, k) => 1234 + 37 * k);
const t1 = (v: number | null | undefined): string => (v === null || v === undefined ? '-' : v.toFixed(1));

class Done extends Error {}
/** A record's metres on the race clock at AT seconds (its own clock at `pace`). */
function zOn(record: string, pace: number): number[] {
  const want = AT.map((s) => Math.round(s * 60 * pace));
  const out: number[] = [];
  try {
    M.replay.replayRecord(M.replay.recordFromString(record), (sim: Any) => {
      while (out.length < want.length && sim.tick >= want[out.length]) out.push(sim.s.z);
      if (out.length === want.length) throw new Done();
    });
  } catch (e) {
    if (!(e instanceof Done)) throw e;
  }
  return out;
}

const windows = [
  ['opener', 1.1, 1.05, 1.16],
  ['pack', 0.96, 0.93, 0.98],
  ['pace', 0.93, 0.9, 0.95],
  ['opener', 1.19, 1.13, 1.3],
  ['pace', 0.87, 0.8, 0.9],
] as const;

for (const [name, dir] of Object.entries(SETS)) {
  if (!dir) continue;
  for (const id of ids) M.pools[id] = M.slow.withSlowRiders((JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')) as { ghosts: Any[] }).ghosts ?? [], id);
  const pool: Any[] = M.pools[ID];
  console.log(`\n${name}: ${dir}, ${ID} (FIRST_RUN_PACE ${a} s, the line at ${fz} m)${LIVE ? ', the live rules' : ''}`);
  console.log(`  role windows: ${windows.map(([r, t, lo, hi]) => `${r} ${(t * a).toFixed(1)} (${(lo * a).toFixed(1)} to ${(hi * a).toFixed(1)})`).join('; ')}`);
  const near = pool
    .map((g: Any) => ({ g, t: M.field.poolTime(g, fz), pace: M.slow.paceOf(g.record) }))
    .filter((r: Any) => r.t >= 0.75 * a && r.t <= 1.45 * a && r.g.record)
    .sort((x: Any, y: Any) => x.t - y.t);
  console.log(`  the pool's riders from 0.75 to 1.45 x (${near.length}): time, slow pace, metres at ${AT.join(' / ')} s on the race clock`);
  for (const r of near) console.log(`    ${r.g.name.padEnd(18)} ${t1(r.t).padStart(6)} s  pace ${r.pace.toFixed(3)}  mood ${r.g.mood ?? 0} event ${r.g.event ?? 0}  ${zOn(r.g.record, r.pace).map((z) => z.toFixed(0).padStart(5)).join(' ')}`);
  console.log('  the field as laid, seed by seed (in the order it rides; * the pacer opener, the last reader):');
  const d: Any = M.save.defaultSave('Rider');
  for (const seed of seeds) {
    const chaos = M.chaos.rollChaos(seed, 0, 0);
    const duel = mi === 0 ? M.twelve.duelOn(undefined, 0, (i: number) => M.twelve.mountainOpen(d, M.mountains.MOUNTAINS[i]), 0) : null;
    const entries: Any[] = fieldFor(M, d, { key: ID, pool, chaos, kind: 'pool', duel, promised: null });
    const readers = entries.filter((e) => e.reads);
    const op = readers.length >= 3 ? readers[readers.length - 1] : null;
    const row = entries.map((e) => {
      const g = pool.find((q: Any) => q.record === e.record);
      return `${e === op ? '*' : ''}${e.name} ${e.role ?? e.kind} ${t1(g ? M.field.poolTime(g, fz) : null)}`;
    });
    console.log(`    ${seed} mood ${chaos.mood} event ${chaos.event}: ${row.join(', ')}`);
  }
  if (!RIDES) continue;
  const sum: Record<string, { written: number; read: number; readPass: number }> = {};
  for (const pilot of PILOTS) {
    sum[pilot] = { written: 0, read: 0, readPass: 0 };
    console.log(`  ${pilot}${LIVE ? ' (live rules)' : " (round 8's rules)"}: as written pass/perfect/dash; as read pass (who); your metres at 6 / 10 / 20 / 30 s; each rider's gap at 20 s (the field's order)`);
    for (const seed of seeds) {
      const f = firstRun(M, pilot, seed, mi, LIVE);
      const w = barFirstMinute(f);
      const r = barFirstMinuteRead(f);
      if (w.ok) sum[pilot].written++;
      if (r.ok) sum[pilot].read++;
      if (r.pass !== null && r.pass <= 60) sum[pilot].readPass++;
      const zAt = (s: number): string => {
        const row = f.trace.find((q: Any) => q[0] === s);
        return row ? String(row[1]) : '-';
      };
      const g20 = f.trace.find((q: Any) => q[0] === 20);
      const early = f.passes.filter((p: Any) => p.tick < 1200).map((p: Any) => `${(p.tick / 60).toFixed(1)}`);
      console.log(`    ${seed}: written ${t1(w.pass)}/${t1(w.perfect)}/${t1(w.dash)}${w.ok ? '' : ' (short)'}; read ${t1(r.pass)} (${r.name ?? '-'})${r.ok ? '' : ' (short)'}; z ${[6, 10, 20, 30].map(zAt).join(' / ')}; gaps@20 ${g20 ? g20.slice(2).join(' ') : '-'}; passes before 20 s at ${early.join(' ') || '-'}`);
    }
  }
  console.log(`  ${name}: ${PILOTS.map((p) => `${p} as written ${sum[p].written}/${WIDE}, as read ${sum[p].read}/${WIDE} (pass ${sum[p].readPass})`).join('; ')}`);
}
