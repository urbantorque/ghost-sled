import { AddEquation, AdditiveBlending, BufferAttribute, BufferGeometry, Color, CustomBlending, DynamicDrawUsage, Mesh, NormalBlending, Object3D, OneFactor, OneMinusSrcAlphaFactor, Points, ShaderMaterial, Vector2, Vector3 } from 'three';
import type { Course } from '../sim/course';
import { BUDGET, byTier, fx, setFxBudget } from './fxhub';
import { makeToonMaterial, shared } from './materials';
import { giftGeometry } from './meshes';
import { roosterK } from './speedfeel';

// CPU-simulated point particles in two blend layers (powder and glow), plus a GPU-animated
// weather volume that follows the camera (snowfall, blizzard streaks, petals, embers, wisps).
// Particles live in flat typed arrays (no per-particle objects). Powder is three populations: crisp
// sunlit grains that stretch along their motion through the lens, billows (lumpy clumps of thrown
// powder with a feathered edge, a sunlit crest and rim and a periwinkle belly, the body of a rooster
// tail or a landing burst) and a few large, faint mist puffs. All take their colours from the mood's snow and
// sun, so spray is lavender with an ember rim on Comet Night and icy on Glass Ice.

const KIND_GRAIN = 0;
const KIND_STEAM = 1;
const KIND_MIST = 2;
/** Billows carry a per-particle seed (for their lumpy outline) in the fraction: 3 to 3.9. */
const KIND_PUFF = 3;
const puffKind = () => KIND_PUFF + Math.random() * 0.9;
/** A dab of gouache: a billow's shading, but it may hang far from the rider, up in the sky, and paint
 *  large (a firework's bloom over the square). Its seed is in the fraction too: 4 to 4.4. */
const dabKind = () => 4 + Math.random() * 0.4;
/** Shaped bits that tumble (their seed in the fraction, as billows): in the powder layer a ribbon of
 *  confetti or a coin, in the glow layer a petal of spectral glass or a soft flare of light. */
const KIND_CONFETTI = 5;
const KIND_COIN = 6;
const KIND_PETAL = 5;
const KIND_FLARE = 6;
const seeded = (k: number) => k + Math.random() * 0.95;
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The chase camera's velocity, so sprites stretch along motion as seen through the lens. */
const camVel = new Vector3();

/** The chase camera's velocity (read-only), for other lens-space sprites (nearfield.ts). */
export function cameraVelocity(): Vector3 {
  return camVel;
}

/** Point-size scale in device pixels (the viewport height times the pixel ratio, times 0.9). */
let lensScale = 600;
export function lensPx(): number {
  return lensScale;
}

const ATTRS = ['position', 'aVel', 'aColor', 'aSize', 'aAlpha', 'aKind'] as const;

class Layer {
  readonly points: Points;
  private n = 0;
  private cap: number;
  private ring = 0;
  /** How much fuller a billow is drawn (Low throws under half as many: each one carries more of the plume). */
  fat = 1;
  // Simulation state, one slot per particle.
  private x: Float32Array;
  private y: Float32Array;
  private z: Float32Array;
  private vx: Float32Array;
  private vy: Float32Array;
  private vz: Float32Array;
  private life: Float32Array;
  private max: Float32Array;
  private s0: Float32Array;
  private s1: Float32Array;
  private a: Float32Array;
  private grav: Float32Array;
  private drag: Float32Array;
  /** The carrier: drag pulls a particle toward this velocity, not toward rest. Spray thrown off a
   *  fast sled keeps riding along beside it for a moment instead of stopping dead in the air. */
  private cv: Float32Array;
  private rgbk: Float32Array;
  // GPU buffers.
  private geo: BufferGeometry;
  private attrs: BufferAttribute[];
  private pos: Float32Array;
  private vel: Float32Array;
  private col: Float32Array;
  private size: Float32Array;
  private alpha: Float32Array;
  private kind: Float32Array;

