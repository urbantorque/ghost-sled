// The garage (round 9, the shop lane; round 6's shelves grown into a place). Every piece is bought with gifts,
// found on an Almanac page, earned from a mountain's mastery board or a month's chapter, and every one is a look
// or a sound, never an edge: nothing here reaches the sim, a sled's handling or the lantern, and nothing a ghost
// wears or makes. The rider's vermillion stays the player's signal (ART.md sections 1 and 5), so pieces differ by
// silhouette, material, pattern, motion and light, never by a new hue: a hat by its outline from behind, a scarf
// by how many tails and of what form, what weights their ends and a pattern in value (cream or ink) that the
// Spirit Flow burn keeps; a trail by its shape and how it moves in the air (never a mark on the snow: DECISIONS
// 392), in the lantern's warm family only; a sound is the audio lane's (sledsounds.ts).
//
// Round 9's second pass (notes/r9-shop.md): the five hats two critics could not tell apart were reworked (the
// Bobble Crown read as The Twelve's crown and is now a hem of bobbles hanging round the back; the Twin Pom's poms
// hang over the ears), today's four look-alike trails became four shapes, and the near-duplicates catalogue.ts
// listed went. An id a save may hold is never taken away: a reworked piece keeps its id under its new look.
//
// Pure data: no DOM, render or audio engine imports.

import { SLED_SOUNDS, type SledSoundId } from '../audio/sledsounds';
import { type From, fromWords, itemLine } from '../ui/deck/garage';
import type { Reach } from './reached';

export type ShelfId = 'scarf' | 'hat' | 'trail' | 'sound';

/** Where a piece comes from. A shop piece's price is on the def; a found piece's price is 0 (a chapter's is its
 *  price on the shelf from its month, and its page gives it too). */
export type Source =
  | { kind: 'free' }
  | { kind: 'shop' }
  /** Found on an Almanac page, never sold. */
  | { kind: 'almanac'; page: number }
  /** A mountain's set: earned at a third, two thirds and all of its mastery board. Never sold. */
  | { kind: 'set'; mountain: string; piece: 0 | 1 | 2 }
  /** A month's chapter: sold from its month on, and found on its page. */
  | { kind: 'chapter'; month: number }
  /** No longer sold or found (round 9, G6: one of a pair the critics could not tell apart, or a month's scarf): a save
   *  that holds it keeps it and wears it, as round 8's chapter paints are kept, and its id is never given to another
   *  piece. It shows on a shelf only to a rider who holds it. */
  | { kind: 'kept' };

/** The scarf's accent: none, a cream knit or an ink knit (ART.md section 5: at most one). */
export type ScarfAccent = 'none' | 'cream' | 'ink';
/** The knit's pattern, along each tail (rows) and across it (the edges and the middle). */
export type ScarfPattern =
  | 'tipStripes'
  | 'bars'
  | 'tip'
  | 'bands'
  | 'rib'
  | 'plain'
  | 'piping'
  | 'chevron'
  | 'braid'
  | 'graded'
  | 'rays'
  | 'flameBand'
  | 'dots'
  | 'crescent'
  | 'holes'
  | 'fold'
  | 'scallop'
  | 'teeth'
  /** Even cream and red stripes across it all down its length, a market awning's (Gablefall's set). */
  | 'awning';
/** How many tails, and of what lengths: two (one a little longer, a real knot off centre), one long and one short,
 *  four (two pairs), or one thick rope. */
export type ScarfForm = 'two' | 'long' | 'four' | 'one';
/** What weights each tail's end. */
export type ScarfEnds = 'none' | 'fringe' | 'pom' | 'lamp' | 'ball' | 'drop' | 'point' | 'flame' | 'tassel' | 'bell' | 'fork' | 'valance';

export interface ScarfDef {
  id: string;
  name: string;
  blurb: string;
  price: number;
  /** Tail length against the classic (1). */
  length: number;
  /** Ribbon width against the classic (1). */
  width: number;
  pattern: ScarfPattern;
  accent: ScarfAccent;
  /** A fringe of strands at each tip (round 6's field; true when `ends` is a fringe). */
  tassels: boolean;
  form: ScarfForm;
  ends: ScarfEnds;
  /** A big bow at the throat over the knot. */
  bow?: boolean;
  source: Source;
}

/** A hat's silhouette (meshes.ts playerHat builds each). */
export type HatId = 'beanie' | 'watch' | 'twinpom' | 'trapper' | 'bobbles' | 'chullo' | 'longcap' | 'muffs' | 'downcap' | 'twintails';

