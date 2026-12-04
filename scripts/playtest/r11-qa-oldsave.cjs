// Round 11, the qa lane (item 3): a round 10 save opens on round 11 with its bests, grudges, medals and settings, and
// its personal best's ghost and a Daily's field ride as they did; a record made on round 11 (bit 28 set) rides to the
// same finish. Both release builds, one browser (the real Chrome, headless, Playwright's own profile), a context per
// build.
//   1. Round 10 (`main`): a mid-50 save (moved to today) with its settings set off their defaults is loaded, a run ridden
//      on its mountain (keys, then carried to the line) and today's Daily ridden, all by round 10's own code, so the save
//      is one round 10 wrote. It is exported as round 10 left it. Then its mountain is ridden once more: the field's
//      tracks (each rider's kind, name, length, finish and a hash of its frames) as round 10 lays them.
//   2. Round 11: the exported save put in place. Its data as round 11 reads it, against the export, field by field; the
//      title and the Progress room shot. Its mountain ridden: the field's tracks against round 10's. Today's Daily: its
//      field against round 10's. Then a mountain the save has no best on, ridden to the line (a round 11 record,
//      bit 28), and ridden again: the new best's ghost's finish against the run that set it; the records (round 10's
//      bests and grudge, round 11's new best) are written out for r11-qa-records.ts to replay in both trees.
//   bash scripts/playtest/r11-qa-run.sh r11-qa-old scripts/playtest/r11-qa-oldsave.cjs http://127.0.0.1:4936/ http://127.0.0.1:4935/ <save.json> <out dir/>
const fs = require('fs');
const { launch } = require('./r11-qa-launch.cjs');
const [b10, b11, saveFile, out] = process.argv.slice(2);
const Q = '?platform=mock';
const SETTINGS = { master: 0.6, music: 0.35, sfx: 0.8, quality: 'medium', hints: true, rumble: false };

const TRACKS = () => {
  const G = window.__gs.ghosts;
  const hash = (f) => {
    if (!f) return null;
    let h = 2166136261 >>> 0;
    const u = new Uint32Array(f.buffer, f.byteOffset, f.length);
    for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619) >>> 0;
    return h;
  };
  return (G.tracks || []).map((t) => ({ kind: t.entry.kind, name: t.entry.name, ready: t.ready, ticks: t.ticks, finishTick: t.finishTick, crashTick: t.crashTick, samples: t.samples, pace: t.pace, h: hash(t.frames) }));
};

