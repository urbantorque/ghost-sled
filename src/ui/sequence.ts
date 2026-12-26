import type { GhostKind, ResultsModel, ResultsRival, RewardCard, RiderFace, UnlockedMountain } from './contract';
import type { InputMode } from '../game/input';
import { type Standing, aheadOf, byStanding, clock, margin, timeGap, gapSeconds } from '../game/standing';
import { btn, h, kbd, padBtn, sr, type Ctx } from './dom';
import { metres, ordinal } from './fmt';
import { b9, ico9, medalDisc } from './kit9';
import { rewardGlyph } from './almanac';
import { poster } from './posters';
import { reduced } from './motion';
import { curly, keepLast, nb } from './words';
import type { TodayView } from '../game/today';
import { todayCard, todayGo, todayLeft } from './todayui';
import { gapCard, hasGap } from './gapchart';
import { sledPicture } from './sledpic';
import { sledById } from '../sim/sleds';
import { cap, tr } from './deck/results';
import { ty } from './deck/today';
import { calledName } from './deck/twelve';
import { medalWord, mountainName, mountainShort, sledDoes } from './deck/names';
import { tn } from './deck/night';
import { prizeWords } from './deck/books';
import { goalRider, runGoalWords, shortMountain } from '../game/goals';
import { NEAR_MEDAL_S } from '../game/ladder';
import { reachAt } from '../game/reached';

// The results (DECISIONS 513 and 518, after the two independent reviews: "one sentence, one gap, one button", and "make
// losing mean something"). The scene is the picture. Top left, how you did: "Pip won by 5.4" after a race with one of The
// Twelve, else your place, and one sentence that says where it was lost. Bottom right, the one button, over a card with
// your gap to them drawn from the top of the mountain to the bottom (gapchart.ts), and one row for what beating them
// opens. A run that won a sled or a mountain shows that instead. The card opens "your run" (results.ts), a short sheet
// with the stages and what to keep of the run. Top right, the way back to the mountains, and Share. Everything lands in
// a second; a tap or a key lands it whole; reduced motion shows the end.

/** When each beat lands (ms after the results open). */
export const STORY_TIMING = {
  FIGURE_MS: 0,
  LINE_MS: 160,
  CARD_MS: 320,
  BUTTON_MS: 520,
  ICONS_MS: 640,
  /** Everything has landed. */
  END_MS: 1100,
} as const;

/** The step each element waits for, by its data-beat (0 the figure ... 4 the round buttons). */
const BEAT_AT = [STORY_TIMING.FIGURE_MS, STORY_TIMING.LINE_MS, STORY_TIMING.CARD_MS, STORY_TIMING.BUTTON_MS, STORY_TIMING.ICONS_MS] as const;

// ---------------------------------------------------------------- how you did: the figure and one sentence

/** What kind of ending a run was: each gets its own colour. */
export type MomentKind = 'win' | 'podium' | 'finish' | 'wreck';

/** The sentence's second half, its name kept apart so it can wear its colour ("0.4 s behind " + name). */
export interface MomentFact {
  before: string;
  name: string | null;
  after: string;
  /** The name's colour: a rider of The Twelve (their accent), a ghost (mint), the grudge (rose), your best (gold-white). */
  who: 'rider' | 'ghost' | 'grudge' | 'you' | null;
  rider: RiderFace | null;
}

/** The results' moment: the place large, and one sentence. */
export interface Moment {
  kind: MomentKind;
  /** The place ("2nd"), how far a wreck got ("2,340 m"), a Trial's figure ("16 perfects") or a night's ("2 legs"). */
  figure: string;
  /** The place in full for a reader ("2nd of 7"). */
  figureSaid: string;
  /** The rider the headline names, whose colour the name wears ("Pip" won by 5.4). */
  who?: { name: string; accent: string | null };
  /** The medal this time is worth (0 none): its disc, and the sentence's first word. */
  medal: number;
  /** The finish time (null on a wreck, a Trial or a night). */
  time: string | null;
  fact: MomentFact | null;
}

/** A button's label this long or longer takes the smaller size. */
export const LONG_LABEL = 14;
/** The longest "Rematch Juno" the large line holds beside its key. */
export const NAME_ON_VERB = 12;

/** The fact as one line of words (the screen reader's, and the tests'). */
export const factText = (f: MomentFact): string => `${f.before}${f.name ?? ''}${f.after}`;

/** The whole sentence in words: "Silver in 2:51.4, 0.4 s behind Suki Ember". */
export function momentText(mo: Moment): string {
  const head = mo.time === null ? '' : mo.medal > 0 ? tr('results.line.medal', { medal: MEDAL[mo.medal], time: mo.time }) : mo.time;
  const fact = mo.fact ? factText(mo.fact) : '';
  return head && fact ? tr('results.line.join', { a: head, b: fact }) : head || fact;
}

