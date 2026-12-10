// Round 12 (q1, milestone 1, "say less"): the Voice. Everything that puts words on the screen in a run asks it first,
// and draws only what it grants. It grew out of the lessons' scheduler (hints.ts HintCoach): one thing shown at a time
// in a place, a gap before the next, a quiet moment, and the run each thing starts on. Its rules are Q0's speaking order
// (notes/r12-q0.md "One speaking order", DECISIONS 454):
//
// - Two places speak, the top (top centre: the pill, its race line, the combo chip, the callout line, the card) and the
//   low (the lesson, a gate's row, one rider's name, a graveyard or a marker in a quiet moment). Each holds one thing at
//   a time; a thing may ride under another (`joins`: the race line under its pill), taking no place of its own.
//   A thing may also stand beside the places (`side`: the score under the time, riders' names from run 4), counted as
//   any other.
// - At most two things with words beyond the HUD's four (the place, the clock, the lantern, pause). A pill with its line
//   counts two; so does a lesson with its chip.
// - One new thing in any 1.5 s. A thing that goes and comes back with the same words inside a second is not new; nor
//   are words changing in place. Right of way (your own fall or save, the avalanche closing under 20 m) goes at once,
//   and is never dropped in the run: it waits until it has room. Rank, not arrival, settles a tie: a thing may follow a
//   lower-ranked one that became new under half a second before it (TIE_MS), once in its 1.5 s.
// - A higher rank takes a place from a lower one once the lower has stood 0.6 s; right of way takes it at once.
// - The systems arrive run by run (arrived()).
//
// It settles once a frame (frame(), from app.ts frameRun, after the beats are routed): every ask since the last settle is weighed together
// in rank order, so rank, not arrival, settles a tie inside a frame. A state (the pill, the combo chip, a tag, the gate's
// row, the lesson) is asked every frame it wants to stand, and stands from the settle after it is granted; one not asked
// in a frame goes. A state must be asked unbroken for its `settle` before it may stand, so a flicker never spends the
// budget. An event (a callout line, a card) is asked once with what to do when granted, waits up to its `wait`, and is
// dropped to its `dest` if it never gets room. In dev the drops are kept (`drops`) with where each fact goes instead.
//
// Off (outside a run, the title, tests that never start it) the Voice grants everything at once: every speaker works as
// it did before it.

/** The top and the low hold one thing each; `side` holds none: a thing there is counted, and takes no place. */
export type Place = 'top' | 'low' | 'side';

/** What arrives on which run (arrived()). A graveyard ahead (`grave`) is a warning: it comes with the race. */
export type Sys = 'always' | 'race' | 'name' | 'grave' | 'world' | 'chatter';

export interface Ask {
  /** What it is. A state keeps its id while it stands; an event's id is its own. */
  id: string;
  place: Place;
  rank: number;
  sys?: Sys;
  /** Things with words it puts on the screen (default 1). */
  size?: number;
  /** What it says (the dev log, and its newness: digits aside, as the count reads it). */
  words?: string;
  /** ms an event may wait for room before it is dropped (0: now or never). A state waits as long as it is asked. */
  wait?: number;
  /** Where its fact goes if it is dropped (the dev log; notes/r12-q1.md "Where the drops go"). */
  dest?: string;
  /** Right of way: exempt from the 1.5 s rule, and takes its place from a lower rank at once. */
  right?: boolean;
  /** Rides under this thing (by id): stands only while it does, and takes no place of its own. */
  joins?: string;
  /** Rides under this thing whenever it stands, and holds its own place when it does not (a gate's lesson under its row,
   *  the line to the finish under the pill): the thing it rides under may come up over it in its place, whatever their
   *  ranks, and it goes on standing, alone, when that thing goes. */
  under?: string;
  /** Its wait does not run while this thing stands (a first-time card, the charm's take and an event's finale wait out
   *  the avalanche's chase, 'danger'). */
  outlasts?: string;
  /** Nothing takes its place or cuts it (its picture plays out: the mood's reveal); right of way stands beside it. */
  fixed?: boolean;
  /** It stands in a corner of its place (the avalanche's unit): right of way stands beside it, as it does beside right of
   *  way. */
  corner?: boolean;
  /** ms a state must be asked unbroken before it may stand (a flicker never stands). */
  settle?: number;
  /** What kind of thing it is ('line': a callout line), for a standing thing's hush. */
  kind?: string;
  /** While it stands, nothing new of this kind goes up but right of way (the gate's row keeps the callout line empty). */
  hush?: string;
}

