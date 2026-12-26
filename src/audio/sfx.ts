import type { Beat, BeatOf } from '../game/beats';
import { ChaosEvent } from '../sim/chaos';
import type { StyleKind } from '../sim/scoring';
import type { CrashCause, LandQuality, SimEvent, TakeoffKind } from '../sim/sim';
import { BIG_DROP_S, UiOnce, bankRoll, stormCascade } from './cues';
import type { UiSound } from './engine';
import type { Bus } from './graph';
import { crumble, fmBell, mallet, pad, ping, pluck, puff, thump, whoosh } from './instruments';
import { type Motif, motifFor } from './motifs';
import { PieceSounds } from './piecesounds';
import type { Prerender } from './prerender';
import type { SledSoundId } from './sledsounds';
import { BRIGHT_ARP, BRIGHT_VOICING, Key, brightRoot, fit, ladder, ladderIndexOf, mtof } from './theory';
import { charmFamily } from '../sim/charms';
import { winFamily, type WinFamily } from '../game/winbeat';
import { TRICK } from '../sim/tricks';
import { PRIO, Voice, VoicePool, bandComp, clamp, perc, rand, swell } from './voices';

// One-shot sound effects for sim events, the run's named moments (beats) and UI. Every tonal reward
// is drawn from the current key's pentatonic ladder (see theory.ts), so rewards harmonise with
// whatever the soundtrack plays.
//
// Beats and raw sim events meet here. The engine hands over a frame's beats BEFORE its raw events,
// so the beats leave context for the raw sounds (the stomp streak for the perfect-landing chord, a
// near miss's side and grade, which banks the beat already voiced); sounds only a beat can name
// (pass words, chimes, stings) play straight from the beat.

/** Style notes are spaced this far apart when several land on one tick, so they arpeggiate. */
const STYLE_GAP = 0.06;
/** Every one-shot sound's level (about -4 dB): the notifications sat over the band and drowned the
 *  song. The ambience bed shares the bus but not this trim, so the wind keeps its level. */
export const SFX_TRIM = 0.63;
/** How deep the band dips under a perfect landing, a big bank and the other everyday rewards (1 =
 *  no dip). The deliberate gaps (the crash, a big bank's drop, the avalanche escape) keep theirs. */
const DUCK_STOMP = 0.82;
const DUCK_BANK = 0.88;
/** Parts of a sound starting further ahead than this are built by a later scheduler pass, so a
 *  big reward spreads its node creation over several frames instead of hitching one. */
const DEFER = 0.08;
/** Sounds on a timeline the picture keeps (the reveal, the results card, a big bank's drop and
 *  slam) are built this far ahead instead: the scheduler runs on a 25 ms main-thread timer, and a
 *  busy frame can stall it for 150 ms or more, which would play a part built at DEFER late. */
const TIMELINE_LEAD = 0.25;
/** A bank's roll (tiers 1 to 3) climbs these pentatonic ladder steps, lo on the first count step and
 *  hi on the last; its timing is the HUD's (cues.ts bankRoll, from src/game/stake.ts). */
const ROLL_LADDER: readonly { lo: number; hi: number }[] = [
  { lo: 0, hi: 0 },
  { lo: 4, hi: 9 },
  { lo: 3, hi: 12 },
  { lo: 2, hi: 15 },
];
/** The drop: the band cuts out this long before a big bank's slam. */
export const DROP_S = 0.22;
/** The roll's count steps that fall inside the drop tick this much quieter (about -12 dB). */
const DROP_TICK = 0.25;
/** The avalanche escape: the band drops out this long, then the fanfare and the slam land. */
export const ESCAPE_DROP_S = 0.45;
/** Your best's gold-white pair rings at most once in this long (s): a back-and-forth with your best
 *  ghost outside a duel (whose passes are muted) does not ring it on every swap. */
const GOLD_GAP_S = 4;
/**
 * 'Flow broken's pfft: pink noise through a lowpass closing from 3 kHz to 900 Hz (level, start, end,
 * decay for instruments.puff). A breath out, above the thuds, scrapes and bells it lands with: the old
 * 900 to 260 Hz puff sat in the same 200 to 800 Hz as a sketchy landing, a broken streak's bell, a
 * bump and the band, and stayed under them in every 10 ms octave cell (best cell -1.3 to +0.8 dB
 * over the rest, +2.4 to +3.4 dB on the mix). Now its best cell is the 1.6 kHz band, +3.4 to +5.6 dB
 * over the rest and +5.1 to +6.7 dB on the mix (probe snuffSketchy / snuffBroken / snuffBump, the
 * director's own lists, the moment's bed averaged over 8 renders, median of 3), adding -0.2 to +0.2
 * dB to the moment's peak.
 */
const SNUFF_PFFT = { amp: 0.18, f0: 3000, f1: 900, tau: 0.06 } as const;
/** On a sketchy landing the pfft waits this long (s) for the landing's thud and scrape (and a broken
 *  streak's falling bell) to pass, and the band dips to SNUFF_SKETCHY_DUCK under it for a moment (a
 *  0.16 s hold, 0.3 s back): at once it was masked there (+1.5 and -3.8 dB over the rest, +3.8 and
 *  +1.5 dB on the mix, against +5.4 and +4.1, +6.5 and +5.5 dB). After a bump it lands at once. */
const SNUFF_SKETCHY_S = 0.16;
const SNUFF_SKETCHY_DUCK = 0.6;
/** 'In the flow' stopped by a snuff or a crash fades with this time constant (s). */
const FLOW_CUT_TAU = 0.03;

/** Seconds from a bank beat to the moment its figure lands (the HUD's punch; the slam on tiers 2
 *  and 3), 0 for a bank the HUD does not roll. */
export function bankLandDelay(b: { tier: number; points: number; mult: number; origin: number }): number {
  return bankRoll(b).land;
}

/** A gift pickup's second and third bells and its jingle start this far in (s). */
export const GIFT_SECOND = 0.055;
export const GIFT_THIRD = 0.11;
const GIFT_JINGLE = 0.05;
/** A gift's length (s): its last bell's attack and decay to -48 dB (instruments.perc), the third for a
 *  gift worth 5 or more. */
export const GIFT_S = GIFT_SECOND + 0.002 + 0.42 * 5.5;
export const GIFT_BIG_S = GIFT_THIRD + 0.002 + 0.6 * 5.5;
/** Where a gift's bells start (s): a take plays only where each lands on the frame it did in the
 *  render (prerender.ts). */
export const GIFT_STARTS: readonly number[] = [0, GIFT_SECOND];
export const GIFT_BIG_STARTS: readonly number[] = [0, GIFT_SECOND, GIFT_THIRD];

/** A gift pickup's take key (prerender.ts): its three MIDI notes, 7 bits each (the third 0 for a
 *  gift worth under 5). A number, so asking for a take allocates nothing. */
export function giftKey(m1: number, m2: number, m3: number): number {
  return (m1 << 14) | (m2 << 7) | m3;
}

/**
 * A gift pickup's parts: two FM bells two ladder steps apart, and for a gift worth 5 or more
 * (f3 > 0) a third bell two steps higher and a jingle. `later` builds the third bell from a later
 * scheduler pass on a live voice (Sfx.at); null builds it at once (a render, prerender.ts).
 */
export function giftParts(v: Voice, t: number, f1: number, f2: number, f3: number, later: ((t: number, fn: (t: number) => void) => void) | null): void {
  fmBell(v, t, f1, 0.09, 0.22, 2, 1);
  fmBell(v, t + GIFT_SECOND, f2, 0.1, 0.42, 2, 1);
  if (f3 > 0) {
    const third = (tn: number): void => void fmBell(v, tn, f3, 0.09, 0.6, 3.5, 1.3);
    if (later) later(t + GIFT_THIRD, third);
    else third(t + GIFT_THIRD);
    v.buffer(v.bank.jingle, t + GIFT_JINGLE, t + 0.5, v.gain(0.14, v.out), 1.1, false);
  }
}

// Round 8 (the lowperf lane): the duel heartbeat (about twelve nodes a beat, a beat every quarter note) and the
// fuse tick (six, up to every 16th) play from rendered takes too (prerender.ts), as the gifts do: a voice, its out and
// one source. Both are linear in their loudness, so a take is rendered at unit loudness and played through a voice
// set to the beat's own. Their noise starts at a random place in the bank's loop, so each sound keeps PULSE_TAKES
// takes, each with its own, and takes turns among them.
/** Takes kept a pulse (each its own noise). */
export const PULSE_TAKES = 4;
/** A heartbeat's take: the lub, the dub a 16th later (`dur`), and the dub's tail. */
export const HEART_TAIL = 0.34;
/** A fuse tick's take: the ping's tail. */
export const FUSE_S = 0.125;

/** A heartbeat's take key: its 16th's length (to 0.1 ms) and which of its takes. */
export function heartKey(dur: number, n: number): number {
  return 0x4000000 + (n % PULSE_TAKES) * 0x100000 + Math.round(dur * 10000);
}

/** A fuse tick's take key: its pitch (to 0.1 Hz), its step on the ladder (0 to 4) and which of its takes. */
export function fuseKey(f: number, step: number, n: number): number {
  return 0x8000000 + (n % PULSE_TAKES) * 0x100000 + step * 0x20000 + Math.round(f * 10);
}

/** A fuse tick's click against its ping at a ladder step's own fuse (step / 4): the live tick's ratio at any fuse
 *  in that step to within 1.3%, about 38 dB under the click. */
export function fuseClickK(step: number): number {
  const f = step / 4;
  return (0.012 + 0.008 * f) / (0.026 + 0.02 * f);
}

/** A heartbeat at unit loudness: a lub on t, the dub `dur` later (`later` builds it from a later scheduler pass on a
 *  live voice; null builds it at once, for a render). */
export function heartParts(v: Voice, t: number, dur: number, later: ((t: number, fn: (t: number) => void) => void) | null): void {
  thump(v, t, 58, 44, 1, 0.05);
  puff(v, t, 0.35, 320, 120, 0.035, v.bank.brown);
  const dub = (tn: number): void => {
    thump(v, tn, 52, 40, 0.8, 0.06);
    puff(v, tn, 0.28, 280, 110, 0.04, v.bank.brown);
  };
  if (later) later(t + dur, dub);
  else dub(t + dur);
}

/** A fuse tick at unit loudness: a ping at f and a click `clickK` as loud. */
export function fuseParts(v: Voice, t: number, f: number, clickK: number): void {
  ping(v, t, f, 1, 0.022);
  tickClick(v, t, clickK);
}

/** A tick of noise high-passed at 4 kHz (the bank's clickNoise, filtered once, not per click). */
export function tickClick(v: Voice, t: number, amp: number): void {
  const g = v.gain(0, v.out);
  const e = perc(g.gain, t, amp, 0.0005, 0.003);
  v.buffer(v.bank.clickNoise, t, e, g);
}

/** What the cues read from the band (music.ts Music). */
export interface Band {
  grid(): { t0: number; dur: number } | null;
  chord(): { root: number; tones: readonly number[] } | null;
  landing(): { t: number; kind: string } | null;
  /** When the band last landed a drop (AudioContext time, -Infinity before any). */
  readonly landedAt: number;
  /** The hook's head as MIDI pitches and lengths in seconds, in the key playing (plus `lift` semitones). */
  head(lift: number): { m: number; at: number; dur: number }[];
  /** The main theme's opening bar the same way (the finish's fanfare). */
  theme(): { m: number; at: number; dur: number }[];
  readonly drums: { taiko: AudioBuffer; crash: AudioBuffer; boom: AudioBuffer };
  /** The produced score is playing (round 7): its finale is the finish's fanfare. */
  readonly produced?: boolean;
  /** A set piece's stinger in the course's own style, on the score's next beat at or after t. False when
   *  it cannot play one (the live band, or not decoded): the live cue plays. */
  stinger?(verb: string, t: number): boolean;
}

interface Job {
  t: number;
  v: Voice | null;
  fn: (t: number) => void;
  lead: number;
}

/** A rider's motif is not played again within this long (s). */
const MOTIF_GAP_S = 12;

const panOf = (dx: number, span: number, fallback: number): number => (dx !== 0 && Number.isFinite(dx) ? clamp(dx / span, -0.8, 0.8) : fallback);

export class Sfx {
  private styleNext = 0;
  private giftStreak = 0;
  private lastGift = -10;
  private readonly jobs: Job[] = [];
  // Frame context from the beats, read by this frame's raw events.
  /** The stomp streak the perfect-landing chord climbs by. */
  private streak = 1;
  private readonly nearQueue: Array<{ whisker: boolean; side: number }> = [];
  private readonly bumpSides: number[] = [];
  /** Banks a beat already voiced this frame (the raw comboBank then plays nothing). */
  private bankBeats = 0;
  /** Ghosts whose duel result sounded this frame: their 'duelWon' pass skips its brass, and the
   *  'pulled away' news after a lost duel stays quiet (the duel's own sigh says it). */
  private readonly duelWon = new Set<number>();
  private readonly duelLost = new Set<number>();
  /** This frame's list holds a crash (or the combo it lost), or a bump (its beat or a bump bank). */
  private frameCrash = false;
  private frameBump = false;
  /** 'In the flow' while it can still be stopped: its voices, and whether a snuff or a crash cut it. */
  private flowLive: { voices: Voice[]; cut: boolean } | null = null;
  /** The snuff's pfft waiting to land (its token), or null. */
  private snuffDue: object | null = null;
  /** Round 8 (speed): Spirit Flow's bed while a level is held (its voice, its noise's level and band, the high air's
   *  level, and the source to stop), and when the last level step sounded. */
  private flowBed: { v: Voice; g: GainNode; bp: BiquadFilterNode; air: GainNode; src: AudioBufferSourceNode[]; end: number } | null = null;
  private flowStepAt = -10;
  /** Probe-only: the snuff's delay (s), level (x SNUFF_PFFT's), music duck and lowpass sweep and decay,
   *  to tune it; and the snuff without its pfft (everything else it does), the masker it is read
   *  against. */
  snuffTweak: { delay: number; amp: number; duck: number; f0?: number; f1?: number; tau?: number } | null = null;
  snuffMute = false;
  /** UI sounds already scheduled: the same one asked for twice at one moment plays once. */
  private readonly once = new UiOnce();
  // Grid pulses: the last time each was scheduled.
  private fuseLast = -1;
  private heartLast = -1;
  /** When your best's gold-white pair last rang (a back-and-forth with it rings once per gap). */
  private goldAt = -10;
  /** The ambience bed's drop (Core wires it to ambience.dip): a gap only reads as a gap when the
   *  wind goes with the band. */
  bed: ((t: number, hold: number, depth: number) => void) | null = null;
  /** Rendered takes of fixed sounds (Core wires its Prerender): a gift pickup plays as one source. */
  renders: Prerender | null = null;
  /** The band (Core wires its Music): the grid the tonal cues land on, the chord they pick tones from, the
   *  landing a stage line or the finish lines up with, and the hook's head the set pieces' stingers quote. */
  band: Band | null = null;
  /** The sidechain is live (the master chain loaded): the music gives way under the effects by itself, so
   *  the everyday ducks (a stomp, a big bank) are left to it. */
  sidechained = false;
  /** The garage's sled sound: the timbre of your own landings (never a cue's). */
  sled: SledSoundId = 'runners';
  /** Round 11 (the course1 lane): the set pieces' own sounds (piecesounds.ts), made on first use. */
  private piecesSnd: PieceSounds | null = null;
  private get pieces(): PieceSounds {
    return (this.piecesSnd ??= new PieceSounds({
      ctx: this.ctx,
      voice: (t, send, pan, level, prio) => this.voice(t, send, pan, level, prio),
      at: (v, t, fn) => this.at(v, t, fn),
      note: (i) => this.note(i),
      chordNote: (i) => this.chordNote(i),
      root: (floor) => brightRoot(this.key(), floor),
      onGrid: (t, every, wait) => this.onGrid(t, every, wait),
      runGap: (d) => this.runGap(d),
      brass: (v, t, notes, dur, amp) => this.brass(v, t, notes, dur, amp),
      knock: (v, t, f, amp) => this.knock(v, t, f, amp),
      shimmer: (t, count, from, amp) => this.shimmer(t, count, from, amp),
      cued: (name) => this.cued(name),
    }));
  }

  constructor(
    private readonly ctx: BaseAudioContext,
    private readonly pool: VoicePool,
    private readonly bus: Bus,
    private readonly key: () => Key,
    private readonly music: Bus | null = null,
  ) {}

  reset(): void {
    this.motifAt.clear();
    this.styleNext = 0;
    this.giftStreak = 0;
    this.lastGift = -10;
    this.streak = 1;
    this.fuseLast = -1;
    this.heartLast = -1;
    this.goldAt = -10;
    this.flowLive = null;
    this.snuffDue = null;
    this.stopFlowBed(this.ctx.currentTime);
    this.flowStepAt = -10;
    this.piecesSnd?.machineOff(this.ctx.currentTime);
    // (Round 12, b1, the critics' review: a close finish's held note and its verdict, still to come 2.5 s after the line, end
    // with the run they belonged to: a skip and a quick run again played the verdict over the next run's start.)
    this.closeVoice?.fadeOut(this.ctx.currentTime, 0.05);
    this.closeVoice = null;
    this.frame();
  }

  /** Start of a frame's beats: clears the context the previous frame's beats left, and notes what the
   *  whole list holds (a beat early in it can depend on one later: a snuff pushed before its crash). */
  frame(list?: readonly Beat[]): void {
    this.nearQueue.length = 0;
    this.bumpSides.length = 0;
    this.bankBeats = 0;
    this.duelWon.clear();
    this.duelLost.clear();
    this.frameCrash = false;
    this.frameBump = false;
    if (!list) return;
    for (const b of list) {
      if (b.type === 'crash' || b.type === 'comboLost') this.frameCrash = true;
      else if (b.type === 'bump' || (b.type === 'bank' && b.bump)) this.frameBump = true;
      // (Spirit Flow's bed ends with the run: the line crossed, or a crash.)
      if (b.type === 'finish' || b.type === 'crash') this.stopFlowBed(this.ctx.currentTime);
      // (Round 11: a set piece's machine is let go at the line; the course2 lane: and at a crash, which ends the run.)
      if (b.type === 'finish' || b.type === 'crash') this.piecesSnd?.machineOff(this.ctx.currentTime);
    }
  }

  /** Round 11 (the course2 lane): a run left for the title or the results (a quit): a set piece's machine still held is
   *  let go (AudioEngine.setScene; a new run's reset() does the same). Held, it went on under the title for up to 40 s. */
  letGo(t: number): void {
    this.piecesSnd?.machineOff(t);
  }

  /** Probe: the set pieces' own sounds (probe.ts renderPieces). */
  get pieceSounds(): PieceSounds {
    return this.pieces;
  }

  /** Drops deferred parts, so a reward cut off by a mute (an ad) does not finish after it. */
  clearPending(): void {
    this.jobs.length = 0;
    this.once.clear();
  }

  /** Runs fn(t) at t: now if t is close, else from a later scheduler pass (cancelled by clearPending). */
  schedule(t: number, fn: (t: number) => void): void {
    this.later(t, fn);
  }

  /** Scheduler pass: build deferred parts that are now close. */
  flush(now: number): void {
    for (let i = 0; i < this.jobs.length; ) {
      const j = this.jobs[i];
      if (j.t - now < j.lead) {
        this.jobs.splice(i, 1);
        if (!j.v || !j.v.dead) j.fn(Math.max(j.t, now + 0.005));
      } else i++;
    }
  }

  event(e: SimEvent, t: number): void {
    switch (e.type) {
      case 'takeoff':
        this.takeoff(e.kind, e.vy, t);
        break;
      case 'land':
        this.land(e.quality, e.impact, e.halfTurns + e.flips * 2, e.late, t);
        if (e.airtime >= BIG_DROP_S) this.bigDrop(e.airtime, e.impact, t);
        break;
      case 'crash':
        this.crash(e.cause, t);
        break;
      case 'style':
        this.style(e.kind, e.chain, e.mult, t, e.side);
        if (e.trick) this.trick(e.trick, e.tier ?? 0, e.halfTurns ?? 0, e.flips ?? 0, e.late === true, e.fresh === true, t);
        else if (e.kind === 'showdown') this.showdownWon(t);
        else if (e.kind === 'steal') this.steal(t);
        break;
      case 'grab':
        this.grab(e.phase, e.tier, e.side, e.trick, t);
        break;
      case 'comboBank':
        // Voiced by its bank beat (the roll and the drop); the arpeggio is the fallback.
        if (this.bankBeats > 0) this.bankBeats--;
        else {
          this.bank(e.points, t);
          if (e.points >= 1500 && this.music && !this.sidechained) this.music.duck(DUCK_BANK, t, 0.3, 0.3);
        }
        break;
      case 'comboLost':
        this.lost(e.points, t);
        break;
      case 'light':
        // A spirit light rings the same climbing ladder a gift did; a great one adds its third bell.
        this.gift(e.value >= 3 ? 5 : 1, t);
        break;
      case 'lantern':
        this.lanternLit(e.cells, t);
        break;
      case 'dash':
        if (e.phase === 'start') this.dashStart(t);
        else this.dashEnd(t);
        break;
      case 'ward':
        this.ward(t);
        break;
      case 'skyGate':
        this.skyGate(t);
        break;
      case 'bump':
        this.bump(t);
        break;
      case 'smash':
        this.smash(t);
        break;
      case 'drift':
        this.drift(e.phase, e.tier, t);
        break;
      case 'boost':
        this.boost(e.amount, e.source, t);
        break;
      case 'chaos':
        this.chaos(e.phase, e.event, t);
        break;
      case 'revive':
        this.revive(t);
        break;
      case 'flow':
        this.flowLevel(e.level, e.from, t);
        break;
    }
    if (this.music) this.duckFor(e, this.music, t);
  }

