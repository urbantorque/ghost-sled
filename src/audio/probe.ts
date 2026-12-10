import type { Beat } from '../game/beats';
import { intensity } from '../game/intensity';
import { ChaosEvent, Mood } from '../sim/chaos';
import type { BiomeId } from '../sim/mountains';
import type { SimEvent } from '../sim/sim';
import { Core } from './core';
import { buildLift } from './cues';
import type { AudioFrame } from './engine';
import { Listener, type ListenSources, newView } from './listen';
import type { Section } from '../sim/course';
import { Prerender, type Recipe } from './prerender';
import { FUSE_S, GIFT_BIG_S, GIFT_BIG_STARTS, GIFT_S, GIFT_SECOND, GIFT_STARTS, GIFT_THIRD, HEART_TAIL, fuseClickK, fuseKey, fuseParts, giftKey, giftParts, heartKey, heartParts, tickClick } from './sfx';
import { ping } from './instruments';
import { ladder, mtof } from './theory';
import { PRIO, type Voice, VoicePool } from './voices';

// Probe-only offline renders of scripted mixes through the same Core the game plays (loaded on
// demand by engine.debugRender, so it costs the game nothing). scripts/playtest/levels.js calls it to
// check the mix levels headless:
//   cruise    the whole mix at a novice cruise (20 m/s, x1, no tricks): about -27 dBFS RMS
//   ambience  the same with the music off: the wind and snow bed, near -33 dBFS RMS
//   music     the same with the effects bus off
//   stress    everything at once: full band, avalanche, boost, drift whine, shoulder hiss, fuse and
//             heartbeat, and a burst of rewards every quarter second (streak-5 stomps, tier-3 banks,
//             passes, whiskers, gifts). The peak after the limiter must stay under -3 dBFS, and the
//             voice-steal counters show the pools' headroom.
//   gifts     the effects alone: runs of six gift pickups climbing the ladder (giftAt), the same six
//             each run, so their rendered takes (prerender.ts) play from the second run on once
//             ready; takes and takeMisses count them, and opts.live builds every one live to null
//             the takes against
//   giftTakes every gift pickup's take (ladder steps 6 to 15, both kinds) against the same pickup
//             built live, on a voice at its level and a pan, sample by sample (renderTakes)
// Levels are in dBFS, measured after the first 2 s (the decks fade in over 1.2 s).

const SR = 48000;
/** Scheduler passes every 50 ms (the game's runs every 25 ms; the 0.12 s lookahead covers both). */
const STEP = 0.05;
const LOOKAHEAD = 0.12;

const db = (x: number): number => (x > 1e-9 ? 20 * Math.log10(x) : -180);

function baseFrame(t: number): AudioFrame {
  const speed = Math.min(20, 8 + t * 6);
  return {
    speed,
    grounded: true,
    carve: 0.25 + 0.2 * Math.sin(t * 1.3),
    drifting: false,
    slip: 0,
    onIce: false,
    boostGlow: 0,
    drafting: false,
    comboChain: 0,
    comboMult: 1,
    intensity: intensity({ speed, mult: 1, skillChain: 0, earnedFlow: 0, raceNear: false, danger: 0, eventRolled: false, lift: 0, runTime: t + 6, countIn: false }),
    danger: 0,
    crashed: false,
  };
}

function stressFrame(t: number): AudioFrame {
  return {
    speed: 42,
    grounded: true,
    carve: 1,
    drifting: true,
    slip: 0.7,
    onIce: false,
    boostGlow: 1,
    drafting: false,
    comboChain: 40,
    comboMult: 10,
    intensity: 1,
    danger: 0.9,
    crashed: false,
    flow: 1,
    driftCharge: 1,
    skillMult: 10,
    race: 1,
    duel: 1,
    // The shoulder hiss is off under danger; keep it in the mix for the second half instead.
    shoulder: t > 5 ? { amt: 1, pan: -0.6 } : null,
    fuse: 1,
    streak: 5,
  };
}

const ghost = (dx: number) => ({ id: 1, name: 'Probe', kind: 'pool' as const, dx });

/**
 * The busiest stretch a run can stack up, one moment every 0.25 s on top of gift pickups: a streak-5
 * stomp, a whisker, a double pass, a tier-3 drift crack, then a Massive bank (its roll, drop and
 * slam) landing under a nemesis settled, a streak-5 stomp and a whisker at once.
 */
function burst(core: Core, t: number, n: number): void {
  const beats: Beat[] = [];
  const events: SimEvent[] = [{ type: 'light', id: n, value: 3, gain: 25, x: 0, y: 0, z: 0 }, { type: 'style', kind: 'cleared', points: 50, chain: 12 + n, mult: 10 }];
  const stomp = (): void => {
    beats.push({ type: 'stomp', tick: 0, streak: 5, late: false, title: 'Stomp streak 5', lead: [], x: 0, z: 0, heading: 0, yetiHop: false });
    events.push({ type: 'style', kind: 'perfect', points: 400, chain: 10 + n, mult: 10 }, { type: 'land', quality: 'perfect', airtime: 1.4, halfTurns: 2, flips: 1, impact: 9, late: false });
  };
  const whisker = (): void => {
    beats.push({ type: 'nearMiss', tick: 0, grade: 'whisker', gap: 0.1, side: n % 2 ? 1 : -1, x: 0, z: 0, obs: 'pine', speed: 30 });
    events.push({ type: 'style', kind: 'nearMiss', points: 120, chain: 11 + n, mult: 10 });
  };
  switch (n % 8) {
    case 0:
      stomp();
      if (n > 0) {
        // On the last bank's slam: everything at once.
        whisker();
        beats.push({ type: 'grudgeSettled', tick: 0, ghost: ghost(1), nemesis: true, after: 3, paid: 20 });
      }
      break;
    case 1:
      whisker();
      break;
    case 2:
      beats.push({ type: 'pass', tick: 0, ghost: ghost(2), word: 'double', text: 'Double pass', first: true, chain: 2, ladder: 3 + n, octave: n > 6, gifts: 7, muted: false });
      break;
    case 3:
      events.push({ type: 'drift', phase: 'release', tier: 3 }, { type: 'boost', amount: 9, source: 'drift' }, { type: 'style', kind: 'drift', points: 700, chain: 13 + n, mult: 10 });
      core.ambience.whineRelease(t);
      break;
    case 4:
      beats.push({ type: 'bank', tick: 0, points: 24000, mult: 10, origin: 2400, tier: 3, header: 'big', bump: false });
      events.push({ type: 'comboBank', points: 24000, mult: 10 });
      break;
    case 5:
      beats.push({ type: 'pass', tick: 0, ghost: ghost(-2), word: 'slung', text: 'Slung past', first: true, chain: 0, ladder: 4 + n, octave: n > 6, gifts: 7, muted: false });
      break;
    default:
      break;
  }
  core.sfx.frame();
  for (const b of beats) core.sfx.beat(b, t);
  for (const e of events) core.sfx.event(e, t);
}

/** The 'gifts' probe's pickups (the effects alone): one every 0.35 s from 2 s, every other one worth
 *  5, and after every sixth a 1.5 s gap that starts the streak again, so each run climbs ladder
 *  steps 6 to 11, the odd steps worth 5 (a rendered take plays from a step's second time on). */
function giftAt(k: number): { t: number; value: number } {
  const run = Math.floor(k / 6);
  return { t: 2 + run * (5 * 0.35 + 1.5) + (k % 6) * 0.35, value: k % 2 === 1 ? 5 : 1 };
}

/** One moment on the cruise mix at MOMENT_T, for the envelope probes. */
const MOMENT_T = 3;

const SNUFF: Beat = { type: 'flow', tick: 0, phase: 'snuff', say: { label: 'Flow broken', points: 0, tone: 'normal' } };
/** The snuff a broken streak or a crash brings: no line of its own (theirs says it). */
const SNUFF_QUIET: Beat = { type: 'flow', tick: 0, phase: 'snuff' };
const SKETCHY_LAND: SimEvent = { type: 'land', quality: 'sketchy', airtime: 0.9, halfTurns: 1, flips: 0, impact: 8, late: false };

/**
 * 'Flow broken' where it now lands (the snuff also comes on a sketchy landing and on a lost combo, not
 * only on a bump), each against the same moment without it. `part` renders the snuff alone (no bed),
 * the rest alone, or both. The flow-then kinds put 'In the flow' first and the snuff 0.35 s (a sketchy
 * landing) or 0.4 s (a crash) later, inside the flow-in's 0.6 s swell.
 */
type SnuffPart = 'all' | 'snuff' | 'rest' | 'flowOnly' | 'noFlow';
const SNUFF_KINDS: Record<string, { snuffAt: number; crash: boolean; flowIn: boolean }> = {
  snuffSketchy: { snuffAt: 0, crash: false, flowIn: false },
  snuffBroken: { snuffAt: 0, crash: false, flowIn: false },
  snuffLost: { snuffAt: 0, crash: true, flowIn: false },
  snuffBump: { snuffAt: 0, crash: false, flowIn: false },
  flowSnuff: { snuffAt: 0.35, crash: false, flowIn: true },
  flowCrash: { snuffAt: 0.4, crash: true, flowIn: true },
};

/** The snuff moment's beats and raw events, as the director pushes them (the snuff follows what broke
 *  it; a sketchy landing that snuffs says 'Flow broken' instead of 'Sketchy', so its list is the
 *  snuff alone, and a broken streak or a crash keeps its own line and the snuff has none). */
