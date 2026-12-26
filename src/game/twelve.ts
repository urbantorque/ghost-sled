import { ROSTER, type Rider, riderByKey } from '../bot/roster';
import { LANTERNFALL_PAGE, almanacOpens } from './almanac';
import { MOUNTAINS, type MountainDef } from '../sim/mountains';
import { medalsAt, medalsToStep } from './medals';
import type { FieldPick } from './field';
import type { PoolGhostData } from './ghostdata';
import { type Standing, aheadOf, clock, marginPhrase } from './standing';
import { GATES, gateOf, gateOn, groundOf } from './gates';
import { type UnlockSave, openGate, openerOf, unlockMark } from './unlock';
import { tt } from '../ui/deck/title';
import { calledName, tw } from '../ui/deck/twelve';
import { mountainName as nameOf, mountainShort } from '../ui/deck/names';
// (Round 10, the load lane: the times below are read from the pools' index, every rider without the record, not the
// eight pool files: those are a chunk each now, fetched for a run (pools.ts). Round 9's new mountains are in it for
// the album's rival stickers there, riderTimeOn; none of The Twelve calls one home.)
import INDEX from './poolindex.json';
import { type IndexRow, fromRow } from './poolrows';

// The Twelve: the campaign spine (round 7). Beat each signature rider on their home ground, one duel at a
// time, from the gentlest to The Hollow King. A duel is a normal run on that rider's home mountain in which
// their real pool record rides as your named rival; you beat them by reaching the line ahead of their
// time. The eleven others open Lanternfall, where the King waits, and after him one last race against all
// twelve at once.
//
// Nothing here touches the sim: a duel is a field with one promised record in it (field.ts `promised`), and
// the last race is a field of the twelve records Lanternfall's pool already holds. Progress is two optional
// fields in the save.
//
// Pure: no DOM, render or audio imports. Copy rules: names only, every number carries its label, no em
// dashes.

/** What the save keeps: the riders beaten (roster keys, in the order they fell) and the last race won. */
export interface TwelveSave {
  beaten: string[];
  crowned?: boolean;
}

/** A rider's real record in a mountain's pool, or null when the pool does not hold one. */
export function duelRecord(pool: readonly PoolGhostData[], rider: Rider): PoolGhostData | null {
  return pool.find((g) => g.name === rider.name && !!g.record) ?? null;
}

/** A pool ghost's finish as a standing (a run that did not finish stands by its distance). */
export function poolStanding(g: Pick<PoolGhostData, 'distance' | 'finishTick'>): Standing {
  return { time: typeof g.finishTick === 'number' && g.finishTick > 0 ? g.finishTick / 60 : null, distance: g.distance };
}

/** The bundled pools by mountain id, as their index holds them (no records: the duels ride the records pools.ts
 *  fetches). Every bundled rider has a record (tests/pools.test.ts), so a row here is a record there. */
const POOLS: Record<string, { ghosts: PoolGhostData[] }> = Object.fromEntries(
  Object.entries((INDEX as unknown as { pools: Record<string, IndexRow[]> }).pools ?? {}).map(([id, rows]) => [id, { ghosts: rows.map(fromRow) }]),
);

/** A rider's row in a bundled pool's index (duelRecord's pick, read without the record). */
function rowOf(pool: readonly PoolGhostData[], rider: Rider): PoolGhostData | null {
  return pool.find((g) => g.name === rider.name) ?? null;
}

/** A signature rider's time on any bundled mountain (seconds), or null with no finished record there: what a rival
 *  sticker asks you to beat (album.ts). */
export function riderTimeOn(r: Rider, mountainId: string): number | null {
  const pool = POOLS[mountainId]?.ghosts;
  const g = pool ? rowOf(pool, r) : null;
  return g ? poolStanding(g).time : null;
}

/** A rider's time on their own home ground in the bundled pools (seconds), or null with no finished record. */
export function homeTime(r: Rider): number | null {
  const pool = POOLS[MOUNTAINS[r.home]?.id ?? '']?.ghosts;
  const g = pool ? rowOf(pool, r) : null;
  return g ? poolStanding(g).time : null;
}

/**
 * The ladder's order: the time to beat falls with every rung. Each rider stands by their real record on their
 * home ground, slowest first, so the next duel is never an easier time than the last (ordered by the
 * roster's skill, the third duel asked for a quicker time than the eleventh: the bot's variance is wider than
 * the gap between two riders). Whoever's home is the finale closes it whatever their time: the King is the
 * twelfth, on Lanternfall. Read from the records, so a re-ride of the pools re-orders the ladder by itself;
 * should any of the eleven have no finished record at home, the whole ladder falls back on the roster's skill.
 */
