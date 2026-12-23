import { HOME_RIDERS, ROSTER } from '../bot/roster';
import { MOUNTAINS } from '../sim/mountains';
import type { SaveData } from './save';
import { SCARVES, type Source, TRAILS, chapterPieces } from './garage';
import { readMastery } from './mastery';
import { PAINTS } from './paints';
import { tb } from '../ui/deck/books';
import { charmName, hourWords, mountainName, nm, sledName, titleName, trickName } from '../ui/deck/names';

// (22 December 2026, DECISIONS 512: medals climb this track now, not experience. medals.ts says how many a step costs;
// the pages, their rewards and what a save has claimed are as they were.)
//
// The Almanac (round 8, G4): Rider Rank's track. Every run pays experience into one rank (rank.ts), and each
// page of the Almanac is a rank with a reward on it. Fifty pages, the first ten quick and each opening something
// that changes how a run plays, then charms, mirrors, a mountain's other hour, trick flourishes, pieces of the
// garage found nowhere else, titles and modes. A monthly chapter of ten pages runs beside it, by the calendar,
// with its own themed set; old chapters stay on the shelf and can be finished any time, so nothing is ever missed
// for good.
//
// Experience is a measure, not a currency: nothing spends it. Gifts stay the garage's one currency, and a
// chapter's set is on the garage's shelf for gifts as well as in its pages.
//
// The charm pool reaches the sim as a mask (src/sim/charms.ts, SimConfig.charmPool): the starter pool, widened by
// every charm page opened. The gates a run stands (SimConfig.charmGates) open on pages 1 and 4.
//
// Pure: no DOM, render or audio imports.

// ---------------------------------------------------------------- the curve

export const PAGES = 50;

/** XP to turn page n (1-based): 300 to 840 for the first ten, then 1,080 to 2,600, then 2,800 each: about 98,000 to
 *  page 50, which the mid pilot reaches near run 190 and the novice later (scripts/playtest/r8-bars.ts measures it). */
export function pageCost(n: number): number {
  if (n <= 10) return 240 + 60 * n;
  if (n <= 30) return 1000 + 80 * (n - 10);
  return 2800;
}

/** XP from nothing to the end of page n. */
export function xpToPage(n: number): number {
  let x = 0;
  for (let i = 1; i <= Math.min(n, PAGES); i++) x += pageCost(i);
  return x;
}

/** Pages a total of XP has turned (0 to 50), and how far into the next. */
export function pageAt(xp: number): { page: number; into: number; need: number } {
  let left = Math.max(0, Math.floor(xp));
  for (let n = 1; n <= PAGES; n++) {
    const c = pageCost(n);
    if (left < c) return { page: n - 1, into: left, need: c - left };
    left -= c;
  }
  return { page: PAGES, into: 0, need: 0 };
}

// ---------------------------------------------------------------- what a page holds

/** The charms by key, with the sim's ids (src/sim/charms.ts CHARM, stable from r8-sim c20e5e4). */
export const CHARM_IDS: Readonly<Record<string, number>> = {
  slip: 0, comet: 1, kite: 2, frost: 3, star: 4, drum: 5, step: 6, stride: 7, owl: 8, hearth: 9, paper: 10, whirl: 11,
  memory: 12, festival: 13, bell: 14, spirit: 15, second: 16, feather: 17, stone: 18, bark: 19, lamp: 20, path: 21, quick: 22, wisp: 23,
};
/** The power-ups, every rider's from the first run (sim/core.ts POWER, by the charm keys they stand in for; DECISIONS 504:
 *  six you can feel in the place of twenty-four to unlock). */
export const STARTER_CHARMS: readonly string[] = ['feather', 'bark', 'kite', 'star', 'bell', 'paper'];

export type Feature = 'contracts' | 'album' | 'rival' | 'longNight' | 'trials';

