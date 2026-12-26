import { TAU, clamp, dcos, dsin, lerp, smoothstep } from './dmath';
import { BiomeId, CourseBiome, MountainParams, courseBiomeForSeed, isNamedSeed, lookOf, paramsForSeed } from './mountains';
import { fbm1, noise1, noise2 } from './noise';
import { Rng, hash32, hashFloat } from './prng';
import { NARROW, TRACK, TrackPlan } from './ghosttracks';
import { WALL_LINE_TOP } from './core';
import { PIPE, PIPE_SITES, type Pipe, type PipeWall, pipeRise, pipeWalls, swingAt, swingFor } from './pipes';
import { momentPlays, setPieceKinds } from './moments';
import { GATE_PAST_LINE, START_GATE_Z } from './charms';
import { ALL_EVENTS } from './chaos';
import type { Kit, KitPlan, KitRider, Street } from './kit';
import { HOUSE_GRADE, OLDRUN_KIT, OLDRUN_LAYOUT, TRACK_GRADE } from './oldrun';
import { BEACON_GRADE, DESCENT_GRADE, GULLHAVEN_KIT, GULLHAVEN_LAYOUT, HARBOUR_GRADE, HEAD_EXTRA, PATH_HW, SHEDS_GRADE, SHELF_GRADE } from './gullhaven';
import { BACK, GABLEFALL_KIT, GABLEFALL_LAYOUT, NAVE_GRADE, NAVE_HW, QUAY_GRADE, QUAY_HW, SQUARE_GRADE, SQUARE_HW, STREET_GRADE } from './gablefall';
import { CHUNK_LEN, FOREST_LIMIT, SAFE_LANE, THRESHOLD_AFTER, THRESHOLD_AFTER_MIN, THRESHOLD_BEFORE, THRESHOLD_BEFORE_MAX, THRESHOLD_HW, bank } from './courseparts';

export { CHUNK_LEN, FOREST_LIMIT, SAFE_LANE, THRESHOLD_AFTER, THRESHOLD_AFTER_MIN, THRESHOLD_BEFORE, THRESHOLD_BEFORE_MAX, THRESHOLD_HW, bank };

// The course is a pure function of its seed. +z is downhill, +x is the rider's right when facing
// downhill, +y is up. Chunks are generated lazily and cached, but every chunk depends only on
// (seed, index), so generation order never matters.

export const START_CLEAR_Z = 150;
/** Extra room (m) obstacles leave beside the safe lane at difficulty 0, shrinking to none at 1. */
const EARLY_MARGIN = 1.5;

export type ObstacleKind =
  | 'pine'
  | 'rock'
  | 'log'
  | 'snowman'
  | 'spire'
  | 'serac'
  | 'iceblock'
  | 'basalt'
  | 'lavarock'
  | 'charpine'
  | 'blossom'
  | 'lantern'
  | 'pillar'
  // Round 9, Gablefall (gablefall.ts): a chimney beside a roof's ridge.
  | 'chimney';

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  z: number;
  /** Second endpoint for capsule colliders (logs). Equal to x, z for circles. */
  x2: number;
  z2: number;
  r: number;
  /** Collider height above its base. A sled whose bottom is higher clears it. */
  h: number;
  /** Ground height at the obstacle centre. */
  y: number;
  soft: boolean;
  scale: number;
  rot: number;
}

export interface Ramp {
  x: number;
  z: number;
  len: number;
  w: number;
  h: number;
  /** An authored kicker on the safe line, with a clear landing. Scattered ones stay off the line. */
  online?: boolean;
}

/** The great ramp (21 December 2026): on a save's short first run (sim.ts SimConfig.starter) the line's first kicker, a
 *  small one a weak rider steers past, is one ramp across the whole corridor and `bank` metres up each bank, its lip where the kicker's was: `len`
 *  metres long, `h` high at the lip, and nothing in the way from `before` metres above it to `clear` past the lip. The
 *  rest of the course is the plain one's, metre for metre. */
export const GREAT_RAMP = { len: 14, h: 3.4, before: 40, clear: 215, bank: 11 } as const;
/** The core ride's wall lines: how many lights, how far apart, and how often one stands. */
const WALL_LINE_N = 8;
const WALL_LINE_STEP = 6.5;
const WALL_LINE_EVERY = 300;

/** The core ride's surprises (DECISIONS 504), on the five main mountains: long rolls of the ground that hide what is
 *  over them until you crest them, and bends that ask for a carve. A roll is ROLL_H high over ROLL_WAVE metres, laid in
 *  the plain sections alone (never where a flight lands, a gate or a set piece stands), and its curve stays under
 *  CREST_LIMIT, so it lightens a sled at speed and never throws a slow one. A bend's length is BEND of what it was. */
const ROLL_H = 3.4;
const ROLL_WAVE = 175;
const ROLL_KINDS: ReadonlySet<SectionKind> = new Set<SectionKind>(['cruise', 'chute', 'switchbacks', 'split', 'gully', 'bowl']);
const ROLL_FROM = 560;
const BEND: Partial<Record<SectionKind, number>> = { switchbacks: 0.84, cruise: 0.86, chute: 0.84, gully: 0.86, bowl: 0.9 };

export interface Drop {
  z: number;
  depth: number;
  len: number;
  rec: number;
}

export interface Moguls {
  z0: number;
  z1: number;
  amp: number;
  phase: number;
  wave: number;
}

export interface IcePatch {
  x: number;
  z: number;
  rx: number;
  rz: number;
}

/** A rail a sled can grind: a straight bar, rising from the snow at (x0, z0), h metres over it at the far
 *  end. Decorative until the sim rides it; never a collider. */
export interface Rail {
  id: number;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  h: number;
}

export interface Vent {
  id: number;
  x: number;
  z: number;
  r: number;
  power: number;
}

export interface Gate {
  id: number;
  x1: number;
  x2: number;
  z: number;
}

/** A spirit light: what charges the lantern. Sparks are small and many; a great light sits where only a
 *  brave line goes (the top of a boosted pop, a flight's apex, the fork's ice, a squeeze). */
export interface Light {
  id: number;
  x: number;
  z: number;
  /** Height above the ground at x, z. */
  hover: number;
  /** 1 a spark, 3 a great light. */
  value: number;
}

/** A sky gate: a ring of light in the air over a kicker's flight, where only a boosted pop goes. One a stage.
 *  Riding through its middle lights a whole lantern. */
export interface SkyGate {
  id: number;
  /** Which stage it belongs to. */
  stage: number;
  x: number;
  /** World height of its centre. */
  y: number;
  z: number;
  /** Radius a sled's middle must be inside. */
  r: number;
  /** One of a set piece's ring line (moments.ts), by the set piece's index; a stage's sky gate has none. */
  moment?: number;
}

interface Box {
  z0: number;
  z1: number;
  x0: number;
  x1: number;
  /** Keeps obstacles out, but a vent may stand here. */
  vents?: boolean;
}

export interface Zones {
  ramps: Ramp[];
  drops: Drop[];
  moguls: Moguls[];
  ice: IcePatch[];
  vents: Vent[];
  rails: Rail[];
  keepOut: Box[];
}

export interface Chunk {
  index: number;
  z0: number;
  z1: number;
  zones: Zones;
  obstacles: Obstacle[];
  gates: Gate[];
  lights: Light[];
}

export interface Surface {
  grip: number;
  drag: number;
  ice: boolean;
}

const SNOW: Surface = { grip: 1, drag: 1, ice: false };
const PATCH_ICE: Surface = { grip: 0.45, drag: 0.82, ice: true };
/** A frozen lake, or the fork's strip: slick, and the speed carries. */
const GLASS: Surface = { grip: 0.5, drag: 0.25, ice: true };

/** A run has an end. Stages are the descent's chapters; the last one ends on the finish line. */
export interface Stage {
  index: number;
  name: string;
  z0: number;
  z1: number;
}

/** A mountain's own descent (round 9): one that lays its ground in its own file (kit.ts). */
export type KitId = 'oldrun' | 'gullhaven' | 'gablefall';

/** What a descent is made of beyond its BIOME_PARAMS (round 9, notes/r9-ground.md section 1): the stages, who
 *  composes them, the finish, the threshold a charm gate stands on and the first minute's promises. One row a course
 *  biome; the five and every Daily and Cup read FIVE, whose values are the constants they read before round 9. */
export interface Layout {
  /** The stages' metres in order; the finish line is their sum. Three (DECISIONS 392). */
  stages: readonly [number, number, number];
  /** Who lays the descent: the five's acts (compose, pour), or the mountain's own kit. */
  grammar: 'acts' | KitId;
  /** The last metres of stage 3 that are the finish place (the five's square), and the easy ground past the line. */
  square: number;
  runOut: number;
  /** The kind the finish is laid as, and laid past the run-out when something reads beyond it. */
  finish: SectionKind;
  /** The kind a stage line's threshold is laid as, and its least half-width. */
  threshold: SectionKind;
  thresholdHW: number;
  /** The first kicker on the line: the truest z in [from, to] at 2 m steps, `at` when none is truer; null: none. */
  firstKick: { from: number; to: number; at: number } | null;
  /** Nothing scattered launches on the line, no mogul field and no sky gate before this. */
  kickFrom: number;
  /** Where the corridor's middle starts to fill (pickets). */
  picketsFrom: number;
  /** The run-in's light line (a first run learns to steer on it); null: none. */
  lightRun: { z: number; len: number; step: number; wave: number } | null;
  /** The mid-run events a run here may meet, a bit each by ChaosEvent (chaos.ts rollChaos). */
  events: number;
}

/** The five's descent, as it stood before round 9. */
export const FIVE: Layout = {
  stages: [1450, 1500, 1550],
  grammar: 'acts',
  square: 300,
  runOut: 260,
  finish: 'finish',
  threshold: 'cruise',
  thresholdHW: THRESHOLD_HW,
  firstKick: { from: 286, to: 312, at: 296 },
  kickFrom: 800,
  picketsFrom: 900,
  lightRun: { z: 130, len: 160, step: 8, wave: 110 },
  events: ALL_EVENTS,
};

/** The descent's length: the stages' metres in order (the finish line is at their sum). The five's. */
export const STAGE_LENGTHS: readonly number[] = FIVE.stages;
/** Easy ground past the finish line, where a sled coasts to a stop in the town square. The five's. */
export const RUN_OUT = FIVE.runOut;
/** The last metres before the finish line: the town square. The five's. */
export const FINISH_SQUARE = FIVE.square;

/** Each course biome's descent. */
const LAYOUTS: Record<CourseBiome, Layout> = { alpine: FIVE, glacier: FIVE, volcanic: FIVE, blossom: FIVE, lantern: FIVE, oldrun: OLDRUN_LAYOUT, gullhaven: GULLHAVEN_LAYOUT, gablefall: GABLEFALL_LAYOUT };

/** Each new mountain's own ground (round 9): none for the five, a Daily or a Cup. */
const KITS: Partial<Record<CourseBiome, Kit>> = { oldrun: OLDRUN_KIT, gullhaven: GULLHAVEN_KIT, gablefall: GABLEFALL_KIT };

/** The descent a seed is laid as, without building its course. */
export function layoutFor(seed: number): Layout {
  return LAYOUTS[courseBiomeForSeed(seed)];
}

/** The finish line of any seed, without building its course (the game layer's records, links and pools). */
export function finishZFor(seed: number): number {
  const s = layoutFor(seed).stages;
  return s[0] + s[1] + s[2];
}

/** The mid-run events a seed's runs may meet, a bit each by ChaosEvent (chaos.ts rollChaos's `allowed`). */
export function eventsFor(seed: number): number {
  return layoutFor(seed).events;
}

/** A place the ground steps down: a leap's cliff, one of a terrace's steps, or a lake's outlet. It lives
 *  in baseY, so the ground stays down past it. */
export type LedgeKind = 'leap' | 'step' | 'outlet';

export interface Ledge {
  kind: LedgeKind;
  /** The lip. */
  z: number;
  /** The foot of the face. */
  foot: number;
  /** Lip to foot, metres of ground fallen. */
  height: number;
  /** Where sleds come down: nothing stands across the corridor between these. */
  land0: number;
  land1: number;
  /** The brow: how far the lip stands over the plain slope, and the run-up it takes. */
  kick: number;
  kickLen: number;
  /** The plain slope the ledge is cut into. */
  grade: number;
  /** Metres under the plain slope at the foot, and under it for good once the landing is over. */
  sink: number;
  total: number;
  /** The landing face: its slope at the foot, how fast that steepens, where it stops steepening, how
   *  long it holds and how long it takes to ease back to the plain slope. None on a step. */
  face0: number;
  faceBend: number;
  faceEnd: number;
  faceHold: number;
  faceEase: number;
}

// (Lanternfall stands in existing kinds until its world lane makes its own: standing stones are spires and
// basalt columns, and its stone lamps are Sakura's stone lanterns.)
const TALL: Record<CourseBiome, ObstacleKind[]> = {
  alpine: ['pine', 'pine', 'pine'],
  glacier: ['spire', 'spire', 'serac'],
  volcanic: ['basalt', 'charpine', 'basalt'],
  blossom: ['blossom', 'blossom', 'pine'],
  lantern: ['spire', 'spire', 'basalt'],
  // (Round 9: the Old Run stands nothing in its track; these rows are never read there.)
  oldrun: ['pine', 'pine', 'pine'],
  gullhaven: ['rock', 'rock', 'rock'],
  // (Round 9: Gablefall's kit stands its own chimneys; these rows are never read there.)
  gablefall: ['rock', 'rock', 'rock'],
};

const LOW: Record<CourseBiome, ObstacleKind[]> = {
  alpine: ['rock', 'rock', 'log'],
  glacier: ['iceblock', 'iceblock', 'rock'],
  volcanic: ['lavarock', 'lavarock', 'log'],
  blossom: ['lantern', 'rock', 'log'],
  lantern: ['lantern', 'rock', 'iceblock'],
  oldrun: ['rock', 'rock', 'log'],
  gullhaven: ['rock', 'rock', 'rock'],
  gablefall: ['rock', 'rock', 'rock'],
};

/**
 * Sections give a course its shape and its places. Each comes from the biome's authored script
 * (SCRIPTS below), the seed choosing its order and length inside the script's rules, and blends in from
 * the last one over its own `blend` metres; z0 + blend is where its body starts:
 *   start        the steep ramp out of the gate
 *   cruise       the plain corridor, never for long
 *   chute        steeper, narrower and straighter: speed, fewer kickers
 *   bowl         a wide, gentler basin, open, with kickers and moguls
 *   switchbacks  tight S-bends at a shorter wavelength
 *   benches      flatter terraces over rollers (they lift a boosted sled off the crests)
 *   gully        narrow between high banks, few obstacles
 *   split        wide, with a line of trees down the middle: the safe line takes one side
 *   ravine       a slot between rock walls, fast and steep
 *   treerun      narrow, the trees standing right beside the lane
 *   lake         flat, very wide, an ice sheet that carries speed, and a lip at its far end
 *   fork         two channels either side of a ridge: safeX takes one, altX the faster, riskier other
 *   street       gentle and narrow between houses: no kickers, no vents
 *   bridge       a narrow deck over a fall: nothing on it
 *   tunnel       under a roof: gentle bends, and nothing launches in it or for 120 m uphill of it
 *   terraces     a stair of steps, spaced to be jumped one to the next
 *   leap         a cliff across the corridor, and the steep landing face under it
 *   finish       the town square over the finish line, and the run-out
 */
export type SectionKind =
  | 'cruise'
  | 'chute'
  | 'bowl'
  | 'switchbacks'
  | 'benches'
  | 'gully'
  | 'split'
  | 'start'
  | 'ravine'
  | 'treerun'
  | 'lake'
  | 'fork'
  | 'street'
  | 'bridge'
  | 'tunnel'
  | 'terraces'
  | 'leap'
  | 'finish'
  // Round 9, the Old Run (oldrun.ts): its channel, its tight S-bends, and the outrun it finishes in.
  | 'track'
  | 'labyrinth'
  | 'outrun'
  // (and the start house at its head, steeper than the track: oldrun.ts HOUSE_GRADE)
  | 'house'
  // Round 9, Gullhaven (gullhaven.ts): the clifftop path, a gully's head, the beacon's slope at the start, the cut down
  // to the harbour, the fish sheds and the harbour's ice it finishes on.
  | 'cliffpath'
  | 'geo'
  | 'beacon'
  | 'descent'
  | 'sheds'
  | 'harbour'
  // Round 9, Gablefall (gablefall.ts): down the church's nave at the start, the close and the market squares (each stage
  // line's threshold), the street between its rows of roofs, the quay and the river's ice it finishes on.
  | 'nave'
  | 'square'
  | 'rooftops'
  | 'quay';
export const SECTION_KINDS: readonly SectionKind[] = [
  'cruise',
  'chute',
  'bowl',
  'switchbacks',
  'benches',
  'gully',
  'split',
  'start',
  'ravine',
  'treerun',
  'lake',
  'fork',
  'street',
  'bridge',
  'tunnel',
  'terraces',
  'leap',
  'finish',
  'track',
  'labyrinth',
  'outrun',
  'house',
  'cliffpath',
  'geo',
  'beacon',
  'descent',
  'sheds',
  'harbour',
  'nave',
  'square',
  'rooftops',
  'quay',
];
/** What a section does to the course. `slope`, `wander`, `wave`, `span`, `obstacles`, `kickers`,
 *  `moguls`, `drops` and `relief` are multipliers (1 = the plain corridor); the rest are as noted. */
export interface SectionShape {
  slope: number;
  /** Metres added to the half-width (what is left of the plain corridor after `pin`). */
  width: number;
  wander: number;
  wave: number;
  span: number;
  /** Share of the half-width the safe line moves to one side. */
  split: number;
  /** Roller height, metres. */
  roller: number;
  obstacles: number;
  kickers: number;
  moguls: number;
  drops: number;
  /** Share of the plain corridor's width the section replaces: at 1 the half-width is `width` itself. */
  pin: number;
  /** Metres of rock wall added past the edge (see WALL_FOOT and WALL_TOP). */
  wall: number;
  /** Metres the ground falls away past the edge (see FALL_LIP and FALL_RUN). */
  fall: number;
  /** The share of the ground's noise that survives. */
  relief: number;
  /** Metres past the edge at which something solid stands: edgeLimit. */
  limit: number;
  /** 1 when the whole corridor is ice. */
  ice: number;
  /** The fork's ridge, metres. */
  ridge: number;
  /** Metres added to the room obstacles leave beside the safe lane. */
  lane: number;
  /** Set per section from `split` and `span` and its width: how far the safe line stands off the centre,
   *  and how far it may wander either side of that. In metres, so a blend moves the line evenly: as
   *  shares of a width that is itself blending they would multiply up into a bend at the blend's end. */
  shift: number;
  reach: number;
}

const PLAIN: SectionShape = {
  slope: 1,
  width: 0,
  wander: 1,
  wave: 1,
  span: 1,
  split: 0,
  roller: 0,
  obstacles: 1,
  kickers: 1,
  moguls: 1,
  drops: 1,
  pin: 0,
  wall: 0,
  fall: 0,
  relief: 1,
  limit: FOREST_LIMIT,
  ice: 0,
  ridge: 0,
  lane: 0,
  shift: 0,
  reach: 0,
};
const BARE = { kickers: 0, moguls: 0, drops: 0 };
const shaped = (s: Partial<SectionShape>): SectionShape => ({ ...PLAIN, ...s });

/** How far a ravine or tunnel wall takes to rise, in metres past the edge. */
const WALL_FOOT = 0.5;
const WALL_TOP = 6;
/** How far past the edge the ground lets go, and where it has finished falling. */
const FALL_LIP = 1;
const FALL_RUN = 9;
/** A fall this deep has taken the whole bank with it. */
const FALL_FULL = 10;
/** The fork's ridge: its height, the crest's half-width and where its flanks meet the channels. */
const RIDGE_H = 3.2;
const RIDGE_CREST = 0.6;
const RIDGE_RUN = 5.4;
/** The ice strip down the fork's risk channel, half-width in metres. */
const STRIP = 4.2;

