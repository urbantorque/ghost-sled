// Round 12, the g1 lane: G6's yardstick, the server (notes/r12-g1.md). Two release builds on one port, each under its
// own path, so g6.js can load them in turn in one browser: /a/ is the first folder and /b/ the second (both builds use
// relative paths, vite's `base: './'). Their pages share an origin, so g6.js clears the page's storage before each load.
//   node scripts/playtest/g6/g6-serve.mjs <port> <dist-a> <dist-b>
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';

const [port, a, b] = process.argv.slice(2);
if (!port || !a || !b) {
  console.error('usage: g6-serve.mjs <port> <dist-a> <dist-b>');
  process.exit(1);
}
const roots = { a: resolve(a), b: resolve(b) };
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.ktx2': 'application/octet-stream',
};
createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://x');
  const m = /^\/([ab])(\/.*)?$/.exec(url.pathname);
  if (!m) {
    res.writeHead(404).end();
    return;
  }
  const root = roots[m[1]];
  let rel = decodeURIComponent(m[2] || '/');
  if (rel.endsWith('/')) rel += 'index.html';
  const file = normalize(join(root, rel));
  if (!file.startsWith(root)) {
    res.writeHead(403).end();
    return;
  }
  let st;
  try {
    st = statSync(file);
  } catch {
    res.writeHead(404).end();
    return;
  }
  if (st.isDirectory()) {
    res.writeHead(301, { Location: url.pathname + '/' }).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-store' });
  createReadStream(file).pipe(res);
}).listen(Number(port), '127.0.0.1', () => console.log(`g6 serving /a/ ${roots.a} and /b/ ${roots.b} on 127.0.0.1:${port}`));
