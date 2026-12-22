import { type Deck, deckOf } from './index';

// The words of `?log`, the session log's page (ui/logview.ts, game/sessionlog.ts; 21 December 2026). A tester's tool, as
// `?fps` is: only the page's address opens it, never a screen a player reaches, so scripts/playtest/r10-words.ts leaves
// its words out of a player's (DEV_FILES).

export const LOG = {
  'log.title': 'Session Log',
  'log.kept': 'Kept in this browser only. Nothing is sent anywhere.',
  'log.empty': 'No sessions yet. Play a run here, then come back.',
  'log.copy': 'Copy',
  'log.copied': 'Copied',
  'log.copyFail': 'Select and copy',
  'log.clear': 'Clear',
  'log.clearSure': 'Clear All Sessions',
  'log.play': 'Open the Game',
  'log.touch': 'Touch, {w} × {h}',
  'log.desk': 'Mouse or keys, {w} × {h}',
  'log.new': 'New player',
  'log.back': { one: '{n} run before this', other: '{n} runs before this' },
  'log.lasted': 'Lasted {time}',
  'log.rides': { one: '{n} ride', other: '{n} rides' },
  'log.lines': { one: '{n} finish', other: '{n} finishes' },
  'log.falls': { zero: 'no falls', one: '{n} fall', other: '{n} falls' },
  'log.leftRun': 'Left in the middle of a run, {m} down',
  'log.leftMenu': 'Left between runs',
  'log.ride': 'Set off on {what}, run {n}',
  'log.fall': 'Fell at {m}: {what}',
  'log.wreck': 'Wrecked at {m}: {what}',
  'log.line': 'Finished in {time}, place {n} of {of}',
  'log.said': { one: '{n} message shown', other: '{n} messages shown' },
  'log.pause': 'Paused at {m}',
  'log.resume': 'Rode on',
  'log.restart': 'Restarted at {m}',
  'log.quit': 'Went Home at {m}',
  'log.hide': 'Left the page',
  'log.hideRun': 'Left the page at {m}',
  'log.show': 'Came back',
  'log.open': 'Opened {what}',
  'log.why.tree': 'a tree',
  'log.why.rock': 'a rock',
  'log.why.forest': 'the forest',
  'log.why.landing': 'a bad landing',
  'log.why.yeti': 'a yeti',
  'log.why.avalanche': 'the avalanche',
  'log.why.daylight': 'the daylight',
  'log.why.chimney': 'a chimney',
} as const satisfies Deck;

export const tg = deckOf(LOG);
