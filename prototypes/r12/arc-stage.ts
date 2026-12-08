// Round 12, R0 (the run's arc): one moment of a run, as the game drew it and as R0's proposals would draw it. Round 11's
// stage (prototypes/r11/stage.ts), with R0's changes (arc.ts) in place of the teaching map's. (stage.ts on R0's branch,
// renamed arc-stage.ts when merged, beside Q0's stage.ts; its sheet r12.css became arc.css.)
//
// (Round 11, teach0: one moment of a run, as the game drew it and as the teaching map would draw it.)
//
// A still (r11-teach-capture.js with `stills`) is a frame of the run frozen in place: the canvas alone (the UI hidden),
// the UI's own DOM as it stood, and the sim's state then. This page lays the game's own UI back over the canvas with
// the game's own style sheets, so "today" is the game as it was, and "map" is that same moment with the teaching map's
// changes on it (map.ts) and nothing else moved. The game never imports from here.
//   arc-stage.html?s=<still>               today, as the game drew it
//   arc-stage.html?s=<still>&v=r0            R0's proposals (arc.ts says what each does)
import '../../src/ui/tokens.css';
import '../../src/ui/style.css';
import '../../src/ui/phone.css';
import '../../src/ui/hint.css';
// (R0 draws the results too, which round 11's stage never did: the results' own sheets, in the order ui.ts loads them.)
import '../../src/ui/kit9.css';
import '../../src/ui/meta.css';
import '../../src/ui/screens.css';
import '../../src/ui/story.css';
import './arc.css';
import { applyArc, type Still } from './arc';

const q = new URLSearchParams(location.search);
const name = q.get('s') ?? '';

async function main(): Promise<void> {
  // (Plain paths from the page, never `new URL(..., import.meta.url)` with a template: Vite turns that into a glob of
  // every still, so a still written while a capture rode on the same server reloaded the game's page with it.)
  const res = await fetch(`./stills/${encodeURIComponent(name)}.json`);
  if (!res.ok) {
    document.body.textContent = `No still named ${name}`;
    return;
  }
  const st = (await res.json()) as Still;
  const de = document.documentElement;
  de.className = st.htmlCls ?? '';
  if (st.htmlStyle) de.setAttribute('style', st.htmlStyle);
  document.body.className = st.bodyCls ?? '';
  if (st.bodyStyle) document.body.setAttribute('style', st.bodyStyle);
  const bg = document.createElement('div');
  bg.className = 'r12-bg';
  bg.style.backgroundImage = `url("./stills/${encodeURIComponent(name)}.jpg")`;
  document.body.append(bg);
  const holder = document.createElement('div');
  holder.innerHTML = st.html;
  const ui = holder.firstElementChild as HTMLElement | null;
  if (!ui) return;
  ui.style.visibility = '';
  document.body.append(ui);
  // (The game's motion is mid-flight in a still: a line or card caught entering keeps the place it had, not its start.)
  for (const el of ui.querySelectorAll<HTMLElement>('*')) el.getAnimations?.().forEach((a) => a.finish());
  // (The first stills hid the UI by its visibility, and a part that sets its own, the place and the race pill, stayed
  // drawn in the canvas-only frame: those parts are left to the frame here, so nothing is drawn twice.)
  if (st.hidden !== 'opacity') {
    ui.style.visibility = 'hidden';
    const baked = Array.from(ui.querySelectorAll<HTMLElement>('*')).filter((el) => getComputedStyle(el).visibility === 'visible' && el.getClientRects().length > 0);
    ui.style.visibility = '';
    for (const el of baked) el.style.opacity = '0';
  }
  // (The card slot's widest, measured again at this page's size as the HUD does it, hud.ts roomForBand: a desk's still
  // laid out at 800 x 450 kept the desk's room in its inline style, and the card ran under the lantern.)
  const notices = ui.querySelector<HTMLElement>(':scope > .gs-notices');
  const tl = ui.querySelector<HTMLElement>('.gs-hud-tl');
  const tr = ui.querySelector<HTMLElement>('.gs-hud-tr');
  if (notices && tl && tr) {
    const top = notices.getBoundingClientRect().top;
    const mid = window.innerWidth / 2;
    const l = tl.getBoundingClientRect();
    const r = tr.getBoundingClientRect();
    let room = Infinity;
    if (r.width > 0 && r.bottom > top) room = Math.min(room, 2 * (r.left - mid) - 16);
    if (l.width > 0 && l.bottom > top) room = Math.min(room, 2 * (mid - l.right) - 16);
    if (Number.isFinite(room)) ui.style.setProperty('--band-room', `${Math.max(240, Math.floor(room))}px`);
    else ui.style.removeProperty('--band-room');
  }
  if (q.get('v') === 'r0') applyArc(ui, st, q);
  document.body.dataset.ready = '1';
}

void main();
