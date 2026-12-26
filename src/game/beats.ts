// Named moments. The Director turns sim events, race events and sim state into Beats once per
// frame. The app hands the SAME list to ui.beats(list), audio.beats(list) (before audio.simEvent
// for that frame's raw events) and world.frame({ beats, feel }). The list array is reused next
// frame: consumers never keep it. Beats are discrete; continuous state travels in Feel, HudModel
// and AudioFrame. Beats never mutate economy: the app credits `gifts` fields (only on beats that
// say "credited") into passBonus; never sim.score.
import type { ChaosEvent } from '../sim/chaos';
import type { CrashCause, MomentResult } from '../sim/sim';
import type { LineGround, LineOut } from '../sim/mech';
import type { ObstacleKind } from '../sim/course';
import type { StyleKind } from '../sim/scoring';
import type { BiomeId } from '../sim/mountains';
import type { GhostKind, StyleTone } from '../ui/contract';
import type { FinishView } from './timescale';
import type { RunGoal } from './goals';

// ---------- shared constants (single source for every consumer)
export const WHISKER_GAP = 0.45; // m, edge gap (about 19% of fast near misses in the pool replays grade Whisker)
export const WHISKER_SPEED = 18; // m/s
export const CRASH_FREEZE_S = 0.45; // chase lens holds (scaled render time)
export const CRASH_RESULTS_MS = 1150;
export const CRASH_RESULTS_REDUCED_MS = 950;
// The pack past your wreck: while a ghost that was behind you at the crash still rides within
// CRASH_PACK_NEAR_M behind the wreck, the results wait for it to go by, up to CRASH_PACK_MAX_MS after the
// crash (reduced motion never waits).
export const CRASH_PACK_NEAR_M = 25;
export const CRASH_PACK_MAX_MS = 1600;
/** Over the line the results wait this long, and come up over the coast into the town square, which goes on under them; a
 *  tap skips it, from FINISH_SKIP_MS on (so a press held over from the run's last jump never skips by accident). (3 s
 *  until the second independent review: "Half a second after the line it says Pip won by 5.4". DECISIONS 518.) */
export const FINISH_RESULTS_MS = 620;
export const FINISH_SKIP_MS = 500;
/** Round 12 (the b1 lane, R3): a close finish's beat (within timescale.ts CLOSE_FINISH_S of a ghost) holds the picture
 *  deeper and longer (finishRate's close curve, about 4 s of real time, then the swing), so the results wait longer for
 *  it. Under reduced motion no finish eases, and the app asks for the plain wait. */
export const FINISH_CLOSE_MS = 2300;
/** The results' one button takes a press from this long after they open. */
export const AGAIN_AFTER_MS = 450;
/** The finish's wait before the results open (app.ts crossedLine). */
export function finishWaitMs(close: boolean): number {
  return close ? FINISH_CLOSE_MS : FINISH_RESULTS_MS;
}
export const EXTRA_GIFTS_CAP = 30; // per run: chains, slung, duels, finales, graveyards
export const DRIFT_TIER_HEX = ['#FFC2A8', '#FF8A5C', '#FF4D2E'] as const;
export const FLOW_HEX = '#FF4D2E';
export const BEST_HEX = '#FFE08A';
export const FRIEND_HEX = '#8FF3E4';
/** Director-side deferral for mission and unlock pops (ms since the blocking beat). */
// flow: 'In the flow' waits out a stomp's stamp (1,500 ms and its exit) and then has the line about 1 s
// alone, so a pop waits this long after the flow beat.
export const POP_DEFER = { stomp: 1600, pass: 1400, news: 1300, call: 2600, spacing: 3500, giveUp: 3000, flow: 2600 } as const;