/** What to do with an event: `show` when it is granted (it then stands until done()), `cut` when a higher rank takes
 *  its place after it has had its 0.6 s, `drop` when it waited out its `wait`. */
export interface Hooks {
  show: () => void;
  cut?: () => void;
  drop?: () => void;
}

/** At most this many things with words beyond the four. */
export const MAX_THINGS = 2;
/** One new thing in any this many ms. */
export const NEWS_MS = 1500;
/** A thing back with the same words inside this many ms is not new. */
export const BACK_MS = 1000;
/** A higher rank takes a place from a lower one once the lower has stood this long (fx.ts HOLD_MS). */
export const TAKE_MS = 600;
/** Rank, not arrival, settles a tie: inside the 1.5 s of a thing that became new under this long ago, a higher-ranked
 *  thing may still become new, once (the critics' first come, first served: a rider's name 0.3 s before a race's result
 *  held it out). */
export const TIE_MS = 500;
/** A race word's or a race's result's wait for the top: it outlasts one 1.5 s gap. */
export const RACE_WAIT_MS = NEWS_MS + 500;
/** A quiet moment: this long with nothing new. */
export const QUIET_MS = 3000;
/** An event that never says it has gone is let go after this long: a safety net only, longer than any card stands (a set
 *  piece's live chip stands while its verb plays, up to about half a minute). */
const EVENT_MAX_MS = 45_000;
/** Dev log length. */
const DROPS_MAX = 400;

/** Run 1 holds the race (its pill, pass lines and riders' names) until 20 s; run 2 until 6 s (the start, the field
 *  still bunched: race.ts START_TICKS); from run 3 it is there from the start. */
export const RACE_FROM_S: Readonly<Record<number, number>> = { 1: 20, 2: 6 };
/** Chatter, graveyards, markers, "1 km" and "Survived" arrive on run 3, in quiet moments only; from run 4 under the
 *  budget as any other thing. */
export const WORLD_RUN = 3;
export const WORLD_FREE_RUN = 4;

/** A gate's row stands from this many seconds out at the sled's speed (archtags.ts), and never nearer than ROW_MIN_M:
 *  a sled at a crawl still has its time to read it. */
export const ROW_S = 3;
export const ROW_MIN_M = 36;
/** How far out (m) a gate's row stands at this speed (m/s). */
export function rowFrom(speed: number): number {
  return Math.max(ROW_MIN_M, speed * ROW_S);
}
/** How far out (m) the Voice keeps the news clock clear for a gate's row: its 1.5 s before the row. */
export function rowReserveFrom(speed: number): number {
  return rowFrom(speed) + Math.max(0, speed) * (NEWS_MS / 1000);
}

/** The calm place (Q3): the place steps on a change held PLACE_HOLD_MS, at most once in PLACE_GAP_MS, and not before
 *  PLACE_FROM_MS into the run (run 2 shows its grid slot till then); a place out of date for PLACE_STALE_MS steps to
 *  the one now, whether or not it has held, so it is never stale for more than about 2 s once 6 s are in. */
export const PLACE_HOLD_MS = 1000;
export const PLACE_GAP_MS = 2000;
export const PLACE_FROM_MS = 6000;
export const PLACE_STALE_MS = 2000;

