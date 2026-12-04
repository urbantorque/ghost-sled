// Round 11, clear5: clear4's board under this lane's name.
// Round 11, clear4: clear3's board (below) under this lane's name.
//
// Round 11, teach1: teach0's board (r11-teach-board.mjs), with the words over the charm arches ("tags", drawn in the
// canvas) said as the other words are.
//
// Round 11, teach0: a capture of runs 1 to 6 (r11-teach-capture.js) made into what a critic reads: a folder of frames
// in order and one file of the words on screen, run by run, with their times. Nothing else of the game goes in: no
// sim events, no code words, no notes.
//   node scripts/playtest/r11-teach-board.mjs <capture.json> <frames dir> <out dir> [perRun=24] [every=8] [runs=all]
// The frames picked, by run: the start; every frame where a lesson, a card, a callout line or the lantern's state
// first changed to something new; the combo and the score as they first show; one every `every` s between; the
// results as they settle and Details. A run's frames are capped at `perRun` (the lessons, cards, the lantern and the
// callouts first, then the rest by time).
import fs from 'node:fs';
import path from 'node:path';

const [, , capPath, frameDir, outDir, perRunArg, everyArg, runsArg] = process.argv;
const maxRuns = Number(runsArg ?? 99);
const perRun = Number(perRunArg ?? 24);
const every = Number(everyArg ?? 8);
let raw = fs.readFileSync(capPath, 'utf8').trim();
let cap = JSON.parse(raw);
if (typeof cap === 'string') cap = JSON.parse(cap);
fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(outDir)) if (f.endsWith('.jpg')) fs.unlinkSync(path.join(outDir, f));

const frameT = (f) => {
  const m = /^r\d+-(\d+\.\d)s/.exec(f);
  return m ? Number(m[1]) : null;
};
const words = [];
let k = 0;
const copy = (f, run, label) => {
  k++;
  const name = `${String(k).padStart(3, '0')}-run${run}-${label}.jpg`;
  fs.copyFileSync(path.join(frameDir, f), path.join(outDir, name));
  return name;
};

words.push(`# What was on screen, runs 1 to ${Math.min(maxRuns, cap.runs.length)} (${cap.tag === 'touch' ? 'a touch screen, 800 x 450' : 'keys, 907 x 510'})`);
words.push('');
words.push('Times are seconds into each run. Each line is a piece of text as it appeared or changed on screen. "Lesson" is the');
words.push('instruction at the foot of the screen; "callout" the line under the top centre; "card" the box at the top centre;');
words.push('"lantern" the meter at the top right (with how many of its cells were full); "combo" and "score" the figures under the');
words.push('top centre and under the time; "tags" the words over the arches you can ride through, left to right.');
words.push('');
words.push(`## The title screen\n\n${cap.title}\n`);

