import { MOUNTAINS } from '../sim/mountains';
import type { FlameView, RankBarView, ResultsSpine, RewardCard, TitleSpine } from '../ui/contract';
import { ALMANAC, PAGES, type Reward, hourOpen, mirrorOpen, pageAt, rewardName, titlesEarned } from './almanac';
import { CALENDAR_GIFTS, CALENDAR_XP, flameNow } from './flame';
import { medalsToNext } from './medals';
import type { SpineOutcome } from './rank';
import type { SaveData } from './save';

// The spine's models for the screens (round 8): the results' part (the bar filling, what opened, the flame,
// the one button) and the title's (the bar, the flame and its calendar, the one line of news). Nothing here touches
// the DOM.
//
// Pure: no DOM, render or audio imports.

function card(r: Reward, page: number, chapter: string | null = null, name: string = rewardName(r)): RewardCard {
  // (A mirror's card names its mountain's id too: its Almanac page rides it, the modes lane.)
  return r.kind === 'mirror' || r.kind === 'hour' ? { kind: r.kind, name, page, chapter, mountain: r.mountain } : { kind: r.kind, name, page, chapter };
}

/** The rank bar at an amount of XP. */
export function rankBar(xp: number, title: string | null = null): RankBarView {
  const at = pageAt(xp);
  return { page: at.page, of: PAGES, xp, into: at.into, need: at.need, toGo: medalsToNext(xp), next: at.page < PAGES ? ALMANAC[at.page].rewards.map((r) => card(r, at.page + 1)) : null, title };
}

/** The results' spine part, from the settle's outcome and the save after it. */
export function resultsSpine(o: SpineOutcome, d: SaveData): ResultsSpine {
  return {
    ticks: o.ticks.map((t) => ({ ...t })),
    before: rankBar(o.xpBefore, d.title ?? null),
    after: rankBar(o.xpAfter, d.title ?? null),
    opened: o.opened.map((x) => ({ ...card(x.reward, x.page, x.chapter ?? null, x.name), ...(x.from ? { from: x.from } : {}) })),
    flame: { lit: o.flame.lit, streak: o.flame.streak, calendarDay: o.flame.calendar, embered: o.flame.embered, emberEarned: o.flame.emberEarned },
    primary: { kind: o.primary.kind, text: o.primary.text, sub: o.primary.sub, aria: o.primary.aria },
  };
}

export function flameView(d: SaveData, today: string): FlameView {
  const f = flameNow(d.flame, today);
  return { ...f, calendar: CALENDAR_XP.map((xp, i) => ({ day: i + 1, xp, gifts: i === 6 ? CALENDAR_GIFTS : 0, ember: i === 6 })) };
}

export function titleSpine(d: SaveData, today: string): TitleSpine {
  return {
    bar: rankBar(d.rank?.xp ?? 0, d.title ?? null),
    flame: flameView(d, today),
    mirrors: MOUNTAINS.filter((m) => mirrorOpen(d, m.id)).map((m) => m.id),
    hours: MOUNTAINS.filter((m) => hourOpen(d, m.id)).map((m) => m.id),
    titles: titlesEarned(d),
  };
}
