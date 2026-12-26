import { type HatId, hatById, scarfById, type ScarfDef } from '../game/garage';

// The garage's previews (round 6): small procedural drawings of each scarf, hat, trail, sled sound and
// paint, drawn from the same numbers the game builds them from, so a preview never promises a look the
// rider will not wear. Hats are drawn from behind, as the chase lens sees them. Decorative: every tile
// and the preview name the item in words.

const V = '#FF4D2E';
const V_DEEP = '#CC3E25';
const CREAM = '#F3E6D4';
const INK = '#1A2140';
const HAIR = '#8E5534';
const COAT = '#22307A';
const YOKE = '#2C4199';

const svg = (vb: string, body: string, fit = 'xMidYMid meet') => `<svg viewBox="${vb}" preserveAspectRatio="${fit}" aria-hidden="true" focusable="false">${body}</svg>`;
const f = (n: number) => n.toFixed(1);

/** Mixes two #RRGGBB colours (k = 0 gives a). */
function mix(a: string, b: string, k: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k));
  return `#${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

/** The tails a scarf's form has (meshes.ts): how far each hangs off the first, and its share of the length. */
const TAILS: Record<ScarfDef['form'], readonly (readonly [number, number])[]> = {
  one: [[0, 1]],
  long: [[0, 1]],
  two: [[7, 0.8], [-3, 1]],
  four: [[13, 0.66], [7, 0.82], [-9, 0.8], [-1, 1]],
};

/** What hangs at the end of a tail, at `x`,`y`, the tail `w` wide there. */
function tailEnd(d: ScarfDef, x: number, y: number, w: number): string {
  const tc = d.accent === 'cream' ? CREAM : d.accent === 'ink' ? INK : V_DEEP;
  const dot = (cx: number, cy: number, r: number, fill = tc): string => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}"/>`;
  switch (d.ends) {
    case 'pom':
    case 'ball':
      return dot(x + 5, y + 1, 5.6);
    case 'lamp':
    case 'bell':
      return dot(x + 4, y + 1, 4, '#F5C542');
    case 'fringe':
    case 'tassel': {
      let s = d.ends === 'tassel' ? dot(x + 1, y, w / 2 + 1) : '';
      for (let j = 0; j < 4; j++) s += `<path d="M${f(x)} ${f(y - w / 2 + ((j + 0.5) / 4) * w)}l${f(10 + (j % 2) * 2)} ${f((j - 1.5) * 1.3 + 1)}" stroke="${tc}" stroke-width="1.8" stroke-linecap="round"/>`;
      return s;
    }
    case 'valance': {
      let s = '';
      for (let j = 0; j < 3; j++) s += dot(x + 0.5, y - w / 2 + ((j + 0.5) / 3) * w, w / 5.4);
      return s;
    }
    case 'fork':
      return `<path d="M${f(x - 0.5)} ${f(y - w / 2)}L${f(x + 11)} ${f(y - w / 2 - 1)}L${f(x + 4)} ${f(y + 0.5)}L${f(x + 11)} ${f(y + w / 2 + 3)}L${f(x - 0.5)} ${f(y + w / 2)}Z" fill="${tc}"/>`;
    case 'point':
    case 'drop':
    case 'flame':
      return `<path d="M${f(x - 0.5)} ${f(y - w / 2)}L${f(x + 10)} ${f(y + 1)}L${f(x - 0.5)} ${f(y + w / 2)}Z" fill="${tc}"/>`;
    default:
      return '';
  }
}

/** A scarf streaming from its knot: its tails, their length and width, its knit and what hangs at each end, as rider.ts
 *  paints it. */
