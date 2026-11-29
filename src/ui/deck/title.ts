import { type Deck, deckOf } from './index';

// The title's words (round 10, W1 and W2): the picker, Ride and its reasons, the quiet line, the doors, and the one
// line that introduces each system the moment it is reached (game/reached.ts). The voice is ART.md 10's.

export const TITLE = {
  // ---- what each system says once, as it is reached (game/reached.ts; the room shows it under its door's "New")
  'title.new.daily': 'New: the Daily. A new mountain every day, the same for everyone.',
  'title.new.contracts': 'New: today’s goals. Three goals each day. Each pays XP.',
  'title.new.twelve': 'New: The Twelve. Twelve named riders. Beat each one on their own mountain.',
  'title.new.ladder': 'New: the ladder. Every rider on a mountain, fastest first. See it in Medals.',
  'title.new.streak': 'New: your streak. Ride every day to make it grow.',
  'title.new.spareDay': 'New: a spare day. It keeps your streak if you miss a day.',
  'title.new.album': { zero: 'New: the album. A sticker for each thing you find.', one: 'New: the album. A sticker for each thing you find. You have 1 sticker.', other: 'New: the album. A sticker for each thing you find. You have {n} stickers.' },
  'title.new.stars': 'New: stars. Each mountain has goals, and each goal is a star. See them in Medals.',
  'title.new.almanac': 'New: level rewards. See what each level gives you.',
  'title.new.cup': 'New: the Cup. One mountain all week, the same for everyone.',
  'title.new.league': 'New: the league. Ride the Cup to join. The top 4 move up each week.',
  'title.new.trial': 'New: the Trial. A new rule each week, with its own medal.',
  'title.new.hours': 'New: {mountain} {phrase}. Pick it under Ride.',
  'title.new.mirror': 'New: mirrored. The same mountain, turned around. Switch it on under Ride.',
  'title.new.longNight': 'New: the Long Night. Mountains back to back, in one run.',
  'title.new.sled': 'New: a sled of your own, in the garage.',
  'title.new.piece': 'New: {name}, in the garage.',
} as const satisfies Deck;

export const tt = deckOf(TITLE);
