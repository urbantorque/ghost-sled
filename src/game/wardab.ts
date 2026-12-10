import { WARD_CURVE, WARD_SHORT_CURVE, type TimeChannel, type TimeKey } from './timescale';

// Round 12 (b1, DECISIONS 454): the ward's time, three ways, for the owner's ride of the merged build (F5). Today's ward
// ships: WARD_CURVE on both channels, so the whole world slows under the hands for half a second (round 6). F0 proposed a
// shorter one, and a ward on the render channel slows only the picture's own motion while the sled, the steering and the
// ghosts run on (the chase lens follows the sled at the feed's pace through it, camera.ts, so it does not trail the sled).
// Neither is a change the owner has ridden, so each is a switch on the dev server only: `?ward=short` or `?ward=render`
// (`debug` not needed; with or without the feel build's `feel=`), read in app.ts behind `import.meta.env.DEV`. A release
// takes today's curve and channel written out in app.ts, so nothing of this module is in its build. The sim is tick-exact
// under all three (only how much real time it is fed changes), so a record and every ghost are the same whichever is on.

export type WardPick = 'today' | 'short' | 'render';

/** The URL's `ward=` as a pick; anything else is today's. */
export function wardPickOf(q: string | null): WardPick {
  const k = (q ?? '').trim().toLowerCase();
  return k === 'short' ? 'short' : k === 'render' ? 'render' : 'today';
}

/** The ward's curve and the channel it plays on. */
export function wardTime(pick: WardPick): { keys: readonly TimeKey[]; channel: TimeChannel } {
  if (pick === 'short') return { keys: WARD_SHORT_CURVE, channel: 'both' };
  if (pick === 'render') return { keys: WARD_CURVE, channel: 'render' };
  return { keys: WARD_CURVE, channel: 'both' };
}