export interface HatDef {
  id: HatId;
  name: string;
  blurb: string;
  price: number;
  source: Source;
}

/** A trail's shapes (render/trailforms.ts draws them): flat cut shapes, each with a body and an edge in the warm
 *  family. */
export type FlakeShape =
  | 'snowflake'
  | 'petal'
  | 'leaf'
  | 'strip'
  | 'ember'
  | 'ray'
  | 'icicle'
  | 'drop'
  | 'blossom'
  | 'tongue'
  | 'sun'
  | 'bow'
  | 'fan'
  | 'crescent'
  | 'hollow'
  | 'ball'
  | 'star'
  | 'crane'
  | 'frond'
  | 'lantern'
  | 'spark'
  | 'arcs'
  | 'gull'
  | 'pinwheel';
/** How a shape moves once it leaves the sled: falls fluttering and turning, sails out flat and spinning, rises,
 *  is flicked up and out and falls, drops from the stern and bursts, pops out sideways and drifts, rolls along the
 *  snow, bobs behind and winks out, tumbles end over end, bounds alongside in arcs, rings out behind and widens
 *  (facing the lens, as a bell's peal), or hangs in the wind beside the rider and peels away. */
export type FlakeMotion = 'flutter' | 'sail' | 'rise' | 'flick' | 'drop' | 'pop' | 'roll' | 'bob' | 'tumble' | 'hop' | 'peal' | 'hang';

export type TrailForm =
  | { kind: 'flakes'; shape: FlakeShape; motion: FlakeMotion; rate: number; size: number; body: string; edge: string; glow?: boolean }
  /** Two ribbons of light off the runners' tails that rise and bend with the carve and hang a second and a half. */
  | { kind: 'ribbons'; head: string; tail: string }
  /** Strings of cut shapes streaming back off the stern on a line that flies and swings. */
  | { kind: 'kites'; shape: 'bow' | 'star'; body: string; alt: string }
  /** Three soft lights that loop round the rider and follow. */
  | { kind: 'moths'; body: string }
  /** A paper lantern riding behind on a line, its light on the snow. */
  | { kind: 'keeper'; body: string };

export type TrailId = string;

export interface TrailDef {
  id: TrailId;
  name: string;
  blurb: string;
  price: number;
  /** The spray's tint (mixed into the snow's white), '' for plain snow. */
  tint: string;
  /** How much of the tint the spray takes, 0 to 1. */
  tintK: number;
  /** Motes the runners throw, '' for none. */
  mote: string;
  /** How many motes a second at cruise. */
  motes: number;
  /** How the motes move: flicked up off the runners, twinkling low beside the groove, or streaming straight back. */
  moteStyle: 'flick' | 'twinkle' | 'stream';
  /** The spray thrown up, against plain snow's (1): Honey Plume's rooster tail is twice as tall. */
  plume?: number;
  /** The trail's own shapes, or null for spray and motes only. */
  form: TrailForm | null;
  source: Source;
}

export interface SoundDef {
  id: SledSoundId;
  name: string;
  blurb: string;
  price: number;
  source: Source;
}

/** An ornament: what stands on a sled's stern post once its fourth tier is fitted (meshes.ts ornamentGeometry). The
 *  lamp is the post's own; the rest come from the mountains' sets, the months' chapters and the Almanac. */
export interface OrnamentDef {
  id: string;
  name: string;
  blurb: string;
  price: number;
  /** Lit from inside: it glows and lights the snow behind (Medium and High). */
  lit: boolean;
  source: Source;
}

const FREE: Source = { kind: 'free' };
const SHOP: Source = { kind: 'shop' };
/** No longer sold (round 9, G6): owners keep it. Its price stays as it was sold, for the record. */
const KEPT: Source = { kind: 'kept' };

// ---------------------------------------------------------------- scarves

const sc = (id: string, name: string, blurb: string, price: number, look: Partial<ScarfDef>, source: Source = SHOP): ScarfDef => {
  const ends = look.ends ?? 'none';
  return { id, name, blurb, price, length: 1, width: 1, pattern: 'plain', accent: 'none', form: 'two', ...look, ends, tassels: ends === 'fringe', source };
};

