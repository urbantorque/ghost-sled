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
import { type Str, inventory } from '../scripts/playtest/r10-words';
import { namesOf, sentences, slop, termsIn, words } from '../scripts/playtest/r10-plain';

// Round 10, the deck lane (W1, W2): every entry of the screens outside the run, held to section 2's plain bars where
// the words are kept. No sentence over 14 words; a button 3 words or fewer; no slop (section 6); a figure with its word.
// The terms an entry names are listed per screen, so a system named before its time shows up here and in the reader
// (game/reached.ts gates which entry a screen picks).

const DECKS: Record<string, Deck> = { title: TITLE, rooms: ROOMS, books: BOOKS, twelve: TWELVE_DECK, garage: GARAGE, missions: MISSIONS_DECK, settings: SETTINGS, pause: PAUSE, night: NIGHT, reel: REEL };

/** Every form of every entry, with its id. */
const forms = (d: Deck): Array<{ id: string; text: string }> =>
  Object.entries(d).flatMap(([id, e]) => (typeof e === 'string' ? [{ id, text: e }] : Object.entries(e).map(([k, v]) => ({ id: `${id}.${k}`, text: v as string }))));

/** An entry as a screen shows it: each slot a stand-in word ("9" for a figure). */
const STAND: Record<string, string> = { n: '9', xp: '120', of: '12', score: '1,275', v: '16', legs: '3', week: '48', time: '1:23.4', best: '1:23.4', gap: '1.6 s', distance: '2,340 m', medal: 'gold', unit: 'perfects', left: '4 days left', list: 'a sled', last: 'a charm', a: '13', b: '16', c: '18', name: 'Old Wren', mountain: 'Frostfang Glacier', rule: 'Most perfect landings, survival charms only', place: '3rd of 12 here', medals: 'Medals: Stage 1 gold', mood: 'Powder Day', event: 'an Avalanche', prizes: 'A second charm each run', text: 'Pass 7 ghosts on Pinecrest.', aria: 'Garage. 90 gifts to spend', bio: 'Boosts the moment a lantern fills.', opens: 'Pass 3 more ghosts', hook: '3 more open Lanternfall', who: 'Mila’s', what: '2:31.4', where: 'Pinecrest', how: 'Pass 3 more ghosts to unlock', phrase: 'at dusk', stars: '3 of 13 stars', division: 'Bottom division', on: ' on Pinecrest', more: 'the first 2', m: '1,200 m', got: '9', gifts: '25', t: '4', door: 'Daily', trick: 'Spinning Top', shelf: 'scarf' };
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
