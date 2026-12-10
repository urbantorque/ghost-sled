import { Color, Vector3 } from 'three';
import type { Beat, Feel } from '../game/beats';
import type { GhostPose } from '../game/ghosts';
import type { Snap } from '../game/run';
import { winFamily, type WinFamily } from '../game/winbeat';
import type { Course } from '../sim/course';
import type { SimEvent } from '../sim/sim';
import type { ChaseCamera } from './camera';
import { pushLocalLight } from './lights';
import type { Particles } from './particles';

// Round 12 (the b1 lane, F4 and S2): the rewards' light. A reward today is a sound, a chip and the HUD's cell; this gives
// each its body in the world, beside the lens's answer (camera.ts) and time's (director.ts, timescale.ts):
// - a cell lit: a small marigold light at the rider and a few motes of it;
// - a lamplit line lit: a larger marigold light, a flash, and a ring of its motes;
// - a set piece won, by its verb's family (game/winbeat.ts): on every win a white-gold light, a flash, and a perfect
//   landing's own crater and burst at the rider, and what no landing throws, a fountain of white-gold stars and a
//   wide ring of them (blind critics ranked six wins against four perfect landings 6 of 24 with neither, 11 of 24
//   with the crater alone);
//   the counted verbs a wave of lamps running up both banks of the line from behind the rider to well ahead of it; the
//   held verbs a slow ring of light rising off the snow as the lens breathes; the air verbs a ring flat over the
//   touchdown; the races a marigold run of light toward the beaten machine's side;
// - a ward: the lantern's light thrown on the snow as it cracks (its shards and ring are wardfx.ts's);
// - a get-up: the snow thrown off the push-off;
// - a close finish: a photo's flash on the line, and another as the other rider crosses it in the picture.
// All of it is light and motes drawn by what the world draws already (the particles' layers and the frame's local
// lights): no new draw and no new program. Under reduced motion each light still comes, fading in and out softly, and no
// mote flies (no ring, no fountain, no burst); the wave's lamps light where they stand, all at once; a close finish has
// neither flash nor photo. On Low the rider's lights are one light at a time, so a reward never takes more than one of
// Low's four light slots from the set piece's own (lights.ts LOW_LIGHTS).

const MARIGOLD = new Color('#FFD34D');
const WHITE_GOLD = new Color('#FFF3C4');
const POWDER = new Color('#F4F8FF');

/** A light on the snow: where (three.js), its colour, reach (m) and power, its age and life (s), and whether it rides
 *  with the rider (its position then an offset from the rider). */
interface Glow {
  x: number;
  y: number;
  z: number;
  ride: boolean;
  col: Color;
  radius: number;
  power: number;
  t: number;
  life: number;
}

/** The counted verbs' wave: from z0 to z1 (sim z, downhill) in `life` seconds, lamps every `step` metres on both banks. */
interface Wave {
  t: number;
  life: number;
  z0: number;
  z1: number;
  next: number;
  step: number;
  col: Color;
}

const GLOWS = 6;

export interface RewardWorld {
  readonly particles: Particles;
  readonly cam: ChaseCamera;
  readonly course: Course;
  /** The perfect landing's crater (landing.ts LandingAid, warmed under the veil): pulse() presses it and lets the landing's
   *  telegraph go, stamp() presses it alone (a win in the air, the telegraph still wanted for the landing to come), hush()
   *  presses none and clears round the rider as pulse() does (a quiet win on the snow, as world.ts's quiet landing). */
  readonly landing: { pulse(x: number, z: number, heading?: number, strength?: number): void; stamp(x: number, z: number, heading?: number, strength?: number): void; hush(): void } | null;
}

/** Round 12 (b1, the critics' recheck): which won pieces keep a clean landing's snow (MarqueeWorld.quietWin: swinging
 *  gates, Ash Market's), asked by the win's beat itself. */
export interface QuietPieces {
  quietWin(key: string): boolean;
}

