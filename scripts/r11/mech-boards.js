// Round 11, mech0: each storyboard (prototypes/r11/mech/storyboards.html?b=<letter>) as one full-page PNG at a desk width
// and at a phone's, the console read. playwright-cli run-code, in the lane's own session, in the browser slot.
async (page) => {
  const URL = 'file:///C:/Users/roger/OneDrive/Desktop/Ghost%20Sled/.claude/worktrees/r11-mech0/prototypes/r11/mech/storyboards.html';
  const OUT = 'C:/Users/roger/OneDrive/Desktop/Ghost Sled/shots/r11/mech0/boards';
  const msgs = [];
  page.on('console', (m) => msgs.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => msgs.push(`pageerror: ${e.message}`));
  for (const [w, h, tag] of [[1100, 900, 'desk'], [390, 844, 'phone']]) {
    await page.setViewportSize({ width: w, height: h });
    for (const b of ['K', 'M', 'R', 'T']) {
      await page.goto(`${URL}?b=${b}`);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/board-${b}-${tag}.png`, fullPage: true });
    }
  }
  await page.goto(URL);
  await page.waitForTimeout(400);
  return { console: msgs };
}
