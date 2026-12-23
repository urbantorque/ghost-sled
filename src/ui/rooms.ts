import type { DailyBoard, TitleDoor, TitleModel, UIHandlers } from './contract';
import { clock } from '../game/standing';
import type { Reach } from '../game/reached';
import { mountainBiome, riderBust } from './art';
import { poster } from './posters';
import { rewardGlyph } from './almanac';
import { h, sr, type Ctx } from './dom';
import { b9, ico9, medalDisc, openSheet, sheetFrame } from './kit9';
import { lockWords, medalDots, medalWords, pickerOrder, reachIn } from './title';
import { curly } from './words';
import { prizesWords } from './deck/books';
import { tr } from './deck/rooms';
import { twelveBio } from './deck/twelve';
import './rooms.css';

// The title's two rooms, loaded on demand (title.ts imports this module when a door is opened, so none of it is in the
// first download). Each is a sheet from the logo's side (the bottom on a phone).
//   Daily: today's race and its one button, the day's board of real riders where a build has one, and your days in a row.
//   Progress (DECISIONS 512): one page that answers "what is next?" three ways, the nearest first: the rider of The
//     Twelve who races you next (or the mountain to open); the next thing your medals open, and how many it takes; then
//     The Twelve and every mountain's medals. All twelve are a press in.
// Before the independent review it held eight systems (levels, daily goals, missions, The Twelve, the album, stars, the
// Cup's league and the Long Night), and no reader could name their next goal from it.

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
  const title = d === 'progress' ? tr('rooms.title.progress') : tr('rooms.title.daily');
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

// ---------------------------------------------------------------- Daily

function eventsRoom(f: Fill): void {
  const { m, body } = f;
  // Today's Daily (DECISIONS 504): the room opens on the mountain itself, its one line and its one button.
  const dm = m.daily;
  const dailyLine = dm.medal ? medalLine(dm.medal, dm.time && dm.time > 0 ? tr('rooms.daily.medalBest', { medal: MEDAL[dm.medal].toLowerCase(), time: clock(dm.time) }) : tr('rooms.daily.medal', { medal: MEDAL[dm.medal].toLowerCase() })) : tr('rooms.daily.line');
  body.append(poster({ look: dm.biome ?? 'alpine', head: tr('rooms.daily.head'), line: dailyLine, act: chooseDaily(f), cls: 'is-hero' }));
  if (dm.board) body.append(boardOf(dm.board));
  // Your days in a row, from the second day.
  const fl = m.spine?.flame;
  if (fl && fl.streak >= 2) {
    const line = fl.litToday ? tr('rooms.days.ridden', { n: fl.streak + 1 }) : fl.atRisk ? tr('rooms.days.ride') : tr('rooms.days.start');
    body.append(block(tr('rooms.days.head', { n: fl.streak }), line, null, null, 'is-flame'));
  }
}

/** The day's fastest real riders (platform/online.ts), and yours among them. */
function boardOf(b: DailyBoard): HTMLElement {
  if (b.rows.length === 0) return h('p', 'gs9-block-p', tr('rooms.daily.boardNone'));
  const list = h('ol', 'gs9-list gs9-order');
  list.setAttribute('aria-label', tr('rooms.daily.boardAria'));
  b.rows.forEach((r, i) => {
    const n = h('span', r.you ? '' : 'gs9-who is-ghost', r.you ? tr('rooms.you') : r.name);
    const li = row([h('span', 'gs9-order-n gs9-num', String(i + 1)), n], clock(r.time), r.you ? 'is-you' : '');
    if (r.you) li.setAttribute('aria-current', 'true');
    list.append(li);
  });
  return h('div', '', h('p', 'gs9-block-p', b.of === 1 ? tr('rooms.daily.boardOne') : tr('rooms.daily.board', { of: b.of })), list);
}

/** Today's race, picked: it closes the room and Ride then says it, once its field is in. Already picked says so. Until
 *  the field is in, nothing (nothing loading is shown). */
