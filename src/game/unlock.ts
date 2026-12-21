import { MOUNTAINS, type MountainDef } from '../sim/mountains';

// What opens the next mountain (the greenlight review, 21 December 2026). The rule a player reads is one sentence:
// finish a mountain and the next one opens. Until then only ghosts beaten opened one, so a first-timer could ride
// five minutes, cross the line last and be told "0 of 4": the run they most needed to count counted for nothing.
//
// Ghosts beaten still open mountains as they did, unsaid: a rider who falls out before every line gets on, and no
// save opens anything later than it used to. The ladder only climbs, so a finish is kept as the mark it reached on it
// (`opened`), and everything that asks "is it open?" compares one figure, unlockMark, with a mountain's unlockGhosts.
//
// Pure: no DOM, render or audio imports.

/** The mountains in the order they open, gentlest first. The finale opens by its own rule (twelve.ts). */
export const UNLOCK_ORDER: readonly MountainDef[] = MOUNTAINS.filter((m) => !m.finale).sort((a, b) => a.unlockGhosts - b.unlockGhosts);

/** What the ladder reads of a save. */
export interface UnlockSave {
  ghostsPassed: number;
  opened?: number;
}

/** How far up the ladder a save stands: its ghosts beaten, or the mark its finishes reached, whichever is higher. */
export const unlockMark = (d: UnlockSave): number => Math.max(d.ghostsPassed, d.opened ?? 0);

/** The mountain whose finish opens `m`, or null for the first and the finale. */
export function openerOf(m: Pick<MountainDef, 'id'>): MountainDef | null {
  const i = UNLOCK_ORDER.findIndex((x) => x.id === m.id);
  return i > 0 ? UNLOCK_ORDER[i - 1] : null;
}

/** The next mountain to open and the one to finish for it, or null once every one is open. */
export function nextMountain(d: UnlockSave): { mountain: MountainDef; from: MountainDef } | null {
  const mark = unlockMark(d);
  const i = UNLOCK_ORDER.findIndex((x) => x.unlockGhosts > mark);
  return i > 0 ? { mountain: UNLOCK_ORDER[i], from: UNLOCK_ORDER[i - 1] } : null;
}

/** A finish on `id` (a mountain's own key: a Daily's, a Trial's or a mirror's opens nothing) opens the next one. */
export function openByFinish(d: UnlockSave, id: string): void {
  const next = UNLOCK_ORDER.find((x) => openerOf(x)?.id === id);
  if (next && unlockMark(d) < next.unlockGhosts) d.opened = next.unlockGhosts;
}
