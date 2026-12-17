import type { GhostKind, RankBarView, ResultsModel, RewardCard, RiderFace, UnlockedMountain } from './contract';
import type { InputMode } from '../game/input';
import { type Standing, aheadOf, byStanding, clock, margin, timeGap, gapSeconds } from '../game/standing';
import { biomeArt, riderBust } from './art';
import { h, kbd, padBtn, sr, type Ctx } from './dom';
import { fmt, metres, ordinal } from './fmt';
import { b9, ico9, medalDisc } from './kit9';
import { barShare, rewardGlyph } from './almanac';
import { EASE_OUT, reduced } from './motion';
import { curly, keepLast, nb, prize, RIVAL_REWARD, SAYS } from './words';
import { paidTotal } from './paid';
import { tr } from './deck/results';
import { medalWord } from './deck/names';
import { tn } from './deck/night';
import { prizeWords } from './deck/books';
import { firstFinish, goalRider, levelOf, runGoalWords, shortMountain } from '../game/goals';
import { reachAt, xpNamed } from '../game/reached';

// Round 9 (U2): the results in three beats over the live scene, about 2.5 s (round 8's directed sequence was about
// five). One, how you did: the place, the word and the time, then one fact in words. Two, the one reward that matters
// most, turned over, with Rider Rank's bar filling at its foot and the gifts in words. Three, the one button, its
// reason under its words, then Home, Photo and Details. A tap or a key lands it whole; reduced motion shows the end;
// every beat keeps its sound through onResultsBeat. Everything else (every point of XP, the splits, the race, the
// missions, the stickers, the contracts met, the league, Watch Your Run and Save Clip) is Details, one level down.
//
// Round 10 (D1): the screen grows as the player reaches what it names. A first finish (ResultsModel.runs at 1) turns
// over the next mountain and the ghosts passed toward it, says the gifts alone at the card's foot, and has Run Again
// with that mountain's ghosts as its reason, then Home and Details, quiet. The level's bar joins from the second run
// (shown from 1), with the garage and Photo as secondaries; the offers ride first, as the game gives them.

/** When each beat lands (ms after the results open), and the bar's fill between. */
export const STORY_TIMING = {
  /** Beat one: the figure, then its word and time, then the fact. */
  FIGURE_MS: 0,
  WORD_MS: 260,
  FACT_MS: 520,
  /** Beat two: the card turns over; its bar fills FILL_MS from FILL_AT. */
  CARD_MS: 900,
  FILL_AT: 1250,
  FILL_MS: 760,
  /** Beat three: the button comes forward, then the foot. */
  BUTTON_MS: 2050,
  FOOT_MS: 2200,
  /** Everything has landed. */
  END_MS: 2600,
} as const;

/** The step each element waits for, by its data-beat (0 the figure ... 5 the foot). */
const BEAT_AT = [STORY_TIMING.FIGURE_MS, STORY_TIMING.WORD_MS, STORY_TIMING.FACT_MS, STORY_TIMING.CARD_MS, STORY_TIMING.BUTTON_MS, STORY_TIMING.FOOT_MS] as const;

/** One stretch of the bar's fill: on page `page`, from one share of the way to the next page to another. A run that
 *  turns a page fills to the top, turns, and fills on. */
export interface BarSegment {
  page: number;
  from: number;
  to: number;
}

/** The bar's segments from where the run started to where it ended. Whole pages between are shown at most twice
 *  (a returning save can open several at once). Empty when nothing moved. */
export function barSegments(before: RankBarView, after: RankBarView): BarSegment[] {
  const f0 = barShare(before);
  const f1 = barShare(after);
  if (after.page < before.page || (after.page === before.page && f1 <= f0)) return [];
  if (after.page === before.page) return [{ page: before.page, from: f0, to: f1 }];
  const out: BarSegment[] = [{ page: before.page, from: f0, to: 1 }];
  const whole = Math.min(2, after.page - before.page - 1);
  for (let i = 0; i < whole; i++) out.push({ page: after.page - whole + i, from: 0, to: 1 });
  if (f1 > 0) out.push({ page: after.page, from: 0, to: f1 });
  return out;
}

/** Each segment's start and length inside the fill's one stretch (FILL_AT to FILL_AT + FILL_MS), by its length. */
export function fillPlan(segs: readonly BarSegment[]): Array<{ at: number; ms: number }> {
  const T = STORY_TIMING;
  const total = segs.reduce((s, g) => s + (g.to - g.from), 0);
  let t: number = T.FILL_AT;
  return segs.map((g) => {
    const ms = total > 0 ? Math.max(120, Math.round((T.FILL_MS * (g.to - g.from)) / total)) : 0;
    const at = t;
    t += ms;
    return { at, ms };
  });
}

// ---------------------------------------------------------------- beat one: how you did

/** What kind of ending a run was: each gets its own colour and its own words. */
export type MomentKind = 'win' | 'podium' | 'finish' | 'wreck';

/** The one fact under the headline, its name kept apart so it can wear its colour ("0.4 s behind" + name). */
export interface MomentFact {
  before: string;
  name: string | null;
  after: string;
  tone: 'twelve' | 'best' | 'plain';
  /** The name's colour: a rider of The Twelve (their accent), a ghost (mint), the grudge (rose), your best (gold-white). */
  who: 'rider' | 'ghost' | 'grudge' | 'you' | null;
  rider: RiderFace | null;
}

/** The results' moment: the one thing the run was, said large. */
export interface Moment {
  kind: MomentKind;
  /** The place ("2nd"), how far a wreck got ("2,340 m"), a Trial's figure, or the time a Daily's medal was won on. */
  figure: string;
  /** "of 7" beside a place, a Trial's unit; empty otherwise. */
  of: string;
  /** The words under it, in the kind's own voice ("On the podium", "Silver on today's Daily"). */
  word: string;
  /** The finish time beside the word (null on a wreck, or when the time is the figure). */
  time: string | null;
  /** A medal's disc before the word: a Trial's, or a Daily's or a Cup's when the medal leads. */
  medal: number;
  fact: MomentFact | null;
  /** Round 12 (q2, r1's n34): the mountain just ridden, after the word and the time ("on Frostfang"). Absent on a Trial, a
   *  night, a Daily or a Cup. */
  where?: string;
}

/** Round 11 (teach1, T2): the results' one line on a run's points, where a combo paid into them: your best here, or how
 *  far from it. Null with no combo paid (a run's points are a combo's), or nothing to say. */
