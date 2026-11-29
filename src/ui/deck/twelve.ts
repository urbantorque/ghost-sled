import { type Deck, deckOf } from './index';

// The Twelve's words (round 10, W1 and W2): each rider's one line, saying what they do on the snow, and the tally and
// hook the rooms show. The riders' names stay the bot's (bot/roster.ts); their quips on the results are the results'.

export const TWELVE_DECK = {
  // ---- each rider's line, by key: what they do, plainly (bot/roster.ts keeps the old ones, unused for display)
  'twelve.bio.crown': 'Rides every line perfectly and has never been seen to fall.',
  'twelve.bio.mila': 'Takes the shortest line down Frostfang, every time.',
  'twelve.bio.suki': 'Boosts the moment a lantern fills.',
  'twelve.bio.ivo': 'Takes the risky ice and the narrow gaps, every time.',
  'twelve.bio.kaito': 'Spins on every jump, and lands most of them.',
  'twelve.bio.wren': 'Keeps every lantern full, so a crash rarely stops Old Wren.',
  'twelve.bio.tavi': 'Jumps high for the lights up top, and flies through every ring.',
  'twelve.bio.nessa': 'Carries her own lantern and takes the risky lines.',
  'twelve.bio.juno': 'Goes out of her way for every light on the mountain.',
  'twelve.bio.pip': 'The fastest rider of all, for half a minute at a time.',
  'twelve.bio.bram': 'Born on Pinecrest. Rides it slowly and never misses a turn.',
  'twelve.bio.rosa': 'Tries every trick at once. Often lands upside down.',

  // ---- the tally and the hook (game/twelve.ts tallyLine, gateLine)
  'twelve.tally': '{n} of {of} beaten',
  'twelve.tally.all': 'The Twelve are beaten',
  'twelve.tally.crowned': 'You hold the crown',
  'twelve.hook.waits': '{name} waits on {mountain}',
  'twelve.hook.before': 'Beat {n} more to race {name}',
  'twelve.hook.open': { one: 'Beat 1 more to open {mountain}', other: 'Beat {n} more to open {mountain}' },
} as const satisfies Deck;

export const tw = deckOf(TWELVE_DECK);

/** A rider of The Twelve's line, by key; the bot's own line for a rider the deck does not hold. */
export function twelveBio(key: string, fallback: string): string {
  const k = `twelve.bio.${key}`;
  return k in TWELVE_DECK ? tw(k as keyof typeof TWELVE_DECK) : fallback;
}
