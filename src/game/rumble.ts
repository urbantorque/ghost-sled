import type { SimEvent } from '../sim/sim';
import type { Beat } from './beats';

// The pad's rumble: what the sled just did, felt in the hands. A pure table from the sim's events to one
// or two short pulses, and a small player that sends them to the pad last used. It reads the sim's events
// and never writes anything back, so a run with rumble and a run without are the same run.
//
// The two motors of a dual-rumble pad: `weak` is the small fast one (a buzz, a tick), `strong` the large
// slow one (a thud). Crisp things lean on weak, heavy things on strong.
//
// Round 12 (b1, F4): a phone's touch pulse beside it (navigator.vibrate, where the browser has it: Android's Chrome, not
// iOS Safari), for the rewards and the falls only (buzzFor), short and plain, since a phone's motor has one strength. Both
// follow the one setting (its row reads "Vibration" and shows on a phone that can buzz, ui/settings.ts), and neither
// plays under reduced motion, as the pad's never did.

/** One pulse: when it starts after the effect begins (ms), how long it lasts (ms), and each motor in 0..1. */
export interface RumblePulse {
  delay: number;
  duration: number;
  weak: number;
  strong: number;
}

/** An effect: one or two pulses, and how much it matters (a heavier effect is not cut short by a lighter). */
export interface RumbleEffect {
  weight: number;
  pulses: RumblePulse[];
}

const one = (weight: number, duration: number, weak: number, strong: number): RumbleEffect => ({ weight, pulses: [{ delay: 0, duration, weak, strong }] });

/** A landing's impact (m/s of fall the ground took) that reads as the hardest. */
const IMPACT_FULL = 16;

/** A drift's release by tier: a longer, brighter buzz the more it was charged. */
const DRIFT: ReadonlyArray<readonly [number, number, number]> = [
  [60, 0.35, 0],
  [90, 0.55, 0.15],
  [120, 0.8, 0.35],
];

/** The effect an event plays, or null for the many that play none. Every effect ends within 260 ms. */
export function rumbleFor(e: SimEvent): RumbleEffect | null {
  switch (e.type) {
    case 'land': {
      if (e.quality === 'hop') return null;
      // A stomp: a crisp double tick.
      if (e.quality === 'perfect') {
        return {
          weight: 2,
          pulses: [
            { delay: 0, duration: 40, weak: 0.9, strong: 0.25 },
            { delay: 85, duration: 45, weak: 1, strong: 0.45 },
          ],
        };
      }
      // Any other landing: a thud as deep and as long as the fall was hard.
      const k = Math.max(0, Math.min(1, e.impact / IMPACT_FULL));
      return one(2, Math.round(70 + 90 * k), 0.15 + 0.25 * k + (e.quality === 'sketchy' ? 0.2 : 0), 0.2 + 0.6 * k);
    }
    case 'drift': {
      if (e.phase !== 'release' || e.tier < 1) return null;
      const [duration, weak, strong] = DRIFT[Math.min(3, Math.floor(e.tier)) - 1];
      return one(1, duration, weak, strong);
    }
    case 'bump':
      return one(3, 50, 0.7, 0.5);
    case 'tumble':
      // (Round 12, b1: the get-up's push-off is a light tick, the "go".)
      return e.phase === 'start' ? one(4, 200, 0.5, 0.9) : one(1, 40, 0.45, 0);
    case 'crash':
      return one(5, 260, 0.8, 1);
    case 'ward':
      // The lantern cracks, then its shards scatter (round 8: a second, lighter tick).
      return {
        weight: 3,
        pulses: [
          { delay: 0, duration: 110, weak: 1, strong: 0.3 },
          { delay: 150, duration: 60, weak: 0.5, strong: 0 },
        ],
      };
    case 'dash':
      // Ignition, then the spirit's hum settling under the hands (round 8).
      return e.phase === 'start'
        ? {
            weight: 2,
            pulses: [
              { delay: 0, duration: 140, weak: 0.6, strong: 0.55 },
              { delay: 150, duration: 100, weak: 0.25, strong: 0 },
            ],
          }
        : null;
    case 'finish':
      // Over the line (round 8): a roll that swells, the square's roar in the hands.
      return {
        weight: 3,
        pulses: [
          { delay: 0, duration: 90, weak: 0.35, strong: 0.5 },
          { delay: 120, duration: 130, weak: 0.7, strong: 0.85 },
        ],
      };
    case 'moment':
      // A set piece won: a rising pair. (Round 12, b1: its second pulse stronger, over a stomp's, so a win outweighs a
      // landing in the hands too.)
      if (e.phase !== 'won') return null;
      return {
        weight: 2,
        pulses: [
          { delay: 0, duration: 70, weak: 0.35, strong: 0.2 },
          { delay: 110, duration: 120, weak: 0.9, strong: 0.7 },
        ],
      };
    case 'lantern':
      // (Round 12, b1: a cell lit, one light tick.)
      return e.phase === 'lit' ? one(1, 40, 0.4, 0) : null;
    case 'mech':
      // (Round 12, b1: a lamplit line lit, a rising double tick.)
      if (e.what !== 'lineLit') return null;
      return {
        weight: 1,
        pulses: [
          { delay: 0, duration: 40, weak: 0.5, strong: 0 },
          { delay: 80, duration: 50, weak: 0.7, strong: 0.15 },
        ],
      };
    default:
      return null;
  }
}

