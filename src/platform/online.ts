import type { PlatformKind } from './platform';
import { withTimeout } from './backend';

// The game's side of the small online service (server/service.ts): a short code for a run you share, and the Daily's
// board of real riders. Off in every build but one made with the service's address (VITE_GHOST_SERVICE), and never on
// CrazyGames, whose own invite links and rules hold there. With it off nothing here is asked and the game is as it was:
// a link carries the whole run, and the Daily's rivals are the bots'.
//
// What is sent, and when: a run you press to share (its inputs and the rider name it is signed with, as the long link
// already carried them), and a Daily finish you press to post (its inputs alone, no name). Reading the board sends
// nothing of yours. Every answer has a limit in time, and no answer is no more than a feature missing: a share falls
// back to the long link.

/** The service this build was made for ('': none). */
export const SERVICE: string = ((): string => {
  try {
    return String(import.meta.env.VITE_GHOST_SERVICE ?? '').replace(/\/+$/, '');
  } catch {
    // (Plain Node has no import.meta.env.)
    return '';
  }
})();

export interface BoardRider {
  /** Their number for the day (the deck writes it as a name: names.ts boardName). */
  rider: number;
  ticks: number;
  record: string;
}

export interface Board {
  day: string;
  of: number;
  riders: BoardRider[];
}

export interface Posted {
  place: number;
  of: number;
  rider: number;
}

/** A share waits no longer than this for its short code: the press still counts as one for the clipboard and the share
 *  sheet, and the long link is ready. */
export const MINT_MS = 1500;
const READ_MS = 5000;
/** A post is ridden again by the service before it answers. */
const POST_MS = 10_000;
/** This device's token for the board (service.ts makes a new number of it each day). Not under `ghostsled.`: a save
 *  moved to another place takes none with it. */
export const RIDER_KEY = 'gs-rider';
const CODE = /^[A-Za-z0-9_-]{10}$/;
/** What this device has on a day's board: the number it was given there and its time. */
export const POSTED_KEY = 'gs-posted';

export interface Mine {
  day: string;
  rider: number;
  ticks: number;
}

const isRider = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1000 && (n as number) <= 9999;

export function readMine(store: Pick<Storage, 'getItem'> | null, day: string): Mine | null {
  try {
    const m = JSON.parse(store?.getItem(POSTED_KEY) ?? 'null') as Partial<Mine> | null;
    return m && m.day === day && isRider(m.rider) && Number(m.ticks) > 0 ? { day, rider: m.rider, ticks: Number(m.ticks) } : null;
  } catch {
    return null;
  }
}

export function keepMine(store: Pick<Storage, 'setItem'> | null, m: Mine): void {
  try {
    store?.setItem(POSTED_KEY, JSON.stringify(m));
  } catch {
    // (No storage: the board shows the run under its number.)
  }
}

/** This page's own storage, or null where a browser refuses it. */
export function deviceStore(): Storage | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

/** Copies words that are still on their way. Safari copies only inside the press itself, so the clipboard is given the
 *  promise there; a browser without that waits for the words and then copies them. */
export async function copySoon(words: Promise<string>): Promise<void> {
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      return await navigator.clipboard.write([new ClipboardItem({ 'text/plain': words.then((w) => new Blob([w], { type: 'text/plain' })) })]);
    } catch {
      // (Below.)
    }
  }
  await navigator.clipboard.writeText(await words);
}

/** A device's token, made at its first post. */
export function riderToken(store: Pick<Storage, 'getItem' | 'setItem'> | null, random: (b: Uint8Array) => Uint8Array = (b) => crypto.getRandomValues(b)): string {
  let had: string | null = null;
  try {
    had = store?.getItem(RIDER_KEY) ?? null;
  } catch {
    // (No storage: a new one each time.)
  }
  if (had && /^[A-Za-z0-9_-]{32}$/.test(had)) return had;
  const made = btoa(String.fromCharCode(...random(new Uint8Array(24)))).replace(/\+/g, '-').replace(/\//g, '_');
  try {
    store?.setItem(RIDER_KEY, made);
  } catch {
    // (As above.)
  }
  return made;
}

export class Online {
  constructor(
    private readonly base: string,
    private readonly ask: typeof fetch = (...a) => fetch(...a),
  ) {}

  private async send(path: string, ms: number, init?: RequestInit): Promise<Response | null> {
    const stop = new AbortController();
    const got = this.ask(this.base + path, { ...init, signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }).then((r) => (r.ok ? r : null));
    const r = await withTimeout(got, ms, null);
    if (r === null) stop.abort();
    return r;
  }

  /** A short code for a run, or null (then its long link is sent). */
  async mint(record: string): Promise<string | null> {
    const r = await this.send('/runs', MINT_MS, { method: 'POST', body: record });
    const code = r ? ((await r.json().catch(() => null)) as { code?: unknown } | null)?.code : null;
    return typeof code === 'string' && CODE.test(code) ? code : null;
  }

  /** The run a short code stands for, or null. */
  async open(code: string): Promise<string | null> {
    if (!CODE.test(code)) return null;
    const r = await this.send(`/runs/${code}`, READ_MS);
    return r ? r.text().catch(() => null) : null;
  }

  /** A day's board, or null. */
  async board(day: string): Promise<Board | null> {
    const r = await this.send(`/daily/${day}`, READ_MS);
    const b = r ? ((await r.json().catch(() => null)) as Partial<Board> | null) : null;
    if (!b || b.day !== day || !Array.isArray(b.riders)) return null;
    const riders = b.riders.filter((q) => isRider(q?.rider) && Number.isFinite(q.ticks) && q.ticks > 0 && typeof q.record === 'string');
    return { day, of: Math.max(riders.length, Math.floor(Number(b.of) || 0)), riders };
  }

  /** Posts a Daily finish (dailyboard.ts boardRecord: no name in it): its place, or null. */
  async post(day: string, record: string, token: string): Promise<Posted | null> {
    const r = await this.send(`/daily/${day}`, POST_MS, { method: 'POST', body: record, headers: { 'x-rider': token } });
    const p = r ? ((await r.json().catch(() => null)) as Partial<Posted> | null) : null;
    return p && Number(p.place) > 0 && Number(p.of) >= Number(p.place) && isRider(p.rider) ? { place: Number(p.place), of: Number(p.of), rider: p.rider } : null;
  }
}

/** The service for this build, on this platform, or null. */
export function onlineFor(kind: PlatformKind, base = SERVICE): Online | null {
  return base !== '' && kind === 'mock' ? new Online(base) : null;
}
