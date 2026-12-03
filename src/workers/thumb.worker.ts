/// <reference lib="webworker" />
// Round 11, the smooth4 lane: an album sticker's frame encoded off the page's thread (photoshoot.ts encodeThumbOff). The
// page hands over the frame as an ImageBitmap; it is drawn at its own size into a canvas of its own here and written as a
// WebP, or a JPEG where WebP cannot be written, as encodeThumb writes it on the page. Encoded there, the frame's read
// back from the GPU held the page's thread for 52 to 350 ms on the results (notes/r11-smooth4.md 1).

export interface ThumbIn {
  id: number;
  bmp: ImageBitmap;
  /** WebP's quality, and the JPEG's where WebP cannot be written. */
  webp: number;
  jpeg: number;
}

export interface ThumbOut {
  id: number;
  blob: Blob | null;
}

const self_ = self as unknown as DedicatedWorkerGlobalScope;

async function encode(m: ThumbIn): Promise<Blob | null> {
  const { bmp } = m;
  try {
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const g = c.getContext('2d');
    if (!g) return null;
    g.drawImage(bmp, 0, 0);
    const webp = await c.convertToBlob({ type: 'image/webp', quality: m.webp });
    if (webp.type === 'image/webp') return webp;
    return await c.convertToBlob({ type: 'image/jpeg', quality: m.jpeg });
  } catch {
    return null;
  } finally {
    bmp.close();
  }
}

self_.onmessage = (e: MessageEvent<ThumbIn>) => {
  const m = e.data;
  void encode(m).then((blob) => self_.postMessage({ id: m.id, blob } satisfies ThumbOut));
};
