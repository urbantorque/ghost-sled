import type { Reach } from '../../game/reached';
import { GARAGE_EXTRAS } from '../../game/almanac';
import { type Deck, deckOf } from './index';

// The books' words (round 10, W1 and W2): level rewards (the Almanac), this month (the chapter), the album, and what
// each level gives, said as a player names the prize. A prize whose system is not named yet (game/reached.ts) is not
// said: the line names the level instead.

export const BOOKS = {
  // ---- a level's prizes, as a noun phrase (`prizeWords`); the first word is lower-case inside a sentence
  'books.prize.charm': 'the {name} charm',
  'books.prize.gate2': 'a second charm each run',
  'books.prize.gate3': 'a third charm each run',
  'books.prize.contracts': 'today’s goals',
  'books.prize.album': 'the album',
  'books.prize.rival': 'a rival to race each run',
  'books.prize.longNight': 'the Long Night',
  'books.prize.trials': 'the Trial each week',
  'books.prize.sled': 'the {name}',
  'books.prize.newSled': 'a new sled',
  'books.prize.mirror': '{mountain}, mirrored',
  'books.prize.hour': '{name}',
  'books.prize.flourish': 'a new look for {trick}',
  'books.prize.piece': 'the {name} {shelf}',
  'books.prize.title': '{name}, a title to wear',
  'books.prize.gifts': { one: '1 gift', other: '{n} gifts' },
  'books.prize.legs': '{n} legs of the Long Night',
  'books.prize.allLegs': 'every leg of the Long Night',
  'books.prize.open': '{name}, open to ride',
  'books.prize.and': '{list} and {last}',
  'books.shelf.scarf': 'scarf',
  'books.shelf.trail': 'trail',
  'books.shelf.paint': 'paint',
  'books.shelf.ornament': 'ornament',
} as const satisfies Deck;

export const tb = deckOf(BOOKS);

/** A reward as its card carries it (contract.ts RewardCard): its kind and the name the game layer gave it. */
interface Prize {
  kind?: string;
  name: string;
  mountain?: string;
  shelf?: string;
}

/** A prize in words a player knows, or null while its system is not named (reached.ts). `lower` keeps the first
 *  letter lower-case, for inside a sentence ("120 XP to the Kite String charm"); else it starts one. */
export function prizeWords(p: Prize, r: Reach, lower = false): string | null {
  const w = prizeLowerWords(p, r);
  if (w === null) return null;
  return lower ? w : w.charAt(0).toUpperCase() + w.slice(1);
}

function prizeLowerWords(p: Prize, r: Reach): string | null {
  const n = p.name;
  switch (p.kind) {
    case 'charm':
      return tb('books.prize.charm', { name: n.replace(/^Charm: /, '') });
    case 'gate':
      return tb(/third/.test(n) ? 'books.prize.gate3' : 'books.prize.gate2');
    case 'feature':
      if (/contracts/i.test(n)) return r.contracts ? tb('books.prize.contracts') : null;
      if (/album/i.test(n)) return r.album ? tb('books.prize.album') : null;
      if (/rival/i.test(n)) return r.almanac ? tb('books.prize.rival') : null;
      if (/long night/i.test(n)) return r.longNight ? tb('books.prize.longNight') : null;
      return r.trial ? tb('books.prize.trials') : null;
    case 'sled':
      return /^A new sled$/.test(n) ? tb('books.prize.newSled') : tb('books.prize.sled', { name: n.replace(/^The /, '') });
    case 'mirror':
      return r.mirror ? tb('books.prize.mirror', { mountain: n.replace(/^Mirror /, '') }) : null;
    case 'hour':
      return r.hours ? tb('books.prize.hour', { name: n.replace(/ (at|in|by) (\w)/, (_, a: string, b: string) => ` ${a} ${b.toLowerCase()}`) }) : null;
    case 'flourish':
      return r.almanac ? tb('books.prize.flourish', { trick: n.replace(/^A flourish for /, '') }) : null;
    case 'garage': {
      const g = GARAGE_EXTRAS.find((x) => x.name === n);
      const shelf = p.shelf ?? g?.shelf;
      return shelf && `books.shelf.${shelf}` in BOOKS ? tb('books.prize.piece', { name: n, shelf: tb(`books.shelf.${shelf}` as keyof typeof BOOKS) }) : n;
    }
    case 'title':
      return r.almanac ? tb('books.prize.title', { name: n.replace(/^Title: /, '') }) : null;
    case 'gifts':
      return tb('books.prize.gifts', { n: Number(/\d+/.exec(n)?.[0] ?? 0) });
    case 'legs': {
      if (!r.longNight) return null;
      const legs = Number(/(\d+) legs/.exec(n)?.[1] ?? 0);
      return legs > 0 ? tb('books.prize.legs', { n: legs }) : tb('books.prize.allLegs');
    }
    case 'open':
      return tb('books.prize.open', { name: n.replace(/, open to ride$/, '') });
    default:
      return n;
  }
}

/** A level's prizes in one line, the ones named yet ("A second charm each run and the Kite String charm"), or null. */
export function prizesWords(list: readonly Prize[], r: Reach): string | null {
  const w = list.map((p) => prizeLowerWords(p, r)).filter((x): x is string => x !== null);
  if (w.length === 0) return null;
  const line = w.length === 1 ? w[0] : tb('books.prize.and', { list: w.slice(0, -1).join(', '), last: w[w.length - 1] });
  return line.charAt(0).toUpperCase() + line.slice(1);
}
