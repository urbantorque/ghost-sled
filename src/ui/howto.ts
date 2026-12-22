import type { HowToRow } from './contract';
import { h } from './dom';
import { glyphs, type Lesson, type Way } from './hint';
import { icon } from './icons';
import { th2, type HowToId } from './deck/howto';
import { tm } from './deck/mech';
import './howto.css';
import { CHARMS, charmFamily } from '../sim/charms';
import { drawGlyph, FAMILY_HEX } from '../render/charmglyphs';
import { charmName, charmWords } from './deck/names';

// Round 11 (teach1, T4: DECISIONS 435, notes/r11-teach0.md 7): the "How to ride" sheet's body, from the pause card and
// Settings (menus.ts opens it). One row a thing the save has been taught (game/teach.ts taughtRows), in the order the
// first runs teach them: its glyphs as the lesson or tip drew them, its name, and its words as they were taught. The
// keys', the pad's and the touch screen's glyphs and words are all in the row, and the UI's own mode shows one (the
// root's gs-touch-mode and gs-pad-mode, as the HUD's key caps are shown). (Round 11, the main lane at qa's merge,
// DECISIONS 444: a mouse player reads the mouse's, by gs-mouse-mode, as its lessons drew them. It read "Steer with A and
// D" with A and D caps after a lesson that said "Move to steer".)

const WAYS: readonly Way[] = ['keys', 'mouse', 'pad', 'touch'];

/** A row's lesson for its glyphs (hint.ts), or null for a glyph drawn here. */
const LESSON: Partial<Record<HowToRow, Lesson>> = { steer: 'steer', crouch: 'crouch', jump: 'jump', wall: 'wall', land: 'land', boost: 'boost', charm: 'charm', wake: 'draft', drift: 'drift', spin: 'spin', flip: 'flip', line: 'line', gift: 'gift' };

/** A row's words: one line for every way, or a line a way where the way changes them. */
export function words(row: HowToRow, w: Way): string {
  if (row === 'steer') return th2(`howto.steer.${w}` as HowToId);
  if (row === 'boost') return th2(w === 'touch' ? 'howto.boost.touch' : w === 'mouse' ? 'howto.boost.mouse' : 'howto.boost.keys');
  if (row === 'land' && w === 'mouse') return th2('howto.land.mouse');
  if (row === 'line' || row === 'gift') return tm(`sheet.${row}.line`);
  return th2(`howto.${row}.line` as HowToId);
}

/** The lantern's three cells, the first lit, as the HUD draws them. */
function cells(): HTMLElement {
  return h('span', 'gs-ht-cells', h('span', 'gs-ht-cell is-lit'), h('span', 'gs-ht-cell is-half'), h('span', 'gs-ht-cell'));
}

/** One row's glyphs in one way. */
function glyphsOf(row: HowToRow, w: Way): HTMLElement[] {
  if (row === 'lantern') return [cells()];
  if (row === 'saved') return [icon('lantern', 'gs-ht-lamp')];
  if (row === 'combo') return [h('span', 'gs-ht-chip', th2('howto.combo.chip'))];
  const l = LESSON[row];
  if (!l) return [];
  // (A touch lesson's glyph is its thumb's ring on the screen: here, the ring's own glyph.)
  if (w === 'touch' && (l === 'steer' || l === 'spin')) return [icon('drag', 'gs-ht-ring')];
  if (w === 'touch' && (l === 'crouch' || l === 'jump' || l === 'land' || l === 'flip' || l === 'drift')) return [icon('hold', 'gs-ht-ring')];
  if (w === 'touch' && l === 'boost') return [cells()];
  if (l === 'steer' && w === 'keys') return glyphs('spin', 'keys');
  return glyphs(l, w);
}

/** The sheet's list: a row for each thing taught. */
export function howToBody(rows: readonly HowToRow[], charms: readonly number[] = []): HTMLElement {
  const list = h('ul', 'gs9-list gs-ht-list');
  for (const row of rows) {
    const g = h('span', 'gs-ht-g');
    g.setAttribute('aria-hidden', 'true');
    const said = h('span', 'gs-ht-said');
    for (const w of WAYS) {
      g.append(h('span', `gs-ht-way is-${w}`, ...glyphsOf(row, w)));
      said.append(h('span', `gs-ht-way is-${w}`, words(row, w)));
    }
    const name = row === 'line' || row === 'gift' ? tm(`sheet.${row}.name`) : th2(`howto.${row}.head` as HowToId);
    list.append(h('li', 'gs-ht-row', g, h('span', 'gs-ht-t', h('span', 'gs-ht-name', name), said)));
  }
  if (charms.length === 0) return list;
  // Round 12 (q1): the charms held on this run, each as its gate's row drew it (its glyph on a disc of its family's
  // colour and shape) with its name and what it does: where a charm's take goes when the Voice has no room for it.
  const box = h('div', 'gs-ht-box', list);
  const held = h('ul', 'gs9-list gs-ht-list');
  for (const id of charms) {
    const c = CHARMS[id];
    if (!c) continue;
    const g = h('span', 'gs-ht-g', disc(id));
    g.setAttribute('aria-hidden', 'true');
    held.append(h('li', 'gs-ht-row', g, h('span', 'gs-ht-t', h('span', 'gs-ht-name', charmName(c.key)), h('span', 'gs-ht-said', charmWords(c.key, 'does')))));
  }
  box.append(h('h3', 'gs-ht-sub', th2('howto.charms.head')), held);
  return box;
}

/** Round 12 (q1): a charm's glyph in ink on a disc of its family's colour, shaped as its arch is (archtags.ts). */
function disc(id: number): HTMLElement {
  const fam = charmFamily(id);
  const d = h('span', `gs-ht-disc is-${fam}`);
  d.style.setProperty('--c', FAMILY_HEX[fam]);
  const cv = document.createElement('canvas');
  const px = 20;
  const k = Math.min(3, Math.max(1, Math.round(window.devicePixelRatio || 1)));
  cv.width = cv.height = px * k;
  const g = cv.getContext('2d');
  if (g) {
    g.scale(k, k);
    drawGlyph(g, id, px);
    // (White on clear, as the atlas draws it, then turned to ink.)
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#121933';
    g.fillRect(0, 0, px, px);
  }
  d.append(cv);
  return d;
}