const SHAPES: Record<SectionKind, SectionShape> = {
  cruise: shaped({}),
  start: shaped({ wander: 0.3, span: 0.35, obstacles: 0, ...BARE }),
  chute: shaped({ slope: 1.55, width: -4, wander: 0.35, wave: 1.7, span: 0.5, obstacles: 0.75, kickers: 0.4, moguls: 0.4, drops: 1.4 }),
  bowl: shaped({ slope: 0.66, width: 8, wander: 0.4, wave: 1.3, span: 0.8, obstacles: 0.8, kickers: 1.7, moguls: 1.5, drops: 0.3 }),
  switchbacks: shaped({ slope: 0.92, width: -1, wander: 0.62, wave: 0.55, span: 0.45, obstacles: 0.85, kickers: 0.8, moguls: 0.8, drops: 0.4 }),
  benches: shaped({ slope: 0.72, width: 2, wander: 0.7, span: 0.9, roller: 1.1, obstacles: 0.8, kickers: 1.2, moguls: 0.3, drops: 0, relief: 0.65 }),
  gully: shaped({ slope: 1.28, width: -5.5, wander: 0.6, span: 0.5, obstacles: 0.6, kickers: 0.5, drops: 0.6 }),
  split: shaped({ width: 6, wander: 0.5, wave: 1.2, span: 0.35, split: 0.42, obstacles: 0.6, kickers: 0.7, moguls: 0.5, drops: 0 }),
  ravine: shaped({ pin: 1, wander: 0.4, wave: 1.6, span: 0.2, obstacles: 0, wall: 13, relief: 0.4, limit: 5, ...BARE }),
  treerun: shaped({ pin: 1, wander: 0.5, wave: 1.1, span: 0.3, obstacles: 0.25, relief: 0.6, limit: 7, ...BARE }),
  // (lane: what stands on a lake stands along its shores, 17 m and more from the line. It was 8 m, and a slide
  // across the glass, which is what Mirror Lake asks for, carries a sled 10 to 25 m: into the pines on the ice.)
  lake: shaped({ pin: 1, wander: 0.25, wave: 1.6, span: 0.25, obstacles: 0.3, relief: 0, ice: 1, lane: 14.6, ...BARE }),
  fork: shaped({ pin: 1, wander: 0.4, wave: 1.4, span: 0.08, split: 0.55, obstacles: 0.45, relief: 0.35, ridge: RIDGE_H, ...BARE }),
  street: shaped({ pin: 1, wander: 0.3, wave: 1.4, span: 0.25, obstacles: 0.15, relief: 0.2, limit: 2, ...BARE }),
  bridge: shaped({ pin: 1, wander: 0.15, wave: 2, span: 0.08, obstacles: 0, fall: 34, relief: 0.15, limit: 0.8, ...BARE }),
  tunnel: shaped({ pin: 1, wander: 0.35, wave: 1.5, span: 0.2, obstacles: 0.15, wall: 6, relief: 0.35, limit: 3, ...BARE }),
  // A flight runs straight over the ground, and a line bending only 0.0005 under one is 9 m away by the
  // end of a 190 m flight. So these freeze the bend's phase (`wave`) and drop the line's own wander.
  terraces: shaped({ pin: 0.5, width: 8, wander: 0.25, wave: 8, span: 0.05, obstacles: 0.2, relief: 0.2, ...BARE }),
  leap: shaped({ pin: 0.5, width: 8, wander: 0.2, wave: 14, span: 0, obstacles: 0.3, relief: 0.3, ...BARE }),
  finish: shaped({ pin: 1, wander: 0.15, wave: 2, span: 0.15, obstacles: 0, relief: 0.2, limit: 3, ...BARE }),
  // Round 9, the Old Run: the kit draws its line, its width and its cross-section; these say only that nothing stands
  // or launches in it, that its line is the floor's middle and that its lip turns a sled back.
  track: shaped({ pin: 1, wander: 0, span: 0, relief: 0, obstacles: 0, limit: 0.5, ...BARE }),
  labyrinth: shaped({ pin: 1, wander: 0, span: 0, relief: 0, obstacles: 0, limit: 0.5, ...BARE }),
  outrun: shaped({ pin: 1, wander: 0, span: 0, relief: 0, obstacles: 0, limit: 0.5, ...BARE }),
  house: shaped({ pin: 1, wander: 0, span: 0, relief: 0, obstacles: 0, limit: 0.5, ...BARE }),
  // Round 9, Gullhaven: the kit draws its line, its width and its ground; these say that nothing of the five's stands or
  // launches on it, that its line is the path's middle, and where something turns a sled back: the fence on the clifftop
  // (0.8 m past the edge, before the cliff's fall), all the way down: the cut, the sheds and the harbour keep the sea on
  // their right too, past the same fence (a wider limit there let a sled down the cliff's fall under the harbour's ice).
  cliffpath: shaped({ pin: 1, wander: 0, span: 0, relief: 0.3, obstacles: 0, limit: 0.8, ...BARE }),
  geo: shaped({ pin: 1, wander: 0, span: 0, relief: 0.15, obstacles: 0, limit: 0.8, ...BARE }),
  beacon: shaped({ pin: 1, wander: 0, span: 0, relief: 0.2, obstacles: 0, limit: 0.8, ...BARE }),
  descent: shaped({ pin: 1, wander: 0, span: 0, relief: 0.2, obstacles: 0, limit: 0.8, ...BARE }),
  sheds: shaped({ pin: 1, wander: 0, span: 0, relief: 0.1, obstacles: 0, limit: 0.8, ...BARE }),
  harbour: shaped({ pin: 1, wander: 0, span: 0, relief: 0, obstacles: 0, limit: 0.8, ...BARE }),
  // Round 9, Gablefall: the kit draws its line, its width, its rows and its chimneys; these say that nothing of the
  // five's stands or launches on it, that its line is the street's middle (the squares' is let wander a little, as a
  // threshold's is), and where something turns a sled back: the rows' backs just past the corridor's edge.
  nave: shaped({ pin: 1, wander: 0, span: 0, relief: 0, obstacles: 0, limit: 1, ...BARE }),
  square: shaped({ pin: 1, wander: 0, span: 0.25, relief: 0, obstacles: 0, limit: 2, ...BARE }),
  rooftops: shaped({ pin: 1, wander: 0, span: 0, relief: 0, obstacles: 0, limit: 0.6, ...BARE }),
  quay: shaped({ pin: 1, wander: 0, span: 0.15, relief: 0, obstacles: 0, limit: 2, ...BARE }),
};

/** The ground's real gradient for the kinds that promise one; the rest scale the mountain's own slope. */
const GRADE: Partial<Record<SectionKind, readonly [number, number]>> = {
  start: [0.5, 0.5],
  ravine: [0.38, 0.42],
  treerun: [0.27, 0.33],
  lake: [0.03, 0.045],
  fork: [0.28, 0.32],
  street: [0.18, 0.22],
  bridge: [0.12, 0.16],
  tunnel: [0.28, 0.32],
  terraces: [0.1, 0.1],
  leap: [0.38, 0.42],
  finish: [0.08, 0.08],
  track: [TRACK_GRADE, TRACK_GRADE],
  labyrinth: [TRACK_GRADE, TRACK_GRADE],
  outrun: [0.05, 0.05],
  house: [HOUSE_GRADE, HOUSE_GRADE],
  cliffpath: [SHELF_GRADE, SHELF_GRADE],
  geo: [SHELF_GRADE + HEAD_EXTRA, SHELF_GRADE + HEAD_EXTRA],
  beacon: [BEACON_GRADE, BEACON_GRADE],
  descent: [DESCENT_GRADE, DESCENT_GRADE],
  sheds: [SHEDS_GRADE, SHEDS_GRADE],
  harbour: [HARBOUR_GRADE, HARBOUR_GRADE],
  nave: [NAVE_GRADE, NAVE_GRADE],
  square: [SQUARE_GRADE, SQUARE_GRADE],
  rooftops: [STREET_GRADE, STREET_GRADE],
  quay: [QUAY_GRADE, QUAY_GRADE],
};

/** The half-width of the kinds that pin it. */
const WIDTH: Partial<Record<SectionKind, readonly [number, number]>> = {
  ravine: [6.2, 7.8],
  treerun: [8.2, 9.8],
  lake: [26, 27],
  fork: [15.5, 16.5],
  street: [8.2, 9.8],
  bridge: [5.2, 5.8],
  tunnel: [7.2, 8.8],
  finish: [11.6, 12.4],
  track: [7.5, 7.5],
  labyrinth: [7.5, 7.5],
  outrun: [7.5, 7.5],
  house: [7.5, 7.5],
  cliffpath: [PATH_HW, PATH_HW],
  geo: [PATH_HW, PATH_HW],
  beacon: [PATH_HW, PATH_HW],
  descent: [PATH_HW, PATH_HW],
  sheds: [PATH_HW, PATH_HW],
  harbour: [PATH_HW, PATH_HW],
  nave: [NAVE_HW, NAVE_HW],
  square: [SQUARE_HW, SQUARE_HW],
  rooftops: [BACK, BACK],
  quay: [QUAY_HW, QUAY_HW],
};

const BLEND: Record<SectionKind, number> = {
  cruise: 90,
  start: 1,
  chute: 90,
  bowl: 100,
  switchbacks: 110,
  benches: 100,
  gully: 90,
  split: 110,
  ravine: 90,
  treerun: 80,
  lake: 100,
  fork: 120,
  street: 80,
  bridge: 80,
  tunnel: 80,
  terraces: 80,
  leap: 100,
  finish: 100,
  track: 40,
  labyrinth: 40,
  outrun: 60,
  house: 40,
  cliffpath: 50,
  geo: 40,
  beacon: 1,
  descent: 60,
  sheds: 60,
  harbour: 60,
  nave: 1,
  square: 40,
  rooftops: 60,
  quay: 60,
};

/** The metres of a section's body past its blend. Terraces and leaps work theirs out from what they hold. */
const BODY: Record<SectionKind, readonly [number, number]> = {
  cruise: [50, 140],
  start: [120, 120],
  chute: [90, 180],
  bowl: [100, 190],
  switchbacks: [130, 190],
  benches: [120, 200],
  gully: [90, 170],
  split: [90, 170],
  ravine: [190, 290],
  treerun: [120, 210],
  lake: [140, 210],
  fork: [190, 250],
  street: [120, 200],
  bridge: [85, 135],
  tunnel: [140, 210],
  terraces: [178, 256],
  leap: [232, 250],
  finish: [0, 0],
  track: [0, 0],
  labyrinth: [0, 0],
  outrun: [0, 0],
  house: [0, 0],
  cliffpath: [0, 0],
  geo: [0, 0],
  beacon: [0, 0],
  descent: [0, 0],
  sheds: [0, 0],
  harbour: [0, 0],
  nave: [0, 0],
  square: [0, 0],
  rooftops: [0, 0],
  quay: [0, 0],
};

/** A slope that steepens is a crest: the blend takes long enough to stay under this curvature (a sled
 *  leaves the ground above about g / v^2, which is 0.011 at 30 m/s). */
const CREST_LIMIT = 0.007;

/** A leap: the lip's own slope (a sled leaves with this), the face and the metres of landing past the foot. */
const LIP_SLOPE = 0.27;
const LIP_RUN = 26;
const LEAP_FACE = 4;
/** How fast the landing face steepens, and the slope it stops at. */
const FACE_BEND = 0.0026;
const FACE_TOP = 0.8;
const LEAP_HOLD = 186;
const LEAP_EASE = 30;
/** Metres past a leap's section that stay clear. */
const LEAP_CLEAR = 40;
/** A leap's run-in (round 7's simfix): for this far above its lip nothing stands within LINE_ROOM of the safe
 *  line, wherever the line goes on the way. A leap's section begins by bringing the line across from the place
 *  above (out of a fork's channel, eight metres in eighty), and a sled that lands a kicker's flight there, or
 *  skips over the brow's own lips, rides straight on for a moment while the line leaves it: Sakura's Blossom
 *  Leap had a rock four and a half metres off the line seventy metres above its lip, on the outside of that
 *  swing, and a rider who popped the kicker above at 35 m/s met it every time. */
const LEAP_RUN_IN = 80;
/** A mogul field throws a sled about and keeps its runners off the snow, so the line through one and for this
 *  far past it has the same room: Frostfang's switchbacks had a field where the line crosses seven metres, and
 *  the careful line came out of it five metres wide into a rock. */
const MOGUL_EXIT = 30;
/** The room either side of the safe line in a kicker's landing, a leap's run-in and through a mogul field. */
const LINE_ROOM = 5.5;
/** The metres from a leap's lip to the end of its section. */
const LEAP_TAIL = LEAP_FACE + LEAP_HOLD + LEAP_EASE;
/** Cliff heights: a mountain's ordinary leaps, its first and its last. */
const CLIFFS: Record<CourseBiome, { first: readonly [number, number]; plain: readonly [number, number]; last: readonly [number, number] }> = {
  alpine: { first: [15, 17], plain: [13.5, 16], last: [18, 21] },
  glacier: { first: [20, 22], plain: [18, 22], last: [24, 25] },
  volcanic: { first: [16, 18], plain: [14, 18], last: [20, 22] },
  blossom: { first: [14, 16], plain: [13.5, 15], last: [16, 19] },
  // The dive into the cloud, the break out under it (the mountain's great leap), and the leap into Firstlight.
  lantern: { first: [18, 20], plain: [22.5, 24.5], last: [19, 21] },
  // (Round 9: the Old Run has no leaps; never read there.)
  oldrun: { first: [15, 17], plain: [13.5, 16], last: [18, 21] },
  // (Round 9: Gullhaven has no leaps; never read there.)
  gullhaven: { first: [15, 17], plain: [13.5, 16], last: [18, 21] },
  // (Round 9: Gablefall has no leaps; never read there.)
  gablefall: { first: [15, 17], plain: [13.5, 16], last: [18, 21] },
};

/** Terraces: the lead to the first lip, the step spacing and the steps' fall. */
const STEP_LEAD = 8;
const STEP_TAIL = 8;
const STEP_RUN = [54, 60] as const;
const STEP_DROP = [2.6, 3.8] as const;
const STEP_FACE = 2.5;
const STEP_KICK = 1;
const STEP_KICK_RUN = 16;

/** A lake's outlet: the natural lip it ends in. */
const OUTLET_DROP = 5;
const OUTLET_KICK = 1.1;
const OUTLET_RUN = 30;
const OUTLET_LAND = 95;

/** Kicker flights at 30 m/s, metres from the lip: small ones, big ones. A real sled lands about a tenth
 *  short of this flat model (it sheds speed on the face and leaves a tick before the lip), so these
 *  aim a tenth long of the 40 to 70 m that is wanted. */
const KICK_V = 30;
const KICK_SMALL = [48, 58] as const;
const KICK_BIG = [58, 68] as const;
/** A landing box runs this far past the flight at 30 m/s, for the sleds that come in faster. */
const KICK_OVERRUN = 1.5;
/** A kicker's flight comes down this close to the safe line at 30 m/s. */
const KICK_TRUE = 3.6;
const G = 9.81;

/** A place, as the first minute promises one by 900 m. */
const PLACES: ReadonlySet<SectionKind> = new Set<SectionKind>(['ravine', 'treerun', 'lake', 'fork', 'street', 'bridge', 'tunnel', 'terraces']);
/** Kinds a kicker may stand on the safe line of. */
const KICK_KINDS: ReadonlySet<SectionKind> = new Set<SectionKind>(['cruise', 'bowl', 'benches', 'split', 'switchbacks', 'chute', 'gully']);
/** Kinds narrow enough that a kicker there must land inside them: a ravine's floor, a fork's channel. */
const KICK_WITHIN: ReadonlySet<SectionKind> = new Set<SectionKind>(['ravine', 'fork']);
/** Open ground is about a quarter of a descent now, so the drops, moguls and vents that used to spread
 *  over all of it gather there. */
const OPEN_GATHER = 2.5;
const KICK_GATHER = 1.7;
/** Open kinds that may carry a mogul field, besides every bowl. */
const MOGUL_KINDS: ReadonlySet<SectionKind> = new Set<SectionKind>(['cruise', 'switchbacks', 'benches', 'gully', 'split']);
/** Where a vent can blow. */
const VENT_KINDS: ReadonlySet<SectionKind> = new Set<SectionKind>(['cruise', 'bowl', 'benches', 'split', 'switchbacks', 'chute', 'gully', 'ravine', 'fork']);
/** Where rails go, and where they go when a stage has too little of that. */
const RAIL_KINDS: ReadonlySet<SectionKind> = new Set<SectionKind>(['street', 'treerun', 'lake']);
const RAIL_SPARE: ReadonlySet<SectionKind> = new Set<SectionKind>(['cruise', 'bowl', 'benches', 'split', 'switchbacks']);
/** A place's own line of lights: its spacing, how far across the room it swings, the swing's length, and
 *  whether a great light sits part way along (one always ends it). */
const PLACE_LINES: Partial<Record<SectionKind, { step: number; amp: number; wave: number; great: boolean }>> = {
  street: { step: 9, amp: 0.55, wave: 64, great: true },
  tunnel: { step: 10, amp: 0.45, wave: 90, great: false },
  bridge: { step: 8, amp: 0.4, wave: 56, great: false },
  lake: { step: 11, amp: 0.7, wave: 100, great: true },
  ravine: { step: 10, amp: 0.5, wave: 76, great: false },
};
/** Where a wall line may run: open sections whose banks are berms. */
const WALL_KINDS: ReadonlySet<SectionKind> = new Set<SectionKind>(['cruise', 'bowl', 'benches', 'switchbacks', 'gully', 'chute']);
const RAIL_LAST: ReadonlySet<SectionKind> = new Set<SectionKind>(['bridge', 'ravine', 'tunnel', 'fork', 'chute', 'gully']);
/** Pads an act out when its beats cannot fill the stage. */
const FILLERS: readonly SectionKind[] = ['cruise', 'bowl', 'chute'];
/** The plain kinds a stage drops first when it is too long for its room (round 8's thresholds). */
const GIVE_WAY: ReadonlySet<SectionKind> = new Set<SectionKind>(['cruise', 'bowl', 'chute', 'gully', 'switchbacks', 'benches', 'split']);

/** Two sections may not meet like this. */
function legalPair(a: SectionKind, b: SectionKind): boolean {
  if (a === b) return false;
  // A lip's flights come down in what follows: it needs room, and a roof over them is out.
  if (a === 'lake' && (b === 'tunnel' || b === 'bridge' || b === 'ravine' || b === 'street' || b === 'treerun')) return false;
  if (a === 'terraces' && (b === 'tunnel' || b === 'bridge' || b === 'ravine')) return false;
  if (a === 'benches' && b === 'tunnel') return false;
  if (a === 'leap' && (b === 'bridge' || b === 'tunnel' || b === 'lake')) return false;
  if (b === 'leap' && (a === 'terraces' || a === 'lake' || a === 'bridge')) return false;
  return true;
}

/** One chapter of a mountain's descent: a name and its beats in order. Beats in one block trade places
 *  by seed; 'a|b' picks one of two. */
interface Act {
  name: string;
  blocks: readonly (readonly string[])[];
}

/** The mountains' descents, three acts each: every act fits its stage as written, and the opening
 *  (start, run-in, first leap) comes before the first. Daily seeds deal their biome's acts in any order. */