export function scarfArt(id: string): string {
  const d: ScarfDef = scarfById(id);
  const N = 22;
  const full = 64 + 48 * Math.max(0, Math.min(1, (d.length - 0.8) / 0.7));
  const x0 = 18;
  const w0 = 12 * d.width;
  const rowColor = (t: number, shade: number): string => {
    const R = 17;
    const r = Math.round(t * (R - 1));
    let k = r < 3 ? 0.86 : 1;
    let accent = false;
    switch (d.pattern) {
      case 'tipStripes':
        if (r === R - 6 || r === R - 3) {
          k = 0.7;
          accent = d.accent !== 'none';
        }
        break;
      case 'bars':
        accent = r === R - 7 || r === R - 6 || r === R - 4 || r === R - 3;
        break;
      case 'tip':
        accent = r >= R - 3;
        break;
      case 'bands':
        accent = r >= 4 && r % 4 === 0;
        break;
      case 'rib':
        k = r % 2 === 0 ? 0.8 : 1;
        break;
      default:
        break;
    }
    if (accent) return d.accent === 'cream' ? CREAM : d.accent === 'ink' ? INK : V;
    return mix(V, '#000000', 1 - k * shade);
  };
  let body = '';
  TAILS[d.form].forEach(([drop, share], n, all) => {
    const front = n === all.length - 1;
    const len = full * share;
    const at = (t: number): { x: number; y: number; w: number } => {
      const s = Math.min(1, t / 0.18);
      const wave = 7 * Math.sin(t * Math.PI * 2.1 + 0.4 + n * 0.5) * t;
      return { x: x0 + t * len, y: 30 + wave + drop * t, w: w0 * (0.5 + 0.5 * s * s * (3 - 2 * s)) * (1 - 0.5 * Math.pow(t, 1.4)) * (front ? 1 : 0.9) };
    };
    for (let i = 0; i < N; i++) {
      const p = at(i / N);
      const q = at((i + 1) / N);
      body += `<path d="M${f(p.x)} ${f(p.y - p.w / 2)}L${f(q.x + 0.4)} ${f(q.y - q.w / 2)}L${f(q.x + 0.4)} ${f(q.y + q.w / 2)}L${f(p.x)} ${f(p.y + p.w / 2)}Z" fill="${rowColor((i + 0.5) / N, front ? 1 : 0.82)}"/>`;
    }
    // (A braid: its strands cross all the way down.)
    if (d.pattern === 'braid') for (let i = 2; i < 13; i++) {
      const p = at(i / 13.5);
      const up = i % 2 ? 1 : -1;
      body += `<path d="M${f(p.x - 3.5)} ${f(p.y + (up * p.w) / 2.4)}L${f(p.x + 3.5)} ${f(p.y - (up * p.w) / 2.4)}" stroke="${CREAM}" stroke-width="2.2" stroke-linecap="round"/>`;
    }
    const e = at(1);
    body += tailEnd(d, e.x, e.y, e.w);
  });
  body += `<ellipse cx="${x0}" cy="30" rx="${f(6 + 2 * d.width)}" ry="${f(5 + 2 * d.width)}" fill="${V_DEEP}"/>`;
  return svg('6 6 138 50', body);
}

