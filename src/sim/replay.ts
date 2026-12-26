import { STARTER_POOL } from './charms';
import { ChaosEvent, ChaosRoll, Mood } from './chaos';
import { CAUGHT } from './core';
import { LogEvent, decodeLog } from './input';
import type { MechConfig } from './mech';
import type { FeelConfig } from './feel';
import { GOLD_MOST, packGold, unpackGold } from './ghosttracks';
import { type Carry, SIM_VERSION, Sim, SimConfig, type TracksConfig } from './sim';

// A RunRecord fully reproduces a run: seed + chaos + sled + charm pool + input log. Score and distance are
// carried for sorting and are verified by replay where it matters (tests, pool generation).

export interface RunRecord {
  seed: number;
  chaos: ChaosRoll;
  sled: number;
  /** The charms the rider could be offered (charms.ts, a 24-bit mask; SIM_VERSION 10). Absent: STARTER_POOL, in
   *  the record's bytes and in its replay alike. */
  charmPool?: number;
  /** How many charm gates stood (1 to 3; absent 3), a Long Night leg's carry, a save's very first run (sim.ts). */
  charmGates?: 1 | 2 | 3;
  carry?: Carry;
  firstRun?: boolean;
  /** Round 11: ridden with the new rules (mech.ts: the gift, and with `lines` the lamplit lines). Absent: round 10's. */
  mech?: MechConfig;
  /** Round 12, the feel lab (feel.ts): the candidates a dev feel build's run rode with, so its own results replay it as
   *  it was ridden. Never encoded: a record's bytes, and every saved or shared record, carry none. */
  feel?: FeelConfig;
  /** Round 12, the sim's window (DECISIONS 454): ridden with round 12's rules, the record's bit 30. Only with `mech`:
   *  a window record carries bit 28 too. Absent: the rules of the bits below it, to the statement. */
  window?: boolean;
  /** The core ride (core.ts, DECISIONS 504): the record's bit 31. Only with `window`. */
  core?: boolean;
  /** The big walls (pipes.ts, DECISIONS 507): the record's format 5. Only with `core`. */
  big?: boolean;
  /** The Ghost Tracks (ghosttracks.ts, DECISIONS 516): the format 5's second rule, its help and its gold. Only with `big`. */
  tracks?: TracksConfig;
  /** A save's short first run, for the results' own replay of it (SimConfig.endStage). Never encoded, as `feel`. */
  endStage?: number;
  /** And the helps it was ridden with (SimConfig.starter). Never encoded. */
  starter?: boolean;
  /** Encoded input log (see input.ts). */
  inputs: Uint8Array;
  /** The run's length in ticks. A live run that finished records the tick it crossed the line here
   *  (its log runs on through the coast), so a link's header says when it finished. */
  ticks: number;
  score: number;
  distance: number;
  name: string;
}

const MAGIC0 = 0x47; // G
const MAGIC1 = 0x53; // S
/** 3 (SIM_VERSION 10): a u32 after the name: the charm pool in bits 0 to 23, the gates that stood in 24 and 25 (0 for
 *  all three), bit 26 when a Long Night carry follows (CARRY_BYTES: the lantern as a u16, the get-ups, three charm
 *  ids with 255 for none), bit 27 a save's very first run. Then the log. Bytes 0 to 27 are as version 2's.
 *  4 (round 11, DECISIONS 435): the same, with bit 28 set: the run rode the new rules (mech.ts: the ghosts' gift in the
 *  steal's place), and bit 29 when its lamplit lines stood too (run 6 on). SIM_VERSION stays 10: a run without bit 28 is
 *  round 10's to the statement, so every saved best, grudge, Climb, friend's link and pool replays as it always did. A
 *  build of round 10 refuses a 4 (no link, never a wrong replay); this one reads 2 (the header), 3 and 4.
 *  Round 12 (DECISIONS 454): bit 30 inside a 4, the window, round 12's rules (SimConfig.window). Only a 4 carries it, and
 *  never without bit 28. A build of round 11 refuses it, as it refuses any of bits 30 and 31: no link, never a wrong
 *  replay. Bit 31: CORE_BIT below. */
const VERSION = 3;
const VERSION_MECH = 4;
/** 5 (22 December 2026, DECISIONS 507): a 4 of the core ride with one byte more after its word, the rules since: bit 0 the
 *  big walls. The word had no bit left. A build before it refuses a 5: no link, never a wrong replay. */
