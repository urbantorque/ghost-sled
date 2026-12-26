// Each sled's parts (round 9, G2; DECISIONS 519): five a sled, each a look built where the chase lens sees it (its tail, its
// runners' tails, the sides past the rider's hips, a post over the stern). They go on by themselves as you ride that sled:
// the stage lines a run crossed on it are counted, a finish is three, and TRACK_LINES says when each part is there. (They
// were opened by riding and then bought: a second price on a thing already earned, on the shelves the second independent
// review closed. A save that bought ahead keeps what it fitted.) Keyed on the save like a finish: nothing here reaches the
// sim, the bot or a sled's handling (tests/garage.test.ts), and the lines are credited by the game layer after a run has
// settled. A sled itself is never sold: it is won from the rider who rides it (gates.ts).
//
// Pure data and save logic: no DOM, render or audio imports.

import type { SaveData } from './save';

import { sledMove, sledName } from '../ui/deck/names';

/** Stage lines ridden on a sled that open each tier: one, three, six, ten and fifteen finishes' worth. */
export const TRACK_LINES = [3, 9, 18, 30, 45] as const;
export interface SledShop {
  /** sim/sleds.ts index. */
  index: number;
  key: string;
  name: string;
  /** The sled's own move (sim/tricks.ts SIGNATURE), named on its card with how to do it. */
  signature: string;
}

export const SLED_SHOP: readonly SledShop[] = [
  {
    index: 0,
    key: 'flyer',
    name: sledName('flyer'),
    signature: sledMove('flyer'),
  },
  {
    index: 1,
    key: 'whirl',
    name: sledName('whirl'),
    signature: sledMove('whirl'),
  },
  {
    index: 2,
    key: 'lodge',
    name: sledName('lodge'),
    signature: sledMove('lodge'),
  },
  {
    index: 3,
    key: 'comet',
    name: sledName('comet'),
    signature: sledMove('comet'),
  },
  {
    index: 4,
    key: 'wisp',
    name: sledName('wisp'),
    signature: sledMove('wisp'),
  },
  {
    index: 5,
    key: 'crumpet',
    name: sledName('crumpet'),
    signature: sledMove('crumpet'),
  },
];

export function sledShop(index: number): SledShop {
  return SLED_SHOP[index] ?? SLED_SHOP[0];
}

/** A sled's track as the save keeps it: the stage lines ridden on it and the tiers fitted (0 to 5, in order). */
export interface TrackSave {
  lines: number;
  fitted: number;
}

/** The tracks as a save holds them: known sleds only, whole numbers, fitted 0 to 5; null when none holds anything. */
export function readTracks(v: unknown): Record<string, TrackSave> | null {
  if (!v || typeof v !== 'object') return null;
  const out: Record<string, TrackSave> = {};
  for (const s of SLED_SHOP) {
    const t = (v as Record<string, unknown>)[s.key] as Partial<TrackSave> | undefined;
    if (!t || typeof t !== 'object') continue;
    const lines = Number.isFinite(t.lines) ? Math.max(0, Math.min(1e6, Math.floor(t.lines as number))) : 0;
    const fitted = Number.isFinite(t.fitted) ? Math.max(0, Math.min(5, Math.floor(t.fitted as number))) : 0;
    if (lines > 0 || fitted > 0) out[s.key] = { lines, fitted };
  }
  return Object.keys(out).length ? out : null;
}

export function trackOf(d: Pick<SaveData, 'tracks'>, sled: number): TrackSave {
  const t = d.tracks?.[sledShop(sled).key];
  return { lines: t?.lines ?? 0, fitted: t?.fitted ?? 0 };
}

function writeTrack(d: SaveData, sled: number, t: TrackSave): void {
  const key = sledShop(sled).key;
  const all = { ...(d.tracks ?? {}) };
  if (t.lines > 0 || t.fitted > 0) all[key] = t;
  else delete all[key];
  if (Object.keys(all).length) d.tracks = all;
  else delete d.tracks;
}

/** Credits a run's stage lines (0 to 3) to the sled it rode. The game layer calls it once a run has settled. */
export function creditLines(d: SaveData, sled: number, lines: number): void {
  const n = Math.max(0, Math.min(3, Math.floor(lines)));
  if (n <= 0 || !d.ownedSleds.includes(sled)) return;
  const t = trackOf(d, sled);
  writeTrack(d, sled, { lines: t.lines + n, fitted: t.fitted });
}

/** The tiers fitted on a sled, as render wants them (meshes.ts sledGeometryFor). */
export function tiersOn(d: Pick<SaveData, 'tracks'>, sled: number): number {
  const t = trackOf(d, sled);
  return Math.max(t.fitted, TRACK_LINES.filter((n) => t.lines >= n).length);
}
