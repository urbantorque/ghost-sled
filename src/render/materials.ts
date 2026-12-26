import { Color, DoubleSide, FrontSide, type Material, NormalBlending, NotEqualStencilFunc, ShaderMaterial, type Texture, UniformsLib, UniformsUtils, Vector2, Vector3, Vector4 } from 'three';
import { BEST_HEX, FRIEND_HEX } from '../game/beats';
import { CREST_U, GLAZE_HI, GLAZE_LO } from '../sim/oldrun';
import { FAR_GLSL, farUniforms } from './farshadow';
import { localUniforms, setLocalLightTier } from './lights';
import { Palette, setPoster, tierLook } from './palette';
import { ICE_MIRROR_GLSL, iceMirror } from './postfx/reflect';
import { relief, startReliefBake } from './snowrelief';

// One shared stylized lighting model for every surface (ART.md section 2). All materials share the
// same uniform objects by reference, so a mood change updates the whole world at once.

export const shared = {
  /** The temporal lane (postfx/taa.ts): which frame of 64 the screen-space dithers (a near prop's fade, the
   *  soft shadow's tap rotation) are on while the temporal reconstruction runs, so it averages them into a
   *  smooth fade and penumbra; 0 (a dither fixed on the screen, as round 7) everywhere else. */
  uNoiseFrame: { value: 0 },
  uSunDir: { value: new Vector3(0, 1, 0) },
  uSunColor: { value: new Color(1, 1, 1) },
  uHemi: { value: new Color(0.5, 0.6, 0.9) },
  uRim: { value: new Color(1, 0.8, 0.7) },
  uFog: { value: new Color(1, 0.8, 0.8) },
  uFogNear: { value: 60 },
  uFogFar: { value: 500 },
  uLanternPos: { value: new Vector3() },
  uLanternColor: { value: new Color('#FFB45E') },
  uLantern: { value: 0 },
  /** The sled lantern's pool (Lantern Night): xyz is the point on the snow under the sled's prow that
   *  the pool centres on, w its strength, 1 on the snow and easing to 0 as the sled rises about 3.5 m
   *  off it (world.ts), so the pool never lies detached under an airborne rider. lanternLight() uses
   *  it too: the pool's warm light fills the legs, the sled and the lower coat from below. */
  uLanternLow: { value: new Vector4(0, 0, 0, 0) },
  uTime: { value: 0 },
  uSnowLit: { value: new Color(1, 1, 1) },
  uSnowShade: { value: new Color(0.6, 0.7, 0.9) },
  uSnowDeep: { value: new Color(0.4, 0.45, 0.8) },
  uSparkle: { value: 1 },
  uIceMood: { value: 0 },
  /** How much of the sky a glaze mirrors is the cold of the deep upper sky (palette.glazeCool). */
  uGlazeCool: { value: 0 },
  uShadeTint: { value: new Color('#5868B8') },
  /** The rider's position: props between it and the camera dissolve. */
  uFocus: { value: new Vector3() },
  /** 1 right after a perfect landing (decaying to 0) and while the results frame the wreck: every
   *  gift within about 3 m of the rider shrinks away. */
  uFocusClear: { value: 0 },
  /** Sky gradient, for what glazed ice mirrors. */
  uSkyZenith: { value: new Color(0.2, 0.3, 0.6) },
  uSkyHorizon: { value: new Color(1, 0.8, 0.7) },
  /** Shadow map texels per metre (x) and shadow depth per metre (y), for the snow's soft shadows. */
  uShadowScale: { value: new Vector2(30, 1 / 219) },
  /** Value multiplier on hazards (trees, rocks): below 1 where the mood's snow is dark enough that
   *  hazards would otherwise match it (Glass Ice), so a danger stays the darkest thing on screen. */
  uHazardDim: { value: 1 },
  /** Where the sun or moon disc sits (palette.diskDir): what glazed ice mirrors as its sun path. */
  uDiskDir: { value: new Vector3(0, 0.2, -1).normalize() },
  /** 0 in play, easing to 1 while the results frame the wreck: props dissolve further out from the
   *  lens (no near-plane branches over the hero shot) and gifts cut by the frame edge shrink away. */
  uResults: { value: 0 },
  /** 1 while the title's attract reel plays: a hazard standing right behind the hero on screen
   *  dissolves, so the key art keeps a clean silhouette (world.ts sets it). */
  uTitleClear: { value: 0 },
  /** Gifts glow marigold from within and hold through the fog (Blizzard); 0 in clear moods. */
  uGiftGlow: { value: 0 },
  /** Cast-shadow strength (palette.shadowK): 1 normally, faint and soft in Blizzard's diffuse light. */
  uShadowK: { value: 1 },
  /** How much the fog swallows hazards (palette.hazardFog). */
  uHazardFog: { value: 1 },
  /** 1 in bright day moods, 0 at night (from the lit snow's luminance, as the snow shader's dayK). */
  uDayK: { value: 1 },
  /** How deep the painted clouds' slow shadows drift over the snow (palette.clouds.shadow; 0 on Low
   *  and in moods without sun). */
  uCloudShadow: { value: 0 },
  /** Mist pooled low over the course (fogged()): x its strength (0..1), y how thick it lies, metres. It
   *  settles on the course's floor (uFogFloor), so the corridor far ahead and the hollows past the banks
   *  sit in a soft layer of it while the banks, the treetops and the rider stand clear. */
  uMist: { value: new Vector2(0, 7) },
  /** Round 9 (Gullhaven): how far the low mist keeps off what lies far under the course's floor (0 on every other
   *  mountain: the hollows past the banks brim with it). Over the sea the air under the cliff is clear. */
  uMistDeep: { value: 0 },
  uMistColor: { value: new Color(1, 1, 1) },
  /** The floor the mist settles on, a plane down the stretch of course ahead in three.js coordinates:
   *  y = x + y * z. Terrain fits it to the course's base height as the chunks stream. */
  uFogFloor: { value: new Vector2(0, 0) },
  /** Aerial perspective: looking toward the sun the fog takes on its warmth (forward scatter). */
  uFogSun: { value: 0 },
  /** How much the low mist drifts in banks over the course (palette atmo.drift; 0 on Low). */
  uMistDrift: { value: 0 },
  /** 1 on Medium and High: the snow's finer painted detail (sastrugi, packed tracks, micro glitter).
   *  Low skips it (setCloudShadows carries the tier). */
  uSnowFx: { value: 1 },
  /** Round 9 (Gullhaven): how much of the broad dunes and the wind slab's bands the snow carries (1 on every other
   *  mountain). Seen from a long flight over a wide open moor they lay in even rings, and next to the sea read as sand.
   *  Under 1, the near ripples' troughs are half as deep too (the feel pass: soft figure-like shadows). */
  uSnowBands: { value: 1 },
  /** Round 7, the air (fogColor): what the haze turns to in the far plane, what it cools to away from the
   *  sun, and x: how far the far colour comes in (1 is the palette's own reach), y: how much thicker the air
   *  lies below the lens, so a valley fills with it before a crest does. */
  uAirFar: { value: new Color(0.5, 0.6, 0.9) },
  uAirCool: { value: new Color(1, 1, 1) },
  uAir: { value: new Vector4(1, 0.35, 0, 0) },
  /** A second key light on the snow, moving: Frostfang's aurora (rgb, strength), and what the shade
   *  between its curtains turns to. */
  uKey2: { value: new Vector4(0, 0, 0, 0) },
  uKey2Shade: { value: new Color(0.3, 0.2, 0.6) },
  /** Light from below (Ember's lava and caldera): rgb and strength. It finds what faces down and sideways. */
  uUnder: { value: new Vector4(0, 0, 0, 0) },
  /** How strongly the local lights (lights.ts) light the world under this palette. */
  uLampK: { value: 0.3 },
  /** Round 8: how much the air takes a lamp's colour near it (palette.lampAir; LIGHT_GLSL lampAir). */
  uLampAir: { value: 0 },
  /** Low's painted pools laid over in their own hue (palette.poolSoft). */
  uPoolSoft: { value: 0 },
  /** Round 8, the hours lane: a lamp's pool as Lanternfall paints it (palette.poolSilver; LIGHT_GLSL silverPool):
   *  rgb the silver the snow's own lilac lifts toward, w how far (0: the light is added in its hue, as everywhere). */
  uPoolSilver: { value: new Vector4(0, 0, 0, 0) },
  /** How much a canopy glows with the light behind it (Sakura's blossom). */
  uLeaf: { value: 0 },
  /** The visual lift's light (LIFT_GLSL): x the snow's bounce, y the sky's fill, z light through what is
   *  thin, w the snow's sheen toward the light. Each is the palette's strength (palette.lift) times the
   *  tier's share: every tier but Low takes all four; Low takes none here (applyLift folds its bounce
   *  into uUnder, a constant it already draws with). */
  uLiftK: { value: new Vector4(0, 0, 0, 0) },
  /** What the snow throws back up, at full strength: the snow round the lens as the lens sees it, lit
   *  and shaded in the palette's share (applyLift). */
  uBounce: { value: new Color(0, 0, 0) },
  /** The sky's fill: what a face turned up takes (the high sky) and one turned to the horizon. */
  uSkyUp: { value: new Color(0, 0, 0) },
  uSkySide: { value: new Color(0, 0, 0) },
  ...localUniforms,
  ...posterUniforms(),
  // (The visual lift's far shadows: the field every lit material reads in farShadow(). farshadow.ts.)
  ...farUniforms,
};

/** Low's poster (the visual lift, poster lane; POSTER_GLSL below): x 1 on Low and 0 on every other tier,
 *  y the painted rim on a silhouette, z the hero's, w how hard a cast shadow's edge is cut. uPosterShade:
 *  rgb the colour Low paints a cast shadow's shade toward, w how far. uPosterSnow: x the steps the snow's light
 *  is painted in (0: smooth), y how soft each step's edge is. (A function, so the uniforms sit
 *  in `shared` with the rest and every material that spreads it reads them.) */
function posterUniforms() {
  return { uPoster: { value: new Vector4(0, 0, 0, 0) }, uPosterShade: { value: new Vector4(0, 0, 0, 0) }, uPosterSnow: { value: new Vector4(0, 0, 0, 0) } };
}

/** What Low's poster layer draws from the palette in force (poster.ts), written by applyPalette: how strong
 *  its painted shafts are (the grade's shafts times the poster's), whether a bright place may throw its own,
 *  the light they are painted in (the key light's own colour, warmed toward the clouds' rim), and the frame's
 *  foot and corners and the shade colour laid over them. */
export const posterFrame = { shafts: 0, place: 1, light: new Color(1, 1, 1), shade: new Color(0.1, 0.12, 0.3), foot: 0, vignette: 0 };

/** Cloud shadows on the snow are a Medium and High touch (world.ts turns them off on Low), and so is
 *  the snow's finer painted detail (uSnowFx). */
let cloudShadowsOn = true;
let cloudShadowK = 0;
let mistDriftK = 0;
export function setCloudShadows(on: boolean): void {
  cloudShadowsOn = on;
  shared.uCloudShadow.value = on ? cloudShadowK : 0;
  shared.uSnowFx.value = on ? 1 : 0;
  shared.uMistDrift.value = on ? mistDriftK : 0;
  // (Low: the snow alone takes the nearest few local lights, as painted pools. lights.ts.)
  setLocalLightTier(!on);
  setPoster(!on);
  shared.uPoster.value.x = on ? 0 : 1;
  // (The visual lift's terms by tier: the last palette's, again. The light lane's one line here.)
  if (liftPalette) applyLift(liftPalette);
}

let liftPalette: Palette | null = null;
const liftLit = new Color();
const liftShade = new Color();

/** The visual lift's light from a palette (the light lane, DECISIONS 361): the snow's bounce, the sky's
 *  fill by the normal, light through what is thin and the snow's sheen, as palette.lift asks, by tier.
 *  Every tier but Low draws all four in LIFT_GLSL (a handful of sums a pixel, no taps). Low draws none of
 *  them: its share of the bounce is added to uUnder, the light from below it already draws with, so it
 *  costs Low nothing. A lift of 0 everywhere is round 7's picture. */
function applyLift(p: Palette): void {
  liftPalette = p;
  const L = p.lift;
  // What the snow round the lens looks like, so what it throws back: its lit colour as the snow shader
  // draws it (a trace of the key's hue by day, the moon's whole colour at night) over the share in the
  // sun, its shade over the rest. The aurora's green where it lies on the snow (Frostfang) goes up too.
  const sunMax = Math.max(p.sunColor.r, p.sunColor.g, p.sunColor.b, 1e-3);
  const day = shared.uDayK.value;
  liftLit.setRGB(0.85 + 0.15 * p.sunColor.r / sunMax, 0.85 + 0.15 * p.sunColor.g / sunMax, 0.85 + 0.15 * p.sunColor.b / sunMax);
  liftLit.lerp(p.sunColor, 1 - day).multiply(p.snowLit).multiplyScalar(0.88 * (1 - 0.06 * day));
  liftShade.copy(p.snowShade).lerp(p.snowDeep, 0.2);
  const b = shared.uBounce.value.copy(liftShade).lerp(liftLit, L.sun);
  if (p.key2.k > 0) b.lerp(liftShade.copy(p.key2.color).multiplyScalar(0.7), Math.min(0.4, p.key2.k * 0.32));
  b.multiply(L.tint);
  // (The sky the shade side sees is the half away from the key: the horizon's glow toward the sun is the
  // key's own, so the low sky here is the horizon cooled as the air cools away from the sun.)
  shared.uSkyUp.value.copy(p.skyMid ?? p.skyZenith).lerp(p.skyZenith, 0.35).lerp(p.hemiSky, 0.4);
  shared.uSkySide.value.copy(p.skyHorizon).lerp(p.fog, 0.3).lerp(shared.uSkyUp.value, 0.55).multiply(p.air.cool);
  const u = shared.uUnder.value;
  u.set(p.under.color.r, p.under.color.g, p.under.color.b, p.under.k);
  if (cloudShadowsOn) {
    shared.uLiftK.value.set(L.bounce, L.sky, L.through, L.sheen);
  } else {
    shared.uLiftK.value.set(0, 0, 0, 0);
    // Low: the bounce rides in the light from below, which already finds what faces down and sideways
    // (toonLightK), in the share Low's flat light can carry. Its colour and the lava's add.
    const bk = L.bounce * 0.55;
    if (bk > 0) {
      const r = u.x * u.w + b.r * bk;
      const g = u.y * u.w + b.g * bk;
      const bb = u.z * u.w + b.b * bk;
      const m = Math.max(r, g, bb, 1e-4);
      u.set(r / m, g / m, bb / m, m);
    }
  }
}

/** Your best distance (gold-white) and an unbeaten friend's (mint) as bands painted across the
 *  corridor by the snow shader: zero draw calls on every tier and nothing extra in the mirror. Declared
 *  with the snow material, so nothing recompiles when a band appears. World sets them each run frame
 *  (three.js z, corridor centre x, half-width with 2 m over each bank, and the best band's flare
 *  0..1); a half-width of 0 hides a band. */
export const bands = {
  uBestZ: { value: 0 },
  uBestX: { value: 0 },
  uBestHW: { value: 0 },
  uBestK: { value: 0 },
  /** New ground: metres the flare's wave of light has run on down the slope from the band (0: none). */
  uBestWave: { value: 0 },
  uBestC: { value: new Color(BEST_HEX) },
  uFriendZ: { value: 0 },
  uFriendX: { value: 0 },
  uFriendHW: { value: 0 },
  uFriendC: { value: new Color(FRIEND_HEX) },
  /** Round 12 (the g1 lane, G2): a drawn pixel's share of a full-size one (the resolution scaler's scale), so a far
   *  band's dimming is reckoned in full-size pixels: at 0.6 a band thinner than its floor is up to a sixth brighter than
   *  round 11 drew it; its coverage stays a drawn pixel's (distBand). 1 for the avalanche's inset, drawn at full size
   *  (world.ts). The ghosts' runner lines read it too (trails.ts GhostTrails rail(), wave B): DECISIONS 445's grey was
   *  the "Your best" ghost's rails, not this band. */
  uBandPx: { value: 1 },
};

/** The bare ground, one set per mountain (ART.md section 4): the snow shader lays it wherever the
 *  terrain says the ground is bare (ground.ts). uRockStyle is x: metres between strata, y: metres along a
 *  cell, z: how it is cut (0 faceted strata, 1 fluted ice, 2 basalt columns, 3 dressed stone), w: the
 *  strata's dip. uRockGlow is the thin light in Ember's cracks. */
export const rock = {
  uRockLit: { value: new Color(0.5, 0.45, 0.55) },
  uRockShade: { value: new Color(0.2, 0.18, 0.28) },
  uRockDeep: { value: new Color(0.1, 0.09, 0.16) },
  uRockLedge: { value: new Color(1, 1, 1) },
  uRockGlow: { value: new Color(0, 0, 0) },
  uRockStyle: { value: new Vector4(1.35, 3.6, 0, 0.1) },
};

/** What the frozen lake mirrors (lakemirror.ts): the sky and the peaks, baked down the fall line. x and
 *  y are the tangents the bake's edge and top reach, z how much of it to use (0 until the first bake). */
export const lake = {
  uLakeSky: { value: null as Texture | null },
  uLakeMap: { value: new Vector3(3.7, 1.2, 0) },
  /** The forest on the lake's banks, as the ice mirrors it. */
  uLakeTrees: { value: new Color(0.05, 0.2, 0.2) },
  /** The clock of the ground's own small loops (spindrift, a crack's breath), held under reduced motion. */
  uGroundTime: { value: 0 },
};

interface RockSet {
  lit: string;
  shade: string;
  deep: string;
  ledge: string;
  style: [number, number, number, number];
}

const ROCK: Record<string, RockSet> = {
  summit: { lit: '#94889E', shade: '#3C3654', deep: '#25213A', ledge: '#FFFFFF', style: [1.35, 3.6, 0, 0.1] },
  // (Round 8's review: wider, taller shards, so a wall reads as a few cut planes of ice and not a fine crumple. Upright
  // flutes broken into drums were tried after it and read as stripes and a plaid from the air.)
  fang: { lit: '#8FCDF2', shade: '#1B4A9E', deep: '#071A58', ledge: '#D6ECFF', style: [2.4, 9.5, 1, 0] },
  // (Basalt is near black, so the lava's light and the sky's edge are what model it: a mid grey-mauve rock
  // read as brown walls in an even light.)
  volcano: { lit: '#43383F', shade: '#17131A', deep: '#0B0910', ledge: '#7A7076', style: [1.5, 6.5, 2, 0] },
  // (Sakura's rock is the spine's ink, with snow lying on its ledges: moss on them read as olive banks
  // under the torii's warm bars, and the paler rock as a lilac wall at the snow's own value.)
  // (Round 8's review: in the navy of the shade, the torii row's cut walls and the chute's crags read as "navy cubes
  // under white lids", Frostfang's language. The ink leans to the wine of the spine's lacquer, so it is stone.)
  cone: { lit: '#94868C', shade: '#4A3E4C', deep: '#2A2230', ledge: '#AEA4B6', style: [1.2, 2.5, 3, 0.02] },
};

function applyRock(p: Palette): void {
  const set = ROCK[p.massif.peak] ?? ROCK.summit;
  // A night mood's snow goes down with the light, and the rock has to go with it.
  const lum = p.snowLit.r * 0.3 + p.snowLit.g * 0.59 + p.snowLit.b * 0.11;
  const k = 0.3 + 0.7 * Math.min(1, lum);
  rock.uRockLit.value.set(set.lit).multiplyScalar(k);
  rock.uRockShade.value.set(set.shade).lerp(p.snowDeep, 0.18).multiplyScalar(0.5 + 0.5 * k);
  rock.uRockDeep.value.set(set.deep).multiplyScalar(0.5 + 0.5 * k);
  rock.uRockLedge.value.set(set.ledge).multiplyScalar(set.style[2] === 3 ? k : 1);
  rock.uRockGlow.value.copy(p.accentProp).multiplyScalar(p.massif.lava > 0 ? 1.1 : 0);
  // (Frostfang's crevasse ice has a light of its own inside it.)
  if (set.style[2] === 1) {
    rock.uRockGlow.value.setRGB(0.04, 0.38, 0.62).multiplyScalar(0.3 + 0.32 * Math.min(1, p.lamps));
    // Its ice goes down with the hazards under the cavern's roof (0.45 there, 0.78 in the open night,
    // which is left alone), so the cavern's walls are the dark of its frame and the glow at their feet
    // is the light.
    const dim = Math.min(1, p.hazardDim / 0.78);
    rock.uRockLit.value.multiplyScalar(dim * dim);
    rock.uRockShade.value.multiplyScalar(dim * dim);
    rock.uRockDeep.value.multiplyScalar(dim);
  }
  rock.uRockStyle.value.set(...set.style);
  lake.uLakeTrees.value.copy(p.tallDark).lerp(p.tall, 0.35).multiplyScalar(0.8);
}

/** How far the snow's shade leans to its own dark on every mountain (core ride, DECISIONS 504). */
const SHADE_DEEP = 0.2;

export function applyPalette(full: Palette): void {
  // (Low draws the poster: the grade and the film curve baked into these colours. palette.ts.)
  const p = tierLook(full);
  applyRock(p);
  shared.uSunDir.value.copy(p.sunDir);
  shared.uSunColor.value.copy(p.sunColor);
  shared.uHemi.value.copy(p.hemiSky);
  shared.uRim.value.copy(p.rim);
  shared.uFog.value.copy(p.fog);
  shared.uFogNear.value = p.fogNear;
  shared.uFogFar.value = p.fogFar;
  shared.uLantern.value = p.lantern ? 1 : p.lanternGlow;
  cloudShadowK = p.clouds.shadow;
  shared.uCloudShadow.value = cloudShadowsOn ? cloudShadowK : 0;
  shared.uSnowLit.value.copy(p.snowLit);
  // (Core ride, DECISIONS 504: a step deeper into the shade's own dark, so a bank, a wall and a crest hold their shape.)
  shared.uSnowShade.value.copy(p.snowShade).lerp(p.snowDeep, SHADE_DEEP * p.shadowK);
  shared.uSnowDeep.value.copy(p.snowDeep);
  shared.uSparkle.value = p.sparkle;
  shared.uIceMood.value = p.ice;
  shared.uGlazeCool.value = p.glazeCool;
  shared.uShadeTint.value.copy(p.snowShade).lerp(p.snowDeep, 0.5);
  shared.uSkyZenith.value.copy(p.skyMid ?? p.skyZenith).lerp(p.skyZenith, 0.5);
  shared.uSkyHorizon.value.copy(p.skyHorizon);
  shared.uHazardDim.value = p.hazardDim;
  shared.uDiskDir.value.copy(p.diskDir);
  shared.uGiftGlow.value = p.giftGlow;
  shared.uShadowK.value = p.shadowK;
  shared.uHazardFog.value = p.hazardFog;
  const lum = (p.snowLit.r * 0.3 + p.snowLit.g * 0.59 + p.snowLit.b * 0.11 - 0.7) / 0.25;
  const k = Math.max(0, Math.min(1, lum));
  shared.uDayK.value = k * k * (3 - 2 * k);
  // The mist: by day a cool breath of the fog (cold air pools, so it leans to the shade's periwinkle);
  // at night the moonlit valley mist the sky already paints between its ridges, so the two meet. A
  // whiteout is all fog already and takes less of it.
  const dense = Math.max(0, Math.min(1, (260 - p.fogFar) / 110));
  if (p.mist) shared.uMistColor.value.copy(p.mist).lerp(p.fog, 0.3);
  // (The snow's white only by day: under Ember's dusk it greyed the ash, which is lit by the horizon.)
  else shared.uMistColor.value.copy(p.fog).lerp(p.skyHorizon, 0.35).lerp(p.snowLit, 0.25 * shared.uDayK.value);
  // A drifting mist (Haunted Hollow's above all) lies a little deeper, so its banks roll round the
  // hazards' feet and the hollows past the banks brim with it.
  shared.uMist.value.set((p.mist ? 0.5 + 0.3 * p.mistK : 0.58) * (1 - 0.5 * dense), 5 + 4 * dense + 3 * p.atmo.drift * (p.mist ? 1 : 0.4));
  shared.uMistDeep.value = p.massif.seaOcean > 0 ? 1 : 0;
  // (Round 9's feel pass: 0.3 on Gullhaven, where at 0.5 the shelf seen from the air over a gully still lay in even
  // wavy bands, read as contour lines.)
  shared.uSnowBands.value = p.massif.seaOcean > 0 ? 0.3 : 1;
  mistDriftK = p.atmo.drift;
  shared.uMistDrift.value = cloudShadowsOn ? mistDriftK : 0;
  // Forward scatter toward the sun, strongest by day; a moon gets a little.
  // A disc dimmed behind smoke or gone under the horizon scatters less: at full strength a pale sun's
  // colour lay over Ember's dark halls as a grey veil (the review's "grey fog with a line in it").
  shared.uFogSun.value = (0.2 + 0.4 * shared.uDayK.value) * (1 - 0.6 * dense) * p.air.scatter * Math.min(1, 0.25 + 0.75 * p.sunDisc);
  shared.uAirFar.value.copy(p.air.far);
  shared.uAirCool.value.copy(p.air.cool);
  shared.uAir.value.set(1, p.air.low * (1 - 0.7 * dense), 0, 0);
  shared.uKey2.value.set(p.key2.color.r, p.key2.color.g, p.key2.color.b, p.key2.k);
  shared.uKey2Shade.value.copy(p.key2.shade);
  shared.uLampK.value = p.lamps;
  shared.uLampAir.value = p.lampAir;
  shared.uPoolSoft.value = p.poolSoft;
  shared.uPoolSilver.value.set(p.poolSilver.color.r, p.poolSilver.color.g, p.poolSilver.color.b, p.poolSilver.k);
  shared.uLeaf.value = p.leaf;
  // (Low's poster: read only where uPoster.x is 1, which setCloudShadows sets with the tier.)
  const ps = p.poster;
  shared.uPoster.value.set(shared.uPoster.value.x, ps.rim, ps.hero, ps.edge);
  shared.uPosterShade.value.set(ps.shadow.r, ps.shadow.g, ps.shadow.b, ps.shadowK);
  shared.uPosterSnow.value.set(ps.steps, ps.soft, 0, 0);
  posterFrame.shafts = p.grade.shafts * ps.shafts;
  posterFrame.place = ps.shafts;
  const sc = p.sunColor;
  const sm = Math.max(sc.r, sc.g, sc.b, 0.001);
  posterFrame.light.setRGB(sc.r / sm, sc.g / sm, sc.b / sm).lerp(p.clouds.rim, 0.3);
  // (Half way to the poster's own shade colour: from the deep snow alone, a warm mountain's foot went brown.)
  posterFrame.shade.copy(p.snowDeep).lerp(p.snowShade, 0.35).lerp(ps.shadow, 0.5).multiplyScalar(0.55);
  posterFrame.foot = ps.foot;
  posterFrame.vignette = ps.vignette;
  // (Sets uUnder too: Low's share of the bounce rides in it.)
  applyLift(p);
}