/**
 * Whether the place shown steps to the one wanted now (hud.ts). `shown` the place shown (-1: none yet, which shows at
 * once), `wantAt` when the place wanted last changed, `staleAt` since when the place shown has been out of date (-1:
 * it is not), `steppedAt` its last step (ms, the HUD's clock); `runMs` the run's time; `wreck`: a rider rode past your
 * wreck this frame (no hold, the gap kept).
 */
export function placeSteps(shown: number, wantAt: number, staleAt: number, steppedAt: number, runMs: number, now: number, wreck: boolean): boolean {
  if (shown < 0) return true;
  if (runMs < PLACE_FROM_MS || now - steppedAt < PLACE_GAP_MS) return false;
  return wreck || now - wantAt >= PLACE_HOLD_MS || (staleAt >= 0 && now - staleAt >= PLACE_STALE_MS);
}

/** Round 12 (q1): the Voice's clock (run ms) one frame on (app.ts frameRun): the sim's ticks since `lastTick` while it
 *  rides; while it stands at a wreck (the crash beat, 'crashed'), the frame's render time, so lines over the wreck show
 *  and waits run out (a frozen frame, the pause, adds nothing). Never back. */
export function voiceClock(at: number, tick: number, lastTick: number, riding: boolean, renderMs: number): number {
  return at + (riding ? Math.max(0, tick - lastTick) * (1000 / 60) : Math.max(0, renderMs));
}

/** A first charm gate nearer the start than this (m) holds the start (the start's run-in: today's gates stand at
 *  110 m); one farther out is past it, and the run starts as any other, its reveal, its 'go' and its race card at the
 *  start. (Wave B's f2 moves the first gate to 450 to 650 m.) */
export const HOLD_GATE_M = 150;

/** The z of the run's first charm gate when it offers something and stands inside the start's run-in (HOLD_GATE_M):
 *  the start hold waits for it (app.ts liftStart). Else -1: no hold. */
export function holdGateZ(sim: { readonly charmGates?: ReadonlyArray<{ readonly z: number; readonly offers: readonly number[] }> }): number {
  const g = sim.charmGates?.[0];
  return g && g.z < HOLD_GATE_M && g.offers.some((o) => o >= 0) ? g.z : -1;
}

/** The ranks (Q0's table, notes/r12-q0.md "Ranks"; this lane's changes said in notes/r12-q1.md "The Voice's rules"). */
export const RANK = {
  danger: 100,
  fall: 90,
  row: 88,
  lesson: 85,
  piece: 80,
  chase: 79,
  reveal: 78,
  first: 75,
  take: 72,
  raceCard: 70,
  raceWord: 65,
  pillLine: 62,
  stage: 60,
  paid: 55,
  chip: 50,
  score: 45,
  landing: 40,
  toLine: 38,
  pill: 35,
  news: 33,
  grave: 32,
  name: 30,
  best: 15,
  world: 12,
  line: 10,
  chatter: 8,
} as const;

/** Where a dropped fact goes (the dev log's words; notes/r12-q1.md "Where the drops go"). */
// (Ids, not words: the dev log prints them, notes/r12-q1.md "Where the drops go" says each in words.)
export const DEST = {
  results: 'dest.results',
  details: 'dest.details',
  detailsPoints: 'dest.detailsPoints',
  detailsRun: 'dest.detailsRun',
  race: 'dest.race',
  splits: 'dest.splits',
  runCard: 'dest.runCard',
  howTo: 'dest.howTo',
  pill: 'dest.pill',
  place: 'dest.place',
  combo: 'dest.combo',
  dot: 'dest.dot',
  later: 'dest.later',
  none: 'dest.none',
} as const;

/** The count's newness: a thing's words, digits aside. */
export function newsKey(id: string, words: string | undefined): string {
  return `${id}|${(words ?? '').replace(/[0-9][0-9,.]*/g, '#').replace(/\s+/g, ' ').trim()}`;
}