  /** The music bus dips under the moments that need the room. */
  private duckFor(e: SimEvent, duck: Bus, t: number): void {
    switch (e.type) {
      case 'crash':
        // The crash beat: a hard duck for a quarter second, then the crash's own dip and recovery.
        duck.duckSeq(t, 0.12, 0.25, 0.3, 0.7, 0.9);
        break;
      case 'land':
        if (e.quality === 'perfect') {
          if (!this.sidechained) duck.duck(DUCK_STOMP, t, 0.18, 0.25);
        }
        else if (e.airtime >= BIG_DROP_S) duck.duck(0.72, t, 0.2, 0.35);
        break;
      case 'chaos':
        if (e.phase === 'warn') duck.duck(0.7, t, e.event === ChaosEvent.Avalanche ? 2.8 : 1.4, 0.6);
        else if (e.phase === 'success') {
          // Outran the avalanche: the band drops out (wind and the fading rumble left), then slams
          // back with the fanfare.
          if (e.event === ChaosEvent.Avalanche) {
            duck.duck(0.02, t, ESCAPE_DROP_S, 0.04, 0.008);
            this.bed?.(t, ESCAPE_DROP_S, 0.3);
          }
          else duck.duck(0.7, t, 1, 0.6);
        }
        break;
      case 'revive':
        duck.duck(0.75, t, 0.8, 0.5);
        break;
      default:
        break;
    }
  }

  /**
   * A UI sound at time t. One far enough ahead (the reveal and results timelines) waits in the job
   * list until its moment, so clearPending() can still drop it; `onStart` runs as it is built (the
   * engine's music duck for the big chimes, so a cancelled sound leaves no duck behind). The same
   * sound asked for again at the same moment (within UI_SAME_S: the app's own call and a cue helper's
   * for one coin, say) plays once.
   */
  ui(name: UiSound, detail: number, t: number, onStart?: (t: number) => void): void {
    if (!this.once.admit(name, t, this.ctx.currentTime)) return;
    const d = Number.isFinite(detail) ? Math.max(0, Math.floor(detail)) : 0;
    this.later(
      t,
      (tt) => {
        onStart?.(tt);
        this.uiNow(name, d, tt);
      },
      TIMELINE_LEAD,
    );
  }

