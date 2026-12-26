import { NARROW, WIDE } from '../sim/ghosttracks';
import { type DayRace, dailyKey } from '../sim/mountains';
import type { RunRecord } from '../sim/replay';
import type { Sim } from '../sim/sim';
import { ofDay } from './dailyboard';
import type { PoolGhostData } from './ghostdata';

// Today's Race (the second independent review, "Today's Race, for real: a reason for tomorrow"; DECISIONS 520). One hill
// and one sled for everyone, three tries, and a time to beat beside the button: a friend's, yours, and where the top half
// of the day's stored riders starts. After the third a picture says how you rode, in ten squares, and it goes to a friend
// with a link that puts them on the start line beside your ghost.
//
// Pure: no DOM, render or audio imports.

export const TRIES = 3;
/** A try is used once this long has been ridden (s) and a hand has been on the sled. Before that a start again is free. */
export const TRY_S = 10;
export const SQUARES = 10;

/** One tenth of the ride: mostly in the narrow track, a fall in it, or the rest (the wide track and open snow). */
export type Square = 'n' | 'w' | 'f';

/** The day's tries as the save keeps them. */
export interface DayTries {
  day: string;
  /** Each try's time, seconds; 0 for one that never reached the line. */
  tries: number[];
  /** The quickest one's ten squares. */
  squares?: string;
  /** How many of the day's stored riders that time beats, and how many there are. */
  beat?: number;
  of?: number;
}

/** The last day ridden before today, for the line that says how you did. */
export interface DayBefore {
  day: string;
  time: number;
  beat: number;
  of: number;
}

/** A friend's run from a link, kept so it can be raced again without it. */
export interface FriendRun {
  /** Where it is raced: a mountain's id, or 'daily:<day>'. */
  key: string;
  name: string;
  time: number;
  record: string;
}

interface DaySave {
  today?: DayTries;
  dayBefore?: DayBefore;
  friends?: FriendRun[];
}

const FRIENDS_KEPT = 8;
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const secs = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 3600;
const count = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 1000;

/** The quickest of the day's tries, seconds, or null. */
export function bestTry(t: Pick<DayTries, 'tries'> | undefined): number | null {
  const done = (t?.tries ?? []).filter((x) => x > 0);
  return done.length ? Math.min(...done) : null;
}

/** The tries used on `day`. */
export function triesOn(d: DaySave, day: string): number[] {
  return d.today?.day === day ? d.today.tries : [];
}

export function triesLeft(d: DaySave, day: string): number {
  return Math.max(0, TRIES - triesOn(d, day).length);
}

/** A new day: yesterday's best is kept for the title to say, and the tries are three again. */
export function rollDay(d: DaySave, day: string): void {
  const t = d.today;
  if (t && t.day !== day) {
    const time = bestTry(t);
    if (time !== null && t.day < day) d.dayBefore = { day: t.day, time, beat: t.beat ?? 0, of: t.of ?? 0 };
    delete d.today;
  }
  if (d.dayBefore && d.dayBefore.day >= day) delete d.dayBefore;
  const kept = (d.friends ?? []).filter((f) => !f.key.startsWith('daily:') || f.key === `daily:${day}`);
  if (kept.length) d.friends = kept;
  else delete d.friends;
}

/** A try is used from here on: counted with no time, so a page closed half way down has used it. Its place in the list. */
export function useTry(d: DaySave, day: string): number {
  rollDay(d, day);
  d.today ??= { day, tries: [] };
  if (d.today.tries.length >= TRIES) return -1;
  return d.today.tries.push(0) - 1;
}

/** What a counted try came to. The quickest keeps its squares and its place among the day's riders. */
export function settleTry(d: DaySave, day: string, at: number, time: number | null, squares: string, riders: readonly number[]): void {
  const t = d.today;
  if (!t || t.day !== day || at < 0 || at >= t.tries.length) return;
  t.tries[at] = time !== null && time > 0 ? time : 0;
  if (time !== null && bestTry(t) === time) {
    t.squares = squares;
    t.beat = riders.filter((x) => x > time).length;
    t.of = riders.length;
  }
}