  constructor(
    private capMax: number,
    additive: boolean,
  ) {
    this.cap = capMax;
    const f = () => new Float32Array(capMax);
    this.x = f();
    this.y = f();
    this.z = f();
    this.vx = f();
    this.vy = f();
    this.vz = f();
    this.life = f();
    this.max = f();
    this.s0 = f();
    this.s1 = f();
    this.a = f();
    this.grav = f();
    this.drag = f();
    this.cv = new Float32Array(capMax * 3);
    this.rgbk = new Float32Array(capMax * 4);
    this.geo = new BufferGeometry();
    this.pos = new Float32Array(capMax * 3);
    this.vel = new Float32Array(capMax * 3);
    this.col = new Float32Array(capMax * 3);
    this.size = f();
    this.alpha = f();
    this.kind = f();
    this.geo.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage));
    this.geo.setAttribute('aVel', new BufferAttribute(this.vel, 3).setUsage(DynamicDrawUsage));
    this.geo.setAttribute('aColor', new BufferAttribute(this.col, 3).setUsage(DynamicDrawUsage));
    this.geo.setAttribute('aSize', new BufferAttribute(this.size, 1).setUsage(DynamicDrawUsage));
    this.geo.setAttribute('aAlpha', new BufferAttribute(this.alpha, 1).setUsage(DynamicDrawUsage));
    this.geo.setAttribute('aKind', new BufferAttribute(this.kind, 1).setUsage(DynamicDrawUsage));
    this.attrs = ATTRS.map((name) => this.geo.getAttribute(name) as BufferAttribute);
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: additive ? AdditiveBlending : NormalBlending,
      uniforms: {
        uScale: { value: 600 },
        uCamVel: { value: camVel },
        uSunDir: shared.uSunDir,
        uSunColor: shared.uSunColor,
        uSnowLit: shared.uSnowLit,
        uSnowShade: shared.uSnowShade,
        uSnowDeep: shared.uSnowDeep,
        uRim: shared.uRim,
        uFog: shared.uFog,
        uFogNear: shared.uFogNear,
        uFogFar: shared.uFogFar,
        uFocus: shared.uFocus,
        uLanternPos: shared.uLanternPos,
        uLanternColor: shared.uLanternColor,
        uLantern: shared.uLantern,
        uTime: shared.uTime,
      },
      defines: additive ? { ADD: 1 } : {},
      vertexShader: /* glsl */ `
        attribute vec3 aVel;
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        attribute float aKind;
        uniform float uScale;
        uniform vec3 uCamVel;
        uniform vec3 uSunDir;
        uniform vec3 uFocus;
        uniform vec3 uLanternPos;
        uniform float uLantern;
        uniform float uFogNear;
        uniform float uFogFar;
        uniform float uTime;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vFog;
        varying float vKind;
        varying vec2 vAxis;
        varying float vRatio;
        varying vec3 vSun;
        varying float vLamp;
        varying vec2 vLampDir;
        varying float vFlip;
        varying float vGlint;
        void main() {
          vColor = aColor;
          vKind = aKind;
          // One grain in ten is a crystal that catches the key light: which ones changes as the spray
          // moves through the air (by where a grain is, in hand-wide cells), so a plume glitters.
          vGlint = step(0.9, fract(sin(dot(floor(position.xyz * 7.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453));
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float depth = max(-mv.z, 0.05);
          vFog = smoothstep(uFogNear, uFogFar, depth);
          float size = aSize * uScale / max(depth, 0.5);
          // Shaped bits (confetti, coins, glass petals, a flare) tumble: each spins on screen at its own
          // rate and flips through its face (vFlip: 1 face on, 0 edge on), from its seed.
          bool shaped = aKind > 4.5;
          bool dab = aKind > 3.95 && aKind < 4.5;
          float sd = fract(aKind);
          float spin = sd * 6.2832 + uTime * (4.0 + sd * 6.0) * (sd > 0.47 ? 1.0 : -1.0);
          vFlip = abs(cos(uTime * (6.0 + sd * 8.0) + sd * 19.0));
          // Nothing blurs into a bokeh blob right in front of the lens. Mist puffs fade out sooner,
          // over the near half of the way to the rider (so a closer chase camera keeps the plume
          // around the rider in full); grains and billows hold until about a third of the way.
          vec4 rv = viewMatrix * vec4(uFocus, 1.0);
          float zr = max(-rv.z, 3.0);
          float a = aAlpha * (shaped ? smoothstep(zr * 0.3, zr * 0.6, depth) : aKind > 1.5 && aKind < 2.5 ? smoothstep(zr * 0.4, zr * 0.75, depth) : aKind < 0.5 ? smoothstep(zr * 0.22, zr * 0.55, depth) : aKind > 2.5 ? smoothstep(zr * 0.48, zr * 0.82, depth) : smoothstep(1.2, 3.4, depth));
          // Never a veil over the hero: powder between the lens and the rider, over the rider's outline
          // on screen (sled to beanie, about 0.6 m either side of its middle), thins to a fifth. Beside
          // the rider it keeps its full strength (a 3D radius here hid the whole rooster tail), and
          // behind it the rider's own depth hides it.
          float over = 0.0;
          float beside = 0.0;
          if (rv.z < -0.5 && mv.z < -0.05) {
            float ov = length((mv.xy / -mv.z - rv.xy / -rv.z) * -rv.z / vec2(0.62, 1.0));
            over = (1.0 - smoothstep(0.75, 1.15, ov)) * smoothstep(0.1, 0.6, mv.z - rv.z);
            // Beside the rider at about its own depth (its rooster tail, its landing burst), a billow
            // touching its outline on screen (grown by the billow's own size) stays small and sparse,
            // so the rider is never buried in powder and stays the second-clearest thing in the frame.
            beside = (1.0 - smoothstep(0.95, 1.75, ov)) * (1.0 - smoothstep(0.8, 2.2, abs(mv.z - rv.z)));
          }
          vAxis = vec2(1.0, 0.0);
          vRatio = 1.0;
          vSun = vec3(0.0, 0.0, 1.0);
          vLamp = 0.0;
          vLampDir = vec2(0.0, 1.0);
          if (shaped) {
            vAxis = vec2(cos(spin), sin(spin));
            // A petal is a slim pointed leaf, a confetti ribbon a narrow strip; a coin is a disc that
            // thins to its edge as it flips.
            vRatio = aKind > 5.5 ? max(0.16, vFlip) : 0.34;
          }
          #ifdef ADD
            // Motes stay small: a big additive sprite near the lens is a blot of light, not a glint. A
            // glass petal may be a little bigger, and a flare is a soft burst of light round a moment.
            size = min(size, uScale * (shaped ? (aKind > 5.5 ? 0.2 : 0.05) : 0.032));
            // Sparkles stay out of the rider's silhouette (petals and flares wholly: contract C10).
            a *= 1.0 - (shaped ? 0.97 : 0.7) * over;
            // Petals and flares stay down by the snow: above the lens's own height they hang in the sky,
            // where a glass petal read as a stray glyph and a flare as a second sun.
            if (shaped) a *= 1.0 - smoothstep(cameraPosition.y - 0.5, cameraPosition.y, position.y);
          #else
            a *= 1.0 - (shaped ? 0.95 : 0.8) * over;
            // Billows belong to the burst or plume round the rider: one that has drifted a few metres off
            // (a drift carried it out over the slope) thins away rather than hanging in the air.
            if (aKind > 2.5 && !shaped && !dab) a *= 1.0 - smoothstep(2.5, 4.8, distance(position, uFocus));
            // Grains stay crisp specks and billows small clumps; only mist and steam grow into soft puffs.
            size = min(size, uScale * (shaped ? 0.04 : dab ? 0.17 : aKind > 2.5 ? 0.075 : aKind > 0.5 ? 0.085 : 0.032));
            if (aKind > 2.5 && !shaped && !dab) {
              size *= mix(1.0, 0.55, beside);
              a *= mix(1.0, 0.4, beside);
            }
            // A sub-pixel grain would shimmer: hold it at two pixels and thin it out instead.
            float minPx = 2.0 * uScale / 720.0;
            if (size < minPx) {
              a *= size / minPx;
              size = minPx;
            }
            if (aKind < 0.5) {
              // Dark grit (a hazard's slate chips, the avalanche's debris flecks) stays down on the snow:
              // above the lens's own height it is up against the sky, where a dark fleck read as a flying
              // disc (a phone's chase camera looks down, so that is high on its screen).
              if (dot(aColor, vec3(0.3, 0.59, 0.11)) < 0.6) a *= 1.0 - smoothstep(cameraPosition.y - 0.9, cameraPosition.y - 0.2, position.y);
              // Stretch along the motion relative to the lens over a short virtual shutter. Only
              // fast, fresh spray streaks: powder that has settled stays a speck rather than smearing
              // into a flat disc as the camera races past it.
              float fresh = smoothstep(1.5, 6.0, length(aVel));
              // Spray that has nearly come to rest shrinks to a speck and thins out instead of lying
              // about as white pellets (near the lens they would be the biggest shapes in the snow).
              a *= mix(0.25, 1.0, fresh);
              // Fine specks, not a field of matching ovals (a few hundred same-sized grains read as
              // cotton balls): the billows carry the body of a plume.
              size = min(size, uScale * mix(0.006, 0.014, fresh));
              vec4 c0 = projectionMatrix * mv;
              vec4 c1 = projectionMatrix * modelViewMatrix * vec4(position + (aVel - uCamVel) * 0.02 * fresh, 1.0);
              if (c1.w > 0.1 && c0.w > 0.1) {
                vec2 px = (c1.xy / c1.w - c0.xy / c0.w) * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0) * (uScale / 0.9) * 0.5;
                float len = length(px);
                float longAxis = min(clamp(size + len, size, size * 3.0), max(uScale * 0.045, size));
                if (len > 0.5) vAxis = vec2(px.x, -px.y) / len;
                // A streak is thinner than the grain it smears out.
                float thin = mix(1.0, 0.65, smoothstep(1.0, 3.0, longAxis / size));
                vRatio = size * thin / max(longAxis, 0.001);
                a *= mix(1.0, 0.8, 1.0 - vRatio);
                size = longAxis;
              }
            }
            // Steam rises as tall, thin wisps.
            if (aKind > 0.5 && aKind < 1.5) {
              vAxis = vec2(0.0, 1.0);
              vRatio = 0.45;
            }
            vSun = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
            if (uLantern > 0.0) {
              vLamp = uLantern * pow(clamp(1.0 - distance(position, uLanternPos) / 15.0, 0.0, 1.0), 2.0);
              // Which way the lantern lies on screen, so only the side of a puff facing it turns amber.
              vec2 ld = (viewMatrix * vec4(uLanternPos - position, 0.0)).xy;
              vLampDir = ld / max(length(ld), 0.001);
            }
          #endif
          vAlpha = a;
          gl_PointSize = size;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunColor;
        uniform vec3 uSnowLit;
        uniform vec3 uSnowShade;
        uniform vec3 uSnowDeep;
        uniform vec3 uRim;
        uniform vec3 uFog;
        uniform vec3 uLanternColor;
        uniform float uLantern;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vFog;
        varying float vKind;
        varying vec2 vAxis;
        varying float vRatio;
        varying vec3 vSun;
        varying float vLamp;
        varying vec2 vLampDir;
        varying float vFlip;
        varying float vGlint;
        float hash2(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float vnoise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          #ifdef ADD
            if (vKind > 5.5) {
              // A flare: a soft round bloom of light with a hot heart and no rays, gone in a blink.
              float fd = length(c) * 2.0;
              float fa = (exp(-fd * fd * 5.0) * 0.85 + (1.0 - smoothstep(0.2, 1.0, fd)) * 0.18) * vAlpha;
              if (fa < 0.01) discard;
              gl_FragColor = vec4(vColor * fa, fa);
              #include <colorspace_fragment>
              return;
            }
            if (vKind > 4.5) {
              // A petal of spectral glass: a pointed leaf with a bright rim and a faint tinted core,
              // its rim catching the light as it tumbles (glass, never a solid flake).
              vec2 pp = vec2(-vAxis.y, vAxis.x);
              vec2 q = vec2(dot(c, vAxis), dot(c, pp)) * 2.0;
              float edge = vRatio * (1.0 - q.x * q.x);
              float din = edge - abs(q.y);
              if (din <= 0.0) discard;
              float rim = 1.0 - smoothstep(0.0, 0.09 + 0.1 * vRatio, din);
              float pa = (0.22 + rim * (0.7 + 0.6 * vFlip)) * vAlpha * smoothstep(0.0, 0.04, din);
              if (pa < 0.01) discard;
              gl_FragColor = vec4(vColor * pa, pa);
              #include <colorspace_fragment>
              return;
            }
            // A glinting mote of light: a hot core in a soft round halo, with no rays. Four-point star
            // sprites hanging in the air read as stock clip-art twinkles pasted over the painting;
            // the snow keeps its own rayed glints (materials.ts).
            float d = length(c) * 2.0;
            float core = smoothstep(0.4, 0.0, d);
            float halo = smoothstep(1.0, 0.15, d);
            float a = clamp(core * core * 1.15 + halo * halo * 0.3, 0.0, 1.0) * vAlpha;
            if (a < 0.01) discard;
            gl_FragColor = vec4(vColor * a, a);
          #else
            // An ellipse along the motion axis, mapped back to a unit disc.
            vec2 perp = vec2(-vAxis.y, vAxis.x);
            vec2 q = vec2(dot(c, vAxis), dot(c, perp) / vRatio) * 2.0;
            float r2 = dot(q, q);
            if (r2 > 1.0) discard;
            float r = sqrt(r2);
            // Where this fragment sits across the sprite, y up, against the sun's direction on screen.
            vec2 cp = vAxis * q.x + perp * q.y;
            vec2 sun2 = vSun.xy / max(length(vSun.xy), 0.001);
            float side = dot(vec2(cp.x, -cp.y), sun2);
            // A low sun ahead of the lens backlights the spray: it glows (forward scattering).
            float back = pow(clamp(-vSun.z, 0.0, 1.0), 1.5);
            vec3 litCol = mix(uSnowLit, vec3(1.0, 0.95, 0.86), 0.35) * uSunColor;
            // Sunlit powder is cream with only a trace of the sun's hue: under a gold sun (Glass Ice)
            // the full colour turned a plume into mustard-yellow crumbs.
            litCol = mix(litCol, vec3(dot(litCol, vec3(0.3, 0.59, 0.11))), 0.55);
            // Under a dim moon, powder still reads a step brighter than the snow it is thrown over.
            litCol *= 1.0 + 0.8 * smoothstep(0.6, 0.25, dot(litCol, vec3(0.3, 0.59, 0.11)));
            vec3 shadeCol = mix(uSnowShade, uSnowLit, 0.35);
            // (Round 8: thrown snow is snow. Under a dark shade (Ember's plum, a night's) a puff's shaded side
            // went to a grey that read as smoke; it keeps its hue but never falls under 0.6 of the lit
            // powder's value, so powder reads as powder on every mountain.)
            float litV = dot(litCol, vec3(0.3, 0.59, 0.11));
            // (Lifted toward the lit powder, not scaled in its own hue: scaled, Ember's plum became a lavender puff
            // that clashed with the orange light.)
            shadeCol = mix(shadeCol, litCol * 0.72, clamp(1.0 - dot(shadeCol, vec3(0.3, 0.59, 0.11)) / max(0.6 * litV, 0.001), 0.0, 1.0));
            vec3 col;
            float a;
            // How much of this fragment faces the sled lantern (Lantern Night), set per kind below.
            float lampK = 0.5;
            if (vKind > 4.5) {
              // A tumbling ribbon of confetti (a strip) or a coin (a disc thinning to its edge as it
              // flips): its face flashes as it turns to the light and dims edge on, shaded a little
              // cooler on its far side like everything else in the painting.
              vec2 pp = vec2(-vAxis.y, vAxis.x);
              vec2 q = vec2(dot(c, vAxis), dot(c, pp)) * 2.0;
              float coin = step(5.5, vKind);
              float ins = coin > 0.5
                ? 1.0 - smoothstep(0.82, 1.0, length(vec2(q.x, q.y / vRatio)))
                : (1.0 - smoothstep(0.84, 1.0, abs(q.x))) * (1.0 - smoothstep(vRatio * 0.7, vRatio, abs(q.y)));
              a = vAlpha * ins;
              if (a < 0.01) discard;
              float face = mix(0.5, 1.12, vFlip);
              col = mix(vColor * mix(uSnowShade, vec3(1.0), 0.55), vColor * uSunColor * 1.1, smoothstep(0.25, 0.85, vFlip)) * face;
              // A coin's rim is a darker gold ring, and face on it glints white-gold.
              float cr = length(vec2(q.x, q.y / vRatio));
              col *= mix(1.0, 0.72, coin * smoothstep(0.55, 0.85, cr));
              col += vec3(1.0, 0.92, 0.7) * coin * pow(vFlip, 10.0) * 0.9 * (1.0 - smoothstep(0.2, 0.7, cr));
            } else if (vKind > 2.5) {
              // A billow of thrown powder, lit like a small cloud: its crest (the top and the sun side)
              // catches the light a step above the lit snow it flies over, its underside falls into the
              // mood's periwinkle shade (moon blue at night), and a sunlit rim runs round its sunward
              // edge. Its edge is feathered, powder thinning out into the air: a crisp round ball of one
              // value read as a cotton ball.
              float seed = fract(vKind) * 11.0;
              float ang = atan(c.y, c.x);
              float rr = length(c) * 2.0;
              float edge = 0.88 + 0.07 * sin(ang * 5.0 + seed * 5.7) + 0.04 * sin(ang * 8.0 - seed * 3.1);
              // Broken up by two octaves of noise, so a billow frays into grains at its rim like thrown
              // powder instead of ending in a smooth round outline.
              float fray = vnoise2(c * 7.0 + seed * 3.7) * 0.62 + vnoise2(c * 15.0 - seed * 2.3) * 0.38;
              a = vAlpha * smoothstep(edge, edge * 0.45, rr + (fray - 0.5) * 0.55);
              if (a < 0.01) discard;
              // A sphere normal with y up the screen (gl_PointCoord runs down).
              vec3 nrm = vec3(c.x * 2.0, -c.y * 2.0, sqrt(max(1.0 - rr * rr, 0.0)));
              vec2 sun2 = vSun.xy / max(length(vSun.xy), 0.001);
              float crestK = smoothstep(-0.05, 0.55, nrm.y * 0.6 + dot(nrm.xy, sun2) * 0.45);
              vec3 belly = mix(uSnowShade, uSnowDeep, 0.25);
              // A thinning billow (old, or drifting off) disperses: its belly lightens toward the crest,
              // so it never lingers as a grey smudge on the snow.
              belly = mix(mix(uSnowShade, uSnowLit, 0.55), belly, smoothstep(0.12, 0.55, vAlpha));
              // The crest is the lit snow's own cream, a step brighter, with only a trace of the sun's hue
              // (a gold sun turned whole plumes into yellow puffs).
              vec3 crestC = mix(litCol, vec3(dot(litCol, vec3(0.3, 0.59, 0.11))), 0.7) * 1.15;
              // (Round 8: the belly never under 0.55 of the crest's value: on Ember a billow was smoke.)
              belly = mix(belly, crestC * 0.66, clamp(1.0 - dot(belly, vec3(0.3, 0.59, 0.11)) / max(0.55 * dot(crestC, vec3(0.3, 0.59, 0.11)), 0.001), 0.0, 1.0));
              col = mix(belly, crestC, crestK) * vColor;
              // The sunlit rim, brightest when a low sun backlights the plume (forward scattering).
              // (Round 7: the rim takes the key light's own colour and, backlit, burns past white, so it
              // is what the bloom picks out of a plume: gold at golden hour, lemon on Frostfang, orange
              // under Ember's deck. The body stays the snow's cream.)
              vec3 rimC = mix(litCol, uSnowLit * uSunColor, 0.6);
              col += rimC * smoothstep(0.45, 0.85, rr) * smoothstep(-0.1, 0.7, dot(nrm.xy, sun2)) * (0.38 + 1.25 * back);
              lampK = smoothstep(-0.3, 0.7, dot(nrm.xy, vLampDir) * 0.8 + nrm.z * 0.2);
            } else if (vKind > 1.5) {
              // Mist: a soft sunlit veil with no edge, lit a little more on the sun side. Under a dim
              // moon it would read as smoke, so it thins out unless the lantern lights it.
              float k = 1.0 - r2;
              float bright = clamp(dot(uSnowLit * uSunColor, vec3(0.3, 0.59, 0.11)) * 1.4 + vLamp, 0.0, 1.0);
              a = vAlpha * k * k * mix(0.25, 1.0, bright);
              col = mix(shadeCol, litCol, 0.7 + 0.3 * side) * vColor * (1.0 + 0.2 * back);
              // A puff of spray sits in its own shade underneath, so it reads as a volume over lit snow.
              col = mix(col, mix(uSnowShade, uSnowLit, 0.25) * vColor, smoothstep(0.0, 0.9, cp.y) * 0.45);
            } else if (vKind > 0.5) {
              // Vent steam: a faint, soft wisp with no edge at all.
              float k = 1.0 - r2;
              a = vAlpha * k * k;
              col = mix(uSnowShade, uSnowLit * uSunColor, 0.75 + 0.25 * side) * vColor;
            } else {
              // A sunlit grain: warm cream on the sun side, the mood's shade colour on the far side,
              // and a crisp bright rim where the sun catches its edge, brightest when backlit. Soft
              // edges and a motion stretch, so grains merge into spray instead of reading as pellets.
              // A streak is a smear of light, not a lit ball: it flattens toward the lit colour.
              float lit = mix(smoothstep(-0.65, 0.1, side), 0.9, smoothstep(0.7, 0.3, vRatio));
              col = mix(shadeCol, litCol, mix(0.2, 1.0, lit)) * vColor;
              // Each puff's underside sits in its own periwinkle shade (cp.y runs down the screen; moon
              // blue at night), so spray thrown over lit snow keeps its form instead of reading as cotton.
              col = mix(col, mix(uSnowShade, uSnowDeep, 0.15) * vColor, smoothstep(-0.15, 0.7, cp.y) * 0.6 * smoothstep(0.35, 0.75, vRatio));
              float rim = smoothstep(0.45, 0.85, r) * smoothstep(0.1, 0.7, side);
              col += mix(uRim, vec3(1.0), 0.35) * rim * (0.5 + 1.1 * back);
              // The sun side of a fresh grain glows a step above the lit snow it is thrown over.
              col *= 1.0 + 0.15 * smoothstep(0.0, 0.8, side) * (1.0 - smoothstep(0.0, 0.9, cp.y));
              col += litCol * back * 0.3 * (1.0 - r2);
              // A crystal catching the key light: a hard glint in the sun's colour, hottest when backlit.
              col += mix(vec3(1.0), uSunColor, 0.5) * vGlint * (0.55 + 1.3 * back) * (1.0 - r2) * smoothstep(0.5, 0.9, dot(uSnowLit * uSunColor, vec3(0.3, 0.59, 0.11)) + back);
              // Translucent powder, densest at the heart and thinning to nothing at the edge.
              a = vAlpha * 0.85 * (1.0 - r2) * smoothstep(1.0, 0.6, r);
              lampK = smoothstep(-0.4, 0.6, dot(vec2(cp.x, -cp.y), vLampDir));
            }
            // Lantern Night: the side facing the sled lantern takes its desaturated amber; the far side
            // keeps the moon's blue, so a plume reads as a lit volume rather than grey cotton.
            vec3 lampC = mix(vec3(dot(uLanternColor, vec3(0.2126, 0.7152, 0.0722))), uLanternColor, 0.7);
            // (Round 7's review: a stomp's whole burst inside the lantern's light went to one cream sheet at
            // night and took the rider with it. The lamp's side of a puff is lit; it does not glow. Lantern
            // Night, where the lantern is the only light, keeps all of it.)
            col += lampC * vLamp * mix(0.12, mix(0.6, 1.25, smoothstep(0.8, 1.0, uLantern)), lampK);
            col = mix(col, uFog, vFog);
            gl_FragColor = vec4(col, a * (1.0 - vFog * 0.6));
          #endif
          #include <colorspace_fragment>
        }
      `,
    });
    this.points = new Points(this.geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
  }

  setScale(px: number): void {
    (this.points.material as ShaderMaterial).uniforms.uScale.value = px;
  }

  setCap(cap: number): void {
    this.cap = Math.max(1, Math.min(cap, this.capMax));
    if (this.n > this.cap) this.n = this.cap;
  }

  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, max: number, s0: number, s1: number, r: number, g: number, b: number, a: number, grav: number, drag: number, kind = KIND_GRAIN, carrier: Vector3 | null = null): void {
    let i = this.n;
    if (i >= this.cap) {
      // Full: recycle slots round-robin rather than shifting the whole list.
      i = this.ring;
      this.ring = (this.ring + 1) % this.cap;
    } else this.n++;
    this.x[i] = x;
    this.y[i] = y;
    this.z[i] = z;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.vz[i] = vz;
    this.life[i] = 0;
    this.max[i] = max;
    this.s0[i] = s0;
    this.s1[i] = kind >= 3 && kind < 5 ? s1 * this.fat : s1;
    this.a[i] = a;
    this.grav[i] = grav;
    this.drag[i] = drag;
    this.cv[i * 3] = carrier ? carrier.x : 0;
    this.cv[i * 3 + 1] = carrier ? carrier.y : 0;
    this.cv[i * 3 + 2] = carrier ? carrier.z : 0;
    this.rgbk[i * 4] = r;
    this.rgbk[i * 4 + 1] = g;
    this.rgbk[i * 4 + 2] = b;
    this.rgbk[i * 4 + 3] = kind;
  }

  private copy(from: number, to: number): void {
    this.x[to] = this.x[from];
    this.y[to] = this.y[from];
    this.z[to] = this.z[from];
    this.vx[to] = this.vx[from];
    this.vy[to] = this.vy[from];
    this.vz[to] = this.vz[from];
    this.life[to] = this.life[from];
    this.max[to] = this.max[from];
    this.s0[to] = this.s0[from];
    this.s1[to] = this.s1[from];
    this.a[to] = this.a[from];
    this.grav[to] = this.grav[from];
    this.drag[to] = this.drag[from];
    this.cv.copyWithin(to * 3, from * 3, from * 3 + 3);
    this.rgbk.copyWithin(to * 4, from * 4, from * 4 + 4);
  }

  update(dt: number): void {
    // Integrate, swap-removing dead particles (order does not matter for blended points).
    let i = 0;
    while (i < this.n) {
      this.life[i] += dt;
      if (this.life[i] >= this.max[i]) {
        this.n--;
        if (i !== this.n) this.copy(this.n, i);
        continue;
      }
      this.vy[i] -= this.grav[i] * dt;
      const k = Math.max(0, 1 - this.drag[i] * dt);
      const c3 = i * 3;
      this.vx[i] = this.cv[c3] + (this.vx[i] - this.cv[c3]) * k;
      this.vy[i] = this.cv[c3 + 1] + (this.vy[i] - this.cv[c3 + 1]) * k;
      this.vz[i] = this.cv[c3 + 2] + (this.vz[i] - this.cv[c3 + 2]) * k;
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
      this.z[i] += this.vz[i] * dt;
      i++;
    }
    if (this.ring >= this.n) this.ring = 0;
    const n = this.n;
    for (let j = 0; j < n; j++) {
      const t = this.life[j] / this.max[j];
      const j3 = j * 3;
      this.pos[j3] = this.x[j];
      this.pos[j3 + 1] = this.y[j];
      this.pos[j3 + 2] = this.z[j];
      this.vel[j3] = this.vx[j];
      this.vel[j3 + 1] = this.vy[j];
      this.vel[j3 + 2] = this.vz[j];
      this.col[j3] = this.rgbk[j * 4];
      this.col[j3 + 1] = this.rgbk[j * 4 + 1];
      this.col[j3 + 2] = this.rgbk[j * 4 + 2];
      this.kind[j] = this.rgbk[j * 4 + 3];
      this.size[j] = this.s0[j] + (this.s1[j] - this.s0[j]) * t;
      // Quick fade in, then a smooth fade over the rest of the life.
      const out = 1 - (t - 0.1) / 0.9;
      this.alpha[j] = this.a[j] * (t < 0.1 ? t / 0.1 : out * (2 - out));
    }
    this.geo.setDrawRange(0, n);
    // (Round 12, q4, from m2b's census: a layer with nothing alive sends nothing. Its range would be (0, 0), which
    // WebGL2's bufferSubData reads as "to the end", so an empty glow layer sent its whole arrays, 51.8 KB, every frame.
    // An empty draw range reads none of the buffer, and the first frame with something alive sends its range again.)
    if (n === 0) return;
    for (let k = 0; k < this.attrs.length; k++) {
      const attr = this.attrs[k];
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, n * attr.itemSize);
      attr.needsUpdate = true;
    }
  }

  clear(): void {
    this.n = 0;
    this.ring = 0;
    this.geo.setDrawRange(0, 0);
  }
}