// ---------- small shared shapes
/** A callout line for the fx slot. Every number carries its label (decision 35). */
export interface Say { label: string; points: number; tone: StyleTone }
export interface StampPart { label: string; points: number }
export type GhostRole = 'opener' | 'pack' | 'pace';
export interface GhostRef {
  id: number; // GhostEntry id
  name: string;
  kind: GhostKind;
  role?: GhostRole;
  /** ghost.x - rider.x in sim metres (+ = rider's +x side); pan and camera nudge side. */
  dx: number;
}
export type BankTier = 0 | 1 | 2 | 3;
export type PassWord = 'jostle' | 'beat' | 'duelWon' | 'heldOff' | 'slung' | 'tookBack' | 'double' | 'triple' | 'streak' | 'yourBest' | 'passed';
export type RaceNews = 'joined' | 'wipeout' | 'wipeoutBehind' | 'pulledAway' | 'unlockTease';
export type FinaleOutcome = 'caught' | 'hopped' | 'dodged' | 'rode' | 'passed' | 'outran';

interface B {
  /** Sim tick of the source event (drained tick), or sim.tick for state beats. */
  tick: number;
  /** Optional callout; only the UI reads it. */
  say?: Say;
}

// ---------- the Beat union
export type Beat =
  /** (Round 11, teach1: 'ward', a lit lantern took a crash: its line never loses the slot, ui/fx.ts ward.) */
  // (Round 11, first2: 'charmWard', a hit a charm took with no cell spent: said as the charm's, never the lantern's card.)
  /** over (round 12, q2): what a clear's flight jumped that has words, the latest first (director.ts sayOver); the router
   *  names the first kind not yet shown this run, once a kind a run (beatsui.ts, the critics' recheck v3). */
  | (B & { type: 'callout'; source: StyleKind | 'sketchy' | 'note' | 'ward' | 'charmWard'; say: Say; over?: readonly string[] })
  | (B & { type: 'stomp'; streak: number; late: boolean; title: string; lead: StampPart[]; x: number; z: number; heading: number; yetiHop: boolean })
  | (B & { type: 'streakBroken'; was: number })
  | (B & { type: 'bump'; side: -1 | 1; bank: boolean })
  | (B & { type: 'nearMiss'; grade: 'whisker' | 'near'; gap: number; side: -1 | 1; x: number; z: number; obs: ObstacleKind; speed: number })
  | (B & { type: 'driftRelease'; tier: 1 | 2 | 3; x: number; z: number; heading: number; driftDir: number })
  | (B & { type: 'flow'; phase: 'in' | 'snuff' })
  | (B & { type: 'bank'; points: number; mult: number; origin: number; tier: BankTier; header: 'best' | 'big' | null; bump: boolean })
  | (B & { type: 'comboLost'; points: number; stake: number; best: boolean; crack: boolean })
  | (B & { type: 'bestComboPace'; stake: number })
  /** gifts: credited by the app. muted: no flash, no ping, no camera. */
  | (B & { type: 'pass'; ghost: GhostRef; word: PassWord; text: string; first: boolean; chain: number; ladder: number; octave: boolean; gifts: number; muted: boolean })
  // wreck: a ghost riding past your wreck after the crash (said, never paid, no choir retake)
  | (B & { type: 'passedBy'; ghost: GhostRef; muted: boolean; wreck?: boolean })
  | (B & { type: 'lead'; of: number })
  | (B & { type: 'raceNews'; ghost: GhostRef; news: RaceNews; text: string; pan: number; gain: number })
  /** gifts: credited by the app (won / heldOff only). over: lost with the ghost over the finish line. */
  | (B & { type: 'duel'; phase: 'open' | 'won' | 'heldOff' | 'lost' | 'closed'; ghost: GhostRef; gifts: number; over?: boolean })
  /** goal (round 12, q2, R1): the rider called is the run's goal (game/goals.ts RunGoal): the card is the goal's, "Beat
   *  Bram Oakhollow" over the time to beat. */
  | (B & { type: 'raceCall'; ghost: GhostRef; word: 'racing' | 'nemesis' | 'rematch' | 'chase'; sr: string; goal?: { time: number | null; old?: boolean } })
  /** Round 12 (q2, R1): the run's goal, said once after the start-line call, when the call did not say it: a rider not
   *  called, the next mountain's ghosts, a mission, your best. kind: the colour of what it names. */
  | (B & { type: 'goal'; goal: RunGoal; kind: GhostKind })
  /** paid: display only (the same gifts ride on the grudge's pass beat). App calls happytime here. */
  | (B & { type: 'grudgeSettled'; ghost: GhostRef; nemesis: boolean; after: number; paid: number })
  | (B & { type: 'newGround'; z: number })
  | (B & { type: 'newBest'; score: number })
  | (B & { type: 'friendBeaten'; name: string; distance: number })
  /** The flag where the last race with this rider was lost, coming up (render/marks.ts; DECISIONS 518). lost: seconds. */
  | (B & { type: 'lostHere'; lost: number })
  /** gifts: credited by the app. banner: notices 'finale' tone; else a callout. stamp: fx.stamp. */
  | (B & { type: 'finale'; event: ChaosEvent; outcome: FinaleOutcome; text: string; sub: string | null; gifts: number; grade: number; banner: boolean; stamp: boolean })
  | (B & { type: 'missionPop'; id: string; text: string; reward: number })
  | (B & { type: 'unlockPop'; id: string; name: string; biome: BiomeId })
  | (B & { type: 'crash'; cause: CrashCause; stake: number; orbitFrom: number | null })
  /** A wipeout the run survives. left: wipeouts the run can still take. free: it cost none of them.
   *  'end': back on the line. */
  // (Round 11, clear3: noSave, a cell lit that a charm held kept from saving you: Comet's Tail. unlimited, a fall under
  // Second Wind, which costs nothing: free too, and no fall limit's card.)
  | (B & { type: 'tumble'; phase: 'start' | 'end'; cause: CrashCause; left: number; free: boolean; x: number; z: number; noSave?: boolean; unlimited?: boolean })
  /** Turned back by something solid at the corridor's edge. */
  | (B & { type: 'scrape'; side: -1 | 1; speed: number })
  /** A stage line crossed. The finish crosses the last one, then 'finish' follows. seconds: the run
   *  clock at the line. vsGhost: against the ghost just ahead, or in the lead the one just behind.
   *  vsGhost.delta and vsBest are seconds, + = you are behind it; null with nothing to compare. */
  | (B & { type: 'stage'; index: number; name: string; last: boolean; seconds: number; vsGhost: { name: string; kind: GhostKind; delta: number } | null; vsBest: number | null })
  /** Over the line: the race ends here. rank and of: your place (only ghosts already over it lead you). pb (round 8):
   *  a best beaten, faster than your best's finish, or a finish where your best did not (a first finish is not one:
   *  there was nothing to beat). The world scales the finish by these (moments.ts finishScale). */
  | (B & { type: 'finish'; bonus: number; seconds: number; rank: number; of: number; pb?: boolean; close?: CloseFinish; duel?: 'won' | 'lost' })
  | (B & { type: 'grind'; phase: 'start' | 'end'; id: number })
  | (B & { type: 'km'; km: number })
  | (B & { type: 'ghostTrick'; ghost: GhostRef; quality: 'clean' | 'perfect' | 'sketchy'; word: string | null; x: number; y: number; z: number })
  | (B & { type: 'stompTick'; step: number; open: boolean })
  /** gifts: credited by the app (stretch). */
  | (B & { type: 'graveyard'; name: string; fell: number; gifts: number })
  /** A marquee moment (marquee.ts): 'enter' as it comes up (its title, its line, its camera and light),
   *  'exit' as it is ridden out (the lights taken of its total, and clean: no hit, ward or wipeout in it). */
  | (B & { type: 'marquee'; phase: 'enter' | 'exit'; key: string; name: string; verb: MomentVerb; line: string; cam: MarqueeCam; light: MarqueeLight; side: 1 | -1; took: number; total: number; clean: boolean; won: boolean })
  /** A set piece's verb as it plays (src/sim/moments.ts; the sim decides, every rider alike): 'start' as the
   *  rider reaches its first metre, 'miss' as a gate or ring is missed or a step not stomped, 'step' as a
   *  gate is threaded, a ring flown or a step stomped (n of `of` so far), 'lead' as the rider passes the race's
   *  machine and 'trail' as it passes back, 'close' as a collapse's fall comes within a few metres; 'won' or
   *  'lost' as it is decided (a win lights a lantern). A run that fails a step keeps going: n counts the
   *  chain, so a gate missed sets it back to 0. */
  /** The slow hero frame on the mountain's biggest leap (shots.ts, timescale.ts APEX_CURVE). 'lip' as the
   *  sled leaves the lip: the frame will start `inS` seconds of sim time from now and last `secs`, so
   *  music can set a hit to land on it. 'apex' as it starts (render time slows, the sim does not). 'out' as
   *  it ends. Under reduced motion all three are still sent and nothing slows. A crash or a fall before the
   *  apex cancels it: 'lip' is then followed by 'out' alone. */
  | (B & { type: 'heroFrame'; phase: 'lip' | 'apex' | 'out'; key: string; inS: number; secs: number })
  /** The run's legend moment (sim/moments.ts LEGENDS; about one run in ten, never a session's first): 'warn'
   *  as it comes up (its name and its line: the HUD's one card for it), 'start' as the rider reaches it,
   *  'step' as a ribbon lights another quarter lantern (n quarters so far), 'end' as the rider leaves it.
   *  kind: a runner ahead on the line, a ribbon to ride in, or spectacle in the sky. side: where it plays
   *  (+1 right of the line), for a lens or a pan. */
  | (B & { type: 'legend'; phase: 'warn' | 'start' | 'step' | 'end'; key: string; name: string; line: string; kind: 'runner' | 'ribbon' | 'sky'; side: 1 | -1; n: number })
  /** Round 12 (q2): on a window run, a decision ('won', 'lost') carries what it paid the lantern (sim.ts MomentResult). */
  | (B & { type: 'moment'; key: string; verb: MomentVerb; phase: 'start' | 'step' | 'miss' | 'lead' | 'trail' | 'close' | 'won' | 'lost'; n: number; of: number } & Partial<MomentResult>)
  /** Round 8: a charm gate. 'near' as it comes up (its three offers named left to right as the arches stand, in the
   *  callout line); 'take' as a charm is taken by riding through its arch (id, lane). */
  | (B & { type: 'charmGate'; phase: 'near' | 'take'; gate: number; offers: readonly number[]; id: number; lane: number })
  /** Round 8: a named pair of charms (charms.ts SYNERGIES), called once as its second half is taken. */
  | (B & { type: 'synergy'; id: number; name: string })
  /** The big walls' rules: riding in a carrier's trail, a fifth further along (n, 1 to 5); and a power-up fired or run out. */
  | (B & { type: 'tuck'; n: number })
  | (B & { type: 'power'; phase: 'fired' | 'over'; id: number })
  /** Round 8: a showdown (rivals.ts): 'start' as it begins (its marker 300 m on, sim metres), 'won' or 'lost'. */
  // (Round 11, clear5: `ahead`, at a start, how far its rider is ahead of you, m: level or behind, the card says "Stay ahead".)
  | (B & { type: 'showdown'; phase: 'start' | 'won' | 'lost'; ghost: GhostRef; markerZ: number; ahead?: number })
  /** Round 8: a wisp stolen from a ghost passed within a metre. (Round 11: gift, a ghost's gift in its place, on a run
   *  with the new rules: the same thread of the ghost's light to the rider, a chime, and its own words.) */
  | (B & { type: 'steal'; ghost: GhostRef; gift?: boolean })
  /** Round 11 (src/sim/mech.ts): a lamplit line. 'near' as it comes into sight (its card), 'lamp' as a lamp is taken (n of
   *  `of`), 'lit' as the fifth lights a lantern, 'out' as it goes dark (n lamps were taken, and why) or is passed by with
   *  none taken (n 0). line: its index on the course (sim.mx.lines); side: where it hangs off the safe line. */
  | (B & { type: 'lamplit'; phase: 'near' | 'lamp' | 'lit' | 'out'; line: number; n: number; of: number; why: LineOut | null; ground: LineGround; side: 1 | -1 });

