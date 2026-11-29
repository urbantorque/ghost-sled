import type { AlbumModel, AlmanacModel, ChapterView, StickerCard } from './contract';
import { biomeArt, mountainBiome } from './art';
import { h, type Ctx } from './dom';
import { fmt, NBSP } from './fmt';
import { type IconName } from './icons';
import { b9, ico9 } from './kit9';
import { rewardGlyph, type RideMode } from './almanac';
import { curly } from './words';
import { pickerOrder } from './title';
import { MOUNTAINS } from '../sim/mountains';
import { ALL_NAMED, type Reach } from '../game/reached';
import { TWELVE_GATE } from '../game/twelve';
import { prizeWords, tb } from './deck/books';

/** The books' words, for menus.ts's sheet heads (they load with the books, not the first download). */
export { tb };
import './books.css';

// Round 9 (U4): the two books, in the round's language and loaded on demand (menus.ts imports this module when the
// Progress room first opens one, so none of it is in the first download). Each is a sheet from the logo's side (the
// bottom on a phone) over the room, with Back.
//   The Almanac: this month's chapter, then the fifty Rider Ranks in rows of ten, each rank one row with its prizes in
//     words: the ranks reached checked, the next outlined with the XP it still needs, the ranks ahead dimmed. It opens
//     at the next. A rank that opened a way to ride (a mirror, the Long Night, the Trials) has Ride on its row.
//   The Spirit Album: its contents first, a row a page (each mountain's in its sky, then Tricks, The Twelve, Charms and
//     the Long Night), each with how many are found; a page opens over it: the stickers found, each a frame from its
//     run or painted in its mountain's sky, then the ones still to find, each with where to find it.
// Pure builders: no state; the sheet, its focus and its Back are menus.ts's.
// Round 10 (W1 to W3): every word from the deck (deck/books.ts). Rider Rank reads as your level, from 1, so a page is
// the level after it. A level ahead whose prize's system is not named yet (game/reached.ts) says only that it is
// something new; a sticker still to find whose system is not named says to keep riding.

/** The ranks shown together, as a section with its own heading. */
const RANKS_A_ROW = 10;

/** A page's ride, when the ranks it opened let you ride something from here (only off the title's room). */
function rideOn(m: AlmanacModel, rewards: AlmanacModel['pages'][number]['rewards'], ctx: Ctx, ride: (mode: RideMode) => void): HTMLElement | null {
  const modes = m.modes;
  if (!modes) return null;
  const mirror = rewards.find((r) => r.kind === 'mirror' && r.mountain && modes.mirrors.includes(r.mountain));
  const night = modes.night && rewards.some((r) => r.kind === 'legs') ? modes.night : null;
  // (The trials lane: the page that opens Trials rides this week's.)
  const trial = modes.trial && rewards.some((r) => r.kind === 'feature' && r.name === 'Trials') ? modes.trial : null;
  if (mirror?.mountain) {
    const id = mirror.mountain;
    return b9(ctx, 'secondary', tb('books.ride'), { icon: 'play', fk: `ride-mirror-${id}`, sound: 'confirm', aria: tb('books.ride.mirrorAria', { mountain: mirror.name.replace(/^Mirror /, '') }), cls: 'gs9-b-s', onClick: () => ride({ kind: 'mirror', mountain: id }) });
  }
  if (night) return b9(ctx, 'secondary', tb('books.ride'), { icon: 'play', fk: 'ride-night', sound: 'confirm', aria: night.best ? tb('books.ride.nightBestAria', { n: night.legs, best: night.best }) : tb('books.ride.nightAria', { n: night.legs }), cls: 'gs9-b-s', onClick: () => ride({ kind: 'night' }) });
  if (trial) return b9(ctx, 'secondary', tb('books.ride'), { icon: 'play', fk: 'ride-trial', sound: 'confirm', aria: tb('books.ride.trialAria', { name: trial.name, rule: trial.rule }), cls: 'gs9-b-s', onClick: () => ride({ kind: 'trial' }) });
  return null;
}

