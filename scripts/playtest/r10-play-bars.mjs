// Round 10, the play lane: section 2's "Clear" bars, printing today's figures from r10-play.js's captures (the raw
// JSON in the main checkout's shots/r10/play/raw/). These bars fail today by design: the script prints and exits 0.
//   node scripts/playtest/r10-play-bars.mjs [rawDir] [--json out.json]
// What each bar can and cannot tell is printed with it. In short: the HUD and card bars read the DOM sampler (every
// 200 ms during a ride), so they see DOM elements only, never the canvas's labels (riders' name tags, the edge chip,
// crash markers, the score and clock when Low draws them there), and a ride's pilot decides what happens in it. The
// screen bars read one audit a screen (words, boxes, type sizes, controls), so a fault that shows only mid-animation, or
// under a font the headless Windows Chrome does not have, is not seen. The Escape bar reads the code and the key checks.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const jsonAt = args.indexOf('--json');
const jsonOut = jsonAt >= 0 ? args[jsonAt + 1] : null;
const rawDir = args.find((a, i) => !a.startsWith('--') && (jsonAt < 0 || i !== jsonAt + 1)) || 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/play/raw';
const src = join(here, '..', '..', 'src');

const jobs = [];
for (const f of readdirSync(rawDir).filter((f) => f.endsWith('.json'))) {
  const txt = readFileSync(join(rawDir, f), 'utf8');
  const at = txt.indexOf('{');
  if (at < 0) continue;
  try {
    // (playwright-cli --raw prints the returned string as JSON: a string to parse again.)
    const q = txt.indexOf('"');
    let j = q >= 0 && q < at ? JSON.parse(txt.slice(q).trim()) : JSON.parse(txt.slice(at));
    if (typeof j === 'string') j = JSON.parse(j);
    jobs.push({ file: f, ...j });
  } catch (e) {
    console.log(`(skipped ${f}: ${String(e).slice(0, 80)})`);
  }
}
const out = { bars: {} };
const say = (s = '') => console.log(s);
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);

// ---------------------------------------------------------------- the HUD and the cards (rides)
// A unit row: [key, text, x, y, w, h, minPx, maxPx, opacity, cls].
const CARD_KEYS = new Set(['banner', 'reveal', 'fx', 'hint', 'callout']);
// The one card slot (round 10, D3): a card on the notices' stage, or the run-start reveal.
const SLOT_KEYS = new Set(['banner', 'reveal']);
// On screen in 80% or more of a ride's samples: a banner docked over the race row fades the place and rival pills
// for its seconds, so a pill that is there whenever nothing covers it reads about 85%.
const ALWAYS_SHARE = 0.8;
const SETTLE_MS = 2500;
const rides = [];
for (const j of jobs)
  for (const r of j.runs || [])
    if (r.samples && r.samples.length) {
      // (The avalanche mirror's box is in the layout all run; it is drawn only with its meter, in a chase.)
      for (const row of r.samples) if (!row.u.some((u) => u[0] === 'avMeter')) row.u = row.u.filter((u) => u[0] !== 'avMirror');
      rides.push({ form: j.tag, part: j.part, run: r });
    }

say('== HUD: what is always on screen (bar: at most four, position and time first)');
say('   Reads: DOM units on screen in 80% or more of the ride\'s samples after its first 2.5 s. Cannot read: canvas labels.');
out.bars.hud = [];
for (const { form, part, run } of rides) {
  const s = run.samples.filter((x) => x.ph === 'run' && x.t >= SETTLE_MS);
  if (!s.length) continue;
  const seen = new Map();
  for (const row of s) for (const k of new Set(row.u.map((u) => u[0]))) seen.set(k, (seen.get(k) || 0) + 1);
  const always = [...seen].filter(([, n]) => n / s.length >= ALWAYS_SHARE).map(([k]) => k);
  // How big each always-on unit's largest type is (its lead figure), averaged over the samples.
  const big = {};
  for (const k of always) {
    const xs = s.flatMap((row) => row.u.filter((u) => u[0] === k).map((u) => u[7]));
    big[k] = Math.round((xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)) * 10) / 10;
  }
  const lead = Object.entries(big).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}px`);
  const first = ['place', 'clock'].every((k) => always.includes(k)) && Object.entries(big).filter(([k]) => k !== 'place' && k !== 'clock').every(([, v]) => v <= Math.min(big.place || 0, big.clock || 0));
  const shares = [...seen].filter(([, n]) => n / s.length >= 0.3).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${pct(n, s.length)}%`);
  out.bars.hud.push({ form, part, run: run.n, always, n: always.length, lead, first, shares });
  say(`   ${form} ${part} run ${run.n}: ${always.length} always on [${always.join(', ')}]; by type size: ${lead.join(', ')}; position and time first: ${first ? 'yes' : 'no'}`);
  say(`      on screen: ${shares.join(', ')}`);
}

