// Round 11, first2: the frame of a capture nearest a place down the run (metres), or a frame's place, for blind pairs of
// "the same moment" in two captures whose runs went at different paces.
//   node scripts/playtest/r11-first2-atz.mjs <capture.json> <frames dir> <run> z <metres>     the frame nearest that z
//   node scripts/playtest/r11-first2-atz.mjs <capture.json> <frames dir> <run> f <frame>      that frame's z
import fs from 'node:fs';

const [, , capPath, frameDir, runArg, mode, arg] = process.argv;
let cap = JSON.parse(fs.readFileSync(capPath, 'utf8').trim());
if (typeof cap === 'string') cap = JSON.parse(cap);
const run = Number(runArg);
const rows = (cap.timeline || []).filter((r) => r.run === run && r.z !== null);
const zAt = (t) => {
  let best = null;
  for (const r of rows) if (best === null || Math.abs(r.t - t) < Math.abs(best.t - t)) best = r;
  return best ? best.z : null;
};
const frames = fs.readdirSync(frameDir).filter((f) => f.startsWith(`r${run}-`) && /^r\d+-\d+\.\ds/.test(f)).map((f) => ({ f, t: Number(/-(\d+\.\d)s/.exec(f)[1]) }));
if (mode === 'f') {
  const fr = frames.find((x) => x.f === arg);
  console.log(fr ? `${arg} t ${fr.t} z ${zAt(fr.t)}` : 'no such frame');
} else {
  const z = Number(arg);
  let best = null;
  for (const fr of frames) {
    const fz = zAt(fr.t);
    if (fz === null) continue;
    if (best === null || Math.abs(fz - z) < Math.abs(best.z - z)) best = { ...fr, z: fz };
  }
  console.log(best ? `${best.f} t ${best.t} z ${best.z}` : 'none');
}