const WHITE = new Color('#FFFFFF');
/** Spray off ice: a cool white on the snow's own periwinkle axis (round 8: a cyan one, #DDF6FF, lit as snow, leaned
 *  mint-teal, the ghosts' colour, ART.md 1). */
const ICE = new Color('#E4EAFF');
const GOLD = new Color('#FFE08A');
/** A gift's colours (marigold, its role): the flare, the confetti of its wrap and ribbon (and a golden
 *  gift's gold-white and mint), and the coins. */
const MARIGOLD_C = new Color('#FFD34D');
const CONFETTI = [new Color('#FFD34D'), new Color('#FF4D2E'), new Color('#FFF1D6'), new Color('#FFB82E')];
const CONFETTI_GOLD = [new Color('#FFE08A'), new Color('#8FF3E4'), new Color('#FFF6DA'), new Color('#FFD34D')];
/** The finish's ribbons: the player's vermillion and the gifts' marigold on cream, with periwinkle. */
const CREAM_BLOOM = new Color('#FFF1D6');
const CONFETTI_FINISH = [new Color('#FF4D2E'), new Color('#FFD34D'), new Color('#FFF1D6'), new Color('#AEB6EE'), new Color('#FF8A5C')];
const COIN = new Color('#FFC83A');
/** Grit knocked off a hazard's foot: dark slate chips (as the avalanche's debris), or ice shards. */
const SLATE = new Color(0.3, 0.34, 0.5);
const SHARD = new Color(0.78, 0.92, 1.05);
const tmpTint = new Color();
const tmpLook = new Color();
/** The wind the spindrift blows on (round 8): across the run toward +x and a little down it, about 20 degrees
 *  off square, as the snow's ripples lie (three.js x and z, a unit vector). */
const WIND_X = 0.94;
const WIND_Z = -0.34;
/** Tint for freshly thrown powder: a touch over white, so a burst outshines the lit snow under it. */
const POWDER = 1.12;
const tmpF = new Vector3();
const tmpS = new Vector3();
const tmpC = new Vector3();
const tmpC2 = new Vector3();

/** How long a picked-up gift takes to squash and pop (s). */
const POP_S = 0.26;

/** A picked-up gift's last moment: the box squashes flat, springs up tall and pops away, carried along
 *  with the sled. A few plain meshes, each drawn only while it pops (no draw call at rest). */
class GiftPops {
  readonly meshes: Mesh[] = [];
  private t: number[] = [];
  private vel: Vector3[] = [];
  private base: Vector3[] = [];
  private spin: number[] = [];
  private next = 0;

  constructor() {
    const mat = makeToonMaterial({ coolShade: 0.25, emissive: new Color('#FFB040'), emissiveStrength: 0.35 });
    const geos = [giftGeometry(false), giftGeometry(true)];
    for (let i = 0; i < 4; i++) {
      const m = new Mesh(geos[i % 2], mat);
      m.visible = false;
      m.frustumCulled = false;
      m.renderOrder = 2;
      this.meshes.push(m);
      this.t.push(-1);
      this.vel.push(new Vector3());
      this.base.push(new Vector3());
      this.spin.push(0);
    }
  }

  pop(pos: Vector3, carrier: Vector3, golden: boolean): void {
    // Slots 0 and 2 hold plain boxes, 1 and 3 golden ones.
    let i = this.next * 2 + (golden ? 1 : 0);
    this.next = (this.next + 1) % 2;
    if (this.t[i] >= 0 && this.t[i ^ 2] < 0) i ^= 2;
    this.t[i] = 0;
    this.base[i].copy(pos);
    this.vel[i].copy(carrier).multiplyScalar(0.92);
    this.spin[i] = Math.random() * Math.PI * 2;
    this.meshes[i].visible = true;
  }

  update(dt: number): void {
    for (let i = 0; i < this.meshes.length; i++) {
      if (this.t[i] < 0) continue;
      const t = (this.t[i] += dt);
      const m = this.meshes[i];
      if (t >= POP_S) {
        this.t[i] = -1;
        m.visible = false;
        continue;
      }
      this.base[i].addScaledVector(this.vel[i], dt);
      // Squash (0 to 0.06 s), then stretch up tall while it shrinks to nothing.
      let sxz: number;
      let sy: number;
      let lift = 0;
      if (t < 0.06) {
        const u = t / 0.06;
        sxz = 1 + 0.32 * u;
        sy = 1 - 0.42 * u;
      } else {
        const u = (t - 0.06) / (POP_S - 0.06);
        const gone = Math.pow(1 - u, 1.4);
        sxz = (1.32 - 0.6 * Math.min(1, u * 2.5)) * gone;
        sy = (0.58 + 0.95 * Math.sin(Math.min(1, u * 2.2) * Math.PI * 0.5)) * gone;
        lift = 0.55 * u;
      }
      m.position.copy(this.base[i]).setY(this.base[i].y + lift);
      m.rotation.set(0, this.spin[i] + t * 9, 0);
      m.scale.set(sxz, sy, sxz);
    }
  }

  clear(): void {
    for (let i = 0; i < this.meshes.length; i++) {
      this.t[i] = -1;
      this.meshes[i].visible = false;
    }
  }
}

export class Particles {
  readonly powder: Layer;
  readonly glow: Layer;
  private pops = new GiftPops();
  private budget = 1;

  constructor(cap: number) {
    this.powder = new Layer(cap, false);
    this.glow = new Layer(Math.round(cap * 0.6), true);
    // (Round 8: the ghosts' trails leave powder hanging through the hub, fxhub.ts.)
    fx.snow = this;
  }

  get objects(): Object3D[] {
    return [this.powder.points, this.glow.points, ...this.pops.meshes];
  }

  setQuality(budget: number, viewportHeight: number): void {
    this.budget = budget;
    // (The budget names the tier for every effect: fxhub.ts.)
    setFxBudget(budget);
    this.powder.fat = budget < 0.6 ? 1.3 : 1;
    this.powder.setCap(Math.round(1700 * budget));
    this.glow.setCap(Math.round(900 * budget));
    const scale = viewportHeight * 0.9;
    lensScale = scale;
    this.powder.setScale(scale);
    this.glow.setScale(scale);
  }

  update(dt: number): void {
    this.powder.update(dt);
    this.glow.update(dt);
    this.pops.update(dt);
  }

  clear(): void {
    this.powder.clear();
    this.glow.clear();
    this.pops.clear();
  }

  private n(count: number): number {
    const v = count * this.budget;
    return Math.floor(v) + (Math.random() < v - Math.floor(v) ? 1 : 0);
  }

  /** Horizontal unit direction of travel (falls back to downhill when nearly stopped). */
  private forward(vel: Vector3): Vector3 {
    const l = Math.hypot(vel.x, vel.z);
    return l > 0.5 ? tmpF.set(vel.x / l, 0, vel.z / l) : tmpF.set(0, 0, -1);
  }

  /** A rooster tail off the outside runner while carving or drifting: sunlit grains and billows of
   *  powder thrown up, out to the side and back. The spray keeps most of the sled's speed, so in the
   *  chase camera's view it rises beside the rider and streams back past the lens at the frame's side
   *  instead of vanishing behind it in a blink; plus a faint mist puff now and then. `toward` is +1 to
   *  throw to the sled's right, -1 to its left. */
  spray(pos: Vector3, heading: number, toward: number, vel: Vector3, amount: number, ice = false, heat: Color | null = null, heatK = 0, glowShare = 0, look: Color | null = null, lookK = 0): void {
    const f = this.forward(vel);
    // Thrown square to the line of travel, not to the sled's nose: in a drift the nose swings well
    // off the line, and spray thrown off it flew out ahead of the rider and hung in the sky.
    const side = vel.x * vel.x + vel.z * vel.z > 4 ? tmpS.set(-f.z * toward, 0, f.x * toward) : tmpS.set(Math.cos(heading) * toward, 0, Math.sin(heading) * toward);
    // Drift heat (a held drift's charge, 0 to 1): the spray warms inside the player's vermillion, the
    // colour picked once per emit (mix(white or ice, tier colour, 0.25 + 0.5k)), at no extra cost.
    // A garage trail (round 6) warms the snow's own white a little (look, lookK) before any drift heat.
    const base = look && lookK > 0 ? tmpLook.copy(ice ? ICE : WHITE).lerp(look, lookK) : ice ? ICE : WHITE;
    const tint = heat ? tmpTint.copy(base).lerp(heat, 0.25 + 0.5 * Math.max(0, Math.min(1, heatK))) : base;
    // Spray rides on most of the sled's velocity (its carrier), so it must keep the matching share of
    // its descent too: otherwise the slope drops away under it and it floats off into the sky. It
    // falls back from the sled at about 3 m/s, so it streams past the lens in about half a second.
    const fall = Math.max(vel.y, -Math.hypot(vel.x, vel.z) * 0.7);
    const car = tmpC.set(vel.x * 0.85, fall * 0.85, vel.z * 0.85);
    // At speed a hard carve or drift throws a real rooster tail (the camera and motion round): higher,
    // wider and fuller with speed (hard: 0 at a 12 m/s cruise, 1 from about 28 m/s with a full carve
    // or drift), its billows swelling into a plume whose crest catches the low sun.
    const hs = Math.hypot(vel.x, vel.z);
    const hard = Math.min(1, amount) * smooth(12, 28, hs);
    // ...and it goes on growing to the cap: a hard carve at 46 m/s stands half as high again as at 28.
    const over = Math.min(1, amount) * roosterK(hs);
    const count = this.n(amount * (3.6 + 2.2 * hard + 2 * over));
    for (let i = 0; i < count; i++) {
      const s = (1.3 + Math.random() * (1.2 + 1.4 * amount)) * (1 + 0.4 * hard + 0.3 * over);
      const back = 0.1 + Math.random() * 0.5;
      const j = (Math.random() - 0.5) * 1.6;
      const big = Math.random();
      if (heat && glowShare > 0 && Math.random() < glowShare) {
        // A fully charged drift throws hot vermillion motes off the runner: low and short-lived,
        // skimming the snow with the spray (decision 67), hot enough to bloom.
        this.glow.emit(
          pos.x + side.x * 0.35 - f.x * back,
          pos.y + 0.06,
          pos.z + side.z * 0.35 - f.z * back,
          car.x + side.x * s * 0.8 + f.x * j,
          car.y + 0.3 + Math.random() * 0.6,
          car.z + side.z * s * 0.8 + f.z * j,
          0.22 + Math.random() * 0.2,
          0.13,
          0.04,
          heat.r * 1.45,
          heat.g * 1.45,
          heat.b * 1.45,
          1,
          6,
          2.4,
          KIND_GRAIN,
          car,
        );
        continue;
      }
      this.powder.emit(
        pos.x + side.x * 0.4 - f.x * back + (Math.random() - 0.5) * 0.16,
        pos.y + 0.08,
        pos.z + side.z * 0.4 - f.z * back + (Math.random() - 0.5) * 0.16,
        car.x + side.x * s + f.x * j,
        car.y + (1.4 + Math.random() * (1.2 + 1.0 * amount)) * (1 + 0.75 * hard + 0.6 * over),
        car.z + side.z * s + f.z * j,
        // Short-lived: spray fades in the air, never lying about on the snow as white pellets.
        0.3 + Math.random() * 0.28,
        0.05 + big * 0.035,
        0.07 + big * big * 0.07,
        POWDER * tint.r,
        POWDER * tint.g,
        POWDER * tint.b,
        0.6 + Math.random() * 0.4,
        7.5,
        1.8,
        KIND_GRAIN,
        car,
      );
    }
    // Billows: the body of the rooster tail, lumps of powder that rise off the runner, swell and
    // hang for a moment, crest lit and belly in shade.
    // (A hard one throws more and bigger of them, higher, hanging a little longer: the plume.)
    const puffs = this.n(amount * (1.2 + 2.2 * hard + 1.4 * over));
    for (let i = 0; i < puffs; i++) {
      const s = (0.8 + Math.random() * (0.9 + 0.8 * amount)) * (1 + 0.4 * hard + 0.3 * over);
      const back = 0.15 + Math.random() * 0.45;
      const big = Math.random();
      this.powder.emit(
        pos.x + side.x * 0.45 - f.x * back,
        pos.y + 0.12,
        pos.z + side.z * 0.45 - f.z * back,
        car.x + side.x * s,
        car.y + (1.1 + Math.random() * (0.8 + 0.6 * amount)) * (1 + 0.9 * hard + 0.6 * over),
        car.z + side.z * s,
        0.26 + Math.random() * 0.22 + 0.2 * hard,
        0.09 + big * 0.05,
        (0.16 + big * big * 0.26 * (0.6 + 0.4 * amount)) * (1 + 0.8 * hard + 0.5 * over),
        tint.r,
        tint.g,
        tint.b,
        0.85,
        3.2,
        2.2,
        puffKind(),
        car,
      );
    }
    // The plume's depth (round 7): on a hard carve or a drift at speed, soft lit lumps that keep nearly the
    // sled's pace, climb, swell and hang a sled's length behind the runner, out to the side, so the tail
    // is a volume the sun rims and not a fan of specks. Out past the rider's outline and low: it never
    // covers the rider or the line ahead.
    const plume = this.n(amount * hard * (0.9 + 0.8 * over));
    if (plume > 0) {
      const car2 = tmpC2.set(vel.x * 0.93, fall * 0.93, vel.z * 0.93);
      for (let i = 0; i < plume; i++) {
        const back = 0.4 + Math.random() * 0.8;
        const out = 0.6 + Math.random() * 1.1;
        const big = Math.random();
        this.powder.emit(
          pos.x + side.x * (0.6 + 0.3 * Math.random()) - f.x * back,
          pos.y + 0.2,
          pos.z + side.z * (0.6 + 0.3 * Math.random()) - f.z * back,
          car2.x + side.x * out,
          car2.y + (0.9 + Math.random() * 1.2) * (1 + 0.5 * hard + 0.4 * over),
          car2.z + side.z * out,
          0.6 + Math.random() * 0.4 + 0.2 * over,
          0.16,
          (0.5 + big * 0.5) * (1 + 0.4 * over),
          tint.r,
          tint.g,
          tint.b,
          0.5,
          2.4,
          1.5,
          dabKind(),
          car2,
        );
      }
    }
    // Mist rolls out low and slow off the runner and swells as it thins: the body of the plume.
    // Many faint, overlapping puffs, so the mist reads as one continuous veil and never as balls.
    const mist = this.n(amount * 0.5);
    // The mist veil takes half the heat, so the plume's body stays snow and its spray carries the colour.
    const mr = (base.r + tint.r) * 0.5;
    const mg = (base.g + tint.g) * 0.5;
    const mb = (base.b + tint.b) * 0.5;
    for (let i = 0; i < mist; i++) {
      const s = 0.6 + Math.random() * 1.6;
      const back = 0.3 + Math.random() * 0.7;
      this.powder.emit(
        pos.x + side.x * 0.55 - f.x * back + (Math.random() - 0.5) * 0.4,
        pos.y + 0.12,
        pos.z + side.z * 0.55 - f.z * back + (Math.random() - 0.5) * 0.4,
        side.x * s + vel.x * 0.6,
        fall * 0.6 + 0.2 + Math.random() * 0.4,
        side.z * s + vel.z * 0.6,
        0.45 + Math.random() * 0.35,
        0.22,
        0.75 + Math.random() * 0.4,
        mr,
        mg,
        mb,
        0.17,
        1.8,
        3,
        KIND_MIST,
      );
    }
  }

