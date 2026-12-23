import { describe, expect, it } from 'vitest';
import { type Deck, deckOf, fill, slotsOf } from '../src/ui/deck';

// Round 10 (W1): the copy deck's lookup. Screens' own decks are held by the deck lane's tests.

const D = {
  'test.again': 'Ride Again',
  'test.ghosts': { one: '1 more ghost opens {mountain}', other: '{n} more ghosts open {mountain}' },
  'test.gifts': { zero: 'No gifts yet', one: '1 gift', other: '{n} gifts' },
  'test.time': 'Stage {stage}: {time}',
} as const satisfies Deck;

describe('the copy deck', () => {
  const t = deckOf(D);

  it('returns a plain entry as written', () => {
    expect(t('test.again')).toBe('Ride Again');
  });

  it('picks the plural form by n and fills its slots', () => {
    expect(t('test.ghosts', { n: 1, mountain: 'Frostfang' })).toBe('1 more ghost opens Frostfang');
    expect(t('test.ghosts', { n: 2, mountain: 'Frostfang' })).toBe('2 more ghosts open Frostfang');
    expect(t('test.gifts', { n: 0 })).toBe('No gifts yet');
    expect(t('test.gifts', { n: 1275 })).toBe('1,275 gifts');
  });

  it('groups numbers, passes strings through, and leaves an unknown slot visible', () => {
    expect(t('test.time', { stage: 2, time: '0:48.4' })).toBe('Stage 2: 0:48.4');
    expect(fill('Hi {name}', {})).toBe('Hi {name}');
  });

  it('lists the slots an entry asks for', () => {
    expect(slotsOf(D['test.ghosts']).sort()).toEqual(['mountain', 'n']);
    expect(slotsOf(D['test.again'])).toEqual([]);
  });
});
