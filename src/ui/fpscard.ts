import { type FrameSummary, RunWatch, frameKind } from '../game/framereport';
import { RENDER_SCALES, type ResolutionScaler, type TierController, quantileOf } from '../game/quality';
import type { Tier } from '../render/postfx/tiers';
import { tf } from './deck/fps';
import { ts } from './deck/settings';
import { metres } from './fmt';
import './fpscard.css';

// Round 12 (the g1 lane, G5, notes/r12-g1.md): `?fps`, a chunk of its own that only that address loads (app.ts). Two
// things: the corner readout it always was, its figures now taken every fifteenth frame by its own count (until round
// 12 it sorted a copy of the last 300 frames on every frame once it held 300), with no array made; and a run's report
// card, shown on the results' second frame, the figures a tester copies and pastes. Nothing leaves the page unless the
// Copy button puts it on the clipboard.
// (Round 12, wave A's critics on g1: the card is ink whole and, on a short frame, keeps clear of Ride; its words and its
// copied lines are the deck's; Copy works where the clipboard is missing or refused; its canvas and window are the run's
// own, read as it began, with the mountain; it comes back with the results after the reel or the ride home; Escape and
// Backspace close it; and a frame taken across a hidden tab is no frame of the run.)

const TIER_NAME = { low: 'settings.q.low', medium: 'settings.q.medium', high: 'settings.q.high', ultra: 'settings.q.ultra' } as const;

export const tierName = (t: Tier): string => ts(TIER_NAME[t]);

/** The run's tier as the card says it: picked in Settings, set by the link (`?debug&tier=`, `forced`), or the
 *  controller's own (the guess for this device, or a step from it). */
export function tierLine(tier: Tier, locked: boolean, forced: Tier | null, guess: Tier): string {
  const name = tierName(tier);
  if (locked) return tf(forced === tier ? 'fps.tier.link' : 'fps.tier.pick', { tier: name });
  return tier === guess ? tf('fps.tier.guess', { tier: name }) : tf('fps.tier.step', { tier: name, from: tierName(guess) });
}

/** A browser and its system, from the user agent (the brand a tester names; not a test of features). A brand, its
 *  version and a system are names, as the user agent gives them; the words for one it cannot name are the deck's. */
export function browserName(ua: string): { name: string; os: string } {
  const v = (re: RegExp): string | null => re.exec(ua)?.[1] ?? null;
  let name = tf('fps.browser.unknown');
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
              : tf('fps.os.unknown');
  return { name, os };
}

/** A time for the card: one decimal, blank where nothing was timed. */
export const msText = (ms: number): string => (ms === ms ? tf('fps.ms', { ms: ms.toFixed(1) }) : '');

/** The run's mountain and how far it went, as the app knows them: the mountain is taken as the run begins, the rest
 *  as the card is due (app.ts hands the card a function that reads them). */
export interface CardRide {
  mountain: string;
  metres: number;
  finished: boolean;
}

/** What the card is told of the page: the run's tier, canvas and window as it began, its mountain, and the rest. */
export interface CardPage {
  tier: string;
  /** The canvas's size and the renderer's pixel ratio (on Low the scaler's size is in it), as the run began. */
  canvas: { w: number; h: number; ratio: number };
  /** The window in CSS pixels and the device's own pixel ratio, as the run began. */
  view: { w: number; h: number; dpr: number };
  ride: CardRide | null;
  graphics: string;
  ua: string;
  build: string;
}

/** What the card shows of a run, as rows of words (the card draws them; Copy writes them a line each). */
export interface CardFacts {
  tier: string;
  /** The mountain and where the run ended ('' where the app does not say). */
  ride: string;
  /** The frames counted, over how long, and any past what is held. */
  frames: string;
  frame: [string, string, string];
  gpu: [string, string];
  noGpu: boolean;
  /** Each of the scaler's sizes: the size and its share as the card draws them, and the two in a sentence (`said`), for
   *  a screen reader and the copied line. */
  sizes: Array<{ size: string; share: string; said: string; part: number }>;
  canvas: string;
  /** The window's CSS size and the device's pixel ratio (a phone's DPR shows here, not under the canvas). */
  view: string;
  graphics: string;
  browser: string;
  build: string;
}

const hundredths = (x: number): string => String(Math.round(x * 100) / 100);

