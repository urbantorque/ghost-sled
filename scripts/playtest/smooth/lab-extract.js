// Round 10, the smooth lane: the terrain shader's variants as the game builds them, written out for the compile lab.
// On the dev server (`?debug&platform=mock&tier=<t>`), at the title: the snow material made plain, with TRACK and with
// STREET (materials.ts makeSnowMaterial), each compiled by three against the title's scene and lights into the target
// the scene pass draws into, and the vertex and fragment sources three hands to WebGL read back, with ANGLE's HLSL
// beside them (WEBGL_debug_shaders: the browser needs --enable-privileged-webgl-extensions), as JSON on stdout for lab-split.mjs. Each program's time from
// three's compile to its link status (which blocks until the GPU process has it) is timed too.
//   playwright-cli -s=r10-smooth eval "window.__lab = { out: 'C:/.../shots/r10/smooth/lab', tier: 'medium', canvas: false }"
//   playwright-cli -s=r10-smooth --raw run-code --filename=scripts/playtest/smooth/lab-extract.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4910/', out: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/smooth/lab', tier: 'medium', canvas: false }, (await page.evaluate(() => window.__lab).catch(() => null)) || {});
  await page.goto(`${c.base}?debug&platform=mock&tier=${c.tier}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 120000, polling: 100 });
  await page.waitForTimeout(4000);
  const res = await page.evaluate(async (canvas) => {
    const w = window.__gs.world;
    const r = w.renderer;
    const gl = r.getContext();
    const dbg = gl.getExtension('WEBGL_debug_shaders');
    const M = await import('/src/render/materials.ts');
    const chunk = w.terrain.root.children.find((o) => o.isMesh);
    const Mesh = chunk.constructor;
    const out = {};
    for (const [name, track, street] of [['plain', false, false], ['track', true, false], ['street', false, true]]) {
      // (The plain one is the terrain's own: a new one would share its program, already linked.)
      const mat = name === 'plain' ? w.terrain.material : M.makeSnowMaterial(track, street);
      const mesh = new Mesh(chunk.geometry, mat);
      mesh.receiveShadow = true;
      const before = new Set(r.info.programs.map((p) => p.id));
      const prev = r.getRenderTarget();
      r.setRenderTarget(canvas ? null : w.post.sceneTarget);
      const t0 = performance.now();
      r.compile(mesh, w.cam.camera, w.scene);
      const t1 = performance.now();
      r.setRenderTarget(prev);
      const fresh = r.info.programs.filter((p) => !before.has(p.id));
      const p = fresh[0] ?? r.properties.get(mat).currentProgram;
      const t2 = performance.now();
      const ok = gl.getProgramParameter(p.program, gl.LINK_STATUS);
      const t3 = performance.now();
      const sh = gl.getAttachedShaders(p.program);
      const src = sh.map((s) => ({ type: gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.VERTEX_SHADER ? 'vs' : 'fs', glsl: gl.getShaderSource(s), hlsl: dbg ? dbg.getTranslatedShaderSource(s) : '' }));
      out[name] = { fresh: fresh.length, issue: t1 - t0, link: t3 - t2, ok, key: p.cacheKey.slice(0, 400), src };
    }
    return out;
  }, c.canvas);
  return JSON.stringify(res);
}