export function pointsLine(m: Pick<ResultsModel, 'comboPaid' | 'score' | 'best' | 'newBest'>): string | null {
  if (!m.comboPaid || !(m.score > 0)) return null;
  const n = Math.round(m.score);
  if (m.newBest || m.best <= n) return tr('results.points.best', { n });
  return tr('results.points.toBest', { n, best: fmt(Math.round(m.best)) });
}

/** Round 12 (R1): the results that say what gifts buy, under the gifts: a save's first three. */
export const GIFTS_SAID_RUNS = 3;

/** Round 12 (q3): whether the results say what gifts buy: gifts this run, a save's first three runs, and a Garage button
 *  on the screen to go and spend them (none on a first finish). */
export function giftsSaid(gifts: number, runs: number | undefined, garage: boolean): boolean {
  return gifts > 0 && (runs ?? Infinity) <= GIFTS_SAID_RUNS && !firstFinish(runs) && garage;
}

/** Round 12 (r1, n61): a one button's label this long or longer takes the smaller size. At 18, "Rematch Kaito Mori" kept
 *  the large size and was cut at 907x510 beside its Space keycap ("REMATCH KAITO M..."). */
export const LONG_LABEL = 16;

/**
 * Round 12 (R1, R4): the verdict's line, in the points line's place (points went to Details, R5): against the last run
 * here, then the best (game/verdict.ts). Where The Twelve's fact holds the moment's one line and the run was a new
 * best, the line says the best: R0's run 6 was a best by 10.5 s that a Twelve fact left unsaid.
 */
export function verdictLine(m: ResultsModel): string | null {
  const fin = m.finish ?? null;
  const tw = m.twelve ?? null;
  const twelveFact = !!tw && (tw.tone === 'fell' || tw.tone === 'crowned' || tw.tone === 'held' || tw.tone === 'final');
  if (twelveFact && fin?.newBest && fin.bestTime !== null) {
    const gap = timeGap(fin.seconds, fin.bestTime);
    return gap >= 1 ? tr('results.fact.newBest', { gap: nb(gapSeconds(gap)) }) : tr('results.fact.newBestBare');
  }
  return m.verdict?.line ?? null;
}

/** Round 12 (R1): the stage to find, said on its own line when neither the verdict's line nor the button says it. A
 *  Twelve's fact on a new best puts the best in the verdict's place, so the find its line held is said here (captured
 *  10 Dec: run 22 from novice-20 dropped "1.8 s still to find in the last stretch", and a reader found no advice). */
export function tryLine(m: ResultsModel): string | null {
  const v = m.verdict;
  if (!v?.find || buttonFinds(m)) return null;
  if (v.findInLine && verdictLine(m) === v.line) return null;
  return v.find;
}

/** The plain Run Again's reason is the stage to find, when the next run's goal is your best here (R0: "Run Again / 5.0 s
 *  to find in Basalt Halls"). */
function buttonFinds(m: ResultsModel): boolean {
  const v = m.verdict;
  return !!v?.find && !v.findInLine && m.nextGoal?.kind === 'best' && plainAgain(m);
}

/** The one button is a plain Run Again on this mountain: the spine's own, no mountain opened, no friend, night or Trial. */
function plainAgain(m: ResultsModel): boolean {
  const p = m.spine?.primary ?? null;
  const label = m.runAgainLabel?.text ?? p?.text ?? tr('results.button.again');
  // (A mission's Run Again rides this mountain as a plain one does: its reason is the next run's goal too.)
  return !!p && (p.kind === 'again' || p.kind === 'mission') && p.text === label && !m.unlockedMountains?.length && !m.trial && !nightDepth(m);
}

/** Round 11 (teach1): the level as the results read it out, with its XP once XP is named (game/reached.ts XP_RUN). */
function levelSaid(page: number, xp: number, runs: number | undefined): string {
  return xpNamed(runs ?? Infinity) ? tr('results.sr.level', { n: levelOf(page), xp: fmt(xp) }) : tr('results.sr.levelBare', { n: levelOf(page) });
}

/** The fact as one line of words (the screen reader's, and the tests'). */
export const factText = (f: MomentFact): string => `${f.before}${f.name ?? ''}${f.after}`;

const youAt = (m: ResultsModel): Standing => ({ time: m.finish?.seconds ?? null, distance: m.distance });
const ghostAt = (g: ResultsModel['ghosts'][number]): Standing => ({ time: g.time ?? null, distance: g.distance ?? 0 });
/** A rider's run as it rides next, its own (a rider reading you finished where this race took it: `time`). */
const realAt = (g: ResultsModel['ghosts'][number]): Standing => ({ time: g.real !== undefined ? g.real : (g.time ?? null), distance: g.distance ?? 0 });

/** Round 12 (r1, the recheck's n10, n15, n19): the riders Details offers "Make Rival" on. A ghost or a grudge of this
 *  race, never your best or a friend, ahead of this run and of your best, on the time it rides next: what the game's
 *  own check reads (app.ts callRival), so a button never stands over a press the game refuses. None where no new call
 *  can ride next. */
export function rivalOffers(m: ResultsModel): string[] {
  if (!m.rivalCall || m.rivalCall.open === false) return [];
  const me = youAt(m);
  const mine = m.ghosts.find((g) => g.kind === 'you');
  const best: Standing | null = mine ? realAt(mine) : m.finish?.bestTime ? { time: m.finish.bestTime, distance: m.distance } : null;
  return m.ghosts.filter((g) => g.kind !== 'you' && g.kind !== 'friend' && aheadOf(realAt(g), me) && (!best || aheadOf(realAt(g), best))).map((g) => g.name);
}
// (The words of the Daily's and the Cup's race line, game/settle.ts dailyLine: eventMedal reads them back.)
const MEDAL = ['', medalWord(1), medalWord(2), medalWord(3)];

/** Where you finished: one more than the ghosts ahead of you in the race's order (standing.ts). */
export function placeOf(m: ResultsModel): { rank: number; of: number } | null {
  if (m.ghosts.length === 0) return null;
  const me = youAt(m);
  return { rank: 1 + m.ghosts.filter((g) => aheadOf(ghostAt(g), me)).length, of: m.ghosts.length + 1 };
}

/** The nearest rider: who was just ahead and by how much, or for a winner how far clear of the next. Margins are the
 *  rows' own ("0.4 s" between finishers, "85 m" between the rest); short: you stopped short of a finisher above. */
