import { weekOfDay } from './cup';
import { MissionState, missionDef, missionSlots, newMissionState, topUp, unlockedBiomes } from './missions';
import { type MasteryRecord, readMastery } from './mastery';
import { type TwelveSave, readTwelve } from './twelve';
import { type ShelfId, freeItem, isItem, isOrnament } from './garage';
import { SLED_SHOP, type TrackSave, readTracks } from './tracks';
import { isPaint } from './paints';
import { type AlbumSave, type ChapterSave, type ContractsSave, type FlameSave, type LeagueSave, type LongNightSave, type RankSave, type RecentRun, readAlbum, readChapters, readContracts, readFlame, readLeague, readLongNight, readRank, readRecent, seedXp } from './spinesave';
import { xpToPage } from './almanac';
import { readLit } from './lanterns';
import { type TrialSave, readTrials } from './trial';
import { MOUNTAINS, dailyKey } from '../sim/mountains';
import { type DayBefore, type DayTries, type FriendRun, loadToday } from './today';
import { hashString } from '../sim/prng';
import { UNLOCK_ORDER, type UnlockSave, openGate, toGates, unlockMark } from './unlock';
import { sledWonFrom } from './gates';
import { riderByKey } from '../bot/roster';
import { isTracksRecord, isWindowRecord, recordFromString } from '../sim/replay';
import { SIM_VERSION } from '../sim/sim';

// Persistent progress. Stored as one JSON blob through the platform storage (the CrazyGames data
// module when available, localStorage otherwise). Writes are debounced.
//
// Schema v1 forever: every field added since is optional or defaulted here at load (merge), so an old
// save keeps working. Load never throws on a strange save: a part it cannot read falls back to its
// default and the rest is kept, and Daily Mountain entries other than today's are pruned so they stop
// piling up.
//
// A new course is a clean break that erases nothing. A best or grudge whose replay no longer rides
// moves, exactly as it was, into `archive` (never pruned, never rewritten): the best's slot then
// clears so a new one can be set, and the mountain card shows the old figures as 'Old best' until it
// is; a grudge keeps its name and tally and stops claiming a rematch. A mountain's Climb (rung, medals)
// was earned against one pool, so it names the sim version and moves to the archive the same way.

export const SAVE_KEY = 'ghostsled.save.v1';

/** Predicted finish times kept per mountain key (field.ts anchorFor reads the median). */
export const RUN_TIMES_KEEP = 5;

/** Round 12 (R1): the last run on a mountain key, beside `runTimes` (which stays a list of times: the race field reads
 *  it, field.ts anchorFor). `f`: it reached the line. A run that did not keeps its predicted time in `runTimes` as an
 *  estimate for the field, and is never said as "last time". `t`: its finish time, seconds, to the tenth (a finish
 *  only). `ss`: each stage's own time, seconds, to the tenth (the stages it crossed). */
export interface LastRun {
  f: boolean;
  t?: number;
  ss?: number[];
}

/** Round 12 (R2, "Call your rival"): a rider the player called on a mountain, from Details' race list: the run's goal
 *  there on every run until it is beaten there (the call then ends: app.ts showResults), or the player stops or changes
 *  it. Its replay rides as the promised rider (field.ts). */
export interface CalledRival {
  name: string;
  score: number;
  record: string;
  /** Their finish time here, seconds, when their run finished. */
  time?: number;
}

/** Your best run on a mountain, in race order: its ghost, and what it did. */
export interface BestRun {
  score: number;
  distance: number;
  record: string;
  /** Finish time in seconds; absent for a best that did not finish. */
  time?: number;
  /** The clock at each stage line, seconds. */
  splits?: number[];
  /** Your highest style score here, whichever run set it (`score` is the best run's own). */
  topScore?: number;
  /** Round 12 (q2, r1's item 8): your highest score here on a window run (the round 12 sim's rules, no coast), whichever
   *  run set it: "New best score" in the run and Details' "your best here" read it, so an old score that kept the coast
   *  never stands against a window run. Absent until a window run is settled here. */
  winTop?: number;
}

export interface Grudge {
  name: string;
  score: number;
  /** The replay; empty when it no longer rides (the tally is kept, and `archive` holds the record). */
  record: string;
  /** Head-to-head tally: runs this ghost has beaten you in (old saves read as 1). */
  them?: number;
  /** Wins in a row by this ghost (3 or more makes it a nemesis; old saves read as 1). */
  streak?: number;
  /** Metres it beat you by in its latest win. */
  by?: number;
  /** How far its whole run went, in metres. */
  distance?: number;
  /** Its finish time in seconds, when it finished. */
  time?: number;
}

/** What you have earned on a mountain's ladder and lines (ladder.ts). Each part pays gifts once, so it
 *  only ever rises. Absent until it holds something. */
export interface Climb {
  /** The sim version of the pool this was earned against. */
  v: number;
  /** The best rank paid for (1 is the top). */
  rung?: number;
  /** You have beaten the top of this ladder. */
  top?: boolean;
  /** Your best medal on each stage, 0 none, 1 bronze, 2 silver, 3 gold. */
  stages?: number[];
  /** Your best whole-run medal here. */
  medal?: number;
  /** Round 12, p1: the mark of the board this Climb was last settled on (ladder.ts boardMark). A Climb without it, or
   *  with another board's, was placed on a board since made again, and its rung is lifted to where the best ranks now
   *  once (settleClimb). */
  b?: string;
}

