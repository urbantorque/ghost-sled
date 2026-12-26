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
//   and is never dropped in the run: it waits until it has room. Rank, not arrival, settles who goes new: once the 1.5 s
//   is clear, the first thing that could go new opens a short settle (NEWS_SETTLE_MS); what is asked inside it competes,
//   and the highest goes new. A higher thing asked after it waits out the 1.5 s (DECISIONS 462). A part of a thing (a
//   wreck's pass under the crash's line, the score under what pays it) is that thing's, not new of its own.
// - A higher rank takes a place from a lower one once the lower has stood 0.6 s; right of way takes it at once.
// - The systems arrive run by run (arrived()), and a save's first two runs leave most of it unsaid (heldBack()).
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
  /** Round 12 (q2): ms after it stands that its last words come (the mood's reveal: its goal line, REVEAL_TIMING.T_GOAL),
   *  each of its lines new as the count reads them: the 1.5 s rule runs from its last. */
  tail?: number;
  /** It stands in a corner of its place (the avalanche's unit): right of way stands beside it, as it does beside right of
   *  way. */
  corner?: boolean;
  /** ms a state must be asked unbroken before it may stand (a flicker never stands). */
  settle?: number;
  /** What kind of thing it is ('line': a callout line), for a standing thing's hush. */
  kind?: string;
  /** While it stands, nothing new of this kind goes up but right of way (the gate's row keeps the callout line empty).
   *  Round 12 (q3): or of these kinds, a bar between each ('line|chip': the row where it meets the combo's chip). */
  hush?: string;
  /** ms its hush lasts from when it stands (default: as long as it stands): the first fall's card, 1.5 s. */
  hushMs?: number;
  /** It is part of the thing it joins (or rides under) while that stands, and says that thing's sequel: a wreck's pass
   *  under the crash's line, "Finish +N" and the score under the finish card, the score under its paid line, the
   *  combo's chip under its lesson. It is not new of its own: the 1.5 s rule and the news settle are not its. It is
   *  counted unless its size is 0 (the score, one of the HUD's four). */
  part?: boolean;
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
/** Rank, not arrival, settles who goes new: once the 1.5 s is clear, the first thing that could go new opens a settle
 *  this long; what is asked inside it competes, and the highest goes new at its end. A higher thing asked after it waits
 *  out the 1.5 s. No longer than the 150 ms a race word already waits (DECISIONS 462: it replaced the tie rule, which
 *  let a second new thing in inside 0.5 s). */
export const NEWS_SETTLE_MS = 150;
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
/** The seconds a save's next run holds its race, from the runs it has finished (SaveData.runs): RACE_FROM_S of the run
 *  about to start. The app's one reading of it as a run starts, for the director and the field (round 12, p1, the
 *  critic's minor 6). */
export function raceFromFor(runsDone: number): number {
  return RACE_FROM_S[Math.max(0, Math.floor(runsDone)) + 1] ?? 0;
}
/** Chatter, graveyards, markers, "1 km" and "Survived" arrive on run 3, in quiet moments only; from run 4 under the
 *  budget as any other thing. */
export const WORLD_RUN = 3;
export const WORLD_FREE_RUN = 4;

/** A gate's row stands from this many seconds out at the sled's speed (archtags.ts), and never nearer than ROW_MIN_M:
 *  a sled at a crawl still has its time to read it. */
export const ROW_S = 3;
export const ROW_MIN_M = 36;
/** Round 12 (q2, the critics' second recheck e3): the row's three seconds, reckoned as well by the time the course gives
 *  the sled to the gate from here (archtags.ts, moments.ts coastFrom: the sim's own slope, drag and friction, tucked, the
 *  fastest a sled comes without a boost), with the Voice's news settle on top, so the row stands its whole three seconds.
 *  The speed now under-reckons a sled still gathering it: run 2's start on Gullhaven read three seconds at 21 m/s, 64 m
 *  out, and was at 32 m/s and the gate 2.5 s later. A tenth more for the frames round the settle (the row stands 167 to 183
 *  ms after its due) and the coast's metre steps (a few hundredths): a straight tucked ride was 2.95 s without it. Round 12
 *  (q4): and five hundredths more for a takeoff after the due, landed late (a bot on Gablefall's second gate, 2.97 s). */
