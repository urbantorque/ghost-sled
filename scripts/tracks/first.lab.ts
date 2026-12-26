import { it } from 'vitest';
import { firstRun, loadMods } from '../playtest/r8career';

// A save's very first race on the Ghost Tracks: where each beginner finishes in the short race to the first stage's line,
// against the pace its riders are laid round (field.ts FIRST_RUN_PACE). lab.config.ts says how to run it.
//   PACES=138,121   paces to try    WHOLE=ember,sakura|all   the whole mountain instead, on these
it('lays a first race', async () => {
  const M = await loadMods('.', (p: string) => import(/* @vite-ignore */ `../../${p}`));
  const all = M.mountains.MOUNTAINS.map((m: { id: string }) => m.id) as string[];
  const whole = process.env.WHOLE === 'all' ? all : (process.env.WHOLE?.split(',') ?? null);
  for (const id of whole ?? ['pinecrest']) {
    const paces = process.env.PACES?.split(',').map(Number) ?? [M.field.FIRST_RUN_PACE[id]];
    for (const pace of paces) {
      M.field.FIRST_RUN_PACE[id] = pace;
      console.log(`${id}, laid round ${pace} s`);
      for (const pilot of process.env.PILOTS?.split(',') ?? ['hands-off', 'line', 'clumsy-prompted', 'novice-prompted', 'mid']) {
        const row: string[] = [];
        for (const seed of process.env.RIDES?.split(',').map(Number) ?? [1234, 1271, 1308, 7]) {
          const f = firstRun(M, pilot, seed, all.indexOf(id), true, whole ? {} : { short: true });
          const you = { time: f.time, distance: f.distance };
          const field = f.field.filter((q) => q.kind !== 'you');
          const at = field.filter((q) => M.standing.aheadOf({ time: q.time, distance: q.distance }, you)).length + 1;
          row.push(`${at}/${field.length + 1} ${f.time?.toFixed(1) ?? `${f.distance.toFixed(0)} m`} falls ${f.tumbles} [${field.map((q) => q.time?.toFixed(0) ?? '-').sort().join(' ')}]`);
        }
        console.log(' ', pilot.padEnd(16), row.join(' | '));
      }
    }
  }
});