say('\n== HUD: what shows at once mid-run, and how long each transient stays (bar: gone within 2 s; one card at a time)');
say('   Reads: every DOM unit and card in each 200 ms sample. A card is a banner, the reveal, an fx stamp or cash-in, a lesson or a callout.');
say('   Cannot read: what the eye takes as one thing (a callout under the combo meter is counted apart from the meter).');
out.bars.atOnce = [];
for (const { form, part, run } of rides) {
  const s = run.samples.filter((x) => x.ph === 'run' && x.t >= SETTLE_MS);
  if (!s.length) continue;
  const seen = new Map();
  for (const row of s) for (const k of new Set(row.u.map((u) => u[0]))) seen.set(k, (seen.get(k) || 0) + 1);
  const always = new Set([...seen].filter(([, n]) => n / s.length >= ALWAYS_SHARE).map(([k]) => k));
  let maxAll = 0, maxAllAt = 0, maxCards = 0, maxCardsAt = 0, overOne = 0, maxTrans = 0;
  // (Round 10, the hud lane: the one card slot alone, a card or the reveal in it, apart from the callout line and the
  // lesson lane, the two other layers the design keeps; and how many callout lines and lessons show at once.)
  let maxSlot = 0, slotOverOne = 0, maxLines = 0, maxLessons = 0;
  let busiest = null;
  for (const row of s) {
    const keys = row.u.map((u) => u[0]);
    const slot = keys.filter((k) => SLOT_KEYS.has(k)).length;
    maxSlot = Math.max(maxSlot, slot);
    if (slot > 1) slotOverOne++;
    // (A line in its exit fade, `is-gone`, is the one leaving under the one coming in, not a second line.)
    maxLines = Math.max(maxLines, row.u.filter((u) => u[0] === 'callout' && !String(u[9] || '').includes('is-gone')).length);
    maxLessons = Math.max(maxLessons, keys.filter((k) => k === 'hint').length);
    const cards = keys.filter((k) => CARD_KEYS.has(k)).length;
    const trans = new Set(keys.filter((k) => !always.has(k))).size;
    if (keys.length > maxAll) { maxAll = keys.length; maxAllAt = row.t; busiest = row.u.map((u) => `${u[0]}${u[1] ? `"${u[1].slice(0, 28)}"` : ''}`); }
    if (cards > maxCards) { maxCards = cards; maxCardsAt = row.t; }
    if (cards > 1) overOne++;
    maxTrans = Math.max(maxTrans, trans);
  }
  // Episodes: a transient unit (by key and its first two words) on screen in consecutive samples.
  const eps = [];
  const open = new Map();
  let prevT = -1;
  for (const row of s) {
    const now = new Set();
    for (const u of row.u) {
      if (always.has(u[0])) continue;
      const id = `${u[0]}|${(u[1] || '').split(' ').slice(0, 2).join(' ')}`;
      now.add(id);
      if (!open.has(id)) open.set(id, { key: u[0], text: u[1], t0: row.t, t1: row.t });
      else open.get(id).t1 = row.t;
    }
    for (const [id, e] of open) if (!now.has(id) && row.t - e.t1 > 450) { eps.push(e); open.delete(id); }
    prevT = row.t;
  }
  for (const e of open.values()) eps.push({ ...e, cut: true });
  const long = eps.filter((e) => e.t1 - e.t0 + 200 > 2000);
  const byKey = {};
  for (const e of eps) {
    const d = e.t1 - e.t0 + 200;
    const b = (byKey[e.key] ||= { n: 0, over2s: 0, max: 0, text: '' });
    b.n++;
    if (d > 2000) b.over2s++;
    if (d > b.max) { b.max = d; b.text = e.text; }
  }
  const rec = { form, part, run: run.n, samples: s.length, maxAll, maxAllAt, busiest, maxTransients: maxTrans, maxCards, maxCardsAt, samplesOverOneCard: overOne, shareOverOneCard: pct(overOne, s.length), maxSlot, shareSlotOverOne: pct(slotOverOne, s.length), maxLines, maxLessons, episodes: eps.length, over2s: long.length, byKey };
  out.bars.atOnce.push(rec);
  say(`   ${form} ${part} run ${run.n}: busiest ${maxAll} units at ${(maxAllAt / 1000).toFixed(1)} s; transients at once up to ${maxTrans}; cards at once up to ${maxCards} (${pct(overOne, s.length)}% of samples over one); transients ${eps.length}, over 2 s ${long.length}`);
  say(`      the card slot alone: up to ${maxSlot} at once (${pct(slotOverOne, s.length)}% over one); callout lines at once up to ${maxLines}; lessons up to ${maxLessons}`);
  say(`      busiest: ${(busiest || []).join(', ')}`);
  say(`      longest by kind: ${Object.entries(byKey).sort((a, b) => b[1].max - a[1].max).slice(0, 8).map(([k, b]) => `${k} ${(b.max / 1000).toFixed(1)}s (${b.over2s}/${b.n} over 2 s) "${(b.text || '').slice(0, 30)}"`).join('; ')}`);
}

