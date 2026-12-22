// Where the service keeps things: a run by its code, and each day's best run of each rider. One interface, a store in
// memory (the tests, a trial on this machine) and one on Cloudflare's D1 (schema.sql).

export interface BoardRow {
  /** Whose run it is that day (a hash of the device's token and the day: service.ts), and the number the board calls
   *  them by. */
  rider: string;
  number: number;
  ticks: number;
  record: string;
}

export interface Store {
  keepRun(code: string, record: string, at: number): Promise<void>;
  run(code: string): Promise<string | null>;
  /** Keeps a rider's faster run of the day, and gives the ticks now kept. */
  keepBest(day: string, row: BoardRow): Promise<number>;
  top(day: string, n: number): Promise<BoardRow[]>;
  /** Riders on the day's board, and those faster than `ticks`. */
  count(day: string): Promise<number>;
  ahead(day: string, ticks: number): Promise<number>;
  /** Drops runs shared before `at` and boards of days before `day`. */
  sweep(at: number, day: string): Promise<void>;
}

export function memoryStore(): Store {
  const runs = new Map<string, { record: string; at: number }>();
  const days = new Map<string, Map<string, BoardRow>>();
  const rows = (day: string): BoardRow[] => [...(days.get(day)?.values() ?? [])].sort((a, b) => a.ticks - b.ticks);
  return {
    keepRun: async (code, record, at) => void runs.set(code, { record, at }),
    run: async (code) => runs.get(code)?.record ?? null,
    keepBest: async (day, row) => {
      const board = days.get(day) ?? new Map<string, BoardRow>();
      days.set(day, board);
      const had = board.get(row.rider);
      if (!had || row.ticks < had.ticks) board.set(row.rider, row);
      return board.get(row.rider)!.ticks;
    },
    top: async (day, n) => rows(day).slice(0, n),
    count: async (day) => rows(day).length,
    ahead: async (day, ticks) => rows(day).filter((r) => r.ticks < ticks).length,
    sweep: async (at, day) => {
      for (const [code, r] of runs) if (r.at < at) runs.delete(code);
      for (const d of days.keys()) if (d < day) days.delete(d);
    },
  };
}

/** The little of Cloudflare's D1 this uses. */
export interface D1 {
  prepare(sql: string): { bind(...v: unknown[]): { run(): Promise<unknown>; first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }> } };
}

export function d1Store(db: D1): Store {
  const one = async (sql: string, ...v: unknown[]): Promise<number> => (await db.prepare(sql).bind(...v).first<{ n: number }>())?.n ?? 0;
  return {
    keepRun: async (code, record, at) => void (await db.prepare('INSERT INTO runs (code, record, at) VALUES (?, ?, ?) ON CONFLICT (code) DO UPDATE SET at = excluded.at').bind(code, record, at).run()),
    run: async (code) => (await db.prepare('SELECT record FROM runs WHERE code = ?').bind(code).first<{ record: string }>())?.record ?? null,
    keepBest: async (day, r) => {
      await db
        .prepare('INSERT INTO daily (day, rider, number, ticks, record) VALUES (?, ?, ?, ?, ?) ON CONFLICT (day, rider) DO UPDATE SET ticks = excluded.ticks, record = excluded.record WHERE excluded.ticks < daily.ticks')
        .bind(day, r.rider, r.number, r.ticks, r.record)
        .run();
      return one('SELECT ticks AS n FROM daily WHERE day = ? AND rider = ?', day, r.rider);
    },
    top: async (day, n) => (await db.prepare('SELECT rider, number, ticks, record FROM daily WHERE day = ? ORDER BY ticks LIMIT ?').bind(day, n).all<BoardRow>()).results,
    count: (day) => one('SELECT COUNT(*) AS n FROM daily WHERE day = ?', day),
    ahead: (day, ticks) => one('SELECT COUNT(*) AS n FROM daily WHERE day = ? AND ticks < ?', day, ticks),
    sweep: async (at, day) => {
      await db.prepare('DELETE FROM runs WHERE at < ?').bind(at).run();
      await db.prepare('DELETE FROM daily WHERE day < ?').bind(day).run();
    },
  };
}
