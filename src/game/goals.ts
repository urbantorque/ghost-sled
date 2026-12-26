import { MOUNTAINS } from '../sim/mountains';
import { type Board, type NextMedal, NEAR_MEDAL_S, NEAR_RUNG_S, STAGES, bestStanding, nextMedal, spotOn } from './ladder';
import { heldOn } from './medals';
import { NAMED_FROM } from './reached';
import { type SaveData, oldRules } from './save';
import type { RecentRun } from './spinesave';
import { duelMountain, duelOn, groundTime, mountainOpen, nextDuel, withheldRiders } from './twelve';
import { gateOn, groundOf } from './gates';
import { riderByKey } from '../bot/roster';
import { calledName } from '../ui/deck/twelve';
import { tr } from '../ui/deck/results';
import { tt } from '../ui/deck/title';
import { nb } from '../ui/words';
import { clock, gapSeconds } from './standing';
import { nextMountain, openerOf } from './unlock';
import { medalWord, mountainName, mountainShort } from '../ui/deck/names';
import { raceName } from '../ui/deck/twelve';

// The next run (round 8, G5): every goal the results could name, whether your last runs put it in reach, and the
// rule that picks the card's ONE primary button. The bars harness (scripts/playtest/r8career.ts) judges reach the
// same way from the pilots' own runs: a goal is in reach when one of your last runs (save.recent) came that close.
//
// The rule, first that applies (DECISIONS 512: medals are the one ladder, so missions, contracts, levels and the day's
// goals are no longer reasons to ride; they pay their gifts unsaid):
//   1. Rematch <rider>: this run lost to a named rival within reach (a duel by 3 s or less, the grudge or the run's
//      rival by 2 s or 50 m).
//   2. Race <rider>: the next of The Twelve is within reach of your times there (0.4 s).
//   3. Ride again, for the mountain this finish opens, else for the medal nearest to hand here ("Silver is 3.4 s away"),
//      else, with every medal here gold, for the rider above you.
//   4. Today's race, where nothing here is left to win.
//
// Round 10 (D1): a new player's first finishes never lead away. The first (the save's runs at 1 once it settles) is
// Run Again, its reason the next mountain's ghosts ("Pass 2 more ghosts to open Frostfang"), never a rematch, a
// mission or the Daily; the Daily is the button from the third run on (DAILY_FROM_RUNS). A save's runs at 0 is a
// settle that counted no run (a test's save): nothing is held back there. The level is shown from 1 (levelOf).
//
// Pure: no DOM, render or audio imports.

export type GoalKind = 'rematch' | 'duel' | 'daily' | 'medal' | 'rung' | 'unlock' | 'home';

/** The Daily may be the results' button from this many runs (the word list's run 3). */
export const DAILY_FROM_RUNS = NAMED_FROM.daily;

/** The level a player reads for a Rider Rank page: a fresh save (page 0) is level 1. Display only; the save's rank
 *  is unchanged. */
export const levelOf = (page: number): number => page + 1;

/** A mountain's short name, as a button and a reason say it: "Frostfang", "Ember", "Sakura". */
export const shortMountain = (name: string): string => name.replace(/ (Glacier|Peak|Ridge)$/, '');

/** The save's first finish has settled (its runs at 1): the results name only what the run showed. */
export const firstFinish = (runs: number | undefined): boolean => runs === 1;

export interface NextGoal {
  kind: GoalKind;
  /** The card's words ("Finish: Ride 2,000 m in one run", "Rank 7: SparkleCedar, 1.2 s up"). */
  text: string;
  /** How short, as the card says it ("12 m short", "0.4 s"), or ''. */
  short: string;
  reachable: boolean;
  /** How near, as a share of the way still to go (0 is there): the rule's tie-break. */
  gap: number;
  /** Names the card says it with (a rider, a medal, a mountain). */
  names: string[];
  /** An unlock's mountain id. */
  id?: string;
}

export interface PrimaryButton {
  kind: 'rematch' | 'duel' | 'daily' | 'home' | 'again';
  text: string;
  /** The line under it: the goal it is for ("12 m short", "Page 8 is 60 away"), or null. */
  sub: string | null;
  aria: string;
  /** The goal it names. */
  goal: { kind: GoalKind; names: string[]; /** The mountain a ride home goes to. */ id?: string } | null;
}