  private uiNow(name: UiSound, d: number, t: number): void {
    switch (name) {
      case 'tap': {
        const v = this.voice(t, 0.05);
        mallet(v, t, this.note(7), 0.07, 0.06);
        this.click(v, t, 0.025);
        break;
      }
      case 'confirm': {
        const v = this.voice(t, 0.12);
        mallet(v, t, this.note(5), 0.085, 0.09);
        mallet(v, t + 0.055, this.note(7), 0.1, 0.15);
        break;
      }
      case 'back': {
        const v = this.voice(t, 0.1);
        mallet(v, t, this.note(7), 0.07, 0.07);
        mallet(v, t + 0.05, this.note(4), 0.07, 0.12);
        break;
      }
      case 'reveal-tick': {
        // detail: the ladder step (the reel climbs 3 to 9 as it slows).
        const v = this.voice(t, 0.08, 0, 1, PRIO.low);
        ping(v, t, this.note(Math.min(d, 14)), 0.07, 0.025);
        this.click(v, t, 0.025);
        break;
      }
      case 'results-tick': {
        // The score counting up: detail is the ladder step (0 to 9 along the count).
        const v = this.voice(t, 0.06, 0, 1, PRIO.low);
        const i = Math.min(d, 14);
        ping(v, t, this.note(i), 0.05, 0.035);
        ping(v, t, this.note(i + 5), 0.014, 0.02);
        this.click(v, t, 0.018);
        break;
      }
      case 'results-mallet': {
        // A soft mallet per Beat stamp on a ghost you passed: detail is its index.
        const v = this.voice(t, 0.2, 0.15);
        mallet(v, t, this.note(5 + Math.min(d, 7)), 0.075, 0.2);
        break;
      }
      case 'reveal-land': {
        const v = this.voice(t, 0.15, 0, 1, PRIO.payoff);
        thump(v, t, 90, 45, 0.26, 0.07);
        whoosh(v, t, 0.3, 2600, 700, 0.05, 0.9);
        this.chord(t + 0.01, 0.07, 0.6, 4);
        this.shimmer(t + 0.06, 8, 9, 0.03);
        break;
      }
      case 'thunder': {
        // A mile off: a soft crack, then the roll going away down the valley. Under the band, never over a warning.
        const v = this.voice(t, 0.6, rand(-0.45, 0.45), 1, PRIO.low);
        puff(v, t, 0.16, 900, 160, 0.3, v.bank.brown);
        thump(v, t + 0.04, 52, 30, 0.2, 0.5);
        puff(v, t + 0.5, 0.14, 260, 90, 0.7, v.bank.brown);
        puff(v, t + 1.15, 0.09, 200, 70, 0.9, v.bank.brown);
        break;
      }
      case 'warn': {
        const v = this.voice(t, 0.1);
        for (const dt of [0, 0.17]) {
          mallet(v, t + dt, this.note(-5), 0.13, 0.12);
          ping(v, t + dt, this.note(-10), 0.08, 0.1);
        }
        break;
      }
      case 'ghost-pass': {
        // You overtook a ghost: it rushes past you to the left, and a mint ping climbs per pass.
        const v = this.voice(t, 0.3, 0.6);
        if (v.pan) {
          v.pan.setValueAtTime(0.6, t);
          v.pan.linearRampToValueAtTime(-0.6, t + 0.35);
        }
        whoosh(v, t, 0.35, 700, 2400, 0.1, 1.1);
        const i = 5 + ((Math.max(1, d) - 1) % 8);
        fmBell(v, t + 0.06, this.note(i), 0.1, 0.4, 2, 1.1);
        ping(v, t + 0.06, this.note(i + 5), 0.03, 0.15);
        break;
      }
      case 'ghost-passed-you': {
        const v = this.voice(t, 0.4, -0.6);
        if (v.pan) {
          v.pan.setValueAtTime(-0.6, t);
          v.pan.linearRampToValueAtTime(0.6, t + 0.4);
        }
        whoosh(v, t, 0.4, 1800, 600, 0.08, 1);
        fmBell(v, t + 0.05, this.note(2), 0.06, 0.25, 2.4, 1);
        fmBell(v, t + 0.17, this.note(0), 0.06, 0.45, 2.4, 1);
        break;
      }
      case 'new-best': {
        this.arpeggio(t, 6, 0.07, 0.09);
        this.chord(t + 0.42, 0.085, 1.0, 5);
        this.shimmer(t + 0.45, 14, 9, 0.04);
        this.later(t + 0.42, (tj) => {
          const v = this.voice(tj, 0.3, 0, 1, PRIO.payoff);
          v.buffer(v.bank.jingle, tj, tj + 0.48, v.gain(0.16, v.out), 1.05, false);
        });
        break;
      }
      case 'mission': {
        const k = d % 3;
        const v = this.voice(t, 0.35, 0, 1, PRIO.payoff);
        [5, 7, 10].forEach((n, j) => {
          const f = this.note(n + k);
          this.at(v, t + j * 0.08, (tn) => fmBell(v, tn, f, 0.09, 0.4, 3.5, 1.2));
        });
        this.shimmer(t + 0.2, 6, 10, 0.03);
        break;
      }
      case 'unlock': {
        const v = this.voice(t, 0.4, 0, 1, PRIO.payoff);
        const g = v.gain(0, v.out);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.15, t + 0.45);
        g.gain.setTargetAtTime(0, t + 0.46, 0.06);
        v.buffer(v.bank.white, t, t + 0.9, v.filter('highpass', 3000, 0.7, g));
        this.at(v, t + 0.45, (tt) => thump(v, tt, 70, 38, 0.32, 0.12));
        this.chord(t + 0.45, 0.09, 1.1, 5);
        this.shimmer(t + 0.5, 16, 9, 0.045);
        break;
      }
      case 'gift-open': {
        // Round 9 (the shop lane): a gift opened in the garage. Paper torn (a band of noise sweeping up), then two soft
        // bells a fifth apart in the key and a breath of shimmer as the piece goes on.
        const v = this.voice(t, 0.3, 0, 1, PRIO.payoff);
        const g = v.gain(0, v.out);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.11, t + 0.04);
        g.gain.setTargetAtTime(0, t + 0.2, 0.05);
        const f = v.filter('bandpass', 900, 1.3, g);
        f.frequency.setValueAtTime(900, t);
        f.frequency.exponentialRampToValueAtTime(4400, t + 0.24);
        v.buffer(v.bank.white, t, t + 0.4, f);
        const r = brightRoot(this.key(), 72);
        fmBell(v, t + 0.32, mtof(r), 0.07, 0.9, 3.5, 1.1);
        fmBell(v, t + 0.46, mtof(r + 7), 0.06, 1.1, 3.5, 1.1);
        this.shimmer(t + 0.5, 10, 6, 0.03);
        break;
      }
      case 'tier-fit': {
        // A tier fitted to a sled: a mallet's two knocks on the wood, and a bell as it lands.
        const v = this.voice(t, 0.25, 0, 1, PRIO.payoff);
        const r = brightRoot(this.key(), 52);
        mallet(v, t, mtof(r), 0.2, 0.14);
        mallet(v, t + 0.16, mtof(r + 5), 0.18, 0.16);
        fmBell(v, t + 0.42, mtof(r + 24), 0.06, 1.0, 3.5, 1.2);
        break;
      }
      case 'go': {
        const v = this.voice(t, 0.2);
        whoosh(v, t, 0.35, 400, 3000, 0.12, 1);
        thump(v, t, 110, 50, 0.26, 0.06);
        const r = brightRoot(this.key(), 52);
        for (let j = 0; j < 4; j++) pluck(v, t + j * 0.012, mtof(r + BRIGHT_VOICING[j]), 0.09, 0.32, 4);
        break;
      }
      case 'results-stamp': {
        const v = this.voice(t, 0.12, 0, 1, PRIO.payoff);
        thump(v, t, 80, 40, 0.3, 0.07);
        const g = v.gain(0, v.out);
        const e = perc(g.gain, t, 0.2 * bandComp(1500, 1, this.ctx.sampleRate), 0.001, 0.025);
        v.buffer(v.bank.white, t, e, v.filter('bandpass', 1500, 1, g));
        fmBell(v, t + 0.01, this.note(0), 0.06, 0.5, 2, 1);
        break;
      }
      case 'coin': {
        const v = this.voice(t, 0.25, 0, 1.4, PRIO.payoff);
        fmBell(v, t, this.note(10), 0.08, 0.1, 2, 1);
        fmBell(v, t + 0.07, this.note(12), 0.09, 0.38, 2, 1);
        break;
      }
    }
  }

  // ---------------------------------------------------------------- helpers

  /** `level` trims a whole sound: rewards sit a few dB hotter so they cut through the music. `prio`
   *  is its steal class (voices.ts PRIO): past the pool's cap the quietest, least important voice
   *  goes first. */
  private voice(t: number, send: number, pan = 0, level = 1, prio: number = PRIO.normal): Voice {
    return this.pool.voice(t, level * SFX_TRIM, this.bus.shots ?? this.bus.dry, this.bus.wet, send, pan, prio);
  }

  /** Run `fn(t)` now, or from a later scheduler pass if t is far enough ahead. */
  private later(t: number, fn: (t: number) => void, lead = DEFER): void {
    if (t - this.ctx.currentTime < lead) fn(t);
    else this.jobs.push({ t, v: null, fn, lead });
  }

  /** Like later(), for a part added to an existing voice; the voice is kept alive meanwhile. */
  private at(v: Voice, t: number, fn: (t: number) => void): void {
    if (t - this.ctx.currentTime < DEFER) fn(t);
    else {
      v.hold(t + 0.1);
      this.jobs.push({ t, v, fn, lead: DEFER });
    }
  }

  /** Frequency of pentatonic ladder step i in the current key. */
  private note(i: number): number {
    return mtof(ladder(this.key(), i));
  }

  /**
   * The next point on the band's grid at or after t, every `every` 16ths (2: the eighths, which swing never
   * moves), if it comes within `wait` seconds; else t itself (no band, or the grid too far). A cue's
   * transient (its rush of air, its thud) stays on the action; its notes land in time with the band.
   */
  private onGrid(t: number, every: number, wait: number): number {
    const g = this.band?.grid();
    if (!g || !(g.dur > 0)) return t;
    const span = g.dur * every;
    const tq = g.t0 + Math.ceil((t - g.t0 - 1e-4) / span) * span;
    return tq >= t - 1e-4 && tq - t <= wait ? Math.max(t, tq) : t;
  }

  /** The time between notes of a cue's run: a 32nd of the band (67 ms at 112 bpm), else `dflt`. */
  private runGap(dflt: number): number {
    const g = this.band?.grid();
    return g && g.dur > 0 ? Math.min(0.09, Math.max(0.04, g.dur / 2)) : dflt;
  }

  /** Ladder step i, moved to the nearest step (i, i + 1, i - 1) that is a tone of the chord the band plays,
   *  so a cue's notes sit in the chord as well as the key. */
  private chordNote(i: number): number {
    const k = this.key();
    const c = this.band?.chord();
    if (!c) return mtof(ladder(k, i));
    const pcs = c.tones.map((x) => (((c.root + x) % 12) + 12) % 12);
    for (const d of [0, 1, -1, 2]) {
      const m = ladder(k, i + d);
      if (pcs.includes(((m % 12) + 12) % 12)) return mtof(m);
    }
    return mtof(ladder(k, i));
  }

  /** A tick of noise high-passed at 4 kHz (the bank's clickNoise, filtered once, not per click). */
  private click(v: Voice, t: number, amp: number): void {
    tickClick(v, t, amp);
  }

  /** Bright major add9 bell chord, strummed upward. `shift` moves every voice that many steps up the
   *  key's pentatonic ladder (all its tones are pentatonic), so a climbing chord stays in key. `more`
   *  adds parts to the chord's own voice (a perfect landing's bloom), so they cost no extra voice. */
  private chord(t: number, amp: number, tau: number, count: number, shift = 0, more?: (v: Voice, t: number) => void): void {
    const k = this.key();
    const r = brightRoot(k, 52);
    this.later(t, (tc) => {
      const v = this.voice(tc, 0.55, 0, 1, PRIO.payoff);
      for (let i = 0; i < Math.min(count, BRIGHT_VOICING.length); i++) {
        const ti = tc + i * 0.02;
        const m = r + BRIGHT_VOICING[i];
        const f = mtof(shift ? ladder(k, ladderIndexOf(k, m) + shift) : m);
        if (i < 2) fmBell(v, ti, f, amp * 1.15, tau * 1.2, 2, 1);
        else fmBell(v, ti, f, amp, tau, 3.5, 1.5);
      }
      more?.(v, tc);
    });
  }

  /** A noise swell rising into a moment (a reverse cymbal): exponential crescendo through a
   *  highpass that opens downward, cut as it peaks. */
  private swellUp(t: number, dur: number, amp: number, pan = 0, dry = false): Voice {
    // Into a drop it is dry and cut hard, so no reverb tail fills the gap.
    const v = this.voice(t, dry ? 0 : 0.5, pan);
    const g = v.gain(0, v.out);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(amp, t + dur);
    g.gain.setTargetAtTime(0, t + dur, dry ? 0.006 : 0.025);
    const hp = v.filter('highpass', 7000, 0.7, g);
    hp.frequency.setValueAtTime(7000, t);
    hp.frequency.exponentialRampToValueAtTime(2600, t + dur);
    v.buffer(v.bank.white, t, t + dur + 0.16, hp);
    return v;
  }

  /** The band slamming back after a drop: a deep kick, a noise crash and a body thud. */
  private slam(t: number, big: boolean): void {
    const v = this.voice(t, 0.3, 0, 1.2, PRIO.payoff);
    thump(v, t, 70, 38, big ? 0.62 : 0.52, 0.14);
    const g = v.gain(0, v.out);
    const e = perc(g.gain, t, big ? 0.22 : 0.17, 0.002, 0.075);
    v.buffer(v.bank.white, t, e, v.filter('highpass', 3200, 0.7, g));
    puff(v, t, 0.12, 2400, 500, 0.07);
  }

  /** A rising spray of tiny sine grains, alternating between the left and the right. One voice (a
   *  sparkle: the first a full pool steals) with a panned branch per side; each side reuses three
   *  oscillators round-robin instead of one per grain: a slot's previous grain has decayed by 20 dB
   *  when it is retuned, and it is faded out over a few ms first. */
  private shimmer(t: number, count: number, from: number, amp: number): void {
    this.later(t, (ts) => {
      const end = ts + count * 0.038 + 0.7;
      const v = this.voice(ts, 0.65, 0, 1, PRIO.sparkle);
      for (const side of [-1, 1]) {
        const out = v.panner(side * 0.6, v.out);
        const slots: { g: GainNode; o: OscillatorNode }[] = [];
        for (let s = 0; s < 3; s++) {
          const g = v.gain(0, out);
          slots.push({ g, o: v.osc('sine', 1000, ts, end, g) });
        }
        let n = 0;
        for (let i = side < 0 ? 0 : 1; i < count; i += 2, n++) {
          const ti = ts + i * 0.038 + rand(0.006, 0.02);
          const idx = Math.min(from + Math.floor(i / 2) + (Math.random() < 0.3 ? 1 : 0), from + 6);
          const { g, o } = slots[n % 3];
          g.gain.setTargetAtTime(0, ti - 0.006, 0.0015);
          o.frequency.setValueAtTime(this.note(idx), ti);
          g.gain.setValueAtTime(0, ti);
          g.gain.linearRampToValueAtTime(amp * (1 - (i / count) * 0.6), ti + 0.0015);
          g.gain.setTargetAtTime(0, ti + 0.0015, 0.1);
        }
      }
    });
  }

  /** Ascending bell arpeggio over the bright chord ladder. */
  private arpeggio(t: number, n: number, gap: number, amp: number): number {
    let r = brightRoot(this.key(), 60);
    if (n > 6) r -= 12;
    const v = this.voice(t, 0.35, -0.4);
    if (v.pan) {
      v.pan.setValueAtTime(-0.4, t);
      v.pan.linearRampToValueAtTime(0.4, t + n * gap);
    }
    for (let i = 0; i < n; i++) {
      const f = mtof(r + BRIGHT_ARP[i]);
      const a = amp * (0.75 + (0.35 * i) / n);
      this.at(v, t + i * gap, (ti) => fmBell(v, ti, f, a, 0.22, 2, 1.1));
    }
    return r + BRIGHT_ARP[n - 1];
  }

  /** Brass-like stab: detuned saws behind a lowpass that blats open. */
  private brass(v: Voice, t: number, notes: readonly number[], dur: number, amp: number): void {
    for (const m of notes) {
      const f = mtof(m);
      const g = v.gain(0, v.out);
      const end = swell(g.gain, t, amp, 0.025, dur, 0.18);
      const lp = v.filter('lowpass', 500, 1.2, g);
      lp.frequency.setValueAtTime(500, t);
      lp.frequency.linearRampToValueAtTime(Math.min(f * 6, 5000), t + 0.05);
      lp.frequency.setTargetAtTime(Math.min(f * 3, 3000), t + 0.05, 0.2);
      v.osc(v.bank.warmSaw, f, t, end, lp, -7);
      v.osc(v.bank.warmSaw, f, t, end, lp, 7);
    }
  }

  private knock(v: Voice, t: number, f: number, amp: number): void {
    const g = v.gain(0, v.out);
    const e = perc(g.gain, t, amp * bandComp(f, 6, this.ctx.sampleRate), 0.001, 0.03);
    v.buffer(v.bank.white, t, e, v.filter('bandpass', f, 6, g));
    thump(v, t, f * 0.55, f * 0.35, amp * 0.5, 0.03);
  }

  // ---------------------------------------------------------------- sim events

  private takeoff(kind: TakeoffKind, vy: number, t: number): void {
    const amt = clamp(0.6 + vy / 16, 0.6, 1.1);
    if (kind === 'geyser') {
      // Steam: a hissing burst that blooms and thins, over a low fwoomp.
      const v = this.voice(t, 0.25, rand(-0.2, 0.2));
      const g = v.gain(0, v.out);
      const end = swell(g.gain, t, 0.42 * bandComp(4000, 0.7, this.ctx.sampleRate), 0.03, 0.25, 0.35);
      const hp = v.filter('highpass', 1600, 0.7, g);
      const bp = v.filter('bandpass', 2600, 0.7, hp);
      bp.frequency.setValueAtTime(2600, t);
      bp.frequency.exponentialRampToValueAtTime(5500, t + 1.2);
      v.buffer(v.bank.white, t, end, bp);
      puff(v, t, 0.3, 380, 140, 0.12, v.bank.brown);
      whoosh(v, t, 0.5, 500, 2400, 0.1);
      return;
    }
    const v = this.voice(t, 0.12);
    if (kind === 'pop') {
      thump(v, t, 230, 120, 0.2, 0.03);
      puff(v, t, 0.09, 2000, 600, 0.05);
    }
    whoosh(v, t + (kind === 'pop' ? 0.01 : 0), 0.4, 380, 1900, 0.2 * amt, 1.1);
  }

  private land(q: LandQuality, impact: number, tricks: number, late: boolean, t: number): void {
    const imp = clamp(0.55 + impact / 14, 0.5, 1.2);
    if (q === 'hop') {
      const v = this.voice(t, 0.05, 0, 1, PRIO.low);
      puff(v, t, 0.14 * imp, 1300, 500, 0.04);
      return;
    }
    if (q === 'perfect') {
      this.perfect(tricks, late, t);
      return;
    }
    const v = this.voice(t, 0.08);
    if (q === 'clean') {
      this.touchdown(v, t, imp);
      return;
    }
    // Sketchy: a thud, a scrape that judders, and a tone that wobbles and sags.
    thump(v, t, 105, 50, 0.24 * imp, 0.05);
    const sg = v.gain(0, v.out);
    const end = perc(sg.gain, t, 0.15 * bandComp(850, 2.5, this.ctx.sampleRate), 0.01, 0.14);
    const am = v.gain(0.5, sg);
    v.lfo(12, 0.5, am.gain, t, end, 'square');
    v.buffer(v.bank.pink, t, end, v.filter('bandpass', 850, 2.5, am));
    const f = this.note(0);
    const wg = v.gain(0, v.out);
    const we = perc(wg.gain, t + 0.02, 0.07, 0.01, 0.13);
    const o = v.osc('triangle', f, t, we, v.filter('lowpass', 1400, 0.7, wg));
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.45);
    v.lfo(7, f * 0.03, o.frequency, t, we);
  }

  /** A clean landing's body in the sled's own timbre (the same few nodes whichever it is). */
  private touchdown(v: Voice, t: number, imp: number): void {
    switch (this.sled) {
      case 'bells':
        thump(v, t, 120, 52, 0.26 * imp, 0.06);
        puff(v, t, 0.14 * imp, 2600, 700, 0.08);
        v.buffer(v.bank.jingle, t, t + 0.4, v.gain(0.12 * imp, v.out), 1.15, false);
        break;
      case 'timber':
        this.knock(v, t, 520, 0.22 * imp);
        puff(v, t, 0.13 * imp, 1800, 500, 0.08);
        break;
      case 'glass':
        thump(v, t, 120, 52, 0.24 * imp, 0.06);
        puff(v, t, 0.14 * imp, 2600, 700, 0.08);
        ping(v, t + 0.005, this.chordNote(12), 0.03 * imp, 0.35);
        break;
      case 'lantern':
        thump(v, t, 96, 44, 0.32 * imp, 0.08);
        puff(v, t, 0.12 * imp, 1600, 500, 0.08);
        fmBell(v, t + 0.005, this.chordNote(5), 0.025 * imp, 0.4, 2, 0.6);
        break;
      default:
        thump(v, t, 120, 52, 0.32 * imp, 0.06);
        puff(v, t, 0.18 * imp, 2600, 700, 0.09);
        crumble(v, t, 0.09 * imp, 1500, 0.9, 2, 0.06);
    }
  }

  private perfect(tricks: number, late: boolean, t: number): void {
    // The stomp streak (its beat came first this frame): the chord climbs 2 pentatonic steps per
    // level (up to 8), brass joins from a Triple stomp, a second high shimmer from a streak of 5.
    const n = Math.max(1, this.streak);
    const shift = Math.min(8, 2 * (n - 1));
    if (!late) {
      const v = this.voice(t, 0.06);
      thump(v, t, 72, 36, 0.48 + 0.03 * Math.min(n - 1, 4), 0.11);
      puff(v, t, 0.16, 3200, 800, 0.1);
      this.click(v, t, 0.1);
      // Round 8 (the events lane): the shockwave heaving out through the snow, a low wash of snow that opens
      // as it runs (landing.ts WAVE_S), wider for a streak.
      whoosh(v, t + 0.04, 0.5, 160, 900 + 120 * Math.min(n - 1, 4), 0.13, 0.8, v.bank.pink);
    }
    // The payoff: a major add9 bell chord over a soft bloom (on the chord's voice; it swells in
    // slowly, so it is built on a later scheduler pass), then a rising shimmer.
    const r = brightRoot(this.key(), 52);
    this.chord(t + 0.012, 0.085, 0.85, 5, shift, (bv, tc) =>
      this.at(bv, tc + 0.078, (tb) => {
        const bg = bv.gain(0, bv.out);
        const be = swell(bg.gain, tb, 0.06, 0.05, 0.12, 0.45);
        const blp = bv.filter('lowpass', 2200, 0.5, bg);
        for (const x of [0, 7, 16]) bv.osc('triangle', mtof(r + x), tb, be, blp);
        const sg = bv.gain(0, bv.out);
        const se = swell(sg.gain, tb, 0.22, 0.1, 0.05, 0.22);
        bv.buffer(bv.bank.white, tb, se, bv.filter('highpass', 6500, 0.7, sg));
      }),
    );
    if (n >= 3) {
      const k = this.key();
      const rb = brightRoot(k, 55);
      const notes = [0, 7, 12].map((x) => ladder(k, ladderIndexOf(k, rb + x) + shift));
      this.later(t + 0.02, (tb) => this.brass(this.voice(tb, 0.3, 0, 1.1, PRIO.payoff), tb, notes, 0.24, 0.032));
    }
    if (n >= 5) this.shimmer(t + 0.16, 14, 12, 0.035);
    this.shimmer(t + 0.1, 12 + 3 * Math.min(tricks, 4), 9, 0.045);
  }

  private crash(cause: CrashCause, t: number): void {
    const v = this.voice(t, 0.15, 0, 1, PRIO.payoff);
    thump(v, t, 85, 32, 0.38, 0.12);
    puff(v, t, 0.2, 1400, 300, 0.09);
    // Tumble: irregular thuds of snow as the rider rolls.
    crumble(v, t + 0.05, 0.22, 600, 0.9, 0.9, 0.35);
    // A descending tone: the run deflates.
    const f0 = this.note(5);
    const f1 = this.note(-5);
    const g = v.gain(0, v.out);
    const end = perc(g.gain, t + 0.04, 0.07, 0.02, 0.35);
    const lp = v.filter('lowpass', 1600, 1, g);
    lp.frequency.setValueAtTime(1600, t);
    lp.frequency.exponentialRampToValueAtTime(260, t + 1.1);
    for (const [wave, mul] of [
      [v.bank.warmSaw, 1],
      ['triangle', 0.5],
    ] as const) {
      const o = v.osc(wave, f0 * mul, t + 0.04, end, lp);
      o.frequency.setValueAtTime(f0 * mul, t + 0.04);
      o.frequency.exponentialRampToValueAtTime(f1 * mul, t + 1.1);
    }
    switch (cause) {
      case 'tree':
      case 'forest': {
        const n = cause === 'forest' ? 3 : 1;
        for (let i = 0; i < n; i++) this.knock(v, t + i * 0.085, 340 + 80 * i, 0.15);
        // Snow shaken off the branches.
        puff(v, t + 0.14, 0.12, 2200, 600, 0.25);
        break;
      }
      // (Round 9, Gablefall: a chimney's stones knock as a rock does.)
      case 'chimney':
      case 'rock':
        this.knock(v, t, 2200, 0.16);
        thump(v, t, 620, 300, 0.09, 0.02);
        break;
      case 'landing':
        puff(v, t, 0.26, 3000, 600, 0.18);
        break;
      case 'yeti':
        this.roar(t, 0.8, 0.6);
        break;
      case 'avalanche':
        whoosh(v, t, 1.4, 200, 1200, 0.25, 0.6, v.bank.brown);
        puff(v, t, 0.3, 900, 200, 0.5, v.bank.brown);
        break;
    }
  }

  private style(kind: StyleKind, chain: number, mult: number, t0: number, side?: number): void {
    if (kind === 'avalanche') {
      // The escape's brass stab waits out the drop-out and lands on the slam.
      this.later(t0 + ESCAPE_DROP_S, (ts) => this.style('yetiHop', chain, mult, ts), TIMELINE_LEAD);
      return;
    }
    let t = Math.max(t0, this.styleNext);
    if (t > t0 + 0.35) t = t0 + 0.35;
    this.styleNext = t + STYLE_GAP;
    // The chain climbs the pentatonic ladder; past the top it keeps circling the top octave.
    let i = Math.max(0, chain - 1);
    if (i > 12) i = 8 + ((i - 8) % 5);
    const f = this.note(i);
    const vel = 0.8 + Math.min(mult, 10) * 0.02;
    // A near miss sounds on the obstacle's side: its beat names side and grade; without one, the
    // event's own side (if the sim filled it).
    const near = kind === 'nearMiss' ? this.nearQueue.shift() ?? (side === 1 || side === -1 ? { whisker: false, side } : null) : null;
    const pan = near ? near.side * (near.whisker ? 0.7 : 0.5) : rand(-0.25, 0.25);
    // The breathy draft note (twice a second) and a pickup's chain note are the first a full pool
    // gives up.
    const v = this.voice(t, 0.3, pan, 1.6, kind === 'draft' || kind === 'geyser' ? PRIO.low : PRIO.normal);
    switch (kind) {
      case 'nearMiss':
        if (near?.whisker) {
          // A Whisker: a hand's width at speed. A hard, bright rush past that ear and a glassy tink.
          const g = v.gain(1.6, v.out);
          whoosh(v, t, 0.18, 1400, 5200, 0.1, 1.3, v.bank.white, v.filter('highpass', 2500, 0.7, g));
          ping(v, t + 0.02, f, 0.12 * vel, 0.04);
          fmBell(v, t + 0.035, this.note(10), 0.06, 0.12, 5, 0.7);
          ping(v, t + 0.035, this.note(15), 0.02, 0.05);
        } else {
          whoosh(v, t, 0.2, 900, 3400, 0.1, 1.4);
          ping(v, t + 0.03, f, 0.12 * vel, 0.04);
          ping(v, t + 0.03, f * 2, 0.05, 0.015);
        }
        break;
      case 'geyser':
        fmBell(v, t, f, 0.12 * vel, 0.45, 2, 1.2);
        ping(v, t, f * 2, 0.035, 0.12);
        break;
      case 'cleared':
      case 'boostPop':
      case 'carve':
        pluck(v, t, f, 0.16 * vel, 0.22, 3.5);
        break;
      case 'drift':
        pluck(v, t, f, 0.16 * vel, 0.3, 4, v.out, 0.03);
        break;
      case 'slingshot':
        pluck(v, t, f, 0.13 * vel, 0.18, 3.5);
        pluck(v, t + 0.06, this.note(i + 2), 0.14 * vel, 0.25, 3.5);
        break;
      case 'air':
      case 'clean':
      case 'smash':
        mallet(v, t, f, 0.14 * vel, 0.28);
        break;
      case 'spin':
      case 'flip':
        fmBell(v, t, this.note(i - 1), 0.06 * vel, 0.15, 3.5, 1.2);
        fmBell(v, t + 0.04, f, 0.11 * vel, 0.4, 3.5, kind === 'flip' ? 1.8 : 1.3);
        break;
      case 'perfect':
        fmBell(v, t, f, 0.09 * vel, 0.55, 2, 1);
        break;
      case 'draft': {
        // Quiet and breathy: it repeats twice a second while drafting.
        const g = v.gain(0, v.out);
        const e = swell(g.gain, t, 0.045 * vel, 0.03, 0.03, 0.12);
        v.osc('sine', f, t, e, g);
        v.osc('triangle', f * 2, t, e, v.gain(0.2, g));
        break;
      }
      case 'gate':
        fmBell(v, t, this.note(i - 5), 0.09 * vel, 0.9, 3.5, 1.1);
        fmBell(v, t + 0.02, f, 0.09 * vel, 0.5, 2, 1);
        break;
      case 'yetiHop': {
        const r = brightRoot(this.key(), 55);
        this.brass(v, t, [r, r + 7, r + 12, r + 16], 0.5, 0.045);
        fmBell(v, t, mtof(r + 24), 0.08, 0.7, 3.5, 1.3);
        break;
      }
    }
    if (chain > 13) ping(v, t, f * 2, 0.03, 0.1);
  }

  /** Cash-in: an arpeggio whose length grows with the points, ending in a bell and a shake. */
  private bank(points: number, t: number): void {
    const n = clamp(Math.round(2 + Math.log2(Math.max(points, 1) / 120)), 3, 10);
    const gap = n > 6 ? 0.045 : 0.06;
    const top = this.arpeggio(t, n, gap, 0.15);
    const tf = t + n * gap;
    this.later(tf, (tc) => {
      const v = this.voice(tc, 0.45, 0.3, 1.5, PRIO.payoff);
      fmBell(v, tc, mtof(top), 0.12, 0.7, 3.5, 1.4);
      fmBell(v, tc, mtof(fit(top, 60)), 0.07, 0.6, 2, 1);
      v.buffer(v.bank.jingle, tc, tc + 0.45, v.gain(0.14 + 0.06 * (n / 10), v.out), 1.05, false);
    });
    if (points >= 4000) this.shimmer(tf, 10, 9, 0.04);
  }

  /** Combo lost: a deflating downward glide with a closing wah. */
  private lost(points: number, t: number): void {
    const dur = 0.55 + Math.min(0.35, points / 20000);
    const v = this.voice(t, 0.2, 0, 1, PRIO.payoff);
    const f0 = this.note(4);
    const g = v.gain(0, v.out);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.03);
    g.gain.linearRampToValueAtTime(0, t + dur);
    const end = t + dur + 0.02;
    const lp = v.filter('lowpass', 2200, 4, g);
    lp.frequency.setValueAtTime(2200, t);
    lp.frequency.exponentialRampToValueAtTime(280, t + dur);
    for (const [wave, mul] of [
      [v.bank.warmSaw, 1],
      ['triangle', 0.5],
    ] as const) {
      const o = v.osc(wave, f0 * mul, t, end, lp);
      o.frequency.setValueAtTime(f0 * mul, t);
      o.frequency.exponentialRampToValueAtTime(f0 * mul * 0.5, t + dur);
    }
    whoosh(v, t, dur, 1600, 500, 0.04, 0.8, v.bank.pink);
  }

  private gift(value: number, t: number): void {
    // Quick pickups in a row climb like a coin run.
    this.giftStreak = t - this.lastGift < 1.2 ? this.giftStreak + 1 : 0;
    this.lastGift = t;
    const i = 6 + Math.min(this.giftStreak, 9);
    const v = this.voice(t, 0.3, rand(-0.3, 0.3), 1.6, PRIO.low);
    const k = this.key();
    const m1 = ladder(k, i);
    const m2 = ladder(k, i + 2);
    const m3 = value >= 5 ? ladder(k, i + 4) : 0;
    // Every part is fixed by the step's notes, so once rendered (prerender.ts) a pickup is its out,
    // its panner and one source instead of ten nodes (sixteen for a gift worth 5 or more).
    const key = giftKey(m1, m2, m3);
    const r = this.renders;
    if (r && r.play(v, key, t, t + (m3 > 0 ? GIFT_THIRD : GIFT_SECOND))) return;
    const f1 = mtof(m1);
    const f2 = mtof(m2);
    const f3 = m3 > 0 ? mtof(m3) : 0;
    // Only a third bell is built later, and the recipe is made only when a render will be queued, so
    // a pickup worth under 5 whose key is already asked for makes no closures.
    giftParts(v, t, f1, f2, f3, f3 > 0 ? (tn, fn) => this.at(v, tn, fn) : null);
    if (r && r.wants(key)) {
      if (f3 > 0) r.want(key, t, GIFT_BIG_S, GIFT_BIG_STARTS, (rv, rt) => giftParts(rv, rt, f1, f2, f3, null));
      else r.want(key, t, GIFT_S, GIFT_STARTS, (rv, rt) => giftParts(rv, rt, f1, f2, f3, null));
    }
  }

  /** A whole lantern lights: a warm two-note swell, a step higher for each lantern now lit, so three lit
   *  is heard as full without a look at the HUD. */
  private lanternLit(cells: number, t0: number): void {
    const t = this.onGrid(t0, 1, 0.16);
    const gap = this.runGap(0.07);
    const v = this.voice(t, 0.35, 0, 1.4);
    const step = Math.max(0, Math.min(2, cells - 1)) * 2;
    fmBell(v, t, this.chordNote(7 + step), 0.07, 0.9, 2, 0.8);
    fmBell(v, t + gap, this.chordNote(11 + step), 0.06, 1.1, 2, 0.8);
    ping(v, t + gap, this.chordNote(18 + step), 0.025, 0.4);
  }

  /** A dash: the air tears open (a rising rush) and a glass shimmer rides on it for the dash's length. */
  /** Round 8 (the events lane): the town's lamps lighting down the square for a best beaten, one soft bell a lamp,
   *  climbing the chord, in step with the light (moments.ts TOWN_STEP). */
  private townBells(t: number): void {
    const v = this.voice(t, 0.5, 0, 1.1, PRIO.low);
    [7, 9, 11, 12, 14, 16, 18, 19].forEach((i, j) => {
      const f = this.chordNote(i);
      this.at(v, t + j * 0.2, (tn) => fmBell(v, tn, f, 0.035, 0.9, 2, 0.8));
    });
  }

  private dashStart(t: number): void {
    const v = this.voice(t, 0.4, 0, 1.5);
    whoosh(v, t, 0.5, 500, 5200, 0.22, 1.1);
    whoosh(v, t + 0.05, 1.3, 2600, 7000, 0.05, 2.5, v.bank.white);
    // Round 8: the world cools round the burning rider (post.ts uCool): a thin cold air high over it.
    whoosh(v, t + 0.08, 1.2, 9500, 5200, 0.025, 3, v.bank.white);
    const tb = this.onGrid(t, 1, 0.16);
    const gap = this.runGap(0.06);
    [12, 16, 19].forEach((i, j) => {
      const f = this.chordNote(i);
      this.at(v, tb + j * gap, (tn) => fmBell(v, tn, f, 0.05, 1.2, 3.5, 1.1));
    });
  }

  /** Round 8 (speed): Spirit Flow's sound, a rising bed and never music. While a level is held a bed of air sounds
   *  under the run, thicker and brighter a step for each level (pink noise in a band that climbs from about 450 Hz at
   *  level 1 to 2 kHz at 6, with a high hiss of air over it from level 4). A level gained is a breath in (a rising
   *  sweep, longer and higher the higher the level); a level lost is a gutter (a falling sweep and a soft pfft). Several
   *  levels in one tick are one step. */
  private flowLevel(level: number, from: number, t: number): void {
    this.flowBedTo(level, t);
    if (t - this.flowStepAt < 0.12) return;
    this.flowStepAt = t;
    const v = this.voice(t, 0.3, 0, 1, PRIO.low);
    if (level > from) {
      const L = Math.max(1, level);
      whoosh(v, t, 0.45 + 0.06 * L, 260 + 90 * L, 2000 + 700 * L, 0.05 + 0.012 * L, 0.9, v.bank.pink);
      // (The top of flow breathes a high air over it.)
      if (L >= 5) whoosh(v, t + 0.05, 0.7, 4200, 9000, 0.02 + 0.01 * (L - 5), 1.4);
    } else {
      whoosh(v, t, 0.6, 1700, 240, 0.055, 0.9, v.bank.pink);
      puff(v, t + 0.04, 0.035, 1400, 180, 0.16);
    }
  }

  /** The bed toward a level (0 lets it go). */
  private flowBedTo(level: number, t: number): void {
    const bed = this.flowBed && !this.flowBed.v.dead && t < this.flowBed.end - 2 ? this.flowBed : null;
    if (level <= 0) {
      this.stopFlowBed(t);
      return;
    }
    const sr = this.ctx.sampleRate;
    const f = 340 * Math.pow(1.33, level);
    const amp = (0.012 + 0.006 * level) * bandComp(f, 0.8, sr);
    const air = level >= 4 ? (0.004 + 0.003 * (level - 4)) * bandComp(7000, 1.3, sr) : 0;
    if (bed) {
      bed.g.gain.setTargetAtTime(amp, t, 0.35);
      bed.bp.frequency.setTargetAtTime(f, t, 0.4);
      bed.air.gain.setTargetAtTime(air, t, 0.5);
      return;
    }
    this.stopFlowBed(t);
    const v = this.voice(t, 0.2, 0, 1, PRIO.low);
    const end = t + 120;
    const g = v.gain(0, v.out);
    g.gain.setValueAtTime(0, t);
    g.gain.setTargetAtTime(amp, t, 0.35);
    const bp = v.filter('bandpass', f, 0.8, g);
    const ag = v.gain(0, v.out);
    ag.gain.setValueAtTime(0, t);
    ag.gain.setTargetAtTime(air, t, 0.5);
    const hp = v.filter('bandpass', 7000, 1.3, ag);
    const src = [v.buffer(v.bank.pink, t, end, bp), v.buffer(v.bank.white, t, end, hp)];
    this.flowBed = { v, g, bp, air: ag, src, end };
  }

  /** The bed lets go over about a second. */
  private stopFlowBed(t: number): void {
    const bed = this.flowBed;
    this.flowBed = null;
    if (!bed || bed.v.dead) return;
    bed.g.gain.setTargetAtTime(0, t, 0.25);
    bed.air.gain.setTargetAtTime(0, t, 0.2);
    for (const s of bed.src) {
      try {
        s.stop(t + 1.6);
      } catch {
        // (Already stopped.)
      }
    }
    bed.v.end = Math.min(bed.v.end, t + 1.6);
  }

  /** Solid again: the shimmer folds back down. */
  private dashEnd(t: number): void {
    const v = this.voice(t, 0.3, 0, 1.2, PRIO.low);
    whoosh(v, t, 0.35, 3800, 900, 0.05, 1.2);
    ping(v, t, this.note(7), 0.03, 0.25);
  }

  /** A ward takes a hit: the thud of what would have floored you, and a lantern breaking into light. */
  private ward(t: number): void {
    const v = this.voice(t, 0.45, 0, 1.6);
    thump(v, t, 110, 50, 0.28, 0.06);
    puff(v, t, 0.1, 1400, 500, 0.05);
    const tb = this.onGrid(t + 0.02, 1, 0.16);
    const gap = this.runGap(0.055);
    [19, 14, 10].forEach((i, j) => {
      const f = this.chordNote(i);
      this.at(v, tb + j * gap, (tn) => fmBell(v, tn, f, 0.06, 0.7, 5.1, 1.6));
    });
    // Round 8: the lantern's paper shards scattering, a fall of small bright ticks (wardfx.ts).
    this.shimmer(t + 0.1, 9, 12, 0.03);
  }

  /** Through a sky gate: a bright open chord, high and wide. */
  private skyGate(t: number): void {
    const v = this.voice(t, 0.5, 0, 1.6);
    whoosh(v, t, 0.6, 1200, 6000, 0.08, 1.2);
    const tb = this.onGrid(t, 1, 0.16);
    const gap = this.runGap(0.04) * 0.6;
    [7, 11, 14, 19].forEach((i, j) => {
      const f = this.chordNote(i);
      this.at(v, tb + j * gap, (tn) => fmBell(v, tn, f, 0.07, 1.4, 2, 1));
    });
  }

  private bump(t: number): void {
    // The bump beat's side is the way the hit knocked you (away from the obstacle, director
    // bumpSide), so the thud sounds on the other side: where the obstacle is.
    const side = this.bumpSides.shift();
    const v = this.voice(t, 0.05, side === 1 || side === -1 ? -side * 0.45 : rand(-0.2, 0.2));
    thump(v, t, 95, 48, 0.3, 0.05);
    puff(v, t, 0.11, 800, 300, 0.03);
  }

  private smash(t: number): void {
    const v = this.voice(t, 0.15, rand(-0.3, 0.3));
    puff(v, t, 0.24, 1700, 500, 0.12);
    crumble(v, t, 0.18, 2400, 0.8, 3.2, 0.13, v.bank.white);
    thump(v, t, 80, 45, 0.17, 0.05);
  }

  private drift(phase: 'start' | 'tier' | 'release' | 'end', tier: number, t: number): void {
    if (phase === 'start') {
      whoosh(this.voice(t, 0.05, 0, 1, PRIO.low), t, 0.18, 1400, 2600, 0.08, 0.8);
    } else if (phase === 'tier') {
      // Each tier is a short run up to a higher chime.
      const k = clamp(tier, 1, 3);
      const target = 4 + k * 2;
      const v = this.voice(t, 0.4, 0, 1.4);
      for (let j = 0; j <= k; j++) {
        const last = j === k;
        const f = this.note(target - k + j);
        this.at(v, t + j * 0.045, (tn) => fmBell(v, tn, f, last ? 0.11 : 0.055, last ? 0.45 : 0.12, 3.5, 1.3));
      }
      if (k >= 3) this.shimmer(t + 0.15, 8, 10, 0.03);
    } else if (phase === 'release') {
      const v = this.voice(t, 0.15);
      whoosh(v, t, 0.5, 600, 3800, 0.14 + tier * 0.025, 1);
      if (tier === 2) {
        // A soft snap.
        this.snap(v, t, 900, 280, 0.07, 0.03);
        this.click(v, t, 0.05);
      } else if (tier >= 3) {
        // The crack: a click, a snap gliding down and a 60 Hz thump, like a slingshot letting go.
        const cg = v.gain(0, v.out);
        const ce = perc(cg.gain, t, 0.16, 0.0005, 0.0022);
        v.buffer(v.bank.white, t, ce, v.filter('highpass', 3000, 0.7, cg));
        this.snap(v, t + 0.002, 1200, 300, 0.13, 0.04);
        thump(v, t + 0.004, 60, 42, 0.42, 0.05);
      }
    }
  }

  /** A short triangle snap gliding f0 to f1 over `dur`. */
  private snap(v: Voice, t: number, f0: number, f1: number, amp: number, dur: number): void {
    const g = v.gain(0, v.out);
    const end = perc(g.gain, t, amp, 0.001, dur * 0.35);
    const o = v.osc('triangle', f0, t, end, g);
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  }

  private boost(amount: number, source: 'drift' | 'perfect' | 'slingshot' | 'pop' | 'wall', t: number): void {
    const a = clamp(amount / 8, 0.45, 1.2);
    const v = this.voice(t, 0.2, 0, 1.5);
    if (source === 'perfect') {
      whoosh(v, t + 0.05, 0.45, 900, 4200, 0.06 * a, 1);
      return;
    }
    whoosh(v, t, 0.55, 700, 4200, 0.19 * a, 1);
    // The rush rises: an octave lift through a lowpass.
    const f0 = this.note(0);
    const f1 = this.note(5);
    const g = v.gain(0, v.out);
    const end = perc(g.gain, t, 0.065 * a, 0.08, 0.18);
    const lp = v.filter('lowpass', 2800, 0.7, g);
    const o1 = v.osc('triangle', f0, t, end, lp);
    const o2 = v.osc(v.bank.warmSaw, f0, t, end, v.gain(0.4, lp), 8);
    for (const o of [o1, o2]) {
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + 0.4);
    }
  }

  private chaos(phase: 'warn' | 'start' | 'end' | 'success', ev: ChaosEvent, t: number): void {
    if (phase === 'success') {
      if (ev === ChaosEvent.Avalanche) {
        // Outran it: the band drops out (the engine's duck), then the fanfare slams back in.
        this.later(
          t + ESCAPE_DROP_S,
          (ts) => {
            this.slam(ts, true);
            this.fanfare(ts);
          },
          TIMELINE_LEAD,
        );
      } else this.fanfare(t);
      return;
    }
    if (phase === 'end') return;
    const warn = phase === 'warn';
    switch (ev) {
      case ChaosEvent.Avalanche:
        if (warn) this.rumble(t);
        else this.boom(t);
        break;
      case ChaosEvent.Yeti:
        if (warn) this.roar(t, 1.7, 1);
        else this.stomps(t);
        break;
      case ChaosEvent.GiftStorm:
        if (warn) this.sleigh(t, 2);
        else this.flourish(t);
        break;
      case ChaosEvent.GhostTrain:
        if (warn) this.spirits(t);
        else this.trainPass(t);
        break;
      case ChaosEvent.None:
        break;
    }
  }

  /** Avalanche warning: a deep rumble that builds over the 3 s warning, with distant cracks. */
  private rumble(t: number): void {
    const sr = this.ctx.sampleRate;
    const dur = 3;
    const v = this.voice(t, 0.3);
    const g = v.gain(0, v.out);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.7, t + dur - 0.1);
    g.gain.setTargetAtTime(0, t + dur, 0.35);
    const end = t + dur + 0.35 * 5.5;
    const lp = v.filter('lowpass', 70, 0.8, g);
    lp.frequency.setValueAtTime(70, t);
    lp.frequency.exponentialRampToValueAtTime(520, t + dur);
    v.buffer(v.bank.brown, t, end, lp);
    const sg = v.gain(0, v.out);
    sg.gain.setValueAtTime(0, t);
    sg.gain.linearRampToValueAtTime(0.22, t + dur);
    sg.gain.setTargetAtTime(0, t + dur, 0.3);
    const am = v.gain(0.5, sg);
    v.lfo(4.5, 0.5, am.gain, t, end);
    v.osc('sine', 44, t, end, am);
    for (const ct of [0.5, 1.25, 1.9, 2.5]) {
      const tc = t + ct + rand(-0.1, 0.1);
      const fc = rand(500, 1100);
      const amp = rand(0.06, 0.12) * (ct / 2.5 + 0.4) * bandComp(fc, 2, sr);
      this.at(v, tc, (tn) => {
        const cg = v.gain(0, v.out);
        const ce = perc(cg.gain, tn, amp, 0.002, 0.05);
        v.buffer(v.bank.pink, tn, ce, v.filter('bandpass', fc, 2, cg));
      });
    }
  }

  private boom(t: number): void {
    const v = this.voice(t, 0.3);
    thump(v, t, 58, 30, 0.46, 0.35);
    puff(v, t, 0.34, 600, 150, 0.45, v.bank.brown);
    whoosh(v, t, 1, 300, 1500, 0.1, 0.7, v.bank.pink);
  }

  /** Yeti: a low saw with jittery pitch and a growl flutter, shaped by three formant band-passes
   *  that open from "oo" to "aah". */
  private roar(t: number, dur: number, amp: number): void {
    const sr = this.ctx.sampleRate;
    const v = this.voice(t, 0.35, rand(-0.3, 0.3));
    const g = v.gain(0, v.out);
    const end = swell(g.gain, t, amp, dur * 0.2, dur * 0.45, dur * 0.12);
    const cords = v.gain(0.6, null);
    v.lfo(27, 0.4, cords.gain, t, end, 'triangle');
    const o = v.osc('sawtooth', 70, t, end, cords);
    o.frequency.setValueAtTime(70, t);
    o.frequency.linearRampToValueAtTime(108, t + dur * 0.35);
    o.frequency.linearRampToValueAtTime(62, end);
    v.lfo(6.3, 5, o.frequency, t, end);
    const breath = v.gain(0.5, null);
    v.buffer(v.bank.pink, t, end, breath);
    const formants: readonly (readonly [number, number, number, number])[] = [
      [300, 720, 7, 1],
      [850, 1150, 8, 0.6],
      [2300, 2500, 10, 0.25],
    ];
    for (const [a, b, q, lvl] of formants) {
      const fg = v.gain(lvl * bandComp(b, q, sr) * 0.2, g);
      const bp = v.filter('bandpass', a, q, fg);
      bp.frequency.setValueAtTime(a, t);
      bp.frequency.linearRampToValueAtTime(b, t + dur * 0.4);
      bp.frequency.linearRampToValueAtTime(a * 1.1, end);
      cords.connect(bp);
      breath.connect(bp);
    }
    // Chest: the cords low-passed for body.
    cords.connect(v.filter('lowpass', 260, 0.7, v.gain(0.2, g)));
  }

  private stomps(t: number): void {
    const v = this.voice(t, 0.2, rand(-0.3, 0.3));
    for (let i = 0; i < 3; i++) {
      this.at(v, t + i * 0.38, (ti) => {
        thump(v, ti, 60, 35, 0.26, 0.08);
        puff(v, ti, 0.08, 700, 250, 0.06, v.bank.brown);
      });
    }
    this.later(t + 0.2, (tr) => this.roar(tr, 0.8, 0.5));
  }

  /** Gift storm warning: sleigh bells shaken in eighths of the current tempo, then a glissando. */
  private sleigh(t: number, dur: number): void {
    const beat = 60 / this.key().bpm / 2;
    for (const side of [-1, 1]) {
      const v = this.voice(t, 0.3, side * 0.35);
      let i = side < 0 ? 0 : 1;
      for (let tt = t + (side < 0 ? 0 : beat); tt < t + dur; tt += beat * 2, i += 2) {
        const amp = (i % 4 === 0 ? 0.45 : 0.29) * rand(0.85, 1) * Math.min(1, 0.4 + (tt - t) / dur);
        const rate = rand(0.94, 1.08);
        this.at(v, tt + rand(0, 0.012), (ts) => v.buffer(v.bank.jingle, ts, ts + 0.45, v.gain(amp, v.out), rate, false));
      }
    }
    this.later(t + dur - 0.7, (tg) => {
      const gv = this.voice(tg, 0.45, 0.2);
      for (let j = 0; j < 8; j++) {
        const f = this.note(3 + j);
        this.at(gv, tg + j * 0.06, (tn) => fmBell(gv, tn, f, 0.05 + j * 0.005, 0.3, 2, 1));
      }
    });
  }

  private flourish(t: number): void {
    const v = this.voice(t, 0.4, 0.2);
    for (let j = 0; j < 5; j++) {
      const f = this.note(12 - j);
      this.at(v, t + j * 0.05, (tn) => fmBell(v, tn, f, 0.07, 0.3, 2, 1));
    }
    v.buffer(v.bank.jingle, t, t + 0.45, v.gain(0.14, v.out), 1, false);
  }

  /** Spirit train warning: an eerie minor-major-seventh chime chord and a ghostly whistle. */
  private spirits(t: number): void {
    const sr = this.ctx.sampleRate;
    const r = fit(this.key().tonic, 60);
    const v = this.voice(t, 0.7);
    [0, 3, 7, 11].forEach((x, i) => this.at(v, t + i * 0.09, (ti) => {
      const f = mtof(r + x);
      const g = v.gain(0, v.out);
      const end = perc(g.gain, ti, 0.07, 0.003, 1.3);
      const car = v.osc('sine', f, ti, end, g);
      const mg = v.gain(0, car.frequency);
      mg.gain.setValueAtTime(f * 2.4 * 1.2, ti);
      mg.gain.setTargetAtTime(f * 2.4 * 0.1, ti, 0.4);
      v.osc('sine', f * 2.4, ti, end, mg);
      v.lfo(5.5, f * 0.006, car.frequency, ti, end);
    }));
    this.at(v, t + 0.35, (wt) => this.whistle(v, wt, r, sr));
  }

  /** The ghost whistle: two breathy sines a minor third apart that sigh up and back down. */
  private whistle(v: Voice, wt: number, r: number, sr: number): void {
    for (const x of [12, 15]) {
      const f = mtof(r + x);
      const g = v.gain(0, v.out);
      const end = swell(g.gain, wt, 0.04, 0.25, 0.7, 0.25);
      const o = v.osc('sine', f, wt, end, g);
      o.frequency.setValueAtTime(f * 0.94, wt);
      o.frequency.linearRampToValueAtTime(f, wt + 0.3);
      o.frequency.setValueAtTime(f, wt + 0.95);
      o.frequency.linearRampToValueAtTime(f * 0.9, end);
      v.lfo(5.2, f * 0.008, o.frequency, wt, end);
    }
    const bf = mtof(r + 12);
    const bg = v.gain(0, v.out);
    const be = swell(bg.gain, wt, 0.035 * bandComp(bf, 6, sr), 0.25, 0.7, 0.25);
    v.buffer(v.bank.white, wt, be, v.filter('bandpass', bf, 6, bg));
  }

  private trainPass(t: number): void {
    const v = this.voice(t, 0.5, -0.9);
    if (v.pan) {
      v.pan.setValueAtTime(-0.9, t);
      v.pan.linearRampToValueAtTime(0.9, t + 1.2);
    }
    whoosh(v, t, 1.2, 300, 1400, 0.13, 0.8, v.bank.pink);
    const r = fit(this.key().tonic, 60);
    this.at(v, t + 0.3, (tn) => fmBell(v, tn, mtof(r + 7), 0.06, 0.6, 2.4, 1));
    this.at(v, t + 0.45, (tn) => fmBell(v, tn, mtof(r + 12), 0.06, 0.8, 2.4, 1));
  }

  private fanfare(t: number): void {
    const r = brightRoot(this.key(), 55);
    const v = this.voice(t, 0.4, 0, 1, PRIO.payoff);
    [0, 4, 7].forEach((x, i) => this.at(v, t + i * 0.09, (tn) => this.brass(v, tn, [r + x], 0.07, 0.05)));
    this.at(v, t + 0.27, (tc) => {
      this.brass(v, tc, [r, r + 7, r + 12, r + 16], 1, 0.042);
      // Timpani.
      thump(v, tc, 98, 70, 0.28, 0.25);
      fmBell(v, tc, mtof(r + 24), 0.08, 0.9, 3.5, 1.3);
    });
    this.shimmer(t + 0.3, 14, 9, 0.04);
  }

  private revive(t: number): void {
    const v = this.voice(t, 0.5, 0, 1, PRIO.payoff);
    const g = v.gain(0, v.out);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.7);
    g.gain.setTargetAtTime(0, t + 0.72, 0.08);
    v.buffer(v.bank.white, t, t + 1.3, v.filter('highpass', 2500, 0.7, g));
    for (let i = 0; i < 10; i++) {
      const f = this.note(i);
      this.at(v, t + i * 0.07, (tn) => ping(v, tn, f, 0.03 + i * 0.006, 0.2));
    }
    this.chord(t + 0.75, 0.08, 0.9, 5);
    this.shimmer(t + 0.8, 10, 9, 0.04);
  }

  // ---------------------------------------------------------------- the descent's moments

  /** A big drop's touchdown: the ground takes it (a deep thud with a sub drop), and the powder wave
   *  rolls away from it. Layered over the landing's own sound. */
  private bigDrop(airtime: number, impact: number, t: number): void {
    const k = clamp(0.7 + (airtime - BIG_DROP_S) * 0.25 + Math.max(0, impact - 8) * 0.02, 0.7, 1.2);
    const v = this.voice(t, 0.25, 0, 1, PRIO.payoff);
    thump(v, t, 84, 30, 0.6 * k, 0.24);
    puff(v, t, 0.26 * k, 900, 180, 0.3, v.bank.brown);
    whoosh(v, t + 0.03, 0.8, 2000, 260, 0.14 * k, 0.7, v.bank.pink);
    crumble(v, t + 0.05, 0.12 * k, 1100, 0.9, 2, 0.2);
  }

  /** A wipeout: the heavy thud of going down and the roll's next beats on the snow, each lighter. */
  private tumbleDown(t: number): void {
    const v = this.voice(t, 0.2, 0, 1.2, PRIO.payoff);
    thump(v, t, 96, 34, 0.64, 0.17);
    puff(v, t, 0.3, 1900, 320, 0.17);
    crumble(v, t, 0.15, 900, 0.9, 2, 0.18);
    this.at(v, t + 0.34, (tn) => {
      thump(v, tn, 88, 40, 0.3, 0.09);
      puff(v, tn, 0.13, 1500, 400, 0.08);
    });
    this.at(v, t + 0.66, (tn) => {
      thump(v, tn, 80, 44, 0.16, 0.07);
      puff(v, tn, 0.08, 1300, 500, 0.07);
    });
    this.music?.duck(0.62, t, 0.35, 0.4);
  }

  /** Back on the line: a soft puff and a small note up, in key. */
  private tumbleUp(t: number): void {
    const v = this.voice(t, 0.2, 0, 1, PRIO.low);
    puff(v, t, 0.1, 2600, 900, 0.07);
    fmBell(v, t + 0.02, this.note(5), 0.035, 0.18, 2, 0.8);
  }

  /** Turned back by the edge: a scrape of snow and grit along it, and a knock. */
  private scrape(side: number, speed: number, t: number): void {
    const sr = this.ctx.sampleRate;
    const k = clamp(0.6 + speed / 60, 0.6, 1.2);
    const v = this.voice(t, 0.1, side * 0.65);
    const g = v.gain(0, v.out);
    const e = perc(g.gain, t, 0.28 * k * bandComp(1500, 1.4, sr), 0.004, 0.09);
    const am = v.gain(0.5, g);
    v.lfo(31, 0.5, am.gain, t, e, 'square');
    v.buffer(v.bank.pink, t, e, v.filter('bandpass', 1500, 1.4, am));
    thump(v, t, 150, 70, 0.22 * k, 0.05);
  }

  /** Onto a rail: a bright clank; off it, a lighter one. The hiss between is the ambience's. */
  private rail(start: boolean, t: number): void {
    const v = this.voice(t, 0.3, 0);
    const f = start ? 1560 : 1240;
    fmBell(v, t, f, start ? 0.07 : 0.04, 0.09, 3.1, 2.2);
    this.knock(v, t, 2100, start ? 0.14 : 0.08);
  }

  /**
   * When a moment the band lands on sounds: on the landing if one is planned within `ahead` seconds (the
   * band's drop and the cue are one hit), on the next 16th if the band landed a moment ago, else on the next beat
   * (within `wait`).
   */
  private onLanding(t: number, ahead: number, wait: number, grid = true): { t: number; landed: boolean } {
    const band = this.band;
    if (!band) return { t, landed: false };
    const l = band.landing();
    if (l && l.t >= t - 0.02 && l.t - t <= ahead) return { t: Math.max(t, l.t), landed: true };
    if (t - band.landedAt < 0.45) return { t: grid ? this.onGrid(t, 1, 0.15) : t, landed: true };
    return { t: this.onGrid(t, 4, wait), landed: false };
  }

  /** A marquee moment comes up (its card): a soft call of the hook's head on bells, on the band's next
   *  eighth. The rise into its drop is the band's (music.ts plan). */
  private marqueeCue(t0: number, verb: string): void {
    // The produced score has a stinger written for the verb, in the course's instruments.
    if (this.band?.stinger?.(verb, t0)) {
      this.cued(`stinger.${verb}`);
      return;
    }
    this.cued(`call.${verb}`);
    const t = this.onGrid(t0, 2, 0.3);
    const head = this.band?.head(12) ?? [];
    const v = this.voice(t, 0.55, 0, 1, PRIO.payoff);
    if (head.length === 0) {
      whoosh(v, t, 1.4, 300, 3200, 0.1, 0.7, v.bank.pink);
      [4, 7, 11].forEach((i, j) => {
        const f = this.note(i);
        this.at(v, t + 0.05 + j * 0.22, (tn) => fmBell(v, tn, f, 0.06 + 0.01 * j, 0.6 + 0.2 * j, 2, 1));
      });
      return;
    }
    for (const n of head.slice(0, 4)) this.at(v, t + n.at, (tn) => fmBell(v, tn, mtof(n.m), 0.055, 0.5, 3.5, 1.1));
  }

  private stageCue(t0: number): void {
    const { t } = this.onLanding(t0, 0.7, 0.55);
    const v = this.voice(t, 0.4, 0, 1, PRIO.payoff);
    whoosh(v, t0, 0.5, 700, 2600, 0.08, 0.8, v.bank.pink);
    fmBell(v, t, this.chordNote(7), 0.07, 0.3, 2.4, 1.1);
    const hi = this.chordNote(10);
    const gap = this.runGap(0.11) * 1.6;
    this.at(v, t + gap, (tn) => fmBell(v, tn, hi, 0.08, 0.5, 2.4, 1.2));
    this.chord(t + gap, 0.045, 0.55, 4);
  }

  /** The finish line: the slam, the main theme's opening bar on brass (the band's finale plays it too, in
   *  unison), the bright chord and the crowd's roar, louder for a win and a close race. On the band's
   *  landing when it has one: the band's own hit is the moment, so the band is not ducked under it. */
  private finishCue(t0: number, rank = 1, of = 1): void {
    this.cutFlow();
    // (The band landed a moment early: the slam is the line itself, at once.)
    const { t, landed } = this.onLanding(t0, 0.5, 0.3, false);
    if (!landed) this.music?.duck(0.55, t, 0.5, 0.8);
    this.slam(t, true);
    const theme = this.band?.theme() ?? [];
    if (this.band?.produced) {
      // The produced finale lands the game's motif itself: only the timpani under it.
      const v = this.voice(t, 0.4, 0, 1, PRIO.payoff);
      thump(v, t + 0.02, 98, 70, 0.28, 0.25);
    } else if (theme.length > 0) {
      const v = this.voice(t, 0.4, 0, 1, PRIO.payoff);
      for (const n of theme) this.at(v, t + 0.02 + n.at, (tn) => this.brass(v, tn, [n.m - 12, n.m], Math.min(0.5, n.dur * 0.9), 0.045));
      this.at(v, t + 0.02, (tc) => thump(v, tc, 98, 70, 0.28, 0.25));
    } else this.fanfare(t + 0.04);
    this.chord(t + 1.05, 0.09, 1.5, 5);
    this.shimmer(t + 1.1, 18, 8, 0.05);
    // The crowd: a broad band of noise swelling up, a slow surge in it, carried on every tier; a win
    // roars, a podium cheers, the back of the field gets a polite swell.
    const place = of > 1 ? (rank - 1) / (of - 1) : 0;
    const roar = rank <= 1 ? 1.25 : 1 - 0.45 * place;
    const sr = this.ctx.sampleRate;
    const v = this.voice(t0, 0.5, 0, 1, PRIO.payoff);
    const g = v.gain(0, v.out);
    const end = swell(g.gain, t0 + 0.05, 0.55 * roar * bandComp(1000, 0.7, sr), 0.5, 2.2 + 0.8 * roar, 0.9);
    const am = v.gain(0.72, g);
    v.lfo(1.7, 0.2, am.gain, t0, end);
    v.buffer(v.bank.pink, t0, end, v.filter('bandpass', 1000, 0.7, am));
  }

  /**
   * A set piece's verb as it plays (the moment beat): every step a note on the band's grid, in the chord.
   * Gates climb the pentatonic ladder a step a gate; rings ring a rising chord (root, third, fifth and the
   * octave) that sustains as it fills; steps hit a taiko on the band's eighth, rising. A race's lead is a
   * rising brass stab and a lost lead a falling pair; a collapse closing in is a low pulse on the beat. Won:
   * the hook's head on brass and bells a whole tone up, over the band's stop (the band gives way to it). Lost:
   * three soft bells resolving down to the tonic. Any other phase is silent.
   * Round 11 (the course1 lane): `key` is the set piece's own; the ten that played silent have their steps
   * (piecesounds.ts), the Labyrinth its clock, and every win and loss a sting in the piece's material over the shared
   * one; its machine (if it has one) is let go at the decision.
   */
  moment(verb: string, phase: string, n: number, of: number, t0: number, key = ''): void {
    const k = this.key();
    if (phase === 'won' || phase === 'lost') {
      this.pieces.machineOff(t0, key);
      this.pieces.sting(verb, key, phase === 'won', t0);
    }
    // (Round 12, b1, S2: the win's family over it.)
    if (phase === 'won') this.winLayer(winFamily(verb), t0);
    if (verb === 'split' && (phase === 'lead' || phase === 'trail')) {
      this.pieces.clock(phase === 'lead', t0);
      return;
    }
    switch (phase) {
      case 'step': {
        if (verb === 'gates') {
          const t = this.onGrid(t0, 1, 0.15);
          const i = 7 + Math.max(0, Math.min(9, n - 1));
          const v = this.voice(t, 0.45, n % 2 === 0 ? 0.25 : -0.25, 1.3, PRIO.normal);
          const f = this.note(i);
          pluck(v, t, f, 0.1, 0.22, 4);
          fmBell(v, t, f * 2, 0.045, 0.6, 3.5, 1.1);
          if (n >= of && of > 0) this.chord(t + this.runGap(0.07) * 2, 0.06, 1.1, 5, Math.min(6, of));
        } else if (verb === 'rings') {
          const t = this.onGrid(t0, 1, 0.15);
          const r = brightRoot(k, 60);
          const tones = n <= 1 ? [0] : n === 2 ? [4] : [7, 12];
          const v = this.voice(t, 0.6, n === 2 ? -0.3 : n >= 3 ? 0.3 : 0, 1.3, PRIO.payoff);
          tones.forEach((x, j) => fmBell(v, t + j * 0.03, mtof(r + x), 0.075, 1.6 + 0.4 * n, 2, 1));
          ping(v, t, mtof(r + tones[0] + 24), 0.02, 0.5);
          if (n >= 3) this.shimmer(t + 0.12, 14, 10, 0.04);
        } else if (verb === 'steps') {
          const t = this.onGrid(t0, 2, 0.3);
          const drums = this.band?.drums;
          const v = this.voice(t, 0.25, 0, 1.4, PRIO.normal);
          const rate = Math.pow(2, (2 * Math.max(0, Math.min(5, n - 1))) / 12);
          if (drums) v.buffer(drums.taiko, t, t + drums.taiko.duration / rate, v.gain(0.55, v.out), rate, false);
          else thump(v, t, 90 * rate, 55 * rate, 0.4, 0.12);
          fmBell(v, t, this.note(2 + 2 * Math.max(0, n - 1)), 0.04, 0.4, 2, 1);
          if (n >= of && of > 0) this.chord(t + 0.1, 0.07, 1.2, 5, 2);
        } else if (verb === 'shatter') this.bellRung(n, t0);
        else if (verb === 'surge') this.forgeGate(n >= of, t0);
        else if (verb === 'slide') this.glassNote(n, t0);
        else if (verb === 'follow' || verb === 'kindle') this.lampNote(verb === 'kindle', n, of, t0);
        else if (verb === 'carry') this.flameLow(n, t0);
        else this.pieces.step(verb, key, n, t0);
        break;
      }
      case 'miss': {
        // A step lost: a dull, muted note that sags; quiet, it only tells.
        const t = this.onGrid(t0, 1, 0.12);
        const v = this.voice(t, 0.1, 0, 1, PRIO.low);
        const f = this.note(2);
        const g = v.gain(0, v.out);
        const end = perc(g.gain, t, 0.06, 0.004, 0.12);
        const o = v.osc('triangle', f, t, end, v.filter('lowpass', 900, 0.7, g));
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(f * 0.89, t + 0.3);
        break;
      }
      case 'lead': {
        if (verb === 'follow' || verb === 'carry') {
          // Back in the guide light's wake, or the flame caught again: a warm breath in and two bells up.
          // (A rider on the wake's edge crosses it many times: a real ride of the follow sent eleven. Said
          // once in any three seconds.)
          if (verb === 'follow') {
            if (t0 - this.wakeAt < 3) break;
            this.wakeAt = t0;
          }
          this.cued(`${verb}.lead`);
          const t = this.onGrid(t0, 2, 0.28);
          const v = this.voice(t, 0.45, 0, 1, PRIO.normal);
          if (verb === 'carry') whoosh(v, t0, 0.35, 500, 2200, 0.07, 0.8, v.bank.pink);
          fmBell(v, t, this.chordNote(5), 0.04, 0.3, 2, 0.9);
          const hi = this.chordNote(7);
          this.at(v, t + this.runGap(0.08) * 2, (tn) => fmBell(v, tn, hi, 0.045, 0.5, 2, 0.9));
          break;
        }
        const t = this.onGrid(t0, 2, 0.28);
        const r = brightRoot(k, 55);
        const v = this.voice(t, 0.35, 0.2, 1.1, PRIO.payoff);
        this.brass(v, t, [r + 7], 0.1, 0.04);
        this.at(v, t + this.runGap(0.08) * 2, (tn) => this.brass(v, tn, [r + 12, r + 19], 0.22, 0.042));
        break;
      }
      case 'trail': {
        if (verb === 'carry') {
          // The flame gutters: its air goes out of it, and a low note sags.
          this.cued('carry.trail');
          const v = this.voice(t0, 0.3, 0, 1, PRIO.normal);
          puff(v, t0, 0.14, 1800, 300, 0.2);
          const f = this.note(1);
          const g = v.gain(0, v.out);
          const end = perc(g.gain, t0, 0.05, 0.01, 0.3);
          const o = v.osc('triangle', f, t0, end, v.filter('lowpass', 700, 0.7, g));
          o.frequency.setValueAtTime(f, t0);
          o.frequency.exponentialRampToValueAtTime(f * 0.84, t0 + 0.5);
          break;
        }
        const t = this.onGrid(t0, 2, 0.28);
        const v = this.voice(t, 0.4, -0.2, 1, PRIO.normal);
        fmBell(v, t, this.note(4), 0.055, 0.25, 2.4, 1);
        const lo = this.note(2);
        this.at(v, t + this.runGap(0.08) * 2, (tn) => fmBell(v, tn, lo, 0.05, 0.45, 2.4, 1));
        break;
      }
      case 'close': {
        if (verb === 'carry') {
          // The brazier feeds the flame: it takes with a rush, and three bells climb the chord.
          this.cued('carry.close');
          const v = this.voice(t0, 0.5, 0, 1.1, PRIO.payoff);
          whoosh(v, t0, 0.5, 400, 3000, 0.11, 0.8, v.bank.pink);
          thump(v, t0, 110, 60, 0.2, 0.1);
          const t = this.onGrid(t0, 2, 0.28);
          const gap = this.runGap(0.08) * 2;
          [4, 6, 9].forEach((i, j) => {
            const f = this.chordNote(i);
            this.at(v, t + j * gap, (tn) => fmBell(v, tn, f, 0.05, 0.5 + 0.2 * j, 2, 1));
          });
          break;
        }
        const t = this.onGrid(t0, 4, 0.6);
        const v = this.voice(t, 0.1, 0, 1.2, PRIO.normal);
        thump(v, t, 62, 38, 0.5, 0.12);
        puff(v, t, 0.12, 500, 160, 0.12, v.bank.brown);
        this.music?.duck(0.8, t, 0.12, 0.25);
        break;
      }
      case 'won': {
        if (this.band?.stinger?.('won', t0)) {
          this.shimmer(t0 + 0.4, 14, 10, 0.04);
          break;
        }
        const t = this.onGrid(t0, 2, 0.3);
        const head = this.band?.head(2) ?? [];
        this.music?.duck(0.3, t, 1.1, 0.5, 0.02);
        const v = this.voice(t, 0.45, 0, 1.1, PRIO.payoff);
        if (head.length > 0) {
          for (const h of head) {
            this.at(v, t + h.at, (tn) => {
              this.brass(v, tn, [h.m - 12], Math.min(0.45, h.dur * 0.9), 0.04);
              fmBell(v, tn, mtof(h.m + 12), 0.05, 0.5, 3.5, 1.2);
            });
          }
        } else this.fanfare(t);
        const endAt = head.length > 0 ? head[head.length - 1].at + 0.1 : 0.4;
        const lifted = { ...k, tonic: k.tonic + 2 };
        const r = brightRoot(lifted, 55);
        this.at(v, t + endAt, (tc) => this.brass(v, tc, [r, r + 7, r + 12, r + 16], 0.6, 0.035));
        this.shimmer(t + endAt, 14, 10, 0.04);
        break;
      }
      case 'lost': {
        if (this.band?.stinger?.('lost', t0)) break;
        const t = this.onGrid(t0, 2, 0.3);
        const r = brightRoot(k, 60);
        const v = this.voice(t, 0.5, 0, 1, PRIO.normal);
        const gap = this.runGap(0.1) * 3;
        [7, 4, 0].forEach((x, j) => this.at(v, t + j * gap, (tn) => fmBell(v, tn, mtof(r + x), 0.05 - 0.008 * j, 0.6 + 0.3 * j, 2, 0.9)));
        this.music?.duck(0.82, t, 0.5, 0.6);
        break;
      }
      default:
        break;
    }
  }

  /**
   * Round 12 (b1, S2; game/winbeat.ts): a win's family layer, over the shared win and the piece's sting, each said the way
   * its picture says it: the counted verbs a run of small bells up the chord as the wave of light runs up the line; the
   * held verbs a slow swell that breathes in and out with the lens; the races a low horn's call answered a fourth up, the
   * machine left behind; the air verbs a lift of air and one high, open bell (nothing in the hands to answer). Each sits
   * under the shared win (probe.ts 'body' renders them offline). Nobody has heard them: written and measured, not listened.
   */
  private winLayer(fam: WinFamily, t0: number): void {
    this.cued(`win.${fam}`);
    const t = this.onGrid(t0, 2, 0.3);
    const r = brightRoot(this.key(), 60);
    if (fam === 'counted') {
      const v = this.voice(t, 0.5, 0, 1, PRIO.payoff);
      const gap = this.runGap(0.06);
      [0, 4, 7, 12, 16].forEach((x, j) => this.at(v, t + 0.12 + j * gap, (tn) => fmBell(v, tn, mtof(r + 12 + x), 0.028, 0.32 + 0.08 * j, 3, 1)));
    } else if (fam === 'held') {
      const v = this.voice(t, 0.6, 0, 1, PRIO.payoff);
      for (const x of [0, 7, 12]) {
        const g = v.gain(0, v.out);
        const end = swell(g.gain, t, 0.022, 0.45, 0.25, 0.35);
        v.osc('triangle', mtof(r + x), t, end, v.filter('lowpass', 1400, 0.7, g));
      }
    } else if (fam === 'race') {
      const v = this.voice(t, 0.4, 0, 1, PRIO.payoff);
      const lo = r - 12;
      this.brass(v, t + 0.1, [lo, lo + 7], 0.16, 0.028);
      this.at(v, t + 0.1 + this.runGap(0.08) * 2, (tn) => this.brass(v, tn, [lo + 5, lo + 12], 0.32, 0.03));
    } else {
      const v = this.voice(t, 0.6, 0, 1, PRIO.payoff);
      whoosh(v, t, 0.5, 600, 3200, 0.045, 0.8, v.bank.pink);
      this.at(v, t + 0.3, (tn) => fmBell(v, tn, mtof(r + 24), 0.032, 1.2, 2, 0.9));
    }
  }

  /**
   * Round 12 (b1, R3): a close finish, over the line's own cue (finishCue): a thin held note through the photo's hold,
   * swelling as the other rider closes, then, as the world comes back to speed (the close curve's hold ends about 2.3 s
   * after the line: game/timescale.ts), a two-note verdict: up to the octave if you held them off, down to the minor third
   * if they had you. Nobody has heard it: written and measured offline (probe.ts 'body'), not listened.
   */
  private closeFinish(t0: number, won: boolean): void {
    this.cued(`finish.close.${won ? 'won' : 'lost'}`);
    const r = brightRoot(this.key(), 64);
    const v = this.voice(t0, 0.55, 0, 1, PRIO.payoff);
    this.closeVoice = v;
    const g = v.gain(0, v.out);
    const end = swell(g.gain, t0 + 0.15, 0.026, 1.9, 0.2, 0.25);
    v.osc('sine', mtof(r + 12), t0 + 0.15, end, v.filter('lowpass', 2400, 0.7, g));
    const tr = t0 + 2.3;
    this.at(v, tr, (tn) => fmBell(v, tn, mtof(r + 7), 0.05, 0.4, 2, 1));
    this.at(v, tr + 0.16, (tn) => fmBell(v, tn, mtof(r + (won ? 12 : 3)), 0.055, won ? 1.1 : 0.8, 2, 1));
  }

  // ---------------------------------------------------------------- round 7: the new verbs, the legend, the hero frame

  /** Round 12 (b1): a close finish's voice (its held note, its verdict's parts queued on it), for a new run to end. */
  private closeVoice: Voice | null = null;

  /** When "back in the wake" last sounded (the context's clock). */
  private wakeAt = -1e9;

  /** Probe: what these cues have played, by name (window.__gs.audio.debugCues(), and the tests). */
  readonly cues: Record<string, number> = {};

  private cued(name: string): void {
    this.cues[name] = (this.cues[name] ?? 0) + 1;
  }

  /**
   * A bell rung from the air under it (the shatter's step): the strike on the action, a bronze note in the
   * chord a moment later on the band's grid, each bell a chord tone higher so three ring a phrase, and the
   * air it moves as it swings out and back twice (the world swings it at 7.5 rad/s: 0.42 s a pass).
   */
  private bellRung(n: number, t0: number): void {
    this.cued('shatter.step');
    const t = this.onGrid(t0, 1, 0.12);
    const r = brightRoot(this.key(), 48);
    const m = r + [0, 4, 7, 12, 16][Math.max(0, Math.min(4, n - 1))];
    const f = mtof(m);
    const pan = n % 2 === 0 ? 0.3 : -0.3;
    const v = this.voice(t0, 0.6, pan, 1.3, PRIO.payoff);
    this.knock(v, t0, 1700, 0.16);
    // Bronze: a hum, the strike tone an inharmonic step over it, and a bright partial that dies first.
    fmBell(v, t, f, 0.085, 1.9, 2.76, 1.2);
    fmBell(v, t, f * 0.5, 0.05, 2.6, 2, 0.5);
    fmBell(v, t, f * 2.4, 0.022, 0.5, 1.5, 0.8);
    for (let i = 0; i < 4; i++) {
      const ts = t0 + 0.14 + i * 0.42;
      this.at(v, ts, (tn) => whoosh(v, tn, 0.3, i % 2 ? 620 : 380, i % 2 ? 380 : 620, 0.05 * Math.exp(-0.45 * i), 1.2, v.bank.pink));
    }
  }

  /**
   * Off the forge gate's lip (the surge's step). At the speed asked or better the gate roars: a body of low
   * fire that opens and falls away over the 1.6 s its flames stand tall, the thud of it lighting and the
   * crackle after. Slower, it gutters: a short cough of air that sags.
   */
  private forgeGate(roar: boolean, t0: number): void {
    this.cued(roar ? 'surge.roar' : 'surge.gutter');
    const sr = this.ctx.sampleRate;
    if (!roar) {
      const v = this.voice(t0, 0.2, 0, 1, PRIO.normal);
      puff(v, t0, 0.16, 900, 220, 0.16, v.bank.brown);
      whoosh(v, t0 + 0.04, 0.4, 700, 240, 0.06, 0.8, v.bank.pink);
      return;
    }
    const v = this.voice(t0, 0.35, 0, 1.2, PRIO.payoff);
    thump(v, t0, 92, 36, 0.5, 0.2);
    // The roar: brown noise through a band that opens with the flames and closes as they fall, with a flutter.
    const g = v.gain(0, v.out);
    const end = swell(g.gain, t0, 0.5 * bandComp(320, 0.6, sr), 0.07, 0.5, 0.42);
    const bp = v.filter('bandpass', 180, 0.6, g);
    bp.frequency.setValueAtTime(180, t0);
    bp.frequency.exponentialRampToValueAtTime(620, t0 + 0.28);
    bp.frequency.exponentialRampToValueAtTime(210, t0 + 1.6);
    const am = v.gain(0.78, bp);
    v.lfo(13, 0.22, am.gain, t0, end);
    v.buffer(v.bank.brown, t0, end, am);
    // Its breath over the top, and the embers it throws.
    whoosh(v, t0, 0.9, 900, 3600, 0.08, 0.7, v.bank.pink);
    crumble(v, t0 + 0.2, 0.1, 2600, 1.2, 3, 0.5);
    this.music?.duck(0.72, t0, 0.5, 0.6);
  }

  /** A slide's hold, a quarter at a time (or one way of two): a note of glass, each higher. */
  private glassNote(n: number, t0: number): void {
    this.cued('slide.step');
    const t = this.onGrid(t0, 1, 0.15);
    const f = this.chordNote(9 + 2 * Math.max(0, Math.min(3, n - 1)));
    const v = this.voice(t, 0.6, n % 2 === 0 ? 0.3 : -0.3, 1.1, PRIO.normal);
    fmBell(v, t, f, 0.05, 0.9, 4, 0.7);
    ping(v, t, Math.min(f * 2, 9000), 0.014, 0.5);
  }

  /**
   * A lamp lit (kindle) or another eighth ridden in the guide light's wake (follow): a note up the ladder for
   * each, so the row or the wake is heard filling. A lamp catches with a small breath of flame; the wake's
   * note is softer and longer. The last of them rings the chord.
   */
  private lampNote(lamp: boolean, n: number, of: number, t0: number): void {
    this.cued(lamp ? 'kindle.step' : 'follow.step');
    const t = this.onGrid(t0, 1, 0.15);
    const f = this.note(5 + Math.max(0, Math.min(9, n - 1)));
    const v = this.voice(t, lamp ? 0.4 : 0.6, n % 2 === 0 ? 0.25 : -0.25, 1.1, PRIO.normal);
    if (lamp) {
      puff(v, t0, 0.07, 2400, 700, 0.08);
      pluck(v, t, f, 0.07, 0.2, 3);
      fmBell(v, t, f * 2, 0.035, 0.5, 3.5, 1);
    } else fmBell(v, t, f, 0.045, 0.9, 2, 0.8);
    if (n >= of && of > 0) this.chord(t + this.runGap(0.07) * 2, 0.05, 1.1, 5);
  }

  /** The carried flame burning low (three tenths and under): a dull pulse, lower and nearer each tenth lost.
   *  Above that the flame says nothing as it burns: its size on the sled is the read. */
  private flameLow(tenths: number, t0: number): void {
    if (tenths > 3 || tenths < 1) return;
    this.cued('carry.low');
    const t = this.onGrid(t0, 2, 0.3);
    const v = this.voice(t, 0.15, 0, 1, PRIO.normal);
    thump(v, t, 70 + 8 * tenths, 44, 0.16 + 0.06 * (3 - tenths), 0.1);
    puff(v, t, 0.05, 700, 260, 0.09, v.bank.brown);
  }

  /**
   * The run's legend (about one run in ten). As it is said: a long breath in from its side of the run, then
   * an open fifth low on brass with four bells climbing a ninth and a sharp fourth over it (a colour no other
   * cue in the game uses), and the band gives it room. As the rider reaches it: a held fifth, quiet, for the
   * first seconds inside. A ribbon's quarters are bells up that same chord. As it is left: two bells down.
   */
  legend(phase: 'warn' | 'start' | 'step' | 'end', side: number, n: number, t0: number): void {
    this.cued(`legend.${phase}`);
    const r = brightRoot(this.key(), 50);
    const pan = 0.35 * Math.sign(side);
    if (phase === 'warn') {
      this.swellUp(t0, 1.1, 0.07, pan);
      const t = this.onGrid(t0 + 1.1, 4, 0.5);
      this.music?.duck(0.6, t, 1.6, 0.9);
      const v = this.voice(t, 0.7, pan, 1.2, PRIO.payoff);
      this.brass(v, t, [r - 12, r - 5], 1.5, 0.034);
      const gap = this.runGap(0.11) * 2;
      [7, 14, 18, 26].forEach((x, j) => {
        const f = mtof(r + x);
        this.at(v, t + 0.05 + j * gap, (tn) => fmBell(v, tn, f, 0.06 - 0.006 * j, 1.1 + 0.3 * j, 2, 1));
      });
      this.shimmer(t + 4 * gap, 16, 9, 0.035);
    } else if (phase === 'start') {
      const t = this.onGrid(t0, 4, 0.5);
      const v = this.voice(t, 0.7, pan, 1, PRIO.normal);
      const end = pad(v, t, [mtof(r), mtof(r + 7), mtof(r + 14)], 5, 0.028, 1800, 1.2, 6, 0.3);
      v.hold(end);
      fmBell(v, t, mtof(r + 18), 0.045, 1.4, 2, 1);
    } else if (phase === 'step') {
      const t = this.onGrid(t0, 1, 0.15);
      const v = this.voice(t, 0.6, pan, 1.1, PRIO.normal);
      fmBell(v, t, mtof(r + [7, 14, 18, 26][Math.max(0, Math.min(3, n - 1))]), 0.05, 1, 2, 1);
    } else {
      const t = this.onGrid(t0, 2, 0.3);
      const v = this.voice(t, 0.7, pan, 1, PRIO.low);
      fmBell(v, t, mtof(r + 14), 0.035, 0.9, 2, 0.9);
      const lo = mtof(r + 7);
      this.at(v, t + this.runGap(0.11) * 3, (tn) => fmBell(v, tn, lo, 0.03, 1.3, 2, 0.9));
    }
  }

  /**
   * The slow hero frame on the mountain's biggest leap. Off the lip: air drawn in, cresting as the frame
   * starts (`inS` seconds on), with a low tone rising under it. At the apex: the breath held, three high
   * bells of the chord hanging for as long as the frame does. The landing is the band's own (the engine
   * brings the score back on it).
   */
  heroFrame(phase: 'lip' | 'apex' | 'out', inS: number, secs: number, t0: number): void {
    if (phase === 'out') return;
    this.cued(`heroFrame.${phase}`);
    if (phase === 'lip') {
      const dur = Math.max(0.3, Math.min(1.4, inS));
      const v = this.swellUp(t0, dur, 0.075);
      const f = this.note(0) / 2;
      const g = v.gain(0, v.out);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.09, t0 + dur);
      g.gain.setTargetAtTime(0, t0 + dur, 0.05);
      const o = v.osc('sine', f, t0, t0 + dur + 0.3, g);
      o.frequency.setValueAtTime(f, t0);
      o.frequency.exponentialRampToValueAtTime(f * 1.5, t0 + dur);
      return;
    }
    const hold = Math.max(0.6, secs);
    const r = brightRoot(this.key(), 72);
    const v = this.voice(t0, 0.8, 0, 1, PRIO.payoff);
    [0, 7, 12].forEach((x, j) => fmBell(v, t0 + 0.02 + j * 0.05, mtof(r + x), 0.04, hold * 0.9 + 0.2 * j, 2, 0.7));
    this.shimmer(t0 + 0.1, 10, 12, 0.025);
  }

  // ---------------------------------------------------------------- beats (named moments)

  /** One beat's sound at t. Beats that only leave context (stomp, near miss, bump, bank count) are
   *  read back by this frame's raw events; callouts, crashes and drift releases sound from the raw
   *  events themselves. km is placed on the grid by the engine (km()). */
  beat(b: Beat, t: number): void {
    switch (b.type) {
      case 'stomp':
        this.streak = Math.max(1, b.streak);
        break;
      case 'streakBroken':
        this.streakBroken(t);
        break;
      case 'bump':
        this.bumpSides.push(b.side);
        break;
      case 'nearMiss':
        this.nearQueue.push({ whisker: b.grade === 'whisker', side: b.side });
        break;
      case 'flow':
        if (b.phase === 'in') this.flowIn(t);
        else this.flowSnuff(t);
        break;
      case 'crash':
        // The crash's own sounds come from the raw event; 'In the flow' stops with it, and a snuff
        // still waiting for its sketchy landing's scrape is dropped.
        this.cutFlow();
        this.snuffDue = null;
        break;
      case 'bank':
        this.bankBeat(b, t);
        break;
      case 'comboLost':
        this.comboLost(b.stake, t);
        break;
      case 'bestComboPace':
        this.paceChime(t);
        break;
      case 'pass':
        this.passBeat(b, t);
        break;
      case 'passedBy':
        this.passedByBeat(b, t);
        break;
      case 'lead':
        this.leadStab(t);
        break;
      case 'raceNews':
        this.raceNews(b, t);
        break;
      case 'duel':
        this.duel(b, t);
        break;
      case 'raceCall':
        this.raceCall(b.word, t);
        // A signature rider waiting on the line is announced by their own motif, after the call.
        this.riderMotif(b.ghost.name, t + 0.45, 0, 1);
        break;
      case 'grudgeSettled':
        this.grudge(b.nemesis, t);
        break;
      case 'newGround':
        this.newGround(t);
        break;
      case 'newBest':
        this.bestChime(t);
        break;
      case 'friendBeaten':
        this.friendChime(t);
        break;
      case 'finale':
        this.finale(b, t);
        break;
      case 'missionPop':
        this.uiNow('mission', 0, t);
        break;
      case 'unlockPop':
        this.uiNow('unlock', 0, t);
        break;
      case 'charmGate':
        this.charmGate(b, t);
        break;
      case 'synergy':
        this.synergy(t);
        break;
      case 'tuck': {
        const v = this.voice(t, 0.4, 0, 0.7, PRIO.low);
        pluck(v, t, this.note(4 + b.n * 2), 0.05 + 0.014 * b.n, 0.28, 4);
        fmBell(v, t, this.note(11 + b.n * 2), 0.018 + 0.006 * b.n, 0.35, 3, 0.8);
        break;
      }
      case 'power':
        if (b.phase === 'fired') {
          const v = this.voice(t, 0.55, 0, 1.4, PRIO.payoff);
          whoosh(v, t, 0.6, 500, 6200, 0.1, 1.2);
          thump(v, t, 92, 38, 0.34, 0.16);
          this.synergy(t + 0.06);
        }
        break;
      case 'showdown':
        if (b.phase === 'start') this.showdownStart(b, t);
        else if (b.phase === 'lost') this.showdownLost(b, t);
        break;
      case 'ghostTrick':
        this.ghostTrick(b, t);
        break;
      case 'stompTick':
        this.stompTick(b.step, b.open, t);
        break;
      case 'graveyard':
        this.graveyard(t);
        break;
      case 'tumble':
        if (b.phase === 'start') this.tumbleDown(t);
        else this.tumbleUp(t);
        break;
      case 'scrape':
        this.scrape(b.side, b.speed, t);
        break;
      case 'grind':
        this.rail(b.phase === 'start', t);
        break;
      case 'stage':
        if (!b.last) this.stageCue(t);
        break;
      case 'marquee':
        if (b.phase === 'enter') this.marqueeCue(t, b.verb);
        else if (b.clean && b.total > 0 && b.took >= b.total) this.chord(t, 0.05, 0.9, 5);
        // (Round 11: the set piece's machine, heard from its card to its decision.)
        if (b.phase === 'enter') this.pieces.machineOn(b.key, b.side, t);
        else this.pieces.machineOff(t, b.key);
        break;
      case 'finish':
        // (A race with one of The Twelve sounds as it ended with them, whatever the rest of the field did.)
        this.finishCue(t, b.duel === 'won' ? 1 : b.duel === 'lost' ? Math.max(2, b.of) : b.rank, b.of);
        // Round 8: a best beaten lights the town (moments.ts): a soft bell for each lamp as it lights.
        if (b.pb) this.townBells(t + 0.25);
        // Round 12 (b1, R3): within half a second of a ghost, the photo's held note and its verdict.
        // (The critics' review: a dead heat is yours, as the placing has it, standing.ts placeAtFinish.)
        if (b.close) this.closeFinish(t, b.close.gap >= 0);
        break;
      case 'moment':
        this.moment(b.verb, b.phase as string, b.n, b.of, t, b.key);
        break;
      // Round 11 (the mech1 lane): the lamplit line and the ghosts' gift.
      case 'lamplit':
        this.lamplit(b, t);
        break;
      case 'steal':
        if (b.gift) this.giftChime(b, t);
        break;
      case 'legend':
        this.legend(b.phase, b.side, b.n, t);
        break;
      case 'heroFrame':
        this.heroFrame(b.phase, b.inS, b.secs, t);
        break;
      default:
        break;
    }
  }

  /** A stomp streak of 3 or more broken: a falling two-note bell that sags. */
  private streakBroken(t: number): void {
    const v = this.voice(t, 0.3, 0, 1.3);
    fmBell(v, t, this.note(7), 0.07, 0.22, 3.5, 1.1);
    const f = this.note(4);
    this.at(v, t + 0.13, (tn) => {
      const g = v.gain(0, v.out);
      const end = perc(g.gain, tn, 0.075, 0.003, 0.22);
      const o = v.osc('triangle', f, tn, end, v.filter('lowpass', 1800, 0.7, g));
      o.frequency.setValueAtTime(f, tn);
      o.frequency.exponentialRampToValueAtTime(f * 0.94, tn + 0.5);
      fmBell(v, tn, f, 0.05, 0.3, 2, 0.8);
    });
  }

  /**
   * 'In the flow': a 0.6 s reverse-cymbal swell under a tone in the key, landing on a soft chord over
   * a low thump. Half the flow-ins come a moment after a perfect landing (its +0.5 flow crosses the
   * line), so the cue sits about 4 dB over a skilled stretch's mix (it was 2 to 3 dB, and vanished
   * under the landing's chord); at one per combo at most (FLOW_IN_AT 2.9, slingshots no longer
   * counting: a skilled chain of 12 or more) it is never a repeat. The chord lands on the swell's peak,
   * well before any bank. A snuff or a crash stops it (cutFlow): the chord never lands after them.
   */
  private flowIn(t: number): void {
    const flow = { voices: [] as Voice[], cut: false };
    this.flowLive = flow;
    flow.voices.push(this.swellUp(t, 0.6, 0.11));
    const k = this.key();
    const v = this.voice(t, 0.55, 0, 1.3, PRIO.payoff);
    flow.voices.push(v);
    fmBell(v, t, mtof(fit(k.tonic, 79)), 0.07, 0.7, 2, 0.9);
    this.at(v, t + 0.6, (tn) => thump(v, tn, 74, 40, 0.22, 0.12));
    // The chord is built a moment before it lands: a snuff or a crash in the swell leaves it unbuilt.
    this.later(t + 0.6, (tc) => {
      if (!flow.cut) this.chord(tc, 0.07, 1.2, 5, 2, (cv) => void flow.voices.push(cv));
    });
  }

  /** The flow went out (a snuff or a crash): 'In the flow' stops with it, what still sounds of its
   *  swell, its tone and its chord fading in FLOW_CUT_TAU, and a chord still due never lands (it said
   *  the flow was on). Long after the cue (a crash a minute on) there is nothing left to cut. */
  private cutFlow(): void {
    const flow = this.flowLive;
    this.flowLive = null;
    if (!flow || flow.cut) return;
    flow.cut = true;
    const now = this.ctx.currentTime;
    for (const v of flow.voices) if (v.end > now) v.fadeOut(now, FLOW_CUT_TAU);
  }

  /**
   * 'Flow broken': a breathy pfft of pink noise, low-passed from 3 kHz (SNUFF_PFFT), above the bump,
   * the scrape and the bells it lands with (the wind's bend is ambience's). It stops 'In the flow' if
   * that is still sounding. On a sketchy landing it waits SNUFF_SKETCHY_S for the landing's scrape to
   * pass and the band sags under it for a moment. With a crash or the combo it lost it has no voice:
   * the stumble and the crash's deflating tone already say it, and a pfft on top was one sound too
   * many. It never takes a voice a payoff needs (VoicePool.room).
   * The cause is read from the frame's list, which comes before its raw events: a bump snuffs with
   * its bump beat and a bump bank, a crash with its lost combo, and a botched landing with nothing
   * of its own ('Flow broken' is then its line, the 'Sketchy' call dropped) or 'Streak broken'. So a
   * snuff with no bump and no crash is a landing's.
   */
  private flowSnuff(t: number): void {
    this.cutFlow();
    if (this.frameCrash) return;
    const tw = this.snuffTweak;
    const sketchy = !this.frameBump;
    const ts = t + (tw ? tw.delay : sketchy ? SNUFF_SKETCHY_S : 0);
    const amp = SNUFF_PFFT.amp * (tw ? tw.amp : 1);
    const f0 = tw?.f0 ?? SNUFF_PFFT.f0;
    const f1 = tw?.f1 ?? SNUFF_PFFT.f1;
    const tau = tw?.tau ?? SNUFF_PFFT.tau;
    const duck = tw ? tw.duck : sketchy ? SNUFF_SKETCHY_DUCK : 1;
    const music = this.music;
    // A crash before a waiting pfft lands owns the moment: the pfft is dropped (crash: snuffDue null).
    const due = {};
    this.snuffDue = due;
    this.later(ts, (tt) => {
      if (this.snuffDue !== due) return;
      this.snuffDue = null;
      if (music && duck < 1) music.duck(duck, tt, 0.16, 0.3);
      if (this.snuffMute || !this.pool.room(PRIO.normal)) return;
      const v = this.voice(tt, 0.08);
      puff(v, tt, amp, f0, f1, tau, v.bank.pink);
    });
  }

  /**
   * A cash-in. Tier 0 keeps the arpeggio; tiers 1 to 3 roll instead, on the HUD's clock (cues.ts
   * bankRoll, from src/game/stake.ts): the origin's tock, the 'xN' chip slamming on, one tick per
   * count step climbing the ladder (the steps the figure shows, in equal time), then the product
   * landing on a bell at BANK_CHIP_MS + BANK_ROLL_MS[tier]. Tiers 2 and 3 (not a bump bank) drop the
   * band DROP_S before the landing, so the last count steps tick on into the silence, and slam it back
   * on the figure; tier 3 swells a cymbal into the gap. A bank the HUD does not roll lands at once.
   */
  private bankBeat(b: BeatOf<'bank'>, t: number): void {
    this.bankBeats++;
    const tier = Math.max(0, Math.min(3, Math.round(b.tier)));
    if (tier === 0) {
      this.bank(b.points, t);
      if (b.points >= 1500 && this.music && !this.sidechained) this.music.duck(DUCK_BANK, t, 0.3, 0.3);
      return;
    }
    const roll = bankRoll(b);
    const r = ROLL_LADDER[tier];
    const land = t + roll.land;
    // A drop needs a roll to drop into (tiers 2 and 3, not a bump bank). Its ticks run dry, so none
    // leaves a tail in the gap.
    const drop = tier >= 2 && !b.bump && roll.land > DROP_S;
    const v = this.voice(t, drop ? 0.06 : 0.25, 0, 1.4, PRIO.payoff);
    mallet(v, t, this.note(r.lo), 0.07, 0.08);
    if (roll.chip !== null) {
      this.at(v, t + roll.chip - 0.02, (tc) => {
        this.knock(v, tc, 1800, 0.11);
        thump(v, tc, 170, 90, 0.14, 0.03);
      });
    }
    const n = roll.ticks.length;
    const gapAt = roll.land - DROP_S;
    for (let i = 1; i <= n; i++) {
      const e = i / n;
      const f = this.note(r.lo + Math.round(((r.hi - r.lo) * (i - 1)) / Math.max(1, n - 1)));
      // Inside the drop the count goes on ticking into the silence, a whisper of itself (no click),
      // so the gap still reads as a gap.
      const inGap = drop && roll.ticks[i - 1] >= gapAt - 0.005;
      const amp = (0.04 + 0.03 * e) * (inGap ? DROP_TICK : 1);
      this.at(v, t + roll.ticks[i - 1], (tn) => {
        ping(v, tn, f, amp, inGap ? 0.025 : 0.035);
        if (!inGap) this.click(v, tn, 0.016);
      });
    }
    const top = ladder(this.key(), r.hi);
    this.later(land, (tc) => {
      const fv = this.voice(tc, 0.45, 0.2, 1.5, PRIO.payoff);
      fmBell(fv, tc, mtof(top), 0.12, 0.7 + 0.15 * tier, 3.5, 1.4);
      fmBell(fv, tc, mtof(fit(top, 60)), 0.07, 0.6, 2, 1);
      fv.buffer(fv.bank.jingle, tc, tc + 0.45, fv.gain(0.15 + 0.03 * tier, fv.out), 1.05, false);
    });
    const music = this.music;
    if (tier === 1) {
      if (music && !this.sidechained) this.later(t, (td) => music.duck(DUCK_BANK, td, 0.3, 0.3));
      return;
    }
    this.chord(land, 0.08, 1 + 0.2 * tier, 5);
    if (tier === 3) this.shimmer(land + 0.05, 16, 9, 0.045);
    if (!drop) {
      // No roll to drop into (the HUD punches the figure at once): the slam alone. A bump bank stays
      // small, the bump owns that beat.
      if (!b.bump) this.slam(land, tier === 3);
      return;
    }
    if (tier === 3) this.later(land - DROP_S - 0.5, (ts) => this.swellUp(ts, 0.5, 0.1, 0, true));
    this.later(
      land - DROP_S,
      (td) => {
        music?.duck(0.12, td, DROP_S, 0.05, 0.006);
        this.bed?.(td, DROP_S, 0.25);
      },
      TIMELINE_LEAD,
    );
    this.later(land, (ts) => this.slam(ts, tier === 3), TIMELINE_LEAD);
  }

  /** A lost combo: the song trips (two stumbling kicks off the grid), a pad note sags a semitone
   *  from 500 at stake, and a sub drop on the tonic from 2,000. (The deflating glide is the raw
   *  comboLost's; the hard duck is the crash's.) */
  private comboLost(stake: number, t: number): void {
    const k = this.key();
    const v = this.voice(t, 0.1, 0, 1.2, PRIO.payoff);
    thump(v, t, 120, 52, 0.26, 0.045);
    this.at(v, t + 0.085, (tn) => thump(v, tn, 100, 44, 0.2, 0.05));
    this.at(v, t + 0.23, (tn) => {
      thump(v, tn, 82, 36, 0.16, 0.07);
      puff(v, tn, 0.08, 900, 250, 0.06, v.bank.brown);
    });
    if (stake >= 500) {
      const r = fit(k.tonic + k.bright, 55);
      const g = v.gain(0, v.out);
      const end = swell(g.gain, t, 0.05, 0.03, 0.35, 0.18);
      const lp = v.filter('lowpass', 1500, 0.6, g);
      lp.frequency.setValueAtTime(1500, t);
      lp.frequency.exponentialRampToValueAtTime(500, t + 0.6);
      for (const [x, d] of [
        [0, -6],
        [7, 6],
      ] as const) {
        const f = mtof(r + x);
        const o = v.osc(v.bank.warmSaw, f, t, end, lp, d);
        o.frequency.setValueAtTime(f, t + 0.02);
        o.frequency.exponentialRampToValueAtTime(f * 0.9439, t + 0.42);
      }
    }
    if (stake >= 2000) {
      // The floor gives way: a sub on the tonic sliding down an octave.
      const f0 = mtof(fit(k.tonic, 33));
      const g = v.gain(0, v.out);
      const end = perc(g.gain, t, 0.42, 0.012, 0.3);
      const o = v.osc('sine', f0, t, end, g);
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f0 * 0.5, t + 1.1);
      const hg = v.gain(0.12, g);
      const o2 = v.osc('triangle', f0 * 2, t, end, hg);
      o2.frequency.setValueAtTime(f0 * 2, t);
      o2.frequency.exponentialRampToValueAtTime(f0, t + 1.1);
    }
  }

  /** 'Best combo pace': a light gold-white chime, contour A (rising 1-3-5), glassy and quick. */
  private paceChime(t: number): void {
    const r = brightRoot(this.key(), 67);
    const v = this.voice(t, 0.45, 0.15, 1.3, PRIO.payoff);
    [0, 4, 7].forEach((x, i) =>
      this.at(v, t + i * 0.085, (tn) => {
        fmBell(v, tn, mtof(r + x), 0.08, i === 2 ? 0.55 : 0.3, 3.5, 1.2);
        ping(v, tn, mtof(r + x + 12), 0.022, 0.1);
      }),
    );
  }

  /** New ground: a cymbal swell under contour B (5-3-1, then the leap to the 5 above) in round,
   *  low bells, and the bright chord as the swell peaks. */
  private newGround(t: number): void {
    this.swellUp(t, 0.6, 0.08);
    const r = brightRoot(this.key(), 60);
    const v = this.voice(t, 0.5, -0.1, 1.3, PRIO.payoff);
    for (const [x, dt] of [
      [7, 0],
      [4, 0.11],
      [0, 0.22],
      [19, 0.36],
    ] as const) {
      this.at(v, t + dt, (tn) => fmBell(v, tn, mtof(r + x), x === 19 ? 0.1 : 0.075, x === 19 ? 0.9 : 0.3, 2, 1.1));
    }
    this.chord(t + 0.6, 0.07, 1.1, 5);
  }

  /** New best (mid-run): contour C, a two-note fanfare from the root to its octave, brass and bell. */
  private bestChime(t: number): void {
    const r = brightRoot(this.key(), 55);
    const v = this.voice(t, 0.4, 0, 1.3, PRIO.payoff);
    this.brass(v, t, [r, r + 7], 0.14, 0.038);
    fmBell(v, t, mtof(r + 12), 0.08, 0.3, 3.5, 1.3);
    this.at(v, t + 0.17, (tn) => {
      this.brass(v, tn, [r + 12, r + 19, r + 24], 0.5, 0.04);
      fmBell(v, tn, mtof(r + 24), 0.11, 0.85, 3.5, 1.4);
    });
    this.shimmer(t + 0.22, 10, 10, 0.035);
  }

  /** A pass, voiced by its word. The ladder note climbs per shown pass (step 5 + n - 1) and holds at
   *  the top from the 8th, adding an octave instead of wrapping. Muted passes are silent. Overtaking
   *  your best (its ghost, alive) crowns whatever the word plays with the gold-white bell pair: the
   *  word is almost never 'yourBest' (a slingshot, a chain, a retake or a duel comes first in
   *  race.ts), so the pair keys on the ghost, not the word. */
  private passBeat(b: BeatOf<'pass'>, t: number): void {
    if (b.muted || b.word === 'jostle') return;
    const n = Math.max(1, Math.round(b.ladder) || 1);
    const i = 5 + Math.min(n - 1, 7);
    const octave = b.octave || n > 8;
    const p = panOf(b.ghost.dx, 3, 0.6);
    if (b.word === 'beat') {
      // A wreck passed: the lantern chime, no rush of air.
      const v = this.voice(t, 0.55, p * 0.6);
      fmBell(v, t, this.note(9), 0.09, 0.25, 3.5, 1.1);
      fmBell(v, t + 0.06, this.note(11), 0.035, 0.45, 2.4, 0.8);
      return;
    }
    const best = b.ghost.kind === 'you' && t - this.goldAt >= GOLD_GAP_S;
    const v = this.voice(t, 0.3, p, 1, best ? PRIO.payoff : PRIO.normal);
    if (v.pan) {
      v.pan.setValueAtTime(p, t);
      v.pan.linearRampToValueAtTime(p * 0.4, t + 0.35);
    }
    if (b.word === 'slung') whoosh(v, t, 0.3, 1200, 4200, 0.12, 1.2);
    else if (b.word === 'tookBack') {
      whoosh(v, t, 0.16, 2600, 900, 0.05, 1.2);
      whoosh(v, t + 0.1, 0.3, 700, 2400, 0.09, 1.1);
    } else whoosh(v, t, 0.35, 700, 2400, 0.1, 1.1);
    // Round 8 (the events lane): the passed ghost coming apart into motes, a glassy fizz falling away behind.
    whoosh(v, t + 0.05, 0.3, 7000, 2600, 0.028, 2.2, v.bank.white);
    const tb = this.onGrid(t + 0.06, 1, 0.14);
    if (best) {
      this.goldAt = t;
      // On its own word the pair is the sound; over another word it lands after the word's figure
      // (the slingshot's pluck run, a chain's added bells).
      const after = b.word === 'yourBest' ? 0 : b.word === 'slung' ? 0.2 : b.word === 'double' || b.word === 'triple' || b.word === 'streak' ? 0.16 : 0.12;
      this.goldBell(v, tb + after, b.word !== 'streak' && b.word !== 'duelWon' && b.word !== 'heldOff', b.word === 'yourBest' ? 0.1 : 0.085);
    }
    // Inside the gap the pass plays its ladder bell like any other.
    if (b.word === 'yourBest' && best) return;
    fmBell(v, tb, this.note(i), 0.1, 0.4, 2, 1.1);
    ping(v, tb, this.note(i + 5), 0.03, 0.15);
    if (octave) ping(v, tb + 0.03, this.note(i + 10), 0.028, 0.25);
    // The duel's result beat came first this frame with its own brass: the pass adds none.
    if ((b.word === 'duelWon' || b.word === 'heldOff') && this.duelWon.has(b.ghost.id)) return;
    switch (b.word) {
      case 'slung':
        for (let j = 0; j < 3; j++) {
          const f = this.note(i - 2 + 2 * j);
          this.at(v, tb + 0.05 + j * 0.045, (tn) => pluck(v, tn, f, 0.09, 0.14, 3.5));
        }
        break;
      case 'double':
      case 'triple':
      case 'streak': {
        // Chains: the bell gains a third, then a fifth.
        const add = b.word === 'double' ? [2] : [2, 3];
        add.forEach((x, j) => {
          const f = this.note(i + x);
          this.at(v, tb + 0.05 * (j + 1), (tn) => fmBell(v, tn, f, 0.075, 0.4, 2, 1.1));
        });
        if (b.word === 'streak') this.shimmer(tb + 0.12, 6, 10, 0.03);
        break;
      }
      case 'duelWon':
      case 'heldOff': {
        const r = brightRoot(this.key(), 43);
        this.at(v, tb + 0.02, (tn) => this.brass(v, tn, [r, r + 7, r + 12], b.word === 'duelWon' ? 0.3 : 0.22, 0.045));
        if (b.word === 'heldOff') thump(v, tb, 90, 55, 0.18, 0.06);
        break;
      }
      default:
        break;
    }
  }

  /** Your best overtaken: the gold-white bell pair (the bright root, then its octave) on the pass's
   *  voice, and a short shimmer unless the word already has one. Over another word's figure it sits
   *  1.4 dB lower (amp), so the stack in a start-line bunch keeps the master under -6 dBFS. */
  private goldBell(v: Voice, t: number, sparkle: boolean, amp = 0.1): void {
    const r = brightRoot(this.key(), 67);
    this.at(v, t, (tn) => fmBell(v, tn, mtof(r), amp, 0.5, 3.5, 1.2));
    this.at(v, t + 0.09, (tn) => fmBell(v, tn, mtof(r + 12), amp, 0.8, 3.5, 1.3));
    if (sparkle) this.shimmer(t + 0.12, 6, 10, 0.035);
  }

  /** A ghost overtakes you, on its side: the rush, then a falling pair. */
  private passedByBeat(b: BeatOf<'passedBy'>, t: number): void {
    if (b.muted) return;
    const p = panOf(b.ghost.dx, 3, -0.6);
    const v = this.voice(t, 0.4, p * 0.4);
    if (v.pan) {
      v.pan.setValueAtTime(p * 0.4, t);
      v.pan.linearRampToValueAtTime(p, t + 0.4);
    }
    whoosh(v, t, 0.4, 1800, 600, 0.08, 1);
    // A signature rider goes by on their own motif (never past your wreck); the crowd on the falling pair.
    if (!b.wreck && this.riderMotif(b.ghost.name, t + 0.05, p * 0.6, 0.8)) return;
    fmBell(v, t + 0.05, this.note(2), 0.06, 0.25, 2.4, 1);
    fmBell(v, t + 0.17, this.note(0), 0.06, 0.45, 2.4, 1);
  }

  /** When each rider's motif last played: one going back and forth with you is not announced every time. */
  private readonly motifAt = new Map<string, number>();

  /**
   * A signature rider's motif (motifs.ts), in the key playing and on the music's eighths, in the rider's
   * own voice. False for the crowd, and for a rider whose motif played within the last MOTIF_GAP_S.
   */
  private riderMotif(name: string, t0: number, pan: number, level: number): boolean {
    const m = motifFor(name);
    if (!m) return false;
    if (t0 - (this.motifAt.get(name) ?? -100) < MOTIF_GAP_S) return false;
    this.motifAt.set(name, t0);
    this.playMotif(m, t0, pan, level);
    return true;
  }

  /** A motif by itself (the jukebox plays every rider's). */
  playMotif(m: Motif, t0: number, pan = 0, level = 1): void {
    const t = this.onGrid(t0, 2, 0.3);
    const g = this.band?.grid();
    const eighth = g && g.dur > 0 ? Math.min(0.24, Math.max(0.09, g.dur * 2)) : 0.13;
    const root = brightRoot(this.key(), 60) + 12 * m.oct;
    const v = this.voice(t, 0.5, pan, 1.1 * level, PRIO.payoff);
    for (const [semi, at, len] of m.notes) {
      const f = mtof(root + semi);
      const dur = len * eighth;
      this.at(v, t + at * eighth, (tn) => {
        switch (m.voice) {
          case 'brass':
            this.brass(v, tn, [root + semi], Math.max(0.12, dur * 0.9), 0.05);
            break;
          case 'bell':
            fmBell(v, tn, f, 0.075, 0.5 + dur, 3.5, 1.2);
            break;
          case 'glass':
            fmBell(v, tn, f, 0.06, 0.4 + dur, 2.76, 0.9);
            ping(v, tn, f * 2, 0.02, 0.3);
            break;
          case 'pluck':
            pluck(v, tn, f, 0.11, 0.2 + dur * 0.5, 4);
            break;
          case 'whistle': {
            // A breathy sine with a little scoop up into the note.
            const e = v.gain(0, v.out);
            const end = swell(e.gain, tn, 0.05, 0.03, Math.max(0.06, dur * 0.85), 0.08);
            const o = v.osc('sine', f, tn, end, e);
            o.frequency.setValueAtTime(f * 0.97, tn);
            o.frequency.exponentialRampToValueAtTime(f, tn + 0.05);
            break;
          }
        }
      });
    }
  }

  /** Into the lead: a brass 1-3-5 stab, a timpani and a high bell. */
  private leadStab(t: number): void {
    const r = brightRoot(this.key(), 55);
    const v = this.voice(t, 0.4, 0, 1.2, PRIO.payoff);
    this.brass(v, t, [r, r + 4, r + 7], 0.32, 0.04);
    thump(v, t, 98, 70, 0.2, 0.15);
    fmBell(v, t + 0.02, mtof(r + 24), 0.07, 0.7, 3.5, 1.3);
  }

  /** Race news: a distant thump and a mint sigh, panned to the ghost and fading with distance. */
  private raceNews(b: BeatOf<'raceNews'>, t: number): void {
    // 'Pulled away' always follows its lost duel in the same frame, whose sigh already says it.
    if (b.news === 'pulledAway' && this.duelLost.has(b.ghost.id)) return;
    const g = clamp(Number.isFinite(b.gain) ? b.gain : 1, 0.15, 1);
    const pan = clamp(Number.isFinite(b.pan) ? b.pan : 0, -0.8, 0.8);
    const v = this.voice(t, 0.6, pan, 1, PRIO.low);
    if (b.news === 'unlockTease') {
      fmBell(v, t, this.note(5), 0.04, 0.3, 3.5, 1);
      fmBell(v, t + 0.12, this.note(7), 0.045, 0.6, 3.5, 1.1);
      return;
    }
    const wipe = b.news === 'wipeout' || b.news === 'wipeoutBehind';
    if (wipe) {
      thump(v, t, 70, 40, 0.14 * g, 0.09);
      puff(v, t, 0.06 * g, 700, 200, 0.12, v.bank.brown);
    }
    const s = wipe ? 0.05 : 0.04;
    fmBell(v, t + 0.08, this.note(4), s * g, 0.3, 2.4, 0.8);
    fmBell(v, t + 0.22, this.note(2), s * g, 0.55, 2.4, 0.8);
  }

  /** Duels: a low, tense call as one opens; brass when you win it; a sigh when it pulls away. */
  private duel(b: BeatOf<'duel'>, t: number): void {
    const p = panOf(b.ghost.dx, 3, 0) * 0.6;
    const v = this.voice(t, 0.35, p, 1.2, b.phase === 'won' || b.phase === 'heldOff' ? PRIO.payoff : PRIO.normal);
    const r = brightRoot(this.key(), 43);
    switch (b.phase) {
      case 'open':
        fmBell(v, t, this.note(0), 0.06, 0.25, 2.4, 1);
        fmBell(v, t + 0.14, this.note(-1), 0.06, 0.45, 2.4, 1);
        thump(v, t, 64, 44, 0.2, 0.08);
        break;
      case 'won':
      case 'heldOff':
        this.duelWon.add(b.ghost.id);
        fmBell(v, t, this.note(b.phase === 'won' ? 10 : 8), 0.09, 0.5, 3.5, 1.2);
        this.brass(v, t + 0.02, [r, r + 7, r + 12], 0.3, 0.045);
        this.shimmer(t + 0.1, 6, 10, 0.03);
        break;
      case 'lost':
        this.duelLost.add(b.ghost.id);
        fmBell(v, t, this.note(3), 0.045, 0.3, 2.4, 0.8);
        fmBell(v, t + 0.16, this.note(1), 0.04, 0.5, 2.4, 0.8);
        break;
      default:
        break;
    }
  }

  // ---------------------------------------------------------------- round 8: the air, charms and rivals

  /**
   * A named trick landed (round 8, G1), over the style note it is paid with: each family has its own voice in the
   * game's bells and plucks. A grab is a paper pluck that climbs with its tier; a combination two bells a fourth apart
   * through a short rush; a Crosswind a bent twang (late, a bright tink on top); a rail's end a ring of steel, a wall's
   * bound a soft thump; the sled's own move three notes of its own. A trick new to the run adds a little shimmer; a
   * deep grab held to the end and landed adds a low bell under it (the dare paid). Spin and Backflip keep the style
   * note's own voice.
   */
  private trick(id: number, tier: number, halfTurns: number, flips: number, late: boolean, fresh: boolean, t0: number): void {
    const t = Math.max(t0, this.styleNext - STYLE_GAP * 0.5);
    const v = this.voice(t, 0.32, rand(-0.2, 0.2), 1.3);
    if (id >= TRICK.railGrab && id <= TRICK.spiritStretch) {
      const i = 5 + tier * 2;
      pluck(v, t, this.note(i), 0.12, 0.26, 4.5);
      pluck(v, t + 0.05, this.note(i + 2), 0.1, 0.32, 4.5);
    } else if (id >= TRICK.paperWheel && id <= TRICK.spiritKnot) {
      whoosh(v, t, 0.22, 900, 3600, 0.05, 1.2);
      const base = 4 + Math.min(4, halfTurns + flips);
      fmBell(v, t, this.note(base), 0.07, 0.35, 3.5, 1.2);
      this.at(v, t + 0.07, (tn) => fmBell(v, tn, this.note(base + 3), 0.08, 0.5, 3.5, 1.4));
      if (id === TRICK.spiritKnot) this.at(v, t + 0.14, (tn) => fmBell(v, tn, this.note(base + 6), 0.07, 0.6, 2, 1));
    } else if (id === TRICK.crosswind) {
      pluck(v, t, this.note(6), 0.13, 0.22, 3.5, v.out, late ? 0.06 : 0.03);
      if (late) {
        ping(v, t + 0.04, this.note(14), 0.05, 0.09);
        fmBell(v, t + 0.06, this.note(12), 0.06, 0.4, 5, 0.9);
      }
    } else if (id === TRICK.lamppost) {
      fmBell(v, t, this.note(9), 0.07, 0.6, 3.5, 2.2);
      ping(v, t + 0.01, this.note(16), 0.03, 0.15);
    } else if (id === TRICK.snowHare) {
      thump(v, t, 120, 70, 0.16, 0.05);
      pluck(v, t + 0.03, this.note(8), 0.1, 0.25, 3);
    } else if (id >= TRICK.pineBow) {
      // The sled's own: three notes, each sled its own turn of them.
      const shape = [[0, 2, 4], [0, 4, 2], [4, 2, 0], [0, 3, 6], [2, 5, 3], [4, 0, 4]][(id - TRICK.pineBow) % 6];
      shape.forEach((d, k) => this.at(v, t + k * 0.07, (tn) => fmBell(v, tn, this.note(7 + d), 0.07, 0.4, 2, 1)));
    }
    if (fresh) this.shimmer(t + 0.08, 5, 10, 0.022);
    // (The dare paid: a grab of the second tier or the third, let go into the landing.)
    if (tier >= 2 && (id === TRICK.lanternReach || id === TRICK.spiritStretch || (id >= TRICK.paperWheel && id <= TRICK.spiritKnot))) {
      fmBell(v, t + 0.02, this.note(tier >= 3 ? -3 : -1), 0.08, 0.8, 1.5, 0.8);
    }
  }

  /** A grab in the air: a soft flick of cloth as the hand finds the rail, a tick that climbs with each tier (the
   *  dare counted out), a twang as a tweak starts and a swirl for a rail's, a wall's or the sled's own move. */
  private grab(phase: string, tier: number, side: number, trick: number, t: number): void {
    const v = this.voice(t, 0.15, side * 0.35, 1, PRIO.low);
    switch (phase) {
      case 'start':
        puff(v, t, 0.07, 5200, 2600, 0.025, v.bank.white);
        break;
      case 'tier':
        // The ticks go up the ladder, one a tier; the third rings longer.
        ping(v, t, this.note(6 + tier * 3), 0.05 + 0.012 * tier, tier >= 3 ? 0.18 : 0.08);
        if (tier >= 2) ping(v, t + 0.035, this.note(8 + tier * 3), 0.03, 0.08);
        break;
      case 'tweak':
        pluck(v, t, this.note(4), 0.08, 0.12, 3, v.out, -0.04);
        break;
      case 'move':
        whoosh(v, t, 0.3, 700, 2800, 0.05, 1.4);
        if (trick >= TRICK.pineBow) ping(v, t + 0.05, this.note(11), 0.035, 0.12);
        break;
      default:
        break;
    }
  }

  /** A charm gate (round 8, G2): as it comes up, three soft notes left to right, one an arch; a charm taken, a chime
   *  in its family's voice (speed a quick rising pluck, style a pair of bells, survival a warm low bell under a
   *  pad's breath). */
  private charmGate(b: BeatOf<'charmGate'>, t: number): void {
    if (b.phase === 'near') {
      const v = this.voice(t, 0.5, 0, 0.9, PRIO.low);
      [-0.6, 0, 0.6].forEach((p, k) => this.at(v, t + k * 0.11, (tn) => void fmBell(v, tn, this.note(7 + k * 2), 0.04, 0.5, 2, 0.8, v.panner(p, v.out))));
      return;
    }
    const fam = charmFamily(b.id);
    const pan = b.lane === 0 ? -0.4 : b.lane === 2 ? 0.4 : 0;
    const v = this.voice(t, 0.45, pan, 1.4, PRIO.payoff);
    whoosh(v, t, 0.35, 1400, 5200, 0.06, 1.1);
    if (fam === 'speed') {
      [5, 7, 9, 12].forEach((i, k) => this.at(v, t + k * 0.045, (tn) => void pluck(v, tn, this.note(i), 0.12, 0.3, 4)));
    } else if (fam === 'style') {
      fmBell(v, t, this.note(7), 0.08, 0.6, 3.5, 1.4);
      this.at(v, t + 0.09, (tn) => void fmBell(v, tn, this.note(11), 0.09, 0.8, 3.5, 1.6));
    } else {
      fmBell(v, t, this.note(0), 0.09, 1.1, 1.5, 0.9);
      pad(v, t, [this.note(2), this.note(4)], 0.6, 0.03, 1800, 0.05, 6, 0.2);
    }
  }

  /** A named pair completed: the bright chord a step up, and a shimmer. */
  private synergy(t: number): void {
    this.chord(t + 0.05, 0.06, 0.9, 5, 2);
    this.shimmer(t + 0.12, 9, 11, 0.03);
  }

  /** A showdown begins (round 8, G3): a rush up into two low brass notes and a bell, then the rider's own motif if it
   *  has one. It is a challenge, not a reward: low, and short. */
  private showdownStart(b: BeatOf<'showdown'>, t: number): void {
    const p = panOf(b.ghost.dx, 3, 0) * 0.6;
    this.swellUp(t, 0.28, 0.05, p);
    const v = this.voice(t + 0.28, 0.4, p, 1.3, PRIO.payoff);
    const r = brightRoot(this.key(), 43);
    this.at(v, t + 0.28, (tn) => {
      thump(v, tn, 70, 40, 0.26, 0.1);
      this.brass(v, tn, [r - 12, r - 5], 0.35, 0.05);
      fmBell(v, tn + 0.02, this.note(1), 0.07, 0.6, 2.4, 1.1);
    });
    this.riderMotif(b.ghost.name, t + 0.8, p, 0.8);
  }

  /** A showdown won: a short fanfare that lands with the lantern cell it lights. */
  private showdownWon(t: number): void {
    const v = this.voice(t, 0.4, 0, 1.4, PRIO.payoff);
    const r = brightRoot(this.key(), 43);
    this.brass(v, t, [r, r + 7, r + 12, r + 16], 0.4, 0.045);
    fmBell(v, t + 0.02, this.note(12), 0.09, 0.7, 3.5, 1.3);
    this.shimmer(t + 0.1, 8, 10, 0.03);
  }

  /** A showdown lost: two falling bells, quiet. */
  private showdownLost(b: BeatOf<'showdown'>, t: number): void {
    const v = this.voice(t, 0.35, panOf(b.ghost.dx, 3, 0) * 0.5, 1, PRIO.normal);
    fmBell(v, t, this.note(4), 0.045, 0.35, 2.4, 0.8);
    fmBell(v, t + 0.18, this.note(0), 0.04, 0.6, 2.4, 0.8);
  }

  /** A wisp stolen: a rush drawn in toward the rider and a glassy tink as it reaches the lantern. */
  private steal(t: number): void {
    const v = this.voice(t, 0.4, 0, 1.2);
    whoosh(v, t, 0.3, 4800, 1200, 0.05, 1.6);
    fmBell(v, t + 0.22, this.note(13), 0.06, 0.5, 5, 0.8);
    ping(v, t + 0.24, this.note(17), 0.025, 0.12);
  }

  /** Round 11: the lamplit line. As it comes into sight, one low bell under the card. Each lamp taken, a step up a
   *  five-note scale (the style ladder's own notes, so it sits in the key) with a breath of paper; the fifth resolves
   *  into a chord over the lantern's own lit sting (the sim's lantern event rings that); a line gone dark, a soft hiss
   *  and a low bell that is cut short. */
  private lamplit(b: BeatOf<'lamplit'>, t: number): void {
    const pan = b.side * 0.25;
    if (b.phase === 'near') {
      const v = this.voice(t, 0.3, pan, 1, PRIO.low);
      fmBell(v, t, this.note(0), 0.045, 0.9, 2.4, 0.8);
      return;
    }
    if (b.phase === 'lamp') {
      if (b.n >= b.of) return;
      const v = this.voice(t, 0.3, pan, 1.2, PRIO.normal);
      fmBell(v, t, this.note(4 + b.n), 0.07, 0.5, 3.5, 1.1);
      ping(v, t + 0.01, this.note(9 + b.n), 0.02, 0.1);
      puff(v, t, 0.05, 3200, 1400, 0.06);
      return;
    }
    if (b.phase === 'lit') {
      const v = this.voice(t, 0.5, pan, 1.4, PRIO.payoff);
      fmBell(v, t, this.note(9), 0.08, 0.7, 3.5, 1.2);
      this.chord(t + 0.06, 0.055, 1.1, 5);
      this.shimmer(t + 0.12, 8, 10, 0.03);
      return;
    }
    if (b.n <= 0) return;
    const v = this.voice(t, 0.4, pan, 1, PRIO.normal);
    whoosh(v, t, 0.35, 2600, 500, 0.05, 0.8, v.bank.pink);
    fmBell(v, t + 0.04, this.note(0), 0.04, 0.16, 2.4, 0.6);
  }

  /** Round 11: a ghost's gift. Two soft notes of the ghosts' rounder bell from the ghost's side as its light leaves it,
   *  the second a little brighter as it reaches the rider's lantern. */
  private giftChime(b: BeatOf<'steal'>, t: number): void {
    const v = this.voice(t, 0.4, panOf(b.ghost.dx, 3, 0) * 0.6, 1.1, PRIO.normal);
    fmBell(v, t, this.note(7), 0.05, 0.35, 2.4, 1);
    this.at(v, t + 0.12, (tn) => fmBell(v, tn, this.note(11), 0.055, 0.55, 2.4, 1.1));
  }

  /** The start-line call: a two-note 'vs' motif, coloured by who is waiting. */
  private raceCall(word: BeatOf<'raceCall'>['word'], t: number): void {
    const v = this.voice(t, 0.4, 0, 1.2, PRIO.payoff);
    const second = word === 'nemesis' ? -1 : word === 'racing' ? 5 : 7;
    fmBell(v, t, this.note(0), 0.06, 0.3, 2, 1);
    fmBell(v, t + 0.12, this.note(second), 0.06, 0.55, 2, 1);
    if (word === 'nemesis' || word === 'rematch') thump(v, t + 0.12, 70, 42, word === 'nemesis' ? 0.24 : 0.16, 0.1);
    if (word === 'nemesis') this.brass(v, t + 0.12, [brightRoot(this.key(), 43)], 0.35, 0.035);
    if (word === 'racing') this.shimmer(t + 0.16, 6, 10, 0.025);
  }

  /** Grudge settled: the chord turns from minor to major 0.22 s later, on a timpani. A nemesis
   *  down adds brass and a shimmer. */
  private grudge(nemesis: boolean, t: number): void {
    const r = brightRoot(this.key(), 55);
    const v = this.voice(t, 0.5, 0, 1.3, PRIO.payoff);
    [0, 3, 7].forEach((x, i) => fmBell(v, t + i * 0.018, mtof(r + x), 0.065, 0.3, 2, 1));
    this.at(v, t + 0.22, (tn) => {
      [0, 4, 7, 12].forEach((x, i) => fmBell(v, tn + i * 0.018, mtof(r + x), 0.08, 0.9, 2, 1.1));
      thump(v, tn, 98, 70, 0.3, 0.22);
      if (nemesis) this.brass(v, tn, [r, r + 7, r + 12, r + 16], 0.7, 0.045);
    });
    if (nemesis) this.shimmer(t + 0.3, 14, 9, 0.04);
  }

  /** A friend's distance beaten: a mint chime (the ghosts' rounder bell) with sleigh bells. */
  private friendChime(t: number): void {
    const v = this.voice(t, 0.5, 0.1, 1.3, PRIO.payoff);
    [5, 8, 10].forEach((s, i) => {
      const f = this.note(s);
      this.at(v, t + i * 0.07, (tn) => fmBell(v, tn, f, 0.085, i === 2 ? 0.8 : 0.35, 2.4, 1.1));
    });
    v.buffer(v.bank.jingle, t + 0.14, t + 0.6, v.gain(0.14, v.out), 1.1, false);
    this.shimmer(t + 0.2, 10, 10, 0.03);
  }

  /** Event finales. The avalanche escape is the raw success event's (drop-out, then slam and
   *  fanfare); the yeti hop's brass is its style event's. */
  private finale(b: BeatOf<'finale'>, t: number): void {
    const r = brightRoot(this.key(), 55);
    switch (b.outcome) {
      case 'caught': {
        // Gift Storm, by the finale's grade (finales.ts: 0 none caught, 1 some, 2 a big haul of 36 or
        // more, 3 the clean sweep): a cascade that grows with it, the sleigh bells from a big haul,
        // the bright chord and a shimmer only for the sweep. None caught: a falling pair.
        const c = stormCascade(b.grade);
        const v = this.voice(t, 0.4, 0.2, 1.2, PRIO.payoff);
        if (c.falling) {
          fmBell(v, t, this.note(4), 0.05, 0.3, 2.4, 0.8);
          this.at(v, t + 0.16, (tn) => fmBell(v, tn, this.note(2), 0.045, 0.5, 2.4, 0.8));
          break;
        }
        for (let j = 0; j < c.notes; j++) {
          const f = this.note(4 + j);
          this.at(v, t + j * 0.055, (tn) => fmBell(v, tn, f, 0.06 + 0.004 * j, 0.3, 2, 1));
        }
        if (b.grade >= 2) v.buffer(v.bank.jingle, t, t + 0.45, v.gain(0.16, v.out), 1, false);
        if (c.chord) {
          this.chord(t + c.notes * 0.055, 0.075, 1, 5);
          this.shimmer(t + c.notes * 0.055 + 0.05, 12, 9, 0.04);
        }
        break;
      }
      case 'hopped': {
        const v = this.voice(t, 0.3, 0, 1.2, PRIO.payoff);
        thump(v, t, 98, 66, 0.3, 0.22);
        this.shimmer(t + 0.08, 12, 9, 0.04);
        break;
      }
      case 'dodged': {
        // A low brass 'ha'.
        const v = this.voice(t, 0.3, 0, 1.2, PRIO.payoff);
        this.brass(v, t, [r - 12, r - 5], 0.16, 0.05);
        fmBell(v, t + 0.02, mtof(r + 12), 0.06, 0.35, 3.5, 1.1);
        break;
      }
      case 'rode': {
        const v = this.voice(t, 0.6, -0.2, 1.2, PRIO.payoff);
        this.whistle(v, t, fit(this.key().tonic, 60), this.ctx.sampleRate);
        fmBell(v, t, mtof(r + 12), 0.07, 0.8, 2.4, 1);
        fmBell(v, t + 0.12, mtof(r + 19), 0.07, 0.9, 2.4, 1);
        break;
      }
      case 'passed': {
        const v = this.voice(t, 0.6, 0.3);
        fmBell(v, t, this.note(2), 0.04, 0.4, 2.4, 0.8);
        fmBell(v, t + 0.18, this.note(0), 0.04, 0.7, 2.4, 0.8);
        break;
      }
      default:
        break;
    }
  }

  /** A kilometre arch: a milestone bell, placed on the next beat by the engine. */
  km(t: number): void {
    const r = brightRoot(this.key(), 55);
    const v = this.voice(t, 0.6, 0, 1.2, PRIO.payoff);
    fmBell(v, t, mtof(r + 24), 0.085, 1.1, 3.5, 1.3);
    fmBell(v, t, mtof(r + 12), 0.06, 1.4, 2, 1);
    v.buffer(v.bank.jingle, t, t + 0.4, v.gain(0.08, v.out), 0.9, false);
  }

  /** A ghost's trick nearby: a soft ping on its side (a stomp), or a whisper of one (a spin or flip). */
  private ghostTrick(b: BeatOf<'ghostTrick'>, t: number): void {
    if (b.quality === 'sketchy') return;
    const p = panOf(b.ghost.dx, 8, 0);
    const v = this.voice(t, 0.5, p, 1, PRIO.low);
    if (b.quality === 'perfect') fmBell(v, t, this.note(10), 0.03, 0.35, 2, 1);
    else if (b.word) fmBell(v, t, this.note(8), 0.02, 0.25, 2.4, 0.8);
  }

  /** The stomp metronome as the landing ring closes: soft ticks (steps 3, 4), then the open note
   *  (step 5) as the stomp window opens. Dry and centred, well under the style chimes. */
  private stompTick(step: number, open: boolean, t: number): void {
    const s = Number.isFinite(step) ? Math.max(0, Math.min(10, Math.round(step))) : 3;
    if (open) {
      const v = this.voice(t, 0.12, 0, 1, PRIO.low);
      fmBell(v, t, this.note(s), 0.045, 0.22, 2, 1);
      return;
    }
    const v = this.voice(t, 0.02, 0, 1, PRIO.low);
    ping(v, t, this.note(s), 0.03, 0.03);
    this.click(v, t, 0.015);
  }

  /** Through a graveyard alive: a low bell and a gift chime. */
  private graveyard(t: number): void {
    const v = this.voice(t, 0.6, 0, 1.2);
    fmBell(v, t, this.note(-3), 0.06, 0.8, 2.4, 1);
    fmBell(v, t + 0.15, this.note(5), 0.07, 0.5, 2, 1);
    fmBell(v, t + 0.21, this.note(7), 0.08, 0.6, 2, 1);
  }

  // ---------------------------------------------------------------- grid pulses

  /**
   * Pulses quantised to the band's 16th-note grid, scheduled inside the lookahead: the fuse ticks
   * on a big draining stake (8ths, then 16ths past half, climbing ladder steps 6 to 10) and the duel
   * heartbeat (a lub on every quarter note, the dub a 16th later). At most one tick per 16th (about
   * 7.5 Hz at 112 bpm).
   */
  pulses(now: number, until: number, grid: { t0: number; dur: number } | null, fuse: number, duel: number): void {
    if (!grid || !(grid.dur > 0)) return;
    const { t0, dur } = grid;
    if (fuse > 0.001) {
      const div = fuse < 0.5 ? 2 : 1;
      let s = Math.ceil((Math.max(now + 0.005, this.fuseLast + dur * 0.5) - t0) / dur);
      s = Math.ceil(s / div) * div;
      for (let tt = t0 + s * dur; tt < until; s += div, tt = t0 + s * dur) {
        this.fuseTick(tt, fuse);
        this.fuseLast = tt;
      }
    }
    if (duel > 0.001) {
      let s = Math.ceil((Math.max(now + 0.005, this.heartLast + dur * 2) - t0) / dur);
      s = Math.ceil(s / 4) * 4;
      for (let tt = t0 + s * dur; tt < until; s += 4, tt = t0 + s * dur) {
        this.heartbeat(tt, dur, duel);
        this.heartLast = tt;
      }
    }
  }

  /** Which of a pulse's takes plays next (PULSE_TAKES). */
  private pulseN = 0;

  private fuseTick(t: number, fuse: number): void {
    // (At unit loudness through a voice at the tick's: the same sound, and from a take once one is ready.)
    const step = Math.round(4 * clamp(fuse, 0, 1));
    const f = this.note(6 + step);
    const amp = 0.026 + 0.02 * fuse;
    const v = this.voice(t, 0.04, 0, amp, PRIO.low);
    const key = fuseKey(f, step, this.pulseN++);
    const r = this.renders;
    if (r && r.playNear(v, key, t, t)) return;
    fuseParts(v, t, f, (0.012 + 0.008 * fuse) / amp);
    if (r && r.wants(key)) {
      const k = fuseClickK(step);
      r.want(key, t, FUSE_S, [0], (rv, rt) => fuseParts(rv, rt, f, k), 2);
    }
  }

  private heartbeat(t: number, dur: number, duel: number): void {
    const a = 0.07 * (0.6 + 0.6 * clamp(duel, 0, 1));
    const v = this.voice(t, 0.04, 0, a, PRIO.low);
    const key = heartKey(dur, this.pulseN++);
    const r = this.renders;
    if (r && r.playNear(v, key, t, t + dur)) return;
    heartParts(v, t, dur, (tn, fn) => this.at(v, tn, fn));
    if (r && r.wants(key)) r.want(key, t, dur + HEART_TAIL, [0, dur], (rv, rt) => heartParts(rv, rt, dur, null), 2);
  }
}
