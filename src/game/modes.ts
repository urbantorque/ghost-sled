// A mirror mountain flips the picture and the steering and leaves the sim alone: a mirrored run is an ordinary run with its
// steering read the other way, so its record is an ordinary record and replays as one, and every ghost is drawn mirrored
// with you. Its bests, times and ladder live under their own key (mirrorKey). (The Long Night, a gauntlet of whole
// mountains that shared this file, went in DECISIONS 532.)

/** The save key of a mountain mirrored. */
export function mirrorKey(id: string): string {
  return `mirror:${id}`;
}

export function isMirrorKey(key: string): boolean {
  return key.startsWith('mirror:');
}

/** The steering a mirrored run sends the sim: the input's steer read the other way (0 to 8 about 4). */
export function mirrorSteer(steer: number): number {
  return 8 - steer;
}
