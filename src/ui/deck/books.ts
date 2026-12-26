import type { Reach } from '../../game/reached';
import { type Deck, deckOf } from './index';

// The books' words (round 10, W1 and W2): level rewards (the Almanac), this month (the chapter), the album, and what
// each level gives, said as a player names the prize. A prize whose system is not named yet (game/reached.ts) is not
// said: the line names the level instead.

export const BOOKS = {
  // ---- a level's prizes, as a noun phrase (`prizeWords`); the first word is lower-case inside a sentence
  'books.prize.charm': 'the {name} power-up',
  'books.prize.gate2': 'a second power-up each run',
  'books.prize.gate3': 'a third power-up each run',
  'books.prize.mirror': '{mountain}, mirrored',
  'books.prize.hour': '{name}',
  'books.prize.flourish': 'a new look for {trick}',
  'books.prize.title': '{name}, a title to wear',
  'books.prize.gifts': { one: '1 gift', other: '{n} gifts' },
  'books.prize.open': '{name}, open to ride',
  // (Round 10, wave B, DECISIONS 425: a level ahead that opens Lanternfall names the other way in beside it.)
  'books.prize.and': '{list} and {last}',
  // (A level ahead whose prize's system is not named yet.)
  // ---- what a reward is called on its card (game/almanac.ts rewardName): prizeWords reads this form, a screen its words
  'books.reward.charm.name': 'Power-up: {name}',
  'books.reward.gate2.name': 'A second power-up',
  'books.reward.gate3.name': 'A third power-up',
  'books.reward.mirror.name': 'Mirror {mountain}',
  'books.reward.flourish.name': 'A flourish for {trick}',
  'books.reward.title.name': 'Title: {name}',
  'books.reward.gifts.name': { one: '1 gift', other: '{n} gifts' },
  'books.reward.open.name': '{name}, open to ride',
  // (A prize as the title, the Progress room and a reward card name it, ui/words.ts prize.)
  'books.card.charm': 'The {name} power-up',
  // (Round 10, wave B: the title's name in quotes, so a list of what opened reads it as one thing.)
  'books.card.title': 'The “{name}” title',
  // (Where an owed reward comes from, on its card.)
  'books.reward.fromBook': 'A medal reward',
  'books.reward.fromRiders': 'For beating the riders of {mountain}',

  // ---- each month's chapter (game/almanac.ts CHAPTERS): its name, its line and the title it gives
  'books.ch.1.name': 'First Light',
  'books.ch.1.line': 'A new year on Pinecrest',
  'books.ch.1.title': 'First Tracks',
  'books.ch.2.name': 'The Long Frost',
  'books.ch.2.line': 'Glass ice and a low sun on Frostfang',
  'books.ch.2.title': 'Frostbound',
  'books.ch.3.name': 'Thaw Lanterns',
  'books.ch.3.line': 'The lanterns come out for the thaw',
  'books.ch.3.title': 'Thaw Keeper',
  'books.ch.4.name': 'Blossom Run',
  'books.ch.4.line': 'Sakura in bloom',
  'books.ch.4.title': 'Petal Rider',
  'books.ch.5.name': 'Ash and Ember',
  'books.ch.5.line': 'Ember Peak wakes up',
  'books.ch.5.title': 'Ember Born',
  'books.ch.6.name': 'Midsummer Snow',
  'books.ch.6.line': 'The longest day on the high snow',
  'books.ch.6.title': 'Sun Chaser',
  'books.ch.7.name': 'Night Market',
  'books.ch.7.line': 'Lanterns over the ash market',
  'books.ch.7.title': 'Night Trader',
  'books.ch.8.name': 'Paper Cranes',
  'books.ch.8.line': 'A thousand paper cranes over Sakura',
  'books.ch.8.title': 'Crane Folder',
  'books.ch.9.name': 'Harvest Moon',
  'books.ch.9.line': 'A low gold moon over Pinecrest',
  'books.ch.9.title': 'Moon Rider',
  'books.ch.10.name': 'The Haunting',
  'books.ch.10.line': 'Lanternfall is full of riders',
  'books.ch.10.title': 'Hollow Friend',
  'books.ch.11.name': 'First Snow',
  'books.ch.11.line': 'Fresh powder on every run',
  'books.ch.11.title': 'Powder Hound',
  'books.ch.12.name': 'Lantern Night',
  'books.ch.12.line': 'Every lantern lit for the year',
  'books.ch.12.title': 'Lamplighter',

  // (A mountain's stars, game/mastery.ts masteryBoard.)
  'books.star.medal': '{medal} medal',
  'books.star.gate': 'Fly through the ring on stage {n}',
  'books.star.moment': '{name}: {goal}',
  'books.star.rider': 'Beat {name} to the line',
  'books.star.clean': 'Finish without a fall, and without your lantern saving you',
} as const satisfies Deck;

export const tb = deckOf(BOOKS);

/** A reward as its card carries it (contract.ts RewardCard): its kind and the name the game layer gave it. */
interface Prize {
  kind?: string;
  name: string;
  mountain?: string;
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
      return tb('books.prize.charm', { name: n.replace(/^Power-up: /, '') });
    case 'gate':
      return tb(/third/.test(n) ? 'books.prize.gate3' : 'books.prize.gate2');
    case 'mirror':
      return r.mirror ? tb('books.prize.mirror', { mountain: n.replace(/^Mirror /, '') }) : null;
    case 'hour':
      return r.hours ? tb('books.prize.hour', { name: n.replace(/ (at|in|by) (.+)$/, (_, a: string, b: string) => ` ${a} ${b.toLowerCase()}`) }) : null;
    case 'flourish':
      return r.mirror ? tb('books.prize.flourish', { trick: n.replace(/^A flourish for /, '') }) : null;
    case 'title':
      return r.mirror ? tb('books.prize.title', { name: n.replace(/^Title: /, '') }) : null;
    case 'gifts':
      return tb('books.prize.gifts', { n: Number(/\d+/.exec(n)?.[0] ?? 0) });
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