export type BeatType = Beat['type'];
import type { MarqueeCam, MarqueeLight, MomentVerb } from './marquee';
export type BeatOf<T extends BeatType> = Extract<Beat, { type: T }>;

/** Beat types that count as a named moment in telemetry (pass/passedBy only when !muted). */
export const NAMED: ReadonlySet<BeatType> = new Set<BeatType>(['stomp', 'nearMiss', 'driftRelease', 'flow', 'bank', 'comboLost', 'bestComboPace', 'pass', 'lead', 'raceNews', 'duel', 'raceCall', 'grudgeSettled', 'newGround', 'newBest', 'friendBeaten', 'finale', 'missionPop', 'unlockPop', 'crash', 'tumble', 'stage', 'finish', 'km', 'graveyard', 'marquee', 'legend', 'lamplit']);

// ---------- continuous state, computed before any consumer runs this frame
export interface Feel {
  /** prefers-reduced-motion, read once per frame (motion.ts reduced()). */
  reduced: boolean;
  /** Earned flow, smoothed, display-capped, fk curve applied: 0..1. */
  flow: number;
  /** 0..1 rim pulse ('In the flow'). */
  flowPulse: number;
  /** clamp(sim.s.driftCharge / 2.4, 0, 1) while drifting, else 0. */
  driftCharge: number;
  driftTier: number;
  /** Current stomp streak (0 = none). */
  streak: number;
  /** TimeScale outputs: feed (sim feed), render (render dt), shake = min(feed, render). */
  timeFeed: number;
  timeRender: number;
  shakeScale: number;
  /** Best-distance band (sim z) and flare 0..1; null under 150 m or no best. */
  bestLine: { z: number; k: number; distance: number } | null;
  friendLine: { z: number; name: string; distance: number } | null;
  /** Ghost with an open duel (C11 ring pulse), or null. */
  duelId: number | null;
  /** Scaled seconds since the crash beat; -1 when not crashed. */
  crashT: number;
  /** Scaled seconds since the finish line; -1 until then. */
  finishT: number;
  /** Round 12 (b1, R3): the finish's eased clock (timescale.ts FinishClock) once over the line, else null: the sled's
   *  coast and every ghost are drawn at its tick. */
  finish: FinishView | null;
  /** Round 12 (b1, R3): the rider whose finish came within CLOSE_FINISH_S of yours, from the line on, else null. Set
   *  under reduced motion too (the sound keeps the beat); the picture's part reads `finish.close`. */
  close: CloseFinish | null;
}
/** Round 12 (b1, R3): a close finish. gap: their finish less yours, seconds (+ you crossed first). */
export interface CloseFinish {
  id: number;
  name: string;
  kind: GhostKind;
  gap: number;
}
export const IDLE_FEEL: Feel = { reduced: false, flow: 0, flowPulse: 0, driftCharge: 0, driftTier: 0, streak: 0, timeFeed: 1, timeRender: 1, shakeScale: 1, bestLine: null, friendLine: null, duelId: null, crashT: -1, finishT: -1, finish: null, close: null };

/** Telemetry ring (window.__gs.director.log), cleared on beginRun. */
export interface BeatLogEntry { t: number; type: BeatType; named: boolean; label?: string; word?: PassWord; tier?: number; grade?: string; gifts?: number }
