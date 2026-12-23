import { describe, expect, it } from 'vitest';
import { type Str, inventory, readsAsWords, wordCount } from '../scripts/playtest/r10-words';
import { buttonsLongInSource, hudLongInSource, longInSource, namesOf, sentences, shown, slop, slopInSource, TERM_BAR, termsIn, words } from '../scripts/playtest/r10-plain';
import { xpNamed } from '../src/game/reached';

// Round 10, the words lane (W0): section 2's "Plain" bars that can be read from the source, and the detectors that read
// them, held to known cases. The detectors pass. The bars fail today and are written as `it.fails`, so the suite stays
// green while they fail; each prints today's figure. Milestone 2 (W1, W2) turns them over: when one passes, `it.fails`
// fails, and it becomes a plain `it`. The bars over the screens a player sees (the deck's share of what renders, the
// word list's count, buttons as rendered) are scripts/playtest/r10-plain.ts over the captures.
//
// "One copy deck" is held here at the source: every string a player can read lives in the deck module, and no other
// file holds one. Today there is no deck; the copy files (momentcopy, reelcopy, hint, charmcopy, hints, words) stand
// in for it. Why at the source and not over the harness: vitest has no DOM here (no jsdom in node_modules, and milestone
// 0 adds no dependency), ui-harness.html renders the harness's fake models rather than the game's, and r10-plain.ts
// already reads what the game renders at every save stage. W1 points DECK at its module.

let inv: Str[] | null = null;
const strings = (): Str[] => (inv ??= inventory(undefined, false).strings);

describe('the detectors', () => {
  it('count words as tokens with a letter or a digit, a figure one word', () => {
    expect(words('+1,275 unless you fall')).toBe(4);
    expect(words('Stage 1 of 3')).toBe(4);
    expect(wordCount('Land {n(t)} perfect landings')).toBe(4);
  });

  it('cut sentences at full stops, never at a figure\'s point', () => {
    expect(sentences('You took 48.4 s from Old Wren in Stage 2. Ride again.')).toEqual(['You took 48.4 s from Old Wren in Stage 2.', 'Ride again.']);
    expect(sentences('1st of 9. First down the mountain, 0:29.1.')).toHaveLength(2);
  });

  it('read words as words and code as code', () => {
    expect(readsAsWords("Owl's Breath")).toBe(true);
    expect(readsAsWords('Garage')).toBe(true);
    expect(readsAsWords('{metres} down')).toBe(true);
    expect(readsAsWords('gs9-b gs9-b-primary')).toBe(false);
    expect(readsAsWords('ArrowLeft')).toBe(false);
    expect(readsAsWords('mirror:{id}')).toBe(false);
    expect(readsAsWords('varying vec2 vUv; void main() {}')).toBe(false);
  });

  it('find each slop rule on its example, and pass a plain line', () => {
    const rules = (t: string): string[] => slop(t).map((h) => h.rule);
    expect(rules('Lights a lantern, spends it. Lights another. Spends it.')).toContain('fragments');
    expect(rules('Pinecrest born. Rides it slow, rides it all.')).toContain('fragments');
    expect(rules('Pine forest, soft powder, snowmen')).toContain('triplet');
    expect(rules('A sled, not a toy.')).toContain('notXbutY');
    expect(rules("the run's reel's best shot")).toContain('possessives');
    expect(rules('A red diamond and scrolls inlaid on the crest, and red down the runners, that burn with your scarf in the flow')).toEqual(expect.arrayContaining(['commaChain', 'metaphor']));
    expect(rules('A whisker to find')).toContain('metaphor');
    expect(rules('Ride again — now')).toContain('emDash');
    expect(rules('Keep up!')).toContain('exclaim');
    expect(rules('Watch Your Run Now')).toContain('titleCase');
    expect(rules('Ride through 4 spirit gates (II)')).toContain('numeral');
    for (const plain of ['Pass 2 more ghosts to open Frostfang.', '2 to finish. Each pays gifts.', "It's yours.", 'Ride Again']) expect(rules(plain)).toEqual([]);
  });

  it('name a term once, by its system, and never inside a name', () => {
    const names = namesOf(strings());
    expect([...termsIn("Owl's Breath: near misses", names)]).toContain('charm');
    expect([...termsIn('Lantern Row', names)]).toEqual(['lanternRow']);
    expect([...termsIn('Mirror Lake', names)]).not.toContain('mirror');
    expect([...termsIn('avalanche29', names)]).toEqual([]);
    expect([...termsIn('Reached Rider Rank 1', names)]).toContain('riderRank');
    expect([...termsIn('Keeps your flame lit', names)]).toContain('flame');
  });

  // Round 11 (teach1, DECISIONS 435): the word list's bar is thirteen. "Combo" counts (it has been on the HUD from run 1
  // since round 10) and so does the lamplit line (the round's new mechanic, from run 6); XP waits until run 11, as the
  // later systems do (game/reached.ts XP_RUN). One term more than round 10's twelve is the honest cost of the line.
  it('hold the word list at thirteen terms: combo and the lamplit line counted, and XP never said', () => {
    expect(TERM_BAR).toBe(13);
    const names = namesOf(strings());
    expect([...termsIn('Combo +4,296', names)]).toContain('combo');
    expect([...termsIn('The lamplit line', names)]).toContain('lamplitLine');
    // (DECISIONS 512: medals are the one ladder, so no screen says XP or a level.)
    for (const run of [1, 10, 11, 60, 500]) expect(xpNamed(run), `run ${run}`).toBe(false);
  });

  it('list every kind of string a player reads, and nothing that is code', () => {
    const s = strings();
    const has = (t: string): boolean => s.some((x) => x.text === t);
    // A copy file's record keyed by ids, a template, a string built with `+`, a numeral added to a line, an aria label.
    // (Round 10: the lessons' record is the hint deck's now; "Dash: spend a lantern, or keep it as a ward" is gone.)
    expect(has('Release to jump')).toBe(true);
    // (Round 10: the missions' words moved into the deck, so a template with a figure and a string built with + are
    // found by their kind; the deck's own entries are words.)
    expect(s.some((x) => x.kind === 'template' && x.figures)).toBe(true);
    expect(s.some((x) => x.kind === 'concat')).toBe(true);
    expect(has('Land {n}\u00a0jumps perfectly')).toBe(true);
    // (Round 10, wave B: rank.ts's "{n} behind you" is the Details deck's now.)
    expect(s.some((x) => /behind you$/.test(x.text) && x.file === 'src/ui/deck/details.ts')).toBe(true);
    expect(s.some((x) => x.why.includes('aria'))).toBe(true);
    // No shader, class list, key name or cache key.
    expect(s.some((x) => /void main|gs9-b |^ArrowLeft$|^mirror:/.test(x.text))).toBe(false);
  });
});

