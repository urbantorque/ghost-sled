// Round 11, the qa lane (item 11, DECISIONS 442): the sound's device is opened under the boot veil, before any press.
// In the installed Chrome and Edge (Playwright's `chrome` and `msedge` channels, its own temporary profile, the qa
// configs without the autoplay switch), a first visit with nothing touching the page before the press:
//   - the browser is warmed in a context of its own (a fresh headless browser's first loads stall), then the first visit
//     is a fresh context (no storage, no gesture ever given to it);
//   - an init script (not a gesture) wraps AudioContext (when each was made and in what state), notes every node the
//     game connects to the speakers, and keeps each frame's time; at the press (a capture listener on pointerdown, so
//     inside the press's own gesture) it taps those nodes into an analyser and a MediaRecorder;
//   - the console is read from the browser's own events (the CDP Log and Runtime events Playwright passes on), with no
//     evaluate and no waitForFunction before the press; Ride is found through the DevTools protocol's DOM (no script in
//     the page) and pressed with the mouse after `waitMs`;
//   - after the press, the tap's level each frame (RMS of the analyser's time window) and the recording (webm, Opus)
//     are read and written: <out><browser>-press.webm and <browser>-audio.json.
//   bash scripts/playtest/r11-qa-run.sh r11-qa-audio scripts/playtest/r11-qa-audio.cjs http://127.0.0.1:4935/ C:/.../audio/ chrome,edge
const fs = require('fs');
const { launch } = require('./r11-qa-launch.cjs');
const [base = 'http://127.0.0.1:4935/', out = './', which = 'chrome,edge', waitMs = '10000', q = '?platform=mock'] = process.argv.slice(2);