export class Rewards {
  private readonly glows: Glow[] = [];
  private wave: Wave | null = null;
  private flashOut = 0;
  private low = false;
  private pieces: QuietPieces | null = null;
  /** A close finish: the tick the line was crossed (the finish clock's raw tick) and the other rider's, and whether its
   *  second flash has gone. */
  private lineTick = -1;
  private otherTick = -1;
  private otherFlashed = true;
  private readonly at = new Vector3();
  private readonly car = new Vector3();
  private readonly grad = { x: 0, z: 0 };
  private readonly photoAt = new Vector3();
  /** Whether photoAt holds a point the close finish's rider stood at. */
  private photoOn = false;
  /** Seconds since the last perfect landing (its crater stands for the win's when they come together). */
  private sinceStomp = 9;

  constructor(private readonly w: RewardWorld) {}

  /** The frame's rewards: the sim's events and the director's beats (run only), the lights and the wave stepped, and the
   *  close finish's rider handed to the finish lens. `pieces` (world.ts passes its marquee): a won piece whose snow stays a
   *  clean landing's, a forge street's swinging gates, presses no crater and throws no stomp's burst at its win, as a
   *  perfect landing there does not (world.ts quietLanding). Asked of the beat's own piece: on the frame the piece is
   *  decided, the landing's rule has already let go (the critics' recheck). Returns the flash this frame asks of the picture
   *  (0 to 1). */
  frame(mode: string, s: Snap, events: readonly SimEvent[], beats: readonly Beat[], feel: Feel, poses: ReadonlyMap<number, GhostPose | null>, dt: number, reduced: boolean, low: boolean, pieces: QuietPieces | null = null): number {
    this.low = low;
    this.pieces = pieces;
    this.flashOut = 0;
    this.sinceStomp += dt;
    if (mode === 'run') {
      for (const e of events) this.event(e, s, reduced);
      for (const b of beats) this.beat(b, s, reduced);
    } else {
      this.wave = null;
      this.lineTick = -1;
    }
    this.closeFinish(mode, feel, poses, reduced);
    this.step(dt, s, reduced);
    return this.flashOut;
  }

  /** Clears what is in flight (a run's start, a revive). */
  reset(): void {
    this.glows.length = 0;
    this.wave = null;
    this.lineTick = -1;
    this.otherFlashed = true;
    this.sinceStomp = 9;
    this.photoOn = false;
    this.w.cam.photo = null;
  }

  private event(e: SimEvent, s: Snap, reduced: boolean): void {
    switch (e.type) {
      case 'land':
        if (e.quality === 'perfect') this.sinceStomp = 0;
        break;
      case 'lantern':
        if (e.phase !== 'lit') break;
        this.glow(s, true, MARIGOLD, 7, 1.5, 0.5);
        if (!reduced) this.particles.sparkle(this.rider(s, 0.9), MARIGOLD, this.low ? 5 : 10, 1.8, 0.45, 0.18, this.carrier(s), 0.5);
        break;
      case 'ward':
        this.glow(s, true, MARIGOLD, 10, 2.4, 0.6);
        break;
      case 'tumble':
        // The get-up's push-off throws the snow it stood in.
        if (e.phase === 'end' && !reduced) this.particles.burst(this.rider(s, 0.1), 0.7, this.low ? 8 : 16, this.carrier(s), POWDER);
        break;
      default:
        break;
    }
  }

  private beat(b: Beat, s: Snap, reduced: boolean): void {
    if (b.type === 'lamplit' && b.phase === 'lit') {
      this.glow(s, true, MARIGOLD, 11, 2.2, 0.75);
      this.flashOut = Math.max(this.flashOut, 0.15);
      if (!reduced) this.particles.ring(this.rider(s, 0.5), MARIGOLD, this.low ? 12 : 24, 3.6, this.carrier(s), 4, 1.5, 0.5, 0.2);
      return;
    }
    if (b.type === 'moment' && b.phase === 'won') {
      this.win(winFamily(b.verb), s, reduced, this.pieces?.quietWin(b.key) ?? false, this.sinceStomp < 0.3);
      return;
    }
    if (b.type === 'finish' && b.close) {
      // The line: a photo's flash, and the other rider's crossing still to come in the picture (or gone already). (Round 12,
      // b1, the critics' review: neither flash under reduced motion, where a close finish is off: a plain finish has none.)
      if (!reduced) this.flashOut = Math.max(this.flashOut, 0.45);
      this.lineTick = b.tick;
      this.otherTick = b.tick + b.close.gap * 60;
      this.otherFlashed = b.close.gap <= 0;
    }
  }