/** The classic knit comes first: every rider has it, and it is what the rider wore before round 6. */
export const SCARVES: readonly ScarfDef[] = [
  sc('classic', 'Classic Knit', itemLine('scarf', 'classic'), 0, { pattern: 'tipStripes' }, FREE),
  sc('creambar', 'Cream Bar', itemLine('scarf', 'creambar'), 80, { pattern: 'bars', accent: 'cream' }),
  // (Round 9, G6: five rounds of critics took the Chunky Rib for the Ink Bands and the Fringe Knit for the Long
  // Streamer at race distance, each fix to one pair making another; each is kept by those who hold it, no longer
  // sold. The Ink Bands and the Long Streamer stay: the outfit critics named the bands every time.)
  sc('chunky', 'Chunky Rib', itemLine('scarf', 'chunky'), 110, { pattern: 'rib', length: 0.62, width: 2.1 }, KEPT),
  sc('tassel', 'Fringe Knit', itemLine('scarf', 'tassel'), 150, { pattern: 'plain', accent: 'ink', length: 0.85, ends: 'fringe' }, KEPT),
  sc('inkband', 'Ink Bands', itemLine('scarf', 'inkband'), 190, { pattern: 'bands', accent: 'ink', length: 1.12 }),
  sc('snowtip', 'Snow Tip', itemLine('scarf', 'snowtip'), 240, { pattern: 'tip', accent: 'cream', length: 1.1, width: 1.2, ends: 'tassel' }),
  sc('streamer', 'Long Streamer', itemLine('scarf', 'streamer'), 300, { pattern: 'plain', width: 0.62, length: 1.45, form: 'long' }),
  sc('pomtails', 'Pom Tails', itemLine('scarf', 'pomtails'), 480, { pattern: 'tipStripes', accent: 'cream', length: 0.92, ends: 'pom' }),
  sc('rope', 'Rope Braid', itemLine('scarf', 'rope'), 640, { pattern: 'braid', accent: 'cream', length: 1.35, width: 1.6, form: 'one', ends: 'tassel' }),
  // The Almanac's, never sold.
  sc('almanacknot', 'Almanac Knot', itemLine('scarf', 'almanacknot'), 0, { pattern: 'tip', accent: 'ink', length: 0.62, width: 1.05, bow: true }, { kind: 'almanac', page: 17 }),
  sc('almanacveil', 'Night Veil', itemLine('scarf', 'almanacveil'), 0, { pattern: 'plain', length: 1.35, width: 0.62, ends: 'lamp' }, { kind: 'almanac', page: 42 }),
  // The mountains' sets.
  sc('firchevron', 'Fir Chevron', itemLine('scarf', 'firchevron'), 0, { pattern: 'chevron', accent: 'cream' }, { kind: 'set', mountain: 'pinecrest', piece: 0 }),
  sc('fangedge', 'Fang Edge', itemLine('scarf', 'fangedge'), 0, { pattern: 'teeth', accent: 'ink', ends: 'point', length: 1.05 }, { kind: 'set', mountain: 'frostfang', piece: 0 }),
  sc('ashmarket', 'Ash Market', itemLine('scarf', 'ashmarket'), 0, { pattern: 'flameBand', accent: 'ink', ends: 'flame', length: 0.95 }, { kind: 'set', mountain: 'ember', piece: 0 }),
  sc('petalhem', 'Petal Hem', itemLine('scarf', 'petalhem'), 0, { pattern: 'scallop', accent: 'cream', width: 1.15 }, { kind: 'set', mountain: 'sakura', piece: 0 }),
  sc('lamproad', 'Lamp Road', itemLine('scarf', 'lamproad'), 0, { pattern: 'graded', accent: 'cream', form: 'long', width: 0.9 }, { kind: 'set', mountain: 'lanternfall', piece: 0 }),
  // The three new mountains' sets (round 9, G6), each from its own world: the Old Run's bend bells, Gullhaven's fence
  // pennants, Gablefall's market awnings.
  sc('belltails', 'Bell Tails', itemLine('scarf', 'belltails'), 0, { pattern: 'plain', accent: 'cream', length: 1.2, ends: 'bell' }, { kind: 'set', mountain: 'oldrun', piece: 0 }),
  sc('pennants', 'Pennant Ribbons', itemLine('scarf', 'pennants'), 0, { pattern: 'tip', accent: 'cream', width: 0.66, length: 1.2, form: 'four', ends: 'fork' }, { kind: 'set', mountain: 'gullhaven', piece: 0 }),
  // (Its stripes read with the Fir Chevron, the Rope Braid and the Petal Hem as one candy-striped tail: the awning is
  // now its scalloped valance, hung wide across each tip.)
  sc('awning', 'Market Awning', itemLine('scarf', 'awning'), 0, { pattern: 'plain', accent: 'cream', width: 1.3, length: 0.95, ends: 'valance' }, { kind: 'set', mountain: 'gablefall', piece: 0 }),
  // The months' scarves (round 9, G6, DECISIONS 398's call): four critic rounds could not tell them apart at race
  // distance, so a month's chapter is its trail, its ornament and its title, and the page that gave its scarf gives
  // gifts. None was ever on sale (the chapters arrive from ROUND8_START), but a save that somehow holds one keeps it.
  sc('ch1scarf', 'Sunrise Bars', itemLine('scarf', 'ch1scarf'), 260, { pattern: 'rays', accent: 'cream' }, KEPT),
  sc('ch2scarf', 'Icicle Fringe', itemLine('scarf', 'ch2scarf'), 260, { pattern: 'tip', accent: 'cream', ends: 'point', length: 0.95 }, KEPT),
  sc('ch3scarf', 'Drip Hem', itemLine('scarf', 'ch3scarf'), 260, { pattern: 'tipStripes', ends: 'drop' }, KEPT),
  sc('ch4scarf', 'Blossom Knit', itemLine('scarf', 'ch4scarf'), 260, { pattern: 'dots', accent: 'cream', width: 1.1 }, KEPT),
  sc('ch5scarf', 'Ember Knit', itemLine('scarf', 'ch5scarf'), 260, { pattern: 'flameBand', accent: 'ink', ends: 'flame' }, KEPT),
  sc('ch6scarf', 'Midsummer Ribbons', itemLine('scarf', 'ch6scarf'), 260, { pattern: 'plain', width: 0.6, length: 1.15, form: 'four' }, KEPT),
  sc('ch7scarf', 'Market Tassels', itemLine('scarf', 'ch7scarf'), 260, { pattern: 'plain', accent: 'cream', length: 0.7, ends: 'tassel' }, KEPT),
  sc('ch8scarf', 'Folded Fan', itemLine('scarf', 'ch8scarf'), 260, { pattern: 'fold', width: 1.3, length: 0.9 }, KEPT),
  sc('ch9scarf', 'Crescent Knit', itemLine('scarf', 'ch9scarf'), 260, { pattern: 'crescent', accent: 'ink' }, KEPT),
  sc('ch10scarf', 'Hollow Stitch', itemLine('scarf', 'ch10scarf'), 260, { pattern: 'holes', accent: 'ink', width: 1.1 }, KEPT),
  sc('ch11scarf', 'Snowball Tails', itemLine('scarf', 'ch11scarf'), 260, { pattern: 'plain', accent: 'cream', ends: 'ball', length: 0.9 }, KEPT),
  sc('ch12scarf', 'Star Knit', itemLine('scarf', 'ch12scarf'), 260, { pattern: 'dots', accent: 'cream', length: 1.15, width: 0.9 }, KEPT),
];

