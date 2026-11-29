// Round 10 (the cg lane): the UI's part of the ads. The rules for when an ad is asked for are src/platform/ads.ts.
//
// - The wait (adWait): from the moment an ad is asked for until it ends, the game takes no input
//   (https://docs.crazygames.com/requirements/ads/: "Keep the UI blocked until an adFinished or adError event fires").
//   The overlay's root goes inert (no clicks, no focus), a capture listener on the window swallows every key press
//   before the game's own handlers see it (a release still reaches them, so no key is left held), and a layer over
//   everything takes the pointer. After a short beat a pill says the ad is loading, with the boot screen's runner as
//   its bar; it steps aside once the ad plays over it.
// - The offer's tag (adTag): the "Ad" beside the video glyph on Double Gifts and Revive.
// - The notice (adNote): one quiet line in the results' row where an offer would have been, when an ad blocker is on.
//   Never a popup, and nothing is taken away for it.

import { h } from './dom';
import { tr } from './deck/platform';
import './adui.css';

/** Before this, an answer that comes at once (no ad right now) shows nothing at all. */
const PILL_DELAY_MS = 300;

let layer: HTMLElement | null = null;
let pillTimer = 0;
let on = false;
const wasInert = new Map<HTMLElement, boolean>();

function swallow(e: KeyboardEvent): void {
  e.preventDefault();
  e.stopPropagation();
}

function build(): HTMLElement {
  const pill = h('div', 'gs-adwait-pill', h('span', 'gs-adwait-t', tr('platform.wait')), h('span', 'gs-adwait-bar', h('i', '')));
  pill.setAttribute('role', 'status');
  pill.setAttribute('aria-live', 'polite');
  const el = h('div', 'gs-adwait', pill);
  el.hidden = true;
  document.body.append(el);
  return el;
}

/** The UI blocked (true) or free again (false). Safe to call twice either way. */
export function adWait(busy: boolean): void {
  if (typeof document === 'undefined' || busy === on) return;
  on = busy;
  layer ??= build();
  window.clearTimeout(pillTimer);
  if (busy) {
    for (const r of Array.from(document.querySelectorAll<HTMLElement>('.gs-ui'))) {
      wasInert.set(r, r.inert);
      r.inert = true;
    }
    window.addEventListener('keydown', swallow, { capture: true });
    layer.hidden = false;
    layer.classList.remove('is-talking', 'is-playing');
    pillTimer = window.setTimeout(() => layer?.classList.add('is-talking'), PILL_DELAY_MS);
  } else {
    for (const [r, was] of wasInert) r.inert = was;
    wasInert.clear();
    window.removeEventListener('keydown', swallow, { capture: true });
    layer.hidden = true;
    layer.classList.remove('is-talking', 'is-playing');
  }
}

/** The ad itself is on screen: the pill steps aside (the block stays until the ad ends). */
export function adWaitPlaying(playing: boolean): void {
  layer?.classList.toggle('is-playing', on && playing);
}

/** The "Ad" tag an offer's words start with. */
export function adTag(): HTMLElement {
  return h('span', 'gs9-ad-tag', tr('platform.offer.tag'));
}

/** The line that stands where an offer would have been, with an ad blocker on. */
export function adNote(): HTMLElement {
  const p = h('p', 'gs9-ad-note', tr('platform.note.adblock'));
  p.setAttribute('role', 'note');
  return p;
}
