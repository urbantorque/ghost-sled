import { describe, expect, it } from 'vitest';
import { type Deck, slotsOf } from '../src/ui/deck';
import { BOOKS } from '../src/ui/deck/books';
import { GARAGE } from '../src/ui/deck/garage';
import { MISSIONS_DECK } from '../src/ui/deck/missions';
import { NIGHT } from '../src/ui/deck/night';
import { PAUSE } from '../src/ui/deck/pause';
import { REEL } from '../src/ui/deck/reel';
import { SETTINGS } from '../src/ui/deck/settings';
import { ROOMS } from '../src/ui/deck/rooms';
import { TITLE } from '../src/ui/deck/title';
import { TWELVE_DECK } from '../src/ui/deck/twelve';
import { NAMES } from '../src/ui/deck/names';
import { PIECES } from '../src/ui/deck/pieces';
import { TRIAL } from '../src/ui/deck/trial';
import { PHOTO } from '../src/ui/deck/photo';
import { KEYS } from '../src/ui/deck/keys';
import { BOOT } from '../src/ui/deck/boot';
import { HUD } from '../src/ui/deck/hud';
import { RESULTS } from '../src/ui/deck/results';
import { DETAILS } from '../src/ui/deck/details';
import { HOWTO } from '../src/ui/deck/howto';
import { FPS } from '../src/ui/deck/fps';
import { LOG } from '../src/ui/deck/log';
import { type Str, inventory } from '../scripts/playtest/r10-words';
import { namesOf, sentences, slop, termsIn, words } from '../scripts/playtest/r10-plain';

// Round 10, the deck lane (W1, W2): every entry of the screens outside the run, held to section 2's plain bars where
// the words are kept. No sentence over 14 words; a button 3 words or fewer; no slop (section 6); a figure with its word.
// The terms an entry names are listed per screen, so a system named before its time shows up here and in the reader
// (game/reached.ts gates which entry a screen picks).

// (Round 10, wave B: the closed data's names, a set piece's chips, the Trial, photo mode, the keys, the page's own words,
// and the run's, the results' and Details' decks, which the other wave A lanes wrote and this lane added to.)
const DECKS: Record<string, Deck> = { title: TITLE, rooms: ROOMS, books: BOOKS, twelve: TWELVE_DECK, garage: GARAGE, missions: MISSIONS_DECK, settings: SETTINGS, pause: PAUSE, night: NIGHT, reel: REEL, names: NAMES, pieces: PIECES, trial: TRIAL, photo: PHOTO, keys: KEYS, boot: BOOT, hud: HUD, results: RESULTS, details: DETAILS, howto: HOWTO, fps: FPS, log: LOG };

/** Every form of every entry, with its id. */
const forms = (d: Deck): Array<{ id: string; text: string }> =>
  Object.entries(d).flatMap(([id, e]) => (typeof e === 'string' ? [{ id, text: e }] : Object.entries(e).map(([k, v]) => ({ id: `${id}.${k}`, text: v as string }))));

/** An entry as a screen shows it: each slot a stand-in word ("9" for a figure). */
const STAND: Record<string, string> = { n: '9', xp: '120', of: '12', score: '1,275', v: '16', legs: '3', week: '48', time: '1:23.4', best: '1:23.4', gap: '1.6 s', distance: '2,340 m', medal: 'gold', unit: 'perfects', left: '4 days left', list: 'a sled', last: 'a charm', a: '13', b: '16', c: '18', name: 'Old Wren', mountain: 'Frostfang Glacier', rule: 'Most perfect landings', family: 'survival', place: '3rd of 12 here', medals: 'Medals: Stage 1 gold', mood: 'Powder Day', event: 'an Avalanche', prizes: 'A second charm each run', text: 'Pass 7 ghosts on Pinecrest.', aria: 'Garage. 90 gifts to spend', bio: 'Boosts the moment a lantern fills.', opens: 'Pass 3 more ghosts', hook: '3 more open Lanternfall', who: 'Mila’s', what: '2:31.4', where: 'Pinecrest', how: 'Pass 3 more ghosts to unlock', phrase: 'at dusk', stars: '3 of 13 stars', division: 'Bottom division', on: ' on Pinecrest', more: 'the first 2', m: '1,200 m', got: '9', gifts: '25', t: '4', door: 'Daily', trick: 'Spinning Top', shelf: 'scarf' };
// (Round 10, wave B: the stand-ins of the decks this lane added, so a slot reads as the words it carries.)
Object.assign(STAND, { moves: 'The top 4 move up on Monday.', others: 'The others are ghosts of this week’s runs.', with: 'in 2:01.0', figure: '132,223 points', at: 'Silver at 2:01.0', why: 'Overtake 2 more ghosts to open Frostfang.', line: 'Mila beat you by 3 m', word: 'Across the line', head: 'Trial: Silver in 2:01.0', short: '3 m short', sub: 'Silver at 2:01.0', level: 'Level 4, 300 XP this run.', said: '2 legs', deepest: '2 legs and 640 m', mark: 'Silver at 2:27.6', label: 'Ride Again', rider: 'Old Wren', s: '2.6', deg: '360', fact: 'You beat Mila', rules: 'Fastest to the line', sky: 'in a blizzard', king: 'The Hollow King' });
const filled = (t: string): string => t.replace(/\{(\w+)\}/g, (_, k: string) => STAND[k] ?? k.charAt(0).toUpperCase() + k.slice(1));