export type Reward =
  | { kind: 'charm'; charm: string }
  | { kind: 'gate'; gates: 2 | 3 }
  | { kind: 'feature'; feature: Feature }
  | { kind: 'sled'; sled: number }
  | { kind: 'mirror'; mountain: string }
  | { kind: 'hour'; mountain: string }
  | { kind: 'flourish'; trick: string }
  | { kind: 'garage'; shelf: 'scarf' | 'trail' | 'paint' | 'ornament'; id: string }
  | { kind: 'title'; title: string }
  | { kind: 'gifts'; gifts: number }
  | { kind: 'legs'; legs: number }
  /** A mountain opened to ride (Lanternfall, for a rider still short of eleven of The Twelve). */
  | { kind: 'open'; mountain: string };

export interface Page {
  n: number;
  rewards: readonly Reward[];
}

const t = (title: Parameters<typeof nm>[0]): Reward => ({ kind: 'title', title: nm(title) });
const f = (trick: string): Reward => ({ kind: 'flourish', trick });

const g = (gifts: number): Reward => ({ kind: 'gifts', gifts });
const hour = (mountain: string): Reward => ({ kind: 'hour', mountain });
const mirror = (mountain: string): Reward => ({ kind: 'mirror', mountain });

/** The fifty steps medals open (medals.ts). Each is a thing to have or a way to ride: a mountain at another hour, a
 *  mountain mirrored, a sled, a trick's flourish, a piece the garage never sells, a title, gifts. (DECISIONS 512: the
 *  gates, the daily goals, the album, the rival, the Long Night and the Trials left it with the systems they opened;
 *  what took their steps came from further along, so a save's step holds everything it held. ADDED_HOURS keep theirs.) */
export const ALMANAC: readonly Page[] = (
  [
    [g(100)],
    [hour('pinecrest')],
    [t('title.rider'), f('spin')],
    [g(100)],
    [{ kind: 'sled', sled: 1 }, f('spinningTop')],
    [mirror('pinecrest')],
    [g(150)],
    [hour('frostfang')],
    [f('railGrab')],
    [mirror('frostfang'), t('title.night-rider')],
    [g(150)],
    [hour('ember')],
    [g(150)],
    [f('lanternReach')],
    [mirror('ember'), t('title.glass-walker')],
    [hour('gablefall')],
    [{ kind: 'garage', shelf: 'scarf', id: 'almanacknot' }],
    [f('paperWheel')],
    [g(150)],
    [mirror('sakura'), t('title.ash-runner')],
    [{ kind: 'open', mountain: 'lanternfall' }, f('backflip')],
    [hour('sakura')],
    [hour('oldrun'), g(200)],
    [f('craneFold')],
    [mirror('lanternfall'), t('title.petal-chaser')],
    [g(150)],
    [hour('lanternfall')],
    [{ kind: 'garage', shelf: 'trail', id: 'almanacmoth' }],
    [hour('gullhaven')],
    [f('emberTwist'), t('title.mirror-walker')],
    [g(200)],
    [f('spiritKnot')],
    [g(250)],
    [f('crosswind')],
    [g(250), t('title.trial-rider')],
    [g(150)],
    [g(200)],
    [{ kind: 'garage', shelf: 'paint', id: 'almanacdusk' }],
    [g(150)],
    [t('title.pathfinder'), g(200)],
    [g(200)],
    [{ kind: 'garage', shelf: 'scarf', id: 'almanacveil' }],
    [g(150)],
    [g(200)],
    [g(300), t('title.old-hand')],
    [{ kind: 'garage', shelf: 'trail', id: 'almanacember' }],
    [g(300)],
    [g(300)],
    [g(300)],
    [t('title.lantern-keeper'), { kind: 'garage', shelf: 'trail', id: 'almanackeeper' }],
  ] as Reward[][]
).map((rewards, i) => ({ n: i + 1, rewards }));

/** The steps the systems that left the ladder opened on. A save past one still has what it opened (a Trial's link rides,
 *  the Long Night keeps its best), and nothing on a screen counts toward them. */
const FEATURE_STEP: Readonly<Record<Feature, number>> = { contracts: 2, album: 3, rival: 6, longNight: 10, trials: 35 };
const LEGS_STEPS: ReadonlyArray<readonly [step: number, legs: number]> = [[10, 3], [22, 6], [33, 10]];

