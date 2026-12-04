// Round 11, the qa lane (item 12, DECISIONS 442): the album's stickers are encoded off the page's thread in the
// release build (photoshoot.ts encodeThumbOff, src/workers/thumb.worker.ts). Here, on a release build served under a
// sub-path (r11-qa-static.cjs, /ghost-sled/, as gh-pages serves it) and framed by a page on another origin (as
// CrazyGames' iframe frames it), a first visit's run 1 is ridden (keys, jumps held and let go, then carried to the
// line), and once the results have had their idle time:
//   - the worker's script was fetched (its URL and status), and the frames it was handed and handed back (an init
//     script wraps Worker and counts the thumb worker's messages);
//   - the stickers the run wrote: the app's frameLog (id, bytes) and the album's IndexedDB records (id, run, type, size;
//     each decoded to its width and height);
//   - the console, from the first load.
// Then the same with `Worker` taken away, and with `OffscreenCanvas` taken away, by an init script: the page's own
// encoder writes the stickers, and the console stays clean.
//   bash scripts/playtest/r11-qa-run.sh r11-qa-stk scripts/playtest/r11-qa-stickers.cjs http://127.0.0.1:4937/host.html?src=http://localhost:4937/ghost-sled/%3Fplatform%3Dmock <out dir/>
const fs = require('fs');
const { launch } = require('./r11-qa-launch.cjs');
const [url, out, which = 'worker,noworker,nooffscreen'] = process.argv.slice(2);

const INIT = (mode) => {
  if (mode === 'noworker') delete window.Worker;
  if (mode === 'nooffscreen') delete window.OffscreenCanvas;
  const T = (window.__qaStk = { mode, workers: [], posted: 0, replies: 0 });
  const W = window.Worker;
  if (typeof W === 'function') {
    const Wrap = function (u, o) {
      const w = new W(u, o);
      const rec = { url: String(u), posted: 0, replies: 0 };
      T.workers.push(rec);
      const post = w.postMessage.bind(w);
      w.postMessage = (...a) => {
        rec.posted++;
        return post(...a);
      };
      w.addEventListener('message', () => rec.replies++);
      return w;
    };
    Wrap.prototype = W.prototype;
    window.Worker = Wrap;
  }
};

