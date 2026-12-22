import { createServer } from 'node:http';
import { handle } from './service';
import { memoryStore } from './store';

// The service on this machine, for trying it: everything is kept in memory and gone when it stops.
//   npx tsx server/local.ts            port 4390; the game's build must know it: VITE_GHOST_SERVICE=http://localhost:4390

const PORT = Number(process.env.PORT ?? 4390);
const store = memoryStore();
const origins = [4321, 4320, 4173, 5173].flatMap((p) => [`http://localhost:${p}`, `http://127.0.0.1:${p}`]);

createServer((q, a) => {
  const parts: Buffer[] = [];
  q.on('data', (b: Buffer) => void parts.push(b));
  q.on('end', () => {
    const headers = Object.entries(q.headers).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v] as [string, string]] : []));
    const post = q.method === 'POST';
    void handle(new Request(`http://localhost:${PORT}${q.url ?? '/'}`, { method: q.method, headers, ...(post ? { body: Buffer.concat(parts) } : {}) }), store, { origins }).then(async (r) => {
      console.log(q.method, q.url, r.status);
      a.writeHead(r.status, Object.fromEntries(r.headers));
      a.end(Buffer.from(await r.arrayBuffer()));
    });
  });
}).listen(PORT, '127.0.0.1', () => console.log(`Ghost Sled's service on http://localhost:${PORT}`));