/** This month's chapter: its name and line, how far it is, and its set (the garage's shelf shows the set too). */
function chapterBlock(c: ChapterView): HTMLElement {
  const done = c.page >= c.of;
  const line = done ? tb('books.month.done', { line: curly(c.line), of: c.of }) : tb('books.month.line', { line: curly(c.line), page: c.page, of: c.of, xp: `${fmt(c.need)}` }).replace(/(\d) XP/, `$1${NBSP}XP`);
  const name = h('span', '', c.name);
  name.setAttribute('translate', 'no');
  const head = h('h3', 'gs9-block-h', tb('books.month.head'), name);
  const set = c.set.length > 0 ? h('ul', 'gs9-bk-set', ...c.set.map((s) => h('li', `gs9-tag${s.owned ? ' is-held' : ''}`, s.owned ? ico9('check') : null, h('span', '', s.name)))) : null;
  set?.setAttribute('aria-label', tb('books.month.set'));
  const box = h('section', 'gs9-bk-ch', head, h('p', 'gs9-block-p', line), set);
  box.setAttribute('aria-label', tb('books.month.aria', { name: c.name }));
  return box;
}

/** Level rewards' body (the Almanac): the chapter, then the fifty levels in sections of ten. `ride` takes an opened
 *  level's mode. */
export function almanacBody(m: AlmanacModel, ctx: Ctx, ride?: (mode: RideMode) => void): HTMLElement {
  const out = h('div', 'gs9-bk gs9-bk-almanac');
  const reach: Reach = m.reach ?? ALL_NAMED;
  // (A prize in words, or that it is something new while its system is not named yet.)
  const said = (r: AlmanacModel['pages'][number]['rewards'][number]): string => prizeWords(r, reach) ?? tb('books.prize.later');
  // (Round 10, wave B, DECISIONS 425: the level that opens Lanternfall names the other way in beside it, until it is
  // yours: "Lanternfall, open to ride (or beat 11 of The Twelve)".)
  const sayAt = (r: AlmanacModel['pages'][number]['rewards'][number], state: string): string => (r.kind === 'open' && state !== 'opened' && reach.twelve ? tb('books.prize.openOr', { prize: said(r), n: TWELVE_GATE }) : said(r));
  const line = (list: AlmanacModel['pages'][number]['rewards'], state: string): string => {
    const w = [...new Set(list.map((r) => sayAt(r, state)))];
    return w.length <= 1 ? (w[0] ?? '') : tb('books.prize.and', { list: w.slice(0, -1).join(', '), last: w[w.length - 1].charAt(0).toLowerCase() + w[w.length - 1].slice(1) });
  };
  if (m.chapter) out.append(chapterBlock(m.chapter));
  for (let r = 0; r < m.pages.length; r += RANKS_A_ROW) {
    const rows = m.pages.slice(r, r + RANKS_A_ROW);
    const list = h('ol', 'gs9-list gs9-bk-ranks');
    for (const p of rows) {
      const glyph: IconName = rewardGlyph(p.rewards[0]?.kind ?? 'charm', p.rewards[0]);
      // (Page n is the level after it: a fresh save is level 1, and page 1's prize comes with level 2.)
      const lv = p.n + 1;
      const n = h('span', 'gs9-bk-n', tb('books.level'), NBSP, h('span', 'gs9-num', String(lv)));
      // (A level's prizes a line each: "Sakura Ridge, mirrored and the title Petal Chaser" read as one thing.)
      const prizes = h('span', 'gs9-bk-p', ...[...new Set(p.rewards.map((r) => sayAt(r, p.state)))].map((w) => h('span', '', curly(w))));
      let v: HTMLElement | null = null;
      if (p.state === 'opened') v = h('span', 'gs9-check', ico9('check'));
      else if (p.state === 'next') v = h('span', 'gs9-bk-v gs9-num', tb('books.level.toGo', { xp: fmt(m.bar.need) }).replace(' XP', `${NBSP}XP`));
      else if (p.state === 'turned') v = h('span', 'gs9-bk-v', tb('books.level.soon'));
      const go = p.state === 'opened' && ride ? rideOn(m, p.rewards, ctx, ride) : null;
      const li = h('li', `gs9-row gs9-bk-rank is-${p.state}`, h('span', 'gs9-row-t', n, h('span', `gs9-bk-g${glyph === 'gift' ? ' is-gift' : ''}`, ico9(glyph)), prizes), go, v);
      if (p.state === 'next') li.dataset.next = '';
      const all = line(p.rewards, p.state);
      if (p.state === 'opened') li.setAttribute('aria-label', tb('books.level.yoursAria', { n: lv, prizes: all }));
      else if (p.state === 'next') li.setAttribute('aria-label', tb('books.level.nextAria', { n: lv, prizes: all, xp: fmt(m.bar.need) }));
      else if (p.state === 'turned') li.setAttribute('aria-label', tb('books.level.soonAria', { n: lv, prizes: all }));
      else li.setAttribute('aria-label', tb('books.level.aheadAria', { n: lv, prizes: all }));
      list.append(li);
    }
    out.append(h('section', 'gs9-bk-sec', h('h3', 'gs9-cap', tb('books.levels.head', { a: rows[0].n + 1, b: rows[rows.length - 1].n + 1 })), list));
  }
  return out;
}

