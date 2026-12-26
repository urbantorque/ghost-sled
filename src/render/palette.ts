import { Color, Vector3 } from 'three';
import { Mood } from '../sim/chaos';
import type { Course, SectionKind } from '../sim/course';
import { BiomeId } from '../sim/mountains';

// Per-biome base palettes (Clear Skies) and per-mood overrides. See ART.md section 7.

export interface Palette {
  skyZenith: Color;
  skyHorizon: Color;
  /** Colour the gradient passes through halfway up; null blends zenith and horizon evenly. */
  skyMid: Color | null;
  /** The bright band hugging the horizon: its colour (null: the horizon's own, a shade brighter), how
   *  fast it fades upward (higher is thinner) and how strong it is. Apart from skyHorizon because that
   *  colour also feeds the haze, the sea and the glazed snow's mirror. */
  skyBand: { color: Color | null; fade: number; k: number };
  /** Sine of the elevation where the zenith colour is reached (lower = the zenith comes down sooner). */
  skySpread: number;
  /** Gradient curve: below 1 holds the zenith colour longer, above 1 holds the horizon colour. */
  skyCurve: number;
  skyBelow: Color;
  sunColor: Color;
  /** Direction the key light comes from (lighting and shadows). */
  sunDir: Vector3;
  /** Where the sun or moon disc is drawn. Kept lower than the light for silhouettes: a stylised
   *  cheat so downhill slopes stay lit while the disc sits near the horizon. */
  diskDir: Vector3;
  /** The key light is lifted to at least this elevation (degrees) above the disc. */
  lightMin: number;
  /** Where cast shadows fall from (derived, see shadowFrom): the key light swung further across the
   *  slope and lowered, so tree and prop shadows rake across the run toward the lens. */
  shadowDir: Vector3;
  /** Degrees the shadow light swings further across the slope than the key light, and the lowest
   *  elevation it drops to. */
  shadowSwing: number;
  shadowMinEl: number;
  sunSize: number;
  sunGlow: number;
  /** Brightness of the sun or moon disc itself (0 hides it; the light and its glow stay). */
  sunDisc: number;
  /** 0 is a crisp disc in a clear sky, 1 a sun diffused behind a cloud deck: soft-edged and wide. */
  sunSoft: number;
  /** The disc's hot core (values over 1 bloom). White-hot by default; Clear Skies colours its own suns,
   *  so Frostfang's reads lemon and Ember's a dim orange through the smoke. */
  sunCore: Color;
  /** How much of the sun's own colour the corona takes, over its stock warm gold (0..1). */
  sunTint: number;
  snowLit: Color;
  snowShade: Color;
  snowDeep: Color;
  rim: Color;
  fog: Color;
  fogNear: number;
  fogFar: number;
  hemiSky: Color;
  tall: Color;
  tallDark: Color;
  low: Color;
  lowLit: Color;
  accentProp: Color;
  ghost: Color;
  /** Ghost glow for GhostVisuals.setGlow: above 1 the ghosts blaze (Blizzard). */
  ghostGlow: number;
  /** How strongly the frame's key light rims the rider (rider.ts, ART.md 15 rule 4): 1 everywhere but where a
   *  place's light is too soft to cut the hero out (round 8, the review loop: Lanternfall's moon and its cloud). */
  heroRim: number;
  /** Distant ridge colours, farthest (palest) first: three atmospheric value steps. */
  ridge: [Color, Color, Color];
  /** Night moods: a moonlit mist pooled in the valleys between the ridge layers (sky.ts), and how
   *  dense it is. Null for none. */
  mist: Color | null;
  mistK: number;
  /** The mountain panorama (massif.ts): the biome's hero peak, the colour of its bare rock, the
   *  alpenglow that paints the snow on the summits (its colour, how strongly, and the height in metres
   *  relative to the lens above which the peaks still catch the light: the valleys sink into shade
   *  first), how much of the panorama a mood veils (Blizzard hides it), how full the sea of clouds
   *  below the horizon is, the volcano's crater glow, the hero's own light (flow: lava streams down the
   *  volcano, glacier ice lit from within on the fang), and its bearing in degrees (0: the far side of
   *  the fall line from the sun, as chaos moods have it. Clear Skies pins it per mountain, so a sun
   *  moving through a run never makes the mountain jump sides). seaIce 1 reads the sea's white as a
   *  snowfield on the valley floor and its openings as frozen lakes that hold still (Pinecrest's Clear
   *  Skies); 0 keeps them gaps in a sea of cloud. seaWarm lights the sea from beneath in patches, in the
   *  deck's glow colour (Lanternfall: the valley of lanterns under the cloud). bands lays mist in three
   *  layers across the panorama's lower slopes (Sakura's run-in: the mist lifting off the cone). seaLava 1 paints
   *  the sea as a lake of lava, crust on cracks of the seaWarm glow (Ember's Caldera Leap; 0 everywhere else). seaLake 1
   *  paints it as open water, a lake far below with the sky and the low sun in it (the Old Run, round 9; 0 elsewhere).
   *  seaOcean 1 paints it as the open sea at its own level (Gullhaven, round 9: sky.ts setSeaLevel), its swell rolling
   *  in, the sun's path broken on it and whitecaps under the storm, in the water's own colour (0 elsewhere). loom
   *  (DECISIONS 525) stands the hero through a veil as one flat dark shape, in the colour `shape`: a blizzard's. */
  massif: { peak: HeroPeak; rock: Color; glow: Color; glowK: number; glowLine: number; veil: number; sea: number; lava: number; flow: number; heroAz: number; seaIce: number; seaWarm: number; seaLava: number; bands: number; seaLake: number; seaOcean: number; water: Color; loom: number; shape: Color };
  /** grain: film grain strength (night moods run light, where grain reads as digital noise in the
   *  dark). foot: how much the bottom edge of the frame darkens and cools (see post.ts). */
  grade: Grade;
  /** The living sky and air (sky.ts, massif.ts): crepuscular rays fanning from a low sun through the
   *  clouds, the 22 degree halo and sun dogs of ice-crystal air, shooting stars, a snow banner blown off
   *  the hero summit, a distant avalanche down its face, cloud shadows sweeping the panorama, the
   *  valley mist layers drifting below the run, and how much the ground mist drifts and pools. */
  atmo: { rays: number; halo: number; meteors: number; banner: number; slide: number; sweep: number; valley: number; valleyColor: Color; drift: number };
  /** Painted gouache clouds in the sky dome (sky.ts): low cumulus banks along the horizon and high
   *  wisps (coverage 0..1 each), their sunlit tops, shaded bodies and the low sun's rim on their edges.
   *  shadow: how strongly their slow shadows drift over the snow (materials.ts, 0 for none). */
  clouds: { low: number; high: number; top: number; lit: Color; shade: Color; rim: Color; shadow: number };
  /** A ceiling of cloud across the whole dome (sky.ts): k is its cover (0 none, 1 unbroken), lit and
   *  shade its billows, glow the light on its underside, strongest low in the sky toward the hero. edge (round 9,
   *  Gullhaven): the sine of the height its lower edge stands at, under which the sky is clear down to the horizon
   *  (0 or left out: the deck runs down to the horizon, as Ember's does). */
  deck: { k: number; lit: Color; shade: Color; glow: Color; edge?: number };
  /** Round 7, the air between the planes (materials.ts fogColor, midground.ts, massif.ts). far: what the
   *  haze turns to with distance, so the far plane is the mountain's blue (or its own air) and not only a
   *  paler near plane; cool: what the air is multiplied by looking away from the sun; low: how much thicker
   *  it lies below the lens (the valleys fill first); scatter: the sun's forward scatter in it. */
  air: { far: Color; cool: Color; low: number; scatter: number };
  /** A second key light on the snow, moving (Frostfang's aurora): its colour, its strength (0: none), and
   *  what the shade between its curtains turns to. */
  key2: { color: Color; k: number; shade: Color };
  /** Light from below (Ember's lava and caldera): colour and strength. */
  under: { color: Color; k: number };
  /** How strongly lamps, windows, lanterns and lava light the world (lights.ts): about 0.2 at noon, 1 at
   *  night. */
  lamps: number;
  /** Round 8, the light lane: how much the air takes a lamp's colour near it (materials.ts lampAir): a haze of
   *  each local light's own hue along the sight lines that pass by it, so a lamp in cloud or in a lit street
   *  stands in a glow of its light and not only on its pool. 0 for none (by day, and on Low). */
  lampAir: number;
  /** Low's painted pools (lights.ts): 0 adds the light in two flat values; 1 lays it over the snow in the
   *  light's own hue without clipping (Ember: added to a coloured snow, they clipped to mustard). */
  poolSoft: number;
  /** Round 8's review: how much of what a glaze (the fork's strip, an ice patch) mirrors is the cold of the deep
   *  upper sky rather than the horizon (0 for every mountain but Ember, whose red horizon laid a vermillion band). */
  glazeCool: number;
  /** Round 8, the hours lane: a lamp's pool as a lift of the snow's own colour toward this silver (materials.ts
   *  silverPool), the lamp's hue only at its heart; k how far (0: the light is added in its hue, as every mountain
   *  but Lanternfall has it). ART.md 15: lilac snow with a silver lit side, never a gold floor. */
  poolSilver: { color: Color; k: number };
  /** How much a canopy glows with the light behind it (Sakura's blossom). */
  leaf: number;
  /** The visual lift's light (materials.ts LIFT_GLSL, the light lane). bounce: how much light the snow
   *  throws back up onto what faces sideways and down; sun: the share of the snow round the lens in the
   *  key light (1 the bounce is the lit snow's colour, 0 the shade's: warm in the sun, cool in a slot or a
   *  street); tint: what the place colours it (white: the snow's own); sky: the sky's fill by the way a
   *  face is turned; through: light through what is thin with the key behind it (blossom and foliage, ice,
   *  the ghosts' glass); sheen: the snow's sheen at a grazing angle toward the light. All 0 is round 7. */
  lift: { bounce: number; sun: number; tint: Color; sky: number; through: number; sheen: number };
  /** How much of the lit snow's colour Low's poster keeps (1: all of it). With no film to roll it off, a
   *  warm light on the snow that reads as light on High reads as sand on Low. */
  posterSnowSat: number;
  /** How much of the key light's colour Low's poster keeps (1: all of it). Round 8's review: Ember's orange key on
   *  Low's ungraded warm-white snow read as desert sand and dunes from the start line to the shield. */
  posterSunSat: number;
  /** Low's poster (the visual lift, ART.md 15 "Tiers, designed"): what Low paints where the other tiers
   *  draw an effect. None of it touches another tier. See PosterLook below. */
  poster: PosterLook;
  /** A sled lantern short of Lantern Night's (0..1): blue hour lights a soft one at the end of a long
   *  Clear Skies run. Lantern Night's own lantern (lantern: true) is always full. */
  lanternGlow: number;
  bloom: number;
  stars: number;
  aurora: number;
  moon: boolean;
  /** 0 is a full moon, 1 a thin crescent. */
  moonPhase: number;
  comet: boolean;
  lantern: boolean;
  snowfall: number;
  windStreaks: number;
  petals: number;
  embers: number;
  wisps: number;
  sparkle: number;
  ice: number;
  /** Value multiplier on hazards (1 = as authored); Glass Ice darkens them so danger stays darkest. */
  hazardDim: number;
  /** Gifts glow marigold from within and hold through the fog (low-visibility moods), and grow by a
   *  fifth so the trail still reads at a distance. */
  giftGlow: number;
  /** Cast-shadow strength (1 = full; Blizzard's flat diffuse light keeps only faint, soft shadows). */
  shadowK: number;
  /** How much the fog swallows hazards (1 = like everything else); low-visibility moods keep dangers
   *  dark, hard shapes in the murk. */
  hazardFog: number;
  exposure: number;
}

