// Round 10, the load2 lane (notes/r10-load2.md): the results' and the reveal's timelines, apart from their screens. The
// game's sound cues read them (app.ts) from the first script, and the screens themselves are a chunk of their own (ui.ts
// loadRun). results.ts and reveal.ts read them from here and export them as before.

/**
 * The results' sound timeline (ms after they open), which the app's cues are scheduled on (audio/cues.ts
 * resultsCues). Round 9's story plays only the place's stamp from it (PLACE_MS, as the place's word lands at 260 ms);
 * the bar's ticks, the page's stamp, the card's mallet and the missions' chimes and coins follow the story's beats
 * (onResultsBeat, onMissionStamp, onRewardLanded). The other steps are kept for a reduced-motion card, which plays its
 * one chime and one coin from them.
 */
export const RESULTS_TIMING = {
  COUNT_MS: 650,
  PLACE_MS: 300,
  NEW_BEST_MS: 560,
  BEAT_MS: 860,
  BEAT_STEP: 110,
  DONE_MS: 1050,
  DONE_STEP: 140,
  FLY_MS: 1470,
  FLY_STEP: 140,
  FLY_DUR: 680,
  SUB_MS: 440,
  UNLOCK_MS: 480,
  METER_MS: 760,
  METER_DUR: 620,
} as const;

// The chaos reveal's timeline (reveal.ts): card in 0.2 s, reel spins 0.08 to 0.74 s, slam, modifier punched in with it
// at 0.77 s, event chip at 0.94 s, hold to 1.94 s, collapse 1.94 to 2.22 s.
const T_REEL = 80;
const REEL_MS = 660;
const T_STAMP = T_REEL + REEL_MS;
const T_RULE = T_STAMP + 30;
const T_EVENT = 940;
const HOLD_MS = 1200;
const T_LEAVE = T_STAMP + HOLD_MS;
const LEAVE_MS = 280;
/** The event's goal line lands this long after its chip. */
const GOAL_LAG = 110;

/** The reveal's timeline (ms from the card's start), for sound sync (engine.ui delays) and the count-in. */
export const REVEAL_TIMING = { T_REEL, REEL_MS, T_STAMP, T_RULE, T_EVENT, T_GOAL: T_EVENT + GOAL_LAG, T_LEAVE, LEAVE_MS } as const;