const youAt = (m: ResultsModel): Standing => ({ time: m.finish?.seconds ?? null, distance: m.distance });
const ghostAt = (g: ResultsModel['ghosts'][number]): Standing => ({ time: g.time ?? null, distance: g.distance ?? 0 });
/** A rider's run as it rides next, its own (a rider reading you finished where this race took it: `time`). */
const realAt = (g: ResultsModel['ghosts'][number]): Standing => ({ time: g.real !== undefined ? g.real : (g.time ?? null), distance: g.distance ?? 0 });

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

const plain = (text: string): MomentFact => ({ before: text, name: null, after: '', who: null, rider: null });

/** The medal this run's time is worth: today's race's or the Cup's own, a short first run's first stage, or the mountain's. */
export function runMedal(m: ResultsModel): number {
  if (!m.finish) return 0;
  const em = eventMedal(m);
  const v = em ? em.medal : m.stageOnly ? (m.stages?.rows[0]?.medal ?? 0) : m.finish.medal;
  return Math.max(0, Math.min(3, Math.floor(v)));
}

/**
 * The moment a results screen leads with. A wreck says how far it got and what ended it. A finish leads with the place,
 * and its sentence says the medal the time is worth, the time, and the best thing the run did: a rider of The Twelve
 * beaten or ahead of you, a new best, else the nearest rider. A Trial leads with its own figure, a Long Night with its
 * legs.
 */
export function resultsMoment(m: ResultsModel): Moment {
  const fin = m.finish ?? null;
  if (!fin) {
    const short = typeof m.finishZ === 'number' ? Math.round(m.finishZ - m.distance) : 0;
    const text = [m.crashCause, short > 0 ? tr('results.moment.fromLine', { m: metres(short) }) : ''].filter(Boolean).join(', ');
    const figure = metres(m.distance);
    return { kind: 'wreck', figure, figureSaid: figure, medal: 0, time: null, fact: text ? plain(text) : null };
  }
  if (m.trial?.figure) {
    const md = Math.max(0, Math.min(3, Math.floor(m.trial.medal)));
    const figure = [m.trial.figure, m.trial.unit].filter(Boolean).join(' ');
    return { kind: md >= 3 ? 'win' : md > 0 ? 'podium' : 'finish', figure, figureSaid: figure, medal: md, time: null, fact: plain(m.trial.word ?? tr('results.moment.trial')) };
  }
  const duel = duelMoment(m);
  if (duel) return duel;
  const place = placeOf(m);
  // (A Long Night ridden through leads with its depth, not the last leg's race: "2 legs", "Your deepest night".)
  const night = nightDepth(m);
  if (night && night.legs > 0) {
    const figure = `${night.legs} ${tr('results.moment.legs', { n: night.legs })}`;
    const fact = night.best ? tr('results.moment.deepestNight') : night.deepest ? tr('results.moment.deepest', { deepest: night.deepest }) : tr('results.moment.night');
    return { kind: night.best ? 'win' : 'finish', figure, figureSaid: figure, medal: 0, time: null, fact: plain(fact) };
  }
  const medal = runMedal(m);
  const time = clock(fin.seconds);
  const fact = momentFact(m);
  if (!place) {
    // (Nobody to race: the time is the figure, so the sentence opens on the medal, or on the fact itself.)
    const f = fact ?? plain(tr('results.moment.across'));
    const before = medal > 0 ? tr('results.line.join', { a: MEDAL[medal], b: f.before }) : f.before.charAt(0).toUpperCase() + f.before.slice(1);
    return { kind: 'finish', figure: time, figureSaid: time, medal, time: null, fact: { ...f, before } };
  }
  const kind: MomentKind = place.rank === 1 ? 'win' : place.rank <= 3 && place.of >= 4 ? 'podium' : 'finish';
  return { kind, figure: ordinal(place.rank), figureSaid: tr('results.card.place', { place: ordinal(place.rank), of: place.of }), medal, time, fact };
}

/** A place as the middle of a sentence says it: "at the Ice Bridge". */
const midPlace = (name: string): string => name.replace(/^The /, 'the ');