// ---------------------------------------------------------------- hats

export const HATS: readonly HatDef[] = [
  { id: 'beanie', name: 'Pom Beanie', blurb: itemLine('hat', 'beanie'), price: 0, source: FREE },
  // (Round 9, G6: perched high on the crown, the hair showing round it; low and plain it read as the Trapper.)
  { id: 'watch', name: 'Watch Cap', blurb: itemLine('hat', 'watch'), price: 80, source: SHOP },
  { id: 'twinpom', name: 'Twin Pom', blurb: itemLine('hat', 'twinpom'), price: 110, source: SHOP },
  { id: 'trapper', name: 'Trapper', blurb: itemLine('hat', 'trapper'), price: 150, source: SHOP },
  // (Round 9, G6: the Bobble Hem's bobbles merged with the hood's fur in cream and with the hair in ink, and three
  // critic rounds took it for the Watch Cap; kept by those who hold it, no longer sold.)
  { id: 'bobbles', name: 'Bobble Hem', blurb: itemLine('hat', 'bobbles'), price: 200, source: KEPT },
  { id: 'chullo', name: 'Braided Chullo', blurb: itemLine('hat', 'chullo'), price: 260, source: SHOP },
  { id: 'longcap', name: 'Long Knit Cap', blurb: itemLine('hat', 'longcap'), price: 320, source: SHOP },
  { id: 'muffs', name: 'Pom Muffs', blurb: itemLine('hat', 'muffs'), price: 440, source: SHOP },
  { id: 'downcap', name: 'Down Cap', blurb: itemLine('hat', 'downcap'), price: 580, source: SHOP },
  { id: 'twintails', name: 'Twin Tails', blurb: itemLine('hat', 'twintails'), price: 700, source: SHOP },
];

// ---------------------------------------------------------------- trails

