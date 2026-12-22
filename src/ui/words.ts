import type { RewardCard } from './contract';
import { GARAGE_EXTRAS } from '../game/almanac';
import { tb } from './deck/books';
import { tr } from './deck/results';

// Round 9 (U1, U2): an Almanac reward named as a player would name the prize, for the title's quiet line, the
// Progress room and the results' reward card. "Power-up: Snowball" reads "The Snowball power-up"; a garage piece names
// its shelf ("The Almanac Knot scarf"); never "+1", never "Page 5". From prototypes/r9/words.ts (milestone 0).

// (Round 10: the words are the books' and the results' decks'.)
const SHELF: Record<string, string> = { scarf: tb('books.shelf.scarf'), trail: tb('books.shelf.trail'), paint: tb('books.shelf.paint') };

/** The prize, as a noun phrase that can start a sentence. */
export function prize(r: { kind?: RewardCard['kind']; name: string }): string {
  const charm = /^Power-up: (.+)$/.exec(r.name);
  if (charm) return tb('books.card.charm', { name: charm[1] });
  const title = /^Title: (.+)$/.exec(r.name);
  if (title) return tb('books.card.title', { name: title[1] });
  // (Without a kind, a name alone: fmt.ts rewardsLine names a page's rewards from their names.)
  const g = r.kind === 'garage' || r.kind === undefined ? GARAGE_EXTRAS.find((x) => x.name === r.name) : undefined;
  if (g) return (SHELF[g.shelf] ? tb('books.card.piece', { name: g.name, shelf: SHELF[g.shelf] }) : tb('books.card.pieceBare', { name: g.name })).trim();
  if (r.kind === 'mirror' || (r.kind === undefined && /^Mirror /.test(r.name))) return tb('books.prize.mirror', { mountain: r.name.replace(/^Mirror /, '') });
  return r.name.charAt(0).toUpperCase() + r.name.slice(1);
}

/** The same prize inside a sentence: "a new sled", "the Kite String charm" (a mountain's name keeps its capital). */
export function prizeLower(r: { kind?: RewardCard['kind']; name: string }): string {
  const p = prize(r);
  return /^(A|An|The|Every) /.test(p) ? p.charAt(0).toLowerCase() + p.slice(1) : p;
}

/** A page's prizes in one line of words: "A new sled and a flourish for Spinning Top". */
export function prizesLine(list: ReadonlyArray<{ kind?: RewardCard['kind']; name: string }>): string {
  const words = list.map((r, i) => (i === 0 ? prize(r) : prizeLower(r)));
  if (words.length <= 1) return words[0] ?? '';
  return tb('books.prize.and', { list: words.slice(0, -1).join(', '), last: words[words.length - 1] });
}

/** What a newly opened system is, in one line: said once, on the results that open it and in its door's room. */
/** The rival's reward, by name: its card's line waits on a pick Details offers (sequence.ts rewardCard, r1, n19). */
export const RIVAL_REWARD = tb('books.reward.rival.name');

export const SAYS: Readonly<Record<string, string>> = {
  [tb('books.reward.contracts.name')]: tr('results.says.contracts'),
  [tb('books.reward.album.name')]: tr('results.says.album'),
  [tb('books.reward.longNight.name')]: tr('results.says.longNight'),
  [tb('books.reward.rival.name')]: tr('results.says.rival'),
  [tb('books.reward.trials.name')]: tr('results.says.trials'),
};

/** "0.4 s" and "85 m" never break between the number and the unit. */
export const nb = (s: string): string => s.replace(/(\d) ([ms])\b/g, '$1 $2');

/** Round 12 (r1, n55): the last two words joined by a non-breaking space, so a line never ends on one word alone ("The
 *  Crevasse / Fields"). text-wrap: pretty does it on a browser that has it; this does it on every one. */
export const keepLast = (s: string): string => s.replace(/ (\S+)$/, '\u00a0$1');

/** First letter lower, for a phrase set inside a sentence. */
export const lowerFirst = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

/** Curly apostrophes in what a player reads (a straight one reads as a backtick in bold italic). */
export const curly = (s: string): string => s.replace(/'/g, '’');
