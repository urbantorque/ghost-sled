// Round 11, the smooth3 lane: reads a run-code probe's answer (playwright-cli --raw prints a JSON string, maybe after an
// update banner): require('./r11-smooth3-read.cjs')(path) gives the object.
const fs = require('fs');
module.exports = (p) => {
  const s = fs.readFileSync(p, 'utf8');
  const i = s.indexOf('"{');
  if (i >= 0) return JSON.parse(JSON.parse(s.slice(i, s.lastIndexOf('"') + 1)));
  const j = s.indexOf('{');
  return JSON.parse(s.slice(j));
};
