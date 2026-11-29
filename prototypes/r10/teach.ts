// Round 10, the sketch lane: the first minute's teaching, beat by beat, on the HUD of hud.ts. One prompt at a time, at
// the moment it is needed, with the glyphs of the input in use: steer at the start, crouch on the first straight,
// release at the first drop. The lantern waits for run 2, where a card says it the moment it is first lit. Run 2 teaches the boost, run 3 the
// landing. Each beat's frame is the second of a first Pinecrest ride it stands for (shots/r10/sketch/frames).
import { STATES, type HudState } from './hud';

export const BEATS: Record<string, { label: string; says: string; s: HudState }> = {
  steer: {
    label: '0 s: Steer',
    says: 'At the gate. Shows at once; goes the moment you steer, or after 8 s. Touch: both zones wear their pools.',
    s: { frame: 's00', run: 1, place: null, time: '0:00.3', lesson: 'steer', pools: { l: true, r: true } },
  },
  crouch: {
    label: '6 s: Hold to crouch',
    says: 'The first long straight, with lights down it. Goes once you hold for 0.4 s; crouching here is faster.',
    s: { frame: 's06', run: 1, place: [2, 6], time: '0:06.0', lesson: 'crouch', pools: { l: false, r: true } },
  },
  jump: {
    label: '8 s: Release to jump',
    says: 'Holding, with the drop 1 s ahead. Goes when the sled leaves the snow. Never held: no words, no penalty.',
    s: { frame: 's08', run: 1, place: [2, 6], time: '0:08.0', lesson: 'jump', rival: { name: 'Juno Vale', gap: 7 }, pools: { l: false, r: true } },
  },
  good: {
    label: '9 s: Good jump',
    says: 'Released at the lip. One callout says it worked; the lessons stop for the flight.',
    s: { frame: 's09', run: 1, place: [2, 6], time: '0:09.0', rival: { name: 'Juno Vale', gap: 7 }, callout: { text: 'Good jump' } },
  },
  lantern: { ...STATES.lantern, label: 'Run 2: Lantern lit' },
  boost: {
    label: 'Run 2: Press to boost',
    says: 'Run 2, after the lantern card, on the next straight. Touch: the lantern button asks for the tap.',
    s: { frame: 's24', run: 2, place: [4, 6], time: '0:24.0', lantern: { lit: 1, fill: 0.2, key: true }, lesson: 'boost' },
  },
  land: {
    label: 'Run 3: Tap when landing',
    says: 'The third run, a long flight. Shows 0.9 s before touchdown, as the ring closes on your shadow.',
    s: { frame: 's13', run: 3, place: [1, 6], time: '0:13.0', lantern: { lit: 0, fill: 0.67, key: true }, lesson: 'land' },
  },
};
