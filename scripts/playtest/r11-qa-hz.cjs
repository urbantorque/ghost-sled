// Round 11, the qa lane (item 4): 144 and 165 Hz by the virtual clock, as notes/r10-perf.md 5 did (r10-smooth.js `hz`),
// with what round 11 added read on the way. A pool rider replayed as the player (`?demo=0`, its own inputs a tick) from a
// fresh save on the release build, stepped on a virtual clock (`performance.now`, rAF and `setTimeout`) at 1000/60,
// 1000/144 and 1000/165 ms a frame, each rate a fresh page:
//   - the sim at fixed metres (tick, z, x, speed, score) and at the line (tick, the clock, score): the same at each rate;
//   - every flight: at its landing, the sim's own air ticks against the app's count (`app.airTicks`, which the hints,
//     the director, the landing ring and the lens read as ticks);
//   - every lesson or tip that came up, with its tick (the hints coach's `shown`);
//   - every 0.25 s of virtual time: the powder and glow layers' live particles, the set piece running, and the z;
//   - the console.
//   bash scripts/playtest/r11-qa-run.sh r11-qa-hz scripts/playtest/r11-qa-hz.cjs http://127.0.0.1:4935/ C:/.../hz/ [m list 0,1] [hz list 60,144,165] [tier medium]
const fs = require('fs');
const { launch } = require('./r11-qa-launch.cjs');
const [base = 'http://127.0.0.1:4935/', out = './', mList = '0,1', hzList = '60,144,165', tier = 'medium', zList = '300,900,1500'] = process.argv.slice(2);
const zs = zList.split(',').map(Number);