  /** A garage trail's motes off the runners (round 6, garage.ts): 'flick' throws sparks up and out off
   *  both runners; 'twinkle' leaves specks low over the snow beside the groove that fall back slowly and fade;
   *  'stream' runs two ribbons of motes back and out off both runners' tails. Each mote is a painted grain in the powder
   *  layer (an added light alone vanishes on white snow) with, now and then, a hot twin in the glow layer
   *  that blooms on Medium and High. All ride nearly the sled's speed and fan out sideways, so they show beside
   *  the rider in the chase lens rather than falling out of the bottom of the frame behind the sled. Warm roles only (marigold, white-gold, cream). */
  trailMotes(pos: Vector3, vel: Vector3, color: Color, count: number, style: 'flick' | 'twinkle' | 'stream'): void {
    const n = this.n(count);
    if (n <= 0) return;
    const f = this.forward(vel);
    const hs = Math.hypot(vel.x, vel.z);
    const fall = Math.max(vel.y, -hs * 0.7);
    for (let i = 0; i < n; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const sx = -f.z * side;
      const sz = f.x * side;
      let x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, k: number, grav: number;
      if (style === 'flick') {
        k = 0.97;
        const out = 1.8 + Math.random() * 2.4;
        const back = Math.random() * 0.6 - 0.2;
        x = pos.x + sx * 0.3 - f.x * back;
        y = pos.y + 0.06;
        z = pos.z + sz * 0.3 - f.z * back;
        vx = vel.x * k + sx * out - f.x;
        vy = fall * k + 1.6 + Math.random() * 2;
        vz = vel.z * k + sz * out - f.z;
        life = 0.32 + Math.random() * 0.25;
        size = 0.2;
        grav = 6;
      } else if (style === 'twinkle') {
        k = 0.95;
        const back = Math.random() * 0.8 - 0.2;
        const across = 0.35 + Math.random() * 0.9;
        x = pos.x + sx * across - f.x * back;
        y = pos.y + 0.05 + Math.random() * 0.15;
        z = pos.z + sz * across - f.z * back;
        vx = vel.x * k;
        vy = fall * k + 0.15 + Math.random() * 0.3;
        vz = vel.z * k;
        life = 0.5 + Math.random() * 0.5;
        size = 0.17;
        grav = 0.4;
      } else {
        k = 0.95;
        const back = 0.3 + Math.random() * 0.3;
        x = pos.x + sx * 0.32 - f.x * back + (Math.random() - 0.5) * 0.08;
        y = pos.y + 0.08 + Math.random() * 0.1;
        z = pos.z + sz * 0.32 - f.z * back + (Math.random() - 0.5) * 0.08;
        vx = vel.x * k + sx * 1.3;
        vy = fall * k + 0.3;
        vz = vel.z * k + sz * 1.3;
        life = 0.45 + Math.random() * 0.25;
        size = 0.22;
        grav = 0.5;
      }
      const car = tmpC.set(vel.x * k, fall * k, vel.z * k);
      this.powder.emit(x, y, z, vx, vy, vz, life, size, size * 0.4, color.r, color.g, color.b, 1, grav, 2, KIND_GRAIN, car);
      if (Math.random() < 0.5) this.glow.emit(x, y, z, vx, vy, vz, life * 0.8, size * 1.2, size * 0.3, color.r * 1.45, color.g * 1.45, color.b * 1.45, 1, grav, 2, KIND_GRAIN, car);
    }
  }

  /** Powder burst on landing, crashing or smashing. With `vel` (a landing) the powder fans out
   *  low to the sides and behind, so the rider stays clear and visible. */
  burst(pos: Vector3, power: number, count = 30, vel?: Vector3, tint: Color = WHITE): void {
    const n = this.n(count * Math.min(2, power) * 1.6);
    const f = vel ? this.forward(vel) : null;
    const fx = f ? f.x : 0;
    const fz = f ? f.z : 0;
    const keep = vel ? 0.35 : 0;
    const vxk = vel ? vel.x * keep : 0;
    const vzk = vel ? vel.z * keep : 0;
    const vyk = vel ? Math.max(vel.y, -Math.hypot(vel.x, vel.z) * 0.7) * keep : 0;
    for (let i = 0; i < n; i++) {
      let dx: number;
      let dz: number;
      if (f) {
        // Sideways and back: angles from 70 to 170 degrees off the direction of travel.
        const a = (Math.random() < 0.5 ? -1 : 1) * (1.22 + Math.random() * 1.75);
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        dx = fx * ca - fz * sa;
        dz = fz * ca + fx * sa;
      } else {
        const a = Math.random() * Math.PI * 2;
        dx = Math.cos(a);
        dz = Math.sin(a);
      }
      const s = (1.2 + Math.random() * 3.6) * power;
      // Every fifth is a billow, so the burst has a body (crest lit, belly in shade), not only grains.
      const puff = i % 5 === 0;
      this.powder.emit(
        pos.x + dx * 0.35,
        pos.y + (puff ? 0.15 : 0.06),
        pos.z + dz * 0.35,
        dx * s * (puff ? 0.6 : 1) + vxk,
        (f ? 0.6 + Math.random() * 1.6 : 0.9 + Math.random() * 2.4) * power * (puff ? 0.5 : 1) + vyk,
        dz * s * (puff ? 0.6 : 1) + vzk,
        puff ? 0.45 + Math.random() * 0.3 : 0.35 + Math.random() * 0.4,
        puff ? 0.14 : 0.03,
        puff ? 0.32 + Math.random() * 0.22 : 0.05 + Math.random() * 0.07,
        tint.r,
        tint.g,
        tint.b,
        puff ? 0.8 : 0.55 + Math.random() * 0.4,
        puff ? 2.5 : 8,
        puff ? 3 : 2.2,
        puff ? puffKind() : KIND_GRAIN,
      );
    }
    // A landing with weight (a clean or sketchy one, power 0.9 and up) also slumps a skirt of heavy
    // billows out low to both sides, riding on most of the sled's velocity (as the perfect landing's
    // do), so the hit plays out round the rider instead of being left behind the lens in a blink (the
    // billows fade within a few metres of it). They hug the slope (thrown back toward the lens is
    // thrown uphill, so they climb with it a little).
    if (vel && power >= 0.85) {
      const nk = this.n(12 * Math.min(1.6, power));
      const hs = Math.hypot(vel.x, vel.z);
      const car = tmpC.set(vel.x * 0.8, Math.max(vel.y, -hs * 0.7) * 0.8, vel.z * 0.8);
      for (let i = 0; i < nk; i++) {
        // Out to the sides (70 to 130 degrees off the line of travel), never ahead over the landing.
        const a = (i % 2 ? 1 : -1) * (1.22 + Math.random() * 1.05);
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const dx = fx * ca - fz * sa;
        const dz = fz * ca + fx * sa;
        const out = (2.6 + Math.random() * 2.4) * power;
        const climb = 0.3 * out * Math.max(0, -(dx * fx + dz * fz));
        this.powder.emit(
          pos.x + dx * 0.7,
          pos.y + 0.12,
          pos.z + dz * 0.7,
          car.x + dx * out,
          car.y + 0.6 + Math.random() * 0.8 + climb,
          car.z + dz * out,
          0.5 + Math.random() * 0.3,
          0.2 + Math.random() * 0.06,
          0.48 + Math.random() * 0.3 + Math.min(0.2, hs * 0.006),
          tint.r,
          tint.g,
          tint.b,
          0.82,
          2,
          3.4,
          puffKind(),
          car,
        );
      }
      // ...and powder left hanging in the light behind it (round 7): a few broad, thin lumps that keep the
      // sled's pace a moment longer than the skirt and rise as they thin, low and out to the sides.
      const veil = this.n(5 * Math.min(1.6, power));
      const car2 = tmpC2.set(vel.x * 0.9, Math.max(vel.y, -hs * 0.7) * 0.9, vel.z * 0.9);
      for (let i = 0; i < veil; i++) {
        const a = (i % 2 ? 1 : -1) * (1.3 + Math.random() * 1.2);
        const dx = fx * Math.cos(a) - fz * Math.sin(a);
        const dz = fz * Math.cos(a) + fx * Math.sin(a);
        const out = (1.4 + Math.random() * 1.6) * power;
        this.powder.emit(pos.x + dx * 0.9, pos.y + 0.25, pos.z + dz * 0.9, car2.x + dx * out, car2.y + 0.9 + Math.random() * 1.1, car2.z + dz * out, 0.8 + Math.random() * 0.45, 0.3, 0.9 + Math.random() * 0.5, tint.r, tint.g, tint.b, 0.4, 1.2, 1.8, dabKind(), car2);
      }
    }
  }

  /** Perfect landing, about half a second of payoff all round the tray (it rides on most of the
   *  sled's velocity, so it stays around the rider while it plays): a radial burst of powder billows
   *  blown out flat from the crater (cream crests, periwinkle bellies), a crown of grains splashed
   *  up, and a ring of gold sparks skimming out over the snow, which blooms. Nothing hangs over the
   *  rider. */
  perfect(pos: Vector3, vel: Vector3, strength = 1): void {
    const fall = Math.max(vel.y, -Math.hypot(vel.x, vel.z) * 0.7);
    const car = tmpC.set(vel.x * 0.84, fall * 0.84, vel.z * 0.84);
    // Thrown back toward the lens is thrown uphill: it climbs with the slope (about 0.3) or sinks into it.
    const f = this.forward(vel);
    const up = (dx: number, dz: number, out: number) => 0.32 * out * Math.max(0, -(dx * f.x + dz * f.z));
    // A stomp streak (strength up to 2, from the streak count) throws more of everything, a little
    // further out, to match its wider crater; the budget still scales every count.
    const st = Math.max(1, Math.min(2, strength));
    const reach = 1 + 0.18 * (st - 1);
    // The burst: billows thrown out all round from the crater's lip, low and flat, swelling as they
    // slow. Fewer and smaller than the crater ring could hold: the ones crossing the rider's outline
    // shrink further (the powder shader), so the stomp never buries the rider.
    const nb = this.n(20 * st);
    for (let i = 0; i < nb; i++) {
      const a = (i / Math.max(1, nb)) * Math.PI * 2 + Math.random() * 0.25;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const out = (4.2 + Math.random() * 2.8) * reach;
      this.powder.emit(
        pos.x + dx * 1.2,
        pos.y + 0.1,
        pos.z + dz * 1.2,
        car.x + dx * out,
        car.y + 0.7 + Math.random() * 0.9 + up(dx, dz, out),
        car.z + dz * out,
        0.4 + Math.random() * 0.22,
        0.18 + Math.random() * 0.05,
        0.42 + Math.random() * 0.26,
        POWDER,
        POWDER,
        POWDER,
        0.92,
        3,
        3.6,
        puffKind(),
        car,
      );
    }
    // The crown: grains splashed up and out all round the sled, backlit by the low sun.
    const crown = this.n(44 * st);
    for (let i = 0; i < crown; i++) {
      const a = (i / Math.max(1, crown)) * Math.PI * 2 + Math.random() * 0.3;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const out = (2.4 + Math.random() * 2.6) * reach;
      this.powder.emit(
        pos.x + dx * 0.6,
        pos.y + 0.08,
        pos.z + dz * 0.6,
        car.x + dx * out,
        car.y + 2.4 + Math.random() * 2.4 + up(dx, dz, out),
        car.z + dz * out,
        0.45 + Math.random() * 0.3,
        0.035,
        0.06 + Math.random() * 0.05,
        POWDER,
        POWDER,
        POWDER,
        0.8 + Math.random() * 0.2,
        9,
        1.6,
        KIND_GRAIN,
        car,
      );
    }
    // Round 8: a perfect throws more snow than any fall. A ring of powder skims out flat over the snow all
    // round the crater, a shockwave in the snow itself (low, swelling as it slows, its crest lit), and a veil
    // of lit powder is left hanging over the crater as the rider rides on out of it.
    this.landingRing(pos, car, f, st, reach);
    // A few gold sparks skimming out over the snow and dying in about a third of a second, about a
    // third as many as before and never lifted off it: a ring of star sprites salted the sky, the
    // ghosts and the crater, and the hit lost its focus. None are thrown back at the lens, where even
    // a low spark climbs the frame. Hot enough to bloom (a few gold-white among them).
    const ns = this.n(11 * st);
    for (let i = 0; i < ns; i++) {
      const a = (i / Math.max(1, ns)) * Math.PI * 2 + Math.random() * 0.2;
      let dx = Math.cos(a);
      let dz = Math.sin(a);
      const back = -(dx * f.x + dz * f.z);
      if (back > 0.35) {
        // Swing it out to the side instead.
        dx += f.x * (back + 0.2);
        dz += f.z * (back + 0.2);
        const l = Math.hypot(dx, dz) || 1;
        dx /= l;
        dz /= l;
      }
      const out = (4.6 + Math.random() * 2.0) * reach;
      const c = i % 4 === 0 ? WHITE : GOLD;
      const hot = 1.35;
      this.glow.emit(
        pos.x + dx * 0.9,
        pos.y + 0.08,
        pos.z + dz * 0.9,
        car.x + dx * out,
        car.y + 0.15 + Math.random() * 0.3 + up(dx, dz, out),
        car.z + dz * out,
        0.28 + Math.random() * 0.16,
        0.2,
        0.06,
        c.r * hot,
        c.g * hot,
        c.b * hot,
        1,
        6,
        3,
        KIND_GRAIN,
        car,
      );
    }
  }

  /** A perfect landing's ring and veil (round 8, the snow lane): billows thrown out flat all round the crater
   *  at ground level, a ring of powder that runs out over the snow and swells as it slows, crest lit and belly
   *  in shade, riding along with the sled; then a few broad lit dabs left hanging over the crater, rising as
   *  they thin. With the burst and the crown it is more snow than a fall throws, and it reads as a ring from
   *  the chase lens. */
  private landingRing(pos: Vector3, car: Vector3, f: Vector3, st: number, reach: number): void {
    const n = this.n(26 * st);
    for (let i = 0; i < n; i++) {
      const a = (i / Math.max(1, n)) * Math.PI * 2 + Math.random() * 0.12;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const out = (6.2 + Math.random() * 1.6) * reach;
      // (Thrown back toward the lens is thrown uphill: it climbs the slope a little.)
      const climb = 0.3 * out * Math.max(0, -(dx * f.x + dz * f.z));
      this.powder.emit(pos.x + dx * 1.3, pos.y + 0.06, pos.z + dz * 1.3, car.x + dx * out, car.y + 0.2 + Math.random() * 0.3 + climb, car.z + dz * out, 0.5 + Math.random() * 0.18, 0.2, 0.72 + Math.random() * 0.3, POWDER, POWDER, POWDER, 0.9, 1.2, 3.6, puffKind(), car);
    }
    const nv = this.n(8 * st);
    const car2 = tmpC2.set(car.x * 0.9, car.y * 0.9, car.z * 0.9);
    for (let i = 0; i < nv; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.8 + Math.random() * 1.4;
      this.powder.emit(pos.x + Math.cos(a) * r, pos.y + 0.3, pos.z + Math.sin(a) * r, car2.x + Math.cos(a) * 1.2, car2.y + 0.7 + Math.random() * 0.6, car2.z + Math.sin(a) * 1.2, 0.9 + Math.random() * 0.5, 0.35, 1.1 + Math.random() * 0.5, 1, 1, 1, 0.42, 0.6, 1.6, dabKind(), car2);
    }
  }

