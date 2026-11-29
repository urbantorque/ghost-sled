// Round 10, the smooth lane: every program the title has made, its fragment and vertex shaders as ANGLE translated them
// (WEBGL_debug_shaders: the browser needs --enable-privileged-webgl-extensions, .playwright/smooth-lab.config.json),
// named by three's cache key and the meshes that use it, as JSON on stdout for lab-programs-split.mjs, so the D3D
// compiler can be timed on each one outside the browser (fxc.ps1). Run it in a fresh browser: a program the session's
// cache answered has no translated source.
//   playwright-cli -s=r10-smooth eval "window.__lab = { tier: 'medium', m: 0 }"
//   playwright-cli -s=r10-smooth --raw run-code --filename=scripts/playtest/smooth/lab-programs.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4910/', tier: 'medium', m: null, wait: 8000 }, (await page.evaluate(() => window.__lab).catch(() => null)) || {});
  await page.goto(`${c.base}?debug&platform=mock&tier=${c.tier}${c.m !== null ? `&m=${c.m}` : ''}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 120000, polling: 100 });
  await page.waitForTimeout(c.wait);
  const res = await page.evaluate(() => {
    const w = window.__gs.world;
    const r = w.renderer;
    const gl = r.getContext();
    const dbg = gl.getExtension('WEBGL_debug_shaders');
    const users = new Map();
    w.scene.traverse((o) => {
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) {
        const cp = r.properties.get(m).currentProgram;
        if (!cp) continue;
        const u = users.get(cp) || [];
        if (u.length < 3) u.push(`${o.name || o.type}/${m.name || m.type}`);
        users.set(cp, u);
      }
    });
    return (r.info.programs || []).map((p, i) => {
      const sh = gl.getAttachedShaders(p.program) || [];
      const src = {};
      for (const s of sh) {
        const k = gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.VERTEX_SHADER ? 'vs' : 'fs';
        src[k] = dbg ? dbg.getTranslatedShaderSource(s) : '';
        src[k + 'Glsl'] = gl.getShaderSource(s).length;
        // (Round 10, the smooth2 lane: the GLSL itself too, for the compile lab, lab-time.js.)
        src[k + 'Src'] = gl.getShaderSource(s);
      }
      const key = String(p.cacheKey);
      return { i, id: p.id, name: p.name, defines: key.split(',').filter((x) => /^[A-Z_][A-Z0-9_]{2,}$/.test(x)).slice(0, 10).join(' '), users: users.get(p) || [], ...src };
    });
  });
  return JSON.stringify(res);
}
