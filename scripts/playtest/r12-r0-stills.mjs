// Round 12, R0 (the run's arc): the prototypes' stills from a capture (r12-r0-capture.js), with R0's words for each.
//   node scripts/playtest/r12-r0-stills.mjs <capture.json> <keys|touch>
// For each run's three stills (the start at 4 s, the finish 0.6 s after the line, the results as they settle) it copies
// the canvas-only frame to prototypes/r12/stills/<form>-<tag>.jpg and writes <form>-<tag>.json: the UI's DOM as it
// stood, and `r0`, R0's words for that moment (prototypes/r12/arc.ts draws them). Every figure comes from one source:
//   the goal               GOALS below, read from what the game said before the run (the title's Ride, the results'
//                          button), with the rider's time from that run's Details;
//   the time, the splits   the run's own (sim.s.finishTick, sim.stageTicks: R.fig), and the best it set out to beat
//                          (app.ts bestAtStart: R.bestAt);
//   the riders' times      the run's Details race list (R.detailsWords).
// Then prototypes/r12/lists/<form>-r0.json, the index page's list.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , capPath, form = 'keys'] = process.argv;
if (!capPath) {
  console.error('usage: node scripts/playtest/r12-r0-stills.mjs <capture.json> <keys|touch>');
  process.exit(2);
}
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'prototypes/r12/stills');
const LISTS = path.join(ROOT, 'prototypes/r12/lists');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(LISTS, { recursive: true });

// (The capture prints its report as a JSON string: parse twice.)
let rep = JSON.parse(fs.readFileSync(capPath, 'utf8'));
if (typeof rep === 'string') rep = JSON.parse(rep);
const frames = path.join(path.dirname(capPath), rep.tag ?? path.basename(capPath, '.json'));

// Each mountain's three stages, by the name its stage card says (sim/course.ts SCRIPTS; the deck says them the same).
const STAGES = {
  Pinecrest: ['Timberline Glades', 'Mirror Lake', 'Old Town Run'],
  'Frostfang Glacier': ['Serac Gate', 'The Crevasse Fields', 'The Fang'],
  'Ember Peak': ['Cinder Gate', 'Ash Caldera', 'Basalt Halls'],
  'Sakura Ridge': ['Petal Steps', 'The Thousand Torii', 'Temple Town'],
  Lanternfall: ['The Cloud Sea', 'The Lamp Road', 'Firstlight'],
  'The Old Run': ['The Hotel Straights', 'The Labyrinth', 'The Horseshoe'],
  Gullhaven: ['The Cape', 'The Geos', 'The Harbour Road'],
  Gablefall: ['Church Hill', 'The Market', 'The Water Stairs'],
};

// The goal each run set out with, by R0's rule (notes/r12-r0.md, "One goal a run"), read from what the game said before
// it. Keyed by the capture's tag and the run's number. A rider's time is read from that run's Details.
//   { type: 'rider', name, kind: 'ghost' | 'grudge', why }     beat that rider
//   { type: 'ghosts', n, of, mountain, why }                   beat n more ghosts (of the `of` the mountain needs)
//   { type: 'best', why }                                      beat your best here
const GOALS = JSON.parse(fs.readFileSync(path.join(ROOT, 'prototypes/r12/goals.json'), 'utf8'));

const s1 = (x) => x.toFixed(1);
// (A figure and its unit never part at a line's end: "12.5 s" with a no-break space.)
// (Times as the game's clock reads them, whole tenths floored: game/standing.ts clock. A run's time and its best are
// floored first, so every gap is the gap between the two clocks a player sees.)
const tenths = (x) => Math.floor(x * 10 + 1e-6);
const clock = (x) => { const t = tenths(x); const m = Math.floor(t / 600); const w = Math.floor((t - m * 600) / 10); return `${m}:${w < 10 ? '0' : ''}${w}.${(t - m * 600) % 10}`; };
const floored = (x) => (x === null || x === undefined ? null : tenths(x) / 10);
const T = (t) => ({ t, c: 'time' });
const G = (t, c = 'ghost') => ({ t, c });
const B = (t) => ({ t, c: 'best' });
const GIFT = (t) => ({ t, c: 'gift' });