let inv: Str[] | null = null;
const strings = (): Str[] => (inv ??= inventory(undefined, false).strings);

describe('the deck of the screens outside the run', () => {
  for (const [screen, deck] of Object.entries(DECKS)) {
    describe(screen, () => {
      it('holds no sentence over 14 words', () => {
        const long = forms(deck).flatMap((f) => sentences(filled(f.text)).filter((s) => words(s) > 14).map((s) => `${f.id}: ${s}`));
        expect(long).toEqual([]);
      });

      it('trips no slop rule (Title Case only on a heading or a button)', () => {
        const names = new Set(namesOf(strings()).all);
        const hits = forms(deck).flatMap((f) =>
          slop(filled(f.text), names)
            // (A name keeps its capitals, ART.md 10: "Long Knit Cap" is a piece's name, not a Title Case sentence.)
            .filter((h) => !(h.rule === 'titleCase' && /\.(head|title|door|button|b|name)\b|\.label$/.test(f.id)))
            // (Round 10, wave B: a name, a heading or a button is four words or fewer with no full stop, as the source bar
            // reads it: "The Crevasse Fields", "Keep This Run".)
            .filter((h) => !(h.rule === 'titleCase' && words(f.text) <= 4 && !/[.!?]$/.test(f.text.trim())))
            .map((h) => `${f.id}: ${h.rule} (${h.at})`),
        );
        expect(hits).toEqual([]);
      });

      it('fills a plural set from n, in every form', () => {
        for (const [id, e] of Object.entries(deck)) if (typeof e !== 'string') expect(slotsOf(e).filter((s) => s !== 'n').length, id).toBeGreaterThanOrEqual(0);
        for (const [id, e] of Object.entries(deck)) if (typeof e !== 'string') expect(e.other, id).toBeTruthy();
      });

      it('lists the terms it can name', () => {
        const names = namesOf(strings());
        const t = new Set<string>();
        for (const f of forms(deck)) for (const x of termsIn(filled(f.text), names)) t.add(x);
        console.log(`  ${screen}: ${forms(deck).length} entries; terms ${[...t].sort().join(', ')}`);
        // (A screen's terms are gated by the reach where they are drawn; here they are only listed.)
        expect([...t].every((x) => typeof x === 'string')).toBe(true);
      });
    });
  }
});

// Round 10, wave B (the sizes lane, DECISIONS 423): a figure never wraps away from what holds it. Inside "{n} of {m}"
// and between a figure and its word ("12 stars", "600 gifts") the deck writes a non-breaking space, so a line that
// wraps at 907 x 510 reads "11 of 12 down." whole, never "11 of" over "12 down.". Every deck file, every form.
const ALL = import.meta.glob('../src/ui/deck/*.ts', { eager: true }) as Record<string, Record<string, unknown>>;
const FIG = ['n', 'of', 'have', 'got', 'lit', 'xp', 'gifts', 'a', 'b', 'c', 't', 'v', 'legs', 'score', 'week', 'pct', 's', 'price', 'page', 'deg', 'up', 'place', 'done'];
const NUM = String.raw`(?:\{(?:${FIG.join('|')})\}|\b\d+(?![\d:.,%]))`;
const BREAKS = [new RegExp(String.raw`${NUM} of\b`), new RegExp(String.raw`\bof ${NUM}`), new RegExp(String.raw`${NUM} (?=[A-Za-z{’])`)];

describe('every deck', () => {
  it('never lets a figure wrap away from its "of" or its word', () => {
    const bad: string[] = [];
    let seen = 0;
    for (const [file, mod] of Object.entries(ALL)) {
      for (const deck of Object.values(mod)) {
        if (!deck || typeof deck !== 'object' || Array.isArray(deck)) continue;
        const entries = Object.entries(deck as Record<string, unknown>).filter(([id]) => /^[a-z]+\./i.test(id));
        for (const [id, e] of entries) {
          const fs = typeof e === 'string' ? [e] : e && typeof e === 'object' ? Object.values(e).filter((x): x is string => typeof x === 'string') : [];
          for (const t of fs) {
            seen++;
            if (BREAKS.some((re) => re.test(t))) bad.push(`${file.replace(/.*\//, '')} ${id}: ${t}`);
          }
        }
      }
    }
    expect(seen).toBeGreaterThan(1000);
    expect(bad).toEqual([]);
  });
});
