// Round 12, the m2 lane: does a throttled CPU reach the bots' worker? (notes/r12-m2.md, "The jobs on a throttled CPU")
// The bots' jobs run in a dedicated worker (ghosts.ts). DevTools' CPU throttle (Emulation.setCPUThrottlingRate on the
// page's own session) is said to slow the page's main thread; whether it slows a worker too decides what "the jobs at
// 4x and 6x" can mean. One page with a worker, the same loop timed on the main thread and in the worker: at 1x; with the
// page throttled; and with the throttle sent to the worker's own target too (Target.setAutoAttach, unflattened, as
// jobsready.js reads the workers' heaps). Run by m2-pages.sh; the page is routed here, no server.
//   cfg: { rate: 6, n: 30000000, reps: 3 }
async (page) => {
  const c = Object.assign({ rate: 6, n: 30000000, reps: 3, url: 'http://127.0.0.1:4926/__m2probe' }, (await page.evaluate(() => window.__m2Cfg).catch(() => null)) || {});
  const ctx = page.context();
  const p = await ctx.newPage();
  const html = `<!doctype html><title>probe</title><script>
const code = "onmessage = (e) => { const t0 = performance.now(); let x = 0; for (let i = 0; i < e.data; i++) x += Math.sqrt(i) * 1.0000001; postMessage({ ms: performance.now() - t0, x }); }";
window.w = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
window.runW = (n) => new Promise((r) => { w.onmessage = (e) => r(e.data.ms); w.postMessage(n); });
window.runM = (n) => { const t0 = performance.now(); let x = 0; for (let i = 0; i < n; i++) x += Math.sqrt(i) * 1.0000001; window.__x = x; return performance.now() - t0; };
</script>`;
  await p.route('**/__m2probe', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: html }));
  await p.goto(c.url);
  await p.waitForFunction(() => !!window.runW);
  const time = async () => {
    const m = [];
    const w = [];
    for (let k = 0; k < c.reps; k++) {
      m.push(await p.evaluate((n) => window.runM(n), c.n));
      w.push(await p.evaluate((n) => window.runW(n), c.n));
    }
    const med = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
    return { main: +med(m).toFixed(1), worker: +med(w).toFixed(1), mainAll: m.map((x) => +x.toFixed(1)), workerAll: w.map((x) => +x.toFixed(1)) };
  };
  const out = { cfg: c };
  out.x1 = await time();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: c.rate });
  out.pageThrottled = await time();
  // The worker's own target.
  const attached = [];
  const pending = new Map();
  let id = 1;
  cdp.on('Target.attachedToTarget', (e) => attached.push(e));
  cdp.on('Target.receivedMessageFromTarget', (e) => {
    try {
      const m = JSON.parse(e.message);
      const res = pending.get(m.id);
      if (res) res(m.result || m.error || m);
    } catch {}
  });
  await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  await p.waitForTimeout(1000);
  const ask = (sessionId, method, params) =>
    new Promise((res) => {
      const k = id++;
      pending.set(k, res);
      cdp.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id: k, method, params: params || {} }) }).catch((e) => res({ error: String(e) }));
      p.waitForTimeout(4000).then(() => res({ timeout: true }), () => res({ timeout: true }));
    });
  out.workers = [];
  for (const a of attached) {
    if (!/worker/i.test(a.targetInfo.type)) continue;
    out.workers.push({ type: a.targetInfo.type, reply: JSON.stringify(await ask(a.sessionId, 'Emulation.setCPUThrottlingRate', { rate: c.rate })).slice(0, 300) });
  }
  out.bothThrottled = await time();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  for (const a of attached) if (/worker/i.test(a.targetInfo.type)) await ask(a.sessionId, 'Emulation.setCPUThrottlingRate', { rate: 1 });
  out.back = await time();
  await p.close();
  return JSON.stringify(out);
}