export const ROW_LEAD_S = ROW_S + (NEWS_SETTLE_MS + 150) / 1000;
/** How far out (m) a gate's row stands at this speed (m/s): its three seconds and its settle, ROW_LEAD_S. (Round 12, q4,
 *  m1b's fifth finding: three seconds at the speed now, with nothing for the settle, stood 2.95 s at a second gate,
 *  1,550 m, by touch on run 3: the probe's frame three seconds out held no tags.) */
export function rowFrom(speed: number): number {
  return Math.max(ROW_MIN_M, speed * ROW_LEAD_S);
}
/** How far out (m) the Voice keeps the news clock clear for a gate's row: its 1.5 s before the row. */
export function rowReserveFrom(speed: number): number {
  return rowFrom(speed) + Math.max(0, speed) * (NEWS_MS / 1000);
}
/** Whether a gate's row is due: `dz` metres out at `speed`, `secs` the coast's seconds to it (Infinity: not reckoned). */
export function rowDue(dz: number, speed: number, secs: number): boolean {
  return dz <= rowFrom(speed) || secs <= ROW_LEAD_S;
}
/** Whether the Voice keeps the news clock clear for a gate's row: its 1.5 s before it, by either reckoning. */
export function rowReserveDue(dz: number, speed: number, secs: number): boolean {
  return dz <= rowReserveFrom(speed) || secs <= ROW_LEAD_S + NEWS_MS / 1000;
}
/** Round 12 (q5, the critic's M1): a gate's reserve, once on, holds while its reckoning would ask for it within this many
 *  seconds. A draft's end moves the reckoning about a quarter of a second (Gablefall, a first visit's run 3: off at 0.73 s,
 *  asked again at 0.98, a race's pill up in the gap). A fall is let go by archtags.ts itself, which asks for no reserve
 *  while the rider is down: the coast from a standstill reads 5.6 s 82 m out, inside this look-ahead. */
export const ROW_RESERVE_HOLD_S = 1;
/** Whether a gate's reserve is on this frame: `held`, on last frame for this gate, holds it ROW_RESERVE_HOLD_S ahead of
 *  rowReserveDue; else it comes on as rowReserveDue asks. */
export function rowReserveOn(held: boolean, dz: number, speed: number, secs: number): boolean {
  if (!held) return rowReserveDue(dz, speed, secs);
  return rowReserveDue(dz - Math.max(0, speed) * ROW_RESERVE_HOLD_S, speed, secs - ROW_RESERVE_HOLD_S);
}

/** The calm place (Q3): the place steps on a change held PLACE_HOLD_MS, at most once in PLACE_GAP_MS, and not before
 *  PLACE_FROM_MS into the run (run 2 shows its grid slot till then); a place out of date for PLACE_STALE_MS steps to
 *  the one now, whether or not it has held, so it is never stale for more than that once 6 s are in. (DECISIONS 530: 1 s,
 *  2 s and 2 s until the field rode as a pack: "1st" stood beside "10 m to TobogganPine" while six riders went by.) */
export const PLACE_HOLD_MS = 300;
export const PLACE_GAP_MS = 700;
export const PLACE_FROM_MS = 6000;
export const PLACE_STALE_MS = 800;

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
export function voiceClock(at: number, tick: number, lastTick: number, riding: boolean, wallMs: number, crashed = true): number {
  // (Round 12, q1: at a wreck the sim stands, and the wall's time runs it, not the crash curve's slowed render: the
  // results open at wall times, CRASH_RESULTS_MS. Past the crash beat, on the results, nothing: a revive goes on from
  // where it stood. The critics' recheck n21.)
  if (riding) return at + Math.max(0, tick - lastTick) * (1000 / 60);
  return crashed ? at + Math.max(0, wallMs) : at;
}

