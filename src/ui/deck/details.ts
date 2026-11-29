import { deckOf, type Deck } from './index';

// Round 10 (D1, W2): Details, one level down from the results (ui/results.ts), and the stage line that names what
// decided a race (game/ladder.ts decidedLine). "What it paid" is a sum and one line, not ten rows: the gifts and the
// XP, then what most of the XP was for. A first finish says the gifts and their one line only. Systems the player has
// not reached keep their rows out of sight until they are (the word list, notes/r10-words.md 1).

export const DETAILS = {
  'details.title': 'Details',
  'details.back': 'Back',
  // Sections.
  'details.sec.race': 'The Race',
  'details.sec.run': 'Your Run',
  'details.sec.paid': 'What It Paid',
  'details.sec.missions': 'Missions',
  'details.sec.keep': 'Keep This Run',
  // The race.
  'details.race.you': 'You',
  'details.race.best': 'Your best',
  'details.race.order': 'Finishing order',
  'details.race.won': 'You were {gap} faster than {name} in Stage {stage}.',
  'details.race.lost': 'You lost {gap} to {name} in Stage {stage}.',
  // Your run.
  'details.run.wreck': '{m} down',
  'details.run.wiped': 'Wiped out',
  'details.run.medal': 'Medal for your time',
  'details.run.points': 'Points',
  'details.run.chain': 'Best trick chain',
  'details.run.chainPoints': '{n} points',
  'details.run.perfects': 'Perfect landings',
  'details.run.inARow': 'Perfect landings in a row',
  'details.run.air': 'Longest air',
  'details.run.record': '{v}, a record',
  'details.run.ladder': 'The {mountain} ladder',
  'details.run.top': 'Top of the ladder',
  'details.run.place': '{place} of {of}',
  'details.run.placeUp': '{place} of {of}, up {up}',
  'details.run.notYet': 'Not on it yet',
  'details.run.medals': 'Medals held here',
  'details.run.none': 'None yet',
  'details.run.stars': 'Stars',
  'details.run.starsOf': '{got} of {of} stars',
  'details.run.starsNew': '{got} of {of} stars, {fresh} new',
  // What it paid: the sum, then one line.
  'details.paid.gifts': '+{n} gifts',
  'details.paid.doubled': '+{n} gifts, doubled',
  'details.paid.xp': '+{n} XP',
  'details.paid.first': 'Gifts buy sleds and hats in the garage.',
  'details.paid.most': 'Most of it for {what}.',
  // ...what most of the XP was for, by its source (game/rank.ts xpTicks and settleSpine).
  'details.for.finish': 'finishing the run',
  'details.for.stages': 'the stages you rode',
  'details.for.place': 'the riders you beat',
  'details.for.pass': 'the ghosts you overtook',
  'details.for.tricks': 'your tricks',
  'details.for.setPiece': 'the challenges on the course',
  'details.for.showdown': 'your races',
  'details.for.charm': 'a new charm',
  'details.for.mission': 'your missions',
  'details.for.rung': 'climbing the ladder',
  'details.for.medal': 'your medals',
  'details.for.star': 'your stars',
  'details.for.duel': 'your race with one of The Twelve',
  'details.for.crown': 'the last race',
  'details.for.best': 'your new best',
  'details.for.contract': 'today’s goals',
  'details.for.calendar': 'riding today',
  'details.for.league': 'your league place',
  'details.for.firstOfDay': 'your first run today',
  // What opened, and what is next.
  'details.opened': 'Opened: {list}.',
  'details.stickers': { one: '1 sticker for the album.', other: '{n} stickers for the album.' },
  'details.goals': { one: 'You met 1 of today’s goals.', other: 'You met {n} of today’s goals.' },
  'details.goals.all': 'You met all three of today’s goals.',
  'details.league': 'Your league place: {place}.',
  'details.streak': '{n} days in a row.',
  'details.spare': 'You earned a spare day. It saves your streak if you miss one.',
  'details.next.mountain': { one: 'Overtake 1 more ghost to open {mountain}.', other: 'Overtake {n} more ghosts to open {mountain}.' },
  'details.next.sled': 'The {sled} costs {price} gifts. {left} more to go.',
  'details.next.sledLeft': 'The {sled}: {left} gifts to go.',
  'details.next.ready': 'The {sled} is ready in the garage.',
  'details.next.open': 'Open the Garage',
  'details.next.openAria': 'Open the garage at the {sled}',
  // Missions.
  'details.mission.doneNow': 'Done this run, ',
  'details.mission.done': 'Done',
  'details.mission.of': '{v} of {t}',
  'details.mission.swap': 'Swap Mission',
  'details.mission.swapAria': 'Swap the mission: {text}',
  'details.mission.swapped': 'Mission swapped.',
  // Keep this run.
  'details.keep.watch': 'Watch Your Run',
  'details.keep.clip': 'Save Clip',
  // (A wreck short of the town: the rest of the way, outside the race. Three words at most on a button.)
  'details.keep.home': 'Ride Home',
} as const satisfies Deck;

export const td = deckOf(DETAILS);
