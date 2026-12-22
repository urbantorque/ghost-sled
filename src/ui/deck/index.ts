// Round 10 (W1): the copy deck. Every word a player reads lives under an id in a file of this folder, one file a screen
// (`hud.ts`, `hint.ts`, `title.ts`, `results.ts`, `rooms.ts`, `garage.ts` and so on), so the words can change, be
// counted and be translated without touching code. Code asks for an id and fills its slots; it never builds a sentence
// from parts. See notes/r10-words.md 8 for the plan and ART.md 10 for the voice.
// (Round 12, the g1 lane: `fps.ts` holds `?fps`'s report card's words, a tester's tool left out of a player's counts;
// `log.ts` holds `?log`'s, the same.)
//
//   // src/ui/deck/results.ts
//   export const RESULTS = {
//     'results.button.again': 'Run Again',
//     'results.goal.ghosts': { one: '1 more ghost opens {mountain}', other: '{n} more ghosts open {mountain}' },
//   } as const satisfies Deck;
//   export const tr = deckOf(RESULTS);
//
//   // in the screen
//   tr('results.goal.ghosts', { n: 2, mountain: 'Frostfang' });   // "2 more ghosts open Frostfang"
//
// Ids are `screen.block.item`. An entry is data: a whole sentence with named slots, or a plural set chosen by `n`
// (Intl.PluralRules, en-GB). A number in a slot is grouped ("1,275"); a time, a distance or a figure with a unit is
// formatted by the caller (`clock()`, `metres()`, `seconds()` in fmt.ts) and passed as a string. A figure and its word
// are joined by a non-breaking space in the entry itself. English only this round: a later language is a second set of
// the same ids. Each screen imports its own file, so a screen's words load with the screen (P2's split).

/** A plural set: the form for `n` is chosen by the language's plural rules; `other` is always there. */
export interface Plural {
  readonly zero?: string;
  readonly one?: string;
  readonly two?: string;
  readonly few?: string;
  readonly many?: string;
  readonly other: string;
}

export type Entry = string | Plural;
export type Deck = Readonly<Record<string, Entry>>;
export type Vars = Readonly<Record<string, string | number>>;

const PR = new Intl.PluralRules('en-GB');
const NF = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });

/** Fills one entry. An unknown slot is left as written, so a missing value shows in a capture instead of vanishing. */
export function fill(entry: Entry, vars?: Vars): string {
  let s: string;
  if (typeof entry === 'string') {
    s = entry;
  } else {
    const n = vars && typeof vars.n === 'number' ? vars.n : 0;
    const form = n === 0 && entry.zero !== undefined ? 'zero' : PR.select(n);
    s = entry[form as keyof Plural] ?? entry.other;
  }
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    if (v === undefined) return all;
    return typeof v === 'number' ? NF.format(v) : v;
  });
}

/** A deck's own lookup, typed to its ids: `const tr = deckOf(RESULTS); tr('results.button.again')`. */
export function deckOf<D extends Deck>(deck: D): (id: keyof D & string, vars?: Vars) => string {
  return (id, vars) => fill(deck[id], vars);
}

/** The slots an entry asks for, for the deck's tests (every slot filled, no slot unused). */
export function slotsOf(entry: Entry): string[] {
  const forms = typeof entry === 'string' ? [entry] : Object.values(entry).filter((x): x is string => typeof x === 'string');
  const out = new Set<string>();
  for (const f of forms) for (const m of f.matchAll(/\{(\w+)\}/g)) out.add(m[1]);
  return [...out];
}