const VERSION_RULES = 5;
const BIG_RULE = 1;
/** (24 December 2026, DECISIONS 516: the Ghost Tracks, only beside bit 0; with them bit 2, the help kept on, and bit 3, a gold
 *  block after the byte: its length, then two bits a stretch, ghosttracks.ts packGold. DECISIONS 532: bit 4, the rider's hands,
 *  ghosttracks.ts HANDS. A build before it refuses it, as any bit it does not know.) */
const TRACKS_RULE = 2;
const HELP_RULE = 4;
const GOLD_RULE = 8;
const HANDS_RULE = 16;
const RULES_KNOWN = BIG_RULE | TRACKS_RULE | HELP_RULE | GOLD_RULE | HANDS_RULE;
const GOLD_BYTES = GOLD_MOST / 4;
const POOL_MASK = 0xffffff;
const CARRY_BIT = 1 << 26;
const FIRST_BIT = 1 << 27;
const MECH_BIT = 1 << 28;
const LINES_BIT = 1 << 29;
const WINDOW_BIT = 1 << 30;
/** (22 December 2026, DECISIONS 504: the core ride. Only beside bit 30. A build before it refuses it: no link, never a
 *  wrong replay.) */
const CORE_BIT = 1 << 31;
const CARRY_BYTES = 6;

/** Bits a format 4's word may not hold together: no bit 28, or a core ride with no window. */
const badWord = (word: number): boolean => (word & MECH_BIT) === 0 || ((word & CORE_BIT) !== 0 && (word & WINDOW_BIT) === 0);

/** A format 5's rules: some rule we know and none we do not, on a core ride. */
const badRules = (word: number, rules: number): boolean =>
  (rules & BIG_RULE) === 0 || (rules & ~RULES_KNOWN) !== 0 || (word & CORE_BIT) === 0 || ((rules & (HELP_RULE | GOLD_RULE | HANDS_RULE)) !== 0 && (rules & TRACKS_RULE) === 0);

/** A record's gold, or null for none. */
function goldOf(r: Pick<RunRecord, 'tracks'>): Uint8Array | null {
  const g = r.tracks?.gold;
  if (!g || !g.some((v) => v !== 0)) return null;
  return packGold(g.slice(0, GOLD_MOST));
}

function packPool(r: RunRecord): number {
  const gates = r.charmGates === 1 || r.charmGates === 2 ? r.charmGates : 0;
  return (((r.charmPool ?? STARTER_POOL) & POOL_MASK) | (gates << 24) | (r.carry ? CARRY_BIT : 0) | (r.firstRun ? FIRST_BIT : 0) | (r.mech ? MECH_BIT : 0) | (r.mech?.lines ? LINES_BIT : 0) | (r.mech && r.window ? WINDOW_BIT : 0) | (r.mech && r.window && r.core ? CORE_BIT : 0)) >>> 0;
}

export function sanitizeName(name: string): string {
  const clean = name.replace(/[^A-Za-z0-9 _.\-]/g, '').trim();
  return (clean || 'Rider').slice(0, 20);
}

export function encodeRecord(r: RunRecord): Uint8Array {
  // (A window run rides round 11's rules too: a record that says the one without the other was made by no game, and no
  // path may write bit 30 in a 3, where decodeRecord refuses it and a Daily would lose its ghost.)
  if (r.window && !r.mech) throw new Error('a window record rides round 11 rules too');
  if (r.core && !r.window) throw new Error('a core record rides the window too');
  if (r.big && !r.core) throw new Error('a big walls record rides the core ride too');
  const name = sanitizeName(r.name);
  if (r.tracks && !r.big) throw new Error('a ghost tracks record rides the big walls too');
  const gold = goldOf(r);
  const out = new Uint8Array(32 + (r.big ? 1 : 0) + (gold ? 1 + gold.length : 0) + name.length + (r.carry ? CARRY_BYTES : 0) + r.inputs.length);
  let o = 0;
  const u8 = (v: number) => {
    out[o++] = v & 255;
  };
  const u32 = (v: number) => {
    v = v >>> 0;
    out[o++] = v & 255;
    out[o++] = (v >>> 8) & 255;
    out[o++] = (v >>> 16) & 255;
    out[o++] = (v >>> 24) & 255;
  };
  u8(MAGIC0);
  u8(MAGIC1);
  u8(r.big ? VERSION_RULES : r.mech ? VERSION_MECH : VERSION);
  u8(SIM_VERSION);
  u32(r.seed);
  // (The legend rides in the mood byte's high half: a mood is 0 to 6, and bytes 0 to 27 keep their layout.)
  u8(r.chaos.mood | (((r.chaos.legend ?? 0) & 15) << 4));
  u8(r.chaos.event);
  u32(r.chaos.seed);
  u8(r.sled);
  u32(r.ticks);
  u32(Math.max(0, Math.round(r.score)));
  u32(Math.max(0, Math.round(r.distance * 10)));
  u8(name.length);
  for (let i = 0; i < name.length; i++) u8(name.charCodeAt(i));
  u32(packPool(r));
  if (r.big) u8(BIG_RULE | (r.tracks ? TRACKS_RULE | (r.tracks.help ? HELP_RULE : 0) | (r.tracks.hands ? HANDS_RULE : 0) | (gold ? GOLD_RULE : 0) : 0));
  if (gold) {
    u8(gold.length);
    for (const b of gold) u8(b);
  }
  if (r.carry) {
    const c = r.carry;
    const l = Math.max(0, Math.min(300, Math.round(c.lantern)));
    u8(l & 255);
    u8(l >> 8);
    u8(Math.max(0, Math.min(3, c.getUps | 0)));
    for (let i = 0; i < 3; i++) u8(i < c.charms.length && c.charms[i] >= 0 ? c.charms[i] : 255);
  }
  out.set(r.inputs, o);
  return out;
}

