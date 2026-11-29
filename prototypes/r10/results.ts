// Round 10, the sketch lane: the results, grown run by run. Round 9's three beats over the scene stand (ART.md 10: how
// you did, the one reward, the one button). What changes is what each beat may name: a first finish names only what a
// first-time player has met (the place, the time, the ghosts passed, the gifts picked up), and its one button is Run
// Again with the obvious next goal as its reason. Systems join the same screen as the player reaches them: the next
// mountain at run 5, the level once its first prize is near, level rewards, the day's goal and the ad at run 50.
import { biomeArt } from '../../src/ui/art';
import type { MountainCard } from '../../src/ui/contract';
import type { IconName } from '../../src/ui/icons';
import { backdrop, form, h, ico, input, nb, ordinal, type Input } from './kit';

export interface ResultsState {
  frame: string;
  run: number;
  place: [number, number];
  time: string;
  /** The one fact under the time, eight words or fewer. */
  fact: string;
  reward: {
    kicker: string;
    title: string;
    art?: MountainCard['biome'];
    glyph?: IconName;
    /** What it is and how to use it, when its name does not say. */
    line?: string;
    /** A count toward a goal the player knows, with its words ("2 of 4 ghosts passed"). */
    bar?: { have: number; need: number; words: string };
    gifts?: number;
    rank?: { n: number; p: number };
  };
  primary: { verb: string; reason: string };
  secondary: Array<{ label: string; icon: IconName; rank: 'secondary' | 'quiet'; gifts?: number; ad?: boolean }>;
  /** Details: the race, and what the run paid as a sum and one line. */
  details?: { race: Array<[string, string, boolean?]>; paid: { gifts: number; xp?: number; line: string } };
}

export const RUNS: Record<string, { label: string; says: string; s: ResultsState }> = {
  first: {
    label: 'A first finish',
    says: 'Run 1. The place, the time, the ghosts passed toward the next mountain, the gifts picked up. One button: Run Again.',
    s: {
      frame: 'res-first',
      run: 1,
      place: [4, 6],
      time: '2:31.4',
      fact: 'Your first finish',
      reward: { kicker: 'Next mountain', title: 'Frostfang Glacier', art: 'glacier', bar: { have: 2, need: 4, words: '2 of 4 ghosts passed' }, gifts: 54 },
      primary: { verb: 'Run Again', reason: '2 more ghosts open Frostfang' },
      secondary: [
        { label: 'Home', icon: 'back', rank: 'quiet' },
        { label: 'Details', icon: 'chevR', rank: 'quiet' },
      ],
      details: {
        race: [
          ['1st', 'Juno Vale'],
          ['2nd', 'Pip Thistle'],
          ['3rd', 'Old Wren'],
          ['4th', 'You', true],
          ['5th', 'vik_rides'],
          ['6th', 'avalanche29'],
        ],
        paid: { gifts: 54, line: 'Gifts buy sleds, hats and scarves in the garage.' },
      },
    },
  },
  fifth: {
    label: 'Run 5',
    says: 'Run 5. A new mountain is the reward, and the button rides it. The garage and the level have arrived.',
    s: {
      frame: 'res-mid5',
      run: 5,
      place: [3, 9],
      time: '2:14.8',
      fact: '1.6 s faster than your best',
      reward: { kicker: 'New mountain', title: 'Frostfang Glacier', art: 'glacier', gifts: 115, rank: { n: 3, p: 0.62 } },
      primary: { verb: 'Ride Frostfang', reason: 'Glass ice and big drops' },
      secondary: [
        { label: 'Garage', icon: 'gift', rank: 'secondary' },
        { label: 'Run Again', icon: 'reset', rank: 'quiet' },
        { label: 'Home', icon: 'back', rank: 'quiet' },
        { label: 'Details', icon: 'chevR', rank: 'quiet' },
      ],
    },
  },
  fiftieth: {
    label: 'Run 50',
    says: 'Run 50. The same screen with what fifty runs have opened: level rewards, the day’s goal, Photo and the ad.',
    s: {
      frame: 'res-mid50',
      run: 50,
      place: [1, 9],
      time: '1:58.2',
      fact: 'A new best, 4.1 s faster',
      reward: { kicker: 'New hour', title: 'Gablefall at Evensong', line: 'Pick it under Ride.', art: 'gablefall', gifts: 77, rank: { n: 25, p: 0.81 } },
      primary: { verb: 'Run Again', reason: 'Today’s goal: 9 perfect landings' },
      secondary: [
        { label: 'Double Gifts', icon: 'video', rank: 'secondary', ad: true },
        { label: 'Photo', icon: 'camera', rank: 'secondary' },
        { label: 'Home', icon: 'back', rank: 'quiet' },
        { label: 'Details', icon: 'chevR', rank: 'quiet' },
      ],
      details: {
        race: [
          ['1st', 'You', true],
          ['2nd', 'Suki Ember'],
          ['3rd', 'Mila Frost'],
          ['4th', 'Nessa Lumen'],
          ['5th', 'Old Wren'],
          ['6th', 'vik_sleds'],
          ['7th', 'Juno Vale'],
          ['8th', 'ana.spins'],
          ['9th', 'cedar34'],
        ],
        paid: { gifts: 77, xp: 401, line: 'Most of it for your new best.' },
      },
    },
  },
};

