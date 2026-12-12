// Round 12, f3: the load hook f3-viteenv.mjs registers (its header says why). Registered after tsx's, so it runs first
// and asks tsx for the compiled module, then writes the release build's import.meta.env into it.
const ENV = '({ DEV: false, PROD: true, SSR: false, MODE: "production", BASE_URL: "/" })';

export async function load(url, context, nextLoad) {
  const r = await nextLoad(url, context);
  if (!url.includes('/src/') || r.source == null) return r;
  const src = typeof r.source === 'string' ? r.source : Buffer.from(r.source).toString('utf8');
  if (!src.includes('import.meta.env')) return r;
  return { ...r, source: src.replaceAll('import.meta.env', ENV) };
}