/** The back of the rider's head and shoulders, wearing a hat (meshes.ts playerHat). */
export function hatArt(id: string): string {
  const hat: HatId = hatById(id).id;
  let back = '';
  let front = '';
  const dome = (top = 21) => `<path d="M29 52 C29 ${top} 71 ${top} 71 52 Z" fill="${V}"/>`;
  const cuff = (y = 46, h = 8) => `<rect x="27.5" y="${y}" width="45" height="${h}" rx="${h / 2}" fill="${V_DEEP}"/>` + ribLines(y, h);
  const stripe = (top = 21) => `<path d="M31 42 C32 ${top + 6} 68 ${top + 6} 69 42" stroke="${CREAM}" stroke-width="2.4" fill="none"/>`;
  const seam = (top = 21) => `<path d="M50 ${f(14.5 + 0.75 * top)} V46" stroke="${mix(V, '#000000', 0.3)}" stroke-width="1"/>`;
  const flaps = () => `<ellipse cx="29.5" cy="58" rx="4.6" ry="8.5" fill="${V_DEEP}"/><ellipse cx="70.5" cy="58" rx="4.6" ry="8.5" fill="${V_DEEP}"/>`;
  const pom = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${CREAM}"/>`;
  switch (hat) {
    case 'watch':
      front = dome(28) + stripe(28) + seam(28) + `<rect x="27" y="44" width="46" height="12" rx="6" fill="${V_DEEP}"/>` + ribLines(44, 12) + flaps();
      break;
    case 'twinpom':
      front = dome() + stripe() + seam() + cuff() + flaps() + pom(37, 26, 6.5) + pom(63, 26, 6.5);
      break;
    case 'trapper':
      back = `<ellipse cx="29" cy="63" rx="6.5" ry="13" fill="${V}"/><ellipse cx="71" cy="63" rx="6.5" ry="13" fill="${V}"/><circle cx="29" cy="74" r="5" fill="${CREAM}"/><circle cx="71" cy="74" r="5" fill="${CREAM}"/>`;
      front = `<path d="M30 50 C30 24 70 24 70 50 Z" fill="${V}"/>` + seam(24) + `<path d="M31 52 C33 66 67 66 69 52 Z" fill="${V}"/>` + furBand();
      break;
    case 'bobbles': {
      front = dome() + stripe() + seam() + cuff() + flaps();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (0.12 + (i / 5) * 0.76);
        front += pom(50 - Math.cos(a) * 17, 31 - Math.sin(a) * 7, 3.8);
      }
      front += pom(50, 22, 4.6);
      break;
    }
    case 'chullo':
      back = `<path d="M26 54 L33 54 L30 72 Z" fill="${V_DEEP}"/><path d="M67 54 L74 54 L70 72 Z" fill="${V_DEEP}"/>`;
      for (const x of [30, 70]) for (let k = 0; k < 5; k++) back += `<circle cx="${x}" cy="${74 + k * 3.4}" r="1.7" fill="${k % 2 ? CREAM : V}"/>`;
      front = `<path d="M28.5 54 C28.5 38 41 26 50 15 C59 26 71.5 38 71.5 54 Z" fill="${V}"/><path d="M30 44 C38 41 62 41 70 44" stroke="${CREAM}" stroke-width="3" fill="none"/>` + pom(50, 14, 3.4);
      break;
    case 'longcap':
      front = dome() + stripe() + seam() + cuff() + flaps() + `<path d="M46 26 C50 12 70 12 80 22 C86 32 88 44 86 56 L81 56 C82 46 79 36 72 31 C64 26 56 28 54 34 Z" fill="${V}"/>` + pom(84, 59, 5.5);
      break;
    case 'muffs':
      front = `<path d="M31 50 C31 25 69 25 69 50" stroke="${V_DEEP}" stroke-width="9" fill="none"/><path d="M31.5 48 C32 27 68 27 68.5 48" stroke="${V}" stroke-width="4" fill="none"/>` + pom(28, 56, 12) + pom(72, 56, 12);
      break;
    case 'downcap':
      front = `<path d="M26 50 C20 22 38 13 50 13 C62 13 80 22 74 50 Z" fill="${V}"/><path d="M38 47 C32 32 40 18 50 14 M62 47 C68 32 60 18 50 14" stroke="${V_DEEP}" stroke-width="2" fill="none"/><path d="M25 38 C38 43 62 43 75 38" stroke="${V_DEEP}" stroke-width="2" fill="none"/>` + cuff(47, 7);
      break;
    case 'twintails': {
      const tail = (k: number): string => `<path d="M${f(50 + k * 6)} 27 C${f(50 + k * 22)} 16 ${f(50 + k * 34)} 30 ${f(50 + k * 34)} 66 L${f(50 + k * 27)} 66 C${f(50 + k * 27)} 40 ${f(50 + k * 20)} 34 ${f(50 + k * 6)} 38 Z" fill="${V}"/>` + pom(50 + k * 30.5, 70, 6.5);
      front = dome() + stripe() + seam() + cuff() + flaps() + tail(-1) + tail(1);
      break;
    }
    case 'beanie':
    default:
      front = dome() + stripe() + seam() + cuff() + flaps() + pom(50, 20, 7);
      break;
  }
  const shoulders = `<path d="M10 100 C14 80 32 74 50 74 C68 74 86 80 90 100 Z" fill="${COAT}"/><path d="M22 84 C30 78 70 78 78 84" stroke="${YOKE}" stroke-width="7" fill="none"/>`;
  const scarf = `<ellipse cx="50" cy="74" rx="19" ry="6.5" fill="${V}"/><circle cx="50" cy="77" r="4.5" fill="${V_DEEP}"/>`;
  const head = `<circle cx="50" cy="55" r="20" fill="${HAIR}"/><path d="M31 62 C36 72 64 72 69 62" stroke="${mix(HAIR, '#000000', 0.18)}" stroke-width="3" fill="none"/>`;
  return svg('0 0 100 100', shoulders + back + scarf + head + front);
}