/** Whether a system has arrived on this run (1-based) at `s` seconds in, in a quiet moment or not. */
export function arrived(sys: Sys | undefined, run: number, s: number, quiet: boolean): boolean {
  switch (sys) {
    case 'race':
    case 'name':
    case 'grave':
      return s >= (RACE_FROM_S[run] ?? 0);
    case 'world':
    case 'chatter':
      return run >= WORLD_FREE_RUN || (run >= WORLD_RUN && quiet);
    default:
      return true;
  }
}

interface Stand {
  ask: Ask;
  since: number;
  key: string;
  hooks: Hooks | null;
  /** A state asked since the last settle. */
  asked: boolean;
}

interface Wait {
  ask: Ask;
  first: number;
  hooks: Hooks | null;
  asked: boolean;
  /** Its newness (newsKey), and the words it was worked out from: a speaker may ask with one Ask it rewrites. */
  key: string;
  words: string | undefined;
}

export interface Drop {
  /** Run ms. */
  t: number;
  id: string;
  words: string;
  dest: string;
  why: 'room' | 'arrival' | 'cut';
}

/** The settle's order: the higher rank first, then the oldest. */
function byRank(a: Wait, b: Wait): number {
  return b.ask.rank - a.ask.rank || a.first - b.first;
}

/** Whether `s` rides under the thing `id` (joined to it, or under it while it stands). */
function rides(s: Stand, id: string): boolean {
  return s.ask.joins === id || s.ask.under === id;
}

const NOTHING = (): void => undefined;

export class Voice {
  /** In a run: off, every ask is granted at once. */
  on = false;
  /** The run (1-based: a save's first ride is 1). */
  run = 1;
  /** Run ms, as of the last settle. */
  t = 0;
  /** When the last new thing came (run ms). */
  lastNew = -1e9;
  /** Dev: what was dropped, and where its fact goes. */
  readonly drops: Drop[] = [];
  /** Dev: kept (the dev server only; app.ts sets it). */
  log = false;
  /** A points Trial or a score mission is in force: the running score is said (reached.ts scoreSaid). */
  points = false;
  /** Q3's report (hud.ts keeps it): from 6 s in, the run's time, the time the place shown was out of date, and its
   *  longest stretch (ms). */
  readonly place = { ms: 0, staleMs: 0, longestMs: 0 };
  private readonly stand = new Map<string, Stand>();
  private readonly wait = new Map<string, Wait>();
  /** When each thing last went (by newsKey), for "back with the same words is not new". */
  private readonly gone = new Map<string, number>();
  /** A lesson known to be coming (its rank): new things under it wait (Q0: the Voice keeps the budget for it). */
  private reserved = 0;
  private reservedAsk = 0;
  /** The rank of what opened the 1.5 s now running, and whether a higher one has already followed it (TIE_MS). */
  private newsRank = 0;
  private newsOver = false;
  /** Scratch, kept so a settle allocates nothing: the settle's order, what an ask would take, what a grant takes. */
  private readonly order: Wait[] = [];
  private readonly out: Stand[] = [];
  private readonly gives: Stand[] = [];
  private readonly riders: Stand[] = [];

  /** A run begins: nothing stands. */
  start(run: number, points = false): void {
    this.on = true;
    this.run = Math.max(1, Math.round(run));
    this.points = points;
    this.t = 0;
    this.lastNew = -1e9;
    this.newsRank = 0;
    this.newsOver = false;
    this.stand.clear();
    this.wait.clear();
    this.gone.clear();
    this.reserved = 0;
    this.reservedAsk = 0;
    this.drops.length = 0;
    this.place.ms = this.place.staleMs = this.place.longestMs = 0;
  }

  /** The run is over (the results, the title): everything is granted at once again. */
  stop(): void {
    this.on = false;
    this.stand.clear();
    this.wait.clear();
    this.reserved = 0;
    this.reservedAsk = 0;
  }