const SCRIPTS: Record<CourseBiome, readonly [Act, Act, Act]> = {
  alpine: [
    { name: 'Timberline Glades', blocks: [['treerun'], ['fork']] },
    { name: 'Mirror Lake', blocks: [['chute|gully'], ['lake'], ['bowl|cruise'], ['treerun'], ['leap'], ['benches']] },
    { name: 'Old Town Run', blocks: [['fork|split'], ['bridge'], ['street'], ['chute'], ['leap']] },
  ],
  glacier: [
    { name: 'Serac Gate', blocks: [['ravine'], ['bridge'], ['street']] },
    { name: 'The Crevasse Fields', blocks: [['chute'], ['leap'], ['ravine'], ['bridge'], ['fork']] },
    { name: 'The Fang', blocks: [['switchbacks|bowl'], ['tunnel'], ['bridge'], ['chute'], ['leap']] },
  ],
  volcanic: [
    { name: 'Cinder Gate', blocks: [['ravine'], ['tunnel']] },
    { name: 'Ash Caldera', blocks: [['chute'], ['bridge'], ['fork'], ['leap'], ['ravine']] },
    { name: 'Basalt Halls', blocks: [['fork|bowl'], ['tunnel'], ['bridge'], ['street'], ['leap']] },
  ],
  blossom: [
    { name: 'Petal Steps', blocks: [['terraces'], ['street']] },
    { name: 'The Thousand Torii', blocks: [['chute'], ['tunnel'], ['bridge'], ['fork'], ['leap']] },
    { name: 'Temple Town', blocks: [['benches'], ['terraces'], ['cruise|fork'], ['leap'], ['street']] },
  ],
  // Lanternfall (ART.md 15). The opening's own leap is the dive off the Crown into the cloud; the Cloud Sea is a
  // slot of rock and a run of S-bends ridden blind; the second stage opens on the break, the great leap out
  // under the deck, lands beside the river of lights (a fork: its ice strip is the river), and runs down the
  // Lamp Road (an avenue street between rows of stone lamps), over an arched bridge and through a grove of
  // standing lamps; Firstlight is benches into the town, its bridge, its street, a chute and the leap home.
  lantern: [
    { name: 'The Cloud Sea', blocks: [['ravine'], ['switchbacks']] },
    { name: 'The Lamp Road', blocks: [['leap'], ['fork'], ['street'], ['bridge'], ['treerun'], ['bowl']] },
    { name: 'Firstlight', blocks: [['benches'], ['bridge'], ['street'], ['chute'], ['leap']] },
  ],
  // The Old Run (round 9): its acts' names; its kit (oldrun.ts) lays their ground, not these blocks.
  oldrun: [
    { name: 'The Hotel Straights', blocks: [['track']] },
    { name: 'The Labyrinth', blocks: [['labyrinth']] },
    { name: 'The Horseshoe', blocks: [['track']] },
  ],
  // Gullhaven (round 9): its acts' names; its kit (gullhaven.ts) lays their ground, not these blocks.
  gullhaven: [
    { name: 'The Cape', blocks: [['cliffpath']] },
    { name: 'The Geos', blocks: [['geo']] },
    { name: 'The Harbour Road', blocks: [['cliffpath']] },
  ],
  // Gablefall (round 9): its acts' names; its kit (gablefall.ts) lays their ground, not these blocks.
  gablefall: [
    { name: 'Church Hill', blocks: [['rooftops']] },
    { name: 'The Market', blocks: [['rooftops']] },
    { name: 'The Water Stairs', blocks: [['rooftops']] },
  ],
};

/** What each mountain promises to hold, on every seed. */
const SIGNATURES: Record<CourseBiome, readonly SectionKind[]> = {
  alpine: ['treerun', 'lake', 'street', 'fork'],
  glacier: ['ravine', 'bridge', 'fork'],
  volcanic: ['ravine', 'tunnel', 'bridge', 'fork'],
  blossom: ['terraces', 'tunnel', 'street', 'fork'],
  lantern: ['ravine', 'fork', 'street', 'bridge'],
  oldrun: [],
  gullhaven: [],
  gablefall: [],
};

/** Lanternfall's avenues: a street there stands between two rows of stone lamps, a pair every LAMP_STEP metres,
 *  each LAMP_GAP clear of the room every obstacle leaves beside the safe lane (so the fairness test holds). The
 *  Lamp Road's are what the kindle set piece lights (moments.ts). */
export const LAMP_STEP = 20;
/** (From the street's first metre: the rows begin half way through its blend, as the houses close in.) */
const LAMP_LEAD = 44;
const LAMP_TAIL = 16;
const LAMP_R = 0.6;
const LAMP_GAP = 0.3;

const ROLLER_WAVE = 80;
/** (Where the corridor's middle starts to fill up, and the run-in's light line, are the layout's: FIVE above.) */
/** A sky gate's ring: how far past the lip it hangs, the pop it is set for, and its radius. */
const GATE_REACH = 22;
const GATE_CHARGE = 0.7;
const GATE_R = 2.4;
/** A boosted pop's lift at full charge (sim.ts pop(): (3 + 2.6) x 1.3 on a kicker's top). */
const POP_BASE = 3;
const POP_CHARGE = 2.6;
const POP_RAMP = 1.3;

export interface Section {
  kind: SectionKind;
  z0: number;
  z1: number;
  /** The side the safe line takes in a split or a fork (+1 right, -1 left). */
  side: 1 | -1;
  /** Slope-weighted descent from z = 0 to z0, in units of the mountain's slope. */
  drop0: number;
  /** The centre line's bend phase at z0 (the integral of 1 / (300 x wave)). */
  phase0: number;
  /** Metres the ledges above z0 have taken the ground down by. */
  fall0: number;
  /** Metres its shape takes to come in: its body starts at z0 + blend. */
  blend: number;
  /** This section's own numbers (its kind's, with the seed's choice of width and gradient). */
  shape: SectionShape;
  /** A stage line's threshold (round 8): a charm gate stands on it. */
  gate?: true;
  /** The ledges inside it, in order. */
  ledges: readonly Ledge[];
  prev: Section | null;
}

/** A blended shape at one z, written into by Course.shapeAt. */
export type ShapeAt = SectionShape;

/** Rounded min and max: within k of each other they blend along a parabola (no corner). */
function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
}
function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

/** The last two z values a z-only function was asked for, and its answers (most recent first). */
interface Memo {
  a: number;
  va: number;
  b: number;
  vb: number;
}

/** Metres under the plain slope at z, for a ledge (negative: the brow stands over it). */
function ledgeSink(l: Ledge, z: number): number {
  const up = z - (l.z - l.kickLen);
  if (up <= 0) return 0;
  if (z < l.z) {
    const t = up / l.kickLen;
    return -l.kick * t * t;
  }
  if (z < l.foot) {
    const t = (z - l.z) / (l.foot - l.z);
    return -l.kick + (l.kick + l.sink) * t * t * (3 - 2 * t);
  }
  if (l.faceHold <= 0) return l.sink;
  const u = z - l.foot;
  const a = l.face0 - l.grade;
  const c = l.faceBend;
  if (u <= l.faceEnd) return l.sink + a * u + c * u * u;
  const e = a + 2 * c * l.faceEnd;
  const m = l.sink + a * l.faceEnd + c * l.faceEnd * l.faceEnd;
  if (u <= l.faceHold) return m + e * (u - l.faceEnd);
  const n = m + e * (l.faceHold - l.faceEnd);
  const t = (u - l.faceHold) / l.faceEase;
  if (t >= 1) return n + 0.5 * e * l.faceEase;
  return n + e * l.faceEase * (t - t * t * t + 0.5 * t * t * t * t);
}

/** The bank past the edge, with a section's wall and fall on it. */
function edgeRise(e: number, sh: SectionShape): number {
  let h = bank(e);
  if (sh.wall > 0) h += sh.wall * smoothstep(WALL_FOOT, WALL_TOP, e);
  if (sh.fall > 0) {
    const k = sh.fall >= FALL_FULL ? 1 : sh.fall / FALL_FULL;
    h = h * (1 - k) - sh.fall * smoothstep(FALL_LIP, FALL_RUN, e);
  }
  return h;
}

/** A stretch of z. */
export interface Band {
  z0: number;
  z1: number;
  /** A clear band a vent may still stand in. */
  vents?: boolean;
}

/** An authored kicker on the safe line, before it is built. */
interface Kick {
  z: number;
  big: boolean;
  /** Metres of flight at 30 m/s. */
  flight: number;
}

/** An obstacle on the fork's risk line. */
interface Risk {
  z: number;
  off: number;
  tall: boolean;
}

/** What the script puts where, all of it worked out before the first chunk. */
interface Plan {
  ledges: Ledge[];
  leaps: Ledge[];
  kicks: Kick[];
  rails: Rail[];
  risks: Risk[];
  /** Nothing stands across the corridor here. */
  clear: Band[];
  /** Nothing launches here: lips and their landings, tunnels and the run up to them, streets, bridges. */
  busy: Band[];
  /** Narrow places where nothing scattered but a vent goes: ravines, tree runs, forks. */
  narrow: Band[];
  /** The line's own kickers and flights: scattered drops and moguls keep out, off-line kickers need not. */
  flights: Band[];
  /** Authored mogul fields: every bowl has one, where nothing lands on it. */
  fields: Band[];
}

const slopeOf = (s: SectionShape): number => s.slope;
const freqOf = (s: SectionShape): number => 1 / (300 * s.wave);

/** A section before it is laid. */
interface Beat {
  kind: SectionKind;
  len: number;
  blend: number;
  /** A stage line's threshold (round 8): the calm, wide ground a charm gate stands on. */
  gate?: true;
}

/** (The threshold at every stage line, THRESHOLD_BEFORE to THRESHOLD_HW, lives in courseparts.ts.) What may not come
 *  before a threshold: a flight lands in what follows a leap, a terrace or a lake's outlet. */
const NOT_BEFORE_GATE: ReadonlySet<SectionKind> = new Set<SectionKind>(['terraces', 'lake', 'cruise']);

export class Course {
  readonly seed: number;
  readonly params: MountainParams;
  private readonly sC: number;
  private readonly sW: number;
  private readonly sS: number;
  private readonly sY: number;
  private readonly sR: number;
  private zoneCache = new Map<number, Zones>();
  private featureCache = new Map<number, Zones>();
  private chunkCache = new Map<number, Chunk>();
  private readonly sections: Section[] = [];
  private lastSection = 0;
  private readonly plan: Plan = { ledges: [], leaps: [], kicks: [], rails: [], risks: [], clear: [], busy: [], narrow: [], flights: [], fields: [] };
  private readonly shapeA: ShapeAt = { ...SHAPES.cruise };
  private readonly shapeB: ShapeAt = { ...SHAPES.cruise };
  // Two-entry memos for the z-only functions: the terrain asks for a whole row of x at one z (and its
  // slope at z + 0.25), and ground(), edgeExcess() and safeX() each ask again, so most calls repeat.
  // shapeAt has two entries too: ground() reads it on every call, and the terrain's rows alternate
  // between z and z + 0.25. Each entry remembers the section whose body it holds as it stands, so the
  // next z in that body costs no copying at all.
  private shapeZA = NaN;
  private shapeZB = NaN;
  private shapeBodyA: Section | null = null;
  private shapeBodyB: Section | null = null;
  private shapeNextA = true;
  private readonly mcenterX: Memo = { a: NaN, va: 0, b: NaN, vb: 0 };
  private readonly mhalfWidth: Memo = { a: NaN, va: 0, b: NaN, vb: 0 };
  private readonly msafeX: Memo = { a: NaN, va: 0, b: NaN, vb: 0 };
  private readonly mbaseY: Memo = { a: NaN, va: 0, b: NaN, vb: 0 };

  /** The descent this course is laid as (round 9): the five's, or a new mountain's own. */
  readonly layout: Layout;
  /** A new mountain's own ground (kit.ts), or null: the five, every Daily and every Cup. */
  readonly kit: Kit | null;
  /** Which of the kit's hooks it has, read once here, so the five's paths test a boolean and nothing else. */
  private readonly ownCentre: boolean;
  private readonly ownWidth: boolean;
  private readonly ownGround: boolean;
  private readonly ownSurface: boolean;
  /** Air that lifts a sled somewhere on this course (the sim's lift, kit.ts). */
  readonly hasLift: boolean;
  /** Ground on two levels, a street between rows of roofs (Gablefall's; the sim's levelHold, kit.ts street). */
  readonly hasLevels: boolean;

  /** The short first run's course: the plain one with the great ramp on it (GREAT_RAMP). */
  readonly starter: boolean;

  /** The core ride's course (core.ts): a great ramp on each of the five, and more light up its walls. */
  readonly core: boolean;

  /** The big walls' course (pipes.ts, DECISIONS 507): the core ride's, its bends and their walls laid over it. */
  readonly big: boolean;

  /** The Ghost Tracks' course (ghosttracks.ts, DECISIONS 516): the big walls', each stage of the five but the last ended on
   *  one, and two packed tracks down it. Its safe line is the wide track. */
  readonly tracked: boolean;

  constructor(seed: number, starter = false, core: CourseRules = false) {
    this.seed = seed >>> 0;
    this.core = core !== false;
    this.big = core === 2 || core === 3;
    this.tracked = core === 3;
    this.starter = starter;
    this.params = paramsForSeed(this.seed);
    this.layout = LAYOUTS[this.params.biome];
    this.kit = KITS[this.params.biome] ?? null;
    this.ownCentre = this.kit?.centre !== undefined;
    this.ownWidth = this.kit?.halfWidth !== undefined;
    this.ownGround = this.kit?.ground !== undefined;
    this.ownSurface = this.kit?.surface !== undefined;
    this.hasLift = this.kit?.lift !== undefined;
    this.hasLevels = this.kit?.street !== undefined;
    this.sC = hash32(this.seed, 1);
    this.sW = hash32(this.seed, 2);
    this.sS = hash32(this.seed, 3);
    this.sY = hash32(this.seed, 4);
    this.sR = hash32(this.seed, 5);
  }

  /** The look the course is drawn and scored with: one of the four (mountains.ts LOOK). */
  get biome(): BiomeId {
    return lookOf(this.params.biome);
  }

  /** What the course is built as: the four, or Lanternfall's own ground. */
  get trueBiome(): CourseBiome {
    return this.params.biome;
  }

  /** Lanternfall's cloud sea, for whoever draws it: from the lip of the dive off the Crown to the lip of the
   *  break out under the deck. Null on every other mountain. Presentation only: the sim never reads it. */
  get cloud(): { z0: number; z1: number } | null {
    if (this.params.biome !== 'lantern') return null;
    const l = this.leaps;
    return l.length >= 2 ? { z0: l[0].z, z1: l[1].z } : null;
  }

  private stageList: Stage[] | null = null;
  /** The big walls the five's first two stages end on (the Ghost Tracks' course; none on any other). */
  private stageWalls: readonly Pipe[] = [];

  /** The acts of this seed's descent, in order. A named mountain rides them as written; a daily deals
   *  its biome's three in the seed's order. */
  /** The deal compose fell back to, when the seed's own would not fit. */
  private dealt: readonly number[] | null = null;

  private actOrder(): readonly number[] {
    if (this.dealt) return this.dealt;
    const order = [0, 1, 2];
    if (isNamedSeed(this.seed)) return order;
    const rng = new Rng(hash32(this.seed, 0xac75));
    for (let i = order.length - 1; i > 0; i--) {
      const j = rng.int(0, i);
      const t = order[i];
      order[i] = order[j];
      order[j] = t;
    }
    return order;
  }

  /** The descent's stages, in order. */
  get stages(): readonly Stage[] {
    if (!this.stageList) {
      // The stages are named by the deal the descent was built on, so that comes first.
      if (this.sections.length === 0) this.section(0);
      const list: Stage[] = [];
      const acts = this.actOrder();
      let z = 0;
      let to = 0;
      this.layout.stages.forEach((len, index) => {
        to += len;
        // (The Ghost Tracks' course: a stage of the five ends where its last wall does.)
        const z1 = this.stageWalls[index]?.z1 ?? to;
        list.push({ index, name: SCRIPTS[this.params.biome][acts[index]].name, z0: z, z1 });
        z = z1;
      });
      this.stageList = list;
    }
    return this.stageList;
  }

  /** The finish line. */
  get finishZ(): number {
    const st = this.stages;
    return st[st.length - 1].z1;
  }

  /** The easy ground past the finish line (round 9: the course's own; RUN_OUT on the five). */
  get runOut(): number {
    return this.layout.runOut;
  }

  /** The stage that holds z (past the finish, the last). */
  stageAt(z: number): Stage {
    const st = this.stages;
    for (const s of st) if (z < s.z1) return s;
    return st[st.length - 1];
  }

  /** Metres past the corridor's edge at which something solid stands: the treeline by default, much
   *  nearer in a ravine, on a bridge or along a street. A sled is turned back there, never crashed. */
  edgeLimit(z: number): number {
    return this.shapeAt(z).limit;
  }

  /** Every ledge on the descent in order: leaps' cliffs, terrace steps and lake outlets. */
  get ledges(): readonly Ledge[] {
    this.section(0);
    return this.plan.ledges;
  }

  /** The great ramp, or null on every course but a short first run's. */
  get greatRamp(): Ramp | null {
    const k = this.greatKick;
    if (!k) return null;
    return this.zones(Math.floor(k.z / CHUNK_LEN)).ramps.find((r) => r.online && r.h === GREAT_RAMP.h) ?? null;
  }

  /** The kicker the great ramp stands in for, the line's first, on a short first run and on every run of the five with
   *  the core ride: the open bowl every one of them starts down. Null on a new mountain, whose own ground does the
   *  throwing. (The core ride: a rail standing on its run-in or under its flight is taken away.) */
  private get greatKick(): Kick | null {
    if (this.great !== undefined) return this.great;
    const k = this.starter || (this.core && this.kit === null) ? (this.kicks[0] ?? null) : null;
    this.great = k;
    if (k && this.core) this.plan.rails = this.plan.rails.filter((r) => r.z1 < k.z - GREAT_RAMP.before || r.z0 > k.z + GREAT_RAMP.clear);
    return k;
  }

  private great: Kick | null | undefined = undefined;

  /** The kickers on the line, where the two tracks meet (ghosttracks.ts). */
  get lineKicks(): readonly { z: number; big: boolean; flight: number }[] {
    this.section(0);
    return this.plan.kicks;
  }

  /** The tracks packed down this course, or null on every course but the Ghost Tracks'. */
  get tracks(): TrackPlan | null {
    if (!this.tracked) return null;
    this.section(0);
    return this.trackPlan;
  }

  private trackPlan: TrackPlan | null = null;

  /** The last thing laid: the tracks, by everything else on the line. From here the safe line is the wide one. */
  private layTracks(): void {
    this.stageList = null;
    this.trackPlan = new TrackPlan(this);
    this.msafeX.a = this.msafeX.b = NaN;
  }

  private get kicks(): readonly Kick[] {
    this.section(0);
    return this.plan.kicks;
  }

  /** The leaps: the renderer dresses their lips. */
  get leaps(): readonly Ledge[] {
    this.section(0);
    return this.plan.leaps;
  }

