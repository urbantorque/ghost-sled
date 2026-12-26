import type { SaveData } from './save';

// The Lantern Row (round 8): each named mountain's finish town has a row of eight lanterns, lit in order, that hang there
// at the finish and on the mountain's title shot for good. Gifts lit them until the garage's Lamps shelf closed
// (DECISIONS 519); the ones a save has lit stay lit. No lantern reaches the sim, a sled, a charge or a ghost.
//
// The lanterns are marigold, the lantern's and the gifts' colour role (ART.md section 1).
//
// Pure: no DOM, render or audio imports. (Round 10: each town's name is the names deck's.)

import { townName } from '../ui/deck/names';

export const LANTERN_TOWNS: readonly { mountain: string; town: string }[] = [
  { mountain: 'pinecrest', town: townName('pinecrest') },
  { mountain: 'frostfang', town: townName('frostfang') },
  { mountain: 'ember', town: townName('ember') },
  { mountain: 'sakura', town: townName('sakura') },
  { mountain: 'lanternfall', town: townName('lanternfall') },
];

/** Lanterns in each town's row. */
export const ROW_LENGTH = 8;

export function lanternId(mountain: string, i: number): string {
  return `${mountain}:${i}`;
}

/** Every lantern, town by town. */
export const LANTERNS: readonly { id: string; mountain: string; town: string; index: number }[] = LANTERN_TOWNS.flatMap((t) =>
  Array.from({ length: ROW_LENGTH }, (_, i) => ({ id: lanternId(t.mountain, i), mountain: t.mountain, town: t.town, index: i })),
);

/** The lanterns lit in a town, as a count (a row is lit in order). */
export function litIn(d: Pick<SaveData, 'lit'>, mountain: string): number {
  let n = 0;
  while (n < ROW_LENGTH && (d.lit ?? []).includes(lanternId(mountain, n))) n++;
  return n;
}

/** What each finish town hangs: its lanterns lit, by mountain id (the world's whole read of the row). */
export function litByTown(d: Pick<SaveData, 'lit'>): Record<string, number> {
  return Object.fromEntries(LANTERN_TOWNS.map((t) => [t.mountain, litIn(d, t.mountain)]));
}

/** A saved list read safely: known lanterns only, each once, and a row only as far as it is lit in order. */
export function readLit(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null;
  const set = new Set(v.filter((x): x is string => typeof x === 'string' && LANTERNS.some((l) => l.id === x)));
  const out: string[] = [];
  for (const t of LANTERN_TOWNS) for (let i = 0; i < ROW_LENGTH && set.has(lanternId(t.mountain, i)); i++) out.push(lanternId(t.mountain, i));
  return out.length ? out : null;
}
