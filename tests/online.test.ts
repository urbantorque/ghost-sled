import { describe, expect, it } from 'vitest';
import { BOARD_MAX_TICKS, boardGhosts, boardRecord, boardRefuses, checkRun, dailyChaos, riderNumber } from '../src/game/dailyboard';
import { cupChaos } from '../src/game/cup';
import { pickField } from '../src/game/field';
import { Online, RIDER_KEY, keepMine, onlineFor, readMine, riderToken } from '../src/platform/online';
import { runBot } from '../src/bot/bot';
import { dailyMountain } from '../src/sim/mountains';
import { recordFromString, recordToString, type RunRecord } from '../src/sim/replay';
import { handle } from '../server/service';
import { memoryStore, type Store } from '../server/store';

// The small online service and the game's side of it, over one fetch with no network: what each will take, what is kept,
// and that a build without the service asks for nothing.

const DAY = '2026-12-21';
const ORIGIN = 'https://sled.example';
const NOON = new Date(`${DAY}T12:00:00Z`);

/** A real finish of the day's race, on its hill and its sled, by the bot. */
const finishOf = (day: string): RunRecord => {
  const race = dailyMountain(day);
  for (let k = 1; k < 20; k++) {
    const { record, sim } = runBot(race.seed, dailyChaos(day), { skill: 0.7, seed: k, sled: race.sled, name: 'Vesper Lane' }, 60 * 60 * 5, undefined, { window: true, core: 3 });
    if (sim.finished) return record;
  }
  throw new Error('no bot finished the day');
};
const finish = finishOf(DAY);

const service = (store: Store = memoryStore(), now = NOON, allow?: (c: string) => Promise<boolean>) => {
  const seen: { method: string; path: string; body: string; headers: Headers }[] = [];
  const ask = (async (url: string, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    headers.set('origin', ORIGIN);
    seen.push({ method: init?.method ?? 'GET', path: new URL(url).pathname, body: String(init?.body ?? ''), headers });
    return handle(new Request(url, { method: init?.method, body: init?.body as string, headers }), store, { origins: [ORIGIN], now: () => now, allow });
  }) as unknown as typeof fetch;
  return { online: new Online('https://s.example', ask), seen, store };
};

const bag = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

describe('a short link', () => {
  it('stands for the whole run, and the same run always has the same code', async () => {
    const { online } = service();
    const raw = recordToString(finish);
    const code = await online.mint(raw);
    expect(code).toMatch(/^[A-Za-z0-9_-]{10}$/);
    expect(await online.mint(raw)).toBe(code);
    expect(await online.open(code!)).toBe(raw);
  });

  it('is refused for anything but a run, and for a page that is not the game', async () => {
    const { online, store } = service();
    expect(await online.mint('hello')).toBeNull();
    expect(await online.mint('A'.repeat(9000))).toBeNull();
    const other = await handle(new Request('https://s.example/runs', { method: 'POST', body: recordToString(finish), headers: { origin: 'https://other.example' } }), store, { origins: [ORIGIN] });
    expect(other.status).toBe(403);
  });

  it('is null, never a throw, where the code is unknown, malformed, or the service is down', async () => {
    const { online } = service();
    expect(await online.open('AAAAAAAAAA')).toBeNull();
    expect(await online.open('../daily/x')).toBeNull();
    const down = new Online('https://s.example', (() => Promise.reject(new Error('offline'))) as unknown as typeof fetch);
    expect(await down.mint(recordToString(finish))).toBeNull();
    expect(await down.open('AAAAAAAAAA')).toBeNull();
    expect(await down.board(DAY)).toBeNull();
    expect(await down.post(DAY, 'x', 'y')).toBeNull();
  });
});

