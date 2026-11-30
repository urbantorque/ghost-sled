// Round 11 (the mech0 lane's, kept by mech1): what the new rules do to a Daily, where everyone rides one course, one roll
// and one field.
// The fairness suite's six Dailies (scripts/r9/fivedigest.ts DAILY_KEYS); on each, one shared roll and a shared field of
// twelve bot runs across the skills (a Daily's pool is the bot's, made in a worker), and three riders each of the
// expert, mid and novice pilots (their own hands, seeds 0 to 2), raced with each variant. Measured: how the twelve's
// order moves against round 10's rules (pairs that swap), the gaps between the pilots, and the luck the candidate adds
// (the spread of one pilot's three rides). Writes shots/r11/mech1/daily.json and daily-tables.md. A lab sweep: the heavy
// slot. (A Daily's field is the bot's, which never rides the new rules: 435 keeps the pools as they are.)
//   npx tsx scripts/r11/mech-daily.ts [--variants off,gifts,final]
import { writeFileSync } from 'node:fs';
import { DAILY_KEYS } from '../r9/fivedigest';
import { dailySeed } from '../../src/sim/mountains';
import { hashString } from '../../src/sim/prng';
import { OUT, type RideOut, botRide, mean, med, ride, rollOf, seedOf, variantOf } from './mechlib';

const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const VARIANTS = opt('variants', 'off,gifts,final,placebo').split(',');
const PILOTS = ['expert', 'mid', 'novice'];
const SEEDS = 3;
const out: { key: string; rides: RideOut[] }[] = [];
const t0 = performance.now();
for (const key of DAILY_KEYS) {
  const def = { id: `daily ${key}`, seed: dailySeed(key) };
  const roll = rollOf(hashString(key) & 0xffff);
  const field = [0.2, 0.3, 0.4, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.88, 0.95].map((skill, k) => botRide(def, skill, k % 2 ? 'stunt' : 'racer', k, variantOf('off')).track).filter((g) => g.n > 0);
  const rides: RideOut[] = [];
  for (const v of VARIANTS) for (const p of PILOTS) for (let i = 0; i < SEEDS; i++) rides.push(ride(p, def, seedOf(i), variantOf(v), field, { roll }));
  out.push({ key, rides });
  console.log(`daily ${key}: ${rides.length} rides (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
}
writeFileSync(`${OUT}/daily.json`, JSON.stringify(out));

const lines: string[] = [];
const say = (s = ''): void => {
  console.log(s);
  lines.push(s);
};
const n1 = (v: number, d = 1): string => (Number.isFinite(v) ? v.toFixed(d) : '-');
/** A rider's result as a race orders it: finishers by time, then the rest by distance. */
const key = (r: RideOut): number => (r.finished ? r.seconds : 1e6 - r.distance);
say('# Round 11, mech1: the six Dailies');
say();
say('One course, one roll and one field of twelve bot runs a Daily, shared; three rides each of the expert, mid and novice pilots raced on it. Swapped: the share of pairs of the nine from two different pilots whose order differs from round 10 (off). Luck: the spread (slowest less quickest, s) of one pilot\'s three rides, the mean over the three pilots.');
say();
say('| Daily | variant | expert s | mid s | novice s | expert-mid gap | mid-novice gap | pairs swapped | luck s | lines lit and gifts/ride |');
say('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
const agg: Record<string, { swapped: number[]; luck: number[]; gapEM: number[]; gapMN: number[] }> = {};
for (const d of out) {
  const base = d.rides.filter((r) => r.variant === 'off');
  for (const v of VARIANTS) {
    const rs = d.rides.filter((r) => r.variant === v);
    const t = (p: string): number => med(rs.filter((r) => r.pilot === p && r.finished).map((r) => r.seconds));
    let pairs = 0;
    let swapped = 0;
    for (let i = 0; i < rs.length; i++)
      for (let j = i + 1; j < rs.length; j++) {
        // (Only riders of two skills: two rides of one pilot are a coin's toss whatever the rules.)
        if (rs[i].pilot === rs[j].pilot) continue;
        const a0 = base.find((r) => r.pilot === rs[i].pilot && r.seed === rs[i].seed)!;
        const b0 = base.find((r) => r.pilot === rs[j].pilot && r.seed === rs[j].seed)!;
        pairs++;
        if (key(rs[i]) < key(rs[j]) !== key(a0) < key(b0)) swapped++;
      }
    const luck = mean(PILOTS.map((p) => {
      const ts = rs.filter((r) => r.pilot === p).map(key);
      return Math.max(...ts) - Math.min(...ts);
    }));
    const uses = mean(rs.map((r) => (!r.mech ? 0 : r.mech.lit + r.mech.gifts)));
    const a = (agg[v] ??= { swapped: [], luck: [], gapEM: [], gapMN: [] });
    a.swapped.push(swapped / pairs);
    a.luck.push(luck);
    a.gapEM.push(t('mid') - t('expert'));
    a.gapMN.push(t('novice') - t('mid'));
    say(`| ${d.key} | ${v} | ${n1(t('expert'))} | ${n1(t('mid'))} | ${n1(t('novice'))} | ${n1(t('mid') - t('expert'))} | ${n1(t('novice') - t('mid'))} | ${v === 'off' ? '' : `${(100 * swapped / pairs).toFixed(0)}%`} | ${n1(luck)} | ${v === 'off' ? '' : n1(uses, 2)} |`);
  }
}
say();
say('| variant (six Dailies) | pairs swapped, mean | luck s, mean | expert-mid gap, mean | mid-novice gap, mean |');
say('| --- | --- | --- | --- | --- |');
for (const v of VARIANTS) {
  const a = agg[v];
  say(`| ${v} | ${v === 'off' ? '' : `${(100 * mean(a.swapped)).toFixed(0)}%`} | ${n1(mean(a.luck))} | ${n1(mean(a.gapEM))} | ${n1(mean(a.gapMN))} |`);
}
writeFileSync(`${OUT}/daily-tables.md`, lines.join('\n') + '\n');
console.log(`wrote ${OUT}/daily-tables.md`);
