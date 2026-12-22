import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ChaosEvent, Mood } from '../src/sim/chaos';
import { FEEL_NAMES, type FeelConfig, WINDOW_FEEL } from '../src/sim/feel';
import { InputRecorder, packInput } from '../src/sim/input';
import { MOUNTAINS } from '../src/sim/mountains';
import { type RunRecord, recordFromString, replayRecord } from '../src/sim/replay';
import { MAX_SPEED, Sim, type SimConfig, TUMBLE_TICKS } from '../src/sim/sim';
import { Bot } from '../src/bot/bot';
import { FEEL_ALL, feelSave, feelStorage, feelSwitches, feelTagText } from '../src/game/feeldev';
import { useFixture } from '../src/game/devsave';
import { InputController, QUICK_KEY_RAMP } from '../src/game/input';
import { SAVE_KEY, SaveStore } from '../src/game/save';
import { CHARM } from '../src/sim/charms';
import { STEER_CENTER } from '../src/sim/input';

// Round 12, milestone 0 (notes/r12-f0.md): the feel lab's handling candidates live behind SimConfig.feel, off by default,
// and the dev server's feel build turns them on (src/game/feeldev.ts). With every candidate off the sim must be round
// 11's to the statement: tests/five.test.ts and tests/r11open.test.ts hold with the field absent, and here a config that
// names none, or names every one false, replays every kind of record to its own hash.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

// (Round 12, p1: F3 made the bundled pools again on the window, so the round 10 records this file has always replayed
// are read from round 11's pools, kept byte for byte in tests/fixtures/pools-r11; the bundled window records are
// replayed beside them below.)
const poolOf = (id: string): { record: string }[] => (JSON.parse(readFileSync(join(process.cwd(), 'tests', 'fixtures', 'pools-r11', `${id}.json`), 'utf8')) as { ghosts: { record: string }[] }).ghosts;
// (22 December 2026, DECISIONS 504: the bundled pools ride the core ride now, whose feel is its own; F3's are the fixtures.)
const bundledOf = (id: string): { record: string }[] => (JSON.parse(readFileSync(join(process.cwd(), 'tests', 'fixtures', 'pools-r12', `${id}.json`), 'utf8')) as { ghosts: { record: string }[] }).ghosts;
const OFF: FeelConfig = Object.fromEntries(FEEL_NAMES.map((n) => [n, false]));
const roll = (k: number) => ({ mood: Mood.None, event: ChaosEvent.None, seed: (0x1234 + k * 2654435761) >>> 0 });

/** The bot's ride, recorded as the game records a run (Run.tick's order), with its hash and what it did. */
function botRun(cfg: SimConfig, skill: number, k: number, ticks = 60 * 70): { rec: RunRecord; hash: number; sim: Any } {
  const sim = new Sim(cfg) as Any;
  const bot = new Bot(sim, { skill, seed: (cfg.seed ^ Math.round(skill * 1000) ^ (k * 7919)) >>> 0, sled: cfg.sled, name: 'Lab', style: 'racer', charmPool: cfg.charmPool ?? 0 } as Any) as Any;
  const r = new InputRecorder();
  while (sim.tick < ticks && !sim.s.crashed && !sim.finished) {
    const b = bot.input();
    r.push(b);
    sim.step(b);
    bot.observe();
  }
  const rec: RunRecord = { seed: cfg.seed, chaos: cfg.chaos, sled: cfg.sled, ...(cfg.charmPool !== undefined ? { charmPool: cfg.charmPool } : {}), ...(cfg.mech ? { mech: cfg.mech } : {}), inputs: r.encode(), ticks: r.tickCount, score: sim.score, distance: sim.distance, name: 'Lab' };
  return { rec, hash: sim.hash(), sim };
}

