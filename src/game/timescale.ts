// One time scale for the whole presentation. Hit-stops and slow motion are pulses on two channels:
// 'feed' scales the real time fed into the fixed sim loop (the sim itself stays tick-exact, so
// replays and ghosts are unaffected), and 'render' scales the render dt the world animates with.
// 'both' pulses both. Per channel the strongest (lowest) live scale wins, so overlapping beats never
// overwrite each other: a 0.35 hit-stop that a 0.6 one lands on keeps 0.35, and a longer weak pulse
// carries on at its own scale once the strong one has spent. shake = min(feed, render).
//
// The director owns the instance (director.time); the app calls step(dt) once per frame before it
// reads feed, render or shake, then advances the loop by dt * feed and the render clock by
// dt * render. step(dt) latches this frame's outputs from what is alive at the start of the frame,
// then spends dt from it, so every frame that starts while a pulse is alive is scaled (the perfect
// landing's 0.35 for 0.13 s still scales 8 frames at 60 Hz, as the old hit-stop did).
//
// Reduced motion: while the injected reduced() is true, pulse() and curve() are no-ops and step()
// drops anything still alive, so feed, render and shake read 1.
//
// Pure: no DOM, render or audio imports.

export type TimeChannel = 'feed' | 'render' | 'both';
/** Seconds from the curve's start, and the scale there; linear between keys. */
export interface TimeKey {
  at: number;
  scale: number;
}

/** The crash beat's render curve: a held frame on the impact (0 until 70 ms), slow motion (0.3
 *  until 380 ms), then an eased return to full speed by 600 ms (smoothstep, sampled into keys). */
export const CRASH_CURVE: readonly TimeKey[] = [
  { at: 0, scale: 0 },
  { at: 0.07, scale: 0 },
  { at: 0.07, scale: 0.3 },
  { at: 0.38, scale: 0.3 },
  { at: 0.435, scale: 0.409 },
  { at: 0.49, scale: 0.65 },
  { at: 0.545, scale: 0.891 },
  { at: 0.6, scale: 1 },
];

/** A ward's beat (round 6): as the lantern cracks open round the rider, the picture eases into slow
 *  motion (0.3 by 50 ms), holds it to 0.3 s and eases back to full speed by 0.52 s (smoothstep, sampled
 *  into keys). Played on both channels, as a stomp's hit-stop is on the feed: the rider, the pack and the
 *  lantern's shards all slow together, while the sim stays tick-exact (only how much real time is fed to
 *  the fixed loop changes, so a replay and every ghost are untouched). Reduced motion plays none of it. */
export const WARD_CURVE: readonly TimeKey[] = [
  { at: 0, scale: 1 },
  { at: 0.025, scale: 0.55 },
  { at: 0.05, scale: 0.3 },
  { at: 0.3, scale: 0.3 },
  { at: 0.355, scale: 0.406 },
  { at: 0.41, scale: 0.65 },
  { at: 0.465, scale: 0.894 },
  { at: 0.52, scale: 1 },
];

/** The slow hero frame at the top of a big leap (round 7): render time eases to about a third by 0.1 s,
 *  holds it to 0.5 s and eases back to full speed by APEX_S (smoothstep, sampled into keys). Played on the
 *  render channel only: the sim is fed real time all through it, so the sled flies, steers and lands exactly
 *  as it would have, and what slows is the picture's own motion (the scarf, the powder, the petals, the
 *  rider's acting). The director plays it and names it with a 'heroFrame' beat. Reduced motion plays none
 *  of it and keeps the beat. */
export const APEX_S = 0.8;
export const APEX_CURVE: readonly TimeKey[] = [
  { at: 0, scale: 1 },
  { at: 0.05, scale: 0.6 },
  { at: 0.1, scale: 0.32 },
  { at: 0.5, scale: 0.32 },
  { at: 0.575, scale: 0.426 },
  { at: 0.65, scale: 0.66 },
  { at: 0.725, scale: 0.894 },
  { at: APEX_S, scale: 1 },
];