/** Pages opened (claimed) on a save. */
export function pagesOpened(d: Pick<SaveData, 'rank'>): number {
  return Math.max(0, Math.min(PAGES, Math.floor(d.rank?.claimed ?? 0)));
}

/** Every reward on the pages opened so far. */
export function rewardsOpened(d: Pick<SaveData, 'rank'>): Reward[] {
  return ALMANAC.slice(0, pagesOpened(d)).flatMap((p) => p.rewards);
}

/** The charm pool the Almanac has opened, as the sim's 24-bit mask (SimConfig.charmPool). */
export function almanacPool(d: Pick<SaveData, 'rank'>): number {
  let m = 0;
  for (const k of STARTER_CHARMS) m |= 1 << CHARM_IDS[k];
  for (const r of rewardsOpened(d)) if (r.kind === 'charm') m |= 1 << CHARM_IDS[r.charm];
  return m >>> 0;
}

/** Charm gates a run stands (SimConfig.charmGates): one near the start, the second from page 1, the third from page 4.
 *  (Round 12, the window: the first stands at 110 m, or where charms.ts FIRST_GATE_Z puts it, Lanternfall's at 575 m
 *  from a save's run 2.) */
export function almanacGates(d: Pick<SaveData, 'rank'>): 1 | 2 | 3 {
  const n = pagesOpened(d);
  return n >= 4 ? 3 : n >= 1 ? 2 : 1;
}

export function featureOpen(d: Pick<SaveData, 'rank'>, feature: Feature): boolean {
  return pagesOpened(d) >= FEATURE_STEP[feature];
}

/** A mirror opens on its page, or once every one of The Twelve who calls that mountain home has fallen in a duel:
 *  a mountain you have finished with gives you its mirror (and Lanternfall's, after the King, is somewhere to go).
 *  Round 9 (DECISIONS 397): a new mountain has no page and none of The Twelve at home; its mirror opens once its three
 *  home riders are beaten to the line (its mastery board's row), told on that run's results (owedRewards). */
export function mirrorOpen(d: Pick<SaveData, 'rank' | 'twelve'>, mountain: string): boolean {
  if (rewardsOpened(d).some((r) => r.kind === 'mirror' && r.mountain === mountain)) return true;
  if (told(d, `mirror:${mountain}`)) return true;
  const mi = MOUNTAIN_ORDER.indexOf(mountain);
  const home = ROSTER.filter((r) => r.home === mi);
  return home.length > 0 && home.every((r) => d.twelve?.beaten.includes(r.key));
}

const MOUNTAIN_ORDER = ['pinecrest', 'frostfang', 'ember', 'sakura', 'lanternfall'];

/** Round 9: a new mountain's home riders (bot/roster.ts HOME_RIDERS) and how many of them a save has beaten to the line
 *  there (its mastery board's rider row), or null for a mountain whose mirror opens another way (the five's). */
export function homeRiders(d: Pick<SaveData, 'mastery'>, mountain: string): { beaten: number; of: number } | null {
  const mi = MOUNTAINS.findIndex((m) => m.id === mountain);
  const home = HOME_RIDERS.filter((r) => r.home === mi);
  if (mi < 0 || home.length === 0) return null;
  const held = readMastery(d.mastery?.[mountain]).riders;
  return { beaten: home.filter((r) => held.includes(r.key)).length, of: home.length };
}

/** Round 9 (M3): the new mountains' other hours and the pages they joined. A save that had turned a page before it held
 *  its hour is owed the hour, told once on its next results (owedRewards); the hour opens once told, never silently. */
export const ADDED_HOURS: Readonly<Record<string, number>> = { gablefall: 16, oldrun: 23, gullhaven: 29 };

/** Whether a save has been told a reward that no page turned in that settle gave it (RankSave.told: 'hour:<id>',
 *  'mirror:<id>'). */
export function told(d: Pick<SaveData, 'rank'>, key: string): boolean {
  return d.rank?.told?.includes(key) ?? false;
}