  /** Powder a ghost left hanging where it rode by (round 8; trails.ts GhostTrails asks through fxhub.ts): a
   *  pair of thin lit veils either side of its line and now and then a dab, thrown up by its runners, drifting
   *  out and settling over a second or two, so a ghost that went by leaves the air it rode through. Medium and
   *  High; under reduced motion it hangs still. */
  ghostPowder(x: number, y: number, z: number, vx: number, vz: number, speed: number): void {
    if (fx.tier === 0) return;
    const k = Math.min(1, speed / 30);
    const l = Math.hypot(vx, vz) || 1;
    const ux = vx / l;
    const uz = vz / l;
    const m = fx.reduced ? 0 : 1;
    const n = this.n(2);
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const sx = -uz * side;
      const sz = ux * side;
      const o = 0.45 + Math.random() * 0.55;
      this.powder.emit(x + sx * o - ux * 0.8, y + 0.22 + Math.random() * 0.3, z + sz * o - uz * 0.8, (vx * 0.05 + sx * 0.7) * m, (0.3 + Math.random() * 0.3) * m, (vz * 0.05 + sz * 0.7) * m, 1.5 + Math.random() * 0.8, 0.45, (1.2 + Math.random() * 0.6) * (0.7 + 0.3 * k), 1, 1, 1, 0.2 + 0.12 * k, 0.12, 1.4, KIND_MIST);
    }
    if (Math.random() < 0.45 * k) {
      const side = Math.random() < 0.5 ? -1 : 1;
      this.powder.emit(x - uz * side * 0.6 - ux * 0.5, y + 0.35, z + ux * side * 0.6 - uz * 0.5, (vx * 0.08 - uz * side * 0.9) * m, 0.5 * m, (vz * 0.08 + ux * side * 0.9) * m, 1.1 + Math.random() * 0.5, 0.3, 0.75 + Math.random() * 0.35, 1, 1, 1, 0.34, 0.4, 1.8, dabKind());
    }
  }

  private driftAcc = 0;

  /** Spindrift (round 8): the wind lifting thin wisps of snow off the crests of the banks ahead and streaming
   *  them across the run in gusts, a soft lit veil of mist in a line down the wind, low over the bank. Called
   *  each frame with the rider's sim z. Medium and High (fxhub.ts BUDGET.spindrift); none under reduced motion,
   *  where the wind is still. */
  spindrift(c: Course, z: number, dt: number): void {
    const rate = byTier(BUDGET.spindrift);
    if (rate <= 0 || fx.reduced || dt <= 0) return;
    const t = shared.uTime.value;
    // Gusts come and go over a few seconds.
    const g = 0.5 + 0.5 * Math.sin(t * 0.83) * Math.sin(t * 0.31 + 1.3);
    this.driftAcc += rate * (0.25 + 0.75 * g * g) * Math.min(dt, 0.1);
    while (this.driftAcc >= 1) {
      this.driftAcc -= 1;
      const zz = z + 14 + Math.random() * 56;
      const side = Math.random() < 0.5 ? -1 : 1;
      const cx = c.centerX(zz);
      const x = cx + side * (c.halfWidth(zz) + 1.2 + Math.random() * 5.5);
      const y = c.ground(x, zz);
      // Only off a bank standing over the run: a crest, not the open snow of a bowl or a lake.
      if (y - c.ground(cx, zz) < 0.6) continue;
      const w = 4 + Math.random() * 3.5;
      const puffs = 3 + Math.floor(Math.random() * 2);
      for (let i = 0; i < puffs; i++) {
        const d = i * 0.55;
        this.powder.emit(x + d, y + 0.15 + i * 0.07, -zz + d * 0.25, WIND_X * w, 0.35 + Math.random() * 0.4, WIND_Z * w, 0.9 + Math.random() * 0.6, 0.35, 0.9 + Math.random() * 0.5, 1, 1, 1, 0.16 + 0.1 * g, -0.25, 0.5, KIND_MIST);
      }
    }
  }

  /** Additive sparkles (a gift pickup, a boost, a drift tier, a ghost's poof): a brief, compact burst
   *  of glinting motes thrown out low round `pos`, which arc back down onto the snow within about half
   *  a second. With a `carrier` (the sled's velocity) the burst rides along beside the rider instead
   *  of hanging where it was thrown while the lens races past it: a pickup burst left in the air at the
   *  gift rose up the frame as the camera passed under it, a column of stars in open sky. `lift`
   *  scales how high it is thrown (a spirit's poof rises a little more than a pickup). */
  sparkle(pos: Vector3, color: Color, count: number, speed = 2.6, life = 0.45, size = 0.2, carrier: Vector3 | null = null, lift = 0.35): void {
    const n = this.n(count);
    const cx = carrier ? carrier.x * 0.9 : 0;
    const cy = carrier ? Math.max(carrier.y, -Math.hypot(carrier.x, carrier.z) * 0.7) * 0.9 : 0;
    const cz = carrier ? carrier.z * 0.9 : 0;
    const car = carrier ? tmpC.set(cx, cy, cz) : null;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.45 + Math.random() * 0.75);
      this.glow.emit(
        pos.x,
        pos.y,
        pos.z,
        cx + Math.cos(a) * s,
        cy + speed * lift * (0.35 + Math.random() * 0.65),
        cz + Math.sin(a) * s,
        life * (0.6 + Math.random() * 0.7),
        size,
        size * 0.25,
        color.r,
        color.g,
        color.b,
        1,
        7,
        3.2,
        KIND_GRAIN,
        car,
      );
    }
  }

  /** A ring of glinting motes thrown out flat over the snow round `pos` (a tier-3 drift release, a
   *  ghost's stomp): evenly round, skimming low and gone in about half a second (decision 67). With a
   *  `carrier` it rides along with the sled. Every `whiteEvery`th mote is snow-white; `hot` lifts the
   *  colour past the bloom threshold; `cap` limits the count after the budget (a ghost's ring on Low). */
  ring(pos: Vector3, color: Color, count: number, speed: number, carrier: Vector3 | null, whiteEvery = 0, hot = 1.35, life = 0.42, size = 0.18, cap = Infinity): void {
    const n = Math.min(cap, this.n(count));
    const cx = carrier ? carrier.x * 0.9 : 0;
    const cy = carrier ? Math.max(carrier.y, -Math.hypot(carrier.x, carrier.z) * 0.7) * 0.9 : 0;
    const cz = carrier ? carrier.z * 0.9 : 0;
    const car = carrier ? tmpC.set(cx, cy, cz) : null;
    const a0 = Math.random() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / Math.max(1, n)) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const s = speed * (0.85 + Math.random() * 0.3);
      const c = whiteEvery > 0 && i % whiteEvery === whiteEvery - 1 ? WHITE : color;
      this.glow.emit(
        pos.x + dx * 0.5,
        pos.y + 0.08,
        pos.z + dz * 0.5,
        cx + dx * s,
        cy + 0.15 + Math.random() * 0.35,
        cz + dz * s,
        life * (0.75 + Math.random() * 0.5),
        size,
        size * 0.3,
        c.r * hot,
        c.g * hot,
        c.b * hot,
        1,
        5,
        2.6,
        KIND_GRAIN,
        car,
      );
    }
  }

  /** A gift opening (the pickup): a soft marigold flare at the box, a fountain of ribbon confetti and
   *  a spray of tumbling gold coins thrown up and out to the sides (none ahead over the line or back
   *  at the lens), riding along with the sled for their moment, and a few glints skimming the snow.
   *  A golden gift throws more coins and its confetti runs gold-white and mint. */
  giftPop(pos: Vector3, carrier: Vector3, golden: boolean): void {
    this.pops.pop(pos, carrier, golden);
    const f = this.forward(carrier);
    const hs = Math.hypot(carrier.x, carrier.z);
    const car = tmpC.set(carrier.x * 0.86, Math.max(carrier.y, -hs * 0.7) * 0.86, carrier.z * 0.86);
    const k = golden ? 1.5 : 1;
    const flare = golden ? GOLD : MARIGOLD_C;
    this.glow.emit(pos.x, pos.y + 0.1, pos.z, car.x, car.y + 0.4, car.z, 0.2, 0.25, 1.15 * k, flare.r * 1.5, flare.g * 1.5, flare.b * 1.5, 1, 0, 0, seeded(KIND_FLARE), car);
    const ribbon = golden ? CONFETTI_GOLD : CONFETTI;
    const nc = this.n(12 * k);
    for (let i = 0; i < nc; i++) {
      // Out to either side (50 to 150 degrees off the line of travel) and up.
      const a = (i % 2 ? 1 : -1) * (0.9 + Math.random() * 1.7);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const dx = f.x * ca - f.z * sa;
      const dz = f.z * ca + f.x * sa;
      const out = 0.9 + Math.random() * 1.5;
      const c = ribbon[i % ribbon.length];
      this.powder.emit(pos.x + dx * 0.2, pos.y + 0.25, pos.z + dz * 0.2, car.x + dx * out, car.y + 2.6 + Math.random() * 2.4, car.z + dz * out, 0.7 + Math.random() * 0.35, 0.15, 0.12, c.r, c.g, c.b, 1, 6.5, 2.8, seeded(KIND_CONFETTI), car);
    }
    const coins = this.n(golden ? 7 : 4);
    for (let i = 0; i < coins; i++) {
      const a = (i % 2 ? 1 : -1) * (1.0 + Math.random() * 1.3);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const dx = f.x * ca - f.z * sa;
      const dz = f.z * ca + f.x * sa;
      const out = 0.9 + Math.random() * 1.6;
      this.powder.emit(pos.x + dx * 0.15, pos.y + 0.3, pos.z + dz * 0.15, car.x + dx * out, car.y + 3.4 + Math.random() * 1.8, car.z + dz * out, 0.65 + Math.random() * 0.25, 0.13, 0.11, COIN.r * 1.15, COIN.g * 1.15, COIN.b * 1.15, 1, 10, 1.2, seeded(KIND_COIN), car);
    }
    this.ring(tmpS.copy(pos).setY(pos.y - 0.2), golden ? GOLD : MARIGOLD_C, 8 * k, 3.2, carrier, 3, 1.4, 0.36, 0.15);
  }

  /** One marigold glint flashing on a gift ahead (gold-white on a golden one): a soft round mote that
   *  swells and is gone in about a third of a second. */
  glint(pos: Vector3, golden: boolean): void {
    const c = golden ? GOLD : MARIGOLD_C;
    this.glow.emit(pos.x, pos.y, pos.z, 0, 0.2, 0, 0.3 + Math.random() * 0.15, 0.05, 0.26, c.r * 1.7, c.g * 1.7, c.b * 1.7, 1, 0, 0, KIND_GRAIN);
  }

  /** You pass a ghost: its glass shatters into spectral petals that burst out round it and hang back
   *  as you race on (riding at the ghost's own pace, so they fall behind the rider), with a soft flare
   *  of its kind colour at its heart. Petals and flare stay off the rider's silhouette (contract C10). */
  shatter(pos: Vector3, color: Color, carrier: Vector3 | null, count: number): void {
    const car = carrier ? tmpC.set(carrier.x * 0.78, Math.max(carrier.y, -Math.hypot(carrier.x, carrier.z) * 0.7) * 0.78, carrier.z * 0.78) : null;
    const cx = car ? car.x : 0;
    const cy = car ? car.y : 0;
    const cz = car ? car.z : 0;
    this.glow.emit(pos.x, pos.y, pos.z, cx, cy, cz, 0.24, 0.3, 1.1, color.r * 1.3, color.g * 1.3, color.b * 1.3, 0.75, 0, 0, seeded(KIND_FLARE), car);
    const n = this.n(count);
    const a0 = Math.random() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      // Round the ghost, out and a little up, falling back onto the snow (never up into the sky).
      const a = a0 + (i / Math.max(1, n)) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const up = -0.1 + Math.random() * 0.8;
      const s = 2.0 + Math.random() * 2.4;
      const hot = 1.25 + Math.random() * 0.4;
      this.glow.emit(
        pos.x + Math.cos(a) * 0.25,
        pos.y + up * 0.4,
        pos.z + Math.sin(a) * 0.25,
        cx + Math.cos(a) * s,
        cy + up * s * 0.45 + 0.5,
        cz + Math.sin(a) * s,
        0.55 + Math.random() * 0.4,
        0.2 + Math.random() * 0.1,
        0.1,
        color.r * hot,
        color.g * hot,
        color.b * hot,
        1,
        4.5,
        2.4,
        seeded(KIND_PETAL),
        car,
      );
    }
  }

  /** Snow kicked up off both runners at speed (`k` 0 to 1): fine grains flicked up and back off the
   *  runners' tails, low over the snow, the ground's speed made visible right under the sled. */
  kick(pos: Vector3, heading: number, vel: Vector3, k: number, ice: boolean): void {
    const n = this.n(2.4 * k);
    if (n === 0) return;
    const f = this.forward(vel);
    const rx = Math.cos(heading);
    const rz = Math.sin(heading);
    const hs = Math.hypot(vel.x, vel.z);
    // (Riding on most of the sled's speed, so the kick hangs about the runners and thins out there,
    // rather than streaming back into the lens as clumps.)
    const car = tmpC.set(vel.x * 0.86, Math.max(vel.y, -hs * 0.7) * 0.86, vel.z * 0.86);
    const c = ice ? ICE : WHITE;
    // At the top of the range the runners throw it higher and wider off their tails.
    const over = 1 + roosterK(hs);
    for (let i = 0; i < n; i++) {
      const sx = i % 2 ? 0.28 : -0.28;
      const out = ((Math.random() - 0.5) * 1.2 + sx * 2.5) * over;
      this.powder.emit(
        pos.x + rx * sx - f.x * 0.7,
        pos.y + 0.04,
        pos.z + rz * sx - f.z * 0.7,
        car.x + rx * out - f.x * Math.random() * 1.5,
        car.y + (0.6 + Math.random() * 1.1) * over,
        car.z + rz * out - f.z * Math.random() * 1.5,
        0.22 + Math.random() * 0.2,
        0.03,
        0.05,
        POWDER * c.r,
        POWDER * c.g,
        POWDER * c.b,
        0.55 + Math.random() * 0.3,
        7,
        2,
        KIND_GRAIN,
        car,
      );
    }
    // And a low, small puff off a runner's tail now and then: the snow the runners churn, the body of
    // the kick (the grains alone are specks at the chase lens's distance).
    const puffs = this.n(0.7 * k);
    for (let i = 0; i < puffs; i++) {
      const sx = Math.random() < 0.5 ? 0.28 : -0.28;
      const out = sx * (1.2 + Math.random() * 1.6);
      this.powder.emit(
        pos.x + rx * sx - f.x * 0.75,
        pos.y + 0.05,
        pos.z + rz * sx - f.z * 0.75,
        car.x + rx * out - f.x * (0.5 + Math.random()),
        car.y + 0.5 + Math.random() * 0.6,
        car.z + rz * out - f.z * (0.5 + Math.random()),
        0.2 + Math.random() * 0.14,
        0.05,
        0.12 + Math.random() * 0.07,
        c.r,
        c.g,
        c.b,
        0.65,
        3,
        2.4,
        puffKind(),
        car,
      );
    }
  }

  /** A big drop's touchdown (and a wipeout's first hit): a bow wave of billows rolling out low to both
   *  sides and back, keeping the rider clear, with grains thrown up off its crest. `k` about 0.6 to 1.5. */
  wave(pos: Vector3, vel: Vector3, k: number, keep = 0.62): void {
    const f = this.forward(vel);
    const hs = Math.hypot(vel.x, vel.z);
    const car = tmpC.set(vel.x * keep, Math.max(vel.y, -hs * 0.7) * keep, vel.z * keep);
    const puffs = this.n(30 * k);
    for (let i = 0; i < puffs; i++) {
      const a = (i % 2 ? 1 : -1) * (0.7 + Math.random() * 1.55);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const dx = f.x * ca - f.z * sa;
      const dz = f.z * ca + f.x * sa;
      const out = (5.5 + Math.random() * 6.5) * Math.sqrt(k);
      const big = Math.random();
      this.powder.emit(pos.x + dx * 0.9, pos.y + 0.18, pos.z + dz * 0.9, car.x + dx * out, car.y + 0.8 + Math.random() * 2.2 * k, car.z + dz * out, 0.55 + Math.random() * 0.5, 0.3, (0.75 + big * 0.9) * k, 1, 1, 1, 0.9, 3.2, 1.5, puffKind(), car);
    }
    const grains = this.n(44 * k);
    for (let i = 0; i < grains; i++) {
      const a = (i % 2 ? 1 : -1) * (0.5 + Math.random() * 1.9);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const dx = f.x * ca - f.z * sa;
      const dz = f.z * ca + f.x * sa;
      const out = 4 + Math.random() * 9;
      this.powder.emit(pos.x + dx * 0.6, pos.y + 0.1, pos.z + dz * 0.6, car.x + dx * out, car.y + 2 + Math.random() * 4.5 * k, car.z + dz * out, 0.35 + Math.random() * 0.4, 0.06, 0.11, POWDER, POWDER, POWDER, 0.9, 8, 1.6, KIND_GRAIN, car);
    }
    const mist = this.n(9 * k);
    for (let i = 0; i < mist; i++) {
      const a = (i % 2 ? 1 : -1) * (1 + Math.random() * 1.2);
      const dx = f.x * Math.cos(a) - f.z * Math.sin(a);
      const dz = f.z * Math.cos(a) + f.x * Math.sin(a);
      this.powder.emit(pos.x + dx * 1.2, pos.y + 0.2, pos.z + dz * 1.2, car.x + dx * 4, car.y + 0.4, car.z + dz * 4, 0.8 + Math.random() * 0.5, 0.4, 2.2 * k, 1, 1, 1, 0.2, 1.4, 2.4, KIND_MIST);
    }
    // Round 7: the wave has a second act. Behind the front a ring of heavier lumps rolls out lower and
    // slower (the snow the hit moved, still moving), and a broad veil of powder climbs out of the crater
    // and hangs in the key light for over a second, riding with the sled, out to the sides and behind.
    const roll = this.n(16 * k);
    const car2 = tmpC2.set(vel.x * (keep + 0.2), Math.max(vel.y, -hs * 0.7) * (keep + 0.2), vel.z * (keep + 0.2));
    for (let i = 0; i < roll; i++) {
      const a = (i % 2 ? 1 : -1) * (0.9 + Math.random() * 1.7);
      const dx = f.x * Math.cos(a) - f.z * Math.sin(a);
      const dz = f.z * Math.cos(a) + f.x * Math.sin(a);
      const out = (2.5 + Math.random() * 3) * Math.sqrt(k);
      this.powder.emit(pos.x + dx * 1.4, pos.y + 0.15, pos.z + dz * 1.4, car2.x + dx * out, car2.y + 0.3 + Math.random() * 0.9, car2.z + dz * out, 0.9 + Math.random() * 0.5, 0.35, (0.9 + Math.random() * 0.7) * k, 1, 1, 1, 0.75, 2.6, 1.2, dabKind(), car2);
    }
    const veil = this.n(9 * k);
    for (let i = 0; i < veil; i++) {
      const a = (i % 2 ? 1 : -1) * (1.2 + Math.random() * 1.4);
      const dx = f.x * Math.cos(a) - f.z * Math.sin(a);
      const dz = f.z * Math.cos(a) + f.x * Math.sin(a);
      const out = 1.5 + Math.random() * 2.5;
      this.powder.emit(pos.x + dx * 1.6, pos.y + 0.4, pos.z + dz * 1.6, car2.x + dx * out, car2.y + 1.6 + Math.random() * 1.8, car2.z + dz * out, 1.2 + Math.random() * 0.6, 0.5, (1.5 + Math.random() * 1.0) * k, 1, 1, 1, 0.36, 0.9, 1.4, dabKind(), car2);
    }
  }

  /** Riding the wall: snow thrown up it, grains and billows off the sled's outer side, on the bank's
   *  rise (`side` is the bank's, + toward three.js +x). */
  wallSpray(pos: Vector3, side: number, vel: Vector3, k: number): void {
    const hs = Math.hypot(vel.x, vel.z);
    const car = tmpC.set(vel.x * 0.8, Math.max(vel.y, -hs * 0.7) * 0.8, vel.z * 0.8);
    const grains = this.n(3.6 * k);
    for (let i = 0; i < grains; i++) {
      const s = 1.5 + Math.random() * 3.6;
      this.powder.emit(pos.x + side * 0.35, pos.y + 0.08, pos.z + (Math.random() - 0.5) * 0.7, car.x + side * s, car.y + 3 + Math.random() * 4, car.z + (Math.random() - 0.5) * 2, 0.26 + Math.random() * 0.26, 0.05, 0.11, POWDER, POWDER, POWDER, 0.85, 8, 1.8, KIND_GRAIN, car);
    }
    const puffs = this.n(1.2 * k);
    for (let i = 0; i < puffs; i++) {
      const s = 1 + Math.random() * 2.2;
      this.powder.emit(pos.x + side * 0.4, pos.y + 0.12, pos.z - 0.2, car.x + side * s, car.y + 2 + Math.random() * 2.4, car.z, 0.3 + Math.random() * 0.24, 0.12, 0.42 + Math.random() * 0.3, 1, 1, 1, 0.85, 3.4, 2.2, puffKind(), car);
    }
  }

  /** Sparks along a rail under the runners: hot motes in the player's own ramp (`a` to `b`), low and
   *  short-lived, falling back behind the sled. */
  railSparks(pos: Vector3, vel: Vector3, a: Color, b: Color, k: number): void {
    const f = this.forward(vel);
    const car = tmpC.set(vel.x * 0.72, vel.y * 0.72, vel.z * 0.72);
    const n = this.n(3.4 * k);
    for (let i = 0; i < n; i++) {
      const c = i % 3 === 0 ? b : a;
      const hot = 1.5 + Math.random() * 0.4;
      const back = 0.5 + Math.random() * 4.5;
      const sx = (Math.random() - 0.5) * 3.2;
      this.glow.emit(pos.x - f.x * 0.5, pos.y, pos.z - f.z * 0.5, car.x - f.x * back - f.z * sx, car.y + 0.5 + Math.random() * 2.2, car.z - f.z * back + f.x * sx, 0.16 + Math.random() * 0.2, 0.12, 0.03, c.r * hot, c.g * hot, c.b * hot, 1, 9, 1.4, KIND_GRAIN, car);
    }
  }

  /** A shell over the square, painted rather than lit: a soft flare at its heart, a globe of tinted
   *  gouache billows swelling out and sagging as they thin, and a few bright motes in it. */
  firework(pos: Vector3, a: Color, b: Color): void {
    // (A dab, not a flare: flares keep below the lens, and this hangs in the sky.)
    this.powder.emit(pos.x, pos.y, pos.z, 0, 0, 0, 0.42, 4, 11, CREAM_BLOOM.r, CREAM_BLOOM.g, CREAM_BLOOM.b, 1, 0, 0, dabKind());
    const n = this.n(44);
    const gold = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.5) / n) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const th = i * gold;
      const c = i % 3 === 0 ? b : a;
      const sp = 27 + Math.random() * 8;
      this.powder.emit(pos.x, pos.y, pos.z, Math.cos(th) * r * sp, y * sp, Math.sin(th) * r * sp, 1.4 + Math.random() * 0.9, 2, 8.5 + Math.random() * 3, c.r, c.g, c.b, 1, 2.4, 2.8, dabKind());
    }
    const motes = this.n(34);
    for (let i = 0; i < motes; i++) {
      const y = Math.random() * 2 - 1;
      const r = Math.sqrt(1 - y * y);
      const th = Math.random() * Math.PI * 2;
      const c = i % 2 ? a : b;
      const sp = 18 + Math.random() * 9;
      this.glow.emit(pos.x, pos.y, pos.z, Math.cos(th) * r * sp, y * sp, Math.sin(th) * r * sp, 0.8 + Math.random() * 0.7, 0.8, 0.22, c.r * 1.4, c.g * 1.4, c.b * 1.4, 1, 3, 2.4, KIND_GRAIN);
    }
  }

  /** A shell climbing to its burst: a bright mote on a thin rising trail (`s` seconds up). */
  riser(from: Vector3, to: Vector3, s: number, c: Color): void {
    const n = this.n(9);
    for (let i = 0; i < n; i++) {
      const lag = (i / Math.max(1, n)) * 0.3 * s;
      const k = 1 / s;
      this.glow.emit(from.x, from.y, from.z, (to.x - from.x) * k, (to.y - from.y) * k, (to.z - from.z) * k, s - lag, 0.42 - i * 0.03, 0.12, c.r * 1.4, c.g * 1.4, c.b * 1.4, 1 - i / (n + 2), 0, 0, KIND_GRAIN);
    }
  }

  /** The cloud round a rolling rider: billows that keep nearly its pace, so they stay on it. */
  tumblePuff(pos: Vector3, vel: Vector3, k: number): void {
    const hs = Math.hypot(vel.x, vel.z);
    const car = tmpC.set(vel.x * 0.88, Math.max(vel.y, -hs * 0.7) * 0.88, vel.z * 0.88);
    const n = this.n(7 * k);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const o = 0.4 + Math.random() * 0.9;
      const big = Math.random();
      this.powder.emit(pos.x + Math.cos(a) * o, pos.y + 0.15 + Math.random() * 0.4, pos.z + Math.sin(a) * o, car.x + Math.cos(a) * (1 + Math.random() * 3), car.y + 1 + Math.random() * 2.6, car.z + Math.sin(a) * (1 + Math.random() * 3), 0.34 + Math.random() * 0.3, 0.3, 1 + big * 0.9, 1, 1, 1, 0.9, 3.4, 2.2, dabKind(), car);
    }
    const grains = this.n(10 * k);
    for (let i = 0; i < grains; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 2 + Math.random() * 5;
      this.powder.emit(pos.x, pos.y + 0.2, pos.z, car.x + Math.cos(a) * s, car.y + 1.5 + Math.random() * 4, car.z + Math.sin(a) * s, 0.26 + Math.random() * 0.26, 0.05, 0.1, POWDER, POWDER, POWDER, 0.9, 8, 1.6, KIND_GRAIN, car);
    }
  }

  /** A confetti cannon: ribbons fired along `dir`, hanging in the air and fluttering down. */
  confetti(pos: Vector3, dir: Vector3, count: number, carrier: Vector3): void {
    const n = this.n(count);
    const car = tmpC.set(carrier.x * 0.25, 0, carrier.z * 0.25);
    for (let i = 0; i < n; i++) {
      const c = CONFETTI_FINISH[i % CONFETTI_FINISH.length];
      const k = 0.5 + Math.random() * 0.8;
      this.powder.emit(pos.x, pos.y, pos.z, car.x + dir.x * k + (Math.random() - 0.5) * 4, dir.y * k + Math.random() * 3, car.z + dir.z * k + (Math.random() - 0.5) * 4, 2.2 + Math.random() * 1.4, 0.44, 0.36, c.r, c.g, c.b, 1, 2.6, 1.2, seeded(KIND_CONFETTI));
    }
  }

  /** One ribbon drifting down through the frame. */
  confettiFall(pos: Vector3): void {
    if (this.n(1) === 0) return;
    const c = CONFETTI_FINISH[Math.floor(Math.random() * CONFETTI_FINISH.length)];
    this.powder.emit(pos.x, pos.y, pos.z, (Math.random() - 0.5) * 2.4, -1.3 - Math.random(), (Math.random() - 0.5) * 2.4, 2.4 + Math.random() * 1.2, 0.34, 0.28, c.r, c.g, c.b, 1, 0.3, 0.4, seeded(KIND_CONFETTI));
  }

  /** Round 8 (the events lane): lanterns let go over the finish, small marigold lights that rise slowly on the
   *  warm air and drift apart, glowing, for four or five seconds (the lantern's own colour: a good thing, given).
   *  Round (x, z) three.js, from `y`, over `spread` metres. Low takes fewer through the budget. */
  skyLanterns(x: number, y: number, z: number, spread: number, count: number, color: Color): void {
    const n = this.n(count);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * spread;
      const hot = 2.4 + Math.random() * 0.5;
      this.glow.emit(x + Math.cos(a) * d, y + Math.random() * 3, z + Math.sin(a) * d, (Math.random() - 0.5) * 0.8, 0.9 + Math.random() * 1.1, (Math.random() - 0.5) * 0.8, 5 + Math.random() * 2, 1.6 + Math.random() * 0.5, 1.1, color.r * hot, color.g * hot, color.b * hot, 1, -0.12, 0.25, KIND_GRAIN);
    }
  }

  /** Round 8: a lamp of the town lit for the finish, a soft warm orb that holds for a few seconds where it hangs. */
  lamp(x: number, y: number, z: number, color: Color, size: number, life: number): void {
    // A cluster of hot motes (a mote's light is its small hot core: one alone at a hundred metres was lost on a
    // bright sky), so a lamp reads as a lit lantern at the far end of the square.
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.5;
      this.glow.emit(x + Math.cos(a) * r, y + (i === 0 ? 0 : Math.sin(a) * r), z, 0, 0.05, 0, life, size * 0.8, size, color.r * 3, color.g * 3, color.b * 3, 1, 0, 0, KIND_GRAIN);
    }
  }

  /** Round 8: after a wreck the snow it threw comes down gently round the rider, soft dabs drifting and settling
   *  over two or three seconds (`count` a call; the wreck's quiet, not its impact). */
  settle(pos: Vector3, count: number): void {
    const n = this.n(count);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 0.6 + Math.random() * 3.4;
      this.powder.emit(pos.x + Math.cos(a) * d, pos.y + 1.4 + Math.random() * 2.2, pos.z + Math.sin(a) * d, (Math.random() - 0.5) * 0.5, -0.25 - Math.random() * 0.3, (Math.random() - 0.5) * 0.5, 2.2 + Math.random() * 1.2, 0.1, 0.16, POWDER, POWDER, POWDER, 0.75, 0.08, 1.2, KIND_GRAIN);
    }
  }

  /** Round 8: a passed ghost comes apart into motes of its kind colour (mint, rose for a grudge, gold-white for
   *  your best) streaming off its glass as it falls back: from `count` points over its body (three.js base
   *  `pos`, its height `h`), each riding most of its pace so they hang back past the rider, lifting a little.
   *  They leave from its side away from the rider (`away`, a unit horizontal) and fly out from it, never across it. */
  ghostMotes(pos: Vector3, h: number, color: Color, carrier: Vector3, count: number, away: Vector3): void {
    const n = this.n(count);
    const car = tmpC.set(carrier.x * 0.86, 0, carrier.z * 0.86);
    const a0 = Math.atan2(away.z, away.x);
    for (let i = 0; i < n; i++) {
      const a = a0 + (Math.random() - 0.5) * Math.PI * 1.1;
      const up = Math.random();
      const r = 0.25 + 0.2 * (1 - up);
      const hot = 1.2 + Math.random() * 0.45;
      this.glow.emit(pos.x + Math.cos(a) * r, pos.y + 0.2 + up * h, pos.z + Math.sin(a) * r, car.x + Math.cos(a) * 1.4, 0.5 + Math.random() * 1.2, car.z + Math.sin(a) * 1.4, 0.7 + Math.random() * 0.5, 0.22, 0.07, color.r * hot, color.g * hot, color.b * hot, 1, -0.6, 2.2, KIND_GRAIN, car);
    }
  }

  /** Powder coming off a slough's front as it slides (sloughs.ts). */
  sloughPuff(pos: Vector3, vx: number, vz: number): void {
    const n = this.n(2.4);
    for (let i = 0; i < n; i++) {
      // (Dabs: a bank is further from the rider than a billow may hang.)
      this.powder.emit(pos.x + (Math.random() - 0.5) * 1.6, pos.y + Math.random() * 0.4, pos.z + (Math.random() - 0.5) * 1.6, vx * 0.7 + (Math.random() - 0.5) * 1.5, 0.9 + Math.random() * 1.4, -vz + (Math.random() - 0.5) * 1.5, 0.42 + Math.random() * 0.34, 0.4, 1.3 + Math.random() * 0.9, 1, 1, 1, 0.8, 1.6, 2, dabKind());
    }
  }

  /** The slipstream you ride in behind a ghost (`k` 0 to 1): motes of its kind colour streaming back
   *  past the rider low along both runners, as if the air the ghost tore through were still glowing. */
  wake(pos: Vector3, vel: Vector3, color: Color, k: number): void {
    const n = this.n(2.6 * k);
    if (n === 0) return;
    const f = this.forward(vel);
    for (let i = 0; i < n; i++) {
      const side = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.45);
      const ahead = 0.6 + Math.random() * 2.2;
      const hot = 1.2 + Math.random() * 0.3;
      this.glow.emit(
        pos.x - f.z * side + f.x * ahead,
        pos.y + 0.12 + Math.random() * 0.35,
        pos.z + f.x * side + f.z * ahead,
        vel.x * 0.55,
        vel.y * 0.55,
        vel.z * 0.55,
        0.4 + Math.random() * 0.25,
        0.17,
        0.06,
        color.r * hot,
        color.g * hot,
        color.b * hot,
        0.9,
        0,
        0,
        KIND_GRAIN,
      );
    }
  }

  /** A near miss's burst where the chase lens sees it: `pos` is on the snow beside the rider on the side
   *  you shaved, a little ahead (brush.ts), `toward` the level direction from it back toward your line.
   *  Its body is soft clumps of powder (the grains alone are specks at this distance), blooming out
   *  away from the rider so it never buries the hero. Off a tree (`bough`): snow sifting down from
   *  about head height, clumps, grains and a faint veil. Off anything else: a puff of powder kicked up
   *  off the snow with chips (`ice`: pale shards) and grains in it. It keeps nearly the sled's speed,
   *  so it hangs at the rider's side as it falls, gone in about a second. */
  brush(pos: Vector3, toward: Vector3, carrier: Vector3, bough: boolean, ice: boolean, count: number): void {
    // (Round 7: a tree's sift is two thirds bigger again, its clumps fuller: a shed you see at 40 m/s.)
    const n = this.n(count * (bough ? 1.7 : 1));
    const car = tmpC.set(carrier.x * 0.97, Math.max(carrier.y, -Math.hypot(carrier.x, carrier.z) * 0.7) * 0.97, carrier.z * 0.97);
    const f = this.forward(carrier);
    const fx = f.x;
    const fz = f.z;
    const chipC = ice ? SHARD : SLATE;
    for (let i = 0; i < n; i++) {
      // Per ten, interleaved so a small burst (Low, an ordinary near miss) still carries clumps:
      // boughs 5 clumps, 4 grains, 1 veil; grit 5 clumps, 4 chips, 1 grain.
      const r = i % 10;
      const clump = r % 2 === 0;
      const mist = bough && r === 9;
      const chip = !bough && r % 2 === 1 && r !== 9;
      const kind = clump ? puffKind() : mist ? KIND_MIST : KIND_GRAIN;
      const along = (Math.random() - 0.5) * 1.2;
      const o = (Math.random() - 0.5) * 0.6;
      // Out and away from the rider's line, spreading along it.
      const away = (bough ? 0.15 : 0.35) + Math.random() * (bough ? 0.6 : 1.1);
      const spread = (Math.random() - 0.5) * (bough ? 0.8 : 1.4);
      const vx = car.x - toward.x * away + fx * spread;
      const vz = car.z - toward.z * away + fz * spread;
      const x = pos.x + toward.x * o + fx * along;
      const z = pos.z + toward.z * o + fz * along;
      if (bough) {
        this.powder.emit(
          x,
          pos.y + 0.9 + Math.random() * 1.2,
          z,
          vx,
          car.y - 0.35 + Math.random() * 0.75,
          vz,
          clump ? 0.85 + Math.random() * 0.4 : mist ? 1 : 0.75 + Math.random() * 0.35,
          clump ? 0.16 : mist ? 0.35 : 0.045,
          clump ? 0.52 + Math.random() * 0.26 : mist ? 1.3 : 0.07 + Math.random() * 0.04,
          POWDER,
          POWDER,
          POWDER,
          clump ? 0.88 : mist ? 0.32 : 0.9,
          clump ? 2.2 : mist ? 0.6 : 5,
          1.2,
          kind,
          car,
        );
        continue;
      }
      // A plume of powder kicked up past knee height, with chunks of the hazard in it: small clumps in
      // the chip colour (a grain would be a speck), thrown higher and falling hard.
      const c = chip ? chipC : null;
      this.powder.emit(
        x,
        pos.y + 0.25 + Math.random() * 0.45,
        z,
        vx,
        car.y + (clump ? 2 : chip ? 2.4 : 1.8) + Math.random() * 1.6,
        vz,
        clump ? 0.8 + Math.random() * 0.35 : chip ? 0.55 + Math.random() * 0.3 : 0.45 + Math.random() * 0.3,
        clump ? 0.18 : chip ? 0.08 : 0.04,
        clump ? 0.55 + Math.random() * 0.25 : chip ? 0.12 : 0.08,
        c ? c.r : POWDER,
        c ? c.g : POWDER,
        c ? c.b : POWDER,
        clump ? 0.85 : chip ? 0.95 : 0.85,
        clump ? 3 : 9,
        clump ? 1.6 : chip ? 1 : 1.5,
        chip ? puffKind() : kind,
        car,
      );
    }
  }

  /** Motes streaming off the scarf, strung between two points on it (`a`, `b`). `glow`: vermillion
   *  embers in the additive layer (going into the flow); otherwise a cold puff of periwinkle-grey
   *  powder (the flow snuffed out). They ride with the sled a moment and fall behind. */
  scarf(a: Vector3, b: Vector3, color: Color, count: number, carrier: Vector3, glow: boolean): void {
    const n = this.n(count);
    const ck = glow ? 0.9 : 0.85;
    const car = tmpC.set(carrier.x * ck, Math.max(carrier.y, -Math.hypot(carrier.x, carrier.z) * 0.7) * ck, carrier.z * ck);
    for (let i = 0; i < n; i++) {
      const t = Math.random();
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      const z = a.z + (b.z - a.z) * t;
      if (glow) {
        this.glow.emit(x, y, z, car.x + (Math.random() - 0.5) * 2.2, car.y + 0.3 + Math.random() * 0.8, car.z + (Math.random() - 0.5) * 2.2, 0.45 + Math.random() * 0.35, 0.2, 0.05, color.r * 1.8, color.g * 1.8, color.b * 1.8, 1, 2.2, 2.5, KIND_GRAIN, car);
      } else {
        this.powder.emit(x, y, z, car.x + (Math.random() - 0.5) * 1.6, car.y + 0.3 + Math.random() * 0.6, car.z + (Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 0.3, 0.14, 0.3 + Math.random() * 0.12, color.r, color.g, color.b, 0.8, 0.6, 2, puffKind(), car);
      }
    }
  }

  /** Glinting motes strung along a line on the snow from `a` to `b` (crossing your best distance),
   *  skimming low and carried along with the sled (decision 67). */
  line(a: Vector3, b: Vector3, color: Color, count: number, carrier: Vector3, hot = 1.3): void {
    const n = this.n(count);
    const car = tmpC.set(carrier.x * 0.9, Math.max(carrier.y, -Math.hypot(carrier.x, carrier.z) * 0.7) * 0.9, carrier.z * 0.9);
    for (let i = 0; i < n; i++) {
      const t = (i + Math.random()) / Math.max(1, n);
      this.glow.emit(
        a.x + (b.x - a.x) * t,
        a.y + (b.y - a.y) * t + 0.1,
        a.z + (b.z - a.z) * t,
        car.x + (Math.random() - 0.5) * 1.2,
        car.y + 0.25 + Math.random() * 0.6,
        car.z + (Math.random() - 0.5) * 1.2,
        0.5 + Math.random() * 0.4,
        0.2,
        0.05,
        color.r * hot,
        color.g * hot,
        color.b * hot,
        1,
        4,
        2.2,
        KIND_GRAIN,
        car,
      );
    }
  }

  /** Powder and debris from an avalanche blasting past the camera from behind, as crisp flecks
   *  streaking along the frame edges (kept out of a cone around the lens, where it would read as
   *  bokeh): sunlit powder grains with a few dark slate chips of debris among them. No soft mist:
   *  big faint puffs this close to the lens read as smudges on it. */
  rush(cam: Vector3, dir: Vector3, speed: number, intensity: number, climb = 0): void {
    const n = this.n(12 * intensity);
    for (let i = 0; i < n; i++) {
      const side = (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 6.5);
      // Low along the snow, where the bank rolls in: up in the sky they read as specks on the lens. Out
      // at the frame's sides a few ride higher, spindrift whipping past the lens from behind.
      const up = -2.2 + Math.random() * (Math.abs(side) > 5 ? 3.0 : 2.0);
      const back = Math.random() * 3;
      const chip = i % 4 === 0;
      this.powder.emit(
        cam.x - dir.x * back + dir.z * side,
        cam.y + up,
        cam.z - dir.z * back - dir.x * side,
        dir.x * (speed + 20) + (Math.random() - 0.5) * 3,
        // Skimming down the slope past the lens (`climb` is the ground's rise per metre along dir):
        // flying level, the slope fell away under them and they ended up in the sky as specks on the lens.
        // Fast enough relative to the lens that each one smears into a short streak of spindrift.
        climb * (speed + 20) - 0.4 + Math.random() * 0.8,
        dir.z * (speed + 20) + (Math.random() - 0.5) * 3,
        0.5 + Math.random() * 0.5,
        0.05,
        0.1 + Math.random() * 0.08,
        chip ? 0.3 : 1.05,
        chip ? 0.34 : 1.05,
        chip ? 0.5 : 1.08,
        (chip ? 0.95 : 0.8) * Math.min(1, intensity),
        0,
        0.5,
        KIND_GRAIN,
      );
    }
  }

  /** A tree down the run lets its snow go (a ghost shook it, treelife.ts): at the tree itself, clumps and
   *  grains sifting down from its boughs through a thin veil, about a second of it. Dabs, not billows: it
   *  falls well away from the rider. */
  shedAt(x: number, y: number, z: number, count: number): void {
    const n = this.n(count);
    for (let i = 0; i < n; i++) {
      const ox = (Math.random() - 0.5) * 1.9;
      const oz = (Math.random() - 0.5) * 1.9;
      const h = 1.5 + Math.random() * 2.8;
      if (i % 4 === 0) this.powder.emit(x + ox, y + h, z + oz, (Math.random() - 0.5) * 0.6, -0.3 - Math.random() * 0.7, (Math.random() - 0.5) * 0.6, 0.9 + Math.random() * 0.4, 0.2, 0.55 + Math.random() * 0.4, POWDER, POWDER, POWDER, 0.85, 4.5, 1, dabKind());
      else this.powder.emit(x + ox, y + h, z + oz, (Math.random() - 0.5) * 0.9, -1.6 - Math.random() * 1.2, (Math.random() - 0.5) * 0.9, 0.8 + Math.random() * 0.4, 0.05, 0.09, POWDER, POWDER, POWDER, 0.9, 6, 1.2, KIND_GRAIN);
    }
    const veil = this.n(2);
    for (let i = 0; i < veil; i++) this.powder.emit(x, y + 2 + Math.random(), z, 0.3, -0.5, 0.2, 1.1 + Math.random() * 0.4, 0.5, 1.7, 1, 1, 1, 0.22, 0.5, 1, KIND_MIST);
  }

  /** What the wind takes off a tree (treelife.ts): petals or flakes of ash tumbling down and away on it,
   *  each a small ribbon in one of `cols`; with `grain`, a sift of snow instead. `drift` is the wind's
   *  speed, `spread` the crown's radius. */
  flakes(x: number, y: number, z: number, cols: readonly Color[], count: number, spread: number, drift: number, size: number, grain = false): void {
    const n = this.n(count);
    for (let i = 0; i < n; i++) {
      const c = cols[i % cols.length];
      this.powder.emit(
        x + (Math.random() - 0.5) * 2 * spread,
        y + (Math.random() - 0.5) * 1.3,
        z + (Math.random() - 0.5) * 2 * spread,
        drift * (0.5 + Math.random()),
        -(grain ? 1.2 : 0.5) - Math.random() * 0.6,
        drift * 0.5 * (Math.random() - 0.3),
        grain ? 0.9 + Math.random() * 0.5 : 2.2 + Math.random() * 1.4,
        size,
        size * 0.85,
        c.r,
        c.g,
        c.b,
        grain ? 0.85 : 0.95,
        grain ? 4 : 0.45,
        0.9,
        grain ? KIND_GRAIN : seeded(KIND_CONFETTI),
      );
    }
  }

  /** Vent steam: low, faint, slowly rising wisps that telegraph the vent without hiding anything. */
  steam(pos: Vector3, strength: number): void {
    this.steamAt(pos.x, pos.y, pos.z, strength);
  }

  steamAt(x: number, y: number, z: number, strength: number): void {
    const n = this.n(2 * strength);
    for (let i = 0; i < n; i++) {
      this.powder.emit(
        x + (Math.random() - 0.5) * 1.4,
        y + 0.15,
        z + (Math.random() - 0.5) * 1.4,
        (Math.random() - 0.5) * 0.5,
        0.6 + Math.random() * (0.5 + 0.5 * strength),
        (Math.random() - 0.5) * 0.5,
        1.1 + Math.random() * 0.8,
        0.3,
        1.3,
        1,
        0.97,
        0.96,
        0.08 + 0.02 * Math.min(4, strength),
        -0.4,
        0.9,
        KIND_STEAM,
      );
    }
  }
}