/** The race list from Details' words (the capture joins its lines with ' / '): [{ name, time }] in race order, "You" and "Your best" as they are written. */
function raceList(words) {
  const out = [];
  if (!words) return out;
  // (The capture joins the page's lines with " / ".)
  const lines = words.split(/\n| \/ /).map((l) => l.trim()).filter(Boolean);
  const at = lines.findIndex((l) => /^the race$/i.test(l));
  if (at < 0) return out;
  for (let i = at + 1; i < lines.length - 2; i++) {
    if (!/^\d+$/.test(lines[i])) {
      if (out.length > 0) break;
      continue;
    }
    const name = lines[i + 1];
    const time = lines[i + 2];
    if (!/^\d+:\d\d\.\d$/.test(time)) break;
    const [m, s] = time.split(':');
    out.push({ name, time: Number(m) * 60 + Number(s) });
    i += 2;
  }
  return out;
}

/** Seconds each stage took, from the clock at each stage line and the finish. */
function legs(splits, finish) {
  const marks = [...splits.filter((x) => x < finish - 0.05), finish];
  return marks.map((x, i) => x - (i > 0 ? marks[i - 1] : 0));
}

function wordsFor(R, goal, mountain) {
  const me = floored(R.fig?.time);
  const best = floored(R.bestAt?.time);
  const race = raceList(R.detailsWords);
  const you = race.find((r) => r.name === 'You');
  const others = race.filter((r) => r.name !== 'You');
  const near = others.map((r) => ({ ...r, gap: r.time - (you?.time ?? me) })).sort((a, b) => Math.abs(a.gap) - Math.abs(b.gap))[0] ?? null;
  const rider = goal.type === 'rider' ? race.find((r) => r.name === goal.name) ?? null : null;
  const who = (name) => (name === 'Your best' ? B('your best') : G(name, goal.type === 'rider' && goal.name === name ? goal.kind : 'ghost'));

  // The start: the goal card.
  let start;
  if (goal.type === 'rider') start = { kind: 'start', who: goal.kind, title: ['Beat ', G(goal.name, goal.kind)], line: rider ? [T(clock(rider.time))] : [goal.why] };
  else if (goal.type === 'ghosts') {
    const left = goal.need - goal.before;
    start = { kind: 'start', who: 'gift', title: [`Beat ${left}${goal.before > 0 ? ' more' : ''} ghost${left === 1 ? '' : 's'}`], line: [GIFT(goal.mountain), ' opens'] };
  }
  else start = { kind: 'start', who: 'you', title: ['Beat ', B('your best')], line: best !== null ? [T(clock(best))] : [goal.why] };

  // The goal, made or missed.
  let made = null;
  let paid;
  if (goal.type === 'rider' && rider && me !== null) {
    made = me < rider.time;
    paid = made ? [G(goal.name, goal.kind), ' beaten'] : [G(goal.name, goal.kind), ' by ', T(`${s1(me - rider.time)} s`)];
  } else if (goal.type === 'ghosts') {
    // (The run's passes: Details' "You beat N ghosts to the line", or, in first place, every other rider in the race.)
    const said = /You beat (\d+) ghosts? to the line/.exec(R.detailsWords ?? '');
    const passed = said ? Number(said[1]) : race[0]?.name === 'You' ? others.length : 0;
    const got = Math.min(goal.need, goal.before + passed);
    made = got >= goal.need;
    paid = made ? [`${goal.need} of ${goal.need}: `, GIFT(goal.mountain), ' opens'] : [`${got} of ${goal.need} ghosts beaten`];
  } else if (best !== null && me !== null) {
    made = me < best;
    paid = made ? ['New ', B('best'), ', ', T(`${s1(best - me)} s`), ' quicker'] : [T(`${s1(me - best)} s`), ' off ', B('your best')];
  } else paid = ['Your first time here'];

  // The finish card's line: within 0.5 s of a rider, by how much; else the goal.
  let finish;
  if (near && Math.abs(near.gap) <= 0.5) finish = { kind: 'finish', close: true, line: near.gap > 0 ? [T(`${s1(near.gap)} s`), ' ahead of ', who(near.name)] : [who(near.name), ' by ', T(`${s1(-near.gap)} s`)] };
  else finish = { kind: 'finish', line: paid };

  // The results: the fact pays the goal off; the verdict is the time against your best; then the stages.
  const names = STAGES[mountain] ?? [];
  let stages = [];
  let mark = null;
  let tryLine = null;
  let verdict;
  if (best !== null && me !== null) {
    verdict = me < best ? ['New ', B('best'), ', ', T(`${s1(best - me)} s`), ' quicker'] : [T(`${s1(me - best)} s`), ' off ', B('your best')];
    const mine = legs(R.fig?.splits ?? [], me);
    const theirs = R.bestAt?.splits ? legs(R.bestAt.splits, best) : null;
    stages = mine.map((x, i) => ({ n: i + 1, name: names[i] ?? `Stage ${i + 1}`, d: theirs && theirs.length === mine.length ? x - theirs[i] : null }));
    const known = stages.filter((s) => s.d !== null);
    if (known.length > 0) {
      const worst = known.reduce((a, b) => (b.d > a.d ? b : a));
      mark = worst.n;
      if (worst.d > 0.05) tryLine = [`${worst.name}: `, T(`${s1(worst.d)} s`), ' to find'];
      else tryLine = ['Next: ', T(clock(me)), ' to beat'];
      const falls = R.fig?.falls ?? 0;
      if (falls >= 3 && tryLine) tryLine.push(` · ${falls} falls`);
    }
  } else verdict = me !== null ? [T(clock(me)), ' to beat next time'] : ['No finish'];
  // (A goal of your best is paid off by the verdict itself: the fact then says the goal's other half, the race.)
  const fact = goal.type === 'best' ? null : paid;
  return { start, finish, results: { kind: 'results', fact, factTone: made && goal.type !== 'ghosts' ? 'plain' : 'plain', verdict, stages, mark, tryLine }, made, near };
}

