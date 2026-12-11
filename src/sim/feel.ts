// Round 12, milestone 0 (notes/r12-f0.md): the feel lab's handling candidates, each a switch that is off by default.
// SimConfig.feel names the ones a Sim rides with. Absent, or naming none, the sim runs round 11's statements in round
// 11's order (tests/five.test.ts, tests/r11open.test.ts, tests/r12feel.test.ts). No record carries them: only the dev
// server's feel build (`?debug&feel=`, src/game/feeldev.ts) and the lab (scripts/r12) turn one on, and a run ridden with
// one on is never kept. None goes into the game before the owner has ridden it (the brief's section 3).
//
//   airBoost    The boost pool also pays in the air: a dash's speed and a drift's from the tick they are earned. Today
//               the pool is paid only on the snow (applyBoost in the ground step), so a drift let go, which pops, pays
//               after the landing.
//   flatDrift   A drift let go on the flat pays with no pop. Off a kicker's top it still pops, and at a lip the launch
//               is the lip's as ever. One let go before its first tier (nothing to pay) pops as today.
//   lowDrift    The same, with a low hop in place of the pop (flatDrift wins if both are named).
//   quietTuck   A crouch held on the snow past a second, let go on the flat with no drift paid, is not a jump. A tap is
//               still a hop and a kicker's top still pops.
//   softCap     Speed a rider earned over the cap (a boost's, a drift's, a dash's, a landing's on a falling slope) eases
//               off instead of being cut. The mountain's own pull still stops at the cap, as a dash's overcap does.
//   quickUp     A fall with no lying in the snow, a stand twice as quick, and a push-off at three quarters of cruise.
//   jumpBuffer  A press held from just before touchdown (the stomp's window) counts as a press begun on the snow, so the
//               pop charges through the landing. The stomp is judged as before.
//   carvePay    (Round 12, f2: notes/r12-f0.md "Carving", its cheapest prototype.) A carve held 1.1 s pays a little speed
//               into the boost pool, as a clean landing's spin does, and again each second it is held on. Today a carve
//               pays style through the lantern and no speed, and the slip it holds costs speed.
//
// Keys and sensitivity are the input layer's (src/game/input.ts), not the sim's: a record holds the steer it is given.
// Pure: no DOM, render or audio imports.

/** The lab's numbers for the candidates. The game's feel build rides FEEL_TUNE; the lab may turn them (scripts/r12). */
export interface FeelTune {
  /** lowDrift: the hop in place of the pop (m/s up, before the sled's and the mood's pop). The pop is 3 to 5.6. */
  lowPop: number;
  /** quietTuck: held this long on the snow (ticks), a release on the flat is not a jump. */
  tuckTicks: number;
  /** softCap: how fast the earned allowance over the cap eases (m/s each second), and the most it holds (m/s). */
  softEase: number;
  softRoom: number;
  /** softCap, the lab's alternative: every metre a second over the cap eases off, the slope's pull too. */
  softAll: boolean;
  /** quickUp: the push-off as a share of cruise (today 0.5; Quick Feet's 0.65), and the stand's speed (ticks a tick). */
  upPush: number;
  upRate: number;
  /** jumpBuffer: how near touchdown a held press counts as begun on the snow (ticks; 0: the stomp's own window). */
  bufferTicks: number;
  /** flatDrift, the lab's alternative: a drift let go before its first tier (nothing paid) goes quietly too. */
  quietUnpaid: boolean;
  /** carvePay: m/s into the boost pool as a carve is held 1.1 s, and again each second held on. */
  carveBoost: number;
}

export const FEEL_TUNE: FeelTune = {
  lowPop: 1.6,
  tuckTicks: 60,
  // (6, not the first tune's 3: at 3 the middling pilot rode 2.6% quicker and the expert 6.4%; at 6, 2.0% and 2.7%,
  // the bot at 0.45 0.4%. notes/r12-f0.md "The candidates".)
  softEase: 6,
  softRoom: 12,
  softAll: false,
  upPush: 0.75,
  upRate: 2,
  bufferTicks: 0,
  // (Off: with it on, the clumsy pilot rode 9.2% slower, its unpaid let-gos no longer hopping, and the drifter drifted
  // more and rode slower. notes/r12-f0.md "The candidates".)
  quietUnpaid: false,
  // (A clean landing's 360 pays 1.2 m/s, its double 2.4: a carve, about as much.)
  carveBoost: 2,
};

/** The candidates, by the names the feel build's URL and the lab use. */
export const FEEL_NAMES = ['airBoost', 'flatDrift', 'lowDrift', 'quietTuck', 'softCap', 'quickUp', 'jumpBuffer'] as const;
/** Every switch a Sim reads: F0's seven, and round 12's carve candidate (f2's, built after F0's lab; tests/r12carve). */
export const FEEL_SWITCHES = [...FEEL_NAMES, 'carvePay'] as const;
export type FeelName = (typeof FEEL_SWITCHES)[number];

/** SimConfig.feel: the candidates a Sim rides with, and the lab's numbers (never in a Sim the game makes). */
export type FeelConfig = Partial<Record<FeelName, boolean>> & { tune?: Partial<FeelTune> };

/** The candidates as a Sim reads them: every switch, and the numbers. */
export type FeelOn = Record<FeelName, boolean> & { t: FeelTune };

/** Round 12, the sim's window (DECISIONS 454): the switches the owner picks after riding them, which go in behind the
 *  record's bit 30 with the rest of the window, so a later pick needs no second bit. None is picked: it names none, and a
 *  window run's `fe` is null. F1 names them here, and every bit-30 pin moves with them (the tests mark each "re-pin when
 *  F1 lands"). A config's own `feel` (the lab, the dev feel build) still wins over it. */
export const WINDOW_FEEL: FeelConfig = {};

/** What a Sim rides with: null when the config names no candidate, so a run with `feel: {}` is today's to the statement. */
export function feelOn(c: FeelConfig | undefined): FeelOn | null {
  if (!c) return null;
  let any = false;
  const on = { t: { ...FEEL_TUNE, ...c.tune } } as FeelOn;
  for (const n of FEEL_SWITCHES) {
    on[n] = c[n] === true;
    if (on[n]) any = true;
  }
  return any ? on : null;
}