/** Low's poster: the stylised tricks Low draws instead of the effects it cannot afford (ART.md 15, "Tiers,
 *  designed"). Read only on Low (materials.ts POSTER_GLSL, poster.ts, sky.ts); blended like every field. */
export interface PosterLook {
  /** The painted rim on silhouettes, in the key light's colour: a hard band of it on the edge that faces the
   *  light, all round when the light is behind (0: none). The hero takes `hero`. */
  rim: number;
  hero: number;
  /** Painted shafts (poster.ts): how much of the grade's `shafts` Low paints as cards fanning from the disc. */
  shafts: number;
  /** The frame's foot: the lower frame laid over with the shade's colour, so the near snow has a value
   *  under the rider (High's cool foot, painted). And the corners, a little. */
  foot: number;
  vignette: number;
  /** The sky in steps: how many flat bands its gradient is painted in (0: smooth), and the horizon's band
   *  as a printed stripe of its colour (0: the soft glow every tier has, 1: a flat stripe). */
  bands: number;
  stripe: number;
  /** The sun's scatter on the dome in rings: how many (0: the smooth glow). */
  rings: number;
  /** The snow's light in flat values: how many steps from shade to lit (2: shade, a middle and lit; 0: the
   *  smooth ramp every other tier draws), and how soft each step's edge is (a share of a step, 0 to 0.5). */
  steps: number;
  soft: number;
  /** A cast shadow as Low paints it (the far shadow field, when it lands: POSTER_GLSL posterShadow): the
   *  colour it leans to, how far (0: the snow's own shade, as every tier), and how hard its edge is (0: as
   *  the field gives it, 1: cut). */
  shadow: Color;
  shadowK: number;
  edge: number;
}

/** The frame's finish (post.ts GradeParams reads these by name). Round 7 adds the film curve's strength
 *  (tone), the place's exposure, and a split tone of its own: what the lit values (hi) and the shade (lo)
 *  lean to, as near-white colours. getPalette fills the four in where a mood leaves them out. */
