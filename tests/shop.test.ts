import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALMANAC, CHAPTER_PAGE3_GIFTS, CHAPTER_PAGE8_GIFTS, chapterRewards } from '../src/game/almanac';
import { ORNAMENTS, SHELVES, type ShelfId, SOUNDS, TRAILS, freePiece, garageOpen, onSale, onShelf, ornamentById, isOrnament } from '../src/game/garage';
import { GATES, holderOf } from '../src/game/gates';
import { KEPT_PAINTS, PAINTS, isPaint, paintById } from '../src/game/paints';
import { SAVE_KEY, SaveStore, defaultSave, shelfState } from '../src/game/save';
import { settleSledBest } from '../src/game/settle';
import { SLED_SHOP, TRACK_LINES, creditLines, readTracks, tiersOn, trackOf } from '../src/game/tracks';
import { SLEDS } from '../src/sim/sleds';
import { sledDoes } from '../src/ui/deck/names';

// The garage's model (DECISIONS 519): six sleds, each won from the rider who rides it and never sold, their parts fitted by
// riding; three short shelves of what shows from behind; and everything else a save holds kept, wearable, in Old Things.

class MemStorage {
  map = new Map<string, string>();
  constructor(raw?: unknown) {
    if (raw !== undefined) this.map.set(SAVE_KEY, typeof raw === 'string' ? raw : JSON.stringify(raw));
  }
  getItem(k: string): string | null {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.map.set(k, v);
  }
}

