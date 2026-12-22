import { CHARM, type CharmFamily, charmFamily } from '../sim/charms';

// The charms' glyphs and their families' colours (round 8, G2). Each of the 24 charms has one small pictogram, drawn
// once into an atlas on idle time (a 2D canvas, white on clear; the shader tints it), so a gate's three arches, a
// ghost's pick and any later card can show it. A family is told by its shape as well as its colour (charmgates.ts):
// speed is pointed, style round, survival square.
//
// The families' colours take none of the locked roles (ART.md 1: vermillion is the rider's, mint the ghosts', marigold
// the lantern's, rose the grudge's, gold-white your best's, amber the clock's) and none of the hazards' darks: an
// azure, an orchid and a leaf green, each light enough to glow on dusk snow and deep enough to hold on white.

export const FAMILY_HEX: Record<CharmFamily, string> = {
  speed: '#4DA6FF',
  style: '#D07BFF',
  survival: '#7ED957',
};

/** The style family on Sakura Ridge: its lilac faded into the lavender shade and the peach mist there, so on that
 *  mountain it takes a deeper, more saturated violet of its own hue (charmgates.ts setCourse). */
export const STYLE_DEEP_HEX = '#9B3DF2';

/** The family's index: its arch's shape (charmgates.ts) and its place in FAMILY_HEX. */
export const FAMILY_INDEX: Record<CharmFamily, number> = { speed: 0, style: 1, survival: 2 };

const FAMILIES: readonly CharmFamily[] = ['speed', 'style', 'survival'];

/** The look an arch wears at its gate: its charm's family's, unless an arch to its left wears that already, then the
 *  next one free. (Three charms at a gate are one of each family. The core ride's two power-ups are any two of six,
 *  DECISIONS 504, and two green arches side by side had to be read to be told apart.) */
export function archFamily(offers: readonly number[], lane: number): CharmFamily {
  const worn: CharmFamily[] = [];
  for (let l = 0; l <= lane; l++) {
    if (offers[l] < 0) continue;
    let f = charmFamily(offers[l]);
    while (worn.includes(f)) f = FAMILIES[(FAMILIES.indexOf(f) + 1) % 3];
    if (l === lane) return f;
    worn.push(f);
  }
  return charmFamily(offers[lane] ?? 0);
}

/** The atlas: 8 columns by 4 rows of 64 px cells; a charm's cell is its id. */
export const GLYPH_CELL = 64;
export const GLYPH_COLS = 8;
export const GLYPH_ROWS = 4;

/** A glyph's cell in the atlas, as uv (origin bottom left, as a texture is sampled): its corner and size. */
export function glyphCell(id: number): { u: number; v: number; w: number; h: number } {
  const c = id % GLYPH_COLS;
  const r = Math.floor(id / GLYPH_COLS);
  return { u: c / GLYPH_COLS, v: 1 - (r + 1) / GLYPH_ROWS, w: 1 / GLYPH_COLS, h: 1 / GLYPH_ROWS };
}

type Ctx = CanvasRenderingContext2D;

/** Each charm's pictogram in a 64 px cell centred on (32, 32), within a radius of about 24: strokes with round ends,
 *  a few fills. Plain shapes a player can tell apart at a glance: a comet, a kite, a snowflake, an owl's face... */
