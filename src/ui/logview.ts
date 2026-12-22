import { clearLog, type LogEntry, type LogSession, type LogStorage, readLog, sumOf } from '../game/sessionlog';
import { mountainName } from './deck/names';
import { LOG, tg } from './deck/log';
import { h } from './dom';
import { metres } from './fmt';
import { clock } from '../game/standing';
import './tokens.css';
import './logview.css';

// `?log`: the session log as a page of its own, instead of the game (main.ts), for somebody who watched a stranger play
// and wants the seconds. The newest sitting first, each a line of what it came to and then what happened, with Copy for
// a note or a mail. The game is not started under it, so reading the log never adds to it.

/** A moment of the sitting, to the second: "1:07". */
const when = (s: number): string => clock(Math.floor(s)).slice(0, -2);

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Why a rider fell, in words; a cause this page has none for is left as the sim names it. */
function why(cause: string | undefined): string {
  const id = `log.why.${cause ?? ''}`;
  return id in LOG ? tg(id as 'log.why.tree') : (cause ?? '');
}

/** One entry as a line. */
export function entryLine(e: LogEntry): string {
  const m = metres(e.z ?? 0);
  const said = e.said === undefined ? '' : ` · ${tg('log.said', { n: e.said })}`;
  switch (e.k) {
    case 'ride':
      return tg('log.ride', { what: mountainName(e.what ?? ''), n: e.n ?? 0 });
    case 'fall':
      return tg('log.fall', { m, what: why(e.what) });
    case 'wreck':
      return tg('log.wreck', { m, what: why(e.what) }) + said;
    case 'line':
      return tg('log.line', { time: clock(e.s ?? 0), n: e.n ?? 0, of: e.of ?? 0 }) + said;
    case 'pause':
      return tg('log.pause', { m });
    case 'resume':
      return tg('log.resume');
    case 'restart':
      return tg('log.restart', { m }) + said;
    case 'quit':
      return tg('log.quit', { m }) + said;
    case 'hide':
      return e.z === undefined ? tg('log.hide') : tg('log.hideRun', { m });
    case 'show':
      return tg('log.show');
    case 'open':
      return tg('log.open', { what: e.what ?? '' });
  }
}

/** What a sitting came to: how it was held, how long, and where it ended. */
export function headLines(s: LogSession): { when: string; how: string; came: string; left: string } {
  const c = sumOf(s);
  return {
    when: DAY.format(new Date(s.at)),
    how: [tg(s.touch ? 'log.touch' : 'log.desk', { w: String(s.w), h: String(s.h) }), s.runs === 0 ? tg('log.new') : tg('log.back', { n: s.runs })].join(' · '),
    came: [tg('log.lasted', { time: when(c.seconds) }), tg('log.rides', { n: c.rides }), tg('log.lines', { n: c.lines }), tg('log.falls', { n: c.falls })].join(' · '),
    left: c.left.run ? tg('log.leftRun', { m: metres(c.left.z) }) : tg('log.leftMenu'),
  };
}

/** The whole log as text, for the clipboard. */
export function logText(all: readonly LogSession[]): string {
  return [...all]
    .reverse()
    .map((s) => {
      const l = headLines(s);
      return [l.when, l.how, l.came, l.left, ...s.log.map((e) => `  ${when(e.t)}  ${entryLine(e)}`)].join('\n');
    })
    .join('\n\n');
}

/** Draws the page into `root`, over whatever the document showed while it loaded. */
export function openLog(root: HTMLElement, store: LogStorage | null): void {
  const draw = (): void => {
    const all = readLog(store);
    const copy = h('button', 'gs9-b gs9-b-secondary', tg('log.copy'));
    const clear = h('button', 'gs9-b gs9-b-quiet', tg('log.clear'));
    const play = h('a', 'gs9-b gs9-b-primary', tg('log.play'));
    const url = new URL(location.href);
    url.searchParams.delete('log');
    play.href = url.href;
    copy.type = 'button';
    clear.type = 'button';
    // (Each answers its press by changing its own words, which a screen reader is told.)
    copy.setAttribute('aria-live', 'polite');
    clear.setAttribute('aria-live', 'polite');
    copy.addEventListener('click', () => {
      const done = (ok: boolean): void => {
        copy.textContent = tg(ok ? 'log.copied' : 'log.copyFail');
      };
      // (Refused or missing, as on a page that is not secure: the list itself can be selected.)
      if (!navigator.clipboard) return done(false);
      void navigator.clipboard.writeText(logText(all)).then(
        () => done(true),
        () => done(false),
      );
    });
    // (Two presses: what is cleared cannot be brought back.)
    let sure = false;
    clear.addEventListener('click', () => {
      if (!sure) {
        sure = true;
        clear.textContent = tg('log.clearSure');
        return;
      }
      clearLog(store);
      draw();
    });
    const list = h('div', 'gs-log-list');
    for (const s of [...all].reverse()) {
      const l = headLines(s);
      const rows = h('ol', 'gs-log-rows');
      for (const e of s.log) rows.append(h('li', e.k === 'fall' || e.k === 'wreck' ? 'is-fall' : e.k === 'line' ? 'is-line' : '', h('span', 'gs-log-t', when(e.t)), h('span', 'gs-log-v', entryLine(e))));
      list.append(h('section', 'gs9-card', h('h2', '', l.when), h('p', 'gs-log-dim', l.how), h('p', '', l.came), h('p', 'gs-log-left', l.left), rows));
    }
    const page = h(
      'main',
      'gs-log',
      h('header', '', h('h1', '', tg('log.title')), h('p', 'gs-log-dim', tg('log.kept')), h('div', 'gs-log-acts', play, all.length > 0 ? copy : null, all.length > 0 ? clear : null)),
      all.length > 0 ? list : h('p', '', tg('log.empty')),
    );
    root.replaceChildren(page);
  };
  draw();
}