/** Records a rule change retired, each exactly as it was saved. Never pruned, never rewritten. */
export interface Archive {
  best: Record<string, Record<string, unknown>>;
  grudge: Record<string, Record<string, unknown>>;
  climb?: Record<string, Record<string, unknown>>;
}

export interface Settings {
  master: number;
  music: number;
  sfx: number;
  quality: 'auto' | 'low' | 'medium' | 'high' | 'ultra';
  hints: boolean;
  /** The gamepad's rumble (round 7). A save from before it reads as on. */
  rumble: boolean;
  /** The Ghost Tracks (DECISIONS 516): let go and the sled comes back to the course by itself, as every run's did before
   *  them. Off but for a save's first race, unless the player asks for it. */
  steer?: boolean;
}

/** The Daily Mountain's record. medal (0 none, 1 bronze, 2 silver, 3 gold), streak and last (the UTC
 *  day of the last daily run) are optional for old saves; unknown fields are kept. */
export interface DailyRecord {
  key: string;
  best: number;
  medal?: number;
  streak?: number;
  last?: string;
  /** The day's best finish time, seconds (round 8): what the Daily's medal is won on. */
  time?: number;
}

export interface SaveData {
  v: 1;
  name: string;
  gifts: number;
  lifetimeGifts: number;
  ghostsPassed: number;
  /** The mark on the unlock ladder this save's finishes have reached (unlock.ts); absent until one has. */
  opened?: number;
  /** Mountains open by beating their guards (gates.ts): set on every save once it has loaded under the rule. */
  gates?: 1;
  /** Your best time on each mountain by the sled that set it (seconds, by tracks.ts key), for the garage: DECISIONS 519. */
  sledBest?: Record<string, Record<string, number>>;
  /** Today's Race (today.ts, DECISIONS 520): the day's tries, the last day ridden before it, and friends' runs from links. */
  today?: DayTries;
  dayBefore?: DayBefore;
  friends?: FriendRun[];
  /** Races lost to each of The Twelve since the last win, by roster key: after three they start to slip (gates.ts). */
  losses?: Record<string, number>;
  runs: number;
  sled: number;
  ownedSleds: number[];
  mountain: string;
  best: Record<string, BestRun>;
  grudge: Record<string, Grudge>;
  missions: MissionState;
  settings: Settings;
  stats: { bestScore: number; bestCombo: number; longestAir: number; perfects: number; topSpeed: number; yetiHops: number; avalanches: number };
  hints: Record<string, number>;
  /** The runs each lesson has been shown in (hints.ts retires one shown often and never taken up). */
  hintsSeen?: Record<string, number>;
  daily: DailyRecord;
  /** Run-end distances from before runs had a finish. Kept, and read by nothing: see runTimes. */
  runDists?: Record<string, number[]>;
  /** Your last predicted finish times per mountain key, seconds (field.ts anchorFor). */
  runTimes?: Record<string, number[]>;
  /** Round 12 (R1): the last run on each mountain key, as the results' verdict reads it (LastRun). Written by the
   *  settle; absent on a save from before round 12, whose verdict reads `recent` instead (lastRunOf). */
  runLast?: Record<string, LastRun>;
  /** Round 12 (R2): the rider called on each mountain key (CalledRival). Written only once one is called. */
  rivals?: Record<string, CalledRival>;
  /** The Ghost Tracks: the track your best run rode on each stretch, by mountain, a digit each (ghosttracks.ts NONE, WIDE,
   *  NARROW): it lies gold on the snow for you. Written only once a best is ridden on them. */
  gold?: Record<string, string>;
  archive?: Archive;
  /** Your Climb on each named mountain, by its id. */
  climb?: Record<string, Climb>;
  /** This week's Cup, in the Daily's shape: best is a finish time in seconds, medal the week's best. */
  cup?: DailyRecord;
  /** Each named mountain's mastery board, what you hold of it (mastery.ts). Kept across a clean break:
   *  the gates, set pieces and riders are each mountain's own. */
  mastery?: Record<string, MasteryRecord>;
  /** Sled paints owned (game/paints.ts ids) and the one on the sled. */
  paints?: string[];
  paint?: string;
  /** The garage's shelves (round 6, garage.ts): what is owned on each and what is worn. The free item on a
   *  shelf is never stored, so a save that bought nothing keeps its shape. */
  scarves?: string[];
  scarf?: string;
  hats?: string[];
  hat?: string;
  trails?: string[];
  trail?: string;
  sounds?: string[];
  sound?: string;
  /** The Twelve (round 7, twelve.ts): the signature riders beaten in a duel, and the last race won. Kept
   *  across a clean break: a rider beaten stays beaten whatever the pools are re-ridden to. */
  twelve?: TwelveSave;
  /** The spine (round 8, spinesave.ts): Rider Rank and the Almanac's pages opened, the title worn, the monthly
   *  chapters, the Spirit Album, the flame, today's contracts, the Cup's league, the Long Night's best depth and the
   *  last few runs as the next-run goals read them. Each written only once it holds something. */
  rank?: RankSave;
  title?: string;
  chapters?: Record<string, ChapterSave>;
  album?: AlbumSave;
  flame?: FlameSave;
  contracts?: ContractsSave;
  league?: LeagueSave;
  longNight?: LongNightSave;
  recent?: RecentRun[];
  /** The Lantern Row's lanterns lit with gifts (lanterns.ts), by id. */
  lit?: string[];
  /** Round 8, the hours lane: the named mountains ridden at their other hour (palette.ts ALT_HOURS), by id, as the
   *  title last picked them; a look only, nothing reaches the sim, a record or a ghost. Written only when one is picked. */
  hours?: string[];
  /** Round 8, the trials lane: each week's Trial ridden, by its ISO week: the medal held (never lowered) and the best
   *  figure on its measure (trial.ts). The latest year kept; written only once a Trial has been ridden. */
  trials?: Record<string, TrialSave>;
  /** Round 9, the shop lane: each sled's track (tracks.ts), by its key: the stage lines ridden on it and the tiers
   *  fitted. Written only once a sled has ridden a line. */
  tracks?: Record<string, TrackSave>;
  /** The ornaments held (garage.ts ORNAMENTS: the sets', the chapters' and the Almanac's; the stern lamp is every
   *  rider's and never stored) and the one on the stern post. */
  ornaments?: string[];
  ornament?: string;
  /** The mountains' sets: how many of each mountain's three pieces its mastery board has opened (0 to 3). */
  sets?: Record<string, number>;
  /** Round 9 (U4): the title's one thing new not yet opened (app.ts keepIntros: what a run opened, by its door and
   *  its one line), and the lines whose door has been opened, so a "New" outlives a reload and one opened stays
   *  opened. Each written only while it holds something, and kept short (loadIntros). */
  intros?: SavedIntro[];
  introsSeen?: string[];
  /** Round 10 (W3, reached.ts): the systems whose one line has been said, so each is introduced once. Absent on a save
   *  from before round 10 (reached.ts reads everything named before as said); written once it holds something. */
  reached?: string[];
}

