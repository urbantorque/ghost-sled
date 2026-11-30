// Round 11, the mech0 lane: the lab's tables, from mech-lab.ts's JSON (one a mountain under shots/r11/mech0/lab/).
// Prints them and writes shots/r11/mech0/lab-tables.md.
//   npx tsx scripts/r11/mech-tables.ts
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { OUT, type RideOut, mean, med, pct } from './mechlib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const DIR = `${OUT}/lab`;
const files = readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .sort((a, b) => a.split('.').length - b.split('.').length || a.localeCompare(b))
  .map((f) => JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as Any);
// (A tagged sweep's file joins its mountain's: its rides, ignored rides and bot runs.)
const labs: Any[] = [];
for (const l of files) {
  const at = labs.find((q) => q.id === l.id);
  if (!at) labs.push({ ...l });
  else {
    // (A variant a later sweep rode again is that sweep's alone: its placements or hands changed.)
    const again = new Set<string>(l.rides.map((r: Any) => r.variant));
    at.rides = [...at.rides.filter((r: Any) => !again.has(r.variant)), ...l.rides];
    at.ignored = [...at.ignored.filter((r: Any) => !again.has(r.variant.replace('-ignored', ''))), ...l.ignored];
    at.bots = [...at.bots.filter((b: Any) => !again.has(b.variant)), ...l.bots];
  }
}
const ORDER = ['pinecrest', 'frostfang', 'ember', 'sakura', 'lanternfall', 'oldrun', 'gullhaven', 'gablefall'];
labs.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
const rides: RideOut[] = labs.flatMap((l) => l.rides);
const ignored: RideOut[] = labs.flatMap((l) => l.ignored);
const bots: Any[] = labs.flatMap((l) => l.bots.map((b: Any) => ({ ...b, id: l.id })));
const variants = [...new Set(rides.map((r) => r.variant))];
const ids = labs.map((l) => l.id);
const lines: string[] = [];
const say = (s = ''): void => {
  console.log(s);
  lines.push(s);
};
const n1 = (v: number, d = 1): string => (Number.isFinite(v) ? v.toFixed(d) : '-');
const pc = (v: number): string => (Number.isFinite(v) ? `${(100 * v).toFixed(0)}%` : '-');
const sel = (pilot: string, variant: string, id?: string): RideOut[] => rides.filter((r) => r.pilot === pilot && r.variant === variant && (!id || r.id === id));
/** The same pilot, seed and mountain with round 10's rules. */
const twin = (r: RideOut): RideOut | undefined => rides.find((q) => q.pilot === r.pilot && q.id === r.id && q.seed === r.seed && q.variant === 'off');
const fin = (rs: RideOut[]): number => rs.filter((r) => r.finished).length / Math.max(1, rs.length);
const secs = (rs: RideOut[]): number => med(rs.filter((r) => r.finished).map((r) => r.seconds));
/** Paired change in seconds (both finished), median. */
const dSecs = (rs: RideOut[]): number => med(rs.flatMap((r) => (r.finished && twin(r)?.finished ? [r.seconds - twin(r)!.seconds] : [])));
/** The same, the mean (a median of a ride a moth never touched hides the ones it did). */
const dMean = (rs: RideOut[]): number => mean(rs.flatMap((r) => (r.finished && twin(r)?.finished ? [r.seconds - twin(r)!.seconds] : [])));
const placeMoved = (rs: RideOut[]): number => rs.filter((r) => twin(r) && twin(r)!.place !== r.place).length / Math.max(1, rs.length);
const placeD = (rs: RideOut[]): number => mean(rs.flatMap((r) => (twin(r) ? [r.place - twin(r)!.place] : [])));

