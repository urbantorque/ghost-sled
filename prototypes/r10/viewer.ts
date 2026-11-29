// Round 10, the sketch lane: the owner's viewer. Pick a size (CrazyGames' four at DPR 1 and our two) and an input, then
// a state; it opens beside the list at its real size, scaled to fit. The hash keeps the pick (#s=<state>&z=<size>&i=<input>),
// so a link opens the same frame.
import { h } from './kit';

export const SIZES = [
  { id: '1280', w: 1280, h: 720, label: '1280 × 720', input: 'keys' },
  { id: '907', w: 907, h: 510, label: '907 × 510', input: 'keys' },
  { id: '800', w: 800, h: 450, label: '800 × 450', input: 'touch' },
  { id: '1080', w: 1080, h: 607, label: '1080 × 607', input: 'touch' },
  { id: '1920', w: 1920, h: 1080, label: '1920 × 1080', input: 'keys' },
  { id: 'phone', w: 390, h: 844, label: '390 × 844', input: 'touch' },
] as const;

export type SizeId = (typeof SIZES)[number]['id'];

export interface Item {
  id: string;
  label: string;
  says: string;
  /** The screen's URL relative to the page (screen.html?...). */
  url: string;
}

export function mountViewer(host: HTMLElement, groups: Array<{ name: string; items: Item[] }>): void {
  const hash = new URLSearchParams(location.hash.slice(1));
  let size: SizeId = (SIZES.find((s) => s.id === hash.get('z'))?.id ?? '1280') as SizeId;
  let inp: string | null = hash.get('i');
  let cur: Item = groups.flatMap((g) => g.items).find((i) => i.id === hash.get('s')) ?? groups[0].items[0];

  const sizeBar = h('div', 'v-seg');
  sizeBar.setAttribute('role', 'group');
  sizeBar.setAttribute('aria-label', 'Screen size');
  const inBar = h('div', 'v-seg');
  inBar.setAttribute('role', 'group');
  inBar.setAttribute('aria-label', 'Input');
  const list = h('nav', 'v-list');
  list.setAttribute('aria-label', 'States');
  const frame = h('iframe', 'v-frame');
  frame.title = 'The picked state at its size';
  const cap = h('p', 'v-cap');
  cap.setAttribute('aria-live', 'polite');
  const stage = h('div', 'v-stage', frame);

  const segBtn = (bar: HTMLElement, label: string, on: boolean, click: () => void): void => {
    const b = h('button', 'v-btn', label);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(on));
    b.addEventListener('click', click);
    bar.append(b);
  };
  const drawBars = (): void => {
    sizeBar.replaceChildren();
    for (const s of SIZES)
      segBtn(sizeBar, s.label, s.id === size, () => {
        size = s.id;
        show();
      });
    inBar.replaceChildren();
    const def = SIZES.find((s) => s.id === size)!.input;
    for (const i of ['keys', 'touch', 'pad'])
      segBtn(inBar, i === 'keys' ? 'Keys' : i === 'touch' ? 'Touch' : 'Pad', (inp ?? def) === i, () => {
        inp = i === def ? null : i;
        show();
      });
  };
  const items: HTMLButtonElement[] = [];
  for (const g of groups) {
    list.append(h('h2', 'v-h', g.name));
    const ul = h('div', 'v-items');
    for (const it of g.items) {
      const b = h('button', 'v-item', h('span', 'v-item-t', it.label), h('span', 'v-item-s', it.says));
      b.type = 'button';
      b.dataset.id = it.id;
      b.addEventListener('click', () => {
        cur = it;
        show();
      });
      items.push(b);
      ul.append(b);
    }
    list.append(ul);
  }

  const fit = (): void => {
    const s = SIZES.find((x) => x.id === size)!;
    const box = stage.getBoundingClientRect();
    const k = Math.min(1, (box.width - 2) / s.w, (Math.max(320, innerHeight - box.top - 24)) / s.h);
    frame.style.width = `${s.w}px`;
    frame.style.height = `${s.h}px`;
    frame.style.transform = `scale(${k.toFixed(4)})`;
    stage.style.height = `${Math.ceil(s.h * k)}px`;
  };
  const show = (): void => {
    const s = SIZES.find((x) => x.id === size)!;
    const i = inp ?? s.input;
    drawBars();
    for (const b of items) b.setAttribute('aria-current', String(b.dataset.id === cur.id));
    const url = `${cur.url}${cur.url.includes('?') ? '&' : '?'}input=${i}`;
    if (frame.getAttribute('src') !== url) frame.src = url;
    fit();
    cap.replaceChildren(`${cur.label}, ${s.label}, ${i}. `, Object.assign(h('a', null, 'Open on its own'), { href: url, target: '_blank', rel: 'noopener' }));
    history.replaceState(null, '', `#s=${cur.id}&z=${size}${inp ? `&i=${inp}` : ''}`);
  };
  addEventListener('resize', fit);
  host.append(h('div', 'v-wrap', list, h('div', 'v-main', h('div', 'v-bars', sizeBar, inBar), cap, stage)));
  show();
}