describe('the Daily board', () => {
  it("runs one race a day: clear, with the day's own number, whoever asks", () => {
    expect(dailyChaos(DAY)).toEqual(dailyChaos(DAY));
    expect(new Set(['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23'].map((d) => dailyChaos(d).seed)).size).toBe(4);
  });

  it('keeps the time it rode itself, whatever the run claims', async () => {
    const { online, store } = service();
    const claimed = boardRecord({ ...finish, ticks: finish.ticks, score: 9_999_999, distance: 1 });
    expect(await online.post(DAY, claimed, 'a'.repeat(32))).toEqual({ place: 1, of: 1, rider: expect.any(Number) });
    const [row] = await store.top(DAY, 5);
    expect(row.ticks).toBe(checkRun(boardRecord(finish), DAY)!.ticks);
    expect(recordFromString(row.record).score).toBeLessThan(9_999_999);
  });

  it('never sends, keeps or shows a name, nor a token, nor the caller', async () => {
    const { online, seen, store } = service();
    const token = 'b'.repeat(32);
    await online.post(DAY, boardRecord(finish), token);
    const kept = JSON.stringify(await store.top(DAY, 5));
    expect(recordFromString(seen[0].body).name).toBe('Rider');
    expect(kept).not.toContain(token);
    expect(recordFromString((await store.top(DAY, 1))[0].record).name).toBe('Rider');
    expect(JSON.stringify(await online.board(DAY))).not.toContain('Vesper');
  });

  it('is a new rider every day, so nobody is followed from one to the next', async () => {
    const store = memoryStore();
    const names = new Set<number>();
    for (const day of ['2026-12-21', '2026-12-22']) {
      const { online } = service(store, new Date(`${day}T12:00:00Z`));
      names.add((await online.post(day, boardRecord(day === DAY ? finish : finishOf(day)), 'c'.repeat(32)))!.rider);
      expect((await store.top(day, 1))[0].rider).not.toContain('c'.repeat(10));
    }
    expect(names.size).toBe(2);
  });

  it("refuses another day's run, another sled, other weather, a wreck, and a day that is over", async () => {
    const { online } = service();
    const tok = 'd'.repeat(32);
    expect(boardRefuses(finish, DAY)).toBeNull();
    expect(boardRefuses(finish, '2026-12-22')).toBe('race');
    expect(boardRefuses({ ...finish, sled: (finish.sled + 1) % 6 }, DAY)).toBe('race');
    expect(boardRefuses({ ...finish, chaos: cupChaos('2026-W52') }, DAY)).toBe('race');
    expect(boardRefuses({ ...finish, ticks: BOARD_MAX_TICKS + 1 }, DAY)).toBe('long');
    // (A run without the big walls rode another mountain: DECISIONS 507.)
    expect(boardRefuses({ ...finish, tracks: undefined }, DAY)).toBe('rules');
    expect(await online.post(DAY, boardRecord({ ...finish, inputs: finish.inputs.slice(0, 3) }), tok)).toBeNull();
    const late = service(memoryStore(), new Date('2026-12-22T09:00:00Z'));
    expect(await late.online.post(DAY, boardRecord(finish), tok)).toBeNull();
    const justLate = service(memoryStore(), new Date('2026-12-22T00:05:00Z'));
    expect(await justLate.online.post(DAY, boardRecord(finish), tok)).not.toBeNull();
  });

  it('keeps one run a rider, the faster, and gives places by time', async () => {
    const store = memoryStore();
    const row = (rider: string, ticks: number) => ({ rider, number: 1000, ticks, record: 'r' });
    expect(await store.keepBest(DAY, row('a', 900))).toBe(900);
    expect(await store.keepBest(DAY, row('a', 950))).toBe(900);
    expect(await store.keepBest(DAY, row('a', 800))).toBe(800);
    await store.keepBest(DAY, row('b', 700));
    expect((await store.top(DAY, 9)).map((r) => r.ticks)).toEqual([700, 800]);
    expect([await store.count(DAY), await store.ahead(DAY, 800)]).toEqual([2, 1]);
    await store.sweep(0, '2026-12-22');
    expect(await store.count(DAY)).toBe(0);
  });

  it('asks before it rides a run: a caller over the limit costs nothing', async () => {
    const { online, store } = service(memoryStore(), NOON, async () => false);
    expect(await online.post(DAY, boardRecord(finish), 'e'.repeat(32))).toBeNull();
    expect(await store.count(DAY)).toBe(0);
  });

  it("puts its riders in the day's field, and never your own run beside you", () => {
    const riders = [
      { rider: 1111, ticks: 5000, record: boardRecord(finish) },
      { rider: 2222, ticks: 5100, record: boardRecord(finish) },
      { rider: 3333, ticks: 5200, record: 'broken' },
    ];
    expect(boardGhosts(riders, DAY, 2222).map((g) => [g.name, g.finishTick])).toEqual([['Rider\u00A01111', 5000]]);
    expect(boardGhosts(riders, '2026-12-22', null)).toEqual([]);
  });

  it('rides a real person before a bot of the same pace, and leaves the places nobody real is near to the bots', () => {
    // (One rider and copies of the ride a second apart, each its own record: only the pace and who is real differ.)
    const at = (name: string, s: number) => {
      const record = boardRecord({ ...finish, score: Math.round(s * 10) });
      return { name, score: 1, distance: finish.distance, ticks: s * 60, finishTick: s * 60, sled: 0, mood: finish.chaos.mood, event: finish.chaos.event, record };
    };
    const bots = Array.from({ length: 80 }, (_, k) => at(`Bot ${k}`, 110 + k));
    const people = [at('Rider 1111', 146.5), at('Rider 2222', 150.5), at('Rider 3333', 60)];
    const ask = (real?: ReadonlySet<string>) => pickField({ pool: [...bots, ...people], real, kind: 'daily', mood: finish.chaos.mood, event: finish.chaos.event, count: 5, anchor: 150, recent: [150, 150, 150], seed: 7, bestScore: 0, you: null, grudge: null, friend: null, key: `daily:${DAY}`, finishZ: Math.floor(finish.distance) });
    const field = ask(new Set(people.map((g) => g.record)));
    expect(field).toHaveLength(5);
    expect(field.map((f) => f.name)).toEqual(expect.arrayContaining(['Rider 1111', 'Rider 2222']));
    // The day's best is far ahead of this rider: racing them would be racing nobody.
    expect(field.map((f) => f.name)).not.toContain('Rider 3333');
    // And the race is as hard as it was.
    const mean = (f: typeof field) => f.reduce((n, g) => n + (g.time ?? 0), 0) / f.length;
    expect(Math.abs(mean(field) - mean(ask()))).toBeLessThan(4);
  });
});

