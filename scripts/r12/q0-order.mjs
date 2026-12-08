// Round 12, the q0 lane (brief item 6): the speaking order as a model, run over what today's game asked to say.
//   node scripts/r12/q0-order.mjs <report.json> [...]          today's score and the order's, run by run
//   import { applyOrder } from './q0-order.mjs'                  (the prototypes' pages take what stands at a moment)
//
// The input is the count's log (q0-count.js): each thing with words today's game put up, when it came and when it went.
// Each becomes a request to the order (notes/r12-q0.md, "One speaking order"): a slot, a rank, a run and a second it
// may first speak at, how long it may wait, and whether it is a state (asked for as long as today showed it: the pill,
// the combo, a tag, a gate's row, the lesson) or an event (asked for once, for as long as today held it: a line, a
// card, a chip). The model then runs the order's rules at 60 steps a second and logs what stands in the count's own
// format, so the digest scores it the same way. It can only move or drop what today said: it never says more.
import { normK, readReport, refresh, scoreRun } from './q0-count-digest.mjs';

const STEP = 1 / 60;
/** A thing back with the same words inside this (s) is not new (the probe's grace). */
const GRACE = 1.0;
/** At most one new thing in any NEW_GAP s. */
const NEW_GAP = 1.5;
/** The place steps once its new value has held PLACE_HOLD s, and at most once in PLACE_GAP s, not before PLACE_FROM s. */
const PLACE_HOLD = 1.0;
const PLACE_GAP = 2.0;
const PLACE_FROM = 6.0;
/** Shortest hold before a thing of higher rank may take a slot (s); right of way is at RIGHT_OF_WAY and over. */
const MIN_HOLD = 0.6;
// (Your own fall or save, and the danger. The lesson in force is not: it waits out the 1.5 s like the rest, and the
// rest are held back for the 1.5 s before it, as the coach knows its next step.)
const RIGHT_OF_WAY = 88;

const re = {
  fall: /wipeout|saved you|falls? left|not lit|no saves|wisp saved/i,
  race: /passed|took the lead|pulled ahead|held off|got there first|left .* behind|first to the|beat you|caught/i,
  combo: /^combo|combo lost|^\+/i,
  take: /charm:/i,
  trivia: /^\d+ km|survived|close call|jumped over|wake boost/i,
  gateCall: /^ride through/i,
  warn: /ahead$|avalanche|train|storm|watch/i,
  first: /lantern|lit|boost|fill/i,
  raceCard: /stay ahead|catch|reach|beat|race/i,
  stage: /stage/i,
  // A set piece's own card, its start or its result ("The Ice Bridge / Made it across · Lantern lit"), by its name.
  piece: /^The [A-Z]|^spirit train|^train ridden|^avalanche|^outran/i,
};