  /** 0 at the top, 1 once the ramp distance is reached. It eases in: the first kilometre stays
   *  close to the start's open corridor, and most of the climb comes in the middle of the ramp. */
  difficulty(z: number): number {
    const t = clamp((z - START_CLEAR_Z) / (this.params.rampDistance - START_CLEAR_Z), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /** The section that holds z (z < 0 reads as the first). */
  section(z: number): Section {
    const list = this.sections;
    if (list.length === 0) this.lay();
    while (list[list.length - 1].z1 <= z) this.pushSection(this.layout.finish, 400, 40);
    let i = this.lastSection;
    if (i >= list.length) i = list.length - 1;
    while (i > 0 && list[i].z0 > z) i--;
    while (list[i].z1 <= z) i++;
    this.lastSection = i;
    return list[i];
  }

  private nominalGrade(kind: SectionKind): number {
    const g = GRADE[kind];
    return g ? (g[0] + g[1]) / 2 : SHAPES[kind].slope * this.params.slope;
  }

  /** A section's blend after the kind before it: a slope that steepens takes long enough to stay a roll
   *  rather than a crest. */
  private blendOf(kind: SectionKind, prev: SectionKind | null): number {
    if (!prev) return BLEND[kind];
    const rise = this.nominalGrade(kind) - this.nominalGrade(prev);
    return Math.max(BLEND[kind], Math.ceil((1.5 * rise) / CREST_LIMIT));
  }

  /** The least and the most a run of kinds can take, in metres. */
  private reach(list: readonly SectionKind[], before: SectionKind): { lo: number; hi: number } {
    let lo = 0;
    let hi = 0;
    let prev: SectionKind = before;
    for (const k of list) {
      const b = this.blendOf(k, prev);
      lo += b + BODY[k][0];
      hi += b + BODY[k][1];
      prev = k;
    }
    return { lo, hi };
  }

  /** The script's beats for one act, its alternatives picked and its blocks' beats shuffled. */
  private drawAct(act: Act, rng: Rng | null): SectionKind[] {
    const out: SectionKind[] = [];
    for (const block of act.blocks) {
      const beats = block.map((b) => {
        const opts = b.split('|') as SectionKind[];
        return rng ? rng.pick(opts) : opts[0];
      });
      for (let i = beats.length - 1; rng && i > 0; i--) {
        const j = rng.int(0, i);
        const t = beats[i];
        beats[i] = beats[j];
        beats[j] = t;
      }
      out.push(...beats);
    }
    return out;
  }

  /** The first minute, the same on every mountain: the start ramp, a wide run-in, a short lead and the
   *  first leap, whose lip falls between 590 and 670 m. */
  private opening(rng: Rng): Beat[] {
    const leapBlend = this.blendOf('leap', 'cruise');
    return [
      { kind: 'start', len: 120, blend: BLEND.start },
      { kind: 'bowl', len: rng.range(240, 270), blend: this.blendOf('bowl', 'start') },
      { kind: 'cruise', len: rng.range(120, 150), blend: this.blendOf('cruise', 'bowl') },
      { kind: 'leap', len: leapBlend + rng.range(12, 30) + LEAP_TAIL, blend: leapBlend },
    ];
  }

  /** Whether the i-th beat of a stage's list is a named mountain's set piece: its kind, the nth of that kind down the
   *  descent (moments.ts AUTHORED). */
  private isSetPiece(k: SectionKind, laid: readonly Beat[], list: readonly SectionKind[], i: number): boolean {
    const nth = laid.filter((b) => b.kind === k).length + list.slice(0, i).filter((q) => q === k).length;
    return setPieceKinds(this.seed, true).some((s) => s === `${k}:${nth}`);
  }

  /** As stretch, with the beats `fixed` marks held at the top of their range when the rest can still fill the total. The
   *  draw is the same either way, so a stage with no such kind is laid exactly as stretch lays it. */
  private stretchKeeping(list: readonly SectionKind[], spans: readonly (readonly [number, number])[], total: number, rng: Rng, fixed: readonly boolean[]): number[] {
    void list;
    if (!fixed.some((f) => f)) return this.stretch(spans, total, rng);
    const rest = spans.filter((_, i) => !fixed[i]);
    const restLo = rest.reduce((sum, [a]) => sum + a, 0);
    const restHi = rest.reduce((sum, [, b]) => sum + b, 0);
    // Each held beat as long as it can be while the rest can still fill what is left.
    let room = total - restLo;
    const held = spans.map(([lo, hi], i) => {
      if (!fixed[i]) return 0;
      const len = Math.max(lo, Math.min(hi, room - spans.reduce((sum, [l], j) => sum + (fixed[j] && j > i ? l : 0), 0)));
      room -= len;
      return len;
    });
    const left = total - held.reduce((a, b) => a + b, 0);
    if (!rest.length || left < restLo - 1e-6 || left > restHi + 1e-6) return this.stretch(spans, total, rng);
    const drawn = this.stretch(rest, left, rng);
    let j = 0;
    return spans.map((_, i) => (fixed[i] ? held[i] : drawn[j++]));
  }

  /** Every length in its range, summing to total: drawn free, then drawn in toward whichever end fits. */
  private stretch(spans: readonly (readonly [number, number])[], total: number, rng: Rng): number[] {
    const at = spans.map(() => rng.next());
    const value = (u: number[]): number => spans.reduce((sum, [lo, hi], i) => sum + lo + (hi - lo) * u[i], 0);
    const least = value(spans.map(() => 0));
    const most = value(spans.map(() => 1));
    const now = value(at);
    const fit = now > total ? at.map((u) => (u * (total - least)) / (now - least)) : at.map((u) => 1 - ((1 - u) * (most - total)) / (most - now));
    return spans.map(([lo, hi], i) => lo + (hi - lo) * fit[i]);
  }

  /** Pours a descent's acts into its stages. An act that overflows its stage hands its last beats on and
   *  one that falls short takes the next stage's first, or a filler. Null if the result breaks a rule. */
  private pour(acts: SectionKind[][], rng: Rng): Beat[] | null {
    const beats = this.opening(rng);
    const openLen = beats.reduce((sum, b) => sum + b.len, 0);
    // (Round 8: each stage line's threshold takes its metres from the stages either side of the line: from the stage
    // above THRESHOLD_BEFORE to THRESHOLD_BEFORE_MAX, from the stage below THRESHOLD_AFTER_MIN to THRESHOLD_AFTER,
    // whatever lets each stage's own beats fill the rest exactly.)
    const L = this.layout;
    const room = [L.stages[0] - openLen, L.stages[1], L.stages[2] - L.square];
    let threshold: Beat | null = null;
    const slots = acts.map((a) => a.slice());
    // The first place past the first leap comes up to meet it, and what it leaves behind must still meet.
    const open = slots[0];
    const first = open.findIndex((k, i) => {
      if (!PLACES.has(k) || !legalPair('leap', k)) return false;
      if (i > 0 && !legalPair(k, open[0])) return false;
      return i === 0 || i + 1 >= open.length || i === 1 || legalPair(open[i - 1], open[i + 1]);
    });
    if (first < 0) return null;
    open.unshift(open.splice(first, 1)[0]);
    const must = SIGNATURES[this.params.biome];
    // (What a named mountain's set pieces stand in never gives way: round 8's thresholds made the stages tighter.)
    const sets = setPieceKinds(this.seed);
    const keep = [...must, ...sets];
    let before: SectionKind = 'leap';
    for (let n = 0; n < slots.length; n++) {
      const list = slots[n];
      const gated = n < slots.length - 1;
      const capMax = room[n] - (gated ? THRESHOLD_BEFORE : 0) - (n > 0 ? THRESHOLD_AFTER_MIN : 0);
      const capMin = room[n] - (gated ? THRESHOLD_BEFORE_MAX : 0) - (n > 0 ? THRESHOLD_AFTER : 0);
      const cap = capMax;
      while (this.reach(list, before).lo > cap) {
        // (Round 8: the thresholds take 360 m from the stages. A filler gives way before a place is handed on to
        // the next stage, so each stage keeps its places and its set piece.)
        const give = this.spareFiller(list, before, keep, capMin, gated);
        if (give >= 0) {
          list.splice(give, 1);
          continue;
        }
        if (n < slots.length - 1) {
          const k = list.pop();
          if (k === undefined) return null;
          slots[n + 1].unshift(k);
          continue;
        }
        // Nowhere left to hand it on: the last beat nothing promises goes, so long as what it stood between
        // may meet.
        let spare = list.length - 1;
        const free = (i: number): boolean => {
          if (list[i] === 'leap' || keep.includes(list[i])) return false;
          const a = i > 0 ? list[i - 1] : before;
          return i + 1 >= list.length || legalPair(a, list[i + 1]);
        };
        while (spare >= 0 && !free(spare)) spare--;
        if (spare < 0) return null;
        list.splice(spare, 1);
      }
      while (this.reach(list, before).hi < capMin) {
        const last = list.length > 0 ? list[list.length - 1] : before;
        const next = n < slots.length - 1 ? slots[n + 1].shift() : undefined;
        // (Before a threshold, which is itself plain corridor, a filler that is not.)
        const k = next ?? FILLERS.find((c) => legalPair(last, c) && (n === slots.length - 1 || !NOT_BEFORE_GATE.has(c)));
        if (k === undefined) return null;
        list.push(k);
      }
      const r = this.reach(list, before);
      if (r.lo > capMax || r.hi < capMin || list.length === 0) return null;
      // (The longest the stage's beats reach, up to its room: the threshold above the line takes what is left.)
      const fill = r.hi < capMax ? r.hi : capMax;
      let prev: SectionKind = before;
      const spans = list.map((k) => {
        const b = this.blendOf(k, prev);
        prev = k;
        return [b + BODY[k][0], b + BODY[k][1]] as const;
      });
      // (Round 8: a named mountain's set-piece places keep their full length where the stage has the room, so the
      // thresholds' metres come out of the beats around them: a street of bells cut short holds a bell fewer.)
      const lens = this.stretchKeeping(list, spans, fill, rng, list.map((k, i) => this.isSetPiece(k, beats, list, i)));
      prev = before;
      list.forEach((k, i) => {
        beats.push({ kind: k, len: lens[i], blend: this.blendOf(k, prev) });
        prev = k;
      });
      before = prev;
      // What is left of the stage's room goes to the thresholds: the one above it as much below the line as it can
      // take, the one below it the rest above its line.
      let left = room[n] - fill;
      if (threshold) {
        const after = Math.max(THRESHOLD_AFTER_MIN, Math.min(THRESHOLD_AFTER, gated ? left - THRESHOLD_BEFORE : left));
        threshold.len += after;
        left -= after;
      }
      if (gated) {
        if (NOT_BEFORE_GATE.has(prev)) return null;
        threshold = { kind: L.threshold, len: left, blend: this.blendOf(L.threshold, prev), gate: true };
        beats.push(threshold);
        before = L.threshold;
      }
    }
    beats.push({ kind: L.finish, len: L.square + L.runOut, blend: this.blendOf(L.finish, before) });
    for (let i = 1; i < beats.length; i++) if (!legalPair(beats[i - 1].kind, beats[i].kind)) return null;
    for (const k of must) if (!beats.some((b) => b.kind === k)) return null;
    return beats;
  }

  /** The last plain beat in a stage's list that can go (a filler, nothing the mountain promises), where what it stood
   *  between may meet; -1 for none. */
  private spareFiller(list: readonly SectionKind[], before: SectionKind, must: readonly SectionKind[], cap: number, gated: boolean): number {
    // (Only one whose going still leaves the stage room enough to fill: the stage is never left short of it.)
    for (let i = list.length - 1; i >= 0; i--) {
      const k = list[i];
      if (!GIVE_WAY.has(k) || must.includes(k) || list.length <= 1) continue;
      const a = i > 0 ? list[i - 1] : before;
      if (i + 1 < list.length && !legalPair(a, list[i + 1])) continue;
      // (Nor one that leaves a flight's landing, or plain corridor, against the threshold.)
      if (gated && i === list.length - 1 && NOT_BEFORE_GATE.has(a)) continue;
      if (this.reach([...list.slice(0, i), ...list.slice(i + 1)], before).hi >= cap) return i;
    }
    return -1;
  }

  /** The seed's descent: the script's order, tried until it meets every rule. The authored order always does. */
  private compose(): Beat[] {
    const script = SCRIPTS[this.params.biome];
    const order = this.actOrder();
    const rng = new Rng(hash32(this.seed, 0x5c71));
    for (let tries = 0; tries < 48; tries++) {
      const seq = this.pour(
        order.map((a) => this.drawAct(script[a], rng)),
        rng,
      );
      if (seq) return seq;
    }
    // This deal of the acts will not fit: the others, then the script as written. Every seed must have a
    // descent: a Daily Mountain that cannot build is a mountain that cannot load.
    const deals = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    for (const deal of deals) {
      for (let tries = 0; tries < 24; tries++) {
        const seq = this.pour(
          deal.map((a) => this.drawAct(script[a], rng)),
          rng,
        );
        if (seq) {
          this.dealt = deal;
          return seq;
        }
      }
    }
    const authored = this.pour(
      script.map((a) => this.drawAct(a, null)),
      rng,
    );
    if (!authored) throw new Error(`no descent for seed ${this.seed}`);
    return authored;
  }

  /** Lays the whole descent out at once, a pure function of the seed: sections first, then what stands
   *  on them. */
  private lay(): void {
    // (Round 9: a new mountain lays its own descent, kit.ts.)
    const kit = this.kit;
    if (kit) {
      const plan: KitPlan = { clear: this.plan.clear, busy: this.plan.busy, narrow: this.plan.narrow };
      kit.compose(this, new Rng(hash32(this.seed, 0x5c71)), (k, prev) => this.blendOf(k, prev)).forEach((b, i) => {
        const sec = this.pushSection(b.kind, b.len, b.blend, b.gate === true);
        kit.lay(this, sec, new Rng(hash32(this.seed, i, 0xed6e)), plan);
        this.layBands(sec);
      });
      this.layKicks();
      this.layFields();
      this.layRails();
      if (this.tracked) this.layTracks();
      return;
    }
    const beats = this.compose();
    let leapsLeft = beats.filter((b) => b.kind === 'leap').length;
    let leapNo = 0;
    beats.forEach((b, i) => {
      const sec = this.pushSection(b.kind, b.len, b.blend, b.gate === true);
      const rng = new Rng(hash32(this.seed, i, 0xed6e));
      // The run-in is wide, but a first run's line through it is calm.
      if (i === 1) sec.shape.reach *= 0.4;
      if (b.kind === 'leap') {
        leapsLeft--;
        this.layLeap(sec, rng, leapNo === 0 ? 'first' : leapsLeft === 0 ? 'last' : 'plain');
        leapNo++;
      } else if (b.kind === 'terraces') this.layTerraces(sec, rng);
      else if (b.kind === 'lake') this.layOutlet(sec, rng);
      else if (b.kind === 'fork') this.layFork(sec, rng);
      this.layBands(sec);
    });
    this.layKicks();
    this.layFields();
    this.layRails();
    if (this.big) this.layPipes();
    if (this.tracked) this.layTracks();
  }

  /** Sections are made in order, each from its own hash. */
  private pushSection(kind: SectionKind, len: number, blend: number, gate = false): Section {
    const list = this.sections;
    const i = list.length;
    const prev = i > 0 ? list[i - 1] : null;
    const rng = new Rng(hash32(this.seed, i, 0x5ec7));
    // (A threshold: the plain corridor, bare, calm, and wide enough for three arches.)
    const shape = gate ? { ...SHAPES[kind], obstacles: 0, kickers: 0, moguls: 0, drops: 0, wander: 0.25, span: 0.25 } : { ...SHAPES[kind] };
    const grade = GRADE[kind];
    if (grade) shape.slope = rng.range(grade[0], grade[1]) / this.params.slope;
    if (this.core && !this.kit && !gate && prev) shape.wave *= BEND[kind] ?? 1;
    const width = WIDTH[kind];
    if (width) shape.width = rng.range(width[0], width[1]);
    const z0 = prev ? prev.z1 : 0;
    const side = rng.chance(0.5) ? 1 : -1;
    // The width this section mostly has: what the safe line's reach and shift are measured against.
    const plain = lerp(this.params.halfWidthStart, this.params.halfWidthEnd, this.difficulty(z0 + len / 2)) * (1 - shape.pin);
    if (gate && plain + shape.width < this.layout.thresholdHW) shape.width = this.layout.thresholdHW - plain;
    const wide = plain + shape.width;
    shape.reach = Math.max(0, wide - 4.2) * 0.8 * shape.span;
    shape.shift = shape.split * wide * side;
    const drop0 = prev ? prev.drop0 + this.sectionInt(prev, prev.z1 - prev.z0, slopeOf) : 0;
    const phase0 = prev ? prev.phase0 + this.sectionInt(prev, prev.z1 - prev.z0, freqOf) : 0;
    const fall0 = prev ? prev.ledges.reduce((sum, l) => sum + l.total, prev.fall0) : 0;
    const sec: Section = { kind, z0, z1: z0 + len, side, drop0, phase0, fall0, blend, shape, ledges: [], prev, ...(gate ? { gate: true as const } : {}) };
    list.push(sec);
    return sec;
  }

  private addLedge(sec: Section, l: Omit<Ledge, 'total'>): void {
    const ledge: Ledge = { ...l, total: 0 };
    ledge.total = ledgeSink(ledge, l.foot + l.faceHold + l.faceEase + 1);
    (sec.ledges as Ledge[]).push(ledge);
    this.plan.ledges.push(ledge);
    if (ledge.kind === 'leap') this.plan.leaps.push(ledge);
  }

  /** A leap: a brow, a cliff, and a landing face that keeps steepening under the falling sled. The face
   *  starts gentle and ends at FACE_TOP, so a slow sled comes down on it early and a fast one far down,
   *  each on ground falling away nearly as fast as it is. A higher cliff starts it gentler. */
  private layLeap(sec: Section, rng: Rng, which: 'first' | 'plain' | 'last'): void {
    const grade = sec.shape.slope * this.params.slope;
    const [lo, hi] = CLIFFS[this.params.biome][which];
    const height = rng.range(lo, hi);
    const z = sec.z1 - LEAP_TAIL;
    const kick = (LIP_RUN * (grade - LIP_SLOPE)) / 2;
    const face0 = 0.3 - 0.01 * (height - 13);
    const faceBend = FACE_BEND;
    this.addLedge(sec, {
      kind: 'leap',
      z,
      foot: z + LEAP_FACE,
      height,
      land0: z + 20,
      land1: z + 206,
      kick,
      kickLen: LIP_RUN,
      grade,
      sink: height - kick - grade * LEAP_FACE,
      face0,
      faceBend,
      faceEnd: (FACE_TOP - face0) / (2 * faceBend),
      faceHold: LEAP_HOLD,
      faceEase: LEAP_EASE,
    });
  }

  /** Terraces: three or four steps, spaced so a sled at 28 to 34 m/s comes down on the next one's ramp. */
  private layTerraces(sec: Section, rng: Rng): void {
    const grade = sec.shape.slope * this.params.slope;
    const body = sec.z0 + sec.blend;
    const room = sec.z1 - body - STEP_LEAD - STEP_TAIL;
    const n = room >= 4 * STEP_RUN[0] ? 4 : 3;
    const run = Math.min(STEP_RUN[1], room / n);
    for (let i = 0; i < n; i++) {
      const z = body + STEP_LEAD + i * run;
      const height = rng.range(STEP_DROP[0], STEP_DROP[1]);
      this.addLedge(sec, {
        kind: 'step',
        z,
        foot: z + STEP_FACE,
        height,
        land0: z + 18,
        land1: z + run,
        kick: STEP_KICK,
        kickLen: STEP_KICK_RUN,
        grade,
        sink: height - STEP_KICK - grade * STEP_FACE,
        face0: 0,
        faceBend: 0,
        faceEnd: 0,
        faceHold: 0,
        faceEase: 0,
      });
    }
  }

  /** The lake ends in a natural lip: the sheet's speed goes out over it. */
  private layOutlet(sec: Section, rng: Rng): void {
    const grade = sec.shape.slope * this.params.slope;
    const z = sec.z1 - 5;
    const height = OUTLET_DROP + rng.range(0, 1.5);
    this.addLedge(sec, {
      kind: 'outlet',
      z,
      foot: z + 3,
      height,
      land0: z + 20,
      land1: z + OUTLET_LAND,
      kick: OUTLET_KICK,
      kickLen: OUTLET_RUN,
      grade,
      sink: height - OUTLET_KICK - grade * 3,
      face0: 0,
      faceBend: 0,
      faceEnd: 0,
      faceHold: 0,
      faceEase: 0,
    });
  }

  /** The risk line's obstacles stand either side of the strip's middle, so a lane weaves between them.
   *  It is threadable at full speed, and the ice is what makes it hard: nothing here is a wall. */
  private layFork(sec: Section, rng: Rng): void {
    const body = sec.z0 + sec.blend;
    const n = rng.int(3, 4);
    let side = rng.chance(0.5) ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.3 + 0.4 * rng.next()) / n;
      this.plan.risks.push({ z: body + (sec.z1 - body) * u, off: side * rng.range(2.3, 3.1), tall: rng.chance(0.4) });
      side = -side;
    }
  }