/** A race with one of The Twelve, over the line: who won and by how much, and where you lost it. */
function duelMoment(m: ResultsModel): Moment | null {
  const r = m.rival ?? null;
  if (!r?.duel || !m.finish) return null;
  const who = { name: r.name, accent: r.accent };
  const time = clock(m.finish.seconds);
  const gap = r.gap === null ? null : Math.max(0.1, Math.abs(r.gap));
  if (r.won) {
    const figure = tr('results.duel.won', { name: r.name });
    return { kind: 'win', figure, figureSaid: figure, medal: 0, time: null, who, fact: plain(gap === null ? tr('results.duel.wonIn', { time }) : tr('results.duel.wonBy', { gap: nb(gapSeconds(Math.round(gap * 10))), time })) };
  }
  if (gap === null) return null;
  const figure = cap(tr('results.duel.lost', { name: r.name, gap: gap.toFixed(1) }));
  const b = r.bad;
  const line = b ? tr(b.cause === 'fall' ? 'results.lost.fall' : b.cause === 'wall' ? 'results.lost.wall' : b.cause === 'tracks' ? 'results.lost.tracks' : 'results.lost', { place: midPlace(b.name) }) : tr('results.duel.wonIn', { time });
  return { kind: 'finish', figure, figureSaid: tr('results.duel.lostSaid', { figure }), medal: 0, time: null, who, fact: plain(line) };
}

/** A Long Night's depth, from the race line app.ts writes for one ("The Long Night: 2 legs: your deepest night", "The
 *  Long Night: 1 leg. Your deepest: 2 legs and 340 m"). */
export function nightDepth(m: ResultsModel): { legs: number; best: boolean; deepest: string | null } | null {
  const got = /^The Long Night: (.+?)(?:: (your deepest night)|\. Your deepest: (.+))$/.exec(m.raceLine?.text ?? '');
  if (!got) return null;
  const legs = /^(\d+)\s+legs?\b/.exec(got[1]);
  return { legs: legs ? Number(legs[1]) : 0, best: !!got[2], deepest: got[3] ?? null };
}

/** The best thing a finish did, by rank: The Twelve, a new best, the rider this run was for, the nearest rider. */
function momentFact(m: ResultsModel): MomentFact | null {
  const fin = m.finish ?? null;
  const tw = m.twelve ?? null;
  if (tw?.tone === 'crowned') return plain(tr('results.fact.crowned'));
  if (tw?.rider && tw.tone === 'fell') return { before: '', name: tw.rider.name, after: tr('results.fact.beaten'), who: 'rider', rider: tw.rider };
  if (fin?.newBest && !(tw?.rider && tw.tone === 'held')) {
    if (fin.bestTime === null) return plain(tr((m.runs ?? Infinity) <= 1 ? 'results.fact.firstEver' : 'results.fact.first'));
    const gap = timeGap(fin.seconds, fin.bestTime);
    return plain(gap >= 1 ? tr('results.fact.newBest', { gap: nb(gapSeconds(gap)) }) : tr('results.fact.newBestBare'));
  }
  const against = (g: ResultsModel['ghosts'][number], who: MomentFact['who'], rider: RiderFace | null): MomentFact | null => {
    const ahead = aheadOf(ghostAt(g), youAt(m));
    const gap = ahead ? margin(ghostAt(g), youAt(m)) : margin(youAt(m), ghostAt(g));
    if (gap === null) return null;
    return { before: tr(ahead ? 'results.fact.behind' : 'results.fact.ahead', { gap: nb(gap) }), name: g.kind === 'you' ? tr('results.yourBest') : g.name, after: '', who, rider };
  };
  // The rider this run was for (a duel, or the one the title's Ride named), before the nearest.
  const named = tw?.rider?.name ?? goalRider(m.goal ?? null);
  const g = named ? m.ghosts.find((x) => x.name === named && x.kind !== 'you') : undefined;
  if (g) {
    const f = against(g, tw?.rider ? 'rider' : g.kind === 'grudge' ? 'grudge' : 'ghost', tw?.rider ?? null);
    if (f) return f;
  }
  const near = nearLine(m);
  const n = near?.name ? m.ghosts.find((x) => x.name === near.name && x.kind === near.kind) : undefined;
  if (n) return against(n, n.kind === 'grudge' ? 'grudge' : n.kind === 'you' ? 'you' : 'ghost', null);
  return near?.side === 'clear' ? plain(near.gap) : null;
}

// ---------------------------------------------------------------- the one card

/** What opened leads by what changes play most: a mountain, a sled, a mirror ... */
const RANK_ORDER: readonly RewardCard['kind'][] = ['open', 'mirror', 'hour', 'flourish', 'title', 'gifts'];

