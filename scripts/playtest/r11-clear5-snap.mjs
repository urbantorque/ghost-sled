// Round 11, clear5: a capture's run 1 save (report.snapOut) written where the dev servers serve it, so a later reading's
// run 2 starts from the same save (r11-clear5-capture.js snapIn: '/shots/r11-clear5-snap.json').
//   node scripts/playtest/r11-clear5-snap.mjs <capture.json> <served root> [<served root> ...]
import fs from 'node:fs';
import path from 'node:path';
const [, , capPath, ...roots] = process.argv;
let cap = JSON.parse(fs.readFileSync(capPath, 'utf8').trim());
if (typeof cap === 'string') cap = JSON.parse(cap);
if (!cap.snapOut || !cap.snapOut.data) throw new Error('no snapOut in ' + capPath);
const body = JSON.stringify(cap.snapOut);
for (const r of roots) {
  fs.mkdirSync(path.join(r, 'shots'), { recursive: true });
  fs.writeFileSync(path.join(r, 'shots', 'r11-clear5-snap.json'), body);
}
console.log(`snapshot ${body.length} bytes, runs ${cap.snapOut.data.runs}, promised ${cap.snapOut.promised ? cap.snapOut.promised.name : 'none'}`);
