// Round 11, the lab's tables for the lamplit line and the ghosts' gift, from mech-lab.ts's JSON (one a mountain under
// shots/r11/mech1/lab/). Prints them and writes shots/r11/mech1/lab-tables.md.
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
// (A tagged sweep's file joins its mountain's: a variant it rode again is that sweep's alone.)
const labs: Any[] = [];
for (const l of files) {
  const at = labs.find((q) => q.id === l.id);
  if (!at) labs.push({ ...l });
  else {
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
/** The same pilot, seed and mountain with another variant (round 10's rules by default). */
const twin = (r: RideOut, v = 'off'): RideOut | undefined => rides.find((q) => q.pilot === r.pilot && q.id === r.id && q.seed === r.seed && q.variant === v);
const fin = (rs: RideOut[]): number => rs.filter((r) => r.finished).length / Math.max(1, rs.length);
const secs = (rs: RideOut[]): number => med(rs.filter((r) => r.finished).map((r) => r.seconds));
/** Paired change in seconds (both finished) against variant `v`, median and mean. */
const pairs = (rs: RideOut[], v = 'off'): number[] => rs.flatMap((r) => (r.finished && twin(r, v)?.finished ? [r.seconds - twin(r, v)!.seconds] : []));
const placeMoved = (rs: RideOut[]): number => rs.filter((r) => twin(r) && twin(r)!.place !== r.place).length / Math.max(1, rs.length);
const placeD = (rs: RideOut[]): number => mean(rs.flatMap((r) => (twin(r) ? [r.place - twin(r)!.place] : [])));
const m = (r: RideOut): Any => r.mech ?? { met: 0, lit: 0, out: 0, lamps: 0, lineUnits: 0, gifts: 0, giftUnits: 0, outs: {} };

say(`# Round 11, mech1: the lab's tables (${ids.length} mountains: ${ids.join(', ')})`);
say();
say(`Raced: each pilot against eight riders of its mountain's bundled pool laid round its own anchor (two rides alone), the pool's records replayed as recorded (no pacer), with the live rules for the field (the slipstream bit, showdowns, and the steal, or with the new rules the gift in its place). Variants: off (round 10's rules), gifts (runs 1 to 5: the gift, no lines), final (run 6 on: the gift and the lamplit lines), placebo (the new rules with a gift of one unit and one point, no lines: the noise floor). Seeds: ${labs[0]?.seeds} a pilot a mountain, the clumsy pilot ${labs[0]?.clumsy}. Seconds are finishers' medians; a change is paired (the same pilot, seed and mountain) against off unless named.`);
say();
say('## Every pilot, all mountains together');
say();
say('| variant | pilot | rides | finish | median s | change s (median / mean) | falls/run | wards/run | dashes/run | lanterns lit/run | place moved | mean place change |');
say('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const v of variants)
  for (const p of ['expert', 'mid', 'novice', 'clumsy']) {
    const rs = sel(p, v);
    const d = pairs(rs);
    say(`| ${v} | ${p} | ${rs.length} | ${pc(fin(rs))} | ${n1(secs(rs))} | ${v === 'off' ? '' : `${n1(med(d), 2)} / ${n1(mean(d), 2)}`} | ${n1(mean(rs.map((r) => r.falls)), 2)} | ${n1(mean(rs.map((r) => r.wards)), 2)} | ${n1(mean(rs.map((r) => r.dashes)), 1)} | ${n1(mean(rs.map((r) => r.lanterns)), 1)} | ${v === 'off' ? '' : pc(placeMoved(rs))} | ${v === 'off' ? '' : n1(placeD(rs), 2)} |`);
  }

say();
say('## The lamplit line (final), by pilot and mountain');
say();
say("Lines: standing on the course this run (a legend's stretch drops one). Met: a first lamp taken. Out: the line went dark after its first lamp, by why. Units: lantern lit by lines a run. The line's own worth: the mid pilot's time with the final rules against the same seed with the gift alone (paired), so the gift's share is out of it.");
say();
say('| mountain | pilot | lines | met/run | lit/run | out/run | out: fall, ward, bump, scrape, boost, miss | units/run | change vs gift alone s (median / mean) |');
say('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const id of [...ids, 'all'])
  for (const p of ['mid', 'expert', 'novice', 'clumsy']) {
    const rs = sel(p, 'final', id === 'all' ? undefined : id);
    if (!rs.length) continue;
    const o = (k: string): string => n1(mean(rs.map((r) => m(r).outs?.[k] ?? 0)), 2);
    const d = pairs(rs, 'gifts');
    say(`| ${id} | ${p} | ${n1(mean(rs.map((r) => r.lines)), 1)} | ${n1(mean(rs.map((r) => m(r).met)), 2)} | ${n1(mean(rs.map((r) => m(r).lit)), 2)} | ${n1(mean(rs.map((r) => m(r).out)), 2)} | ${['fall', 'ward', 'bump', 'scrape', 'boost', 'miss'].map(o).join(', ')} | ${n1(mean(rs.map((r) => m(r).lineUnits)), 0)} | ${n1(med(d), 2)} / ${n1(mean(d), 2)} |`);
  }

say();
say('## The gift, by pilot');
say();
say("Gifts a run and the lantern they lit, against round 10's steals (off: 0.6 m, twice a run at most, 34 units each).");
say();
say('| variant | pilot | gifts/run | units/run | steals/run (off) | steal units/run (off) | runs with a gift |');
say('| --- | --- | --- | --- | --- | --- | --- |');
for (const v of variants.filter((x) => x !== 'off'))
  for (const p of ['mid', 'expert', 'novice', 'clumsy']) {
    const rs = sel(p, v);
    const off = sel(p, 'off');
    say(`| ${v} | ${p} | ${n1(mean(rs.map((r) => m(r).gifts)), 2)} | ${n1(mean(rs.map((r) => m(r).giftUnits)), 0)} | ${n1(mean(off.map((r) => r.steals)), 2)} | ${n1(mean(off.map((r) => r.steals * 34)), 0)} | ${pc(rs.filter((r) => m(r).gifts > 0).length / Math.max(1, rs.length))} |`);
  }

say();
say('## A clean rider without it against a sloppy rider with it');
say();
say("The mid pilot with the final rules and its hands off the line (it never goes for one), against the novice going for every other line and the clumsy pilot, same seeds, raced. 'Beats': the mid pilot's median time is quicker on that mountain; paired: the share of seeds it is quicker.");
say();
say('| mountain | mid ignoring it s | novice with it s | clumsy with it s | mid beats novice | paired |');
say('| --- | --- | --- | --- | --- | --- |');
for (const id of ids) {
  const ig = ignored.filter((r) => r.variant === 'final-ignored' && r.id === id);
  const nv = sel('novice', 'final', id);
  const ps = ig.filter((r) => nv.some((q) => q.seed === r.seed));
  const won = ps.filter((r) => {
    const q = nv.find((x) => x.seed === r.seed)!;
    return r.finished && (!q.finished || r.seconds < q.seconds);
  }).length;
  say(`| ${id} | ${n1(secs(ig))} | ${n1(secs(nv))} | ${n1(secs(sel('clumsy', 'final', id)))} | ${secs(ig) < secs(nv) ? 'yes' : 'NO'} | ${won}/${ps.length} |`);
}

say();
say('## The bars, by mountain');
say();
say("Spread: the bot's finishers across nine skills alone, and the expert, mid and novice pilots' raced finishers together (p90 / p10 of their times). Clumsy: its finish rate raced. Mid: its median time and the paired change.");
say();
say('| mountain | variant | bot finish | bots p90/p10 | pilots p90/p10 | clumsy finish | mid s | mid change s | expert-mid gap s | mid-novice gap s |');
say('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const id of ids)
  for (const v of variants) {
    const bs = bots.filter((b) => b.id === id && b.variant === v);
    const bf = bs.filter((b) => b.finished).map((b) => b.seconds);
    const mid = secs(sel('mid', v, id));
    const pf = ['expert', 'mid', 'novice'].flatMap((q) => sel(q, v, id).filter((r) => r.finished).map((r) => r.seconds));
    say(`| ${id} | ${v} | ${bs.length ? `${bf.length}/${bs.length}` : '-'} | ${bs.length ? n1(pct(bf, 0.9) / pct(bf, 0.1), 3) : '-'} | ${n1(pct(pf, 0.9) / pct(pf, 0.1), 3)} | ${pc(fin(sel('clumsy', v, id)))} | ${n1(mid)} | ${v === 'off' ? '' : n1(med(pairs(sel('mid', v, id))), 2)} | ${n1(mid - secs(sel('expert', v, id)))} | ${n1(secs(sel('novice', v, id)) - mid)} |`);
  }

say();
say('## The bars, summed over the mountains');
say();
say("Section 2's depth bars: the clumsy pilot's finish rate and the field's spread within 10% of round 10's (off); a clean rider without it beats a sloppy rider with it; the mid pilot uses it every run (final: a line met or a gift taken; the line alone in brackets). Spread is the mean over the mountains of each mountain's p90/p10. 'Place moved' is the share of the mid pilot's raced rides whose place in its field of nine differs from the same seed with round 10's rules; the placebo is the lab's floor for it.");
say();
say('| variant | clumsy finish | bots p90/p10 | pilots p90/p10 | mid change s (median / mean) | novice change s (median / mean) | mid uses it every run | mid place moved | clean beats sloppy |');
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
  const on = v !== 'off';
  const used = mids.filter((r) => m(r).met > 0 || m(r).gifts > 0).length / Math.max(1, mids.length);
  const usedLine = mids.filter((r) => m(r).met > 0).length / Math.max(1, mids.length);
  const beats = v === 'final' ? `${ids.filter((id) => secs(ignored.filter((r) => r.variant === 'final-ignored' && r.id === id)) < secs(sel('novice', 'final', id))).length} of ${ids.length}` : on ? `${ids.filter((id) => secs(sel('mid', 'off', id)) < secs(sel('novice', v, id))).length} of ${ids.length}` : '';
  const dm = pairs(mids);
  const dn = pairs(sel('novice', v));
  say(`| ${v} | ${pc(fin(sel('clumsy', v)))} | ${n1(spreadOf('bots'), 3)} | ${n1(spreadOf('pilots'), 3)} | ${on ? `${n1(med(dm), 2)} / ${n1(mean(dm), 2)}` : ''} | ${on ? `${n1(med(dn), 2)} / ${n1(mean(dn), 2)}` : ''} | ${on ? `${pc(used)}${v === 'final' ? ` (${pc(usedLine)})` : ''}` : ''} | ${on ? pc(placeMoved(mids)) : ''} | ${beats} |`);
}

writeFileSync(`${OUT}/lab-tables.md`, lines.join('\n') + '\n');
console.log(`\nwrote ${OUT}/lab-tables.md`);
