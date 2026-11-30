// Round 11, teach0: a stills capture (r11-teach-capture.js with `stills`) made into the prototypes' inputs.
//   node scripts/playtest/r11-teach-stills.mjs <stills capture dir> <form> [runs=3]
// - Copies each still's canvas-only frame and its UI's DOM and state into prototypes/r11/stills/<form>-<tag>.{jpg,json}.
// - Writes prototypes/r11/lists/<form>-map.json: the teaching map's storyboard, one entry a still in order, each with
//   the stage's query that draws that moment as the map has it (notes/r11-teach0.md 7), and its run and time.
// - Writes prototypes/r11/lists/<form>-today.json: the same stills as the game drew them (the stage's "today").
// The map's rules here are the notes' section 7, moment by moment; each entry's `why` says which rule made it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [, , capDir, form, runsArg] = process.argv;
const maxRuns = Number(runsArg ?? 3);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let cap = JSON.parse(fs.readFileSync(path.join(capDir, `${form}.json`), 'utf8').trim());
if (typeof cap === 'string') cap = JSON.parse(cap);
const stillDir = path.join(root, 'prototypes/r11/stills');
const listDir = path.join(root, 'prototypes/r11/lists');
fs.mkdirSync(stillDir, { recursive: true });
fs.mkdirSync(listDir, { recursive: true });

const dom = cap.stillDom || {};
const tags = Object.keys(dom).filter((t) => {
  const m = /^s-r(\d+)-/.exec(t);
  return m && Number(m[1]) <= maxRuns;
});
// s-r<run>-<t>s-<kind>
const parse = (t) => {
  const m = /^s-r(\d+)-(\d+\.\d)s-(.+)$/.exec(t);
  return m ? { run: Number(m[1]), t: Number(m[2]), kind: m[3] } : null;
};
const all = tags.map((t) => ({ tag: t, ...parse(t), st: dom[t] })).filter((x) => x.run).sort((a, b) => a.run - b.run || a.t - b.t);