/** How this run ended against a named rival, when it lost to one. */
export interface LostTo {
  name: string;
  kind: 'duel' | 'grudge' | 'rival';
  /** Seconds behind (both finished), else metres. */
  seconds: number | null;
  metres: number | null;
}

export interface GoalContext {
  key: string;
  /** The named mountain's index, -1 for a Daily or a Cup. */
  mi: number;
  day: string;
  /** The mountain's ladder (a named mountain). */
  board: Board | null;
  /** This run's finish and its stages' own seconds, for how far off the next medal was (absent on the title). */
  run?: { time: number | null; laps: readonly number[] };
  /** This run lost to a named rival. */
  lostTo: LostTo | null;
  duelWon: boolean;
  /** The day's Daily is ready to ride (its pool generated). */
  dailyReady: boolean;
  /** After today's race with nothing left near there: the mountain to go back to (homeGoal). */
  home?: HomeGoal | null;
}

/** The mountain whose next goal is nearest your best there, and that goal in words. */
export interface HomeGoal {
  id: string;
  why: string;
  gap: number;
  names: string[];
}

/** Where to go after today's race, once its gold is won or its next medal is more than one good run away: of the mountains
 *  open to you and ridden to the line, the one whose next medal, or whose rider just above you, is nearest your best.
 *  Null when none is within one good run. */
export function homeGoal(d: SaveData, open: readonly string[], boardOn: (id: string) => Board | null): HomeGoal | null {
  let at: HomeGoal | null = null;
  const take = (g: HomeGoal): void => {
    if (!at || g.gap < at.gap) at = g;
  };
  for (const id of open) {
    const time = d.best[id]?.time ?? null;
    const board = time === null ? null : boardOn(id);
    if (time === null || !board) continue;
    const n = nextMedal(board, heldOn(d, id), { time, laps: [] });
    if (n && nearBest(n, time)) take({ id, why: medalGoalWords(n), gap: Math.max(0, time - n.time), names: [medalWord(n.medal)] });
    const up = spotOn(board, bestStanding(d.best[id])).next;
    const gap = up && up.standing.time !== null ? time - up.standing.time : Infinity;
    if (up && gap <= NEAR_RUNG_S && !withheldRiders(d.twelve).includes(up.name)) take({ id, why: tr('results.goal.ahead', { name: up.name, gap: secs(gap) }), gap: Math.max(0, gap), names: [up.name] });
  }
  return at;
}

export const REMATCH_DUEL_S = 3;
export const REMATCH_S = 2;
export const REMATCH_M = 50;
/** The next duel is in reach when one of your recent runs on its mountain came within this of the rider's time (s). */
export const REACH_DUEL_S = 0.4;

/** A small gap in words: "0.4 s", or "a whisker" under a tenth ("0.0 s ahead" read as level). */
const secs = (gap: number): string => (gap < 0.05 ? tr('results.goal.little') : tr('results.goal.secs', { s: gap.toFixed(1) }));

/** A medal as a goal says it, with how far off it was: "Silver is 3.4 s away", "Gold in stage 2 is 0.4 s away". Out of
 *  reach of one good run, or with no run to set against it, the time that takes it: "Silver is 1:48.0". */
export function medalGoalWords(n: Pick<NextMedal, 'at' | 'medal' | 'time' | 'gap' | 'near'>): string {
  const medal = medalWord(n.medal);
  const what = n.at >= STAGES ? medal : tr('results.goal.medalStage', { medal, n: n.at + 1 });
  return nb(n.gap === null || !n.near ? tr('results.goal.medalTime', { what, time: clock(n.time) }) : tr('results.goal.medalGap', { what, gap: secs(n.gap) }));
}

/** Whether your best here is one good run from a medal of the whole run's: the goal the title and the results both keep to,
 *  whatever the last run was. */
const nearBest = (n: Pick<NextMedal, 'at' | 'time'>, best: number | null): boolean => best !== null && n.at >= STAGES && best - n.time <= NEAR_MEDAL_S;

/** How near the next mountain reads beside the other goals (a gap of 0 is there, 1 far off): one finish away. */
const UNLOCK_GAP = 0.1;