/** A "New" on one of the title's doors and its one line in that door's room. */
export interface SavedIntro {
  door: 'events' | 'progress' | 'garage' | 'settings';
  line: string;
}

/** How many "New"s a save keeps waiting, and how many opened lines it remembers (the newest). */
export const INTROS_KEPT = 8;
export const INTROS_SEEN_KEPT = 24;

/** Where each garage shelf keeps what is owned, and what is worn, in the save. */
export const SHELF_KEYS: Readonly<Record<ShelfId, { owned: 'scarves' | 'hats' | 'trails' | 'sounds'; on: 'scarf' | 'hat' | 'trail' | 'sound' }>> = {
  scarf: { owned: 'scarves', on: 'scarf' },
  hat: { owned: 'hats', on: 'hat' },
  trail: { owned: 'trails', on: 'trail' },
  sound: { owned: 'sounds', on: 'sound' },
};

/** What a shelf holds on this save: the owned ids (the free one included) and the one worn. */
export function shelfState(d: SaveData, shelf: ShelfId): { owned: string[]; on: string } {
  const k = SHELF_KEYS[shelf];
  const free = freeItem(shelf);
  const owned = [free, ...(d[k.owned] ?? []).filter((id) => id !== free)];
  const on = d[k.on];
  return { owned, on: on && owned.includes(on) ? on : free };
}

export function defaultSave(name: string): SaveData {
  return {
    v: 1,
    name,
    gifts: 0,
    lifetimeGifts: 0,
    ghostsPassed: 0,
    runs: 0,
    sled: 0,
    ownedSleds: [0],
    mountain: 'pinecrest',
    best: {},
    grudge: {},
    missions: newMissionState(hashString(name), { unlockedBiomes: unlockedBiomes(0), slots: missionSlots(0) }),
    settings: { master: 0.9, music: DEFAULT_MUSIC, sfx: DEFAULT_SFX, quality: 'auto', hints: true, rumble: true },
    stats: { bestScore: 0, bestCombo: 0, longestAir: 0, perfects: 0, topSpeed: 0, yetiHops: 0, avalanches: 0 },
    hints: {},
    daily: { key: '', best: 0, medal: 0, streak: 0, last: '' },
    runDists: {},
    runTimes: {},
    gates: 1,
  };
}

export interface Storage {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

export class SaveStore {
  data: SaveData;
  private timer: ReturnType<typeof setTimeout> | null = null;

  /** `today` (a UTC day key) is for tests; the store reads the clock otherwise. */
  constructor(
    private storage: Storage,
    fallbackName: string,
    private readonly today?: string,
  ) {
    this.data = defaultSave(fallbackName);
    try {
      const raw = storage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SaveData>;
        if (parsed && parsed.v === 1) this.data = merge(defaultSave(fallbackName), parsed, this.todayKey());
      }
    } catch (err) {
      console.warn('[save] could not read save, starting fresh', err);
    }
  }

  private todayKey(): string {
    return this.today ?? dailyKey(new Date());
  }

  /** Swap the backing store (SDK became ready) and reload if it has data. */
  rebind(storage: Storage): void {
    this.storage = storage;
    try {
      const raw = storage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SaveData>;
        if (parsed && parsed.v === 1) this.data = merge(defaultSave(this.data.name), parsed, this.todayKey());
      } else this.flush();
    } catch (err) {
      console.warn('[save] rebind failed', err);
    }
  }

  save(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 400);
  }

  flush(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch (err) {
      console.warn('[save] write failed', err);
    }
  }
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** A replay that still decodes on this sim version. */
export function recordOk(r: unknown): r is string {
  if (typeof r !== 'string' || r.length === 0) return false;
  try {
    recordFromString(r);
    return true;
  } catch {
    return false;
  }
}

