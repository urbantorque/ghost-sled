// Round 10 (the cg lane): the words of the ad offers on the results, their answers, the ad blocker's notice and the
// wait while an ad loads. The rules for when each shows are src/platform/ads.ts.
//
// An offer says it is an ad, and that it is a choice (https://docs.crazygames.com/requirements/ads/): the video glyph
// and the "Ad" tag stand before its words, and the other buttons beside it are the same size. A button is 3 words or
// fewer with the tag counted. A screen reader hears the tag and the words first, then what the ad is for.

import { deckOf, type Deck } from './index';

export const PLATFORM = {
  /** The tag before an offer's words, beside the video glyph. */
  'platform.offer.tag': 'Ad',
  'platform.offer.double': 'Double Gifts',
  'platform.offer.doubleAria': 'Ad, Double Gifts: watch an ad to double the gifts from this run',
  'platform.offer.revive': 'Revive',
  'platform.offer.reviveAria': 'Ad, Revive: watch an ad to ride on from where you fell',
  /** An offer pressed, while the ad is asked for. */
  'platform.offer.loading': 'Loading…',
  /** What stands in an offer's place once it is answered. */
  'platform.offer.doubled': 'Gifts Doubled',
  'platform.offer.none': 'No Ad Now',
  /** The toast when no ad came. */
  'platform.toast.noDouble': 'No ad right now. Try again after your next run.',
  'platform.toast.noRevive': 'No ad right now, so no revive this time.',
  /** Where an offer would have been, with an ad blocker on. */
  'platform.note.adblock': 'An ad blocker is on, so ad rewards are off.',
  /** The wait while an ad is asked for (the game takes no input). */
  'platform.wait': 'Loading the ad…',
} as const satisfies Deck;

export const tr = deckOf(PLATFORM);
