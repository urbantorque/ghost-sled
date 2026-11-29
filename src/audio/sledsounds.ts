// The garage's sled sounds (round 6): what the runners sound like under you. Cosmetic only: a sound changes the
// timbre of your own runners, landings and carves, never a cue that tells you something (a telegraph, a fuse,
// a perfect-landing ring), and never anything a ghost makes. The shop sells them for gifts; 'runners' is the
// one every rider starts with.

import { itemLine, itemName } from '../ui/deck/garage';

export type SledSoundId = 'runners' | 'bells' | 'timber' | 'glass' | 'lantern';

export interface SledSoundDef {
  id: SledSoundId;
  name: string;
  /** One line for the shop. */
  blurb: string;
  /** Gifts; 0 for the one you start with. */
  price: number;
}

export const SLED_SOUNDS: readonly SledSoundDef[] = [
  { id: 'runners', name: itemName('sound', 'runners'), blurb: itemLine('sound', 'runners'), price: 0 },
  { id: 'bells', name: itemName('sound', 'bells'), blurb: itemLine('sound', 'bells'), price: 140 },
  { id: 'timber', name: itemName('sound', 'timber'), blurb: itemLine('sound', 'timber'), price: 120 },
  { id: 'glass', name: itemName('sound', 'glass'), blurb: itemLine('sound', 'glass'), price: 180 },
  { id: 'lantern', name: itemName('sound', 'lantern'), blurb: itemLine('sound', 'lantern'), price: 220 },
];

export function isSledSound(v: unknown): v is SledSoundId {
  return typeof v === 'string' && SLED_SOUNDS.some((s) => s.id === v);
}
