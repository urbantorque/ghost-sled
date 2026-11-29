// Round 10, the load2 lane (notes/r10-load2.md): the garage's sled portraits, apart from the sheets that show them, so
// the game hands over its renderer and draws them ahead (app.ts) with the sheets a chunk of their own (ui.ts
// loadMenus). menus.ts reads them from here and exports the three calls as before.

/** Renders a sled's portrait (World.sledPortrait): an image URL, or null when it cannot. */
export type SledPortraitSource = (id: number, seated: boolean) => Promise<string | null>;

let portraitSource: SledPortraitSource | null = null;
/** Portraits already drawn this session, by "id:seated", so a re-render shows them at once. */
export const portraitUrls = new Map<string, string>();

/** The game's portrait renderer, or null until it hands one over. */
export function sledPortraitSource(): SledPortraitSource | null {
  return portraitSource;
}

/**
 * Hands the shop the game's portrait renderer (src/game/app.ts calls this once with
 * `(id, seated) => world.sledPortrait(id, seated)`). Until then the shop draws the vector art.
 */
export function setSledPortraits(src: SledPortraitSource | null): void {
  portraitSource = src;
}

/** The rider's look changed in the garage: seated previews are drawn again, in the new hat and scarf. */
export function forgetSeatedPortraits(): void {
  for (const k of [...portraitUrls.keys()]) if (k.endsWith(':1')) portraitUrls.delete(k);
}

/**
 * Draws the shop's portraits ahead of time (the seated preview of `seated`, then every tile), one
 * at a time while `ok()` holds, so a first visit to the shop opens with its pictures in rather than
 * fading them in over most of a second. Whatever is left when `ok()` fails is drawn on demand.
 */
export function prewarmSledPortraits(ids: readonly number[], seated: number, ok: () => boolean): void {
  const src = portraitSource;
  if (!src) return;
  const jobs: [number, boolean][] = [[seated, true], ...ids.map((id): [number, boolean] => [id, false])];
  let chain = Promise.resolve();
  for (const [id, s] of jobs) {
    const key = `${id}:${s ? 1 : 0}`;
    chain = chain.then(() => {
      if (portraitUrls.has(key) || !ok()) return;
      return src(id, s)
        .then((url) => {
          if (url) portraitUrls.set(key, url);
        })
        .catch(() => undefined);
    });
  }
}