export interface NearLine {
  side: 'behind' | 'clear' | 'short';
  gap: string;
  name: string | null;
  kind: GhostKind | null;
}

export function nearLine(m: ResultsModel): NearLine | null {
  const me = youAt(m);
  const order = [...m.ghosts].sort((a, b) => byStanding(ghostAt(a), ghostAt(b)));
  const ahead = order.filter((g) => aheadOf(ghostAt(g), me));
  if (ahead.length > 0) {
    const above = ahead[ahead.length - 1];
    const gap = margin(ghostAt(above), me);
    if (gap === null) {
      const short = Math.max(1, Math.round((m.finishZ ?? above.distance ?? m.distance) - m.distance));
      return { side: 'short', gap: metres(short), name: null, kind: null };
    }
    return { side: 'behind', gap: nb(gap), name: above.name, kind: above.kind };
  }
  const below = order.find((g) => !aheadOf(ghostAt(g), me));
  if (!below) return null;
  const gap = margin(me, ghostAt(below));
  if (gap === null) return m.finish ? { side: 'clear', gap: tr('results.fact.onlyFinisher'), name: null, kind: null } : null;
  return { side: 'clear', gap: nb(gap), name: below.name, kind: below.kind };
}

/** The Daily's or the Cup's medal this run, read from its race line ("Daily: Silver. Gold at 2:31.4."), and the next
 *  medal's mark; null on any other run. */
export function eventMedal(m: ResultsModel): { event: 'Daily' | 'Cup'; medal: number; next: string | null } | null {
  const l = m.raceLine?.text ?? '';
  const got = /^(Daily|Cup): (Bronze|Silver|Gold)\.(?: ((?:Silver|Gold) at [\d:.]+)\.)?$/.exec(l);
  if (got) return { event: got[1] as 'Daily' | 'Cup', medal: MEDAL.indexOf(got[2]), next: got[3] ?? null };
  const none = /^(Daily|Cup): (Bronze at [\d:.]+)\.$/.exec(l);
  return none ? { event: none[1] as 'Daily' | 'Cup', medal: 0, next: none[2] } : null;
}


/**
 * The moment a results screen leads with. A wreck says how far it got and where it ended. A Trial leads with its own
 * figure lit by its medal. A Daily or a Cup with a medal leads with the time the medal was won on, the medal in words,
 * and the place in the race as the fact, so the two can never read as disagreeing ("3rd" over "a silver time").
 * Any other finish leads with the place, and the fact is the best thing the run did: a rider of The Twelve beaten or
 * holding you off, a new best, else the nearest rider.
 */
export function resultsMoment(m: ResultsModel): Moment {
  const fin = m.finish ?? null;
  if (!fin) {
    const short = typeof m.finishZ === 'number' ? Math.round(m.finishZ - m.distance) : 0;
    const where = short > 0 ? tr('results.moment.fromLine', { m: metres(short) }) : '';
    const before = [m.crashCause, where].filter(Boolean).join(', ');
    return { kind: 'wreck', figure: metres(m.distance), of: '', word: tr('results.moment.wiped'), time: null, medal: 0, fact: before ? { before, name: null, after: '', tone: 'plain', who: null, rider: null } : null, ...(m.trial || nightDepth(m) ? {} : on(m)) };
  }
  if (m.trial?.figure) {
    const md = Math.max(0, Math.min(3, Math.floor(m.trial.medal)));
    // (No medal: the words still say it was the Trial, which only the button said: "0 perfects / Across the line".)
    return { kind: md >= 3 ? 'win' : md > 0 ? 'podium' : 'finish', figure: m.trial.figure, of: m.trial.unit, word: m.trial.word ?? tr('results.moment.trial'), time: null, medal: md, fact: null };
  }
  const place = placeOf(m);
  // (A Long Night ridden through leads with its depth, not the last leg's race: "2 legs / Your deepest night".)
  const night = nightDepth(m);
  if (night && night.legs > 0) {
    const fact: MomentFact | null = night.deepest ? { before: tr('results.moment.deepest', { deepest: night.deepest }), name: null, after: '', tone: 'plain', who: null, rider: null } : place ? { before: tr('results.moment.lastLeg', { place: ordinal(place.rank), of: place.of }), name: null, after: '', tone: 'plain', who: null, rider: null } : null;
    return { kind: night.best ? 'win' : 'finish', figure: String(night.legs), of: tr('results.moment.legs', { n: night.legs }), word: tr(night.best ? 'results.moment.deepestNight' : 'results.moment.night'), time: null, medal: 0, fact };
  }
  const em = eventMedal(m);
  if (em && em.medal > 0) {
    const fact: MomentFact | null = place ? { before: tr('results.moment.inRace', { place: ordinal(place.rank), of: place.of }), name: null, after: '', tone: 'plain', who: null, rider: null } : null;
    return { kind: em.medal >= 3 ? 'win' : 'podium', figure: clock(fin.seconds), of: '', word: tr(em.event === 'Daily' ? 'results.moment.medalDaily' : 'results.moment.medalCup', { medal: MEDAL[em.medal] }), time: null, medal: em.medal, fact };
  }
  const fact = momentFact(m);
  // (Round 12, q2, the critics' recheck s13: never on a Trial, a figure or none, or a night, as the wreck's.)
  const at = m.trial || night ? {} : on(m);
  if (!place) return { kind: 'finish', figure: clock(fin.seconds), of: '', word: tr('results.moment.across'), time: null, medal: 0, fact, ...at };
  const kind: MomentKind = place.rank === 1 ? 'win' : place.rank <= 3 && place.of >= 4 ? 'podium' : 'finish';
  const word = tr(kind === 'win' ? 'results.moment.first' : kind === 'podium' ? 'results.moment.podium' : 'results.moment.across');
  return { kind, figure: ordinal(place.rank), of: tr('results.moment.of', { n: place.of }), word, time: clock(fin.seconds), medal: 0, fact, ...at };
}

/** Round 12 (q2): the moment's "on Frostfang", the name kept from translation as the title's (title.ts `where`). */
function where(mountain: string): HTMLElement {
  const name = h('span', '', mountain);
  name.setAttribute('translate', 'no');
  const [a, b] = tr('results.moment.on', { mountain: '\u0000' }).split('\u0000');
  return h('span', 'gs9-mo-where', a, name, b ?? '');
}

/** Round 12 (q2, r1's n34): the moment's mountain, where the model names one. */
const on = (m: Pick<ResultsModel, 'where'>): { where?: string } => (m.where ? { where: m.where } : {});

