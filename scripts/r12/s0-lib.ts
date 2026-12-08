// Round 12, milestone 0, the s0 lane (notes/r12-s0.md): the set pieces' odds. What a ride and a replay are watched for,
// shared by s0-odds.ts (the lab's pilots and the bot) and s0-pool.ts (the pools' records). Node only: nothing in the game
// imports it, and it changes nothing in src. It reads the sim after each step, as r11-course0-pool.ts did.
//
// For each set piece a rider meets: met (its 'start'), won or lost (or undecided: the run ended in it), and how close a
// loss came in the piece's own measure ("2 of 3 rings", a race lost by 0.4 s, a slide held 80% of the way), as `close`,
// a share from 0 to 1 (1 is the win), with the measure itself in `label` and the figure in `amount`:
//   rings, gates, beam, steps, shatter, peal, stacks, washing, awnings, chain, kindle   counted: the best count reached
//                    of what wins (gates and the beam's marks: every one threaded, so the count of those threaded; a
//                    steps row and the awnings' row: the longest row)
//   slide            one long slide: the longest drift held on the glass over the ticks asked; a slide each way: the ways
//                    done, with the longest part of the one not done
//   follow, glaze    metres in the wake, ticks on the glaze, over what is asked
//   carry            the share of the carry's length ridden before the flame went out (or 0.95 if it guttered on the line)
//   race (sprint)    seconds behind the machine at the far station (amount, + is behind), close = 1 - that over 3 s
//   race (chase)     the cars caught of the cars, and seconds behind the first car not caught when it came home
//   collapse         the share of the span (or of the way to the keystone) ridden before the fall caught the sled
//   surge            the takeoff speed over the speed asked, and the landing past the far line (metres short)
//   flourish         half turns and flips landed over what is asked, and the landing (clean, perfect or not)
//   split            seconds over the split (amount), close = 1 - that over 3 s
//   soar             the air over the air asked, the landing past the far line, or the stomp
// Gablefall's street (notes/r12-s0.md section 4): every tick in a street place it notes whether the sled is on the roofs
// (r9-courselib.ts MECHANICS.gablefall: over ground 1.5 m or more above the street's level, on it or in the air over it),
// on the street's level (grounded, under 1 m over it, sim.ts STREET_LEVEL) or neither; a drop is roofs then the street,
// and its time back up is until the roofs again. And for every ride the longest stretch with nothing good scored
// (r12-timeline.ts's GOOD set), where it was and how fast.
import { type MomentPlay, fallZ, machineZ } from '../../src/sim/moments';
import { LANTERN, LANTERN_MAX } from '../../src/sim/sim';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** What a set piece came to for one rider. */
export interface PieceRec {
  index: number;
  key: string;
  verb: string;
  variant: string;
  met: boolean;
  outcome: 'won' | 'lost' | 'none';
  n: number;
  of: number;
  close: number;
  amount: number;
  label: string;
  /** What part credit would pay by the proposal (lantern units): see partCredit. */
  part: number;
  /** The sled's speed as it came onto the piece, and the stage it is in. */
  v0: number;
  stage: number;
  /** The tick the card would come up (director.ts marqueeStep), the piece's start and its decision. */
  card: number;
  start: number;
  decide: number;
  /** In a fall at the decision, or fell inside it. */
  fell: boolean;
  /** The lantern's room before the decision (units; a win lights LANTERN of it), and what it gained on that tick. */
  room: number;
  gain: number;
  /** Each miss as the sim said it: its mark (mo.at, counted from 1 where the verb counts marks) and where the sled was (m). */
  misses: { at: number; z: number }[];
}

export interface StreetRec {
  /** Seconds in a street place on the roofs, on the street's level, and neither (in the air low, a drift's side). */
  roofS: number;
  streetS: number;
  otherS: number;
  /** Each drop to the street: where (m), in which place, and seconds until on the roofs again (-1: never). */
  drops: { z: number; place: string; back: number; backZ: number; speed: number }[];
  /** Seconds on the street's level in each set piece's extent, and outside them. */
  streetIn: Record<string, number>;
}

export interface QuietRec {
  /** The longest stretch with nothing good scored: seconds, where it began and ended (m), its mean speed. */
  s: number;
  z0: number;
  z1: number;
  v: number;
  /** Stretches over 5 s. */
  over5: number;
}

const GOOD = new Set(['style', 'light', 'skyGate', 'comboBank', 'dash', 'lantern', 'grind']);

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

