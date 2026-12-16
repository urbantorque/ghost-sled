// Round 12, p1 (F3, notes/r12-p1.md "The first run"): round 8's first-run bars (tests/r8bars.test.ts), read on two sets
// of pools from the same pilots and seeds. A first run's field is laid from the bundled pool round FIRST_RUN_PACE, so
// the pilot meets other riders when the pools are made again: their pace (the opener, the draft) and their places.
//   node --import tsx --import ./scripts/r12/f3-viteenv.mjs scripts/r12/p1-first.ts --before <dir> [--after <dir>] [--seeds 1234,1271]
//        [--live] [--wide 12]   (then, on each set: the bars over 12 seeds, 1234 + 37 k, as counts: the first minute's three by the
//                       prompted clumsy pilot and novice on every mountain, the floor's place for the line and hands-off
//                       pilots, and the line pilot's median time against FIRST_RUN_PACE)
// For each pool set, each mountain: the line pilot's and the hands-off pilot's time and place (the race's floor: off
// the podium, and the line pilot within 6% of FIRST_RUN_PACE), and the prompted clumsy pilot's and novice's first
// pass, perfect and dash (the first minute: by 20, 45 and 60 s; the opener's pass by 20 s), and who rode beside them.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { barFirstMinute, barFirstMinuteRead, firstRun, loadMods } from '../playtest/r8career';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const SETS = { before: opt('before', ''), after: opt('after', 'src/data/ghosts') };
const SEEDS = opt('seeds', '1234,1271').split(',').map(Number);
const ONE = opt('mountain', '');
const WIDE = Number(opt('wide', '0'));
/** --live: the run rides the game's live rules for a save's first run, the window beside round 11's (r8career firstRun's
 *  `live`); left out, the rules round 8's bars ride (none of the rounds since). */
const LIVE = argv.includes('--live');
/** --race-from S: every mountain's first run holds its race S seconds, as a save's run 1 does wherever a friend's link
 *  opens it (20 on the live rules); --friend: and the link's rider rides, round 11's pool rider nearest the mountain's
 *  FIRST_RUN_PACE on its plain runs, under another name (round 12, p1, the critic's major 3). */
const RACE_FROM = opt('race-from', '');
const FRIEND = argv.includes('--friend');

const M: Any = await loadMods('.');
const ids: string[] = M.mountains.MOUNTAINS.map((m: Any) => m.id);
const t1 = (v: number | null | undefined): string => (v === null || v === undefined ? '-' : v.toFixed(1));
const friends: Record<string, Any> = {};
if (FRIEND)
  for (const id of ids) {
    const old = (JSON.parse(readFileSync(join('tests', 'fixtures', 'pools-r11', `${id}.json`), 'utf8')) as { ghosts: Any[] }).ghosts;
    const z = M.standing.finishZOf(M.mountains.MOUNTAINS.find((m: Any) => m.id === id).seed);
    const pace = M.field.FIRST_RUN_PACE[id];
    const g = old.filter((r) => !r.mood && !r.event && r.finishTick > 0).sort((a, b) => Math.abs(M.field.poolTime(a, z) - pace) - Math.abs(M.field.poolTime(b, z) - pace))[0];
    const rec = M.replay.recordFromString(g.record);
    friends[id] = { name: 'A friend', score: g.score, record: M.replay.recordToString({ ...rec, name: 'A friend' }), time: M.field.poolTime(g, z), was: g.name };
  }
if (FRIEND) console.log(`the friend on each mountain: ${ids.map((id) => `${id} ${friends[id].was} ${t1(friends[id].time)} s`).join(', ')}`);
if (RACE_FROM !== '') console.log(`every first run holds its race ${RACE_FROM} s`);
const runOpts = (id: string): Any => ({ ...(RACE_FROM !== '' ? { raceFrom: Number(RACE_FROM) } : {}), ...(FRIEND ? { friend: friends[id] } : {}) });

function use(dir: string): void {
  for (const id of ids) {
    const raw = JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')) as { ghosts: Any[] };
    M.pools[id] = M.slow.withSlowRiders(raw.ghosts ?? [], id);
  }
}