  /** A set piece won, by family: on every win a white-gold light, a flash and a perfect landing's crater and burst at
   *  the rider, and the family's own. A quiet piece's win (`quiet`, Ash Market's swinging gates) keeps the snow round the
   *  sled a clean landing's: the flash, no crater, no light pooled round the sled, no ring. */
  private win(fam: WinFamily, s: Snap, reduced: boolean, quiet: boolean, stomped: boolean): void {
    this.flashOut = Math.max(this.flashOut, 0.45);
    // (The second recheck: a 14 m light at the rider lies round the sled as a white ring on the snow, as the fire baskets'
    // wash did, spirit.ts; a quiet landing lights nothing there but the rider's own lantern, and neither does a quiet win.)
    if (!quiet) this.glow(s, true, WHITE_GOLD, 14, 2.6, 0.9);
    const n = this.low ? 0.5 : 1;
    // The crater at its widest, pressed round the sled where it is (under it in the air), unless a perfect landing pressed
    // one this frame, or the piece is a forge street's swinging gates, whose snow stays a clean landing's (world.ts
    // quietLanding: a stomp's ripple there was read as steps). (Round 12, b1, the critics' review: in the air it presses
    // the crater alone and leaves the landing's telegraph standing, for the landing still to come.)
    if (!stomped && !quiet) {
      if (s.grounded === false) this.w.landing?.stamp(s.x, s.z, s.heading, 1.6);
      else this.w.landing?.pulse(s.x, s.z, s.heading, 1.6);
    } else if (!stomped && s.grounded !== false) this.w.landing?.hush();
    // (The critics' recheck: under the swinging gates a plain burst, as a perfect landing there throws, world.ts: the stomp's
    // ring of powder was read there as steps. The second: the landing's, 22 motes on every tier, carried along the slope.)
    if (!stomped && !reduced) {
      if (quiet) this.particles.burst(this.rider(s, 0), 0.9, 22, this.slopeCarrier(s));
      else this.particles.perfect(this.rider(s, 0), this.carrier(s), this.low ? 1.2 : 2);
    }
    // What no landing throws: a fountain of white-gold stars rising off the rider, and a wide ring of them at its chest.
    // (A second critic ranked the crater's wins 11 of 24 against perfect landings: level with a landing is not above it.)
    // (The second recheck: not the ring on a quiet piece. Flat round the sled it is a ghost's stomp, particles.ts, and
    // round 11 took that ring off Ash Market's street: blind readers took it for a stomp's ripple and read the piece as steps.)
    if (!reduced) {
      this.particles.sparkle(this.rider(s, 0.8), WHITE_GOLD, Math.round(30 * n), 3.4, 0.9, 0.26, this.carrier(s), 2.6);
      if (!quiet) this.particles.ring(this.rider(s, 1.1), WHITE_GOLD, Math.round(36 * n), 7.5, this.carrier(s), 3, 1.8, 0.7, 0.26);
    }
    if (fam === 'counted') {
      this.wave = { t: 0, life: 0.7, z0: s.z - 25, z1: s.z + 70, next: s.z - 25, step: this.low ? 10 : 6, col: WHITE_GOLD };
      if (reduced) this.lightWave(this.wave, this.wave.z1, true);
      return;
    }
    if (reduced) return;
    if (fam === 'held') {
      // A slow ring of light rising off the snow round the sled as the lens breathes in.
      this.particles.ring(this.rider(s, 0.2), WHITE_GOLD, Math.round(34 * n), 2.4, this.carrier(s), 3, 1.6, 0.9, 0.22);
      this.particles.sparkle(this.rider(s, 1.2), MARIGOLD, Math.round(18 * n), 1.2, 0.9, 0.2, this.carrier(s), 0.9);
    } else if (fam === 'air') {
      // Flat over the touchdown, wider than a stomp's: the far object's flare is its piece's own.
      this.particles.ring(this.rider(s, 0.15), MARIGOLD, Math.round(40 * n), 6.5, this.carrier(s), 3, 1.7, 0.6, 0.22);
      this.particles.sparkle(this.rider(s, 1), WHITE_GOLD, Math.round(20 * n), 2.6, 0.6, 0.2, this.carrier(s), 0.6);
    } else {
      // A race: a run of marigold off the rider toward the machine's side, where the lens looks.
      const side = this.w.cam.winLook.side || 1;
      const a = this.rider(s, 1);
      const b = this.at.set(s.x + side * 9, s.y + 6, -(s.z + 14));
      this.particles.line(a.clone(), b, MARIGOLD, Math.round(26 * n), this.carrier(s), 1.7);
      this.particles.ring(this.rider(s, 0.3), MARIGOLD, Math.round(24 * n), 3.2, this.carrier(s), 4, 1.5, 0.5, 0.2);
    }
  }

