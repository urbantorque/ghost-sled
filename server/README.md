# Ghost Sled's online service

Two things for racing real people: a short link for a run you share, and a board of real riders for each day's Daily.

**It is not running anywhere, and the published game does not use it.** The game asks for it only when it is built with
the service's address. Without that, a shared link carries the whole run and the Daily's rivals are the bots', as before.
It is never used on CrazyGames.

## What it keeps

| What | When | How long |
| --- | --- | --- |
| A shared run: its inputs, and the rider name the game made up for the save | the player presses Challenge a Friend or shares a reel | 180 days after it was last shared |
| A Daily finish: its inputs, its time and a rider number for that day | the player presses Post My Run | 7 days |

- No account, email, address or typed text. The game has no field to type a name in.
- A posted run has no name. The board calls each rider by a number ("Rider 4821") that changes every day.
- The number comes from a random token kept on the player's device. The service stores only a hash of the token and the
  day, so two days cannot be matched.
- The caller's network address is counted against the limit below and never written down by this code. Cloudflare sees it,
  as any host does, so a privacy note for players should name Cloudflare.

## Cheating

The service rides every posted run again from its inputs and keeps the time that ride took. A made-up time is refused, and
so is another day's course, other weather, a revive or a wreck. A bot that plays the game well is not caught.

## Cost

Figures read from Cloudflare's pricing pages on 21 December 2026.

- Riding a run again took 98 to 231 ms on the laptop this was written on. Cloudflare's free plan stops a request at 10 ms
  of computing, so posting to the board needs the paid plan: **$5 a month at the least**.
- The paid plan includes 30 million ms of computing a month, about 150,000 posted runs at 200 ms, and 10 million requests.
- Short links alone need no riding and may fit the free plan. That has not been tried.

## Try it on this machine

```
npx tsx server/local.ts
VITE_GHOST_SERVICE=http://localhost:4390 npx vite build --outDir dist/online
npx vite preview --outDir dist/online --port 4321
```

Everything is kept in memory and gone when it stops.

## Put it online

1. In a Cloudflare account on the paid plan: `wrangler d1 create ghost-sled`, and put the id it prints in `wrangler.toml`.
2. `wrangler d1 execute ghost-sled --remote --file server/schema.sql`
3. `wrangler deploy --config server/wrangler.toml`
4. Build the game with `VITE_GHOST_SERVICE` set to the address that prints, and publish it.
5. Tell players what is kept, in the words above.

None of these steps has been run. The D1 store has not met a real D1 database: the tests use the store in memory.
