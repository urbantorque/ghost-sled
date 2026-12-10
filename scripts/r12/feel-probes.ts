// Round 12, milestone 0, the F0 lane: the feel lab's probes (notes/r12-f0.md item 1's last two lines, and item 5's
// input-to-speed): what a boost is worth from cruise, from a slow start and at the cap; what a fall costs; and the ticks
// from each input to its answer. Paired: the same mountain, seed and tick, one branch with the input and one without.
//
// The base: the middling pilot (labpilots.ts trickster 'mid') rides alone with no dash of its own (noSpend), and the
// lab notes the ticks where the sled is in each situation:
//   cruise  on the snow, not drifting, no dash, 24 to 34 m/s, from 5 s in
//   slow    on the snow, 6 to 14 m/s (the start, or a get-up)
//   cap     on the snow, no dash, 45 m/s or more
//   air     in the air for at least 3 ticks, and at least 20 more before it lands
// The branches:
//   boost   both branches get a full lantern at T; one presses the spirit key at T. The pilot rides on in both (closed
//           loop: its own steering on its own sled). Gain: metres ahead at T + 5 s, and the seconds the other branch
//           takes to reach that point. Also the first tick the pool pays after the press.
//   fall    both get their three get-ups at T, an empty lantern and the Guardian Wisp's ward spent for the stage, so
//           the hit is a fall and not a ward; one is hit at T (sim.wipeout, as a rock would). Cost: the seconds the
//           fallen branch takes to reach where the other is at T + 15 s. Only branches that fell count.
//   ward    the same with a full cell in both, so the hit is a ward (the lantern takes it). Only branches warded count.
//   steer   from T the hands are replaced (open loop, from the base's recorded input replayed to T): one branch steers
//           right as each device gives it (input.ts's InputController, driven by synthetic events in node), the other
//           holds straight. Ticks to full lock in the sim's steer, to the heading's first change, to 3 degrees, to
//           half a metre sideways.
//   pop     from T the action is held 30 ticks (and 70) and let go, straight: the ticks to the takeoff.
//   drift   from T the action is held at full lock (right; left if right never charges) until the drift begins, then
//           straight with the button held until it reaches tier 1 (or 2), then let go: the ticks to the pool's first
//           payment, whether the release popped, and the speed gained in the 6 ticks after it.
// Ticks are counted with the tick that reads the input as the first: an answer on that tick is 1, i.e. 17 ms.
//   npx tsx scripts/r12/feel-probes.ts --variants off,airBoost --probes boost,fall,ward,steer,pop,drift [--mountains ...]
//     [--seeds 2] [--samples 2]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { MOUNTAINS } from '../../src/sim/mountains';
import { STEER_CENTER, SPIRIT_BIT, packInput } from '../../src/sim/input';
import { LANTERN, Sim } from '../../src/sim/sim';
import { InputController, QUICK_KEY_RAMP } from '../../src/game/input';
import { OUT, POOL, WINDOW, feelOf, med, ride, rollOf, seedOf } from './feellib';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const argv = process.argv.slice(2);
const opt = (k: string, d: string): string => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const IDS = opt('mountains', MOUNTAINS.map((m) => m.id).join(',')).split(',');
const SEEDS = +opt('seeds', '2');
const SAMPLES = +opt('samples', '2');
const VARIANTS = opt('variants', 'off').split(',');
const PROBES = new Set(opt('probes', 'boost,fall,ward,steer,pop,drift').split(','));
const DIR = `${OUT}/probes`;
mkdirSync(DIR, { recursive: true });

// ---------------------------------------------------------------- the devices' steer, sample by sample (input.ts)