const DRAW: Record<number, (g: Ctx) => void> = {
  [CHARM.slip]: (g) => {
    // A lantern with the wind of a slipstream streaming past it.
    rrect(g, 30, 16, 16, 26, 5, true);
    line(g, 38, 12, 38, 16);
    line(g, 34, 46, 42, 46);
    line(g, 10, 22, 24, 22);
    line(g, 6, 31, 24, 31);
    line(g, 12, 40, 24, 40);
  },
  [CHARM.comet]: (g) => {
    // A comet's head and its tail.
    disc(g, 42, 22, 9);
    line(g, 34, 29, 10, 52);
    line(g, 38, 33, 22, 52);
    line(g, 30, 25, 10, 38);
  },
  [CHARM.kite]: (g) => {
    // The ghost grapple: a hook on its line.
    line(g, 8, 8, 30, 26);
    g.beginPath();
    g.moveTo(26, 30);
    g.quadraticCurveTo(38, 18, 50, 30);
    g.quadraticCurveTo(58, 46, 42, 54);
    g.quadraticCurveTo(30, 56, 28, 44);
    g.stroke();
    poly(g, [[22, 48], [28, 40], [36, 46]], false);
  },
  [CHARM.frost]: (g) => {
    // A snowflake.
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      const c = Math.cos(a) * 22;
      const s = Math.sin(a) * 22;
      line(g, 32 - c, 32 - s, 32 + c, 32 + s);
      for (const e of [-1, 1]) {
        const ex = 32 + c * 0.6 * e;
        const ey = 32 + s * 0.6 * e;
        line(g, ex, ey, ex + Math.cos(a + 0.8 * e) * 7 * e, ey + Math.sin(a + 0.8 * e) * 7 * e);
        line(g, ex, ey, ex + Math.cos(a - 0.8 * e) * 7 * e, ey + Math.sin(a - 0.8 * e) * 7 * e);
      }
    }
  },
  [CHARM.star]: (g) => {
    // The avalanche: a peak and its slide.
    poly(g, [[6, 50], [28, 14], [42, 36]], false);
    disc(g, 32, 48, 7);
    disc(g, 46, 44, 9);
    disc(g, 20, 52, 5);
  },
  [CHARM.drum]: (g) => {
    // A drum with a drift's ring swung round it.
    g.beginPath();
    g.ellipse(32, 24, 14, 6, 0, 0, Math.PI * 2);
    g.stroke();
    line(g, 18, 24, 18, 40);
    line(g, 46, 24, 46, 40);
    g.beginPath();
    g.ellipse(32, 40, 14, 6, 0, 0, Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(32, 34, 26, Math.PI * 0.85, Math.PI * 1.35);
    g.stroke();
  },
  [CHARM.step]: (g) => {
    // An ember under a quick step.
    flame(g, 32, 46, 13, 30);
    line(g, 12, 54, 26, 54);
    line(g, 38, 54, 52, 54);
  },
  [CHARM.stride]: (g) => {
    // Two long chevrons.
    poly(g, [[10, 16], [28, 32], [10, 48]], false);
    poly(g, [[30, 16], [48, 32], [30, 48]], false);
    line(g, 50, 32, 56, 32);
  },
  [CHARM.owl]: (g) => {
    // An owl's face: two round eyes and a beak.
    ring(g, 21, 28, 9);
    ring(g, 43, 28, 9);
    disc(g, 21, 28, 3.2);
    disc(g, 43, 28, 3.2);
    poly(g, [[28, 40], [36, 40], [32, 48]], true);
    line(g, 12, 16, 22, 20);
    line(g, 52, 16, 42, 20);
  },
  [CHARM.hearth]: (g) => {
    // A flame on a hearthstone.
    flame(g, 32, 40, 12, 26);
    rrect(g, 14, 44, 36, 10, 3, true);
  },
  [CHARM.paper]: (g) => {
    // The spring runners: a coil and the leap off it.
    poly(g, [[14, 54], [44, 48], [14, 42], [44, 36], [14, 30]], false);
    line(g, 29, 26, 29, 8);
    poly(g, [[19, 17], [29, 7], [39, 17]], false);
  },
  [CHARM.whirl]: (g) => {
    // A spiral.
    g.beginPath();
    for (let t = 0; t <= 1; t += 0.02) {
      const a = t * Math.PI * 4.2;
      const r = 3 + t * 21;
      const x = 32 + Math.cos(a) * r;
      const y = 32 + Math.sin(a) * r;
      if (t === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  },
  [CHARM.memory]: (g) => {
    // A paper crane.
    poly(g, [[8, 38], [30, 30], [36, 12], [40, 32], [56, 22], [44, 40], [24, 46]], true);
  },
  [CHARM.festival]: (g) => {
    // A drum's face and two sticks crossed over it.
    ring(g, 32, 38, 15);
    line(g, 14, 10, 34, 30);
    line(g, 50, 10, 30, 30);
    disc(g, 14, 10, 3.5);
    disc(g, 50, 10, 3.5);
  },
  [CHARM.bell]: (g) => {
    // The wall runners: a bank and the way up it.
    g.beginPath();
    g.moveTo(6, 54);
    g.quadraticCurveTo(44, 54, 50, 12);
    g.stroke();
    poly(g, [[38, 20], [50, 9], [58, 22]], false);
    line(g, 8, 40, 24, 38);
  },
  [CHARM.spirit]: (g) => {
    // Three rising waves of flow.
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      const y = 46 - k * 12;
      g.moveTo(8, y);
      g.bezierCurveTo(20, y - 10, 30, y + 6, 40, y - 4);
      g.quadraticCurveTo(48, y - 10, 56, y - 8);
      g.stroke();
    }
  },
  [CHARM.second]: (g) => {
    // A gust curling back on itself.
    g.beginPath();
    g.moveTo(8, 26);
    g.lineTo(40, 26);
    g.arc(40, 18, 8, Math.PI / 2, -Math.PI * 0.9, true);
    g.stroke();
    g.beginPath();
    g.moveTo(8, 38);
    g.lineTo(46, 38);
    g.arc(46, 46, 8, -Math.PI / 2, Math.PI * 0.9, false);
    g.stroke();
  },
  [CHARM.feather]: (g) => {
    // The glide wings.
    poly(g, [[32, 44], [6, 20], [14, 40], [32, 50]], true);
    poly(g, [[32, 44], [58, 20], [50, 40], [32, 50]], true);
    line(g, 32, 18, 32, 40);
  },
  [CHARM.stone]: (g) => {
    // A stone lantern: its cap, its light box and its foot.
    poly(g, [[16, 22], [32, 10], [48, 22]], true);
    rrect(g, 22, 24, 20, 14, 2, false);
    disc(g, 32, 31, 3.5);
    rrect(g, 28, 40, 8, 8, 1, true);
    rrect(g, 18, 48, 28, 6, 2, true);
  },
  [CHARM.bark]: (g) => {
    // The snowball, and what it goes through.
    disc(g, 26, 38, 17);
    line(g, 46, 24, 56, 14);
    line(g, 50, 36, 60, 36);
    line(g, 38, 16, 42, 6);
  },
  [CHARM.lamp]: (g) => {
    // A small oil lamp and its flame.
    flame(g, 32, 34, 9, 22);
    g.beginPath();
    g.moveTo(14, 38);
    g.quadraticCurveTo(32, 56, 50, 38);
    g.closePath();
    g.fill();
    line(g, 50, 38, 56, 34);
  },
  [CHARM.path]: (g) => {
    // A dotted path running off up the snow.
    const pts: [number, number, number][] = [[14, 54, 5], [22, 42, 4.4], [32, 32, 3.8], [40, 23, 3.2], [46, 15, 2.6], [50, 9, 2.2]];
    for (const [x, y, r] of pts) disc(g, x, y, r);
  },
  [CHARM.quick]: (g) => {
    // A spring under a foot.
    poly(g, [[16, 50], [48, 44], [16, 38], [48, 32], [16, 26]], false);
    rrect(g, 18, 10, 28, 10, 4, true);
  },
  [CHARM.wisp]: (g) => {
    // A wisp circling.
    disc(g, 38, 22, 8);
    g.beginPath();
    g.arc(30, 34, 18, -0.6, Math.PI * 1.25);
    g.stroke();
  },
};

function line(g: Ctx, x0: number, y0: number, x1: number, y1: number): void {
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
}

function disc(g: Ctx, x: number, y: number, r: number): void {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function ring(g: Ctx, x: number, y: number, r: number): void {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
}

function poly(g: Ctx, pts: readonly (readonly [number, number])[], closed: boolean): void {
  g.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  if (closed) {
    g.closePath();
    g.fill();
  } else g.stroke();
}

function rrect(g: Ctx, x: number, y: number, w: number, h: number, r: number, fill: boolean): void {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
  if (fill) g.fill();
  else g.stroke();
}

/** A teardrop flame standing on (x, y), `w` wide and `h` tall. */
function flame(g: Ctx, x: number, y: number, w: number, h: number): void {
  g.beginPath();
  g.moveTo(x, y);
  g.bezierCurveTo(x - w, y, x - w, y - h * 0.55, x, y - h);
  g.bezierCurveTo(x + w, y - h * 0.55, x + w, y, x, y);
  g.closePath();
  g.fill();
}

/** Round 12 (q1): one charm's glyph, white on clear, `size` px square from the context's origin (the gate row's disc,
 *  archtags.ts, through labels.ts paint). */
export function drawGlyph(g: Ctx, id: number, size: number): void {
  const d = DRAW[id];
  if (!d) return;
  g.save();
  g.scale(size / GLYPH_CELL, size / GLYPH_CELL);
  g.fillStyle = '#FFFFFF';
  g.strokeStyle = '#FFFFFF';
  g.lineWidth = 6.5;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  d(g);
  g.restore();
}

/** Draws every charm's glyph into a fresh canvas atlas (white on clear). Null where there is no 2D canvas (tests). */
export function drawGlyphAtlas(mirror = false): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = GLYPH_CELL * GLYPH_COLS;
  cv.height = GLYPH_CELL * GLYPH_ROWS;
  const g = cv.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#FFFFFF';
  g.strokeStyle = '#FFFFFF';
  g.lineWidth = 6.5;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const k of Object.keys(DRAW)) {
    const id = Number(k);
    g.save();
    g.translate((id % GLYPH_COLS) * GLYPH_CELL, Math.floor(id / GLYPH_COLS) * GLYPH_CELL);
    g.beginPath();
    g.rect(0, 0, GLYPH_CELL, GLYPH_CELL);
    g.clip();
    // (A mirrored run's medallions: each glyph turned over in its own cell, so with the picture flipped it reads as
    // drawn. The comet's tail and the kite's string trail the way they always do.)
    if (mirror) {
      g.translate(GLYPH_CELL, 0);
      g.scale(-1, 1);
    }
    DRAW[id](g);
    g.restore();
  }
  return cv;
}

/** The charms with a glyph (all 24). */
export function glyphIds(): number[] {
  return Object.keys(DRAW).map(Number).sort((a, b) => a - b);
}