/** A Long Night's depth, from the race line app.ts writes for one ("The Long Night: 2 legs: your deepest night", "The
 *  Long Night: 1 leg. Your deepest: 2 legs and 340 m"). */
export function nightDepth(m: ResultsModel): { legs: number; best: boolean; deepest: string | null } | null {
  const got = /^The Long Night: (.+?)(?:: (your deepest night)|\. Your deepest: (.+))$/.exec(m.raceLine?.text ?? '');
  if (!got) return null;
  const legs = /^(\d+)\s+legs?\b/.exec(got[1]);
  return { legs: legs ? Number(legs[1]) : 0, best: !!got[2], deepest: got[3] ?? null };
}

/** The best thing a finish did, by rank: The Twelve, a new best, the nearest rider. */
function momentFact(m: ResultsModel): MomentFact | null {
  const fin = m.finish ?? null;
  const tw = m.twelve ?? null;
  const near = nearLine(m);
  if (tw?.rider && tw.tone === 'fell') return { before: '', name: tw.rider.name, after: tr('results.fact.beaten', { n: tw.beaten, of: tw.of }), tone: 'twelve', who: 'rider', rider: tw.rider };
  if (tw?.tone === 'crowned') return { before: tr('results.fact.crowned'), name: null, after: '', tone: 'twelve', who: null, rider: tw.rider };
  if (tw?.rider && tw.tone === 'held') return { before: '', name: tw.rider.name, after: near?.side === 'behind' && near.name === tw.rider.name ? tr('results.fact.heldOffBy', { gap: near.gap }) : tr('results.fact.heldOff'), tone: 'twelve', who: 'rider', rider: tw.rider };
  if (tw?.tone === 'final') return { before: curly(tw.line.replace(/\.$/, '')), name: null, after: '', tone: 'twelve', who: null, rider: tw.rider };
  if (fin?.newBest) {
    // (Round 10: a save's first finish says what its card counts, the ghosts it overtook, so a winner who overtook three
    // of six reads "3 of 4 ghosts overtaken" beside it as the same three. Three critics read the place and the count as
    // a contradiction without it.)
    if (fin.bestTime === null && firstFinish(m.runs) && m.ghostsPassed > 0) return { before: tr('results.fact.overtook', { n: m.ghostsPassed }), name: null, after: '', tone: 'best', who: null, rider: null };
    if (fin.bestTime === null) return { before: tr(firstFinish(m.runs) ? 'results.fact.firstEver' : 'results.fact.first'), name: null, after: '', tone: 'best', who: null, rider: null };
    const gap = timeGap(fin.seconds, fin.bestTime);
    return { before: gap >= 1 ? tr('results.fact.newBest', { gap: nb(gapSeconds(gap)) }) : tr('results.fact.newBestBare'), name: null, after: '', tone: 'best', who: null, rider: null };
  }
  // Round 12 (R1): the run's goal paid off: the rider Ride named, against you, before the nearest rider.
  const gr = goalRider(m.goal ?? null);
  const g = gr ? m.ghosts.find((x) => x.name === gr && x.kind !== 'you') : undefined;
  if (g) {
    const ahead = aheadOf(ghostAt(g), youAt(m));
    const gap = ahead ? margin(ghostAt(g), youAt(m)) : margin(youAt(m), ghostAt(g));
    const who = g.kind === 'grudge' ? 'grudge' : 'ghost';
    if (gap !== null) return { before: tr(ahead ? 'results.fact.behind' : 'results.fact.ahead', { gap: nb(gap) }), name: g.name, after: '', tone: 'plain', who, rider: null };
  }
  if (near && near.name) {
    const who = near.kind === 'grudge' ? 'grudge' : near.kind === 'you' ? 'you' : 'ghost';
    const name = near.kind === 'you' ? tr('results.yourBest') : near.name;
    return near.side === 'behind' ? { before: tr('results.fact.behind', { gap: near.gap }), name, after: '', tone: 'plain', who, rider: null } : { before: tr('results.fact.ahead', { gap: near.gap }), name, after: '', tone: 'plain', who, rider: null };
  }
  return null;
}

// ---------------------------------------------------------------- beat two: the one reward

/** What opened leads by what changes play most: a mountain, a sled, a feature, a mirror ... gifts last. */
const RANK_ORDER: readonly RewardCard['kind'][] = ['open', 'sled', 'feature', 'mirror', 'legs', 'hour', 'gate', 'garage', 'charm', 'flourish', 'title', 'gifts'];

/** Every gift this run paid: the run's own and any prize of gifts a page it reached gave ("70 gifts"), and (round 10,
 *  wave B, the deck3 lane) the missions, stars, place and medals, a race of The Twelve and the seventh day, as Details
 *  lists them (paid.ts): the card, Details and the Garage door add up. */
export function storyGifts(m: ResultsModel): number {
  return paidTotal(m);
}

/** The one reward the second beat turns over, or null for a run that opened nothing (the bar turns over alone). */
export type StoryReward =
  | { kind: 'mountain'; mountain: UnlockedMountain }
  /** `own`: the kicker names the level the bar stands at, so the bar's own label is left off. */
  | { kind: 'prize'; reward: RewardCard; kicker: string; name: string; line: string | null; own: boolean }
  | { kind: 'sled'; name: string }
  /** Round 10: a first finish's card, the next mountain and the ghosts passed toward it. */
  | { kind: 'next'; name: string; biome: UnlockedMountain['biome']; have: number; need: number };

/** Round 11 (clear4): what else a run that opened a mountain opened, as Details lists it (the other mountains by their
 *  short names, then the rest), or null. "Gablefall" and a charm were said only in Details. */
export function alsoOpened(m: ResultsModel): string | null {
  const reach = reachAt(m.runs ?? Infinity);
  const list = [...(m.unlockedMountains ?? []).slice(1).map((u) => shortMountain(u.name)), ...(m.spine?.opened ?? []).filter((r) => r.kind !== 'open' && r.kind !== 'gifts').map((r) => (r.kind === 'feature' ? prizeWords(r, reach) : prize(r))).filter((x): x is string => !!x)];
  return list.length > 0 ? tr('results.card.also', { list: list.join(', ') }) : null;
}

