// Round 10 (D2, D3): the words of the run. The HUD's four corners, its race pill and combo, the one callout line, the
// in-run cards and the riders' tags in the canvas. Voice: notes/r10-words.md 2 and ART.md 10. A HUD line is four words or
// fewer, a figure keeps its word, and no term shows before its time (DECISIONS 413: the lantern from run 2, perfect
// landings from run 3, the flow named from run 11). The set pieces' names and asks still come from the closed data
// (wave B maps them here by key); everything the HUD says of its own is here.
import { type Deck, deckOf } from './index';

export const HUD = {
  // ---------------------------------------------------------------- the corners, always on
  /** After the place's numeral and its suffix ("2nd of 6"). */
  'hud.place.of': 'of {n}',
  'hud.clock.sr': 'Time',
  /** Under the time for 2 s after a combo pays into it. */
  'hud.score': { one: '{n} point', other: '{n} points' },
  /** The last 300 m, on an ink chip with the finish's flag; `m` is "120 m". */
  'hud.line': '{m} to the line',
  'hud.pause': 'Pause',
  'hud.key.pause': 'P',
  'hud.pad.pause': 'Start',
  /** The lantern's word under the touch button, then the boost's once it is taught. */
  'hud.lantern': 'Lantern',
  'hud.lantern.boost': 'Boost',
  'hud.key.boost': 'E',
  'hud.pad.boost': 'X',
  'hud.lantern.sr': { zero: 'Lantern: none lit', one: 'Lantern: 1 of 3 lit', other: 'Lantern: {n} of 3 lit' },
  'hud.lantern.srBoost': { zero: 'Lantern: none lit', one: 'Lantern: 1 of 3 lit. Press {key} to boost', other: 'Lantern: {n} of 3 lit. Press {key} to boost' },

  // ---------------------------------------------------------------- the race pill (a rider within 10 m, a race on, the last 300 m)
  'hud.pill.ahead': 'ahead',
  'hud.pill.behind': 'behind you',
  'hud.pill.even': 'side by side',
  /** Your own best run is never named by your name (contract C7). */
  'hud.pill.best': 'Your best',
  /** Under the pill while a race to a line of light runs; `m` is "140 m". */
  'hud.pill.race': 'Beat {name} in {m}',

  // ---------------------------------------------------------------- the combo, once it is worth keeping
  'hud.combo.x': '×{x}',
  'hud.combo.points': 'points',
  /** The fuse: a big combo's clock running out. A fall loses it. */
  'hud.combo.fuse': 'Don’t fall',
  /** The flow's tag on the multiplier, from run 11 (the word list names the flow there). */
  'hud.combo.flow': 'Flow',

  // ---------------------------------------------------------------- the callout line: four words or fewer, gone within 2 s
  'hud.call.passed': 'You passed {name}',
  'hud.call.passedBy': '{name} passed you',
  'hud.call.lead': 'You took the lead',
  'hud.call.beat': 'You beat {name}',
  'hud.call.heldOff': 'You held off {name}',
  'hud.call.pulledAway': '{name} pulled away',
  'hud.call.finishedFirst': '{name} finished first',
  'hud.call.raceLost': '{name} beat you',
  'hud.call.combo': 'Combo',
  'hud.call.bestCombo': 'Best combo yet',
  'hud.call.comboLost': 'Combo lost',
  'hud.call.bestComboLost': 'Best combo lost',
  'hud.call.perfect': 'Perfect landing',
  /** A perfect landing before run 3, when perfect landings are taught. */
  'hud.call.goodLanding': 'Good landing',
  /** A streak of perfect landings, one after another. */
  'hud.call.perfectRow': '{n} perfect landings',
  'hud.call.wipeout': 'Wipeout',
  'hud.call.falls': { zero: 'No falls left', one: '1 fall left', other: '{n} falls left' },
  /** Your best distance here 100 m ahead (gold-white); `m` is "100 m". */
  'hud.call.bestIn': 'Your best in {m}',
  /** A lantern took a hit for you (the ward, unnamed). */
  'hud.call.saved': 'Your lantern saved you',
  /** Riding in a ghost's slipstream, once a spell. */
  'hud.call.draft': 'In a ghost’s wake',
  'hud.call.flow': 'In the flow',
  'hud.call.newBest': 'New best score',
  'hud.call.paceBest': 'Best combo pace',
  'hud.call.streakBroken': 'Streak broken',

  // ---------------------------------------------------------------- the one card slot (D3)
  /** A thing met for the first time: the lantern, the moment it is first lit on run 2. The lesson teaches its control. */
  'card.lantern.title': 'Lantern lit',
  'card.lantern.line': 'Tricks and lights fill it.',
  /** A race starting: a rider named at the start, or a race to a line of light; `m` is "300 m". */
  'card.race.catch': 'Catch {name}',
  'card.race.beat': 'Beat {name} in {m}',
  'card.race.line': 'Be first to the light',
  'card.finish': 'Finish',
  /** The run's mood and event, on the reveal card (a run after the first): its event's chip, and the line read out. */
  'card.mood.watch': 'Watch for: {event}',
  'card.mood.sr': '{name}: {rule}',
  'card.mood.srEvent': '{name}: {rule} Watch for the {event}.',
  'card.mood.srGoal': '{name}: {rule} Watch for the {event}. {goal}.',

  // ---------------------------------------------------------------- the canvas: riders' tags and the edge chip
  /** Your own best run is never named by your name (contract C7). */
  'label.best': 'Your best',
  /** The tag over your best's or a friend's band on the snow; `m` is "1,240 m". */
  'label.band': '{name} · {m}',
  /** Where a rider fell this run. */
  'label.marker': '{name} wiped out here',
  /** A tag's kind word under the name: the ghost who beat you (the grudge, unnamed), three runs running, a friend's. */
  'label.kind.grudge': 'beat you',
  'label.kind.nemesis': 'beat you 3 times',
  'label.kind.challenge': 'challenge',
  'label.kind.daily': 'Daily',
  /** A graveyard's cairn on the bank: its name over how many fell there. */
  'label.grave': 'Graveyard',
  'label.grave.fell': { one: '1 ghost fell here', other: '{n} ghosts fell here' },
} as const satisfies Deck;

export const tr = deckOf(HUD);
