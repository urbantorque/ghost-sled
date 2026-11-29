// Round 10, the sketch lane: the first minute. A storyboard of a first ride's first 20 s by second (what the course
// offers, what the race does, what is on screen, what makes it go), from a first Pinecrest ride captured on the dev
// server (the pool's slowest finisher replayed as the player, Clear Skies; shots/r10/sketch/frames/desk-ride-first.json
// holds its rows every quarter second). Then the glyphs, what happens either way, the runs after, and the beats live.
import { BEATS } from '../teach';
import { h, key, LESSONS, padBtn, padStick, prompt, thumb, words, type Input } from '../kit';
import { mountViewer } from '../viewer';

interface Row {
  t: string;
  course: string;
  race: string;
  screen: Array<string | { lesson: string }>;
  goes: string;
  frame?: string;
}

const ROWS: Row[] = [
  { t: '0', course: 'The start gate, crowds both banks, an open fall line. 15 m/s.', race: 'The field level at the gate.', screen: ['The time.', { lesson: 'steer' }], goes: 'Steering past a third of full lock, or 8 s.', frame: 's00' },
  { t: '1', course: 'The same slope, 17 m/s.', race: 'The field spreads.', screen: ['The place joins the time: 3rd of 6. The prompt flashes a check and goes (at 1.2 s).'], goes: '' },
  { t: '2', course: '19 m/s.', race: 'You pass Old Wren at 2.2 s.', screen: ['The place: 2nd, an arrow and 1.', 'Callout: You passed Old Wren.'], goes: '1.5 s.', frame: 's03' },
  { t: '3', course: '22 m/s. A charm gate’s three arches ahead.', race: '2nd of 6.', screen: ['Nothing new. A charm gate says nothing on a first ride.'], goes: '' },
  { t: '4', course: 'The first lights in a line ahead (2 in reach).', race: 'Juno Vale 24 m ahead.', screen: ['Nothing. The lights are marigold: a thing you take.'], goes: '', frame: 's04' },
  { t: '5', course: 'A long straight down to a drop, 26 m/s, 7 lights in reach.', race: 'Juno Vale 22 m ahead.', screen: [{ lesson: 'crouch' }], goes: 'Holding for 0.4 s. Shown up to 6 s, then once more on the next straight.', frame: 's06' },
  { t: '6', course: 'Crouched: the sled tucks and gains about 3 m/s. The first light taken.', race: 'Juno Vale 16 m ahead.', screen: ['The prompt checks and goes. The lantern stays hidden until it is lit.'], goes: '' },
  { t: '7', course: 'The drop is 1.4 s away, 29.5 m/s.', race: 'Juno Vale 11 m ahead.', screen: [{ lesson: 'jump' }, 'From 1 s before the lip, while you hold.'], goes: 'The sled leaving the snow.' },
  { t: '8', course: 'The lip at 8.5 s.', race: 'Juno Vale 7 m ahead: the race pill comes.', screen: ['Release to jump, the race pill.'], goes: '', frame: 's08' },
  { t: '9', course: 'In the air, a 2.7 s flight.', race: 'Juno Vale beside you.', screen: ['Callout: Good jump.', 'No lesson in the air on a first ride.'], goes: '1.5 s.', frame: 's09' },
  { t: '10', course: 'Still flying.', race: 'Juno Vale 8 m ahead.', screen: ['The race pill.'], goes: '' },
  { t: '11', course: 'Lands at 11.2 s, straight onto a kicker: a second flight.', race: 'Juno Vale 8 m ahead.', screen: ['Nothing new: the jump is learned.'], goes: '' },
  { t: '12', course: 'In the air.', race: 'You pass Juno Vale at 12.5 s.', screen: ['The place turns gold-white: 1st.', 'Callout: You took the lead.'], goes: '1.5 s.', frame: 's12' },
  { t: '13', course: 'Lands at 13.5 s. The first lantern is lit.', race: '1st of 6.', screen: ['Nothing: on a first ride the lantern stays off screen. It is taught on run 2, the moment it is first lit.'], goes: '', frame: 's13' },
  { t: '14', course: 'A hard turn into a tree at 14.5 s.', race: '1st of 6.', screen: ['A lit lantern takes the hit, and a callout says so: Your lantern saved you. (This rider’s charm had taken that job, so it fell.)'], goes: '1.5 s.' },
  { t: '15', course: 'A wipeout: thrown, rolling, back on the sled.', race: 'Old Wren and Juno Vale pass.', screen: ['Callout: Wipeout.', 'Then, quieter: 2 falls left.'], goes: '1.5 s each.' },
  { t: '16', course: 'Back up, 15 m/s.', race: '3rd of 6.', screen: ['Callout: 2 riders passed you.'], goes: '1.5 s.' },
  { t: '17', course: 'Building speed again.', race: 'Juno Vale 8 m ahead.', screen: ['The race pill.'], goes: '' },
  { t: '18', course: 'Today an avalanche is rolled on a first ride, 400 m out.', race: '3rd of 6.', screen: ['A first ride rolls no event (for milestone 3). If one is kept: a danger card, Avalanche behind, for 2.5 s.'], goes: '' },
  { t: '19', course: '17 m/s, a straight.', race: 'Juno Vale 4 m ahead.', screen: ['The race pill.'], goes: '' },
  { t: '20', course: 'A small hop at 20.3 s.', race: 'Pip Thistle passes: 4th of 6.', screen: ['Callout: Pip Thistle passed you.'], goes: '1.5 s.' },
];

