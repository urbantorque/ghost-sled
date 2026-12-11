// Round 12, the q0 lane: the charm gate readers' packets (brief item 4, and item 8's sketch). Each packet is one gate's
// approach, three frames at three, two and one second out, copied under neutral names into a folder of its own; the key
// (which capture, which run and gate, the arches' charms left to right) is written beside the readers' folder, never in it.
//   node scripts/r12/q0-readers.mjs <set> <report.json>[@<frames dir>] ... [--n 10] [--runs 2,3]
//        [--frames-from <dir> [--suffix -sketch.jpg]] [--neutral <dir>]
//     <set>: the folder under shots/r12/q0/readers/ (today, sketch). Frames are a count's `r<n>-<t>s-gate<i>-<k>s.jpg`
//     or a stills capture's `<tag>-ui.jpg`; with --frames-from, a prototype's frames of the same stills, `<tag><suffix>`.
//     --neutral: the packets copied again under a folder whose path names nothing (the readers' own copies).
//     --root: the readers' folder (round 12, q1: its own under shots/r12/q1/readers; default shots/r12/q0/readers).
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readReport } from './q0-count-digest.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const MAIN = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled';

/** The charms by id, from src/sim/charms.ts as written (key, family, name). */
export function charmTable() {
  const src = readFileSync(join(here, '../../src/sim/charms.ts'), 'utf8');
  const out = [];
  for (const m of src.matchAll(/\{ id: (\d+), key: '(\w+)', family: '(\w+)', name: (["'])(.*?)\4/g)) out[Number(m[1])] = { key: m[2], family: m[3], name: m[5] };
  return out;
}

/** Every gate approach a report shot whole (all of 3, 2 and 1 s), with its arches left to right. */
export function approaches(R, form, framesFrom, suffix = '-sketch.jpg') {
  const ev = R.events ?? [];
  const gates = new Map();
  let run = 0;
  for (const e of ev) {
    if (e.e === 'start') run = e.run ?? run + 1;
    if (e.e !== 'gate') continue;
    const id = `${run}-${e.gate}`;
    if (!gates.has(id)) gates.set(id, { form, run, gate: e.gate, offers: e.offers, v: e.v, ks: {} });
  }
  const shots = (R.runs ?? []).flatMap((r) => r.frames ?? []).filter((f) => typeof f === 'string');
  // A stills capture names its frames by tag (`keys-r2-002.5s-gate0-3s`): the game's own is `<tag>-ui.jpg`, a
  // prototype's (framesFrom) `<tag><suffix>`.
  const tags = Object.keys(R.stills ?? {});
  for (const g of gates.values()) {
    for (const k of [3, 2, 1]) {
      if (R.mode === 'stills') {
        const tag = tags.find((t) => new RegExp(`-r${g.run}-[0-9.]+s-gate${g.gate}-${k}s$`).test(t));
        if (tag) g.ks[k] = framesFrom ? join(framesFrom, tag + suffix) : tag + '-ui.jpg';
        continue;
      }
      const f = shots.find((s) => new RegExp(`^r${g.run}-[0-9.]+s-gate${g.gate}-${k}s(\\.jpg)?$`).test(basename(s)));
      if (f) g.ks[k] = f.endsWith('.jpg') ? f : f + '.jpg';
    }
  }
  return [...gates.values()].filter((g) => g.ks[3] && g.ks[2] && g.ks[1]);
}

const cli = !!process.argv[1] && process.argv[1].endsWith('q0-readers.mjs');
if (cli) {
  const args = process.argv.slice(2);
  const opt = (name, d) => {
    const i = args.indexOf(name);
    if (i < 0) return d;
    const v = args[i + 1];
    args.splice(i, 2);
    return v;
  };
  const n = Number(opt('--n', '10'));
  const runs = opt('--runs', '2,3').split(',').map(Number);
  const framesFrom = opt('--frames-from', '');
  const suffix = opt('--suffix', '-sketch.jpg');
  const neutral = opt('--neutral', '');
  const root = opt('--root', join(MAIN, 'shots/r12/q0/readers'));
  const [set, ...inputs] = args;
  const C = charmTable();
  let all = [];
  for (const inp of inputs) {
    const [file, dirArg] = inp.split('@');
    const R = readReport(file);
    const form = basename(file, '.json');
    const dir = dirArg ?? join(dirname(file), form);
    const got = approaches(R, form, framesFrom, suffix).filter((g) => runs.includes(g.run));
    for (const g of got) for (const k of [3, 2, 1]) if (!framesFrom) g.ks[k] = join(dir, basename(g.ks[k]));
    for (const g of got) g.src = R.mode;
    all = all.concat(got);
  }
  if (!all.length) {
    console.error('no whole approaches found');
    process.exit(1);
  }
  // Ten readers, one approach each: every approach once before any twice, the forms interleaved.
  all.sort((a, b) => a.run - b.run || a.gate - b.gate || a.form.localeCompare(b.form));
  const out = join(root, set);
  if (existsSync(out)) rmSync(out, { recursive: true });
  mkdirSync(out, { recursive: true });
  const key = [];
  for (let i = 0; i < n; i++) {
    const g = all[i % all.length];
    const code = `reader-${String(i + 1).padStart(2, '0')}`;
    mkdirSync(join(out, code));
    [3, 2, 1].forEach((k, j) => copyFileSync(g.ks[k], join(out, code, `${j + 1}.jpg`)));
    if (neutral) {
      mkdirSync(join(neutral, code), { recursive: true });
      [3, 2, 1].forEach((k, j) => copyFileSync(g.ks[k], join(neutral, code, `${j + 1}.jpg`)));
    }
    const arches = g.offers.filter((o) => o >= 0).map((o) => ({ id: o, ...C[o] }));
    key.push({ reader: code, src: g.src, form: g.form, run: g.run, gate: g.gate, speed: g.v, frames: [3, 2, 1].map((k) => g.ks[k]), arches });
  }
  writeFileSync(join(root, `${set}-key.json`), JSON.stringify({ set, approaches: all.length, key }, null, 1));
  console.log(`${set}: ${n} packets from ${all.length} whole approaches -> ${out}`);
  for (const k of key) console.log(`  ${k.reader}: ${k.form} run ${k.run} gate ${k.gate}: ${k.arches.map((a) => a.name).join(' | ')}`);
}