describe('with every candidate off, a record rides as it always did', () => {
  for (const m of MOUNTAINS) {
    it(`${m.id}: bundled records replay to the same hash with feel absent, naming none, and naming every one false`, () => {
      const pool = poolOf(m.id);
      for (const i of [0, 1]) {
        const rec = recordFromString(pool[i].record);
        const want = replayRecord(rec).hash();
        expect(replayRecord({ ...rec, feel: {} }).hash(), `${m.id} ${i} {}`).toBe(want);
        expect(replayRecord({ ...rec, feel: OFF }).hash(), `${m.id} ${i} off`).toBe(want);
      }
    }, 60_000);

    it(`${m.id}: bundled window records (F3) replay to the same hash with feel absent and with the window's own; naming none, and every one false, while the window names none`, () => {
      const pool = bundledOf(m.id);
      for (const i of [0, 1]) {
        const rec = recordFromString(pool[i].record);
        expect(rec.window, `${m.id} ${i}`).toBe(true);
        const want = replayRecord(rec).hash();
        expect(replayRecord({ ...rec, feel: WINDOW_FEEL }).hash(), `${m.id} ${i} window`).toBe(want);
        // (The owner kept today's handling, DECISIONS 493: WINDOW_FEEL names none, so a config naming none is the window's.)
        expect(replayRecord({ ...rec, feel: {} }).hash(), `${m.id} ${i} {}`).toBe(want);
        expect(replayRecord({ ...rec, feel: OFF }).hash(), `${m.id} ${i} off`).toBe(want);
      }
    }, 60_000);
  }

  it("a round 11 record (the gift and the lamplit lines, bit 28 and 29) replays to its own hash with every candidate off", () => {
    for (const m of [MOUNTAINS[0], MOUNTAINS[5]]) {
      const live = botRun({ seed: m.seed, chaos: roll(3), sled: 0, mech: { lines: true } }, 0.6, 3);
      expect(replayRecord(live.rec).hash(), m.id).toBe(live.hash);
      expect(replayRecord({ ...live.rec, feel: OFF }).hash(), m.id).toBe(live.hash);
    }
  }, 60_000);

  it('a Sim given feel: {} is the Sim given none (fe null)', () => {
    expect((new Sim({ seed: MOUNTAINS[0].seed, chaos: roll(1), sled: 0, feel: {} }) as Any).fe).toBeNull();
    expect((new Sim({ seed: MOUNTAINS[0].seed, chaos: roll(1), sled: 0, feel: OFF }) as Any).fe).toBeNull();
    expect((new Sim({ seed: MOUNTAINS[0].seed, chaos: roll(1), sled: 0 }) as Any).fe).toBeNull();
  });
});

/** A scripted rider that uses every verb on a 6 s cycle (a drift each way, a long tuck, a tap, a dash every 10 s) and
 *  steers for the safe line between, so every candidate meets what it acts on. Recorded as botRun records. */
function verbsRun(cfg: SimConfig, ticks = 60 * 150): { rec: RunRecord; hash: number } {
  const sim = new Sim(cfg) as Any;
  const r = new InputRecorder();
  let stomp = -1;
  while (sim.tick < ticks && !sim.s.crashed && !sim.finished) {
    const s = sim.s;
    const t = sim.tick % 360;
    const look = s.z + 8 + s.speed * 0.4;
    const err = Math.atan2(sim.course.safeX(look) - s.x, look - s.z) - s.velHeading;
    let steer = Math.max(0, Math.min(8, Math.round(4 + err * 12)));
    let action = false;
    if (t < 70) {
      action = true;
      steer = (sim.tick / 360) & 1 ? 0 : 8;
    } else if (t >= 120 && t < 210) action = true;
    else if (t >= 260 && t < 266) action = true;
    // (A stomp pressed 4 ticks out and held 8 past the landing.)
    if (!s.grounded && stomp < sim.tick && sim.landingWithin(4)) stomp = sim.tick + 12;
    if (sim.tick < stomp) action = true;
    const b = packInput(steer, action, false, sim.tick % 600 === 300);
    r.push(b);
    sim.step(b);
  }
  const rec: RunRecord = { seed: cfg.seed, chaos: cfg.chaos, sled: cfg.sled, inputs: r.encode(), ticks: r.tickCount, score: sim.score, distance: sim.distance, name: 'Lab' };
  return { rec, hash: sim.hash() };
}

