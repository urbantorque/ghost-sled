// Round 12, the q0 lane (milestone 0, brief item 3): today's count. On the release build, from a first visit, runs 1 to
// 3 ridden as a new player would, and on every frame the things with words on screen beyond the HUD's four (ART.md 10:
// the place, the time under it, the lantern, pause) counted, each new one noted, and the place shown logged.
// Q6 runs it again on round 12's build: keep it working against the release (no /src imports in the game's page).
//
// What counts as one thing (one block of words a player has to read), each frame, sampled in a rAF callback queued
// after the game's own, so it reads what that frame paints:
//   - The DOM: every visible box under the UI with words in it, grouped by the unit it belongs to: the lesson, each
//     thumb ring's words, each callout line, each card, the combo, the score under the time, the race pill, the race
//     line, the line to the finish, the avalanche's gap and mirror, the mood's reveal; anything else with words is
//     kept as `other:<its class>` so nothing is missed. A box counts while its own opacity (its ancestors' multiplied)
//     is at least 0.25 and it has a size on screen. The four are left out whole (the place's arrow and count are the
//     place's).
//   - The world (drawn in the canvas, render/labels.ts, read from the game's own state): each rider's name tag shown
//     as a pill (a dot has no words and is not counted), each crash marker's tag, each graveyard's tag, "Your best" and
//     a friend's line tag, the speech chip, the edge chip for a rival off screen, and each arch's tag drawn at 0.25 of
//     its alpha or more (a tag the HUD stands over is drawn at 0.15 of it, a trace, and is not counted).
// A thing is new the frame it appears or its words change (digits ignored: a gap or a figure counting is not new); one
// that goes and comes back with the same words within a second is not new. The place is the numeral shown.
//
// Two modes:
//   - `count` (the score): runs 1 to 3, a frame at each moment that may be a worst one (a new most at once, a second
//     new thing inside 1.5 s, a second place change inside 2 s), every `every` s, and three, two and one second before
//     each charm gate (item 4's approaches).
//   - `stills` (the prototypes' backdrops, items 7 and 8): runs 1 and 2's first `stillsFor` s, a pair every `stillEvery` s, and on runs 2 and 3
//     three, two and one second before each gate: the frame as the game drew it, then the scene alone (the UI hidden,
//     the labels off), with the UI's DOM and the world's words with their places kept beside it. The ride goes on
//     between the two shots (about a fifth of a second); the sampler holds its breath while the UI is hidden.
//
// The pilot is round 11 qa's (r11-qa-sheet.js): the game's own human model (src/bot/bot.ts, imported from a dev server
// of the same tree on another origin) at a new player's skill, with what a new player does not know held back until a
// lesson says it; a real arrow key (or a drag on the left of a touch screen) 1.2 s into each run, and the boost pressed
// 0.8 s after its tip shows. Run 2's chaos is held at qa's seed (863172: Pinecrest, the Spirit Train) and run 3's at
// `chaos3`, so a reading on another build rides the same mountains and events. After run 1, a results' button that
// rides another mountain is passed over: Home, and the title's Ride (Pinecrest), as qa's sheet did.
// (Round 12, q1: `beats`, opt in: a still 0.25 s and 0.9 s after each director beat whose type, or "type:label words",
// matches one of its patterns (regexps), to look at a save, a crash's lost combo, a bank, the finish; `query`: more of the
// game's URL, e.g. "save=mid-10" on a dev server for a run past ten.)
//   playwright-cli -s=r12-q0-count eval "window.__q0c = { base, mods, out, tag, tier, touch, mode }"
//   playwright-cli -s=r12-q0-count --raw run-code --filename=scripts/r12/q0-count.js
async (page) => {
  const c = Object.assign(
    { base: 'http://127.0.0.1:4910/', mods: 'http://127.0.0.1:4911/', out: 'shots/r12/q0/count/', tag: 'keys', touch: false, tier: 'high', mode: 'count', runs: 3, every: 2, skills: [0.15, 0.15, 0.2], seed: 4101, chaos: { 2: 863172, 3: 2718281 }, pineAt: [1], maxRide: 200, stillsFor: 31, stillEvery: 1.5 },
    (await page.evaluate(() => window.__q0c).catch(() => null)) || {},
  );
  const errors = [];
  const warns = [];
  page.on('pageerror', (e) => errors.push([Date.now(), String(e).slice(0, 300)]));
  page.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error') errors.push([Date.now(), t.slice(0, 300)]);
    else if (m.type() === 'warning') warns.push(t.slice(0, 200));
  });
  const vp = page.viewportSize();
  const report = { tag: c.tag, mode: c.mode, cfg: { ...c }, viewport: vp, runs: [], notes: [], started: new Date().toISOString() };
  const dir = c.out + c.tag + '/';

  // ------------------------------------------------------------ in the page: the sampler (one rAF callback a frame)
  const SAMPLER = () => {
    const old = window.__q0;
    if (old && old.raf) cancelAnimationFrame(old.raf);
    const FOUR = ['gs-place', 'gs-clock', 'gs-lantern', 'gs-pausebtn'];
    const UNITS = [
      ['lesson', 'gs10-lesson'],
      ['ring', 'gs10-ring-w'],
      ['callout', 'gs-call-wrap'],
      ['card', 'gs-card'],
      ['combo', 'gs-combo'],
      ['score', 'gs-score'],
      ['pill', 'gs-next'],
      ['toline', 'gs-toline'],
      ['raceline', 'gs-raceline'],
      ['danger', 'gs-danger'],
      ['avalanche', 'gs-av'],
      ['reveal', 'gs-reveal'],
    ];
    const MIN_OP = 0.25;
    const GRACE_MS = 1000;
    const Q = (window.__q0 = { on: true, pause: false, run: 0, runObj: null, claimNext: true, t0: 0, ev: [], prev: new Map(), seen: new Map(), place: '', count: 0, stats: {}, want: null, wantT: 0, arch: [], archNames: null, newsAt: [], placeAt: [], lastFrame: 0, gateSaid: {}, raf: 0 });
    const ids = new WeakMap();
    let nid = 0;
    const uid = (el) => {
      let v = ids.get(el);
      if (!v) ids.set(el, (v = ++nid));
      return v;
    };
    const norm = (s) => s.replace(/[0-9][0-9,.]*/g, '#').replace(/\s+/g, ' ').trim();
    // (The race pill and the edge chip are one rider's: a new rider is new; its gap and its side are not.)
    const normK = (k, s) => (k === 'pill' || k === 'edge' ? norm(s).replace(/\s*(# [ms]\s*)?(ahead|behind you|behind|side by side)$/i, '').replace(/\s*# [ms]$/, '') : norm(s));
    const onScreen = (r) => r.width >= 2 && r.height >= 2 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
    const nearestClass = (el) => {
      for (let e = el; e && e !== document.body; e = e.parentElement) {
        const k = Array.from(e.classList).find((x) => /^gs/.test(x));
        if (k) return [k, e];
      }
      return ['body', document.body];
    };
    // The DOM's units: a walk that leaves out what is not drawn (display none, or faded under MIN_OP with its
    // ancestors), the four, and the screen reader's copy.
    const domUnits = (out, rects) => {
      const root = document.querySelector('.gs-ui') || document.body;
      // (Round 12, q1, Q6: the touch bar, 44 px: the smallest control in sight in a run, every 15th frame.)
      if (Q.run > 0 && Q.minTouch && (Q.nTouch = (Q.nTouch || 0) + 1) % 15 === 0)
        for (const b of root.querySelectorAll('button, [role="button"]')) {
          if (!b.checkVisibility || !b.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
          const r = b.getBoundingClientRect();
          if (!onScreen(r)) continue;
          const m = Math.min(r.width, r.height);
          if (m < Q.minTouch.px) Q.minTouch = { px: Math.round(m), cls: String(b.className).slice(0, 40), t: Math.round(performance.now() - Q.t0) / 1000 };
        }
      const walk = (el, op, unit, uel) => {
        for (let ch = el.firstChild; ch; ch = ch.nextSibling) {
          if (ch.nodeType === 3) {
            const s = ch.textContent;
            if (!s || !s.trim()) continue;
            if (getComputedStyle(el).visibility !== 'visible') continue;
            const r = el.getBoundingClientRect();
            if (!onScreen(r)) continue;
            let key = unit;
            let owner = uel;
            if (!key) {
              const [k, e] = nearestClass(el);
              key = 'other:' + k;
              owner = e;
            }
            // (Round 12, q1, Q6: the type bar, 12 px: the smallest type a counted word is drawn at, each run.)
            const px = parseFloat(getComputedStyle(el).fontSize);
            if (Q.run > 0 && Q.minPx && px < Q.minPx.px) Q.minPx = { px, k: key, x: s.trim().slice(0, 40), t: Math.round(performance.now() - Q.t0) / 1000 };
            const id = key + '#' + uid(owner);
            const u = out.get(id);
            if (u) u.x += ' ' + s.trim();
            else {
              out.set(id, { k: key, x: s.trim() });
              if (rects) {
                const b = owner.getBoundingClientRect();
                rects[id] = [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)];
              }
            }
          } else if (ch.nodeType === 1) {
            const cl = ch.classList;
            if (ch.tagName === 'CANVAS' || ch.tagName === 'SCRIPT' || ch.tagName === 'STYLE') continue;
            // (The title leaving, in a run's first third of a second, is the title's, not the run's.)
            if (cl.contains('gs-sr') || cl.contains('gs-title')) continue;
            if (FOUR.some((k) => cl.contains(k))) continue;
            const cs = getComputedStyle(ch);
            if (cs.display === 'none') continue;
            const o = op * Number(cs.opacity);
            if (o < MIN_OP) continue;
            let u = unit;
            let ue = uel;
            if (!u) {
              for (const [k, cls] of UNITS) {
                if (cl.contains(cls)) {
                  u = k;
                  ue = ch;
                  break;
                }
              }
            }
            walk(ch, o, u, ue);
          }
        }
      };
      walk(root, 1, null, null);
      for (const u of out.values()) u.x = u.x.replace(/\s+/g, ' ').trim().slice(0, 120);
    };
    // The world's words (render/ghosts.ts and archtags.ts, drawn in the canvas): read from the game's own state.
    const worldUnits = (out, where, arch) => {
      const gs = window.__gs;
      const G = gs && gs.world && gs.world.ghosts;
      if (!G || G.labels === false) return;
      const tagOf = (t) => t && t.a === 1 && !t.dot;
      const put = (id, k, x, t, extra) => {
        out.set(id, { k, x });
        if (where && t) where[id] = Object.assign({ x: Math.round(t.x), y: Math.round(t.y), w: t.w, h: t.h, s: t.scale, c: t.art ? t.art.c : null, form: t.art ? t.art.form : null }, extra || {});
      };
      for (const it of G.items || []) {
        if (tagOf(it.tag)) {
          const a = it.tag.art;
          const x = it.tw ? it.tw : a.text + (a.sub ? ' · ' + a.sub : '');
          put('tag#' + it.id, 'tag', x, it.tag, { ringed: !!it.ringed, kind: it.kind, name: a.text, sub: a.sub, acc: a.a });
        }
        if (it.markTag && tagOf(it.markTag)) put('mark#' + it.id, 'marker', it.markTag.art.text, it.markTag);
      }
      if (tagOf(G.bestTag)) put('line#best', 'line', G.bestTag.art.text + (G.bestTag.art.sub ? ' · ' + G.bestTag.art.sub : ''), G.bestTag);
      if (tagOf(G.friendTag)) put('line#friend', 'line', G.friendTag.art.text + (G.friendTag.art.sub ? ' · ' + G.friendTag.art.sub : ''), G.friendTag);
      (G.graves || []).forEach((g, i) => {
        if (tagOf(g.tag)) put('grave#' + i, 'grave', g.tag.art.text + ' / ' + (g.tag.art.sub || ''), g.tag);
      });
      if (G.sayOn) {
        out.set('say', { k: 'say', x: G.sayText });
        if (where) where.say = { x: Math.round(G.sayX), y: Math.round(G.sayY), w: G.sayW, h: G.sayH, acc: G.sayAcc, lines: (G.sayLines || []).map((l) => l.text) };
      }
      if (G.rivalA > 0.5 && G.rivalW > 0) {
        out.set('edge', { k: 'edge', x: (G.rivalName + ' ' + G.rivalTxt).trim() });
        if (where) where.edge = { x: Math.round(G.rivalX), y: Math.round(G.rivalY), ang: G.rivalAng, w: G.rivalW, c: G.rivalC, name: G.rivalName, txt: G.rivalTxt };
      }
      for (const a of arch) {
        if (a.a < MIN_OP) continue;
        out.set('arch#' + a.text, { k: 'arch', x: a.text });
        if (where) where['arch#' + a.text] = { x: Math.round(a.x), y: Math.round(a.y), a: a.a, col: a.col, text: a.text };
      }
    };
    Q.snapshot = () => {
      const out = new Map();
      const rects = {};
      const where = {};
      domUnits(out, rects);
      worldUnits(out, where, Q.archLast || []);
      const units = [];
      for (const [id, u] of out) units.push({ id, k: u.k, x: u.x, r: rects[id] || null, w: where[id] || null });
      return units;
    };
    // The arches' tags: their draw (archtags.ts) is wrapped to keep each tag's gist, place and alpha as drawn.
    const hookArch = () => {
      const gs = window.__gs;
      const A = gs && gs.world && gs.world.archTags;
      if (!A || A.__q0) return;
      A.__q0 = true;
      const oDraw = A.draw;
      const oTag = A.tag;
      A.draw = function (b, ...rest) {
        const own = Object.prototype.hasOwnProperty.call(b, 'run');
        const oRun = b.run;
        const names = new Map();
        b.run = function (text, face) {
          const r = oRun.call(this, text, face);
          // (Round 12, q1: the gate's row sets its gist in the 'row' face.)
          if (r && (face === 'name' || face === 'row')) names.set(r, text);
          return r;
        };
        Q.archNames = names;
        try {
          return oDraw.call(this, b, ...rest);
        } finally {
          if (own) b.run = oRun;
          else delete b.run;
        }
      };
      A.tag = function (b, x, y, run, col, a, ...rest) {
        if (run && Q.archNames) Q.arch.push({ text: Q.archNames.get(run) || '?', x, y, a, col });
        return oTag.call(this, b, x, y, run, col, a, ...rest);
      };
      // The scene alone, for the stills: the labels off for the frames Q.bare holds (app.ts passes `labels` each frame).
      const W = gs.world;
      const oFrame = W.frame;
      W.frame = function (v) {
        // (The edge chip eases out over frames, ghosts.ts rivalA: s1's scenes kept a quarter of its plate. Out at once.)
        if (Q.bare && v) {
          v.labels = false;
          if (W.ghosts) W.ghosts.rivalA = 0;
        }
        return oFrame.call(this, v);
      };
    };
    const frame = () => {
      Q.raf = requestAnimationFrame(frame);
      const now = performance.now();
      const gap = Q.lastFrame ? now - Q.lastFrame : 0;
      Q.lastFrame = now;
      if (!Q.on) return;
      const gs = window.__gs;
      if (!gs) return;
      hookArch();
      const ph = gs.phase;
      if (ph === 'run' && gs.run && gs.run !== Q.runObj) {
        Q.runObj = gs.run;
        if (Q.claimNext) {
          Q.claimNext = false;
          Q.run++;
          Q.t0 = now;
          Q.prev = new Map();
          Q.seen = new Map();
          Q.place = '';
          Q.newsAt = [];
          Q.placeAt = [];
          Q.gateSaid = {};
          Q.minPx = { px: Infinity };
          Q.minTouch = { px: Infinity };
          Q.stats[Q.run] = { frames: 0, over2: 0, over3: 0, max: 0, maxAt: 0, hist: [], hitches: 0, maxGap: 0, newN: 0 };
          Q.ev.push({ e: 'start', run: Q.run, t: 0, tick: gs.run.sim ? gs.run.sim.tick : null });
        } else Q.ev.push({ e: 'remade', run: Q.run, t: Math.round(now - Q.t0) / 1000 });
      }
      const live = Q.run > 0 && (ph === 'run' || ph === 'finished' || ph === 'crashed');
      if (!live || Q.pause) {
        Q.arch.length = 0;
        return;
      }
      const t = Math.round(now - Q.t0) / 1000;
      const sim = gs.run && gs.run.sim;
      const out = new Map();
      domUnits(out, null);
      worldUnits(out, null, Q.arch);
      Q.archLast = Q.arch.slice();
      Q.arch.length = 0;
      // What is new: a unit not here last frame, or its words changed (digits aside), and not seen with these words
      // in the last second.
      for (const [id, u] of out) {
        const p = Q.prev.get(id);
        const nx = normK(u.k, u.x);
        if (p && normK(p.k, p.x) === nx) continue;
        const g = u.k + '|' + nx;
        const last = Q.seen.get(g);
        const fresh = !(last !== undefined && now - last < GRACE_MS);
        Q.ev.push({ e: fresh ? 'n' : 'back', t, id, k: u.k, x: u.x, ph });
        if (fresh && ph === 'run') {
          Q.stats[Q.run].newN++;
          Q.newsAt.push(t);
          while (Q.newsAt.length && t - Q.newsAt[0] > 1.5) Q.newsAt.shift();
          if (Q.newsAt.length >= 2 && (!Q.want || Q.want === 'tick')) Q.want = 'news' + Q.newsAt.length;
        }
      }
      for (const [id, p] of Q.prev) if (!out.has(id)) Q.ev.push({ e: 'g', t, id, k: p.k });
      for (const u of out.values()) Q.seen.set(u.k + '|' + normK(u.k, u.x), now);
      Q.prev = out;
      const n = out.size;
      // (Round 12, q2, q1's item 15: both ways. `h` counts the score under the time as one of the HUD's four, as the
      // Voice does while it rides what pays it (its `size` 0): the frame's count less the score.)
      let h = n;
      for (const u of out.values()) if (u.k === 'score') h--;
      const st = Q.stats[Q.run];
      if (ph === 'run') {
        st.frames++;
        st.hist[n] = (st.hist[n] || 0) + 1;
        if (n > 2) st.over2++;
        if (n > 3) st.over3++;
        if (h > 2) st.over2H = (st.over2H || 0) + 1;
        if (h > (st.maxH || 0)) {
          st.maxH = h;
          st.maxHAt = t;
        }
        if (gap > 50) st.hitches++;
        if (gap > st.maxGap) st.maxGap = Math.round(gap);
        if (n > st.max) {
          st.max = n;
          st.maxAt = t;
          // (A gate's frame is never given up for a new most: the readers need all three.)
          if (n >= 3 && !(Q.want && /^gate/.test(Q.want))) Q.want = 'most' + n;
        }
      }
      if (n !== Q.count || h !== Q.countH) {
        Q.ev.push({ e: 'c', t, c: n, h });
        Q.count = n;
        Q.countH = h;
      }
      // The place shown (its numeral).
      const pn = document.querySelector('.gs-place-num');
      const ptxt = pn && pn.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ? (pn.textContent || '').trim() : '';
      if (ptxt !== Q.place) {
        Q.ev.push({ e: 'p', t, p: ptxt, was: Q.place });
        if (ptxt && Q.place && ph === 'run') {
          Q.placeAt.push(t);
          while (Q.placeAt.length && t - Q.placeAt[0] > 2) Q.placeAt.shift();
          if (Q.placeAt.length >= 2 && !Q.want) Q.want = 'place' + Q.placeAt.length;
        }
        Q.place = ptxt;
      }
      // The gates: three, two and one second before each (at the sled's speed then).
      if (sim && sim.charmGates && ph === 'run') {
        const s = sim.s;
        for (const g of sim.charmGates) {
          if (g.lane >= 0) continue;
          const dz = g.z - s.z;
          if (dz < 0) continue;
          const tt = dz / Math.max(4, s.speed);
          for (const k of [3, 2, 1]) {
            const key = g.index + ':' + k;
            if (tt <= k && !Q.gateSaid[key]) {
              Q.gateSaid[key] = true;
              Q.want = 'gate' + g.index + '-' + k + 's';
              Q.ev.push({ e: 'gate', t, gate: g.index, k, dz: Math.round(dz), v: Math.round(s.speed), offers: Array.from(g.offers) });
            }
          }
          break;
        }
      }
      if (Q.want) Q.wantT = t;
    };
    Q.raf = requestAnimationFrame(frame);
  };

  // ------------------------------------------------------------ in the page: the pilot, set on a run (qa's, round 11)
  const PILOT = async ([n, skill, seed]) => {
    const { Bot } = await import(window.__q0mods + 'src/bot/bot.ts');
    const gs = window.__gs;
    const run = gs.run;
    const sim = run.sim;
    const Q = window.__q0;
    window.__q0pilot = run;
    const bot = new Bot(sim, { skill, seed, sled: run.sled, name: 'pilot' });
    const P = { steerOK: n > 1, last: null, since: performance.now(), holdUntil: 0 };
    const ev = (o) => Q.ev.push(Object.assign({ e: 'sim', t: Math.round(performance.now() - Q.t0) / 1000, tick: sim.tick, z: Math.round(sim.s.z) }, o));
    run.input = {
      sample() {
        const real = gs.input.sample();
        const shown = gs.hints ? gs.hints.shown : null;
        const now = performance.now();
        const was = P.last;
        if (shown !== P.last) {
          P.last = shown;
          P.since = now;
        }
        const up = shown ? (now - P.since) / 1000 : 0;
        const b = bot.input();
        let steer = b & 15;
        let action = (b & 16) !== 0;
        let spirit = (b & 64) !== 0;
        const seen = gs.save.data.hintsSeen || {};
        const h = gs.save.data.hints || {};
        if (!P.steerOK) {
          if ((shown === 'steer' && up > 1.0) || (!shown && sim.tick > 240) || (h.steer || 0) > 0) P.steerOK = true;
          else steer = 4;
        }
        const crouchMet = (h.crouch || 0) > 0 || (seen.crouch || 0) > 0 || shown === 'crouch';
        if (!crouchMet) action = false;
        if (shown === 'crouch' && up > 0.7) action = true;
        if (was === 'crouch' && shown !== 'crouch' && (h.crouch || 0) > 0 && (h.pop || 0) === 0) P.holdUntil = now + 7000;
        if (now < P.holdUntil && shown !== 'pop') action = true;
        if (shown === 'pop' && up <= 0.35 && sim.s.grounded) action = true;
        if (shown === 'pop' && up > 0.35) {
          action = false;
          P.holdUntil = 0;
        }
        if (!sim.s.grounded) {
          const spinMet = (h.spin || 0) > 0 || (seen.spin || 0) > 0 || shown === 'spin';
          const flipMet = (h.flip || 0) > 0 || (seen.flip || 0) > 0 || shown === 'flip';
          if (!spinMet) steer = 4;
          if (!flipMet && shown !== 'pop') action = false;
        }
        const boostMet = (seen.dash || 0) > 0 || (h.dash || 0) > 0;
        if (!boostMet) spirit = false;
        if (real.spirit) spirit = true;
        // (A new player shown a lamplit line steers for its lamps: qa's first2.)
        const mx = sim.mx;
        const q = sim.s;
        if (mx && mx.lines && mx.lineAt < mx.lines.length && mx.lampAt >= 0 && q.grounded && q.tumble === 0 && !q.crashed && sim.mo.active < 0) {
          const line = mx.lines[mx.lineAt];
          const lamp = line && line.lamps[mx.lampAt];
          const ahead = lamp ? lamp.z - q.z : Infinity;
          if (lamp && line.ground !== 'roof' && line.ground !== 'lip' && ahead <= Math.max(60, q.speed * 3.5) && ahead > -3) {
            const ls = line.lamps;
            const lineX = (z) => {
              if (z <= ls[0].z) return ls[0].x;
              for (let k = 1; k < ls.length; k++) if (z <= ls[k].z) return ls[k - 1].x + ((ls[k].x - ls[k - 1].x) * (z - ls[k - 1].z)) / (ls[k].z - ls[k - 1].z);
              return ls[ls.length - 1].x;
            };
            const look = q.z + 4 + q.speed * 0.35;
            const wob = 0.4 * Math.sin(sim.tick / 40);
            const err = Math.atan2(lineX(look) + wob - q.x, look - q.z) - q.velHeading;
            steer = Math.max(0, Math.min(8, Math.round(4 + err * 10)));
            action = false;
            spirit = false;
          }
        }
        return { steer, action, spirit };
      },
    };
    const orig = run.tick.bind(run);
    run.tick = () => {
      const t0 = sim.tick;
      const r = orig();
      if (sim.tick === t0) return r;
      bot.observe();
      for (const e of sim.events) {
        switch (e.type) {
          case 'lantern':
            ev({ type: 'lit', cells: e.cells });
            break;
          case 'ward':
            ev({ type: 'ward', cause: e.cause });
            break;
          case 'dash':
            if (e.phase === 'start') ev({ type: 'boost' });
            break;
          case 'comboBank':
            ev({ type: 'comboBank', points: e.points });
            break;
          case 'comboLost':
            ev({ type: 'comboLost', points: e.points });
            break;
          case 'charm':
            ev({ type: 'charm', gate: e.gate, id: e.id });
            break;
          case 'tumble':
            if (e.phase === 'start') ev({ type: 'fall', cause: e.cause });
            break;
          case 'crash':
            ev({ type: 'wreck', cause: e.cause });
            break;
          case 'land':
            ev({ type: 'land', q: e.quality });
            break;
          case 'moment':
            if (e.phase === 'start' || e.phase === 'won' || e.phase === 'lost') ev({ type: 'setpiece', phase: e.phase, index: e.index });
            break;
          case 'finish':
            ev({ type: 'finish' });
            break;
          default:
            break;
        }
      }
      return r;
    };
    return { mountain: gs.mountain ? gs.mountain.id : null, firstRun: !!(sim.config && sim.config.firstRun), mood: run.chaos ? run.chaos.mood : null, event: run.chaos ? run.chaos.event : null, gates: (sim.charmGates || []).map((g) => ({ index: g.index, z: Math.round(g.z), offers: Array.from(g.offers) })), field: gs.ghosts && gs.ghosts.field ? gs.ghosts.field.map((g) => g.name) : null, length: sim.course && sim.course.length ? Math.round(sim.course.length) : null };
  };

  // ------------------------------------------------------------ the words of a screen (results, the title)
  const WORDS = () => {
    const vw = innerWidth, vh = innerHeight;
    const out = [];
    const tw = document.createTreeWalker(document.querySelector('.gs-ui') || document.body, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const t = n.textContent.replace(/\s+/g, ' ').trim();
      if (!t) continue;
      const el = n.parentElement;
      if (!el || el.closest('.gs-sr') || el.closest('[inert]') || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.bottom < 0 || r.right < 0 || r.left > vw || r.top > vh) continue;
      out.push(t);
    }
    return out.join(' / ').slice(0, 2000);
  };

  // ------------------------------------------------------------ helpers
  const phaseNow = () => page.evaluate(() => (window.__gs ? window.__gs.phase : null)).catch(() => null);
  const phase = (p, t = 90000) => page.waitForFunction((p) => window.__gs && (Array.isArray(p) ? p.includes(window.__gs.phase) : window.__gs.phase === p), p, { timeout: t, polling: 100 }).then(() => true).catch(() => false);
  let shots = 0;
  const shoot = async (name, q = 76) => {
    const file = `${name}.jpg`;
    await page.screenshot({ path: dir + file, type: 'jpeg', quality: q }).catch((e) => report.notes.push('shot ' + name + ': ' + String(e).slice(0, 120)));
    shots++;
    return file;
  };
  let cdp = null;
  const touchAt = async (x, y, holdMs = 60) => {
    if (!cdp) cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    await page.waitForTimeout(holdMs);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const pressEl = async (sel) => {
    const r = await page.evaluate((sel) => {
      const el = Array.from(document.querySelectorAll(sel)).find((e) => e.checkVisibility() && !e.closest('[inert]'));
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2, label: (el.innerText || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 80) };
    }, sel).catch(() => null);
    if (!r) return null;
    if (c.touch) await touchAt(r.x, r.y);
    else await page.mouse.click(r.x, r.y);
    return r.label || '(no words)';
  };
  report.events = [];
  report.stats = {};
  const drain = async () => {
    const got = await page.evaluate(() => {
      const Q = window.__q0;
      if (!Q) return null;
      return { ev: Q.ev.splice(0), stats: JSON.parse(JSON.stringify(Q.stats)) };
    }).catch(() => null);
    if (!got) {
      report.notes.push('the page lost its log (a reload?)');
      return false;
    }
    report.events.push(...got.ev);
    Object.assign(report.stats, got.stats);
    return true;
  };
  // A still (stills mode): the frame as drawn, its DOM and world words kept, then the scene alone.
  const still = async (n, t, why) => {
    const tag = `${c.tag}-r${n}-${t.toFixed(1).padStart(5, '0')}s-${why}`;
    const dom = await page.evaluate(() => {
      const Q = window.__q0;
      const ui = document.querySelector('.gs-ui');
      const gs = window.__gs;
      const sim = gs.run && gs.run.sim;
      return { t: Math.round(performance.now() - Q.t0) / 1000, run: Q.run, html: ui ? ui.outerHTML : '', htmlCls: document.documentElement.className, htmlStyle: document.documentElement.getAttribute('style'), bodyCls: document.body.className, bodyStyle: document.body.getAttribute('style'), vw: innerWidth, vh: innerHeight, mode: gs.input.mode, units: Q.snapshot(), place: Q.place, z: sim ? Math.round(sim.s.z) : null, v: sim ? Math.round(sim.s.speed) : null, hint: gs.hints ? gs.hints.shown : null };
    }).catch((e) => ({ error: String(e).slice(0, 160) }));
    await shoot(tag + '-ui', 82);
    await page.evaluate(() => {
      const Q = window.__q0;
      Q.pause = true;
      Q.bare = true;
      const ui = document.querySelector('.gs-ui');
      if (ui) ui.style.opacity = '0';
    }).catch(() => {});
    await page.waitForTimeout(70);
    await shoot(tag + '-bare', 82);
    await page.evaluate(() => {
      const Q = window.__q0;
      const ui = document.querySelector('.gs-ui');
      if (ui) ui.style.opacity = '';
      Q.bare = false;
      Q.pause = false;
    }).catch(() => {});
    report.stills = report.stills || {};
    report.stills[tag] = dom;
    return tag;
  };

  // ------------------------------------------------------------ the first load (a fresh save on the release)
  await page.goto(c.base, { waitUntil: 'domcontentloaded', timeout: 90000 }).catch(() => {});
  await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch {} });
  await new Promise((res) => { page.evaluate(() => new Promise((ok) => { const r = indexedDB.deleteDatabase('ghostsled-album'); r.onsuccess = r.onerror = r.onblocked = () => ok(true); })).then(res, res); });
  await page.goto('about:blank');
  errors.length = 0;
  warns.length = 0;
  const tLoad = Date.now();
  await page.goto(`${c.base}?debug&tier=${c.tier}${c.query ? '&' + c.query : ''}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await phase('title', 90000);
  await page.waitForFunction(() => document.querySelector('[data-fk="ride"]') && document.querySelector('[data-fk="ride"]').checkVisibility(), null, { timeout: 30000 }).catch(() => {});
  report.loadToRideMs = Date.now() - tLoad;
  await page.waitForTimeout(2000);
  await page.evaluate((m) => { window.__q0mods = m; }, c.mods);
  await page.evaluate(() => import(window.__q0mods + 'src/bot/bot.ts').then(() => true)).catch(() => false);
  await page.evaluate(SAMPLER);
  // Runs 2 and 3's chaos held (qa's clear5: every Math.random in that one startRun call returns the seed's share).
  report.chaosSet = await page.evaluate((seeds) => {
    const gs = window.__gs;
    const orig = gs.startRun;
    if (!orig || gs.__q0wrapped) return false;
    gs.__q0wrapped = true;
    gs.startRun = function (...a) {
      const seed = seeds[String(this.sessionRuns + 1)];
      if (!seed) return orig.apply(this, a);
      const R = Math.random;
      Math.random = () => seed / 4294967296;
      try {
        return orig.apply(this, a);
      } finally {
        Math.random = R;
      }
    };
    return true;
  }, c.chaos || {}).catch((e) => 'error ' + String(e).slice(0, 120));
  report.title = await page.evaluate(WORDS).catch(() => '');
  report.rideLabel = await pressEl('[data-fk="ride"]');

  for (let n = 1; n <= c.runs; n++) {
    const R = { n, frames: [], stills: [], startPhaseOk: await phase('run', 60000) };
    if (!R.startPhaseOk) {
      R.note = `no run phase (phase ${await phaseNow()})`;
      report.runs.push(R);
      break;
    }
    R.info = await page.evaluate(PILOT, [n, c.skills[n - 1] ?? 0.25, c.seed + n * 17]).catch((e) => ({ error: String(e).slice(0, 200) }));
    // (The director's log restarts with each run: so does the beats' clock.)
    await page.evaluate(() => { if (window.__q0) window.__q0.beatT = -1; }).catch(() => {});
    let nextShot = 0;
    let lastShotAt = -9;
    // A gate's want is kept until its frame is shot: a want read too soon after the last shot was dropped, and on
    // 9 December the keys count lost half its gates' frames so.
    let gateWant = null;
    let nextStill = 0;
    let steerTapped = false;
    let boosted = false;
    let hintWas = null;
    let hintSince = 0;
    R.responses = [];
    const tRide = Date.now();
    for (;;) {
      const st = await page.evaluate(() => {
        const Q = window.__q0;
        const want = Q.want;
        Q.want = null;
        return { ph: window.__gs.phase, t: (performance.now() - Q.t0) / 1000, run: Q.run, want, hint: window.__gs.hints ? window.__gs.hints.shown : null, same: window.__gs.run === window.__q0pilot };
      }).catch(() => ({ ph: null, t: 0 }));
      if (st.ph !== 'run' && st.ph !== 'finished' && st.ph !== 'crashed') {
        if ((Date.now() - tRide) / 1000 < 15 && st.ph !== 'results') {
          await page.waitForTimeout(250);
          continue;
        }
        break;
      }
      if (st.ph === 'run' && st.same === false) {
        R.repiloted = (R.repiloted || 0) + 1;
        await page.evaluate(PILOT, [n, c.skills[n - 1] ?? 0.25, c.seed + n * 17]).catch(() => null);
      }
      if ((Date.now() - tRide) / 1000 > c.maxRide) {
        R.note = 'cut at maxRide';
        break;
      }
      if (st.hint !== hintWas) {
        hintWas = st.hint;
        hintSince = st.t;
      }
      if (!steerTapped && st.t > 1.2) {
        steerTapped = true;
        if (c.touch) {
          if (!cdp) cdp = await page.context().newCDPSession(page);
          const x = vp.width * 0.3, y = vp.height * 0.72;
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 3 }] });
          for (let i = 1; i <= 5; i++) {
            await page.waitForTimeout(50);
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + vp.width * 0.025 * i, y, id: 3 }] });
          }
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else {
          await page.keyboard.down('ArrowRight');
          await page.waitForTimeout(260);
          await page.keyboard.up('ArrowRight');
        }
        R.responses.push([Math.round(st.t * 10) / 10, 'steer']);
      }
      if (!boosted && st.hint === 'dash' && st.t - hintSince >= 0.8) {
        boosted = true;
        if (c.touch) await pressEl('.gs-lantern');
        else {
          await page.keyboard.down('KeyE');
          await page.waitForTimeout(140);
          await page.keyboard.up('KeyE');
        }
        R.responses.push([Math.round(st.t * 10) / 10, 'boost']);
      }
      if (c.beats && c.beats.length) {
        const hits = await page.evaluate((pats) => {
          const L = window.__gs && window.__gs.director ? window.__gs.director.log : null;
          const Q = window.__q0;
          if (!L || !Q) return [];
          const from = Q.beatT ?? -1;
          const out = [];
          for (const e of L) {
            if (!(e.t > from)) continue;
            Q.beatT = e.t;
            const k = e.type + (e.label ? ':' + e.label : '');
            if (pats.some((p) => new RegExp(p, 'i').test(k))) out.push(k.replace(/[^A-Za-z0-9]+/g, '-').slice(0, 40));
          }
          return out;
        }, c.beats).catch(() => []);
        for (const k of hits.slice(0, 2)) {
          await page.waitForTimeout(250);
          R.frames.push(await shoot(`r${n}-${st.t.toFixed(1).padStart(5, '0')}s-beat-${k}-a`));
          await page.waitForTimeout(650);
          R.frames.push(await shoot(`r${n}-${st.t.toFixed(1).padStart(5, '0')}s-beat-${k}-b`));
        }
      }
      if (c.mode === 'stills') {
        const gate = st.want && /^gate/.test(st.want) && n >= 2;
        if (gate || (n <= 2 && st.t <= c.stillsFor && st.t >= nextStill)) {
          const why = gate ? st.want : 'seq';
          R.stills.push(await still(n, st.t, why));
          if (why === 'seq') nextStill = Math.floor(st.t / c.stillEvery + 1) * c.stillEvery;
        }
      } else if ((st.want && /^gate/.test(st.want) && (gateWant = st.want)) || gateWant || st.t >= nextShot || (st.want && st.t - lastShotAt >= 0.45)) {
        const why = gateWant || st.want || 'tick';
        gateWant = null;
        const name = `r${n}-${st.t.toFixed(1).padStart(5, '0')}s-${why}`;
        R.frames.push(await shoot(name));
        await page.evaluate((f) => { const Q = window.__q0; Q.ev.push({ e: 'shot', t: Math.round(performance.now() - Q.t0) / 1000, f }); }, name).catch(() => {});
        lastShotAt = st.t;
        if (st.t >= nextShot) nextShot = Math.floor(st.t / c.every + 1) * c.every;
      }
      await page.waitForTimeout(90);
    }
    R.endPhase = await phaseNow();
    R.rideS = Math.round((Date.now() - tRide) / 100) / 10;
    await drain();
    const gotResults = await phase('results', 60000);
    R.results = gotResults;
    // (Round 12, q1: on a dev server, what the run's Voice dropped and where each fact went, game/voice.ts.)
    R.voiceDrops = await page.evaluate(() => (window.__gsVoice ? window.__gsVoice.drops.slice() : null)).catch(() => null);
    R.voicePlace = await page.evaluate(() => (window.__gsVoice ? { ...window.__gsVoice.place } : null)).catch(() => null);
    // (Q6's bars: the smallest type a counted word was drawn at, and the smallest control in sight, this run.)
    R.minPx = await page.evaluate(() => (window.__q0 && window.__q0.minPx ? { ...window.__q0.minPx } : null)).catch(() => null);
    R.minTouch = await page.evaluate(() => (window.__q0 && window.__q0.minTouch ? { ...window.__q0.minTouch } : null)).catch(() => null);
    if (gotResults) {
      await page.waitForTimeout(2200);
      R.frames.push(await shoot(`r${n}-results`));
      R.resultsWords = await page.evaluate(WORDS).catch(() => '');
      let homed = null;
      if ((c.pineAt || []).includes(n) && n < c.runs) {
        const lab = await page.evaluate(() => { const el = Array.from(document.querySelectorAll('[data-fk="again"]')).find((e) => e.checkVisibility()); return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; }).catch(() => '');
        if (/^ride/i.test(lab) && !/pinecrest/i.test(lab)) {
          const h = await pressEl('[data-fk="home"]');
          await page.waitForFunction(() => Array.from(document.querySelectorAll('[data-fk="ride"]')).some((e) => e.checkVisibility() && !e.closest('[inert]')), null, { timeout: 30000, polling: 100 }).catch(() => {});
          await page.waitForTimeout(1500);
          await page.evaluate(() => { window.__q0.claimNext = true; });
          const r2 = await pressEl('[data-fk="ride"]');
          homed = `${h}, then ${r2}`;
        }
      }
      if (homed) R.next = homed;
      else if (n < c.runs) {
        await page.evaluate(() => { window.__q0.claimNext = true; });
        R.next = await pressEl('[data-fk="again"]');
        if (!R.next) {
          await page.keyboard.press('Space');
          R.next = 'Space';
        }
      }
    } else R.note = (R.note ? R.note + '; ' : '') + `no results (phase ${await phaseNow()})`;
    report.runs.push(R);
    if (!gotResults) break;
  }

  await drain();
  await page.evaluate(() => { if (window.__q0) window.__q0.on = false; }).catch(() => {});
  report.shots = shots;
  report.errors = errors;
  report.warns = warns.slice(0, 40);
  report.ended = new Date().toISOString();
  return JSON.stringify(report);
}
