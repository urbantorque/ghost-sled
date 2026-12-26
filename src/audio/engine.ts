import { ChaosEvent, Mood } from '../sim/chaos';
import type { BiomeId } from '../sim/mountains';
import type { SimEvent } from '../sim/sim';
import type { Beat } from '../game/beats';
import { RUN_FLOOR } from '../game/intensity';
import { START_TICKS } from '../game/race';
import type { Core } from './core';
import type { Course } from '../sim/course';
import { planMoments } from '../sim/moments';
import { ChoirTracker, type Mark, type ResultsCue, type ResultsShow, type RevealCue, bankRoll, buildLift, climaxK, floorDrive, grooveLift, marksOf, markWindow, openUp, resultsCues, revealCues, stageIndex } from './cues';
import type { Force } from './music';
import { Listener, type ListenSources, newView } from './listen';
import { MOTIFS } from './motifs';
import type { Scene } from './music';
import type { SledSoundId } from './sledsounds';
import type { StemManifest } from './stemform';
import { StemStore } from './stemstore';

export type { ResultsCue, ResultsShow, RevealCue } from './cues';

/*
 * Ghost Sled audio: fully procedural WebAudio. No files, no fetches; every sound is synthesized.
 *
 * Signal graph (round 6)
 *
 *   one-shot voices (sfx pool, 24) -> sfx.shots -+-> sfx.dry -> duck -> level ------------------+
 *                                               +-> key (x the effects level) -> [gs-duck] ---+ |
 *                                  \--send-> sfx.wet -> duck -> level -> space --+            | |
 *   ambience, soundscape (wind, snow, sled sound, crowds, places) -> sfx.dry / sfx.wet           | |
 *                                                                               v            | |
 *   music decks: lanes (bass, melody, arp, drums,   ConvolverNode (noise IR, 1.9 s)          | |
 *     riser) and voices (pads, choir, bells,          -> HP 220 -> LP 7.5k -> master          | |
 *     sparkle, danger), layer faders, the kick's                                              | |
 *     pump on pad and bass, deck crossfade                                                     | |
 *       -> music.dry -> glue (2.2:1) -> trim x gain -> side <-------- control (0..1) ---------+ |
 *            -> duck -> level -> master                                                          |
 *       -> music.wet -> gain -> side -> duck -> level -> space -> reverb                         |
 *   both buses' level outs -> enclosure echo (105 ms, only in a gallery or a tunnel) -> master    |
 *                                                                                                 v
 *   master gain (volume) <-----------------------------------------------------------------------+
 *     -> mute gain (stackable reasons, 12 ms ramp) -> highpass 25 Hz
 *     -> [gs-limiter] true-peak limiter, -1.2 dBTP, 1.3 ms lookahead (AudioWorklet; until it loads, or
 *        where AudioWorklet is missing, the old fast DynamicsCompressor and its trim)
 *     -> output gain -> destination
 *
 * - The master chain (master.ts): two AudioWorklet processors inlined as a blob module. gs-limiter reads
 *   the peaks 4x oversampled and holds the gain for its lookahead, so nothing passes -1.2 dBTP. gs-duck is
 *   the sidechain: a power follower on the one-shot effects at the user's effects level, whose gain (at most
 *   5 dB down) drives the music bus's side gains, so the music gives way to the effects by as much as they
 *   are loud; with it live the everyday ducks (a stomp, a big bank) are left to it. The deliberate gaps
 *   (the crash, a big bank's drop, the avalanche escape, a set piece won) still duck by hand.
 * - The loudness target: about -16 LUFS integrated over a run at the default sliders (music 0.8, effects
 *   0.8), true peak at or under -1 dBTP, the music within a loudness unit of the effects
 *   (scripts/playtest/loudness.js; the numbers are in notes/r6-music.md).
 * - Buses: "level" is the user's volume (squared slider curve), "duck" dips music under crashes,
 *   stingers and big rewards. Both buses feed one shared reverb.
 * - Buffers (white/pink/brown stereo noise, grain train, sleigh bell, impulse, and the white noise
 *   high-passed once for the hats, the kick's click and the effects' click) are generated once per
 *   context in buffers.ts. Events never allocate large buffers.
 * - Main-thread cost is mostly node creation (at a 6x CPU throttle a node costs about 0.3 ms), so
 *   sounds make few: voices share one reverb send per send level, a voice holding one part shapes
 *   its envelope on its own out, a finished voice is unplugged at its tail only, and each choir
 *   voice keeps one vowel chain per deck. A node made inside a frame (an effect from beats() or
 *   simEvent()) lengthens that frame, and on the Low tier frames sit near the two-vsync line, so
 *   voices take their nodes from a reserve the scheduler pass tops up between frames (voices.ts
 *   NodeReserve).
 * - Ambience (ambience.ts) is a fixed graph built once; update() only retargets parameters with
 *   setTargetAtTime, and only when they moved enough to matter. A branch whose gain has sat at
 *   zero for 2 s (or 8 fade time constants, if longer) is unplugged from its noise source so it
 *   stops costing DSP.
 * - One-shots (sfx.ts) are voices in a capped pool: past 24 one fades in 5 ms, and finished voices
 *   are disconnected by the scheduler sweep. The one that goes is a tail already 20 dB down if
 *   there is one, else the lowest priority times estimated level (voices.ts PRIO: gift bells, ticks
 *   and ghost whispers first, then shimmers, then passes, payoffs last), so a fresh payoff is not
 *   cut for an old tail. A shimmer is one voice (both sides), and a perfect landing's bloom rides on
 *   its chord. Parts of a sound starting more than 80 ms ahead (shimmers, arpeggio tails) are built
 *   by a later scheduler pass, so big rewards spread their node creation over several frames.
 * - Music (music.ts, score.ts, form.ts, lanes.ts, drums.ts): written songs (a hook, an answer, borrowed
 *   chords) per mountain in its own key and tempo, arranged in sections (intro, verse, chorus, bridge,
 *   finale); set pieces, stage lines and the finish land drops on the beat nearest the rider's arrival
 *   (engine.approach reads the course's landmarks and the speed; a bar is cut to 2/4 or 3/4 when that
 *   meets the picture). A lookahead scheduler (25 ms timer, 0.12 s ahead on AudioContext time)
 *   steps 16th notes. A deck is one arrangement (scene + mood + biome); any change starts a new
 *   deck and crossfades over 1.5 s. The drive fades layers in: the pad always, the bass from 0.26
 *   (the run floor of 0.30 holds it from 2.5 s), hats from 0.28 (cruising sits at 0.36), the arp
 *   from 0.48 and the kick from 0.54, clap and sparkle from 0.72, the lead from 0.82. Danger adds a
 *   pulsing low root. The music pool (32) steals by the same rule and never a pad voice while it
 *   has another, so the pad bed is never cut mid-chord; skipped steps (a stalled timer, music
 *   volume at zero) rebuild the missing pad.
 * - The drive: the engine takes the game's intensity (src/game/intensity.ts), adds the groove (a
 *   stomp streak holds it up: +0.06 at 2 in a row up to +0.18 at 5), smooths it (rise 0.7 s, fall
 *   2.2 s), holds it at 0.25 under a chaos reveal and snaps the band in as the card collapses, and
 *   adds short accents on top (a big callout, a stomp that grows with the streak, a tier-3 drift
 *   crack, a big bank on its landing, a kilometre) that fade within 1.5 s. The first time a run's
 *   target reaches the run floor (0.30, from 2.5 s) the drive jumps to it instead of rising from
 *   about 0.12 over the 0.7 s rise, so the bass is in a breath after Ride on plain runs too (2.55 s;
 *   it was 4.6 to 4.9 s). Drafting earns none of it: a draft boost with the pack peaks under the
 *   arp.
 * - The descent (cues.ts, music.ts): the drive takes a lift per stage (+0.07, +0.15) and a climb over
 *   the last stage to the line (+0.13), so a plain cruise goes from bass and hats through the arp into
 *   the kick, and the arp holds a floor from the second stage. The band runs 2.5% then 5% quicker from bar lines, the last stage thickens the bass and
 *   hats and is lifted a whole tone on a chord change, and the clap and a lead come in on the climb.
 *   A stomp streak or 'In the flow' opens it up (cues.ts openUp): the upper layers come in over the
 *   drive, every second arp note rings an octave over itself, the pads bloom and the room widens.
 *   The finish cue resolves onto a bright chord as the results deck's loop crossfades in under it.
 * - Beats (src/game/beats.ts) arrive before the frame's raw sim events: sfx.ts voices every named
 *   moment (pass words, chimes, stings, the bank roll and drop) and keeps the context the raw
 *   sounds read (the stomp streak, a near miss's side and grade). Grid pulses (the fuse on a big
 *   draining stake, the duel heartbeat, the km bell) are quantised to the playing deck's 16ths.
 * - Harmony (theory.ts): every reward note comes from the playing deck's pentatonic ladder, and the
 *   reward chord is a major add9 made of those same tones, so rewards never clash with the music.
 *   On Clear Skies each mountain has its own song, A A B B in one 16-bar deck loop (no crossfade).
 * - The ghost choir (music.ts): each ghost you pass joins the band as a sung voice on the chord
 *   (up to three, in the music pool, kept like the pad) while it stays riding within 150 m behind
 *   you (AudioFrame.choir, the director's count; without it a 30 s time to live stands in); a retake
 *   sighs the top voice down a fourth, a wipeout or the crash ends it. The count drops as a ghost
 *   draws level, a few frames before its passedBy, so a drop is held 0.5 s for the retake to land
 *   in (cues.ts ChoirTracker). The stress mix sings all three: the music pool peaks at 29 of 32
 *   with no steals.
 * - Timelines the picture keeps (cues.ts, pure): a bank's roll ticks on the HUD's count steps
 *   (src/game/stake.ts), the results card on RESULTS_TIMING and the reveal reel on REVEAL_TIMING.
 *   The same UI sound asked for twice at one moment plays once.
 * - Filters automate at k-rate (once per 128 samples); a-rate biquad automation recomputes
 *   coefficients per sample and costs several times more.
 * - Levels (offline renders, sliders at 1; scripts/playtest/levels.js): a novice cruise about -25
 *   dBFS RMS (peaks near -12), its ambience alone -36 (the wind now climbs all the way to 46 m/s), full arrangement about -21, style notes
 *   peak near -22, and the stress mix (everything at once, a reward burst every 0.25 s) peaks near
 *   -5 dBFS after the limiter.
 * - The soundscape (scape.ts, listen.ts, takes.ts): each run frame the world's read-only view
 *   (AudioFrame.world, World.listenSources) is reduced to a few numbers (the nearest crowd, flock,
 *   lift line and village, how exposed and how enclosed the rider is, the camera's vista) that move
 *   a fixed graph's parameters; its one-shots are takes synthesized once in JS on the title, in
 *   slices, and played as one buffer source each into six long-lived lanes. A vista or an overlook
 *   (openness()) lifts the drive by up to 0.12 and opens the reverb send. Low hears the birds, the
 *   wind and the mood's bed only, at about half the rate.
 * - Muting: any reason muted silences output; after 1 s fully muted the context is suspended to
 *   save CPU and resumed on unmute. A UI sound asked for while it resumes (50 to 90 ms on a desktop,
 *   about 200 on a phone: the doubled gifts' coin as the rewarded ad closes), and the Revive ad's
 *   revive, play the moment it runs, once, at full level, or not at all past 1 s; nothing the mute
 *   cut plays after it. All calls are no-ops before unlock() or without WebAudio.
 */

