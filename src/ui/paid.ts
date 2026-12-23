import type { ResultsModel } from './contract';
import { CALENDAR_GIFTS } from '../game/flame';
import { STAR_GIFTS } from '../game/mastery';

// What a run paid in all: its own gifts, and each other gift the game credited with it (app.ts, ladder.ts, rank.ts,
// settle.ts). The results say the one figure, on the garage's button (sequence.ts storyGifts).
//
// Pure: no DOM, render or audio imports.

/** A prize of gifts a step gave: its figure, read from its card's words ("70 gifts"). */
const giftsIn = (name: string): number => Number(/^([\d,]+)[\s\u00a0]+gifts$/.exec(name)?.[1].replace(/,/g, '') ?? 0);

/** Every gift the run paid: its own, a step's prize of gifts, the missions, the medals and places here, the stars, a race
 *  of The Twelve, and the seventh day's. */
export function paidTotal(m: ResultsModel): number {
  const flame = m.spine?.flame;
  return [
    m.giftsEarned,
    ...(m.spine?.opened ?? []).filter((o) => o.kind === 'gifts').map((o) => giftsIn(o.name)),
    ...m.missions.filter((v) => v.done && v.justCompleted).map((v) => v.reward),
    m.ladder?.gifts ?? 0,
    (m.mastery?.fresh.length ?? 0) * STAR_GIFTS,
    m.twelve?.gifts ?? 0,
    flame?.lit && flame.calendarDay === 7 ? CALENDAR_GIFTS : 0,
  ].reduce((sum, gifts) => sum + Math.max(0, gifts), 0);
}
