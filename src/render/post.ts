import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  Color,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  type PerspectiveCamera,
  RGBAFormat,
  RGBFormat,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  UnsignedByteType,
  UnsignedInt101111Type,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three';
import { shared } from './materials';
import { FILM } from './palette';
import { PIPE_COMPOSITE_GLSL, Pipeline, pipeUniforms } from './postfx/pipeline';
import { iceMirror } from './postfx/reflect';
import { renderScale, sceneSamples, wantsTaa, type PassSettings } from './postfx/tiers';
import { FLOW_GLSL } from './spiritflow';

// A small custom post stack (ART.md section 9): bloom via a downsample/upsample mip chain, then one
// composite pass for colour grade, vignette, speed streaks, chromatic punch, grain and dither.
// Low tier skips all of it and renders straight to the screen.

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

function fullscreenTriangle(): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return g;
}

export interface GradeParams {
  lift: Color;
  gain: Color;
  saturation: number;
  contrast: number;
  bloom: number;
  /** Film grain strength for this mood (night moods run lighter: grain reads as noise in the dark). */
  grain?: number;
  /** How much the bottom edge of the frame darkens and cools, so the foreground snow keeps form. */
  foot?: number;
  /** Light shafts from a low sun in view (0 for none: night, overcast and high-sun moods). */
  shafts?: number;
  /** The filmic finish (0..1, default 1): the lit snow leans to the light's warmth and the shade to the
   *  mood's periwinkle, with a soft S-curve and vibrance in the mid-tones. */
  film?: number;
  /** How far the bloom leans to the light's own colour (0..1, default 0.4). */
  bloomWarm?: number;
  /** How much of the glass shows at speed (default 1): scales the corner fringe, the punch's colour split and
   *  half of the speed streaks. A night of small point lights wants little: each light splits into three. */
  glass?: number;
  /** How much of a beat's white flash (a perfect landing, a stomp) shows (default 1). In a night frame a
   *  white lift over everything bleaches the rider it celebrates. */
  flash?: number;
  /** Lens character round a low sun in view (an anamorphic streak and a few soft ghosts), 0 for none. */
  lens?: number;
  /** The mood's final light pass: the frame lifts and warms round its key light and settles away
   *  from it, so every frame has one clear focal light (0 for none). */
  focal?: number;
  /** Where that key light is when it is not the sun or moon disc (the comet). */
  focalDir?: Vector3;
  /** Blizzard gusts: curtains of snow sweeping across the frame (0 for none). */
  gust?: number;
  /** Glittering air: diamond dust and fresh powder twinkling in the light (0 for none). */
  glitter?: number;
  /** Round 7. The film curve (0..1, default 1): highlights roll off into the light's colour and never
   *  reach paper white, the shade keeps its hue. 0 is round 6's soft knee. */
  tone?: number;
  /** How much light the place lets into the lens, before the curve (default 1). */
  exposure?: number;
  /** A place's own split tone: what its lit values and its shade lean to (near-white colours; default
   *  none). The grade by place (ART.md 15) is mostly these two and the exposure. */
  hi?: Color;
  lo?: Color;
}

const sunProbe = new Vector3();
const lookProbe = new Vector3();

export class PostFX {
  /** The scene targets: one, or two drawn into in turn under the temporal reconstruction (the frame before
   *  this one keeps its depth, for the rebuild's disocclusion test and Ultra's ice mirror). */
  private targets: WebGLRenderTarget[] = [];
  private cur = 0;
  /** The frame's size and the scene's (smaller under the reconstruction: tiers.ts renderScale). */
  private outW = 2;
  private outH = 2;
  private sceneW = 2;
  private sceneH = 2;
  private mips: WebGLRenderTarget[] = [];
  private ups: WebGLRenderTarget[] = [];
  private quad: Mesh;
  private qScene = new Scene();
  private qCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private prefilter: ShaderMaterial;
  private down: ShaderMaterial;
  private up: ShaderMaterial;
  private composite: ShaderMaterial;
  private inset: ShaderMaterial;
  /** Round 11 (the perf2 lane): the composite drawn at the scaled frame (setResScale) into an sRGB target of its size, and
   *  the blit that fills the canvas from it. Drawn into the canvas itself, the composite (the stack's heaviest pass at the
   *  frame's size) cost a GPU-bound High first run 3 to 4 ms a frame more than the canvas's own resize had: b10. */
  private blit: ShaderMaterial;
  private scaledOut: WebGLRenderTarget | null = null;
  private insetRT: WebGLRenderTarget | null = null;
  private screen = new Vector2();
  private levels: number;
  private moodGrain = 1;
  private moodBloom = 0.55;
  private moodFoot = 0;
  private moodShafts = 0;
  private moodLens = 0;
  /** How much of the lens's colour fringe at speed a mountain keeps (1: all of it; a calm mountain less).
   *  The chromatic punch on a boost or a landing goes with it. */
  fringeK = 1;
  private moodGlass = 1;
  private moodFlash = 1;
  private moodFocal = 0;
  private focalDir: Vector3 | null = null;
  /** Taps per pixel for the light shafts: 14 on High, 8 on Medium (Low has no post pass at all). */
  shaftTaps: number;
  enabled = true;
  bloomEnabled = true;
  /** Round 7's passes between the scene and the composite (postfx/pipeline.ts): the frame's depth, the
   *  occlusion, the shafts, the lens pass. */
  readonly pipe: Pipeline;
  /** bloomScale tames the bloom (portrait run, results hero shot); feetY is the sled's height on screen and vpX, vpY the
   *  course's vanishing point (uv, origin bottom left), for the avalanche. */
  readonly params = { speed: 0, punch: 0, flash: 0, vignette: 1, grain: 1, time: 0, danger: 0, cool: 0, riderX: 0.5, riderY: 0.4, feetY: 0.3, vpX: 0.5, vpY: 0.75, bloomScale: 1, streakFoot: 0.12, footScale: 1, reduced: false, flow: 0, flowPulse: 0, flowTop: 0 };

