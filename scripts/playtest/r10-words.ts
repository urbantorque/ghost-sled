// Round 10, the words lane (W0): every string a player can read, listed from the source with the TypeScript compiler
// API (so template literals and string concatenation are caught as one string each), with its file and line, the
// screen and moment it shows on, whether it is a template with figures, and its word count. Node only, no browser.
//   npx tsx scripts/playtest/r10-words.ts [--out C:/.../shots/r10/words/] [--quiet]
// It writes strings.json (every string), by-screen.md (the table counted by screen) and missed.json (what rendered in
// the captures that no listed string accounts for), and prints the table. It always exits 0.
//
// What counts as a player's string. Every string expression in src/ (a literal, a template, or a chain of `+` with a
// string in it, taken whole) is read in its context:
//   - sure: it is set as text (a kid of dom.ts h(), sr(), kbd(), Txt.str(), .textContent, .innerHTML, .title,
//     .placeholder, .value of an output, aria-label and title attributes, a button's label or aria), or it sits under a
//     key that holds words (label, text, line, sub, why, bio, ...), or it is in one of the copy files;
//   - likely: it reads as words (two words or more, or a capitalised word that is not a code token) in a place that
//     is not code (not a class, a key, an id, a selector, a comparison, a case label, a type, an import, a CSS value,
//     a console line or an Error);
//   - anything else is left out (an id, a class, a key name, a CSS value).
// Dev-only surfaces (the UI harness, the dev save loader, the jukebox, the audio probe, the mock platform and the round
// 6 garage sheet only the harness opens) are listed with dev: true and left out of every count.
//
// How the screen is decided (screenHow in the JSON):
//   - 'function': the enclosing function or method names it (results.ts detailsBody is Details, menus.ts showPause is
//     the pause card, title.ts's first-visit lines, ...): FN_RULES below;
//   - 'file': a UI file shows on one screen (hud.ts the HUD, rooms.ts the rooms): FILE_SCREEN below;
//   - 'guess': a game or data file whose strings reach screens through app.ts's models; the screens are read from what
//     the file is for (its header comment) and marked as a guess.
// The moment is the screen's (MOMENT below) unless a rule says more.
//
// What it cannot tell, and says so: a string built from parts in a loop or an array join (each part is listed, the
// whole is not); a name from data (The Twelve, the mountains, the stages, set pieces, charms, tricks, ghost handles,
// the Cup's moods): listed as data where it is a literal, but the sentence it lands in is the template that uses it;
// text drawn by CSS (::before content); text drawn in the canvas (the riders' tags, the Low HUD's figures,
// labels.ts); conditional parts inside one template (`${a ? 'x' : 'y'}` is listed as the template with a slot, and
// the two words as strings of their own where they read as words).
//
// The detectors (words, sentences, the plain bars) are in r10-plain.ts; this file only lists.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const HERE = resolve(fileURLToPath(new URL('.', import.meta.url)));
export const ROOT = resolve(HERE, '../..');
export const MAIN = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled';
export const OUT = `${MAIN}/shots/r10/words/`;

export type Screen =
  | 'title'
  | 'rooms'
  | 'books'
  | 'results'
  | 'details'
  | 'hud'
  | 'hud-card'
  | 'hint'
  | 'notice'
  | 'pause'
  | 'settings'
  | 'garage'
  | 'photo'
  | 'reel'
  | 'night'
  | 'world'
  | 'platform'
  | 'loading'
  | 'shared'
  | 'data';

export interface Str {
  /** file:line:col, stable while the file does not move. */
  id: string;
  file: string;
  line: number;
  /** The enclosing function or method chain, innermost last ("Results.detailsBody"). */
  fn: string;
  /** The text, a slot written {expr} for each part filled at run time. */
  text: string;
  /** The slots' source text. */
  slots: string[];
  kind: 'literal' | 'template' | 'concat';
  /** A slot is a number (by its type, or a figure formatter: fmt, clock, ordinal, toFixed). */
  figures: boolean;
  /** A plural chosen in code (`n === 1 ? 'x' : 'xs'` in or around it). */
  plural: boolean;
  /** Words: whitespace tokens with a letter or digit, a slot counted as one. */
  words: number;
  screen: Screen[];
  screenHow: 'function' | 'file' | 'guess';
  moment: string;
  sure: 'sure' | 'likely';
  /** Why it was kept: the context that made it a player's string. */
  why: string;
  /** In one of the copy files (the nearest thing to a deck today). */
  deck: boolean;
  /** In the closed sim or the bot (data the UI shows by key; never edited, mapped at the UI). */
  closed: boolean;
  /** A dev-only surface (left out of every count). */
  dev: boolean;
}

/** The copy files: today's nearest thing to a deck. */
export const COPY_FILES = ['src/ui/momentcopy.ts', 'src/ui/reelcopy.ts', 'src/ui/hint.ts', 'src/game/charmcopy.ts', 'src/game/hints.ts', 'src/ui/words.ts'];

/** Files whose words no player reads, left out of every count: the dev harness, the tools behind ?debug, and (round 12,
 *  the g1 lane) `?fps`'s corner readout and report card (src/ui/fpscard.ts, src/ui/deck/fps.ts). `?fps` is a tester's
 *  tool, not a dev-only one: any build answers it, a release too, but only the page's address opens it, never a screen a
 *  player reaches, so its words are a tester's. Its words still live in the deck (deck/fps.ts), held to the deck's bars
 *  by tests/deckscreens.test.ts. */
export const DEV_FILES = new Set(['src/ui/harness.ts', 'src/game/devsave.ts', 'src/game/feeldev.ts', 'src/audio/jukebox.ts', 'src/audio/probe.ts', 'src/platform/mock.ts', 'src/platform/mockfx.ts', 'src/audio/listen.ts', 'src/render/postfx/tiers.ts', 'src/render/postfx/passprobe.ts', 'src/ui/fpscard.ts', 'src/ui/deck/fps.ts', 'src/ui/logview.ts', 'src/ui/deck/log.ts']);