export interface Grade {
  lift: Color;
  gain: Color;
  saturation: number;
  contrast: number;
  grain: number;
  foot: number;
  shafts: number;
  lens: number;
  focal: number;
  gust: number;
  glitter: number;
  focalDir?: Vector3;
  /** How much of the glass shows at speed (post.ts GradeParams.glass; 1 when left out). */
  glass?: number;
  /** How much of a beat's white flash shows (post.ts GradeParams.flash; 1 when left out). */
  flash?: number;
  tone?: number;
  exposure?: number;
  hi?: Color;
  lo?: Color;
  /** Low's poster only: how far the lit snow is pulled back toward white of its own value after the
   *  grade is baked in (0: none). A gold hour tints the snow twice on Low, by the light and by the
   *  baked grade, and at full strength the slopes read as sand. */
  posterSnow?: number;
  /** Low's poster only: the brightest the lit snow is drawn, its strongest channel (0: no limit). A
   *  morning baked through the grade and the curve reached paper white on Low, and a slope with no
   *  shadow on it then had no form at all. */
  posterKey?: number;
  /** Low's poster only: how far the lit snow leans to the baked shade's hue (0: none). With no cast
   *  shadow and no curve to cool it, the lit snow on Low was a neutral grey-white, read as paper. */
  posterCool?: number;
  /** Low's poster only: how far the baked shade is pulled toward its own grey (0: none). A gold hour's
   *  violet shade, baked through a raised saturation, lay on Low's banks as a cobalt stain. */
  posterMute?: number;
}

/** The film curve's numbers, in one place: the composite pass compiles them into its shader (post.ts) and
 *  Low, which has no post pass, bakes the same curve into its colours (filmValue below). Scene values run
 *  straight through the mid-tones; under `knee` a short toe deepens the darks by up to `toe`; over it a
 *  shoulder climbs toward `white` and never reaches it, so the brightest snow stops short of paper white. */
export const FILM = { knee: 0.45, white: 0.98, toe: 0.18 };

/** The film curve on one value (the GLSL filmCurve in post.ts, line for line). */
export function filmValue(x: number): number {
  const { knee: K, white: W, toe: T } = FILM;
  if (x < K) {
    const t = 1 - x / K;
    return x - T * x * t * t;
  }
  return K + (W - K) * (1 - Math.exp(-(x - K) / (W - K)));
}

/** Each biome's signature mountain (massif.ts): a classic snow-capped summit, an ice fang, a
 *  smoking volcano or a symmetrical snow-capped cone. Round 9: or none, 'hills', the Old Run's low wooded ridges round
 *  its lake, with no hero at the track's vanishing point; 'coast', Gullhaven's; 'vale', Gablefall's valley's low hills
 *  in the snowfall (round 9's feel pass: on the Old Run's ridges they stood in its haze as peaks). */
export type HeroPeak = 'summit' | 'horns' | 'fang' | 'volcano' | 'cone' | 'hills' | 'coast' | 'vale';

export const c = (hex: string) => new Color(hex);

/** Where Comet Night's comet hangs (sky.ts draws it; the post pass's light pass centres on it). */
export const COMET_DIR = new Vector3(0.0, 0.165, -0.986).normalize();

export function sunDir(azimuthDeg: number, elevationDeg: number): Vector3 {
  // Azimuth 0 = straight down the course (-z in three.js), positive = toward +x (right).
  const az = (azimuthDeg * Math.PI) / 180;
  const el = (elevationDeg * Math.PI) / 180;
  return new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
}

function base(): Palette {
  return {
    skyZenith: c('#2B4C9B'),
    skyHorizon: c('#FFB38A'),
    skyMid: c('#B88EB4'),
    skyBand: { color: null, fade: 28, k: 0.6 },
    skySpread: 0.68,
    skyCurve: 0.6,
    skyBelow: c('#C9B7E0'),
    sunColor: c('#FFEAD6'),
    sunDir: sunDir(-24, 25),
    diskDir: sunDir(-17, 11),
    lightMin: 24,
    shadowDir: new Vector3(0, 1, 0),
    shadowSwing: 26,
    shadowMinEl: 15,
    sunSize: 1,
    sunGlow: 1,
    sunDisc: 1,
    sunSoft: 0,
    sunCore: new Color(2.3, 2.15, 1.95),
    sunTint: 0.2,
    snowLit: c('#FFF8F2'),
    snowShade: c('#7E92DA'),
    snowDeep: c('#4757B2'),
    rim: c('#FFC9A8'),
    fog: c('#E9B9B0'),
    fogNear: 60,
    fogFar: 520,
    hemiSky: c('#8EA6E8'),
    // Spruce teal (ART.md section 7), a step greener than the shaded snow's periwinkle.
    tall: c('#1F5753'),
    tallDark: c('#133B3E'),
    low: c('#4A4063'),
    lowLit: c('#7D6E93'),
    accentProp: c('#FF4D2E'),
    ghost: c('#8FF3E4'),
    ghostGlow: 1.25,
    heroRim: 1,
    ridge: [c('#C8B4DE'), c('#9A8AC6'), c('#6660A6')],
    mist: null,
    mistK: 0,
    massif: { peak: 'summit', rock: c('#5A4E7A'), glow: c('#FF9AA2'), glowK: 0, glowLine: -6000, veil: 0, sea: 1, lava: 0, flow: 0, heroAz: 0, seaIce: 0, seaWarm: 0, seaLava: 0, bands: 0, seaLake: 0, seaOcean: 0, water: c('#2C4A5E'), loom: 0, shape: c('#7084A8') },
    grade: { lift: c('#0A0F2A'), gain: c('#FFF8F0'), saturation: 1.08, contrast: 1.04, grain: 1, foot: 0.3, shafts: 1, lens: 1, focal: 1, gust: 0, glitter: 0.15 },
    clouds: { low: 0.8, high: 0.6, top: 0.3, lit: c('#FFE6CF'), shade: c('#A48CC0'), rim: c('#FFB088'), shadow: 0.3 },
    deck: { k: 0, lit: c('#FFFFFF'), shade: c('#FFFFFF'), glow: c('#FFFFFF'), edge: 0 },
    atmo: { rays: 1, halo: 0, meteors: 0, banner: 0.8, slide: 1, sweep: 1, valley: 0.7, valleyColor: c('#E8C4C8'), drift: 0.3 },
    air: { far: c('#9A8AC6'), cool: c('#F0F2FF'), low: 0.35, scatter: 1 },
    key2: { color: c('#58E0A8'), k: 0, shade: c('#5A46B0') },
    under: { color: c('#FF6A28'), k: 0 },
    lamps: 0.25,
    lampAir: 0,
    poolSoft: 0,
    glazeCool: 0,
    poolSilver: { color: c('#E4E2FA'), k: 0 },
    leaf: 0,
    lift: { bounce: 0, sun: 0.7, tint: c('#FFFFFF'), sky: 0, through: 0, sheen: 0 },
    posterSnowSat: 1,
    posterSunSat: 1,
    // (After the lane's critic: no rings by default, a hard-edged disc round the sun read as a sticker; the snow's
    // steps softer, hard-edged they turned the macro tone into camouflage; a cast shadow's edge only a little
    // harder than the field gives it; the hero's rim stronger, it was not seen. After the merge's critics: the
    // snow in one smooth ramp here (Pinecrest), since stepped, the far shadows' soft fall-off on Low printed
    // as hard pale islands, a tree run's floor read as a river; the shade leans to a light
    // periwinkle, so a tree run's floor in the field's shade stays snow, not a cobalt river. Frostfang, Ember and
    // Lanternfall keep their two steps.)
    poster: { rim: 0.55, hero: 1.3, shafts: 1, foot: 0.3, vignette: 0.2, bands: 5, stripe: 0.5, rings: 0, steps: 0, soft: 0.3, shadow: c('#AEC6F6'), shadowK: 0.5, edge: 0.2 },
    lanternGlow: 0,
    bloom: 0.38,
    stars: 0,
    aurora: 0,
    moon: false,
    moonPhase: 0,
    comet: false,
    lantern: false,
    snowfall: 0.08,
    windStreaks: 0,
    petals: 0,
    embers: 0,
    wisps: 0,
    sparkle: 1,
    ice: 0,
    hazardDim: 1,
    giftGlow: 0,
    shadowK: 1,
    hazardFog: 1,
    exposure: 1,
  };
}