/** A first charm gate nearer the start than this (m) holds the start (the start's run-in: most first gates stand at
 *  110 m); one farther out is past it, and the run starts as any other, its reveal, its 'go' and its race card at the
 *  start. (Lanternfall's is the one past it: from a save's run 2, inside the window, it stands at 575 m, charms.ts
 *  FIRST_GATE_Z, DECISIONS 471.) Round 11's 200 m, from timing: at the start's pace (about 30 m/s) the reveal, the
 *  gate's row 3 s out and a 1.5 s gap between them need about 200 m, so a gate nearer would crowd them (the critics'
 *  recheck n35: f2's wave B ground of 150 to 185 m holds the start, as round 11's did). */
export const HOLD_GATE_M = 200;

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
  /** Round 12 (q2): a clear named by what it jumped, the first of its kind a run: over the landing's own word, which then
   *  goes to the combo. */
  jump: 42,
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
  /** The title's Trial card, read before Ride: the Trial's name and rule (a Trial's twist toast, said as it starts). */
  trial: 'dest.trial',
  howTo: 'dest.howTo',
  pill: 'dest.pill',
  place: 'dest.place',
  combo: 'dest.combo',
  dot: 'dest.dot',
  later: 'dest.later',
  none: 'dest.none',
} as const;

/** Round 12 (q3): whether a hush (Ask.hush: one kind, or kinds with a bar between, a code token the plain-words scan
 *  leaves alone) covers `kind`. */
export function hushes(hush: string | undefined, kind: string | undefined): boolean {
  if (hush === undefined || kind === undefined || kind === '') return false;
  if (hush === kind) return true;
  for (let i = hush.indexOf(kind); i >= 0; i = hush.indexOf(kind, i + 1)) {
    const end = i + kind.length;
    if ((i === 0 || hush[i - 1] === '|') && (end === hush.length || hush[end] === '|')) return true;
  }
  return false;
}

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

/** The lessons a save's first run gives: with the jump's (right of way), all the words it needs. (23 December 2026: and
 *  the boost's, which a first run asks for only while it holds a power caught from a ghost (hints.ts `fire`): an avalanche
 *  was held to the line with nothing said of how to set it off.) */
const FIRST_RUN_IDS: ReadonlySet<string> = new Set(['lesson:steer', 'lesson:crouch', 'lesson:back', 'lesson:tracks', 'lesson:dash', 'danger']);
/** What run 2 still says under the paid line's rank: the metres to the line. */
const SECOND_RUN_IDS: ReadonlySet<string> = new Set(['toline']);

/**
 * What a save's first two runs leave unsaid (21 December 2026, the greenlight review's "Cut, don't add": a first ride
 * said about thirty new things in its first 1,450 m). Run 1 says how to steer, crouch and jump, one line of the race
 * (`raced`: it has been said), your own falls and saves, a danger and the finish: five things for a clean ride. Run 2
 * brings the lantern, the gates and the race; combos, tricks, points, riders' names and graveyards wait for run 3, when
 * all of it is there. Nothing is lost but words: the marks, the sounds and the points themselves play as ever.
 */
export function heldBack(a: Pick<Ask, 'id' | 'rank' | 'right'>, run: number, raced = false): boolean {
  if (run > 2 || a.right === true) return false;
  if (run === 2) return a.rank <= RANK.paid && !SECOND_RUN_IDS.has(a.id);
  return !FIRST_RUN_IDS.has(a.id) && (a.rank !== RANK.raceWord || raced);
}

/**
 * One message at a time (DECISIONS 511, after the independent review: about 25 new lines in the first 36 s, and nobody
 * could say what the lantern was for). A run speaks only of the race and of you: a lesson, a rider passed or passing,
 * a race on, a power-up caught, your fall or save, the avalanche, the finish. The points, the combo and its loss, the
 * landing's praise, a jump's name, a set piece's title and its count, a stage's card, a first-time card, graveyards and
 * chatter are never said: the picture and the sound play them, and the results tell what there is to tell. One thing
 * stands at a time, and a new one comes at most every BRIEF_NEWS_MS (NEWS_MS after a lesser one). A rider's name over
 * their head is a label on the picture, not a message: one at a time, and it holds nothing else up.
 */
