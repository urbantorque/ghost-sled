// What the garage's UI is shown (the app builds it from the save: app.ts garageView) and what it asks for (GarageAct).
// Types only, so the app and the garage's own module (loaded on demand) share them without either pulling in the other.

/** What a rider wears or a sled carries: a shelf of the save's. */
export type GaragePieceShelf = 'sled' | 'hat' | 'scarf' | 'trail' | 'finish' | 'sound' | 'ornament';
/** The shelves that still sell (DECISIONS 519). */
export type GarageShelfKey = 'hat' | 'scarf' | 'trail';

export interface GarageItemView {
  /** The shelf it belongs to: Old Things holds pieces of every shelf. */
  shelf: Exclude<GaragePieceShelf, 'sled'>;
  id: string;
  name: string;
  /** What tells it apart, in a line. */
  blurb: string;
  price: number;
  /** Worn now; owned; for sale and affordable; for sale and short of gifts. */
  state: 'on' | 'owned' | 'buy' | 'short';
}

export interface GarageSledView {
  id: number;
  name: string;
  /** What it does, in a sentence. */
  does: string;
  /** Its own move's name. */
  move: string;
  state: 'on' | 'owned' | 'locked';
  /** Who it is won from, and on which mountain; null for the sled you start with. */
  from: { rider: string; on: string } | null;
  /** Your best time with it on `GarageView.on`, seconds, or null. */
  best: number | null;
}

export interface GarageView {
  wallet: number;
  /** The mountain the best times are of: the one the title has picked. */
  on: string;
  sleds: GarageSledView[];
  shelves: Record<GarageShelfKey, GarageItemView[]>;
  /** What the rider holds of the pieces the garage no longer sells. */
  old: GarageItemView[];
  /** Open at this piece (a sled just won). */
  focus?: { shelf: 'sled' | GarageShelfKey; id: string } | null;
}

export type GarageAct =
  | { kind: 'try'; shelf: GaragePieceShelf; id: string }
  | { kind: 'buy'; shelf: GarageShelfKey; id: string }
  | { kind: 'wear'; shelf: GaragePieceShelf; id: string }
  /** Takes an old piece off: its shelf's own free one goes back on. */
  | { kind: 'off'; shelf: GaragePieceShelf }
  | { kind: 'ride'; sled: number }
  | { kind: 'watch'; sled: number }
  /** The stand turned under a drag, by this many radians; `held` until it is let go. */
  | { kind: 'turn'; by: number; held: boolean }
  | { kind: 'close' };
