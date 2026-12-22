import { type Deck, deckOf } from './index';

// Round 11 (teach1, T4: DECISIONS 435, notes/r11-teach0.md 7): the "How to ride" sheet, from the pause card and
// Settings. Each row is something the run has already taught, in the words it was taught in (the lessons' and the tips'
// words, the first-time cards' lines), with the same glyphs; a row shows only once its lesson or tip has. Nothing on it
// is new to the player: no term before its time, and "cell" is never said (the cards say "it"). A row's name is a
// heading (Title Case, four words or fewer); its line is one or two short sentences.

export const HOWTO = {
  /** The sheet's heading, and the button to it on the pause card and in Settings. */
  'howto.title': 'How to Ride',
  'howto.open': 'How to Ride',
  /** The rows: a name, and what to do or what it does. */
  'howto.steer.head': 'Steer',
  'howto.steer.keys': 'Steer with A and D, or the arrows.',
  'howto.steer.mouse': 'Move the mouse to steer.',
  'howto.steer.touch': 'Drag on the left to steer.',
  'howto.steer.pad': 'Steer with the stick.',
  'howto.crouch.head': 'Crouch',
  'howto.crouch.line': 'Hold to crouch. Crouching is faster.',
  'howto.jump.head': 'Jump',
  'howto.jump.line': 'Release to jump.',
  'howto.wall.head': 'Wall Ride',
  'howto.wall.line': 'Climb a wall, then drop back in. The higher you climb, the faster you leave.',
  'howto.land.head': 'Perfect Landing',
  'howto.land.line': 'Tap when landing.',
  'howto.land.mouse': 'Click when landing.',
  'howto.lantern.head': 'Lantern',
  'howto.lantern.line': 'Gold lights fill it. So do your moves.',
  'howto.boost.head': 'Boost',
  'howto.boost.keys': 'Press to boost: a burst of speed. It spends one lit part.',
  'howto.boost.mouse': 'Right-click to boost: a burst of speed. It spends one lit part.',
  'howto.boost.touch': 'Tap the lantern to boost: a burst of speed. It spends one lit part.',
  'howto.saved.head': 'Saved',
  'howto.saved.line': 'Keep it lit and it takes a crash for you.',
  'howto.combo.head': 'Combo',
  'howto.combo.line': 'Moves in a row multiply. A fall loses the combo. Moves fill your lantern.',
  'howto.charm.head': 'Power-ups',
  'howto.charm.line': 'Steer through one. It lasts the run.',
  'howto.wake.head': 'A Ghost’s Wake',
  'howto.wake.line': 'Stay in their wake, then pass.',
  'howto.drift.head': 'Drift',
  'howto.drift.line': 'Hold and turn on a bend.',
  'howto.spin.head': 'Spin',
  'howto.spin.line': 'Steer in the air to spin.',
  'howto.flip.head': 'Flip',
  'howto.flip.line': 'Hold in the air to flip.',
  /** Round 12 (q1): the charms held on the run being ridden, each by its name and what it does (the books' words). */
  'howto.charms.head': 'Power-ups Held',
  // (The lamplit line's and the ghosts' gift's rows are the mech1 lane's words: src/ui/deck/mech.ts, sheet.*.)
  /** A combo's chip on its row, as the HUD draws it. */
  'howto.combo.chip': '×2',
} as const satisfies Deck;

export type HowToId = keyof typeof HOWTO;

export const th2 = deckOf(HOWTO);