const tr = (id: string, name: string, blurb: string, price: number, look: Partial<TrailDef>, source: Source = SHOP): TrailDef => ({
  id,
  name,
  blurb,
  price,
  tint: '',
  tintK: 0,
  mote: '',
  motes: 0,
  moteStyle: 'flick',
  form: null,
  ...look,
  source,
});
const flakes = (shape: FlakeShape, motion: FlakeMotion, rate: number, size: number, body: string, edge: string, glow = false): TrailForm => ({ kind: 'flakes', shape, motion, rate, size, body, edge, glow });

// The warm family (ART.md 5): paper and cream, honey, gold, marigold and amber. Never mint, rose, coral or
// vermillion (tests/garage.test.ts holds every colour here to hue 30 to 60 or barely tinted).
const PAPER = '#FFF4DE';
const CREAMY = '#FFE9C2';
const GOLD = '#F5C542';
const MARIGOLD = '#FFD34D';
const AMBER = '#FFA545';
const HONEY = '#FFE6B3';

export const TRAILS: readonly TrailDef[] = [
  tr('powder', 'Fresh Powder', itemLine('trail', 'powder'), 0, {}, FREE),
  tr('honey', 'Honey Plume', itemLine('trail', 'honey'), 80, { tint: '#FFE2A8', tintK: 0.7, plume: 2 }),
  // (Round 9, G6: too few sparks to see at race distance in five rounds, and the only way to show them, bigger
  // glowing drops arcing off the runners, is Ember Peak's Lava Drops; kept by those who hold it, no longer sold.)
  tr('sparks', 'Lantern Sparks', itemLine('trail', 'sparks'), 130, { tint: '#FFF1D6', tintK: 0.2, mote: MARIGOLD, motes: 140, moteStyle: 'flick' }, KEPT),
  tr('glints', 'Gold Leaf', itemLine('trail', 'glints'), 180, { form: flakes('leaf', 'rise', 34, 0.2, GOLD, '#FFF0B8', true) }),
  tr('stardust', 'Paper Snow', itemLine('trail', 'stardust'), 250, { form: flakes('snowflake', 'flutter', 40, 0.24, PAPER, CREAMY) }),
  tr('comet', 'Comet Tail', itemLine('trail', 'comet'), 340, { form: { kind: 'ribbons', head: AMBER, tail: MARIGOLD } }),
  tr('petals', 'Petal Drift', itemLine('trail', 'petals'), 450, { form: flakes('petal', 'sail', 42, 0.2, PAPER, GOLD) }),
  tr('streamers', 'Paper Streamers', itemLine('trail', 'streamers'), 580, { form: flakes('strip', 'tumble', 26, 0.26, CREAMY, PAPER) }),
  tr('kitetails', 'Kite Tails', itemLine('trail', 'kitetails'), 750, { form: { kind: 'kites', shape: 'bow', body: PAPER, alt: MARIGOLD } }),
  // The Almanac's, never sold.
  tr('almanacmoth', 'Lamp Moths', itemLine('trail', 'almanacmoth'), 0, { form: { kind: 'moths', body: '#FFE6A8' } }, { kind: 'almanac', page: 28 }),
  tr('almanacember', 'Banked Embers', itemLine('trail', 'almanacember'), 0, { form: flakes('drop', 'rise', 60, 0.11, '#FFD9A0', '#FFF0C8', true) }, { kind: 'almanac', page: 46 }),
  tr('almanackeeper', "Keeper's Lantern", 'A paper lantern riding behind on a line', 0, { form: { kind: 'keeper', body: PAPER } }, { kind: 'almanac', page: 50 }),
  // The mountains' sets (in the air: DECISIONS 392 keeps marks off the snow).
  tr('staglights', 'Stag Lights', itemLine('trail', 'staglights'), 0, { form: flakes('spark', 'hop', 14, 0.24, '#FFF0C8', MARIGOLD, true) }, { kind: 'set', mountain: 'pinecrest', piece: 1 }),
  tr('frostfeathers', 'Frost Feathers', itemLine('trail', 'frostfeathers'), 0, { form: flakes('frond', 'rise', 24, 0.26, '#FFF6E8', GOLD) }, { kind: 'set', mountain: 'frostfang', piece: 1 }),
  tr('lavadrops', 'Lava Drops', itemLine('trail', 'lavadrops'), 0, { form: flakes('drop', 'flick', 26, 0.12, AMBER, MARIGOLD, true) }, { kind: 'set', mountain: 'ember', piece: 1 }),
  tr('papercranes', 'Paper Cranes', itemLine('trail', 'papercranes'), 0, { form: flakes('crane', 'rise', 14, 0.38, PAPER, CREAMY) }, { kind: 'set', mountain: 'sakura', piece: 1 }),
  tr('skylanterns', 'Sky Lanterns', itemLine('trail', 'skylanterns'), 0, { form: flakes('lantern', 'rise', 4, 0.26, '#FFF0D0', PAPER, true) }, { kind: 'set', mountain: 'lanternfall', piece: 1 }),
  // The three new mountains' sets (round 9, G6): the Old Run's bells pealing, Gullhaven's gulls hanging in the sea
  // wind, Gablefall's market pinwheels.
  tr('pealrings', 'Bell Peals', itemLine('trail', 'pealrings'), 0, { form: flakes('arcs', 'peal', 6, 0.5, PAPER, GOLD) }, { kind: 'set', mountain: 'oldrun', piece: 1 }),
  tr('gulls', 'Gulls', itemLine('trail', 'gulls'), 0, { form: flakes('gull', 'hang', 4, 0.6, PAPER, GOLD) }, { kind: 'set', mountain: 'gullhaven', piece: 1 }),
  tr('pinwheels', 'Pinwheels', itemLine('trail', 'pinwheels'), 0, { form: flakes('pinwheel', 'pop', 8, 0.3, PAPER, GOLD) }, { kind: 'set', mountain: 'gablefall', piece: 1 }),
  // The months' trails (round 9, G6): cut, as the months' scarves were. Made twice as big they read as gold shards and
  // stains, and a blind critic matched four of the twelve to their months (the ornaments six), with five of them
  // paired with the shop's own (stars with Paper Snow and Kite Tails, slips with Paper Streamers). None was ever on
  // sale; a save that somehow holds one keeps it (the looks as the shop lane left them).
  tr('ch1trail', 'Dawn Fans', itemLine('trail', 'ch1trail'), 380, { form: flakes('ray', 'flick', 40, 0.22, '#FFF0C8', MARIGOLD, true) }, KEPT),
  tr('ch2trail', 'Icicle Chimes', itemLine('trail', 'ch2trail'), 380, { form: flakes('icicle', 'drop', 40, 0.36, '#FFF8EC', HONEY) }, KEPT),
  tr('ch3trail', 'Drip Lights', itemLine('trail', 'ch3trail'), 380, { form: flakes('drop', 'drop', 40, 0.28, '#FFE6A8', MARIGOLD, true) }, KEPT),
  tr('ch4trail', 'Blossom Pops', itemLine('trail', 'ch4trail'), 380, { form: flakes('blossom', 'pop', 18, 0.22, PAPER, GOLD) }, KEPT),
  tr('ch5trail', 'Ember Tongues', itemLine('trail', 'ch5trail'), 380, { form: flakes('tongue', 'rise', 30, 0.22, AMBER, MARIGOLD, true) }, KEPT),
  tr('ch6trail', 'Sun Motes', itemLine('trail', 'ch6trail'), 380, { form: flakes('sun', 'roll', 18, 0.3, MARIGOLD, '#FFF0C8') }, KEPT),
  tr('ch7trail', 'Market Ribbons', itemLine('trail', 'ch7trail'), 380, { form: flakes('bow', 'flutter', 18, 0.2, PAPER, '#FFF0C8') }, KEPT),
  tr('ch8trail', 'Folded Fans', itemLine('trail', 'ch8trail'), 380, { form: flakes('fan', 'flutter', 16, 0.3, PAPER, GOLD) }, KEPT),
  tr('ch9trail', 'Moon Slivers', itemLine('trail', 'ch9trail'), 380, { form: flakes('crescent', 'tumble', 16, 0.24, '#FFF0C8', GOLD, true) }, KEPT),
  tr('ch10trail', 'Hollow Lights', itemLine('trail', 'ch10trail'), 380, { form: flakes('hollow', 'bob', 6, 0.22, CREAMY, '#FFF0C8', true) }, KEPT),
  tr('ch11trail', 'Snowballs', itemLine('trail', 'ch11trail'), 380, { form: flakes('ball', 'roll', 14, 0.14, '#FFFDF6', HONEY) }, KEPT),
  tr('ch12trail', 'Star Strings', itemLine('trail', 'ch12trail'), 380, { form: { kind: 'kites', shape: 'star', body: PAPER, alt: GOLD } }, KEPT),
];