describe('the sleds', () => {
  it('are won, every one but the Pine Flyer, each from one rider on one mountain, and none is sold', () => {
    expect(SLED_SHOP).toHaveLength(SLEDS.length);
    expect(holderOf(0)).toBeNull();
    const from = SLED_SHOP.slice(1).map((s) => holderOf(s.index));
    for (const [i, h] of from.entries()) expect(h, SLED_SHOP[i + 1].key).not.toBeNull();
    expect(new Set(from.map((h) => h!.rider.key)).size).toBe(5);
    expect(from.map((h) => h!.on).sort()).toEqual(GATES.filter((g) => g.wins).map((g) => g.on).sort());
    for (const s of SLED_SHOP) expect(s).not.toHaveProperty('price');
    // No step of the medals and no month gives one, or a piece.
    for (const p of ALMANAC) for (const r of p.rewards) expect(['sled', 'garage'], `step ${p.n}`).not.toContain(r.kind);
    for (let m = 1; m <= 12; m++) for (let p = 1; p <= 10; p++) for (const r of chapterRewards(m, p)) expect(['gifts', 'title']).toContain(r.kind);
    expect(chapterRewards(4, 3)).toEqual([{ kind: 'gifts', gifts: CHAPTER_PAGE3_GIFTS }]);
    expect(chapterRewards(4, 8)).toEqual([{ kind: 'gifts', gifts: CHAPTER_PAGE8_GIFTS }]);
  });

  it('each say what they do in one short sentence, no two alike', () => {
    const said = SLED_SHOP.map((s) => sledDoes(s.key));
    for (const t of said) {
      expect(t).not.toBe('');
      expect(t.split(' ').length, t).toBeLessThanOrEqual(14);
    }
    expect(new Set(said).size).toBe(said.length);
  });

  it('put their parts on as they are ridden, for nothing, and never take back one a save had bought ahead', () => {
    const d = defaultSave('Rider');
    expect(tiersOn(d, 0)).toBe(0);
    for (let i = 0; i < TRACK_LINES.length; i++) {
      while (trackOf(d, 0).lines < TRACK_LINES[i]) {
        expect(tiersOn(d, 0)).toBe(i);
        creditLines(d, 0, 1);
      }
      expect(tiersOn(d, 0)).toBe(i + 1);
    }
    expect(d.gifts).toBe(defaultSave('Rider').gifts);
    d.tracks = { flyer: { lines: 3, fitted: 4 } };
    expect(tiersOn(d, 0)).toBe(4);
  });

  it('count a run\'s lines only on a sled the save owns, three at most', () => {
    const d = defaultSave('Rider');
    creditLines(d, 3, 3);
    expect(d.tracks).toBeUndefined();
    creditLines(d, 0, 9);
    expect(trackOf(d, 0).lines).toBe(3);
  });

  it('read a strange tracks field as nothing and keep what they can', () => {
    expect(readTracks(null)).toBeNull();
    expect(readTracks({ flyer: { lines: -4, fitted: 9 }, nope: { lines: 3 } })).toEqual({ flyer: { lines: 0, fitted: 5 } });
    expect(readTracks({ flyer: { lines: 0, fitted: 0 } })).toBeNull();
  });

  it('keep your best time on each mountain, a slower run never over it, through a save and back', () => {
    const d = defaultSave('Rider');
    settleSledBest(d, 'pinecrest', 'flyer', 131.4);
    settleSledBest(d, 'pinecrest', 'flyer', 133);
    settleSledBest(d, 'pinecrest', 'lodge', 128.2);
    settleSledBest(d, 'frostfang', 'lodge', 0);
    expect(d.sledBest).toEqual({ pinecrest: { flyer: 131.4, lodge: 128.2 } });
    const back = new SaveStore(new MemStorage({ ...d, sledBest: { ...d.sledBest, nowhere: { flyer: 3 }, ember: { broom: 9, flyer: -2 } } }), 'x').data;
    expect(back.sledBest).toEqual({ pinecrest: { flyer: 131.4, lodge: 128.2 } });
    expect(new SaveStore(new MemStorage(defaultSave('A')), 'x').data.sledBest).toBeUndefined();
  });

  it('never touch the sim: tracks.ts and garage.ts read nothing of it', () => {
    for (const f of ['src/game/tracks.ts', 'src/game/garage.ts', 'src/game/paints.ts', 'src/render/trailforms.ts']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/from '\.\.\/sim/);
  });
});

describe('the shelves', () => {
  it('sell about a dozen hats and scarves and three trails, and nothing else', () => {
    const sold = (k: 'hat' | 'scarf' | 'trail'): string[] => SHELVES[k].filter((i) => onSale(i.source)).map((i) => i.id);
    expect(sold('hat')).toEqual(['twinpom', 'trapper', 'longcap', 'muffs', 'twintails']);
    expect(sold('scarf').sort()).toEqual(['awning', 'pennants', 'pomtails', 'rope', 'streamer']);
    expect(sold('trail')).toEqual(['stardust', 'comet', 'kitetails']);
    for (const list of [SOUNDS, PAINTS, KEPT_PAINTS, ORNAMENTS]) for (const p of list) expect(onSale(p.source), p.id).toBe(false);
    for (const k of ['hat', 'scarf', 'trail'] as const) for (const i of SHELVES[k]) if (onSale(i.source)) expect(i.price, i.id).toBeGreaterThanOrEqual(100);
  });

  it('keep every piece they stopped selling for the save that holds it, off the shelf and still wearable', () => {
    const old = { hat: 'chullo', scarf: 'inkband', trail: 'honey', sound: 'glass' } as const;
    const lists = { hat: 'hats', scarf: 'scarves', trail: 'trails', sound: 'sounds' } as const;
    for (const s of Object.keys(old) as ShelfId[]) {
      const piece = SHELVES[s].find((i) => i.id === old[s])!;
      expect(piece.source, piece.id).toEqual({ kind: 'kept' });
      expect(onShelf(piece.source)).toBe(false);
      const d = new SaveStore(new MemStorage({ ...defaultSave('A'), [lists[s]]: [piece.id], [s]: piece.id }), 'x').data;
      expect(shelfState(d, s)).toEqual({ owned: [freePiece(s), piece.id], on: piece.id });
    }
    expect(isOrnament('cowbell')).toBe(true);
    expect(freePiece('finish')).toBe('natural');
    expect(freePiece('ornament')).toBe('lamp');
  });

  it('are behind a door that comes with the first thing in them', () => {
    const d = defaultSave('A');
    expect(garageOpen(d)).toBe(false);
    expect(garageOpen({ ...d, ownedSleds: [0, 2] })).toBe(true);
    expect(garageOpen({ ...d, scarves: ['inkband'] })).toBe(true);
    expect(garageOpen({ ...d, paints: ['plum'] })).toBe(true);
  });

  it('keep today\'s paints as finishes, a round 8 chapter paint as a kept finish, and no navy ground', () => {
    for (const id of ['natural', 'pine', 'glacier', 'midnight', 'plum', 'cocoa', 'snow', 'ash', 'almanacdusk']) expect(isPaint(id), id).toBe(true);
    expect(isPaint('ch7paint')).toBe(true);
    expect(paintById('ch7paint').hex).toBe(KEPT_PAINTS[6].hex);
    // No ground in the coat's ink navy: blue dominant and dark.
    for (const p of PAINTS) {
      if (!p.hex) continue;
      const r = parseInt(p.hex.slice(1, 3), 16);
      const g = parseInt(p.hex.slice(3, 5), 16);
      const b = parseInt(p.hex.slice(5, 7), 16);
      expect(b > r + 20 && b > g && r + g + b < 3 * 110, p.id).toBe(false);
    }
  });

  it('leaves every trail\'s shapes in warm roles only', () => {
    const hue = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16) / 255;
      const g = parseInt(hex.slice(3, 5), 16) / 255;
      const b = parseInt(hex.slice(5, 7), 16) / 255;
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      if (mx === mn) return { h: 0, s: 0 };
      const d = mx - mn;
      const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      return { h: (h * 60 + 360) % 360, s: d / mx };
    };
    for (const t of TRAILS) {
      const f = t.form;
      const cols = !f ? [] : f.kind === 'flakes' ? [f.body, f.edge] : f.kind === 'ribbons' ? [f.head, f.tail] : f.kind === 'kites' ? [f.body, f.alt] : [f.body];
      for (const c of [t.tint, t.mote, ...cols]) {
        if (!c) continue;
        const { h, s } = hue(c);
        expect(s < 0.12 || (h >= 30 && h <= 60), `${t.id} ${c}`).toBe(true);
      }
    }
  });
});