/** The one card, or null for a run with nothing to show. */
export type StoryReward =
  /** Today's Race after the third try: the picture a friend gets (todaycard.ts). */
  | { kind: 'picture'; view: TodayView; url: string | null }
  /** The sled a rider of The Twelve handed over. */
  | { kind: 'sled'; id: number; name: string; does: string; line: string | null }
  | { kind: 'mountain'; mountain: UnlockedMountain; line: string | null }
  /** Your gap to the rider you raced. */
  | { kind: 'gap'; rival: ResultsRival }
  /** Something the medals opened. */
  | { kind: 'prize'; reward: RewardCard; name: string; line: string | null }
  /** Medals won, and what the next ones open. */
  | { kind: 'medal'; medal: number; name: string; line: string | null };

/** What a run's opened rewards are called, best first. */
function prizesOf(m: ResultsModel): Array<{ reward: RewardCard; name: string }> {
  const reach = reachAt(m.runs ?? Infinity);
  return [...(m.spine?.opened ?? [])]
    .sort((a, b) => RANK_ORDER.indexOf(a.kind) - RANK_ORDER.indexOf(b.kind))
    .flatMap((r) => {
      const name = prizeWords(r, reach);
      return name === null ? [] : [{ reward: r, name }];
    });
}

/** "2 more medals open Pinecrest at night": what the next medals here are for; null with nothing left to open. */
export function nextLine(m: ResultsModel): string | null {
  const bar = m.spine?.after ?? null;
  const left = bar?.toGo ?? 0;
  const next = bar?.next?.[0] ?? null;
  const name = next ? prizeWords(next, reachAt(m.runs ?? Infinity), true) : null;
  if (!name || left <= 0) return null;
  return tr(next?.kind === 'gifts' ? 'results.card.medalsPay' : 'results.card.medalsOpen', { n: left, prize: name });
}

/** The medals this run won here, as the card names them: "Gold in stage 2", "Silver on Pinecrest", "3 new medals". */
function medalsWon(m: ResultsModel): { medal: number; name: string } | null {
  const lad = m.ladder ?? null;
  const fresh = lad?.fresh ?? [];
  if (lad && fresh.length > 1) return { medal: Math.max(...fresh.map((i) => (i >= 3 ? lad.medals.run : (lad.medals.stages[i] ?? 0)))), name: tr('results.card.newMedals', { n: fresh.length }) };
  if (lad && fresh.length === 1) {
    const i = fresh[0];
    const medal = i >= 3 ? lad.medals.run : (lad.medals.stages[i] ?? 0);
    if (medal > 0) return { medal, name: i >= 3 ? tr('results.card.runMedal', { medal: MEDAL[medal], mountain: shortMountain(m.mountain) }) : tr('results.card.stageMedal', { medal: MEDAL[medal], n: i + 1 }) };
  }
  const rose = (m.spine?.after.xp ?? 0) > (m.spine?.before.xp ?? 0);
  const em = eventMedal(m);
  if (rose && em && em.medal > 0) return { medal: em.medal, name: tr('results.card.dayMedal', { medal: MEDAL[em.medal] }) };
  if (rose && m.twelve?.rider && m.twelve.tone === 'fell') return { medal: 3, name: tr('results.card.duelMedal') };
  return null;
}

/** The best prize the medals opened, as a card or a row names it: a power-up, a sky, a mirror, a mountain. (A
 *  flourish comes without a word: the review's cut list.) */
const BIG_PRIZES: ReadonlySet<RewardCard['kind']> = new Set(['charm', 'gate', 'mirror', 'hour', 'open']);

function bigPrize(m: ResultsModel): { reward: RewardCard; name: string } | null {
  return prizesOf(m).find((p) => BIG_PRIZES.has(p.reward.kind)) ?? null;
}

export function storyReward(m: ResultsModel): StoryReward | null {
  if (m.today && m.today.left === 0 && m.today.best !== null) return { kind: 'picture', view: m.today, url: m.todayPic ?? null };
  const mts = m.unlockedMountains ?? [];
  const sled = m.rival?.sled ?? null;
  if (sled) return { kind: 'sled', id: sled.id, name: sled.name, does: sledDoes(sledById(sled.id).key), line: mts.length > 0 ? tr('results.card.sledOpen', { mountain: shortMountain(mts[0].name) }) : null };
  if (mts.length > 0) return { kind: 'mountain', mountain: mts[0], line: null };
  if (hasGap(m.rival)) return { kind: 'gap', rival: m.rival };
  const big = bigPrize(m);
  if (big) return { kind: 'prize', reward: big.reward, name: big.name, line: nextLine(m) };
  const won = medalsWon(m);
  return won ? { kind: 'medal', ...won, line: nextLine(m) } : null;
}

/** The row under the gap: your best today and the tries left, on Today's Race; what beating the rider opens or wins, else
 *  the medal or the sky this run won. */