/** Camera-following weather animated entirely in the vertex shader, wrapping in world space (flakes never
 *  swim when the camera turns). Round 7 gives it volume: three depth layers in one draw. A few big, fast
 *  flakes in a small box right ahead of the lens (the near layer: strong parallax, and what a storm reads by
 *  at thumbnail size); the body of the weather in the middle box; and a far layer in a box more than twice
 *  as deep, fine and slow on screen, so snow, blossom and ash fall all the way down the run and not in a
 *  shell round the camera. Gusts are sheets of displacement that cross the slope along the wind, and bands
 *  of thicker air follow them, so the visibility breathes. Every flake takes the frame's light: the snow's
 *  own lit colour, a trace of the key light's, and a forward-scatter lift looking toward the sun (blossom
 *  glows when it is backlit). Ember's air is two things in the one draw: ash that falls on the wind and
 *  embers that rise and flicker (a premultiplied blend lets one lie over the picture and the other add to
 *  it). Low draws the same three layers with fewer flakes, each a little larger and with less in the far
 *  box: a sparser storm, not a missing one. Reduced motion stills the gusts and keeps the fall. */
export class Weather {
  readonly points: Points;
  private mat: ShaderMaterial;
  /** How much of the tier's near layer this fall keeps (configure: 1 but on Gablefall). */
  private nearK = 1;
  private lastCam = new Vector3();
  private lastT = -1;
  private tmp = new Vector3();

