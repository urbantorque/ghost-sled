// Round 11, the smooth3 lane: what each part of a set piece's build costs (landmarks.ts), mountain by mountain, on the
// title of a release build: a site's flight (SitePlan.flyNext), its Build (the context and the piece's layout, pieceFor),
// each of its steps, and its finish (the merge), twice over (the first pass on code not yet optimised, as a cold visit's
// is, the second warmed). The set pieces' own update is held while it measures, so nothing else builds meanwhile.
//   playwright-cli -s=<session> eval "window.__stCfg = { base: 'http://127.0.0.1:4922/r11-smooth3-base/', runs: [{ m: 0, tier: 'high' }] }"
//   playwright-cli -s=<session> --raw run-code --filename=scripts/playtest/r11-smooth3-steps.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4922/r11-smooth3-base/', runs: [{ m: 0, tier: 'high' }], passes: 2, look: 3000 }, (await page.evaluate(() => window.__stCfg).catch(() => null)) || {});
  const ctx = page.context();
  const out = [];
  const errors = [];
  for (const r of c.runs) {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 200)));
    p.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 200));
    });
    await p.goto(`${c.base}?platform=mock&debug&m=${r.m}&tier=${r.tier}${r.q || ''}`, { timeout: 120000 });
    await p.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && window.__gs.world && !window.__gs.world.warming, null, { timeout: 120000, polling: 100 });
    await p.waitForTimeout(c.look);
    const res = await p.evaluate(
      ([passes, mood]) => {
        const g = window.__gs;
        const w = g.world;
        const sp = w.setPieces;
        const now = () => performance.now();
        // (Held: the title keeps drawing, the set pieces' own update does not run, and the idle pump never starts.)
        sp.update = () => {};
        sp.idleBusy = true;
        const rows = [];
        const P = sp.plan.constructor;
        for (let pass = 0; pass < passes; pass++) {
          // (A fresh plan for the flights' cost, then the pieces dropped and made again in the world's own plan.)
          const plan = new P(sp.course, mood);
          const fly = [];
          for (let i = 0; i < 400 && plan.flownTo < Infinity; i++) {
            const t0 = now();
            plan.flyNext();
            fly.push(+(now() - t0).toFixed(2));
          }
          // (Not flyTo(Infinity): flownTo is Infinity once all are flown, and Infinity <= Infinity.)
          for (let i = 0; i < 400 && sp.plan.flownTo < Infinity; i++) sp.plan.flyNext();
          sp.setPalette(sp.palette);
          sp.idleBusy = true;
          for (const s of sp.plan.planned) {
            if (!sp.drawn(s)) continue;
            const t0 = now();
            sp.enqueue(s);
            const tb = now() - t0;
            const b = sp.queue.find((q) => q.site.n === s.n);
            if (!b) continue;
            const steps = [];
            while (b.step < b.piece.steps.length) {
              const t1 = now();
              b.made.push(...b.piece.steps[b.step++]());
              steps.push(+(now() - t1).toFixed(2));
            }
            const parts = b.made.length;
            const t2 = now();
            sp.queue = sp.queue.filter((q) => q !== b);
            const geo = sp.finish(b);
            const tf = now() - t2;
            const t3 = now();
            const figs = sp.figuresFor(s).length;
            const tfig = now() - t3;
            rows.push({ pass, n: s.n, kind: s.kind, z: Math.round(s.z), len: Math.round(s.len), build: +tb.toFixed(2), steps, parts, finish: +tf.toFixed(2), verts: geo.getAttribute('position').count, figs, figMs: +tfig.toFixed(2), fly: fly[s.n] ?? null });
          }
        }
        return { mountain: g.mountain.id, tier: g.tiers.tier, detail: w.quality.detail, rows };
      },
      [c.passes, r.mood || 0],
    );
    out.push({ run: r, ...res });
    await p.close();
  }
  return JSON.stringify({ cfg: c, out, errors });
}
