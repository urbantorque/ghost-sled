// Round 10, the low lane (P3, notes/r10-low.md): what Low stops doing because its profile at 6x showed it costing time
// without showing. Each cut is named here and is on by default; a dev or `?debug` page can turn named ones off for a
// before and after in one build (`?debug&lowcut=-name,-name`, or `?debug&lowcut=none`), so a cut's saving and its
// stills are measured against the same build. A release honours the switch only under `?debug`, as it does `?tier`.
// Round 12 (the g1 lane, G1, notes/r12-g1.md): the three late draws below are every tier's now, not Low's alone. They
// saved 0.9 to 4.3 ms of Medium's GPU frame at 1280x720 on the eight (notes/r12-g0.md 9). The names and the switch
// stay as they were, so `?debug&lowcut=-sky` puts round 11's order back on any tier; the dev server's probe has a
// run-time switch for an A/B in one page (`__gs.world.g0.set('early', 'sky,sea,midground')`).

/** The cuts, each where it is made (on every tier since round 12):
 *  - `sea`: Gullhaven's sea plane drawn after the world's opaque draws (gullhavenworld.ts), so what the ground hides of
 *    it is never shaded;
 *  - `midground`: the far flanks drawn after the world's other opaque draws (midground.ts), so on the Old Run and
 *    Gablefall, whose run snow is drawn after them, they are no longer shaded under it;
 *  - `sky`: the sky's dome and the far ranges drawn after the world's opaque draws (sky.ts, massif.ts), so what the
 *    ground covers of them is never shaded. */
export type LowCut = 'sea' | 'midground' | 'sky';

const off = new Set<string>();
(() => {
  try {
    const q = new URLSearchParams(location.search);
    if (!(import.meta.env.DEV || q.has('debug'))) return;
    const spec = q.get('lowcut');
    if (!spec) return;
    for (const t of spec.split(',').map((s) => s.trim().toLowerCase())) {
      if (t === 'none' || t === 'off') off.add('*');
      else if (t.startsWith('-')) off.add(t.slice(1));
    }
  } catch {
    // (No location outside a page: every cut stays on.)
  }
})();

/** Whether a Low cut is on (it is unless a debug page turned it off). */
export function lowCut(name: LowCut): boolean {
  return !off.has('*') && !off.has(name);
}