/**
 * Adds an entry to one side of the archive, never touching what is there: an entry already held is
 * left alone (so this is idempotent across loads), and a different one under a taken key gets the
 * next free 'key#2'. A blanked entry naming the same rider is the archived one after it lost its
 * record: nothing new.
 */
function archiveEntry(side: Record<string, Record<string, unknown>>, key: string, v: Record<string, unknown>): void {
  const text = JSON.stringify(v);
  for (let i = 1; ; i++) {
    const k = i === 1 ? key : `${key}#${i}`;
    const held = side[k];
    if (held === undefined) {
      side[k] = v;
      return;
    }
    if (JSON.stringify(held) === text || (!v.record && held.name !== undefined && held.name === v.name)) return;
  }
}

function loadArchive(p: unknown): Archive {
  const side = (v: unknown): Record<string, Record<string, unknown>> => {
    const out: Record<string, Record<string, unknown>> = {};
    if (isObj(v)) for (const [k, e] of Object.entries(v)) if (isObj(e)) out[k] = e;
    return out;
  };
  const out: Archive = { ...(isObj(p) ? p : {}), best: side(isObj(p) ? p.best : null), grudge: side(isObj(p) ? p.grudge : null) };
  if (isObj(p) && isObj(p.climb)) out.climb = side(p.climb);
  return out;
}

/** A record's worth keeping: it has a replay or a score to its name. */
const worthKeeping = (v: Record<string, unknown>): boolean => (typeof v.record === 'string' && v.record !== '') || (isNum(v.score) && v.score > 0);

function loadBest(p: unknown, archive: Archive): Record<string, BestRun> {
  const out: Record<string, BestRun> = {};
  if (!isObj(p)) return out;
  for (const [k, v] of Object.entries(p)) {
    if (!isObj(v)) continue;
    // A best that can no longer ride moves to the archive whole, and its slot clears.
    if (!recordOk(v.record)) {
      if (worthKeeping(v)) archiveEntry(archive.best, k, v);
      continue;
    }
    const b: BestRun = { ...(v as object), score: isNum(v.score) ? v.score : 0, distance: isNum(v.distance) ? v.distance : 0, record: v.record };
    if (!isNum(v.time) || v.time <= 0) delete b.time;
    if (!Array.isArray(v.splits) || !v.splits.every(isNum)) delete b.splits;
    if (!isNum(v.topScore)) delete b.topScore;
    if (!isNum(v.winTop)) delete b.winTop;
    out[k] = b;
  }
  return out;
}

function loadGrudges(p: unknown, archive: Archive): Record<string, Grudge> {
  const out: Record<string, Grudge> = {};
  if (!isObj(p)) return out;
  for (const [k, v] of Object.entries(p)) {
    if (!isObj(v) || typeof v.name !== 'string' || !v.name) continue;
    const ok = recordOk(v.record);
    if (!ok) archiveEntry(archive.grudge, k, v);
    const g: Grudge = { name: v.name, score: isNum(v.score) ? v.score : 0, record: ok ? (v.record as string) : '' };
    // The tally survives a stale record: the history is the point.
    if (isNum(v.them) && v.them >= 1) g.them = Math.floor(v.them);
    if (isNum(v.streak) && v.streak >= 1) g.streak = Math.floor(v.streak);
    if (isNum(v.by) && v.by >= 0) g.by = v.by;
    if (isNum(v.distance) && v.distance >= 0) g.distance = v.distance;
    if (isNum(v.time) && v.time > 0) g.time = v.time;
    out[k] = g;
  }
  return out;
}

/** A grudge replaced before it was settled: its tally goes to the archive with its replay. One that
 *  no longer rides is there already, moved at load. */
export function retireGrudge(d: SaveData, key: string, g: Grudge): void {
  if (!recordOk(g.record)) return;
  const a = (d.archive ??= { best: {}, grudge: {} });
  archiveEntry(a.grudge, key, { ...g });
}

/** The grudge on a mountain if its ghost will ride: one whose record is stale keeps its name and tally,
 *  and claims no rematch. */
export function rideableGrudge(d: SaveData, key: string): Grudge | null {
  const g = d.grudge[key];
  return g && recordOk(g.record) ? g : null;
}

/** The old figures a mountain's card shows until a new best exists, else null. */
export function oldBest(d: SaveData, key: string): { score: number; distance: number } | null {
  if (d.best[key]) return null;
  const a = d.archive?.best[key];
  if (!a) return null;
  return { score: isNum(a.score) ? a.score : 0, distance: isNum(a.distance) ? a.distance : 0 };
}

/** A medal as it may stand in a save: 0 to 3 whatever is there. */
const medalNum = (v: unknown): number => (isNum(v) ? Math.max(0, Math.min(3, Math.floor(v))) : 0);

/** Each mountain's Climb. One earned on another sim version was earned against a pool that is gone: it
 *  moves to the archive whole, and that mountain starts clean. Unknown fields are kept. */