const map = [];
const today = [];
let litSeen = false;
let taught = false;
let wardSeen = false;
let bankSeen = false;
const gateRunSeen = new Set();
const textOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
for (const x of all) {
  const name = `${form}-${x.tag}`;
  fs.copyFileSync(path.join(capDir, form, `${x.tag}-bare.jpg`), path.join(stillDir, `${name}.jpg`));
  fs.writeFileSync(path.join(stillDir, `${name}.json`), JSON.stringify(x.st));
  const s = x.st.state || {};
  const q = new URLSearchParams({ s: name, v: 'map' });
  const why = [];
  const lan = s.lantern ?? 0;
  // The lantern is on the HUD from the first light (run 1 too).
  // (Motes fly only into a lantern with room: a full one is drawn ready, its cells lit.)
  let lanState = lan >= 300 ? 'ready' : lan > 0 || x.run > 1 ? 'fill' : 'off';
  // (Round 2: on run 1 the lantern waits for the three lessons, here their first 8 s, unless a cell lights first: a blind
  // critic picked today's frame twice where the lantern arrived beside "Hold to crouch".)
  if (x.run === 1 && x.t < 8 && lan < 100) lanState = 'off';
  const ui = x.st.html || '';
  const callout = (/<div class="gs-callouts"[^>]*>([\s\S]*?)<\/div><\/div><\/div>/.exec(ui) || [])[1] || '';
  const calloutText = textOf(callout).trim();
  if (/^lit(\d)$/.test(x.kind)) {
    lanState = 'lit';
    if (!litSeen) {
      q.set('card', 'lit');
      why.push('the first lit cell: its card names the lights');
      litSeen = true;
    }
  }
  if (x.kind === 'preboost') {
    lanState = 'ready';
    q.set('tip', 'boost');
    q.set('lesson', 'none');
    why.push('the boost tip at the lantern, the first quiet lit moment');
  }
  if (x.kind === 'boost') {
    lanState = 'boost';
    taught = true;
    why.push('a boost: the cell burns down and streaks to the sled');
  }
  if (x.kind === 'ward' || x.kind === 'savedline') {
    if (x.kind === 'savedline' && wardSeen) continue;
    lanState = 'ward';
    q.set('cells', String(Math.max(0, lan)));
    if (!wardSeen) {
      q.set('card', 'ward');
      q.set('callout', 'none');
      why.push('the first ward: its card, the crack, the arc and the ring');
    } else {
      q.set('callout', 'Your lantern saved you');
      why.push('a ward: its line always shows');
    }
    wardSeen = true;
  }
  if (x.kind === 'combo') {
    // (One flight at a time: the move's charge from the chip, not a light's from the rider too.)
    if (lanState === 'fill') lanState = 'ready';
    q.set('combo', 'charge');
    const sent = s.combo ? Math.min(1, (s.combo.chain * 6) / 100) : 0.3;
    q.set('sent', sent.toFixed(2));
    why.push("the combo's moves send their charge to the lantern");
  }
  if (x.kind === 'bank' && !bankSeen && x.run >= 1) {
    const m = /Combo\s*\+?\s*([\d,]+)/.exec(calloutText);
    if (m) {
      q.set('card', 'combo');
      q.set('cardTitle', `Combo +${m[1]}`);
      q.set('callout', 'none');
      why.push('the first combo paid: its card');
      bankSeen = true;
    }
  }
  // (The arches on screen: two or more of a gate's arch tops in view and under the sky's top band. On a mountain's
  // first ride its opening view can cover the first gate, and the tip waits for arches a player can see.)
  const archesSeen = (s.gates || []).some((g) => g.ahead > 0 && g.lanes.filter((l) => l[2] && l[2].in && l[2].x >= 0 && l[2].x <= x.st.vw && l[2].y >= x.st.vh * 0.12 && l[2].y <= x.st.vh).length >= 2);
  if (/^arches\d$/.test(x.kind) && x.run >= 2 && archesSeen) {
    q.set('arches', '1');
    if (/Ride through a charm/.test(calloutText)) q.set('callout', 'none');
    if (!gateRunSeen.has('first')) {
      q.set('tip', 'gate');
      q.set('lesson', 'none');
      gateRunSeen.add('first');
      why.push('the first gate of run 2: the tip and the arches\' tags');
    } else why.push('a gate: the arches\' tags, no offers line');
  }
  if (x.kind === 'gates') {
    q.set('callout', 'none');
    q.set('arches', '1');
    why.push('the offers line goes; the tags say each charm');
  }
  if (x.kind === 'litcard' && x.run >= 2) {
    q.set('card', 'none');
    why.push("today's run 2 lantern card is run 1's in the map");
  }
  if (x.kind === 'boosttip') {
    q.set('lesson', 'none');
    if (taught) why.push('the boost was taught on run 1 in the map');
    else {
      // (Not done on run 1: the tip comes again at the next quiet lit moment, under the lantern as the map has it.)
      q.set('tip', 'boost');
      lanState = 'ready';
      why.push('the boost tip again, under the lantern');
    }
  }
  if (lanState !== 'off') q.set('lan', lanState);
  else q.set('lan', 'off');
  if (taught || x.run >= 2) q.set('taught', '1');
  map.push({ name: `map-${name}`, q: q.toString(), run: x.run, t: x.t, kind: x.kind, why: why.join('; ') || 'the lantern on the HUD' });
  today.push({ name: `today-${name}`, q: new URLSearchParams({ s: name }).toString(), run: x.run, t: x.t, kind: x.kind });
}
fs.writeFileSync(path.join(listDir, `${form}-map.json`), JSON.stringify(map, null, 1));
fs.writeFileSync(path.join(listDir, `${form}-today.json`), JSON.stringify(today, null, 1));
// (One list for the shots: every moment as the map draws it and as today drew it.)
fs.writeFileSync(path.join(listDir, `${form}-all.json`), JSON.stringify([...map, ...today], null, 1));
console.log(`${all.length} stills of ${form} (runs 1 to ${maxRuns}); map and today lists written`);
for (const m of map) console.log(`r${m.run} ${m.t.toFixed(1)} ${m.kind}: ${m.why} | ${m.q}`);
