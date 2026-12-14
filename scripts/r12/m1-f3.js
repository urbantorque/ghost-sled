// Round 12, the m1 lane (the wave B addendum: f3's stills not yet taken), on the merged release build, the HUD on:
//   window.__m1f = { base, out, tag, save, mode: 'showdown' | 'roof', tier, v }
// The save is put in by an init script before every load; `?debug&m=<m>&tier=<tier>`, Space, then the sled is CARRIED by
// the probe (its x on a line, its y on the ground there, its speed `v`, no falls: b1's pin), so the place is reached
// whatever a hand would do. Every still names that it is a carry.
// - 'showdown' (Lanternfall, m 4): carried down the safe line; once the rider is at `at` m (420), a showdown's start is
//   INJECTED into the run's rival probe ({ type: 'showdown', phase: 'start', markerZ: 720 }, the rival the first of the
//   field whose kind can duel, as ghosts.ts rivalProbe's rule, else the first), so the game's own beat, lens and the
//   marker's draw follow (world.ts showdownFx, charmgates.ts). It is never decided (the injected start is not the
//   watcher's), so the marker stands. Stills at the rider's 425, 460, 500, 560, 620, 680 and 712 m.
// - 'roof' (Gablefall, m 7): carried down the safe line, then from `lead` m short of the stage's roof line (the sim's
//   lamplit line whose ground is 'roof') along its lamps, as b1's pin carries a rider through a line. Stills from 90 m
//   short of the first lamp, at each lamp, and past the last, with the line's card, the lamps and the result as the game
//   draws them.
// The words on screen (the HUD's) at each still, the tips' layer, and the console are kept.
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4916/', out: '', tag: 'f3', save: null, mode: 'showdown', tier: 'high', v: 22, at: 420, markerZ: 720, lead: 60 }, (await page.evaluate(() => window.__m1f).catch(() => null)) || {});
  const msgs = [];
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error' || t === 'warning') msgs.push({ type: t, text: m.text().slice(0, 300) });
  });
  page.on('pageerror', (e) => msgs.push({ type: 'pageerror', text: String(e).slice(0, 300) }));
  const wait = (ms) => page.waitForTimeout(ms);
  if (c.save) await page.addInitScript((s) => localStorage.setItem('ghostsled.save.v1', s), JSON.stringify(c.save));
  const out = { tag: c.tag, mode: c.mode, tier: c.tier, viewport: page.viewportSize(), stills: [], msgs, carried: true };
  const m = c.mode === 'roof' ? 7 : 4;
  await page.goto(c.base + '?platform=mock', { timeout: 90000 }).catch(() => {});
  await wait(12000);
  await page.goto(`${c.base}?platform=mock&debug&m=${m}&tier=${c.tier}`, { timeout: 90000 }).catch(() => {});
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 60000, polling: 250 }).catch(() => {});
  await wait(3500);
  for (let p = 0; p < 3; p++) {
    await page.keyboard.press('Space');
    const ok = await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run && window.__gs.run.sim, null, { timeout: 10000, polling: 100 }).then(() => true).catch(() => false);
    if (ok) break;
  }
  await wait(600);
  out.setup = await page.evaluate((c) => {
    const g = window.__gs;
    const sim = g.run.sim;
    const cc = sim.course;
    let path = (z) => cc.safeX(z);
    let info = {};
    if (c.mode === 'roof') {
      const line = sim.mx && sim.mx.lines.find((l) => l.ground === 'roof');
      if (!line) return { error: 'no roof line on this run', lines: sim.mx ? sim.mx.lines.map((l) => l.ground) : null };
      const lamps = line.lamps;
      const z0 = lamps[0].z - c.lead;
      path = (z) => {
        if (z <= z0) return cc.safeX(z);
        if (z <= lamps[0].z) {
          const k = Math.max(0, Math.min(1, (z - z0) / c.lead));
          return cc.safeX(z) + (lamps[0].x - cc.safeX(z)) * k * k * (3 - 2 * k);
        }
        for (let i = 1; i < lamps.length; i++) if (z <= lamps[i].z) return lamps[i - 1].x + ((lamps[i].x - lamps[i - 1].x) * (z - lamps[i - 1].z)) / (lamps[i].z - lamps[i - 1].z);
        return lamps[lamps.length - 1].x;
      };
      info = { lamps: lamps.map((l) => [Math.round(l.x * 10) / 10, Math.round(l.z), Math.round((l.y ?? 0) * 10) / 10]), lines: sim.mx.lines.map((l) => [l.ground, l.stage, Math.round(l.lamps[0].z)]) };
    } else {
      // (The injected start: the run's own probe asked first, its events kept, the start added once.)
      const run = g.run;
      const probe = run.rivalProbe;
      const tracks = g.ghosts.tracks;
      let rival = tracks.findIndex((t) => t.entry && ['you', 'grudge', 'friend'].includes(t.entry.kind));
      if (rival < 0) rival = 0;
      window.__m1sd = null;
      if (probe) {
        run.rivalProbe = (tick, me) => {
          const evs = probe(tick, me);
          if (!window.__m1sd && me.z >= c.at) {
            window.__m1sd = { tick, z: me.z, rival, markerZ: c.markerZ };
            return [...evs, { type: 'showdown', phase: 'start', rival, markerZ: c.markerZ }];
          }
          return evs;
        };
      }
      info = { probe: !!probe, rival, rivalName: tracks[rival] && tracks[rival].entry ? tracks[rival].entry.name : null, rivalKind: tracks[rival] && tracks[rival].entry ? tracks[rival].entry.kind : null };
    }
    window.__m1on = true;
    const step = () => {
      const r = window.__gs.run;
      if (r && window.__m1on && !r.sim.s.finished) {
        const q = r.sim.s;
        const x = path(q.z);
        q.x = x;
        q.y = cc.ground(x, q.z);
        q.vx = ((path(q.z + 1) - path(q.z - 1)) * c.v) / 2;
        q.vz = c.v;
        q.vy = 0;
        q.speed = c.v;
        q.grounded = true;
        q.heading = Math.atan2(q.vx, q.vz);
        q.velHeading = q.heading;
        q.invuln = 10;
      }
      requestAnimationFrame(step);
    };
    step();
    window.__m1tips = [];
    let n = 0;
    const tip = () => {
      const r = window.__gs.run;
      if (r && n++ % 6 === 0) {
        const el = document.querySelector('.gs-hintlayer');
        const text = el ? el.innerText.replace(/\s+/g, ' ').trim() : '';
        const t = window.__m1tips;
        if (!t.length || t[t.length - 1].text !== text) t.push({ tick: r.sim.tick, z: Math.round(r.sim.s.z), text });
      }
      requestAnimationFrame(tip);
    };
    tip();
    return { z: Math.round(sim.s.z), ...info };
  }, c);
  if (out.setup && out.setup.error) return JSON.stringify(out);
  const marks =
    c.mode === 'roof'
      ? [['card-90', out.setup.lamps[0][1] - 90], ['card-60', out.setup.lamps[0][1] - 60], ['card-30', out.setup.lamps[0][1] - 30], ...out.setup.lamps.map((l, i) => [`lamp${i + 1}`, l[1] + 1]), ['past-15', out.setup.lamps[out.setup.lamps.length - 1][1] + 15], ['past-45', out.setup.lamps[out.setup.lamps.length - 1][1] + 45]]
      : [['sd-425', 425], ['sd-460', 460], ['sd-500', 500], ['sd-560', 560], ['sd-620', 620], ['sd-680', 680], ['sd-712', 712]];
  const words = () =>
    page.evaluate(() => {
      const seen = [];
      for (const el of document.querySelectorAll('.gs-ui *')) {
        if (el.children.length || !el.textContent || !el.textContent.trim()) continue;
        const r = el.getBoundingClientRect();
        const st = getComputedStyle(el);
        if (r.width < 1 || r.height < 1 || st.visibility === 'hidden' || st.display === 'none') continue;
        let o = 1;
        for (let p = el; p; p = p.parentElement) o *= Number(getComputedStyle(p).opacity);
        if (o < 0.05) continue;
        seen.push(el.textContent.replace(/\s+/g, ' ').trim());
      }
      return seen.join(' / ').slice(0, 800);
    }).catch(() => '');
  for (const [name, z] of marks) {
    const ok = await page.waitForFunction((z) => { const r = window.__gs.run; return !r || r.sim.s.z >= z || r.sim.s.finished || window.__gs.phase !== 'run'; }, z, { timeout: 120000, polling: 'raf' }).then(() => true).catch(() => false);
    const a = await page.evaluate(() => { const r = window.__gs.run; return r ? { tick: r.sim.tick, z: Math.round(r.sim.s.z * 10) / 10, y: Math.round(r.sim.s.y * 10) / 10, phase: window.__gs.phase, sd: window.__m1sd } : null; }).catch(() => null);
    const file = `${c.tag}-${name}.jpg`;
    await page.screenshot({ path: `${c.out}${file}`, type: 'jpeg', quality: 90 }).catch(() => {});
    out.stills.push({ name, want: z, ok, at: a, file, words: await words() });
    if (!a || a.phase !== 'run') break;
  }
  out.tips = await page.evaluate(() => window.__m1tips).catch(() => []);
  out.sd = await page.evaluate(() => window.__m1sd).catch(() => null);
  await page.goto('about:blank', { waitUntil: 'commit', timeout: 5000 }).catch(() => {});
  return JSON.stringify(out);
}