export function drawResults(root: HTMLElement, s: ResultsState, details: boolean, inp: Input = input()): void {
  const tall = form() === 'tall';
  const scene = h('div', 'scene');
  scene.setAttribute('aria-hidden', 'true');
  backdrop(scene, s.frame);
  const scr = h('main', `res ${tall ? 'is-tall' : 'is-land'}`);
  scr.setAttribute('aria-label', 'Results');

  // Beat one: how you did.
  const [n, o] = ordinal(s.place[0]);
  const head = h(
    'section',
    `res-head${s.place[0] === 1 ? ' is-win' : s.place[0] <= 3 ? ' is-podium' : ''}`,
    h('h1', 'res-place', h('span', 'n', n), h('span', 'o', o), h('span', 'of', `of ${s.place[1]}`)),
    h('div', 'res-tf', h('div', 'res-time', s.time), h('p', 'res-fact', nb(s.fact))),
  );
  scr.append(head);

  // Beat two: the one reward, then beat three: the one button and what else there is.
  const r = s.reward;
  const card = h('section', 'res-card');
  card.setAttribute('aria-label', r.kicker);
  // The mountain's picture, whole (2:1, as art.ts draws it), beside its name.
  const ch = h('div', 'res-ch');
  if (r.art) {
    const art = h('div', 'res-art');
    art.innerHTML = biomeArt(r.art);
    ch.append(art);
  }
  ch.append(h('div', 'res-cw', h('div', 'res-k', r.kicker), h('h2', 'res-t', r.title)));
  card.append(ch);
  if (r.line) card.append(h('p', 'res-l', r.line));
  if (r.bar) {
    const bar = h('div', 'res-bar', h('span', 'res-bar-track', ...Array.from({ length: r.bar.need }, (_, i) => h('i', i < r.bar!.have ? 'on' : ''))), h('span', 'res-bar-w', r.bar.words));
    card.append(bar);
  }
  const foot = h('div', 'res-foot');
  if (r.rank) {
    const t = h('span', 'res-rank-track', h('i'));
    t.style.setProperty('--p', `${Math.round(r.rank.p * 100)}%`);
    foot.append(h('span', 'res-rank', `Level ${r.rank.n}`, t));
  }
  if (r.gifts) foot.append(h('span', 'res-gifts', ico('gift'), `+${r.gifts} gifts`));
  if (foot.childElementCount) card.append(foot);

  const primary = h('button', 'res-primary', h('span', 'v', ico('play'), s.primary.verb), h('span', 'why', nb(s.primary.reason)));
  primary.type = 'button';
  if (inp === 'keys') primary.append(h('kbd', 'k-key', 'Space'));
  if (inp === 'pad') primary.append(h('span', 'k-pad', 'A'));
  const row = h('div', 'res-row');
  for (const b of s.secondary) {
    const btn = h('button', `res-b is-${b.rank}`, ico(b.icon), b.label);
    btn.type = 'button';
    // An ad says it is one; a gift figure keeps its glyph and its word (ART.md 10).
    if (b.ad) btn.append(h('span', 'res-ad', 'Ad'));
    if (b.gifts) btn.append(h('span', 'res-gifts', ico('gift'), `${b.gifts} gifts`));
    row.append(btn);
  }
  const col = h('div', 'res-col', card, primary, row);
  scr.append(col);

  const kids: HTMLElement[] = [scene, scr];
  if (details && s.details) kids.push(detailsSheet(s));
  root.replaceChildren(...kids);
  // Details takes the column out of sight, so the sheet's ink never shows another screen's words (ART.md 10).
  if (details) {
    col.setAttribute('inert', '');
    col.style.visibility = 'hidden';
  }
}

function detailsSheet(s: ResultsState): HTMLElement {
  const d = s.details!;
  const sheet = h('aside', `res-sheet${form() === 'tall' ? ' is-tall' : ''}`);
  sheet.setAttribute('aria-label', 'Details');
  const back = h('button', 'res-b is-quiet', ico('back'), 'Back');
  back.type = 'button';
  sheet.append(h('div', 'res-sheet-h', h('h2', null, 'Details'), back));
  const race = h('ol', 'res-race');
  for (const [p, name, you] of d.race) race.append(h('li', you ? 'is-you' : '', h('span', 'p', p), h('span', 'nm', name)));
  sheet.append(h('h3', null, 'The race'), race);
  const paid = h('div', 'res-paid', h('span', 'res-gifts big', ico('gift'), `+${d.paid.gifts} gifts`));
  if (d.paid.xp) paid.append(h('span', 'xp', `+${d.paid.xp} XP`));
  sheet.append(h('h3', null, 'What it paid'), paid, h('p', 'res-paid-l', d.paid.line));
  if (s.run >= 50) {
    const keep = h('div', 'res-row');
    for (const [l, i] of [
      ['Watch Your Run', 'play'],
      ['Save Clip', 'clip'],
      ['Challenge a Friend', 'link'],
    ] as Array<[string, IconName]>) {
      const b = h('button', 'res-b is-secondary', ico(i), l);
      b.type = 'button';
      keep.append(b);
    }
    sheet.append(h('h3', null, 'Keep this run'), keep);
  }
  return sheet;
}
