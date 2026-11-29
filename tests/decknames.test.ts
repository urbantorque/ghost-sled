import { describe, expect, it } from 'vitest';
import { HOME_RIDERS, ROSTER } from '../src/bot/roster';
import { ALMANAC } from '../src/game/almanac';
import { GRAVE_MORE, GRAVE_NAMES } from '../src/game/graveyards';
import { trialFor } from '../src/game/trial';
import { CHARMS, SYNERGIES } from '../src/sim/charms';
import { EVENTS, MOODS, rollChaos } from '../src/sim/chaos';
import { courseFor } from '../src/sim/course';
import { momentPlays, planLegends, planMoments, rollForVariant } from '../src/sim/moments';
import { MOUNTAINS, dailySeed } from '../src/sim/mountains';
import { STYLE_LABEL } from '../src/sim/scoring';
import { SLEDS } from '../src/sim/sleds';
import { TRICKS } from '../src/sim/tricks';
import { sledLine } from '../src/ui/deck/garage';
import { NAMES, charmName, charmWords, eventWords, graveName, legendWords, moodWords, mountainLine, mountainName, pieceGoal, pieceName, piecePlay, riderSaid, sledMove, sledName, slugOf, stageName, styleWords, synergyWords, titleName, trickName } from '../src/ui/deck/names';
import { trialWords } from '../src/ui/deck/trial';
import { twelveBio } from '../src/ui/deck/twelve';
import { heldReads } from '../scripts/playtest/r10-held';

// Round 10, wave B (the deck2 lane): the closed data's display words live in the deck, by key. The sim, the bot and the
// ghost pools keep their own names, lines and rules, unread for display: the TypeScript checker finds no read of one
// outside the closed files and the deck's mapper (scripts/playtest/r10-held.ts), and every key a screen can meet has its
// words here. With both held, the plain bars (tests/r10plain.test.ts) leave the closed data's strings out.

describe('the closed data is shown only through the deck', () => {
  it('has no reader of a closed display field outside the closed data and the deck mapper', { timeout: 180_000 }, () => {
    const reads = heldReads();
    expect(reads.map((r) => `${r.file}:${r.line} ${r.held} (${r.text})`)).toEqual([]);
  });
});

describe('every key a screen meets has its words', () => {
  it('names every mountain, its short name and its line, the Daily and the Cup too', () => {
    for (const id of [...MOUNTAINS.map((m) => m.id), 'daily', 'cup']) {
      expect(mountainName(id), id).not.toBe(id);
      expect(mountainLine(id), id).not.toBe('');
    }
  });

  it('names every stage of every mountain', () => {
    for (const m of MOUNTAINS) for (const s of courseFor(m.seed).stages) expect(`stage.${slugOf(s.name)}` in NAMES, `${m.id} ${s.name}`).toBe(true);
    for (const st of courseFor(MOUNTAINS[0].seed).stages) expect(stageName(st)).not.toMatch(/^Stage \d/);
  });

  it('names every set piece and its goal, on every mountain and on Dailies, and every variant has its ask', () => {
    const courses = [...MOUNTAINS.map((m) => courseFor(m.seed)), ...['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'].map((k) => courseFor(dailySeed(k)))];
    for (const c of courses) {
      for (const s of planMoments(c)) {
        expect(pieceName(s.key), s.key).not.toBe(s.key);
        expect(pieceGoal(s.key, s.verb), `${s.key} ${s.verb}`).not.toBe('');
      }
      const roll = rollChaos(c.seed, 1);
      for (let v = 0; v < 3; v++) for (const p of momentPlays(c, rollForVariant(c, roll, v))) expect(piecePlay(p), `${p.key} ${p.verb}:${p.style} ${p.variantKey}`).not.toBe('');
    }
  });

  it('names every legend and its line', () => {
    for (const m of MOUNTAINS)
      for (const lg of planLegends(courseFor(m.seed))) {
        if (!lg) continue;
        expect(legendWords(lg).name, `${m.id} ${lg.key}`).not.toBe('');
        expect(legendWords(lg).line, `${m.id} ${lg.key}`).not.toBe('');
      }
  });

  it('names every charm with its line and gist, and every pair', () => {
    for (const c of CHARMS) {
      expect(charmName(c.key), c.key).not.toBe(c.key);
      expect(charmWords(c.key, 'does'), c.key).not.toBe('');
      expect(charmWords(c.key, 'gist'), c.key).not.toBe('');
    }
    for (const s of SYNERGIES) {
      expect(synergyWords(s.key).name, s.key).not.toBe(s.key);
      expect(synergyWords(s.key).adds, s.key).not.toBe('');
    }
  });

  it('names every trick and every way of scoring', () => {
    for (const t of TRICKS) if (t.key !== 'none') expect(trickName(t.key), t.key).not.toBe(t.key);
    for (const k of Object.keys(STYLE_LABEL)) expect(styleWords(k), k).not.toBe(k);
  });

  it('names every sled, its line and its own move', () => {
    for (const s of SLEDS) {
      expect(sledName(s.key), s.key).not.toBe(s.key);
      expect(sledLine(s.key), s.key).not.toBe('');
      expect(sledMove(s.key), s.key).not.toBe('');
    }
  });

  it('names every mood with its rule and every event with its warning', () => {
    for (const m of MOODS) {
      expect(moodWords(m.key).name, m.key).not.toBe(m.key);
      expect(moodWords(m.key).rule, m.key).not.toBe('');
      expect(moodWords(m.key).mod, m.key).not.toBe('');
    }
    for (const e of EVENTS) if (e.key !== 'none') expect(eventWords(e.key).name, e.key).not.toBe(e.key);
  });

  it('gives every signature rider their lines, and every one of The Twelve a bio', () => {
    for (const r of [...ROSTER, ...HOME_RIDERS]) for (const k of ['pass', 'passed', 'won', 'lost'] as const) expect(riderSaid(r, k).length, `${r.key} ${k}`).toBeGreaterThan(0);
    for (const r of ROSTER) expect(twelveBio(r.key), r.key).not.toBe('');
    // (Two riders share the key 'wren': Old Wren of The Twelve and Gablefall's Wren Slater. Each says their own.)
    const oldWren = ROSTER.find((r) => r.key === 'wren')!;
    const slater = HOME_RIDERS.find((r) => r.key === 'wren')!;
    expect(riderSaid(oldWren, 'won')).not.toEqual(riderSaid(slater, 'won'));
  });

  it('names every graveyard and every title the level rewards give', () => {
    for (const g of [...GRAVE_NAMES, ...GRAVE_MORE]) expect(`grave.${slugOf(g)}` in NAMES, g).toBe(true);
    expect(graveName('Tumbler’s Gate')).toBe('Tumbler’s Gate');
    for (const p of ALMANAC) for (const r of p.rewards) if (r.kind === 'title') expect(`title.${slugOf(r.title)}` in NAMES, r.title).toBe(true);
    expect(titleName('Night Rider')).toBe('Night Rider');
  });

  it('says every week’s Trial from its keys, with no word missing', () => {
    for (let w = 1; w <= 52; w++) {
      const t = trialFor(`2027-W${String(w).padStart(2, '0')}`);
      const s = trialWords(t);
      expect(s.name, t.week).not.toMatch(/undefined|\{|^$/);
      expect(s.rule, t.week).not.toMatch(/undefined|\{|^$/);
    }
  });
});
