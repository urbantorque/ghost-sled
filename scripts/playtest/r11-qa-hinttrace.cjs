// Round 11, the qa lane (item 4, a follow-up): on Frostfang's run 1 the replayed rider was taught to steer, then shown
// the lights' and the combo's tips at 60 Hz, and none of the three at 144 or 165 Hz (r11-qa-hz.cjs, hz/hz.json). Why?
// The same set-up (a fresh save, `?autoride=1&m=1&demo=0`, the virtual clock from the run's first tick), stepped to tick
// 1100 at each rate, with every change in the coach's gates logged by tick: the lens in (`hints.lensIn`), the lens's gap
// to the rider, the hint timer, the first steer, the lesson on screen, and the save's hint counts.
//   bash scripts/playtest/r11-qa-run.sh r11-qa-ht scripts/playtest/r11-qa-hinttrace.cjs http://127.0.0.1:4935/ <out dir/> [hz list]
const fs = require('fs');
const { launch } = require('./r11-qa-launch.cjs');
const [base = 'http://127.0.0.1:4935/', out = './', hzList = '60,144'] = process.argv.slice(2);

(async () => {
  const { browser, context } = await launch('cli-headless');
  const all = {};
  try {
    const w = await context.newPage();
    await w.goto(base + '?platform=mock', { timeout: 120000 }).catch(() => {});
    await w.waitForTimeout(12000);
    await w.close();
    for (const hz of hzList.split(',').map(Number)) {
      const p = await context.newPage();
      await p.goto(base + '?platform=mock', { timeout: 120000 });
      await p.evaluate(() => { try { localStorage.clear(); } catch {} });
      await p.goto('about:blank');
      await p.goto(`${base}?platform=mock&debug&tier=medium&autoride=1&m=1&demo=0`, { timeout: 120000 });
      await p.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 120000, polling: 100 });
      // (The shim once, then the frames in short evaluates: the rivals come from a worker, whose answers are only
      // taken between them, and the run waits at its start for them.)
      await p.evaluate(() => {
        const g = window.__gs;
        const vc = { t: performance.now(), q: [], timers: [], id: 1 };
        performance.now = () => vc.t;
        window.requestAnimationFrame = (cb) => { vc.q.push(cb); return vc.id++; };
        window.cancelAnimationFrame = () => {};
        window.setTimeout = (fn, ms, ...a) => { const id = vc.id++; vc.timers.push({ id, at: vc.t + (Number(ms) || 0), fn: typeof fn === 'function' ? () => fn(...a) : () => {} }); return id; };
        window.clearTimeout = (id) => { vc.timers = vc.timers.filter((x) => x.id !== id); };
        window.__ht = { vc, L: [], t0: vc.t, last: '', gaps: -1, start: null, cam: typeof (g.world && g.world.cam) };
      });
      let log = [];
      for (let k = 0; k < 2000; k++) {
        const r = await p.evaluate(([hz, n]) => {
          const g = window.__gs;
          const T = window.__ht;
          const vc = T.vc;
          for (let i = 0; i < n; i++) {
            vc.t += 1000 / hz;
            const due = vc.timers.filter((x) => x.at <= vc.t);
            if (due.length) vc.timers = vc.timers.filter((x) => x.at > vc.t);
            for (const x of due) { try { x.fn(); } catch (e) {} }
            const q = vc.q;
            vc.q = [];
            for (const cb of q) cb(vc.t);
            const run = g.run;
            if (!run || g.phase !== 'run') { T.L.push({ end: g.phase }); return { done: true }; }
            const s = run.sim.s;
            if (T.start === null && run.sim.tick > 0) T.start = vc.t;
            const H = g.hints;
            const st = { lensIn: H.lensIn, shown: H.shown, steered: !!((g.input && g.input.steering) || Math.abs(s.steer) > 0.2), h: JSON.stringify(g.save.data.hints || {}) };
            const key = JSON.stringify(st);
            const cam = g.world && g.world.cam;
            const since = T.start === null ? -1 : (vc.t - T.start) / 1000;
            const slot = since >= 0 && since <= 4 ? Math.floor(since * 4) : -1;
            if (key !== T.last || slot > T.gaps) {
              if (slot > T.gaps) T.gaps = slot;
              T.L.push({ vt: +((vc.t - T.t0) / 1000).toFixed(3), tick: run.sim.tick, z: +s.z.toFixed(1), gap: cam ? +(cam.riderGapNow ?? -1).toFixed(1) : null, timer: +(g.hintTimer ?? -1).toFixed(2), ...st });
              T.last = key;
            }
            if (run.sim.tick >= 1100) return { done: true };
          }
          return { done: false };
        }, [hz, 20]);
        if (r.done) break;
      }
      log = await p.evaluate(() => ({ cam: window.__ht.cam, rows: window.__ht.L }));
      all[hz] = log;
      console.error(`${hz} Hz: cam ${log.cam}, ${log.rows.length} rows; first steer ${JSON.stringify(log.rows.find((r) => r.steered) || null)}; lens in ${JSON.stringify(log.rows.find((r) => r.lensIn) || null)}`);
      await p.close();
    }
  } catch (e) {
    all.error = String(e).slice(0, 400);
  } finally {
    await browser.close();
  }
  fs.writeFileSync(`${out}hinttrace.json`, JSON.stringify(all, null, 1));
  console.log('done');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
