import { type TodayView, TRIES, todayAim } from '../game/today';
import { clock, gapSeconds } from '../game/standing';
import { sledById } from '../sim/sleds';
import { h, sr } from './dom';
import { nb } from './words';
import { mountainShort, sledName } from './deck/names';
import { ty } from './deck/today';
import './today.css';

// Today's Race on the title and the results (DECISIONS 520): one line, three tries, three times to beat, one button. The
// title draws it in place of a mountain's own words (title.ts), the results take its button and its row (sequence.ts).

const sledOf = (v: Pick<TodayView, 'sled'>): string => sledName(sledById(v.sled).key);
const hillOf = (v: Pick<TodayView, 'hill'>): string => mountainShort(v.hill);
/** "1.6 s", never less than a tenth. */
const gapOf = (s: number): string => nb(gapSeconds(Math.max(1, Math.round(s * 10))));

/** The one line under the hill's name. */
export function todayLine(v: TodayView): string {
  const sled = sledOf(v);
  if (v.left === 0) return ty('today.line.done', { n: v.hours });
  if (v.tries.length === 0 && v.before && v.before.of > 0) return ty('today.line.before', { beat: v.before.beat, of: v.before.of, sled });
  return ty('today.line', { sled, n: v.hours });
}

/** What the pill on a mountain's title says: a friend quicker than you there, a new hill to somebody who rode yesterday's, the tries
 *  left, when the next hill comes, or the day's hill. (It read the same all day, ridden or not; DECISIONS 534.) */
export function todayPill(v: TodayView): { text: string; aria: string; beaten: boolean } {
  const f = v.friend;
  if (f && v.best !== null && f.time < v.best && v.left > 0) {
    const gap = gapOf(v.best - f.time);
    return { text: ty('today.pill.beaten', { name: f.name, gap }), aria: ty('today.pill.beatenAria', { name: f.name, gap, hill: hillOf(v) }), beaten: true };
  }
  const text = v.left === 0 ? ty('today.pill.done', { n: v.hours }) : v.tries.length > 0 ? ty('today.pill.left', { n: v.left }) : v.before ? ty('today.pill.new', { hill: hillOf(v) }) : ty('today.pill', { hill: hillOf(v) });
  return { text, aria: ty('today.pill.aria', { text, hill: hillOf(v), sled: sledOf(v) }), beaten: false };
}

/** What the line on the veil says while the day's hill is built under it. */
export const todayVeil = (v: TodayView): string => ty('today.veil', { sled: sledOf(v) });

export interface TodayGo {
  /** What the press does: the next try, the picture and the link, or with no finish to send, the mountains. */
  does: 'ride' | 'share' | 'home';
  verb: string;
  why: string;
  aria: string;
}

/** A gap wider than this (s) is said as the time to reach: "129.8 s to the top half" is nobody's next try. */
const FAR_S = 30;

/** The one button: the next try and what it is for, then Share. `again`: it follows a run that used no try. */
export function todayGo(v: TodayView, again = false): TodayGo {
  const go = (does: TodayGo['does'], verb: string, why: string): TodayGo => ({ does, verb, why, aria: ty('today.go.aria', { verb, why }) });
  if (v.left === 0) return v.best !== null ? go('share', ty('today.go.share'), ty('today.why.share')) : go('home', ty('today.go.home'), ty('today.why.home', { n: v.hours }));
  const verb = v.left >= TRIES ? ty(again ? 'today.go.again' : 'today.go.ride') : ty(v.left === 1 ? 'today.go.last' : 'today.go.second');
  const aim = todayAim(v);
  const why = !aim
    ? ty('today.why.first')
    : aim.kind === 'friend'
      ? aim.gap === null || aim.gap > FAR_S
        ? ty('today.why.friendTime', { name: aim.name, time: clock(aim.time) })
        : ty('today.why.friend', { gap: gapOf(aim.gap), name: aim.name })
      : aim.kind === 'half'
        ? aim.gap === null || aim.gap > FAR_S
          ? ty('today.why.halfTime', { time: clock(aim.time) })
          : ty('today.why.half', { gap: gapOf(aim.gap) })
        : ty('today.why.best', { time: clock(aim.time) });
  return go('ride', verb, why);
}

