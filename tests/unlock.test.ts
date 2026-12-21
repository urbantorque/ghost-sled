import { describe, expect, it } from 'vitest';
import { MOUNTAINS } from '../src/sim/mountains';
import { defaultSave, merge, type SaveData } from '../src/game/save';
import { mountainOpen } from '../src/game/twelve';
import { nextMountain, openByFinish, openerOf, unlockMark, UNLOCK_ORDER } from '../src/game/unlock';

// The greenlight review, 21 December 2026: finishing a mountain opens the next; ghosts beaten still open them, unsaid.

const parseSave = (json: string, name: string): SaveData => merge(defaultSave(name), JSON.parse(json) as Partial<SaveData>, '2026-12-21');
const open = (d: { ghostsPassed: number; opened?: number }): string[] => UNLOCK_ORDER.filter((m) => mountainOpen(d, m)).map((m) => m.id);
const best = (time: number) => ({ score: 1, distance: 4560, record: '', time });

describe('finishing a mountain opens the next', () => {
  it('one at a time down the whole ladder, and never the finale', () => {
    const d: { ghostsPassed: number; opened?: number } = { ghostsPassed: 0 };
    expect(open(d)).toEqual(['pinecrest']);
    for (let i = 0; i < UNLOCK_ORDER.length; i++) {
      expect(nextMountain(d)?.from.id ?? null).toBe(i < UNLOCK_ORDER.length - 1 ? UNLOCK_ORDER[i].id : null);
      openByFinish(d, UNLOCK_ORDER[i].id);
      expect(open(d)).toHaveLength(Math.min(i + 2, UNLOCK_ORDER.length));
    }
    expect(mountainOpen(d, MOUNTAINS.find((m) => m.finale)!)).toBe(false);
  });

  it('a second finish, an early one or a key that is no mountain opens nothing more', () => {
    const d: { ghostsPassed: number; opened?: number } = { ghostsPassed: 0 };
    openByFinish(d, 'pinecrest');
    openByFinish(d, 'pinecrest');
    expect(open(d)).toEqual(['pinecrest', 'frostfang']);
    for (const k of ['daily:2026-12-21', 'mirror:pinecrest', 'lanternfall', '']) openByFinish(d, k);
    expect(unlockMark(d)).toBe(4);
  });

  it('ghosts beaten still open mountains, and a finish never takes any back', () => {
    const d: { ghostsPassed: number; opened?: number } = { ghostsPassed: 13 };
    expect(open(d)).toEqual(['pinecrest', 'frostfang', 'gablefall', 'ember']);
    openByFinish(d, 'pinecrest');
    expect(d.opened).toBeUndefined();
    expect(nextMountain(d)).toMatchObject({ mountain: { id: 'oldrun' }, from: { id: 'ember' } });
  });

  it('names the one before on every lock but the first and the finale', () => {
    expect(UNLOCK_ORDER.map((m) => openerOf(m)?.id ?? null)).toEqual([null, 'pinecrest', 'frostfang', 'gablefall', 'ember', 'oldrun', 'sakura']);
    expect(openerOf({ id: 'lanternfall' })).toBeNull();
  });
});

describe('the save', () => {
  it('an old save is given what its finishes had earned, and keeps what its ghosts opened', () => {
    const slow = parseSave(JSON.stringify({ ...defaultSave('Slow'), runs: 3, best: { pinecrest: best(300), frostfang: best(290) } }), 'x');
    expect(open(slow)).toEqual(['pinecrest', 'frostfang', 'gablefall']);
    const quick = parseSave(JSON.stringify({ ...defaultSave('Quick'), runs: 9, ghostsPassed: 25, best: { pinecrest: best(130) } }), 'x');
    expect(open(quick)).toHaveLength(6);
    // (A best that never reached the line opened nothing.)
    const fell = parseSave(JSON.stringify({ ...defaultSave('Fell'), runs: 1, best: { pinecrest: { score: 1, distance: 900, record: '' } } }), 'x');
    expect(open(fell)).toEqual(['pinecrest']);
  });

  it('keeps the mark across a save and a load, and reads a broken one as none', () => {
    const d = defaultSave('Ada');
    openByFinish(d, 'pinecrest');
    expect(open(parseSave(JSON.stringify(d), 'Ada'))).toEqual(['pinecrest', 'frostfang']);
    for (const opened of [-4, 'all', null]) expect(open(parseSave(JSON.stringify({ ...defaultSave('Ada'), opened }), 'Ada'))).toEqual(['pinecrest']);
  });
});
