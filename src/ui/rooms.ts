import type { DailyBoard, MountainCard, TitleDoor, TitleModel, UIHandlers } from './contract';
import { clock } from '../game/standing';
import { DIVISIONS, LEAGUE_MOVE, LEAGUE_SIZE } from '../game/league';
import { LEGS } from '../game/modes';
import { type Reach, xpNamed } from '../game/reached';
import { SETS, SET_SHARES } from '../game/garage';
import { STAR_GIFTS } from '../game/mastery';
import { mountainBiome, riderBust } from './art';
import { poster } from './posters';
import { barShare } from './almanac';
import { h, sr, type Ctx } from './dom';
import { fmt, NBSP, progFigures } from './fmt';
import { b9, ico9, medalDisc, openSheet, ordinal9, sheetFrame } from './kit9';
import type { IconName } from './icons';
import { lockWords, medalDots, medalWords, pickerOrder, placeWords, reachIn } from './title';
import { curly } from './words';
import { prizesWords } from './deck/books';
import { tr } from './deck/rooms';
import { twelveBio } from './deck/twelve';
import './rooms.css';

// Round 9 (U1): the title's two rooms, loaded on demand (title.ts imports this module when a door is opened, so none of
// it is in the first download). Each is a sheet from the logo's side (the bottom on a phone) with its blocks, each block
// its words and its one action.
//   Daily (and Cup): your days in a row and their seven days; today's Daily (Choose) and its board of real riders, where
//     a build has one; this week's Cup (Choose) and your place in its league, with the league's table; the week's Trial once open
//     (Choose). Everything that changes by the day or the week, so "come back tomorrow" has one place.
//   Progress: your level and what the next one gives (level rewards); The Twelve (all twelve, a race's home a press
//     away); the Long Night once open; the album; the medals (each mountain's, your place there and its stars, the
//     Cup's and the Trial's); today's three goals and the extra one, and the missions. Everything that is a long count of what you have done.
// Choose picks that run and closes the room; Ride then says what it rides. Nothing loading is shown: a block whose field
// is not in yet says what it is and offers nothing. A view pushed in a room (the league's table, all twelve, the
// medals) is a sheet over it, and Back, Escape, Backspace and the pad's B close the top one.
// Round 10 (W1 to W3): every word from the deck (deck/rooms.ts), and a block whose system the player has not reached
// yet (game/reached.ts) waits: the Cup and the league from run 15, the album from 12, the Long Night from 18, the place
// on each mountain from 11 and its stars from 13. What the save holds keeps working meanwhile.

export interface RoomOpts {
  ctx: Ctx;
  hd: UIHandlers;
  /** Where the room is drawn (the title's section) and the door that opened it. */
  parent: HTMLElement;
  from: HTMLElement;
  /** Round 12, q4: whether the room gives focus back to its door on close (kit9.ts sheetGivesBack, read as it was
   *  pressed); false, the title gives its own default (title.ts). A view pushed in the room always gives it back. */
  give?: boolean;
  /** The title's screen under it, inert while it is open. */
  behind: HTMLElement[];
  /** The door's one line of what is new, once. */
  intro: string | null;
  /** The veil to another place (title.ts travel). */
  travel(id: string, name: string, go: () => void, line?: string): void;
  onClose(): void;
}

export interface Room {
  el: HTMLElement;
  close(): void;
  update(m: TitleModel): void;
}

const MEDAL = ['', tr('rooms.medal.1'), tr('rooms.medal.2'), tr('rooms.medal.3')] as const;

/** A medal's disc and its word as one unit that never breaks between them ("● Silver"; round 9, the polish lane: the
 *  family critic found the disc ending one line and "Silver this week." starting the next). The words after it come
 *  from the deck's entry, cut where the medal goes. */
const medalLine = (medal: number, entry: string): HTMLElement => {
  // (The medal's word as the entry has it: "Silver this week" opens a line, "You won silver" sits in one.)
  const word = entry.includes(MEDAL[medal]) ? MEDAL[medal] : MEDAL[medal].toLowerCase();
  const at = entry.indexOf(word);
  const rest = at >= 0 ? entry.slice(at + word.length) : ` ${entry}`;
  return h('span', '', at > 0 ? entry.slice(0, at) : null, h('span', 'gs9-nw', medalDisc(medal), tr('rooms.medal.word', { word })), rest);
};

