// Round 12, the g1 lane: G6's yardstick, one page (notes/r12-g1.md, "G6's yardstick"). A release build served by
// g6-serve.mjs, loaded fresh as a first visit (the page's storage cleared before it loads), at the Low a player reaches
// (`tier: 'reached'`: the page made at its own guess, then stepped to Low as the controller steps it, so its canvas has
// no antialias) or forced (`'forced'`: ?tier=low, a 4x canvas), the full snow put in as a returning player has it, the
// sled held on the safe line at a pinned speed from metre `from`, the scaler pinned at 1, the CPU throttled `throttle`
// times once the run is up. After `warm` ms, `seconds` of frames are kept:
//   - script: the App's frame callback, timed around it (App.frame: everything the game's script does in a frame, the
//     draw calls' own JS included), in throttled ms and divided back to 1x;
//   - gpu: the GPU's time for the whole frame, from the game's own frame query (gputimer.ts onSample), as the scaler
//     reads it (blank where the browser has no timer query);
//   - the frame intervals.
// g6.sh runs pages of two builds in turn (ABBA) and g6-digest.mjs pairs them. (Round 12, the g1 lane: or one build two
// ways, `flat`: the page at `base` itself, a side's own tier (`tierA`, `tierB`) and query (`qa`, `qb`): Medium against
// High each loaded as its tier, or a dev switch on the dev server, `?aa=on`.)
// (Round 12, after the critics, n5: what that cruise leaves out. A fresh save's run 1, pinned to the ground and unhurt,
// never draws what a returning player's runs draw: the arch tags and the lines (a run past the first), airs, landings,
// rewards, crashes, set pieces won and lost, the finish and the results. `mode: 'session'` rides that: the mid-50 save
// (`saveFile`) put in before the page loads, the title, then `runs` runs, each pressed (Ride, then Run Again) with
// Math.random seeded (`seed` + the run) so both builds draw the same field, chaos and variants; the safe-line pilot
// (r11-looks-strip.js's, small pops every 4 s, never pinned) rides `ride` s; then the sled is carried to the line on
// the safe line at `carry` m/s, not timed, and from `approach` m short of the line at 30 m/s it is timed again: the
// finish (or the crash beat, where the pilot fell), and the results' first `results` s. Runs from `measureFrom` on (2:
// runs 2 and 3) are timed, each by part (`ride`, `finish`, `results`), with what happened in it (set pieces won and
// lost, falls, the ghosts, the mountain Run Again took). The cruise stays the default, so round 12's before figures
// still compare.)
// (Round 12, after the critics, n1, n27, n31: the sharp bar as the brief writes it. `scaler: 'free'` leaves the
// resolution scaler to judge as a player's does, and the share of frames at each of its sizes is read; `toFinish`
// ends the window `toFinish` m short of the line, so a page from `from` 50 rides the whole run.)
//   playwright-cli -s=<session> eval "window.__g6Cfg = { base: 'http://127.0.0.1:4922/', side: 'a', m: 0 }"
//   playwright-cli -s=<session> --raw run-code --filename=scripts/playtest/g6/g6.js > page.json
async (page) => {
  const session = async (p, ctx, c, errors) => {
    // The save, put in through a page of the origin that is not the game (no load to pay), then the game's title.
    // (Answered here, not by the server: g6-serve answers an unknown path with an empty 404, which Chrome shows as its
    // own error page, of another origin, where fetch fails.)
    await p.route('**/__g6-blank', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>save</title>' }));
    await p.goto(c.base + '__g6-blank', { timeout: 60000 }).catch(() => {});
    await p.unroute('**/__g6-blank');
    await p.route('**/__g6-save.json', (r) => r.fulfill({ path: c.saveFile, contentType: 'application/json' }));
    const save = await p.evaluate(() => fetch('/__g6-save.json').then((x) => x.text()));
    await p.unroute('**/__g6-save.json');
    await p.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('ghostsled.save.v1', sv);
    }, save);
    const tier = (c.side === 'a' ? c.tierA : c.tierB) || c.tier;
    const q = c.q + ((c.side === 'a' ? c.qa : c.qb) || '');
    const url = `${c.base}${c.flat ? '' : c.side + '/'}?platform=mock&debug${tier === 'forced' ? '&tier=low' : tier && tier !== 'reached' ? '&tier=' + tier : ''}&m=${c.m}${q}`;
    const t0 = Date.now();
    await p.goto(url, { timeout: 120000 });
    await p.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && window.__gs.world && !window.__gs.world.warming && document.querySelector('[data-fk="ride"]'), null, { timeout: 120000, polling: 250 });
    const loadMs = Date.now() - t0;
    const meta = await p.evaluate(({ tier, fullSnow }) => {
      const g = window.__gs;
      const w = g.world;
      if (fullSnow && w.liteSnow && w.liteSnow !== 'off') {
        w.terrain.setSnowLite(false);
        w.liteSnow = 'off';
      }
      if (tier === 'reached') g.tiers.force('low', g.tiers.tier);
      const s = g.scaler;
      s.frame = () => {};
      s.go(0);
      // (Round 12, the m2 lane: the session's first want, n5's "every set piece lost". The pilot wins one piece a run: the
      // first down the run whose verb a line or a pace wins (`winPiece`). From just before it, it is carried on that
      // piece's line: under each bell or through each gate where its x is (peal, stacks, gates, beam: a gate that swings
      // is not ridden), through the rings on the flight their middles lie on (rings), or faster than the piece's pace
      // (collapse, split, race: a collapse's fall in the window runs at the rider's own entry speed, so the sled enters at
      // 30 m/s and rides on at 46). Pinned as the carry is, before each tick, never through a fall; the piece's own
      // judging decides it. One source: scripts/r12/m2-assist-lab.ts reads it from between the two marks below and
      // rides it on round-12's base and head sims with no browser.)
      /* assist:begin */
      const assist = (sim, st) => {
        const p = st.p;
        const q = sim.s;
        const cc = sim.course;
        st.on = false;
        if (!p || st.done || q.crashed || q.tumble > 0) return false;
        const z = q.z;
        const pin = (x, y, sp, dxdz, dydz, ground) => {
          q.x = x;
          q.y = y;
          q.vz = sp;
          q.vx = dxdz * sp;
          q.vy = dydz * sp;
          q.speed = sp;
          q.grounded = ground;
          q.heading = Math.atan2(q.vx, q.vz);
          q.velHeading = q.heading;
          q.invuln = 10;
          st.on = true;
          return true;
        };
        const v = p.verb;
        if (v === 'collapse' || v === 'split' || v === 'race') {
          if (z < p.z0 - 80 || z > p.z1 + 2) return false;
          const sp = z < p.z0 ? 30 : Math.max(46, (p.pace || 0) * 1.3);
          const x = cc.safeX(z);
          return pin(x, cc.ground(x, z), sp, (cc.safeX(z + 1) - cc.safeX(z - 1)) / 2, 0, true);
        }
        if (v === 'rings') {
          const R = p.rings;
          if (R.length < 3 || z < R[0].z - 12 || z > R[R.length - 1].z + 1) return false;
          const [a, b, c] = R;
          // (The quadratic through the three rings' middles: their x lie on a line, their y on the flight's parabola. The
          // sled's y is half a metre under its middle, as pickups() reads it.)
          const L = (zz, f) =>
            (f(a) * ((zz - b.z) * (zz - c.z))) / ((a.z - b.z) * (a.z - c.z)) +
            (f(b) * ((zz - a.z) * (zz - c.z))) / ((b.z - a.z) * (b.z - c.z)) +
            (f(c) * ((zz - a.z) * (zz - b.z))) / ((c.z - a.z) * (c.z - b.z));
          const X = (zz) => L(zz, (r) => r.x);
          const Y = (zz) => L(zz, (r) => r.y - 0.5);
          const x = X(z);
          const gy = cc.ground(x, z);
          const y = Y(z);
          const sp = Math.max(24, q.speed);
          const dx = X(z + 0.5) - X(z - 0.5);
          if (y <= gy + 0.05) return pin(x, gy, sp, dx, 0, true);
          return pin(x, y, sp, dx, Y(z + 0.5) - Y(z - 0.5), false);
        }
        if (v === 'peal' || v === 'stacks' || ((v === 'gates' || v === 'beam') && p.gates.every((g) => !(g.amp > 0)))) {
          const P = v === 'gates' || v === 'beam' ? p.gates : p.targets;
          if (!P.length || z < P[0].z - 40 || z > P[P.length - 1].z + 2) return false;
          let i = 0;
          while (i < P.length - 1 && P[i].z < z) i++;
          const t = P[i];
          const pr = i > 0 && P[i - 1].z < z ? P[i - 1] : null;
          const az = pr ? pr.z : P[0].z - 40;
          const ax = pr ? pr.x : cc.safeX(az);
          const bz = t.z - 10;
          const xAt = (zz) => (zz >= bz ? t.x : ax + ((t.x - ax) * Math.max(0, zz - az)) / Math.max(1, bz - az));
          const x = xAt(z);
          return pin(x, cc.ground(x, z), 30, xAt(z + 0.5) - xAt(z - 0.5), 0, true);
        }
        return false;
      };
      /* assist:end */
      const ASSISTED = ['collapse', 'split', 'race', 'rings', 'peal', 'stacks', 'gates', 'beam'];
      // The safe-line pilot (r11-looks-strip.js's), and a log of what each run meets, from the sim's own events.
      window.__g6s = {
        log: [],
        piece: null,
        pilot(run, winPiece) {
          const sim = run.sim;
          const cc = sim.course;
          const lg = window.__g6s.log;
          // (The piece this run wins, if it can: the first down the run that the assist rides. A gate piece that swings is
          // passed over for the next.)
          const p = winPiece ? sim.plays.find((pl) => ASSISTED.includes(pl.verb) && (!(pl.verb === 'gates' || pl.verb === 'beam') || pl.gates.every((g) => !(g.amp > 0)))) || null : null;
          const st = (window.__g6s.piece = { p, done: false, result: null, at: null, on: false, key: p ? p.key : null, verb: p ? p.verb : null, z0: p ? Math.round(p.z0) : null, z1: p ? Math.round(p.z1) : null });
          run.input = {
            sample: () => {
              const q = sim.s;
              if (window.__g6s.carry > 0 || st.on) return { steer: 4, action: false };
              if (!q.grounded) return { steer: 4, action: false };
              const look = q.z + 4 + q.speed * 0.35;
              const err = Math.atan2(cc.safeX(look) - q.x, look - q.z) - q.velHeading + (cc.safeX(q.z) - q.x) * 0.08;
              const pop = sim.tick > 240 && sim.tick % 240 < 18;
              return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: pop };
            },
          };
          const step = sim.step.bind(sim);
          sim.step = (inp) => {
            const sp = window.__g6s.carry;
            const q = sim.s;
            if (sp > 0 && !q.crashed) {
              q.x = cc.safeX(q.z);
              q.y = cc.ground(q.x, q.z);
              q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * sp) / 2;
              q.vz = sp;
              q.vy = 0;
              q.speed = sp;
              q.grounded = true;
              q.heading = Math.atan2(q.vx, q.vz);
              q.velHeading = q.heading;
              q.invuln = 10;
            } else assist(sim, st);
            const out = step(inp);
            for (const e of sim.events) {
              if (st.p && !st.done && e.type === 'moment' && e.index === st.p.index && (e.phase === 'won' || e.phase === 'lost')) {
                st.done = true;
                st.result = e.phase;
                st.at = Math.round(q.z);
                st.on = false;
              }
              if (e.type === 'moment' && (e.phase === 'won' || e.phase === 'lost' || e.phase === 'start')) lg.push('piece ' + e.index + ' ' + e.phase + ' @' + Math.round(q.z));
              else if (e.type === 'tumble' && e.phase === 'start') lg.push('fall @' + Math.round(q.z));
              else if (e.type === 'chaos' && e.phase === 'start') lg.push('chaos ' + e.event + ' @' + Math.round(q.z));
            }
            return out;
          };
        },
        carry: 0,
      };
      const gl = w.renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      return { tier: g.tiers.tier, antialias: gl.getContextAttributes().antialias, canvas: [w.renderer.domElement.width, w.renderer.domElement.height], gpuName: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '', timer: !!(g.gpuTimer && g.gpuTimer.available) };
    }, { tier, fullSnow: c.fullSnow });
    const cdp = await ctx.newCDPSession(p);
    // (Round 12, the m2 lane: the throttle from the press of run `throttleFrom`, the first timed run by default. Run 1 is
    // never timed; at 1x it rides in a little over real time where at 6x its carry to the line lags the clock, and it
    // leaves runs 2 and 3 the same save, field and tier: the tier is forced, so 1x never steps it up.)
    const throttleFrom = c.throttleFrom ?? c.measureFrom;
    if (c.throttle > 1 && throttleFrom <= 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
    await p.waitForTimeout(c.look);
    const take = (on) =>
      p.evaluate(([on, throttle]) => {
        const L = window.__g6;
        const sum = (v, k = 1) => {
          if (!v.length) return null;
          const s = v.map((x) => x / k).sort((x, y) => x - y);
          const at = (qq) => s[Math.min(s.length - 1, Math.floor(qq * s.length))];
          return { n: s.length, p50: +at(0.5).toFixed(3), p95: +at(0.95).toFixed(3), mean: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(3), max: +s[s.length - 1].toFixed(2) };
        };
        const dts = L.dt.slice(1);
        const r = { script1x: sum(L.script, throttle), gpu: sum(L.gpu), dt: sum(dts), fps: dts.length ? +((1000 * dts.length) / dts.reduce((x, y) => x + y, 0)).toFixed(1) : null, over50: dts.filter((x) => x > 50).length, raw: { script: L.script.map((x) => +(x / throttle).toFixed(2)), gpu: L.gpu.map((x) => +x.toFixed(2)), dt: dts.map((x) => +x.toFixed(1)) } };
        if (L.calls.length) r.draws = { calls: sum(L.calls), tris: sum(L.tris) };
        if (L.sc.length) r.sends = { calls: sum(L.sc), bytes: sum(L.sb) };
        L.calls.length = 0;
        L.tris.length = 0;
        L.sc.length = 0;
        L.sb.length = 0;
        L.script.length = 0;
        L.gpu.length = 0;
        L.dt.length = 0;
        L.on = on;
        return r;
      }, [on, c.throttle]);
    const runs = [];
    for (let r = 1; r <= c.runs; r++) {
      const timed = r >= c.measureFrom;
      if (c.throttle > 1 && r > 1 && r === throttleFrom) await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
      const pressed = await p.evaluate(
        ([seed, first, pin]) => {
          let sd = seed;
          Math.random = function () {
            sd = (sd + 1831565813) >>> 0;
            let t = sd;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
          };
          const g = window.__gs;
          window.__g6s.carry = 0;
          window.__g6s.log = [];
          // (Round 12, the m2 lane: the session's second want. Run Again follows the results' one button, chosen as the
          // results are built: "Today's Daily" when the Daily's field has come by then, a duel's home ground, else this
          // mountain (app.ts followAgain). So run 2 rode Pinecrest on one page of batch 11 and the Daily on three. With
          // `pinMountain` the button's place is read and cleared, and every run rides the page's mountain.)
          const button = first ? null : g.againTo === undefined ? 'unread' : g.againTo;
          if (pin && !first) g.againTo = null;
          if (first) g.ride();
          else g.runAgain();
          return [g.phase, button];
        },
        [c.seed + r, r === 1, c.pinMountain],
      );
      const rec = { run: r, timed, pressedIn: pressed[0], button: pressed[1] };
      try {
        await p.waitForFunction(() => window.__gs.phase === 'run' && window.__gs.run && window.__gs.run.sim, null, { timeout: 120000, polling: 100 });
      } catch {
        rec.error = 'no run';
        runs.push(rec);
        break;
      }
      Object.assign(
        rec,
        await p.evaluate((wp) => {
          const g = window.__gs;
          window.__g6s.pilot(g.run, wp);
          const gm = g.ghosts;
          let ghosts = null;
          for (const k of ['tracks', 'entries', 'field', 'list']) if (gm && Array.isArray(gm[k])) ghosts = gm[k].length;
          return { mountain: g.mountain && g.mountain.id, night: !!g.night, ghosts, plays: g.run.sim.plays.length, finishZ: Math.round(g.run.sim.course.finishZ) };
        }, c.winPiece),
      );
      await take(timed);
      await p.waitForFunction(() => window.__gs.phase !== 'run', null, { timeout: c.ride * 1000, polling: 500 }).catch(() => {});
      // (Round 12, the m2 lane: the ride part holds on past `ride` s while the piece the pilot is winning is still ahead
      // or under way, up to `rideMore` s more, and `pieceAfter` s past its end, so its win's response is timed in it.)
      const pending = await p.evaluate(() => { const st = window.__g6s.piece; const g = window.__gs; return !!(st && st.p && !st.done && g.phase === 'run' && g.run && !g.run.sim.s.crashed); });
      if (pending) {
        await p.waitForFunction(() => { const st = window.__g6s.piece; return window.__gs.phase !== 'run' || st.done; }, null, { timeout: c.rideMore * 1000, polling: 250 }).catch(() => {});
        await p.waitForTimeout(c.pieceAfter * 1000);
      }
      rec.ride = await take(false);
      if (c.keepJob && r === c.keepJob.run) {
        rec.keptJob = await p.evaluate(() => (window.__g6kj ? { had: window.__g6kj.had, goneMs: window.__g6kj.gone, runMs: window.__g6kj.phaseRun } : null));
        // (The run's first `startS` s, cut from the ride's frames: where a kept job rides beside it.)
        const S = (c.keepJob.startS || 5) * 1000;
        const raw = rec.ride.raw;
        let k = 0;
        for (let acc = 0; k < raw.dt.length && acc < S; k++) acc += raw.dt[k];
        rec.start = { raw: { script: raw.script.slice(0, k), gpu: raw.gpu.slice(0, k), dt: raw.dt.slice(0, k) } };
      }
      const st = await p.evaluate(() => {
        const g = window.__gs;
        const s = g.run ? g.run.sim.s : null;
        return { phase: g.phase, z: s ? Math.round(s.z) : null, crashed: s ? !!s.crashed : null };
      });
      rec.afterRide = st;
      if (st.phase === 'run' && !st.crashed) {
        await p.evaluate((sp) => (window.__g6s.carry = sp), c.carry);
        await p.waitForFunction((ap) => { const g = window.__gs; return g.phase !== 'run' || !g.run || g.run.sim.s.z >= g.run.sim.course.finishZ - ap; }, c.approach, { timeout: 120000, polling: 100 }).catch(() => {});
        await p.evaluate(() => (window.__g6s.carry = 30));
      }
      await take(timed);
      if (c.afterLine > 0) {
        // (Round 12, the m2b lane: the finish's fixed stretch. The finish part m2 read was the approach and the wait
        // after the line together, a few seconds that move with where the pilot fell and how close the field was. Here
        // it is cut at the line: `line` keeps the first `afterLine` s after the sim crosses it, the same stretch of
        // every finish on both builds, read run by run (g6-digest.mjs's per-run table). `finish` stays the whole, so
        // m2's figures still compare.)
        await p.waitForFunction(() => { const g = window.__gs; return g.phase !== 'run' || !g.run || g.run.sim.s.finished || g.run.sim.s.crashed; }, null, { timeout: 120000, polling: 'raf' }).catch(() => {});
        // (At the line the app's phase turns 'finished' (app.ts crossedLine) and the results follow finishWaitMs later.)
        const crossed = await p.evaluate(() => { const g = window.__gs; return g.phase === 'finished' || !!(g.phase === 'run' && g.run && g.run.sim.s.finished); });
        const approach = await take(timed);
        let line = null;
        if (crossed) {
          await p.waitForTimeout(c.afterLine * 1000);
          line = await take(timed);
          line.crossed = true;
        }
        await p.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 120000, polling: 50 }).catch(() => {});
        const rest = await take(timed);
        // (The whole finish, as m2 read it: the three takes' frames together.)
        const parts3 = [approach, line, rest].filter(Boolean);
        const raw = { script: [], gpu: [], dt: [] };
        for (const x of parts3) for (const k of ['script', 'gpu', 'dt']) raw[k].push(...x.raw[k]);
        rec.finish = { raw, merged: true };
        rec.line = line;
      } else rec.finish = null;
      if (!(c.afterLine > 0)) {
        await p.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 120000, polling: 50 }).catch(() => {});
        rec.finish = await take(timed);
      }
      // (Round 12, the m2b lane: `keepJob: { run, steps, max }`, a kept job beside run `run` (j1's rule, DECISIONS 475).
      // The results before it are left as soon as the bots' job in flight has told `steps` of its steps (0.6: past half
      // its time, notes/r12-j1.md), or after `max` s: on the head that job is let finish beside the run; a build without
      // the rule ends it. What each side had in flight, and when the kept job was answered, go in the run's record.)
      const kj = c.keepJob && r + 1 === c.keepJob.run ? Object.assign({ steps: 0.6, max: 6 }, c.keepJob) : null;
      if (kj) {
        const t0 = Date.now();
        await p.waitForFunction(({ steps, max, at }) => { const gm = window.__gs.ghosts; const j = gm && gm.jobs ? Array.from(gm.jobs).find((x) => x.reqId) : null; return (j && j.of > 0 && j.done / j.of >= steps) || Date.now() - at > max * 1000; }, { steps: kj.steps, max: kj.max, at: t0 }, { timeout: (kj.max + 5) * 1000, polling: 50 }).catch(() => {});
        rec.leftResultsAfter = Date.now() - t0;
      } else await p.waitForTimeout(c.results * 1000);
      rec.results = await take(false);
      Object.assign(
        rec,
        await p.evaluate(() => {
          const g = window.__gs;
          const s = g.run ? g.run.sim : null;
          const pc = window.__g6s.piece;
          return { end: { phase: g.phase, finished: s ? !!s.s.finished : null, crashed: s ? !!s.s.crashed : null, distance: s ? Math.round(s.distance) : null, momentsWon: s && s.stats ? s.stats.momentsWon : null }, piece: pc ? { key: pc.key, verb: pc.verb, z0: pc.z0, z1: pc.z1, result: pc.result, at: pc.at } : null, met: window.__g6s.log.slice(0, 40) };
        }),
      );
      runs.push(rec);
      if (kj) {
        // (The job in flight as Run Again comes, and a watch in the page for when the next run first has none. A build
        // before j1's rule keeps its jobs in a Set without their progress: there only how many are in flight is read.)
        rec.jobsAtAgain = await p.evaluate(() => { const gm = window.__gs.ghosts; return gm && gm.jobs ? Array.from(gm.jobs).length : null; });
        rec.inFlightAtAgain = await p.evaluate(() => {
          const gm = window.__gs.ghosts;
          const j = gm && gm.jobs ? Array.from(gm.jobs).find((x) => x.reqId) : null;
          const w = (window.__g6kj = { at: performance.now(), had: j ? [j.reqId, j.done, j.of] : null, gone: null, phaseRun: null });
          const watch = () => {
            const g = window.__gs;
            if (w.phaseRun === null && g.phase === 'run') w.phaseRun = performance.now() - w.at;
            const jj = g.ghosts && g.ghosts.jobs ? Array.from(g.ghosts.jobs).find((x) => x.reqId) : null;
            if (!jj && w.gone === null) w.gone = performance.now() - w.at;
            if (w.gone === null && performance.now() - w.at < 60000) setTimeout(watch, 20);
          };
          watch();
          return w.had;
        });
      } else if (r < c.runs) await p.waitForTimeout(Math.max(0, (c.resultsHold - c.results) * 1000));
    }
    if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {});
    await p.close();
    // Each part of the timed runs pooled (the raw frames kept for the digest), and the runs' stories.
    const pool = (part, list = runs) => {
      const all = { script: [], gpu: [], dt: [] };
      for (const r of list) if (r.timed && r[part]) for (const k of ['script', 'gpu', 'dt']) all[k].push(...r[part].raw[k]);
      const sum = (v) => {
        if (!v.length) return null;
        const s = [...v].sort((x, y) => x - y);
        const at = (qq) => s[Math.min(s.length - 1, Math.floor(qq * s.length))];
        return { n: s.length, p50: at(0.5), p95: at(0.95), mean: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(3), max: s[s.length - 1] };
      };
      const fps = all.dt.length ? +((1000 * all.dt.length) / all.dt.reduce((x, y) => x + y, 0)).toFixed(1) : null;
      return { script1x: sum(all.script), gpu: sum(all.gpu), dt: sum(all.dt), fps, over50: all.dt.filter((x) => x > 50).length, raw: all };
    };
    const parts = { ride: pool('ride'), finish: pool('finish'), results: pool('results') };
    if (c.afterLine > 0) parts.line = pool('line');
    if (c.keepJob) parts.start = pool('start');
    for (const r of runs) {
      // (The whole finish's own summary, from its three takes; each run's line keeps its summary for the per-run table.)
      if (r.finish && r.finish.merged && r.finish.raw) {
        const s = pool('finish', [{ ...r, timed: true }]);
        Object.assign(r.finish, { script1x: s.script1x, gpu: s.gpu, dt: s.dt, fps: s.fps, over50: s.over50 });
      }
      for (const k of ['ride', 'finish', 'results', 'line', 'start']) if (r[k]) delete r[k].raw;
    }
    return { name: c.name, cfg: c, mode: 'session', loadMs, meta, runs, parts, errors: errors.slice(0, 20) };
  };
  const c = Object.assign(
    { name: 'x', base: 'http://127.0.0.1:4922/', side: 'a', m: 0, tier: 'reached', w: 1280, h: 720, throttle: 6, from: 600, speed: 30, warm: 8000, seconds: 15, fullSnow: true, q: '', mode: 'cruise', saveFile: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/fixtures/mid-50.json', runs: 3, measureFrom: 2, seed: 436, ride: 40, carry: 90, approach: 150, results: 3, resultsHold: 4.5, look: 3000, winPiece: true, pinMountain: true, rideMore: 45, pieceAfter: 3 },
    (await page.evaluate(() => window.__g6Cfg || window.__m2Cfg).catch(() => null)) || {},
  );
  const ctx = page.context();
  const p = await ctx.newPage();
  await p.setViewportSize({ width: c.w, height: c.h });
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await p.addInitScript(([keep, draws, sends]) => {
    // (Both builds share an origin: each page starts as a first visit, or with the save the session mode put in.)
    try {
      if (!keep) localStorage.clear();
    } catch {}
    const L = (window.__g6 = { on: false, script: [], gpu: [], dt: [], scale: {}, gs: [], ds: [], hooks: {}, hooked: false, calls: [], tris: [], sc: [], sb: [], nc: 0, nb: 0 });
    // (Round 12, the m2b lane: `sends: true`, each frame's bufferSubData calls and bytes, counted as m2b-sends.js counts
    // them (the length given, else the whole source array), so a part's take says what was sent while it drew.)
    if (sends && window.WebGL2RenderingContext) {
      const bsd = WebGL2RenderingContext.prototype.bufferSubData;
      WebGL2RenderingContext.prototype.bufferSubData = function (...a) {
        L.nc++;
        L.nb += typeof a[4] === 'number' && a[4] > 0 ? a[4] * a[2].BYTES_PER_ELEMENT : a[2] && a[2].byteLength ? a[2].byteLength : 0;
        return bsd.apply(this, a);
      };
    }
    let last = performance.now();
    const tick = (t) => {
      const a = window.__gs;
      if (a && a.world && !L.hooked) {
        L.hooked = true;
        const orig = a.frame;
        a.frame = function (now) {
          // (Round 12, the m2b lane: `draws: true`, each frame's draw calls and triangles, every render call of the frame
          // summed (the renderer's count held from the frame's start to its end), so a part's take says what was drawn.)
          const info = draws && a.world && a.world.renderer ? a.world.renderer.info : null;
          if (info) {
            info.autoReset = false;
            info.reset();
          }
          const t0 = performance.now();
          L.nc = 0;
          L.nb = 0;
          try {
            return orig.call(this, now);
          } finally {
            if (L.on) L.script.push(performance.now() - t0);
            if (sends && L.on) {
              L.sc.push(L.nc);
              L.sb.push(L.nb);
            }
            if (info) {
              if (L.on) {
                L.calls.push(info.render.calls);
                L.tris.push(info.render.triangles);
              }
              info.autoReset = true;
            }
          }
        };
        const gt = a.gpuTimer;
        if (gt && gt.available) {
          const prev = gt.onSample;
          gt.onSample = (ms, tag) => {
            if (L.on) {
              L.gpu.push(ms);
              L.gs.push(a.world ? a.world.renderScale : 0);
            }
            if (prev) prev(ms, tag);
          };
        }
      }
      if (L.on) {
        L.dt.push(t - last);
        L.ds.push(a && a.world ? a.world.renderScale : 0);
        const k = a && a.world ? String(a.world.renderScale) : '?';
        L.scale[k] = (L.scale[k] || 0) + 1;
      }
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [c.mode === 'session' || !!c.cruiseSave, !!c.draws, !!c.sends]);
  if (c.mode === 'session') return JSON.stringify(await session(p, ctx, c, errors));
  // (Round 12, the m2 lane: `cruiseSave`, the cruise on a returning player's save, as the session puts it in, so the run
  // is a save's next and not a first: from run 2 Lanternfall's first gate stands at 575 m, and the arch tags and their row
  // are drawn.)
  if (c.cruiseSave) {
    await p.route('**/__g6-blank', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>save</title>' }));
    await p.goto(c.base + '__g6-blank', { timeout: 60000 }).catch(() => {});
    await p.unroute('**/__g6-blank');
    await p.route('**/__g6-save.json', (r) => r.fulfill({ path: c.saveFile, contentType: 'application/json' }));
    const save = await p.evaluate(() => fetch('/__g6-save.json').then((x) => x.text()));
    await p.unroute('**/__g6-save.json');
    await p.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('ghostsled.save.v1', sv);
    }, save);
  }
  const tier = (c.side === 'a' ? c.tierA : c.tierB) || c.tier;
  c.tier = tier;
  const q = c.q + ((c.side === 'a' ? c.qa : c.qb) || '');
  const url = `${c.base}${c.flat ? '' : c.side + '/'}?platform=mock&debug${tier === 'forced' ? '&tier=low' : tier && tier !== 'reached' ? '&tier=' + tier : ''}&autoride=1&m=${c.m}${q}`;
  const t0 = Date.now();
  await p.goto(url, { timeout: 120000 });
  await p.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run && window.__gs.world, null, { timeout: 120000, polling: 250 });
  const loadMs = Date.now() - t0;
  const meta = await p.evaluate(
    ({ tier, from, speed, fullSnow, scaleIdx, free, hooks }) => {
      const g = window.__gs;
      const w = g.world;
      // (Round 12, the m2 lane: `hooks`, methods of the world's parts timed while frames are kept, each "part.method"
      // under __gs.world: their calls and their time, summed. performance.now() is coarse here (0.1 ms, with jitter),
      // so a method's figure is its mean over many frames.)
      const hooked = {};
      for (const h of hooks || []) {
        const [part, meth] = h.split('.');
        const o = w[part];
        if (!o || typeof o[meth] !== 'function') {
          hooked[h] = 'absent';
          continue;
        }
        const orig = o[meth];
        const acc = (window.__g6.hooks[h] = { n: 0, ms: 0 });
        o[meth] = function (...args) {
          if (!window.__g6.on) return orig.apply(this, args);
          const t0 = performance.now();
          try {
            return orig.apply(this, args);
          } finally {
            acc.n++;
            acc.ms += performance.now() - t0;
          }
        };
        hooked[h] = 'hooked';
      }
      const snow0 = w.liteSnow;
      if (fullSnow && w.liteSnow && w.liteSnow !== 'off') {
        w.terrain.setSnowLite(false);
        w.liteSnow = 'off';
      }
      if (tier === 'reached') g.tiers.force('low', g.tiers.tier);
      const s = g.scaler;
      // (Pinned at full size, or at another of RENDER_SCALES by its index, `scaleIdx`: 1 is 0.85; or left free.)
      if (!free) {
        s.frame = () => {};
        s.go(scaleIdx || 0);
      }
      window.__g6stop = false;
      const pin = () => {
        const rr = window.__gs.run;
        if (rr && !rr.sim.s.crashed) {
          const q = rr.sim.s;
          const cc = rr.sim.course;
          q.x = cc.safeX(q.z);
          q.y = cc.ground(q.x, q.z);
          q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * speed) / 2;
          q.vz = speed;
          q.vy = 0;
          q.speed = speed;
          q.grounded = true;
          q.heading = Math.atan2(q.vx, q.vz);
          q.velHeading = q.heading;
          q.invuln = 10;
        }
        if (!window.__g6stop) requestAnimationFrame(pin);
      };
      pin();
      g.run.sim.s.z = from;
      const gl = w.renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        tier: g.tiers.tier,
        mountain: g.mountain && g.mountain.id,
        antialias: gl.getContextAttributes().antialias,
        samples: gl.getParameter(gl.SAMPLES),
        canvas: [w.renderer.domElement.width, w.renderer.domElement.height],
        gpuName: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '',
        timer: !!(g.gpuTimer && g.gpuTimer.available),
        snowAtLoad: snow0,
        hooked,
        charmGates: g.run.sim.charmGates ? g.run.sim.charmGates.map((cg) => Math.round(cg.z)) : null,
        runs: g.save && g.save.data ? g.save.data.runs : null,
      };
    },
    { tier: c.tier, from: c.from, speed: c.speed, fullSnow: c.fullSnow, scaleIdx: c.scaleIdx, free: c.scaler === 'free', hooks: c.hooks },
  );
  const cdp = await ctx.newCDPSession(p);
  if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
  await p.waitForTimeout(c.warm);
  const z0 = await p.evaluate(() => {
    const L = window.__g6;
    L.script.length = 0;
    L.gpu.length = 0;
    L.dt.length = 0;
    L.scale = {};
    L.gs.length = 0;
    L.ds.length = 0;
    for (const k in L.hooks) L.hooks[k] = Object.assign(L.hooks[k], { n: 0, ms: 0 });
    L.on = true;
    return Math.round(window.__gs.run?.sim.s.z ?? -1);
  });
  // (Round 12, the m2 lane, the jobs' first remedy priced: `jobBeside: { cycles, gap }`, a bot job beside the run. The
  // run holds the jobs every frame (app.ts holdJobs(jobsWait(...))); here that hold is let go while the page's own job
  // runs, and a pool job the Daily's size (ten riders, as generateDaily asks) is posted to the bots' kept worker. The
  // frames are kept in turns: `gap` ms with no job, then the job's whole time, `cycles` times, and each kind of turn
  // summed, so the job's cost a frame is read in one page, on the same stretch of minutes, at the page's throttle.)
  let beside = null;
  if (c.jobBeside) {
    const jb = Object.assign({ cycles: 3, gap: 4000, cap: 60000 }, c.jobBeside);
    await p.evaluate(() => {
      const gm = window.__gs.ghosts;
      if (gm.__g6hold) return;
      const orig = gm.holdJobs.bind(gm);
      gm.holdJobs = (on) => orig(window.__g6free ? false : on);
      gm.__g6hold = true;
    });
    const begin = () => p.evaluate(() => { const L = window.__g6; L.script.length = 0; L.gpu.length = 0; L.dt.length = 0; L.gs.length = 0; L.ds.length = 0; L.on = true; });
    const end = () => p.evaluate((th) => { const L = window.__g6; L.on = false; return { script: L.script.map((x) => x / th), gpu: L.gpu.slice(), dt: L.dt.slice(1) }; }, c.throttle);
    const pool = { off: { script: [], gpu: [], dt: [] }, on: { script: [], gpu: [], dt: [] } };
    const jobs = [];
    const add = (k, r) => { for (const x of ['script', 'gpu', 'dt']) pool[k][x].push(...r[x]); };
    for (let k = 0; k < jb.cycles; k++) {
      await begin();
      await p.waitForTimeout(jb.gap);
      add('off', await end());
      await begin();
      const ms = await p.evaluate((cap) => new Promise((res) => {
        const g = window.__gs;
        window.__g6free = true;
        const t0 = performance.now();
        let done = false;
        const fin = (v) => { if (done) return; done = true; window.__g6free = false; res(v); };
        g.ghosts.generatePool(g.daily.seed, 10, 1 + Math.floor(Math.random() * 1e6), 16, 60 * 60 * 3.5).then((riders) => fin({ ms: performance.now() - t0, riders: riders ? riders.length : null }), () => fin({ ms: performance.now() - t0, failed: true }));
        setTimeout(() => fin({ ms: performance.now() - t0, capped: true }), cap);
      }), jb.cap);
      add('on', await end());
      jobs.push(ms);
    }
    const sumOf = (v) => {
      if (!v.length) return null;
      const s = [...v].sort((x, y) => x - y);
      const at = (qq) => s[Math.min(s.length - 1, Math.floor(qq * s.length))];
      return { n: s.length, p50: +at(0.5).toFixed(3), p95: +at(0.95).toFixed(3), mean: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(3), max: +s[s.length - 1].toFixed(2) };
    };
    beside = { jobs };
    for (const k of ['off', 'on']) beside[k] = { script1x: sumOf(pool[k].script), gpu: sumOf(pool[k].gpu), dt: sumOf(pool[k].dt), fps: pool[k].dt.length ? +((1000 * pool[k].dt.length) / pool[k].dt.reduce((x, y) => x + y, 0)).toFixed(1) : null, over50: pool[k].dt.filter((x) => x > 50).length, over34: pool[k].dt.filter((x) => x > 34).length };
  } else if (c.turns) {
    // (Round 12, the m2 lane: `turns: { cycles, gap, setup, on, off }`, two states of the same page in turn, `gap` ms
    // each, `cycles` times, the frames of each state summed: `setup` runs once in the page, then `off` and `on` before
    // each turn (code run in the page). For what one switch costs on the same stretch, in the same minutes: Lanternfall's
    // arches hidden and shown where they stand against the Cloud Sea.)
    const tu = Object.assign({ cycles: 4, gap: 1500 }, c.turns);
    const run = (code) => (code ? p.evaluate((s) => new Function(s)(), code) : null);
    await run(tu.setup);
    const begin = () => p.evaluate(() => { const L = window.__g6; L.script.length = 0; L.gpu.length = 0; L.dt.length = 0; L.gs.length = 0; L.ds.length = 0; L.on = true; });
    const end = () => p.evaluate((th) => { const L = window.__g6; L.on = false; return { script: L.script.map((x) => x / th), gpu: L.gpu.slice(), dt: L.dt.slice(1) }; }, c.throttle);
    const pool = { off: { script: [], gpu: [], dt: [] }, on: { script: [], gpu: [], dt: [] } };
    const add = (k, r) => { for (const x of ['script', 'gpu', 'dt']) pool[k][x].push(...r[x]); };
    const zs = [];
    for (let k = 0; k < tu.cycles; k++) {
      for (const st of k % 2 ? ['on', 'off'] : ['off', 'on']) {
        await run(tu[st]);
        // (A frame for the switch to land before the turn is kept.)
        await p.waitForTimeout(100);
        await begin();
        await p.waitForTimeout(tu.gap);
        const r = await end();
        add(st, r);
        const gs = [...r.gpu].sort((x, y) => x - y);
        zs.push(st + '@' + (await p.evaluate(() => Math.round(window.__gs.run?.sim.s.z ?? -1))) + ':' + (gs.length ? gs[Math.floor(gs.length / 2)].toFixed(2) : '-'));
      }
    }
    const sumOf = (v) => {
      if (!v.length) return null;
      const s = [...v].sort((x, y) => x - y);
      const at = (qq) => s[Math.min(s.length - 1, Math.floor(qq * s.length))];
      return { n: s.length, p50: +at(0.5).toFixed(3), p95: +at(0.95).toFixed(3), mean: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(3), max: +s[s.length - 1].toFixed(2) };
    };
    beside = { turns: zs };
    for (const k of ['off', 'on']) beside[k] = { script1x: sumOf(pool[k].script), gpu: sumOf(pool[k].gpu), dt: sumOf(pool[k].dt), fps: pool[k].dt.length ? +((1000 * pool[k].dt.length) / pool[k].dt.reduce((x, y) => x + y, 0)).toFixed(1) : null, over50: pool[k].dt.filter((x) => x > 50).length };
  } else if (c.toFinish) {
    // (To `toFinish` m short of the line, however long that takes: the window is the whole run from `from`.)
    await p.waitForFunction((short) => { const g = window.__gs; return !g.run || g.phase !== 'run' || g.run.sim.s.z >= g.run.sim.course.finishZ - short; }, c.toFinish, { timeout: 600000, polling: 500 }).catch(() => {});
  } else await p.waitForTimeout(c.seconds * 1000);
  const out = await p.evaluate((throttle) => {
    const L = window.__g6;
    L.on = false;
    window.__g6stop = true;
    const g = window.__gs;
    const sum = (v, k = 1) => {
      if (!v.length) return null;
      const s = v.map((x) => x / k).sort((x, y) => x - y);
      const at = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))];
      return { n: s.length, p50: +at(0.5).toFixed(3), p95: +at(0.95).toFixed(3), mean: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(3), max: +s[s.length - 1].toFixed(2) };
    };
    const dts = L.dt.slice(1);
    return {
      z1: Math.round(g.run?.sim.s.z ?? -1),
      tierNow: g.tiers.tier,
      phaseNow: g.phase,
      script: sum(L.script),
      script1x: sum(L.script, throttle),
      gpu: sum(L.gpu),
      dt: sum(dts),
      fps: dts.length ? +((1000 * dts.length) / dts.reduce((x, y) => x + y, 0)).toFixed(1) : null,
      over50: dts.filter((x) => x > 50).length,
      over17: dts.filter((x) => x > 17.5).length,
      gpuOver17: L.gpu.filter((x) => x > 17.5).length,
      scales: L.scale,
      // (Round 12, the m2 lane: the GPU's frames and the intervals at each size the scaler drew, for the sharp bar free.)
      byScale: Object.fromEntries([...new Set([...L.gs, ...L.ds])].map((k) => [String(k), { gpu: sum(L.gpu.filter((_, i) => L.gs[i] === k)), dt: sum(dts.filter((_, i) => L.ds[i + 1] === k)) }])),
      hooks: Object.fromEntries(Object.entries(L.hooks).map(([k, v]) => [k, { calls: v.n, ms1x: +(v.ms / throttle).toFixed(3), perFrame1x: L.script.length ? +(v.ms / throttle / L.script.length).toFixed(4) : null }])),
      finishZ: g.run ? Math.round(g.run.sim.course.finishZ) : null,
      programs: g.world.renderer.info.programs ? g.world.renderer.info.programs.length : null,
    };
  }, c.throttle);
  if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {});
  // (Round 12, the m2 lane: `coastBench: { gz }`, at 1x after the window: the gate row's coast read (archtags.ts coastTo,
  // q2's e3) timed alone on this run's course. Its table for a gate made once (`build`), then the read a frame makes,
  // from each of the reach's metres in turn (`perCall`, µs). Null on a build without it.)
  let coast = null;
  if (c.coastBench) {
    coast = await p
      .evaluate((gz) => {
        const g = window.__gs;
        const t = g.world && g.world.archTags;
        if (!t || typeof t.coastTo !== 'function' || !g.run) return null;
        const course = g.run.sim.course;
        const builds = [];
        for (let k = 0; k < 20; k++) {
          t.coast = null;
          const t0 = performance.now();
          t.coastTo(course, gz, gz - 200, 200, 30);
          builds.push(performance.now() - t0);
        }
        let s = 0;
        const N = 20000;
        const t1 = performance.now();
        for (let k = 0; k < N; k++) {
          const dz = 1 + (k % 240);
          s += t.coastTo(course, gz, gz - dz, dz, 30);
        }
        const per = ((performance.now() - t1) * 1000) / N;
        t.coast = null;
        builds.sort((x, y) => x - y);
        return { gz, buildMs: +builds[10].toFixed(3), buildMin: +builds[0].toFixed(3), perCallUs: +per.toFixed(3), check: +s.toFixed(1) };
      }, c.coastBench.gz)
      .catch((e) => ({ error: String(e).slice(0, 200) }));
  }
  await p.close();
  return JSON.stringify({ name: c.name, cfg: c, loadMs, meta, z0, errors: errors.slice(0, 20), ...out, coast, beside });
}
