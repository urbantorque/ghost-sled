import { FEEL_SWITCHES, type FeelConfig, type FeelName } from '../sim/feel';
import { SAVE_KEY } from './save';

// Round 12, milestone 0 (notes/r12-f0.md, notes/r12-feel-route.md): the owner's feel build. On the dev server only,
// `?debug&feel=airBoost,softCap` rides those handling candidates (src/sim/feel.ts) on every run the player rides, a
// Trial's included, and `feel=all` rides them all; `feel=off` rides today's with the same guard and tag, so a route's
// first ride and its candidates differ only by the switch. The title's demo and the field's ghosts ride today's handling.
// Two input switches ride with them: `quickKeys` (the keys reach full lock on the sixth sample, not the twelfth) and
// `sens=1.5` (the mouse and a touch drag reach full lock in two thirds of the travel). app.ts reads this behind
// `import.meta.env.DEV`, so a release compiles it away and no switch can be turned on there.
//
// A page with `feel=` never writes the save's key to the browser: a fixture that loaded (`&save=<fixture>`, devsave.ts)
// already holds the save in the page; with none loaded (none asked, or a name the page doesn't carry) feelStorage holds
// it (feelSave says which). A best, a Daily or a Cup result and a medal set there stay in the page and are gone on its
// next load. The album's frames (IndexedDB, outside the save) are not kept either (app.ts keepShots). A run with a
// candidate on leaves no record behind: its best keeps no ghost and its stickers no frame, and the challenge and reel
// links are not made (app.ts), since a record carries no candidate and would replay on today's handling.
//
// Pure apart from feelStorage and feelTag: no render or audio imports.

/** What `feel=` asked for: the sim's candidates, the input switches, and the names the tag shows. */
export interface FeelSwitches {
  /** Asked at all (`feel=` present, `off` included): the guard and the tag are up. */
  on: boolean;
  /** The sim's candidates, or null for none. */
  sim: FeelConfig | null;
  quickKeys: boolean;
  /** The mouse's and a touch's sensitivity (1 today). */
  sens: number;
  /** The switches on, as named in the URL. */
  names: string[];
  /** The fixture that loaded (feelSave, from devsave.ts useFixture's answer): the tag names a fixture only then. */
  fixture: string | null;
}

/** `feel=all`: every candidate but the alternatives (lowDrift, whose place flatDrift takes) and the sensitivity. */
export const FEEL_ALL: readonly (FeelName | 'quickKeys')[] = ['airBoost', 'flatDrift', 'quietTuck', 'softCap', 'quickUp', 'jumpBuffer', 'quickKeys'];

/** Reads `feel=` (and `sens=`). Unknown names are ignored, and said once in the console's info line. */
export function feelSwitches(feel: string | null, sens: string | null = null): FeelSwitches {
  const out: FeelSwitches = { on: feel !== null, sim: null, quickKeys: false, sens: 1, names: [], fixture: null };
  if (feel === null) return out;
  const want = new Set<FeelName | 'quickKeys'>();
  const unknown: string[] = [];
  for (const raw of feel.split(',')) {
    const k = raw.trim().toLowerCase();
    if (!k || k === 'off' || k === 'none') continue;
    // (Matched here, not in a table built at load: nothing of this file runs at a release's load.)
    const name = [...FEEL_SWITCHES, 'quickKeys' as const].find((n) => n.toLowerCase() === k);
    if (k === 'all') FEEL_ALL.forEach((n) => want.add(n));
    else if (name) want.add(name);
    else unknown.push(raw);
  }
  const sim: FeelConfig = {};
  for (const n of FEEL_SWITCHES) if (want.has(n)) sim[n] = true;
  out.sim = Object.keys(sim).length ? sim : null;
  out.quickKeys = want.has('quickKeys');
  const s = Number(sens);
  if (sens !== null && Number.isFinite(s) && s >= 0.5 && s <= 3) out.sens = s;
  out.names = [...FEEL_SWITCHES, 'quickKeys'].filter((n) => want.has(n as FeelName));
  if (out.sens !== 1) out.names.push(`sens ${out.sens}`);
  if (unknown.length) console.info(`[feel] not a switch: ${unknown.join(', ')} (src/sim/feel.ts FEEL_SWITCHES, quickKeys)`);
  return out;
}

interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem?(k: string): void;
}

/** What a page with `feel=` does about the save, given the fixture that loaded (devsave.ts useFixture's answer: its name,
 *  or null when none was asked or the page carries no fixture of that name): hold the save with feelStorage whenever
 *  feel is on and no fixture holds it already, and name on the tag only a fixture that loaded. Without `feel=` it does
 *  nothing (round 9's fixture switch alone is as it was). */
export function feelSave(f: FeelSwitches | null, loaded: string | null): { hold: boolean; fixture: string | null } {
  if (!f?.on) return { hold: false, fixture: null };
  return { hold: loaded === null, fixture: loaded };
}

/** Holds the save's key in the page from here on: every write to it stays in this page, and every other key goes through
 *  untouched (as devsave.ts fixtureStorage does for a fixture). What it holds is what `storage` gave for the key when this
 *  was called, at the game's start: on the dev server that is the page's localStorage, read before the platform's own
 *  store is ready (platform.init: the CrazyGames SDK keeps its save elsewhere, in its own data), so not necessarily the
 *  save the game would have loaded, and often nothing at all (the game then starts a new save, in the page). */
export function feelStorage(storage: Store): void {
  let held = storage.getItem(SAVE_KEY);
  const get = storage.getItem.bind(storage);
  const set = storage.setItem.bind(storage);
  const remove = storage.removeItem?.bind(storage);
  storage.getItem = (k) => (k === SAVE_KEY ? held : get(k));
  storage.setItem = (k, v) => (k === SAVE_KEY ? void (held = v) : set(k, v));
  if (remove) storage.removeItem = (k) => (k === SAVE_KEY ? void (held = null) : remove(k));
}

/** The tag's words: which switches are on, and that nothing is kept. */
export function feelTagText(f: FeelSwitches, fixture: string | null): string {
  const what = f.names.length ? f.names.join(' + ') : 'today';
  return `feel: ${what} · ${fixture ? `save ${fixture}` : 'save held'} · not kept`;
}

/** A small tag in the bottom left corner, as the `?fps` readout is drawn in the bottom right. Never takes a press. */
export function feelTag(f: FeelSwitches, fixture: string | null): HTMLElement {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;color:#F5F3FF;font:700 12px/1 ui-monospace,monospace;background:rgba(18,25,51,.7);padding:4px 6px;border-radius:6px;pointer-events:none;max-width:calc(100vw - 16px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
  el.textContent = feelTagText(f, fixture);
  document.body.appendChild(el);
  return el;
}
