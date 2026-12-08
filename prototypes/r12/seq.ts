// Round 12, the q0 lane: a run's first 30 s as stills, one at a time, today's words or the order's (stage.html), for
// the owner to step through. Arrow keys step; T and O choose the side; the frames are the capture's own.
//   seq.html?set=keys&run=1
import './r12.css';

interface Row {
  tag: string;
  run: number;
  t: number;
  vw?: number;
  vh?: number;
}

const q = new URLSearchParams(location.search);
const set = q.get('set') ?? 'keys';
const run = Number(q.get('run') ?? '1');

async function main(): Promise<void> {
  const res = await fetch(`./stills/index-${encodeURIComponent(set)}.json`);
  const rows = res.ok ? ((await res.json()) as Row[]).filter((r) => r.run === run) : [];
  const root = document.createElement('main');
  root.className = 'r12-seq';
  // The stage is drawn at the still's own size (its words were laid out there) and scaled whole to fit, never stretched.
  const view = document.createElement('div');
  view.className = 'r12-seq-view';
  const frame = document.createElement('iframe');
  frame.title = `${set === 'touch' ? 'Touch' : 'Keys'}, run ${run}: the moment`;
  view.append(frame);
  const bar = document.createElement('div');
  bar.className = 'r12-seq-bar';
  const prev = document.createElement('button');
  prev.textContent = 'Back';
  const next = document.createElement('button');
  next.textContent = 'Next';
  const today = document.createElement('button');
  today.textContent = 'Today';
  const order = document.createElement('button');
  order.textContent = 'The order';
  const out = document.createElement('output');
  out.setAttribute('aria-live', 'polite');
  bar.append(prev, next, today, order, out);
  root.append(view, bar);
  document.body.append(root);
  if (!rows.length) {
    out.textContent = `No stills for ${set}, run ${run}`;
    return;
  }
  let i = 0;
  let side: 'today' | 'order' = 'today';
  const fit = (): void => {
    const r = rows[i];
    const w = r.vw ?? (set === 'touch' ? 800 : 907);
    const hh = r.vh ?? (set === 'touch' ? 450 : 510);
    const k = Math.min(view.clientWidth / w, view.clientHeight / hh);
    frame.style.width = `${w}px`;
    frame.style.height = `${hh}px`;
    frame.style.transform = `translate(${(view.clientWidth - w * k) / 2}px, ${(view.clientHeight - hh * k) / 2}px) scale(${k})`;
  };
  new ResizeObserver(fit).observe(view);
  const show = (): void => {
    const r = rows[i];
    fit();
    frame.src = `./stage.html?s=${encodeURIComponent(r.tag)}${side === 'order' ? '&v=order' : ''}`;
    today.setAttribute('aria-pressed', String(side === 'today'));
    order.setAttribute('aria-pressed', String(side === 'order'));
    prev.disabled = i === 0;
    next.disabled = i === rows.length - 1;
    out.textContent = `Run ${run}, ${r.t.toFixed(1)} s (${i + 1} of ${rows.length})`;
  };
  prev.onclick = () => {
    i = Math.max(0, i - 1);
    show();
  };
  next.onclick = () => {
    i = Math.min(rows.length - 1, i + 1);
    show();
  };
  today.onclick = () => {
    side = 'today';
    show();
  };
  order.onclick = () => {
    side = 'order';
    show();
  };
  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight') next.click();
    else if (e.key === 'ArrowLeft') prev.click();
    else if (e.key === 't' || e.key === 'T') today.click();
    else if (e.key === 'o' || e.key === 'O') order.click();
  });
  show();
}

void main();
