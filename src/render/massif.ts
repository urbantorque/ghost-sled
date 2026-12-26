import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, Object3D, PlaneGeometry, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three';
import { HeroPeak, Palette } from './palette';
import { shared } from './materials';
import { lowCut } from './lowcuts';

// The mountain panorama: three ranges of real, lit, faceted peaks round the horizon, each biome's
// hero mountain, and a sea of clouds below the horizon that the far ranges rise out of. It follows the
// camera (sky.ts), so it reads as infinitely far away.
//
// The whole panorama is one draw: a flat grid of polar bands (azimuth by distance) and a polar patch
// for the hero, raised into mountains in the vertex shader (ridged noise, so crests are crisp and the
// faces between them fall away into couloirs). There is nothing to build on the CPU but the grid's
// index, and changing biome is a uniform. The faces are shaded flat (normals from screen derivatives)
// with the art bible's wrap lighting, stepped into gouache values: snow holds on the gentler faces
// above a snow line, the steep faces show rock, the sun side is warm and the shade side takes the
// mood's cool shade. Aerial perspective dissolves the far ranges into the horizon haze, the valleys
// fill with haze, and below a level the sea of clouds swallows the mountains' feet.

/** One band of the grid: its azimuth segments and distance rows. */
interface Band { seg: number; rows: number }
/** The grid per tier: the three ranges (nearest first) and the hero patch (spokes and rings). Low
 *  draws the middle range alone, coarse, and a coarse hero (one draw, as the old single ridge strip
 *  cost three). */
const GRID: Record<'low' | 'medium' | 'high', { bands: Array<Band | null>; hero: Band }> = {
  high: { bands: [{ seg: 720, rows: 14 }, { seg: 720, rows: 16 }, { seg: 640, rows: 18 }], hero: { seg: 128, rows: 48 } },
  medium: { bands: [{ seg: 540, rows: 12 }, { seg: 540, rows: 14 }, { seg: 480, rows: 14 }], hero: { seg: 96, rows: 36 } },
  low: { bands: [null, { seg: 256, rows: 8 }, null], hero: { seg: 64, rows: 20 } },
};

/** The hero's distance from the lens (metres), and how far round from the sun it stands (degrees,
 *  to the side away from the sun's bearing): down the fall line, where the chase camera sees it most
 *  of the run, but never crowding the disc. */
/** Round 10 (the low lane): the ranges' place in Low's draw order, after every opaque thing in the world and before the
 *  dome (sky.ts DOME_LATE). Round 12 (the g1 lane, G1): every tier's. */
const MASSIF_LATE = 49;
/** Round 11's place for the ranges on Medium, High and Ultra, straight after the dome (`?debug&lowcut=-sky`, and the g1
 *  probe's `early` switch, dev only). */
const MASSIF_FIRST = -9;
const HERO_DIST = 4400;
const HERO_AZ = 24;
/** Ember's summit over the lens's level (metres). Round 7's review: at 1360 the crater stood above the top
 *  of a wide frame for most of the run, so the mountain's own light was never in the picture. */
export const VOLCANO_TOP = 1040;
/** The sea of clouds' level relative to the lens (metres). */
const SEA_Y = -330;
// (Core ride, DECISIONS 504: 'horns' is Lanternfall's own. It stood under Pinecrest's crown, so the two shared a skyline.)
const PEAK_ID: Record<HeroPeak, number> = { summit: 0, horns: 4, fang: 1, volcano: 2, cone: 3, hills: 3, coast: 3, vale: 3 };
/** How much of each hero's patch is ever above the sea of clouds (see the hero in VERT). */
// (The Old Run's hills, Gullhaven's coast and Gablefall's vale have no hero: its patch closes to a point and draws nothing.)
const HERO_REACH: Record<HeroPeak, number> = { summit: 0.86, horns: 0.72, fang: 0.6, volcano: 0.72, cone: 0.56, hills: 0, coast: 0, vale: 0 };
/** How far Frostfang's needle curves over at its tip (metres), away from the sun's side. */
const FANG_LEAN = 360;
/** How each mountain's ranges stand round its hero: crest height, how sharply the peaks rise out of
 *  the ridges, the feature size and how much weight the finer octaves carry. Pinecrest is a saw of
 *  broad peaks, Frostfang a field of needles, Ember Peak low dark shields under its volcano and Sakura
 *  Ridge soft, low, rolling hills that leave its cone alone in the sky. The shape is the mountain's in
 *  every mood. */
const RANGE: Record<HeroPeak, [number, number, number, number]> = {
  summit: [1.1, 1.3, 1, 0.4],
  // (Lanternfall: dark, close-set pillars well under its two horns, never Pinecrest's broad saw.)
  horns: [0.72, 1.9, 0.6, 0.52],
  fang: [1.5, 2.1, 0.55, 0.5],
  volcano: [0.62, 0.9, 1.25, 0.34],
  cone: [0.5, 0.85, 1.5, 0.22],
  // (Round 9: the Old Run's low wooded ridges round its lake, long and rounded, no peak standing out of them.)
  hills: [0.34, 0.75, 1.9, 0.2],
  // (Round 9: Gullhaven's coast, massif.ts VERT's coast: the moors and the hills behind them, broad and low.)
  coast: [0.4, 1.1, 1.7, 0.3],
  // (Round 9's feel pass: Gablefall's valley, low rounded hills a little over the lens's level, long and soft, the finer
  // octaves faint. On the Old Run's ridges its far plane read to the critics as peaks in the snowfall's haze.)
  vale: [0.06, 0.38, 3.2, 0.08],
};

/** 2D simplex noise (Ashima Arts / Stefan Gustavson, MIT), shared by the panorama, the sky dome's
 *  sea of clouds and the valley mist (sky.ts). */
export const NOISE = /* glsl */ `
  vec3 mm289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mm289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 perm3(vec3 x) { return mm289(((x * 34.0) + 10.0) * x); }
  float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mm289(i);
    vec3 p = perm3(perm3(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }
`;

/** The sea of clouds: a plane of billows uSeaY below the lens, seen along a direction. The sky dome
 *  paints it below the horizon and the panorama paints it over the mountains' feet, with the same
 *  function, so they meet without a seam. Painterly: three flat values, the billows' sides toward
 *  the sun lit and rimmed warm, gaps opening onto the deep valley, and the far sea dissolving into
 *  the horizon colour. SEA_Q 0 (Low) drops the fine octave and the shading sample. */
