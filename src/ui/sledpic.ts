import { sledArt } from './art';
import { h } from './dom';
import { portraitUrls, sledPortraitSource } from './portraits';

/**
 * A sled's picture: the portrait of its real mesh when the game renders them (drawn once, then cached), the vector art
 * until it is drawn or when it cannot be. Decorative: whatever holds it names the sled in words.
 */
export function sledPicture(id: number, seated = false): HTMLElement {
  const key = `${id}:${seated ? 1 : 0}`;
  const known = portraitUrls.get(key);
  const src = sledPortraitSource();
  const vector = () => {
    const s = h('span', 'gs-sled-svg');
    s.innerHTML = sledArt(id, seated);
    return s;
  };
  if (!known && !src) return vector();
  const picture = (url: string): HTMLImageElement => {
    const img = h('img', 'gs-sled-img');
    img.alt = '';
    // (Its shape before it is in: what holds it sets the size.)
    img.width = 240;
    img.height = 160;
    img.decoding = 'async';
    img.draggable = false;
    img.src = url;
    return img;
  };
  if (known) return picture(known);
  // A first draw takes a frame or two, and longer while the title's own light is still being made ready: the vector art
  // holds the place until the portrait is decoded, so no picture is ever an empty one.
  const art = vector();
  void src!(id, seated)
    .catch(() => null)
    .then(async (url) => {
      if (!url) return;
      portraitUrls.set(key, url);
      const img = picture(url);
      await img.decode().catch(() => undefined);
      if (art.isConnected) art.replaceWith(img);
    });
  return art;
}
