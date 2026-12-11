import { BufferAttribute, BufferGeometry, type Camera, CircleGeometry, Color, Mesh, NormalBlending, Object3D, Quaternion, RingGeometry, Sphere, ShaderMaterial, Vector2, Vector3 } from 'three';
import { Course } from '../sim/course';
import { FIRST_RUN_STOMP } from '../sim/sim';
import { reduced } from '../ui/motion';
import type { Snap } from '../game/run';
import { shared } from './materials';

// The perfect-landing telegraph: while airborne, a ring on the snow marks where you will touch
// down and closes in as the moment approaches. Inside the stomp window it flashes gold-white:
// press then. A perfect landing presses a burst crater (a raised ridge of displaced powder ringing
// the whole sled, sunlit gold-cream on the faces turned to the sun and periwinkle on the others,
// feathering into the snow, with tongues of powder thrown out past it, a ring that reads from the low
// chase camera and at thumbnail size; particles.ts throws the airborne burst of billows, the crown
// and a few gold sparks low over the snow) that settles into the snow and dissolves once the
// rider has raced on, and gifts crowding the rider shrink away for a moment so the stomp reads. Also a soft contact shadow under the sled on every quality tier.

function ringMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    blending: NormalBlending,
    uniforms: { uColor: { value: new Color('#FFFFFF') }, uEdge: { value: shared.uSnowDeep.value.clone() }, uAlpha: { value: 0 }, uHot: { value: 0 }, uInner: { value: 0.62 }, uSpin: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uEdge;
      uniform float uAlpha;
      uniform float uHot;
      uniform float uInner;
      uniform float uSpin;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float band = smoothstep(uInner, uInner + 0.1, d) * smoothstep(0.9, 0.82, d);
        // A thin dark outline just outside the bright band keeps the ring readable on bright snow.
        float edge = smoothstep(0.82, 0.88, d) * smoothstep(1.0, 0.93, d);
        // In the stomp window a soft halo just inside the band, not a fill: a filled disc reads as a
        // white plate under the sled from the low chase camera.
        float glow = smoothstep(uInner - 0.14, uInner, d) * 0.3 * uHot;
        vec3 col = uColor * (1.0 + uHot * 0.9);
        // Dashed like a reticle while it closes, solid in the stomp window. A solid ring seen from the
        // low chase camera read as a white plate lying under the sled, not as a telegraph.
        vec2 q = vUv - 0.5;
        float turn = fract(atan(q.y, q.x) / 6.2831853 * 14.0 + uSpin);
        float dash = mix(smoothstep(0.0, 0.06, turn) * smoothstep(0.62, 0.56, turn), 1.0, uHot);
        float a = max(band * dash, glow);
        edge *= dash;
        vec3 c = mix(uEdge, col, a / max(a + edge * 0.55, 0.001));
        gl_FragColor = vec4(c, max(a, edge * 0.55) * uAlpha);
        #include <colorspace_fragment>
      }
    `,
  });
}

function blobMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    uniforms: { uColor: { value: new Color('#3E4C9A') }, uAlpha: { value: 0.4 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uAlpha;
      varying vec2 vUv;
      void main() {
        float d = length((vUv - 0.5) * vec2(1.0, 0.75)) * 2.0;
        gl_FragColor = vec4(uColor, smoothstep(1.0, 0.1, d) * uAlpha);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Crater decal radius in metres (the longest streaks, about 2.4 m off a lip 1.5 m out, reach about
 *  95% of it). */
const CRATER_R = 4.2;
const CRATER_SEGS = 24;
const CRATER_LIFE = 6;
/** Seconds the crater rides along under the sled before it is left in the snow. */
const FOLLOW = 0.42;
/** Round 11 (the perf2 lane): the touchdown march's block (ticks) and the clearance (m) over the snow at both of its ends
 *  that lets the ticks inside it go unasked (LandingAid.update). At 40 m/s a block is 2 m of travel, so the snow would
 *  have to rise 4 m and fall away again inside 2 m to hide a touchdown. Four ticks and 3 m missed two in 12,000 random
 *  flights (Gablefall's roof ridges); three and 4 m none, asking the ground 57% as often (tests/landingmarch.test.ts). */
export const MARCH_BLOCK = 3;
export const MARCH_CLEAR = 4;
/** Round 8: the stomp's shockwave, how far it runs (m, at a single stomp's width) and how long it takes (s).
 *  While it runs the crater's grid is laid wide enough to hold it, then drawn back to the crater's own size. */
export const WAVE_R = 8.5;
export const WAVE_S = 0.55;
/** The grid's half-size while the wave runs, in crater radii (a margin past the ring's crest). */
const WAVE_EXT = (WAVE_R + 0.9) / CRATER_R;

/** Round 12 (the g1 lane, G3's garbage): the crater's grid is laid on a lattice of the world, a cell a twelfth of its
 *  half-size as before, with a cell more on each side than the disc needs, and its pattern is centred on the sled by an
 *  offset (`uOff`), not by where its vertices fall. A crater riding along under the sled (FOLLOW) then keeps the heights
 *  it already holds and asks the course only for the rows and columns it has moved onto: after a first lay of 729
 *  (27 × 27, where the old grid asked 625), about 20 `Course.ground` calls a frame at 30 m/s where it made 625, so about
 *  a thirteenth of the calls over its 0.42 s ride (tests/craterlattice); each vertex still on the ground itself. */
export const GRID_CELLS = CRATER_SEGS + 2;
const GRID_V = GRID_CELLS + 1;
const GRID_HALF = GRID_CELLS / 2;

export class CraterLattice {
  /** The heights of the window last laid (GRID_V a side, row by row), and the spare the next is written into. */
  private hts = new Float64Array(GRID_V * GRID_V);
  private spare = new Float64Array(GRID_V * GRID_V);
  private cx = 0;
  private cz = 0;
  /** The cell the window was laid at (0: nothing held). */
  private h = 0;
  /** The `Course.ground` calls the last lay made. */
  asked = 0;

  /** Drops what it holds (a new crater, or another course). */
  forget(): void {
    this.h = 0;
  }

  /** Lays a grid of half-size R centred on (x, z), sim coordinates, into pos (three.js coordinates, 0.05 m over the
   *  snow), and the pattern's offset from the grid, in R, into off. Vertex (i, j) is the course's (cx + i - GRID_HALF)
   *  by (cz + GRID_HALF - j) cells. */
  lay(c: { ground(x: number, z: number): number }, x: number, z: number, R: number, pos: Float32Array, off: { x: number; y: number }): void {
    const h = R / (CRATER_SEGS / 2);
    const cx = Math.round(x / h);
    const cz = Math.round(z / h);
    const held = this.h === h;
    const di = cx - this.cx;
    const dj = this.cz - cz;
    const was = this.hts;
    const out = this.spare;
    let asked = 0;
    for (let j = 0; j < GRID_V; j++) {
      const sz = (cz + GRID_HALF - j) * h;
      const pj = j + dj;
      const row = held && pj >= 0 && pj < GRID_V;
      for (let i = 0; i < GRID_V; i++) {
        const k = j * GRID_V + i;
        const wx = (cx + i - GRID_HALF) * h;
        const pi = i + di;
        let y: number;
        if (row && pi >= 0 && pi < GRID_V) y = was[pj * GRID_V + pi];
        else {
          y = c.ground(wx, sz);
          asked++;
        }
        out[k] = y;
        pos[k * 3] = wx;
        pos[k * 3 + 1] = y + 0.05;
        pos[k * 3 + 2] = -sz;
      }
    }
    this.spare = was;
    this.hts = out;
    this.cx = cx;
    this.cz = cz;
    this.h = h;
    this.asked = asked;
    off.x = (cx * h - x) / R;
    off.y = (z - cz * h) / R;
  }
}

function craterMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    blending: NormalBlending,
    uniforms: {
      uT: { value: 0 },
      uSeed: { value: 0 },
      uFwd: { value: new Vector3(0, 0, -1) },
      uSunDir: shared.uSunDir,
      uSunColor: shared.uSunColor,
      uLit: shared.uSnowLit,
      uShade: shared.uSnowShade,
      uDeep: shared.uSnowDeep,
      uFog: shared.uFog,
      uFogNear: shared.uFogNear,
      uFogFar: shared.uFogFar,
      uFocus: shared.uFocus,
      uExt: { value: 1 },
      uOff: { value: new Vector2() },
    },
    vertexShader: /* glsl */ `
      attribute vec2 aP;
      uniform vec2 uOff;
      varying vec2 vQ;
      varying vec3 vWorldPos;
      void main() {
        // (Round 12: the grid lies on the world's lattice; uOff puts the pattern back on the crater's centre.)
        vQ = aP + uOff;
        vWorldPos = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uT;
      uniform float uSeed;
      uniform vec3 uFwd;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uLit;
      uniform vec3 uShade;
      uniform vec3 uDeep;
      uniform vec3 uFog;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec3 uFocus;
      uniform float uExt;
      varying vec2 vQ;
      varying vec3 vWorldPos;
      float h11(float x) { return fract(sin(x * 127.1 + uSeed * 311.7) * 43758.5453); }
      // Metres to the decal's unit radius.
      #define M(x) ((x) / ${CRATER_R.toFixed(2)})
      #define FOLLOW_S ${FOLLOW.toFixed(2)}
      #define WAVE_S ${WAVE_S.toFixed(2)}
      // A hard-edged band lo < r < hi, anti-aliased by one pixel either side.
      float band(float r, float lo, float hi, float aa) {
        return smoothstep(lo - aa, lo + aa, r) * smoothstep(hi + aa, hi - aa, r);
      }
      void main() {
        // (Round 8: while the shockwave runs the grid is laid wider, uExt crater radii; the crater's own parts
        // are measured in crater radii as before.)
        vec2 vP = vQ * uExt;
        float r = length(vP);
        if (r > uExt) discard;
        // One pixel of radius, capped: seen at a grazing angle the radial derivative is huge, and an
        // edge padded by it smears into a soft blob (the oil puddle the critics saw).
        float aa = min(fwidth(r) * 0.75, M(0.03));
        vec2 dir = vP / max(r, 0.0001);
        vec2 sun = uSunDir.xz / max(length(uSunDir.xz), 0.001);
        float sunward = dot(dir, sun);
        float t = uT;
        // The bowl punches open in the first 0.1 s and the streaks shoot out over 0.14 s (slower, the
        // frame the eye catches at touchdown showed a glowing ring with no powder thrown out of it).
        float open = 1.0 - pow(1.0 - clamp(t / 0.1, 0.0, 1.0), 3.0);
        float shoot = 1.0 - pow(1.0 - clamp(t / 0.14, 0.0, 1.0), 2.0);
        // The impact flash: about 80 ms of white-gold on the lip and the streak roots, the one
        // instant the burst may bloom. After it the gold sits just under the bloom threshold.
        float flash = exp(-t * 14.0);
        // Gold while it rides with the sled; left in the snow it settles to a pale cream lip (seen at a
        // grazing angle a full gold rim behind the lens read as a streak across the bottom of the frame).
        float goldK = 1.0 - smoothstep(FOLLOW_S - 0.1, FOLLOW_S + 0.3, t);
        float ang = atan(vP.y, vP.x);
        vec2 fw2 = normalize(uFwd.xz + vec2(0.0001));
        float ahead = dot(dir, fw2);
        // 1 straight out to either side of the sled, 0 ahead and behind.
        float sideK = abs(dir.x * fw2.y - dir.y * fw2.x);
        // The burst crater (ART.md section 4): a round bowl 1.4 m out to its lip, ringing the whole tray
        // and rider, so the low chase camera sees the lip either side of the sled. It is displaced snow,
        // not paint: the lip is a raised ridge of powder, lit on its faces turned to the sun and shaded
        // periwinkle on the others, feathering out into the snow with no outer stroke, and powder streaks
        // are thrown out over it. A flat gold band over a navy groove ringed by dark spokes read as a UI
        // target reticle painted on the snow (and a soft blob before it as an oil puddle).
        float R0 = M(1.4) * (0.5 + 0.5 * open);
        vec3 gold = vec3(1.0, 0.76, 0.3);
        // Fresh powder, a step brighter than the lit snow it is thrown over, with a trace of the sun.
        vec3 powder = mix(uLit, vec3(1.0, 0.97, 0.92), 0.4) * mix(vec3(1.0), uSunColor, 0.35) * 1.05;
        // The shaded faces of thrown powder: the snow's own periwinkle, a step deeper than its shade, so
        // the ridge holds its form seen edge-on from the low chase camera.
        vec3 shadeP = mix(uShade, uDeep, 0.3);
        // Premultiplied colour and coverage, layered bottom to top.
        vec3 P = vec3(0.0);
        float A = 0.0;
        // The pressed bowl: only the faintest cool tint, so it reads as snow, not a pool.
        float kb = (1.0 - smoothstep(R0 - M(0.4), R0 - M(0.05), r)) * 0.18;
        P = uShade * kb;
        A = kb;
        // Streaks: 12 rays of powder thrown out over the lip, longest to the sides (where the chase camera
        // sees them fan across the snow), shorter ahead and behind. Each is a soft tapering tongue of
        // fresh powder with a periwinkle shadow along its side away from the sun, so it reads as snow
        // lying on snow. (The ones thrown back at the lens are shorter, so a high phone camera does not
        // see searchlights.)
        float N = 12.0;
        float u = (ang / 6.2831853 + 0.5) * N;
        float sec = floor(u);
        float jit = (h11(sec) - 0.5) * 0.36;
        float sAcross = (fract(u) - 0.5 - jit) * 6.2831853 * r / N;
        float across = abs(sAcross);
        float r0 = R0 + M(0.04);
        float len = M(1.2 + 1.0 * h11(sec + 7.0)) * mix(0.5, 1.0, sideK) * mix(1.0, 0.7, smoothstep(0.3, 0.9, abs(ahead)));
        float tip = r0 + len * shoot;
        float along = clamp((r - r0) / max(len, 0.01), 0.0, 1.0);
        float w = M(0.22) * (1.0 - along) + 0.0005;
        float awx = min(fwidth(across), M(0.02)) + w * 0.35;
        float ray = smoothstep(w + awx, w - awx, across) * smoothstep(r0 - M(0.1), r0 + M(0.05), r) * smoothstep(tip + M(0.12), tip - M(0.25), r);
        // Which side of the streak faces away from the sun (its own little shadow), across the ray.
        vec2 tang = vec2(-dir.y, dir.x);
        float awaySun = sAcross * sign(dot(tang, sun) + 0.0001);
        vec3 rayCol = mix(powder, shadeP, smoothstep(-0.25 * w, 0.6 * w, -awaySun) * 0.85);
        rayCol = mix(rayCol, mix(powder, gold, 0.5), 0.4 * (1.0 - smoothstep(0.0, 0.35, along)) * goldK);
        rayCol = mix(rayCol, vec3(1.0, 0.95, 0.82), flash * 0.6);
        float kr = ray * mix(0.9, 0.3, along);
        P = rayCol * kr + P * (1.0 - kr);
        A = kr + A * (1.0 - kr);
        // The lip: a ridge of powder about 0.3 m wide. Each face is lit where it turns to the sun (the
        // outer face on the sun side, the inner face on the far side) and shaded periwinkle where it
        // turns away; its crest is the brightest line, and both its edges feather into the snow.
        float Rc = R0 + M(0.06);
        float lw = M(0.3);
        float q = (r - Rc) / lw;
        float face = clamp(q * 1.6, -1.0, 1.0) * sunward;
        float litK = smoothstep(-0.55, 0.45, face + 0.12);
        vec3 lipCol = mix(shadeP, powder, litK);
        // Gold catches the sunlit faces while the crater rides with the sled; left in the snow it settles
        // to the snow's own cream (a gold rim seen from behind read as a streak across the frame).
        lipCol = mix(lipCol, mix(powder, gold, 0.7), litK * goldK * 0.3);
        lipCol = mix(lipCol, mix(lipCol, vec3(1.0, 0.98, 0.94), 0.45), (1.0 - smoothstep(0.0, 0.35, abs(q))) * (0.4 + 0.6 * litK));
        lipCol = mix(lipCol, vec3(1.25, 1.18, 1.05), flash);
        float kk = smoothstep(-1.15, -0.55, q) * (1.0 - smoothstep(0.4, 1.5, q)) * 0.96;
        P = lipCol * kk + P * (1.0 - kk);
        A = kk + A * (1.0 - kk);
        // The shockwave: a ring of displaced powder racing out over the snow from the lip in the first
        // third of a second, a sunlit crest with a periwinkle trough dragged behind it, thinning and
        // widening as it runs out (displaced snow, never a painted ring).
        float sw = clamp(t / 0.34, 0.0, 1.0);
        float Rs = R0 + M(0.25) + M(2.2) * (1.0 - pow(1.0 - sw, 2.2));
        float sq = (r - Rs) / M(0.14 + 0.26 * sw);
        float swK = (1.0 - sw) * (1.0 - sw) * smoothstep(0.0, 0.025, t);
        float faceW = smoothstep(-0.6, 0.6, -sq * sunward + 0.2);
        float kt = exp(-(sq + 1.7) * (sq + 1.7) * 1.4) * swK * 0.5;
        P = shadeP * kt + P * (1.0 - kt);
        A = kt + A * (1.0 - kt);
        float kc = exp(-sq * sq * 2.4) * swK * 0.9;
        vec3 crestC = mix(mix(shadeP, powder * 1.1, 0.55 + 0.45 * faceW), vec3(1.2, 1.12, 0.98), flash * 0.7);
        P = crestC * kc + P * (1.0 - kc);
        A = kc + A * (1.0 - kc);
        // Round 8 (the events lane): the stomp's own shockwave, the event in the snow. A ring of snow heaved up
        // runs on from the crater's own shockwave out to about 8.5 m in half a second, a hand's width tall: its
        // crest a bright line of lifted powder (lit on its sun side, its own periwinkle on the other) and a cool
        // trough dragged in behind it. For its first tenth of a second the crest burns
        // white-gold and the snow inside it lifts toward the light; then it is snow. It thins and widens as
        // it runs and is gone by WAVE_S. Displaced snow, never a painted target.
        if (t < WAVE_S) {
          float wk = t / WAVE_S;
          float run = 1.0 - pow(1.0 - wk, 2.4);
          // (From past the crater's own shockwave, so the two are one wave running on, not rings inside rings: with
          // an echo and both waves at once a critic read four even bands as a target.)
          float Rw = M(3.4) + M(${(WAVE_R - 3.4).toFixed(2)}) * run;
          float ww = M(0.14 + 0.3 * wk);
          float wq = (r - Rw) / ww;
          float wK = pow(1.0 - wk, 1.4) * smoothstep(0.0, 0.03, t);
          float hot = exp(-t * 11.0);
          // The ring's outer face turned to the sun is lit; the far side of the ring is its shade.
          float wFace = smoothstep(-0.7, 0.7, sunward + 0.25);
          vec3 waveC = mix(shadeP, powder * 1.12, 0.45 + 0.55 * wFace);
          waveC = mix(waveC, vec3(1.25, 1.12, 0.86), hot * 0.75);
          // The snow inside the ring lifts toward the light for the impact's instant.
          float kw = (1.0 - smoothstep(Rw * 0.6, Rw, r)) * hot * 0.1;
          P = mix(powder, vec3(1.15, 1.06, 0.88), 0.5) * kw + P * (1.0 - kw);
          A = kw + A * (1.0 - kw);
          float kTr = exp(-(wq + 2.0) * (wq + 2.0) * 0.9) * wK * 0.3;
          P = shadeP * kTr + P * (1.0 - kTr);
          A = kTr + A * (1.0 - kTr);
          float kCr = exp(-wq * wq * 2.2) * wK * 0.7;
          P = waveC * kCr + P * (1.0 - kCr);
          A = kCr + A * (1.0 - kCr);
        }
        float life = 1.0 - smoothstep(${CRATER_LIFE - 2}.0, ${CRATER_LIFE}.0, t);
        float d = length(cameraPosition - vWorldPos);
        float fogF = smoothstep(uFogNear, uFogFar, d);
        vec3 col = mix(P / max(A, 0.001), uFog, fogF);
        // The burst belongs around the rider. For the first moment the whole ring shows, its near
        // side too (only right under the lens does it give way), so it reads as a burst all round the
        // sled; once the sled has raced on and the crater slides back toward the lens, it dissolves
        // (by view depth relative to the rider's) instead of sweeping across the bottom of the frame.
        float zf = -(viewMatrix * vec4(vWorldPos, 1.0)).z;
        float zr = -(viewMatrix * vec4(uFocus - vec3(0.0, 0.9, 0.0), 1.0)).z;
        float nearK = zr > 1.0 ? mix(smoothstep(zr * 0.38, zr * 0.62, zf), smoothstep(zr * 0.55, zr * 0.9, zf), smoothstep(${FOLLOW.toFixed(2)}, ${(FOLLOW + 0.5).toFixed(2)}, t)) : 1.0;
        float a = A * life * (1.0 - fogF) * nearK;
        if (a < 0.004) discard;
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** One crater decal: a small grid conformed to the ground. For its first moment (FOLLOW) it rides
 *  along under the sled while it bursts open, so the chase camera sees the ring round the sled for
 *  as long as the eye needs (at 20 m/s a crater left where the sled touched down was behind the lens
 *  within a tenth of a second, a gold smear across the bottom of the frame); then it stays pressed
 *  into the snow where it was released. */
class Crater {
  readonly mesh: Mesh;
  readonly mat = craterMaterial();
  private geo = new BufferGeometry();
  private pos: Float32Array;
  private readonly grid = new CraterLattice();
  t = -1;
  following = false;

  constructor() {
    const n = GRID_V;
    this.pos = new Float32Array(n * n * 3);
    // (Each vertex's place in the grid, in its half-size R: a twelfth of R a cell, from -13/12 to 13/12.)
    const p = new Float32Array(n * n * 2);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        p[(j * n + i) * 2] = (i - GRID_HALF) / (CRATER_SEGS / 2);
        p[(j * n + i) * 2 + 1] = (j - GRID_HALF) / (CRATER_SEGS / 2);
      }
    }
    const idx: number[] = [];
    for (let j = 0; j < GRID_CELLS; j++) {
      for (let i = 0; i < GRID_CELLS; i++) {
        const a = j * n + i;
        idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    }
    this.geo.setAttribute('position', new BufferAttribute(this.pos, 3));
    this.geo.setAttribute('aP', new BufferAttribute(p, 2));
    this.geo.setIndex(idx);
    // Room for the widest streak crater (1.6 times).
    this.geo.boundingSphere = new Sphere(new Vector3(), CRATER_R * 1.6 * WAVE_EXT * 1.5);
    this.mesh = new Mesh(this.geo, this.mat);
    this.mesh.renderOrder = 2;
    this.mesh.visible = false;
    this.mesh.matrixAutoUpdate = false;
  }

  /** How wide this crater is pressed (1, or up to 1.6 for a stomp streak): every part of it, bowl, lip
   *  and streaks, grows with the grid it is drawn on. */
  private scale = 1;
  /** The grid's half-size in crater radii: WAVE_EXT while the shockwave runs, then 1. */
  private ext = 1;
  private readonly at = { x: 0, z: 0, fx: 0, fz: -1 };
  private course: Course | null = null;

  stamp(c: Course, x: number, z: number, fx: number, fz: number, scale = 1): void {
    this.scale = scale;
    this.ext = WAVE_EXT;
    this.mat.uniforms.uExt.value = WAVE_EXT;
    this.course = c;
    this.grid.forget();
    this.place(c, x, z, fx, fz);
    this.mat.uniforms.uSeed.value = Math.random() * 100;
    this.mat.uniforms.uT.value = 0;
    this.t = 0;
    this.following = true;
    this.mesh.visible = true;
  }

  /** Conforms the grid to the ground around (x, z), sim coordinates. */
  place(c: Course, x: number, z: number, fx: number, fz: number): void {
    const R = CRATER_R * this.scale * this.ext;
    this.at.x = x;
    this.at.z = z;
    this.at.fx = fx;
    this.at.fz = fz;
    // (Local x is world x, local y is three.js z: sim z is flipped. Round 12: on the lattice, CraterLattice.)
    this.grid.lay(c, x, z, R, this.pos, this.mat.uniforms.uOff.value);
    (this.geo.getAttribute('position') as BufferAttribute).needsUpdate = true;
    this.geo.boundingSphere!.center.set(x, c.ground(x, z), -z);
    this.mat.uniforms.uFwd.value.set(fx, 0, fz);
  }

  update(dt: number): void {
    if (this.t < 0) return;
    this.t += dt;
    if (this.t >= FOLLOW) this.following = false;
    // The shockwave has run: the grid is drawn back to the crater's own size where it was last laid.
    if (this.ext > 1 && this.t >= WAVE_S && this.course) {
      this.ext = 1;
      this.mat.uniforms.uExt.value = 1;
      this.place(this.course, this.at.x, this.at.z, this.at.fx, this.at.fz);
    }
    if (this.t >= CRATER_LIFE) {
      this.t = -1;
      this.mesh.visible = false;
      return;
    }
    this.mat.uniforms.uT.value = this.t;
  }
}

const tmpN = new Vector3();
const Z_AXIS = new Vector3(0, 0, 1);

/** The sim's stomp window before touchdown, in ticks: a press (or a grab let go) this close stomps (sim.ts
 *  stompTicks: 9, and FIRST_RUN_STOMP on a save's very first run). */
const STOMP_TICKS = 9;

/** Seconds before touchdown the ring burns gold: the sim's own stomp window, so a first-timer who presses on the
 *  flash is right (round 8: the first run's window is wider). */
export function stompWindowS(firstRun: boolean): number {
  return (firstRun ? FIRST_RUN_STOMP : STOMP_TICKS) / 60;
}

/** A deep grab still held this close to touchdown (s) turns the ring to the clock's amber and throbs it: let go. */
export const DEEP_WARN_S = 0.55;
/** Amber: time running out (ART.md 1), never a reward. */
const AMBER = '#FFB040';
/** Round 11 (the perf2 lane): the ring's colours parsed once, not each frame of a flight. */
const RING_HOT = new Color('#FFE08A');
const RING_PLAIN = new Color('#F5F3FF');
const RING_AMBER = new Color(AMBER);

export class LandingAid {
  readonly root = new Object3D();
  private ring: Mesh;
  private ringMat = ringMaterial();
  /** The tier draws no cast shadows (Low): the blob is the rider's whole shadow, so it is drawn larger,
   *  darker and thrown a little off the sled away from the sun, where the chase lens can see it. Under
   *  the sled alone it was hidden by the sled, and the rider floated. */
  painted = false;
  private blob: Mesh;
  private blobMat = blobMaterial();
  private q = new Quaternion();
  private g = { x: 0, z: 0 };
  /** Seconds until predicted touchdown (Infinity when grounded). */
  timeToLand = Infinity;
  /** The chase camera (world.ts), so an airborne sled's shadow is kept in its frame. */
  eye: Camera | null = null;
  private probe = new Vector3();
  private shown = 0;
  private craters: Crater[] = [];
  private next = 0;
  /** Seconds left of the moment after a perfect landing when gifts crowding the rider shrink away. */
  private clearT = 0;

  constructor(private course: Course) {
    this.ring = new Mesh(new RingGeometry(0.5, 1, 48, 1), this.ringMat);
    this.ring.renderOrder = 2;
    this.blob = new Mesh(new CircleGeometry(1, 24), this.blobMat);
    this.blob.renderOrder = 2;
    this.root.add(this.ring, this.blob);
    // A few craters, so a quick chain of perfect landings each leaves its own mark.
    for (let i = 0; i < 3; i++) {
      const c = new Crater();
      this.craters.push(c);
      this.root.add(c.mesh);
    }
  }

  /** The current stomp streak (Feel.streak): the stomp window's ring opens a little wider as a streak
   *  builds (x(1.08 + 0.04n)), so the next stomp reads as a bigger target. */
  streak = 0;
  /** Round 8: the stomp window (s) the gold flash keeps to (stompWindowS: wider on a first run). */
  stompS = stompWindowS(false);
  /** Round 8: a deep grab is held (tier 2 on): near the snow the ring warns in amber until it is let go. */
  deepGrab = false;
  private warnT = 0;
  /** Where the contact shadow stands this frame (sim metres), kept in the lens's frame: a warning ring stands there. */
  private blobAt = { x: 0, z: 0, on: false };

  /** Burst crater pressed into the snow on a perfect landing. `strength` is its width, 1 for a single
   *  stomp up to 1.6 for a streak of five or more. */
  pulse(x: number, z: number, heading = 0, strength = 1): void {
    this.stamp(x, z, heading, strength);
    this.clearT = 0.5;
    // The telegraph has done its job: it goes at once, so the burst reads on its own.
    this.shown = 0;
    this.ring.visible = false;
  }

  /** Round 12 (b1): the crater alone, the telegraph left as it is (render/rewards.ts: a set piece won in the air, its
   *  landing still to come). */
  stamp(x: number, z: number, heading = 0, strength = 1): void {
    const c = this.craters[this.next];
    this.next = (this.next + 1) % this.craters.length;
    c.stamp(this.course, x, z, Math.sin(heading), -Math.cos(heading), Math.max(1, Math.min(1.6, strength)));
  }

  /** Round 11 (the course2 lane): a perfect landing that presses no crater (world.ts, under a forge street's swinging
   *  gates): the telegraph goes at once, as pulse's does, and the gifts crowding the rider still shrink away. */
  hush(): void {
    this.clearT = 0.5;
    this.shown = 0;
    this.ring.visible = false;
  }

  setCourse(c: Course): void {
    this.course = c;
    this.clearT = 0;
    shared.uFocusClear.value = 0;
    for (const cr of this.craters) {
      cr.t = -1;
      cr.mesh.visible = false;
    }
  }

  update(s: Snap, gravity: number, airTicks: number, dt: number, blobVisible: boolean): void {
    const c = this.course;
    for (const cr of this.craters) {
      cr.update(dt);
      // While it bursts open the ring rides with the sled (a jump or a crash lets it go).
      if (cr.following) {
        if (s.grounded && !s.crashed) cr.place(c, s.x, s.z, Math.sin(s.heading), -Math.cos(s.heading));
        else cr.following = false;
      }
    }
    // Full for 0.3 s, then the gifts grow back over 0.2 s.
    this.clearT = Math.max(0, this.clearT - dt);
    shared.uFocusClear.value = Math.min(1, this.clearT / 0.2);
    const g = this.g;
    // Contact shadow under the sled.
    const under = c.ground(s.x, s.z);
    const h = Math.max(0, s.y - under);
    this.blob.visible = blobVisible && !s.crashed;
    this.blobAt.on = false;
    if (this.blob.visible) {
      // An airborne sled's shadow falls a little ahead of the point under it, as if from a high light
      // behind the lens, so the chase camera (which rises with the sled) keeps it in the frame: straight
      // down it fell below the bottom edge after a metre or two of air, and a jump's height was
      // unreadable. Where the cast shadows are faint (Blizzard) it leans further, carrying the read.
      const faintK = 1 - shared.uShadowK.value;
      const vl = Math.hypot(s.vx, s.vz);
      let lead = vl > 0.5 ? (h * (0.55 + 0.6 * faintK)) / vl : 0;
      let bx = s.x + s.vx * lead;
      let bz = s.z + s.vz * lead;
      // On a big jump the chase camera rises with the sled and even that point drops below the bottom
      // edge: the shadow slides further ahead, a few steps at most, until it sits just inside the frame.
      if (this.eye && h > 0.3 && vl > 0.5) {
        const step = Math.max(0.6, h * 0.3) / vl;
        for (let i = 0; i < 12; i++) {
          if (this.probe.set(bx, c.ground(bx, bz), -bz).project(this.eye).y > -0.78) break;
          lead += step;
          bx = s.x + s.vx * lead;
          bz = s.z + s.vz * lead;
        }
      }
      if (this.painted) {
        const sun = shared.uSunDir.value;
        const hl = Math.hypot(sun.x, sun.z);
        if (hl > 0.05) {
          const reach = Math.min(0.75, 0.3 + (0.3 * hl) / Math.max(0.25, sun.y));
          bx -= (sun.x / hl) * reach;
          bz += (sun.z / hl) * reach;
        }
      }
      const gy = c.ground(bx, bz);
      c.gradient(bx, bz, g);
      const n = tmpN.set(-g.x, 1, g.z).normalize();
      this.blob.position.set(bx, gy + 0.03, -bz);
      // (Round 9: on the Old Run's walls the ground stands steep under a sled, and lifted straight up the shadow sank
      // into the wall's face: it is lifted off the wall along its own normal there.)
      if (c.kit) this.blob.position.set(bx + n.x * 0.07, gy + n.y * 0.07, -bz + n.z * 0.07);
      this.blobAt.x = bx;
      this.blobAt.z = bz;
      this.blobAt.on = true;
      this.blob.quaternion.setFromUnitVectors(Z_AXIS, n);
      this.blob.rotateZ(-s.heading);
      // It is how you judge a jump (ART.md section 2), so an airborne sled keeps a clear one: it
      // spreads and thins only gently with height, and where the cast shadows are faint (Blizzard's
      // overcast) it carries the read on its own, a little darker.
      const k = 1 + h * 0.09;
      const wide = this.painted ? 1.45 : 1;
      this.blob.scale.set(0.55 * k * wide, 0.95 * k * (this.painted ? 1.25 : 1), 1);
      this.blobMat.uniforms.uColor.value.copy(shared.uSnowDeep.value).multiplyScalar(0.75 - 0.15 * faintK);
      // (The painted shadow takes the shade's own hue: in the deep blue it read as a saturated disc,
      // a decal under the sled rather than its shadow on the snow.)
      if (this.painted) this.blobMat.uniforms.uColor.value.lerp(shared.uSnowShade.value, 0.55).multiplyScalar(0.8);
      this.blobMat.uniforms.uAlpha.value = Math.min(0.7, Math.max(0.3 + 0.2 * faintK, (0.5 + 0.25 * faintK) / (1 + h * 0.15))) + (this.painted ? 0.14 : 0);
    }

    // Predict touchdown with a ballistic march over the real ground function.
    this.timeToLand = Infinity;
    let px = s.x;
    let py = s.y;
    let pz = s.z;
    if (!s.grounded && !s.crashed) {
      let vy = s.vy;
      const step = 1 / 60;
      // (Round 11, the perf2 lane: the ground is asked once a block of MARCH_BLOCK ticks while the sled stands
      // MARCH_CLEAR m or more over it at both ends of the block, and at every tick otherwise, the block walked again
      // from its start: the same ticks, the same sums and the same touchdown as a tick at a time, unless the snow rose
      // more than MARCH_CLEAR m into the path and fell away again inside one block. Asked at every tick of a five-second
      // flight, the ground was 1.8 MB a second of a run's garbage: notes/r11-perf2.md 2.)
      let gap = s.y - under;
      let t = 0;
      while (t < 5) {
        if (gap > MARCH_CLEAR) {
          const bx = px;
          const by = py;
          const bz = pz;
          const bvy = vy;
          const bt = t;
          for (let k = 0; k < MARCH_BLOCK && t < 5; k++) {
            vy -= gravity * step;
            px += s.vx * step;
            py += vy * step;
            pz += s.vz * step;
            t += step;
          }
          const end = py - c.ground(px, pz);
          if (end > MARCH_CLEAR) {
            gap = end;
            continue;
          }
          px = bx;
          py = by;
          pz = bz;
          vy = bvy;
          t = bt;
          // (Through the block a tick at a time; past it, blocks again once clear.)
          for (let k = 0; k < MARCH_BLOCK && t < 5; k++) {
            vy -= gravity * step;
            px += s.vx * step;
            py += vy * step;
            pz += s.vz * step;
            t += step;
            const g = c.ground(px, pz);
            if (py <= g) {
              this.timeToLand = t;
              break;
            }
            gap = py - g;
          }
          if (this.timeToLand < Infinity) break;
          continue;
        }
        vy -= gravity * step;
        px += s.vx * step;
        py += vy * step;
        pz += s.vz * step;
        t += step;
        const g = c.ground(px, pz);
        if (py <= g) {
          this.timeToLand = t;
          break;
        }
        gap = py - g;
      }
    }
    const want = this.timeToLand < 5 && airTicks > 14 ? 1 : 0;
    this.shown += (want - this.shown) * Math.min(1, dt * (want ? 14 : 12));
    this.ring.visible = this.shown > 0.02;
    if (!this.ring.visible) return;
    // Once down there is no prediction left: the ring fades out where and as it was at touchdown
    // (recomputing it from no prediction blew it up to its widest, a pale disc round the landing).
    if (!want) {
      this.ringMat.uniforms.uAlpha.value = this.shown;
      return;
    }
    const t = this.timeToLand;
    // (The window is the sim's own, to the tick: a press on the first gold frame stomps.)
    const hot = t <= this.stompS + 1e-6 ? 1 : 0;
    // A deep grab still held as the snow comes up: the ring takes the clock's amber and throbs (steady under
    // reduced motion), and in the window it burns gold inside an amber edge: let go now and it is a stomp.
    const warn = this.deepGrab && t < DEEP_WARN_S;
    this.warnT = warn ? this.warnT + dt : 0;
    // It closes in to just around the sled, so the stomp flash still shows past the rider.
    const radius = 1.05 + 1.9 * Math.min(1, t / 1.1);
    // (A deep grab's warning stands round the sled's shadow, which is kept in the lens's frame: the touchdown point
    // of a leap often lies past its knuckle, where the lens cannot see the snow.)
    if (warn && !hot && this.blobAt.on) {
      px = this.blobAt.x;
      pz = this.blobAt.z;
    }
    c.gradient(px, pz, g);
    const n = tmpN.set(-g.x, 1, g.z).normalize();
    this.ring.position.set(px, c.ground(px, pz) + 0.05, -pz);
    this.ring.quaternion.copy(this.q.setFromUnitVectors(Z_AXIS, n));
    // (A warning ring stands wider than the sled, so it is never hidden under it.)
    this.ring.scale.setScalar(radius * (hot ? 1.08 + 0.04 * Math.min(5, Math.max(0, this.streak)) : warn ? 1.3 : 1));
    this.ringMat.uniforms.uColor.value.copy(hot ? RING_HOT : warn ? RING_AMBER : RING_PLAIN);
    if (warn && hot) this.ringMat.uniforms.uEdge.value.copy(RING_AMBER);
    else this.ringMat.uniforms.uEdge.value.copy(shared.uSnowDeep.value).multiplyScalar(0.7);
    // (The throb: about 7 a second, a quarter brighter at its peak.)
    this.ringMat.uniforms.uHot.value = hot || (warn ? (reduced() ? 0.85 : 0.6 + 0.4 * (0.5 + 0.5 * Math.cos(this.warnT * 44))) : 0);
    // The dashes wind inward as it closes (one dash per second of fall).
    this.ringMat.uniforms.uSpin.value = (t * 1.0) % 1;
    // The band thickens in the stomp window. It stays a ring: from the low chase camera a band much
    // wider than this foreshortens into a solid white plate under the sled.
    this.ringMat.uniforms.uInner.value = hot ? 0.68 : warn ? 0.64 : 0.75;
    this.ringMat.uniforms.uAlpha.value = this.shown * (hot || warn ? 1 : 0.7 + 0.25 * (1 - Math.min(1, t / 1.1)));
  }
}
