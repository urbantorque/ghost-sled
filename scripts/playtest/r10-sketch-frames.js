// Round 10, the sketch lane: the frames the HUD, first-minute and results prototypes are drawn over, and today's
// game at the same tick for the critics' pairs. Two parts:
//   ride:    a pool rider replayed as the player (?demo=N) on a virtual clock, as stills.js does, so a mark is the same
//            tick on a desk and a phone. At each mark two frames: today's HUD as the game draws it (`-today`), and the
//            canvas alone (`-clean`, the DOM hidden; labels drawn in the canvas stay). Every `every` seconds up to
//            `until` a row of what the run offers there (the next kicker's lip, lights, gates, the race, the HUD's
//            model, the hint the game shows), for the first minute's storyboard.
//   results: a finish as the review takes it (the rider pinned to the safe line and carried to the line), then the
//            results as the game draws them and the scene alone.
//   playwright-cli -s=r10-sketch eval "window.__skCfg = { part: 'ride', tag: 'desk', demo: 9999, marks: [{ name: 't05', t: 5 }] }"
//   playwright-cli -s=r10-sketch --raw run-code --filename=scripts/playtest/r10-sketch-frames.js
async (page) => {
  const c = Object.assign(
    {
      part: 'ride',
      base: 'http://127.0.0.1:4950/',
      out: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/sketch/frames/',
      tag: 'desk',
      save: '',
      m: 0,
      demo: 9999,
      tier: 'high',
      marks: [],
      every: 0.5,
      until: 0,
      quality: 84,
      runs: [],
    },
    (await page.evaluate(() => window.__skCfg).catch(() => null)) || {},
  );
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('error: ' + m.text().slice(0, 300));
  });
  const HIDE = 'body * { visibility: hidden !important; } canvas { visibility: visible !important; }';
  const shootPair = async (name) => {
    const text = await page.evaluate(() => document.body.innerText.replace(/\n{2,}/g, '\n').trim()).catch(() => null);
    await page.screenshot({ path: `${c.out}${c.tag}-${name}-today.jpg`, type: 'jpeg', quality: c.quality }).catch((e) => errors.push('shot: ' + e));
    await page.evaluate((css) => {
      const s = document.createElement('style');
      s.id = '__skHide';
      s.textContent = css;
      document.head.append(s);
    }, HIDE);
    await page.screenshot({ path: `${c.out}${c.tag}-${name}-clean.jpg`, type: 'jpeg', quality: c.quality }).catch((e) => errors.push('shot: ' + e));
    await page.evaluate(() => document.getElementById('__skHide')?.remove());
    return text;
  };
  const url = (save, m, demo, extra = '') =>
    `${c.base}?platform=mock&debug&tier=${c.tier}&autoride=1&m=${m}${demo !== null && demo !== undefined ? `&demo=${demo}` : ''}${save ? `&save=${save}` : ''}${extra}`;

  if (c.part === 'results') {
    const out = [];
    for (const r of c.runs) {
      await page.goto(c.base, { timeout: 120000 });
      await page.evaluate(() => {
        try {
          localStorage.clear();
        } catch {}
      });
      await page.goto(url(r.save, r.m ?? c.m, null), { timeout: 120000 });
      await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 120000 });
      await page.waitForTimeout(3000);
      await page.evaluate(() => {
        window.__pinOn = true;
        const pin = () => {
          const rr = window.__gs.run;
          if (rr && !rr.sim.s.crashed && window.__pinOn) {
            const q = rr.sim.s;
            const cc = rr.sim.course;
            q.x = cc.safeX(q.z);
            q.y = cc.ground(q.x, q.z);
            q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * 30) / 2;
            q.vz = 30;
            q.vy = 0;
            q.speed = 30;
            q.grounded = true;
            q.heading = Math.atan2(q.vx, q.vz);
            q.velHeading = q.heading;
            q.invuln = 10;
          }
          requestAnimationFrame(pin);
        };
        pin();
        const run = window.__gs.run;
        run.sim.s.z = Math.max(run.sim.s.z, (run.sim.course.finishZ ?? 4470) - 90);
      });
      await page.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 60000, polling: 100 }).catch(() => errors.push('no results for ' + r.name));
      await page.evaluate(() => {
        window.__pinOn = false;
      });
      await page.waitForTimeout(r.wait ?? 3800);
      const text = await shootPair(r.name);
      out.push({ name: r.name, save: r.save, mountain: await page.evaluate(() => window.__gs.mountain && window.__gs.mountain.id), text });
    }
    await page.goto('about:blank');
    return JSON.stringify({ part: 'results', tag: c.tag, out, errors });
  }

  // ride: a fresh save is a clean localStorage; a fixture is the dev server's ?save=.
  // (Round 10, the hud lane: a dev server under load can take longer than 30 s to load the game.)
  await page.goto(c.base, { timeout: 120000 });
  await page.evaluate(() => {
    try {
      localStorage.clear();
    } catch {}
  });
  await page.goto(url(c.save, c.m, c.demo), { timeout: 120000 });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 120000 });
  // (Round 10, the hud lane: `field: true` waits, on the real clock, for the field's ghosts to come ready before the
  // virtual clock runs on, so a frame shows the race; on a loaded machine the workers lagged the stepped clock by
  // tens of seconds and the frames showed a race of one.)
  if (c.field) await page.waitForFunction(() => { const g = window.__gs.ghosts; return g && g.fieldSize > 1 && g.tracks.length >= g.fieldSize; }, null, { timeout: 60000, polling: 100 }).catch(() => errors.push('the field was not ready in 60 s'));
  await page.evaluate(() => {
    const app = window.__gs;
    // The HUD's model as the game hands it over, kept for the rows (the DOM is not read for it).
    const ui = app.ui;
    const orig = ui.updateHud.bind(ui);
    ui.updateHud = (m) => {
      window.__skHud = m;
      orig(m);
    };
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
    const live = () => app.run && (app.phase === 'run' || app.phase === 'crashed') ? app.run.sim : null;
    const round = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
    // What lies ahead within `reach` metres: kicker lips, rails, drops, ice, vents, lights (sparks and great ones),
    // gates (a stage's sky gate or a set piece's ring), each as metres ahead.
    const ahead = (sim, reach = 90) => {
      const s = sim.s;
      const o = { lips: [], rails: [], drops: [], ice: [], vents: [], moguls: [], lights: 0, great: 0, gates: [] };
      const ci = Math.floor(s.z / 64);
      for (let k = ci; k <= ci + 2; k++) {
        const ch = sim.course.chunk(k);
        const zn = ch.zones;
        for (const r of zn.ramps) {
          const lip = r.z + r.len - s.z;
          if (lip > 0 && lip <= reach) o.lips.push({ m: round(lip), side: round(r.x - s.x), w: round(r.w), online: !!r.online });
        }
        for (const r of zn.rails) if (r.z0 !== undefined ? r.z0 - s.z > 0 && r.z0 - s.z <= reach : false) o.rails.push(round(r.z0 - s.z));
        for (const d of zn.drops) if (d.z - s.z > 0 && d.z - s.z <= reach) o.drops.push(round(d.z - s.z));
        for (const p of zn.ice) if (p.z0 !== undefined && p.z0 - s.z > 0 && p.z0 - s.z <= reach) o.ice.push(round(p.z0 - s.z));
        for (const v of zn.vents) if (v.z - s.z > 0 && v.z - s.z <= reach) o.vents.push(round(v.z - s.z));
        for (const mg of zn.moguls) if (mg.z0 !== undefined && mg.z0 - s.z > 0 && mg.z0 - s.z <= reach) o.moguls.push(round(mg.z0 - s.z));
        for (const l of ch.lights) if (l.z - s.z > 0 && l.z - s.z <= 60) (l.value >= 3 ? o.great++ : o.lights++);
        for (const g of ch.gates) if (g.z - s.z > 0 && g.z - s.z <= reach) o.gates.push({ m: round(g.z - s.z), ring: g.moment !== undefined });
      }
      o.lips.sort((a, b) => a.m - b.m);
      return o;
    };
    window.__skRow = () => {
      const sim = live();
      if (!sim) return { phase: app.phase };
      const s = sim.s;
      const h = window.__skHud;
      return {
        t: round(sim.tick / 60, 2),
        z: round(s.z),
        speed: round(s.speed),
        grounded: s.grounded,
        air: s.airTicks,
        steer: s.steer,
        action: s.action,
        drifting: s.drifting,
        driftTier: s.driftTier,
        carveTicks: s.carveTicks,
        edge: round(sim.course.edgeExcess(s.x, s.z), 2),
        kicker: app.kickerAhead ? app.kickerAhead(sim) : null,
        lantern: round(s.lantern),
        flow: s.flowLevel,
        hint: app.hintShown ?? null,
        stage: sim.course.stages.findIndex((st) => s.z >= st.z0 && s.z < st.z1),
        hud: h
          ? {
              score: h.score,
              place: h.place,
              next: h.nextGhost ? { name: h.nextGhost.name, gap: round(h.nextGhost.gap), duel: !!h.nextGhost.duel } : null,
              combo: h.combo.active ? { pending: h.combo.pending, mult: h.combo.mult, chain: h.combo.chain, timer: round(h.combo.timer, 2), stake: h.combo.stake ?? null } : null,
              cells: h.lantern.cells,
              charge: round(h.lantern.charge),
              bestIn: h.bestIn ?? null,
            }
          : null,
        ahead: ahead(sim),
      };
    };
    window.__skInfo = () => {
      const sim = live();
      return {
        mood: app.chaos ? app.chaos.mood : null,
        event: app.chaos ? app.chaos.event : null,
        mountain: app.mountain ? app.mountain.id : null,
        finishZ: sim ? sim.course.finishZ : null,
        stages: sim ? sim.course.stages.map((st) => ({ name: st.name, z0: Math.round(st.z0), z1: Math.round(st.z1) })) : null,
        field: app.ghosts ? app.ghosts.tracks.map((t) => t.entry.name) : null,
      };
    };
    // Exact 1/60 s steps until the mark's condition holds (at most n steps a call), keeping a row every `every` s.
    window.__skRows = [];
    let nextRow = 0;
    window.__skTo = (mark, n, every, until) => {
      for (let i = 0; i < n; i++) {
        const sim = live();
        if (!sim) return { end: true, phase: app.phase };
        const s = sim.s;
        const t = sim.tick / 60;
        if (until > 0 && t >= nextRow && t <= until + 1e-6) {
          window.__skRows.push(window.__skRow());
          nextRow += every;
        }
        const past = mark.t !== undefined ? t >= mark.t : mark.z !== undefined ? s.z >= mark.z : mark.fromFinish !== undefined ? s.z >= sim.course.finishZ - mark.fromFinish : true;
        if (past) {
          const cond = mark.until;
          const ok =
            !cond ||
            (cond === 'air' && !s.grounded && s.airTicks > 14) ||
            (cond === 'kick' && s.grounded && app.kickerAhead(sim)) ||
            (cond === 'carve' && s.grounded && (s.carveTicks > 30 || (s.drifting && s.driftTier >= 1))) ||
            (cond === 'combo' && window.__skHud && window.__skHud.combo.active && window.__skHud.combo.mult >= (mark.mult ?? 2) && s.grounded) ||
            (cond === 'land' && s.grounded && s.airTicks === 0) ||
            (cond === 'duel' && window.__skHud && window.__skHud.nextGhost && window.__skHud.nextGhost.duel && Math.abs(window.__skHud.nextGhost.gap) < (mark.gap ?? 8));
          const late = mark.max !== undefined && mark.t !== undefined && t > mark.t + mark.max;
          if (ok || late) return { done: true, t, late: !ok };
        }
        // A far mark is reached in coarse steps (the camera's history differs, which a backdrop does not mind).
        const far = mark.fromFinish !== undefined && s.z < sim.course.finishZ - mark.fromFinish - 80;
        vc.step(far ? 50 : 1000 / 60);
      }
      return { more: true };
    };
  });
  const info = await page.evaluate(() => window.__skInfo());
  const shots = [];
  for (const mark of c.marks) {
    let st;
    do st = await page.evaluate(([mk, ev, un]) => window.__skTo(mk, 240, ev, un), [mark, c.every, c.until]);
    while (st.more);
    if (st.end) {
      errors.push(`the run ended before ${mark.name} (${st.phase})`);
      break;
    }
    const row = await page.evaluate(() => window.__skRow());
    const text = await shootPair(mark.name);
    shots.push({ name: mark.name, late: !!st.late, row, text });
  }
  // The storyboard's rows past the last mark, if `until` reaches further.
  const rows = await page.evaluate(() => window.__skRows);
  await page.goto('about:blank');
  return JSON.stringify({ part: 'ride', tag: c.tag, save: c.save, m: c.m, demo: c.demo, info, shots, rows, errors });
}