/** The visual lift's light (the light lane, DECISIONS 361), a chunk of LIGHT_GLSL: the light that is not
 *  the key's. The chase lens looks down the run toward the sun on every mountain, so most of what it sees
 *  of a building, a tree or a rock is its shade side, and round 7 drew that side as one flat value. Here
 *  the shade has form: a face turned up takes the high sky's colour, one turned to the horizon the low
 *  sky's, and what faces sideways and down takes the snow's bounce (warm where the snow round it is in
 *  the sun, cool where it is in shade, coloured by the place: the palette's lift). Light comes through
 *  what is thin when the key is behind it (liftThrough: blossom and foliage, ice, glass). uLiftK is 0 on
 *  Low, where every function here returns at its first line. */
export const LIFT_GLSL = /* glsl */ `
uniform vec4 uLiftK;
uniform vec3 uBounce;
uniform vec3 uSkyUp;
uniform vec3 uSkySide;

/** The sky's fill and the snow's bounce on a surface of colour lit facing n, laid on col (the key's
 *  picture of it) mostly on its shade side (t is how much of the key it takes). The sky is a light of its
 *  own: its bright half stands opposite the key and high, so on the shade side a face turned up and back
 *  toward the lens is lighter and bluer than one turned across the slope, and the side toward the key
 *  darkest: the shade gets three values where it had one. What faces down and sideways takes the bounce.
 *  What it adds is the surface's own colour lit, never a wash: the fill's own hue is half held back, so a
 *  plum lacquer stays plum and the navy navy; a dark surface takes a quarter of it (ink, basalt, trunks and
 *  the coat are the frame's darks, its spine); and the shade side's own flat value gives back about what
 *  the fill puts in, so it gains form, not milk. The lit side is left as the key draws it. */
vec3 liftFill(vec3 col, vec3 lit, vec3 n, float t) {
  if (uLiftK.x + uLiftK.y <= 0.0) return col;
  vec3 skyDir = normalize(vec3(-uSunDir.x, 0.9, -uSunDir.z));
  float sky = clamp(0.5 + 0.5 * dot(n, skyDir), 0.0, 1.0);
  sky *= sky;
  float ground = smoothstep(0.3, -0.9, n.y);
  vec3 skyC = mix(uSkySide, uSkyUp, smoothstep(-0.3, 0.6, n.y));
  vec3 fill = skyC * (sky * uLiftK.y) + uBounce * (ground * uLiftK.x);
  fill = mix(vec3(dot(fill, vec3(0.2126, 0.7152, 0.0722))), fill, 0.5);
  float shadeK = 1.0 - 0.75 * t;
  float litL = dot(lit, vec3(0.2126, 0.7152, 0.0722));
  float give = 0.24 * smoothstep(0.02, 0.2, litL);
  return col * (1.0 - give * (1.0 - t) * min(uLiftK.x + uLiftK.y, 1.0)) + lit * fill * (shadeK * mix(0.25, 1.0, smoothstep(0.03, 0.25, litL)));
}

/** How much of the key light comes through a thin surface facing n, seen from v, when the key is behind
 *  it: through a face turned from the light, where it is thinnest (thin, 0 at a face seen square on, 1 at
 *  its outline), so it gathers at the rim and a big face keeps its shade plane (the critic: lit across
 *  the whole of it, a canopy went to one value and an ice rib lost its plane). A cheap translucency: the
 *  light's direction bent by the normal. 0 on Low. */
float liftThrough(vec3 n, vec3 v, float thin) {
  if (uLiftK.z <= 0.0) return 0.0;
  float bent = clamp(dot(v, -normalize(uSunDir + n * 0.45)), 0.0, 1.0);
  return uLiftK.z * bent * bent * bent * (0.1 + 0.9 * thin);
}
`;

export const LIGHT_GLSL = /* glsl */ `
uniform float uNoiseFrame;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uHemi;
uniform vec3 uRim;
uniform vec3 uFog;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uLanternPos;
uniform vec3 uLanternColor;
uniform float uLantern;
uniform vec4 uLanternLow;
uniform float uTime;
uniform vec3 uShadeTint;
uniform vec3 uDiskDir;
uniform vec3 uAirFar;
uniform vec3 uAirCool;
uniform vec4 uAir;
uniform vec4 uKey2;
uniform vec3 uKey2Shade;
uniform vec4 uUnder;
uniform float uLampK;
uniform float uLampAir;
uniform float uPoolSoft;
uniform vec4 uPoolSilver;
uniform float uLeaf;
uniform vec4 uLocalPos[8];
uniform vec4 uLocalCol[8];
uniform float uLocalCount;
uniform float uLocalProps;
${LIFT_GLSL}

/** The local lights (lights.ts: lamps, windows, lantern gates, lava, fireworks) on a surface at wp facing
 *  n, as light to multiply the surface's own colour by. Each falls off smoothly to nothing at its radius
 *  (no spike at the lamp, no edge on the snow) and wraps a third of the way round a form. count is how
 *  many this surface takes: the loop stops there, so a frame with no lamp near costs one compare. */
vec3 localLight(vec3 wp, vec3 n, float count) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    if (float(i) >= count) break;
    vec4 lp = uLocalPos[i];
    vec3 d = lp.xyz - wp;
    float d2 = dot(d, d);
    float q = d2 / (lp.w * lp.w);
    if (q < 1.0) {
      float a = 1.0 - q;
      float ndl = dot(n, d) * inversesqrt(max(d2, 1e-4));
      // (The visual lift: what faces down over a lamp's pool takes the pool's light back off the snow, uLiftK.x.)
      acc += uLocalCol[i].rgb * (uLocalCol[i].a * a * a * (0.35 + 0.65 * max(ndl, 0.0) + uLiftK.x * max(-n.y, 0.0)));
    }
  }
  return acc * uLampK;
}

/** Round 8, the hours lane: a lamp's pool on the snow as Lanternfall paints it (ART.md 15: lilac snow with a
 *  silver lit side, never a gold floor). The light lane added each pool's marigold to the lilac snow, and three
 *  critics read the darker road that made the pools strong as a peach or gold floor. Here a pool keeps the snow's
 *  own lilac and lifts its value toward silver (uPoolSilver.rgb, as far as uPoolSilver.w), and the lamp's own hue
 *  is laid only at its heart, so the marigold is the lamp and a small warm core under it. L is localLight's sum
 *  at this point; painted (Low) gives the same pool in flat values: a silver disc and a smaller warm heart, the
 *  poster's painted pool, never a stain of the lamp's colour across the snow. */
vec3 silverPool(vec3 col, vec3 L, float painted) {
  float li = max(L.r, max(L.g, L.b));
  vec3 hue = L / max(li, 1e-4);
  float lift;
  float heart;
  if (painted > 0.5) {
    // (Two soft steps and a small heart: at 0.6 and 1 with hard edges the pools were near-white islands.)
    lift = smoothstep(0.03, 0.09, li) * 0.32 + smoothstep(0.2, 0.32, li) * 0.26;
    heart = smoothstep(0.6, 0.72, li) * 0.32;
  } else {
    // (The lift kept off the pool's faint rim and the heart begun a step sooner: a wide pale lift read to the first
    // critic as a milky haze where a lamp's own small warm pool read as lamplight.)
    lift = smoothstep(0.08, 0.6, li) * 0.8;
    heart = smoothstep(0.35, 1.1, li) * min(li, 1.4) * 0.55;
  }
  vec3 c = mix(col, max(col, uPoolSilver.rgb), lift * uPoolSilver.w);
  return c + hue * heart;
}

vec3 toonLightK(vec3 lit, vec3 shade, vec3 n, vec3 v, float shadow, float rimK) {
  float ndl = dot(n, uSunDir);
  float t = smoothstep(-0.12, 0.42, ndl) * mix(0.18, 1.0, shadow);
  vec3 col = mix(shade, lit * uSunColor, t);
  col += uHemi * 0.07 * (0.5 + 0.5 * n.y);
  // Light from below (Ember): what faces down or sideways takes the lava's colour, so a column, a trunk
  // and the rider are lit from underneath while the snow under them is not.
  col += (lit * 0.8 + 0.03) * uUnder.rgb * (uUnder.a * smoothstep(0.55, -0.7, n.y));
  // The visual lift: the sky's fill and the snow's bounce (LIFT_GLSL), mostly on the shade side.
  col = liftFill(col, lit, n, t);
  float fres = 1.0 - clamp(dot(n, v), 0.0, 1.0);
  fres = fres * fres * fres;
  col += uRim * fres * rimK * (0.35 + 0.65 * t);
  return col;
}

vec3 toonLight(vec3 lit, vec3 shade, vec3 n, vec3 v, float shadow) {
  return toonLightK(lit, shade, n, v, shadow, 0.3);
}

vec3 lanternLight(vec3 col, vec3 base, vec3 wp, vec3 n) {
  if (uLantern <= 0.0) return col;
  vec3 d = uLanternPos - wp;
  float dist = length(d);
  float att = clamp(1.0 - dist / 34.0, 0.0, 1.0);
  att *= att * uLantern * 1.3;
  // Right round the sled the lamp's forward beam gives way to the pool's fill below: at full strength it
  // blew the sled deck out to a pinkish white while the rider stayed cold.
  att *= 1.0 - 0.6 * uLanternLow.w * (1.0 - smoothstep(1.2, 3.2, length(wp - uLanternLow.xyz)));
  float ndl = max(dot(n, d / max(dist, 0.001)), 0.0) * 0.75 + 0.25;
  // Near-white parts (a kicker's snow cap, a gift's pale ribbon) take the lamp more gently: at full
  // strength they bloomed into a white hairline across the frame.
  float whiteB = smoothstep(0.55, 0.85, min(base.r, min(base.g, base.b)));
  vec3 lit = col + base * uLanternColor * att * ndl * 1.7 * (1.0 - 0.6 * whiteB);
  // The pool the lantern throws on the snow lights the rider from below (uLanternLow): the legs, the
  // sled and the lower coat sit in its warm light, fading up the body (the head and shoulders keep the
  // moon), out past the pool's edge and as the sled leaves the snow. Lit only from ahead, the rider
  // stayed cold while the pool washed the deck pink. A small floor on the base keeps it visible on the
  // ink-navy coat.
  vec3 dl = wp - uLanternLow.xyz;
  float fill = uLanternLow.w * (1.0 - smoothstep(0.12, 1.0, dl.y)) * step(-0.4, dl.y) * (1.0 - smoothstep(0.9, 1.9, length(dl.xz)));
  vec3 lampC = mix(vec3(dot(uLanternColor, vec3(0.2126, 0.7152, 0.0722))), uLanternColor, 0.66);
  lit += (base * 0.45 + 0.09) * lampC * fill * (0.6 + 0.4 * clamp(0.5 - 0.5 * n.y, 0.0, 1.0)) * uLantern;
  // Lamplight on a saturated warm surface (the runners, beanie and scarf) keeps that surface's own
  // hue: added over the cool moonlit rim it drifted to a hot pink-magenta once it bloomed, and the
  // player's colour is vermillion (ART.md section 1).
  float hiB = max(base.r, 0.001);
  float warmK = smoothstep(0.55, 0.85, (base.r - max(base.g, base.b)) / hiB) * smoothstep(0.05, 0.4, att * ndl + fill * 0.5);
  return mix(lit, base / hiB * lit.r, warmK);
}

uniform vec2 uMist;
uniform float uMistDeep;
uniform vec3 uMistColor;
uniform vec2 uFogFloor;
uniform float uFogSun;
uniform float uMistDrift;

/** How much of the low mist lies over a point d metres from the lens: it settles on the course's floor
 *  (uFogFloor) and thins with height above it, and it only gathers with distance, so the rider and the
 *  snow round it always stay clear. */
float mistNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  // (Round 10, the smooth2 lane: the hash at the four corners side by side, each lane of a vec4 taking the steps of
  // the old mistHash(c): c3 = fract(c.xyx * 0.1031), c3 += dot(c3, c3.yzx + 33.33), fract((c3.x + c3.y) * c3.z). The
  // same values to a rounding, a quarter of the instructions: hash13x4.)
  vec4 px = fract((i.x + vec4(0.0, 1.0, 0.0, 1.0)) * 0.1031);
  vec4 py = fract((i.y + vec4(0.0, 0.0, 1.0, 1.0)) * 0.1031);
  vec4 d = px * (py + 33.33) + py * (px + 33.33) + px * (px + 33.33);
  vec4 h = fract(((px + d) + (py + d)) * (px + d));
  return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
}
float mistAt(vec3 wp, float d) {
  float h = wp.y - (uFogFloor.x + uFogFloor.y * wp.z);
  float m = uMist.x * exp(-max(h, 0.0) / max(uMist.y, 0.5)) * smoothstep(18.0, 120.0, d);
  // (Round 9: and none of it down the sea cliff, where the stacks and the clefts' walls stand in clear air.)
  m *= 1.0 - uMistDeep * smoothstep(-30.0, -160.0, h);
  if (uMistDrift > 0.0) {
    // The mist drifts: banks some 30 m across roll slowly over the course on the wind, thinning to
    // gaps between them and changing as they go. It never lies thicker than the still mist did, so a
    // hazard in it reads no worse.
    vec2 q = wp.xz * 0.034 + vec2(uTime * 0.11, uTime * 0.045);
    float n = mistNoise(q) * 0.65 + mistNoise(q * 2.3 + vec2(3.1, -uTime * 0.05)) * 0.35;
    m *= mix(1.0, 0.25 + 0.75 * n, uMistDrift);
  }
  return m;
}

/** The air's colour along a sight line, d metres out (round 7: aerial perspective in hue, not only in
 *  value). Near, it is the mood's fog; with distance it turns to the far plane's colour (uAirFar: the
 *  mountain's blue, or its own air). Toward the sun's disc it glows with the sun's scatter, a tight
 *  glow round the disc and a broad one across that side of the sky; away from the sun it cools. */
vec3 fogColor(vec3 dir, float d) {
  vec3 c = mix(uFog, uAirFar, smoothstep(uFogFar * 0.3, uFogFar * 1.5, d) * uAir.x);
  float sd = dot(dir, uDiskDir);
  float fwd = pow(max(sd, 0.0), 6.0) + 0.3 * max(sd, 0.0) * max(sd, 0.0);
  c = mix(c, max(c, uSunColor * 0.94), min(fwd * uFogSun, 0.85));
  return c * mix(vec3(1.0), uAirCool, max(-sd, 0.0) * 0.7);
}

/** How much of the air lies between the lens and a point d metres out: the mood's distance fog, and
 *  the air below the course's own floor lying thicker (uAir.y), so a valley and what stands in it gather
 *  haze well before the run ahead or a crest at the same distance does. (Below the floor, not below the
 *  lens: the whole run ahead is below the lens.) */
float fogAmount(vec3 wp, float d) {
  float f = smoothstep(uFogNear, uFogFar, d);
  float h = wp.y - (uFogFloor.x + uFogFloor.y * wp.z);
  float low = smoothstep(-12.0, -190.0, h) * smoothstep(uFogNear * 0.7, uFogFar * 0.55, d);
  return 1.0 - (1.0 - f) * (1.0 - uAir.y * 0.7 * low);
}

/** Round 8 (V5, the light lane): the air takes a lamp's colour near it. Only the materials that already read the
 *  local lights (the snow and the shared toon model, LAMP_AIR) draw it: in every other program that fogs (the
 *  mid-ground, the village, life, the gates) the lights' two vec4 arrays were compiled out, and naming them here made
 *  them live, so three re-sent them at each material change, about five uniform4fv calls a Low frame (glcount.js;
 *  notes/r8-perf.md, never a uniform array of vectors in a shared material). Each local light the props take (none on
 *  Low) hangs a haze of its own hue round it, and a sight line d metres long in dir gathers what it passes
 *  through: an inverse-square haze whose integral along the line is closed (two atans), normalised so a line
 *  through the light's heart across its whole breadth gathers 1, and cut off at the light's reach so a frame is
 *  never washed by a lamp beside it. A light the lens stands inside (the ones that ride with the rider) gives
 *  little, so the hero is never seen through a fog of its own light. */
#ifdef LAMP_AIR
vec3 lampAir(vec3 dir, float d) {
  vec3 acc = vec3(0.0);
  if (uLampAir <= 0.0) return acc;
  for (int i = 0; i < 8; i++) {
    if (float(i) >= uLocalProps) break;
    vec4 lp = uLocalPos[i];
    vec3 rel = lp.xyz - cameraPosition;
    float b = dot(rel, dir);
    float r2 = dot(rel, rel);
    float h2 = max(r2 - b * b, 0.0);
    float s = lp.w * 0.3;
    float H = sqrt(h2 + s * s);
    float g = s * (atan((d - b) / H) + atan(b / H)) / (3.14159 * H);
    g *= max(1.0 - h2 / (lp.w * lp.w), 0.0) * smoothstep(0.5, 1.2, sqrt(r2) / lp.w);
    acc += uLocalCol[i].rgb * (uLocalCol[i].a * max(g, 0.0));
  }
  return acc * (uLampK * uLampAir);
}
#endif

vec3 fogged(vec3 col, vec3 wp) {
  vec3 dv = wp - cameraPosition;
  float d = length(dv);
  float f = fogAmount(wp, d);
  #ifdef DEEP_CLEAR
    // (Round 9's feel pass, Gullhaven: what stands in the sea far under the cliff, its stacks and the clefts' walls,
    // keeps the sea's own clear air out to a few kilometres, as the sea plane draws it (SEA_GLSL). Fogged to the sky's
    // pale air a thousand metres down, the stacks stood on the dark water as pale posts, read as posts by the critics.)
    f *= 1.0 - 0.9 * smoothstep(-30.0, -160.0, wp.y - (uFogFloor.x + uFogFloor.y * wp.z)) * (1.0 - smoothstep(2500.0, 6000.0, d));
  #endif
  col = mix(col, uMistColor, mistAt(wp, d) * (1.0 - f));
  vec3 dir = dv / max(d, 0.001);
  #ifdef LAMP_AIR
  return mix(col, fogColor(dir, d), f) + lampAir(dir, d);
  #else
  return mix(col, fogColor(dir, d), f);
  #endif
}

float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
/** Round 10 (the smooth2 lane): hash13 at a lattice cell's four corners, (i), (i + x), (i + y), (i + x + y), with z 0,
 *  hash13's own steps on each lane of a vec4 (z's fract is 0, so its terms drop out of the dot). The same values to a
 *  rounding; the D3D compiler, which inlines every call of a shader's noise, gets a quarter of the instructions for
 *  them, and the snow (43 value noises) compiles a fifth sooner (notes/r10-smooth2.md). */
vec4 hash13x4(vec2 i) {
  vec4 px = fract((i.x + vec4(0.0, 1.0, 0.0, 1.0)) * 0.1031);
  vec4 py = fract((i.y + vec4(0.0, 0.0, 1.0, 1.0)) * 0.1031);
  vec4 d = px * 31.32 + py * (py + 31.32);
  return fract(((px + d) + (py + d)) * d);
}
/** Round 10: hash13(vec3(c, z.x)) and hash13(vec3(c, z.y)) side by side, as hash13x4 (the cell's x and y shared). */
vec2 hash13z2(vec2 c, vec2 z) {
  vec2 q = fract(c * 0.1031);
  vec2 pz = fract(z * 0.1031);
  vec2 d = q.x * (pz + 31.32) + q.y * (q.y + 31.32) + pz * (q.x + 31.32);
  return fract(((q.x + d) + (q.y + d)) * (pz + d));
}
${FAR_GLSL}
`;

/** The sled lantern's pool of light on the snow (Lantern Night, ART.md section 7), shared by the snow
 *  and the groove so the cut never glows on its own: a tight round pool about 3.5 to 4 m across,
 *  centred just under the sled's prow (`low`, shared.uLanternLow), brightest at its heart and falling
 *  off softly all the way to its edge. A flat fill with a hard rim read as an orange decal or a stage
 *  spotlight; a wide soft spill smeared into a long beige streak across the foreground. As the sled
 *  rises off the snow the pool shrinks and dims (low.w), so it never lies detached ahead of an
 *  airborne rider. The lamp colour is a desaturated amber. */
export const LANTERN_POOL_GLSL = /* glsl */ `
float lanternPool(vec2 p, vec4 low) {
  float d = length(p - low.xz) / mix(0.6, 1.0, low.w);
  return exp(-d * d * 0.62) * (1.0 - smoothstep(1.7, 2.3, d)) * low.w;
}
vec3 lanternLamp(vec3 lanternColor) {
  // A desaturated amber: at full saturation the pool read as a peach ellipse.
  return mix(vec3(dot(lanternColor, vec3(0.2126, 0.7152, 0.0722))), lanternColor, 0.66);
}
`;

/**
 * Low's poster (the visual lift, poster lane): the stylised tricks Low paints where the other tiers draw an
 * effect (ART.md 15, "Tiers, designed"). Every function returns its input untouched unless uPoster.x is 1,
 * which it is on Low alone, so a material that carries the chunk costs the other tiers one compare.
 *
 * - posterRim: the painted rim. Low has no bloom and no occlusion to cut a silhouette out of the snow, so
 *   the edge that faces the key light takes a hard band of that light's own colour, laid over the surface
 *   like a stroke of gouache rather than added as a glow, and all round the outline when the light is
 *   behind. A saturated warm surface (the rider's vermillion) takes it in its own hue. The hero (HERO, the
 *   rider's materials) takes a wider, stronger band than a prop.
 * - posterShadow, posterShade: a cast shadow as a poster paints it. Low's only cast shadow is to come from
 *   the far shadow field (the farlight lane); where that is read on Low, its lit share goes through
 *   posterShadow (its edge cut harder, uPoster.w) and the shade it darkens toward through posterShade (a
 *   lean to the palette's poster shadow colour). Both are the identity on every other tier.
 */
export const POSTER_GLSL = /* glsl */ `
uniform vec4 uPoster;
uniform vec4 uPosterShade;
uniform vec4 uPosterSnow;
// (Round 10, the smooth lane: whether the poster is on, which a material that knows its tier gives as a constant, the
// snow's SNOW_LOW, so the compiler drops the other tier's branch.)
#ifndef POSTER_ON
#define POSTER_ON uPoster.x
#endif
/** The snow's light in a poster's flat values: shade to lit in uPosterSnow.x steps (2: shade, a middle and lit),
 *  each edge a short soft ramp uPosterSnow.y wide, so a slope reads as shapes of light and shade rather
 *  than an airbrushed fall-off. */
float posterValue(float t) {
  if (POSTER_ON <= 0.0 || uPosterSnow.x < 0.5) return t;
  float q = clamp(t, 0.0, 1.0) * uPosterSnow.x;
  return (floor(q) + smoothstep(0.5 - uPosterSnow.y, 0.5 + uPosterSnow.y, fract(q))) / uPosterSnow.x;
}
vec3 posterRim(vec3 col, vec3 base, vec3 n, vec3 v, float shadow, float k, float hero) {
  if (POSTER_ON <= 0.0) return col;
  float edge = 1.0 - clamp(dot(n, v), 0.0, 1.0);
  // The side toward the light, and the whole outline when the light is behind the form.
  float facing = smoothstep(-0.15, 0.35, dot(n, uSunDir));
  float behind = smoothstep(0.0, 0.6, dot(-v, uSunDir));
  float side = max(facing, behind * 0.85);
  // A prop's band is its outermost facets on the light's side; the hero's is wider and runs all round it,
  // in the key light's colour on the light's side and the sky's on the other.
  // (The hero's band crisper and never under 0.6 round the outline: at 0.4 off the light's side no critic saw it.)
  float from = mix(0.64, 0.48, hero);
  float band = smoothstep(from, from + mix(0.1, 0.07, hero), edge) * mix(side, 0.6 + 0.4 * side, hero);
  vec3 keyC = uSunColor / max(max(uSunColor.r, uSunColor.g), max(uSunColor.b, 0.001));
  vec3 rimC = mix(uRim, keyC, mix(0.65, side, hero));
  float hiB = max(base.r, 0.001);
  float warm = smoothstep(0.5, 0.8, (base.r - max(base.g, base.b)) / hiB);
  rimC = mix(rimC, base / hiB * 1.08, warm);
  float amt = band * mix(0.5, 1.0, shadow) * clamp(k * mix(uPoster.y, uPoster.z, hero) * mix(2.2, 3.0, hero), 0.0, 1.0);
  return mix(col, max(col, rimC), amt);
}
float posterShadow(float s) {
  if (POSTER_ON <= 0.0) return s;
  return mix(s, smoothstep(0.38, 0.62, s), uPoster.w);
}
vec3 posterShade(vec3 shade, float s) {
  if (POSTER_ON <= 0.0) return shade;
  return mix(shade, uPosterShade.rgb, uPosterShade.w * (1.0 - s));
}
`;

const SHADOW_VERT_PARS = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>
`;

const SHADOW_FRAG_PARS = /* glsl */ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
`;

/** Vertex body that fills vWorldPos / vNormalW and drives three's shadow chunks. */
const STD_VERT = /* glsl */ `
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vec4 wp4 = vec4(transformed, 1.0);
  vec3 nrm = objectNormal;
  #ifdef USE_INSTANCING
    wp4 = instanceMatrix * wp4;
    nrm = mat3(instanceMatrix) * nrm;
  #endif
  wp4 = modelMatrix * wp4;
  vWorldPos = wp4.xyz;
  vNormalW = normalize(mat3(modelMatrix) * nrm);
`;

function lightsUniforms() {
  return UniformsUtils.clone(UniformsLib.lights);
}

/** Round 8, snow as the hero material (the snow lane, V1): the snow's own near-lens surface, in the gouache's
 *  three values (ART.md 15 rule 3: painted detail, never noise). Powder lies in pillows the wind laid and the
 *  sastrugi it carved, forms the key light draws with their own shadows (the second attempt, snowrelief.ts); a
 *  groomed lane is a smoother, whiter lane in swaths; the grain under the lens is a stipple of small dabs,
 *  each tilted its own way; a glint is a facet whose mirror of the light turns to the eye, so glints move with
 *  the view and gather toward the sun; light bleeds cool through the snow at a shadow's edge. Needs hash13 and
 *  uSunDir (LIGHT_GLSL). */