/** The tick a sprint's machine reaches its far station (ticks after the rider reached z0). */
function machineHome(p: MomentPlay): number {
  for (let t = 0; t < 60 * 120; t++) if (machineZ(p, t) >= p.z1 - 1e-6) return t;
  return Infinity;
}

/** Part credit by the proposal (notes/r12-s0.md section 5): a loss pays a share of a lantern by how close it came, in
 *  steps of a quarter: a third of the way or more a quarter, two thirds or more a half; a race or a split lost by under
 *  a second a half, under two a quarter. Never on a fall. What a win pays is a whole lantern, as today. */
export function partCredit(r: PieceRec): number {
  if (r.outcome === 'won') return LANTERN;
  if (r.outcome !== 'lost' || r.fell) return 0;
  if (r.verb === 'race:sprint' || r.verb === 'split') return r.amount < 1 ? LANTERN / 2 : r.amount < 2 ? LANTERN / 4 : 0;
  return r.close >= 2 / 3 ? LANTERN / 2 : r.close >= 1 / 3 ? LANTERN / 4 : 0;
}

/** Watches one sim from its first step: call after() after every step. */
export class Watcher {
  readonly pieces: PieceRec[];
  readonly street: StreetRec | null;
  readonly quiet: QuietRec = { s: 0, z0: 0, z1: 0, v: 0, over5: 0 };
  private readonly sim: Any;
  private readonly plays: readonly MomentPlay[];
  private best: number[] = [];
  private gatesThreaded: number[] = [];
  private maxHeld: number[] = [];
  private fell: boolean[] = [];
  private landing: (Any | null)[] = [];
  private home: number[] = [];
  private arrive: number[] = [];
  private lastGood = 0;
  private lastGoodZ = 0;
  private vSum = 0;
  private vN = 0;
  private place: { key: string; z0: number; z1: number }[] = [];
  private state: 'roof' | 'street' | 'other' | '' = '';
  private dropAt: { z: number; place: string; tick: number; speed: number } | null = null;

  constructor(sim: Any, gable: boolean) {
    this.sim = sim;
    this.plays = sim.plays;
    this.pieces = this.plays.map((p) => ({ index: p.index, key: p.key, verb: p.style ? `${p.verb}:${p.style}` : p.verb, variant: p.variantKey, met: false, outcome: 'none', n: 0, of: 0, close: 0, amount: 0, label: '', part: 0, v0: 0, stage: p.stage, card: -1, start: -1, decide: -1, fell: false, room: 0, gain: 0, misses: [] }));
    this.street = gable ? { roofS: 0, streetS: 0, otherS: 0, drops: [], streetIn: {} } : null;
    this.place = this.plays.map((p) => ({ key: p.key, z0: p.z0, z1: p.z1 }));
  }

  after(): void {
    const sim = this.sim;
    const s = sim.s;
    const mo = sim.mo;
    // The cards (as the director raises them: z0 less 2.2 s of speed, at least 20 m).
    for (const r of this.pieces) if (r.card < 0 && sim.distance >= this.plays[r.index].z0 - Math.max(20, s.speed * 2.2)) r.card = sim.tick;
    for (const e of sim.events as Any[]) {
      if (GOOD.has(e.type) || (e.type === 'land' && (e.quality === 'perfect' || e.quality === 'clean')) || (e.type === 'moment' && (e.phase === 'won' || e.phase === 'step'))) this.good();
      if (e.type === 'moment') this.moment(e);
      // (A piece decided by a landing ends in the step that landed: the piece is the one active before it.)
      else if (e.type === 'land' && !e.late && (this.prevActive >= 0 || mo.active >= 0)) this.landing[this.prevActive >= 0 ? this.prevActive : mo.active] = e;
      else if ((e.type === 'tumble' && e.phase === 'start') || e.type === 'ward') {
        const a = this.prevActive >= 0 ? this.prevActive : mo.active;
        if (a >= 0) this.fell[a] = true;
      }
    }
    if (mo.active >= 0) this.track(this.plays[mo.active]);
    // A sprint lost at the machine's arrival: the rider's own arrival, after.
    for (let i = 0; i < this.plays.length; i++) {
      const p = this.plays[i];
      if (this.arrive[i] === -1 && s.z >= p.z1) this.arrive[i] = sim.tick;
    }
    this.vSum += s.speed;
    this.vN++;
    const gap = sim.tick - this.lastGood;
    if (gap > this.quiet.s * 60 && !sim.finished) {
      this.quiet.s = gap / 60;
      this.quiet.z0 = this.lastGoodZ;
      this.quiet.z1 = s.z;
      this.quiet.v = this.vSum / Math.max(1, this.vN);
    }
    if (this.street) this.streetStep();
    this.prevActive = mo.active;
    this.prevLantern = s.lantern;
  }