function loadClimb(p: unknown, archive: Archive): Record<string, Climb> {
  const out: Record<string, Climb> = {};
  if (!isObj(p)) return out;
  for (const [k, v] of Object.entries(p)) {
    if (!isObj(v)) continue;
    if (v.v !== SIM_VERSION) {
      archiveEntry((archive.climb ??= {}), k, v);
      continue;
    }
    const c: Climb = { ...(v as object), v: SIM_VERSION };
    if (isNum(v.rung) && v.rung >= 1) c.rung = Math.floor(v.rung);
    else delete c.rung;
    if (v.top !== true) delete c.top;
    if (Array.isArray(v.stages)) c.stages = v.stages.map(medalNum);
    else delete c.stages;
    if (medalNum(v.medal) > 0) c.medal = medalNum(v.medal);
    else delete c.medal;
    if (typeof v.b !== 'string') delete c.b;
    out[k] = c;
  }
  return out;
}

/** This week's Cup record, or nothing: last week's goes the way the Daily's old entries go. */
function loadCup(p: unknown, week: string): DailyRecord | null {
  if (!isObj(p) || p.key !== week) return null;
  return { ...(p as object), key: week, best: isNum(p.best) && p.best > 0 ? p.best : 0, medal: medalNum(p.medal) };
}

function loadRunList(p: unknown): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  if (!isObj(p)) return out;
  for (const [k, v] of Object.entries(p)) {
    if (!Array.isArray(v)) continue;
    const list = v.filter((x): x is number => isNum(x) && x >= 0).slice(-RUN_TIMES_KEEP);
    if (list.length) out[k] = list;
  }
  return out;
}

/** A retired mission's successor: its slot and tier carry over, its best starts again (gifts taken and spirit
 *  lights taken are not the same count). */
const RENAMED: Readonly<Record<string, string>> = { gifts20: 'lights20' };

/** Missions: unknown ids (retired missions) and duplicates dropped, a renamed one carried to its successor,
 *  bad tiers read as I, the shuffle seed captured now if the save predates it (from the save's name, once),
 *  and free slots refilled. */
function loadMissions(p: unknown, fallback: MissionState, name: string, mark: number, runs: number): MissionState {
  if (!isObj(p) || !Array.isArray(p.active)) return fallback;
  const seen = new Set<string>();
  const active: MissionState['active'] = [];
  for (const a of p.active) {
    if (!isObj(a) || typeof a.id !== 'string') continue;
    const renamed = RENAMED[a.id];
    const id = renamed ?? a.id;
    if (seen.has(id) || !missionDef(id)) continue;
    seen.add(id);
    const e: MissionState['active'][number] = { id, best: !renamed && isNum(a.best) && a.best > 0 ? a.best : 0 };
    if (a.tier === 2 || a.tier === 3) e.tier = a.tier;
    if (!renamed && isNum(a.stale) && a.stale >= 1) e.stale = Math.min(999, Math.floor(a.stale));
    active.push(e);
  }
  const s: MissionState = {
    active: active.slice(0, 3),
    cursor: isNum(p.cursor) && p.cursor >= 0 ? Math.floor(p.cursor) : 0,
    completed: isNum(p.completed) && p.completed >= 0 ? Math.floor(p.completed) : 0,
    seed: isNum(p.seed) ? p.seed >>> 0 : hashString(name),
  };
  if (typeof p.swapDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.swapDay)) s.swapDay = p.swapDay;
  if (s.active.length < missionSlots(runs)) topUp(s, { unlockedBiomes: unlockedBiomes(mark), slots: missionSlots(runs) });
  return s;
}

/** Drops Daily Mountain entries ('daily:<day>') other than today's, and Cup and Trial entries ('cup:<week>',
 *  'trial:<week>') other than this week's, from best, grudge and the run lists. The archive is never pruned. (A week's
 *  Trial medal lives in `trials`, which keeps a year.) */
export function pruneDaily(d: SaveData, today: string): void {
  const keep = `daily:${today}`;
  const week = `cup:${weekOfDay(today)}`;
  const trial = `trial:${weekOfDay(today)}`;
  const prune = (rec: Record<string, unknown> | undefined): void => {
    if (!rec) return;
    for (const k of Object.keys(rec)) if ((k.startsWith('daily:') && k !== keep) || (k.startsWith('cup:') && k !== week) || (k.startsWith('trial:') && k !== trial)) delete rec[k];
  };
  prune(d.best);
  prune(d.grudge);
  prune(d.runDists);
  prune(d.runTimes);
  prune(d.runLast);
}

/** The music and effects sliders' defaults. They were 0.7 and 0.9, which set the effects about 4 dB
 *  over the band; a save still holding exactly that pair never moved them, so it takes the new pair. */
export const DEFAULT_MUSIC = 0.8;
export const DEFAULT_SFX = 0.8;

function loadSettings(base: Settings, p: unknown): Settings {
  const s: Settings = { ...base, ...(isObj(p) ? (p as Partial<Settings>) : {}) };
  if (s.music === 0.7 && s.sfx === 0.9) {
    s.music = DEFAULT_MUSIC;
    s.sfx = DEFAULT_SFX;
  }
  return s;
}

/** One garage shelf, sanitised in place: a strange value is dropped and the shelf reads as the free item. */
function loadShelf(d: SaveData, p: Partial<SaveData>, shelf: ShelfId): void {
  const k = SHELF_KEYS[shelf];
  const free = freeItem(shelf);
  const raw: unknown = p[k.owned];
  const owned: string[] = [];
  if (Array.isArray(raw)) for (const x of raw) if (isItem(shelf, x) && x !== free && !owned.includes(x)) owned.push(x);
  if (owned.length) d[k.owned] = owned;
  else delete d[k.owned];
  const on: unknown = p[k.on];
  if (typeof on === 'string' && on !== free && owned.includes(on)) d[k.on] = on;
  else delete d[k.on];
}

