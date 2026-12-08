// Round 12, R0 (the run's arc): one moment of a run, as the game drew it and as R0's proposals would draw it. Round 11's
// stage (prototypes/r11/stage.ts), with R0's changes (arc.ts) in place of the teaching map's.
//
// (Round 11, teach0: one moment of a run, as the game drew it and as the teaching map would draw it.)
//
// A still (r11-teach-capture.js with `stills`) is a frame of the run frozen in place: the canvas alone (the UI hidden),
// the UI's own DOM as it stood, and the sim's state then. This page lays the game's own UI back over the canvas with
// the game's own style sheets, so "today" is the game as it was, and "map" is that same moment with the teaching map's
// changes on it (map.ts) and nothing else moved. The game never imports from here.
//   stage.html?s=<still>                   today, as the game drew it
//   stage.html?s=<still>&v=r0                R0's proposals (arc.ts says what each does)
import '../../src/ui/tokens.css';
import '../../src/ui/style.css';
import '../../src/ui/phone.css';
import '../../src/ui/hint.css';
import './r12.css';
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
  if (q.get('v') === 'r0') applyArc(ui, st, q);
  document.body.dataset.ready = '1';
}

void main();