/** A UI file's one screen ('file'), or a game or data file's screens read from what it is for ('guess'). */
const FILE_SCREEN: Record<string, { s: Screen[]; how: 'file' | 'guess' }> = {
  // (Round 10, wave B: each deck file is its screen's, so the screens' bars read the deck: the HUD's four words, a
  // card's, a lesson's. The names deck's words are shown on many screens.)
  'src/ui/deck/hud.ts': { s: ['hud'], how: 'file' },
  'src/ui/deck/pieces.ts': { s: ['hud-card'], how: 'file' },
  'src/ui/deck/hint.ts': { s: ['hint'], how: 'file' },
  'src/ui/deck/title.ts': { s: ['title'], how: 'file' },
  'src/ui/deck/rooms.ts': { s: ['rooms'], how: 'file' },
  'src/ui/deck/books.ts': { s: ['books'], how: 'file' },
  'src/ui/deck/twelve.ts': { s: ['rooms'], how: 'file' },
  'src/ui/deck/results.ts': { s: ['results'], how: 'file' },
  'src/ui/deck/details.ts': { s: ['details'], how: 'file' },
  'src/ui/deck/garage.ts': { s: ['garage'], how: 'file' },
  'src/ui/deck/missions.ts': { s: ['rooms'], how: 'file' },
  'src/ui/deck/settings.ts': { s: ['settings'], how: 'file' },
  'src/ui/deck/pause.ts': { s: ['pause'], how: 'file' },
  'src/ui/deck/photo.ts': { s: ['photo'], how: 'file' },
  'src/ui/deck/reel.ts': { s: ['reel'], how: 'file' },
  'src/ui/deck/night.ts': { s: ['night'], how: 'file' },
  'src/ui/deck/platform.ts': { s: ['platform'], how: 'file' },
  'src/ui/deck/boot.ts': { s: ['loading'], how: 'file' },
  'src/ui/deck/keys.ts': { s: ['shared'], how: 'file' },
  'src/ui/deck/trial.ts': { s: ['rooms', 'results'], how: 'file' },
  'src/ui/deck/names.ts': { s: ['shared'], how: 'file' },
  'src/ui/title.ts': { s: ['title'], how: 'file' },
  'src/ui/rooms.ts': { s: ['rooms'], how: 'file' },
  'src/ui/books.ts': { s: ['books'], how: 'file' },
  'src/ui/almanac.ts': { s: ['books'], how: 'file' },
  'src/ui/results.ts': { s: ['results'], how: 'file' },
  'src/ui/sequence.ts': { s: ['results'], how: 'file' },
  'src/ui/pagebeat.ts': { s: ['results'], how: 'file' },
  'src/ui/hud.ts': { s: ['hud'], how: 'file' },
  'src/ui/beatsui.ts': { s: ['hud'], how: 'file' },
  'src/ui/fx.ts': { s: ['hud'], how: 'file' },
  'src/ui/reveal.ts': { s: ['hud-card'], how: 'file' },
  'src/ui/touch.ts': { s: ['hud'], how: 'file' },
  'src/ui/figures.ts': { s: ['hud'], how: 'file' },
  'src/ui/hint.ts': { s: ['hint'], how: 'file' },
  'src/ui/momentcopy.ts': { s: ['hud-card'], how: 'file' },
  'src/ui/notices.ts': { s: ['notice'], how: 'file' },
  'src/ui/menus.ts': { s: ['pause', 'settings', 'books'], how: 'file' },
  'src/ui/settings.ts': { s: ['settings'], how: 'file' },
  'src/ui/garage.ts': { s: ['garage'], how: 'file' },
  'src/ui/garageart.ts': { s: ['garage'], how: 'file' },
  'src/ui/garageview.ts': { s: ['garage'], how: 'file' },
  'src/ui/photo.ts': { s: ['photo'], how: 'file' },
  'src/ui/reelui.ts': { s: ['reel'], how: 'file' },
  'src/ui/reelcopy.ts': { s: ['reel'], how: 'file' },
  'src/ui/nightbeat.ts': { s: ['night'], how: 'file' },
  'src/ui/ui.ts': { s: ['shared'], how: 'file' },
  'src/ui/kit9.ts': { s: ['shared'], how: 'file' },
  'src/ui/dom.ts': { s: ['shared'], how: 'file' },
  'src/ui/fmt.ts': { s: ['shared'], how: 'file' },
  'src/ui/words.ts': { s: ['shared'], how: 'file' },
  'src/ui/art.ts': { s: ['shared'], how: 'file' },
  'src/ui/padnav.ts': { s: ['shared'], how: 'file' },
  'src/ui/icons.ts': { s: ['shared'], how: 'file' },
  'src/main.ts': { s: ['loading'], how: 'file' },
  // The game layer: its strings reach screens through app.ts's models.
  'src/game/album.ts': { s: ['books'], how: 'guess' },
  'src/game/almanac.ts': { s: ['books', 'results', 'title'], how: 'guess' },
  'src/game/beats.ts': { s: ['hud'], how: 'guess' },
  'src/game/challenge.ts': { s: ['title', 'results'], how: 'guess' },
  'src/game/charmcopy.ts': { s: ['hud'], how: 'guess' },
  'src/game/contracts.ts': { s: ['rooms', 'results'], how: 'guess' },
  'src/game/cup.ts': { s: ['rooms', 'title'], how: 'guess' },
  'src/game/director.ts': { s: ['hud'], how: 'guess' },
  'src/game/field.ts': { s: ['hud'], how: 'guess' },
  'src/game/finales.ts': { s: ['notice'], how: 'guess' },
  'src/game/flame.ts': { s: ['rooms', 'results'], how: 'guess' },
  'src/game/garage.ts': { s: ['garage'], how: 'guess' },
  'src/game/goals.ts': { s: ['results', 'title'], how: 'guess' },
  'src/game/graveyards.ts': { s: ['world'], how: 'guess' },
  'src/game/hints.ts': { s: ['hint'], how: 'guess' },
  'src/game/input.ts': { s: ['hint', 'settings'], how: 'guess' },
  'src/game/keyart.ts': { s: ['title'], how: 'guess' },
  'src/game/ladder.ts': { s: ['details', 'title', 'books'], how: 'guess' },
  'src/game/lanterns.ts': { s: ['garage'], how: 'guess' },
  'src/game/league.ts': { s: ['rooms'], how: 'guess' },
  'src/game/marquee.ts': { s: ['hud-card'], how: 'guess' },
  'src/game/mastery.ts': { s: ['books', 'details'], how: 'guess' },
  'src/game/missions.ts': { s: ['rooms', 'pause', 'details'], how: 'guess' },
  'src/game/modes.ts': { s: ['rooms', 'title'], how: 'guess' },
  'src/game/paints.ts': { s: ['garage'], how: 'guess' },
  'src/game/photoshoot.ts': { s: ['photo'], how: 'guess' },
  'src/game/progress.ts': { s: ['hud', 'pause', 'title', 'results'], how: 'guess' },
  'src/game/quality.ts': { s: ['settings'], how: 'guess' },
  'src/game/race.ts': { s: ['hud', 'details'], how: 'guess' },
  'src/game/rank.ts': { s: ['details'], how: 'guess' },
  'src/game/reel.ts': { s: ['reel'], how: 'guess' },
  'src/game/reelshow.ts': { s: ['reel'], how: 'guess' },
  'src/game/clip.ts': { s: ['reel'], how: 'guess' },
  'src/game/cliptake.ts': { s: ['reel'], how: 'guess' },
  'src/game/settle.ts': { s: ['results'], how: 'guess' },
  'src/game/shots.ts': { s: ['reel'], how: 'guess' },
  'src/game/spineview.ts': { s: ['results', 'title', 'rooms', 'books'], how: 'guess' },
  'src/game/stake.ts': { s: ['hud'], how: 'guess' },
  'src/game/standing.ts': { s: ['details', 'hud'], how: 'guess' },
  'src/game/streak.ts': { s: ['hud'], how: 'guess' },
  'src/game/tracks.ts': { s: ['garage'], how: 'guess' },
  'src/game/trial.ts': { s: ['rooms', 'title', 'hud'], how: 'guess' },
  'src/game/twelve.ts': { s: ['rooms', 'title', 'books'], how: 'guess' },
  'src/game/slowriders.ts': { s: ['data'], how: 'guess' },
  'src/game/app.ts': { s: ['shared'], how: 'guess' },
  // The platform layer: the SDK's notices, the share text.
  'src/platform/crazygames.ts': { s: ['platform'], how: 'guess' },
  'src/platform/facade.ts': { s: ['platform'], how: 'guess' },
  'src/platform/backend.ts': { s: ['platform'], how: 'guess' },
  'src/platform/platform.ts': { s: ['platform'], how: 'guess' },
  'src/platform/pacing.ts': { s: ['platform'], how: 'guess' },
  // Data the screens name by key (the closed sim and the bot: read here, never edited).
  'src/sim/mountains.ts': { s: ['data'], how: 'guess' },
  'src/sim/charms.ts': { s: ['data'], how: 'guess' },
  'src/sim/tricks.ts': { s: ['data'], how: 'guess' },
  'src/sim/scoring.ts': { s: ['data'], how: 'guess' },
  'src/sim/moments.ts': { s: ['data'], how: 'guess' },
  'src/sim/course.ts': { s: ['data'], how: 'guess' },
  'src/sim/chaos.ts': { s: ['data'], how: 'guess' },
  'src/sim/sleds.ts': { s: ['data'], how: 'guess' },
  'src/bot/roster.ts': { s: ['data'], how: 'guess' },
  'src/bot/names.ts': { s: ['data'], how: 'guess' },
  'src/audio/sledsounds.ts': { s: ['garage'], how: 'guess' },
};