export function storyReward(m: ResultsModel): StoryReward | null {
  const mt = m.unlockedMountains?.[0];
  if (mt) return { kind: 'mountain', mountain: mt };
  // (Round 10, D1: a first finish names only what the run showed. Its card is the next mountain and the ghosts
  // passed toward it, never a prize of a system not met yet: "A second charm gate" waits.)
  if (firstFinish(m.runs)) {
    const u = m.nextUnlock;
    return u?.kind === 'mountain' ? { kind: 'next', name: u.name, biome: u.biome, have: Math.min(u.have, u.need), need: u.need } : null;
  }
  const sp = m.spine;
  // (A prize of gifts is not turned over: it joins the run's own on the bar, one figure, "+124 gifts". A card of "70
  // gifts" over "+54 gifts" read as two hauls that disagree, the bigger one not yours.)
  // (Round 11, clear3: nor one whose system is not yet named (reached.ts): run 2's "Level 3 / Daily contracts / Three
  // goals each day" named contracts a run before the game says what they are, and run 3's "The Spirit Album" nine runs
  // before. Its door says it when it is reached; the bar shows the level alone.)
  const reach = reachAt(m.runs ?? Infinity);
  const opened = [...(sp?.opened ?? [])].filter((o) => o.kind !== 'gifts' && prizeWords(o, reach) !== null).sort((a, b) => RANK_ORDER.indexOf(a.kind) - RANK_ORDER.indexOf(b.kind));
  const r = opened[0];
  if (r) {
    // (The kicker names the rank the bar reached, whichever page gave the prize: "Rider Rank 5" over a part-filled
    // bar at page 6 read as not reached. A chapter's page is the month's chapter, not Rider Rank.)
    // (A piece that is no page's says where it came from, "Pinecrest’s set": a mastery board gave it, not the rank.)
    // (Round 10: the level, shown from 1: "Level 6".)
    // (Round 10, wave B, DECISIONS 425: the level whose reward it is, as level rewards list it. A page that waited a run
    // for the one-a-run pace, or a new mountain's hour told on a later run (almanac.ts owedRewards, "A level reward"),
    // said the bar's level: "Level 18" over a reward listed under level 17. Those say "Level 17 reward" now, over the
    // bar's own level; a reward of the level just reached keeps "Level 18" alone.)
    const lv = levelOf(r.page);
    const own = !r.from && !r.chapter && lv >= levelOf(sp?.after.page ?? r.page);
    // (The fifth reader round: an hour told late, "Level 17 reward" at level 17, read as "why now?". It says it is new.)
    const kicker = r.from && r.page <= 0 ? curly(r.from) : r.chapter ? tr('results.card.chapter') : own ? tr('results.card.level', { n: lv }) : r.from ? tr('results.card.levelNew', { n: lv }) : tr('results.card.levelReward', { n: lv });
    // (r1, the recheck's n19: the rival's card sends you to Details only when Details offers a pick on these results.)
    const line = r.name === RIVAL_REWARD && rivalOffers(m).length === 0 ? tr('results.says.rivalLater') : (SAYS[r.name] ?? null);
    return { kind: 'prize', reward: r, kicker, name: prize(r), line, own };
  }
  // A sled this run's gifts made affordable: named, and it waits in the garage (Details has the way in).
  const u = m.nextUnlock;
  if (u?.kind === 'sled' && u.gifts <= 0) {
    // (The garage's price, which nextUnlock carries for a sled.)
    const price = u.price ?? 0;
    if (price > 0 && m.wallet - m.giftsEarned < price) return { kind: 'sled', name: u.name };
  }
  return null;
}

// ---------------------------------------------------------------- beat three: the one button

/** The one button's words: what it rides, and why. */
export interface StoryButton {
  label: string;
  why: string | null;
  aria: string;
}

export function storyButton(m: ResultsModel): StoryButton {
  const b = buttonWords(m);
  // Said once: the rider the moment's fact names is not named again on the button ("Pip Thistle held you off" over
  // "Rematch"). A reader hears the whole name in the button's own. (Round 10: the mountain the card turns over is
  // said by its short name, "Ride Frostfang": "Ride It" read as riding the card.)
  const fact = resultsMoment(m).fact;
  const named = /^(Rematch|Next Duel:|Race) (.+)$/.exec(b.label);
  if (named && fact?.name && named[2] === fact.name) return { ...b, label: named[1] === 'Rematch' ? tr('results.button.rematchShort') : tr('results.button.raceAgain') };
  // (Curly apostrophes on what is drawn: "Today’s Daily"; the spine's words keep their own for its tests and harness.)
  return { ...b, label: curly(b.label) };
}

function buttonWords(m: ResultsModel): StoryButton {
  const p = m.spine?.primary ?? null;
  const label = m.runAgainLabel?.text ?? p?.text ?? tr('results.button.again');
  // The spine's line, when the label is the spine's (a friend's challenge names its own label and has no line).
  const raw = p && p.text === label ? p.sub : null;
  // A mountain this run opened becomes the button when the spine's choice is a plain run again (app.ts sends Run Again
  // there, by the button or Space); otherwise it is named on the card and waits on the title's picker.
  const mt = m.unlockedMountains?.[0];
  // (Round 10: whatever else the spine would ride, as long as the label is its own and not a friend's or the night's:
  // the mountain just opened is what a player wants next. The sketch's run 5.)
  if (mt && (p ? p.text === label : label === tr('results.button.again')) && !m.trial && !nightDepth(m)) return { label: tr('results.button.ride', { mountain: shortMountain(mt.name) }), why: curly(mt.tagline), aria: tr('results.aria.ride', { mountain: mt.name }) };
  // A rematch's reason is the rival's time as it rides next, its own run (r1, the recheck's n15): beat one already says
  // how far behind you were. A time your best has beaten is no goal, and is not said (goals.ts runGoal's unbeaten).
  if (p?.kind === 'rematch' && p.text === label) {
    const name = label.replace(/^Rematch /, '');
    const rival = m.ghosts.find((g) => g.name === name);
    const time = rival ? realAt(rival).time : null;
    const held = m.finish ? Math.min(m.finish.bestTime ?? Infinity, m.finish.seconds) : Infinity;
    // (The name says the reason the button shows, not the spine's gap: r1's LOOK read "1:59.4 to beat" on screen and
    // "0.9 s behind" in the name.)
    const why = tr('results.reason.beat', { time: clock(time ?? 0) });
    if (time !== null && time < held) return { label, why, aria: tr('results.aria.rematch', { text: p.text, short: why }) };
  }
  // A Long Night ridden through says its depth in beat one: the button says what it does.
  if (m.finish && label === tn('night.again') && (nightDepth(m)?.legs ?? 0) > 0) return { label, why: tn('night.again.why'), aria: m.runAgainLabel?.aria ?? label };
  // The Daily's or the Cup's next medal is what another run there is for: its mark and how far off it was.
  const em = eventMedal(m);
  if (em?.next && (!p || p.kind === 'again') && m.finish) {
    const mark = /^(Bronze|Silver|Gold) at (\d+):(\d+\.\d)$/.exec(em.next);
    const gap = mark ? m.finish.seconds - (Number(mark[2]) * 60 + Number(mark[3])) : 0;
    return { label, why: nb(gap >= 0.05 ? tr('results.goal.markGap', { mark: em.next, s: gap.toFixed(1) }) : em.next), aria: tr('results.aria.mark', { label, mark: em.next }) };
  }
  // Round 12 (R1): a plain Run Again's reason is the next run's goal, the one the press will carry (goals.ts runGoal),
  // never a level or a rider the next race will not hold (R0: run 2's results named the level, and run 51's a rider met
  // in no race). The goal of your best is said as the stage to find there.
  const g = m.nextGoal ?? null;
  if (g && plainAgain(m)) {
    const why = buttonFinds(m) ? (m.verdict?.find ?? null) : runGoalWords(g);
    if (why) return { label, why: nb(why), aria: tr('results.aria.againWhy', { why }) };
  }
  return { label, why: raw ? nb(curly(raw)) : null, aria: m.runAgainLabel?.aria ?? p?.aria ?? label };
}