export function decodeRecord(data: Uint8Array): RunRecord {
  if (data.length < 28 || data[0] !== MAGIC0 || data[1] !== MAGIC1) throw new Error('not a run record');
  const format = data[2];
  if (format !== VERSION && format !== VERSION_MECH && format !== VERSION_RULES) throw new Error('unsupported run record version');
  // Records only replay faithfully on the physics they were recorded with.
  if (data[3] !== SIM_VERSION) throw new Error('run record from another game version');
  let o = 4;
  const u8 = () => data[o++];
  const u32 = () => {
    const v = data[o] | (data[o + 1] << 8) | (data[o + 2] << 16) | (data[o + 3] << 24);
    o += 4;
    return v >>> 0;
  };
  const seed = u32();
  const moodByte = u8();
  const mood = (moodByte & 15) as Mood;
  const legend = moodByte >> 4;
  const event = u8() as ChaosEvent;
  const chaosSeed = u32();
  const sled = u8();
  const ticks = u32();
  const score = u32();
  const distance = u32() / 10;
  const nameLen = u8();
  if (o + nameLen + 4 > data.length) throw new Error('run record truncated');
  let name = '';
  for (let i = 0; i < nameLen; i++) name += String.fromCharCode(data[o++]);
  const word = u32();
  // (A 3 never set bits 28 to 31, and a 4 always sets 28 and never 31 (bit 30, the window, only inside a 4): anything else
  // was not written by a game.)
  if ((word >>> 28) !== 0 && format === VERSION) throw new Error('run record out of range');
  if (format !== VERSION && badWord(word)) throw new Error('run record out of range');
  let rules = 0;
  if (format === VERSION_RULES) {
    if (o + 1 > data.length) throw new Error('run record truncated');
    rules = u8();
    if (badRules(word, rules)) throw new Error('run record out of range');
  }
  let gold: number[] | null = null;
  if (rules & GOLD_RULE) {
    const n = o < data.length ? u8() : 0;
    if (n === 0 || n > GOLD_BYTES || o + n > data.length) throw new Error('run record out of range');
    gold = unpackGold(data.slice(o, o + n));
    o += n;
  }
  const charmPool = word & POOL_MASK;
  const gates = (word >>> 24) & 3;
  let carry: Carry | undefined;
  if (word & CARRY_BIT) {
    if (o + CARRY_BYTES > data.length) throw new Error('run record truncated');
    const lantern = data[o] | (data[o + 1] << 8);
    const getUps = data[o + 2];
    const charms = [data[o + 3], data[o + 4], data[o + 5]].filter((v) => v !== 255);
    o += CARRY_BYTES;
    if (lantern > 300 || getUps > 3 || charms.some((v) => v > 23)) throw new Error('run record out of range');
    carry = { lantern, getUps, charms };
  }
  if (mood > 6 || event > 4 || sled > 15) throw new Error('run record out of range');
  return {
    seed,
    chaos: legend ? { mood, event, seed: chaosSeed, legend } : { mood, event, seed: chaosSeed },
    sled,
    ticks,
    score,
    distance,
    name: sanitizeName(name),
    charmPool,
    ...(gates === 1 || gates === 2 ? { charmGates: gates as 1 | 2 } : {}),
    ...(carry ? { carry } : {}),
    ...(word & FIRST_BIT ? { firstRun: true } : {}),
    ...(word & MECH_BIT ? { mech: { lines: (word & LINES_BIT) !== 0 } } : {}),
    ...(word & WINDOW_BIT ? { window: true } : {}),
    ...(word & CORE_BIT ? { core: true } : {}),
    ...(rules & BIG_RULE ? { big: true } : {}),
    ...(rules & TRACKS_RULE ? { tracks: { ...(rules & HELP_RULE ? { help: true } : {}), ...(rules & HANDS_RULE ? { hands: true } : {}), ...(gold ? { gold } : {}) } } : {}),
    inputs: data.slice(o),
  };
}

