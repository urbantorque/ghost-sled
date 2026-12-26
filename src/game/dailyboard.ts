import { ChaosEvent, Mood, type ChaosRoll } from '../sim/chaos';
import { LogEvent, MAX_RUN_TICKS, decodeLog } from '../sim/input';
import { dailyMountain, dailySeed } from '../sim/mountains';
import { hash32 } from '../sim/prng';
import { recordFromString, recordToString, replayRecord, type RunRecord } from '../sim/replay';
import { boardName } from '../ui/deck/names';
import type { PoolGhostData } from './ghostdata';

// The Daily's board of real riders (21 December 2026, the greenlight review's "Make racing friends work properly"): what
// the game and the service (server/) must agree on. The service rides every run it is sent again, from its inputs, and
// keeps the time that ride took: a claimed time is never read. A run sent has no name in it: a rider on the board is
// called by a number the service makes for that day (riderNumber, server/service.ts), so nobody's words, and nothing that
// follows a player from one day to the next, is ever shown or kept.
//
// Pure: no DOM, render or audio imports. (The service runs it too.)

/** The longest run the board takes, and the most a record may be written in: a slow finish is about four minutes. */
export const BOARD_MAX_TICKS = Math.min(MAX_RUN_TICKS, 10 * 60 * 60);
export const RECORD_MAX_CHARS = 6000;

/** Today's Race is one race for everyone (DECISIONS 520): clear weather, no event, and the day's own number, so a friend's
 *  time, yours and the stored riders' are of the same mountain on the same day. */
export function dailyChaos(day: string): ChaosRoll {
  return { mood: Mood.None, event: ChaosEvent.None, seed: hash32(dailySeed(day), 0xda11) };
}

/** Whether a run was of `day`'s race: its hill, its sled and its number. */
export function ofDay(rec: Pick<RunRecord, 'seed' | 'sled' | 'chaos'>, day: string): boolean {
  const d = dailyMountain(day);
  const c = dailyChaos(day);
  return rec.seed === d.seed && rec.sled === d.sled && rec.chaos.mood === c.mood && rec.chaos.event === c.event && rec.chaos.seed === c.seed;
}

/** A rider's number on the board, 1000 to 9999, from the hash the service made for the day. */
export function riderNumber(hash: number): number {
  return 1000 + (Math.abs(Math.trunc(hash)) % 9000);
}

/** The run as it is sent to the board: the ride alone, no name. */
export function boardRecord(rec: RunRecord): string {
  return recordToString({ ...rec, name: '' });
}

/** Whether a run may stand on `day`'s board, by what it says of itself: today's hill, sled and weather, no revive, nothing
 *  carried in. Null when it may, else why not (a word for a log, never shown). */
export function boardRefuses(rec: RunRecord, day: string): string | null {
  if (!ofDay(rec, day)) return 'race';
  if (rec.carry) return 'carry';
  // (22 December 2026, DECISIONS 504: one board, one set of rules. A sled left alone is quicker under the old ones.)
  if (!rec.tracks) return 'rules';
  if (rec.ticks > BOARD_MAX_TICKS) return 'long';
  for (const at of decodeLog(rec.inputs, BOARD_MAX_TICKS).events.values()) if (at.includes(LogEvent.Revive)) return 'revive';
  return null;
}

/** A run sent to `day`'s board, ridden again: its finish in ticks and the record to keep, or null. Never throws. */
export function checkRun(raw: string, day: string): { ticks: number; record: string } | null {
  if (raw.length === 0 || raw.length > RECORD_MAX_CHARS) return null;
  try {
    const rec = recordFromString(raw);
    if (boardRefuses(rec, day) !== null) return null;
    const sim = replayRecord(rec);
    // (What a record says of its own score and length is made what the ride gave, for whoever reads it next.)
    return sim.finished && sim.s.finishTick > 0 ? { ticks: sim.s.finishTick, record: boardRecord({ ...rec, score: sim.score, distance: sim.distance }) } : null;
  } catch {
    return null;
  }
}

/** Riders the Daily's room lists. */
export const BOARD_ROWS = 8;

/** The board's riders as ghosts for the day's field (field.ts pickField), all but this device's own (`mine`, its number
 *  for the day): your best rides already. A record this build cannot read is left out. */
export function boardGhosts(riders: readonly { rider: number; ticks: number; record: string }[], day: string, mine: number | null): PoolGhostData[] {
  return riders.flatMap((r) => {
    if (r.rider === mine || r.record.length > RECORD_MAX_CHARS) return [];
    try {
      const rec = recordFromString(r.record);
      if (boardRefuses(rec, day) !== null) return [];
      return [{ name: boardName(r.rider), score: rec.score, distance: rec.distance, ticks: rec.ticks, finishTick: r.ticks, sled: rec.sled, mood: rec.chaos.mood, event: rec.chaos.event, record: r.record }];
    } catch {
      return [];
    }
  });
}