export type StoryRow = { kind: 'lock'; text: string } | { kind: 'today'; text: string } | { kind: 'medal'; medal: number; text: string } | { kind: 'prize'; reward: RewardCard; text: string };

export function storyRow(m: ResultsModel): StoryRow | null {
  if (m.today) return m.today.left > 0 && m.today.tries.length > 0 ? { kind: 'today', text: todayLeft(m.today) } : null;
  if (storyReward(m)?.kind !== 'gap') return null;
  const g = m.nextGoal ?? null;
  if (g?.kind === 'duel' && g.name && (g.id || g.sled)) {
    const name = calledName(g.name);
    // (A save's short first run may have beaten them already, on its own short course: what opens the next is the whole one.)
    if (g.id && m.stageOnly) return { kind: 'lock', text: cap(tr('results.row.openAll', { name, mountain: midPlace(shortMountain(mountainName(g.id))) })) };
    return { kind: 'lock', text: cap(g.id ? tr('results.row.open', { name, mountain: midPlace(mountainName(g.id)) }) : tr('results.row.win', { name, sled: g.sled ?? '' })) };
  }
  const big = bigPrize(m);
  if (big) return { kind: 'prize', reward: big.reward, text: prizeTitle(big.reward, big.name)[0] };
  const won = medalsWon(m);
  return won ? { kind: 'medal', medal: won.medal, text: won.name } : null;
}

// ---------------------------------------------------------------- the one button

/** The one button's words: what it rides, and why. */
export interface StoryButton {
  label: string;
  why: string | null;
  aria: string;
}

export function storyButton(m: ResultsModel): StoryButton {
  const b = buttonWords(m);
  // Said once: the rider the sentence names is not named again on the button. A reader hears the whole name in the
  // button's own.
  const fact = resultsMoment(m).fact;
  const named = /^(Rematch|Race) (.+)$/.exec(b.label);
  if (named && fact?.name && named[2] === fact.name) return { ...b, label: named[1] === 'Rematch' ? tr('results.button.rematchShort') : tr('results.button.raceAgain') };
  // A name too long for the large line goes under it whole, before the reason: "Rematch", "Anselm Reed, 1.2 s behind".
  if (named && [...b.label].length > NAME_ON_VERB) {
    const why = b.why ? tr('results.button.nameWhy', { name: named[2], why: b.why.charAt(0).toLowerCase() + b.why.slice(1) }) : named[2];
    return { ...b, label: named[1] === 'Rematch' ? tr('results.button.rematchShort') : tr('results.button.raceShort'), why };
  }
  return { ...b, label: curly(b.label) };
}