/** Round 12 (b1, R3): a close finish, within half a second of a ghost: today's swelling roll and a third pulse, held
 *  heavier than the line's own (its weight keeps the plain finish's, which comes the same frame, from cutting it). */
export const CLOSE_FINISH_RUMBLE: RumbleEffect = {
  weight: 4,
  pulses: [
    { delay: 0, duration: 90, weak: 0.35, strong: 0.5 },
    { delay: 120, duration: 130, weak: 0.7, strong: 0.85 },
    { delay: 1100, duration: 160, weak: 0.9, strong: 1 },
  ],
};

/** A phone's touch pulse for an event: a vibrate pattern (ms on, ms off, ...), or null for the many that play none.
 *  Round 12 (b1, F4, from notes/r12-f0.md's proposed table): the rewards and the falls, each under 200 ms. */
export function buzzFor(e: SimEvent): number[] | null {
  switch (e.type) {
    case 'lantern':
      return e.phase === 'lit' ? [15] : null;
    case 'mech':
      return e.what === 'lineLit' ? [20, 40, 20] : null;
    case 'moment':
      return e.phase === 'won' ? [30, 40, 60] : null;
    case 'land':
      return e.quality === 'perfect' ? [25] : null;
    case 'tumble':
      return e.phase === 'start' ? [40] : [15];
    case 'ward':
      return [30];
    default:
      return null;
  }
}

/** A close finish's touch pulse: the line, then the photo's. */
export const CLOSE_FINISH_BUZZ: readonly number[] = [40, 40, 80];

/** How long an effect takes from its first pulse to the end of its last, ms. */
export function rumbleLength(fx: RumbleEffect): number {
  let end = 0;
  for (const p of fx.pulses) end = Math.max(end, p.delay + p.duration);
  return end;
}

/** What this file needs of a pad: the Gamepad API's vibration actuator, where the browser has one. */
interface RumblePad {
  readonly vibrationActuator?: {
    playEffect?: (type: 'dual-rumble', params: { startDelay?: number; duration: number; weakMagnitude: number; strongMagnitude: number }) => Promise<unknown> | void;
  } | null;
}

export interface RumbleOpts {
  /** The pad to shake: the one last used, or null. */
  pad(): unknown;
  /** Whether to rumble at all right now: the pad is the last input used, the setting is on, and the player
   *  has not asked for reduced motion. Asked at every effect. */
  on(): boolean;
  /** Round 12 (b1): whether a touch pulse may play now (touch is the last input used, the same setting is on, and motion
   *  is not reduced); absent, never. */
  buzz?(): boolean;
  /** The phone's motor (navigator.vibrate, bound); absent, the browser's own where it has one. */
  vibrate?(pattern: number[]): boolean;
  /** A clock in ms (tests); performance.now otherwise. */
  now?(): number;
}

