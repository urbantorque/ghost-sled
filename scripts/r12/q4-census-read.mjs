// Round 12, q4 (item 8): q4-census.sh's pages read. Per page: the frames, the bytes bufferSubData sent a frame (counted
// on the context: a range of no length counts its whole array, as WebGL2 sends it), and the particle layers' and the
// moment kit's buffers (frames sent, bytes a frame as the census reckons them from the update ranges); and for the GPU
// pages, the readback's totals (q4-gpu.mjs's last "q4gpu" warning).
//   node scripts/r12/q4-census-read.mjs <census-dir>
import { readFileSync, readdirSync } from 'node:fs';

const dir = process.argv[2];
const read = (f) => {
  const s = readFileSync(`${dir}/${f}`, 'utf8');
  const i = s.indexOf('"{');
  if (i < 0) return null;
  return JSON.parse(JSON.parse(s.slice(i).trim().split('\n')[0]));
};
const kb = (b) => (b / 1000).toFixed(1);
for (const f of readdirSync(dir).filter((x) => /^(census|gpu)-.*\.json$/.test(x)).sort()) {
  const j = read(f);
  if (!j) {
    console.log(f, 'no result');
    continue;
  }
  for (const c of j.censuses || []) {
    const rows = c.rows.filter((r) => /^particles\.|^marquee\.kit/.test(r.key));
    const sum = (re) => rows.filter((r) => re.test(r.key)).reduce((a, r) => a + r.sends * r.bytesPerFrame, 0) / Math.max(1, c.frames);
    const sent = (re) => Math.max(0, ...rows.filter((r) => re.test(r.key)).map((r) => r.sends));
    console.log(
      `${f.replace('.json', '')} | ${c.label} | frames ${c.frames} | bufferSubData ${kb(c.glPerFrame.bsdB)} KB a frame (${c.glPerFrame.bsd} calls)` +
        ` | glow sent in ${sent(/particles\.glow/)} frames | kit sent in ${sent(/marquee\.kit/)} frames, ${kb(sum(/marquee\.kit/))} KB a frame by its ranges` +
        ` | powder ${kb(sum(/particles\.powder/))} KB`,
    );
  }
  const g = (j.errors || []).filter((e) => e.includes('q4gpu')).pop();
  if (g) console.log(`  readback: ${g.slice(g.indexOf('q4gpu'))}`);
  const other = (j.errors || []).filter((e) => !e.includes('q4gpu'));
  if (other.length) console.log(`  console: ${other.slice(0, 3).join(' | ')}`);
}