export function cardFacts(s: FrameSummary, o: CardPage): CardFacts {
  const b = browserName(o.ua);
  const counted = { n: s.frames, s: s.seconds.toFixed(0) };
  const ride = o.ride ? (o.ride.finished ? tf('fps.ride.finish', { mountain: o.ride.mountain }) : tf('fps.ride.wreck', { mountain: o.ride.mountain, m: metres(o.ride.metres) })) : '';
  return {
    tier: o.tier,
    ride,
    frames: s.dropped > 0 ? tf('fps.frames.over', { ...counted, extra: s.dropped }) : tf('fps.frames', counted),
    frame: [msText(s.p50), msText(s.p95), msText(s.longest)],
    gpu: s.gpuFrames > 0 ? [msText(s.gpuP50), msText(s.gpuP95)] : ['', ''],
    noGpu: s.gpuFrames === 0,
    sizes: RENDER_SCALES.map((k, i) => {
      const size = Math.round(k * 100);
      const pct = Math.round(s.scales[i] * 100);
      return { size: tf('fps.size', { size }), share: tf('fps.share', { pct }), said: tf('fps.atSize', { pct, size }), part: s.scales[i] };
    }),
    canvas: tf('fps.canvas.v', { w: String(o.canvas.w), h: String(o.canvas.h), r: hundredths(o.canvas.ratio) }),
    view: tf('fps.view.v', { w: String(o.view.w), h: String(o.view.h), r: hundredths(o.view.dpr) }),
    graphics: o.graphics,
    browser: tf('fps.browser.v', b),
    build: o.build,
  };
}

/** The card as plain text, for the clipboard: a line a row, each one of the deck's lines with its slots filled. */
export function cardText(f: CardFacts): string {
  const line = (label: string, value: string): string => tf('fps.line', { label, value });
  const [p50, p95, longest] = f.frame;
  return [
    tf('fps.head'),
    f.tier,
    f.ride ? line(tf('fps.ride'), f.ride) : '',
    f.frames,
    p50 ? tf('fps.line.frame', { p50, p95, longest }) : line(tf('fps.row.frame'), tf('fps.noFrames')),
    f.noGpu ? line(tf('fps.row.gpu'), tf('fps.noGpu')) : tf('fps.line.gpu', { p50: f.gpu[0], p95: f.gpu[1] }),
    line(tf('fps.sizes'), f.sizes.map((z) => z.said).join(', ')),
    line(tf('fps.canvas'), f.canvas),
    line(tf('fps.view'), f.view),
    line(tf('fps.gpu'), f.graphics),
    line(tf('fps.browser'), f.browser),
    line(tf('fps.build'), f.build),
  ]
    .filter((l) => l !== '')
    .join('\n');
}

/** How Copy reaches the clipboard: the browser's clipboard (absent on a page served over plain http) and the page's own
 *  copy command. Handed in, so a test can refuse either. */
export interface CopyWays {
  clipboard: { writeText(text: string): Promise<void> } | null | undefined;
  command(text: string): boolean;
}

/** Copy, in order: the clipboard where the page has one; where it has none (a page served over plain http, as a phone
 *  opening the laptop's address over the network) the page's own copy command through a hidden field, at once and so
 *  inside the press; where the clipboard refuses (a frame without its permission) the same command as the refusal comes
 *  (still inside the press's activation in Chromium). `done(false)` only when both fail: the card's words are then
 *  selected for the system's own copy. */
export function copyText(text: string, ways: CopyWays, done: (ok: boolean) => void): void {
  const command = (): void => done(ways.command(text));
  const clip = ways.clipboard;
  if (!clip || typeof clip.writeText !== 'function') return command();
  let wrote: Promise<void>;
  try {
    wrote = clip.writeText(text);
  } catch {
    return command();
  }
  wrote.then(() => done(true), command);
}

/** The page's own copy command, through a hidden read-only field put in `host` (the card, whose words may be selected:
 *  the page itself may not): read-only so a phone raises no keyboard, selected by its range too as iOS asks, and taken
 *  out again, focus back where it was. */
export function commandCopy(text: string, host: HTMLElement, doc: Document = document): boolean {
  const field = doc.createElement('textarea');
  field.className = 'gs-fps-copyfield';
  field.value = text;
  field.readOnly = true;
  field.tabIndex = -1;
  field.setAttribute('aria-hidden', 'true');
  const was = doc.activeElement as HTMLElement | null;
  host.append(field);
  let ok = false;
  try {
    field.focus({ preventScroll: true });
    field.select();
    field.setSelectionRange(0, text.length);
    ok = doc.execCommand('copy');
  } catch {
    ok = false;
  }
  field.remove();
  was?.focus?.({ preventScroll: true });
  return ok;
}