export function merge(base: SaveData, p: Partial<SaveData>, today: string): SaveData {
  const name = typeof p.name === 'string' && p.name ? p.name : base.name;
  const ghostsPassed = isNum(p.ghostsPassed) ? p.ghostsPassed : base.ghostsPassed;
  const archive = loadArchive(p.archive);
  const best = loadBest(p.best, archive);
  // (A save from before the gates keeps every mountain its ghosts beaten or its finishes had opened: unlock.ts.)
  const ladder: UnlockSave = { ghostsPassed, opened: isNum(p.opened) ? Math.max(0, p.opened as number) : 0, ...(p.gates === 1 ? { gates: 1 as const } : {}) };
  if (!ladder.gates) {
    for (const m of UNLOCK_ORDER) if ([best[m.id]?.time, archive.best[m.id]?.time].some((t) => isNum(t) && t > 0)) openGate(ladder, m.id);
    toGates(ladder);
  }
  const d: SaveData = {
    ...base,
    ...p,
    v: 1,
    name,
    ghostsPassed,
    settings: loadSettings(base.settings, p.settings),
    stats: { ...base.stats, ...(isObj(p.stats) ? p.stats : {}) },
    missions: loadMissions(p.missions, base.missions, name, unlockMark(ladder), isNum(p.runs) ? p.runs : 0),
    best,
    grudge: loadGrudges(p.grudge, archive),
    hints: isObj(p.hints) ? (p.hints as Record<string, number>) : {},
    hintsSeen: isObj(p.hintsSeen) ? (p.hintsSeen as Record<string, number>) : {},
    // Shallow merge: new daily fields get their defaults and unknown ones are kept.
    daily: { ...base.daily, ...(isObj(p.daily) ? p.daily : {}) },
    ownedSleds: Array.isArray(p.ownedSleds) && p.ownedSleds.length ? p.ownedSleds : [0],
    runDists: loadRunList(p.runDists),
    runTimes: loadRunList(p.runTimes),
  };
  if (ladder.opened) d.opened = ladder.opened;
  else delete d.opened;
  d.gates = 1;
  // (Written only when it holds something: a save with nothing retired keeps its shape.)
  const climb = loadClimb(p.climb, archive);
  if (Object.keys(archive.best).length > 0 || Object.keys(archive.grudge).length > 0 || Object.keys(archive.climb ?? {}).length > 0) d.archive = archive;
  else delete d.archive;
  // (A finish was a bronze until the gates: a save from then keeps the ones it had.)
  if (p.gates !== 1) for (const m of MOUNTAINS) if ((best[m.id]?.time ?? 0) > 0 && !climb[m.id]?.medal) climb[m.id] = { ...(climb[m.id] ?? { v: SIM_VERSION }), medal: 1 };
  if (Object.keys(climb).length > 0) d.climb = climb;
  else delete d.climb;
  const cup = loadCup(p.cup, weekOfDay(today));
  if (cup) d.cup = cup;
  else delete d.cup;
  // Paints: known ids only.
  const owned = Array.isArray(p.paints) ? (p.paints as unknown[]).filter((x): x is string => isPaint(x)) : [];
  if (owned.length) d.paints = owned;
  else delete d.paints;
  if (typeof p.paint === 'string' && owned.includes(p.paint)) d.paint = p.paint;
  else delete d.paint;
  // The garage's shelves: known ids only, once each, the free one never stored; the worn one must be owned.
  for (const shelf of Object.keys(SHELF_KEYS) as ShelfId[]) loadShelf(d, p, shelf);
  // Mastery, a record per named mountain (only those): sanitised, and written only when it holds some.
  if (p.mastery && typeof p.mastery === 'object') {
    const ms: Record<string, MasteryRecord> = {};
    for (const [k, v] of Object.entries(p.mastery as Record<string, unknown>)) if (/^[a-z]+$/.test(k)) ms[k] = readMastery(v);
    if (Object.keys(ms).length) d.mastery = ms;
    else delete d.mastery;
  } else delete d.mastery;
  // The Twelve: known riders only, and written only once somebody has fallen.
  const twelve = readTwelve(p.twelve);
  if (twelve.beaten.length) d.twelve = twelve;
  else delete d.twelve;
  // (A rider beaten hands over the sled they rode, whenever they were beaten: gates.ts.)
  for (const key of twelve.beaten) {
    const s = sledWonFrom(key);
    if (s !== null && !d.ownedSleds.includes(s)) d.ownedSleds = [...d.ownedSleds, s];
  }
  const sledBest: Record<string, Record<string, number>> = {};
  if (isObj(p.sledBest))
    for (const m of MOUNTAINS) {
      const row = (p.sledBest as Record<string, unknown>)[m.id];
      if (!isObj(row)) continue;
      const kept = Object.entries(row as Record<string, unknown>).filter((e): e is [string, number] => SLED_SHOP.some((s) => s.key === e[0]) && isNum(e[1]) && e[1] > 0);
      if (kept.length) sledBest[m.id] = Object.fromEntries(kept);
    }
  if (Object.keys(sledBest).length) d.sledBest = sledBest;
  else delete d.sledBest;
  const losses: Record<string, number> = {};
  if (isObj(p.losses)) for (const [k, v] of Object.entries(p.losses as Record<string, unknown>)) if (riderByKey(k) && isNum(v) && v >= 1 && !twelve.beaten.includes(k)) losses[k] = Math.min(99, Math.floor(v));
  if (Object.keys(losses).length) d.losses = losses;
  else delete d.losses;
  loadSpine(d, p, today);
  // The hours picked: mountain ids only, once each, and written only when one is.
  const hours = readHours(p.hours);
  if (hours.length) d.hours = hours;
  else delete d.hours;
  const trials = readTrials(p.trials);
  if (trials) d.trials = trials;
  else delete d.trials;
  loadShop(d, p);
  loadGold(d, p);
  loadIntros(d, p);
  loadRunLast(d, p);
  loadToday(d, p, today, recordOk);
  pruneDaily(d, today);
  return d;
}