function snuffMoment(kind: string): { beats: Beat[]; events: SimEvent[] } {
  if (kind === 'snuffSketchy' || kind === 'flowSnuff') return { beats: [SNUFF], events: [SKETCHY_LAND] };
  if (kind === 'snuffBroken') return { beats: [{ type: 'streakBroken', tick: 0, was: 4, say: { label: 'Streak broken', points: 0, tone: 'lost' } }, SNUFF_QUIET], events: [SKETCHY_LAND] };
  if (kind === 'snuffBump') return { beats: [{ type: 'bump', tick: 0, side: 1, bank: true }, { type: 'bank', tick: 0, points: 6000, mult: 4, origin: 1500, tier: 2, header: null, bump: true }, SNUFF], events: [{ type: 'bump', id: 1 }, { type: 'comboBank', points: 6000, mult: 4 }] };
  // A crash with 2,500 on the line and the flow it had earned.
  return { beats: [{ type: 'comboLost', tick: 0, points: 500, stake: 2500, best: false, crack: true }, SNUFF_QUIET, { type: 'crash', tick: 0, cause: 'tree', stake: 2500, orbitFrom: null }], events: [{ type: 'comboLost', points: 500 }, { type: 'crash', cause: 'tree' }] };
}

function fireSnuff(core: Core, kind: string, t: number, part: SnuffPart): void {
  if (part === 'flowOnly') return;
  const m = snuffMoment(kind);
  // The frame's context is always the whole moment's (the snuff plays what it would there). 'snuff' is
  // its pfft alone; 'rest' is everything else, the snuff's duck and the wind's bend included.
  core.sfx.frame(m.beats);
  core.sfx.snuffMute = part === 'rest';
  const beats = part === 'snuff' ? m.beats.filter((b) => b.type === 'flow') : m.beats;
  for (const b of beats) core.sfx.beat(b, t);
  if (part !== 'snuff') {
    for (const e of m.events) core.sfx.event(e, t);
    core.ambience.snuff(t);
  }
}

function moment(core: Core, kind: string, t: number): void {
  const beats: Beat[] = [];
  const events: SimEvent[] = [];
  if (kind === 'drop') {
    // A 9,000 bank (tier 2): roll, the band drops out, then slams back on the figure.
    beats.push({ type: 'bank', tick: 0, points: 9000, mult: 6, origin: 1500, tier: 2, header: null, bump: false });
    events.push({ type: 'comboBank', points: 9000, mult: 6 });
  } else if (kind === 'massive') {
    beats.push({ type: 'bank', tick: 0, points: 24000, mult: 10, origin: 2400, tier: 3, header: 'big', bump: false });
    events.push({ type: 'comboBank', points: 24000, mult: 10 });
  } else if (kind === 'lost') {
    // A crash with 2,500 on the line: the stumble, the sagging pad, the sub drop, the hard duck.
    beats.push({ type: 'comboLost', tick: 0, points: 500, stake: 2500, best: false, crack: true });
    events.push({ type: 'comboLost', points: 500 }, { type: 'crash', cause: 'tree' });
  } else if (kind === 'escape') {
    events.push({ type: 'chaos', phase: 'success', event: ChaosEvent.Avalanche }, { type: 'style', kind: 'avalanche', points: 2000, chain: 1, mult: 1 });
  } else if (kind === 'flowIn') {
    // 'In the flow' on a skilled stretch, the wind already singing.
    beats.push(FLOW_IN);
  } else if (kind === 'flowStomp') {
    // Half the flow-ins land just after a perfect landing (its +0.5 flow crosses the line).
    beats.push({ type: 'stomp', tick: 0, streak: 1, late: false, title: 'Stomp', lead: [], x: 0, z: 0, heading: 0, yetiHop: false });
    events.push({ type: 'style', kind: 'perfect', points: 400, chain: 9, mult: 4 }, { type: 'land', quality: 'perfect', airtime: 1.2, halfTurns: 2, flips: 0, impact: 8, late: false });
  } else if (kind === 'snuffBank' || kind === 'bumpBank') {
    // A bump knocks a 6,000 combo out of you (a bump bank: no drop, no slam); with the flow it had
    // earned it is also 'Flow broken': the pfft and the wind's bend.
    beats.push({ type: 'bump', tick: 0, side: 1, bank: true }, { type: 'bank', tick: 0, points: 6000, mult: 4, origin: 1500, tier: 2, header: null, bump: true });
    if (kind === 'snuffBank') {
      beats.push({ type: 'flow', tick: 0, phase: 'snuff', say: { label: 'Flow broken', points: 0, tone: 'normal' } });
      core.ambience.snuff(t);
    }
    events.push({ type: 'bump', id: 1 }, { type: 'comboBank', points: 6000, mult: 4 });
  }
  core.sfx.frame(beats);
  for (const b of beats) core.sfx.beat(b, t);
  for (const e of events) core.sfx.event(e, t);
  if (kind === 'flowStomp') core.sfx.beat(FLOW_IN, t + 0.2);
}

const FLOW_IN: Beat = { type: 'flow', tick: 0, phase: 'in', say: { label: 'In the flow', points: 0, tone: 'big' } };
const FLOW_KINDS = new Set(['flowIn', 'flowStomp', 'snuffBank', 'bumpBank']);

/** The flow moments' feel: a skilled stretch at 30 m/s (drive 0.55) with the wind singing (flow 1)
 *  up to the moment; a snuff takes the flow to 0 over 0.15 s (director SNUFF_S). */
function flowFrame(f: AudioFrame, kind: string, t: number): AudioFrame {
  f.speed = 30;
  f.intensity = 0.55;
  f.comboChain = 9;
  f.comboMult = 4;
  const sk = SNUFF_KINDS[kind];
  if (sk) {
    // The wind sings up to the snuff, then the snuff's display cap takes it to 0 over 0.15 s; a crash
    // deflates the band and the bed.
    const tS = MOMENT_T + sk.snuffAt;
    f.flow = t < tS ? 1 : Math.max(0, 1 - (t - tS) / 0.15);
    if (sk.crash && t >= tS) {
      f.crashed = true;
      f.intensity = 0;
      f.comboChain = 0;
      f.speed = 0;
      f.grounded = true;
    }
    return f;
  }
  if (kind === 'bumpBank') f.flow = 0;
  else if (kind === 'snuffBank') f.flow = t < MOMENT_T ? 1 : Math.max(0, 1 - (t - MOMENT_T) / 0.15);
  else f.flow = kind === 'flowStomp' && t < MOMENT_T ? 0.8 : 1;
  return f;
}

/** The wind tone's level by flow (ambience only, 30 m/s): flow 0, 0.5, 1 for 2 s each. */
const WIND_STEPS = [0, 0.5, 1] as const;

/** 20 ms RMS windows (dBFS) of a channel pair, optionally low-passed (one pole) first. */
function envelope(L: Float32Array, R: Float32Array, from: number, to: number, lowHz = 0): number[] {
  const win = Math.round(0.02 * SR);
  const a = lowHz > 0 ? 1 - Math.exp((-2 * Math.PI * lowHz) / SR) : 1;
  let yl = 0;
  let yr = 0;
  const out: number[] = [];
  let acc = 0;
  let k = 0;
  for (let i = Math.max(0, from - SR); i < Math.min(L.length, to); i++) {
    yl += a * (L[i] - yl);
    yr += a * (R[i] - yr);
    if (i < from) continue;
    acc += (yl * yl + yr * yr) / 2;
    if (++k === win) {
      out.push(Math.round(db(Math.sqrt(acc / win)) * 10) / 10);
      acc = 0;
      k = 0;
    }
  }
  return out;
}

/** Band edges (Hz) of the snuff probe's spectrogram: roughly octave bands over the snuff's range. */
const BANDS = [80, 200, 400, 800, 1600, 3200, 8000] as const;
const FFT_N = 1024;
const HOP = 480;

/** In-place radix-2 FFT (re, im of length FFT_N). */
function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const xr = re[b] * cr - im[b] * ci;
        const xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
}

/** Band energies (linear power) per 10 ms frame from `from` to `to` (s), mono: frames x bands. */
function bandFrames(L: Float32Array, R: Float32Array, from: number, to: number): number[][] {
  const out: number[][] = [];
  const re = new Float64Array(FFT_N);
  const im = new Float64Array(FFT_N);
  const binHz = SR / FFT_N;
  for (let s = Math.floor(from * SR); s + FFT_N <= Math.min(L.length, Math.floor(to * SR) + FFT_N); s += HOP) {
    for (let i = 0; i < FFT_N; i++) {
      const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FFT_N - 1));
      re[i] = ((L[s + i] + R[s + i]) / 2) * w;
      im[i] = 0;
    }
    fft(re, im);
    const row: number[] = [];
    for (let b = 0; b < BANDS.length - 1; b++) {
      let e = 0;
      for (let k = Math.ceil(BANDS[b] / binHz); k < Math.min(FFT_N / 2, BANDS[b + 1] / binHz); k++) e += re[k] * re[k] + im[k] * im[k];
      row.push(e);
    }
    out.push(row);
  }
  return out;
}

const pdb = (p: number): number => (p > 1e-20 ? 10 * Math.log10(p) : -200);
const r1 = (x: number): number => Math.round(x * 10) / 10;

/**
 * The snuff against what it lands with: the snuff's pfft alone (S) and the rest of the moment as it
 * plays with the snuff (M: its duck and the wind's bend included), as 10 ms octave-band spectrograms
 * over the snuff's 0.6 s, each cell the mean of several renders. glimpse: the share of the pfft's
 * energy in cells where it is at least as loud as the rest (a cue under it everywhere is masked);
 * smrMaxDb: its best cell over the rest; liftMaxDb: how much it raises the mix in its best cell.
 * Pile-up: what it adds to the moment's peak and voices; steals: payoffs the full moment stole. The
 * flow-then kinds instead read whether the flow-in's chord (due 0.6 s after it) still lands after the
 * snuff: what of the flow-in sounds from the snuff + 0.2 s to + 1 s against the flow-in alone (all sfx
 * only), chordLeftDb.
 */