export const SNOW_SURF_GLSL = /* glsl */ `
  // (Off for now, the main lane's call after the stills' critics: a groomed lane's corduroy read as speed lines
  // down the fall line and as scanlines across it, and the powder's painted faces and hollows as smudges and
  // camouflage on a tall phone frame; the corduroy turns back on here. The painted pillows are gone: the second
  // attempt makes them forms the light draws, notes/r8-snow2.md.)
  const float CORDUROY_RIB = 0.0;
  /** Round 8, second attempt (snowrelief.ts): the relief's height in metres, powder's pillows and the sastrugi. */
  // (uReliefK: x the pillows' and y the sastrugi's height, z the light the forms turn to and from, w the sheen on them.)
  #define RELIEF_PILLOW uReliefK.x
  #define RELIEF_SASTRUGI uReliefK.y
  /** The slope of the light the relief is drawn by: the key's own bearing, never higher than about 18 degrees, as a
   *  painter lowers the light to model a form (under a high noon sun a pillow was barely there). */
  const float RELIEF_TAN = 0.32;
  /** Value noise with its gradient (value, d/dx, d/dy) in one pass, on vnoise's own lattice. */
  vec3 vnoiseD(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    vec2 du = 6.0 * f * (1.0 - f);
    vec4 h = hash13x4(i);
    float a = h.x;
    float b = h.y;
    float c = h.z;
    float d = h.w;
    float k = a - b - c + d;
    return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, du * (vec2(b - a, c - a) + k * u.yx));
  }
  /** Powder laid by the wind in soft pillows, a metre or two across the wind and two or three times that along
   *  it, lying as the ripples do (about 30 degrees off the fall line, so never converging like speed lines): x
   *  how high (0 a hollow, 1 a crest), yz its slope per metre of world x and z. */
  vec3 snowPillows(vec2 p) {
    const vec2 RA = vec2(0.866, 0.5);
    const vec2 RB = vec2(-0.5, 0.866);
    vec2 q = vec2(dot(p, RA), dot(p, RB));
    vec3 a = vnoiseD(q * vec2(0.62, 0.24) + vec2(3.7, 1.3));
    vec3 b = vnoiseD(q * vec2(1.45, 0.6) + vec2(11.3, 5.9));
    vec2 g = a.yz * vec2(0.62, 0.24) * 0.7 + b.yz * vec2(1.45, 0.6) * 0.3;
    return vec3(a.x * 0.7 + b.x * 0.3, RA * g.x + RB * g.y);
  }
  /** A groomed lane: the groomer's swaths 4.3 m wide down the lane, each a soft value step of its own (never an
   *  edge: long straight lines down the fall line read as speed lines, ART.md 4), and corduroy ribs 30 cm apart
   *  lying across the fall line, as on a leap's landing. across is metres across the lane (the corridor's own
   *  lateral), z metres along, fw metres a pixel spans along the run, sunZ the sun's side along it (-1 behind the
   *  lens .. 1 ahead). x: the rib's light (the face turned to the sun lit, the other in its own shade; with the sun
   *  square across the run the troughs alone read), y: the swath's step (-1..1), z: unused, w: how much of the ribs
   *  shows (they go before they could alias into dune bands). */
  vec4 corduroy(float across, float z, float fw, float sunZ) {
    float swh = vnoise(vec2(across / 4.3, 3.7)) * 2.0 - 1.0;
    // (Each swath's ribs a little off its neighbour's, as each pass of the groomer lays its own.)
    float ph = fract(z / 0.3 + 0.37 * floor(across / 4.3 + 0.5));
    float face = sin(6.2831853 * ph);
    float trough = smoothstep(0.25, 0.5, abs(ph - 0.5)) - 0.5;
    float lit = sign(face * sunZ) * pow(abs(face * sunZ), 0.6) - trough * 0.55;
    return vec4(lit, swh, 0.0, 1.0 - smoothstep(0.12, 0.28, fw / 0.3));
  }
  /** The snow's grain under the lens, painted: a stipple of small dabs lying along the wind, each a step lighter,
   *  level or darker than the snow and tilted its own way. x the step (-1, 0, 1), yz the dab's tilt (its normal's
   *  world xz), w how much of a dab covers this point. */
  vec4 snowGrain(vec2 p) {
    const vec2 RA = vec2(0.866, 0.5);
    vec2 q = vec2(dot(p, RA), dot(p, vec2(-RA.y, RA.x))) * vec2(11.0, 3.4);
    vec2 c = floor(q);
    vec2 f = fract(q) - 0.5;
    float h = hash13(vec3(c, 37.0));
    vec2 o = hash13z2(c, vec2(5.3, 8.9)) - 0.5;
    float m = 1.0 - smoothstep(0.2, 0.4, length(f - o * 0.34));
    return vec4(h < 0.36 ? -1.0 : (h > 0.7 ? 1.0 : 0.0), o * 2.0, m);
  }
  /** A crystal's facet, tilted off the snow's normal n by tilt (its normal's xz): how nearly its mirror of the
   *  key light turns to the eye v (1 dead on). As the lens moves other facets catch it. */
  float facetMirror(vec3 n, vec2 tilt, vec3 v) {
    return max(dot(reflect(-uSunDir, normalize(n + vec3(tilt.x, 0.0, tilt.y))), v), 0.0);
  }
  /** Round 8, second attempt (the snow2 lane): the wind's relief as forms the light draws (snowrelief.ts). Two
   *  baked tiles, world-anchored: powder's pillows (RGB its height and slope, A where sastrugi lie) and the
   *  sastrugi (RGB). The relief's height at p (world xz) with the pillows at ap metres and the sastrugi at as,
   *  read with the base point's own derivatives (gp, gs: the tiles' uv a pixel either way). */
  const vec2 R_PU = vec2(0.866, 0.5);
  const vec2 R_PV = vec2(-0.5, 0.866);
  const vec2 R_SU = vec2(0.42, 0.91);
  const vec2 R_SV = vec2(-0.91, 0.42);
  vec2 reliefUvP(vec2 p) { return vec2(dot(p, R_PU), dot(p, R_PV)) * (1.0 / 56.0); }
  vec2 reliefUvS(vec2 p) { return vec2(dot(p, R_SU), dot(p, R_SV)) * (1.0 / 14.0); }
  float reliefH(vec2 p, float ap, float as, vec4 gp, vec4 gs) {
    vec4 a = textureGrad(uReliefP, reliefUvP(p), gp.xy, gp.zw);
    float s = as > 0.0 ? textureGrad(uReliefS, reliefUvS(p), gs.xy, gs.zw).r * a.a : 0.0;
    return ap * a.r + as * s;
  }
  /** How much of the key light reaches p past the relief upwind of it (1 all, 0 none): the height is marched toward
   *  the light a few steps, and the light must clear every one at the light's height over the ground's own rise
   *  (lift: the light's slope less the ground's toward it). Crisp at the form, soft further out, long under a low
   *  sun. Low takes two steps over the pillows alone. */
  float reliefShadow(vec2 p, float h0, float ap, float as, vec2 toL, float lift, vec4 gp, vec4 gs, bool fine) {
    float m = 1.0;
    if (fine) {
      m = min(m, lift - (reliefH(p + toL * 0.3, ap, as, gp, gs) - h0) / 0.3);
      m = min(m, lift - (reliefH(p + toL * 0.75, ap, as, gp, gs) - h0) / 0.75);
      m = min(m, lift - (reliefH(p + toL * 1.35, ap, as, gp, gs) - h0) / 1.35);
      m = min(m, lift - (reliefH(p + toL * 2.2, ap, as, gp, gs) - h0) / 2.2);
      m = min(m, lift - (reliefH(p + toL * 3.4, ap, as, gp, gs) - h0) / 3.4);
    } else {
      m = min(m, lift - (reliefH(p + toL * 0.7, ap, 0.0, gp, gs) - h0) / 0.7);
      m = min(m, lift - (reliefH(p + toL * 1.8, ap, 0.0, gp, gs) - h0) / 1.8);
    }
    return smoothstep(-0.05, 0.05, m);
  }
  /** The cool light that bleeds through snow at a shadow's edge: the shade's own hue, richer, at about the lit
   *  snow's brightness (on Ember its plum, on Sakura its lavender). */
  vec3 snowBleed(vec3 lit, vec3 shade) {
    vec3 hue = shade / max(max(shade.r, max(shade.g, shade.b)), 0.001);
    float l = dot(hue, vec3(0.2126, 0.7152, 0.0722));
    return max(mix(vec3(l), hue, 1.35), vec3(0.0)) * dot(lit, vec3(0.2126, 0.7152, 0.0722)) * 0.78;
  }
`;

/** Round 9, the Old Run's track (`makeSnowMaterial(true)`, terrain.ts aTrack): the channel is ice, not snow. The
 *  track's ice is a polished blue-white with long runner scratches along the line and a soft mirror; the glaze, high on
 *  a bend's outside wall where the sim lays it, is a band of deep clear ice that mirrors the sky and the sun hard, with
 *  a scribed bright edge at its top and foot so it reads at speed; the slush in a bend's floor is dull, matte and
 *  churned. Past the lip the parapet's crest is snow. Only the Old Run's terrain compiles any of it. */
const TRACK_GLSL = /* glsl */ `
  #ifdef TRACK
    /** The glaze's band, in shares up the wall (oldrun.ts GLAZE_LO, GLAZE_HI). */
    const float T_GLAZE_LO = ${GLAZE_LO.toFixed(3)};
    const float T_GLAZE_HI = ${GLAZE_HI.toFixed(3)};
    /** Where the parapet's crest starts to round over, in shares up the wall (oldrun.ts CREST_U). */
    const float T_CREST = ${CREST_U.toFixed(3)};
  #endif
`;

/** `street` (round 9, Gablefall's terrain, terrain.ts): the street's trodden snow over cobbles, under STREET. `low`
 *  (round 10): Low's own snow (SNOW_LOW), its finer work and the other tiers' poster test compiled out; terrain.ts
 *  sets it with the tier (setSnowLow). `lite` (round 11, the smooth1 lane): a first visit's snow on the other tiers
 *  (SNOW_LITE), Low's work without Low's poster, until the full one has compiled behind the picture (terrain.ts
 *  setSnowLite). */