/** Round 12: a mountain key as the run lists keep them ('pinecrest', 'daily:2026-12-09', 'mirror:ember'). */
const RUN_KEY = /^[a-z]{1,24}(?::[A-Za-z0-9-]{1,24})?$/;

/** Round 12 (R1, R2): the last runs and the riders called, each through a reader and written only when it holds
 *  something (an old save keeps its shape). A called rider whose replay no longer rides is kept: the goal skips it. */
function loadRunLast(d: SaveData, p: Partial<SaveData>): void {
  const tenth = (v: number): number => Math.floor(v * 10 + 1e-6) / 10;
  const last: Record<string, LastRun> = {};
  if (isObj(p.runLast))
    for (const [k, v] of Object.entries(p.runLast as Record<string, unknown>)) {
      if (!RUN_KEY.test(k) || !isObj(v) || typeof v.f !== 'boolean') continue;
      const r: LastRun = { f: v.f };
      if (v.f && isNum(v.t) && v.t > 0 && v.t < 1e5) r.t = tenth(v.t);
      if (Array.isArray(v.ss)) {
        const ss = (v.ss as unknown[]).filter((x): x is number => isNum(x) && x > 0 && x < 1e5).slice(0, 3).map(tenth);
        if (ss.length) r.ss = ss;
      }
      if (r.f && r.t === undefined) continue;
      last[k] = r;
    }
  if (Object.keys(last).length) d.runLast = last;
  else delete d.runLast;
  const rivals: Record<string, CalledRival> = {};
  if (isObj(p.rivals))
    for (const [k, v] of Object.entries(p.rivals as Record<string, unknown>)) {
      if (!RUN_KEY.test(k) || !isObj(v) || typeof v.name !== 'string' || !v.name || v.name.length > 40 || typeof v.record !== 'string') continue;
      const c: CalledRival = { name: v.name, score: isNum(v.score) ? v.score : 0, record: v.record };
      if (isNum(v.time) && v.time > 0 && v.time < 1e5) c.time = v.time;
      rivals[k] = c;
    }
  if (Object.keys(rivals).length) d.rivals = rivals;
  else delete d.rivals;
}

/**
 * Round 12 (R1): the last run on a mountain key, as the verdict sets this run against it: its finish time when it
 * finished, null for a run that did not (its `runTimes` entry is an estimate, never said as "last time"). A save from
 * before round 12 has no `runLast`: it reads the newest run of that key in `recent` (the last five runs overall), whose
 * time is null for a run that did not finish. Null when neither holds a run there. Read as a run starts: the settle
 * writes the run itself in.
 */
export function lastRunOf(d: Pick<SaveData, 'runLast' | 'recent'>, key: string): { time: number | null; laps: number[] } | null {
  const l = d.runLast?.[key];
  if (l) return { time: l.f && l.t !== undefined ? l.t : null, laps: l.ss ?? [] };
  const recent = d.recent ?? [];
  for (let i = recent.length - 1; i >= 0; i--) if (recent[i].k === key) return { time: recent[i].t !== null && (recent[i].t as number) > 0 ? recent[i].t : null, laps: recent[i].ss ?? [] };
  return null;
}

export { isWindowRecord };

function loadGold(d: SaveData, p: Partial<SaveData>): void {
  delete d.gold;
  if (!isObj(p.gold)) return;
  for (const [k, v] of Object.entries(p.gold as Record<string, unknown>)) if (/^[a-z]{3,20}$/.test(k) && typeof v === 'string' && /^[012]{1,96}$/.test(v)) (d.gold ??= {})[k] = v;
}

/** The gold a run on this mountain rides with: none unless it was kept for a course of just as many stretches. */
export function goldFor(d: Pick<SaveData, 'gold'>, key: string, stretches: number): number[] | null {
  const g = d.gold?.[key];
  return g && g.length === stretches ? [...g].map(Number) : null;
}

/** Round 12 (R1): a best kept from before the new rules, marked as the old rules' until it is beaten. Not an "Old
 *  best" (oldBest: a best archived and cleared, whose slot is empty): this best is held and its ghost rides. */
export const oldRules = (b: Pick<BestRun, 'record'> | null | undefined): boolean => !!b && !isTracksRecord(b.record);

/** Round 9 (U4): the title's "New"s, through a reader: a door the title has, a line of words (no markup reaches the
 *  room), each once, the newest kept; written only when it holds something (an old save keeps its shape). */