/** The stored riders' times, quickest first. */
export function dayTimes(pool: readonly Pick<PoolGhostData, 'finishTick'>[]): number[] {
  return pool.flatMap((g) => (g.finishTick && g.finishTick > 0 ? [g.finishTick / 60] : [])).sort((a, b) => a - b);
}

/** The slowest time still in the quicker half of them, or null with nobody stored. */
export function topHalf(times: readonly number[]): number | null {
  return times.length ? times[Math.ceil(times.length / 2) - 1] : null;
}

/** Whole hours until the next race (midnight UTC), at least 1. */
export function hoursLeft(now: Date): number {
  return Math.max(1, 24 - now.getUTCHours());
}

/** Whether a day's last race was the one just before today's. */
export const wasYesterday = (b: DayBefore | undefined, today: string): b is DayBefore => !!b && b.day === dailyKey(new Date(Date.parse(`${today}T00:00:00Z`) - 86400000));

// ---------------------------------------------------------------- a friend's run

/** The mountain a linked run is raced on: today's race if it was of today, else the mountain it was ridden on. */
export function linkPlace<M extends { id: string; seed: number }>(rec: Pick<RunRecord, 'seed' | 'sled' | 'chaos'>, today: DayRace, named: readonly M[]): M | DayRace | null {
  if (ofDay(rec, today.tagline)) return today;
  return named.find((m) => m.seed === rec.seed) ?? null;
}

/** Keeps a friend's finished run, one a friend a place, the newest last. */
export function keepFriend(d: DaySave, f: FriendRun): void {
  const rest = (d.friends ?? []).filter((x) => !(x.key === f.key && x.name === f.name));
  d.friends = [...rest, f].slice(-FRIENDS_KEPT);
}

/** The friend to beat at a place: the slowest run still quicker than your best there, else none. */
export function friendToBeat(d: DaySave, key: string, best: number | null): FriendRun | null {
  const up = (d.friends ?? []).filter((f) => f.key === key && (best === null || f.time < best));
  return up.sort((a, b) => b.time - a.time)[0] ?? null;
}

/** Today's Race as the title, the results and the picture say it. */
export interface TodayView {
  day: string;
  /** The hill's id, and the sled everybody rides. */
  hill: string;
  sled: number;
  /** The tries used, seconds each (0 for one that never reached the line), and how many are left. */
  tries: number[];
  left: number;
  best: number | null;
  squares: string | null;
  /** The friend to beat, else the quickest you have beaten. */
  friend: { name: string; time: number } | null;
  /** Where the quicker half of the day's stored riders starts, and how many of them your best beats. */
  half: number | null;
  beat: number;
  of: number;
  before: DayBefore | null;
  /** Whole hours to the next race. */
  hours: number;
}

export function todayView(d: DaySave, daily: DayRace, times: readonly number[], now: Date): TodayView {
  const day = daily.tagline;
  const t = d.today?.day === day ? d.today : undefined;
  const best = bestTry(t);
  const key = `daily:${day}`;
  const met = (d.friends ?? []).filter((f) => f.key === key).sort((a, b) => a.time - b.time);
  const friend = friendToBeat(d, key, best) ?? met[0] ?? null;
  return {
    day,
    hill: daily.hill,
    sled: daily.sled,
    tries: [...(t?.tries ?? [])],
    left: triesLeft(d, day),
    best,
    squares: t?.squares ?? null,
    friend: friend ? { name: friend.name, time: friend.time } : null,
    half: topHalf(times),
    beat: best === null ? 0 : times.filter((x) => x > best).length,
    of: times.length,
    before: wasYesterday(d.dayBefore, day) ? d.dayBefore : null,
    hours: hoursLeft(now),
  };
}

