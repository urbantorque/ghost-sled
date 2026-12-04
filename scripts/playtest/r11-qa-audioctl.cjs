// Round 11, the qa lane (item 11, the control): the first pass's tap heard silence after the press in both browsers,
// with the game's context "running" and its clock at 0, and Edge said the audio device failed. Is that the machine's
// headless audio or the game? In each browser (the same qa configs), two fresh contexts:
//   - a bare page: a button pressed by a real mouse click starts an oscillator through a gain into the destination and
//     an analyser; its context's state and clock are read at 0.5 s and 2.5 s, and the analyser's level;
//   - the game: a first visit, nothing touching the page before the press (the Ride button found through the DOM
//     domain), Ride clicked, then the game's own context's state and clock read 3 s and 5 s after the press.
// The console of both from the CDP log.
//   bash scripts/playtest/r11-qa-run.sh r11-qa-actl scripts/playtest/r11-qa-audioctl.cjs http://127.0.0.1:4935/ <out dir/>
const fs = require('fs');
const path = require('path');
const { launch, ROOT } = require('./r11-qa-launch.cjs');
const [base = 'http://127.0.0.1:4935/', out = './', which = 'chrome,edge'] = process.argv.slice(2);

const BARE = `<!doctype html><html><body style="margin:0"><button id="b" style="position:fixed;left:20px;top:20px;width:200px;height:60px">Sound</button><script>
window.__ctl = { made: null, err: [], t: [] };
document.getElementById('b').addEventListener('click', () => {
  const c = new AudioContext();
  c.addEventListener('error', (e) => window.__ctl.err.push(String(e && e.message || e.type)));
  const o = c.createOscillator(); const g = c.createGain(); const a = c.createAnalyser();
  g.gain.value = 0.05; o.connect(g); g.connect(c.destination); g.connect(a); o.start();
  window.__ctl.c = c; window.__ctl.a = a; window.__ctl.made = { state: c.state, at: performance.now() };
});
</script></body></html>`;

const read = () => {
  const T = window.__ctl;
  const c = T.c;
  const a = T.a;
  const buf = new Float32Array(a.fftSize);
  a.getFloatTimeDomainData(buf);
  let s = 0;
  for (const v of buf) s += v * v;
  const rms = Math.sqrt(s / buf.length);
  return { state: c.state, time: +c.currentTime.toFixed(3), db: rms > 0 ? +(20 * Math.log10(rms)).toFixed(1) : -200, baseLatency: c.baseLatency, outputLatency: c.outputLatency, err: T.err };
};

(async () => {
  const all = {};
  for (const b of which.split(',')) {
    const cfg = b === 'edge' ? 'qa-edge-907' : 'qa-chrome-907';
    const opts = JSON.parse(fs.readFileSync(path.join(ROOT, '.playwright', cfg + '.config.json'), 'utf8')).browser.contextOptions;
    const { browser, context: warmCtx } = await launch(cfg);
    const R = { browser: b, version: browser.version(), bare: {}, game: {}, log: [] };
    try {
      // The bare page.
      const bctx = await browser.newContext(opts);
      const bp = await bctx.newPage();
      const bcdp = await bctx.newCDPSession(bp);
      await bcdp.send('Log.enable');
      bcdp.on('Log.entryAdded', (e) => R.log.push({ page: 'bare', level: e.entry.level, text: String(e.entry.text).slice(0, 200) }));
      bp.on('console', (m) => R.log.push({ page: 'bare', level: m.type(), text: m.text().slice(0, 200) }));
      await bp.setContent(BARE);
      await bp.mouse.click(120, 50);
      await bp.waitForTimeout(500);
      R.bare.at05 = await bp.evaluate(read);
      await bp.waitForTimeout(2000);
      R.bare.at25 = await bp.evaluate(read);
      R.bare.made = await bp.evaluate(() => window.__ctl.made);
      await bctx.close();
      // The game: warm the origin, then a first visit.
      const w = await warmCtx.newPage();
      await w.goto(base + '?platform=mock', { timeout: 120000 }).catch(() => {});
      await w.waitForTimeout(12000);
      await warmCtx.close();
      const gctx = await browser.newContext(opts);
      const p = await gctx.newPage();
      const cdp = await gctx.newCDPSession(p);
      await cdp.send('Log.enable');
      let pressed = false;
      cdp.on('Log.entryAdded', (e) => R.log.push({ page: 'game', afterPress: pressed, level: e.entry.level, text: String(e.entry.text).slice(0, 200) }));
      p.on('console', (m) => R.log.push({ page: 'game', afterPress: pressed, level: m.type(), text: m.text().slice(0, 200) }));
      await p.goto(base + '?platform=mock', { waitUntil: 'domcontentloaded', timeout: 120000 });
      await p.waitForTimeout(12000);
      const doc = await cdp.send('DOM.getDocument', { depth: 1 });
      const found = await cdp.send('DOM.querySelectorAll', { nodeId: doc.root.nodeId, selector: '[data-fk="ride"]' });
      let box = null;
      for (const id of found.nodeIds) {
        try {
          const m = await cdp.send('DOM.getBoxModel', { nodeId: id });
          const c = m.model.content;
          if (c[2] - c[0] > 4 && c[5] - c[1] > 4) {
            box = { x: (c[0] + c[2]) / 2, y: (c[1] + c[5]) / 2 };
            break;
          }
        } catch {}
      }
      if (!box) R.game.note = 'no Ride box';
      else {
        pressed = true;
        await p.mouse.click(box.x, box.y);
        const gread = () => {
          const gs = window.__gs;
          const c = gs && gs.audio && gs.audio.ctx;
          return c ? { phase: gs.phase, state: c.state, time: +c.currentTime.toFixed(3), baseLatency: c.baseLatency, outputLatency: c.outputLatency } : { phase: gs && gs.phase, ctx: 'none' };
        };
        await p.waitForTimeout(3000);
        R.game.at3 = await p.evaluate(gread);
        await p.waitForTimeout(2000);
        R.game.at5 = await p.evaluate(gread);
      }
      await gctx.close();
    } catch (e) {
      R.error = String(e).slice(0, 300);
    } finally {
      await browser.close();
    }
    all[b] = R;
    console.error(`${b} ${R.version}: bare ${JSON.stringify(R.bare.at25)} game ${JSON.stringify(R.game.at5 || R.game)} log ${R.log.filter((l) => l.level !== 'debug' && l.level !== 'verbose').length}`);
  }
  fs.writeFileSync(`${out}audioctl.json`, JSON.stringify(all, null, 1));
  console.log('done');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