/** What the chaos moods are built on. Their looks depend on every field of this that they do not set,
 *  so a change here changes all six: Clear Skies' own light is clearSkies(), over the top of this. */
function biomeBase(biome: BiomeId): Palette {
  const p = base();
  light(biome).base?.(p);
  return p;
}

/** The direction cast shadows come from. Decision 27 lifts the key light that shades the snow to
 *  at least 24 degrees, which left tree shadows short stubs under their casters that never reached
 *  the run. Shadows are only cast by props and riders (the terrain never casts), so their light can
 *  sit lower and further across the slope than the shading light: the treeline and the props in the
 *  corridor then rake long blue shadows across the run toward the lens, from the sun's side. */
function shadowFrom(light: Vector3, swingDeg: number, minElDeg: number): Vector3 {
  const az = Math.atan2(light.x, -light.z);
  const el = Math.asin(Math.max(-1, Math.min(1, light.y)));
  const swing = (Math.sign(az || -1) * swingDeg * Math.PI) / 180;
  const az2 = Math.sign(az + swing) * Math.min(Math.abs(az + swing), (72 * Math.PI) / 180);
  const el2 = Math.max((minElDeg * Math.PI) / 180, Math.min(el, el - (10 * Math.PI) / 180));
  return new Vector3(Math.sin(az2) * Math.cos(el2), Math.sin(el2), -Math.cos(az2) * Math.cos(el2)).normalize();
}

/** Light direction derived from a disc direction: same azimuth side, lifted to at least minDeg. */
function liftLight(disk: Vector3, minDeg: number): Vector3 {
  const el = Math.asin(disk.y);
  const target = Math.max(el, (minDeg * Math.PI) / 180);
  const h = Math.sqrt(1 - disk.y * disk.y) || 1;
  return new Vector3((disk.x / h) * Math.cos(target), Math.sin(target), (disk.z / h) * Math.cos(target)).normalize();
}

export function getPalette(biome: BiomeId, mood: Mood): Palette {
  const p = biomeBase(biome);
  switch (mood) {
    case Mood.None:
      clearSkies(p, biome);
      round7(p, biome);
      visualLift(p, biome);
      valuePass(p, biome);
      // (Round 8: the mountain's other hour, when the Almanac has opened it and the player picked it. ALT_HOURS.)
      if (hourOf(biome) === 'alt') ALT_HOURS[biome]!.start(p);
      break;
    default:
      // (Round 10, the load3 lane: a chaos mood's own look is light/moods.ts, which comes with every mountain's light.)
      light(biome).mood(p, biome, mood);
  }
  // The volcano smokes (massif.ts) rather than flying a snow banner, and its ash slopes never slide.
  if (p.massif.peak === 'volcano') {
    p.atmo.banner = 0;
    p.atmo.slide = 0;
  }
  // Moods author sunDir as where the disc sits, and the key light is lifted from it. Clear Skies sets
  // both itself (setSun).
  if (mood !== Mood.None) {
    p.diskDir = p.sunDir.clone();
    p.sunDir = liftLight(p.diskDir, p.lightMin);
    // A chaos mood's far air is its own middle ridge, leaning to its fog; at night the lamps own the dark.
    p.air.far.copy(p.ridge[1]).lerp(p.fog, 0.35);
    p.air.low = p.fogFar < 300 ? 0.15 : 0.35;
    p.lamps = p.lantern || p.moon || p.comet ? 1 : mood === Mood.Blizzard ? 0.7 : 0.25;
  }
  p.shadowDir = shadowFrom(p.sunDir, p.shadowSwing, p.shadowMinEl);
  // Round 7's grade fields, wherever a mood's own grade leaves them out (so every palette blends).
  p.grade.tone ??= 1;
  p.grade.glass ??= 1;
  p.grade.flash ??= 1;
  p.grade.exposure ??= 1;
  p.grade.hi ??= new Color(1, 1, 1);
  p.grade.lo ??= new Color(1, 1, 1);
  p.grade.posterSnow ??= 0;
  p.grade.posterKey ??= 0;
  p.grade.posterCool ??= 0;
  p.grade.posterMute ??= 0;
  return p;
}

// ---------------------------------------------------------------------------------------------------
// Palette blending and the sun's journey over a run.

type Field = Palette[keyof Palette];

function lerpField(a: unknown, b: unknown, t: number, o: unknown): unknown {
  if (a instanceof Color && b instanceof Color) {
    const oc = o instanceof Color && o !== b ? o : new Color();
    return oc.copy(a).lerp(b, t);
  }
  if (a instanceof Vector3 && b instanceof Vector3) {
    const ov = o instanceof Vector3 && o !== b ? o : new Vector3();
    return ov.copy(a).lerp(b, t).normalize();
  }
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b)) {
    const oa = Array.isArray(o) && o !== b ? o : [];
    for (let i = 0; i < a.length; i++) oa[i] = lerpField(a[i], b[i], t, oa[i]);
    return oa;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const oo = (o && typeof o === 'object' && o !== b ? o : {}) as Record<string, unknown>;
    const ar = a as Record<string, unknown>;
    const br = b as Record<string, unknown>;
    for (const k of Object.keys(ar)) oo[k] = lerpField(ar[k], br[k], t, oo[k]);
    return oo;
  }
  // Flags (and a null sky mid against a colour) switch over at the halfway point; a colour is copied,
  // never shared, so a later blend cannot write into the palette it came from.
  const pick = t < 0.5 ? a : b;
  return pick instanceof Color ? (o instanceof Color && o !== a && o !== b ? o.copy(pick) : pick.clone()) : pick;
}

/** Blends palette a toward b by t into out, reusing out's colours and vectors (out may be a, never b).
 *  Directions are blended and renormalised; flags switch over halfway. */