async function renderSnuff(kind: string, opts: RenderOpts): Promise<Record<string, number | number[]>> {
  const k = SNUFF_KINDS[kind];
  const tS = MOMENT_T + 0.006 + k.snuffAt;
  if (k.flowIn) {
    const span = (r: Record<string, number | number[]>): number => r.spanDb as number;
    const all = await renderMix(kind, 5, { ...opts, part: 'all', sfxOnly: true });
    const without = await renderMix(kind, 5, { ...opts, part: 'noFlow', sfxOnly: true });
    const alone = await renderMix(kind, 5, { ...opts, part: 'flowOnly', sfxOnly: true });
    const pw = (d: number): number => Math.pow(10, d / 10);
    return {
      withFlowInDb: r1(span(all)),
      withoutFlowInDb: r1(span(without)),
      flowInAloneDb: r1(span(alone)),
      // What of the flow-in still sounds there, against the flow-in alone: about 0 dB when its chord
      // lands after the snuff, far under it when it is cut.
      chordLeftDb: r1(pdb(Math.max(1e-12, pw(span(all)) - pw(span(without))) / pw(span(alone)))),
      sfxPayoffSteals: all.sfxPayoffSteals,
    };
  }
  // The rest of the moment rides a random bed (the arp's notes, the noise): its cells are the mean of
  // `reps` renders, the snuff's of two, so the reading is the expected masking, not one draw's.
  const reps = Math.max(1, Math.min(12, opts.reps ?? 8));
  const mean = async (part: SnuffPart, n: number): Promise<number[]> => {
    let acc: number[] | null = null;
    for (let i = 0; i < n; i++) {
      const b = (await renderMix(kind, 5, { ...opts, part })).bands as number[];
      if (!acc) acc = b.slice();
      else for (let j = 0; j < acc.length; j++) acc[j] += b[j];
    }
    return (acc ?? []).map((x) => x / n);
  };
  const sb = await mean('snuff', 2);
  const mb = await mean('rest', reps);
  const M = await renderMix(kind, 5, { ...opts, part: 'rest' });
  const A = await renderMix(kind, 5, { ...opts, part: 'all' });
  const nb = BANDS.length - 1;
  let sMax = 0;
  for (const x of sb) sMax = Math.max(sMax, x);
  let tot = 0;
  let glimpsed = 0;
  let smrMax = -200;
  let lift = 0;
  let liftBand = -1;
  for (let i = 0; i < sb.length; i++) {
    if (sb[i] < sMax * 1e-3) continue;
    tot += sb[i];
    if (sb[i] >= mb[i]) glimpsed += sb[i];
    smrMax = Math.max(smrMax, pdb(sb[i]) - pdb(mb[i]));
    const l = pdb(sb[i] + mb[i]) - pdb(mb[i]);
    if (l > lift) {
      lift = l;
      liftBand = i % nb;
    }
  }
  return {
    snuffDb: r1(pdb(sMax)),
    glimpse: tot > 0 ? Math.round((glimpsed / tot) * 100) / 100 : 0,
    smrMaxDb: tot > 0 ? r1(smrMax) : -200,
    liftMaxDb: r1(lift),
    liftBandHz: liftBand >= 0 ? BANDS[liftBand] : 0,
    peakAddDb: r1((A.peakDb as number) - (M.peakDb as number)),
    voicesAdded: (A.sfxPeak as number) - (M.sfxPeak as number),
    sfxPayoffSteals: A.sfxPayoffSteals,
    snuffAt: tS,
  };
}

/** Probe-only knobs: limiter and ceiling overrides, to tune the master chain against the stress mix. */
export interface RenderOpts {
  /** The snuff probes: which part of the moment to render (default all). */
  part?: SnuffPart;
  /** The effects bus alone: no band, no bed. */
  sfxOnly?: boolean;
  /** The snuff's delay (s), level and music duck, overriding the shipped ones (Sfx.snuffTweak). */
  snuff?: { delay: number; amp: number; duck: number; f0?: number; f1?: number; tau?: number };
  /** The snuff probes: renders of the rest of the moment averaged (default 8). */
  reps?: number;
  limiter?: { threshold?: number; knee?: number; ratio?: number; attack?: number; release?: number };
  ceiling?: number;
  /** The mountain whose song plays (default alpine). */
  biome?: BiomeId;
  /** The sfx pool steals its oldest voice (the old rule), to compare the steal counters against. */
  stealOldest?: boolean;
  /** The sfx pool's quiet-tail level (voices.ts QUIET), to tune the steal rule. */
  quiet?: number;
  /** Every fixed one-shot built live, no rendered takes (prerender.ts), to null the takes against. */
  live?: boolean;
  /** The soundscape probes: the mood (default Clear Skies) and the tier (default high). */
  mood?: Mood;
  tier?: 'low' | 'medium' | 'high';
}

/** The shoulder probe's timeline (s): the bed alone, a ghost 2 m to the left closing from 5.5 m to
 *  0.5 m behind, then one sitting 2 m behind without closing. */
const SHOULDER = { offFrom: 2, closeFrom: 4, closeTo: 7, sitTo: 10 } as const;

function shoulderAt(t: number): { amt: number; pan: number } | null {
  if (t < SHOULDER.closeFrom) return null;
  const pan = -2 / 3;
  if (t < SHOULDER.closeTo) {
    const gap = 5.5 - (5 * (t - SHOULDER.closeFrom)) / (SHOULDER.closeTo - SHOULDER.closeFrom);
    return { amt: (1 - gap / 6) ** 2, pan };
  }
  return { amt: (1 - 2 / 6) ** 2, pan };
}

/** Drives the 'layers' probe solos each layer at: a novice cruise, a skilled stretch (a skill chain
 *  on a stomp streak with the pack close) and the stress drive (everything). */
const LAYER_DRIVES = { cruise: 0.36, skilled: 0.6, stress: 1 } as const;
const LAYER_NAMES = ['pad', 'bass', 'hat', 'arp', 'kick', 'clap', 'sparkle', 'lead', 'tension', 'bell'] as const;

/** Each music layer alone (dBFS RMS, after the limiter, music bus only) at each drive. */
async function renderLayers(): Promise<Record<string, number | number[]>> {
  const out: Record<string, number | number[]> = {};
  for (const [label, drive] of Object.entries(LAYER_DRIVES)) {
    for (const layer of LAYER_NAMES) {
      const secs = 6;
      const ctx = new OfflineAudioContext(2, SR * secs, SR);
      const core = new Core(ctx);
      await core.graph.ready;
      core.graph.setMaster(1, 0);
      core.graph.sfx.setLevel(0, 0);
      core.music.setTarget('run', Mood.None, 'alpine');
      core.music.solo = layer;
      // Round 6 plays in sections: a chorus has every layer in (the bells only ring in the intro and the bridge).
      core.music.force = { section: layer === 'bell' ? 'bridge' : 'chorus' };
      const danger = label === 'stress' ? 0.9 : 0;
      core.music.setDrive(drive, danger, label === 'stress' ? 10 : 1, true);
      core.tick(0, LOOKAHEAD);
      for (let k = 1; k * STEP < secs - 0.05; k++) {
        const t = k * STEP;
        ctx.suspend(t).then(
          () => {
            core.music.setDrive(drive, danger, label === 'stress' ? 10 : 1);
            core.tick(ctx.currentTime, LOOKAHEAD);
            void ctx.resume();
          },
          () => undefined,
        );
      }
      const buf = await ctx.startRendering();
      const L = buf.getChannelData(0);
      const R = buf.getChannelData(1);
      let acc = 0;
      const from = 2 * SR;
      for (let i = from; i < L.length; i++) acc += (L[i] * L[i] + R[i] * R[i]) / 2;
      out[`${label}.${layer}`] = Math.round(db(Math.sqrt(acc / Math.max(1, L.length - from))) * 10) / 10;
      core.dispose();
    }
  }
  return out;
}

/** 'descent': the band at a plain cruise at each point of the run, and opened up. Each row is a drive
 *  (the cruise's 0.36 plus what the descent lifts it by), a stage, a climb and an opening. */
const DESCENT_ROWS: readonly (readonly [string, number, number, number])[] = [
  ['stage1', 0, 0, 0],
  ['stage2', 1, 0, 0],
  ['stage3', 2, 0, 0],
  ['climax', 2, 1, 0],
  ['stage1.open', 0, 0, 1],
];

/** The music bus through the descent (dBFS RMS after the limiter), with how much of its energy sits
 *  over 2 kHz (dB against the whole), bars per minute and the layers in: what is measurable of the
 *  band rising, since nobody hears a headless run. */
