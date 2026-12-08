// Round 12, R0 (the run's arc): what R0 proposes, drawn over a still of the game as it was. Three moments, one goal:
//   the start      one goal card in the card slot (notices.ts's own card, the race card's shape), its rider or target
//                  named, its time in amber;
//   the finish     the finish card's line says the goal paid off or missed, or, within 0.5 s of a rider, by how much;
//   the results    the moment's fact pays the goal off; the points line gives way to the verdict, one line in its place
//                  (the time against your best, and the stage with the most to find). Round 1 of the blind pairs also
//                  drew a row of the stages and a line to try: three critics in three preferred today's results, so the
//                  row went to Details and the line to try joined the verdict's (notes/r12-r0.md).
// Every word comes from the still's `r0` (scripts/playtest/r12-r0-stills.mjs writes it from the run's own figures, one
// source each). Nothing here is in the game, and the game never imports from here.

/** A run of words, or words in a colour role (ART.md 1): a rider mint, a grudge rose, your best gold-white, a time amber. */
export type Seg = string | { t: string; c: 'ghost' | 'grudge' | 'best' | 'time' | 'gift' };

export interface ArcStart {
  kind: 'start';
  /** The rider's kind, for the card's hairline. */
  who: 'ghost' | 'grudge' | 'you' | 'gift';
  title: Seg[];
  line: Seg[];
}

export interface ArcFinish {
  kind: 'finish';
  line: Seg[];
  /** Within 0.5 s of a rider: the close beat's words. */
  close?: boolean;
}

export interface ArcStage {
  /** The stage's number on this mountain, from 1. */
  n: number;
  name: string;
  /** Seconds against your best on this stage alone (minus is quicker), null with no best to hold it to. */
  d: number | null;
}

export interface ArcResults {
  kind: 'results';
  /** The fact, paying the goal off; null keeps today's. */
  fact: Seg[] | null;
  factTone?: 'best' | 'plain';
  /** The verdict, in the points line's place; null or empty draws none (a first ride has nothing to set it against). */
  verdict: Seg[] | null;
  stages: ArcStage[];
  /** The stage the row marks (lost most, or gained least), by its number. */
  mark: number | null;
  tryLine: Seg[] | null;
  /** The primary button's reason, when it rides this mountain again: the stage with the most to find. */
  button?: Seg[] | null;
}

export interface Still {
  /** How the canvas-only frame hid the UI: by its opacity (every part), or (the first stills) its visibility. */
  hidden?: string;
  html: string;
  htmlCls?: string;
  htmlStyle?: string | null;
  bodyCls?: string;
  bodyStyle?: string | null;
  vw: number;
  vh: number;
  r0?: ArcStart | ArcFinish | ArcResults;
}

const h = (tag: string, cls: string, ...kids: Array<Node | string | null>): HTMLElement => {
  const el = document.createElement(tag);
  el.className = cls;
  for (const k of kids) if (k !== null) el.append(k);
  return el;
};

const ROLE: Record<string, string> = { ghost: 'r12-c-ghost', grudge: 'r12-c-grudge', best: 'r12-c-best', time: 'r12-c-time gs-num', gift: 'r12-c-gift' };

function segs(list: Seg[]): Node[] {
  return list.map((s) => {
    if (typeof s === 'string') return document.createTextNode(s);
    const el = h('span', ROLE[s.c] ?? '', s.t);
    // (A rider's handle and a mountain's name are never machine-translated, as in the game.)
    if (s.c === 'ghost' || s.c === 'grudge' || s.c === 'gift') el.setAttribute('translate', 'no');
    return el;
  });
}

const text = (list: Seg[]): string => list.map((s) => (typeof s === 'string' ? s : s.t)).join('');