  /** The run goes on after a revive (app.ts revive): on again with the run's number, clock, news, drops and place report
   *  as they were. Nothing stands (stop cleared it), so each speaker asks again. */
  resume(): void {
    this.on = true;
  }

  /** Nothing new for QUIET_MS. */
  get quiet(): boolean {
    return this.t - this.lastNew >= QUIET_MS;
  }

  /** Whether a thing stands. */
  stands(id: string): boolean {
    return !this.on || this.stand.has(id);
  }

  /** What holds a place (its id), or null. */
  holder(place: Place): string | null {
    return this.holderAsk(place)?.id ?? null;
  }

  /** What holds a place (its ask), or null. */
  holderAsk(place: Place): Readonly<Ask> | null {
    if (place === 'side') return null;
    for (const s of this.stand.values()) if (s.ask.place === place && this.hostOf(s.ask) === undefined) return s.ask;
    return null;
  }

  /** Things with words standing now. */
  get count(): number {
    let n = 0;
    for (const s of this.stand.values()) n += s.ask.size ?? 1;
    return n;
  }

  /**
   * A state asks to stand this frame: true while it stands. A standing state's words may change in place (not new).
   * Asked for the first time (or after a frame unasked) it waits for the next settle. The speaker may ask with one Ask
   * it rewrites from frame to frame: what stands is a copy.
   */
  state(a: Ask): boolean {
    if (!this.on) return true;
    const s = this.stand.get(a.id);
    if (s) {
      s.asked = true;
      const o = s.ask;
      if (a.words !== undefined && a.words !== o.words) {
        s.ask = { ...a };
        s.key = newsKey(a.id, a.words);
      } else if (a.rank !== o.rank || a.size !== o.size || a.joins !== o.joins || a.under !== o.under || a.place !== o.place || a.hush !== o.hush || a.kind !== o.kind || a.right !== o.right) s.ask = { ...a, words: o.words };
      return true;
    }
    const w = this.wait.get(a.id);
    if (w) {
      if (w.words !== a.words) {
        w.words = a.words;
        w.key = newsKey(a.id, a.words);
      }
      w.ask = a;
      w.asked = true;
    } else this.wait.set(a.id, { ask: a, first: this.t, hooks: null, asked: true, key: newsKey(a.id, a.words), words: a.words });
    return false;
  }

  /**
   * A standing thing asks to change its words in place (the pill's rider): true when it may now. Read as the count
   * reads it, a change of words is a new thing, so it waits for the 1.5 s rule; right of way never waits.
   */
  change(id: string, words: string, right = false): boolean {
    if (!this.on) return true;
    const s = this.stand.get(id);
    if (!s) return false;
    const key = newsKey(id, words);
    if (key === s.key) return true;
    const fresh = !this.back(key);
    if (!right && fresh && this.t - this.lastNew < NEWS_MS && !this.ties(s.ask.rank)) return false;
    s.ask = { ...s.ask, words };
    s.key = key;
    if (fresh) this.news(s.ask.rank, right);
    return true;
  }

  /** An event asks to be said: `hooks.show` runs when it is granted (at once when the Voice is off). */
  event(a: Ask, hooks: Hooks): void {
    if (!this.on) {
      hooks.show();
      return;
    }
    // (The same thing said again while it stands is the same thing: its speaker refreshes it in place.)
    if (this.stand.has(a.id)) return;
    this.wait.set(a.id, { ask: a, first: this.t, hooks, asked: true, key: newsKey(a.id, a.words), words: a.words });
  }