/** What the order makes of one of today's things: slot, rank, arrival, wait, and how it is asked for. */
export function classify(k, x, runN) {
  const r = (slot, rank, o = {}) => Object.assign({ slot, rank, state: false, from: 0, run: 1, wait: 1.0 }, o);
  switch (k) {
    case 'danger':
      return r('top', 100, { state: true });
    case 'avalanche':
      // (The chase's gap is the chase's instrument: it holds the top as a state under a set piece's card, which takes the
      // top for its hold and gives it back. Its closing in, under 20 m, is the danger and right of way; the count's log
      // does not keep the gap's metres, so the model ranks the gap at 79 throughout.)
      return r('top', 79, { state: true });
    case 'lesson':
      return r('low', 85, { state: true, lesson: true, combo: /combo/i.test(x) });
    case 'ring':
      return r('low', 85, { state: true, ring: true });
    case 'reveal':
      return r('top', 78, { wait: 2.5 });
    case 'card':
      if (re.fall.test(x)) return r('top', 90, { wait: 0.6 });
      if (re.piece.test(x)) return r('top', 80, { wait: 5 });
      if (re.warn.test(x)) return r('top', 80, { wait: 3 });
      if (re.raceCard.test(x)) return r('top', 70, { wait: 3 });
      if (re.stage.test(x)) return r('top', 60, { wait: 4 });
      if (re.first.test(x)) return r('top', 75, { wait: 6 });
      return r('top', 80, { wait: 5 });
    case 'callout':
      if (re.fall.test(x)) return r('top', 90, { wait: 0.6 });
      if (re.take.test(x)) return r('low', 72, { wait: 0.6, take: true });
      if (re.gateCall.test(x)) return r('low', 84, { state: false, wait: 1.0 });
      // (A race word is said once the change it reports has held a second: asked for a second after today said it.)
      if (re.race.test(x)) return r('top', 65, { wait: 1.0, run: 1, from: runN === 1 ? 20 : 6, race: true, delay: 1.0 });
      if (re.combo.test(x)) return r('top', 55, { wait: 1.0, comboLine: true });
      if (re.trivia.test(x)) return r('top', 8, { wait: 0.5, run: 3, quiet: true });
      return r('top', 40, { wait: 0.4, run: runN === 1 ? 1 : 1 });
    case 'combo':
      return r('top', 50, { state: true, comboChip: true });
    case 'score':
      return r('top', 45, { wait: 0.5 });
    case 'pill':
      return r('top', 35, { state: true, from: runN === 1 ? 20 : 6 });
    case 'raceline':
      // (The showdown's own line: the biggest stake in the race, over the combo and the pill.)
      return r('top', 62, { state: true });
    case 'toline':
      return r('top', 38, { state: true });
    case 'arch':
      return r('low', 72, { state: true, arch: true, run: 2 });
    case 'tag':
      // (One rider's name, from 20 s on run 1 and 6 s on run 2, with the pill: the arrivals table.)
      return r('low', 30, { state: true, tag: true, from: runN === 1 ? 20 : runN === 2 ? 6 : 0 });
    case 'edge':
      return r('low', 25, { state: true, tag: true, ringed: true, from: runN === 1 ? 20 : runN === 2 ? 6 : 0 });
    case 'say':
      return r('low', 15, { wait: 0.5, run: 3, quiet: true });
    case 'grave':
    case 'marker':
      return r('low', 12, { state: true, run: 3, quiet: true });
    case 'line':
      return r('low', 14, { state: true, run: 2, quiet: true });
    default:
      return r('low', 20, { state: true });
  }
}


/** Today's things as requests: each appearance (with its words) to its going. */
function requests(ev, runN) {
  const open = new Map();
  const out = [];
  const end = ev.reduce((m, e) => (e.t > m ? e.t : m), 0);
  for (const e of ev) {
    if (e.e === 'n' || e.e === 'back') {
      const was = open.get(e.id);
      // (A card or reveal whose words grow, a line at a time, is one ask: its words grow with it.)
      if (was && was.k === e.k && was.off >= end && e.x.startsWith(was.x)) {
        was.x = e.x;
        continue;
      }
      if (was) {
        was.off = e.t;
      }
      const q = { id: e.id, k: e.k, x: e.x, on: e.t, off: end, ph: e.ph };
      Object.assign(q, classify(e.k, e.x, runN));
      if (q.delay) q.on += q.delay;
      open.set(e.id, q);
      out.push(q);
    } else if (e.e === 'g') {
      const q = open.get(e.id);
      if (q) {
        q.off = e.t;
        open.delete(e.id);
      }
    }
  }
  // The rider a tag names, and whether it is the rival's (ringed): from the tag's words alone, the rival's tag carries
  // its kind word ("BEAT YOU LAST RUN", "grudge") or is the one the race pill names.
  return { out, end };
}

/**
 * The order over one run's log. Returns the order's own log (n, g, c, p events in the count's format), its stats, and
 * a timeline of what stands (for the prototypes: `standing(t)`).
 */
