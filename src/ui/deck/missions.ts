import { type Deck, deckOf } from './index';

// The missions' words (round 10, W1 and W2): each mission as one plain goal, every figure with its word and no tier
// numeral (a harder tier says its bigger figure, nothing more), in the word list's terms: lights, rings and gates,
// boost, perfect landings as "jumps perfectly", the ghost who beat you. Read by game/missions.ts by the mission's id.

export const MISSIONS_DECK = {
  'mission.dist': 'Ride {m} in one run',
  'mission.perfect': { one: 'Land 1 jump perfectly', other: 'Land {n} jumps perfectly' },
  // (Round 11, clear4: before run 3, when the HUD first says "Perfect landing", it says "Good landing": the mission in
  // the HUD's words, as the results' Details read it.)
  'mission.perfect.early': { one: 'Land 1 good landing', other: 'Land {n} good landings' },
  // (DECISIONS 441, clear5: the pass missions count the ghosts beaten to the line, as the results and the title say it.
  // "Pass a ghost 0 of 1" read wrong beside a dozen "You passed" lines.)
  'mission.pass': { one: 'Beat a ghost', other: 'Beat {n} ghosts in one run' },
  'mission.lights': 'Take {n} lights in one run',
  'mission.dash': { one: 'Boost once in one run', other: 'Boost {n} times in one run' },
  'mission.drift': 'Drift for {n} seconds in one run',
  'mission.air': { one: 'Stay in the air for 1 second', other: 'Stay in the air for {n} seconds' },
  'mission.near': 'Get {n} near misses in one run',
  'mission.spin': 'Land a {deg} spin',
  'mission.draft': 'Ride close behind ghosts for {n} seconds',
  'mission.finish': 'Ride to the finish',
  'mission.wall': { one: 'Ride a wall', other: 'Ride {n} walls in one run' },
  // (Round 10, wave B, the eighth reader round: "0 of 10,000" beside a live chain of 10,268 read as wrong. A chain
  // counts when it is finished without a fall.)
  'mission.combo': 'Finish a trick chain worth {n} points',
  'mission.flip': { one: 'Land a backflip', other: 'Land {n} backflips in one run' },
  'mission.speed': 'Reach {n} m/s',
  'mission.smash': 'Smash {n} snowmen',
  'mission.phase': { one: 'Boost through a tree or a rock', other: 'Boost through {n} trees or rocks in one run' },
  'mission.skygate': { one: 'Fly through a ring', other: 'Fly through {n} rings in one run' },
  'mission.grind': 'Grind {n} rails in one run',
  'mission.clean': 'Finish without falling',
  'mission.time': 'Finish in under {time}',
  'mission.gates': 'Ride through {n} gates on Sakura',
  'mission.score': 'Score {n} points in one run',
  'mission.grudge': 'Beat the ghost who beat you',
  // ---- Round 12 (q2, the critics' recheck s5): the mission on the run's goal card, under "Mission": four words or fewer,
  // a figure one (ART.md 10). "In one run" is the card's own: it is this run's. Those of four words or fewer above are
  // said as they are (missions.ts missionCard).
  'mission.card.dist': 'Ride {m}',
  'mission.card.pass': { one: 'Beat a ghost', other: 'Beat {n} ghosts' },
  'mission.card.lights': 'Take {n} lights',
  'mission.card.dash': { one: 'Boost once', other: 'Boost {n} times' },
  'mission.card.drift': 'Drift for {n} seconds',
  'mission.card.air': { one: 'Fly for 1 second', other: 'Fly for {n} seconds' },
  'mission.card.near': 'Get {n} near misses',
  // (Round 12, q2, the critics' second recheck k5: an order, as every card is.)
  'mission.card.draft': 'Ride {n} s behind ghosts',
  'mission.card.wall': { one: 'Ride a wall', other: 'Ride {n} walls' },
  'mission.card.combo': 'Trick chain worth {n}',
  'mission.card.flip': { one: 'Land a backflip', other: 'Land {n} backflips' },
  'mission.card.phase': { one: 'Boost through an obstacle', other: 'Boost through {n} obstacles' },
  'mission.card.skygate': { one: 'Fly through a ring', other: 'Fly through {n} rings' },
  'mission.card.grind': 'Grind {n} rails',
  'mission.card.gates': 'Ride through {n} gates',
  'mission.card.score': 'Score {n} points',
  // (k5: the rider by name where the goal has one; else the payback, as the grudge's card says it.)
  'mission.card.grudge': 'Pay a ghost back',
  'mission.card.grudgeName': 'Beat {name}',
  // ---- how far along ("540 of 800 m")
  'mission.of.m': '{v} of {t} m',
  'mission.of.s': '{v} of {t} s',
  'mission.of.speed': '{v} of {t} m/s',
  'mission.of.n': '{v} of {t}',
  /** A mission swapped from the pause card or the rooms (app.ts). */
  'missions.swapped': 'Mission swapped',
} as const satisfies Deck;

export const tm = deckOf(MISSIONS_DECK);