export const SEA_GLSL = /* glsl */ `
  uniform float uSeaY;
  uniform float uSea;
  uniform float uSeaIce;
  uniform vec3 uSeaLit;
  uniform vec3 uSeaShade;
  uniform vec3 uSeaRim;
  uniform vec3 uSeaHaze;
  uniform vec3 uSeaDeep;
  uniform vec3 uSeaSun;
  uniform vec3 uSeaWarm;
  uniform float uSeaLava;
  uniform float uSeaLake;
  uniform float uSeaOcean;
  uniform vec3 uSeaWater;
  ${NOISE}
  float seaBillow(vec2 p, float detail) {
    vec2 q = p * 0.0009 + vec2(uTime * 0.0032, uTime * 0.0011);
    float n = snoise(q) * 0.62 + snoise(q * 2.6 + 3.1) * 0.3;
    #if SEA_Q > 0
      n += snoise(q * 6.8 + 7.7) * 0.14 * detail;
    #endif
    return n;
  }
  float seaSteps(float l) {
    float q = clamp(l, 0.0, 0.999) * 3.0;
    return (floor(q) + smoothstep(0.35, 0.65, fract(q))) / 3.0;
  }
  vec4 seaLake(vec3 d) {
    float t = uSeaY / min(d.y, -0.0004);
    vec2 p = d.xz * t;
    float detail = 1.0 - smoothstep(2500.0, 7000.0, t);
    // Round 9, the Old Run: the valley's floor far below is a lake of open water under the low sun, the far ridges
    // standing out of it. A deep cold body, the sky mirrored toward the horizon, slow ripples held in the world and
    // the sun's path down it in broken glitter on its bearing; never a sea of cloud (ART.md, the Old Run's brief).
    vec2 lw = p + cameraPosition.xz;
    float rip = snoise(vec2(lw.x * 0.0035, lw.y * 0.011)) * 0.6 + snoise(vec2(lw.x * 0.009, lw.y * 0.027) + 3.0) * 0.4;
    #if SEA_Q > 0
      rip += snoise(vec2(lw.x * 0.03, lw.y * 0.08) + 7.0) * 0.25 * detail;
    #endif
    float graze = 1.0 - clamp(-d.y * 7.0, 0.0, 1.0);
    vec3 lake = mix(uSeaDeep * 0.8, mix(uSeaHaze, uSeaShade, 0.3), 0.22 + 0.58 * graze * graze);
    lake *= 0.94 + 0.1 * rip;
    vec2 lsx = normalize(uSeaSun.xz + vec2(0.0001, 0.0));
    vec2 ld = normalize(d.xz);
    float across = ld.x * lsx.y - ld.y * lsx.x;
    float up = smoothstep(-0.03, 0.04, uSeaSun.y);
    float path = exp(-across * across / (0.0016 + 0.004 * graze)) * step(0.0, dot(ld, lsx)) * up;
    float glit = smoothstep(0.15, 0.75, rip * 0.5 + 0.5);
    lake = mix(lake, uSeaRim * 1.25, path * (0.35 + 0.65 * glit) * 0.85);
    // A broad warm sheen toward the sun across the whole lake, and the far water melting into the horizon haze.
    lake = mix(lake, mix(uSeaHaze, uSeaRim, 0.4), pow(max(dot(ld, lsx), 0.0), 6.0) * 0.3 * up * graze);
    lake = mix(lake, uSeaHaze, smoothstep(1500.0, 14000.0, t) * 0.8);
    return vec4(lake, 1.0);
  }
  vec4 seaClouds(vec3 d) {
    float t = uSeaY / min(d.y, -0.0004);
    vec2 p = d.xz * t;
    // Fine detail fades with distance, where it would shimmer at a grazing angle.
    float detail = 1.0 - smoothstep(2500.0, 7000.0, t);
    float n = seaBillow(p, detail);
    vec2 sxz = normalize(uSeaSun.xz + vec2(0.0001, 0.0));
    #if SEA_Q > 0
      float facing = clamp(0.5 + (n - seaBillow(p - sxz * 160.0, detail)) * 2.2, 0.0, 1.0);
    #else
      float facing = 0.5;
    #endif
    float l = facing * 0.55 + clamp(n * 0.5 + 0.5, 0.0, 1.0) * 0.45;
    vec3 col = mix(uSeaShade, uSeaLit, seaSteps(l));
    // Warm toward the sun's bearing (the billows there are lit through and rimmed).
    float sunSide = pow(max(dot(normalize(d.xz), sxz), 0.0), 5.0) * smoothstep(-0.05, 0.05, uSeaSun.y);
    col = mix(col, uSeaRim, sunSide * (0.25 + 0.5 * smoothstep(0.6, 0.9, l)));
    // Gaps between the billows look down into the deep valley (fewer as the sea fills).
    float cov = smoothstep(-0.62, -0.48, n + (uSea - 1.0) * 1.2);
    if (uSeaIce > 0.0) {
      // Where the sea is a snowfield (uSeaIce), its openings are frozen lakes. They hold still in the
      // world (their noise is anchored where the lens is, not drifting with the billows), each with a
      // shore of drifted snow feathered into it, a body of pale ice under the sky's haze with long
      // tongues of blown snow over it, and a sheen toward the sun.
      vec2 pw = p + cameraPosition.xz;
      vec2 lq = pw * 0.0008 + vec2(4.7, -2.3);
      float ln = snoise(lq) * 0.66 + snoise(lq * 2.7 + 1.9) * 0.34;
      #if SEA_Q > 0
        ln += snoise(pw * 0.005 + 9.1) * 0.07 * detail;
      #endif
      float lv = ln + (uSea - 1.0) * 1.2;
      float lake = 1.0 - smoothstep(-0.6, -0.5, lv);
      float shore = (1.0 - smoothstep(-0.5, -0.32, lv)) * (1.0 - lake);
      vec3 ice = mix(uSeaDeep, uSeaHaze, 0.5);
      float tongue = smoothstep(0.35, 0.75, snoise(vec2(pw.x * 0.0035 + pw.y * 0.0012, pw.y * 0.0009) + 5.0));
      ice = mix(ice, mix(uSeaLit, uSeaShade, 0.35), tongue * 0.4);
      float sheen = pow(max(dot(normalize(d.xz), sxz), 0.0), 14.0) * smoothstep(-0.05, 0.05, uSeaSun.y);
      ice = mix(ice, mix(uSeaRim, vec3(1.0), 0.6), sheen * 0.8);
      vec3 field = mix(col, mix(uSeaLit, uSeaShade, 0.18), shore * 0.85);
      col = mix(mix(uSeaDeep, col, cov), mix(field, ice, lake), uSeaIce);
    } else {
      col = mix(uSeaDeep, col, cov);
    }
    // Lit from beneath in patches (Lanternfall: the valley's lanterns under the cloud). Broad pools that
    // hold their place while the billows drift over them, brightest in the billows' thin troughs, and a
    // slow breath so the sea is alive. uSeaWarm is black on every other mountain.
    if (uSeaWarm.r + uSeaWarm.g > 0.001) {
      vec2 wq = (p + cameraPosition.xz) * 0.00042;
      float pool = snoise(wq + vec2(1.7, -4.2)) * 0.6 + snoise(wq * 2.3 + vec2(-3.1, 2.6)) * 0.4;
      pool = smoothstep(0.22, 0.78, pool + 0.08 * sin(uTime * 0.21 + wq.x * 3.0));
      float thin = 1.0 - smoothstep(-0.35, 0.55, n);
      col += uSeaWarm * pool * (0.35 + 0.65 * thin) * cov * (1.0 - smoothstep(1400.0, 5200.0, t));
    }
    // Round 8's review (Ember's Caldera Leap): where the palette asks (uSeaLava), the valley under the smoke is a
    // lake of lava. Its crust is the billows near black, broken into rafts by the noise's own folds, and the melt
    // runs in the cracks between them in the fire's colour, wider in the hot pools, so from the lip and the air it
    // reads as lava lit from below and never as a pale sea of cloud.
    if (uSeaLava > 0.0) {
      float crack = 1.0 - smoothstep(0.02, 0.1 + 0.05 * detail, abs(n + 0.12));
      float hotK = 0.45 + 0.55 * smoothstep(-0.35, 0.4, -n);
      vec3 crust = mix(uSeaDeep, uSeaShade, 0.4) * (0.35 + 0.3 * facing);
      vec3 melt = uSeaWarm * mix(0.8, 1.4, hotK) + vec3(0.12, 0.03, 0.0);
      vec3 lava = mix(crust + uSeaWarm * 0.12 * hotK, melt, crack);
      col = mix(col, lava, uSeaLava * (1.0 - smoothstep(2500.0, 9000.0, t)));
    }
    // Aerial perspective: the far sea melts into the horizon.
    col = mix(col, uSeaHaze, smoothstep(1200.0, 12000.0, t) * 0.92);
    return vec4(col, step(0.001, uSea));
  }
  // Round 9, Gullhaven: the open sea at its own level (sky.ts setSeaLevel), seen from the cliff tops or the harbour.
  // Water, never cloud or ground: a dark body in the water's own colour that mirrors more of the sky toward the
  // horizon; the swell rolling in on the coast at a slant from the storm's side, its crests broken into strokes of
  // light with a cool step behind each; whitecaps under the wind riding it; the low sun's path down it toward the lens
  // in broken glints; the far sea lit where the sun reaches under the deck, the near sea in its shade; the far water
  // melting into the horizon's haze. SEA_Q 0 (Low) drops the second swell and the fine octaves.
  vec4 seaOcean(vec3 d) {
    float t = uSeaY / min(d.y, -0.0004);
    vec2 p = d.xz * t;
    vec2 pw = p + cameraPosition.xz;
    float detail = 1.0 - smoothstep(1500.0, 6500.0, t);
    float graze = 1.0 - clamp(-d.y * 5.0, 0.0, 1.0);
    vec2 sxz = normalize(uSeaSun.xz + vec2(0.0001, 0.0));
    vec2 ld = normalize(d.xz);
    float toSun = max(dot(ld, sxz), 0.0);
    float up = smoothstep(-0.03, 0.04, uSeaSun.y);
    vec2 k1 = normalize(vec2(-0.8, 0.6));
    float w1 = dot(pw, k1) * (6.2831853 / 130.0) + snoise(pw * 0.0019 + 1.7) * 2.6 - uTime * 0.8;
    float s1 = sin(w1);
    float brk = smoothstep(-0.1, 0.6, snoise(vec2(dot(pw, vec2(k1.y, -k1.x)) * 0.0055, dot(pw, k1) * 0.0022) + 4.1));
    float crest = smoothstep(0.88, 0.985, s1) * brk;
    float trough = smoothstep(-0.15, -0.9, s1);
    #if SEA_Q > 0
      vec2 k2 = normalize(vec2(-0.95, -0.3));
      float s2 = sin(dot(pw, k2) * (6.2831853 / 52.0) + snoise(pw * 0.0055 + 5.3) * 1.9 - uTime * 1.3);
      crest = max(crest, smoothstep(0.9, 0.99, s2) * 0.28 * brk * detail);
    #endif
    // (Far crests fade before they crowd into lines a pixel apart.)
    crest *= 0.25 + 0.75 * detail;
    trough *= 0.3 + 0.7 * detail;
    float fr = 0.1 + 0.9 * pow(graze, 3.0);
    vec3 sky = mix(uSeaShade, uSeaHaze, smoothstep(0.6, 1.0, graze));
    vec3 col = mix(uSeaWater, sky, fr * 0.72);
    float far = smoothstep(1200.0, 7000.0, t);
    col = mix(col, mix(uSeaHaze, uSeaRim, 0.35), far * pow(toSun, 3.0) * up * 0.55);
    // (A shallow step only: drawn deep, the troughs read as cracks in ice, the third critic.)
    col = mix(col, col * 0.88, trough * 0.6);
    col = mix(col, mix(uSeaLit, uSeaHaze, 0.5), crest * (0.16 + 0.42 * graze));
    float wc = snoise(pw * vec2(0.028, 0.045) + vec2(uTime * 0.04, 0.0));
    #if SEA_Q > 0
      wc = wc * 0.7 + snoise(pw * 0.1 + 2.0) * 0.3;
    #endif
    float cap = smoothstep(0.74, 0.8, wc) * smoothstep(0.55, 0.98, s1 * 0.5 + 0.5) * detail;
    col = mix(col, uSeaLit, cap * 0.55);
    // Broad patches of light and shade under the deck, drifting with the wind.
    float shoal = snoise(pw * 0.0006 + vec2(uTime * 0.004, 0.0)) * 0.6 + snoise(pw * 0.0017 + 3.3) * 0.4;
    col *= 0.86 + 0.22 * smoothstep(-0.5, 0.6, shoal);
    float across = ld.x * sxz.y - ld.y * sxz.x;
    float path = exp(-across * across / (0.0012 + 0.006 * graze)) * step(0.0, dot(ld, sxz)) * up;
    // (The path's glints from the water's own broken surface, not the swell's even crests: those laid a ladder of blobs.)
    float gl = snoise(pw * vec2(0.021, 0.047) + vec2(uTime * 0.11, -uTime * 0.07)) * 0.5 + 0.5;
    #if SEA_Q > 0
      gl = gl * 0.55 + (snoise(pw * vec2(0.06, 0.13) + uTime * 0.2) * 0.5 + 0.5) * 0.3 + (s1 * 0.5 + 0.5) * 0.15;
    #endif
    col = mix(col, uSeaRim * 1.35, path * (0.25 + 0.75 * smoothstep(0.55, 0.9, gl)) * 0.9);
    col = mix(col, mix(uSeaHaze, uSeaRim, 0.5), pow(toSun, 8.0) * 0.3 * up * graze);
    // (The far sea goes to a haze a step under the sky's band, so the horizon stays a line under a low sun: in the
    // sky's own colour the sea and the band were one cream, the first critic.)
    col = mix(col, mix(uSeaHaze, uSeaShade, 0.3), smoothstep(2500.0, 18000.0, t) * 0.85);
    return vec4(col, 1.0);
  }
  // (One return a function: a lake's early return read to the D3D compiler as an unset result.)
  vec4 seaOfClouds(vec3 d) {
    return uSeaOcean > 0.0 ? seaOcean(d) : uSeaLake > 0.0 ? seaLake(d) : seaClouds(d);
  }
`;