export function lerpPalette(a: Palette, b: Palette, t: number, out: Palette): Palette {
  const o = out as unknown as Record<string, Field>;
  const ar = a as unknown as Record<string, Field>;
  const br = b as unknown as Record<string, Field>;
  for (const k of Object.keys(ar)) o[k] = lerpField(ar[k], br[k], t, o[k]) as Field;
  return out;
}

// ---------------------------------------------------------------------------------------------------
// Clear Skies: each mountain's own light, and how it changes over a run.

/** Places the sun: its bearing, how high the disc sits, how high the key light is (decision 27: well
 *  above the slope, or every downhill face falls into shade) and the lowest the shadow light drops. */
export function setSun(p: Palette, az: number, disc: number, light: number, shadowEl: number): void {
  p.diskDir = sunDir(az, disc);
  p.sunDir = sunDir(az, light);
  p.shadowMinEl = shadowEl;
}

/** Each mountain's light at the start of a run, which is also the title's. Over biomeBase(), so the
 *  chaos moods never see any of it. */
function clearSkies(p: Palette, biome: BiomeId): void {
  light(biome).clear?.(p);
}

/** Round 7's direction over each mountain's Clear Skies (ART.md 15): the air between the planes, the
 *  film grade, how strongly lamps light the world, and the changes of colour the review asked for. Ember's
 *  snow is snow in firelight (an orange lit side against a cold plum-teal shade) and its basalt true
 *  black; Sakura gains a spine of darks (ink rock, a wine underside to the blossom) and blossom that
 *  glows; Frostfang and Pinecrest keep their palettes and gain a far plane of their own blue. */
function round7(p: Palette, biome: BiomeId): void {
  light(biome).round7?.(p);
}

/** The visual lift's light over each mountain's Clear Skies (the light lane, DECISIONS 361): the snow's
 *  bounce, the sky's fill, light through what is thin and the snow's sheen (Palette.lift). The chaos moods
 *  keep round 7's light (all 0). The journey's stops and the places shade it from here: a slot or a
 *  street is cooler (less of the snow round it in the sun), Ember's halls bounce the lava's orange,
 *  Lanternfall's lamp roads marigold, Frostfang's fields the aurora's teal. */
function visualLift(p: Palette, biome: BiomeId): void {
  light(biome).lift?.(p);
}

/** Round 8, the light lane (V5, "light that gathers"; DECISIONS 367): a value pass over Clear Skies. The ground
 *  truth found Ember's open slopes one warm beige from edge to edge and Lanternfall's snow one even lilac at the
 *  break and down the open road: light gathered in the places (the Basalt Halls, Firstlight) and nowhere between
 *  them. Here the light that motivates the frame (ART.md 15 rule 2) is placed so that half a slope is in it and
 *  half is not: Ember's key is the lava's, from the valley's side, so the snow that faces it is firelit and the far
 *  bank turns to the cold plum-teal of the sky. (Lanternfall was taken darker under the deck with stronger pools in
 *  the first passes; three blind critics in a row picked round 7's silver-lilac road over it, reading the darker
 *  snow as a flat violet and the pools as a gold floor, ART.md 15, so its night is round 7's again: notes/r8-light.md.) */
function valuePass(p: Palette, biome: BiomeId): void {
  light(biome).value?.(p);
}

// ---------------------------------------------------------------------------------------------------
// Round 10, the load3 lane (notes/r10-load3.md): each mountain's own light is a chunk of its own.

/** A mountain's own light (light/<biome>light.ts): what was its case in biomeBase, clearSkies, round7, visualLift and
 *  valuePass, and its rows of JOURNEY, ALT_HOURS and PLACES, moved there as they stood. */
export interface MountainLight {
  base?: (p: Palette) => void;
  clear: (p: Palette) => void;
  round7?: (p: Palette) => void;
  lift?: (p: Palette) => void;
  value?: (p: Palette) => void;
  /** The chaos moods' looks over this base (light/moods.ts, shared by the eight). */
  mood: (p: Palette, biome: BiomeId, mood: Mood) => void;
  journey: JourneyStop[];
  alt?: AltHour;
  places: Place[];
}

/** The mountains that have another hour, known before any light has loaded (the title's pick and a Trial's hour ask
 *  before the world is built). A test holds it to the lights' own rows. */
const HAS_ALT: ReadonlySet<BiomeId> = new Set<BiomeId>(['alpine', 'blossom', 'glacier', 'volcanic', 'lantern', 'oldrun', 'gullhaven', 'gablefall']);

/** Whether a mountain has another hour (ALT_HOURS holds it once its light is in). */
export function hasAltHour(biome: BiomeId): boolean {
  return HAS_ALT.has(biome);
}

const LIGHT_CHUNKS: Record<BiomeId, () => Promise<{ LIGHT: MountainLight }>> = {
  alpine: () => import('./light/alpinelight'),
  blossom: () => import('./light/blossomlight'),
  glacier: () => import('./light/glacierlight'),
  volcanic: () => import('./light/volcaniclight'),
  lantern: () => import('./light/lanternlight'),
  oldrun: () => import('./light/oldrunlight'),
  gullhaven: () => import('./light/gullhavenlight'),
  gablefall: () => import('./light/gablefalllight'),
};
const LIGHTS: Partial<Record<BiomeId, MountainLight>> = {};
const LIGHT_ASKS: Partial<Record<BiomeId, Promise<boolean>>> = {};

/** The biomes, in the order their lights are asked for when all are. */
export const LIGHT_IDS = Object.keys(LIGHT_CHUNKS) as BiomeId[];

/** A mountain's light is in: getPalette and the journey may be asked for it. */
export function lightReady(biome: BiomeId): boolean {
  return LIGHTS[biome] !== undefined;
}

/** Fetches a mountain's light, once (a failed fetch is asked again next time); resolves true once it is in. */
export function loadLight(biome: BiomeId): Promise<boolean> {
  if (LIGHTS[biome]) return Promise.resolve(true);
  return (LIGHT_ASKS[biome] ??= LIGHT_CHUNKS[biome]().then(
    (m) => {
      const l = m.LIGHT;
      LIGHTS[biome] = l;
      JOURNEY[biome] = l.journey;
      PLACES[biome] = l.places;
      if (l.alt) ALT_HOURS[biome] = l.alt;
      return true;
    },
    () => {
      delete LIGHT_ASKS[biome];
      return false;
    },
  ));
}

/** Every mountain's light (or those named), in parallel; resolves true once all are in. */
export function loadLights(biomes: readonly BiomeId[] = LIGHT_IDS): Promise<boolean> {
  return Promise.all(biomes.map(loadLight)).then((ok) => ok.every(Boolean));
}

function light(biome: BiomeId): MountainLight {
  const l = LIGHTS[biome];
  if (!l) throw new Error(`palette: ${biome}'s light is not in yet (loadLight)`);
  return l;
}

