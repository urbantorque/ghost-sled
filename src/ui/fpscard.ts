import { type FrameSummary, RunWatch, frameKind } from '../game/framereport';
import { RENDER_SCALES, type ResolutionScaler, type TierController, quantileOf } from '../game/quality';
import type { Tier } from '../render/postfx/tiers';
import { tf } from './deck/fps';
import { ts } from './deck/settings';
import './fpscard.css';

// Round 12 (the g1 lane, G5, notes/r12-g1.md): `?fps`, a chunk of its own that only that address loads (app.ts). Two
// things: the corner readout it always was, its figures now taken every fifteenth frame by its own count (until round
// 12 it sorted a copy of the last 300 frames on every frame once it held 300), with no array made; and a run's report
// card, shown on the results' second frame, the figures a tester copies and pastes. Nothing leaves the page unless the
// Copy button puts it on the clipboard.

const TIER_NAME = { low: 'settings.q.low', medium: 'settings.q.medium', high: 'settings.q.high', ultra: 'settings.q.ultra' } as const;

export const tierName = (t: Tier): string => ts(TIER_NAME[t]);

/** The run's tier as the card says it: picked in Settings, set by the link (`?debug&tier=`, `forced`), or the
 *  controller's own (the guess for this device, or a step from it). */
export function tierLine(tier: Tier, locked: boolean, forced: Tier | null, guess: Tier): string {
  const name = tierName(tier);
  if (locked) return tf(forced === tier ? 'fps.tier.link' : 'fps.tier.pick', { tier: name });
  return tier === guess ? tf('fps.tier.guess', { tier: name }) : tf('fps.tier.step', { tier: name, from: tierName(guess) });
}

/** A browser and its system, from the user agent (the brand a tester names; not a test of features). */
export function browserName(ua: string): { name: string; os: string } {
  const v = (re: RegExp): string | null => re.exec(ua)?.[1] ?? null;
  let name = 'Unknown browser';
  const edge = v(/Edg(?:e|A|iOS)?\/(\d+)/);
  const opera = v(/OPR\/(\d+)/);
  const firefox = v(/(?:Firefox|FxiOS)\/(\d+)/);
  const chrome = v(/(?:Chrome|CriOS)\/(\d+)/);
  const safari = v(/Version\/(\d+(?:\.\d+)?).*Safari/);
  if (edge) name = `Edge ${edge}`;
  else if (opera) name = `Opera ${opera}`;
  else if (firefox) name = `Firefox ${firefox}`;
  else if (chrome) name = `Chrome ${chrome}`;
  else if (safari) name = `Safari ${safari}`;
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /iPhone|iPad|iPod/.test(ua)
      ? 'iOS'
      : /Android/.test(ua)
        ? 'Android'
        : /CrOS/.test(ua)
          ? 'ChromeOS'
          : /Mac OS X|Macintosh/.test(ua)
            ? 'macOS'
            : /Linux/.test(ua)
              ? 'Linux'
              : 'an unknown system';
  return { name, os };
}

/** A time for the card: one decimal, blank where nothing was timed. */
export const msText = (ms: number): string => (ms === ms ? tf('fps.ms', { ms: ms.toFixed(1) }) : '');

/** What the card shows of a run, as rows of words (the card draws them; Copy joins them). */
export interface CardFacts {
  tier: string;
  frames: string;
  dropped: string;
  frame: [string, string, string];
  gpu: [string, string];
  noGpu: boolean;
  sizes: Array<{ size: string; share: string; part: number }>;
  canvas: string;
  graphics: string;
  browser: string;
  build: string;
}

export function cardFacts(s: FrameSummary, o: { tier: string; canvas: { w: number; h: number; ratio: number }; graphics: string; ua: string; build: string }): CardFacts {
  const b = browserName(o.ua);
  return {
    tier: o.tier,
    frames: tf('fps.frames', { n: s.frames, s: s.seconds.toFixed(0) }),
    dropped: s.dropped > 0 ? tf('fps.dropped', { n: s.dropped }) : '',
    frame: [msText(s.p50), msText(s.p95), msText(s.longest)],
    gpu: s.gpuFrames > 0 ? [msText(s.gpuP50), msText(s.gpuP95)] : ['', ''],
    noGpu: s.gpuFrames === 0,
    sizes: RENDER_SCALES.map((k, i) => ({ size: tf('fps.size', { size: Math.round(k * 100) }), share: tf('fps.share', { pct: Math.round(s.scales[i] * 100) }), part: s.scales[i] })),
    canvas: tf('fps.canvas.v', { w: String(o.canvas.w), h: String(o.canvas.h), r: String(Math.round(o.canvas.ratio * 100) / 100) }),
    graphics: o.graphics,
    browser: tf('fps.browser.v', b),
    build: o.build,
  };
}

