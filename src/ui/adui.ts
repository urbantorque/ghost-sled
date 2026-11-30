// Round 10 (the cg lane): the UI's part of the ads. The rules for when an ad is asked for are src/platform/ads.ts.
//
// - The wait (adWait): from the moment an ad is asked for until it ends, the game takes no input
//   (https://docs.crazygames.com/requirements/ads/: "Keep the UI blocked until an adFinished or adError event fires").
//   The overlay's root goes inert (no clicks, no focus), a capture listener on the window swallows every key press
//   before the game's own handlers see it (a release still reaches them, so no key is left held), and a layer over
//   everything takes the pointer. After a short beat a pill says the ad is loading, with the boot screen's runner as
//   its bar, unless a pressed offer already says "Loading…" (a rewarded ad: the pill would cover the results' row); it
//   steps aside once the ad plays over it.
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
/** The control that had focus as the wait began: inert drops focus to the page, where the next Space would be the
 *  game's Run Again, so it goes back when the wait ends (round 9's rule for a pressed offer: results.ts). */
let refocus: HTMLElement | null = null;

function swallow(e: KeyboardEvent): void {
  e.preventDefault();
  e.stopPropagation();
}

function build(): HTMLElement {
  // (The words are set as the pill shows, so a screen reader hears them: the live region is there, empty, before.)
  const pill = h('div', 'gs-adwait-pill', h('span', 'gs-adwait-t'), h('span', 'gs-adwait-bar', h('i', '')));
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
    const a = document.activeElement;
    refocus = a instanceof HTMLElement && a !== document.body ? a : null;
    for (const r of Array.from(document.querySelectorAll<HTMLElement>('.gs-ui'))) {
      wasInert.set(r, r.inert);
      r.inert = true;
    }
    window.addEventListener('keydown', swallow, { capture: true });
    layer.hidden = false;
    layer.classList.remove('is-talking', 'is-playing');
    pillTimer = window.setTimeout(() => {
      // (Round 10, the main lane, DECISIONS 429: the words go to a screen reader whether or not the pill shows, the
      // pressed offer's own "Loading…" being under the inert root; the pill is unseen at opacity 0, not hidden.)
      const t = layer?.querySelector('.gs-adwait-t');
      if (t) t.textContent = tr('platform.wait');
      // (A pressed offer already says "Loading…" where the player looked: the pill would only cover the results' row.
      // It shows for the midgame, whose results have gone.)
      // (checkVisibility is Safari 17.4's, Chrome 105's: before them a pressed offer counts as shown, as hint.ts reads it.)
      if (Array.from(document.querySelectorAll<HTMLElement>('[aria-busy="true"]')).some((e) => e.checkVisibility?.() ?? true)) return;
      layer?.classList.add('is-talking');
    }, PILL_DELAY_MS);
  } else {
    for (const [r, was] of wasInert) r.inert = was;
    wasInert.clear();
    window.removeEventListener('keydown', swallow, { capture: true });
    layer.hidden = true;
    layer.classList.remove('is-talking', 'is-playing');
    const t = layer.querySelector('.gs-adwait-t');
    if (t) t.textContent = '';
    const back = refocus;
    refocus = null;
    // (Only to a control still on screen: after a midgame the results have gone and the run has begun.)
    const idle = document.activeElement === null || document.activeElement === document.body;
    if (back?.isConnected && idle && (back.checkVisibility?.() ?? back.getClientRects().length > 0) && !back.closest('[inert]')) back.focus({ preventScroll: true });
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
