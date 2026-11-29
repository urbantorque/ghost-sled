import { type Deck, deckOf } from './index';

// The page's own words, before any script runs (round 10, wave B): the browser tab's title, the page's description and
// the boot screen. index.html holds `%deck:<id>%` where each goes; vite.config.ts deckHtml() writes these in, for the
// dev server and the build alike, so the page says them before the game loads.

export const BOOT = {
  'boot.title': 'Ghost Sled',
  'boot.description': 'Ghost Sled: race the ghosts of other players’ best runs down the mountain.',
  'boot.logo.1': 'Ghost',
  'boot.logo.2': 'Sled',
  'boot.loading': 'Loading Ghost Sled…',
  /** The game's own loading bar, once the script runs (ui/ui.ts). */
  'boot.wait': 'Loading…',
} as const satisfies Deck;

export const tbo = deckOf(BOOT);