  private prevActive = -1;
  private prevLantern = 0;
  private heldWay: [number, number][] = [];

  private good(): void {
    const sim = this.sim;
    if (sim.tick - this.lastGood > 300) this.quiet.over5++;
    this.lastGood = sim.tick;
    this.lastGoodZ = sim.s.z;
    this.vSum = 0;
    this.vN = 0;
  }

  private moment(e: Any): void {
    const sim = this.sim;
    const r = this.pieces[e.index];
    const p = this.plays[e.index];
    if (e.phase === 'start') {
      r.met = true;
      r.start = sim.tick;
      r.v0 = sim.s.speed;
      this.best[e.index] = 0;
      this.gatesThreaded[e.index] = 0;
      this.maxHeld[e.index] = 0;
      this.fell[e.index] = false;
      if (p.verb === 'race' && p.style !== 'chase') this.home[e.index] = machineHome(p);
      return;
    }
    if (e.phase === 'miss') {
      r.misses.push({ at: sim.mo.at, z: Math.round(sim.s.z) });
      return;
    }
    if (e.phase === 'step') {
      this.best[e.index] = Math.max(this.best[e.index] ?? 0, e.n);
      if (p.verb === 'gates' || p.verb === 'beam') this.gatesThreaded[e.index]++;
      return;
    }
    if (e.phase !== 'won' && e.phase !== 'lost') return;
    r.outcome = e.phase;
    r.n = e.n;
    r.of = e.of;
    r.decide = sim.tick;
    r.fell = this.fell[e.index] || sim.s.tumble > 0;
    r.room = LANTERN_MAX - this.prevLantern;
    r.gain = sim.s.lantern - this.prevLantern;
    this.measure(r, p);
    r.part = partCredit(r);
  }

  /** Per-verb trackers while a piece is active. */
  private track(p: MomentPlay): void {
    const sim = this.sim;
    const mo = sim.mo;
    const i = p.index;
    switch (p.verb) {
      case 'slide': {
        // (One drift on the glass: mo.n is its ticks, mo.aux its way; a slide each way: the ways done in mo.mask.)
        this.maxHeld[i] = Math.max(this.maxHeld[i] ?? 0, mo.n);
        const w = (this.heldWay[i] ??= [0, 0]);
        if (mo.n > 0) w[mo.aux > 0 ? 0 : 1] = Math.max(w[mo.aux > 0 ? 0 : 1], mo.n);
        break;
      }
      case 'glaze':
        this.maxHeld[i] = Math.max(this.maxHeld[i] ?? 0, p.row ? mo.aux : mo.at);
        break;
      case 'collapse': {
        const ticks = sim.tick - mo.t0;
        const gap = p.from === 1 ? fallZ(p, ticks, mo.pace) - sim.s.z : sim.s.z - fallZ(p, ticks, mo.pace);
        this.maxHeld[i] = this.maxHeld[i] === 0 ? gap : Math.min(this.maxHeld[i] ?? gap, gap);
        break;
      }
    }
  }