/** A reward a save is owed and has not been told: where it came from, as the results' card says it. */
export interface OwedReward {
  key: string;
  /** The Almanac's page it is on (0 for a mirror, which is a mastery board's). */
  page: number;
  from: string;
  reward: Reward;
}

/** What a save is owed that no page turned on this run gives it: a new mountain's hour on a page turned before the page
 *  held it (the lowest first, one a run, as pages open one a run), and a new mountain's mirror once all its home riders
 *  are beaten to the line (every one, on the run that beat the last of them). */
export function owedRewards(d: Pick<SaveData, 'rank' | 'mastery'>): OwedReward[] {
  const out: OwedReward[] = [];
  const opened = pagesOpened(d);
  const hours = Object.entries(ADDED_HOURS)
    .filter(([m, page]) => page <= opened && !told(d, `hour:${m}`))
    .sort((a, b) => a[1] - b[1]);
  if (hours.length) {
    const [m, page] = hours[0];
    // (Round 9, the main lane: the card names its book, not the page's rank, which sat over the bar's own rank as a
    // second, lower one: "New on Rider Rank 16" over "Rider Rank 25".)
    out.push({ key: `hour:${m}`, page, from: tb('books.reward.fromBook'), reward: { kind: 'hour', mountain: m } });
  }
  for (const m of MOUNTAINS) {
    const h = homeRiders(d, m.id);
    if (h && h.beaten >= h.of && !told(d, `mirror:${m.id}`)) out.push({ key: `mirror:${m.id}`, page: 0, from: tb('books.reward.fromRiders', { mountain: mountainName(m.id) }), reward: { kind: 'mirror', mountain: m.id } });
  }
  return out;
}

/** The page that opens Lanternfall to ride and explore (its King and the last race still wait for eleven of The
 *  Twelve): about run 40 for the mid pilot and run 70 for the novice in the bars' careers. */
export const LANTERNFALL_PAGE = 21;

/** A mountain the Almanac has opened to ride. */
export function almanacOpens(d: Pick<SaveData, 'rank'>, mountain: string): boolean {
  return rewardsOpened(d).some((r) => r.kind === 'open' && r.mountain === mountain);
}

export function hourOpen(d: Pick<SaveData, 'rank'>, mountain: string): boolean {
  // (Round 9: a new mountain's hour once its page is open and the save has been told it, ADDED_HOURS.)
  return rewardsOpened(d).some((r) => r.kind === 'hour' && r.mountain === mountain) && (ADDED_HOURS[mountain] === undefined || told(d, `hour:${mountain}`));
}

/** The Long Night's legs open (0 before page 10). */
export function legsOpen(d: Pick<SaveData, 'rank'>): number {
  const n = pagesOpened(d);
  return LEGS_STEPS.reduce((a, [step, legs]) => (n >= step ? legs : a), 0);
}

/** Titles earned, the Almanac's and the chapters'. */
export function titlesEarned(d: Pick<SaveData, 'rank' | 'chapters'>): string[] {
  const out = rewardsOpened(d).filter((r): r is Extract<Reward, { kind: 'title' }> => r.kind === 'title').map((r) => r.title);
  for (const [key, ch] of Object.entries(d.chapters ?? {})) {
    const def = chapterOf(key);
    if (def && (ch.claimed ?? 0) >= CHAPTER_PAGES) out.push(def.title);
  }
  return out;
}

/** What a reward is called on its card: the books deck's `books.reward.*` (its things named by the names deck). A screen
 *  says it in a player's words through deck/books.ts prizeWords, which reads this form. */