// ---------------------------------------------------------------- the teaching
say('\n== The teaching (bar: steer, pop and crouch within 20 s, on the snow, keyboard and touch glyphs, skippable)');
say('   Reads: the lesson up in each sample (the game\'s HintCoach) and the responder\'s presses on run 1. The responder');
say('   answers a second after a lesson shows, so "steered at" is the prompt plus a second, not a player\'s time.');
out.bars.teach = [];
for (const { form, part, run } of rides.filter((r) => r.part === 'first' && r.run.n === 1)) {
  const lessons = [];
  let last = null;
  for (const row of run.samples) {
    if (row.hint !== last) {
      if (row.hint) lessons.push({ t: row.t, hint: row.hint, mode: row.mode, words: (row.u.filter((u) => u[0] === 'hint').pop() || [])[1] || '' });
      last = row.hint;
    }
  }
  const did = (kinds) => (run.responses || []).find((r) => kinds.includes(r[2]));
  const steer = did(['steer']);
  const hold = did(['hold']);
  // (Round 10, the first lane: when the save first counted each of steer, crouch and the jump, from the sampler's lesson
  // counts; a capture from before them has none. The bar: all three within 20 s of the run's start.)
  const doneAt = (k) => {
    const row = run.samples.find((x) => x.lc && x.lc[k] >= 1);
    return row ? Math.round(row.t / 100) / 10 : null;
  };
  const counted = run.samples.some((x) => x.lc);
  const at = counted ? { steer: doneAt('steer'), crouch: doneAt('crouch'), jump: doneAt('pop') } : null;
  const met = at ? Object.values(at).every((v) => v !== null && v <= 20) : null;
  // A lesson in a burst: the same lesson up again within 6 s of going.
  const bursts = [];
  const wentAt = new Map();
  let prev = null;
  for (const row of run.samples) {
    if (prev && prev !== row.hint) wentAt.set(prev, row.t);
    if (row.hint && row.hint !== prev && wentAt.has(row.hint) && row.t - wentAt.get(row.hint) < 6000) bursts.push(`${row.hint} at ${(row.t / 1000).toFixed(1)} s, ${((row.t - wentAt.get(row.hint)) / 1000).toFixed(1)} s after it went`);
    prev = row.hint;
  }
  const rec = { form, lessons, responses: run.responses, steeredAt: steer ? steer[0] : null, heldAt: hold ? hold[0] : null, doneAt: at, met, bursts };
  out.bars.teach.push(rec);
  say(`   ${form}: lessons ${lessons.map((l) => `${(l.t / 1000).toFixed(1)}s ${l.hint} [${l.mode}] "${l.words.slice(0, 40)}"`).join(' | ') || 'none'}`);
  if (at) say(`      done (the save's counts): steer ${at.steer ?? 'never'} s, crouch ${at.crouch ?? 'never'} s, jump ${at.jump ?? 'never'} s; all three within 20 s: ${met ? 'yes' : 'NO'}; a lesson again within 6 s: ${bursts.length ? bursts.join(', ') : 'none'}`);
  else say(`      steered at ${steer ? steer[0] + ' s' : 'never'}; held and released at ${hold ? hold[0] + ' s' : 'never'} (crouch is the hold; it is never asked for by name)`);
}