/** A layout box, in CSS px from the viewport's top left. */
export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Where the card stands on a short frame: its side, how far in from that edge, its top, and the width it has. */
export interface Spot {
  side: 'left' | 'right';
  x: number;
  top: number;
  room: number;
}

/** A frame this tall or less is short (CrazyGames' 907x510, 800x450, a phone on its side). */
export const SHORT_FRAME = 510;
const SPOT_GAP = 12;
/** The least height the card takes under the moment (its head, a few rows, its foot): with less it stands at the top,
 *  over the moment but still clear of the column. */
const SPOT_LEAST = 220;

/** On a short frame held sideways the card stands on the moment's side, under the place and the time, no wider than the
 *  gap to the results' column, which holds Ride, the results' one button: the card never covers it (a mirrored run's
 *  column is on the left, and the card goes right). Null elsewhere (cardPlace). */
export function shortSpot(view: { w: number; h: number }, mo: Box | null, col: Box | null): Spot | null {
  if (view.h > SHORT_FRAME || view.w <= view.h) return null;
  return besideSpot(view, mo, col);
}

/** The card's place on the moment's side, clear of the column (shortSpot's, on any frame held sideways). Under the
 *  moment, its height what is left (fpscard.css), down to the least it keeps (CARD_LEAST); over it only where not even
 *  that is left. (Round 12, q5, qa's fault 4: at 844x390 a verdict's line left 171 px under the moment, under
 *  SPOT_LEAST, and the card stood over the place, the time and the verdict.) */
export function besideSpot(view: { w: number; h: number }, mo: Box | null, col: Box | null): Spot {
  const right = col !== null && col.left + col.right < view.w;
  const x = mo ? (right ? view.w - mo.right : mo.left) : SPOT_GAP;
  const top = mo ? mo.top : SPOT_GAP;
  const under = mo ? mo.bottom + SPOT_GAP : top;
  const room = (col ? (right ? view.w - x - col.right : col.left - x) : view.w - 2 * x) - SPOT_GAP;
  return { side: right ? 'right' : 'left', x: Math.round(x), top: Math.round(view.h - under - top >= CARD_LEAST ? under : top), room: Math.max(0, Math.floor(room)) };
}

/** Whether two boxes meet. */
function meets(a: Box, b: Box): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/** Where the card stands: `beside` the column (`spot`); in its `corner`, top right, its height kept to `maxH` where
 *  given; or, upright, in the `band` from `top` down, its height kept to `maxH`. */
export interface Place {
  kind: 'corner' | 'beside' | 'band';
  spot: Spot | null;
  top: number | null;
  maxH: number | null;
}

/** The least the card keeps of its height: its head and its foot (Copy and Close), its rows scrolled away. */
const CARD_LEAST = 120;

/**
 * Round 12 (the g1 lane, after the critics' recheck, n32): where the card stands, against Ride's own box (`ride`, the
 * results' one button), so it never covers it at any size. `corner` is the card's box as it stands in its corner,
 * measured. A short frame held sideways puts it beside the column (shortSpot). Taller and held sideways, it keeps its
 * corner, and where the corner shares Ride's columns its foot stays a gap above Ride (from run 2 the results' foot has
 * a second row of buttons, and Send it back a third, each lifting Ride about 52 px); with too little room there it goes
 * beside the column. Upright, the moment stands across the top and the column at the foot: the card stands in the band
 * between them, under the moment, down to a gap above Ride, or from the top over the moment where that band is short.
 *
 * Round 12 (q5, qa's fault 4): the card never stands over the moment (the place, the word, the time and the verdict)
 * where the least it keeps fits under it. A mirrored run's moment stands top right, in the card's corner, and the corner
 * was tried against Ride alone (1920x1080 and 1080x607 mirrored: "First down the mo..." cut); there the card goes beside
 * the column, under the moment. Under the moment, on a short frame or upright, it stands down to CARD_LEAST, its rows
 * scrolled (844x390: over the moment, the place and the verdict under it).
 */
