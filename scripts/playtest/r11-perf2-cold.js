// Round 11, the perf2 lane: round 10 smooth2's cold-probe.js (a first visit on a cold program cache, timed from
// navigation; see that file), with the run's first frames named. From the run's start to its 40th frame, and any frame
// over 80 ms after Ride: each frame's gap, the time spent in a few of the game's methods (wrapped as the app is made),
// in WebGL's uploads and draws, and the Long Animation Frame that held it (its scripts, its render and its blocking time).
//   playwright-cli -s=<session> eval "window.__coldCfg = { base: 'http://127.0.0.1:4921/r11-perf2/', ride: 'asap' }"
//   playwright-cli -s=<session> --raw run-code --filename=scripts/playtest/r11-perf2-cold.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4910/', q: '', ride: 'asap', seconds: 10, to: [], save: null, from: null, hold: 3, limit: 90 }, (await page.evaluate(() => window.__coldCfg).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  // (A save reaches the origin's storage without the game loading: the route answers a JSON path on the origin.)
  if (c.save) {
    await page.route('**/__cold-save.json', (r) => r.fulfill({ path: c.save, contentType: 'application/json' }));
    await page.goto(c.base + '__cold-save.json', { timeout: 60000 });
    await page.evaluate((from) => {
      const s = JSON.parse(document.body.innerText);
      if (from) s.mountain = from;
      localStorage.setItem('ghostsled.save.v1', JSON.stringify(s));
    }, c.from);
    await page.unroute('**/__cold-save.json');
  }
  await page.addInitScript(() => {
    const C = (window.__C = { d: [], marks: {}, links: 0, waits: [], share: [], big: [] });
    const pend = [];
    const P = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype;
    if (P) {
      const lp = P.linkProgram;
      P.linkProgram = function (...a) {
        C.links++;
        // (A big program's link, timed to its completion in the frame loop: the longest chain of a cold load, named.)
        let fsLen = 0;
        try {
          // (The longer of its two sources, read from the page's own copy: asking a shader's type waits on the GPU process.)
          for (const sh of this.getAttachedShaders(a[0]) || []) fsLen = Math.max(fsLen, (this.getShaderSource(sh) || '').length);
        } catch {}
        const out = lp.apply(this, a);
        if (fsLen > 20000) pend.push({ gl: this, p: a[0], fsLen, t0: performance.now() });
        return out;
      };
      // (Any ask of the driver that waited: a compile the page did wait on after all.)
      for (const name of ['getProgramParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getShaderParameter']) {
        const f = P[name];
        P[name] = function (...a) {
          const t0 = performance.now();
          const r = f.apply(this, a);
          const d = performance.now() - t0;
          if (d > 30 && C.waits.length < 50) C.waits.push([+(t0 / 1000).toFixed(2), Math.round(d), name]);
          return r;
        };
      }
    }
    // (Round 11, perf2: time in WebGL's uploads and draws, and in the wrapped methods, frame by frame.)
    const acc = (C.acc = {});
    const add = (k, d) => { acc[k] = (acc[k] || 0) + d; };
    if (P) {
      for (const name of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texStorage2D', 'bufferData', 'bufferSubData', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'compileShader', 'linkProgram', 'readPixels', 'clientWaitSync', 'getError']) {
        const f = P[name];
        if (!f) continue;
        P[name] = function (...a) { const t0 = performance.now(); const r = f.apply(this, a); add('gl.' + name, performance.now() - t0); add('#' + name, 1); return r; };
      }
    }
    const wrap = (o, path, label) => {
      if (!o) return;
      const f = o[path];
      if (typeof f !== 'function' || f.__w) return;
      const g = function (...a) { const t0 = performance.now(); const r = f.apply(this, a); add(label, performance.now() - t0); return r; };
      g.__w = true;
      o[path] = g;
    };
    let wrapped = false;
    C.rf = [];
    C.loaf = [];
    // (Round 11, perf2: the programs new in a run's first frames: [the run frame that first saw it, three's type, name, the
    // custom uniforms its fragment shader declares]. What came before the run is taken in silently from the click on.)
    const known = new WeakSet();
    C.np = [];
    try {
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 60 && C.loaf.length < 200) C.loaf.push({ t: +(e.startTime / 1000).toFixed(3), dur: Math.round(e.duration), block: Math.round(e.blockingDuration), render: Math.round(e.startTime + e.duration - e.renderStart), style: e.styleAndLayoutStart ? Math.round(e.startTime + e.duration - e.styleAndLayoutStart) : 0, scripts: e.scripts.map((s) => [s.invoker, s.sourceFunctionName, Math.round(s.duration), Math.round(s.forcedStyleAndLayoutDuration), s.sourceCharPosition]) }); }).observe({ type: 'long-animation-frame', buffered: true });
    } catch {}
    let runFrames = -1;
    const mark = (k) => {
      if (C.marks[k] === undefined) C.marks[k] = +(performance.now() / 1000).toFixed(3);
    };
    window.__coldMark = mark;
    let last = performance.now();
    let booted = false;
    const f = (t) => {
      for (let i = pend.length - 1; i >= 0; i--) {
        const e = pend[i];
        let ok = true;
        try {
          ok = e.gl.getProgramParameter(e.p, 0x91b1);
        } catch {}
        if (ok) {
          C.big.push([+(e.t0 / 1000).toFixed(2), +((performance.now() - e.t0) / 1000).toFixed(2), e.fsLen]);
          pend.splice(i, 1);
        }
      }
      const a = window.__gs;
      const ph = a ? a.phase : 'boot';
      const w = a && a.world;
      const dt = t - last;
      if (!wrapped && w && a.world) {
        wrapped = true;
        wrap(a, 'startRun', 'app.startRun');
        wrap(a, 'frameRun', 'app.frameRun');
        wrap(w, 'frame', 'world.frame');
        wrap(w, 'holdUnready', 'world.holdUnready');
        wrap(w, 'beginRun', 'world.beginRun');
        wrap(w, 'updateChunks', 'world.updateChunks');
        wrap(w.post, 'render', 'post.render');
        wrap(w.renderer, 'render', 'renderer.render');
        wrap(w.renderer, 'compile', 'renderer.compile');
        wrap(w.renderer, 'compileAsync', 'renderer.compileAsync');
        wrap(w.lakeMirror, 'update', 'lakeMirror.update');
        wrap(w.setPieces, 'update', 'setPieces.update');
        wrap(w.ghosts, 'update', 'ghosts.update');
        // (The first press's handler, app.ts: askRide and the sound's unlock.)
        wrap(a, 'askRide', 'app.askRide');
        wrap(a.audio, 'unlock', 'audio.unlock');
        wrap(a.audio, 'buildCore', 'audio.buildCore');
        wrap(a.audio, 'create', 'audio.create');
        wrap(a, 'ride', 'app.ride');
      }
      if (ph === 'run' && runFrames < 0) runFrames = 0;
      if (w && (C.marks.click !== undefined || runFrames >= 0) && runFrames < 6) {
        for (const p of w.renderer.info.programs || []) {
          if (known.has(p)) continue;
          known.add(p);
          if (runFrames < 0 || C.np.length >= 60) continue;
          let us = '';
          try {
            const fs = w.renderer.getContext().getShaderSource(p.fragmentShader) || '';
            us = [...fs.matchAll(/uniform\s+\w+\s+(u[A-Z]\w*)/g)].slice(0, 6).map((m) => m[1]).join(',');
          } catch {}
          C.np.push([runFrames, p.type, p.name || '', us]);
        }
      }
      if (C.marks.click !== undefined || runFrames >= 0) {
        if ((runFrames >= 0 && runFrames < 40) || dt > 80) {
          const o = {};
          for (const k in acc) o[k] = k[0] === '#' ? acc[k] : +acc[k].toFixed(1);
          C.rf.push([+(t / 1000).toFixed(3), Math.round(dt), ph, runFrames, o]);
        }
        if (runFrames >= 0) runFrames++;
      }
      for (const k in acc) delete acc[k];
      if (dt > 100) C.d.push([+(t / 1000).toFixed(2), Math.round(dt), ph, !!(w && w.warming)]);
      last = t;
      if (w) {
        // (The wait's share, where the build has it (world.warmProgress), every quarter second while it runs.)
        if (typeof w.warmProgress === 'function' && w.warming && (!C.share.length || t / 1000 - C.share[C.share.length - 1][0] >= 0.25)) C.share.push([+(t / 1000).toFixed(2), +w.warmProgress().toFixed(3)]);
        if (!booted && w.warming) booted = true;
        if (booted && !w.warming) mark('warm');
        if (w.renderer.domElement.style.opacity === '1') mark('shown');
      }
      if (document.querySelector('[data-fk="ride"]')) mark('rideInPage');
      if (ph === 'run') mark('run');
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  const tNav = Date.now();
  await page.goto(`${c.base}?platform=mock${c.q}`, { waitUntil: 'commit', timeout: 120000 });
  await page.waitForFunction(() => document.querySelector('[data-fk="ride"]'), null, { timeout: c.limit * 1000, polling: 50 }).catch(() => errors.push('no Ride in the page'));
  const at = () => page.evaluate(() => +(performance.now() / 1000).toFixed(3));
  const marks = {};
  const veils = [];
  if (c.to.length) {
    await page.waitForFunction(() => window.__C.marks.warm !== undefined, null, { timeout: c.limit * 1000, polling: 100 }).catch(() => errors.push('no warm'));
    const names = { pinecrest: 'Pinecrest', frostfang: 'Frostfang', ember: 'Ember', sakura: 'Sakura', lanternfall: 'Lanternfall', oldrun: 'Old Run', gullhaven: 'Gullhaven', gablefall: 'Gablefall' };
    for (const to of c.to) {
      await page.waitForTimeout(c.hold * 1000);
      const clickAt = await at();
      await page.locator('button.gs9-chip', { hasText: names[to] }).first().click({ timeout: 10000 }).catch((e) => errors.push('chip: ' + String(e).slice(0, 120)));
      await page.waitForTimeout(300);
      await page.waitForFunction(() => !document.querySelector('.gs-t-veil:not([hidden])') && !window.__gs.world.warming, null, { timeout: c.limit * 1000, polling: 50 }).catch(() => errors.push('veil stayed: ' + to));
      const goneAt = await at();
      veils.push({ to, now: await page.evaluate(() => window.__gs.mountain.id), clickAt, goneAt, veil: +(goneAt - clickAt).toFixed(2) });
    }
    await page.waitForTimeout(2000);
  } else if (c.ride !== null) {
    if (typeof c.ride === 'number') await page.waitForFunction((s) => performance.now() / 1000 >= s, c.ride, { timeout: c.limit * 1000, polling: 50 });
    await page.locator('[data-fk="ride"]').first().waitFor({ state: 'visible', timeout: c.limit * 1000 }).catch(() => {});
    marks.click = await at();
    await page.evaluate(() => window.__coldMark('click')).catch(() => {});
    await page.locator('[data-fk="ride"]').first().click({ timeout: c.limit * 1000 }).catch((e) => errors.push('ride: ' + String(e).slice(0, 120)));
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run', null, { timeout: c.limit * 1000, polling: 20 }).catch(() => errors.push('no run'));
    // (The run's own pilot from the coverage probe: it rides down the line, so the run's frames are a run's.)
    await page.evaluate(() => {
      const a = window.__gs;
      const sim = a.run && a.run.sim;
      if (!sim) return;
      const cc = sim.course;
      a.run.input = { sample: () => { const s = sim.s; if (!s.grounded) return { steer: 4, action: false }; const look = s.z + 4 + s.speed * 0.35; const err = Math.atan2(cc.safeX(look) - s.x, look - s.z) - s.velHeading + (cc.safeX(s.z) - s.x) * 0.08; return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action: sim.tick > 240 && sim.tick % 240 < 18 }; } };
    }).catch(() => {});
    await page.waitForTimeout(c.seconds * 1000);
  } else {
    // (`ride: null`: a load to the title's compile done and no more; a warm run's first load.)
    await page.waitForFunction(() => window.__C.marks.warm !== undefined, null, { timeout: c.limit * 1000, polling: 100 }).catch(() => errors.push('no warm'));
    await page.waitForTimeout(1500);
  }
  const r = await page.evaluate(() => {
    const C = window.__C;
    const ff = performance.getEntriesByName('gs-first-frame')[0];
    const a = window.__gs;
    return { rf: C.rf, loaf: C.loaf, np: C.np, marks: { firstFrame: ff ? +(ff.startTime / 1000).toFixed(3) : null, ...C.marks }, long: C.d, waits: C.waits, big: C.big.sort((x, y) => x[0] - y[0]), share: C.share, shareBack: C.share.filter((x, i) => i > 0 && x[1] < C.share[i - 1][1]).length, links: C.links, programs: a && a.world ? (a.world.renderer.info.programs || []).length : null, tier: a && a.tiers ? a.tiers.tier : null, phase: a && a.phase, mountain: a && a.mountain && a.mountain.id };
  });
  const over100 = (to) => r.long.filter((x) => x[0] <= to).length;
  const runEnd = r.marks.run !== undefined ? r.marks.run + c.seconds : null;
  return JSON.stringify({ cfg: { ...c, save: c.save ? '(given)' : null }, wall: Date.now() - tNav, ...r, marks: { ...r.marks, ...marks }, veils, over100ToRun10: runEnd ? over100(runEnd) : null, errors: errors.slice(0, 30) });
}
