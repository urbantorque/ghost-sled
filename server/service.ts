import { RECORD_MAX_CHARS, checkRun, riderNumber } from '../src/game/dailyboard';
import { dailyKey } from '../src/sim/mountains';
import { recordFromString } from '../src/sim/replay';
import type { Store } from './store';

// Ghost Sled's small online service: a short code for a shared run, and the Daily's board of real riders. It is not
// running anywhere: README.md in this folder says how to start it, what it costs and what it keeps. The game asks it for
// nothing until it is built with its address (src/platform/online.ts).
//
//   POST /runs            a run's record as text      -> { code }
//   GET  /runs/<code>     the record, as text
//   POST /daily/<day>     a run's record as text, x-rider: the device's token -> { place, of, rider }
//   GET  /daily/<day>     { day, of, riders: [{ rider, ticks, record }] }, fastest first
//
// One fetch handler, no framework: it runs on a Cloudflare Worker (worker.ts), on Node (local.ts) and in the tests.

export interface ServiceOptions {
  /** The pages that may call it (their origins). */
  origins: readonly string[];
  /** False when this caller has sent too much lately. Asked before anything is read or ridden. */
  allow?: (caller: string) => Promise<boolean>;
  now?: () => Date;
}

/** Riders the board hands out: more than the room lists (game/dailyboard.ts BOARD_ROWS), so a slower one has real people
 *  of their own pace to race. */
export const BOARD_TOP = 24;
/** A day's board still takes a run this long after the day ends (one begun before midnight). */
export const DAY_GRACE_MS = 15 * 60 * 1000;
const CODE_CHARS = 10;
const CODE = /^[A-Za-z0-9_-]{10}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;

async function digest(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

const base64url = (b: Uint8Array): string => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** The body as text, or null once it is over what a record can be. */
async function body(req: Request): Promise<string | null> {
  if (Number(req.headers.get('content-length') ?? 0) > RECORD_MAX_CHARS) return null;
  const t = (await req.text()).trim();
  return t.length > 0 && t.length <= RECORD_MAX_CHARS ? t : null;
}

/** The day a run sent now may be for: today's, and yesterday's for a few minutes. */
function open(day: string, now: Date): boolean {
  return day === dailyKey(now) || day === dailyKey(new Date(now.getTime() - DAY_GRACE_MS));
}

export async function handle(req: Request, store: Store, o: ServiceOptions): Promise<Response> {
  const origin = req.headers.get('origin');
  const known = origin !== null && o.origins.includes(origin);
  const headers: Record<string, string> = { vary: 'origin', 'x-content-type-options': 'nosniff', ...(known ? { 'access-control-allow-origin': origin } : {}) };
  const say = (status: number, data: unknown, cache = 'no-store'): Response => new Response(JSON.stringify(data), { status, headers: { ...headers, 'content-type': 'application/json', 'cache-control': cache } });
  if (req.method === 'OPTIONS') return new Response(null, { status: known ? 204 : 403, headers: { ...headers, 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type, x-rider', 'access-control-max-age': '86400' } });
  const [, what, id = '', more] = new URL(req.url).pathname.split('/');
  if (more !== undefined || (what !== 'runs' && what !== 'daily')) return say(404, { error: 'nothing here' });
  const now = (o.now ?? (() => new Date()))();

  if (req.method === 'GET') {
    if (what === 'runs') {
      const record = CODE.test(id) ? await store.run(id) : null;
      if (record === null) return say(404, { error: 'no such run' });
      return new Response(record, { headers: { ...headers, 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
    }
    if (!DAY.test(id)) return say(404, { error: 'no such day' });
    const [riders, of] = await Promise.all([store.top(id, BOARD_TOP), store.count(id)]);
    return say(200, { day: id, of, riders: riders.map((r) => ({ rider: r.number, ticks: r.ticks, record: r.record })) }, 'public, max-age=60');
  }

  if (req.method !== 'POST') return say(405, { error: 'not that way' });
  if (!known) return say(403, { error: 'not from there' });
  // (The caller's address is only counted against, here: it is never written down.)
  if (o.allow && !(await o.allow(req.headers.get('cf-connecting-ip') ?? 'local'))) return say(429, { error: 'too many' });

  if (what === 'runs' && id === '') {
    const record = await body(req);
    try {
      if (record === null) throw new Error('size');
      recordFromString(record);
    } catch {
      return say(400, { error: 'not a run' });
    }
    // (The same run always has the same code: sent twice, it is kept once.)
    const code = base64url(await digest(record)).slice(0, CODE_CHARS);
    await store.keepRun(code, record, now.getTime());
    return say(201, { code });
  }
  if (what === 'daily' && DAY.test(id)) {
    const token = req.headers.get('x-rider') ?? '';
    if (!TOKEN.test(token) || !open(id, now)) return say(400, { error: 'not today' });
    const raw = await body(req);
    const run = raw === null ? null : checkRun(raw, id);
    if (run === null) return say(422, { error: 'not a finish' });
    // (A rider is a new number every day: the token itself is never kept.)
    const who = await digest(`${id}/${token}`);
    const number = riderNumber(((who[0] << 24) | (who[1] << 16) | (who[2] << 8) | who[3]) >>> 0);
    const best = await store.keepBest(id, { rider: base64url(who.slice(4, 20)), number, ticks: run.ticks, record: run.record });
    const [ahead, of] = await Promise.all([store.ahead(id, best), store.count(id)]);
    return say(200, { place: ahead + 1, of, rider: number, ticks: best });
  }
  return say(404, { error: 'nothing here' });
}