/** Every goal the card could name after a run, with its reach. */
export function nextGoals(d: SaveData, ctx: GoalContext): NextGoal[] {
  const out: NextGoal[] = [];
  const recent = d.recent ?? [];
  const open = (i: number): boolean => mountainOpen(d, MOUNTAINS[i]);
  const quickest = (key: string): number | null => {
    const ts = recent.filter((r) => r.k === key && r.t !== null).map((r) => r.t as number);
    return ts.length ? Math.min(...ts) : null;
  };
  // (The next mountain, a goal only on the one whose finish opens it: unlock.ts. Always in reach: any finish does it. On a
  // first finish it is the only goal, and always the reason.)
  const next = nextMountain(d);
  if (next && MOUNTAINS[ctx.mi]?.id === next.from.id) {
    const { mountain: to, from } = next;
    out.push({ kind: 'unlock', text: tr('results.reason.finish', { from: guardOf(from.id), mountain: mountainShort(to.id) }), short: '', reachable: true, gap: UNLOCK_GAP, names: [mountainName(to.id)], id: to.id });
  }
  if (firstFinish(d.runs)) return out;
  // 1. A rematch.
  if (ctx.lostTo) {
    const l = ctx.lostTo;
    const near = l.seconds !== null ? l.seconds <= (l.kind === 'duel' ? REMATCH_DUEL_S : REMATCH_S) : l.metres !== null && l.metres <= REMATCH_M;
    out.push({ kind: 'rematch', text: tr('results.button.rematch', { rider: l.name }), short: l.seconds !== null ? tr('results.goal.behindS', { s: l.seconds.toFixed(1) }) : tr('results.goal.behindM', { m: Math.round(l.metres ?? 0) }), reachable: near, gap: l.seconds !== null ? l.seconds / 10 : (l.metres ?? 999) / 500, names: [l.name] });
  }
  // 2. The next duel.
  // (Its guard first, on a mountain whose guard still stands: gates.ts.)
  const nd = (ctx.mi >= 0 ? duelOn(d.twelve, ctx.mi, open) : null) ?? nextDuel(d.twelve, open);
  if (nd?.kind === 'duel') {
    const rt = groundTime(nd.rider);
    const q = quickest(MOUNTAINS[groundOf(nd.rider)].id);
    const gap = rt !== null && q !== null ? q - rt : Infinity;
    // (Round 9: the duel's line names where it rides, not the rider's time: a duel is won head to head, and the rider's
    // slower time beside your faster best read as already beaten, DECISIONS 391.)
    // (Round 9: the duel this run just lost, again, is a rematch, said as one.)
    const again = ctx.lostTo?.kind === 'duel' && ctx.lostTo.name === nd.rider.name;
    out.push({ kind: 'duel', text: tr(again ? 'results.button.rematch' : 'results.button.race', { rider: raceName(nd.rider.name) }), id: MOUNTAINS[duelMountain(nd)].id, short: mountainShort(MOUNTAINS[duelMountain(nd)].id), reachable: gap <= REACH_DUEL_S, gap: Number.isFinite(gap) ? Math.max(0, gap) / 10 : 1, names: [nd.rider.name] });
  }
  // 3. Today's race.
  // (Round 10: not on a new player's first finishes: the Daily is offered from DAILY_FROM_RUNS.)
  const dailyNow = d.runs === 0 || d.runs >= DAILY_FROM_RUNS;
  if (dailyNow && ctx.dailyReady && !ctx.key.startsWith('daily:') && !recentDaily(recent, ctx.day)) out.push({ kind: 'daily', text: tr('results.button.daily'), short: '', reachable: true, gap: 0.05, names: [tr('results.event.daily')] });
  if (ctx.home) out.push({ kind: 'home', id: ctx.home.id, text: tr('results.button.ride', { mountain: mountainShort(ctx.home.id) }), short: ctx.home.why, reachable: true, gap: ctx.home.gap, names: ctx.home.names });
  // 4. The medal nearest to hand here, or the rider just above you where that is nearer: a medal one good run away first,
  // then the rider, then the time a further medal takes.
  if (ctx.mi >= 0 && ctx.board) {
    const n = nextMedal(ctx.board, heldOn(d, ctx.key), ctx.run ?? null);
    const q = d.best[ctx.key]?.time ?? null;
    if (n) out.push({ kind: 'medal', text: medalGoalWords(n), short: '', reachable: true, gap: n.near ? 0.2 : nearBest(n, q) ? 0.25 : 0.6, names: [medalWord(n.medal)] });
    const spot = spotOn(ctx.board, bestStanding(d.best[ctx.key]));
    // (Never a rider the field withholds, whom the next run cannot hold.)
    if (spot.next && spot.next.standing.time !== null && q !== null && spot.rank !== null && !withheldRiders(d.twelve).includes(spot.next.name)) {
      const gap = q - spot.next.standing.time;
      out.push({ kind: 'rung', text: tr('results.goal.rung', { name: spot.next.name, place: ordinalOf(spot.rank - 1) }), short: secs(gap), reachable: gap <= NEAR_RUNG_S, gap: 0.3 + Math.max(0, gap) / 20, names: [spot.next.name] });
    }
  }
  return out;
}