(async () => {
  const { browser, context } = await launch('cli-headless');
  const all = { base, tier, runs: {} };
  try {
    const w = await context.newPage();
    await w.goto(base + '?platform=mock', { timeout: 120000 }).catch(() => {});
    await w.waitForTimeout(12000);
    await w.close();
    for (const m of mList.split(',').map(Number)) {
      for (const hz of hzList.split(',').map(Number)) {
        const p = await context.newPage();
        const errors = [];
        p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
        p.on('console', (msg) => {
          if (msg.type() === 'error' || msg.type() === 'warning') errors.push(msg.type() + ': ' + msg.text().slice(0, 200));
        });
        await p.goto(base + '?platform=mock', { timeout: 120000 });
        await p.evaluate(() => { try { localStorage.clear(); } catch {} });
        await p.goto('about:blank');
        await p.goto(`${base}?platform=mock&debug&tier=${tier}&autoride=1&m=${m}&demo=0`, { timeout: 120000 });
        await p.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 120000, polling: 100 });
        await p.evaluate(() => {
          const vc = { t: performance.now(), q: [], timers: [], id: 1, frames: 0 };
          performance.now = () => vc.t;
          window.requestAnimationFrame = (cb) => { vc.q.push(cb); return vc.id++; };
          window.cancelAnimationFrame = () => {};
          window.setTimeout = (fn, ms, ...a) => { const id = vc.id++; vc.timers.push({ id, at: vc.t + (Number(ms) || 0), fn: typeof fn === 'function' ? () => fn(...a) : () => {} }); return id; };
          window.clearTimeout = (id) => { vc.timers = vc.timers.filter((x) => x.id !== id); };
          const g = window.__gs;
          const L = (window.__hzLog = { flights: [], hints: [], samples: [], t0: vc.t, wasAir: false, lastApp: 0, lastSim: 0, shown: null, nextSample: vc.t });
          vc.step = (dt) => {
            vc.t += dt;
            vc.frames++;
            const due = vc.timers.filter((x) => x.at <= vc.t);
            if (due.length) vc.timers = vc.timers.filter((x) => x.at > vc.t);
            for (const x of due) { try { x.fn(); } catch (e) { console.error(e); } }
            const q = vc.q;
            vc.q = [];
            for (const cb of q) cb(vc.t);
            const run = g.run;
            if (!run || g.phase !== 'run') return;
            const s = run.sim.s;
            const air = !s.grounded && !(s.tumble > 0);
            if (air) { L.lastApp = g.airTicks; L.lastSim = s.airTicks; }
            if (L.wasAir && !air) L.flights.push({ tick: run.sim.tick, z: +s.z.toFixed(1), sim: L.lastSim, app: L.lastApp, tumble: s.tumble > 0 });
            L.wasAir = air;
            const sh = g.hints ? g.hints.shown : null;
            if (sh !== L.shown) { L.hints.push({ tick: run.sim.tick, z: +s.z.toFixed(1), shown: sh, app: g.airTicks, sim: s.airTicks }); L.shown = sh; }
            if (vc.t >= L.nextSample) {
              L.nextSample += 250;
              const pc = g.world.particles;
              const n = (l) => (l && typeof l.n === 'number' ? l.n : null);
              L.samples.push([+((vc.t - L.t0) / 1000).toFixed(2), run.sim.tick, +s.z.toFixed(1), pc ? n(pc.powder) : null, pc ? n(pc.glow) : null, run.sim.mo ? run.sim.mo.active : null]);
            }
          };
          window.__vc = vc;
        });
        const rows = [];
        for (const z of zs) {
          const r = await p.evaluate(([z, hz]) => {
            const g = window.__gs;
            const vc = window.__vc;
            for (let i = 0; i < 60 * 600; i++) {
              const run = g.run;
              if (!run || g.phase !== 'run' || run.sim.s.z >= z) break;
              vc.step(1000 / hz);
            }
            const run = g.run;
            if (!run || g.phase !== 'run') return { z, end: g.phase };
            const s = run.sim.s;
            const cam = g.world.cam.camera;
            return { z, tick: run.sim.tick, simZ: +s.z.toFixed(4), x: +s.x.toFixed(4), speed: +s.speed.toFixed(4), score: run.sim.score ?? null, lantern: s.lantern, vclock: +(vc.t / 1000).toFixed(3), frames: vc.frames, cam: [cam.position.x, cam.position.y, cam.position.z].map((v) => +v.toFixed(3)) };
          }, [z, hz]);
          rows.push(r);
          if (r.end) break;
        }
        const fin = await p.evaluate((hz) => {
          const g = window.__gs;
          const vc = window.__vc;
          let clock = null;
          for (let i = 0; i < 60 * 900 && g.phase === 'run'; i++) {
            vc.step(1000 / hz);
            const run = g.run;
            if (run && run.sim.s.finished && clock === null) clock = { tick: run.sim.tick, finishTick: run.sim.finishTick ?? null, score: run.sim.score ?? null };
          }
          const run = g.run;
          return { phase: g.phase, clock, tick: run ? run.sim.tick : null, z: run ? +run.sim.s.z.toFixed(3) : null, score: run ? run.sim.score ?? null : null, vclock: +(vc.t / 1000).toFixed(3) };
        }, hz);
        const log = await p.evaluate(() => { const L = window.__hzLog; return { flights: L.flights, hints: L.hints, samples: L.samples }; });
        all.runs[`m${m}-${hz}`] = { m, hz, rows, fin, ...log, errors };
        const fl = log.flights.filter((f) => !f.tumble);
        const ratio = fl.length ? fl.reduce((a, f) => a + f.app, 0) / Math.max(1, fl.reduce((a, f) => a + f.sim, 0)) : null;
        console.error(`m${m} ${hz} Hz: fin ${JSON.stringify(fin)}, flights ${fl.length} (app/sim air ticks ${ratio && ratio.toFixed(2)}), hints ${log.hints.length}, errors ${errors.length}`);
        await p.close();
      }
    }
  } catch (e) {
    all.error = String(e).slice(0, 400);
    console.error(e);
  } finally {
    await browser.close();
  }
  fs.writeFileSync(`${out}hz.json`, JSON.stringify(all, null, 1));
  console.log('done');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