export function applyOrder(ev, runN) {
  const { out: all, end } = requests(ev, runN);
  // A gate's row of arch tags is one thing: its tags (up together, within a second and a half) as one ask.
  const rows = [];
  for (const a of all.filter((q) => q.k === 'arch').sort((p, r) => p.on - r.on)) {
    let row = rows.find((r) => a.on <= r.off + 0.3 && a.on - r.on < 1.5);
    if (!row) {
      row = Object.assign({}, a, { id: 'archrow#' + rows.length, members: [] });
      rows.push(row);
    }
    row.members.push(a);
    row.off = Math.max(row.off, a.off);
  }
  // The gate's lesson ("Ride through one charm") is the row's own caption: one thing with the row, in the low place,
  // and done when the row is (a lesson that took the low from the row hid the arches' words a second before the gate).
  const gateLessons = new Set();
  for (const l of all.filter((q) => q.k === 'lesson' && /charm/i.test(q.x))) {
    const row = rows.find((r) => l.on <= r.off && l.off >= r.on);
    if (!row) continue;
    row.members.push(l);
    row.on = Math.min(row.on, l.on);
    gateLessons.add(l);
  }
  for (const r of rows) r.x = r.members.map((m) => m.x).join(' | ');
  // On touch the ring's words are its lesson's: one thing with the lesson standing beside it.
  const ringsIn = new Set();
  for (const g of all.filter((q) => q.k === 'ring')) {
    const l = all.find((q) => q.k === 'lesson' && !gateLessons.has(q) && q.on <= g.off && q.off >= g.on);
    if (!l) continue;
    l.members ||= [Object.assign({}, l)];
    l.members.push(g);
    ringsIn.add(g);
  }
  const reqs = all.filter((q) => q.k !== 'arch' && !gateLessons.has(q) && !ringsIn.has(q)).concat(rows);
  // The race pill's rider, the rival: the tag whose name the pill or a race card or line carries.
  const named = new Set();
  for (const q of reqs) {
    if (q.k === 'pill' || q.k === 'card' || q.race) {
      const m = q.x.match(/^([A-Z][a-z]+ [A-Z][a-z]+)/) || q.x.match(/(?:of|ahead of|passed|Catch|Beat) ([A-Z][a-z]+ [A-Z][a-z]+)/);
      if (m) named.add(m[1]);
    }
  }
  for (const q of reqs) {
    if (q.k === 'tag') {
      const name = q.x.split(' · ')[0];
      q.ringed = /beat you|grudge|rival|nemesis/i.test(q.x) || named.has(name);
    }
  }
  // A thing brings what it speaks of (the first blind pairs, 9 December: the race's line naming a rider no pill named,
  // a combo tip with no combo up; the critic picked today's frame for both). The race's line ("Beat Juno in 130 m")
  // rides under the race pill as one thing: the pill takes the line's rank while the line asks, and a showdown's line
  // brings its pill before the pill's own arrival. A combo lesson carries the combo chip while it stands, as the gate's
  // lesson is its row's caption; the chip stands on its own again (in the top place, by its rank) once it has gone.
  const liveAt = (q, t) => q.on <= t && t < q.off;
  const racelines = reqs.filter((q) => q.k === 'raceline');
  const chips = reqs.filter((q) => q.comboChip);
  for (const q of racelines) q.carried = true;
  const comboTipAt = reqs.filter((q) => q.lesson && q.combo).map((q) => q.on)[0] ?? Infinity;
  const lessonsDue = reqs.filter((q) => q.lesson || (q.members && q.members.some((m) => m.k === 'lesson'))).map((q) => q.on);
  const slots = { top: null, low: null };
  const shownAt = new Map();
  const seen = new Map();
  let lastNew = -99;
  let lastAny = -99;
  const log = [];
  const stats = { frames: 0, over2: 0, over3: 0, max: 0, maxAt: 0, hist: [], hitches: 0, maxGap: 0, newN: 0 };
  const timeline = [];
  let prevSet = new Map();
  // The place: today's shown place, stepped by the order's rule.
  const pev = ev.filter((e) => e.e === 'p');
  let placeShown = '';
  let placeLastStep = -99;
  let pi = 0;
  let placeToday = '';
  let placeTodaySince = 0;
  const allowed = (q, t) => {
    if (runN < q.run) return false;
    if (t < q.from && !(q.k === 'pill' && racelines.some((l) => liveAt(l, t)))) return false;
    // (A line whose pill is up is the pill's: never a thing of its own. Without its pill it stands alone.)
    if (q.carried && reqs.some((p) => p.k === 'pill' && p.state && liveAt(p, t) && allowedPill(p, t))) return false;
    if (q.comboChip && slots.low && slots.low.lesson && slots.low.combo) return false;
    if (q.ring) return reqs.some((l) => l.lesson && l.on <= t && t < l.off);
    if (q.tag && !q.ringed) return false;
    if (q.comboChip && t < comboTipAt) return false;
    if (q.comboLine && t < comboTipAt) return false;
    if (q.quiet && t - lastAny < 3) return false;
    return true;
  };
  function allowedPill(p, t) {
    return runN >= p.run && (t >= p.from || racelines.some((l) => liveAt(l, t)));
  }
  for (let t = 0; t <= end + 1e-9; t += STEP) {
    // The pill's rank is its line's while the line asks.
    const lineUp = racelines.some((l) => liveAt(l, t));
    for (const q of reqs) if (q.k === 'pill') q.rank = lineUp ? 62 : 35;
    // Which requests are live now.
    const live = [];
    for (const q of reqs) {
      if (q.on > t) continue;
      if (q.state) {
        if (t < q.off && allowed(q, t)) live.push(q);
      } else if (q.shownFrom !== undefined) {
        if (t < q.shownFrom + Math.max(1.0, q.off - q.on) && !q.cut) live.push(q);
      } else if (!q.dropped) {
        if (t - q.on > q.wait) q.dropped = true;
        else if (allowed(q, t)) live.push(q);
      }
    }
    // The higher ask of the two places goes first, so a low line never spends the 1.5 s a lesson is waiting for.
    const top1 = (sl) => Math.max(-1, ...live.filter((q) => q.slot === sl && q !== slots[sl]).map((q) => q.rank));
    for (const slot of top1('low') > top1('top') ? ['low', 'top'] : ['top', 'low']) {
      const cur = slots[slot];
      const curLive = cur && live.includes(cur);
      if (cur && !curLive) slots[slot] = null;
      const cands = live.filter((q) => q.slot === slot && q !== slots[slot]).sort((a, b) => b.rank - a.rank || a.on - b.on);
      const best = cands[0];
      if (!best) continue;
      const holder = slots[slot];
      if (holder) {
        const heldFor = t - holder.grantedAt;
        if (best.rank <= holder.rank) continue;
        if (heldFor < MIN_HOLD && best.rank < RIGHT_OF_WAY) continue;
      }
      // One new thing in any 1.5 s: a thing back with the same words inside a second is not new.
      const g = best.k + '|' + normK(best.k, best.x);
      const isNew = !(seen.has(g) && t - seen.get(g) < GRACE) && !(holder && normK(holder.k, holder.x) === normK(best.k, best.x));
      if (isNew && t - lastNew < NEW_GAP && best.rank < RIGHT_OF_WAY) continue;
      // The coach knows its next step (teach.ts): no other new thing in the 1.5 s before a lesson is due.
      const isLesson = best.lesson || (best.members && best.members.some((m) => m.k === 'lesson'));
      if (isNew && !isLesson && best.rank < RIGHT_OF_WAY && lessonsDue.some((l) => l > t && l - t < NEW_GAP)) continue;
      if (holder && !holder.state) holder.cut = true;
      slots[slot] = best;
      best.grantedAt = t;
      if (!best.state && best.shownFrom === undefined) best.shownFrom = t;
      if (isNew) lastNew = t;
    }
    if (slots.top && slots.top.carried && reqs.some((p) => p.k === 'pill' && p.state && liveAt(p, t) && allowedPill(p, t))) slots.top = null;
    if (slots.top && slots.top.comboChip && slots.low && slots.low.lesson && slots.low.combo) slots.top = null;
    // What stands, and the count's events.
    const now = new Map();
    for (const slot of ['top', 'low']) {
      const q = slots[slot];
      if (q) now.set(q.id, q);
    }
    const tt = Math.round(t * 1000) / 1000;
    for (const [id, q] of now) {
      if (!prevSet.has(id)) {
        const g = q.k + '|' + normK(q.k, q.x);
        const fresh = !(seen.has(g) && t - seen.get(g) < GRACE);
        log.push({ e: fresh ? 'n' : 'back', t: tt, id, k: q.k, x: q.x, ph: 'run' });
        if (fresh) {
          stats.newN++;
          lastAny = t;
        }
      }
    }
    for (const [id, q] of prevSet) if (!now.has(id)) log.push({ e: 'g', t: tt, id, k: q.k });
    for (const q of now.values()) seen.set(q.k + '|' + normK(q.k, q.x), t);
    if (now.size !== prevSet.size) log.push({ e: 'c', t: tt, c: now.size });
    prevSet = now;
    stats.frames++;
    stats.hist[now.size] = (stats.hist[now.size] || 0) + 1;
    if (now.size > 2) stats.over2++;
    if (now.size > 3) stats.over3++;
    if (now.size > stats.max) {
      stats.max = now.size;
      stats.maxAt = tt;
    }
    const carriedNow = (q) => {
      if (q.k === 'pill') return racelines.filter((l) => liveAt(l, t));
      if (q.lesson && q.combo) return chips.filter((c) => liveAt(c, t) && t >= comboTipAt);
      return [];
    };
    const els = Array.from(now.values()).flatMap((q) => {
      const own = q.members ? q.members.map((m) => ({ id: m.id, k: m.k, x: m.x, slot: q.slot, on: m.on })) : [{ id: q.id, k: q.k, x: q.x, slot: q.slot, on: q.on }];
      return own.concat(carriedNow(q).map((m) => ({ id: m.id, k: m.k, x: m.x, slot: q.slot, on: m.on, carried: true })));
    });
    // (Elements: what a reader sees, a row's arches and a pill's line each one; the bar counts things.)
    const nEls = els.filter((e) => e.k !== 'arch').length + (els.some((e) => e.k === 'arch') ? 1 : 0);
    if (nEls > (stats.maxEls || 0)) {
      stats.maxEls = nEls;
      stats.maxElsAt = tt;
    }
    timeline.push([tt, els]);
    // The place.
    while (pi < pev.length && pev[pi].t <= t) {
      if (pev[pi].p !== placeToday) {
        placeToday = pev[pi].p;
        placeTodaySince = pev[pi].t;
      }
      pi++;
    }
    if (!placeShown && placeToday) {
      placeShown = placeToday;
      log.push({ e: 'p', t: tt, p: placeShown, was: '' });
    } else if (placeToday && placeToday !== placeShown && t >= PLACE_FROM && t - placeTodaySince >= PLACE_HOLD && t - placeLastStep >= PLACE_GAP) {
      log.push({ e: 'p', t: tt, p: placeToday, was: placeShown });
      placeShown = placeToday;
      placeLastStep = t;
    }
  }
  // What was dropped (and so where its fact must go instead: notes/r12-q0.md, the order's table).
  const dropped = reqs.filter((q) => !q.state && q.shownFrom === undefined).map((q) => `${q.on.toFixed(1)} ${q.k}: ${q.x}`);
  const neverStood = reqs.filter((q) => q.state && !log.some((e) => e.id === q.id && e.e === 'n')).map((q) => `${q.on.toFixed(1)} ${q.k}: ${q.x}`);
  const standing = (t) => {
    let lo = 0;
    let hi = timeline.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (timeline[mid][0] <= t) lo = mid;
      else hi = mid - 1;
    }
    return timeline[lo] ? timeline[lo][1] : [];
  };
  return { log, stats, dropped, neverStood, standing, placeAt: (t) => { let p = ''; for (const e of log) { if (e.e === 'p' && e.t <= t) p = e.p; } return p; } };
}

