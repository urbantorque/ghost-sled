import { type Deck, deckOf } from './index';

// The Long Night's beat between two legs (round 10, W1 and W2): the leg to come and its mountain, its weather, and
// what you carry into it, each figure with its word. Get-ups read as falls left, as the word list says.

export const NIGHT = {
  'night.name': 'The Long Night',
  'night.leg': 'Leg {n} of {of}',
  'night.mirrored': 'Mirrored',
  'night.weather': 'Next: {deep}',
  'night.carry': 'You carry',
  'night.lantern': 'Lantern',
  'night.falls': 'Falls left',
  'night.next': 'Next leg',
  'night.go': 'Tap or press Space to go now',
  'night.sr': 'Leg {n} of {of}: {mountain}.',
  'night.srMirrored': 'Leg {n} of {of}: {mountain}, mirrored.',
  'night.srWeather': 'Next: {deep}.',
  'night.srCarry': { one: 'You carry {pct} of a lantern and 1 fall left.', other: 'You carry {pct} of a lantern and {n} falls left.' },
  'night.srCharms': 'Your charms: {list}.',
} as const satisfies Deck;

export const tn = deckOf(NIGHT);
