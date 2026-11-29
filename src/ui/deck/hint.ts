import { deckOf, type Deck } from './index';

// Round 10 (D1): the lessons' words. Three words or fewer each, the verb first; the glyph says which key, stick or
// thumb (ui/hint.ts draws it). One set a way of playing: keys, the mouse, a touch screen, a pad. A touch lesson stands
// over its thumb's ring, so its words name the thumb's move ("Drag to steer"); a key's lesson has its keycap beside it.
// The words follow the word list (notes/r10-words.md 1): boost, not dash; perfect landing is "Tap when landing".

export const HINT = {
  // Steer, at the gate. Keys: A and left before the verb, right and D after it.
  'hint.steer.keys': 'Steer',
  'hint.steer.mouse': 'Move to steer',
  'hint.steer.touch': 'Drag to steer',
  'hint.steer.pad': 'Steer',
  // Crouch, on the first straight: holding the button tucks the rider and the sled runs faster.
  'hint.crouch': 'Hold to crouch',
  // Jump, from a second before a lip while the button is held.
  'hint.jump': 'Release to jump',
  // Said once, as the jump it taught leaves the lip.
  'hint.jump.done': 'Good jump',
  // ...and as the crouch is held: what it is for (a critic: "nothing says it makes me faster").
  'hint.crouch.done': 'Crouching is faster',
  // The boost (run 2): it spends a lit lantern.
  'hint.boost.keys': 'Press to boost',
  'hint.boost.mouse': 'Right-click to boost',
  'hint.boost.touch': 'Tap to boost',
  'hint.boost.pad': 'Press to boost',
  // The landing (run 3): a tap as the sled touches down lands it perfectly.
  'hint.land.keys': 'Tap when landing',
  'hint.land.mouse': 'Click when landing',
  'hint.land.touch': 'Tap when landing',
  'hint.land.pad': 'Tap when landing',
  // From run 4, one a run.
  'hint.drift.keys': 'Hold and turn',
  'hint.drift.mouse': 'Hold and move',
  'hint.drift.touch': 'Hold and drag',
  'hint.drift.pad': 'Hold and turn',
  'hint.spin.keys': 'Steer to spin',
  'hint.spin.mouse': 'Move to spin',
  'hint.spin.touch': 'Drag to spin',
  'hint.spin.pad': 'Steer to spin',
  'hint.flip': 'Hold to flip',
  'hint.draft': 'Ride behind ghosts',
  // The thumbs' rings on a touch screen, while no lesson is up and the zone has not been used.
  'hint.ring.drag': 'Drag to steer',
  'hint.ring.hold': 'Hold to crouch',
  // Read out with a key's glyph (the glyph itself is drawn).
  'hint.key.left': 'Left arrow',
  'hint.key.right': 'Right arrow',
  'hint.pad.stick': 'Stick',
} as const satisfies Deck;

export type HintId = keyof typeof HINT;

export const th = deckOf(HINT);