/** Who guards a mountain, as a line calls them. */
const guardOf = (mountain: string): string => calledName(riderByKey(gateOn(mountain)?.rider ?? '')?.name ?? '');

function recentDaily(recent: readonly RecentRun[], day: string): boolean {
  return recent.some((r) => r.k === `daily:${day}`);
}

/** 1st, 2nd, 3rd: a place as a line says it. */
const ordinalOf = (n: number): string => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

/** A goal as the button's line says it: a player's words, every figure with its unit. */
export function goalWords(g: NextGoal): string {
  if (g.kind === 'rung') return tr('results.goal.ahead', { name: g.names[0], gap: g.short });
  return g.short ? tr('results.goal.default', { text: g.text, short: g.short }) : g.text;
}

/**
 * The card's one primary button (the rule in the header). Round 9: the button is always the run (Run Again, Rematch,
 * a race with one of The Twelve, Today's Daily); a mission is only ever its reason, never "Finish the mission" (read as
 * resuming a run just lost). Its kind stays the rule's, for the career harness's bars. Round 10: the words are the
 * results' deck's; a race with one of The Twelve is "Race Suki Ember" (they are not named duels); a first finish has
 * only the next mountain to name (nextGoals), so it is Run Again with that reason.
 */
export function primaryButton(goals: readonly NextGoal[]): PrimaryButton {
  const pick = (k: GoalKind): NextGoal | undefined => goals.filter((g) => g.kind === k && g.reachable).sort((a, b) => a.gap - b.gap)[0];
  const said = (g: NextGoal): PrimaryButton['goal'] => ({ kind: g.kind, names: g.names });
  const again = tr('results.button.again');
  const againAria = tr('results.aria.again');
  const rematch = pick('rematch');
  if (rematch) return { kind: 'rematch', text: rematch.text, sub: rematch.short, aria: tr('results.aria.rematch', { text: rematch.text, short: rematch.short }), goal: said(rematch) };
  const duel = pick('duel');
  if (duel) {
    const where = duel.short ? tr('results.reason.duel', { mountain: duel.short }) : null;
    return { kind: 'duel', text: duel.text, sub: where, aria: duel.short ? tr('results.aria.race', { rider: duel.names[0], mountain: duel.short }) : tr('results.button.race', { rider: duel.names[0] }), goal: said(duel) };
  }
  const near = goals.filter((g) => g.reachable && (g.kind === 'unlock' || g.kind === 'medal' || g.kind === 'rung')).sort((a, b) => a.gap - b.gap)[0];
  if (near) return { kind: 'again', text: again, sub: goalWords(near), aria: tr('results.aria.againWhy', { why: goalWords(near) }), goal: said(near) };
  const home = pick('home');
  if (home) return { kind: 'home', text: home.text, sub: home.short, aria: tr('results.aria.home', { ride: home.text, why: home.short }), goal: { kind: 'home', names: home.names, id: home.id } };
  const daily = pick('daily');
  if (daily) return { kind: 'daily', text: tr('results.button.daily'), sub: tr('results.reason.daily'), aria: tr('results.aria.daily'), goal: said(daily) };
  return { kind: 'again', text: again, sub: null, aria: againAria, goal: null };
}