/** The uniforms the sea shares between the dome and the panorama (one set, updated once). */
export function makeSeaUniforms() {
  return {
    uSeaY: { value: SEA_Y },
    uSea: { value: 1 },
    uSeaIce: { value: 0 },
    uSeaLit: { value: new Color() },
    uSeaShade: { value: new Color() },
    uSeaRim: { value: new Color() },
    uSeaHaze: { value: new Color() },
    uSeaDeep: { value: new Color() },
    uSeaSun: { value: new Vector3(0, 0.2, -1) },
    uSeaWarm: { value: new Color(0, 0, 0) },
    uSeaLava: { value: 0 },
    uSeaLake: { value: 0 },
    uSeaOcean: { value: 0 },
    uSeaWater: { value: new Color() },
  };
}
export type SeaUniforms = ReturnType<typeof makeSeaUniforms>;

/** Sets the shared sea colours from a palette. */
export function paletteSea(u: SeaUniforms, p: Palette): void {
  u.uSea.value = p.massif.sea;
  u.uSeaIce.value = p.massif.seaIce;
  u.uSeaLit.value.copy(p.clouds.lit).lerp(p.snowLit, 0.25);
  u.uSeaShade.value.copy(p.clouds.shade).lerp(p.skyHorizon, 0.2);
  u.uSeaRim.value.copy(p.clouds.rim).lerp(p.sunColor, 0.3);
  u.uSeaHaze.value.copy(p.skyHorizon).lerp(p.fog, 0.3);
  u.uSeaDeep.value.copy(p.ridge[2]).lerp(p.snowDeep, 0.4);
  // (Round 8, the review loop: where a sea under the moon is lit from beneath, Lanternfall's (Ember's smoke sea has no
  // moon over it and keeps its dark gaps), the gaps between its billows open onto
  // that light, not onto the night's navy: from the Crown they read as dark water under the moon on every tier.)
  if (p.massif.seaWarm > 0 && p.moon) u.uSeaDeep.value.lerp(p.clouds.shade, 0.6);
  u.uSeaSun.value.copy(p.diskDir);
  u.uSeaWarm.value.copy(p.deck.glow).multiplyScalar(p.massif.seaWarm * 0.85);
  u.uSeaLava.value = p.massif.seaLava;
  u.uSeaLake.value = p.massif.seaLake;
  // (Round 9, Gullhaven: the open sea's water.)
  u.uSeaOcean.value = p.massif.seaOcean;
  u.uSeaWater.value.copy(p.massif.water);
}

