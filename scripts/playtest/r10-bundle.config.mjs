// Round 10, the perf lane: the release's vite config plus one plugin that writes, for every module of the build, its
// chunk, its rendered length (before minifying) and what it imports, statically and dynamically. The output is the
// release's own (the plugin only reads the bundle); r10-bundle.mjs reads the graph to say what each import() seam
// would take out of the first script.
//   MODGRAPH_OUT=shots/r10/perf/bundle/modgraph.json npx vite build -c scripts/playtest/r10-bundle.config.mjs --outDir dist/r10-perf-graph --emptyOutDir
import { writeFileSync } from 'node:fs';
import base from '../../vite.config.ts';

const cfg = typeof base === 'function' ? base({ command: 'build', mode: 'production' }) : base;
export default {
  ...cfg,
  plugins: [
    ...(cfg.plugins || []),
    {
      name: 'r10-modgraph',
      generateBundle(_o, bundle) {
        const mods = {};
        const chunks = {};
        for (const [file, c] of Object.entries(bundle)) {
          if (c.type !== 'chunk') continue;
          chunks[file] = { code: c.code.length, entry: c.isEntry, dynamicEntry: c.isDynamicEntry, imports: c.imports, dynamicImports: c.dynamicImports };
          for (const [id, m] of Object.entries(c.modules)) mods[id] = { chunk: file, rendered: m.renderedLength, original: m.originalLength };
        }
        for (const id of this.getModuleIds()) {
          const info = this.getModuleInfo(id);
          if (!info) continue;
          const e = (mods[id] ??= { chunk: null, rendered: 0, original: 0 });
          e.imports = [...(info.importedIds || [])];
          e.dynamic = [...(info.dynamicallyImportedIds || [])];
          e.isEntry = !!info.isEntry;
        }
        writeFileSync(process.env.MODGRAPH_OUT || 'modgraph.json', JSON.stringify({ chunks, mods }, null, 1));
      },
    },
  ],
};