  constructor(
    private renderer: WebGLRenderer,
    w: number,
    h: number,
    private msaa: number,
    levels = 5,
  ) {
    this.levels = levels;
    this.pipe = new Pipeline(renderer);
    this.shaftTaps = levels >= 5 ? 14 : 8;
    const type = renderer.capabilities.isWebGL2 ? HalfFloatType : UnsignedByteType;
    // The HDR scene buffer is R11G11B10F where float colour buffers are renderable: half the bytes
    // per (MSAA) sample of RGBA16F, which matters on integrated GPUs, and nothing reads its alpha.
    const packed = renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float');
    // Contract C10: a combined depth-stencil buffer (the rider masks the ghosts). Nothing reads depth or
    // stencil after the scene pass, so the MSAA resolve copies colour only: a stencil resolve is slow
    // on D3D, and the depth one was never needed.
    this.makeTarget = () =>
      new WebGLRenderTarget(Math.max(1, this.sceneW), Math.max(1, this.sceneH), {
        type: packed ? UnsignedInt101111Type : type,
        format: packed ? RGBFormat : RGBAFormat,
        samples: this.msaa,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        stencilBuffer: true,
        resolveDepthBuffer: false,
        resolveStencilBuffer: false,
      });
    this.targets.push(this.makeTarget());
    this.quad = new Mesh(fullscreenTriangle());
    this.quad.frustumCulled = false;
    this.qScene.add(this.quad);
    this.prefilter = new ShaderMaterial({
      vertexShader: VERT,
      // Lit snow tops out around 0.9 in every mood (materials.ts holds it there), so with this
      // threshold and knee only the sun, the comet, gifts, glows, ghosts and sparkle glints bloom:
      // a broad glow over a bright foreground is what turns warm snow milky.
      uniforms: { tSrc: { value: null }, uThreshold: { value: 1.1 }, uTexel: { value: new Vector2() } },
      fragmentShader: /* glsl */ `
        uniform sampler2D tSrc;
        uniform float uThreshold;
        uniform vec2 uTexel;
        varying vec2 vUv;
        void main() {
          vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-0.5, -0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.5, -0.5)).rgb
                 + texture2D(tSrc, vUv + uTexel * vec2(-0.5, 0.5)).rgb + texture2D(tSrc, vUv + uTexel * vec2(0.5, 0.5)).rgb;
          c *= 0.25;
          float l = max(c.r, max(c.g, c.b));
          float k = smoothstep(uThreshold, uThreshold + 0.6, l);
          gl_FragColor = vec4(min(c * k, vec3(3.0)), 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.down = new ShaderMaterial({
      vertexShader: VERT,
      uniforms: { tSrc: { value: null }, uTexel: { value: new Vector2() } },
      fragmentShader: /* glsl */ `
        uniform sampler2D tSrc;
        uniform vec2 uTexel;
        varying vec2 vUv;
        void main() {
          vec3 c = texture2D(tSrc, vUv).rgb * 4.0;
          c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
          c += texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb;
          c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb;
          c += texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb;
          gl_FragColor = vec4(c / 8.0, 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.up = new ShaderMaterial({
      vertexShader: VERT,
      uniforms: { tSrc: { value: null }, tBase: { value: null }, uTexel: { value: new Vector2() } },
      fragmentShader: /* glsl */ `
        uniform sampler2D tSrc;
        uniform sampler2D tBase;
        uniform vec2 uTexel;
        varying vec2 vUv;
        void main() {
          vec3 c = vec3(0.0);
          c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, 0.0)).rgb * 2.0;
          c += texture2D(tSrc, vUv + uTexel * vec2(1.0, 0.0)).rgb * 2.0;
          c += texture2D(tSrc, vUv + uTexel * vec2(0.0, -1.0)).rgb * 2.0;
          c += texture2D(tSrc, vUv + uTexel * vec2(0.0, 1.0)).rgb * 2.0;
          c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
          c += texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb;
          c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb;
          c += texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb;
          gl_FragColor = vec4(c / 12.0 * 0.7 + texture2D(tBase, vUv).rgb, 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.composite = new ShaderMaterial({
      vertexShader: VERT,
      uniforms: {
        ...pipeUniforms,
        tScene: { value: null },
        tBloom: { value: null },
        uBloom: { value: 0.55 },
        uLift: { value: new Color(0, 0, 0) },
        uGain: { value: new Color(1, 1, 1) },
        uSat: { value: 1 },
        uContrast: { value: 1 },
        uSpeed: { value: 0 },
        uPunch: { value: 0 },
        uFlash: { value: 0 },
        uVignette: { value: 1 },
        uGrain: { value: 1 },
        uFoot: { value: 0 },
        uTime: { value: 0 },
        uDanger: { value: 0 },
        uCool: { value: 0 },
        uRider: { value: new Vector2(0.5, 0.4) },
        uFeet: { value: 0.3 },
        uVp: { value: new Vector2(0.5, 0.75) },
        uStreakFoot: { value: 0.12 },
        uFlowLook: { value: new Vector4() },
        uAspect: { value: 1 },
        uUseBloom: { value: 1 },
        uFxaa: { value: msaa > 0 ? 0 : 1 },
        uFringe: { value: 0 },
        uTexel: { value: new Vector2(1, 1) },
        // The mood's own snow and sun, shared by reference: the avalanche bank is lit like its powder.
        uPowLit: shared.uSnowLit,
        uPowShade: shared.uSnowShade,
        uPowDeep: shared.uSnowDeep,
        uSunUv: { value: new Vector2(0.5, 0.8) },
        uShaft: { value: 0 },
        uShaftTaps: { value: 8 },
        uShaftColor: shared.uSunColor,
        uFilm: { value: 1 },
        uBloomWarm: { value: 0.4 },
        uHorizon: { value: 0.6 },
        uLens: { value: 0 },
        uFocal: { value: 0 },
        uFocalUv: { value: new Vector2(0.5, 0.7) },
        uGust: { value: 0 },
        uGlitter: { value: 0 },
        uTone: { value: 1 },
        uExposure: { value: 1 },
        uHiTint: { value: new Color(1, 1, 1) },
        uLoTint: { value: new Color(1, 1, 1) },
      },
      fragmentShader: /* glsl */ `
        uniform sampler2D tScene;
        uniform sampler2D tBloom;
        uniform float uFxaa;
        uniform float uFringe;
        uniform vec2 uTexel;
        uniform float uBloom;
        uniform vec3 uLift;
        uniform vec3 uGain;
        uniform float uSat;
        uniform float uContrast;
        uniform float uSpeed;
        uniform float uPunch;
        uniform float uFlash;
        uniform float uVignette;
        uniform float uGrain;
        uniform float uFoot;
        uniform float uTime;
        uniform float uDanger;
        uniform float uCool;
        uniform vec2 uRider;
        uniform float uFeet;
        uniform vec2 uVp;
        uniform float uStreakFoot;
        uniform float uAspect;
        uniform float uUseBloom;
        uniform vec3 uPowLit;
        uniform vec3 uPowShade;
        uniform vec3 uPowDeep;
        uniform vec2 uSunUv;
        uniform float uShaft;
        uniform float uShaftTaps;
        uniform vec3 uShaftColor;
        uniform float uFilm;
        uniform float uBloomWarm;
        uniform float uHorizon;
        uniform float uLens;
        uniform float uFocal;
        uniform vec2 uFocalUv;
        uniform float uGust;
        uniform float uGlitter;
        uniform float uTone;
        uniform float uExposure;
        uniform vec3 uHiTint;
        uniform vec3 uLoTint;
        varying vec2 vUv;
        // The film curve (palette.ts FILM holds its numbers, so Low can bake the same curve): a short toe
        // that deepens the darks, a straight run through the mid-tones, and from the knee a shoulder
        // that climbs toward FILM.white and never reaches it.
        float filmCurve(float x) {
          const float K = ${FILM.knee.toFixed(3)};
          const float W = ${FILM.white.toFixed(3)};
          float toe = 1.0 - x / K;
          float lo = x - ${FILM.toe.toFixed(3)} * x * toe * toe;
          float hi = K + (W - K) * (1.0 - exp(-(x - K) / (W - K)));
          return x < K ? lo : hi;
        }
        // The curve is driven by a colour's value and scales the colour whole, so the shade keeps its hue
        // and a signal colour its saturation (a curve per channel greys the vermillion and bleaches the
        // marigold). What is hot enough to leave the range folds toward the light's own colour instead of
        // toward white paper: a sunlit crest goes to the sun's cream, a lamp's heart to amber.
        vec3 filmic(vec3 c, vec3 lightHue) {
          float m = max(c.r, max(c.g, c.b));
          float d = mix(dot(c, vec3(0.2126, 0.7152, 0.0722)), m, 0.6) + 1e-4;
          float t = filmCurve(d);
          vec3 o = c * (t / d);
          float top = max(o.r, max(o.g, o.b));
          // A colour with a hue of its own (a lantern gate's marigold, a ghost's mint, the scarf) keeps it
          // on the way up: folded toward a dusk's orange light the gates of Old Town went peach, and the
          // marigold is the lantern's. Only what is near white already takes the light's colour.
          float own = smoothstep(0.25, 0.6, (m - min(c.r, min(c.g, c.b))) / max(m, 1e-4));
          vec3 pale = mix(c / max(m, 1e-4), lightHue, 0.5 * (1.0 - own)) * t;
          o = mix(o, pale, clamp((top - 0.86) * 2.2, 0.0, 0.75));
          return min(o, vec3(1.0));
        }
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        // A lattice hash without sin: the sine hash amplifies a one-ulp difference between two
        // evaluations of the same corner into a different value, which tore value noise into blocks.
        float hashL(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          // (Round 10, the smooth2 lane: hashL at the four corners side by side, its own steps on each lane of a vec4,
          // p.xyx making its z the x lane. The same values to a rounding, a quarter of the instructions to compile.)
          vec4 px = fract((i.x + vec4(0.0, 1.0, 0.0, 1.0)) * 0.1031);
          vec4 py = fract((i.y + vec4(0.0, 0.0, 1.0, 1.0)) * 0.1031);
          vec4 d = px * (py + 33.33) + py * (px + 33.33) + px * (px + 33.33);
          vec4 h = fract(((px + d) + (py + d)) * (px + d));
          return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
        }
        // Three octaves of value noise: the avalanche's powder.
        float fbm3(vec2 p) {
          return vnoise(p) * 0.55 + vnoise(p * 2.03 + 7.1) * 0.3 + vnoise(p * 4.1 - 3.7) * 0.15;
        }
        // One row of round billows along x (frame heights), their tops reaching about top, rolling
        // sideways by drift and bobbing: the signed distance to the row's outline (negative inside),
        // and the sphere normal of the billow this point belongs to. Below its centre a billow runs
        // straight down into the body of the bank. Three fixed taps, no texture reads.
        float billowRow(vec2 q, float top, float R, float drift, float salt, out vec3 nrm) {
          float x = q.x + drift;
          float pitch = R * 1.5;
          float cell = floor(x / pitch);
          float best = 1e3;
          nrm = vec3(0.0, -0.3, 0.95);
          for (int k = -1; k <= 1; k++) {
            float c = cell + float(k);
            float h = hashL(vec2(c, salt));
            float r = R * (0.65 + 0.7 * h);
            float bob = sin(uTime * (1.0 + h) + h * 40.0) * R * 0.14;
            vec2 ctr = vec2((c + 0.5 + (h - 0.5) * 0.4) * pitch, top * (0.68 + 0.32 * hashL(vec2(c, salt + 2.9))) - r + bob);
            vec2 d = vec2(x, q.y) - ctr;
            float dc = length(d) - r;
            float sd = d.y < 0.0 ? min(dc, abs(d.x) - r) : dc;
            if (sd < best) {
              best = sd;
              nrm = vec3(d / r, sqrt(max(1.0 - dot(d, d) / (r * r), 0.0)));
            }
          }
          return best;
        }
        float lumaP(vec3 c) { return sqrt(dot(min(c, vec3(1.0)), vec3(0.299, 0.587, 0.114))); }
        ${PIPE_COMPOSITE_GLSL}
        // FXAA (the compact console variant) for a scene rendered without MSAA (Medium, most phones):
        // five taps find an edge in perceptual luma, and only edge pixels take four more along it, so
        // the stair-steps on the rider, scarf, runners and tree edges smooth out for a fraction of a
        // millisecond. It reads the linear HDR scene before bloom and grade.
        vec3 fxaa(vec2 uv) {
          vec3 rgbM = texture2D(tScene, uv).rgb;
          float lNW = lumaP(texture2D(tScene, uv + vec2(-1.0, -1.0) * uTexel).rgb);
          float lNE = lumaP(texture2D(tScene, uv + vec2(1.0, -1.0) * uTexel).rgb);
          float lSW = lumaP(texture2D(tScene, uv + vec2(-1.0, 1.0) * uTexel).rgb);
          float lSE = lumaP(texture2D(tScene, uv + vec2(1.0, 1.0) * uTexel).rgb);
          float lM = lumaP(rgbM);
          float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
          float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
          if (lMax - lMin < max(0.04, lMax * 0.12)) return rgbM;
          vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
          float reduce = max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0);
          dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + reduce), vec2(-8.0), vec2(8.0)) * uTexel;
          vec3 a = 0.5 * (texture2D(tScene, uv - dir / 6.0).rgb + texture2D(tScene, uv + dir / 6.0).rgb);
          vec3 b = a * 0.5 + 0.25 * (texture2D(tScene, uv - dir * 0.5).rgb + texture2D(tScene, uv + dir * 0.5).rgb);
          float lB = lumaP(b);
          return (lB < lMin || lB > lMax) ? a : b;
        }
        // The edge walk (round 7, tiers.ts fxaa 2): where the five-tap cross finds an edge it is followed
        // both ways to its ends, up to 23 texels off, and the pixel is moved across the edge by how far
        // along the stair it sits. A long shallow stair (a cable, a roof line, a rail, the horizon of a
        // bank) becomes a ramp over its whole length instead of a softened step, which is what stops it
        // crawling at speed. A lone bright or dark pixel (a wire thinner than a pixel, a glint) is
        // spread into its neighbours instead of blinking. Edge pixels only: the rest return on five taps.
        vec3 fxaaWalk(vec2 uv) {
          vec3 rgbM = texture2D(tScene, uv).rgb;
          float lM = lumaP(rgbM);
          float lN = lumaP(texture2D(tScene, uv + vec2(0.0, uTexel.y)).rgb);
          float lS = lumaP(texture2D(tScene, uv - vec2(0.0, uTexel.y)).rgb);
          float lE = lumaP(texture2D(tScene, uv + vec2(uTexel.x, 0.0)).rgb);
          float lW = lumaP(texture2D(tScene, uv - vec2(uTexel.x, 0.0)).rgb);
          float lMin = min(lM, min(min(lN, lS), min(lE, lW)));
          float lMax = max(lM, max(max(lN, lS), max(lE, lW)));
          float range = lMax - lMin;
          if (range < max(0.04, lMax * 0.12)) return rgbM;
          float lNW = lumaP(texture2D(tScene, uv + vec2(-uTexel.x, uTexel.y)).rgb);
          float lNE = lumaP(texture2D(tScene, uv + uTexel).rgb);
          float lSW = lumaP(texture2D(tScene, uv - uTexel).rgb);
          float lSE = lumaP(texture2D(tScene, uv + vec2(uTexel.x, -uTexel.y)).rgb);
          float edgeH = abs(lNW + lNE - 2.0 * lN) + 2.0 * abs(lW + lE - 2.0 * lM) + abs(lSW + lSE - 2.0 * lS);
          float edgeV = abs(lNW + lSW - 2.0 * lW) + 2.0 * abs(lN + lS - 2.0 * lM) + abs(lNE + lSE - 2.0 * lE);
          // (Named for the edge: a horizontal one has its luma changing up and down.)
          bool horz = edgeV >= edgeH;
          float l1 = horz ? lS : lW;
          float l2 = horz ? lN : lE;
          float g1 = l1 - lM;
          float g2 = l2 - lM;
          bool first = abs(g1) >= abs(g2);
          float gradient = 0.25 * max(abs(g1), abs(g2));
          float across = horz ? uTexel.y : uTexel.x;
          float lAvg = 0.5 * ((first ? l1 : l2) + lM);
          if (first) across = -across;
          vec2 at = uv + (horz ? vec2(0.0, across * 0.5) : vec2(across * 0.5, 0.0));
          vec2 along = horz ? vec2(uTexel.x, 0.0) : vec2(0.0, uTexel.y);
          vec2 uv1 = at - along;
          vec2 uv2 = at + along;
          float end1 = lumaP(texture2D(tScene, uv1).rgb) - lAvg;
          float end2 = lumaP(texture2D(tScene, uv2).rgb) - lAvg;
          bool done1 = abs(end1) >= gradient;
          bool done2 = abs(end2) >= gradient;
          for (int i = 0; i < 7; i++) {
            if (done1 && done2) break;
            float q = i < 1 ? 1.5 : i < 4 ? 2.0 : i < 5 ? 4.0 : 8.0;
            if (!done1) {
              uv1 -= along * q;
              end1 = lumaP(texture2D(tScene, uv1).rgb) - lAvg;
              done1 = abs(end1) >= gradient;
            }
            if (!done2) {
              uv2 += along * q;
              end2 = lumaP(texture2D(tScene, uv2).rgb) - lAvg;
              done2 = abs(end2) >= gradient;
            }
          }
          float d1 = horz ? uv.x - uv1.x : uv.y - uv1.y;
          float d2 = horz ? uv2.x - uv.x : uv2.y - uv.y;
          float shift = 0.5 - min(d1, d2) / (d1 + d2);
          // Only when the nearer end really turns the way this pixel's side of the edge says.
          if (((d1 < d2 ? end1 : end2) < 0.0) == (lM < lAvg)) shift = 0.0;
          // A pixel that differs from all its neighbours: spread it (part strength, so detail stays).
          float lAll = (2.0 * (lN + lS + lE + lW) + lNW + lNE + lSW + lSE) / 12.0;
          float sub = clamp(abs(lAll - lM) / range, 0.0, 1.0);
          sub = (3.0 - 2.0 * sub) * sub * sub;
          shift = max(shift, sub * sub * 0.6);
          vec3 moved = texture2D(tScene, uv + (horz ? vec2(0.0, shift * across) : vec2(shift * across, 0.0))).rgb;
          // (A pixel that is not a number, should a material ever write one, stays one pixel wide.)
          return moved.r == moved.r && moved.g == moved.g && moved.b == moved.b ? moved : rgbM;
        }
        ${FLOW_GLSL}
        void main() {
          vec2 uv = vUv;
          vec2 dc = uv - 0.5;
          float r = length(dc * vec2(uAspect, 1.0));
          // Speed streaks: a short radial smear that only touches the edges of the frame, strongest at
          // the sides and all but gone across the bottom, where it smeared the foreground snow's sparkle
          // and ripples into one pale sheet of radial lines (worst on a tall phone screen).
          // (Round 8, speed: only the frame's outer band, from half the half-diagonal: from 0.3 it smeared the far
          // planes, the rider's surroundings and the trees a third of the way in. The middle stays sharp.)
          vec3 col;
          float streak = uSpeed * smoothstep(0.5, 0.95, r) * mix(uStreakFoot, 1.0, smoothstep(0.25, 0.6, uv.y)) * mix(0.5, 1.0, smoothstep(0.12, 0.45, abs(dc.x) * uAspect));
          // The lens's colour split: the chromatic punch on boosts and perfect landings, and round 7's
          // lens character (at speed the glass shows in the frame's corners and nowhere else, a hair of
          // colour fringe, two and a half pixels of a 1280 frame in the very corner at the cap; a calm
          // frame has none). Red and blue are read through the same smear as green: read sharp beside
          // a smeared green, the split was as wide as the smear (eight pixels of green and magenta on
          // every edge in the frame's outer third at any speed), not the hair it was drawn to be.
          // (The review loop: the punch at 0.85 across the whole frame printed magenta and green edges on
          // every pine for its 0.4 s, and a still after a drift read as a misregistered print; the fringe
          // from half the radius out reached the pines and peaks a third of the way in. The punch lives
          // toward the frame's edges at a softer blend, the FOV punch carrying the kick, and the fringe
          // starts at the last quarter.)
          float punch = uPunch * smoothstep(0.7, 1.1, r);
          float fringe = uFringe * uSpeed * smoothstep(0.74, 1.0, r);
          vec2 split = dc * ((punch > 0.01 ? 0.0035 * punch : 0.0) + (fringe > 0.004 ? 0.004 * fringe : 0.0));
          float splitK = punch > 0.01 ? 0.45 : fringe > 0.004 ? 0.5 : 0.0;
          if (streak > 0.002) {
            vec3 acc = vec3(0.0);
            // (Each pixel starts its taps at its own offset: six fixed steps copied a near-level edge into six parallel
            // lines, and at full strength in the outer band a bank's shadow read as scanlines.)
            float sj = hash(gl_FragCoord.xy * 0.37 + 1.7);
            for (int i = 0; i < 6; i++) {
              float k = (float(i) + sj) / 6.0;
              vec2 at = uv - dc * k * streak * 0.07;
              vec3 tap = texture2D(tScene, at).rgb;
              if (splitK > 0.0) {
                tap.r = mix(tap.r, texture2D(tScene, at + split).r, splitK);
                tap.b = mix(tap.b, texture2D(tScene, at - split).b, splitK);
              }
              acc += tap;
            }
            col = acc / 6.0;
          } else {
            if (uFxaa > 1.5) {
              col = fxaaWalk(uv);
            } else if (uFxaa > 0.5) {
              col = fxaa(uv);
            } else {
              col = texture2D(tScene, uv).rgb;
            }
            if (splitK > 0.0) {
              col.r = mix(col.r, texture2D(tScene, uv + split).r, splitK);
              col.b = mix(col.b, texture2D(tScene, uv - split).b, splitK);
            }
          }
          col = max(col, 0.0);
          // Round 7: the ambient occlusion and contact shadows, under the bloom and the grade.
          col = pipeAO(col, uv);
          // The light's own hue, at full value: what the bloom and the lit snow lean toward.
          vec3 lightHue = uShaftColor / max(max(uShaftColor.r, uShaftColor.g), max(uShaftColor.b, 0.001));
          if (uUseBloom > 0.5) {
            // A warm bloom: the glow round the sun and the glints on the snow takes on the light's colour
            // (a moon's is cool), so it reads as light in the air rather than a grey haze.
            vec3 bl = texture2D(tBloom, uv).rgb;
            float bL = dot(bl, vec3(0.2126, 0.7152, 0.0722));
            // Round 7: a light keeps its own colour in its glow (a lamp's amber, lava's orange, a ghost's
            // mint). Only what blooms white (the sun's core, a glint on the powder) takes the colour of the
            // light it is lit by: tinted whole, a street of lamps bloomed the sky's colour.
            float bM = max(bl.r, max(bl.g, bl.b));
            float own = smoothstep(0.12, 0.45, (bM - min(bl.r, min(bl.g, bl.b))) / max(bM, 1e-4));
            col += mix(bl, bL * mix(lightHue, vec3(1.0, 0.74, 0.5), 0.3) * 1.1, uBloomWarm * (1.0 - own)) * uBloom;
          }
          // Light shafts: while a low sun is in view, warm rays fan out from it through the gaps in the
          // treeline and the ridges. Each pixel near the sun looks back along the line to it for bright
          // sky; what stands in the way (a trunk, a crest) leaves a cool gap between the rays. Taps
          // crowd toward the sun, where the light is, and the rays never fall over the rider.
          vec2 rq = (uv - uRider + vec2(0.0, 0.06)) * vec2(uAspect, 0.62);
          float clearRider = smoothstep(0.09, 0.17, length(rq));
          if (uShaft > 0.001) {
            vec2 toS = uSunUv - uv;
            float dS = length(toS * vec2(uAspect, 1.0));
            if (dS < 0.95) {
              float j = hash(gl_FragCoord.xy);
              float acc = 0.0;
              for (int i = 0; i < 16; i++) {
                if (float(i) >= uShaftTaps) break;
                float f = (float(i) + j) / uShaftTaps;
                vec3 s = texture2D(tScene, uSunUv - toS * (f * f * 0.94)).rgb;
                acc += smoothstep(0.5, 1.4, dot(s, vec3(0.2126, 0.7152, 0.0722)));
              }
              acc /= uShaftTaps;
              // Light in the air, not on the ground: the beams are full over the sky and the far
              // ranges, cross the distant snow and the treeline more faintly, and barely touch the near
              // slope under the lens, so they read as depth between the rider and the light.
              // (Round 8's review, Frostfang: at 0.3 a low sun's rays still streaked the near snow under the rider in
              // every dawn frame, which ART.md 12 forbids; a tenth of them reaches it now.)
              float air = mix(0.1, 1.0, smoothstep(uHorizon - 0.3, uHorizon + 0.02, uv.y));
              float ang = atan(toS.y, toS.x * uAspect);
              float rays = 0.35 + 0.65 * vnoise(vec2(ang * 11.0 + uTime * 0.03, 1.7)) * vnoise(vec2(ang * 23.0 + 4.0 - uTime * 0.05, 3.1));
              float fall = (exp(-dS * 2.7) + 0.12 * exp(-dS * 0.9)) * (1.0 - smoothstep(0.6, 0.95, dS));
              // Round 7: the rays are the light's own colour with a third of the old stock gold (at half,
              // a rose morning's shafts over white snow washed the frame yellow).
              vec3 warm = mix(uShaftColor, vec3(1.0, 0.7, 0.4), 0.3);
              col += warm * acc * rays * fall * clearRider * air * uShaft * 0.42;
            }
          }
          // Round 7: the shafts marched through the frame's depth (postfx/shafts.ts).
          col += pipeShafts(uv, uShaftColor) * clearRider;
          if (uLens > 0.001) {
            // Lens character, only while the sun's disc itself is open to the lens (a peak or a trunk
            // across it puts it out): a thin anamorphic streak through the disc and a few soft ghosts
            // strung along the line from it through the frame's centre, faint and in the light's hue.
            float vis = 0.0;
            vis += dot(texture2D(tScene, uSunUv).rgb, vec3(0.2126, 0.7152, 0.0722));
            vis += dot(texture2D(tScene, uSunUv + vec2(0.006, 0.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
            vis += dot(texture2D(tScene, uSunUv - vec2(0.006, 0.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
            vis = smoothstep(1.1, 1.9, vis / 3.0) * uLens;
            if (vis > 0.001) {
              vec2 ds = (uv - uSunUv) * vec2(uAspect, 1.0);
              vec3 lensC = mix(lightHue, vec3(1.0, 0.82, 0.62), 0.4);
              col += lensC * exp(-abs(ds.y) * 150.0) * exp(-abs(ds.x) * 1.5) * 0.16 * vis;
              vec2 axis = vec2(0.5) - uSunUv;
              for (int k = 0; k < 4; k++) {
                float fk = float(k);
                float at = k == 0 ? 0.55 : k == 1 ? 0.95 : k == 2 ? 1.4 : 1.75;
                float rad = k == 0 ? 0.022 : k == 1 ? 0.05 : k == 2 ? 0.03 : 0.085;
                vec3 gc = k == 0 ? vec3(1.0, 0.72, 0.42) : k == 1 ? vec3(0.66, 0.58, 1.0) : k == 2 ? vec3(1.0, 0.86, 0.6) : vec3(0.6, 0.72, 1.0);
                float gr = length((uv - (uSunUv + axis * at * 2.0)) * vec2(uAspect, 1.0));
                float disc = smoothstep(rad, rad * 0.55, gr) * 0.5 + exp(-pow((gr - rad) / (rad * 0.12), 2.0)) * 0.5;
                col += gc * disc * (0.045 - fk * 0.006) * vis * clearRider;
              }
            }
          }
          if (uGlitter > 0.001) {
            // Glittering air: diamond dust and fresh powder hanging in the light, two layers of tiny
            // round motes drifting down at different speeds (the nearer bigger and faster), each
            // twinkling briefly as it catches the light, most of them toward the sun.
            float gsum = 0.0;
            for (int L = 0; L < 2; L++) {
              float fl = float(L);
              float cell = 24.0 + 22.0 * fl;
              vec2 pp = (uv / uTexel + vec2(uTime * (5.0 + 9.0 * fl), -uTime * (9.0 + 16.0 * fl))) / cell;
              vec2 ci = floor(pp);
              float hs = hashL(ci + fl * 17.0);
              if (hs > 0.74) {
                vec2 off = vec2(hashL(ci + 3.1), hashL(ci + 7.7)) * 0.7 + 0.15;
                vec2 dd = (fract(pp) - off) * cell;
                float tw = pow(max(sin(uTime * (1.5 + hs * 3.0) + hs * 70.0), 0.0), 6.0);
                float sz = 0.9 + 0.8 * fl;
                gsum += exp(-dot(dd, dd) / (sz * sz)) * tw;
              }
            }
            float toward = 0.45 + 1.6 * exp(-length((uv - uSunUv) * vec2(uAspect, 1.0)) * 2.2) * step(0.001, uShaft + uLens + uShaftSun.z);
            col += mix(vec3(1.0), lightHue, 0.35) * gsum * uGlitter * toward * clearRider * 2.6;
          }
          if (uGust > 0.001) {
            // Blizzard gusts: every several seconds the wind rises and sweeps curtains of snow sideways
            // across the course, broad soft sheets with fine streaks inside them, nearer sheets bigger
            // and faster, thickest low over the snow and thinner over the rider; at a gust's peak the
            // whole frame whites out a little. Hazards stay dark through it (the sheets only veil).
            float env = 0.2 + 0.8 * pow(0.5 + 0.5 * sin(uTime * 0.43 + 1.7 * sin(uTime * 0.13)), 2.0);
            vec2 q = vec2(uv.x * uAspect, uv.y);
            float sweep = uTime * 0.6;
            float c1 = fbm3(vec2(q.x * 1.2 - sweep + q.y * 0.7, q.y * 2.0 + uTime * 0.05));
            float c2 = fbm3(vec2(q.x * 2.7 - sweep * 2.1 + q.y * 1.2, q.y * 4.6 - uTime * 0.1) + 9.0);
            float sheet = smoothstep(0.4, 0.72, c1) * 0.7 + smoothstep(0.46, 0.78, c2) * 0.6;
            float fine = smoothstep(0.55, 0.95, vnoise(vec2(q.x * 3.0 - uTime * 2.8, q.y * 85.0)));
            float amt = sheet * (0.7 + 0.6 * fine) * env;
            amt *= mix(0.55, 1.0, 1.0 - smoothstep(0.25, 0.8, uv.y)) * mix(0.4, 1.0, clearRider);
            vec3 snowC = mix(uPowLit, vec3(1.0), 0.3);
            col = mix(col, snowC, clamp(amt, 0.0, 1.0) * 0.5 * uGust);
            col = mix(col, uPowLit * 0.95, env * env * 0.1 * uGust);
          }
          // Grade, in the scene's own light: the place's exposure, lift and gain, saturation, and contrast
          // round mid grey. (The lift fills the darks only: over 1 it would take light away.)
          col *= uExposure;
          col = col * uGain + uLift * max(1.0 - col, 0.0);
          float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
          col = mix(vec3(l), col, uSat);
          col = (col - 0.18) * uContrast + 0.18;
          if (uFilm > 0.0) {
            // The filmic finish: lit values lean a touch to the light's warmth and shaded ones to the
            // mood's own periwinkle (split toning, so the frame pops on light against shade without
            // moving any colour role), a soft S-curve on the value, and vibrance that lifts muted
            // colours more than already saturated ones (the vermillion, marigold and mint hold).
            col = max(col, 0.0);
            float lg = dot(col, vec3(0.2126, 0.7152, 0.0722));
            vec3 coolHue = uPowShade / max(dot(uPowShade, vec3(0.2126, 0.7152, 0.0722)), 0.05);
            float hiK = smoothstep(0.3, 0.9, lg);
            float loK = 1.0 - smoothstep(0.04, 0.4, lg);
            col *= mix(vec3(1.0), mix(vec3(1.0), lightHue, 0.5), hiK * 0.1 * uFilm);
            col *= mix(vec3(1.0), mix(vec3(1.0), coolHue, 0.5), loK * 0.16 * uFilm);
            // The place's own split tone on top (ART.md 15, grade by place).
            col *= mix(vec3(1.0), uHiTint, hiK) * mix(vec3(1.0), uLoTint, loK);
            // Round 6's S-curve, only where the film curve is off: the curve has its own toe and shoulder.
            float lc = min(lg, 1.0);
            float s = lc + (lc * lc * (3.0 - 2.0 * lc) - lc) * 0.38 * uFilm * (1.0 - uTone);
            col *= mix(1.0, s / max(lc, 0.001), step(lg, 1.0));
            float mx = max(col.r, max(col.g, col.b));
            float sat = (mx - min(col.r, min(col.g, col.b))) / max(mx, 0.001);
            float l2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
            col = max(mix(vec3(l2), col, 1.0 + 0.25 * uFilm * (1.0 - sat)), 0.0);
          }
          // Round 8: Spirit Flow's richer colour and its breath (spiritflow.ts), over the place's own grade.
          col = pipeFlow(col, lightHue);
          if (uFocal > 0.001) {
            // The mood's light pass: round its key light (the sun, the moon or the comet) the frame
            // lifts and takes the light's hue, and away from it the values settle a step, so the eye
            // goes to the light and then down the run to the rider. Colour roles hold: it is a gentle
            // value shift, never a new hue on the rider or the gifts.
            float fr = length((uv - uFocalUv) * vec2(uAspect, 1.0));
            float lift = exp(-fr * 2.3);
            col *= 1.0 + uFocal * 0.13 * lift * mix(vec3(1.0), lightHue, 0.55);
            col *= 1.0 - uFocal * 0.1 * smoothstep(0.55, 1.5, fr);
          }
          // The film curve: highlights roll off into the light's colour, the shade keeps its hue. (Under
          // it, round 6's soft knee, which let the brightest snow reach paper white.)
          col = max(col, 0.0);
          col = mix(col / (1.0 + max(col - 0.85, 0.0) * 0.6), filmic(col, lightHue), uTone);
          col += uFlash * 0.35;
          if (uCool > 0.001) {
            // Round 8 (the events lane): a dash cools the world while the rider burns. Everything but the rider
            // leans to a cold, quieter blue (three fifths of its colour kept: at under half Sakura's peach sky went flat grey), so the white-gold spirit and
            // its vermillion are the warm thing in the frame; round the rider the frame is untouched.
            float lcool = dot(col, vec3(0.2126, 0.7152, 0.0722));
            float keepR = smoothstep(0.06, 0.2, length((uv - uRider) * vec2(uAspect, 1.0)));
            vec3 cold = mix(vec3(lcool), col, 0.62) * vec3(0.85, 0.95, 1.14);
            col = mix(col, cold, uCool * 0.6 * keepR);
          }
          float vig = smoothstep(1.05, 0.35, r);
          col *= mix(1.0, vig, 0.38 * uVignette);
          // A cool darkening toward the bottom edge (deepest in day moods), so the bright snow under the
          // lens keeps its sparkle and ripples instead of flattening into one cream value, and the
          // lower frame holds a value frame round the rider.
          // It leans to the mood's own periwinkle shade, not grey: darkened warm cream read as flat grey.
          float foot = 1.0 - smoothstep(0.0, 0.46, uv.y);
          vec3 coolTint = mix(vec3(0.56, 0.64, 0.9), uPowShade / max(uPowLit, vec3(0.05)), 0.25);
          col *= mix(vec3(1.0), coolTint, min(1.0, uFoot * foot * foot * 2.4));
          if (uDanger > 0.001) {
            // Avalanche, building from about 60 m, drawn as something in the world chasing you rather
            // than a frame round the picture: its cold shadow races up the lower snow ahead of it,
            // cooling and greying it; a soft-edged, layered haze of powder surges up from the bottom
            // edge across the whole width, streaming in toward the vanishing point as it overtakes the
            // lens; dark broken chunks of snow and ice tumble past at the frame's sides and spindrift
            // streaks by. Its crest never rises past the rider's feet and the sky keeps its colour, so
            // the frame keeps its value anchor (DECISIONS 41). Under about 20 m it heaves like a
            // heartbeat that quickens as it gains. A row of crisp billows with cream crest rims read as
            // a sticker border of cartoon clouds, and a flat dark haze as a vignette.
            float urgent = smoothstep(0.62, 0.82, uDanger);
            float beat = pow(0.5 + 0.5 * sin(uTime * mix(6.0, 10.5, urgent)), 3.0) * urgent;
            // Height units: x runs across the frame in multiples of its height.
            vec2 q = vec2(uv.x * uAspect, uv.y);
            // The highest the powder may reach: just under the sled.
            float cap = max(0.05, uFeet - 0.02);
            // A log-polar frame round the vanishing point: powder passing the lens streams in toward it,
            // its features shrinking with distance as they would in the world.
            vec2 dv = (uv - uVp) * vec2(uAspect, 1.0);
            float rv = max(length(dv), 0.03);
            float th = atan(dv.x, -dv.y);
            float lr = log(rv);
            // Keeps clear of the rider's outline.
            float clearR = smoothstep(0.1, 0.19, length((uv - uRider) * vec2(uAspect, 1.0)));
            // The cold shadow: the wall's own shade racing up the snow ahead of it, with a ragged edge.
            float shTop = mix(0.04, cap + 0.05, smoothstep(0.0, 0.8, uDanger)) * (1.0 + 0.3 * (vnoise(vec2(q.x * 2.6 - uTime * 0.6, uTime * 0.25)) - 0.5));
            float shK = (1.0 - smoothstep(shTop - 0.12, shTop + 0.05, uv.y)) * uDanger;
            float dl = dot(col, vec3(0.2126, 0.7152, 0.0722));
            col = mix(col, dl * vec3(0.76, 0.85, 1.08), shK * 0.6) * (1.0 - 0.3 * shK);
            // The rest of the lower frame cools a little and its sides darken slightly.
            float below = 1.0 - smoothstep(0.45, 0.85, uv.y);
            col = mix(col, dot(col, vec3(0.2126, 0.7152, 0.0722)) * vec3(0.84, 0.92, 1.08), uDanger * 0.16 * below);
            col *= 1.0 - uDanger * 0.2 * smoothstep(0.5, 1.1, r) * below;
            float top = min(mix(0.07, 0.3, smoothstep(0.0, 0.9, uDanger)) + beat * 0.02, cap);
            // Backlit by the low sun ahead, the face of the cloud the lens sees is in its own shade, a cool
            // grey-blue clearly darker than the lit snow; its upper billows lighten softly where thinning
            // powder lets the light through, a gradual glow and never an outline.
            vec3 crestC = mix(uPowShade, uPowLit, 0.55);
            vec3 bodyC = mix(uPowShade, uPowDeep, 0.45);
            bodyC = mix(bodyC, vec3(dot(bodyC, vec3(0.2126, 0.7152, 0.0722))), 0.3);
            if (uv.y < top * 1.6 + 0.08) {
              // The haze, in three layers from back to front: a tall, thin veil of powder thrown up ahead
              // of the wall, a bank of round billows rolling and surging in front of it, and a dense, dark
              // churn nearest the lens, with powder streaming in toward the vanishing point through all
              // three. Every edge is feathered and frayed by the streaming powder; nothing is outlined.
              float stream = fbm3(vec2(th * 8.0, lr * 6.0 + uTime * 2.6));
              float stream2 = vnoise(vec2(th * 14.0 + 3.1, lr * 10.0 + uTime * 3.6));
              // Nearer the frame's sides the bank stands a little taller: it is overtaking the lens there.
              float wrap = 1.0 + 0.35 * smoothstep(0.2, 0.5, abs(uv.x - 0.5));
              // A phone's narrow frame gets smaller billows, so the bank still spans it as a row of them
              // instead of two blobs in its bottom corners.
              float bw = mix(0.6, 1.0, smoothstep(0.6, 1.3, uAspect));
              float soft = 0.01 + 0.04 * top;
              float on = smoothstep(0.0, 0.2, uDanger);
              // The veil: big, slow billows feathered wide, paler where more light passes through them.
              vec3 nc;
              float topC = min(top * wrap * 1.25, cap);
              float sdC = billowRow(q, topC, (0.15 + 0.12 * top) * bw, uTime * 0.05 + 2.3, 5.3, nc) + (stream - 0.5) * (0.05 + 0.14 * top);
              float dC = smoothstep(soft * 2.0, -soft * 4.0, sdC);
              vec3 hazeC = mix(bodyC * 0.9, crestC * 0.85, 0.3 + 0.4 * smoothstep(-0.3, 0.9, nc.y));
              hazeC = hazeC * uGain + uLift * (1.0 - hazeC);
              col = mix(col, hazeC, dC * (0.4 + 0.2 * stream) * on);
              // The bank: the lens sees the billows' shaded faces, a cool grey-blue clearly darker than the
              // lit snow, deepest in the clefts between them and underneath. The low sun leaks through only
              // where a billow thins toward its top: a broad, soft glow over the outer part of its upper
              // half (sdA runs from 0 at its edge to minus its radius at its heart), never along the edge.
              float topA = min(top * wrap * (1.0 + 0.1 * sin(q.x * 3.1 - uTime * 2.4)), cap + 0.06 * (wrap - 1.0) / 0.35);
              vec3 nb;
              float sdA = billowRow(q, topA, (0.11 + 0.1 * top) * bw, uTime * 0.08, 1.7, nb);
              sdA += (stream - 0.5) * (0.03 + 0.12 * top);
              float dA = smoothstep(soft, -soft * 1.5, sdA);
              float upK = smoothstep(-0.35, 0.95, nb.y * 0.85 + nb.z * 0.25);
              float thinA = smoothstep(-0.07 - 0.12 * top, -0.005, sdA) * smoothstep(-0.1, 0.7, nb.y);
              vec3 hazeA = mix(bodyC * 0.58, bodyC * 0.92, upK);
              hazeA = mix(hazeA, crestC, thinA * (0.55 + 0.35 * stream));
              hazeA = hazeA * uGain + uLift * (1.0 - hazeA);
              col = mix(col, hazeA * (1.0 + 0.1 * beat), dA * (0.82 + 0.14 * stream) * on);
              // The front churn: low, dense and darkest nearest the lens, its top frayed by the powder.
              float cB = top * wrap * (0.3 + 0.36 * fbm3(vec2(q.x * 3.8 / bw + uTime * 0.32, 4.0 + uTime * 0.55)));
              float eB = cB - uv.y + (stream2 - 0.5) * (0.03 + 0.14 * top);
              float dB = smoothstep(-soft, soft * 1.6, eB);
              vec3 deepC = mix(uPowDeep, vec3(0.03, 0.04, 0.115), 0.55);
              vec3 hazeB = mix(deepC, bodyC * 0.8, smoothstep(0.0, max(cB, 0.02), uv.y) * (0.6 + 0.4 * stream2));
              hazeB = hazeB * uGain + uLift * (1.0 - hazeB);
              col = mix(col, hazeB, dB * (0.65 + 0.3 * stream2) * smoothstep(0.08, 0.35, uDanger));
            }
            // Chunks: dark, hard-edged broken blocks of snow and ice tumbling in the churn and overtaking
            // the lens at the frame's sides, each spinning and shrinking as it flies on toward the
            // vanishing point. Never out over open snow, where they read as floating slabs.
            float ex = min(uv.x, 1.0 - uv.x) * uAspect;
            float churn = max(1.0 - smoothstep(top * 0.9, top * 1.3, uv.y), (1.0 - smoothstep(0.06, 0.16, ex)) * (1.0 - smoothstep(cap, cap + 0.2, uv.y)));
            // The angles scale with the frame's width, so a phone's narrow frame gets its chunks too.
            float thK = mix(0.45, 1.0, smoothstep(0.6, 1.5, uAspect));
            float sideK = smoothstep(0.42 * thK, 0.7 * thK, abs(th)) * (1.0 - smoothstep(2.2, 2.6, abs(th))) * churn;
            if (sideK > 0.0) {
              vec2 cg = vec2(th / 0.3, (lr + uTime * 1.5) / 0.42);
              vec2 cc = floor(cg);
              float h = hashL(cc + 11.3);
              float on = step(1.0 - 0.5 * smoothstep(0.15, 0.65, uDanger), h);
              vec2 f = (fract(cg) - 0.5 - (vec2(hashL(cc + 2.7), hashL(cc + 5.9)) - 0.5) * 0.3) * vec2(0.3, 0.42);
              float sz = 0.034 + 0.032 * hashL(cc + 8.3);
              float ang = uTime * (2.0 + 3.0 * h) * (h > 0.82 ? 1.0 : -1.0) + h * 20.0;
              vec2 e = vec2(cos(ang) * f.x + sin(ang) * f.y, -sin(ang) * f.x + cos(ang) * f.y);
              // A box with one corner knocked off: an angular broken block, not a pebble.
              float sdc = max(max(abs(e.x) - sz, abs(e.y) - sz * 0.7), (e.x + e.y) * 0.7071 - sz * 0.72);
              float pxl = uTexel.y * 1.2 / rv;
              float ka = smoothstep(pxl, -pxl, sdc) * on * sideK * smoothstep(-1.25, -0.7, lr) * clearR;
              vec3 navy = vec3(0.03, 0.04, 0.115);
              // Ink dark, with only a faint lit face: a pale face read as a grey slab lying on the snow.
              vec3 chunk = mix(navy * 1.2, mix(uPowShade, crestC, 0.25), step(sz * 0.15, e.y - e.x * 0.35) * 0.2);
              col = mix(col, chunk * uGain + uLift * (1.0 - chunk), ka * 0.95 * smoothstep(0.1, 0.35, uDanger));
            }
            // Spindrift: fine streaks of powder whipping past the lens toward the vanishing point, just
            // over the haze and up the frame's sides, never over the rider.
            vec2 sg = vec2(th / 0.035, (lr + uTime * 4.2) / 0.32);
            vec2 sc = floor(sg);
            float sh = hashL(sc + 21.7);
            if (sh > 0.88) {
              vec2 sf = fract(sg) - 0.5;
              float drift = (1.0 - smoothstep(0.15, 0.48, abs(sf.y))) * (1.0 - smoothstep(0.06, 0.22, abs(sf.x + (hashL(sc + 4.4) - 0.5) * 0.5)));
              float zoneS = max(1.0 - smoothstep(top * 0.5, top + 0.16, uv.y), smoothstep(0.55 * thK, 0.8 * thK, abs(th)) * (1.0 - smoothstep(cap, cap + 0.28, uv.y))) * smoothstep(-1.2, -0.6, lr);
              col = mix(col, crestC * 1.12 * uGain, drift * zoneS * clearR * 0.42 * smoothstep(0.1, 0.5, uDanger));
            }
          }
          // Film grain scales with the value: a fixed amount of noise in linear light turns into coarse
          // digital speckle across dark skies and pines once the sRGB curve lifts the shadows.
          float gl = dot(col, vec3(0.2126, 0.7152, 0.0722));
          col *= 1.0 + (hash(uv * 813.0 + fract(uTime) * 91.0) - 0.5) * 0.07 * uGrain * smoothstep(0.015, 0.25, gl);
          col = pipeView(col, uv) * pipeBars(uv);
          gl_FragColor = vec4(max(col, 0.0), 1.0);
          #include <colorspace_fragment>
          // Dither to break up banding in the big sky gradients.
          gl_FragColor.rgb += (hash(gl_FragCoord.xy + fract(uTime * 7.0)) - 0.5) / 255.0;
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    // Picture-in-picture (the avalanche mirror): the same grade as the main frame, rounded corners,
    // a soft shadow so it sits above the world, and the danger meter's own frame: an ink-navy rim
    // with a faint ice-blue hairline, so the picture, not its border, is what the eye finds. Only
    // when the wall is close does the hairline heat to the meter's full ice blue, glowing a little
    // way inside and pulsing with the meter under 20 m (one cold unit, never the player's vermillion).
    const cu = this.composite.uniforms;
    this.inset = new ShaderMaterial({
      vertexShader: VERT,
      uniforms: {
        tScene: { value: null },
        uLift: cu.uLift,
        uGain: cu.uGain,
        uSat: cu.uSat,
        uContrast: cu.uContrast,
        uTime: cu.uTime,
        uSize: { value: new Vector2(1, 1) },
        uMargin: { value: 14 },
        uRadius: { value: 18 },
        uFade: { value: 1 },
        uDanger: { value: 0 },
      },
      fragmentShader: /* glsl */ `
        uniform sampler2D tScene;
        uniform vec3 uLift;
        uniform vec3 uGain;
        uniform float uSat;
        uniform float uContrast;
        uniform float uTime;
        uniform vec2 uSize;
        uniform float uMargin;
        uniform float uRadius;
        uniform float uFade;
        uniform float uDanger;
        varying vec2 vUv;
        float box(vec2 p, vec2 inner) {
          vec2 q = abs(p - uSize * 0.5) - (inner * 0.5 - uRadius);
          return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
        }
        void main() {
          vec2 p = vUv * uSize;
          vec2 inner = uSize - 2.0 * uMargin;
          float d = box(p, inner);
          vec3 col = texture2D(tScene, clamp((p - uMargin) / inner, 0.0, 1.0)).rgb;
          col = col * uGain + uLift * (1.0 - col);
          float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
          col = mix(vec3(l), col, uSat);
          // A touch more contrast than the main frame, so the dark wall reads hard at this size.
          col = (col - 0.2) * (uContrast * 1.12) + 0.2;
          col = max(col, 0.0);
          col = col / (1.0 + max(col - 0.85, 0.0) * 0.6);
          // Hot only when the wall is close (about 27 m in), urgent from 20 m like the meter.
          float heat = smoothstep(0.45, 0.75, uDanger);
          float urgent = smoothstep(0.6, 0.75, uDanger);
          float beat = pow(0.5 + 0.5 * sin(uTime * mix(6.0, 10.5, urgent)), 2.0) * urgent;
          // Linear-light #0A0F24 (the meter's ink panel) and #6FC3FF (its hazard accent).
          vec3 ink = vec3(0.003, 0.0048, 0.0176);
          vec3 hazard = vec3(0.159, 0.546, 1.0);
          // Heat glows a little way inside the picture, like the meter's inset glow.
          col = mix(col, hazard, smoothstep(-16.0, -4.0, d) * (heat * 0.16 + beat * 0.22));
          // The ink rim, 2 px wide (the card radius rounds the corners), so the picture reads as glass.
          float rim = 2.0 + heat;
          col = mix(col, ink, smoothstep(-rim - 0.75, -rim + 0.25, d));
          // The hairline on the rim's outer edge: the meter's 32% ice blue, full and wider when hot.
          float hair = 1.0 + heat * 1.2 + beat * 0.6;
          float line = smoothstep(-hair - 0.75, -hair + 0.25, d);
          col = mix(col, hazard * (1.0 + beat * 0.7), line * mix(0.36, 1.0, heat));
          float inside = 1.0 - smoothstep(-0.5, 0.5, d);
          float shadow = (1.0 - smoothstep(0.0, uMargin, box(p + vec2(0.0, 4.0), inner))) * 0.5;
          gl_FragColor = vec4(mix(vec3(0.006, 0.01, 0.033), col, inside), max(inside, shadow) * uFade);
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    // (Round 11, the perf2 lane: the scaled frame filled into the canvas, setResScale: one bilinear read a pixel.)
    this.blit = new ShaderMaterial({
      vertexShader: VERT,
      uniforms: { tSrc: { value: null } },
      fragmentShader: /* glsl */ `
        uniform sampler2D tSrc;
        varying vec2 vUv;
        void main() {
          gl_FragColor = texture2D(tSrc, vUv);
          #include <colorspace_fragment>
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.setSize(w, h);
  }

  private makeTarget: () => WebGLRenderTarget;

  /** The scene target this frame draws into. */
  private get sceneRT(): WebGLRenderTarget {
    return this.targets[this.cur];
  }

  /** Round 11 (the perf2 lane): the canvas's size in pixels, and the resolution scaler's share of it on each axis
   *  (quality.ts). The stack draws every pass at the scaled frame (outW, outH), its composite too (into an sRGB target of
   *  that size), and a blit fills the whole canvas from it; the canvas keeps its size, as the browser's scaling of a
   *  smaller canvas did. Until round 11 the scaler resized the canvas itself, and on a GPU-bound High frame
   *  the drawing buffer's resize held the main thread 32 to 65 ms (notes/r11-smooth1.md 2); a target's resize waits on
   *  nothing. (smooth1's try, 9b200a3, scaled the scene's targets alone, and saved the GPU almost nothing on High: its
   *  frame is in the passes drawn at the frame's size as much as in its scene.) */
  private canvasW = 2;
  private canvasH = 2;
  private resScale = 1;

  /** The frame's size in pixels (the canvas's). The scene is drawn at it, or at the reconstruction's share
   *  of it (round 11: and at the resolution scaler's, setResScale). */
  setSize(w: number, h: number): void {
    this.canvasW = w;
    this.canvasH = h;
    this.sizeAll();
  }

  /** Round 11 (the perf2 lane): the resolution scaler's share of the canvas's pixels, for every pass but the composite's
   *  (see canvasW). A step resizes the stack's targets only. */
  setResScale(k: number): void {
    if (k === this.resScale) return;
    this.resScale = k;
    this.sizeAll();
  }

  private sizeAll(): void {
    const k = this.resScale;
    const w = k === 1 ? this.canvasW : Math.max(1, Math.floor(this.canvasW * k));
    const h = k === 1 ? this.canvasH : Math.max(1, Math.floor(this.canvasH * k));
    this.outW = w;
    this.outH = h;
    if (k !== 1) {
      this.scaledOut ??= new WebGLRenderTarget(w, h, { type: UnsignedByteType, format: RGBAFormat, colorSpace: SRGBColorSpace, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
      this.scaledOut.setSize(w, h);
    }
    const pipe = this.pipe;
    const s = renderScale(pipe.passes, pipe.switches, this.renderer.getPixelRatio() * k);
    this.sceneW = Math.max(1, Math.round(w * s));
    this.sceneH = Math.max(1, Math.round(h * s));
    for (const t of this.targets) t.setSize(this.sceneW, this.sceneH);
    for (const m of this.mips) m.dispose();
    for (const m of this.ups) m.dispose();
    this.mips = [];
    this.ups = [];
    let mw = Math.max(1, Math.floor(w / 2));
    let mh = Math.max(1, Math.floor(h / 2));
    const type = this.renderer.capabilities.isWebGL2 ? HalfFloatType : UnsignedByteType;
    for (let i = 0; i < this.levels; i++) {
      this.mips.push(new WebGLRenderTarget(mw, mh, { type, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }));
      if (i < this.levels - 1) this.ups.push(new WebGLRenderTarget(mw, mh, { type, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }));
      mw = Math.max(1, Math.floor(mw / 2));
      mh = Math.max(1, Math.floor(mh / 2));
    }
    this.composite.uniforms.uAspect.value = w / h;
    this.composite.uniforms.uTexel.value.set(1 / w, 1 / h);
    this.pipe.setSize(w, h, this.sceneW, this.sceneH);
  }

  /** The tier's passes (postfx/tiers.ts). Call after construction and whenever the tier changes. */
  configure(passes: PassSettings): void {
    const pipe = this.pipe;
    pipe.passes = passes;
    // The reconstruction draws into two scene targets in turn, without MSAA (it replaces it).
    const want = wantsTaa(passes, pipe.switches) ? 2 : 1;
    while (this.targets.length > want) this.targets.pop()!.dispose();
    while (this.targets.length < want) this.targets.push(this.makeTarget());
    this.cur = 0;
    const samples = sceneSamples(this.msaa, passes, pipe.switches);
    for (const t of this.targets) {
      if (t.samples !== samples) {
        t.samples = samples;
        t.dispose();
      }
    }
    pipe.configure(passes, this.targets);
    this.aimHero();
    this.sizeAll();
    this.aimAA();
  }

  /** Round 8 (image): what is drawn over the rebuilt frame (the rider again, what moves on its own, the sprites)
   *  is drawn with the tier's own MSAA, so the hero's outline is round 7's. */
  private aimHero(): void {
    const sw = this.pipe.switches;
    this.pipe.taa.setSamples(wantsTaa(this.pipe.passes, sw) && sw.hero ? Math.min(4, this.msaa) : 0);
  }

  /** Whether the scene is drawn multisampled (near props fade through coverage only then: world.ts). */
  get multisampled(): boolean {
    return this.sceneRT.samples > 0;
  }

  /** Which edge anti-aliasing the composite runs: the tier's, or round 6's with the dev switch off
   *  (FXAA only for a scene drawn without MSAA). */
  private aimAA(): void {
    const sw = this.pipe.switches;
    this.fxaaMode = sw.aa ? this.pipe.passes.fxaa : this.multisampled ? 0 : 1;
    this.composite.uniforms.uFxaa.value = this.fxaaMode;
  }

  private fxaaMode = 0;

  setMsaa(samples: number): void {
    if (samples === this.msaa) return;
    this.msaa = samples;
    const eff = sceneSamples(samples, this.pipe.passes, this.pipe.switches);
    for (const t of this.targets) {
      if (t.samples === eff) continue;
      t.samples = eff;
      t.dispose();
    }
    this.aimHero();
    this.aimAA();
  }

  setGrade(g: GradeParams): void {
    const u = this.composite.uniforms;
    u.uLift.value.copy(g.lift).multiplyScalar(0.6);
    u.uGain.value.copy(g.gain);
    u.uSat.value = g.saturation;
    u.uContrast.value = g.contrast;
    this.moodBloom = g.bloom;
    this.moodGrain = g.grain ?? 1;
    this.moodFoot = g.foot ?? 0;
    this.moodShafts = g.shafts ?? 0;
    this.moodLens = g.lens ?? 0;
    this.moodGlass = g.glass ?? 1;
    this.moodFlash = g.flash ?? 1;
    this.moodFocal = g.focal ?? 0;
    this.focalDir = g.focalDir ?? null;
    u.uGust.value = g.gust ?? 0;
    u.uGlitter.value = g.glitter ?? 0;
    u.uFilm.value = g.film ?? 1;
    u.uBloomWarm.value = g.bloomWarm ?? 0.4;
    u.uTone.value = g.tone ?? 1;
    u.uExposure.value = g.exposure ?? 1;
    if (g.hi) u.uHiTint.value.copy(g.hi);
    else u.uHiTint.value.setRGB(1, 1, 1);
    if (g.lo) u.uLoTint.value.copy(g.lo);
    else u.uLoTint.value.setRGB(1, 1, 1);
  }

  /** How strong the light shafts are this frame, and where the sun sits on screen: only for a low,
   *  clear sun (shared.uDiskDir) inside or just off the frame, fading out as it climbs or leaves. */
  private aimShafts(camera: Camera): void {
    const u = this.composite.uniforms;
    const dir = shared.uDiskDir.value;
    // Where the horizon straight ahead crosses the frame: the shafts fade below it, onto the near snow.
    const e = camera.matrixWorld.elements;
    lookProbe.set(-e[8], 0, -e[10]);
    if (lookProbe.lengthSq() < 1e-8) lookProbe.set(0, 0, -1);
    lookProbe.normalize();
    const hp = sunProbe.copy(camera.position).addScaledVector(lookProbe, 1000).project(camera);
    u.uHorizon.value = hp.y * 0.5 + 0.5;
    const sunIn = this.onScreen(camera, dir, 0.25, u.uSunUv.value);
    let k = this.moodShafts;
    if (k > 0) k *= 1 - Math.max(0, Math.min(1, (dir.y - 0.2) / 0.12));
    u.uShaft.value = k * sunIn;
    u.uShaftTaps.value = this.shaftTaps;
    u.uLens.value = this.moodLens * sunIn;
    // The focal light may sit a little further off the frame and still steer it.
    u.uFocal.value = this.moodFocal > 0 ? this.moodFocal * this.onScreen(camera, this.focalDir ?? dir, 0.6, u.uFocalUv.value) : 0;
  }

  /** How far a sky direction is inside the frame (1 inside, fading to 0 by `margin` past the edge, 0
   *  behind the lens), writing its uv (origin bottom left) into `uv`. */
  private onScreen(camera: Camera, dir: Vector3, margin: number, uv: Vector2): number {
    // Behind the lens, project() mirrors the point back into the frame.
    if (sunProbe.copy(dir).transformDirection(camera.matrixWorldInverse).z >= 0) return 0;
    const p = sunProbe.copy(camera.position).addScaledVector(dir, 1000).project(camera);
    uv.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
    const off = Math.max(Math.abs(p.x), Math.abs(p.y));
    return 1 - Math.max(0, Math.min(1, (off - 1) / margin));
  }

  /** Round 10 (the smooth lane): every program of this stack's own passes (the bloom's chain, the composite to the canvas,
   *  the rear-view inset's), each into the target it draws into, compiled without waiting on the driver, for the world's
   *  warm (world.ts). On a first frame they were compiled on first use, the composite's waited 1.6 s on this laptop. */
  compileAsync(): Promise<unknown> {
    const r = this.renderer;
    const prev = r.getRenderTarget();
    const jobs: Promise<unknown>[] = [];
    const one = (mat: ShaderMaterial, target: WebGLRenderTarget | null): void => {
      this.quad.material = mat;
      r.setRenderTarget(target);
      jobs.push(r.compileAsync(this.qScene, this.qCam));
    };
    if (this.enabled) {
      if (this.bloomEnabled && this.mips.length) {
        one(this.prefilter, this.mips[0]);
        if (this.mips.length > 1) one(this.down, this.mips[1]);
        if (this.ups.length) one(this.up, this.ups[0]);
      }
      one(this.composite, null);
      // (Round 11, the perf2 lane: and for a scaled frame, the composite into its sRGB target, and the blit.)
      one(this.composite, (this.scaledOut ??= new WebGLRenderTarget(2, 2, { type: UnsignedByteType, format: RGBAFormat, colorSpace: SRGBColorSpace, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false })));
      one(this.blit, null);
    }
    one(this.inset, null);
    r.setRenderTarget(prev);
    return Promise.all(jobs);
  }

  private pass(mat: ShaderMaterial, target: WebGLRenderTarget | null): void {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.qScene, this.qCam);
  }

  /** The target the scene pass draws into (null: the canvas, with the post pass off). Shader programs
   *  depend on it (a linear HDR buffer or the sRGB canvas), so a prewarm compiles into it. */
  get sceneTarget(): WebGLRenderTarget | null {
    return this.enabled ? this.sceneRT : null;
  }

  render(scene: Scene, camera: Camera): void {
    const r = this.renderer;
    if (!this.enabled) {
      r.setRenderTarget(null);
      r.render(scene, camera);
      return;
    }
    const pipe = this.pipe;
    const lens = camera as PerspectiveCamera;
    pipe.rider.set(this.params.riderX, this.params.riderY);
    pipe.time = this.params.time;
    // Under the temporal reconstruction the two scene targets take turns: last frame's keeps its depth.
    let last: WebGLRenderTarget | null = null;
    if (this.targets.length > 1) {
      last = this.targets[this.cur];
      this.cur = 1 - this.cur;
    }
    const target = this.sceneRT;
    pipe.begin(target, last, lens, true, this.moodShafts, this.params.reduced);
    // (The reconstruction's scene pass leaves out what it draws after itself: postfx/after.ts.)
    if (pipe.plan.taa) pipe.after.sceneOnly(camera);
    r.setRenderTarget(target);
    r.render(scene, camera);
    pipe.after.all(camera);
    pipe.afterScene(lens, scene);
    this.aimShafts(camera);
    // The picture the bloom and the composite read: the scene, the rebuilt frame, or the lens pass's when a
    // beat blurs it.
    const cu = this.composite.uniforms;
    const src = pipe.run(target, last, lens, cu.uShaft.value as number, cu.uSunUv.value as Vector2, scene);
    // The composite's edge anti-aliasing stands down where the frame was rebuilt (it replaces it), and
    // walks the picture it reads in that picture's own pixels.
    const rebuilt = pipe.plan.taa;
    cu.uFxaa.value = rebuilt ? 0 : this.fxaaMode;
    const sw = rebuilt || src !== target.texture ? this.outW : this.sceneW;
    const sh = rebuilt || src !== target.texture ? this.outH : this.sceneH;
    cu.uTexel.value.set(1 / sw, 1 / sh);
    // (Round 6's fan of taps in the composite stands down while the marched shafts are drawn; it is
    // what `?post=-shafts` shows.)
    if (pipe.plan.shafts) cu.uShaft.value = 0;
    if (this.bloomEnabled) {
      const first = this.mips[0];
      this.prefilter.uniforms.tSrc.value = src;
      this.prefilter.uniforms.uTexel.value.set(1 / sw, 1 / sh);
      this.pass(this.prefilter, first);
      for (let i = 1; i < this.mips.length; i++) {
        this.down.uniforms.tSrc.value = this.mips[i - 1].texture;
        this.down.uniforms.uTexel.value.set(1 / this.mips[i - 1].width, 1 / this.mips[i - 1].height);
        this.pass(this.down, this.mips[i]);
      }
      // Upsample back up the chain into separate accumulation targets (no read/write feedback).
      for (let i = this.mips.length - 1; i > 0; i--) {
        const src = i === this.mips.length - 1 ? this.mips[i] : this.ups[i];
        this.up.uniforms.tSrc.value = src.texture;
        this.up.uniforms.tBase.value = this.mips[i - 1].texture;
        this.up.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
        this.pass(this.up, this.ups[i - 1]);
      }
    }
    const u = this.composite.uniforms;
    u.tScene.value = src;
    u.tBloom.value = (this.ups[0] ?? this.mips[0]).texture;
    u.uUseBloom.value = this.bloomEnabled ? 1 : 0;
    u.uBloom.value = this.moodBloom * this.params.bloomScale;
    u.uFoot.value = this.moodFoot * this.params.footScale;
    // (Core ride, DECISIONS 504: half the smear at the frame's edges. At speed the walls and what stands on them were a
    // blur, just where the ride now asks you to look.)
    u.uSpeed.value = this.params.speed * 0.5 * (0.5 + 0.5 * this.moodGlass);
    // (A calm mountain's lens keeps none of the punch's split either: a slingshot fires one every few
    // seconds in a pack, and the frame's edges were split red and blue more often than not.)
    u.uPunch.value = this.params.punch * this.fringeK * this.moodGlass;
    u.uFringe.value = (pipe.switches.lens && !this.params.reduced ? pipe.passes.fringe * this.fringeK : 0) * this.moodGlass;
    u.uFlash.value = this.params.flash * this.moodFlash;
    u.uVignette.value = this.params.vignette;
    u.uGrain.value = this.params.grain * this.moodGrain;
    u.uTime.value = this.params.time;
    u.uDanger.value = this.params.danger;
    u.uCool.value = this.params.cool;
    u.uRider.value.set(this.params.riderX, this.params.riderY);
    u.uFeet.value = this.params.feetY;
    u.uVp.value.set(this.params.vpX, this.params.vpY);
    u.uStreakFoot.value = this.params.streakFoot;
    u.uFlowLook.value.set(this.params.flow, this.params.flowPulse, this.params.flowTop, 0);
    pipe.timer.begin('composite');
    // (Round 11, the perf2 lane: at a scaled frame, the composite at its size and the canvas filled from it.)
    if (this.resScale !== 1 && this.scaledOut) {
      this.pass(this.composite, this.scaledOut);
      this.blit.uniforms.tSrc.value = this.scaledOut.texture;
      this.pass(this.blit, null);
    } else this.pass(this.composite, null);
    pipe.end(lens);
  }

  /**
   * Round 9 (the shop lane): a scene of its own (the garage's place, render/garagescene.ts) through the frame's own
   * scene target and composite: drawn at the tier's size and samples, bloomed where the tier blooms, graded by the
   * grade set, and edge-smoothed by the composite's walk; none of the run's passes (no rebuild, occlusion, shafts, lens
   * or speed) and nothing of the run's state (the streaks, the punch, the danger) reaches it. Low (no post) draws it
   * straight to the canvas with its own anti-aliasing, as a run does.
   */
  renderPlain(scene: Scene, camera: Camera, time: number): void {
    const r = this.renderer;
    if (!this.enabled) {
      r.setRenderTarget(null);
      r.render(scene, camera);
      return;
    }
    const target = this.sceneRT;
    r.setRenderTarget(target);
    r.render(scene, camera);
    const src = target.texture;
    const sw = this.sceneW;
    const sh = this.sceneH;
    if (this.bloomEnabled) {
      this.prefilter.uniforms.tSrc.value = src;
      this.prefilter.uniforms.uTexel.value.set(1 / sw, 1 / sh);
      this.pass(this.prefilter, this.mips[0]);
      for (let i = 1; i < this.mips.length; i++) {
        this.down.uniforms.tSrc.value = this.mips[i - 1].texture;
        this.down.uniforms.uTexel.value.set(1 / this.mips[i - 1].width, 1 / this.mips[i - 1].height);
        this.pass(this.down, this.mips[i]);
      }
      for (let i = this.mips.length - 1; i > 0; i--) {
        const from = i === this.mips.length - 1 ? this.mips[i] : this.ups[i];
        this.up.uniforms.tSrc.value = from.texture;
        this.up.uniforms.tBase.value = this.mips[i - 1].texture;
        this.up.uniforms.uTexel.value.set(1 / from.width, 1 / from.height);
        this.pass(this.up, this.ups[i - 1]);
      }
    }
    const u = this.composite.uniforms;
    u.tScene.value = src;
    u.tBloom.value = (this.ups[0] ?? this.mips[0]).texture;
    u.uUseBloom.value = this.bloomEnabled ? 1 : 0;
    u.uBloom.value = this.moodBloom * 0.6;
    u.uTexel.value.set(1 / sw, 1 / sh);
    u.uFxaa.value = this.multisampled ? 0 : 1;
    for (const k of ['uFoot', 'uSpeed', 'uPunch', 'uFringe', 'uFlash', 'uGrain', 'uDanger', 'uCool', 'uShaft', 'uLens', 'uFocal', 'uGust', 'uGlitter', 'uStreakFoot']) if (u[k]) u[k].value = 0;
    u.uVignette.value = 1;
    u.uTime.value = time;
    u.uFlowLook.value.set(0, 0, 0, 0);
    this.pass(this.composite, null);
  }

  /** Renders the scene from a second camera into a framed inset. x, y, w, h are CSS pixels with the
   *  origin at the bottom left, like WebGLRenderer.setViewport. */
  /** `refresh` false re-composites the last inset image without rendering the scene again. */
  renderInset(scene: Scene, camera: Camera, x: number, y: number, w: number, h: number, fade: number, danger: number, refresh = true): void {
    const r = this.renderer;
    const pr = r.getPixelRatio();
    const pw = Math.max(1, Math.round(w * pr));
    const ph = Math.max(1, Math.round(h * pr));
    if (!this.insetRT) {
      refresh = true;
      const type = r.capabilities.isWebGL2 ? HalfFloatType : UnsignedByteType;
      // No MSAA: at inset size the edges barely show it, and the resolve is not free.
      // A stencil buffer too, so the rider masks the ghosts here as in the main view (C10).
      this.insetRT = new WebGLRenderTarget(pw, ph, { type, minFilter: LinearFilter, magFilter: LinearFilter, stencilBuffer: true });
    } else if (this.insetRT.width !== pw || this.insetRT.height !== ph) {
      this.insetRT.setSize(pw, ph);
      refresh = true;
    }
    if (refresh) {
      // (The ice's screen mirror is the main lens's last frame: the inset's ice keeps the baked one.)
      const mirror = iceMirror.uIceMirror.value;
      const ready = mirror.y;
      mirror.y = 0;
      r.setRenderTarget(this.insetRT);
      r.render(scene, camera);
      mirror.y = ready;
    }
    const u = this.inset.uniforms;
    const m = u.uMargin.value as number;
    u.tScene.value = this.insetRT.texture;
    u.uSize.value.set(w + m * 2, h + m * 2);
    u.uFade.value = fade;
    u.uDanger.value = danger;
    u.uTime.value = this.params.time;
    const autoClear = r.autoClear;
    r.autoClear = false;
    r.getSize(this.screen);
    r.setRenderTarget(null);
    r.setViewport(x - m, y - m, w + m * 2, h + m * 2);
    this.quad.material = this.inset;
    r.render(this.qScene, this.qCam);
    r.setViewport(0, 0, this.screen.x, this.screen.y);
    r.autoClear = autoClear;
  }

  dispose(): void {
    for (const t of this.targets) t.dispose();
    for (const m of this.mips) m.dispose();
    for (const m of this.ups) m.dispose();
    this.pipe.dispose();
    this.insetRT?.dispose();
    this.scaledOut?.dispose();
  }
}