const key = (type: string, code: string): Event => Object.assign(new Event(type), { code, repeat: false, preventDefault() {} });
const W = 1280;
const H = 720;
function controller(pads?: () => Any[]): InputController {
  const win = Object.assign(new EventTarget(), { innerWidth: W, innerHeight: H });
  (globalThis as Any).window = win;
  return pads ? new InputController(new EventTarget() as unknown as HTMLElement, pads) : new InputController(new EventTarget() as unknown as HTMLElement);
}
/** The steer levels (0 to 8, centre 4) a device sends for 40 samples after its input, toward full right. */
function deviceLevels(device: string): number[] {
  let input: InputController;
  if (device === 'keys' || device === 'keysQuick') {
    input = controller();
    if (device === 'keysQuick') input.keyRamp = QUICK_KEY_RAMP;
    window.dispatchEvent(key('keydown', 'ArrowRight'));
  } else if (device === 'mouse' || device === 'mouseSens2') {
    input = controller();
    if (device === 'mouseSens2') input.sens = 2;
    // The pointer rests at the centre, then is moved at once to today's full-lock point (0.36 of the width out, past
    // the dead zone) or, with sens 2, to half as far.
    (input as Any).pointerMove({ pointerType: 'mouse', clientX: W / 2, clientY: H / 2, movementX: 1, movementY: 0 });
    input.sample();
    const reach = W * 0.36 * (device === 'mouseSens2' ? 0.5 : 1);
    (input as Any).pointerMove({ pointerType: 'mouse', clientX: W / 2 + reach + 1, clientY: H / 2, movementX: 9, movementY: 0 });
  } else if (device === 'touch') {
    input = controller();
    (input as Any).pointerDown({ pointerType: 'touch', pointerId: 7, clientX: 300, clientY: 500, button: 0 });
    input.sample();
    const range = Math.max(64, Math.min(W, H) * 0.24);
    (input as Any).pointerMove({ pointerType: 'touch', pointerId: 7, clientX: 300 + range + 1, clientY: 500 });
  } else if (device === 'padStick' || device === 'padDpad') {
    const btn = (p: boolean) => ({ pressed: p, value: p ? 1 : 0 });
    const pad = {
      connected: true,
      mapping: 'standard',
      axes: [device === 'padStick' ? 1 : 0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, (_, i) => btn(device === 'padDpad' && i === 15)),
    };
    input = controller(() => [pad]);
    window.dispatchEvent(new Event('gamepadconnected'));
  } else throw new Error(device);
  const out: number[] = [];
  for (let i = 0; i < 40; i++) out.push(input.sample().steer);
  input.dispose();
  return out;
}
const DEVICES = ['keys', 'keysQuick', 'mouse', 'mouseSens2', 'touch', 'padStick', 'padDpad'];

// ---------------------------------------------------------------- the base ride and replays from it

interface Base {
  bytes: number[];
  state: { speed: number; grounded: boolean; drifting: boolean; tumble: number; dash: number; airFor: number; landIn: number }[];
}
function baseRide(def: Any, seed: number, feel: Any): Base {
  const bytes: number[] = [];
  const state: Base['state'] = [];
  let airFor = 0;
  ride('mid', def, seed, {
    feel,
    noSpend: true,
    hook: (sim, b) => {
      const s = sim.s;
      airFor = s.grounded ? 0 : airFor + 1;
      state[sim.tick] = { speed: s.speed, grounded: s.grounded, drifting: s.drifting, tumble: s.tumble, dash: s.dash, airFor, landIn: -1 };
      bytes.push(b);
      return b;
    },
  });
  // Ticks to the landing, from each tick in the air.
  let next = -1;
  for (let t = state.length - 1; t >= 0; t--) {
    if (state[t].grounded) next = t;
    else state[t].landIn = next < 0 ? -1 : next - t;
  }
  return { bytes, state };
}

/** Ticks of the base in a situation, at least `gap` apart, spread over the run. */
function ticksOf(b: Base, sit: string, n: number): number[] {
  const ok = (t: number): boolean => {
    const q = b.state[t];
    if (!q || q.tumble > 0) return false;
    if (sit === 'cruise') return t >= 300 && q.grounded && !q.drifting && q.dash === 0 && q.speed >= 24 && q.speed <= 34;
    if (sit === 'slow') return q.grounded && q.dash === 0 && q.speed >= 6 && q.speed <= 14;
    if (sit === 'cap') return q.grounded && !q.drifting && q.dash === 0 && q.speed >= 45;
    if (sit === 'air') return !q.grounded && q.airFor >= 3 && q.landIn >= 20;
    return false;
  };
  const all: number[] = [];
  for (let t = 0; t < b.state.length - 1000; t++) if (ok(t)) all.push(t);
  if (!all.length) return [];
  const out: number[] = [];
  for (let k = 0; k < n; k++) {
    const want = all[Math.floor(((k + 0.5) / n) * all.length)];
    if (out.every((t) => Math.abs(t - want) >= 600)) out.push(want);
  }
  return out;
}