// ---------------------------------------------------------------- the story

/** A beat of the story, for its sound and its signal. */
export type StoryBeat = 'fill' | 'page' | 'card' | 'button';

/**
 * The results' settle signal (round 12): the "button" beat says the card has settled. (The bot jobs do not start on it:
 * they run from the results' first frame, on every way in, ghosts.ts JOBS_AFTER_RESULTS_MS and jobsWait, the main
 * lane's call at g1's merge.) It reaches the app exactly once a results, however the story lands: played to the
 * button, landed early by a
 * tap, a key or Details, or whole under reduced motion. The same results drawn again in place (the ad's double, a
 * mission swapped) or come back to from the reel do not send it again. Every other beat passes.
 */
export class SettleOnce {
  private sent = false;
  /** A new results opened. */
  reset(): void {
    this.sent = false;
  }
  pass(kind: StoryBeat): boolean {
    if (kind !== 'button') return true;
    if (this.sent) return false;
    this.sent = true;
    return true;
  }
}

export interface StoryHooks {
  again(): void;
  home(): void;
  details(): void;
  /** A beat landed, for its sound: the bar's stretches, a page turned, the card turned, the button (sent once the story
   *  has landed, however it lands: the results' settle signal). */
  beat(kind: StoryBeat, i: number): void;
  /** The bar's fill starts: the run's finished missions are paid now (their chimes and coins). */
  paid(): void;
  /** Photo mode over the scene as it stands (absent: no button). */
  photo?: () => void;
  /** You beat a friend's challenge: send yours back (absent: no button). */
  sendBack?: () => void;
  /** Round 10: the garage, from the second run while nothing has been bought there (absent: no button). */
  garage?: () => void;
}

/**
 * The story, built once per results and played or landed whole. Its element is the results' first view; Details
 * opens one level down (results.ts).
 */
export class Story {
  readonly el: HTMLElement;
  readonly again: HTMLButtonElement;
  /** Round 12 (q5): the moment's block (how you did, the headline, the fact and the verdict), measured by the results for
   *  the finish shot (results.ts wordsBox). */
  readonly mo: HTMLElement;
  private timers: number[] = [];
  private anims: Animation[] = [];
  private done = false;
  private isPaid = false;
  private buttonSent = false;
  private readonly segs: BarSegment[];
  private readonly fillEl: HTMLElement | null = null;
  private readonly pageEl: HTMLElement | null = null;

