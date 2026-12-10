// Round 12, the q1 lane, item 0: Q0's count digest splits a log into runs before it reads appearances again. Each
// run's clock starts at 0, so refresh() over the whole log carried run 1's things into run 2 as "stood inside the last
// second" and marked run 2's first news as coming back.
import { describe, expect, it } from 'vitest';

type Ev = { e: string; t: number; id?: string; k?: string; x?: string; run?: number; ph?: string };
type Digest = {
  runsOf: (ev: Ev[]) => Record<string, Ev[]>;
  scoreRun: (ev: Ev[], stats?: unknown) => { news: number; newsLate: number };
};
const digestPath = '../scripts/r12/q0-count-digest.mjs';
const load = async (): Promise<Digest> => (await import(/* @vite-ignore */ digestPath)) as Digest;

describe('Q0 count digest, runs split before refresh', () => {
  it('counts run 2 news whose words stood at the same clock time in run 1 as new', async () => {
    const { runsOf, scoreRun } = await load();
    const ev: Ev[] = [
      { e: 'start', t: 0, run: 1 },
      { e: 'n', t: 1.0, id: 'pill', k: 'pill', x: 'Old Wren 6 m ahead', ph: 'run' },
      { e: 'n', t: 1.2, id: 'lesson', k: 'lesson', x: 'Steer', ph: 'run' },
      { e: 'start', t: 0, run: 2 },
      { e: 'n', t: 1.1, id: 'pill', k: 'pill', x: 'Old Wren 3 m ahead', ph: 'run' },
      { e: 'n', t: 1.3, id: 'lesson', k: 'lesson', x: 'Steer', ph: 'run' },
    ];
    const runs = runsOf(ev);
    expect(runs['2'].filter((e) => e.e === 'n')).toHaveLength(2);
    expect(scoreRun(runs['2']).news).toBe(2);
    expect(scoreRun(runs['2']).newsLate).toBe(1);
  });

  it('still reads a thing back inside a second of its own run as not new', async () => {
    const { runsOf } = await load();
    const ev: Ev[] = [
      { e: 'start', t: 0, run: 1 },
      { e: 'n', t: 2.0, id: 'c', k: 'callout', x: 'You passed Juno Vale', ph: 'run' },
      { e: 'g', t: 2.4, id: 'c' },
      { e: 'n', t: 2.9, id: 'c', k: 'callout', x: 'You passed Juno Vale', ph: 'run' },
    ];
    const r = runsOf(ev)['1'];
    expect(r.filter((e) => e.e === 'n')).toHaveLength(1);
    expect(r.filter((e) => e.e === 'back')).toHaveLength(1);
  });
});