describe('the plain bars on the source', () => {
  // (Round 10, wave B, the deck2 lane: met. The deck is src/ui/deck/ alone; the old copy files hold no words now. The
  // closed data keeps its words and shows none (tests/decknames.test.ts holds that no reader outside the deck's mapper
  // reads one), so `shown` leaves them out, with the frozen lists r10-held.ts names.)
  it('one copy deck: every string a player reads lives in the deck', () => {
    const s = shown(strings());
    const out = s.filter((x) => !x.file.startsWith('src/ui/deck/'));
    console.log(`  ${out.length} of ${s.length} player strings live outside the deck (${((100 * (s.length - out.length)) / s.length).toFixed(1)}% in it)`);
    expect(out.map((x) => `${x.id} ${x.text}`)).toEqual([]);
  });

  // (Round 10, wave B: met, with the deck's words.)
  it('short lines: no sentence over 14 words', () => {
    const l = longInSource(strings());
    console.log(`  ${l.length} sentences over 14 words (the longest ${Math.max(...l.map((x) => x.words))}: ${l.sort((a, b) => b.words - a.words)[0]?.id})`);
    expect(l).toEqual([]);
  });

  // (Round 10, wave B: met, with the deck's words.)
  it('short lines: HUD callouts, hints and cards 4 words or fewer', () => {
    const l = hudLongInSource(strings());
    console.log(`  ${l.length} HUD strings over 4 words (e.g. "${l[0]?.text}")`);
    expect(l).toEqual([]);
  });

  // (Round 10: met at the first lane's merge, every lane's words together.)
  it('short lines: buttons 3 words or fewer', () => {
    const l = buttonsLongInSource(strings());
    console.log(`  ${l.length} button labels over 3 words in the source (${l.map((x) => `"${x.text}"`).join(', ')}); the title's and the results' primaries are built from parts, read in r10-plain.ts`);
    expect(l).toEqual([]);
  });

  // (Round 10, the deck lane: met. The missions say their bigger figure at a harder tier, never a numeral.)
  it('every number with its word: no tier numeral', () => {
    const n = slopInSource(strings()).numeral ?? [];
    console.log(`  ${n.length} tier numerals (${n.map((x) => x.id).join(', ')})`);
    expect(n).toEqual([]);
  });

  // (Round 10, wave B: met. Title Case is a heading's, a button's or a name's, four words or fewer: slopInSource.)
  it('no slop: section 6 has no hits', () => {
    const s = slopInSource(strings());
    const figs = Object.entries(s).map(([k, v]) => `${k} ${v.length}`).join(', ');
    console.log(`  slop in the source: ${figs}`);
    expect(Object.values(s).flat()).toEqual([]);
  });
});