say(`# Round 11, mech0: the lab's tables (${ids.length} mountains: ${ids.join(', ')})`);
say();
say(`Raced: each pilot against eight riders of its mountain's bundled pool laid round its own anchor (two rides alone), the pool's records replayed as recorded (no pacer), with the live rules for the field (the slipstream bit, showdowns, and steals or, for gifts, the ghosts' gift). Seeds: ${labs[0]?.seeds} a pilot a mountain, the clumsy pilot ${labs[0]?.clumsy}. Seconds are finishers' medians; a change is the median of the same pilot, seed and mountain against round 10's rules (off).`);
say();
say('## Every pilot, all mountains together');
say();
say('| variant | pilot | rides | finish | median s | change s (paired median) | change s (paired mean) | falls/run | wards/run | dashes/run | lanterns lit/run | place moved | mean place change |');
say('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const v of variants)
  for (const p of ['expert', 'mid', 'novice', 'clumsy']) {
    const rs = sel(p, v);
    say(`| ${v} | ${p} | ${rs.length} | ${pc(fin(rs))} | ${n1(secs(rs))} | ${v === 'off' ? '' : n1(dSecs(rs), 2)} | ${v === 'off' ? '' : n1(dMean(rs), 2)} | ${n1(mean(rs.map((r) => r.falls)), 2)} | ${n1(mean(rs.map((r) => r.wards)), 2)} | ${n1(mean(rs.map((r) => r.dashes)), 1)} | ${n1(mean(rs.map((r) => r.lanterns)), 1)} | ${v === 'off' ? '' : pc(placeMoved(rs))} | ${v === 'off' ? '' : n1(placeD(rs), 2)} |`);
  }

say();
say('## The bars, by mountain');
say();
say("Spread: the bot's finishers across nine skills alone, and the expert, mid and novice pilots' raced finishers together (p90 / p10 of their times). Clumsy: its finish rate raced. Mid: its median time and the paired change.");
say();
say('| mountain | variant | bot finish | bot p10 s | bot p90 s | bots p90/p10 | pilots p90/p10 | clumsy finish | mid s | mid change s | expert-mid gap s | mid-novice gap s |');
say('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const id of ids)
  for (const v of variants) {
    const bs = bots.filter((b) => b.id === id && b.variant === v);
    const bf = bs.filter((b) => b.finished).map((b) => b.seconds);
    const spread = bs.length ? `${n1(pct(bf, 0.9) / pct(bf, 0.1), 3)}` : '-';
    const mid = secs(sel('mid', v, id));
    const pf = ['expert', 'mid', 'novice'].flatMap((q) => sel(q, v, id).filter((r) => r.finished).map((r) => r.seconds));
    say(`| ${id} | ${v} | ${bs.length ? `${bf.length}/${bs.length}` : '-'} | ${bs.length ? n1(pct(bf, 0.1)) : '-'} | ${bs.length ? n1(pct(bf, 0.9)) : '-'} | ${spread} | ${n1(pct(pf, 0.9) / pct(pf, 0.1), 3)} | ${pc(fin(sel('clumsy', v, id)))} | ${n1(mid)} | ${v === 'off' ? '' : n1(dSecs(sel('mid', v, id)), 2)} | ${n1(mid - secs(sel('expert', v, id)))} | ${n1(secs(sel('novice', v, id)) - mid)} |`);
  }

say();
say('## Use (raced; every pilot)');
say();
say('| variant | pilot | runs | used every run | uses/run | what it gave/run |');
say('| --- | --- | --- | --- | --- | --- |');
for (const v of variants) for (const pilot of ['mid', 'expert', 'novice', 'clumsy']) {
  const rs = sel(pilot, v).filter((r) => r.mech);
  if (!rs.length) continue;
  const m = (r: RideOut): Any => r.mech;
  let used: (r: RideOut) => number;
  let gave: string;
  if (v.startsWith('moths')) {
    used = (r) => m(r).moths;
    gave = `rows ${n1(mean(rs.map((r) => r.rows)))}, gusts ${n1(mean(rs.map((r) => m(r).gusts)), 2)}, cloaks ${n1(mean(rs.map((r) => m(r).cloaks)), 2)} (saves ${n1(mean(rs.map((r) => m(r).cloakSaves)), 2)}), lures ${n1(mean(rs.map((r) => m(r).lures)), 2)} (lights ${n1(mean(rs.map((r) => m(r).lureLights)), 1)}, ${n1(mean(rs.map((r) => m(r).lureUnits)), 0)} units); stands front/middle/back ${[0, 1, 2].map((k) => n1(mean(rs.map((r) => m(r).stands[k])), 2)).join('/')}`;
  } else if (v.startsWith('risk')) {
    used = (r) => m(r).riskMet;
    gave = `lines ${n1(mean(rs.map((r) => r.lines)), 1)}, met ${n1(mean(rs.map((r) => m(r).riskMet)), 2)}, lit ${n1(mean(rs.map((r) => m(r).riskLit)), 2)}, out ${n1(mean(rs.map((r) => m(r).riskOut)), 2)}, lamps ${n1(mean(rs.map((r) => m(r).riskLamps)), 1)}`;
  } else if (v.startsWith('gifts')) {
    used = (r) => m(r).gifts;
    gave = `gifts ${n1(mean(rs.map((r) => m(r).gifts)), 2)}, units ${n1(mean(rs.map((r) => m(r).giftUnits)), 0)} (round 10's steals ${n1(mean(sel('mid', 'off').map((r) => r.steals)), 2)} a run, 34 units each)`;
  } else {
    used = (r) => m(r).combos;
    gave = `combos paid ${n1(mean(rs.map((r) => m(r).combos)), 1)}, units ${n1(mean(rs.map((r) => m(r).comboUnits)), 0)}`;
  }
  say(`| ${v} | ${pilot} | ${rs.length} | ${pc(rs.filter((r) => used(r) > 0).length / rs.length)} | ${n1(mean(rs.map(used)), 2)} | ${gave} |`);
}

say();
say('## A clean rider without it against a sloppy rider with it');
say();
say("The mid pilot with the mechanic on and its hands off it (ignored), against the novice going for it and the clumsy pilot, same seeds, raced. 'Beats': the mid pilot's median time is quicker on that mountain; paired: the share of seeds it is quicker.");
say();
say('| variant | mountain | mid ignoring it s | novice with it s | clumsy with it s | mid beats novice | paired |');
say('| --- | --- | --- | --- | --- | --- | --- |');
for (const v of ['moths', 'risk'])
  for (const id of ids) {
    const ig = ignored.filter((r) => r.variant === `${v}-ignored` && r.id === id);
    const nv = sel('novice', v, id);
    const pairs = ig.filter((r) => nv.some((q) => q.seed === r.seed));
    const won = pairs.filter((r) => {
      const q = nv.find((x) => x.seed === r.seed)!;
      return r.finished && (!q.finished || r.seconds < q.seconds);
    }).length;
    say(`| ${v} | ${id} | ${n1(secs(ig))} | ${n1(secs(nv))} | ${n1(secs(sel('clumsy', v, id)))} | ${secs(ig) < secs(nv) ? 'yes' : 'NO'} | ${won}/${pairs.length} |`);
  }
for (const v of ['gifts', 'combo0.5', 'combo1'].filter((x) => variants.includes(x)))
  for (const id of ids) {
    const off = sel('mid', 'off', id);
    const nv = sel('novice', v, id);
    say(`| ${v} (mid with round 10's rules) | ${id} | ${n1(secs(off))} | ${n1(secs(nv))} | ${n1(secs(sel('clumsy', v, id)))} | ${secs(off) < secs(nv) ? 'yes' : 'NO'} | |`);
  }

say();
say('## Mid pilot, by mountain: use and lanterns');
say();
say('| mountain | variant | uses/run | lanterns lit/run | dashes/run | wards/run | falls/run |');
say('| --- | --- | --- | --- | --- | --- | --- |');
for (const id of ids)
  for (const v of variants) {
    const rs = sel('mid', v, id);
    const use = (r: RideOut): number => (!r.mech ? 0 : v.startsWith('moths') ? r.mech.moths : v.startsWith('risk') ? r.mech.riskLit : v.startsWith('gifts') ? r.mech.gifts : r.mech.combos);
    say(`| ${id} | ${v} | ${v === 'off' ? '' : n1(mean(rs.map(use)), 2)} | ${n1(mean(rs.map((r) => r.lanterns)), 1)} | ${n1(mean(rs.map((r) => r.dashes)), 1)} | ${n1(mean(rs.map((r) => r.wards)), 2)} | ${n1(mean(rs.map((r) => r.falls)), 2)} |`);
  }

say();
say('## The bars, summed over the mountains');
say();
say("Section 2's depth bars: the clumsy pilot's finish rate and the field's spread within 10% of round 10's (off); a clean rider without it beats a sloppy rider with it; the mid pilot uses it every run. Spread is the mean over the mountains of each mountain's p90/p10. 'Place moved' is the share of the mid pilot's raced rides whose place in its field of nine differs from the same seed with round 10's rules; the placebo (one lantern unit a banked combo, nothing a rider would feel) is the lab's floor for it, since any change at all sends a ride down another path.");
say();
say('| variant | clumsy finish | bots p90/p10 | pilots p90/p10 | mid change s | novice change s | mid uses it every run | mid place moved | clean beats sloppy |');
say('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const v of variants) {
  const spreadOf = (who: 'bots' | 'pilots'): number =>
    mean(
      ids
        .map((id) => {
          const xs = who === 'bots' ? bots.filter((b) => b.id === id && b.variant === v && b.finished).map((b) => b.seconds) : ['expert', 'mid', 'novice'].flatMap((q) => sel(q, v, id).filter((r) => r.finished).map((r) => r.seconds));
          return xs.length ? pct(xs, 0.9) / pct(xs, 0.1) : NaN;
        })
        .filter((x) => Number.isFinite(x)),
    );
  const mids = sel('mid', v);
  const useOf = (r: RideOut): number => (!r.mech ? 0 : v.startsWith('moths') ? r.mech.moths : v.startsWith('risk') ? r.mech.riskMet : v.startsWith('gifts') ? r.mech.gifts : r.mech.combos);
  let beats = '';
  if (v.startsWith('moths') || v.startsWith('risk')) beats = `${ids.filter((id) => secs(ignored.filter((r) => r.variant === `${v}-ignored` && r.id === id)) < secs(sel('novice', v, id))).length} of ${ids.length}`;
  else if (v !== 'off') beats = `${ids.filter((id) => secs(sel('mid', 'off', id)) < secs(sel('novice', v, id))).length} of ${ids.length}`;
  const on = v !== 'off';
  say(`| ${v} | ${pc(fin(sel('clumsy', v)))} | ${n1(spreadOf('bots'), 3)} | ${n1(spreadOf('pilots'), 3)} | ${on ? n1(dSecs(mids), 2) : ''} | ${on ? n1(dSecs(sel('novice', v)), 2) : ''} | ${on ? pc(mids.filter((r) => useOf(r) > 0).length / Math.max(1, mids.length)) : ''} | ${on ? pc(placeMoved(mids)) : ''} | ${beats} |`);
}

writeFileSync(`${OUT}/lab-tables.md`, lines.join('\n') + '\n');
console.log(`\nwrote ${OUT}/lab-tables.md`);
