// Round 12, R0 (the run's arc): clear5's capture (below) for the walk, with three switches. `save` loads a dev fixture
// in place of a fresh save (`?debug&save=novice-5`, the dev server only), `from` numbers the runs from the save's next
// run (run 6 after `novice-5`), and over the last 150 m and the 2.5 s after the line a frame is kept every 0.25 s, so a
// finish can be read as a strip. And it keeps three stills of each run for the prototypes (prototypes/r12): 4 s in, 0.6 s
// after the line, and the results at 4.5 s, each as a frame with the UI, the canvas alone, and the UI's DOM. Run by
// r12-r0-capture.sh.
//
// Round 11, clear5: clear4's capture (below) under this lane's name, with run 2's content held fixed across readings,
// so a reading reads the fixes and not a new ride:
//   - `chaos2`: run 2's chaos seed. startRun's own roll (`Math.random() * 2^32`) is given this seed on run 2: every
//     Math.random inside that one call returns it, so the mood, the event and the set pieces' variants are the seed's.
//   - `snapIn`: a save as it stood at run 1's results (a path the dev server serves, fetched by the page). It replaces
//     the save before Run Again, with the field's promised rival, so run 2's field, its "Your best" and its charm pool
//     are the snapshot's whatever run 1 rode. The pilot is seeded as before (seed + 2 * 17), so run 2 rides the same.
//   - Every reading keeps its own run 1's save as `snapOut` in the report (the first reading's is the snapshot).
//   - Each row also keeps the sled's place across the course (`ox`, metres off the corridor's middle; `hw`, its half
//     width), whether it is in the air, and the lens's mode, for the off-course item.
//
// Round 11, clear4: clear3's capture (below) under this lane's name.
//
// Round 11, clear3: first2's capture (below) under this lane's name, so its changes stay this lane's.
//
// Round 11, first2: teach1's capture (below), with one switch: `stride: [1]` has the pilot ride for Long Stride's arch on
// those runs (the bot's own first-timer keeps to the empty middle three times in four), so a new player's run 1 with it
// can be seen (brief item 7). And two fixes for the merged tree, where a run's start can make its Run twice (a mountain
// switched to, smooth1's prepared start): the pilot claims the run it is set on (the sampler no longer counts it again,
// which labelled run 4's words as run 5's), is set again on a Run that replaces it, and a moment out of the run's phase
// in its first 15 s waits rather than ending the run's frames (runs 4 and 5 of the first capture kept none).
//
// Round 11, teach1 (T5): teach0's capture (r11-teach-capture.js) on the built teaching map. Added: the arches' tags,
// drawn in the canvas, are read from the gates in reach and kept as words ("tags": what a player reads over the arches),
// and a capture can be told the way to press the boost (the tip may come on run 1 now).
//
// Round 11, teach0 (T0): runs 1 to 6 of a fresh save as a new player meets them, on the dev server, one save carried
// through (no reload between runs: round 10's capture reloaded after run 1 and the save came back empty, so runs 2 to
// 5 were never seen as a second to fifth run). Run by r11-teach-capture.sh.
//
// The pilot is the game's own human model (src/bot/bot.ts, the one the ghosts were ridden by) at a new player's skill,
// set on the run as its input source, with what a new player does not know held back until a lesson says it:
//   - steer: on run 1, nothing until the steer lesson has been up a second (then the bot steers);
//   - the button (crouch, jump, tricks): never pressed until the crouch lesson has shown; held while "Hold to crouch"
//     is up (after 0.7 s), let go while "Release to jump" is up (after 0.35 s);
//   - the boost: never pressed until the boost lesson has shown; pressed 0.8 s after it shows; after that the bot
//     spends lanterns as its temperament says (it keeps some as wards).
// So it steers, crouches, jumps, flies and tricks, boosts once a lantern is lit and it has been told how, falls now
// and then (a lit lantern takes those as wards), and rides through a charm arch at each gate (the bot picks one).
// On keys the player clicks Ride and Run Again with the mouse, as a desk player does, and taps a real arrow key a
// second into each run (so the game's input reads keys, as it would for anyone steering with them). On touch every
// press is a touch (CDP).
//
// It keeps, every 100 ms in the page, the words of each unit on screen (the lesson, the thumb rings, the callout
// line, the card, the combo, the score, the lantern, the race pill, the place, the line to the finish) and logs each
// change with its time; and the sim's events that teach (a lantern lit, a ward, a boost, a combo banked or lost, a
// charm taken, a fall, a perfect landing). Frames: every `every` s, and on every change of the lesson, the callout,
// the card, the lantern's state or the combo's showing (at most one each 0.3 s). The results and Details of each run
// are shot and their words kept. Console errors and page errors are kept from the first load.
//   playwright-cli -s=r11-teach0 eval "window.__t11c = { base: 'http://127.0.0.1:4910/', out: 'C:/.../shots/r11/teach0/cap/', tag: 'keys', touch: false, tier: 'high' }"
//   playwright-cli -s=r11-teach0 --raw run-code --filename=scripts/playtest/r11-teach-capture.js
async (page) => {
  const c = Object.assign(
    { base: 'http://127.0.0.1:4910/', out: 'shots/r11/teach0/cap/', tag: 'keys', touch: false, tier: 'high', runs: 6, every: 1.5, skills: [0.15, 0.15, 0.2, 0.2, 0.25, 0.25], seed: 4101, maxRide: 240, q: '' },
    (await page.evaluate(() => window.__t11c).catch(() => null)) || {},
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
  const report = { tag: c.tag, cfg: { ...c }, viewport: vp, runs: [], title: null, notes: [] };
  const dir = c.out + c.tag + '/';

  // ------------------------------------------------------------ in the page: the sampler
  const SAMPLER = () => {
    if (window.__t11 && window.__t11.timer) clearInterval(window.__t11.timer);
    const UNITS = [
      ['lesson', '.gs10-lesson'],
      ['ring', '.gs10-ring-w'],
      ['callout', '.gs-call-wrap'],
      ['card', '.gs-card'],
      ['combo', '.gs-combo'],
      ['score', '.gs-score'],
      ['lantern', '.gs-lantern'],
      ['pill', '.gs-next'],
      ['place', '.gs-place'],
      ['toline', '.gs-toline'],
      ['raceline', '.gs-raceline'],
    ];
    const opacityOf = (el) => {
      let a = 1;
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) a *= Number(getComputedStyle(e).opacity);
      return a;
    };
    const textOf = (el) => {
      let s = '';
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        const p = n.parentElement;
        if (!p || p.closest('.gs-sr') || !p.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        s += ' ' + n.textContent;
      }
      return s.replace(/\s+/g, ' ').trim().slice(0, 140);
    };
    const T = (window.__t11 = { t0: performance.now(), rows: [], ev: [], last: {}, sig: '', changed: false, run: 0, runObj: null, timer: 0, on: true, stills: false, stillDone: {}, stillWant: [], quietAt: {}, last2: {} });
    T.timer = setInterval(() => {
      if (!T.on) return;
      const gs = window.__gs;
      const now = performance.now();
      // (A new run starts its own clock the frame its phase begins, before the pilot is set on it.)
      if (gs && gs.run && gs.run !== T.runObj && gs.phase === 'run') {
        T.runObj = gs.run;
        T.run++;
        T.t0 = now;
      }
      const t = Math.round((now - T.t0) / 100) / 10;
      const cur = {};
      for (const [key, sel] of UNITS) {
        const parts = [];
        for (const el of document.querySelectorAll(sel)) {
          if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
          if (opacityOf(el) < 0.15) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) continue;
          let txt = textOf(el);
          if (key === 'lantern') {
            const cl = el.classList;
            const full = el.querySelectorAll('.gs-lan-cell.is-full').length;
            txt = `${txt || '(no words)'} [${full} full${cl.contains('is-ready') ? ', ready' : ''}${cl.contains('is-dash') ? ', boosting' : ''}${cl.contains('is-taught') ? ', taught' : ''}]`;
          }
          if (!txt) continue;
          parts.push(txt);
        }
        cur[key] = parts.join(' | ');
      }
      const run = gs && gs.run;
      const s = run && run.sim && run.sim.s;
      cur.phase = gs ? gs.phase : '';
      // (The arches' tags are drawn in the canvas, render/archtags.ts: from 60 m out to 3 m, not on a first run.)
      cur.tags = '';
      if (s && run.sim.charmGates && !(run.sim.config && run.sim.config.firstRun) && window.__t11gist) {
        for (const g of run.sim.charmGates) {
          const dz = g.z - s.z;
          if (g.lane >= 0 || dz > 60 || dz < 3) continue;
          cur.tags = g.offers.filter((id) => id >= 0).map((id) => window.__t11gist(id)).join(' | ');
          break;
        }
      }
      const row = { t, run: T.run, z: s ? Math.round(s.z) : null, v: s ? Math.round(s.speed) : null, lan: s ? Math.round(s.lantern) : null, hint: gs && gs.hints ? gs.hints.shown : null, mode: gs && gs.input ? gs.input.mode : null };
      // (clear5: where the sled is across the course, and the lens's mode.)
      if (s && run.sim.course) {
        const cc = run.sim.course;
        row.ox = Math.round((s.x - cc.centerX(s.z)) * 10) / 10;
        row.hw = Math.round(cc.halfWidth(s.z) * 10) / 10;
        row.air = s.grounded ? 0 : 1;
      }
      row.cm = gs && gs.world && gs.world.cam ? gs.world.cam.mode : null;
      const diff = {};
      let any = false;
      for (const k of Object.keys(cur)) {
        if (cur[k] !== (T.last[k] ?? '')) {
          diff[k] = cur[k];
          any = true;
        }
      }
      T.last = cur;
      // (clear5: and a row every half second while running, for the sled's place and the lens.)
      if (any || (cur.phase === 'run' && Math.round(t * 10) % 5 === 0)) T.rows.push(Object.assign(row, { d: diff }));
      // What earns a frame: the lesson, the callout, the card, the lantern's state (not its fill), whether the combo,
      // the score, the pill and the line to the finish show.
      const lan = (cur.lantern || '').replace(/^.*\[/, '[');
      const sig = [cur.lesson, cur.ring, cur.callout, cur.card, lan, !!cur.combo, !!cur.score, !!cur.pill, !!cur.toline, cur.phase, cur.tags].join('|~|');
      if (sig !== T.sig) {
        T.sig = sig;
        T.changed = true;
      }
      // (Stills, for the prototypes' backdrops: the moments the teaching map changes, once a run each.)
      if (T.stills && cur.phase === 'run') {
        const once = (k) => {
          const key = `${T.run}:${k}`;
          if (T.stillDone[key]) return;
          T.stillDone[key] = true;
          T.stillWant.push(k);
        };
        if (cur.combo && !T.last2.combo) once('combo');
        if (/^Ride through/.test(cur.callout || '')) once('gates');
        if (/charm:/.test(cur.callout || '')) once('charm');
        if (row.hint === 'dash') once('boosttip');
        else if (row.hint) once('lesson-' + row.hint);
        if (/Lantern lit/.test(cur.card || '')) once('litcard');
        if (/saved you/.test(cur.callout || '')) once('savedline');
        const quiet = !cur.callout && !cur.card && !cur.lesson && !cur.combo && !cur.pill;
        if (quiet && t > 2.5 && t - (T.quietAt[T.run] ?? -99) > 15) {
          T.quietAt[T.run] = t;
          T.stillWant.push('quiet');
        }
      }
      T.last2 = cur;
    }, 100);
  };

  // ------------------------------------------------------------ in the page: the pilot, set on a run
  const PILOT = async ([n, skill, seed, mapBoost, stride]) => {
    const { Bot } = await import('/src/bot/bot.ts');
    const gs = window.__gs;
    const run = gs.run;
    const sim = run.sim;
    const T = window.__t11;
    T.run = n;
    // (first2: this run is claimed: the sampler's clock starts with the pilot and it never counts the run again.)
    if (T.runObj !== run) T.t0 = performance.now();
    T.runObj = run;
    window.__t11pilot = run;
    const bot = new Bot(sim, { skill, seed, sled: run.sled, name: 'pilot' });
    // (first2: ride for Long Stride's arch on the runs asked for; CHARM.stride is 7.)
    if (stride && sim.charmGates && sim.charmGates[0]) {
      const l = sim.charmGates[0].offers.indexOf(7);
      if (l >= 0) bot.lanes[0] = l;
    }
    const P = { steerOK: n > 1, last: null, since: performance.now(), holdUntil: 0 };
    const ev = (o) => T.ev.push(Object.assign({ t: Math.round((performance.now() - T.t0) / 100) / 10, run: n, tick: sim.tick, z: Math.round(sim.s.z), lan: Math.round(sim.s.lantern) }, o));
    run.input = {
      sample() {
        // (The game's own input is still sampled, so a real key or touch the capture makes counts as the game reads
        // it: the keys' steer ramps, the lantern button's tap is a boost. Its spirit press is passed on.)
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
        // (Told to crouch, a new player keeps holding: it is faster. Until the jump's lesson, or 7 s.)
        if (was === 'crouch' && shown !== 'crouch' && (h.crouch || 0) > 0 && (h.pop || 0) === 0) P.holdUntil = now + 7000;
        if (now < P.holdUntil && shown !== 'pop') action = true;
        // (first2: told "Release to jump", a new player reads it first: the button stays held for its 0.35 s, so the lesson
        // is on screen before the jump. The bot's own release let "Good jump" come with no "Release to jump" seen.)
        if (shown === 'pop' && up <= 0.35 && sim.s.grounded) action = true;
        if (shown === 'pop' && up > 0.35) {
          action = false;
          P.holdUntil = 0;
        }
        // (first2: no trick in the air before its lesson: a new player on run 1 does not know a held button flips or a
        // steer spins in the air. The bot did a double backflip 10 s into run 1.)
        if (!sim.s.grounded) {
          const spinMet = (h.spin || 0) > 0 || (seen.spin || 0) > 0 || shown === 'spin';
          const flipMet = (h.flip || 0) > 0 || (seen.flip || 0) > 0 || shown === 'flip';
          if (!spinMet) steer = 4;
          if (!flipMet && shown !== 'pop') action = false;
        }
        const boostMet = (seen.dash || 0) > 0 || (h.dash || 0) > 0;
        if (!boostMet) spirit = false;
        if (real.spirit) spirit = true;
        // (Stills for the teaching map: its player is told to boost at the first lit cell once run 1's lessons are done
        // and the moment is quiet, so the pilot boosts there, a still taken just before.)
        if (mapBoost && !boostMet && !P.mapBoostAt && sim.s.lantern >= 100 && sim.s.grounded && sim.mo.active < 0 && (h.crouch || 0) > 0 && !shown) {
          P.litFor = (P.litFor || 0) + 1;
          if (P.litFor > 90) {
            P.mapBoostAt = sim.tick + 45;
            still('preboost');
          }
        }
        if (P.mapBoostAt && sim.tick >= P.mapBoostAt && !P.mapBoosted) {
          spirit = true;
          P.mapBoosted = true;
        }
        // (first2: a new player shown "Lamplit line / Clean, no boost" steers for its lamps, as the mech1 lab's novice hands
        // do (scripts/r11/mechlib.ts aimOf, steerFor): no crouch and no boost while lining up, a little wobble. The bot never
        // aims for a lamp, so the first capture's run 6 rode past three lines and no reader saw one ridden.)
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
    const still = (k) => {
      if (!T.stills) return;
      const key = n + ':' + k;
      if (T.stillDone[key]) return;
      T.stillDone[key] = true;
      T.stillWant.push(k);
    };
    const orig = run.tick.bind(run);
    run.tick = () => {
      const t0 = sim.tick;
      const r = orig();
      if (sim.tick === t0) return r;
      bot.observe();
      if (T.stills) for (const g of sim.charmGates || []) { const ahead = g.z - sim.s.z; if (ahead > 35 && ahead < 60) still('arches' + g.index); }
      for (const e of sim.events) {
        switch (e.type) {
          case 'lantern':
            ev({ type: 'lit', cells: e.cells });
            still('lit' + e.cells);
            break;
          case 'ward':
            ev({ type: 'ward', cause: e.cause, cells: e.cells });
            still('ward');
            break;
          case 'dash':
            if (e.phase === 'start') ev({ type: 'boost', cells: e.cells });
            if (e.phase === 'start') still('boost');
            break;
          case 'comboBank':
            ev({ type: 'comboBank', points: e.points, mult: e.mult });
            if (e.points >= 1000) still('bank');
            break;
          case 'comboLost':
            ev({ type: 'comboLost', points: e.points });
            break;
          case 'charm':
            ev({ type: 'charm', gate: e.gate, id: e.id });
            break;
          case 'tumble':
            if (e.phase === 'start') ev({ type: 'fall', cause: e.cause, left: e.left });
            break;
          case 'crash':
            ev({ type: 'wreck', cause: e.cause });
            break;
          case 'land':
            if (e.quality === 'perfect') ev({ type: 'perfect' });
            break;
          case 'style':
            if (e.kind !== 'carve' && e.kind !== 'draft') ev({ type: 'style', kind: e.kind, points: e.points, chain: e.chain });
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
    return { mountain: gs.mountain ? gs.mountain.id : null, firstRun: !!(sim.config && sim.config.firstRun), mood: run.chaos ? run.chaos.mood : null, gates: (sim.charmGates || []).length, chaos: gs.chaos ? JSON.parse(JSON.stringify(gs.chaos)) : null, field: gs.ghosts && gs.ghosts.field ? gs.ghosts.field.map((g) => g.name) : null };
  };

  // ------------------------------------------------------------ the words of a screen (results, Details, title)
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
      // (clear3: a sheet's rows scrolled out of its body are not on screen either.)
      const box = el.closest('.gs9-sheet-body');
      if (box) { const b = box.getBoundingClientRect(); if (r.bottom <= b.top + 2 || r.top >= b.bottom - 2) continue; }
      out.push(t);
    }
    return out.join(' / ').slice(0, 3000);
  };

  // ------------------------------------------------------------ helpers
  const phaseNow = () => page.evaluate(() => (window.__gs ? window.__gs.phase : null)).catch(() => null);
  const phase = (p, t = 90000) => page.waitForFunction((p) => window.__gs && (Array.isArray(p) ? p.includes(window.__gs.phase) : window.__gs.phase === p), p, { timeout: t, polling: 100 }).then(() => true).catch(() => false);
  let shots = 0;
  const shoot = async (name) => {
    const file = `${name}.jpg`;
    await page.screenshot({ path: dir + file, type: 'jpeg', quality: 74 }).catch((e) => report.notes.push('shot ' + name + ': ' + String(e).slice(0, 120)));
    shots++;
    return file;
  };
  // (R0: a still for the prototypes, as round 11's stage reads one: the frame, the canvas alone and the UI's DOM.)
  const keepStill = async (tag) => {
    await shoot(tag + '-ui');
    const dom = await page.evaluate(() => {
      const ui = document.querySelector('.gs-ui');
      const html = ui ? ui.outerHTML : '';
      if (ui) ui.style.opacity = '0';
      return { html, htmlCls: document.documentElement.className, htmlStyle: document.documentElement.getAttribute('style'), bodyCls: document.body.className, bodyStyle: document.body.getAttribute('style'), vw: innerWidth, vh: innerHeight };
    }).catch((e) => ({ error: String(e).slice(0, 120) }));
    await page.waitForTimeout(60);
    await shoot(tag + '-bare');
    await page.evaluate(() => { const ui = document.querySelector('.gs-ui'); if (ui) ui.style.opacity = ''; }).catch(() => {});
    report.stillDom = report.stillDom || {};
    report.stillDom[tag] = dom;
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
  const byText = async (re) => {
    const sel = await page.evaluate((src) => {
      const re = new RegExp(src);
      const el = Array.from(document.querySelectorAll('button, [role=button]')).find((b) => b.checkVisibility() && !b.closest('[inert]') && (re.test((b.getAttribute('aria-label') || '').trim()) || re.test((b.innerText || '').replace(/\s+/g, ' ').trim())));
      if (!el) return null;
      el.setAttribute('data-t11', '1');
      return '[data-t11="1"]';
    }, re.source);
    if (!sel) return null;
    const got = await pressEl(sel);
    await page.evaluate(() => document.querySelectorAll('[data-t11]').forEach((e) => e.removeAttribute('data-t11'))).catch(() => {});
    return got;
  };
  const closeTop = async () => {
    for (let i = 0; i < 4; i++) {
      const done = await page.evaluate(() => {
        const ui = window.__gs.ui;
        const sheets = Array.from(document.querySelectorAll('.gs9-sheet')).filter((e) => e.checkVisibility() && !e.classList.contains('is-covered') && !e.closest('[inert]'));
        const top = (ui.menus && ui.menus.topEl) || sheets.pop() || null;
        if (!top) return true;
        const x = top.querySelector('[data-fk^="close-"]') || Array.from(top.querySelectorAll('button')).find((b) => /^(Close|Back|Done)\b/.test((b.innerText || '').trim()));
        if (x) x.click();
        return false;
      });
      if (done) return;
      await page.waitForTimeout(700);
    }
  };

  // (The page's log comes over after every run and is emptied there: a page that reloads mid-capture, as one did when a
  // tsconfig in the worktree changed under the dev server, loses at most the run it happened in, and says so.)
  report.timeline = [];
  report.events = [];
  const drain = async () => {
    const got = await page.evaluate(() => {
      const T = window.__t11;
      if (!T) return null;
      const out = { rows: T.rows.splice(0), ev: T.ev.splice(0), hints: window.__gs.save.data.hints, hintsSeen: window.__gs.save.data.hintsSeen, runs: window.__gs.save.data.runs };
      return out;
    }).catch(() => null);
    if (!got) {
      report.notes.push('the page lost its log (a reload?)');
      return false;
    }
    report.timeline.push(...got.rows);
    report.events.push(...got.ev);
    report.save = { hints: got.hints, hintsSeen: got.hintsSeen, runs: got.runs };
    return true;
  };

  // ------------------------------------------------------------ the first load and the title
  const tLoad = Date.now();
  await page.goto(`${c.base}?debug&save=${c.save || 'fresh'}&tier=${c.tier}${c.q}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await phase('title', 90000);
  await page.waitForFunction(() => document.querySelector('[data-fk="ride"]') && document.querySelector('[data-fk="ride"]').checkVisibility(), null, { timeout: 30000 }).catch(() => {});
  report.loadToRideMs = Date.now() - tLoad;
  await page.waitForTimeout(2500);
  await shoot('title');
  report.title = await page.evaluate(WORDS).catch(() => '');
  await page.evaluate(SAMPLER);
  if (c.stills) await page.evaluate(() => { window.__t11.stills = true; });
  // (The pilot's module is fetched on the title, so the first run's pilot is on from its first second: a cold import
  // took 3 s on the dev server, and the first capture's run 1 rode those seconds straight.)
  await page.evaluate(() => import('/src/bot/bot.ts').then(() => true)).catch(() => false);
  // (The arches' gists as the deck says them, for the tags unit.)
  await page.evaluate(() => Promise.all([import('/src/ui/deck/names.ts'), import('/src/sim/charms.ts')]).then(([n, c]) => { window.__t11gist = (id) => n.charmWords(c.CHARMS[id].key, 'gist'); return true; })).catch(() => false);
  // (clear5: run 2's chaos seed. startRun rolls its chaos from Math.random first thing; on run 2 every Math.random in
  // that one call returns the seed's share, so the roll is the seed's whatever else the call draws.)
  if (c.chaos2) {
    report.chaos2Set = await page.evaluate((seed) => {
      const gs = window.__gs;
      const orig = gs.startRun;
      if (!orig || gs.__c5wrapped) return false;
      gs.__c5wrapped = true;
      gs.startRun = function (...a) {
        // (The session's second run: its run index is 1 as it rolls.)
        if (this.sessionRuns !== 1) return orig.apply(this, a);
        const R = Math.random;
        Math.random = () => seed / 4294967296;
        try {
          return orig.apply(this, a);
        } finally {
          Math.random = R;
        }
      };
      return true;
    }, c.chaos2).catch((e) => 'error ' + String(e).slice(0, 120));
  }
  report.rideLabel = await pressEl('[data-fk="ride"]');

  for (let n = 1; n <= c.runs; n++) {
    const R = { n, frames: [], startPhaseOk: await phase('run', 60000) };
    if (!R.startPhaseOk) {
      R.note = `no run phase (phase ${await phaseNow()})`;
      report.runs.push(R);
      break;
    }
    R.info = await page.evaluate(PILOT, [n, c.skills[n - 1] ?? 0.25, c.seed + n * 17, c.mapBoost ?? !!c.stills, (c.stride || []).includes(n)]).catch((e) => ({ error: String(e).slice(0, 200) }));
    // (R0: the best this run set out to beat, for the verdict's figures: its time and its stage splits.)
    R.bestAt = await page.evaluate(() => { const b = window.__gs.bestAtStart; return b ? { time: b.time ?? null, splits: b.splits ?? null, score: b.score } : null; }).catch(() => null);
    let nextShot = 0;
    let lastShotAt = -1;
    let steerTapped = false;
    let boosted = false;
    let hintWas = null;
    let hintSince = 0;
    let finishedAt = null;
    let startStill = false;
    let finStill = false;
    R.responses = [];
    const tRide = Date.now();
    for (;;) {
      const st = await page.evaluate(() => {
        const T = window.__t11;
        const ch = T.changed;
        T.changed = false;
        const still = T.stillWant.shift() || null;
        const tlEl = document.querySelector('.gs-toline');
        return { tl: tlEl && tlEl.checkVisibility() ? tlEl.innerText : '', ph: window.__gs.phase, t: (performance.now() - T.t0) / 1000, ch, hint: window.__gs.hints ? window.__gs.hints.shown : null, still, same: window.__gs.run === window.__t11pilot };
      }).catch(() => ({ ph: null, t: 0 }));
      if (st.ph !== 'run' && st.ph !== 'finished' && st.ph !== 'crashed') {
        // (first2: early in a run a moment out of its phase is the start being made again: wait for it.)
        if ((Date.now() - tRide) / 1000 < 15 && st.ph !== 'results') {
          await page.waitForTimeout(250);
          continue;
        }
        break;
      }
      // (first2: a Run that replaced the one the pilot was set on gets the pilot too.)
      if (st.ph === 'run' && st.same === false) {
        R.repiloted = (R.repiloted || 0) + 1;
        await page.evaluate(PILOT, [n, c.skills[n - 1] ?? 0.25, c.seed + n * 17, c.mapBoost ?? !!c.stills, (c.stride || []).includes(n)]).catch(() => null);
      }
      if ((Date.now() - tRide) / 1000 > c.maxRide) {
        R.note = 'cut at maxRide';
        break;
      }
      if (st.hint !== hintWas) {
        hintWas = st.hint;
        hintSince = st.t;
      }
      // The player's own hands, where a lesson asks: the first steer a second into the run (a real arrow key, or a
      // drag on the left of a touch screen), and the boost 0.8 s after its lesson shows (E, or a tap on the lantern
      // button). The pilot rides the rest.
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
      if (c.stills && st.still) {
        // Freeze the picture (the director's time scale at 0 on the sim's feed and the render), shoot it with the UI,
        // keep the UI's DOM, hide the UI, shoot the canvas alone, and let it run on.
        const tag = `s-r${n}-${st.t.toFixed(1).padStart(5, '0')}s-${st.still}`;
        await page.evaluate(() => window.__gs.director.time.pulse(0, 1.0, 'both')).catch(() => {});
        // (The picture holds; the UI's own entrances, in real time, finish first.)
        await page.waitForTimeout(320);
        R.stills = R.stills || [];
        R.stills.push(tag);
        await shoot(tag + '-ui');
        const dom = await page.evaluate(() => {
          const ui = document.querySelector('.gs-ui');
          const html = ui ? ui.outerHTML : '';
          // (Opacity, not visibility: a child that sets its own visibility, the place and the race pill, stays drawn
          // under a hidden parent.)
          if (ui) ui.style.opacity = '0';
          return { hidden: 'opacity', html, htmlCls: document.documentElement.className, htmlStyle: document.documentElement.getAttribute('style'), bodyCls: document.body.className, bodyStyle: document.body.getAttribute('style'), vw: innerWidth, vh: innerHeight, mode: window.__gs.input.mode, state: (() => { const gs = window.__gs; const sim = gs.run && gs.run.sim; const q = sim && sim.s; const cb = sim && sim.combo; return q ? { run: window.__t11.run, runs: gs.save.data.runs, lantern: q.lantern, cells: Math.floor(q.lantern / 100), dash: q.dash, speed: q.speed, z: q.z, grounded: q.grounded, combo: cb ? { chain: cb.chain, pending: cb.pending, mult: cb.multiplier, timer: cb.timer } : null, rider: gs.world && gs.world.riderScreen ? { x: gs.world.riderScreen.x, y: gs.world.riderScreen.y } : null, hints: gs.save.data.hints, hintsSeen: gs.save.data.hintsSeen, hint: gs.hints ? gs.hints.shown : null, mo: sim.mo ? sim.mo.active : -1, gates: (() => { const cam = gs.world && gs.world.cam && gs.world.cam.camera; if (!cam) return []; const V = cam.position.constructor; const out = []; for (const g of sim.charmGates || []) { const ahead = g.z - q.z; if (ahead < -5 || ahead > 160) continue; const lanes = []; for (let l = 0; l < 3; l++) { const x = g.x + (l - 1) * 4.6; const y = sim.course.ground(x, g.z); const pts = [0, 3.2, 4.6].map((dy) => /* (the world runs down -z: render/charmgates.ts) */ { const v = new V(x, y + dy, -g.z).project(cam); return { x: Math.round((v.x * 0.5 + 0.5) * innerWidth), y: Math.round((-v.y * 0.5 + 0.5) * innerHeight), in: v.z < 1 }; }); lanes.push(pts); } out.push({ index: g.index, z: g.z, ahead, offers: g.offers, pick: g.pick, lanes }); } return out; })() } : null; })() };
        }).catch((e) => ({ error: String(e).slice(0, 120) }));
        await page.waitForTimeout(60);
        await shoot(tag + '-bare');
        await page.evaluate(() => { const ui = document.querySelector('.gs-ui'); if (ui) ui.style.opacity = ''; }).catch(() => {});
        report.stillDom = report.stillDom || {};
        report.stillDom[tag] = dom;
      }
      const toline = Number(String(st.tl || '').replace(/[^0-9]/g, '')) || 0;
      if (st.ph === 'finished' && finishedAt === null) finishedAt = st.t;
      if ((!startStill && st.ph === 'run' && st.t >= 4.0) || (!finStill && finishedAt !== null && st.t - finishedAt >= 0.6)) {
        const which = startStill ? 'finish' : 'start';
        if (which === 'start') startStill = true;
        else finStill = true;
        await page.evaluate(() => window.__gs.director.time.pulse(0, 1.0, 'both')).catch(() => {});
        await page.waitForTimeout(320);
        await keepStill(`s-r${n + (c.from || 1) - 1}-${which}`);
        // (R0: the run's own figures at the finish: its time, the clock at each stage line, its falls.)
        if (which === 'finish') R.fig = await page.evaluate(() => { const sim = window.__gs.run && window.__gs.run.sim; return sim ? { time: sim.s.finishTick / 60, splits: sim.stageTicks.map((t) => t / 60), falls: sim.s.falls ?? null, score: sim.score } : null; }).catch(() => null);
      }
      const dense = (st.ph === 'run' && toline > 0 && toline <= 150) || (finishedAt !== null && st.t - finishedAt <= 2.5);
      if (st.t >= nextShot || (st.ch && st.t - lastShotAt >= 0.3) || (dense && st.t - lastShotAt >= 0.25)) {
        const name = `r${n + (c.from || 1) - 1}-${st.t.toFixed(1).padStart(5, '0')}s${st.ch ? '-c' : ''}${dense ? '-f' : ''}`;
        R.frames.push(await shoot(name));
        lastShotAt = st.t;
        if (st.t >= nextShot) nextShot = Math.floor(st.t / c.every + 1) * c.every;
      }
      await page.waitForTimeout(120);
    }
    R.endPhase = await phaseNow();
    R.rideS = Math.round((Date.now() - tRide) / 100) / 10;
    // The results: three frames as they settle, their words, then Details.
    const gotResults = await phase('results', c.smoke ? 3000 : 60000);
    R.results = gotResults;
    if (gotResults) {
      await page.waitForTimeout(600);
      R.frames.push(await shoot(`r${n + (c.from || 1) - 1}-results-0.6s`));
      await page.waitForTimeout(1400);
      R.frames.push(await shoot(`r${n + (c.from || 1) - 1}-results-2.0s`));
      await page.waitForTimeout(2500);
      R.frames.push(await shoot(`r${n + (c.from || 1) - 1}-results-4.5s`));
      await keepStill(`s-r${n + (c.from || 1) - 1}-results`);
      // (R0: the results' own model, the one source of every figure the verdict would say.)
      R.model = await page.evaluate(() => { const r = window.__gs.results; if (!r) return null; try { return JSON.parse(JSON.stringify(r, (k, v) => (k === 'record' || k === 'records' ? undefined : v))); } catch (e) { return { error: String(e).slice(0, 120) }; } }).catch(() => null);
      R.resultsWords = await page.evaluate(WORDS).catch(() => '');
      if (await byText(/^Details/)) {
        await page.waitForTimeout(1300);
        R.frames.push(await shoot(`r${n + (c.from || 1) - 1}-details`));
        R.detailsWords = await page.evaluate(WORDS).catch(() => '');
        // (clear3: and the rest of the sheet, as a player scrolls it: its first screen is the race, and the run below it.)
        const more = await page.evaluate(() => { const b = document.querySelector('.gs9-sheet-body'); if (!b || b.scrollHeight <= b.clientHeight + 4) return false; b.scrollTop = b.scrollHeight; return true; }).catch(() => false);
        if (more) {
          await page.waitForTimeout(500);
          R.frames.push(await shoot(`r${n + (c.from || 1) - 1}-details-2`));
          R.detailsWords2 = await page.evaluate(WORDS).catch(() => '');
        }
        await closeTop();
        await page.waitForTimeout(800);
      }
      // (clear5: run 1's save as it stands at its results, kept; and, given a snapshot, the save replaced by it before
      // Run Again, with the field's promised rival.)
      if (n === 1) {
        report.snapOut = await page.evaluate(() => ({ data: JSON.parse(JSON.stringify(window.__gs.save.data)), promised: window.__gs.promised ? JSON.parse(JSON.stringify(window.__gs.promised)) : null })).catch((e) => ({ error: String(e).slice(0, 120) }));
        if (c.snapIn) {
          report.snapIn = await page.evaluate(async (url) => {
            const snap = await fetch(url).then((r) => r.json());
            const gs = window.__gs;
            const d = gs.save.data;
            for (const k of Object.keys(d)) if (!(k in snap.data)) delete d[k];
            Object.assign(d, snap.data);
            gs.promised = snap.promised;
            return { ok: true, keys: Object.keys(snap.data).length, promised: snap.promised ? snap.promised.name : null };
          }, c.snapIn).catch((e) => ({ error: String(e).slice(0, 160) }));
        }
      }
      // (clear5, reading 2 on: `pine`, run 2 held on Pinecrest the player's own way, with the build's own save. Reading
      // 1's snapshot replaced the save under a run 1 that had gone differently: its results said "Ride Frostfang" and
      // the run was Pinecrest's, "your best" was another run's. When run 1 has opened another mountain, the results'
      // button rides it; the player goes Home instead, and the title's Ride rides Pinecrest.)
      let homed = null;
      if (n === 1 && c.pine && n < c.runs) {
        const lab = await page.evaluate(() => { const el = Array.from(document.querySelectorAll('[data-fk="again"]')).find((e) => e.checkVisibility()); return el ? el.innerText.replace(/\s+/g, ' ').trim() : ''; }).catch(() => '');
        if (/^ride/i.test(lab) && !/pinecrest/i.test(lab)) {
          const h = await pressEl('[data-fk="home"]');
          await page.waitForFunction(() => Array.from(document.querySelectorAll('[data-fk="ride"]')).some((e) => e.checkVisibility() && !e.closest('[inert]')), null, { timeout: 30000, polling: 100 }).catch(() => {});
          await page.waitForTimeout(1500);
          R.title = await page.evaluate(WORDS).catch(() => '');
          R.frames.push(await shoot(`r${n + (c.from || 1) - 1}-title`));
          const r2 = await pressEl('[data-fk="ride"]');
          homed = `${h}, then ${r2}`;
        }
      }
      if (homed) R.next = homed;
      else if (n < c.runs) {
        R.next = await pressEl('[data-fk="again"]');
        if (!R.next) {
          await page.keyboard.press('Space');
          R.next = 'Space';
        }
      }
    } else R.note = (R.note ? R.note + '; ' : '') + `no results (phase ${await phaseNow()})`;
    report.runs.push(R);
    await drain();
    if (!gotResults) break;
  }

  await drain();
  await page.evaluate(() => { if (window.__t11) window.__t11.on = false; }).catch(() => {});
  report.shots = shots;
  report.errors = errors;
  report.warns = warns.slice(0, 40);
  return JSON.stringify(report);
}
