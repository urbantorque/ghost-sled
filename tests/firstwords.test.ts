import { afterEach, describe, expect, it } from 'vitest';
import { FINISH_CARD, cardAsk } from '../src/ui/notices';
import { lineTag, WARD_TAG } from '../src/ui/fx';
import { hudAsks } from '../src/ui/hud';
import { askLesson, lessonAsk } from '../src/game/hints';
import { heldBack, RANK, Voice, type Ask } from '../src/game/voice';
import type { HintKind } from '../src/ui/contract';

// Fewer words (21 December 2026, the greenlight review's "Cut, don't add", the owner's "Implement all of the improvements
// you suggested"): a save's first run said about thirty new things before its first stage line. voice.ts heldBack keeps
// run 1 to the three lessons, one race line, your own falls and saves, and the finish; run 2 brings the lantern, the gates
// and the race; run 3 the rest. These pin what each run may say.

const line = (id: string, rank: number, more: Partial<Ask> = {}): Ask => ({ id, place: 'top', rank, words: id, wait: 1000, ...more });
const lessons = (run: number, ks: HintKind[]): HintKind[] => ks.filter((k) => !heldBack(lessonAsk(k), run));

let v: Voice;
const at = (run: number): Voice => {
  v = new Voice();
  v.settleMs = 0;
  v.start(run);
  return v;
};
afterEach(() => v?.stop());

/** Asks an event, runs the Voice until it is said or dropped, and says which. */
function said(q: Voice, a: Ask): boolean {
  let up = false;
  let gone = false;
  q.event(a, { show: () => (up = true), drop: () => (gone = true) });
  for (let i = 0; i < 400 && !up && !gone; i++) q.frame(q.t + 50);
  if (up) q.done(a.id);
  return up;
}

describe('what a first run says', () => {
  it('three lessons, the way back, the boost (asked for with a caught power only), and nothing else of the lessons', () => {
    const all: HintKind[] = ['steer', 'crouch', 'pop', 'back', 'dash', 'stomp', 'drift', 'spin', 'flip', 'draft', 'charm', 'line', 'lineMissed', 'gift', 'combo', 'lights'];
    expect(lessons(1, all)).toEqual(['steer', 'crouch', 'pop', 'back', 'dash']);
    expect(lessons(2, all)).toEqual(all);
  });

  it('one line of the race, and no other', () => {
    const q = at(1);
    q.frame(21_000);
    expect(said(q, line('pass:1', RANK.raceWord, { sys: 'race' }))).toBe(true);
    q.frame(q.t + 5000);
    expect(said(q, line('pass:2', RANK.raceWord, { sys: 'race' }))).toBe(false);
    // The next run says them all, and the next first run its one again.
    const r = at(2);
    r.frame(21_000);
    for (const id of ['a', 'b', 'c']) {
      expect(said(r, line(id, RANK.raceWord, { sys: 'race' })), id).toBe(true);
      r.frame(r.t + 3000);
    }
    q.start(1);
    q.frame(21_000);
    expect(said(q, line('pass:3', RANK.raceWord, { sys: 'race' }))).toBe(true);
    q.stop();
  });

  it('your fall, your save, a danger and the finish, always', () => {
    for (const run of [1, 2, 3]) {
      expect(heldBack({ id: 'x', ...WARD_TAG }, run)).toBe(false);
      expect(heldBack({ id: FINISH_CARD, ...cardAsk({ spec: { type: 'finish' } as never, pri: 0, key: 'finish', at: 0 }, 0) }, run)).toBe(false);
      for (const what of ['ward', 'falls']) expect(heldBack({ id: 'c', ...cardAsk({ spec: { type: 'first', what, text: 'x' } as never, pri: 0, key: 'f', at: 0 }, 0) }, run)).toBe(false);
      expect(heldBack(hudAsks().danger, run)).toBe(false);
    }
  });

  it('no points, combo, landing, race pill, set piece or first card', () => {
    const asks = hudAsks();
    for (const a of [asks.pill, asks.raceLine, asks.toLine, asks.combo, asks.paid, asks.score]) expect(heldBack(a, 1), a.id).toBe(true);
    for (const rank of [RANK.piece, RANK.first, RANK.take, RANK.raceCard, RANK.stage, RANK.landing, RANK.jump, RANK.name, RANK.grave, RANK.world]) expect(heldBack({ id: 'x', rank }, 1)).toBe(true);
    const good = lineTag('normal', undefined, {});
    expect(heldBack({ id: 'line', ...good }, 1)).toBe(true);
  });

  it('drops what it leaves unsaid at once, so no queue waits on it', () => {
    const q = at(1);
    q.frame(1000);
    let dropped = -1;
    q.event(line('card:piece', RANK.piece, { wait: 9000 }), { show: () => undefined, drop: () => (dropped = q.t) });
    q.frame(1016);
    expect(dropped).toBe(1016);
  });

  it('a lesson it leaves unsaid keeps nothing else back', () => {
    const q = at(1);
    q.frame(21_000);
    q.event(line('w', RANK.fall, { right: true }), { show: () => undefined });
    q.frame(21_016);
    q.done('w');
    let up = -1;
    q.event(line('pass', RANK.raceWord, { sys: 'race', wait: 9000 }), { show: () => (up = q.t) });
    for (let i = 0; i < 200 && up < 0; i++) {
      expect(askLesson(q, 'lights')).toBe(false);
      q.frame(q.t + 16);
    }
    expect(up).toBeGreaterThan(0);
    expect(up - 21_016).toBeLessThan(1800);
  });
});

describe('what a second run adds', () => {
  it('the race pill, the lantern’s card, the gate’s row, the set pieces and the way to the line; no points or combos yet', () => {
    const asks = hudAsks();
    for (const a of [asks.pill, asks.raceLine, asks.toLine]) expect(heldBack(a, 2), a.id).toBe(false);
    for (const rank of [RANK.row, RANK.piece, RANK.first, RANK.take, RANK.raceCard, RANK.raceWord, RANK.stage]) expect(heldBack({ id: 'x', rank }, 2)).toBe(false);
    for (const a of [asks.combo, asks.paid, asks.score]) expect(heldBack(a, 2), a.id).toBe(true);
    for (const rank of [RANK.jump, RANK.landing, RANK.grave, RANK.name, RANK.best, RANK.world, RANK.line, RANK.chatter]) expect(heldBack({ id: 'x', rank }, 2)).toBe(true);
  });

  it('and a third holds nothing back', () => {
    for (const rank of Object.values(RANK)) expect(heldBack({ id: 'x', rank }, 3)).toBe(false);
  });
});
