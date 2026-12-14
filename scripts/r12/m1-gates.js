// Round 12, the m1 lane (brief item 4 and "Added at wave B's last merges"): each mountain's first charm gate from run 2,
// by keys and by touch, on the merged release build. q2's sixth sitting's look (shots/r12/q2/probe/scripts/r12/
// q2-look6.js), looped over mountains in one browser so a job warms the origin once:
//   window.__m1g = { base, out, tag, save, ms: [m, ...], touch, mode: 'start' | 'tip575' }
// - mode 'start': for each mountain (`?debug&m=<m>`, the save put back before every load, so each is the save's next
//   run), the title kept, Ride pressed (Space, or a tap on Ride), then riding straight with no input. A still in the
//   run's first 4.5 s and whenever the gate is under 260 m off, as fast as the page gives them, each with the sim's tick
//   read before and after it. Once the gate is met, the stills nearest 3, 2.5, 2, 1.5 and 1 s before it (180 to 60
//   ticks before the tick it was met) and nearest 0.5, 1, 2 and 4 s after the start are kept; the rest are marked to go.
//   When the arch tags were first drawn (world.archTags.nRects) is read from a frame recorder (an init script), with the
//   tags' boxes as drawn, so the row's own lead is measured, not guessed from the stills.
// - mode 'tip575': Lanternfall (m 4) from run 2, its first gate at 575 m and no start hold, the save's boost not learned;
//   at 400 m a cell is lit BY THE SCRIPT (sim.s.lantern = 100, INJECTED, as q2's), then stills when the boost's tip comes,
//   when the gate's tip comes, and 0.2 and 1 s after the gate is met (its check). The tips' layer's words are kept.
// What the console said (errors and warnings) is kept, by the load it came in.
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4916/', out: '', tag: 'gates', save: null, ms: [0], touch: false, mode: 'start' }, (await page.evaluate(() => window.__m1g).catch(() => null)) || {});
  const msgs = [];
  let at = 'load';
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error' || t === 'warning') msgs.push({ at, type: t, text: m.text().slice(0, 300) });
  });
  page.on('pageerror', (e) => msgs.push({ at, type: 'pageerror', text: String(e).slice(0, 300) }));
  const wait = (ms) => page.waitForTimeout(ms);
  if (c.save) await page.addInitScript((s) => localStorage.setItem('ghostsled.save.v1', s), JSON.stringify(c.save));
  // (One recorder a document, if a batch's earlier job left its init script on the page.)
  await page.addInitScript(() => {
    if (window.__m1recOn) return;
    window.__m1recOn = true;
    window.__m1rec = [];
    window.__m1tips = [];
    let n = 0;
    const rec = () => {
      try {
        const g = window.__gs;
        const sim = g && g.run && g.run.sim;
        if (sim && g.phase === 'run') {
          const q = sim.charmGates && sim.charmGates[0];
          const at = g.world && g.world.archTags;
          const tags = at ? at.nRects : -1;
          const last = window.__m1rec[window.__m1rec.length - 1];
          const lane = q ? q.lane : -9;
          const hint = g.hintShown == null ? null : g.hintShown;
          const lit = Math.floor(sim.s.lantern / 100);
          if (!last || last.tags !== tags || last.lane !== lane || last.hint !== hint || last.lit !== lit || sim.tick - last.tick >= 30) {
            const r = { tick: sim.tick, z: Math.round(sim.s.z * 10) / 10, v: Math.round(sim.s.speed * 10) / 10, tags, lane, hint, lit, gz: q ? q.z : null };
            if (tags > 0 && at.rects) r.rects = at.rects.slice(0, tags).map((b) => [Math.round(b.x0), Math.round(b.y0), Math.round(b.x1), Math.round(b.y1)]);
            window.__m1rec.push(r);
          }
          if (n++ % 3 === 0) {
            const el = document.querySelector('.gs-hintlayer');
            const text = el ? el.innerText.replace(/\s+/g, ' ').trim() : '';
            const tl = window.__m1tips[window.__m1tips.length - 1];
            if (!tl || tl.text !== text) window.__m1tips.push({ tick: sim.tick, z: Math.round(sim.s.z), text });
          }
        }
      } catch (e) {
        window.__m1err = String(e);
      }
      requestAnimationFrame(rec);
    };
    requestAnimationFrame(rec);
  });
  const all = { tag: c.tag, mode: c.mode, touch: c.touch, viewport: page.viewportSize(), started: new Date().toISOString(), loads: [], msgs };
  const simNow = () => page.evaluate(() => { const g = window.__gs; const s = g && g.run && g.run.sim; if (!s) return null; const q = s.charmGates[0]; return { tick: s.tick, z: s.s.z, speed: s.s.speed, lane: q ? q.lane : -9, gz: q ? q.z : null, hint: g.hintShown ?? null, lit: Math.floor(s.s.lantern / 100), crashed: s.s.crashed, phase: g.phase }; }).catch(() => null);
  at = 'warm';
  await page.goto(c.base + '?platform=mock', { timeout: 90000 }).catch(() => {});
  await wait(12000);
  for (const m of c.ms) {
    const out = { m, stills: [] };
    all.loads.push(out);
    const pre = `${c.tag}-m${m}`;
    const still = async (name) => {
      const a = await simNow();
      const file = `${pre}-${name}.jpg`;
      await page.screenshot({ path: `${c.out}${file}`, type: 'jpeg', quality: 88 }).catch(() => {});
      const b = await simNow();
      out.stills.push({ name, file, a, b });
      return out.stills[out.stills.length - 1];
    };
    at = `title m${m}`;
    await page.goto(`${c.base}?platform=mock&debug&m=${m}`, { timeout: 90000 }).catch(() => {});
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 60000, polling: 250 }).catch(() => {});
    await wait(3500);
    await page.screenshot({ path: `${c.out}${pre}-title.jpg`, type: 'jpeg', quality: 88 }).catch(() => {});
    out.title = await page.evaluate(() => (document.querySelector('.gs-ui') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 600)).catch(() => '');
    at = `run m${m}`;
    out.presses = 0;
    for (let p = 0; p < 3; p++) {
      out.presses++;
      if (c.touch) {
        const b = (await page.$('.gs9-ride')) || (await page.$('[data-fk="ride"]'));
        const box = b ? await b.boundingBox() : null;
        if (box) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
        else await page.keyboard.press('Space');
      } else await page.keyboard.press('Space');
      const ok = await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run && window.__gs.run.sim, null, { timeout: 10000, polling: 100 }).then(() => true).catch(() => false);
      if (ok) break;
    }
    out.start = await simNow();
    out.gates = await page.evaluate(() => window.__gs.run.sim.charmGates.map((g) => ({ z: g.z, offers: g.offers.slice() }))).catch(() => null);
    const t0 = out.start ? out.start.tick : 0;
    if (c.mode === 'start') {
      let k = 0;
      for (let i = 0; i < 2500; i++) {
        const s = await simNow();
        if (!s || s.crashed || s.lane >= 0 || (s.gz !== null && s.z >= s.gz) || s.phase !== 'run') break;
        if ((s.tick - t0) / 60 < 4.5 || (s.gz !== null && s.gz - s.z < 260)) await still(`f${String(k++).padStart(3, '0')}`);
        else await wait(40);
      }
      await page.waitForFunction(() => { const s = window.__gs && window.__gs.run && window.__gs.run.sim; return !!s && (s.charmGates[0].lane >= 0 || s.s.crashed); }, null, { timeout: 20000, polling: 'raf' }).catch(() => {});
      await wait(300);
      await still('past');
      const rec = await page.evaluate(() => window.__m1rec.splice(0)).catch(() => []);
      out.rec = rec;
      const cross = rec.find((r) => r.lane >= 0);
      const row = rec.find((r) => r.tags > 0);
      out.crossTick = cross ? cross.tick : null;
      out.crossV = cross ? cross.v : null;
      out.gz = cross ? cross.gz : null;
      out.rowTick = row ? row.tick : null;
      out.rowZ = row ? row.z : null;
      out.rowLeadS = cross && row ? (cross.tick - row.tick) / 60 : null;
      const keep = new Set(['past']);
      const nearest = (want) => {
        let best = null;
        for (const st of out.stills) {
          if (!st.a || !st.b || !/^f\d/.test(st.name)) continue;
          const t = (st.a.tick + st.b.tick) / 2;
          if (best === null || Math.abs(t - want) < Math.abs((best.a.tick + best.b.tick) / 2 - want)) best = st;
        }
        return best;
      };
      if (cross) {
        for (const [name, before] of [['3s', 180], ['2.5s', 150], ['2s', 120], ['1.5s', 90], ['1s', 60]]) {
          const best = nearest(cross.tick - before);
          if (best) {
            keep.add(best.name);
            best.keep = (best.keep ? best.keep + ',' : '') + name;
            best.beforeS = (cross.tick - (best.a.tick + best.b.tick) / 2) / 60;
          }
        }
      }
      for (const [name, after] of [['start0.5s', 30], ['start1s', 60], ['start2s', 120], ['start4s', 240]]) {
        const best = nearest(t0 + after);
        if (best) {
          keep.add(best.name);
          best.keep = (best.keep ? best.keep + ',' : '') + name;
          best.afterS = ((best.a.tick + best.b.tick) / 2 - t0) / 60;
        }
      }
      for (const st of out.stills) if (!keep.has(st.name)) st.drop = true;
    } else {
      await page.waitForFunction(() => { const s = window.__gs && window.__gs.run && window.__gs.run.sim; return !!s && (s.s.z >= 400 || s.s.crashed); }, null, { timeout: 60000, polling: 'raf' }).catch(() => {});
      out.lit = await page.evaluate(() => { const s = window.__gs.run.sim; const was = s.s.lantern; if (s.s.lantern < 100) s.s.lantern = 100; return { was, z: s.s.z, injected: true }; }).catch((e) => String(e));
      let boost = false;
      let gate = false;
      let k = 0;
      for (let i = 0; i < 3000; i++) {
        const s = await simNow();
        if (!s || s.crashed) break;
        if (!boost && s.hint === 'dash') {
          boost = true;
          await still('boost-tip');
        }
        if (!gate && s.hint === 'charm') {
          gate = true;
          await wait(250);
          await still('gate-tip');
        }
        if (s.lane >= 0) break;
        if (s.gz !== null && s.gz - s.z < 140 && k < 40) await still(`a${String(k++).padStart(2, '0')}`);
        else await wait(16);
      }
      const t1 = Date.now();
      await wait(200);
      await still('met-0.2s');
      await wait(Math.max(0, 1000 - (Date.now() - t1)));
      await still('met-1s');
      out.rec = await page.evaluate(() => window.__m1rec.splice(0)).catch(() => []);
    }
    out.tips = await page.evaluate(() => window.__m1tips.splice(0)).catch(() => []);
    out.err = await page.evaluate(() => window.__m1err || null).catch(() => null);
    out.end = await simNow();
  }
  all.ended = new Date().toISOString();
  return JSON.stringify(all);
}
