import { SQUARES } from '../game/today';
import { DISPLAY_FACE, FACE, cropAround } from '../game/photoshoot';
import { ty } from './deck/today';

// The picture a friend gets after the third try (DECISIONS 520): your ride over the day's hill, its time large, and your
// ten squares. Drawn on a canvas of its own from the scene on screen, so nothing is loaded and nothing is sent.

export const PIC_W = 900;
export const PIC_H = 1200;
const JPEG_Q = 0.9;

export interface TodayPicWords {
  date: string;
  time: string;
  name: string;
  hill: string;
  sled: string;
  squares: string;
}

/** A square's colour: the narrow track, the wide one, a fall. */
const INK: Record<string, string> = { n: '#19D3BE', w: '#A9C8DE', f: '#FF4D2E' };

/** The scene kept at once, as an upright picture round the rider (canvas px): the frame is gone by the next one. */
export function todayShot(src: HTMLCanvasElement, x: number, y: number): HTMLCanvasElement | null {
  const c = document.createElement('canvas');
  c.width = PIC_W;
  c.height = PIC_H;
  const g = c.getContext('2d');
  if (!g || src.width < 2 || src.height < 2) return null;
  const at = Number.isFinite(x) && Number.isFinite(y) && x > 0 && y > 0 && x < src.width && y < src.height ? { x, y } : { x: src.width / 2, y: src.height * 0.5 };
  const b = cropAround(src.width, src.height, at.x, at.y, PIC_W / PIC_H);
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, b.x, b.y, b.w, b.h, 0, 0, PIC_W, PIC_H);
  return c;
}

/** A font size that keeps `text` inside `w`. */
function fit(g: CanvasRenderingContext2D, text: string, font: (px: number) => string, px: number, w: number): number {
  g.font = font(px);
  const got = g.measureText(text).width;
  return got > w ? Math.floor((px * w) / got) : px;
}

/** The words and the squares over the scene, as a JPEG. */
export async function drawToday(c: HTMLCanvasElement, t: TodayPicWords): Promise<Blob | null> {
  const g = c.getContext('2d');
  if (!g) return null;
  const big = (px: number): string => `italic 900 ${px}px ${DISPLAY_FACE}`;
  const label = (px: number): string => `700 ${px}px ${FACE}`;
  // (The display face may not have drawn anything yet on this page: a canvas does not wait for it.)
  await document.fonts?.load?.(`italic 900 40px "GS Display"`).catch(() => undefined);
  const M = 52;
  const W = PIC_W - M * 2;
  // (The words stand over the sky and under the sled, so the rider between them is never covered.)
  const top = g.createLinearGradient(0, 0, 0, 430);
  top.addColorStop(0, 'rgba(18, 25, 51, 0.78)');
  top.addColorStop(0.55, 'rgba(18, 25, 51, 0.42)');
  top.addColorStop(1, 'rgba(18, 25, 51, 0)');
  g.fillStyle = top;
  g.fillRect(0, 0, PIC_W, 430);
  const foot = g.createLinearGradient(0, PIC_H - 400, 0, PIC_H);
  foot.addColorStop(0, 'rgba(18, 25, 51, 0)');
  foot.addColorStop(0.46, 'rgba(18, 25, 51, 0.8)');
  foot.addColorStop(1, 'rgba(18, 25, 51, 0.96)');
  g.fillStyle = foot;
  g.fillRect(0, PIC_H - 400, PIC_W, 400);
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#F5F3FF';
  const head = ty('today.pic.head', { date: t.date });
  g.font = big(fit(g, head, big, 46, W));
  g.fillText(head, M, 92);
  g.font = big(fit(g, t.time, big, 190, W));
  g.fillText(t.time, M - 8, 256);
  const who = ty('today.pic.who', { name: t.name, hill: t.hill, sled: t.sled });
  g.font = label(fit(g, who, label, 40, W));
  g.fillText(who, M, PIC_H - 214);
  const gap = 12;
  const side = (W - gap * (SQUARES - 1)) / SQUARES;
  for (let i = 0; i < SQUARES; i++) {
    g.fillStyle = INK[t.squares[i]] ?? INK.w;
    g.beginPath();
    const x = M + i * (side + gap);
    if (typeof g.roundRect === 'function') g.roundRect(x, PIC_H - 176, side, 58, 14);
    else g.rect(x, PIC_H - 176, side, 58);
    g.fill();
  }
  const key = ty('today.pic.key');
  g.fillStyle = 'rgba(245, 243, 255, 0.82)';
  g.font = label(fit(g, key, label, 27, W));
  g.fillText(key, M, PIC_H - 66);
  return new Promise((done) => c.toBlob(done, 'image/jpeg', JPEG_Q));
}