  /** How close it came, in the piece's own measure. */
  private measure(r: PieceRec, p: MomentPlay): void {
    const sim = this.sim;
    const mo = sim.mo;
    const s = sim.s;
    const won = r.outcome === 'won';
    const i = p.index;
    const count = (got: number, of: number, what: string): void => {
      r.close = won ? 1 : clamp01(got / Math.max(1, of));
      r.amount = got;
      r.label = `${got} of ${of} ${what}`;
    };
    switch (p.verb) {
      case 'rings':
        count(mo.n, p.rings.length, 'rings');
        break;
      case 'gates':
        count(this.gatesThreaded[i], p.gates.length, 'gates');
        break;
      case 'beam':
        count(this.gatesThreaded[i], p.gates.length, 'marks');
        break;
      case 'steps':
      case 'awnings':
      case 'chain':
        count(Math.min(p.need, Math.max(this.best[i] ?? 0, mo.n)), p.need, p.verb === 'steps' ? 'stomps' : p.verb === 'awnings' ? 'awnings' : 'roofs');
        break;
      case 'shatter':
        count(mo.n, p.targets.length, 'bells');
        break;
      case 'peal':
        count(mo.n, p.need, 'bells');
        break;
      case 'stacks':
        count(mo.n, p.need, 'gaps');
        break;
      case 'washing':
        count(mo.n, p.need, 'lines');
        break;
      case 'kindle':
        count(Math.min(p.need, mo.n), p.need, 'lamps');
        break;
      case 'slide':
        if (p.both) {
          const ways = (mo.mask & 1 ? 1 : 0) + (mo.mask & 2 ? 1 : 0);
          // (The longest part of a way not done: mask bit 1 is a slide to the right, mo.aux > 0.)
          const w = this.heldWay[i] ?? [0, 0];
          const undone = !(mo.mask & 1) && !(mo.mask & 2) ? Math.max(w[0], w[1]) : !(mo.mask & 1) ? w[0] : w[1];
          const part = ways < 2 ? Math.min(1, undone / p.each) : 0;
          r.close = won ? 1 : clamp01((ways + (ways < 2 ? Math.min(part, 0.99) : 0)) / 2);
          r.amount = ways;
          r.label = `${ways} of 2 ways`;
        } else {
          const held = Math.min(p.need, this.maxHeld[i] ?? 0);
          r.close = won ? 1 : clamp01(held / p.need);
          r.amount = held / 60;
          r.label = `held ${Math.round((100 * held) / p.need)}%`;
        }
        break;
      case 'follow':
        r.close = won ? 1 : clamp01(mo.pace / p.need);
        r.amount = mo.pace;
        r.label = `${Math.round((100 * mo.pace) / p.need)}% in the wake`;
        break;
      case 'glaze': {
        const held = Math.min(p.need, this.maxHeld[i] ?? 0);
        r.close = won ? 1 : clamp01(held / p.need);
        r.amount = held / 60;
        r.label = `held ${Math.round((100 * held) / p.need)}%`;
        break;
      }
      case 'carry': {
        const share = clamp01((s.z - p.z0) / (p.z1 - p.z0));
        r.close = won ? 1 : s.z >= p.z1 - 1 ? 0.95 : share;
        r.amount = share;
        r.label = won ? 'lit' : s.z >= p.z1 - 1 ? 'guttering at the line' : `out ${Math.round(100 * share)}% of the way`;
        break;
      }
      case 'race':
        if (p.style === 'chase') {
          const ticks = sim.tick - mo.t0;
          let behind = 0;
          for (let c = 0; c < p.cars.length; c++) {
            if (mo.mask & (1 << c)) continue;
            behind = (machineZ(p, ticks, c) - s.z) / Math.max(5, s.speed);
            break;
          }
          r.amount = won ? 0 : behind;
          r.close = won ? 1 : clamp01((mo.n + clamp01(1 - behind / 3)) / (p.cars.length + 1));
          r.label = won ? `${mo.n} of ${p.cars.length} cars` : `${mo.n} of ${p.cars.length} cars, ${behind.toFixed(1)} s behind`;
        } else {
          // Seconds behind (or ahead of) the machine at the far station: settled once both are home (amount set later).
          r.amount = won ? -((this.home[i] - (sim.tick - mo.t0)) / 60) : 0;
          if (!won) this.arrive[i] = s.z >= p.z1 ? sim.tick : -1;
          r.close = won ? 1 : 0;
          r.label = won ? `${(-r.amount).toFixed(1)} s ahead` : 'behind';
        }
        break;
      case 'split': {
        const over = (sim.tick - mo.t0 - p.need) / 60;
        const scraped = p.row && s.z < p.z1;
        r.amount = scraped ? 99 : over;
        r.close = won ? 1 : scraped ? clamp01((s.z - p.z0) / (p.z1 - p.z0)) * 0.5 : clamp01(1 - over / 3);
        r.label = won ? `${(-over).toFixed(1)} s inside` : scraped ? 'scraped the lip' : `${over.toFixed(1)} s over`;
        break;
      }
      case 'collapse': {
        const to = p.from === 1 ? p.keystone : p.z1;
        const share = clamp01((s.z - p.z0) / (to - p.z0));
        r.close = won ? 1 : share;
        r.amount = won ? (this.maxHeld[i] ?? 0) : share;
        r.label = won ? `the fall ${(this.maxHeld[i] ?? 0).toFixed(1)} m at its closest` : `caught ${Math.round(100 * share)}% across`;
        break;
      }
      case 'surge': {
        const v = mo.pace;
        const short = p.far - s.z;
        if (won) {
          r.close = 1;
          r.label = `off at ${v.toFixed(1)} of ${p.speed}`;
        } else if (v < p.speed) {
          r.close = clamp01(v / p.speed) * 0.9;
          r.label = v > 0 ? `off at ${v.toFixed(1)} of ${p.speed} m/s` : 'never off the lip';
        } else if (this.fell[i] || s.tumble > 0) {
          r.close = 0.5;
          r.label = 'fast enough, fell';
        } else {
          r.close = clamp01(1 - short / 40);
          r.label = `fast enough, ${short.toFixed(0)} m short`;
        }
        r.amount = v;
        break;
      }
      case 'flourish': {
        const l = this.landing[i];
        const half = l ? l.halfTurns : 0;
        const flips = l ? l.flips : 0;
        const want = p.half + p.flips;
        const got = Math.min(half, p.half) + Math.min(flips, p.flips);
        const ok = l && (l.quality === 'clean' || l.quality === 'perfect');
        r.close = won ? 1 : clamp01((got / Math.max(1, want)) * (ok ? 1 : 0.6));
        r.amount = got;
        r.label = won ? 'landed' : l ? `${half / 2} spins, ${flips} flips, ${l.quality}` : 'no landing';
        break;
      }
      case 'soar': {
        const l = this.landing[i];
        if (won) {
          r.close = 1;
          r.label = 'won';
        } else if (!l) {
          r.close = 0;
          r.label = 'never flew it';
        } else if (p.need > 0) {
          r.close = clamp01((l.airtime * 60) / p.need) * (l.quality === 'sketchy' ? 0.6 : 1);
          r.label = `${l.airtime.toFixed(1)} s of ${(p.need / 60).toFixed(0)} in the air`;
        } else if (p.row) {
          r.close = l.airtime >= 4 ? 0.67 : clamp01(l.airtime / 4) * 0.6;
          r.label = `${l.airtime.toFixed(1)} s, ${l.quality}`;
        } else {
          const short = p.far - s.z;
          r.close = clamp01(1 - short / 60) * (l.quality === 'sketchy' ? 0.6 : 1);
          r.label = `${short.toFixed(0)} m short, ${l.quality}`;
        }
        r.amount = l ? l.airtime : 0;
        break;
      }
      default:
        r.close = won ? 1 : 0;
        r.label = won ? 'won' : 'lost';
    }
  }