const rows = cap.timeline || [];
// (The first capture's sampler moved to a run's clock when the pilot was set on it, a moment after the run began: the
// rows before that carry the run before's number and clock. They are this run's first moment, at 0 s.)
{
  let idx = 0;
  for (const r of rows) {
    if (r.d && r.d.phase === 'run') idx++;
    if (idx > 0 && r.run === idx - 1 && r.run >= 0) {
      r.run = idx;
      r.t = 0;
    }
  }
}
for (const R of cap.runs.filter((x) => x.n <= maxRuns)) {
  const n = R.n;
  const mine = rows.filter((r) => r.run === n);
  // (clear4, from reading 2: BOARD_FROM=0.1 leaves out a later run's frames before 0.1 s. Its first frame showed the last
  // results through the START banner, a fault smooth3 fixed on round-11 (ui.cutResults) after this branch was cut.)
  const from = n >= 2 ? Number(process.env.BOARD_FROM ?? 0) : 0;
  const frames = (R.frames || []).filter((f) => frameT(f) !== null && frameT(f) >= from);
  const at = (t) => frames.find((f) => frameT(f) >= t - 0.05 && frameT(f) <= t + 0.9) ?? null;
  // The words: each unit's text as it changes, the noisy ones (the combo's and the score's running figures, the pill's
  // metres) said once as they show and once as they go.
  words.push(`## Run ${n}`);
  words.push('');
  const last = {};
  const picks = new Map(); // frame -> priority (lower first)
  const want = (f, p) => {
    if (!f) return;
    picks.set(f, Math.min(p, picks.get(f) ?? 99));
  };
  want(frames[0], 0);
  const seenText = new Set();
  for (const r of mine) {
    for (const [unit, text] of Object.entries(r.d || {})) {
      if (unit === 'phase') {
        if (text === 'finished') words.push(`- ${r.t.toFixed(1)} s: (the finish)`);
        if (text === 'crashed') words.push(`- ${r.t.toFixed(1)} s: (the run ended in a crash)`);
        continue;
      }
      const was = last[unit] ?? '';
      last[unit] = text;
      const noisy = unit === 'combo' || unit === 'score' || unit === 'pill' || unit === 'raceline' || unit === 'toline' || unit === 'place';
      if (noisy) {
        // (Shown, gone, or a new word in it: the combo's "Don't fall", a new rider on the pill, a new multiplier.)
        const head = (s) => s.replace(/[\d,.]+/g, '#');
        if (!was && text) words.push(`- ${r.t.toFixed(1)} s: ${unit}: ${text}`);
        else if (was && !text && unit === 'combo') words.push(`- ${r.t.toFixed(1)} s: combo gone (last: ${was})`);
        else if (text && head(was) !== head(text) && unit !== 'place') words.push(`- ${r.t.toFixed(1)} s: ${unit}: ${text}`);
        else if (unit === 'place') {
          // (The place's numeral and suffix only: the arrow's count beside it is drawn, not read.)
          const pl = (x) => (/^(\d+) (st|nd|rd|th)/.exec(x) || []).slice(1).join('');
          if (pl(was) !== pl(text) && pl(text)) words.push(`- ${r.t.toFixed(1)} s: place: ${pl(text)}`);
        }
        if (!was && text && (unit === 'combo' || unit === 'score')) want(at(r.t), seenText.has(unit) ? 6 : 3);
        if (!was && text) seenText.add(unit);
        continue;
      }
      // (The lantern's line is said as a player sees it: its words, and how many of its three cells are full.)
      const said = unit === 'lantern' ? text.replace(/\(no words\) ?/, '').replace(/\[(\d) full[^\]]*\]/, (_, k) => `(meter: ${k} of 3 cells full)`).trim() : text;
      // (A line whose figure rolls up, "Combo +1,567" to "Combo +3,134", is said once, at its last figure.)
      const lbl = (x) => x.replace(/[+\d,]+$/, '').trim();
      // (clear3: looked for over the last few lines, not only the one before: the combo's and the score's lines come between
      // a rolling "Combo +484" and its "+1,936", and three callouts in 0.2 s read as three combos.)
      let roll = -1;
      for (let back = words.length - 1; back >= Math.max(0, words.length - 6) && roll < 0; back--) {
        const pm = /^- ([\d.]+) s: (?:(\w+): (.*)|.*)$/.exec(words[back] || '');
        if (!pm || r.t - Number(pm[1]) >= 1.5) break;
        if (pm[2] === 'callout') roll = unit === 'callout' && text && lbl(pm[3]) === lbl(said) && /\d$/.test(said) ? back : -2;
      }
      if (roll >= 0) words[roll] = words[roll].replace(/: callout: .*$/, `: callout: ${said}`);
      else if (text) words.push(`- ${r.t.toFixed(1)} s: ${unit}: ${said}`);
      else if (unit === 'lesson' || unit === 'card' || unit === 'lantern') words.push(`- ${r.t.toFixed(1)} s: ${unit} gone`);
      if (!text) continue;
      const key = `${unit}:${unit === 'lantern' ? text.replace(/^.*\[/, '[') : text.replace(/[\d,]+/g, '#')}`;
      const fresh = !seenText.has(key);
      seenText.add(key);
      const pri = unit === 'lesson' || unit === 'card' ? 1 : unit === 'lantern' ? 2 : unit === 'callout' ? (fresh ? 3 : 7) : unit === 'ring' ? 4 : 8;
      want(at(r.t), fresh ? pri : pri + 3);
    }
  }
  // One every `every` s between, then the results.
  for (let t = every; frames.length && t < frameT(frames[frames.length - 1]); t += every) want(at(t), 9);
  const chosen = [...picks.entries()].sort((a, b) => a[1] - b[1] || frameT(a[0]) - frameT(b[0])).slice(0, perRun).map((x) => x[0]);
  chosen.sort((a, b) => frameT(a) - frameT(b));
  const tail = (R.frames || []).filter((f) => /results-2\.0s|results-4\.5s|details/.test(f));
  const names = chosen.map((f) => copy(f, n, `${frameT(f).toFixed(1).padStart(5, '0')}s`));
  for (const f of tail) names.push(copy(f, n, f.replace(/^r\d+-/, '').replace(/\.jpg$/, '')));
  if (R.resultsWords) words.push('', `Results screen: ${R.resultsWords}`);
  if (R.detailsWords) words.push('', `Details: ${R.detailsWords}`);
  // (clear3: the rest of Details, scrolled as a player scrolls it.)
  if (R.detailsWords2) words.push('', `Details, scrolled down: ${R.detailsWords2}`);
  if (R.next) words.push('', `(Pressed: ${R.next})`);
  words.push('', `Frames of run ${n}: ${names.join(', ')}`, '');
}
fs.writeFileSync(path.join(outDir, 'words.md'), words.join('\n'));
console.log(`${k} frames, words ${words.length} lines -> ${outDir}`);
