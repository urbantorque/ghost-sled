// Round 12, the qa lane (item 3): a round 11 save opens on round 12, keeps its bests marked as the old rules' until
// beaten (DECISIONS 454 item 2, 467: save.ts oldRules reads replay.ts isWindowRecord), and rides; round 11's records
// replay alike; a new run's record carries bit 30 and replays to its own hash. Round 11's r11-qa-oldsave.cjs, one round
// on. Both release builds, one browser (the real Chrome, headless, Playwright's own profile), a context per build.
//   1. Round 11 (6cf26432): a mid-50 save (moved to today) with its settings off their defaults is loaded, a run ridden
//      on its mountain (keys for 20 s, the record and the live sim's hash taken there, then carried to the line) and
//      today's Daily ridden, all by round 11's own code, so the save is one round 11 wrote. It is exported as left.
//   2. Round 12: the export put in place. Its data as round 12 reads it, against the export, field by field. The mark:
//      every mountain chip's name for readers (title.chip.bestOldAria), Ride's words, and Details after a run. Its
//      mountain ridden (the field's tracks), then the title again; today's Daily; then a mountain the save has no best
//      on, ridden by keys for 20 s (the record and the live hash taken), carried to the line (a new best), and again.
//   The records (round 11's bests and grudges, the new best, the two live snapshots) are written for qa-records.ts.
//   bash scripts/playtest/r11-qa-run.sh r12-qa-old node scripts/r12/qa-oldsave.cjs http://127.0.0.1:4947/ http://127.0.0.1:4946/ <save.json> <out dir/>
const fs = require('fs');
const path = require('path');
const { launch, ROOT } = require('../playtest/r11-qa-launch.cjs');
const [b11, b12, saveFile, out] = process.argv.slice(2);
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
  return (G.tracks || []).map((t) => ({ kind: t.entry.kind, name: t.entry.name, ready: t.ready, ticks: t.ticks, finishTick: t.finishTick, crashTick: t.crashTick, h: hash(t.frames) }));
};
// The run's record as the game would write it (run.ts toRecord), its typed arrays as plain arrays, and the live sim's
// tick and hash in the same task.
const SNAP = () => {
  const r = window.__gs.run;
  const rec = r.toRecord('QA');
  return { rec: JSON.parse(JSON.stringify(rec, (k, v) => (ArrayBuffer.isView(v) ? { __u8: Array.from(v) } : v))), hash: r.sim.hash(), tick: r.sim.tick, finished: !!r.sim.finished, m: window.__gs.mountain.id };
};
const MARK = () => {
  const chips = Array.from(document.querySelectorAll('.gs9-chip')).filter((e) => e.checkVisibility()).map((e) => ({ fk: e.dataset.fk || '', aria: e.getAttribute('aria-label') || '' }));
  const ride = Array.from(document.querySelectorAll('[data-fk="ride"]')).find((e) => e.checkVisibility());
  return { chips, ride: ride ? ride.innerText.replace(/\s+/g, ' ').trim() : null, rideAria: ride ? ride.getAttribute('aria-label') : null };
};

