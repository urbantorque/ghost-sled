// Round 12, the m2b lane (notes/r12-m2b.md, "The buffers sent each frame"): which of the world's buffers are sent to
// the GPU in a frame, and what each send costs the frame's GPU time. One page, opened and closed by this call, on a
// release build served by g6-serve (/a/ or /b/). f4-trace.js's way (scripts/r12/f4-trace.js), made general:
//
// Every buffer is named by where the world holds it. Each of the world's parts is walked (breadth first, a few levels,
// world.spirit.ward.mesh and the like), and every mesh, buffer and texture it reaches is named by the shortest path to
// it; a mesh reached only through another's children takes its owner's path and a `>`. A buffer is a mesh's attribute
// (`<path>:<name>`, its index `:index`, an instanced mesh's `:instanceMatrix`, `:instanceColor`) or a texture its
// material samples (`<path>:tex:<uniform>`).
//
// `mode: 'census'`: each renderer.render call of each frame, every drawn mesh's buffers are read: a buffer whose version
// moved since the last call was marked for sending (three sends it in that call, as the mesh is drawn). Per buffer: the
// frames it was sent, and the bytes (its update ranges, or the whole array). Beside it, the WebGL calls that send
// (bufferSubData, bufferData, texSubImage2D, texImage2D), counted on the context itself. The sled rides on the safe line
// at `speed` from `from` (or is held at each of `holds`), `seconds` a place; `fire` is code run in the page every
// `fireMs` (an effect started again: a ward, a break), so the census sees it act.
//
// `mode: 'trace'`: f4-trace.js's holds. The sled is held still at each metre of `holds`; the states (`states`, each a
// name and code run with `F`, `g`, `w`, `S` when the state is taken) are taken in turn, `period` frames each, round and
// round, the first `skip` after a change not kept; each frame keeps its state, its script (App.frame, ms at the
// throttle) and its GPU time (the game's own frame query, gputimer.ts, by its tag). `F.noUpload` is a list of
// prefixes: every buffer whose name starts with one is not sent while it is set (its version put back, before each
// render call, to the one three last sent; its update ranges cleared), so its draw reads what the GPU already holds.
// The same loop runs in every state, so only the send differs. `S` holds helpers for the states' code: `S.fire(code)`.
//
//   playwright-cli -s=r12-m2b eval "window.__m2Cfg = { base: 'http://127.0.0.1:4926/', path: 'b/', mode: 'census' }"
//   playwright-cli -s=r12-m2b --raw run-code --filename=scripts/r12/m2b-sends.js > page.json
async (page) => {
  const c = Object.assign(
    {
      name: 'x',
      base: 'http://127.0.0.1:4926/',
      path: 'b/',
      m: 0,
      tier: 'reached',
      w: 1280,
      h: 720,
      throttle: 1,
      speed: 30,
      mode: 'census',
      from: 600,
      seconds: 20,
      holds: [600],
      holdWarm: 3000,
      holdMs: 20000,
      period: 8,
      skip: 2,
      // (ABBA: a round takes the states forward, then back, 0 1 2 2 1 0, so a drift over the round falls on each alike.)
      abba: true,
      states: [
        { name: 'sent', code: 'F.noUpload = null' },
        { name: 'held', code: 'F.noUpload = S.keys' },
      ],
      keys: [],
      fire: null,
      fireMs: 2000,
      // (Code run once when the run is up, before the holds: a trail form put on, a flow level set.)
      setup: null,
      // (Code run in the page every frame after the sled is pinned, with F, g, w: a chase's front held behind it.)
      pinCode: null,
      through: null,
      q: '',
      fullSnow: true,
      cruiseSave: true,
      saveFile: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/fixtures/mid-50.json',
      // (Round 12, q4: code put in the page before any of its own runs, page.addInitScript: a wrap of the GL context's
      // prototype that must see the buffers made, scripts/r12/q4-gpu.mjs.)
      init: null,
      raw: false,
      top: 60,
    },
    (await page.evaluate(() => window.__m2Cfg).catch(() => null)) || {},
  );
  const ctx = page.context();
  const p = await ctx.newPage();
  if (c.init) await p.addInitScript({ content: c.init });
  await p.setViewportSize({ width: c.w, height: c.h });
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  // The save, put in through a page of the origin that is not the game (g6.js's cruiseSave); or a first visit.
  await p.route('**/__m2b-blank', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>save</title>' }));
  await p.goto(c.base + '__m2b-blank', { timeout: 60000 }).catch(() => {});
  await p.unroute('**/__m2b-blank');
  if (c.cruiseSave) {
    await p.route('**/__m2b-save.json', (r) => r.fulfill({ path: c.saveFile, contentType: 'application/json' }));
    const save = await p.evaluate(() => fetch('/__m2b-save.json').then((x) => x.text()));
    await p.unroute('**/__m2b-save.json');
    await p.evaluate((sv) => {
      localStorage.clear();
      localStorage.setItem('ghostsled.save.v1', sv);
    }, save);
  } else await p.evaluate(() => localStorage.clear());
  const url = `${c.base}${c.path}?platform=mock&debug${c.tier && c.tier !== 'reached' ? '&tier=' + c.tier : ''}&autoride=1&m=${c.m}${c.q}`;
  const t0 = Date.now();
  await p.goto(url, { timeout: 120000 });
  await p.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run && window.__gs.world, null, { timeout: 120000, polling: 250 });
  const loadMs = Date.now() - t0;
  const meta = await p.evaluate(
    ({ tier, speed, fullSnow, period, skip, states, keys, setup, pinCode, abba }) => {
      const g = window.__gs;
      const w = g.world;
      if (fullSnow && w.liteSnow && w.liteSnow !== 'off') {
        w.terrain.setSnowLite(false);
        w.liteSnow = 'off';
      }
      if (tier === 'reached') g.tiers.force('low', g.tiers.tier);
      const sc = g.scaler;
      sc.frame = () => {};
      sc.go(0);
      // --- Names: every mesh, buffer and texture the world's parts reach, by the shortest path to it. ---
      const owner = new Map();
      const SKIP = new Set(['renderer', 'scene', 'cam', 'course', 'palette', 'quality', 'onResize', 'snap', 'sim', 'events', 'ghostPoses', 'collected', 'destroyed', 'occluders']);
      const name = () => {
        owner.clear();
        const seen = new Set([w, g, w.renderer, w.scene, w.course]);
        let q = Object.keys(w)
          .filter((k) => !SKIP.has(k))
          .map((k) => [w[k], k]);
        for (let depth = 0; depth < 6 && q.length; depth++) {
          const next = [];
          for (const [v, path] of q) {
            if (!v || typeof v !== 'object' || seen.has(v)) continue;
            seen.add(v);
            if (v.isObject3D) {
              if (!owner.has(v) || owner.get(v).sub) owner.set(v, { path, sub: false });
              v.traverse((o) => {
                if (o !== v && !owner.has(o)) owner.set(o, { path: path + '>', sub: true });
              });
              // (An Object3D subclass's own fields: a part that is itself a mesh holds its buffers there.)
              for (const k of Object.keys(v)) {
                if (k === 'parent' || k === 'children' || k === 'matrix' || k === 'matrixWorld' || k === 'geometry' || k === 'material' || k === 'userData') continue;
                const x = v[k];
                if (x && typeof x === 'object' && (x.isBufferAttribute || x.isInterleavedBufferAttribute || x.isTexture)) next.push([x, path + '.' + k]);
              }
              continue;
            }
            if (v.isBufferAttribute || v.isInterleavedBufferAttribute || v.isTexture) {
              if (!owner.has(v)) owner.set(v, { path, sub: false });
              continue;
            }
            if (v.isMaterial || v.isBufferGeometry || v.isCamera || ArrayBuffer.isView(v) || v instanceof ArrayBuffer) continue;
            if (typeof v.getContext === 'function' || v instanceof Node) continue;
            if (Array.isArray(v)) {
              for (let i = 0; i < Math.min(v.length, 256); i++) next.push([v[i], path + '[' + i + ']']);
              continue;
            }
            if (v instanceof Map) {
              let i = 0;
              for (const [k, x] of v) {
                if (i++ >= 256) break;
                next.push([x, path + '{' + String(k).slice(0, 16) + '}']);
              }
              continue;
            }
            if (v instanceof Set || v instanceof WeakMap || v instanceof Promise) continue;
            let n = 0;
            for (const k of Object.keys(v)) {
              if (n++ >= 200) break;
              next.push([v[k], path + '.' + k]);
            }
          }
          q = next;
        }
      };
      name();
      const pathOf = (o) => {
        let x = o;
        let hops = '';
        while (x) {
          const ow = owner.get(x);
          if (ow) return ow.path + hops;
          hops = '>' + hops;
          x = x.parent;
        }
        return '?' + (o.name || o.type);
      };
      const ver = (a) => (a.isInterleavedBufferAttribute ? a.data.version : a.version);
      const setVer = (a, v) => {
        if (a.isInterleavedBufferAttribute) a.data.version = v;
        else a.version = v;
      };
      const bytesOf = (a) => {
        const arr = a.isInterleavedBufferAttribute ? a.data.array : a.array;
        if (!arr) return 0;
        const rs = a.isInterleavedBufferAttribute ? a.data.updateRanges : a.updateRanges;
        // (A range of no length sends the rest of the array from its start: WebGL2's bufferSubData reads a length of 0
        // as "to the end", and three passes the range's count straight through.)
        if (rs && rs.length) return rs.reduce((s, r) => s + (r.count > 0 ? r.count : arr.length - r.start), 0) * arr.BYTES_PER_ELEMENT;
        return arr.byteLength;
      };
      // Each drawable's buffers, named: [buffer, name, kind] (kind 'a' an attribute, 't' a texture).
      const keyOf = new Map();
      const bufsOf = (o) => {
        const out = [];
        const geo = o.geometry;
        if (geo && geo.attributes) {
          for (const [n, a] of Object.entries(geo.attributes)) out.push([a, n, 'a']);
          if (geo.index) out.push([geo.index, 'index', 'a']);
        }
        if (o.isInstancedMesh) {
          if (o.instanceMatrix) out.push([o.instanceMatrix, 'instanceMatrix', 'a']);
          if (o.instanceColor) out.push([o.instanceColor, 'instanceColor', 'a']);
        }
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        for (const m of mats) {
          if (m.map && m.map.isTexture) out.push([m.map, 'map', 't']);
          if (m.uniforms) for (const [n, u] of Object.entries(m.uniforms)) if (u && u.value && u.value.isTexture && !u.value.isRenderTargetTexture) out.push([u.value, n, 't']);
        }
        return out.map(([b, n, k]) => {
          let key = keyOf.get(b);
          if (!key) {
            const ow = owner.get(b);
            key = ow ? ow.path + (k === 't' ? ':tex' : '') : pathOf(o) + (k === 't' ? ':tex:' : ':') + n;
            keyOf.set(b, key);
          }
          return [b, key, k];
        });
      };
      const drawables = (scene) => {
        const out = [];
        scene.traverseVisible((o) => {
          if (o.isMesh || o.isPoints || o.isLine || o.isSprite) out.push(o);
        });
        return out;
      };
      // --- The census: each render call, each drawn buffer whose version moved since the last call. ---
      const C = (window.__m2bC = { on: false, frames: 0, last: new Map(), byKey: new Map(), gl: { bsd: 0, bsdB: 0, bd: 0, bdB: 0, tsi: 0, tsiB: 0, ti: 0, tiB: 0 }, glFrames: [], frameGl: null, scenes: new Set() });
      // --- The trace: buffers held unsent (their version put back) while F.noUpload is set. ---
      const F = (window.__m2bF = { noUpload: null, hold: null });
      const sentVer = new Map();
      const match = (key) => F.noUpload && F.noUpload.some((pfx) => key.startsWith(pfx));
      const r = w.renderer;
      const rOrig = r.render.bind(r);
      const T = (window.__m2bT = { matched: new Set(), held: 0, calls: 0 });
      r.render = (scene, cam) => {
        C.scenes.add(scene);
        const list = C.on || T.on ? drawables(scene) : null;
        const bufs = [];
        if (list) for (const o of list) for (const b of bufsOf(o)) bufs.push(b);
        // (In a trace the census counts only the frames that send: in a held state it would count what was marked.)
        if (C.on && !F.noUpload) {
          for (const [b, key, k] of bufs) {
            const v = ver(b);
            const lv = C.last.get(b);
            if (lv === undefined) {
              C.last.set(b, v);
              continue;
            }
            if (v !== lv) {
              C.last.set(b, v);
              const e = C.byKey.get(key) || { frames: 0, sends: 0, bytes: 0, kind: k, lastFrame: -1, objs: new Set() };
              e.sends++;
              e.bytes += k === 'a' ? bytesOf(b) : 0;
              if (e.lastFrame !== C.frames) {
                e.frames++;
                e.lastFrame = C.frames;
              }
              C.byKey.set(key, e);
            }
          }
        }
        if (T.on) {
          // (The same loop in every state: only the put-back differs.)
          for (const [b, key] of bufs) {
            if (F.noUpload && match(key)) {
              T.matched.add(key);
              const sv = sentVer.get(b);
              if (sv !== undefined && ver(b) !== sv) {
                setVer(b, sv);
                if (b.clearUpdateRanges) b.clearUpdateRanges();
                else if (b.isInterleavedBufferAttribute && b.data.clearUpdateRanges) b.data.clearUpdateRanges();
                T.held++;
              }
            }
          }
        }
        T.calls++;
        const out = rOrig(scene, cam);
        // (The versions three has sent, kept in a sent state; and for a buffer first seen in a held state, the one it was
        // just sent at, so a page with no sent state still holds from the second frame.)
        if (T.on) for (const [b] of bufs) if (!F.noUpload || !sentVer.has(b)) sentVer.set(b, ver(b));
        return out;
      };
      // The WebGL calls that send, counted on the context.
      const gl = r.getContext();
      // (Bytes: a buffer's from its data and length; a texture's as 4 a texel, from its size or its source's.)
      const wrap = (fn, cnt, bytes) => {
        const o = gl[fn].bind(gl);
        gl[fn] = (...a) => {
          if (C.on && C.frameGl) {
            C.frameGl[cnt]++;
            try {
              C.frameGl[cnt + 'B'] += bytes(a) || 0;
            } catch {}
          }
          return o(...a);
        };
      };
      const srcPx = (s) => (s && s.width ? s.width * s.height * 4 : 0);
      wrap('bufferSubData', 'bsd', (a) => (typeof a[4] === 'number' && a[4] > 0 ? a[4] * a[2].BYTES_PER_ELEMENT : a[2].byteLength));
      wrap('bufferData', 'bd', (a) => (typeof a[1] === 'number' ? a[1] : a[1].byteLength));
      wrap('texSubImage2D', 'tsi', (a) => (a.length >= 9 ? a[4] * a[5] * 4 : srcPx(a[6])));
      wrap('texImage2D', 'ti', (a) => (a.length >= 9 ? a[3] * a[4] * 4 : srcPx(a[5])));
      // Each frame: the census's frame count, and the trace's state turned every `period` frames while kept.
      const R = (window.__m2bR = { on: false, n: 0, k: -1, since: 0, cy: 0, recs: [], byTag: new Map(), period, skip, states });
      const S = (window.__m2bS = { keys, fire: (code) => new Function('F', 'g', 'w', 'S', code)(F, g, w, S) });
      const apply = (k) => {
        F.noUpload = null;
        new Function('F', 'g', 'w', 'S', R.states[k].code)(F, g, w, S);
      };
      R.apply = apply;
      const orig = g.frame;
      const gt = g.gpuTimer;
      g.frame = function (now) {
        if (R.on) {
          const ns = R.states.length;
          const slot = Math.floor(R.n / R.period);
          const j = slot % (abba ? 2 * ns : ns);
          const k = abba && j >= ns ? 2 * ns - 1 - j : j;
          R.cy = Math.floor(slot / (abba ? 2 * ns : ns));
          if (k !== R.k) {
            R.k = k;
            R.since = 0;
            apply(k);
          } else R.since++;
          R.n++;
        }
        if (C.on) C.frameGl = { bsd: 0, bsdB: 0, bd: 0, bdB: 0, tsi: 0, tsiB: 0, ti: 0, tiB: 0 };
        const t0 = performance.now();
        try {
          return orig.call(this, now);
        } finally {
          if (C.on && !F.noUpload) {
            C.frames++;
            C.glFrames.push(C.frameGl);
          }
          if (R.on) {
            const rec = { k: R.k, s: R.since, cy: R.cy, z: g.run ? +g.run.sim.s.z.toFixed(1) : -1, sc: performance.now() - t0, tag: gt ? gt.lastTag : -1, gpu: null };
            R.recs.push(rec);
            if (rec.tag >= 0) R.byTag.set(rec.tag, rec);
          }
        }
      };
      if (gt && gt.available) {
        const prev = gt.onSample;
        gt.onSample = (ms, tag) => {
          const rr = R.byTag.get(tag);
          if (rr) {
            rr.gpu = ms;
            R.byTag.delete(tag);
          }
          if (prev) prev(ms, tag);
        };
      }
      // The sled on the safe line at `speed`; held at F.hold when it is set.
      window.__m2bstop = false;
      const pin = () => {
        const rr = window.__gs.run;
        if (rr && !rr.sim.s.crashed) {
          const qq = rr.sim.s;
          const cc = rr.sim.course;
          if (F.hold !== null) qq.z = F.hold;
          qq.x = cc.safeX(qq.z);
          qq.y = cc.ground(qq.x, qq.z);
          qq.vx = ((cc.safeX(qq.z + 1) - cc.safeX(qq.z - 1)) * speed) / 2;
          qq.vz = speed;
          qq.vy = 0;
          qq.speed = speed;
          qq.grounded = true;
          qq.heading = Math.atan2(qq.vx, qq.vz);
          qq.velHeading = qq.heading;
          qq.invuln = 10;
        }
        if (pinFn) {
          try {
            pinFn(F, window.__gs, w);
          } catch {}
        }
        if (!window.__m2bstop) requestAnimationFrame(pin);
      };
      const pinFn = pinCode ? new Function('F', 'g', 'w', pinCode) : null;
      pin();
      if (setup) new Function('F', 'g', 'w', 'S', setup)(F, g, w, S);
      window.__m2bName = name;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        tier: g.tiers.tier,
        mountain: g.mountain && g.mountain.id,
        antialias: gl.getContextAttributes().antialias,
        canvas: [r.domElement.width, r.domElement.height],
        gpuName: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '',
        timer: !!(gt && gt.available),
        charmGates: g.run.sim.charmGates ? g.run.sim.charmGates.map((q) => Math.round(q.z)) : null,
        runs: g.save && g.save.data ? g.save.data.runs : null,
        named: owner.size,
      };
    },
    { tier: c.tier, speed: c.speed, fullSnow: c.fullSnow, period: c.period, skip: c.skip, states: c.states, keys: c.keys, setup: c.setup, pinCode: c.pinCode, abba: c.abba },
  );
  const cdp = await ctx.newCDPSession(p);
  if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
  // (Each gate of `through` crossed by the sim first, as f4-trace.js: held 5 m short of it, then let ride past.)
  for (const gz of c.through || []) {
    await p.evaluate((z) => (window.__m2bF.hold = z), gz - 5);
    await p.waitForTimeout(500);
    await p.evaluate(() => (window.__m2bF.hold = null));
    await p.waitForFunction((z) => window.__gs.run.sim.s.z > z, gz + 5, { timeout: 30000 });
  }
  // `fire`, every `fireMs` while a place is kept.
  const firing = async (ms) => {
    if (!c.fire) return p.waitForTimeout(ms);
    const end = Date.now() + ms;
    while (Date.now() < end) {
      await p.evaluate((code) => window.__m2bS.fire(code), c.fire).catch((e) => errors.push('fire: ' + String(e).slice(0, 200)));
      await p.waitForTimeout(Math.min(c.fireMs, Math.max(0, end - Date.now())));
    }
  };
  const look = () =>
    p.evaluate(() => {
      const g = window.__gs;
      const w = g.world;
      return { z: g.run ? Math.round(g.run.sim.s.z) : null, phase: g.phase, calls: w.renderer.info.render.calls, tris: w.renderer.info.render.triangles, programs: w.renderer.info.programs ? w.renderer.info.programs.length : null, geometries: w.renderer.info.memory.geometries, textures: w.renderer.info.memory.textures };
    });
  const census = async (label, setPlace) => {
    await setPlace();
    // (Names again once the place's parts are made: a piece's meshes come and go.)
    await p.waitForTimeout(c.holdWarm);
    await p.evaluate(() => {
      window.__m2bName();
      const C = window.__m2bC;
      C.byKey.clear();
      C.last.clear();
      C.frames = 0;
      C.glFrames.length = 0;
      C.on = true;
    });
    const before = await look();
    await firing(c.seconds * 1000);
    const got = await p.evaluate((top) => {
      const C = window.__m2bC;
      C.on = false;
      const n = C.frames;
      const rows = [...C.byKey.entries()]
        .map(([k, e]) => ({ key: k, kind: e.kind, frames: e.frames, share: +(e.frames / Math.max(1, n)).toFixed(3), sends: e.sends, bytesPerFrame: Math.round(e.bytes / Math.max(1, n)) }))
        .sort((a, b) => b.frames - a.frames || b.bytesPerFrame - a.bytesPerFrame);
      const glSum = {};
      for (const f of C.glFrames) for (const [k, v] of Object.entries(f)) glSum[k] = (glSum[k] || 0) + v;
      const gl = Object.fromEntries(Object.entries(glSum).map(([k, v]) => [k, +(v / Math.max(1, n)).toFixed(1)]));
      return { frames: n, rows: rows.slice(0, top), more: Math.max(0, rows.length - top), glPerFrame: gl, scenes: C.scenes.size };
    }, c.top);
    const after = await look();
    return { label, before, after, ...got };
  };
  // (A hold may be an expression, read in the page once the run is up: a lamplit line's first lamp less 20 m.)
  const where = async (h) => (typeof h === 'number' ? h : Math.round(await p.evaluate((code) => new Function('g', 'w', 'return (' + code + ')')(window.__gs, window.__gs.world), h)));
  const out = { censuses: [], holds: [] };
  if (c.mode === 'census') {
    if (c.holds && c.holds.length && c.held) {
      for (const h of c.holds) {
        const hz = await where(h);
        out.censuses.push(await census('held ' + hz, () => p.evaluate((z) => (window.__m2bF.hold = z), hz)));
      }
    } else {
      out.censuses.push(
        await census('ride from ' + c.from, () =>
          p.evaluate((z) => {
            window.__m2bF.hold = null;
            window.__gs.run.sim.s.z = z;
          }, c.from),
        ),
      );
    }
  } else {
    for (const h of c.holds) {
      const hz = await where(h);
      await p.evaluate((z) => (window.__m2bF.hold = z), hz);
      for (let k = 0; k < c.states.length; k++) {
        await p.evaluate((kk) => window.__m2bR.apply(kk), k);
        await p.waitForTimeout(250);
      }
      await p.evaluate(() => window.__m2bR.apply(0));
      await p.waitForTimeout(c.holdWarm);
      const before = await look();
      await p.evaluate(() => {
        window.__m2bName();
        const R = window.__m2bR;
        R.recs.length = 0;
        R.byTag.clear();
        R.n = 0;
        R.k = -1;
        window.__m2bT.matched.clear();
        window.__m2bT.held = 0;
        window.__m2bT.on = true;
        // (A census beside the trace, so the page says what was sent in the hold.)
        const C = window.__m2bC;
        C.byKey.clear();
        C.last.clear();
        C.frames = 0;
        C.glFrames.length = 0;
        C.on = true;
        R.on = true;
      });
      await firing(c.holdMs);
      const got = await p.evaluate(({ skip, top }) => {
        const R = window.__m2bR;
        const T = window.__m2bT;
        const C = window.__m2bC;
        R.on = false;
        T.on = false;
        C.on = false;
        window.__m2bF.noUpload = null;
        const n = C.frames;
        const rows = [...C.byKey.entries()]
          .map(([k, e]) => ({ key: k, kind: e.kind, frames: e.frames, share: +(e.frames / Math.max(1, n)).toFixed(3), bytesPerFrame: Math.round(e.bytes / Math.max(1, n)) }))
          .sort((a, b) => b.frames - a.frames)
          .slice(0, top);
        return { recs: R.recs.filter((r) => r.s >= skip).map((r) => [r.k, r.s, r.z, +r.sc.toFixed(3), r.gpu === null ? null : +r.gpu.toFixed(3), r.cy]), matched: [...T.matched], held: T.held, census: { frames: n, rows } };
      }, { skip: c.skip, top: c.top });
      const after = await look();
      // By state, and by round (a cycle, ABBA when abba) each state's median against the first state's in the same round.
      const S = c.states.length;
      const stat = (v) => {
        const s = v.filter((x) => x !== null && Number.isFinite(x)).sort((a, b) => a - b);
        if (!s.length) return null;
        const at = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))];
        return { n: s.length, p50: +at(0.5).toFixed(3), p95: +at(0.95).toFixed(3), mean: +(s.reduce((a, b) => a + b, 0) / s.length).toFixed(3) };
      };
      const med = (v) => {
        const s = v.filter((x) => x !== null && Number.isFinite(x)).sort((a, b) => a - b);
        return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null;
      };
      const col = { gpu: 4, script: 3 };
      const byState = {};
      for (let k = 0; k < S; k++) {
        const rows = got.recs.filter((r) => r[0] === k);
        byState[c.states[k].name] = Object.fromEntries(Object.entries(col).map(([n, i]) => [n, stat(rows.map((r) => r[i]))]));
      }
      const byCy = new Map();
      for (const r of got.recs) {
        if (!byCy.has(r[5])) byCy.set(r[5], { rows: Array.from({ length: S }, () => []) });
        byCy.get(r[5]).rows[r[0]].push(r);
      }
      // (The last round, cut short by the hold's end, only when every state has frames in it.)
      const cycles = [...byCy.values()].filter((cy) => cy.rows.every((x) => x.length > 0));
      const paired = {};
      for (const [n, i] of Object.entries(col)) {
        for (let k = 1; k < S; k++) {
          const d = cycles
            .map((cy) => {
              const a = med(cy.rows[0].map((r) => r[i]));
              const b = med(cy.rows[k].map((r) => r[i]));
              return a === null || b === null ? null : b - a;
            })
            .filter((x) => x !== null);
          if (!d.length) continue;
          const m = d.reduce((a, b) => a + b, 0) / d.length;
          const sd = Math.sqrt(d.reduce((a, b) => a + (b - m) * (b - m), 0) / Math.max(1, d.length - 1));
          paired[`${c.states[k].name} − ${c.states[0].name}: ${n}`] = { cycles: d.length, mean: +m.toFixed(3), ci95: +((1.96 * sd) / Math.sqrt(d.length)).toFixed(3), median: +med(d).toFixed(3) };
        }
      }
      out.holds.push({ hold: hz, before, after, frames: got.recs.length, cycles: cycles.length, byState, paired, matched: got.matched, heldPuts: got.held, census: got.census, raw: c.raw ? got.recs : undefined });
    }
  }
  if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {});
  await p.evaluate(() => (window.__m2bstop = true)).catch(() => {});
  await p.close();
  return JSON.stringify({ name: c.name, cfg: Object.assign({}, c, { saveFile: undefined }), loadMs, meta, ...out, errors: errors.slice(0, 20) });
}