export function openRoom(door: TitleDoor, m: TitleModel, o: RoomOpts): Room {
  const d = door === 'progress' ? 'progress' : 'events';
  let close = (): void => {};
  /** Views pushed in this room, closed with it. */
  const pushed: Array<() => void> = [];
  const title = d === 'progress' ? tr('rooms.title.progress') : reachIn(m).cup ? tr('rooms.title.events') : tr('rooms.title.daily');
  const f = sheetFrame(o.ctx, { cls: `gs9-room is-${d}`, title, close: tr('rooms.close'), closeIcon: 'close', fk: 'close-room', onClose: () => close() });
  const fill = (mm: TitleModel): void => {
    f.body.replaceChildren();
    if (o.intro) {
      const i = o.intro.indexOf(':');
      f.body.append(h('p', 'gs9-intro', i > 0 ? h('b', '', o.intro.slice(0, i + 1)) : null, i > 0 ? o.intro.slice(i + 1) : o.intro));
    }
    const ctx: Fill = { m: mm, r: reachIn(mm), o, body: f.body, close: () => close(), push: (title, build, fromEl) => pushView(title, build, fromEl) };
    if (d === 'events') eventsRoom(ctx);
    else progressRoom(ctx);
  };
  /** A view pushed over the room: its own sheet with Back. */
  const pushView = (title: string, build: (body: HTMLElement) => void, fromEl: HTMLElement): void => {
    let shut = (): void => {};
    const v = sheetFrame(o.ctx, { cls: `gs9-room is-view is-${d}`, title, close: tr('rooms.back'), closeIcon: 'back', fk: 'close-view', onClose: () => shut() });
    build(v.body);
    o.parent.append(v.el);
    // (Round 9, U4: a view with a row to look at first, the rider who rides next, opens with it in sight.)
    const at = v.body.querySelector<HTMLElement>('[data-next]');
    if (at) v.body.scrollTop = Math.max(0, at.getBoundingClientRect().top - v.body.getBoundingClientRect().top - v.body.clientHeight / 2);
    shut = openSheet(v.el, fromEl, [], () => {
      v.el.remove();
      const i = pushed.indexOf(shut);
      if (i >= 0) pushed.splice(i, 1);
    });
    pushed.push(shut);
  };
  fill(m);
  o.parent.append(f.el);
  close = openSheet(
    f.el,
    o.from,
    o.behind,
    () => {
      for (const p of [...pushed].reverse()) p();
      f.el.remove();
      o.onClose();
    },
    o.give ?? true,
  );
  return {
    el: f.el,
    close: () => {
      for (const p of [...pushed].reverse()) p();
      close();
    },
    update: (mm) => {
      const a = document.activeElement;
      const fk = a instanceof HTMLElement && f.body.contains(a) ? (a.dataset.fk ?? null) : null;
      const top = f.body.scrollTop;
      fill(mm);
      f.body.scrollTop = top;
      if (fk) f.body.querySelector<HTMLElement>(`[data-fk="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true });
    },
  };
}

interface Fill {
  m: TitleModel;
  /** What the room may name yet (game/reached.ts). */
  r: Reach;
  o: RoomOpts;
  body: HTMLElement;
  close(): void;
  push(title: string, build: (body: HTMLElement) => void, from: HTMLElement): void;
}

/** A block: its heading and line on the left, its one action on the right, and what it holds under them. */
function block(head: string, line: Node | string | null, action: HTMLElement | null, extra?: Node | null, cls = ''): HTMLElement {
  return h('div', `gs9-block${cls ? ` ${cls}` : ''}`, h('div', '', h('h3', 'gs9-block-h', head), line ? h('p', 'gs9-block-p', line) : null), action, extra ? h('div', 'gs9-block-x', extra) : null);
}

/** A list row: its words, and its figure with its word at the far end. */
function row(t: Array<Node | string | null>, v: Node | string | null, cls = ''): HTMLLIElement {
  return h('li', `gs9-row${cls ? ` ${cls}` : ''}`, h('span', 'gs9-row-t', ...t), v !== null ? h('span', 'gs9-row-v gs9-num', v) : null);
}

const check = (done: boolean): HTMLElement => h('span', 'gs9-check', done ? ico9('check') : null);

/** "a Light Storm", "an Avalanche". */
const aOr = (w: string): string => `${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w}`;

// ---------------------------------------------------------------- Daily (and Cup)

function eventsRoom(f: Fill): void {
  const { m, r, o, body } = f;
  const sp = m.spine ?? null;
  // Today's Daily (DECISIONS 504): the room opens on the mountain itself, its one line and its one button.
  const dm = m.daily;
  const dailyLine = dm.medal ? medalLine(dm.medal, dm.time && dm.time > 0 ? tr('rooms.daily.medalBest', { medal: MEDAL[dm.medal].toLowerCase(), time: clock(dm.time) }) : tr('rooms.daily.medal', { medal: MEDAL[dm.medal].toLowerCase() })) : tr('rooms.daily.line');
  body.append(poster({ look: dm.biome ?? 'alpine', head: tr('rooms.daily.head'), line: dailyLine, act: choose(f, 'daily'), cls: 'is-hero' }));
  if (dm.board) body.append(boardOf(dm.board));
  // Your days in a row: from the second day, as days in a row in the first ten runs; from run 11 your streak, its
  // seven days and its spare day (the word list's flame and ember).
  if (sp) {
    const fl = sp.flame;
    const n = fl.streak;
    const line = fl.litToday ? tr('rooms.days.ridden', { n: n + 1 }) : fl.atRisk ? tr('rooms.days.ride') : tr('rooms.days.start');
    if (r.streak) {
      const days = h('ol', 'gs9-days');
      days.setAttribute('aria-label', tr('rooms.streak.week'));
      for (const c of fl.calendar) {
        const state = c.day < fl.nextDay ? 'is-done' : c.day === fl.nextDay ? 'is-next' : '';
        const li = h('li', `gs9-day ${state}`, ico9('flame'), h('span', '', tr('rooms.streak.day', { n: c.day })));
        const aria = c.ember ? tr('rooms.streak.dayAriaSeven', { n: c.day, xp: c.xp, gifts: c.gifts }) : tr('rooms.streak.dayAria', { n: c.day, xp: c.xp });
        li.setAttribute('aria-label', state === 'is-done' ? tr('rooms.streak.dayDone', { aria }) : state === 'is-next' ? tr('rooms.streak.dayNext', { aria }) : aria);
        days.append(li);
      }
      body.append(block(n > 0 ? tr('rooms.streak.head', { n }) : tr('rooms.streak.none'), fl.ember ? tr('rooms.streak.spare') : line, null, days, 'is-flame'));
    } else if (n >= 2) body.append(block(tr('rooms.days.head', { n }), line, null, null, 'is-flame'));
  }
  // The week's Cup, from run 15, and its Trial, once Trials are open: two smaller posters side by side.
  const week = h('div', 'gs9-week');
  const cup = r.cup ? (m.cup ?? null) : null;
  if (cup) {
    const line = cup.medal ? medalLine(cup.medal, cup.best > 0 ? tr('rooms.cup.medalBest', { medal: MEDAL[cup.medal].toLowerCase(), time: clock(cup.best) }) : tr('rooms.cup.medal', { medal: MEDAL[cup.medal].toLowerCase() })) : cup.event ? tr('rooms.cup.moodEvent', { mood: cup.mood, event: aOr(cup.event) }) : tr('rooms.cup.mood', { mood: cup.mood });
    week.append(poster({ look: cup.biome ?? 'glacier', head: tr('rooms.cup.head'), line, act: choose(f, 'cup') }));
  }
  const t = r.trial ? (m.trial ?? null) : null;
  if (t) {
    const line = t.medal ? medalLine(t.medal, t.best ? tr('rooms.trial.heldBest', { medal: MEDAL[t.medal], best: t.best }) : tr('rooms.trial.held', { medal: MEDAL[t.medal] })) : `${t.name}. ${t.left}.`;
    week.append(poster({ look: mountainBiome(t.mountain) ?? 'volcanic', head: tr('rooms.trial.head'), line, act: choose(f, 'trial') }));
  }
  if (week.childElementCount) body.append(week);
  // Your place in the Cup's league, a press from its table.
  const lg = cup && r.league ? (sp?.league ?? null) : null;
  if (lg && lg.place) {
    const tb = b9(o.ctx, 'secondary', tr('rooms.league.button'), { icon: 'trophy', fk: 'league', aria: tr('rooms.league.buttonAria', { n: lg.division }), onClick: () => f.push(tr('rooms.league.view.title'), (b) => leagueTable(b, m), tb) });
    body.append(block(tr('rooms.league.view.title'), tr('rooms.league.place', { division: divisionWords(lg.division), place: ordinal9(lg.place), of: LEAGUE_SIZE }), tb));
  }
}

/** The day's fastest real riders (platform/online.ts), and yours among them. */
function boardOf(b: DailyBoard): HTMLElement {
  if (b.rows.length === 0) return h('p', 'gs9-block-p', tr('rooms.daily.boardNone'));
  const list = h('ol', 'gs9-list gs9-order');
  list.setAttribute('aria-label', tr('rooms.daily.boardAria'));
  b.rows.forEach((r, i) => {
    const n = h('span', r.you ? '' : 'gs9-who is-ghost', r.you ? tr('rooms.league.you') : r.name);
    const li = row([h('span', 'gs9-order-n gs9-num', String(i + 1)), n], clock(r.time), r.you ? 'is-you' : '');
    if (r.you) li.setAttribute('aria-current', 'true');
    list.append(li);
  });
  return h('div', '', h('p', 'gs9-block-p', b.of === 1 ? tr('rooms.daily.boardOne') : tr('rooms.daily.board', { of: b.of })), list);
}

/** A block's Choose: it picks that run and closes the room (Ride then says it), once its field is in. A run already
 *  picked says so. Until the field is in, nothing (nothing loading is shown). */
function choose(f: Fill, kind: 'daily' | 'cup' | 'trial'): HTMLElement | null {
  const { m, o } = f;
  const picked = m.selected === kind;
  if (picked) return h('span', 'gs9-tag', ico9('check'), tr('rooms.picked'));
  const ready = kind === 'daily' ? m.daily.ready : kind === 'cup' ? (m.cup?.ready ?? false) : (m.trial?.ready ?? false);
  if (!ready) return null;
  return b9(o.ctx, 'secondary', tr(`rooms.pick.${kind}`), {
    icon: 'play',
    fk: `choose-${kind}`,
    sound: 'confirm',
    aria: tr(`rooms.choose.${kind}`),
    onClick: () => {
      f.close();
      // (Ride says what it rides now, so it takes the focus: Space or A rides the run just chosen, where focus left on
      // the door would open the room again.)
      document.querySelector<HTMLElement>('.gs9-title [data-fk="ride"]')?.focus({ preventScroll: true });
      const t = m.trial;
      if (kind === 'daily') o.travel('daily', tr('rooms.travel.daily'), () => o.hd.onDaily());
      else if (kind === 'cup') o.travel('cup', tr('rooms.travel.cup'), () => o.hd.onCup?.());
      else if (t) o.travel(t.mountain, tr('rooms.travel.trial', { week: t.week }), () => o.hd.onTrial?.(true), t.name);
    },
  });
}

/** A division and where it stands: the bottom (a new rider's), the top, or its number. */
function divisionWords(division: number): string {
  return division === DIVISIONS ? tr('rooms.league.bottom') : division === 1 ? tr('rooms.league.top') : tr('rooms.league.division', { n: division, of: DIVISIONS });
}

/** Who moves at the week's turn, said only for the moves this division has (the top one has none above, the last none
 *  below). */
function leagueMoves(division: number): string {
  const up = division > 1;
  const down = division < DIVISIONS;
  return tr(up && down ? 'rooms.league.moves' : up ? 'rooms.league.up' : 'rooms.league.down', { n: LEAGUE_MOVE });
}

/** The league's table: the nineteen records of your division and you among them (records, never live players). */
function leagueTable(body: HTMLElement, m: TitleModel): void {
  const lg = m.spine?.league ?? null;
  if (!lg) return;
  body.append(h('p', 'gs9-block-p', tr('rooms.league.tableLine', { division: divisionWords(lg.division), moves: leagueMoves(lg.division), others: tr('rooms.league.others') })));
  const list = h('ol', 'gs9-list gs9-order');
  list.setAttribute('aria-label', tr('rooms.league.tableAria'));
  lg.rows.forEach((r, i) => {
    // (Round 9, U4: the others are the week's records, each a ghost's run: their names in the ghosts' mint.)
    const n = h('span', r.you ? '' : 'gs9-who is-ghost', r.you ? tr('rooms.league.you') : r.name);
    if (!r.you) n.setAttribute('translate', 'no');
    const li = row([h('span', 'gs9-order-n gs9-num', String(i + 1)), n], clock(r.time), `${r.you ? 'is-you' : ''}${(i === LEAGUE_MOVE - 1 && lg.division > 1) || (i === lg.rows.length - LEAGUE_MOVE - 1 && lg.division < DIVISIONS) ? ' is-line' : ''}`);
    if (r.you) li.setAttribute('aria-current', 'true');
    list.append(li);
  });
  body.append(list);
  const last = lg.last;
  if (last) {
    const w = last.place ? tr(last.moved < 0 ? 'rooms.league.lastUp' : last.moved > 0 ? 'rooms.league.lastDown' : 'rooms.league.last', { place: ordinal9(last.place), n: last.division }) : tr(last.moved > 0 ? 'rooms.league.lastNoneDown' : 'rooms.league.lastNone', { n: last.division });
    body.append(h('p', 'gs9-block-p', w));
  }
}

// ---------------------------------------------------------------- Progress

/** The one goal the room leads with (DECISIONS 504; five stacked systems stood here): the rider of The Twelve who races
 *  you next, over their mountain; before The Twelve are named, or while the next one's mountain is shut, the mountain to
 *  open; with nothing left to chase, the crown. */
function goalPoster(f: Fill): HTMLElement | null {
  const { m, r, o } = f;
  const tw = r.twelve ? (m.twelve ?? null) : null;
  const go = (id: string, name: string, here: boolean, aria: string): HTMLElement =>
    b9(o.ctx, 'secondary', tr('rooms.twelve.go'), {
      icon: 'arrowR',
      fk: 'goal-go',
      sound: 'confirm',
      aria,
      onClick: () => {
        f.close();
        document.querySelector<HTMLElement>('.gs9-title [data-fk="ride"]')?.focus({ preventScroll: true });
        if (!here || m.selected !== id) o.travel(id, name, () => o.hd.onSelectMountain(id));
      },
    });
  const nx = tw?.next ?? null;
  if (nx) {
    const face = h('span', 'gs9-poster-face');
    face.innerHTML = riderBust(nx.hat, nx.accent);
    face.setAttribute('aria-hidden', 'true');
    return poster({ look: mountainBiome(nx.mountainId) ?? 'alpine', head: tr('rooms.goal.beat', { name: nx.name }), line: nx.time ? tr('rooms.twelve.time', { time: nx.time, mountain: nx.mountain }) : nx.mountain, act: go(nx.mountainId, nx.mountain, nx.here, tr('rooms.twelve.goAria', { mountain: nx.mountain, name: nx.name })), extra: face, cls: 'is-hero' });
  }
  if (tw?.final) return poster({ look: mountainBiome(tw.final.mountainId) ?? 'lantern', head: tr('rooms.goal.last'), line: tr('rooms.twelve.final', { mountain: tw.final.mountain }), act: go(tw.final.mountainId, tw.final.mountain, tw.final.here, tr('rooms.goal.lastAria', { mountain: tw.final.mountain })), cls: 'is-hero' });
  const shut = pickerOrder(m.mountains).find((c) => c.locked);
  if (shut) return poster({ look: shut.biome, head: tr('rooms.goal.open', { mountain: shut.name }), line: curly(lockWords(shut, r)), act: null, cls: 'is-hero' });
  if (tw?.crowned) return poster({ look: 'lantern', head: tr('rooms.goal.crown'), line: tr('rooms.twelve.crowned'), act: null, cls: 'is-hero' });
  return null;
}

function progressRoom(f: Fill): void {
  const { m, r, o, body } = f;
  const sp = m.spine ?? null;
  const hero = goalPoster(f);
  if (hero) body.append(hero);
  // Your level (Rider Rank, shown from 1: page 0 is level 1) and what the next one gives.
  if (sp) {
    const b = sp.bar;
    const fill = h('span', 'gs9-bar-fill');
    fill.style.transform = `scaleX(${barShare(b).toFixed(4)})`;
    const bar = h('span', 'gs9-bar', fill);
    bar.setAttribute('aria-hidden', 'true');
    const prizes = b.next && b.next.length > 0 ? prizesWords(b.next, r) : null;
    // (Round 11, teach1: XP is said from run 11, game/reached.ts XP_RUN.)
    const named = xpNamed(r.run);
    const xp = fmt(b.need);
    const next = !b.next || b.next.length === 0 ? tr('rooms.level.done') : prizes ? tr(named ? 'rooms.level.next' : 'rooms.level.nextBare', { prizes, xp }) : tr(named ? 'rooms.level.nextLevel' : 'rooms.level.nextLevelBare', { n: b.page + 2, xp });
    const al = r.almanac ? b9(o.ctx, 'secondary', tr('rooms.level.rewards'), { icon: 'book', fk: 'almanac', onClick: () => o.hd.onOpenAlmanac?.() }) : null;
    body.append(block(tr('rooms.level.head', { n: b.page + 1 }), curly(next.replace(/(\d) XP/, `$1${NBSP}XP`)), al, bar));
  }
  // Every long count is a press away: its picture, its name and its figure, and nothing else.
  const tiles = h('div', 'gs9-tiles');
  const tile = (name: IconName, head: string, figure: string, fk: string, press: (el: HTMLElement) => void): void => {
    const t = b9(o.ctx, 'secondary', [ico9(name, 'gs9-tile-i'), h('span', 'gs9-tile-h', head), h('span', 'gs9-tile-n gs9-num', figure)], { fk, cls: 'gs9-tile', aria: tr('rooms.tileAria', { head, figure }), onClick: () => press(t) });
    tiles.append(t);
  };
  const goals = sp && r.contracts ? [...sp.contracts, ...(sp.form ? [sp.form] : [])] : [];
  const todo = goals.length + m.missions.length;
  if (todo > 0) tile('check', tr('rooms.goals.head'), tr('rooms.count', { n: goals.filter((c) => c.done).length + m.missions.filter((c) => c.done).length, of: todo }), 'goals', (el) => f.push(tr('rooms.goals.head'), (b) => goalList(b, m, f), el));
  const tw = r.twelve ? (m.twelve ?? null) : null;
  if (tw) tile('rider', tr('rooms.twelve.view'), tr('rooms.count', { n: tw.beaten, of: tw.of }), 'twelve', (el) => f.push(tr('rooms.twelve.view'), (b) => ladder(b, m, f), el));
  const golds = m.mountains.reduce((n, c) => n + (c.medals ? c.medals.stages.filter((x) => x >= 3).length + (c.medals.run >= 3 ? 1 : 0) : 0), 0);
  tile('trophy', tr('rooms.medals.head'), tr('rooms.count.golds', { n: golds, of: m.mountains.length * 4 }), 'medals', (el) => f.push(tr('rooms.medals.head'), (b) => medalWall(b, m, f), el));
  if (sp?.album && r.album) tile('sticker', tr('rooms.album.head'), tr('rooms.count', { n: sp.album.got, of: sp.album.of }), 'album', () => o.hd.onOpenAlbum?.());
  const ln = r.longNight ? (sp?.longNight ?? null) : null;
  if (ln)
    tile('lantern', tr('rooms.night.head'), ln.best ? tr('rooms.night.legsBest', { n: ln.best.legs }) : tr('rooms.night.ride'), 'night', () => {
      f.close();
      o.hd.onRideMode?.({ kind: 'night' });
    });
  body.append(tiles);
}

/** Today's goals, the extra one and the missions: one list of what there is to do, a press in. */
function goalList(body: HTMLElement, m: TitleModel, f: Fill): void {
  const { r } = f;
  const sp = m.spine ?? null;
  // Today's goals and the extra one (the word list's contracts and form contract), from run 3.
  if (sp && sp.contracts.length > 0 && r.contracts) {
    const list = h('ul', 'gs9-list');
    // (Round 11, teach1: a goal's XP is said from run 11, game/reached.ts XP_RUN; before it, only Done.)
    const pays = (xp: number): string => (xpNamed(r.run) ? tr('rooms.goals.xp', { xp }) : '');
    for (const c of sp.contracts) list.append(row([check(c.done), c.text], c.done ? tr('rooms.done') : pays(c.xp), c.done ? 'is-done' : ''));
    if (sp.form) list.append(row([check(sp.form.done), tr('rooms.goals.extra', { text: sp.form.text.charAt(0).toLowerCase() + sp.form.text.slice(1) })], sp.form.done ? tr('rooms.done') : pays(sp.form.xp), sp.form.done ? 'is-done' : ''));
    body.append(block(tr('rooms.goals.today'), null, null, list));
  }
  if (m.missions.length > 0) {
    const list = h('ul', 'gs9-list');
    for (const mv of m.missions) {
      const [v, t] = progFigures(Math.min(mv.progress, mv.target), mv.target, mv.dp);
      list.append(row([check(mv.done), mv.text], mv.done ? tr('rooms.done') : tr('rooms.missions.of', { v, t }), mv.done ? 'is-done' : ''));
    }
    body.append(block(tr('rooms.missions.head'), m.missions.some((x) => !x.done) ? tr('rooms.missions.one') : tr('rooms.missions.done'), null, list));
  }
}

/** The Long Night's legs in words, however many are open (round 9, U4: the night is every mountain in the order they
 *  open, then the same mirrored, so three new mountains make sixteen legs with no second pass here). */
export function nightLegs(legs: number): string {
  const half = LEGS.length / 2;
  if (legs <= half) return tr('rooms.night.legs', { n: legs });
  const more = legs - half;
  return tr('rooms.night.legsMirrored', { n: legs, more: more >= half ? tr('rooms.night.allMirrored') : more === 1 ? tr('rooms.night.firstMirrored') : tr('rooms.night.someMirrored', { n: more }) });
}

/** All twelve, gentlest first: each one's bust, home ground and time there, and who has fallen. The one that rides
 *  now is a press away: Go travels to their mountain and Ride becomes the race. */
function ladder(body: HTMLElement, m: TitleModel, f: Fill): void {
  const tw = m.twelve;
  if (!tw) return;
  body.append(h('p', 'gs9-block-p', tw.crowned ? tr('rooms.twelve.howCrowned') : tw.hook ? tr('rooms.twelve.howHook', { hook: curly(tw.hook) }) : tr('rooms.twelve.how')));
  const list = h('ol', 'gs9-list gs9-ladder');
  tw.rungs.forEach((rg, i) => {
    const bust = h('span', `gs9-bust is-${rg.state}`);
    bust.innerHTML = riderBust(rg.hat, rg.accent);
    bust.style.setProperty('--rider', rg.accent);
    const name = h('span', 'gs9-rung-n', rg.name);
    name.setAttribute('translate', 'no');
    name.style.setProperty('--rider', rg.accent);
    // (Their time on their home ground, said as theirs: a bare time beside a name read as anyone's.)
    const meta = h('span', 'gs9-rung-m', rg.time ? tr('rooms.twelve.time', { time: rg.time, mountain: rg.mountain }) : rg.mountain);
    meta.setAttribute('translate', 'no');
    let tag: HTMLElement | null = null;
    if (rg.state === 'beaten') tag = h('span', 'gs9-tag', ico9('check'), tr('rooms.twelve.beaten'));
    else if (rg.state === 'locked') tag = h('span', 'gs9-tag', ico9('lock'), tr('rooms.twelve.locked'));
    else if (rg.state === 'next' && tw.next) {
      const n = tw.next;
      tag = n.here
        ? h('span', 'gs9-tag', tr('rooms.twelve.now'))
        : b9(f.o.ctx, 'secondary', tr('rooms.twelve.go'), {
            icon: 'arrowR',
            fk: 'twelve-go',
            aria: tr('rooms.twelve.goAria', { mountain: n.mountain, name: n.name }),
            onClick: () => {
              f.close();
              f.o.travel(n.mountainId, n.mountain, () => f.o.hd.onSelectMountain(n.mountainId));
            },
          });
    }
    // (Round 9, U4: the one who rides next says their line; the rest their name, home and time, so the twelve read as
    // a ladder at a glance and not twelve paragraphs; a reader still hears each one's line.)
    const next = rg.state === 'next';
    const bio = twelveBio(rg.key, rg.bio);
    const li = h('li', `gs9-rung is-${rg.state}`, h('span', 'gs9-order-n gs9-num', String(i + 1)), bust, h('span', 'gs9-rung-t', name, next ? h('span', 'gs9-rung-b', bio) : sr(bio), meta), tag);
    if (next) li.dataset.next = '';
    list.append(li);
  });
  body.append(list);
}

/** The medal wall: every mountain's medals, your place there once the ladder is named (run 11), its stars once they
 *  are (run 13), in the picker's order; the week's Cup and Trial once named. Round 9 (U4): with stars named, an open
 *  mountain's row opens its board. */
function medalWall(body: HTMLElement, m: TitleModel, f: Fill): void {
  const r = f.r;
  body.append(h('p', 'gs9-block-p', tr(r.stars ? 'rooms.wall.lineStars' : r.ladder ? 'rooms.wall.linePlace' : 'rooms.wall.line')));
  const list = h('ul', 'gs9-list gs9-wall');
  // The discs' legend stands over their column, "Stages" over the three and "Run" over the larger, where a glance at a
  // row finds it (round 9, the polish lane: a critic asked for a closer legend than a line at the top). Each row says
  // its medals in words to a reader, so the key is for the eye.
  const key = h('li', 'gs9-wall-key', h('span', 'gs9-wall-key-t'), h('span', 'gs9-wall-key-d', h('span', 'k-st', tr('rooms.wall.stages')), h('span', 'k-run', tr('rooms.wall.run'))), h('span', 'gs9-wall-key-s'));
  key.setAttribute('aria-hidden', 'true');
  list.append(key);
  // (Your place once the ladder is named, else nothing: a medal row says its medals.)
  const place = (c: MountainCard): string => (r.ladder ? placeWords(c, r) || tr('rooms.wall.noRun') : c.bestTime ? '' : tr('rooms.wall.noRun'));
  for (const c of pickerOrder(m.mountains)) {
    const name = h('span', 'gs9-wall-n', c.name);
    name.setAttribute('translate', 'no');
    if (c.locked) {
      list.append(h('li', 'gs9-row is-done', h('span', 'gs9-row-t', name), h('span', 'gs9-tag', ico9('lock'), tr('rooms.wall.locked'))));
      continue;
    }
    // (A mountain's stars are counted only here, once: a board builds its whole course.)
    const st = r.stars ? (c.stars ?? null) : null;
    const stars = st ? tr('rooms.wall.stars', { got: st.got, of: st.of }) : '';
    const p = place(c);
    const said = p && stars ? tr('rooms.wall.placeStars', { place: p, stars }) : p || stars;
    const words = h('span', 'gs9-row-t', name, said ? h('span', 'gs9-wall-p', said) : null);
    const dots = c.medals ? medalDots(c.medals, [], true) : null;
    const aria = tr(st ? 'rooms.wall.ariaStars' : 'rooms.wall.aria', { name: c.name, place: said || tr('rooms.wall.noRun'), medals: c.medals ? medalWords(c.medals) : medalWords({ stages: [], run: 0 }) });
    if (!st) {
      // (Before stars are named a row opens nothing: it is a row, not a button. Its words are read as they stand, and its
      // discs say their medals as a picture with words, the web guidelines' way, not a label on a list item.)
      list.append(h('li', 'gs9-row', words, c.medals ? medalDots(c.medals) : h('span', ''), h('span', 'gs9-wall-key-s')));
      continue;
    }
    const b: HTMLButtonElement = b9(f.o.ctx, 'quiet', [words, dots, ico9('chevR', 'gs9-wall-chev')], { fk: `board-${c.id}`, aria, cls: 'gs9-wall-b', onClick: () => f.push(tr('rooms.board.title', { name: c.name }), (bb) => masteryBoard(bb, c, st, r), b) });
    list.append(h('li', '', b));
  }
  // (A week's medal with no figure kept for it says the medal, not "No run yet" beside a disc.)
  const week = (medal: number, best: string | null): string => (best ? tr('rooms.wall.best', { best }) : medal > 0 ? tr('rooms.wall.weekMedal', { medal: MEDAL[medal] }) : tr('rooms.wall.noRun'));
  // (A week's one disc stands in the Run column, the chevron's room kept beside it.)
  if (m.cup && r.cup) list.append(h('li', 'gs9-row', h('span', 'gs9-row-t', h('span', 'gs9-wall-n', tr('rooms.wall.cup')), h('span', 'gs9-wall-p', week(m.cup.medal, m.cup.best > 0 ? clock(m.cup.best) : null))), medalDots({ stages: [], run: m.cup.medal }), h('span', 'gs9-wall-key-s')));
  if (m.trial && r.trial) list.append(h('li', 'gs9-row', h('span', 'gs9-row-t', h('span', 'gs9-wall-n', tr('rooms.wall.trial')), h('span', 'gs9-wall-p', week(m.trial.medal, m.trial.best ?? null))), medalDots({ stages: [], run: m.trial.medal }), h('span', 'gs9-wall-key-s')));
  body.append(list);
}

const BOARD_ROWS: ReadonlyArray<NonNullable<NonNullable<MountainCard['stars']>['board']>[number]['group']> = ['medal', 'gate', 'moment', 'rider', 'clean'];

/** A mountain's stars (round 9, U4, its mastery board): every star and its goal, held or not, in the board's rows, and
 *  where its set in the garage opens. */
function masteryBoard(body: HTMLElement, c: MountainCard, st: MountainCard['stars'] | null, r: Reach): void {
  const board = st?.board ?? [];
  const set = SETS[c.id] ? SET_SHARES.map((s) => Math.ceil(s * board.length - 1e-9)) : null;
  const left = board.length - (st?.got ?? 0);
  const line = left > 0 ? tr('rooms.board.line', { got: st?.got ?? 0, of: board.length, gifts: STAR_GIFTS }) : tr('rooms.board.all', { n: board.length });
  body.append(h('p', 'gs9-block-p', line, set ? ` ${tr('rooms.board.set', { a: set[0], b: set[1], c: set[2] })}` : ''));
  for (const g of BOARD_ROWS) {
    const stars = board.filter((s) => s.group === g);
    if (stars.length === 0) continue;
    const ul = h('ul', 'gs9-list');
    // (Held is the check, in the gifts' marigold as a mission done; a reader hears it.)
    for (const s of stars) ul.append(row([check(s.done), curly(s.label), sr(s.done ? tr('rooms.board.held') : tr('rooms.board.notYet'))], null, s.done ? 'is-done' : ''));
    body.append(h('section', '', h('h3', 'gs9-cap', tr(`rooms.board.head.${g}`)), ul, g === 'rider' ? boardMirror(c, r) : null));
  }
}

/** Round 9 (M3): under a new mountain's riders, what beating them all opens (almanac.ts mirrorOpen), once the mirror is
 *  named (run 17). */
function boardMirror(c: MountainCard, r: Reach): HTMLElement | null {
  const rr = c.mirrorRiders;
  if (!rr || !r.mirror) return null;
  return h('p', 'gs9-block-p', rr.open ? tr('rooms.board.mirrorOpen', { n: rr.of, name: c.name }) : tr('rooms.board.mirrorHow', { n: rr.of, name: c.name }));
}