function buttonWords(m: ResultsModel): StoryButton {
  if (m.today) {
    const go = todayGo(m.today, true);
    return { label: go.verb, why: go.why, aria: go.aria };
  }
  const p = m.spine?.primary ?? null;
  const label = m.runAgainLabel?.text ?? p?.text ?? tr('results.button.again');
  const r = m.rival ?? null;
  // The sled just won is what a player wants next: it rides the mountain just opened, or this one again (app.ts).
  if (r?.sled) {
    const to = m.unlockedMountains?.[0];
    const why = to ? tr('results.reason.rideIt', { sled: r.sled.name, mountain: shortMountain(to.name) }) : tr('results.reason.rideItHere', { sled: r.sled.name });
    return { label: tr('results.button.rideIt'), why, aria: tr('results.button.rideItAria', { why }) };
  }
  // A race with one of The Twelve lost: they are at the gate already.
  const g0 = m.nextGoal ?? null;
  // (Or they guard this mountain, and this run was against somebody else.)
  const here = g0?.kind === 'duel' && !!g0.name && (m.stageOnly || shortMountain(mountainName(g0.key)) === shortMountain(m.mountain));
  const waits = r?.duel && !r.won ? r.name : here ? calledName(g0!.name!) : null;
  if (waits) {
    const why = cap(tr('results.reason.waiting', { name: waits }));
    return { label: m.stageOnly ? label : tr('results.button.again'), why, aria: tr('results.aria.againWhy', { why }) };
  }
  // A save's short first run leads to the whole mountain, and says so.
  if (m.stageOnly) return { label, why: tr('results.reason.full'), aria: m.runAgainLabel?.aria ?? label };
  // The spine's line, when the label is the spine's (a friend's challenge names its own label and has no line).
  const own = !!p && p.text === label;
  // A mountain this run opened becomes the button (app.ts sends the press there, by the button or Space), whatever else
  // the spine would ride, as long as the label is its own and not a friend's or the night's.
  const mt = m.unlockedMountains?.[0];
  if (mt && (p ? own : label === tr('results.button.again')) && !m.trial && !nightDepth(m)) return { label: tr('results.button.ride', { mountain: shortMountain(mt.name) }), why: curly(mt.tagline), aria: tr('results.aria.ride', { mountain: mt.name }) };
  // A rematch's reason is the rival's time as it rides next, its own run. A time your best has beaten is no goal, and is
  // not said (goals.ts runGoal's unbeaten).
  if (p?.kind === 'rematch' && own) {
    const name = label.replace(/^Rematch /, '');
    const rival = m.ghosts.find((g) => g.name === name);
    const time = rival ? realAt(rival).time : null;
    const held = m.finish ? Math.min(m.finish.bestTime ?? Infinity, m.finish.seconds) : Infinity;
    const why = tr('results.reason.beat', { time: clock(time ?? 0) });
    if (time !== null && time < held) return { label, why, aria: tr('results.aria.rematch', { text: p.text, short: why }) };
  }
  // A Long Night ridden through says its depth in the sentence: the button says what it does.
  if (m.finish && label === tn('night.again') && (nightDepth(m)?.legs ?? 0) > 0) return { label, why: tn('night.again.why'), aria: m.runAgainLabel?.aria ?? label };
  // Today's race's next medal is what another run there is for, and how far off it was.
  const em = eventMedal(m);
  if (em?.next && (!p || p.kind === 'again') && m.finish) {
    const mark = /^(Bronze|Silver|Gold) at (\d+):(\d+\.\d)$/.exec(em.next);
    if (mark) {
      const gap = m.finish.seconds - (Number(mark[2]) * 60 + Number(mark[3]));
      const why = nb(gap >= 0.05 && gap <= NEAR_MEDAL_S ? tr('results.goal.medalGap', { what: mark[1], gap: tr('results.goal.secs', { s: gap.toFixed(1) }) }) : tr('results.goal.medalTime', { what: mark[1], time: `${mark[2]}:${mark[3]}` }));
      return { label, why, aria: tr('results.aria.againWhy', { why }) };
    }
  }
  // A plain Ride Again's reason is the next run's goal, the one the press will carry (goals.ts runGoal): a medal by how
  // far off it was, your best by the stage with the most to find.
  const g = m.nextGoal ?? null;
  if (g && p?.kind === 'again' && own && !m.trial && !nightDepth(m)) {
    const why = g.kind === 'medal' && p.sub ? p.sub : g.kind === 'best' && m.verdict?.find ? m.verdict.find : runGoalWords(g);
    if (why) return { label, why: nb(why), aria: tr('results.aria.againWhy', { why }) };
  }
  return { label, why: own && p.sub ? nb(curly(p.sub)) : null, aria: m.runAgainLabel?.aria ?? p?.aria ?? label };
}

// ---------------------------------------------------------------- the story

/** A beat of the story, for its sound and its signal. */
export type StoryBeat = 'card' | 'button';

/**
 * The results' settle signal (round 12): the "button" beat says the results have settled. It reaches the app exactly once
 * a results, however the story lands: played to the button, landed early by a tap, a key or the run's sheet, or whole
 * under reduced motion. The same results drawn again in place (the ad's double) or come back to from the reel do not send
 * it again.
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
  /** "Your run": the stages, and what to keep of the run (absent: no button). */
  run?: () => void;
  /** Sends the run as a link a friend can race (absent: nothing to send). */
  share?: () => void;
  /** A beat landed, for its sound: the card turned, the button (sent once the story has landed, however it lands: the
   *  results' settle signal). */
  beat(kind: StoryBeat, i: number): void;
  /** You beat a friend's challenge: send yours back (absent: no button). */
  sendBack?: () => void;
  /** Keeps Today's Race's picture as a file (absent: no button). */
  save?: () => void;
}

/** The one button, as the results draw it: its verb large, its reason under it, its key beside it on a desk or a pad. */
function goButton(m: ResultsModel, ctx: Ctx, mode: InputMode, press: () => void): HTMLButtonElement {
  const bw = storyButton(m);
  const key = mode === 'touch' ? null : mode === 'gamepad' ? padBtn(tr('results.pad.go')) : kbd(tr('results.key.go'));
  key?.setAttribute('aria-hidden', 'true');
  const verb = h('span', 'gs9-go-v', bw.label);
  verb.setAttribute('translate', 'no');
  const t = h('span', 'gs9-go-t', verb, bw.why ? h('span', 'gs9-go-why', keepLast(bw.why)) : null);
  const b = b9(ctx, 'primary', [t, key], { icon: m.today && m.today.left === 0 ? (m.today.best !== null ? 'link' : 'back') : 'play', fk: 'again', sound: 'confirm', gameKey: true, aria: bw.aria, cls: `gs9-go${[...bw.label].length >= LONG_LABEL ? ' is-long' : ''}`, onClick: press });
  if (key) b.setAttribute('aria-keyshortcuts', 'Space');
  return b;
}

