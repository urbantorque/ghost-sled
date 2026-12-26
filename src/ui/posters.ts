import './posters.css';
import { biomeArt } from './art';
import type { MountainCard } from './contract';
import { h } from './dom';
import { posterUrl } from './posterpics';

// Posters (DECISIONS 504): a room leads with a picture of the mountain it is about, its heading and one line set on it,
// and its one action. The picture (posterpics.ts) is fetched as a room that shows one opens; the card art stands under
// each until it is in, or without it.

export interface PosterOpts {
  look: MountainCard['biome'];
  head: string;
  line: Node | string | null;
  act: HTMLElement | null;
  /** Stands at the picture's far side (a rider's face). */
  extra?: HTMLElement | null;
  cls?: string;
}

export function poster(o: PosterOpts): HTMLElement {
  const pic = h('span', 'gs9-poster-pic');
  pic.setAttribute('aria-hidden', 'true');
  pic.innerHTML = biomeArt(o.look);
  const url = posterUrl(o.look);
  if (url) {
    const img = h('img', 'is-loading');
    img.alt = '';
    img.width = 960;
    img.height = 540;
    img.decoding = 'async';
    img.draggable = false;
    img.addEventListener('load', () => img.classList.remove('is-loading'), { once: true });
    img.addEventListener('error', () => img.remove(), { once: true });
    img.src = url;
    pic.append(img);
  }
  return h('section', `gs9-poster${o.cls ? ` ${o.cls}` : ''}`, pic, o.extra ?? null, h('div', 'gs9-poster-t', h('h3', 'gs9-poster-h', o.head), o.line ? h('p', 'gs9-poster-p', o.line) : null), o.act);
}