// ---------------------------------------------------------------- sounds and ornaments

export const SOUNDS: readonly SoundDef[] = SLED_SOUNDS.map((s) => ({ id: s.id, name: s.name, blurb: s.blurb, price: s.price, source: s.price === 0 ? FREE : SHOP }));

const orn = (id: string, name: string, blurb: string, lit: boolean, source: Source, price = 0): OrnamentDef => ({ id, name, blurb, price, lit, source });

/** The stern lamp is the post's own; the rest are never sold in the shop (the chapters' from their month). */
export const ORNAMENTS: readonly OrnamentDef[] = [
  orn('lamp', 'Stern Lamp', itemLine('ornament', 'lamp'), true, FREE),
  orn('cowbell', 'Cowbell', itemLine('ornament', 'cowbell'), false, { kind: 'set', mountain: 'pinecrest', piece: 2 }),
  orn('icefang', 'Ice Fang', itemLine('ornament', 'icefang'), true, { kind: 'set', mountain: 'frostfang', piece: 2 }),
  orn('basaltcrown', 'Basalt Pipes', itemLine('ornament', 'basaltcrown'), true, { kind: 'set', mountain: 'ember', piece: 2 }),
  orn('papercrane', 'Paper Crane', itemLine('ornament', 'papercrane'), false, { kind: 'set', mountain: 'sakura', piece: 2 }),
  orn('greatlantern', 'Great Lantern', itemLine('ornament', 'greatlantern'), true, { kind: 'set', mountain: 'lanternfall', piece: 2 }),
  // The three new mountains' (round 9, G6): the Old Run's timing house, Gullhaven's lighthouse, a Gablefall house.
  orn('timingclock', 'Timing Clock', itemLine('ornament', 'timingclock'), true, { kind: 'set', mountain: 'oldrun', piece: 2 }),
  orn('lighthouse', 'Lighthouse', itemLine('ornament', 'lighthouse'), true, { kind: 'set', mountain: 'gullhaven', piece: 2 }),
  orn('gablehouse', 'Gable House', itemLine('ornament', 'gablehouse'), true, { kind: 'set', mountain: 'gablefall', piece: 2 }),
  orn('ch1orn', 'Sun Disc', itemLine('ornament', 'ch1orn'), false, { kind: 'chapter', month: 1 }, 320),
  orn('ch2orn', 'Icicle Crown', itemLine('ornament', 'ch2orn'), false, { kind: 'chapter', month: 2 }, 320),
  orn('ch3orn', 'Thaw Lantern', itemLine('ornament', 'ch3orn'), true, { kind: 'chapter', month: 3 }, 320),
  orn('ch4orn', 'Blossom Sprig', itemLine('ornament', 'ch4orn'), false, { kind: 'chapter', month: 4 }, 320),
  orn('ch5orn', 'Brazier', itemLine('ornament', 'ch5orn'), true, { kind: 'chapter', month: 5 }, 320),
  orn('ch6orn', 'Sun Wheel', itemLine('ornament', 'ch6orn'), false, { kind: 'chapter', month: 6 }, 320),
  orn('ch7orn', 'Lantern String', itemLine('ornament', 'ch7orn'), true, { kind: 'chapter', month: 7 }, 320),
  orn('ch8orn', 'Paper Fan', itemLine('ornament', 'ch8orn'), false, { kind: 'chapter', month: 8 }, 320),
  orn('ch9orn', 'Crescent Moon', itemLine('ornament', 'ch9orn'), false, { kind: 'chapter', month: 9 }, 320),
  orn('ch10orn', 'Hollow Lantern', itemLine('ornament', 'ch10orn'), true, { kind: 'chapter', month: 10 }, 320),
  orn('ch11orn', 'Snow Pair', itemLine('ornament', 'ch11orn'), false, { kind: 'chapter', month: 11 }, 320),
  orn('ch12orn', 'Lantern Star', itemLine('ornament', 'ch12orn'), true, { kind: 'chapter', month: 12 }, 320),
];