// The ghosts each mountain opens at (sim/mountains.ts unlockGhosts), by the name the game's reason gives it.
const UNLOCK = { Frostfang: 4, Gablefall: 8, 'Ember Peak': 12, Ember: 12, 'The Old Run': 18, Sakura: 24, Gullhaven: 32 };

const list = [];
let prev = null;
for (const R of rep.runs ?? []) {
  const n = R.n + (rep.from ?? GOALS[rep.tag]?.from ?? 1) - 1;
  const g = GOALS[rep.tag]?.runs?.[String(n)];
  const before = prev;
  prev = R;
  if (!g) {
    console.log(`run ${n}: no goal written for it, skipped`);
    continue;
  }
  // (`auto`: the ghosts' goal as the run before left it, read from what the game said after it: the Home screen's
  // line under Ride when the capture went Home, else the results' button, "Beat N more ghosts to open X".)
  if (g.goal.type === 'ghosts' && g.goal.auto) {
    const said = /Beat (\d+) more ghosts? to open ([^/\n]+?)\s*(?:\/|\n|$)/.exec(`${before?.title ?? ''}\n${before?.resultsWords ?? ''}`);
    if (!said || !UNLOCK[said[2]]) {
      console.log(`run ${n}: the run before named no ghosts' goal, skipped`);
      continue;
    }
    const need = UNLOCK[said[2]];
    g.goal = { ...g.goal, need, before: need - Number(said[1]), mountain: said[2], why: `the run before: Beat ${said[1]} more ghosts to open ${said[2]}` };
  }
  const w = wordsFor(R, g.goal, g.mountain);
  for (const which of ['start', 'finish', 'results']) {
    const tag = `s-r${n}-${which}`;
    const dom = rep.stillDom?.[tag];
    const jpg = path.join(frames, `${tag}-bare.jpg`);
    if (!dom || dom.error || !fs.existsSync(jpg)) {
      console.log(`${tag}: no still`);
      continue;
    }
    const name = `${form}-${tag}`;
    fs.copyFileSync(jpg, path.join(OUT, `${name}.jpg`));
    fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify({ ...dom, hidden: 'opacity', r0: w[which] }));
    const why = which === 'start' ? `goal: ${g.goal.why}` : which === 'finish' ? `nearest rider ${w.near ? `${w.near.name}, ${s1(Math.abs(w.near.gap))} s` : 'none'}` : `${R.fig ? clock(R.fig.time) : 'no time'}${R.bestAt?.time ? ` against a best of ${clock(R.bestAt.time)}` : ', no best yet'}`;
    list.push({ run: n, moment: which, s: name, why });
    console.log(`${name}: ${JSON.stringify(w[which]).slice(0, 220)}`);
  }
}
const lp = path.join(LISTS, `${form}-r0.json`);
const had = fs.existsSync(lp) ? JSON.parse(fs.readFileSync(lp, 'utf8')) : [];
const keep = had.filter((m) => !list.some((x) => x.s === m.s));
fs.writeFileSync(lp, JSON.stringify([...keep, ...list].sort((a, b) => a.run - b.run || ['start', 'finish', 'results'].indexOf(a.moment) - ['start', 'finish', 'results'].indexOf(b.moment)), null, 1));