  /** Where nothing stands, and where no scattered feature goes. */
  private layBands(sec: Section): void {
    const { clear, busy, narrow } = this.plan;
    const body = sec.z0 + sec.blend;
    switch (sec.kind) {
      case 'start':
        busy.push({ z0: 0, z1: START_CLEAR_Z + 8 });
        break;
      case 'leap': {
        // Past the last landing it stays clear for a beat: a sled that spun lands wide and at full speed.
        const l = sec.ledges[0];
        clear.push({ z0: l.z - 2, z1: sec.z1 + LEAP_CLEAR });
        busy.push({ z0: sec.z0, z1: sec.z1 + LEAP_CLEAR });
        break;
      }
      case 'terraces':
        clear.push({ z0: body - 2, z1: sec.z1 + 30 });
        busy.push({ z0: sec.z0, z1: sec.z1 + 30 });
        break;
      case 'lake': {
        const l = sec.ledges[0];
        clear.push({ z0: l.z - 2, z1: l.land1 });
        busy.push({ z0: sec.z0, z1: l.land1 });
        break;
      }
      case 'bridge':
        clear.push({ z0: sec.z0 - 30, z1: sec.z1 + 30 });
        busy.push({ z0: sec.z0, z1: sec.z1 + 30 });
        break;
      case 'tunnel':
        // Nothing launches inside, or for the 120 m up the hill of it.
        busy.push({ z0: sec.z0 - 120, z1: sec.z1 + 10 });
        break;
      case 'cruise':
        // A threshold: nothing stands on it and nothing is laid on it.
        if (sec.gate) {
          clear.push({ z0: sec.z0, z1: sec.z1 });
          busy.push({ z0: sec.z0, z1: sec.z1 });
        }
        break;
      case 'finish':
        clear.push({ z0: sec.z0, z1: 1e9 });
        busy.push({ z0: sec.z0, z1: 1e9 });
        break;
      case 'ravine':
        clear.push({ z0: sec.z0 + sec.blend * 0.3, z1: sec.z1, vents: true });
        narrow.push({ z0: sec.z0, z1: sec.z1 });
        break;
      case 'treerun':
      case 'fork':
        narrow.push({ z0: sec.z0, z1: sec.z1 });
        break;
      case 'street':
        busy.push({ z0: sec.z0, z1: sec.z1 });
        break;
      default:
        break;
    }
  }

  /** The kickers on the line. The first stands at about 300 m on every mountain, small; the rest take
   *  the open sections, one a section, where their landing runs clear. */
  private layKicks(): void {
    const plan = this.plan;
    const rng = new Rng(hash32(this.seed, 0x1c4e));
    const add = (z: number, big: boolean): void => {
      const flight = big ? rng.range(KICK_BIG[0], KICK_BIG[1]) : rng.range(KICK_SMALL[0], KICK_SMALL[1]);
      plan.kicks.push({ z, big, flight });
      plan.flights.push({ z0: z - 20, z1: z + 10 + flight });
    };
    // (Round 9: where the layout puts it, and none on a mountain whose opening has none.)
    const fk = this.layout.firstKick;
    if (fk) {
      let first = fk.at;
      let best = Infinity;
      for (let z = fk.from; z <= fk.to; z += 2) {
        const off = this.trueness(z);
        if (off < best) {
          best = off;
          first = z;
        }
      }
      add(first, false);
    }
    const from = this.layout.kickFrom;
    // Lanternfall's cloud sea is ridden blind, behind a guide light: nothing on the line launches a sled there.
    const blind = this.params.biome === 'lantern' && plan.leaps.length >= 2 ? plan.leaps[1].z : 0;
    for (const sec of this.sections) {
      if (sec.z0 < from || sec.z0 >= this.finishZ || !KICK_KINDS.has(sec.kind) || sec.z0 < blind) continue;
      const body = sec.z0 + sec.blend;
      let made = 0;
      for (let t = 0; t < 24 && made < 2; t++) {
        const z = rng.range(body - 30, sec.z1 - 16);
        if (this.busy(z - 24, z + 10 + KICK_SMALL[1]) || !this.lineRunsOn(z)) continue;
        // A big one only where its longer flight has room to come down.
        add(z, rng.chance(0.5) && !this.busy(z - 24, z + 10 + KICK_BIG[1]));
        made++;
      }
    }
    for (const sec of this.sections) {
      if (sec.z0 < from || !KICK_WITHIN.has(sec.kind) || sec.z0 < blind) continue;
      const first = sec.z0 + sec.blend + 8;
      const last = sec.z1 - 12 - KICK_BIG[1] * KICK_OVERRUN;
      const others = [...plan.busy, ...plan.flights];
      for (let t = 0; t < 8 && last > first; t++) {
        const z = rng.range(first, last);
        if (others.some((b) => z + 10 + KICK_BIG[1] > b.z0 && z - 24 < b.z1) || !this.lineRunsOn(z)) continue;
        add(z, false);
        break;
      }
    }
    plan.kicks.sort((a, b) => a.z - b.z);
  }

  /** Mogul fields, laid after the kickers so none sits on one: a bowl always has its field, and some of
   *  the other open sections do. (The run-in keeps its promise of none in the first 300 m.) */
  private layFields(): void {
    const plan = this.plan;
    const rng = new Rng(hash32(this.seed, 0x3061));
    const from = this.layout.kickFrom;
    for (const sec of this.sections) {
      if (sec.z0 < from || sec.z0 >= this.finishZ) continue;
      const bowl = sec.kind === 'bowl';
      if (!bowl && !(MOGUL_KINDS.has(sec.kind) && rng.chance(0.5))) continue;
      for (let t = 0; t < 16; t++) {
        const z = rng.range(sec.z0 + sec.blend * 0.5, sec.z1 - 40);
        const end = z + rng.range(28, 44);
        if (end > sec.z1 || this.busy(z - 8, end + 8) || this.hits(plan.fields, z - 8, end + 8)) continue;
        plan.fields.push({ z0: z, z1: end });
        break;
      }
    }
    // Every descent rides at least one field: where the kickers' flights took every bowl, the first open
    // section with room has one.
    if (plan.fields.length > 0) return;
    for (const sec of this.sections) {
      if (sec.z0 < from || sec.z0 >= this.finishZ || !(MOGUL_KINDS.has(sec.kind) || sec.kind === 'bowl' || sec.kind === 'chute')) continue;
      for (let z = sec.z0 + sec.blend * 0.5; z + 36 < sec.z1; z += 4) {
        if (this.busy(z - 8, z + 44) || this.hits(plan.fields, z - 8, z + 44)) continue;
        plan.fields.push({ z0: z, z1: z + 32 });
        return;
      }
    }
  }

  /** Whether the safe line holds true over a kicker at z and the flight off it, so the sled comes down on it. */
  private lineRunsOn(z: number): boolean {
    const lip = z + 10;
    return Math.abs(this.safeX(lip) - this.safeX(z)) <= 1.3 && this.trueness(z) <= KICK_TRUE;
  }

  /** How far the safe line strays from a straight flight off a kicker at z. */
  private trueness(z: number): number {
    const lip = z + 10;
    const lean = (this.safeX(lip) - this.safeX(z)) / 10;
    let off = 0;
    for (let d = 20; d <= 70; d += 25) off = Math.max(off, Math.abs(this.safeX(lip + d) - this.safeX(lip) - lean * d));
    return off;
  }

  /** Grindable rails, four to eight a stage, 3 to 5 m off the safe line: along streets and tree runs
   *  and by lakes, then wherever else the stage is open if it holds too little of those. */
  private layRails(): void {
    const plan = this.plan;
    for (const stage of this.stages) {
      const rng = new Rng(hash32(this.seed, stage.index, 0x4a11));
      const target = rng.int(4, 8);
      let made = 0;
      for (const [kinds, close] of [[RAIL_KINDS, false], [RAIL_SPARE, false], [RAIL_LAST, false], [RAIL_SPARE, true], [RAIL_LAST, true]] as const) {
        // (The close look only for a stage the flights have left short: rails keep out from under them.)
        if (close && made >= 4) break;
        const sites: { z: number; side: 1 | -1 }[] = [];
        for (const sec of this.sections) {
          if (sec.z0 >= stage.z1 || sec.z1 <= stage.z0 || !kinds.has(sec.kind) || sec.gate) continue;
          // (Lanternfall's streets are avenues of stone lamps, which stand where a street's rails would.)
          if (sec.kind === 'street' && this.params.biome === 'lantern') continue;
          const z0 = Math.max(sec.z0 + sec.blend + 4, stage.z0);
          const z1 = Math.min(sec.z1 - 26, stage.z1 - 34);
          let side: 1 | -1 = rng.chance(0.5) ? 1 : -1;
          for (let z = z0 + rng.range(0, 8); z < z1; z += close ? rng.range(18, 26) : rng.range(40, 52)) {
            sites.push({ z, side });
            side = side > 0 ? -1 : 1;
          }
        }
        // Spread the picks over the stage, then take what is left if some sites would not do.
        const stride = Math.max(1, sites.length / (target - made));
        const picks: number[] = [];
        for (let k = 0; k * stride < sites.length; k++) picks.push(Math.floor(k * stride));
        for (let k = 0; k < sites.length; k++) if (!picks.includes(k)) picks.push(k);
        for (const k of picks) {
          if (made >= target) break;
          const site = sites[k];
          const rail = this.railAt(site.z, site.side, rng) ?? this.railAt(site.z, site.side > 0 ? -1 : 1, rng);
          if (!rail || plan.rails.some((r) => Math.abs(r.z0 - rail.z0) < 12)) continue;
          plan.rails.push(rail);
          made++;
        }
      }
    }
    plan.rails.sort((a, b) => a.z0 - b.z0);
    plan.rails.forEach((r, i) => {
      r.id = i;
    });
  }

  /** A rail along the safe line, if it stays 3 to 5 m off it, on the snow and off every other piece. */
  private railAt(z: number, side: 1 | -1, rng: Rng): Rail | null {
    const len = rng.range(20, 32);
    const off = rng.range(3.4, 4.6);
    const end = z + len;
    const x0 = this.safeX(z) + side * off;
    const x1 = this.safeX(end) + side * off;
    for (let u = 0; u <= 1; u += 0.125) {
      const zz = z + len * u;
      const x = x0 + (x1 - x0) * u;
      const d = Math.abs(x - this.safeX(zz));
      if (d < 3 || d > 5 || this.edgeExcess(x, zz) > -0.4) return null;
    }
    // Out from under every flight on the line (a kicker's carries about 50 m, a leap's or a ledge's to its
    // landing): a rail under a flight is a rail nobody can meet at its low end.
    for (const b of this.plan.flights) if (z < b.z1 + 4 && end > b.z0) return null;
    for (const l of this.plan.ledges) if (z < l.land1 + 4 && end > l.z - 12) return null;
    return { id: 0, x0, z0: z, x1, z1: end, h: 1.1 };
  }

  private hits(bands: readonly Band[], z0: number, z1: number): boolean {
    for (const b of bands) if (z1 > b.z0 && z0 < b.z1) return true;
    return false;
  }

  /** Whether a stretch holds anything a scattered feature should keep out of. */
  private busy(z0: number, z1: number): boolean {
    this.section(0);
    const p = this.plan;
    return this.hits(p.busy, z0, z1) || this.hits(p.narrow, z0, z1) || this.hits(p.flights, z0, z1);
  }

  /** The integral of a section field over the first `d` metres of a section, the field easing in
   *  from the previous section's value over its blend (the integral of the smoothstep blend). */
  private sectionInt(sec: Section, d: number, field: (s: SectionShape) => number): number {
    const b = field(sec.shape);
    const a = sec.prev ? field(sec.prev.shape) : b;
    const B = sec.blend;
    if (d < B) {
      const u = d / B;
      return a * d + (b - a) * B * (u * u * u - (u * u * u * u) / 2);
    }
    return a * B + 0.5 * (b - a) * B + b * (d - B);
  }

  /** The blended section shape at z (the returned object is reused: copy what you keep). */
  shapeAt(z: number): ShapeAt {
    if (z === this.shapeZA) return this.shapeA;
    if (z === this.shapeZB) return this.shapeB;
    const p = this.big ? this.pipeK(z) : 0;
    if (p === 0) return this.plainShape(z);
    const out = this.plainShape(z);
    // (A big wall: nothing stands or launches in it, and its banks run out to the wall's top. This slot no longer holds a
    // section's body as it stands.)
    if (out === this.shapeA) this.shapeBodyA = null;
    else this.shapeBodyB = null;
    const q = 1 - p;
    out.obstacles = out.kickers = out.moguls = out.drops = 0;
    out.relief *= 1 - 0.75 * p;
    out.roller *= q;
    out.fall *= q;
    out.shift *= q;
    out.reach *= 1 - 0.7 * p;
    out.limit = lerp(out.limit, PIPE.limit, p);
    return out;
  }

  /** The big walls, in order down the course (none but on the big walls' course). */
  get pipes(): readonly Pipe[] {
    if (this.pipeList === null) this.section(0);
    return this.pipeList ?? NO_PIPES;
  }

  private layPipes(): void {
    const out: Pipe[] = [];
    {
      const acts = this.actOrder();
      const sites = PIPE_SITES[this.params.biome] ?? [];
      let z = 0;
      let side = hash32(this.seed, 0x91be) & 1 ? 1 : -1;
      const lay = (z0: number, z1: number): Pipe => {
        const p: Pipe = { z0, z1, swing: side * swingFor(z1 - z0), into: clamp((this.halfWidth(z0) - PIPE.floor) * PIPE.narrow, PIPE.ease, 100) };
        out.push(p);
        side = -side;
        return p;
      };
      // (The Ghost Tracks' course: over the threshold at each stage line, where the arches stood, a wall to end the stage on,
      // on down the chute after it where there is one. The stage line stands at its end.)
      if (this.tracked) {
        this.stageWalls = this.sections.flatMap((sec, n) => {
          if (!sec.gate) return [];
          const next = this.sections[n + 1];
          const bare = next && (next.kind === 'chute' || next.kind === 'benches' || next.kind === 'bowl') && next.ledges.length === 0;
          const end = bare ? Math.min(next.z1 - (next.kind === 'bowl' ? 24 : 4), sec.z0 + STAGE_WALL) : sec.z1 - 4;
          // (A fork's two channels are one again before it.)
          let z0 = Math.ceil(sec.z0 + 12);
          while (z0 < sec.z1 - 60 && Math.abs(this.shapeAt(z0).shift) > 0.4) z0++;
          return [lay(z0, Math.floor(end))];
        });
        // (And the last one, down to the square before the finish.)
        const fin = this.sections.find((sec) => sec.kind === this.layout.finish);
        if (fin) lay(Math.ceil(fin.z0 + 8), this.finishZ - 58);
      }
      this.layout.stages.forEach((len, i) => {
        for (const sec of this.sections) {
          if (sec.gate || sec.z0 < z || sec.z0 >= z + len || sec.ledges.length) continue;
          if (!sites.some(([act, kind]) => act === acts[i] && kind === sec.kind)) continue;
          const z0 = Math.ceil(sec.z0 + 14);
          const z1 = Math.floor(Math.min(sec.z1 - 4, z0 + 330));
          if (z1 - z0 < PIPE.least) continue;
          if (this.tracked && out.some((p) => z0 < p.z1 + 40 && z1 > p.z0 - 40)) continue;
          lay(z0, z1);
        }
        z += len;
      });
      out.sort((a, b) => a.z0 - b.z0);
      // (What the plain course had put there makes way.)
      const kept = (z0: number, z1: number): boolean => !out.some((p) => z1 > p.z0 - 90 && z0 < p.z1 + 20);
      this.plan.kicks = this.plan.kicks.filter((k, i) => i === 0 || kept(k.z, k.z + 16));
      this.plan.rails = this.plan.rails.filter((r) => kept(r.z0, r.z1));
      this.plan.fields = this.plan.fields.filter((f) => kept(f.z0, f.z1));
      // (Read before the walls were laid: the line, the width and the shape are asked again.)
      this.shapeZA = this.shapeZB = NaN;
      this.shapeBodyA = this.shapeBodyB = null;
      for (const m of [this.mcenterX, this.mhalfWidth, this.msafeX, this.mbaseY]) m.a = m.b = NaN;
    }
    this.pipeList = out;
  }

  private pipeList: Pipe[] | null = null;
  private wallList: PipeWall[] | null = null;

  /** The walls outside their bends, in order. */
  get bigWalls(): readonly PipeWall[] {
    return (this.wallList ??= this.pipes.flatMap(pipeWalls));
  }

  /** How fully the big walls stand at z, 0 to 1. */
  pipeK(z: number): number {
    if (!this.big || this.pipeList === null) return 0;
    for (const p of this.pipeList) {
      if (z <= p.z0 || z >= p.z1) continue;
      return smoothstep(p.z0, p.z0 + p.into, z) * (1 - smoothstep(p.z1 - PIPE.ease, p.z1, z));
    }
    return 0;
  }

  /** Whether (x, z) is on a big wall's face, or at its foot: nothing is dressed there. */
  pipeFace(x: number, z: number): boolean {
    if (this.pipeK(z) === 0) return false;
    const e = this.edgeExcess(x, z);
    return e > -1.5 && e < PIPE.limit + 0.4;
  }

  /** The section's own shape at z, before any big wall. */
  private plainShape(z: number): ShapeAt {
    const a = this.shapeNextA;
    this.shapeNextA = !a;
    const out = a ? this.shapeA : this.shapeB;
    if (a) this.shapeZA = z;
    else this.shapeZB = z;
    const sec = this.section(z);
    const cur = sec.shape;
    const prevSec = sec.prev;
    const w = prevSec ? smoothstep(sec.z0, sec.z0 + sec.blend, z) : 1;
    if (w === 1) {
      // In a section's body the shape is the section's: most calls end here.
      if ((a ? this.shapeBodyA : this.shapeBodyB) === sec) return out;
      if (a) this.shapeBodyA = sec;
      else this.shapeBodyB = sec;
      Object.assign(out, cur);
      return out;
    }
    if (a) this.shapeBodyA = null;
    else this.shapeBodyB = null;
    const pre = prevSec ? prevSec.shape : cur;
    out.slope = lerp(pre.slope, cur.slope, w);
    out.width = lerp(pre.width, cur.width, w);
    out.wander = lerp(pre.wander, cur.wander, w);
    out.wave = lerp(pre.wave, cur.wave, w);
    out.span = lerp(pre.span, cur.span, w);
    out.split = lerp(pre.split, cur.split, w);
    out.roller = lerp(pre.roller, cur.roller, w);
    out.obstacles = lerp(pre.obstacles, cur.obstacles, w);
    out.kickers = lerp(pre.kickers, cur.kickers, w);
    out.moguls = lerp(pre.moguls, cur.moguls, w);
    out.drops = lerp(pre.drops, cur.drops, w);
    out.pin = lerp(pre.pin, cur.pin, w);
    out.wall = lerp(pre.wall, cur.wall, w);
    out.fall = lerp(pre.fall, cur.fall, w);
    out.relief = lerp(pre.relief, cur.relief, w);
    out.limit = lerp(pre.limit, cur.limit, w);
    out.ice = lerp(pre.ice, cur.ice, w);
    out.ridge = lerp(pre.ridge, cur.ridge, w);
    out.lane = lerp(pre.lane, cur.lane, w);
    out.shift = lerp(pre.shift, cur.shift, w);
    out.reach = lerp(pre.reach, cur.reach, w);
    return out;
  }