// ---------------------------------------------------------------- lookups

export function scarfById(id: string | null | undefined): ScarfDef {
  return SCARVES.find((s) => s.id === id) ?? SCARVES[0];
}

export function hatById(id: string | null | undefined): HatDef {
  return HATS.find((h) => h.id === id) ?? HATS[0];
}

export function trailById(id: string | null | undefined): TrailDef {
  return TRAILS.find((t) => t.id === id) ?? TRAILS[0];
}

export function soundById(id: string | null | undefined): SoundDef {
  return SOUNDS.find((s) => s.id === id) ?? SOUNDS.find((s) => s.price === 0) ?? SOUNDS[0];
}

export function ornamentById(id: string | null | undefined): OrnamentDef {
  return ORNAMENTS.find((o) => o.id === id) ?? ORNAMENTS[0];
}

/** Every shelf's items by id, for the save's sanitising and the shop. */
export const SHELVES: Readonly<Record<ShelfId, readonly { id: string; name: string; blurb: string; price: number; source: Source }[]>> = {
  scarf: SCARVES,
  hat: HATS,
  trail: TRAILS,
  sound: SOUNDS,
};

/** The one every rider starts with on a shelf. */
export function freeItem(shelf: ShelfId): string {
  return (SHELVES[shelf].find((i) => i.source.kind === 'free') ?? SHELVES[shelf][0]).id;
}

