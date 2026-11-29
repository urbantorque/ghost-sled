// Round 10, the load lane: two folders of stills (stills.sh, the same frames on two builds) compared pixel by pixel in
// the page: for each pair, the share of pixels that differ by more than `tol` in any channel, and the largest
// difference. The shaders' trim (vite.config.ts glslTrim) changes no program's meaning, so its stills should match the
// base's wherever the frame itself is the same. Both folders are served from one origin (put them under the dist folder
// vite preview serves), so the canvas can read them.
//   playwright-cli -s=r10-load eval "window.__pxCfg = { origin: 'http://127.0.0.1:4920/', a: 'stills-base/high', b: 'stills-load/high', files: ['m0-a.png'] }"
//   playwright-cli -s=r10-load --raw run-code --filename=scripts/playtest/r10-load-pixels.js
async (page) => {
  const c = Object.assign({ origin: '', a: '', b: '', files: [], tol: 8 }, (await page.evaluate(() => window.__pxCfg).catch(() => null)) || {});
  await page.goto(c.origin + 'r10-load/?platform=mock&nostems').catch(() => {});
  await page.goto(c.origin + 'favicon.ico').catch(() => {});
  return JSON.stringify(
    await page.evaluate(
      async ([o, a, b, files, tol]) => {
        const load = (src) =>
          new Promise((res, rej) => {
            const i = new Image();
            i.onload = () => res(i);
            i.onerror = () => rej(new Error(src));
            i.src = src;
          });
        const px = (img) => {
          const cv = document.createElement('canvas');
          cv.width = img.width;
          cv.height = img.height;
          const g = cv.getContext('2d');
          g.drawImage(img, 0, 0);
          return g.getImageData(0, 0, img.width, img.height).data;
        };
        const out = [];
        for (const f of files) {
          try {
            const [ia, ib] = await Promise.all([load(`${o}${a}/${f}`), load(`${o}${b}/${f}`)]);
            if (ia.width !== ib.width || ia.height !== ib.height) {
              out.push({ f, size: [ia.width, ia.height, ib.width, ib.height] });
              continue;
            }
            const da = px(ia);
            const db = px(ib);
            let diff = 0;
            let max = 0;
            for (let i = 0; i < da.length; i += 4) {
              const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
              if (d > max) max = d;
              if (d > tol) diff++;
            }
            out.push({ f, share: +((100 * diff) / (da.length / 4)).toFixed(3), max });
          } catch (e) {
            out.push({ f, error: String(e) });
          }
        }
        return out;
      },
      [c.origin, c.a, c.b, c.files, c.tol],
    ),
  );
}