function splitRuns(events) {
  const runs = {};
  let cur = 0;
  for (const e of events) {
    if (e.e === 'start') cur = e.run;
    if (!cur) continue;
    (runs[cur] ||= []).push(e);
  }
  return runs;
}

if (process.argv[1] && process.argv[1].endsWith('q0-order.mjs')) {
  const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const verbose = process.argv.includes('--drops');
  const lines = [];
  lines.push('| Form | Run | | Most at once | Frames over two | New things | New inside 1.5 s of another | Most new in 1.5 s | Place changes | Inside 2 s of another |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  const notes = [];
  for (const f of files) {
    const rep = readReport(f);
    const runs = splitRuns(refresh(rep.events || []));
    for (const R of rep.runs || []) {
      const ev = runs[R.n] || [];
      const today = scoreRun(ev, (rep.stats || {})[R.n]);
      const o = applyOrder(ev.filter((e) => e.ph === undefined || e.ph === 'run' || e.e === 'p' || e.e === 'g'), R.n);
      const ord = scoreRun(o.log, o.stats);
      const row = (name, s) => `| ${rep.tag} | ${R.n} | ${name} | ${s.most} | ${s.over2} (${(100 * s.over2Share).toFixed(0)}%) | ${s.news} | ${s.newsLate} | ${s.newsMost15} | ${s.placeChanges} | ${s.placeLate} |`;
      lines.push(row('today', today));
      lines.push(row('order', ord));
      if (verbose) {
        notes.push(`${rep.tag} run ${R.n}: dropped ${o.dropped.length}: ${o.dropped.join(' / ')}`);
        notes.push(`${rep.tag} run ${R.n}: states never up ${o.neverStood.length}: ${o.neverStood.slice(0, 30).join(' / ')}`);
      }
    }
  }
  console.log(lines.join('\n'));
  if (notes.length) console.log('\n' + notes.join('\n'));
}