async function renderDescent(): Promise<Record<string, number | number[]>> {
  const out: Record<string, number | number[]> = {};
  for (const [label, stage, climax, open] of DESCENT_ROWS) {
    const secs = 12;
    const ctx = new OfflineAudioContext(2, SR * secs, SR);
    const core = new Core(ctx);
    await core.graph.ready;
    core.graph.setMaster(1, 0);
    core.graph.sfx.setLevel(0, 0);
    core.music.setTarget('run', Mood.None, 'alpine');
    const drive = Math.min(1, 0.36 + buildLift(stage, climax));
    core.music.setBuild(stage, climax, open);
    core.music.setDrive(drive, 0, 1, true);
    core.tick(0, LOOKAHEAD);
    for (let k = 1; k * STEP < secs - 0.05; k++) {
      const t = k * STEP;
      ctx.suspend(t).then(
        () => {
          core.music.setBuild(stage, climax, open);
          core.music.setDrive(drive, 0, 1);
          core.tick(ctx.currentTime, LOOKAHEAD);
          void ctx.resume();
        },
        () => undefined,
      );
    }
    const buf = await ctx.startRendering();
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);
    // A first difference as a plain high-pass: what is left is the top of the band.
    let all = 0;
    let top = 0;
    const from = 3 * SR;
    const lp = Math.exp((-2 * Math.PI * 2000) / SR);
    let y = 0;
    for (let i = from; i < L.length; i++) {
      const m = (L[i] + R[i]) * 0.5;
      y = lp * y + (1 - lp) * m;
      const h = m - y;
      all += (L[i] * L[i] + R[i] * R[i]) / 2;
      top += h * h;
    }
    const n = Math.max(1, L.length - from);
    out[`${label}.rms`] = Math.round(db(Math.sqrt(all / n)) * 10) / 10;
    out[`${label}.top`] = Math.round((db(Math.sqrt(top / n)) - db(Math.sqrt(all / n))) * 10) / 10;
    const lv = core.music.layerLevels() ?? {};
    out[`${label}.layers`] = Object.values(lv).filter((v) => v > 0.05).length;
    core.dispose();
  }
  return out;
}

/** 'giftTakes': where each pair starts, in frames into a render quantum: on its first frame, at a
 *  pickup's phase in the game (currentTime plus 6 ms: 32 frames at 48 kHz, 8.6 at 44.1 kHz), and
 *  between two frames past the middle. */
const TAKE_PHASES = [0, 32, 8.6, 64.37];
/** 'giftTakes': the render quanta each pair starts in (37, at 98.7 ms, for every key and phase; the
 *  rest at the game's phase for four keys), whose start times carry different float noise. */
const TAKE_BLOCKS = [37, 38, 100, 101, 377, 1000, 1001, 2345];

/** One voice at a gift's level (0.3) and a pan (0.2) straight into a stereo destination, built by
 *  `build` from t0, rendered. */
async function voiceRender(t0: number, bank: Core['bank'], build: (v: Voice) => void): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil((t0 + GIFT_BIG_S + 0.05) * SR), SR);
  build(new VoicePool(ctx, bank, 4).voice(t0, 0.3, ctx.destination, null, 0, 0.2, PRIO.low));
  return ctx.startRendering();
}

/** How far `b` is from `a`: the largest block RMS difference (256 samples, blocks where either side
 *  is above -80 dBFS) and the residual b - a against a's RMS, both in dB. */
function nullOf(a: AudioBuffer, b: AudioBuffer): { blockDb: number; residDb: number } {
  const B = 256;
  const floor = B * 1e-8;
  let worst = 0;
  let sig = 0;
  let res = 0;
  for (let ch = 0; ch < a.numberOfChannels; ch++) {
    const x = a.getChannelData(ch);
    const y = b.getChannelData(ch);
    for (let i = 0; i + B <= x.length; i += B) {
      let sx = 0;
      let sy = 0;
      for (let j = i; j < i + B; j++) {
        sx += x[j] * x[j];
        sy += y[j] * y[j];
        res += (y[j] - x[j]) ** 2;
      }
      sig += sx;
      if (sx > floor || sy > floor) worst = Math.max(worst, Math.abs(10 * Math.log10((sy + 1e-30) / (sx + 1e-30))));
    }
  }
  return { blockDb: worst, residDb: 10 * Math.log10((res + 1e-30) / (sig + 1e-30)) };
}

/**
 * Every gift pickup's take, rendered and played as the game does (prerender.ts), against the same
 * pickup built live, each on a voice at the pickup's level and a pan: ladder steps 6 to 15 of both
 * kinds in the alpine key, at each of TAKE_PHASES in quantum 37, and at the game's phase in each of
 * TAKE_BLOCKS for steps 6 and 11. pairs counts the starts the take played, live the ones it refused
 * (a bell would start on another frame); blockDb and residDb (nullOf) are the worst over the pairs,
 * per phase. forcedBlockDb and forcedResidDb are the take played anyway where it refused, and naiveBlockDb
 * and naiveResidDb a take rendered on a block's first frame started where asked: what the frame check
 * and the phase save.
 */
async function renderTakes(): Promise<Record<string, number | number[]>> {
  const core = new Core(new OfflineAudioContext(2, SR, SR));
  core.music.setTarget('run', Mood.None, 'alpine');
  const k = core.music.key();
  const n = TAKE_PHASES.length;
  const worst = (fill: number): number[] => new Array<number>(n).fill(fill);
  const out = { blockDb: worst(0), residDb: worst(-200), forcedBlockDb: worst(0), forcedResidDb: worst(-200), naiveBlockDb: worst(0), naiveResidDb: worst(-200) };
  let pairs = 0;
  let live = 0;
  let missing = 0;
  let renders = 0;
  let failures = 0;
  const up = (key: keyof typeof out, o: number, x: number): void => {
    out[key][o] = Math.max(out[key][o], x);
  };
  for (let o = 0; o < n; o++) {
    const phase = TAKE_PHASES[o];
    // A Prerender per phase, as one run's pickups all share one.
    const r = new Prerender(core.ctx, core.bank);
    const takes = (r as unknown as { takes: Map<number, { buf: AudioBuffer }> }).takes;
    for (const big of [false, true]) {
      for (let i = 6; i <= 15; i++) {
        const m1 = ladder(k, i);
        const m2 = ladder(k, i + 2);
        const m3 = big ? ladder(k, i + 4) : 0;
        const f1 = mtof(m1);
        const f2 = mtof(m2);
        const f3 = big ? mtof(m3) : 0;
        const key = giftKey(m1, m2, m3);
        const secs = big ? GIFT_BIG_S : GIFT_S;
        const recipe: Recipe = (v, t) => giftParts(v, t, f1, f2, f3, null);
        const done = r.renders + r.failures;
        r.want(key, (37 * 128 + phase) / SR, secs, big ? GIFT_BIG_STARTS : GIFT_STARTS, recipe);
        for (let tries = 0; r.renders + r.failures === done && tries < 500; tries++) {
          r.pump();
          await new Promise((res) => setTimeout(res, 4));
        }
        const take = takes.get(key);
        if (!take) {
          missing++;
          continue;
        }
        const blocks = phase === 32 && (i === 6 || i === 11) ? TAKE_BLOCKS : TAKE_BLOCKS.slice(0, 1);
        for (const q of blocks) {
          const t0 = (q * 128 + phase) / SR;
          const on = t0 + (big ? GIFT_THIRD : GIFT_SECOND);
          const ref = await voiceRender(t0, core.bank, (v) => recipe(v, t0));
          let played = false;
          const took = await voiceRender(t0, core.bank, (v) => {
            played = r.play(v, key, t0, on);
          });
          if (played) {
            pairs++;
            const x = nullOf(ref, took);
            up('blockDb', o, x.blockDb);
            up('residDb', o, x.residDb);
          } else {
            live++;
            const at = Math.round(t0 * SR - phase) / SR;
            const x = nullOf(ref, await voiceRender(t0, core.bank, (v) => v.play(take.buf, at, 256 / SR, on)));
            up('forcedBlockDb', o, x.blockDb);
            up('forcedResidDb', o, x.residDb);
          }
          if (q !== 37) continue;
          // The naive take: its parts from frame 0, started at t0.
          const octx = new OfflineAudioContext(1, Math.ceil(secs * SR) + 1, SR);
          recipe(new VoicePool(octx, core.bank, 1).voice(0, 1, octx.destination, null, 0), 0);
          const naive = await octx.startRendering();
          const x = nullOf(ref, await voiceRender(t0, core.bank, (v) => v.buffer(naive, t0, t0 + naive.duration, v.out, 1, false)));
          up('naiveBlockDb', o, x.blockDb);
          up('naiveResidDb', o, x.residDb);
        }
      }
    }
    renders += r.renders;
    failures += r.failures;
    r.dispose();
  }
  core.dispose();
  const r3 = (xs: number[]): number[] => xs.map((x) => Math.round(x * 1000) / 1000);
  const res: Record<string, number | number[]> = { pairs, live, missing, takeRenders: renders, takeFailures: failures };
  for (const [key, xs] of Object.entries(out)) res[key] = r3(xs);
  return res;
}


/**
 * 'pulseTakes' (round 8, the lowperf lane): the duel heartbeat and the fuse tick as the game plays them, from a rendered
 * take (prerender.ts) on a voice at the beat's loudness, against the same beat built live, each at two loudnesses
 * (duel 0.2 and 1, fuse 0.1 and 0.9), the take rendered at one phase and played at four (Prerender.playNear), on a
 * centred voice as the game plays both. The noise in both starts at the same place (Math.random held for the pair: in
 * the game each of a pulse's takes has its own). Per pair: nullOf's blockDb and residDb, the largest sample difference
 * and the RMS difference against the live beat's peak and RMS; the fuse tick's ping and click apart too; and
 * clickLiveVsLive, two live clicks with their noise at two places, for scale.
 */
