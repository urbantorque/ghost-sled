import { type Deck, deckOf } from './index';

// The reel's words (round 10, W1 and W2): its title cards, a short line a shot with every figure's word, the small
// word over each card, and its controls. "Set piece" reads as a challenge, as the word list says.

export const REEL = {
  'reel.card.leap': 'Best jump, {s}',
  'reel.card.leap2': 'Big air, {s}',
  'reel.card.pass': 'Passed {name}',
  'reel.card.passAt': 'Passed {name} at {place}',
  'reel.card.piece': '{name}, won',
  'reel.card.legend': 'A legend',
  'reel.card.speed': 'Top speed, {n} m/s',
  'reel.card.finish': 'Over the line in {time}',
  'reel.card.finishPlace': '{place} over the line, {time}',
  'reel.card.wreck': 'The run ended at {m}',
  'reel.kick.leap': 'In the air',
  'reel.kick.pass': 'The race',
  'reel.kick.piece': 'Challenge',
  'reel.kick.legend': 'Legend',
  'reel.kick.speed': 'Flat out',
  'reel.kick.finish': 'The finish',
  'reel.kick.wreck': 'The end',
  'reel.title': 'Your run, as a film',
  'reel.titleClip': 'Your run, as a clip',
  'reel.cutting': 'Making the film…',
  'reel.cuttingClip': 'Making the clip…',
  'reel.pause': 'Pause',
  'reel.play': 'Play',
  'reel.skip': 'Skip',
  'reel.cancel': 'Cancel',
  'reel.ready': 'Getting ready…',
  'reel.recording': 'Recording',
  'reel.again': 'Watch Again',
  'reel.share': 'Share',
} as const satisfies Deck;

export const tl = deckOf(REEL);