/** The card as plain text, for the clipboard: a line a row, each with its label. */
export function cardText(f: CardFacts): string {
  const row = (label: string, ...cells: string[]): string => `${label}: ${cells.filter((c) => c !== '').join(', ')}`;
  const cols = [tf('fps.col.median'), tf('fps.col.p95'), tf('fps.col.longest')];
  const lines = [
    tf('fps.head'),
    f.tier,
    f.dropped ? `${f.frames} (${f.dropped})` : f.frames,
    row(tf('fps.row.frame'), ...f.frame.map((c, i) => (c ? `${cols[i]} ${c}` : ''))),
    f.noGpu ? `${tf('fps.row.gpu')}: ${tf('fps.noGpu')}` : row(tf('fps.row.gpu'), ...f.gpu.map((c, i) => (c ? `${cols[i]} ${c}` : ''))),
    row(tf('fps.sizes'), ...f.sizes.map((z) => `${z.size} ${z.share}`)),
    row(tf('fps.canvas'), f.canvas),
    row(tf('fps.gpu'), f.graphics),
    row(tf('fps.browser'), f.browser),
    row(tf('fps.build'), f.build),
  ];
  return lines.join('\n');
}

/** The graphics card's name as the game's own context reports it (no new context: one costs tens of ms). */
function graphicsName(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  try {
    const plain = String(gl.getParameter(gl.RENDERER));
    // (Firefox names the card here and warns on the extension; Chrome and Safari name only themselves here.)
    if (plain && !/^(WebKit WebGL|Mozilla|Apple GPU)$/i.test(plain)) return plain;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : plain;
  } catch {
    return '';
  }
}