  constructor(
    private readonly m: ResultsModel,
    ctx: Ctx,
    private readonly mode: InputMode,
    private readonly hooks: StoryHooks,
    offers: HTMLElement[],
  ) {
    const mo = resultsMoment(m);
    this.el = h('section', `gs9-story ${reduced() ? 'is-done' : 'is-playing'}`);

    // Beat one: how you did, at the top of the logo's side, over the scene.
    const moEl = h('div', `gs9-mo is-${mo.kind}`);
    this.mo = moEl;
    moEl.setAttribute('aria-hidden', 'true');
    const fig = h('div', 'gs9-mo-figrow', h('span', 'gs9-mo-fig gs9-num', mo.figure), mo.of ? h('span', 'gs9-mo-of', mo.of) : null);
    fig.dataset.beat = '0';
    const rule = h('span', 'gs9-mo-rule');
    rule.dataset.beat = '0';
    const word = h('div', 'gs9-mo-word', mo.medal > 0 ? medalDisc(mo.medal) : null, h('span', '', mo.word), mo.time ? h('span', 'gs9-mo-time gs9-num', mo.time) : null, mo.where ? where(mo.where) : null);
    word.dataset.beat = '1';
    moEl.append(fig, rule, word);
    let factEl: HTMLElement | null = null;
    if (mo.fact) {
      const f = mo.fact;
      factEl = h('p', `gs9-mo-fact is-${f.tone}`);
      if (f.rider) {
        const bust = h('span', 'gs9-mo-bust');
        bust.innerHTML = riderBust(f.rider.hat, f.rider.accent);
        factEl.style.setProperty('--rider', f.rider.accent);
        factEl.append(bust);
      }
      const who = f.name ? h('span', `gs9-who is-${f.who ?? 'ghost'}`, f.name) : null;
      who?.setAttribute('translate', 'no');
      factEl.append(h('span', 'gs9-mo-fact-t', f.before, who, f.after));
      factEl.dataset.beat = '2';
      factEl.setAttribute('aria-hidden', 'true');
      // (Beside the figure, inside the headline's rule, clear of the rider: on a desk and on a phone alike. Round 9, the
      // polish lane: on a phone it led the column at the foot of the screen, the rider between it and its headline.)
      moEl.append(factEl);
      moEl.classList.add('has-fact');
    }
    // Round 12 (R1, R4): the verdict in the points line's place, size and ink: against the last run here, then the best.
    // The points went to Details (R5): readers judged every run by them and called a slower run better.
    const vd = verdictLine(m);
    const tl = tryLine(m);
    for (const [line, cls] of [
      [vd, 'gs9-mo-vd'],
      [tl, 'gs9-mo-try'],
    ] as const) {
      if (!line) continue;
      const p = h('p', `gs9-mo-pts ${cls}`, keepLast(line));
      p.dataset.beat = '2';
      moEl.append(p);
    }
    // (The moment is hidden from readers and read out whole: its verdict too.)
    const ptsSaid = vd || tl ? sr([vd, tl].filter(Boolean).join('. ')) : null;
    // What a reader hears for beat one: the same words, once. (Round 10: one full stop, where a fact ends in its own:
    // "11 of 12 down.." was read out.)
    const head = tr(mo.where ? (mo.time ? 'results.sr.momentTimeOn' : 'results.sr.momentOn') : mo.time ? 'results.sr.momentTime' : 'results.sr.moment', { figure: mo.of ? `${mo.figure} ${mo.of}` : mo.figure, word: mo.word, time: mo.time ?? '', mountain: mo.where ?? '' });
    const said = sr(mo.fact ? tr('results.sr.withFact', { head, fact: factText(mo.fact).replace(/[.\s]+$/, '') }) : head);

    // Beat two: the one reward, turned over, with Rider Rank's bar and the gifts at its foot.
    const col = h('div', 'gs9-col');
    const reward = storyReward(m);
    const got = h('div', `gs9-card gs9-got${reward ? '' : ' is-bar'}`);
    got.dataset.beat = '3';
    let rankInKicker = false;
    if (reward?.kind === 'mountain') {
      const sky = h('span', 'gs-mtn-sky');
      sky.innerHTML = biomeArt(reward.mountain.biome);
      const art = h('span', `gs9-got-art b-${reward.mountain.biome}`, sky);
      // (Round 11, clear3: by its short name, as run 1's card and the button say it: "Frostfang" on run 1 and
      // "Frostfang Glacier" on run 2 read as two mountains.)
      const n = h('span', 'gs9-got-n', shortMountain(reward.mountain.name));
      n.setAttribute('translate', 'no');
      // (Round 11, clear4: opened by the ghosts beaten, it says how many, as run 1's card counted them.)
      const g = reward.mountain.ghosts ?? 0;
      got.append(art, h('span', 'gs9-got-k', keepLast(g > 0 ? tr('results.card.newBy', { n: g }) : tr('results.card.new'))), n);
      const also = alsoOpened(m);
      if (also) got.append(h('span', 'gs9-got-l', also));
    } else if (reward?.kind === 'prize') {
      rankInKicker = reward.own;
      const n = h('span', 'gs9-got-n', reward.name);
      n.setAttribute('translate', 'no');
      got.append(h('span', 'gs9-got-art is-gift', ico9(rewardGlyph(reward.reward.kind, reward.reward))), h('span', 'gs9-got-k', reward.kicker), n);
      if (reward.line) got.append(h('span', 'gs9-got-l', reward.line));
    } else if (reward?.kind === 'sled') {
      const n = h('span', 'gs9-got-n', reward.name);
      n.setAttribute('translate', 'no');
      got.append(h('span', 'gs9-got-art is-gift', ico9('sledBold')), h('span', 'gs9-got-k', tr('results.card.ready')), n);
    } else if (reward?.kind === 'next') {
      // (Round 10: a first finish's card. The next mountain's picture and name, and the ghosts passed toward it as
      // pips in mint, the ghosts' colour, with their words.)
      const sky = h('span', 'gs-mtn-sky');
      sky.innerHTML = biomeArt(reward.biome);
      const art = h('span', `gs9-got-art b-${reward.biome}`, sky);
      // (Its short name, as the title's chips and the button say it: "Frostfang".)
      const n = h('span', 'gs9-got-n', shortMountain(reward.name));
      n.setAttribute('translate', 'no');
      const pips = h('span', 'gs10-pips');
      pips.setAttribute('aria-hidden', 'true');
      // (A pip a ghost while they fit; past eight the words say it alone.)
      if (reward.need <= 8) for (let i = 0; i < reward.need; i++) pips.append(h('i', i < reward.have ? 'is-lit' : ''));
      const passed = h('span', 'gs10-passed', pips, h('span', 'gs10-passed-w', tr('results.card.passed', { have: reward.have, n: reward.need })));
      got.classList.add('is-next');
      got.append(art, h('span', 'gs9-got-k', tr('results.card.next')), n, passed);
    }
    const sp = m.spine ?? null;
    const all = storyGifts(m);
    const giftsEl = (): HTMLElement => h('span', 'gs9-gifts', ico9('gift'), h('span', 'gs9-num', tr('results.card.gifts', { n: fmt(all) })));
    // (Round 10: the level joins the card from the second run; a first finish says the gifts alone.)
    const level = sp && !firstFinish(m.runs) ? sp : null;
    this.segs = level ? barSegments(level.before, level.after) : [];
    if (level) {
      const a = level.after;
      this.fillEl = h('span', 'gs9-bar-fill');
      const bar = h('span', 'gs9-bar', this.fillEl);
      bar.setAttribute('aria-hidden', 'true');
      this.fillEl.style.transform = `scaleX(${(reduced() ? barShare(a) : this.segs.length > 0 ? this.segs[0].from : barShare(a)).toFixed(4)})`;
      this.pageEl = h('span', 'gs9-num', String(levelOf(reduced() || this.segs.length === 0 ? a.page : this.segs[0].page)));
      // (Round 11, clear4: the first results to show the level (run 2's) say what fills it: "Level 3" came from nowhere.)
      const label = rankInKicker ? null : h('span', 'gs9-rank-l', tr('results.card.levelLead'), this.pageEl, m.runs === 2 ? tr('results.card.levelFrom') : null);
      const gifts = all > 0 ? giftsEl() : null;
      const xp = level.ticks.reduce((s, t) => s + t.xp, 0);
      got.append(h('div', `gs9-rank${label ? '' : ' is-bare'}`, label, bar, gifts), sr(all > 0 ? tr('results.sr.levelGifts', { level: levelSaid(a.page, xp, m.runs), gifts: tr('results.sr.gifts', { n: all }) }) : levelSaid(a.page, xp, m.runs)));
    } else if (all > 0) got.append(h('div', 'gs9-rank is-bare', giftsEl()));
    // Round 12 (R1): what gifts are for, under them on a save's first results (R0's readers took them to fill the level).
    // (Round 12, q3: only where the Garage button is: run 1's results, a first finish, have none, and 8 of m1's 10 readers
    // looked for it. Run 1 shows no level for the gifts to be taken to fill.)
    if (giftsSaid(all, m.runs, this.hooks.garage !== undefined)) got.append(h('span', 'gs9-got-l gs9-gifts-for', tr('results.card.giftsBuy')));
    const showCard = got.childElementCount > 0;

    // Beat three: the one button with its reason, then Home, Photo and Details.
    const bw = storyButton(m);
    const key = mode === 'touch' ? null : mode === 'gamepad' ? padBtn(tr('results.pad.go')) : kbd(tr('results.key.go'));
    key?.setAttribute('aria-hidden', 'true');
    const t = h('span', 'gs9-go-t', h('span', 'gs9-go-v', bw.label), bw.why ? h('span', 'gs9-go-why', keepLast(bw.why)) : null);
    t.querySelector('.gs9-go-v')?.setAttribute('translate', 'no');
    this.again = b9(ctx, 'primary', [t, key], { icon: 'play', fk: 'again', sound: 'confirm', gameKey: true, aria: bw.aria, cls: `gs9-go${[...bw.label].length >= LONG_LABEL ? ' is-long' : ''}`, onClick: () => this.hooks.again() });
    if (key) this.again.setAttribute('aria-keyshortcuts', 'Space');
    const go = h('div', 'gs9-go-row', this.again);
    go.dataset.beat = '4';
    // (Round 10, D1: the foot grows as the player reaches what it opens. A first finish has Home and Details alone,
    // both quiet. From the second run, the garage while nothing has been bought there (an offer of gifts shows once
    // something has), and Photo. The offers ride first, as the game gives them.)
    const first = firstFinish(m.runs);
    const photo = first ? undefined : this.hooks.photo;
    const garage = first ? undefined : this.hooks.garage;
    const send = this.hooks.sendBack;
    const foot = h(
      'div',
      'gs9-foot',
      ...offers,
      garage ? b9(ctx, 'secondary', tr('results.foot.garage'), { icon: 'gift', fk: 'garage', aria: tr('results.aria.garage'), onClick: () => garage() }) : null,
      // (Photo is secondary, as on the pause card. Round 9, the polish lane.)
      photo ? b9(ctx, 'secondary', tr('results.foot.photo'), { icon: 'camera', fk: 'photo', onClick: () => photo() }) : null,
      send ? b9(ctx, 'secondary', tr('results.foot.send'), { icon: 'link', fk: 'send', aria: tr('results.aria.send'), onClick: () => send() }) : null,
      b9(ctx, 'quiet', tr('results.foot.home'), { icon: 'back', fk: 'home', sound: 'back', onClick: () => this.hooks.home() }),
      b9(ctx, 'quiet', tr('results.foot.details'), { icon: 'chevR', fk: 'details', aria: tr('results.aria.details'), onClick: () => this.hooks.details() }),
    );
    foot.dataset.beat = '5';
    if (showCard) col.append(got);
    col.append(go, foot);
    this.el.append(moEl, said, ...(ptsSaid ? [ptsSaid] : []), col);
  }