  /** A close finish: the other rider's crossing in the picture flashes too, and the finish lens frames it with you. Under
   *  reduced motion neither (the finish clock is the sim's tick there and the lens follows the rider to a stop). */
  private closeFinish(mode: string, feel: Feel, poses: ReadonlyMap<number, GhostPose | null>, reduced: boolean): void {
    const fin = feel.finish;
    const close = feel.close;
    if (!fin || !close || this.lineTick < 0 || reduced) {
      // (The lens lets go of the photo eased, from the last point it framed: camera.ts finishShot.)
      this.w.cam.photo = null;
      this.photoOn = false;
      return;
    }
    if (!this.otherFlashed && fin.tick >= this.otherTick) {
      this.otherFlashed = true;
      this.flashOut = Math.max(this.flashOut, 0.35);
    }
    // (Round 12, b1, the critics' review: a rider whose pose drops for a frame, or whose ride has ended, is held where it
    // was last seen, so the lens does not let go of the photo mid-hold; it lets go only as the finish's beat ends.)
    const p = mode === 'run' ? poses.get(close.id) : null;
    if (p && !p.done) {
      this.photoAt.set(p.x, p.y + 0.8, -p.z);
      this.photoOn = true;
    }
    this.w.cam.photo = mode === 'run' && this.photoOn ? this.photoAt : null;
  }