/** A record's fixed header: readable on any sim version (bytes 0 to 27 keep their layout). */
export interface RecordHeader {
  simVersion: number;
  seed: number;
  ticks: number;
  score: number;
  distance: number;
  name: string;
}

/** Reads a record's header without its log. Unlike decodeRecord it takes any sim version, so a link
 *  from an older build still says whose run it was, where, and how far. Throws on what is no record. */
export function readHeader(data: Uint8Array): RecordHeader {
  if (data.length < 28 || data[0] !== MAGIC0 || data[1] !== MAGIC1) throw new Error('not a run record');
  // (Versions 2, 3 and 4 share the header: an old link is still read as a target.)
  if (data[2] !== VERSION && data[2] !== VERSION_MECH && data[2] !== VERSION_RULES && data[2] !== 2) throw new Error('unsupported run record version');
  const u32 = (o: number) => (data[o] | (data[o + 1] << 8) | (data[o + 2] << 16) | (data[o + 3] << 24)) >>> 0;
  const nameLen = data[27];
  if (28 + nameLen > data.length) throw new Error('run record truncated');
  let name = '';
  for (let i = 0; i < nameLen; i++) name += String.fromCharCode(data[28 + i]);
  return { simVersion: data[3], seed: u32(4), ticks: u32(15), score: u32(19), distance: u32(23) / 10, name: sanitizeName(name) };
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function toBase64Url(data: Uint8Array): string {
  let s = '';
  let i = 0;
  for (; i + 2 < data.length; i += 3) {
    const n = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63];
  }
  const rem = data.length - i;
  if (rem === 1) {
    const n = data[i] << 16;
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
  } else if (rem === 2) {
    const n = (data[i] << 16) | (data[i + 1] << 8);
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63];
  }
  return s;
}

export function fromBase64Url(s: string): Uint8Array {
  const clean = s.replace(/=+$/, '');
  const out: number[] = [];
  let buf = 0;
  let bits = 0;
  for (let i = 0; i < clean.length; i++) {
    let c = clean[i];
    if (c === '+') c = '-';
    if (c === '/') c = '_';
    const v = B64.indexOf(c);
    if (v < 0) throw new Error('bad base64');
    buf = (buf << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buf >> bits) & 255);
    }
  }
  return Uint8Array.from(out);
}

export function recordToString(r: RunRecord): string {
  return toBase64Url(encodeRecord(r));
}

export function recordFromString(s: string): RunRecord {
  return decodeRecord(fromBase64Url(s));
}

export function headerFromString(s: string): RecordHeader {
  return readHeader(fromBase64Url(s));
}

/** What fromBase64Url reads: its letters, '+' and '/' for '-' and '_', and '=' only at the end. */
const B64_RECORD = /^[A-Za-z0-9_+/-]*=*$/;

/** Round 12 (DECISIONS 454): was this record ridden under the window's rules (bit 30)? It takes the stored string form
 *  (recordToString's, the one a BestRun keeps). An empty or unreadable record is false: the old rules'. It agrees with
 *  `recordFromString(record).window === true` (false where that throws) on every string (tests/r12window.test.ts), and
 *  is cheap: it checks the string's letters, then decodes the header, the name's length, the word after the name and a
 *  carry's six bytes, never the log, and makes decodeRecord's checks on those alone. Anything but a string is false. */
export function isWindowRecord(record: string): boolean {
  return ruleBits(record, WINDOW_BIT);
}

/** The same for the core ride (bit 31): was this record ridden under the rules a live run rides now? */
export function isCoreRecord(record: string): boolean {
  return ruleBits(record, CORE_BIT);
}

/** And for the big walls (format 5): was this record ridden under the rules a live run rides now? */
export function isBigRecord(record: string): boolean {
  return ruleBits(record, 0, BIG_RULE);
}

/** And for the Ghost Tracks (format 5's second rule): the rules a live run rides now? */
export function isTracksRecord(record: string): boolean {
  return ruleBits(record, 0, TRACKS_RULE);
}