export function ladderOrder(riders: readonly Rider[], time: (r: Rider) => number | null = homeTime): Rider[] {
  const last = (r: Rider): number => (MOUNTAINS[r.home]?.finale ? 1 : 0);
  const bySkill = (a: Rider, b: Rider): number => last(a) - last(b) || a.skill - b.skill || (a.key < b.key ? -1 : 1);
  const times = new Map<Rider, number>();
  for (const r of riders) {
    const t = time(r);
    if (t !== null && Number.isFinite(t)) times.set(r, t);
    else if (!last(r)) return [...riders].sort(bySkill);
  }
  return [...riders].sort((a, b) => last(a) - last(b) || (last(a) ? 0 : times.get(b)! - times.get(a)!) || bySkill(a, b));
}

/** The ladder: the seven who guard a mountain in the order the mountains open (gates.ts), then the four who guard none,
 *  slowest home time first, and The Hollow King (home Lanternfall) always the last. Progress is kept by rider
 *  (TwelveSave.beaten holds roster keys), never by rung, so a save made on another order keeps everyone it beat. */
export const TWELVE: readonly Rider[] = [...GATES.map((g) => riderByKey(g.rider)!), ...ladderOrder(ROSTER.filter((r) => !gateOf(r.key)))];

/** A rider's time where they are raced, eased as they ride it there (gates.ts), or null with no finished record. */
export function groundTime(r: Rider): number | null {
  const t = riderTimeOn(r, MOUNTAINS[groundOf(r)]?.id ?? '');
  return t === null ? null : t * (gateOf(r.key)?.ease ?? 1);
}

/** The rider whose duel closes the ladder. */
export const KING = TWELVE[TWELVE.length - 1];

/** How many must fall before Lanternfall opens: everyone but the King. */
export const TWELVE_GATE = TWELVE.length - 1;

/** A saved value read safely: unknown keys and repeats are dropped, an old save reads as nobody beaten. */
export function readTwelve(v: unknown): TwelveSave {
  const out: TwelveSave = { beaten: [] };
  if (!v || typeof v !== 'object') return out;
  const p = v as { beaten?: unknown; crowned?: unknown };
  if (Array.isArray(p.beaten)) for (const k of p.beaten) if (typeof k === 'string' && riderByKey(k) && !out.beaten.includes(k)) out.beaten.push(k);
  // The last race is ridden after the King: a save cannot hold the crown without him.
  if (p.crowned === true && out.beaten.length >= TWELVE.length) out.crowned = true;
  return out;
}

export function hasBeaten(t: TwelveSave | undefined, key: string): boolean {
  return !!t && t.beaten.includes(key);
}

/** The riders beaten, of the eleven who guard Lanternfall. */
export function gateCount(t: TwelveSave | undefined): number {
  return TWELVE.filter((r) => r !== KING && hasBeaten(t, r.key)).length;
}

/** Lanternfall is open: the eleven others have fallen. */
export function lanternfallOpen(t: TwelveSave | undefined): boolean {
  return gateCount(t) >= TWELVE_GATE;
}

/** Whether a named mountain is open to ride: the finale by The Twelve or by its Almanac page (round 8, almanac.ts
 *  LANTERNFALL_PAGE: a rider stuck on the eleventh duel still sees the finale's world), the others by a finish on the
 *  mountain before them (unlock.ts), or by ghosts passed.
 *  Riding it is not the King's duel: that still waits for eleven of The Twelve (nextDuel). */
export function mountainOpen(d: UnlockSave & { twelve?: TwelveSave; rank?: { xp: number; claimed: number } }, m: Pick<MountainDef, 'unlockGhosts' | 'finale'>): boolean {
  return m.finale ? lanternfallOpen(d.twelve) || almanacOpens(d, 'lanternfall') : unlockMark(d) >= m.unlockGhosts;
}

/** What a locked mountain's card says ("to unlock" is the card's own word for the lock). */
export function lockText(d: UnlockSave & { twelve?: TwelveSave; rank?: { xp: number; claimed: number } }, m: Pick<MountainDef, 'id' | 'unlockGhosts' | 'finale'>): string {
  if (mountainOpen(d, m)) return '';
  if (m.finale) {
    const v = Math.max(1, medalsToStep(LANTERNFALL_PAGE) - medalsAt(d.rank?.xp ?? 0));
    return tt(v === 1 ? 'title.lock.twelveOne' : 'title.lock.twelve', { n: TWELVE_GATE - gateCount(d.twelve), v });
  }
  // (ui/title.ts reads these words back for the quiet line: the deck's title.lock entries.)
  const from = openerOf(m);
  const guard = from ? riderByKey(gateOn(from.id)?.rider ?? '') : null;
  return from && guard ? tt('title.lock.beat', { name: calledName(guard.name), from: mountainShort(from.id) }) : '';
}

/** What rides next in the campaign. */
export type Duel = { kind: 'duel'; rider: Rider } | { kind: 'final' };