  /**
   * A thing whose moment was decided elsewhere stands now (the mood's reveal, its picture already up): what holds its
   * place gives way if it ranks lower, else the thing stands beside it; over the budget, the lowest ranks under it give
   * way. It stands, counted, until done().
   */
  force(a: Ask): void {
    if (!this.on || this.stand.has(a.id)) return;
    this.wait.delete(a.id);
    const h = this.holderOf(a.place, a.id);
    if (h && h.ask.rank < a.rank && h.ask.fixed !== true) this.giveWay(h);
    let n = (a.size ?? 1) + this.count;
    while (n > MAX_THINGS) {
      let low: Stand | null = null;
      for (const s of this.stand.values()) if (s.ask.rank < a.rank && s.ask.fixed !== true && (low === null || s.ask.rank < low.ask.rank)) low = s;
      if (low === null) break;
      n -= this.giveWay(low);
    }
    const key = newsKey(a.id, a.words);
    if (!this.back(key)) this.news(a.rank, true);
    this.stand.set(a.id, { ask: { ...a }, since: this.t, key, hooks: { show: NOTHING }, asked: false });
  }

  /** An event (or a state) has gone by itself. What rode under it under `under` stands on alone. */
  done(id: string): void {
    const s = this.stand.get(id);
    if (!s) {
      this.wait.delete(id);
      return;
    }
    this.release(s);
    for (const j of this.stand.values()) if (j.ask.joins === id) this.release(j);
  }

  /** Withdraws an ask (waiting or standing) with nothing said or logged. */
  cancel(id: string): void {
    this.wait.delete(id);
    const s = this.stand.get(id);
    if (s) this.release(s);
  }

  /** A lesson or the gate's row is coming (its rank): until the next settle, new things under it wait. */
  reserve(rank: number): void {
    this.reservedAsk = Math.max(this.reservedAsk, rank);
  }

  /** Logs a drop decided by a speaker itself (a card gone stale in its queue). Callers that build an ask to log one
   *  check `log` first, so a release build makes nothing. */
  dropped(a: Pick<Ask, 'id' | 'words' | 'dest'>, why: Drop['why'] = 'room'): void {
    if (!this.on || !this.log) return;
    if (this.drops.length >= DROPS_MAX) this.drops.shift();
    const d: Drop = { t: this.t, id: a.id, words: a.words ?? a.id, dest: a.dest ?? DEST.none, why };
    this.drops.push(d);
    // (Dev server only, at the console's verbose level: each drop and where its fact goes.)
    if (import.meta.env.DEV && import.meta.env.MODE !== 'test') console.debug(`[voice] drop ${d.id} "${d.words}" (${why}, ${(d.t / 1000).toFixed(1)} s) -> ${d.dest}`);
  }

  /**
   * The settle, once a frame, at `t` run ms: what was not asked goes, what waited out its time is dropped, and every ask
   * waiting is weighed in rank order (then the oldest first) for a place, the budget and the 1.5 s rule.
   */
  frame(t: number): void {
    if (!this.on) return;
    const dt = Math.max(0, t - this.t);
    this.t = t;
    this.reserved = this.reservedAsk;
    this.reservedAsk = 0;
    // (A map's entries may be deleted while it is walked: one not yet reached is skipped.)
    for (const s of this.stand.values()) {
      if (s.hooks === null) {
        if (!s.asked) this.release(s);
        else s.asked = false;
      } else if (t - s.since > EVENT_MAX_MS) this.release(s);
    }
    // Joiners whose host has gone go with it (a thing under another stands on alone).
    for (const s of this.stand.values()) if (s.ask.joins !== undefined && !this.stand.has(s.ask.joins)) this.release(s);
    const order = this.order;
    order.length = 0;
    for (const w of this.wait.values()) {
      if (w.hooks === null) {
        if (!w.asked) {
          this.wait.delete(w.ask.id);
          continue;
        }
        w.asked = false;
      } else if (dt > 0 && w.ask.outlasts !== undefined && this.stand.has(w.ask.outlasts)) w.first += dt;
      order.push(w);
    }
    order.sort(byRank);
    for (const w of order) {
      if (this.wait.get(w.ask.id) !== w || this.grant(w) || w.hooks === null) continue;
      // (Right of way is never dropped in the run: your fall's line, a save, the finish wait until they have room.)
      if (w.ask.right === true) continue;
      // An event that waited out its time is dropped to where its fact goes (it has been weighed once at least).
      if (t - w.first >= (w.ask.wait ?? 0)) {
        this.wait.delete(w.ask.id);
        this.dropped(w.ask, arrived(w.ask.sys, this.run, t / 1000, this.quiet) ? 'room' : 'arrival');
        w.hooks.drop?.();
      }
    }
    order.length = 0;
  }