const VERT = /* glsl */ `
  uniform vec2 uSeed;
  uniform float uSunAz;
  uniform float uSunCap;
  uniform float uHeroAz;
  uniform float uPeak;
  uniform vec4 uRange;
  uniform float uReach;
  uniform float uCoast;
  uniform float uSeaY;
  varying vec3 vPos;
  varying vec3 vHero;
  varying float vFace;
  ${NOISE}
  const float TAU = 6.2831853;
  // Ridged multifractal: sharp crests where the noise crosses zero, the faces between them falling
  // away into gullies, finer octaves weighted by the coarser so detail gathers on the crests.
  float ridged(vec2 p) {
    float s = 0.0;
    float a = 0.55;
    float w = 1.0;
    const mat2 ROT = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      float n = 1.0 - abs(snoise(p));
      n *= n;
      n *= w;
      w = clamp(n * 1.7, 0.0, 1.0);
      s += n * a;
      p = ROT * p * 2.07;
      a *= 0.48;
    }
    return s;
  }
  // 3D simplex noise (Ashima Arts / Stefan Gustavson, MIT), for the ranges: laid on a cylinder round
  // the lens it has no seam anywhere round the ring.
  vec4 mm289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 mm289b(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 perm4(vec4 x) { return mm289(((x * 34.0) + 10.0) * x); }
  float snoise3(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mm289b(i);
    vec4 p = perm4(perm4(perm4(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    vec3 ns = 0.142857142857 * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 nrm = 1.79284291400159 - 0.85373472095314 * vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3));
    p0 *= nrm.x;
    p1 *= nrm.y;
    p2 *= nrm.z;
    p3 *= nrm.w;
    vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }
  // The same ridged noise in 3D, the first octave dominant so the ranges are broad peaks with finer
  // ridges on them rather than a field of needles.
  float ridged3(vec3 p) {
    float s = 0.0;
    float a = 0.6;
    float w = 1.0;
    for (int i = 0; i < 4; i++) {
      float n = 1.0 - abs(snoise3(p));
      n *= n;
      n *= w;
      w = clamp(n * 1.5, 0.0, 1.0);
      s += n * a;
      p = p * 2.03 + vec3(1.7, 9.2, 3.3);
      a *= uRange.w;
    }
    return s;
  }
  float angDiff(float a, float b) { return abs(atan(sin(a - b), cos(a - b))); }
  void main() {
    float layer = position.z;
    vec3 P;
    vFace = 0.0;
    if (layer < 2.5) {
      float az = position.x * TAU;
      float v = position.y;
      // Distance band, foot (just under the sea of clouds, so there is never a gap under a range), crest
      // height (metres relative to the lens), feature size.
      vec4 L = layer < 0.5 ? vec4(1350.0, 2400.0, -420.0, 230.0) : layer < 1.5 ? vec4(2150.0, 3500.0, -430.0, 520.0) : vec4(3200.0, 5000.0, -440.0, 1050.0);
      float scale = (layer < 0.5 ? 640.0 : layer < 1.5 ? 900.0 : 1250.0) * uRange.z;
      float r = mix(L.x, L.y, v);
      vec2 dir = vec2(sin(az), -cos(az));
      vec2 p = dir * r;
      // Massifs and saddles round the ring.
      vec2 ring = vec2(cos(az), sin(az));
      float env = 0.55 + 0.55 * snoise(ring * 1.6 + uSeed + layer * 3.1) + 0.25 * snoise(ring * 4.2 + uSeed.yx + layer * 1.3);
      env = clamp(env, 0.1, 1.3);
      // The valley down the fall line: the near ranges part there, so the view goes deep.
      float a0 = angDiff(az, 0.0);
      if (layer < 0.5) env *= mix(0.22, 1.0, smoothstep(0.1, 0.55, a0));
      else if (layer < 1.5) env *= mix(0.5, 1.0, smoothstep(0.05, 0.35, a0));
      else env *= mix(0.6, 1.0, smoothstep(0.04, 0.3, a0));
      // The ranges bow before the hero.
      float ah = angDiff(az, uHeroAz);
      env *= mix(1.0, layer > 1.5 ? 0.45 : 0.78, 1.0 - smoothstep(0.1, 0.36, ah));
      float rise = smoothstep(0.0, 0.7, v) * (1.0 - 0.25 * smoothstep(0.85, 1.0, v));
      // Ridges run across the view (features stretched round the ring and narrow in depth), as a range
      // seen from afar shows its crest lines side on; seen end on they read as a field of spires.
      float rmid = 0.5 * (L.x + L.y);
      float rg = ridged3(vec3(ring * rmid / scale + uSeed, r / (scale * 0.7) + layer * 17.0));
      // Sharpened, so a few big peaks stand out of lower ridges.
      float h = L.z + (L.w * uRange.x - L.z) * clamp(pow(clamp(rg, 0.0, 1.2), uRange.y) * env, 0.0, 1.35) * rise;
      // Under the sun's bearing the crests stay below the disc, so it sets onto a ridge, never
      // behind a peak in the middle of the sky.
      float w = (1.0 - smoothstep(0.05, 0.2, angDiff(az, uSunAz))) * step(0.0, uSunCap);
      float cap = r * uSunCap;
      h = mix(h, min(h, cap + max(h - cap, 0.0) * 0.1), w);
      if (uCoast > 0.5) {
        // Round 9, Gullhaven: a coast, not a ring of ranges. The sea to the horizon on its side (+x) and ahead past a
        // far headland; on the other the cape's moors and the hills behind them, falling down the coast as the run
        // does and standing out of the sea at its own level (uSeaY) on cliffs, never hanging over it.
        float fwd = -p.y;
        float wob = snoise(vec2(fwd * 0.00042, 3.7 + layer)) * 360.0 + snoise(vec2(fwd * 0.0013, 7.1 + layer)) * 130.0;
        float coastX = -30.0 + 0.45 * wob + 1900.0 * smoothstep(2400.0, 4800.0, fwd);
        float inland = coastX - p.x;
        float land = smoothstep(-20.0, 90.0, inland);
        // (Round 9's feel pass: which vertices stand on the cliff's face and its brow, the coast's first 240 m inland. FRAG
        // cuts the snow and the stepped light by it, between the vertices and not at a facet's edge. The brow is the
        // cliff's too: where the panorama's columns cross the coast, the moor's edge zigzags, and as snow over rock that
        // zigzag was the comb of teeth the fifth critic still saw at 90 m.)
        vFace = 1.0 - smoothstep(110.0, 240.0, inland);
        float moor = 40.0 + min(inland, 4000.0) * 0.09 + 460.0 * uRange.x * pow(clamp(rg, 0.0, 1.2), uRange.y) * smoothstep(150.0, 1500.0, inland);
        float hl = -0.22 * clamp(fwd, -900.0, 7000.0) + moor;
        hl = max(hl, uSeaY + 140.0 * smoothstep(0.0, 70.0, inland));
        h = mix(uSeaY - 70.0, hl, land);
        // An island out to sea, well round from the sun's bearing (one under the sun covered its disc), a low whaleback of
        // moor on rock cliffs: the far shore the sea needs to read as a sea and not a plain.
        vec2 i2 = p - vec2(3900.0, -1700.0);
        float isl = 1.0 - smoothstep(260.0, 520.0, length(i2 * vec2(1.0, 1.5)));
        float ih = uSeaY - 70.0 + (120.0 + 70.0 * clamp(rg, 0.0, 1.0)) * smoothstep(0.0, 0.35, isl) * sqrt(isl);
        h = max(h, ih);
      }
      P = vec3(p.x, h, p.y);
      vHero = vec3(layer, position.x, v);
    } else {
      // The hero: a polar patch round its summit, denser near the top, stopping just under the sea of
      // clouds. (The panorama draws before the world, so a skirt below the sea would only be shaded to
      // be painted over.)
      float th = position.x * TAU;
      float v = position.y * uReach;
      vec2 hd = vec2(sin(uHeroAz), -cos(uHeroAz));
      // Across the view, pointing away from the sun's side of the frame.
      vec2 right = vec2(-hd.y, hd.x) * sign(uHeroAz);
      vec2 C = hd * ${HERO_DIST.toFixed(1)};
      vec2 off = vec2(cos(th), sin(th));
      float R;
      float top;
      float f;
      vec2 p;
      if (uPeak < 0.5) {
        // Pinecrest: a broad crown of three summits on a long ridge, the highest on three aretes, the
        // faces between them hollowed into couloirs.
        R = 3400.0;
        top = 1500.0;
        p = C + off * v * R;
        float ar = pow(0.5 + 0.5 * cos(3.0 * th + 0.7), 2.0);
        f = pow(1.0 - v, 1.3) - (1.0 - ar) * 0.2 * v * (1.0 - v) * 4.0;
        vec2 lp = off * v - (right * 0.3 + hd * 0.08);
        vec2 lq = off * v + right * 0.26 - hd * 0.05;
        f = max(f, 0.8 * pow(max(1.0 - length(lp) / 0.5, 0.0), 1.45));
        f = max(f, 0.66 * pow(max(1.0 - length(lq) / 0.46, 0.0), 1.45));
        f += (ridged((p - C) / 340.0 + uSeed) - 0.5) * 0.1 * smoothstep(0.0, 0.3, v);
      } else if (uPeak < 1.5) {
        // Frostfang: a jagged ice fang, a lesser fang at its shoulder, standing on a broad glaciated
        // pedestal whose gentle flanks carry the glacier tongues.
        R = 2700.0;
        top = 2150.0;
        p = C + off * v * R;
        float ped = 0.27 * pow(1.0 - v, 1.2);
        float sp = max(1.0 - length(off * v + right * 0.03) / 0.2, 0.0);
        float sp2 = max(1.0 - length(off * v - (right * 0.19 + hd * 0.05)) / 0.11, 0.0);
        float sp3 = max(1.0 - length(off * v + right * 0.21 - hd * 0.03) / 0.08, 0.0);
        f = ped + max(0.74 * pow(sp, 1.55), max(0.42 * pow(sp2, 1.4), 0.3 * pow(sp3, 1.3)));
        f += (ridged((p - C) / 190.0 + uSeed) - 0.5) * (0.04 + 0.16 * sqrt(sp));
        // The fang curves over like a tooth.
        p += right * ${FANG_LEAN.toFixed(1)} * f * f;
      } else if (uPeak < 2.5) {
        // Ember Peak: a broad, concave volcanic cone with a notched crater rim, scored by radial gullies.
        R = 3700.0;
        top = ${VOLCANO_TOP.toFixed(1)};
        p = C + off * v * R;
        float rc = 0.075;
        f = pow(1.0 - max(v, rc), 1.75) / pow(1.0 - rc, 1.75);
        f -= 0.05 * (1.0 - smoothstep(0.0, rc, v));
        f += 0.015 * snoise(off * 0.9 + 1.3) * (1.0 - smoothstep(rc, rc * 2.5, v));
        // The rim is blown out on the side toward the lens, so the lava shows.
        f -= 0.07 * smoothstep(0.72, 1.0, dot(off, -hd)) * (1.0 - smoothstep(rc, rc * 3.0, v));
        float g = abs(snoise(off * 7.5 + vec2(0.0, v * 2.5)));
        // (They thin out low down, where the grid's wide rows would turn them into long pale slabs.)
        f -= 0.045 * smoothstep(0.08, 0.3, v) * (1.0 - smoothstep(0.34, 0.62, v)) * (1.0 - v) * (1.0 - g);
      } else if (uPeak > 3.5) {
        // Lanternfall: two horns, the taller away from the moon, curving toward each other over a deep gate of sky,
        // on a stepped foot. A gate over the mountain of gates.
        R = 2900.0;
        top = 1900.0;
        p = C + off * v * R;
        float foot = 0.34 * pow(1.0 - v, 1.35);
        foot += 0.03 * (floor(foot * 14.0) / 14.0 - foot) * 14.0 * smoothstep(0.1, 0.3, v);
        float h1 = max(1.0 - length((off * v - right * 0.15) * mat2(1.0, 0.0, 0.0, 1.0)) / 0.17, 0.0);
        float h2 = max(1.0 - length(off * v + right * 0.13 - hd * 0.02) / 0.15, 0.0);
        f = foot + max(0.66 * pow(h1, 1.25), 0.5 * pow(h2, 1.2));
        f += (ridged((p - C) / 210.0 + uSeed) - 0.5) * (0.04 + 0.12 * sqrt(max(h1, h2)));
        p -= right * 230.0 * h1 * h1;
        p += right * 190.0 * h2 * h2;
      } else {
        // Sakura Ridge: a symmetrical cone, steepening toward a small flat-topped crater.
        R = 4300.0;
        top = 1300.0;
        p = C + off * v * R;
        float rc = 0.035;
        f = pow(1.0 - max(v, rc), 2.7) / pow(1.0 - rc, 2.7);
        f -= 0.02 * (1.0 - smoothstep(0.0, rc, v));
        float g = abs(snoise(off * 10.5 + vec2(0.0, v * 3.0)));
        f -= 0.02 * smoothstep(0.1, 0.4, v) * (1.0 - v) * (1.0 - g);
      }
      float base = -760.0;
      P = vec3(p.x, base + (top - base) * f, p.y);
      vHero = vec3(3.0, position.x, v);
    }
    vPos = P;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uLight;
  uniform vec3 uSnowLit;
  uniform vec3 uSnowShade;
  uniform vec3 uRockLit;
  uniform vec3 uRockShade;
  uniform vec3 uIce;
  uniform vec3 uHaze;
  uniform vec3 uHazeSun;
  uniform vec3 uGlow;
  uniform float uGlowK;
  uniform float uGlowLine;
  uniform float uVeil;
  uniform float uLoom;
  uniform vec3 uShape;
  uniform float uBands;
  uniform float uLava;
  uniform float uFlow;
  uniform vec3 uLavaColor;
  uniform float uPeak;
  uniform float uSnowY;
  uniform float uHazeDist;
  uniform float uHazeK;
  uniform float uSweep;
  uniform float uSlide;
  uniform float uFaceTh;
  uniform float uCoast;
  varying vec3 vPos;
  varying vec3 vHero;
  varying float vFace;
  ${SEA_GLSL}
  float steps3(float l) {
    float q = clamp(l, 0.0, 0.999) * 3.0;
    return (floor(q) + smoothstep(0.4, 0.6, fract(q))) / 3.0;
  }
  void main() {
    // Flat faces: the normal from the screen derivatives of the position, one per facet.
    vec3 N = normalize(cross(dFdx(vPos), dFdy(vPos)));
    float dist = length(vPos);
    vec3 dir = vPos / dist;
    float layer = vHero.x;
    float n1 = snoise(vPos.xz * 0.0055 + 11.0);
    #if SEA_Q > 0
      float n2 = snoise(vPos.xz * 0.021 + 4.0);
    #else
      float n2 = 0.0;
    #endif
    float slope = N.y;
    // Snow holds on the gentler faces above a ragged snow line; the steep faces show their rock.
    // (Round 9, Gullhaven's coast: the snow lies down to a little over the sea, wherever the lens is.)
    float snowLine = (uCoast > 0.5 ? uSeaY + 70.0 : uSnowY) + n1 * (uCoast > 0.5 ? 40.0 : 120.0);
    // Higher up it clings to steeper faces too.
    // (Gullhaven's coast: snow lies only on the gentle tops, its sea cliffs bare rock: snow down a cliff's striations
    // drew icicle teeth on a frosted cake, the second critic.)
    float hold = uCoast > 0.5 ? 0.62 : 0.36 - 0.12 * smoothstep(snowLine, snowLine + 600.0, vPos.y);
    float snow = smoothstep(hold, hold + 0.06, slope + n2 * 0.08 + n1 * 0.04) * smoothstep(snowLine - 12.0, snowLine + 12.0, vPos.y);
    // (Round 9's feel pass, Gullhaven's coast: the sea cliffs are one flat value of bare rock. Far off, the panorama's facets
    // span a cliff from the moor's edge to the sea, gentle enough to take snow on their upper part and each lit on its own
    // step: pale teeth hanging down every cliff and stripes on its face, the frosted cake the critics kept finding. The
    // face is told by its vertices (vFace, VERT), so the moor's snow ends along a line between them, not at a facet.)
    float cliffK = uCoast > 0.5 ? smoothstep(0.3, 0.7, vFace) : 0.0;
    snow *= 1.0 - cliffK;
    float ice = 0.0;
    float crater = 0.0;
    if (layer > 2.5) {
      float hv = vHero.z;
      // Round the hero by angle, as a point on a circle so the noise closes up without a seam.
      vec2 ring = vec2(cos(vHero.y * 6.2831853), sin(vHero.y * 6.2831853));
      if (uPeak < 0.5) {
        // The summit is heavy with snow: only the steepest faces and the aretes' flanks show rock.
        snow = smoothstep(0.38, 0.45, slope + n2 * 0.1) * smoothstep(0.62, 0.52, hv + n1 * 0.08);
      } else if (uPeak < 1.5) {
        // The fang: bare blue rock on its steep faces, snow on its ledges, and glacier tongues of
        // pale ice pouring down the gentler flanks.
        float tongue = snoise(ring * 4.2 + vec2(hv * 1.2, 0.0)) + n1 * 0.3;
        snow = smoothstep(0.5, 0.56, slope + n2 * 0.08) * (1.0 - smoothstep(0.2, 0.3, hv));
        ice = smoothstep(0.42, 0.5, slope + n1 * 0.1) * smoothstep(0.24, 0.32, hv) * smoothstep(-0.25, -0.1, tongue);
      } else if (uPeak < 2.5) {
        // The volcano: snow only in streaks down the upper gullies, none in the warm crater.
        float streak = snoise(ring * 14.5 + vec2(0.0, hv * 1.5)) * 0.08 + snoise(ring * 3.7 + 2.0) * 0.06;
        snow = step(hv, 0.3 + streak) * step(0.11, hv) * smoothstep(0.25, 0.35, slope + n2 * 0.2);
        // Under its own ash (uFlow) there is no snow left: the cone is a dark shape on the sky.
        if (uFlow > 0.0) snow = 0.0;
        crater = 1.0 - smoothstep(0.05, 0.085, hv);
        // Lava runs down the flanks in thin, broken threads.
        if (uFlow > 0.0) {
          float rill = abs(snoise(ring * 6.5 + vec2(hv * 3.0, 0.0)) + 0.18 * n1);
          float run = (1.0 - smoothstep(0.015, 0.05, rill)) * smoothstep(0.05, 0.09, hv) * (1.0 - smoothstep(0.26, 0.5, hv + n1 * 0.08));
          crater = max(crater, run * uFlow * 0.85);
        }
      } else if (uPeak > 3.5) {
        // The horns: bare dark rock, the snow only on their ledges, their tips and the steps of the foot.
        snow = smoothstep(0.46, 0.54, slope + n2 * 0.1) * smoothstep(0.7, 0.55, hv + n1 * 0.08);
      } else {
        // The cone: a clean snow cap whose lower edge runs down the gullies in long streaks.
        float streak = snoise(ring * 11.0 + 0.5) * 0.05 + snoise(ring * 30.0 + 1.5) * 0.025;
        snow = step(hv, 0.17 + streak);
      }
    }
    float wrap = smoothstep(-0.25, 0.6, dot(N, uLight));
    // Stepped, the volcano's bare ash broke into pale radial slabs along its gullies.
    float lit = uFlow > 0.0 && uPeak > 1.5 && uPeak < 2.5 && layer > 2.5 ? wrap * 0.6 : steps3(wrap);
    lit = mix(lit, 0.14, cliffK);
    // Alpenglow: as the sun sinks the shadow climbs the ranges, the valleys go to shade first and the
    // snow still in the light takes the glow.
    float above = smoothstep(uGlowLine - 40.0, uGlowLine + 40.0, vPos.y + n1 * 70.0);
    float sun = lit * above;
    #if SEA_Q > 0
      // The clouds' shadows sweep across the panorama: broad soft patches, a couple of kilometres
      // across, sliding over the ranges on the wind, so whole faces drop into shade and come back.
      if (uSweep > 0.0) {
        vec2 cp = vPos.xz * 0.00042 + vec2(uTime * 0.021, uTime * 0.008);
        float cs = smoothstep(0.02, 0.42, snoise(cp) * 0.72 + snoise(cp * 2.3 + 4.0) * 0.28);
        sun *= 1.0 - cs * uSweep;
      }
    #endif
    vec3 snowLit = mix(uSnowLit, uGlow, uGlowK * above);
    vec3 col = mix(mix(uRockShade, uRockLit, sun), mix(uSnowShade, snowLit, sun), snow);
    col = mix(col, mix(uSnowShade, mix(uIce, uGlow, uGlowK * above * 0.5), sun * 0.8 + 0.2), ice);
    // On Frostfang's Clear Skies the glacier holds the light after the rock has lost it.
    col += uIce * ice * uFlow * 0.4;
    #if SEA_Q > 0
      if (uSlide > 0.0 && layer > 2.5) {
        // Now and then a distant avalanche pours down the hero's face toward the lens: a tongue of
        // billowing powder, lit on its tops, sliding a kilometre and more down a couloir over about
        // ten seconds, with the scoured track it leaves darker above it. Each one picks its own line.
        float cyc = uTime / 29.0;
        float sid = floor(cyc);
        float su = fract(cyc) * 29.0 / 12.0;
        if (su < 1.0) {
          float hv = vHero.z;
          float th = vHero.y * 6.2831853;
          float line = uFaceTh + (fract(sin(sid * 12.9898 + 4.1) * 43758.5453) - 0.5) * 0.8;
          float dth = atan(sin(th - line), cos(th - line));
          float runV = 0.07 + su * 0.55;
          float tailV = max(0.05, runV - 0.26);
          // The cloud swells toward its head, which rolls on round and wide.
          float head = smoothstep(tailV, runV, hv);
          float wid = (0.06 + 0.3 * hv) * (0.55 + 0.75 * head);
          float wob = snoise(vec2(th * 24.0, hv * 16.0 - uTime * 0.5)) * 0.3 * wid;
          float q = abs(dth + wob) / wid;
          float across = 1.0 - smoothstep(0.7, 1.0, q);
          float body = smoothstep(tailV, tailV + 0.06, hv) * (1.0 - smoothstep(runV - 0.02 * (1.0 - q * q), runV + 0.02, hv));
          float track = smoothstep(0.05, 0.1, hv) * (1.0 - smoothstep(tailV, tailV + 0.06, hv)) * (1.0 - smoothstep(0.5, 0.8, q));
          float billow = snoise(vec2(dth * 34.0, hv * 24.0 - uTime * 0.9)) * 0.5 + 0.5;
          float life = smoothstep(0.0, 0.08, su) * (1.0 - smoothstep(0.78, 1.0, su));
          // The powder cloud stands off the slope: its billows bright cream on the side to the light,
          // a cool shade on the other and a soft cool rim round it, where it shades the face beside it.
          float sideL = clamp(0.5 + (dth + wob) / wid * 0.7, 0.0, 1.0);
          vec3 powder = mix(mix(uSnowShade, uSnowLit, 0.5), uSnowLit * 1.35, smoothstep(0.3, 0.7, billow * 0.6 + sideL * 0.4));
          float rimS = smoothstep(0.75, 1.0, q) * (1.0 - smoothstep(1.0, 1.45, q)) * body;
          vec3 coolS = col * mix(vec3(0.7), uSnowShade / max(uSnowLit, vec3(0.05)), 0.5);
          col = mix(col, col * 0.78, track * life * uSlide * 0.8);
          col = mix(col, coolS, rimS * life * uSlide * 0.8);
          col = mix(col, powder, body * across * life * uSlide);
        }
      }
    #endif
    // Aerial perspective: distance dissolves the far ranges into the haze, warmer toward the sun,
    // and the valleys fill with haze above the sea of clouds.
    float hz = (1.0 - exp(-max(dist - 1000.0, 0.0) / uHazeDist)) * (layer > 2.5 ? 0.62 : 1.0) * uHazeK;
    hz = max(hz, (1.0 - smoothstep(uSeaY, uSeaY + (uCoast > 0.5 ? 140.0 : 380.0), vPos.y)) * (uCoast > 0.5 ? 0.25 : 0.5));
    vec2 sxz = normalize(uSeaSun.xz + vec2(0.0001, 0.0));
    vec3 haze = mix(uHaze, uHazeSun, pow(max(dot(normalize(dir.xz), sxz), 0.0), 4.0) * 0.7);
    if (uLoom > 0.0 && layer > 2.5) {
      // (DECISIONS 525) A storm stands the hero up as one flat dark shape, a step lighter on its lit side, its foot gone
      // in the white and curtains of snow crossing it, never wholly over it.
      float az = atan(dir.x, -dir.z);
      float cur = snoise(vec2(az * 5.0 - uTime * 0.16, vPos.y * 0.0011 + uTime * 0.03)) * 0.5 + 0.5;
      float up = smoothstep(uSeaY, 520.0, vPos.y);
      vec3 flat3 = mix(uShape, haze, 0.06 + 0.14 * lit);
      col = mix(mix(col, haze, clamp(hz + uVeil, 0.0, 1.0)), mix(haze, flat3, up * (1.0 - 0.3 * smoothstep(0.45, 0.95, cur))), uLoom);
    } else
    col = mix(col, haze, clamp(hz + uVeil, 0.0, 1.0));
    if (uBands > 0.0) {
      // Mist lying in layers across the lower slopes (Sakura's run-in, ART.md 15: the cone a pale ghost
      // that the mist lifts off in layers): three bands between the sea and 520 m, each densest at its
      // foot and ragged along its top, and the summit clear over them. The sun's side is peach.
      float hb = clamp((vPos.y - uSeaY) / (520.0 - uSeaY), 0.0, 1.0);
      float rag = snoise(vec2(atan(dir.x, -dir.z) * 16.0, hb * 4.0)) * 0.1;
      float q = fract(hb * 3.0 + rag);
      float band = 1.0 - smoothstep(0.2, 0.62, q);
      float mist = (0.12 + 0.88 * band) * (1.0 - smoothstep(0.7, 1.0, hb));
      col = mix(col, mix(haze, uHazeSun, 0.55), clamp(mist * uBands, 0.0, 1.0));
    }
    // The crater glows (stronger at night).
    // (Through a storm it burns brighter: the one light in the ash, and the mountain's own.)
    col += uLavaColor * crater * uLava * (0.8 + 0.2 * sin(uTime * 1.3)) * (1.0 + 1.5 * uLoom);
    // (Round 9, Gullhaven: the coast's rock darkens to a wet foot at the waterline, so a shore stands on the sea.)
    if (uCoast > 0.5) col = mix(col, col * 0.55, (1.0 - smoothstep(uSeaY + 6.0, uSeaY + 40.0, vPos.y)) * 0.8);
    // The sea of clouds swallows the mountains' feet, round a billowing surface.
    if (uSea > 0.0) {
      // (Gullhaven's coast stands out of the sea on a shore, not out of billows.)
      float surf = uCoast > 0.5 ? uSeaY + 2.0 : uSeaY + seaBillow(vPos.xz, 1.0) * 60.0 + 25.0;
      float under = uCoast > 0.5 ? smoothstep(surf + 3.0, surf - 3.0, vPos.y) : smoothstep(surf + 22.0, surf - 22.0, vPos.y);
      if (under > 0.0) {
        vec4 s = seaOfClouds(dir);
        col = mix(col, s.rgb, under * s.a);
      }
    }
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** The volcano's plume: one camera-facing quad over the crater, painted as a column of billows that
 *  climbs and bends away on the wind, lit on its sun side and glowing at its foot at night. */
const PLUME_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const PLUME_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uLit;
  uniform vec3 uShade;
  uniform vec3 uHaze;
  uniform vec3 uLavaColor;
  uniform float uLava;
  uniform float uSide;
  uniform float uAlpha;
  uniform float uMode;
  uniform float uBolt;
  uniform vec3 uRim;
  varying vec2 vUv;
  ${NOISE}
  void main() {
    float y = vUv.y;
    float x = vUv.x - 0.5;
    if (uMode > 0.5) {
      // A snow banner: spindrift torn off the summit by the high wind, streaming away downwind in a
      // long, thinning flag that lifts and sags with the gusts, its turbulence racing along it. Lit
      // through by the low sun (its rim warm), the far end melting into the haze.
      float t = x * uSide / 0.49;
      if (t < -0.02 || t > 1.0) discard;
      float tt = max(t, 0.0);
      float gust = 0.65 + 0.35 * sin(uTime * 0.31 + sin(uTime * 0.13) * 2.0);
      float yc = 0.07 + tt * (0.07 + 0.05 * gust) - tt * tt * 0.07 + 0.016 * sin(tt * 8.0 - uTime * 0.7);
      float w = 0.02 + 0.13 * tt * (0.7 + 0.3 * gust);
      float dy = (y - yc) / w;
      float flow = snoise(vec2(tt * 7.0 - uTime * 0.32, y * 18.0)) * 0.6 + snoise(vec2(tt * 19.0 - uTime * 0.75, y * 41.0 + 3.0)) * 0.4;
      float dens = exp(-dy * dy * 1.2) * (0.75 + 0.55 * flow) * pow(1.0 - tt, 0.9) * smoothstep(-0.03, 0.04, t) * gust;
      float a = smoothstep(0.08, 0.45, dens) * uAlpha;
      if (a <= 0.004) discard;
      vec3 col = mix(uShade, uLit, clamp(0.55 + flow * 0.35 - dy * 0.15, 0.0, 1.0));
      col = mix(col, uRim, 0.35 * (1.0 - smoothstep(0.3, 0.8, dens)));
      col = mix(col, uHaze, 0.2 + 0.45 * tt);
      gl_FragColor = vec4(col, a * 0.85);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      return;
    }
    // The column leans downwind (away from the sun's side of the frame) and widens as it climbs.
    float cx = 0.3 * uSide * pow(y, 1.4) + 0.02 * sin(y * 7.0 - uTime * 0.25);
    float w = 0.03 + 0.17 * y;
    float d = (x - cx) / w;
    float t = uTime * 0.035;
    float n = snoise(vec2(x * 5.0, y * 3.2 - t)) * 0.55 + snoise(vec2(x * 11.0 + 3.0, y * 7.0 - t * 2.1)) * 0.3;
    float dens = exp(-d * d * 1.6) * (0.75 + 0.6 * n);
    float a = smoothstep(0.3, 0.36, dens + y * 0.1) * (1.0 - smoothstep(0.3, 0.75, y)) * smoothstep(0.0, 0.02, y);
    if (a <= 0.0) discard;
    // Sun side of each billow lit, the far side in shade, three flat values.
    float l = clamp(0.5 - d * 0.25 * uSide + n * 0.45, 0.0, 0.999) * 3.0;
    float st = (floor(l) + smoothstep(0.4, 0.6, fract(l))) / 3.0;
    vec3 col = mix(uShade, uLit, st);
    col = mix(col, uHaze, 0.3 + 0.3 * y);
    col += uLavaColor * uLava * exp(-y * 9.0) * 0.8;
    if (uBolt > 0.0) {
      // Volcanic lightning at night: every few seconds (not every time) a jagged bolt forks through
      // the ash column and the cloud flashes violet-white from inside, twice, then goes dark.
      float cyc = uTime / 2.9;
      float bid = floor(cyc);
      float bt = fract(cyc) * 2.9;
      float fire = step(0.55, fract(sin(bid * 78.233) * 43758.5453));
      float flash = fire * (exp(-bt * 12.0) + 0.7 * exp(-abs(bt - 0.2) * 34.0));
      if (flash > 0.01) {
        // The bolt zigzags down the column from high in the ash to the crater, with a fork off it.
        float hb = fract(sin(bid * 37.719) * 43758.5453);
        float zig = snoise(vec2(y * 18.0, bid)) * 0.035 + snoise(vec2(y * 55.0, bid + 3.0)) * 0.012;
        float bx = cx + (hb - 0.5) * w * 0.9 + zig;
        float top = 0.26 + hb * 0.14;
        float span = step(0.05, y) * (1.0 - smoothstep(top - 0.02, top, y));
        float bd = abs(x - bx);
        float fork = abs(x - (bx + (y - 0.17) * (hb > 0.5 ? 0.9 : -0.9) + zig * 0.6)) + step(y, 0.17) + step(0.24, y);
        float bolt = span * (smoothstep(0.0035, 0.0008, bd) + exp(-bd / 0.008) * 0.3) + smoothstep(0.0025, 0.0006, fork) * 0.8;
        col += vec3(0.78, 0.72, 1.0) * dens * flash * 0.45;
        col += vec3(0.95, 0.92, 1.0) * bolt * flash * 4.0;
        a = max(a, min(1.0, bolt * flash));
      }
    }
    gl_FragColor = vec4(col, a * uAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** A grid of polar bands for the given tier: position holds (azimuth fraction, distance fraction,
 *  layer), and the hero patch is layer 3 (spoke angle fraction, distance from the summit). */
function buildGrid(tier: 'low' | 'medium' | 'high'): BufferGeometry {
  const g = GRID[tier];
  const parts: Array<{ band: Band; layer: number; pow: number }> = [];
  g.bands.forEach((b, i) => {
    if (b) parts.push({ band: b, layer: i, pow: 1 });
  });
  parts.push({ band: g.hero, layer: 3, pow: 1.5 });
  let verts = 0;
  let tris = 0;
  for (const p of parts) {
    verts += (p.band.seg + 1) * (p.band.rows + 1);
    tris += p.band.seg * p.band.rows * 2;
  }
  const pos = new Float32Array(verts * 3);
  const idx = verts > 65535 ? new Uint32Array(tris * 3) : new Uint16Array(tris * 3);
  let v = 0;
  let k = 0;
  for (const p of parts) {
    const { seg, rows } = p.band;
    const start = v;
    for (let j = 0; j <= rows; j++) {
      const t = Math.pow(j / rows, p.pow);
      for (let i = 0; i <= seg; i++) {
        pos[v * 3] = i / seg;
        pos[v * 3 + 1] = t;
        pos[v * 3 + 2] = p.layer;
        v++;
      }
    }
    const w = seg + 1;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < seg; i++) {
        const a = start + j * w + i;
        idx[k++] = a;
        idx[k++] = a + w;
        idx[k++] = a + 1;
        idx[k++] = a + 1;
        idx[k++] = a + w;
        idx[k++] = a + w + 1;
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setIndex(new BufferAttribute(idx, 1));
  return geo;
}

export class Massif {
  readonly root = new Object3D();
  private mesh: Mesh;
  private mat: ShaderMaterial;
  private plume: Mesh;
  private plumeMat: ShaderMaterial;
  private tier: 'low' | 'medium' | 'high' = 'high';
  private peak: HeroPeak = 'summit';
  private heroAz = 0;
  /** The hero peak's compass bearing, or null on a mountain with none (the lens frames it: camera.ts swing). */
  get peakAz(): number | null {
    return HERO_REACH[this.peak] > 0 ? this.heroAz : null;
  }
  /** The plume's strength: the volcano's always, a summit's snow banner per mood (0 hides it). */
  private banner = 0;

  constructor(seed: number, readonly sea: SeaUniforms) {
    const sx = ((seed * 0.6180339) % 1) * 40 - 20;
    const sy = ((seed * 0.4142135) % 1) * 40 - 20;
    this.mat = new ShaderMaterial({
      side: DoubleSide,
      // (Round 10, the smooth2 lane: its share of a cold compile's time, for the title's wait: world.ts warmProgress.)
      userData: { compileCost: 1.5 },
      uniforms: {
        ...sea,
        uTime: shared.uTime,
        uSeed: { value: new Vector2(sx, sy) },
        uSunAz: { value: 0 },
        uSunCap: { value: 0.1 },
        uHeroAz: { value: 0.4 },
        uPeak: { value: 0 },
        uRange: { value: new Vector4(...RANGE.summit) },
        uReach: { value: 1 },
        uLight: { value: new Vector3(0, 1, 0) },
        uSnowLit: { value: new Color() },
        uSnowShade: { value: new Color() },
        uRockLit: { value: new Color() },
        uRockShade: { value: new Color() },
        uIce: { value: new Color() },
        uHaze: { value: new Color() },
        uHazeSun: { value: new Color() },
        uGlow: { value: new Color() },
        uGlowK: { value: 0 },
        uGlowLine: { value: -6000 },
        uVeil: { value: 0 },
        uLoom: { value: 0 },
        uShape: { value: new Color() },
        uBands: { value: 0 },
        uLava: { value: 0 },
        uFlow: { value: 0 },
        uLavaColor: { value: new Color('#FF6A2A') },
        uSnowY: { value: -250 },
        uHazeDist: { value: 5200 },
        uHazeK: { value: 1 },
        uSweep: { value: 0 },
        uSlide: { value: 0 },
        uFaceTh: { value: 0 },
        uCoast: { value: 0 },
      },
      defines: { SEA_Q: 1 },
      vertexShader: VERT,
      fragmentShader: FRAG,
    });
    this.mesh = new Mesh(buildGrid('high'), this.mat);
    this.mesh.frustumCulled = false;
    // Drawn after the world's opaque draws and before the dome (round 12: on every tier): it writes depth (its ranges
    // hide each other), and at 1.35 km and more it never hides anything nearer, so what the world covers of it is never
    // shaded.
    this.mesh.renderOrder = lowCut('sky') ? MASSIF_LATE : MASSIF_FIRST;
    this.root.add(this.mesh);

    this.plumeMat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: {
        uTime: shared.uTime,
        uLit: { value: new Color() },
        uShade: { value: new Color() },
        uHaze: { value: new Color() },
        uLavaColor: { value: new Color('#FF6A2A') },
        uLava: { value: 0 },
        uSide: { value: 1 },
        uAlpha: { value: 0.92 },
        uMode: { value: 0 },
        uBolt: { value: 0 },
        uRim: { value: new Color() },
      },
      vertexShader: PLUME_VERT,
      fragmentShader: PLUME_FRAG,
    });
    // 2.6 km wide and 1.7 km tall, its foot in the crater.
    const pg = new PlaneGeometry(2600, 1700);
    pg.translate(0, 850, 0);
    this.plume = new Mesh(pg, this.plumeMat);
    this.plume.frustumCulled = false;
    this.plume.visible = false;
    this.root.add(this.plume);
  }

  private veil = 0;
  private loom = 0;

  /** DECISIONS 525: a bolt opens the storm by `k` (0 to 1): the ranges and the hero stand clear for a beat. */
  setStorm(k: number): void {
    this.mat.uniforms.uVeil.value = this.veil * (1 - 0.9 * k);
    this.mat.uniforms.uLoom.value = this.loom * (1 - k);
  }

  setPalette(p: Palette): void {
    const u = this.mat.uniforms;
    const disk = p.diskDir;
    const sunAz = Math.atan2(disk.x, -disk.z);
    const sunEl = Math.asin(Math.max(-1, Math.min(1, disk.y)));
    u.uSunAz.value = sunAz;
    // Crests under the disc stay about 2.5 degrees below its centre (no cap when there is no disc).
    u.uSunCap.value = p.sunDisc > 0 || p.moon ? Math.tan(Math.max(0.3 * (Math.PI / 180), sunEl - 2.5 * (Math.PI / 180))) : -1;
    // The hero stands on the far side of the fall line from the sun, unless the palette pins it: a sun
    // that moves over a run must not make the mountain jump across the sky.
    const heroDeg = p.massif.heroAz || (sunAz >= 0 ? -HERO_AZ : HERO_AZ);
    const side = heroDeg < 0 ? -1 : 1;
    this.heroAz = heroDeg * (Math.PI / 180);
    u.uHeroAz.value = this.heroAz;
    this.peak = p.massif.peak;
    u.uPeak.value = PEAK_ID[this.peak];
    u.uCoast.value = this.peak === 'coast' ? 1 : 0;
    (u.uRange.value as Vector4).set(...RANGE[this.peak]);
    u.uReach.value = HERO_REACH[this.peak];
    // The panorama's own light: the sun's bearing swung out to the side and lifted, so the faces
    // turned toward the lens are split into a lit and a shaded side instead of all backlit.
    const laz = sunAz - side * 1.0;
    const lel = Math.max(sunEl, 0.06) + 0.32;
    (u.uLight.value as Vector3).set(Math.sin(laz) * Math.cos(lel), Math.sin(lel), -Math.cos(laz) * Math.cos(lel)).normalize();
    const sunTint = new Color().copy(p.sunColor);
    (u.uSnowLit.value as Color).copy(p.snowLit).lerp(p.rim, 0.25).multiply(sunTint.lerp(new Color(1, 1, 1), 0.5));
    (u.uSnowShade.value as Color).copy(p.snowShade).lerp(p.skyHorizon, 0.12);
    // Lit rock keeps its own hue (the glacier's blue, the volcano's ash) with a touch of the sun.
    (u.uRockLit.value as Color).copy(p.massif.rock).lerp(p.sunColor, 0.2).multiplyScalar(1.35);
    (u.uRockShade.value as Color).copy(p.massif.rock).lerp(p.snowDeep, 0.4).multiplyScalar(0.75);
    (u.uIce.value as Color).copy(p.snowLit).lerp(p.hemiSky, 0.4);
    // (Round 7: the far plane's own air, so the ranges go to the mountain's blue and not to a paler fog.)
    const haze = (u.uHaze.value as Color).copy(p.air.far).lerp(p.skyHorizon, 0.4);
    if (p.mist) haze.lerp(p.mist, 0.35 * p.mistK);
    (u.uHazeSun.value as Color).copy(p.skyHorizon).lerp(p.sunColor, 0.25);
    (u.uGlow.value as Color).copy(p.massif.glow);
    u.uGlowK.value = p.massif.glowK;
    u.uGlowLine.value = p.massif.glowLine;
    this.veil = p.massif.veil;
    this.loom = p.massif.loom;
    u.uVeil.value = this.veil;
    u.uLoom.value = this.loom;
    (u.uShape.value as Color).copy(p.massif.shape);
    u.uBands.value = p.massif.bands;
    // At night the silhouettes hold: the ranges keep more of their dark value against the horizon glow.
    u.uHazeK.value = p.moon ? 0.6 : 1;
    u.uLava.value = p.massif.lava;
    u.uFlow.value = p.massif.flow;
    u.uSnowY.value = this.peak === 'volcano' ? -60 : this.peak === 'fang' ? -380 : -260;
    paletteSea(this.sea, p);

    const pu = this.plumeMat.uniforms;
    (pu.uLit.value as Color).copy(p.clouds.lit).lerp(p.fog, 0.35);
    (pu.uShade.value as Color).copy(p.clouds.shade).lerp(p.massif.rock, 0.35);
    (pu.uHaze.value as Color).copy(haze);
    pu.uLava.value = p.massif.lava;
    pu.uSide.value = side;
    const volcano = this.peak === 'volcano';
    // Off the other summits the same quad flies a snow banner instead (one draw either way).
    pu.uMode.value = volcano ? 0 : 1;
    this.banner = volcano ? 1 : p.atmo.banner * (1 - p.massif.veil);
    pu.uAlpha.value = volcano ? 0.92 * (1 - p.massif.veil * (1 - p.massif.loom)) : Math.min(1, this.banner);
    if (!volcano) {
      (pu.uLit.value as Color).copy(p.clouds.lit).lerp(p.snowLit, 0.5);
      (pu.uShade.value as Color).copy(p.snowShade).lerp(p.clouds.shade, 0.4).lerp(haze, 0.25);
    }
    (pu.uRim.value as Color).copy(p.clouds.rim).lerp(p.sunColor, 0.3);
    // Lightning only in the volcano's night plume (its crater glows brightest then).
    pu.uBolt.value = volcano && p.massif.lava >= 0.75 ? 1 : 0;
    // The face of the hero turned to the lens (the polar patch's angle that points back at it), where
    // the distant avalanches run.
    u.uFaceTh.value = Math.atan2(Math.cos(this.heroAz), -Math.sin(this.heroAz));
    u.uSlide.value = p.atmo.slide * (1 - p.massif.veil);
    u.uSweep.value = Math.min(0.6, p.atmo.sweep * p.clouds.shadow * 1.7);
    this.placePlume();
  }

  /** The hero summit's height (metres from the lens's level), where its banner leaves the ridge. */
  private static readonly SUMMIT_Y: Record<HeroPeak, number> = { summit: 1500, horns: 1840, fang: 2100, volcano: VOLCANO_TOP - 20, cone: 1300, hills: 400, coast: 400, vale: 250 };

  private placePlume(): void {
    const show = this.tier !== 'low' && this.banner > 0.01;
    this.plume.visible = show;
    if (!show) return;
    const hx = Math.sin(this.heroAz) * HERO_DIST;
    const hz = -Math.cos(this.heroAz) * HERO_DIST;
    // The fang's tip leans out from over its foot, and its banner leaves from the tip.
    const lean = this.peak === 'fang' ? FANG_LEAN * Math.sign(this.heroAz) : 0;
    // The volcano's column rises from the crater; a banner's quad hangs with the summit 150 m up it.
    this.plume.position.set(hx + Math.cos(this.heroAz) * lean, this.peak === 'volcano' ? Massif.SUMMIT_Y.volcano : Massif.SUMMIT_Y[this.peak] - 150, hz + Math.sin(this.heroAz) * lean);
    // Faces the lens (at the root's origin).
    this.plume.rotation.set(0, Math.atan2(-hx, -hz), 0);
  }

  setDetail(tier: 'low' | 'medium' | 'high'): void {
    // (Round 10, the low lane: on Low the ranges are drawn after the world's opaque draws. They stand 1.35 to 5 km off and
    // write depth, so the world in front hides them either way; drawn first they were shaded under it too. Round 12, the
    // g1 lane: on every tier, 1.7 ms of Medium's frame at 1280x720 on Pinecrest, notes/r12-g0.md.)
    this.mesh.renderOrder = lowCut('sky') ? MASSIF_LATE : MASSIF_FIRST;
    if (tier === this.tier) return;
    this.tier = tier;
    this.mesh.geometry.dispose();
    this.mesh.geometry = buildGrid(tier);
    const q = tier === 'low' ? 0 : 1;
    if (this.mat.defines.SEA_Q !== q) {
      this.mat.defines.SEA_Q = q;
      this.mat.needsUpdate = true;
    }
    this.placePlume();
  }
}