/**
 * The next duel: the gentlest unbeaten rider whose home mountain is open (`open`, by mountain index). The
 * ladder reads gentlest first, and a rider whose home is still locked waits without blocking the ones you
 * can reach: a new player starts on Pinecrest's riders and meets Sakura's once Sakura opens. After the
 * King, the last race; after that, nothing.
 */
export function nextDuel(t: TwelveSave | undefined, open: (mountain: number) => boolean): Duel | null {
  // (The King waits for the eleven whatever opened his mountain.)
  for (const r of TWELVE) if (!hasBeaten(t, r.key) && open(groundOf(r)) && (r !== KING || lanternfallOpen(t))) return { kind: 'duel', rider: r };
  if (TWELVE.every((r) => hasBeaten(t, r.key))) return t?.crowned ? null : { kind: 'final' };
  return null;
}

/** The gentlest unbeaten rider whose home is still locked, when nobody can be duelled yet (the card says
 *  what opens them). */
export function waitingRider(t: TwelveSave | undefined, open: (mountain: number) => boolean): Rider | null {
  if (nextDuel(t, open)) return null;
  return TWELVE.find((r) => !hasBeaten(t, r.key) && !open(groundOf(r))) ?? null;
}

/** The mountain (its index) the next duel or the last race is ridden on. */
export function duelMountain(d: Duel): number {
  return d.kind === 'final' ? KING.home : groundOf(d.rider);
}

/** Runs a save rides before its first duel: the short first race (shortrun.ts) teaches the sled, and the second run,
 *  Pinecrest whole, is Bram's. */
export const FIRST_DUEL_RUN = 1;

/** The duel a run on this mountain is, or null: its guard's while they are unbeaten (gates.ts), else the next duel's where
 *  this is its ground; none in a save's first FIRST_DUEL_RUN runs (`runs`: runs ridden before this one; omitted, nothing
 *  waits). */
export function duelOn(t: TwelveSave | undefined, mountain: number, open: (mountain: number) => boolean, runs?: number): Duel | null {
  if (runs !== undefined && runs < FIRST_DUEL_RUN && !t?.beaten.length) return null;
  const guard = open(mountain) ? riderByKey(gateOn(MOUNTAINS[mountain]?.id ?? '')?.rider ?? '') : null;
  if (guard && !hasBeaten(t, guard.key)) return { kind: 'duel', rider: guard };
  const d = nextDuel(t, open);
  return d && duelMountain(d) === mountain ? d : null;
}

/** Riders who may not ride in an ordinary field yet (round 8): The Hollow King is met first in his own duel, after
 *  eleven of The Twelve (field.ts FieldInput.withheld). */
export function withheldRiders(t: TwelveSave | undefined): string[] {
  return lanternfallOpen(t) ? [] : [KING.name];
}

/** The last race's field: all twelve, each on their real Lanternfall record, quickest first. The King is the
 *  rival. Your own best joins it in the app, as it does any field. */
export function finalField(pool: readonly PoolGhostData[]): FieldPick[] {
  const out: FieldPick[] = [];
  for (const r of TWELVE) {
    const g = duelRecord(pool, r);
    if (!g) continue;
    const s = poolStanding(g);
    const p: FieldPick = { name: g.name, kind: 'pool', score: g.score, record: g.record, role: 'pack', distance: g.distance };
    if (s.time !== null) p.time = s.time;
    if (r === KING) p.rival = true;
    out.push(p);
  }
  return out.sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity));
}

/** A duel is won by reaching the line ahead of the rider's time. A wreck never wins one, however far the
 *  rider's own run went. */
export function duelWon(you: Standing, them: Standing): boolean {
  return you.time !== null && aheadOf(you, them);
}

/** The guard of the mountain just ridden has fallen: the next one opens (unlock.ts). */
export function openFor(d: UnlockSave, fell: Rider | null): void {
  const g = fell ? gateOf(fell.key) : null;
  if (g) openGate(d, g.on);
}

/** What a run did to the campaign. */
export interface TwelveOutcome {
  /** The duel this run was (null: not one). */
  duel: Duel | null;
  /** The rider who fell, or null. */
  fell: Rider | null;
  /** The last race was won this run. */
  crowned: boolean;
  /** This run's win opened Lanternfall. */
  opened: boolean;
  /** How many of the twelve have fallen now. */
  beaten: number;
  /** The margin against the rider duelled ("by 1.2 s"), win or loss; null when it was the last race. */
  by: string | null;
  /** The rider duelled finished ahead of you. */
  lost: boolean;
}

/**
 * Settle a run against the campaign and write the save's record. `standings` are the field's riders as
 * they finished (by name). Idempotent: a revive and a second finish settle the same run again and a
 * rider already beaten stays beaten, so nothing pays or announces twice (`fell` is set only on the
 * settle that first beat them; the caller keeps the first outcome for its card).
 */
