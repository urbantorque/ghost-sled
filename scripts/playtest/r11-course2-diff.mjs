// Round 11, wave B, the course2 lane: which frames a pass changed. Each frame present in both folders is compared with
// ffmpeg's PSNR (no browser); a frame under the threshold (dB) is listed as changed, lowest first.
//   node scripts/playtest/r11-course2-diff.mjs <before dir/> <after dir/> [threshold, default 30]
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';

const [a, b, th] = process.argv.slice(2);
const ff = createRequire(import.meta.url)('ffmpeg-static');
const limit = Number(th ?? 30);
const rows = [];
for (const f of readdirSync(b).filter((n) => n.endsWith('.png'))) {
  if (!existsSync(a + f)) continue;
  // (ffmpeg says the PSNR on stderr.)
  const out = String(spawnSync(ff, ['-hide_banner', '-i', a + f, '-i', b + f, '-lavfi', 'psnr', '-f', 'null', '-']).stderr ?? '');
  const m = /average:([\d.]+|inf)/.exec(out);
  const db = m ? (m[1] === 'inf' ? 99 : Number(m[1])) : -1;
  rows.push([f, db]);
}
rows.sort((x, y) => x[1] - y[1]);
for (const [f, db] of rows) if (db < limit) console.log(`${db.toFixed(1).padStart(5)}  ${f}`);
console.log(`${rows.filter((r) => r[1] < limit).length} of ${rows.length} frames under ${limit} dB`);
