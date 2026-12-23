import { type Deck, deckOf } from './index';

// The title's words (round 10, W1 and W2): the picker, Ride and its reasons, the quiet line, the doors, and the one
// line that introduces each system the moment it is reached (game/reached.ts). The voice is ART.md 10's: plain words,
// one idea a sentence, the player is "you", every figure with its word, and no system named before its time.

export const TITLE = {
  'title.name': 'Ghost Sled',
  /** The logo's two lines. */
  'title.logo.1': 'Ghost',
  'title.logo.2': 'Sled',
  // ---- a first visit: the one line under the logo is the ghosts' own (the word list's first term). It says only what
  // is true: the riders on the mountain are the game's own, and the ghost a player can send a friend is theirs. (Until
  // the greenlight review it said "Ghosts are other players’ runs", which nothing in the game made so.)
  'title.tagline': 'Race the mountain’s ghosts. Send yours to a friend.',
  'title.sound.on': 'Sound On',
  'title.sound.off': 'Sound Off',
  'title.sound.aria': 'Sound',

  // ---- where the title stands (DECISIONS 510): today's race, a mountain, and the one line under its name
  'title.today': 'Today’s Race',
  'title.today.line': 'One race, the same for everyone',
  'title.today.best': 'Your best today: {time}',
  'title.today.board': 'Today’s board',
  'title.cup': 'Weekly Cup',
  'title.trial': 'Trial',
  'title.race.line': 'Race {name} to the bottom',
  'title.medals.aria': 'Your medals. Best time here {time}. {medals}',

  // ---- the picker
  'title.picker.aria': 'Pick a mountain',
  'title.chip.best': 'Best',
  'title.chip.bestAria': '{name}. Your best is {time}',
  'title.chip.bestOldAria': '{name}. Your best is {time}, set before the update',
  'title.chip.lockedAria': '{name} is locked. {how}',
  // (A place on the mountain's riders: "the ladder" is named from run 11, reached.ts.)
  'title.chip.top': 'Fastest here',
  'title.chip.topLadder': 'Top of the ladder',
  'title.chip.place': '{place} of {of} here',
  'title.chip.placeLadder': '{place} of {of} on its ladder',
  // (What opens a locked mountain, game/twelve.ts lockText. The quiet line below reads these words back.)
  'title.lock.finish': 'Finish {from} to unlock',
  // (Round 10, wave B, DECISIONS 425: Lanternfall's two ways in are named together, the medals first.)
  'title.lock.twelve': { one: 'Win {v} more medals or beat 1 more of The Twelve to unlock', other: 'Win {v} more medals or beat {n} more of The Twelve to unlock' },
  'title.lock.twelveOne': { one: 'Win 1 more medal or beat 1 more of The Twelve to unlock', other: 'Win 1 more medal or beat {n} more of The Twelve to unlock' },
  'title.lock.later': 'Opens later in the game',

  // ---- how you ride the picked mountain: its hour and its mirror
  'title.how.best': 'Best',
  'title.how.hour': 'Time of day',
  'title.how.day': 'Day',
  'title.how.rideHour': 'Ride {name} {phrase}',
  'title.how.mirrored': 'Mirrored',
  'title.how.rideMirrored': 'Ride {name} mirrored',

  // ---- Ride: its verb, its reason (what this run is for), and what a reader hears
  'title.ride.ride': 'Ride',
  'title.ride.race': 'Race',
  'title.ride.accept': 'Accept',
  'title.ride.aria': 'Ride {where}',
  'title.ride.acceptAria': 'Accept the race on {mountain}',
  'title.ride.trialWhy': 'This week’s Trial',
  'title.ride.trialAria': 'Ride this week’s Trial: {name}. {rule}',
  'title.ride.dailyWhy': 'Today’s Race',
  'title.ride.dailyBest': 'Today’s Race, best {time}',
  'title.ride.dailyAria': 'Ride today’s race',
  'title.ride.cupWhy': 'This week’s Cup',
  'title.ride.cupBest': 'This week’s Cup, best {time}',
  'title.ride.cupAria': 'Ride this week’s Cup',
  'title.ride.duelAria': 'Race {name} on {mountain}',
  'title.ride.finalWhy': 'All twelve at once',
  'title.ride.finalAria': 'Race all of The Twelve at once on {mountain}',
  // (Round 11, the smooth1 lane: a link's Daily or Cup, its rivals still being made: Ride waits and says so.)
  'title.ride.making': 'Making your rivals…',
  'title.ride.makingAria': '{what}. Your rivals are being made.',
  // (Round 12, R1: what to do, not who waits: "Snowdrop is waiting" gave a reader no goal to name.)
  'title.ride.grudgeWhy': 'Beat {name}, who beat you here',
  'title.ride.grudgeAria': 'Ride {where}. Beat {name}, who beat you here',
  // (Round 10, wave B: "faster", not "ahead": the rider above you on the ladder, not one in the race.)
  // (Round 10, wave B: whose time it is, a best here; "Swift Kenji is 1.9 s faster" read as a rider in the race.)
  // (Round 10, wave B, the fifth reader round: "SnowdropYeti’s best: 2.1 s faster" read as a rider in the next race,
  // "who is that?". It is a time on this mountain to beat.)
  // (The seventh: "2.1 s faster" read either way, they faster or you to go faster. It says whose is faster.)
  // (Round 12, q2: r1's readers took "Beat Nessa Lumen’s time here" under Run Again for a rider in the race just ridden
  // who beat them. It is a best time here, a record, not a race's result. The critics' recheck s3: "this mountain's
  // board" named the ladder, which is named only from run 11 (reached.ts), under a second name; this needs none.)
  'title.ride.rungWhy': 'Beat {name}’s best time here: {gap} faster than yours',
  'title.ride.rungAria': 'Ride {where}. Beat {name}’s best time here, {gap} faster than yours',
  // Round 12 (R1, DECISIONS 454): the run's one goal, which Ride names on every run (game/goals.ts runGoal). Each is a
  // thing to beat: readers knew the goal 10 of 10 where Ride named one, and 0 of 10 where it named only the mountain.
  // A rider called or promised a rematch, with their time here when they have one (R0: "Her time 1:49.8" was read as
  // hers or not by half the readers; "Mila’s 2:11.4" says whose).
  'title.ride.goalRider': 'Beat {name}’s {time} here',
  'title.ride.goalRiderBare': 'Beat {name} here',
  'title.ride.goalMedal': '{medal} is {time}',
  // (The one rule that opens a mountain, game/unlock.ts.)
  'title.ride.goalFinish': 'Finish {from} to open {mountain}',
  'title.ride.goalBest': 'Beat your best: {time}',
  // (Round 12: a best kept from before the window's rules, marked until beaten; never "Old best", which is a best
  // archived and cleared.)
  'title.ride.goalBestOld': 'Beat your best from before the update: {time}',
  'title.ride.goalFirst': 'Finish for bronze',
  // (A save's very first run, one stage long: game/shortrun.ts. It says how long a thing is asked, and what for.)
  'title.ride.goalShort': 'A short first race to the line',
  // (Round 12, R1: the results' plain Run Again before a race with one of The Twelve, as the title's Race says it.)
  'title.ride.goalDuel': 'Race {name}',
  'title.ride.goalAria': 'Ride {where}. {why}',
  // (Round 12, r1, n22: a mirrored or other-hour run's goal, with how it rides.)
  'title.ride.howGoal': '{how} · {goal}',
  // (Where it rides, in one phrase: the hour and the mirror said after the name.)
  'title.where.plain': '{name}',
  'title.where.hour': '{name} {phrase}',
  'title.where.mirrored': '{name}, mirrored',
  'title.where.both': '{name} {phrase}, mirrored',
  'title.how.hourMirrored': '{phrase}, mirrored',
  // (Each mountain's few plain words are the names deck's, `mountain.<id>.line`: Ride's reason and the veil's line.)
  'title.veil.daily': 'Today’s Race',
  'title.veil.cup': 'Weekly Cup',
  'title.veil.trial': 'Week {week} Trial',

  // ---- the quiet line: the nearest thing you are working toward
  'title.aim.finish': 'Finish {from} to open {name}',
  'title.aim.twelve': { one: '{name}: {v} more medals, or 1 more of The Twelve', other: '{name}: {v} more medals, or {n} more of The Twelve' },
  'title.aim.twelveOne': { one: '{name}: 1 more medal, or 1 more of The Twelve', other: '{name}: 1 more medal, or {n} more of The Twelve' },
  'title.aim.later': '{name} opens later in the game',
  'title.aim.other': '{name}: {what} to open it',

  // ---- the doors
  'title.doors.aria': 'More',
  'title.door.events': 'Daily and Cup',
  'title.door.eventsShort': 'Daily & Cup',
  'title.door.daily': 'Today’s Race',
  'title.door.progress': 'Progress',
  'title.door.garage': 'Garage',
  'title.door.settings': 'Settings',
  // (The one figure each door wears, with its word: your days in a row on the Daily's, your gifts on the Garage's.)
  'title.door.days': '{n} days in a row',
  'title.door.streak': '{n}-day streak',
  'title.door.daysAria': { one: '{door}. 1 day in a row', other: '{door}. {n} days in a row' },
  'title.door.streakAria': '{door}. Your streak: {n} days',
  'title.door.ridden': '{aria}, ridden today',
  'title.door.ride': '{aria}. Ride today to keep it',
  'title.door.gifts': { one: '1 gift', other: '{n} gifts' },
  'title.door.giftsAria': { one: 'Garage. 1 gift to spend', other: 'Garage. {n} gifts to spend' },
  'title.door.new': 'New',
  'title.door.newAria': '{aria}, with something new',

  // ---- the Trial over Ride, and a friend's challenge
  'title.trial.goal': '{medal} {v}',
  'title.trial.goalUnit': '{medal} {v} {unit}',
  'title.trial.held': ', held',
  'title.trial.best': 'Your best this week is {best}. {left}.',
  'title.trial.left': '{left}.',
  'title.medal.1': 'Bronze',
  'title.medal.2': 'Silver',
  'title.medal.3': 'Gold',
  'title.medals.stage': 'Stage {n} {medal}',
  'title.medals.run': 'whole run {medal}',
  'title.medals.list': 'Medals: {list}',
  'title.medals.none': 'No medals yet',
  'title.challenge.racing': 'Racing {who} ghost',
  'title.challenge.closed': '{who} race has closed',
  'title.challenge.who': '{name}’s',
  'title.challenge.daily': 'today’s mountain',
  'title.challenge.on': '{what} on {where}',
  'title.challenge.beat': 'Beat them on {where}',
  'title.challenge.old': '{name} rode {distance} on the old {mountain}. Beat it.',
  'title.challenge.cup': 'the Weekly Cup',

  // ---- the news of the day, said once on its door (game/spineview.ts whatsNew)
  'title.news.spareDay': 'Ride today and your spare day keeps your streak.',
  'title.news.month': 'New this month: {name}. {line}.',
  'title.news.streak': 'Day {n} of your streak. Ride today to keep it.',
  'title.news.days': 'Ride today for {n} days in a row.',
  // (Round 10, wave B, the fifth reader round: today's goals are drawn on the day's first run, so the room said "Three
  // new goals today." over none.)
  'title.news.goals': 'Your first run today brings three new goals.',
  'title.news.up': 'Up to division {n} of the Cup.',
  'title.news.down': 'Down to division {n} of the Cup. Win it back.',
  'title.news.trial': 'This week’s Trial: {name}. Choose it in Daily and Cup.',

  // ---- what each system says once, as it is reached (game/reached.ts; the room shows it under its door's "New")
  // (The sixth reader round: the room's own line said the same, and "Pick the Daily" read as starting a ride or not.)
  // (The seventh: "press Ride" beside a big button reading Race. The eighth: "Pick it here" over a room whose Pick waits
  // for the Daily's rivals, made for seconds after a load. The block under it says what the Daily is.)
  'title.new.daily': 'New: today’s race.',
  // (Round 11, teach1: said on run 3, before XP is named, game/reached.ts XP_RUN.)
  'title.new.contracts': 'New: today’s goals. Three goals each day. Each one moves you toward your next level.',
  'title.new.twelve': 'New: The Twelve. Twelve named riders. Beat each one on their own mountain.',
  'title.new.ladder': 'New: the ladder. Every rider on a mountain, fastest first. See it in Medals.',
  'title.new.streak': 'New: your streak. Ride every day to make it grow.',
  'title.new.spareDay': 'New: a spare day. It keeps your streak if you miss a day.',
  'title.new.album': { zero: 'New: the album. A sticker for each thing you find.', one: 'New: the album. A sticker for each thing you find. You have 1 sticker.', other: 'New: the album. A sticker for each thing you find. You have {n} stickers.' },
  'title.new.stars': 'New: stars. Each mountain has goals, and each goal is a star. See them in Medals.',
  'title.new.almanac': 'New: level rewards. See what each level gives you.',
  'title.new.cup': 'New: the Cup. One mountain all week, the same for everyone.',
  'title.new.league': 'New: the league. Ride the Cup to join. The top 4 move up each week.',
  'title.new.trial': 'New: the Trial. A new rule each week, with its own medal.',
  'title.new.hours': 'New: {mountain} {phrase}. Pick it under Ride.',
  'title.new.hoursAny': 'New: a mountain at another hour. Pick it under Ride.',
  // (The title's greeting for a returning player, game/progress.ts titleGreeting: the ghost who beat you, waiting.)
  'title.greet.daily': 'today’s mountain',
  'title.greet.cup': 'the Weekly Cup',
  'title.greet.nemesis': '{name} beat you 3 times and waits on {where}',
  'title.greet.waiting': '{name} beat you and waits on {where}',
  'title.greet.opens': 'Finish {from} to open {mountain}',
  'title.new.mirror': 'New: mirrored. The same mountain, turned around. Switch it on under Ride.',
  'title.new.longNight': 'New: the Long Night. Mountains back to back, in one run.',
  'title.new.sled': 'New: a sled of your own, in the garage.',
  'title.new.piece': 'New: {name}, in the garage.',
} as const satisfies Deck;

export const tt = deckOf(TITLE);

/** A filled entry cut where one slot goes, for a slot that is an element of its own (a name that is not translated, a
 *  figure in its own type): `around(tt('title.challenge.racing', { who: SLOT }))` gives the words before and after. */
export const SLOT = '\u0000';
export function around(s: string): [string, string] {
  const i = s.indexOf(SLOT);
  return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)];
}