export function cardPlace(view: { w: number; h: number }, corner: Box, mo: Box | null, col: Box | null, ride: Box | null): Place {
  const short = shortSpot(view, mo, col);
  if (short) return { kind: 'beside', spot: short, top: null, maxH: null };
  const limit = ride ? ride.top - SPOT_GAP : null;
  if (view.w <= view.h) {
    const foot = limit ?? view.h - SPOT_GAP;
    const under = mo ? mo.bottom + SPOT_GAP : corner.top;
    const top = foot - under >= CARD_LEAST ? under : corner.top;
    return { kind: 'band', spot: null, top: Math.round(top), maxH: Math.max(CARD_LEAST, Math.floor(foot - top)) };
  }
  if (mo !== null && meets(mo, corner)) return { kind: 'beside', spot: besideSpot(view, mo, col), top: null, maxH: null };
  const shares = ride !== null && ride.left < corner.right && ride.right > corner.left;
  if (!shares || limit === null) return { kind: 'corner', spot: null, top: null, maxH: null };
  const room = limit - corner.top;
  if (room >= SPOT_LEAST) return { kind: 'corner', spot: null, top: null, maxH: Math.floor(room) };
  return { kind: 'beside', spot: besideSpot(view, mo, col), top: null, maxH: null };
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

/** The results' moment (the place and the time), their column, and their one button, Ride, which the card never covers
 *  (cardPlace) and which takes focus as the card's keys close it (ui/sequence.ts). */
const MOMENT = '.gs9-mo';
const COLUMN = '.gs9-col';
const PRIMARY = '[data-fk="again"]';

function boxOf(sel: string): Box | null {
  const e = document.querySelector<HTMLElement>(sel);
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom } : null;
}

export class FpsCard {
  private readonly watch = new RunWatch();
  /** The corner readout's last frames (ms), a ring: plain numbers, written in place. */
  private readonly ring: number[] = new Array<number>(CORNER_FRAMES).fill(16.7);
  private ringN = 0;
  private ringAt = 0;
  private sinceDraw = 0;
  private lastAny = Number.NaN;
  private corner: HTMLElement | null = null;
  /** The corner readout stands aside on the results (it sat over Home and Details there; the card has the run's figures). */
  private cornerOff = false;
  /** A polite word for a screen reader as the card comes: made with the corner, long before, so its change is heard. */
  private said: HTMLElement | null = null;
  private card: HTMLElement | null = null;
  /** The run's tier, canvas, window and mountain, taken as it began (the tier may step at the results, before the card
   *  is drawn, and on Low the canvas's ratio follows the scaler's size). */
  private runTier: Tier = 'medium';
  private runLocked = false;
  private runCanvas = { w: 0, h: 0, ratio: 1 };
  private runView = { w: 0, h: 0, dpr: 1 };
  private runMountain: string | null = null;
  /** The last run's card, kept while the results can come back to it (the reel and the ride home both return to them):
   *  drawn again on their second frame unless the tester closed it. Forgotten as a run begins or the title comes. */
  private facts: CardFacts | null = null;
  private wanted = false;
  private resultsFrames = 0;
  /** What had focus as the card came (the results' own). */
  private before: HTMLElement | null = null;
  private readonly onResize = (): void => this.place();
  /** (Round 12, q5, qa's fault 5: Escape and Backspace close the card as the top surface wherever focus is. The card's
   *  own keys reached it only with focus inside it, and it takes none as it comes: on a mirrored run's results, focus
   *  on Ride or on the page, Backspace left it up. On the window's bubbling phase, after the page's own back (ui.ts,
   *  whose listener comes first): a sheet, a room or Details over the card closes first and takes the key; the card
   *  then stands under nothing.) */
  private readonly onKey = (e: KeyboardEvent): void => {
    if ((e.code !== 'Escape' && e.code !== 'Backspace') || e.repeat || e.defaultPrevented || !this.card) return;
    // (A field being typed in keeps Backspace, as ui.ts's back has it.)
    const t = e.target as HTMLInputElement | null;
    if (e.code === 'Backspace' && t && (t.isContentEditable || (t.tagName === 'INPUT' && t.type !== 'range' && t.type !== 'checkbox'))) return;
    e.preventDefault();
    this.close();
  };
  /** (A frame taken across a hidden tab is no frame of the run, nor of the corner's: framereport.ts RunWatch.gap.) */
  private readonly onVisibility = (): void => {
    this.watch.gap();
    this.lastAny = Number.NaN;
  };