  centerX(z: number): number {
    const m = this.mcenterX;
    if (z === m.a) return m.va;
    if (z === m.b) return m.vb;
    const v = this.centerXAt(z);
    m.b = m.a;
    m.vb = m.va;
    m.a = z;
    m.va = v;
    return v;
  }

  private centerXAt(z: number): number {
    // (Round 9: a new mountain's line is its own.)
    if (this.ownCentre) return this.kit!.centre!(this, z);
    const amp = this.params.wander * (0.35 + 0.65 * this.difficulty(z)) * smoothstep(0, 220, z);
    // Each section bends at its own wavelength. The bend's phase is the integral of its frequency,
    // so a change of wavelength speeds the bends up or slows them down without a kink.
    const sec = this.section(z);
    const phase = z <= 0 ? z / 300 : sec.phase0 + this.sectionInt(sec, z - sec.z0, freqOf);
    let x = amp * this.shapeAt(z).wander * fbm1(this.sC, phase);
    if (this.big && this.pipeList !== null) for (const p of this.pipeList) x += swingAt(p, z);
    return x;
  }

  halfWidth(z: number): number {
    const m = this.mhalfWidth;
    if (z === m.a) return m.va;
    if (z === m.b) return m.vb;
    const v = this.halfWidthAt(z);
    m.b = m.a;
    m.vb = m.va;
    m.a = z;
    m.va = v;
    return v;
  }

  private halfWidthAt(z: number): number {
    if (this.ownWidth) return this.kit!.halfWidth!(this, z);
    const p = this.params;
    const base = lerp(p.halfWidthStart, p.halfWidthEnd, this.difficulty(z)) + 2.5 * noise1(this.sW, z / 180);
    const sh = this.shapeAt(z);
    // What a section pins it does not leave to the plain corridor (and an authored width needs no cap).
    // The terrain mesh is fine out to halfWidthStart + 12.6 m: a wide section stays inside it. The caps
    // are rounded, so the width (and the safe line, which follows it) never turns a corner.
    const free = 1 - sh.pin;
    const w = smax(base * free + sh.width, Math.min(base, 8.5) * free, 3);
    const hw = smin(w, p.halfWidthStart + 3 + 40 * sh.pin, 4);
    const k = this.big ? this.pipeK(z) : 0;
    return k > 0 ? lerp(hw, PIPE.floor, k) : hw;
  }

  /** The guaranteed passable line: no collider comes within SAFE_LANE of it. */
  safeX(z: number): number {
    const m = this.msafeX;
    if (z === m.a) return m.va;
    if (z === m.b) return m.vb;
    const v = this.safeXAt(z);
    m.b = m.a;
    m.vb = m.va;
    m.a = z;
    m.va = v;
    return v;
  }

  private safeXAt(z: number): number {
    // (The Ghost Tracks' course: the wide track, once it is laid.)
    const t = this.trackPlan;
    return t !== null && z >= 0 && z <= t.end ? t.wideX(z) : this.plainSafeX(z);
  }

  /** The safe line as the sections lay it, before any track. */
  plainSafeX(z: number): number {
    const cx = this.centerX(z);
    const sh = this.shapeAt(z);
    return cx + sh.shift + sh.reach * smoothstep(0, 120, z) * fbm1(this.sS, z / 150);
  }

  /** The fork's risk line: the channel safeX did not take. Null where the course does not fork. */
  altX(z: number): number | null {
    const sh = this.shapeAt(z);
    if (sh.ridge < 0.15) return null;
    return this.safeX(z) - 2 * this.shapeAt(z).shift;
  }

  /** The centre of the channel a sled at x belongs to, which it steers back to: the corridor's own
   *  centre, or in a fork the centre of the channel on its side of the ridge. */
  backX(z: number, x: number): number {
    const cx = this.centerX(z);
    const sh = this.shapeAt(z);
    if (sh.ridge <= 0) return cx;
    return x >= cx ? cx + Math.abs(sh.shift) : cx - Math.abs(sh.shift);
  }

  baseY(z: number): number {
    const m = this.mbaseY;
    if (z === m.a) return m.va;
    if (z === m.b) return m.vb;
    const v = this.baseYAt(z);
    m.b = m.a;
    m.vb = m.va;
    m.a = z;
    m.va = v;
    return v;
  }

  private baseYAt(z: number): number {
    const sec = this.section(z);
    const drop = z <= 0 ? z : sec.drop0 + this.sectionInt(sec, z - sec.z0, slopeOf);
    const sh = this.shapeAt(z);
    const roll = sh.roller > 0 ? sh.roller * dsin((TAU * z) / ROLLER_WAVE) : 0;
    const hum = sh.relief > 0 ? 10 * sh.relief * noise1(this.sY, z / 260) * smoothstep(0, 300, z) : 0;
    let y = -this.params.slope * drop - sec.fall0 + hum + roll;
    if (this.core && !this.kit && !sec.gate && ROLL_KINDS.has(sec.kind) && z > ROLL_FROM) {
      const ease = Math.min(70, (sec.z1 - sec.z0) / 3);
      y += ROLL_H * smoothstep(sec.z0, sec.z0 + ease, z) * (1 - smoothstep(sec.z1 - ease, sec.z1, z)) * dsin((TAU * z) / ROLL_WAVE);
    }
    for (const l of sec.ledges) y -= ledgeSink(l, z);
    return y;
  }

  /** Distance past the corridor edge (negative inside the corridor). */
  edgeExcess(x: number, z: number): number {
    return Math.abs(x - this.centerX(z)) - this.halfWidth(z);
  }

  /** The ground without its zones: what a feature can read while the zones are being built. */
  private bareGround(x: number, z: number): number {
    const sh = this.shapeAt(z);
    let h = this.baseY(z);
    if (sh.relief > 0) h += 1.1 * sh.relief * noise2(this.sR, x / 36, z / 44);
    // (Round 9: a new mountain's cross-section is its own, past the edge too.)
    if (this.ownGround) return this.kit!.ground!(this, x, z, h);
    const e = this.edgeExcess(x, z);
    if (e > 0) {
      const k = this.big ? this.pipeK(z) : 0;
      h += k === 0 ? edgeRise(e, sh) : k === 1 ? pipeRise(e) : lerp(edgeRise(e, sh), pipeRise(e), k);
    }
    if (sh.ridge > 0) {
      const dx = Math.abs(x - this.centerX(z));
      if (dx < RIDGE_RUN) h += RIDGE_H * smoothstep(0.35 * RIDGE_H, RIDGE_H, sh.ridge) * (1 - smoothstep(RIDGE_CREST, RIDGE_RUN, dx));
    }
    return h;
  }

  ground(x: number, z: number): number {
    let h = this.bareGround(x, z);
    const ci = Math.floor(z / CHUNK_LEN);
    for (let k = ci - 2; k <= ci; k++) {
      if (k < 0) continue;
      const zn = this.zones(k);
      for (const d of zn.drops) {
        if (z < d.z) continue;
        const a = z - d.z;
        if (a < d.len) h -= d.depth * smoothstep(0, d.len, a);
        else if (a < d.len + d.rec) h -= d.depth * (1 - smoothstep(d.len, d.len + d.rec, a));
      }
      for (const r of zn.ramps) {
        const u = (z - r.z) / r.len;
        if (u < 0 || u > 1 + 1.4 / r.len) continue;
        const dx = Math.abs(x - r.x);
        const side = 1 - smoothstep(r.w * 0.5, r.w * 0.5 + 1.4, dx);
        if (side <= 0) continue;
        let f: number;
        if (u <= 1) f = u * u;
        else {
          const b = 1 - ((u - 1) * r.len) / 1.4;
          f = b * b;
        }
        h += r.h * f * side;
      }
      for (const m of zn.moguls) {
        if (z < m.z0 || z > m.z1) continue;
        const env = smoothstep(m.z0, m.z0 + 8, z) * (1 - smoothstep(m.z1 - 8, m.z1, z));
        const s1 = dsin(x / m.wave + m.phase);
        const s2 = dsin(z / m.wave + m.phase * 1.7);
        h += m.amp * env * s1 * s1 * s2 * s2;
      }
    }
    return h;
  }

  /** Writes the ground gradient (dh/dx, dh/dz) into out. */
  gradient(x: number, z: number, out: { x: number; z: number }): void {
    const e = 0.2;
    out.x = (this.ground(x + e, z) - this.ground(x - e, z)) / (2 * e);
    out.z = (this.ground(x, z + e) - this.ground(x, z - e)) / (2 * e);
  }

  surface(x: number, z: number): Surface {
    // (Round 9: a new mountain's surfaces are its own.)
    if (this.ownSurface) {
      const k = this.kit!.surface!(this, x, z);
      if (k) return k;
    }
    // (A threshold's body is plain snow: the chunk-long patches a fork's strip or a sheet lays reach into it.)
    const sec = this.section(z);
    if (sec.gate && z >= sec.z0 + sec.blend) return SNOW;
    const sh = this.shapeAt(z);
    if (sh.ice >= 0.5 && this.edgeExcess(x, z) < 0.5) return GLASS;
    if (sh.ridge >= 0.5 * RIDGE_H) {
      const alt = this.altX(z);
      if (alt !== null && Math.abs(x - alt) < STRIP) return GLASS;
    }
    const ci = Math.floor(z / CHUNK_LEN);
    for (let k = ci - 1; k <= ci; k++) {
      if (k < 0) continue;
      for (const p of this.zones(k).ice) {
        const dx = (x - p.x) / p.rx;
        const dz = (z - p.z) / p.rz;
        if (dx * dx + dz * dz < 1) return PATCH_ICE;
      }
    }
    return SNOW;
  }

  /** Whether z0 to z1 meets a stage line's threshold (round 8). */
  private onThreshold(z0: number, z1: number): boolean {
    for (const sec of this.sections) if (sec.gate && sec.z1 > z0 && sec.z0 < z1) return true;
    return false;
  }

  zones(i: number): Zones {
    let zn = this.zoneCache.get(i);
    if (!zn) {
      zn = this.buildZones(i);
      this.zoneCache.set(i, zn);
    }
    return zn;
  }

  chunk(i: number): Chunk {
    let c = this.chunkCache.get(i);
    if (!c) {
      c = this.buildChunk(i);
      this.chunkCache.set(i, c);
    }
    return c;
  }

  /** Pure per-index decision used to keep drops apart without recursion. */
  private wantsDrop(i: number, mul?: number): boolean {
    if (i < 5) return false;
    const mid = i * CHUNK_LEN + CHUNK_LEN / 2;
    return hash32(this.seed, i, 0xd409) / 4294967296 < OPEN_GATHER * this.params.dropChance * (mul ?? this.shapeAt(mid).drops) * (0.6 + 0.6 * this.difficulty(i * CHUNK_LEN));
  }

  /** Terrain features (drops, kickers, moguls, ice) and their keep-out boxes. Pure per index. */
  private features(i: number): Zones {
    let f = this.featureCache.get(i);
    if (!f) {
      f = this.buildFeatures(i);
      this.featureCache.set(i, f);
    }
    return f;
  }

  /** How far a kicker's sled flies at 30 m/s from a lip at (x, z), over the ground there: the ground's
   *  ripple at the lip alone moves a flight by 9 m, so this reads the real ground, not the plain slope. */
  private flightOf(x: number, lip: number, face: number, len: number): number {
    const dt = 0.05;
    const y0 = this.bareGround(x, lip);
    let z = lip;
    let y = y0 + (face * len) / 2;
    let vy = KICK_V * (face + y0 - this.bareGround(x, lip - 1));
    for (let t = 0; t < 8; t += dt) {
      vy -= G * dt;
      y += vy * dt;
      z += KICK_V * dt;
      if (y <= this.bareGround(x, z)) return z - lip;
    }
    return z - lip;
  }

  /** The kicker face (its slope at the lip) whose flight at 30 m/s comes down `flight` metres out: a
   *  ramp's lift is speed times face slope, so the face is what sets the flight. */
  private faceFor(x: number, lip: number, len: number, flight: number): number {
    let lo = 0.05;
    let hi = 0.6;
    for (let n = 0; n < 9; n++) {
      const m = (lo + hi) / 2;
      if (this.flightOf(x, lip, m, len) < flight) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  }

  private buildFeatures(i: number): Zones {
    const p = this.params;
    const rng = new Rng(hash32(this.seed, i, 0x20e5));
    const z0 = i * CHUNK_LEN;
    const z1 = z0 + CHUNK_LEN;
    const diff = this.difficulty(z0);
    const sh = this.shapeAt(z0 + CHUNK_LEN / 2);
    const kickMul = sh.kickers;
    const mogulMul = sh.moguls;
    const dropMul = sh.drops;
    const zn: Zones = { ramps: [], drops: [], moguls: [], ice: [], vents: [], rails: [], keepOut: [] };
    for (const w of this.pipes) if (w.z1 + 20 > z0 && w.z0 - 10 < z1) zn.keepOut.push({ z0: Math.max(z0, w.z0 - 10), z1: Math.min(z1, w.z1 + 20), x0: -1e9, x1: 1e9 });
    const great = this.greatKick?.z ?? NaN;
    const plan = this.plan;

    // A ledge is cut into baseY: the depth-free drop only asks the terrain for its fine rows.
    for (const l of plan.ledges) if (l.z >= z0 && l.z < z1) zn.drops.push({ z: l.z, depth: 0, len: l.foot - l.z, rec: 0 });
    for (const b of plan.clear) {
      const lo = Math.max(b.z0, z0);
      const hi = Math.min(b.z1, z1);
      if (lo < hi) zn.keepOut.push({ z0: lo, z1: hi, x0: -1e9, x1: 1e9, vents: b.vents });
    }
    for (const r of plan.rails) {
      if (r.z0 >= z0 && r.z0 < z1) zn.rails.push(r);
      const lo = Math.max(r.z0 - 2, z0);
      const hi = Math.min(r.z1 + 2, z1);
      if (lo < hi) zn.keepOut.push({ z0: lo, z1: hi, x0: Math.min(r.x0, r.x1) - 1.6, x1: Math.max(r.x0, r.x1) + 1.6 });
    }
    for (const m of plan.fields) {
      if (m.z0 >= z0 && m.z0 < z1) zn.moguls.push({ z0: m.z0, z1: m.z1, amp: lerp(0.32, 0.55, diff), phase: rng.range(0, 6.28), wave: rng.range(2.6, 3.4) });
      this.lineBand(zn, Math.max(m.z0 - 4, z0), Math.min(m.z1 + MOGUL_EXIT, z1));
    }
    for (const l of plan.leaps) this.lineBand(zn, Math.max(l.z - LEAP_RUN_IN, z0), Math.min(l.z - 2, z1));
    for (const k of plan.kicks) {
      if (k.z >= z0 && k.z < z1) {
        const len = rng.range(8.5, 10);
        if (k === this.greatKick) {
          const z = k.z + len - GREAT_RAMP.len;
          const mid = k.z + len * 0.5;
          zn.ramps.push({ x: this.centerX(mid), z, len: GREAT_RAMP.len, w: 2 * (this.halfWidth(mid) + GREAT_RAMP.bank), h: GREAT_RAMP.h, online: true });
          continue;
        }
        const w = 6.4;
        const x = this.safeX(k.z + len * 0.5);
        const face = this.faceFor(x, k.z + len, len, k.flight);
        zn.ramps.push({ x, z: k.z, len, w, h: (face * len) / 2, online: true });
        zn.keepOut.push({ z0: k.z - 14, z1: k.z + len + 2, x0: x - w * 0.5 - 1.6, x1: x + w * 0.5 + 1.6 });
      }
      // The line's landing: a band along it, each chunk keeping out its own share.
      const lo = Math.max(k.z + 8, z0);
      const hi = Math.min(k.z + 16 + k.flight * KICK_OVERRUN, z1);
      if (lo < hi) {
        let x0 = Infinity;
        let x1 = -Infinity;
        for (let z = lo; z <= hi; z += 4) {
          const x = this.safeX(z);
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
        }
        zn.keepOut.push({ z0: lo, z1: hi, x0: x0 - LINE_ROOM, x1: x1 + LINE_ROOM });
      }
    }
    // (The great ramp: nothing stands across the corridor on its run-in or under its flight.)
    if (z1 > great - GREAT_RAMP.before && z0 < great + GREAT_RAMP.clear) zn.keepOut.push({ z0: Math.max(z0, great - GREAT_RAMP.before), z1: Math.min(z1, great + GREAT_RAMP.clear), x0: -1e9, x1: 1e9 });
    // (The core ride: nor between the line and a lit wall, on the way up to it and back down off it.)
    for (const w of this.wallRuns) {
      const lo = Math.max(z0, w.z0 - 60);
      const hi = Math.min(z1, w.z0 + WALL_LINE_N * WALL_LINE_STEP + 40);
      if (lo >= hi) continue;
      const mid = (lo + hi) / 2;
      const edge = this.centerX(mid) + w.side * (this.halfWidth(mid) + 9);
      const line = this.safeX(mid) - w.side * 2;
      zn.keepOut.push({ z0: lo, z1: hi, x0: Math.min(line, edge), x1: Math.max(line, edge) });
    }
    // The terrain lights ice row by row near a patch, so the sheet and the strip carry one a chunk.
    for (const q of [z0, z0 + CHUNK_LEN / 2, z1]) {
      if (this.shapeAt(q).ice > 0) {
        zn.ice.push({ x: this.centerX(q), z: z0 + CHUNK_LEN / 2, rx: 2, rz: CHUNK_LEN / 2 + 3 });
        break;
      }
    }
    const strip = this.altX(z0 + CHUNK_LEN / 2);
    if (strip !== null) zn.ice.push({ x: strip, z: z0 + CHUNK_LEN / 2, rx: 1.5, rz: CHUNK_LEN / 2 + 3 });

    if (z0 < START_CLEAR_Z - CHUNK_LEN) return zn;

    const dz = z0 + rng.range(16, 40);
    const drop = this.wantsDrop(i, dropMul) && !this.wantsDrop(i - 1) && !this.wantsDrop(i - 2) && !this.busy(dz - 26, dz + 130);
    if (drop) {
      const d: Drop = { z: dz, depth: lerp(3.5, 7.5, diff) * rng.range(0.85, 1.15), len: rng.range(7, 10), rec: rng.range(90, 120) };
      zn.drops.push(d);
      zn.keepOut.push({ z0: dz - 22, z1: dz + d.len + 52, x0: -1e9, x1: 1e9 });
    }

    if (!drop && rng.chance(KICK_GATHER * p.kickerChance * kickMul * (0.75 + 0.5 * diff))) {
      const count = diff > 0.55 && rng.chance(0.35) ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const rz = z0 + rng.range(8, 36) + k * 22;
        const big = rng.chance(0.2 + 0.35 * diff);
        const flight = big ? rng.range(KICK_BIG[0], KICK_BIG[1]) : rng.range(KICK_SMALL[0], KICK_SMALL[1]);
        const len = big ? rng.range(8.5, 10) : rng.range(8, 11);
        const w = rng.range(4.2, 6.5);
        if (this.hits(plan.busy, rz - 6, rz + len + flight) || this.hits(plan.narrow, rz - 6, rz + len + flight)) continue;
        // Moguls under a kicker would throw the sled before it reached the lip.
        if (this.hits(plan.fields, rz - 16, rz + len + 4) || (i > 0 && this.features(i - 1).moguls.some((m) => m.z1 > rz - 16))) continue;
        const hw = this.halfWidth(rz);
        const sx = this.safeX(rz);
        const cx = this.centerX(rz);
        // Off the safe line: centre at least SAFE_LANE + half width + 1 away, inside the corridor.
        const minOff = SAFE_LANE + w * 0.5 + 1.2;
        let side = rng.chance(0.5) ? 1 : -1;
        let room = side > 0 ? cx + hw - 1 - (sx + minOff) : sx - minOff - (cx - hw + 1);
        if (room < 0) {
          side = -side;
          room = side > 0 ? cx + hw - 1 - (sx + minOff) : sx - minOff - (cx - hw + 1);
        }
        if (room < 0) continue;
        const rx = sx + side * (minOff + rng.next() * room);
        // The safe line moves along the ramp; keep the whole footprint clear of the lane.
        let clear = true;
        for (let zz = rz - 1.5; zz <= rz + len + 2; zz += 1) {
          if (Math.abs(rx - this.safeX(zz)) < w * 0.5 + 1.4 + SAFE_LANE * 0.5 + 0.4) {
            clear = false;
            break;
          }
        }
        if (!clear) continue;
        // ...and its flight has to come down on the snow, not on a bank the corridor narrowed into.
        if (this.edgeExcess(rx, rz + len + flight * 0.5) > -1 || this.edgeExcess(rx, rz + len + flight) > -1) continue;
        const h = (this.faceFor(rx, rz + len, len, flight) * len) / 2;
        // (None beside the great ramp or under its flight; the chunk's draws are the plain course's either way.)
        if (rz + len > great - GREAT_RAMP.before && rz < great + GREAT_RAMP.clear) continue;
        zn.ramps.push({ x: rx, z: rz, len, w, h });
        zn.keepOut.push({ z0: rz - 14, z1: rz + len + 2, x0: rx - w * 0.5 - 1.6, x1: rx + w * 0.5 + 1.6 });
        zn.keepOut.push({ z0: rz + len, z1: rz + len + flight * KICK_OVERRUN, x0: rx - 6.5, x1: rx + 6.5 });
      }
    }

    // No moguls in the first 300 m: a new rider stomping into them is thrown straight back up.
    const mz = z0 + rng.range(0, 24);
    if (!drop && zn.ramps.length === 0 && rng.chance(1.6 * OPEN_GATHER * p.mogulChance * mogulMul * (0.6 + 0.8 * diff)) && z0 >= 300 && !this.busy(mz, mz + 48)) {
      zn.moguls.push({ z0: mz, z1: mz + rng.range(28, 48), amp: lerp(0.32, 0.55, diff), phase: rng.range(0, 6.28), wave: rng.range(2.6, 3.4) });
      // (One box for the whole of a scattered field: the chunks after it look back for it.)
      const m = zn.moguls[zn.moguls.length - 1];
      this.lineBand(zn, m.z0 - 4, m.z1 + MOGUL_EXIT);
    }

    if (rng.chance(p.iceChance)) {
      const iz = z0 + rng.range(10, 50);
      const off = rng.signed() * this.halfWidth(iz) * 0.5;
      const rx = rng.range(5, 10);
      const rz = rng.range(14, 30);
      // (Never on a stage line's threshold: a charm gate's lanes are plain snow.)
      if (!this.onThreshold(iz - rz - 4, iz + rz + 4)) zn.ice.push({ x: this.centerX(iz) + off, z: iz, rx, rz });
    }

    return zn;
  }