/** The three tries: what each came to, your best of them in gold, the next one outlined. */
export function todayTries(v: TodayView): HTMLElement {
  const list = h('ol', 'gs-td-tries');
  list.setAttribute('aria-label', ty('today.tries.aria'));
  const best = v.best === null ? -1 : v.tries.indexOf(v.best);
  for (let i = 0; i < TRIES; i++) {
    const t = v.tries[i];
    const next = i === v.tries.length;
    const done = t !== undefined;
    const fig = done ? (t > 0 ? clock(t) : ty('today.try.none')) : next ? ty('today.try.ready') : '';
    const val = h('span', `gs-td-try-v${done && t > 0 ? ' gs9-num' : ''}`, fig);
    if (i === best) val.setAttribute('aria-label', ty('today.try.bestAria', { time: fig }));
    list.append(h('li', `gs-td-try${i === best ? ' is-best' : ''}${next ? ' is-next' : ''}${done || next ? '' : ' is-later'}`, h('span', 'gs-td-try-k', ty(`today.try.${(i + 1) as 1 | 2 | 3}`)), val, done || next ? null : sr(ty('today.try.later'))));
  }
  return list;
}

/** The times beside the button, quickest first: a friend's, yours, and where the quicker half of the ghosts starts. */
export function todayRows(v: TodayView): HTMLElement | null {
  const rows: Array<{ cls: string; name: string; own: boolean; what: string; time: number }> = [];
  if (v.friend) rows.push({ cls: 'is-friend', name: v.friend.name, own: true, what: ty('today.row.friend'), time: v.friend.time });
  if (v.best !== null) rows.push({ cls: 'is-you', name: ty('today.row.you'), own: false, what: ty('today.row.youWhat'), time: v.best });
  if (v.half !== null) rows.push({ cls: 'is-half', name: ty('today.row.half'), own: false, what: ty('today.row.halfWhat', { n: v.of }), time: v.half });
  if (!rows.length) return null;
  rows.sort((a, b) => a.time - b.time);
  const list = h('ul', 'gs-td-rows');
  list.setAttribute('aria-label', ty('today.rows.aria'));
  for (const r of rows) {
    const name = h('span', 'gs-td-row-n', r.name);
    if (r.own) name.setAttribute('translate', 'no');
    list.append(h('li', `gs-td-row ${r.cls}`, name, h('span', 'gs-td-row-w', r.what), h('span', 'gs-td-row-t gs9-num', clock(r.time))));
  }
  return list;
}

/** The results' row under the gap: your best today, and the tries left for it. */
export const todayLeft = (v: TodayView): string => (v.best === null ? ty('today.leftNone', { n: v.left }) : ty('today.left', { time: clock(v.best), n: v.left }));

/** After the third try: the picture a friend gets, your best, and how many of the day's ghosts it beats. */
export function todayCard(v: TodayView, url: string | null, save: HTMLElement | null): HTMLElement {
  const art = h('div', 'gs-td-pic');
  setTodayPicture(art, url, v);
  return h('div', 'gs9-card gs-td-card', art, h('div', 'gs-td-card-t', h('p', 'gs-td-card-k', ty('today.card.best')), h('p', 'gs-td-card-v gs9-num', clock(v.best ?? 0)), v.beat > 0 ? h('p', 'gs9-got-l', ty('today.card.beat', { beat: v.beat, of: v.of })) : null, save));
}

/** Puts the picture in its frame once it is drawn. */
export function setTodayPicture(art: Element, url: string | null, v: TodayView): void {
  if (!url) return;
  const img = new Image(900, 1200);
  img.src = url;
  img.alt = ty('today.pic.alt', { time: clock(v.best ?? 0), hill: hillOf(v) });
  img.decoding = 'async';
  art.replaceChildren(img);
}
