import { MOUNTAINS } from '../sim/mountains';
import { ALMANAC, PAGES, pageAt, rewardName } from './almanac';
import { contractText, metricOf, type ContractRun } from './contracts';
import { type Board, NEAR_GOLD_S, NEAR_RUNG_S, bestStanding, medalsHeld, spotOn } from './ladder';
import { type RunSummary, missionCard, missionDef, missionTier } from './missions';
import { NAMED_FROM, reachAt, xpNamed } from './reached';
import { type SaveData, oldRules } from './save';
import type { Contract, RecentRun } from './spinesave';
import { homeTime, mountainOpen, nextDuel } from './twelve';
import { tr } from '../ui/deck/results';
import { tt } from '../ui/deck/title';
import { nb } from '../ui/words';
import { clock } from './standing';
import { mountainName, mountainShort, nm } from '../ui/deck/names';
import { raceName } from '../ui/deck/twelve';

// The next run (round 8, G5): every goal the results could name, whether your last runs put it in reach, and the
// rule that picks the card's ONE primary button. The bars harness (scripts/playtest/r8career.ts) judges reach the
// same way from the pilots' own runs: a goal is in reach when one of your last runs (save.recent) came that close.
//
// The rule, first that applies:
//   1. Rematch <rider>: this run lost to a named rival within reach (a duel by 3 s or less, the grudge or the run's
//      rival by 2 s or 50 m).
//   2. Finish the mission ("12 m short"): an active mission within 15% of its target, or one short of a small count.
//   3. Next Duel <rider>: the next duel's rider is within reach of your times there (0.4 s).
//   4. Today's Daily: the day's Daily is open and not ridden today (a day of the flame, and its contract).
//   5. Run Again, with the nearest goal in reach as its line: a page, a rung, a stage gold, a contract, the form
//      contract (which a recent run already met, so there is always one), the next mountain by ghosts passed.
//
// Round 10 (D1): a new player's first finishes never lead away. The first (the save's runs at 1 once it settles) is
// Run Again, its reason the next mountain's ghosts ("Pass 2 more ghosts to open Frostfang"), never a rematch, a
// mission or the Daily; the Daily is the button from the third run on (DAILY_FROM_RUNS). A save's runs at 0 is a
// settle that counted no run (a test's save): nothing is held back there. The level is shown from 1 (levelOf).
//
// Pure: no DOM, render or audio imports.

export type GoalKind = 'rematch' | 'mission' | 'duel' | 'daily' | 'page' | 'rung' | 'gold' | 'contract' | 'form' | 'unlock';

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
  /** Names the card says it with (a rider, a mission's text, a page). */
  names: string[];
  /** Round 9: a contract another mountain serves (false): Run Again rides this one, so the button names one served here
   *  first. Absent: served wherever you ride. */
  here?: boolean;
  /** Round 10: a level's number (a page's goal), for the reason's words. Round 12: an unlock's ghosts still to beat. */
  n?: number;
  /** Round 11 (teach1): XP is not named yet (game/reached.ts XP_RUN): the reason says the level alone. */
  bare?: boolean;
  /** Round 9: a contract on the Daily, with the Daily's field in: its button is the Daily's. */
  toDaily?: boolean;
  /** Round 12: a mission's id; an unlock's mountain id. */
  id?: string;
}

export interface PrimaryButton {
  kind: 'rematch' | 'mission' | 'duel' | 'daily' | 'again';
  text: string;
  /** The line under it: the goal it is for ("12 m short", "Page 8 is 60 away"), or null. */
  sub: string | null;
  aria: string;
  /** The goal it names. */
  goal: { kind: GoalKind; names: string[] } | null;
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
  /** This run lost to a named rival. */
  lostTo: LostTo | null;
  duelWon: boolean;
  /** The day's Daily is ready to ride (its pool generated). */
  dailyReady: boolean;
}

export const REACH_MISSION = 0.85;
export const NEAR_MISSION = 0.15;
export const REMATCH_DUEL_S = 3;
export const REMATCH_S = 2;
export const REMATCH_M = 50;
/** The next duel is in reach when one of your recent runs on its mountain came within this of the rider's time (s). */
export const REACH_DUEL_S = 0.4;

/** A small gap in words: "0.4 s", or "a whisker" under a tenth ("0.0 s ahead" read as level). */
const secs = (gap: number): string => (gap < 0.05 ? tr('results.goal.little') : tr('results.goal.secs', { s: gap.toFixed(1) }));