  /** Called once the ride is over: settles each sprint lost by the machine's arrival. */
  finish(): void {
    for (let i = 0; i < this.plays.length; i++) {
      const p = this.plays[i];
      const r = this.pieces[i];
      if (p.verb !== 'race' || p.style === 'chase' || r.outcome !== 'lost') continue;
      const at = this.arrive[i];
      const behind = at > 0 ? (at - r.start - this.home[i]) / 60 : 99;
      r.amount = behind;
      r.close = clamp01(1 - behind / 3);
      r.label = at > 0 ? `${behind.toFixed(1)} s behind` : 'never home';
      r.part = partCredit(r);
    }
  }

  private streetStep(): void {
    const sim = this.sim;
    const s = sim.s;
    const c = sim.course;
    const st = this.street!;
    if (s.tumble > 0 || sim.finished || c.streetAt(s.z) === null) return;
    const gy = c.ground(s.x, s.z);
    const base = c.baseY(s.z);
    const roof = gy - base >= 1.5 && s.y >= gy - 0.05;
    const street = s.grounded && s.y - base < 1;
    const now: 'roof' | 'street' | 'other' = roof ? 'roof' : street ? 'street' : 'other';
    if (now === 'roof') st.roofS += 1 / 60;
    else if (now === 'street') st.streetS += 1 / 60;
    else st.otherS += 1 / 60;
    if (now === 'street') {
      const pl = this.place.find((q) => s.z >= q.z0 && s.z < q.z1);
      const k = pl ? pl.key : 'between';
      st.streetIn[k] = (st.streetIn[k] ?? 0) + 1 / 60;
    }
    if (now === 'street' && this.state !== 'street' && this.dropAt === null && this.wasRoof) {
      const pl = this.place.find((q) => s.z >= q.z0 && s.z < q.z1);
      this.dropAt = { z: s.z, place: pl ? pl.key : 'between', tick: sim.tick, speed: s.speed };
    }
    if (now === 'roof') {
      this.wasRoof = true;
      if (this.dropAt) {
        st.drops.push({ z: Math.round(this.dropAt.z), place: this.dropAt.place, back: (sim.tick - this.dropAt.tick) / 60, backZ: Math.round(s.z), speed: this.dropAt.speed });
        this.dropAt = null;
      }
    }
    if (now !== 'other') this.state = now;
  }

  private wasRoof = false;

  /** At the ride's end: a drop never climbed back from. */
  closeStreet(): void {
    if (this.street && this.dropAt) {
      this.street.drops.push({ z: Math.round(this.dropAt.z), place: this.dropAt.place, back: -1, backZ: -1, speed: this.dropAt.speed });
      this.dropAt = null;
    }
  }
}