async function renderPulseTakes(): Promise<Record<string, number | number[]>> {
  const core = new Core(new OfflineAudioContext(2, SR, SR));
  core.music.setTarget('run', Mood.None, 'alpine');
  const k = core.music.key();
  const dur = 60 / 112 / 4;
  const res: Record<string, number> = {};
  const rnd = Math.random;
  const held = (): number => 0.37;
  const one = async (name: string, level: number, key: number, secs: number, starts: number[], take: (v: Voice, t: number) => void, build: (v: Voice, t: number) => void): Promise<void> => {
    const on = starts[starts.length - 1];
    // (Rendered once at the phase of a first beat, then played at four, as a pulse on the grid falls anywhere in a block.)
    for (const phase of [32, 0, 8.6, 64.37]) {
      const r = new Prerender(core.ctx, core.bank);
      const t0 = (50 * 128 + phase) / SR;
      Math.random = held;
      try {
        r.want(key, (37 * 128 + 32) / SR, secs, starts, take, 2);
        for (let tries = 0; r.renders + r.failures === 0 && tries < 500; tries++) {
          r.pump();
          await new Promise((ok) => setTimeout(ok, 4));
        }
        const len = Math.ceil((t0 + secs + 0.05) * SR);
        const render = async (fn: (v: Voice) => void): Promise<AudioBuffer> => {
          const ctx = new OfflineAudioContext(2, len, SR);
          // (Centred, as the game plays both: a panner on a voice that is mono for part of its length switches pan law.)
          fn(new VoicePool(ctx, core.bank, 4).voice(t0, level, ctx.destination, null, 0, 0, PRIO.low));
          return ctx.startRendering();
        };
        const live = await render((v) => build(v, t0));
        let played = false;
        const took = await render((v) => {
          played = r.playNear(v, key, t0, t0 + on);
        });
        const x = nullOf(live, took);
        let peak = 0;
        let maxD = 0;
        let sig = 0;
        let dif = 0;
        let n = 0;
        for (let ch = 0; ch < 2; ch++) {
          const a = live.getChannelData(ch);
          const b = took.getChannelData(ch);
          for (let i = 0; i < a.length; i++) {
            peak = Math.max(peak, Math.abs(a[i]));
            maxD = Math.max(maxD, Math.abs(b[i] - a[i]));
            sig += a[i] * a[i];
            dif += (b[i] - a[i]) ** 2;
            n++;
          }
        }
        const tag = `${name}@${phase}`;
        res[tag + '.played'] = played ? 1 : 0;
        res[tag + '.blockDb'] = Math.round(x.blockDb * 1000) / 1000;
        res[tag + '.residDb'] = Math.round(x.residDb * 10) / 10;
        res[tag + '.peak'] = Math.round(peak * 1e5) / 1e5;
        res[tag + '.maxDiff'] = Math.round(maxD * 1e7) / 1e7;
        res[tag + '.maxDiffDb'] = Math.round(db(maxD / Math.max(peak, 1e-12)) * 10) / 10;
        res[tag + '.rmsDiffDb'] = Math.round((10 * Math.log10((dif + 1e-30) / (sig + 1e-30))) * 10) / 10;
        res[tag + '.rms'] = Math.round(Math.sqrt(sig / n) * 1e6) / 1e6;
      } finally {
        Math.random = rnd;
        r.dispose();
      }
    }
  };
  for (const duel of [0.2, 1]) {
    const a = 0.07 * (0.6 + 0.6 * duel);
    const parts = (v: Voice, t: number): void => heartParts(v, t, dur, null);
    await one(`heart${duel}`, a, heartKey(dur, 0), dur + HEART_TAIL, [0, dur], parts, parts);
  }
  for (const fuse of [0.1, 0.9]) {
    const step = Math.round(4 * fuse);
    const f = mtof(ladder(k, 6 + step));
    const amp = 0.026 + 0.02 * fuse;
    const exact = (0.012 + 0.008 * fuse) / amp;
    // The take is rendered with the step's click; the live tick with this fuse's own (as the game does).
    const key = fuseKey(f, step, 0);
    const r0 = fuseClickK(step);
    await one(`fuse${fuse}`, amp, key, FUSE_S, [0], (v, t) => fuseParts(v, t, f, r0), (v, t) => fuseParts(v, t, f, exact));
    // (Its two parts apart: the ping alone, and the click alone, each against itself built live.)
    await one(`fusePing${fuse}`, amp, key + 1, FUSE_S, [0], (v, t) => void ping(v, t, f, 1, 0.022), (v, t) => void ping(v, t, f, 1, 0.022));
    await one(`fuseClick${fuse}`, amp, key + 2, FUSE_S, [0], (v, t) => tickClick(v, t, r0), (v, t) => tickClick(v, t, r0));
  }
  {
    const len = Math.ceil(0.3 * SR);
    const live = async (x: number): Promise<AudioBuffer> => {
      const ctx = new OfflineAudioContext(2, len, SR);
      Math.random = () => x;
      try {
        tickClick(new VoicePool(ctx, core.bank, 4).voice(0.1, 0.03, ctx.destination, null, 0, 0.2, PRIO.low), 0.1, 0.46);
      } finally {
        Math.random = rnd;
      }
      return ctx.startRendering();
    };
    const a = await live(0.37);
    const b = await live(0.61);
    const x = nullOf(a, b);
    res['clickLiveVsLive.blockDb'] = Math.round(x.blockDb * 1000) / 1000;
    res['clickLiveVsLive.residDb'] = Math.round(x.residDb * 10) / 10;
  }
  core.dispose();
  return res;
}

/**
 * Round 11 (the course2 lane, notes/r11-course2.md section 4): the set pieces' own sounds (piecesounds.ts) checked
 * offline. Each sound is rendered alone through the game's Core (the effects bus, no band, no bed), in a short render of
 * its own, and measured: its peak after the master chain (dBFS) and its loudness, the loudest 400 ms window's RMS
 * (dBFS). Beside them, the shared cues they play over or stand for: the shared win and loss (the live band's, with every
 * sting held back) and the shared steps (a gate's pluck, a ring's chord). And each machine, from its card, let go at 4 s
 * by its decision, the line, a crash and a quit (Sfx.letGo, as the engine does on leaving the run): `held` its level in
 * the second before, `after` from 1.5 to 2.5 s past the release (silence is -180).
 *   window.__gs.audio.debugRender('pieces')
 */
