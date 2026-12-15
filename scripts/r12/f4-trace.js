// Round 12, the f4 lane (notes/r12-f4.md): where Lanternfall's first charm gate's arches spend the frame's GPU time
// against the Cloud Sea. One page, opened and closed by this call, on a release build (g6-serve's /a/ or /b/) or the
// dev server (`path: ''`, where g0's probe can split the frame: postfx/passprobe.ts).
//
// The page is G6's cruise on a returning save (scripts/playtest/g6/g6.js, `cruiseSave`): the mid-50 save, so the run is
// a save's 51st and the first gate stands at 575 m; the Low a player reaches (`tier: 'reached'`); the scaler pinned at
// full size; 1280x720; the CPU throttled `throttle` times once the run is up. The sled is held on the safe line at
// `speed` and, unlike the cruise, held at each metre of `holds` in turn (its z put back every frame), so every state
// draws the same picture and the turns can be short.
//
// The states (`states`: each a name and code run in the page with `F`, the switches below) are taken in turn, `period`
// frames each, round and round; the first `skip` frames after a change are not kept. Each frame keeps its state, its
// metre, its script (App.frame, ms at the throttle) and its GPU time (the game's own frame query, gputimer.ts, read by
// its tag). The switches, read each frame by hooks on the world's parts:
//   F.hide     the arches' mesh hidden after charmGates.update (b3c's "hidden")
//   F.order    the arches drawn at this render order (null: as the game draws them)
//   F.single   the arches' material drawn in one pass (three draws a see-through two-sided material twice, its back
//              faces then its front, each pass a program change and every uniform uploaded again)
//   F.alt      the arches drawn with a copy of their material whose fragment shader has no cut (`uClipY`'s discard);
//              or a name of `alts` ({ name: { vs: [[from, to]], fs: [[from, to]] } }), a copy with its shaders patched
//   F.noSheet  the Cloud Sea's sheet hidden after lanternworld's update
//   F.sheetSingle  the sheet's material drawn in one pass
//   F.noTags   the arch tags not drawn (archTags.draw skipped)
//   F.noUpload the arches' instanced buffers not sent this frame (held still, their data is the same every frame)
//   F.burn     ms of the main thread spent, busy, just before the arches are drawn (their onBeforeRender): what the
//              GPU's frame query reads of the main thread's time at that place
// `spans: true` (dev server only): g0's spans on, each probe frame joined to its state (pre, scene, labels by state).
// `draws: true` (dev server only): after the frame turns, each state is held `turnMs` and g0 times every draw on its
// own, by label: the draws' table by state.
// `through` (metres): gates the sim rides through before the holds. A gate's offers are dealt when the one before it is
// crossed in a tick, so a page held past 575 m without riding through it draws no arch at 1550 m.
//   playwright-cli -s=r12-f4 eval "window.__f4Cfg = { base: 'http://127.0.0.1:4936/', path: 'b/' }"
//   playwright-cli -s=r12-f4 --raw run-code --filename=scripts/r12/f4-trace.js > page.json
async (page) => {
  const c = Object.assign(
    {
      name: 'x',
      base: 'http://127.0.0.1:4936/',
      path: 'b/',
      m: 4,
      tier: 'reached',
      w: 1280,
      h: 720,
      throttle: 6,
      speed: 30,
      holds: [330, 450, 530],
      holdWarm: 4000,
      holdMs: 20000,
      period: 6,
      skip: 2,
      states: [
        { name: 'hidden', code: 'F.hide = true' },
        { name: 'shown', code: 'F.hide = false' },
      ],
      spans: false,
      draws: false,
      turnMs: 1500,
      turns: 3,
      alts: null,
      through: null,
      q: '',
      fullSnow: true,
      saveFile: 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/perf0/fixtures/mid-50.json',
      raw: true,
    },
    // (m2-pages.sh puts each page's config in window.__m2Cfg.)
    (await page.evaluate(() => window.__f4Cfg || window.__m2Cfg).catch(() => null)) || {},
  );
  const ctx = page.context();
  const p = await ctx.newPage();
  await p.setViewportSize({ width: c.w, height: c.h });
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text().slice(0, 300));
  });
  // The save, put in through a page of the origin that is not the game (g6.js's cruiseSave).
  await p.route('**/__f4-blank', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>save</title>' }));
  await p.goto(c.base + '__f4-blank', { timeout: 60000 }).catch(() => {});
  await p.unroute('**/__f4-blank');
  await p.route('**/__f4-save.json', (r) => r.fulfill({ path: c.saveFile, contentType: 'application/json' }));
  const save = await p.evaluate(() => fetch('/__f4-save.json').then((x) => x.text()));
  await p.unroute('**/__f4-save.json');
  await p.evaluate((sv) => {
    localStorage.clear();
    localStorage.setItem('ghostsled.save.v1', sv);
  }, save);
  const url = `${c.base}${c.path}?platform=mock&debug${c.tier && c.tier !== 'reached' ? '&tier=' + c.tier : ''}&autoride=1&m=${c.m}${c.q}`;
  const t0 = Date.now();
  await p.goto(url, { timeout: 120000 });
  await p.waitForFunction(() => window.__gs && window.__gs.phase === 'run' && window.__gs.run && window.__gs.world, null, { timeout: 120000, polling: 250 });
  const loadMs = Date.now() - t0;
  const meta = await p.evaluate(
    ({ tier, speed, fullSnow, period, skip, states, alts }) => {
      const g = window.__gs;
      const w = g.world;
      if (fullSnow && w.liteSnow && w.liteSnow !== 'off') {
        w.terrain.setSnowLite(false);
        w.liteSnow = 'off';
      }
      if (tier === 'reached') g.tiers.force('low', g.tiers.tier);
      const s = g.scaler;
      s.frame = () => {};
      s.go(0);
      // The switches and the hooks that read them.
      const F = (window.__f4F = { hide: false, order: null, single: false, alt: false, noSheet: false, sheetSingle: false, noTags: false, burn: 0, hold: null, noUpload: false });
      const cg = w.charmGates;
      const cgu = cg.update.bind(cg);
      // (The arches' four instanced buffers, as charmgates.ts update marks them for upload every frame it draws.)
      const bufs = () => (cg.mesh ? [cg.mesh.instanceMatrix, cg.inst, cg.state, cg.tint] : []);
      cg.update = (...a) => {
        const vs = F.noUpload ? bufs().map((x) => x && x.version) : null;
        const r = cgu(...a);
        // (Held still, the arches' instance data is the same every frame: their versions put back, nothing is sent.)
        if (vs) bufs().forEach((x, i) => {
          if (x) x.version = vs[i];
        });
        const mesh = cg.mesh;
        if (mesh) {
          if (!cg.__f4alt && cg.mat) {
            // (The arches' material with no cut: the same uniforms, its fragment shader without the discard. And each
            // of `alts`, by name: the same, its shaders patched, each patch [from, to] in turn.)
            const make = (vs, fs) => {
              const alt = cg.mat.clone();
              alt.uniforms = cg.mat.uniforms;
              for (const [a, b] of vs || []) alt.vertexShader = alt.vertexShader.split(a).join(b);
              for (const [a, b] of fs || []) alt.fragmentShader = alt.fragmentShader.split(a).join(b);
              return alt;
            };
            cg.__f4alt = { true: make([], [['if (vWorld.y < uClipY) discard;', '']]) };
            for (const [n, sp] of Object.entries(alts || {})) cg.__f4alt[n] = make(sp.vs, sp.fs);
            mesh.onBeforeRender = () => {
              if (F.burn > 0) {
                const b0 = performance.now();
                while (performance.now() - b0 < F.burn) {}
              }
            };
          }
          const want = F.alt && cg.__f4alt && cg.__f4alt[String(F.alt)] ? cg.__f4alt[String(F.alt)] : cg.mat;
          if (mesh.material !== want) mesh.material = want;
          mesh.material.forceSinglePass = !!F.single;
          if (F.order !== null && mesh.visible) mesh.renderOrder = F.order;
          if (F.hide) mesh.visible = false;
        }
        return r;
      };
      const lw = w.lantern;
      if (lw) {
        const lu = lw.update.bind(lw);
        lw.update = (...a) => {
          const r = lu(...a);
          if (lw.sheets) {
            if (F.noSheet) lw.sheets.visible = false;
            lw.sheets.material.forceSinglePass = !!F.sheetSingle;
          }
          return r;
        };
      }
      const at = w.archTags;
      const ad = at.draw.bind(at);
      at.draw = (...a) => (F.noTags ? undefined : ad(...a));
      // Each frame: its state (turned every `period` frames while kept), its metre, its script, its GPU time by tag.
      const R = (window.__f4R = { on: false, n: 0, k: -1, since: 0, recs: [], byTag: new Map(), period, skip, states });
      const apply = (k) => {
        Object.assign(F, { hide: false, order: null, single: false, alt: false, noSheet: false, sheetSingle: false, noTags: false, burn: 0, noUpload: false });
        new Function('F', 'g', 'w', R.states[k].code)(F, g, w);
      };
      R.apply = apply;
      const orig = g.frame;
      const gt = g.gpuTimer;
      g.frame = function (now) {
        if (R.on) {
          const k = Math.floor(R.n / R.period) % R.states.length;
          if (k !== R.k) {
            R.k = k;
            R.since = 0;
            apply(k);
          } else R.since++;
          R.n++;
        }
        const t0 = performance.now();
        try {
          return orig.call(this, now);
        } finally {
          if (R.on) {
            const rec = { k: R.k, s: R.since, z: g.run ? +g.run.sim.s.z.toFixed(1) : -1, sc: performance.now() - t0, tag: gt ? gt.lastTag : -1, pid: w.g0 ? w.g0.frameNo : -1, gpu: null };
            R.recs.push(rec);
            if (rec.tag >= 0) R.byTag.set(rec.tag, rec);
          }
        }
      };
      if (gt && gt.available) {
        const prev = gt.onSample;
        gt.onSample = (ms, tag) => {
          const r = R.byTag.get(tag);
          if (r) {
            r.gpu = ms;
            R.byTag.delete(tag);
          }
          if (prev) prev(ms, tag);
        };
      }
      // The sled held on the safe line at `speed`, at F.hold when set (g6.js's pin, with the metre held).
      window.__f4stop = false;
      const pin = () => {
        const rr = window.__gs.run;
        if (rr && !rr.sim.s.crashed) {
          const q = rr.sim.s;
          const cc = rr.sim.course;
          if (F.hold !== null) q.z = F.hold;
          q.x = cc.safeX(q.z);
          q.y = cc.ground(q.x, q.z);
          q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * speed) / 2;
          q.vz = speed;
          q.vy = 0;
          q.speed = speed;
          q.grounded = true;
          q.heading = Math.atan2(q.vx, q.vz);
          q.velHeading = q.heading;
          q.invuln = 10;
        }
        if (!window.__f4stop) requestAnimationFrame(pin);
      };
      pin();
      const gl = w.renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        tier: g.tiers.tier,
        mountain: g.mountain && g.mountain.id,
        antialias: gl.getContextAttributes().antialias,
        canvas: [w.renderer.domElement.width, w.renderer.domElement.height],
        gpuName: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '',
        timer: !!(gt && gt.available),
        probe: !!w.g0,
        charmGates: g.run.sim.charmGates ? g.run.sim.charmGates.map((q) => Math.round(q.z)) : null,
        runs: g.save && g.save.data ? g.save.data.runs : null,
      };
    },
    { tier: c.tier, speed: c.speed, fullSnow: c.fullSnow, period: c.period, skip: c.skip, states: c.states, alts: c.alts },
  );
  const cdp = await ctx.newCDPSession(p);
  if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.throttle });
  // What the draw is at each hold: the arches' order, their cut, how many stand, the sheet shown, the tags.
  const look = () =>
    p.evaluate(() => {
      const w = window.__gs.world;
      const cg = w.charmGates;
      const lw = w.lantern;
      return {
        z: Math.round(window.__gs.run.sim.s.z),
        archOrder: cg.mesh ? cg.mesh.renderOrder : null,
        archCount: cg.mesh ? cg.mesh.count : null,
        archVisible: cg.mesh ? cg.mesh.visible : null,
        cut: cg.mat ? cg.mat.uniforms.uClipY.value : null,
        sheet: lw && lw.sheets ? { visible: lw.sheets.visible, order: lw.sheets.renderOrder, k: +lw.sheets.material.uniforms.uK.value.toFixed(3) } : null,
        lensOverTop: lw ? +(w.cam.camera.position.y - lw.cloudTop).toFixed(1) : null,
        programs: w.renderer.info.programs ? w.renderer.info.programs.length : null,
        calls: w.renderer.info.render.calls,
      };
    });
  // (Each gate of `through` crossed by the sim before the holds, so the next gate's offers are dealt: held 5 m short of it,
  // then let ride past it. A z put past a gate between two ticks never crosses it: the next gate then stands empty.)
  for (const gz of c.through || []) {
    await p.evaluate((z) => {
      window.__f4F.hold = z;
    }, gz - 5);
    await p.waitForTimeout(500);
    await p.evaluate(() => {
      window.__f4F.hold = null;
    });
    await p.waitForFunction((z) => window.__gs.run.sim.s.z > z, gz + 5, { timeout: 30000 });
  }
  const holds = [];
  for (const hz of c.holds) {
    await p.evaluate((z) => {
      window.__f4F.hold = z;
    }, hz);
    // (Every state drawn once before the hold is kept, so no program is compiled inside it.)
    for (let k = 0; k < c.states.length; k++) {
      await p.evaluate((kk) => window.__f4R.apply(kk), k);
      await p.waitForTimeout(250);
    }
    await p.evaluate(() => window.__f4R.apply(0));
    await p.waitForTimeout(c.holdWarm);
    const before = await look();
    await p.evaluate((spans) => {
      const R = window.__f4R;
      const w = window.__gs.world;
      R.recs.length = 0;
      R.byTag.clear();
      R.n = 0;
      R.k = -1;
      if (spans && w.g0) {
        w.g0.reset();
        w.g0.on = true;
      }
      R.on = true;
    }, c.spans);
    await p.waitForTimeout(c.holdMs);
    const got = await p.evaluate(({ spans, skip }) => {
      const R = window.__f4R;
      const w = window.__gs.world;
      R.on = false;
      const recs = R.recs.slice();
      let pf = null;
      if (spans && w.g0) {
        w.g0.on = false;
        pf = new Map(w.g0.frames.map((f) => [f.id, f]));
      }
      return recs.filter((r) => r.s >= skip).map((r) => {
        const f = pf ? pf.get(r.pid) : null;
        return [r.k, r.s, r.z, +r.sc.toFixed(3), r.gpu === null ? null : +r.gpu.toFixed(3), f ? +f.total.toFixed(3) : null, f ? +(f.ms.pre ?? 0).toFixed(3) : null, f ? +(f.ms.scene ?? 0).toFixed(3) : null, f ? +(f.ms.labels ?? 0).toFixed(3) : null];
      });
    }, { spans: c.spans, skip: c.skip });
    const after = await look();
    // By state: medians, means and p95 of the GPU and the script; and by cycle, each state's median against the first
    // state's in the same cycle (the paired difference), with its mean and a 95% interval over the cycles.
    const S = c.states.length;
    const col = { gpu: 4, script: 3, probe: 5, pre: 6, scene: 7, labels: 8 };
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
    const byState = {};
    for (let k = 0; k < S; k++) {
      const rows = got.filter((r) => r[0] === k);
      byState[c.states[k].name] = Object.fromEntries(Object.entries(col).map(([n, i]) => [n, stat(rows.map((r) => r[i]))]));
    }
    // (A cycle is one turn of every state. Frames are in order, so a state's run of frames ends its turn.)
    const cycles = [];
    let cur = null;
    let lastK = -1;
    for (const r of got) {
      if (r[0] === 0 && lastK !== 0) {
        cur = { rows: Array.from({ length: S }, () => []) };
        cycles.push(cur);
      }
      lastK = r[0];
      if (cur) cur.rows[r[0]].push(r);
    }
    const paired = {};
    for (const [n, i] of Object.entries(col)) {
      for (let k = 1; k < S; k++) {
        const d = cycles.map((cy) => {
          const a = med(cy.rows[0].map((r) => r[i]));
          const b = med(cy.rows[k].map((r) => r[i]));
          return a === null || b === null ? null : b - a;
        }).filter((x) => x !== null);
        if (!d.length) continue;
        const m = d.reduce((a, b) => a + b, 0) / d.length;
        const sd = Math.sqrt(d.reduce((a, b) => a + (b - m) * (b - m), 0) / Math.max(1, d.length - 1));
        const sorted = [...d].sort((a, b) => a - b);
        paired[`${c.states[k].name} − ${c.states[0].name}: ${n}`] = { cycles: d.length, mean: +m.toFixed(3), ci95: +((1.96 * sd) / Math.sqrt(d.length)).toFixed(3), median: +med(sorted).toFixed(3) };
      }
    }
    holds.push({ hold: hz, before, after, frames: got.length, cycles: cycles.length, byState, paired, raw: c.raw ? got : undefined });
  }
  // The draws, each timed on its own (g0's `draws`), by state: each state held `turnMs`, `turns` times round.
  let draws = null;
  if (c.draws && meta.probe) {
    draws = [];
    for (const hz of c.holds) {
      await p.evaluate((z) => {
        window.__f4F.hold = z;
      }, hz);
      await p.waitForTimeout(1000);
      const tables = c.states.map(() => ({ frames: 0, rows: {} }));
      for (let t = 0; t < c.turns; t++) {
        for (let k = 0; k < c.states.length; k++) {
          await p.evaluate((kk) => {
            window.__f4R.apply(kk);
            window.__gs.world.g0.draws = 'time';
          }, k);
          await p.waitForTimeout(300);
          await p.evaluate(() => {
            const g0 = window.__gs.world.g0;
            g0.byLabel.clear();
            g0.byPass.clear();
            g0.drawFrames = 0;
          });
          await p.waitForTimeout(c.turnMs);
          const tb = await p.evaluate(() => {
            const g0 = window.__gs.world.g0;
            const t = g0.drawTable(200);
            return t;
          });
          // (Summed over the turns: each label's ms a frame weighted by the turn's frames.)
          const acc = tables[k];
          acc.frames += tb.frames;
          for (const d of tb.draws) {
            const a = (acc.rows[d.k] = acc.rows[d.k] || { perFrame: 0, ms: 0, tris: 0, f: 0 });
            a.perFrame += d.perFrame * tb.frames;
            a.ms += (d.ms ?? 0) * tb.frames;
            a.tris += d.tris * tb.frames;
            a.f += tb.frames;
          }
        }
      }
      await p.evaluate(() => {
        window.__gs.world.g0.draws = '';
      });
      const out = {};
      c.states.forEach((st, k) => {
        const acc = tables[k];
        const rows = Object.entries(acc.rows).map(([key, a]) => ({ k: key, perFrame: +(a.perFrame / Math.max(1, acc.frames)).toFixed(2), ms: +(a.ms / Math.max(1, acc.frames)).toFixed(3), tris: Math.round(a.tris / Math.max(1, acc.frames)) }));
        rows.sort((x, y) => y.ms - x.ms);
        out[st.name] = { frames: acc.frames, sum: +rows.reduce((s, r) => s + r.ms, 0).toFixed(3), rows };
      });
      draws.push({ hold: hz, look: await look(), byState: out });
    }
  }
  if (c.throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {});
  await p.evaluate(() => {
    window.__f4stop = true;
  }).catch(() => {});
  await p.close();
  return JSON.stringify({ name: c.name, cfg: Object.assign({}, c, { saveFile: undefined }), loadMs, meta, holds, draws, errors: errors.slice(0, 20) });
}