/** What the next try is for: the friend ahead of you, the quicker half, or your own best. */
export type TodayAim = { kind: 'friend'; name: string; time: number; gap: number | null } | { kind: 'half'; time: number; gap: number | null } | { kind: 'best'; time: number } | null;

export function todayAim(v: Pick<TodayView, 'best' | 'friend' | 'half'>): TodayAim {
  const { best, friend, half } = v;
  if (friend && (best === null || friend.time < best)) return { kind: 'friend', name: friend.name, time: friend.time, gap: best === null ? null : best - friend.time };
  if (half !== null && (best === null || half < best)) return { kind: 'half', time: half, gap: best === null ? null : best - half };
  return best === null ? null : { kind: 'best', time: best };
}

// ---------------------------------------------------------------- the ten squares

/** Your ride in ten equal lengths of the mountain. */
export class SquareLog {
  private readonly narrow = new Array<number>(SQUARES).fill(0);
  private readonly wide = new Array<number>(SQUARES).fill(0);
  private readonly fell = new Array<boolean>(SQUARES).fill(false);
  /** A hand has been on the sled this run. */
  ridden = false;

  constructor(private readonly finishZ: number) {}

  step(sim: Pick<Sim, 's' | 'onTrack' | 'steerTick'>): void {
    const s = sim.s;
    const i = Math.min(SQUARES - 1, Math.max(0, Math.floor((s.z / this.finishZ) * SQUARES)));
    if (s.fall > 0 || s.crashed) this.fell[i] = true;
    else if (s.grounded && sim.onTrack === NARROW) this.narrow[i]++;
    else if (s.grounded && sim.onTrack === WIDE) this.wide[i]++;
    if (sim.steerTick > 0) this.ridden = true;
  }

  toString(): string {
    return this.narrow.map((n, i): Square => (this.fell[i] ? 'f' : n > this.wide[i] ? 'n' : 'w')).join('');
  }
}

/** The squares as a line of text for a chat, where the picture cannot go. */
export function squareText(squares: string): string {
  return [...squares].map((c) => (c === 'n' ? '\u{1F7E9}' : c === 'f' ? '\u{1F7E5}' : '\u2B1C')).join('');
}

// ---------------------------------------------------------------- the save

/** Reads what a save holds of all this; anything it cannot be is dropped. */
export function loadToday(d: DaySave, p: { today?: unknown; dayBefore?: unknown; friends?: unknown }, today: string, okRecord: (r: string) => boolean): void {
  delete d.today;
  delete d.dayBefore;
  delete d.friends;
  const t = p.today as Partial<DayTries> | null | undefined;
  if (t && typeof t === 'object' && isDay(t.day) && Array.isArray(t.tries)) {
    const tries = t.tries.slice(0, TRIES).map((x) => (secs(x) ? x : 0));
    d.today = { day: t.day, tries };
    if (typeof t.squares === 'string' && /^[nwf]{10}$/.test(t.squares)) d.today.squares = t.squares;
    if (count(t.beat) && count(t.of) && t.beat <= t.of) [d.today.beat, d.today.of] = [t.beat, t.of];
  }
  const b = p.dayBefore as Partial<DayBefore> | null | undefined;
  if (b && typeof b === 'object' && isDay(b.day) && secs(b.time)) d.dayBefore = { day: b.day, time: b.time, beat: count(b.beat) ? b.beat : 0, of: count(b.of) ? b.of : 0 };
  if (Array.isArray(p.friends)) {
    const f = (p.friends as unknown[]).flatMap((x): FriendRun[] => {
      const q = x as Partial<FriendRun> | null;
      return q && typeof q === 'object' && typeof q.key === 'string' && typeof q.name === 'string' && q.name.length > 0 && q.name.length <= 24 && secs(q.time) && typeof q.record === 'string' && okRecord(q.record) ? [{ key: q.key, name: q.name, time: q.time, record: q.record }] : [];
    });
    if (f.length) d.friends = f.slice(-FRIENDS_KEPT);
  }
  rollDay(d, today);
}