export function makeSnowMaterial(track = false, street = false, low = false, lite = false): ShaderMaterial {
  // (Round 8, second attempt: the wind's relief tiles, baked once on idle after the first frame. snowrelief.ts.)
  startReliefBake(() => shared.uSnowFx.value > 0);
  return new ShaderMaterial({
    lights: true,
    // (Round 10, the smooth2 lane: its share of a cold compile's time, for the title's wait: world.ts warmProgress.)
    userData: { compileCost: low || lite ? 3 : 7 },
    // (Round 8, the light lane: the lamps' air, LIGHT_GLSL fogged. The snow already reads the local lights.)
    defines: { LAMP_AIR: 1, ...(track ? { TRACK: 1 } : {}), ...(street ? { STREET: 1 } : {}), ...(low ? { SNOW_LOW: 1 } : lite ? { SNOW_LITE: 1 } : {}) },
    uniforms: { ...lightsUniforms(), ...shared, ...bands, ...rock, ...lake, ...iceMirror, ...relief },
    vertexShader: /* glsl */ `
      ${SHADOW_VERT_PARS}
      #ifdef TRACK
        attribute vec4 aTrack;
        varying vec4 vTrack;
      #endif
      attribute float aEdge;
      attribute float aIce;
      attribute vec4 aKick;
      attribute vec2 aSnow;
      attribute vec4 aRock;
      attribute vec4 aPaint;
      attribute float aGroom;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying float vEdge;
      varying float vIce;
      varying vec4 vKick;
      varying vec2 vSnow;
      varying vec4 vRock;
      varying vec4 vPaint;
      varying float vGroom;
      void main() {
        ${STD_VERT}
        vGroom = aGroom;
        vEdge = aEdge;
        vIce = aIce;
        #ifdef TRACK
          vTrack = aTrack;
        #endif
        vKick = aKick;
        vSnow = aSnow;
        vRock = aRock;
        vPaint = aPaint;
      }
    `,
    fragmentShader: /* glsl */ `
      ${SHADOW_FRAG_PARS}
      ${LIGHT_GLSL}
      ${LANTERN_POOL_GLSL}
      ${TRACK_GLSL}
      #ifdef TRACK
        varying vec4 vTrack;
      #endif
      uniform vec3 uSnowLit;
      uniform vec3 uSnowShade;
      uniform vec3 uSnowDeep;
      uniform float uSparkle;
      uniform float uIceMood;
      uniform float uGlazeCool;
      uniform float uHazardDim;
      uniform vec3 uFocus;
      uniform vec3 uSkyZenith;
      uniform vec3 uSkyHorizon;
      uniform float uBestZ;
      uniform float uBestX;
      uniform float uBestHW;
      uniform float uBestK;
      uniform float uBestWave;
      uniform vec3 uBestC;
      uniform float uFriendZ;
      uniform float uFriendX;
      uniform float uFriendHW;
      uniform vec3 uFriendC;
      uniform float uBandPx;
      uniform vec3 uRockLit;
      uniform vec3 uRockShade;
      uniform vec3 uRockDeep;
      uniform vec3 uRockLedge;
      uniform vec3 uRockGlow;
      uniform vec4 uRockStyle;
      uniform sampler2D uLakeSky;
      uniform vec3 uLakeMap;
      ${ICE_MIRROR_GLSL}
      uniform vec3 uLakeTrees;
      uniform float uGroundTime;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying float vEdge;
      varying float vIce;
      varying vec4 vKick;
      /** Terrain (aSnow): metres across from the corridor's centreline, and how near a drift's crest. */
      varying vec2 vSnow;
      /** Terrain (aRock): how bare the ground is, its height over the floor and metres along the face,
       *  and the crest of the wall standing here over the floor (0: none). */
      varying vec4 vRock;
      /** Terrain (aPaint): the lake, the fork's strip, a leap's groomed landing, a tree run's canopy. */
      varying vec4 vPaint;
      /** Terrain (aGroom, round 8): how groomed the corridor's lane is here (snowsurf.ts). */
      varying float vGroom;
      uniform float uSnowFx;
      // (Round 10, the smooth lane: the tier's own snow. uSnowFx is 0 on Low and 1 on every other tier, and the poster
      // is on on Low alone (setCloudShadows); Low draws to the canvas, so its programs are its own already. Given as
      // constants, the other tier's work is compiled out, which the D3D compiler took seconds over: notes/r10-smooth.md.)
      #ifdef SNOW_LOW
        #define uSnowFx 0.0
        #define POSTER_ON 1.0
      #elif defined(SNOW_LITE)
        // (Round 11, the smooth1 lane: a first visit's snow on the other tiers while the full one compiles behind the
        // picture, Low's work compiled out as Low's is, and no poster, which those tiers never draw: world.ts liteSnow.)
        #define uSnowFx 0.0
        #define POSTER_ON 0.0
      #else
        #define POSTER_ON 0.0
      #endif
      uniform float uSnowBands;
      uniform sampler2D uReliefP;
      uniform sampler2D uReliefS;
      uniform vec4 uRelief;
      uniform vec4 uReliefK;
      ${POSTER_GLSL}
      /** A distance band across the corridor at three.js z0 (centre x0, half-width hw), halfD metres
       *  deep each way: 1 on it, feathering out over its last metre and a half at the banks. Never
       *  thinner than about two pixels (fwz: metres of z one pixel spans), so a band far down the
       *  slope stays a thin bright line you can aim for instead of breaking up; that far it thins a
       *  little by coverage. (Round 12, G2: its coverage stays a drawn pixel's, as round 11 drew it, and only that
       *  thinning is reckoned in full-size pixels, fwz uBandPx. At the scaler's 0.6 a drawn pixel spans 1/0.6 of a
       *  full-size one's metres, so the floor's dimming reckoned its 1.1 pixels as 1.8 full-size ones and dimmed a far
       *  band a little more than at full size; it is now up to a sixth brighter there, (1/0.6)^0.3. A blind strip pair saw
       *  no difference. The core and its feathered edge are round 11's. DECISIONS 445's grey line at 0.6 is not this
       *  band but the "Your best" ghost's rails, which take the same split in wave B: trails.ts GhostTrails rail().) */
      float distBand(float z0, float x0, float hw, float halfD, float fwz) {
        float hd = max(halfD, fwz * 1.1);
        float dz = abs(vWorldPos.z - z0);
        float m = 1.0 - smoothstep(hd - fwz * 0.5, hd + fwz * 0.5, dz);
        m *= 1.0 - smoothstep(hw - 1.5, hw, abs(vWorldPos.x - x0));
        return m * pow(halfD / max(halfD, fwz * uBandPx * 1.1), 0.3);
      }
      /** The band's light spilling onto the snow either side of it (its glow on the powder). */
      float bandSpill(float z0, float x0, float hw, float reach) {
        float dz = abs(vWorldPos.z - z0);
        return exp(-dz / reach) * (1.0 - smoothstep(hw - 1.5, hw + 0.5, abs(vWorldPos.x - x0)));
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        // (The four corners' hashes side by side: hash13x4.)
        vec4 h = hash13x4(i);
        return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
      }
      float dunes(vec2 p) {
        // Wind-sculpted snow: stretched along the fall line, two octaves.
        vec2 q = vec2(p.x * 0.55, p.y * 0.22);
        return vnoise(q) * 0.65 + vnoise(q * 2.7 + 13.1) * 0.35;
      }
      /** Round 7's wind slab's profile: a sawtooth across the wind (a long gentle windward rise and a short steep lee
       *  drop under a crisp crest), the crests wandering. 0..1 at p. (The finer sastrugi are baked now, with round 8's
       *  pillows: snowrelief.ts.) */
      float sastrugi(vec2 p) {
        const vec2 W = vec2(0.42, 0.91);
        vec2 sp = vec2(dot(p, W), dot(p, vec2(-W.y, W.x)));
        float s = fract(sp.x * 0.62 + vnoise(sp * vec2(0.09, 0.22)) * 2.4 + vnoise(sp * vec2(0.4, 0.9) + 3.0) * 0.25);
        return smoothstep(0.0, 0.84, s) * (1.0 - smoothstep(0.84, 1.0, s));
      }
      ${SNOW_SURF_GLSL}
      /** Old sled tracks down the corridor's packed middle lane: pairs of faint runner grooves that
       *  wander a little and come and go. lat is metres from the centreline, z the three.js z, w the
       *  groove's half-width with its anti-aliasing. */
      float oldTracks(float lat, float z, float w) {
        float acc = 0.0;
        for (int i = 0; i < 3; i++) {
          float fi = float(i);
          float c = (fi - 1.0) * 1.9 + 1.0 * sin(z * 0.021 + fi * 2.3) + 0.45 * sin(z * 0.057 + fi * 1.1);
          float dl = abs(abs(lat - c) - 0.32);
          float on = smoothstep(0.3, 0.55, vnoise(vec2(z * 0.03, fi * 7.3)));
          acc = max(acc, (1.0 - smoothstep(w * 0.4, w, dl)) * on);
        }
        return acc;
      }
      /** 1 on the border between two cells of a jittered grid (plates of ice). pw is how many
       *  cells one pixel spans, for anti-aliasing (derivatives are not reliable inside a branch). */
      float iceCracks(vec2 p, float pw, float thin) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        float d1 = 8.0;
        float d2 = 8.0;
        vec2 c1 = vec2(0.0);
        vec2 c2 = vec2(0.0);
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            vec2 o = hash13z2(i + g, vec2(3.1, 7.7)) * 0.85 + 0.075;
            float d = length(g + o - f);
            if (d < d1) {
              d2 = d1;
              c2 = c1;
              d1 = d;
              c1 = i + g;
            } else if (d < d2) {
              d2 = d;
              c2 = i + g;
            }
          }
        }
        float e = d2 - d1;
        // Each border between two plates gets its own strength and width (symmetric in the pair), so
        // some cracks run bright, some faint and some not at all: fractures, never a tiled floor.
        float hs = hash13(vec3(c1 + c2, 11.3));
        float w = (0.006 + 0.02 * hash13(vec3(c1 + c2, 2.9))) * thin;
        return (1.0 - smoothstep(w, w + 0.022 * thin + pw * 1.5, e)) * smoothstep(0.3, 0.62, hs) * (0.5 + 0.5 * hs) * (1.0 - smoothstep(0.1, 0.3, pw));
      }
      /** Bare ground as gouache: one cell of the mountain's cut at p (metres along the face, metres up
       *  it), in flat planes with hard edges and no noise: a few hashes a pixel, no search. tilt turns the
       *  plane (along, up), tone is its value, ledge says it lies flat enough to hold snow, ash or moss,
       *  and crack is a thin line along its edge (fp: metres one pixel spans). */
      void rockCells(vec2 p, float fp, out vec2 tilt, out float tone, out float ledge, out float crack) {
        float kind = uRockStyle.z;
        // Frostfang's flutes and Ember's columns run up the face, strata and courses along it.
        bool upright = kind > 0.5 && kind < 2.5;
        vec2 q = upright ? p.yx : p;
        q.y += uRockStyle.w * q.x + 0.55 * sin(q.x * 0.17) + 0.3 * sin(q.x * 0.41 + 1.7);
        // (A monotone warp: strata, flutes and columns come in uneven widths, never a ruled comb.)
        q.y += 0.42 * uRockStyle.x * sin(q.y * 1.7 / uRockStyle.x);
        float ry = q.y / uRockStyle.x;
        float r = floor(ry);
        float fy = ry - r;
        float h0 = hash13(vec3(r, 3.3, 9.1));
        float cw = uRockStyle.y * (0.7 + 0.6 * h0);
        float x = q.x / cw + h0 * 31.0;
        float c = floor(x);
        float fx = x - c;
        float h = hash13(vec3(c, r, 1.3));
        tilt = vec2(0.0);
        tone = 1.0;
        ledge = 0.0;
        crack = 0.0;
        if (kind < 0.5) {
          // Pinecrest: strata broken into faceted plates, each cell split along its own diagonal, the top
          // of a stratum a shelf that holds snow.
          float tri = step(h < 0.5 ? fx : 1.0 - fx, fy);
          float a = hash13(vec3(c, r, 2.1 + tri));
          float b = hash13(vec3(c, r, 4.7 + tri));
          tilt = vec2(a - 0.5, b - 0.42);
          tone = 0.74 + 0.5 * a;
          ledge = step(0.6 + 0.32 * b, fy) * step(0.34, h);
        } else if (kind < 1.5) {
          // Frostfang: crevasse ice in tall shards, each flute split along its own diagonal, pale
          // fractures running down some of the splits.
          float diag = (h < 0.5 ? fx : 1.0 - fx) - fy;
          float tri = step(diag, 0.0);
          float a = hash13(vec3(c, r, 2.1 + tri));
          float b = hash13(vec3(c, r, 4.7 + tri));
          // (Round 8's review: with the wall's mesh facets eased off (below), each shard is a plane of its own, tilted
          // a step harder, and the fractures down its splits are wide enough to read past the lens.)
          tilt = vec2((a - 0.5) * 1.8 + (fy - 0.5) * 0.8, (b - 0.5) * 0.8);
          tone = 0.66 + 0.62 * a;
          crack = (1.0 - smoothstep(0.014, 0.034 + fp * 0.5, abs(diag))) * step(0.5, b);
        } else if (kind < 2.5) {
          // Ember: basalt columns, two faces a column, ash on their broken tops, and thin lava in some
          // of the joints between them.
          float a = hash13(vec3(c, r, 2.1));
          float face = step(0.5, fy);
          tilt = vec2(mix(-0.8, 0.8, face), (a - 0.5) * 0.3);
          tone = (0.78 + 0.34 * a) * mix(0.8, 1.14, face);
          ledge = step(0.94 + 0.05 * h, fx) * step(0.5, a);
          // A joint glows for one column's length in about one in ten: short thin runs, never a
          // lit grid.
          float edge = min(fy, 1.0 - fy) * uRockStyle.x;
          float width = 0.012 + 0.03 * smoothstep(0.0, 0.5, min(fx, 1.0 - fx)) + fp * 0.3;
          crack = (1.0 - smoothstep(width * 0.5, width, edge)) * step(0.9, hash13(vec3(c, r, 6.1)));
        } else {
          // Sakura: dressed stone in courses, each block a little pillowed, dark in its joints, moss
          // lying along the tops.
          float jx = min(fx, 1.0 - fx) * cw;
          float jy = min(fy, 1.0 - fy) * uRockStyle.x;
          tilt = vec2(fx - 0.5, fy - 0.5) * vec2(0.7, 1.1);
          tone = 0.8 + 0.4 * h;
          crack = 1.0 - smoothstep(0.04, 0.09 + fp, min(jx, jy));
          // Moss gathers in patches, on the tops of the stones it reaches.
          float mossy = vnoise(p * vec2(0.075, 0.19) + 2.0) * 0.7 + vnoise(p * vec2(0.23, 0.5)) * 0.3;
          ledge = smoothstep(0.5, 0.56, mossy + (fy - 0.62) * 0.34 + (h - 0.5) * 0.16);
        }
      }
      uniform vec2 uShadowScale;
      uniform float uShadowK;
      uniform float uCloudShadow;
      vec2 vogel(int i, int count, float phi) {
        float r = sqrt((float(i) + 0.5) / float(count));
        float th = float(i) * 2.39996323 + phi;
        return vec2(cos(th), sin(th)) * r;
      }
      /** Cast shadows on the snow (pines, banks, the rider), crisp right by their caster and softer
       *  and fainter the further they reach from it, like real penumbrae: the treeline's long raking
       *  shadows taper off into soft blue instead of printing hard blocks across the banks. How far
       *  away the caster is comes from asking the shadow map again a few metres nearer the light:
       *  still in shadow there means whatever casts it stands well off. */
      float snowShadow() {
        #if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF) && NUM_DIR_LIGHT_SHADOWS > 0
          if (!receiveShadow) return 1.0;
          vec4 sc = vDirectionalShadowCoord[0];
          sc.xyz /= sc.w;
          sc.z += directionalLightShadows[0].shadowBias;
          if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0) return 1.0;
          vec2 tx = uShadowScale.x / directionalLightShadows[0].shadowMapSize;
          float phi = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uNoiseFrame * 5.588238, vec2(0.06711056, 0.00583715)))) * 6.2831853;
          // The taps are unrolled (three's unroll pragma) and read at LOD 0: the shadow map has no mips,
          // and a texture read inside a per-pixel loop with branches makes D3D's compiler warn that
          // its derivatives are undefined.
          // Look for casters over the widest penumbra; most of the snow is in open sun and stops here.
          float nb = 1.0 - textureLod(directionalShadowMap[0], sc.xyz, 0.0);
          vec2 o;
          #pragma unroll_loop_start
          for ( int i = 0; i < 4; i ++ ) {
            o = sc.xy + vogel(UNROLLED_LOOP_INDEX, 4, phi) * tx * 0.5;
            nb += 1.0 - textureLod(directionalShadowMap[0], vec3(o, sc.z), 0.0);
          }
          #pragma unroll_loop_end
          if (nb < 0.01) return 1.0;
          // How far away the caster stands (0 near, 1 far): the shadow is asked again at four steps
          // between 1.5 and 9.5 m nearer the light, the steps dithered per pixel, and the share still
          // shadowed is the answer. One yes-or-no ask at 7 m stepped the penumbra and the thinning at
          // a hard line across a lone caster's long shadow (a pale band in it, cut square).
          float jit = fract(phi * 0.1591549);
          float far = 0.0;
          #pragma unroll_loop_start
          for ( int i = 0; i < 4; i ++ ) {
            far += 1.0 - textureLod(directionalShadowMap[0], vec3(sc.xy, sc.z - uShadowScale.y * (1.5 + 2.0 * (float(UNROLLED_LOOP_INDEX) + jit))), 0.0);
          }
          #pragma unroll_loop_end
          far = smoothstep(0.0, 1.0, far * 0.25);
          // A few centimetres of penumbra at the caster, a third of a metre at the far end, where the
          // shadow also thins out: a long shadow tapers away instead of ending in a stencilled edge.
          // Blizzard's diffuse light (uShadowK under 1) widens every penumbra too.
          vec2 rad = tx * mix(0.04, 0.34, far) * mix(2.6, 1.0, uShadowK);
          float s = 0.0;
          #pragma unroll_loop_start
          for ( int i = 0; i < 8; i ++ ) {
            s += textureLod(directionalShadowMap[0], vec3(sc.xy + vogel(UNROLLED_LOOP_INDEX, 8, phi + 1.3) * rad, sc.z), 0.0);
          }
          #pragma unroll_loop_end
          return mix(s / 8.0, 1.0, far * 0.42);
        #elif defined(USE_SHADOWMAP)
          return getShadowMask();
        #else
          return 1.0;
        #endif
      }
      void main() {
        vec3 n = normalize(vNormalW);
        vec3 v = normalize(cameraPosition - vWorldPos);
        // (The far shadows take over from the shadow map past its reach, and add the terrain's own. farshadow.ts.)
        float shadow = farShadow(vWorldPos, mix(1.0, snowShadow(), uShadowK));
        // A wall's shadow over the floor (the terrain casts none into the shadow map): the sun has to clear
        // the crest on its own side, which stands across the floor from here at the wall's height.
        if (vRock.w > 0.5) {
          float across = abs(vSnow.x) - vEdge - sign(uSunDir.x) * vSnow.x + 4.0;
          float crest = vRock.w + (vnoise(vec2(vRock.z * 0.13, 3.0)) - 0.5) * 8.0;
          float cleared = across * uSunDir.y / max(abs(uSunDir.x), 0.05) + vRock.y - crest;
          shadow = min(shadow, mix(1.0, 0.28 + 0.72 * smoothstep(-1.5, 1.5, cleared), uShadowK));
        }
        // (Low's poster: a cast shadow's edge cut as a poster cuts it. POSTER_GLSL; the identity on every other
        // tier. Low's cast shadows are the walls' above and the far shadow field's, folded in first.)
        shadow = posterShadow(shadow);
        vec3 dpx = dFdx(vWorldPos);
        vec3 dpy = dFdy(vWorldPos);
        // (The relief tiles' uv a pixel either way, taken here outside any branch: snowrelief.ts.)
        vec4 rgP = vec4(reliefUvP(dpx.xz), reliefUvP(dpy.xz));
        vec4 rgS = vec4(reliefUvS(dpx.xz), reliefUvS(dpy.xz));
        float dist = length(cameraPosition - vWorldPos);
        // Metres of snow one pixel spans (taken here, outside any branch, where derivatives are valid).
        float footprint = length(fwidth(vWorldPos.xz));
        float fwz = fwidth(vWorldPos.z);
        float fwx = fwidth(vWorldPos.x);
        // (Round 8: metres a pixel spans across the wind's ripples, which lie near the fall line, so they hold far
        // further down the run than the footprint, which the slope's foreshortening stretches, would let them.)
        float fwr = fwidth(dot(vWorldPos.xz, vec2(0.866, 0.5)));
        // Where rock has taken over entirely, the snow's own fine work is skipped.
        float bare = smoothstep(0.8, 1.0, vRock.x);
        // The frozen lake gives way to drifted snow along a wandering, feathered shore.
        float lakeK = max(vPaint.x, 0.0);
        // (Still water on a terrace's bank rides the same channel, negative. terrain.ts.)
        float pond = max(-vPaint.x, 0.0);
        float shoreIn = 0.0;
        if (lakeK > 0.0) {
          float wob = vnoise(vWorldPos.xz * 0.075) * 3.4 + vnoise(vWorldPos.xz * vec2(0.3, 0.13) + 4.0) * 1.8;
          shoreIn = 1.0 - smoothstep(-5.6, -0.5, vEdge + wob - 2.6);
          lakeK *= shoreIn;
        }
        // Glass Ice glazes the whole course; elsewhere ice patches (and the glacier's base sheen) glaze.
        // (A big wall's face, sim/pipes.ts, is carried past the ice's own 0 to 1: over 1 a face of ice, under 0 one of snow.)
        float bigW = vIce > 1.0 ? vIce - 1.0 : clamp(-vIce, 0.0, 1.0);
        float ice = max(max(max(clamp(vIce, 0.0, 1.0), vPaint.y), lakeK), uIceMood >= 1.0 ? 0.85 : uIceMood * 0.55) * (1.0 - bare);
        // How much of the ice's mirror, sun path and body this pixel takes (all of it, but on the Old Run's track).
        float iceM = ice;
        #ifdef TRACK
          // Round 9, the Old Run's track (TRACK_GLSL): inside the lip the channel is ice, so none of the snow's own
          // work (dunes, ripples, relief, grain, old tracks) is drawn on it. The glaze's band and the slush's floor are
          // the sim's own, their edges cut a pixel wide.
          float tu = vTrack.x;
          float tFw = fwidth(tu);
          float tAA = min(tFw, 0.2) * 0.75 + 0.006;
          // (The ice runs on over the lip up the parapet's inner face to where its crest rounds over: snow from the lip
          // up, lit, lay along the top of every wall as a pale band, which a critic read as light lying on the wall.)
          float tIn = 1.0 - smoothstep(T_CREST - 0.06, T_CREST + max(tAA, 0.04), tu);
          float tGlaze = vTrack.y * smoothstep(T_GLAZE_LO - tAA, T_GLAZE_LO + tAA, tu) * (1.0 - smoothstep(T_GLAZE_HI - tAA, T_GLAZE_HI + tAA, tu));
          float tSlush = smoothstep(0.5, 1.0, vTrack.z) * (1.0 - smoothstep(-0.07 - tAA, 0.02 + tAA, tu));
          ice = max(ice, tIn);
          // (The track's ice mirrors softly, the glaze hard, the slush not at all.)
          iceM = ice * mix(0.32, 0.8, tGlaze) * (1.0 - tSlush);
        #endif
        // 1 in bright day moods, 0 at night.
        float dayK = smoothstep(0.7, 0.95, dot(uSnowLit, vec3(0.3, 0.59, 0.11)));
        // Micro-dunes perturb the shading normal (visual only, fades out with distance).
        float detail = (1.0 - smoothstep(25.0, 140.0, dist)) * (1.0 - ice * 0.8) * (1.0 - bare);
        // The near ripples' tilt on its own, so the light can rake them (below) even where the toon
        // ramp is already saturated (a high moon, the lantern pool), and how deep in a trough this is.
        vec2 rip = vec2(0.0);
        float trough = 0.0;
        float crestR = 0.0;
        // The packed lane down the corridor's middle, where every sled before you rode: smoother
        // (fewer ripples), a step cooler, with old runner tracks in it (below). It wanders a little and
        // stays inside the corridor; Medium and High.
        float packed = (1.0 - smoothstep(-1.5, 0.5, vEdge)) * (1.0 - smoothstep(2.2, 4.8, abs(vSnow.x - 0.9 * sin(vWorldPos.z * 0.017)))) * uSnowFx * (1.0 - ice);
        // Round 8, the three surfaces (snowsurf.ts): a groomed lane is the corridor's floor where the course is
        // made (corduroy, smooth, no old tracks: it was groomed since); powder is everything else that is not
        // ice (soft pillows, cool hollows, the old tracks down a powder lane). A leap's landing keeps its own
        // corduroy across the fall line.
        float groomK = vGroom * (1.0 - smoothstep(-2.2, -0.4, vEdge)) * (1.0 - ice) * (1.0 - bare);
        float powderK = (1.0 - groomK) * (1.0 - ice) * (1.0 - bare) * (1.0 - smoothstep(0.85, 1.0, vPaint.z));
        packed *= 1.0 - groomK;
        #ifdef STREET
          // (Gablefall's street is trodden over its cobbles, below: no runners' old tracks, which ran down it like rails.)
          packed *= 1.0 - smoothstep(0.0, 0.05, vPaint.w);
        #endif
        // The grain's dab, kept for the light below.
        vec4 grain = vec4(0.0);
        float grainK = 0.0;
        // Round 8, second attempt: the wind's relief (snowrelief.ts), which replaces round 7's painted slab and
        // sastrugi and the first attempt's painted pillows with forms the light draws. relSh: how much of the key
        // light its own forms let through; relC and relL a sastrugi's crest and the crease under its lee; relTop
        // a pillow's crown.
        float relSh = 1.0;
        float relC = 0.0;
        float relL = 0.0;
        float relTop = 0.0;
        // Round 7, wind slab: broad carved drifts some seven metres from crest to crest, lying across the wind, in
        // fields. A long windward rise, a crest that takes the light, a short lee face in the shade's blue. (Kept under
        // the second attempt's relief: the critics read the snow flat without it.)
        float slabC = 0.0;
        float slabL = 0.0;
        float slabK = (1.0 - smoothstep(60.0, 150.0, dist)) * (1.0 - smoothstep(0.5, 1.4, footprint)) * (1.0 - ice) * (1.0 - bare) * (1.0 - 0.75 * packed) * (1.0 - 0.7 * groomK) * uSnowBands;
        // (The relief's slope, world xz.)
        vec2 relG = vec2(0.0);
        if (detail > 0.0) {
          vec2 p = vWorldPos.xz;
          float h0 = dunes(p);
          float hx = dunes(p + vec2(0.35, 0.0));
          float hz = dunes(p + vec2(0.0, 0.35));
          // The broad dunes lie gentler under the lens, where at full tilt they rolled like sand.
          vec3 pert = vec3(h0 - hx, 0.0, h0 - hz) * 1.05 * detail * mix(0.5, 1.0, smoothstep(5.0, 24.0, dist)) * (1.0 - 0.6 * groomK) * uSnowBands;
          // Round 8, second attempt: the wind's relief, forms the light draws (snowrelief.ts). Powder's pillows lie
          // whole on every bank and in the wild places, gentler on the floor a sled rides and a whisper on a
          // groomed lane; the sastrugi in their fields, off a groomed lane's floor. Never on ice, bare ground, a
          // kicker or a leap's landing (its corduroy is its own). Low reads the pillows alone, with two steps of
          // their shadow.
          // The first attempt's small pillows in the normal alone (a metre or two across the wind), under the lens: the
          // stills' critics read them as wind relief and the snow flat without them. Medium and High.
          float pilK = powderK * (1.0 - smoothstep(0.3, 0.8, fwz)) * (1.0 - smoothstep(25.0, 45.0, dist)) * (1.0 - smoothstep(0.5, 3.5, vEdge)) * uSnowFx;
          if (pilK > 0.0) pert.xz -= snowPillows(p).yz * 0.45 * pilK;
          float floorK = 1.0 - smoothstep(-2.0, 0.5, vEdge);
          float relK = uRelief.x * (1.0 - ice) * (1.0 - bare) * (1.0 - smoothstep(55.0, 110.0, dist)) * (1.0 - smoothstep(0.02, 0.3, vKick.x)) * (1.0 - smoothstep(0.1, 0.6, vPaint.z)) * (1.0 - pond);
          // (Softer under the lens, where the frame's motion would smear it into streaks: the forms are for the middle
          // distance, and a tall phone frame keeps fewer, larger, softer ones under the rider.)
          relK *= mix(0.7, 1.0, smoothstep(3.0, 12.0, dist)) * uSnowFx;
          if (relK > 0.0) {
            // (The sastrugi all but go in a cast shadow, where the frame's motion drew their creases as dark scribbles.)
            float ap = RELIEF_PILLOW * relK * mix(1.0, mix(0.3, 0.05, groomK), floorK);
            float as = RELIEF_SASTRUGI * relK * mix(1.0, mix(0.55, 0.0, groomK), floorK) * uSnowFx * mix(0.15, 1.0, shadow);
            vec4 rp = textureGrad(uReliefP, reliefUvP(p), rgP.xy, rgP.zw);
            vec4 rq = as > 0.0 ? textureGrad(uReliefS, reliefUvS(p), rgS.xy, rgS.zw) : vec4(0.0, 0.5, 0.5, 0.0);
            vec2 sP = (rp.gb * 2.0 - 1.0) * uRelief.y;
            vec2 sS = (rq.gb * 2.0 - 1.0) * uRelief.z;
            relG = ap * (R_PU * sP.x + R_PV * sP.y) + as * rp.a * (R_SU * sS.x + R_SV * sS.y);
            pert.xz -= relG;
            float h0 = ap * rp.r + as * rq.r * rp.a;
            // (The light's slope over the ground's own plane, held low: so the relief casts as a low sun would on
            // whatever the ground does, and never shades the ground itself, which is the key light's to shade. Ground
            // turned from the light, or grazed by it, is in its own shade already and takes no relief shadow: laid over a
            // whole grazed bank they made a blue puddle of it.)
            vec3 ng = normalize(vNormalW);
            vec2 toL = normalize(uSunDir.xz + vec2(0.0001, 0.0));
            float sinT = dot(ng, uSunDir);
            // (A face the light stands well over keeps most of it: held at the low slope there, a firelit bank on Ember
            // went lavender with the forms' shadows, the motion critic.)
            float tanT = sinT / sqrt(max(1.0 - sinT * sinT, 0.01));
            float lift = clamp(tanT, 0.18, max(RELIEF_TAN, tanT * 0.6));
            relSh = mix(1.0, reliefShadow(p, h0, ap, as, toL, lift, rgP, rgS, uSnowFx > 0.0), (1.0 - smoothstep(40.0, 90.0, dist)) * smoothstep(0.08, 0.22, sinT) * (1.0 - 0.5 * floorK));
            relC = smoothstep(0.7, 0.9, rq.r) * rp.a * as / max(RELIEF_SASTRUGI, 0.001);
            relL = (1.0 - smoothstep(0.05, 0.4, rq.r)) * rp.a * as / max(RELIEF_SASTRUGI, 0.001);
            relTop = smoothstep(0.55, 0.85, rp.r) * ap / max(RELIEF_PILLOW, 0.001);
          }
          if (slabK > 0.0) {
            vec2 sp = p * 0.22 + vec2(7.3, 1.9);
            float s0 = sastrugi(sp);
            float k = slabK * (0.3 + 0.7 * smoothstep(0.3, 0.62, vnoise(p * vec2(0.033, 0.017) + 5.5)));
            if (uSnowFx > 0.0) pert.xz += vec2(s0 - sastrugi(sp + vec2(0.035, 0.0)), s0 - sastrugi(sp + vec2(0.0, 0.035))) * 0.55 * k;
            slabC = smoothstep(0.7, 0.86, s0) * k;
            slabL = (1.0 - smoothstep(0.02, 0.36, s0)) * k;
          }
          // The grain under the lens: each dab tilted its own way (Medium and High).
          grainK = uSnowFx * (1.0 - ice) * (1.0 - smoothstep(0.018, 0.04, fwr)) * (1.0 - smoothstep(0.12, 0.3, fwz)) * (1.0 - smoothstep(5.0, 9.0, dist)) * (1.0 - smoothstep(-1.0, 1.0, vEdge));
          if (grainK > 0.0) {
            grain = snowGrain(p);
            pert.xz += grain.yz * grain.w * 0.16 * grainK;
          }
          // Wind ripples: stretched noise running down the fall line, in patches over the dune
          // crests, gone before they are small enough to alias.
          float rk = (1.0 - smoothstep(6.0, 34.0, dist)) * smoothstep(0.28, 0.6, h0) * (1.0 - ice) * (1.0 - 0.6 * packed) * (1.0 - 0.85 * groomK);
          if (rk > 0.0) {
            // At the same slant as the fine ripples below (straight down the fall line they fanned out
            // from the vanishing point like speed lines).
            vec2 rq = vec2(dot(p, vec2(0.866, 0.5)) * 4.2 + h0 * 5.0, dot(p, vec2(-0.5, 0.866)) * 0.3);
            pert.xz += vec2(0.866, 0.5) * (vnoise(rq) - vnoise(rq + vec2(0.3, 0.0))) * 1.1 * rk;
          }
          // Under the lens the dunes are too broad to read, so the snow there gets a finer grain: faint
          // wind ripples, stretched noise rather than a ruled wave, so they never line up into dune
          // bands across the slope. They lie at a slant to the fall line (the wind crosses the slope):
          // straight down it they converged on the vanishing point from the chase camera and read as
          // speed lines. They wander, break into short patches and thin out before they are fine
          // enough to alias, and their troughs hold a little periwinkle, so the lower third keeps a
          // snowy texture.
          float nk = (1.0 - smoothstep(0.035, 0.08, fwr)) * (1.0 - smoothstep(18.0, 34.0, dist)) * (1.0 - ice) * (1.0 - 0.55 * packed) * (1.0 - 0.8 * groomK);
          if (nk > 0.0) {
            // The ripple frame: across the crests, and along them (about 30 degrees off the fall line).
            const vec2 RA = vec2(0.866, 0.5);
            vec2 pr = vec2(dot(p, RA), dot(p, vec2(-RA.y, RA.x)));
            float warp = vnoise(pr * vec2(0.5, 0.12) + 4.7) * 1.8 + vnoise(pr * vec2(1.3, 0.3) + 9.1) * 0.5;
            vec2 rq = vec2(pr.x * 2.6 + warp, pr.y * 0.42);
            vec2 rq1 = rq + vec2(0.18, 0.0);
            float r0 = vnoise(rq) * 0.7 + vnoise(rq * vec2(2.1, 1.7) + 3.3) * 0.3;
            float r1 = vnoise(rq1) * 0.7 + vnoise(rq1 * vec2(2.1, 1.7) + 3.3) * 0.3;
            float k = nk * (0.45 + 0.55 * smoothstep(0.3, 0.75, vnoise(pr * vec2(0.18, 0.08) + 1.3)));
            rip = RA * ((r0 - r1) * 1.25 * k);
            pert.xz += rip;
            // (Round 8: a narrower, crisper trough, painted, not a soft wash.)
            trough = smoothstep(0.42, 0.3, r0) * k;
            // A thin bright line along each ripple crest, where the wind packed it.
            crestR = smoothstep(0.62, 0.7, r0) * smoothstep(0.84, 0.72, r0) * k;
          }
          n = normalize(n + pert);
        }
        vec3 lit = uSnowLit;
        vec3 shade = mix(uSnowShade, uSnowDeep, 0.2);
        // Banks deepen toward the treeline; the forest floor is cooler still.
        float bank = smoothstep(0.0, 10.0, vEdge);
        shade = mix(shade, uSnowDeep, bank * 0.35);
        // Cast shadows (pines, banks, the rider) fall to a deeper, bluer shade, with a hint of the sky
        // that lights them (by day: at night the sky is darker than the snow).
        shade = mix(shade, uSnowDeep, (1.0 - shadow) * 0.3);
        shade = mix(shade, shade * 0.55 + uSkyZenith * 0.5, (0.1 + 0.16 * (1.0 - shadow)) * dayK);
        // (Low's poster: what a cast shadow's shade leans to, the palette's poster shadow colour.)
        shade = posterShade(shade, shadow);
        lit = mix(lit, mix(lit, uSnowShade, 0.25), smoothstep(9.0, 16.0, vEdge));
        // Lit snow stays below the bloom threshold, a little lower in bright day moods, where full
        // strength washes the whole foreground out to one value.
        lit *= 0.88 * mix(1.0, 0.94, dayK);
        float ndl = dot(n, uSunDir);
        // (Round 8, second attempt: the relief's own shadows take most of the light, never all: the sky still
        // lights the snow in them, as it does in a cast shadow's.)
        float shadowR = shadow * mix(1.0, relSh, 0.8);
        float t = smoothstep(-0.12, 0.42, ndl) * mix(0.18, 1.0, shadowR);
        // The painted clouds' shadows: big, very soft, slow cool patches drifting over the slope (about
        // 40 m across, sliding at under 2 m/s). They only take part of the light, so the sled's contact
        // shadow and every cast shadow stay darker than they are, and the bands are laid over them.
        if (uCloudShadow > 0.0) {
          vec2 cp = vWorldPos.xz * vec2(0.011, 0.008) + vec2(uTime * 0.017, uTime * 0.006);
          float cn = vnoise(cp) * 0.65 + vnoise(cp * 2.3 + 5.1) * 0.35;
          t *= 1.0 - smoothstep(0.5, 0.74, cn) * uCloudShadow;
        }
        // A tree run's canopy: the light comes through the boughs overhead in soft pools. (Gablefall's street rides the
        // same channel, STREET below: it has no tree run.)
        #ifndef STREET
        if (vPaint.w > 0.0) {
          vec2 dq = vWorldPos.xz + vec2(sin(vWorldPos.z * 0.05) * 3.0, 0.0);
          float pools = smoothstep(0.42, 0.66, vnoise(dq * vec2(0.26, 0.13)) * 0.62 + vnoise(dq * vec2(0.7, 0.42) + 6.0) * 0.38);
          t *= 1.0 - vPaint.w * (0.82 - 0.62 * pools);
        }
        #endif
        // By day a low sunset sun warms lit snow to cream, never to peach: the snow takes only a
        // trace of the key's colour (the mood's grade adds warmth of its own), so the warm light reads
        // against the periwinkle shade while the snow itself stays white rather than sand. Night
        // moods keep their moonlight's full colour.
        vec3 sunN = uSunColor / max(max(uSunColor.r, uSunColor.g), max(uSunColor.b, 0.001));
        vec3 sunSnow = mix(uSunColor, mix(vec3(1.0), sunN, 0.15), dayK);
        // Macro tone: broad, soft patches of warmer and cooler snow, 30 to 90 m across (older, sun-baked
        // crust against fresh, blue-shadowed powder), so the slope never reads as one flat value.
        float macro = vnoise(vWorldPos.xz * 0.012 + 3.1) * 0.6 + vnoise(vWorldPos.xz * 0.031 + 8.3) * 0.4;
        float mk = smoothstep(0.28, 0.72, macro) - 0.5;
        lit = mix(lit, lit * mix(vec3(1.0), sunN, 0.3) * 1.03, max(mk, 0.0) * 0.9);
        lit = mix(lit, mix(lit, uSnowShade, 0.4), max(-mk, 0.0) * 0.7);
        shade = mix(shade, uSnowDeep, max(-mk, 0.0) * 0.3);
        // The drifts past the treeline (terrain.ts): their crests catch the sun, their troughs hold cold
        // blue, and the light breaks over them a little more crisply than on the groomed run (gouache
        // drifts have an edge to their light).
        float driftK = smoothstep(10.5, 16.0, vEdge);
        t = mix(t, smoothstep(0.0, 0.2, ndl) * mix(0.18, 1.0, shadowR), driftK * 0.45);
        // (Low's poster: the light in flat values. POSTER_GLSL; the identity on every other tier.)
        t = posterValue(t);
        vec3 col = mix(shade, lit * sunSnow, t);
        col = mix(col, col * mix(vec3(0.92), uSnowShade / max(uSnowLit, vec3(0.05)), 0.4), driftK * (1.0 - vSnow.y) * 0.3);
        col += lit * sunSnow * smoothstep(0.55, 0.95, vSnow.y) * 0.09 * t;
        // The lit side keeps a gentle Lambert falloff, so dunes and ripples hold their form.
        col *= mix(1.0, 0.8 + 0.28 * smoothstep(0.1, 0.95, ndl), t);
        // (Round 8, second attempt: the relief's forms turn to the light and from it whatever its height, and in the
        // shade too, where the sky toward the sun is the brighter: so a pillow reads in a flat noon light and in a
        // bank's shadow, soft and broad.)
        float relFace = clamp(-dot(relG, normalize(uSunDir.xz + vec2(0.0001, 0.0))), -0.4, 0.4);
        col *= 1.0 + relFace * mix(0.1, 0.6, t) * uReliefK.z;
        if (uKey2.a > 0.0) {
          // The aurora is the night's key light (Frostfang): curtains of its light, a couple of hundred
          // metres long, sweep slowly across the slope. Where one lies the snow that faces the sky takes
          // its green; between them the shade goes to violet. So the polar night has a lit side and a
          // shade side that move, where it had one blue. Held still under reduced motion (uGroundTime).
          vec2 ap = vWorldPos.xz * vec2(0.013, 0.0046) + vec2(uGroundTime * 0.012, uGroundTime * 0.004);
          float cur = vnoise(ap) * 0.62 + vnoise(ap * vec2(2.3, 2.1) + 3.7) * 0.38;
          // (Round 7's review: the curtains cover most of the sky-facing snow, so the night's lit side is the
          // aurora's and the steel is what shows between them, not the other way about. Round 8's review: at
          // 0.22 the green flooded the whole floor and the violet shade was gone; a little less of it.)
          float a2 = smoothstep(0.3, 0.6, cur) * clamp(n.y * 1.25 - 0.25, 0.0, 1.0) * mix(0.3, 1.0, shadow);
          float lv = dot(col, vec3(0.2126, 0.7152, 0.0722));
          // Between the curtains the snow's shade is violet, and it is the shade that takes it (the lit
          // snow stays the moon's steel): three hues on the ground, where there was one blue.
          col = mix(col, uKey2Shade * (lv * 2.0 + 0.02), uKey2.a * mix(0.5, 0.16, t) * (1.0 - a2));
          // Laid over the blue, not added to it (added, green on steel blue only made a paler blue), and a
          // step brighter than the snow round it: it is the light.
          // It keeps the snow's own relief under it (laid flat it read as a green field).
          col = mix(col, uKey2.rgb * (lv * 2.7 + 0.36) + col * 0.16, a2 * uKey2.a * 0.8);
        }
        // Raking light: ripple faces turned toward the sun's (or moon's) bearing catch it and the lee
        // faces drop into shade, whatever its height. The ripples run down the fall line, so it is the
        // sun's bearing across the slope that rakes them (a sun dead ahead still picks out one side).
        vec2 sunXZ = normalize(uSunDir.xz + vec2(0.0001, 0.0));
        float sunAcross = dot(vec2(0.866, 0.5), sunXZ);
        col *= 1.0 + dot(rip, vec2(0.866, 0.5)) * sign(sunAcross) * max(abs(sunAcross), 0.6);
        // (Round 8: a crest the wind packed takes the light warm, the lee under it the shade's own blue.)
        vec3 warmC = mix(sunN, vec3(1.0, 0.9, 0.76), 0.55);
        col += lit * sunSnow * mix(vec3(1.0), warmC, 0.6) * (crestR * (0.07 + 0.07 * powderK) + relC * 0.14 + relTop * 0.05 + slabC * 0.1) * t;
        col = mix(col, col * mix(vec3(0.9), uSnowShade / max(uSnowLit, vec3(0.05)), 0.55), relL * 0.08 * t + slabL * 0.4);
        // Round 8, a groomed lane's own light (SNOW_SURF_GLSL).
        if (groomK > 0.01 && dist < 140.0) {
          // A groomed lane: the swaths' steps and seams read far down the run, the ribs under the lens (Medium
          // and High), and the lane a step whiter and smoother than the powder beside it.
          // (Round 8, the main lane's call: corduroy across the fall line only, as on a leap's landing.)
          float sunZ = -uSunDir.z / max(length(uSunDir.xz), 0.001);
          vec4 cd = corduroy(vSnow.x, vWorldPos.z, fwz, sunZ);
          float gk = groomK * (1.0 - smoothstep(0.85, 1.0, vPaint.z));
          float swK = 1.0 - smoothstep(30.0, 70.0, dist);
          col *= 1.0 + cd.y * 0.035 * gk * swK;
          // (No seam lines: two critics read the long straight lines of a lane's seams and ribs as speed lines, which
          // ART.md 4 forbids down the fall line. The ribs keep to the snow under the lens, where they do not converge.)
          cd.w *= 1.0 - smoothstep(7.0, 13.0, dist);
          col *= 1.0 + cd.x * CORDUROY_RIB * cd.w * gk * uSnowFx * mix(0.5, 1.0, shadow);
          col = mix(col, col * mix(vec3(1.0), warmC, 0.25) * 1.03, gk * 0.5 * t);
        }
        if (grainK > 0.0) {
          // The grain under the lens: each dab a step of its own, lit on the side it tilts to the sun.
          col *= 1.0 + (max(grain.x, 0.0) * 0.04 + dot(grain.yz, sunXZ) * 0.04) * grain.w * grainK * mix(0.5, 1.0, shadowR);
        }
        // Light bleeding cool through the snow at a cast shadow's edge. By day; at night the shade is the light's
        // absence and keeps more of the moon's own colour. It is the shade's hue made richer at the snow's own
        // value, a step lifted, so the frame's values (the light's to set) stay where they are and only the edge
        // glows. (Laid on the light's turn across a whole slope too, it repainted Ember's ash snow lavender.)
        // (Near the lens only, where the shadow map's edges are crisp: the far field's broad soft shadows took it
        // across a whole bank.)
        float pen = smoothstep(0.06, 0.4, shadow) * (1.0 - smoothstep(0.5, 0.95, shadow)) * (1.0 - smoothstep(16.0, 28.0, dist));
        if (pen > 0.0) {
          vec3 bleed = snowBleed(lit, uSnowShade);
          bleed *= dot(col, vec3(0.2126, 0.7152, 0.0722)) * 1.08 / max(dot(bleed, vec3(0.2126, 0.7152, 0.0722)), 0.001);
          // (A light hand: across a soft shadow's whole breadth a stronger one read as a puddle.)
          col = mix(col, bleed, pen * 0.24 * mix(0.35, 1.0, dayK) * (1.0 - ice) * (1.0 - bare));
        }
        // The sun held on the far snow: past the near field a slope turned to mirror the sun carries a
        // broad soft sheen of it, so the distance has a lit face and not one even value.
        float sheen = pow(max(dot(reflect(-uSunDir, n), v), 0.0), 7.0) * smoothstep(35.0, 140.0, dist) * shadowR * t;
        col += lit * sunSnow * sheen * 0.2;
        if (uLiftK.w > 0.0) {
          // The visual lift: snow seen at a grazing angle toward the light takes a soft sheen of it (its
          // crystals scatter a low light forward), from a few metres past the lens into the middle
          // distance, on the lit snow only. It breaks over the ripples and the drifts, whose relief is in n,
          // so it is light on carved snow, not a wash over the run.
          float lobe = max(dot(reflect(-uSunDir, n), v), 0.0);
          float graze = 1.0 - clamp(dot(n, v), 0.0, 1.0);
          float fwd = lobe * lobe * lobe * graze * graze * smoothstep(5.0, 18.0, dist) * (1.0 - smoothstep(70.0, 160.0, dist));
          #ifdef TRACK
            // (Ice does not scatter a low light forward as snow does: on the track's walls, seen edge-on toward the sun,
            // the sheen lay as a pale wedge from the vanishing point to the frame's edge.)
            fwd *= 1.0 - tIn;
          #endif
          col += lit * mix(sunSnow, sunN, 0.35) * (fwd * shadowR * t * 0.32 * uLiftK.w);
        }
        // Round 8, second attempt: the light caught on the relief's forms. Where a pillow's flank or a sastrugi's crest
        // turns to mirror the key light toward the eye it takes a soft sheen of it, so a field of powder seen toward
        // the sun shines in its forms, not in a speckle laid over them. (Light on the forms alone: relG is nothing on
        // flat snow.)
        float relLit = length(relG);
        if (relLit > 0.001) {
          float rl = pow(max(dot(reflect(-uSunDir, n), v), 0.0), 10.0) * smoothstep(0.03, 0.15, relLit);
          col += lit * mix(sunSnow, sunN, 0.35) * rl * smoothstep(4.0, 12.0, dist) * (1.0 - smoothstep(60.0, 110.0, dist)) * shadowR * t * 0.35 * uReliefK.w;
        }
        // Periwinkle settles in the ripple troughs.
        // (Round 8: deeper in powder, where the wind has worked the snow.)
        // (Round 9's feel pass, Gullhaven, where uSnowBands is under 1: half as deep. Under its low sun the troughs' lobes
        // lay on the shelves as soft figure-like shadows, which critics read as cast by something not there; at a third, the
        // next critic missed them as the fence's long shadows. On every other mountain the troughs are as they were.)
        if (uSnowBands < 1.0) trough *= 0.5;
        col = mix(col, col * mix(vec3(1.0), uSnowShade / max(uSnowLit, vec3(0.05)), 0.5 + 0.2 * powderK * shadow), trough * (0.8 + 0.15 * powderK * shadow));
        // Wind-scoured patches: broad, soft-edged hollows a step cooler than the powder around them,
        // scattered over the near and middle run, so the groomed corridor under the lens is never one
        // flat sheet of a single value. Patches, never bands (bands read as dunes).
        float scour = smoothstep(0.52, 0.8, vnoise(vWorldPos.xz * vec2(0.17, 0.055) + 7.7)) * (1.0 - smoothstep(18.0, 50.0, dist)) * (1.0 - ice);
        col = mix(col, col * mix(vec3(0.92), uSnowShade / max(uSnowLit, vec3(0.05)), 0.4), scour * (0.22 + 0.12 * dayK));
        if (packed > 0.01 && dist < 60.0) {
          // The packed lane a step cooler, and the old runner tracks pressed into it: faint periwinkle
          // grooves, never as deep as your own (trails.ts), thinning before they can alias.
          vec3 coolP = mix(vec3(0.93), uSnowShade / max(uSnowLit, vec3(0.05)), 0.4);
          col = mix(col, col * coolP, packed * 0.25);
          float w = 0.08 + fwx * 1.5;
          float tr = oldTracks(vSnow.x, vWorldPos.z, w) * packed * min(1.0, 0.1 / w) * (1.0 - smoothstep(28.0, 60.0, dist));
          col = mix(col, col * coolP * coolP * 0.8, tr * 0.95);
          // (22 December 2026: each groove with the lip of snow it threw up, on the side the light is on: a line carved
          // into the snow, where the groove alone read as a stripe.)
          float lipT = oldTracks(vSnow.x + (uSunDir.x < 0.0 ? 0.13 : -0.13), vWorldPos.z, w * 0.8) * packed * min(1.0, 0.1 / w) * (1.0 - smoothstep(16.0, 34.0, dist)) * (1.0 - tr);
          col += mix(uSnowShade * 0.35, lit * sunSnow * 0.2, t) * lipT;
        }
        // 22 December 2026 (DECISIONS 509): the wind's steps, the near snow's one bold form. Low scalloped ridges across the
        // run, some nine metres apart and broken along their length, each a crisp crest that takes the light over a face in
        // the shade's blue. The softer layers above are gone by 30 m/s; an edge this size is read at any speed.
        float stepK = (1.0 - smoothstep(40.0, 95.0, dist)) * (1.0 - smoothstep(1.2, 3.4, fwz)) * (1.0 - ice) * (1.0 - bare) * (1.0 - bigW) * (1.0 - 0.4 * groomK) * (1.0 - smoothstep(0.02, 0.2, vKick.x)) * (1.0 - smoothstep(0.1, 0.5, vPaint.z)) * (1.0 - pond);
        if (stepK > 0.01) {
          vec2 wp = vWorldPos.xz;
          float bow = 1.5 * sin(wp.x * 0.37 + 2.2 * vnoise(wp * vec2(0.05, 0.02))) + 5.0 * vnoise(wp * vec2(0.075, 0.03) + 2.7);
          float u = (bow - wp.y) / 9.0;
          float id = floor(u);
          float s = u - id;
          // (Seen from uphill with the light ahead, the face toward the lens is the one in the shade; with it behind, the other.)
          float far = step(0.0, uSunDir.z);
          s = mix(s, 1.0 - s, far);
          float aa = clamp(fwz / 9.0, 0.004, 0.2);
          float on = smoothstep(0.34, 0.46, vnoise(vec2(wp.x * 0.13 + id * 5.3, id * 2.9))) * stepK;
          float face = smoothstep(0.62, 0.95, s) * (1.0 - smoothstep(1.0 - aa, 1.0, s)) * on;
          float top = (1.0 - smoothstep(0.02, 0.3, s)) * on;
          vec3 cool = uSnowShade / max(uSnowLit, vec3(0.05));
          // (In a cast shadow too, where the sky is the light: a deeper face, and a top the sky lifts.)
          col = mix(col, mix(col * 0.66, col * mix(vec3(0.8), cool, 0.7), t), face * 0.9);
          col += mix(uSnowShade * 0.3, lit * mix(sunSnow, warmC, 0.5) * 0.16, t) * top;
        }
        if (vKick.x > 0.002) {
          // A built kicker (terrain.ts aKick): its face is packed, groomed snow a step cooler than the
          // powder around it, with corduroy running up to the lip; its flanks, where it falls back to
          // the slope, sit a step deeper; past the lip its takeoff wall drops into shade over a soft
          // contact shadow at its foot. As plain powder a kicker vanished, leaving only the lip board,
          // which read as a loose plank lying on the snow.
          vec3 coolK = mix(vec3(0.9), uSnowShade / max(uSnowLit, vec3(0.05)), 0.35);
          float faceK = smoothstep(0.04, 0.2, vKick.y) * (1.0 - smoothstep(0.985, 1.0, vKick.y)) * smoothstep(0.5, 0.9, vKick.x);
          float cord = smoothstep(0.3, 0.48, abs(fract(vKick.z / 0.3) - 0.5));
          col = mix(col, col * coolK * (1.0 - 0.08 * cord), faceK * 0.8);
          float flank = smoothstep(0.03, 0.35, vKick.x) * (1.0 - smoothstep(0.55, 0.92, vKick.x)) * smoothstep(0.02, 0.3, vKick.y) * (1.0 - smoothstep(0.0, 0.3, vKick.w));
          col = mix(col, col * coolK * coolK, flank * 0.7);
          float wall = smoothstep(0.0, 0.2, vKick.w) * (1.0 - smoothstep(1.2, 1.5, vKick.w));
          float foot = smoothstep(1.1, 1.5, vKick.w) * (1.0 - smoothstep(1.7, 2.8, vKick.w));
          col = mix(col, mix(uSnowShade, uSnowDeep, 0.35), (wall * 0.55 + foot * 0.4) * smoothstep(0.2, 0.8, vKick.x));
        }
        if (vPaint.z > 0.0) {
          // A leap's landing is groomed: corduroy across the fall line and broad swaths of it, so from
          // the air the face has a grain to read its distance and its slope by. Never a painted mark.
          float gk = vPaint.z * (1.0 - smoothstep(-3.5, 0.5, vEdge));
          vec3 coolG = mix(vec3(0.9), uSnowShade / max(uSnowLit, vec3(0.05)), 0.38);
          float fineG = smoothstep(0.26, 0.44, abs(fract(vWorldPos.z / 0.8) - 0.5)) * (1.0 - smoothstep(0.03, 0.09, fwz));
          float broadG = smoothstep(0.16, 0.34, abs(fract(vWorldPos.z / 5.5 + 0.05 * sin(vWorldPos.x * 0.21)) - 0.5));
          // (Round 8, the flow lane's critics: the broad swaths read as dunes and stair treads, starkest on Low. They are a
          // lighter step now, and Low keeps the fine ribs off.)
          col = mix(col, col * coolG, gk * (0.14 + 0.2 * fineG * mix(0.0, 1.0, uSnowFx) + 0.12 * broadG * (1.0 - smoothstep(0.5, 1.2, fwz))));
        }
        #ifdef STREET
          // Round 9, Gablefall's street (terrain.ts aPaint.w, the street's share at the street's level): the snow trodden
          // down by the town, a step cooler and duller than the roofs' fresh snow, the slow way. (Setts showing through it
          // were tried in four passes: as bare stone on the line a sled rides they broke ART.md 4, and read to every critic
          // as a grid, tiles or a lane of their own.)
          if (vPaint.w > 0.002) {
            float tro = vnoise(vec2(vSnow.x * 0.4, vWorldPos.z * 0.1) + 2.3) * 0.6 + vnoise(vec2(vSnow.x * 1.1, vWorldPos.z * 0.33) + 7.1) * 0.4;
            col = mix(col, col * mix(vec3(0.9), uSnowShade / max(uSnowLit, vec3(0.05)), 0.4), vPaint.w * (0.3 + 0.12 * tro));
          }
        #endif
        col += uHemi * 0.07 * (0.5 + 0.5 * n.y);
        // Terrain gets almost no rim: the ground is always seen at grazing angles, where a rim term
        // turns the whole foreground into a cream wash.
        float fres = 1.0 - clamp(dot(n, v), 0.0, 1.0);
        col += uRim * fres * fres * fres * 0.05 * (0.35 + 0.65 * t);
        // The snow right under the lens sits a little cooler and darker: a value frame that holds
        // the eye on the rider instead of a bright foreground wash.
        float nearK = 1.0 - smoothstep(3.0, 11.0, dist);
        col = mix(col, col * mix(vec3(0.94), uSnowShade / max(uSnowLit, vec3(0.05)), 0.28), nearK * mix(0.35, 0.42, dayK));
        if (ice > 0.0) {
          // Glazed ice is a mirror over deep body ice. The glaze is flat (the dunes do not dent it),
          // so it reflects with the terrain's own normal: looking down into it under the lens you see
          // the deep blue body with pale fractures frozen inside, and toward grazing angles it turns
          // into a mirror of the sky that brightens to the pale horizon.
          vec3 ng = normalize(mix(n, normalize(vNormalW), 0.8));
          // A lake lies level, whatever its bed does: its mirror is a horizontal plane.
          ng = normalize(mix(ng, vec3(0.0, 1.0, 0.0), lakeK));
          float frs = 1.0 - clamp(dot(ng, v), 0.0, 1.0);
          // Polished glaze reflects a little even looking straight down, so the ice under the lens
          // carries the sky's blue instead of reading as a matte pale floor.
          // A strong mirror (critics read a weaker one as matte snow with crack lines).
          // (Round 8's review loop: the lake read mid-cobalt, not black ice; its mirror a step weaker under the lens, so
          // the black-cyan body shows there and the sky takes over toward the far shore.)
          float fr = mix(0.32 + 0.68 * pow(frs, 2.6), 0.34 + 0.64 * pow(frs, 1.7), lakeK);
          vec3 rr = reflect(-v, ng);
          vec3 body = mix(uSnowShade, uSnowDeep, 0.55) * (0.6 + 0.4 * shadow);
          // The lake's body is black ice over deep water; the fork's strip a clear blue, so it holds
          // its colour against the snow even from far up the run, where a mirror alone goes white.
          body = mix(body, uSnowDeep * vec3(0.3, 0.36, 0.5), lakeK);
          body = mix(body, uSnowDeep * vec3(0.62, 0.8, 1.0), vPaint.y);
          float crackK = 1.0;
          #ifdef TRACK
            // The track's ice is the snow's own light a step cooler and clearer (a pale polished ice, never a dark
            // floor); the glaze a deep clear blue, darker than the wall round it, so the band reads before its shine
            // does; the slush keeps the snow's matte (drawn below).
            vec3 tBody = col * mix(vec3(0.93), uSnowShade / max(uSnowLit, vec3(0.05)), 0.42);
            vec3 gBody = mix(uSnowShade, uSnowDeep, 0.75) * vec3(0.72, 0.9, 1.1) * (0.45 + 0.45 * shadow);
            body = mix(mix(tBody, gBody, tGlaze), col, tSlush);
            // (Faint: at the lens the plates' borders drew a pale cell grid over the near wall.)
            crackK = mix(0.22, 0.3, tGlaze);
          #endif
          // Fractures frozen in the body: the borders of irregular ice plates, straight-edged and
          // sharp like real cracks (smooth noise contours read as a topographic map), near the lens only.
          float nearC = 1.0 - smoothstep(5.0, 24.0, dist);
          if (nearC > 0.0) {
            float crack = max(iceCracks(vWorldPos.xz * 0.42, footprint * 0.42, 1.0), iceCracks(vWorldPos.xz * 1.1 + 5.3, footprint * 1.1, 1.0) * 0.55);
            // (A lake's plates a little fainter: on the black body they drew a white grid, the review loop.)
            // (Round 8's review loop: still a regular hexagonal mesh over the lake's black. Fainter again, so the
            // long fractures and the bubbles carry the ice. And on Ember's dark cold glaze, uGlazeCool, the plates'
            // pale borders drew a cell grid on the fork's strip; there they are a faint seam.)
            body = mix(body, mix(uSnowShade, uSnowLit, 0.6), crack * nearC * mix(0.5, 0.1, lakeK) * (1.0 - 0.75 * uGlazeCool) * crackK);
          }
          #ifdef TRACK
            col = mix(col, body, (0.62 + 0.3 * tGlaze) * ice);
          #else
            col = mix(col, body, 0.62 * ice);
          #endif
          // The mirror: the sky, and low along the horizon the far ridges, mirrored dark and soft in
          // the glaze, so the ice reads as a reflection and not a matte colour.
          vec3 sky = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.42, rr.y));
          float az = atan(rr.x, -rr.z);
          float ridgeH = 0.03 + 0.05 * vnoise(vec2(az * 5.0, 1.7)) + 0.025 * vnoise(vec2(az * 16.0, 4.2));
          sky = mix(sky, mix(uSkyHorizon, uSnowDeep, 0.55), smoothstep(ridgeH + 0.006, ridgeH - 0.006, rr.y) * 0.7);
          if (lakeK > 0.0) {
            // The real sky and peaks, baked looking down the fall line (lakemirror.ts): the sky is so far
            // off that one bake holds for any lens on the lake.
            if (uLakeMap.z > 0.0 && rr.z < -0.02) {
              vec2 uv = vec2(rr.x / -rr.z / uLakeMap.x * 0.5 + 0.5, rr.y / -rr.z / uLakeMap.y);
              if (uv.y < 1.0) sky = mix(sky, textureLod(uLakeSky, clamp(uv, vec2(0.002), vec2(0.998)), 0.0).rgb, uLakeMap.z * smoothstep(0.0, 0.1, 1.0 - uv.y) * lakeK);
            }
            // The banks and their forest stand in the mirror on the side the ray leaves by: where it
            // crosses the treeline's plane, snow up to the bank's top, dark trees to their jagged tips.
            float sd = rr.x >= 0.0 ? 1.0 : -1.0;
            float dp = abs(vSnow.x) - vEdge + 11.0 - sd * vSnow.x;
            float ta = dp / max(abs(rr.x), 0.03);
            float hr = ta * rr.y;
            float zr = vWorldPos.z + rr.z * ta;
            // (Round 9, Gablefall's river: no treeline stands in its mirror, there is none; a roofline of gables drawn here
            // read as a black sawtooth round the rider. Its ice mirrors the sky alone.)
            #ifdef STREET
              float tips = -1e4;
            #else
              float tips = 16.5 + 7.0 * vnoise(vec2(zr * 0.07, sd + 2.0)) + 4.0 * abs(fract(zr * 0.21) - 0.5) + 2.5 * abs(fract(zr * 0.53 + 0.3) - 0.5);
            #endif
            float near = 1.0 - smoothstep(90.0, 340.0, ta);
            vec3 stood = mix(uLakeTrees, uFog, 0.12 + 0.5 * smoothstep(40.0, 240.0, ta));
            stood = mix(stood, mix(uSnowShade, uSnowLit, 0.45), smoothstep(10.5, 9.0, hr));
            sky = mix(sky, stood, smoothstep(tips + 0.5, tips - 0.5, hr) * near * lakeK);
          }
          // Round 7 (the pipe lane, postfx/reflect.ts): the baked sky on every glaze, or the frame itself.
          #ifdef TRACK
            // (The Old Run's walls curve every way: a baked sky mirrored in them set the moon down a wall three times
            // over. Its ice takes the sky's own gradient, cooled most of the way to the deep upper sky: ART.md 4's glaze
            // keeps a cool tint, and warm and long it read to the critic as a gold line to follow, gold-white's role.)
            sky = mix(sky, mix(uSkyZenith, uSnowDeep, 0.4), 0.7);
          #else
            sky = iceMirror(sky, vWorldPos, rr, lakeK);
          #endif
          // The fork's strip is seen at a grazing angle, where it mirrors the low horizon: under a gold
          // hour's peach horizon it lay across the snow as a salmon smear and never read as ice (the
          // review loop). It takes half its mirror from the deep upper sky, so it stays a blue lane.
          sky = mix(sky, mix(uSkyZenith, uSnowDeep, 0.3), 0.5 * vPaint.y * (1.0 - lakeK));
          // (Round 8's review loop, Pinecrest: still copper under the gold, and a glazed patch, which under its peach horizon
          // lay before the Valley Leap's lip as one salmon slab. A glaze keeps a cooler tint, ART.md 4: where what it
          // mirrors is warm, half of it is the deep upper sky. A cool sky, Frostfang's or Glass Ice's, is untouched.)
          sky = mix(sky, mix(uSkyZenith, uSnowDeep, 0.3), 0.5 * clamp((sky.r - sky.b) * 2.5, 0.0, 1.0) * (1.0 - lakeK));
          // (Round 8's review: under Ember's fire-red horizon the fork's strip still mirrored a vermillion band across
          // the snow, the rider's colour on a hazard. Where the palette asks, a glaze holds the cold of the deep sky.)
          sky = mix(sky, mix(uSkyZenith, uSnowDeep, 0.6), uGlazeCool * (1.0 - lakeK));
          col = mix(col, sky * (0.72 + 0.28 * shadow), clamp(fr * 1.15, 0.0, 0.95) * iceM * (1.0 - 0.8 * vPaint.y));
          if (lakeK > 0.0) {
            vec2 lp = vWorldPos.xz;
            // The rider in the mirror: the reflected ray is tested against a soft upright figure at the
            // rider (uFocus sits 0.9 m over the sled), so it falls where a reflection falls, leaves the ice
            // with an airborne sled, and costs no draw at all.
            vec3 tf = uFocus - vWorldPos;
            if (dot(tf.xz, tf.xz) < 90.0) {
              vec2 rh = normalize(rr.xz + vec2(0.0001, 0.0));
              float along = dot(tf.xz, rh);
              float miss = abs(tf.x * rh.y - tf.z * rh.x);
              float hb = along * rr.y / max(length(rr.xz), 0.05) - (tf.y - 0.9);
              float wide = mix(0.46, 0.3, smoothstep(0.16, 0.3, hb)) * mix(1.0, 0.7, smoothstep(0.6, 1.0, hb));
              float fig = (1.0 - smoothstep(wide * 0.55, wide * 1.2, miss)) * smoothstep(-0.08, 0.06, hb) * (1.0 - smoothstep(1.08, 1.32, hb)) * step(0.0, along);
              vec3 figC = mix(vec3(0.42, 0.16, 0.07), vec3(0.018, 0.028, 0.075), smoothstep(0.14, 0.26, hb));
              figC = mix(figC, vec3(0.62, 0.06, 0.03), smoothstep(0.76, 0.84, hb) * (1.0 - smoothstep(0.9, 0.98, hb)));
              figC = mix(figC, vec3(0.22, 0.05, 0.08), smoothstep(0.92, 1.0, hb));
              // (A reflection stands a little cooler and softer than what it mirrors.)
              col = mix(col, mix(figC, sky, 0.14), fig * lakeK * 0.7);
            }
            // Long fractures through the whole sheet, close cracks, and a deeper layer of them that slides
            // under the surface as you ride: the speed of a mirror is in what is under it.
            vec2 deep = lp - v.xz / max(v.y, 0.12) * 0.75;
            // (Low keeps the mirror, the near cracks and the blown snow: these are the Voronois and the wisps.)
            if (uSnowFx > 0.0 && dist < 130.0) {
              float major = iceCracks(lp * 0.05 + 3.1, footprint * 0.05, 0.13) * (1.0 - smoothstep(80.0, 130.0, dist));
              // (The review loop: at 0.85 of the lit snow the long fractures were bright white strokes that
              // read as a tiling grid laid over the ice. They are pale lines in the ice, not on it.)
              col = mix(col, mix(uSnowShade, uSnowLit, 0.7), major * 0.5 * lakeK);
            }
            if (uSnowFx > 0.0 && dist < 30.0) {
              float under = iceCracks(deep * 0.34 + 7.7, footprint * 0.34, 0.7) * (1.0 - smoothstep(16.0, 30.0, dist));
              col = mix(col, mix(uSnowShade, uSnowDeep, 0.3) * 1.3, under * 0.55 * lakeK);
              // Bubbles frozen in the ice, stacked under the surface.
              vec2 bq = deep * 2.6;
              vec2 bc = floor(bq);
              float bh = hash13(vec3(bc, 12.0));
              if (bh > 0.86) {
                float br = length(fract(bq) - 0.5 - (hash13z2(bc, vec2(3.0, 5.0)) - 0.5) * 0.5);
                float bs = 0.09 + 0.1 * (bh - 0.86) / 0.14;
                col = mix(col, mix(uSnowShade, uSnowLit, 0.8), (1.0 - smoothstep(bs * 0.7, bs + footprint * 2.6, br)) * 0.5 * lakeK * (1.0 - smoothstep(7.0, 22.0, dist)));
              }
            }
            // Wind-swept snow in long feathered tongues, about 25 degrees off the fall line (never down
            // it, where they would converge like speed lines), thickest toward the shore.
            const vec2 WD = vec2(0.423, 0.906);
            vec2 wq = vec2(dot(lp, vec2(WD.y, -WD.x)), dot(lp, WD));
            float s1 = vnoise(vec2(wq.x * 0.13, wq.y * 0.0085) + 3.0);
            float s2 = vnoise(vec2(wq.x * 0.52, wq.y * 0.028) + 8.0);
            float s3 = vnoise(vec2(wq.x * 1.9, wq.y * 0.075) + 1.0);
            float lie = smoothstep(0.5 + 0.12 * shoreIn, 0.72 + 0.1 * shoreIn, s1 * 0.62 + s2 * 0.26 + s3 * 0.12);
            lie *= 1.0 - smoothstep(150.0, 260.0, dist) * 0.5;
            vec3 onIce = mix(mix(uSnowShade, uSnowDeep, 0.15), uSnowLit * sunSnow * 0.9, t);
            col = mix(col, onIce, lie * 0.86 * lakeK);
            // Spindrift running across the ice in thin bright wisps, near the lens only.
            if (uSnowFx > 0.0 && dist < 46.0) {
              float wisp = vnoise(vec2(wq.x * 0.7 + uGroundTime * 0.25, wq.y * 0.05 - uGroundTime * 0.85));
              wisp = smoothstep(0.66, 0.8, wisp) * vnoise(vec2(wq.x * 3.2, wq.y * 0.32 - uGroundTime * 2.2));
              col += uSnowLit * sunSnow * wisp * 0.3 * lakeK * (1.0 - smoothstep(24.0, 46.0, dist));
            }
          }
          vec3 glaze = col;
          // The sun: a long glittering path below it (tight across the view, loose along it), broken
          // into polished runs and fine scratches that all run toward the sun, so the streaks point
          // at it on screen instead of fanning out from the bottom of the frame like speed lines.
          vec2 sAz = normalize(uSunDir.xz + vec2(0.0001, 0.0));
          vec2 sq = vec2(dot(vWorldPos.xz, vec2(-sAz.y, sAz.x)), dot(vWorldPos.xz, sAz));
          vec3 hv = normalize(uSunDir + v);
          vec3 alongV = normalize(v - ng * dot(v, ng) + vec3(0.0, 0.0, 0.0001));
          vec3 acrossV = cross(ng, alongV);
          float hs = dot(hv, acrossV);
          float ha = dot(hv, alongV);
          float hn = max(dot(hv, ng), 0.2);
          float aniso = exp(-(hs * hs / 0.005 + ha * ha / 0.09) / (hn * hn));
          float polish = smoothstep(0.3, 0.75, vnoise(vec2(sq.x * 1.1, sq.y * 0.035)));
          // The sun path stays on the open glaze rather than blowing out across the banks.
          float open = mix(0.2, 1.0, smoothstep(0.82, 0.96, ng.y));
          #ifdef STREET
            // (Round 9's feel pass, Gablefall's river: under a snow cloud the sun is a pale coin, and its path on the ice is a
            // breath of it. At full it lay across the river as a pale streak toward the lens, at both hours, five critics.)
            aniso *= 0.12;
          #endif
          col += uSunColor * aniso * (0.25 + 0.85 * polish) * iceM * shadow * open * 0.45;
          // Scratches glint only in and around the sun path (a wide lobe lit them across the whole
          // foreground as a fan of speed lines), barely at all elsewhere.
          float sunR = pow(max(dot(rr, uSunDir), 0.0), 14.0);
          float scratch = smoothstep(0.62, 0.92, vnoise(vec2(sq.x * 6.0, sq.y * 0.06)));
          col += mix(uSunColor, vec3(1.0), 0.3) * scratch * (0.012 + 0.6 * sunR) * iceM * shadow * (1.0 - smoothstep(14.0, 70.0, dist));
          // The brightest sun streaks roll off short of white (about 90% once graded) instead of
          // clipping, so they keep their gold and the glaze under them its form.
          vec3 over = max(col - 0.6, 0.0);
          col = mix(col, max(glaze, min(col, vec3(0.6)) + 0.16 * (1.0 - exp(-over / 0.16))), iceM);
          // The gold sun path (ART.md section 7): the glaze mirrors the low sun disc as one long streak
          // running from under it all the way to the lens, tight across the view and loose along it,
          // broken into glittering polished runs. Laid over the rolled-off glaze rather than added to it,
          // so it keeps its gold instead of bleaching to a white beam.
          vec3 dd = normalize(uDiskDir);
          vec2 rA = normalize(rr.xz + vec2(0.0001, 0.0));
          vec2 dA = normalize(dd.xz + vec2(0.0001, 0.0));
          float acrossA = rA.x * dA.y - rA.y * dA.x;
          float elevD = rr.y - dd.y;
          float path = exp(-acrossA * acrossA / 0.005 - elevD * elevD / 0.08) * step(0.0, dot(rA, dA));
          float runs = 0.55 + 0.45 * smoothstep(0.25, 0.7, vnoise(vec2(sq.x * 0.9, sq.y * 0.05)));
          vec3 goldC = mix(mix(uSunColor, vec3(1.0, 0.78, 0.4), 0.5) * 0.86, uSunColor * 0.95, lakeK * 0.75);
          #ifdef TRACK
            // (On the track the sun's path is a short glint of it, never a long gold streak down the wall.)
            col = mix(col, goldC, path * runs * iceM * mix(0.25, 1.0, shadow) * open * 0.92 * (1.0 - 0.75 * tIn));
          #else
            col = mix(col, goldC, path * runs * iceM * mix(0.25, 1.0, shadow) * open * 0.92);
          #endif
        }
        #ifdef TRACK
          if (tIn > 0.0) {
            // The glaze's edges, scribed: a thin bright line along its top and its foot where the polish starts, so
            // the band reads as a band at speed and from far down the run, in the light's own colour and the
            // snow's in the shade.
            // (A hairline on screen, a pixel or two wherever it is, and gone where a pixel spans much of the wall. Round 9's
            // feel pass: it was a hairline in the wall's own shares, never under about 0.015 of the wall, so 10 to 20 cm of
            // ice; seen along the wall at the lens in a wall ride that was the pale band from the vanishing point to the
            // frame's edge, ranked worst by the critics. It fades out within a few metres of the lens, where the band
            // itself is plain.)
            float tw = min(tFw * 1.5 + 0.0005, 0.035);
            float scribe = (1.0 - smoothstep(0.015, 0.05, tFw)) * smoothstep(3.0, 9.0, dist) * vTrack.y * max(1.0 - smoothstep(tw * 0.4, tw, abs(tu - T_GLAZE_HI)), 0.6 * (1.0 - smoothstep(tw * 0.4, tw, abs(tu - T_GLAZE_LO))));
            // (A frost-white, cool and a step under the lit snow: never a painted guide line.)
            col = mix(col, mix(lit, uSnowShade, 0.22) * 0.96, scribe * 0.45 * tIn);
            // The ice in its three values (ART.md 15 rule 3): patches of white rime where the frost has dulled it, a
            // step paler and matte, over the polished ice, and its darker clear heart between them; bubbles frozen
            // in it under the lens. Patches lying along the wall, broken, never lines down the run.
            float rime = smoothstep(0.5, 0.72, vnoise(vec2(vTrack.w * 0.42, vWorldPos.z * 0.05) + 2.0) * 0.65 + vnoise(vec2(vTrack.w * 1.3, vWorldPos.z * 0.16) + 5.0) * 0.35);
            float clear = 1.0 - smoothstep(0.25, 0.45, vnoise(vec2(vTrack.w * 0.3, vWorldPos.z * 0.035) + 9.0));
            float plain = tIn * (1.0 - tGlaze) * (1.0 - tSlush);
            col = mix(col, mix(col, lit * mix(sunSnow, vec3(1.0), 0.5) * mix(0.62, 0.92, t), 0.55), rime * plain * 0.55);
            col = mix(col, col * mix(vec3(0.88), uSnowShade / max(uSnowLit, vec3(0.05)), 0.5), clear * plain * 0.35);
            if (uSnowFx > 0.0 && dist < 22.0) {
              vec2 bq = vec2(vTrack.w, vWorldPos.z) * 2.2;
              vec2 bc = floor(bq);
              float bh = hash13(vec3(bc, 21.0));
              if (bh > 0.88) {
                float br = length(fract(bq) - 0.5 - (hash13z2(bc, vec2(4.0, 6.0)) - 0.5) * 0.5);
                float bs = 0.08 + 0.1 * (bh - 0.88) / 0.12;
                col = mix(col, mix(uSnowShade, uSnowLit, 0.85), (1.0 - smoothstep(bs * 0.7, bs + footprint * 2.4, br)) * 0.4 * (1.0 - tSlush) * (1.0 - smoothstep(8.0, 22.0, dist)));
              }
            }
            // The slush in a bend's floor: the snow the sleds scraped off the walls, dull and churned, a step down
            // from the ice either side and grey in its light, never shining; old runner ruts pressed into it.
            if (tSlush > 0.0) {
              vec2 sq2 = vec2(vTrack.w, vWorldPos.z);
              float cl = vnoise(sq2 * vec2(1.3, 0.45)) * 0.65 + vnoise(sq2 * vec2(3.4, 1.3) + 3.0) * 0.35;
              // (Soft lumps in the shade's own blue, darker where it is wet: never a grey tarmac speckle.)
              vec3 sl = mix(mix(shade, uSnowShade, 0.3), lit * sunSnow, t * 0.7);
              float lum = dot(sl, vec3(0.2126, 0.7152, 0.0722));
              sl = mix(sl, vec3(lum), 0.12) * mix(0.93, 1.0, smoothstep(0.3, 0.72, cl));
              sl = mix(sl, sl * mix(vec3(0.92), uSnowShade / max(uSnowLit, vec3(0.05)), 0.5), (1.0 - smoothstep(0.25, 0.5, cl)) * 0.25);
              float w = 0.08 + fwx * 1.5;
              float rut = oldTracks(vTrack.w, vWorldPos.z, w) * min(1.0, 0.1 / w) * (1.0 - smoothstep(20.0, 50.0, dist));
              sl = mix(sl, sl * mix(vec3(0.9), uSnowShade / max(uSnowLit, vec3(0.05)), 0.5), rut * 0.5);
              col = mix(col, sl, tSlush);
            }
          }
        #endif
        if (pond > 0.01) {
          // Still water in a terrace's flat (Sakura): a dark mirror of the sky with the sun's glint in it
          // and a pale skin of ice at its wandering brim.
          float brim = vnoise(vWorldPos.xz * 0.45) * 0.22;
          float pk = smoothstep(0.34 + brim, 0.46 + brim, pond);
          vec3 pr = reflect(-v, vec3(0.0, 1.0, 0.0));
          vec3 psky = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.5, pr.y));
          float pf = 0.3 + 0.7 * pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0);
          vec3 water = mix(uSnowDeep * vec3(0.3, 0.42, 0.5), psky, pf) * (0.75 + 0.25 * shadow);
          water += uSunColor * pow(max(dot(pr, uDiskDir), 0.0), 90.0) * 0.9 * shadow;
          col = mix(col, uSnowLit * 0.92, smoothstep(0.2 + brim, 0.34 + brim, pond) * (1.0 - pk) * 0.55);
          col = mix(col, water, pk);
        }
        // Sparkle glints: one candidate per cell of a world-anchored grid on the snow, flashing as
        // the view sweeps past, on the lit side only: a bright core with two short rays, held at a
        // steady size on screen at any distance.
        // 1 on a moonlit night (Lantern Night), when the snow outside the lantern pool would
        // otherwise be one flat plane of mid lavender.
        float nightK = 1.0 - smoothstep(0.35, 0.6, dot(uSnowLit, vec3(0.3, 0.59, 0.11)));
        if (nightK > 0.0 && ice < 0.5) {
          // Moonlit drifts: long, soft swells of brighter and deeper snow down the fall line, with
          // wind ripples whose crests catch the moon, so the banks have form at any distance.
          float drift = vnoise(vWorldPos.xz * vec2(0.045, 0.014));
          float lift = smoothstep(-0.05, 0.4, ndl);
          col *= 1.0 + (drift - 0.45) * 0.42 * nightK * mix(0.6, 1.0, lift);
          float rip = vnoise(vec2(vWorldPos.x * 1.05 + drift * 5.0, vWorldPos.z * 0.085));
          float crest = smoothstep(0.6, 0.78, rip) * smoothstep(0.92, 0.78, rip);
          col += uSunColor * uSnowLit * crest * 0.16 * nightK * lift * smoothstep(5.0, 12.0, dist) * (1.0 - smoothstep(70.0, 120.0, dist));
        }
        float glint = 0.0;
        // Under the moon the snow glitters further out and more densely: it is the night's texture.
        float glintFar = mix(44.0, 72.0, nightK);
        if (dist < glintFar && uSparkle > 0.0) {
          vec2 gp = vWorldPos.xz * 2.4;
          vec2 cell = floor(gp);
          float h = hash13(vec3(cell, 5.0));
          // Right under the lens the glitter is denser and catches more than the sun's own mirror
          // angle, so the foreground sparkles instead of reading as a smooth plane.
          float nearG = 1.0 - smoothstep(4.0, 18.0, dist);
          // Snow looking toward the sun's bearing glitters more densely and brighter (it is the side
          // that mirrors the sun), so the glints gather on the sunward side of the frame.
          float toSun = smoothstep(0.35, 0.95, dot(normalize(vWorldPos.xz - cameraPosition.xz + vec2(0.0001, 0.0)), normalize(uSunDir.xz + vec2(0.0001, 0.0))));
          // (Round 8: a candidate is a crystal facet with a tilt of its own; it glints only while its mirror of the
          // light turns to the eye, so the glints move with the view and gather where the snow mirrors the sun.
          // More cells hold one, since only a few of them face the eye at once.)
          // (The stills' critic preferred the denser glitter: critic one's density, which won where the old one was rainbow speckle.)
          // (uRelief.w: glitter gathered harder toward the sun, a little denser than looks safe; by day only, where a moonlit
          // night's glitter is dense already and more read as noise.)
          float gather = toSun * uRelief.w * dayK;
          if (h > 0.5 - 0.12 * nightK - 0.1 * nearG - 0.14 * gather) {
            vec2 pt = cell + 0.18 + 0.64 * hash13z2(cell, vec2(1.7, 9.2));
            vec2 o = (gp - pt) / 2.4;
            float rad = 0.008 + 0.004 * nearG + dist * 0.0021;
            // The z offset is foreshortened at grazing angles: undo it, so the glint stays round.
            vec2 q = vec2(o.x, o.y * max(abs(dot(v, n)), 0.12)) / rad;
            // Past the near snow a glint is a round point a couple of pixels across (each axis by its own
            // footprint): sized in metres, the foreshortening squashed it and its rays into a short
            // horizontal dash, and a field of them read as rain.
            float farG = smoothstep(4.0, 10.0, dist);
            q = mix(q, o / max(vec2(fwx, fwz) * 1.7, vec2(0.0005)), farG);
            float core = smoothstep(1.0, 0.0, length(q));
            float rays = (smoothstep(0.3, 0.0, abs(q.y)) * smoothstep(3.0, 0.0, abs(q.x)) + smoothstep(0.3, 0.0, abs(q.x)) * smoothstep(3.0, 0.0, abs(q.y))) * (1.0 - farG);
            #ifdef TRACK
              // (Round 9's feel pass, the Old Run's walls: a glint on ice is a point. Its rays on a wall at the lens read to the
              // third critic as a four-point star stuck on the ice.)
              rays *= 1.0 - tIn;
            #endif
            vec2 ftilt = (hash13z2(cell, vec2(2.3, 6.1)) - 0.5) * 2.2;
            float fm = facetMirror(n, ftilt, v);
            float on = smoothstep(0.94 - 0.1 * nightK - 0.03 * gather, 0.985 - 0.06 * nightK - 0.015 * gather, fm);
            // A powder crystal flashes harder than a packed or glazed one; each its own strength.
            float facing = (0.55 + 0.6 * fract(h * 37.0)) * (1.0 + 0.35 * powderK) + 0.3 * toSun;
            glint = on * (core * core + rays * 0.45) * facing * uSparkle * (1.0 - ice * 0.6) * (1.0 - smoothstep(glintFar * 0.64, glintFar, dist));
            col += uSunColor * glint * smoothstep(0.05 - 0.15 * nightK, 0.45 - 0.15 * nightK, ndl) * mix(shadowR, 1.0, 0.45 * nightK) * 3.4;
          }
        }
        if (uSnowFx > 0.0 && dist < 22.0 && ice < 0.5) {
          // Crystal glitter under the lens (Medium and High): a fine field of pin-point facets, a pixel
          // or two each, that wink on and off as the view sweeps over them, some faintly prismatic,
          // under the larger star glints. Lit snow only.
          vec2 mp = vWorldPos.xz * 7.0;
          vec2 mc = floor(mp);
          float mh = hash13(vec3(mc, 21.0));
          float mSun = smoothstep(0.3, 0.95, dot(normalize(vWorldPos.xz - cameraPosition.xz + vec2(0.0001, 0.0)), normalize(uSunDir.xz + vec2(0.0001, 0.0))));
          if (mh > 0.5 - 0.1 * mSun) {
            vec2 mpt = mc + 0.2 + 0.6 * hash13z2(mc, vec2(4.1, 6.6));
            vec2 mo = (mp - mpt) / 7.0;
            // One pixel either way on screen, whatever the foreshortening (each axis by its own footprint).
            vec2 mq = mo / max(vec2(fwx, fwz) * 1.1, vec2(0.002));
            // (Round 8: a facet too, so the fine glitter turns with the view as the star glints do.)
            float mon = smoothstep(0.93, 0.98, facetMirror(n, (hash13z2(mc, vec2(1.9, 3.3)) - 0.5) * 2.2, v));
            vec3 prism = mix(vec3(1.0), 0.5 + 0.5 * cos(6.2831 * (mh * 7.0 + vec3(0.0, 0.33, 0.67))), 0.1);
            col += mix(uSunColor, vec3(1.0), 0.3) * prism * smoothstep(1.0, 0.25, length(mq)) * mon * (1.0 - smoothstep(12.0, 22.0, dist)) * (1.0 + 0.8 * mSun) * smoothstep(0.0, 0.35, ndl) * mix(shadowR, 1.0, 0.3) * 1.8 * uSparkle;
          }
        }
        if (vPaint.y > 0.01) {
          // The fork's strip glints from far up the run: a scribed bright edge, and hard points of light
          // that wink as the view sweeps over them, on any bearing to the sun.
          float scribe = smoothstep(0.1, 0.4, vPaint.y) * (1.0 - smoothstep(0.4, 0.8, vPaint.y));
          // (Round 8's review: at 0.45 the two edges ran down the fall line either side of the rider as white rails,
          // smeared longer by the speed blur at the frame's foot, ART.md 4's "never a long straight line down the
          // fall line". Half as bright, the edge still catches from far up the run.)
          col += mix(uSnowLit, vec3(1.0), 0.4) * scribe * 0.22;
          vec2 sq = vWorldPos.xz * vec2(0.8, 0.22);
          vec2 sc = floor(sq);
          float sh = hash13(vec3(sc, 31.0));
          float st = fract(sh * 17.0 + dot(v, vec3(9.0, 3.0, 13.0)) * 1.4);
          vec2 so = (fract(sq) - 0.5) / max(vec2(fwx * 0.8, fwz * 0.22) * 2.6, vec2(0.04));
          col += mix(uSunColor, vec3(1.0), 0.5) * step(0.5, sh) * smoothstep(0.78, 0.9, st) * max(0.0, 1.0 - length(so)) * vPaint.y * 3.2;
        }
        if (vRock.x > 0.004) {
          // Bare ground, in the art's language: flat planes and hard edges, in three values, with the
          // mountain's own cut (rockCells). The snow gives way to it along those edges, not in a soft
          // airbrushed fade, and what lies flat keeps snow, ash or moss.
          float kind = uRockStyle.z;
          vec2 tilt;
          float tone;
          float shelf;
          float crack;
          rockCells(vec2(vRock.z, vRock.y), footprint, tilt, tone, shelf, crack);
          float fine = 1.0 - smoothstep(0.1, 0.42, footprint);
          float rk = smoothstep(0.46, 0.54, vRock.x + (tone - 1.0) * 0.55 * fine);
          vec3 gn = normalize(vNormalW);
          vec3 fl = normalize(cross(dpx, dpy));
          fl *= sign(dot(fl, gn));
          // (Round 8's review, Frostfang: a crevasse wall's mesh is stretched up a face 30 m tall, so its own flat
          // facets read as long smears of light and dark; there the painted shards carry the form and the mesh's
          // facets keep only a fifth of it. Every other cut keeps its facets as it was.)
          float meshK = kind > 0.5 && kind < 1.5 ? 0.8 : 0.4;
          gn = normalize(mix(fl, gn, meshK + (1.0 - meshK) * smoothstep(40.0, 120.0, dist)));
          vec3 tu = cross(vec3(0.0, 1.0, 0.0), gn);
          tu /= max(length(tu), 0.08);
          vec3 tv = cross(gn, tu);
          vec3 rn = normalize(gn + (tu * tilt.x + tv * tilt.y) * fine);
          float ndr = dot(rn, uSunDir);
          float tr = smoothstep(-0.05, 0.5, ndr);
          // Three values, the steps a little soft: gouache, not a gradient.
          tr = mix(tr, (floor(tr * 2.999) + 0.5) / 3.0, 0.75) * mix(0.14, 1.0, shadow);
          vec3 sunRock = mix(vec3(1.0), sunN, 0.45);
          vec3 rc = mix(uRockShade, uRockLit * sunRock, tr);
          rc *= mix(1.0, tone, fine);
          float over = vRock.y / max(vRock.w, 14.0);
          if (kind > 0.5 && kind < 1.5) {
            // Crevasse ice: pale where it meets the light, going down through cobalt to near black.
            float dk = clamp(over, 0.0, 1.0);
            vec3 ramp = mix(uRockDeep, uRockShade * 1.15, smoothstep(0.0, 0.5, dk));
            ramp = mix(ramp, uRockLit, smoothstep(0.42, 1.0, dk) * (0.35 + 0.65 * tr));
            // (Round 7's review: the shards come in three values, a dark heart, the wall's own cobalt and a
            // pale skin, a step apart, so a wall is cut ice and not one blue plane.)
            float tone3 = tone < 0.87 ? 0.5 : tone < 1.08 ? 0.94 : 1.42;
            rc = ramp * mix(1.0, mix(tone, tone3, 0.8), mix(0.55, 1.0, fine)) + uRockLit * 0.1 * tr;
            float fres = pow(1.0 - clamp(dot(rn, v), 0.0, 1.0), 3.0);
            rc += mix(uSkyHorizon, uSnowLit, 0.5) * fres * 0.25;
            rc += uSunColor * pow(max(dot(reflect(-v, rn), uSunDir), 0.0), 26.0) * 0.5 * shadow;
            rc = mix(rc, uRockLit * 1.15, crack * fine * (0.45 + 0.45 * dk));
            // (Round 7's review: under the Ice Cavern's roof, the only place darker than the night, the
            // sky in the glaze and the skin of the shards go down too, so the walls are near-black cobalt
            // and the glow at their feet, the lamps and the mouth are the light.)
            float caveR = clamp(uHazardDim / 0.75, 0.0, 1.0);
            caveR = caveR * caveR * caveR;
            rc *= caveR;
            // A glow from inside (round 7): low in the wall the ice holds a cyan light of its own, broken
            // by the shards' own tones, strongest at night. (Under the cavern's roof it keeps to the
            // wall's foot, a line of cold light along the floor, so the wall above it is the dark.)
            rc += uRockGlow * smoothstep(0.02, 0.2, dk) * (1.0 - smoothstep(mix(0.12, 0.22, caveR), mix(0.34, 0.62, caveR), dk)) * (0.35 + 0.65 * tone * tone) * (1.0 - 0.6 * dayK);
            // The aurora finds the walls' crests: the top third of the ice takes its green on the shards
            // that face up and out, so a crevasse is cut out of the night by its own rim of light.
            rc = mix(rc, uKey2.rgb * (0.5 + 0.4 * tone), uKey2.a * smoothstep(0.5, 1.0, dk) * (0.3 + 0.7 * tr) * 0.55);
          } else {
            // Rock darkens into the ground it stands in, and where a wall meets the floor.
            rc = mix(rc, uRockDeep, (1.0 - smoothstep(0.0, 0.34, abs(over))) * 0.55 * step(0.5, vRock.w));
          }
          if (kind > 2.5) rc = mix(rc, uRockDeep, crack * fine * 0.8);
          float lay = shelf * fine;
          if (kind < 0.5) {
            vec3 sn = mix(mix(uSnowShade, uSnowDeep, 0.25), uSnowLit * sunSnow * 0.92, tr);
            rc = mix(rc, sn, lay);
          } else if (kind > 2.5) {
            rc = mix(rc, uRockLedge * (0.55 + 0.6 * tr) * (0.8 + 0.3 * tone), lay * 0.92);
          } else {
            rc = mix(rc, uRockLedge * (0.5 + 0.7 * tr), lay);
          }
          float fresR = 1.0 - clamp(dot(rn, v), 0.0, 1.0);
          rc += uRim * fresR * fresR * fresR * 0.1 * (0.35 + 0.65 * tr);
          col = mix(col, rc, rk);
          if (kind > 1.5 && kind < 2.5) {
            // Ember's cracks: thin, dim, breathing; never a warm wash over the hazard's dark.
            float breathe = 0.7 + 0.3 * sin(uGroundTime * 1.1 + vRock.z * 0.13);
            col += uRockGlow * crack * rk * breathe * (1.0 - smoothstep(24.0, 80.0, dist)) * (1.0 - 0.6 * shelf);
          }
        }
        if (uLocalCount > 0.0) {
          // Lamps, windows, lantern gates and lava light the snow round them (lights.ts). On Low the same
          // lights are painted: two flat values with a soft step between, a gouache pool, for the price
          // of the loop alone.
          vec3 L = localLight(vWorldPos, n, uLocalCount);
          // (Round 8, the hours lane: where the palette paints its pools in silver, LIGHT_GLSL silverPool.)
          if (uPoolSilver.w > 0.0) col = silverPool(col, L, uSnowFx <= 0.0 ? 1.0 : 0.0);
          else {
          if (uSnowFx <= 0.0) {
            float li = max(L.r, max(L.g, L.b));
            vec3 L0 = L;
            L *= (smoothstep(0.03, 0.06, li) * 0.22 + smoothstep(0.22, 0.27, li) * 0.4) / max(li, 0.001);
            // (Where the palette asks, the pool is a paler, warmer step of the snow it lies on, kept under
            // white: the light's full hue added to a warm or a violet snow clipped to mustard.)
            if (uPoolSoft > 0.0) {
              float lv = dot(col, vec3(0.2126, 0.7152, 0.0722));
              // (Round 8's review: on Ember's night snow the outer step's edge read as a hard pale ellipse, a stain or a
              // spotlight. Its two steps are wider ramps here, and the pool keeps more of the lamp's warmth.)
              vec3 Lw = L0 * (smoothstep(0.012, 0.1, li) * 0.22 + smoothstep(0.17, 0.32, li) * 0.4) / max(li, 0.001);
              vec3 ls = mix(vec3(max(Lw.r, max(Lw.g, Lw.b))), Lw, 0.8) * max(1.0 - lv, 0.0) * 0.75;
              L = mix(L, ls, uPoolSoft);
            }
          }
          col += L * mix(vec3(0.86, 0.88, 0.94), uRockLit * 1.3, smoothstep(0.46, 0.54, vRock.x));
          }
          // (Low has no curve after this: a pool on bright day snow went over 1 in every channel and was
          // drawn as a hard white oval, the review loop. Where it would clip, it keeps its hue instead.)
          if (uSnowFx <= 0.0 && max(L.r, max(L.g, L.b)) > 0.001) col /= max(1.0, max(col.r, max(col.g, col.b)));
        }
        if (uLantern > 0.0) {
          // Lantern Night: a tight round pool of lamplight on the snow around and just ahead of the sled
          // (lanternPool), with its own warm glints. It is light laid over the moonlit snow in a
          // desaturated amber (a flat ochre fill read as a dirt road). Inside it all but replaces the
          // moonlit colour, so a moon shadow inside the pool never tints it pink; past its edge the snow
          // is saturated moonlit periwinkle again, glints and all.
          float pool = lanternPool(vWorldPos.xz, uLanternLow) * uLantern;
          #ifdef TRACK
            // (The pool is measured across the ground; up the Old Run's steep walls everything over or under the sled
            // was in it, a column of lamplight from the lip to the floor. It falls off with height too there.)
            // (Round 9's feel pass: within a metre and a half of the sled's height. Up to 2.6 m it lay along the wall behind a
            // wall-riding sled as a long warm smear by Lamplight, the third critic.)
            pool *= 1.0 - smoothstep(0.6, 1.5, abs(vWorldPos.y - uLanternLow.y));
          #endif
          vec3 lamp = lanternLamp(uLanternColor);
          // The lantern sits low, so it rakes the ripples too: crests facing the sled glow.
          lamp *= (0.55 + 0.45 * clamp(n.y, 0.0, 1.0)) * (1.0 + dot(rip, normalize(uLanternPos.xz - vWorldPos.xz + vec2(0.0001, 0.0))) * 0.55);
          col = col * (1.0 - 0.88 * min(pool, 1.0)) + lamp * pool * 1.1;
          col += uLanternColor * glint * pool * 2.5;
        }
        // Your best is a place on the mountain: a gold-white band across the corridor at that distance
        // (the stated exception to decision 69, which keeps the snow's own marks carved). Emissive, so it
        // blooms on Medium and High and reads as a bright stripe on Low, with a little of its light on
        // the powder either side. Its flare (uBestK) deepens and brightens it. A friend's unbeaten
        // distance is the same band in mint.
        if (uBestHW > 0.0) {
          float m = distBand(uBestZ, uBestX, uBestHW, 0.175 + 0.5 * uBestK, fwz);
          vec3 bc = uBestC * (1.4 + 1.1 * uBestK);
          col += uBestC * bandSpill(uBestZ, uBestX, uBestHW, 0.7 + 1.2 * uBestK) * (0.2 + 0.4 * uBestK);
          col = mix(col, bc * mix(0.86, 1.0, shadow), m);
          if (uBestWave > 0.0) {
            // New ground: a wave of gold-white light runs on down the slope ahead of you from the band,
            // a bright front with a short fading wake, gone with the flare.
            float down = uBestZ - vWorldPos.z;
            float d = down - uBestWave;
            float wave = exp(-abs(d) / 0.45) + (d < 0.0 && down > 0.0 ? exp(d / 3.5) * 0.35 : 0.0);
            col += uBestC * wave * uBestK * 1.1 * (1.0 - smoothstep(uBestHW - 1.5, uBestHW, abs(vWorldPos.x - uBestX)));
          }
        }
        if (uFriendHW > 0.0) {
          float m = distBand(uFriendZ, uFriendX, uFriendHW, 0.175, fwz);
          col += uFriendC * bandSpill(uFriendZ, uFriendX, uFriendHW, 0.7) * 0.15;
          col = mix(col, uFriendC * 1.25 * mix(0.86, 1.0, shadow), m);
        }
        if (bigW > 0.0) {
          // A big wall never goes black in its own shade: the light in its ice, or off the snow across from it, fills it,
          // more the higher it stands. Lines run along it, broken as a racing kerb is, so its speed can be seen; and one of
          // lantern light at the height a launch is worth most.
          float up = clamp(vEdge / 21.0, 0.0, 1.0);
          vec3 fill = mix(uSnowShade, uSnowLit, 0.2 + 0.34 * up) * mix(vec3(1.0), vec3(0.5, 0.95, 1.12), ice);
          col = mix(col, max(col, fill), bigW * 0.62);
          float fe = fwidth(vEdge) + 0.001;
          float row = vEdge / 3.4;
          float at = abs(fract(row) - 0.5) * 3.4;
          float ln = 1.0 - smoothstep(0.05 + fe * 0.4, 0.05 + fe * 1.4, at);
          float dash = smoothstep(0.42, 0.46, fract(vWorldPos.z / 13.0 + floor(row) * 0.37)) * smoothstep(1.0, 0.96, fract(vWorldPos.z / 13.0 + floor(row) * 0.37));
          col = mix(col, uSnowLit * mix(vec3(1.0), vec3(0.8, 1.02, 1.1), ice), ln * dash * bigW * (0.22 + 0.3 * up) * (1.0 - smoothstep(60.0, 190.0, dist)));
          float rim = (1.0 - smoothstep(0.09 + fe * 0.4, 0.09 + fe * 1.4, abs(vEdge - 19.4))) * smoothstep(0.3, 0.34, fract(vWorldPos.z / 6.0));
          col = mix(col, vec3(1.0, 0.77, 0.28), rim * bigW * 0.75 * (1.0 - smoothstep(120.0, 300.0, dist)));
        }
        col = fogged(col, vWorldPos);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export interface ToonOptions {
  /** Multiplies vertex colour for the lit side. */
  tint?: Color;
  /** 0 = shade derives from the colour, 1 = shade is the shared cool tint. */
  coolShade?: number;
  emissive?: Color;
  emissiveStrength?: number;
  /** Gentle sway for foliage, metres at the top. */
  sway?: number;
  /** Bob and spin (gifts). */
  bob?: boolean;
  doubleSided?: boolean;
  /** Fresnel rim strength (characters get more so they pop off shaded snow). */
  rim?: number;
  /** Camera distances (m) over which the surface dissolves in: fully gone at [0], solid at [1]. */
  nearFade?: [number, number];
  /** Gifts: shrink away right around the rider for a moment after a perfect landing. */
  clearFocus?: boolean;
  /** Dissolve through MSAA coverage (a smooth fade) instead of a per-pixel dither. Only for a
   *  multisampled target: without one the surface would never fade at all. */
  coverageFade?: boolean;
  /** Hazards (trees, rocks, logs): never lit warm by the sled lantern (ART.md section 1); at night
   *  they take a cool moon rim instead, so they read as hard silhouettes on the dark snow. */
  hazard?: boolean;
  /** The emissive lights only the bright, saturated parts (a stone lantern's window), not the whole
   *  prop: a uniform glow over a hazard warms its body and turns a dark rock into a lit crate. */
  glowMask?: boolean;
  /** Translucent ice (Frostfang's spires, seracs and crystal rocks): a value gradient to white-cyan at
   *  the tips, a faint inner glow, a bright fresnel rim and a pale-gold rim on the sun side. */
  ice?: boolean;
  /** The far rows of the decorative forest: they lean into the fog colour with distance (atmospheric
   *  perspective), so a forest has depth rather than reading as one flat dark mass. */
  aerial?: boolean;
  /** Round 7: this material draws stone among other things (a landmark's rock and masonry). Its
   *  stone-coloured parts carry painted strata and snow on what faces up. Hazards always do. */
  stone?: boolean;
  /** Cloth the wind moves (a set piece's bunting, banners and lantern strings): each vertex's aSway
   *  (0 held, 1 hanging free) swings it with the wind in the vertex shader, off the shared clock, by
   *  uCloth metres; a geometry without aSway stands still. */
  cloth?: boolean;
  /** The visual lift: the hero's materials (the rider). On Low its painted rim is the frame's strongest
   *  (POSTER_GLSL); nothing else changes. */
  hero?: boolean;
  /** Round 9, Gullhaven's rock (DEEP_CLEAR in LIGHT_GLSL fogged): what stands far under the course's floor, in the sea
   *  under the cliff, keeps the sea's clear air instead of the sky's. */
  deepClear?: boolean;
}

export function makeToonMaterial(opts: ToonOptions = {}): ShaderMaterial {
  const mat = new ShaderMaterial({
    lights: true,
    vertexColors: true,
    alphaToCoverage: !!opts.coverageFade,
    side: opts.doubleSided ? DoubleSide : FrontSide,
    uniforms: {
      ...lightsUniforms(),
      ...shared,
      uTint: { value: opts.tint ?? new Color(1, 1, 1) },
      uCool: { value: opts.coolShade ?? 0.45 },
      uEmissive: { value: opts.emissive ?? new Color(0, 0, 0) },
      uEmissiveStrength: { value: opts.emissiveStrength ?? 0 },
      uSway: { value: opts.sway ?? 0 },
      uRimK: { value: opts.rim ?? 0.3 },
      uCloth: { value: 0.35 },
      uNearFade: { value: new Vector2(...(opts.nearFade ?? [0.9, 3.2])) },
      // (The snow that lies on stone, under the names the stone code reads: shaders built on this one
      // declare uSnowLit themselves.)
      uStoneSnow: shared.uSnowLit,
      uStoneShade: shared.uSnowShade,
    },
    defines: { LAMP_AIR: 1, ...(opts.bob ? { BOB: 1 } : {}), ...(opts.clearFocus ? { CLEAR_FOCUS: 1 } : {}), ...(opts.coverageFade ? { COVERAGE_FADE: 1 } : {}), ...(opts.hazard ? { HAZARD: 1 } : {}), ...(opts.glowMask ? { GLOW_MASK: 1 } : {}), ...(opts.ice ? { ICE: 1 } : {}), ...(opts.aerial ? { AERIAL: 1 } : {}), ...(opts.cloth ? { CLOTH: 1 } : {}), ...(opts.stone || opts.hazard ? { STONE: 1 } : {}), ...(opts.hero ? { HERO: 1 } : {}), ...(opts.deepClear ? { DEEP_CLEAR: 1 } : {}) },
    vertexShader: /* glsl */ `
      ${SHADOW_VERT_PARS}
      #ifdef CLOTH
        attribute float aSway;
        uniform float uCloth;
      #endif
      uniform float uTime;
      uniform float uSway;
      uniform vec2 uNearFade;
      uniform vec3 uFocus;
      uniform float uFocusClear;
      uniform float uResults;
      uniform float uTitleClear;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying vec3 vColor;
      varying float vGlow;
      varying vec4 vClip;
      varying float vLocalY;
      varying float vCull;
      /** Closest distance between segments p1-q1 and p2-q2. */
      float segSeg(vec3 p1, vec3 q1, vec3 p2, vec3 q2) {
        vec3 d1 = q1 - p1;
        vec3 d2 = q2 - p2;
        vec3 r = p1 - p2;
        float a = dot(d1, d1);
        float e = dot(d2, d2);
        float f = dot(d2, r);
        float c = dot(d1, r);
        float b = dot(d1, d2);
        // Every divisor is clamped away from zero (D3D warns on a guarded division too).
        float den = a * e - b * b;
        float s = clamp((b * f - c * e) / max(den, 1e-5), 0.0, 1.0) * step(1e-5, den);
        float t = (b * s + f) / max(e, 1e-5);
        if (t < 0.0) {
          t = 0.0;
          s = clamp(-c / max(a, 1e-5), 0.0, 1.0);
        } else if (t > 1.0) {
          t = 1.0;
          s = clamp((b - c) / max(a, 1e-5), 0.0, 1.0);
        }
        return length(p1 + d1 * s - p2 - d2 * t);
      }
      void main() {
        vColor = color;
        vLocalY = position.y;
        vCull = 0.0;
        #ifdef USE_INSTANCING_COLOR
          vColor *= instanceColor;
        #endif
        vGlow = 0.0;
        #include <beginnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = instanceMatrix[3].xyz;
          float phase = ip.x * 0.37 + ip.z * 0.21;
        #else
          float phase = 0.0;
        #endif
        if (uSway > 0.0) {
          float k = max(transformed.y, 0.0) / 6.0;
          transformed.x += sin(uTime * 1.3 + phase) * uSway * k * k;
          transformed.z += cos(uTime * 1.1 + phase * 1.3) * uSway * 0.6 * k * k;
        }
        #ifdef CLOTH
          if (aSway > 0.0) {
            // A gust runs along a string (its phase by where the vertex stands), and what hangs free
            // swings across the run and lifts a little at each end of its swing.
            vec3 cw = (modelMatrix * vec4(transformed, 1.0)).xyz;
            float cph = cw.x * 0.23 + cw.z * 0.19;
            float g = sin(uTime * 2.1 + cph) * 0.62 + sin(uTime * 3.4 + cph * 1.7 + 1.3) * 0.38;
            transformed.x += g * aSway * uCloth * 0.55;
            transformed.z += g * aSway * uCloth;
            transformed.y += abs(g) * aSway * uCloth * 0.3;
          }
        #endif
        #ifdef BOB
          float a = uTime * 2.2 + phase * 3.0;
          float ca = cos(a);
          float sa = sin(a);
          transformed = vec3(transformed.x * ca - transformed.z * sa, transformed.y + sin(uTime * 3.0 + phase * 5.0) * 0.12, transformed.x * sa + transformed.z * ca);
          objectNormal = vec3(objectNormal.x * ca - objectNormal.z * sa, objectNormal.y, objectNormal.x * sa + objectNormal.z * ca);
          vGlow = 1.0;
          #ifdef USE_INSTANCING
            // Gifts never dither: one passing the lens or sitting in the line of sight to the rider
            // (and, right after a perfect landing, one crowding the rider) shrinks away instead.
            vec3 gc = (modelMatrix * vec4(ip, 1.0)).xyz;
            float keepG = smoothstep(uNearFade.x, uNearFade.y, distance(gc, cameraPosition));
            vec3 segG = uFocus - cameraPosition;
            float segGL = length(segG);
            vec3 segGD = segG / max(segGL, 0.001);
            float alongG = dot(gc - cameraPosition, segGD);
            float offG = length(gc - (cameraPosition + segGD * alongG));
            if (alongG > 0.0 && alongG < segGL - 1.2) keepG = min(keepG, smoothstep(0.8, 2.0, offG));
            #ifdef CLEAR_FOCUS
              // A gift never sits in the rider's silhouette, where it reads as a backpack or a hat:
              // one right by the rider, or near it and overlapping it on screen, shrinks away. Right
              // after a perfect landing and while the results frame the wreck (uFocusClear) every
              // gift within about 3 m goes too.
              float gd = distance(gc, uFocus);
              float crowd = smoothstep(mix(1.0, 2.4, uFocusClear), mix(1.7, 3.4, uFocusClear), gd);
              vec4 rv = viewMatrix * vec4(uFocus, 1.0);
              vec4 gv = viewMatrix * vec4(gc, 1.0);
              if (rv.z < -0.5 && gv.z < -0.3) {
                // The rider's outline on screen (sled, beanie and the streaming scarf: about 0.85 m either
                // side of its middle, a metre up and down) grown by the gift's own size, bob included.
                vec2 reach = vec2(0.85, 1.0) / -rv.z + 0.42 / -gv.z;
                float ov = length((gv.xy / -gv.z - rv.xy / -rv.z) / reach);
                crowd = min(crowd, mix(1.0, smoothstep(1.0, 1.3, ov), 1.0 - smoothstep(7.0, 12.0, gd)));
              }
              keepG = min(keepG, crowd);
            #endif
            // While the results are up, a gift the frame edge would cut in half shrinks away: a half
            // gift at the edge of the hero shot read as a mistake.
            if (uResults > 0.0) {
              vec4 cg = projectionMatrix * viewMatrix * vec4(gc, 1.0);
              if (cg.w > 0.1) {
                vec2 e = abs(cg.xy / cg.w) + vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * 0.5 / cg.w;
                keepG = min(keepG, mix(1.0, smoothstep(1.0, 0.92, max(e.x, e.y)), uResults));
              }
            }
            transformed *= keepG;
          #endif
        #endif
        #if defined(HAZARD) && defined(USE_INSTANCING)
          // While the results frame the wreck, a whole hazard dissolves when its trunk comes within about
          // 1.2 m (plus its own canopy) of the sight line from the lens to the wreck, or within about
          // 4 m of the lens: cutting only the fragments near the line left canopies hanging over the
          // hero shot. The line stops a little short of the wreck, so the tree it hugged stays.
          if (uResults > 0.0) {
            vec3 b0 = (modelMatrix * vec4(ip, 1.0)).xyz;
            float sx = min(length(instanceMatrix[0].xyz), 2.0);
            vec3 b1 = b0 + vec3(0.0, 5.0 * length(instanceMatrix[1].xyz), 0.0);
            vec3 sl = uFocus - cameraPosition;
            float sll = length(sl);
            vec3 a1 = cameraPosition + sl * max(sll - 1.3, 0.0) / max(sll, 0.001);
            float line = segSeg(cameraPosition, a1, b0, b1) - sx * 1.1;
            float lens = segSeg(cameraPosition, cameraPosition, b0, b1) - sx * 0.8;
            vCull = max(1.0 - smoothstep(0.9, 1.3, line), 1.0 - smoothstep(3.6, 4.4, lens));
          }
          // The title reel's hero keeps a clean silhouette: a hazard standing right behind it on screen,
          // within about 20 m of it, dissolves whole (a dark log behind the rider merged with the coat
          // and muddied the key art).
          if (uTitleClear > 0.0) {
            vec3 t0 = (modelMatrix * vec4(ip, 1.0)).xyz;
            vec4 rv = viewMatrix * vec4(uFocus, 1.0);
            vec4 bv = viewMatrix * vec4(t0 + vec3(0.0, 0.5, 0.0), 1.0);
            float back = rv.z - bv.z;
            if (rv.z < -0.5 && back > -0.5 && back < 25.0) {
              // Its offset from the hero on screen, in metres at the hero's depth; a log's length lives in
              // its x scale.
              vec2 off = (bv.xy / -bv.z - rv.xy / -rv.z) * -rv.z;
              float hl = min(length(instanceMatrix[0].xyz), 8.0) * 0.5 * (rv.z / bv.z);
              float ov = length(off / vec2(1.5 + hl, 1.4 + hl * 0.4));
              vCull = max(vCull, (1.0 - smoothstep(0.9, 1.25, ov)) * (1.0 - smoothstep(18.0, 25.0, back)));
            }
          }
        #endif
        #include <project_vertex>
        vClip = gl_Position;
        #include <worldpos_vertex>
        #include <shadowmap_vertex>
        vec4 wp4 = vec4(transformed, 1.0);
        vec3 nrm = objectNormal;
        #ifdef USE_INSTANCING
          wp4 = instanceMatrix * wp4;
          nrm = mat3(instanceMatrix) * nrm;
        #endif
        wp4 = modelMatrix * wp4;
        vWorldPos = wp4.xyz;
        vNormalW = normalize(mat3(modelMatrix) * nrm);
      }
    `,
    fragmentShader: /* glsl */ `
      ${SHADOW_FRAG_PARS}
      ${LIGHT_GLSL}
      uniform vec3 uTint;
      uniform float uSway;
      uniform float uRimK;
      uniform vec3 uFocus;
      uniform vec2 uNearFade;
      uniform float uCool;
      uniform vec3 uEmissive;
      uniform float uEmissiveStrength;
      uniform float uHazardDim;
      uniform float uResults;
      uniform float uTitleClear;
      uniform float uGiftGlow;
      uniform float uShadowK;
      uniform float uHazardFog;
      uniform float uDayK;
      uniform vec3 uStoneSnow;
      uniform vec3 uStoneShade;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying vec3 vColor;
      varying float vGlow;
      varying vec4 vClip;
      varying float vLocalY;
      varying float vCull;
      ${POSTER_GLSL}
      void main() {
        vec3 n = normalize(vNormalW);
        vec3 v = normalize(cameraPosition - vWorldPos);
        // (Taken here, outside any branch, where derivatives are valid.)
        float fwy = fwidth(vWorldPos.y) + fwidth(vWorldPos.x) * 0.15;
        float shadow = 1.0;
        #ifdef USE_SHADOWMAP
          shadow = mix(1.0, getShadowMask(), uShadowK);
        #endif
        // (The far shadows past the shadow map's reach, and the terrain's own: what stands in a shaded valley is
        // in its shade. farshadow.ts.)
        shadow = farShadow(vWorldPos, shadow);
        float keep = 1.0;
        #ifndef BOB
          // Props near the camera, or in the line of sight to the rider, dissolve instead of blocking it.
          float dCam = length(cameraPosition - vWorldPos);
          vec3 seg = uFocus - cameraPosition;
          float segL = length(seg);
          vec3 segD = seg / max(segL, 0.001);
          float along = dot(vWorldPos - cameraPosition, segD);
          float los = 1.0;
          if (along > 0.0 && along < segL - 0.8) los = smoothstep(0.7, 2.2, length(vWorldPos - (cameraPosition + segD * along)));
          keep = min(smoothstep(uNearFade.x, uNearFade.y, dCam), los);
          #ifdef HAZARD
            // While the results frame the wreck, hazards within about 3 m of the lens dissolve (gone by
            // 3.2 m, solid from 4.8 m): a pine right by the lens filled the top of the hero shot with
            // dark branch polygons that read as near-plane clipping. The trees behind the wreck stay.
            keep = min(keep, smoothstep(uNearFade.x + 1.4 * uResults, uNearFade.y + 1.2 * uResults, dCam));
            // A big hazard hugging the side of the frame within a few metres of the lens (a serac slab
            // you are passing) dissolves too, but only beside or behind the rider: ahead of it, it is
            // still a threat and stays solid.
            vec3 fwdV = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
            float rd = dot(uFocus - cameraPosition, fwdV);
            float side = smoothstep(0.6, 0.9, abs(vClip.x / max(vClip.w, 0.001))) * smoothstep(rd + 2.5, rd + 0.5, dot(vWorldPos - cameraPosition, fwdV));
            keep = min(keep, mix(1.0, smoothstep(3.0, 7.0, dCam), side));
            keep = min(keep, 1.0 - vCull * max(uResults, uTitleClear));
          #endif
          #ifdef COVERAGE_FADE
            // (Through the same middle of the fade as the dither below: across the whole of it, a spire or a
            // stone the lens passed on a wall ride hung over the rider for metres as milky glass, which the
            // reconstruction held as a see-through slab, ART.md 12. Solid, then gone, with a soft edge.)
            keep = smoothstep(0.42, 0.58, keep);
            if (keep < 0.02) discard;
          #else
            if (keep < 1.0) {
              // Interleaved gradient noise: a fine, unstructured per-pixel dither (an ordered 4x4 grid
              // reads as a coarse screen door on a big prop at the frame edge). Only the middle of the
              // fade is dithered (keep 0.42 to 0.58): a pine hugging the frame's edge spent a whole
              // metre or more half stippled, and every still that caught it read as a broken render
              // (the review loop, three passes running). Now a prop is solid, then gone within a
              // few centimetres of travel.
              // (It moves each frame while the temporal reconstruction runs, which rebuilds it into a fade.)
              float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uNoiseFrame * 5.588238, vec2(0.06711056, 0.00583715))));
              // (Round 8, the review loop: a crowd's heads and a standing stone caught in the band still read as
              // stipple at the lens; the band is a third as wide.)
              if (ign >= (keep - 0.475) / 0.05) discard;
            }
            keep = 1.0;
          #endif
        #endif
        vec3 base = vColor * uTint;
        float stoneK = 0.0;
        float ledgeK = 0.0;
        #if defined(STONE) && !defined(ICE)
          if (uSway <= 0.0) {
            // Round 7: rock is painted, whatever its form (ART.md 15, rule 3). What is stone-coloured
            // (a dull, mid to dark colour: the mountain's rock, basalt, masonry) carries strata: beds about
            // a metre thick, dipping a little and wandering, each in one of three values, a dark parting
            // under each, and a line of snow lying along the top of some. What faces up holds snow
            // (below). In world space, so it holds still on a prop and runs through a formation.
            float hiS = max(base.r, max(base.g, base.b));
            float loS = min(base.r, min(base.g, base.b));
            stoneK = (1.0 - smoothstep(0.5, 0.68, (hiS - loS) / max(hiS, 0.001))) * smoothstep(0.004, 0.014, hiS) * (1.0 - smoothstep(0.4, 0.58, loS));
            if (stoneK > 0.01) {
              const float BED = 1.15;
              float wy = vWorldPos.y + vWorldPos.x * 0.11 + vWorldPos.z * 0.06 + 0.32 * sin(vWorldPos.x * 0.29 + vWorldPos.z * 0.21);
              float bq = wy / BED;
              float bi = floor(bq);
              float bf = bq - bi;
              float bh = hash13(vec3(bi, floor((vWorldPos.x + vWorldPos.z * 0.7) * 0.09 + bi * 0.37), 5.0));
              float fineS = stoneK * (1.0 - smoothstep(0.3, 0.8, fwy / BED));
              float tone = bh < 0.34 ? 0.76 : bh < 0.67 ? 1.0 : 1.24;
              float parting = 1.0 - smoothstep(0.0, 0.07 + fwy / BED, bf);
              base *= mix(1.0, tone * (1.0 - 0.35 * parting), fineS);
              ledgeK = fineS * step(0.45, fract(bh * 7.31)) * smoothstep(0.84 - fwy / BED, 0.9, bf);
            }
          }
        #endif
        vec3 shade = mix(base * 0.42, uShadeTint * (0.35 + 0.4 * dot(base, vec3(0.33))), uCool);
        // Snow caps and drifts (near-white parts) take only a trace of a low sun's colour by day, like
        // the snow they sit in (decision 47): under Glass Ice's gold sun a serac's drift read as a tan slab.
        vec3 sunN = uSunColor / max(max(uSunColor.r, uSunColor.g), max(uSunColor.b, 0.001));
        float whiteK = smoothstep(0.78, 0.92, min(base.r, min(base.g, base.b))) * uDayK;
        vec3 litBase = mix(base, base * mix(vec3(1.0), sunN, 0.15) / max(uSunColor, vec3(0.05)), whiteK);
        vec3 col = toonLightK(litBase, shade, n, v, shadow, uRimK);
        #if defined(STONE) && !defined(ICE)
          if (stoneK > 0.01) {
            // Snow lies on what faces up and along a ledge, lit as the snow round it is.
            float tS = smoothstep(-0.12, 0.42, dot(n, uSunDir)) * mix(0.18, 1.0, shadow);
            vec3 snowC = mix(mix(uStoneShade, uShadeTint, 0.3), uStoneSnow * mix(uSunColor, vec3(1.0), 0.6 * uDayK) * 0.9, tS);
            float lie = max(smoothstep(0.52, 0.74, n.y) * stoneK, ledgeK * smoothstep(-0.35, 0.2, n.y));
            col = mix(col, snowC, lie * 0.92);
          }
        #endif
        vec3 L = vec3(0.0);
        if (uLocalProps > 0.0) {
          L = localLight(vWorldPos, n, uLocalProps);
          #ifdef HAZARD
            // A hazard takes a lamp on its edge and little on its face: lit, it is still the dark, hard
            // shape in the street (ART.md 1), now with a hot edge where the light finds it.
            float frL = 1.0 - clamp(dot(n, v), 0.0, 1.0);
            col += (base * 0.3 + 0.03) * L * (0.35 + 1.5 * frL * frL);
          #else
            // (A small floor on the base keeps the light visible on the ink-navy coat.)
            col += (base * 0.9 + 0.05) * L;
          #endif
        }
        #ifdef ICE
          // Translucent ice, still a hard faceted hazard but never mint: deep blue at the foot rising to
          // white-cyan at the tips, lit by only a trace of the low sun's hue (gold over blue turned the
          // spires teal-green), with a faint inner glow where light passes through. The snow parts stay
          // snow. The rims go on after the hazard dim, below.
          float iceK = 1.0 - smoothstep(0.72, 0.88, min(base.r, min(base.g, base.b)));
          float tipK = smoothstep(0.3, 4.6, vLocalY);
          float fr = 1.0 - clamp(dot(n, v), 0.0, 1.0);
          // In low visibility (uHazardFog under 1) the tips whiten less, so the spire stays a dark shape.
          vec3 body = mix(base, vec3(0.78, 0.94, 1.0), tipK * 0.4 * uHazardFog) * 0.92;
          vec3 iceShade = mix(base * 0.4, uShadeTint * 0.45, 0.5) * vec3(0.85, 0.92, 1.12);
          float iceT = smoothstep(-0.12, 0.42, dot(n, uSunDir)) * mix(0.25, 1.0, shadow);
          vec3 iceCol = mix(iceShade, body * mix(vec3(1.0), sunN, 0.3), iceT) + uHemi * 0.06;
          iceCol += vec3(0.3, 0.7, 1.0) * 0.1 * (0.35 + 0.65 * tipK) * (1.0 - fr);
          // Round 7, ice with depth: looking square into a face you see into its darker heart, and the
          // skin pales toward the edges; pale cracks run through it on two sets of planes, some of them;
          // bubbles hang in it. All in world space, so a serac keeps its own.
          float heart = (1.0 - fr) * (1.0 - fr);
          iceCol *= mix(vec3(1.0), vec3(0.42, 0.56, 0.82), heart * 0.6);
          iceCol = mix(iceCol, vec3(0.8, 0.94, 1.0) * (0.45 + 0.55 * iceT), smoothstep(0.55, 0.95, fr) * 0.3);
          float fineI = 1.0 - smoothstep(0.02, 0.09, fwy);
          if (fineI > 0.0) {
            float c1 = dot(vWorldPos, vec3(0.83, 0.31, 0.47)) + 0.25 * sin(vWorldPos.y * 1.3);
            float c2 = dot(vWorldPos, vec3(-0.42, 0.27, 0.86)) * 0.7 + 0.2 * sin(vWorldPos.x * 1.1);
            float k1 = step(0.55, hash13(vec3(floor(c1), 3.0, 7.0))) * (1.0 - smoothstep(0.012, 0.03 + fwy, abs(fract(c1) - 0.5)));
            float k2 = step(0.6, hash13(vec3(floor(c2), 5.0, 1.0))) * (1.0 - smoothstep(0.012, 0.03 + fwy, abs(fract(c2) - 0.5)));
            iceCol = mix(iceCol, vec3(0.82, 0.95, 1.0) * (0.5 + 0.5 * iceT), max(k1, k2) * 0.55 * fineI);
            vec3 bg = vWorldPos * 2.6;
            vec3 bc = floor(bg);
            float bhh = hash13(bc + 4.0);
            if (bhh > 0.9) {
              float bd = length(fract(bg) - 0.5 - (vec3(hash13(bc + 1.0), hash13(bc + 2.0), hash13(bc + 3.0)) - 0.5) * 0.5);
              iceCol = mix(iceCol, vec3(0.86, 0.96, 1.0) * (0.55 + 0.45 * iceT), (1.0 - smoothstep(0.1, 0.2, bd)) * 0.45 * fineI * heart);
            }
          }
          // The visual lift (LIFT_GLSL): the key comes through the ice seen against it, a cold cyan-white
          // gathering at its thin edges and tips, never mint; a rib's face keeps its shade plane.
          // (Held to half the step from this face to the ice lit: a thin or far member is all rim on screen,
          // and lit through whole it lost its cobalt core and its plane, the second critic.)
          float trI = liftThrough(n, v, fr * fr) * 0.8;
          vec3 iceLit = body * mix(vec3(1.0), sunN, 0.3);
          vec3 iceGlow = vec3(0.35, 0.74, 1.0) * mix(uSunColor, vec3(1.0), 0.5) * trI * (0.35 + 0.65 * tipK) * uHazardFog;
          iceCol += min(iceGlow, max(iceLit - iceCol, vec3(0.0)) * 0.5);
          #ifndef HAZARD
            // Round 7's review: ice built over the run (Frostfang's cavern and spans) goes down with the
            // hazards in a place darker than the night (only the Ice Cavern sets them under 0.75), so the
            // vault is the dark of the frame; the lanterns and the dawn at the mouth light it where they
            // reach, as they light everything else.
            float caveK = clamp(uHazardDim / 0.75, 0.0, 1.0);
            iceCol = iceCol * (caveK * caveK * caveK) + (base * 0.8 + 0.03) * L;
          #endif
          col = mix(col, iceCol, iceK);
        #endif
        #ifdef GLOW_MASK
          float hiC = max(base.r, max(base.g, base.b));
          float loC = min(base.r, min(base.g, base.b));
          col += uEmissive * uEmissiveStrength * smoothstep(0.85, 0.95, hiC) * smoothstep(0.3, 0.45, (hiC - loC) / max(hiC, 0.001));
        #else
          col += uEmissive * uEmissiveStrength;
        #endif
        col += base * vGlow * 0.18;
        #ifdef BOB
          // Low visibility (Blizzard): gifts glow marigold from within, brightest on the sun side.
          col += vec3(1.0, 0.62, 0.16) * uGiftGlow * (0.3 + 0.3 * max(dot(n, uSunDir), 0.0));
        #endif
        #ifdef HAZARD
          col *= uHazardDim;
          if (uSway > 0.0 && uLeaf > 0.0) {
            // A canopy glows with the light behind it (Sakura's blossom is the light: ART.md 15): most
            // looking toward the sun, where the light comes through the petals, a little everywhere. The
            // pale parts (snow on the boughs) and the dark underside stay as they are.
            float back = pow(max(dot(-v, uSunDir), 0.0), 2.0);
            float petal = smoothstep(0.25, 0.6, max(base.r, max(base.g, base.b))) * (1.0 - smoothstep(0.8, 0.95, min(base.r, min(base.g, base.b))));
            // The light comes through where the canopy is thin, toward its edges as seen: the heart of a
            // tree against the sun stays a deep rose and its outline glows (lit evenly, it read as one flat pink).
            float thin = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 1.5);
            col += base * mix(vec3(1.0), uSunColor, 0.5) * (uLeaf * petal * (0.14 + 0.9 * back * (0.3 + 0.7 * thin)) * (0.5 + 0.5 * n.y));
            // The sun's own edge on the canopy: a hot peach-white rim on the faces turned to it and round
            // the outline against it, so a tree has a lit rim and a rose heart, not one pink.
            float rimL = thin * thin * max(smoothstep(-0.1, 0.7, dot(n, uSunDir)), back);
            col += mix(uSunColor, vec3(1.0, 0.86, 0.8), 0.5) * (uLeaf * petal * rimL * 0.85);
          }
          if (uSway > 0.0) {
            // The visual lift (LIFT_GLSL): the key comes through a canopy seen against it, every kind of
            // foliage, gathering at its rim. In the leaf's own colour, so dark needles glow only a little at
            // their tips and stay the hard dark shape (ART.md 1), while blossom (uLeaf) is lit through like
            // paper at its edges in its own pink (toward the petals' #FFC9DA, never warmer: a sun-warmed
            // glow slid the orchid toward the grudge's rose). What faces down keeps most of its shade, so a
            // canopy keeps its underside a step under its lit facets, and a canopy right at the lens takes
            // little (near, the glow flattened it to one shape). Snow on the boughs takes none.
            float thinT = 1.0 - abs(dot(n, v));
            float trL = liftThrough(n, v, thinT * thinT);
            if (trL > 0.0) {
              float snowB = smoothstep(0.7, 0.88, min(base.r, min(base.g, base.b)));
              float hiL = max(base.r, max(base.g, base.b));
              float bloomK = smoothstep(0.25, 0.6, hiL) * min(uLeaf, 1.0);
              vec3 petalC = mix(base / max(hiL, 0.001), vec3(1.0, 0.584, 0.701), 0.4) * mix(0.75, 0.95, thinT);
              vec3 through = mix(base * 0.9 * mix(uSunColor, vec3(1.0), 0.5), petalC, bloomK);
              float keepUnder = 0.3 + 0.7 * smoothstep(-0.55, 0.45, n.y);
              float nearL = smoothstep(7.0, 18.0, length(cameraPosition - vWorldPos));
              // (Blossom only at its rim, where a canopy is thin on screen: wider in, its shade facets warmed
              // and the canopy lost a fifth of its value range, the second critic.)
              float rimB = mix(1.0, smoothstep(0.35, 0.8, thinT), bloomK);
              col += through * trL * (1.0 - snowB) * mix(0.55, 1.15, bloomK) * rimB * keepUnder * mix(0.35, 1.0, nearL) * uHazardDim;
            }
          }
          // Contact occlusion: a hazard darkens and cools toward where it stands in the snow (its foot,
          // the snow heaped round it), so a tree or a rock sits in the slope instead of on it.
          col *= mix(vec3(0.6, 0.66, 0.84), vec3(1.0), smoothstep(-0.25, 0.95, vLocalY));
          #ifdef ICE
            // A bright fresnel rim, pale cyan away from the sun and pale gold on the sun side (the warm
            // rim on cold ice), and a glassy glint, kept bright over the hazard dim.
            float sunSide = smoothstep(-0.1, 0.6, dot(normalize(n.xz + vec2(0.0001, 0.0)), normalize(uSunDir.xz + vec2(0.0001, 0.0))));
            vec3 rimC = mix(vec3(0.72, 0.93, 1.0), mix(uRim, vec3(1.0, 0.86, 0.6), 0.4), sunSide);
            col += rimC * pow(fr, 2.2) * 0.55 * iceK * (0.35 + 0.65 * uHazardFog);
            col += uSunColor * pow(max(dot(reflect(-v, n), uSunDir), 0.0), 20.0) * 0.45 * iceK * shadow;
          #endif
          if (uLantern > 0.0) {
            // A cool moon rim instead of the lantern's amber: the silhouette stays dark and hard.
            float fr2 = 1.0 - clamp(dot(n, v), 0.0, 1.0);
            col += uRim * fr2 * fr2 * 0.4 * uLantern * (0.5 + 0.5 * smoothstep(-0.3, 0.4, dot(n, uSunDir)));
          }
        #else
          col = lanternLight(col, base, vWorldPos, n);
        #endif
        // Low's poster: the painted rim (POSTER_GLSL; the identity on every other tier).
        #ifdef HERO
          col = posterRim(col, base, n, v, shadow, uRimK, 1.0);
        #else
          col = posterRim(col, base, n, v, shadow, uRimK, 0.0);
        #endif
        #ifdef BOB
          // A glowing gift cuts through the fog it would otherwise sink into.
          col = mix(fogged(col, vWorldPos), col, 0.8 * uGiftGlow);
        #elif defined(HAZARD)
          // In low visibility (uHazardFog under 1) the fog takes less of a hazard: dangers stay dark,
          // hard silhouettes in the murk instead of sinking to the value of the shaded snow.
          float dH = length(vWorldPos - cameraPosition);
          // The low mist veils a hazard's foot less than the snow round it (its body stands clear).
          col = mix(col, uMistColor, mistAt(vWorldPos, dH) * 0.7 * uHazardFog);
          vec3 dirH = (vWorldPos - cameraPosition) / max(dH, 0.001);
          col = mix(col, fogColor(dirH, dH), fogAmount(vWorldPos, dH) * uHazardFog);
          #ifdef AERIAL
            // The far forest rows lift into the fog colour well before the fog proper starts, so row
            // stands behind row in paler steps; the treeline wall and the run's own hazards stay dark.
            col = mix(col, fogColor(dirH, dH), smoothstep(22.0, 150.0, dH) * 0.45 * uHazardFog);
          #endif
        #else
          col = fogged(col, vWorldPos);
        #endif
        // With alpha to coverage, alpha is how many MSAA samples this fragment covers.
        gl_FragColor = vec4(col, keep);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  return mat;
}

