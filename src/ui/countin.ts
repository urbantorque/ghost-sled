import { figures } from './figures';
import { h } from './dom';
import { play, reduced, EASE_OUT } from './motion';
import './today.css';

// Three, two, one over the start line, for a race a friend's link opened (DECISIONS 520): the figure, and one line that
// says who to beat. Nothing else stands on screen.

/** How long "Go" stays (ms). */
const GO_MS = 620;

export class CountIn {
  private readonly el: HTMLElement;
  private readonly n: HTMLElement;
  private readonly line: HTMLElement;
  private off = 0;

  constructor(private readonly parent: HTMLElement) {
    this.n = h('p', 'gs-count-n gs9-num');
    this.line = h('p', 'gs-count-l');
    this.line.setAttribute('translate', 'no');
    this.el = h('div', 'gs-count', this.line, this.n);
    this.el.setAttribute('role', 'status');
    this.el.hidden = true;
    parent.append(this.el);
  }

  /** The figure (a word on the last beat), with the line kept from the first one. */
  show(figure: string, line: string | null, last: boolean): void {
    window.clearTimeout(this.off);
    if (line !== null) this.line.textContent = line;
    this.line.hidden = !this.line.textContent;
    this.n.textContent = figure;
    this.el.hidden = false;
    this.parent.classList.toggle('is-count', !last);
    figures.hold = !last;
    if (!reduced()) play(this.n, [{ transform: 'scale(1.25)', opacity: 0.2 }, { transform: 'scale(1)', opacity: 1 }], { duration: 220, easing: EASE_OUT });
    if (last) this.off = window.setTimeout(() => this.hide(), GO_MS);
  }

  hide(): void {
    window.clearTimeout(this.off);
    this.parent.classList.remove('is-count');
    figures.hold = false;
    this.el.hidden = true;
    this.line.textContent = '';
  }
}
