import type { MomentVerb } from '../sim/moments';

// Round 12 (b1, S2; notes/r12-s0.md section 5 "The win's beat"): a set piece's win is said by its verb's family, within
// the time rule of DECISIONS 454 (nothing new slows the world under the hands):
// - air (surge, soar, flourish, steps): decided at a touchdown, which already has a landing's stop and kick. The win adds
//   a beat that takes nothing from the hands: the flow's breath in the piece's light and its far object's flare;
// - counted (gates, rings, beam, stacks, chain, awnings, washing, kindle, shatter, peal): decided at the last object,
//   mid-steer. A look back toward it (a few degrees) and a wave of light up the line, never a stop;
// - held (slide, follow, glaze, carry, collapse): no instant to stop on, so the flow's breath carries it;
// - race (race, split): a look to the beaten machine, and its mast turns marigold.
// Pure: the camera (render/camera.ts), the world's light (render/rewards.ts), the sting (audio/sfx.ts) and the pad read it.

export type WinFamily = 'air' | 'counted' | 'held' | 'race';

const FAMILY: Readonly<Record<MomentVerb, WinFamily>> = {
  surge: 'air',
  soar: 'air',
  flourish: 'air',
  steps: 'air',
  gates: 'counted',
  rings: 'counted',
  beam: 'counted',
  stacks: 'counted',
  chain: 'counted',
  awnings: 'counted',
  washing: 'counted',
  kindle: 'counted',
  shatter: 'counted',
  peal: 'counted',
  slide: 'held',
  follow: 'held',
  glaze: 'held',
  carry: 'held',
  collapse: 'held',
  race: 'race',
  split: 'race',
};

export function winFamily(verb: MomentVerb | string): WinFamily {
  return FAMILY[verb as MomentVerb] ?? 'counted';
}
