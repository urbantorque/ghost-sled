// Round 12, q5: the stills and traces of q5's items, in the page playwright-cli holds. Guarded by scripts/r12/q5-looks.sh
// (q5-guard.sh: the release on 4970, the dev server on 4971).
//   window.__q5l = { base, out, tag, mode, sizes: [[w, h], ...], save, ... }
// - mode 'row1' (item 1): a first visit (storage cleared) at each size, run 1 carried to the line, Run Again, and run 2
//   (Frostfang on a first visit) left to ride itself: from its first gate's row rising to the gate, a still every 150 ms
//   and each frame's tag boxes (the arch tags' kept rects) and the arches' anchors, so a tag off the screen is counted.
// - mode 'trace' (items 2 and 3, the dev server: the Voice and the row's reckoning read in the page): a first visit's
//   runs 2 and 3 ridden as qa's session rode them (run 2: nothing until its row, then the mouse; run 3: the keys), each
//   frame's sled, its reckoned speed (archtags.ts rowSpeed), the Voice's reserve, its last new thing, what stands, and
//   the row's due gate, as they change.
// - mode 'fps' (items 4 and 5): the mid-50 save with `?fps` at each size, a plain run and a mirrored one carried to the
//   results; the card's box against the moment's and Ride's, a still; then Backspace with focus where the results left
//   it (no click on the card first): whether the card closed, where focus went.
// - mode 'settings' (item 7): the title's Settings opened by the mouse and closed by Backspace, then opened by a key
//   (Enter on the focused door) and closed by Backspace: where focus stood each time.
// - mode 'title' (item 8): a save put in (`save`), its first title at each size, a still and the logo's and the chips'
//   boxes.
// - mode 'results' (item 6): a first visit's runs carried to their results at each size, stills of each results screen
//   and the moment's box against the rider's on screen (world.riderScreen).
// The console's errors and warnings are kept.
async (page) => {
  const c = Object.assign(
    { base: 'http://127.0.0.1:4970/', out: '', tag: 'q5', mode: 'row1', sizes: [[907, 510]], q: '?platform=mock&mockAds=1&mockAdDelay=1500', save: '', touch: false },
    (await page.evaluate(() => window.__q5l).catch(() => null)) || {},
  );
  const msgs = [];
  let step = 'boot';
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error' || t === 'warning') msgs.push({ step, type: t, text: m.text().slice(0, 300) });
  });
  page.on('pageerror', (e) => msgs.push({ step, type: 'pageerror', text: String(e).slice(0, 300) }));
  const wait = (ms) => page.waitForTimeout(ms);
  const out = { tag: c.tag, mode: c.mode, base: c.base, sizes: {}, notes: [] };
  const shots = [];
  const shot = async (name) => {
    const f = `${c.out}${c.tag}-${name}.png`;
    await page.screenshot({ path: f }).catch((e) => out.notes.push(`shot ${name}: ${String(e).slice(0, 100)}`));
    shots.push(f);
    return f;
  };
  const phase = (p, t = 90000) => page.waitForFunction((p) => window.__gs && window.__gs.phase === p, p, { timeout: t, polling: 50 }).then(() => true).catch(() => false);
  const ready = async () => {
    await phase('title', 120000);
    return page.waitForFunction(() => window.__gs && window.__gs.world && !window.__gs.world.warming && !!Array.from(document.querySelectorAll('[data-fk="ride"]')).find((e) => e.checkVisibility()), null, { timeout: 120000, polling: 100 }).then(() => true).catch(() => false);
  };
  const pressSel = async (sel) => {
    const r = await page.evaluate((sel) => {
      const el = Array.from(document.querySelectorAll(sel)).find((e) => e.checkVisibility() && !e.closest('[inert]'));
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    }, sel).catch(() => null);
    if (!r) return false;
    await page.mouse.click(r.x, r.y);
    return true;
  };
  const fk = (k) => pressSel(`[data-fk="${k}"]`);
  const focusName = () =>
    page.evaluate(() => {
      const a = document.activeElement;
      if (!a || a === document.body) return 'body';
      const f = a.getAttribute('data-fk');
      return `${f ? 'fk:' + f + ' ' : ''}${a.tagName.toLowerCase()}.${String(a.className).split(' ').slice(0, 2).join('.')}`;
    }).catch(() => 'error');
  // The sled carried along the safe line at 30 m/s (and to 90 m from the line with `to`), as qa's session carried it.
  const pin = (to) =>
    page.evaluate((to) => {
      window.__pinOn = true;
      if (!window.__pinLoop) {
        window.__pinLoop = true;
        const loop = () => {
          const rr = window.__gs && window.__gs.run;
          if (rr && !rr.sim.s.crashed && window.__pinOn && window.__gs.phase === 'run') {
            const q = rr.sim.s;
            const cc = rr.sim.course;
            q.x = cc.safeX(q.z);
            q.y = cc.ground(q.x, q.z);
            q.vx = ((cc.safeX(q.z + 1) - cc.safeX(q.z - 1)) * 30) / 2;
            q.vz = 30;
            q.vy = 0;
            q.speed = 30;
            q.grounded = true;
            q.heading = Math.atan2(q.vx, q.vz);
            q.velHeading = q.heading;
            q.invuln = 10;
          }
          requestAnimationFrame(loop);
        };
        loop();
      }
      if (to) {
        const r = window.__gs.run;
        if (r) r.sim.s.z = Math.max(r.sim.s.z, (r.sim.course.finishZ ?? r.sim.course.length ?? 4470) - 90);
      }
    }, to);
  const unpin = () => page.evaluate(() => void (window.__pinOn = false)).catch(() => {});
  const toResults = async () => {
    await pin(true);
    const fin = await phase('finished', 40000);
    const res = await phase('results', 40000);
    await unpin();
    if (!fin || !res) out.notes.push(`${step}: the results did not come (finished ${fin}, results ${res})`);
    await wait(4200);
    return res;
  };
  const fresh = async () => {
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 }).catch(() => {});
    await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch {} });
    await page.goto('about:blank');
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await ready();
    await wait(1200);
  };
  const putSave = async (path, extra = '') => {
    await page.goto(c.base + c.q, { waitUntil: 'domcontentloaded', timeout: 120000 }).catch(() => {});
    await page.route('**/__q5-save.json', (r) => r.fulfill({ path, contentType: 'application/json' }));
    const save = await page.evaluate(() => fetch('./__q5-save.json').then((x) => x.text()));
    await page.unroute('**/__q5-save.json');
    await page.evaluate((s) => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('ghostsled.save.v1', s); }, save);
    await page.goto('about:blank');
    await page.goto(c.base + c.q + extra, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await ready();
    await wait(1500);
  };
  // Run 1 of a first visit from the title to its results.
  const run1 = async () => {
    if (!(await fk('ride'))) out.notes.push(`${step}: no Ride`);
    await phase('run', 60000);
    await wait(800);
    await toResults();
  };
  const again = async () => {
    if (!(await fk('again'))) await page.keyboard.press('Space');
    return phase('run', 60000);
  };

  // ---------------------------------------------------------------- item 1: the first gate's row at each size
  if (c.mode === 'row1') {
    for (const [w, h] of c.sizes) {
      const key = `${w}x${h}`;
      step = key;
      await page.setViewportSize({ width: w, height: h });
      await fresh();
      await run1();
      out.sizes[key] = {};
      for (let n = 2; n <= 4; n++) {
      await again();
      await wait(100);
      const info = await page.evaluate(() => { const r = window.__gs.run; return { m: window.__gs.mountain.id, gates: r.sim.charmGates.map((g) => Math.round(g.z)) }; }).catch(() => null);
      const up = await page.waitForFunction(() => window.__gs.world.archTags.nRects > 0, null, { timeout: 12000, polling: 16 }).then(() => true).catch(() => false);
      const frames = [];
      const run = `run${n}-${info ? info.m : ''}`;
      if (!up) out.notes.push(`${key} ${run}: no row in 12 s`);
      else {
        const t0 = Date.now();
        let k = 0;
        while (Date.now() - t0 < 7000) {
          const f = await page.evaluate(() => {
            const gs = window.__gs;
            const a = gs.world.archTags;
            const r = gs.run;
            const g = r.sim.charmGates.find((x) => x.z > r.sim.s.z - 1);
            return { t: Math.round((r.sim.tick / 60) * 100) / 100, z: Math.round(r.sim.s.z * 10) / 10, gz: g ? Math.round(g.z) : null, w: innerWidth, n: a.nRects, rects: a.rects.slice(0, a.nRects).map((q) => [Math.round(q.x0), Math.round(q.x1)]), xs: a.xs.map((x) => Math.round(x)) };
          }).catch(() => null);
          if (!f) break;
          frames.push(f);
          f.still = await shot(`${key}-${run}-row-${String(k).padStart(2, '0')}-${f.t.toFixed(2)}s`);
          k++;
          if (f.gz !== null && f.z >= f.gz - 0.5) break;
          if (f.n === 0 && k > 3) break;
          await wait(60);
        }
      }
      // (Each frame's tags: any whose box leaves the screen while its arch is on it.)
      const off = frames.filter((f) => f.rects.some(([x0, x1]) => x0 < 0 || x1 > f.w)).map((f) => ({ t: f.t, rects: f.rects, xs: f.xs }));
      out.sizes[key][run] = { info, frames, off };
      if (info && info.m === (c.mtn || 'frostfang')) break;
      step = `${key} ${run}-finish`;
      await toResults();
      }
    }
  }

  // ---------------------------------------------------------------- items 2 and 3: the row's reckoning, traced
  if (c.mode === 'trace') {
    const hook = (label) =>
      page.evaluate(async (label) => {
        const at = await import('/src/render/archtags.ts');
        const V = window.__gsVoice;
        const T = (window.__q5T = window.__q5T || {});
        T[label] = [];
        let last = '';
        const loop = () => {
          const gs = window.__gs;
          const r = gs && gs.run;
          if (!r || window.__q5Label !== label) return;
          const s = r.sim.s;
          const a = gs.world.archTags;
          const rs = at.rowSpeed(r.sim);
          const e = {
            tick: r.sim.tick,
            vt: Math.round(V.t),
            z: Math.round(s.z * 10) / 10,
            v: Math.round(s.speed * 10) / 10,
            air: !s.grounded,
            pool: Math.round(s.boostPool * 10) / 10,
            draft: !!s.drafting,
            lan: Math.round(s.lantern),
            dash: s.dash > 0,
            rs: Math.round(rs * 10) / 10,
            res: V.reserved,
            last: Math.round(V.lastNew),
            due: a.dueGate ? Math.round(a.dueGate.z) : -1,
            n: a.nRects,
            stand: V.standing().map((x) => `${x.id}:${(x.words || '').slice(0, 24)}`).join('|'),
          };
          const k = `${e.air}${e.draft}${e.res}${e.last}${e.due}${e.n}${e.stand}${e.dash}`;
          if (k !== last || r.sim.tick % 6 === 0) {
            last = k;
            if (T[label].length < 5000) T[label].push(e);
          }
          if (gs.phase === 'run' || gs.phase === 'crashed') requestAnimationFrame(loop);
        };
        window.__q5Label = label;
        requestAnimationFrame(loop);
      }, label);
    const ride = async (s, mouse) => {
      const vp = page.viewportSize();
      const t0 = Date.now();
      let i = 0;
      while (Date.now() - t0 < s * 1000) {
        const ph = await page.evaluate(() => window.__gs.phase).catch(() => '');
        if (ph !== 'run' && ph !== 'crashed') break;
        if (mouse) {
          await page.mouse.move(vp.width * (i % 2 ? 0.7 : 0.3), vp.height * 0.6, { steps: 6 });
          await wait(300);
          if (i % 3 === 1) {
            await page.mouse.down();
            await wait(900);
            await page.mouse.up();
          } else await wait(300);
        } else {
          const k = i % 2 ? 'KeyD' : 'KeyA';
          await page.keyboard.down(k);
          await wait(380);
          await page.keyboard.up(k);
          if (i % 3 === 1) {
            await page.keyboard.down('Space');
            await wait(900);
            await page.keyboard.up('Space');
          } else await wait(300);
        }
        i++;
      }
    };
    const [w, h] = c.sizes[0];
    await page.setViewportSize({ width: w, height: h });
    for (let pass = 0; pass < (c.passes || 1); pass++) {
      step = `pass${pass}`;
      await fresh();
      await run1();
      for (const n of [2, 3, 4]) {
        await again();
        const label = `p${pass}-run${n}`;
        await hook(label);
        out.sizes[label] = { m: await page.evaluate(() => window.__gs.mountain.id).catch(() => '') };
        if (n === 2) {
          await page.waitForFunction(() => window.__gs.world.archTags.nRects > 0, null, { timeout: 9000, polling: 100 }).catch(() => {});
          await wait(400);
          await ride(6, true);
        } else await ride(6, false);
        await ride(3, false);
        out.sizes[label].trace = await page.evaluate((l) => (window.__q5T || {})[l] || [], label).catch(() => []);
        step = `${label}-finish`;
        await toResults();
        if (out.sizes[label].m === (c.mtn || 'gablefall')) break;
      }
    }
  }

  // ---------------------------------------------------------------- items 4 and 5: `?fps`'s card on the results
  if (c.mode === 'fps') {
    const box = () =>
      page.evaluate(() => {
        const r = (s) => {
          const e = Array.from(document.querySelectorAll(s)).find((x) => x.checkVisibility());
          if (!e) return null;
          const b = e.getBoundingClientRect();
          return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)];
        };
        return { flipped: !!document.querySelector('.gs9-results.is-flipped'), card: r('.gs-fps-card'), cls: document.querySelector('.gs-fps-card')?.className ?? null, mo: r('.gs9-mo'), go: r('[data-fk="again"]'), vw: innerWidth, vh: innerHeight };
      }).catch(() => null);
    const meets = (p, q) => !!p && !!q && p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
    for (const [w, h] of c.sizes) {
      const key = `${w}x${h}`;
      await page.setViewportSize({ width: w, height: h });
      await putSave(c.save, '&fps');
      for (const mirror of [false, true]) {
        const tag = `${key}-${mirror ? 'mirror' : 'plain'}`;
        step = tag;
        if (mirror) {
          if (!(await fk('mirror'))) {
            out.notes.push(`${tag}: no mirror on the title`);
            break;
          }
          await wait(1500);
        }
        if (!(await fk('ride'))) out.notes.push(`${tag}: no Ride`);
        await phase('run', 60000);
        await wait(1500);
        await toResults();
        const up = await page.waitForFunction(() => { const e = document.querySelector('.gs-fps-card'); return !!e && e.checkVisibility(); }, null, { timeout: 8000, polling: 100 }).then(() => true).catch(() => false);
        const b = await box();
        const o = { card: up, ...b, overMoment: b ? meets(b.card, b.mo) : null, overRide: b ? meets(b.card, b.go) : null, focusBefore: await focusName() };
        o.still = await shot(`${tag}-card`);
        // (Item 5: Backspace with focus where the results left it, no press on the card first.)
        await page.keyboard.press('Backspace');
        await wait(700);
        o.closedByBackspace = !(await page.evaluate(() => { const e = document.querySelector('.gs-fps-card'); return !!e && e.checkVisibility(); }).catch(() => true));
        o.focusAfter = await focusName();
        o.phaseAfter = await page.evaluate(() => window.__gs.phase).catch(() => '');
        o.stillAfter = await shot(`${tag}-after-backspace`);
        out.sizes[tag] = o;
        if (!mirror) {
          if (!(await fk('home'))) {
            out.notes.push(`${tag}: no Home`);
            break;
          }
          await ready();
          await wait(1500);
        }
      }
    }
  }

  // ---------------------------------------------------------------- item 7: Settings' focus as it closes
  if (c.mode === 'settings') {
    const [w, h] = c.sizes[0];
    await page.setViewportSize({ width: w, height: h });
    if (c.save) await putSave(c.save);
    else await fresh();
    step = 'mouse';
    const o = {};
    o.mouseOpened = await fk('door-settings');
    await wait(1200);
    o.mouseOpen = await shot('settings-mouse-open');
    await page.keyboard.press('Backspace');
    await wait(900);
    o.mouseClosedFocus = await focusName();
    o.mouseClosed = await shot('settings-mouse-closed');
    step = 'keys';
    await page.evaluate(() => document.querySelector('[data-fk="door-settings"]')?.focus());
    await page.keyboard.press('Enter');
    await wait(1200);
    o.keysOpenFocus = await focusName();
    await page.keyboard.press('Backspace');
    await wait(900);
    o.keysClosedFocus = await focusName();
    o.keysClosed = await shot('settings-keys-closed');
    out.sizes.settings = o;
  }

  // ---------------------------------------------------------------- item 8: a save's first title
  if (c.mode === 'title') {
    // (Round 12, q5, the critic's n4: `saves`, [path, tag] pairs, each taken at each size; a door's "New" measured.)
    for (const [w, h] of c.sizes) for (const [sv, st] of c.saves || [[c.save, '']]) {
      const key = `${w}x${h}${st}`;
      step = key;
      await page.setViewportSize({ width: w, height: h });
      await putSave(sv);
      await wait(1500);
      const b = await page.evaluate(() => {
        const r = (e) => {
          if (!e) return null;
          const q = e.getBoundingClientRect();
          return [Math.round(q.left), Math.round(q.top), Math.round(q.right), Math.round(q.bottom)];
        };
        const vis = (s) => Array.from(document.querySelectorAll(s)).filter((e) => e.checkVisibility());
        const logo = vis('.gs9-t > .gs-logo').map(r);
        const chips = vis('.gs9-t .gs9-chip').map(r);
        const doors = vis('.gs9-t .gs9-door').map((e) => [e.getAttribute('data-fk'), ...r(e)]);
        // (The chips' top against the logo's foot: over it when the first is less.)
        const gap = logo[0] && chips.length ? Math.min(...chips.map((q) => q[1])) - logo[0][3] : null;
        // (Each "New": its box, its door's, its door's words as text boxes (a Range's line boxes, not the padding), the
        // overlap with each, and with the next door's box and the line over the doors.)
        const textBoxes = (el) => {
          const out = [];
          for (const s of el.querySelectorAll('.gs9-door-l, .gs9-door-s')) {
            if (!s.checkVisibility()) continue;
            for (const part of s.querySelectorAll('.gs9-door-long, .gs9-door-short').length ? Array.from(s.children).filter((x) => x.checkVisibility()) : [s]) {
              const rg = document.createRange();
              rg.selectNodeContents(part);
              for (const q of rg.getClientRects()) if (q.width > 0 && q.height > 0) out.push([q.left, q.top, q.right, q.bottom].map((v) => Math.round(v * 10) / 10));
            }
          }
          return out;
        };
        const over = (a, b) => [Math.round((Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * 10) / 10, Math.round((Math.min(a[3], b[3]) - Math.max(a[1], b[1])) * 10) / 10];
        const all = vis('.gs9-t .gs9-door');
        // (The line over the doors, as text boxes: the doors' row's previous block.)
        const prev = document.querySelector('.gs9-t .gs9-doors')?.previousElementSibling;
        const above = [];
        if (prev && prev.checkVisibility()) {
          const rg = document.createRange();
          rg.selectNodeContents(prev);
          for (const q of rg.getClientRects()) if (q.width > 0 && q.height > 0) above.push([q.left, q.top, q.right, q.bottom].map((v) => Math.round(v * 10) / 10));
        }
        const badges = vis('.gs9-t .gs9-door .gs9-new').map((n) => {
          const door = n.closest('.gs9-door');
          const q = n.getBoundingClientRect();
          const bx = [q.left, q.top, q.right, q.bottom].map((v) => Math.round(v * 10) / 10);
          const text = textBoxes(door);
          const hits = text.map((tb) => over(bx, tb)).filter(([x, y]) => x > 0 && y > 0);
          const next = all[all.indexOf(door) + 1];
          const nb = next ? r(next) : null;
          return { door: door.getAttribute('data-fk'), badge: bx, doorBox: r(door), text, overText: hits, nextDoor: nb, overNext: nb ? over(bx, nb) : null, overAbove: above.map((a) => over(bx, a)).filter(([x, y]) => x > 0 && y > 0) };
        });
        return { logo, chips, doors, gap, doorRows: new Set(doors.map((d) => d[2])).size, badges, above };
      }).catch(() => null);
      out.sizes[key] = { ...b, still: await shot(`${key}-title`) };
    }
  }

  // ---------------------------------------------------------------- item 6: the results' words and the rider
  if (c.mode === 'results') {
    for (const [w, h] of c.sizes) {
      const key = `${w}x${h}`;
      step = key;
      await page.setViewportSize({ width: w, height: h });
      if (c.save) await putSave(c.save);
      else await fresh();
      const runs = [];
      for (let n = 1; n <= (c.runs || 2); n++) {
        if (n === 1) await fk('ride');
        else await again();
        await phase('run', 60000);
        await wait(1500);
        await toResults();
        await wait(1500);
        const b = await page.evaluate(() => {
          const r = (s) => {
            const e = Array.from(document.querySelectorAll(s)).find((x) => x.checkVisibility());
            if (!e) return null;
            const q = e.getBoundingClientRect();
            return [Math.round(q.left), Math.round(q.top), Math.round(q.right), Math.round(q.bottom)];
          };
          const rs = window.__gs.world.riderScreen;
          // (The lens's own reading: its mode, how far the words took the rider down, the words' box and the head's
          // point as it projected them (NDC); and the rider's highest mesh corner over its root, projected, for the
          // head's true height.)
          const w = window.__gs.world;
          const cam = w.cam;
          let top = -Infinity;
          let topP = null;
          try {
            w.rider.root.updateMatrixWorld(true);
            w.rider.root.traverse((o) => {
              if (!o.isMesh || !o.visible || !o.geometry) return;
              const g = o.geometry;
              if (!g.boundingBox) g.computeBoundingBox();
              const bb = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
              if (bb.max.y > top) {
                top = bb.max.y;
                const c = bb.getCenter(o.position.clone());
                c.y = bb.max.y;
                topP = c.project(cam.camera);
              }
            });
          } catch (e) { top = String(e); }
          const root = w.rider.root.position;
          const nd = (p) => (p ? [Math.round(p.x * 1000) / 1000, Math.round(p.y * 1000) / 1000] : null);
          const lens = { mode: cam.mode, finLow: cam.finLow, finRes: cam.finRes, box: cam.wordsBox ? { ...cam.wordsBox } : null, head: nd(cam.headProbe), rootY: root.y, top, topNdc: nd(topP), topPx: topP ? Math.round(((1 - topP.y) / 2) * innerHeight) : null };
          return { mo: r('.gs9-mo'), vd: r('.gs9-mo-vd'), col: r('.gs9-col'), rider: rs ? [Math.round(rs.x), Math.round(rs.y)] : null, lens, text: (document.querySelector('.gs9-mo')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120) };
        }).catch(() => null);
        runs.push({ n, ...b, still: await shot(`${key}-results${n}`) });
      }
      out.sizes[key] = runs;
    }
  }

  out.console = msgs;
  out.shots = shots.length;
  return JSON.stringify(out);
}