const INIT = () => {
  const T = (window.__qaAudio = { made: [], toDest: [], press: null, taps: [], levels: [], states: [], frames: 0, recStart: null, err: [] });
  const AC = window.AudioContext;
  if (typeof AC === 'function') {
    const W = function (...a) {
      const t0 = performance.now();
      const x = new AC(...a);
      T.made.push({ t: Math.round(t0), ms: +(performance.now() - t0).toFixed(1), state: x.state, rate: x.sampleRate });
      try {
        x.addEventListener('statechange', () => T.states.push({ t: Math.round(performance.now()), state: x.state }));
      } catch {}
      return x;
    };
    W.prototype = AC.prototype;
    Object.setPrototypeOf(W, AC);
    window.AudioContext = W;
  }
  const tapFor = (ctx) => {
    let tap = T.taps.find((x) => x.ctx === ctx);
    if (tap) return tap;
    try {
      const an = ctx.createAnalyser();
      an.fftSize = 2048;
      const ms = ctx.createMediaStreamDestination();
      tap = { ctx, an, ms, buf: new Float32Array(an.fftSize), rec: null, chunks: [] };
      T.taps.push(tap);
      for (const n of T.toDest) if (n.context === ctx) { origConnect.call(n, an); origConnect.call(n, ms); }
      try {
        const rec = new MediaRecorder(ms.stream, { mimeType: 'audio/webm;codecs=opus' });
        rec.ondataavailable = (e) => { if (e.data && e.data.size) tap.chunks.push(e.data); };
        rec.start(250);
        tap.rec = rec;
        T.recStart = Math.round(performance.now());
      } catch (e) {
        T.err.push('recorder: ' + String(e).slice(0, 120));
      }
    } catch (e) {
      T.err.push('tap: ' + String(e).slice(0, 120));
    }
    return tap;
  };
  const origConnect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...rest) {
    const r = origConnect.call(this, dest, ...rest);
    try {
      if (dest instanceof AudioDestinationNode) {
        T.toDest.push(this);
        const tap = T.press !== null ? tapFor(this.context) : null;
        if (tap) { origConnect.call(this, tap.an); origConnect.call(this, tap.ms); }
      }
    } catch {}
    return r;
  };
  addEventListener(
    'pointerdown',
    () => {
      if (T.press !== null) return;
      T.press = Math.round(performance.now());
      const ctxs = new Set(T.toDest.map((n) => n.context));
      for (const c of ctxs) tapFor(c);
    },
    { capture: true },
  );
  const tick = () => {
    T.frames++;
    if (T.press !== null && T.levels.length < 900) {
      for (const tap of T.taps) {
        tap.an.getFloatTimeDomainData(tap.buf);
        let s = 0;
        for (let i = 0; i < tap.buf.length; i++) s += tap.buf[i] * tap.buf[i];
        const rms = Math.sqrt(s / tap.buf.length);
        T.levels.push([Math.round(performance.now() - T.press), rms > 0 ? +(20 * Math.log10(rms)).toFixed(1) : -200, tap.ctx.state, +tap.ctx.currentTime.toFixed(3)]);
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

(async () => {
  const all = {};
  for (const b of which.split(',')) {
    const cfg = b === 'edge' ? 'qa-edge-907' : 'qa-chrome-907';
    const { browser, context: warmCtx } = await launch(cfg);
    const R = { browser: b, version: browser.version(), console: [], log: [], notes: [] };
    try {
      const warm = await warmCtx.newPage();
      await warm.goto(base + q, { timeout: 120000 }).catch(() => {});
      await warm.waitForTimeout(12000);
      await warmCtx.close();
      const cfgJson = JSON.parse(fs.readFileSync(require('path').join(require('./r11-qa-launch.cjs').ROOT, '.playwright', cfg + '.config.json'), 'utf8')).browser;
      const ctx = await browser.newContext(cfgJson.contextOptions);
      await ctx.addInitScript(INIT);
      const p = await ctx.newPage();
      const T0 = Date.now();
      let pressAt = null;
      const rel = () => Date.now() - T0;
      p.on('console', (m) => R.console.push({ at: rel(), afterPress: pressAt !== null, type: m.type(), text: m.text().slice(0, 300) }));
      p.on('pageerror', (e) => R.console.push({ at: rel(), afterPress: pressAt !== null, type: 'pageerror', text: String(e).slice(0, 300) }));
      const cdp = await ctx.newCDPSession(p);
      await cdp.send('Log.enable');
      cdp.on('Log.entryAdded', (e) => R.log.push({ at: rel(), afterPress: pressAt !== null, level: e.entry.level, source: e.entry.source, text: String(e.entry.text).slice(0, 300) }));
      await p.goto(base + q, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await p.waitForTimeout(Number(waitMs));
      // Ride, found through the DOM domain (no script in the page).
      const doc = await cdp.send('DOM.getDocument', { depth: 1 });
      const found = await cdp.send('DOM.querySelectorAll', { nodeId: doc.root.nodeId, selector: '[data-fk="ride"]' });
      let box = null;
      for (const id of found.nodeIds) {
        try {
          const m = await cdp.send('DOM.getBoxModel', { nodeId: id });
          const c = m.model.content;
          const w = c[2] - c[0];
          const h = c[5] - c[1];
          if (w > 4 && h > 4) {
            box = { x: c[0] + w / 2, y: c[1] + h / 2, w, h };
            break;
          }
        } catch {}
      }
      R.ride = box;
      R.beforePress = { console: R.console.length, log: R.log.length };
      await p.screenshot({ path: `${out}${b}-before-press.png` });
      if (!box) R.notes.push('no Ride box found');
      else {
        pressAt = rel();
        R.pressAt = pressAt;
        await p.mouse.click(box.x, box.y);
      }
      await p.waitForTimeout(4000);
      await p.screenshot({ path: `${out}${b}-after-press.png` });
      const got = await p.evaluate(async () => {
        const T = window.__qaAudio;
        const recs = [];
        for (const tap of T.taps) {
          if (tap.rec && tap.rec.state !== 'inactive') {
            await new Promise((res) => {
              tap.rec.onstop = res;
              tap.rec.stop();
            });
          }
          const blob = new Blob(tap.chunks, { type: 'audio/webm' });
          const buf = new Uint8Array(await blob.arrayBuffer());
          let s = '';
          for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
          recs.push({ state: tap.ctx.state, rate: tap.ctx.sampleRate, baseLatency: tap.ctx.baseLatency, outputLatency: tap.ctx.outputLatency, bytes: buf.length, b64: btoa(s) });
        }
        const gs = window.__gs;
        return { made: T.made, states: T.states, press: T.press, recStart: T.recStart, toDest: T.toDest.length, levels: T.levels, frames: T.frames, err: T.err, recs, gameCtx: gs && gs.audio && gs.audio.ctx ? gs.audio.ctx.state : 'none', phase: gs ? gs.phase : null };
      });
      R.audio = { ...got, recs: got.recs.map((r, i) => ({ ...r, b64: undefined, file: `${b}-press-${i}.webm` })) };
      got.recs.forEach((r, i) => fs.writeFileSync(`${out}${b}-press-${i}.webm`, Buffer.from(r.b64, 'base64')));
      const firstSound = got.levels.find((l) => l[1] > -60);
      R.firstSoundMs = firstSound ? firstSound[0] : null;
      await ctx.close();
    } catch (e) {
      R.notes.push('error: ' + String(e).slice(0, 300));
    } finally {
      await browser.close();
    }
    all[b] = R;
    const warnsBefore = R.console.filter((x) => !x.afterPress && (x.type === 'warning' || x.type === 'error' || x.type === 'pageerror')).length + R.log.filter((x) => !x.afterPress && (x.level === 'warning' || x.level === 'error')).length;
    console.error(`${b} ${R.version}: made ${JSON.stringify(R.audio && R.audio.made)}, console before press ${warnsBefore}, first sound ${R.firstSoundMs} ms after the press`);
  }
  fs.writeFileSync(`${out}audio.json`, JSON.stringify(all, null, 1));
  console.log('done');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