/** A perfect landing's held beat (round 8, the events lane), on the render channel beside the stomp's feed
 *  hit-stop: the whole picture (the burst, the scarf, the shockwave in the snow, the lens's shake) holds near
 *  still on the impact for 50 ms, and a streak holds it longer, up to 98 ms at five in a row, so the stamp is
 *  felt in the world before it is read on the HUD. The sim is untouched (only how much real time it is fed).
 *  Reduced motion plays none of it and keeps the beat. */
export const STOMP_HOLD_SCALE = 0.1;
export function stompHoldS(streak: number): number {
  const n = Math.max(1, Math.min(5, Math.floor(streak) || 1));
  return 0.05 + 0.012 * (n - 1);
}

/** Round 12 (b1, F4 and S2): a set piece won. The picture's own motion (the motes of the win, the scarf, the piece's
 *  things) eases to half speed by 60 ms, holds to 0.25 s and is back by 0.45 s, while the sim is fed real time all
 *  through it: the sled, the steering and the ghosts are untouched (render channel only, DECISIONS 454: nothing new
 *  slows the world under the hands). Reduced motion plays none of it and keeps the beat. */
export const WIN_CURVE: readonly TimeKey[] = [
  { at: 0, scale: 1 },
  { at: 0.03, scale: 0.7 },
  { at: 0.06, scale: 0.5 },
  { at: 0.25, scale: 0.5 },
  { at: 0.3, scale: 0.58 },
  { at: 0.35, scale: 0.75 },
  { at: 0.4, scale: 0.92 },
  { at: 0.45, scale: 1 },
];

/** Round 12 (b1, F4): a lamplit line lit holds the picture's own motion near still for 50 ms (the render channel, as a
 *  stomp's hold; STOMP_HOLD_SCALE), and a fall's hit stops the world for FALL_STOP_S on the feed and holds the picture for
 *  FALL_HOLD_S: in a tumble the rider has nothing to steer (DECISIONS 454 allows the feed channel there), and the sim
 *  stays tick-exact (only how much real time it is fed). Reduced motion plays neither. */
export const LAMPLIT_HOLD_S = 0.05;
export const FALL_STOP_S = 0.1;
export const FALL_HOLD_S = 0.06;

/** Round 12 (b1): F0's shortened ward (notes/r12-f0.md "Rewards with a body"): today's dip to 0.3 by 50 ms, held to 0.15 s
 *  and back by 0.35 s, a third shorter. One of the ward's three for the owner's A/B (game/wardab.ts), never shipped
 *  until the owner has ridden it. */
export const WARD_SHORT_CURVE: readonly TimeKey[] = [
  { at: 0, scale: 1 },
  { at: 0.025, scale: 0.55 },
  { at: 0.05, scale: 0.3 },
  { at: 0.15, scale: 0.3 },
  { at: 0.2, scale: 0.406 },
  { at: 0.25, scale: 0.65 },
  { at: 0.3, scale: 0.894 },
  { at: 0.35, scale: 1 },
];

/** The finish's render-time ease (round 6, moved here from render/moments.ts in round 12 by the b1 lane, so the sled's
 *  picture and the ghosts' pose clock read one clock): full speed over the line, down to FINISH_SLOW by a third of a
 *  second, held to 1.1 s, and back to full by 2.2 s. `t` is the eased clock's own seconds since the line, as it always
 *  was (moments.ts read it so), so the hold lasts about 2.4 s of real time and the picture ends about 2.1 s behind the
 *  sim. The sim never slows (ART.md 8).
 *  Round 12 (b1, R3): a close finish, within CLOSE_FINISH_S of a ghost, goes deeper and holds longer: down to CLOSE_SLOW
 *  by 0.3 s, held to 0.75 s and back by 1.85 s of the eased clock (under 0.4 of speed for about 3.2 s of real time, back to
 *  speed by 4.6 s; today's is under 0.4 for 2.4 s), so a rider up to half a second behind crosses the line inside the
 *  hold, beside you in the picture. */