/** Function rules: the enclosing chain (Class.method) names the screen. First match wins. */
const FN_RULES: Array<{ file: RegExp; fn: RegExp; s: Screen[]; moment?: string; dev?: boolean }> = [
  // (Round 12, the g1 lane: the fps readout left app.ts for `?fps`'s own chunk, ui/fpscard.ts, in DEV_FILES.)
  { file: /game\/app\.ts$/, fn: /frameStats|[Dd]ebug|[Pp]robe|devHud|perfHud/, s: ['hud'], moment: 'the play-test figures and probes (dev and ?debug only)', dev: true },
  { file: /ui\/results\.ts$/, fn: /detailsBody|notP|medalWords|section|row\b/, s: ['details'] },
  { file: /ui\/menus\.ts$/, fn: /Pause|pause|disarmHome/, s: ['pause'] },
  { file: /ui\/menus\.ts$/, fn: /Settings|settings/, s: ['settings'] },
  { file: /ui\/menus\.ts$/, fn: /Almanac|Album|Book|books/, s: ['books'] },
  // The round 6 garage sheet stays for the dev harness (menus.ts header); the game opens the round 9 garage.
  { file: /ui\/menus\.ts$/, fn: /Sled|sled|Shop|tab|Tab|look|Look|lantern|Lantern|shelf|Shelf|garage|Garage|EFFECT|TILE_LOOK|NOTE|ON_WORD|TAB_LABEL|statRow|STAGE_SVG/, s: ['garage'], moment: 'the round 6 garage sheet (the harness opens it)', dev: true },
  { file: /ui\/title\.ts$/, fn: /soundToggle/, s: ['title'], moment: 'a first visit' },
  { file: /ui\/title\.ts$/, fn: /room|Room|view|View|board|Board/, s: ['rooms'] },
  { file: /ui\/ui\.ts$/, fn: /[Pp]ause/, s: ['pause'] },
  { file: /ui\/ui\.ts$/, fn: /[Rr]esult/, s: ['results'] },
  { file: /ui\/ui\.ts$/, fn: /[Hh]ud|beats|pop|[Cc]allout/, s: ['hud'] },
  { file: /ui\/ui\.ts$/, fn: /[Ll]oad/, s: ['loading'] },
  { file: /game\/app\.ts$/, fn: /title|Title|mountainCards|showMountain|aim|Aim/, s: ['title'] },
  { file: /game\/app\.ts$/, fn: /results|Results|finish|Finish|settle|Settle|crash|Crash|spineResults|reward|Reward/, s: ['results'] },
  { file: /game\/app\.ts$/, fn: /hud|Hud|beat|Beat|frame|Frame|tick|Tick|run\b|Run\b|startRun|stage|Stage|toast|Toast|notice|Notice|pop|Pop/, s: ['hud'] },
  { file: /game\/app\.ts$/, fn: /garage|Garage|sled|Sled|paint|Paint|shelf|Shelf|lantern|Lantern|buy|Buy|track|Track/, s: ['garage'] },
  { file: /game\/app\.ts$/, fn: /room|Room|events|Events|daily|Daily|cup|Cup|trial|Trial|league|League|twelve|Twelve|night|Night|progress|Progress|board|Board|medal|Medal|album|Album|almanac|Almanac/, s: ['rooms'] },
  { file: /game\/app\.ts$/, fn: /setting|Setting|quality|Quality/, s: ['settings'] },
  { file: /game\/app\.ts$/, fn: /photo|Photo|clip|Clip|reel|Reel|share|Share|challenge|Challenge/, s: ['reel'] },
  { file: /game\/app\.ts$/, fn: /ad\b|Ad\b|ads|Ads|revive|Revive/, s: ['results'] },
];

export const MOMENT: Record<Screen, string> = {
  title: 'on the title',
  rooms: 'in a room opened from the title (Daily and Cup, Progress) or a view pushed in it',
  books: 'in a book opened from the Progress room (the Almanac, the Spirit Album, a mastery board)',
  results: 'the results, first view, after a run',
  details: "the results' Details sheet",
  hud: 'during a run, the HUD and its callouts',
  'hud-card': "during a run, a set piece's or the chaos reveal's card",
  hint: "during a run, a teaching pill along the bottom (or touch's zones)",
  notice: 'during a run, the notice band (one banner at a time)',
  pause: 'the pause card, during a run',
  settings: 'the settings sheet (from the title or pause)',
  garage: 'the garage (from the title or the results)',
  photo: "photo mode's bar (from pause or the results)",
  reel: 'the reel and a clip (from Details)',
  night: "the Long Night's beat between legs",
  world: 'in the 3D world (a cairn, a sign)',
  platform: "the platform layer (the SDK's notices, the share text)",
  loading: 'the boot and loading screens',
  shared: 'on several screens (a helper the screens share)',
  data: 'names from data, on the screen that names them',
};

// ---------------------------------------------------------------- reading the source

function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    const p = resolve(dir, e);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.ts$/.test(e) && !/\.d\.ts$/.test(e)) out.push(p);
  }
  return out;
}

const rel = (root: string, p: string): string => relative(root, p).replace(/\\/g, '/');

/** Calls whose string arguments are code, never words. */
const CODE_CALLS = new Set([
  'querySelector', 'querySelectorAll', 'getElementById', 'getElementsByClassName', 'closest', 'matches', 'addEventListener', 'removeEventListener',
  'dispatchEvent', 'add', 'remove', 'toggle', 'contains', 'replace', 'setProperty', 'getPropertyValue', 'removeProperty', 'getAttribute', 'hasAttribute',
  'removeAttribute', 'toggleAttribute', 'createElement', 'createElementNS', 'getContext', 'log', 'warn', 'error', 'info', 'debug', 'trace', 'time', 'timeEnd',
  'getItem', 'setItem', 'removeItem', 'matchMedia', 'fetch', 'require', 'startsWith', 'endsWith', 'includes', 'indexOf', 'lastIndexOf', 'split',
  'replaceAll', 'match', 'matchAll', 'test', 'exec', 'padStart', 'padEnd', 'join', 'localeCompare', 'toLocaleString', 'NumberFormat', 'DateTimeFormat',
  'defineProperty', 'escape', 'mark', 'measure', 'canPlayType', 'icon', 'ico9', 'animate', 'get', 'has', 'set', 'delete', 'postMessage', 'Worker',
  'URL', 'URLSearchParams', 'Blob', 'Error', 'TypeError', 'RangeError', 'Symbol', 'isTypeSupported', 'supports', 'open', 'deleteDatabase', 'transaction',
  'objectStore', 'createObjectStore', 'getExtension', 'getParameter', 'setAttributeNS', 'assert', 'emit', 'on', 'off', 'once', 'track', 'event',
  'invoke', 'loadScript', 'importScripts', 'define', 'beat', 'gtag', 'replaceState', 'pushState', 'toDataURL', 'toBlob', 'pick', 'prerender',
  'insertAdjacentElement', 'insertAdjacentHTML', 'byKey', 'byId', 'paintById', 'sledById', 'charmById', 'trickById', 'find', 'filter',
]);
/** Of CODE_CALLS, the names a screen's own helper may also have (decided by the receiver). */
const GENERIC_CALLS = new Set(['add', 'remove', 'toggle', 'contains', 'replace', 'get', 'has', 'set', 'delete', 'find', 'filter', 'open', 'on', 'off', 'once', 'emit', 'track', 'event', 'pick', 'define', 'invoke', 'beat', 'mark', 'measure', 'time']);
/** Attributes whose value is read out or shown. */
const TEXT_ATTRS = new Set(['aria-label', 'title', 'aria-description', 'aria-roledescription', 'placeholder', 'alt', 'aria-valuetext', 'data-label']);
/** Property keys whose value is words. */
const TEXT_KEYS = new Set([
  'label', 'aria', 'text', 'title', 'line', 'sub', 'why', 'says', 'said', 'bio', 'desc', 'does', 'tagline', 'kicker', 'hint', 'unlockText', 'tally', 'note',
  'word', 'words', 'caption', 'heading', 'help', 'msg', 'message', 'body', 'lead', 'fact', 'short', 'gist', 'verb', 'name', 'blurb', 'tip', 'cta',
  'button', 'detail', 'details', 'reason', 'what', 'where', 'how', 'goal', 'head', 'headline', 'feeling', 'quote', 'sr', 'aria-label', 'placeholder',
  'labelOn', 'labelOff', 'on', 'off', 'empty', 'none', 'lock', 'locked', 'open', 'opened', 'done', 'todo', 'find', 'found', 'missing', 'call', 'callout',
  'tagWord', 'kickerWord', 'subline', 'subtitle', 'eyebrow', 'chip', 'tag', 'status', 'state', 'hours', 'light', 'rule', 'twist', 'tail', 'lineWord',
]);
/** Property keys whose value is code. */
const CODE_KEYS = new Set([
  'cls', 'className', 'class', 'fk', 'icon', 'iconCls', 'kind', 'type', 'id', 'key', 'biome', 'hat', 'emblem', 'accent', 'sound', 'shelf', 'tone', 'phase',
  'mode', 'role', 'easing', 'fill', 'direction', 'composite', 'transform', 'opacity', 'color', 'colour', 'background', 'font', 'width', 'height', 'src', 'href',
  'url', 'path', 'glyph', 'mood', 'event', 'surface', 'tier', 'quality', 'currentTier', 'sky', 'glow', 'rim', 'tint', 'look', 'motif', 'base', 'mountain',
  'mountainId', 'shape', 'pose', 'face', 'flag', 'stage', 'slot', 'variant', 'group', 'section', 'part', 'family', 'charm', 'trick', 'feature', 'unit',
  'vertexShader', 'fragmentShader', 'shader', 'glsl', 'fontFamily', 'format', 'codec', 'mimeType', 'preload', 'crossOrigin', 'blend', 'side', 'align', 'anchor', 'cursor', 'display', 'position', 'zone', 'pad', 'keyCode',
  'code', 'button', 'ease', 'curve', 'dash', 'seed', 'day', 'week', 'track', 'paint', 'scarf', 'trail', 'finish', 'hour', 'hours', 'mirror', 'medal',
  'res', 'tab', 'page', 'chapter', 'aspect', 'orient', 'hand', 'layout', 'theme', 'lang', 'locale', 'ext', 'mime', 'kindOf', 'state',
]);
// (`button`, `hours`, `state` are in both: a key with words in one file is code in another; the shape decides.)

