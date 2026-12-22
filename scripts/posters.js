// The room posters (src/assets/posters/, src/ui/posters.ts; DECISIONS 504): one frame of the title reel a mountain, its
// words hidden. The dev server or a preview must be up; a frame is taken as a PNG and made a webp by ffmpeg.
//
//   playwright-cli -s=posters open --config .playwright/cli-headless.config.json http://localhost:5173/?debug
//   playwright-cli -s=posters run-code --filename scripts/posters.js
//   for f in shots/posters/*.png; do ffmpeg -y -i "$f" -vf scale=960:540 -c:v libwebp -q:v 72 src/assets/posters/$(basename "$f" .png).webp; done
//
// A mountain's frame is the reel `at` seconds after its title stands: chosen by eye.
async (page) => {
  const at = { alpine: 6, glacier: 6, volcanic: 6, blossom: 6, lantern: 6, oldrun: 5, gullhaven: 6, gablefall: 6 };
  const base = await page.evaluate(() => location.origin);
  await page.setViewportSize({ width: 1280, height: 720 });
  const out = [];
  for (const [m, look] of Object.keys(at).entries()) {
    await page.goto(`${base}/?platform=mock&debug&tier=high&m=${m}`);
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title', null, { timeout: 60000 });
    // (No rider's name in the picture.)
    await page.evaluate(() => { const w = window.__gs.world, f = w.frame.bind(w); w.frame = (v) => { v.labels = false; f(v); }; });
    await page.addStyleTag({ content: '#app > :not(canvas) { opacity: 0 !important }' });
    await page.waitForTimeout(at[look] * 1000);
    await page.screenshot({ path: `shots/posters/${look}.png` });
    out.push(look);
  }
  return out.join(' ');
}