/** One change of light on a mountain's run. */
export interface JourneyStop {
  /** Metres where the light starts to leave the stop before. */
  from: number;
  /** Metres where this stop is full. Stops run in order and never overlap. */
  at: number;
  /** How much of the day has gone, 0..1 (the soundscape's valley bell, in place of an evening's dusk). */
  dusk: number;
  /** What changes from the stop before. Anything live through the shared uniforms or the sky can change
   *  here; the props and the mid-ground keep their baked colours (tall, low), so a late stop keeps
   *  hazards dark with hazardDim rather than recolouring them. */
  edit: (p: Palette) => void;
}

/** The journey of every mountain, in metres: the time of day, which is the same on any course of the
 *  mountain. RETUNE HERE when run lengths change: every distance in the sun's journey is in this table and
 *  nowhere else. What belongs to a place rather than to the hour (a street's lamplight, a cavern's dark)
 *  is in PLACES below, keyed to the course's own sections. Round 7 restaged every row to ART.md 15. (Round 10, the
 *  load3 lane: each mountain's rows are in its light file, light/<biome>light.ts, and land here as it loads, loadLight.) */
export const JOURNEY: Record<BiomeId, JourneyStop[]> = {} as Record<BiomeId, JourneyStop[]>;

/** Round 8, the light lane: a mountain's other hour (the Almanac's `hourOpen`, G4's reward: a second Clear Skies
 *  palette). `start` edits the mountain's Clear Skies, which is the title's and the run's first light, and
 *  `journey` replaces JOURNEY for the run; the places (PLACES) lie over it as they do over the day. */
export interface AltHour {
  /** What the title's pick calls it, beside the day ("Dusk"). */
  name: string;
  /** How the Almanac's card and Ride's line put it after the mountain's name ("at Dusk": "Pinecrest at Dusk").
   *  (Round 8, the hours lane; game/almanac.ts HOUR_PHRASES keeps the same words for the game layer.) */
  phrase: string;
  /** How much of the day has gone at the start (journeyDusk; 0 when left out): a night hour's windows are lit
   *  and its valley bells ring from the first metre. */
  dusk?: number;
  start: (p: Palette) => void;
  journey: JourneyStop[];
}

/** The hours that exist. A mountain missing here has only its day (the Almanac's card waits on it). (Round 10, the
 *  load3 lane: each in its mountain's light file, here once it loads; HAS_ALT says which exist before then.) */
export const ALT_HOURS: Partial<Record<BiomeId, AltHour>> = {};

/** How fast the hour's journey runs against the course's metres (core ride, DECISIONS 504): 1 on every whole mountain;
 *  FIRST_PACE on a save's short first run, so its 1,450 m open in the gold and end in the first of the night. */
let hourPace = 1;
/** The short first run's pace: the gold holds to 320 m, the dusk is full by 860 and the lamps are lit at its arch. */
export const FIRST_PACE = 2.2;

let hourNow: Hour = (() => {
  try {
    const q = new URLSearchParams(location.search);
    return q.has('debug') && q.get('hour') === 'alt' ? 'alt' : 'day';
  } catch {
    return 'day';
  }
})();

/** The day, or the mountain's other hour. */
export type Hour = 'day' | 'alt';

/** Which hour the next run and the title are lit at (the game sets it from the player's pick, where the Almanac
 *  has opened it, before it sets the course; a dev switch `?debug&hour=alt` turns it on everywhere it exists). A
 *  mountain with no other hour keeps its day. */
export function setHour(h: Hour, pace = 1): void {
  hourNow = h;
  hourPace = pace;
}

/** The pace in force (setHour). */
export function paceOf(): number {
  return hourPace;
}

/** The hour a mountain is lit at now. */
export function hourOf(biome: BiomeId): Hour {
  // (Round 10, the load3 lane: known before the mountain's light is in, HAS_ALT.)
  return hourNow === 'alt' && HAS_ALT.has(biome) ? 'alt' : 'day';
}

const SWATCHES = new Map<BiomeId, { day: [string, string]; alt: [string, string] }>();

/** Round 8, the hours lane: the title's swatch for each of a mountain's two hours, its sky at the start of a run
 *  (zenith and horizon, as CSS hex), so the pick shows the light it picks. Built once a mountain. */
export function hourSwatches(biome: BiomeId): { day: [string, string]; alt: [string, string] } {
  let sw = SWATCHES.get(biome);
  if (!sw) {
    const was = hourNow;
    const sky = (h: Hour): [string, string] => {
      hourNow = h;
      const p = getPalette(biome, Mood.None);
      return ['#' + p.skyZenith.getHexString(), '#' + p.skyHorizon.getHexString()];
    };
    sw = { day: sky('day'), alt: sky('alt') };
    hourNow = was;
    SWATCHES.set(biome, sw);
  }
  return sw;
}

/** The journey in force on a mountain: its day's, or its other hour's. */
export function journeyOf(biome: BiomeId): JourneyStop[] {
  return hourOf(biome) === 'alt' ? ALT_HOURS[biome]!.journey : JOURNEY[biome];
}

/** A place on a mountain: what its section of the course does to the light of the hour. */
export interface Place {
  /** The section it is. */
  kind: SectionKind;
  /** Which of the mountain's sections of that kind, from 0 down the run (omitted: every one). */
  nth?: number;
  /** A place that is not a section (Lanternfall's Cloud Sea, which lies between two lips): where it lies
   *  on a course, the metres it comes in and goes out over; null where the course has none. Its kind is
   *  then only a label. */
  span?: (course: Course) => { z0: number; z1: number; rise: number; fall: number } | null;
  /** Metres before its section's end that the place lets go (a roof that stops short of its section). */
  ends?: number;
  /** The metres it lets go over, past its end (omitted: 75 for a roof, 90 in the open). */
  fall?: number;
  /** What the place changes, over the journey's palette at its own middle. */
  edit: (p: Palette) => void;
}

export const lamps = (p: Palette, k: number): void => {
  p.lamps = Math.max(p.lamps, k);
};

/** The grade by place (ART.md 15, rule 5), keyed to the course's own sections, so a Daily's shuffled
 *  acts carry their places with them. A row is a place's own picture: its exposure and split tone, its
 *  air, and what lights it. Blended in over the section's own blend and out past its end. (Round 10, the load3 lane:
 *  each mountain's in its light file, here once it loads.) */
export const PLACES: Record<BiomeId, Place[]> = {} as Record<BiomeId, Place[]>;

/** Lanternfall's cloud lets go this many metres above the lip of the break, so the camera's whip onto the
 *  valley (game/shots.ts lands it 26 m short of the lip) finds it already open. (Round 8, the review: 80 m
 *  until the sim batch moved the break's lip from 1568 to 1715 m; the cloud followed the lip and closed over the
 *  run to 1635 m, so ART.md 15's break "about 1500" was ridden blind and no frame before the lip saw the valley.
 *  It now lets go as the Cloud Sea's set piece ends, about 1455 m, and the run comes out under the deck with the
 *  valley of lanterns opening ahead over the last of the high ground, the whip still landing on it open.) */
export const CLOUD_BREAK = 260;

