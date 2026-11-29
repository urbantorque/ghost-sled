// Round 10 (the cg lane): what the platform is told about the player's progress. Pure: no DOM, render or audio.
//
// - reportGameCompletedPercentage (https://docs.crazygames.com/sdk/game/): 0 to 100, moving forward, 100 only at a
//   real end, and the value sent again when the game starts. The game's one bar every run moves is the level (Rider
//   Rank: the Almanac's pages, almanac.ts), so the percentage is the experience earned toward its last page. The XP
//   never goes down (it is a measure, never spent), so neither does the percentage. Its curve is the game's own
//   pacing: the first pages are cheap, so a new player sees a few per cent in the first session. 100 is the last page
//   opened, and only that.
// - happytime (the same page): a site celebration for a real achievement, sparingly, never for a routine event. Until
//   round 10 the game sent it for any best that beat an older one, which a new player does almost every run. Now it is
//   sent for what a player remembers: a new mountain opened, a rider of The Twelve beaten (or the crown) or the top of
//   a mountain's ladder reached, on the results; and a grudge settled, as it happens in the run (app.ts, unchanged).
//   The facade still allows one in 120 s.

import { PAGES, pagesOpened, xpToPage } from '../game/almanac';
import type { SaveData } from '../game/save';

/** The share of the game done, 0 to 100, from the level's experience. 100 only with the Almanac's last page open. */
export function completionPercent(d: Pick<SaveData, 'rank'>): number {
  if (pagesOpened(d) >= PAGES) return 100;
  const xp = Math.max(0, Number(d.rank?.xp) || 0);
  return Math.max(0, Math.min(99, Math.floor((100 * xp) / xpToPage(PAGES))));
}

/** What a run's results found that might be worth the site's celebration. */
export interface RunFeats {
  /** Mountains this run opened. */
  opened: number;
  /** A rider of The Twelve beaten in a duel this run, or all twelve at once. */
  duelWon: boolean;
  /** The top of this mountain's ladder reached for the first time. */
  ladderTop: boolean;
}

/** Whether a run earns a happytime: a real achievement, never a best alone. */
export function happyFor(f: RunFeats): boolean {
  return f.opened > 0 || f.duelWon || f.ladderTop;
}