/** A fresh Sim with the ride's config, the base's input replayed to tick T. */
function simAt(def: Any, seed: number, feel: Any, bytes: readonly number[], T: number): Any {
  const cfg: Any = { seed: def.seed, chaos: rollOf(seed), sled: 0, charmPool: POOL, mech: { lines: true } };
  // (Round 12, f2: FEEL_WINDOW=1 branches on the window, as feellib.ts ride lays the base.)
  if (WINDOW) cfg.window = true;
  if (feel) cfg.feel = feel;
  const sim = new Sim(cfg) as Any;
  for (let t = 0; t < T; t++) sim.step(bytes[t]);
  return sim;
}

/** The step's index of the first pool payment at or after `from` (a fresh Sim, its applyBoost watched). */
function watchPay(sim: Any): { paid: number[] } {
  const w = { paid: [] as number[] };
  const own = sim.applyBoost.bind(sim);
  sim.applyBoost = () => {
    const p = sim.s.boostPool;
    own();
    if (sim.s.boostPool < p - 1e-9) w.paid.push(sim.tick);
  };
  return w;
}

// ---------------------------------------------------------------- the probes

function boostProbe(def: Any, seed: number, feel: Any, T: number): Any {
  const horizon = 300;
  const dist: number[][] = [[], []];
  const paid: number[] = [];
  for (const press of [true, false]) {
    const d = dist[press ? 0 : 1];
    ride('mid', def, seed, {
      feel,
      noSpend: true,
      maxSeconds: (T + 3 * horizon) / 60,
      paidTicks: press ? paid : undefined,
      hook: (sim, b) => {
        if (sim.tick === T) {
          sim.s.lantern = Math.max(sim.s.lantern, 100);
          if (press) return b | SPIRIT_BIT;
        }
        return b;
      },
      after: (sim) => {
        if (sim.tick > T) d[sim.tick - 1 - T] = sim.distance;
      },
    });
  }
  const [a, b] = dist;
  const metres = a[horizon - 1] - b[horizon - 1];
  const reach = b.findIndex((v) => v >= a[horizon - 1]);
  const seconds = reach < 0 ? NaN : (reach - (horizon - 1)) / 60;
  const first = paid.find((t) => t >= T);
  return { metres, seconds, payLatency: first === undefined ? -1 : first - T + 1 };
}

function fallProbe(def: Any, seed: number, feel: Any, T: number, ward = false): Any {
  const horizon = 900;
  const dist: number[][] = [[], []];
  let took = 'none';
  for (const fall of [true, false]) {
    const d = dist[fall ? 0 : 1];
    ride('mid', def, seed, {
      feel,
      noSpend: true,
      maxSeconds: (T + 2 * horizon) / 60,
      hook: (sim, b) => {
        if (sim.tick === T) {
          sim.s.getUps = 3;
          // (A fall: no cell to take the hit, and the Wisp's free ward spent; a ward: a full cell.)
          sim.s.lantern = ward ? Math.max(sim.s.lantern, LANTERN) : 0;
          if (!ward) sim.wispStage = sim.stageTicks.length;
          if (fall) {
            const w = sim.stats.wards;
            sim.wipeout('rock');
            took = sim.s.tumble > 0 ? 'fall' : sim.stats.wards > w ? 'ward' : 'none';
          }
        }
        return b;
      },
      after: (sim) => {
        if (sim.tick > T) d[sim.tick - 1 - T] = sim.distance;
      },
    });
  }
  const [a, b] = dist;
  const reach = a.findIndex((v) => v >= b[horizon - 1]);
  const counts = took === (ward ? 'ward' : 'fall');
  return { took, seconds: reach < 0 || !counts ? NaN : (reach - (horizon - 1)) / 60, metres: counts ? b[horizon - 1] - a[horizon - 1] : NaN };
}

function steerProbe(def: Any, seed: number, feel: Any, base: Base, T: number, levels: Record<string, number[]>): Any {
  const run = (lv: number[] | null) => {
    const sim = simAt(def, seed, feel, base.bytes, T);
    const out: { steer: number; heading: number; x: number; z: number; vh: number }[] = [];
    for (let k = 0; k < 40; k++) {
      sim.step(packInput(lv ? lv[k] : STEER_CENTER, false, false));
      const s = sim.s;
      out.push({ steer: s.steer, heading: s.heading, x: s.x, z: s.z, vh: s.velHeading });
    }
    return out;
  };
  const ctl = run(null);
  const res: Any = {};
  for (const [dev, lv] of Object.entries(levels)) {
    const o = run(lv);
    const first = (fn: (k: number) => boolean): number => {
      for (let k = 0; k < o.length; k++) if (fn(k)) return k + 1;
      return -1;
    };
    res[dev] = {
      level: first((k) => lv[k] === 8),
      lock: first((k) => o[k].steer >= 0.99),
      heading: first((k) => Math.abs(o[k].heading - ctl[k].heading) > 1e-4),
      deg3: first((k) => Math.abs(o[k].vh - ctl[k].vh) > (3 * Math.PI) / 180),
      metre: first((k) => Math.hypot(o[k].x - ctl[k].x, o[k].z - ctl[k].z) > 0.5),
    };
  }
  return res;
}

