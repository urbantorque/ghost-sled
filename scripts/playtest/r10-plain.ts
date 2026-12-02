// Round 10, the words lane (W0): section 2's "Plain" bars, with today's figures. The detectors are pure and exported
// (tests/r10plain.test.ts holds them to known cases, and holds the bars that can be read from the source as `it.fails`
// so the suite stays green). This script reads the captures and prints every bar. It always exits 0: the bars fail
// today, and it prints by how much.
//   npx tsx scripts/playtest/r10-plain.ts [--json C:/.../shots/r10/words/plain.json] [--quiet]
// What it reads (the main checkout's shots/, git-ignored):
//   shots/r10/words/raw/<form>-<stage>.json  this lane's captures (r10-words-runs.js): each stage's title, rooms, views,
//                                             garage, settings, pause, a whole ride's HUD, the results and Details;
//   shots/r9/feelui/bars/after/<form>.json   round 9's last capture of the titles, rooms and two results at every stage;
//   shots/r10/review/<form>-screens.json     the round's review (a first visit, a first ride, a first results, mid-50).
// And the source, through r10-words.ts's inventory.
//
// The bars (prompts/round-10-ready-for-crazygames.md section 2, "Plain"):
//   one copy deck   every string on a screen is from one deck, under an id. Today there is no deck: the share is of
//                   rendered lines traced to a copy file (momentcopy, reelcopy, hint, charmcopy, hints, words).
//   the word list   at most TERM_BAR (13) named game terms in a player's first 10 runs (TERMS below, over the mid-1, mid-5 and
//                   mid-20 saves' screens and a fresh save's first run).
//   short lines     no sentence over 14 words; HUD callouts 4 words or fewer; buttons 3 or fewer; every number with
//                   its word.
//   no slop         section 6's list (SLOP below).
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Chunk, bareFigures, readable } from './r9-screenbars';
import { MAIN, type Matcher, type Str, cover, inventory, looksLikeData, matchers, norm, wordCount } from './r10-words';
import { heldString } from './r10-held';

// ---------------------------------------------------------------- sentences and words

