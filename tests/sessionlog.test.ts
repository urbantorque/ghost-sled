import { describe, expect, it } from 'vitest';
import { ENTRIES, LOG_KEY, LOG_NOW_KEY, SESSIONS, SessionLog, clearLog, readLog, sumOf, type LogStorage } from '../src/game/sessionlog';
import { entryLine, headLines, logText } from '../src/ui/logview';

// The session log (21 December 2026): what a sitting came to, kept on the device and read at `?log`.

function shop(): LogStorage & { all: Map<string, string> } {
  const all = new Map<string, string>();
  return { all, getItem: (k) => all.get(k) ?? null, setItem: (k, v) => void all.set(k, v), removeItem: (k) => void all.delete(k) };
}

const FROM = { touch: true, w: 390, h: 844, runs: 0 };
const plain = (s: string): string => s.replace(/\u00a0/g, ' ');

function sitting(store: LogStorage | null, at = 1_000_000): { log: SessionLog; wait: (s: number) => void } {
  let now = at;
  const log = new SessionLog(store, () => now, FROM);
  return { log, wait: (s) => void (now += s * 1000) };
}

describe('the session log', () => {
  it('keeps what happened, when and where, as it happens', () => {
    const s = shop();
    const { log, wait } = sitting(s);
    wait(8);
    log.add('ride', { what: 'pinecrest', n: 1 });
    wait(23.44);
    log.add('fall', { z: 412.6, what: 'tree' });
    wait(10);
    log.still(520.4);
    const [kept] = readLog(s);
    expect(kept.log).toEqual([{ t: 8, k: 'ride', what: 'pinecrest', n: 1 }, { t: 31.4, k: 'fall', z: 413, what: 'tree' }]);
    expect(kept.seen).toBe(41.4);
    expect(sumOf(kept)).toEqual({ seconds: 41.4, rides: 1, lines: 0, falls: 1, left: { run: true, z: 520 } });
  });

  it('knows a sitting left between runs from one left in a run, a wreck taken back included', () => {
    const s = shop();
    const { log } = sitting(s);
    log.add('ride', { what: 'pinecrest', n: 1 });
    log.add('wreck', { z: 700, what: 'rock' });
    expect(sumOf(readLog(s)[0]).left).toEqual({ run: false });
    log.add('resume', { z: 700 });
    expect(sumOf(readLog(s)[0]).left).toEqual({ run: true, z: 700 });
    log.add('line', { z: 1450, s: 61.23, n: 3, of: 6 });
    expect(sumOf(readLog(s)[0])).toMatchObject({ lines: 1, falls: 1, left: { run: false } });
  });

  it('writes nothing for a page that was opened and never used', () => {
    const s = shop();
    sitting(s).log.still(100);
    expect(s.all.size).toBe(0);
  });

  it('keeps the last sittings, and a full one keeps its first ride', () => {
    const s = shop();
    for (let i = 0; i < SESSIONS + 5; i++) sitting(s, 1_000_000 + i).log.add('ride', { what: 'pinecrest', n: i + 1 });
    const all = readLog(s);
    expect(all).toHaveLength(SESSIONS);
    expect(all.at(-1)!.log[0].n).toBe(SESSIONS + 5);
    const { log } = sitting(s);
    log.add('ride', { what: 'pinecrest', n: 1 });
    for (let i = 0; i < ENTRIES + 50; i++) log.add('fall', { z: i });
    const last = readLog(s).at(-1)!.log;
    expect(last).toHaveLength(ENTRIES);
    expect(last[0].k).toBe('ride');
    expect(last.at(-1)!.z).toBe(ENTRIES + 49);
  });

  it('outlives a storage that is missing, full or broken', () => {
    expect(() => sitting(null).log.add('ride')).not.toThrow();
    const full: LogStorage = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); }, removeItem: () => {} };
    expect(() => sitting(full).log.add('ride')).not.toThrow();
    const s = shop();
    s.all.set(LOG_KEY, '{"not":"a list"}');
    s.all.set(LOG_NOW_KEY, '[null, {"at":1}, 7');
    expect(readLog(s)).toEqual([]);
  });

  it('holds no name and no link, and is cleared whole', () => {
    const s = shop();
    const { log } = sitting(s);
    log.add('ride', { what: 'pinecrest', n: 1 });
    expect(Object.keys(readLog(s)[0]).sort()).toEqual(['at', 'h', 'log', 'runs', 'seen', 'touch', 'w']);
    clearLog(s);
    expect(s.all.size).toBe(0);
  });

  it('reads in plain words', () => {
    const s = shop();
    const { log, wait } = sitting(s);
    log.add('ride', { what: 'pinecrest', n: 1 });
    wait(31);
    log.add('fall', { z: 412, what: 'tree' });
    wait(60);
    log.add('line', { z: 1450, s: 91, n: 4, of: 6, said: 5 });
    const [k] = readLog(s);
    expect(k.log.map((e) => plain(entryLine(e)))).toEqual(['Set off on Pinecrest, run 1', 'Fell at 412 m: a tree', 'Finished in 1:31.0, place 4 of 6 · 5 messages shown']);
    const h = headLines(k);
    expect(plain(h.how)).toBe('Touch, 390 × 844 · New player');
    expect(plain(h.came)).toBe('Lasted 1:31 · 1 ride · 1 finish · 1 fall');
    expect(h.left).toBe('Left between runs');
    expect(plain(logText([k]))).toContain('  0:31  Fell at 412 m: a tree');
  });
});