  constructor(count: number) {
    const geo = new BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = Math.random();
      pos[i * 3 + 1] = Math.random();
      pos[i * 3 + 2] = Math.random();
      seed[i] = Math.random();
    }
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new BufferAttribute(seed, 1));
    this.mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      // Premultiplied: a flake lies over the picture (alpha), an ember adds to it (alpha 0), in one draw.
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      uniforms: {
        uTime: shared.uTime,
        uCam: { value: new Vector3() },
        uCamVel: { value: camVel },
        uBox: { value: new Vector3(60, 34, 70) },
        uFall: { value: new Vector3(0.6, -2.2, 1.0) },
        uSize: { value: 0.12 },
        uStreak: { value: 0 },
        uColor: { value: new Color(1, 1, 1) },
        uFog: shared.uFog,
        uSunDir: shared.uSunDir,
        uSunColor: shared.uSunColor,
        uSnowLit: shared.uSnowLit,
        uSnowShade: shared.uSnowShade,
        uAlpha: { value: 0.8 },
        uScale: { value: 600 },
        uDensity: { value: 1 },
        uKind: { value: 0 },
        uAdd: { value: 0 },
        /** How hard the gusts blow (1 in play, 0 under reduced motion), and Low's larger flakes. */
        uGust: { value: 1 },
        uBig: { value: 1 },
        /** The layers' shares of the flakes: below x the near layer, from y on the far one. */
        uLayers: { value: new Vector2(0.06, 0.66) },
        /** Round 9's feel pass (Gablefall): how far a snowflake is kept from being darker than the air behind it. */
        uPale: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform vec3 uCam;
        uniform vec3 uCamVel;
        uniform vec3 uBox;
        uniform vec3 uFall;
        uniform vec3 uSunDir;
        uniform float uSize;
        uniform float uScale;
        uniform float uDensity;
        uniform float uKind;
        uniform float uStreak;
        uniform float uGust;
        uniform float uBig;
        uniform vec2 uLayers;
        varying float vAlpha;
        varying float vSeed;
        varying vec2 vAxis;
        varying float vRatio;
        varying float vFar;
        varying float vLit;
        varying float vAsh;
        varying float vFlip;
        void main() {
          vSeed = aSeed;
          // Which layer: its own hash, so a layer holds flakes of every speed.
          float lh = fract(aSeed * 91.7);
          float nearL = lh < uLayers.x ? 1.0 : 0.0;
          float farL = lh >= uLayers.y ? 1.0 : 0.0;
          float layer = farL > 0.5 ? 2.0 : nearL > 0.5 ? 0.0 : 1.0;
          bool embers = uKind > 1.5 && uKind < 2.5;
          // Ember's air: under half of it is ash, which falls on the wind; the rest are embers, which rise.
          vAsh = embers && fract(aSeed * 37.3) < 0.45 ? 1.0 : 0.0;
          float speed = (0.7 + aSeed * 0.6) * (1.0 + 0.7 * nearL - 0.25 * farL);
          vec3 fall = vAsh > 0.5 ? vec3(uFall.x * 1.8, -0.85, uFall.z * 1.8) : uFall;
          vec3 drift = fall * uTime * speed;
          // Each layer's box: a small one just ahead of the lens, the body's, and one more than twice as
          // deep that reaches on down the run. All centred ahead, so almost every flake is in view.
          vec3 box = nearL > 0.5 ? vec3(12.0, 7.0, 12.0) : farL > 0.5 ? uBox * vec3(2.2, 1.6, 2.5) : uBox;
          float ahead = nearL > 0.5 ? 6.5 : farL > 0.5 ? uBox.z * 1.2 : uBox.z * 0.3;
          vec3 fwd = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
          vec3 centre = uCam + vec3(fwd.x, fwd.y * 0.3, fwd.z) * ahead;
          vec3 p = position * box + drift - centre;
          p = mod(p, box) - box * 0.5;
          vec3 wp = centre + p;
          // Gusts: sheets of displacement crossing the slope along the wind, a long one and a shorter one
          // riding it, so the fall leans and recovers in waves that move across the frame.
          vec2 wd = normalize(uFall.xz + vec2(0.0001, 0.0));
          float gph = dot(wp.xz, wd) * 0.07 - uTime * 1.3;
          float gust = sin(gph) * 0.6 + sin(gph * 2.3 + 1.7) * 0.4;
          wp.xz += wd * gust * uGust * (uStreak > 0.0 ? 2.4 : 1.3);
          wp.x += sin(uTime * (0.6 + aSeed) + aSeed * 30.0) * (uKind > 1.5 ? 2.2 : 0.8) * (0.4 + 0.6 * uGust);
          // Petals rock as they fall; embers jitter on the heat they ride.
          if (uKind > 0.5 && uKind < 1.5) wp.y += sin(uTime * 1.9 + aSeed * 50.0) * 0.3;
          if (embers && vAsh < 0.5) wp.y += sin(uTime * 2.7 + aSeed * 44.0) * 0.45;
          vFlip = abs(sin(uTime * (2.2 + aSeed * 2.4) + aSeed * 40.0));
          vec4 mv = modelViewMatrix * vec4(wp, 1.0);
          float depth = -mv.z;
          // The air's thickness breathes: bands of denser fall cross the slope with the gusts.
          vec2 wx = vec2(-wd.y, wd.x);
          float band = 0.5 + 0.5 * sin(dot(wp.xz, wx) * 0.045 + dot(wp.xz, wd) * 0.02 - uTime * 0.55);
          float dens = uDensity * mix(1.0, 0.5 + 1.0 * band, uGust * (uStreak > 0.0 ? 1.0 : 0.6));
          float keep = step(aSeed, dens);
          // Nothing near the lens grows into an out-of-focus blob (it reads as a smudge on the lens): the
          // body fades in from 2.5 m, the near layer from 1.4 m, the far layer only past the body's box.
          float reach = ahead + box.z * 0.5;
          float fadeIn = nearL > 0.5 ? smoothstep(1.4, 2.6, depth) : farL > 0.5 ? smoothstep(uBox.z * 0.5, uBox.z * 0.85, depth) : smoothstep(2.5, 6.0, depth);
          vAlpha = keep * fadeIn * (1.0 - smoothstep(reach * 0.78, reach, depth));
          // (Ash stays a small flake however near: a big grey disc by the lens is a smudge on it.)
          float cap = uScale * (uKind < 0.5 || vAsh > 0.5 ? 0.0125 : 0.022) * (1.0 + 0.5 * nearL * (1.0 - vAsh));
          float size = keep * min(uSize * uBig * uScale / max(depth, 0.5), cap);
          // A far flake never shrinks under a pixel and a half: it thins instead.
          float minPx = 1.5 * uScale / 720.0;
          if (size < minPx && keep > 0.0) {
            vAlpha *= max(size / minPx, 0.35);
            size = minPx;
          }
          vAxis = vec2(1.0, 0.0);
          vRatio = 1.0;
          vFar = layer * 0.5;
          if (uStreak > 0.0 && keep > 0.0) {
            // Sideways motion streaks: the wind plus a little of the camera's own travel, 8 to 20 px
            // long (at 720p), thinner and fainter in the far layer, long and bold right by the lens.
            vec3 rel = uFall * speed - uCamVel * 0.12;
            vec4 c0 = projectionMatrix * mv;
            vec4 c1 = projectionMatrix * modelViewMatrix * vec4(wp + rel * 0.05, 1.0);
            float px720 = uScale / 720.0;
            vec2 dpx = vec2(1.0, 0.0);
            if (c0.w > 0.1 && c1.w > 0.1) dpx = (c1.xy / c1.w - c0.xy / c0.w) * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0) * uScale * 0.5;
            float len = length(dpx);
            vAxis = len > 0.001 ? vec2(dpx.x, -dpx.y) / len : vec2(1.0, 0.0);
            float lmax = mix(mix(20.0, 11.0, farL), 48.0, nearL) * px720;
            float lmin = mix(mix(12.0, 7.0, farL), 30.0, nearL) * px720;
            float l = clamp(len, lmin, lmax);
            float thick = mix(mix(2.2, 1.0, farL) * clamp(28.0 / max(depth, 1.0), 0.6, 1.4), 4.2, nearL) * px720 * uBig;
            vRatio = clamp(thick / l, 0.05, 1.0);
            size = l;
            vAlpha *= mix(mix(0.95, 0.55, farL) * mix(0.25, 1.0, smoothstep(2.5, 12.0, depth)), 0.85, nearL);
            vFar = mix(vFar, 0.0, nearL);
          }
          // Looking toward the key light, a flake is lit through (forward scatter).
          vLit = pow(max(dot(normalize(wp - uCam), uSunDir), 0.0), 3.0);
          gl_PointSize = size;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec3 uFog;
        uniform vec3 uSunColor;
        uniform vec3 uSnowLit;
        uniform vec3 uSnowShade;
        uniform float uAlpha;
        uniform float uStreak;
        uniform float uKind;
        uniform float uAdd;
        uniform float uPale;
        varying float vAlpha;
        varying float vSeed;
        varying vec2 vAxis;
        varying float vRatio;
        varying float vFar;
        varying float vLit;
        varying float vAsh;
        varying float vFlip;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float a;
          // What the frame's light makes of a pale flake: the snow's own lit colour with a trace of the
          // key light's, in the snow's shade away from it, lifted where the light comes through it.
          vec3 air = mix(uSnowShade * 1.25, vec3(1.0), 0.72) * mix(vec3(1.0), uSunColor, 0.3);
          vec3 col = uColor * air * (0.9 + 0.7 * vLit);
          float add = uAdd;
          if (uStreak > 0.0) {
            // A tapered streak along the motion axis, its head a little brighter than its tail.
            vec2 q = vec2(dot(c, vAxis), dot(c, vec2(-vAxis.y, vAxis.x)) / vRatio) * 2.0;
            a = smoothstep(1.0, 0.2, abs(q.x)) * smoothstep(1.0, 0.25, abs(q.y)) * (0.75 + 0.25 * q.x) * vAlpha * uAlpha;
            // Never darker than the fog behind it: far streaks lean toward the fog, near ones are white.
            col = max(mix(col, uFog, vFar * 0.45), uFog * 1.04);
          } else {
            // Petals are little ovals that turn as they fall: face on, then nearly edge on.
            if (uKind > 0.5 && uKind < 1.5) c.y *= mix(1.5, 3.4, vFlip);
            float d = length(c) * 2.0;
            a = smoothstep(1.0, 0.6, d) * vAlpha * uAlpha;
            if (uKind > 0.5 && uKind < 1.5) {
              // Blossom is the light: backlit it glows past its own pink.
              col = uColor * mix(vec3(0.86, 0.84, 0.94), vec3(1.0), 0.5 + 0.5 * vFlip) * mix(vec3(1.0), uSunColor, 0.25) * (0.92 + 1.1 * vLit);
            } else if (uKind > 1.5 && uKind < 2.5) {
              if (vAsh > 0.5) {
                // Ash: a grey flake in the frame's light, lying over the picture.
                col = vec3(0.44, 0.41, 0.46) * mix(uSnowShade * 1.3, uSnowLit * uSunColor, 0.45 + 0.4 * vLit);
                a *= 0.8;
                add = 0.0;
              } else {
                // An ember: a hot core that flickers as it rises.
                col = uColor * (0.75 + 0.6 * vSeed) * (0.6 + 0.9 * vFlip) * (1.0 + 1.2 * smoothstep(0.6, 0.0, d));
              }
            } else if (uKind > 2.5) col = uColor * (0.8 + 0.4 * vSeed);
            // (Round 9's feel pass, Gablefall: a flake against its pale snow-cloud sky was a step darker than the sky, and the
            // near ones read to every critic as smudges on the lens. Where the palette asks, never darker than the air.)
            if (uKind < 0.5) col = mix(col, max(col, uFog * 1.04), uPale);
          }
          if (a < 0.01) discard;
          gl_FragColor = vec4(linearToOutputTexel(vec4(col, 1.0)).rgb * a, a * (1.0 - add));
        }
      `,
    });
    this.points = new Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 4;
  }

  /** kind: 0 snow, 1 petals, 2 embers (and ash), 3 wisps. */
  configure(opts: { density: number; kind: number; color: Color; streak: number; size: number; alpha: number; fall: Vector3; additive: boolean; near?: number; pale?: number }): void {
    const u = this.mat.uniforms;
    // (Round 9's feel pass: the near layer's share, scaled, and the flakes' paleness, Gablefall's own; every other fall
    // as it was.)
    this.nearK = opts.near ?? 1;
    u.uPale.value = opts.pale ?? 0;
    u.uDensity.value = opts.density;
    u.uKind.value = opts.kind;
    u.uColor.value.copy(opts.color);
    u.uStreak.value = opts.streak;
    u.uSize.value = opts.size;
    u.uAlpha.value = opts.alpha;
    u.uFall.value.copy(opts.fall);
    u.uAdd.value = opts.additive ? 1 : 0;
    this.points.visible = opts.density > 0.001;
  }

  setScale(px: number): void {
    this.mat.uniforms.uScale.value = px;
  }

  /** The share of the flakes each layer takes (near, body, far), for the cost report and tests. */
  get layers(): [number, number, number] {
    const l = this.mat.uniforms.uLayers.value as Vector2;
    return [l.x, l.y - l.x, 1 - l.y];
  }

  /** Called once per frame with the camera position; also tracks the camera's velocity, which
   *  the powder and the blizzard streaks use to stretch along their motion through the lens. */
  follow(cam: Vector3): void {
    this.mat.uniforms.uCam.value.copy(cam);
    const t = shared.uTime.value;
    const dt = t - this.lastT;
    // (Round 10: the eases below are per second, as they were at 60 Hz; per frame they ran 2.4 times as fast at 144 Hz.)
    const step = this.lastT < 0 || dt > 0.25 || dt < 0 ? 1 / 60 : dt;
    // Reduced motion stills the gusts (the fall itself stays: weather is a beat, its lurch is motion).
    const g = this.mat.uniforms.uGust;
    g.value += ((fx.reduced ? 0 : 1) - g.value) * (1 - Math.exp(-5 * step));
    // Low: the same three layers with less in the far box, each flake a little larger.
    const low = fx.tier === 0;
    this.mat.uniforms.uBig.value = low ? 1.35 : 1;
    (this.mat.uniforms.uLayers.value as Vector2).set((low ? 0.08 : 0.06) * this.nearK, low ? 0.8 : 0.66);
    if (this.lastT < 0 || dt > 0.25 || dt < 0) camVel.set(0, 0, 0);
    else if (dt > 1e-4) {
      this.tmp.subVectors(cam, this.lastCam).divideScalar(dt);
      // Camera cuts (revive, results) would read as a huge velocity for a frame.
      if (this.tmp.lengthSq() > 80 * 80) this.tmp.setLength(80);
      // (Half the way a 60 Hz frame: 1 - 0.5^(60 dt).)
      camVel.lerp(this.tmp, 1 - Math.exp(-41.6 * dt));
    }
    if (dt !== 0 || this.lastT < 0) {
      this.lastCam.copy(cam);
      this.lastT = t;
    }
  }
}
