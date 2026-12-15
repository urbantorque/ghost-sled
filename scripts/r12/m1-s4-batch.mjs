// Round 12, the m1 lane (S4): one run-code for every ride of the looks plan, so the whole capture is one take of the
// browser slot in one browser: course0's capture (scripts/playtest/r11-course0-sp.js, unchanged) wrapped in a loop over
// the plan's rows, each row's config set on the page before its ride as course2's batch set it.
//   node scripts/r12/m1-s4-batch.mjs <plan.json> <base> <out dir/> <tier> > batch.js
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const [planPath, base, out, tier] = process.argv.slice(2);
const one = readFileSync(fileURLToPath(new URL('../playtest/r11-course0-sp.js', import.meta.url)), 'utf8').replace(/^(\/\/.*\r?\n)+/, '');
const rows = JSON.parse(readFileSync(planPath, 'utf8')).map((r) => ({ base, out, tier, m: r.m, demo: r.demo, shots: r.shots, extra: '' }));
process.stdout.write(`async (page) => {
  const one = ${one.trim()};
  const rows = ${JSON.stringify(rows)};
  const outs = [];
  for (const r of rows) {
    const t0 = Date.now();
    let res;
    // (15 December, 10:45: a page's load past its 30 s left the page mid-navigation, the next rows' configs were not set
    // and they rode the capture's default base. Now a failed ride goes to a blank page and is tried once more.)
    for (let k = 0; k < 2; k++) {
      if (k) await page.goto('about:blank').catch(() => {});
      await page.evaluate((c) => (window.__c0Cfg = c), r).catch(() => {});
      try {
        res = JSON.parse(await one(page));
        break;
      } catch (e) {
        res = { m: r.m, demo: r.demo, failed: String(e).slice(0, 300), tries: k + 1 };
      }
    }
    res.ms = Date.now() - t0;
    outs.push(res);
  }
  return JSON.stringify(outs);
}
`);
