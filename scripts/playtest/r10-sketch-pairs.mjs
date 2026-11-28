// Round 10, the sketch lane: the critics' blind pairs. Today's frame of a moment (the game's own HUD, shot by
// r10-sketch-frames.js at the same tick) against the prototype's screen over that moment's clean frame (shot by
// r10-sketch-shots.js), desk (1280 x 720) and phone (390 x 844 at DPR 2), one folder of pairs a page. blind-pairs.mjs puts
// the prototype on a seeded side and writes the key outside the folder the critic sees.
//   node scripts/playtest/r10-sketch-pairs.mjs <round> [pages-suffix]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r10/sketch';
const round = process.argv[2] ?? '1';
const pages = path.join(ROOT, `pages${process.argv[3] ?? ''}`);
const frames = path.join(ROOT, 'frames');
const here = path.dirname(fileURLToPath(import.meta.url));

// page -> [the pair's name, today's frame, the prototype's screen]
const SETS = {
  hud: [
    ['quiet', 's04', 'hud-quiet'],
    ['pass', 's03', 'hud-pass'],
    ['duel', 's12', 'hud-duel'],
    ['lantern', 's13', 'hud-lantern'],
    ['setpiece', 's25', 'hud-setpiece'],
    ['combo', 'm50-quiet', 'hud-combo'],
    ['bank', 'm50-late', 'hud-bank'],
    ['near', 'pc-final', 'hud-near'],
  ],
  teach: [
    ['steer', 's00', 'teach-steer'],
    ['crouch', 's06', 'teach-crouch'],
    ['jump', 's08', 'teach-jump'],
    ['good', 's09', 'teach-good'],
    ['boost', 's24', 'teach-boost'],
    ['land', 's13', 'teach-land'],
  ],
  results: [
    ['first', 'res-first', 'results-first'],
    ['fifth', 'res-mid5', 'results-fifth'],
    ['fiftieth', 'res-mid50', 'results-fiftieth'],
  ],
};

for (const [page, list] of Object.entries(SETS)) {
  const src = path.join(ROOT, `pairsrc${round}`, page);
  for (const form of ['desk', 'phone']) {
    fs.mkdirSync(path.join(src, 'before', form), { recursive: true });
    fs.mkdirSync(path.join(src, 'after', form), { recursive: true });
    for (const [name, today, proto] of list) {
      const t = path.join(frames, `${form}-${today}-today.jpg`);
      const p = path.join(pages, `${proto}-${form === 'desk' ? '1280' : 'phone'}.jpg`);
      if (!fs.existsSync(t) || !fs.existsSync(p)) {
        console.log(`missing for ${page}/${form}/${name}: ${fs.existsSync(t) ? '' : t} ${fs.existsSync(p) ? '' : p}`);
        continue;
      }
      fs.copyFileSync(t, path.join(src, 'before', form, `${name}.jpg`));
      fs.copyFileSync(p, path.join(src, 'after', form, `${name}.jpg`));
    }
  }
  const out = path.join(ROOT, `pairs${round}`, page);
  fs.rmSync(out, { recursive: true, force: true });
  const key = path.join(ROOT, 'keys', `pairs${round}-${page}.json`);
  const seed = String(10 + Number(round) * 7 + page.length);
  console.log(execFileSync('node', [path.join(here, 'blind-pairs.mjs'), '--before', path.join(src, 'before'), '--after', path.join(src, 'after'), '--out', out, '--key', key, '--ext', 'jpg', '--seed', seed], { encoding: 'utf8' }).trim());
}
