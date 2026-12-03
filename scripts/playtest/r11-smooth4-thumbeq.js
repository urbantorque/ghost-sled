// Round 11, the smooth4 lane: is a sticker's frame encoded off the page (photoshoot.ts encodeThumbOff, the built
// thumb.worker) the same file, to the byte, as the page's own encoder writes (encodeThumb, canvas.toBlob)? On a release
// build's title: frames cut from the game's picture as thumbOf cuts them (in an animation frame, after the game's own
// draw), mirrored and not, and made-up ones (gradients, noise, text); each encoded both ways and compared.
//   cfg: { base, worker: 'assets/thumb.worker-<hash>.js', n: 12 }
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4923/r11-smooth4/', q: '&debug&m=0', worker: '', n: 12, q8: 0.8 }, (await page.evaluate(() => window.__cfg).catch(() => null)) || {});
  const p = await page.context().newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await p.goto(c.base + '?platform=mock' + c.q, { timeout: 120000 });
  await p.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && !window.__gs.world.warming, null, { timeout: 120000, polling: 200 });
  await p.waitForTimeout(1500);
  const res = await p.evaluate(async ({ worker, n, q8 }) => {
    const W = 320, H = 200;
    const src = document.querySelector('canvas.game-canvas') || document.querySelector('canvas');
    const frames = [];
    // (Cut from the game's picture in an animation frame after its draw, as keepShots' grab is.)
    for (let i = 0; i < n; i++) {
      await new Promise((r) => requestAnimationFrame(() => r()));
      const t = document.createElement('canvas');
      t.width = W; t.height = H;
      const g = t.getContext('2d');
      const mirrored = i % 2 === 1;
      if (mirrored) { g.translate(W, 0); g.scale(-1, 1); }
      g.imageSmoothingQuality = 'high';
      const cw = src.width * (0.5 + 0.03 * i), ch = cw * (H / W);
      g.drawImage(src, (src.width - cw) / 2, Math.max(0, (src.height - ch) / 2 - i * 3), cw, ch, 0, 0, W, H);
      frames.push({ what: `game ${i}${mirrored ? ' mirrored' : ''}`, c: t });
    }
    for (let i = 0; i < 4; i++) {
      const t = document.createElement('canvas');
      t.width = W; t.height = H;
      const g = t.getContext('2d');
      const gr = g.createLinearGradient(0, 0, W, H);
      gr.addColorStop(0, `hsl(${i * 70}, 70%, 40%)`); gr.addColorStop(1, `hsl(${i * 70 + 140}, 80%, 70%)`);
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      const img = g.getImageData(0, 0, W, H);
      let s = 1234 + i;
      for (let k = 0; k < img.data.length; k += 4) { s = (s * 1103515245 + 12345) >>> 0; const v = (s >>> 24) % (8 + 20 * i); img.data[k] = Math.min(255, img.data[k] + v); img.data[k + 1] = Math.max(0, img.data[k + 1] - v); }
      g.putImageData(img, 0, 0);
      g.fillStyle = '#fff'; g.font = 'italic 900 40px system-ui'; g.fillText('GHOST ' + i, 20, 120);
      frames.push({ what: `made ${i}`, c: t });
    }
    const onPage = (t) => new Promise((r) => t.toBlob((b) => r(b), 'image/webp', q8));
    const w = new Worker(new URL(worker, location.href), { type: 'module' });
    const waits = new Map();
    w.onmessage = (e) => { const f = waits.get(e.data.id); waits.delete(e.data.id); f && f(e.data.blob); };
    let ids = 0;
    const offPage = async (t) => {
      const bmp = await createImageBitmap(t);
      const id = ++ids;
      return new Promise((r) => { waits.set(id, r); w.postMessage({ id, bmp, webp: q8, jpeg: 0.82 }, [bmp]); });
    };
    const out = [];
    for (const f of frames) {
      const a = await onPage(f.c);
      const b = await offPage(f.c);
      const A = new Uint8Array(await a.arrayBuffer());
      const B = b ? new Uint8Array(await b.arrayBuffer()) : new Uint8Array(0);
      let same = A.length === B.length;
      if (same) for (let k = 0; k < A.length; k++) if (A[k] !== B[k]) { same = false; break; }
      out.push({ what: f.what, page: [a.type, A.length], worker: [b && b.type, B.length], same });
    }
    w.terminate();
    return out;
  }, { worker: c.worker, n: c.n, q8: c.q8 });
  await p.close();
  return JSON.stringify({ cfg: c, errors, res, all: res.every((r) => r.same) });
}