export function settleTwelve(t: TwelveSave, duel: Duel | null, you: Standing, standings: ReadonlyMap<string, Standing>): TwelveOutcome {
  const out: TwelveOutcome = { duel, fell: null, crowned: false, opened: false, beaten: t.beaten.length, by: null, lost: false };
  if (!duel) return out;
  if (duel.kind === 'final') {
    const all = TWELVE.map((r) => standings.get(r.name));
    if (!t.crowned && all.every((s) => s !== undefined && duelWon(you, s))) {
      t.crowned = true;
      out.crowned = true;
    }
    return out;
  }
  const them = standings.get(duel.rider.name);
  if (!them) return out;
  if (duelWon(you, them)) {
    out.by = marginPhrase(you, them);
    if (!hasBeaten(t, duel.rider.key)) {
      const was = lanternfallOpen(t);
      t.beaten.push(duel.rider.key);
      out.fell = duel.rider;
      out.opened = !was && lanternfallOpen(t);
    }
  } else {
    out.lost = true;
    out.by = aheadOf(them, you) ? marginPhrase(them, you) : null;
  }
  out.beaten = t.beaten.length;
  return out;
}

/** Gifts a rider pays when they fall, and the crown's. */
export const DUEL_GIFTS = 120;
export const CROWN_GIFTS = 200;

const mountainName = (i: number): string => (MOUNTAINS[i] ? nameOf(MOUNTAINS[i].id) : '');

/** The line as a duel starts: who, and the time to beat. Round 12 (R1): never a time slower than your own best there
 *  (`best`, seconds): "Beat 2:23.6" beside a best of 2:02.0 read as already done. A duel is won head to head, so that
 *  line says to finish ahead. */
export function duelStartLine(duel: Duel, them: Standing | null, best: number | null = null): { text: string; sub: string } {
  // (Round 10: the Twelve's deck. A duel is a race with one of The Twelve: "duel" is never said.)
  if (duel.kind === 'final') return { text: tw('twelve.start.final'), sub: tw('twelve.start.finalSub') };
  const where = mountainName(groundOf(duel.rider));
  const time = them?.time ?? null;
  const beat = time !== null && !(best !== null && best > 0 && best <= time);
  return { text: tw('twelve.start.race', { name: calledName(duel.rider.name) }), sub: beat && time !== null ? tw('twelve.start.beat', { time: clock(time), mountain: where }) : tw('twelve.start.ahead', { mountain: where }) };
}

/** How the ladder stands, in a sentence: "3 of 12 beaten", "The Twelve are beaten". */
export function tallyLine(t: TwelveSave | undefined): string {
  const n = t?.beaten.length ?? 0;
  if (t?.crowned) return tw('twelve.tally.crowned');
  return n >= TWELVE.length ? tw('twelve.tally.all') : tw('twelve.tally', { n, of: TWELVE.length });
}

/** What is left before the King, for the card's hook ("3 more and the King rides"). */
export function gateLine(t: TwelveSave | undefined, ridden = false): string | null {
  const left = TWELVE_GATE - gateCount(t);
  if (left <= 0) return hasBeaten(t, KING.key) ? null : tw('twelve.hook.waits', { name: KING.name, mountain: mountainName(KING.home) });
  // (Round 9: Lanternfall already open to ride by its Almanac page, what the eleven open is the King's duel, so the line
  // names him; "1 more opens Lanternfall" sat under a Lanternfall chip drawn open.)
  if (ridden) return tw('twelve.hook.before', { n: left, name: KING.name });
  return tw('twelve.hook.open', { n: left, mountain: mountainName(KING.home) });
}

/** The results' line for a duel: who fell and what that leaves, or how close it was. */
export function outcomeLine(o: TwelveOutcome, ridden = false): string | null {
  if (o.crowned) return tw('twelve.out.crowned');
  if (!o.duel) return null;
  if (o.duel.kind === 'final') return tw('twelve.out.final');
  const name = o.duel.rider.name;
  if (o.fell) {
    // (Lanternfall open to ride by its Almanac page before this duel: the eleventh opens the King's duel, not the mountain.)
    if (o.opened) return ridden ? tw('twelve.out.kingWaits', { name, king: KING.name, mountain: mountainName(KING.home) }) : tw('twelve.out.opens', { name, mountain: mountainName(KING.home) });
    if (o.fell === KING) return tw('twelve.out.lastLeft', { name });
    return tw('twelve.out.beaten', { name, n: o.beaten, of: TWELVE.length });
  }
  if (o.lost) return o.by ? tw('twelve.out.heldBy', { name, by: o.by }) : tw('twelve.out.held', { name });
  return null;
}