(async () => {
  const { browser, context: warmCtx } = await launch('qa-chrome-907');
  const opts = JSON.parse(fs.readFileSync(require('path').join(require('./r11-qa-launch.cjs').ROOT, '.playwright', 'qa-chrome-907.config.json'), 'utf8')).browser.contextOptions;
  const R = { notes: [], r10: {}, r11: {} };
  const errors = [];
  const watch = (p, tag) => {
    p.on('pageerror', (e) => errors.push(`${tag} pageerror: ${String(e).slice(0, 200)}`));
    p.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') errors.push(`${tag} ${m.type()}: ${m.text().slice(0, 200)}`);
    });
  };
  const ready = (p) => p.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming && !(window.__gs.ui.title && window.__gs.ui.title.travelling) && Array.from(document.querySelectorAll('[data-fk="ride"]')).some((e) => e.checkVisibility() && !e.closest('[inert]')), null, { timeout: 120000, polling: 200 });
  const click = async (p, sel) => {
    const b = await p.evaluate((sel) => {
      const e = Array.from(document.querySelectorAll(sel)).find((x) => x.checkVisibility() && !x.closest('[inert]'));
      if (!e) return null;
      e.scrollIntoView({ block: 'nearest' });
      const q = e.getBoundingClientRect();
      return { x: q.x + q.width / 2, y: q.y + q.height / 2 };
    }, sel);
    if (!b) return false;
    await p.mouse.click(b.x, b.y);
    return true;
  };
  const fieldReady = (p) => p.waitForFunction(() => window.__gs.phase === 'run' && window.__gs.ghosts && window.__gs.ghosts.tracks.length > 0 && window.__gs.ghosts.tracks.every((t) => t.ready), null, { timeout: 60000, polling: 100 }).then(() => true).catch(() => false);
  const rideToLine = async (p, keysS = 4) => {
    const t0 = Date.now();
    let k = 0;
    while (Date.now() - t0 < keysS * 1000) {
      const key = k++ % 2 ? 'KeyD' : 'KeyA';
      await p.keyboard.down(key);
      await p.waitForTimeout(350);
      await p.keyboard.up(key);
      await p.waitForTimeout(250);
    }
    await p.evaluate(() => {
      window.__qaPin = true;
      const loop = () => {
        const rr = window.__gs.run;
        if (rr && window.__qaPin && window.__gs.phase === 'run') {
          const q = rr.sim.s, cc = rr.sim.course;
          q.x = cc.safeX(q.z); q.y = cc.ground(q.x, q.z);
          q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * 30) / 2; q.vz = 30; q.vy = 0; q.speed = 30; q.grounded = true;
          q.heading = Math.atan2(q.vx, q.vz); q.velHeading = q.heading; q.invuln = 10;
        }
        if (window.__qaPin) requestAnimationFrame(loop);
      };
      loop();
      const r = window.__gs.run;
      r.sim.s.z = Math.max(r.sim.s.z, (r.sim.course.finishZ ?? r.sim.course.length ?? 4470) - 300);
    });
    const ok = await p.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 60000, polling: 200 }).then(() => true).catch(() => false);
    await p.evaluate(() => { window.__qaPin = false; });
    const run = await p.evaluate(() => {
      const r = window.__gs.run;
      const s = r && r.sim;
      return s ? { tick: s.tick, finishTick: s.s.finishTick, score: s.score, finished: s.finished, mech: r.mech ?? null } : null;
    }).catch(() => null);
    await p.waitForTimeout(3500);
    return { ok, run };
  };
  const home = async (p) => {
    if (await click(p, '[data-fk="home"]')) await ready(p).catch(() => {});
    await p.waitForTimeout(1500);
  };
  const daily = async (p, tag) => {
    // The Daily and Cup room, its Pick the Daily, then Ride.
    if (!(await click(p, '[data-fk="door-events"]'))) return { note: 'no events door' };
    const picked = await p.waitForFunction(() => Array.from(document.querySelectorAll('[data-fk="choose-daily"]')).some((e) => e.checkVisibility()), null, { timeout: 60000, polling: 200 }).then(() => true).catch(() => false);
    await p.screenshot({ path: `${out}${tag}-room-daily.png` });
    if (!picked || !(await click(p, '[data-fk="choose-daily"]'))) return { note: 'no Pick the Daily' };
    await p.waitForTimeout(800);
    await ready(p).catch(() => {});
    await p.waitForTimeout(1200);
    await click(p, '[data-fk="ride"]');
    const ok = await fieldReady(p);
    const tracks = await p.evaluate(TRACKS);
    const mode = await p.evaluate(() => ({ mountain: window.__gs.mountain.id, mode: window.__gs.mode ?? null }));
    const ride = await rideToLine(p, 2);
    await p.screenshot({ path: `${out}${tag}-daily-results.png` });
    return { ok, mode, tracks, ride };
  };

  try {
    for (const u of [b10, b11]) {
      const w = await warmCtx.newPage();
      await w.goto(u + Q, { timeout: 120000 }).catch(() => {});
      await w.waitForTimeout(12000);
      await w.close();
    }
    await warmCtx.close();

    // ------------------------------------------------ 1. round 10 writes the save
    const S = JSON.parse(fs.readFileSync(saveFile, 'utf8'));
    S.settings = { ...S.settings, ...SETTINGS };
    const c10 = await browser.newContext(opts);
    const p = await c10.newPage();
    watch(p, 'r10');
    await p.goto(b10 + Q, { timeout: 120000 });
    await p.evaluate((s) => { localStorage.clear(); localStorage.setItem('ghostsled.save.v1', s); }, JSON.stringify(S));
    await p.goto('about:blank');
    await p.goto(b10 + Q, { timeout: 120000 });
    await ready(p);
    await p.waitForTimeout(2000);
    R.r10.mountain = await p.evaluate(() => window.__gs.mountain.id);
    R.r10.settingsRead = await p.evaluate(() => window.__gs.save.data.settings);
    await click(p, '[data-fk="ride"]');
    await fieldReady(p);
    R.r10.run1Tracks = await p.evaluate(TRACKS);
    R.r10.run1 = await rideToLine(p);
    await p.screenshot({ path: `${out}r10-run1-results.png` });
    await home(p);
    R.r10.daily = await daily(p, 'r10');
    await home(p);
    await p.evaluate(() => window.__gs.save.flush());
    const exported = await p.evaluate(() => localStorage.getItem('ghostsled.save.v1'));
    fs.writeFileSync(`${out}r10-save.json`, exported);
    // The same mountain once more on round 10: the field as round 10 lays it from the save it wrote.
    const mtn = R.r10.mountain;
    const chipTo = async (pg, id) => {
      const cur = await pg.evaluate(() => window.__gs.mountain.id);
      if (cur === id) return true;
      const ok = await pg.evaluate((id) => {
        const el = Array.from(document.querySelectorAll('.gs9-chip')).find((e) => e.checkVisibility() && e.dataset.fk === 'm-' + id);
        if (!el) return false;
        el.setAttribute('data-qa', 'chip');
        return true;
      }, id);
      if (ok) await click(pg, '[data-qa="chip"]');
      await pg.waitForFunction((id) => window.__gs.mountain.id === id, id, { timeout: 60000, polling: 200 }).catch(() => {});
      await ready(pg).catch(() => {});
      await pg.waitForTimeout(1200);
      return (await pg.evaluate(() => window.__gs.mountain.id)) === id;
    };
    R.r10.backTo = await chipTo(p, mtn);
    await click(p, '[data-fk="ride"]');
    await fieldReady(p);
    R.r10.run2Tracks = await p.evaluate(TRACKS);
    await p.screenshot({ path: `${out}r10-run2-field.png` });
    await c10.close();

    // ------------------------------------------------ 2. round 11 reads it
    const c11 = await browser.newContext(opts);
    const q = await c11.newPage();
    watch(q, 'r11');
    await q.goto(b11 + Q, { timeout: 120000 });
    await q.evaluate((s) => { localStorage.clear(); localStorage.setItem('ghostsled.save.v1', s); }, exported);
    await q.goto('about:blank');
    await q.goto(b11 + Q, { timeout: 120000 });
    await ready(q);
    await q.waitForTimeout(2500);
    await q.screenshot({ path: `${out}r11-title.png` });
    const read = await q.evaluate(() => JSON.parse(JSON.stringify(window.__gs.save.data)));
    fs.writeFileSync(`${out}r11-read.json`, JSON.stringify(read));
    const E = JSON.parse(exported);
    const diff = [];
    for (const k of new Set([...Object.keys(E), ...Object.keys(read)])) {
      const a = JSON.stringify(E[k]);
      const b = JSON.stringify(read[k]);
      if (a !== b) diff.push({ key: k, r10: a === undefined ? null : a.slice(0, 400), r11: b === undefined ? null : b.slice(0, 400) });
    }
    R.r11.saveDiff = diff;
    R.r11.mountain = await q.evaluate(() => window.__gs.mountain.id);
    if (await click(q, '[data-fk="door-progress"]')) {
      await q.waitForTimeout(1600);
      await q.screenshot({ path: `${out}r11-progress.png` });
      await q.keyboard.press('Backspace');
      await q.waitForTimeout(900);
    }
    R.r11.onMtn = await chipTo(q, mtn);
    await click(q, '[data-fk="ride"]');
    await fieldReady(q);
    R.r11.run1Tracks = await q.evaluate(TRACKS);
    await q.screenshot({ path: `${out}r11-run1-field.png` });
    R.r11.run1 = await rideToLine(q);
    await home(q);
    R.r11.daily = await daily(q, 'r11');
    await home(q);
    // A mountain with no best in the save: a round 11 record set there, then its ghost.
    const fresh = await q.evaluate(() => {
      const d = window.__gs.save.data;
      const ids = Array.from(document.querySelectorAll('.gs9-chip:not(.is-locked)')).filter((e) => e.checkVisibility()).map((e) => (e.dataset.fk || '').replace(/^m-/, ''));
      return ids.find((id) => id && !d.best[id]) || null;
    });
    R.r11.freshMountain = fresh;
    if (fresh && (await chipTo(q, fresh))) {
      await click(q, '[data-fk="ride"]');
      await fieldReady(q);
      R.r11.freshRun = await rideToLine(q);
      R.r11.freshBest = await q.evaluate((id) => window.__gs.save.data.best[id] || null, fresh);
      await click(q, '[data-fk="again"]');
      await fieldReady(q);
      R.r11.freshAgainTracks = await q.evaluate(TRACKS);
      await q.screenshot({ path: `${out}r11-fresh-again-field.png` });
    } else R.notes.push('no mountain without a best to ride');
    await c11.close();

    // The records for the replays in both trees.
    const recs = [];
    for (const [k, v] of Object.entries(E.best || {})) if (v && v.record) recs.push({ label: `r10 best ${k}`, record: v.record, time: v.time ?? null, score: v.score ?? null });
    for (const [k, v] of Object.entries(E.grudge || {})) if (v && v.record) recs.push({ label: `r10 grudge ${k} ${v.name}`, record: v.record, score: v.score ?? null });
    if (R.r11.freshBest && R.r11.freshBest.record) recs.push({ label: `r11 best ${fresh}`, record: R.r11.freshBest.record, time: R.r11.freshBest.time ?? null, score: R.r11.freshBest.score ?? null });
    fs.writeFileSync(`${out}records.json`, JSON.stringify(recs));
  } catch (e) {
    R.notes.push('error: ' + String(e).slice(0, 400));
  } finally {
    await browser.close();
  }
  R.errors = errors;
  fs.writeFileSync(`${out}oldsave.json`, JSON.stringify(R, null, 1));
  console.log(JSON.stringify({ notes: R.notes, errors: errors.length, diff: (R.r11.saveDiff || []).map((d) => d.key) }));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