  /** Whether an ask would be granted now (no change made). */
  room(a: Ask): boolean {
    if (!this.on) return true;
    return this.plan({ ask: a, first: -Infinity, hooks: null, asked: true, key: newsKey(a.id, a.words), words: a.words }) !== null;
  }

  private grant(w: Wait): boolean {
    const out = this.plan(w);
    if (out === null) return false;
    // (Copied first: giving way runs the speakers' cut hooks, which may ask again.)
    const gives = this.gives;
    gives.length = 0;
    for (const s of out) gives.push(s);
    for (const s of gives) this.displace(s);
    gives.length = 0;
    const a = w.ask;
    const fresh = !this.back(w.key);
    this.wait.delete(a.id);
    this.stand.set(a.id, { ask: { ...a }, since: this.t, key: w.key, hooks: w.hooks, asked: false });
    if (fresh) this.news(a.rank, a.right === true);
    w.hooks?.show();
    return true;
  }

  /** A new thing has come: the 1.5 s runs from now, opened by its rank; one that came inside another's is the tie's. */
  private news(rank: number, right: boolean): void {
    this.newsOver = !right && this.t - this.lastNew < NEWS_MS;
    this.lastNew = this.t;
    this.newsRank = rank;
  }

  /** Inside the 1.5 s: a thing of this rank may still become new, as a tie settled by rank (TIE_MS). */
  private ties(rank: number): boolean {
    return !this.newsOver && this.t - this.lastNew < TIE_MS && rank > this.newsRank;
  }

  /** Whether `a` (right of way or not) may take `s`'s place now. */
  private takes(s: Stand, a: Ask, right: boolean): boolean {
    return s.ask.fixed !== true && s.ask.rank < a.rank && (right || this.t - s.since >= TAKE_MS);
  }

  /** What would have to give way for this ask to stand now (an empty list: nothing), or null: it cannot stand yet. The
   *  list is scratch, good until the next plan. */
  private plan(w: Wait): Stand[] | null {
    const a = w.ask;
    const t = this.t;
    const right = a.right === true;
    if (!arrived(a.sys, this.run, t / 1000, this.quiet)) return null;
    if (w.hooks === null && t - w.first < (a.settle ?? 0)) return null;
    const fresh = !this.back(w.key);
    if (!right && fresh && a.rank < this.reserved) return null;
    if (!right && fresh && t - this.lastNew < NEWS_MS && !this.ties(a.rank)) return null;
    if (!right && a.kind !== undefined) for (const s of this.stand.values()) if (s.ask.hush === a.kind) return null;
    const out = this.out;
    out.length = 0;
    const host = this.hostOf(a);
    if (a.joins !== undefined) {
      if (host === undefined || !this.stand.has(host)) return null;
    } else if (host === undefined && a.place !== 'side') {
      const h = this.holderOf(a.place, a.id);
      // (A thing that rides under this one when it stands keeps its place: it goes under.)
      if (h && h.ask.under !== a.id) {
        // (Right of way stands beside a thing in its corner or its play, and the avalanche's corner beside right of way.)
        const beside = right && (h.ask.fixed === true || h.ask.corner === true || (a.corner === true && h.ask.right === true));
        if (!beside) {
          if (!this.takes(h, a, right)) return null;
          out.push(h);
          for (const j of this.stand.values()) if (rides(j, h.ask.id)) out.push(j);
        }
      }
    }
    // (A thing that hushes a kind clears what of that kind stands and may be taken: the gate's row and the callout line.
    // One that may not be taken, your fall's line, says its piece beside it.)
    if (a.hush !== undefined) for (const s of this.stand.values()) if (s.ask.kind === a.hush && !out.includes(s) && this.takes(s, a, right)) out.push(s);
    let n = a.size ?? 1;
    for (const s of this.stand.values()) if (!out.includes(s)) n += s.ask.size ?? 1;
    // Over the budget: the lowest ranks give way, a thing riding under another first.
    while (n > MAX_THINGS) {
      let low: Stand | null = null;
      for (const s of this.stand.values()) {
        if (out.includes(s) || s.ask.id === host || !this.takes(s, a, right)) continue;
        if (low === null) {
          low = s;
          continue;
        }
        const sj = this.hostOf(s.ask) !== undefined;
        const lj = this.hostOf(low.ask) !== undefined;
        if ((sj && !lj) || (sj === lj && s.ask.rank < low.ask.rank)) low = s;
      }
      if (low === null) return null;
      out.push(low);
      n -= low.ask.size ?? 1;
      for (const j of this.stand.values()) {
        if (rides(j, low.ask.id) && !out.includes(j)) {
          out.push(j);
          n -= j.ask.size ?? 1;
        }
      }
    }
    return out;
  }

