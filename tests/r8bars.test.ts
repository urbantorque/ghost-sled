import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { barDecisions, barExpression, barFirstMinute, barFirstMinuteRead, barNoDeadRuns, barOneRunAway, barStillNew, career, clumsyFinishes, firstRun, loadMods } from '../scripts/playtest/r8career';

// Round 8's bars (prompts/round-8-beauty-and-the-hook.md section 2), at a size the suite can ride: one career of
// the mid pilot (50 runs, the Daily from its second day), first runs by the
// prompted clumsy pilot and novice, the clumsy pilot's thirty, and five expert runs. scripts/playtest/r8-bars.ts
// rides the full sizes (100-run careers for the mid pilot and the novice, the run 50 bar at run 50) and prints the
// numbers.
//
// A bar the build does not meet is `it.fails`, so the suite stays green and the bar is still asserted: when the
// round's work makes it pass, `it.fails` turns red and must become `it`. Each says what it measured before the
// round's work and with milestone 3's spine on the SIM_VERSION 9 sim (notes/r8-spine.md has the tables).

const M = await loadMods('.', (p) => import(/* @vite-ignore */ `../${p}`));
// (The Daily's generated pools are kept in the temp folder, by course seed and sim version.)
const runs = career(M, { pilot: 'mid', runs: 50, perDay: 4, daily: true, cacheDir: join(tmpdir(), 'ghostsled-r8bars') });
const first30 = runs.slice(0, 30);