export class Rumble {
  private timers: Array<ReturnType<typeof setTimeout>> = [];
  /** The effect playing: its weight and when it ends. */
  private weight = 0;
  private until = 0;
  /** Round 12 (b1, the critics' review): the touch pulse playing, its weight and when it ends: a phone's vibrate() replaces
   *  whatever runs, so a lighter pulse is dropped while a heavier one plays, as play() drops the pad's. */
  private buzzWeight = 0;
  private buzzUntil = 0;

  constructor(private readonly o: RumbleOpts) {}

  /** One line beside the audio's: the sim event's effect, if it has one. */
  simEvent(e: SimEvent): void {
    const fx = rumbleFor(e);
    if (fx) this.play(fx);
    const bz = buzzFor(e);
    if (bz) this.buzz(bz, fx ? fx.weight : 1);
  }

  /** Round 12 (b1): the director's beats, before the frame's sim events (app.ts): a close finish's own effect, which the
   *  plain finish's that follows does not cut (a plain finish has no touch pulse). */
  beats(list: readonly Beat[]): void {
    for (const b of list) {
      if (b.type !== 'finish' || !b.close) continue;
      this.play(CLOSE_FINISH_RUMBLE);
      this.buzz([...CLOSE_FINISH_BUZZ], CLOSE_FINISH_RUMBLE.weight);
    }
  }

  /** One touch pulse, when the phone can and the setting lets it, and no heavier one is still playing; never thrown,
   *  never logged. */
  private buzz(pattern: number[], weight: number): void {
    if (!this.o.buzz?.()) return;
    const now = this.o.now ? this.o.now() : performance.now();
    if (now < this.buzzUntil && weight < this.buzzWeight) return;
    this.buzzWeight = weight;
    this.buzzUntil = now + pattern.reduce((a, b) => a + b, 0);
    try {
      const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { vibrate?: (p: number[]) => boolean }) : null;
      if (this.o.vibrate) this.o.vibrate(pattern);
      else if (nav && typeof nav.vibrate === 'function') nav.vibrate(pattern);
    } catch {
      // No pulse.
    }
  }

  play(fx: RumbleEffect): void {
    if (!this.o.on()) return;
    const now = this.o.now ? this.o.now() : performance.now();
    // A bump inside a crash's rumble does not cut the crash short.
    if (now < this.until && fx.weight < this.weight) return;
    this.cancel();
    this.weight = fx.weight;
    this.until = now + rumbleLength(fx);
    for (const p of fx.pulses) {
      if (p.delay <= 0) this.pulse(p);
      else this.timers.push(setTimeout(() => this.pulse(p), p.delay));
    }
  }

  /** Drops the pulses still to come (a new effect, a pause). */
  cancel(): void {
    for (const t of this.timers) clearTimeout(t);
    this.timers.length = 0;
    this.until = 0;
  }

  /** Sends one pulse. A pad without an actuator, a browser without the effect, a pad pulled out mid-effect
   *  and a rejected promise all come to the same thing: no rumble, and nothing thrown or logged. */
  private pulse(p: RumblePulse): void {
    if (!this.o.on()) return;
    try {
      const act = (this.o.pad() as RumblePad | null)?.vibrationActuator;
      if (!act || typeof act.playEffect !== 'function') return;
      const done = act.playEffect('dual-rumble', { startDelay: 0, duration: p.duration, weakMagnitude: Math.max(0, Math.min(1, p.weak)), strongMagnitude: Math.max(0, Math.min(1, p.strong)) });
      if (done && typeof done.catch === 'function') done.catch(() => undefined);
    } catch {
      // No rumble.
    }
  }
}
