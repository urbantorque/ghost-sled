// The session log (21 December 2026, the owner's word: "Implement all of the improvements you suggested"). Where each
// rider fell, paused, or left, session by session, so somebody watching strangers play can read afterwards which
// second each one gave up on. The game kept nothing of the kind: only what a run did to the save.
//
// It stays on this device: this browser's own localStorage and never the platform's, whose data is carried to an
// account (platform/crazygames.ts). Nothing here is sent anywhere. It holds no name, no link and no address: a time, a
// kind of screen, and what happened at which metre. The last SESSIONS sittings are kept, and `?log` reads them
// (ui/logview.ts), with a button to clear them.
//
// Pure: no DOM, render or audio imports (the storage and the clock come in; localStore below is the browser's).

/** The sittings before this one, and this one apart: it is written on every fall and every few seconds of a run, and
 *  stays small enough to cost a frame nothing. (Never named `ghostsled.`: CrazyGames' storage takes every key so named
 *  into the player's account, crazygames.ts migrate, and this log stays on the device.) */
export const LOG_KEY = 'gs-log';
export const LOG_NOW_KEY = 'gs-log-now';
/** Sittings kept, and entries in one: a long evening's play is about 150. */
export const SESSIONS = 20;
export const ENTRIES = 240;

/**
 * What happened: a ride set off, a fall, the last fall, over the line, a pause and its end, the run left for Home or
 * begun again, the page hidden and seen again, a screen opened.
 */
export type LogKind = 'ride' | 'fall' | 'wreck' | 'line' | 'pause' | 'resume' | 'restart' | 'quit' | 'hide' | 'show' | 'open';

export interface LogEntry {
  /** Seconds since the session began. */
  t: number;
  k: LogKind;
  /** Metres down, for what happens in a run. */
  z?: number;
  /** A ride's mountain, a fall's cause, a screen's name. */
  what?: string;
  /** A ride: the save's run number, from 1. Over the line: the place. */
  n?: number;
  /** Over the line: the riders in it. */
  of?: number;
  /** Over the line, or wrecked: the run's own clock, seconds. */
  s?: number;
  /** A ride's end: how many separate messages it showed. */
  said?: number;
}

export interface LogSession {
  /** When it began, ms since 1970. */
  at: number;
  /** How the game was held: a finger or a mouse and keys, and the window's size. */
  touch: boolean;
  w: number;
  h: number;
  /** Runs the save had when it began: 0 is somebody new. */
  runs: number;
  /** The last second the game was seen open, and how far down a run it was then: a page closed without a word leaves
   *  these behind. */
  seen: number;
  seenZ?: number;
  log: LogEntry[];
}

export interface LogStorage {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

/** This browser's own storage, or null where it is refused (a private window, a frame with no storage of its own). */
export function localStore(): LogStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** The sittings kept, oldest first. A missing, broken or foreign log is no sittings. */
export function readLog(store: LogStorage | null): LogSession[] {
  return [...held(store, LOG_KEY), ...held(store, LOG_NOW_KEY)].slice(-SESSIONS);
}

function held(store: LogStorage | null, key: string): LogSession[] {
  try {
    const v: unknown = JSON.parse(store?.getItem(key) ?? '[]');
    if (!Array.isArray(v)) return [];
    return v.filter((s): s is LogSession => !!s && num(s.at) && num(s.seen) && num(s.runs) && Array.isArray(s.log)).map((s) => ({ ...s, log: s.log.filter((e) => !!e && num(e.t) && typeof e.k === 'string') }));
  } catch {
    return [];
  }
}

export function clearLog(store: LogStorage | null): void {
  try {
    store?.removeItem(LOG_KEY);
    store?.removeItem(LOG_NOW_KEY);
  } catch {
    // A browser that refuses storage kept nothing to clear.
  }
}

/** This sitting's log. Every entry is written as it happens: a tab closed on a phone gives no last word. */
export class SessionLog {
  private readonly now: LogSession;
  /** A sitting that never rode and never touched anything is not written: a page opened by a crawler or a preload. */
  private begun = false;

  constructor(
    private readonly store: LogStorage | null,
    private readonly clock: () => number,
    from: Pick<LogSession, 'touch' | 'w' | 'h' | 'runs'>,
  ) {
    this.now = { at: clock(), ...from, seen: 0, log: [] };
  }

  add(k: LogKind, more: Omit<LogEntry, 't' | 'k'> = {}): void {
    const t = this.seconds();
    const log = this.now.log;
    // (Full: the oldest goes, but never the first ride, which is the one worth reading.)
    if (log.length >= ENTRIES) log.splice(1, 1);
    const e: LogEntry = { t, k, ...more };
    if (e.z !== undefined) e.z = Math.max(0, Math.round(e.z));
    if (e.s !== undefined) e.s = Math.round(e.s * 10) / 10;
    log.push(e);
    // (The sitting before is put away as this one begins, never at a boot that comes to nothing.)
    if (!this.begun) this.put(LOG_KEY, readLog(this.store).slice(-(SESSIONS - 1)));
    this.begun = true;
    this.now.seen = t;
    this.now.seenZ = e.z;
    this.write();
  }

  /** The game is still open: called now and then in a run, so a tab that vanishes says when. */
  still(z: number): void {
    if (!this.begun) return;
    this.now.seen = this.seconds();
    this.now.seenZ = Math.round(z);
    this.write();
  }

  private seconds(): number {
    return Math.max(0, Math.round((this.clock() - this.now.at) / 100) / 10);
  }

  private write(): void {
    this.put(LOG_NOW_KEY, [this.now]);
  }

  private put(key: string, all: LogSession[]): void {
    try {
      this.store?.setItem(key, JSON.stringify(all));
    } catch {
      // Full or refused: the log is a help and never worth a run's frame or an error.
    }
  }
}

/** What one sitting comes to, for the head of its list. */
export interface LogSum {
  seconds: number;
  rides: number;
  lines: number;
  falls: number;
  /** Where it ended: in the middle of a run (metres), on the results, or on another screen. */
  left: { run: true; z: number } | { run: false };
}

export function sumOf(s: LogSession): LogSum {
  let rides = 0;
  let lines = 0;
  let falls = 0;
  let riding = false;
  let z = 0;
  for (const e of s.log) {
    if (e.k === 'ride') {
      rides++;
      riding = true;
      z = 0;
    }
    // (Rode on: from a pause, or a wreck taken back.)
    if (e.k === 'resume') riding = true;
    if (e.k === 'fall' || e.k === 'wreck') falls++;
    if (e.k === 'line') lines++;
    if (e.z !== undefined) z = e.z;
    if (e.k === 'line' || e.k === 'wreck' || e.k === 'quit') riding = false;
  }
  return { seconds: s.seen, rides, lines, falls, left: riding ? { run: true, z: s.seenZ ?? z } : { run: false } };
}
