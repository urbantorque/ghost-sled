import type { RankBarView, RewardCard } from './contract';
import { type IconName } from './icons';

// Round 8: the spine's small shared pieces: a reward's glyph and Rider Rank's bar share.

/** A reward's glyph, as the results' cards and the Almanac's ranks draw it. */
export function rewardGlyph(k: RewardCard['kind']): IconName {
  switch (k) {
    case 'gifts':
      return 'gift';
    case 'mirror':
    case 'hour':
    case 'open':
      return 'flag';
    default:
      return 'star';
  }
}

/** The bar's share toward the next page, 0 to 1. */
export function barShare(b: RankBarView): number {
  return b.need <= 0 ? 1 : Math.max(0, Math.min(1, b.into / (b.into + b.need)));
}