/** Where Lanternfall's cloud lets go (sim z): CLOUD_BREAK above the break's lip, but never sooner than 360 m
 *  into the cloud nor later than 80 m above the lip (a Daily's acts may lie closer together). */
export function cloudLetGo(cl: { z0: number; z1: number }): number {
  return Math.min(cl.z1 - 80, Math.max(cl.z1 - CLOUD_BREAK, cl.z0 + 360));
}

const copyOf = (p: Palette): Palette => lerpPalette(p, p, 0, {} as Palette);

const STOPS = new Map<string, Palette[]>();

/** A mountain's palettes at the start and at each stop of its journey (at the hour in force), built on first use. */
function journeyStops(biome: BiomeId): Palette[] {
  const key = biome + ':' + hourOf(biome);
  let st = STOPS.get(key);
  if (!st) {
    st = [getPalette(biome, Mood.None)];
    for (const stop of journeyOf(biome)) {
      const p = copyOf(st[st.length - 1]);
      stop.edit(p);
      p.shadowDir = shadowFrom(p.sunDir, p.shadowSwing, p.shadowMinEl);
      st.push(p);
    }
    STOPS.set(key, st);
  }
  return st;
}

/** How far along its journey a run is: 0 at the start, n at the n-th stop, smooth between, flat where
 *  the light holds (so the world re-blends only while it moves). */
export function journeyProgress(biome: BiomeId, run: number): number {
  const stops = journeyOf(biome);
  const metres = run * hourPace;
  let at = 0;
  for (let i = 0; i < stops.length; i++) {
    const k = Math.max(0, Math.min(1, (metres - stops[i].from) / (stops[i].at - stops[i].from)));
    if (k <= 0) break;
    at = i + k * k * (3 - 2 * k);
  }
  return at;
}

/** The hour's palette `metres` into a run, with no place in it. */
function hourPalette(biome: BiomeId, metres: number, out: Palette): Palette {
  const st = journeyStops(biome);
  const at = journeyProgress(biome, metres);
  const i = Math.min(Math.floor(at), st.length - 2);
  return lerpPalette(st[i], st[i + 1], at - i, out);
}

/** A place as it lies on one course: its section's ends, the metres it comes in and goes out over, and
 *  its palette (the hour's at its middle, with the place's edit). */
interface LaidPlace {
  z0: number;
  z1: number;
  rise: number;
  fall: number;
  pal: Palette;
  /** How finely its weight steps the stamp (a span changes the whole picture, so it steps finer). */
  steps?: number;
  /** A roof's place (a tunnel): it holds only a sled under the roof (journeyPalette's `over`). */
  roof?: boolean;
}

const LAID = { day: new WeakMap<Course, LaidPlace[]>(), alt: new WeakMap<Course, LaidPlace[]>(), first: new WeakMap<Course, LaidPlace[]>() };

/** A course's places, in order down the run, laid on first use (a walk of its sections, once). */
function laidPlaces(course: Course): LaidPlace[] {
  const cache = LAID[hourPace !== 1 ? 'first' : hourOf(course.biome)];
  let laid = cache.get(course);
  if (laid) return laid;
  laid = [];
  const table = PLACES[course.biome];
  const seen = new Map<SectionKind, number>();
  // (Places that are not sections lie where they say; they are laid after the sections', below.)
  const spans: LaidPlace[] = [];
  for (const pl of table) {
    const sp = pl.span?.(course);
    if (!sp) continue;
    const pal = copyOf(hourPalette(course.biome, (sp.z0 + sp.z1) / 2, {} as Palette));
    pl.edit(pal);
    spans.push({ ...sp, pal, steps: 240 });
  }
  for (let z = 0, guard = 0; guard < 80; guard++) {
    const sec = course.section(z);
    const n = seen.get(sec.kind) ?? 0;
    seen.set(sec.kind, n + 1);
    for (const pl of table) {
      if (pl.span || pl.kind !== sec.kind || (pl.nth !== undefined && pl.nth !== n)) continue;
      const pal = copyOf(hourPalette(course.biome, (sec.z0 + sec.z1) / 2, {} as Palette));
      pl.edit(pal);
      // A roof closes over quickly and lets go quickly (the burst out of a cavern is under two seconds);
      // an open place comes in over its section's own blend.
      const roof = sec.kind === 'tunnel';
      // (A place that lets go faster than a roof steps the stamp finer, so the world re-blends as often as its light
      // moves: Frostfang's cavern, round 8's review.)
      laid.push({ z0: sec.z0 + (roof ? sec.blend * 0.5 : 0), z1: sec.z1 - (pl.ends ?? 0), rise: roof ? Math.max(30, sec.blend * 0.5) : Math.max(40, sec.blend), fall: pl.fall ?? (roof ? 75 : 90), pal, roof, steps: pl.fall !== undefined && pl.fall < 75 ? 160 : undefined });
      break;
    }
    if (sec.kind === 'finish') break;
    z = sec.z1 + 0.5;
  }
  // A span is blended last, over whatever section it crosses: inside the cloud nothing else is seen.
  laid.push(...spans);
  cache.set(course, laid);
  return laid;
}

const smooth01 = (x: number): number => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

/** How far a sled `height` metres over the snow stands over any roof, 0..1: no roof stands lower than the
 *  air under it needs (landmarks.ts ENC_MAX, 44 m), so a sled higher than that is in the open. */
export function overRoof(height: number): number {
  return smooth01((height - 46) / 20);
}

/** How fully a laid place holds the frame at `metres` (0..1). */
function placeWeight(l: LaidPlace, metres: number): number {
  if (metres <= l.z0 || metres >= l.z1 + l.fall) return 0;
  return smooth01((metres - l.z0) / l.rise) * (1 - smooth01((metres - (l.z1 - 10)) / (l.fall + 10)));
}

/** Clear Skies' palette `metres` into a run, written into out (which must not be one of the cached
 *  stops): the hour's light, and over it the place the course is in there, when the course is given.
 *  Chaos moods keep their own palette: the caller only calls this for Mood.None. `over` (0..1) is how far
 *  the sled stands over any roof (overRoof): a tunnel's place holds a sled under its roof, not one a vent
 *  has thrown high over the stretch where the roof gave way to its flight. (Round 8's review: Ember's Cinder
 *  Gate seen from a hundred metres up was one red wash of the hall's own air.) */
export function journeyPalette(biome: BiomeId, metres: number, out: Palette, course?: Course, over = 0): Palette {
  hourPalette(biome, metres, out);
  if (course && course.biome === biome) {
    for (const l of laidPlaces(course)) {
      const w = placeWeight(l, metres) * (l.roof ? 1 - over : 1);
      if (w > 0) lerpPalette(out, l.pal, w, out);
    }
  }
  return out;
}

/** A number that changes whenever journeyPalette's answer would, in steps fine enough to blend smoothly
 *  and coarse enough that the world re-blends only while the light moves. */