describe('each candidate turns on alone, rides the same twice and changes the ride', () => {
  const pine = MOUNTAINS[0];
  const base = (feel?: FeelConfig): SimConfig => ({ seed: pine.seed, chaos: roll(7), sled: 0, ...(feel ? { feel } : {}) });
  const today = verbsRun(base()).hash;
  for (const n of FEEL_NAMES) {
    it(`${n}`, () => {
      const a = verbsRun(base({ [n]: true }));
      const b = verbsRun(base({ [n]: true }));
      expect(a.hash).toBe(b.hash);
      expect(a.hash).not.toBe(today);
      // (A replay of its own record, with the feel it rode, ends where the ride did: the feel build's results reel.)
      expect(replayRecord({ ...a.rec, feel: { [n]: true } }).hash()).toBe(a.hash);
    }, 60_000);
  }
});

/** A sled put 2 m over the snow on Pinecrest's start, held level, to fall and land: the tick it lands, and its events. */
function drop(feel: FeelConfig | undefined, inputAt: (t: number) => number, ticks = 120): { landed: number; ev: { t: number; e: Any }[]; sim: Any } {
  const sim = new Sim({ seed: MOUNTAINS[0].seed, chaos: roll(2), sled: 0, ...(feel ? { feel } : {}) }) as Any;
  for (let t = 0; t < 60; t++) sim.step(packInput(STEER_CENTER, false, false));
  const s = sim.s;
  s.y += 2;
  s.vy = 0;
  s.grounded = false;
  s.airTicks = 0;
  const ev: { t: number; e: Any }[] = [];
  let landed = -1;
  for (let t = 0; t < ticks; t++) {
    sim.step(inputAt(t));
    for (const e of sim.events) {
      ev.push({ t, e });
      if (e.type === 'land' && landed < 0) landed = t;
    }
  }
  return { landed, ev, sim };
}