export interface AudioFrame {
  speed: number; // horizontal m/s: cruise ~22, boosted up to ~46, 0 when stopped
  grounded: boolean;
  carve: number; // 0..1 groove depth (hard carving)
  drifting: boolean;
  slip: number; // radians, |slip| up to ~0.9 while drifting
  onIce: boolean;
  wall?: number; // 0..1 how far up a big wall the sled is (sim/pipes.ts): the runners' screech climbs with it
  boostGlow: number; // 0..1 while a boost is being applied
  drafting: boolean; // in a ghost's slipstream
  comboChain: number; // current combo chain length, 0 = no combo
  comboMult: number; // 1..10
  intensity: number; // 0..1 musical intensity computed by the game (speed, combo, danger)
  danger: number; // 0..1 tension (avalanche closing in, yeti near)
  crashed: boolean;
  // Feel inputs, filled by the director (all optional; absent reads as none).
  flow?: number; // 0..1 earned flow, display-capped
  driftCharge?: number; // 0..1 drift charge while drifting
  skillMult?: number; // 1..10 skill multiplier of the live combo
  race?: number; // 0..1 race closeness
  duel?: number; // 0..1 an open duel's tension, 0 when none
  shoulder?: { amt: number; pan: number } | null; // a ghost at your shoulder: level and pan
  fuse?: number; // 0..1 fuse on a big draining stake
  streak?: number; // current stomp streak
  countIn?: boolean; // the run-start reveal is up (chaos runs): intensity is held low
  choir?: number; // 0..3 ghosts you passed still riding within 150 m behind (absent: the TTL proxy)
  // The world, for the soundscape (all optional; without them it stays quiet).
  world?: ListenSources | null; // World.listenSources(): the places and the life near the rider
  x?: number; // the rider's sim x and z
  z?: number;
  height?: number; // metres over the snow
  endStage?: number; // a short first run's last stage (game/shortrun.ts): the band's finale lands on its line
}

export type UiSound =
  | 'tap'
  | 'confirm'
  | 'back'
  | 'reveal-tick'
  | 'reveal-land'
  | 'warn'
  | 'ghost-pass'
  | 'ghost-passed-you'
  | 'new-best'
  | 'mission'
  | 'unlock'
  | 'go'
  | 'results-stamp'
  | 'coin'
  | 'results-tick'
  | 'results-mallet'
  /** Round 9, the shop lane: a gift opened in the garage, and a tier fitted to a sled. */
  | 'gift-open'
  | 'tier-fit'
  /** DECISIONS 525: a blizzard's bolt, heard a second after it is seen. */
  | 'thunder';

type MuteReason = 'sdk' | 'ad' | 'hidden' | 'user';

const TICK_MS = 25;
const LOOKAHEAD = 0.12;
const SUSPEND_AFTER_MS = 1000;
/** After a resume is asked for, sounds are kept for this long instead of dropped: after unlock() (a
 *  gesture) they are scheduled into the starting context; after an unmute of a parked context the UI
 *  sounds wait for it to run (resumeQueue). */
const RESUME_GRACE_MS = 600;
/** The mute gain's time constant (s) when an unmute finds the context parked (12 ms otherwise). */
const UNMUTE_PARKED_TAU = 0.004;
/** A UI sound asked for while an unmuted context resumes plays when it runs, unless that is more than
 *  this late (ms): then it no longer belongs to the picture that asked for it. A desktop resumes in 50
 *  to 90 ms; a heavily loaded headless phone took 0.2 to 1.4 s, and a doubled reward's coin a second
 *  late still lands on its static x2 (silence was the bug). Overdue timeline sounds of one name all
 *  land at once and the one-sound guard plays them as one. At most RESUME_QUEUE_MAX wait. */
const RESUME_LATE_MS = 1000;
const RESUME_QUEUE_MAX = 16;
/** A tiny lead so attacks are never scheduled in the past. */
const START_LEAD = 0.006;
/** The count-in: the drive is held to this while a chaos reveal is up (matches intensity.ts). */
const COUNT_IN_MAX = 0.25;
/** As the reveal card collapses the band snaps in at cruise level (bass and hats) and holds there
 *  for a few seconds while the run picks up speed. */
const COUNT_IN_RELEASE = 0.36;
const COUNT_IN_HOLD_S = 3;
/** Accents: added on top of the smoothed drive and fading with this time constant (gone in 1.5 s). */
const ACCENT_TAU = 0.5;
const ACCENT_MAX = 0.2;
/** The shoulder hiss waits out the start-line jostle (race.ts START_TICKS: the pack sits right
 *  behind you and passes say nothing), then fades in over a second. */
const SHOULDER_FROM_S = START_TICKS / 60;

const clamp01 = (v: number): number => (v > 0 ? (v < 1 ? v : 1) : 0);
/** Old webkit contexts return undefined from resume/suspend/close; newer ones may reject. */
const quiet = (p: Promise<unknown> | undefined): void => {
  if (p) p.catch(() => undefined);
};
const clockMs = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

type AudioContextCtor = new (options?: AudioContextOptions) => AudioContext;

/** The context factories a sound can call (debugCpu counts each call). */
const FACTORIES = ['createGain', 'createOscillator', 'createBiquadFilter', 'createBufferSource', 'createStereoPanner', 'createConstantSource', 'createWaveShaper', 'createDelay', 'createConvolver', 'createDynamicsCompressor', 'createPanner', 'createAnalyser', 'createIIRFilter'] as const;

/** Probe-only bookkeeping of the engine's main-thread cost (debugCpu). */
interface CpuMeter {
  since: number;
  /** Milliseconds spent in the frame's calls (update, beats, simEvent, ui) and in scheduler passes. */
  frameMs: number;
  tickMs: number;
  frames: number;
  ticks: number;
  /** Nodes made, and of those made inside a frame's call. */
  nodes: number;
  nodesInFrame: number;
  /** The worst single frame call and scheduler pass (ms). */
  frameMax: number;
  tickMax: number;
  depth: number;
}

/** The engine's heavy half (core.ts and all it brings: the synth graph, the music, the effects, the ambience and the
 *  soundscape), a chunk of its own since round 10 (the load lane, P2): fetched once the title is up (later.ts), or at
 *  once by a gesture that comes first. One for the page: every engine builds its Core from it. */
let coreMod: typeof import('./core') | null = null;
let coreAsk: Promise<void> | null = null;

/** Fetches the engine's heavy half, once (again after a failed fetch). */
export function loadAudioCore(): Promise<void> {
  return (coreAsk ??= import('./core').then(
    (m) => {
      coreMod = m;
    },
    () => {
      coreAsk = null;
    },
  ));
}

/** The rate the first tap's context is guessed to run at: most devices' output runs at 48 kHz. At another rate that
 *  tap's Core makes its own samples, as every Core did before round 10. */
const SAMPLE_RATE_GUESS = 48000;
/** The Core's samples (core.ts Samples) made ahead and not yet taken, by rate. */
const made = new Map<number, import('./core').Samples>();
/** The steps still to make on the page, at the guessed rate, where the worker could not make them. */
let pending: Generator<void, import('./core').Samples> | null = null;
let samplesAsk: Promise<void> | null = null;

/** How long the worker is given for the samples before the page makes them itself (a script that never comes). */
const OFF_TIMEOUT_MS = 10000;
/** The worker's jobs by rate, true once their samples are in `made` (false: no worker, or it failed). */
const offJobs = new Map<number, Promise<boolean>>();
/** The rates the worker is making samples at now. */
const offBusy = new Set<number>();

/**
 * Round 11, the main lane after the sitting (DECISIONS 447): the samples made off the page's thread, a worker a rate
 * (samples.worker.ts), asked for as the app starts (makeSamples) and at a context's own rate where it is not the one
 * guessed. Made on the page a step an idle moment from the compile's end, a Ride clicked as it came up found them
 * unfinished and its gesture made the rest, 0.58 s of the click's 2.2 s to the run at 4x. A gesture that comes while
 * the worker makes them only resumes the context, and the Core goes in as they come (coreWhenMade). Where no worker can
 * be made, or it fails, the page makes them as before (prepareAudio).
 */