// ---------------------------------------------------------------- the first results
const TERMS = ['Rider Rank', 'XP', 'gifts?', 'flame', 'ember', 'charms?', 'charm gates?', 'lanterns?', 'flow', 'at stake', 'stars?', 'medals?', 'mastery', 'stickers?', 'Almanac', 'chapters?', 'contracts?', 'missions?', 'form', 'The Twelve', 'duels?', 'grudge', 'rival', 'showdown', 'Daily', 'Cup', 'league', 'Trials?', 'Long Night', 'mirrors?', 'hours?', 'stages?', 'tracks?', 'sets?', 'Lantern Row', 'wards?', 'dash(es)?', 'stomps?', 'perfects?', 'combo', 'slipstream', 'Spirit Album', 'Rematch'];
const termsIn = (s) => TERMS.filter((t) => new RegExp(`\\b${t}\\b`, 'i').test(s)).map((t) => t.replace(/[?()]|es\)\?|s\?$/g, '').replace(/\(es$/, ''));
say('\n== The first results (bar: the one button is Run Again or the next goal, never a system not met; a card names what the player knows)');
say('   Reads: the results audit after run 1 (its visible words and controls) and the words the player met before it (the');
say('   title and run 1\'s HUD and cards). Cannot read: whether a player understood a word they met.');
out.bars.results = [];
for (const j of jobs.filter((j) => j.part === 'first')) {
  const r1 = (j.runs || [])[0];
  if (!r1 || !r1.results) continue;
  const res = r1.results;
  const words = res.texts.map((t) => t.t).join(' ');
  const met = new Set([...termsIn(((j.screens['run1-title'] || {}).texts || []).map((t) => t.t).join(' ')), ...termsIn(r1.samples.flatMap((row) => row.u.map((u) => u[1])).join(' '))]);
  const named = termsIn(words);
  const notMet = named.filter((t) => !met.has(t));
  const prim = (res.primary || [])[0];
  const rec = { form: j.tag, primary: prim ? prim.name : null, buttons: res.controls.map((x) => x.name), named, met: [...met], notMet };
  out.bars.results.push(rec);
  rec.runAgain = !!prim && /^Run Again\b/i.test(prim.name);
  say(`   ${j.tag}: primary "${prim ? prim.name : 'none'}" (Run Again: ${rec.runAgain ? 'yes' : 'NO'}); ${res.controls.length} controls [${res.controls.map((x) => x.name).join(' | ')}]`);
  say(`      names ${named.join(', ') || 'nothing'}; of those not met before: ${notMet.join(', ') || 'none'}`);
}