  constructor(
    private readonly tiers: TierController,
    private readonly scaler: ResolutionScaler,
    private readonly renderer: () => CardRenderer,
    private readonly guess: Tier,
    private readonly forced: Tier | null,
    private readonly ride: (() => CardRide) | null = null,
  ) {
    document.addEventListener('visibilitychange', this.onVisibility);
  }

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
    if (this.corner && (kind === 'results') !== this.cornerOff) {
      this.cornerOff = kind === 'results';
      this.corner.hidden = this.cornerOff;
    }
    const w = this.watch.frame(now, kind, this.scaler.scale);
    this.resultsFrames = kind === 'results' ? this.resultsFrames + 1 : 0;
    if (w === 'began') this.begin();
    else if (w === 'due') {
      this.facts = this.factsOf(this.watch.report.summary());
      this.wanted = true;
      this.show();
    } else if (kind === 'results') {
      // (Back from the reel or the ride home: on the results' second frame, as the card first came.)
      if (this.resultsFrames === 2 && this.wanted && !this.card) this.show();
    } else {
      this.hide();
      if (phase === 'title' || phase === 'boot') this.facts = null;
    }
  }

  private begin(): void {
    this.runTier = this.tiers.tier;
    this.runLocked = this.tiers.locked;
    const r = this.renderer();
    this.runCanvas = { w: r.domElement.width, h: r.domElement.height, ratio: r.getPixelRatio() };
    this.runView = { w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio || 1 };
    this.runMountain = this.ride ? this.ride().mountain : null;
    this.facts = null;
    this.wanted = false;
    this.hide();
  }

  private factsOf(s: FrameSummary): CardFacts {
    const r = this.renderer();
    const end = this.ride ? this.ride() : null;
    return cardFacts(s, {
      tier: tierLine(this.runTier, this.runLocked, this.forced, this.guess),
      canvas: this.runCanvas,
      view: this.runView,
      ride: end && this.runMountain !== null ? { ...end, mountain: this.runMountain } : null,
      graphics: graphicsName(r.getContext()),
      ua: navigator.userAgent,
      build: buildName(),
    });
  }

  private drawCorner(): void {
    if (!this.corner) {
      this.corner = document.createElement('div');
      this.corner.className = 'gs-fps-corner';
      this.corner.setAttribute('aria-hidden', 'true');
      document.body.appendChild(this.corner);
      this.said = el('div', 'gs9-sr');
      this.said.setAttribute('aria-live', 'polite');
      document.body.appendChild(this.said);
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

  private show(): void {
    if (!this.facts) return;
    this.hide();
    const a = document.activeElement as HTMLElement | null;
    this.before = a && a !== document.body ? a : null;
    this.card = drawCard(this.facts, () => this.close());
    document.body.appendChild(this.card);
    this.place();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKey);
    if (this.said) this.said.textContent = tf('fps.arrived');
  }

  /** The card's place beside the results, clear of Ride (cardPlace): its corner measured first, as it stands there. */
  private place(): void {
    const c = this.card;
    if (!c) return;
    c.classList.remove('is-short', 'is-right', 'is-band', 'is-capped');
    const r = c.getBoundingClientRect();
    const p = cardPlace({ w: window.innerWidth, h: window.innerHeight }, { left: r.left, right: r.right, top: r.top, bottom: r.bottom }, boxOf(MOMENT), boxOf(COLUMN), boxOf(PRIMARY));
    c.classList.toggle('is-short', p.kind === 'beside');
    c.classList.toggle('is-right', p.spot?.side === 'right');
    c.classList.toggle('is-band', p.kind === 'band');
    c.classList.toggle('is-capped', p.maxH !== null);
    if (p.spot) {
      c.style.setProperty('--fps-top', `${p.spot.top}px`);
      c.style.setProperty('--fps-x', `${p.spot.x}px`);
      c.style.setProperty('--fps-room', `${p.spot.room}px`);
    }
    if (p.top !== null) c.style.setProperty('--fps-top', `${p.top}px`);
    if (p.maxH !== null) c.style.setProperty('--fps-max', `${p.maxH}px`);
  }

  /** The tester's close (Close, Escape or Backspace): the card stays shut until the next run's. Focus, if it was in the
   *  card, goes to the results' one button, else back where it was as the card came. */
  private close(): void {
    const a = document.activeElement as HTMLElement | null;
    const held = !a || a === document.body || (this.card?.contains(a) ?? false);
    this.wanted = false;
    this.hide();
    if (!held) return;
    const to = document.querySelector<HTMLElement>(PRIMARY) ?? (this.before?.isConnected ? this.before : null);
    to?.focus({ preventScroll: true });
  }

  private hide(): void {
    if (!this.card) return;
    this.card.remove();
    this.card = null;
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKey);
    if (this.said) this.said.textContent = '';
  }
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Where neither of Copy's ways copies, the card's words are selected, for the system's own copy: a long press on a
 *  phone, whose callout the card lets through (fpscard.css). */