export function samplesOff(sr = SAMPLE_RATE_GUESS): Promise<boolean> {
  let job = offJobs.get(sr);
  if (job) return job;
  job = new Promise<boolean>((resolve) => {
    if (made.has(sr)) return resolve(true);
    let w: Worker;
    try {
      if (typeof Worker !== 'function') return resolve(false);
      w = new Worker(new URL('../workers/samples.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      return resolve(false);
    }
    offBusy.add(sr);
    const end = (s: import('./core').Samples | null): void => {
      if (!offBusy.delete(sr)) return;
      clearTimeout(timer);
      w.terminate();
      const ok = !!s && s.bank.sr === sr && s.kit.sr === sr;
      if (ok && !made.has(sr)) made.set(sr, s);
      resolve(ok);
    };
    const timer = setTimeout(() => end(null), OFF_TIMEOUT_MS);
    w.onmessage = (e: MessageEvent<import('../workers/samples.worker').SamplesOut>) => end(e.data?.samples ?? null);
    w.onerror = () => end(null);
    w.onmessageerror = () => end(null);
    w.postMessage({ sr } satisfies import('../workers/samples.worker').SamplesIn);
  });
  offJobs.set(sr, job);
  return job;
}

/** The worker is making the samples at this rate now: a Core at it waits for them rather than make its own. */
function samplesComing(sr: number): boolean {
  return offBusy.has(sr);
}

type IdleCb = (d?: { timeRemaining(): number }) => void;
function onIdle(f: IdleCb): void {
  const w = globalThis as unknown as { requestIdleCallback?: (cb: IdleCb, o?: { timeout: number }) => number };
  if (typeof w.requestIdleCallback === 'function') w.requestIdleCallback(f, { timeout: 1000 });
  else setTimeout(() => f(), 30);
}

/** Round 10, the load lane: the heavy half fetched, then the Core's samples made a few milliseconds at a time in the
 *  idle time, so the first tap only makes the context and its nodes and copies the samples in. Resolves when done. */
export function prepareAudio(): Promise<void> {
  // (Round 11, after the sitting: made off the page where a worker can be, samplesOff; the steps below are the fallback.)
  return (samplesAsk ??= Promise.all([loadAudioCore(), samplesOff()]).then(
    ([, off]) =>
      new Promise<void>((resolve) => {
        if (!coreMod || off || made.has(SAMPLE_RATE_GUESS)) return resolve();
        pending = coreMod.sampleSteps(SAMPLE_RATE_GUESS);
        const step: IdleCb = (d) => {
          const g = pending;
          if (!g) return resolve();
          try {
            let r = g.next();
            while (!r.done && d && d.timeRemaining() > 4) r = g.next();
            if (!r.done) return onIdle(step);
            made.set(SAMPLE_RATE_GUESS, r.value);
          } catch {
            // (Made on the tap instead, as before.)
          }
          pending = null;
          resolve();
        };
        onIdle(step);
      }),
  ));
}

/** The samples for a context at this rate, the rest of their steps made now if a tap came first; given once (the
 *  buffers keep their own copies). */
function takeSamples(sr: number): import('./core').Samples | null {
  if (sr === SAMPLE_RATE_GUESS && !made.has(sr) && pending) {
    try {
      for (let r = pending.next(); ; r = pending.next()) if (r.done) {
        made.set(sr, r.value);
        break;
      }
    } catch {
      // (The Core makes its own.)
    }
    pending = null;
  }
  const out = made.get(sr) ?? null;
  made.delete(sr);
  return out;
}

/** What a Core at this rate takes, ready: the heavy half, and its samples where they are made ahead. */
function readyFor(sr: number): Promise<unknown> {
  return sr === SAMPLE_RATE_GUESS ? prepareAudio() : Promise.all([loadAudioCore(), samplesOff(sr)]);
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private core: Core | null = null;
  private disposed = false;
  private unavailable = false;
  private primed = false;
  /** The context has been seen running at least once. */
  private started = false;
  /** A gesture has come (unlock): until one has, no context made early is let run (earlyContext). */
  private gestured = false;
  private warned = false;
  private readonly mutes = new Set<MuteReason>();
  private volumes = { master: 1, music: 1, sfx: 1 };
  private scene: Scene = 'title';
  private mood: Mood = Mood.None;
  private biome: BiomeId = 'alpine';
  /** The mountain's own id, where the app says (setMood): it names the produced piece. */
  private course = '';
  private timer: ReturnType<typeof setInterval> | null = null;
  private suspendTimer: ReturnType<typeof setTimeout> | null = null;
  /** Until this clock time a just-requested resume still accepts sounds (they play on resume). */
  private resumeUntil = 0;
  /** Until this clock time an unmute's resume of a parked context is under way: UI sounds asked for
   *  meanwhile wait in resumeQueue and play as it runs again (if that is soon enough). */
  private unmuteUntil = 0;
  private readonly resumeQueue: Array<{ name: UiSound; detail: number | undefined; delay: number; at: number }> = [];
  /** When the Revive ad's revive event came in while the context resumed (-1: none waiting). */
  private reviveWaiting = -1;
  /** The smoothed drive, the frame's target, and the accent on top (probes read all three). */
  private intensity = 0;
  private target = 0;
  private accent = 0;
  private readonly accents: Array<{ at: number; amt: number }> = [];
  /** The count-in seen last frame, and until when its release holds the band in. */
  private countIn = false;
  private releaseUntil = 0;
  /** The drive has reached the run floor this run (it snaps there the first time). */
  private floored = false;
  private avalanche = false;
  /** The ghost choir's bookkeeping (cues.ts), and whether the frame carries the director's count. */
  private readonly choirs = new ChoirTracker();
  private choirFromFrame = false;
  /** The groove lift in this frame's target (probe). */
  private groove = 0;
  /** The descent's lift in this frame's drive, its stage and climb, and how far the band has opened
   *  (probes). */
  private build = 0;
  private stage = 0;
  private climax = 0;
  private bandOpen = 0;
  /** Over the line: the band has gone to the resolved deck. */
  private finished = false;
  /** Seconds of run (real time, crashes excluded) since the run scene began. */
  private runT = 0;
  /** The soundscape's reading of the world (listen.ts), and the band's lift for a vista or an
   *  overlook in this frame's drive (probe). */
  private readonly listener = new Listener();
  private readonly heard = newView();
  private lift = 0;
  private tier: 'low' | 'medium' | 'high' = 'high';
  private openK = 0;
  /** The run's landmarks (stage lines, set pieces, the finish: cues.ts marksOf), the course they were read
   *  from, the next one ahead, and the rider's speed down the course (m/s, smoothed) to time them. */
  private marks: Mark[] = [];
  private marksFor: unknown = null;
  private markIx = 0;
  private zPrev = Number.NaN;
  private vz = 0;
  /** Its rate of change (m/s2, smoothed): a rider slowing into a line arrives later than the speed says. */
  private az = 0;
  /** Full lanterns (0 to 3), from the sim's lantern, dash and ward events: the Lantern Song sled sound. */
  private cells = 0;
  /** The produced score's files (stemstore.ts): made a moment after the first frame, null until then and
   *  wherever there is nothing to fetch with (the live band plays). */
  private store: StemStore | null = null;
  /** The lip of the course's biggest leap (the music holds its breath there), and whether this run has. */
  private bigLeapZ = Number.NaN;
  private breathed = false;
  private groundedFor = 0;

  constructor() {
    this.warm();
  }

  /**
   * The produced score starts loading once the first frame is on screen (two animation frames and a
   * moment's idle later): its manifest (a chunk of its own), the decode test, the title theme's pack. None
   * of it waits for a gesture, so the theme is usually decoded by the first tap; none of it is asked for
   * before the first frame. `?nostems` keeps the live band (the fallback, on demand).
   */
  private warm(): void {
    const g = globalThis as unknown as { requestAnimationFrame?: (f: () => void) => number; fetch?: unknown; location?: { search?: string } };
    if (typeof g.requestAnimationFrame !== 'function' || typeof g.fetch !== 'function') return;
    if (/[?&]nostems\b/.test(g.location?.search ?? '')) return;
    const raf = g.requestAnimationFrame.bind(globalThis);
    raf(() =>
      raf(() =>
        setTimeout(() => {
          void import('./produced.json')
            .then((m) => {
              if (this.disposed) return;
              const base = `${(import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './'}music/`;
              const manifest = (m as unknown as { default: StemManifest }).default;
              const store = new StemStore(manifest, base);
              store.setQuality(this.tier);
              if (this.ctx) store.setRate(this.ctx.sampleRate);
              this.store = store;
              if (this.core) this.core.music.store = store;
              // The theme's first section is decoded now, whoever asks for it first.
              const title = manifest.pieces.title;
              void store.load('title').then((ok) => {
                if (ok && title && !this.core) store.claim('next', 'title', [title.form.open]);
              });
            })
            .catch(() => undefined);
        }, 250),
      ),
    );
  }

  get ready(): boolean {
    return !this.disposed && this.core !== null && this.ctx !== null && this.ctx.state === 'running';
  }

  /** Call inside a user gesture (pointerdown / keydown / touchend). Creates or resumes the AudioContext. Safe to call repeatedly (also re-resumes after iOS interruptions). */
  unlock(): void {
    this.gestured = true;
    if (this.disposed || this.unavailable) return;
    this.listenForGestures();
    try {
      if (!this.ctx && !this.create()) return;
      // (Round 10, the main lane: a context made early that the browser held gets its Core here, in the gesture, as
      // create()'s does; earlyContext.)
      // (Round 11, after the sitting, DECISIONS 447: unless the worker is still making its samples. The gesture then only
      // resumes the context, below, and the Core goes in as they come, coreWhenMade.)
      if (!this.core && coreMod && this.ctx) {
        if (samplesComing(this.ctx.sampleRate)) this.coreWhenMade();
        else this.buildCore();
      }
      const ctx = this.ctx;
      if (!ctx) return;
      if (ctx.state === 'running') this.started = true;
      // iOS only lets a context start inside a gesture, so a context that has never run is
      // started here even while muted (the mute gain keeps it silent and the suspend timer
      // parks it again); otherwise a later unmute, which comes without a gesture, could not
      // start it.
      let resumed = false;
      if (ctx.state !== 'running' && (this.mutes.size === 0 || !this.started)) {
        this.resumeUntil = clockMs() + RESUME_GRACE_MS;
        quiet(ctx.resume());
        resumed = true;
        if (this.mutes.size > 0) this.armSuspend();
      }
      // Only when resuming: on a context left suspended (muted) a primer never plays, so one per
      // tap would pile up for the whole muted run.
      if (!this.primed || resumed) this.prime(ctx);
    } catch (err) {
      this.warn(err);
    }
  }

  /**
   * Round 10 (the cg lane): iOS lets a context start, or come back after an interruption (a call, the app switcher),
   * only inside a gesture it counts as activation: a touch's touchend or pointerup, not its pointerdown
   * (https://docs.crazygames.com/requirements/technical/). The game's own unlocks come on pointerdown and keydown; from
   * the first of them on, every touchend and pointerup also brings a stopped context back. A running one costs one state
   * check. Mid-run, where the only touches are steering on the canvas, these are the gestures there are.
   */
  private gestures = false;
  private listenForGestures(): void {
    if (this.gestures) return;
    const g = globalThis as unknown as { addEventListener?: (type: string, f: () => void, o?: AddEventListenerOptions) => void };
    if (typeof g.addEventListener !== 'function') return;
    this.gestures = true;
    const wake = (): void => {
      if (this.disposed || this.ctx?.state === 'running') return;
      this.unlock();
    };
    for (const type of ['touchend', 'pointerup']) g.addEventListener(type, wake, { capture: true, passive: true });
  }

  /** The garage's sled sound (sledsounds.ts): the timbre of your own runners, landings and carves. */
  sledSound: SledSoundId = 'runners';
  setSledSound(id: SledSoundId): void {
    this.sledSound = id;
    try {
      this.core?.ambience.setSled(id);
      if (this.core) this.core.sfx.sled = id;
    } catch (err) {
      this.warn(err);
    }
  }

  /** The garage's Listen button: about 2.4 s of the sled sound `id` under a rider carving at a cruise, with
   *  two clean landings, then the runners fade. Drives the runners' bed itself (no run is feeding frames in
   *  the garage), never the band. The sound chosen stays the one worn, which the garage sets after. */
  previewSledSound(id: SledSoundId): void {
    this.unlock();
    const c = this.core;
    const ctx = this.ctx;
    if (!c || !ctx) return;
    const worn = this.sledSound;
    this.setSledSound(id);
    if (this.previewRaf) cancelAnimationFrame(this.previewRaf);
    const t0 = performance.now();
    const landed = [false, false];
    const step = (): void => {
      const t = (performance.now() - t0) / 1000;
      const cc = this.core;
      if (!cc || !this.ctx || this.ctx.state !== 'running') {
        this.previewRaf = 0;
        return;
      }
      const run = t < 2.4;
      const speed = run ? Math.min(24, 8 + t * 22) : Math.max(0, 24 - (t - 2.4) * 40);
      const carve = run ? 0.35 + 0.3 * Math.sin(t * 5.2) : 0;
      const frame: AudioFrame = { speed, grounded: true, carve, drifting: false, slip: 0, onIce: false, boostGlow: 0, drafting: false, comboChain: 0, comboMult: 1, intensity: 0, danger: 0, crashed: false };
      try {
        cc.ambience.update(frame, this.ctx.currentTime, false, cc.music.key(), 1);
      } catch (err) {
        this.warn(err);
      }
      for (const [k, at] of [[0, 1.0], [1, 1.9]] as const) {
        if (!landed[k] && t >= at) {
          landed[k] = true;
          this.simEventNow({ type: 'land', quality: 'clean', airtime: 0.6, halfTurns: 0, flips: 0, impact: 6, late: false });
        }
      }
      if (t < 3) this.previewRaf = requestAnimationFrame(step);
      else {
        this.previewRaf = 0;
        if (this.sledSound !== worn) this.setSledSound(worn);
      }
    };
    this.previewRaf = requestAnimationFrame(step);
  }

  private previewRaf = 0;

  setVolumes(v: { master: number; music: number; sfx: number }): void {
    this.volumes = { master: clamp01(v.master), music: clamp01(v.music), sfx: clamp01(v.sfx) };
    this.applyVolumes(false);
  }

  /** Stackable hard mute. Any reason muted => output silent (fast ramp). Reasons: 'sdk' (CrazyGames muteAudio), 'ad', 'hidden' (tab hidden), 'user'. When fully muted for more than 1 s, suspend the context to save CPU; resume on unmute. */
  setMuted(reason: MuteReason, muted: boolean): void {
    const before = this.mutes.size > 0;
    if (muted) this.mutes.add(reason);
    else this.mutes.delete(reason);
    if (before !== this.mutes.size > 0) this.applyMute();
  }

  setScene(scene: Scene): void {
    this.scene = scene;
    if (scene === 'run') {
      this.intensity = 0;
      this.target = 0;
      this.accent = 0;
      this.accents.length = 0;
      this.countIn = false;
      this.releaseUntil = 0;
      this.floored = false;
      this.avalanche = false;
      this.groove = 0;
      this.runT = 0;
      this.lift = 0;
      this.build = this.climax = this.bandOpen = 0;
      this.stage = 0;
      this.finished = false;
      this.listener.reset();
      this.markIx = 0;
      this.zPrev = Number.NaN;
      this.vz = 0;
      this.az = 0;
      this.cells = 0;
      this.breathed = false;
    }
    this.choirs.reset();
    const c = this.core;
    const ctx = this.ctx;
    if (!c || !ctx) return;
    try {
      if (scene === 'run') c.sfx.reset();
      // (Round 11, the course2 lane: a quit lets a set piece's machine go.)
      else c.sfx.letGo(ctx.currentTime);
      c.music.setChoir(0, ctx.currentTime);
      c.music.muffle(false, ctx.currentTime);
      c.pulse.fuse = 0;
      c.pulse.duel = 0;
      c.ambience.setRail(false);
      c.music.setBuild(0, 0, 0);
      c.scape.bandOpen = 0;
      c.ambience.setCells(0);
      c.music.setTarget(this.scene, this.mood, this.biome, this.course);
      c.music.setDrive(this.intensity, 0, 1);
      c.ambience.setScene(scene, ctx.currentTime);
      c.scape.setScene(scene, ctx.currentTime);
    } catch (err) {
      this.warn(err);
    }
  }

  /** `course`: the mountain's id ('pinecrest' ... 'lanternfall'), so a mountain that borrows another's
   *  biome for its look still plays its own music; without it the biome picks the piece. */
  setMood(mood: Mood, biome: BiomeId, course = ''): void {
    this.mood = mood;
    this.biome = biome;
    this.course = course;
    this.core?.music.setTarget(this.scene, this.mood, this.biome, this.course);
    this.core?.scape.setMood(mood, biome);
  }

  /** The render tier: Low hears a reduced soundscape (no crowds, lifts, villages or snowcat, and
   *  its ambient sounds about half as often). */
  setQuality(q: 'low' | 'medium' | 'high' | 'ultra'): void {
    // (Ultra is a matter of pixels: it hears what High hears.)
    const tier = q === 'ultra' ? 'high' : q;
    this.tier = tier;
    this.core?.scape.setTier(tier);
    this.store?.setQuality(tier);
    if (this.core) this.core.music.lite = tier === 'low';
  }

  /**
   * How open the view is where the rider is (0..1): an overlook where one bank opens to the valley.
   * A broad gust of wind as it opens, airier wind and a lift in the band while it lasts. Call every
   * run frame (or whenever it changes); it eases on its own.
   */
  openness(k: number): void {
    this.openK = clamp01(k);
    this.core?.scape.setOpenness(this.openK);
  }

  /** Round 8, the modes lane: a mirrored run is heard mirrored, left for right at the very end of the chain, so a
   *  ghost passing on the screen's left is heard on the left. */
  setMirror(on: boolean): void {
    this.mirrored = on;
    this.core?.graph.mirror(on);
  }

  private mirrored = false;

  /** Called every render frame during a run. */
  update(frame: AudioFrame, dt: number): void {
    if (this.cpu) this.metered(true, () => this.updateNow(frame, dt));
    else this.updateNow(frame, dt);
  }

  private updateNow(frame: AudioFrame, dt: number): void {
    const ctx = this.ctx;
    const c = this.core;
    if (!ctx || !c || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const d = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.25) : 0;
      const crashed = frame.crashed === true;
      const countIn = frame.countIn === true && !crashed;
      // A crash lets the band deflate to the pad; the results deck takes over soon after.
      let target = crashed ? 0 : clamp01(frame.intensity);
      if (countIn) target = Math.min(target, COUNT_IN_MAX);
      let snap = false;
      if (this.countIn && !countIn && !crashed) {
        // The reveal card collapses: the band arrives on it, past the 0.7 s rise.
        this.releaseUntil = now + COUNT_IN_HOLD_S;
        this.intensity = Math.max(target, COUNT_IN_RELEASE);
        snap = true;
      }
      this.countIn = countIn;
      if (now < this.releaseUntil && !crashed) target = Math.max(target, COUNT_IN_RELEASE);
      // The groove: a stomp streak (earned, never by drafting) holds the band up a layer at a time
      // for as long as it lives, and lets it down slowly when it breaks.
      this.groove = crashed || countIn ? 0 : grooveLift(frame.streak);
      target = clamp01(target + this.groove);
      this.target = target;
      this.intensity = floorDrive(this.intensity, target, this.floored, crashed || countIn);
      if (this.intensity >= RUN_FLOOR) this.floored = true;
      // Rise quickly with the action, fall back slowly so the arrangement does not flap.
      const tau = target > this.intensity ? 0.7 : crashed ? 1 : 2.2;
      this.intensity += (target - this.intensity) * (1 - Math.exp(-d / tau));
      // Accents ride on top of the smoothed drive and fade within 1.5 s.
      this.accent *= Math.exp(-d / ACCENT_TAU);
      for (let i = this.accents.length - 1; i >= 0; i--) {
        const a = this.accents[i];
        if (a.at > now) continue;
        this.accents.splice(i, 1);
        this.accent = Math.min(ACCENT_MAX, this.accent + a.amt);
      }
      if (crashed) this.accent = 0;
      // The world: what the rider hears of it, and the band opening up under a vista or an overlook
      // (a layer's worth at the most).
      const w = frame.world;
      if (w && Number.isFinite(frame.x) && Number.isFinite(frame.z)) {
        const v = this.listener.hear(w, frame.x as number, frame.z as number, Number.isFinite(frame.height) ? (frame.height as number) : 0, this.heard);
        c.scape.update(v, frame, now, d);
        this.lift = crashed || countIn ? 0 : 0.12 * Math.max(v.vista, c.scape.openness);
      } else this.lift = 0;
      // The descent: the band rises stage by stage to the line, whatever the rider is doing. A stomp
      // streak or 'In the flow' opens it up on top (quick to open, slow to close).
      const stages = this.stagesOf(w?.course?.stages, frame.endStage);
      if (stages && Number.isFinite(frame.z)) {
        this.stage = stageIndex(frame.z as number, stages);
        this.climax = climaxK(frame.z as number, stages);
      }
      this.build = crashed || countIn ? 0 : buildLift(this.stage, this.climax);
      if (w?.course && stages && Number.isFinite(frame.z)) this.approach(w.course, stages, frame.z as number, d, now, crashed || countIn, frame.grounded !== false, c);
      const open = crashed || countIn ? 0 : openUp(frame.flow, frame.streak);
      this.bandOpen += (open - this.bandOpen) * (1 - Math.exp(-d / (open > this.bandOpen ? 0.5 : 2.4)));
      c.music.setBuild(this.stage, this.climax, this.bandOpen);
      c.scape.bandOpen = this.bandOpen;
      c.music.setDrive(clamp01(this.intensity + this.accent + this.lift + this.build), clamp01(frame.danger), frame.comboMult || 1, snap);
      if (!crashed) this.runT += d;
      c.ambience.update(frame, now, this.avalanche, c.music.key(), clamp01(this.runT - SHOULDER_FROM_S));
      this.choir(frame, now, crashed, c);
      c.pulse.fuse = crashed ? 0 : clamp01(frame.fuse ?? 0);
      c.pulse.duel = crashed ? 0 : clamp01(frame.duel ?? 0);
    } catch (err) {
      this.warn(err);
    }
  }

  /** Called for every sim event during a run. */
  simEvent(e: SimEvent): void {
    if (this.cpu) this.metered(true, () => this.simEventNow(e));
    else this.simEventNow(e);
  }

  private simEventNow(e: SimEvent): void {
    // Chaos bookkeeping happens even while muted, so the avalanche rumble is right on unmute.
    if (e.type === 'chaos' && e.event === ChaosEvent.Avalanche) {
      if (e.phase === 'start') this.avalanche = true;
      else if (e.phase === 'success' || e.phase === 'end') this.avalanche = false;
    } else if (e.type === 'revive' || e.type === 'crash') this.avalanche = false;
    const ctx = this.ctx;
    const c = this.core;
    if (!ctx || !c) return;
    if (e.type === 'revive' && this.resuming(ctx)) {
      // The Revive ad's payoff comes in the first frame after the ad, while the context it parked is
      // still resuming: it plays the moment it runs (like the doubled gifts' coin).
      this.reviveWaiting = clockMs();
      return;
    }
    if (e.type === 'lantern' || e.type === 'dash' || e.type === 'ward') {
      this.cells = Math.max(0, Math.min(3, e.cells));
      c.ambience.setCells(this.cells);
    }
    if (!this.live(ctx)) return;
    try {
      const now = ctx.currentTime;
      // Sounds and the music ducks under them (sfx.ts).
      c.sfx.event(e, now + START_LEAD);
      if (e.type === 'drift' && e.phase === 'release') c.ambience.whineRelease(now);
      // The biggest leap's landing: the score, holding its breath since the lip, crashes back in.
      else if ((e.type === 'land' || e.type === 'crash') && c.music.holding) c.music.crashIn(now + START_LEAD);
    } catch (err) {
      this.warn(err);
    }
  }

  /**
   * The run's named moments for this frame (src/game/beats.ts), called BEFORE that frame's
   * simEvent(e) calls so their data is known when the raw sounds play. Never keeps the list.
   */
  beats(list: readonly Beat[]): void {
    if (this.cpu) this.metered(true, () => this.beatsNow(list));
    else this.beatsNow(list);
  }

  private beatsNow(list: readonly Beat[]): void {
    const ctx = this.ctx;
    const c = this.core;
    try {
      c?.sfx.frame(list);
      const now = ctx ? ctx.currentTime : 0;
      for (const b of list) this.accentFor(b, now);
      if (list.length > 0) this.choirs.beats(list, now);
      if (!ctx || !c || !this.live(ctx) || list.length === 0) return;
      // The crowds cheer and the birds scatter (scape.ts).
      c.scape.beats(list, now);
      const t = now + START_LEAD;
      for (const b of list) {
        if (b.type === 'km') {
          // The milestone bell lands on the band's next beat.
          const g = c.music.grid();
          const tq = g ? g.t0 + Math.ceil((t - g.t0) / (g.dur * 4)) * g.dur * 4 : t;
          c.sfx.schedule(tq, (tt) => c.sfx.km(tt));
        } else c.sfx.beat(b, t);
        if (b.type === 'grind') c.ambience.setRail(b.phase === 'start');
        else if (b.type === 'tumble') {
          // A wipeout: the score goes under water until the rider is up, and breaks down at its next phrase.
          c.music.muffle(b.phase === 'start', now);
          if (b.phase === 'start') {
            // (A leap that ends in a wipeout tells no landing: the breath ends here, without the hit.)
            if (c.music.holding) c.music.crashIn(now + START_LEAD, false);
            c.ambience.setRail(false);
            c.music.breakdown();
          }
        } else if (b.type === 'crash') {
          if (c.music.holding) c.music.crashIn(now + START_LEAD, false);
          c.music.breakdown();
        }
        else if (b.type === 'finish') {
          // Over the line: the band's finale (its landing, planned as the line came up) rings, then the
          // results deck's reprise comes in under it.
          this.finished = true;
          c.ambience.setRail(false);
          c.music.finish(now);
        } else if (b.type === 'marquee') {
          if (b.phase === 'enter') {
            // Without a course to read (a probe, an old frame) the drop is planned from the card itself: it
            // comes up about 2.2 s before the place.
            if (!c.music.landing() && now - c.music.landedAt > 1.5) c.music.land(now + 2.2, 'drop', now);
          } else c.music.breakdown();
        }
        else if (b.type === 'heroFrame' && b.phase === 'lip') {
          // The slow hero frame is coming: the score takes its breath off this lip, wherever the picture has
          // chosen to hold (the produced score cuts to its own tail; the live band ducks). The landing brings
          // it back, as it does after any breath. Once a run: the tallest leap does not take a second one.
          if (!this.breathed || !c.music.holding) {
            this.breathed = true;
            if (!c.music.breath(now)) c.graph.music.duck(0.15, now, Math.max(0.6, b.inS + b.secs), 0.3, 0.05);
          }
        }
        if (b.type === 'unlockPop') c.graph.music.duck(0.75, now, 0.9, 0.5);
        // The flow was snuffed (a bump, a botched landing or the crash): the singing wind bends down a
        // fourth and opens back to noise.
        else if (b.type === 'flow' && b.phase === 'snuff') c.ambience.snuff(now);
      }
    } catch (err) {
      this.warn(err);
    }
  }

  /** detail: the ladder step for ticks, an index for stamps and chimes. delay: seconds from now
   *  (sync with the UI); a sound scheduled ahead can still be dropped by cancelPending(). */
  ui(name: UiSound, detail?: number, delay = 0): void {
    const ctx = this.ctx;
    const c = this.core;
    if (!ctx || !c) return;
    if (this.resuming(ctx)) {
      // The context the mute parked is resuming: the sound plays as it runs again.
      if (this.resumeQueue.length < RESUME_QUEUE_MAX) this.resumeQueue.push({ name, detail, delay, at: clockMs() });
      return;
    }
    if (!this.live(ctx)) return;
    try {
      const now = ctx.currentTime;
      const d = Number.isFinite(delay) ? Math.max(0, delay) : 0;
      const duck = name === 'new-best' || name === 'unlock' ? (t: number) => c.graph.music.duck(0.75, Math.max(t - START_LEAD, ctx.currentTime), 0.9, 0.5) : undefined;
      c.sfx.ui(name, detail ?? 0, now + START_LEAD + d, duck);
    } catch (err) {
      this.warn(err);
    }
  }

  /** Drops UI sounds scheduled ahead (results and reveal sync), including any already built that
   *  have not started: Run Again or a new reveal mid-sequence leaves no strays. */
  cancelPending(): void {
    this.resumeQueue.length = 0;
    try {
      const c = this.core;
      if (!c) return;
      c.sfx.clearPending();
      c.sfxPool.killFuture(c.ctx.currentTime);
    } catch (err) {
      this.warn(err);
    }
  }

  /**
   * The reveal's sounds on its timeline (call as the card starts; cancelPending() first): a tick on
   * each reel name change climbing ladder steps 3 to 9, and the slam as the name lands (T_STAMP, or
   * 200 ms under reduced motion, which skips the reel). `names` is the reel's length (12).
   */
  cueReveal(t: RevealCue, reduced: boolean, names = 12): void {
    for (const q of revealCues(t, reduced, names)) this.ui(q.name, q.detail, q.at);
  }

  /**
   * The results card's sounds on its timeline (call as the card opens): ten ticks up the ladder
   * along the score's ease-out count, the stamp with your place, the new-best chord on its stamp, a
   * soft mallet per Beat stamp, a chime per mission Done stamp and a coin as each reward lands in the
   * wallet. missions and coins take a count or the rows (each mission's index in
   * ResultsModel.missions, which places its stamp and its fly-in). Reduced motion collapses it all to
   * the opening moment with a single tick. A sound the app also asks for at the same moment
   * (ui('coin', 0, sameDelay)) plays once. When the app plays each coin as its reward lands
   * (UIHandlers.onRewardLanded: ui('coin', row) at the landing) it passes coins: [] here, and a
   * second ask at that landing (the doubled reward's coin) is the same sound, played once. The same
   * for the Done chimes: played from UIHandlers.onMissionStamp (ui('mission', k) as each stamp starts:
   * it sounds on the next audio block), with missions: [] here. A coin or a chime asked for again
   * within UI_SAME_CHIME_S (60 ms: a frame or two) is one sound.
   */
  cueResults(r: ResultsShow, t: ResultsCue, reduced: boolean): void {
    for (const q of resultsCues(r, t, reduced)) this.ui(q.name, q.detail, q.at);
  }

  /** The stages this run rides: the course's, or a short run's up to its line (the same array until either changes). */
  private stagesOf(all: readonly { z0: number; z1: number }[] | undefined, end: number | undefined): readonly { z0: number; z1: number }[] | undefined {
    if (all === undefined || end === undefined) return all;
    if (this.shortOf !== all || this.short.length !== end + 1) {
      this.shortOf = all;
      this.short = all.slice(0, end + 1);
    }
    return this.short;
  }
  private shortOf: unknown = null;
  private short: readonly { z0: number; z1: number }[] = [];

  /**
   * The band's landings for the course's landmarks (cues.ts marksOf: stage lines, set pieces, the finish):
   * each frame, the next one ahead and how soon the rider gets there at their speed down the course; inside
   * its window (3.4 s, the finish 4.6 s) the band plans its drop on the beat nearest that moment (music.ts
   * plan; it re-plans as the speed changes until the drop's pad is built). A drop is never planned within
   * 3 s of the last: a set piece just past a stage line is one drop.
   */
  private approach(course: unknown, stages: readonly { z0: number; z1: number }[], z: number, dt: number, now: number, held: boolean, grounded: boolean, c: Core): void {
    if (stages !== this.marksFor) {
      this.marksFor = stages;
      let moments: { z0: number; z1?: number; verb?: string }[] = [];
      const full = course as Course;
      this.bigLeapZ = Number.NaN;
      try {
        if (typeof full.stageAt === 'function' && Array.isArray(full.leaps) && Number.isFinite(full.finishZ)) {
          moments = planMoments(full);
          // The mountain's biggest leap: the tallest cliff on the descent that is not part of a set piece (a
          // set piece has its own drop, and some carry the sled through the air for a long while).
          let tall = 0;
          for (const l of full.leaps) {
            if (moments.some((m) => l.z > m.z0 - 40 && l.z < (m.z1 ?? m.z0) + 40)) continue;
            if (l.height > tall) {
              tall = l.height;
              this.bigLeapZ = l.z;
            }
          }
        }
      } catch {
        moments = [];
      }
      // The set pieces' stingers, decoded before their cards come up.
      c.music.prime(moments.map((m) => m.verb ?? 'any'));
      // (A short run's marks stop at its line.)
      const end = stages.length ? stages[stages.length - 1].z1 : Infinity;
      this.marks = marksOf(stages, moments.filter((m) => m.z0 < end));
      this.markIx = 0;
      this.zPrev = Number.NaN;
    }
    if (dt > 0 && Number.isFinite(this.zPrev)) {
      const v = (z - this.zPrev) / dt;
      if (Number.isFinite(v) && v >= 0 && v < 90) {
        const before = this.vz;
        this.vz += (v - this.vz) * (1 - Math.exp(-dt / 0.2));
        const a = (this.vz - before) / dt;
        if (Number.isFinite(a)) this.az += (Math.max(-10, Math.min(6, a)) - this.az) * (1 - Math.exp(-dt / 0.5));
      }
    }
    this.zPrev = z;
    // The breath: as the sled leaves the lip of the biggest leap the score cuts to its own tail (the live
    // band ducks instead); the landing brings it back (simEventNow), or the first frames back on the snow
    // where no landing is told. A rider who does not fly there hears no breath.
    if (!this.breathed && !held && !grounded && Number.isFinite(this.bigLeapZ) && z >= this.bigLeapZ - 8 && z < this.bigLeapZ + 16 && this.vz > 8) {
      this.breathed = true;
      if (!c.music.breath(now)) c.graph.music.duck(0.15, now, 1.1, 0.3, 0.05);
    }
    if (c.music.holding) {
      this.groundedFor = grounded ? this.groundedFor + dt : 0;
      if (this.groundedFor > 0.2) c.music.crashIn(now + START_LEAD);
    } else this.groundedFor = 0;
    while (this.markIx < this.marks.length && this.marks[this.markIx].z <= z) this.markIx++;
    const m = this.marks[this.markIx];
    if (!m || held || this.vz < 3) return;
    // Distance at the speed and its change: the root of rem = v t + a t^2 / 2 (constant speed when it has none).
    const rem = m.z - z;
    const a = this.az;
    const disc = this.vz * this.vz + 2 * a * rem;
    const eta = Math.abs(a) > 0.05 && disc > 0 ? (Math.sqrt(disc) - this.vz) / a : rem / this.vz;
    if (eta > markWindow(m.kind) || eta < 0.15) return;
    if (m.kind === 'drop' && now - c.music.landedAt < 3) return;
    c.music.land(now + eta, m.kind, now);
  }

  /** Probe-only: the true-peak limiter's and the sidechain's deepest gain since the last ask (1 = untouched;
   *  null on the fallback chain). */
  debugMaster(): Promise<{ limiter: number; side: number } | null> {
    return this.core ? this.core.graph.debugGain() : Promise.resolve(null);
  }

  /** Debug-only (the jukebox): hold the band in a section and a stage (null lets it go). */
  debugMusic(force: Force | null): void {
    if (this.core) this.core.music.force = force;
  }

  /** Probe-only: the produced score's files and what plays of them (format, tier, decoded memory now and
   *  at most, bytes fetched, the section playing); null while the live band is all there is. */
  debugStems(): Record<string, unknown> | null {
    if (!this.store) return null;
    return { ...this.store.debug(), produced: this.core?.music.produced ?? false, stingers: this.core?.music.stingers ?? 0, section: this.core?.music.sectionId() ?? '' };
  }

  /** Debug-only (the jukebox): a signature rider's motif by the rider's key (src/bot/roster.ts). */
  debugMotif(key: string): void {
    const ctx = this.ctx;
    const m = MOTIFS[key];
    if (ctx && this.core && m) this.core.sfx.playMotif(m, ctx.currentTime + START_LEAD);
  }

  /** Debug-only (the jukebox): the produced score, or the live band it falls back to. */
  debugProduced(on: boolean): void {
    if (this.core) this.core.music.store = on ? this.store : null;
  }

  /**
   * The score's clock, for anything that wants to cut on it (the reel): seconds a bar and a beat last now,
   * and seconds until the next bar line and the next beat. Null with no music playing (not unlocked, or
   * between decks): the caller then keeps its own lengths.
   */
  clock(): { barS: number; beatS: number; toBar: number; toBeat: number } | null {
    const ctx = this.ctx;
    const c = this.core;
    if (!ctx || !c) return null;
    try {
      return c.music.bar(ctx.currentTime);
    } catch {
      return null;
    }
  }

  /** Probe: the round 7 cues played so far, by name (sfx.ts `cues`), and the stingers the score has played. */
  debugCues(): Record<string, number> {
    return { ...(this.core?.sfx.cues ?? {}), stingers: this.core?.music.stingers ?? 0 };
  }

  /** Debug-only (the jukebox): the breath before the biggest leap, and `afterS` later the landing. */
  debugBreath(afterS = 1.4): void {
    const ctx = this.ctx;
    const c = this.core;
    if (!ctx || !c) return;
    if (!c.music.breath(ctx.currentTime)) c.graph.music.duck(0.15, ctx.currentTime, afterS, 0.3, 0.05);
    setTimeout(() => {
      if (this.ctx && this.core) this.core.music.crashIn(this.ctx.currentTime + START_LEAD);
    }, afterS * 1000);
  }

  /** Debug-only (the jukebox): ask the band for a landing `inS` seconds from now. */
  debugLand(inS: number, kind: 'drop' | 'lift' | 'finish'): number | null {
    const ctx = this.ctx;
    if (!ctx || !this.core) return null;
    return this.core.music.land(ctx.currentTime + inS, kind, ctx.currentTime);
  }

  /** Probe-only readout of the mix: the drive (smoothed intensity, its target and the accent), each
   *  music layer's presence, the music duck and both voice pools. */
  debugLevels(): Record<string, number> {
    const out: Record<string, number> = { intensity: this.intensity, target: this.target, accent: this.accent, groove: this.groove, drive: clamp01(this.intensity + this.accent), build: this.build, stage: this.stage, climax: this.climax, bandOpen: this.bandOpen, finished: this.finished ? 1 : 0, choirFromFrame: this.choirFromFrame ? 1 : 0 };
    const c = this.core;
    const ctx = this.ctx;
    out.running = ctx && ctx.state === 'running' ? 1 : 0;
    if (!c) return out;
    const layers = c.music.layerLevels();
    if (layers) for (const k of Object.keys(layers)) out[k] = layers[k];
    const pos = c.music.position();
    if (pos) {
      // The song form: bar of the loop (A A B B on Clear Skies, 4 bars each) and decks started.
      out.bar = pos.bar;
      out.cycleBars = pos.cycle;
    }
    out.decksStarted = c.music.decksStarted;
    const sections = ['intro', 'verse', 'chorus', 'bridge', 'finale'];
    out.section = pos ? sections.indexOf(pos.section) : -1;
    out.landings = c.music.landings;
    const l = c.music.landing();
    out.landingIn = l && ctx ? l.t - ctx.currentTime : -1;
    out.landedAgo = ctx ? ctx.currentTime - c.music.landedAt : -1;
    out.sidechain = c.graph.side ? 1 : 0;
    out.truePeak = c.graph.tp ? 1 : 0;
    out.lite = c.music.lite ? 1 : 0;
    out.produced = c.music.produced ? 1 : 0;
    out.holding = c.music.holding ? 1 : 0;
    out.marks = this.marks.length;
    out.markIx = this.markIx;
    out.vz = this.vz;
    out.choir = c.music.choirVoices();
    out.duck = c.graph.music.ducked;
    out.sfxVoices = c.sfxPool.active;
    out.musicVoices = c.musicPool.active;
    // Nodes a voice had to make itself because the reserve was dry (inside a frame, for an effect).
    out.reserveMisses = c.reserve.misses;
    // Fixed one-shots played from a rendered take, built live (of those, with a take ready whose
    // parts would land on other frames), renders done and failed, and the samples the takes hold
    // (prerender.ts).
    out.takes = c.renders.hits;
    out.takeMisses = c.renders.misses;
    out.takeOffGrid = c.renders.offGrid;
    out.takeRenders = c.renders.renders;
    out.takeFailures = c.renders.failures;
    out.takeSamples = c.renders.held;
    out.sfxPeak = c.sfxPool.peak;
    out.musicPeak = c.musicPool.peak;
    out.sfxSteals = c.sfxPool.steals;
    out.sfxLoudSteals = c.sfxPool.loudSteals;
    out.sfxPayoffSteals = c.sfxPool.payoffSteals;
    out.musicSteals = c.musicPool.steals;
    out.padSteals = c.musicPool.keptSteals;
    // The soundscape: one-shots played and dropped, takes made, the band's lift, and what it hears.
    out.scapeShots = c.scape.stats.shots;
    out.scapeDropped = c.scape.stats.dropped;
    out.scapeTakesDone = c.scape.takes.done ? 1 : 0;
    out.scapeLift = this.lift;
    out.echo = c.graph.echoing ? 1 : 0;
    const h = this.heard;
    out.hearCrowd = h.crowd;
    out.hearFlock = h.flock;
    out.hearLift = h.lift;
    out.hearVillage = h.village;
    out.hearExposure = h.exposure;
    out.hearEnclosed = h.enclosed;
    out.hearVista = h.vista;
    return out;
  }

  /**
   * Probe-only: the engine's main-thread cost since the meter started (the first call starts it;
   * reset starts it again). Times every frame call (update, beats, simEvent) and every scheduler pass
   * with performance.now(), and counts every node the context makes, and how many of those were made
   * inside a frame's call (DECISIONS 89 and 205: on a throttled CPU a node is the dear part). Per
   * second of wall clock. Costs nothing until it is called.
   */
  debugCpu(reset = false): Record<string, number> | null {
    const ctx = this.ctx;
    if (!ctx) return null;
    if (!this.cpu || reset) {
      if (!this.cpuWrapped) {
        this.cpuWrapped = true;
        const self = this;
        const raw = ctx as unknown as Record<string, unknown>;
        for (const name of FACTORIES) {
          const f = raw[name];
          if (typeof f !== 'function') continue;
          raw[name] = function wrapped(this: unknown, ...args: unknown[]): unknown {
            const m = self.cpu;
            if (m) {
              m.nodes++;
              if (m.depth > 0 && self.cpuInFrame) m.nodesInFrame++;
            }
            return (f as (...a: unknown[]) => unknown).apply(ctx, args);
          };
        }
      }
      this.cpu = { since: clockMs(), frameMs: 0, tickMs: 0, frames: 0, ticks: 0, nodes: 0, nodesInFrame: 0, frameMax: 0, tickMax: 0, depth: 0 };
      return { started: 1 };
    }
    const m = this.cpu;
    const s = Math.max(1e-3, (clockMs() - m.since) / 1000);
    const r = (v: number, k = 100): number => Math.round(v * k) / k;
    return {
      seconds: r(s, 10),
      frameMsPerS: r(m.frameMs / s, 1000),
      tickMsPerS: r(m.tickMs / s, 1000),
      msPerS: r((m.frameMs + m.tickMs) / s, 1000),
      nodesPerS: r(m.nodes / s),
      nodesInFramePerS: r(m.nodesInFrame / s),
      frameCallsPerS: r(m.frames / s, 10),
      ticksPerS: r(m.ticks / s, 10),
      frameMaxMs: r(m.frameMax, 1000),
      tickMaxMs: r(m.tickMax, 1000),
      musicVoices: this.core ? this.core.musicPool.active : 0,
      sfxVoices: this.core ? this.core.sfxPool.active : 0,
    };
  }

  private cpu: CpuMeter | null = null;
  private cpuWrapped = false;
  private cpuInFrame = false;

  private metered(frame: boolean, fn: () => void): void {
    const m = this.cpu;
    if (!m) {
      fn();
      return;
    }
    const outer = m.depth === 0;
    const was = this.cpuInFrame;
    if (outer) this.cpuInFrame = frame;
    m.depth++;
    const t0 = performance.now();
    try {
      fn();
    } finally {
      const ms = performance.now() - t0;
      m.depth--;
      if (outer) {
        if (frame) {
          m.frameMs += ms;
          m.frames++;
          if (ms > m.frameMax) m.frameMax = ms;
        } else {
          m.tickMs += ms;
          m.ticks++;
          if (ms > m.tickMax) m.tickMax = ms;
        }
        this.cpuInFrame = was;
      }
    }
  }

  /** Probe-only: the soundscape's counters (plays per take, whooshes, gusts) and what it hears. */
  debugScape(): { played: Record<string, number>; stats: Record<string, number>; heard: Record<string, unknown> } | null {
    const c = this.core;
    if (!c) return null;
    return { played: { ...c.scape.played }, stats: { ...c.scape.stats }, heard: { ...this.heard } };
  }

  /** Round 8, G11 (the share lane): the running context and the mix's last node, for a clip's sound; null while the
   *  context has not started (no gesture yet, or parked), and the clip is then silent. */
  clipTap(): { ctx: AudioContext; out: AudioNode } | null {
    return this.ctx && this.core && this.ctx.state === 'running' ? { ctx: this.ctx, out: this.core.graph.last } : null;
  }

  /** Probe-only: the context and the master's last node before the speakers, for a capture tap. */
  debugTap(): { ctx: AudioContext; out: AudioNode } | null {
    return this.ctx && this.core ? { ctx: this.ctx, out: this.core.graph.ceiling } : null;
  }

  /** Probe-only: an offline render of a scripted mix through the same Core (probe.ts, loaded on
   *  demand): 'cruise', 'ambience', 'stress' or 'groove'. Levels in dBFS. */
  async debugRender(kind: string, seconds?: number, opts?: import('./probe').RenderOpts): Promise<Record<string, number | number[]>> {
    const m = await import('./probe');
    return m.renderMix(kind, seconds, opts);
  }

  /**
   * The ghost choir each frame (cues.ts ChoirTracker): each ghost you pass joins the band as a voice
   * (up to three) while the director counts it riding within 150 m behind you (AudioFrame.choir;
   * without it a 30 s time to live). One that passes you back leaves with a sigh: a drop in the count
   * is held for CHOIR_HOLD_S so the retake's passedBy, a few frames behind it, still finds the voice.
   * A wipeout or the crash ends it.
   */
  private choir(frame: AudioFrame, now: number, crashed: boolean, c: Core): void {
    this.choirFromFrame = typeof frame.choir === 'number' && Number.isFinite(frame.choir);
    const r = this.choirs.frame(frame.choir, now, crashed);
    c.music.setChoir(r.n, now, r.retaken);
  }

  /** Accents: internal lifts on the drive for the beats that should swell the band for a moment. */
  private accentFor(b: Beat, now: number): void {
    let amt = 0;
    let at = now;
    switch (b.type) {
      case 'callout':
        if (b.say.tone === 'big') amt = 0.06;
        break;
      case 'stomp':
        amt = Math.min(0.12, 0.06 + 0.02 * Math.max(0, b.streak - 1));
        break;
      case 'driftRelease':
        if (b.tier >= 3) amt = 0.06;
        break;
      case 'bank':
        if (b.points >= 1500) {
          amt = 0.08;
          // On the figure's landing (the slam), not as the roll starts.
          // (sfx.ts bankLandDelay, read from cues.ts: the effects stay in the engine's own chunk, core.ts.)
          at = now + bankRoll(b).land;
        }
        break;
      case 'km':
        amt = 0.06;
        break;
      case 'stage':
        amt = 0.12;
        break;
      case 'marquee':
        // The band swells into a set piece (and a little out of a clean one).
        amt = b.phase === 'enter' ? 0.16 : b.clean ? 0.08 : 0;
        break;
      case 'legend':
        // A legend lifts the band as the rider reaches it (its own cue has the moment it is said).
        if (b.phase === 'start') amt = 0.14;
        break;
      case 'flow':
        if (b.phase === 'in') amt = 0.1;
        break;
      case 'duel':
        if (b.phase === 'won') amt = 0.08;
        break;
      case 'grudgeSettled':
        amt = 0.12;
        break;
      default:
        break;
    }
    if (amt <= 0) return;
    if (at <= now) this.accent = Math.min(ACCENT_MAX, this.accent + amt);
    else this.accents.push({ at, amt });
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.timer !== null) clearInterval(this.timer);
    if (this.suspendTimer !== null) clearTimeout(this.suspendTimer);
    this.timer = null;
    this.suspendTimer = null;
    try {
      this.core?.dispose();
      this.store?.dispose();
    } catch {
      // Tearing down: nothing useful to do.
    }
    if (this.ctx) quiet(this.ctx.close());
    this.core = null;
    this.ctx = null;
  }

  // ---------------------------------------------------------------- internals

  /** A new AudioContext, or null (and the engine marked unavailable) where there is none to make. */
  private newContext(): AudioContext | null {
    const g = globalThis as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
    const Ctor = g.AudioContext ?? g.webkitAudioContext;
    if (!Ctor) {
      this.unavailable = true;
      return null;
    }
    try {
      return new Ctor({ latencyHint: 'interactive' });
    } catch {
      try {
        return new Ctor();
      } catch {
        this.unavailable = true;
        return null;
      }
    }
  }

  /**
   * Round 10, the load lane: the context and the Core made in the idle time before the first tap, once the samples
   * are (prepareAudio), so the tap only resumes the context (unlock). Making a context opens the audio device: 40 to
   * 490 ms on the first tap on this laptop, which is what that tap cost. A browser makes a context made before a
   * gesture suspended (Chrome says so in its console, as a warning); one that would let it run (autoplay allowed) has
   * it suspended here until the tap, so nothing sounds before one, as before. A tap that comes first makes it, as
   * every tap did before.
   */
  /** Round 10, the load lane: the heavy half, its samples, then the context and the Core, all in the idle time once the
   *  title is up (the app queues it, later.ts), so a tap only resumes the context. */
  prepare(): Promise<void> {
    // (Round 11, the smooth3 lane: the context first, then the samples. Its making is the device opening, 310 to 324 ms
    // that nothing can slice (notes/r11-smooth3.md 4); after the samples, a tap in the title's first seconds found none
    // and made it in its own gesture. Its Core still waits on the samples, as below.)
    const early = this.earlyContext();
    return prepareAudio().then(() => early);
  }

  /** Round 11, after the sitting (DECISIONS 447): the samples asked of the worker as the app starts, off the page's
   *  thread, so they are made long before a Ride (samplesOff). */
  makeSamples(): void {
    const g = globalThis as unknown as { AudioContext?: unknown; webkitAudioContext?: unknown };
    // (A browser with no WebAudio plays no sound: no samples for it.)
    if (this.disposed || this.unavailable || !(g.AudioContext ?? g.webkitAudioContext)) return;
    void samplesOff();
  }

  /** A gesture's Core whose samples the worker is still making: built as they come, in the next idle moment, so the
   *  run the gesture starts is not held up by it (as create()'s before its chunk). Sounds asked for until then are
   *  dropped, as before any Core. */
  private coreWaits = false;
  private coreWhenMade(): void {
    const ctx = this.ctx;
    if (!ctx || this.coreWaits) return;
    this.coreWaits = true;
    void readyFor(ctx.sampleRate)
      .then(() => loadAudioCore())
      .then(() =>
        onIdle(() => {
          this.coreWaits = false;
          if (this.ctx === ctx && !this.core && !this.disposed) this.buildCore();
        }),
      );
  }

  private earlyContext(): Promise<void> {
    if (this.ctx || this.disposed || this.unavailable || this.gestured) return Promise.resolve();
    const ctx = this.newContext();
    if (!ctx) return Promise.resolve();
    this.ctx = ctx;
    this.store?.setRate(ctx.sampleRate);
    // (Round 10, the main lane, DECISIONS 429: the Core starts its beds' and voices' sources as it is built, and Chrome
    // prints its autoplay warning for every source started in a context it has held, 17 of them on a first visit (the
    // qa lane). So the Core goes into a context made running, which is suspended here and starts nothing; into a held
    // one it goes in the first gesture (unlock), and the one warning left is the context's own.)
    const allowed = ctx.state === 'running';
    const held = allowed && !this.gestured ? Promise.resolve(ctx.suspend()).catch(() => undefined) : Promise.resolve();
    // (Round 11, after the sitting: a context at another rate than guessed has the worker make its own, samplesOff.)
    if (ctx.sampleRate !== SAMPLE_RATE_GUESS) void samplesOff(ctx.sampleRate);
    return held.then(
      () =>
        new Promise<void>((done) =>
          onIdle(() => {
            if (!this.disposed && this.ctx === ctx)
              void readyFor(ctx.sampleRate)
                .then(() => loadAudioCore())
                .then(() => this.ctx === ctx && !this.core && !this.disposed && (allowed || this.gestured) && this.buildCore());
            done();
          }),
        ),
    );
  }

  private create(): boolean {
    const ctx = this.newContext();
    if (!ctx) return false;
    this.ctx = ctx;
    this.store?.setRate(ctx.sampleRate);
    // (Round 10, the load lane: the heavy half is a chunk of its own, core.ts; a gesture before it lands makes the
    // context, and the Core is built into it the moment it does, buildCore.)
    // (Round 11, after the sitting, DECISIONS 447: and its samples, where the worker is making them, coreWhenMade.)
    if (ctx.sampleRate !== SAMPLE_RATE_GUESS) void samplesOff(ctx.sampleRate);
    if (coreMod && samplesComing(ctx.sampleRate)) {
      this.coreWhenMade();
      return true;
    }
    if (coreMod) return this.buildCore();
    // (A tap that comes before it: the Core is built in the next idle moment once the chunk is in, so the run that tap
    // starts is not held up by it.)
    // (Round 11, the smooth3 lane: and once its samples are made, a few milliseconds an idle moment, prepareAudio. A tap
    // before them had the Core make its own in that one idle moment: 240 to 249 ms, in the run's first second,
    // notes/r11-smooth3.md 4. The chunk asked for again after, as before, should its fetch have failed.)
    void readyFor(ctx.sampleRate)
      .then(() => loadAudioCore())
      .then(() => onIdle(() => this.ctx && !this.core && !this.disposed && this.buildCore()));
    return true;
  }

  /** The Core into the context made: everything a sound plays through, set to what the game has asked for so far. */
  private buildCore(): boolean {
    const ctx = this.ctx;
    const mod = coreMod;
    if (!ctx || !mod || this.core) return !!this.core;
    let core: Core;
    try {
      core = new mod.Core(ctx, takeSamples(ctx.sampleRate));
    } catch (err) {
      this.warn(err);
      quiet(ctx.close());
      this.ctx = null;
      this.unavailable = true;
      return false;
    }
    this.core = core;
    if (this.store) {
      this.store.setRate(ctx.sampleRate);
      core.music.store = this.store;
    }
    this.applyVolumes(true);
    core.graph.mute.gain.value = this.mutes.size > 0 ? 0 : 1;
    core.music.setTarget(this.scene, this.mood, this.biome, this.course);
    core.ambience.setScene(this.scene, ctx.currentTime);
    core.scape.setTier(this.tier);
    core.scape.setMood(this.mood, this.biome);
    core.scape.setScene(this.scene, ctx.currentTime);
    if (this.mirrored) core.graph.mirror(true);
    core.scape.setOpenness(this.openK);
    // The moment a parked context runs again, the UI sounds asked for while it resumed play (the
    // scheduler tick does the same, for a browser without the event).
    if (typeof ctx.addEventListener === 'function') ctx.addEventListener('statechange', () => this.flushResumed());
    this.timer = setInterval(() => this.tick(), TICK_MS);
    if (this.mutes.size > 0) this.applyMute();
    return true;
  }

  private tick(): void {
    if (this.cpu) this.metered(false, () => this.tickNow());
    else this.tickNow();
  }

  private tickNow(): void {
    const ctx = this.ctx;
    const c = this.core;
    if (!ctx || !c || ctx.state !== 'running') return;
    this.started = true;
    this.flushResumed();
    try {
      c.tick(ctx.currentTime, LOOKAHEAD);
    } catch (err) {
      this.warn(err);
    }
  }

  /** The context runs again after an unmute: the UI sounds asked for while it resumed play now, each
   *  as late as it waited (a timeline sound keeps its time); one asked for more than RESUME_LATE_MS
   *  ago is dropped, a coin that late no longer belongs to its picture. */
  private flushResumed(): void {
    const ctx = this.ctx;
    const c = this.core;
    if (!ctx || !c || ctx.state !== 'running') return;
    const now = clockMs();
    if (this.reviveWaiting >= 0) {
      const waited = now - this.reviveWaiting;
      this.reviveWaiting = -1;
      if (waited <= RESUME_LATE_MS && this.mutes.size === 0) {
        try {
          c.sfx.event({ type: 'revive' }, ctx.currentTime + START_LEAD);
        } catch (err) {
          this.warn(err);
        }
      }
    }
    if (this.resumeQueue.length === 0) return;
    const asks = this.resumeQueue.splice(0);
    for (const a of asks) {
      const waited = now - a.at;
      if (waited - a.delay * 1000 > RESUME_LATE_MS) continue;
      this.ui(a.name, a.detail, Math.max(0, a.delay - waited / 1000));
    }
  }

  /** An unmute's resume of the context it parked is under way (and nothing mutes it again). */
  private resuming(ctx: AudioContext): boolean {
    return this.mutes.size === 0 && ctx.state !== 'running' && clockMs() < this.unmuteUntil;
  }

  /** iOS only routes WebAudio to the speaker after a buffer starts inside a gesture. */
  private prime(ctx: AudioContext): void {
    const s = ctx.createBufferSource();
    s.buffer = ctx.createBuffer(1, 1, 22050);
    s.connect(ctx.destination);
    s.onended = () => s.disconnect();
    s.start(0);
    this.primed = true;
  }

  /** One-shots are skipped while muted (silent anyway, and they would pile up in a suspended
   *  context). Right after unlock() asks to resume, they are kept: they play as it starts. */
  private live(ctx: AudioContext): boolean {
    if (this.mutes.size > 0) return false;
    return ctx.state === 'running' || clockMs() < this.resumeUntil;
  }

  private applyVolumes(immediate: boolean): void {
    const c = this.core;
    const ctx = this.ctx;
    if (!c || !ctx) return;
    // Start from the settled values on creation, ramp afterwards.
    const now = immediate ? 0 : ctx.currentTime;
    c.graph.setMaster(this.volumes.master, now);
    c.graph.music.setLevel(this.volumes.music, now);
    c.graph.sfx.setLevel(this.volumes.sfx, now);
    c.music.enabled = this.volumes.music > 0.001;
  }

  private applyMute(): void {
    const ctx = this.ctx;
    const c = this.core;
    if (!ctx || !c) return;
    const muted = this.mutes.size > 0;
    const parked = ctx.state !== 'running';
    try {
      // A parked context opens in about 10 ms instead of 30 (it rendered nothing meanwhile, so there
      // is nothing to click against): a coin asked for as it resumes starts 6 ms in and keeps its ting.
      c.graph.setMuted(muted, ctx.currentTime, !muted && parked ? UNMUTE_PARKED_TAU : undefined);
      if (muted) {
        c.sfx.clearPending();
        this.resumeUntil = 0;
        this.unmuteUntil = 0;
        this.resumeQueue.length = 0;
        this.reviveWaiting = -1;
        this.armSuspend();
      } else {
        this.clearSuspend();
        // A context the mute parked takes a moment to run again (50 to 90 ms on a desktop, 200 on a
        // phone, more under load), and the UI sounds asked for meanwhile are the point of the unmute:
        // the doubled gifts' coin as the rewarded ad closes. They wait (resumeQueue) and play the
        // moment it runs, or not at all if that comes more than RESUME_LATE_MS after the ask; built
        // into the parked context instead, every one would fire at once however late it resumed. Only
        // on a context that has run: one that never started waits for a gesture (unlock()), so
        // nothing piles up for a later tap. (Run sounds stay dropped until it runs: frames keep
        // coming, and a parked clock would stack them all on its first block.)
        if (parked && this.started) this.unmuteUntil = clockMs() + RESUME_GRACE_MS;
        // Unconditional: a suspend() requested a moment ago can still report 'running' until it
        // settles, and resume() queued after it wins. On a running context it is a no-op. (Round 10: never
        // before the first gesture, so a context made early stays silent until one, earlyContext.)
        if (this.gestured) quiet(ctx.resume());
      }
    } catch (err) {
      this.warn(err);
    }
  }

  private clearSuspend(): void {
    if (this.suspendTimer === null) return;
    clearTimeout(this.suspendTimer);
    this.suspendTimer = null;
  }

  /** Suspends the context after it has stayed muted for SUSPEND_AFTER_MS. */
  private armSuspend(): void {
    this.clearSuspend();
    this.suspendTimer = setTimeout(() => {
      this.suspendTimer = null;
      if (this.ctx && this.mutes.size > 0 && this.ctx.state === 'running') quiet(this.ctx.suspend());
    }, SUSPEND_AFTER_MS);
  }

  private warn(err: unknown): void {
    if (this.warned) return;
    this.warned = true;
    console.warn('[audio] disabled part of the sound after an error', err);
  }
}
