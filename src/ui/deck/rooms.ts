import { type Deck, deckOf } from './index';

// The rooms' words (round 10, W1 and W2): the Daily's room (your days in a row, today's Daily, today's goals, the
// Cup and its league, the Trial) and Progress (your level, The Twelve, the Long Night, the album, medals and stars,
// missions), and the views pushed in them. A block whose system is not named yet (game/reached.ts) is not drawn.

export const ROOMS = {
  'rooms.title.events': 'Daily and Cup',
  'rooms.title.daily': 'Daily',
  'rooms.title.progress': 'Progress',
  'rooms.close': 'Close',
  'rooms.back': 'Back',
  'rooms.done': 'Done',
  'rooms.picked': 'Picked',
  // (Round 10, wave B: the button says what it picks; "Choose" said nothing.)
  'rooms.pick.daily': 'Pick the Daily',
  'rooms.pick.cup': 'Pick the Cup',
  'rooms.pick.trial': 'Pick the Trial',
  'rooms.choose.daily': 'Pick the Daily for today',
  'rooms.choose.cup': 'Pick the Cup for this week',
  'rooms.choose.trial': 'Pick the Trial for this week',
  // (DECISIONS 504: Progress's one goal, and a long count's figure on its tile.)
  'rooms.goal.beat': 'Beat {name}',
  'rooms.goal.last': 'The Last Race',
  'rooms.goal.lastAria': 'Go to {mountain} for the last race',
  'rooms.goal.open': 'Open {mountain}',
  'rooms.goal.crown': 'All Twelve Beaten',
  'rooms.tileAria': '{head}: {figure}',
  'rooms.count': '{n} of {of}',
  'rooms.count.golds': '{n} of {of} golds',
  'rooms.medal.1': 'Bronze',
  'rooms.medal.2': 'Silver',
  'rooms.medal.3': 'Gold',

  // ---- your days in a row (the flame): days in a row in the first ten runs, your streak and its spare day from 11
  'rooms.days.head': { one: '1 day in a row', other: '{n} days in a row' },
  'rooms.days.ridden': 'Ride tomorrow for {n} days in a row.',
  'rooms.days.ride': 'Ride today to keep it.',
  'rooms.days.start': 'Ride today to start one.',
  'rooms.streak.head': { one: 'Your streak: 1 day', other: 'Your streak: {n} days' },
  'rooms.streak.none': 'Your streak',
  'rooms.streak.spare': 'Miss a day and your spare day saves it.',
  'rooms.streak.week': 'Your streak this week',
  'rooms.streak.day': 'Day {n}',
  'rooms.streak.dayAria': 'Day {n}: {xp} XP',
  'rooms.streak.dayAriaSeven': 'Day {n}: {xp} XP, {gifts} gifts and a spare day',
  'rooms.streak.dayDone': '{aria}, ridden',
  'rooms.streak.dayNext': '{aria}, next',

  // ---- today's Daily and today's goals
  'rooms.daily.head': 'Today’s Daily',
  'rooms.daily.line': 'The same mountain for everyone today.',
  // The day's board of real riders, where a build has one.
  'rooms.daily.board': 'Fastest riders today: {of} posted',
  'rooms.daily.boardOne': 'Fastest rider today: 1 posted',
  'rooms.daily.boardNone': 'Finish the Daily and be the first to post a time.',
  'rooms.daily.boardAria': 'Today’s fastest riders',
  'rooms.daily.medal': 'You won {medal} today.',
  'rooms.daily.medalBest': 'You won {medal} today, best {time}.',
  'rooms.goals.head': 'Goals',
  'rooms.goals.today': 'Today',
  'rooms.goals.extra': 'Extra goal: {text}',
  'rooms.goals.xp': '{xp} XP',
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
  'rooms.goal.on.daily': ' on the Daily',
  'rooms.goal.on.pinecrest': ' on Pinecrest',
  'rooms.goal.on.frostfang': ' on Frostfang',
  'rooms.goal.on.ember': ' on Ember Peak',
  'rooms.goal.on.sakura': ' on Sakura Ridge',
  'rooms.goal.on.lanternfall': ' on Lanternfall',
  'rooms.goal.on.oldrun': ' on the Old Run',
  'rooms.goal.on.gullhaven': ' on Gullhaven',
  'rooms.goal.on.gablefall': ' on Gablefall',

  // ---- this week's Cup, its league and the Trial (named from run 15)
  'rooms.cup.head': 'This Week’s Cup',
  'rooms.cup.mood': '{mood}.',
  'rooms.cup.moodEvent': '{mood}, with {event}.',
  'rooms.cup.medal': 'You won {medal} this week.',
  'rooms.cup.medalBest': 'You won {medal} this week, best {time}.',
  'rooms.league.button': 'League Table',
  'rooms.league.buttonAria': 'The league table: division {n}',
  'rooms.league.view.title': 'This Week’s League',
  'rooms.league.top': 'Top division',
  'rooms.league.bottom': 'Bottom division',
  'rooms.league.division': 'Division {n} of {of}',
  'rooms.league.place': '{division}. You are {place} of {of}.',
  'rooms.league.moves': 'The top {n} move up and the bottom {n} move down on Monday.',
  'rooms.league.up': 'The top {n} move up on Monday.',
  'rooms.league.down': 'The bottom {n} move down on Monday.',
  'rooms.league.others': 'The others are ghosts of this week’s Cup runs.',
  /** The league's line in the room and over its table. */
  'rooms.league.tableLine': '{division}. {moves} {others}',
  /** A medal's word beside its disc. */
  'rooms.medal.word': ' {word}',
  'rooms.league.tableAria': 'The league table',
  'rooms.league.you': 'You',
  'rooms.league.last': 'Last week: {place} in division {n}.',
  'rooms.league.lastUp': 'Last week: {place} in division {n}, and you moved up.',
  'rooms.league.lastDown': 'Last week: {place} in division {n}, and you moved down.',
  'rooms.league.lastNone': 'Last week: division {n}, not ridden.',
  'rooms.league.lastNoneDown': 'Last week: division {n}, not ridden, and you moved down.',
  'rooms.trial.head': 'This Week’s Trial',
  'rooms.trial.held': '{medal} held.',
  'rooms.trial.heldBest': '{medal} held, best {best}.',
  // (How long the Trial has, game/trial.ts. Its name and rule are deck/trial.ts's, said from the week's keys.)
  'rooms.trial.lastDay': 'Last day',
  'rooms.trial.daysLeft': '{n} days left',
  'rooms.travel.daily': 'Daily Mountain',
  'rooms.travel.cup': 'Weekly Cup',
  'rooms.travel.trial': 'Week {week} Trial',

  // ---- your level, and what the next one gives
  'rooms.level.head': 'Level {n}',
  'rooms.level.next': 'Next: {prizes}. {xp} XP to go.',
  'rooms.level.nextLevel': 'Level {n} is next. {xp} XP to go.',
  // Round 11 (teach1): before run 11, when XP is not named yet (game/reached.ts XP_RUN).
  'rooms.level.nextBare': 'Next: {prizes}.',
  'rooms.level.nextLevelBare': 'Level {n} is next.',
  'rooms.level.done': 'You have every level reward.',
  'rooms.level.rewards': 'Rewards',

  // ---- The Twelve (named from run 3)
  'rooms.twelve.crowned': 'You beat all twelve, then all of them at once.',
  'rooms.twelve.final': 'The last race: all twelve at once on {mountain}.',
  'rooms.twelve.view': 'The Twelve',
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

  // ---- the Long Night (named from run 18, or as it opens)
  'rooms.night.head': 'The Long Night',
  'rooms.night.legs': '{n} mountains back to back.',
  'rooms.night.legsMirrored': '{n} legs: every mountain back to back, then {more} mirrored.',
  'rooms.night.allMirrored': 'all of them',
  'rooms.night.firstMirrored': 'the first',
  'rooms.night.someMirrored': 'the first {n}',
  'rooms.night.ride': 'Ride It',
  'rooms.night.legsBest': { one: '1 leg', other: '{n} legs' },

  // ---- the album (named from run 12)
  'rooms.album.head': 'Album',

  // ---- medals, places and stars (the place named from run 11, stars from 13)
  'rooms.medals.head': 'Medals',
  'rooms.wall.line': 'Your medals on each mountain.',
  'rooms.wall.linePlace': 'Your medals and your place on each mountain.',
  'rooms.wall.lineStars': 'Your medals, place and stars on each mountain. Pick a row to see its stars.',
  'rooms.wall.stages': 'Stage medals',
  'rooms.wall.run': 'Run medal',
  'rooms.wall.locked': 'Locked',
  'rooms.wall.noRun': 'No run yet',
  'rooms.wall.stars': '{got} of {of} stars',
  'rooms.wall.placeStars': '{place}, {stars}',
  'rooms.wall.aria': '{name}. {place}. {medals}',
  'rooms.wall.ariaStars': '{name}. {place}. {medals}. Open its stars.',
  'rooms.wall.cup': 'This week’s Cup',
  'rooms.wall.trial': 'This week’s Trial',
  'rooms.wall.best': 'Best {best}',
  'rooms.wall.weekMedal': '{medal} this week',
  'rooms.board.title': '{name}: Stars',
  'rooms.board.line': '{got} of {of} stars. Each pays {gifts} gifts, once.',
  'rooms.board.all': 'You have all {n} stars.',
  'rooms.board.set': 'Three garage pieces open at {a}, {b} and {c} stars.',
  'rooms.board.head.medal': 'Medals',
  'rooms.board.head.gate': 'Rings',
  'rooms.board.head.moment': 'Challenges',
  'rooms.board.head.rider': 'Riders Here',
  'rooms.board.head.clean': 'A Clean Run',
  'rooms.board.held': ', held',
  'rooms.board.notYet': ', not yet',
  'rooms.board.mirrorOpen': 'You beat all {n}. Ride {name} mirrored from the title.',
  'rooms.board.mirrorHow': 'Beat all {n} to the line and {name} rides mirrored.',

  // ---- missions
  'rooms.missions.head': 'Missions',
  // (Round 10, wave B: a mission is done in one run, so "0 of 1.5" before a ride reads as the next ride's.)
  'rooms.missions.one': 'Each is done in one run.',
  'rooms.missions.done': 'All done. New ones come with your next run.',
  'rooms.missions.of': '{v} of {t}',
} as const satisfies Deck;

export const tr = deckOf(ROOMS);
