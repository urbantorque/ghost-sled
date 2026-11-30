// Round 11, the course1 lane: a dev probe. Replays a pool rider (?demo=N) on a virtual clock (as r11-course0-sp.js does)
// to a tick, then reports what the set pieces' worlds hold: each verb look's state, the stage dressing's meshes, the
// last frame's draws. Nothing in the game imports it.
//   playwright-cli -s=r11-course1 eval "window.__c1Cfg = { base: 'http://127.0.0.1:4950/', m: 1, demo: 6, tick: 5198, tier: 'high', shot: 'C:/.../x.png' }"
//   playwright-cli -s=r11-course1 --raw run-code --filename=scripts/playtest/r11-course1-probe.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4950/', tier: 'high', m: 0, demo: 0, tick: 600, shot: '' }, (await page.evaluate(() => window.__c1Cfg).catch(() => null)) || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  await page.goto(`${c.base}?platform=mock&debug&tier=${c.tier}&autoride=1&m=${c.m}&demo=${c.demo}`);
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run, null, { timeout: 180000 });
  await page.addStyleTag({ content: 'body * { visibility: hidden !important; } canvas { visibility: visible !important; }' });
  const out = await page.evaluate(async (want) => {
    const vc = { t: performance.now(), q: [] };
    performance.now = () => vc.t;
    window.requestAnimationFrame = (cb) => (vc.q.push(cb), 1);
    const step = (dt) => {
      vc.t += dt;
      const q = vc.q;
      vc.q = [];
      for (const cb of q) cb(vc.t);
    };
    const g = window.__gs;
    let guard = 0;
    while (g.run && g.run.sim.tick < want && guard++ < 20000) step(want - g.run.sim.tick > 150 ? 100 : 1000 / 60);
    const w = g.world;
    const mq = w.marquee;
    const vb = mq.verbs;
    const looks = vb ? vb.looks.map((l) => ({ key: l.p.key, verb: l.p.verb, doneAt: l.doneAt, won: l.won, ox: l.ox, oz: l.oz, mesh: !!l.mesh && l.mesh.visible })) : null;
    const sd = w.stageDress;
    const dress = sd ? sd.root.children.map((m) => ({ visible: m.visible, verts: m.geometry.getAttribute('position').count, parent: !!m.parent })) : null;
    const inScene = sd ? !!sd.root.parent : null;
    const cues = g.audio && g.audio.debugCues ? g.audio.debugCues() : null;
    return { cues, tick: g.run.sim.tick, z: g.run.sim.s.z, mo: { ...g.run.sim.mo }, time: mq.ctx ? mq.ctx.time : null, looks, dress, inScene, pools: vb ? { lanterns: vb.lanterns.n, bells: vb.bells.n } : null };
  }, c.tick);
  if (c.shot) await page.screenshot({ path: c.shot });
  await page.goto('about:blank', { waitUntil: 'commit', timeout: 5000 }).catch(() => {});
  return JSON.stringify({ ...out, errors });
}
