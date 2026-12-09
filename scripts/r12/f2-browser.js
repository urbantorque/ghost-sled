// Round 12, f2 (notes/r12-f2.md): the window in the game, one short headless session on the dev server. Nothing here
// judges feel. It proves:
//   1. a first run (the `fresh` fixture) has its first charm gate at 110 m, and its Sim rides the window;
//   2. run 2 on Pinecrest (the `mid-1` fixture) has it at 500 m, rides the window, and with the game's own bot at 0.45
//      put on the run's hands (bot.ts from the dev server's own module, so the run is the game's), shows each set
//      piece's result card as it decides, with the sim's paid, due, lit and short beside it, and the lantern before
//      and after (a part credit fills it on a loss), then rides to the results;
//   3. what the console said, start to end.
//   playwright-cli -s=r12-f2 open --config=.playwright/cli-headless.config.json
//   playwright-cli -s=r12-f2 eval "window.__f2Cfg = { base: 'http://127.0.0.1:4932/', out: 'C:/.../shots/r12/f2/browser/' }"
//   playwright-cli -s=r12-f2 --raw run-code --filename=scripts/r12/f2-browser.js
async (page) => {
  const c = Object.assign({ base: 'http://127.0.0.1:4932/', out: 'shots/r12/f2/browser/', secs: 170 }, (await page.evaluate(() => window.__f2Cfg).catch(() => null)) || {});
  const msgs = [];
  let at = 'start';
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error' || t === 'warning') msgs.push({ at, type: t, text: m.text().slice(0, 300) });
  });
  page.on('pageerror', (e) => msgs.push({ at, type: 'pageerror', text: String(e).slice(0, 300) }));
  const out = { cfg: c, first: null, run2: null, cards: [], results: null, msgs };
  // (run-code's sandbox has no setTimeout and no clock to trust: the page waits, and time is counted in those waits.)
  const wait = (ms) => page.waitForTimeout(ms);
  const runOf = () =>
    page.evaluate(() => {
      const g = window.__gs;
      const sim = g && g.run && g.run.sim;
      if (!sim) return null;
      return { w: sim.w, firstRun: sim.config.firstRun === true, window: sim.config.window === true, gate0: sim.charmGates.length ? sim.charmGates[0].z : null, gates: sim.charmGates.map((q) => q.z), seed: sim.config.seed, z: sim.s.z, tick: sim.tick };
    });
  const until = async (fn, ms) => {
    for (let t = 0; ; t += 250) {
      const v = await fn().catch(() => null);
      if (v) return v;
      if (t > ms) return null;
      await wait(250);
    }
  };

  // 1. A first run.
  at = 'first';
  await page.goto(`${c.base}?debug&save=fresh&m=0&autoride=1`);
  out.first = await until(runOf, 40000);
  await page.screenshot({ path: `${c.out}first-run.png` }).catch(() => {});

  // 2. Run 2 on Pinecrest, the bot on its hands.
  at = 'run2';
  await page.goto(`${c.base}?debug&save=mid-1&m=0&autoride=1`);
  out.run2 = await until(runOf, 40000);
  await page.evaluate(async () => {
    const { Bot } = await import('/src/bot/bot.ts');
    const run = window.__gs.run;
    const sim = run.sim;
    const bot = new Bot(sim, { skill: 0.45, seed: 0x5eed45, sled: sim.config.sled, name: 'Lab', style: 'racer', charmPool: sim.config.charmPool ?? 0 });
    window.__f2 = { decided: [], lantern: [] };
    let seen = -1;
    run.input = {
      sample: () => {
        if (sim.tick !== seen) {
          seen = sim.tick;
          bot.observe();
          for (const e of sim.events) {
            if (e.type !== 'moment' || (e.phase !== 'won' && e.phase !== 'lost')) continue;
            const p = sim.plays.find((q) => q.index === e.index);
            window.__f2.decided.push({ tick: sim.tick, key: p && p.key, variant: p && p.variantKey, verb: p && p.verb, phase: e.phase, n: e.n, of: e.of, paid: e.paid, due: e.due, lit: e.lit, short: e.short, lantern: sim.s.lantern });
          }
        }
        const b = bot.input();
        return { steer: b & 15, action: (b & 16) !== 0, draft: (b & 32) !== 0, spirit: (b & 64) !== 0 };
      },
    };
  });
  // Each decision: the card's words in the page a moment after, and a picture.
  let shown = 0;
  let t = 0;
  while (t < c.secs * 1000) {
    await wait(300);
    t += 300;
    const st = await page.evaluate(() => ({ d: (window.__f2 && window.__f2.decided) || [], phase: window.__gs && window.__gs.phase, fin: !!(window.__gs && window.__gs.run && window.__gs.run.sim.finished) })).catch(() => null);
    if (!st) continue;
    while (shown < st.d.length) {
      const d = st.d[shown++];
      await wait(400);
      t += 400;
      const card = await page.evaluate(() => [...document.querySelectorAll('.is-won, .is-lost')].map((el) => el.textContent.replace(/\s+/g, ' ').trim()).slice(-2)).catch(() => []);
      const file = `card-${shown}-${d.key}-${d.phase}.png`;
      await page.screenshot({ path: `${c.out}${file}` }).catch(() => {});
      out.cards.push({ ...d, card, file });
    }
    if (st.phase === 'results' || (st.fin && t > 5000 && st.phase !== 'run')) break;
  }
  at = 'results';
  await wait(6000);
  out.results = await page.evaluate(() => ({ phase: window.__gs.phase, score: window.__gs.run && window.__gs.run.sim.score, text: (document.querySelector('.results, #results, [data-screen="results"]') || document.body).textContent.replace(/\s+/g, ' ').trim().slice(0, 600) })).catch((e) => ({ error: String(e) }));
  await page.screenshot({ path: `${c.out}results.png` }).catch(() => {});
  return JSON.stringify(out);
}
