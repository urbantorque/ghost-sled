// The mountains' pictures (src/assets/posters/, src/ui/posterpics.ts; DECISIONS 504 and 526): one frame of the title reel a
// mountain, its words hidden, taken wide (the rooms, the title's loading card) and upright (the card on a phone). A
// preview must be up. It takes a sheet of frames a mountain and a shape; the one to keep is chosen by eye, then made a webp:
//
//   playwright-cli -s=posters open --config .playwright/cg-1280-headless.config.json
//   playwright-cli -s=posters eval "window.__look = { ms: [0, 1, 2, 3], tall: false, base: 'http://127.0.0.1:4173' }"
//   playwright-cli -s=posters run-code --filename scripts/posters.js
//   ffmpeg -y -i shots/posters/wide-0-04.png -c:v libwebp -q:v 74 src/assets/posters/alpine.webp
//   ffmpeg -y -i shots/posters/tall-0-04.png -c:v libwebp -q:v 74 src/assets/posters/alpine-tall.webp
//
// (Four mountains a go: the command stops after a few minutes.)
async (page) => {
  const { ms, tall, base } = await page.evaluate(() => window.__look);
  const name = tall ? 'tall' : 'wide';
  await page.setViewportSize(tall ? { width: 540, height: 1080 } : { width: 1280, height: 720 });
  for (const m of ms) {
    await page.goto(`${base}/?platform=mock&debug&tier=high&m=${m}`);
    await page.waitForFunction(() => window.__gs && window.__gs.phase === 'title' && document.querySelector('.gs-t-veil')?.hidden, null, { timeout: 60000 });
    // (No rider's name in the picture.)
    await page.evaluate(() => { const w = window.__gs.world, f = w.frame.bind(w); w.frame = (v) => { v.labels = false; f(v); }; });
    await page.addStyleTag({ content: '#app > :not(canvas) { opacity: 0 !important }' });
    await page.waitForTimeout(1500);
    for (let i = 0; i < 18; i++) {
      await page.waitForTimeout(900);
      await page.screenshot({ path: `shots/posters/${name}-${m}-${String(i).padStart(2, '0')}.png` });
    }
  }
  return ms.join(' ');
}
