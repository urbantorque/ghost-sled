// Round 10, the smooth lane: the compile lab. Times how long the GPU process takes to compile and link a program, for
// sources written by lab-extract.js (and lab-split.mjs) and edits of them, on a blank page of the dev server's origin
// (no game running), in a WebGL2 context of its own. Each job's sources get a nonce define so no cache (ANGLE's
// program cache, the GPU process's disk cache for this browser session) can answer it; `repeat` compiles it again with
// a fresh nonce each time. A job's `edit` is a function body run on { vs, fs } (strings) before the nonce goes in.
//   window.__labCfg = { dir: 'C:/.../shots/r10/smooth/lab', jobs: [{ name, vs: 'street.vs.glsl', fs: 'street.fs.glsl',
//     edit: "fs = fs.replace('#define STREET 1', ''); return { vs, fs };", repeat: 2 }] }
//   playwright-cli -s=r10-smooth --raw run-code --filename=scripts/playtest/smooth/lab-time.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4910/', dir: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/smooth/lab', jobs: [] }, (await page.evaluate(() => window.__labCfg).catch(() => null)) || {});
  // (run-code's sandbox has no URL: the path is cut out of the string.)
  await page.route('**/__lab/**', (route) => {
    const name = decodeURIComponent(route.request().url().split('/__lab/')[1].split(/[?#]/)[0]);
    if (name === 'blank.html') return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>lab</title><canvas id=c width=8 height=8></canvas>' });
    return route.fulfill({ status: 200, contentType: 'text/plain', path: `${c.dir}/${name}` });
  });
  await page.goto(`${c.base}__lab/blank.html`, { waitUntil: 'load' });
  const res = await page.evaluate(async (jobs) => {
    const gl = document.getElementById('c').getContext('webgl2');
    const files = new Map();
    const read = async (f) => {
      if (!files.has(f)) files.set(f, await (await fetch(`/__lab/${f}`)).text());
      return files.get(f);
    };
    const nonceBase = Math.floor(Math.random() * 1e9);
    let n = 0;
    const put = (src) => src.replace(/^(#version[^\n]*\n)/, `$1#define LAB_NONCE_${nonceBase}_${n++}\n`);
    // (KHR_parallel_shader_compile: the link is polled, never waited on, so a job that runs long is given up after
    // `limit` seconds instead of holding the page.)
    const par = gl.getExtension('KHR_parallel_shader_compile');
    const one = async (vs, fs, limit) => {
      const t0 = performance.now();
      const v = gl.createShader(gl.VERTEX_SHADER);
      gl.shaderSource(v, vs);
      gl.compileShader(v);
      const f = gl.createShader(gl.FRAGMENT_SHADER);
      gl.shaderSource(f, fs);
      gl.compileShader(f);
      const p = gl.createProgram();
      gl.attachShader(p, v);
      gl.attachShader(p, f);
      gl.linkProgram(p);
      let done = !par;
      // (The longest single ask: near nothing if the browser really compiles in parallel, the whole compile if not.)
      let poll = 0;
      let polls = 0;
      while (!done) {
        await new Promise((r) => setTimeout(r, 5));
        const q0 = performance.now();
        done = gl.getProgramParameter(p, 0x91b1);
        poll = Math.max(poll, performance.now() - q0);
        polls++;
        if (performance.now() - t0 > limit * 1000) break;
      }
      const ms = performance.now() - t0;
      if (!done) return { ms: Math.round(ms), ok: false, log: 'timeout', poll: Math.round(poll), polls };
      const ok = gl.getProgramParameter(p, gl.LINK_STATUS);
      // (The logs are read even when it linked: ANGLE passes the D3D compiler's warnings on there.)
      const log = (gl.getShaderInfoLog(f) || '') + (gl.getShaderInfoLog(v) || '') + (gl.getProgramInfoLog(p) || '');
      gl.deleteProgram(p);
      gl.deleteShader(v);
      gl.deleteShader(f);
      return { ms: Math.round(ms), ok, log: log.slice(0, 4000), poll: Math.round(poll), polls };
    };
    // (No jobs given: the lab directory's jobs.json, which can be as long as it likes.)
    if (!jobs.length) jobs = await (await fetch('/__lab/jobs.json')).json();
    const out = [];
    for (const j of jobs) {
      let src = { vs: await read(j.vs), fs: await read(j.fs) };
      if (j.edit) src = new Function('vs', 'fs', j.edit)(src.vs, src.fs);
      const runs = [];
      // (`together`: that many copies, each its own nonce, linked at once and polled side by side; `wall` is the time
      // to the last. One queue in the GPU process makes it the sum of their times, a pool of threads the longest.)
      let wall = null;
      if (j.together) {
        const t0 = performance.now();
        runs.push(...(await Promise.all(Array.from({ length: j.together }, () => one(put(src.vs), put(src.fs), j.limit ?? 90)))));
        wall = Math.round(performance.now() - t0);
      } else for (let i = 0; i < (j.repeat ?? 1); i++) runs.push(await one(put(src.vs), put(src.fs), j.limit ?? 90));
      out.push({ name: j.name, ms: runs.map((r) => r.ms), wall, poll: runs.map((r) => r.poll), polls: runs.map((r) => r.polls), ok: runs.every((r) => r.ok), log: (runs.find((r) => !r.ok) ?? runs[0])?.log ?? '', fsLen: src.fs.length });
    }
    return out;
  }, c.jobs);
  return JSON.stringify(res);
}
