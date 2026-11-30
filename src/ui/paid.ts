import type { ResultsModel } from './contract';
import { ALL_NAMED, type Reach } from '../game/reached';
import { CALENDAR_GIFTS } from '../game/flame';
import { levelOf } from '../game/goals';
import { STAR_GIFTS } from '../game/mastery';
import { fmt } from './fmt';
import { td } from './deck/details';

// Round 10, wave B (the deck3 lane, DECISIONS 425): every gift a run paid, in Details, a line each and in plain words,
// so Details and the Garage door add up. The run's own gifts are the paid section's sum row ("+57 gifts from the run");
// these are the rest: a level's prize of gifts, the missions done, the place and medals on this mountain (the ladder's
// prizes, its top included, said as what they are for before the ladder is named), the stars, a race with one of The
// Twelve, and the calendar's seventh day. Then the total, when there is more than the run's own. Each figure is one
// the game already credited (app.ts, ladder.ts, rank.ts, settle.ts); this only says them. The results' card shows the
// same total (sequence.ts storyGifts, paidTotal): the sixth reader round read the card's "+127 gifts" beside Details'
// "207 gifts in all" as neither.
//
// Pure: no DOM, render or audio imports.

/** A prize of gifts a page gave: its figure, read from its card's words ("70 gifts"). */
const giftsIn = (name: string): number => Number(/^([\d,]+)[\s ]+gifts$/.exec(name)?.[1].replace(/,/g, '') ?? 0);

/** Each gift beyond the run's own, with its line, in the order a run pays them. */
function paidParts(m: ResultsModel, reach: Reach): Array<{ gifts: number; line: string }> {
  const out: Array<{ gifts: number; line: string }> = [];
  const add = (gifts: number, line: string): void => {
    if (gifts > 0) out.push({ gifts, line });
  };
  const sp = m.spine ?? null;
  for (const o of sp?.opened ?? []) {
    if (o.kind !== 'gifts') continue;
    const g = giftsIn(o.name);
    add(g, o.chapter ? td('details.paid.month', { gifts: fmt(g) }) : td('details.paid.level', { gifts: fmt(g), n: levelOf(o.page) }));
  }
  const done = m.missions.filter((v) => v.done && v.justCompleted);
  const mg = done.reduce((s, v) => s + v.reward, 0);
  add(mg, td('details.paid.missions', { gifts: fmt(mg), n: done.length }));
  const lad = m.ladder ?? null;
  if (lad && lad.gifts > 0) {
    const medals = lad.fresh.length > 0;
    const id = lad.topNow ? 'details.paid.top' : medals && lad.up > 0 ? 'details.paid.medalsPlace' : medals ? 'details.paid.medals' : 'details.paid.place';
    add(lad.gifts, td(id, { gifts: fmt(lad.gifts), n: lad.fresh.length }));
  }
  const stars = m.mastery?.fresh.length ?? 0;
  const sg = stars * STAR_GIFTS;
  add(sg, reach.stars ? td('details.paid.stars', { gifts: fmt(sg), n: stars }) : td('details.paid.goals', { gifts: fmt(sg), n: stars, mountain: m.mountain }));
  const tw = m.twelve ?? null;
  if (tw && tw.gifts > 0) add(tw.gifts, tw.tone === 'crowned' ? td('details.paid.crown', { gifts: fmt(tw.gifts) }) : td('details.paid.duel', { gifts: fmt(tw.gifts), name: tw.rider?.name ?? '' }));
  if (sp?.flame.lit && sp.flame.calendarDay === 7) add(CALENDAR_GIFTS, td('details.paid.day', { gifts: fmt(CALENDAR_GIFTS), n: 7 }));
  return out;
}

/** Every gift the run paid: its own, and the rest (the card's figure and Details' total). */
export function paidTotal(m: ResultsModel): number {
  return Math.max(0, m.giftsEarned) + paidParts(m, ALL_NAMED).reduce((s, p) => s + p.gifts, 0);
}

/** The lines after the paid section's sum row, in the order a run pays them, and the total last. */
export function paidLines(m: ResultsModel, reach: Reach): string[] {
  const parts = paidParts(m, reach);
  if (parts.length === 0) return [];
  return [...parts.map((p) => p.line), td('details.paid.all', { gifts: fmt(paidTotal(m)) })];
}