function chooseDaily(f: Fill): HTMLElement | null {
  const { m, o } = f;
  if (m.selected === 'daily') return h('span', 'gs9-tag', ico9('check'), tr('rooms.picked'));
  if (!m.daily.ready) return null;
  return b9(o.ctx, 'secondary', tr('rooms.pick.daily'), {
    icon: 'play',
    fk: 'choose-daily',
    sound: 'confirm',
    aria: tr('rooms.choose.daily'),
    onClick: () => {
      f.close();
      // (Ride says what it rides now, so it takes the focus: Space or A rides the run just chosen, where focus left on
      // the door would open the room again.)
      document.querySelector<HTMLElement>('.gs9-title [data-fk="ride"]')?.focus({ preventScroll: true });
      o.travel('daily', tr('rooms.travel.daily'), () => o.hd.onDaily());
    },
  });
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
  const { m, r, body } = f;
  const hero = goalPoster(f);
  if (hero) body.append(hero);
  body.append(...[nextReward(f), r.twelve && m.twelve ? twelveRow(f, m.twelve) : null, medalWall(f)].filter((x): x is HTMLElement => x !== null));
}

/** The next thing your medals open: what it is, how many it takes, and what a medal counts. */
function nextReward(f: Fill): HTMLElement | null {
  const bar = f.m.spine?.bar;
  if (!bar) return null;
  const next = bar.next?.[0];
  const prizes = bar.next && next ? prizesWords(bar.next, f.r) : null;
  const n = bar.toGo ?? 0;
  const line = prizes && n > 0 ? tr('rooms.next.medals', { n }) : tr('rooms.next.done');
  const pic = h('span', 'gs9-next-i', ico9(next ? rewardGlyph(next.kind, next) : 'check'));
  const name = h('p', 'gs9-next-n', prizes ? curly(prizes.charAt(0).toUpperCase() + prizes.slice(1)) : tr('rooms.next.all'));
  return h('div', 'gs9-next', pic, h('div', '', name, h('p', 'gs9-block-p', line)));
}

/** The Twelve at a glance: every face, the beaten ones lit, and all twelve a press in. */
function twelveRow(f: Fill, tw: NonNullable<TitleModel['twelve']>): HTMLElement {
  const busts = h('div', 'gs9-busts');
  busts.setAttribute('aria-hidden', 'true');
  for (const rg of tw.rungs) {
    const b = h('span', `gs9-bust is-${rg.state}`);
    b.innerHTML = riderBust(rg.hat, rg.accent);
    b.style.setProperty('--rider', rg.accent);
    busts.append(b);
  }
  const all: HTMLButtonElement = b9(f.o.ctx, 'secondary', tr('rooms.twelve.all'), { icon: 'rider', fk: 'twelve', aria: tr('rooms.twelve.allAria'), onClick: () => f.push(tr('rooms.twelve.view'), (b) => ladder(b, f.m, f), all) });
  return block(tr('rooms.twelve.view'), tr('rooms.twelve.count', { n: tw.beaten, of: tw.of }), all, busts);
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

/** Every mountain's medals in the picker's order, a disc a stage and the larger one for the whole run, with your best
 *  time there. */
function medalWall(f: Fill): HTMLElement {
  const list = h('ul', 'gs9-list gs9-wall');
  for (const c of pickerOrder(f.m.mountains)) {
    const name = h('span', 'gs9-wall-n', c.name);
    name.setAttribute('translate', 'no');
    if (c.locked) {
      list.append(h('li', 'gs9-row is-done', h('span', 'gs9-row-t', name), h('span', 'gs9-tag', ico9('lock'), tr('rooms.wall.locked'))));
      continue;
    }
    const best = c.bestTime ? tr('rooms.wall.best', { best: clock(c.bestTime) }) : tr('rooms.wall.noRun');
    const held = c.medals ?? { stages: [0, 0, 0], run: 0 };
    list.append(h('li', 'gs9-row', h('span', 'gs9-row-t', name, h('span', 'gs9-wall-p gs9-num', best)), sr(medalWords(held)), medalDots(held, [], true)));
  }
  return block(tr('rooms.medals.head'), tr('rooms.medals.how'), null, list);
}
