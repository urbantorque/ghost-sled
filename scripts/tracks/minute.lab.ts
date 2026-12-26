import { it } from 'vitest';
import { barFirstMinuteRead, firstRun, loadMods } from '../playtest/r8career';

// A save's first minute on the live rules, over twelve seeds: the first pass after the 20 s quiet, the first perfect landing
// and the first boost, for the two beginners who follow the prompts. lab.config.ts says how to run it.
it('reads the first minute', async () => {
  const M = await loadMods('.', (p: string) => import(/* @vite-ignore */ `../../${p}`));
  for (const short of [false, true]) for (const pilot of ['clumsy-prompted', 'novice-prompted']) {
    const row = [1234, 1271, 1308, 7, 42, 99, 2024, 5, 61, 777, 31, 8].map((s) => barFirstMinuteRead(firstRun(M, pilot, s, 0, true, { short })));
    console.log(`${short ? 'short' : 'whole'} ${pilot}: ${row.filter((r) => r.ok).length} of ${row.length}`, row.map((r) => JSON.stringify(r).replace(/"|\{|\}/g, '').replace(/(\.\d)\d+/g, '$1')).join(' | '));
  }
});
