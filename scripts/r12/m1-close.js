// Round 12, the m1 lane (R6, the finish critic): b1's close-finish probe (scripts/playtest/r12-b1-close.js, below) with
// two changes, so a critic sees a finish as a player does: the HUD is left on (`hud: true`, the default here), and the
// strip starts before the line: once the line is `pre[0]` seconds off (by the pace's own tick to reach it), the run is
// stepped a tick a frame and a frame shot at each of `pre` seconds before the line (m1-pre-<n>), then the frames after it
// as before. Frames are JPEG. Labelled as a probe's carry wherever its strips are shown: the rider is paced, not ridden.
//   playwright-cli -s=r12-m1 eval "window.__clCfg = { base, out, m: 0, gaps: [null, 0.2, -0.3], rider: 3 }"
//
// Round 12, the b1 lane (notes/r12-b1.md, R3): a real close finish, and its test. The game's code is untouched; the
// probe only carries the rider. A run on a fixture save (`?save=mid-50`: the field's riders ride their own records and
// never read you) is carried down the safe line from the start, its pace set every frame so you cross the line `gap`
// seconds before the field rider asked for (`rider`: its place in the field by finish, 0 the first) crosses it (a
// negative gap: after). The first job of a list, `gap: null`, rides alone at 30 m/s from 650 m out (no rider near).
// Everything past the line is the game's own: the sim's finish, the director's close finish, its beat, the eased clock
// that poses the ghosts, the results' wait. On a virtual clock (r11-course0-sp.js's: 100 ms a frame until the line is
// five seconds off, then a tick a frame), each frame after the line is read (the eased clock, the rider's ghost, the
// phase) and frames are shot at set times after the line, the HUD's DOM hidden.
// (Your own best can not stand in: a record is replayed from its inputs, and a carried run's inputs alone crash.)
// (The critics' review: `save: 'fresh'` rides a very first run, whose pacers read you and re-time as you ride, pacer.ts.
// Each frame also reads the world's flash and the finish lens's photo weight: the flashes a close finish throws, when,
// and how long the photo frames the other rider. `live: true` aims each frame at the raced rider's finish as the game
// now predicts it, not its record's: a reader re-times as you ride, so its record's finish is not where it crosses. The
// field's finishes are kept at the line and six seconds on, to show whether the game's pick could still move.)
// (The critics' second recheck: `beside: true` carries you, over the last 250 m, `lat` metres beside the raced rider's
// own line as its ghost rides it, not beside the safe line, and over the last 90 m at its speed, so the rider is still
// beside you after the line, not left behind by a pace set to make the tick. Each frame also
// reads where you and the point the photo frames fall across the frame: `you` and `them`, -1 to 1 of the half width,
// you off the world's riderScreen, the other rider through the game's lens.)
//   playwright-cli -s=r12-b1 eval "window.__clCfg = { base, out, m: 0, gaps: [null, 0.2, -0.3, 1.5], rider: 3, reduced: false }"
//   playwright-cli -s=r12-b1 --raw run-code --filename=scripts/playtest/r12-b1-close.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4952/', out: '', tier: 'high', m: 0, save: 'mid-50', live: false, beside: false, rider: 3, from: 650, lat: 2.5, gaps: [null, 0.2], reduced: false, hud: true, pre: [3, 2, 1, 0.5], at: [0.3, 0.8, 1.4, 2.2] }, (await page.evaluate(() => window.__clCfg).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await page.emulateMedia({ reducedMotion: c.reduced ? 'reduce' : 'no-preference' });
  await page.goto(c.base);
  await page.evaluate(() => {
    try {
      localStorage.clear();
    } catch {}
  });
  const runs = [];
  const jobs = c.gaps;
  for (let j = 0; j < jobs.length; j++) {
    const gap = jobs[j];
    await page.goto(`${c.base}?platform=mock&debug&save=${c.save}&tier=${c.tier}&autoride=1&m=${c.m}`);
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 180000 });
    if (gap !== null) {
      // (Your ghost's record is read in while the run starts.)
      await page.waitForFunction(() => window.__gs.ghosts.tracks.filter((t) => t.ready && t.finishTick >= 0).length >= 3, null, { timeout: 30000 }).catch(() => {});
    }
    if (!c.hud) await page.addStyleTag({ content: 'body * { visibility: hidden !important; } canvas { visibility: visible !important; }' });
    const setup = await page.evaluate(([gap, from, lat, rider, live, beside]) => {
      const g = window.__gs;
      const vc = { t: performance.now(), q: [], timers: [], id: 1 };
      performance.now = () => vc.t;
      window.requestAnimationFrame = (cb) => {
        vc.q.push(cb);
        return vc.id++;
      };
      window.cancelAnimationFrame = () => {};
      window.setTimeout = (fn, ms, ...a) => {
        const id = vc.id++;
        vc.timers.push({ id, at: vc.t + (Number(ms) || 0), fn: typeof fn === 'function' ? () => fn(...a) : () => {} });
        return id;
      };
      window.clearTimeout = (id) => {
        vc.timers = vc.timers.filter((x) => x.id !== id);
      };
      vc.step = (dt) => {
        vc.t += dt;
        const due = vc.timers.filter((x) => x.at <= vc.t);
        if (due.length) vc.timers = vc.timers.filter((x) => x.at > vc.t);
        for (const x of due) {
          try {
            x.fn();
          } catch (e) {
            console.error(e);
          }
        }
        const q = vc.q;
        vc.q = [];
        for (const cb of q) cb(vc.t);
      };
      window.__clvc = vc;
      // (The finish's beat as the director hands it on: the probe reads it, the app gets it unchanged.)
      window.__finBeat = null;
      const step = g.director.step.bind(g.director);
      g.director.step = (fr) => {
        const out = step(fr);
        for (const b of out.beats) if (b.type === 'finish') window.__finBeat = JSON.parse(JSON.stringify(b));
        return out;
      };
      const sim = g.run.sim;
      const cc = sim.course;
      const line = cc.finishZ;
      const field = g.ghosts.tracks.filter((t) => t.ready && t.finishTick >= 0).sort((a, b) => a.finishTick - b.finishTick);
      const you = gap === null ? null : field[Math.min(rider, field.length - 1)] || null;
      const want = you ? you.finishTick - Math.round(gap * 60) : -1;
      // (Beside the raced rider's line only for the last 250 m: ridden off the safe line from the start, five runs in ten
      // of the first batch went down on the way and the app started the next.)
      const x0 = (z) => {
        const k = Math.max(0, Math.min(1, (z - (line - 250)) / 120));
        const pose = beside && you ? g.ghostPoses.get(you.entry.id) : null;
        if (pose) return cc.safeX(z) + (pose.x + lat - cc.safeX(z)) * k * k * (3 - 2 * k);
        return cc.safeX(z) + (you ? lat * k * k * (3 - 2 * k) : 0);
      };
      window.__pin = { on: true, line, want, field: field.map((t) => [t.entry.name, t.finishTick]), track: live && you ? you : null, raced: beside && you ? you : null, gapTicks: gap === null ? 0 : Math.round(gap * 60) };
      const pinStep = () => {
        const r = window.__gs.run;
        const p = window.__pin;
        if (r && p.on && r.sim.s.z < line - 1.5 && !r.sim.s.finished) {
          const q = r.sim.s;
          if (p.track && p.track.finishTick >= 0) p.want = p.track.finishTick - p.gapTicks;
          // (Paced each frame to reach the line on the tick asked; 30 m/s with no ghost to race.)
          const left = p.want > 0 ? (p.want - r.sim.tick) / 60 : 0;
          let v = p.want > 0 && left > 0.05 ? Math.max(16, Math.min(48, (line - q.z) / left)) : p.want > 0 ? 48 : 30;
          // (`beside`: over the last 90 m, at the raced rider's own speed, held `gap` seconds of it ahead, so it is still
          // beside you after the line, not left behind by a pace set to make the tick.)
          const gp = p.raced ? window.__gs.ghostPoses.get(p.raced.entry.id) : null;
          if (gp && line - q.z < 90 && gp.speed > 1) v = Math.max(12, Math.min(48, gp.speed + ((p.gapTicks / 60) * gp.speed - (q.z - gp.z)) * 1.5));
          q.x = x0(q.z);
          q.y = cc.ground(q.x, q.z);
          q.vx = ((x0(q.z + 1) - x0(q.z - 1)) * v) / 2;
          q.vz = v;
          q.vy = 0;
          q.speed = v;
          q.grounded = true;
          q.heading = Math.atan2(q.vx, q.vz);
          q.velHeading = q.heading;
          q.invuln = 10;
        }
        requestAnimationFrame(pinStep);
      };
      pinStep();
      if (!you) sim.s.z = line - from;
      return { tick: sim.tick, z: Math.round(sim.s.z), line, you: you ? { id: you.entry.id, name: you.entry.name, finishTick: you.finishTick } : null, want, field: window.__pin.field };
    }, [gap, c.from, j % 2 ? c.lat : -c.lat, c.rider, !!c.live, !!c.beside]);
    await page.evaluate((p) => (window.__m1pre = p), Math.max(...c.pre));
    // Step to the line, then read every frame for six seconds of real time.
    const log = await page.evaluate(() => {
      const g = window.__gs;
      const vc = window.__clvc;
      let guard = 0;
      // (Fast while the line is more than five seconds off; a tick a frame after.)
      // (Three ticks a frame while far, not six: the pin holds the sled once a frame. A run that ends any other way, or a
      // new run the app starts after one, stops the ride and says so.)
      const run0 = g.run;
      // (m1: stop once the line is pre seconds off; the ticks before it are stepped and shot from node.)
      const left = () => (window.__pin.want > 0 ? (window.__pin.want - g.run.sim.tick) / 60 : (window.__pin.line - g.run.sim.s.z) / Math.max(1, g.run.sim.s.speed));
      while (g.run === run0 && g.phase === 'run' && !g.run.sim.s.finished && left() > window.__m1pre + 0.05 && guard++ < 40000) vc.step(g.run.sim.s.z < window.__pin.line - 5 * Math.max(16, g.run.sim.s.speed) ? 50 : 1000 / 60);
      const same = g.run === run0;
      return { finished: !!(same && g.run.sim.s.finished), tick: same ? g.run.sim.tick : -1, ended: same ? g.phase : 'a new run', z: same ? Math.round(g.run.sim.s.z) : null };
    });
    // (m1: the seconds before the line, a tick a frame, a frame at each of pre.)
    const preShots = [];
    {
      const want = [...c.pre].sort((a, b) => b - a);
      for (let k = 0; k < 60 * 8 && want.length; k++) {
        const st = await page.evaluate(() => {
          const g = window.__gs;
          if (!g.run || g.phase !== 'run' || g.run.sim.s.finished) return { done: true };
          const left = window.__pin.want > 0 ? (window.__pin.want - g.run.sim.tick) / 60 : (window.__pin.line - g.run.sim.s.z) / Math.max(1, g.run.sim.s.speed);
          return { done: false, left, tick: g.run.sim.tick, z: g.run.sim.s.z };
        });
        if (st.done) break;
        if (st.left <= want[0] + 1e-6) {
          const n = c.pre.length - want.length + 1;
          await page.screenshot({ path: `${c.out}${String(j).padStart(2, '0')}-m1-pre-${n}.jpg`, type: 'jpeg', quality: 88 });
          preShots.push({ n, want: want[0], left: Math.round(st.left * 1000) / 1000, tick: st.tick });
          want.shift();
        }
        await page.evaluate(() => window.__clvc.step(1000 / 60));
      }
      await page.evaluate(() => {
        const g = window.__gs;
        const vc = window.__clvc;
        const run0 = g.run;
        let guard = 0;
        while (g.run === run0 && g.phase === 'run' && !g.run.sim.s.finished && guard++ < 2000) vc.step(1000 / 60);
      });
      log.finished = await page.evaluate(() => !!(window.__gs.run && window.__gs.run.sim.s.finished));
    }
    await page.evaluate((id) => (window.__raced = id), setup.you ? setup.you.id : null);
    const tag = gap === null ? 'solo' : `gap${gap >= 0 ? '+' : ''}${gap.toFixed(2)}`;
    const name = `${String(j).padStart(2, '0')}-${tag}`;
    const frames = [];
    const shotsAt = [...c.at];
    let t = 0;
    let shot = 0;
    const meta = await page.evaluate(() => {
      const g = window.__gs;
      const d = g.director;
      return { finishTick: g.run.sim.s.finishTick, close: d.close || null, beat: window.__finBeat, readers: g.ghosts.readers, tracksAtLine: g.ghosts.tracks.filter((t) => t.ready).map((t) => [t.entry.id, t.entry.name, t.entry.reads ? 1 : 0, t.finishTick]) };
    });
    // (A frame a little before the line: the shot asked at a negative time is taken now.)
    if (shotsAt[0] < 0) {
      await page.screenshot({ path: `${c.out}${name}-${++shot}.jpg`, type: 'jpeg', quality: 88 });
      shotsAt.shift();
    }
    for (let k = 0; k < 6 * 60; k++) {
      const f = await page.evaluate(() => {
        const g = window.__gs;
        window.__clvc.step(1000 / 60);
        // (Today's build has no eased clock of its own: the sim's tick stands for it there.)
        const fc = g.director.finish || { tick: g.run ? g.run.sim.tick : 0, raw: g.run ? g.run.sim.tick : 0, rate: 1, lag: 0 };
        const you = window.__raced == null ? null : [...g.ghosts.tracks].find((t) => t.entry.id === window.__raced);
        const pose = you ? g.ghostPoses.get(you.entry.id) : null;
        const w = g.world;
        const ph = w.cam.photo;
        const them = ph ? ph.clone().project(w.cam.camera).x : null;
        const yx = (w.riderScreen.x / w.width) * 2 - 1;
        const dx = pose && g.run ? Math.round((pose.x - g.run.sim.s.x) * 100) / 100 : null;
        return { you: Math.round(yx * 1000) / 1000, them: them === null ? null : Math.round(them * 1000) / 1000, dx, phase: g.phase, tick: fc.tick, raw: fc.raw, rate: Math.round(fc.rate * 1000) / 1000, lag: Math.round(fc.lag * 1000) / 1000, gz: pose ? Math.round(pose.z * 10) / 10 : null, done: pose ? !!pose.done : null, flash: Math.round((g.world.flash || 0) * 1000) / 1000, photo: g.world.cam.winLook ? Math.round(g.world.cam.winLook.photo * 1000) / 1000 : null };
      });
      t += 1 / 60;
      frames.push({ t: Math.round(t * 1000) / 1000, ...f });
      if (shotsAt.length && t >= shotsAt[0] - 1e-6) {
        shotsAt.shift();
        await page.screenshot({ path: `${c.out}${name}-${++shot}.jpg`, type: 'jpeg', quality: 88 });
      }
    }
    const tracksAfter = await page.evaluate(() => window.__gs.ghosts.tracks.filter((t) => t.ready).map((t) => [t.entry.id, t.finishTick]));
    // The checks, from the frames.
    const resultsAt = frames.find((f) => f.phase === 'results')?.t ?? null;
    const ghostOver = frames.find((f) => f.gz !== null && f.gz >= setup.line)?.t ?? null;
    const minRate = Math.min(...frames.filter((f) => f.phase !== 'results').map((f) => f.rate));
    const under04 = frames.filter((f) => f.rate < 0.4).length / 60;
    // (A flash: a frame whose flash rose by more than 0.1 on the one before; the eased clock's tick there.)
    const flashes = frames.filter((f, i) => i > 0 && f.flash > frames[i - 1].flash + 0.1).map((f) => ({ t: f.t, tick: f.tick, flash: f.flash }));
    const photoOn = frames.filter((f) => f.photo > 0.05);
    const youMax = photoOn.length ? Math.max(...photoOn.map((f) => Math.abs(f.you))) : null;
    const themIn = frames.find((f) => f.them !== null && Math.abs(f.them) < 1)?.t ?? null;
    const photo = photoOn.length ? { from: photoOn[0].t, to: photoOn[photoOn.length - 1].t, max: Math.max(...photoOn.map((f) => f.photo)) } : null;
    const ghostTick = (() => {
      const i = frames.findIndex((f) => f.gz !== null && f.gz >= setup.line);
      return i >= 0 ? frames[i].tick : null;
    })();
    runs.push({ name, gap, setup, preShots, ride: log, finished: log.finished, finishTick: meta.finishTick, close: meta.close, beatClose: meta.beat ? meta.beat.close || null : null, readers: meta.readers, tracksAtLine: meta.tracksAtLine, tracksAfter, resultsAt, ghostOver, ghostTick, flashes, photo, youMax, themIn, minRate, under04: Math.round(under04 * 100) / 100, frames: frames.filter((_, i) => i % 6 === 0) });
  }
  await page.goto('about:blank', { waitUntil: 'commit', timeout: 5000 }).catch(() => {});
  return JSON.stringify({ reduced: c.reduced, runs, errors });
}
