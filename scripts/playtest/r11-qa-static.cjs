// Round 11, the qa lane (item 12): a release build served under a sub-path, as gh-pages serves it (/<repo>/), and a
// host page on another origin that frames it, as CrazyGames' iframe does. Plain node, no dependencies.
//   node scripts/playtest/r11-qa-static.cjs <dist dir> <port>
//   http://127.0.0.1:<port>/ghost-sled/        the build under a sub-path
//   http://127.0.0.1:<port>/host.html?src=...  a page that frames `src` whole (use localhost:<port> for another origin)
const http = require('http');
const fs = require('fs');
const path = require('path');
const [dist, port = '4937'] = process.argv.slice(2);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.opus': 'audio/ogg', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
http
  .createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/host.html') {
      const src = u.searchParams.get('src') || '/ghost-sled/';
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><head><meta charset="utf-8"><title>host</title><style>html,body{margin:0;height:100%;background:#111}iframe{position:fixed;inset:0;width:100%;height:100%;border:0}</style></head><body><iframe src="${src.replace(/"/g, '&quot;')}" allow="autoplay; fullscreen; gamepad" allowfullscreen></iframe></body></html>`);
      return;
    }
    if (!u.pathname.startsWith('/ghost-sled/')) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    let rel = decodeURIComponent(u.pathname.slice('/ghost-sled/'.length)) || 'index.html';
    const file = path.join(dist, rel);
    if (!file.startsWith(path.resolve(dist))) {
      res.writeHead(403);
      res.end();
      return;
    }
    fs.stat(file, (e, st) => {
      if (e || !st.isFile()) {
        res.writeHead(404);
        res.end('not found');
        return;
      }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'content-length': st.size });
      fs.createReadStream(file).pipe(res);
    });
  })
  .listen(Number(port), '127.0.0.1', () => console.log(`static ${dist} on ${port}`));
