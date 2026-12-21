import { type Deck, deckOf } from './index';

// The pause card's words (round 10, W1 and W2), and the sheets' Back and Close.

export const PAUSE = {
  'pause.title': 'Paused',
  'pause.resume': 'Resume',
  'pause.restart': 'Restart',
  'pause.settings': 'Settings',
  'pause.photo': 'Photo',
  'pause.home': 'Home',
  'pause.quit': 'Quit Run?',
  'pause.quitAria': 'Quit Run? Press again to leave with no results.',
  'pause.missions.head': 'Missions',
  'pause.done': 'Done',
  'pause.of': '{v} of {t}',
  'pause.back': 'Back',
  'pause.close': 'Close',
} as const satisfies Deck;

export const tp = deckOf(PAUSE);
