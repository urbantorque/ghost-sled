import { ROSTER } from '../../bot/roster';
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
  'twelve.bio.pip': 'Goes flat out in bursts, then has to slow down.',
  'twelve.bio.bram': 'Born on Pinecrest. Rides it slowly and never misses a turn.',
  'twelve.bio.rosa': 'Tries every trick at once. Often lands upside down.',

  // ---- the tally and the hook (game/twelve.ts tallyLine, gateLine)
  'twelve.tally': '{n} of {of} beaten',
  'twelve.tally.all': 'The Twelve are beaten',
  'twelve.tally.crowned': 'You hold the crown',
  'twelve.hook.waits': '{name} waits on {mountain}',
  'twelve.hook.before': 'Beat {n} more to race {name}',
  // (Round 10, wave B, DECISIONS 425: Lanternfall's two ways in, named together.)
  'twelve.hook.open': { one: 'Beat 1 more to open {mountain}', other: 'Beat {n} more to open {mountain}' },

  // ---- a race with one of The Twelve: its start card, and the results' line after it
  'twelve.start.race': 'Beat {name}',
  'twelve.start.beat': 'Beat {time} on {mountain}',
  'twelve.start.ahead': 'Finish ahead on {mountain}',
  'twelve.start.final': 'The last race',
  'twelve.start.finalSub': 'All twelve ride. Finish ahead of every one.',
  'twelve.out.crowned': 'All twelve beaten in one race. The crown is yours.',
  'twelve.out.final': 'The last race stands. Finish ahead of all twelve.',
  'twelve.out.kingWaits': 'You beat {name}. {king} waits on {mountain}.',
  'twelve.out.opens': 'You beat {name}. {mountain} is open.',
  'twelve.out.lastLeft': 'You beat {name}. One race is left: all twelve at once.',
  'twelve.out.beaten': 'You beat {name}. That is {n} of {of} beaten.',
  'twelve.out.heldBy': '{name} held you off {by}.',
  'twelve.out.held': '{name} held you off.',

  // ---- a rider's name on a button, where the whole name would make it four words ("Race the King")
  'twelve.button.crown': 'the King',
} as const satisfies Deck;

export const tw = deckOf(TWELVE_DECK);

/** A rider's name on a button: The Hollow King is "the King", so "Race the King" is three words. */
export function raceName(name: string): string {
  const r = ROSTER.find((x) => x.name === name);
  const k = r ? `twelve.button.${r.key}` : '';
  return k in TWELVE_DECK ? tw(k as keyof typeof TWELVE_DECK) : name;
}

/** What a rider is called in a headline and on a gate: Bram, Pip, Old Wren, the King; anyone else by the whole name. */
export function calledName(name: string): string {
  const r = ROSTER.find((x) => x.name === name);
  if (!r) return name;
  return r.key === 'crown' || r.key === 'wren' ? raceName(name) : name.split(' ')[0];
}

/** A rider of The Twelve's line, by key; the bot's own line for a rider the deck does not hold. */
export function twelveBio(key: string, fallback = ''): string {
  const k = `twelve.bio.${key}`;
  return k in TWELVE_DECK ? tw(k as keyof typeof TWELVE_DECK) : fallback;
}
