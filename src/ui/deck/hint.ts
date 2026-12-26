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
  // Round 11 (clear5): a sled off the course (over the bank after a save, sat in the trees) is told the way back, with the
  // steer lesson's keys or thumb. A tip's four words.
  'hint.back.keys': 'Steer back on course',
  'hint.back.mouse': 'Move back on course',
  'hint.back.touch': 'Drag back on course',
  'hint.back.pad': 'Steer back on course',
  // Crouch, on the first straight: holding the button tucks the rider and the sled runs faster.
  // (DECISIONS 523: "Hold to crouch" gave no reason to.)
  'hint.crouch': 'Hold to go faster',
  // Jump, from a second before a lip while the button is held.
  'hint.jump': 'Release to jump',
  // (Done, each lesson is ticked and says no more: the greenlight review cut "Good jump" and "Crouching is faster".)
  // The boost: it spends a lit lantern. (Round 11: a tip at the first quiet lit cell, from run 1, under the lantern on
  // keys and a pad, beside its button on touch: "Tap to boost" left a critic unsure it meant the button.)
  'hint.boost.keys': 'Press to boost',
  'hint.boost.mouse': 'Right-click to boost',
  'hint.boost.touch': 'Tap here to boost',
  'hint.boost.pad': 'Press to boost',
  // With a power in the lantern the same key fires it: what the press does, by its picture (DECISIONS 522).
  'hint.power.wave.keys': 'Start an avalanche',
  'hint.power.wave.touch': 'Tap for an avalanche',
  'hint.power.wings.keys': 'Take off',
  'hint.power.wings.touch': 'Tap to take off',
  'hint.power.wall.keys': 'Climb the next wall',
  'hint.power.wall.touch': 'Tap to climb walls',
  // (Round 11, clear4: said once, as the boost it taught fires and a cell goes out: both readers asked whether the boost
  // had spent the save the lantern's card had just named.)
  // (After reading 2: shorter, "Boosting spends a save" ran over the combo's figure at 907 px; the key cap says what costs.)
  'hint.boost.done': 'Costs one save',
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
  // Round 11 (teach1, T3): the first-time tips. The wake's, the first time in one from run 2 (a ghost's glyph first);
  // the gate's, as a run's first charm gate comes up from run 2 (an arch's glyph first): each arch wears what its charm
  // does as a tag, so the tip says only what to do.
  'hint.draft': 'Stay in their wake',
  // (Round 11, clear3: the thing named before it is taken: both readers met "charm" first in "Second Wind charm".)
  // (Round 11, clear4, after reading 2: "one", so three arches read as a pick: "never says you pick one".)
  // (22 December 2026: the arches are gone; ghosts carry the power-ups, under a gold disc: a medal is what a run wins.)
  'hint.charm': 'Follow a gold disc',
  // (22 December 2026, DECISIONS 504: the signature move, as the first lit wall comes up.)
  'hint.wall': 'Ride up the wall',
  // (DECISIONS 527: the ghosts' tracks, to a rider on the open snow beside one: the review asked the first ride to say why.)
  'hint.tracks': 'Tracks are faster',
  // The first combo worth keeping (from run 1, once its three lessons are done): what keeps it growing and what loses
  // it, with the combo's clock as its glyph.
  // (Round 11, clear3: "Keep moving" read as about the sled, always moving, and the clock beside it as the race's. Then
  // "Chain moves" asked "what moves?" of a player taught to steer, crouch and jump; and the word combo came first on a
  // callout. A fall's cost is the combo's own amber "Don't fall".)
  'hint.combo': 'Keep jumping for combos',
  // Round 11 (clear4): what fills the lantern, under it (by its button on touch), at a gold light taken once the lantern
  // is on the HUD. The lantern's card says its job ("It takes a crash for you"); this says how it fills, before it is lit.
  'hint.lights': 'Gold lights fill it',
  // (The lamplit line's and the ghosts' gift's tips are the mech1 lane's words: src/ui/deck/mech.ts, tip.*.)
  // The thumbs' rings on a touch screen, while no lesson is up and the zone has not been used.
  'hint.ring.drag': 'Drag to steer',
  'hint.ring.hold': 'Hold to go faster',
  // Read out with a key's glyph (the glyph itself is drawn).
  'hint.key.left': 'Left arrow',
  'hint.key.right': 'Right arrow',
  'hint.pad.stick': 'Stick',
} as const satisfies Deck;

export type HintId = keyof typeof HINT;

export const th = deckOf(HINT);