function ruleBits(record: string, bit: number, rule = 0): boolean {
  if (typeof record !== 'string' || !record || !B64_RECORD.test(record)) return false;
  const clean = record.replace(/=+$/, '');
  // (The record's length in bytes, as fromBase64Url would give it, and its first 28 + 255 + 4 + 6 at most.)
  const length = Math.floor((clean.length * 6) / 8);
  if (length < 28) return false;
  const d = fromBase64Url(clean.slice(0, Math.ceil(((28 + 255 + 4 + 2 + GOLD_BYTES + CARRY_BYTES) * 8) / 6)));
  if (d[0] !== MAGIC0 || d[1] !== MAGIC1 || d[3] !== SIM_VERSION) return false;
  const format = d[2];
  if (format !== VERSION && format !== VERSION_MECH && format !== VERSION_RULES) return false;
  // (decodeRecord's ranges: the mood (byte 8's low four bits), the event (9) and the sled (14).)
  if ((d[8] & 15) > 6 || d[9] > 4 || d[14] > 15) return false;
  const nameLen = d[27];
  const o = 28 + nameLen;
  if (o + 4 > length) return false;
  const word = (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
  if (format === VERSION && word >>> 28 !== 0) return false;
  if (format !== VERSION && badWord(word)) return false;
  const more = format === VERSION_RULES ? 1 : 0;
  if (o + 4 + more > length) return false;
  const rules = more ? d[o + 4] : 0;
  if (more && badRules(word, rules)) return false;
  let gold = 0;
  if (rules & GOLD_RULE) {
    const n = o + 5 < length ? d[o + 5] : 0;
    if (n === 0 || n > GOLD_BYTES || o + 6 + n > length) return false;
    gold = 1 + n;
  }
  if (word & CARRY_BIT) {
    const c = o + 4 + more + gold;
    if (c + CARRY_BYTES > length) return false;
    if ((d[c] | (d[c + 1] << 8)) > 300 || d[c + 2] > 3) return false;
    for (let i = 3; i < 6; i++) if (d[c + i] !== 255 && d[c + i] > 23) return false;
  }
  return rule !== 0 ? (rules & rule) !== 0 : (word & bit) !== 0;
}

/** The SimConfig a record rides on: every replay builds its Sim from this, never by hand. */
export function simConfigOf(r: Pick<RunRecord, 'seed' | 'chaos' | 'sled' | 'charmPool' | 'charmGates' | 'carry' | 'firstRun' | 'mech' | 'window' | 'core' | 'big' | 'tracks'> & { feel?: FeelConfig; endStage?: number; starter?: boolean }): SimConfig {
  const c: SimConfig = { seed: r.seed, chaos: r.chaos, sled: r.sled, charmPool: r.charmPool ?? STARTER_POOL };
  if (r.charmGates) c.charmGates = r.charmGates;
  if (r.carry) c.carry = r.carry;
  if (r.firstRun) c.firstRun = true;
  if (r.mech) c.mech = { lines: r.mech.lines === true };
  // (Round 12: the window, only beside round 11's rules, as the record carries it.)
  if (r.mech && r.window) c.window = true;
  if (c.window && r.core) c.core = true;
  if (c.core && r.big) c.big = true;
  if (c.big && r.tracks) c.tracks = r.tracks;
  // (Round 12: only a dev feel build's own run, not yet encoded, carries this.)
  if (r.feel) c.feel = r.feel;
  // (Only a short first run's own replay on its results, not yet encoded, carries this.)
  if (r.endStage !== undefined) c.endStage = r.endStage;
  if (r.starter) c.starter = true;
  return c;
}

/** A log's event token, applied at the start of the tick it precedes: every replay path calls this, so a token
 *  added later reaches them all. */
export function applyLogEvent(sim: Sim, e: LogEvent): void {
  if (e === LogEvent.Revive) sim.revive();
  else if (e === LogEvent.Showdown) sim.showdownWon();
  else if (e === LogEvent.Steal) sim.stealWisp();
  else if (e >= LogEvent.CatchWave && e <= LogEvent.CatchWall) sim.catchPower(CAUGHT[e - LogEvent.CatchWave]);
}

/** Replay a record to completion (crash or end of log). Calls onTick after each tick. */
export function replayRecord(r: RunRecord, onTick?: (sim: Sim) => void): Sim {
  const sim = new Sim(simConfigOf(r));
  const log = decodeLog(r.inputs);
  for (let t = 0; t < log.inputs.length; t++) {
    const ev = log.events.get(t);
    if (ev) for (const e of ev) applyLogEvent(sim, e);
    sim.step(log.inputs[t]);
    onTick?.(sim);
  }
  return sim;
}
