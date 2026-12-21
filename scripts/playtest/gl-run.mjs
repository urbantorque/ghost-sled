// Runs a playtest script through vite's module runner, for one that reaches src files reading import.meta.env
// (tsx has none):   node scripts/playtest/gl-run.mjs scripts/playtest/gl-career.ts --pilot novice
import { createServer } from 'vite';
const [script, ...rest] = process.argv.slice(2);
process.argv = [process.argv[0], script, ...rest];
const server = await createServer({ configFile: false, root: process.cwd(), appType: 'custom', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } });
try { await server.ssrLoadModule('/' + script); } finally { await server.close(); }
process.exit(0);
