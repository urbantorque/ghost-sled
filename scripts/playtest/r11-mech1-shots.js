// Round 11, the mech1 lane: the lamplit line and the ghosts' gift as a player meets them, in stills. Rides one run with
// a pilot in the page that takes each mountain's own line (Course.lineFor for a skilled rider), goes for the lamplit
// lines (and pops off a Gullhaven lip), and closes on a ghost ahead when no line is near; shoots the line's card as it
// comes up, the lamps half taken, its result, a ghost glowing in gift reach and the gift itself. `rules: 'r10'` rides
// round 10's rules (?r10rules) for the critic's "without" set.
//   playwright-cli -s=r11-mech1 eval "window.__mechCfg = { base: 'http://127.0.0.1:4930/', out: 'C:/.../shots/r11/mech1/stills/', m: 0, tag: 'desk' }"
//   playwright-cli -s=r11-mech1 --raw run-code --filename=scripts/playtest/r11-mech1-shots.js
async (page) => {
  const cfg = { m: 0, tier: 'high', out: 'shots/', tag: 'desk', lines: 2, rules: 'r11', maxS: 160, frames: false, ...((await page.evaluate(() => window.__mechCfg).catch(() => null)) || {}) };
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.evaluate(() => { try { localStorage.clear(); } catch {} }).catch(() => {});
  const rules = cfg.rules === 'r10' ? '&r10rules' : '&lamps';
  await page.goto(`${cfg.base}?platform=mock&debug&autoride=1&m=${cfg.m}&tier=${cfg.tier}${rules}`);
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 60000 });
  await page.evaluate(() => {
    const app = window.__gs;
    const run = app.run;
    const sim = run.sim;
    const c = sim.course;
    const rider = { x: 0, y: 0, z: 0, v: 0, skill: 0.85, nerve: 0.8 };
    const lineX = (ln, z) => {
      const ls = ln.lamps;
      if (z <= ls[0].z) return ls[0].x;
      for (let k = 1; k < ls.length; k++) if (z <= ls[k].z) return ls[k - 1].x + ((ls[k].x - ls[k - 1].x) * (z - ls[k - 1].z)) / (ls[k].z - ls[k - 1].z);
      return ls[ls.length - 1].x;
    };
    window.__mechPilot = { target: 'line' };
    // (Every line the page shows that says a gift, with the run's clock: the gift's words go up and come down within a
    // second among the pass's own race words, quicker than a still can be asked for.)
    window.__lights = [];
    new MutationObserver((ms) => {
      for (const m of ms) for (const n of m.addedNodes) {
        const t = n.textContent || '';
        if (t.includes('Light from')) window.__lights.push({ t: sim.tick / 60, text: t.trim() });
      }
    }).observe(document.body, { childList: true, subtree: true });
    run.input = {
      sample: () => {
        const s = sim.s;
        const m = sim.mx;
        const look = s.z + 4 + s.speed * 0.35;
        rider.x = s.x; rider.y = s.y; rider.z = s.z; rider.v = s.speed;
        let tx = c.lineFor(look, rider);
        let action = false;
        const ln = m && m.lineAt < m.lines.length && m.lampAt >= 0 ? m.lines[m.lineAt] : null;
        const toLine = ln ? ln.lamps[Math.max(0, m.lampAt)].z - s.z : Infinity;
        const onRow = ln && ln.ground === 'roof' ? s.y - c.baseY(s.z) > 2 && (s.x - c.centerX(s.z)) * ln.side > 4 : true;
        if (ln && toLine < 130 && toLine > -3 && onRow) {
          tx = lineX(ln, look);
          window.__mechPilot.target = 'line';
          if (ln.ground === 'lip') action = s.grounded && s.z > ln.lamps[1].z - 2 && s.z < ln.lamps[2].z - 8.5;
        } else if (!ln || toLine > 250) {
          // A ghost ahead within 30 m: close on it, for its gift.
          let best = null;
          for (const [, p] of app.ghostPoses) {
            if (!p || p.done || p.finished || p.fall) continue;
            const ahead = p.z - s.z;
            if (ahead > 0.5 && ahead < 30 && Math.abs(p.x - c.safeX(p.z)) < c.halfWidth(p.z) - 2 && (!best || ahead < best.ahead)) best = { ahead, x: p.x };
          }
          if (best) {
            tx = best.x;
            window.__mechPilot.target = 'ghost';
          } else window.__mechPilot.target = 'line';
        }
        if (!s.grounded) return { steer: 4, action: false };
        const err = Math.atan2(tx - s.x, look - s.z) - s.velHeading;
        return { steer: Math.max(0, Math.min(8, Math.round(4 + err * 14))), action };
      },
    };
  });
  const shots = [];
  // (A strip's frames as JPEG: a PNG of the frame took most of a 300 ms beat to write.)
  const shoot = async (name) => {
    const strip = /-f\d\d$/.test(name);
    const file = `${cfg.out}${cfg.tag}-m${cfg.m}-${cfg.rules}-${name}.${strip ? 'jpg' : 'png'}`;
    await page.screenshot(strip ? { path: file, type: 'jpeg', quality: 88 } : { path: file });
    shots.push(file.split('/').pop());
  };
  const state = () => page.evaluate(() => {
    const app = window.__gs;
    const sim = app.run?.sim;
    const m = sim?.mx;
    const card = [...document.querySelectorAll('.gs-mq')].map((e) => e.textContent).join(' | ');
    return sim ? { z: sim.s.z, t: sim.tick / 60, crashed: sim.s.crashed, finished: sim.finished, lineAt: m ? m.lineAt : -1, lampAt: m ? m.lampAt : -1, lines: m ? m.lines.length : 0, lit: m ? m.stats.lit : 0, out: m ? m.stats.out : 0, gifts: m ? m.gifts : sim.stats.steals, card, phase: app.phase } : null;
  });
  const t0 = Date.now();
  let done = 0;
  let seenNear = -1;
  let seenLamps = -1;
  let lastLit = 0;
  let lastOut = 0;
  let lastGift = 0;
  let glowShot = false;
  let shotLights = 0;
  const log = [];
  // (frames: a strip through each line, every 300 ms from its card to just past its result.)
  let strip = -1;
  let stripN = 0;
  let stripAt = 0;
  let stripEnd = 0;
  while (Date.now() - t0 < cfg.maxS * 1000) {
    const st = await state();
    if (!st || st.phase !== 'run' || st.crashed || st.finished) break;
    if (cfg.frames && strip >= 0 && Date.now() - stripAt >= 300 && (stripEnd === 0 || Date.now() < stripEnd)) {
      stripAt = Date.now();
      await shoot(`line${strip}-f${String(stripN++).padStart(2, '0')}`);
    }
    if (cfg.frames && stripEnd > 0 && Date.now() >= stripEnd) {
      strip = -1;
      stripEnd = 0;
    }
    if (st.card.includes('Lamplit line') && seenNear !== st.lineAt) {
      seenNear = st.lineAt;
      if (cfg.frames) {
        strip = st.lineAt;
        stripN = 0;
        stripAt = 0;
        stripEnd = 0;
      }
      await shoot(`line${st.lineAt}-near`);
      log.push({ at: 'near', ...st });
    }
    if (st.lampAt >= 2 && seenLamps !== st.lineAt) {
      seenLamps = st.lineAt;
      await shoot(`line${st.lineAt}-lamps`);
      log.push({ at: 'lamps', ...st });
    }
    if (st.lit > lastLit || st.out > lastOut) {
      const what = st.lit > lastLit ? 'lit' : 'out';
      lastLit = st.lit;
      lastOut = st.out;
      if (cfg.frames && strip >= 0) stripEnd = Date.now() + 700;
      await page.waitForTimeout(120);
      await shoot(`line${st.lineAt - (what === 'lit' ? 1 : 0)}-${what}`);
      log.push({ at: what, ...(await state()) });
      if (++done >= cfg.lines && !cfg.frames) break;
      if (done >= cfg.lines && cfg.frames) {
        for (let i = 0; i < 3; i++) {
          await page.waitForTimeout(300);
          await shoot(`line${strip}-f${String(stripN++).padStart(2, '0')}`);
        }
        break;
      }
    }
    // (stripZ: a strip every 300 ms while the rider is inside [z0, z1]: the same stretch on a run without the line.)
    if (cfg.stripZ && st.z >= cfg.stripZ[0] && st.z <= cfg.stripZ[1] && Date.now() - stripAt >= 300) {
      stripAt = Date.now();
      await shoot(`z${cfg.stripZ[0]}-f${String(stripN++).padStart(2, '0')}`);
    }
    if (cfg.stripZ && st.z > cfg.stripZ[1] && glowShot) break;
    if (!glowShot) {
      const near = await page.evaluate(() => {
        const app = window.__gs;
        const s = app.run.sim.s;
        for (const [, p] of app.ghostPoses) if (p && !p.done && p.z - s.z > 2 && p.z - s.z < 6 && Math.abs(p.x - s.x) < 1.6) return true;
        return false;
      });
      if (near) {
        glowShot = true;
        await shoot('gift-reach');
      }
    }
    const lights = await page.evaluate(() => window.__lights.length);
    if (lights > shotLights && shotLights < 2) {
      shotLights = lights;
      await shoot(`giftline${lights}`);
    }
    if (st.gifts > lastGift) {
      lastGift = st.gifts;
      if (lastGift <= 2) {
        // (The gift's line goes up with its pass, a few ticks on: shoot as it shows, within a second.)
        await page.waitForFunction(() => document.body.innerText.includes('Light from'), null, { timeout: 1000, polling: 'raf' }).catch(() => null);
        await shoot(`gift${lastGift}`);
        await page.waitForTimeout(250);
        await shoot(`gift${lastGift}b`);
        log.push({ at: 'gift', ...st });
      }
    }
    await page.waitForTimeout(40);
  }
  const end = await state();
  const draws = await page.evaluate(() => window.__gs.world?.renderer?.info?.render?.calls ?? null).catch(() => null);
  const lightsSaid = await page.evaluate(() => window.__lights).catch(() => null);
  return JSON.stringify({ cfg: { m: cfg.m, tag: cfg.tag, rules: cfg.rules }, end, log, lightsSaid, shots, draws, errors });
}
