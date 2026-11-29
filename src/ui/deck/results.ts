import { deckOf, type Deck } from './index';

// Round 10 (D1, W2): the results' first view, and the one button's words (game/goals.ts, ui/sequence.ts). A first
// finish names only what the run showed: the place, the time, the ghosts passed toward the next mountain, the gifts.
// The level joins from the second run, and the other systems as the player reaches them (notes/r10-words.md 1).
// The level is shown from 1 (a fresh save is level 1, so a first finish says level 2); the save's rank is unchanged.

export const RESULTS = {
  // The one button and its reason.
  'results.button.again': 'Run Again',
  'results.button.ride': 'Ride {mountain}',
  'results.button.race': 'Race {rider}',
  'results.button.raceAgain': 'Race Again',
  'results.button.rematch': 'Rematch {rider}',
  'results.button.rematchShort': 'Rematch',
  'results.button.daily': 'Today’s Daily',
  // ("Overtake", not "pass": a winner read "passed" as "beaten" and asked which ghost it had not passed. A ghost
  // overtaken is one that started ahead of you.)
  'results.reason.ghosts': { one: 'Overtake 1 more ghost to open {mountain}', other: 'Overtake {n} more ghosts to open {mountain}' },
  'results.reason.daily': 'A new mountain every day',
  'results.reason.duel': 'On {mountain}',
  'results.reason.level': '{xp} XP to level {level}',
  'results.reason.beat': '{time} to beat',
  'results.aria.again': 'Run again',
  'results.aria.againWhy': 'Run again. {why}',
  'results.aria.ride': 'Ride {mountain}, just opened',
  'results.aria.race': 'Race {rider} on {mountain}',
  'results.aria.daily': 'Ride today’s Daily',
  'results.aria.dailyWhy': 'Ride today’s Daily. {why}',
  // The card: what the run opened, or on a first finish the next mountain.
  'results.card.next': 'Next mountain',
  'results.card.new': 'New mountain',
  // (Counted over every race; a ghost that started behind you is not overtaken however far you beat it.)
  'results.card.passed': { one: '{have} of 1 ghost overtaken', other: '{have} of {n} ghosts overtaken' },
  'results.card.level': 'Level {n}',
  'results.card.levelWord': 'Level',
  'results.card.chapter': 'This month’s chapter',
  'results.card.ready': 'Ready in the garage',
  'results.card.gifts': '+{n} gifts',
  // The foot.
  'results.foot.home': 'Home',
  'results.foot.garage': 'Garage',
  'results.foot.photo': 'Photo',
  'results.foot.details': 'Details',
  'results.foot.send': 'Send It Back',
  'results.aria.details': 'Details of the race and what it paid',
  'results.aria.send': 'Send your run back to your friend',
  'results.aria.garage': 'Open the garage',
  // What a reader hears for the card.
  'results.sr.level': 'Level {n}, {xp} XP this run.',
  'results.sr.gifts': { one: '1 gift.', other: '{n} gifts.' },
  'results.sr.label': 'Run results',
  // Beat one's fact on a first finish here.
  'results.fact.first': 'Your first finish here',
  // (A save's very first finish: there is no other place it could be the first at.)
  'results.fact.firstEver': 'Your first finish',
  'results.fact.overtook': { one: 'You overtook 1 ghost', other: 'You overtook {n} ghosts' },
} as const satisfies Deck;

export const tr = deckOf(RESULTS);