async function renderPieces(): Promise<Record<string, number | number[]>> {
  const out: Record<string, number | number[]> = {};
  const one = async (secs: number, at: number, fire: (core: Core, t: number) => void, after?: { t: number; fn: (core: Core, t: number) => void }, shared = false): Promise<void | { peak: number; loud: number; held: number; tail: number }> => {
    const ctx = new OfflineAudioContext(2, Math.ceil(SR * secs), SR);
    const core = new Core(ctx);
    await core.graph.ready;
    core.graph.setMaster(1, 0);
    core.graph.music.setLevel(0, 0);
    core.graph.sfx.setLevel(1, 0);
    core.music.enabled = false;
    core.music.setTarget('run', Mood.None, 'alpine');
    const amb = core.ambience as unknown as { out: GainNode; tone: GainNode };
    for (const g of [amb.out.gain, amb.tone.gain]) {
      g.cancelScheduledValues(0);
      g.setValueAtTime(0, 0);
    }
    // (The shared cue alone: the piece's own sounds held back.)
    if (shared) (core.sfx as unknown as { piecesSnd: unknown }).piecesSnd = { sting() {}, machineOff() {}, machineOn() {}, step: () => false, clock() {} };
    let fired = false;
    let done = false;
    core.tick(0, LOOKAHEAD);
    for (let k = 1; k * STEP < secs - 0.05; k++) {
      ctx.suspend(k * STEP).then(
        () => {
          try {
            const t = ctx.currentTime;
            if (!fired && t >= at - 1e-6) {
              fired = true;
              fire(core, at + 0.006);
            }
            if (after && !done && t >= after.t - 1e-6) {
              done = true;
              after.fn(core, after.t + 0.006);
            }
            core.tick(t, LOOKAHEAD);
          } finally {
            void ctx.resume();
          }
        },
        () => undefined,
      );
    }
    const buf = await ctx.startRendering();
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);
    let peak = 0;
    for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
    const rms = (a: number, b: number): number => {
      let acc = 0;
      const i0 = Math.max(0, Math.floor(a * SR));
      const i1 = Math.min(L.length, Math.floor(b * SR));
      for (let i = i0; i < i1; i++) acc += (L[i] * L[i] + R[i] * R[i]) / 2;
      return Math.round(db(Math.sqrt(acc / Math.max(1, i1 - i0))) * 10) / 10;
    };
    let loud = -180;
    for (let a = at; a + 0.4 <= secs; a += 0.1) loud = Math.max(loud, rms(a, a + 0.4));
    const r = (x: number): number => Math.round(x * 10) / 10;
    return { peak: r(db(peak)), loud, held: after ? rms(after.t - 1, after.t) : 0, tail: after ? rms(after.t + 1.5, after.t + 2.5) : 0 };
  };
  const put = (name: string, m: void | { peak: number; loud: number; held: number; tail: number }, machine = false): void => {
    if (!m) return;
    out[`${name}.peak`] = m.peak;
    out[`${name}.loud`] = m.loud;
    if (machine) {
      out[`${name}.held`] = m.held;
      out[`${name}.after`] = m.tail;
    }
  };
  const beat = (core: Core, b: Beat, t: number): void => {
    core.sfx.frame([b]);
    core.sfx.beat(b, t);
  };
  const moment = (key: string, verb: string, phase: string, n: number, of: number): Beat => ({ type: 'moment', tick: 0, key, verb, phase, n, of }) as unknown as Beat;
  // The shared cues: a win and a loss with every sting held back; a gate threaded and a ring flown.
  put('shared.won', await one(4, 1, (c, t) => beat(c, moment('firstdrop', 'rings', 'won', 3, 3), t), undefined, true));
  put('shared.lost', await one(4, 1, (c, t) => beat(c, moment('firstdrop', 'rings', 'lost', 1, 3), t), undefined, true));
  put('shared.step.gates', await one(3, 1, (c, t) => beat(c, moment('cavern', 'gates', 'step', 3, 6), t), undefined, true));
  put('shared.step.rings', await one(3, 1, (c, t) => beat(c, moment('firstdrop', 'rings', 'step', 3, 3), t), undefined, true));
  // Every set piece's sting, won and lost, alone (24 pieces, by their keys and verbs).
  const PIECES: ReadonlyArray<[string, string]> = [
    ['firstdrop', 'rings'], ['mirror', 'slide'], ['oldtown', 'steps'], ['seracgate', 'collapse'], ['crevasse', 'race'], ['cavern', 'gates'],
    ['cindergate', 'race'], ['caldera', 'surge'], ['emberstreet', 'gates'], ['petals', 'steps'], ['blossomleap', 'flourish'], ['temple', 'shatter'],
    ['cloudsea', 'follow'], ['lamproad', 'kindle'], ['firstflame', 'carry'], ['bendbells', 'peal'], ['labyrinth', 'split'], ['horseshoe', 'glaze'],
    ['lighthouse', 'beam'], ['greatgeo', 'soar'], ['seastacks', 'stacks'], ['roofrun', 'chain'], ['marketday', 'awnings'], ['washing', 'washing'],
  ];
  for (const [key, verb] of PIECES) {
    for (const won of [true, false]) put(`sting.${key}.${won ? 'won' : 'lost'}`, await one(4, 1, (c, t) => c.sfx.pieceSounds.sting(verb, key, won, t)));
    // ...and the whole decision as it plays: the shared cue with the sting over it.
    put(`decide.${key}.won`, await one(4, 1, (c, t) => beat(c, moment(key, verb, 'won', 3, 3), t)));
  }
  // The steps the ten silent pieces were given, at their third step, and the Labyrinth's clock.
  const STEPS: ReadonlyArray<[string, string]> = [['bendbells', 'peal'], ['horseshoe', 'glaze'], ['lighthouse', 'beam'], ['greatgeo', 'soar'], ['seastacks', 'stacks'], ['roofrun', 'chain'], ['marketday', 'awnings'], ['washing', 'washing'], ['crevasse', 'race']];
  for (const [key, verb] of STEPS) put(`step.${key}`, await one(3, 1, (c, t) => beat(c, moment(key, verb, 'step', 3, 5), t)));
  put('step.labyrinth.ahead', await one(3, 1, (c, t) => beat(c, moment('labyrinth', 'split', 'lead', 1, 1), t)));
  put('step.labyrinth.behind', await one(3, 1, (c, t) => beat(c, moment('labyrinth', 'split', 'trail', 1, 1), t)));
  // The machines: heard from the card, let go at 4 s four ways.
  const MACH: ReadonlyArray<[string, string]> = [['crevasse', 'race'], ['cindergate', 'race'], ['seracgate', 'collapse'], ['lighthouse', 'beam'], ['cloudsea', 'follow'], ['caldera', 'surge'], ['blossomleap', 'flourish']];
  const card = (key: string, verb: string, phase: 'enter' | 'exit'): Beat => ({ type: 'marquee', tick: 0, phase, key, name: key, verb, line: '', cam: 'wide', light: null, side: 1, took: 0, total: 0, clean: false, won: false }) as unknown as Beat;
  const ENDS: ReadonlyArray<[string, (key: string, verb: string) => (c: Core, t: number) => void]> = [
    ['decision', (key, verb) => (c, t) => beat(c, moment(key, verb, 'lost', 0, 3), t)],
    ['line', () => (c, t) => beat(c, { type: 'finish', tick: 0, rank: 1, of: 4, pb: false } as unknown as Beat, t)],
    ['crash', () => (c, t) => beat(c, { type: 'crash', tick: 0 } as unknown as Beat, t)],
    ['quit', () => (c, t) => c.sfx.letGo(t)],
  ];
  for (const [key, verb] of MACH) {
    for (const [why, end] of ENDS) put(`machine.${key}.${why}`, await one(7.5, 0.5, (c, t) => beat(c, card(key, verb, 'enter'), t), { t: 4.5, fn: end(key, verb) }), true);
    put(`machine.${key}.alone`, await one(7.5, 0.5, () => undefined, { t: 4.5, fn: ENDS[0][1](key, verb) }), true);
  }
  // (Each release alone, no machine before it: what the release's own cue leaves in the same window, to read a machine's
  // tail against.)
  for (const [why, end] of ENDS) put(`machine.none.${why}`, await one(7.5, 0.5, () => undefined, { t: 4.5, fn: end('cindergate', 'race') }), true);
  return out;
}

/**
 * Round 12 (the b1 lane, S2 and R3): the win's family layers and the close finish, offline, by renderPieces' method. Each
 * decision is rendered whole (the shared win, the piece's sting and, where it is on, the family layer) and again with the
 * layer held back, so the layer's own weight is the difference; the finish is rendered plain, close and held off, and close
 * and lost. Per render: its peak (dBFS, after the master chain) and its loudest 400 ms window's RMS, and for the finishes
 * the RMS of the photo's hold (0.6 to 2.2 s after the line) and of the verdict (2.3 to 3.3 s).
 *   window.__gs.audio.debugRender('body')
 */
async function renderBody(): Promise<Record<string, number | number[]>> {
  const out: Record<string, number | number[]> = {};
  const one = async (secs: number, at: number, fire: (core: Core, t: number) => void, layer: boolean, windows: ReadonlyArray<[string, number, number]> = []): Promise<void> => {
    const ctx = new OfflineAudioContext(2, Math.ceil(SR * secs), SR);
    const core = new Core(ctx);
    await core.graph.ready;
    core.graph.setMaster(1, 0);
    core.graph.music.setLevel(0, 0);
    core.graph.sfx.setLevel(1, 0);
    core.music.enabled = false;
    core.music.setTarget('run', Mood.None, 'alpine');
    const amb = core.ambience as unknown as { out: GainNode; tone: GainNode };
    for (const g of [amb.out.gain, amb.tone.gain]) {
      g.cancelScheduledValues(0);
      g.setValueAtTime(0, 0);
    }
    if (!layer) Object.assign(core.sfx as unknown as Record<string, unknown>, { winLayer() {}, closeFinish() {} });
    let fired = false;
    core.tick(0, LOOKAHEAD);
    for (let k = 1; k * STEP < secs - 0.05; k++) {
      ctx.suspend(k * STEP).then(
        () => {
          try {
            const t = ctx.currentTime;
            if (!fired && t >= at - 1e-6) {
              fired = true;
              fire(core, at + 0.006);
            }
            core.tick(t, LOOKAHEAD);
          } finally {
            void ctx.resume();
          }
        },
        () => undefined,
      );
    }
    const buf = await ctx.startRendering();
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);
    let peak = 0;
    for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
    const rms = (a: number, b: number): number => {
      let acc = 0;
      const i0 = Math.max(0, Math.floor(a * SR));
      const i1 = Math.min(L.length, Math.floor(b * SR));
      for (let i = i0; i < i1; i++) acc += (L[i] * L[i] + R[i] * R[i]) / 2;
      return Math.round(db(Math.sqrt(acc / Math.max(1, i1 - i0))) * 10) / 10;
    };
    let loud = -180;
    for (let a = at; a + 0.4 <= secs; a += 0.1) loud = Math.max(loud, rms(a, a + 0.4));
    return void Object.assign(out, { [`${name}.peak`]: Math.round(db(peak) * 10) / 10, [`${name}.loud`]: loud }, Object.fromEntries(windows.map(([w, a, b]) => [`${name}.${w}`, rms(at + a, at + b)])));
  };
  let name = '';
  const beat = (core: Core, b: Beat, t: number): void => {
    core.sfx.frame([b]);
    core.sfx.beat(b, t);
  };
  const moment = (key: string, verb: string): Beat => ({ type: 'moment', tick: 0, key, verb, phase: 'won', n: 3, of: 3 }) as unknown as Beat;
  // A piece of each family, and a second counted one.
  const PIECES: ReadonlyArray<[string, string, string]> = [['counted', 'firstdrop', 'rings'], ['counted2', 'emberstreet', 'gates'], ['held', 'mirror', 'slide'], ['race', 'cindergate', 'race'], ['air', 'caldera', 'surge'], ['air2', 'petals', 'steps']];
  for (const [fam, key, verb] of PIECES) {
    for (const layer of [false, true]) {
      name = `won.${fam}.${layer ? 'with' : 'without'}`;
      await one(4, 1, (c, t) => beat(c, moment(key, verb), t), layer, [['first', 0, 1]]);
    }
  }
  const finish = (gap: number | null): Beat => ({ type: 'finish', tick: 0, bonus: 0, seconds: 60, rank: 1, of: 4, pb: false, ...(gap === null ? {} : { close: { id: 1, name: 'Juno Vale', kind: 'pool', gap } }) }) as unknown as Beat;
  const W: ReadonlyArray<[string, number, number]> = [['hold', 0.6, 2.2], ['verdict', 2.3, 3.3]];
  for (const [what, gap, layer] of [['plain', null, false], ['closeWon', 0.2, true], ['closeLost', -0.2, true]] as const) {
    name = `finish.${what}`;
    await one(6, 1, (c, t) => beat(c, finish(gap), t), layer, W);
  }
  return out;
}