/** A string that reads as words (for the 'likely' class). */
export function readsAsWords(s: string): boolean {
  // (Round 10, the deck2 lane: shapes that are code, never words: a deck id with its slots, "title.new.{s}"; markup,
  // "<svg ...>"; a key's prefix, "ghostsled."; an SVG fit, "xMidYMid meet"; a CSS transition, "opacity 0.35s ease-out".)
  if (/^[a-z][a-zA-Z0-9]*(\.(?:[a-zA-Z0-9_:]+|\{[^}]*\}))+$/.test(s.trim())) return false;
  if (/^\s*</.test(s) || /^[a-z]+\.$/.test(s.trim()) || /^x(Min|Mid|Max)Y(Min|Mid|Max)\b/.test(s.trim())) return false;
  if (/\b\d+(\.\d+)?s\b.*\b(ease|ease-in|ease-out|ease-in-out|linear)\b/.test(s)) return false;
  const t = s.replace(/\{[^}]*\}/g, ' ').trim();
  if (!/[A-Za-z]/.test(t)) return false;
  if (/(^|\s)(gs9?-|is-|has-)[a-z]/.test(t) || /--[a-z]/.test(t)) return false;
  if (/^[#.][a-zA-Z]|^\[|=["']|^:|::|\$\{|=>|\bvar\(|\brgba?\(|\bhsla?\(|\burl\(|cubic-bezier|translate|matrix\(|\bpx\b|\d(px|ms|vh|vw|rem|em|deg)\b/.test(t)) return false;
  if (/^[a-z]+:\/\/|^data:|^blob:|\.(png|svg|json|js|ts|css|webm|mp4|wav|ogg|mp3|glb|html)$|^\.?\.?\//.test(t)) return false;
  if (/^M[\d.\s-]/.test(t) || /^[\d.\s,-]+$/.test(t)) return false;
  if (/\bvoid main\b|\bgl_[A-Z]|\b(uniform|varying|attribute|precision) |\bvec[234]\b|\bfloat [a-zA-Z_]+\s*[=;(,)]|#include|#define|\bsmoothstep\(|\bmix\(/.test(t)) return false; // GLSL
  if (/\b(sans-serif|monospace|system-ui|-apple-system)\b/.test(t)) return false; // a font stack
  if (/^[a-z][a-zA-Z0-9]*[:.|/#]\{|^[a-z][a-zA-Z0-9]{0,5}[:.|/#]\s*$|\}[:|/#]\{/.test(s.trim())) return false; // a cache key: "mirror:{id}", "fw:"
  if (/;/.test(t) && /:/.test(t)) return false; // CSS declarations
  if (/^[a-z][a-z0-9]*([A-Z][a-z0-9]*)+$/.test(t)) return false; // camelCase
  if (/^[A-Z][a-z0-9]+([A-Z][a-z0-9]*)+$/.test(t)) return false; // PascalCase (ArrowLeft, KeyA)
  if (/^[a-z0-9]+([-_][a-z0-9]+)+$/.test(t)) return false; // kebab-case, snake_case
  if (/^[A-Z0-9_]+$/.test(t) && t.length > 1 && /_/.test(t)) return false; // CONSTANTS
  if (/^(Key[A-Z]|Digit\d|Numpad|Arrow|F\d+$)/.test(t)) return false;
  // (A word may hold an apostrophe or a hyphen: "Owl's Breath", "Comet's Tail", "get-ups left".)
  if (/[A-Za-z][A-Za-z’'-]+\s+[A-Za-z0-9]/.test(t)) return true;
  // Two words or more, or a capitalised word ("Garage", "Close"), or a sentence's punctuation.
  if (/[A-Za-z]{2,}[\s\u00a0]+[A-Za-z0-9]/.test(t) || /[A-Za-z][\s\u00a0]*[.!?:,][\s\u00a0]*$/.test(t)) return true;
  if (/^[A-Z][a-z’']+$/.test(t)) return true;
  // A word set beside a slot ("{metres} down", "{n} behind"): a figure with its word.
  if (/\{[^}]*\}/.test(s) && /\}[\s ]+[a-z]{2,}|[a-z]{2,}[\s ]+\{/.test(s.replace(/\{[^}]*\}/g, '{}'))) return true;
  return false;
}

/** Words in a string: whitespace tokens with a letter or digit (a slot is one). */
export const wordCount = (s: string): number => s.replace(/\{[^}]*\}/g, ' X ').split(/[\s\u00a0]+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;

function fnChain(n: ts.Node): string {
  const out: string[] = [];
  for (let p: ts.Node | undefined = n.parent; p; p = p.parent) {
    let name: string | undefined;
    if ((ts.isFunctionDeclaration(p) || ts.isMethodDeclaration(p) || ts.isClassDeclaration(p) || ts.isGetAccessor(p) || ts.isSetAccessor(p)) && p.name) name = p.name.getText();
    else if (ts.isConstructorDeclaration(p)) name = 'constructor';
    else if (ts.isVariableDeclaration(p) && ts.isIdentifier(p.name) && (p.initializer && (ts.isArrowFunction(p.initializer) || ts.isFunctionExpression(p.initializer) || ts.isObjectLiteralExpression(p.initializer) || ts.isArrayLiteralExpression(p.initializer) || ts.isCallExpression(p.initializer) || ts.isAsExpression(p.initializer)))) name = p.name.text;
    else if (ts.isPropertyDeclaration(p) && ts.isIdentifier(p.name)) name = p.name.text;
    else if (ts.isPropertyAssignment(p) && (ts.isArrowFunction(p.initializer) || ts.isFunctionExpression(p.initializer)) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name))) name = p.name.text;
    if (name) out.unshift(name);
  }
  return out.join('.');
}

/** The outermost `+` chain a string node belongs to, or the node itself. */
function topOfConcat(n: ts.Node): ts.Node {
  let cur = n;
  while (cur.parent && ts.isBinaryExpression(cur.parent) && cur.parent.operatorToken.kind === ts.SyntaxKind.PlusToken) cur = cur.parent;
  while (cur.parent && ts.isParenthesizedExpression(cur.parent)) cur = cur.parent;
  return cur;
}

function isStringish(n: ts.Node): boolean {
  return ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n);
}

/** Flatten a `+` chain into text with slots. */
function flatten(n: ts.Expression, slots: string[], checker: ts.TypeChecker | null, figs: { v: boolean }): string {
  if (ts.isParenthesizedExpression(n)) return flatten(n.expression, slots, checker, figs);
  if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) return flatten(n.left, slots, checker, figs) + flatten(n.right, slots, checker, figs);
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
  if (ts.isTemplateExpression(n)) {
    let s = n.head.text;
    for (const sp of n.templateSpans) {
      s += slot(sp.expression, slots, checker, figs) + sp.literal.text;
    }
    return s;
  }
  return slot(n, slots, checker, figs);
}

function slot(e: ts.Expression, slots: string[], checker: ts.TypeChecker | null, figs: { v: boolean }): string {
  const src = e.getText().replace(/\s+/g, ' ');
  slots.push(src);
  let num = false;
  if (checker) {
    try {
      const t = checker.getTypeAtLocation(e);
      num = (t.flags & ts.TypeFlags.NumberLike) !== 0 || (t.isUnion() && t.types.every((x) => (x.flags & ts.TypeFlags.NumberLike) !== 0));
    } catch {
      num = false;
    }
  }
  if (num || /\b(fmt|clock|ordinal|toFixed|nb\(|pct)\b/.test(src)) figs.v = true;
  return `{${src.length > 40 ? `${src.slice(0, 37)}...` : src}}`;
}

/** Why a string expression is (or is not) a player's: 'sure:<why>', 'likely:<why>' or null. */
function judge(top: ts.Node, text: string, deckFile: boolean): string | null {
  const p = top.parent;
  if (!p) return null;
  // (Round 10, the deck2 lane: code a player never reads. A CSS rule set as a style element's text; a branch inside a
  // shader's template; a key built for a cache or a tile, "tile = 'fine ' + ci", "key += 'c' + n + ','".)
  if (/[#.a-zA-Z][^{]*\{[^}]*:[^}]*;/.test(text)) return null;
  for (let a: ts.Node | undefined = top.parent; a; a = a.parent) if (ts.isTemplateExpression(a) && /\bvec[234]\b|\bgl_[A-Z]|\buniform |\bmix\(|\bsmoothstep\(/.test(a.getText())) return null;
  if (ts.isBinaryExpression(p) && p.right === top && (p.operatorToken.kind === ts.SyntaxKind.EqualsToken || p.operatorToken.kind === ts.SyntaxKind.PlusEqualsToken) && /^(key|tile|id|cls|k|cacheKey)$/.test(p.left.getText())) return null;
  // (A set or a list of key codes, "Space" and "Enter" as KeyboardEvent.code names them, is code: a keycap's word is
  // the deck's.)
  const KEY_CODE = /^(Space|Enter|NumpadEnter|Escape|Backspace|Tab|Key[A-Z]|Digit\d|Arrow[A-Za-z]+|Equal|Minus|Period|Comma|Bracket(Left|Right)|Numpad[A-Za-z]+|Shift(Left|Right)?|[A-Z])$/;
  if (ts.isArrayLiteralExpression(p) && p.parent && ts.isNewExpression(p.parent) && p.elements.every((e) => (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) && KEY_CODE.test(e.text))) return null;
  if (ts.isCallExpression(p) && ts.isPropertyAccessExpression(p.expression) && /^(has|add|delete)$/.test(p.expression.name.text) && KEY_CODE.test(text)) return null;
  // A button's label chosen by a branch (`b9(ctx, 'primary', armed ? `Confirm ${n} Gifts` : `Fit for ${n} Gifts`)`).
  let up: ts.Node = top;
  while (up.parent && (ts.isConditionalExpression(up.parent) || ts.isParenthesizedExpression(up.parent)) && up !== (ts.isConditionalExpression(up.parent) ? up.parent.condition : null)) up = up.parent;
  if (up !== top && up.parent) {
    const q = up.parent;
    if (ts.isCallExpression(q) && ts.isIdentifier(q.expression) && q.expression.text === 'b9' && q.arguments.indexOf(up as ts.Expression) === 2) return readsAsWords(text) ? 'sure:a button label' : null;
    if (ts.isPropertyAssignment(q) && ts.isIdentifier(q.name) && q.name.text === 'label' && q.parent.parent && ts.isCallExpression(q.parent.parent) && ts.isIdentifier(q.parent.parent.expression) && /^(btn|b9)$/.test(q.parent.parent.expression.text)) return readsAsWords(text) ? 'sure:a button label' : null;
  }
  // Code positions.
  if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isExternalModuleReference(p) || ts.isImportTypeNode(p) || ts.isLiteralTypeNode(p)) return null;
  if (ts.isCaseClause(p) && p.expression === top) return null;
  if (ts.isElementAccessExpression(p) && p.argumentExpression === top) return null;
  if ((ts.isPropertyAssignment(p) || ts.isPropertySignature(p) || ts.isPropertyDeclaration(p) || ts.isMethodDeclaration(p) || ts.isEnumMember(p)) && p.name === top) return null;
  if (ts.isComputedPropertyName(p)) return null;
  if (ts.isEnumMember(p)) return null;
  if (ts.isBinaryExpression(p)) {
    const k = p.operatorToken.kind;
    if (k === ts.SyntaxKind.EqualsEqualsEqualsToken || k === ts.SyntaxKind.ExclamationEqualsEqualsToken || k === ts.SyntaxKind.EqualsEqualsToken || k === ts.SyntaxKind.ExclamationEqualsToken || k === ts.SyntaxKind.InKeyword || k === ts.SyntaxKind.InstanceOfKeyword) return null;
    if (k === ts.SyntaxKind.EqualsToken && p.right === top) {
      const l = p.left.getText();
      if (/\.(textContent|innerText|innerHTML|title|placeholder|ariaLabel|alt|value|ariaValueText)$/.test(l)) return 'sure:set as text';
      if (/\.(className|id|style\.|dataset\.|src|href|type|role|name|lang|dir)|style\.[a-zA-Z]+$|\.dataset\.[a-zA-Z]+$/.test(l)) return null;
    }
  }
  if (ts.isTypeOfExpression(p)) return null;
  // Call arguments.
  let call: ts.CallExpression | ts.NewExpression | null = null;
  let argI = -1;
  if ((ts.isCallExpression(p) || ts.isNewExpression(p)) && p.arguments) {
    argI = p.arguments.indexOf(top as ts.Expression);
    if (argI >= 0) call = p;
  }
  if (call) {
    const callee = call.expression;
    const name = ts.isPropertyAccessExpression(callee) ? callee.name.text : ts.isIdentifier(callee) ? callee.text : '';
    const recv = ts.isPropertyAccessExpression(callee) ? callee.expression.getText() : '';
    if (name === 'h') return argI >= 2 ? 'sure:a kid of h()' : null;
    // (A keycap's or a pad button's second argument is its class list, and a press() names a button by its id.)
    if ((name === 'kbd' || name === 'padBtn') && argI >= 1) return null;
    if (name === 'press') return null;
    if (name === 'sr' || name === 'kbd' || name === 'srWithName' || name === 'notP' || name === 'payoff' || name === 'reward') return `sure:${name}()`;
    if (name === 'str' || name === 'toast' || name === 'announce' || ((name === 'set' || name === 'say' || name === 'show') && /Txt|txt|word|Word|label|Label|line|Line|hint|Hint|notice|Notice/.test(recv))) return readsAsWords(text) || /\{/.test(text) ? `sure:${name}()` : null;
    if (name === 'setAttribute') {
      if (argI === 0) return null;
      const a = call.arguments?.[0];
      if (a && (ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a)) && TEXT_ATTRS.has(a.text)) return `sure:the ${a.text} attribute`;
      return null;
    }
    if (name === 'kbdIcon' || name === 'padBtn' || name === 'padStick') return argI >= 1 || name !== 'kbdIcon' ? `sure:${name}()` : null;
    // A kit9 button's words (b9(ctx, rank, label, opts)): the three-word bar reads these.
    if (name === 'b9') return argI === 2 && readsAsWords(text) ? 'sure:a button label' : null;
    if (name === 'btn' || name === 'button9' || name === 'pill9') return null; // its options are read by key
    if (/^console$/.test(recv)) return null;
    // (A generic name is code on a class list, a map or a store, and a helper of the screen's own elsewhere:
    // rank.ts add('place', `${n} behind you`, xp).)
    if (GENERIC_CALLS.has(name) && !/classList|dataset|style|[Pp]arams|Map$|map$|Set$|set$|[Cc]ache|[Ss]torage|headers|seen|Seen|done|keys|Keys/.test(recv)) {
      /* fall through to the shape */
    } else if (CODE_CALLS.has(name)) return null;
    if (/^(classList|dataset|style)$/.test(ts.isPropertyAccessExpression(callee) ? callee.expression.getText().split('.').pop() ?? '' : '')) return null;
  }
  // Under a key.
  if (ts.isPropertyAssignment(p) && p.initializer === top) {
    const key = ts.isIdentifier(p.name) || ts.isStringLiteral(p.name) ? p.name.text : '';
    // A button's label: `label` in the options of dom.ts btn() (and the round 9 kit's b9 opts).
    const host = p.parent.parent;
    if (key === 'label' && host && (ts.isCallExpression(host) || ts.isNewExpression(host))) {
      const cn = ts.isPropertyAccessExpression(host.expression) ? host.expression.name.text : ts.isIdentifier(host.expression) ? host.expression.text : '';
      if (/^(btn|b9|button|pill|pill9|chip)$/.test(cn)) return readsAsWords(text) || /\{/.test(text) ? 'sure:a button label' : null;
    }
    // (A copy file's record is keyed by ids: hint.ts TEXT's `dash: 'Dash: spend a lantern...'`.)
    // (Round 10: a plural set's form names its entry too, "hud.lantern.sr.one", so a bar can read the entry's id.)
    const outer = p.parent.parent && ts.isPropertyAssignment(p.parent.parent) && (ts.isIdentifier(p.parent.parent.name) || ts.isStringLiteral(p.parent.parent.name)) ? `${p.parent.parent.name.text}.` : '';
    if (deckFile) return readsAsWords(text) ? `sure:a copy file (${outer}${key})` : null;
    if (TEXT_KEYS.has(key) && !CODE_KEYS.has(key)) return readsAsWords(text) || (/\{/.test(text) && /[A-Za-z]{2}/.test(text)) ? `sure:the ${key} key` : null;
    // (A key that holds an id elsewhere holds words here when the value is a sentence of three words or more.)
    if (CODE_KEYS.has(key) && !TEXT_KEYS.has(key)) return wordCount(text) >= 3 && readsAsWords(text) ? `likely:the ${key} key, a sentence` : null;
    return readsAsWords(text) ? `likely:the ${key || 'computed'} key` : null;
  }
  if (deckFile) return readsAsWords(text) ? 'sure:a copy file' : null;
  // A tier's numeral, added to a sentence (missions.ts ROMAN: "Hit 40 m/s (III)").
  if (/^\s*\((I|II|III|IV|V)\)\s*$/.test(text)) return 'likely:a numeral added to a line';
  if (ts.isReturnStatement(p)) return readsAsWords(text) ? 'likely:returned' : null;
  if (ts.isConditionalExpression(p)) return readsAsWords(text) ? 'likely:a branch' : null;
  if (ts.isArrayLiteralExpression(p)) {
    // (A list of key names or ids, "Space" among them, is code: most of its strings are.)
    const sib = p.elements.filter((e) => ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)).map((e) => (e as ts.StringLiteral).text);
    if (sib.length >= 3 && sib.filter((x) => !readsAsWords(x)).length * 2 >= sib.length) return null;
    return readsAsWords(text) ? 'likely:in a list' : null;
  }
  if (ts.isVariableDeclaration(p)) return readsAsWords(text) ? 'likely:a const' : null;
  if (ts.isArrowFunction(p)) return readsAsWords(text) ? 'likely:returned' : null;
  if (ts.isBinaryExpression(p) && (p.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken || p.operatorToken.kind === ts.SyntaxKind.BarBarToken)) return readsAsWords(text) ? 'likely:a fallback' : null;
  if (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.PlusEqualsToken) return readsAsWords(text) ? 'likely:appended' : null;
  if (ts.isCallExpression(p) || ts.isNewExpression(p)) return readsAsWords(text) ? 'likely:an argument' : null;
  if (ts.isTemplateSpan(p)) return null; // a part inside another template: the template is listed
  return readsAsWords(text) ? 'likely:other' : null;
}

/** Is a plural chosen at this string (`=== 1 ? 'x' : 'xs'` around it, or a plural helper)? */
function pluralAt(top: ts.Node): boolean {
  const src = top.getText();
  if (/===?\s*1\s*\?/.test(src) || /\bplural\(|\bpl\(|\bs\(n\)/.test(src)) return true;
  const p = top.parent;
  if (p && ts.isConditionalExpression(p) && /===?\s*1\b|!==?\s*1\b|>\s*1\b/.test(p.condition.getText())) return true;
  return false;
}

export interface Inventory {
  strings: Str[];
  files: number;
  /** Strings left out because they read as code; kept for the cross-check (a rendered chunk they explain). */
  coded: Array<{ id: string; text: string }>;
}

/** Every string a player can read in src/ (and index.html's few). */
export function inventory(root = ROOT, typed = true): Inventory {
  const files = walk(resolve(root, 'src'));
  let checker: ts.TypeChecker | null = null;
  let program: ts.Program | null = null;
  if (typed) {
    program = ts.createProgram(files, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, strict: true, noEmit: true, skipLibCheck: true, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'], types: [], resolveJsonModule: true, allowSyntheticDefaultImports: true });
    checker = program.getTypeChecker();
  }
  const strings: Str[] = [];
  const coded: Inventory['coded'] = [];
  for (const abs of files) {
    const file = rel(root, abs);
    const sf = program?.getSourceFile(abs) ?? ts.createSourceFile(abs, readFileSync(abs, 'utf8'), ts.ScriptTarget.ES2022, true);
    // (Round 10, W1: every file of the copy deck, src/ui/deck/, beside the old copy files.)
    const deckFile = COPY_FILES.includes(file) || file.startsWith('src/ui/deck/');
    const closed = /^src\/(sim|bot|data)\//.test(file);
    // (No audio text reaches a screen but the sled sounds' names: the jukebox and the probe are the readers.)
    const devFile = DEV_FILES.has(file) || (/^src\/audio\//.test(file) && file !== 'src/audio/sledsounds.ts');
    const seen = new Set<ts.Node>();
    const visit = (n: ts.Node): void => {
      if (isStringish(n)) {
        const top = topOfConcat(n);
        if (!seen.has(top)) {
          seen.add(top);
          const slots: string[] = [];
          const figs = { v: false };
          const isConcat = top !== n || ts.isBinaryExpression(top);
          const text = isConcat || ts.isTemplateExpression(top) ? flatten(top as ts.Expression, slots, checker, figs) : (n as ts.StringLiteral).text;
          // (Round 10, the deck2 lane: markup and an id built with a slot are code wherever they are set, "<svg ...>"
          // as innerHTML, "ch{month}orn" as an id.)
          const codeShape = /^\s*</.test(text) || /^[a-z]{1,6}\{[^}]*\}[a-z]{0,8}$/.test(text.trim());
          const verdict = codeShape ? null : judge(top, text, deckFile);
          const { line } = sf.getLineAndCharacterOfPosition(top.getStart(sf));
          const id = `${file}:${line + 1}`;
          if (verdict && wordCount(text) > 0) {
            const fn = fnChain(top);
            const rule = FN_RULES.find((r) => r.file.test(file) && r.fn.test(fn));
            const fsc = FILE_SCREEN[file];
            const screen: Screen[] = rule ? rule.s : fsc ? fsc.s : closed ? ['data'] : /^src\/render\//.test(file) ? ['world'] : /^src\/audio\//.test(file) ? ['shared'] : ['shared'];
            const screenHow: Str['screenHow'] = rule ? 'function' : fsc ? fsc.how : 'guess';
            const [sure, why] = verdict.split(/:(.*)/s) as ['sure' | 'likely', string];
            strings.push({
              id,
              file,
              line: line + 1,
              fn,
              text,
              slots,
              kind: isConcat ? 'concat' : ts.isTemplateExpression(top) ? 'template' : 'literal',
              figures: figs.v,
              plural: pluralAt(top),
              words: wordCount(text),
              screen,
              screenHow,
              moment: rule?.moment ?? MOMENT[screen[0]],
              sure,
              why,
              deck: deckFile,
              closed,
              dev: devFile || rule?.dev === true,
            });
          } else if (/[A-Za-z]/.test(text)) coded.push({ id, text });
        }
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  // index.html: the page's title, its description and the boot screen's words.
  const html = resolve(root, 'index.html');
  if (existsSync(html)) {
    const src = readFileSync(html, 'utf8');
    const lines = src.split(/\r?\n/);
    const add = (t: string, i: number, why: string): void => {
      // (Round 10: a `%deck:<id>%` is the deck's word, src/ui/deck/boot.ts, written in by vite.config.ts deckHtml.)
      if (/^%deck:[\w.]+%$/.test(t)) return;
      strings.push({ id: `index.html:${i + 1}`, file: 'index.html', line: i + 1, fn: '', text: t, slots: [], kind: 'literal', figures: false, plural: false, words: wordCount(t), screen: ['loading'], screenHow: 'file', moment: 'the boot screen and the browser tab', sure: 'sure', why, deck: false, closed: false, dev: false });
    };
    lines.forEach((l, i) => {
      const tt = /<title>([^<]+)<\/title>/.exec(l);
      if (tt) add(tt[1], i, 'the page title');
      const d = /name="description" content="([^"]+)"/.exec(l);
      if (d) add(d[1], i, 'the page description');
      for (const m of l.matchAll(/<(?:b|span)[^>]*>([^<]*[A-Za-z][^<]*)<\/(?:b|span)>/g)) add(m[1], i, 'the boot screen');
    });
  }
  return { strings, files: files.length, coded };
}

// ---------------------------------------------------------------- the captures

export interface Rendered {
  /** Where it was captured: "r9 desk mid-5-title", "r10 phone 02-hud-first-9s". */
  shot: string;
  text: string;
}

/**
 * Every visible chunk in the captures of today's screens: round 9's last bars capture (r9-truth.js on the feel pass,
 * shots/r9/feelui/bars/after: the titles, the rooms and two mid-20 results at every save stage), round 10's review
 * texts, and this lane's own captures of whole runs (r10-words-runs.js). shots/r9/truth/ is left out: its parts are
 * from round 9's milestone 0 (23 November), the screens before round 9 rebuilt them.
 */
export function renderedTexts(main = MAIN): Rendered[] {
  const out: Rendered[] = [];
  for (const form of ['desk', 'phone']) {
    const p = `${main}/shots/r9/feelui/bars/after/${form}.json`;
    if (existsSync(p)) {
      const j = JSON.parse(readFileSync(p, 'utf8')) as { shots: Record<string, { chunks?: Array<{ t: string }>; controls?: Array<{ aria?: string; text?: string }> }> };
      for (const [k, s] of Object.entries(j.shots)) {
        for (const c of s.chunks ?? []) out.push({ shot: `r9 ${form} ${k}`, text: c.t });
        for (const c of s.controls ?? []) if (c.aria && c.aria !== c.text) out.push({ shot: `r9 ${form} ${k} (aria)`, text: c.aria });
      }
    }
    const q = `${main}/shots/r10/review/${form}-screens.json`;
    if (existsSync(q)) {
      const raw = readFileSync(q, 'utf8');
      const i = raw.indexOf('"{');
      try {
        const j = JSON.parse(JSON.parse(raw.slice(i).trim())) as { texts: Record<string, string | null> };
        for (const [k, v] of Object.entries(j.texts)) for (const l of (v ?? '').split('\n')) if (l.trim()) out.push({ shot: `r10 ${form} ${k}`, text: l });
      } catch {
        /* a review file that is not there yet */
      }
    }
  }
  // This lane's captures (r10-words-runs.js): every screen at each save stage, and a whole ride's HUD.
  const dir = `${main}/shots/r10/words/raw`;
  if (existsSync(dir)) {
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      const raw = readFileSync(`${dir}/${f}`, 'utf8');
      const i = raw.search(/"\{|\{"/);
      if (i < 0) continue;
      let j: { shots?: Record<string, { nodes?: string[]; aria?: string[] }>; hud?: { seen: Array<{ t: string }> } };
      try {
        const p = JSON.parse(raw.slice(i).trim());
        j = typeof p === 'string' ? JSON.parse(p) : p;
      } catch {
        continue;
      }
      const tag = f.replace(/\.json$/, '');
      for (const [k, s] of Object.entries(j.shots ?? {})) {
        for (const n of s.nodes ?? []) out.push({ shot: `w10 ${tag} ${k}`, text: n.replace(/^\[(sr|inert)\] (\[inert\] )?/, '') });
        for (const a of s.aria ?? []) out.push({ shot: `w10 ${tag} ${k} (aria)`, text: a });
      }
      for (const x of j.hud?.seen ?? []) if (!x.t.startsWith('[line] ')) out.push({ shot: `w10 ${tag} ride`, text: x.t.replace(/^\[sr\] /, '') });
    }
  }
  return out;
}

/** A string, ready to match a rendered chunk: lower case, curly quotes straightened, spaces folded. */
export const norm = (s: string): string =>
  s
    .replace(/[\u2018\u2019\u00b4]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u00a0\u202f\s]+/g, ' ')
    .replace(/\u2026/g, '...')
    .trim()
    .toLowerCase();

const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export interface Matcher {
  str: Str;
  re: RegExp;
  /** The static parts, for a chunk that is only a piece of a sentence the DOM split. */
  parts: string[];
}

export function matchers(strings: readonly Str[]): Matcher[] {
  return strings.map((s) => {
    const bits = norm(s.text).split(/\{[^}]*\}/);
    // (A slot may be empty: `${m.doubled ? ', doubled' : ''}`.)
    const re = new RegExp(`^${bits.map(esc).join('(.*?)')}$`);
    return { str: s, re, parts: bits.map((b) => b.trim()).filter((b) => b.length > 0) };
  });
}

/** Names from data a chunk may be: The Twelve, the mountains, stages, ghosts' handles and the like. */
export function looksLikeData(t: string): boolean {
  const n = t.trim();
  if (!/[A-Za-z]/.test(n)) return true; // a figure, a glyph, a separator
  if (/^[a-z0-9]+(_[a-z0-9]+)+$|^[a-z]+\d+$|^[A-Z][a-z]+[A-Z][a-z]+$|^[a-z]+[A-Z][a-z]+\d*$/.test(n)) return true; // ghost handles: vik_rides, avalanche29, CocoaAvalanche
  if (/^[+\-−]?[\d,.:]+\s?(m|s|km|m\/s|%|x|×|XP|°)?$/.test(n)) return true;
  if (/^(st|nd|rd|th|x\d+|×\d+)$/i.test(n) || /^\d+(st|nd|rd|th)$/.test(n)) return true;
  return false;
}

/** A chunk made of two listed strings set side by side ("Hit 40 m/s" and " (III)"). */
function twoPieces(n: string, ms: readonly Matcher[]): string[] | null {
  const one = (x: string): Matcher | undefined => ms.find((m) => (m.str.slots.length ? m.re.test(x) : norm(m.str.text) === x));
  for (let i = n.indexOf(' '); i > 0; i = n.indexOf(' ', i + 1)) {
    const a = one(n.slice(0, i).trim());
    if (!a) continue;
    const b = one(n.slice(i).trim());
    if (b) return [a.str.id, b.str.id];
  }
  return null;
}

export interface Cover {
  how: 'exact' | 'template' | 'part' | 'data' | 'coded' | 'missed';
  ids: string[];
}

/** How a rendered chunk is accounted for by the listed strings. */
export function cover(t: string, ms: readonly Matcher[], coded: ReadonlyMap<string, string>): Cover {
  const n = norm(t).replace(/[.]{2}$/, '.');
  if (!n) return { how: 'data', ids: [] };
  const exact = ms.filter((m) => m.parts.length && !m.str.slots.length && norm(m.str.text) === n);
  if (exact.length) return { how: 'exact', ids: exact.map((m) => m.str.id) };
  const tpl = ms.filter((m) => m.str.slots.length && m.parts.length && m.re.test(n));
  if (tpl.length) return { how: 'template', ids: tpl.slice(0, 5).map((m) => m.str.id) };
  if (looksLikeData(t)) return { how: 'data', ids: [] };
  // A piece of a sentence the DOM split over nodes ("Rider Rank" beside "25"), or a sentence that holds a piece.
  const part = ms.filter((m) => m.parts.some((p) => p.length >= 4 && (p === n || (n.length >= 6 && (p.includes(n) || n.includes(p)) && Math.min(p.length, n.length) / Math.max(p.length, n.length) > 0.34))));
  if (part.length) return { how: 'part', ids: part.slice(0, 5).map((m) => m.str.id) };
  const two = twoPieces(n, ms);
  if (two) return { how: 'part', ids: two };
  const c = coded.get(n);
  if (c) return { how: 'coded', ids: [c] };
  return { how: 'missed', ids: [] };
}

// ---------------------------------------------------------------- the table

export function byScreen(strings: readonly Str[]): Array<{ screen: Screen; strings: number; sure: number; templates: number; figures: number; words: number; deck: number; closed: number; guesses: number }> {
  const rows = new Map<Screen, { screen: Screen; strings: number; sure: number; templates: number; figures: number; words: number; deck: number; closed: number; guesses: number }>();
  for (const s of strings) {
    if (s.dev) continue;
    const sc = s.screen[0];
    const r = rows.get(sc) ?? { screen: sc, strings: 0, sure: 0, templates: 0, figures: 0, words: 0, deck: 0, closed: 0, guesses: 0 };
    r.strings++;
    if (s.sure === 'sure') r.sure++;
    if (s.slots.length) r.templates++;
    if (s.figures) r.figures++;
    r.words += s.words;
    if (s.deck) r.deck++;
    if (s.closed) r.closed++;
    if (s.screenHow === 'guess') r.guesses++;
    rows.set(sc, r);
  }
  return [...rows.values()].sort((a, b) => b.strings - a.strings);
}

function main(): void {
  const argv = process.argv.slice(2);
  const opt = (k: string, d: string): string => {
    const i = argv.indexOf(`--${k}`);
    return i >= 0 ? argv[i + 1] : d;
  };
  const out = opt('out', OUT);
  const quiet = argv.includes('--quiet');
  mkdirSync(out, { recursive: true });
  const t0 = Date.now();
  const inv = inventory();
  const live = inv.strings.filter((s) => !s.dev);
  const rows = byScreen(inv.strings);
  const total = rows.reduce((a, r) => ({ strings: a.strings + r.strings, sure: a.sure + r.sure, templates: a.templates + r.templates, figures: a.figures + r.figures, words: a.words + r.words, deck: a.deck + r.deck, closed: a.closed + r.closed, guesses: a.guesses + r.guesses }), { strings: 0, sure: 0, templates: 0, figures: 0, words: 0, deck: 0, closed: 0, guesses: 0 });
  const md: string[] = [];
  md.push('| Screen | Strings | Sure | Templates | With figures | Words | In a copy file | Closed data | Screen guessed |');
  md.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const r of rows) md.push(`| ${r.screen} | ${r.strings} | ${r.sure} | ${r.templates} | ${r.figures} | ${r.words} | ${r.deck} | ${r.closed} | ${r.guesses} |`);
  md.push(`| **all** | **${total.strings}** | ${total.sure} | ${total.templates} | ${total.figures} | ${total.words} | ${total.deck} | ${total.closed} | ${total.guesses} |`);
  const dev = inv.strings.filter((s) => s.dev);
  md.push('');
  md.push(`Dev-only strings left out: ${dev.length} (${[...new Set(dev.map((s) => s.file))].join(', ')}).`);
  // The cross-check.
  const ms = matchers(inv.strings);
  const codedMap = new Map(inv.coded.map((c) => [norm(c.text), c.id] as [string, string]));
  const rendered = renderedTexts();
  const tally: Record<Cover['how'], number> = { exact: 0, template: 0, part: 0, data: 0, coded: 0, missed: 0 };
  const missed = new Map<string, { text: string; shots: string[] }>();
  const codedHits = new Map<string, { text: string; id: string; shots: number }>();
  const uniq = new Map<string, Cover>();
  for (const r of rendered) {
    const key = norm(r.text);
    let c = uniq.get(key);
    if (!c) {
      c = cover(r.text, ms, codedMap);
      uniq.set(key, c);
    }
    tally[c.how]++;
    if (c.how === 'missed') {
      const m = missed.get(key) ?? { text: r.text, shots: [] };
      if (m.shots.length < 4) m.shots.push(r.shot);
      missed.set(key, m);
    }
    if (c.how === 'coded') {
      const m = codedHits.get(key) ?? { text: r.text, id: c.ids[0], shots: 0 };
      m.shots++;
      codedHits.set(key, m);
    }
  }
  const uTally: Record<Cover['how'], number> = { exact: 0, template: 0, part: 0, data: 0, coded: 0, missed: 0 };
  for (const c of uniq.values()) uTally[c.how]++;
  writeFileSync(`${out}strings.json`, JSON.stringify({ made: new Date().toISOString(), files: inv.files, count: live.length, dev: dev.length, byScreen: rows, strings: inv.strings }, null, 1));
  writeFileSync(`${out}missed.json`, JSON.stringify({ rendered: rendered.length, unique: uniq.size, tally, uniqueTally: uTally, missed: [...missed.values()], coded: [...codedHits.values()] }, null, 1));
  writeFileSync(`${out}by-screen.md`, `${md.join('\n')}\n`);
  if (!quiet) {
    console.log(`r10-words: ${inv.files} files, ${live.length} player strings (${total.words} words), ${dev.length} dev-only, in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    console.log(md.join('\n'));
    console.log(`\nThe captures: ${rendered.length} chunks, ${uniq.size} distinct. Accounted for, distinct: ${uTally.exact} exact, ${uTally.template} by a template, ${uTally.part} as part of a string, ${uTally.data} figures or names from data, ${uTally.coded} by a string the script read as code; ${uTally.missed} missed.`);
    for (const m of [...missed.values()].slice(0, 60)) console.log(`  missed: "${m.text}"  (${m.shots[0]})`);
    for (const m of [...codedHits.values()].slice(0, 40)) console.log(`  read as code but shown: "${m.text}"  (${m.id})`);
    console.log(`\nWritten: ${out}strings.json, by-screen.md, missed.json`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) main();