/** A page of the album's sky: a mountain's own, else the page's glyph on ink. */
const PAGE_GLYPH: Readonly<Record<string, IconName>> = { tricks: 'feather', twelve: 'rider', charms: 'star', night: 'lantern' };
/** A sticker's kind, as the glyph in its corner. */
const GROUP_GLYPH: Readonly<Record<string, IconName>> = { variant: 'star', legend: 'ghost', mood: 'snowflake', rival: 'trophy', mirror: 'flag', trick: 'feather', duel: 'rider', charm: 'star', synergy: 'bolt', night: 'lantern' };

/** A page's row wears one of its stickers (round 9, the polish lane: a critic asked the contents to show a sticker on
 *  each row): a frame from its run where one was kept, its kind's glyph in the corner as on the page; else the page's
 *  sky (or its glyph); with none found yet, dimmed. */
function pageArt(sec: AlbumModel['sections'][number]): HTMLElement {
  const id = sec.id;
  const biome = mountainBiome(id);
  const s = sec.stickers.find((x) => x.got && x.img) ?? sec.stickers.find((x) => x.got) ?? null;
  const art = h('span', `gs9-bk-sky${biome || s?.img ? '' : ' is-glyph'}${s ? '' : ' is-none'}`);
  art.setAttribute('aria-hidden', 'true');
  if (s?.img) {
    const img = h('img', 'gs9-bk-img');
    img.src = s.img;
    img.alt = '';
    img.decoding = 'async';
    img.loading = 'lazy';
    img.width = 64;
    img.height = 44;
    art.append(img);
  } else if (biome) art.innerHTML = biomeArt(biome);
  else art.append(ico9(PAGE_GLYPH[id] ?? 'sticker'));
  // (The kind's glyph marks a frame as a sticker. Over a painted sky it said the same star on every mountain's row,
  // the Charms page's own glyph: the family critic read it so, so a sky stays bare.)
  if (s?.img) art.append(h('span', 'gs9-bk-sg', ico9(GROUP_GLYPH[s.group] ?? 'sticker')));
  return art;
}