// ---------------------------------------------------------------- the run's one goal (round 12, R1)
//
// One goal a run, chosen once from what nextGoals ranks, by the same rule on the title (Ride's reason) and at the press
// (carried into the run as data: the HUD draws nothing of it until wave B), and paid off on the results. The first
// that holds:
//   1. A friend's challenge here: beat them.
//   2. The Twelve's rider whose duel this run is, or the last race.
//   3. The rider the player called (level 7: "Call your rival"), held on the save for each run here until they are beaten
//      (the call then ends: app.ts showResults) or the player stops or changes it in Details.
//   4. The rider the last results promised a rematch with (the results' one button said "Rematch").
//   5. The grudge who rides here.
//   6. The next mountain, while one is still shut and this one's finish opens it.
//   7. The next medal here, by its time (medals.ts: the one ladder), once your best is one good run from it (NEAR_MEDAL_S).
//   8. The rider above you on this mountain's ladder, within reach (ladder.ts NEAR_RUNG_S). The press promises them to the
//      field, so the rider Ride names always rides. With nobody that near, the next medal, however far.
//   9. Your best time here.
//  10. A first time here: the line is a bronze.
// A save's first finish names only what the run showed (D1): its next run's goal is the next mountain's ghosts.
// Readers knew the goal 10 of 10 wherever Ride named a rider or a count to beat, and 0 of 10 where it named only a
// mountain (notes/r12-r0.md): every goal here is a thing to beat.

export type RunGoalKind = 'friend' | 'duel' | 'final' | 'rider' | 'grudge' | 'unlock' | 'medal' | 'best' | 'first' | 'short';

export interface RunGoal {
  kind: RunGoalKind;
  /** The run's key ('pinecrest', a mirror's): a goal belongs to the mountain it was chosen for. */
  key: string;
  /** An unlock's mountain to finish; a rider goal's rider; why they ride (the player called them, a rematch, the ladder's rung above). */
  name?: string;
  why?: 'called' | 'rematch' | 'rung';
  /** A medal goal's medal: 2 silver, 3 gold. */
  medal?: number;
  /** The time to beat, seconds: the rider's here, the medal's, or your best. */
  time?: number;
  /** The mountain an unlock or a guard beaten opens: its id, and its name. */
  id?: string;
  text?: string;
  /** The sled a guard hands over when beaten, by name. */
  sled?: string;
  /** How far the rung above, or a friend, is from your best ("0.4 s"). */
  short?: string;
  /** A best set under the rules before round 12's window (save.ts oldRules), marked until beaten. */
  old?: boolean;
}

export interface RunGoalInput {
  key: string;
  /** The named mountain's index; -1 for a Daily, a Cup, a Trial or a night's leg, which have their own reasons. */
  mi: number;
  day: string;
  board: Board | null;
  /** A friend's challenge on this mountain (its rider rides), and how much quicker their run is than your best here, s. */
  friend: string | null;
  friendBy?: number | null;
  /** The Twelve's duel this run would be, or the last race: the mountain it opens (id) and the sled it wins (its name). */
  duel: { name: string; time: number | null; opens?: string | null; sled?: string | null } | null;
  final: boolean;
  /** The rider the player called here (the save's), and the one the last results promised a rematch with. */
  called: { name: string; time: number | null } | null;
  rematch: { name: string; time: number | null } | null;
  /** The grudge who rides here. */
  grudge: { name: string; time: number | null } | null;
  /** The run is a save's short first run (shortrun.ts): its goal is the race to the first line, and opens nothing. */
  short?: boolean;
  /** (Round 12, r1) Riders the field withholds (twelve.ts withheldRiders: The Hollow King before Lanternfall opens). */
  withheld?: readonly string[];
}

const rider = (kind: 'rider' | 'grudge' | 'duel' | 'friend', key: string, r: { name: string; time: number | null }, why?: RunGoal['why']): RunGoal => ({ kind, key, name: r.name, ...(why ? { why } : {}), ...(r.time !== null && r.time > 0 ? { time: r.time } : {}) });