function popProbe(def: Any, seed: number, feel: Any, base: Base, T: number): Any {
  const res: Any = {};
  for (const hold of [30, 70]) {
    const sim = simAt(def, seed, feel, base.bytes, T);
    let took = -1;
    let early = false;
    for (let k = 0; k < hold + 30; k++) {
      sim.step(packInput(STEER_CENTER, k < hold, false));
      for (const e of sim.events as Any[])
        if (e.type === 'takeoff') {
          if (k < hold) early = true;
          else if (took < 0) took = k - hold + 1;
        }
      if (!sim.s.grounded && k < hold) early = true;
    }
    res[`hold${hold}`] = early ? 'left the snow first' : took;
  }
  return res;
}

function driftProbe(def: Any, seed: number, feel: Any, base: Base, T: number): Any {
  const res: Any = {};
  for (const [tier, dir] of [[1, 1], [2, 1], [1, -1], [2, -1]]) {
    if (res[`tier${tier}`]) continue;
    const sim = simAt(def, seed, feel, base.bytes, T);
    const w = watchPay(sim);
    let rel = -1;
    let popped = false;
    let speedAt = 0;
    let v6 = NaN;
    for (let k = 0; k < 400; k++) {
      const held = rel < 0;
      // Into the drift at full lock, then the steer let back to straight with the button held (the drift's own yaw
      // carries it: sim.ts yawInput), so it stays on the snow long enough to charge.
      const lock = held && !sim.s.drifting ? STEER_CENTER + 4 * dir : STEER_CENTER;
      sim.step(packInput(lock, held, false));
      if (!sim.s.grounded && held) break;
      if (held && sim.s.drifting && sim.s.driftTier >= tier) {
        rel = sim.tick;
        speedAt = sim.s.speed;
        continue;
      }
      if (rel >= 0) {
        for (const e of sim.events as Any[]) if (e.type === 'takeoff' && sim.tick === rel + 1) popped = true;
        if (sim.tick === rel + 6) v6 = sim.s.speed - speedAt;
        if (sim.tick > rel + 200) break;
      }
    }
    if (rel < 0) {
      res[`tier${tier}`] ??= null;
      continue;
    }
    const first = w.paid.find((t) => t >= rel);
    res[`tier${tier}`] = { pay: first === undefined ? -1 : first - rel + 1, popped, v6 };
  }
  return res;
}

// ---------------------------------------------------------------- the sweep

const levels: Record<string, number[]> = {};
for (const d of DEVICES) levels[d] = deviceLevels(d);
console.log('device levels (first 14 samples):');
for (const d of DEVICES) console.log(`  ${d.padEnd(11)} ${levels[d].slice(0, 14).map((v) => v - STEER_CENTER).join(' ')}`);