export const BRIEF_NEWS_MS = 3000;
export const BRIEF_THINGS = 1;
const BRIEF_SAYS: ReadonlySet<number> = new Set<number>([RANK.danger, RANK.fall, RANK.row, RANK.lesson, RANK.chase, RANK.reveal, RANK.take, RANK.raceCard, RANK.raceWord, RANK.pill, RANK.name]);
/** Whether a brief run leaves an ask unsaid (Voice.brief). */
export function unsaid(a: Pick<Ask, 'rank' | 'right'>): boolean {
  return a.right !== true && !BRIEF_SAYS.has(a.rank);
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
  why: 'room' | 'arrival' | 'cut' | 'end';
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
  /** The rank of the last new thing. */
  private lastRank = 0;
  /** One message at a time (unsaid, BRIEF_NEWS_MS). The game's own runs are; tests of the other rules leave it off. */
  brief = false;
  /** The run (1-based: a save's first ride is 1). */
  run = 1;
  /** Run ms, as of the last settle. */
  t = 0;
  /** When the last new thing came (run ms). */
  lastNew = -1e9;
  /** The separate things this run has said, by newsKey: the session log's count (sessionlog.ts), and a test's. */
  readonly said = new Set<string>();
  /** Run 1's one race line has been said (heldBack). */
  private raced = false;
  /** Dev: what was dropped, and where its fact goes. */
  readonly drops: Drop[] = [];
  /** Dev: kept (the dev server only; app.ts sets it). */
  log = false;
  /** A points Trial or a score mission is in force: the running score is said (reached.ts scoreSaid). */
  points = false;
  /** The news settle's length (NEWS_SETTLE_MS). Tests of the other rules set 0: the first thing asked goes at once. */
  settleMs = NEWS_SETTLE_MS;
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
  /** When the news settle now open opened (run ms; -1: none), and a change of words in place waiting in it (its rank,
   *  and when it last asked). */
  private newsOpen = -1;
  private changeRank = 0;
  private changeAt = -1e9;
  /** Scratch, kept so a settle allocates nothing: the settle's order, what an ask would take, what a grant takes. */
  private readonly order: Wait[] = [];
  private readonly out: Stand[] = [];
  private readonly gives: Stand[] = [];
  /** Round 12 (q4): the thing being granted while what it displaces runs its cut hooks (null otherwise): a speaker can
   *  tell what cut it short (fx.ts, a paid line cut by a fall). */
  cutBy: Readonly<Ask> | null = null;
  private readonly riders: Stand[] = [];

  /** A run begins: nothing stands. */
  start(run: number, points = false, brief = false): void {
    this.on = true;
    this.brief = brief;
    this.lastRank = 0;
    this.run = Math.max(1, Math.round(run));
    this.points = points;
    this.t = 0;
    this.lastNew = -1e9;
    this.newsOpen = -1;
    this.changeRank = 0;
    this.changeAt = -1e9;
    this.stand.clear();
    this.wait.clear();
    this.gone.clear();
    this.said.clear();
    this.raced = false;
    this.reserved = 0;
    this.reservedAsk = 0;
    this.drops.length = 0;
    this.place.ms = this.place.staleMs = this.place.longestMs = 0;
  }

  /** The run is over (the results, the title): everything is granted at once again. What still waits is dropped, and
   *  logged: a wreck's pass the results name, a card the run ended under. */
  stop(): void {
    if (this.on && this.log) for (const w of this.wait.values()) if (w.hooks !== null) this.dropped(w.ask, 'end');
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

  /** Round 12 (q1): whether a thing waits for its turn (asked, not yet standing). */
  waits(id: string): boolean {
    return this.on && this.wait.has(id);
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
      } else if (a.rank !== o.rank || a.size !== o.size || a.joins !== o.joins || a.under !== o.under || a.place !== o.place || a.hush !== o.hush || a.kind !== o.kind || a.right !== o.right || a.part !== o.part || a.hushMs !== o.hushMs) s.ask = { ...a, words: o.words };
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
   * reads it, a change of words is a new thing, so it waits for the 1.5 s rule; right of way never waits. Round 12 (q5):
   * and, as any new thing under it, it waits under a lesson's or the gate's row's reserve (right of way does not: a race's
   * rider is named as it changes).
   */
  change(id: string, words: string, right = false): boolean {
    if (!this.on) return true;
    const s = this.stand.get(id);
    if (!s) return false;
    // (The same words as stand: nothing to change, and nothing worked out.)
    if (words === s.ask.words) return true;
    const key = newsKey(id, words);
    if (key === s.key) return true;
    const fresh = !this.back(key);
    if (!right && fresh) {
      if (this.t - this.lastNew < this.newsMs(s.ask.rank) || s.ask.rank < Math.max(this.reserved, this.reservedAsk)) return false;
      // (A change of words is new: it takes its turn in the news settle, by its rank, as any other new thing.)
      if (this.settleNow(this.t) === -1) this.newsOpen = this.t;
      if (this.settleNow(this.t) !== 1) {
        this.changeRank = Math.max(this.changeRank, s.ask.rank);
        this.changeAt = this.t;
        return false;
      }
    }
    s.ask = { ...s.ask, words };
    s.key = key;
    if (fresh) {
      this.said.add(key);
      this.news();
    }
    this.changeRank = 0;
    return true;
  }

  /**
   * Round 12 (q3): a standing thing's speaker rewrites its words in place, now (a place step's words over the last
   * step's, Fx.placeStepped): true when it may. New words are a new thing, as change has it and the count reads it: they
   * count as news (the next new thing waits its 1.5 s from here) and stand from now (a higher thing takes them only after
   * their TAKE_MS). Unlike change, they do not wait out the 1.5 s since the last new thing: the place has stepped, and the
   * old words are untrue beside it. Under a lesson's or the gate's row's reserve, or a standing thing that hushes their
   * kind, no new thing may come: false, and the speaker lets the old words go (the critics' second recheck, s1).
   */
  relabel(id: string, words: string): boolean {
    if (!this.on) return true;
    const s = this.stand.get(id);
    if (!s) return false;
    const key = newsKey(id, words);
    const fresh = key !== s.key && !this.back(key);
    if (fresh) {
      if (s.ask.rank < Math.max(this.reserved, this.reservedAsk)) return false;
      const kind = s.ask.kind;
      if (kind !== undefined) for (const o of this.stand.values()) if (o !== s && hushes(o.ask.hush, kind) && this.hushing(o)) return false;
    }
    s.ask = { ...s.ask, words };
    s.key = key;
    s.since = this.t;
    if (fresh) {
      this.said.add(key);
      this.news();
    }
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
    while (n > this.things) {
      let low: Stand | null = null;
      for (const s of this.stand.values()) if (s.ask.rank < a.rank && s.ask.fixed !== true && s.ask.size !== 0 && (low === null || s.ask.rank < low.ask.rank)) low = s;
      if (low === null) break;
      n -= this.giveWay(low);
    }
    const key = newsKey(a.id, a.words);
    if (!this.back(key)) {
      this.said.add(key);
      this.news();
      if (a.tail) this.lastNew = this.t + a.tail;
    }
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
    // The news settle: a settle run out unused closes; with the 1.5 s clear, the first thing that could go new opens one.
    if (this.settleNow(t) === -1) {
      this.newsOpen = -1;
      if (t - this.lastNew >= NEWS_MS) {
        for (const w of order) {
          if (w.ask.right !== true && !this.label(w.ask) && !this.back(w.key) && !this.isPart(w.ask) && this.plan(w, true) !== null) {
            this.newsOpen = t;
            break;
          }
        }
      }
    }
    // (While it is open, what waits is weighed, not dropped: it is in the running.)
    const open = this.settleNow(t) === 0;
    for (const w of order) {
      if (this.wait.get(w.ask.id) !== w || this.grant(w) || w.hooks === null) continue;
      // (Right of way is never dropped in the run: your fall's line, a save, the finish wait until they have room.)
      if (w.ask.right === true || open) continue;
      // An event that waited out its time is dropped to where its fact goes (it has been weighed once at least).
      // (One a first run leaves unsaid goes now: it would hold its speaker's queue for nothing.)
      const held = this.held(w.ask);
      if (held || t - w.first >= (w.ask.wait ?? 0)) {
        this.wait.delete(w.ask.id);
        this.dropped(w.ask, !held && arrived(w.ask.sys, this.run, t / 1000, this.quiet) ? 'room' : 'arrival');
        w.hooks.drop?.();
      }
    }
    order.length = 0;
  }

  /** Whether this run leaves an ask unsaid (heldBack). */
  held(a: Pick<Ask, 'id' | 'rank' | 'right'>): boolean {
    return this.on && ((this.brief && unsaid(a)) || heldBack(a, this.run, this.raced));
  }

  /** ms from the last new thing until one of this rank may come. */
  newsMs(rank: number): number {
    return this.brief && rank <= this.lastRank ? BRIEF_NEWS_MS : NEWS_MS;
  }

  /** A rider's name over their head, in a brief run: a label on the picture, neither counted nor news. */
  private label(a: Pick<Ask, 'kind' | 'right'>): boolean {
    return this.brief && a.kind === 'name' && a.right !== true;
  }

  /** How many things with words may stand at once. */
  private get things(): number {
    return this.brief ? BRIEF_THINGS : MAX_THINGS;
  }

  /** Whether an ask would be granted now, or at the end of the news settle it would open (no change made). */
  room(a: Ask): boolean {
    if (!this.on) return true;
    return this.plan({ ask: a, first: -Infinity, hooks: null, asked: true, key: newsKey(a.id, a.words), words: a.words }, true) !== null;
  }

  private grant(w: Wait): boolean {
    const out = this.plan(w);
    if (out === null) return false;
    // (Copied first: giving way runs the speakers' cut hooks, which may ask again.)
    const gives = this.gives;
    gives.length = 0;
    for (const s of out) gives.push(s);
    const by = this.cutBy;
    this.cutBy = w.ask;
    try {
      for (const s of gives) this.displace(s);
    } finally {
      this.cutBy = by;
    }
    gives.length = 0;
    const a = w.ask;
    const fresh = !this.back(w.key) && !this.isPart(a) && !this.label(a);
    this.wait.delete(a.id);
    this.stand.set(a.id, { ask: { ...a }, since: this.t, key: w.key, hooks: w.hooks, asked: false });
    if (fresh) {
      this.said.add(w.key);
      this.news();
      this.lastRank = a.rank;
    }
    if (a.rank === RANK.raceWord) this.raced = true;
    w.hooks?.show();
    return true;
  }

  /** A new thing has come: the 1.5 s runs from now, and the news settle that let it in is spent. */
  private news(): void {
    // (Round 12, q2, the critics' recheck v4: never back: a grant inside the reveal's tail, a fall's or a save's, cut the
    // tail short.)
    this.lastNew = Math.max(this.lastNew, this.t);
    this.newsOpen = -1;
  }

  /** The news settle at `t`: -1 none open (or one run out unused), 0 open (what is asked competes), 1 due (the highest
   *  that can goes new). */
  private settleNow(t: number): -1 | 0 | 1 {
    if (this.newsOpen < 0) return -1;
    const d = t - this.newsOpen;
    return d < this.settleMs ? 0 : d < this.settleMs + NEWS_SETTLE_MS ? 1 : -1;
  }

  /** Whether `a` is part of a thing standing now (Ask.part): not new of its own. */
  private isPart(a: Ask): boolean {
    if (a.part !== true) return false;
    const host = this.hostOf(a);
    return host !== undefined && this.stand.has(host);
  }

  /** Whether a standing thing's hush holds now (Ask.hushMs). */
  private hushing(s: Stand): boolean {
    return s.ask.hushMs === undefined || this.t - s.since < s.ask.hushMs;
  }

  /** Whether `a` (right of way or not) may take `s`'s place now. */
  private takes(s: Stand, a: Ask, right: boolean): boolean {
    return s.ask.fixed !== true && s.ask.rank < a.rank && (right || this.t - s.since >= TAKE_MS);
  }

  /** A brief run's names: one over the riders at a time, and none while a line hushes them (your own fall). */
  private labelRoom(a: Ask): Stand[] | null {
    for (const s of this.stand.values()) if (this.label(s.ask) || (hushes(s.ask.hush, a.kind) && this.hushing(s))) return null;
    this.out.length = 0;
    return this.out;
  }

  /** What would have to give way for this ask to stand now (an empty list: nothing), or null: it cannot stand yet. The
   *  list is scratch, good until the next plan. `opening`: as if the news settle were due (it would open one). */
  private plan(w: Wait, opening = false): Stand[] | null {
    const a = w.ask;
    const t = this.t;
    const right = a.right === true;
    if (!arrived(a.sys, this.run, t / 1000, this.quiet) || this.held(a)) return null;
    if (w.hooks === null && t - w.first < (a.settle ?? 0)) return null;
    if (this.label(a)) return this.labelRoom(a);
    // (A new thing: under a lesson or a row known to be coming it waits; it waits out the 1.5 s; and it goes only at the
    // news settle's end, the highest first, and not under a higher change of words waiting in the same settle.)
    if (!right && !this.back(w.key) && !this.isPart(a)) {
      if (a.rank < this.reserved || t - this.lastNew < this.newsMs(a.rank)) return null;
      if (!opening && (this.settleNow(t) !== 1 || (t - this.changeAt <= this.settleMs + NEWS_SETTLE_MS && this.changeRank > a.rank))) return null;
    }
    if (!right && a.kind !== undefined) for (const s of this.stand.values()) if (hushes(s.ask.hush, a.kind) && this.hushing(s)) return null;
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
        // (And right of way beside right of way of another kind: your fall's or save's line beside the hazard's warning
        // card, either way round. The critics' recheck: the warning cut the line, and a save waited out the card.)
        const beside = right && (h.ask.fixed === true || h.ask.corner === true || (a.corner === true && h.ask.right === true) || (h.ask.right === true && h.ask.kind !== a.kind));
        if (!beside) {
          if (!this.takes(h, a, right)) return null;
          out.push(h);
          for (const j of this.stand.values()) if (rides(j, h.ask.id)) out.push(j);
        }
      }
    }
    // (A thing that hushes a kind clears what of that kind stands and may be taken: the gate's row and the callout line.
    // One that may not be taken, your fall's line, says its piece beside it.)
    if (a.hush !== undefined) for (const s of this.stand.values()) if (hushes(a.hush, s.ask.kind) && !out.includes(s) && !this.isPartOf(s, a.id) && this.takes(s, a, right)) out.push(s);
    let n = a.size ?? 1;
    for (const s of this.stand.values()) if (!out.includes(s) && !this.label(s.ask)) n += s.ask.size ?? 1;
    // Over the budget: the lowest ranks give way, a thing riding under another first.
    while (n > this.things) {
      let low: Stand | null = null;
      for (const s of this.stand.values()) {
        // (A thing of no size frees no room: the score riding under the time, uncounted. The recheck's sitting.)
        if (out.includes(s) || s.ask.id === host || s.ask.size === 0 || this.label(s.ask) || !this.takes(s, a, right)) continue;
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

  /** Whether `s` is a part of the thing `id`. */
  private isPartOf(s: Stand, id: string): boolean {
    return s.ask.part === true && rides(s, id);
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
