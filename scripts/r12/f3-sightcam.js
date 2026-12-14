// Round 12, f3 (notes/r12-f3.md, "The first gate's place", the critics' p1): the chase lens where the game really puts
// it, frame by frame, over the first gate's row on run 2 (Lanternfall, its gate at 575 m), to hold the lab's sight
// model (scripts/r12/f3-sight.ts) against. Same start as f3-browser.js (the mid-1 save put in by an init script before
// the first load, ?debug&m=4, Space, the hands off after the press). After the press a recorder rides every frame
// (requestAnimationFrame): the sim's tick, the sled (sim x, y, z, speed, airborne), the lens (three.js position, its
// look's direction, FOV, aspect) and what of the chase's own shots stand (camera.ts: the place's set, the vista, the
// marquee, the tumble, the hero frame, the chase's own lift). Stills at the row (three seconds out), 2 s, 1 s and at
// the arches. Returns the frames from 220 m out to the arches, and the tips' layer (.gs-hintlayer) each time its words
// change. Options in window.__f3Cfg (f3-sightcam.sh sets them): query (the mountain and dev switches, ?debug&m=4;
// &firstrun rides the gate at 110 m), input (keys or touch), save (a fixture's save), order (each still again with the
// arches drawn after the Cloud Sea's sheet, a probe of the draw order only), marks ([name, z] stills for a line instead),
// gate (which of the run's gates, 0 the first) and outs (the stills' seconds out, 3, 2 and 1 by default). The follow-up's
// sitting (the arches drawn over the Cloud Sea, e1486c7f) rides with order off: the game as built.
// The critics' recheck2 sitting: each still reads the sim before its screenshot too (before), and gives its seconds out
// from that read (e5). pilot steers with the arrow keys, as a player would, from the sim's own state (carve.js's
// steering): 'street' onto Gablefall's street line from 1,530 to 1,648 m, hands off elsewhere, its key events sent in
// the page each frame; 'path', polled from here, along
// path (x every 2 m from pathZ0, a bot's ride: scripts/r12/f3-cardlab.ts's ride 1, on the roofs) and the roof line's
// lamps. (Tried in the sim first with the same steering: up on the right roofs from 1,100 m, the roof line lit.)
//   playwright-cli -s=r12-f3 --raw run-code --filename=scripts/r12/f3-sightcam.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4934/', out: 'shots/r12/f3/sightcam/', mode: 'keys', input: 'keys', query: '?debug&m=4', save: null, marks: null, order: false, gate: 0, outs: [3, 2, 1], pilot: null, path: null, pathZ0: 0 }, (await page.evaluate(() => window.__f3Cfg).catch(() => null)) || {});
  const msgs = [];
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error' || t === 'warning') msgs.push({ type: t, text: m.text().slice(0, 300) });
  });
  page.on('pageerror', (e) => msgs.push({ type: 'pageerror', text: String(e).slice(0, 300) }));
  const out = { mode: c.mode, stills: [], frames: [], msgs };
  const wait = (ms) => page.waitForTimeout(ms);
  if (c.save) await page.addInitScript((s) => localStorage.setItem('ghostsled.save.v1', s), JSON.stringify(c.save));
  await page.goto(c.base);
  await wait(12000);
  await page.goto(`${c.base}${c.query}`);
  await wait(14000);
  if (c.input === 'touch') {
    const b = await page.$('.gs9-ride');
    const box = b ? await b.boundingBox() : null;
    if (box) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    else await page.touchscreen.tap(195, 700);
  } else await page.keyboard.press('Space');
  // (Past the press: the recorder's evaluate is no longer the page's first gesture.)
  await page.waitForFunction(() => { const g = window.__gs; return !!g && g.phase === 'run' && !!g.run && !!g.run.sim; }, null, { timeout: 40000 }).catch(() => {});
  await page.evaluate((gi) => {
    const g = window.__gs;
    const rec = (window.__f3Frames = []);
    const tips = (window.__f3Tips = []);
    const cam = g.world.cam;
    let n = 0;
    const step = () => {
      const sim = g.run && g.run.sim;
      // (The tips' layer, read every sixth frame and kept when its words change: which tip stood when.)
      if (sim && g.phase === 'run' && n++ % 6 === 0) {
        const el = document.querySelector('.gs-hintlayer');
        const text = el ? el.innerText.replace(/\s+/g, ' ').trim() : '';
        if (!tips.length || tips[tips.length - 1].text !== text) tips.push({ tick: sim.tick, z: Math.round(sim.s.z), text });
      }
      if (sim && g.phase === 'run' && rec.length < 4000) {
        const p = cam.camera.position;
        const d = { x: 0, y: 0, z: 0 };
        const e = cam.camera.matrixWorld.elements;
        d.x = -e[8];
        d.y = -e[9];
        d.z = -e[10];
        const q = sim.charmGates[gi];
        rec.push({
          tick: sim.tick,
          sx: sim.s.x,
          sy: sim.s.y,
          sz: sim.s.z,
          v: sim.s.speed,
          air: !sim.s.grounded,
          cx: p.x,
          cy: p.y,
          cz: -p.z,
          dx: d.x,
          dy: d.y,
          dz: -d.z,
          fov: cam.camera.fov,
          aspect: cam.camera.aspect,
          gz: q ? q.z : -1,
          gx: q ? q.x : 0,
          place: cam.placer && cam.placer.now ? { up: cam.placer.now.up, back: cam.placer.now.back, row: cam.placer.now.row, horizon: cam.placer.now.horizon } : null,
          k: { vista: cam.vistaK, mq: cam.mqK, tumble: cam.tumbleK, hero: cam.heroK, chase: cam.chaseK, air: cam.airK, fall: cam.fallS },
        });
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, c.gate);
  const simNow = () =>
    page.evaluate((gi) => {
      const g = window.__gs;
      const sim = g && g.run && g.run.sim;
      if (!sim) return null;
      const q = sim.charmGates[gi];
      const lines = sim.mx && sim.mx.lines ? sim.mx.lines.map((l) => `${l.ground} ${Math.round(l.lamps[0].z)}-${Math.round(l.lamps[l.lamps.length - 1].z)}`) : null;
      return { tick: sim.tick, z: sim.s.z, x: sim.s.x, speed: sim.s.speed, crashed: !!sim.s.crashed, gate: q ? { z: q.z, lane: q.lane } : null, lines, lineAt: sim.mx ? sim.mx.lineAt : null, lampAt: sim.mx ? sim.mx.lampAt : null, up: +(sim.s.y - sim.course.baseY(sim.s.z)).toFixed(2), grounded: !!sim.s.grounded, card: [...document.querySelectorAll('.gs-mq')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).join(' | '), phase: g.phase };
    }, c.gate).catch(() => null);
  const still = async (name) => {
    const file = `${c.mode}-${name}.png`;
    const before = await simNow();
    await page.screenshot({ path: `${c.out}${file}` }).catch(() => {});
    out.stills.push({ name, file, before, sim: await simNow() });
    // (c.order: the same moment again with the arches drawn after the Cloud Sea's sheet, their renderOrder 3 for two
    // frames, then back to 2. A probe of the draw order only; the game is not changed.)
    if (c.order) {
      const was = await page.evaluate(() => {
        const m = window.__gs.world.charmGates && window.__gs.world.charmGates.mesh;
        if (!m) return null;
        const r = m.renderOrder;
        m.renderOrder = 3;
        return r;
      }).catch(() => null);
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))).catch(() => {});
      const f2 = `${c.mode}-${name}-after.png`;
      await page.screenshot({ path: `${c.out}${f2}` }).catch(() => {});
      out.stills.push({ name: `${name}-after`, file: f2, sim: await simNow(), order: was });
      await page.evaluate((r) => {
        const m = window.__gs.world.charmGates && window.__gs.world.charmGates.mesh;
        if (m && r !== null) m.renderOrder = r;
      }, was).catch(() => {});
    }
  };
  const s0 = await simNow();
  // (c.pilot 'street': the arrow keys' own events sent in the page each frame, from the sim's state, as a held key sends
  // them; the round trip from here was too slow to line up 1.5 m (sitting4's g-street6 passed the line 1.4 m off it).)
  if (c.pilot === 'street') {
    await page.evaluate(() => {
      const g = window.__gs;
      let held = 0;
      const send = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
      const set = (d) => {
        if (d === held) return;
        if (held === 1) send('keyup', 'ArrowRight');
        if (held === -1) send('keyup', 'ArrowLeft');
        if (d === 1) send('keydown', 'ArrowRight');
        if (d === -1) send('keydown', 'ArrowLeft');
        held = d;
      };
      window.__f3Pilot = true;
      const step = () => {
        if (!window.__f3Pilot) return set(0);
        const sim = g.run && g.run.sim;
        if (sim && g.phase === 'run') {
          const s = sim.s;
          const ln = sim.mx && sim.mx.lines.find((l) => l.ground === 'street');
          let d = 0;
          if (ln && s.grounded && s.z >= ln.lamps[0].z - 60 && s.z <= ln.lamps[ln.lamps.length - 1].z + 6) {
            const tx = (z) => sim.course.centerX(z) + ln.side * 1.5;
            const look = s.z + 8 + s.speed * 0.3;
            const err = Math.atan2(tx(look) - s.x, look - s.z) - s.velHeading + (tx(s.z) - s.x) * 0.05;
            d = err > 0.05 ? 1 : err < -0.05 ? -1 : 0;
          }
          set(d);
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  // (c.pilot 'path': the arrow keys from here, from the sim's state each poll, until the marks are done.)
  let piloting = c.pilot === 'path';
  const pilotLog = [];
  const held = new Set();
  const keys = async (want) => {
    for (const k of [...held]) if (!want.includes(k)) { await page.keyboard.up(k).catch(() => {}); held.delete(k); }
    for (const k of want) if (!held.has(k)) { await page.keyboard.down(k).catch(() => {}); held.add(k); }
  };
  const pilot = (async () => {
    let n = 0;
    while (piloting) {
      const d = await page.evaluate(([mode, path, z0]) => {
        const g = window.__gs;
        const sim = g && g.run && g.run.sim;
        if (!sim || g.phase !== 'run') return null;
        const s = sim.s;
        const co = sim.course;
        let tx = null;
        if (mode === 'street') {
          const ln = sim.mx && sim.mx.lines.find((l) => l.ground === 'street');
          if (ln && s.z >= ln.lamps[0].z - 60 && s.z <= ln.lamps[ln.lamps.length - 1].z + 6) tx = (z) => co.centerX(z) + ln.side * 1.5;
        } else if (mode === 'path' && path && s.z >= z0 && s.z < z0 + 2 * (path.length - 1)) {
          tx = (z) => { const i = Math.max(0, Math.min(path.length - 1, Math.round((z - z0) / 2))); return path[i]; };
        }
        // (On the roofs, the roof line's own lamps once it is 40 m out.)
        const roof = mode === 'path' && sim.mx && sim.mx.lines.find((l) => l.ground === 'roof' && s.z >= l.lamps[0].z - 40 && s.z <= l.lamps[l.lamps.length - 1].z + 6);
        if (roof) {
          const L = roof.lamps;
          tx = (z) => { let i = 0; while (i < L.length - 2 && L[i + 1].z < z) i++; const k = Math.max(0, Math.min(1, (z - L[i].z) / (L[i + 1].z - L[i].z))); return L[i].x + (L[i + 1].x - L[i].x) * k; };
        }
        if (!tx) return { z: s.z, x: s.x, keys: [] };
        const look = s.z + 8 + s.speed * 0.3;
        const err = Math.atan2(tx(look) - s.x, look - s.z) - s.velHeading + (tx(s.z) - s.x) * 0.05;
        return { z: s.z, x: s.x, tx: tx(s.z), keys: s.grounded ? (err > 0.05 ? ['ArrowRight'] : err < -0.05 ? ['ArrowLeft'] : []) : [] };
      }, [c.pilot, c.path, c.pathZ0]).catch(() => null);
      if (!d) { await page.waitForTimeout(50); continue; }
      await keys(d.keys);
      if (n++ % 30 === 0) pilotLog.push({ z: Math.round(d.z), x: +d.x.toFixed(2), tx: d.tx === undefined ? null : +d.tx.toFixed(2) });
      await page.waitForTimeout(16);
    }
    await keys([]);
  })();
  // (c.marks: stills where the sled passes each [name, z], for a line rather than the first gate.)
  if (c.marks) {
    for (const [name, z] of c.marks) {
      await page.waitForFunction((z) => { const s = window.__gs && window.__gs.run && window.__gs.run.sim; return !!s && (s.s.z >= z || s.s.crashed || s.finished); }, z, { timeout: 150000 }).catch(() => {});
      await still(name);
    }
    piloting = false;
    await pilot;
    await page.evaluate(() => { window.__f3Pilot = false; }).catch(() => {});
    out.pilot = pilotLog;
    out.tips = await page.evaluate(() => window.__f3Tips || []).catch(() => []);
    return JSON.stringify(out);
  }
  const gz = s0 && s0.gate ? s0.gate.z : 575;
  for (const secs of c.outs) {
    const name = secs === 3 ? 'row' : `in${String(secs).replace('.', '')}`;
    await page.waitForFunction(([z, k]) => { const s = window.__gs && window.__gs.run && window.__gs.run.sim; return !!s && (z - s.s.z <= Math.max(k === 3 ? 36 : 10, s.s.speed * k) || s.s.crashed || s.finished); }, [gz, secs], { timeout: 150000 }).catch(() => {});
    await still(name);
  }
  await page.waitForFunction((z) => { const s = window.__gs && window.__gs.run && window.__gs.run.sim; return !!s && (s.s.z >= z || s.s.crashed || s.finished); }, gz, { timeout: 30000 }).catch(() => {});
  await still('arches');
  piloting = false;
  await pilot;
  const frames = await page.evaluate(() => window.__f3Frames || []).catch(() => []);
  out.frames = frames.filter((f) => f.gz > 0 && f.sz >= f.gz - 220 && f.sz <= f.gz);
  out.tips = await page.evaluate(() => window.__f3Tips || []).catch(() => []);
  return JSON.stringify(out);
}
