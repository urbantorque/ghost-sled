// Round 12, m1 (R6b, the finish critic): the close probe's finishes (m1-close.js) as one strip each for a critic, and
// their truth for the key. Each strip is the probe's frames in two rows, read left to right and top to bottom: 3, 2, 1
// and 0.5 s before the player crosses the line, then every frame the probe took after it (b1's 0.3, 0.8, 1.4 and 2.2 s:
// four by two; `finish-b`'s 2.6 and 2.9 s besides, where a close finish's words stand: five by two), the HUD on, as a
// player sees it, each tile 640 x 360 (r11-course0-sheet.mjs, ffmpeg, no browser). The strips' order is shuffled by
// seed into F01 to F10, in a folder whose path names nothing; the key (each strip's job, asked gap, and every field
// rider's finish against the player's at the line, in seconds, from the probe's own ticks) is written beside the
// readers' folder.
//   node scripts/r12/m1-finish-strips.mjs <finish dir> <out dir> <key.json> [--seed 7]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const si = args.indexOf('--seed');
const seed = si >= 0 ? Number(args.splice(si, 2)[1]) : 7;
const slash = (p) => (p.endsWith('/') ? p : `${p}/`);
const [dirA, outA, keyFile] = args;
const dir = slash(dirA.replace(/\\/g, '/'));
const out = slash(outA.replace(/\\/g, '/'));
const SHEET = fileURLToPath(new URL('../playtest/r11-course0-sheet.mjs', import.meta.url));
let R = JSON.parse(readFileSync(`${dir}result.json`, 'utf8'));
if (typeof R === 'string') R = JSON.parse(R);
const runs = R.runs || [];
let s = seed >>> 0;
const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const order = runs.map((r, i) => ({ r, i, k: rnd() })).sort((a, b) => a.k - b.k);
if (existsSync(out)) rmSync(out, { recursive: true });
mkdirSync(out, { recursive: true });
const key = { seed, src: dir, strips: {} };
order.forEach(({ r, i }, n) => {
  const id = `F${String(n + 1).padStart(2, '0')}`;
  const j = r.name.slice(0, 2);
  // (The probe numbers its frames before the line 1 to 4, for 3, 2, 1 and 0.5 s out.)
  const pre = [1, 2, 3, 4].map((k) => `${dir}${j}-m1-pre-${k}.jpg`);
  // (Every frame the probe took after the line, in order: four by b1's times, six with `finish-b`'s 2.6 and 2.9 s, a row of
  // five then.)
  const post = [];
  for (let k = 1; existsSync(`${dir}${r.name}-${k}.jpg`); k++) post.push(`${dir}${r.name}-${k}.jpg`);
  const items = [...pre, ...post].map((f) => `${f}=`);
  const cols = Math.ceil(items.length / 2);
  execFileSync('node', [SHEET, `${out}${id}.png`, String(cols), '640', '360', ...items], { stdio: ['ignore', 'ignore', 'inherit'] });
  const fin = r.finishTick;
  const field = (r.tracksAtLine || []).filter((t) => t[3] != null).map((t) => ({ id: t[0], name: t[1], reads: t[2], dt: fin != null ? Math.round(((t[3] - fin) / 60) * 100) / 100 : null }));
  const after = new Map((r.tracksAfter || []).map((t) => [t[0], t[1]]));
  for (const f of field) {
    const a = after.get(f.id);
    f.dtAfter = a != null && fin != null ? Math.round(((a - fin) / 60) * 100) / 100 : null;
  }
  const near = field.filter((f) => f.dt !== null && Math.abs(f.dt) <= 0.5).sort((a, b) => Math.abs(a.dt) - Math.abs(b.dt));
  key.strips[id] = { job: r.name, gap: r.gap, finished: r.finished, close: near.length > 0, nearest: near[0] || null, near, beatClose: r.beatClose, frames: [...pre, ...post].map((f) => f.replace(dir, '')), missing: [...pre, ...post].filter((f) => !existsSync(f)).map((f) => f.replace(dir, '')) };
  console.log(`${id}: ${r.name} gap ${r.gap} close ${near.length > 0 ? `yes (${near.map((f) => `${f.name} ${f.dt > 0 ? '+' : ''}${f.dt}`).join(', ')})` : 'no'}${key.strips[id].missing.length ? ` MISSING ${key.strips[id].missing.join(' ')}` : ''}`);
});
writeFileSync(keyFile, JSON.stringify(key, null, 2));
console.log(`${order.length} strips in ${out}; key ${keyFile}`);
