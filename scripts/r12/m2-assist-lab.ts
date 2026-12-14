// Round 12, the m2 lane: does G6's session pilot win its one set piece? (notes/r12-m2.md, "The session's two wants")
// scripts/playtest/g6/g6.js carries the sled on one piece's line a run (its `assist`, between the marks
// `assist:begin` and `assist:end`). This rides that same source, read from g6.js, with g6.js's safe-line pilot, on a
// sim with no browser: Pinecrest, Frostfang and the Old Run, eight variants each (the chaos roll's seed picks a piece's
// variant), with and without the window, until the piece is decided. One process, a few seconds: a light lab run.
//   npx tsx scripts/r12/m2-assist-lab.ts [src-root]
//     src-root  the folder holding the src/ to ride (default this checkout; round-12's base: an archive of 7fd57092's
//               src, e.g. shots/r12/m2/scratch/base)
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const here = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const root = resolve(process.argv[2] ?? here);
const src = readFileSync(join(here, 'scripts/playtest/g6/g6.js'), 'utf8');
const a = src.indexOf('/* assist:begin */');
const b = src.indexOf('/* assist:end */');
if (a < 0 || b < 0) throw new Error('no assist marks in g6.js');
const assist = (0, eval)(`(() => { ${src.slice(a, b)}; return assist; })()`) as (sim: Any, st: Any) => boolean;
const ASSISTED = ['collapse', 'split', 'race', 'rings', 'peal', 'stacks', 'gates', 'beam'];

async function main(): Promise<void> {
  const { Sim } = (await import(pathToFileURL(join(root, 'src/sim/sim.ts')).href)) as Any;
  const { MOUNTAINS } = (await import(pathToFileURL(join(root, 'src/sim/mountains.ts')).href)) as Any;
  const { packInput } = (await import(pathToFileURL(join(root, 'src/sim/input.ts')).href)) as Any;
  console.log('src', root);
  for (const mi of [0, 1, 5]) {
    const m = MOUNTAINS[mi];
    for (const win of [false, true]) {
      const out: string[] = [];
      for (let k = 0; k < 8; k++) {
        const cfg: Any = { seed: m.seed, chaos: { mood: 0, event: 0, seed: (0x1234 + (k + 1) * 2654435761) >>> 0 }, sled: 0, mech: { lines: true } };
        if (win) cfg.window = true;
        const sim = new Sim(cfg) as Any;
        const cc = sim.course;
        const p = sim.plays.find((pl: Any) => ASSISTED.includes(pl.verb) && (!(pl.verb === 'gates' || pl.verb === 'beam') || pl.gates.every((g: Any) => !(g.amp > 0)))) || null;
        const st: Any = { p, done: false, result: null, at: null, on: false };
        let falls = 0;
        let pinned = 0;
        for (let t = 0; t < 60 * 150 && !st.done && !sim.s.finished; t++) {
          const q = sim.s;
          let steer = 4;
          let action = false;
          if (!st.on && q.grounded) {
            const look = q.z + 4 + q.speed * 0.35;
            const err = Math.atan2(cc.safeX(look) - q.x, look - q.z) - q.velHeading + (cc.safeX(q.z) - q.x) * 0.08;
            steer = Math.max(0, Math.min(8, Math.round(4 + err * 14)));
            action = sim.tick > 240 && sim.tick % 240 < 18;
          }
          if (!q.crashed && assist(sim, st)) pinned++;
          sim.step(packInput(steer, action, false));
          for (const e of sim.events) {
            if (e.type === 'tumble' && e.phase === 'start') falls++;
            if (st.p && !st.done && e.type === 'moment' && e.index === st.p.index && (e.phase === 'won' || e.phase === 'lost')) {
              st.done = true;
              st.result = e.phase;
              st.at = Math.round(q.z);
            }
          }
        }
        out.push(`${st.result ?? 'undecided'}${falls ? ` (${falls} falls)` : ''} @${st.at ?? Math.round(sim.s.z)} t${Math.round(sim.tick / 60)}s pinned ${pinned}`);
      }
      const won = out.filter((x) => x.startsWith('won')).length;
      const p0 = (new Sim({ seed: m.seed, chaos: { mood: 0, event: 0, seed: 1 }, sled: 0, mech: { lines: true }, ...(win ? { window: true } : {}) }) as Any).plays.find((pl: Any) => ASSISTED.includes(pl.verb));
      console.log(`${m.id} window ${win ? 'on' : 'off'}: ${p0 ? `${p0.key} (${p0.verb}, ${Math.round(p0.z0)} to ${Math.round(p0.z1)} m)` : 'no piece'}: won ${won} of 8`);
      for (const o of out) console.log('   ', o);
    }
  }
}
void main();