export function isItem(shelf: ShelfId, id: unknown): id is string {
  return typeof id === 'string' && SHELVES[shelf].some((i) => i.id === id);
}

export function isOrnament(id: unknown): id is string {
  return typeof id === 'string' && ORNAMENTS.some((o) => o.id === id);
}

/** Whether the shop sells a piece today: a shop piece always, a chapter's from its month on (almanac.ts monthsOpen
 *  says which), never a found or a kept one. */
export function onSale(src: Source, months: ReadonlySet<number>): boolean {
  return src.kind === 'shop' || (src.kind === 'chapter' && months.has(src.month));
}

/** Whether a shelf lists a piece for a rider: what it holds always; else anything but a kept piece (no longer sold)
 *  and a chapter's before its month. */
export function onShelf(src: Source, held: boolean, months: ReadonlySet<number>): boolean {
  if (held) return true;
  if (src.kind === 'kept') return false;
  return src.kind !== 'chapter' || months.has(src.month);
}

/** A piece's chapter, set or Almanac source in a few words, for its card ("Almanac page 42", "Frostfang's set"). */
/** Round 10 (W2, W3): in the deck's words (deck/garage.ts fromWords), a mountain's set said with its stars only once
 *  they are named (`reach`, game/reached.ts; absent names everything). */
export function sourceLine(src: Source, reach?: Reach): string {
  const from: From | null =
    src.kind === 'almanac' ? { kind: 'almanac', page: src.page } : src.kind === 'set' ? { kind: 'set', mountain: SET_MOUNTAIN_NAMES[src.mountain] ?? src.mountain, piece: src.piece } : src.kind === 'chapter' ? { kind: 'chapter', name: MONTH_NAMES[src.month - 1] ?? String(src.month) } : src.kind === 'kept' ? { kind: 'kept' } : null;
  return from ? fromWords(from, reach) : '';
}

// ---------------------------------------------------------------- the mountains' sets

/** Every mountain's set, a scarf, a trail and an ornament each, opened at a third, two thirds and all of each mastery
 *  board (DECISIONS 391). The three new mountains' were drawn from their own worlds (round 9, G6): a row keyed by a
 *  mountain not yet registered does nothing (syncSets and settleShop go by the mountains a player can ride). */
export const SETS: Readonly<Record<string, readonly [string, string, string]>> = {
  pinecrest: ['firchevron', 'staglights', 'cowbell'],
  frostfang: ['fangedge', 'frostfeathers', 'icefang'],
  ember: ['ashmarket', 'lavadrops', 'basaltcrown'],
  sakura: ['petalhem', 'papercranes', 'papercrane'],
  lanternfall: ['lamproad', 'skylanterns', 'greatlantern'],
  oldrun: ['belltails', 'pealrings', 'timingclock'],
  gullhaven: ['pennants', 'gulls', 'lighthouse'],
  gablefall: ['awning', 'pinwheels', 'gablehouse'],
};
export const SET_SHARES = [1 / 3, 2 / 3, 1] as const;
const SET_MOUNTAIN_NAMES: Readonly<Record<string, string>> = { pinecrest: 'Pinecrest', frostfang: 'Frostfang', ember: 'Ember Peak', sakura: 'Sakura Ridge', lanternfall: 'Lanternfall', oldrun: 'The Old Run', gullhaven: 'Gullhaven', gablefall: 'Gablefall' };
const MONTH_NAMES = ['First Light', 'The Long Frost', 'Thaw Lanterns', 'Blossom Run', 'Ash and Ember', 'Midsummer Snow', 'Night Market', 'Paper Cranes', 'Harvest Moon', 'The Haunting', 'First Snow', 'Lantern Night'];

/** Set pieces held for a share of a mastery board (0 to 3). */
export function setPiecesFor(done: number, total: number): number {
  if (total <= 0) return 0;
  const k = done / total;
  return SET_SHARES.filter((s) => k >= s - 1e-9).length;
}

/** A chapter's piece, by month: its ornament. (Round 9, G6: its scarf and its trail are kept, no longer a chapter's.) */
export function chapterPieces(month: number): { ornament: OrnamentDef } {
  return { ornament: ornamentById(`ch${month}orn`) };
}