describe('what each candidate does, in a scripted moment', () => {
  it('jumpBuffer: a press begun 5 ticks before touchdown and let go 3 after pops; today it does not', () => {
    const dry = drop(undefined, () => packInput(STEER_CENTER, false, false));
    const L = dry.landed;
    expect(L).toBeGreaterThan(10);
    const held = (t: number) => packInput(STEER_CENTER, t >= L - 5 && t < L + 3, false);
    const pops = (r: ReturnType<typeof drop>) => r.ev.filter((x) => x.t > L && x.e.type === 'takeoff' && x.e.kind === 'pop').length;
    const now = drop(undefined, held);
    const buf = drop({ jumpBuffer: true }, held);
    expect(now.ev.find((x) => x.e.type === 'land')!.e.quality).toBe('perfect');
    expect(buf.ev.find((x) => x.e.type === 'land')!.e.quality).toBe('perfect');
    expect(pops(now)).toBe(0);
    expect(pops(buf)).toBe(1);
  });

  it('airBoost: a dash begun in the air pays its speed in the air; today it waits for the snow', () => {
    const dash = (t: number) => packInput(STEER_CENTER, false, false, t === 4);
    const run = (feel?: FeelConfig) => {
      const sim = new Sim({ seed: MOUNTAINS[0].seed, chaos: roll(2), sled: 0, ...(feel ? { feel } : {}) }) as Any;
      for (let t = 0; t < 60; t++) sim.step(packInput(STEER_CENTER, false, false));
      sim.s.lantern = 100;
      sim.s.y += 2;
      sim.s.vy = 0;
      sim.s.grounded = false;
      const v: number[] = [];
      for (let t = 0; t < 20; t++) {
        sim.step(dash(t));
        v.push(sim.s.speed);
      }
      return { v, air: !sim.s.grounded };
    };
    const now = run();
    const on = run({ airBoost: true });
    expect(now.air && on.air).toBe(true);
    expect(on.v[15] - on.v[3]).toBeGreaterThan(2);
    expect(now.v[15] - now.v[3]).toBeLessThan(0.5);
  });

  /** Steer hard with the crouch held from the start until the drift has a tier, then let go. */
  function driftLetGo(feel?: FeelConfig): { release: number; ev: { t: number; e: Any }[] } {
    const sim = new Sim({ seed: MOUNTAINS[0].seed, chaos: roll(2), sled: 0, ...(feel ? { feel } : {}) }) as Any;
    const ev: { t: number; e: Any }[] = [];
    let release = -1;
    for (let t = 0; t < 200 && release < 0; t++) {
      const tier = sim.s.driftTier;
      const inp = tier >= 1 && sim.s.grounded ? packInput(STEER_CENTER, false, false) : packInput(8, true, false);
      sim.step(inp);
      for (const e of sim.events) ev.push({ t, e });
      if (sim.events.some((e: Any) => e.type === 'drift' && e.phase === 'release')) release = t;
    }
    return { release, ev };
  }

  it('flatDrift: a drift let go on the flat pays with no pop; lowDrift with a low hop; today it pops', () => {
    const pop = (r: ReturnType<typeof driftLetGo>) => r.ev.find((x) => x.t === r.release && x.e.type === 'takeoff');
    const now = driftLetGo();
    const flat = driftLetGo({ flatDrift: true });
    const low = driftLetGo({ lowDrift: true });
    expect(now.release).toBeGreaterThan(0);
    expect(flat.release).toBe(now.release);
    expect(pop(now)?.e.kind).toBe('pop');
    expect(pop(flat)).toBeUndefined();
    expect(flat.ev.some((x) => x.t === flat.release && x.e.type === 'boost' && x.e.source === 'drift')).toBe(true);
    expect(pop(low)?.e.kind).toBe('pop');
    expect(pop(low)!.e.vy).toBeLessThan(pop(now)!.e.vy);
  });

  it('flatDrift: a drift let go before its first tier pops as today; with the lab\'s quietUnpaid it is quiet', () => {
    const unpaid = (feel?: FeelConfig) => {
      const sim = new Sim({ seed: MOUNTAINS[0].seed, chaos: roll(2), sled: 0, ...(feel ? { feel } : {}) }) as Any;
      let start = -1;
      for (let t = 0; t < 200; t++) {
        // (Hard over with the crouch held until the drift begins, then six ticks more, then let go. Today's pop proves it was on the snow.)
        const holding = start < 0 || t < start + 6;
        sim.step(packInput(holding ? 8 : STEER_CENTER, holding, false));
        if (start < 0 && sim.events.some((e: Any) => e.type === 'drift' && e.phase === 'start')) start = t;
        if (start >= 0 && t === start + 6) {
          return { tier: sim.events.some((e: Any) => e.type === 'drift' && e.phase === 'release'), took: sim.events.find((e: Any) => e.type === 'takeoff') ?? null };
        }
      }
      throw new Error('no drift');
    };
    const now = unpaid();
    expect(now.tier).toBe(false);
    expect(now.took?.kind).toBe('pop');
    expect(unpaid({ flatDrift: true }).took?.kind).toBe('pop');
    expect(unpaid({ flatDrift: true, tune: { quietUnpaid: true } }).took).toBeNull();
  });

  it('quietTuck: a crouch held past a second and let go on the flat is not a jump; a short one still is', () => {
    const tuck = (feel: FeelConfig | undefined, hold: number) => {
      const sim = new Sim({ seed: MOUNTAINS[0].seed, chaos: roll(2), sled: 0, ...(feel ? { feel } : {}) }) as Any;
      let took: Any = null;
      for (let t = 0; t < hold + 2; t++) {
        sim.step(packInput(STEER_CENTER, t < hold, false));
        if (t === hold) took = sim.events.find((e: Any) => e.type === 'takeoff') ?? null;
      }
      return took;
    };
    expect(tuck(undefined, 80)?.kind).toBe('pop');
    expect(tuck({ quietTuck: true }, 80)).toBeNull();
    expect(tuck({ quietTuck: true }, 20)?.kind).toBe('pop');
  });

  it('softCap: speed a drift earns at the cap rides over it and eases off; today it is cut at the cap', () => {
    const run = (feel?: FeelConfig) => {
      const sim = new Sim({ seed: MOUNTAINS[0].seed, chaos: roll(2), sled: 0, ...(feel ? { feel } : {}) }) as Any;
      // (600 ticks down the line, where the snow holds the sled at the cap for a second.)
      for (let t = 0; t < 600; t++) sim.step(packInput(STEER_CENTER, false, false));
      sim.s.speed = MAX_SPEED;
      sim.s.vx = MAX_SPEED * Math.sin(sim.s.velHeading);
      sim.s.vz = MAX_SPEED * Math.cos(sim.s.velHeading);
      sim.s.boostPool = 11;
      const v: number[] = [];
      for (let t = 0; t < 120; t++) {
        sim.step(packInput(STEER_CENTER, false, false));
        v.push(sim.s.speed);
      }
      return v;
    };
    const now = run();
    const soft = run({ softCap: true });
    expect(Math.max(...now)).toBeLessThanOrEqual(MAX_SPEED + 1e-9);
    expect(Math.max(...soft)).toBeGreaterThan(MAX_SPEED + 5);
    expect(soft[119]).toBeLessThan(Math.max(...soft));
  });

  it('quickUp: a fall is over sooner and the push-off is harder', () => {
    const fall = (feel?: FeelConfig) => {
      const sim = new Sim({ seed: MOUNTAINS[0].seed, chaos: roll(2), sled: 0, ...(feel ? { feel } : {}) }) as Any;
      for (let t = 0; t < 900; t++) sim.step(packInput(STEER_CENTER, false, false));
      sim.s.invuln = 0;
      sim.wipeout('rock');
      let n = 0;
      while (sim.s.tumble > 0 && n < 200) {
        sim.step(packInput(STEER_CENTER, false, false));
        n++;
      }
      return { n, v: sim.s.speed };
    };
    const now = fall();
    const quick = fall({ quickUp: true });
    expect(now.n).toBe(TUMBLE_TICKS);
    expect(quick.n).toBeLessThan(now.n - 25);
    expect(quick.v).toBeGreaterThan(now.v);
  });

  it('quickUp with Quick Feet held: the charm never makes the push-off softer than quickUp alone', () => {
    const fall = (feel: FeelConfig | null, charm: boolean) => {
      const sim = new Sim({ seed: MOUNTAINS[0].seed, chaos: roll(2), sled: 0, ...(feel ? { feel } : {}) }) as Any;
      for (let t = 0; t < 900; t++) sim.step(packInput(STEER_CENTER, false, false));
      if (charm) sim.charmMask |= 1 << CHARM.quick;
      sim.s.invuln = 0;
      sim.wipeout('rock');
      let n = 0;
      while (sim.s.tumble > 0 && n < 200) {
        sim.step(packInput(STEER_CENTER, false, false));
        n++;
      }
      return { n, v: sim.s.speed };
    };
    const charmToday = fall(null, true);
    const quick = fall({ quickUp: true }, false);
    const both = fall({ quickUp: true }, true);
    expect(both.v).toBe(quick.v);
    expect(both.n).toBe(quick.n);
    // (The charm's own push, 0.65 of cruise, is softer than quickUp's 0.75: the fall here is fast enough to show it.)
    expect(charmToday.v).toBeLessThan(both.v);
  });
});