export async function renderMix(kind: string, seconds = 8, opts: RenderOpts = {}): Promise<Record<string, number | number[]>> {
  if (kind === 'pieces') return renderPieces();
  if (kind === 'body') return renderBody();
  if (kind === 'layers') return renderLayers();
  if (kind === 'descent') return renderDescent();
  if (kind === 'scape' || kind === 'scapeOnly' || kind === 'scapeMusic') return renderScape(kind, seconds, opts);
  if (kind === 'giftTakes') return renderTakes();
  if (kind === 'pulseTakes') return renderPulseTakes();
  const snuffK = SNUFF_KINDS[kind];
  if (snuffK && opts.part === undefined) return renderSnuff(kind, opts);
  const part: SnuffPart = opts.part ?? 'all';
  const gifts = kind === 'gifts';
  const bare = opts.sfxOnly === true || part === 'snuff' || gifts;
  const flow = FLOW_KINDS.has(kind) || !!snuffK;
  const isMoment = kind === 'drop' || kind === 'massive' || kind === 'lost' || kind === 'escape' || flow;
  const shoulder = kind === 'shoulder';
  const wind = kind === 'wind';
  const secs = snuffK ? MOMENT_T + snuffK.snuffAt + 1.2 : isMoment ? 5 : shoulder ? SHOULDER.sitTo : wind ? 2 + 2 * WIND_STEPS.length : Math.max(3, Math.min(30, Number.isFinite(seconds) ? seconds : 8));
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * secs), SR);
  const core = new Core(ctx);
  await core.graph.ready;
  // 'stress-music' and 'stress-sfx' render the stress mix with the other bus muted (diagnosis).
  const stress = kind.startsWith('stress');
  const lim = core.graph.limiter;
  const o = opts.limiter ?? {};
  if (o.threshold !== undefined) lim.threshold.value = o.threshold;
  if (o.knee !== undefined) lim.knee.value = o.knee;
  if (o.ratio !== undefined) lim.ratio.value = o.ratio;
  if (o.attack !== undefined) lim.attack.value = o.attack;
  if (o.release !== undefined) lim.release.value = o.release;
  if (opts.ceiling !== undefined) core.graph.ceiling.gain.value = opts.ceiling;
  core.sfxPool.stealOldest = opts.stealOldest === true;
  if (opts.quiet !== undefined) core.sfxPool.quiet = opts.quiet;
  if (opts.live) core.sfx.renders = null;
  if (opts.snuff) core.sfx.snuffTweak = opts.snuff;
  core.graph.setMaster(1, 0);
  const noMusic = kind === 'ambience' || kind === 'stress-sfx' || kind === 'stress-amb' || shoulder || wind || bare;
  // 'song': the band alone at a cruise, to read a mountain's A A B B form (bars and decks).
  const song = kind === 'song';
  const choir = kind === 'choir';
  core.graph.music.setLevel(noMusic ? 0 : 1, 0);
  core.graph.sfx.setLevel(kind === 'music' || kind === 'stress-music' || song ? 0 : 1, 0);
  core.music.enabled = !noMusic;
  core.music.setTarget('run', Mood.None, opts.biome ?? 'alpine');
  core.ambience.setScene('run', 0);
  // The effects alone: the bed (on the effects bus) silenced at its two outputs.
  if (bare) {
    const amb = core.ambience as unknown as { out: GainNode; tone: GainNode };
    for (const g of [amb.out.gain, amb.tone.gain]) {
      g.cancelScheduledValues(0);
      g.setValueAtTime(0, 0);
    }
  }

  let drive = 0;
  let n = 0;
  let nextBurst = 2;
  const step = (t: number): void => {
    const f = stress ? stressFrame(t) : baseFrame(t);
    if (shoulder) f.shoulder = shoulderAt(t);
    if (flow) flowFrame(f, kind, t);
    if (wind) {
      f.speed = 30;
      f.flow = WIND_STEPS[Math.max(0, Math.min(WIND_STEPS.length - 1, Math.floor((t - 2) / 2)))];
    }
    const target = Math.max(0, Math.min(1, f.intensity));
    drive += (target - drive) * (1 - Math.exp(-STEP / (target > drive ? 0.7 : 2.2)));
    core.music.setDrive(drive, f.danger, f.comboMult);
    core.ambience.update(f, t, stress, core.music.key());
    core.pulse.fuse = f.fuse ?? 0;
    core.pulse.duel = f.duel ?? 0;
    // The stress mix sings a full ghost choir; 'choir' walks it up one voice at a time and then
    // has one ghost retake you (the sigh).
    if (stress && t >= 2) core.music.setChoir(3, t);
    if (choir) {
      const n = t < 3 ? 0 : t < 4.5 ? 1 : t < 6 ? 2 : t < 8 ? 3 : 2;
      core.music.setChoir(n, t, t >= 8);
    }
    if (stress && kind !== 'stress-amb' && t >= nextBurst) {
      burst(core, t + 0.006, n++);
      nextBurst += 0.25;
    }
    if (gifts) {
      for (let g = giftAt(n); t >= g.t - 1e-6; g = giftAt(++n)) {
        core.sfx.frame();
        core.sfx.event({ type: 'light', id: n, value: g.value >= 5 ? 3 : 1, gain: 6, x: 0, y: 0, z: 0 }, t + 0.006);
      }
    }
    if (snuffK) {
      // 'In the flow' first (the flow-then kinds), then the snuff with what broke it.
      if (t >= MOMENT_T && n === 0) {
        n = 1;
        if (snuffK.flowIn && part !== 'noFlow') {
          core.sfx.frame([FLOW_IN]);
          core.sfx.beat(FLOW_IN, MOMENT_T + 0.006);
        }
      }
      if (t >= MOMENT_T + snuffK.snuffAt - 1e-6 && n === 1) {
        n = 2;
        fireSnuff(core, kind, MOMENT_T + snuffK.snuffAt + 0.006, part);
      }
    } else if (isMoment && t >= MOMENT_T && n === 0) {
      n = 1;
      moment(core, kind, MOMENT_T + 0.006);
    }
    core.tick(t, LOOKAHEAD);
  };
  core.tick(0, LOOKAHEAD);
  let errors = 0;
  let firstError = '';
  for (let k = 1; k * STEP < secs - 0.05; k++) {
    const t = k * STEP;
    ctx.suspend(t).then(
      () => {
        try {
          step(ctx.currentTime);
        } catch (err) {
          if (errors++ === 0) firstError = String(err);
        } finally {
          void ctx.resume();
        }
      },
      () => undefined,
    );
  }
  const buf = await ctx.startRendering();
  if (firstError) console.warn('[probe] render step failed', errors, firstError);
  const from = Math.floor(2 * SR);
  const L = buf.getChannelData(0);
  const R = buf.getChannelData(1);
  let sl = 0;
  let sr = 0;
  let peak = 0;
  for (let i = from; i < L.length; i++) {
    const a = L[i];
    const b = R[i];
    sl += a * a;
    sr += b * b;
    const m = Math.max(Math.abs(a), Math.abs(b));
    if (m > peak) peak = m;
  }
  const len = Math.max(1, L.length - from);
  const out: Record<string, number | number[]> = {
    rmsDb: db(Math.sqrt((sl + sr) / (2 * len))),
    rmsLDb: db(Math.sqrt(sl / len)),
    rmsRDb: db(Math.sqrt(sr / len)),
    peakDb: db(peak),
    seconds: secs,
    sfxSteals: core.sfxPool.steals,
    sfxLoudSteals: core.sfxPool.loudSteals,
    sfxPayoffSteals: core.sfxPool.payoffSteals,
    musicSteals: core.musicPool.steals,
    padSteals: core.musicPool.keptSteals,
    sfxPeak: core.sfxPool.peak,
    musicPeak: core.musicPool.peak,
    errors,
    takes: core.renders.hits,
    takeMisses: core.renders.misses,
    takeRenders: core.renders.renders,
    takeFailures: core.renders.failures,
  };
  if (shoulder) {
    // L and R RMS (dBFS) of the bed alone, the last second of the closing (the ghost 2.2 to 0.5 m
    // behind on the left) and a ghost sitting 2 m behind without closing.
    const lr = (a: number, b: number): number[] => {
      let l = 0;
      let r = 0;
      const i0 = Math.floor(a * SR);
      const i1 = Math.min(L.length, Math.floor(b * SR));
      for (let i = i0; i < i1; i++) {
        l += L[i] * L[i];
        r += R[i] * R[i];
      }
      const n = Math.max(1, i1 - i0);
      return [Math.round(db(Math.sqrt(l / n)) * 10) / 10, Math.round(db(Math.sqrt(r / n)) * 10) / 10];
    };
    out.offLR = lr(SHOULDER.offFrom + 0.3, SHOULDER.closeFrom);
    out.closingLR = lr(SHOULDER.closeTo - 1, SHOULDER.closeTo);
    out.sittingLR = lr(SHOULDER.closeTo + 1, SHOULDER.sitTo);
  }
  if (choir) {
    // Mean level per stretch: none, one, two, three voices, then the retake.
    const win = (a: number, b: number): number => {
      let acc = 0;
      const i0 = Math.floor(a * SR);
      const i1 = Math.min(L.length, Math.floor(b * SR));
      for (let i = i0; i < i1; i++) acc += (L[i] * L[i] + R[i] * R[i]) / 2;
      return Math.round(db(Math.sqrt(acc / Math.max(1, i1 - i0))) * 10) / 10;
    };
    out.choirStepsDb = [win(2.2, 3), win(3.6, 4.5), win(5.1, 6), win(6.6, 8), win(8.6, 9.6)];
    out.musicPeakVoices = core.musicPool.peak;
  }
  if (wind) {
    // The ambience bed at 30 m/s per flow step (WIND_STEPS), each after its 0.4 s glide.
    const win = (a: number, b: number): number => {
      let acc = 0;
      const i0 = Math.floor(a * SR);
      const i1 = Math.min(L.length, Math.floor(b * SR));
      for (let i = i0; i < i1; i++) acc += (L[i] * L[i] + R[i] * R[i]) / 2;
      return Math.round(db(Math.sqrt(acc / Math.max(1, i1 - i0))) * 10) / 10;
    };
    out.windStepsDb = WIND_STEPS.map((_, k) => win(2.4 + 2 * k, 4 + 2 * k));
  }
  if (song) {
    // The bass under the pad follows each chord's root: per bar, the zero-crossing rate of the
    // low band (two one-pole low-passes at 220 Hz) reads as that bar's root. A song shows its A
    // section's four roots twice, then the B section's.
    const g = core.music.grid();
    const barS = g ? g.dur * 16 : 60 / 112 * 4;
    const a = 1 - Math.exp((-2 * Math.PI * 220) / SR);
    let y1 = 0;
    let y2 = 0;
    let prev = 0;
    const bars: number[] = [];
    for (let b0 = 0; (b0 + 1) * barS <= secs; b0++) {
      const i0 = Math.floor(b0 * barS * SR);
      const i1 = Math.floor((b0 + 1) * barS * SR);
      let zc = 0;
      for (let i = i0; i < i1; i++) {
        y1 += a * ((L[i] + R[i]) * 0.5 - y1);
        y2 += a * (y1 - y2);
        if ((y2 >= 0) !== (prev >= 0)) zc++;
        prev = y2;
      }
      bars.push(Math.round(zc / 2 / barS));
    }
    out.barLowHz = bars;
    out.decksStarted = core.music.decksStarted;
    out.cycleBars = core.music.position()?.cycle ?? 0;
  }
  if (snuffK) {
    const tS = MOMENT_T + snuffK.snuffAt + 0.006;
    out.bands = bandFrames(L, R, tS - 0.02, tS + 0.6).flat();
    // What still sounds from the snuff + 0.2 s to + 1 s (where the flow-in's chord would land).
    let acc = 0;
    const i0 = Math.floor((tS + 0.2) * SR);
    const i1 = Math.min(L.length, Math.floor((tS + 1) * SR));
    for (let i = i0; i < i1; i++) acc += ((L[i] + R[i]) / 2) ** 2;
    out.spanDb = db(Math.sqrt(acc / Math.max(1, i1 - i0)));
  }
  if (isMoment) {
    // From 0.4 s before the moment to 1.6 s after: the full mix and its sub band (under 100 Hz).
    const a = Math.floor((MOMENT_T - 0.4) * SR);
    const b = Math.floor((MOMENT_T + 1.6) * SR);
    out.envFrom = MOMENT_T - 0.4;
    out.env = envelope(L, R, a, b);
    out.subEnv = envelope(L, R, a, b, 100);
  }
  core.dispose();
  return out;
}

