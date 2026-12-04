// Round 11, the qa lane: a headless browser for the lane's own node probes, launched from one of the lane configs
// (.playwright/<name>.config.json: the real Chrome or Edge by its channel, Playwright's own temporary profile, the
// lanes' GPU switches, no autoplay switch in the qa-* configs), through the playwright-core the CLI carries. The caller
// holds the browser slot (r11-qa-run.sh takes it, runs the probe and gives it back once the browser is closed).
const path = require('path');
const fs = require('fs');
const PW = 'C:/Users/roger/AppData/Roaming/npm/node_modules/@playwright/cli/node_modules/playwright-core';
const ROOT = path.resolve(__dirname, '../..');
async function launch(name, over = {}) {
  const { chromium } = require(PW);
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, '.playwright', name + '.config.json'), 'utf8')).browser;
  const browser = await chromium.launch({ ...cfg.launchOptions, ...(over.launch || {}) });
  const context = await browser.newContext({ ...cfg.contextOptions, ...(over.context || {}) });
  return { browser, context };
}
module.exports = { launch, ROOT };
