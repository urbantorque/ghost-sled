import { PAGES, pageAt } from './almanac';

// The spine's save fields (round 8, milestone 3): their shapes, the readers merge() runs them through, and the
// one-time seeding of a save made before the spine. Every field is optional and written only once it holds
// something, as `twelve` was added (round 7): an old save loads unchanged and writes back in its own shape until it
// earns something new. A reader never throws: a value it cannot read is dropped and the rest kept.
//
// Kept apart from save.ts so the systems (rank.ts, flame.ts) can share the
// shapes without importing the store.
//
// Pure: no DOM, render or audio imports.

/** Rider Rank: total experience, and the Almanac's pages opened (each page's reward is opened on the results). */
export interface RankSave {
  /** How far up the one track the save stands. Its medals set it (medals.ts trackAt); before December 2026 experience did. */
  xp: number;
  claimed: number;
  /** The medals the track's start is worth beside those held: a save from before the medals keeps its step (absent: it has
   *  not settled a run under them yet). */
  carry?: number;
  /** What today's races have given in medals, day by day, in all. */
  day?: number;
  /** Round 9 (M3): rewards told that no page turned in their settle gave (almanac.ts owedRewards): a new mountain's other
   *  hour on a page turned before the page held it, and its mirror once its home riders are all beaten to the line
   *  ('hour:<id>', 'mirror:<id>'). Written only once it holds one. */
  told?: string[];
}

/** A monthly chapter's progress, by month key ('2026-12'). */
export interface ChapterSave {
  xp: number;
  claimed: number;
}

/** Keep the lantern lit: days in a row with a run, the best run of days, embers held (0 or 1), days ridden in all
 *  (the seven-day calendar's place), and the last day ridden. */
export interface FlameSave {
  last: string;
  streak: number;
  best: number;
  ember: number;
  days: number;
}

/** A recent run, as the next-run goals read it: its key, finish time, stage times, the summary's counts, set
 *  pieces won, distinct named tricks and XP. */
export interface RecentRun {
  k: string;
  t: number | null;
  ss: number[];
  s: Record<string, number | boolean | string>;
  won: number;
  tricks: number;
  xp: number;
}
export const RECENT_RUNS = 5;

// ---------------------------------------------------------------- readers

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null);
const day = (v: unknown): string => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');

export function readRank(v: unknown): RankSave | null {
  if (!isObj(v)) return null;
  const xp = Math.floor(num(v.xp, 0, 1e9) ?? 0);
  // A page cannot be opened before it is turned.
  const claimed = Math.min(Math.floor(num(v.claimed, 0, PAGES) ?? 0), pageAt(xp).page);
  // (Round 9: what was told, in its known shapes, once each.)
  const told: string[] = [];
  if (Array.isArray(v.told)) for (const k of v.told as unknown[]) if (typeof k === 'string' && /^(hour|mirror):[a-z]{1,24}$/.test(k) && !told.includes(k)) told.push(k);
  const carry = num(v.carry, 0, 1000);
  const day = num(v.day, 0, 1e6);
  return xp > 0 || carry !== null ? { xp, claimed, ...(carry !== null ? { carry: Math.floor(carry) } : {}), ...(day !== null ? { day: Math.floor(day) } : {}), ...(told.length ? { told: told.slice(0, 32) } : {}) } : null;
}

export function readChapters(v: unknown): Record<string, ChapterSave> | null {
  if (!isObj(v)) return null;
  const out: Record<string, ChapterSave> = {};
  for (const [k, c] of Object.entries(v)) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(k) || !isObj(c)) continue;
    out[k] = { xp: Math.floor(num(c.xp, 0, 1e8) ?? 0), claimed: Math.floor(num(c.claimed, 0, 10) ?? 0) };
  }
  return Object.keys(out).length ? out : null;
}

export function readFlame(v: unknown, today: string): FlameSave | null {
  if (!isObj(v)) return null;
  const last = day(v.last);
  if (!last) return null;
  // A day ahead of today is a clock that was wrong: the flame is kept, its day is not.
  const f: FlameSave = {
    last: today && last > today ? today : last,
    streak: Math.floor(num(v.streak, 0, 1e5) ?? 0),
    best: Math.floor(num(v.best, 0, 1e5) ?? 0),
    ember: Math.floor(num(v.ember, 0, 1) ?? 0),
    days: Math.floor(num(v.days, 0, 1e5) ?? 0),
  };
  f.best = Math.max(f.best, f.streak);
  return f;
}

export function readRecent(v: unknown): RecentRun[] | null {
  if (!Array.isArray(v)) return null;
  const out: RecentRun[] = [];
  for (const r of v) {
    if (!isObj(r) || typeof r.k !== 'string' || !isObj(r.s)) continue;
    const s: Record<string, number | boolean | string> = {};
    for (const [k, x] of Object.entries(r.s)) if (typeof x === 'number' || typeof x === 'boolean' || typeof x === 'string') s[k] = x;
    out.push({ k: r.k, t: num(r.t, 0, 1e5), ss: Array.isArray(r.ss) ? r.ss.filter((x): x is number => typeof x === 'number' && Number.isFinite(x)).slice(0, 3) : [], s, won: Math.floor(num(r.won, 0, 99) ?? 0), tricks: Math.floor(num(r.tricks, 0, 99) ?? 0), xp: Math.floor(num(r.xp, 0, 1e5) ?? 0) });
  }
  return out.length ? out.slice(-RECENT_RUNS) : null;
}

// ---------------------------------------------------------------- a save from before the spine

/** What a save from before the spine has earned, as experience (rank.ts's rates), at most to the end of page 25:
 *  a veteran starts well along and still has half the Almanac to turn. Its pages open one a run on the next
 *  results, so the first runs on the new build each open something. */
export const SEED_PAGE_CAP = 25;

export interface SeedSource {
  runs: number;
  missionsDone: number;
  stars: number;
  medals: number;
  twelve: number;
  crowned: boolean;
}

export function seedXp(s: SeedSource, xpToPage: (n: number) => number): number {
  const xp = 30 * s.runs + 40 * s.missionsDone + 30 * s.stars + 40 * s.medals + 150 * s.twelve + (s.crowned ? 400 : 0);
  return Math.min(Math.max(0, Math.floor(xp)), xpToPage(SEED_PAGE_CAP));
}