/** The album's contents: the book's count, then a row a page, each with how many of its stickers are found. */
export function albumContents(m: AlbumModel, ctx: Ctx, open: (id: string, from: HTMLElement) => void): HTMLElement {
  const out = h('div', 'gs9-bk gs9-bk-album');
  out.append(h('p', 'gs9-block-p', tb('books.album.count', { got: m.got, of: m.of })));
  const list = h('ul', 'gs9-list gs9-bk-pages');
  // (The mountains' pages in the order the title's picker holds them, the unlock path with the finale last; then the rest.)
  const cards = MOUNTAINS.map((x) => ({ id: x.id as string, biome: mountainBiome(x.id) ?? 'alpine', unlockGhosts: x.unlockGhosts, finale: x.finale === true }));
  const order = pickerOrder(cards).map((c) => c.id);
  const rank = (id: string): number => (order.includes(id) ? order.indexOf(id) : order.length);
  const secs = m.sections.map((sec, i) => ({ sec, i })).sort((a, b) => rank(a.sec.id) - rank(b.sec.id) || a.i - b.i).map((x) => x.sec);
  for (const sec of secs) {
    if (sec.of === 0) continue;
    const name = h('span', 'gs9-bk-pn', sec.name);
    name.setAttribute('translate', 'no');
    const all = sec.got >= sec.of;
    const b = b9(ctx, 'quiet', [pageArt(sec), h('span', 'gs9-bk-pt', name, h('span', 'gs9-bk-pc gs9-num', all ? tb('books.album.pageAll', { n: sec.of }) : tb('books.album.pageSome', { got: sec.got, of: sec.of }))), ico9('chevR', 'gs9-bk-chev')], {
      fk: `album-${sec.id}`,
      cls: 'gs9-bk-page',
      onClick: () => open(sec.id, b),
    });
    list.append(h('li', '', b));
  }
  out.append(list);
  return out;
}

/** A sticker found: a frame from its run where one was kept, else painted in its mountain's sky; its name under it. */
function stickerFound(s: StickerCard): HTMLElement {
  const art = h('span', 'gs9-st-art');
  art.setAttribute('aria-hidden', 'true');
  const biome = mountainBiome(s.mountain);
  if (s.img) {
    const img = h('img', 'gs9-st-img');
    img.src = s.img;
    img.alt = '';
    img.decoding = 'async';
    img.loading = 'lazy';
    img.width = 320;
    img.height = 200;
    art.append(img);
  } else art.innerHTML = biomeArt(biome ?? 'alpine');
  art.append(h('span', 'gs9-st-g', ico9(GROUP_GLYPH[s.group] ?? 'sticker')));
  // (A count never breaks: "The First Drop, 1 of 3".)
  const name = h('span', 'gs9-st-n', curly(s.name).replace(/(\d+) of (\d+)/g, `$1${NBSP}of${NBSP}$2`));
  name.setAttribute('translate', 'no');
  return h('li', `gs9-st${s.img ? ' is-shot' : ''}`, art, name);
}

/** A sticker still to find: its kind's glyph on a silhouette, and where to find it, or to keep riding while the system
 *  it comes from is not named yet (a mirror's, the Long Night's). */
function stickerToFind(s: StickerCard, r: Reach): HTMLElement {
  const later = (s.group === 'mirror' && !r.mirror) || (s.group === 'night' && !r.longNight);
  const li = h('li', 'gs9-st is-unseen', h('span', 'gs9-st-art', h('span', 'gs9-st-g', ico9(GROUP_GLYPH[s.group] ?? 'sticker'))), h('span', 'gs9-st-n', later ? tb('books.album.later') : curly(s.hint)));
  li.firstElementChild?.setAttribute('aria-hidden', 'true');
  return li;
}

/** One page of the album: the stickers found, then the ones still to find. */
export function albumPage(sec: AlbumModel['sections'][number], r: Reach = ALL_NAMED): HTMLElement {
  const out = h('div', 'gs9-bk gs9-bk-stickers');
  const found = sec.stickers.filter((s) => s.got);
  const left = sec.stickers.filter((s) => !s.got);
  out.append(h('p', 'gs9-block-p', found.length === 0 ? tb('books.album.none', { n: sec.of }) : left.length === 0 ? tb('books.album.all', { n: sec.of }) : tb('books.album.some', { got: found.length, of: sec.of })));
  if (found.length > 0) out.append(h('section', 'gs9-bk-sec', h('h3', 'gs9-cap', tb('books.album.found')), h('ul', 'gs9-st-grid', ...found.map(stickerFound))));
  if (left.length > 0) out.append(h('section', 'gs9-bk-sec', h('h3', 'gs9-cap', tb('books.album.toFind')), h('ul', 'gs9-st-grid', ...left.map((s) => stickerToFind(s, r)))));
  return out;
}
