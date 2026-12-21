import { type Deck, deckOf } from './index';

// The keys' words (round 10, wave B): what a keycap and a pad's button say, on every screen, and what a reader hears
// for a pad's button. A keycap is the key's own name as the keyboard prints it; the lessons print the player's own
// layout (deck/hint.ts), so these are the keys a screen names that never move.

export const KEYS = {
  'key.space': 'Space',
  'key.enter': 'Enter',
  'key.backspace': 'Backspace',
  'key.p': 'P',
  'key.r': 'R',
  'key.start': 'Start',
  'key.a': 'A',
  'key.b': 'B',
  'key.x': 'X',
  /** A pad's face button read out: "A button". */
  'key.padButton': '{letter} button',
  /** A pad's stick, read out. */
  'key.stick': 'Stick',
} as const satisfies Deck;

export const tk = deckOf(KEYS);
