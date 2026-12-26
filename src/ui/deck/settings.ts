import { type Deck, deckOf } from './index';

// The settings' words (round 10, W1 and W2): sound, quality and its line, the two switches.

export const SETTINGS = {
  'settings.sound.head': 'Sound',
  'settings.master': 'Master',
  'settings.music': 'Music',
  'settings.sfx': 'Effects',
  'settings.quality.head': 'Quality',
  'settings.q.auto': 'Auto',
  'settings.q.low': 'Low',
  'settings.q.medium': 'Medium',
  'settings.q.high': 'High',
  'settings.q.ultra': 'Ultra',
  'settings.q.autoNow': 'Auto picks {tier} for this device.',
  'settings.q.ultraLine': 'Ultra needs a strong graphics card.',
  'settings.q.fixed': 'Always {tier}.',
  'settings.hints': 'Control Hints',
  // (Round 12, b1: one setting for the pad's rumble and a phone's touch pulse, so one word for both.)
  'settings.rumble': 'Vibration',
  'settings.steer': 'Steering Help',
  'settings.steerLine': 'Let go and the sled turns back to the track.',
  'settings.on': 'On',
  'settings.off': 'Off',
} as const satisfies Deck;

export const ts = deckOf(SETTINGS);
