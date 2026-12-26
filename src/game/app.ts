import { paceFromSaved, withSlowRiders } from './slowriders';
import { resultsCues } from '../audio/cues';
import { AudioEngine, AudioFrame, type UiSound } from '../audio/engine';
import { ghostName } from '../bot/names';
import { getPlatform, Platform } from '../platform/platform';
import { AdDesk } from '../platform/ads';
import { completionPercent, happyFor } from '../platform/progress';
import { adWait, adWaitPlaying } from '../ui/adui';
import { tr as trAd } from '../ui/deck/platform';
import { World, detailOf, qualityFor, Tier } from '../render/world';
import { GpuTimer } from '../render/gputimer';
import { TIERS } from '../render/postfx/tiers';
import { ChaosEvent, ChaosRoll, EVENTS, Mood, eventInfo, moodInfo, rollChaos } from '../sim/chaos';
import { type DayRace, MOUNTAINS, MountainDef, biomeForSeed, dailyKey, dailyMountain } from '../sim/mountains';
import { Rng, hashString } from '../sim/prng';
import { RunRecord, recordFromString, recordToString } from '../sim/replay';
import { decodeLog, packInput } from '../sim/input';
import { TICK_RATE, GET_UPS, GET_UP_BACK_M, SIM_VERSION, Sim, SimEvent, type TracksConfig } from '../sim/sim';
import { THUNDER_S, boltAt } from './stormclock';
import { SLEDS, sledById } from '../sim/sleds';
import { type FinishState, PhotoRig } from '../render/camera';
import { type CineState, cine } from '../render/cine';
import { pipeUniforms } from '../render/postfx/pipeline';
import type { PhotoMode } from '../ui/photo';
import { dayLong, metres, ordinal } from '../ui/fmt';
import { StickerShots } from './albumframes';
import { allFrames, putFrame } from './framestore';
import { type RunCard, download, encodeThumbOff, photoOf, pngOf, thumbOf } from './photoshoot';
import { UI } from '../ui/ui';
import { reduced } from '../ui/motion';
// (Round 10, the load2 lane: the reveal's and the results' timelines without their screens, a chunk of their own.)
import { RESULTS_TIMING, REVEAL_TIMING } from '../ui/timing';
import { TRAVEL_TIMING } from '../ui/title';
import { forgetSeatedPortraits, prewarmSledPortraits, setSledPortraits } from '../ui/portraits';
import type { AlmanacModel, GhostKind, HintKind, HudModel, MountainCard, PauseRestart, ResultsModel, ResultsSpine, TitleDoor, TitleIntro, TitleSpine, SettingsModel, TitleModel, TitleTrial, TitleTwelve, TwelveRung } from '../ui/contract';
import { CRASH_PACK_MAX_MS, CRASH_PACK_NEAR_M, CRASH_RESULTS_MS, CRASH_RESULTS_REDUCED_MS, AGAIN_AFTER_MS, FINISH_SKIP_MS, IDLE_FEEL, finishWaitMs } from './beats';
import { type OldLink, linkLine, readChallengeLink, targetZ } from './challenge';
import { SquareLog, TRY_S, type TodayView, dayTimes, friendToBeat, keepFriend, linkPlace, rollDay, settleTry, squareText, todayView, triesLeft, useTry } from './today';
import type { Director } from './director';
import { BOARD_ROWS, boardGhosts, boardRecord, boardRefuses, dailyChaos } from './dailyboard';
import { type Board as DayBoard, type Mine, type Online, copySoon, deviceStore, keepMine, onlineFor, readMine, riderToken } from '../platform/online';
import { anchorFor, fieldCount, finishZOfKey, pickField, recentFor } from './field';
import { courseRules, duelsOn, liveRules, recordRules, trialRules } from './windowrules';
import { opensNext, unlockMark } from './unlock';
import { GATES, gateOf, gateOn, groundOf, holderOf, rivalPace, sledWonFrom } from './gates';
import { GAP_STEP, GapLog, gapCurve, worstOf } from './gaplog';
import { PoolGhostData } from './ghostdata';
import { GhostEntry, GhostManager, GhostPose, RaceEvent, emptyPose, jobsMayFinish, jobsWait, realStanding, trackStanding } from './ghosts';
import { type CupMountain, type RideMountain, cupChaos, cupMountain, weekKey, weekNumber } from './cup';
import { type Graveyard, bundledGraveyards, graveyards } from './graveyards';
import { planMarquee } from './marquee';
import { airTicksAfter } from './airtime';
import { HOME_RIDERS, ROSTER, riderByKey, riderByName } from '../bot/roster';
import { STAR_GIFTS, masteryBoard, readMastery, settleMastery } from './mastery';
import { KEPT_PAINTS, PAINTS, paintById } from './paints';
import { SLED_SHOP, creditLines, sledShop, tiersOn } from './tracks';
import { HATS, ORNAMENTS, SCARVES, SHELVES, SOUNDS, type Source, TRAILS, freeItem, freePiece, garageOpen, hatById, onSale, onShelf, ornamentById, scarfById, soundById, trailById } from './garage';
import type { GarageItemView, GaragePieceShelf, GarageShelfKey, GarageSledView, GarageView, GarageAct } from '../ui/garageview';
import { courseFor, eventsFor } from '../sim/course';
import { NARROW, NONE, WIDE, type TrackKind } from '../sim/ghosttracks';
import { rollForVariant } from '../sim/moments';
import { askLesson, HintCoach, LENS_NEAR_M, lessonAsk, lessonTail } from './hints';
import { holdGateZ, raceFromFor, voice, voiceClock } from './voice';
import { firstMet, PIECE_LESSON, START_AFTER_GATE_TICKS, START_HOLD_MAX_TICKS, Teacher, taughtRows } from './teach';
import { intensity } from './intensity';
import { InputController, QUICK_KEY_RAMP, startsFromMenu } from './input';
import { FixedLoop } from './loop';
import { RunSummary, missionViews } from './missions';
import { bestPayFor, challengeShareTitle, crashLine, dailyHook, doubledGifts, ellipsize, friendLine, nextUnlock, resultsRaceLine, runAgainLabel, runPay } from './progress';
import { ResolutionScaler, TierController, deviceClimbCeiling, guessTier } from './quality';
import { Rumble } from './rumble';
import { WARD_CURVE } from './timescale';
import { type InputSource, Run, type RunExtra, copySnap, emptySnap, lerpSnap } from './run';
import { charmGatesOf, charmPoolOf, firstRunOf } from './charmpool';
import { SHORT_LINE_M, SHORT_OPEN_M, SHORT_STAGE, shortRun } from './shortrun';
import { SessionLog, localStore } from './sessionlog';
import { lanternSignals } from './charmsignals';
import { ALL_CHARMS, CHARMS, FIRST_GATE_Z } from '../sim/charms';
import { POWER } from '../sim/core';
import { TRICKS } from '../sim/tricks';
import { almanacOpens, featureOpen, homeRiders, hourOpen, legsOpen, mirrorOpen } from './almanac';
import { type Trial, type TrialOutcome, type TrialTally, type TrialTargets, daysLeftWords, figureShort, figureText, newTally, startWords, settleTrial, stageWords, tallyStep, trialConfig, trialFor, trialKey, trialMedalNow, trialMountain, trialTargets, trialValue } from './trial';
import { type Night, depthWords, mirrorKey, nightBeat, nightDepth, nightLeg, nightOn, settleLongNight, startNight } from './modes';
import { showNightBeat } from '../ui/nightbeat';
import { SYNERGY_KEYS } from './album';
import { type LostTo, type PrimaryButton, type RunGoal, buttonWithCall, goalPromiseOf, goalRider, homeGoal, primaryButton, runGoal, runGoalWords } from './goals';
import { litByTown } from './lanterns';
import { setLanternRow } from '../render/lanternrow';
import { FIRST_PACE, type Hour, LIGHT_IDS, hasAltHour, hourOf, hourSwatches, lightReady, loadLight, loadLights, paceOf, setHour } from '../render/palette';
import { type SpineOutcome, type SpineRun, type SpineSettlement, settleSpine } from './rank';
import { albumModel, almanacModel, resultsSpine, titleSpine } from './spineview';
import { flameNow } from './flame';
import { medalWorth } from './medals';
import { type Board, type ClimbOutcome, NEAR_MEDAL_S, type Spot, bestStanding, boardOf, climbMoment, decidedLine, goldHook, laps, medalsHeld, nextLine, rungHook, settleClimb, spotOn, stageSeconds } from './ladder';
import { type BestRun, type Climb, Grudge, INTROS_KEPT, INTROS_SEEN_KEPT, SHELF_KEYS, SaveStore, goldFor, lastRunOf, oldBest, oldRules, ornamentState, recordOk, retireGrudge, rideableGrudge, shelfState } from './save';
import { UNSAID, introOf, noteReached, pieceAsked, reachAt, reachOf } from './reached';
import { tt } from '../ui/deck/title';
import { tg } from '../ui/deck/garage';
import { ty } from '../ui/deck/today';
import { boardName, charmName, eventWords, hourWords, moodWords, mountainLine, mountainName, mountainOn, mountainShort, nm, pieceName, riderSaid, sledDoes, sledName, stageName } from '../ui/deck/names';
import { type Verdict, verdictOf } from './verdict';
import { momentLine } from '../ui/momentcopy';
import { calledName, raceName, twelveBio } from '../ui/deck/twelve';
import { tr as trR } from '../ui/deck/results';
import { td } from '../ui/deck/details';
import { tl } from '../ui/deck/reel';
import { tn } from '../ui/deck/night';
import { medalWord, trialWords, ttr } from '../ui/deck/trial';
import { useFixture } from './devsave';
import { feelSave, feelStorage, feelSwitches, feelTag } from './feeldev';
import { POOL_IDS, loadDay, loadPool, poolFor, poolReady } from './pools';
import { later, openLater } from './later';
import { type GrudgeRow, type SettleResult, Settlement, cupMedalNow, dailyMedalNow, dailyStreakNow, isNemesis, type MedalThresholds, medalFor, medalsFor, settleBest, settleGrudge, settleRun, settleSledBest, settleWinTop, oldScore, topScore, winTop } from './settle';
import { inReach, leftAlone, openerHeldS } from './pacer';
import { PLAIN_SHOT, type TitleShot, devShot, reelField, titleShot } from './keyart';
import { CROWN_GIFTS, DUEL_GIFTS, type Duel, KING, TWELVE, type TwelveOutcome, duelMountain, duelOn, duelRecord, duelStartLine, finalField, gateLine, groundTime, hasBeaten, lockText, mountainOpen, nextDuel, openFor, outcomeLine, poolStanding, readTwelve, settleTwelve, tallyLine, waitingRider, withheldRiders } from './twelve';
import { type Standing, aheadOf, byStanding, clock, finishZOf, marginPhrase, placeAtFinish, predictedTime, recordStanding } from './standing';

// The app: boot, title attract mode, run lifecycle, results, menus, ads and saves. Owns every
// subsystem and is the only place where they meet.

/** 'crashed' is the crash beat before its results; 'finished' the coast through the town square before
 *  its results (the sim still ticks). A finish is never a crash: only `crashed()` opens the first. */
type Phase = 'boot' | 'title' | 'run' | 'crashed' | 'finished' | 'results' | 'home' | 'reel';

/** Round 8, G11: whether this browser can record the canvas as a video at all (a recorder, a canvas stream and a
 *  container it writes). The results show the clip's control only where it can; the recorder's code (cliptake.ts) is
 *  loaded when a player asks, and checks the codecs itself. */
function canRecordClip(): boolean {
  try {
    return (
      typeof MediaRecorder === 'function' &&
      typeof MediaRecorder.isTypeSupported === 'function' &&
      typeof HTMLCanvasElement.prototype.captureStream === 'function' &&
      (MediaRecorder.isTypeSupported('video/mp4') || MediaRecorder.isTypeSupported('video/webm'))
    );
  } catch {
    return false;
  }
}

/** How often a run in hand is noted in the session log. */
/** The line at the flag where the last race here was lost comes up this far before it (m). */
const LOST_HERE_M = 70;
const LOG_EVERY_MS = 5000;

/** Dev-only overrides for play-tests and screenshots: ?mood=3&event=1&m=2&autoride=1. */
const DEV = new URLSearchParams(location.search);
const DEV_ON = import.meta.env.DEV || DEV.has('debug');
/** The core ride (sim/core.ts, DECISIONS 504): the course a live run rides, as windowrules.ts liveRules hands it its rules. */
const CORE = courseRules(liveRules(0, { r10: DEV_ON && DEV.has('r10rules'), r11: import.meta.env.DEV && DEV.has('r11rules'), r12: import.meta.env.DEV && DEV.has('r12rules'), r13: import.meta.env.DEV && DEV.has('r13rules'), r14: import.meta.env.DEV && DEV.has('r14rules') }));
/** Round 12, the feel lab (feeldev.ts): the dev server's feel build, `?debug&feel=airBoost,softCap`. Null in a release. */
const FEEL = import.meta.env.DEV ? feelSwitches(DEV.get('feel'), DEV.get('sens')) : null;
/** The attract reel starts at least 6 s into the replays: before that its riders sit on top of each
 *  other at the start line, where the ghost layer fades them, so the title showed no race at all.
 *  Within the first 30 s it starts where two riders duel side by side (pickAttractHero). */
const REEL_T0 = 360;
/** Where down its short first race a new save's title takes its light (m): the gold holds to 320 (palette.ts FIRST_PACE). */
const FIRST_TITLE_LIGHT = 320;
/** A ghost's track this near the sled's line (m) is one it could steer to, for the tracks' tip (DECISIONS 527). */
const TRACK_IN_REACH_M = 16;
const REEL_T1 = 1800;
/** The title reel's duel partner: this ghost is replayed off its own clock, `lead` metres ahead of
 *  the hero and `lat` metres off its line (sim x), so it races at the hero's shoulder
 *  (App.pickReelMate; id -1 for none). A phone's narrow frame has the partner closer in and a little
 *  further ahead, where the frame is wider: 2.3 m abreast it sat cut in half by the screen's edge. */
const reelMate = { id: -1, tick: 0, side: 1, off: 0, lead: 0.5, lat: 2.3 };
function reelSpacing(): void {
  const tall = innerWidth < innerHeight;
  reelMate.lead = tall ? 1.1 : 0.5;
  reelMate.lat = tall ? 1.6 : 2.3;
}

// (Round 10, the load lane: the bundled pools are pools.ts's now, an index in the first script and each mountain's
// records a chunk of their own. poolFor reads as it did, with empty records until loadPool has fetched them.)


/** No race events outside the run phase. */
const NO_RACE: readonly RaceEvent[] = [];

/** A ghost that just rode past your wreck keeps the crash beat this long (ms), so its "passed you"
 *  and the place chip's step (hud.ts settles a rank change for 180 ms) show before the results cover
 *  them; still within CRASH_PACK_MAX_MS of the crash. */
const PACK_SETTLE_MS = 500;

/** The lip lesson shows this long ahead of a kicker (s), or at least this far (m), for a rider within
 *  KICK_SIDE_M of its edge: a beat to get on it, hold and let go, and a miss needs no second telling. */
const KICK_LOOK_S = 2.2;
const KICK_LOOK_M = 40;
const KICK_SIDE_M = 3;
/** When the run's weather says its name and its rule (sim ticks): nine seconds in, past the first bend and well clear of
 *  the start's one line (DECISIONS 523). */
const WEATHER_TICKS = 540;
/** Round 10 (D1): how far ahead the lessons look for a lip (s at the speed, or m): the crouch keeps off one closer
 *  than 2.5 s, and the jump stands from 1.1 s out. */
const LIP_LOOK_S = 3.5;
const LIP_LOOK_M = 60;

/** A saved or shared record that still replays on this build (a stale one degrades to no ghost). */
/** Today's Race rides the rules a save has reached by run 100, whoever's it is. */
const EVEN_RUNS = 99;
/** A friend's race counts three, two, one, this many seconds each. */
const COUNT_IN_S = 3;
const COUNT_BEAT_S = 0.8;
/** How far beside you a friend's ghost stands on the start line (m; nearer on a screen taller than wide, which would cut it
 *  in half), and how long until it is on its own way (ticks). */
const BESIDE_M = 2.3;
const BESIDE_TALL_M = 1.45;
const BESIDE_TICKS = 200;
/** The scene's shot has settled this long after a title or a results opens (ms). */
const PICTURE_WAIT_MS = 1600;

function validRecord(r: string | undefined | null): boolean {
  if (!r) return false;
  try {
    recordFromString(r);
    return true;
  } catch {
    return false;
  }
}

/** A results sound asked for while the audio context wakes after a rewarded ad waits at most this
 *  long (ms) for it to run (it resumes within a few frames of the unmute). */
const WAKE_WAIT_MS = 700;
/** Round 11 (clear5): a first jump popped before its lesson ever showed is named after it: its lesson ("Release to jump")
 *  for this long (ms) in the flight, then its check. */
const JUMP_NAMED_MS = 1100;

interface Challenge {
  record: RunRecord;
  attempts: number;
}

export class App {
  private platform: Platform;
  /** The small online service (platform/online.ts), or null: then a link carries its whole run and the Daily has no board. */
  private readonly online: Online | null;
  /** The run a short link stands for, asked for as the page opens. */
  private readonly linkCode: Promise<string | null> | null;
  /** The day's board as last read, when, and this device's own run on it. */
  private dayBoard: DayBoard | null = null;
  private dayBoardAt = -Infinity;
  private dayMine: Mine | null = null;
  private save: SaveStore;
  // (Round 10, the load3 lane: built in build(), at once or once the mountain's light is in.)
  private world!: World;
  private ui!: UI;
  private audio = new AudioEngine();
  private input!: InputController;
  /** The pad's rumble: only while the pad is the last input used, the setting is on and motion is not reduced. (Round 12,
   *  b1: and a phone's touch pulse on the same terms, touch the last input used.) */
  private readonly rumble = new Rumble({ pad: () => this.input.activePad(), on: () => this.input.mode === 'gamepad' && this.save.data.settings.rumble && !reduced(), buzz: () => this.input.mode === 'touch' && this.save.data.settings.rumble && !reduced() });
  private ghosts = new GhostManager();
  /** Turns each frame's sim and race events into beats and feel (window.__gs.director for probes). (Round 10, the load
   *  lane: a chunk of its own, made once the title is up, loadDirector; a run waits for it, so from Ride on it is there.) */
  private dir: Director | null = null;
  get director(): Director {
    return this.dir as Director;
  }
  private dirAsk: Promise<boolean> | null = null;
  /** The run's own worlds are in (world.ts loadRunWorlds: the set pieces' verbs and the legends). */
  private runWorlds = false;
  private loadRunWorlds(): Promise<boolean> {
    return this.world.loadRunWorlds().then((ok) => (this.runWorlds = ok));
  }
  private loadDirector(): Promise<boolean> {
    return (this.dirAsk ??= import('./director').then(
      (m) => {
        this.dir ??= new m.Director(reduced);
        return true;
      },
      () => {
        this.dirAsk = null;
        return false;
      },
    ));
  }
  /** Round 10 (the cg lane): which offer a results screen shows and when Run Again plays a midgame (ads.ts). */
  private readonly ads = new AdDesk(getPlatform());
  private tiers: TierController;
  /** Round 10 (the smooth lane): the drawing buffer's scale, holding the frame time inside the tier (quality.ts). */
  private readonly scaler = new ResolutionScaler();
  /** Round 11 (the smooth1 lane): the GPU's own time for each frame, where the browser times it (gputimer.ts), for the
   *  scaler to judge by; and the frames' count, its tags. */
  private gpuTimer: GpuTimer | null = null;
  private frameNo = 0;
  /** Round 11 (the smooth1 lane): a compile was running behind the veil last frame (its end pauses the scaler), and a
   *  switch has been made on the title since the last run: the tier keeps until the player rides (a step the frames
   *  call for waits for the results, as one in a run does), so a switch never ends under a second veil. */
  private wasWarming = false;
  private switchHeld = false;
  /** Round 10 (the smooth2 lane): the app's clock when the title last asked the world to preheat (world.preheat). */
  private preheatAt = 0;
  /** Round 10 (DECISIONS 424): from start() until the title can be ridden; the loading bar follows the world's
   *  first compile meanwhile (frame). */
  private booting = false;
  private phase: Phase = 'boot';
  private run: Run | null = null;
  private loop: FixedLoop | null = null;
  private view = emptySnap();
  private mountain: RideMountain;
  private daily: DayRace;
  private dailyPool: PoolGhostData[] = [];
  private dailyReady = false;
  /** The day's own stored riders' times, quickest first (today.ts): where the top half starts. */
  private dailyTimes: number[] = [];
  /** The day's riders on their way: a friend's link waits for them behind the loading card. */
  private dailyAsk: Promise<unknown> = Promise.resolve();
  /** The week's Cup, and its pool: generated after the Daily's, so the two never race for the CPU. */
  private cup: CupMountain;
  private cupPool: PoolGhostData[] = [];
  private cupReady = false;
  private cupAsked = '';
  /** Round 8, the trials lane: this week's Trial (trial.ts), its field as the race's pool and the medal's targets read
   *  from it, made in the worker after the Cup's; whether the title has it picked (it is ridden from the Cup's card);
   *  and a link that asked for it (it opens the Trial on a save that has not opened Trials yet). */
  private trial: Trial;
  private trialPool: PoolGhostData[] = [];
  private trialGoals: TrialTargets | null = null;
  private trialReady = false;
  private trialAsked = '';
  private trialPick = false;
  private trialLink = false;
  /** The Trial a run under way rides (null: not one), held through its results for a revive; what it did as the
   *  Trial judges it; the week's medal as it started; and what its settle found. */
  private trialRun: Trial | null = null;
  private trialTally: TrialTally = newTally();
  private trialMedalAtStart = 0;
  private trialOut: TrialOutcome | null = null;
  /** Each named mountain's ladder and medal times, read once from its pool. */
  private readonly boards = new Map<string, Board>();
  /** Where this sitting's rider fell, paused and left, on this device alone (sessionlog.ts; `?log` reads it). */
  private readonly log: SessionLog;
  /** When the log last heard the run was still being ridden (LOG_EVERY_MS). */
  private logAt = 0;
  /** A save's short first run (shortrun.ts), fixed as it starts and held through its results. */
  private short = false;
  /** Your Climb here as the run started: what the results say this run earned, revive or not. */
  private climbAtStart: Climb | null = null;
  /** The rider the results named on Run Again: it rides next on that mountain (field.ts). Round 12: `rematch` when the
   *  results' one button said Rematch (the next run's goal), with their time this run. */
  private promised: { key: string; name: string; score: number; record: string; rematch?: boolean; time?: number } | null = null;
  /** Round 12 (R1): the run's one goal, chosen as it starts (goals.ts runGoal), the one Ride named; and the last run
   *  there as it started, for the results' verdict (save.ts lastRunOf). */
  private goal: RunGoal | null = null;
  private lastAtStart: ReturnType<typeof lastRunOf> = null;
  /** Round 12 (R1): the stage each fall came in (0 the first), for the verdict's "where the time went". */
  private fallsIn: number[] = [];
  /** Round 12 (R1): what the run's Voice may have kept off the screen, for Details (q1's "Where the drops go"): the
   *  graveyards survived, each set piece's result, each race to the pillars, what the trick chains paid, the lantern's
   *  saves. */
  private ridden = { survived: [] as string[], finales: [] as Array<{ event: string; line: string }>, legends: [] as Array<{ name: string; line: string }>, pieces: [] as Array<{ name: string; line: string; won: boolean }>, races: [] as Array<{ name: string; won: boolean; best?: boolean }>, chains: 0, saves: 0 };
  /** The Twelve: the duel this run is (null: not one), and what it did once it settled (a revive's second
   *  settle keeps the first card's news). */
  private duel: Duel | null = null;
  private twelveOutcome: TwelveOutcome | null = null;
  /** Losses to this run's rider as it started, so a revive's second settle counts one (gates.ts). */
  private lossesAtStart = 0;
  /** Your ride as the gap to your rival reads it (gaplog.ts). */
  private gap = new GapLog();
  /** Where you lost the last race most, by mountain key: a flag stands there on the next (gaplog.ts). */
  private badPlace: { key: string; from: number; lost: number; said: boolean } | null = null;
  private challenge: Challenge | null = null;
  private oldLink: OldLink | null = null;
  private sessionRuns = 0;
  private lastMood: Mood = Mood.None;
  private chaos: ChaosRoll = { mood: Mood.None, event: ChaosEvent.None, seed: 0 };
  /** When the run ended, at a crash or on the line. */
  private crashTime = 0;
  /** Counts crashes, so a stale auto-results timer never opens the next crash's results early. */
  private crashSeq = 0;
  /** The crash beat's time is up but a ghost that was behind you still rides close behind the wreck
   *  (or has only just gone by): the results wait for it (frameRun), up to CRASH_PACK_MAX_MS after the
   *  crash. lastWreckAt: when the latest ghost rode past the wreck; wreckShown: the ghosts whose
   *  'passed you' played at the wreck, in that order (the crash line names only these). */
  private packHold = false;
  private lastWreckAt = -1e9;
  private readonly wreckShown: number[] = [];
  /** Where you stood as you fell: your place, and each ready ghost's gap to you (m, + = ahead) on the
   *  crash frame's poses. The results' crash line and the grudge's election read it. */
  private rankAtCrash: number | null = null;
  private readonly gapAtCrash = new Map<number, number>();
  private reviveUsed = false;
  private doubled = false;
  private giftsPersisted = 0;
  /** Round 12 (r1 item 8): what this run's new best time paid (progress.ts bestPay), once a run. */
  private bestPaid = 0;
  /** Round 12 (r1, the recheck's n5): this run's medals, read once as it starts (settle.ts medalsFor, on the course's
   *  own length), so the grading, the best's pay and the boards can never take two readings of one run. */
  private runMedals: MedalThresholds | null = null;
  private bestPersisted = false;
  /** Your best as the run started: what this run is measured against, however often it persists. */
  private bestAtStart: BestRun | null = null;
  /** This run's time beat your best time. */
  private newBestTime = false;
  /** This run's wipeouts (free ones too), wall rides and rails, for its missions. */
  private tumbles = 0;
  private wallRides = 0;
  private lastWallTick = -1e9;
  private grinds = 0;
  private results: ResultsModel | null = null;
  /** Round 9 (U1): what opened since the title was last up, each said once on its door (titleIntro), and the lines
   *  whose door has been opened. (U4: kept in the save, SaveData.intros and introsSeen, so a "New" outlives a reload.) */
  private get intros(): TitleIntro[] {
    return this.save.data.intros ?? [];
  }
  /** A door with something new was opened: a run's "New" leaves the save; the day's news is marked opened for the day
   *  (the same news tomorrow is new again). */
  private introSeen(line: string): void {
    const d = this.save.data;
    if (this.intros.some((x) => x.line === line)) {
      const left = this.intros.filter((x) => x.line !== line);
      if (left.length) d.intros = left;
      else delete d.intros;
    } else {
      const key = `${dailyKey(new Date())} ${line}`;
      d.introsSeen = [...(d.introsSeen ?? []).filter((x) => x !== key), key].slice(-INTROS_SEEN_KEPT);
    }
    this.save.save();
  }
  /** Counts results cards shown and hidden: a card's first-frame sounds skip a card already gone. */
  private resultsSeq = 0;
  /** Results sounds asked for while the audio context is still waking after a rewarded ad (the ad
   *  muted it and the engine suspended it): played together once it runs, or dropped after
   *  WAKE_WAIT_MS. Same moment, same sound: the doubled coin and the landings it sets off play once. */
  private uiWaiting: Array<{ name: UiSound; detail?: number }> = [];
  private uiWaitSince = 0;
  /** Round 11 (first2): a run's start held for its first gate (liftStart): the reveal to show then, and the tick the gate
   *  was ridden (-1 not yet). */
  /** The last of a blizzard's bolts whose thunder has sounded (-1 none). */
  private thunder = -1;
  /** The run's weather, to say once it is under way (startRun sayWeather). */
  private weather: (() => void) | null = null;
  private startHold: { fire: (() => void) | null; at: number } | null = null;
  /** What this run has already credited to the save (a revive settles it again, by difference). */
  private settlement: Settlement | null = null;
  /** Round 8: what this run did that the spine settles (rank.ts SpineRun), gathered from the sim's events: named
   *  tricks (fresh the first time in the run), charms taken, named pairs found, showdowns won, set pieces met. */
  private spineFacts = { tricks: [] as Array<{ key: string; fresh: boolean }>, charms: [] as string[], synergies: [] as string[], showdownsWon: 0, moments: [] as Array<{ key: string; variant: number; won: boolean }> };
  /** Round 12, q4: the set pieces this run asked (reached.ts pieceAsked), by key. One not asked had no card, chip or
   *  result, so Details and the verdict never mark it missed (the spine still settles it, as before). */
  private piecesAsked = new Set<string>();
  /** Round 12, q4: this run's own number (1 for a save's first ride), as the HUD has it: a revive's mid-run settle counts
   *  the run in the save (settle.ts), and the save's count then runs one ahead (the critic's minor 3). */
  private runNoNow = 1;
  /** What this run's spine settle paid and granted: a revive's second settle takes it back first. */
  private spineSettlement: SpineSettlement | null = null;
  /** The Daily's or the Cup's medal, and whether Lanternfall was open by its Almanac page, as the run started. */
  private dayMedalAtStart = 0;
  /** What the save's medals were worth as the run started (medals.ts medalWorth): a run's rise on the one ladder. */
  private medalsAtStart = 0;
  private lanternfallPagedAtStart = false;
  /** Where the results' one button sends Run Again when it names another place: 'daily', or a duel's home. */
  private againTo: string | null = null;
  private passedThisRun = new Set<number>();
  /** Gifts earned for passing ghosts (kept out of the sim so live state matches replays). */
  private passBonus = 0;
  /** Mastery stars this run earned (shown on the card; each paid once). */
  private masteryFresh: string[] = [];
  /** Sky gates flown this run (mastery). */
  private gatesThisRun: number[] = [];
  private grudgeBeaten = false;
  private paused = false;
  private adPlaying = false;
  private last = performance.now();
  private time = 0;
  /** The title's key art (keyart.ts): the shot of the mountain picked, and the reel's window on its
   *  replays in ticks (it scans from..to for its opening and cuts back at end). */
  private shot: TitleShot = PLAIN_SHOT;
  private reel = { from: REEL_T0, to: REEL_T1, end: 60 * 45, staged: false };
  private attract = { tick: REEL_T0, focus: -1 };
  private ghostPoses = new Map<number, GhostPose | null>();
  /** Round 11 (the perf2 lane): each ghost's pose object, filled again each frame (pooledPose): a new one a ghost a frame
   *  was part of a run's garbage (notes/r11-perf2.md 2). Read only within the frame that fills it. */
  private readonly posePool = new Map<number, GhostPose>();
  private pooledPose(id: number): GhostPose {
    let p = this.posePool.get(id);
    if (!p) this.posePool.set(id, (p = emptyPose()));
    return p;
  }
  /** This frame's standings, computed once (the world's rival, the HUD pill and the hints read them). */
  private frameStandings: ReturnType<GhostManager['standings']> | null = null;
  private airTicks = 0;
  /** Round 11 (DECISIONS 444): the sim's tick when airTicks was last counted (airTicksAfter). */
  private airTickAt = 0;
  private hintTimer = 0;
  private hintShown: HintKind | null = null;
  /** Round 12 (q1): the lesson the Voice let stand (on screen), as last sent to the UI. */
  private hintSaid: HintKind | null = null;
  /** Round 12 (q1): a lesson done and still in sight (its check, the boost's cost), and until when (performance ms). */
  private hintTail: { k: HintKind; until: number } | null = null;
  /** Which teach-move hint shows, for how long, and the per-run caps (hints.ts). */
  private hints = new HintCoach();
  /** Round 11 (teach1): the teaching map's game half (teach.ts): the lantern on run 1, the first-time cards, the motes. */
  private teach = new Teacher();
  private hintLearned = false;
  private newBestThisRun = false;
  /** The grudge on this mountain as the run started: settleGrudge reads it again after a revive. */
  private grudgeAtStart: Grudge | null = null;
  /** The results' one rose line from the grudge settlement (null for none), and whether it settled
   *  the grudge or names a nemesis (it then outranks the event note). */
  private grudgeLine: string | null = null;
  private grudgeStrong = false;
  /** The stake the crash took (results: "with 4,960 on the line"). */
  private lostCombo = 0;
  /** This mountain's graveyards (graveyards.ts): the cairns the world places and the director's beat. */
  private graves: Graveyard[] = [];
  /** Lifetime ghosts passed as the run started (the results' unlocks are this run's, revive or not). */
  private markAtStart = 0;
  /** Held the button through a kicker's lip: the boosted-pop hint shows on the next approach. */
  private heldLip = false;
  /** Presentation time for shader bobs and wisps: scaled by the director's render scale in a run. */
  private renderTime = 0;
  /** The crash-phase ghost clock, in sim ticks past the crash, integrated from scaled render time. */
  private crashTicks = 0;
  /** Round 12 (q1): the Voice's clock (run ms): the sim's ticks while riding, and the crash beat's scaled render time
   *  while the sim stands at a wreck, so lines over the wreck show and waits run out; never back across a revive.
   *  The sim tick it last counted is voiceTick. */
  private voiceAt = 0;
  private voiceTick = 0;
  /** This run's stats that beat the lifetime record, noted before persistRun raises it. */
  private recordsThisRun = new Set<'bestCombo' | 'maxAir'>();
  /** Recent frame times in ms, for play-test scripts. */
  readonly frameTimes: number[] = [];
  /** Round 12 (the g1 lane, G5): `?fps`'s corner readout and a run's report card, a chunk of their own (ui/fpscard.ts). */
  private fps: import('../ui/fpscard').FpsCard | null = null;
  /** The GPU's frame times as they come in: the scaler's, and the report's (one function, made once). */
  private readonly onGpu = (ms: number): void => {
    this.scaler.gpu(ms);
    this.fps?.gpu(ms);
  };

  /** The page's root (the Long Night's beat between legs hangs from it). */
  private readonly root: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.platform = getPlatform();
    this.online = onlineFor(this.platform.kind);
    const code = this.online ? this.linkParam('r') : null;
    this.linkCode = code ? (this.online as Online).open(code) : null;
    const nameSeed = hashString(String(Date.now()) + Math.random());
    // (Round 9, dev server only: `?debug&save=<name>` loads a save fixture in a store of its own, devsave.ts. The
    // release compiles this away and ships no fixture.)
    // (Round 12, dev server only: a feel build that no fixture holds, none asked or none loaded, holds the save's key in
    // the page itself, and its tag names a fixture only if one loaded: feeldev.ts feelSave. The fixture's own line keeps
    // its dev gate on it, as tests/devsave.test.ts reads it.)
    if (import.meta.env.DEV) {
      let loaded: string | null = null;
      if (import.meta.env.DEV && DEV.has('save')) loaded = useFixture(this.platform.storage, DEV.get('save') ?? '');
      const held = feelSave(FEEL, loaded);
      if (held.hold) feelStorage(this.platform.storage);
      if (FEEL) FEEL.fixture = held.fixture;
    }
    this.save = new SaveStore(this.platform.storage, ghostName(new Rng(nameSeed)));
    this.log = new SessionLog(localStore(), () => Date.now(), { touch: matchMedia('(pointer: coarse)').matches, w: innerWidth, h: innerHeight, runs: this.save.data.runs });
    const guess = guessTier();
    const pref = this.save.data.settings.quality;
    const asked = DEV_ON && DEV.has('tier') ? (DEV.get('tier') as Tier) : null;
    const forced = asked && TIERS.includes(asked) ? asked : null;
    // (Round 10: the controller climbs by itself on a discrete GPU alone, and never mid-run: quality.ts climbCeiling.)
    this.tiers = new TierController(forced ?? (pref === 'auto' ? guess : pref), deviceClimbCeiling(guess));
    this.tiers.locked = forced !== null || pref !== 'auto';
    if (DEV.has('fps')) void import('../ui/fpscard').then((m) => (this.fps = new m.FpsCard(this.tiers, this.scaler, () => this.world.renderer, guess, forced, () => ({ mountain: mountainName(this.mountain.id), metres: this.run?.sim.distance ?? 0, finished: this.run?.sim.finished ?? false }))));
    this.mountain = this.savedMountain();
    if (DEV_ON && DEV.has('m')) this.mountain = MOUNTAINS[Number(DEV.get('m'))] ?? this.mountain;
    // (Round 12, q2, the critics' second recheck d6: on the dev server only, `?gate1=575` stands the mountain's first gate
    // there from run 2, as the window's table (charms.ts FIRST_GATE_Z) puts Lanternfall's on f3's branch, for a look before
    // its merge brings it.)
    if (import.meta.env.DEV && DEV.has('gate1')) (FIRST_GATE_Z as Record<string, number>)[this.mountain.id] = Number(DEV.get('gate1'));
    this.daily = dailyMountain(dailyKey(new Date()));
    // (Round 9, the ground lane: `?debug&seed=<hex>` rides a lab course, the Old Run's among them, in the Daily's place;
    // the day's own tagline is kept, so the title's daily rollover does not put the day's course back.)
    if (DEV_ON && DEV.has('seed')) {
      this.daily = { ...this.daily, seed: parseInt(DEV.get('seed') ?? '', 16) >>> 0 };
      this.mountain = this.daily;
    }
    this.cup = cupMountain(this.trialWeek());
    this.trial = trialFor(this.trialWeek());
    // (The hours lane: the world's first light is the hour picked for the mountain it opens on.)
    this.lightHour();
    // (Round 10, the load lane: the title's own mountain's records are asked for now, so they arrive while the world is
    // built and the reel has them by the first frame; pools.ts.)
    void loadPool(this.mountain.id);
    // (Round 10, the load3 lane: the World is built from its mountain's light, a chunk of its own (palette.ts loadLight),
    // so the light is asked for now and the rest of the boot is build(): at once when the light is in, else in start()
    // once it is. main.ts keeps the boot screen up until then.)
    this.lightAsk = loadLight(biomeForSeed(this.mountain.seed));
    if (lightReady(biomeForSeed(this.mountain.seed))) this.build();
  }

  /** Round 10, the load3 lane: the mountain's light asked for by the boot, and the boot's second half done. */
  private lightAsk: Promise<boolean>;
  private builtDone: () => void = () => {};
  /** Resolves once the World and the UI are built (main.ts takes the boot screen down then). */
  readonly built = new Promise<void>((res) => (this.builtDone = res));

  /** The boot's second half (the constructor's until round 10): the World, the UI and their wiring. */
  private build(): void {
    // (Round 11, the smooth1 lane: a save's first visit draws its snow lite until the full one is in, world.ts liteSnow:
    // a cold first visit's wait was the full snow's compile.)
    this.world = new World(this.root, this.mountain.seed, qualityFor(this.tiers.tier), { liteSnow: this.save.data.runs === 0, starter: this.shortNow(), core: CORE });
    if (DEV_ON) this.world.devPipe(DEV);
    this.applyLook();
    this.audio.setQuality(detailOf(this.tiers.tier));
    this.tiers.onChange = (t: Tier) => {
      const apply = (): void => {
        this.world.setQuality(qualityFor(t));
        this.audio.setQuality(detailOf(t));
        this.ui.setMirror(t !== 'low');
        this.scaler.reset();
        // (Round 11, the perf2 lane: the new tier's floor for the scaler, Medium's 0.85: quality.ts TIER_FLOOR.)
        this.scaler.setTier(t);
      };
      // (Round 10: a change on the title waits behind its veil while the new tier compiles, world.warm; between runs,
      // behind the results card, the scene holds its last picture meanwhile. Never in a run: quality.ts inRun.)
      if (this.phase === 'title' && !this.garagePlace) this.ui.titleVeil(this.mountain.id, mountainName(this.mountain.id), apply);
      else apply();
    };
    this.scaler.onChange = (k) => this.world.setRenderScale(k);
    // (Round 11, the perf2 lane: and the tier it holds the frame for, for its floor.)
    this.scaler.setTier(this.tiers.tier);
    this.gpuTimer = new GpuTimer(this.world.renderer.getContext());
    // The shop shows the real sled meshes, rendered once each by the main renderer.
    // The large preview seats the rider in the garage's hat and scarf: the look the save says is worn.
    setSledPortraits((id, seated) => {
      const d = this.save.data;
      return this.world.sledPortrait(id, seated, seated ? { hat: hatById(shelfState(d, 'hat').on).id, scarf: scarfById(shelfState(d, 'scarf').on) } : undefined);
    });
    this.input = new InputController(this.world.renderer.domElement);
    // (Round 12, dev server only: the feel build's input switches, and its tag.)
    if (import.meta.env.DEV && FEEL?.on) {
      if (FEEL.quickKeys) this.input.keyRamp = QUICK_KEY_RAMP;
      this.input.sens = FEEL.sens;
      feelTag(FEEL, FEEL.fixture);
    }
    this.ui = new UI(this.root, {
      onRide: () => this.ride(),
      onRunAgain: () => this.runAgain(),
      onRevive: () => this.revive(),
      onDouble: () => this.doubleGifts(),
      onChallenge: () => (this.squares && this.phase === 'results' ? this.shareToday() : this.shareChallenge()),
      onSavePicture: () => this.savePicture(),
      ...(this.online ? { onPostDaily: () => this.postDaily() } : {}),
      onRideHome: () => this.rideHome(),
      onWatchReel: () => this.watchReel(),
      onHome: () => this.home(),
      onPause: (p) => this.setPaused(p),
      onRestart: () => this.restart(),
      onSpirit: () => this.input.spiritTap(),
      onSelectMountain: (id) => this.selectMountain(id),
      // (Round 10: the travel veil holds while the new mountain compiles behind it, world.warm.)
      // (Round 10, the load3 lane: and for the new mountain's light first, showMountain.)
      whenWorldReady: () => this.lightWait.then(() => this.world.whenWarm()),
      // (Round 10, the smooth2 lane: the compile behind the veil and how far through it is, for the title's wait.)
      worldWarm: () => ({ warming: this.world.warming, share: this.world.warmProgress() }),
      onDaily: () => this.selectMountain('daily'),
      onCup: () => this.selectMountain('cup'),
      onRoomOpen: (door) => {
        this.log.add('open', { what: door });
        this.roomOpening(door);
      },
      // (The trials lane: the Cup's card's two halves under Ride, the week's Cup or its Trial.)
      onTrial: (on) => this.pickTrial(on),
      onSettings: (s) => this.applySettings(s),
      // (Round 9: the garage is a place, opened at a piece when the results' "Ready in the shop" names one.)
      onOpenSleds: (piece?: string) => void this.openGarage(piece),
      // Round 8: the books (the title's Rider Rank card and the album's count, and their tabs) and the results' beats.
      onOpenAlmanac: () => this.ui.showAlmanac?.(this.almanacWithModes()),
      // (The modes lane: the title's mirror toggle, and an Almanac page's Ride for a mirror or the Long Night.)
      onMirror: (on) => this.pickMirror(on),
      // (The hours lane: the title's pick of the day or the mountain's other hour.)
      onHour: (on) => this.pickHour(on),
      onRideMode: (mode) => this.rideMode(mode),
      onOpenAlbum: () => this.openAlbum(),
      // (Round 9: a door's "New" was read: the next thing new may take its door.)
      onIntroSeen: (line) => this.introSeen(line),
      onResultsBeat: (kind, i) => this.resultsBeat(kind, i),
      // Round 8 (the photo lane): photo mode, from pause and from the results.
      onPhoto: () => this.openPhoto(),
      // (Round 8, G11, the share lane: the reel saved as a clip, where the browser can record the canvas.)
      onSaveClip: canRecordClip() ? () => this.saveClip() : undefined,
      onOpenSettings: () => this.ui.showSettings(this.settingsModel()),
      onUiSound: (k) => {
        this.audio.unlock();
        this.audio.ui(k);
      },
    });
    // (Round 12, q1: a first-time card cleared before it was ever on stage is not met: the next moment asks again.)
    this.ui.onFirstUnshown = (what) => this.teach.unmet(what, this.save.data.hints);
    // Low draws no rear-view picture, so the avalanche unit closes up to its chip and meter.
    this.ui.setMirror(this.tiers.tier !== 'low');
    this.wireInput();
    this.wirePlatformEvents();
    this.applyAudioSettings();
    this.builtDone();
  }

  async start(): Promise<void> {
    // (Round 11, after the sitting, DECISIONS 447: the sound's samples asked of a worker of their own first, off the page's
    // thread, so they are made long before a Ride; on the page they were begun at the compile's end, and a Ride clicked
    // at once made the rest in its gesture, 0.58 s at 4x. engine.ts samplesOff.)
    this.audio.makeSamples();
    // (Round 10, the load3 lane: a mountain whose light is not in yet is built once it is, build.)
    if (!this.world) {
      const b = biomeForSeed(this.mountain.seed);
      for (let i = 0; !(await this.lightAsk) && i < 20; i++) {
        await new Promise((res) => setTimeout(res, 500));
        this.lightAsk = loadLight(b);
      }
      this.build();
    }
    this.ui.setLoading(0.2);
    // First frame immediately: the title scene renders while the SDK loads.
    requestAnimationFrame((t) => this.frame(t));
    // (Round 10: loading starts now; the platform holds it and the SDK hears it the moment init settles.)
    this.platform.loadingStart();
    this.enterTitle();
    // (Round 10, DECISIONS 419 and 424: the world's first compile is most of a first visit's wait, 9 to 12 s cold on
    // the owner's laptop and under a second on a return. The title opens under its veil, in the place's own air with
    // its name, the bar filling with the compile (frame), and the veil sweeps off the picture once Ride rides. No title
    // with no picture behind it.)
    this.booting = true;
    if (this.world.warming) this.ui.titleVeil(this.mountain.id, mountainName(this.mountain.id), () => {});
    // (Round 11, the smooth4 lane: the sound's device is opened under the veil, as the compile under it ends. Making the
    // context is the device's opening, one call nothing can slice: the queue's turn for it came as the veil went, a held
    // frame of 83 to 100 ms on the title's first moments, and a press before it opened it in its own gesture. The veil's
    // wait is on the same promise, asked for later, so it goes after (notes/r11-smooth4.md 3).)
    if (this.world.warming) void this.world.whenWarm().then(() => this.audio.prepare());
    // (Round 10, the load lane: what the first script leaves out comes once the first frame is up, a piece per idle
    // moment, later.ts: what a Ride needs, then the sound engine (so a tap only resumes it), the other mountains' records.)
    // (Round 11, the smooth1 lane: what a Ride waits for, the director, the run's worlds and the run's UI, is asked for as
    // the first frame lands, two frames from now, not on idle time: at 4x the title's first frames left no idle moment
    // for a second and more, and a Ride clicked at once waited on them, notes/r11-perf.md 5. Their loaders are shared,
    // so the queue's turns below find them asked for.)
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        void this.loadDirector();
        void this.loadRunWorlds();
        void this.ui.loadRun();
      }),
    );
    later(() => this.loadDirector());
    later(() => this.loadRunWorlds());
    // (Round 10, the load3 lane: every mountain's light, so a switch finds its own in, palette.ts loadLights.)
    later(() => loadLights());
    // (Round 10, the load2 lane: the sheets, then the run's UI and the results, ui.ts loadMenus and loadRun.)
    later(() => this.ui.loadMenus());
    later(() => this.ui.loadRun());
    // (Round 11, the smooth4 lane: the HUD laid out once out of sight, so its first coming up, on the run's first picture,
    // is cheap: ui.ts warmHud.)
    later(() => this.ui.warmHud());
    later(() => this.audio.prepare());
    for (const id of POOL_IDS) later(() => loadPool(id));
    later(() => this.loadPhoto());
    openLater();
    await this.platform.init();
    this.save.rebind(this.platform.storage);
    // (Round 10: the share of the game done, sent at start as the SDK asks, from the save the platform holds.)
    this.platform.reportCompletion(completionPercent(this.save.data));
    // (Round 9, dev server only: `?debug&gifts=<n>` sets the wallet once the platform's save is read, so the owner's
    // play route can buy and fit in the garage on a fixture. The release compiles this away.)
    if (import.meta.env.DEV && DEV.has('gifts')) this.save.data.gifts = Math.max(0, Math.floor(Number(DEV.get('gifts')) || 0));
    // The platform's save may differ from the local one: wear what it says (paint, hat, scarf, trail, sound).
    this.applyLook();
    if (this.platform.muteAudio) this.audio.setMuted('sdk', true);
    this.applyAudioSettings();
    const user = await this.platform.getUser().catch(() => null);
    if (user?.username && this.save.data.runs === 0) this.save.data.name = user.username.slice(0, 16);
    // (A short link: its run is waited for, a few seconds at most, before the title that names it stands.)
    const short = await this.linkCode;
    this.readChallenge(short);
    // (Round 10: the platform keeps the answer; ads.ts reads it for the results' offer or its notice.)
    await this.platform.hasAdblock().catch(() => false);
    // (The CrazyGames loading ends when the title can be ridden, not when the SDK settles: DECISIONS 419. A compile the
    // platform's save set off, its look, is waited for too.)
    while (this.world.warming) await this.world.whenWarm();
    this.platform.loadingStop();
    if (this.linkStart) await this.startFromLink();
    this.booting = false;
    this.ui.setLoading(null);
    this.refreshTitle();
    // (Said once the title can be seen: under the loading screen it came and went unread.)
    if (this.linkCode && short === null) this.ui.toast(tl('reel.toast.codeGone'), 'info', tl('reel.toast.codeWhat'));
    // (Round 11, the smooth1 lane: the shop's portraits are drawn when the garage first opens, openGarage, not here. On
    // the title each one's PNG encode read its canvas back on the GPU process, 212 to 447 ms of it in the title's first
    // seconds, which held up the frames queued behind it: notes/r11-perf.md 3g.)
    // (The modes lane: ?night rides a Long Night from its first leg, ?legs=N with N legs whatever the save holds.)
    if (DEV_ON && DEV.has('autoride')) {
      if (DEV.has('night')) this.rideNight();
      else this.ride();
    }
    // A link to the Cup is waiting on the Cup's rivals, so those go first this once.
    if (this.mountain === this.cup) this.generateCup(() => this.generateDaily());
    else this.generateDaily();
  }

  /** A friend's link (DECISIONS 520): the start line is set behind the loading card, and the card lifts on the count. */
  private async startFromLink(): Promise<void> {
    this.linkStart = false;
    if (this.mountain === this.daily && !this.dailyReady) this.generateDaily();
    const ok = await Promise.all([this.dailyAsk, loadPool(this.hillId()), this.loadDirector(), this.loadRunWorlds(), this.ui.loadRun(), loadLights([biomeForSeed(this.mountain.seed)])]);
    if (!ok.slice(1).every(Boolean) || this.rivalsComing()) return;
    while (this.world.warming) await this.world.whenWarm();
    if (this.phase !== 'title') return;
    this.countIn = COUNT_IN_S;
    this.ride();
    // (Three pictures of the run drawn, or a moment gone: the title then stands instead.)
    const t0 = performance.now();
    for (let seen = 0; seen < 3 && performance.now() - t0 < 6000; ) {
      await new Promise((r) => requestAnimationFrame(r));
      if (this.phase !== 'title') seen++;
    }
  }

  /** Seconds left before a friend's race starts: the run stands at the line, their ghost beside you, while it counts. */
  private countIn = 0;

  private stepCount(dt: number): void {
    if (this.countIn <= 0 || this.booting || this.paused) return;
    const was = Math.ceil(this.countIn);
    if (this.countIn === COUNT_IN_S) {
      const f = this.friendGoal();
      this.ui.countIn(was, f ? (f.standing.time !== null ? ty('today.why.friendTime', { name: f.name, time: clock(f.standing.time) }) : ty('today.why.friendBare', { name: f.name })) : null);
    }
    this.countIn = Math.max(0, this.countIn - Math.min(dt, 0.1) / COUNT_BEAT_S);
    const now = Math.ceil(this.countIn);
    if (now === was) return;
    this.ui.countIn(now, null);
    this.audio.ui(now > 0 ? 'tap' : 'go');
  }

  /** Today's Race's riders (DECISIONS 520): twelve stored for its hill and its sled, a small file of their own. */
  private generateDaily(): void {
    const daily = this.daily;
    this.dailyAsk = loadDay(daily.hill, daily.sled).then((g) => {
      // A tab left open past UTC midnight may have moved on to the next day's race meanwhile.
      if (daily !== this.daily || g.length === 0) return;
      this.dailyTimes = dayTimes(g);
      this.dailyPool = withSlowRiders(g, daily.tagline);
      this.dailyReady = true;
      if (this.mountain === daily) this.showMountain();
      if (this.phase === 'title') this.refreshTitle();
      if (this.cupSoon()) this.generateCup();
    });
  }

  /** Round 10, the load lane: the session's first run is over (its results are up). */
  private firstRunDone = false;
  /** Round 12 (the g1 lane, G3): when the results last came up (a frame's time), by whatever way (resultsUp): the bot
   *  jobs wait JOBS_AFTER_RESULTS_MS from it (ghosts.ts jobsWait). */
  private resultsAt = -Infinity;

  /** The results come up (a run's end, the reel's, the ride home's): the phase, and the time the bot jobs wait from. */
  private resultsUp(): void {
    this.phase = 'results';
    this.resultsAt = this.last;
  }

  /** Whether the week's Cup's rivals are made now, after the Daily's, or wait for the session's first results: its bot
   *  runs take a core for seconds, and a cheap device's first ride needs them all (DECISIONS 412). A link to the Cup and a
   *  save that has ridden a Cup before still have them made at once, as before. */
  private cupSoon(): boolean {
    return this.firstRunDone || this.cupWanted || this.mountain === this.cup || this.save.data.cup !== undefined;
  }

  /** Round 10 (DECISIONS 428): the Daily's room was opened this session, so the Cup it names is asked for now: from run
   *  15 it said "Ride the Cup once to join this week's league." with no button until the session's first results. */
  private cupWanted = false;

  /** Reads the day's board (a minute old at most), for its room and its field. Nothing of yours is sent. */
  private askBoard(fresh = false): void {
    if (!this.online || (!fresh && this.last - this.dayBoardAt < 60_000)) return;
    this.dayBoardAt = this.last;
    const day = this.daily.tagline;
    this.dayMine = readMine(deviceStore(), day);
    void this.online.board(day).then((b) => {
      if (!b || day !== this.daily.tagline) return;
      this.dayBoard = b;
      if (this.phase === 'title') this.refreshTitle();
    });
  }

  /** Posts this Daily finish to the day's board, on the player's press: its inputs and no name. Its place then stands
   *  where the button was. */
  private postDaily(): void {
    const run = this.run;
    const was = this.results;
    if (!this.online || !run || !was?.post) return;
    const day = this.daily.tagline;
    const ticks = run.sim.s.finishTick;
    const store = deviceStore();
    void this.online.post(day, boardRecord(run.toRecord('')), riderToken(store)).then((p) => {
      if (p) {
        this.dayMine = { day, rider: p.rider, ticks };
        keepMine(store, this.dayMine);
        this.askBoard(true);
      } else this.ui.toast(trR('results.post.failed'), 'info', trR('results.post.again'));
      if (this.phase !== 'results' || !this.results || this.run !== run) return;
      this.results = { ...this.results, post: p ? { place: p.place, of: p.of } : {} };
      this.ui.updateResults(this.results);
    });
  }

  /** Whether this run is one the day's board takes: today's Daily, finished, and faster than the one you have there. */
  private postable(sim: Sim): boolean {
    if (!this.online || this.mountain.id !== 'daily' || !this.run || !sim.finished) return false;
    const day = this.daily.tagline;
    this.dayMine = readMine(deviceStore(), day);
    return boardRefuses(this.run.toRecord(''), day) === null && (!this.dayMine || sim.s.finishTick < this.dayMine.ticks);
  }

  /** A title room is opening: the Daily's room asks for the week's Cup's rivals (generated once the Daily's are in). */
  private roomOpening(door: TitleDoor): void {
    if (door === 'events') this.askBoard();
    if (door !== 'events' || this.cupWanted) return;
    this.cupWanted = true;
    if (this.dailyReady && !this.cupAsked) this.generateCup();
  }

  /** The week's rivals, the Daily's way (a worker of their own, so a race never queues behind them),
   *  once the Daily's are done. Bot runs are the same work every day: a phone only does one at a time. */
  private generateCup(after?: () => void): void {
    const cup = this.cup;
    if (this.cupAsked === cup.tagline) return;
    this.cupAsked = cup.tagline;
    void this.ghosts.generatePool(cup.seed, 10, hashString(cup.tagline), 16, 60 * 60 * 3.5).then((g) => {
      after?.();
      if (cup !== this.cup) return;
      this.cupPool = withSlowRiders(g, cup.tagline);
      this.cupReady = g.length > 0;
      if (this.mountain === cup) {
        // A link opened the title here. With no rivals there is no Cup to ride, so nothing offers it.
        if (!this.cupReady) this.mountain = this.savedMountain();
        this.showMountain();
      }
      if (this.phase === 'title') this.refreshTitle();
      this.generateTrial();
    });
  }

  // ---------------------------------------------------------------- the trials lane: the week's Trial

  /** This week (dev: `?debug&week=2026-W50` rides another week's Cup and Trial, for captures and play-tests). */
  private trialWeek(): string {
    const w = DEV_ON ? DEV.get('week') : null;
    return w && /^\d{4}-W\d{2}$/.test(w) ? w : weekKey(new Date());
  }

  /** Trials open on the Almanac's page 35, or once The Twelve are behind you (the crown): somewhere to go after them.
   *  Either way every mountain, mirror and charm gate is open by then. A friend's link to this week's Trial opens it
   *  for that link. (Dev: `?debug&trials` or `&week=`.) */
  private trialsOpen(): boolean {
    const d = this.save.data;
    return featureOpen(d, 'trials') || d.twelve?.crowned === true || this.trialLink || (DEV_ON && (DEV.has('trials') || DEV.has('week')));
  }

  /** The week's Trial field in the worker, after the Cup's (the Daily's, then the Cup's, then this, so they never race
   *  for the CPU), once Trials are open. Its riders ride the race; each one's figure on the week's measure sets the
   *  medal's targets. */
  private generateTrial(): void {
    if (!this.trialsOpen() || !this.cupAsked) return;
    const t = this.trial;
    if (this.trialAsked === t.week) return;
    this.trialAsked = t.week;
    void this.ghosts.generateTrial(t.week, 60 * 60 * 3.5).then(({ ghosts, tallies }) => {
      if (t !== this.trial) return;
      this.trialPool = withSlowRiders(ghosts, `trial/${t.week}`);
      this.trialGoals = trialTargets(t.measure, tallies.map((x) => trialValue(t.measure, x)));
      this.trialReady = ghosts.length > 0 && this.trialGoals !== null;
      // (Round 12, the j1 lane: a field can land in a run now, its job let finish beside it. An empty one puts the pick
      // down wherever it lands, so Ride never waits on a Trial that will not come; the title redraws only on the title.)
      const picked = this.trialPick;
      if (picked && !this.trialReady) this.trialPick = false;
      if (picked && this.phase === 'title') this.showMountain();
      if (this.phase === 'title') this.refreshTitle();
    });
  }

  /** The Trial this moment is about: the one a run rides, else the one the title has picked. */
  private trialHere(): Trial | null {
    return this.trialRun ?? (this.trialPick && (this.phase === 'title' || this.phase === 'boot') ? this.trial : null);
  }

  /** The title's pick between the week's Cup and its Trial (the Cup card's two halves under Ride). The Trial travels to
   *  its mountain, at its hour; never mirrored on the title, as no mountain is. */
  private pickTrial(on: boolean): void {
    if (this.phase !== 'title') return;
    if (on) {
      if (!this.trialReady) return;
      this.trialPick = true;
      this.mountain = trialMountain(this.trial);
    } else {
      this.trialPick = false;
      this.mountain = this.cupReady ? this.cup : this.savedMountain();
    }
    this.showMountain();
    this.refreshTitle();
  }

  /** The week's Trial as the title shows it. */
  private trialModel(): TitleTrial {
    const t = this.trial;
    const d = this.save.data;
    const g = this.trialGoals;
    const best = d.trials?.[t.week]?.best;
    return {
      week: weekNumber(t.week),
      mountain: t.mountain,
      name: trialWords(t).name,
      rule: trialWords(t).rule,
      ready: this.trialReady,
      on: this.trialPick,
      medal: trialMedalNow(d.trials, t.week),
      best: best !== undefined ? figureShort(t.measure, best) : null,
      targets: g ? [figureShort(t.measure, g[0]), figureShort(t.measure, g[1]), figureShort(t.measure, g[2])] : null,
      unit: t.measure === 'score' ? ttr('trial.unit.points') : t.measure === 'perfects' ? ttr('trial.unit.perfects') : '',
      left: daysLeftWords(t.week, Date.now()),
    };
  }

  /** The mountain the save last picked. */
  private savedMountain(): MountainDef {
    const m = MOUNTAINS.find((x) => x.id === this.save.data.mountain);
    return m && this.isOpen(m) ? m : MOUNTAINS[0];
  }

  /** Whether a named mountain is open: by ghosts passed, the finale by The Twelve (twelve.ts). In dev,
   *  `?debug&m=N` opens the one it asks for whatever the save holds. */
  private isOpen(m: MountainDef): boolean {
    return mountainOpen(this.save.data, m) || (DEV_ON && DEV.has('m') && MOUNTAINS[Number(DEV.get('m'))] === m);
  }

  /** The duel a run on the selected mountain is (twelve.ts): the next rider's home ground, or the last
   *  race. Never on a Daily or a Cup, and a friend's challenge on this mountain rides instead. */
  private duelHere(): Duel | null {
    const mi = MOUNTAINS.indexOf(this.mountain as MountainDef);
    if (mi < 0 || this.linkFriend()) return null;
    // (The Twelve ride their own ground as it stands: never on a mirror, a leg of the Long Night or a Trial.)
    if (this.night || this.mirrorHere() || this.trialHere()) return null;
    // (The first duel waits for the second run: one idea at a time, twelve.ts FIRST_DUEL_RUN.)
    return duelOn(this.save.data.twelve, mi, (i) => this.isOpen(MOUNTAINS[i]), this.save.data.runs);
  }

  /** The card art a named mountain wears: its course's biome, the finale its own. */
  private cardArt(m: MountainDef): MountainCard['biome'] {
    return m.finale ? 'lantern' : biomeForSeed(m.seed);
  }

  /** The Twelve as the title shows it: the card (who rides next) and the ladder. */
  private twelveModel(): TitleTwelve {
    const t = this.save.data.twelve;
    const open = (i: number): boolean => this.isOpen(MOUNTAINS[i]);
    const next = this.duelHere() ?? nextDuel(t, open);
    const rung = (r: (typeof TWELVE)[number]): TwelveRung => {
      // (Round 10, the load lane: read from the pools' index, so the title has it before the records are in.)
      // (A time your own best there has beaten is no longer one to beat.)
      const ground = groundOf(r);
      const theirs = groundTime(r);
      const yours = this.save.data.best[MOUNTAINS[ground].id]?.time ?? 0;
      const time = theirs !== null && yours > 0 && yours <= theirs && !hasBeaten(t, r.key) ? null : theirs;
      const state: TwelveRung['state'] = hasBeaten(t, r.key) ? 'beaten' : next?.kind === 'duel' && next.rider === r ? 'next' : open(ground) ? 'open' : 'locked';
      return { key: r.key, name: r.name, hat: r.hat, emblem: r.emblem, accent: r.accent, bio: twelveBio(r.key), mountain: mountainName(MOUNTAINS[ground].id), time: time === null ? null : clock(time), state };
    };
    const waits = waitingRider(t, open);
    const at = next ? MOUNTAINS[duelMountain(next)] : null;
    // (Round 9: whether the next run on that ground is the duel: the first waits for a save's third run, so Ride never
    // says "Duel" for a run that is not one.)
    const rides = at !== null && duelOn(t, MOUNTAINS.indexOf(at), open, this.save.data.runs) !== null;
    return {
      beaten: t?.beaten.length ?? 0,
      of: TWELVE.length,
      tally: tallyLine(t),
      next: next?.kind === 'duel' && at ? { ...rung(next.rider), mountainId: at.id, here: this.mountain === at } : null,
      final: next?.kind === 'final' && at ? { mountainId: at.id, mountain: mountainName(at.id), here: this.mountain === at } : null,
      waiting: waits ? { rider: rung(waits), opens: lockText(this.save.data, MOUNTAINS[groundOf(waits)]).replace(/\s+to unlock$/, '') } : null,
      hook: gateLine(t, almanacOpens(this.save.data, 'lanternfall')),
      crowned: t?.crowned === true,
      rungs: TWELVE.map(rung),
      rides,
    };
  }

  /** Round 9 (U1): the title's one thing new, said once: the newest system or piece a run opened, else the day's news
   *  when it is news (a new month's chapter, the day's contracts, a move in the Cup's league), until its door is opened.
   *  The flame's days are on the Daily and Cup door already. */
  private titleIntro(news: string | null): TitleIntro | null {
    const day: TitleIntro | null = news && /^New this month/.test(news) ? { door: 'progress', line: news } : news && /goals today|division|Trial:/.test(news) ? { door: 'events', line: news } : null;
    // (U4: the day's news first, until its door is opened today; then the newest a run opened, until its door is.)
    if (day && !(this.save.data.introsSeen ?? []).includes(`${dailyKey(new Date())} ${day.line}`)) return day;
    const run = this.intros;
    return run.length > 0 ? run[run.length - 1] : null;
  }

  /** Something new behind one of the title's doors, said on it until it is opened. */
  private introduce(i: TitleIntro): void {
    if (!this.intros.some((x) => x.line === i.line)) this.save.data.intros = [...this.intros, i].slice(-INTROS_KEPT);
  }

  /** Round 10 (W3, reached.ts): the systems reached since the last title, each said once on its door, the first of them
   *  shown first (the title shows the newest "New"). */
  private keepReached(): void {
    const d = this.save.data;
    const was = d.reached;
    const due = noteReached(d, this.daily.tagline);
    for (const s of due.filter((x) => !UNSAID.includes(x)).reverse()) {
      const i = introOf(s, d);
      if (!this.intros.some((x) => x.line === i.line)) d.intros = [...this.intros, i].slice(-INTROS_KEPT);
    }
    if (due.length || d.reached !== was) this.save.save();
  }

  /** A link opened this Daily or Cup before its rivals were generated: its title stands, Ride waits. */
  private rivalsComing(): boolean {
    return (this.mountain === this.daily && !this.dailyReady) || (this.mountain === this.cup && !this.cupReady) || (this.trialPick && !this.trialReady);
  }

  /** Today's Daily Mountain, recomputed on every title entry (a tab left open past UTC midnight). */
  private refreshDaily(): void {
    const today = dailyMountain(dailyKey(new Date()));
    if (today.tagline === this.daily.tagline) return;
    const wasDaily = this.mountain === this.daily;
    this.daily = today;
    this.dayBoard = null;
    this.dayBoardAt = -Infinity;
    this.dailyPool = [];
    this.dailyTimes = [];
    this.dailyReady = false;
    this.todayPicture = null;
    // (The three tries are new, and what yesterday came to is kept for the title to say.)
    rollDay(this.save.data, today.tagline);
    if (wasDaily) this.mountain = this.savedMountain();
    // A new day can be a new week.
    const week = cupMountain(this.trialWeek());
    if (week.tagline !== this.cup.tagline) {
      if (this.mountain === this.cup) this.mountain = this.savedMountain();
      this.cup = week;
      this.cupPool = [];
      this.cupReady = false;
    }
    // (And a new week a new Trial.)
    const trial = this.trialWeek();
    if (trial !== this.trial.week) {
      if (this.trialPick) this.mountain = this.savedMountain();
      this.trial = trialFor(trial);
      this.trialPool = [];
      this.trialGoals = null;
      this.trialReady = false;
      this.trialPick = false;
    }
    this.generateDaily();
  }

  // ------------------------------------------------------------------ wiring

  private wireInput(): void {
    // The pad: the menus get the first turn at its presses, and the glyphs on screen follow the last input used.
    // (Round 10: while an ad is asked for or plays, nothing a press does reaches the game or the menus: ads.ts.)
    this.input.onPadMenu((p) => (this.ads.busy ? true : this.ui.padMenu(p)));
    this.input.onMode((m) => this.ui.inputModeChanged(m));
    this.input.onPress((source, code) => {
      this.askRide();
      this.audio.unlock();
      if (this.ads.busy) return;
      if (this.ui.modal && this.phase !== 'results') return;
      // On the title and the results only Space (Enter below) and a click or tap start a run: Shift is
      // an action key in a run, and Shift+Tab there only moves focus.
      if ((this.phase === 'title' || this.phase === 'results') && !startsFromMenu(source, code)) return;
      if (this.phase === 'title' && !this.ui.modal) this.ride();
      else if (this.phase === 'crashed' && performance.now() - this.crashTime > 350) this.showResults();
      else if (this.phase === 'finished' && performance.now() - this.crashTime > FINISH_SKIP_MS) this.showResults();
      else if (this.phase === 'results' && performance.now() - this.crashTime > AGAIN_AFTER_MS) this.runAgain();
    });
    window.addEventListener('keydown', (e) => {
      this.askRide();
      this.audio.unlock();
      if (e.code === 'KeyP' && (this.phase === 'run' || this.paused)) this.setPaused(!this.paused);
      // R holds the run with Restart in hand, and R again takes it: two presses, for it stands beside E, the boost.
      if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && this.phase === 'run' && !this.photo && !this.night) {
        // (Never from under a sheet over the card, its Settings or How to Ride: the run would go unseen.)
        if (!this.paused) this.setPaused(true, true, 'first');
        else if (this.ui.pauseOnTop) this.restart();
      }
      // Riding home: Backspace, P (or Escape) goes straight back to the card. (Round 10: Backspace too, so nothing
      // needs Escape, which leaves fullscreen first on CrazyGames.)
      if ((e.code === 'Escape' || e.code === 'KeyP' || e.code === 'Backspace') && this.phase === 'home') this.endHome();
      if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat) {
        if (this.phase === 'title' && !this.ui.modal) this.ride();
        else if (this.phase === 'results') this.runAgain();
      }
    });
    // (Round 10, the load2 lane: a press on the title asks for what a Ride waits for before the sound's first unlock,
    // which opens the audio device in the same gesture, so the fetches run while it opens: askRide.)
    window.addEventListener(
      'pointerdown',
      () => {
        this.askRide();
        this.audio.unlock();
      },
      { capture: true },
    );
    document.addEventListener('visibilitychange', () => {
      const hidden = document.hidden;
      this.log.add(hidden ? 'hide' : 'show', hidden && this.phase === 'run' && this.run ? { z: this.run.sim.distance } : {});
      this.audio.setMuted('hidden', hidden);
      // (A clip being taken holds while the page is hidden: no frames are drawn, so none may be recorded.)
      this.clip?.hold(hidden);
      if (hidden) {
        this.input.releaseAll();
        // The platform handles focus and visibility itself, so this pause must not send gameplayStop.
        if (this.phase === 'run' && !this.paused) this.setPaused(true, false);
      }
      this.last = performance.now();
    });
  }

  private wirePlatformEvents(): void {
    this.platform.onAdPlaying((playing) => {
      this.adPlaying = playing;
      this.audio.setMuted('ad', playing);
      this.input.releaseAll();
      adWaitPlaying(playing);
    });
    // (Round 10: the UI is blocked from the moment an ad is asked for until it ends, either way.)
    this.platform.onAdBusy((busy) => {
      adWait(busy);
      this.input.releaseAll();
    });
    this.platform.onSettingsChange((s) => this.audio.setMuted('sdk', s.muteAudio));
  }

  private applyAudioSettings(): void {
    const s = this.save.data.settings;
    this.audio.setVolumes({ master: s.master, music: s.music, sfx: s.sfx });
  }

  /** Reads the challenge link, through either path to it (the SDK's invite param, or `?c=`). A link
   *  from an older build still counts: its rider's distance is the target on its mountain. A link from
   *  today's Daily or this week's Cup opens it at once, ahead of its rivals (Ride waits for those). */
  private readChallenge(short: string | null = null): void {
    const raw = short ?? this.linkParam('c');
    if (!raw) return;
    const before = this.mountain;
    const link = readChallengeLink(raw);
    if (link?.ghost) this.challenge = { record: link.ghost, attempts: 0 };
    // A reel sent as a link (round 7): the same record, with a word to say "watch it first".
    const at = link?.ghost ? linkPlace(link.ghost, this.daily, [...MOUNTAINS, this.cup]) : (MOUNTAINS.find((q) => q.seed === link?.old?.seed) ?? null);
    if (link?.ghost && this.linkParam('reel') === '1' && at) this.linkReel = link.ghost;
    if (link?.old) this.oldLink = link.old;
    const m = at;
    if (m) this.mountain = m;
    // (The trials lane: a link to a run of this week's Trial opens the Trial, so the friend's ghost and you race the
    // same rules; it opens it for that link on a save that has not opened Trials yet.)
    const g = link?.ghost;
    const t = this.trial;
    if (g && m && g.seed === trialMountain(t).seed && g.chaos.mood === t.chaos.mood && g.chaos.event === t.chaos.event && g.chaos.seed === t.chaos.seed && (g.charmPool ?? -1) === t.charmPool) {
      this.trialLink = true;
      this.trialPick = true;
    }
    // (DECISIONS 520: a friend's run goes straight to the start line beside them, and is kept, so it can be raced again
    // without its link. A day whose three tries are used shows how it stands instead.)
    if (g && m && m !== this.cup && !this.trialPick) {
      const time = recordStanding(g).time;
      const d = this.save.data;
      if (time !== null && g.name && g.name !== d.name) {
        keepFriend(d, { key: m === this.daily ? `daily:${this.daily.tagline}` : m.id, name: g.name, time, record: recordToString(g) });
        this.save.save();
      }
      this.linkStart = !this.linkReel && (m !== this.daily || triesLeft(d, this.daily.tagline) > 0);
    }
    // The title was built before the link was read: rebuild its course and reel on the link's mountain.
    if (this.mountain !== before) this.showMountain();
  }

  /** A friend's link opens on the start line beside their ghost: no title, no menus (start). */
  private linkStart = false;

  /** A word of the link this page was opened by, through either path to it. */
  private linkParam(name: string): string | null {
    return this.platform.getInviteParam(name) ?? new URLSearchParams(location.search).get(name);
  }

  /** The title's scene and sound, rebuilt on the selected mountain. */
  private showMountain(): void {
    if (this.phase !== 'title') return;
    // (Round 10, the load3 lane: a mountain's light is a chunk of its own, palette.ts loadLight, all of them asked for
    // once the title is up. A switch that comes before its light waits for it, under the travel veil, whenWorldReady.)
    const m = this.mountain;
    if (!lightReady(biomeForSeed(m.seed))) {
      this.lightWait = loadLight(biomeForSeed(m.seed)).then((ok) => {
        if (this.phase !== 'title' || this.mountain !== m) return;
        if (!ok) return void window.setTimeout(() => this.showMountain(), 500);
        this.showMountain();
        this.refreshTitle();
      });
      return;
    }
    this.applyHour();
    // (Round 11, the smooth1 lane: no tier step judged on a switch's first 10 s, whatever its first frames cost, and none
    // taken on the title until the player rides: quality.ts hold, switchHeld.)
    this.tiers.hold(10);
    this.switchHeld = true;
    this.world.setCourse(this.mountain.seed, this.shortNow(), CORE);
    // (The trials lane: the Trial picked is shown in its sky, so the title shows what its name says.)
    this.world.setMood(this.trialPick ? this.trial.chaos.mood : Mood.None);
    this.audio.setMood(Mood.None, biomeForSeed(this.mountain.seed), this.hillId());
    this.setAttractField();
  }

  /** The named mountain underfoot: Today's Race is ridden on one of them, in its light, its music and its picture. */
  private hillId(): string {
    return this.mountain === this.daily ? this.daily.hill : this.mountain.id;
  }

  /** Round 10, the load3 lane: a switch waiting on its mountain's light (showMountain); the travel veil waits on it. */
  private lightWait: Promise<unknown> = Promise.resolve();

  // ------------------------------------------------------------------ title

  private enterTitle(): void {
    this.leavePhoto(false);
    this.keepShots(true);
    this.shots = null;
    this.phase = 'title';
    this.paused = false;
    this.run = null;
    this.loop = null;
    this.endNight();
    // (A Trial's run is over; the title keeps the Trial picked if it was.)
    this.trialRun = null;
    this.trialOut = null;
    this.refreshDaily();
    this.applyHour();
    this.world.setCourse(this.mountain.seed, this.shortNow(), CORE);
    this.world.setMood(this.trialPick ? this.trial.chaos.mood : Mood.None);
    // (The title is the mountain's key art, composed for the logo's side: it is never shown mirrored. The toggle says
    // what Ride rides.)
    this.input.mirrored = false;
    if (this.dir) this.dir.mirrored = false;
    this.applyMirror(false);
    this.audio.setScene('title');
    this.audio.setMood(Mood.None, biomeForSeed(this.mountain.seed), this.hillId());
    this.ui.hideHud();
    // (Round 11, smooth4: a run left before its first picture does not bring the HUD up later.)
    this.hudDue = null;
    this.hideResults();
    this.setAttractField();
    this.refreshTitle();
  }

  /** The results card goes, and any of its sounds still scheduled with it (av-sync). */
  private hideResults(): void {
    this.resultsSeq++;
    this.ui.hideResults();
    this.audio.cancelPending();
  }

  private setAttractField(): void {
    // (Round 10, the load lane: a bundled mountain's records may still be on their way, pools.ts. Its reel's riders
    // join once they land, as they already join once their replays are in; nothing else here waits on them.)
    const m = this.mountain;
    const hill = this.hillId();
    if (!poolReady(hill)) void loadPool(hill).then((ok) => ok && this.phase === 'title' && this.mountain === m && this.setReelRiders());
    this.setReelRiders();
    // The mountain's composition: where its reel rides and where the lens sits. The world opens there, so
    // the first frame is already the shot (the riders join it once their replays are in).
    this.shot = DEV_ON ? devShot(titleShot(hill), DEV) : titleShot(hill);
    // (A new save's first run ends at the first stage's line: its arch is made here, on the title's idle time.)
    this.world.setStageFinish(this.shortNow() ? SHORT_STAGE : null);
    this.world.cam.titleLens = { desk: this.shot.desk, phone: this.shot.phone };
    this.reel = { from: REEL_T0, to: REEL_T1, end: 60 * 45, staged: false };
    this.attract = { tick: this.reel.from, focus: -1 };
    const pose = emptySnap();
    pose.z = Math.max(2, this.shot.from);
    pose.x = this.world.course.safeX(pose.z);
    pose.y = this.world.course.ground(pose.x, pose.z);
    this.world.beginRun(pose, ChaosEvent.None, this.mountain === this.daily ? this.daily.sled : 0);
  }

  /** The title reel's riders, from the mountain's pool once its records are in (none until then). */
  private setReelRiders(): void {
    // (Today's Race shows its hill's own picture, whose riders the shot was composed with.)
    const hill = this.hillId();
    const pool = !poolReady(hill) ? [] : this.mountain === this.daily ? poolFor(hill) : this.poolForMountain(this.mountain);
    // Mid-pool riders: stylish but clean, so the hero reel is carving and flying, not tumbling. (Round 9: where in the
    // pool is the shot's, keyart.ts reelField, and never The Hollow King before his duel.)
    const picks = reelField(pool.map((g) => g.name), hill, withheldRiders(this.save.data.twelve)).map((i) => pool[i]).filter(Boolean);
    const entries = picks.map((g) => ({ name: g.name, kind: 'pool' as GhostKind, score: g.score, record: g.record }));
    this.ghosts.lineStage = null;
    this.ghosts.great = null;
    this.ghosts.course = this.world.course;
    this.ghosts.setField(entries);
    this.world.setGhostField(this.ghostField());
  }

  /** Round 8: what the save decides for the run's SimConfig (charmpool.ts), and the dev switches that let the owner
   *  try the batch alone: ?charms=all (every charm can be dealt), ?charms=<mask>, ?gates=1|2|3, ?firstrun. */
  private demoExtra: RunExtra = {};

  /** Metres to the next wall to ride up, under 0 along it; Infinity with none near. (23 December 2026: a big wall where
   *  the mountain has them, else a lit bank (course.ts wallRuns). "Ride up the wall" came up on Pinecrest at a low bank
   *  1,100 m before its first big wall, with no wall to see.) */
  private wallIn(sim: Run['sim']): number {
    const big = sim.course.bigWalls;
    for (const w of big.length > 0 ? big : sim.course.wallRuns) if (w.z0 - sim.s.z > -30) return w.z0 - sim.s.z;
    return Infinity;
  }

  /** This rider's part of the Ghost Tracks: whether the sled is helped round, and the gold their best run left here. Today's
   *  Race, a Trial and a night are the same snow for everyone, so nobody has gold on them. */
  private ownTracks(): TracksConfig {
    const d = this.save.data;
    const gold = this.trialRun || this.night || this.short || !this.world.course.tracks ? null : goldFor(d, this.mountainKey(), this.world.course.tracks.spans.length);
    return { ...(d.settings.steer ? { help: true } : {}), ...(gold ? { gold } : {}) };
  }

  private runExtra(demo: boolean): RunExtra {
    const stage: RunExtra = this.short ? { endStage: SHORT_STAGE, starter: true } : {};
    if (demo) return { ...this.demoExtra, ...stage };
    const d = this.save.data;
    // (Today's Race is the same race for everyone: every power, all three gates, and nobody's first run eased.)
    const even = this.mountain === this.daily;
    const extra: RunExtra = { charmPool: even ? ALL_CHARMS : charmPoolOf(d), charmGates: even ? 3 : charmGatesOf(d), firstRun: !even && firstRunOf(d), ...stage };
    if (DEV_ON) {
      const c = DEV.get('charms');
      if (c === 'all') extra.charmPool = ALL_CHARMS;
      else if (c && Number.isFinite(Number(c))) extra.charmPool = Number(c) & ALL_CHARMS;
      const g = Number(DEV.get('gates'));
      if (g === 1 || g === 2 || g === 3) extra.charmGates = g;
      if (DEV.has('firstrun')) extra.firstRun = true;
    }
    if (extra.charmGates === 3) delete extra.charmGates;
    if (!extra.firstRun) delete extra.firstRun;
    // Round 11 (DECISIONS 435): every run rides the new rules, the ghosts' gift from run 1 and the lamplit lines from
    // run 6, in every mode; the record says so. (Dev: ?lamps stands the lines on any run, ?r10rules rides round 10's.)
    // (Round 12, DECISIONS 454: and the window's, the record's bit 30, only beside them. Dev server: ?r11rules rides 11's.
    // windowrules.ts, pinned by tests/r12rules.test.ts.)
    Object.assign(extra, liveRules(even ? EVEN_RUNS : d.runs, { lamps: DEV_ON && DEV.has('lamps'), r10: DEV_ON && DEV.has('r10rules'), r11: import.meta.env.DEV && DEV.has('r11rules'), r12: import.meta.env.DEV && DEV.has('r12rules'), r13: import.meta.env.DEV && DEV.has('r13rules'), r14: import.meta.env.DEV && DEV.has('r14rules') }, this.ownTracks()));
    // (Round 12, dev server only: the feel build's candidates, feeldev.ts. A release never sets one.)
    if (import.meta.env.DEV && FEEL?.sim) extra.feel = FEEL.sim;
    return extra;
  }

  private poolForMountain(m: RideMountain): PoolGhostData[] {
    return m.id === 'daily' ? this.dailyPool : m.id === 'cup' ? this.cupPool : poolFor(m.id);
  }

  /** A named mountain's ladder and medal times. */
  private boardFor(id: string): Board {
    let b = this.boards.get(id);
    // (Round 10, the load lane: a board read from the pools' index has the same riders and times, but no records, so
    // it is kept only once the records are in: the results ride the next rung's record.)
    if (!b) {
      b = boardOf(poolFor(id), finishZOfKey(id));
      if (poolReady(id)) this.boards.set(id, b);
    }
    return b;
  }

  /** Where your best stands on a named mountain. */
  private spotFor(id: string): Spot {
    return spotOn(this.boardFor(id), bestStanding(this.save.data.best[id]));
  }

  private graveNames: Map<string, Graveyard[]> | null = null;

  /** Every bundled mountain's graveyards, named once in the mountains' order (graveyards.ts). */
  private bundledGraves(): Map<string, Graveyard[]> {
    return (this.graveNames ??= bundledGraveyards(MOUNTAINS.map((m) => ({ key: m.id, pool: poolFor(m.id), finishZ: finishZOf(m.seed) }))));
  }

  /** The title's friend line, while Ride would ride it (challenge.ts linkLine). */
  private challengeModel(): TitleModel['challenge'] {
    const o = this.oldLink;
    if (o) return o.seed === this.mountain.seed ? { name: o.name, score: o.score, mountain: o.mountain, distance: o.distance, old: true } : null;
    // (Today's Race says its friend in its own rows, title.ts.)
    if (this.mountain === this.daily) return null;
    return this.challenge ? linkLine(this.challenge.record, linkPlace(this.challenge.record, this.daily, [...MOUNTAINS, this.cup]), this.mountain, this.rivalsComing()) : null;
  }

  private refreshTitle(): void {
    if (this.phase !== 'title') return;
    // (Round 10, W3: what this title reaches is said once on its doors.)
    if (this.save.data.runs > 0) this.keepReached();
    const d = this.save.data;
    // (Round 8: the finish towns hang the lanterns this save has lit; the title shot's stretch hangs its own.)
    setLanternRow(litByTown(d));
    // (The Daily's day key; settleRun records the day streak and medal under it.)
    const today = this.daily.tagline;
    const week = this.cup.tagline;
    const cupRoll = cupChaos(week);
    // (The trials lane: a Trial picked rides a named mountain under the week's rules, on no ladder of its own.)
    const tp = this.trialPick;
    const named = MOUNTAINS.some((m) => m === this.mountain) && !tp;
    const flame = flameNow(d.flame, today);
    this.generateTrial();
    const cupPool = (): PoolGhostData[] | null => (this.cupReady ? this.cupPool : null);
    const open = (id: string): boolean => MOUNTAINS.some((m) => m.id === id && this.isOpen(m));
    let spine: TitleSpine | undefined;
    // (The trials lane: a week's Trial not yet ridden is the day's news when nothing else is.)
    const trialNews = this.trialsOpen() && this.trialReady && !tp && !d.trials?.[this.trial.week] ? tt('title.news.trial', { name: trialWords(this.trial).name }) : null;
    const intro = (news: string | null): TitleIntro | null => this.titleIntro(news);
    const model: TitleModel = {
      mountains: MOUNTAINS.map((m) => {
        const spot = this.spotFor(m.id);
        // (Counted only when the medal wall opens and reads it: a board builds its mountain's whole course and plans
        // its set pieces, and five of them for a wall nobody has opened cost the first frame about 150 ms at 6x.)
        const stars = (): NonNullable<MountainCard['stars']> => {
          const b = masteryBoard(courseFor(m.seed, false, CORE), m.id, readMastery(d.mastery?.[m.id]), d.climb?.[m.id]?.medal ?? 0);
          // (Round 9, U4: the board itself too, each star's goal, for the medal wall's board of the mountain.)
          return { got: b.filter((s) => s.done).length, of: b.length, board: b.map((s) => ({ label: s.label, group: s.group, done: s.done })) };
        };
        return {
          id: m.id,
          name: mountainName(m.id),
          tagline: mountainLine(m.id),
          biome: this.cardArt(m),
          locked: !this.isOpen(m),
          unlockText: this.isOpen(m) ? '' : lockText(d, m),
          best: topScore(d.best[m.id]),
          bestTime: d.best[m.id]?.time ?? 0,
          // (Round 12: a best kept from before the window's rules, until beaten.)
          bestOld: !!d.best[m.id]?.time && oldRules(d.best[m.id]),
          // (Round 9: the picker's order, by the unlock path with the finale last.)
          unlockGhosts: m.unlockGhosts,
          finale: m.finale === true,
          oldBest: oldBest(d, m.id)?.score ?? 0,
          rank: spot.rank,
          rankOf: spot.of,
          top: spot.top,
          medals: medalsHeld(d.climb?.[m.id]),
          get stars() {
            return stars();
          },
          // (Round 9, M3: a new mountain's mirror and its riders, for its board and the title's hour pair.)
          ...this.mirrorRidersOf(m.id),
        };
      }),
      selected: tp ? 'trial' : this.mountain.id,
      // (Round 8: the flame, days in a row with a run of any kind, takes the Daily-only streak line's place.)
      // (Its hill and its tries are known at once, its ghosts' times a moment later: the way there waits for them.)
      today: this.dailyReady || this.mountain === this.daily ? this.todayNow() : null,
      back: this.savedMountain().id,
      daily: { key: today, best: d.daily.key === today ? d.daily.best : 0, time: d.daily.last === today ? d.daily.time : undefined, ready: this.dailyReady, biome: biomeForSeed(this.daily.seed), medal: dailyMedalNow(d.daily, today), streak: flame.alive ? flame.streak : 0, flame: true, board: this.dayBoard ? { of: this.dayBoard.of, rows: this.dayBoard.riders.slice(0, BOARD_ROWS).map((r) => ({ name: boardName(r.rider), time: r.ticks / 60, ...(r.rider === this.dayMine?.rider ? { you: true } : {}) })) } : null },
      best: tp ? 0 : topScore(d.best[this.mountain.id]),
      bestTime: tp ? 0 : (d.best[this.mountainKey()]?.time ?? 0),
      oldBest: tp ? 0 : (oldBest(d, this.mountain.id)?.score ?? 0),
      wallet: d.gifts,
      garage: garageOpen(d),
      sledName: sledName(sledById(d.sled).key),
      challenge: this.challengeModel(),
      missions: missionViews(d.missions),
      inputMode: this.input.mode,
      firstVisit: d.runs === 0,
      // (Round 10, W3: what the title and its rooms may name yet.)
      reach: reachOf(d),
      master: d.settings.master,
      ghostsPassed: d.ghostsPassed,
      nextRung: named ? nextLine(this.spotFor(this.mountain.id), bestStanding(d.best[this.mountain.id])) : null,
      // (Round 12, R1: the run's one goal, which Ride names: the press chooses it again by the same rule.)
      goal: this.goalNow(),
      // (The modes lane: the picked mountain's mirror toggle, once its mirror is open.)
      mirror: !tp && this.mirrorOpenHere() ? { on: this.mirrorPick } : null,
      // (The hours lane: the picked mountain's other hour, once the Almanac has opened it.)
      hour: tp ? null : this.hourModel(),
      // (The trials lane: the week's Trial, once open: ridden from the Cup's card.)
      trial: this.trialsOpen() ? this.trialModel() : null,
      cup: {
        key: week,
        week: weekNumber(week),
        ready: this.cupReady,
        biome: biomeForSeed(this.cup.seed),
        mood: moodWords(moodInfo(cupRoll.mood).key).name,
        event: cupRoll.event !== ChaosEvent.None ? eventWords(eventInfo(cupRoll.event).key).name : null,
        best: d.best[`cup:${week}`]?.time ?? 0,
        medal: cupMedalNow(d.cup, week),
      },
      twelve: d.runs > 0 ? this.twelveModel() : null,
      // Round 8's spine (spineview.ts): built when a screen first reads it, since its album count plans every
      // mountain's set pieces and the title opens before the first frame.
      get spine() {
        if (!spine) {
          spine = titleSpine(d, today, { week, cupPool: cupPool(), open });
          if (!spine.whatsNew && trialNews) spine.whatsNew = trialNews;
          spine.intro = intro(spine.whatsNew);
        }
        return spine;
      },
    };
    this.ui.showTitle(model);
    // (All three ridden: the picture is drawn once the shot has settled, so Share opens inside the press.)
    if (model.today && this.mountain === this.daily && model.today.left === 0) window.setTimeout(() => this.phase === 'title' && this.drawPicture(), PICTURE_WAIT_MS);
  }

  private selectMountain(id: string): void {
    // (A mountain, the Daily or the Cup picked puts the Trial down; the Cup's card picks it back up under Ride.)
    if (id === 'trial') return this.pickTrial(true);
    this.trialPick = false;
    if (id === 'daily') {
      if (!this.dailyReady) return;
      this.mountain = this.daily;
    } else if (id === 'cup') {
      if (!this.cupReady) return;
      this.mountain = this.cup;
    } else {
      const m = MOUNTAINS.find((mm) => mm.id === id);
      if (!m || !this.isOpen(m)) return;
      this.mountain = m;
      this.save.data.mountain = m.id;
      this.save.save();
    }
    this.showMountain();
    this.refreshTitle();
  }

  /** Puts on what the save says is worn: the rider's hat and scarf, the sled's trail and its sound. */
  private applyLook(): void {
    const d = this.save.data;
    // The shop's seated preview was drawn in the last look: it is drawn again in this one.
    forgetSeatedPortraits();
    this.world.rider.setHat(hatById(shelfState(d, 'hat').on).id);
    this.world.rider.setScarf(scarfById(shelfState(d, 'scarf').on));
    this.world.setTrail(trailById(shelfState(d, 'trail').on));
    this.audio.setSledSound(soundById(shelfState(d, 'sound').on).id);
    // (Round 9: the sled's finish, and every sled's fitted tiers and the ornament on its post: whichever is ridden wears
    // its own.)
    this.world.rider.setFinish(paintById(d.paint));
    const tracks: Record<number, number> = {};
    for (const s of SLED_SHOP) tracks[s.index] = tiersOn(d, s.index);
    this.world.rider.setTracks(tracks, ornamentState(d).on);
  }

  // ------------------------------------------------------------------ round 9: the garage as a place

  /** The garage's place while it is open (render/garagescene.ts, loaded on demand), and when it was asked for. */
  private garagePlace: { scene: import('../render/garagescene').GarageScene; asked: number; first: boolean; w: number; h: number; hatBack: boolean; hatTried: string; moment: boolean; frames: number } | null = null;
  private garageOpening = false;
  /** What the place cost to open, the last time (window.__gs for the probes). */
  garageCost: { importMs: number; buildMs: number; firstFrameMs: number; openMs: number; calls: number; triangles: number; geometries: number; textures: number; programs: number; settled?: { calls: number; triangles: number; geometries: number; textures: number; programs: number } } | null = null;

  /**
   * Opens the garage: its place (a workshop at dusk, your rider on your sled on a stand) imported now, drawn by the
   * world's renderer while the world's own frame waits, and its UI over it. `piece` opens it at a piece ('sled:3',
   * 'hat:muffs'), as the results' "Ready in the shop" does. Only from the title or the results.
   */
  private async openGarage(piece?: string): Promise<void> {
    if (this.garagePlace || this.garageOpening || (this.phase !== 'title' && this.phase !== 'results' && this.phase !== 'boot')) return;
    this.garageOpening = true;
    const asked = performance.now();
    try {
      // (Round 10, the load3 lane: the garage is lit as Pinecrest is, its light a chunk of its own.)
      const [mod] = await Promise.all([import('../render/garagescene'), loadLight('alpine')]);
      const importMs = performance.now() - asked;
      setHour('alt');
      const d = this.save.data;
      const lit = Object.values(litByTown(d)).reduce((a, n) => a + n, 0);
      const scene = new mod.GarageScene(this.tiers.tier === 'low', lit, this.placeLook(), () => reduced());
      const c = this.world.renderer.domElement;
      scene.resize(c.clientWidth || innerWidth, c.clientHeight || innerHeight);
      this.garagePlace = { scene, asked, first: true, w: c.clientWidth, h: c.clientHeight, hatBack: false, hatTried: '', moment: false, frames: 0 };
      this.garageCost = { importMs, buildMs: scene.cost.buildMs, firstFrameMs: 0, openMs: 0, calls: 0, triangles: 0, geometries: 0, textures: 0, programs: 0 };
      await this.ui.showGarage(this.garageView(piece), (a) => this.garageAct(a));
      // (Round 11, the smooth1 lane: the shop's portraits, one at a time while the garage stays open, so its shelves have
      // them by the time they are looked at; one asked for before then is drawn on demand, menus.ts sledPic.)
      prewarmSledPortraits(SLEDS.map((s) => s.id), this.save.data.sled, () => this.garagePlace !== null);
    } finally {
      this.garageOpening = false;
    }
  }

  /** The save's look as the place wears it. */
  private placeLook(): import('../render/garagescene').PlaceLook {
    const d = this.save.data;
    const tiers: Record<number, number> = {};
    for (const s of SLED_SHOP) tiers[s.index] = tiersOn(d, s.index);
    return { sled: d.sled, hat: hatById(shelfState(d, 'hat').on).id, scarf: scarfById(shelfState(d, 'scarf').on), finish: paintById(d.paint), tiers, ornament: ornamentState(d).on, trail: trailById(shelfState(d, 'trail').on) };
  }

  /** One frame of the garage: the place, drawn in the world's stead. */
  private frameGarage(dt: number): void {
    const g = this.garagePlace;
    if (!g) return;
    const c = this.world.renderer.domElement;
    if (c.clientWidth !== g.w || c.clientHeight !== g.h) {
      g.w = c.clientWidth;
      g.h = c.clientHeight;
      g.scene.resize(g.w, g.h);
    }
    g.scene.frame(dt);
    const r0 = performance.now();
    const info = this.world.renderer.info;
    const count = g.first || g.frames === 40;
    if (count) {
      info.autoReset = false;
      info.reset();
    }
    this.world.drawPlace(g.scene.scene, g.scene.camera, this.time, g.scene.palette);
    g.frames++;
    if (count && this.garageCost) {
      info.autoReset = true;
      const drawn = { calls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs?.length ?? 0 };
      if (g.first) Object.assign(this.garageCost, { firstFrameMs: performance.now() - r0, openMs: performance.now() - g.asked, ...drawn });
      else this.garageCost.settled = drawn;
      g.first = false;
    }
    if (g.moment && !g.scene.inMoment) {
      g.moment = false;
      this.skipHook(false);
    }
  }

  /** Any key or tap skips a purchase's moment to its end. */
  private readonly skipMoment = (): void => {
    this.garagePlace?.scene.skipMoment();
  };

  private skipHook(on: boolean): void {
    if (on) {
      window.addEventListener('pointerdown', this.skipMoment, true);
      window.addEventListener('keydown', this.skipMoment, true);
    } else {
      window.removeEventListener('pointerdown', this.skipMoment, true);
      window.removeEventListener('keydown', this.skipMoment, true);
    }
  }

  /** Puts the world back once the garage closes: its light and hour, the look the save says is worn, the title. */
  private closeGarage(): void {
    const g = this.garagePlace;
    if (!g) return;
    this.skipHook(false);
    g.scene.dispose();
    this.garagePlace = null;
    this.lightHour();
    this.world.restoreLight();
    this.applyLook();
    this.refreshTitle();
  }

  /** The garage's requests (garageview.ts GarageAct). */
  private garageAct(a: GarageAct): void {
    const g = this.garagePlace;
    if (a.kind === 'close') {
      this.closeGarage();
      return;
    }
    if (!g) return;
    const d = this.save.data;
    const scene = g.scene;
    const look = { ...scene.worn };
    switch (a.kind) {
      case 'try': {
        // Everything is tried on before it is bought: the piece on the rider in the place, the camera on it.
        const shot = this.tryOn(look, a.shelf, a.id);
        scene.wear(look);
        if (a.shelf === 'hat') {
          // A hat from behind, as the run sees it; the same hat again, from the front.
          g.hatBack = a.id === g.hatTried ? !g.hatBack : true;
          g.hatTried = a.id;
          scene.show(g.hatBack ? 'hatBack' : 'hatFront');
        } else scene.show(shot);
        if (a.shelf === 'sound') this.audio.previewSledSound(soundById(a.id).id);
        return;
      }
      case 'watch':
        scene.watchTrick(a.sled);
        return;
      case 'turn':
        scene.turn(a.by, a.held);
        return;
      case 'off':
      case 'wear': {
        const id = a.kind === 'wear' ? a.id : freePiece(a.shelf);
        this.wearPiece(a.shelf, id);
        this.tryOn(look, a.shelf, id);
        scene.wear(look);
        this.save.flush();
        this.applyLook();
        void this.ui.showGarage(this.garageView(), (x) => this.garageAct(x));
        return;
      }
      case 'ride':
        if (!d.ownedSleds.includes(a.sled)) return;
        d.sled = a.sled;
        this.save.flush();
        this.tryOn(look, 'sled', String(a.sled));
        scene.wear(look);
        void this.ui.showGarage(this.garageView(), (x) => this.garageAct(x));
        return;
      case 'buy': {
        const name = this.buyPiece(a.shelf, a.id);
        if (!name) return;
        this.save.flush();
        const shot = this.tryOn(look, a.shelf, a.id);
        this.garageMoment(() => scene.wear(look), shot, tg('garage.moment.yours', { name }));
        return;
      }
    }
  }

  /** A purchase is a gift opened in the place: the piece goes on, the rider cheers, its own sound, a line; skippable by
   *  any key or tap, and still under reduced motion (garagescene.ts buyMoment). The gifts left the wallet already: the UI
   *  shows the new state at once. */
  private garageMoment(put: () => void, shot: import('../render/garagescene').PlaceShot, line: string): void {
    const g = this.garagePlace;
    if (!g) return;
    g.moment = true;
    this.skipHook(true);
    this.audio.ui('gift-open');
    g.scene.buyMoment(
      () => {
        put();
      },
      () => undefined,
      shot,
    );
    this.applyLook();
    this.ui.garageMoment(line);
    void this.ui.showGarage(this.garageView(), (x) => this.garageAct(x));
  }

  /** Puts a piece on a place's look (without touching the save) and says where the camera goes for it. */
  private tryOn(look: import('../render/garagescene').PlaceLook, shelf: GaragePieceShelf, id: string): import('../render/garagescene').PlaceShot {
    switch (shelf) {
      case 'sled':
        look.sled = Number(id);
        return 'sled';
      case 'hat':
        look.hat = hatById(id).id;
        return 'hatBack';
      case 'scarf':
        look.scarf = scarfById(id);
        return 'scarf';
      case 'trail':
        look.trail = trailById(id);
        return 'trail';
      case 'finish':
        look.finish = paintById(id);
        return 'finish';
      case 'ornament':
        look.ornament = ornamentById(id).id;
        return 'post';
      default:
        return 'sound';
    }
  }

  /** Wears an owned piece (the save's worn field; a shelf's free one clears it). */
  private wearPiece(shelf: GaragePieceShelf, id: string): void {
    const d = this.save.data;
    if (shelf === 'finish') {
      if (!(paintById(id) === PAINTS[0] || (d.paints ?? []).includes(id))) return;
      if (paintById(id) === PAINTS[0]) delete d.paint;
      else d.paint = id;
    } else if (shelf === 'ornament') {
      const st = ornamentState(d);
      if (!st.owned.includes(id)) return;
      if (id === 'lamp') delete d.ornament;
      else d.ornament = id;
    } else if (shelf !== 'sled') {
      const k = SHELF_KEYS[shelf];
      if (!shelfState(d, shelf).owned.includes(id)) return;
      if (id === freeItem(shelf)) delete d[k.on];
      else d[k.on] = id;
    }
  }

  /** Buys a hat, a scarf or a trail for gifts, wears it, and returns its name, or null when it cannot be bought. */
  private buyPiece(shelf: GarageShelfKey, id: string): string | null {
    const d = this.save.data;
    const item = SHELVES[shelf].find((i) => i.id === id);
    if (!item || shelfState(d, shelf).owned.includes(id) || !onSale(item.source) || d.gifts < item.price) return null;
    const k = SHELF_KEYS[shelf];
    d.gifts -= item.price;
    d[k.owned] = [...(d[k.owned] ?? []), id];
    d[k.on] = id;
    return item.name;
  }

  /** Your best time with a sled on a mountain, seconds, or null: the one kept for it (settle.ts settleSledBest), or your
   *  best run's from before they were kept, when that run was on this sled. */
  private sledBest(mountain: string, sled: number): number | null {
    const d = this.save.data;
    const kept = d.sledBest?.[mountain]?.[sledShop(sled).key];
    if (kept !== undefined) return kept;
    const b = d.best[mountain];
    if (!b?.time || !b.record || oldRules(b)) return null;
    try {
      return recordFromString(b.record).sled === sled ? b.time : null;
    } catch {
      return null;
    }
  }

  /** The garage's model (garageview.ts) from the save. */
  private garageView(piece?: string): GarageView {
    const d = this.save.data;
    const state = (id: string, owned: readonly string[], on: string, price: number): GarageItemView['state'] => (id === on ? 'on' : owned.includes(id) ? 'owned' : d.gifts >= price ? 'buy' : 'short');
    type Piece = { id: string; name: string; blurb: string; price: number; source: Source };
    const old: GarageItemView[] = [];
    // A shelf lists what it sells, what is held first; a piece no longer sold is in Old Things, for a rider who holds it.
    const list = (shelf: GarageItemView['shelf'], items: readonly Piece[], owned: readonly string[], on: string): GarageItemView[] => {
      const out: GarageItemView[] = [];
      for (const i of items) {
        const v: GarageItemView = { shelf, id: i.id, name: i.name, blurb: i.blurb, price: i.price, state: state(i.id, owned, on, i.price) };
        if (onShelf(i.source)) out.push(v);
        else if (owned.includes(i.id)) old.push(v);
      }
      return out.sort((x, y) => Number(y.state === 'on') - Number(x.state === 'on') || Number(y.state === 'owned') - Number(x.state === 'owned'));
    };
    const shelf = (k: GarageShelfKey, items: readonly Piece[]): GarageItemView[] => {
      const s = shelfState(d, k);
      return list(k, items, s.owned, s.on);
    };
    const shelves = { hat: shelf('hat', HATS), scarf: shelf('scarf', SCARVES), trail: shelf('trail', TRAILS) };
    list('finish', [...PAINTS, ...KEPT_PAINTS], d.paints ?? [], paintById(d.paint).id);
    const sound = shelfState(d, 'sound');
    list('sound', SOUNDS, sound.owned, sound.on);
    const orn = ornamentState(d);
    list('ornament', ORNAMENTS, orn.owned, orn.on);
    const at = MOUNTAINS.find((m) => m.id === this.mountain.id) ?? MOUNTAINS.find((m) => m.id === d.mountain) ?? MOUNTAINS[0];
    const sleds: GarageSledView[] = SLED_SHOP.map((s) => {
      const from = holderOf(s.index);
      const owned = d.ownedSleds.includes(s.index);
      return {
        id: s.index,
        name: s.name,
        does: sledDoes(s.key),
        move: s.signature,
        state: d.sled === s.index && owned ? 'on' : owned ? 'owned' : 'locked',
        from: from && { rider: from.rider.name, on: mountainName(from.on) },
        best: this.sledBest(at.id, s.index),
      };
    });
    // (Yours first, then in the order their riders are met.)
    const met = (s: GarageSledView): number => GATES.findIndex((g) => g.wins && riderByKey(g.rider)?.sled === s.id);
    sleds.sort((a, b) => met(a) - met(b));
    let focus: GarageView['focus'] = null;
    if (piece) {
      const [k, id] = piece.split(':');
      if ((k === 'sled' || k === 'hat' || k === 'scarf' || k === 'trail') && id !== undefined) focus = { shelf: k, id };
    }
    return { wallet: d.gifts, on: mountainName(at.id), sleds, shelves, old, focus };
  }

  private settingsModel(): SettingsModel {
    const s = this.save.data.settings;
    // (Round 11, teach1: the rows of "How to ride" this save has been taught.)
    const d = this.save.data;
    return { master: s.master, music: s.music, sfx: s.sfx, quality: s.quality, currentTier: this.tiers.tier, hints: s.hints, rumble: s.rumble, steer: s.steer === true, ultra: !matchMedia('(pointer: coarse)').matches, taught: taughtRows(d.hints, d.hintsSeen ?? {}, d.runs), charms: this.phase === 'run' && this.run ? [...this.run.sim.charms] : [] };
  }

  private applySettings(p: Partial<SettingsModel>): void {
    const s = this.save.data.settings;
    if (p.master !== undefined) s.master = p.master;
    if (p.music !== undefined) s.music = p.music;
    if (p.sfx !== undefined) s.sfx = p.sfx;
    if (p.hints !== undefined) s.hints = p.hints;
    if (p.rumble !== undefined) s.rumble = p.rumble;
    if (p.steer !== undefined) {
      if (p.steer) s.steer = true;
      else delete s.steer;
    }
    if (p.quality !== undefined && p.quality !== s.quality) {
      s.quality = p.quality;
      this.tiers.force(p.quality, guessTier());
    }
    this.applyAudioSettings();
    this.save.save();
  }

  // ------------------------------------------------------------------ runs

  /** Round 10 (the load2 lane): a press or a key on the title asks at once for what a Ride waits for (the mountain's
   *  records, the director, the run's worlds, the run's UI and the sheets), which the idle queue asks for anyway, so a
   *  Ride in the first moment finds them on their way. Costs nothing once they are in. */
  private askRide(): void {
    if (this.phase !== 'title' || (this.dir && this.runWorlds && this.ui.runReady && poolReady(this.mountain.id))) return;
    void loadPool(this.mountain.id);
    void this.loadDirector();
    void this.loadRunWorlds();
    void this.ui.loadRun();
  }

  private ride(): void {
    if (this.phase !== 'title' || this.rivalsComing() || this.startNext || this.againWaits) return;
    if (this.todayOver()) return this.afterToday();
    // (Round 10, the load lane: a Ride before its mountain's records or the director have come waits a moment for them,
    // then rides. A Long Night or a Trial may ride another mountain, so it waits for every pool. The title asks for all
    // of it as it settles, so this is a wait of a moment at most, and only for a click in the first second or two.)
    const need = this.night || this.trialPick ? POOL_IDS : [this.hillId()];
    // (Round 10, the load2 lane: and for the run's UI and the sheets, ui.ts loadRun.)
    // (Round 10, the load3 lane: and for the mountain's light, or every light for a run that may ride another.)
    const lights = this.night || this.trialPick ? LIGHT_IDS : [biomeForSeed(this.mountain.seed)];
    if (need.some((id) => !poolReady(id)) || !this.dir || !this.runWorlds || !this.ui.runReady || lights.some((b) => !lightReady(b))) {
      this.audio.unlock();
      const m = this.mountain;
      void Promise.all([...need.map(loadPool), this.loadDirector(), this.loadRunWorlds(), this.ui.loadRun(), loadLights(lights)]).then((ok) => ok.every(Boolean) && this.mountain === m && this.ride());
      return;
    }
    // (Round 10, the smooth lane: Ride waits for a compile behind the veil, world.warm, so the run's first frames never
    // do. The sound unlocks on the click itself: the ride that follows the wait is not in a gesture.)
    if (this.world.warming) {
      this.audio.unlock();
      void this.world.whenWarm().then(() => this.ride());
      return;
    }
    this.audio.unlock();
    // (Round 11, the smooth1 lane: the run starts on the next frame, startNext; a night's first leg on another mountain is
    // compiled first, as Run Again's is, prepareCourse.)
    const go = (): void => {
      if (this.phase !== 'title') return;
      this.startRun();
      this.audio.ui('go', 0, 0);
    };
    const leg = this.night ? MOUNTAINS.find((m) => m.id === nightLeg(this.night!).mountain) : undefined;
    if (leg && courseFor(leg.seed, false, CORE) !== this.world.course) return this.startWhenReady(this.prepareCourse(leg, true), go);
    this.startNext = go;
  }

  /**
   * Round 11 (the smooth1 lane): a run asked for (Ride, Run Again, a night's next leg) is started by the next frame's
   * callback, which then draws nothing, and the run's first picture is the frame after (frame). The click's own work and
   * the run's first frame were one frame of 100 to 367 ms (notes/r11-perf.md 4): now they are two, each well under 100,
   * with what can be made ahead made on the title and the results (world.ts prepareStart).
   */
  private startNext: (() => void) | null = null;
  /** Round 11 (the smooth4 lane): the run's number the HUD comes up with, at the run's first frameRun, the frame of its
   *  first picture, already written; null once it is up (notes/r11-smooth4.md 2). */
  private hudDue: number | null = null;

  /** The run's field (field.ts pickField), as ghost entries with their role and nemesis flags. */
  private pickField(chaos: ChaosRoll): Omit<GhostEntry, 'id'>[] {
    const d = this.save.data;
    const key = this.mountainKey();
    // A stale saved ghost (recorded on an older build) rides no more, quietly: the score, distance and
    // tally it carried stay in the save.
    const ownRec = d.best[key];
    const own = ownRec && validRecord(ownRec.record) ? ownRec : undefined;
    const grudgeRec = d.grudge[key];
    const grudge = grudgeRec && validRecord(grudgeRec.record) ? grudgeRec : undefined;
    // (Round 12, p1, after F3: a slow rider saved here as the grudge or the call before the pools were made again rides
    // at the pace it beat you at, from its saved time, slowriders.ts paceFromSaved; the field places it by that pace.
    // Only on the eight bundled mountains, whose pools F3 made again: a Daily's, a Cup's or a Trial's slow rider has its
    // pace from its own pool, and a runtime pool's slow finisher, if one ever coasted short, is never paced by mistake.)
    const bundledPool = POOL_IDS.includes(this.mountain.id) && !this.trialHere();
    if (bundledPool && grudge) paceFromSaved(grudge.record, grudge.time);
    const call = this.callOn(key);
    if (bundledPool && call) paceFromSaved(call.record, call.time);
    const friend = this.friendRecord();
    // (The trials lane: a Trial's field is its week's, the same for everyone, as the Cup's is.)
    const trial = this.trialRun !== null;
    const cup = this.mountain.id === 'cup' || trial;
    const mine = own?.record ? { name: d.name, score: own.score, distance: own.distance, record: own.record } : null;
    // A duel of The Twelve: the rider's real record on their home ground rides as the promised rival, whatever
    // the mood. The last race is its own field: all twelve on their Lanternfall records, and your best.
    const duel = this.duel;
    if (duel?.kind === 'final') {
      const all: Omit<GhostEntry, 'id'>[] = finalField(this.poolForMountain(this.mountain)).map((g) => ({ name: g.name, kind: g.kind, score: g.score, record: g.record, role: g.role, ...(g.rival ? { rival: true } : {}) }));
      if (mine) all.push({ name: mine.name, kind: 'you', score: mine.score, record: mine.record });
      return all;
    }
    const duelRec = duel ? duelRecord(this.poolForMountain(this.mountain), duel.rider) : null;
    // (Round 12, R1: the rider the run's goal names rides, whoever else the results promised.)
    const race = duel?.kind === 'duel' && duelRec ? this.rivalRides(duel.rider, duelRec, key) : null;
    const promised = duelRec ? { key, name: duelRec.name, score: duelRec.score, record: duelRec.record, ...(race ? { time: race.time } : {}) } : (this.goalPromise(key) ?? (this.promised?.key === key ? this.promised : null));
    // (The day's real riders beside the bots', where there is a board: field.ts takes them first where their pace fits.)
    const real = !trial && this.mountain.id === 'daily' && this.dayBoard ? boardGhosts(this.dayBoard.riders, this.daily.tagline, this.dayMine?.rider ?? null) : [];
    const picks = pickField({
      pool: trial ? this.trialPool : [...this.poolForMountain(this.mountain), ...real],
      real: new Set(real.map((g) => g.record)),
      kind: MOUNTAINS.some((m) => m === this.mountain) && !trial ? 'pool' : 'daily',
      mood: chaos.mood,
      event: chaos.event,
      count: fieldCount(moodInfo(chaos.mood).params.extraGhosts, cup ? [] : recentFor(d.runTimes ?? {}, key)),
      // The Cup's field is the week's, the same for everyone: no anchor of yours picks it, and your
      // best joins it after (a pick keeps its distance from your best, which would move the field).
      anchor: cup ? 0 : anchorFor(d.runTimes ?? {}, key),
      // Your own runs here lay the field across where you finish (never the Cup's, which is shared).
      recent: cup ? [] : recentFor(d.runTimes ?? {}, key),
      seed: chaos.seed,
      bestScore: ownRec?.score ?? 0,
      you: cup ? null : mine,
      grudge: grudge?.record ? { name: grudge.name, score: grudge.score, record: grudge.record, distance: grudge.distance, nemesis: isNemesis(grudge) } : null,
      friend: friend ? { name: friend.name, score: friend.score, record: recordToString(friend) } : null,
      promised,
      // (Round 8: a very first run is laid round its mountain's steady time, and The Hollow King waits for his duel.)
      key,
      withheld: withheldRiders(d.twelve),
      // (Round 9: the course's own line.)
      finishZ: finishZOf(this.mountain.seed),
      ...(this.short ? { cleanTo: SHORT_LINE_M } : {}),
    });
    if (cup && mine) picks.push({ name: mine.name, kind: 'you', score: mine.score, record: mine.record, distance: mine.distance });
    return picks.map((g) => {
      // (A Trial's riders are the week's, not the day's: their tags carry no "Daily".)
      const e: Omit<GhostEntry, 'id'> = { name: g.name, kind: trial && g.kind === 'daily' ? 'pool' : g.kind, score: g.score, record: g.record };
      if (g.role) e.role = g.role;
      if (g.nemesis) e.nemesis = true;
      if (g.rival) e.rival = true;
      if (g.reads) e.reads = true;
      if (race && g.record === duelRec?.record) {
        e.duel = { pace: race.pace, lost: race.lost };
        e.rival = true;
        delete e.reads;
      }
      return e;
    });
  }

  /** How one of The Twelve rides against you here (gates.ts): their own run, eased on the mountain they guard, slipping once
   *  they have beaten you three times. */
  private rivalRides(r: (typeof TWELVE)[number], rec: PoolGhostData, key: string): ReturnType<typeof rivalPace> | null {
    const own = poolStanding(rec).time;
    if (own === null) return null;
    const d = this.save.data;
    const g = gateOn(this.mountain.id);
    const lately = recentFor(d.runTimes ?? {}, key);
    return rivalPace(own, g?.rider === r.key ? g.ease : 1, d.losses?.[r.key] ?? 0, lately.length ? Math.min(...lately) : null);
  }

  /** The save's key for this mountain (a Daily Mountain is keyed by its day). */
  private mountainKey(): string {
    // (The trials lane: a Trial's runs keep their own key, the week's.)
    const tr = this.trialHere();
    if (tr) return trialKey(tr.week);
    if (this.mountain.id === 'cup') return `cup:${this.cup.tagline}`;
    if (this.mountain.id === 'daily') return `daily:${this.daily.tagline}`;
    // (Round 8, the modes lane: a Long Night's leg keeps its own key, a mirror mountain its own.)
    if (this.night) return nightLeg(this.night).key;
    return this.mirrorHere() ? mirrorKey(this.mountain.id) : this.mountain.id;
  }

  // ---------------------------------------------------------------- the hours lane: a mountain's other hour

  /** The dev switch `?debug&hour=alt`: every other hour there is is open and picked, until the title's pick is used. */
  private hourDev = DEV_ON && DEV.get('hour') === 'alt';

  /** The selected mountain's other hour (palette.ts ALT_HOURS), where the Almanac has opened it: its name and how a
   *  line puts it. Null for the Daily, the Cup and a mountain with no other hour. */
  private hourHere(): { name: string; phrase: string } | null {
    if (!MOUNTAINS.some((m) => m === this.mountain)) return null;
    const alt = hasAltHour(courseFor(this.mountain.seed, false, CORE).biome);
    // (Round 10: its words are the names deck's, by the mountain: the palette's own name stays the render's.)
    return alt && (hourOpen(this.save.data, this.mountain.id) || (DEV_ON && DEV.get('hour') === 'alt')) ? hourWords(this.mountain.id) : null;
  }

  /** Whether the selected mountain is lit at its other hour: the title's pick, remembered per mountain in the save.
   *  A look only: the sim, the field, the ghosts and the records never hear of it (a ghost rides your hour with you).
   *  A Long Night's leg rides its mountain's day. */
  private hourPicked(): boolean {
    // (A Trial rides the hour its week names, open or not: a look only.)
    const tr = this.trialHere();
    if (tr) return tr.hour && hasAltHour(courseFor(trialMountain(tr).seed, false, CORE).biome);
    if (this.night || !this.hourHere()) return false;
    return this.hourDev || (this.save.data.hours ?? []).includes(this.mountain.id);
  }

  /** Sets the hour the selected mountain is lit at (palette.ts setHour), before the course is set for the title or a
   *  run; where the world already stands on that course and the hour changed, it relights it. Nothing sets it between
   *  a run's start and the title, so the results and the reel keep the hour of the run they show. */
  private applyHour(): void {
    const course = courseFor(this.mountain.seed, this.shortNow(), CORE);
    const was: Hour = hourOf(course.biome);
    const pace = paceOf();
    this.lightHour();
    if ((hourOf(course.biome) !== was || paceOf() !== pace) && this.world.course === course) this.world.relight();
  }

  /** Sets the selected mountain's hour. A save's short first run, and the title that offers it, open in the day's last
   *  gold and ride down into the dusk (core ride, DECISIONS 504): the light the game is sold on is the first it shows. */
  private lightHour(): void {
    const first = this.shortNow();
    setHour(first || this.hourPicked() ? 'alt' : 'day', first ? FIRST_PACE : 1);
  }

  /** The title's hour pick: the day, or the mountain's other hour, saved for this mountain. */
  private pickHour(on: boolean): void {
    if (this.phase !== 'title' || !this.hourHere() || on === this.hourPicked()) return;
    const id = this.mountain.id;
    const d = this.save.data;
    const list = (d.hours ?? []).filter((x) => x !== id);
    if (on) list.push(id);
    if (list.length) d.hours = list;
    else delete d.hours;
    this.hourDev = false;
    this.save.save();
    this.applyHour();
    this.refreshTitle();
  }

  /** The title's hour pick for the selected mountain, with each hour's sky for its swatch. */
  private hourModel(): TitleModel['hour'] {
    const alt = this.hourHere();
    // (Round 10, the load3 lane: the swatches are the mountain's light, so a switch waiting on it shows the pick once it
    // is in, showMountain.)
    if (!alt || !lightReady(courseFor(this.mountain.seed, false, CORE).biome)) return null;
    const sw = hourSwatches(courseFor(this.mountain.seed, false, CORE).biome);
    return { name: alt.name, phrase: alt.phrase, on: this.hourPicked(), day: sw.day, alt: sw.alt };
  }

  // ---------------------------------------------------------------- the modes lane: mirrors and the Long Night

  /** The mirror the title's toggle picked (it holds across mountains; each mountain mirrors only once open). */
  private mirrorPick = DEV_ON && DEV.has('mirror');
  /** This run is mirrored (snapshotted as it starts: a page that opens a mirror on its results changes nothing). */
  private mirrorRun = false;
  /** The Long Night under way, null outside one. It outlives its last leg's results, so a revive settles that leg
   *  the same way; Home and the title end it. */
  private night: Night | null = null;
  /** The night's depth as its last results settled it, and whether it was a new best (null while it rides on). */
  private nightEnd: { legs: number; z: number; best: boolean } | null = null;
  private nightBeatOff: (() => void) | null = null;

  /** Whether the selected mountain rides mirrored: on a run, as it started; on the title, the toggle where its
   *  mirror is open (dev: `?mirror` mirrors any named mountain). */
  private mirrorHere(): boolean {
    if (this.night) return nightLeg(this.night).mirror;
    if (this.phase !== 'title' && this.phase !== 'boot') return this.mirrorRun;
    return this.mirrorPick && this.mirrorOpenHere();
  }

  private mirrorOpenHere(): boolean {
    const named = MOUNTAINS.some((m) => m === this.mountain);
    return named && (mirrorOpen(this.save.data, this.mountain.id) || (DEV_ON && DEV.has('mirror')));
  }

  /** Round 9 (M3): a new mountain's way to its mirror, its home riders beaten to the line (almanac.ts homeRiders), for
   *  its card: nothing for a mountain whose mirror opens another way. */
  private mirrorRidersOf(id: string): Pick<MountainCard, 'mirrorRiders'> {
    const h = homeRiders(this.save.data, id);
    return h ? { mirrorRiders: { ...h, open: mirrorOpen(this.save.data, id) } } : {};
  }

  /** The picture and the sound mirrored, or not (world.ts setMirrored, the audio's last node). */
  private applyMirror(on: boolean): void {
    this.world.setMirrored(on);
    this.audio.setMirror(on);
  }

  /** The title's mirror toggle. (The title's scene stays its key art: mirrored, its hero and landmark would stand
   *  behind the logo's column. Ride's line says the mountain is mirrored, and the run is.) */
  private pickMirror(on: boolean): void {
    if (this.phase !== 'title') return;
    this.mirrorPick = on;
    this.refreshTitle();
  }

  /** A Long Night from its first leg, from the title (the Almanac's page). Run Again on its last results starts the
   *  next night itself (every way into a run goes through ride() or runAgain(): tests/guards.test.ts). */
  private rideNight(): void {
    if (this.phase !== 'title' || !this.newNight()) return;
    // (Round 11, the smooth3 lane, DECISIONS 438: a first leg on another mountain is set under the title's travel veil,
    // as a chip's switch is, and ridden once the veil is off it, its compile and its start's ground done: Ride's click
    // built the leg's course itself, 83 to 85 ms inside it, then a frame of 117 to 133 (notes/r11-perf2.md 1b).)
    const night = this.night;
    const leg = MOUNTAINS.find((m) => m.id === nightLeg(night!).mountain);
    if (!leg || courseFor(leg.seed, false, CORE) === this.world.course) return this.ride();
    this.ui.titleVeil(leg.id, mountainName(leg.id), () => {
      if (this.phase !== 'title' || this.night !== night) return;
      const t0 = performance.now();
      const ready = this.prepareCourse(leg, true);
      void ready.then(() => {
        // (The veil holds HOLD_MS from here, then sweeps off in OUT_MS: title.ts travel.)
        const off = reduced() ? 0 : Math.max(0, TRAVEL_TIMING.HOLD_MS - (performance.now() - t0)) + TRAVEL_TIMING.OUT_MS;
        window.setTimeout(() => this.night === night && this.ride(), off);
      });
    });
  }

  /** A new night at its first leg, if the save has legs open (dev: ?legs=N, or ?night alone with none open: 3). */
  private newNight(): boolean {
    const open = legsOpen(this.save.data);
    const legs = DEV_ON && DEV.has('legs') ? Number(DEV.get('legs')) : DEV_ON && DEV.has('night') && open === 0 ? 3 : open;
    const night = startNight((Math.random() * 4294967296) >>> 0, legs);
    if (!night) return false;
    // (A night rides its own legs: the Trial picked on the title is put down.)
    this.trialPick = false;
    this.night = night;
    this.nightEnd = null;
    return true;
  }

  /** An Almanac page's Ride: a mirror mountain picked and ridden, or the Long Night. */
  private rideMode(mode: { kind: 'night' } | { kind: 'mirror'; mountain: string } | { kind: 'trial' }): void {
    if (this.phase !== 'title') return;
    this.ui.closeMenus();
    if (mode.kind === 'night') return this.rideNight();
    // (The trials lane: the page that opens Trials rides this week's.)
    if (mode.kind === 'trial') {
      if (!this.trialReady) return;
      this.trialPick = true;
      this.mountain = trialMountain(this.trial);
      this.ride();
      return;
    }
    this.trialPick = false;
    const m = MOUNTAINS.find((x) => x.id === mode.mountain);
    if (!m || !this.isOpen(m) || !mirrorOpen(this.save.data, m.id)) return;
    this.mountain = m;
    this.save.data.mountain = m.id;
    this.mirrorPick = true;
    this.ride();
  }

  /** The Almanac, with Ride on the pages that open a mode (only from the title: a run under way is not left from a
   *  book). */
  private almanacWithModes(): AlmanacModel {
    const d = this.save.data;
    const m = almanacModel(d, this.daily.tagline);
    if (this.phase !== 'title') return m;
    const legs = legsOpen(d);
    const best = d.longNight;
    return {
      ...m,
      modes: {
        night: legs > 0 ? { legs, best: best && (best.legs > 0 || best.z > 0) ? depthWords(best) : null } : null,
        mirrors: MOUNTAINS.filter((x) => this.isOpen(x) && mirrorOpen(d, x.id)).map((x) => x.id),
        trial: this.trialsOpen() && this.trialReady ? trialWords(this.trial) : null,
      },
    };
  }

  /** The night ends on this leg (a fall with no get-up left, or its last open leg crossed): its depth against the
   *  best (a revive's second card settles it again, deeper or not). */
  private settleNight(sim: Sim): void {
    const night = this.night;
    if (!night) return;
    const depth = nightDepth(night, sim.finished, sim.distance);
    const d = this.save.data;
    const out = settleLongNight(d.longNight, depth.legs, depth.z);
    if (out.save) d.longNight = out.save;
    // (A new best said once a night, whatever a revive's second card finds.)
    this.nightEnd = { ...depth, best: out.newBest || (this.nightEnd?.best ?? false) };
  }

  /** A night's last results: the one button rides the night again, and the depth is its reason. */
  private nightResults(r: ResultsModel, end: { legs: number; z: number; best: boolean }): ResultsModel {
    const d = this.save.data;
    const deepest = d.longNight ?? end;
    const said = depthWords(end);
    const sub = end.best ? tn('night.again.best', { said }) : tn('night.again.deepest', { said, deepest: depthWords(deepest) });
    const text = tn('night.again');
    const aria = tn('night.again.aria', { said });
    this.againTo = null;
    this.promised = null;
    return {
      ...r,
      runAgainLabel: { text, aria },
      spine: r.spine ? { ...r.spine, primary: { kind: 'again', text, sub, aria } } : r.spine,
      raceLine: { text: tn('night.race', { sub }), tone: 'event' },
    };
  }

  /** The trials lane: a Trial's results. The one button rides the Trial again, its line the medal to take next (or,
   *  with gold, your best to beat); the race line says which medal and how far from the next. */
  private trialResults(r: ResultsModel, t: Trial, out: TrialOutcome, g: TrialTargets): ResultsModel {
    const d = this.save.data;
    const held = out.best;
    const best = d.trials?.[t.week]?.best;
    const sub = held >= 3 ? (best !== undefined ? ttr('trial.again.heldBest', { figure: figureText(t.measure, best) }) : ttr('trial.again.held')) : ttr('trial.again.at', { medal: medalWord(held + 1), figure: figureText(t.measure, g[held]) });
    const text = ttr('trial.again');
    const aria = ttr('trial.again.aria', { name: trialWords(t).name, sub });
    this.againTo = null;
    this.promised = null;
    return {
      ...r,
      runAgainLabel: { text, aria },
      spine: r.spine ? { ...r.spine, primary: { kind: 'again', text, sub, aria } } : r.spine,
      raceLine: { text: out.line, tone: 'event' },
      trial: { medal: out.medal, line: out.line, ...out.moment },
    };
  }

  /** Run Again off a night's results (or its crash beat, skipped): the depth settled if it was not yet. */
  private endNightRun(): void {
    if (this.run && !this.nightEnd) this.settleNight(this.run.sim);
    this.save.flush();
  }

  /** Ends any night under way (Home, the title). */
  private endNight(): void {
    // (The title comes back on the mountain the save picked, not the leg the night ended on.)
    if (this.night) this.mountain = this.savedMountain();
    this.night = null;
    this.nightEnd = null;
    this.nightStep = false;
    this.nightBeatOff?.();
    this.nightBeatOff = null;
  }

  /** Between two legs (a leg's line crossed, its run settled quietly): what rides in, over the live scene for a
   *  breath, then the next leg. A tap or a key goes at once. */
  private nightBetween(sim: Sim): void {
    const night = this.night;
    if (!night) return;
    const next = nightOn(night, this.nightHeld ?? { lantern: sim.s.lantern, getUps: sim.s.getUps, charms: sim.charms });
    if (!next) return;
    this.night = next;
    // (A leg revived after a fall and then finished rides on: the depth that fall settled is not the night's end.)
    this.nightEnd = null;
    const run = this.run;
    let off: (() => void) | null = null;
    const go = (): void => {
      if (this.nightGo !== go) return;
      this.nightGo = null;
      this.nightBeatOff = null;
      off?.();
      if (this.night !== next || this.run !== run || this.phase !== 'results') return;
      this.nightStep = true;
      this.runAgain();
    };
    this.nightGo = go;
    off = showNightBeat(this.root, nightBeat(next), reduced(), go);
    // (Round 11, the smooth1 lane: the next leg's mountain made and compiled under the beat, prepareCourse.)
    const legAt = MOUNTAINS.find((m) => m.id === nightLeg(next).mountain);
    if (legAt) void this.prepareCourse(legAt, true);
    this.nightBeatOff = () => {
      this.nightGo = null;
      off?.();
    };
  }

  /** The beat between legs is over: Run Again starts the next leg. */
  private nightStep = false;

  /** What a night's leg held as it crossed its line (crossedLine). */
  private nightHeld: { lantern: number; getUps: number; charms: number[] } | null = null;

  /** The beat between legs going on to the next (its own timer, a tap on it, or Run Again's key). */
  private nightGo: (() => void) | null = null;

  /** Starts a run. `again`: a Restart, under the sky the last one had. */
  private startRun(again = false): void {
    const d = this.save.data;
    this.ui.closeMenus();
    this.ui.hideTitle();
    // (Run Again and a new reveal both cancel any sound still scheduled by the last screen.)
    this.hideResults();
    // (Round 11, smooth3: and the card goes now, not over its 200 ms fade: the run's first picture comes two to four
    // frames after the click, and it and the ten after it came up under the last results.)
    this.ui.cutResults();
    // (The modes lane: a Long Night's leg rides its own mountain, mirrored or not; any run's mirror is fixed here.)
    this.nightBeatOff?.();
    this.nightBeatOff = null;
    const leg = this.night ? nightLeg(this.night) : null;
    if (leg) this.mountain = MOUNTAINS.find((m) => m.id === leg.mountain) ?? this.mountain;
    // (The trials lane: the week's Trial picked rides its mountain, mirrored or not, under its rules; never a night's leg.
    // A run's Trial is fixed here, as its mirror is, and held through its results.)
    const trial = !leg && this.trialPick && this.trialReady ? this.trial : null;
    this.trialRun = trial;
    this.trialOut = null;
    this.trialTally = newTally();
    this.trialMedalAtStart = trial ? trialMedalNow(d.trials, trial.week) : 0;
    if (trial) this.mountain = trialMountain(trial);
    this.mirrorRun = leg ? leg.mirror : trial ? trial.mirror : this.mirrorPick && this.mirrorOpenHere();
    // Chaos: the first run of a session is always plain. A friend's challenge replays their
    // conditions from the second attempt on (the rematch).
    const seed = (Math.random() * 4294967296) >>> 0;
    let chaos = rollChaos(seed, this.sessionRuns, this.lastMood, eventsFor(this.mountain.seed));
    // (Round 12, dev only: `?roll=<n>` pins the run's roll, so a feel route's rides meet the same set pieces, charms and field.)
    if (import.meta.env.DEV && DEV.has('roll')) chaos = rollChaos(Number(DEV.get('roll')) >>> 0, this.sessionRuns, this.lastMood, eventsFor(this.mountain.seed));
    if (!leg && this.challenge && this.linkFriend()) {
      chaos = this.challenge.attempts > 0 && this.sessionRuns > 0 ? this.challenge.record.chaos : { ...chaos, mood: Mood.None, event: ChaosEvent.None };
      this.challenge.attempts++;
    }
    // The Cup is one week's mood and event, whoever rides and however often.
    if (this.mountain.id === 'cup') chaos = cupChaos(this.cup.tagline);
    // And Today's Race its day's, clear weather for everyone.
    const today = this.mountain === this.daily;
    if (today) {
      chaos = dailyChaos(this.daily.tagline);
      this.askBoard();
    }
    if (DEV_ON && (DEV.has('mood') || DEV.has('event'))) chaos = { mood: Number(DEV.get('mood') ?? 0) as Mood, event: Number(DEV.get('event') ?? 0) as ChaosEvent, seed: chaos.seed || 7 };
    // (r7, dev only: ?variant=N rides every set piece's Nth variant, ?legend=1 or 2 the mountain's legend.)
    if (DEV_ON && DEV.has('variant')) chaos = rollForVariant(courseFor(this.mountain.seed, false, CORE), chaos, Number(DEV.get('variant')));
    if (DEV_ON && DEV.has('legend')) chaos = { ...chaos, event: ChaosEvent.None, legend: Number(DEV.get('legend')) };
    // A leg of the Long Night: its chaos is the night's, rising leg by leg (modes.ts legChaos).
    if (leg) chaos = leg.chaos;
    // A Trial is its week's sky, whoever rides and however often (trial.ts trialFor).
    if (trial) chaos = trial.chaos;
    // (A Restart is the same run: its mood, its event and, by the roll's seed, its field. pickField.)
    if (again) chaos = this.chaos;
    this.chaos = chaos;
    if (chaos.mood !== Mood.None) this.lastMood = chaos.mood;
    this.sessionRuns++;
    // (Round 11: a step that waited on the switch's title is taken at this run's results.)
    this.switchHeld = false;

    // (A save's very first run ends at the first stage line, on a course of its own: shortrun.ts.)
    this.short = this.shortNow(!!leg);
    this.applyHour();
    this.world.setCourse(this.mountain.seed, this.short, CORE);
    this.world.setMood(chaos.mood, true);
    this.applyMirror(this.mirrorRun);
    this.director.mirrored = this.mirrorRun;
    this.world.journeyAt = null;
    this.duel = this.duelHere();
    this.lossesAtStart = this.duel?.kind === 'duel' ? (d.losses?.[this.duel.rider.key] ?? 0) : 0;
    this.twelveOutcome = null;
    // (Every rider in a short first run is read at its line.)
    this.ghosts.lineStage = this.short ? SHORT_STAGE : null;
    this.ghosts.great = this.world.course.greatRamp;
    this.ghosts.course = this.world.course;
    this.world.setStageFinish(this.short ? SHORT_STAGE : null);
    this.log.add('ride', { what: this.mountain.id, n: this.save.data.runs + 1 });
    this.logAt = performance.now();
    this.goal = this.goalNow();
    const field = this.pickField(chaos);
    this.promised = null;
    this.ghosts.setField(field);
    // (Round 12, p1: a first run's opener answers you until its seconds after the race arrives, pacer.ts openerEnd; on a
    // run 1 a link put on another mountain, as round 8 timed it, openerHeldS. A link that leaves run 1 on Pinecrest, a
    // stale Daily's or a friend's there, keeps Pinecrest's 40 s: the critic's second read, minor 2.)
    this.ghosts.raceFromS = openerHeldS(raceFromFor(d.runs), this.mountain.id !== 'pinecrest');
    // (Round 11, the smooth4 lane: the world's ghosts are set on the first frame after the click, startNext below.)
    // The mountain's graveyards, from where the whole pool fell (not the field's): cairns on the bank,
    // and a beat for riding past each alive. Set every run ([] clears the last mountain's).
    // (The bundled mountains are named together, so no place name stands on two of them.)
    this.graves = this.mountain.id === 'daily' || this.mountain.id === 'cup' ? graveyards(this.poolForMountain(this.mountain), this.mountainKey()) : (this.bundledGraves().get(this.mountain.id) ?? []);
    this.world.setGraveyards(this.graves);

    this.input.releaseAll();
    // Dev demo: the rider replays an expert pool run (for capturing showcase moments).
    let source: InputSource = this.input;
    let sled = today ? this.daily.sled : d.sled;
    let demo = false;
    let demoTokens: ReturnType<typeof decodeLog>['events'] | null = null;
    if (DEV_ON && DEV.has('demo')) {
      // (A Trial's demo replays a rider of its own field: that record rode the Trial's rules.)
      const pool = trial ? this.trialPool : this.poolForMountain(this.mountain);
      const pick = pool[Math.max(0, pool.length - 1 - Number(DEV.get('demo')))];
      if (pick) {
        const rec = recordFromString(pick.record);
        const log = decodeLog(rec.inputs);
        demoTokens = log.events;
        let i = 0;
        // The recorded slipstream bit too: drafting this live field instead made the physics diverge
        // (fox84's 3,584 m run hit a tree at 216 m).
        source = { sample: () => { const b = log.inputs[Math.min(i++, log.inputs.length - 1)] ?? 4; return { steer: b & 15, action: (b & 16) !== 0, draft: (b & 32) !== 0, spirit: (b & 64) !== 0 }; } };
        demo = true;
        this.demoExtra = { charmPool: rec.charmPool, ...(rec.charmGates ? { charmGates: rec.charmGates } : {}), ...(rec.carry ? { carry: rec.carry } : {}), ...(rec.firstRun ? { firstRun: true } : {}), ...recordRules(rec) };
        chaos = rec.chaos;
        this.chaos = chaos;
        sled = rec.sled;
        this.world.setMood(chaos.mood);
        // The replayed run rides exactly on the rider: drop it from the field however it came in
        // (the pool entry, or your best or grudge saved from an earlier demo run).
        const same = (r: string): boolean => {
          try {
            const o = recordFromString(r).inputs;
            return o.length === rec.inputs.length && o.every((v, i) => v === rec.inputs[i]);
          } catch {
            return false;
          }
        };
        this.ghosts.setField(field.filter((f) => f.name !== pick.name && !same(f.record)));
        this.world.setGhostField(this.ghostField());
      }
    }
    // (A mirror's steer is read the other way as the sim takes it; a leg carries in what the last one held.)
    this.input.mirrored = this.mirrorRun;
    const extra = this.runExtra(demo);
    if (leg?.carry && !demo) extra.carry = leg.carry;
    // (A new run's clip is its own: one kept from the last results is dropped.)
    this.clipKept = null;
    // (A Trial hands the sim its mountain, its chaos and its charm pool, and nothing else: trial.ts trialConfig. Its
    // gates stand as on any run, three, and it is never a save's first run.)
    const tc = trial ? trialConfig(trial, sled) : null;
    if (tc) {
      const rules = trialRules(extra);
      for (const k of Object.keys(extra) as Array<keyof RunExtra>) delete extra[k];
      extra.charmPool = tc.charmPool;
      // (Round 11: a Trial rides the new rules as every mode does. Round 12: and the window's, as the Trial's field rides
      // them, trialfield.ts.)
      Object.assign(extra, rules);
      // (Round 12, dev server only: and the feel build's candidates, so a Trial rides what the tag names.)
      if (import.meta.env.DEV && FEEL?.sim) extra.feel = FEEL.sim;
    }
    this.run = new Run(tc ? tc.seed : this.mountain.seed, tc ? tc.chaos : chaos, sled, source, extra);
    // (Its tally, tick by tick, as the field's riders were judged.)
    if (tc) this.run.onStep = (s) => tallyStep(this.trialTally, s);
    this.run.draftProbe = demo ? null : this.ghosts.draftProbe;
    // (Round 8: the field's showdowns and spirit steals; a demo replays its own log and decides nothing.)
    this.ghosts.deal(!demo && this.run.sim.b, chaos.seed, this.short ? POWER.wave : -1);
    this.run.rivalProbe = demo ? null : this.ghosts.rivalProbe(this.run.sim.lineZ, this.run.sim.mx !== null, duelsOn(this.run.sim));
    // (Round 11, the course0 lane, dev only: a demo replays its record's own tokens too, a showdown won or a wisp stolen,
    // at the ticks the record has them, as replayRecord does. Nearly every pool record carries some, and without them
    // the demo left its record within seconds: the stills showed a run nobody rode.)
    if (demoTokens && demoTokens.size) {
      const toks = demoTokens;
      const run = this.run;
      const prev = run.onStep;
      for (const e of toks.get(0) ?? []) run.queueToken(e);
      run.onStep = (s) => {
        prev?.(s);
        for (const e of toks.get(s.tick) ?? []) run.queueToken(e);
      };
    }
    {
      const run = this.run;
      const prev = run.onStep;
      const gap = (this.gap = new GapLog());
      const squares = (this.squares = today && !demo ? new SquareLog(run.sim.course.finishZ) : null);
      this.tryAt = -1;
      run.onStep = (s) => {
        prev?.(s);
        gap.step(s);
        if (!squares) return;
        squares.step(s);
        // (A try is used once it is really being ridden: today.ts TRY_S.)
        if (this.tryAt < 0 && squares.ridden && s.tick >= TRY_S * 60) this.takeTry();
      };
    }
    this.loop = new FixedLoop(() => this.run!.tick());
    this.world.trackSnow.setGold(this.run.sim.config.tracks?.gold ?? []);
    if (this.badPlace?.key !== this.mountainKey()) this.badPlace = null;
    this.world.marks.plant(this.badPlace && !demo ? this.badPlace.from : null);
    this.world.marks.hand(null);
    this.world.beginRun(this.run.cur, chaos.event, sled);
    this.world.resetFeel();
    this.phase = 'run';
    this.paused = false;
    this.reviveUsed = false;
    this.doubled = false;
    this.giftsPersisted = 0;
    this.bestPaid = 0;
    // (A short run's time is a stage's: the mountain's medals are not for it.)
    this.runMedals = this.short ? null : medalsFor(this.poolForMountain(this.mountain), this.run.sim.course.finishZ);
    this.bestPersisted = false;
    this.newBestThisRun = false;
    this.newBestTime = false;
    const had = d.best[this.mountainKey()];
    this.bestAtStart = had ? { ...had } : null;
    this.lastAtStart = lastRunOf(d, this.mountainKey());
    const climb = d.climb?.[this.mountainKey()];
    this.climbAtStart = climb ? (JSON.parse(JSON.stringify(climb)) as Climb) : null;
    this.tumbles = 0;
    this.fallsIn = [];
    this.ridden = { survived: [], finales: [], legends: [], pieces: [], races: [], chains: 0, saves: 0 };
    this.wallRides = 0;
    this.lastWallTick = -1e9;
    this.grinds = 0;
    this.recordsThisRun.clear();
    this.passedThisRun.clear();
    this.passBonus = 0;
    this.gatesThisRun = [];
    this.masteryFresh = [];
    this.grudgeBeaten = false;
    this.markAtStart = unlockMark(d);
    this.settlement = null;
    this.sledWon = null;
    this.spineFacts = { tricks: [], charms: [], synergies: [], showdownsWon: 0, moments: [] };
    this.piecesAsked.clear();
    this.leavePhoto(false);
    this.beginShots();
    this.spineSettlement = null;
    this.linesCredited = 0;
    this.againTo = null;
    this.medalsAtStart = medalWorth(d);
    this.dayMedalAtStart = this.mountain.id === 'daily' ? dailyMedalNow(d.daily, this.daily.tagline) : this.mountain.id === 'cup' ? cupMedalNow(d.cup, this.cup.tagline) : 0;
    this.lanternfallPagedAtStart = almanacOpens(d, 'lanternfall');
    this.results = null;
    this.airTicks = 0;
    this.airTickAt = 0;
    this.hintTimer = 0;
    this.hintShown = null;
    this.jumpNamedAt = null;
    this.hintTail = null;
    this.hints.reset();
    this.heldLip = false;
    this.lostCombo = 0;
    this.grudgeLine = null;
    this.grudgeStrong = false;
    this.crashTicks = 0;
    this.voiceAt = 0;
    this.voiceTick = this.run.sim.tick;
    this.packHold = false;
    this.wreckShown.length = 0;
    this.rankAtCrash = null;
    this.gapAtCrash.clear();
    this.renderTime = this.time;
    // A deep copy of the grudge as the run started: settleGrudge reads it again after a revive, so a
    // second crash settles the same run the same way.
    const g = d.grudge[this.mountainKey()];
    this.grudgeAtStart = g ? (JSON.parse(JSON.stringify(g)) as Grudge) : null;
    // (Round 11, first2: a run past a save's first whose first charm gate stands near the start holds its mood's reveal
    // and its start-line call until the gate is ridden: liftStart.)
    // (Round 12, q1: only a first gate inside the start's run-in holds the start, voice.ts holdGateZ: one farther out
    // starts the run as any other. Every first gate stands at 110 m, so a run past a save's first is held, but on
    // Lanternfall: from a save's run 2, inside the window, its first gate stands at 575 m and the run is not held.
    // A Daily and a Cup keep 110 m and the hold; DECISIONS 471.)
    const holdZ = d.runs > 0 ? holdGateZ(this.run.sim) : -1;
    this.startHold = holdZ >= 0 ? { fire: null, at: -1 } : null;
    this.beginDirector(chaos);

    this.audio.setScene('run');
    this.audio.setMood(chaos.mood, biomeForSeed(this.mountain.seed), this.hillId());
    // (Round 10, the hud lane: the run's number, so the lantern, the boost's key and the flow's word arrive on their runs;
    // a first ride has no reveal card, and a rolled event is said by its warning when it comes.)
    // (Round 11, teach1: what the HUD has been taught on this save, before it comes up, and the run's teaching from its
    // first frame.)
    this.teach.begin(d.runs, d.hints, d.hintsSeen ?? {}, this.run.sim, this.ui, !d.settings.hints);
    // (Round 12, q1: the Voice starts the run, its arrivals keyed to the run's number; a points Trial or a score mission
    // keeps the running score in the first ten runs, reached.ts scoreSaid. In dev it keeps its drops, game/voice.ts.)
    // (One message at a time, DECISIONS 511, but in a Trial ridden for points, whose score is its whole point.)
    voice.start(d.runs + 1, this.trialRun?.measure === 'score' || d.missions.active.some((a) => a.id.startsWith('score')), this.trialRun?.measure !== 'score');
    voice.log = import.meta.env.DEV;
    // (Round 11, the smooth4 lane: it comes up at the run's first frameRun, written in the frame it is first shown, not
    // here: here it cost the click's frame 2 to 14 ms and stood over the last picture for the frames before the run's.)
    this.hudDue = d.runs + 1;
    this.runNoNow = d.runs + 1;
    // (A Restart's reveal has been read.)
    // (DECISIONS 523: the start says one line, who to beat. The weather had it, with its rule, the event to come and what
    // that pays: four lines before the sled had moved. It now has a card of its own past the first bend, its name and its
    // rule; an event is said by its own warning when it comes, as on a first ride.)
    const moody = chaos.mood !== Mood.None && d.runs > 0 && !again;
    const mi = moodInfo(chaos.mood);
    const run0 = this.run;
    const sayWeather = (): void => {
      void this.ui.reveal({ mood: { id: chaos.mood, name: moodWords(mi.key).name, rule: moodWords(mi.key).rule }, event: null, reel: [], late: true });
      requestAnimationFrame(() => {
        if (this.run === run0 && this.phase === 'run') this.audio.cueReveal(REVEAL_TIMING, reduced(), 1);
      });
    };
    // (Round 11, first2: under a start held for its first gate it waits for the gate, liftStart.)
    this.thunder = -1;
    this.weather = null;
    if (moody && this.startHold) this.startHold.fire = sayWeather;
    else if (moody) this.weather = sayWeather;
    // A duel says so as it starts: who to beat (its time is on the title, and the gap beside the place says the rest).
    if (this.duel) {
      const duel = this.duel;
      const rec = duel.kind === 'duel' ? duelRecord(this.poolForMountain(this.mountain), duel.rider) : null;
      const theirs = rec && duel.kind === 'duel' ? this.rivalRides(duel.rider, rec, this.mountainKey()) : null;
      const line = duelStartLine(duel, rec ? { ...poolStanding(rec), ...(theirs ? { time: theirs.time } : {}) } : null, this.bestAtStart?.time ?? null);
      const run = this.run;
      window.setTimeout(
        () => {
          if (this.run === run && this.phase === 'run') this.ui.toast(line.text, 'grudge');
        },
        700,
      );
    }
    // A Trial names its twist once as it starts, its measure, and the family it
    // deals or its name. (The stage line carries the medal's next target from here on.)
    if (trial) {
      const run = this.run;
      window.setTimeout(
        () => {
          if (this.run !== run || this.phase !== 'run') return;
          const w = startWords(trial);
          this.ui.toast(w.text, 'info', w.sub);
        },
        700,
      );
    }
    this.platform.gameplayStart();
    // (Round 11, the smooth1 lane: the field's bodies are made on the next frame, which draws nothing either, not on each
    // ghost's first pose in the run's first picture: 18 to 25 ms, a frame of their own, ghosts.ts makeBodies. And a piece of
    // the start not made ahead, as a moody run's are not (its light remakes them), each on a frame of its own after.)
    const pieces = (): void => {
      if (this.world.makeStartPiece() && this.world.startPieceDue) this.startNext = pieces;
    };
    const bodies = (): void => {
      this.world.ghosts.makeBodies();
      if (this.world.startPieceDue) this.startNext = pieces;
    };
    // (The smooth3 lane: a moody start's props, rails and set pieces remade in its light first, on a frame of their own:
    // world.ts settleMood.)
    // (Round 11, the smooth4 lane: on a frame before it, the first after the click, the world's ghosts are set, and
    // restarted as beginRun restarted them, so the field stands as it did. On the click's frame they cost it 5 to 28 ms.
    // Every start's first picture is a frame later.)
    const run = this.run;
    this.startNext = () => {
      if (this.run === run) {
        this.world.setGhostField(this.ghostField());
        this.world.ghosts.resetRun();
      }
      this.startNext = () => {
        if (this.world.settleMood()) this.startNext = bodies;
        else bodies();
      };
    };
  }

  /** The trials lane: the stage line's words in a Trial, the medal's next target as the run stands (trial.ts stageWords). */
  private trialStage(sim: Sim): string | undefined {
    const t = this.trialRun;
    const g = this.trialGoals;
    if (!t || !g) return undefined;
    return stageWords(t, g, { seconds: (sim.finished ? sim.s.finishTick : sim.tick) / 60, score: sim.score, perfects: sim.stats.perfects, tumbles: this.trialTally.tumbles });
  }

  /** The ghost layer's field: each track's id, name, kind and the sled it rode, with its role and
   *  nemesis flags. */
  private ghostField(): Array<{ id: number; name: string; kind: GhostKind; role?: GhostEntry['role']; nemesis?: boolean; sled?: number }> {
    return this.ghosts.tracks.map((t) => {
      const g: { id: number; name: string; kind: GhostKind; role?: GhostEntry['role']; nemesis?: boolean; sled?: number } = { id: t.entry.id, name: t.entry.name, kind: t.entry.kind };
      const sled = this.ghostSled(t.entry);
      if (sled !== undefined) g.sled = sled;
      if (t.entry.role) g.role = t.entry.role;
      if (t.entry.nemesis) g.nemesis = true;
      return g;
    });
  }

  /** The sled a ghost's record rode (decoded once per entry); undefined for a record that will not decode. */
  private ghostSled(e: GhostEntry): number | undefined {
    if (this.sledOf.has(e)) return this.sledOf.get(e);
    let sled: number | undefined;
    try {
      sled = recordFromString(e.record).sled;
    } catch {
      sled = undefined;
    }
    this.sledOf.set(e, sled);
    return sled;
  }
  private readonly sledOf = new WeakMap<GhostEntry, number | undefined>();

  /** Hands the director this run's snapshots (taken before the run can change the save). */
  private beginDirector(chaos: ChaosRoll): void {
    const d = this.save.data;
    const key = this.mountainKey();
    const g = d.grudge[key];
    const goal = this.friendGoal();
    this.director.beginRun({
      mood: chaos.mood,
      event: chaos.event,
      triggerZ: this.run ? this.run.sim.dyn.triggerZ : Infinity,
      // (DECISIONS 523: no weather's card at the start, sayWeather.)
      hasReveal: false,
      revealLeaveS: 0,
      said: this.duel !== null || this.trialRun !== null,
      callHeld: this.startHold !== null,
      // (Round 12, q1: the race arrives on run 2 at 6 s; the start-line call waits for it.)
      raceFromS: raceFromFor(d.runs),
      bestDistAtStart: d.best[key]?.distance ?? 0,
      bestTimeAtStart: d.best[key]?.time ?? null,
      bestSplitsAtStart: d.best[key]?.splits ?? null,
      bestScoreAtStart: topScore(d.best[key]),
      bestComboAtStart: d.stats.bestCombo,
      grudgeAtStart: g ? { name: g.name, record: g.record, them: g.them ?? 1, streak: g.streak ?? 1 } : null,
      friend: goal ? { name: goal.name, distance: goal.standing.distance, time: goal.standing.time } : null,
      lifetimePassed: d.ghostsPassed,
      // (A mountain opens at the line now, unlock.ts, so none is announced mid-run: the results say it.)
      unlockLadder: [],
      graveyards: this.graves,
      // A named mountain's authored set pieces; a Daily's or a Cup's biggest places.
      marquee: planMarquee(courseFor(this.mountain.seed, false, CORE), this.mountain.id === 'daily' || this.mountain.id === 'cup' ? null : this.mountain.id, this.chaos),
      // (Round 12, q2, R1: the run's goal, said once on the snow and held on the pill in the last stretch.)
      goal: this.goal && this.goal.key === key ? this.goal : null,
      rival: this.duel?.kind === 'duel' ? this.duel.rider.name : null,
    });
    this.director.time.reset();
  }

  /** What this run is for, in a few words (the pause card's one line); null with no goal of its own. */
  private goalLine(): string | null {
    const g = this.goal;
    return g && g.key === this.mountainKey() ? runGoalWords(g) : null;
  }

  /** The course strip's feed (HudModel.course): the stage ends once a course, the ghosts read each frame into one array. */
  private readonly strip: { marks: number[]; ghosts: number[] } = { marks: [], ghosts: [] };
  private stripOf: Sim['course'] | null = null;
  private stripTo = 0;

  private courseStrip(sim: Sim): { marks: number[]; ghosts: number[] } {
    const lineZ = sim.lineZ;
    if (this.stripOf !== sim.course || this.stripTo !== lineZ) {
      this.stripOf = sim.course;
      this.stripTo = lineZ;
      this.strip.marks = sim.course.stages.slice(0, sim.endStage).map((s) => s.z1 / lineZ);
    }
    this.strip.ghosts.length = 0;
    for (const t of this.ghosts.tracks) if (t.ready) this.strip.ghosts.push(Math.min(1, Math.max(0, this.ghosts.zAt(t, sim.tick) / lineZ)));
    return this.strip;
  }

  private runAgain(): void {
    if (this.phase !== 'results' && this.phase !== 'crashed') return;
    // (Round 10: a second press while an ad is asked for or plays does nothing; the first press starts the run after.)
    // (Round 11: nor one while the run it asked for waits for its frame, startNext.)
    if (this.ads.busy || this.startNext || this.againWaits) return;
    // (Round 10: a tier change between runs compiles behind the results card first, world.warm.)
    if (this.world.warming) {
      void this.world.whenWarm().then(() => this.runAgain());
      return;
    }
    // (Between two legs of a night, Run Again's key goes on to the next leg at once, and the beat's own end comes
    // here to start it.)
    if (this.nightGo) return this.nightGo();
    if (this.phase === 'results' && this.todayOver()) return this.afterToday();
    if (this.nightStep) {
      this.nightStep = false;
      const leg = this.night ? MOUNTAINS.find((m) => m.id === nightLeg(this.night!).mountain) : undefined;
      this.startWhenReady(leg ? this.prepareCourse(leg, true) : Promise.resolve(), () => this.startRun());
      return;
    }
    this.finalizeRun();
    // (A night's last results: Run Again rides a new night from its first leg. A night still riding never shows
    // its results; a crash beat skipped into Run Again ends it where it fell, settled as its results would.)
    if (this.night) {
      this.endNightRun();
      this.ads.runEnded();
      this.night = null;
      if (this.newNight()) {
        const first = MOUNTAINS.find((m) => m.id === nightLeg(this.night!).mountain);
        this.startWhenReady(first ? this.prepareCourse(first, true) : Promise.resolve(), () => this.startRun());
        return;
      }
    }
    this.followAgain();
    this.ads.runEnded();
    // (Round 11, the smooth1 lane: onto another mountain, the results' next rung or the Daily, it is compiled now, behind
    // the results card, prepareCourse.)
    const ready = this.prepareCourse(this.mountain, false);
    // (Round 10: a midgame only here, between runs, at most every 3 minutes, and never after a screen that offered a
    // revive: ads.ts. The UI is blocked until it ends, either way.)
    const ad = this.ads.between();
    if (ad) {
      this.hideResults();
      this.startWhenReady(Promise.all([ad, ready]), () => this.startRun());
      return;
    }
    this.startWhenReady(ready, () => this.startRun());
  }

  /** Round 11 (the smooth1 lane): Run Again waits on its mountain's compile (startWhenReady); a second press meanwhile
   *  does nothing. */
  private againWaits = false;

  /** Round 11: `go` starts the run on the frame after `ready` (startNext), Ride and Run Again held until then; not if the
   *  player has gone elsewhere meanwhile (Home from the results). */
  private startWhenReady(ready: Promise<unknown>, go: () => void): void {
    this.againWaits = true;
    const phase = this.phase;
    const run = this.run;
    const then = (): void => {
      this.againWaits = false;
      // (From the results or the crash beat, which may have turned into the results meanwhile; from the title, the title.)
      // (A Restart, from the run it leaves.)
      const still = phase === 'title' || phase === 'run' ? this.phase === phase : this.phase === 'results' || this.phase === 'crashed';
      if (still && this.run === run) this.startNext = go;
    };
    void ready.then(then, then);
  }

  /**
   * Round 11 (the smooth1 lane): the next run's mountain, when it is not the one the world stands on (Run Again onto the
   * results' next rung or the Daily, a night's next leg), set now and compiled behind the results card or the night's
   * beat, so a run never starts on a compile: one in a run left its picture frozen for 15.8 s (notes/r11-teach0.md 10).
   * Until the run starts the world holds its last picture (frameRun). Resolves once no compile is running.
   */
  private prepareCourse(m: MountainDef | RideMountain, night: boolean): Promise<void> {
    // (A short first run's course is its own, with the great ramp on it; the run after it rides the plain one.)
    const starter = !night && this.shortNow();
    if (courseFor(m.seed, starter, CORE) !== this.world.course) {
      // (Its hour as startRun sets it: a night's legs ride the day, applyHour reads the mountain Run Again has picked.)
      if (night) setHour('day');
      else this.applyHour();
      this.world.setCourse(m.seed, starter, CORE);
    }
    // (Round 11, the smooth3 lane: and its start's ground made ahead, world.ts whenStartReady.)
    return this.world.whenStartReady();
  }

  /** The run is over, one way or another: what the session log keeps of it. */
  private logEnd(k: 'line' | 'wreck' | 'restart' | 'quit'): void {
    const sim = this.run?.sim;
    if (!sim) return;
    const said = voice.said.size;
    if (k !== 'line') {
      this.log.add(k, { z: sim.distance, s: sim.tick / 60, said, ...(k === 'wreck' && sim.s.crashCause ? { what: sim.s.crashCause } : {}) });
      return;
    }
    const you = this.youStanding(sim);
    const field = this.ghosts.tracks.filter((t) => t.ready);
    this.log.add('line', { z: sim.distance, s: sim.s.finishTick / 60, n: 1 + field.filter((t) => aheadOf(trackStanding(t), you)).length, of: field.length + 1, said });
  }

  /** The run you are in, from its start again (the greenlight review): left as Home leaves it, with nothing settled, and
   *  with no ad. Never a Long Night's leg, whose lantern the legs before it filled. */
  private restart(): void {
    if (this.phase !== 'run' || this.night || this.photo || this.startNext || this.againWaits || this.ads.busy) return;
    this.logEnd('restart');
    this.finalizeRun();
    // (Today's Race: starting again after ten seconds uses the next try, and there may be none.)
    if (this.todayOver()) return this.home();
    // (Held as it stands until the new run's first frame.)
    this.paused = true;
    this.ui.hidePause();
    this.ui.hideHud();
    this.startWhenReady(this.prepareCourse(this.mountain, false), () => this.startRun(true));
  }

  // ---------------------------------------------------------------- Today's Race (DECISIONS 520, today.ts)

  /** Which of the day's tries this run is (0 the first), once it counts as one; -1 until then. */
  private tryAt = -1;
  /** Your ride in ten squares, on Today's Race. */
  private squares: SquareLog | null = null;

  /** This run is one of the day's three from here on. */
  private takeTry(): void {
    this.tryAt = useTry(this.save.data, this.daily.tagline);
    this.save.save();
  }

  /** Today's Race is picked and its three tries are used. (Dev: a demo rides on.) */
  private todayOver(): boolean {
    return this.mountain === this.daily && !this.night && !this.trialPick && !(DEV_ON && DEV.has('demo')) && triesLeft(this.save.data, this.daily.tagline) === 0;
  }

  private todayNow(): TodayView {
    return todayView(this.save.data, this.daily, this.dailyTimes, new Date());
  }

  /** Today's Race's results: the place and the gap as any race's, then the tries. No second chance after a wreck (a try is
   *  a try), no medal and no other goal; after the third the picture stands where the gap did, and the button sends it. */
  private todayResults(r: ResultsModel): ResultsModel {
    const v = this.todayNow();
    this.againTo = null;
    this.promised = null;
    return {
      ...r,
      canRevive: false,
      canDouble: false,
      adblockNote: false,
      finish: r.finish ? { ...r.finish, medal: 0 } : r.finish,
      raceLine: null,
      nextGoal: null,
      // (Your best goes to a friend, whichever try it was; after the last the one button sends it.)
      canChallenge: v.best !== null && v.left > 0,
      sendItBack: false,
      today: v,
      todayPic: this.pictureNow(v)?.url ?? null,
    };
  }

  /** The day's picture (ui/todaycard.ts): your best over the scene it was drawn on, kept while the page is open. */
  private todayPicture: { day: string; time: number; blob: Blob; url: string } | null = null;
  private pictureAsk = false;

  private pictureNow(v: TodayView): { blob: Blob; url: string } | null {
    const p = this.todayPicture;
    return p && p.day === v.day && p.time === v.best ? p : null;
  }

  /** Draws the picture over the next frame of the scene on screen, once the three tries are ridden: before the press that
   *  sends it, so the share sheet opens inside the tap. */
  private drawPicture(): void {
    const v = this.todayNow();
    if (this.mountain !== this.daily || v.left > 0 || v.best === null || this.pictureAsk || this.pictureNow(v)) return;
    const { day, best } = v;
    this.pictureAsk = true;
    void import('../ui/todaycard').then(
      (m) =>
        this.takePicture((c) => {
          const scale = c.width / Math.max(1, c.clientWidth || c.width);
          const shot = m.todayShot(c, this.world.riderScreen.x * scale, this.world.riderScreen.y * scale);
          const words = { date: dayLong(day), time: clock(best), name: this.save.data.name, hill: mountainName(v.hill), sled: sledName(sledById(v.sled).key), squares: v.squares ?? '' };
          void (shot ? m.drawToday(shot, words) : Promise.resolve(null)).then((blob) => {
            this.pictureAsk = false;
            if (!blob) return;
            if (this.todayPicture) URL.revokeObjectURL(this.todayPicture.url);
            const url = URL.createObjectURL(blob);
            this.todayPicture = { day, time: best, blob, url };
            this.ui.todayPicture(url);
          });
        }),
      () => {
        this.pictureAsk = false;
      },
    );
  }

  /** Your best ride of the day to a friend: the picture and the link through a phone's share sheet, else the message copied
   *  (a clipboard takes the words and the link; the picture is a file of its own, savePicture). */
  private shareToday(): void {
    const v = this.todayNow();
    const best = this.save.data.best[`daily:${v.day}`];
    if (v.best === null || !best || !recordOk(best.record)) return;
    const d = this.save.data;
    const hill = mountainName(v.hill);
    const time = clock(v.best);
    const words = `${ty('today.share.text', { date: dayLong(v.day), hill, sled: sledName(sledById(v.sled).key), time })}\n${v.squares ? `${squareText(v.squares)}\n` : ''}`;
    const file = this.pictureNow(v);
    const shared = file ? this.canShareFile(file.blob, this.pictureName(v.day)) : null;
    this.sendLink({ ...recordFromString(best.record), name: d.name }, ty('today.share.title', { hill, time }), words, () => this.ui.toast(ty('today.toast.copied'), 'ghost', ty('today.toast.copiedWhat')), false, shared);
  }

  private readonly pictureName = (day: string): string => `ghost-sled-${day}.jpg`;

  private savePicture(): void {
    const v = this.todayNow();
    const p = this.pictureNow(v);
    if (!p) return this.drawPicture();
    if (download(p.blob, this.pictureName(v.day))) this.ui.toast(ty('today.toast.saved'), 'info', this.pictureName(v.day));
    else this.ui.toast(tl('reel.toast.notSaved'), 'info', tl('reel.toast.tryAgain'));
  }

  /** What the one button does once the three are used: the picture and the link, or with no finish to send, the mountains. */
  private afterToday(): void {
    if (this.todayNow().best !== null) return this.shareToday();
    if (this.phase === 'title') return this.selectMountain(this.save.data.mountain ?? MOUNTAINS[0].id);
    this.mountain = this.savedMountain();
    this.home();
  }

  private home(): void {
    if (this.ads.busy) return;
    if (this.phase === 'run') this.logEnd('quit');
    this.finalizeRun();
    this.platform.gameplayStop();
    this.enterTitle();
  }

  /** userInitiated=false means the tab was hidden: pause locally but leave the SDK state alone. */
  private setPaused(p: boolean, userInitiated = true, restart: PauseRestart = 'on'): void {
    if (this.phase !== 'run' || this.againWaits) return;
    if (p !== this.paused && this.run) this.log.add(p ? 'pause' : 'resume', { z: this.run.sim.distance });
    this.paused = p;
    if (this.run) this.run.paused = p;
    this.input.releaseAll();
    if (p) {
      if (userInitiated) this.platform.gameplayStop();
      this.ui.showPause(this.settingsModel(), this.goalLine(), this.night || (this.tryAt >= 0 && this.todayOver()) ? 'off' : restart);
    } else {
      this.ui.hidePause();
      this.last = performance.now();
      this.platform.gameplayStart();
    }
  }

  private revive(): void {
    if (!this.run || this.reviveUsed || !this.run.crashed || this.ads.busy) return;
    this.reviveUsed = true;
    void this.ads.rewarded().then((ok) => {
      if (!ok || !this.run) {
        // The revive is spent either way (one per run), so say so.
        this.ui.toast(trAd('platform.toast.noAd'), 'info');
        if (this.results) {
          this.results.canRevive = false;
          this.ui.updateResults(this.results);
        }
        return;
      }
      this.hideResults();
      // What the first results card already showed Done is not news again mid-run.
      this.run.revive();
      this.log.add('resume', { z: this.run.sim.distance });
      // (The director's revive also resets its time scale: no crash curve, no held pulse.)
      this.director.revive();
      this.world.resetFeel();
      this.crashTicks = 0;
      // (Round 12, q1: the Voice goes on with the run: its clock from where it stood, whatever the revive did to the sim's
      // tick. The results' hideHud stopped it.)
      this.voiceTick = this.run.sim.tick;
      voice.resume();
      this.packHold = false;
      this.wreckShown.length = 0;
      this.phase = 'run';
      this.world.cam.mode = 'chase';
      this.last = performance.now();
      this.platform.gameplayStart();
      this.ui.showHud();
    });
  }

  private doubleGifts(): void {
    if (!this.results || this.doubled || !this.run || this.ads.busy) return;
    void this.ads.rewarded().then((ok) => {
      if (!ok || !this.results || !this.run) {
        this.ui.toast(trAd('platform.toast.noAd'), 'info');
        // (Round 10: no second ask from the same screen. The offer turns to "No Ad Ready" and comes back on the next
        // results, as CrazyGames asks: hide the offer while no ad is there.)
        if (this.results) {
          this.results.canDouble = false;
          this.ui.updateResults(this.results);
        }
        return;
      }
      this.doubled = true;
      const bonus = runPay(this.run.sim) + this.passBonus;
      this.save.data.gifts += bonus;
      this.save.data.lifetimeGifts += bonus;
      this.save.flush();
      this.results.doubled = true;
      this.results.canDouble = false;
      this.results.giftsEarned = doubledGifts(bonus, this.bestPaid);
      this.results.wallet = this.save.data.gifts;
      this.ui.updateResults(this.results);
      // (The ad muted the audio and the engine suspended it: this coin, and the landings the re-render
      // just set off, wait for it to run again, then play as one.)
      this.resultsSound('coin');
    });
  }

  /** A results sound now, or, while the audio context is still waking after a rewarded ad, as soon
   *  as it runs (every sound waiting goes together, so one moment's coins play once). A context that
   *  stays down (muted, hidden) drops them after WAKE_WAIT_MS: late is worse than none. */
  private resultsSound(name: UiSound, detail?: number): void {
    if (this.audio.ready && this.uiWaiting.length === 0) {
      this.audio.ui(name, detail);
      return;
    }
    if (this.uiWaiting.length === 0) {
      this.uiWaitSince = performance.now();
      const seq = this.resultsSeq;
      const poll = (): void => {
        if (seq !== this.resultsSeq || this.phase !== 'results') {
          this.uiWaiting.length = 0;
          return;
        }
        if (!this.audio.ready && performance.now() - this.uiWaitSince < WAKE_WAIT_MS) {
          window.setTimeout(poll, 16);
          return;
        }
        const list = this.uiWaiting;
        this.uiWaiting = [];
        if (this.audio.ready) for (const q of list) this.audio.ui(q.name, q.detail);
      };
      window.setTimeout(poll, 0);
    }
    this.uiWaiting.push({ name, detail });
  }

  /** The ride home (round 5): after a wreck, the rest of the descent as a spirit, outside the race. A sim
   *  of its own from the wreck (Sim.homewardFrom), stepped here and never recorded, so the run, its
   *  record, its place and its results are exactly what they were; the card comes back at the town. */
  private homeRide: { sim: Sim; prev: ReturnType<typeof emptySnap>; cur: ReturnType<typeof emptySnap>; acc: number; t: number } | null = null;

  private rideHome(): void {
    const run = this.run;
    if (!run || !run.sim.s.crashed || run.sim.finished || this.phase !== 'results' || this.homeRide) return;
    const sim = Sim.homewardFrom(run.sim);
    const prev = emptySnap();
    const cur = emptySnap();
    copySnap(sim.s, prev);
    copySnap(sim.s, cur);
    this.homeRide = { sim, prev, cur, acc: 0, t: 0 };
    this.ui.hideResults();
    // The world forgets the wreck: the rider up on its sled, the lens behind it, nothing of the run's trail.
    lerpSnap(prev, cur, 1, this.view);
    this.world.beginRun(this.view, ChaosEvent.None, run.sled);
    this.world.cam.mode = 'chase';
    this.phase = 'home';
    this.audio.setScene('run');
    this.ui.toast(trR('results.home'), 'ghost', trR('results.home.sub'));
  }

  private endHome(): void {
    if (!this.homeRide) return;
    this.homeRide = null;
    this.resultsUp();
    this.audio.setScene('results');
    if (this.results) this.ui.showResults({ ...this.results, canRideHome: false });
  }

  private frameHome(dt: number): void {
    const h = this.homeRide;
    if (!h) return;
    const sim = h.sim;
    h.acc += this.paused ? 0 : dt;
    while (h.acc >= 1 / 60) {
      h.acc -= 1 / 60;
      const inp = this.input.sample();
      copySnap(sim.s, h.prev);
      sim.step(packInput(inp.steer, inp.action, false, false));
      copySnap(sim.s, h.cur);
    }
    h.t += dt;
    lerpSnap(h.prev, h.cur, h.acc * 60, this.view);
    this.renderTime += dt;
    const tick = sim.tick;
    this.ghostPoses.clear();
    for (const t of this.ghosts.tracks) {
      const p = this.pooledPose(t.entry.id);
      this.ghostPoses.set(t.entry.id, this.ghosts.pose(t, tick, p) ? p : null);
    }
    this.world.frame({
      mode: 'run',
      labels: false,
      snap: this.view,
      dt,
      time: this.renderTime,
      events: [],
      collected: sim.collected,
      destroyed: sim.destroyed,
      sim,
      airTicks: 0,
      ghostPoses: this.ghostPoses,
      playerVisible: true,
      occluders: this.ui.occluders(),
      mirror: null,
      rival: null,
      beats: [],
      feel: IDLE_FEEL,
    });
    // Over the line, a few seconds in the square, then the card again.
    if (sim.finished && sim.tick - sim.s.finishTick > 240) this.endHome();
  }

  // ------------------------------------------------------------------ photo mode and the album's frames (round 8)

  /** Photo mode while it is open: its bar, the lens it drives, where it was opened from and the pipeline's lens state
   *  to hand back. The run is held while it is open (frameRun's `frozen`). */
  private photo: { ui: PhotoMode; rig: PhotoRig; from: 'pause' | 'results'; cine: CineState; pressed: HTMLElement | null } | null = null;
  /** This run's album frames (albumframes.ts): what to keep of the live picture for the stickers it earns. */
  private shots: StickerShots<HTMLCanvasElement> | null = null;
  /** Work for the next drawn picture (World.onPicture), before the tags go over it. */
  private pictureJobs: Array<(c: HTMLCanvasElement) => void> = [];
  /** The album's frames as the open album shows them (object URLs, let go when it is opened again). */
  private albumUrls: string[] = [];
  /** The last photo saved (play-tests read it). */
  lastPhoto: { name: string; bytes: number; w: number; h: number } | null = null;
  /** The last sticker frames kept, and the main thread's cost of taking each (ms; play-tests read them). */
  readonly frameLog: Array<{ id: string; bytes: number; grabMs: number }> = [];
  private grabMs = 0;

  /** The page shows the canvas turned over (a mirror mountain, CSS scaleX(-1) on the canvas): a saved photo and a
   *  sticker's frame turn over to match, and a drag across turns the other way. (Wired at the merge to what the page
   *  shows: world.ts setMirrored, which the modes lane's applyMirror sets for a mirror run or a mirrored leg.) */
  private mirroredView(): boolean {
    return this.world.mirrored;
  }

  /** Runs `job` on the next picture drawn, before the riders' tags and the avalanche mirror go over it. */
  private takePicture(job: (c: HTMLCanvasElement) => void): void {
    this.pictureJobs.push(job);
    this.world.onPicture = this.runPictureJobs;
  }

  private readonly runPictureJobs = (c: HTMLCanvasElement): void => {
    const jobs = this.pictureJobs;
    this.pictureJobs = [];
    this.world.onPicture = null;
    for (const j of jobs) j(c);
  };

  /** Round 10, the load lane: photo mode is a chunk of its own (the brief's later screens), asked for once the title is
   *  up and at once by the first open that comes before it. */
  private photoMod: typeof import('../ui/photo') | null = null;
  private photoAsk: Promise<boolean> | null = null;
  private loadPhoto(): Promise<boolean> {
    return (this.photoAsk ??= import('../ui/photo').then(
      (m) => {
        this.photoMod = m;
        return true;
      },
      () => {
        this.photoAsk = null;
        return false;
      },
    ));
  }

  /** Photo mode: from pause (the run held where it stopped) or from the results (the scene as it stands). */
  private openPhoto(): void {
    if (this.photo || this.runReel || this.adPlaying) return;
    const mod = this.photoMod;
    if (!mod) {
      void this.loadPhoto().then((ok) => ok && this.openPhoto());
      return;
    }
    const from = this.phase === 'run' && this.paused ? 'pause' : this.phase === 'results' ? 'results' : null;
    if (!from) return;
    // (The button pressed, for the way back: going inert under the photo takes its focus.)
    const pressed = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (from === 'pause') this.ui.hidePause();
    const game = document.querySelector<HTMLElement>('.gs-ui');
    if (game) {
      game.classList.add('is-photo-hidden');
      game.inert = true;
    }
    this.input.releaseAll();
    this.input.enabled = false;
    const rig = new PhotoRig(this.world.cam);
    rig.reduced = reduced();
    let begun = false;
    this.world.lens = (camera, focus) => {
      // (The first frame: the lens stands where the chase held it, so photo mode opens on the paused frame.)
      if (!begun) {
        rig.begin(camera, focus);
        begun = true;
      }
      rig.frame(camera, focus);
    };
    this.world.photo = true;
    const tier = this.tiers.tier;
    const ui = new mod.PhotoMode(this.world.renderer.domElement.parentElement ?? document.body, rig, {
      save: (card) => this.savePhoto(card),
      leave: () => this.leavePhoto(),
      sound: (k) => {
        this.audio.unlock();
        this.audio.ui(k);
      },
    }, { mode: this.input.mode, reduced: reduced(), canFocus: tier === 'high' || tier === 'ultra', card: true, mirrored: this.mirroredView() });
    this.photo = { ui, rig, from, cine: { ...cine }, pressed };
  }

  /** Back where photo mode was opened from, exactly as it stood. `show` false: the run is ending anyway. */
  private leavePhoto(show = true): void {
    const p = this.photo;
    if (!p) return;
    this.photo = null;
    p.ui.dispose();
    this.world.lens = null;
    this.world.photo = false;
    Object.assign(cine, p.cine);
    const game = document.querySelector<HTMLElement>('.gs-ui');
    if (game) {
      game.classList.remove('is-photo-hidden');
      game.inert = false;
    }
    this.input.enabled = true;
    this.input.releaseAll();
    this.last = performance.now();
    if (show && p.from === 'results' && p.pressed?.isConnected) p.pressed.focus({ preventScroll: true });
    if (show && p.from === 'pause' && this.phase === 'run' && this.paused) this.ui.showPause(this.settingsModel(), this.goalLine(), this.night || (this.tryAt >= 0 && this.todayOver()) ? 'off' : 'on');
  }

  /** The run's card for a photo's corner: the mountain, the time (or how far the run has come), the place, the rider. */
  private runCard(): RunCard {
    const sim = this.run?.sim ?? null;
    const st = this.frameStandings;
    const finished = sim !== null && sim.finished;
    const time = sim ? (finished ? clock(sim.s.finishTick / 60) : metres(sim.distance)) : '';
    const of = st ? Math.max(st.of, this.ghosts.fieldSize) : 0;
    // (A mirror mountain is named as the results name it, so a mirrored run's photo or clip says so: the share lane.)
    const mountain = this.mirroredView() ? nm('mountain.mirrored', { name: mountainName(this.mountain.id) }) : mountainName(this.mountain.id);
    return { mountain, time, place: st && of > 1 ? trR('results.card.place', { place: ordinal(st.rank), of }) : null, first: !!st && st.rank === 1 && finished, name: this.save.data.name };
  }

  /** Saves the picture as it stands as a PNG at the canvas's size (the run's card in a corner when asked). */
  private savePhoto(card: boolean): Promise<string | null> {
    return new Promise((resolve) => {
      const info = card ? this.runCard() : null;
      this.takePicture((c) => {
        const out = photoOf(c, this.mirroredView(), info);
        if (!out) return resolve(null);
        const w = out.width;
        const h = out.height;
        void pngOf(out).then((b) => {
          if (!b) return resolve(null);
          // (Photo mode is open, so its chunk is in.)
          const name = this.photoMod?.photoName(mountainName(this.mountain.id), new Date(), card) ?? 'ghost-sled.png';
          const ok = download(b, name);
          if (ok) this.lastPhoto = { name, bytes: b.size, w, h };
          resolve(ok ? name : null);
        });
      });
    });
  }

  /** A run starts: its album frames start empty (what the last run kept for its line is handed over first). */
  private beginShots(): void {
    this.keepShots(true);
    this.shotAir.trickMissing = this.trickMissing();
    const named = MOUNTAINS.some((m) => m.id === this.mountain.id) ? this.mountain.id : '';
    this.shots = new StickerShots<HTMLCanvasElement>({
      mountain: named,
      held: (id) => this.save.data.album?.got[id] !== undefined,
      play: (i) => {
        const p = this.run?.sim.plays.find((q) => q.index === i);
        return p ? { key: p.key, variant: p.variant } : null;
      },
      trick: (id) => TRICKS[id]?.key ?? null,
      charm: (id) => CHARMS[id]?.key ?? null,
      synergy: (id) => SYNERGY_KEYS[id] ?? null,
    });
  }

  /** Once a frame of a run, before the picture: the events and the clock to the album's frames, and a frame taken when
   *  one is due (in the picture's own callback, so the tags are not on it). Nothing is taken in photo mode. */
  private stepShots(events: readonly SimEvent[], dt: number, sim: Sim): void {
    const shots = this.shots;
    if (!shots || this.photo) return;
    shots.events(events);
    const air = this.phase === 'run' ? this.shotAir : null;
    if (air) {
      air.airborne = !sim.s.grounded;
      air.vy = sim.s.vy;
    }
    if (!shots.step(dt, air)) return;
    this.takePicture((c) => {
      if (this.shots !== shots) return;
      const t0 = performance.now();
      const scale = c.width / Math.max(1, c.clientWidth || c.width);
      const thumb = thumbOf(c, this.world.riderScreen.x * scale, this.world.riderScreen.y * scale, this.mirroredView(), pipeUniforms.uBars.value);
      this.grabMs = performance.now() - t0;
      if (thumb) shots.took(thumb);
      this.keepShots();
    });
  }

  /** The rider in the air, for the album's frames (one object, written each frame; `trickMissing` set as a run starts). */
  private readonly shotAir = { airborne: false, vy: 0, trickMissing: true };

  /** A named trick the album does not hold yet (the flight's top is worth a frame). */
  private trickMissing(): boolean {
    const got = this.save.data.album?.got;
    if (!got) return true;
    for (let i = 1; i < TRICKS.length; i++) if (got[`t:${TRICKS[i].key}`] === undefined) return true;
    return false;
  }

  /** The stickers the run earned with a frame: encoded on idle time and kept (framestore.ts). `final`: the run is over,
   *  so the line's stickers take what finish frames there are. */
  private keepShots(final = false): void {
    const shots = this.shots;
    if (!shots) return;
    // (Round 12, dev server only: a feel build keeps no frame for the album, feeldev.ts.)
    if (import.meta.env.DEV && FEEL?.on) return;
    const got = this.save.data.album?.got ?? {};
    for (const { id, frame } of shots.ready(final)) {
      const run = got[id];
      if (run === undefined) continue;
      const grabMs = this.grabMs;
      const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      // (Round 11, the smooth4 lane: encoded off the page's thread, photoshoot.ts encodeThumbOff: on it, the frame's read
      // back held the results' frames for 52 to 350 ms.)
      const work = () =>
        void encodeThumbOff(frame).then((blob) => {
          if (!blob) return;
          void putFrame({ id, run, blob }).then((ok) => {
            if (ok) {
              this.frameLog.push({ id, bytes: blob.size, grabMs });
              if (this.frameLog.length > 64) this.frameLog.shift();
            }
          });
        });
      if (idle) idle(work, { timeout: 4000 });
      else window.setTimeout(work, 200);
    }
  }

  /** The Spirit Album, each sticker held showing its frame where one was kept (the painted card where not). */
  private openAlbum(): void {
    const d = this.save.data;
    void allFrames(400).then((frames) => {
      for (const u of this.albumUrls) URL.revokeObjectURL(u);
      this.albumUrls = [];
      const m = albumModel(d);
      const got = d.album?.got ?? {};
      for (const sec of m.sections)
        for (const s of sec.stickers) {
          const f = s.got ? frames.get(s.id) : undefined;
          if (!f || f.run !== got[s.id]) continue;
          const url = URL.createObjectURL(f.blob);
          this.albumUrls.push(url);
          s.img = url;
        }
      this.ui.showAlbum?.(m);
    });
  }

  // ------------------------------------------------------------------ the highlight reel (round 7)

  /** The reel while it plays (game/reelshow.ts, loaded on first asking), a friend's record waiting to
   *  play on the title, and whether the code is on its way. */
  private runReel: { frame(dt: number): void; now: unknown; plan: unknown } | null = null;
  private linkReel: RunRecord | null = null;
  private reelLoading = false;

  /** "Watch your run" on the results: the run just ridden, cut and played back. */
  private watchReel(): void {
    if (this.phase !== 'results' || !this.run || this.homeRide) return;
    this.startReel(this.run.toRecord(this.save.data.name), true);
  }

  // ------------------------------------------------------------------ the reel saved as a clip (round 8, G11)

  /** The clip being taken (cliptake.ts, loaded with it when a player asks), from its first cut to its file. */
  private clip: import('./cliptake').ClipTake | null = null;
  /** The last clip saved (play-tests read it). */
  lastClip: { name: string; type: string; bytes: number; w: number; h: number; sound: boolean; frames: number; drawMs: number; secs: number } | null = null;

  /** The results' clip: the run's reel cut short, played again, and recorded from the canvas as it plays. */
  private saveClip(): void {
    if (this.phase !== 'results' || !this.run || this.homeRide || this.clip) return;
    // Asked again on the same results: the clip already made is handed over again, inside the tap (a phone's share
    // sheet, which takes a file only straight from a tap; a download where there is none), not recorded twice.
    const kept = this.clipKept;
    if (kept && kept.run === this.run) return this.offerClip(kept.blob, kept.name, true);
    this.audio.unlock();
    this.startReel(this.run.toRecord(this.save.data.name), true, true);
  }

  /** The clip made from this run's results (kept while they stand, for a second tap to share it again). */
  private clipKept: { run: object; blob: Blob; name: string } | null = null;

  /** Where the page can hand a file to the share sheet (a phone): the clip's second tap shares it. */
  private canShareFile(blob: Blob, name: string): File | null {
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (typeof File !== 'function' || typeof nav.canShare !== 'function' || typeof navigator.share !== 'function') return null;
    try {
      const file = new File([blob], name, { type: blob.type });
      return nav.canShare({ files: [file] }) ? file : null;
    } catch {
      return null;
    }
  }

  /** The clip to the player: downloaded as a file (named like a photo), or from a tap on a phone, the share sheet. */
  private offerClip(blob: Blob, name: string, tapped: boolean): void {
    const file = tapped ? this.canShareFile(blob, name) : null;
    if (file) {
      (navigator.share as (d: { files: File[]; title: string }) => Promise<void>)({ files: [file], title: tl('reel.share.title', { mountain: mountainName(this.mountain.id) }) }).catch(() => undefined);
      return;
    }
    if (!download(blob, name)) return this.ui.toast(tl('reel.toast.notSaved'), 'info', tl('reel.toast.tryAgain'));
    // (A phone, or a page in a portal's frame that may drop a download made without a tap: the second tap shares it.)
    const again = this.canShareFile(blob, name) !== null || window.self !== window.top;
    this.ui.toast(tl('reel.toast.saved'), 'info', again && !tapped ? tl('reel.toast.tapToShare') : name);
  }

  /** The reel's hooks for a clip: the take draws each frame from the picture's own callback, starts at the first cut,
   *  and on the end hands the file to the browser to save. */
  private clipHooks(take: import('./cliptake').ClipTake): import('./reelshow').ReelClip {
    const draw = (c: HTMLCanvasElement) => take.draw(c);
    const letGo = () => {
      if (this.world.onPicture === draw) this.world.onPicture = null;
      if (this.clip === take) this.clip = null;
    };
    const t0 = { at: 0 };
    return {
      look: take.look,
      start: () => {
        this.clip = take;
        this.world.onPicture = draw;
        t0.at = performance.now();
        const ok = take.start();
        if (!ok) {
          letGo();
          this.ui.toast(tl('reel.toast.notRecorded'), 'info', tl('reel.toast.tryAgain'));
        }
        return ok;
      },
      end: () => {
        const secs = (performance.now() - t0.at) / 1000;
        void take.stop().then((blob) => {
          letGo();
          if (!blob) return this.ui.toast(tl('reel.toast.notSaved'), 'info', tl('reel.toast.tryAgain'));
          const name = take.name(mountainName(this.mountain.id), new Date());
          if (this.run) this.clipKept = { run: this.run, blob, name };
          this.lastClip = { name, type: blob.type, bytes: blob.size, w: take.canvas.width, h: take.canvas.height, sound: take.sound, frames: take.frames, drawMs: take.drawMs, secs };
          this.offerClip(blob, name, false);
        });
      },
      cancel: () => {
        take.cancel();
        letGo();
      },
    };
  }

  /** Loads the reel's code (its own chunk: never with the first frame) and plays a record: your own
   *  run from the results, with its ghosts as they rode, or a friend's from a link, on the title. `clip`: the reel
   *  plays cut short into a clip (its recorder's code loaded with it). */
  private startReel(rec: RunRecord, own: boolean, clip = false): void {
    if (this.reelLoading || this.runReel) return;
    this.reelLoading = true;
    const from: Phase = own ? 'results' : 'title';
    Promise.all([import('./reelshow'), clip ? import('./cliptake') : null]).then(
      ([m, ct]) => {
        this.reelLoading = false;
        if (this.phase !== from) return;
        let take: import('./cliptake').ClipTake | null = null;
        if (ct) {
          take = ct.ClipTake.open({ source: this.world.renderer.domElement, mirrored: this.mirroredView(), reduced: reduced(), audio: this.audio.clipTap(), card: this.runCard(), bars: () => pipeUniforms.uBars.value });
          if (!take) return this.ui.toast(tl('reel.toast.cannot'), 'info');
        }
        const tracks = own ? this.ghosts.tracks : [];
        const tmp = emptyPose();
        const reelPoses = new Map<number, GhostPose>();
        const finished = own && this.run ? this.run.sim.finished : false;
        // (Round 10, DECISIONS 428: the results' finish shot as it stands, to come back to once the reel is over.)
        const finish = own ? this.world.cam.finishState() : null;
        if (own) this.hideResults();
        else {
          this.ui.hideTitle();
          this.world.setMood(rec.chaos.mood);
          this.world.setGhostField([]);
        }
        this.audio.setScene('run');
        this.phase = 'reel';
        this.runReel = new m.ReelShow({
          record: rec,
          riders: tracks.map((t) => ({
            name: t.entry.kind === 'you' ? trR('results.yourBest') : t.entry.name,
            kind: t.entry.kind,
            at: (tick, out) => {
              if (!this.ghosts.poseThen(t, tick, tmp)) return false;
              out.x = tmp.x;
              out.z = tmp.z;
              out.done = tmp.done || tmp.finished;
              return true;
            },
          })),
          world: this.world,
          root: document.querySelector<HTMLElement>('.gs-ui') ?? document.body,
          poses: (tick, out) => {
            out.clear();
            for (const t of tracks) {
              // (Round 11, the perf2 lane: each ghost's pose object kept for the reel, not a new one a frame.)
              let p = reelPoses.get(t.entry.id);
              if (!p) reelPoses.set(t.entry.id, (p = emptyPose()));
              out.set(t.entry.id, this.ghosts.poseThen(t, tick, p) ? p : null);
            }
          },
          sound: (sim, events, dt) => {
            for (const e of events) this.audio.simEvent(e);
            const s = sim.s;
            this.audio.update(
              {
                speed: s.speed,
                grounded: s.grounded,
                carve: s.carve,
                drifting: s.drifting,
                slip: s.slip,
                onIce: s.onIce,
                boostGlow: s.boostGlow,
                drafting: false,
                comboChain: 0,
                comboMult: 1,
                // The run's own music, held at a ride's middle weight: the picture is cut, the score is not.
                intensity: 0.55,
                danger: 0,
                crashed: s.crashed,
                x: s.x,
                z: s.z,
                height: s.y - this.world.course.ground(s.x, s.z),
              },
              dt,
            );
          },
          click: (k) => this.audio.ui(k),
          // The score's clock: how long a bar is now (the shots are cut to whole bars) and how far off its next
          // line is (each cut lands on one). With no music playing the cut stands on its own lengths.
          bar: () => this.audio.clock()?.barS ?? null,
          toLine: () => this.audio.clock(),
          time: () => this.renderTime,
          setTime: (t) => {
            this.renderTime = t;
          },
          reduced: () => reduced(),
          rank: finished && this.frameStandings ? this.frameStandings.rank : null,
          share: own && rec.score > 0 && !this.short ? () => this.shareReel(rec) : undefined,
          clip: take ? this.clipHooks(take) : undefined,
          done: () => this.endReel(own, finish),
        });
      },
      () => {
        this.reelLoading = false;
        this.ui.toast(tl(clip ? 'reel.toast.clipLoad' : 'reel.toast.reelLoad'), 'info');
      },
    );
  }

  /** The reel is over (or skipped): the results card again, or the title a friend's link opened. */
  private endReel(own: boolean, finish: FinishState | null = null): void {
    this.runReel = null;
    if (!own) return this.enterTitle();
    // (Round 10, DECISIONS 428: the results stand where the run ended at once: its ground built again and the finish
    // shot taken up where it was, not flown again from the reel's last lens across the valley.)
    this.world.standAt(this.view.z, finish);
    this.resultsUp();
    this.audio.setScene('results');
    if (this.results) this.ui.showResults(this.results);
  }

  /** The reel as a link: the challenge link the game already has (the record itself), with a word that
   *  says to play it as a reel first. Nothing is filmed, and nothing but the record is sent. */
  private shareReel(rec: RunRecord): void {
    // (Round 12, dev server only: a link carries no feel candidate, so a feel run's would replay on today's handling.)
    if (import.meta.env.DEV && FEEL?.sim) return void console.info('[feel] no reel link from a feel run: it would replay on today\'s handling');
    const title = tl('reel.share.watch', { name: this.save.data.name, mountain: mountainName(this.mountain.id) });
    this.sendLink(rec, title, '', () => this.ui.toast(tl('reel.toast.linkCopied'), 'ghost', tl('reel.toast.linkWhat')), true);
  }

  /** Sends a run as a link: a phone's share sheet, else the clipboard (with `before` in front of it there). The link is a
   *  short code where the service answers in time (platform/online.ts), and carries the whole run where it does not. */
  private sendLink(rec: RunRecord, title: string, before: string, copied: () => void, reel = false, picture: File | null = null): void {
    const c = recordToString(rec);
    const to = (code: string | null): string => this.platform.inviteLink({ ...(code ? { r: code } : { c }), ...(reel ? { reel: '1' } : {}) });
    const link = this.online ? this.online.mint(c).then(to, () => to(null)) : null;
    const nav = navigator as Navigator & { share?: (d: { title?: string; url?: string; text?: string; files?: File[] }) => Promise<void> };
    const failed = (): void => this.ui.toast(tl('reel.toast.noCopy'), 'info');
    if (this.platform.deviceType !== 'desktop' && nav.share) {
      // (With a picture the link goes inside the words: some share sheets drop a link that comes beside a file.)
      const share = (url: string): void => void nav.share?.(picture ? { files: [picture], text: before + url } : { title, url }).catch(() => undefined);
      if (link) void link.then(share);
      else share(to(null));
    } else if (!navigator.clipboard?.writeText) failed();
    else (link ? copySoon(link.then((l) => before + l)) : navigator.clipboard.writeText(before + to(null))).then(copied, failed);
  }

  private shareChallenge(): void {
    if (!this.run) return;
    if (import.meta.env.DEV && FEEL?.sim) return void console.info('[feel] no challenge link from a feel run: it would replay on today\'s handling');
    const rec = this.run.toRecord(this.save.data.name);
    // Beat a friend's link and it goes back to them with the margin: "Send It Back".
    const fr = this.friendGoal();
    const you = this.youStanding(this.run.sim);
    const answer = !!fr && aheadOf(you, fr.standing);
    const title = fr && answer ? challengeShareTitle(fr.name, fr.standing, mountainName(this.mountain.id), marginPhrase(you, fr.standing)) : challengeShareTitle(this.save.data.name, you, mountainName(this.mountain.id), null);
    // The clipboard carries the answer back too: the same line the phone's share sheet sends, then the link.
    const done = () => (fr && answer ? this.ui.toast(tl('reel.toast.answerCopied', { name: fr.name }), 'ghost') : this.ui.toast(tl('reel.toast.challengeCopied'), 'ghost', tl('reel.toast.challengeWhat')));
    this.sendLink(rec, title, answer ? `${title} ` : '', done);
  }

  // ------------------------------------------------------------------ results

  /** The friend whose link opened this page, when their run is raced here, else null. */
  private linkFriend(): RunRecord | null {
    const c = this.challenge;
    return c && linkPlace(c.record, this.daily, [...MOUNTAINS, this.cup]) === this.mountain ? c.record : null;
  }

  /** The friend who rides here: the link's, else one from an earlier link who is still quicker than you. */
  private friendRecord(): RunRecord | null {
    return this.linkFriend() ?? this.keptFriend();
  }

  private keptRead: { from: string; record: RunRecord } | null = null;

  private keptFriend(): RunRecord | null {
    if (this.night || this.trialHere()) return null;
    const key = this.mountainKey();
    const f = friendToBeat(this.save.data, key, this.save.data.best[key]?.time ?? null);
    if (!f || !recordOk(f.record)) return null;
    if (this.keptRead?.from !== f.record) this.keptRead = { from: f.record, record: { ...recordFromString(f.record), name: f.name } };
    return this.keptRead.record;
  }

  /** The friend's run to beat on this mountain: their ghost's, or an old link's distance, clamped to
   *  the finish (it can be further than this course goes), else null. */
  private friendGoal(): { name: string; standing: Standing } | null {
    const fr = this.friendRecord();
    if (fr) {
      const t = this.ghosts.tracks.find((k) => k.entry.kind === 'friend' && k.ready);
      return { name: fr.name, standing: t ? trackStanding(t) : recordStanding(fr) };
    }
    const old = this.oldLink;
    return old && old.seed === this.mountain.seed ? { name: old.name, standing: { time: null, distance: targetZ(old) } } : null;
  }

  /** This run's place in the race order. */
  private youStanding(sim: Sim): Standing {
    return { time: sim.finished ? sim.s.finishTick / 60 : null, distance: sim.distance };
  }

  /** A short first run over its line (shortrun.ts): a race won or lost at the first stage's end, and not Pinecrest finished.
   *  It keeps no best, no ghost of you and no grudge, opens nothing and stands on no ladder: run 2 is the first time
   *  down. (A short run that wrecks is a wreck like any other.) */
  private stageOnly(sim: Sim): boolean {
    return this.short && sim.finished;
  }

  /** How this run stands on the mountain, for everything the save keeps of it: its place in the race (youStanding), but
   *  a short run's stops at its line, unfinished. */
  private keptStanding(sim: Sim): Standing {
    return this.stageOnly(sim) ? { time: null, distance: sim.lineZ } : this.youStanding(sim);
  }

  /** Whether the run about to start is a save's short first run: Pinecrest's own race, with nobody's challenge to ride
   *  the whole way. (Dev: ?short rides any run short, a demo's too.) */
  private shortNow(leg = false): boolean {
    if (DEV_ON && DEV.has('short')) return true;
    return shortRun(this.save.data, { mountain: this.mountain.id, friend: this.friendGoal() !== null, other: leg || !!this.night || this.trialHere() !== null || this.mirrorRun || (DEV_ON && DEV.has('demo')) });
  }

  /** Round 11 (clear3): whether a ghost counts as overtaken. At the run's end, every ghost behind you in the race's order
   *  (time, then distance: the order the results show), so the count is the place's: 4th of 6 overtook 2. Mid-run
   *  (`live`, for the missions' pass counts), a ghost this run passed that rides behind you on this frame. "You overtook 3
   *  ghosts" beside "6th of 6" read as the game lying; then "0 of 4 ghosts" after 4th of 6, two riders beaten, read as
   *  it lying the other way: the results, Details and the next mountain's count read the place. */
  private keptPass(t: GhostManager['tracks'][number], you: Standing, live: boolean): boolean {
    if (!t.ready) return false;
    if (!live) return !aheadOf(trackStanding(t), you);
    if (!this.passedThisRun.has(t.entry.id)) return false;
    const p = this.ghostPoses.get(t.entry.id);
    return !!p && p.z <= this.view.z;
  }

  private keptPasses(sim: Sim, live = false): number {
    const you = this.youStanding(sim);
    return this.ghosts.tracks.filter((t) => this.keptPass(t, you, live)).length;
  }

  /** Each ghost's gap to you on this frame's poses, against the rider as rendered, and your place
   *  counted from the same gaps: where you stood as the run ended, before the grudge is settled from it
   *  (persistRun). */
  private noteGaps(): void {
    this.gapAtCrash.clear();
    let ahead = 0;
    for (const t of this.ghosts.tracks) {
      const p = t.ready ? this.ghostPoses.get(t.entry.id) : null;
      if (!p) continue;
      const gap = p.z - this.view.z;
      this.gapAtCrash.set(t.entry.id, gap);
      if (gap > 0) ahead++;
    }
    this.rankAtCrash = this.gapAtCrash.size > 0 ? ahead + 1 : null;
  }

  /** The finish line. The race is over and the run is safe in the save; the sled coasts on through the
   *  town square, and the results open after finishWaitMs (a tap skips; round 12, b1: a close finish's beat waits
   *  longer). Never a crash: nothing
   *  here passes through crashed(), and a wreck's note, revive and cause do not apply. */
  private crossedLine(): void {
    this.logEnd('line');
    // (A night's carry is what the rider holds at the line, before the coast through the town.)
    const s = this.run?.sim;
    this.nightHeld = this.night && s ? { lantern: s.s.lantern, getUps: s.s.getUps, charms: [...s.charms] } : null;
    this.phase = 'finished';
    this.crashTime = performance.now();
    this.platform.gameplayStop();
    this.ui.hint(null, this.input.mode);
    this.noteGaps();
    this.rankAtCrash = null;
    this.persistRun();
    const seq = ++this.crashSeq;
    setTimeout(() => {
      if (this.phase === 'finished' && seq === this.crashSeq) this.showResults();
    }, finishWaitMs(this.director.finish.close));
  }

  private crashed(): void {
    this.logEnd('wreck');
    this.phase = 'crashed';
    this.crashTime = performance.now();
    this.platform.gameplayStop();
    this.ui.hint(null, this.input.mode);
    // (So the crash line's place plus the ghosts that rode on past is the card's place.)
    this.noteGaps();
    this.persistRun();
    // The crash beat (a held frame, slow motion, a still lens) plays out before the results arrive;
    // with a ghost that was behind you still riding close behind the wreck, they wait for it to go by
    // (frameRun, up to CRASH_PACK_MAX_MS). Reduced motion keeps its shorter beat and never waits.
    const still = reduced();
    const wait = still ? CRASH_RESULTS_REDUCED_MS : CRASH_RESULTS_MS;
    const seq = ++this.crashSeq;
    this.packHold = false;
    this.lastWreckAt = -1e9;
    this.wreckShown.length = 0;
    setTimeout(() => {
      if (this.phase !== 'crashed' || seq !== this.crashSeq) return;
      if (!still && this.packWaits()) this.packHold = true;
      else this.showResults();
    }, wait);
  }

  /** The pack past the wreck still holds the crash beat: a ghost that was behind you rides within
   *  CRASH_PACK_NEAR_M behind it, or one went by less than PACK_SETTLE_MS ago. */
  private packWaits(): boolean {
    return this.director.wreckPending(CRASH_PACK_NEAR_M) || performance.now() - this.lastWreckAt < PACK_SETTLE_MS;
  }

  private summary(): RunSummary {
    const sim = this.run!.sim;
    const st = sim.stats;
    const stage = this.stageOnly(sim);
    return {
      mountain: this.mountain.id,
      biome: biomeForSeed(this.mountain.seed),
      score: sim.score,
      distance: this.keptStanding(sim).distance,
      gifts: runPay(sim),
      lights: st.lights,
      dashes: st.dashes,
      phased: st.phased,
      skyGates: st.skyGates,
      wards: st.wards,
      perfects: st.perfects,
      maxAirtime: st.maxAirtime,
      maxHalfTurns: st.maxHalfTurns,
      flips: st.flips,
      driftSeconds: st.driftTicks / 60,
      draftSeconds: st.draftTicks / 60,
      nearMisses: st.nearMisses,
      bestCombo: st.bestCombo,
      maxSpeed: st.maxSpeed,
      smashes: st.smashes,
      gates: st.gates,
      yetiHop: st.yetiHop,
      outranAvalanche: st.outranAvalanche,
      // (Round 11, clear3: passes kept, the ghosts this run passed that are behind you at its end.)
      ghostsPassed: this.keptPasses(sim),
      grudgeBeaten: this.grudgeBeaten,
      chaos: this.chaos.mood !== Mood.None || this.chaos.event !== ChaosEvent.None,
      // (A short run's clock stops at its line, so its pace, which picks run 2's field, is the ride's and not the coast's.)
      seconds: (stage ? sim.s.finishTick : sim.tick) / 60,
      finished: sim.finished && !stage,
      finishSeconds: sim.finished && !stage ? sim.s.finishTick / 60 : 0,
      ...(this.short ? { short: true } : {}),
      tumbles: this.tumbles,
      wallRides: this.wallRides,
      grinds: this.grinds,
      finishZ: sim.course.finishZ,
      laps: stageSeconds(sim.stageTicks),
    };
  }

  /** Persist progress at the moment of the crash (and again after a revive), so closing the tab on
   *  the results screen never loses a run. Gifts are credited incrementally. */
  private persistRun(): void {
    if (!this.run) return;
    const d = this.save.data;
    const sim = this.run.sim;
    const key = this.mountainKey();
    const giftsNow = runPay(sim) + this.passBonus;
    const delta = giftsNow - this.giftsPersisted;
    d.gifts += delta;
    d.lifetimeGifts += delta;
    this.giftsPersisted = giftsNow;
    const score = sim.score;
    const run = this.run;
    const at = this.bestAtStart;
    // (Round 12, dev server only: a feel run's best keeps no record, so no "you" ghost rides it on today's handling: a
    // record carries no feel candidate. feeldev.ts. Nor does a short first run's wreck, whose helps no record carries.)
    const winWas = winTop(at);
    const stage = this.stageOnly(sim);
    const best = stage ? { newTop: false, newTime: false } : settleBest(d, key, at, { score, distance: sim.distance, time: this.youStanding(sim).time, splits: sim.stageTicks.map((t) => t / 60), record: () => ((import.meta.env.DEV && FEEL?.sim) || this.short ? '' : recordToString(run.toRecord(d.name))) });
    // (Round 12, q2: a window run's best score kept apart, so an old one is marked until a window run beats it. The bar
    // stays your best score, the old one included: the critics' recheck s1.)
    if (!stage) settleWinTop(d, key, winWas, score, sim.w);
    // (What this sled has done here, for its card in the garage: a whole race on the mountain's own course.)
    if (!stage && !this.short && sim.finished && key === this.mountain.id && MOUNTAINS.some((m) => m.id === key)) settleSledBest(d, key, sledShop(run.sled).key, this.youStanding(sim).time ?? 0);
    // (Round 10: a best alone no longer sends happytime, which a new player's early runs did almost every time; the
    // results send it for a real achievement: progress.ts happyFor.)
    if (best.newTop) this.newBestThisRun = true;
    if (best.newTime) this.newBestTime = true;
    // (The Ghost Tracks: where the best run rode, the snow is gold from now on.)
    if (!stage && sim.t && sim.s.finished && !this.trialRun && !this.night && MOUNTAINS.some((m) => m.id === key) && (best.newTime || !d.gold?.[key])) d.gold = { ...d.gold, [key]: sim.rodeTracks.join('') };
    // (Round 12, r1 item 8: a new best time pays for the seconds it takes off inside the course's window, bronze to
    // gold, on the run's own gifts line beside runPay and the passes: progress.ts bestPay. Once a run; never on a Daily,
    // a Cup, a Trial or a night's leg. The window is this run's medals, the ones showResults grades the finish by
    // (settle.ts medalsFor, read once at the start: r1, the recheck's n4, n5).)
    const pay = bestPayFor({ newTime: best.newTime, paid: this.bestPaid, trial: !!this.trialRun, night: !!this.night, key, before: at?.time, time: this.youStanding(sim).time, medals: this.trialRun || this.night ? null : this.runMedals });
    if (pay > 0) {
      d.gifts += pay;
      d.lifetimeGifts += pay;
      this.bestPaid = pay;
    }
    if (this.squares) {
      // (A sled left alone all the way down uses its try at the line.)
      if (this.tryAt < 0 && sim.finished) this.takeTry();
      settleTry(d, this.daily.tagline, this.tryAt, this.youStanding(sim).time, this.squares.toString(), this.dailyTimes);
    }
    // (Spread, so fields a later build adds to the daily record survive this write.)
    if (this.mountain.id === 'daily') d.daily = { ...d.daily, key: this.daily.tagline, best: Math.max(d.daily.key === this.daily.tagline ? d.daily.best : 0, score) };
    d.stats.bestScore = Math.max(d.stats.bestScore, score);
    // A record needs one to beat: a first combo or jump is not news. (Also caught after a revive.)
    if (d.stats.bestCombo > 0 && sim.stats.bestCombo > d.stats.bestCombo) this.recordsThisRun.add('bestCombo');
    if (d.stats.longestAir > 0 && sim.stats.maxAirtime > d.stats.longestAir) this.recordsThisRun.add('maxAir');
    d.stats.bestCombo = Math.max(d.stats.bestCombo, sim.stats.bestCombo);
    d.stats.longestAir = Math.max(d.stats.longestAir, sim.stats.maxAirtime);
    d.stats.topSpeed = Math.max(d.stats.topSpeed, sim.stats.maxSpeed);
    // The grudge, settled from the snapshot taken at the start (so a revive's second crash gives the
    // same answer): it stays and its tally grows, or you beat it and the Next row takes its place.
    if (!stage) {
      const settled = settleGrudge(this.grudgeAtStart, this.grudgeOutcome(sim));
      if (settled.retired) retireGrudge(d, key, settled.retired);
      if (settled.grudge) d.grudge[key] = settled.grudge;
      else delete d.grudge[key];
      this.grudgeLine = settled.line;
      // A settled grudge or a nemesis outranks the event note on the results; a fresh grudge does not.
      this.grudgeStrong = settled.settled || isNemesis(settled.grudge);
    }
    this.bestPersisted = true;
    this.save.flush();
  }

  /** How the run ended against its grudge: did the grudge ride, was it passed, and the results'
   *  Next row (the ghost in the place right above yours; never 'you' or a friend).
   *  'Passed' is the director's verdict (its grudgeSettled beat fired: a shown pass, a duel beaten, or
   *  riding past where it ended), so the results settle exactly what the run showed settled: a
   *  start-line jostle past it is no overtake. */
  private grudgeOutcome(sim: Sim): Parameters<typeof settleGrudge>[1] {
    const g = this.grudgeAtStart;
    const you = this.youStanding(sim);
    let rode: { distance: number; time: number | null; passed: boolean } | null = null;
    let next: GrudgeRow | null = null;
    // Everyone who beat you: a settled grudge's successor is elected from these, never itself. Each
    // row carries its field role and its gap at the crash (never stored): the election prefers the
    // rival you were racing when you fell, then one within reach (settle.ts).
    const ahead: GrudgeRow[] = [];
    const place = (r: GrudgeRow): Standing => ({ time: r.time ?? null, distance: r.distance });
    // (Round 12, after F3, the critic's second read, minor 1: a grudge that sat out for the promised rider of its name,
    // field.ts pickField, did not ride and is not stale: it waits, unchanged, settle.ts settleGrudge.)
    let namesake = false;
    for (const t of this.ghosts.tracks) {
      if (g && t.entry.name === g.name && t.entry.record !== g.record && t.entry.kind !== 'you' && t.entry.kind !== 'friend') namesake = true;
      if (!t.ready) continue;
      const st = trackStanding(t);
      if (g && t.entry.kind === 'grudge' && t.entry.record === g.record) rode = { distance: t.distance, time: st.time, passed: this.director.grudgeSettled };
      if (t.entry.kind === 'you' || t.entry.kind === 'friend') continue;
      // A grudge rides its real run, so a rider who read you is judged on that, and being beside you
      // when you fell says nothing about it.
      const real = realStanding(t);
      // (Round 11, clear3: and ahead as you saw it. A rider reading you whom you beat to the line was elected on its real
      // run, and rode the next run as "beat you" 6 s faster: "rigged". Its run is untouched; it is just not the grudge.)
      if (!aheadOf(real, you) || !aheadOf(st, you)) continue;
      const row: GrudgeRow = { name: t.entry.name, score: t.entry.score, record: t.entry.record, distance: t.distance, time: real.time, kind: t.entry.kind };
      if (t.entry.role) row.role = t.entry.role;
      const gap = this.gapAtCrash.get(t.entry.id);
      if (gap !== undefined && !t.entry.reads) row.gapAtCrash = gap;
      ahead.push(row);
      if (!next || aheadOf(place(next), real)) next = row;
    }
    const aside = !!g && !rode && namesake && validRecord(g.record);
    return { youDistance: sim.distance, youTime: you.time, rode, next, ahead, ...(aside ? { aside } : {}) };
  }

  private finalizeRun(): void {
    if (!this.run || !this.bestPersisted) return;
    this.bestPersisted = false;
  }

  private showResults(): void {
    if (!this.run) return;
    const sim = this.run.sim;
    // Over the line the card opens on a fresh guard (a tap that skips the coast is not Run Again), and
    // what the save holds of this run takes in the coast it just rode.
    if (sim.finished) {
      this.crashTime = performance.now();
      this.persistRun();
    }
    // (Round 10, the load lane: the Cup's rivals waited for the session's first results, cupSoon.)
    if (!this.firstRunDone) {
      this.firstRunDone = true;
      if (this.dailyReady && !this.cupAsked) this.generateCup();
    }
    this.resultsUp();
    this.packHold = false;
    // The crash beat is over: no curve or pulse carries into the results scene, and the ghosts still to
    // ride past the wreck go by without a word.
    this.director.time.reset();
    this.director.endCrash();
    const d = this.save.data;
    // A revive and a second crash settle the same run again: settleRun credits only the difference.
    // A finish is graded against its mountain's pool (bronze, silver and gold times); the Daily's medal
    // goes on the save. (This run's medals, read once as it started: r1, the recheck's n5.)
    const medals = this.runMedals;
    const sum = this.summary();
    // (The race with one of The Twelve is settled first: a guard beaten opens the mountain and hands over their sled, and
    // the ladder's bronze is theirs to give.)
    const you = this.youStanding(sim);
    const duelSettled = this.settleDuel(you);
    const settled = settleRun(d, sum, this.settlement, this.mountainKey(), medals);
    this.settlement = settled.settlement;
    // (The trials lane: a Trial's run is judged on its week's measure against the targets its field set, and its medal
    // kept for the week, never lowered. A revive's second card settles it again from the medal held as it started.)
    const trial = this.trialRun;
    if (trial && this.trialGoals) this.trialOut = settleTrial(d, trial, this.trialTally, this.trialGoals, this.trialMedalAtStart);
    // A named mountain's ladder and lines: pays each rung and medal once, however often this settles.
    const key = this.mountainKey();
    // (What the save and its boards read: a short first run's stops at its line, unfinished. `you` is the race's.)
    const kept = this.keptStanding(sim);
    const stage = this.stageOnly(sim);
    // (A Long Night's leg stands on no ladder and fills no mastery board: its lantern and chaos were carried in.)
    // (Nor does a Trial's: its twist is the week's, not the mountain's.)
    const board = MOUNTAINS.some((m) => m === this.mountain) && !this.night && !trial ? this.boardFor(this.mountain.id) : null;
    // (Round 8: rides of this mountain, this one in: the ladder and the mastery board open a step a ride.)
    const rides = Math.max(1, d.runTimes?.[key]?.length ?? 1);
    const climb: ClimbOutcome | null = board ? settleClimb(d, key, board, SIM_VERSION, this.climbAtStart, { standing: kept, best: bestStanding(d.best[key]), bestBefore: bestStanding(this.bestAtStart), ticks: sim.stageTicks, rides, guardBeaten: hasBeaten(d.twelve, gateOn(this.mountain.id)?.rider ?? '') }) : null;
    // A named mountain's mastery board: what this run added, each new star paid once.
    let mastery: ResultsModel['mastery'] = null;
    const mi = MOUNTAINS.indexOf(this.mountain as (typeof MOUNTAINS)[number]);
    if (mi >= 0 && !this.night && !trial) {
      d.mastery ??= {};
      const rec = readMastery(d.mastery[key]);
      // (A mirror's board is its own, under its own key; its riders are the mountain's.)
      const pool = poolFor(this.mountain.id);
      const riderTimes = new Map([...ROSTER, ...HOME_RIDERS].filter((r) => r.home === mi).map((r) => {
        const g = pool.find((p) => p.name === r.name);
        return [r.key, g && (g.finishTick ?? -1) > 0 ? (g.finishTick as number) / 60 : null] as const;
      }));
      const course = courseFor(this.mountain.seed, false, CORE);
      const fresh = settleMastery(course, this.mountain.id, rec, { gates: this.gatesThisRun, moments: this.director.marqueeDone, time: kept.time, riderTimes, clean: this.director.falls === 0 }, this.climbAtStart?.medal ?? 0, d.climb?.[key]?.medal ?? 0, rides);
      d.mastery[key] = rec;
      if (fresh.length) {
        d.gifts += STAR_GIFTS * fresh.length;
        d.lifetimeGifts += STAR_GIFTS * fresh.length;
        this.masteryFresh.push(...fresh);
      }
      const board = masteryBoard(course, this.mountain.id, rec, d.climb?.[key]?.medal ?? 0);
      mastery = { got: board.filter((s) => s.done).length, of: board.length, fresh: [...this.masteryFresh] };
    }
    // Round 9 (the shop lane): the garage's part of the settle, in the game layer after the sim is done.
    this.settleLines(sim);
    const missions = { views: settled.missions };
    const unlocked: string[] = [];
    const unlockedMountains: NonNullable<ResultsModel['unlockedMountains']> = [];
    // What this run unlocked, counted from the run's start: a revive's re-settle has already credited
    // the first crash's passes (its markBefore), and the card still belongs to this run's results.
    const before = Math.min(settled.markBefore, this.markAtStart);
    for (const m of MOUNTAINS) {
      if (!m.finale && before < m.unlockGhosts && unlockMark(d) >= m.unlockGhosts) {
        unlocked.push(mountainName(m.id));
        unlockedMountains.push({ id: m.id, name: mountainName(m.id), biome: this.cardArt(m), tagline: mountainLine(m.id) });
      }
    }
    // The Twelve: a duel settles on every card of the run (a revive's second finish may win it), and the
    // settle that beat the rider keeps the news. A rider who falls pays once; the eleventh opens
    // Lanternfall, which is the card's unlock.
    let twelve: ResultsModel['twelve'] = null;
    // (Round 10: a rider beaten or the crown on this settle, for happytime below.)
    let duelWon = false;
    if (duelSettled) {
      const { t, kept, pay } = duelSettled;
      duelWon = pay > 0;
      // (Lanternfall already open by its Almanac page said so once, on that page's card: not again here.)
      if (kept.opened && !this.lanternfallPagedAtStart) {
        const m = MOUNTAINS[KING.home];
        unlocked.push(mountainName(m.id));
        unlockedMountains.push({ id: m.id, name: mountainName(m.id), biome: this.cardArt(m), tagline: mountainLine(m.id) });
      }
      const line = outcomeLine(kept, this.lanternfallPagedAtStart);
      const r = kept.duel?.kind === 'duel' ? kept.duel.rider : null;
      const said = r ? (kept.fell ? riderSaid(r, 'lost') : kept.lost ? riderSaid(r, 'won') : []) : [];
      if (line && sim.finished)
        twelve = {
          tone: kept.crowned ? 'crowned' : kept.fell ? 'fell' : kept.duel?.kind === 'final' ? 'final' : 'held',
          line,
          rider: r ? { key: r.key, name: r.name, hat: r.hat, emblem: r.emblem, accent: r.accent } : null,
          says: said.length ? said[d.runs % said.length] : null,
          beaten: t.beaten.length,
          of: TWELVE.length,
          gifts: kept.fell ? DUEL_GIFTS : kept.crowned ? CROWN_GIFTS : 0,
        };
    }
    // Round 8's spine (rank.ts): one settle of everything this run did, after the settles above, taken back and
    // made again on a revive's second card. Its one button names Run Again (below) until the screens lane draws the
    // rest of results.spine.
    // (The modes lane: a Long Night's leg crossed with legs still to ride is settled as any run and goes on with no
    // results; the leg it ends on settles the night's depth first, so the spine's album reads it.)
    const nightGoesOn = !!this.night && sim.finished && this.night.leg + 1 < this.night.legs;
    if (this.night && !nightGoesOn) this.settleNight(sim);
    else this.nightEnd = null;
    // (Round 12, R2: a called rival beaten here is the goal paid off: the call ends, and the rule picks the next goal.
    // Before the spine's button, so this run's rematch and the next goal read the same save: r1, n16.)
    const calledAt = this.callOn(key);
    // (The rider this run set out to beat, never one called from this run's own crash card: r1, n62.)
    if (calledAt && this.goal?.why === 'called' && this.goal.name === calledAt.name) {
      const t = this.ghosts.tracks.find((q) => q.entry.name === calledAt.name && q.entry.kind !== 'you');
      if (t && !aheadOf(realStanding(t), you)) {
        this.dropCall(key);
        this.save.flush();
      }
    }
    const spineOut = this.settleSpineRun(sim, sum, settled, climb, board, kept, mi);
    // (Round 8, the photo lane: the stickers it earned take the frames this run kept of them.)
    this.shots?.settle(spineOut.outcome.stickers);
    this.keepShots();
    // (A page that opens a mountain shows its unlock card, as the ghosts passed and The Twelve do.)
    for (const { reward: r } of spineOut.outcome.opened) {
      if (r.kind !== 'open') continue;
      const m = MOUNTAINS.find((x) => x.id === r.mountain);
      if (m && !unlocked.includes(mountainName(m.id))) {
        unlocked.push(mountainName(m.id));
        unlockedMountains.push({ id: m.id, name: mountainName(m.id), biome: this.cardArt(m), tagline: mountainLine(m.id) });
      }
    }
    this.save.flush();
    // (Round 10: the site's celebration for a real achievement only, and the share of the game done: progress.ts.)
    if (happyFor({ opened: unlockedMountains.length, duelWon, ladderTop: climb?.topNow === true })) this.platform.happytime();
    this.platform.reportCompletion(completionPercent(d));
    // The race is decided by time, then distance (standing.ts): each ghost carries its whole run (the
    // replay worker reports it), and the Passed stamps are exactly the overtakes counted this run.
    const ghosts = this.ghosts.tracks
      .filter((t) => t.ready)
      // (real: the time it rides next, its own run, whatever it rode against you: what a call and a rematch promise. r1,
      // the recheck's n15, n25.)
      .map((t) => ({ name: t.entry.name, kind: t.entry.kind, score: t.entry.score, distance: t.distance, time: trackStanding(t).time, real: realStanding(t).time, passed: this.keptPass(t, you, false) }))
      .sort((a, b) => byStanding({ time: a.time, distance: a.distance }, { time: b.time, distance: b.distance }));
    // Why the card's place is not the one the HUD showed as you fell: the ghosts that were behind you
    // then and whose whole run went further rode on past the wreck. Those whose 'passed you' played
    // come first, in the order it did, and only they are named; the rest follow nearest first (the
    // order they reached it) and are counted. Your own best is 'Your best' (C7).
    const gapAt = (t: GhostManager['tracks'][number]): number => this.gapAtCrash.get(t.entry.id) ?? 0;
    const shownAt = (t: GhostManager['tracks'][number]): number => {
      const i = this.wreckShown.indexOf(t.entry.id);
      return i < 0 ? Infinity : i;
    };
    const pastTracks = sim.finished ? [] : this.ghosts.tracks.filter((t) => t.ready && gapAt(t) < 0 && aheadOf(trackStanding(t), you)).sort((a, b) => shownAt(a) - shownAt(b) || gapAt(b) - gapAt(a));
    const past = pastTracks.map((t) => (t.entry.kind === 'you' ? trR('results.yourBestCap') : t.entry.name));
    const shownPast = pastTracks.filter((t) => shownAt(t) < Infinity).length;
    const crashNote = this.rankAtCrash !== null ? crashLine(this.rankAtCrash, past, shownPast) : null;
    // A signature rider has the last word: the one just ahead of you, else the one you just beat.
    const sig = ghosts.filter((g) => g.kind === 'pool' && riderByName(g.name));
    const over = sig.filter((g) => aheadOf({ time: g.time ?? null, distance: g.distance }, you));
    const under = sig.filter((g) => !aheadOf({ time: g.time ?? null, distance: g.distance }, you));
    const said = over.length ? { r: riderByName(over[over.length - 1].name)!, won: true } : under.length ? { r: riderByName(under[0].name)!, won: false } : null;
    const lines = said ? riderSaid(said.r, said.won ? 'won' : 'lost') : [];
    const quote = said && lines.length ? { name: said.r.name, text: lines[(this.save.data.runs + said.r.key.length) % lines.length], accent: said.r.accent } : null;
    const at = this.bestAtStart;
    // (One stage decides nothing between stages.)
    const decided = stage ? null : this.decided(sim, you);
    const today = this.daily.tagline;
    const held = medalsHeld(d.climb?.[key]);
    // (Only a ghost that will ride: a stale grudge keeps its name and tally, and no rematch. With an
    // unbeaten friend or a grudge up, nobody else needs promising.)
    const friendLabel = this.friendForLabel(sim);
    const grudgeNext = rideableGrudge(d, key);
    this.promised = null;
    // The duel that rides next on this mountain names Run Again: a rematch with the rider who held you
    // off, or the next of The Twelve when their home is this ground too.
    const duelNext = friendLabel?.beaten === false ? null : this.duelHere();
    // (Round 10, the cg lane: the one ad offer this screen shows, if any, or the ad blocker's line in its place: ads.ts.)
    const offer = this.ads.offers({ runs: d.runs, bought: d.lifetimeGifts > d.gifts, gifts: runPay(sim) + this.passBonus, wreck: sim.s.crashed, distance: sim.distance, reviveUsed: this.reviveUsed, doubled: this.doubled });
    const duelLabel = !duelNext
      ? null
      : duelNext.kind === 'final'
        ? { text: trR('results.button.lastRace'), aria: trR('results.aria.lastRace') }
        : { text: trR(this.duel?.kind === 'duel' && this.duel.rider === duelNext.rider ? 'results.button.rematch' : 'results.button.race', { rider: ellipsize(raceName(duelNext.rider.name)) }), aria: trR('results.aria.raceAgain', { rider: duelNext.rider.name }) };
    const finish: ResultsModel['finish'] =
      you.time === null
        ? null
        : {
            seconds: you.time,
            // (A Trial's medal is the week's measure's, whatever the clock says against the mountain's pool.)
            medal: this.trialOut ? this.trialOut.medal : medals ? medalFor(you.time, medals) : 0,
            splits: sim.stageTicks.map((t, i) => {
              const best = at?.splits?.[i];
              return { name: stageName(sim.course.stages[i]), seconds: t / 60, vsBest: best === undefined ? null : t / 60 - best };
            }),
            bestTime: at?.time ?? null,
            newBest: this.newBestTime,
          };
    // (Round 12, r1, n25 and n47: Run Again's words first, as they promise the rematch's rider to the next field, then the
    // next goal, so the goal is chosen after the promise, as the press will choose it.)
    // (A short first run leads to one thing, the whole mountain, and promises its field nobody.)
    const againWords = stage
      ? { text: trR('results.button.full'), aria: trR('results.aria.full', { mountain: mountainName(this.mountain.id) }) }
      : this.againLabel(duelLabel ?? runAgainLabel(friendLabel, grudgeNext, friendLabel?.beaten === false || grudgeNext ? null : this.promiseNext(you, key, climb?.spot ?? null)), spineOut.primary, friendLabel?.beaten === false, spineOut.lostTo, key);
    if (stage) this.againTo = null;
    const nextGoal = this.goalNow();
    this.results = {
      score: sim.score,
      distance: sim.distance,
      finish,
      finishZ: sim.lineZ,
      ...(stage ? { stageOnly: true } : {}),
      best: topScore(d.best[key]) || sim.score,
      // (Round 12, q2, the critics' recheck s1: the bar a run under it did not reach was set before the update: said so.)
      ...(oldScore(d.best[key]) ? { bestScoreOld: topScore(d.best[key]) } : {}),
      newBest: this.newBestThisRun,
      giftsEarned: runPay(sim) + this.passBonus + this.bestPaid,
      bestPaid: this.bestPaid,
      wallet: d.gifts,
      ghosts,
      ghostsPassed: ghosts.filter((g) => g.passed).length,
      missions: missions.views,
      crashCause: sim.finished ? '' : this.crashText(sim.s.crashCause),
      crashKind: sim.s.crashCause,
      bestCombo: sim.stats.bestCombo,
      perfects: sim.stats.perfects,
      maxAir: sim.stats.maxAirtime,
      records: [...this.recordsThisRun],
      mountain: mountainName(this.mountain.id),
      where: mountainOn(this.mountain.id, this.mirroredView()),
      mood: moodWords(moodInfo(this.chaos.mood).key).name,
      canRevive: offer.offer === 'revive',
      canDouble: offer.offer === 'double',
      doubled: false,
      adblockNote: offer.adblock,
      // (A challenge is a race down the whole mountain: a short first run is not one to send.)
      canChallenge: sim.score > 0 && !this.short,
      ...(this.postable(sim) ? { post: {} } : {}),
      unlocked,
      unlockedMountains,
      bestStreak: this.director.bestStreak,
      lostCombo: this.lostCombo,
      // One race line (C6): a friend's challenge, the Daily medal, a settled grudge or a nemesis, who
      // rode on past your wreck, the event the run never reached, then any other grudge line. The crash
      // line is also the place note's (results.ts), unless it is the race line itself.
      quote,
      mastery,
      raceLine: resultsRaceLine({
        friend: this.friendLine(sim),
        daily: settled.daily?.line ?? settled.cup?.line ?? this.trialOut?.line ?? null,
        grudge: this.grudgeLine ? { text: this.grudgeLine, strong: this.grudgeStrong } : null,
        crash: crashNote,
        event: sim.finished ? null : this.director.eventNote(sim),
        // (Round 11, first2: the ladder's rung, "0.3 s from Brave Rhea and 42nd place", once the ladder is reached.)
        rung: climb && reachAt(d.runs).ladder ? rungHook(climb.spot, you) : null,
        // (Round 11, clear3: and a stage's gold, with the ladder, whose medals row is where a stage's gold is first shown.
        // "1.0 s from gold in stage 2" on run 3 named a gold, and a stage by number, that nothing had shown.)
        gold: board && reachAt(d.runs).ladder ? goldHook(sim.stageTicks, board, held.stages) : null,
        decided,
        dailyOpen: this.mountain.id !== 'daily' && this.dailyReady ? dailyHook(dailyStreakNow(d.daily, today), d.daily.last === today) : null,
      }),
      crashNote,
      // A phone card, whose race line takes the crash note's slot, shows the place you fell in beside
      // the finishing place (results.ts, only when it was better).
      rankAtCrash: this.rankAtCrash,
      runAgainLabel: againWords,
      spine: spineOut.view,
      twelve,
      nextUnlock: unlocked.length ? null : nextUnlock(d),
      sendItBack: this.friendBeaten(sim),
      ladder: climb
        ? {
            rank: climb.spot.rank,
            of: climb.spot.of,
            top: climb.spot.top,
            next: nextLine(climb.spot, bestStanding(d.best[key])),
            up: climb.spot.rank === null || climb.rankWas === null ? 0 : Math.max(0, climb.rankWas - climb.spot.rank),
            medals: held,
            fresh: climb.fresh,
            moment: climbMoment(climb, mountainName(this.mountain.id), held),
            topNow: climb.topNow,
            gifts: climb.gifts,
          }
        : null,
      stages: this.stageTable(sim, decided?.text ?? null, climb),
      canRideHome: sim.s.crashed && !sim.finished && sim.distance < sim.course.finishZ - 300 && !this.homeRide,
      // (Round 10, D1: the results name a system only once the save has reached it.)
      runs: d.runs,
      // (Round 11, teach1: a combo paid this run, so the results say where its points went.)
      comboPaid: this.teach.paid,
      // (Round 12, R1: the verdict in the points line's place, the run's goal for its payoff, and the next run's goal,
      // chosen after Run Again's promise (againWords, above), as the press will choose it.)
      verdict: stage ? null : this.verdictNow(sim, you),
      // (Round 12, R1: what the Voice may have dropped in the run, said in Details.)
      // (Round 12: your best's ghost in this race was set before the window's rules, as the best held when it started.)
      bestOld: !!this.bestAtStart && oldRules(this.bestAtStart),
      // (Round 12, R2: "Call your rival" from level 7, on a mountain's own race.)
      // (r1: a call that can only be stopped where a duel, the last race or a friend's challenge rides next (n54); a link
      // for another mountain or the Daily no longer hides it (n18); a call whose record no longer rides is none (n27).)
      ridden: { survived: [...this.ridden.survived], finales: [...this.ridden.finales], legends: [...this.ridden.legends], pieces: [...this.ridden.pieces], races: [...this.ridden.races], chains: this.ridden.chains, falls: this.tumbles, saves: this.ridden.saves, charms: [...new Set(this.spineFacts.charms)].map((k) => charmName(k)) },
      goal: this.goal,
      nextGoal,
      rival: this.night || trial ? null : this.rivalOf(sim, you),
    };
    {
      const r = this.results.rival;
      this.badPlace = r?.bad && !r.won && !stage ? { key, from: r.bad.from, lost: r.bad.lost, said: false } : null;
    }
    this.world.marks.hand(this.sledWon);
    // Round 9 (U2): a mountain this run opened is the one button when the spine's choice is a plain Run Again ("Ride
    // Frostfang Glacier", ui/sequence.ts storyButton), so Run Again, by the button or Space, rides it there.
    if (this.sledWon !== null) this.againTo = null;
    const opened = unlockedMountains[0];
    // (Round 10, D1: whatever else the spine's button would ride, as long as the label is its own: the mountain just
    // opened is what a player wants next. A friend's challenge, a Trial and the Long Night keep their own.)
    if (opened && !trial && !this.nightEnd && (this.sledWon !== null || this.results.runAgainLabel?.text === spineOut.primary.text)) this.againTo = opened.id;
    // (A race with one of The Twelve lost is run again on the spot, whatever else the spine would ride.)
    if (this.results.rival?.duel && !this.results.rival.won) this.againTo = null;
    this.ui.hideHud();
    if (nightGoesOn) {
      this.save.flush();
      return this.nightBetween(sim);
    }
    if (this.nightEnd) this.results = this.nightResults(this.results, this.nightEnd);
    if (trial && this.trialOut && this.trialGoals) this.results = this.trialResults(this.results, trial, this.trialOut, this.trialGoals);
    if (this.squares) this.results = this.todayResults(this.results);
    this.ui.showResults(this.results);
    this.audio.setScene('results');
    // The card's sounds start on its first painted frame, where its CSS beats start: anchored here, a
    // long frame at open put the count-up ticks over a frozen card. Skipped if the card went meanwhile.
    const seq = ++this.resultsSeq;
    const model = this.results;
    const live = (): boolean => seq === this.resultsSeq && this.phase === 'results' && this.results === model;
    requestAnimationFrame(() => {
      if (!live()) return;
      // The beats start when the card's CSS animations do: their start time, once it is resolved (a
      // frame or so after the card is styled). Anchored at this frame the sounds ran about 22 ms early,
      // and at the animations' ready promise about 33 ms late, so the cues carry the measured lag.
      const first = document.querySelector('.gs-results')?.getAnimations?.({ subtree: true }).find((a) => a.pending);
      let done = false;
      const go = (): void => {
        if (done || !live()) return;
        done = true;
        const st = first ? first.startTime : null;
        this.resultsSounds(model, typeof st === 'number' ? Math.max(0, (performance.now() - st) / 1000) : 0);
      };
      if (!first) return go();
      first.ready.then(go, go);
      window.setTimeout(go, 250);
    });
  }

  /** This run's race with one of The Twelve, or the last race, settled on the save (twelve.ts): a win opens the mountain
   *  they guarded and hands over the sled they rode; a loss is counted once a run (gates.ts, the slips). */
  private settleDuel(you: Standing): { t: ReturnType<typeof readTwelve>; kept: TwelveOutcome; pay: number } | null {
    if (!this.duel) return null;
    const d = this.save.data;
    const t = (d.twelve = readTwelve(d.twelve));
    const standings = new Map<string, Standing>();
    for (const tr of this.ghosts.tracks) if (tr.ready && tr.entry.kind !== 'you') standings.set(tr.entry.name, trackStanding(tr));
    const o = settleTwelve(t, this.duel, you, standings);
    if (!t.beaten.length) delete d.twelve;
    const won = this.twelveOutcome?.fell || this.twelveOutcome?.crowned;
    const kept = (this.twelveOutcome = won ? this.twelveOutcome! : o);
    openFor(d, o.fell);
    const sled = o.fell ? sledWonFrom(o.fell.key) : null;
    if (sled !== null && !d.ownedSleds.includes(sled)) {
      d.ownedSleds = [...d.ownedSleds, sled];
      this.sledWon = sled;
      this.introduce({ door: 'garage', line: tt('title.new.sled', { name: sledShop(sled).name }) });
    }
    if (this.duel.kind === 'duel') {
      const k = this.duel.rider.key;
      const losses = { ...(d.losses ?? {}) };
      if (hasBeaten(d.twelve, k)) delete losses[k];
      else losses[k] = this.lossesAtStart + 1;
      if (Object.keys(losses).length) d.losses = losses;
      else delete d.losses;
    }
    const pay = o.fell ? DUEL_GIFTS : o.crowned ? CROWN_GIFTS : 0;
    d.gifts += pay;
    d.lifetimeGifts += pay;
    return { t, kept, pay };
  }

  /** The sled this run's rider handed over, until the next run. */
  private sledWon: number | null = null;

  /** Who this race was against, and where it went (gaplog.ts): the rider duelled, else the one the run set out to beat,
   *  else the rider just ahead of you, else the one just behind. Null with nobody to measure by. */
  private rivalOf(sim: Sim, you: Standing): ResultsModel['rival'] {
    const ready = this.ghosts.tracks.filter((t) => t.ready);
    const riders = ready.filter((t) => t.entry.kind !== 'you');
    const duel = this.duel?.kind === 'duel' ? this.duel.rider : null;
    // (A friend whose run is in the race is the one the gap is drawn to, unless one of The Twelve stands in the gate.)
    const want = duel?.name ?? this.friendRecord()?.name ?? goalRider(this.goal);
    const ahead = riders.filter((t) => aheadOf(trackStanding(t), you)).sort((a, b) => byStanding(trackStanding(b), trackStanding(a)))[0];
    const behind = riders.filter((t) => !aheadOf(trackStanding(t), you)).sort((a, b) => byStanding(trackStanding(a), trackStanding(b)))[0];
    const t = (want ? riders.find((q) => q.entry.name === want) : undefined) ?? ahead ?? behind;
    if (!t) return null;
    const them = trackStanding(t);
    const gap = you.time !== null && them.time !== null ? you.time - them.time : null;
    const finishZ = sim.lineZ;
    const curve = gapCurve(this.gap, (z) => this.ghosts.passedAt(t, z), finishZ, gap);
    const bad = worstOf(curve, this.gap, sim.course.bigWalls);
    const r = riderByName(t.entry.name);
    const name = r ? calledName(r.name) : t.entry.name;
    const raced = duel?.name === t.entry.name ? duel : null;
    return {
      name,
      duel: !!raced,
      accent: r?.accent ?? null,
      won: !aheadOf(them, you),
      gap,
      curve,
      step: GAP_STEP,
      finishZ,
      bad: bad ? { ...bad, name: this.placeOf(sim, (bad.from + bad.to) / 2), z: (bad.from + bad.to) / 2 } : null,
      opens: raced && this.gateOpens(raced) ? mountainShort(this.gateOpens(raced)!) : null,
      sled: this.sledWon !== null ? { id: this.sledWon, name: sledName(sledById(this.sledWon).key) } : null,
      wins: raced ? this.gateSled(raced) : null,
      losses: raced ? (this.save.data.losses?.[raced.key] ?? 0) : 0,
    };
  }

  /** What stands at a place on the course, as the results say it: the set piece there, else its stage. */
  private placeOf(sim: Sim, z: number): string {
    const p = sim.plays.find((q) => z >= q.z0 - 30 && z <= q.z1 + 60);
    if (p) return pieceName(p.key);
    return stageName(sim.course.stages.find((s) => z < s.z1) ?? sim.course.stages[sim.course.stages.length - 1]);
  }

  /** Stage lines already credited to this run's sled (a revive's second settle credits only what is new). */
  private linesCredited = 0;

  /** The stage lines this run crossed go to the sled it rode (its parts come by riding, tracks.ts), after the run has
   *  settled: nothing of the garage reaches the sim or the bot, and a run that crashes early counts the lines it rode. */
  private settleLines(sim: Sim): void {
    const lines = Math.min(3, sim.stageTicks.length);
    if (!this.run || lines <= this.linesCredited) return;
    creditLines(this.save.data, this.run.sled, lines - this.linesCredited);
    this.linesCredited = lines;
  }

  /**
   * Round 8: the spine's settle of this run (rank.ts settleSpine), from the run's own events and what the settles
   * before it returned, built as the bars harness builds it (scripts/playtest/r8career.ts). A revive's second card
   * passes the first settle's settlement, which is taken back first, so the run is settled once on its final self.
   * The one button it picks names a duel only if the next run rides it (the first duel waits for the third run).
   */
  private settleSpineRun(sim: Sim, sum: RunSummary, settled: SettleResult, climb: ClimbOutcome | null, board: Board | null, you: Standing, mi: number): { outcome: SpineOutcome; view: ResultsSpine; primary: PrimaryButton; raw: PrimaryButton; lostTo: LostTo | null } {
    const d = this.save.data;
    const key = this.mountainKey();
    const today = this.daily.tagline;
    const kept = this.twelveOutcome;
    const lostTo = this.lostTo(you);
    const held = medalsHeld(d.climb?.[key]);
    const dayMedal = settled.daily ?? settled.cup;
    const tier = (text: string): number => (text.endsWith(' (III)') ? 3 : text.endsWith(' (II)') ? 2 : 1);
    const f = this.spineFacts;
    const run: SpineRun = {
      key,
      mi,
      mountainId: this.mountain.id,
      mirror: this.mirrorRun,
      day: today,
      week: this.cup.tagline,
      sum,
      time: you.time,
      stageSeconds: stageSeconds(sim.stageTicks),
      // (Beaten in the race as it was run: a short run's too.)
      beaten: this.ghosts.tracks.filter((t) => t.ready && t.entry.kind !== 'you' && !aheadOf(trackStanding(t), this.youStanding(sim))).length,
      passed: sum.ghostsPassed,
      tricks: f.tricks,
      moments: f.moments,
      showdownsWon: f.showdownsWon,
      charms: f.charms,
      synergies: f.synergies,
      legend: sim.stats.legend,
      mood: this.chaos.mood,
      missions: settled.missions.filter((v) => v.justCompleted).map((v) => tier(v.text)),
      rungs: climb && climb.rankWas !== null && climb.spot.rank !== null ? Math.max(0, climb.rankWas - climb.spot.rank) : 0,
      stageMedals: climb ? climb.fresh.filter((i) => i < 3).map((i) => held.stages[i]) : [],
      runMedal: climb && climb.fresh.includes(3) ? held.run : 0,
      // (A Trial's medal raised pays as the Daily's and the Cup's do.)
      dayMedal: dayMedal && dayMedal.best > this.dayMedalAtStart ? dayMedal.best : this.trialOut && this.trialOut.best > this.trialMedalAtStart ? this.trialOut.best : 0,
      stars: this.masteryFresh.length,
      duelWon: kept?.fell && kept.duel?.kind === 'duel' ? kept.duel.rider.key : null,
      duelLost: kept?.duel?.kind === 'duel' && !kept.fell,
      crowned: !!kept?.crowned,
      newBestTime: this.newBestTime && this.bestAtStart?.time !== undefined,
      lostTo,
      board,
      open: MOUNTAINS.filter((m) => this.isOpen(m)).map((m) => m.id),
      dailyReady: this.dailyReady,
      // (Today's race with its gold won, or its next medal further off than one good run: the button takes you home.)
      home: dayMedal && !this.night && !this.trialHere() && (dayMedal.off === null || dayMedal.off > NEAR_MEDAL_S) ? homeGoal(d, MOUNTAINS.filter((m) => this.isOpen(m)).map((m) => m.id), (id) => this.boardFor(id)) : null,
      cupPool: this.mountain.id === 'cup' ? this.cupPool : undefined,
      record: this.run ? recordToString(this.run.toRecord(d.name)) : undefined,
      // (The night's depth in legs finished, on the leg it ended on: the album's Long Night stickers.)
      ...(this.nightEnd ? { nightLegs: this.nightEnd.legs } : {}),
      medals: { worth: medalWorth(d), rise: Math.max(0, medalWorth(d) - this.medalsAtStart), day: this.mountain.id === 'daily' && settled.daily ? Math.max(0, settled.daily.best - this.dayMedalAtStart) : 0 },
    };
    // (Round 12, dev server only: nor do a feel run's stickers keep its record for their frame, for the same reason.)
    // (And a short first run's: shortrun.ts.)
    if ((import.meta.env.DEV && FEEL?.sim) || this.short) delete run.record;
    const outcome = settleSpine(d, run, this.spineSettlement);
    this.spineSettlement = outcome.settlement;
    let raw = outcome.primary;
    const open = (i: number): boolean => this.isOpen(MOUNTAINS[i]);
    const next = (mi >= 0 ? duelOn(d.twelve, mi, open) : null) ?? nextDuel(d.twelve, open);
    const rides = next !== null && duelOn(d.twelve, duelMountain(next), open, d.runs) !== null;
    if (raw.kind === 'duel' && !rides) raw = primaryButton(outcome.goals.filter((g) => g.kind !== 'duel'));
    // (Round 12, R2: a rival called here is the next run's goal: the results' rematch with another rider gives way, so it
    // never names a rider the next race will not hold. Only when the call is the next goal: a duel's rematch keeps its
    // button (r1, n1). It gives way to a plain Run Again whose reason is the call, never to the next button down the
    // list, "Today's Daily" (the recheck's n17). goals.ts buttonWithCall; callRival works it out again on each pick.)
    const primary = buttonWithCall(raw, this.goalNow());
    this.againTo = primary.kind === 'daily' ? 'daily' : primary.kind === 'home' ? (primary.goal?.id ?? null) : primary.kind === 'duel' && next ? MOUNTAINS[duelMountain(next)].id : null;
    return { outcome, view: resultsSpine({ ...outcome, primary }, d, today), primary, raw, lostTo };
  }

  /** The named rival this run lost to, nearest first: the duel's rider (unless beaten), the grudge, else the rider
   *  just ahead (goals.ts LostTo: seconds behind when both finished, else metres). */
  private lostTo(you: Standing): LostTo | null {
    const gap = (st: Standing): { seconds: number; metres: null } | { seconds: null; metres: number } =>
      st.time !== null && you.time !== null ? { seconds: Math.max(0, you.time - st.time), metres: null } : { seconds: null, metres: Math.max(0, st.distance - you.distance) };
    const rows = this.ghosts.tracks
      .filter((t) => t.ready && t.entry.kind !== 'you' && t.entry.kind !== 'friend')
      .map((t) => ({ t, st: t.entry.duel ? trackStanding(t) : realStanding(t) }))
      .filter((x) => aheadOf(x.st, you));
    const duel = this.duel;
    if (duel?.kind === 'duel' && !this.twelveOutcome?.fell) {
      const row = rows.find((x) => x.t.entry.name === duel.rider.name);
      if (row) return { name: duel.rider.name, kind: 'duel', ...gap(row.st) };
    }
    const g = this.grudgeAtStart;
    if (g?.record) {
      const row = rows.find((x) => x.t.entry.record === g.record);
      if (row) return { name: g.name, kind: 'grudge', ...gap(row.st) };
    }
    let near: (typeof rows)[number] | null = null;
    for (const x of rows) if (!near || aheadOf(near.st, x.st)) near = x;
    return near ? { name: near.t.entry.name, kind: 'rival', ...gap(near.st) } : null;
  }

  /** Run Again's words (round 8): the spine's one button, unless a friend's challenge still stands here (it rides
   *  next, whatever the button says). A rematch with the rider just ahead promises that rider to the next field. */
  private againLabel(old: { text: string; aria: string }, primary: PrimaryButton, friendUp: boolean, lostTo: LostTo | null, key: string): { text: string; aria: string } {
    if (friendUp) {
      this.againTo = null;
      return old;
    }
    this.promiseRematch(primary, lostTo, key);
    return { text: primary.text, aria: primary.aria };
  }

  /** A rematch with the rider just ahead promises that rider to the next field, at the time it rides next. */
  private promiseRematch(primary: PrimaryButton, lostTo: LostTo | null, key: string): void {
    if (primary.kind !== 'rematch' || lostTo?.kind !== 'rival') return;
    const t = this.ghosts.tracks.find((q) => q.entry.name === lostTo.name && q.entry.kind !== 'you');
    // (The time the rider rides next: its own run, not where this race took a rider reading you. r1, n63.)
    const time = t ? realStanding(t).time : null;
    if (t) this.promised = { key, name: t.entry.name, score: t.entry.score, record: t.entry.record, rematch: true, ...(time !== null ? { time } : {}) };
  }

  /** The results' one button may name another place (today's Daily, a duel's home ground): Run Again goes there. */
  private followAgain(): void {
    const to = this.againTo;
    this.againTo = null;
    // ("Ride It": the sled their rider just handed over.)
    if (this.sledWon !== null) this.save.data.sled = this.sledWon;
    if (!to) return;
    if (to === 'daily') {
      if (this.dailyReady) this.mountain = this.daily;
      return;
    }
    const m = MOUNTAINS.find((x) => x.id === to);
    if (!m || m === this.mountain || !this.isOpen(m)) return;
    this.mountain = m;
    this.save.data.mountain = m.id;
  }

  /** A beat of the results' story (ui/sequence.ts): a mallet as the card turns over. Reduced motion lands it whole:
   *  none. */
  private resultsBeat(kind: 'card' | 'button', i: number): void {
    if (kind === 'button' && this.squares) window.setTimeout(() => this.phase === 'results' && this.drawPicture(), PICTURE_WAIT_MS / 2);
    if (this.phase !== 'results' || reduced()) return;
    if (kind === 'card') this.resultsSound('results-mallet', i);
  }

  /** The friend's challenge on this mountain, for the Rematch label: only a ghost that will ride (an
   *  old link's rider is a distance, never a rematch). */
  /** The run's rival, if it rode. */
  private rivalTrack(): GhostManager['tracks'][number] | null {
    return this.ghosts.tracks.find((t) => t.ready && t.entry.rival) ?? null;
  }

  /** What decided it against your rival, in stage times. */
  private decided(sim: Sim, you: Standing): { text: string; grudge: boolean; friend: boolean } | null {
    const t = this.rivalTrack();
    if (!t) return null;
    // (Round 11, first2: the stage by its name, as its card said it.)
    const text = decidedLine(t.entry.name, stageSeconds(sim.stageTicks), stageSeconds(t.stageTicks), aheadOf(you, trackStanding(t)), sim.course.stages.map((s, i, all) => (i === all.length - 1 ? td('details.stage.last') : stageName(s))));
    return text ? { text, grudge: t.entry.kind === 'grudge', friend: t.entry.kind === 'friend' } : null;
  }

  /** The stage table: each stage you finished in its own time, beside your rival's and, when your best
   *  rode, your best's. Null before the first line. */
  private stageTable(sim: Sim, line: string | null, climb: ClimbOutcome | null): ResultsModel['stages'] {
    if (sim.stageTicks.length === 0) return null;
    const t = this.rivalTrack();
    const them = t ? stageSeconds(t.stageTicks) : [];
    const bestRode = this.ghosts.tracks.some((k) => k.ready && k.entry.kind === 'you');
    const best = bestRode && this.bestAtStart?.splits ? laps(this.bestAtStart.splits) : [];
    return {
      rival: t ? { name: t.entry.name, kind: t.entry.kind } : null,
      best: best.length > 0,
      line,
      rows: stageSeconds(sim.stageTicks).map((seconds, i) => ({ name: nm('stage.n', { n: i + 1 }), seconds, medal: climb?.stageMedals[i] ?? 0, rival: them[i] ?? null, best: best[i] ?? null })),
    };
  }

  /**
   * Who rides next, for Run Again to name: the ghost just ahead of you in this run; with nobody ahead,
   * the next rider up the ladder; at the top of it, your own best. A rider the field might not have
   * picked is promised here, and field.ts sees that it rides. (A friend or a grudge outranks this, and
   * rides anyway.)
   */
  private promiseNext(you: Standing, key: string, spot: Spot | null): { name: string; rode: boolean } | null {
    let ahead: GhostManager['tracks'][number] | null = null;
    // A rematch rides a rider's real run: one who read you is promised only if that is a race for you.
    const pace = you.time ?? predictedTime(you.distance, (this.run?.sim.tick ?? 0) / 60, this.run?.sim.course.finishZ);
    // (Never a withheld rider: the field refuses one too. r1, the recheck's n16, n18.)
    const withheld = withheldRiders(this.save.data.twelve);
    for (const t of this.ghosts.tracks) {
      if (!t.ready || t.entry.kind === 'you' || t.entry.kind === 'friend' || withheld.includes(t.entry.name)) continue;
      const real = realStanding(t);
      if (!aheadOf(real, you) || (t.entry.reads && !inReach(real.time, pace))) continue;
      if (!ahead || aheadOf(realStanding(ahead), real)) ahead = t;
    }
    const best = this.save.data.best[key];
    const rider = ahead ? { name: ahead.entry.name, score: ahead.entry.score, record: ahead.entry.record } : spot?.next && !withheld.includes(spot.next.name) ? { name: spot.next.name, score: spot.next.score, record: spot.next.record } : null;
    this.promised = rider ? { key, ...rider } : null;
    if (rider) return { name: rider.name, rode: ahead !== null || this.ghosts.tracks.some((t) => t.entry.record === rider.record) };
    return best ? { name: trR('results.yourBest'), rode: true } : null;
  }

  /** Round 12 (R1, R4): the verdict on this run (verdict.ts): against the last run here and the best as it started,
   *  with the stage each fall came in and the set pieces lost. A night's leg and a Trial have their own lines. */
  private verdictNow(sim: Sim, you: Standing): Verdict | null {
    if (this.night || this.trialRun) return null;
    const stages = sim.course.stages.map((s, i, all) => (i === all.length - 1 ? td('details.stage.last') : stageName(s)));
    const lost = this.spineFacts.moments.flatMap((m) => {
      const p = m.won ? undefined : sim.plays.find((q) => q.key === m.key);
      // (Round 12, q4: a piece this run did not ask is not marked missed: m1b, "The First Drop missed" on run 1.)
      return p && this.piecesAsked.has(p.key) ? [{ name: pieceName(p.key), stage: p.stage }] : [];
    });
    // (Round 12, q2: the honest line ships on a slower run that opened a mountain; r1's dev switch for the soft one is gone.)
    return verdictOf({ time: you.time, last: this.lastAtStart, best: this.bestAtStart, newBest: this.newBestTime, laps: stageSeconds(sim.stageTicks), stages, fallsIn: this.fallsIn, lost });
  }

  /** Round 12 (R1): the run's one goal on the mountain picked now (goals.ts runGoal): the title's Ride names it, the
   *  press chooses it again from the same save, and the results' button names the next one. */
  private goalNow(): RunGoal | null {
    const d = this.save.data;
    const key = this.mountainKey();
    const named = MOUNTAINS.indexOf(this.mountain as MountainDef);
    const mi = this.night || this.trialHere() ? -1 : named;
    const duel = mi >= 0 ? this.duelHere() : null;
    // (A friend from an earlier link waits while one of The Twelve stands here: beating them is what opens the game.)
    const from = this.linkFriend() ?? (duel ? null : this.keptFriend());
    const friend = from?.name ?? null;
    const theirs = from ? recordStanding(from).time : null;
    const mine = d.best[key]?.time ?? null;
    const called = this.callOn(key);
    const promised = this.promised?.key === key && this.promised.rematch ? this.promised : null;
    const grudge = rideableGrudge(d, key);
    return runGoal(d, {
      key,
      mi,
      day: this.daily.tagline,
      board: mi >= 0 ? this.boardFor(this.mountain.id) : null,
      friend,
      friendBy: theirs !== null && mine !== null ? mine - theirs : null,
      duel: duel?.kind === 'duel' ? { name: duel.rider.name, time: groundTime(duel.rider), opens: this.gateOpens(duel.rider), sled: this.gateSled(duel.rider) } : null,
      final: duel?.kind === 'final',
      called: called ? { name: called.name, time: called.time ?? null } : null,
      rematch: promised ? { name: promised.name, time: promised.time ?? null } : null,
      grudge: grudge ? { name: grudge.name, time: null } : null,
      // (r1, n21: the riders the field withholds.)
      short: mi >= 0 && this.shortNow(),
      withheld: withheldRiders(d.twelve),
    });
  }

  /** The mountain a rider's fall opens, by id: theirs is the gate to it, and it is still shut. */
  private gateOpens(r: (typeof TWELVE)[number]): string | null {
    const g = gateOf(r.key);
    const m = g ? opensNext(g.on) : null;
    return m && !this.isOpen(m) ? m.id : null;
  }

  /** The sled a rider's fall wins, by name, or null with none or one already yours. */
  private gateSled(r: (typeof TWELVE)[number]): string | null {
    const s = sledWonFrom(r.key);
    return s !== null && !this.save.data.ownedSleds.includes(s) ? sledName(sledById(s).key) : null;
  }

  /** Round 12 (R1): the rider the run's goal names, promised to the field so they ride: the one called, the rematch's,
   *  or the ladder's rung above you (whom the field would not otherwise pick). */
  private goalPromise(key: string): { key: string; name: string; score: number; record: string } | null {
    const g = this.goal;
    if (!g || g.key !== key || g.kind !== 'rider') return null;
    const next = g.why === 'rung' ? spotOn(this.boardFor(this.mountain.id), bestStanding(this.save.data.best[key])).next : null;
    // (goals.ts goalPromiseOf, pinned by tests/r12goal.test.ts: never a withheld rider, r1 n21.)
    return goalPromiseOf(g, key, { rematch: this.promised, called: this.callOn(key), rung: next && recordOk(next.record) ? next : null, withheld: withheldRiders(this.save.data.twelve) });
  }

  /** Round 12 (R2): the rival called on this key, while its record still rides: a call whose replay no longer rides reads
   *  as none everywhere, the goal, Details and the rematch alike (r1, n27). */
  private callOn(key: string): { name: string; score: number; record: string; time?: number } | null {
    const c = this.save.data.rivals?.[key];
    return c && recordOk(c.record) ? c : null;
  }

  /** Round 12 (r1, n70): a call ended, and the save's rivals with it when it was the last, so no `rivals: {}` is kept. */
  private dropCall(key: string): void {
    const d = this.save.data;
    if (!d.rivals) return;
    delete d.rivals[key];
    if (Object.keys(d.rivals).length === 0) delete d.rivals;
  }

  private friendForLabel(sim: Sim): { name: string; beaten: boolean } | null {
    const fr = this.friendRecord();
    return fr ? { name: fr.name, beaten: this.friendBeaten(sim) } : null;
  }

  private friendBeaten(sim: Sim): boolean {
    const fr = this.friendGoal();
    return !!fr && aheadOf(this.youStanding(sim), fr.standing);
  }

  /** The friend line: 'You beat Mila by 1.2 s.' or 'Mila beat you by 340 m.' Names only. */
  private friendLine(sim: Sim): string | null {
    const fr = this.friendGoal();
    return fr ? friendLine(fr.name, fr.standing, this.youStanding(sim)) : null;
  }

  /** The results' sounds on their timeline (results.ts RESULTS_TIMING), laid by the engine. Round 9's story (ui/
   *  sequence.ts) counts nothing up and stamps no Beat on a race list, so it keeps only the place's stamp (as the
   *  place's word lands) and the new best's chord (as its fact does); the bar's ticks, the page's stamp and the card's
   *  mallet ride its beats (resultsBeat). Each finished mission's chime and coin come as the bar starts to fill
   *  (missionStamp, rewardLanded). Reduced motion plays it all at once, the one chime and the one coin included.
   *  (The only mission sound: settleRun credits, nothing chimes twice.) */
  private resultsSounds(m: ResultsModel, lagS = 0): void {
    const rows = (pred: (mv: ResultsModel['missions'][number]) => boolean): number[] => m.missions.flatMap((mv, i) => (pred(mv) ? [i] : []));
    const still = reduced();
    const show = {
      count: false,
      newBest: m.finish?.newBest === true,
      beats: 0,
      missions: still ? rows((mv) => mv.justCompleted) : [],
      coins: still ? rows((mv) => mv.justCompleted && mv.reward > 0) : [],
    };
    if (lagS <= 0.001) {
      this.audio.cueResults(show, RESULTS_TIMING, still);
      return;
    }
    // The card started lagS ago: the same timeline (engine.cueResults' own cues), that much sooner.
    for (const q of resultsCues(show, RESULTS_TIMING, still)) this.audio.ui(q.name, q.detail, Math.max(0, q.at - lagS));
  }

  private crashText(cause: string | null): string {
    switch (cause) {
      // (Round 10: the results deck's words, by the cause's key; round 9's Gablefall added the chimney.)
      case 'tree':
      case 'rock':
      case 'chimney':
      case 'forest':
      case 'landing':
      case 'yeti':
      case 'avalanche':
      case 'daylight':
        return trR(`results.crash.${cause}`);
      default:
        return trR('results.crash.other');
    }
  }

  // ------------------------------------------------------------------ per frame

  private firstFrame = true;

  private frame(now: number): void {
    requestAnimationFrame((t) => this.frame(t));
    if (this.firstFrame) {
      this.firstFrame = false;
      // Measured by play-tests: time from navigation start to the first rendered frame.
      requestAnimationFrame(() => performance.mark('gs-first-frame'));
    }
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.time += dt;
    // (Round 11, the smooth1 lane: a run asked for starts here and this frame draws nothing; startNext.)
    if (this.startNext) {
      const go = this.startNext;
      this.startNext = null;
      go();
      return;
    }
    // (Round 11, the smooth1 lane: the GPU's times that have come in, for the scaler, and this frame's timed.)
    // (DECISIONS 447: timed on every frame, Low too. Timed on one frame in two there, the scaler at 6x went long enough
    // without a GPU time to judge by the frames between, and see-sawed: eight sizes in 25 s, down to 0.72.)
    this.gpuTimer?.poll(this.onGpu);
    this.gpuTimer?.begin(++this.frameNo);
    try {
      this.frameBody(dt);
    } finally {
      this.gpuTimer?.end();
    }
  }

  /** The frame after its clock: the controllers, the loading and the phase's own frame (frame). */
  private frameBody(dt: number): void {
    // (Round 10: the tier changes only on the title and the results, never in a run; and neither the tier nor the
    // scale reads the frames a compile behind the veil leaves undrawn.)
    this.tiers.inRun = !(this.phase === 'title' || this.phase === 'results' || this.phase === 'boot') || this.garagePlace !== null || (this.switchHeld && this.phase === 'title');
    // (Round 11: a new place's first draws are not its scale's to judge, ResolutionScaler.pause.)
    if (this.wasWarming && !this.world.warming) this.scaler.pause(2);
    this.wasWarming = this.world.warming;
    // (Round 11, the smooth1 lane: the bot jobs, the Daily's, the Cup's and the Trial's riders, run on the title and the
    // results only; a run holds them, game/ghosts.ts holdJobs.) (Round 12, the g1 lane: the results from their first
    // frame, by any way, JOBS_AFTER_RESULTS_MS after they came up, which is 0: ghosts.ts jobsWait.) (The j1 lane: a job past
    // half lets a run start beside it and finishes, but on a fresh save's first ride: ghosts.ts jobKept, jobsMayFinish.)
    this.ghosts.holdJobs(jobsWait(this.phase, this.last, this.resultsAt), jobsMayFinish(this.save.data.runs));
    if (!this.world.warming) {
      // (Round 11: frames the GPU holds are the scaler's first, and a step up asks the GPU's room too: quality.ts.)
      this.tiers.scalerRoom = this.scaler.hasRoom;
      this.tiers.gpuP90 = this.scaler.gpuP90;
      this.tiers.frame(dt);
      this.scaler.frame(dt, this.tiers.lastWork);
    }
    // (Round 10, the smooth2 lane: on the title, the snow of the open mountains that have their own compiles in the
    // background, so a switch to the Old Run or Gablefall finds it done: world.preheat.)
    // (Round 10, DECISIONS 424: the loading bar, a fifth for the page and the rest for the world's first compile.)
    if (this.booting) this.ui.setLoading(0.2 + 0.8 * this.world.warmProgress());
    if (this.phase === 'title' && !this.world.warming && this.time - this.preheatAt > 2) {
      this.preheatAt = this.time;
      this.world.preheat(MOUNTAINS.filter((m) => this.isOpen(m)).map((m) => m.id));
    }
    this.frameTimes.push(dt * 1000);
    if (this.frameTimes.length > 300) this.frameTimes.shift();
    this.fps?.frame(this.last, this.phase, this.paused);
    this.input.poll();
    this.photo?.ui.update(dt);
    // A friend's reel link plays once the title has had its first frames (it loads its code then).
    if (this.linkReel && this.phase === 'title' && this.time > 0.6 && !this.reelLoading) {
      const rec = this.linkReel;
      this.linkReel = null;
      this.startReel(rec, false);
    }
    if (this.garagePlace) this.frameGarage(dt);
    else if (this.phase === 'reel') {
      this.clip?.hold(this.paused || this.adPlaying || document.hidden);
      this.runReel?.frame(this.paused || this.adPlaying ? 0 : dt);
    }
    else if (this.phase === 'title' || this.phase === 'boot') this.frameTitle(dt);
    else if (this.phase === 'home') this.frameHome(dt);
    else this.frameRun(dt);
  }

  /** Frame time stats over the last ~5 s: average fps, p90 frame time, current tier. */
  frameStats(): { fps: number; p90: number; tier: Tier } {
    const f = [...this.frameTimes].sort((x, y) => x - y);
    const avg = f.reduce((s, v) => s + v, 0) / Math.max(1, f.length);
    return { fps: Math.round(1000 / Math.max(1, avg)), p90: f[Math.floor(f.length * 0.9)] ?? 0, tier: this.tiers.tier };
  }

  /** The attract reel's hero, and the moment the reel starts: the title should open on two riders
   *  sharing one slope. The replays are scanned (from 6 s in, every 0.1 s) for the stretch where one
   *  rider has another racing right beside it on the snow, a lane aside and half a length to two
   *  lengths ahead (one trailing behind the hero is behind the lens). That rider is the hero and the reel
   *  starts just before the stretch: a reel opening on a far mate showed it as a 40 px speck, or
   *  flying at sun height off a kicker. With no such stretch, the rider running second 10 s in is
   *  the hero, so the leader races ahead of it in frame (with the leader as hero every ghost
   *  trailed behind the camera). Among duels, one with more of the pack in frame at mid-distance
   *  ahead (5 to 18 m) scores higher: "race the ghosts" sells better as a pack than as one companion.
   *  Deterministic per mountain, so a loop re-picks the same moment. -1 until the tracks are in. */
  private pickAttractHero(): number {
    const tracks = this.ghosts.tracks;
    const n = tracks.length;
    const p = emptyPose();
    for (const t of tracks) if (!this.ghosts.pose(t, 600, p)) return -1;
    if (n === 0) return -1;
    // A composed mountain's reel rides its vista: the window opens as the middle rider reaches the shot's
    // first metre and the reel cuts back as it reaches the last. (The riders reach it seconds apart; the
    // duel partner rides off its own clock, so the hero still has one at its shoulder.)
    if (!this.reel.staged && this.shot.from > 100) {
      const mid = tracks[Math.min(1, n - 1)];
      const from = Math.max(REEL_T0, this.tickAtZ(mid, this.shot.from));
      const end = Math.max(from + 900, this.tickAtZ(mid, this.shot.to));
      this.reel = { from, to: Math.min(from + 1440, Math.max(from + 600, end - 600)), end, staged: true };
      this.attract.tick = from;
    }
    const STEP = 6;
    const samples = Math.floor((this.reel.to - this.reel.from) / STEP);
    // The duel score of each rider as hero at each sample: 1 for a grounded mate half a length to two
    // lengths ahead and a lane or so aside (it reads as a rival at about two thirds of the hero's size,
    // where level with it, from the camera behind, it read as a companion and further back as a
    // bystander), less when abreast, further out or closer in, plus a little for each of up to two
    // more riders racing ahead down the corridor (a second, smaller ghost turns a duel into a race).
    const q = new Float32Array(n * samples);
    const poses = tracks.map(() => emptyPose());
    for (let k = 0; k < samples; k++) {
      const tick = this.reel.from + k * STEP;
      for (let i = 0; i < n; i++) if (!this.ghosts.pose(tracks[i], tick, poses[i])) poses[i].done = true;
      for (let i = 0; i < n; i++) {
        const h = poses[i];
        if (h.done || !h.grounded) continue;
        let best = 0;
        let pack = 0;
        for (let j = 0; j < n; j++) {
          const m = poses[j];
          if (j === i || m.done) continue;
          const dx = m.x - h.x;
          const dz = m.z - h.z;
          const d = Math.hypot(dx, dz);
          const along = dx * Math.sin(h.heading) + dz * Math.cos(h.heading);
          if (d >= 5 && d <= 18 && along > 3 && Math.abs(dx * Math.cos(h.heading) - dz * Math.sin(h.heading)) < 8) pack++;
          if (!m.grounded) continue;
          // (+ on the hero's right, toward the open sky beside the hero on the desktop title.)
          const side = dx * Math.cos(h.heading) - dz * Math.sin(h.heading);
          const lat = Math.abs(side);
          // Best: 2 to 3 m off the hero's shoulder at nearly the same depth, so the ghost is about the
          // hero's size, wisp and all (half a length or more ahead it read as a small mint figure at
          // the edge of the frame); then a little further ahead, or closer in.
          const lane = lat >= 1.0 && lat <= 3.6;
          const shoulder = lat >= 1.7 && lat <= 3.3;
          const s =
            (shoulder && along >= -0.4 && along <= 1.2 ? 1 : lane && along >= -0.5 && along <= 2.6 ? 0.72 : d >= 2.2 && d <= 6.5 ? 0.42 : d >= 1.6 && d < 2.2 ? 0.25 : 0) *
            (along >= -0.5 ? 1 : 0.15) *
            (side > 0 ? 1 : 0.88);
          if (s > best) best = s;
        }
        q[i * samples + k] = best > 0 ? best + 0.3 * Math.min(2, pack) : 0;
      }
    }
    // The best 5 s stretch, weighted toward its first seconds (what a first glance at the title sees).
    const W = Math.floor(300 / STEP);
    let bestSum = 0;
    let hero = -1;
    let start = this.reel.from;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k + W <= samples; k++) {
        let sum = 0;
        for (let j = 0; j < W; j++) sum += q[i * samples + k + j] * (j < W * 0.6 ? 1 : 0.6);
        if (sum > bestSum + 1e-6) {
          bestSum = sum;
          hero = i;
          start = this.reel.from + k * STEP;
        }
      }
    }
    let heroId: number;
    if (hero >= 0 && bestSum > W * 0.35) {
      // Half a second of lead-in, so the pair is already together when the first frame settles.
      this.attract.tick = Math.max(this.reel.from, start - 30);
      heroId = tracks[hero].entry.id;
    } else {
      this.attract.tick = this.reel.from;
      const ranked: { id: number; z: number }[] = [];
      for (const t of tracks) {
        this.ghosts.pose(t, 600, p);
        if (!p.done) ranked.push({ id: t.entry.id, z: p.z });
      }
      if (!ranked.length) return tracks[0].entry.id;
      ranked.sort((a, b) => b.z - a.z);
      // A leader already out of sight is no race to show: then the leader is the hero.
      heroId = ranked.length > 1 && ranked[0].z - ranked[1].z < 40 ? ranked[1].id : ranked[0].id;
    }
    const duel = this.pickReelMate(heroId);
    return duel >= 0 ? duel : heroId;
  }

  /** The title reel's duel, made certain: one ghost rides at the hero's shoulder, 2 to 3 m to one
   *  side and level with it (half a metre ahead), at nearly its size with its wisp in the frame. In
   *  their natural timing most fields never ride abreast (a mate 5 m ahead read as a small mint figure
   *  at the edge of the frame), and recorded lines rarely sit more than a metre or so apart. So the
   *  partner is replayed off its own clock, at whatever moment of its run keeps it level with the hero,
   *  and eased across to reelMate.lat metres off the hero's line wherever that spot is clear of every
   *  hazard and inside the corridor (it rejoins its own line where it is not, so it never rides
   *  through a tree). The pair and side chosen are the ones, among the opening stretches every 3 s
   *  and every hero and mate, that stay clear (and need the least shift) for most of 5 s; the hero's
   *  right, toward the open sky beside it on the desktop title, scores a little higher. Returns the
   *  hero and sets the reel's start, or -1 to keep the natural pick. Deterministic per mountain. */
  private pickReelMate(natural: number): number {
    reelMate.id = -1;
    reelMate.off = NaN;
    reelSpacing();
    const tracks = this.ghosts.tracks;
    const h = emptyPose();
    const m = emptyPose();
    // 8 s at 0.27 s steps: the duel should outlast a first look at the title.
    const SAMPLES = 30;
    const EVERY = 16;
    let best = SAMPLES * 0.45;
    let heroId = -1;
    let start = this.reel.from;
    // The natural pick's opening first, then the stretches every 4 s through the first 25 s.
    const starts = [this.attract.tick];
    for (let s = this.reel.from; s <= this.reel.to - SAMPLES * EVERY; s += 240) starts.push(s);
    for (const from of starts) {
      for (const ht of tracks) {
        for (const mt of tracks) {
          if (mt === ht) continue;
          for (const sign of [1, -1]) {
            let sum = 0;
            let mTick = -1;
            for (let j = 0; j < SAMPLES; j++) {
              const tick = from + j * EVERY;
              if (!this.ghosts.pose(ht, tick, h) || h.done) continue;
              // (Each step searches on from the last: the partner's clock never runs backward.)
              mTick = mTick < 0 ? this.tickAtZ(mt, h.z + reelMate.lead) : this.tickAtZ(mt, h.z + reelMate.lead, mTick, mTick + 160, 12);
              if (!h.grounded || !this.ghosts.pose(mt, mTick, m) || m.done || !m.grounded) continue;
              // The opening five seconds (the first look at the title) keep a hazard out from behind the hero.
              if (j < 18 && this.reelBackdrop(h)) {
                sum -= 1;
                continue;
              }
              const off = this.reelOffset(h, m, sign);
              if (!this.reelClear(m.x + off, m.z)) continue;
              sum += (1 - 0.25 * Math.abs(off) / reelMate.lat) * (sign > 0 ? 1 : 0.85) * (j < SAMPLES * 0.6 ? 1 : 0.7) * (ht.entry.id === natural ? 1.1 : 1);
            }
            if (sum > best + 1e-6) {
              best = sum;
              heroId = ht.entry.id;
              reelMate.id = mt.entry.id;
              reelMate.side = sign;
              start = from;
            }
          }
        }
      }
    }
    if (heroId >= 0) this.attract.tick = start;
    return heroId;
  }

  /** How far across (sim x) the reel's partner `m` moves to ride reelMate.lat metres to `sign` of hero `h`
   *  (across the hero's heading), at most a little more than that. */
  private reelOffset(h: GhostPose, m: GhostPose, sign: number): number {
    const lat = (m.x - h.x) * Math.cos(h.heading) - (m.z - h.z) * Math.sin(h.heading);
    const k = reelMate.lat;
    return Math.max(-k - 0.4, Math.min(k + 0.4, sign * k - lat));
  }

  /** Whether a hazard or a kicker lies on the hero's line 2.5 to 10 m ahead, where the title's low
   *  lens sees it right behind the hero's shoulders: a kicker's dark face there merged with the navy
   *  coat into one slab. */
  private reelBackdrop(h: GhostPose): boolean {
    const c = this.world.course;
    const sn = Math.sin(h.heading);
    const cs = Math.cos(h.heading);
    const behind = (x: number, z: number, r: number) => {
      const dx = x - h.x;
      const dz = z - h.z;
      const along = dx * sn + dz * cs;
      return along > 2.5 && along < 10 && Math.abs(dx * cs - dz * sn) < r + 1.2;
    };
    const i = Math.floor(h.z / 64);
    for (let k = i; k <= i + 1; k++) {
      for (const o of c.chunk(k).obstacles) {
        // (A log is a segment: its ends and middle.)
        if (behind(o.x, o.z, o.r) || behind(o.x2, o.z2, o.r) || behind((o.x + o.x2) / 2, (o.z + o.z2) / 2, o.r)) return true;
      }
      for (const r of c.zones(k).ramps) if (behind(r.x, r.z + r.len, r.w / 2) || behind(r.x, r.z, r.w / 2)) return true;
    }
    return false;
  }

  /** Whether a rider at sim (x, z) is inside the corridor and clear of every hazard by a body's width. */
  private reelClear(x: number, z: number): boolean {
    const c = this.world.course;
    if (Math.abs(x - c.centerX(z)) > c.halfWidth(z) - 0.8) return false;
    // (64 m: the course chunk length, CHUNK_LEN.)
    const i = Math.floor(z / 64);
    for (let k = i - 1; k <= i + 1; k++) {
      if (k < 0) continue;
      for (const o of c.chunk(k).obstacles) {
        const dx = o.x - x;
        const dz = o.z - z;
        if (dx * dx + dz * dz < (o.r + 0.85) * (o.r + 0.85)) return false;
      }
    }
    return true;
  }

  /** The tick at which a ghost's replay reaches course progress `z` (its z never falls), by bisection. */
  private tickAtZ(t: GhostManager['tracks'][number], z: number, lo = 0, hi = 60 * 60 * 6, steps = 20): number {
    const p = this.reelTmp;
    for (let k = 0; k < steps; k++) {
      const mid = (lo + hi) / 2;
      if (this.ghosts.pose(t, mid, p) && !p.done && p.z < z) lo = mid;
      else hi = mid;
    }
    return lo;
  }

  private reelTmp = emptyPose();
  private reelHero = emptyPose();
  /** The title reel has cut back to its start: the lens cuts with it on the first frame that has its hero. */
  private reelLensCut = false;

  private frameTitle(dt: number): void {
    // Picking the hero also sets where the reel starts.
    if (this.attract.focus < 0) {
      this.attract.focus = this.pickAttractHero();
      // (A hero picked moves the reel to its moment, a jump of up to 2 km on the title's first pick, when the reel takes
      // its shot: the lens cuts with it, as at a loop's cut. Round 9, the feelui lane: eased, Gullhaven's title showed the
      // course with no rider for a second soon after it opened.)
      if (this.attract.focus >= 0) this.reelLensCut = true;
    }
    this.attract.tick += dt * 60;
    const tick = this.attract.tick;
    this.ghostPoses.clear();
    let focus: GhostPose | null = null;
    let focusId = -1;
    let allDone = this.ghosts.tracks.length > 0;
    // The duel partner rides level with the hero (pickReelMate): the moment of its own run that puts
    // it reelMate.lead metres ahead, so it keeps the hero's pace, eased across to reelMate.lat metres off the
    // hero's line where that is clear; after the hero's run it rides on alone, on its own line.
    let mateTick = -1;
    const hp = this.reelHero;
    let heroLive = false;
    if (reelMate.id >= 0) {
      const ht = this.ghosts.tracks.find((t) => t.entry.id === this.attract.focus);
      const mt = this.ghosts.tracks.find((t) => t.entry.id === reelMate.id);
      heroLive = !!ht && this.ghosts.pose(ht, tick, hp) && !hp.done;
      mateTick = mt && heroLive ? this.tickAtZ(mt, hp.z + reelMate.lead) : reelMate.tick + dt * 60;
      reelMate.tick = mateTick;
    }
    for (const t of this.ghosts.tracks) {
      const p = this.pooledPose(t.entry.id);
      const mate = t.entry.id === reelMate.id && mateTick >= 0;
      if (this.ghosts.pose(t, mate ? mateTick : tick, p)) {
        if (mate) {
          // Where its spot at the hero's shoulder is blocked it holds its current offset if that is clear,
          // else rejoins its own line.
          const want = this.reelOffset(hp, p, reelMate.side);
          const off = !heroLive || p.done ? 0 : this.reelClear(p.x + want, p.z) ? want : !Number.isNaN(reelMate.off) && this.reelClear(p.x + reelMate.off, p.z) ? reelMate.off : 0;
          reelMate.off = dt === 0 || Number.isNaN(reelMate.off) ? off : reelMate.off + (off - reelMate.off) * (1 - Math.exp(-dt * 2.5));
          // Across the slope, at the same height over the snow.
          const c = this.world.course;
          p.y += c.ground(p.x + reelMate.off, p.z) - c.ground(p.x, p.z);
          p.x += reelMate.off;
        }
        this.ghostPoses.set(t.entry.id, p);
        if (!p.done) {
          allDone = false;
          const hero = focusId === this.attract.focus;
          if (!focus || (!hero && (t.entry.id === this.attract.focus || p.z > focus.z))) {
            focus = p;
            focusId = t.entry.id;
          }
        }
      } else {
        this.ghostPoses.set(t.entry.id, null);
        allDone = false;
      }
    }
    const cut = allDone || tick > this.reel.end || (this.reel.staged && focus !== null && focus.z > this.shot.to);
    if (cut) {
      // (A soft dip over the cut, so the loop reads as an edit and not as a jump.)
      this.ui.titleCut();
      this.ghosts.resetRace();
      this.world.ghosts.resetRun();
      this.world.trail.clear();
      // The next frame picks again, back to the same opening moment.
      this.attract.tick = this.reel.from;
      this.attract.focus = -1;
      // (And the lens cuts with it, on the first frame that has its hero. Round 9, the feelui lane: eased back, it
      // glided down the course for about half a second with no rider in the picture, 260 m on Gullhaven's short loop.)
      this.reelLensCut = true;
    }
    const snap = this.view;
    if (focus) {
      // The hero is shown in full colour; the rest stay ghosts.
      this.ghostPoses.set(focusId, null);
      snap.x = focus.x;
      snap.y = focus.y;
      snap.z = focus.z;
      snap.heading = focus.heading;
      snap.airYaw = focus.airYaw;
      snap.airPitch = focus.airPitch;
      snap.lean = focus.lean;
      snap.speed = focus.speed;
      snap.vx = Math.sin(focus.heading) * focus.speed;
      snap.vz = Math.cos(focus.heading) * focus.speed;
      snap.vy = 0;
      snap.carve = focus.carve;
      snap.grounded = focus.grounded;
      snap.drifting = focus.drifting;
    } else {
      snap.z = Math.max(2, this.shot.from) + this.time * 0.5;
      snap.x = this.world.course.safeX(snap.z);
      snap.y = this.world.course.ground(snap.x, snap.z);
      snap.speed = 0;
    }
    snap.crashed = false;
    // The colour script's time for this shot (the run takes the light back when it starts).
    // (A new save's title is lit as its first race opens, in the last of the gold: at that race's pace the reel's own place,
    // 3,640 m down, was full night. DECISIONS 526.)
    this.world.journeyAt = this.shot.light ?? (this.shortNow() ? FIRST_TITLE_LIGHT : snap.z);
    // (The loop's first frame with its hero: the ground there made fresh and the lens put on the hero, as the run's reel
    // cuts, under the title's dip.)
    if (this.reelLensCut && !cut && focus) {
      this.reelLensCut = false;
      this.world.reelCut(snap);
    }
    this.world.frame({
      mode: 'title',
      snap,
      dt,
      time: this.time,
      events: [],
      collected: new Set(),
      destroyed: new Set(),
      sim: null,
      airTicks: 0,
      ghostPoses: this.ghostPoses,
      playerVisible: focus !== null,
      // (The title's panels: its one ghost tag keeps off them.)
      occluders: this.ui.occluders(),
    });
  }

  private frameRun(dt: number): void {
    const run = this.run;
    if (!run || !this.loop) return;
    // (Round 11, the smooth4 lane: the HUD comes up on the run's first picture, and this frame writes it, updateHud.)
    if (this.hudDue !== null) {
      this.ui.showHud(this.hudDue);
      this.hudDue = null;
    }
    // (Photo mode holds the run, and the results' scene, exactly where they stood.)
    this.stepCount(dt);
    const frozen = this.paused || this.adPlaying || this.photo !== null || this.countIn > 0 || this.ui.modal && this.phase === 'run';
    let alpha = 1;
    // Hit-stop and slow motion are the director's time scale. Only the real-time feed into the fixed
    // loop is scaled, so the simulation itself stays tick-exact.
    const time = this.director.time;
    time.step(frozen ? 0 : dt);
    // (Over the line the sim ticks on: the coast through the square is riding, not a held crash.)
    // (And on under the results, which come up over it: beats.ts FINISH_RESULTS_MS.)
    const riding = this.phase === 'run' || this.phase === 'finished' || (this.phase === 'results' && run.sim.finished && !this.homeRide && run.sim.s.speed > 0.05);
    if (!frozen && riding) alpha = this.loop.advance(dt * time.feed);
    lerpSnap(run.prev, run.cur, alpha, this.view);
    const sim = run.sim;
    // Render time runs at the director's render scale: a held frame also holds the shader bobs.
    // (Counting in, the picture lives: the lens settles behind you at the line, the snow falls, and only the race waits.)
    const renderDt = frozen && this.countIn <= 0 ? 0 : dt * time.render;
    this.renderTime += renderDt;
    // Ghosts keep riding past you while you tumble and read the results, on the scaled clock, so the
    // pack slows and holds with the crash beat and never jumps.
    if (!riding) this.crashTicks += renderDt * 60;
    // (Round 12, b1: over the line every ghost is posed on the finish's eased clock, the sled's coast's, so a rider just
    // behind crosses behind you in the picture as it did in the race. timescale.ts FinishClock.)
    const tick = sim.finished ? this.director.finish.step(riding ? sim.tick - 1 + alpha : sim.tick + this.crashTicks, renderDt, reduced()) : riding ? sim.tick - 1 + alpha : sim.tick + this.crashTicks;

    // (Still riding, said to the session log now and then: a tab that vanishes says when.)
    if (this.phase === 'run' && !this.paused && performance.now() - this.logAt > LOG_EVERY_MS) {
      this.logAt = performance.now();
      this.log.still(sim.distance);
    }

    // Ghost poses and race events.
    const last = sim.course.stages[sim.endStage];
    this.ghosts.leftAlone = leftAlone(sim.idleTicks);
    this.ghosts.pace(tick, sim.s.z, this.phase === 'run' && !sim.finished && !sim.s.crashed, sim.lineZ, this.short ? SHORT_OPEN_M : last.z1 - last.z0);
    this.relayHere(sim);
    this.ghostPoses.clear();
    for (const t of this.ghosts.tracks) {
      const p = this.pooledPose(t.entry.id);
      const on = this.ghosts.pose(t, tick, p);
      // (Every run starts from one spot, where a ghost is hidden inside you. A friend's stands beside you at the line and
      // is on its own way three seconds in: the picture alone, never the race.)
      if (on && t.entry.kind === 'friend' && tick < BESIDE_TICKS) p.x += ((window.innerHeight > window.innerWidth ? BESIDE_TALL_M : BESIDE_M) / 2) * (1 + Math.cos((Math.PI * Math.max(0, tick)) / BESIDE_TICKS));
      this.ghostPoses.set(t.entry.id, on ? p : null);
    }
    const race: readonly RaceEvent[] = this.phase === 'run' ? this.ghosts.race(sim.tick, sim.s.z) : NO_RACE;
    for (const ev of race) this.onRace(ev);

    const drained = run.drain();
    const rivals = run.drainRivals();
    const events = drained.map((p) => p.e);
    for (const e of events) {
      if (e.type === 'skyGate') this.gatesThisRun.push(e.id);
      // A ward cracks the lantern open with a beat of slow motion (round 6), on both channels: the sim's feed and the
      // picture slow together under the hands. (Round 12 tried a shorter one, and one on the picture's clock only; the
      // owner kept this one: DECISIONS 493.)
      else if (e.type === 'ward') time.curve(WARD_CURVE, 'both');
    }
    // (Round 11, the main lane at qa's merge, DECISIONS 444: ticks in the air, not frames. Every reader takes it as ticks
    // (airTicks / 60 s), so at 144 and 165 Hz a flight read 2.4 and 2.75 times as long: every hop rang, the lens swung out
    // on small jumps and the set piece's landing lesson spent its showings on hops. At 60 Hz, a tick a frame, the same.)
    this.airTicks = airTicksAfter(this.airTicks, sim.s.grounded, sim.tick - this.airTickAt);
    this.airTickAt = sim.tick;
    // Standings once per frame: the world's rival, the HUD pill and the hints all read these. After the
    // crash they run on the poses' clock, so the place steps down as the pack rides past the wreck and
    // agrees with the rival pill (the race itself stays over: no race events, no status changes).
    // Over the line your place is settled: only a ghost already over it leads you, wherever it stopped.
    const st = this.ghosts.standings(this.phase === 'run' ? sim.tick : tick, sim.s.z);
    if (sim.finished) Object.assign(st, placeAtFinish(this.ghosts.tracks, sim.s.finishTick));
    this.frameStandings = st;

    // (Round 11, first2: the run's start held for its first gate.)
    if (this.startHold) this.liftStart(sim);
    // (DECISIONS 525: a blizzard's bolts are the world's to draw, by the run's clock; their thunder comes from here.)
    if (this.phase === 'run' && !sim.finished && sim.config.chaos.mood === Mood.Blizzard) {
      const bolt = boltAt(sim.config.chaos.seed, sim.tick / TICK_RATE - THUNDER_S);
      if (bolt.n > this.thunder) this.audio.ui('thunder');
      this.thunder = bolt.n;
    }
    if (this.weather && (sim.tick >= WEATHER_TICKS || sim.s.crashed || sim.finished)) {
      const say = this.weather;
      this.weather = null;
      if (!sim.s.crashed && !sim.finished && this.phase === 'run') say();
    }
    // The frame's named moments: the race's first, then the sim events' in order.
    const out = this.director.step({
      phase: this.phase === 'run' ? 'run' : sim.finished ? 'finished' : 'crashed',
      dt: frozen ? 0 : dt,
      sim,
      events: drained,
      rivals,
      race,
      tracks: this.ghosts.tracks,
      tuck: this.ghosts.tuck?.k ?? 0,
      poses: this.ghostPoses,
      // The rider as rendered, on the poses' render tick: the pill's gap no longer flickers.
      riderZ: this.view.z,
      standings: st,
      passedThisRun: this.passedThisRun.size,
      settledPassed: this.settlement?.passed ?? 0,
      timeToLand: this.world.landing?.timeToLand ?? Infinity,
      airTicks: this.airTicks,
      reduced: reduced(),
    });
    // Beats never touch the sim: their gifts go to passBonus (so live state matches replays). The
    // director already capped the extras (EXTRA_GIFTS_CAP), so each beat's gifts are what it pays.
    // (Round 12, R1: each race to the pillars, from the rules' own events, so one the run never said still counts.)
    for (const { e } of this.director.rivalEvents) {
      if (e.type !== 'showdown' || e.phase === 'start') continue;
      const t = this.ghosts.tracks[e.rival];
      // (Your own best's race keeps its kind: Details says it in its own words, r1 n58.)
      if (t) this.ridden.races.push({ name: t.entry.name, won: e.phase === 'won', ...(t.entry.kind === 'you' ? { best: true } : {}) });
    }
    for (const b of out.beats) {
      // (Round 12, R1: a graveyard survived, kept for Details whether or not the run said it.)
      if (b.type === 'graveyard' && !this.ridden.survived.includes(b.name)) this.ridden.survived.push(b.name);
      // (And each event's end, "Outran the avalanche · +2,000 points", which the Voice may drop to Details: r1, n15.)
      if (b.type === 'finale') {
        const event = eventWords(eventInfo(b.event).key).name;
        const line = b.sub ? trR('results.verdict.join', { a: b.text, b: b.sub }) : b.text;
        if (!this.ridden.finales.some((f) => f.event === event && f.line === line)) this.ridden.finales.push({ event, line });
      }
      // (And the run's legend as it came up, the beat its card says (beatsui.ts), so one the Voice drops to Details is
      // there: q1 routes a legend to Details. r1, the recheck's n21.)
      if (b.type === 'legend' && b.phase === 'warn' && b.name && !this.ridden.legends.some((l) => l.name === b.name)) this.ridden.legends.push({ name: b.name, line: b.line });
      switch (b.type) {
        case 'pass':
        case 'duel':
        case 'finale':
        case 'graveyard':
          this.passBonus += b.gifts;
          break;
        case 'grudgeSettled':
          // The grudge's premium, paid once at the settle (less what its passes already paid).
          this.passBonus += b.paid;
          this.grudgeBeaten = true;
          this.platform.happytime();
          break;
        case 'crash':
          this.lostCombo = b.stake;
          break;
        // Round 11 (clear3): the save's first fall teaches the fall limit as its count is said. (A free one too, its count
        // whole: run 1's one fall was a free one, and run 2's arches named the limit no card had said.)
        case 'tumble':
          // (Not under Second Wind, whose falls cost nothing: the card would say a limit the charm has lifted.)
          if (b.phase === 'end' && b.unlimited !== true) this.teach.first('falls', this.save.data.hints, this.ui, Math.max(0, b.left));
          break;
        // Round 11 (teach1): the save's first ward and first combo paid are cards (the beat router then says no line).
        case 'callout':
          // (Round 12, r1, n57: Details' "Saved by the lantern" counts the director's own lantern saves: a hit a charm took
          // with no cell spent is the charm's, as the run said it.)
          if (b.source === 'ward') {
            this.ridden.saves++;
            this.teach.first('ward', this.save.data.hints, this.ui);
          }
          break;
        case 'bank':
          // (A combo is never said since DECISIONS 511: its moves fill the lantern, and the lantern shows it.)
          break;
        case 'passedBy':
          // (A ghost riding past your wreck pays nothing: the results wait a moment for its flash, and
          // the crash line names it.)
          if (b.wreck) {
            this.lastWreckAt = performance.now();
            this.wreckShown.push(b.ghost.id);
          }
          break;
        default:
          break;
      }
    }
    const lost = this.badPlace;
    if (lost && !lost.said && this.phase === 'run' && sim.s.z > lost.from - LOST_HERE_M) {
      lost.said = true;
      out.beats.push({ type: 'lostHere', tick: sim.tick, lost: lost.lost });
    }
    this.ui.beats(out.beats);
    // (Round 12, q1: the Voice settles once a frame, on the run's clock: this frame's lines and cards and last frame's
    // states, weighed together by rank, game/voice.ts. At a wreck the sim stands, and the wall's time runs it, the results
    // opening at wall times; on the results nothing does, so a revive goes on from where it stood.)
    this.voiceAt = voiceClock(this.voiceAt, sim.tick, this.voiceTick, riding, frozen ? 0 : dt * 1000, this.phase === 'crashed');
    this.voiceTick = sim.tick;
    voice.frame(this.voiceAt);
    // Before this frame's raw sounds, so streak and whisker data are known when they play.
    this.audio.beats(out.beats);
    this.rumble.beats(out.beats);
    for (const e of events) {
      this.audio.simEvent(e);
      this.rumble.simEvent(e);
      this.onSimEvent(e);
    }
    // (Round 11, teach1: charge seen reaching the lantern, the combo's share, the tips' moments.)
    if (this.phase === 'run') this.teach.frame(frozen ? 0 : dt, events, sim, this.save.data.hints, this.ui);

    // Round 8 (the photo lane): the album's frames, before the picture is drawn.
    this.stepShots(events, frozen ? 0 : dt, sim);
    // (Round 11, the smooth1 lane: the next run's mountain set ahead of it, prepareCourse: the picture holds, and the world
    // makes that run's start meanwhile.)
    if (this.world.course !== sim.course) return this.world.prepareAhead();
    this.world.frame({
      mode: this.phase === 'results' ? 'results' : 'run',
      labels: this.phase !== 'results',
      snap: this.view,
      dt: renderDt,
      time: this.renderTime,
      events,
      collected: sim.collected,
      destroyed: sim.destroyed,
      sim,
      airTicks: this.airTicks,
      ghostPoses: this.ghostPoses,
      carried: this.phase === 'run' ? this.ghosts.carried : null,
      tuck: this.ghosts.tuck,
      playerVisible: true,
      occluders: this.ui.occluders(),
      // Where the HUD hung the avalanche mirror (top-centre, over its danger meter); null with no chase.
      mirror: this.ui.mirrorRect(),
      // (Round 12, q5: the results' words, for the finish shot to keep the rider's head under them.)
      words: this.phase === 'results' ? this.ui.resultsWords() : null,
      // The ghost the rival pill names.
      rival: this.phase === 'run' ? out.rival : null,
      // At the head of the field on this frame: the town saves its biggest shells for a rider who is winning.
      lead: st.rank <= 1,
      beats: out.beats,
      feel: out.feel,
    });
    this.ui.setRiderScreen(this.world.riderScreen.x, this.world.riderScreen.y);
    this.ui.touchVisual(this.input.visual, this.input.mode === 'touch' && this.phase === 'run');

    if (riding || this.phase === 'crashed') {
      const c = sim.combo;
      const av = sim.dyn.avalanche;
      const rv = out.next;
      const rt = rv ? this.ghosts.tracks.find((t) => t.entry.id === rv.id) : undefined;
      const hm = out.hud;
      // (gap: the director's held number, director.ts out.next.)
      const next: HudModel['nextGhost'] = rv && rt && this.phase !== 'finished' ? { name: rt.entry.name, kind: rt.entry.kind, gap: rv.gap, secs: rv.s, duel: hm.duel && out.rival?.id === rv.id } : null;
      this.ui.updateHud({
        score: sim.score,
        distance: sim.distance,
        clock: (sim.finished ? sim.s.finishTick : sim.tick) / 60,
        stage: { index: Math.min(sim.stageTicks.length, sim.endStage), of: sim.endStage + 1, progress: Math.min(1, sim.distance / sim.lineZ), words: this.trialRun ? this.trialStage(sim) : undefined },
        course: this.courseStrip(sim),
        // Get-ups: shown from the run's first fall (a free one too: it shows the three you have), with how far
        // the next has come back.
        wipeouts: sim.s.getUps < GET_UPS || this.tumbles > 0 ? { left: sim.s.getUps, of: GET_UPS, back: sim.s.getUps < GET_UPS ? Math.min(1, Math.max(0, (sim.s.z - sim.s.getUpZ) / GET_UP_BACK_M)) : 0 } : null,
        gifts: runPay(sim) + this.passBonus,
        lantern: { charge: sim.s.lantern, cells: sim.cells, dashing: sim.s.dash > 0, wards: sim.stats.wards, dashes: sim.stats.dashes, sig: lanternSignals(sim, sim.s.drafting), power: this.powerNow(sim) },
        combo: { active: c.active, pending: c.pending, mult: c.multiplier, chain: c.chain, timer: c.window > 0 ? c.timer / c.window : 0, stake: hm.stake, fuse: hm.fuse, pace: hm.pace, charge: this.teach.comboCharge(sim) },
        speed: sim.s.speed,
        nextGhost: next,
        // 'of N' is the whole field from the first ghost ready on (the pill shows from there), not the
        // count of tracks ready so far: those come ready over several seconds ("1st of 2", "of 4"...).
        place: { rank: st.rank, of: st.of > 1 ? Math.max(st.of, this.ghosts.fieldSize) : st.of },
        draft: sim.s.drafting ? sim.s.draftCharge : 0,
        driftTier: sim.s.drifting ? sim.s.driftTier : 0,
        danger: av.phase === 2 && !sim.finished ? { kind: 'avalanche', gap: sim.s.z - av.z } : null,
        mood: this.chaos.mood,
        bestIn: hm.bestIn,
        countdown: hm.countdown,
      });
      const danger = sim.finished ? 0 : av.phase === 2 ? Math.max(0, 1 - (sim.s.z - av.z) / 60) : sim.dyn.yeti.phase === 2 ? 0.5 : 0;
      const a = out.audio;
      const frame: AudioFrame = {
        speed: sim.s.speed,
        grounded: sim.s.grounded,
        carve: sim.s.carve,
        drifting: sim.s.drifting,
        slip: sim.s.slip,
        onIce: sim.s.onIce,
        wall: sim.onBig ? 0.15 + 0.85 * sim.wallStore : 0,
        boostGlow: sim.s.boostGlow,
        drafting: sim.s.drafting,
        comboChain: c.chain,
        comboMult: c.multiplier,
        intensity: intensity({
          speed: sim.s.speed,
          drafting: a.drafting,
          mult: c.multiplier,
          skillChain: a.skillChain,
          earnedFlow: a.earnedFlow,
          raceNear: a.race > 0,
          danger,
          eventRolled: this.chaos.event !== ChaosEvent.None,
          lift: a.lift,
          runTime: sim.tick / 60,
          countIn: a.countIn,
        }),
        danger,
        crashed: sim.s.crashed,
        flow: a.flow,
        driftCharge: a.driftCharge,
        skillMult: a.skillMult,
        race: a.race,
        duel: a.duel,
        shoulder: a.shoulder,
        fuse: a.fuse,
        streak: a.streak,
        countIn: a.countIn,
        choir: a.choir,
        world: this.world.listenSources(sim.s.z),
        x: sim.s.x,
        z: sim.s.z,
        height: sim.s.y - this.world.course.ground(sim.s.x, sim.s.z),
        ...(this.short ? { endStage: sim.endStage } : {}),
      };
      // An overlook opening a bank to the valley: the wind blows wide and the band lifts.
      this.audio.openness(this.world.overlooks.openness(sim.s.z));
      this.audio.update(frame, frozen ? 0 : dt);
      if (this.phase === 'run') this.updateHints(dt);
      // (Round 11, clear5: the arches' tags win inside 60 m of a gate, whether tips are on or off.)
      if (this.phase === 'run') this.archAhead(sim);
    }
    // The results waited for the pack past the wreck: they come once it has gone by, or at the cap.
    if (this.packHold && this.phase === 'crashed' && (!this.packWaits() || performance.now() - this.crashTime >= CRASH_PACK_MAX_MS)) this.showResults();
  }

  /** Race bookkeeping only: what the director names, sounds and pays travels in its beats. (The
   *  'Beat your grudge ghost' mission counts the grudgeSettled beat, as the settlement does.) */
  private onRace(ev: RaceEvent): void {
    if (ev.type !== 'pass' || !ev.first) return;
    this.passedThisRun.add(ev.track.entry.id);
  }

  /** Metres to the nearest rider ahead with a power-up to take, while none is held; Infinity with none. */
  private carrierIn(sim: Sim): number {
    let near = Infinity;
    if (sim.held < 0) for (const t of this.ghosts.tracks) if (t.ready && t.power >= 0) {
      const d = this.ghosts.zAt(t, sim.tick) - sim.s.z;
      if (d > 0 && d < near) near = d;
    }
    return near;
  }

  /** What the lantern wears: the power-up it holds, or the one running (Sim.held, Sim.firing). */
  private powerNow(sim: Sim): { id: number; name: string; left: number; held: boolean } | null {
    const f = sim.held >= 0 ? { id: sim.held, left: 1 } : sim.firing;
    return f ? { id: f.id, name: charmName(CHARMS[f.id].key), left: f.left, held: sim.held >= 0 } : null;
  }

  /** The stage lines this run has had its relay at (ghosts.ts relay): as each is crossed with nobody near, a rider joins. */
  private relayed = 0;

  private relayHere(sim: Sim): void {
    const n = sim.stageTicks.length;
    if (n < this.relayed) this.relayed = 0;
    if (n === this.relayed) return;
    this.relayed = n;
    if (this.phase !== 'run' || sim.finished || sim.s.crashed || this.short) return;
    const st = sim.course.stages[n - 1];
    const s = (sim.stageTicks[n - 1] - (sim.stageTicks[n - 2] ?? 0)) / 60;
    this.ghosts.relay(sim.tick, sim.s.z, sim.s.speed, s, st.z1 - st.z0, sim.lineZ);
  }

  /** A sim event's game logic: the crash, onboarding, the event telegraph and the revive cut. */
  private onSimEvent(e: SimEvent): void {
    switch (e.type) {
      case 'land':
        if (e.quality === 'perfect') this.markHint('stomp');
        if (e.quality !== 'sketchy' && e.halfTurns >= 2) this.markHint('spin');
        if (e.quality !== 'sketchy' && e.flips >= 1) {
          this.markHint('flip');
          this.markHint('flipSpin');
        }
        break;
      case 'drift':
        if (e.phase === 'release') this.markHint('drift');
        break;
      case 'takeoff':
        // (A big wall's launch is the wall's own: the flat's jump is still to be named.)
        if (e.kind === 'pop' && !this.run?.sim.offWall) this.markHint('pop');
        // Holding the button through a kicker's lip wastes its pop: taught on the next approach.
        if (e.kind === 'lip' && this.run) this.heldLip = this.run.sim.s.action;
        break;
      case 'style':
        if (e.kind === 'boostPop') {
          this.markHint('boostPop');
          this.heldLip = false;
        }
        // (A long wall ride pays every 36 ticks: one ride, however long.)
        if (e.kind === 'wallRide' && this.run) {
          if (this.run.sim.tick - this.lastWallTick > 40) this.wallRides++;
          this.lastWallTick = this.run.sim.tick;
        }
        // (Round 8: every named trick lands as a style event carrying its id, tricks.ts TRICKS.)
        if (typeof e.trick === 'number' && e.trick > 0) {
          const key = TRICKS[e.trick]?.key ?? String(e.trick);
          this.spineFacts.tricks.push({ key, fresh: !this.spineFacts.tricks.some((t) => t.key === key) });
        }
        break;
      case 'wall':
        // (22 December 2026: a wall that paid is the wall's lesson done.)
        if (e.phase === 'drop' || e.phase === 'launch') this.markHint('wall');
        break;
      case 'power':
        if (e.phase === 'caught') {
          this.spineFacts.charms.push(CHARMS[e.id]?.key ?? String(e.id));
          this.markHint('charm');
        }
        break;
      case 'charm':
        if (e.id >= 0) this.spineFacts.charms.push(CHARMS[e.id]?.key ?? String(e.id));
        // (Round 11, teach1: a charm taken from run 2 on is the gate's tip done.)
        if (e.id >= 0 && this.save.data.runs >= 1) this.markHint('charm');
        break;
      case 'lantern':
        // (Round 11, teach1: the save's first lit cell, "Lantern lit / Gold lights fill it".)
        if (e.phase === 'lit') this.teach.first('lantern', this.save.data.hints, this.ui);
        break;
      case 'synergy':
        this.spineFacts.synergies.push(SYNERGY_KEYS[e.id] ?? String(e.id));
        break;
      case 'rival':
        // (A showdown won is a token the sim applies; one lost raises nothing in the sim.)
        if (e.kind === 'showdown') this.spineFacts.showdownsWon++;
        break;
      case 'moment':
        if ((e.phase === 'won' || e.phase === 'lost') && this.run) {
          const p = this.run.sim.plays.find((q) => q.index === e.index);
          this.spineFacts.moments.push({ key: p?.key ?? String(e.index), variant: p?.variant ?? 0, won: e.phase === 'won' });
          // (Round 12, R1: the piece's result line, as its chip says it, for Details. Round 12, q4: only a piece this run
          // asked, as the chip said it: run 1 asks none.)
          if (p && pieceAsked(p.verb, this.runNoNow)) {
            this.piecesAsked.add(p.key);
            this.ridden.pieces.push({ name: pieceName(p.key), line: momentLine(p.verb, p.key, e.phase, e.n, e.of) ?? '', won: e.phase === 'won' });
          }
        }
        break;
      case 'comboBank':
        this.ridden.chains += e.points;
        break;
      case 'tumble':
        if (e.phase === 'start') {
          this.tumbles++;
          if (this.run) this.log.add('fall', { z: this.run.sim.distance, what: e.cause });
          this.fallsIn.push(this.run?.sim.stageTicks.length ?? 0);
        }
        break;
      case 'grind':
        if (e.phase === 'start') this.grinds++;
        break;
      case 'finish':
        this.crossedLine();
        break;
      case 'chaos':
        // (Round 11, the main lane at qa's merge, DECISIONS 444: the Spirit Train's card is asked at the sim's warning
        // again, as every event's is. clear5 held it until the train had passed the rider and was in the lens's frame;
        // qa's blind pair in motion went 3 of 3 to the card asked at the warning.)
        if (e.phase === 'warn') {
          this.ui.warn(eventWords(EVENTS[e.event]?.key ?? '').warn, e.event);
          this.audio.ui('warn');
        }
        break;
      case 'crash':
        this.crashed();
        break;
      case 'revive':
        this.world.snapCamera(this.view);
        break;
      default:
        break;
    }
  }

  // ------------------------------------------------------------------ onboarding

  private markHint(k: HintKind): void {
    const h = this.save.data.hints;
    const first = (h[k] ?? 0) === 0;
    h[k] = (h[k] ?? 0) + 1;
    if (this.hintShown === k) {
      // (Round 10: the lesson was done, so its check flashes as it goes.)
      this.ui.hint(null, this.input.mode, undefined, k);
      this.hintShown = null;
      this.hints.drop();
      return;
    }
    // (Round 11, clear5: a first jump popped before its lesson could show, a tap at a kicker's lip, counted the jump learned
    // and it was never named: both readers of reading 2 met "Keep jumping for combos" and "Jump through the rings" with
    // no jump taught, and took Space for the crouch alone.)
    if (k === 'pop' && first && this.hintShown === null && (this.save.data.hintsSeen?.pop ?? 0) === 0) this.nameJump();
  }

  /** Round 11 (clear5): the jump's lesson, put up in the flight of a first jump done untaught, then ticked: what the
   *  player just did, in their keys. Another lesson the coach puts up in the meantime takes the lane. */
  private nameJump(): void {
    // (Round 12, q1: a lesson as any other: updateHints puts it up when the Voice lets it stand, and ticks it JUMP_NAMED_MS
    // after. With hints off no lesson is drawn.)
    if (!this.save.data.settings.hints) return;
    const seen = (this.save.data.hintsSeen ??= {});
    seen.pop = (seen.pop ?? 0) + 1;
    this.hintShown = 'pop';
    this.jumpNamedAt = -1;
  }

  /** Round 12 (q1): a first jump being named (nameJump): -1 until the Voice lets its lesson stand, then when it did
   *  (performance ms); null with none. */
  private jumpNamedAt: number | null = null;

  /** Round 10 (D1): the next lip ahead in seconds at this speed (Infinity with none within LIP_LOOK_S or LIP_LOOK_M,
   *  or out of a rider's reach across the slope), and whether the course's line runs straight or bends over the
   *  next 60 m. Reads the course only. */
  private lineAhead(sim: Sim): { lipIn: number; straight: boolean; bend: boolean } {
    const s = sim.s;
    const c = sim.course;
    const reach = Math.max(LIP_LOOK_M, s.speed * LIP_LOOK_S);
    let lip = Infinity;
    const ci = Math.floor(s.z / 64);
    for (let k = ci; k <= ci + 3; k++) {
      for (const r of c.zones(k).ramps) {
        const d = r.z + r.len - s.z;
        if (d > 0 && d <= reach && d < lip && Math.abs(s.x - r.x) < r.w / 2 + KICK_SIDE_M) lip = d;
      }
    }
    const x0 = c.safeX(s.z);
    const lean = Math.max(Math.abs(c.safeX(s.z + 20) - x0) / 20, Math.abs(c.safeX(s.z + 40) - x0) / 40, Math.abs(c.safeX(s.z + 60) - x0) / 60);
    const curve = Math.abs(c.safeX(s.z + 60) - 2 * c.safeX(s.z + 30) + x0);
    return { lipIn: Number.isFinite(lip) ? lip / Math.max(4, s.speed) : Infinity, straight: lean < 0.07 && curve < 1.5, bend: lean > 0.1 || curve > 2.5 };
  }

  /** A kicker's lip within reach ahead (KICK_LOOK_S, KICK_LOOK_M) and within a rider's reach of it
   *  across the slope. Reads every ramp in the course's zones, whoever put it there. */
  private kickerAhead(sim: Sim): boolean {
    const s = sim.s;
    const reach = Math.max(KICK_LOOK_M, s.speed * KICK_LOOK_S);
    const ci = Math.floor(s.z / 64);
    for (let k = ci; k <= ci + 2; k++) {
      for (const r of sim.course.zones(k).ramps) {
        const lip = r.z + r.len - s.z;
        if (lip > 0 && lip <= reach && Math.abs(s.x - r.x) < r.w / 2 + KICK_SIDE_M) return true;
      }
    }
    return false;
  }

  /**
   * Round 11 (first2): a run's start held for its first charm gate (round 12: holdGateZ). The mood's reveal and the start-line
   * call wait until the gate has been ridden and its take line has had its moment (START_AFTER_GATE_TICKS), so a race
   * card, the mood's card and the gate never share the run's first seconds (the new-player critic: run 2's start was the
   * mood's reveal, a race card and the arches inside five seconds). A run that ends first, or runs on past
   * START_HOLD_MAX_TICKS, lets it go.
   */
  private liftStart(sim: Sim): void {
    const h = this.startHold;
    if (!h) return;
    const g = sim.charmGates?.[0];
    if (h.at < 0 && (!g || g.lane >= 0)) h.at = sim.tick;
    // (Round 12, q1: only a gate inside the start's run-in holds the start, voice.ts holdGateZ; one farther out starts the
    // run as any other, with its reveal, its 'go' and its race card.)
    const due = (h.at >= 0 && sim.tick - h.at >= START_AFTER_GATE_TICKS) || sim.tick >= START_HOLD_MAX_TICKS || sim.s.crashed || sim.finished;
    if (!due) return;
    this.startHold = null;
    const live = !sim.s.crashed && !sim.finished && this.phase === 'run';
    if (live && h.fire) h.fire();
    this.director.liftStart(live && h.fire ? REVEAL_TIMING.T_LEAVE / 1000 : 0);
  }

  /** Round 11 (teach1, T3 "a set piece"): the lesson the set piece being ridden, or one a moment away, asks for: a slide
   *  the drift, steps the landing, a trick to land the spin. Null for one the run's other lessons already cover. */
  private pieceLesson(sim: Sim): HintKind | null {
    const mo = sim.mo.active;
    // (From as its card comes up, about three seconds out: the move is taught with the card that asks for it.)
    const p = mo >= 0 ? sim.plays.find((q) => q.index === mo) : sim.plays.find((q) => q.z0 > sim.s.z && q.z0 - sim.s.z <= Math.max(40, sim.s.speed * 3));
    // (Round 11, first2: a piece not asked on this run, reached.ts pieceAsked, teaches nothing either. Round 12: the run's
    // own number, as the card's, so a revive keeps it; the critic of q4.)
    if (p && !pieceAsked(p.verb, this.runNoNow)) return null;
    return p ? (PIECE_LESSON[p.verb] ?? null) : null;
  }

  /** Round 11 (teach1): a rider within 10 m, ahead or behind (the race pill up for nearness): no tip over a race. */
  private riderNear(sim: Sim): boolean {
    for (const t of this.ghosts.tracks) if (t.ready && Math.abs(this.ghosts.zAt(t, sim.tick) - sim.s.z) <= 10) return true;
    return false;
  }

  /** Seconds on open snow with a ghost's track in reach ahead (offTracksFor), for the tracks' tip (DECISIONS 527). */
  private offTracks = 0;

  private offTracksFor(sim: Sim, dt: number): number {
    const s = sim.s;
    const plan = sim.t ? sim.course.tracks : null;
    const z = s.z + s.speed * 0.7;
    const near = (kind: TrackKind, x: number): boolean => Math.abs(x - s.x) < TRACK_IN_REACH_M && !!plan?.packed(kind, z);
    // (A jump pauses the count: a hop off open snow lands on open snow.)
    if (plan && !s.grounded && !s.crashed) return 0;
    const off = !!plan && !s.crashed && s.tumble === 0 && !sim.onBig && sim.onTrack === NONE && (near(NARROW, plan.narrowX(z)) || near(WIDE, plan.wideX(z)));
    this.offTracks = off ? this.offTracks + dt : 0;
    return this.offTracks;
  }

  /** Round 11 (clear5): seconds off the course so far (offRunFor). */
  private offRun = 0;

  /** Round 11 (clear5): seconds the sled has been off the course: more than 0.5 m past its edge and under 15 m/s (a wall
   *  ride at speed is ridden on purpose and comes back), on its sled. Read from the sim, never written. */
  private offRunFor(sim: Sim, dt: number): number {
    const s = sim.s;
    // (Reading 1: "Steer back on course" came up in a long flight off the ski jump. On the snow only.)
    const off = !s.crashed && s.grounded && s.tumble === 0 && s.speed < 15 && sim.course.edgeExcess(s.x, s.z) > 0.5;
    this.offRun = off ? this.offRun + dt : 0;
    return this.offRun;
  }

  /** Round 11 (clear5, DECISIONS 441): how far the next charm gate not yet ridden is, so its arches' tags win over a stage
   *  card and a pass line inside 60 m (UI.archAhead). None on a save's first run, which wears no tags (world.ts). */
  private archAhead(sim: Sim): void {
    const m = sim.config?.firstRun ? Infinity : this.teach.gateIn(sim);
    // (A tag is gone 3 m before its arch: archtags.ts GONE_M.)
    this.ui.archAhead?.(m < 3 ? Infinity : m, sim.s.speed);
  }

  private updateHints(dt: number): void {
    if (!this.save.data.settings.hints || !this.run) return;
    this.hintTimer += dt;
    const h = this.save.data.hints;
    const sim = this.run.sim;
    const s = sim.s;
    const ttl = this.world.landing?.timeToLand ?? Infinity;
    let draftTarget = false;
    if (this.hintTimer > 20 && (h.draft ?? 0) < 1 && this.ghosts.tracks.length) {
      const st = this.frameStandings ?? this.ghosts.standings(sim.tick, s.z);
      draftTarget = !!st.next && st.next.gap > 2 && st.next.gap < 25;
    }
    // (Round 10, D1: the next lip in seconds, and the line ahead straight or bending, for the crouch, the jump and the
    // drift. Read from the course, never written.)
    const line = this.lineAhead(sim);
    const hint = this.hints.step(
      {
        dt,
        timer: this.hintTimer,
        // (Round 11, clear3: no lesson over the run's opening shot, the lens still flying in to a rider who is a speck.)
        lensNear: (this.world.cam?.riderGapNow ?? 0) < LENS_NEAR_M,
        // The run's own input as well as the hands': a pad's stick, a replay or a scripted rider steers too.
        steered: this.input.steering || Math.abs(s.steer) > 0.2,
        grounded: s.grounded,
        drifting: s.drifting,
        action: s.action,
        drafting: s.drafting,
        airTicks: this.airTicks,
        ttl,
        runs: this.save.data.runs,
        z: s.z,
        kickerAhead: s.grounded && ((h.boostPop ?? 0) < 1 || this.heldLip) && this.kickerAhead(sim),
        lipIn: line.lipIn,
        straight: line.straight,
        bend: line.bend,
        setPiece: sim.mo.active >= 0,
        heldLip: this.heldLip,
        draftTarget,
        // The avalanche banner, meter and rear-view mirror own the lower screen while it chases you.
        chased: sim.dyn.avalanche.phase === 1 || sim.dyn.avalanche.phase === 2,
        tumbling: s.tumble > 0,
        lit: s.lantern >= 100,
        // (Round 11, clear3: whole cells lit, for run 1's boost tip, which waits for two.)
        cells: Math.floor(s.lantern / 100),
        power: sim.held >= 0,
        dashed: sim.stats.dashes > 0,
        // (Round 12, q3: the saves so far, read only: a ward that costs no whole cell is a save to the boost's tip too.)
        wards: sim.stats.wards,
        astray: s.grounded && sim.course.edgeExcess(s.x, s.z) > 0,
        // (Round 11, clear5: how long the sled has been off the course, for the way back.)
        offRun: this.offRunFor(sim, dt),
        grabbing: s.grab !== 0,
        // (Round 11, teach1: the tips' quiet moment and their moments.)
        near: this.riderNear(sim),
        busy: !(this.ui.tipQuiet?.() ?? true),
        gateIn: sim.b ? this.carrierIn(sim) : this.teach.gateIn(sim),
        wallIn: this.wallIn(sim),
        onTracks: sim.onTrack !== NONE,
        offTracks: this.offTracksFor(sim, dt),
        gateFirst: this.startHold !== null,
        lineSince: this.teach.lineSince,
        giftSince: this.teach.giftSince,
        missSince: this.teach.missSince,
        // (Round 11, clear4: the lights' tip's moment, no tip starting under a race card just up, and no wake's tip while 1st.)
        lightsSince: this.teach.lightsSince,
        raceCard: this.ui.raceCard?.() ?? false,
        leading: this.frameStandings?.rank === 1,
        piece: this.pieceLesson(sim),
        combo: sim.combo.active && sim.combo.chain >= 3,
        comboClock: sim.combo.window > 0 ? sim.combo.timer / sim.combo.window : 1,
        racing: this.director.bannerRace,
        lineSoon: (sim.lineZ - s.z) / Math.max(8, s.speed),
        upWall: sim.onBig ? sim.wallPeak : null,
        comboPaid: this.teach.paidNow,
        brief: voice.brief,
        litCard: firstMet('lantern', h, this.save.data.runs),
        may: (k) => askLesson(voice, k),
      },
      h,
      this.save.data.hintsSeen,
    );
    // The run counts once for each lesson it showed: one shown in run after run and never taken up retires.
    if (hint.seen) {
      const seen = (this.save.data.hintsSeen ??= {});
      seen[hint.seen] = (seen[hint.seen] ?? 0) + 1;
    }
    // Lessons learned by doing (steering while the steer hint is wanted; any slipstream).
    for (const k of hint.learned) h[k] = Math.max(1, h[k] ?? 0);
    // (Round 11, teach1: the lantern on run 1 once its lessons are done; the boost's key cap once its tip has shown.)
    if (hint.seen || hint.learned.length) this.teach.sync(h, this.save.data.hintsSeen ?? {}, this.ui);
    // Steered and drifted once: the touch zone outlines fade out for good (the labels stay).
    const learned = (h.steer ?? 0) >= 1 && (h.drift ?? 0) >= 1;
    // (Round 10: each thumb ring wears its word until its zone is used: steered, or the button held.)
    // (On a save's first run only: "Drag to steer" stood over a second.)
    const first = this.save.data.runs === 0;
    this.ui.lessonState?.({ riding: true, power: sim.held, drag: !first || (h.steer ?? 0) >= 1, hold: !first || (h.crouch ?? 0) >= 1 || (h.pop ?? 0) >= 1 || (h.drift ?? 0) >= 1 });
    // (Round 12, q1: the lesson up stands in the low place by the Voice's leave, asked every frame; given way to a gate's
    // row it goes from sight, and comes back as the coach's when it may.)
    if (hint.show !== undefined) this.hintShown = hint.show;
    let said = this.hintShown !== null && askLesson(voice, this.hintShown) ? this.hintShown : null;
    const now = performance.now();
    let done = hint.done;
    // (A first jump named, nameJump: ticked JUMP_NAMED_MS after the Voice let it stand; a lesson the coach puts up meanwhile
    // takes the lane.)
    if (this.jumpNamedAt !== null) {
      if (this.hintShown !== 'pop') this.jumpNamedAt = null;
      else if (said === 'pop' && this.jumpNamedAt < 0) this.jumpNamedAt = now;
      else if (this.jumpNamedAt >= 0 && now - this.jumpNamedAt >= JUMP_NAMED_MS) {
        this.jumpNamedAt = null;
        this.hintShown = null;
        said = null;
        done = 'pop';
      }
    }
    // (A lesson done stands on while its check, and the boost's cost after it, are in sight (ui/timing.ts doneTailMs): the
    // low place is still the lesson's. Q6's count saw a rival's name come up beside the boost's cost.)
    this.hintTail = lessonTail(this.hintTail, done, this.hintSaid, said, now);
    if (this.hintTail) voice.state(lessonAsk(this.hintTail.k));
    if (hint.show !== undefined || said !== this.hintSaid) {
      this.hintSaid = said;
      this.hintLearned = learned;
      this.ui.hint(said, this.input.mode, learned, done);
    } else if (learned !== this.hintLearned) {
      this.hintLearned = learned;
      this.ui.hint(said, this.input.mode, learned);
    }
  }
}