function loadIntros(d: SaveData, p: Partial<SaveData>): void {
  const DOORS = ['events', 'progress', 'garage', 'settings'];
  const line = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 200 && !/[<>]/.test(v);
  const intros: SavedIntro[] = [];
  if (Array.isArray(p.intros)) for (const x of p.intros as unknown[]) if (isObj(x) && typeof x.door === 'string' && DOORS.includes(x.door) && line(x.line) && !intros.some((y) => y.line === x.line)) intros.push({ door: x.door as SavedIntro['door'], line: x.line });
  if (intros.length) d.intros = intros.slice(-INTROS_KEPT);
  else delete d.intros;
  const seen: string[] = [];
  if (Array.isArray(p.introsSeen)) for (const x of p.introsSeen as unknown[]) if (line(x) && !seen.includes(x)) seen.push(x);
  if (seen.length) d.introsSeen = seen.slice(-INTROS_SEEN_KEPT);
  else delete d.introsSeen;
  // (Round 10, W3: the systems already introduced, each a short id, once.)
  const reached: string[] = [];
  if (Array.isArray(p.reached)) for (const x of p.reached as unknown[]) if (typeof x === 'string' && /^[a-zA-Z]{2,16}$/.test(x) && !reached.includes(x)) reached.push(x);
  if (reached.length) d.reached = reached.slice(0, 32);
  else delete d.reached;
}

/** Round 9, the shop lane: the tracks, the ornaments and the sets, each through its reader and written only when it
 *  holds something (an old save keeps its shape). The ornament worn must be held, or the post wears its lamp. */
function loadShop(d: SaveData, p: Partial<SaveData>): void {
  const tracks = readTracks(p.tracks);
  if (tracks) d.tracks = tracks;
  else delete d.tracks;
  const orns: string[] = [];
  if (Array.isArray(p.ornaments)) for (const x of p.ornaments as unknown[]) if (isOrnament(x) && x !== 'lamp' && !orns.includes(x)) orns.push(x);
  if (orns.length) d.ornaments = orns;
  else delete d.ornaments;
  if (typeof p.ornament === 'string' && orns.includes(p.ornament)) d.ornament = p.ornament;
  else delete d.ornament;
  const sets: Record<string, number> = {};
  if (isObj(p.sets)) for (const [k, v] of Object.entries(p.sets as Record<string, unknown>)) if (/^[a-z]{1,24}$/.test(k) && isNum(v) && v >= 1) sets[k] = Math.min(3, Math.floor(v));
  if (Object.keys(sets).length) d.sets = sets;
  else delete d.sets;
}

/** The ornaments a save holds (the stern lamp first, every rider's) and the one on the post. */
export function ornamentState(d: Pick<SaveData, 'ornaments' | 'ornament'>): { owned: string[]; on: string } {
  const owned = ['lamp', ...(d.ornaments ?? []).filter((x) => x !== 'lamp')];
  return { owned, on: d.ornament && owned.includes(d.ornament) ? d.ornament : 'lamp' };
}

/** The mountains picked at their other hour, as a save holds them: ids only (a strange value is dropped), once each. */
export function readHours(v: unknown): string[] {
  const out: string[] = [];
  if (Array.isArray(v)) for (const x of v) if (typeof x === 'string' && /^[a-z]{1,24}$/.test(x) && !out.includes(x)) out.push(x);
  return out;
}

/** A sticker id as album.ts writes them: a kind, a colon, and its parts. */
const STICKER_ID = /^(v|l|m|t|rv|c|s|x|n|w):[A-Za-z0-9:._-]+$/;

/** The spine's fields, each through its reader (spinesave.ts) and written only when it holds something. A save from
 *  before the spine that has ridden is seeded once with what it has earned (seedXp). */
function loadSpine(d: SaveData, p: Partial<SaveData>, today: string): void {
  const set = <K extends keyof SaveData>(k: K, v: SaveData[K] | null): void => {
    if (v === null || v === undefined) delete d[k];
    else d[k] = v;
  };
  let rank = readRank(p.rank);
  if (!rank && p.rank === undefined && d.runs > 0) {
    const stars = Object.values(d.mastery ?? {}).reduce((a, r) => a + r.gates.length + r.moments.length + r.riders.length + (r.clean ? 1 : 0), 0);
    const medals = Object.values(d.climb ?? {}).reduce((a, c) => a + (c.medal ?? 0) + (c.stages ?? []).reduce((x, y) => x + y, 0), 0);
    const xp = seedXp({ runs: d.runs, missionsDone: d.missions.completed, stars, medals, twelve: d.twelve?.beaten.length ?? 0, crowned: d.twelve?.crowned === true }, xpToPage);
    rank = xp > 0 ? { xp, claimed: 0 } : null;
  }
  set('rank', rank);
  set('title', typeof p.title === 'string' && p.title.length > 0 && p.title.length <= 40 ? p.title : null);
  set('chapters', readChapters(p.chapters));
  set('album', readAlbum(p.album, (id) => STICKER_ID.test(id)));
  set('flame', readFlame(p.flame, today));
  set('contracts', readContracts(p.contracts));
  set('league', readLeague(p.league));
  set('longNight', readLongNight(p.longNight));
  set('recent', readRecent(p.recent));
  set('lit', readLit(p.lit));
}