/** The sentence, its time and its name in their own weight and colour. */
function sentence(mo: Moment): HTMLElement {
  const p = h('p', 'gs9-mo-line');
  if (mo.medal > 0) p.append(medalDisc(mo.medal), ' ');
  if (mo.time !== null) {
    const num = h('span', 'gs9-num', mo.time);
    if (mo.medal > 0) {
      const [a, b] = tr('results.line.medal', { medal: MEDAL[mo.medal], time: '\u0000' }).split('\u0000');
      p.append(a, num, b ?? '');
    } else p.append(num);
  }
  const f = mo.fact;
  if (!f) return p;
  if (mo.time !== null) p.append(', ');
  p.append(f.before);
  if (f.name) {
    const who = h('span', `gs9-who is-${f.who ?? 'ghost'}`, f.name);
    who.setAttribute('translate', 'no');
    if (f.rider) who.style.setProperty('--rider', f.rider.accent);
    p.append(who);
  }
  p.append(f.after);
  return p;
}

/** The headline, its rider's name in their own colour. */
function headline(mo: Moment): HTMLElement {
  const p = h('p', `gs9-mo-fig gs9-num${mo.who ? ' is-duel' : ''}`);
  const at = mo.who ? mo.figure.toLowerCase().indexOf(mo.who.name.toLowerCase()) : -1;
  if (!mo.who || at < 0) {
    p.textContent = mo.figure;
    return p;
  }
  const end = at + mo.who.name.length;
  const who = h('span', 'gs9-mo-who', mo.figure.slice(at, end));
  who.setAttribute('translate', 'no');
  if (mo.who.accent) who.style.setProperty('--rider', mo.who.accent);
  p.append(mo.figure.slice(0, at), who, mo.figure.slice(end));
  return p;
}

/** A prize's title, and whether it is a name to leave untranslated: a sky or a mirror says that it has come. */
export function prizeTitle(r: Extract<StoryReward, { kind: 'prize' }>['reward'], name: string): [string, boolean] {
  if (r.kind === 'hour' && r.mountain) return [tr('results.card.hour', { mountain: mountainShort(r.mountain) }), false];
  if (r.kind === 'mirror') return [tr('results.card.open', { name }), false];
  return [name, true];
}

/** The row under the gap: a lock, a medal or a flag, and its words. */
function rowCard(r: StoryRow): HTMLElement {
  const art = r.kind === 'medal' ? medalDisc(r.medal) : r.kind === 'lock' ? ico9('lock') : r.kind === 'today' ? ico9('timer') : ico9(rewardGlyph(r.reward.kind));
  return h('div', `gs9-card gs9-row is-${r.kind}`, art, h('p', 'gs9-row-t', r.text));
}

/** The one card: a picture or a glyph, what it is, and one line. */
function rewardCard(r: StoryReward, ctx: Ctx, run: () => void, keep?: () => void): HTMLElement {
  const name = (text: string, own = false): HTMLElement => {
    const n = h('p', 'gs9-got-n', text);
    if (own) n.setAttribute('translate', 'no');
    return n;
  };
  const line = (text: string | null): HTMLElement | null => (text ? h('p', 'gs9-got-l', text) : null);
  const card = (art: HTMLElement, ...rest: Array<HTMLElement | null>): HTMLElement => h('div', 'gs9-card gs9-got', art, h('div', 'gs9-got-t', ...rest));
  switch (r.kind) {
    case 'gap':
      return gapCard(ctx, r.rival, run);
    case 'picture':
      return todayCard(r.view, r.url, keep ? b9(ctx, 'secondary', ty('today.save'), { icon: 'camera', fk: 'save-picture', aria: ty('today.save.aria'), onClick: keep }) : null);
    case 'sled':
      return card(h('span', 'gs9-got-art is-sled', sledPicture(r.id)), name(tr('results.card.sled', { sled: r.name })), line(r.does), r.line ? line(r.line) : null);
    case 'mountain': {
      // (The biggest thing a run can do: the mountain's own picture, as wide as the button that rides it.)
      return poster({ look: r.mountain.biome, head: tr('results.card.open', { name: shortMountain(r.mountain.name) }), line: r.line, act: null, cls: 'gs9-got-mtn' });
    }
    case 'prize':
      return card(h('span', 'gs9-got-art is-gift', ico9(rewardGlyph(r.reward.kind))), name(...prizeTitle(r.reward, r.name)), line(r.line));
    case 'medal':
      return card(h('span', 'gs9-got-art', medalDisc(r.medal)), name(r.name), line(r.line));
  }
}