  /** The thing `a` rides under now: what it joins, or what it is under while that stands; undefined: it holds a place. */
  private hostOf(a: Ask): string | undefined {
    if (a.joins !== undefined) return a.joins;
    return a.under !== undefined && this.stand.has(a.under) ? a.under : undefined;
  }

  private holderOf(place: Place, except: string): Stand | null {
    if (place === 'side') return null;
    for (const s of this.stand.values()) if (s.ask.place === place && s.ask.id !== except && this.hostOf(s.ask) === undefined) return s;
    return null;
  }

  /** A standing thing and what rides under it give way (force): the size given back. */
  private giveWay(s: Stand): number {
    let n = s.ask.size ?? 1;
    const riders = this.riders;
    riders.length = 0;
    for (const j of this.stand.values()) if (j !== s && rides(j, s.ask.id)) riders.push(j);
    for (const j of riders) {
      n += j.ask.size ?? 1;
      this.displace(j);
    }
    riders.length = 0;
    this.displace(s);
    return n;
  }

  /** A standing thing gives way to a higher rank: a state goes back to asking; an event is cut short. */
  private displace(s: Stand): void {
    if (this.stand.get(s.ask.id) !== s) return;
    this.release(s);
    if (s.hooks) s.hooks.cut?.();
  }

  private release(s: Stand): void {
    if (this.stand.get(s.ask.id) !== s) return;
    this.stand.delete(s.ask.id);
    this.gone.set(s.key, this.t);
    if (this.gone.size > 256) for (const [k, at] of this.gone) if (this.t - at > BACK_MS) this.gone.delete(k);
  }

  /** Back with the same words inside BACK_MS: not new. */
  private back(key: string): boolean {
    const at = this.gone.get(key);
    return at !== undefined && this.t - at <= BACK_MS;
  }

  /** Dev: what stands, for the probes (`__gs.voice`). */
  standing(): Array<{ id: string; place: Place; rank: number; size: number; words: string; since: number }> {
    return [...this.stand.values()].map((s) => ({ id: s.ask.id, place: s.ask.place, rank: s.ask.rank, size: s.ask.size ?? 1, words: s.ask.words ?? '', since: s.since }));
  }
}

/** The one Voice of the game: the overlay's speakers and the world's tags ask it (the run's frame settles it). */
export const voice = new Voice();

// (Dev server only: the probes read what stands and what was dropped, `__gsVoice`.)
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __gsVoice?: Voice }).__gsVoice = voice;