export function rewardName(r: Reward): string {
  switch (r.kind) {
    case 'charm':
      return tb('books.reward.charm.name', { name: charmName(r.charm) });
    case 'gate':
      return tb(r.gates === 2 ? 'books.reward.gate2.name' : 'books.reward.gate3.name');
    case 'feature':
      return tb(`books.reward.${r.feature}.name` as const);
    case 'sled':
      return r.sled === 1 ? tb('books.reward.sled.name', { name: sledName('whirl') }) : tb('books.reward.newSled.name');
    case 'mirror':
      return tb('books.reward.mirror.name', { mountain: mountainName(r.mountain) });
    case 'hour': {
      const h = hourWords(r.mountain);
      return h ? nm('hour.at', { name: mountainName(r.mountain), phrase: h.phrase }) : mountainName(r.mountain);
    }
    case 'flourish':
      return tb('books.reward.flourish.name', { trick: trickName(r.trick) });
    case 'garage':
      return [...GARAGE_EXTRAS, ...CHAPTER_EXTRAS].find((g) => g.id === r.id)?.name ?? r.id;
    case 'title':
      return tb('books.reward.title.name', { name: titleName(r.title) });
    case 'gifts':
      return tb('books.reward.gifts.name', { n: r.gifts });
    case 'legs':
      return r.legs >= 10 ? tb('books.reward.allLegs.name') : tb('books.reward.legs.name', { n: r.legs });
    case 'open':
      return tb('books.reward.open.name', { name: mountainName(r.mountain) });
  }
}

// ---------------------------------------------------------------- the garage's pieces

/** A piece the Almanac or a chapter adds to the garage, as the app lists it: a scarf, a trail, a finish or an
 *  ornament (garage.ts and paints.ts hold the looks). `page`: found only on that Almanac page (never sold).
 *  `chapter`: a chapter's set, sold for gifts from its month on and found on its pages. */
export interface GarageExtra {
  id: string;
  shelf: 'scarf' | 'trail' | 'paint' | 'ornament';
  name: string;
  blurb: string;
  price: number;
  page?: number;
  chapter?: number;
}

const extraOf = (shelf: GarageExtra['shelf'], d: { id: string; name: string; blurb: string; price: number; source: Source }): GarageExtra => ({
  id: d.id,
  shelf,
  name: d.name,
  blurb: d.blurb,
  price: d.price,
  ...(d.source.kind === 'almanac' ? { page: d.source.page } : {}),
  ...(d.source.kind === 'chapter' ? { chapter: d.source.month } : {}),
});

/** The Almanac's own pieces: things the shop never sells (pages 17, 28, 38, 42, 46 and 50). */
export const GARAGE_EXTRAS: readonly GarageExtra[] = [
  ...SCARVES.filter((s) => s.source.kind === 'almanac').map((s) => extraOf('scarf', s)),
  ...TRAILS.filter((s) => s.source.kind === 'almanac').map((s) => extraOf('trail', s)),
  ...PAINTS.filter((s) => s.source.kind === 'almanac').map((s) => extraOf('paint', s)),
].sort((a, b) => (a.page ?? 0) - (b.page ?? 0));

// ---------------------------------------------------------------- chapters

/** Pages in a chapter, and what each costs. */
export const CHAPTER_PAGES = 10;
export const CHAPTER_PAGE_XP = 1500;

export interface Chapter {
  /** 1 to 12: the calendar month it arrives in, every year. */
  month: number;
  name: string;
  line: string;
  title: string;
  /** The mountain its contracts lean on. */
  mountain: string;
}