/** GLSL shared by the ghost body, wisp, aura and shadow: how bright the mood's snow is (0 = night,
 *  1 = day), how hard ghosts blaze (Blizzard passes uGlow 3; the clear-sky baseline is 1.25), the kind
 *  colour pushed a little past itself in saturation so mint never drifts toward cream on warm snow,
 *  and how a spirit dissolves from the shoulders down into its wisp (`h` is the height in the rider
 *  model, 0 at the runners, about 0.85 at the shoulders and 1.1 at the head; far ghosts, a few pixels
 *  tall, keep more of their lower half so they still read as riders). `climb` (0 to 1) raises the
 *  dissolve from the hips to the shoulders: a ghost grown big on screen or near the lens is a glass
 *  head and shoulders over its wisp, never a hollow outline of a whole body. */
export const GHOST_MOOD_GLSL = /* glsl */ `
float ghostDay(vec3 snowLit) {
  return smoothstep(0.25, 0.65, dot(snowLit, vec3(0.2126, 0.7152, 0.0722)));
}
float ghostBlaze(float glow) {
  return clamp((glow - 1.4) / 0.8, 0.0, 1.0);
}
vec3 ghostSat(vec3 c) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return max(mix(vec3(l), c, 1.25), vec3(0.0));
}
float ghostRise(float h, float farK, float climb) {
  return mix(smoothstep(mix(0.12, 0.66, climb), mix(0.86, 1.12, climb), h), 1.0, 0.45 * farK * (1.0 - climb));
}
// Smooth 2D value noise in 0..1 (arithmetic only: no texture reads).
float ghostHash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}
float ghostNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(ghostHash(i), ghostHash(i + vec2(1.0, 0.0)), f.x), mix(ghostHash(i + vec2(0.0, 1.0)), ghostHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

/** Contract C10: every ghost layer draws only where the stencil is not 1 (the rider's own pixels,
 *  which the rider's materials mark), and never changes the buffer. So no ghost covers or tints the
 *  rider, whether it rides beside, behind or in front of it. */
export function ghostStencil(m: Material): void {
  m.stencilWrite = true;
  m.stencilWriteMask = 0;
  m.stencilFunc = NotEqualStencilFunc;
  m.stencilRef = 1;
  // (Only the rider's bit: the scarf writes 3, its own bit as well, which Spirit Flow's flame reads. Round 8.)
  m.stencilFuncMask = 1;
}

/** Spectral ghosts (ART.md section 6): one glass silhouette per rider (GhostVisuals draws a depth
 *  prepass first, so only the front-most surface shades). The body is the kind colour itself, never a
 *  tint over the snow: deep teal (amber, crimson) at the runners rising to saturated mint at the head,
 *  a clear core inside a crisp, bright fresnel rim (dense enough by day that warm snow cannot bleach
 *  it to cream), and drawn nowhere on the rider's own pixels (contract C10, ghostStencil). At night
 *  the body glows instead, and in Blizzard (uGlow > 1.4) the rim's outer lip runs hot enough to bloom
 *  and the fog barely touches them, so ghosts blaze through the white. uMood (night, dusk and
 *  whiteout moods) lifts the glow further, so a ghost ahead still reads as a light in the dark.
 *  A ghost is a spirit, not a statue: head and shoulders are solid glass, and from the chest down it
 *  dissolves into its wisp (the sled is only a faint outline), so a pack of near ghosts never reads
 *  as a wall of jade. One treatment in every fade: the rim stays in the kind colour and the inside
 *  stays tinted glass (never thinned toward white or cream), and a ghost never hollows into an
 *  outline. uFade fades a crashing ghost down to its rim (the body goes first). uBody is how small
 *  the ghost still is on screen: as it grows the dissolve climbs from the hips to the shoulders and
 *  its fill thins only to about 75% (its rim to 60%), so a big ghost is a glass head and shoulders over its wisp (two
 *  hollow outlines round the rider's head read as wireframes). uNear thins fill, rim and lip together
 *  (to about half the fill and a quarter of the rim) close to the lens, so a near ghost is a faint tinted veil, neither milky fog
 *  nor a hollow outline. uDim dims the one further back where two ghosts
 *  overlap on screen, so they never tangle into one shape. uLens fades all of it evenly, rim
 *  included: sitting on top of the rider (the shared start line) and right at the lens.
 *  `glass` 1 is your own best in gold-white glass: a pale gold inside, lit a little from within,
 *  inside a warm amber rim. The output is premultiplied: alpha is how much of the scene a ghost covers. */
export function makeGhostMaterial(color: Color, glass = 0): ShaderMaterial {
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    premultipliedAlpha: true,
    uniforms: {
      uColor: { value: color.clone() },
      uTime: shared.uTime,
      uFade: { value: 1 },
      uBody: { value: 1 },
      uLens: { value: 1 },
      uNear: { value: 1 },
      uDim: { value: 1 },
      uMood: { value: 0 },
      uFog: shared.uFog,
      uFogNear: shared.uFogNear,
      uFogFar: shared.uFogFar,
      uSunDir: shared.uSunDir,
      uSnowLit: shared.uSnowLit,
      uLiftK: shared.uLiftK,
      uGlow: { value: 1 },
      uGlass: { value: glass },
      // (The far shadows: a ghost far down a shaded valley is in its shade. farshadow.ts.)
      ...farUniforms,
    },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vWorldPos;
      varying float vH;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        vH = position.y;
        // Same expression as the depth prepass, so the front surface always passes LEQUAL.
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uFade;
      uniform float uBody;
      uniform float uLens;
      uniform float uNear;
      uniform float uDim;
      uniform float uMood;
      uniform float uGlow;
      uniform float uGlass;
      uniform vec3 uFog;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec3 uSunDir;
      uniform vec3 uSnowLit;
      uniform vec4 uLiftK;
      varying vec3 vN;
      varying vec3 vWorldPos;
      varying float vH;
      ${GHOST_MOOD_GLSL}
      ${FAR_GLSL}
      void main() {
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vWorldPos);
        float fres = 1.0 - abs(dot(n, v));
        float day = ghostDay(uSnowLit);
        float blaze = ghostBlaze(uGlow);
        // Whiteout, night and dusk: a ghost is a light, so one riding ahead never drops out of view.
        float glowK = max(blaze, uMood);
        float d = length(cameraPosition - vWorldPos);
        // Far ghosts are only a few pixels tall: widen the rim and fill the body so they stay solid.
        float farK = smoothstep(14.0, 45.0, d);
        // A crisp fresnel edge round a tinted core, so two ghosts overlapping on screen read as two
        // glass bodies (the one behind shows its edge through the one in front) instead of one milky
        // blob.
        float band = smoothstep(0.58 - 0.18 * farK, 0.88 - 0.3 * farK, fres);
        float lip = smoothstep(0.78, 0.97, fres);
        // Solid glass at the head and shoulders, dissolving from the chest down into the wisp; as the
        // ghost grows on screen or nears the lens the dissolve climbs toward the shoulders.
        float rise = ghostRise(vH, farK, 1.0 - min(uBody, uNear));
        // By day a darker band just inside the rim holds the silhouette against bright snow and sky.
        float inner = smoothstep(0.3, 0.56, fres) * (1.0 - band) * day;
        vec3 kc = ghostSat(uColor);
        // A power of the linear colour deepens it: mint to teal, gold to amber, rose to crimson.
        vec3 deep = kc * kc * 0.38;
        vec3 mid = kc * 0.66;
        float sunK = 0.5 + 0.5 * dot(n, uSunDir);
        // Light gathers in the head and shoulders like a lantern glass, deep teal where it dissolves.
        float up = smoothstep(0.3, 1.35, vH);
        vec3 face = mix(deep, mid, up * mix(1.0, 0.65 + 0.35 * sunK, day));
        // The grade and tone curve pull a mid-value fill toward grey-green; push it back to the hue.
        face = max(mix(vec3(dot(face, vec3(0.2126, 0.7152, 0.0722))), face, 1.3), vec3(0.0));
        // At night the body is its own light; in a whiteout it lifts so the hue reads through the grey.
        face *= mix(1.45, 1.0 + 0.3 * blaze, day) * (1.0 + 0.4 * uMood);
        // Gold-white glass: amber low down rising to a pale gold at the head, still gold (a white mix
        // read as a cream ghost), a little brighter at night where it is its own light.
        face = mix(face, mix(mix(kc * kc * 0.5, kc * 0.9, up), vec3(1.0), 0.12) * mix(1.25, 1.0, day), uGlass);
        // Thinned near the lens over bright snow, a mid-value fill only greyed the snow (a pale
        // grey-green veil read as milk): there the glass turns to the purest kind colour, so even a
        // thin veil tints what is behind it like coloured glass.
        // The same holds for every fade (the lens, a pass beat, one riding at your side): over a
        // sunset a thinned mid-value fill took on the sky's peach. The thinner the glass, the deeper
        // and purer its tint, so a faint ghost colours what is behind it like stained glass.
        float thin = 1.0 - min(uLens, uNear);
        face = mix(face, ghostSat(ghostSat(kc)) * mix(0.92, 0.62, thin), thin * 0.8 * day);
        // Down the course by day the body is a dark shape, not a lit one (DECISIONS 530): at that size nearly all of it is
        // rim, and a pale glow on pale snow was a smudge with no rider in it.
        float farDay = smoothstep(9.0, 26.0, d) * day;
        vec3 shade = mix(kc * kc * 0.17, mid * 0.55, uGlass);
        face = mix(face, shade * mix(1.0, 2.0, up * sunK), 0.85 * farDay);
        face = mix(face, deep * 0.85, inner * 0.5);
        // A crashing ghost drops its body first and keeps its rim, in a deeper, saturated tone by day.
        float faint = 1.0 - uFade;
        vec3 rim = mix(kc * mix(1.3, 1.08, day), kc * 0.78, faint * day);
        // The gold glass's edge runs warm (toward amber) by day, so it reads as gold, not lemon.
        rim = mix(rim, kc * vec3(1.0, 0.82, 0.55) * mix(1.25, 1.0, day), uGlass);
        // The outer lip: a brighter line in the kind colour, only a breath of white in it (a near-white
        // lip read as chalk outlines on bright snow). Glowing it runs hot, so the bloom wraps each
        // ghost in a mint halo instead of a white one.
        vec3 lipCol = mix(kc, vec3(1.0), 0.12 * (1.0 - glowK)) * (1.25 + 2.4 * blaze + 0.9 * uMood);
        // The lip dims with the dissolve too: a blazing edge on every sled slat drew a neon wireframe.
        // Near the lens the lip goes with the rest, or a passing ghost hangs in the sky as a bright
        // wireframe bubble.
        rim = mix(rim, lipCol * mix(0.35, 1.0, rise), lip * mix(0.6, 0.9, glowK) * mix(0.3, 1.0, uNear) * mix(0.6, 1.0, uBody));
        rim = mix(rim, shade * 1.3, 0.9 * farDay * (1.0 - 0.45 * lip));
        // Spectral shimmer: soft bright bands drift up the body, over a gentle 6 Hz flicker.
        float wave = sin(vWorldPos.y * 9.0 - uTime * 4.5);
        float shimmer = 0.92 + 0.08 * wave;
        float flicker = 0.95 + 0.05 * sin(uTime * 37.7 + vWorldPos.y * 5.0);
        vec3 col = mix(face, rim, max(band, smoothstep(0.55, 1.0, wave) * 0.18));
        // A glassy glint where the sun catches the body. In the far shadows (a ridge's, a forest's) the glass loses
        // its glint and a step of its face by day; its rim and its glow at night are its own.
        float farLit = farShadow(vWorldPos, 1.0);
        col *= mix(1.0, mix(0.78, 1.0, farLit), day);
        float glint = pow(max(dot(reflect(-v, n), uSunDir), 0.0), 18.0) * farLit;
        col += kc * glint * 0.5 * day;
        // The visual lift (LIFT_GLSL): by day the key comes through the glass seen against it, a glow in the
        // kind colour gathering toward the outline, so a ghost ahead in a low sun reads lit from behind.
        float backG = clamp(dot(v, -normalize(uSunDir + n * 0.45)), 0.0, 1.0);
        col += kc * (backG * backG * backG * fres * uLiftK.z * 0.4 * day);
        // The core: tinted glass you can see the snow (and another ghost's edge) through, densest
        // toward its rim and on the inner edge band, at least about a third of the scene covered by
        // day; glassier at night, where it glows instead. It never hollows: a ghost growing on screen
        // keeps 75% of its fill and loses its lower body instead; only near the lens does it thin hard.
        float fill = mix(mix(mix(0.48, 0.66, day), mix(0.44, 0.6, day), uGlass), 0.95, farDay);
        float body = fill * mix(0.8, 1.0, smoothstep(0.05, 0.45, fres)) * (1.0 + 0.3 * inner) * shimmer * mix(0.75, 1.0, uBody) * mix(0.45, 1.0, uNear) * uFade * uFade * rise;
        // The rim dissolves with the body, keeping only a trace of the sled (the lower body writes no
        // depth, so each slat would draw its own outline); near the lens it thins as hard as the fill
        // (holding half, it left passing ghosts as hollow outline bubbles hanging in the sky).
        // A big ghost's rim thins with its fill too, keeping a small ghost's balance of edge to glass.
        float rimA = pow(uFade, 0.7) * mix(0.03, 1.0, rise) * mix(0.22, 1.0, uNear) * mix(0.6, 1.0, uBody);
        // The one further back of an overlapping pair keeps its tint but sinks into shadow: its rim
        // fades most and its glass darkens (thinned evenly it read as a grey ghost behind a mint one).
        float a = mix(body * mix(0.8, 1.0, uDim), rimA * uDim, max(band, farK * 0.6)) * flicker;
        col *= mix(0.62, 1.0, uDim);
        // Glowing ghosts all but ignore the fog: they are what guides you through the white or the dark.
        float fogF = smoothstep(uFogNear, uFogFar * 1.4, d) * (1.0 - 0.92 * glowK);
        // Distance thins a ghost rather than tinting it: half the sunset fog's peach read as a milky ghost.
        col = mix(col, uFog, fogF * 0.2);
        // Only a surface right at the lens dissolves: the ghost layer already fades one that would
        // fill the screen, and a wider fade here thinned ghosts riding beside you to hairlines.
        a *= (1.0 - fogF * 0.6) * smoothstep(0.5, 1.6, d) * uLens;
        // Additive core: night ghosts emit light of their own, the gold glass a little by day too, and
        // in the glowing moods every ghost does. Kept low by day: added over bright snow it bleached
        // the glass toward cream.
        vec3 core = kc * ((1.0 - day) * 0.2 + uGlass * uFade * mix(0.4, 0.12, day) + 0.35 * uMood) * (1.0 - 0.6 * band) * (1.0 - 0.8 * farDay) * a;
        // At night the glass covers a little less and glows instead, but still more than half, so a
        // ghost over a lit patch (the lantern's pool) stays its own colour rather than a pale blend.
        float cover = a * mix(0.72, 1.0, day);
        vec3 c = linearToOutputTexel(vec4(col, 1.0)).rgb * a + linearToOutputTexel(vec4(core, 1.0)).rgb;
        gl_FragColor = vec4(c, cover);
      }
    `,
  });
  ghostStencil(m);
  return m;
}