(async () => {
  const { browser, context: warmCtx } = await launch('qa-chrome-907');
  const opts = JSON.parse(fs.readFileSync(path.join(ROOT, '.playwright', 'qa-chrome-907.config.json'), 'utf8')).browser.contextOptions;
  const R = { notes: [], r11: {}, r12: {} };
  const errors = [];
  const other = { r11: 0, r12: 0 };
  const watch = (p, tag) => {
    p.on('pageerror', (e) => errors.push(`${tag} pageerror: ${String(e).slice(0, 200)}`));
    p.on('console', (m) => {
      if (m.text().startsWith('[platform]')) return;
      if (m.type() === 'error' || m.type() === 'warning') errors.push(`${tag} ${m.type()}: ${m.text().slice(0, 200)}`);
      else other[tag]++;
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
  const keys = async (p, s) => {
    const t0 = Date.now();
    let k = 0;
    while (Date.now() - t0 < s * 1000) {
      const ph = await p.evaluate(() => window.__gs.phase).catch(() => '');
      if (ph !== 'run' && ph !== 'crashed') break;
      const key = k++ % 2 ? 'KeyD' : 'KeyA';
      await p.keyboard.down(key);
      await p.waitForTimeout(350);
      await p.keyboard.up(key);
      await p.waitForTimeout(250);
    }
  };
  const rideToLine = async (p, keysS = 4) => {
    await keys(p, keysS);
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
      return s ? { tick: s.tick, finishTick: s.s.finishTick, score: s.score, finished: s.finished } : null;
    }).catch(() => null);
    await p.waitForTimeout(3500);
    return { ok, run };
  };
  const home = async (p) => {
    if (await click(p, '[data-fk="home"]')) await ready(p).catch(() => {});
    await p.waitForTimeout(1500);
  };
  const detailsText = async (p, tag) => {
    if (!(await click(p, '[data-fk="details"]'))) return null;
    await p.waitForTimeout(1400);
    await p.screenshot({ path: `${out}${tag}-details.png` });
    const t = await p.evaluate(() => { const e = Array.from(document.querySelectorAll('.gs9-det')).find((x) => x.checkVisibility()); return e ? e.innerText.replace(/\s+/g, ' ').trim().slice(0, 1500) : null; }).catch(() => null);
    await p.keyboard.press('Backspace');
    await p.waitForTimeout(900);
    return t;
  };
  const daily = async (p, tag) => {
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
    const mode = await p.evaluate(() => ({ mountain: window.__gs.mountain.id }));
    const ride = await rideToLine(p, 2);
    await p.screenshot({ path: `${out}${tag}-daily-results.png` });
    return { ok, mode, tracks, ride };
  };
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
  const snaps = [];

  try {
    for (const u of [b11, b12]) {
      const w = await warmCtx.newPage();
      await w.goto(u + Q, { timeout: 120000 }).catch(() => {});
      await w.waitForTimeout(12000);
      await w.close();
    }
    await warmCtx.close();

    // ------------------------------------------------ 1. round 11 writes the save
    const S = JSON.parse(fs.readFileSync(saveFile, 'utf8'));
    S.settings = { ...S.settings, ...SETTINGS };
    const c11 = await browser.newContext(opts);
    const p = await c11.newPage();
    watch(p, 'r11');
    await p.goto(b11 + Q, { timeout: 120000 });
    await p.evaluate((s) => { localStorage.clear(); localStorage.setItem('ghostsled.save.v1', s); }, JSON.stringify(S));
    await p.goto('about:blank');
    await p.goto(b11 + Q, { timeout: 120000 });
    await ready(p);
    await p.waitForTimeout(2000);
    R.r11.mountain = await p.evaluate(() => window.__gs.mountain.id);
    await click(p, '[data-fk="ride"]');
    await fieldReady(p);
    R.r11.run1Tracks = await p.evaluate(TRACKS);
    await keys(p, 20);
    const s11 = await p.evaluate(SNAP).catch((e) => ({ error: String(e).slice(0, 200) }));
    snaps.push({ label: 'r11 live run (keys 20 s)', ...s11 });
    R.r11.run1 = await rideToLine(p, 0);
    await p.screenshot({ path: `${out}r11-run1-results.png` });
    await home(p);
    R.r11.daily = await daily(p, 'r11');
    await home(p);
    await p.evaluate(() => window.__gs.save.flush());
    const exported = await p.evaluate(() => localStorage.getItem('ghostsled.save.v1'));
    fs.writeFileSync(`${out}r11-save.json`, exported);
    await c11.close();

    // ------------------------------------------------ 2. round 12 reads it
    const c12 = await browser.newContext(opts);
    const q = await c12.newPage();
    watch(q, 'r12');
    await q.goto(b12 + Q, { timeout: 120000 });
    await q.evaluate((s) => { localStorage.clear(); localStorage.setItem('ghostsled.save.v1', s); }, exported);
    await q.goto('about:blank');
    await q.goto(b12 + Q, { timeout: 120000 });
    await ready(q);
    await q.waitForTimeout(2500);
    await q.screenshot({ path: `${out}r12-title.png` });
    const read = await q.evaluate(() => JSON.parse(JSON.stringify(window.__gs.save.data)));
    fs.writeFileSync(`${out}r12-read.json`, JSON.stringify(read));
    const E = JSON.parse(exported);
    const diff = [];
    for (const k of new Set([...Object.keys(E), ...Object.keys(read)])) {
      const a = JSON.stringify(E[k]);
      const b = JSON.stringify(read[k]);
      if (a !== b) diff.push({ key: k, r11: a === undefined ? null : a.slice(0, 400), r12: b === undefined ? null : b.slice(0, 400) });
    }
    R.r12.saveDiff = diff;
    R.r12.mountain = await q.evaluate(() => window.__gs.mountain.id);
    R.r12.markTitle = await q.evaluate(MARK);
    if (await click(q, '[data-fk="door-progress"]')) {
      await q.waitForTimeout(1600);
      await q.screenshot({ path: `${out}r12-progress.png` });
      await q.keyboard.press('Backspace');
      await q.waitForTimeout(900);
    }
    const mtn = R.r11.mountain;
    R.r12.onMtn = await chipTo(q, mtn);
    R.r12.markOnMtn = await q.evaluate(MARK);
    await q.screenshot({ path: `${out}r12-title-mtn.png` });
    R.r12.bestBefore = await q.evaluate((id) => window.__gs.save.data.best[id] || null, mtn);
    await click(q, '[data-fk="ride"]');
    await fieldReady(q);
    R.r12.run1Tracks = await q.evaluate(TRACKS);
    await q.waitForTimeout(1500);
    await q.screenshot({ path: `${out}r12-run1-field.png` });
    R.r12.run1 = await rideToLine(q);
    await q.screenshot({ path: `${out}r12-run1-results.png` });
    R.r12.run1Results = await q.evaluate(() => Array.from(document.querySelectorAll('.gs9-mo, .gs9-go-v, .gs9-go-why')).filter((e) => e.checkVisibility()).map((e) => e.textContent.replace(/\s+/g, ' ').trim())).catch(() => null);
    R.r12.run1Details = await detailsText(q, 'r12-run1');
    R.r12.bestAfter = await q.evaluate((id) => window.__gs.save.data.best[id] || null, mtn);
    await home(q);
    R.r12.markAfter = await q.evaluate(MARK);
    await q.screenshot({ path: `${out}r12-title-after.png` });
    R.r12.daily = await daily(q, 'r12');
    await home(q);
    // A mountain with no best in the save: a round 12 record set there (bit 30), then its ghost.
    const fresh = await q.evaluate(() => {
      const d = window.__gs.save.data;
      const ids = Array.from(document.querySelectorAll('.gs9-chip:not(.is-locked)')).filter((e) => e.checkVisibility()).map((e) => (e.dataset.fk || '').replace(/^m-/, ''));
      return ids.find((id) => id && !d.best[id]) || null;
    });
    R.r12.freshMountain = fresh;
    if (fresh && (await chipTo(q, fresh))) {
      await click(q, '[data-fk="ride"]');
      await fieldReady(q);
      await keys(q, 20);
      const s12 = await q.evaluate(SNAP).catch((e) => ({ error: String(e).slice(0, 200) }));
      snaps.push({ label: 'r12 live run (keys 20 s)', ...s12 });
      R.r12.freshRun = await rideToLine(q, 0);
      R.r12.freshBest = await q.evaluate((id) => window.__gs.save.data.best[id] || null, fresh);
      await click(q, '[data-fk="again"]');
      await fieldReady(q);
      R.r12.freshAgainTracks = await q.evaluate(TRACKS);
      await q.screenshot({ path: `${out}r12-fresh-again-field.png` });
    } else R.notes.push('no mountain without a best to ride');
    await c12.close();

    // The records for the replays in both trees.
    const recs = [];
    for (const [k, v] of Object.entries(E.best || {})) if (v && v.record) recs.push({ label: `r11 best ${k}`, record: v.record });
    for (const [k, v] of Object.entries(E.grudge || {})) if (v && v.record) recs.push({ label: `r11 grudge ${k} ${v.name}`, record: v.record });
    for (const [k, v] of Object.entries(read.best || {})) if (v && v.record && !(E.best && E.best[k] && E.best[k].record === v.record)) recs.push({ label: `r12 best ${k}`, record: v.record });
    fs.writeFileSync(`${out}records.json`, JSON.stringify(recs));
    fs.writeFileSync(`${out}snaps.json`, JSON.stringify(snaps));
  } catch (e) {
    R.notes.push('error: ' + String(e).slice(0, 400));
  } finally {
    await browser.close();
  }
  R.errors = errors;
  R.other = other;
  fs.writeFileSync(`${out}oldsave.json`, JSON.stringify(R, null, 1));
  console.log(JSON.stringify({ notes: R.notes, errors: errors.length, other, diff: (R.r12.saveDiff || []).map((d) => d.key), snaps: snaps.length }));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