function selectWords(from: HTMLElement, to: HTMLElement): void {
  const sel = getSelection();
  if (!sel) return;
  sel.removeAllRanges();
  const range = document.createRange();
  range.setStartBefore(from);
  range.setEndAfter(to);
  sel.addRange(range);
}

function drawCard(f: CardFacts, close: () => void): HTMLElement {
  const card = el('section', 'gs-fps-card');
  card.setAttribute('aria-label', tf('fps.aria'));
  const head = el('h2', 'gs-fps-head', tf('fps.head'));
  // (The rows scroll in a body of their own between the head and the foot, with the kit's scroll cue: fpscard.css.)
  const body = el('div', 'gs-fps-body');
  body.append(el('p', 'gs-fps-tier', f.tier));
  if (f.ride) body.append(el('p', 'gs-fps-ride', f.ride));
  body.append(el('p', 'gs-fps-frames', f.frames));

  const table = el('table', 'gs-fps-table');
  const thead = el('thead', '');
  const tbody = el('tbody', '');
  const cols = el('tr', '');
  cols.append(el('td', ''));
  for (const t of [tf('fps.col.median'), tf('fps.col.p95'), tf('fps.col.longest')]) {
    const th = el('th', '', t);
    th.scope = 'col';
    cols.append(th);
  }
  const row = (name: string, cls: string, cells: string[]): HTMLTableRowElement => {
    const tr = el('tr', cls);
    const th = el('th', '', name);
    th.scope = 'row';
    tr.append(th, ...cells.map((c) => el('td', '', c)));
    return tr;
  };
  thead.append(cols);
  tbody.append(row(tf('fps.row.frame'), '', f.frame), row(tf('fps.row.gpu'), f.noGpu ? 'is-none' : '', [...f.gpu, '']));
  table.append(thead, tbody);
  body.append(table);
  if (f.noGpu) body.append(el('p', 'gs-fps-note', tf('fps.noGpu')));

  const sizes = el('div', 'gs-fps-sizes');
  sizes.append(el('p', 'gs-fps-label', tf('fps.sizes')));
  const list = el('ul', 'gs-fps-sizerow');
  for (const z of f.sizes) {
    const li = el('li', z.part > 0 ? '' : 'is-none');
    const size = el('span', 'gs-fps-size', z.size);
    const bar = el('span', 'gs-fps-bar');
    bar.style.setProperty('--part', String(z.part));
    const share = el('span', 'gs-fps-share', z.share);
    // (Seen: the size over its bar and its share. Heard: the two in a sentence, "64% of frames at 100%", as copied.)
    for (const x of [size, bar, share]) x.setAttribute('aria-hidden', 'true');
    li.append(size, bar, share, el('span', 'gs9-sr', z.said));
    list.append(li);
  }
  sizes.append(list);
  body.append(sizes);

  const dl = el('dl', 'gs-fps-facts');
  for (const [k, v, name] of [
    [tf('fps.canvas'), f.canvas, false],
    [tf('fps.view'), f.view, false],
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
  body.append(dl);

  const foot = el('div', 'gs-fps-foot');
  const copy = el('button', 'gs9-b gs9-b-secondary', tf('fps.copy'));
  copy.type = 'button';
  const shut = el('button', 'gs9-b gs9-b-quiet', tf('fps.close'));
  shut.type = 'button';
  const said = el('span', 'gs9-sr');
  said.setAttribute('aria-live', 'polite');
  let back = 0;
  copy.addEventListener('click', () => {
    const done = (ok: boolean): void => {
      copy.textContent = ok ? tf('fps.copied') : tf('fps.copyFail');
      said.textContent = copy.textContent;
      if (!ok) selectWords(head, body);
      clearTimeout(back);
      back = window.setTimeout(() => (copy.textContent = tf('fps.copy')), 2000);
    };
    copyText(cardText(f), { clipboard: navigator.clipboard, command: (t) => commandCopy(t, card) }, done);
  });
  shut.addEventListener('click', close);
  foot.append(copy, shut, said);
  card.append(head, body, foot);
  // (The card is the top surface while it is up: Escape and Backspace close it, and nothing under it, ui.ts back(). The
  // pad's B does not reach it, a tester's tool: the pad's scope is the results' layer. Space and Enter on the card's
  // buttons are the buttons': on the results they would also run again, app.ts.)
  card.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' || e.code === 'Backspace') {
      e.stopPropagation();
      e.preventDefault();
      close();
    } else if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') e.stopPropagation();
  });
  return card;
}