  get playing(): boolean {
    return !this.done;
  }

  /** Plays the story from the start (the results just opened). Reduced motion lands it whole. */
  play(): void {
    if (reduced()) {
      this.finish();
      return;
    }
    const at = (ms: number, f: () => void) => this.timers.push(window.setTimeout(f, ms));
    for (const el of Array.from(this.el.querySelectorAll<HTMLElement>('[data-beat]'))) at(BEAT_AT[Number(el.dataset.beat)] ?? 0, () => el.classList.add('is-on'));
    at(STORY_TIMING.CARD_MS, () => this.hooks.beat('card', 0));
    at(STORY_TIMING.BUTTON_MS, () => this.button());
    at(STORY_TIMING.FILL_AT, () => this.pay());
    this.fill();
    at(STORY_TIMING.END_MS, () => this.finish());
  }

  /** The bar fills stretch by stretch; at the top of a page the page turns (its stamp) and it fills on. */
  private fill(): void {
    const fillEl = this.fillEl;
    if (!fillEl || this.segs.length === 0) return;
    const plan = fillPlan(this.segs);
    this.segs.forEach((g, i) => {
      const f = plan[i];
      this.timers.push(
        window.setTimeout(() => {
          if (this.pageEl) this.pageEl.textContent = String(levelOf(g.page));
          if (typeof fillEl.animate === 'function') this.anims.push(fillEl.animate([{ transform: `scaleX(${g.from})` }, { transform: `scaleX(${g.to})` }], { duration: f.ms, easing: i === this.segs.length - 1 ? EASE_OUT : 'linear', fill: 'forwards' }));
          this.hooks.beat('fill', i);
          if (g.to >= 1)
            this.timers.push(
              window.setTimeout(() => {
                if (this.pageEl) this.pageEl.textContent = String(levelOf(g.page + 1));
                this.hooks.beat('page', i);
              }, f.ms),
            );
        }, f.at),
      );
    });
  }

  /** Lands everything at once: a tap or a key, the end of the timeline, or reduced motion. */
  finish(): void {
    if (this.done) return;
    this.done = true;
    for (const t of this.timers) clearTimeout(t);
    this.timers.length = 0;
    for (const a of this.anims) a.cancel();
    this.anims.length = 0;
    const sp = this.m.spine;
    if (sp && this.fillEl) this.fillEl.style.transform = `scaleX(${barShare(sp.after).toFixed(4)})`;
    if (sp && this.pageEl) this.pageEl.textContent = String(levelOf(sp.after.page));
    for (const s of Array.from(this.el.querySelectorAll<HTMLElement>('[data-beat]'))) s.classList.add('is-on');
    this.el.classList.remove('is-playing');
    this.el.classList.add('is-done');
    // A keyboard player waiting on the story lands on the button as it arrives.
    if (this.mode === 'keyboard' && document.activeElement === this.el) this.again.focus({ preventScroll: true });
    this.pay();
    this.button();
  }

  /** The button has come forward: sent at its beat, or as the story lands before it. */
  private button(): void {
    if (this.buttonSent) return;
    this.buttonSent = true;
    this.hooks.beat('button', 0);
  }

  /** The run's finished missions are paid once, as the fill starts or as the story lands whole. */
  private pay(): void {
    if (this.isPaid) return;
    this.isPaid = true;
    this.hooks.paid();
  }

  dispose(): void {
    this.done = true;
    for (const t of this.timers) clearTimeout(t);
    this.timers.length = 0;
    for (const a of this.anims) a.cancel();
    this.anims.length = 0;
  }
}