/** Words as the bars count them: whitespace tokens with a letter or a digit ("+192", "0:24.7" and "x2" are one each). */
export const words = (s: string): number => s.split(/[\s\u00a0]+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;

/** A line cut into sentences at . ? ! (a figure's point, "0:24.7", "48.4 s", is not an end). */
export function sentences(line: string): string[] {
  return line
    .replace(/\s+/g, ' ')
    .split(/(?<=[.?!])\s+(?=[A-Z0-9“"‘'(])/)
    .map((s) => s.trim())
    .filter((s) => /[A-Za-z]/.test(s));
}

/** A line that is only figures, units and glyphs (the HUD's clock, score and metres). */
export const onlyFigures = (s: string): boolean => !/[A-Za-z]{2,}/.test(s.replace(/\b(m|s|km|m\/s|x|st|nd|rd|th)\b/gi, ''));

// ---------------------------------------------------------------- no slop (section 6)

export interface Hit {
  rule: SlopRule;
  text: string;
  /** The part that tripped it. */
  at: string;
}
export type SlopRule = 'fragments' | 'triplet' | 'notXbutY' | 'possessives' | 'commaChain' | 'metaphor' | 'emDash' | 'exclaim' | 'titleCase' | 'numeral';

/** What each rule catches, and what it cannot. */
export const SLOP: Readonly<Record<SlopRule, { catches: string; cannot: string }>> = {
  fragments: {
    catches: 'poetic fragments: a line of two sentences or more with two of them three words or fewer ("Lights another. Spends it."), or two clauses in a row that open on the same word ("Rides it slow, rides it all")',
    cannot: 'a poetic line that is one whole sentence ("Under the mountain\'s breath"), or a fragment that is a label on its own',
  },
  triplet: {
    catches: 'three short items in a row, each three words or fewer ("Pine forest, soft powder, snowmen"; "a win, a gold and a first run")',
    cannot: 'tell a real list of three things from a list made for rhythm; both are counted',
  },
  notXbutY: {
    catches: '"not X, but Y", "X, not Y", "never X, only Y"',
    cannot: 'the same contrast in other words ("rather than", "instead of")',
  },
  possessives: {
    catches: 'two possessives within two words ("the run\'s reel\'s best shot", "Pinecrest\'s ladder\'s top")',
    cannot: 'a chain of "of" ("the top of the ladder of the mountain")',
  },
  commaChain: {
    catches: 'a sentence over 14 words with two commas or more, or any sentence with three commas or more',
    cannot: 'a long sentence chained with "and" and no commas (the 14-word bar catches that one)',
  },
  metaphor: {
    catches: 'the figures of speech the game uses today where a plain word works (METAPHORS below: a whisker, breath, burns with, turned pages, the week turns, a flame kept lit, an ember held, gutters, goes on alone, the night deepening)',
    cannot: 'a new metaphor not on the list; a critic finds those',
  },
  emDash: { catches: 'an em dash, an en dash or a spaced hyphen', cannot: 'a dash drawn by CSS' },
  exclaim: { catches: 'an exclamation mark', cannot: 'shouting by capitals (the HUD sets some lines in capitals by CSS, which is a style, not a word)' },
  titleCase: {
    catches: 'a line of three words or more with three or more capitalised words that are not names ("Watch Your Run", "Your Flame: 13 Days")',
    cannot: 'tell a heading (Title Case in ART.md 10) from a sentence: headings are counted too, and a capital the CSS adds is not seen',
  },
  numeral: {
    catches: 'a Roman numeral as a tier ("(II)"), and a figure with no word (r9-screenbars bareFigures: "+1", "/212", "Page 5", a lone count)',
    cannot: 'a figure whose word is a picture, or one explained elsewhere on the screen',
  },
};

/** The figures of speech today's copy uses where a plain word works. */
export const METAPHORS: readonly RegExp[] = [/\bwhiskers?\b/i, /\bbreath\b/i, /\bburns? with\b/i, /\bburn bright/i, /\bturned\b(?=[.)]|$)/i, /\bthe week turns\b/i, /\bflame (lit|going|kept)\b|\bkeeps? (your|the) flame\b/i, /\bhold an ember\b|\bthe ember\b/i, /\bgutters?\b/i, /\bgoes on alone|went on alone/i, /\bdeepening\b/i, /\bwhere the lights come from\b/i, /\bthe light is with you\b/i, /\bthe road is alight\b/i];

/** The systems' own names, written in capitals by design (a capital there is a name's, not Title Case). */
const SYSTEM_NAMES = ['Rider Rank', 'The Twelve', 'the Long Night', 'The Long Night', 'Long Night', 'Spirit Album', 'Lantern Row', 'Almanac', 'Daily', 'Cup', 'Trial'];

const SMALL = new Set(['a', 'an', 'the', 'of', 'to', 'in', 'on', 'and', 'or', 'for', 'at', 'by', 'with', 'from', 'is', 'it', 'its', 'your', 'you', 'up', 'as']);
const CONTRACTIONS = /^(it|that|let|there|here|what|who|he|she)['’]s$/i;

/** Every slop rule a line trips. `names` are proper names (a capital there is a name's, not Title Case). */
export function slop(line: string, names: ReadonlySet<string> = new Set()): Hit[] {
  const out: Hit[] = [];
  const t = line.replace(/\s+/g, ' ').trim();
  if (!t) return out;
  const ss = sentences(t);
  // Fragments: two sentences of two words or fewer with no figure ("Lights another. Spends it."), or one beside a
  // clause repeated ("Pinecrest born. Rides it slow, rides it all."). ("2 to finish. Each pays gifts." is terse, not a
  // poem, and passes.)
  const frags = ss.filter((s) => words(s) <= 2 && !/\d/.test(s));
  if (ss.length >= 2 && frags.length >= 2) out.push({ rule: 'fragments', text: t, at: frags.join(' ') });
  else {
    const clauses = t.split(/[,.;:]\s+/).map((c) => c.trim().toLowerCase());
    for (let i = 1; i < clauses.length; i++) {
      const a = clauses[i - 1].split(' ')[0];
      const b = clauses[i].split(' ')[0];
      if (a && a === b && a.length >= 3 && !SMALL.has(a) && /^[a-z]+$/.test(a)) {
        out.push({ rule: 'fragments', text: t, at: `${clauses[i - 1]}, ${clauses[i]}` });
        break;
      }
    }
  }
  for (const s of ss) {
    const body = s.replace(/[.?!]+$/, '');
    // Triplets: the sentence is three short items, or holds "a, b and c" of short items.
    const items = body.split(/,\s*(?:and\s+|or\s+)?|\s+(?:and|or)\s+/).map((x) => x.trim()).filter(Boolean);
    if (items.length === 3 && items.every((x) => words(x) <= 3 && /[A-Za-z]{2}/.test(x)) && /,/.test(body)) out.push({ rule: 'triplet', text: t, at: body });
    else {
      const m = /(?:^|[:;]\s*|\s)((?:[\w’'-]+\s){0,2}[\w’'-]+),\s((?:[\w’'-]+\s){0,2}[\w’'-]+),?\s(?:and|or)\s((?:[\w’'-]+\s){0,2}[\w’'-]+)$/i.exec(body);
      if (m && !/\d/.test(m[0])) out.push({ rule: 'triplet', text: t, at: m[0].trim() });
    }
    if (words(s) > 14 && (s.match(/,/g) ?? []).length >= 2) out.push({ rule: 'commaChain', text: t, at: s });
    else if ((s.match(/,/g) ?? []).length >= 3) out.push({ rule: 'commaChain', text: t, at: s });
  }
  const nx = /\bnot\b[^.!?]{0,60}?,?\s+but\b|,\s*not\s+(?:a|an|the|just|only|on|in)\b|\bnever\b[^.!?]{0,40},\s*(?:always|only)\b/i.exec(t);
  if (nx) out.push({ rule: 'notXbutY', text: t, at: nx[0] });
  const pos = /\b([\w-]+['’]s)\s+(?:[\w-]+\s+)?([\w-]+['’]s)\b/.exec(t);
  if (pos && !CONTRACTIONS.test(pos[1]) && !CONTRACTIONS.test(pos[2])) out.push({ rule: 'possessives', text: t, at: pos[0] });
  // (A name's words are its own: "Owl's Breath" is a charm, not a metaphor.)
  let unnamed = t;
  // (Only a name of two words or six letters and more: "Night" and "Day" are an hour's names and plain words too.)
  for (const n of [...names].sort((a, b) => b.length - a.length)) if ((/\s/.test(n) || n.length >= 6) && unnamed.includes(n)) unnamed = unnamed.split(n).join('Name');
  for (const re of METAPHORS) {
    const m = re.exec(unnamed);
    if (m) {
      out.push({ rule: 'metaphor', text: t, at: m[0] });
      break;
    }
  }
  const d = /[—–]|\s-\s/.exec(t);
  if (d) out.push({ rule: 'emDash', text: t, at: d[0] });
  if (/!/.test(t)) out.push({ rule: 'exclaim', text: t, at: '!' });
  // Title Case: names taken out first (a system's own name too: Rider Rank, The Twelve), then two capitalised words
  // beyond the first that are not small words, and no lower-case word but small ones.
  let un = unnamed;
  for (const n of SYSTEM_NAMES) un = un.split(n).join('Name');
  const ws = un.split(/\s+/).filter((w) => /[A-Za-z]/.test(w));
  if (ws.length >= 3) {
    const caps = ws.slice(1).filter((w) => /^[A-Z][a-z’']/.test(w.replace(/^[“"‘(]/, '')) && !SMALL.has(w.toLowerCase()) && w !== 'Name');
    const lowerReal = ws.slice(1).filter((w) => /^[a-z]/.test(w) && !SMALL.has(w.toLowerCase()));
    if (caps.length >= 2 && lowerReal.length === 0 && /^[A-Z“"‘(]/.test(ws[0])) out.push({ rule: 'titleCase', text: t, at: ws.join(' ') });
  }
  const r = /\((?:I|II|III|IV|V|VI)\)|\s(?:II|III|IV)\b/.exec(t);
  if (r) out.push({ rule: 'numeral', text: t, at: r[0].trim() });
  return out;
}

/** Bare figures in a line (r9-screenbars bareFigures, the line as one box), as numeral hits. */
export function bare(lines: readonly string[]): Hit[] {
  const chunks: Chunk[] = lines.map((t, box) => ({ t, box }));
  return bareFigures(chunks).map((f) => ({ rule: 'numeral' as const, text: f.box, at: `${f.kind}: ${f.text}` }));
}

// ---------------------------------------------------------------- the word list's counter

export interface Term {
  id: string;
  /** How it reads in a table. */
  name: string;
  re: RegExp;
  /** Also named by a name from data (a charm's name says "charm"; a set piece's, a mood's). */
  by?: 'charm' | 'setPiece' | 'mood';
  /** Plain English: listed, never counted toward the bar's 12. */
  plain?: boolean;
}

/** The named game terms a player can meet (the brief's 35, and the ones it missed, marked +). Today's names first; the
 *  word list's proposed names are in the same regex, so the counter reads today's screens and the rewrite's alike. */
/** The word list's bar: named terms a player meets in the first ten runs. Round 10's was 12. Round 11 (DECISIONS 435)
 *  counts "combo" (on the HUD from run 1 since round 10) and the lamplit line (the round's new mechanic, from run 6), and
 *  lets XP wait until run 11 (game/reached.ts XP_RUN): thirteen, the honest cost of one more thing worth meeting. */
export const TERM_BAR = 13;

export const TERMS: readonly Term[] = [
  { id: 'ghosts', name: 'ghosts', re: /\bghosts?\b/i },
  { id: 'riderRank', name: 'Rider Rank (level)', re: /\brider rank\b|\blevel \d|\blevels? up\b/i },
  { id: 'xp', name: 'XP', re: /\bXP\b/ },
  { id: 'gifts', name: 'gifts', re: /\bgifts?\b/i },
  { id: 'flame', name: 'the flame (streak)', re: /\bflame\b|\bstreak\b/i },
  { id: 'ember', name: 'the ember (spare day)', re: /\b(?:an|the|your) ember\b|\bspare days?\b/i },
  { id: 'charm', name: 'charms', re: /\bcharms?\b/i, by: 'charm' },
  { id: 'charmGate', name: 'charm gates', re: /\bcharm gates?\b|\bcharm arch(es)?\b/i },
  { id: 'lantern', name: 'lanterns', re: /\blanterns?\b/i },
  { id: 'flow', name: 'flow', re: /\bflow\b/i },
  { id: 'stake', name: '"at stake"', re: /\bat stake\b/i },
  { id: 'stars', name: 'stars', re: /\bstars?\b/i },
  { id: 'medal', name: 'medals (gold, silver, bronze)', re: /\bmedals?\b|\bgolds?\b|\bsilver\b|\bbronze\b/i },
  { id: 'mastery', name: 'mastery', re: /\bmastery\b/i },
  { id: 'stickers', name: 'stickers', re: /\bstickers?\b/i },
  { id: 'album', name: 'the (Spirit) Album', re: /\balbum\b/i },
  { id: 'almanac', name: 'the Almanac', re: /\balmanac\b/i },
  { id: 'chapter', name: 'chapters', re: /\bchapters?\b|\bthis month\b/i },
  { id: 'contracts', name: 'contracts', re: /\bcontracts?\b/i },
  { id: 'missions', name: 'missions', re: /\bmissions?\b/i },
  { id: 'form', name: 'form', re: /\byour form\b/i },
  { id: 'twelve', name: 'The Twelve', re: /\bthe twelve\b|\bof twelve\b|\bof 12 beaten\b/i },
  { id: 'duel', name: 'duels', re: /\bduels?\b|\bhead to head\b/i },
  { id: 'grudge', name: 'the grudge', re: /\bgrudges?\b/i },
  { id: 'rival', name: 'the rival', re: /\brivals?\b/i },
  { id: 'showdown', name: 'showdowns', re: /\bshowdowns?\b/i },
  { id: 'daily', name: 'the Daily', re: /\bdaily\b/i },
  { id: 'cup', name: 'the Cup', re: /\bcup\b/i },
  { id: 'league', name: 'the league (divisions)', re: /\bleagues?\b|\bdivisions?\b/i },
  { id: 'trial', name: 'Trials', re: /\btrials?\b/i },
  { id: 'longNight', name: 'the Long Night', re: /\blong night\b/i },
  { id: 'mirror', name: 'mirrors', re: /\bmirror(?:ed|s)?\b/i },
  { id: 'hour', name: 'hours (Day, Night, Dusk, ...)', re: /\bhours?\b|^(?:day|night|dusk|dawn|evensong|first light|lamplight|at dusk|at night|at evensong|by lamplight|at first light)$/i },
  { id: 'stage', name: 'stages (stage lines)', re: /\bstages?\b/i, plain: true },
  // (Only the sled's track as the garage names it: "An old ice track" is the Old Run's plain word.)
  { id: 'track', name: 'tracks (sled parts)', re: /\bits track\b|\bthis sled's track\b/i },
  { id: 'set', name: 'sets', re: /\bsets?\b/i },
  { id: 'lanternRow', name: 'the Lantern Row', re: /\blantern row\b/i },
  { id: 'ward', name: 'wards', re: /\bwards?\b/i },
  { id: 'dash', name: 'dashes (boost)', re: /\bdash(?:es|ed)?\b|\bboosts?\b/i },
  { id: 'stomp', name: 'stomps', re: /\bstomp(?:s|ed)?\b/i },
  { id: 'perfect', name: 'perfects (perfect landings)', re: /\bperfects?\b|\bperfectly\b/i },
  { id: 'setPiece', name: '+ set pieces', re: /\bset pieces?\b/i },
  { id: 'ladder', name: '+ the ladder (rungs)', re: /\bladders?\b|\brungs?\b/i },
  { id: 'combo', name: '+ combos and the multiplier', re: /\bcombos?\b|\bmultiplier\b/i },
  // (Round 11, DECISIONS 435: the lamplit line, from run 6.)
  { id: 'lamplitLine', name: '+ the lamplit line', re: /\blamplit lines?\b/i },
  { id: 'style', name: '+ style score', re: /\bstyle\b/i },
  { id: 'gates', name: '+ sky gates and spirit gates', re: /\bsky gates?\b|\bspirit gates?\b/i },
  { id: 'lights', name: '+ spirit lights and wisps', re: /\bspirit lights?\b|\bwisps?\b/i },
  { id: 'legend', name: '+ legends', re: /\blegends?\b/i },
  { id: 'getUp', name: '+ get-ups', re: /\bget-ups?\b/i },
  { id: 'draft', name: '+ drafting and slipstreams', re: /\bdraft(?:s|ing)?\b|\bslipstreams?\b/i },
  { id: 'mood', name: '+ moods and events (the run mood)', re: /\brun mood\b/i },
  { id: 'title', name: '+ titles (worn)', re: /\bthe title\b/i },
  { id: 'flourish', name: '+ flourishes', re: /\bflourish(?:es)?\b/i },
  { id: 'homeRiders', name: '+ home riders', re: /\bhome riders?\b/i },
  { id: 'avalanche', name: '+ the avalanche', re: /\bavalanche\b/i },
  { id: 'revive', name: '+ revive', re: /\brevive\b/i },
  // (Round 11, DECISIONS 435: the lamplit line, from run 6.)
  { id: 'lamplitLine', name: '+ the lamplit line', re: /\blamplit lines?\b/i },
];

export interface Names {
  /** Every proper name the screens show, longest first: stripped before the terms are read. */
  all: string[];
  charm: string[];
  setPiece: string[];
  mood: string[];
}

/** A system's own name is its term, never stripped as a name: the Long Night, the Spirit Album, the Lantern Row. */
const SYSTEM_TERM_NAMES = /^(the )?(long night|spirit album|lantern row|twelve|almanac)$/i;

/** The names from data, read from the inventory (each file's `name` key) and the graveyards' lists. */
export function namesOf(strings: readonly Str[]): Names {
  // (Names from data files only, never a dev tool's: a UI file's 'name' key holds a label as often as a name.)
  const DATA = /^src\/(sim|bot)\/|^src\/game\/(garage|paints|tracks|graveyards|marquee|lanterns|keyart|almanac|twelve)\.ts$|^src\/audio\/sledsounds\.ts$/;
  const nameKey = (s: Str): boolean => s.why === 'the name key' && !s.slots.length && !s.dev && DATA.test(s.file);
  const pick = (f: RegExp): string[] => [...new Set(strings.filter((s) => f.test(s.file) && nameKey(s)).map((s) => s.text))];
  const charm = pick(/sim\/charms\.ts$/);
  const setPiece = pick(/sim\/moments\.ts$|game\/marquee\.ts$/);
  const mood = pick(/sim\/chaos\.ts$/);
  const rest = [...new Set(strings.filter((s) => (nameKey(s) || (/graveyards\.ts$|bot\/names\.ts$/.test(s.file) && s.why === 'in a list')) && !s.slots.length).map((s) => s.text))];
  // (Round 10: the deck writes a name's apostrophe curly, "Owl’s Breath", where the data keeps it straight.)
  const curl = (xs: string[]): string[] => xs.flatMap((n) => (n.includes("'") ? [n, n.replace(/'/g, '’')] : [n]));
  const all = [...new Set(curl([...charm, ...setPiece, ...mood, ...rest, 'Lanternfall', 'Mirror Lake']))].filter((n) => n.length >= 3 && !SYSTEM_TERM_NAMES.test(n)).sort((a, b) => b.length - a.length);
  return { all, charm, setPiece, mood };
}

/** The terms a line names: a name from data first (a charm's name is the charm), then the terms in what is left. */
export function termsIn(line: string, names: Names): Set<string> {
  const found = new Set<string>();
  let rest = ` ${line} `;
  // (Names as written, a handle's digits part of it: "avalanche29".) A charm's name names the charms: the offers line
  // and the take are how a player meets the system. A set piece's or a mood's name is a place's or a weather's, like a
  // mountain's, and names no term: only the words "set piece" and "run mood" do.
  const has = (n: string): boolean => new RegExp(`(^|[^A-Za-z0-9_])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Za-z0-9_]|$)`).test(rest);
  for (const n of names.charm) if (n.length >= 4 && has(n)) found.add('charm');
  // (The Lantern Row is its own term; "Mirror Lake" is a stage; a name says nothing of the terms its words share.)
  if (/\blantern row\b/i.test(rest)) found.add('lanternRow');
  for (const n of names.all) if (rest.includes(n)) rest = rest.split(n).join(' · ');
  rest = rest.replace(/\bset pieces?\b/gi, (m) => (found.add('setPiece'), m.replace(/set/i, '·')));
  for (const t of TERMS) if (t.re.test(rest.trim()) || (t.id === 'hour' && t.re.test(line.trim()))) found.add(t.id);
  return found;
}

// ---------------------------------------------------------------- the captures

export interface Seen {
  /** w10c: this lane's pass for buttons' words alone (shots/r10/words/controls/), its lines left empty. */
  source: 'w10' | 'w10c' | 'r9' | 'r10';
  form: 'desk' | 'phone';
  /** The save stage: fresh, mid-1, novice-5, ... */
  stage: string;
  /** The run the player is on: a fresh save's first ride is run 1; a mid-5 save rides run 6. */
  run: number;
  screen: string;
  shot: string;
  /** The text a reader reads, one line a block (innerText lines; a sheet's own, the page under it left out). */
  lines: string[];
  /** Buttons' own words (keycap and reason line apart), where the capture kept them. */
  controls?: Array<{ text: string; why?: string }>;
}

const STAGE_RUN = (stage: string): number => (stage === 'fresh' ? 1 : Number(/-(\d+)$/.exec(stage)?.[1] ?? 0) + 1);

/** A shot's screen, by its name. */
export function screenOf(shot: string): string {
  if (/hud|ride|live/.test(shot)) return 'hud';
  if (/pause/.test(shot)) return 'pause';
  if (/details/.test(shot)) return 'details';
  if (/results/.test(shot)) return 'results';
  if (/almanac|album|board/.test(shot)) return 'books';
  if (/room|view|twelve|medals|league/.test(shot)) return 'rooms';
  if (/garage/.test(shot)) return 'garage';
  if (/settings/.test(shot)) return 'settings';
  if (/title/.test(shot)) return 'title';
  return 'other';
}

function parseRaw(p: string): Any | null {
  const raw = readFileSync(p, 'utf8');
  const i = raw.search(/"\{|\{"/);
  if (i < 0) return null;
  try {
    let j = JSON.parse(raw.slice(i).trim());
    if (typeof j === 'string') j = JSON.parse(j);
    return j;
  } catch {
    return null;
  }
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** Every capture of today's screens, as what a reader reads. */
export function loadSeen(main = MAIN): Seen[] {
  const out: Seen[] = [];
  // (R10_RAW: another lane's captures in the same shape, the deck lane's r10-deck-shots.js; R10_ONLY=1 reads only
  // those, not round 9's or the review's, which hold the words before round 10.)
  const dir = process.env.R10_RAW ?? `${main}/shots/r10/words/raw`;
  const only = process.env.R10_ONLY === '1';
  if (existsSync(dir)) {
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      const j = parseRaw(`${dir}/${f}`);
      if (!j) continue;
      const form = f.startsWith('phone') ? 'phone' : 'desk';
      const stage = j.stage as string;
      const titleLines = new Set<string>(j.shots?.title?.lines ?? []);
      for (const [name, s] of Object.entries(j.shots ?? {}) as Array<[string, Any]>) {
        const screen = screenOf(name);
        // (A sheet's reader reads the sheet: the title under it, made inert, is left out.)
        const sheet = !['title', 'results', 'hud', 'pause'].includes(screen) || name === 'details';
        const run = name === 'title' ? STAGE_RUN(stage) : name === 'title-after' ? STAGE_RUN(stage) + 1 : STAGE_RUN(stage);
        // (Round 10, DECISIONS 419: the round 10 bars count the ad offers' words, which CrazyGames players see; round
        // 9's bars, r9-screenbars.ts, keep leaving them out, so its figures hold.)
        const lines = (s.lines as string[]).filter((l) => !(sheet && titleLines.has(l)));
        out.push({ source: 'w10', form, stage, run, screen, shot: name, lines, controls: s.controls });
      }
      const hud = (j.hud?.seen ?? []) as Array<{ t: string; first: number; n: number }>;
      const lines = hud.filter((x) => !x.t.startsWith('[line] ') && !x.t.startsWith('[sr] ')).map((x) => x.t);
      out.push({ source: 'w10', form, stage, run: STAGE_RUN(stage), screen: 'hud', shot: 'ride', lines });
      const sr = hud.filter((x) => x.t.startsWith('[sr] ')).map((x) => x.t.slice(5));
      out.push({ source: 'w10', form, stage, run: STAGE_RUN(stage), screen: 'hud-sr', shot: 'ride (screen reader)', lines: sr });
    }
  }
  const cdir = only ? '' : `${main}/shots/r10/words/controls/raw`;
  if (existsSync(cdir)) {
    for (const f of readdirSync(cdir).filter((x) => x.endsWith('.json'))) {
      const j = parseRaw(`${cdir}/${f}`);
      if (!j) continue;
      for (const [name, s] of Object.entries(j.shots ?? {}) as Array<[string, Any]>) out.push({ source: 'w10c', form: f.startsWith('phone') ? 'phone' : 'desk', stage: j.stage, run: STAGE_RUN(j.stage), screen: screenOf(name), shot: name, lines: [], controls: s.controls });
    }
  }
  for (const form of only ? [] : (['desk', 'phone'] as const)) {
    const p = `${main}/shots/r9/feelui/bars/after/${form}.json`;
    if (existsSync(p)) {
      const j = JSON.parse(readFileSync(p, 'utf8')) as { shots: Record<string, Any> };
      for (const [k, s] of Object.entries(j.shots)) {
        const stage = /^(fresh|(?:mid|novice)-\d+)/.exec(k)?.[1] ?? 'fresh';
        const ch = readable(s);
        const boxes = new Map<number, string[]>();
        for (const c of ch) boxes.set(c.box, [...(boxes.get(c.box) ?? []), c.t]);
        const lines = [...boxes.values()].map((b) => b.join(' '));
        // A button's own words are its first line: the text nodes inside its box at the first one's height ("Next Duel:
        // Tavi Rook"); the lines under it are its reason ("On Frostfang"); a keycap ("Space") is neither.
        type C9 = { text: string; inert?: boolean; x: number; y: number; w: number; h: number };
        type K9 = { t: string; x: number; y: number; ctl?: boolean };
        const KEYCAP = /^(Space|Enter|P|E|A|B|X|Esc|Backspace)$/;
        const kids = ((s.chunks ?? []) as K9[]).filter((c) => c.ctl && !KEYCAP.test(c.t));
        const controls = ((s.controls ?? []) as C9[])
          .filter((c) => !c.inert)
          .map((c) => {
            const inside = kids.filter((k) => k.x >= c.x - 2 && k.x <= c.x + c.w + 2 && k.y >= c.y - 2 && k.y <= c.y + c.h + 2).sort((a, b) => a.y - b.y || a.x - b.x);
            const y0 = inside[0]?.y ?? 0;
            return { text: inside.filter((k) => Math.abs(k.y - y0) <= 6).map((k) => k.t).join(' '), why: inside.filter((k) => Math.abs(k.y - y0) > 6).map((k) => k.t).join(' ') };
          })
          .filter((c) => c.text);
        const screen = screenOf(k);
        out.push({ source: 'r9', form, stage, run: STAGE_RUN(stage) + (/results/.test(k) ? 0 : 0), screen, shot: k, lines, controls });
      }
    }
    const q = `${main}/shots/r10/review/${form}-screens.json`;
    if (existsSync(q)) {
      const j = parseRaw(q);
      for (const [k, v] of Object.entries((j?.texts ?? {}) as Record<string, string | null>)) {
        const stage = /first/.test(k) ? 'fresh' : 'mid-50';
        out.push({ source: 'r10', form, stage, run: STAGE_RUN(stage), screen: screenOf(k.replace(/^\d+-/, '')), shot: k, lines: (v ?? '').split('\n').map((l) => l.trim()).filter((l) => l) });
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------- the bars

export interface Figures {
  deck: { lines: number; inDeck: number; share: number; sourceStrings: number; sourceInDeck: number };
  terms: { byStage: Record<string, string[]>; firstTen: string[]; firstTenCounted: number; path: string[]; pathCounted: number; mid20: string[] };
  long: { hits: Array<{ screen: string; text: string; words: number }>; byScreen: Record<string, number> };
  hud: { hits: Array<{ text: string; words: number }> };
  buttons: { hits: Array<{ screen: string; text: string; words: number }>; seen: number };
  numerals: { hits: Hit[]; byScreen: Record<string, number> };
  slop: { byRule: Record<string, number>; byScreen: Record<string, Record<string, number>>; examples: Record<string, string[]> };
}

const uniq = <T>(xs: T[], key: (x: T) => string): T[] => {
  const s = new Set<string>();
  return xs.filter((x) => (s.has(key(x)) ? false : (s.add(key(x)), true)));
};

export function bars(seen: readonly Seen[], strings: readonly Str[]): Figures {
  const ms: Matcher[] = matchers(strings.filter((s) => !s.dev));
  const names = namesOf(strings);
  const nameSet = new Set(names.all);
  const byId = new Map(strings.map((s) => [s.id, s] as [string, Str]));
  // One copy deck: each distinct rendered line, traced to the strings that make it.
  const coded = new Map<string, string>();
  let lines = 0;
  let inDeck = 0;
  const seenLine = new Set<string>();
  for (const s of seen) {
    for (const l of s.lines) {
      const k = norm(l);
      if (seenLine.has(k) || looksLikeData(l) || nameSet.has(l.trim())) continue;
      seenLine.add(k);
      const c = cover(l, ms, coded);
      if (c.how === 'data' || c.how === 'missed') continue;
      lines++;
      if (c.ids.some((id) => byId.get(id)?.deck)) inDeck++;
    }
  }
  const live = strings.filter((s) => !s.dev);
  const deck = { lines, inDeck, share: lines ? inDeck / lines : 0, sourceStrings: live.length, sourceInDeck: live.filter((s) => s.deck).length };
  // The word list.
  const byStage: Record<string, Set<string>> = {};
  for (const s of seen.filter((x) => x.source === 'w10' && x.form === 'desk')) {
    const set = (byStage[s.stage] ??= new Set());
    for (const l of s.lines) for (const t of termsIn(l, names)) set.add(t);
  }
  const plain = new Set(TERMS.filter((t) => t.plain).map((t) => t.id));
  const FIRST_TEN = ['fresh', 'mid-1', 'mid-5', 'novice-1', 'novice-5'];
  const firstTen = [...new Set(FIRST_TEN.flatMap((k) => [...(byStage[k] ?? [])]))];
  // (The path every player walks without opening a door: the title, the ride, the results.)
  const path = new Set<string>();
  for (const s of seen.filter((x) => x.source === 'w10' && x.form === 'desk' && FIRST_TEN.includes(x.stage) && ['title', 'hud', 'hud-sr', 'results'].includes(x.screen))) for (const l of s.lines) for (const t of termsIn(l, names)) path.add(t);
  const order = (k: string): number => (k === 'fresh' ? 0 : Number(/-(\d+)$/.exec(k)?.[1] ?? 0) + (k.startsWith('novice') ? 0.5 : 0));
  const terms = {
    byStage: Object.fromEntries(Object.entries(byStage).sort(([a], [b]) => order(a) - order(b)).map(([k, v]) => [k, [...v].sort()])),
    firstTen: firstTen.sort(),
    firstTenCounted: firstTen.filter((t) => !plain.has(t)).length,
    path: [...path].sort(),
    pathCounted: [...path].filter((t) => !plain.has(t)).length,
    mid20: [...(byStage['mid-20'] ?? [])].sort(),
  };
  // Short lines.
  const longHits: Figures['long']['hits'] = [];
  const hudHits: Figures['hud']['hits'] = [];
  const btnHits: Figures['buttons']['hits'] = [];
  const numHits: Hit[] = [];
  const numBy: Record<string, number> = {};
  const longBy: Record<string, number> = {};
  const slopBy: Record<string, Record<string, number>> = {};
  const slopRule: Record<string, number> = {};
  const examples: Record<string, string[]> = {};
  let btnSeen = 0;
  const done = new Set<string>();
  for (const s of seen) {
    const scr = s.screen === 'hud-sr' ? 'hud (screen reader)' : s.screen;
    for (const l of s.lines) {
      const k = `${scr}|${norm(l)}`;
      if (done.has(k)) continue;
      done.add(k);
      for (const se of sentences(l)) if (words(se) > 14) {
        longHits.push({ screen: scr, text: se, words: words(se) });
        longBy[scr] = (longBy[scr] ?? 0) + 1;
      }
      if (s.screen === 'hud' && !onlyFigures(l) && words(l) > 4 && !nameSet.has(l.trim())) hudHits.push({ text: l, words: words(l) });
      for (const h of slop(l, nameSet).filter((x) => x.rule !== 'numeral' || true)) {
        slopRule[h.rule] = (slopRule[h.rule] ?? 0) + 1;
        (slopBy[scr] ??= {})[h.rule] = (slopBy[scr][h.rule] ?? 0) + 1;
        const ex = (examples[h.rule] ??= []);
        if (ex.length < 6 && !ex.includes(h.text)) ex.push(`${h.text}  [${scr}: ${h.at}]`);
        if (h.rule === 'numeral') {
          numHits.push(h);
          numBy[scr] = (numBy[scr] ?? 0) + 1;
        }
      }
    }
    for (const h of bare(s.lines)) {
      // (One figure slot is one hit: the HUD's score is "787" one frame and "1,393" the next. Figures as '#'.)
      const k = `${scr}|bare|${h.at.replace(/[\d,.]+/g, '#')}`;
      if (done.has(k)) continue;
      done.add(k);
      numHits.push(h);
      numBy[scr] = (numBy[scr] ?? 0) + 1;
    }
    // (This lane's buttons pass keeps a button's own words apart from its keycap and reason; without it, round 9's
    // capture is read, a button's first line its words. This lane's whole-run captures kept a button's text whole.)
    for (const c of s.source === (seen.some((x) => x.source === 'w10c') ? 'w10c' : 'r9') ? (s.controls ?? []) : []) {
      const k = `${scr}|btn|${c.text}`;
      if (done.has(k) || !c.text) continue;
      done.add(k);
      btnSeen++;
      if (words(c.text) > 3) btnHits.push({ screen: scr, text: c.text, words: words(c.text) });
    }
  }
  return {
    deck,
    terms,
    long: { hits: uniq(longHits, (h) => h.text), byScreen: longBy },
    hud: { hits: uniq(hudHits, (h) => h.text).sort((a, b) => b.words - a.words) },
    buttons: { hits: btnHits, seen: btnSeen },
    numerals: { hits: uniq(numHits, (h) => h.at + h.text), byScreen: numBy },
    slop: { byRule: slopRule, byScreen: slopBy, examples },
  };
}

// ---------------------------------------------------------------- the named terms, term by term

export interface TermRow {
  id: string;
  name: string;
  plain: boolean;
  /** Screens whose strings in the source name it. */
  sourceScreens: string[];
  /** Screens it rendered on in the captures. */
  seenScreens: string[];
  /** The first run it rendered on for each pilot (a fresh save is both pilots' run 1), and where. */
  mid: { run: number; where: string } | null;
  novice: { run: number; where: string } | null;
}

/** Term by term: the screens that name it (source and captures) and the first run each pilot meets it on. */
export function termTable(seen: readonly Seen[], strings: readonly Str[]): TermRow[] {
  const names = namesOf(strings);
  const src = new Map<string, Set<string>>();
  for (const s of shown(strings)) for (const t of termsIn(flat(s), names)) for (const sc of s.screen) (src.get(t) ?? src.set(t, new Set()).get(t)!).add(sc);
  const rows: TermRow[] = [];
  for (const term of TERMS) {
    const where = new Set<string>();
    let mid: TermRow['mid'] = null;
    let novice: TermRow['novice'] = null;
    for (const s of seen) {
      if (!s.lines.some((l) => termsIn(l, names).has(term.id))) continue;
      where.add(s.screen === 'hud-sr' ? 'hud (screen reader)' : s.screen);
      const at = { run: s.run, where: `${s.stage} ${s.shot} (${s.source} ${s.form})` };
      const isMid = s.stage === 'fresh' || s.stage.startsWith('mid-');
      const isNov = s.stage === 'fresh' || s.stage.startsWith('novice-');
      if (isMid && (!mid || at.run < mid.run)) mid = at;
      if (isNov && (!novice || at.run < novice.run)) novice = at;
    }
    rows.push({ id: term.id, name: term.name, plain: term.plain === true, sourceScreens: [...(src.get(term.id) ?? [])].sort(), seenScreens: [...where].sort(), mid, novice });
  }
  return rows;
}

// ---------------------------------------------------------------- the source's own figures (for the tests)

/** The strings a screen shows (dev-only left out), for the pure bars. */
// (Round 10, the deck2 lane: a string the game holds and never shows is no player's either: the closed data's words and
// the frozen lists r10-held.ts names, which tests/decknames.test.ts holds to no reader outside the deck's mapper.)
export const shown = (strings: readonly Str[]): Str[] => strings.filter((s) => !s.dev && !s.closed && !heldString(s.file, s.fn.split('.')[0]));

/** A string's static text with each slot as one word ("{n}" reads "9"). */
export const flat = (s: Str): string => s.text.replace(/\{[^}]*\}/g, '9');

/** Sentences over 14 words in the source (a slot counted as one word). */
export function longInSource(strings: readonly Str[]): Array<{ id: string; text: string; words: number }> {
  const out: Array<{ id: string; text: string; words: number }> = [];
  for (const s of shown(strings)) for (const se of sentences(flat(s))) if (wordCount(se) > 14) out.push({ id: s.id, text: se, words: wordCount(se) });
  return out;
}

/** HUD strings over 4 words (the HUD, its cards, its hints and its notices). */
export function hudLongInSource(strings: readonly Str[]): Array<{ id: string; text: string; words: number }> {
  return shown(strings)
    // (Round 10, wave B: a deck entry read out, not shown, has "sr" or "aria" in its id: "hud.lantern.srBoost",
    // "sr.call.rival", "card.mood.srEvent".)
    .filter((s) => s.screen.some((x) => x === 'hud' || x === 'hud-card' || x === 'hint' || x === 'notice') && !/aria|sr\(\)|the sr key/.test(s.why) && !/\((?:[\w.]*\.)?(?:sr|aria)(?:[A-Z.][\w.]*)?\)$|Aria\)$/.test(s.why))
    .map((s) => ({ id: s.id, text: s.text, words: wordCount(flat(s)) }))
    .filter((x) => x.words > 4);
}

/** Button labels over 3 words (a `label` key, a door's or a button's words). */
export function buttonsLongInSource(strings: readonly Str[]): Array<{ id: string; text: string; words: number }> {
  return shown(strings)
    .filter((s) => s.why === 'a button label' || s.why === 'the verb key')
    .map((s) => ({ id: s.id, text: s.text, words: wordCount(flat(s)) }))
    .filter((x) => x.words > 3);
}

/** Slop in the source, by rule. */
export function slopInSource(strings: readonly Str[]): Record<string, Array<{ id: string; text: string; at: string }>> {
  const names = new Set(namesOf(strings).all);
  const out: Record<string, Array<{ id: string; text: string; at: string }>> = {};
  for (const s of shown(strings)) {
    // (A name alone is not a sentence: the data's names are read for Title Case only inside a line.)
    if (s.why === 'the name key' && !s.slots.length) continue;
    // (Round 10: Title Case is a heading's, a button's or a name's, ART.md 10, and each of those is four words or fewer
    // with no full stop; a longer one, or one that ends as a sentence, is still caught.)
    const short = wordCount(flat(s)) <= 4 && !/[.!?]$/.test(s.text.trim());
    for (const h of slop(flat(s), names)) if (!(h.rule === 'titleCase' && short)) (out[h.rule] ??= []).push({ id: s.id, text: s.text, at: h.at });
  }
  return out;
}

// ---------------------------------------------------------------- the print

function main(): void {
  const argv = process.argv.slice(2);
  const ji = argv.indexOf('--json');
  const jsonOut = ji >= 0 ? argv[ji + 1] : `${MAIN}/shots/r10/words/plain.json`;
  const inv = inventory(undefined, false);
  const seen = loadSeen();
  const f = bars(seen, inv.strings);
  const pct = (x: number): string => `${(x * 100).toFixed(1)}%`;
  const p = console.log;
  p(`r10-plain: ${seen.length} captured screens (${seen.filter((s) => s.source === 'w10').length} this lane's, ${seen.filter((s) => s.source === 'r9').length} round 9's last, ${seen.filter((s) => s.source === 'r10').length} the review's), ${inv.strings.filter((s) => !s.dev).length} player strings in the source.`);
  p('\nOne copy deck (bar: every string from one deck; today there is none)');
  p(`  rendered lines traced to a copy file: ${f.deck.inDeck} of ${f.deck.lines} (${pct(f.deck.share)})`);
  p(`  source strings in a copy file: ${f.deck.sourceInDeck} of ${f.deck.sourceStrings} (${pct(f.deck.sourceInDeck / f.deck.sourceStrings)})`);
  p(`\nThe word list (bar: at most ${TERM_BAR} named terms in the first 10 runs)`);
  for (const [k, v] of Object.entries(f.terms.byStage)) p(`  ${k.padEnd(9)} (run ${STAGE_RUN(k)}): ${v.length} terms: ${v.join(', ')}`);
  p(`  first 10 runs (fresh, mid-1, mid-5, novice-1, novice-5 together): ${f.terms.firstTenCounted} named terms (${f.terms.firstTen.length} with the plain ones)`);
  p(`  ...on the path every player walks (the title, the ride, the results; no door opened): ${f.terms.pathCounted} (${f.terms.path.join(', ')})`);
  p('\nShort lines');
  p(`  sentences over 14 words: ${f.long.hits.length} (${Object.entries(f.long.byScreen).map(([k, v]) => `${k} ${v}`).join(', ')})`);
  for (const h of f.long.hits.slice(0, 12)) p(`    ${h.words}  [${h.screen}] ${h.text}`);
  p(`  HUD lines over 4 words: ${f.hud.hits.length}`);
  for (const h of f.hud.hits.slice(0, 12)) p(`    ${h.words}  ${h.text}`);
  p(`  buttons over 3 words: ${f.buttons.hits.length} of ${f.buttons.seen} seen`);
  for (const h of uniq(f.buttons.hits, (x) => x.text).slice(0, 12)) p(`    ${h.words}  [${h.screen}] ${h.text}`);
  p(`  figures without a word (and tier numerals): ${f.numerals.hits.length} (${Object.entries(f.numerals.byScreen).map(([k, v]) => `${k} ${v}`).join(', ')})`);
  for (const h of f.numerals.hits.slice(0, 10)) p(`    ${h.at}  in "${h.text.slice(0, 80)}"`);
  p('\nNo slop (section 6), distinct lines a screen');
  for (const [r, n] of Object.entries(f.slop.byRule)) {
    p(`  ${r}: ${n}`);
    for (const e of (f.slop.examples[r] ?? []).slice(0, 4)) p(`    ${e.slice(0, 150)}`);
  }
  p('  by screen:');
  for (const [s, r] of Object.entries(f.slop.byScreen)) p(`    ${s}: ${Object.entries(r).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  const rows = termTable(seen, inv.strings);
  const runOf = (x: TermRow['mid']): string => (x ? `run ${x.run}` : 'not seen');
  const md = ['| Term | Named on (source) | Rendered on (captures) | Mid pilot, first run | Novice pilot, first run | First seen at (mid) |', '|---|---|---|---|---|---|', ...rows.map((r) => `| ${r.name}${r.plain ? ' (plain)' : ''} | ${r.sourceScreens.join(', ') || '-'} | ${r.seenScreens.join(', ') || '-'} | ${runOf(r.mid)} | ${runOf(r.novice)} | ${r.mid?.where ?? '-'} |`)];
  const termsMd = jsonOut.replace(/plain\.json$/, 'terms.md');
  writeFileSync(termsMd, `${md.join('\n')}\n`);
  p(`\nThe named terms, term by term: ${termsMd}`);
  writeFileSync(jsonOut, JSON.stringify({ ...f, termTable: rows }, null, 1));
  p(`\nWritten: ${jsonOut}`);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) main();