for (const v of VARIANTS) {
  const feel = feelOf(v);
  const t0 = performance.now();
  const rows: Any[] = [];
  for (const id of IDS) {
    const def = MOUNTAINS.find((m) => m.id === id);
    if (!def) throw new Error(`no mountain ${id}`);
    for (let i = 0; i < SEEDS; i++) {
      const seed = seedOf(i);
      const base = baseRide(def, seed, feel);
      // (A replay of the base's input to a tick lands where the base was: the probes' open-loop branches start true.)
      const check = ticksOf(base, 'cruise', 1)[0];
      if (check !== undefined) {
        const s = simAt(def, seed, feel, base.bytes, check).s;
        if (Math.abs(s.speed - base.state[check].speed) > 1e-9) throw new Error(`replay drifted at ${id} ${seed} ${check}`);
      }
      for (const sit of ['cruise', 'slow', 'cap', 'air']) {
        for (const T of ticksOf(base, sit, SAMPLES)) {
          const row: Any = { id, seed, sit, T, speed: base.state[T].speed };
          if (PROBES.has('boost')) row.boost = boostProbe(def, seed, feel, T);
          if (PROBES.has('fall') && (sit === 'cruise' || sit === 'cap')) row.fall = fallProbe(def, seed, feel, T);
          if (PROBES.has('ward') && (sit === 'cruise' || sit === 'cap')) row.ward = fallProbe(def, seed, feel, T, true);
          if (PROBES.has('steer') && (sit === 'cruise' || sit === 'cap')) row.steer = steerProbe(def, seed, feel, base, T, levels);
          if (PROBES.has('pop') && sit === 'cruise') row.pop = popProbe(def, seed, feel, base, T);
          if (PROBES.has('drift') && (sit === 'cruise' || sit === 'cap')) row.drift = driftProbe(def, seed, feel, base, T);
          rows.push(row);
        }
      }
    }
  }
  const secs = (performance.now() - t0) / 1000;
  // (A run of some probes over a variant already probed adds its fields to the rows already there, matched by
  // mountain, seed, situation and tick: one file a variant, whichever probes ran last.)
  const file = `${DIR}/${v}.json`;
  let keep: Any[] = [];
  if (existsSync(file)) {
    const old = JSON.parse(readFileSync(file, 'utf8'));
    const key = (r: Any) => `${r.id} ${r.seed} ${r.sit} ${r.T}`;
    const mine = new Map(rows.map((r) => [key(r), r]));
    for (const r of old.rows) {
      const m = mine.get(key(r));
      if (m) Object.assign(m, { ...r, ...m });
      else keep.push(r);
    }
    if (!Object.keys(levels).length) Object.assign(levels, old.levels ?? {});
  }
  keep = keep.filter((r) => !rows.some((m) => m.id === r.id && m.seed === r.seed && m.sit === r.sit && m.T === r.T));
  writeFileSync(file, JSON.stringify({ variant: v, feel, ids: IDS, seeds: SEEDS, samples: SAMPLES, levels, rows: [...rows, ...keep], secs }));
  // A summary on the console.
  const by = (sit: string, fn: (r: Any) => number) => med(rows.filter((r) => r.sit === sit).map(fn).filter((x) => Number.isFinite(x)));
  const n = (sit: string) => rows.filter((r) => r.sit === sit).length;
  console.log(`\n${v}: ${rows.length} ticks in ${secs.toFixed(0)} s`);
  if (PROBES.has('boost'))
    for (const sit of ['cruise', 'slow', 'cap', 'air'])
      console.log(`  boost ${sit.padEnd(6)} n=${n(sit)}  ${by(sit, (r) => r.boost.seconds).toFixed(2)} s  ${by(sit, (r) => r.boost.metres).toFixed(1)} m  pays on tick ${by(sit, (r) => r.boost.payLatency)}`);
  for (const k of ['fall', 'ward'])
    if (PROBES.has(k))
      for (const sit of ['cruise', 'cap']) {
        const took = rows.filter((r) => r.sit === sit && r[k]).map((r) => r[k].took);
        console.log(`  ${k}  ${sit.padEnd(6)} ${by(sit, (r) => r[k].seconds).toFixed(2)} s (${took.filter((x) => x === k).length} of ${took.length} were a ${k})`);
      }
  if (PROBES.has('steer'))
    for (const d of DEVICES) {
      const cr = (k: string) => by('cruise', (r) => r.steer[d][k]);
      const cp = (k: string) => by('cap', (r) => r.steer[d][k]);
      console.log(`  steer ${d.padEnd(11)} cruise level ${cr('level')} lock ${cr('lock')} heading ${cr('heading')} 3deg ${cr('deg3')} 0.5m ${cr('metre')} | cap 3deg ${cp('deg3')} 0.5m ${cp('metre')}`);
    }
  if (PROBES.has('pop'))
    console.log(`  pop   hold30 ${JSON.stringify(rows.filter((r) => r.pop).map((r) => r.pop.hold30))} hold70 ${JSON.stringify(rows.filter((r) => r.pop).map((r) => r.pop.hold70))}`);
  if (PROBES.has('drift'))
    for (const tier of [1, 2]) {
      const ds = rows.filter((r) => r.drift && r.drift[`tier${tier}`]).map((r) => r.drift[`tier${tier}`]);
      console.log(`  drift tier${tier} n=${ds.length} pays on tick ${med(ds.map((d: Any) => d.pay).filter((x: number) => x > 0))} (never ${ds.filter((d: Any) => d.pay < 0).length}) popped ${ds.filter((d: Any) => d.popped).length} speed +6 ticks ${med(ds.map((d: Any) => d.v6)).toFixed(2)}`);
    }
}