  private step(dt: number, s: Snap, reduced: boolean): void {
    const wv = this.wave;
    if (wv) {
      wv.t += dt;
      const front = wv.z0 + (wv.z1 - wv.z0) * Math.min(1, wv.t / wv.life);
      this.lightWave(wv, front, reduced);
      // A light runs with the front, over the line's middle, so the snow lights as it passes. (Not on Low, where the rider's
      // own light is the reward's one: four slots are the set piece's and the street's.)
      if (!reduced && !this.low && wv.t < wv.life) {
        const c = this.w.course;
        const x = c.centerX(front);
        pushLocalLight(x, c.ground(x, front) + 2.5, -front, wv.col.r, wv.col.g, wv.col.b, 16, 2 * (1 - wv.t / wv.life));
      }
      if (wv.t > wv.life) this.wave = null;
    }
    // (Round 12, b1, the critics' review: on Low one light. A light at the rider always wins one of Low's four slots, so
    // three glows of a win, a cell and a line lit together took three of the set piece's. The recheck: one light blended
    // from every glow alive, its colour and place weighted by each glow's power now and its power the strongest's now, so
    // a glow coming or going never switches the light in a frame, as picking the strongest did. The second recheck: its
    // reach the widest glow's, each glow's radius by the root of its own flare, so a newcomer only ever widens the pool (as
    // on Medium and up, where a cell's 7 m pool joins a win's 14 m one) and each glow's reach moves with its own flare
    // alone; the weighted mean drew a win's pool in 3 m the frame a cell lit.)
    let wSum = 0;
    let wMax = 0;
    let bx = 0;
    let by = 0;
    let bz = 0;
    let br = 0;
    let bg = 0;
    let bb = 0;
    let bRad = 0;
    for (let i = this.glows.length - 1; i >= 0; i--) {
      const g = this.glows[i];
      g.t += dt;
      if (g.t >= g.life) {
        this.glows.splice(i, 1);
        continue;
      }
      const u = g.t / g.life;
      // A flare: up at once, then down (reduced motion: in and out softly, no snap).
      const k = reduced ? Math.sin(Math.PI * u) * 0.75 : u < 0.06 ? u / 0.06 : (1 - u) * (1 - u);
      const w = g.power * k;
      if (this.low) {
        if (!(w > 0)) continue;
        wSum += w;
        wMax = Math.max(wMax, w);
        bx += (g.ride ? s.x + g.x : g.x) * w;
        by += (g.ride ? s.y + g.y : g.y) * w;
        bz += (g.ride ? -s.z + g.z : g.z) * w;
        br += g.col.r * w;
        bg += g.col.g * w;
        bb += g.col.b * w;
        // (The flare's own height, 1 at its peak: reduced motion's peaks at 0.75.)
        bRad = Math.max(bRad, g.radius * Math.sqrt(reduced ? k / 0.75 : k));
        continue;
      }
      this.light(g, s, w);
    }
    if (wSum > 0) pushLocalLight(bx / wSum, by / wSum, bz / wSum, br / wSum, bg / wSum, bb / wSum, bRad, wMax);
  }

  private light(g: Glow, s: Snap, power: number): void {
    const x = g.ride ? s.x + g.x : g.x;
    const y = g.ride ? s.y + g.y : g.y;
    const z = g.ride ? -s.z + g.z : g.z;
    pushLocalLight(x, y, z, g.col.r, g.col.g, g.col.b, g.radius, power);
  }

  /** The wave's lamps on both banks up to `to` (sim z). */
  private lightWave(wv: Wave, to: number, reduced: boolean): void {
    const c = this.w.course;
    while (wv.next <= to) {
      const z = wv.next;
      wv.next += wv.step;
      const cx = c.centerX(z);
      const hw = c.halfWidth(z) * 0.9;
      for (const side of [-1, 1]) {
        const x = cx + side * hw;
        this.particles.lamp(x, c.ground(x, z) + 0.9, -z, wv.col, this.low ? 0.55 : 0.45, reduced ? 1.4 : 0.9);
      }
    }
  }

  /** A light: riding with the rider (offset from it) or standing where it was lit. */
  private glow(s: Snap, ride: boolean, col: Color, radius: number, power: number, life: number): void {
    if (this.glows.length >= GLOWS) this.glows.shift();
    this.glows.push({ x: ride ? 0 : s.x, y: ride ? 1.2 : s.y + 1.2, z: ride ? 0 : -s.z, ride, col, radius, power, t: 0, life });
  }

  private get particles(): Particles {
    return this.w.particles;
  }

  /** The rider's point `up` metres over the sled (three.js), a fresh vector. */
  private rider(s: Snap, up: number): Vector3 {
    return new Vector3(s.x, s.y + up, -s.z);
  }

  /** The sled's velocity (three.js), for motes carried along with it. */
  private carrier(s: Snap): Vector3 {
    return this.car.set(s.vx, s.vy, -s.vz);
  }

  /** The sled's velocity along the slope (three.js), as world.ts carries a landing's powder: the snap's vertical speed is
   *  still the drop, and a burst carrying it sinks into the snow. */
  private slopeCarrier(s: Snap): Vector3 {
    this.w.course.gradient(s.x, s.z, this.grad);
    return this.car.set(s.vx, this.grad.x * s.vx + this.grad.z * s.vz, -s.vz);
  }
}
