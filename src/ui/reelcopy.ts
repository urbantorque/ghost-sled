import type { ReelShot } from '../game/reel';
import { clock } from '../game/standing';
import { metres, ordinal, seconds } from './fmt';
import { tl } from './deck/reel';

// The reel's title cards, in the UI's language: a short line a shot, every number with its unit, no em
// dashes and no pronoun for a rider. Pure, so the tests read the same words a player does. Round 10 (W1, W2): the
// words are the deck's (deck/reel.ts).

/** The card for a shot: "Best jump, 3.1 s", "Passed Mila Frost at the Serac Gate". */
export function reelCard(s: ReelShot): string {
  switch (s.kind) {
    case 'leap':
      return tl(s.second ? 'reel.card.leap2' : 'reel.card.leap', { s: seconds(s.seconds ?? 0) });
    case 'pass':
      return s.place ? tl('reel.card.passAt', { name: s.name ?? '', place: s.place }) : tl('reel.card.pass', { name: s.name ?? '' });
    case 'piece':
      return tl('reel.card.piece', { name: s.name ?? '' });
    case 'legend':
      return s.name ?? tl('reel.card.legend');
    case 'speed':
      return tl('reel.card.speed', { n: Math.round(s.speed ?? 0) });
    case 'finish':
      return s.rank ? tl('reel.card.finishPlace', { place: ordinal(s.rank), time: clock(s.seconds ?? 0) }) : tl('reel.card.finish', { time: clock(s.seconds ?? 0) });
    case 'wreck':
      return tl('reel.card.wreck', { m: metres(Math.round(s.metres ?? 0)) });
  }
}

/** The small word over a card: what kind of moment it is. */
export function reelKicker(s: ReelShot): string {
  return tl(`reel.kick.${s.kind}`);
}