export const FINISH_SLOW = 0.38;
export const CLOSE_SLOW = 0.25;
/** A finish this close to a ghost's, in seconds either way, is a close finish. */
export const CLOSE_FINISH_S = 0.5;
/** The close finish's hold ends here on the eased clock (seconds since the line): the photo's frame lasts this long. */
export const CLOSE_HOLD_S = 0.75;
const smooth = (x: number): number => {
  const k = x < 0 ? 0 : x > 1 ? 1 : x;
  return k * k * (3 - 2 * k);
};
export function finishRate(t: number, close = false): number {
  if (close) return t < CLOSE_HOLD_S ? 1 + (CLOSE_SLOW - 1) * smooth(t / 0.3) : CLOSE_SLOW + (1 - CLOSE_SLOW) * smooth((t - CLOSE_HOLD_S) / 1.1);
  return t < 1.1 ? 1 + (FINISH_SLOW - 1) * smooth(t / 0.35) : FINISH_SLOW + (1 - FINISH_SLOW) * smooth((t - 1.1) / 1.1);
}

/** What the finish's clock says this frame (the world's picture reads it through Feel). */
export interface FinishView {
  /** This frame's tick as the sim ran it, and the tick the picture shows (the sled's coast and every ghost). */
  readonly raw: number;
  readonly tick: number;
  /** Render seconds since the line, and the eased clock's seconds. lag = real - shown. */
  readonly real: number;
  readonly shown: number;
  /** The rate the eased clock ran at this frame (1 under reduced motion). */
  readonly rate: number;
  /** A close finish's beat is playing (CLOSE_SLOW). */
  readonly close: boolean;
}

/**
 * Round 12 (the b1 lane, R3): the finish's eased clock, one for the whole picture. Over the line the sim ticks on at
 * full speed; the picture plays the coast back through finishRate. Today's sled was eased while the ghosts were posed
 * on the sim's tick, so a ghost crossing up to two seconds after you was drawn passing your slowed sled. Now the app
 * steps this clock with each frame's sim tick, poses every ghost at `tick`, and the world plays the sled's coast at the
 * same tick (moments.ts ease). It advances the eased tick by the sim's own advance times the rate, so it never runs
 * ahead of the sim and agrees with it again only if the ease were undone. Under reduced motion it is the sim's tick.
 * Pure: the app owns when it starts (the first frame over the line) and when it ends (a new run).
 */
export class FinishClock implements FinishView {
  on = false;
  raw = 0;
  tick = 0;
  real = 0;
  shown = 0;
  rate = 1;
  close = false;

  reset(): void {
    this.on = false;
    this.raw = this.tick = this.real = this.shown = 0;
    this.rate = 1;
    this.close = false;
  }

  /** Marks the finish close (or not). Read from the next step on. */
  setClose(close: boolean): void {
    this.close = close;
  }

  /** One frame: the sim's (fractional) tick and the render seconds it took. Returns the tick to pose at. */
  step(raw: number, dt: number, reduced: boolean): number {
    if (!this.on) {
      this.on = true;
      this.raw = this.tick = raw;
      this.real = this.shown = 0;
      this.rate = 1;
      return raw;
    }
    const d = Number.isFinite(dt) ? Math.max(0, dt) : 0;
    const adv = Math.max(0, raw - this.raw);
    this.raw = raw;
    this.rate = reduced ? 1 : finishRate(this.shown, this.close && !reduced);
    this.real += d;
    this.shown = Math.min(this.real, this.shown + d * this.rate);
    // (Reduced motion never eases, and a clock that eased before it was asked for catches up at once.)
    this.tick = reduced ? raw : Math.min(raw, this.tick + adv * this.rate);
    if (reduced) this.shown = this.real;
    return this.tick;
  }