export const CHAPTERS: readonly Chapter[] = [
  { month: 1, name: tb('books.ch.1.name'), line: tb('books.ch.1.line'), title: tb('books.ch.1.title'), mountain: 'pinecrest' },
  { month: 2, name: tb('books.ch.2.name'), line: tb('books.ch.2.line'), title: tb('books.ch.2.title'), mountain: 'frostfang' },
  { month: 3, name: tb('books.ch.3.name'), line: tb('books.ch.3.line'), title: tb('books.ch.3.title'), mountain: 'lanternfall' },
  { month: 4, name: tb('books.ch.4.name'), line: tb('books.ch.4.line'), title: tb('books.ch.4.title'), mountain: 'sakura' },
  { month: 5, name: tb('books.ch.5.name'), line: tb('books.ch.5.line'), title: tb('books.ch.5.title'), mountain: 'ember' },
  { month: 6, name: tb('books.ch.6.name'), line: tb('books.ch.6.line'), title: tb('books.ch.6.title'), mountain: 'frostfang' },
  { month: 7, name: tb('books.ch.7.name'), line: tb('books.ch.7.line'), title: tb('books.ch.7.title'), mountain: 'ember' },
  { month: 8, name: tb('books.ch.8.name'), line: tb('books.ch.8.line'), title: tb('books.ch.8.title'), mountain: 'sakura' },
  { month: 9, name: tb('books.ch.9.name'), line: tb('books.ch.9.line'), title: tb('books.ch.9.title'), mountain: 'pinecrest' },
  { month: 10, name: tb('books.ch.10.name'), line: tb('books.ch.10.line'), title: tb('books.ch.10.title'), mountain: 'lanternfall' },
  { month: 11, name: tb('books.ch.11.name'), line: tb('books.ch.11.line'), title: tb('books.ch.11.title'), mountain: 'pinecrest' },
  { month: 12, name: tb('books.ch.12.name'), line: tb('books.ch.12.line'), title: tb('books.ch.12.title'), mountain: 'lanternfall' },
];

/** The chapter key of a day ('2026-12-03' to '2026-12'). */
export function chapterKey(day: string): string {
  return /^\d{4}-\d{2}/.test(day) ? day.slice(0, 7) : '';
}

export function chapterOf(key: string): Chapter | null {
  const m = /^\d{4}-(\d{2})$/.exec(key);
  return m ? (CHAPTERS[Number(m[1]) - 1] ?? null) : null;
}

/** A chapter's set: its ornament, which looks like its month (garage.ts), sold for gifts from its month on and found
 *  on its page. (Round 8's were one pattern list and two colour lists turned, so they repeated the shop; a chapter's
 *  third piece was a paint, the piece least seen at race distance. Round 9, G6: its scarf and its trail are cut; four
 *  critic rounds could not tell the months' scarves apart, and a blind critic matched a third of the months' trails to
 *  their months; a chapter is its ornament and its title.) */
export function chapterSet(month: number): GarageExtra[] {
  return [extraOf('ornament', chapterPieces(month).ornament)];
}

/** What the pages that gave a month's scarf and its trail give instead (round 9, G6): a page of gifts each, more than
 *  the pages between. */
export const CHAPTER_PAGE3_GIFTS = 100;

/** A chapter's ten pages: gifts on pages 3 and 6 (its scarf's and its trail's, until round 9), its ornament on page 8
 *  and its title on page 10; gifts between. */
export function chapterRewards(month: number, page: number): Reward[] {
  const set = chapterSet(month);
  if (page === 3 || page === 6) return [{ kind: 'gifts', gifts: CHAPTER_PAGE3_GIFTS }];
  if (page === 8) return [{ kind: 'garage', shelf: 'ornament', id: set[0].id }];
  if (page === 10) return [{ kind: 'title', title: CHAPTERS[month - 1].title }];
  return [{ kind: 'gifts', gifts: 25 + 5 * page }];
}

/** Every chapter piece, every month: what the garage must know to keep an owned one. */
export const CHAPTER_EXTRAS: readonly GarageExtra[] = CHAPTERS.flatMap((ch) => chapterSet(ch.month));

/** The months whose chapters have arrived by a day (chapters arrive from ROUND8_START: none before the game had
 *  them), at most a year back (a year holds all twelve). */
export const ROUND8_START = '2026-12';
export function monthsOpen(day: string): Set<number> {
  const now = chapterKey(day);
  const seen = new Set<number>();
  if (!now || now < ROUND8_START) return seen;
  let [y, m] = ROUND8_START.split('-').map(Number);
  const [ny, nm] = now.split('-').map(Number);
  while (y < ny || (y === ny && m <= nm)) {
    seen.add(m);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return seen;
}

/** The pieces on the garage's shelf for gifts on a day: every chapter's set from its first month on. Almanac pieces
 *  are never sold. */
export function shelfExtras(day: string): GarageExtra[] {
  const out: GarageExtra[] = [];
  for (const month of monthsOpen(day)) out.push(...chapterSet(month));
  return out;
}
