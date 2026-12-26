import { MOUNTAINS, type MountainDef } from '../sim/mountains';

// What opens the next mountain (DECISIONS 517). The rule a player reads is one sentence: beat the rider who guards a
// mountain and the next one opens (gates.ts). Until then any finish did it, so a sled nobody steered opened a mountain.
//
// The ladder only climbs, so what is open is kept as the mark it reached on it (`opened`), and everything that asks "is
// it open?" compares one figure, unlockMark, with a mountain's unlockGhosts. A save from before the gates is read by its
// own rule (ghosts beaten, or a finish) once, as it loads, and keeps everything that had opened (toGates).
//
// Pure: no DOM, render or audio imports.

/** The mountains in the order they open, gentlest first. The finale opens by its own rule (twelve.ts). */
export const UNLOCK_ORDER: readonly MountainDef[] = MOUNTAINS.filter((m) => !m.finale).sort((a, b) => a.unlockGhosts - b.unlockGhosts);

/** What the ladder reads of a save. */
export interface UnlockSave {
  ghostsPassed: number;
  opened?: number;
  /** The save opens mountains by their gates; absent on one from before them. */
  gates?: 1;
}

/** How far up the ladder a save stands: the mark its gates reached, or on a save from before them its ghosts beaten or its
 *  finishes, whichever is higher. */
export const unlockMark = (d: UnlockSave): number => (d.gates ? (d.opened ?? 0) : Math.max(d.ghostsPassed, d.opened ?? 0));

/** The mountain that opens `m`, or null for the first and the finale. */
export function openerOf(m: Pick<MountainDef, 'id'>): MountainDef | null {
  const i = UNLOCK_ORDER.findIndex((x) => x.id === m.id);
  return i > 0 ? UNLOCK_ORDER[i - 1] : null;
}

/** The mountain `id` opens, or null at the end of the way. */
export function opensNext(id: string): MountainDef | null {
  return UNLOCK_ORDER.find((x) => openerOf(x)?.id === id) ?? null;
}

/** Where a visit starts: the mountain last picked, or the one its guard has since opened and nobody has ridden. (Beat Bram, close
 *  the page, and the next visit opened on Pinecrest again; DECISIONS 534.) */
export function startsAt(d: UnlockSave & { best: Record<string, unknown> }, picked: string): string {
  const next = opensNext(picked);
  return next && unlockMark(d) >= next.unlockGhosts && !d.best[next.id] ? next.id : picked;
}

/** The next mountain to open and the one whose guard to beat for it, or null once every one is open. */
export function nextMountain(d: UnlockSave): { mountain: MountainDef; from: MountainDef } | null {
  const mark = unlockMark(d);
  const i = UNLOCK_ORDER.findIndex((x) => x.unlockGhosts > mark);
  return i > 0 ? { mountain: UNLOCK_ORDER[i], from: UNLOCK_ORDER[i - 1] } : null;
}

/** The guard of `id` is beaten: the next mountain opens. */
export function openGate(d: UnlockSave, id: string): void {
  const next = opensNext(id);
  if (next && unlockMark(d) < next.unlockGhosts) d.opened = next.unlockGhosts;
}

/** A save from before the gates, read by its own rule once: everything it had open stays open. */
export function toGates(d: UnlockSave): void {
  if (d.gates) return;
  const mark = unlockMark(d);
  if (mark > 0) d.opened = mark;
  d.gates = 1;
}