  /** Seconds the picture stands behind the sim. */
  get lag(): number {
    return this.real - this.shown;
  }
}

/** Round 12 (b1, R3): the rider whose finish is nearest yours, if within CLOSE_FINISH_S either way, else null. A rider
 *  ahead has crossed; a rider behind rides a record whose finish tick is already fixed, so the director knows at your
 *  line. gap: their finish less yours, seconds (+ you crossed first). A rider that did not finish never counts. */
export function closeFinishOf<K>(tracks: ReadonlyArray<{ ready: boolean; finishTick: number; entry: { id: number; name: string; kind: K } }>, finishTick: number): { id: number; name: string; kind: K; gap: number } | null {
  let best: { id: number; name: string; kind: K; gap: number } | null = null;
  for (const t of tracks) {
    if (!t.ready || !(t.finishTick >= 0)) continue;
    const gap = (t.finishTick - finishTick) / 60;
    if (Math.abs(gap) > CLOSE_FINISH_S + 1e-9) continue;
    if (!best || Math.abs(gap) < Math.abs(best.gap)) best = { id: t.entry.id, name: t.entry.name, kind: t.entry.kind, gap };
  }
  return best;
}

/** Live pulses kept per channel (a beat never needs more: the weakest is dropped when full). */
const SLOTS = 4;

interface Pulse {
  scale: number;
  /** Real seconds left; 0 or less is a free slot. */
  left: number;
  /** Round 12 (b1, the critics' recheck): whose pulse it is ('' for every beat but the fall's), so the line can end the
   *  fall's alone (cancelFeed). A pulse merges only with a pulse of its own tag and scale (two falls' stops are one). */
  tag: string;
}

interface Curve {
  keys: readonly TimeKey[];
  t: number;
  end: number;
}

/** A key-framed scale at `t` seconds: the first key before the curve, the last after it. */
export function sampleCurve(keys: readonly TimeKey[], t: number): number {
  if (keys.length === 0) return 1;
  if (t <= keys[0].at) return keys[0].scale;
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i];
    if (t <= b.at) {
      const a = keys[i - 1];
      const span = b.at - a.at;
      return span > 0 ? a.scale + ((b.scale - a.scale) * (t - a.at)) / span : b.scale;
    }
  }
  return keys[keys.length - 1].scale;
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

function slots(): Pulse[] {
  const out: Pulse[] = [];
  for (let i = 0; i < SLOTS; i++) out.push({ scale: 1, left: 0, tag: '' });
  return out;
}

export class TimeScale {
  private readonly pulses: Record<'feed' | 'render', Pulse[]> = { feed: slots(), render: slots() };
  private readonly curves: Record<'feed' | 'render', Curve | null> = { feed: null, render: null };
  private feedNow = 1;
  private renderNow = 1;

  constructor(readonly reduced: () => boolean) {}

  /** A hit-stop: `scale` for `secs` seconds of real time on a channel. The strongest live scale wins;
   *  a weaker pulse still runs out its own time. A no-op under reduced motion. `tag`: whose it is (cancelFeed). */
  pulse(scale: number, secs: number, channel: TimeChannel, tag = ''): void {
    if (!(secs > 0) || this.reduced()) return;
    const s = clamp01(scale);
    if (s >= 1) return;
    if (channel !== 'render') this.add(this.pulses.feed, s, secs, tag);
    if (channel !== 'feed') this.add(this.pulses.render, s, secs, tag);
  }

  /** A key-framed scale from now on a channel (replaces that channel's curve). An empty key list
   *  cancels it. A no-op under reduced motion. */
  curve(keys: readonly TimeKey[], channel: TimeChannel): void {
    if (this.reduced()) return;
    const c: Curve | null = keys.length ? { keys, t: 0, end: keys[keys.length - 1].at } : null;
    if (channel !== 'render') this.curves.feed = c ? { ...c } : null;
    if (channel !== 'feed') this.curves.render = c;
  }

