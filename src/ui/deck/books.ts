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
  'books.prize.contracts': 'today’s goals',
  'books.prize.album': 'the album',
  // (Round 12, r1, n23, n39, n54: a call is per mountain and ends when the rival is beaten. Six words: the title's quiet
  // line says it after "1,281 XP to", nine at most.)
  'books.prize.rival': 'a rival to race until beaten',
  'books.prize.longNight': 'the Long Night',
  'books.prize.trials': 'the Trial each week',
  'books.prize.sled': 'the {name}',
  'books.prize.newSled': 'a new sled',
  'books.prize.mirror': '{mountain}, mirrored',
  'books.prize.hour': '{name}',
  'books.prize.flourish': 'a new look for {trick}',
  'books.prize.piece': 'the {name} {shelf}',
  'books.prize.title': '{name}, a title to wear',
  'books.prize.gifts': { one: '1 gift', other: '{n} gifts' },
  'books.prize.legs': '{n} legs of the Long Night',
  'books.prize.allLegs': 'every leg of the Long Night',
  'books.prize.open': '{name}, open to ride',
  // (Round 10, wave B, DECISIONS 425: a level ahead that opens Lanternfall names the other way in beside it.)
  'books.prize.openOr': '{prize} (or beat {n} of The Twelve)',
  'books.prize.and': '{list} and {last}',
  'books.shelf.scarf': 'scarf',
  'books.shelf.trail': 'trail',
  'books.shelf.paint': 'paint',
  'books.shelf.ornament': 'ornament',
  // (A level ahead whose prize's system is not named yet.)
  'books.prize.later': 'Something new to ride',
  // ---- what a reward is called on its card (game/almanac.ts rewardName): prizeWords reads this form, a screen its words
  'books.reward.charm.name': 'Power-up: {name}',
  'books.reward.gate2.name': 'A second power-up',
  'books.reward.gate3.name': 'A third power-up',
  'books.reward.contracts.name': 'Daily contracts',
  'books.reward.album.name': 'The Spirit Album',
  'books.reward.rival.name': 'Call your rival',
  'books.reward.longNight.name': 'The Long Night',
  'books.reward.trials.name': 'Trials',
  'books.reward.sled.name': 'The {name}',
  'books.reward.newSled.name': 'A new sled',
  'books.reward.mirror.name': 'Mirror {mountain}',
  'books.reward.flourish.name': 'A flourish for {trick}',
  'books.reward.title.name': 'Title: {name}',
  'books.reward.gifts.name': { one: '1 gift', other: '{n} gifts' },
  'books.reward.legs.name': 'The Long Night to {n} legs',
  'books.reward.allLegs.name': 'Every leg of the Long Night',
  'books.reward.open.name': '{name}, open to ride',
  // (A prize as the title, the Progress room and a reward card name it, ui/words.ts prize.)
  'books.card.charm': 'The {name} power-up',
  // (Round 10, wave B: the title's name in quotes, so a list of what opened reads it as one thing.)
  'books.card.title': 'The “{name}” title',
  'books.card.piece': 'The {name} {shelf}',
  'books.card.pieceBare': 'The {name}',
  // (Where an owed reward comes from, on its card.)
  'books.reward.fromBook': 'A medal reward',
  'books.reward.fromRiders': 'For beating the riders of {mountain}',

  // ---- level rewards (the Almanac): this month first, then every level in sections of ten
  'books.almanac.title': 'Level Rewards',
  'books.month.head': 'This Month: ',
  'books.month.line': '{line}. You have {page} of its {of} rewards. {xp} XP to its next one.',
  'books.month.done': '{line}. You have all {of} of its rewards.',
  'books.month.set': 'This month’s set',
  'books.month.aria': 'This month: {name}',
  'books.level': 'Level',
  'books.level.toGo': '{xp} XP to go',
  'books.level.soon': 'Yours on your next results',
  'books.level.yoursAria': 'Level {n}, yours: {prizes}',
  'books.level.nextAria': 'Level {n}, next: {prizes}. {xp} XP to go',
  'books.level.soonAria': 'Level {n}: {prizes}. Yours on your next results',
  'books.level.aheadAria': 'Level {n}, ahead: {prizes}',
  'books.levels.head': 'Levels {a} to {b}',
  'books.ride': 'Ride',
  'books.ride.mirrorAria': 'Ride {mountain} mirrored',
  'books.ride.nightAria': 'Ride the Long Night, {n} legs',
  'books.ride.nightBestAria': 'Ride the Long Night, {n} legs. Your deepest: {best}',
  'books.ride.trialAria': 'Ride this week’s Trial: {name}. {rule}',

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

  // ---- the album (named from run 12)
  'books.album.title': 'Album',
  'books.album.count': '{got} of {of} stickers found.',
  'books.album.pageAll': 'All {n} found',
  'books.album.pageSome': '{got} of {of} found',
  'books.album.none': 'None found yet. All {n} are still to find.',
  'books.album.all': 'All {n} found.',
  'books.album.some': '{got} of {of} found.',
  'books.album.found': 'Found',
  'books.album.toFind': 'Still to Find',
  'books.album.later': 'Keep riding to find this one.',
  'books.album.back': 'Back',
  'books.page.tricks': 'Tricks',
  'books.page.twelve': 'The Twelve',
  'books.page.charms': 'Power-ups',
  'books.page.night': 'The Long Night',
  // (Each sticker's name and where to find it, game/album.ts albumCatalogue.)
  'books.sticker.variant': '{name}, {v} of {of}',
  'books.hint.variant': '{line}. It changes from run to run, so find each version',
  'books.sticker.legend1': '{mountain}’s first legend',
  'books.sticker.legend2': '{mountain}’s second legend',
  'books.hint.legend': 'About one run in ten meets a legend',
  'books.sticker.mood': '{mood} on {mountain}',
  'books.hint.mood': 'Finish {mountain} in {mood}',
  'books.sticker.rival': '{name} on {mountain}',
  'books.hint.rival': 'Beat {name}’s record on {mountain} to the line',
  'books.sticker.mirror': '{mountain}, mirrored',
  'books.hint.mirrorRiders': { one: 'Finish {mountain} mirrored. Beat its rider to the line to open it', other: 'Finish {mountain} mirrored. Beat its {n} riders to the line to open it' },
  'books.hint.mirrorLevel': 'Finish {mountain} mirrored. Medals open it',
  'books.hint.trick': 'Land it',
  'books.hint.duel': 'Beat {name} on their own mountain',
  'books.hint.charm': 'Take it from the ghost that carries it',
  'books.hint.synergy': 'Pick the two charms that make it',
  'books.sticker.night': { one: '1 leg of the Long Night', other: '{n} legs of the Long Night' },
  'books.hint.night': 'Ride the Long Night this far',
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
      return tb('books.prize.charm', { name: n.replace(/^Power-up: /, '') });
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
      return r.hours ? tb('books.prize.hour', { name: n.replace(/ (at|in|by) (.+)$/, (_, a: string, b: string) => ` ${a} ${b.toLowerCase()}`) }) : null;
    case 'flourish':
      return r.mirror ? tb('books.prize.flourish', { trick: n.replace(/^A flourish for /, '') }) : null;
    case 'garage': {
      // (A piece's card carries its shelf, spineview.ts card.)
      const shelf = p.shelf;
      return shelf && `books.shelf.${shelf}` in BOOKS ? tb('books.prize.piece', { name: n, shelf: tb(`books.shelf.${shelf}` as keyof typeof BOOKS) }) : n;
    }
    case 'title':
      return r.mirror ? tb('books.prize.title', { name: n.replace(/^Title: /, '') }) : null;
    case 'gifts':
      return tb('books.prize.gifts', { n: Number(/\d+/.exec(n)?.[0] ?? 0) });
    case 'legs': {
      if (!r.longNight) return null;
      // (Round 10, wave B: the figure is joined to "legs" by a non-breaking space since deck2; read across either, or
      // every page of legs said "every leg of the Long Night".)
      const legs = Number(/(\d+)[\s\u00a0]+legs/.exec(n)?.[1] ?? 0);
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