describe('the garage on an old save', () => {
  it('loads a round 8 save whole: its paints as finishes, its chapter pieces kept, nothing invented', () => {
    const raw = { v: 1, name: 'Ilse', gifts: 300, lifetimeGifts: 900, ghostsPassed: 12, runs: 30, sled: 1, ownedSleds: [0, 1], mountain: 'pinecrest', best: {}, grudge: {}, missions: { active: [], cursor: 0, completed: 0 }, settings: {}, stats: {}, hints: {}, daily: {}, paints: ['midnight', 'ch7paint'], paint: 'ch7paint', scarves: ['ch12scarf', 'creambar'], scarf: 'ch12scarf', trails: ['stardust', 'almanacmoth'], trail: 'stardust', hats: ['bobbles'], hat: 'bobbles' };
    const s = new SaveStore(new MemStorage(raw), 'x');
    const d = s.data;
    expect(d.paints).toEqual(['midnight', 'ch7paint']);
    expect(d.paint).toBe('ch7paint');
    expect(d.scarves).toEqual(['ch12scarf', 'creambar']);
    expect(d.trails).toEqual(['stardust', 'almanacmoth']);
    expect(d.hat).toBe('bobbles');
    expect(d.ownedSleds).toEqual([0, 1]);
    for (const k of ['tracks', 'ornaments', 'ornament', 'sets'] as const) expect(d[k]).toBeUndefined();
  });

  it('round-trips the tracks, the ornaments and the sets, and drops what it cannot read', () => {
    const raw = { ...defaultSave('A'), tracks: { flyer: { lines: 12, fitted: 2 }, comet: 'x' }, ornaments: ['cowbell', 'lamp', 'nope', 'cowbell'], ornament: 'cowbell', sets: { pinecrest: 2, frostfang: 9, BAD: 1, ember: -1 } };
    const d = new SaveStore(new MemStorage(raw), 'x').data;
    expect(d.tracks).toEqual({ flyer: { lines: 12, fitted: 2 } });
    expect(d.ornaments).toEqual(['cowbell']);
    expect(d.ornament).toBe('cowbell');
    expect(d.sets).toEqual({ pinecrest: 2, frostfang: 3 });
    const d2 = new SaveStore(new MemStorage({ ...defaultSave('A'), ornaments: [], ornament: 'icefang' }), 'x').data;
    expect(d2.ornament).toBeUndefined();
    expect(ornamentById('nope').id).toBe('lamp');
  });
});