  /** Stops a channel's curve at once (the results take over mid-crash-beat). */
  cancelCurve(channel: TimeChannel = 'both'): void {
    if (channel !== 'render') this.curves.feed = null;
    if (channel !== 'feed') this.curves.render = null;
  }

  /** Round 12 (b1): whether a curve still plays on a channel (a ward's, a hero frame's), so a later beat's curve does not
   *  cut it short. */
  curveLive(channel: 'feed' | 'render'): boolean {
    return this.curves[channel] !== null;
  }

  /** Round 12 (b1, the critics' review and recheck): ends the feed's pulses tagged `tag` at once, every other pulse and
   *  the curves left as they are. At the finish line the director ends the fall's stop, the one stop this lane added, so a
   *  fall begun in the line's last tenth of a second does not carry its stop past it. Today's stops that began before the
   *  line play out as they always have: a stomp's, a drift's, a combo banked on the line, a ward's curve. And a beat after
   *  the line may still slow the feed, as today (the coast is not the run). */
  cancelFeed(tag: string): void {
    for (const p of this.pulses.feed) if (p.tag === tag) p.left = 0;
  }

  /** Call once per frame with the real dt, before reading feed, render or shake. */
  step(dt: number): void {
    if (this.reduced()) {
      this.reset();
      return;
    }
    const d = Number.isFinite(dt) ? Math.max(0, dt) : 0;
    this.feedNow = this.latch('feed', d);
    this.renderNow = this.latch('render', d);
  }

  reset(): void {
    for (const ch of ['feed', 'render'] as const) {
      for (const p of this.pulses[ch]) p.left = 0;
      this.curves[ch] = null;
    }
    this.feedNow = 1;
    this.renderNow = 1;
  }

  /** Scale for the real time fed into the sim loop this frame. */
  get feed(): number {
    return this.feedNow;
  }

  /** Scale for the render dt this frame. */
  get render(): number {
    return this.renderNow;
  }

  /** Scale for the camera's shake clock this frame. */
  get shake(): number {
    return Math.min(this.feedNow, this.renderNow);
  }

  /** Whether anything is scaling time (for probes). */
  get active(): boolean {
    return this.feedNow < 1 || this.renderNow < 1 || this.curves.feed !== null || this.curves.render !== null || this.pulses.feed.some((p) => p.left > 0) || this.pulses.render.some((p) => p.left > 0);
  }

  private add(list: Pulse[], scale: number, secs: number, tag: string): void {
    // The same scale again: one pulse, the longer time. (Of the same owner: a fall's stop stays its own.)
    for (const p of list) {
      if (p.left > 0 && p.scale === scale && p.tag === tag) {
        p.left = Math.max(p.left, secs);
        return;
      }
    }
    let free: Pulse | null = null;
    for (const p of list) if (p.left <= 0) free = free ?? p;
    if (!free) {
      // Full: the weakest live pulse gives way, if this one is stronger.
      let weak = list[0];
      for (const p of list) if (p.scale > weak.scale) weak = p;
      if (scale >= weak.scale) return;
      free = weak;
    }
    free.scale = scale;
    free.left = secs;
    free.tag = tag;
  }

  /** This frame's scale on one channel from what is alive now, then dt is spent from it. */
  private latch(ch: 'feed' | 'render', dt: number): number {
    let s = 1;
    for (const p of this.pulses[ch]) {
      if (p.left <= 0) continue;
      if (p.scale < s) s = p.scale;
      p.left -= dt;
    }
    const c = this.curves[ch];
    if (c) {
      s = Math.min(s, sampleCurve(c.keys, c.t));
      c.t += dt;
      if (c.t > c.end) this.curves[ch] = null;
    }
    return s;
  }
}