describe('round 8 bars', () => {
  it('the career settles every run into the save as the app does', () => {
    expect(runs).toHaveLength(50);
    expect(runs.some((r) => r.facts.key.startsWith('daily:'))).toBe(true);
    expect(runs[runs.length - 1].after.lifetimeGifts).toBeGreaterThan(0);
    expect(runs[runs.length - 1].after.page).toBeGreaterThan(0);
    for (const r of runs) expect(r.results.primary.length).toBeGreaterThan(0);
  });

  // Before the spine: 5 of the mid pilot's first 30 runs were dead. With it: none (a page, a sticker, the day's
  // flame, a contract or a mission on every one), and 5 in its first 100. Counted as the main lane ruled: a ladder
  // rung, a star that is not a medal, a pass and a best do not count (DEAD_RUN_COUNTS).
  // (The merge: once the career rides the game's own SimConfig, the Almanac's pool and gates and the first run, and
  // the field's rival probe, as app.ts does, runs 27 and 28, the third and fourth of day 7 on Ember after a duel
  // won, gain only passes; notes/r8-int.md.) Phase 3: the day's board refills (a contract met is replaced by one on that
  // mountain, three times a day): none dead in 30, 1 in 100.
  it('no dead runs: every one of the first 30 gains something the save keeps', () => {
    const b = barNoDeadRuns(first30);
    expect(b.deadStrict).toEqual([]);
  });

  // Before the spine the button named a reachable goal after 38 of the mid pilot's 100 runs; with the spine's rule
  // (game/goals.ts) and its form contract, after all 100, and all 100 of the novice's.
  // (Round 12, p1: 27 of 30 once Pinecrest's first-run opener is taken with a clean start (field.ts FIRST_CLEAN_M). The
  // career's run 1 is that first run, so every run after it rides another way; with the old opener, 30 of 30. On the
  // three that miss (runs 13, 16 and 30: a Daily, Pinecrest and a Cup) the spine's own goals in reach are only contracts
  // another mountain serves, which the button never names (goals.ts primaryButton, round 9). This harness counts in
  // reach a duel the spine does not: its quickest finish on the duel's mountain is from the last REACH_RUNS runs there,
  // however long ago (r8career nearGoals), the spine's from the save's recent runs (goals.ts nextGoals). It also reads
  // the missions after the day's swap, the button before it. scripts/r12/p1-career.ts, notes/r12-p1.md.)
  // (DECISIONS 517: met, 30 of 30, with the guards as the goals: a rider you have not beaten is always one race away.)
  // (Round 12, p1, the critic's minor 6: today's figure held as a floor, so a further slide fails.)
  // (DECISIONS 512: goals are the medals', the ladder's and the riders' now, and a page, a mission and a daily goal are
  // none. 28 of 30: 16 when the button said "Gold is 40.2 s away"; the rest once it named the rider just ahead while the
  // next medal is more than one good run away, and, after a day's race with nothing left near, the mountain where a goal
  // is nearest. The two: run 1, which only opens the next mountain, and run 28, whose rider ahead the harness counts
  // from its quickest run of late, not its best.)
  // (DECISIONS 532: 27 of 30 with the Cup out of the career, whose place other runs take: run 1, which this whole-mountain
  // career still rides against nobody, and two of the daily race, which has its own button and its own reason.)
  it('always one run away, as it stands: the one button names a goal reachable next run after at least 27 of 30', () => {
    expect(barOneRunAway(first30).primaryNames).toBeGreaterThanOrEqual(27);
  });

  // On SIM_VERSION 9: two kinds (a dash, and a fork's channel); a mid run makes about a dozen dashes, so the count
  // passes and the kinds do not. With the sim lane's batch merged and the career riding the field's rival probe as the
  // app does: four kinds (dash, fork, charm, showdown), a median of 17 a run.
  it('decisions: at least four kinds of choice, and four a run', () => {
    const b = barDecisions(runs.map((r) => r.facts));
    expect(b.kinds.length).toBeGreaterThanOrEqual(4);
    expect(b.median).toBeGreaterThanOrEqual(4);
  });

  // On SIM_VERSION 9: three families (a spin, a flip, both), and the expert's best combo holds two. On the batch the
  // classic expert still said 3; the lab's expert on the air map (labpilots.ts trickster) is the bar's pilot: 18 named
  // tricks, its best combo 7 distinct, 5 at the median ride (r8-bars.ts).
  it('expression: ten named air tricks, five of them in the expert best combo', () => {
    const facts = M.mountains.MOUNTAINS.map((_: unknown, m: number) => firstRun(M, 'trickster-expert', 4242, m));
    const b = barExpression(M, facts);
    expect(b.vocabulary.length).toBeGreaterThanOrEqual(10);
    expect(b.bestComboFamilies).toBeGreaterThanOrEqual(5);
  });

  // Judged on the prompted first-timers (labpilots.ts prompted: they follow the stomp ring and the lantern's prompt
  // with the same slow hands); the blind pilots are the harness's floor. With the spine's opener the prompted novice
  // met all three on 5 of 6 seeds and the prompted clumsy pilot on 2 of 6 (SIM_VERSION 9). With the sim lane's batch
  // merged (a first run's wider stomp window, SimConfig.firstRun) both meet all three on these two seeds.
  // (Round 12, p1, F3: not met on the pools made on the window, and met again with the opener taken with a clean start,
  // field.ts FIRST_CLEAN_M. Pinecrest's opener had become Pip Thistle, whose record falls at 83 m: every pilot passed it
  // inside the start's muted 6 s. Over 12 seeds on these rules all three come for the clumsy pilot 9 times on round 11's
  // pools, 7 on the new, 8 with the opener's rule; the novice 12, 7, 12. notes/r12-p1.md "Pinecrest's first minute".)
  it('first minute: a pass by 20 s, a perfect by 45 s, a dash by 60 s, for the prompted clumsy pilot and novice', () => {
    for (const pilot of ['clumsy-prompted', 'novice-prompted']) for (const seed of [1234, 1271]) expect(barFirstMinute(firstRun(M, pilot, seed)).ok, `${pilot} ${seed}`).toBe(true);
  });

  // The opener (pacer.ts openerRate) left the line a moment before you and answers the rider: it keeps a few metres
  // on you, waits when you slow or fall, never outrides its own record. The prompted novice's first shown pass comes
  // by 20 s (before the round, 24 to 54 s); the hands-off pilot's not before 25 s.
  // (Round 12, p1, F3: not met on the pools made on the window, seed 1271's pass at 20.9 s; met again with the opener
  // taken with a clean start: over 12 seeds 12 on round 11's pools, 7 on the new, 12 with the rule.)
  it('first minute: the opener gives the prompted novice a pass by 20 s', () => {
    for (const seed of [1234, 1271]) expect(barFirstMinute(firstRun(M, 'novice-prompted', seed)).pass ?? 99).toBeLessThanOrEqual(20);
  });

  // (Round 12, p1: the first minute as the live game shows a save's run 1. q1 holds the race, its pill, names and pass
  // words, until 20 s (voice.ts RACE_FROM_S), so the pass that counts is the first after that, inside the minute
  // (r8career barFirstMinuteRead). The opener had stopped answering as that race came in; on run 1 it now answers until
  // 20 s after it (pacer.ts openerEnd). Over 12 seeds on Pinecrest, the clumsy pilot 9 on round 11's pools, 9 on the new,
  // 11 with the opener's two rules; the novice 12, 10, 11 (its miss a dash at 64.8 s). notes/r12-p1.md.)
  // (DECISIONS 516: ridden as the short race a new player gets now, where it was the whole mountain, which is nobody's first
  // run. Over 12 seeds the clumsy pilot meets all three on 11, the novice on 10; scripts/tracks/minute.lab.ts.)
  it('first minute as read: on the live rules, a pass after run 1\'s 20 s quiet, a perfect by 45 s, a dash by 60 s', () => {
    for (const pilot of ['clumsy-prompted', 'novice-prompted']) for (const seed of [1234, 1271]) expect(barFirstMinuteRead(firstRun(M, pilot, seed, 0, true, { short: true })).ok, `${pilot} ${seed}`).toBe(true);
  });

  // (Round 12, p1: not met once Pinecrest's first-run opener is taken with a clean start (field.ts FIRST_CLEAN_M). A
  // hands-off run passes Nessa Lumen at 8.7 s on all 12 seeds: its record is no quicker off the line than a run that
  // does nothing, and the opener's 6 m lead runs down as it picks up again. The opener it replaced, Pip Thistle, fell at
  // 83 m and was passed in the muted start, so the bar held by an opener that gave no one anything. On the new pools
  // the other seven mountains' openers give this pass already, on 5 to 12 of 12 seeds; on round 11's pools a hands-off
  // run had one on every mountain but Pinecrest and Ember. As read on run 1 the pass falls in the 20 s quiet: the first
  // a hands-off run sees comes at 20.0 to 22.5 s, the opener's on 6 of 12, where it came at 20.8 to 26.0 s from the
  // string. notes/r12-p1.md.)
  it.fails('first minute: the opener gives nothing to a run that does nothing (no pass by 20 s hands-off)', () => {
    for (const seed of [1234, 1271]) expect(barFirstMinute(firstRun(M, 'hands-off', seed)).pass ?? 99).toBeGreaterThan(20);
  });
  // (Round 12, p1, the critic's minor 6: today's figure held as a floor: the hands-off pass at 8.65 s on both seeds.)
  // (DECISIONS 504: 8.43 s on the core ride's pools, still inside run 1's 20 s of quiet.)
  it('first minute, as it stands: a run that does nothing is given no pass before 8.4 s', () => {
    for (const seed of [1234, 1271]) expect(barFirstMinute(firstRun(M, 'hands-off', seed)).pass ?? 99, `${seed}`).toBeGreaterThanOrEqual(8.4);
  });

  // (22 December 2026, DECISIONS 504: seen in the game before it was seen here. The first race a new player gets is the
  // short one, whose riders waited for anyone, so a sled left alone came 2nd of 6, a fall and all.)
  it('on the short first race a sled left alone is last of six, and the clumsiest beginner who tries is in the first three', () => {
    const seeds = [1234, 1271, 7];
    const tried: number[] = [];
    for (const seed of seeds) {
      const at = (pilot: string): number => {
        const f = firstRun(M, pilot, seed, 0, true, { short: true });
        const you = { time: f.time, distance: f.distance };
        return f.field.filter((q) => q.kind !== 'you' && M.standing.aheadOf({ time: q.time, distance: q.distance }, you)).length + 1;
      };
      expect(at('hands-off'), `${seed}`).toBe(6);
      tried.push(at('clumsy-prompted'));
      expect(tried[tried.length - 1], `${seed}`).toBeLessThanOrEqual(4);
      expect(at('novice-prompted'), `${seed}`).toBeLessThanOrEqual(3);
    }
    // (DECISIONS 533: two rides of the three. With Bram hunting them, the one who falls is passed: 4th by a second.)
    expect(tried.filter((n) => n <= 3).length).toBeGreaterThanOrEqual(2);
  }, 120_000);

  // The race has a floor (phase 3): the field of a first run is laid so the podium is earned.
  // (22 December 2026, DECISIONS 504: the owner's word on the review's finding, a sled left alone finishes last and a
  // beginner who tries beats it. On the core ride's pools, 9 December's bars, the podium closed to a steering-only run and
  // the pace within 6% of its time, gave way to this: over two seeds hands-off is 6th of 6 on all eight, and the prompted
  // novice is quicker than it on all sixteen.)
  it('the race has a floor: a sled left alone is last of six on every mountain, and a novice beats it', () => {
    for (let m = 0; m < M.mountains.MOUNTAINS.length; m++) {
      const id = M.mountains.MOUNTAINS[m].id;
      const place = (pilot: string, seed = 1234): { at: number; time: number } => {
        const f = firstRun(M, pilot, seed, m, true);
        const you = { time: f.time, distance: f.distance };
        return { at: f.field.filter((q) => q.kind !== 'you' && M.standing.aheadOf({ time: q.time, distance: q.distance }, you)).length + 1, time: f.time ?? 999 };
      };
      const alone = place('hands-off');
      // (The middle ride of seven: one ride of a beginner's is a fall or two either way. Three until DECISIONS 532, too few:
      // on Ember they came 6th, 2nd and 6th, and four more 2nd, 5th, 2nd and 2nd.)
      const rides = [1234, 1271, 1308, 7, 21, 99, 303].map((s) => place('novice-prompted', s));
      const mid = (n: number[]): number => n.sort((x, y) => x - y)[n.length >> 1];
      const novice = { at: mid(rides.map((r) => r.at)), time: mid(rides.map((r) => r.time)) };
      // (DECISIONS 516: last or, on the seven no new player starts on, last but one: on Lanternfall a sled left alone rides
      // its bends in 138 s, inside its slowest rider's time. The race a new player gets is held to last, above.)
      expect(alone.at, id).toBeGreaterThanOrEqual(m === 0 ? 6 : 5);
      expect(novice.time, id).toBeLessThan(alone.time);
      expect(novice.at, id).toBeLessThanOrEqual(4);
      // (The pace the field is laid round: quicker than a sled left alone, and no quicker than a beginner can be. DECISIONS
      // 507: 0.91 of their middle ride, from 0.94: a beginner's Pinecrest is 9 s longer with its big walls, and the short
      // first race, the one a new player meets, is laid round the same 138 s and held to the first three above.)
      expect(M.field.FIRST_RUN_PACE[id], id).toBeLessThan(alone.time);
      expect(M.field.FIRST_RUN_PACE[id], id).toBeGreaterThan(novice.time * 0.91);
    }
  }, 240_000);


  // The Hollow King rode as an ordinary ghost on Pinecrest's second run (DECISIONS 367): he is met first in his duel.
  it('The Hollow King rides in no field before his duel', () => {
    let beaten = 0;
    for (const r of runs) {
      if (beaten < 11) expect(r.facts.field.some((q) => q.name === 'The Hollow King'), `run ${r.n}`).toBe(false);
      beaten = r.after.twelve;
    }
  });

  it('first minute: the clumsy pilot finishes at least 26 of 30', () => {
    // (Six seeds a mountain: thirty on the five, and since round 9 six more on each new mountain, held to the same share.)
    const f = clumsyFinishes(M, 6);
    expect(f.of).toBe(6 * M.mountains.MOUNTAINS.length);
    expect(f.finished).toBeGreaterThanOrEqual(Math.ceil((26 * f.of) / 30));
    // (Round 9: forty-eight rides with the eighth mountain's, a clumsy run of Gablefall five or six minutes of sim: past
    // the suite's two minutes under a full run's load.)
  }, 300_000);

  // Before the spine Lanternfall had nothing left at run 50 but two legends. With it every mountain has something
  // unseen in reach: a variant, a rival's record, a star or its mirror, and Lanternfall opens to ride on Almanac page
  // 21 (the mid pilot's about run 40) even before the eleventh duel.
  it('still new: something unseen and reachable next run on every mountain', () => {
    const b = barStillNew(M, runs, 50);
    for (const m of b) expect(m.reachable.length, m.mountain).toBeGreaterThan(0);
  });
});