(async () => {
  const all = {};
  const { browser, context: warmCtx } = await launch('qa-chrome-907');
  const opts = JSON.parse(fs.readFileSync(require('path').join(require('./r11-qa-launch.cjs').ROOT, '.playwright', 'qa-chrome-907.config.json'), 'utf8')).browser.contextOptions;
  try {
    const w = await warmCtx.newPage();
    await w.goto(url, { timeout: 120000 }).catch(() => {});
    await w.waitForTimeout(12000);
    await warmCtx.close();
    for (const mode of which.split(',')) {
      const ctx = await browser.newContext(opts);
      await ctx.addInitScript(INIT, mode);
      const p = await ctx.newPage();
      const R = { mode, console: [], requests: [], notes: [] };
      p.on('pageerror', (e) => R.console.push('pageerror: ' + String(e).slice(0, 200)));
      p.on('console', (m) => {
        if (m.type() === 'error' || m.type() === 'warning') R.console.push(m.type() + ': ' + m.text().slice(0, 200));
      });
      p.on('response', (r) => {
        if (/worker/.test(r.url()) || r.status() >= 400) R.requests.push({ url: r.url(), status: r.status() });
      });
      p.on('requestfailed', (r) => R.requests.push({ url: r.url(), failed: (r.failure() || {}).errorText }));
      await p.goto(url, { timeout: 120000 });
      // The game's frame (not the host page, whose own URL names the game's in its query).
      let f = null;
      for (let i = 0; i < 100 && !f; i++) {
        f = p.frames().find((x) => x !== p.mainFrame() && /\/ghost-sled\//.test(x.url()));
        if (!f) await p.waitForTimeout(100);
      }
      if (!f) throw new Error('no game frame');
      R.frameUrl = f.url();
      const ready = await f.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming && Array.from(document.querySelectorAll('[data-fk="ride"]')).some((e) => e.checkVisibility()), null, { timeout: 90000, polling: 200 }).then(() => true).catch(() => false);
      if (!ready) {
        // (The first pass timed out here, in the worker mode: say what the frame holds instead of ending.)
        R.notReady = await f.evaluate(() => {
          const gs = window.__gs;
          return {
            gs: typeof gs, phase: gs && gs.phase, warming: gs && gs.world ? gs.world.warming : 'no world', ready: document.readyState,
            rides: Array.from(document.querySelectorAll('[data-fk="ride"]')).map((e) => e.checkVisibility()),
            text: (document.body.innerText || '').slice(0, 300), href: location.href, stk: window.__qaStk,
            storage: (() => { try { localStorage.setItem('qa', '1'); return 'ok'; } catch (e) { return String(e).slice(0, 120); } })(),
          };
        }).catch((e) => ({ evalError: String(e).slice(0, 200) }));
        await p.screenshot({ path: `${out}stk-${mode}-notready.png` });
        all[mode] = R;
        console.error(`${mode}: not ready ${JSON.stringify(R.notReady).slice(0, 400)} console ${JSON.stringify(R.console).slice(0, 300)} requests ${JSON.stringify(R.requests).slice(0, 300)}`);
        await ctx.close();
        continue;
      }
      await p.waitForTimeout(2500);
      const b = await f.evaluate(() => { const e = Array.from(document.querySelectorAll('[data-fk="ride"]')).find((x) => x.checkVisibility()); const q = e.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
      await p.mouse.click(b.x, b.y);
      await f.waitForFunction(() => window.__gs.phase === 'run', null, { timeout: 60000, polling: 100 });
      // Ride: steer, and hold and let go for jumps, for 16 s.
      const t0 = Date.now();
      let k = 0;
      while (Date.now() - t0 < 16000) {
        const ph = await f.evaluate(() => window.__gs.phase).catch(() => '');
        if (ph !== 'run' && ph !== 'crashed') break;
        const key = k % 2 ? 'KeyD' : 'KeyA';
        await p.keyboard.down(key);
        await p.waitForTimeout(380);
        await p.keyboard.up(key);
        if (k % 2 === 1) {
          await p.keyboard.down('Space');
          await p.waitForTimeout(800);
          await p.keyboard.up('Space');
        } else await p.waitForTimeout(250);
        k++;
      }
      await f.evaluate(() => {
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
        r.sim.s.z = Math.max(r.sim.s.z, (r.sim.course.finishZ ?? r.sim.course.length ?? 4470) - 90);
      });
      R.results = await f.waitForFunction(() => window.__gs.phase === 'results', null, { timeout: 40000, polling: 200 }).then(() => true).catch(() => false);
      await f.evaluate(() => { window.__qaPin = false; });
      // The stickers are encoded on idle time (a 4 s timeout), then written to IndexedDB.
      await p.waitForTimeout(8000);
      await p.screenshot({ path: `${out}stk-${mode}-results.png` });
      R.page = await f.evaluate(async () => {
        const gs = window.__gs;
        const got = gs.save.data.album ? Object.keys(gs.save.data.album.got || {}).length : 0;
        const log = (gs.frameLog || []).map((x) => ({ id: x.id, bytes: x.bytes }));
        const db = await new Promise((res) => {
          const rq = indexedDB.open('ghostsled-album');
          rq.onerror = () => res({ error: 'open' });
          rq.onsuccess = () => {
            const d = rq.result;
            const names = Array.from(d.objectStoreNames);
            if (!names.length) return res({ stores: [] });
            const tx = d.transaction(names[0], 'readonly');
            const all = tx.objectStore(names[0]).getAll();
            all.onsuccess = () => res({ stores: names, rows: all.result });
            all.onerror = () => res({ error: 'getAll' });
          };
        });
        const rows = [];
        for (const r of db.rows || []) {
          let wh = null;
          try {
            const bm = await createImageBitmap(r.blob);
            wh = [bm.width, bm.height];
            bm.close();
          } catch (e) {
            wh = 'undecodable';
          }
          rows.push({ id: r.id, run: r.run, type: r.blob && r.blob.type, size: r.blob && r.blob.size, wh });
        }
        return { stk: window.__qaStk, albumGot: got, frameLog: log, stores: db.stores, rows, hasWorker: typeof Worker, hasOffscreen: typeof OffscreenCanvas };
      });
      all[mode] = R;
      console.error(`${mode}: results ${R.results}, stickers written ${R.page.rows.length}, frameLog ${R.page.frameLog.length}, workers ${JSON.stringify(R.page.stk.workers)}, console ${R.console.length}`);
      await ctx.close();
    }
  } catch (e) {
    all.error = String(e).slice(0, 400);
  } finally {
    await browser.close();
  }
  fs.writeFileSync(`${out}stickers.json`, JSON.stringify(all, null, 1));
  console.log('done');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
