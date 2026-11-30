// Round 11, milestone 0, the course0 lane: a grid of frames as one PNG, with ffmpeg (no browser, so no slot). A missing
// frame is a dark tile. A label (letters, digits, spaces and dashes only) is drawn in a tile's corner when given.
//   node scripts/playtest/r11-course0-sheet.mjs <out.png> <cols> <tileW> <tileH> <frame>[=<label>] ...
// (A label of "" draws none: the critics' sheets carry no words, only the file's own name says what it is.)
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const FF = require('ffmpeg-static');
const [out, colsS, wS, hS, ...items] = process.argv.slice(2);
const cols = +colsS;
const W = +wS;
const H = +hS;
const args = ['-y', '-hide_banner', '-loglevel', 'error'];
const chains = [];
const names = [];
items.forEach((it, i) => {
  const eq = it.lastIndexOf('=');
  const file = eq > 2 ? it.slice(0, eq) : it;
  const label = eq > 2 ? it.slice(eq + 1).replace(/[^A-Za-z0-9 \-]/g, '') : '';
  if (existsSync(file)) args.push('-i', file);
  else args.push('-f', 'lavfi', '-i', `color=c=0x15161c:s=${W}x${H}:d=1`);
  let f = `[${i}:v]scale=${W}:${H},setsar=1,format=rgb24`;
  if (label) f += `,drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='${label}':x=6:y=h-th-6:fontsize=${Math.max(12, Math.round(H / 16))}:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=4`;
  chains.push(`${f}[v${i}]`);
  names.push(`[v${i}]`);
});
const n = items.length;
const rows = Math.ceil(n / cols);
// (xstack wants every cell filled: pad the last row with dark tiles.)
for (let i = n; i < rows * cols; i++) {
  args.push('-f', 'lavfi', '-i', `color=c=0x15161c:s=${W}x${H}:d=1`);
  chains.push(`[${i}:v]format=rgb24[v${i}]`);
  names.push(`[v${i}]`);
}
const layout = names.map((_, i) => `${(i % cols) * W}_${Math.floor(i / cols) * H}`).join('|');
const graph = names.length === 1 ? `${chains.join(';')}` : `${chains.join(';')};${names.join('')}xstack=inputs=${names.length}:layout=${layout}[o]`;
args.push('-filter_complex', graph, '-map', names.length === 1 ? names[0] : '[o]', '-frames:v', '1', out);
execFileSync(FF, args, { stdio: 'inherit' });
console.log(out);
