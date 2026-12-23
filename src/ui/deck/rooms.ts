import { type Deck, deckOf } from './index';

// The rooms' words: the Daily's (today's race, its board, your days in a row) and Progress's (the next rider or mountain,
// the next thing your medals open, The Twelve and every mountain's medals; DECISIONS 512).

export const ROOMS = {
  // (23 December 2026: one name for it everywhere, "Today’s Race", as the title's switcher says it. Its room said "Daily",
  // "Today’s Daily" and "Pick the Daily".)
  'rooms.title.daily': 'Today’s Race',
  'rooms.title.progress': 'Progress',
  'rooms.close': 'Close',
  'rooms.back': 'Back',
  'rooms.picked': 'Picked',
  // (Round 10, wave B: the button says what it picks; "Choose" said nothing.)
  'rooms.pick.daily': 'Pick This Race',
  'rooms.choose.daily': 'Pick today’s race',
  // (DECISIONS 504: Progress's one goal, and a long count's figure on its tile.)
  'rooms.goal.beat': 'Beat {name}',
  'rooms.goal.last': 'The Last Race',
  'rooms.goal.lastAria': 'Go to {mountain} for the last race',
  'rooms.goal.open': 'Open {mountain}',
  'rooms.goal.crown': 'All Twelve Beaten',
  'rooms.medal.1': 'Bronze',
  'rooms.medal.2': 'Silver',
  'rooms.medal.3': 'Gold',

  // ---- your days in a row
  'rooms.days.head': { one: '1 day in a row', other: '{n} days in a row' },
  'rooms.days.ridden': 'Ride tomorrow for {n} days in a row.',
  'rooms.days.ride': 'Ride today to keep it.',
  'rooms.days.start': 'Ride today to start one.',

  // ---- today's Daily and today's goals
  'rooms.daily.head': 'New Every Day',
  'rooms.daily.line': 'The same mountain for everyone today.',
  // The day's board of real riders, where a build has one.
  'rooms.daily.board': 'Fastest riders today: {of} posted',
  'rooms.daily.boardOne': 'Fastest rider today: 1 posted',
  'rooms.daily.boardNone': 'Finish today’s race and be the first to post a time.',
  'rooms.daily.boardAria': 'Today’s fastest riders',
  'rooms.daily.medal': 'You won {medal} today.',
  'rooms.daily.medalBest': 'You won {medal} today, best {time}.',
  // (Each goal, game/contracts.ts contractText: what to do, then where, as one sentence.)
  'rooms.goal.finish': 'Finish a run{on}.',
  'rooms.goal.passes': { one: 'Pass 1 ghost{on}.', other: 'Pass {n} ghosts{on}.' },
  'rooms.goal.perfects': { one: 'Land 1 jump perfectly{on}.', other: 'Land {n} jumps perfectly{on}.' },
  'rooms.goal.setPieces': { one: 'Win a challenge{on}.', other: 'Win {n} challenges{on}.' },
  'rooms.goal.tricks': { one: 'Land a trick{on}.', other: 'Land {n} different tricks{on}.' },
  'rooms.goal.lights': { one: 'Take 1 light{on}.', other: 'Take {n} lights{on}.' },
  'rooms.goal.nearMisses': { one: 'Get 1 near miss{on}.', other: 'Get {n} near misses{on}.' },
  'rooms.goal.dashes': { one: 'Boost once{on}.', other: 'Boost {n} times{on}.' },
  'rooms.goal.stageGold': 'Win gold on a stage{on}.',
  'rooms.goal.time': 'Finish in under {time}{on}.',
  'rooms.goal.on.daily': ' in today’s race',
  'rooms.goal.on.pinecrest': ' on Pinecrest',
  'rooms.goal.on.frostfang': ' on Frostfang',
  'rooms.goal.on.ember': ' on Ember Peak',
  'rooms.goal.on.sakura': ' on Sakura Ridge',
  'rooms.goal.on.lanternfall': ' on Lanternfall',
  'rooms.goal.on.oldrun': ' on the Old Run',
  'rooms.goal.on.gullhaven': ' on Gullhaven',
  'rooms.goal.on.gablefall': ' on Gablefall',

  /** A medal's word beside its disc. */
  'rooms.medal.word': ' {word}',
  'rooms.you': 'You',

  // (How long the Trial has, game/trial.ts. Its name and rule are deck/trial.ts's, said from the week's keys.)
  'rooms.trial.lastDay': 'Last day',
  'rooms.trial.daysLeft': '{n} days left',
  'rooms.travel.daily': 'Today’s Race',

  // ---- the next thing your medals open
  'rooms.next.medals': { one: '1 more medal opens it.', other: '{n} more medals open it.' },
  'rooms.next.all': 'Everything Is Open',
  'rooms.next.done': 'You have opened every reward.',

  // ---- The Twelve (named from run 3)
  'rooms.twelve.crowned': 'You beat all twelve, then all of them at once.',
  'rooms.twelve.final': 'The last race: all twelve at once on {mountain}.',
  'rooms.twelve.view': 'The Twelve',
  'rooms.twelve.count': '{n} of {of} beaten',
  'rooms.twelve.all': 'See All',
  'rooms.twelve.allAria': 'See all twelve riders',
  'rooms.twelve.howCrowned': 'You beat every one of them, then all of them at once.',
  // (Round 10, wave B, the fifth reader round: the order read wrong in four rounds running, a locked rider at the top and
  // the next one second. The list is gentlest first, and a rider waits while their mountain is locked.)
  // (The sixth reader round: "from the top" read as the top of the mountain, and a best faster than a rider's time read
  // as beating them. You race them, and finish ahead.)
  'rooms.twelve.how': 'Race each one on their own mountain and finish ahead. Go down the list in order. Riders on a locked mountain wait.',
  'rooms.twelve.howHook': 'Race each one on their own mountain and finish ahead. Go down the list in order. Riders on a locked mountain wait. {hook}.',
  'rooms.twelve.time': '{time} on {mountain}',
  'rooms.twelve.beaten': 'Beaten',
  // (The sixth reader round: "Kaito Mori ... Locked" read as the rider locked, beside a race with Kaito.)
  'rooms.twelve.locked': 'Mountain locked',
  'rooms.twelve.now': 'Next',
  'rooms.twelve.go': 'Go',
  'rooms.twelve.goAria': 'Go to {mountain} to race {name}',

  // ---- medals
  'rooms.medals.head': 'Medals',
  // (What a medal counts, said where they stand: game/medals.ts.)
  'rooms.medals.how': 'Bronze counts as 1, silver as 2 and gold as 3.',
  'rooms.wall.locked': 'Locked',
  'rooms.wall.noRun': 'No run yet',
  'rooms.wall.best': 'Best {best}',
} as const satisfies Deck;

export const tr = deckOf(ROOMS);