describe('the feel build: its switches, its guard and its tag (src/game/feeldev.ts)', () => {
  it('reads feel= as the candidates named, all, off and nothing; ignores what is not a switch', () => {
    expect(feelSwitches(null).on).toBe(false);
    const off = feelSwitches('off');
    expect(off.on).toBe(true);
    expect(off.sim).toBeNull();
    expect(off.names).toEqual([]);
    const two = feelSwitches('airboost,SoftCap,nonsense');
    expect(two.sim).toEqual({ airBoost: true, softCap: true });
    expect(two.names).toEqual(['airBoost', 'softCap']);
    const all = feelSwitches('all');
    expect(all.quickKeys).toBe(true);
    expect(Object.keys(all.sim!).sort()).toEqual(FEEL_ALL.filter((n) => n !== 'quickKeys').slice().sort());
    expect(feelSwitches('quickKeys', '1.5').sens).toBe(1.5);
    expect(feelSwitches('quickKeys', '9').sens).toBe(1);
    expect(feelTagText(two, 'mid-20')).toBe('feel: airBoost + softCap · save mid-20 · not kept');
    expect(feelTagText(off, null)).toBe('feel: today · save held · not kept');
  });

  it('holds the save in the page: the real store is read once and never written', () => {
    const real = new Map<string, string>([[SAVE_KEY, '{"runs":3}'], ['other', 'x']]);
    const store = { getItem: (k: string) => real.get(k) ?? null, setItem: (k: string, v: string) => void real.set(k, v), removeItem: (k: string) => void real.delete(k) };
    feelStorage(store);
    expect(store.getItem(SAVE_KEY)).toBe('{"runs":3}');
    store.setItem(SAVE_KEY, '{"runs":4,"best":{}}');
    expect(store.getItem(SAVE_KEY)).toBe('{"runs":4,"best":{}}');
    expect(real.get(SAVE_KEY)).toBe('{"runs":3}');
    store.removeItem(SAVE_KEY);
    expect(real.get(SAVE_KEY)).toBe('{"runs":3}');
    store.setItem('other', 'y');
    expect(real.get('other')).toBe('y');
  });

  it('feelSave: holds the save whenever feel is on and no fixture loaded; the tag names only a fixture that loaded', () => {
    const on = feelSwitches('airBoost');
    expect(feelSave(null, null)).toEqual({ hold: false, fixture: null });
    expect(feelSave(feelSwitches(null), null)).toEqual({ hold: false, fixture: null });
    expect(feelSave(feelSwitches(null), 'mid-20')).toEqual({ hold: false, fixture: null });
    expect(feelSave(on, 'mid-20')).toEqual({ hold: false, fixture: 'mid-20' });
    expect(feelSave(on, null)).toEqual({ hold: true, fixture: null });
    expect(feelSave(feelSwitches('off'), null)).toEqual({ hold: true, fixture: null });
  });

  it('a fixture asked for but not on the page: the save is still held, the tag names no fixture, and nothing reaches the real store', () => {
    const before = '{"v":1,"runs":3}';
    const real = new Map<string, string>([[SAVE_KEY, before]]);
    const store = { getItem: (k: string) => real.get(k) ?? null, setItem: (k: string, v: string) => void real.set(k, v), removeItem: (k: string) => void real.delete(k), key: () => null, clear() {}, length: 0 };
    const f = feelSwitches('airBoost');
    const info = console.info;
    console.info = () => undefined;
    const loaded = useFixture(store, 'no-such-fixture');
    console.info = info;
    expect(loaded).toBeNull();
    const held = feelSave(f, loaded);
    expect(held).toEqual({ hold: true, fixture: null });
    if (held.hold) feelStorage(store);
    const save = new SaveStore(store as unknown as Storage, 'Tester');
    save.data.runs = 99;
    save.flush();
    save.rebind(store as unknown as Storage);
    save.data.runs = 100;
    save.flush();
    expect(real.get(SAVE_KEY)).toBe(before);
    expect(feelTagText(f, held.fixture)).toBe('feel: airBoost · save held · not kept');
  });

  const key = (type: string, code: string): Event => Object.assign(new Event(type), { code, repeat: false, preventDefault() {} });
  const setup = (): InputController => {
    const win = Object.assign(new EventTarget(), { innerWidth: 1280, innerHeight: 720 });
    (globalThis as { window?: unknown }).window = win;
    return new InputController(new EventTarget() as unknown as HTMLElement);
  };

  it('quickKeys: a held key reaches full lock on the sixth sample (today the twelfth), from the same first step', () => {
    const levels = (ramp?: number) => {
      const input = setup();
      if (ramp) input.keyRamp = ramp;
      window.dispatchEvent(key('keydown', 'ArrowRight'));
      const out: number[] = [];
      for (let i = 0; i < 16; i++) out.push(input.sample().steer - STEER_CENTER);
      input.dispose();
      return out;
    };
    const today = levels();
    const quick = levels(QUICK_KEY_RAMP);
    expect(quick[0]).toBe(today[0]);
    expect(today.indexOf(4)).toBe(11);
    expect(quick.indexOf(4)).toBe(5);
  });

  it('sens: the mouse reaches full lock in a 1/sens share of today\'s travel', () => {
    const at = (sens: number, x: number) => {
      const input = setup();
      input.sens = sens;
      (input as Any).pointerDown({ pointerType: 'mouse', clientX: 640, clientY: 360, button: 0 });
      (input as Any).pointerMove({ pointerType: 'mouse', clientX: x, clientY: 360, movementX: 1, movementY: 0 });
      const v = input.sample().steer - STEER_CENTER;
      input.dispose();
      return v;
    };
    // Half of today's travel to full lock (0.36 of the screen from the centre, after a 6% dead zone).
    const half = 640 + 1280 * 0.36 * 0.52;
    expect(at(1, half)).toBeLessThan(4);
    expect(at(2, half)).toBe(4);
  });
});