/**
 * The story, built once per results and played or landed whole. Its element is the results' first view; "your run"
 * opens over it (results.ts).
 */
export class Story {
  readonly el: HTMLElement;
  readonly again: HTMLButtonElement;
  /** Round 12 (q5): the moment's block (the place and its sentence), measured by the results for the finish shot
   *  (results.ts wordsBox). */
  readonly mo: HTMLElement;
  private timers: number[] = [];
  private done = false;
  private buttonSent = false;
  private readonly hasCard: boolean;

  constructor(
    m: ResultsModel,
    ctx: Ctx,
    private readonly mode: InputMode,
    private readonly hooks: StoryHooks,
    offers: HTMLElement[],
  ) {
    const mo = resultsMoment(m);
    this.el = h('section', `gs9-story ${reduced() ? 'is-done' : 'is-playing'}`);
    const beat = <T extends HTMLElement>(el: T, i: number): T => {
      el.dataset.beat = String(i);
      return el;
    };

    // How you did, at the top of the logo's side, over the scene. (Hidden from readers and read out whole, once.)
    const fig = beat(headline(mo), 0);
    const line = beat(sentence(mo), 1);
    this.mo = h('div', `gs9-mo is-${mo.kind}`, fig, line);
    this.mo.setAttribute('aria-hidden', 'true');
    const said = sr(tr('results.sr.moment', { a: mo.figureSaid, b: momentText(mo).replace(/[.\s]+$/, '') }));

    // The one card and the one button, bottom right.
    const { share, run } = hooks;
    const reward = storyReward(m);
    this.hasCard = reward !== null;
    const col = h('div', 'gs9-col');
    if (reward) col.append(beat(rewardCard(reward, ctx, () => run?.(), hooks.save), 2));
    const row = storyRow(m);
    if (row) col.append(beat(rowCard(row), 3));
    this.again = goButton(m, ctx, mode, () => this.hooks.again());
    col.append(beat(h('div', 'gs9-go-row', this.again), 3));
    const send = hooks.sendBack;
    const extra = [...offers, ...(send ? [b9(ctx, 'secondary', tr('results.foot.send'), { icon: 'link', fk: 'send', aria: tr('results.aria.send'), onClick: () => send() })] : [])];
    if (extra.length > 0) col.append(beat(h('div', 'gs9-foot', ...extra), 4));

    // The way back, by its name, and Share. ("Your run" has its own button only where no gap is drawn: the card is it.)
    const round = (icon: Parameters<typeof ico9>[0], fk: string, name: string, press: () => void, word = false): HTMLButtonElement => {
      const b = btn(ctx, { cls: `gs-tm-ico${word ? ' has-n' : ''}`, icon, iconCls: 'gs9-i', aria: name, onClick: press });
      if (word) b.append(h('span', 'gs9-res-word', name));
      else b.title = name;
      b.dataset.fk = fk;
      return b;
    };
    const icons = h('nav', 'gs9-res-icons');
    icons.setAttribute('aria-label', tr('results.icons.aria'));
    icons.append(round('back', 'home', tr('results.foot.home'), () => this.hooks.home(), true));
    if (run && reward?.kind !== 'gap') icons.append(round('flag', 'run', tr('results.run.title'), run));
    if (share) icons.append(round('link', 'share', tr('results.foot.share'), share));
    beat(icons, 4);

    this.el.append(this.mo, said, col, icons);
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
    if (this.hasCard) at(STORY_TIMING.CARD_MS, () => this.hooks.beat('card', 0));
    at(STORY_TIMING.BUTTON_MS, () => this.button());
    at(STORY_TIMING.END_MS, () => this.finish());
  }

  /** Lands everything at once: a tap or a key, the end of the timeline, or reduced motion. */
  finish(): void {
    if (this.done) return;
    this.dispose();
    for (const s of Array.from(this.el.querySelectorAll<HTMLElement>('[data-beat]'))) s.classList.add('is-on');
    this.el.classList.remove('is-playing');
    this.el.classList.add('is-done');
    // A keyboard player waiting on the story lands on the button as it arrives.
    if (this.mode === 'keyboard' && document.activeElement === this.el) this.again.focus({ preventScroll: true });
    this.button();
  }

  /** The button has come forward: sent at its beat, or as the story lands before it. */
  private button(): void {
    if (this.buttonSent) return;
    this.buttonSent = true;
    this.hooks.beat('button', 0);
  }

  dispose(): void {
    this.done = true;
    for (const t of this.timers) clearTimeout(t);
    this.timers.length = 0;
  }
}