const INPUTS: Input[] = ['keys', 'touch', 'pad'];

function cell(x: Row['screen'][number], inp: Input): Node {
  if (typeof x === 'string') return h('div', null, x);
  return h('div', null, prompt(x.lesson, inp));
}

function storyboard(host: HTMLElement, inp: Input): void {
  const tbody = h('tbody');
  for (const r of ROWS) {
    const scr = h('td');
    for (const x of r.screen) scr.append(cell(x, inp));
    tbody.append(h('tr', null, h('td', 'num', `${r.t} s`), h('td', null, r.course), h('td', null, r.race), scr, h('td', null, r.goes)));
  }
  const head = h('thead', null, h('tr', null, h('th', null, 'Second'), h('th', null, 'What the course offers'), h('th', null, 'The race'), h('th', null, 'On screen'), h('th', null, 'What makes it go')));
  host.replaceChildren(h('div', 'tbl-wrap', h('table', null, head, tbody)));
}

// The storyboard's prompts follow an input switch of their own.
const sbHost = document.getElementById('storyboard')!;
const sbSeg = document.getElementById('sb-input')!;
let sbInput: Input = 'keys';
for (const i of INPUTS) {
  const b = h('button', 'v-btn', i === 'keys' ? 'Keys' : i === 'touch' ? 'Touch' : 'Pad');
  b.type = 'button';
  b.setAttribute('aria-pressed', String(i === sbInput));
  b.addEventListener('click', () => {
    sbInput = i;
    for (const x of sbSeg.querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b));
    storyboard(sbHost, sbInput);
  });
  sbSeg.append(b);
}
storyboard(sbHost, sbInput);

// The frames of the seconds that have one.
const thumbs = document.getElementById('thumbs')!;
for (const r of ROWS.filter((x) => x.frame)) {
  const img = h('img');
  img.src = new URL(`../frames/desk-${r.frame}.jpg`, import.meta.url).href;
  img.alt = `Second ${r.t} of a first ride: ${r.course}`;
  img.width = 1280;
  img.height = 720;
  img.decoding = 'async';
  thumbs.append(h('figure', null, img, h('figcaption', null, `${r.t} s: ${r.course}`)));
}

// Every lesson's prompt in every input, with its word count (three or fewer).
const glyphs = document.getElementById('glyphs')!;
const gt = h('tbody');
for (const id of Object.keys(LESSONS)) {
  const tr = h('tr', null, h('td', 'num', id));
  for (const i of INPUTS) {
    const p = prompt(id, i);
    tr.append(h('td', null, p, h('span', 'chip', `${words(LESSONS[id].words[i])} ${words(LESSONS[id].words[i]) === 1 ? 'word' : 'words'}`)));
  }
  gt.append(tr);
}
glyphs.append(h('div', 'tbl-wrap', h('table', null, h('thead', null, h('tr', null, h('th', null, 'Lesson'), h('th', null, 'Keys'), h('th', null, 'Touch'), h('th', null, 'Pad'))), gt)));
const parts = document.getElementById('parts')!;
parts.append(
  h('div', 'glyph-row', key('A'), key('D'), key('Space', true), key('E'), key('P'), padBtn('A'), padBtn('X'), padStick(), thumb('drag'), thumb('hold'), thumb('tap'), thumb('lift')),
);

mountViewer(document.getElementById('viewer')!, [
  {
    name: 'A first ride',
    items: ['steer', 'crouch', 'jump', 'good'].map((id) => ({ id, label: BEATS[id].label, says: BEATS[id].says, url: `../screen.html?page=teach&s=${id}` })),
  },
  {
    name: 'The runs after',
    items: ['lantern', 'boost', 'land'].map((id) => ({ id, label: BEATS[id].label, says: BEATS[id].says, url: `../screen.html?page=teach&s=${id}` })),
  },
]);
