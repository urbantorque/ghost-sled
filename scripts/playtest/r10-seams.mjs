// Round 10, the load2 lane: what a set of import() seams would take out of the first script, before building them.
// Reads the module graph (r10-bundle.config.mjs) and the bundle's sizes (r10-bundle.mjs's out.json) of one build,
// cuts the static edges named, and sums what is still reached from src/main.ts. Sizes are each module's minified bytes
// over the main thread's chunks (the ghost worker's copies left out), or its rendered length when it has no mapping.
//   node scripts/playtest/r10-seams.mjs <bundle.json> <modgraph.json> "src/ui/ui.ts>src/ui/hud.ts,src/ui/ui.ts>src/ui/fx.ts" [more sets ...]
// An edge is `importer>imported`, each a path from the repo root; `*>src/ui/hud.ts` cuts every static import of it.
// With `--list`, the modules that leave are listed with their sizes.
import { readFileSync } from 'node:fs';

const [bundleFile, graphFile, ...rest] = process.argv.slice(2);
const list = rest.includes('--list');
const sets = rest.filter((s) => s !== '--list');
const b = JSON.parse(readFileSync(bundleFile, 'utf8'));
const g = JSON.parse(readFileSync(graphFile, 'utf8'));
const norm = (s) => s.replace(/\\/g, '/').replace(/^.*?\/Ghost Sled\/(?:\.claude\/worktrees\/[^/]+\/)?/, '').replace(/^.*node_modules\//, 'node_modules/').replace(/^\0/, '');
const minBy = new Map();
for (const c of b.chunks) if (!c.worker) for (const m of c.mods) minBy.set(m.src, (minBy.get(m.src) || 0) + m.bytes);
const ids = Object.keys(g.mods);
const relOf = new Map(ids.map((i) => [i, norm(i)]));
const size = (id) => minBy.get(relOf.get(id)) ?? g.mods[id]?.rendered ?? 0;
const root = ids.find((i) => /src[\\/]main\.ts$/.test(i));
const kb = (n) => (n / 1024).toFixed(1);

function closure(cut) {
  const seen = new Set();
  const st = [root];
  while (st.length) {
    const id = st.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    for (const t of g.mods[id]?.imports || []) {
      if (!g.mods[t]) continue;
      const a = relOf.get(id);
      const z = relOf.get(t);
      if (cut.some(([x, y]) => (x === '*' || x === a) && y === z)) continue;
      st.push(t);
    }
  }
  return seen;
}
const all = closure([]);
const sum = (s) => [...s].reduce((n, i) => n + size(i), 0);
const base = sum(all);
console.log(`static closure of src/main.ts: ${all.size} modules, ${kb(base)} KiB`);
for (const set of sets) {
  const cut = set.split(',').map((e) => e.split('>').map((s) => s.trim()));
  const left = closure(cut);
  const gone = [...all].filter((i) => !left.has(i)).sort((a, z) => size(z) - size(a));
  console.log(`\n${set}\n  leaves ${gone.length} modules, ${kb(base - sum(left))} KiB (to ${kb(sum(left))} KiB)`);
  if (list) for (const i of gone) console.log(`  ${kb(size(i)).padStart(7)}  ${relOf.get(i)}`);
}
