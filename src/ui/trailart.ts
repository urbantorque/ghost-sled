import { Color } from 'three';
import { type FlakeShape, type TrailForm, trailById } from '../game/garage';
import { shapeGeometry } from '../render/trailforms';

// A trail's picture for the garage's tray (DECISIONS 514): the sled at the right, and behind it the trail's own shapes,
// cut from the same triangles the game flies (render/trailforms.ts), so a gull is a gull and a bow is a bow. The
// drawing before this one had only the spray and its motes, which left twenty of the trails with one picture between
// them; that did while each tile had its name under it, and the tray shows pictures. Loaded with the garage, never in
// the first download. Decorative: every tile names its trail.

const V = '#FF4D2E';
const SNOW = '#DCE3F7';
const GROOVE = '#AEBBEA';
const f = (n: number): string => n.toFixed(1);

/** One cut shape about its own middle, a hundred units across, in as few paths as its colours need. */
const cut = new Map<string, string>();
function shape(kind: FlakeShape, body: string, edge: string): string {
  const key = `${kind}|${body}|${edge}`;
  const known = cut.get(key);
  if (known !== undefined) return known;
  const g = shapeGeometry(kind, new Color(body), new Color(edge));
  const p = g.getAttribute('position');
  const c = g.getAttribute('color');
  const by = new Map<string, string>();
  const t = new Color();
  for (let i = 0; i + 2 < p.count; i += 3) {
    t.setRGB((c.getX(i) + c.getX(i + 1) + c.getX(i + 2)) / 3, (c.getY(i) + c.getY(i + 1) + c.getY(i + 2)) / 3, (c.getZ(i) + c.getZ(i + 1) + c.getZ(i + 2)) / 3);
    const at = (k: number): string => `${f(p.getX(i + k) * 100)} ${f(-p.getY(i + k) * 100)}`;
    const hex = `#${t.getHexString()}`;
    by.set(hex, `${by.get(hex) ?? ''}M${at(0)}L${at(1)}L${at(2)}Z`);
  }
  g.dispose();
  // (A hairline of its own colour over each triangle's edge: two that touch would show the ground between them.)
  const s = Array.from(by, ([hex, d]) => `<path d="${d}" fill="${hex}" stroke="${hex}" stroke-width="1.6" stroke-linejoin="round"/>`).join('');
  cut.set(key, s);
  return s;
}

const put = (s: string, x: number, y: number, size: number, turn: number): string => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)}) scale(${(size / 100).toFixed(3)})">${s}</g>`;

/** Where the shapes stand behind the sled: x, y, size and turn. */
const FLIGHT: ReadonlyArray<readonly [number, number, number, number]> = [
  [96, 40, 20, -14],
  [75, 24, 25, 18],
  [52, 41, 22, -24],
  [31, 22, 19, 30],
  [13, 38, 15, -8],
];

function drawn(form: TrailForm): string {
  switch (form.kind) {
    case 'flakes': {
      const s = shape(form.shape, form.body, form.edge);
      // (What flies level or hangs upright does so here: a gull or a lantern never on its side.)
      const level = form.shape === 'gull' || form.shape === 'lantern' || form.shape === 'arcs' || form.shape === 'crane' || form.shape === 'icicle' || form.shape === 'hollow';
      const big = form.shape === 'arcs' || form.shape === 'gull' ? 1.35 : 1;
      return FLIGHT.map(([x, y, size, turn]) => put(s, x, y, size * big, level ? turn * 0.2 : turn)).join('');
    }
    case 'ribbons':
      return [0, 9]
        .map((d) => `<path d="M112 ${50 - d} C86 ${54 - d} 74 ${16 + d} 46 ${22 + d} S14 ${40 - d} 2 ${20 + d}" fill="none" stroke="${d ? form.tail : form.head}" stroke-width="5" stroke-linecap="round"/>`)
        .join('');
    case 'kites': {
      const line = '<path d="M112 46 C84 50 70 20 44 26 S14 38 4 24" fill="none" stroke="#F5F3FF" stroke-width="1.2" opacity="0.7"/>';
      return line + ([[92, 45, 19, -4], [72, 31, 20, 24], [50, 25, 20, 6], [29, 30, 18, -12], [10, 29, 15, 18]] as const).map(([x, y, size, turn], i) => put(shape(form.shape, i % 2 ? form.alt : form.body, i % 2 ? form.body : form.alt), x, y, size, turn)).join('');
    }
    case 'moths':
      return (
        '<path d="M112 46 C96 18 78 18 76 34 S50 52 44 32 S22 18 10 36" fill="none" stroke="#F5F3FF" stroke-width="1.2" stroke-dasharray="1 5" stroke-linecap="round" opacity="0.7"/>' +
        ([[84, 22, 6.5], [52, 43, 7.5], [22, 24, 6]] as const).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * 2}" fill="${form.body}" opacity="0.24"/><circle cx="${x}" cy="${y}" r="${r}" fill="${form.body}"/>`).join('')
      );
    case 'keeper':
      return '<path d="M114 48 C92 54 78 14 50 13" fill="none" stroke="#F5F3FF" stroke-width="1.4"/><circle cx="48" cy="34" r="27" fill="#FFD34D" opacity="0.2"/>' + put(shape('lantern', form.body, '#FFD9A0'), 48, 34, 42, 0);
  }
}

export function trailArt(id: string): string {
  const d = trailById(id);
  let s = `<path d="M0 57 C40 52 110 52 150 55 V80 H0 Z" fill="${SNOW}"/><path d="M0 65 C50 61 104 60 150 62" stroke="${GROOVE}" stroke-width="3" fill="none"/><path d="M0 72 C50 68 104 67 150 69" stroke="${GROOVE}" stroke-width="2.4" fill="none"/>`;
  if (d.form) s += drawn(d.form);
  else {
    // Spray and motes only: the plume off the runners, as tall as the trail throws it, and its sparks.
    const spray = d.tint ? `#${new Color('#ffffff').lerp(new Color(d.tint), d.tintK).getHexString()}` : '#ffffff';
    const k = Math.min(1.5, d.plume ?? 1);
    for (const [x, y, r] of [[102, 52, 9], [86, 45, 12], [66, 42, 12], [46, 45, 10], [29, 50, 7]] as const) s += `<circle cx="${x}" cy="${f(56 - (56 - y) * k)}" r="${f(r * (0.8 + 0.2 * k))}" fill="${spray}"/>`;
    if (d.mote) for (const [x, y, r] of [[96, 26, 3], [80, 15, 2.6], [62, 22, 3.2], [44, 12, 2.4], [28, 28, 2.8], [12, 18, 2.2]] as const) s += `<circle cx="${x}" cy="${y}" r="${r * 2.2}" fill="${d.mote}" opacity="0.28"/><circle cx="${x}" cy="${y}" r="${r}" fill="${d.mote}"/>`;
  }
  s += `<path d="M112 60 h28 c4 0 6 -5 4 -9" stroke="${V}" stroke-width="3.2" fill="none" stroke-linecap="round"/><rect x="114" y="49" width="24" height="6.5" rx="2.4" fill="#B07840"/>`;
  return `<svg viewBox="0 5 150 62" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${s}</svg>`;
}