/**
 * The soundscape along a scripted stretch of course at 22 m/s (scape.ts, listen.ts), from a sim z of
 * 0 at 1 s: a flock over the left bank (110 m), a gate with its crowd over the run (200 m) and a
 * stomp under it with a second flock near (230 m), an overlook opening (13 to 16 s), a lift line on
 * the right (280 to 420 m) with a hut and its crowd beside it (330 m) and a pass made there, a long
 * air into the vista (21 to 23.8 s), a gallery (560 m, 46 m long), and a valley village to the left
 * at dusk. 'scape' is the whole mix, 'scapeMusic' the same without the soundscape (the baseline),
 * 'scapeOnly' the soundscape alone. secDb and secPk: the RMS and peak of each second (dBFS); secLR
 * its left minus right (dB).
 */
async function renderScape(kind: string, seconds: number, opts: RenderOpts): Promise<Record<string, number | number[]>> {
  const secs = Math.max(4, Math.min(40, Number.isFinite(seconds) && seconds > 10 ? seconds : 30));
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * secs), SR);
  const core = new Core(ctx);
  await core.graph.ready;
  const only = kind === 'scapeOnly';
  const none = kind === 'scapeMusic';
  const mood = opts.mood ?? Mood.None;
  const biome = opts.biome ?? 'alpine';
  const tier = opts.tier ?? 'high';
  const night = mood === Mood.Lantern || mood === Mood.Comet || mood === Mood.Haunted;
  core.graph.setMaster(1, 0);
  core.graph.music.setLevel(only ? 0 : 1, 0);
  core.graph.sfx.setLevel(1, 0);
  core.music.enabled = !only;
  core.music.setTarget('run', mood, biome);
  core.ambience.setScene('run', 0);
  core.scape.prepare();
  core.scape.setTier(tier);
  core.scape.setMood(mood, biome);
  core.scape.setScene('run', 0);
  const scapeOut = (core.scape as unknown as { out: GainNode }).out.gain;
  const amb = core.ambience as unknown as { out: GainNode; tone: GainNode };
  for (const g of only ? [amb.out.gain, amb.tone.gain] : none ? [scapeOut] : []) {
    g.cancelScheduledValues(0);
    g.setValueAtTime(0, 0);
  }
  const section = (z: number) => ({ kind: z < 300 ? 'cruise' : z < 450 ? 'bowl' : 'chute', z0: 0, z1: 1e9 }) as unknown as Section;
  const src: ListenSources = {
    course: { centerX: () => 0, halfWidth: () => 9, section, params: { halfWidthStart: 9 } } as unknown as ListenSources['course'],
    biome,
    mood,
    tier,
    sites: [
      { n: 0, kind: 'gate', span: true, side: 1, z: 200, x: 0 },
      { n: 1, kind: 'hut', span: false, side: 1, z: 330, x: 0 },
      { n: 2, kind: 'gallery', span: false, side: 1, z: 560, x: 0, len: 23 },
    ],
    crowds: tier !== 'low',
    flocks: [
      { z: 110, side: -1, n: 7, cross: false },
      { z: 230, side: 1, n: 6, cross: false },
    ],
    birds: night ? 'owl' : biome === 'blossom' ? 'crane' : 'crow',
    lifts: tier !== 'low',
    lift: () => ({ side: 1, e: 14, z0: 280, z1: 420 }),
    chimneys: [{ x: -520, z: -500 }],
    chimneyCount: tier !== 'low' ? 1 : 0,
    vista: 0,
    dusk: night ? 1 : 0.6,
    night,
  };
  const listener = new Listener();
  const view = newView();
  const beat = (type: string, extra: Record<string, unknown> = {}) => ({ type, ...extra }) as unknown as Beat;
  let drive = 0;
  let stomped = false;
  let passed = false;
  const step = (t: number): void => {
    const f = baseFrame(t);
    f.speed = 22;
    const z = 22 * Math.max(0, t - 1);
    const air = t > 21 && t < 23.8;
    f.grounded = !air;
    const height = air ? 7 * Math.sin((Math.PI * (t - 21)) / 2.8) : 0;
    src.vista = air ? Math.min(1, (t - 21) / 0.8) * Math.max(0, Math.min(1, (23.6 - t) / 0.35)) : 0;
    core.scape.setOpenness(t > 13 && t < 16 ? 1 : 0);
    listener.hear(src, 0, z, height, view);
    core.scape.update(view, f, t, STEP);
    const lift = 0.12 * Math.max(view.vista, core.scape.openness);
    const target = Math.max(0, Math.min(1, f.intensity));
    drive += (target - drive) * (1 - Math.exp(-STEP / (target > drive ? 0.7 : 2.2)));
    core.music.setDrive(Math.min(1, drive + lift), 0, 1);
    core.ambience.update(f, t, false, core.music.key());
    if (!stomped && t >= 10.2) {
      stomped = true;
      core.scape.beats([beat('stomp', { streak: 2, x: 0, z })], t);
    }
    if (!passed && t >= 16) {
      passed = true;
      core.scape.beats([beat('pass', { muted: false })], t);
    }
    core.tick(t, LOOKAHEAD);
  };
  core.tick(0, LOOKAHEAD);
  for (let k = 1; k * STEP < secs - 0.05; k++) {
    const t = k * STEP;
    ctx.suspend(t).then(
      () => {
        try {
          step(ctx.currentTime);
        } finally {
          void ctx.resume();
        }
      },
      () => undefined,
    );
  }
  const buf = await ctx.startRendering();
  const L = buf.getChannelData(0);
  const R = buf.getChannelData(1);
  const secDb: number[] = [];
  const secPk: number[] = [];
  const secLR: number[] = [];
  let all = 0;
  let peak = 0;
  for (let s = 0; s < Math.floor(secs); s++) {
    let l = 0;
    let r = 0;
    let pk = 0;
    for (let i = s * SR; i < Math.min(L.length, (s + 1) * SR); i++) {
      l += L[i] * L[i];
      r += R[i] * R[i];
      pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
    }
    if (s >= 2) all += l + r;
    if (s >= 1) peak = Math.max(peak, pk);
    secDb.push(Math.round(db(Math.sqrt((l + r) / (2 * SR))) * 10) / 10);
    secPk.push(Math.round(db(pk) * 10) / 10);
    secLR.push(Math.round((db(Math.sqrt(l / SR)) - db(Math.sqrt(r / SR))) * 10) / 10);
  }
  const out: Record<string, number | number[]> = {
    rmsDb: db(Math.sqrt(all / (2 * Math.max(1, L.length - 2 * SR)))),
    peakDb: db(peak),
    seconds: secs,
    secDb,
    secPk,
    secLR,
    shots: core.scape.stats.shots,
    dropped: core.scape.stats.dropped,
    takeSamples: core.scape.takes.samples,
  };
  core.dispose();
  return out;
}