/** The run's one goal (the rule above), or null for a run with its own reason (a Daily, a Cup, a Trial, a night). */
export function runGoal(d: SaveData, i: RunGoalInput): RunGoal | null {
  const k = i.key;
  if (i.friend) return { kind: 'friend', key: k, name: i.friend, ...(i.friendBy && i.friendBy > 0 ? { short: gapSeconds(Math.max(1, Math.round(i.friendBy * 10))) } : {}) };
  if (i.mi < 0) return null;
  if (i.short) return { kind: 'short', key: k };
  // (Round 12, r1, n12: a rider's time is said only while your best has not beaten it: "Beat Mila Frost's 1:57.9 here"
  // beside a best of 1:52.2 read as done. The rider is still the goal, by name.)
  const held = d.best[k]?.time ?? 0;
  const unbeaten = (r: { name: string; time: number | null }): { name: string; time: number | null } => (held > 0 && r.time !== null && r.time >= held ? { name: r.name, time: null } : r);
  if (i.duel) return { ...rider('duel', k, unbeaten(i.duel)), ...(i.duel.opens ? { id: i.duel.opens, text: mountainShort(i.duel.opens) } : {}), ...(i.duel.sled ? { sled: i.duel.sled } : {}) };
  if (i.final) return { kind: 'final', key: k };
  const goals = nextGoals(d, { key: k, mi: i.mi, day: i.day, board: i.board, lostTo: null, duelWon: false, dailyReady: false });
  const unlock = goals.find((g) => g.kind === 'unlock');
  const unlockGoal = (g: NextGoal): RunGoal => {
    const m = MOUNTAINS.find((x) => x.id === g.id);
    const from = m ? openerOf(m) : null;
    return { kind: 'unlock', key: k, id: g.id, name: from ? guardOf(from.id) : '', text: g.id ? mountainShort(g.id) : '' };
  };
  // (D1: a save's first finish names only what the run showed: the next mountain's ghosts.)
  if (firstFinish(d.runs) && unlock) return unlockGoal(unlock);
  if (i.called) return rider('rider', k, unbeaten(i.called), 'called');
  if (i.rematch) return rider('rider', k, unbeaten(i.rematch), 'rematch');
  if (i.grudge) return rider('grudge', k, i.grudge);
  if (unlock) return unlockGoal(unlock);
  // The next medal here, by its time (a first ride's medal is the line's: a bronze); but while it is more than one good run
  // away, the rider just above your best, if they are near.
  const next = i.board && held > 0 ? nextMedal(i.board, heldOn(d, k), null) : null;
  const medal: RunGoal | null = next ? { kind: 'medal', key: k, medal: next.medal, time: next.time } : null;
  if (medal && next && nearBest(next, held)) return medal;
  const rung = goals.find((g) => g.kind === 'rung' && g.reachable);
  if (rung && i.board) {
    const spot = spotOn(i.board, bestStanding(d.best[k]));
    if (spot.next && spot.next.name === rung.names[0] && !i.withheld?.includes(spot.next.name)) return { ...rider('rider', k, { name: spot.next.name, time: spot.next.standing.time }, 'rung'), short: rung.short };
  }
  if (medal) return medal;
  const best = d.best[k]?.time ?? 0;
  // (Round 12: a best set before the window's rules says so, until it is beaten: save.ts oldRules.)
  if (best > 0) return { kind: 'best', key: k, time: best, ...(oldRules(d.best[k]) ? { old: true } : {}) };
  return { kind: 'first', key: k };
}

/** Round 12 (R2, r1 n19): a rival may be called here only where the next run can carry the call. A duel with one of The
 *  Twelve, the final or a friend's challenge is the next run here, and its rider takes the field's one promised place:
 *  a rider called then would neither be the goal nor be sure to ride (11 Dec, run 51 from mid-50: vik_sleds called,
 *  and Run Again still said "Race Suki Ember"). No goal at all (a Trial, a night): no call either. */
export const callOpen = (next: RunGoal | null): boolean => !!next && next.kind !== 'duel' && next.kind !== 'final' && next.kind !== 'friend';

/** Round 12 (r1, n1): the results' rematch with another rider gives way to a rival called here, so the button never
 *  names a rider the next race will not hold. Only when the call is the next run's goal: a duel's rematch, the last
 *  race or a friend's challenge rides first, and keeps its rematch. Matched by name, never by the label's words (n24). */
export function rematchGivesWay(primary: Pick<PrimaryButton, 'kind' | 'goal'> | null | undefined, next: RunGoal | null): boolean {
  return primary?.kind === 'rematch' && next?.kind === 'rider' && next.why === 'called' && !!next.name && !(primary.goal?.names ?? []).includes(next.name);
}

