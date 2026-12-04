// Round 11, the qa lane (item 13): frames in time order tiled into one strip for a blind pair (ffmpeg-static's xstack),
// left to right and then row by row, each frame scaled to `width` px wide (default 453, half of 907).
//   node scripts/playtest/r11-qa-strip.cjs <out.jpg> <cols> [width] -- <frame> <frame> ...
const { execFileSync } = require('child_process');
const path = require('path');
const ffmpeg = require(path.join(__dirname, '../../node_modules/ffmpeg-static'));
const args = process.argv.slice(2);
const sep = args.indexOf('--');
const [out, colsArg, widthArg] = args.slice(0, sep);
const frames = args.slice(sep + 1);
const cols = Number(colsArg);
const width = Number(widthArg || 453);
const n = frames.length;
const inputs = frames.flatMap((f) => ['-i', f]);
const scaled = frames.map((_, i) => `[${i}:v]scale=${width}:-2[s${i}]`).join(';');
const layout = frames.map((_, i) => {
  const c = i % cols;
  const r = Math.floor(i / cols);
  const x = c === 0 ? '0' : Array.from({ length: c }, () => 'w0').join('+');
  const y = r === 0 ? '0' : Array.from({ length: r }, () => 'h0').join('+');
  return `${x}_${y}`;
});
const filter = n === 1 ? `${scaled};[s0]null[o]` : `${scaled};${frames.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${n}:layout=${layout.join('|')}:fill=black[o]`;
execFileSync(ffmpeg, ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', filter, '-map', '[o]', '-q:v', '3', out]);
console.log(`${out}: ${n} frames, ${cols} a row`);
