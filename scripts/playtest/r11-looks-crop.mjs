// Round 11, the looks lane (notes/r11-looks.md): each 1920x1080 strip frame also as a 1280x720 crop of its middle at one
// image pixel to one screen pixel (x 320, y 270: the rider, the run ahead and the horizon), written beside it as
// <name>-<k>c.png. An image viewer shrinks a 1920x1080 frame to about three quarters, which is under the scaler's 0.85,
// so a critic judging the scale needs the screen's own pixels somewhere.
//   node scripts/playtest/r11-looks-crop.mjs <dir> ...
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const FF = require('ffmpeg-static');
let n = 0;
for (const dir of process.argv.slice(2)) {
  for (const f of readdirSync(dir).filter((x) => /-\d+\.png$/.test(x))) {
    const out = path.join(dir, f.replace(/\.png$/, 'c.png'));
    execFileSync(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-i', path.join(dir, f), '-vf', 'crop=1280:720:320:270', out]);
    n++;
  }
}
console.log(`${n} crops written`);