const median = (xs: number[]): number => {
  const s = xs.slice().sort((a, b) => a - b);
  return s.length ? s[(s.length - 1) >> 1] : 0;
};

/** A recent run as a contract reads it. */
export function contractRunOf(r: RecentRun): ContractRun {
  const n = (k: string): number => (typeof r.s[k] === 'number' ? (r.s[k] as number) : 0);
  return { key: r.k, finished: r.s.finished === true, time: r.t, passes: n('ghostsPassed'), perfects: n('perfects'), setPieces: r.won, tricks: r.tricks, lights: n('lights'), nearMisses: n('nearMisses'), dashes: n('dashes'), stageGolds: 0 };
}

/** A contract is in reach when a recent run (anywhere, for a count; there, for a time) met its measure. */
function contractInReach(c: Contract, recent: readonly RecentRun[]): boolean {
  return recent.some((r) => {
    if (c.metric === 'time' && r.k !== c.on) return false;
    const v = metricOf(contractRunOf(r), c.metric);
    return c.metric === 'time' ? v <= c.target : v >= c.target;
  });
}

/** Every goal the card could name after a run, with its reach. */
export function nextGoals(d: SaveData, ctx: GoalContext): NextGoal[] {
  const out: NextGoal[] = [];
  const recent = d.recent ?? [];
  const sums = recent.map((r) => r.s as unknown as RunSummary);
  const open = (i: number): boolean => mountainOpen(d, MOUNTAINS[i]);
  const quickest = (key: string): number | null => {
    const ts = recent.filter((r) => r.k === key && r.t !== null).map((r) => r.t as number);
    return ts.length ? Math.min(...ts) : null;
  };
  // (Round 10: the next mountain by ghosts passed, a goal every run serves: in reach when a recent run passed as many as
  // are left, as the career harness judges it (scripts/playtest/r8career.ts, its 'unlock'). On a first finish it is the
  // only goal, and always the reason.)
  const nextMtn = MOUNTAINS.filter((m) => !m.finale && m.unlockGhosts > d.ghostsPassed).sort((a, b) => a.unlockGhosts - b.unlockGhosts)[0];
  if (nextMtn) {
    const left = nextMtn.unlockGhosts - Math.max(0, d.ghostsPassed);
    const most = Math.max(0, ...sums.map((s) => (typeof s.ghostsPassed === 'number' ? s.ghostsPassed : 0)));
    out.push({ kind: 'unlock', text: tr('results.reason.ghosts', { n: left, mountain: mountainShort(nextMtn.id) }), short: '', reachable: firstFinish(d.runs) || left <= most, gap: left / Math.max(1, nextMtn.unlockGhosts) / 2, names: [mountainName(nextMtn.id)], n: left, id: nextMtn.id });
  }
  if (firstFinish(d.runs)) return out;
  // 1. A rematch.
  if (ctx.lostTo) {
    const l = ctx.lostTo;
    const near = l.seconds !== null ? l.seconds <= (l.kind === 'duel' ? REMATCH_DUEL_S : REMATCH_S) : l.metres !== null && l.metres <= REMATCH_M;
    out.push({ kind: 'rematch', text: tr('results.button.rematch', { rider: l.name }), short: l.seconds !== null ? tr('results.goal.behindS', { s: l.seconds.toFixed(1) }) : tr('results.goal.behindM', { m: Math.round(l.metres ?? 0) }), reachable: near, gap: l.seconds !== null ? l.seconds / 10 : (l.metres ?? 999) / 500, names: [l.name] });
  }
  // 2. Missions.
  for (const a of d.missions.active) {
    const def = missionDef(a.id);
    if (!def) continue;
    const t = missionTier(def, a.tier);
    const vals = sums.filter((s) => !def.biome || s.biome === def.biome).map((s) => def.metric(s));
    // Reach is read from your last runs only; how short it says is from your best since the mission came up.
    const top = Math.max(...vals, 0);
    const reachable = top >= t.target * REACH_MISSION || (def.unit === 'n' && t.target >= 2 && top >= t.target - 1);
    const left = Math.max(0, t.target - Math.max(top, a.best));
    // (Round 9: a target one of your last runs met before the mission was drawn is not offered. A mission completes
    // on the run that meets it, so `left` at nothing means the run that met it came first, and the card used to say
    // "done before, so again", on about half of all results.)
    if (left <= 0) continue;
    const short = def.unit === 'm' ? tr('results.goal.shortM', { n: Math.ceil(left) }) : def.unit === 's' ? tr('results.goal.shortS', { s: left.toFixed(1) }) : def.unit === 'deg' ? tr('results.goal.shortDeg', { n: left * 180 }) : def.unit === 'm/s' ? tr('results.goal.shortSpeed', { n: Math.ceil(left) }) : tr('results.goal.shortN', { n: Math.ceil(left) });
    out.push({ kind: 'mission', text: tr('results.goal.finish', { text: t.text }), short, reachable, gap: t.target > 0 ? left / t.target : 0, names: [t.text], id: a.id });
  }
  // 3. The next duel.
  const nd = nextDuel(d.twelve, open);
  if (nd?.kind === 'duel') {
    const rt = homeTime(nd.rider);
    const q = quickest(MOUNTAINS[nd.rider.home].id);
    const gap = rt !== null && q !== null ? q - rt : Infinity;
    // (Round 9: the duel's line names where it rides, not the rider's time: a duel is won head to head, and the rider's
    // slower time beside your faster best read as already beaten, DECISIONS 391.)
    // (Round 9: the duel this run just lost, again, is a rematch, said as one.)
    const again = ctx.lostTo?.kind === 'duel' && ctx.lostTo.name === nd.rider.name;
    out.push({ kind: 'duel', text: tr(again ? 'results.button.rematch' : 'results.button.race', { rider: raceName(nd.rider.name) }), short: mountainShort(MOUNTAINS[nd.rider.home].id), reachable: gap <= REACH_DUEL_S, gap: Number.isFinite(gap) ? Math.max(0, gap) / 10 : 1, names: [nd.rider.name] });
  }
  // 4. Today's Daily.
  // (Round 10: not on a new player's first finishes: the Daily is offered from DAILY_FROM_RUNS.)
  const dailyNow = d.runs === 0 || d.runs >= DAILY_FROM_RUNS;
  if (dailyNow && ctx.dailyReady && !ctx.key.startsWith('daily:') && !recentDaily(recent, ctx.day)) out.push({ kind: 'daily', text: tr('results.button.daily'), short: '', reachable: true, gap: 0.05, names: [tr('results.event.daily')] });
  // 5. The next page.
  const at = pageAt(d.rank?.xp ?? 0);
  if (at.page < PAGES) {
    const per = median(recent.map((r) => r.xp));
    const next = ALMANAC[at.page];
    // (Round 9: a page is Rider Rank's, said with its unit: "Page 8: 300 to go" was a figure a new player could not read.)
    // (Round 10: said as the level, from 1: the next page is level page + 2.)
    const level = tr('results.card.level', { n: levelOf(at.page + 1) });
    out.push({ kind: 'page', text: tr('results.goal.page', { level, rewards: next.rewards.map(rewardName).join(', ') }), short: tr('results.goal.xp', { n: NF.format(at.need) }), reachable: per > 0 && at.need <= per, gap: per > 0 ? at.need / per / 2 : 1, names: [level], n: levelOf(at.page + 1), ...(xpNamed(d.runs) ? {} : { bare: true }) });
  }
  // 6. The ladder and the golds, on a named mountain.
  if (ctx.mi >= 0 && ctx.board) {
    const spot = spotOn(ctx.board, bestStanding(d.best[ctx.key]));
    const q = quickest(ctx.key);
    if (spot.next && spot.next.standing.time !== null && q !== null && spot.rank !== null) {
      const gap = q - spot.next.standing.time;
      out.push({ kind: 'rung', text: tr('results.goal.rung', { name: spot.next.name, place: ordinalOf(spot.rank - 1) }), short: secs(gap), reachable: gap <= NEAR_RUNG_S, gap: Math.max(0, gap) / 20, names: [spot.next.name] });
    }
    const held = medalsHeld(d.climb?.[ctx.key]);
    // (Round 11, clear3: a stage's gold waits for the ladder, whose medals row is where it is first shown (reached.ts),
    // and is never asked of a stage already ridden under it. A mountain's first ride takes no stage medal, so "Ride a
    // little faster for gold in stage 1" came after a win by 20 s, beside Details' "0.1 s from gold in stage 3".)
    for (let i = 0; i < 3 && reachAt(d.runs).ladder; i++) {
      const gold = ctx.board.stages[i]?.[2];
      if (gold === undefined || held.stages[i] >= 3) continue;
      const ss = recent.filter((r) => r.k === ctx.key).map((r) => r.ss[i]).filter((s): s is number => typeof s === 'number');
      if (!ss.length) continue;
      const gap = Math.min(...ss) - gold;
      if (gap <= 0) continue;
      out.push({ kind: 'gold', text: tr('results.goal.gold', { n: i + 1 }), short: secs(gap), reachable: gap <= NEAR_GOLD_S, gap: Math.max(0, gap) / 10, names: [nm('stage.n', { n: i + 1 })] });
    }
  }
  // 7. Contracts: today's not yet met, and the form contract.
  // (Round 11, clear3: once contracts are reached and named, reached.ts NAMED_FROM; a save holds them from its first run.)
  const c = reachAt(d.runs).contracts ? d.contracts : undefined;
  if (c && c.day === ctx.day) c.list.forEach((k, i) => {
    if (c.done & (1 << i)) return;
    out.push({ kind: 'contract', text: contractText(k), short: '', reachable: contractInReach(k, recent), gap: 0.2, names: [contractText(k)], here: servedHere(k.on, ctx.key), toDaily: k.on === 'daily' && ctx.dailyReady && dailyNow });
  });
  if (c?.form) out.push({ kind: 'form', text: contractText(c.form), short: '', reachable: contractInReach(c.form, recent), gap: 0.3, names: [contractText(c.form)], here: servedHere(c.form.on, ctx.key) });
  return out;
}