describe('what the service answers', () => {
  it('is read as numbers and runs only: it can put no words of its own on the screen', async () => {
    const says = (body: unknown) => new Online('https://s.example', (async () => new Response(JSON.stringify(body))) as unknown as typeof fetch);
    const good = { rider: 1234, ticks: 5000, record: 'r' };
    expect((await says({ day: DAY, of: 9, riders: [good, { ...good, rider: 'Buy now' }, { ...good, rider: 7 }, { ...good, ticks: -1 }, null] }).board(DAY))!.riders).toEqual([good]);
    expect(await says({ day: '2026-12-20', of: 1, riders: [good] }).board(DAY)).toBeNull();
    expect(await says({ place: 1, of: 1, rider: '<b>' }).post(DAY, 'x', 'y')).toBeNull();
  });
});

describe('a build without the service', () => {
  it('has none, and no build has one on CrazyGames', () => {
    expect(onlineFor('mock', '')).toBeNull();
    expect(onlineFor('crazygames', 'https://s.example')).toBeNull();
    expect(onlineFor('mock', 'https://s.example')).toBeInstanceOf(Online);
  });

  it("makes a device's token once, and forgets a day's place the next day", () => {
    const b = bag();
    const t = riderToken(b);
    expect(t).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(riderToken(b)).toBe(t);
    expect(b.m.get(RIDER_KEY)).toBe(t);
    keepMine(b, { day: DAY, rider: riderNumber(7), ticks: 5000 });
    expect(readMine(b, DAY)).toEqual({ day: DAY, rider: 1007, ticks: 5000 });
    expect(readMine(b, '2026-12-22')).toBeNull();
    expect(readMine(null, DAY)).toBeNull();
  });
});