const out: Record<string, Any> = {};
for (const [name, dir] of Object.entries(SETS)) {
  if (!dir) continue;
  use(dir);
  console.log(`\n${name}: ${dir}${LIVE ? ' (the live rules, the window)' : " (round 8's bars' rules)"}`);
  out[name] = {};
  for (let mi = 0; mi < ids.length; mi++) {
    if (ONE && ids[mi] !== ONE) continue;
    const id = ids[mi];
    const row: Any = {};
    for (const pilot of ['line', 'hands-off']) {
      const f = firstRun(M, pilot, 1234, mi, LIVE, runOpts(ids[mi]));
      const you = { time: f.time, distance: f.distance };
      const others = f.field.filter((q: Any) => q.kind !== 'you');
      const ahead = others.filter((q: Any) => M.standing.aheadOf({ time: q.time, distance: q.distance }, you)).length;
      row[pilot] = { time: f.time, place: ahead + 1, of: others.length + 1, field: others.map((q: Any) => `${q.name} ${t1(q.time)}`) };
    }
    for (const pilot of ['clumsy-prompted', 'novice-prompted'])
      for (const seed of SEEDS) {
        const b = barFirstMinute(firstRun(M, pilot, seed, mi, LIVE, runOpts(ids[mi])));
        row[`${pilot} ${seed}`] = b;
      }
    out[name][id] = row;
    const pace = M.field.FIRST_RUN_PACE[id];
    const l = row.line;
    const h = row['hands-off'];
    const fm = Object.entries(row)
      .filter(([k]) => k.includes('prompted'))
      .map(([k, b]: [string, Any]) => `${k.replace('-prompted', '')} ${t1(b.pass)}/${t1(b.perfect)}/${t1(b.dash)}${b.ok ? '' : ' (short)'}`)
      .join('; ');
    console.log(`  ${id.padEnd(12)} line ${t1(l.time)} s (${(((l.time ?? 0) / pace - 1) * 100).toFixed(1)}% off ${pace}), ${l.place} of ${l.of}; hands-off ${t1(h.time)} s, ${h.place} of ${h.of}`);
    console.log(`  ${''.padEnd(12)} first minute, pass/perfect/dash s: ${fm}`);
    console.log(`  ${''.padEnd(12)} the line pilot's field: ${l.field.join(', ')}`);
  }
}
if (WIDE > 0) {
  const seeds = Array.from({ length: WIDE }, (_, k) => 1234 + 37 * k);
  const med = (a: number[]): number => {
    const v = [...a].sort((x, y) => x - y);
    return v.length ? (v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2) : NaN;
  };
  out.wide = {};
  for (const [name, dir] of Object.entries(SETS)) {
    if (!dir) continue;
    use(dir);
    console.log(`\n${name}${LIVE ? ' (the live rules, the window)' : ''}, ${WIDE} seeds (1234 + 37 k): first minute met (pass by 20, perfect by 45, dash by 60; the pass alone), clumsy and novice prompted; off the podium, line and hands-off; the line pilot's median time`);
    out.wide[name] = {};
    for (let mi = 0; mi < ids.length; mi++) {
      if (ONE && ids[mi] !== ONE) continue;
      const id = ids[mi];
      const w: Any = { first: {}, floor: {}, line: [] as number[] };
      for (const pilot of ['clumsy-prompted', 'novice-prompted']) {
        const rides = seeds.map((sd) => firstRun(M, pilot, sd, mi, LIVE, runOpts(id)));
        const bars = rides.map((f) => barFirstMinute(f));
        // (The bar as read: the first pass after run 1's 20 s quiet, inside the minute, r8career barFirstMinuteRead.)
        const read = rides.map((f) => barFirstMinuteRead(f));
        w.first[pilot] = { ok: bars.filter((b) => b.ok).length, pass: bars.filter((b) => b.pass !== null && b.pass <= 20).length, passes: bars.map((b) => b.pass), read: read.filter((b) => b.ok).length, readPass: read.filter((b) => b.pass !== null && b.pass <= 60).length, readPasses: read.map((b) => b.pass) };
      }
      // (Hands-off, round 8's "the opener gives nothing to a run that does nothing": a pass by 20 s as written; as read,
      // one from run 1's 20 s quiet to 40 s, and whether it is the opener's.)
      const gift = { written: 0, writtenOpener: 0, read: 0, readOpener: 0, passes: [] as (number | null)[], by: [] as (string | null)[] };
      for (const pilot of ['line', 'hands-off']) {
        let off = 0;
        for (const sd of seeds) {
          const f = firstRun(M, pilot, sd, mi, LIVE, runOpts(id));
          if (pilot === 'hands-off') {
            const b = barFirstMinute(f);
            const r = barFirstMinuteRead(f);
            const readers = f.field.filter((q: Any) => q.kind !== 'you' && q.reads);
            const opener = readers[readers.length - 1]?.name;
            const who = f.passes.find((p: Any) => p.tick === f.firstPass)?.name ?? null;
            if (b.pass !== null && b.pass <= 20) {
              gift.written++;
              if (who === opener) gift.writtenOpener++;
            }
            gift.by.push(who);
            if (r.pass !== null && r.pass <= 40) {
              gift.read++;
              if (r.name === opener) gift.readOpener++;
            }
            gift.passes.push(b.pass);
          }
          const you = { time: f.time, distance: f.distance };
          const ahead = f.field.filter((q: Any) => q.kind !== 'you' && M.standing.aheadOf({ time: q.time, distance: q.distance }, you)).length;
          if (ahead + 1 > 3) off++;
          if (pilot === 'line' && f.time !== null) w.line.push(f.time);
        }
        w.floor[pilot] = off;
      }
      w.gift = gift;
      out.wide[name][id] = w;
      const pace = M.field.FIRST_RUN_PACE[id];
      const lm = med(w.line);
      const fc = w.first['clumsy-prompted'];
      const fn = w.first['novice-prompted'];
      console.log(`  ${id.padEnd(12)} first minute as written clumsy ${fc.ok}/${WIDE} (pass ${fc.pass}), novice ${fn.ok}/${WIDE} (pass ${fn.pass}); as read clumsy ${fc.read}/${WIDE} (pass ${fc.readPass}), novice ${fn.read}/${WIDE} (pass ${fn.readPass}); off the podium line ${w.floor.line}/${WIDE}, hands-off ${w.floor['hands-off']}/${WIDE}; hands-off given a pass by 20 s ${gift.written}/${WIDE} (the opener's ${gift.writtenOpener}), as read by 40 s ${gift.read}/${WIDE} (the opener's ${gift.readOpener}); line median ${t1(lm)} s, ${((lm / pace - 1) * 100).toFixed(1)}% off ${pace}`);
    }
  }
}
const o = opt('out', '');
if (o) {
  (await import('node:fs')).writeFileSync(o, JSON.stringify(out, null, 1));
  console.log(`\nwrote ${o}`);
}
