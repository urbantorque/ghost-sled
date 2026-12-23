import { deckOf, type Deck } from './index';

// The words the game layer says about a run: what decided a race and the ladder's lines (game/ladder.ts), what each part of
// a run paid (game/rank.ts), what a settle gave. (The results' Details, which said them all in thirty rows, went in
// December 2026: DECISIONS 513.)

export const DETAILS = {
  'details.race.won': 'You were {gap} faster than {name} in Stage {stage}.',
  // (Round 12, r1: "alone", so the stage lost by most reads as one stage's figure beside the race's whole gap, which can
  // be smaller: a reader read "You lost 9.9 s" beside "6.5 s behind" as a contradiction.)
  'details.race.lost': 'You lost {gap} to {name} in Stage {stage} alone.',
  // (Round 11, first2: the stage by the name its card said in the run, "Timberline Glades", not a number the run never
  // used: a reader asked where "Stage 3" was.)
  'details.race.wonIn': 'You were {gap} faster than {name} in {place}.',
  'details.race.lostIn': 'You lost {gap} to {name} in {place} alone.',
  // (Round 11, first2: the last stage's card is the finish's, so its name was never on screen: "Old Town Run, a stage I
  // never saw named".)
  'details.stage.last': 'the last stretch',
  'details.goals.all': 'You met all three of today’s goals.',
  // The game layer's lines, by what they count (game/rank.ts): what each part of a run paid, and what it gave.
  // ("Level" for a page: a page is the level after it, a fresh save being level 1.)
  'details.tick.finished': 'Finished',
  'details.tick.stages': { one: '1 stage line', other: '{n} stage lines' },
  'details.tick.behind': '{n} behind you',
  'details.tick.passed': '{n} passed',
  'details.tick.tricks': { one: '1 trick', other: '{n} tricks' },
  'details.tick.challenges': { one: '1 challenge', other: '{n} challenges' },
  'details.tick.races': { one: '1 race won', other: '{n} races won' },
  'details.tick.charm': 'A new power-up',
  'details.tick.missions': { one: '1 mission', other: '{n} missions' },
  'details.tick.rungs': { one: '1 place up the ladder', other: '{n} places up the ladder' },
  'details.tick.medals': 'Medals',
  'details.tick.stars': { one: '1 star', other: '{n} stars' },
  'details.tick.crown': 'The last race',
  'details.tick.duelWon': 'A race with The Twelve, won',
  'details.tick.duel': 'A race with The Twelve',
  'details.tick.best': 'A new best time',
  'details.tick.page': 'Level {n}',
  'details.tick.goals': 'Today’s goals',
  'details.tick.day': 'Day {n} of riding',
  'details.tick.league': 'League: {place}',
  'details.tick.firstOfDay': 'Your first run today',
  'details.grant.fitted': 'Your {name}: runners and deck fitted',
  'details.grant.back': 'You had the {name} already: {n} gifts back',
  'details.gain.streak': { one: 'Day 1 of riding', other: '{n} days in a row' },
  'details.gain.saved': '{n} days in a row: your spare day saved it',
  'details.gain.spare': 'You earned a spare day',
  'details.gain.league': 'League: {place} in division {div}',
  'details.gain.month': '{name}: reward {n}',
  // The ladder and the medals, as the results' hooks and Details say them (game/ladder.ts). The ladder is named from
  // run 11 (game/reached.ts): these lines show only where the ladder is reached.
  'details.ladder.rank': '{place} of {of}',
  'details.ladder.next': 'Next: {name}, {figure}',
  'details.ladder.nextUp': '{head}, {gap} up',
  'details.climb.medalStage': '{medal} in stage {n}',
  'details.climb.medalRun': '{medal} on the whole run',
  'details.climb.medals': { one: '1 new medal', other: '{n} new medals' },
  'details.climb.top': 'Top of the {mountain} ladder. You beat all {n} riders.',
  'details.climb.beat': 'You beat {name}.',
  'details.climb.beatMore': 'You beat {name} and {n} more.',
  'details.climb.both': '{who} {one}.',
  'details.climb.one': '{one}.',
  'details.climb.rung': '{gap} from {name} and {place} place.',
  'details.climb.gold': '{gap} from gold in stage {n}.',
} as const satisfies Deck;

export const td = deckOf(DETAILS);