/** Round 12 (r1, the recheck's n9, n17): the results' one button with a call held or not. The spine's own button (raw),
 *  unless its rematch gives way to a call that is the next run's goal; then a plain Run Again, whose reason is the
 *  call (sequence.ts buttonWords says the next goal), never the next button down the list ("Today's Daily"). Worked out
 *  again on every pick and every stop, so a stop brings the rematch back. */
export function buttonWithCall(raw: PrimaryButton, next: RunGoal | null): PrimaryButton {
  if (!rematchGivesWay(raw, next)) return raw;
  return { kind: 'again', text: tr('results.button.again'), sub: null, aria: tr('results.aria.again'), goal: null };
}

/** A rider promised to the next field (field.ts pickField's `promised`). */
export interface PromisedRider {
  key: string;
  name: string;
  score: number;
  record: string;
}

/** Round 12 (R1; r1, n19, n21): the rider a goal names, promised to the field so they ride: the one called, the
 *  rematch's, or the ladder's rung above you, each only if it is the rider the goal names and never a withheld one. */
export function goalPromiseOf(g: RunGoal | null, key: string, o: { rematch: PromisedRider | null; called: Omit<PromisedRider, 'key'> | null; rung: Omit<PromisedRider, 'key'> | null; withheld?: readonly string[] }): PromisedRider | null {
  if (!g || g.key !== key || g.kind !== 'rider') return null;
  const r = g.why === 'rematch' ? (o.rematch?.key === key ? o.rematch : null) : g.why === 'called' ? o.called : o.rung;
  if (!r || r.name !== g.name || o.withheld?.includes(r.name)) return null;
  return g.why === 'rematch' ? (r as PromisedRider) : { key, name: r.name, score: r.score, record: r.record };
}

/** The rider a goal names, who must ride in its run (a rider goal of any kind), or null. */
export const goalRider = (g: RunGoal | null): string | null => (g && (g.kind === 'rider' || g.kind === 'grudge' || g.kind === 'duel' || g.kind === 'friend') ? (g.name ?? null) : null);

/** The run's goal as Ride's reason (and the results' plain Run Again) says it (round 12, R1). The title says a friend's
 *  challenge as Accept and a race with one of The Twelve as Race and the rider before it asks this; the results' plain
 *  Run Again asks it for every goal (R0: run 51's button named a ladder rider met in no race, when the next run was a
 *  race with Suki Ember). */
export function runGoalWords(g: RunGoal): string | null {
  switch (g.kind) {
    case 'rider':
      if (g.why === 'rung' && g.short) return tt('title.ride.rungWhy', { name: g.name ?? '', gap: nb(g.short) });
      return g.time ? tt('title.ride.goalRider', { name: g.name ?? '', time: clock(g.time) }) : tt('title.ride.goalRiderBare', { name: g.name ?? '' });
    case 'grudge':
      return tt('title.ride.grudgeWhy', { name: g.name ?? '' });
    case 'medal':
      return g.time ? tt('title.ride.goalMedal', { medal: medalWord(g.medal ?? 2), time: clock(g.time) }) : null;
    case 'unlock':
      return tt('title.ride.goalFinish', { from: g.name ?? '', mountain: g.text ?? '' });
    case 'best':
      return g.time ? tt(g.old ? 'title.ride.goalBestOld' : 'title.ride.goalBest', { time: clock(g.time) }) : null;
    case 'first':
      return tt('title.ride.goalFirst');
    case 'short':
      return tt('title.ride.goalShort');
    // (As the title says a race with one of The Twelve, never with the rider's time: round 10, W2.)
    // (A guard's race says what beating them opens, or the sled they hand over: DECISIONS 517.)
    case 'duel': {
      if (!g.name) return null;
      const name = calledName(g.name);
      return g.id && g.text ? tt('title.ride.goalGate', { name, mountain: g.text }) : g.sled ? tt('title.ride.goalSled', { name, sled: g.sled }) : tt('title.ride.goalDuel', { name });
    }
    case 'final':
      return tt('title.ride.finalWhy');
    case 'friend':
      return !g.name ? null : g.short ? tt('title.ride.goalFriend', { name: g.name, gap: g.short }) : tt('title.ride.goalRiderBare', { name: g.name });
    default:
      return null;
  }
}