/** The trapper's cream fur brim: a band round the head, its edge in soft tufts. */
function furBand(): string {
  let s = `<path d="M25 46 C25 39 75 39 75 46 L75 52 C75 58 25 58 25 52 Z" fill="${CREAM}"/>`;
  for (let i = 0; i < 9; i++) {
    const x = 27 + i * 5.75;
    const y = 54 + Math.sin((i / 8) * Math.PI) * 2.6;
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="2.6" fill="${CREAM}"/>`;
  }
  return s;
}

function ribLines(y: number, h: number): string {
  let s = '';
  for (let x = 31; x < 70; x += 4) s += `<path d="M${x} ${y + 1.5} V${y + h - 1.5}" stroke="${mix(V_DEEP, '#000000', 0.18)}" stroke-width="1"/>`;
  return s;
}

/** A sled sound as a drawn wave: steel hiss, bells, creaking timber, a glass tone, the lantern's hum. */
export function soundArt(id: string): string {
  const pts: string[] = [];
  let extra = '';
  let color = '#F5F3FF';
  const N = 90;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const x = 8 + t * 134;
    let y = 30;
    switch (id) {
      case 'bells':
        y += Math.sin(t * Math.PI * 14) * 9 * Math.exp(-((t * 4) % 1) * 3);
        break;
      case 'timber':
        y += (Math.sin(t * Math.PI * 7) > 0 ? 1 : -1) * 6 * (0.6 + 0.4 * Math.sin(t * 9.3));
        break;
      case 'glass':
        y += Math.sin(t * Math.PI * 18) * 7;
        break;
      case 'lantern':
        y += Math.sin(t * Math.PI * 9) * (3 + 11 * t);
        color = '#FFD34D';
        break;
      default: {
        // Steel on packed snow: a fine, uneven hiss.
        const n = Math.sin(i * 12.9898) * 43758.5453;
        y += (n - Math.floor(n) - 0.5) * 10;
      }
    }
    pts.push(`${f(x)},${f(y)}`);
  }
  if (id === 'bells') for (const x of [32, 70, 108]) extra += `<path d="M${x - 5} 50 q5 -11 10 0 z" fill="#FFD34D"/><circle cx="${x}" cy="51" r="1.4" fill="#FFD34D"/>`;
  return svg('0 0 150 60', `<polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>${extra}`);
}

/** A sled deck in its paint over the wood's grain, on its vermillion runner. */
export function paintArt(hex: string): string {
  const deck = hex || '#C98A50';
  let grain = '';
  for (let i = 0; i < 5; i++) grain += `<path d="M${22 + i * 3} ${24 + i * 3.2} C60 ${22 + i * 3.2} 92 ${26 + i * 3.2} ${126 - i * 2} ${24 + i * 3.2}" stroke="${mix(deck, '#000000', 0.22)}" stroke-width="0.9" fill="none" opacity="0.7"/>`;
  return svg(
    '0 0 150 60',
    `<path d="M14 46 H118 C130 46 136 40 134 32" stroke="${V}" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M14 49 H120" stroke="#B9C3D8" stroke-width="1.6"/><rect x="18" y="20" width="108" height="20" rx="6" fill="${deck}"/>${grain}<rect x="30" y="38" width="4" height="8" fill="${V}"/><rect x="104" y="38" width="4" height="8" fill="${V}"/>`,
  );
}