// ---------------------------------------------------------------- every screen at the sizes
say('\n== Every screen at the sizes (bar: readable and laid out: no cut text, no overlap, no type under 12 px; the primary in view)');
say('   Reads: one audit a screen once it has settled. Cut: an ellipsis, a clip, or words partly outside the viewport.');
say('   Overlap: two runs of words from different blocks crossing by more than a fifth. Cannot read: animation, other fonts.');
out.bars.screens = [];
for (const j of jobs) {
  for (const [name, a] of Object.entries(j.screens || {})) {
    if (!a || a.error) continue;
    const prim = (a.primary || [])[0];
    const rec = { form: j.tag, screen: name, words: a.words, cut: a.cut.length, overlaps: a.overlaps.length, small: a.small.length, smallest: a.small.length ? Math.min(...a.small.map((x) => x[1])) : null, primaryInView: prim ? prim.inView : null, smallTargets: a.smallTargets.length, controls: a.controls.length, cutList: a.cut.slice(0, 4), overlapList: a.overlaps.slice(0, 3), smallList: a.small.slice(0, 5), targetList: a.smallTargets.slice(0, 6) };
    out.bars.screens.push(rec);
  }
}
const forms = [...new Set(out.bars.screens.map((x) => x.form))];
for (const f of forms) {
  const xs = out.bars.screens.filter((x) => x.form === f);
  say(`   ${f}: ${xs.length} screens; with cut text ${xs.filter((x) => x.cut).length}, overlaps ${xs.filter((x) => x.overlaps).length}, type under 12 px ${xs.filter((x) => x.small).length}, primary out of view ${xs.filter((x) => x.primaryInView === false).length}`);
  for (const x of xs.filter((x) => x.cut || x.overlaps || x.primaryInView === false))
    say(`      ${x.screen}: cut ${x.cut} ${JSON.stringify(x.cutList).slice(0, 160)}; overlaps ${x.overlaps} ${JSON.stringify(x.overlapList).slice(0, 120)}; primary in view ${x.primaryInView}`);
}

say('\n== Touch targets (bar: 44 px or more, reachable by thumb in landscape)');
say('   Reads: every visible control\'s box. Cannot read: a hit area larger than the box (padding outside it).');
out.bars.targets = [];
for (const f of forms) {
  const xs = out.bars.screens.filter((x) => x.form === f);
  const all = xs.reduce((n, x) => n + x.controls, 0);
  const small = xs.reduce((n, x) => n + x.smallTargets, 0);
  out.bars.targets.push({ form: f, controls: all, under44: small });
  say(`   ${f}: ${small} of ${all} controls under 44 px; e.g. ${xs.flatMap((x) => x.targetList.map((t) => `${x.screen}:${t[0]} ${t[1]}x${t[2]}`)).slice(0, 8).join(', ')}`);
}

// ---------------------------------------------------------------- CrazyGames' rules
say('\n== CrazyGames\' rules');
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : /\.(ts|css)$/.test(e.name) ? [join(d, e.name)] : []));
const files = walk(src);
const grep = (re) => files.flatMap((f) => readFileSync(f, 'utf8').split(/\r?\n/).map((l, i) => (re.test(l) ? `${f.slice(src.length + 1)}:${i + 1}` : null)).filter(Boolean));
const fs = grep(/requestFullscreen|webkitRequestFullscreen/);
out.bars.fullscreen = fs;
say(`   No custom fullscreen button: ${fs.length ? 'NO, ' + fs.join(', ') : 'yes (nothing calls requestFullscreen)'}. Reads: the source.`);
const esc = grep(/['"]Escape['"]/);
out.bars.escape = { handlers: esc, keys: jobs.flatMap((j) => (j.keys || []).map((k) => ({ form: j.tag, ...k }))) };
const escOnly = out.bars.escape.keys.filter((k) => k.key === 'Backspace' && k.closed === false);
say(`   Nothing relies on Escape: ${esc.length} Escape handlers in the source (${esc.join(', ')}); in the captures Backspace failed to close ${escOnly.length} surface(s)${escOnly.length ? ': ' + escOnly.map((k) => `${k.form} ${k.surface}`).join(', ') : ''}.`);
say('      Reads: the code and the key checks on the fixture\'s surfaces. Cannot read: real fullscreen (headless has none).');
const errs = jobs.map((j) => ({ file: j.file, errors: (j.errors || []).length, list: (j.errors || []).slice(0, 3) }));
out.bars.console = errs;
say(`   No console errors: ${errs.reduce((n, e) => n + e.errors, 0)} errors over ${jobs.length} jobs${errs.filter((e) => e.errors).map((e) => `; ${e.file}: ${e.list.join(' / ').slice(0, 160)}`).join('')}. Reads: page errors and console.error on the dev server.`);

if (jsonOut) writeFileSync(jsonOut, JSON.stringify(out, null, 1));
process.exit(0);
