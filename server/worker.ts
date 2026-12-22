import { dailyKey } from '../src/sim/mountains';
import { handle } from './service';
import { d1Store, type D1 } from './store';

// The service as a Cloudflare Worker (wrangler.toml, README.md).

interface Env {
  DB: D1;
  /** The pages that may call it, comma between. */
  ORIGINS: string;
  LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> };
}

/** A shared run is kept this long after it was last shared; a day's board, a week. */
const RUN_DAYS = 180;
const BOARD_DAYS = 7;
const DAY_MS = 86_400_000;

export default {
  fetch(req: Request, env: Env): Promise<Response> {
    const limit = env.LIMIT;
    return handle(req, d1Store(env.DB), { origins: env.ORIGINS.split(',').map((s) => s.trim()), allow: limit ? async (key) => (await limit.limit({ key })).success : undefined });
  },
  async scheduled(_: unknown, env: Env): Promise<void> {
    const now = Date.now();
    await d1Store(env.DB).sweep(now - RUN_DAYS * DAY_MS, dailyKey(new Date(now - BOARD_DAYS * DAY_MS)));
  },
};
