import { sledArt } from './art';
import { h } from './dom';
import { portraitUrls, sledPortraitSource } from './portraits';

/**
 * A sled's picture: the portrait of its real mesh when the game renders them (drawn once, then cached), the vector art
 * until a portrait source exists or when one cannot be drawn. Decorative: whatever holds it names the sled in words.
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
  const img = h('img', 'gs-sled-img');
  img.alt = '';
  // (Its shape before it is in: what holds it sets the size.)
  img.width = 240;
  img.height = 160;
  img.decoding = 'async';
  img.draggable = false;
  if (known) {
    img.src = known;
    return img;
  }
  // A first draw takes a frame or two (the render, then the PNG encode): the picture fades in.
  img.classList.add('is-loading');
  void src!(id, seated)
    .catch(() => null)
    .then((url) => {
      if (url) {
        portraitUrls.set(key, url);
        img.addEventListener('load', () => img.classList.remove('is-loading'), { once: true });
        img.src = url;
      } else if (img.isConnected) img.replaceWith(vector());
    });
  return img;
}
