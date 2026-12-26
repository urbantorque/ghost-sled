import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LINES_RUN } from '../src/sim/mech';
import { MOUNTAINS } from '../src/sim/mountains';
import { Sim } from '../src/sim/sim';
import { duelsOn, liveRules, recordRules, trialRules } from '../src/game/windowrules';

// Round 12, f2 (notes/r12-f2.md, the critics' n16 and n39): the game's own switch-on of the window. app.ts cannot be
// imported in node, so the rules it hands a run live in windowrules.ts, pinned here, and app.ts is held to calling them.

describe('the rules the game hands a run', () => {
  it('every live run rides round 11 rules and the window; the lines from run 6', () => {
    for (let runs = 0; runs < 12; runs++) {
      const r = liveRules(runs);
      expect(r.window, `${runs}`).toBe(true);
      // (22 December 2026, DECISIONS 504: and the core ride.)
      expect(r.core, `${runs}`).toBe(true);
      // (DECISIONS 507: and the big walls.)
      expect(r.big, `${runs}`).toBe(true);
      // (DECISIONS 516: and the Ghost Tracks.)
      expect(r.tracks, `${runs}`).toEqual({});
      expect(r.mech, `${runs}`).toEqual({ lines: runs + 1 >= LINES_RUN });
    }
    expect(LINES_RUN).toBe(6);
    expect(liveRules(0).mech!.lines).toBe(false);
    expect(liveRules(5).mech!.lines).toBe(true);
  });

  it("the dev switches: ?lamps stands the lines, ?r10rules rides round 10's and so no window, ?r11rules round 11's", () => {
    expect(liveRules(0, { lamps: true })).toEqual({ mech: { lines: true }, window: true, core: true, big: true, tracks: {} });
    expect(liveRules(9, {}, { help: true, gold: [1, 2] }).tracks).toEqual({ help: true, gold: [1, 2] });
    expect(liveRules(9, { r14: true })).toEqual({ mech: { lines: true }, window: true, core: true, big: true });
    expect(liveRules(9, { r13: true })).toEqual({ mech: { lines: true }, window: true, core: true });
    expect(liveRules(9, { r12: true })).toEqual({ mech: { lines: true }, window: true });
    expect(liveRules(9, { r10: true })).toEqual({});
    expect(liveRules(9, { r11: true })).toEqual({ mech: { lines: true } });
    expect(liveRules(0, { r10: true, r11: true })).toEqual({});
    // (A release without ?debug passes no switch, and these are its rules. With ?debug, round 10's tester path, a release
    // passes ?lamps and ?r10rules (app.ts reads them behind DEV_ON) and rides the rules above; ?r11rules it never
    // passes (behind import.meta.env.DEV alone).)
    expect(liveRules(3, { lamps: false, r10: false, r11: false })).toEqual(liveRules(3));
    expect(liveRules(3, { lamps: true, r10: true, r11: false })).toEqual({});
  });

  it("a demo rides its record's rules, the window only beside round 11's", () => {
    expect(recordRules({ mech: { lines: true }, window: true })).toEqual({ mech: { lines: true }, window: true });
    expect(recordRules({ mech: { lines: false } })).toEqual({ mech: { lines: false } });
    expect(recordRules({ mech: { lines: true }, window: true, core: true })).toEqual({ mech: { lines: true }, window: true, core: true });
    expect(recordRules({ mech: { lines: true }, window: true, core: true, big: true })).toEqual({ mech: { lines: true }, window: true, core: true, big: true });
    expect(recordRules({ mech: { lines: true }, window: true, core: true, big: true, tracks: { help: true } }).tracks).toEqual({ help: true });
    expect(recordRules({ mech: { lines: true }, window: true, core: true, tracks: {} }).tracks).toBeUndefined();
    expect(recordRules({ mech: { lines: true }, window: true, big: true })).toEqual({ mech: { lines: true }, window: true });
    expect(recordRules({ window: true, core: true })).toEqual({});
    expect(recordRules({ window: true })).toEqual({});
    expect(recordRules({})).toEqual({});
  });

  it("a Trial keeps the player's round 11 rules and the window, and drops the rest of the run's extra", () => {
    const live = { ...liveRules(2), charmPool: 7, firstRun: true };
    expect(trialRules(live)).toEqual({ mech: { lines: false }, window: true, core: true, big: true, tracks: {} });
    expect(trialRules(liveRules(2, { r11: true }))).toEqual({ mech: { lines: false } });
    expect(trialRules(liveRules(2, { r10: true }))).toEqual({});
  });

  it("showdowns are off only on a window run that is the save's first", () => {
    const seed = MOUNTAINS[0].seed;
    const cfg = { seed, chaos: { mood: 0, event: 0, seed: 1 }, sled: 0 };
    expect(duelsOn(new Sim({ ...cfg, ...liveRules(0), firstRun: true }))).toBe(false);
    expect(duelsOn(new Sim({ ...cfg, ...liveRules(1) }))).toBe(true);
    expect(duelsOn(new Sim({ ...cfg, ...liveRules(0, { r11: true }), firstRun: true }))).toBe(true);
    expect(duelsOn(new Sim({ ...cfg, firstRun: true }))).toBe(true);
  });

  it('app.ts reaches the window through these alone, each once, where a run is made', () => {
    const app = readFileSync(resolve(__dirname, '../src/game/app.ts'), 'utf8');
    const count = (re: RegExp): number => (app.match(re) ?? []).length;
    expect(count(/Object\.assign\(extra, liveRules\(even \? EVEN_RUNS : d\.runs, \{ lamps: DEV_ON && DEV\.has\('lamps'\), r10: DEV_ON && DEV\.has\('r10rules'\), r11: import\.meta\.env\.DEV && DEV\.has\('r11rules'\), r12: import\.meta\.env\.DEV && DEV\.has\('r12rules'\), r13: import\.meta\.env\.DEV && DEV\.has\('r13rules'\), r14: import\.meta\.env\.DEV && DEV\.has\('r14rules'\) \}, this\.ownTracks\(\)\)\);/g)).toBe(1);
    expect(count(/\.\.\.recordRules\(rec\) \};/g)).toBe(1);
    expect(count(/const rules = trialRules\(extra\);/g)).toBe(1);
    expect(count(/Object\.assign\(extra, rules\);/g)).toBe(1);
    expect(count(/this\.ghosts\.rivalProbe\(this\.run\.sim\.lineZ, this\.run\.sim\.mx !== null, duelsOn\(this\.run\.sim\)\)/g)).toBe(1);
    // (Nothing else in app.ts sets the window by hand.)
    expect(count(/\.window = /g)).toBe(0);
    expect(count(/delete extra\.window/g)).toBe(0);
  });
});