/** A contract's place (a mountain's id, 'daily' or 'any') against the run's key ('pinecrest', 'daily:2026-11-23'). */
function servedHere(on: string, key: string): boolean {
  return on === 'any' || on === key || (on === 'daily' && key.startsWith('daily:'));
}

function recentDaily(recent: readonly RecentRun[], day: string): boolean {
  return recent.some((r) => r.k === `daily:${day}`);
}

const NF = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
/** 1st, 2nd, 3rd: a place as a line says it. */
const ordinalOf = (n: number): string => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

/**
 * A goal as the button's line says it (round 9's copy pass): a player's words, every figure with its unit, never
 * "Page 8: 300 to go". "Mission: ride 800 m in one run. 12 m short", "300 XP to level 9", "SparkleCedar is 1.2 s
 * ahead", "Gold in stage 2: 0.4 s to find", "Contract: pass 3 ghosts on Ember Peak".
 */
export function goalWords(g: NextGoal): string {
  switch (g.kind) {
    case 'mission':
      return g.short ? tr('results.goal.missionShort', { text: lower(g.names[0]), short: g.short.charAt(0).toUpperCase() + g.short.slice(1) }) : tr('results.goal.mission', { text: lower(g.names[0]) });
    case 'page':
      // (Round 10: the level, from 1, in the deck's words: "300 XP to level 9". Round 11, teach1: before XP is named,
      // "Ride on for level 3".)
      if (g.n !== undefined && g.bare) return tr('results.reason.levelNext', { level: g.n });
      return g.n !== undefined ? tr('results.reason.level', { xp: g.short.replace(/\s+XP$/, ''), level: g.n }) : tr('results.goal.to', { short: g.short, name: g.names[0] });
    case 'rung':
      return tr('results.goal.ahead', { name: g.names[0], gap: g.short });
    case 'gold':
      return tr('results.goal.find', { text: lower(g.text), gap: g.short });
    case 'contract':
      return tr('results.goal.contract', { text: lower(g.text) });
    case 'form':
      return tr('results.goal.form', { text: lower(g.text) });
    default:
      return g.short ? tr('results.goal.default', { text: g.text, short: g.short }) : g.text;
  }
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
  const mission = goals.filter((g) => g.kind === 'mission' && g.reachable && g.gap <= NEAR_MISSION).sort((a, b) => a.gap - b.gap)[0];
  if (mission) return { kind: 'mission', text: again, sub: goalWords(mission), aria: tr('results.aria.againWhy', { why: goalWords(mission) }), goal: said(mission) };
  const duel = pick('duel');
  if (duel) {
    const where = duel.short ? tr('results.reason.duel', { mountain: duel.short }) : null;
    return { kind: 'duel', text: duel.text, sub: where, aria: duel.short ? tr('results.aria.race', { rider: duel.names[0], mountain: duel.short }) : tr('results.button.race', { rider: duel.names[0] }), goal: said(duel) };
  }
  const daily = pick('daily');
  if (daily) return { kind: 'daily', text: tr('results.button.daily'), sub: tr('results.reason.daily'), aria: tr('results.aria.daily'), goal: said(daily) };
  // (A goal this mountain serves before one only another can: Run Again rides this one.)
  const near = goals.filter((g) => g.reachable && (g.kind === 'page' || g.kind === 'rung' || g.kind === 'gold' || g.kind === 'contract' || g.kind === 'form' || g.kind === 'mission' || g.kind === 'unlock')).sort((a, b) => Number(a.here === false) - Number(b.here === false) || a.gap - b.gap)[0];
  // (Round 9: never a goal only another place serves as Run Again's reason, which read as this run serving it, as
  // "Run Again / Contract: pass 5 ghosts on the Daily" after a Cup did. A contract on the Daily is the Daily's button,
  // said without the place its words already name; any other waits in the title's rooms.)
  if (near?.here === false) {
    if (!near.toDaily) return { kind: 'again', text: again, sub: null, aria: againAria, goal: null };
    const words = goalWords(near).replace(/ on the Daily\.$/, '.');
    return { kind: 'daily', text: tr('results.button.daily'), sub: words, aria: tr('results.aria.dailyWhy', { why: words }), goal: said(near) };
  }
  if (near) return { kind: 'again', text: again, sub: goalWords(near), aria: tr('results.aria.againWhy', { why: goalWords(near) }), goal: said(near) };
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
//   6. The rider above you on this mountain's ladder, within reach (ladder.ts NEAR_RUNG_S). The press promises them
//      to the field, so the rider Ride names always rides (R0: "Beat TobogganPine's time here" named a ghost who never
//      rode).
//   7. A mission within reach (NEAR_MISSION), from the save's fourth run, that this mountain can serve: its biome's, and
//      never a distance past the course's finish line (Gablefall's 2,800 m never serves a 3,200 m mission).
//   8. The next mountain's ghosts, while one is still shut.
//   9. Your best time here.
//  10. A first time here.
// A save's first finish names only what the run showed (D1): its next run's goal is the next mountain's ghosts.
// Readers knew the goal 10 of 10 wherever Ride named a rider or a count to beat, and 0 of 10 where it named only a
// mountain (notes/r12-r0.md): every goal here is a thing to beat.

export type RunGoalKind = 'friend' | 'duel' | 'final' | 'rider' | 'grudge' | 'mission' | 'unlock' | 'best' | 'first';

export interface RunGoal {
  kind: RunGoalKind;
  /** The run's key ('pinecrest', a mirror's): a goal belongs to the mountain it was chosen for. */
  key: string;
  /** A rider goal's rider; why they ride (the player called them, a rematch, the ladder's rung above). */
  name?: string;
  why?: 'called' | 'rematch' | 'rung';
  /** The time to beat, seconds: the rider's here, or your best. */
  time?: number;
  /** A mission's id; the mountain an unlock opens. */
  id?: string;
  /** An unlock's ghosts still to beat, and all it takes. */
  n?: number;
  of?: number;
  /** A mission's words ("Ride 2,000 m in one run"); how far from it ("12 m short"). */
  text?: string;
  short?: string;
  /** A best set under the rules before round 12's window (save.ts oldRules), marked until beaten. */
  old?: boolean;
  /** Round 12 (q2, the critics' recheck s5): a mission on the goal card, four words or fewer (missions.ts missionCard). */
  card?: string;
}

export interface RunGoalInput {
  key: string;
  /** The named mountain's index; -1 for a Daily, a Cup, a Trial or a night's leg, which have their own reasons. */
  mi: number;
  day: string;
  /** The run's biome (a mission held to a biome is served only there). */
  biome: string;
  board: Board | null;
  /** A friend's challenge on this mountain (its rider rides). */
  friend: string | null;
  /** The Twelve's duel this run would be, or the last race. */
  duel: { name: string; time: number | null } | null;
  final: boolean;
  /** The rider the player called here (the save's), and the one the last results promised a rematch with. */
  called: { name: string; time: number | null } | null;
  rematch: { name: string; time: number | null } | null;
  /** The grudge who rides here. */
  grudge: { name: string; time: number | null } | null;
  /** (Round 12, r1) The course's finish line (m): a distance mission longer than it is never this run's goal. */
  courseM?: number;
  /** (Round 12, r1) Riders the field withholds (twelve.ts withheldRiders: The Hollow King before Lanternfall opens). */
  withheld?: readonly string[];
}

const rider = (kind: 'rider' | 'grudge' | 'duel' | 'friend', key: string, r: { name: string; time: number | null }, why?: RunGoal['why']): RunGoal => ({ kind, key, name: r.name, ...(why ? { why } : {}), ...(r.time !== null && r.time > 0 ? { time: r.time } : {}) });

/** The run's one goal (the rule above), or null for a run with its own reason (a Daily, a Cup, a Trial, a night). */
export function runGoal(d: SaveData, i: RunGoalInput): RunGoal | null {
  const k = i.key;
  if (i.friend) return { kind: 'friend', key: k, name: i.friend };
  if (i.mi < 0) return null;
  if (i.duel) return rider('duel', k, i.duel);
  if (i.final) return { kind: 'final', key: k };
  const goals = nextGoals(d, { key: k, mi: i.mi, day: i.day, board: i.board, lostTo: null, duelWon: false, dailyReady: false });
  const unlock = goals.find((g) => g.kind === 'unlock');
  const unlockGoal = (g: NextGoal): RunGoal => {
    const m = MOUNTAINS.find((x) => x.id === g.id);
    return { kind: 'unlock', key: k, id: g.id, n: g.n ?? 0, of: m?.unlockGhosts ?? g.n ?? 0, text: g.id ? mountainShort(g.id) : '' };
  };
  // (D1: a save's first finish names only what the run showed: the next mountain's ghosts.)
  if (firstFinish(d.runs) && unlock) return unlockGoal(unlock);
  // (Round 12, r1, n12: a rider's time is said only while your best has not beaten it: "Beat Mila Frost's 1:57.9 here"
  // beside a best of 1:52.2 read as done. The rider is still the goal, by name.)
  const held = d.best[k]?.time ?? 0;
  const unbeaten = (r: { name: string; time: number | null }): { name: string; time: number | null } => (held > 0 && r.time !== null && r.time >= held ? { name: r.name, time: null } : r);
  if (i.called) return rider('rider', k, unbeaten(i.called), 'called');
  if (i.rematch) return rider('rider', k, unbeaten(i.rematch), 'rematch');
  if (i.grudge) return rider('grudge', k, i.grudge);
  const rung = goals.find((g) => g.kind === 'rung' && g.reachable);
  if (rung && i.board) {
    const spot = spotOn(i.board, bestStanding(d.best[k]));
    if (spot.next && spot.next.name === rung.names[0] && !i.withheld?.includes(spot.next.name)) return { ...rider('rider', k, { name: spot.next.name, time: spot.next.standing.time }, 'rung'), short: rung.short };
  }
  if (d.runs >= MISSION_GOAL_FROM - 1) {
    const mission = goals
      .filter((g) => g.kind === 'mission' && g.reachable && g.gap <= NEAR_MISSION && g.id)
      .filter((g) => {
        const def = missionDef(g.id as string);
        if (!def || (def.biome && def.biome !== i.biome)) return false;
        // (Round 12, r1, n14: a distance the course cannot give before its line is not this run's.)
        const a = d.missions.active.find((x) => x.id === def.id);
        return !(def.unit === 'm' && i.courseM !== undefined && a && missionTier(def, a.tier).target > i.courseM);
      })
      .sort((a, b) => a.gap - b.gap)[0];
    // (Round 12, q2, the critics' recheck s5: and its card's short form, four words or fewer.)
    if (mission) return { kind: 'mission', key: k, id: mission.id, text: mission.names[0], short: mission.short, card: missionCard(mission.id as string, d.missions.active.find((x) => x.id === mission.id)?.tier) };
  }
  if (unlock) return unlockGoal(unlock);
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

/** A mission is the run's goal from the save's fourth run (R0: "from run 4 only"), when the first lessons are done. */
export const MISSION_GOAL_FROM = 4;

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
    case 'mission':
      return g.text ? tt('title.ride.goalMission', { text: g.text.charAt(0).toLowerCase() + g.text.slice(1) }) : null;
    case 'unlock':
      // ("more" once some are beaten: a fresh save's first run beats its first four.)
      return tt((g.of ?? 0) > (g.n ?? 0) ? 'title.ride.goalGhosts' : 'title.ride.goalGhostsFirst', { n: g.n ?? 0, mountain: g.text ?? '' });
    case 'best':
      return g.time ? tt(g.old ? 'title.ride.goalBestOld' : 'title.ride.goalBest', { time: clock(g.time) }) : null;
    case 'first':
      return tt('title.ride.goalFirst');
    // (As the title says a race with one of The Twelve, never with the rider's time: round 10, W2.)
    case 'duel':
      return g.name ? tt('title.ride.goalDuel', { name: g.name }) : null;
    case 'final':
      return tt('title.ride.finalWhy');
    case 'friend':
      return g.name ? tt('title.ride.goalRiderBare', { name: g.name }) : null;
    default:
      return null;
  }
}