  /** Zones = terrain features plus vents. Vents are placed in a second pass that checks the
   *  feature keep-out boxes of neighbouring chunks, so nobody lands on a geyser by surprise. */
  private buildZones(i: number): Zones {
    const f = this.features(i);
    const zn: Zones = { ...f, vents: [], keepOut: f.keepOut.slice() };
    const p = this.params;
    const z0 = i * CHUNK_LEN;
    if (z0 < START_CLEAR_Z - CHUNK_LEN || p.ventChance <= 0) return zn;
    const rng = new Rng(hash32(this.seed, i, 0x7e47));
    const diff = this.difficulty(z0);
    const blocked = (x: number, z: number): boolean => {
      for (let k = i - 2; k <= i + 1; k++) {
        if (k < 0) continue;
        for (const b of this.features(k).keepOut) if (!b.vents && z + 4 > b.z0 && z - 4 < b.z1 && x + 6 > b.x0 && x - 6 < b.x1) return true;
      }
      for (const b of zn.keepOut) if (!b.vents && z + 4 > b.z0 && z - 4 < b.z1 && x + 6 > b.x0 && x - 6 < b.x1) return true;
      return false;
    };
    if (rng.chance(OPEN_GATHER * p.ventChance)) {
      const n = rng.int(1, 3 + Math.floor(diff * 2));
      for (let k = 0; k < n; k++) {
        const vz = z0 + rng.range(6, 56);
        const hw = this.halfWidth(vz);
        const sx = this.safeX(vz);
        const off = (rng.chance(0.5) ? 1 : -1) * rng.range(SAFE_LANE + 1.6, Math.max(SAFE_LANE + 1.7, hw - 2));
        const vx = clamp(sx + off, this.centerX(vz) - hw + 2, this.centerX(vz) + hw - 2);
        if (Math.abs(vx - sx) < SAFE_LANE + 1.6 || blocked(vx, vz) || this.hits(this.plan.busy, vz - 6, vz + 44) || !VENT_KINDS.has(this.section(vz).kind)) continue;
        zn.vents.push({ id: i * 16 + k, x: vx, z: vz, r: 1.5, power: rng.range(8.5, 10.5) });
        zn.keepOut.push({ z0: vz - 6, z1: vz + 44, x0: vx - 6, x1: vx + 6 });
      }
    }
    return zn;
  }

  /** Keeps LINE_ROOM clear either side of the safe line from lo to hi, wherever the line goes between them. */
  private lineBand(zn: Zones, lo: number, hi: number): void {
    if (!(lo < hi)) return;
    let x0 = Infinity;
    let x1 = -Infinity;
    for (let z = lo; z <= hi; z += 4) {
      const x = this.safeX(z);
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
    }
    zn.keepOut.push({ z0: lo, z1: hi, x0: x0 - LINE_ROOM, x1: x1 + LINE_ROOM });
  }

  private inKeepOut(x: number, z: number, r: number, i: number): boolean {
    // Big kicker landing zones reach two chunks forward, so look two chunks back.
    for (let k = i - 2; k <= i + 1; k++) {
      if (k < 0) continue;
      for (const b of this.zones(k).keepOut) {
        if (z + r > b.z0 && z - r < b.z1 && x + r > b.x0 && x - r < b.x1) return true;
      }
    }
    return false;
  }

  private buildChunk(i: number): Chunk {
    const p = this.params;
    const zones = this.zones(i);
    const z0 = i * CHUNK_LEN;
    const z1 = z0 + CHUNK_LEN;
    const chunk: Chunk = { index: i, z0, z1, zones, obstacles: [], gates: [], lights: [] };
    const rng = new Rng(hash32(this.seed, i, 0x0b57));
    const diff = this.difficulty(z0);
    const beyond = clamp((z0 - p.rampDistance) / 4000, 0, 0.5);
    const obs = chunk.obstacles;
    let nextId = i * 256;

    const tracks = this.tracks;
    // While the risk route's own obstacles go down: everything else keeps off its strip.
    let laying = false;
    const clearOf = (x: number, z: number, r: number): boolean => {
      if (z - r < START_CLEAR_Z) return false;
      // A fork's risk strip keeps its own few obstacles (risk: true places them).
      if (!laying) {
        const strip = this.altX(z);
        if (strip !== null && Math.abs(x - strip) < STRIP + r) return false;
      }
      // Early on the lane is wider than promised: a rider still learning to hold a bend has room.
      if (Math.abs(x - this.safeX(z)) < r + SAFE_LANE + EARLY_MARGIN * (1 - diff) + this.shapeAt(z).lane) return false;
      // (The narrow track is clear too, by less: what stands beside it is what it is quick for.)
      if (tracks !== null && tracks.packed(NARROW, z) && Math.abs(x - tracks.narrowX(z)) < r + (laying ? 1.05 : TRACK.clear)) return false;
      if (this.edgeExcess(x, z) > 1.5 - r) return false;
      if (this.inKeepOut(x, z, r, i)) return false;
      for (const o of obs) {
        const dx = o.x - x;
        const dz = o.z - z;
        const min = o.r + r + 1.0;
        if (dx * dx + dz * dz < min * min) return false;
        if (o.x2 !== o.x || o.z2 !== o.z) {
          const ex = o.x2 - x;
          const ez = o.z2 - z;
          if (ex * ex + ez * ez < min * min) return false;
        }
      }
      return true;
    };

    const add = (kind: ObstacleKind, x: number, z: number, r: number, h: number, soft = false, x2 = x, z2 = z): Obstacle => {
      const o: Obstacle = {
        id: nextId++,
        kind,
        x,
        z,
        x2,
        z2,
        r,
        h,
        y: this.ground((x + x2) / 2, (z + z2) / 2),
        soft,
        scale: rng.range(0.85, 1.2),
        rot: rng.range(0, 6.283),
      };
      obs.push(o);
      return o;
    };

    const tallKinds = TALL[p.biome];
    const lowKinds = LOW[p.biome];
    const template = rng.weighted([1, 1.25, 0.9, 1.4]); // open, forest, rocks, mixed
    const templateMul = [0.45, 1.3, 1.15, 1.0][template];
    const obsMul = this.shapeAt(z0 + CHUNK_LEN / 2).obstacles;
    // Hazards ask for the steering at 30 m/s: even the first kilometre has something to read every
    // second or so, and the last stage has the most.
    const target = Math.round((7 + 15 * diff) * p.density * templateMul * obsMul * (1 + beyond));

    const placeOne = (kind: ObstacleKind, x: number, z: number): boolean => {
      switch (kind) {
        case 'pine':
        case 'blossom':
        case 'charpine': {
          const r = rng.range(0.7, 0.95);
          if (!clearOf(x, z, r)) return false;
          add(kind, x, z, r, kind === 'blossom' ? 5.5 : 6.5);
          return true;
        }
        case 'spire':
        case 'basalt': {
          const r = rng.range(0.7, 1.1);
          if (!clearOf(x, z, r)) return false;
          add(kind, x, z, r, rng.range(3.5, 6.5));
          return true;
        }
        case 'serac': {
          const r = rng.range(1.5, 2.2);
          if (!clearOf(x, z, r)) return false;
          add(kind, x, z, r, rng.range(3, 4.5));
          return true;
        }
        case 'rock':
        case 'iceblock':
        case 'lavarock': {
          const r = rng.range(0.75, 1.3);
          if (!clearOf(x, z, r)) return false;
          add(kind, x, z, r, rng.range(0.8, 1.25));
          return true;
        }
        case 'lantern': {
          if (!clearOf(x, z, 0.6)) return false;
          add(kind, x, z, 0.6, 1.4);
          return true;
        }
        case 'log': {
          // Logs lie mostly across the slope.
          const hx = rng.range(3, 5.2) * 0.5;
          const ang = rng.range(-0.5, 0.5);
          const ca = dcos(ang);
          const sa = dsin(ang);
          const ax = x - ca * hx;
          const az = z - sa * hx;
          const bx = x + ca * hx;
          const bz = z + sa * hx;
          const rr = 0.42;
          for (let s = 0; s <= 4; s++) {
            const t = s / 4;
            if (!clearOf(ax + (bx - ax) * t, az + (bz - az) * t, rr)) return false;
          }
          add('log', ax, az, rr, 0.75, false, bx, bz);
          return true;
        }
        default:
          return false;
      }
    };

    // Soft snowmen: smash for points, slow you a little. Placed first, so the fill cannot crowd
    // Pinecrest's signature out.
    if (rng.chance(p.snowmanChance)) {
      const n = rng.int(1, 3);
      for (let k = 0; k < n; k++) {
        const z = z0 + rng.next() * CHUNK_LEN;
        const x = this.centerX(z) + rng.signed() * this.halfWidth(z) * 0.8;
        if (clearOf(x, z, 0.65)) add('snowman', x, z, 0.65, 1.7, true);
      }
    }

    // Lanternfall's avenues: a pair of stone lamps either side of the line, down the length of a street. Laid
    // before the fill, so nothing crowds a lamp out of its row.
    if (p.biome === 'lantern') {
      for (const sec of this.sections) {
        if (sec.kind !== 'street' || sec.z1 <= z0 || sec.z0 >= z1) continue;
        const first = sec.z0 + LAMP_LEAD;
        for (let k = Math.max(0, Math.ceil((z0 - first) / LAMP_STEP)); first + k * LAMP_STEP < Math.min(z1, sec.z1 - LAMP_TAIL); k++) {
          const z = first + k * LAMP_STEP;
          const off = LAMP_R + SAFE_LANE + EARLY_MARGIN * (1 - diff) + this.shapeAt(z).lane + LAMP_GAP;
          for (let side = -1; side <= 1; side += 2) if (clearOf(this.safeX(z) + side * off, z, LAMP_R)) add('lantern', this.safeX(z) + side * off, z, LAMP_R, 1.4);
        }
      }
    }

    if (template === 1 && obsMul >= 0.5) {
      // Forest slalom: staggered rows of tall obstacles leaving the lane open.
      let z = z0 + rng.range(2, 8);
      let flip = rng.chance(0.5) ? 1 : -1;
      while (z < z1 - 2) {
        const sx = this.safeX(z);
        const cx = this.centerX(z);
        const hw = this.halfWidth(z);
        const n = rng.int(1, 2 + Math.floor(diff * 2));
        for (let k = 0; k < n; k++) {
          const off = SAFE_LANE + 1.4 + rng.range(0, 5) + k * rng.range(3.5, 6);
          const x = sx + flip * off;
          if (Math.abs(x - cx) > hw + 0.5) continue;
          placeOne(rng.pick(tallKinds), x, z + rng.range(-1.5, 1.5));
        }
        flip = -flip;
        z += rng.range(9, 15) - diff * 3;
      }
    }

    let tries = target * 6;
    let placed = obs.length;
    while (placed < target && tries-- > 0) {
      const z = z0 + rng.next() * CHUNK_LEN;
      const x = this.centerX(z) + rng.signed() * (this.halfWidth(z) + 0.5);
      let kind: ObstacleKind;
      const roll = rng.next();
      if (template === 2) kind = roll < 0.75 ? rng.pick(lowKinds) : rng.pick(tallKinds);
      else if (template === 1) kind = roll < 0.75 ? rng.pick(tallKinds) : rng.pick(lowKinds);
      else kind = roll < 0.55 ? rng.pick(tallKinds) : rng.pick(lowKinds);
      if (placeOne(kind, x, z)) placed++;
    }

    // Pickets down the corridor's middle: the safe line weaves past them, so nobody finishes by letting go.
    // Nothing here before the first leap has been ridden: the first minute stays open.
    if (z0 >= this.layout.picketsFrom && obsMul >= 0.5) {
      for (let z = z0 + rng.range(4, 20); z < z1 - 1; z += rng.range(26, 40) - diff * 10) {
        const roll = rng.next();
        placeOne(roll < 0.6 ? rng.pick(tallKinds) : rng.pick(lowKinds), this.centerX(z) + rng.range(-2.6, 2.6), z);
      }
    }

    // A split: a line of trees down the middle. The safe line keeps to one side; the other side is
    // a second way down, open but not promised.
    for (let z = z0 + rng.range(1, 5); z < z1; z += rng.range(4.5, 7)) {
      if (this.shapeAt(z).split < 0.3) continue;
      placeOne(rng.pick(tallKinds), this.centerX(z) + rng.range(-1.6, 1.6), z);
    }

    // A tree run: both sides of the lane lined close, and a second rank behind.
    for (let z = z0 + rng.range(0.5, 2.5); z < z1; z += rng.range(3.4, 4.6)) {
      const sec = this.section(z);
      if (sec.kind !== 'treerun' || z < sec.z0 + sec.blend) continue;
      const sx = this.safeX(z);
      const near = SAFE_LANE + EARLY_MARGIN * (1 - diff) + 1.05;
      for (let side = -1; side <= 1; side += 2) {
        const off = near + rng.range(0.05, 0.8);
        placeOne(rng.pick(tallKinds), sx + side * off, z + rng.range(-0.8, 0.8));
        if (rng.chance(0.65)) placeOne(rng.pick(tallKinds), sx + side * (off + rng.range(2.6, 4)), z + rng.range(-1.6, 1.6));
      }
    }

    // A fork: the channels' outer sides are tree-lined too, and the risk line is not clear.
    for (let z = z0 + rng.range(1, 6); z < z1; z += rng.range(6.5, 9)) {
      const sh = this.shapeAt(z);
      if (sh.ridge < 0.8 * RIDGE_H) continue;
      const cx = this.centerX(z);
      const hw = this.halfWidth(z);
      for (let side = -1; side <= 1; side += 2) placeOne(rng.pick(tallKinds), cx + side * (hw - rng.range(0.6, 1.6)), z + rng.range(-1, 1));
    }
    for (const r of this.plan.risks) {
      if (r.z < z0 || r.z >= z1) continue;
      const alt = this.altX(r.z);
      if (alt === null) continue;
      const kind = r.tall ? rng.pick(tallKinds) : lowKinds.filter((k) => k !== 'log')[0];
      laying = true;
      placeOne(kind, alt + r.off, r.z);
      laying = false;
    }

    // Rocks close beside the narrow track, one side and then the other (ghosttracks.ts): in the open, where things stand at all,
    // and never in the first half minute.
    if (tracks !== null) {
      for (const s of tracks.spans) {
        if (s.kind !== 'snow' || s.z1 <= z0 || s.z0 >= z1 || s.z0 < 480) continue;
        const bare = (z: number): boolean => this.shapeAt(z).obstacles < 0.1 && p.biome !== 'gullhaven';
        const stones = lowKinds.filter((q) => q !== 'log');
        // What the two part around: an outcrop in the middle, where a sled nobody steers runs onto it.
        for (let k = 0; k < 4; k++) {
          const z = s.z0 + (s.z1 - s.z0) * (0.38 + 0.08 * k);
          if (z < z0 || z >= z1 || bare(z)) continue;
          const a = tracks.wideX(z);
          const b = tracks.narrowX(z);
          // (The room between them, clear of both, and as big a stone as it holds.)
          const lo = SAFE_LANE + EARLY_MARGIN * (1 - this.difficulty(z)) + this.shapeAt(z).lane + 0.05;
          const room = Math.abs(b - a) - lo - TRACK.clear - 0.05;
          const r = Math.min(1.35, room / 2);
          if (r < 0.7) continue;
          const at = a + Math.sign(b - a) * (lo + r + (room - 2 * r) * hashFloat(this.seed, s.index, k, 0x67a5));
          add(k === 1 && p.biome !== 'gullhaven' ? rng.pick(tallKinds) : rng.pick(stones), at, z, k === 1 ? Math.min(r, 0.95) : r, rng.range(1, 1.5));
        }
        for (let k = 0; k < 6; k++) {
          const z = s.z0 + (s.z1 - s.z0) * (0.26 + 0.1 * k) + 8 * (hashFloat(this.seed, s.index, k, 0x67a4) - 0.5);
          if (z < z0 || z >= z1 || bare(z)) continue;
          const r = rng.range(0.75, 1.05);
          const x = tracks.narrowX(z) + ((k & 1) === 0 ? s.side : -s.side) * (r + TRACK.clear + TRACK.flank * rng.next());
          if (clearOf(x, z, r)) add(rng.pick(stones), x, z, r, rng.range(0.8, 1.25));
        }
      }
    }

    // Spirit gates: two pillars straddling the safe line.
    if (p.gateChance > 0 && rng.chance(p.gateChance)) {
      const gz = z0 + rng.range(10, 54);
      const sx = this.safeX(gz);
      const half = SAFE_LANE + 0.45 + 0.75 + EARLY_MARGIN * (1 - diff);
      const gx = sx + rng.range(-0.6, 0.6);
      const x1 = gx - half;
      const x2 = gx + half;
      if (clearOf(x1, gz, 0.45) && clearOf(x2, gz, 0.45)) {
        add('pillar', x1, gz, 0.45, 5);
        add('pillar', x2, gz, 0.45, 5);
        chunk.gates.push({ id: i * 8, x1, x2, z: gz });
      }
    }

    // (Round 9: what a new mountain stands on its own ground, by the same rule for room.)
    if (this.kit?.obstacles) this.kit.obstacles(this, chunk, rng, { clearOf, add: (kind, x, z, r, h) => void add(kind, x, z, r, h) }, diff);
    this.placeLights(chunk, rng, diff);
    return chunk;
  }

