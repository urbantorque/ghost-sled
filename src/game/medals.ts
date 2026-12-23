import { MOUNTAINS } from '../sim/mountains';
import { PAGES, pageAt, pageCost, xpToPage } from './almanac';
import { medalsHeld } from './ladder';
import type { SaveData } from './save';

// The one ladder (DECISIONS 512, after the independent review: levels, goals, medals, The Twelve, gifts, the Cup, the
// Trials and the Long Night were eight answers to "what is next?"). A player reads two sentences:
//
//   Finish for bronze; silver and gold are times to beat.
//   Every medal counts toward the next thing you open.
//
// A medal counts what it is worth: bronze 1, silver 2, gold 3. Each mountain holds four (its three stages and the whole
// run), a rider of The Twelve beaten is a gold, and so is the last race; today's race gives its own each day, so the
// ladder never runs dry. What they open is the track the levels had (almanac.ts ALMANAC), and nothing a save has opened
// is taken back: a save from before starts on the step it stood on (RankSave.carry), and its next medal moves it.
//
// Pure: no DOM, render or audio imports.

/** What a rider of The Twelve, or the last race, is worth. */
export const DUEL_MEDAL = 3;

/** Medals to open step n of the track (1-based). */
export function stepCost(n: number): number {
  return n <= 2 ? 1 : n <= 30 ? 2 : 4;
}

/** Medals from nothing to the end of step n. */
export function medalsToStep(n: number): number {
  let m = 0;
  for (let i = 1; i <= Math.min(n, PAGES); i++) m += stepCost(i);
  return m;
}

/** Your medals on a mountain: a finish is at least a bronze (a save from before the rule may hold none for one). */
export function heldOn(d: Pick<SaveData, 'climb' | 'best'>, key: string): { stages: number[]; run: number } {
  const held = medalsHeld(d.climb?.[key]);
  return { stages: held.stages, run: Math.max(held.run, (d.best[key]?.time ?? 0) > 0 ? 1 : 0) };
}

/** What a mountain's medals are worth (0 to 12). */
export function worthOn(d: Pick<SaveData, 'climb' | 'best'>, key: string): number {
  const h = heldOn(d, key);
  return h.stages.reduce((a, b) => a + b, h.run);
}

/** Every medal a save holds for good: the mountains' and The Twelve's. (Today's race's are counted as they come,
 *  RankSave.day.) */
export function medalWorth(d: Pick<SaveData, 'climb' | 'best' | 'twelve'>): number {
  const twelve = (d.twelve?.beaten.length ?? 0) + (d.twelve?.crowned ? 1 : 0);
  return MOUNTAINS.reduce((a, m) => a + worthOn(d, m.id), 0) + twelve * DUEL_MEDAL;
}

/** Where a count of medals stands on the track, as the track's own measure (almanac.ts pageAt reads it back). */
export function trackAt(medals: number): number {
  let left = Math.max(0, Math.floor(medals));
  for (let n = 1; n <= PAGES; n++) {
    const c = stepCost(n);
    if (left < c) return xpToPage(n - 1) + Math.ceil((left / c) * pageCost(n));
    left -= c;
  }
  return xpToPage(PAGES);
}

/** The medals a place on the track is worth: trackAt's other way. */
export function medalsAt(track: number): number {
  const at = pageAt(track);
  if (at.page >= PAGES) return medalsToStep(PAGES);
  return medalsToStep(at.page) + Math.floor((at.into / pageCost(at.page + 1)) * stepCost(at.page + 1) + 1e-9);
}

/** Medals still to win for the next step (0 at the end of the track). */
export function medalsToNext(track: number): number {
  const at = pageAt(track);
  return at.page >= PAGES ? 0 : medalsToStep(at.page + 1) - medalsAt(track);
}