/** The page's own script, by name (a build's is hashed: which build a pasted report came from). */
function buildName(): string {
  const src = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.getAttribute('src') ?? '';
  return src.replace(/^.*\//, '') || location.pathname;
}

/** What the card reads of the renderer: its canvas, pixel ratio and context. */
export interface CardRenderer {
  domElement: HTMLCanvasElement;
  getPixelRatio(): number;
  getContext(): WebGLRenderingContext | WebGL2RenderingContext;
}

/** Frames the corner readout looks back over (about 5 s), and how often it is written. */
const CORNER_FRAMES = 300;
const CORNER_EVERY = 15;

export class FpsCard {
  private readonly watch = new RunWatch();
  /** The corner readout's last frames (ms), a ring: plain numbers, written in place. */
  private readonly ring: number[] = new Array<number>(CORNER_FRAMES).fill(16.7);
  private ringN = 0;
  private ringAt = 0;
  private sinceDraw = 0;
  private lastAny = Number.NaN;
  private corner: HTMLElement | null = null;
  private card: HTMLElement | null = null;
  /** The run's tier, taken as it began (the tier may step at the results, before the card is drawn). */
  private runTier: Tier = 'medium';
  private runLocked = false;

  constructor(
    private readonly tiers: TierController,
    private readonly scaler: ResolutionScaler,
    private readonly renderer: () => CardRenderer,
    private readonly guess: Tier,
    private readonly forced: Tier | null,
  ) {}

  /** The GPU's time for a frame, as the app's own query reads it. */
  gpu(ms: number): void {
    this.watch.gpu(ms);
  }

  /** Each frame, with the frame's timestamp and the app's phase. */
  frame(now: number, phase: string, paused: boolean): void {
    if (this.lastAny === this.lastAny) {
      this.ring[this.ringAt] = now - this.lastAny;
      this.ringAt = (this.ringAt + 1) % CORNER_FRAMES;
      if (this.ringN < CORNER_FRAMES) this.ringN++;
    }
    this.lastAny = now;
    if (++this.sinceDraw >= CORNER_EVERY) {
      this.sinceDraw = 0;
      this.drawCorner();
    }
    const kind = frameKind(phase, paused);
    const w = this.watch.frame(now, kind, this.scaler.scale);
    if (w === 'began') {
      this.runTier = this.tiers.tier;
      this.runLocked = this.tiers.locked;
      this.hide();
    } else if (w === 'due') this.show(this.watch.report.summary());
    else if (kind !== 'results' && this.card) this.hide();
  }

  private drawCorner(): void {
    if (!this.corner) {
      this.corner = document.createElement('div');
      this.corner.className = 'gs-fps-corner';
      this.corner.setAttribute('aria-hidden', 'true');
      document.body.appendChild(this.corner);
    }
    const n = this.ringN;
    if (n === 0) return;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += this.ring[i];
    this.corner.textContent = tf('fps.corner', {
      fps: String(Math.round(1000 / Math.max(1, sum / n))),
      p50: quantileOf(this.ring, 0, n, 0.5).toFixed(1),
      p95: quantileOf(this.ring, 0, n, 0.95).toFixed(1),
      tier: tierName(this.tiers.tier),
      size: String(Math.round(this.scaler.scale * 100)),
    });
  }

  private show(s: FrameSummary): void {
    const r = this.renderer();
    const facts = cardFacts(s, {
      tier: tierLine(this.runTier, this.runLocked, this.forced, this.guess),
      canvas: { w: r.domElement.width, h: r.domElement.height, ratio: r.getPixelRatio() },
      graphics: graphicsName(r.getContext()),
      ua: navigator.userAgent,
      build: buildName(),
    });
    this.hide();
    this.card = drawCard(facts, () => this.hide());
    document.body.appendChild(this.card);
  }

  private hide(): void {
    this.card?.remove();
    this.card = null;
  }
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function drawCard(f: CardFacts, close: () => void): HTMLElement {
  const card = el('section', 'gs-fps-card');
  card.setAttribute('aria-label', tf('fps.aria'));
  card.append(el('h2', 'gs-fps-head', tf('fps.head')), el('p', 'gs-fps-tier', f.tier), el('p', 'gs-fps-frames', f.dropped ? `${f.frames} (${f.dropped})` : f.frames));

  const table = el('table', 'gs-fps-table');
  const head = el('tr', '');
  head.append(el('td', ''), el('th', '', tf('fps.col.median')), el('th', '', tf('fps.col.p95')), el('th', '', tf('fps.col.longest')));
  for (const th of head.querySelectorAll('th')) th.scope = 'col';
  const frameRow = el('tr', '');
  const frameHead = el('th', '', tf('fps.row.frame'));
  frameHead.scope = 'row';
  frameRow.append(frameHead, ...f.frame.map((c) => el('td', '', c)));
  const gpuRow = el('tr', f.noGpu ? 'is-none' : '');
  const gpuHead = el('th', '', tf('fps.row.gpu'));
  gpuHead.scope = 'row';
  gpuRow.append(gpuHead, ...f.gpu.map((c) => el('td', '', c)), el('td', ''));
  table.append(el('thead', ''), el('tbody', ''));
  table.tHead!.append(head);
  table.tBodies[0].append(frameRow, gpuRow);
  card.append(table);
  if (f.noGpu) card.append(el('p', 'gs-fps-note', tf('fps.noGpu')));

  const sizes = el('div', 'gs-fps-sizes');
  sizes.append(el('p', 'gs-fps-label', tf('fps.sizes')));
  const row = el('ul', 'gs-fps-sizerow');
  for (const z of f.sizes) {
    const li = el('li', z.part > 0 ? '' : 'is-none');
    const bar = el('span', 'gs-fps-bar');
    bar.style.setProperty('--part', String(z.part));
    li.append(el('span', 'gs-fps-size', z.size), bar, el('span', 'gs-fps-share', z.share));
    row.append(li);
  }
  sizes.append(row);
  card.append(sizes);

  const dl = el('dl', 'gs-fps-facts');
  for (const [k, v, name] of [
    [tf('fps.canvas'), f.canvas, false],
    [tf('fps.gpu'), f.graphics, true],
    [tf('fps.browser'), f.browser, true],
    [tf('fps.build'), f.build, true],
  ] as const) {
    const d = el('div', '');
    const dd = el('dd', '', v);
    // (A graphics card's, a browser's and a build's names are names: a page translator leaves them be.)
    if (name) dd.translate = false;
    d.append(el('dt', '', k), dd);
    dl.append(d);
  }
  card.append(dl);

  const foot = el('div', 'gs-fps-foot');
  const copy = el('button', 'gs9-b gs9-b-secondary', tf('fps.copy'));
  copy.type = 'button';
  const shut = el('button', 'gs9-b gs9-b-quiet', tf('fps.close'));
  shut.type = 'button';
  const said = el('span', 'gs9-sr');
  said.setAttribute('aria-live', 'polite');
  let back = 0;
  copy.addEventListener('click', () => {
    const text = cardText(f);
    const done = (ok: boolean): void => {
      copy.textContent = ok ? tf('fps.copied') : tf('fps.copyFail');
      said.textContent = copy.textContent;
      if (!ok) {
        // (Where the clipboard is refused, the card's words are selected, for the system's own copy.)
        const sel = getSelection();
        sel?.removeAllRanges();
        const range = document.createRange();
        range.selectNodeContents(card);
        sel?.addRange(range);
      }
      clearTimeout(back);
      back = window.setTimeout(() => (copy.textContent = tf('fps.copy')), 2000);
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
    else done(false);
  });
  shut.addEventListener('click', close);
  foot.append(copy, shut, said);
  card.append(foot);
  // (Space and Enter on the card's buttons are the buttons': on the results they would also run again, app.ts.)
  card.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') e.stopPropagation();
  });
  return card;
}