  /** Where the charm gates stand (charms.ts, round 8): on the start's run-in, and GATE_PAST_LINE past each stage
   *  line, inside the calm threshold the course lays there. Index 0 is the course's own, always START_GATE_Z: a run
   *  inside the window may put its first gate elsewhere (charms.ts FIRST_GATE_Z, Lanternfall's at 575 m from a save's
   *  run 2), so anything drawn or said at a run's first gate reads the run's, sim.gate0 or sim.charmGates[0], never
   *  this. (Round 12, f3, the critics' recheck2 d5.) */
  get charmGateZs(): readonly number[] {
    return this.stages.map((st) => (st.index === 0 ? START_GATE_Z : st.z0 + GATE_PAST_LINE));
  }

  /** The sky gates, one a stage: over the stage's most open online kicker past the first 800 m, set for a
   *  boosted pop at 30 m/s, where a plain flight passes about 2 m under its rim. Worked out once,
   *  whole-course (a few chunks' features), on first ask. */
  get stageGates(): readonly SkyGate[] {
    if (this.stageGateList) return this.stageGateList;
    this.section(0);
    const out: SkyGate[] = [];
    for (const st of this.stages) {
      let best: { r: Ramp; room: number } | null = null;
      for (const k of this.plan.kicks) {
        if (k.z < Math.max(this.layout.kickFrom, st.z0) || k.z >= st.z1 - 80) continue;
        const r = this.zones(Math.floor(k.z / CHUNK_LEN)).ramps.find((q) => q.online && Math.abs(q.z - k.z) < 0.01);
        if (!r) continue;
        const room = k.flight + (k.big ? 20 : 0);
        if (!best || room > best.room) best = { r, room };
      }
      if (!best) continue;
      const r = best.r;
      const lipZ = r.z + r.len;
      const lipY = this.ground(r.x, lipZ - 0.05);
      const face = (2 * r.h) / r.len + (this.baseY(lipZ) - this.baseY(lipZ - 1));
      const t = GATE_REACH / KICK_V;
      const vy = KICK_V * face + (POP_BASE + POP_CHARGE * GATE_CHARGE) * POP_RAMP;
      const lean = (this.safeX(lipZ + 1) - this.safeX(lipZ - 1)) / 2;
      out.push({ id: st.index, stage: st.index, x: r.x + lean * GATE_REACH, y: lipY + vy * t - 0.5 * G * t * t, z: lipZ + GATE_REACH, r: GATE_R });
    }
    this.stageGateList = out;
    return out;
  }

  private stageGateList: SkyGate[] | null = null;

  /** Every ring of light to fly, in order down the course: the stages' sky gates and the set pieces' ring
   *  lines (moments.ts), so everything that draws or flies a ring reads one list. A stage's own gate is the one
   *  with no `moment`. (The set pieces read the course's chunks, whose lights read the stage gates: those come
   *  first, on their own.) */
  get skyGates(): readonly SkyGate[] {
    if (this.gateList) return this.gateList;
    const out: SkyGate[] = [...this.stageGates];
    for (const m of momentPlays(this)) out.push(...m.rings);
    out.sort((a, b) => a.z - b.z);
    this.gateList = out;
    return out;
  }

  private gateList: SkyGate[] | null = null;

  /** Wall lines: a run of sparks up the outside berm of a long bend, where a sled riding the wall goes and
   *  nobody else does. One in most open sections that bend enough, whole-course, on first ask. */
  get wallLines(): readonly { z0: number; side: 1 | -1 }[] {
    if (this.walls) return this.walls;
    this.section(0);
    const out: { z0: number; side: 1 | -1 }[] = [];
    const rng = new Rng(hash32(this.seed, 0x3a11));
    for (const sec of this.sections) {
      if (sec.z0 < 500 || sec.z1 > this.finishZ - 60 || !WALL_KINDS.has(sec.kind)) continue;
      let pick: { z: number; bend: number } | null = null;
      for (let z = sec.z0 + sec.blend; z < sec.z1 - 40; z += 6) {
        if (this.hits(this.plan.busy, z - 4, z + 34) || this.edgeLimit(z) < 4) continue;
        const bend = this.centerX(z + 30) + this.centerX(z - 30) - 2 * this.centerX(z);
        if (Math.abs(bend) > 0.12 && (!pick || Math.abs(bend) > Math.abs(pick.bend))) pick = { z, bend };
      }
      if (pick && rng.chance(0.85)) out.push({ z0: pick.z, side: pick.bend > 0 ? -1 : 1 });
    }
    this.walls = out;
    return out;
  }

  private walls: { z0: number; side: 1 | -1 }[] | null = null;

  /** The core ride's wall lines: light up a bank and back down off it, one about every WALL_LINE_EVERY metres of the
   *  five wherever the wall is tall enough and nothing else is going on, from side to side down the course. */
  get wallRuns(): readonly { z0: number; side: 1 | -1 }[] {
    if (this.runs) return this.runs;
    const out: { z0: number; side: 1 | -1 }[] = [];
    if (this.core && this.kit === null) {
      this.section(0);
      const great = this.greatKick?.z ?? -1e9;
      let side: 1 | -1 = hash32(this.seed, 0x3a12) & 1 ? 1 : -1;
      for (let z = 330; z < this.finishZ - 160; z += 12) {
        const end = z + WALL_LINE_N * WALL_LINE_STEP;
        // (The bank is outside the corridor: what stands on the line below does not trouble it. A narrows, a rock field and a
        // ledge's lip do.)
        if (this.hits(this.plan.narrow, z - 10, end + 20) || this.hits(this.plan.fields, z - 10, end + 20)) continue;
        if (this.plan.ledges.some((l) => l.z > z - 60 && l.z < end + 40)) continue;
        if (z < great + GREAT_RAMP.clear && end > great - GREAT_RAMP.before) continue;
        if (this.pipes.some((p) => z < p.z1 + 30 && end > p.z0 - 30)) continue;
        if (this.edgeLimit(z) < 5.5 || this.edgeLimit((z + end) / 2) < 5.5 || this.edgeLimit(end) < 5.5) continue;
        // (Up the outside of a bend where there is one: the wall is already coming to meet the rider.)
        const bend = this.centerX(z + 60) + this.centerX(z) - 2 * this.centerX(z + 30);
        if (Math.abs(bend) > 0.25) side = bend > 0 ? -1 : 1;
        out.push({ z0: z, side });
        side = side > 0 ? -1 : 1;
        z += WALL_LINE_EVERY - 12;
      }
    }
    this.runs = out;
    return out;
  }

  private runs: { z0: number; side: 1 | -1 }[] | null = null;

  /** The lights that charge the lantern. Every one sits on a choice: the run-in's swing teaches steering; the
   *  rest are where only a brave or a skilled line goes (a boosted pop's arc and its sky gate, a leap's apex,
   *  the fork's ice, a rail's top, a wall's berm, a squeeze between two trunks, a line that tempts you wide).
   *  The plain safe line carries almost none: holding it is safe, not charged. */
  private placeLights(chunk: Chunk, rng: Rng, diff: number): void {
    const lights = chunk.lights;
    let id = chunk.index * 64;
    const blocked = (x: number, z: number): boolean => {
      for (const o of chunk.obstacles) {
        const dx = o.x - x;
        const dz = o.z - z;
        if (dx * dx + dz * dz < (o.r + 1.1) * (o.r + 1.1)) return true;
      }
      return this.edgeExcess(x, z) > 0.5;
    };
    const inChunk = (z: number): boolean => z >= chunk.z0 && z < chunk.z1;
    if (chunk.z0 < 40 || chunk.z0 >= this.finishZ) return;

    // The run-in's light line swings side to side across the safe line: a first run learns to steer on it,
    // and lights most of its first lantern doing so.
    const run = this.layout.lightRun;
    for (let k = 0; run && k * run.step < run.len; k++) {
      const z = run.z + k * run.step;
      if (!inChunk(z)) continue;
      const u = (k * run.step) / run.wave;
      lights.push({ id: id++, x: this.safeX(z) + 3.6 * dsin(TAU * u), z, hover: 0.8, value: 1 });
    }

    // Down the fork's risk line: sparks on the ice and a great light at its middle, the pay for taking it.
    for (let z = chunk.z0 + 5; z < chunk.z1; z += 11) {
      const sh = this.shapeAt(z);
      if (sh.ridge < 0.8 * RIDGE_H) continue;
      const alt = this.altX(z);
      if (alt === null || blocked(alt, z)) continue;
      const sec = this.section(z);
      const mid = Math.abs(z - (sec.z0 + sec.blend + sec.z1) / 2) < 6;
      lights.push({ id: id++, x: alt, z, hover: 0.8, value: mid ? 3 : 1 });
    }

    // Along a leap's flight at 30 m/s, with a great light near its top: everybody flies a leap, and the one
    // who holds a straight line through the air takes all of it.
    for (const l of this.plan.leaps) {
      if (l.z + 66 < chunk.z0 || l.z >= chunk.z1) continue;
      const lipY = this.baseY(l.z);
      const sx = this.safeX(l.z);
      const lean = (this.safeX(l.z + 1) - this.safeX(l.z - 1)) / 2;
      // (Round 8: the line starts on the snow before the lip, so from the run-in it reads as one trail over the
      // edge, not as lights hanging in the sky before it: round 7's open item 14.)
      for (const back of [24, 16, 8]) {
        const z = l.z - back;
        if (!inChunk(z) || blocked(this.safeX(z), z)) continue;
        lights.push({ id: id++, x: this.safeX(z), z, hover: 0.8, value: 1 });
      }
      for (let k = 1; k <= 6; k++) {
        const t = 0.2 + (k - 1) * 0.32;
        const z = l.z + 30 * t;
        if (!inChunk(z)) continue;
        const y = lipY - LIP_SLOPE * 30 * t - 4.9 * t * t;
        const x = sx + lean * 30 * t;
        lights.push({ id: id++, x, z, hover: y - this.ground(x, z), value: k === 2 ? 3 : 1 });
      }
    }

    // The high line over every online kicker: the arc of a boosted pop, well over a plain flight. Over the
    // stage's sky gate the arc leads into the ring instead.
    for (const r of chunk.zones.ramps) {
      if (!r.online) continue;
      const lipZ = r.z + r.len;
      const lipY = this.ground(r.x, lipZ - 0.05);
      const face = (2 * r.h) / r.len + (this.baseY(lipZ) - this.baseY(lipZ - 1));
      const v = lerp(28, 31, diff);
      const vy = v * face + (POP_BASE + POP_CHARGE * 0.55) * POP_RAMP;
      const lean = (this.safeX(lipZ + 1) - this.safeX(lipZ - 1)) / 2;
      const gated = this.stageGates.some((g) => Math.abs(g.z - (lipZ + GATE_REACH)) < 1);
      for (let k = 1; k <= 5; k++) {
        const t = k * (gated ? 0.12 : 0.2);
        const z = lipZ + v * t;
        const x = r.x + lean * v * t;
        const y = lipY + vy * t - 4.9 * t * t;
        const hover = y - this.ground(x, z);
        if (hover < 2.2 || !inChunk(z)) continue;
        lights.push({ id: id++, x, z, hover: Math.min(hover, 11), value: k === 3 && !gated ? 3 : 1 });
      }
    }

    // On a rail's top, only for a sled grinding it (a sled on the snow beside it passes under).
    for (const rl of this.plan.rails) {
      for (const u of [0.5, 0.72, 0.94]) {
        const z = rl.z0 + (rl.z1 - rl.z0) * u;
        if (!inChunk(z)) continue;
        lights.push({ id: id++, x: rl.x0 + (rl.x1 - rl.x0) * u, z, hover: rl.h + 1.3, value: 1 });
      }
    }

    // Through each place, a line of its own: a weave between a street's lanterns, a thread down a tunnel to
    // a great light at its mouth, an S across a lake's ice, a line along a bridge's edge, a swing through a
    // ravine. Off the safe line by design, so taking it is a choice made at speed, beside the walls.
    for (const sec of this.sections) {
      const look = PLACE_LINES[sec.kind];
      if (!look || sec.z1 < chunk.z0 || sec.z0 + sec.blend > chunk.z1) continue;
      const body = sec.z0 + sec.blend;
      const last = sec.z1 - 12;
      const n = Math.floor((last - body) / look.step);
      const side = hash32(this.seed, Math.round(body)) & 1 ? 1 : -1;
      for (let k = 0; k <= n; k++) {
        const z = body + k * look.step;
        if (!inChunk(z)) continue;
        const room = Math.max(0, this.halfWidth(z) - 1.6);
        const x = this.safeX(z) + side * room * look.amp * dsin((TAU * (z - body)) / look.wave);
        if (blocked(x, z)) continue;
        lights.push({ id: id++, x, z, hover: 0.8, value: k === n || (look.great && k === Math.round(n * 0.6)) ? 3 : 1 });
      }
    }

    // Up the outside berm of a long bend: a wall ride's line.
    for (const w of this.wallLines) {
      for (let k = 0; k < 6; k++) {
        const z = w.z0 + k * 5.5;
        if (!inChunk(z)) continue;
        const x = this.centerX(z) + w.side * (this.halfWidth(z) + 2.1);
        lights.push({ id: id++, x, z, hover: 0.9, value: k === 5 ? 3 : 1 });
      }
    }

    // (Along each big wall, up to where a launch is worth most and no further: the great light is the place to let go.)
    for (const w of this.bigWalls) {
      const n = Math.max(6, Math.round((w.z1 - w.z0) / 8));
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n;
        const z = w.z0 + u * (w.z1 - w.z0);
        if (!inChunk(z)) continue;
        const e = 3 + 12 * dsin((TAU / 4) * Math.min(1, u * 1.35));
        lights.push({ id: id++, x: this.centerX(z) + w.side * (this.halfWidth(z) + e), z, hover: 1, value: k === n - 1 ? 3 : 1 });
      }
    }

    // (The core ride: up a wall and back down off it, the great light where it drops in.)
    for (const w of this.wallRuns) {
      for (let k = 0; k < WALL_LINE_N; k++) {
        const z = w.z0 + k * WALL_LINE_STEP;
        if (!inChunk(z)) continue;
        const e = WALL_LINE_TOP * dsin(((TAU / 2) * (k + 0.5)) / WALL_LINE_N);
        const x = this.centerX(z) + w.side * (this.halfWidth(z) + e);
        lights.push({ id: id++, x, z, hover: 0.9, value: k === WALL_LINE_N - 1 ? 3 : 1 });
      }
    }

    // A line that tempts you off the safe one, past the first 400 m: a first run learns the line first.
    if (chunk.z0 >= 400 && rng.chance(0.55)) {
      const startZ = chunk.z0 + rng.range(4, 30);
      const n = rng.int(4, 6);
      const off = rng.signed() * this.halfWidth(startZ) * 0.62;
      const sway = rng.range(-0.08, 0.08);
      for (let k = 0; k < n; k++) {
        const z = startZ + k * 3.6;
        const x = this.centerX(z) + off + sway * k * 3.6;
        if (blocked(x, z)) continue;
        lights.push({ id: id++, x, z, hover: 0.8, value: 1 });
      }
    }

    // A great light squeezed between two obstacles: a whisker's line.
    if (chunk.obstacles.length >= 2 && rng.chance(0.2 + 0.2 * diff)) {
      const a = rng.pick(chunk.obstacles);
      let best: Obstacle | null = null;
      let bestD = 1e9;
      for (const o of chunk.obstacles) {
        if (o === a) continue;
        const ddx = o.x - a.x;
        const ddz = o.z - a.z;
        const d = ddx * ddx + ddz * ddz;
        if (d < bestD) {
          bestD = d;
          best = o;
        }
      }
      if (best && bestD < 64) {
        const x = (a.x + best.x) / 2;
        const z = (a.z + best.z) / 2;
        if (!blocked(x, z)) lights.push({ id: id++, x, z, hover: 0.9, value: 3 });
      }
    }
    // (Round 9: a new mountain's own lights, numbered on from the chunk's.)
    if (this.kit?.lights) this.kit.lights(this, chunk, rng, diff, (x, z, hover, value) => void lights.push({ id: id++, x, z, hover, value }));
  }

  // ---------------------------------------------------------------- round 9: what a new mountain's kit answers

  /** The centre line's slope dx/dz at z: a new mountain's own (the track's p), 0 on the five (which never ask). */
  channelSlope(z: number): number {
    return this.kit?.slope ? this.kit.slope(this, z) : 0;
  }

  /** Upward acceleration of the air at (x, y, z), m/s^2 at full gravity (0 on a course with no lift). */
  liftAt(x: number, y: number, z: number): number {
    return this.kit?.lift ? this.kit.lift(this, x, y, z) : 0;
  }

  /** A lift column's middle at z, or null. */
  liftX(z: number): number | null {
    return this.kit?.liftX ? this.kit.liftX(this, z) : null;
  }

  /** The street at z where rows of roofs stand either side of it (Gablefall's), or null: no street (and none on the five). */
  streetAt(z: number): Street | null {
    return this.kit?.street ? this.kit.street(this, z) : null;
  }

  /** The line a rider of this kind rides at z here and now: the kit's, or the safe line. */
  lineFor(z: number, r: KitRider): number {
    return this.kit?.lineFor ? this.kit.lineFor(this, z, r) : this.safeX(z);
  }

  /** The track's settling line for a speed (the Old Run), or the safe line. */
  raceX(z: number, v: number): number {
    return this.kit?.raceX ? this.kit.raceX(this, z, v) : this.safeX(z);
  }

  /** Where a pop pays, from z0 to z1 (a kit's; none on the five). */
  lips(z0: number, z1: number): readonly { z: number; x0: number; x1: number }[] {
    return this.kit?.lips ? this.kit.lips(this, z0, z1) : [];
  }
}

const NO_PIPES: readonly Pipe[] = [];
/** The most of the hill a stage's last wall takes, from its threshold's head (m). */
const STAGE_WALL = 348;

/** The rules a course is laid by: the plain one, the core ride's (true), the big walls' over it (2), or the Ghost Tracks'
 *  over those (3). */
export type CourseRules = boolean | 2 | 3;

/** Shared course cache so worker replays and the live run reuse generated chunks. */
const courses = new Map<number, Course>();
/** Eight mountains, the day's, and the old rules' ground under a few old records. */
const COURSES_KEPT = 14;
let lastCourse: Course | null = null;
export function courseFor(seed: number, starter = false, core: CourseRules = false): Course {
  // (A short first run's course is another one: its key stands past every seed's 32 bits.)
  const key = (seed >>> 0) + (starter ? 4294967296 : 0) + (core === 3 ? 25769803776 : core === 2 ? 17179869184 : core ? 8589934592 : 0);
  let c = courses.get(key);
  if (c) {
    // (The one asked for longest ago goes, not the first made: the mountain being ridden was dropped once the title had
    // looked at eight others, so every press of Again built it afresh. DECISIONS 518.)
    if (c !== lastCourse) {
      courses.delete(key);
      courses.set(key, c);
    }
  } else {
    c = new Course(seed, starter, core);
    courses.set(key, c);
    if (courses.size > COURSES_KEPT) {
      const first = courses.keys().next().value;
      if (first !== undefined && first !== key) courses.delete(first);
    }
  }
  lastCourse = c;
  return c;
}