/** The goal card, in the card slot, in the place a race card takes (it replaces what the slot held then). */
function start(ui: HTMLElement, a: ArcStart): void {
  const stage = ui.querySelector<HTMLElement>('.gs-notices .gs-stage');
  if (!stage) return;
  stage.replaceChildren();
  const kind = a.who === 'gift' ? 'r12-goal-gift' : `k-${a.who}`;
  const card = h('div', `gs-card is-s gs-racecard ${kind} r12-goal`, h('span', 'gs-card-t', ...segs(a.title)), h('span', 'gs-card-l', ...segs(a.line)));
  card.setAttribute('aria-hidden', 'true');
  stage.append(card, h('span', 'gs-sr', `${text(a.title)}. ${text(a.line)}`));
  // (As the game's notices do for any card in the slot, notices.ts setBand and its observer: the race pill fades under
  // it, and the combo and the callout line step down by the card's extra height.)
  const host = stage.closest('.gs-notices')?.parentElement ?? ui;
  host.classList.add('gs-band-on');
  host.style.setProperty('--band-h', `${Math.round(stage.getBoundingClientRect().height)}px`);
}

/** The finish card's line. */
function finish(ui: HTMLElement, a: ArcFinish): void {
  const done = ui.querySelector<HTMLElement>('.gs-card.gs-done');
  if (!done) return;
  done.classList.add('r12-done', `r12-cols-${done.children.length}`);
  if (a.close) done.classList.add('is-close');
  done.append(h('span', 'gs-card-l r12-done-l', ...segs(a.line)));
}

/** The results' moment: the fact pays the goal off, the verdict takes the points line's place, then the stages. */
function results(ui: HTMLElement, a: ArcResults): void {
  const mo = ui.querySelector<HTMLElement>('.gs9-mo');
  if (!mo) return;
  if (a.fact) {
    const t = mo.querySelector<HTMLElement>('.gs9-mo-fact-t');
    if (t) t.replaceChildren(...segs(a.fact));
    const f = mo.querySelector<HTMLElement>('.gs9-mo-fact');
    f?.classList.toggle('is-best', a.factTone === 'best');
  }
  mo.querySelector('.gs9-mo-pts')?.remove();
  if (a.verdict && a.verdict.length > 0) mo.append(h('p', 'r12-verdict', ...segs(a.verdict)));
  if (a.stages.length > 0 && a.stages.some((s) => s.d !== null)) {
    const row = h('ol', 'r12-stages');
    row.setAttribute('aria-label', 'Each stage against your best');
    for (const s of a.stages) {
      const d = s.d === null ? '' : `${s.d > 0 ? '+' : s.d < 0 ? '−' : ''}${Math.abs(s.d).toFixed(1)}`;
      // (The stage's number on the chip, its name for a reader: the run's stage cards said the names.)
      const li = h('li', `r12-st${s.n === a.mark ? ' is-mark' : ''}${s.d !== null && s.d < 0 ? ' is-gain' : ''}`, h('span', 'r12-st-n gs-num', String(s.n)), h('span', 'gs-sr', `${s.name}: `), h('span', 'r12-st-d gs-num', d));
      row.append(li);
    }
    mo.append(row);
  }
  if (a.tryLine) mo.append(h('p', 'r12-try', ...segs(a.tryLine)));
  if (a.button) {
    const why = ui.querySelector<HTMLElement>('.gs9-go .gs9-go-why');
    // (In the button's own ink: amber on its vermillion fails contrast.)
    if (why) why.textContent = text(a.button);
  }
}

export function applyArc(ui: HTMLElement, st: Still, _q: URLSearchParams): void {
  const a = st.r0;
  if (!a) return;
  // (Points step down from the headline, notes/r12-r0.md "Points' job": the HUD's running total goes, and at the line
  // the points callout gives way to the finish card's line. The combo stays: it fills the lantern.)
  ui.querySelector<HTMLElement>('.gs-score')?.classList.add('r12-quiet');
  if (a.kind === 'finish') ui.querySelector<HTMLElement>('.gs-callouts')?.classList.add('r12-quiet');
  if (a.kind === 'start') start(ui, a);
  else if (a.kind === 'finish') finish(ui, a);
  else results(ui, a);
}