export function journeyStamp(biome: BiomeId, metres: number, course?: Course, over = 0): number {
  let key = Math.round(journeyProgress(biome, metres) * 400) + (hourOf(biome) === 'alt' ? 7e8 : 0);
  if (course && course.biome === biome) {
    const laid = laidPlaces(course);
    for (let i = 0; i < laid.length; i++) {
      const w = placeWeight(laid[i], metres) * (laid[i].roof ? 1 - over : 1);
      if (w > 0) key += (i + 1) * 4001 * Math.round(w * (laid[i].steps ?? 64));
    }
  }
  return key;
}

/** How much of the day has gone `metres` into a run, 0..1. Allocates nothing (the soundscape asks
 *  every frame). */
export function journeyDusk(biome: BiomeId, metres: number): number {
  // Lanternfall is ridden at the end of night, from the first metre: its lamps and windows are always lit.
  if (biome === 'lantern') return 1;
  const stops = journeyOf(biome);
  const at = journeyProgress(biome, metres);
  const i = Math.min(Math.floor(at), stops.length - 1);
  const a = i > 0 ? stops[i - 1].dusk : hourOf(biome) === 'alt' ? (ALT_HOURS[biome]!.dusk ?? 0) : 0;
  return a + (stops[i].dusk - a) * (at - i);
}

// ---------------------------------------------------------------------------------------------------
// Low's poster. Low and the phone's lowest tier have no post pass, so the grade by place and the film
// curve cannot be drawn over the frame: they are baked into the colours the frame is drawn with (ART.md
// 15, "Tiers, designed"). The same exposure, lift and gain, saturation, contrast and split tone the
// composite applies, and the same curve, on the snow, the sky, the air, the clouds and the far ranges.

let poster = false;
const posterWhite = new Color();
let posterOut: Palette | null = null;

/** Low draws the poster (materials.ts turns it on with the tier). */
export function setPoster(on: boolean): void {
  poster = on;
}

/** One colour through a palette's grade and the film curve, in place. `lit` is how bright the surface
 *  is drawn with this colour (lit snow about 0.85 of it), so the curve bends it where it will sit. */
function gradeColor(col: Color, g: Grade, lit = 1): Color {
  const e = (g.exposure ?? 1) * lit;
  let r = col.r * e;
  let gg = col.g * e;
  let b = col.b * e;
  r = r * g.gain.r + g.lift.r * 0.6 * Math.max(1 - r, 0);
  gg = gg * g.gain.g + g.lift.g * 0.6 * Math.max(1 - gg, 0);
  b = b * g.gain.b + g.lift.b * 0.6 * Math.max(1 - b, 0);
  let l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
  r = Math.max(0, (l + (r - l) * g.saturation - 0.18) * g.contrast + 0.18);
  gg = Math.max(0, (l + (gg - l) * g.saturation - 0.18) * g.contrast + 0.18);
  b = Math.max(0, (l + (b - l) * g.saturation - 0.18) * g.contrast + 0.18);
  l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
  const hiK = Math.max(0, Math.min(1, (l - 0.3) / 0.6));
  const loK = 1 - Math.max(0, Math.min(1, (l - 0.04) / 0.36));
  if (g.hi && g.lo) {
    r *= (1 + (g.hi.r - 1) * hiK) * (1 + (g.lo.r - 1) * loK);
    gg *= (1 + (g.hi.g - 1) * hiK) * (1 + (g.lo.g - 1) * loK);
    b *= (1 + (g.hi.b - 1) * hiK) * (1 + (g.lo.b - 1) * loK);
  }
  const m = Math.max(r, gg, b);
  const d = (0.2126 * r + 0.7152 * gg + 0.0722 * b) * 0.4 + m * 0.6 + 1e-4;
  const k = (filmValue(d) / d / lit) * (g.tone ?? 1) + (1 - (g.tone ?? 1)) / lit;
  return col.setRGB(r * k, gg * k, b * k);
}

/** The palette a tier draws with: the palette itself, or on Low its poster (a scratch copy, reused). */
export function tierLook(p: Palette): Palette {
  if (!poster) return p;
  const o = (posterOut = lerpPalette(p, p, 0, posterOut ?? ({} as Palette)));
  const g = p.grade;
  gradeColor(o.snowLit, g, 0.85);
  if (g.posterSnow) {
    const l = Math.max(o.snowLit.r, o.snowLit.g, o.snowLit.b);
    o.snowLit.lerp(posterWhite.setRGB(l, l, l), g.posterSnow);
  }
  if (g.posterKey) {
    const l = Math.max(o.snowLit.r, o.snowLit.g, o.snowLit.b);
    if (l > g.posterKey) o.snowLit.multiplyScalar(g.posterKey / l);
  }
  if (p.posterSunSat < 1) {
    const s = o.sunColor;
    const l = Math.max(s.r, s.g, s.b);
    s.setRGB(l + (s.r - l) * p.posterSunSat, l + (s.g - l) * p.posterSunSat, l + (s.b - l) * p.posterSunSat);
  }
  if (p.posterSnowSat < 1) {
    const s = o.snowLit;
    const l = 0.2126 * s.r + 0.7152 * s.g + 0.0722 * s.b;
    s.setRGB(l + (s.r - l) * p.posterSnowSat, l + (s.g - l) * p.posterSnowSat, l + (s.b - l) * p.posterSnowSat);
  }
  for (const col of [o.snowShade, o.snowDeep, o.fog, o.air.far, o.skyZenith, o.skyHorizon, o.skyBelow, o.hemiSky, o.ridge[0], o.ridge[1], o.ridge[2], o.clouds.lit, o.clouds.shade, o.clouds.rim, o.deck.lit, o.deck.shade, o.deck.glow, o.massif.rock, o.atmo.valleyColor, o.poster.shadow]) gradeColor(col, g);
  // (The pools' silver is lit snow: graded where the lit snow is.)
  gradeColor(o.poolSilver.color, g, 0.85);
  if (g.posterMute) {
    for (const col of [o.snowShade, o.snowDeep]) {
      const l = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
      col.lerp(posterWhite.setRGB(l, l, l), g.posterMute);
    }
  }
  if (g.posterCool) {
    // The baked shade's hue at the lit snow's own value.
    const l = Math.max(o.snowLit.r, o.snowLit.g, o.snowLit.b);
    const s = Math.max(o.snowShade.r, o.snowShade.g, o.snowShade.b, 1e-4);
    o.snowLit.lerp(posterWhite.copy(o.snowShade).multiplyScalar(l / s), g.posterCool);
  }
  if (o.skyMid) gradeColor(o.skyMid, g);
  if (o.skyBand.color) gradeColor(o.skyBand.color, g);
  if (o.mist) gradeColor(o.mist, g);
  // A poster's sun is a flat disc of the light's own colour: nothing on Low can bloom, and a core over 1
  // only clips to white.
  const top = Math.max(o.sunCore.r, o.sunCore.g, o.sunCore.b, 1);
  o.sunCore.multiplyScalar(1.05 / top);
  // The sun's scatter is a gradient on the dome where the other tiers have shafts.
  o.sunGlow *= 1.25;
  return o;
}
