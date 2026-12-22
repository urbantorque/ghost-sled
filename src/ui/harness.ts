// Dev harness for the overlay UI (ui-harness.html). Not part of the game build.
// Mounts the real UI over a painted stand-in scene and drives every screen with fake data.
// URL params: s=<scenario> (see SCENARIOS), mode=keyboard|mouse|touch,
// bg=alpine|blizzard|night|ember|powder|glass, bare=1 hides the control panel (for screenshots).

import type { GarageShelf, GarageShelfId, GhostKind, HudModel, MissionView, MountainCard, PaintCard, PrimaryButtonView, ResultsModel, ResultsSpine, RewardCard, SettingsModel, SledCard, StickerCard, TitleModel, TitleSpine, TitleTwelve, TwelveRung, UIHandlers } from './contract';
import { albumModel, almanacModel, lanternRow, rankBar, titleSpine } from '../game/spineview';
import { albumCatalogue } from '../game/album';
import { chapterKey } from '../game/almanac';
import { defaultSave, type SaveData } from '../game/save';
import { lanternId } from '../game/lanterns';
import { TWELVE } from '../game/twelve';
import { SHELVES } from '../game/garage';
import { PAINTS } from '../game/paints';
import type { Beat, BankTier, GhostRef, PassWord } from '../game/beats';
import type { InputMode, TouchVisual } from '../game/input';
import { bankHeader, bankTier } from '../game/stake';
import { ChaosEvent, EVENTS, Mood, MOODS } from '../sim/chaos';
import { UI, type UIMenuHandlers } from './ui';

const params = new URLSearchParams(location.search);
const mode = (params.get('mode') as InputMode) || 'keyboard';
const bare = params.get('bare') === '1';

const BGS: Record<string, [string, string, string, string, string]> = {
  alpine: ['#2B4C9B', '#FFB38A', '#FFF4E6', '#C9D3F5', '#9DB2EC'],
  blizzard: ['#6D7C93', '#C9D2DE', '#EEF2F7', '#D5DCE7', '#A8B5C8'],
  night: ['#070B22', '#1E2B5E', '#7E92CC', '#55669F', '#3B4A86'],
  ember: ['#2A1E3A', '#FF8A50', '#F2DDD0', '#B9A3C6', '#8C7FA6'],
  powder: ['#2F7BE0', '#CDE8FF', '#FFFFFF', '#E6F0FC', '#B9D3F2'],
  glass: ['#0E6FA8', '#BDF6FF', '#E6FDFF', '#C2EEF8', '#7FC6DF'],
};
const bg = BGS[params.get('bg') ?? 'alpine'] ?? BGS.alpine;
const scene = document.getElementById('scene')!;
['--z', '--hz', '--s1', '--s2', '--s3'].forEach((k, i) => scene.style.setProperty(k, bg[i]));

const logEl = document.createElement('div');
logEl.className = 'log';
const logLines: string[] = [];
/** Every handler call and harness event, readable from automation as window.__calls. */
const calls: string[] = [];
(window as unknown as { __calls: string[] }).__calls = calls;
function log(s: string): void {
  calls.push(s);
  logLines.unshift(s);
  logLines.length = Math.min(logLines.length, 4);
  logEl.textContent = logLines.join('\n');
}

// ---------------------------------------------------------------- Fake data

const missions: MissionView[] = [
  { text: 'Pass 3 ghosts in one run', progress: 2, target: 3, reward: 40, done: false, justCompleted: false },
  { text: 'Land 5 perfect stomps', progress: 5, target: 5, reward: 60, done: true, justCompleted: true },
  { text: 'Drift for 400 m total', progress: 120, target: 400, reward: 30, done: false, justCompleted: false },
];

let settings: SettingsModel = { master: 0.9, music: 0.8, sfx: 0.8, quality: 'auto', currentTier: 'high', hints: true, rumble: true };

let wallet = 1240;
let sleds: SledCard[] = [
  { id: 0, name: 'Pine Flyer', trait: 'Balanced classic', price: 0, owned: true, equipped: true, affordable: true },
  { id: 1, name: 'Whirl Saucer', trait: 'Spins 20% faster, 8% less grip', price: 120, owned: true, equipped: false, affordable: true },
  { id: 2, name: 'Lodge Toboggan', trait: 'Forgiving landings, turns 8% slower', price: 260, owned: false, equipped: false, affordable: true },
  { id: 3, name: 'Comet Bob', trait: '3% higher cruise, drifts charge 15% slower', price: 420, owned: false, equipped: false, affordable: true },
  { id: 4, name: 'Wisp', trait: 'Drafts 30% stronger, weaker gift pull', price: 640, owned: false, equipped: false, affordable: true },
  { id: 5, name: 'Tea Tray', trait: 'Combos last 20% longer, 8% lower pop', price: 1900, owned: false, equipped: false, affordable: false },
];

let selected = 'pinecrest';

// The Twelve, as the game builds it (app.ts twelveModel): `beaten` have fallen, the gentlest of the rest
// whose home is open rides next.
const HOMES = ['Pinecrest', 'Frostfang Glacier', 'Ember Peak', 'Sakura Ridge', 'Lanternfall'];
const HOME_IDS = ['pinecrest', 'frostfang', 'ember', 'sakura', 'lanternfall'];
function twelve(beaten: number, open: number[] = [0, 1], crowned = false): TitleTwelve {
  const order = [...TWELVE];
  const reach = order.filter((r) => open.includes(r.home));
  const fallen = new Set(beaten >= 12 ? order.map((r) => r.key) : reach.slice(0, beaten).map((r) => r.key));
  const next = order.find((r) => !fallen.has(r.key) && open.includes(r.home)) ?? null;
  const rung = (r: (typeof order)[number], i: number): TwelveRung => ({
    key: r.key,
    name: r.name,
    hat: r.hat,
    emblem: r.emblem,
    accent: r.accent,
    bio: r.bio,
    mountain: HOMES[r.home],
    time: `2:${String(18 - i).padStart(2, '0')}.${(i * 7) % 10}`,
    state: fallen.has(r.key) ? 'beaten' : r === next ? 'next' : open.includes(r.home) ? 'open' : 'locked',
  });
  const rungs = order.map(rung);
  const waits = next ? null : order.find((r) => !fallen.has(r.key));
  const left = 11 - order.filter((r) => r.key !== 'crown' && fallen.has(r.key)).length;
  return {
    beaten: fallen.size,
    of: 12,
    tally: crowned ? 'You hold the crown' : fallen.size >= 12 ? 'The Twelve are beaten' : `${fallen.size} of 12 beaten`,
    next: next ? { ...rungs[order.indexOf(next)], mountainId: HOME_IDS[next.home], here: HOME_IDS[next.home] === selected } : null,
    final: fallen.size >= 12 && !crowned ? { mountainId: 'lanternfall', mountain: 'Lanternfall', here: selected === 'lanternfall' } : null,
    waiting: waits ? { rider: rungs[order.indexOf(waits)], opens: 'Pass 15 more ghosts' } : null,
    hook: left > 0 ? `${left} more open Lanternfall` : fallen.size >= 12 ? null : 'The Hollow King waits on Lanternfall',
    crowned,
    rungs,
  };
}
const twelveNow: TitleTwelve | null = twelve(2);

function titleModel(over: Partial<TitleModel> = {}): TitleModel {
  return {
    mountains: [
      { id: 'pinecrest', name: 'Pinecrest', tagline: 'Spruce woods and big kickers', biome: 'alpine', locked: false, unlockText: '', best: 14280 },
      { id: 'frostfang', name: 'Frostfang Glacier', tagline: 'Glass ice and big drops', biome: 'glacier', locked: false, unlockText: '', best: 6315 },
      { id: 'ember', name: 'Ember Peak', tagline: 'Ash snow over a lava glow', biome: 'volcanic', locked: true, unlockText: 'Finish Gablefall to unlock', best: 0 },
      { id: 'sakura', name: 'Sakura Ridge', tagline: 'Petals and spirit gates', biome: 'blossom', locked: true, unlockText: 'Finish Old Run to unlock', best: 0 },
      { id: 'lanternfall', name: 'Lanternfall', tagline: 'Where the spirit lights come from', biome: 'lantern', locked: true, unlockText: 'Reach level 22 or beat 9 more of The Twelve to unlock', best: 0 },
    ],
    selected,
    daily: { key: '2026-10-24', best: 8420, ready: true },
    best: 14280,
    wallet,
    sledName: sleds.find((s) => s.equipped)?.name ?? 'Pine Flyer',
    challenge: null,
    missions,
    inputMode: mode,
    firstVisit: false,
    twelve: over.firstVisit ? null : twelveNow && { ...twelveNow, next: twelveNow.next && { ...twelveNow.next, here: twelveNow.next.mountainId === selected } },
    ...over,
  };
}

/**
 * Round 9: eight mountains as phase B registers them (MOUNTAINS' order: the five, then Gablefall, the Old Run and
 * Gullhaven appended at 5 to 7), for the picker to show on the unlock path with the finale last. 18 ghosts passed: the
 * Old Run just open, Sakura six away, Gullhaven fourteen, Lanternfall behind The Twelve.
 */
function eightTitle(): Partial<TitleModel> {
  const [pine, frost, ember, sakura, lantern] = titleModel().mountains;
  const open = (c: MountainCard, over: Partial<MountainCard>): MountainCard => ({ ...c, locked: false, unlockText: '', ...over });
  const mountains: MountainCard[] = [
    open(pine, { unlockGhosts: 0, bestTime: 124.6 }),
    open(frost, { unlockGhosts: 4, bestTime: 118.2 }),
    open(ember, { unlockGhosts: 12, bestTime: 121.9 }),
    { ...sakura, unlockGhosts: 24, unlockText: 'Finish Old Run to unlock' },
    { ...lantern, unlockGhosts: 48, finale: true },
    { id: 'gablefall', name: 'Gablefall', tagline: 'A snowed-in town: ride its roofs down', biome: 'gablefall', locked: false, unlockText: '', best: 0, bestTime: 96.4, unlockGhosts: 8 },
    { id: 'oldrun', name: 'The Old Run', tagline: 'An old banked ice track through the forest', biome: 'glacier', locked: false, unlockText: '', best: 0, unlockGhosts: 18 },
    { id: 'gullhaven', name: 'Gullhaven', tagline: 'From the beacon to the harbour, on the wind', biome: 'blossom', locked: true, unlockText: 'Finish Sakura to unlock', best: 0, unlockGhosts: 32 },
  ];
  return { mountains, selected: 'frostfang', nextRung: null, twelve: null, ghostsPassed: 18 };
}

/** A returning player's title: ranks, medals, the name above you and the week's Cup. */
function ladderTitle(over: Partial<TitleModel> = {}): Partial<TitleModel> {
  return {
    mountains: titleModel().mountains.map((m) =>
      m.id === 'pinecrest'
        ? { ...m, bestTime: 141.3, rank: 19, rankOf: 37, medals: { stages: [3, 2, 1], run: 1 } }
        : m.id === 'frostfang'
          ? { ...m, bestTime: 109.8, rank: 1, rankOf: 37, top: true, medals: { stages: [3, 3, 3], run: 3 } }
          : m,
    ),
    nextRung: 'Next: SparkleCedar, 2:11.4, 1.6 s up',
    daily: { key: '2026-10-24', best: 8420, ready: true, medal: 2, streak: 3 },
    cup: { key: '2026-W45', week: 45, ready: true, mood: 'Blizzard', event: 'Yeti Crossing', best: 142.6, medal: 2 },
    ...over,
  };
}

const LADDER: NonNullable<ResultsModel['ladder']> = { rank: 19, of: 37, top: false, next: 'Next: SparkleCedar, 2:11.4, 1.6 s up', up: 0, medals: { stages: [3, 2, 0], run: 1 }, fresh: [], moment: null, topNow: false, gifts: 0 };
const STAGES: NonNullable<ResultsModel['stages']> = {
  rival: { name: 'Juniper', kind: 'grudge' },
  best: true,
  line: 'You lost 2.1 s to Juniper in Stage 2.',
  rows: [
    { name: 'Stage 1', seconds: 54.2, medal: 3, rival: 54.9, best: 55.0 },
    { name: 'Stage 2', seconds: 57.4, medal: 2, rival: 55.3, best: 55.4 },
    { name: 'Stage 3', seconds: 59.85, medal: 0, rival: 61.2, best: 63.9 },
  ],
};
/**
 * Round 8: the spine's part of the results (game/spineview.ts), built on the real Almanac: the bar from `xp0` to
 * `xp1`, the ticks that paid it, the cards opened, the stickers, the flame and the one button.
 */
function spine(o: { xp0: number; xp1: number; opened?: RewardCard[]; stickers?: StickerCard[]; primary?: PrimaryButtonView; streak?: number; swap?: boolean }): ResultsSpine {
  const before = rankBar(o.xp0);
  const after = rankBar(o.xp1);
  const paid = o.xp1 - o.xp0;
  const parts: Array<[string, number]> = [
    ['Finished', 0.22],
    ["Day's first run", 0.3],
    ['Medals', 0.17],
    ['Mission', 0.12],
    ['Set piece', 0.1],
    ['Passes', 0.09],
  ];
  return {
    ticks: parts.map(([label, k]) => ({ source: label.toLowerCase(), label, xp: Math.round(paid * k) })),
    before,
    after,
    opened: o.opened ?? [],
    stickers: o.stickers ?? [],
    flame: { lit: (o.streak ?? 0) > 0, streak: o.streak ?? 0, calendarDay: o.streak ?? 0, embered: false, emberEarned: false },
    contracts: { met: [], bonus: false, form: null, today: [], formNext: null },
    league: null,
    primary: o.primary ?? { kind: 'again', text: 'Run Again', sub: after.next ? `Page ${after.page + 1}: ${after.next.map((r) => r.name).join(', ')}: ${after.need} to go` : null, aria: 'Run Again' },
    swap: o.swap ? { id: 'drift-2', text: 'Drift for 400 m total' } : null,
  };
}
const STICKERS: StickerCard[] = [
  { id: 'p-mirror-lake', name: 'Mirror Lake, clean', mountain: 'pinecrest', group: 'variant', hint: '', frame: false },
  { id: 'trick-crane', name: 'Crane Fold', mountain: '', group: 'trick', hint: '', frame: false },
];
const REMATCH: PrimaryButtonView = { kind: 'rematch', text: 'Rematch Ansel', sub: '1.2 s behind', aria: 'Rematch Ansel, 1.2 s behind, run again' };

/** A finish as the app sends it now, with the ladder and the stage table. */
const FINISH: Partial<ResultsModel> = {
  score: 15862,
  distance: 4612,
  finishZ: 4500,
  finish: {
    seconds: 171.45,
    medal: 2,
    bestTime: 174.3,
    newBest: true,
    splits: [
      { name: 'Stage 1', seconds: 54.2, vsBest: -0.8 },
      { name: 'Stage 2', seconds: 111.6, vsBest: 1.2 },
      { name: 'Stage 3', seconds: 171.45, vsBest: -2.85 },
    ],
  },
  crashCause: '',
  crashKind: null,
  canRevive: false,
  ghosts: [
    { name: 'Rook', kind: 'pool', score: 17320, distance: 4630, time: 166.8, passed: false },
    { name: 'Ansel', kind: 'pool', score: 16700, distance: 4598, time: 170.3, passed: false },
    { name: 'Your best', kind: 'you', score: 14280, distance: 4588, time: 174.3, passed: true },
    { name: 'Juniper', kind: 'grudge', score: 15990, distance: 4621, time: 178.9, passed: true },
    { name: 'Mika', kind: 'pool', score: 15420, distance: 3120, passed: true },
    { name: 'Tove', kind: 'friend', score: 13010, distance: 2460, passed: true },
  ],
  ladder: LADDER,
  stages: STAGES,
  runAgainLabel: { text: 'Rematch Ansel', aria: 'Rematch Ansel, 1.2 s behind, run again' },
  spine: spine({ xp0: 2100, xp1: 2610, primary: REMATCH, streak: 3 }),
};

/** A save's first run: it ended at the first stage's line, 1,450 m down. */
const FIRST_LINE: Partial<ResultsModel> = {
  score: 4210,
  distance: 1566,
  finishZ: 1450,
  stageOnly: true,
  runs: 1,
  finish: { seconds: 52.3, medal: 0, bestTime: null, newBest: false, splits: [] },
  crashCause: '',
  crashKind: null,
  canRevive: false,
  canDouble: false,
  canChallenge: false,
  missions: [],
  best: 4210,
  newBest: false,
  ghosts: [
    { name: 'Nessa Lumen', kind: 'pool', score: 4900, distance: 4560, time: 51.2, passed: false },
    { name: 'Old Wren', kind: 'pool', score: 4700, distance: 4560, time: 52.1, passed: false },
    { name: 'Rosa Quill', kind: 'pool', score: 4100, distance: 4560, time: 53.4, passed: true },
    { name: 'Kestrel Hailstone', kind: 'pool', score: 3900, distance: 4560, time: 54.8, passed: true },
    { name: 'Igloo Nico', kind: 'pool', score: 3600, distance: 4560, time: 55.6, passed: true },
  ],
  ghostsPassed: 3,
  runAgainLabel: { text: 'The Full Run', aria: 'The full run of Pinecrest, down to the town' },
  nextUnlock: { kind: 'mountain', name: 'Frostfang Glacier', biome: 'glacier', from: 'pinecrest' } as ResultsModel['nextUnlock'],
};

function hudModel(over: Partial<HudModel> = {}): HudModel {
  return {
    score: 12480,
    distance: 1284,
    clock: 71.4,
    stage: { index: 0, of: 3, progress: 0.285 },
    wipeouts: null,
    lantern: { charge: 160, cells: 1, dashing: false, wards: 0, dashes: 0 },
    gifts: 37,
    combo: { active: true, pending: 1240, mult: 4, chain: 5, timer: 0.62 },
    speed: 21,
    nextGhost: { name: 'Mika', kind: 'pool', gap: 34 },
    place: { rank: 3, of: 7 },
    draft: 0.6,
    driftTier: 2,
    danger: { kind: 'avalanche', gap: 34 },
    mood: Mood.Blizzard,
    ...over,
  };
}

function resultsModel(over: Partial<ResultsModel> = {}): ResultsModel {
  return {
    score: 15862,
    distance: 2140,
    best: 14280,
    newBest: true,
    giftsEarned: 38,
    wallet: 1278,
    ghosts: [
      { name: 'Mika', kind: 'pool', score: 15420, distance: 1980, passed: true },
      { name: 'Your best', kind: 'you', score: 14280, distance: 1755, passed: true },
      { name: 'Juniper', kind: 'grudge', score: 15990, distance: 2310, passed: false },
      { name: 'Tove', kind: 'friend', score: 13010, distance: 1420, passed: true },
      { name: 'Ansel', kind: 'pool', score: 16700, distance: 2460, passed: false },
      { name: 'Rook', kind: 'pool', score: 17320, distance: 2604, passed: false },
    ],
    ghostsPassed: 3,
    missions,
    crashCause: 'Clipped a pine',
    bestCombo: 3420,
    perfects: 6,
    maxAir: 2.4,
    mountain: 'Pinecrest',
    mood: 'Blizzard',
    canRevive: true,
    canDouble: true,
    doubled: false,
    canChallenge: true,
    unlocked: [],
    ...over,
  };
}

const reveal = (moodId: Mood, ev: ChaosEvent | null) => {
  const mi = MOODS[moodId];
  return {
    mood: { id: mi.id, name: mi.name, rule: mi.rule },
    event: ev ? { id: ev, name: EVENTS[ev].name } : null,
    reel: MOODS.map((m) => m.name),
  };
};

// ---------------------------------------------------------------- The UI and a fake game

let screen: 'title' | 'run' | 'results' = 'title';
let results = resultsModel();
let live = 0;

const handlers: UIHandlers & UIMenuHandlers = {
  onRide: () => {
    log('onRide');
    startRun(true);
  },
  onRunAgain: () => {
    log('onRunAgain');
    ui.hideResults();
    startRun(true);
  },
  onRevive: () => {
    log('onRevive');
    window.setTimeout(() => {
      results = { ...results, canRevive: false };
      ui.updateResults(results);
    }, 400);
  },
  onDouble: () => {
    log('onDouble');
    window.setTimeout(() => {
      results = { ...results, doubled: true, canDouble: false, giftsEarned: results.giftsEarned * 2, wallet: results.wallet + results.giftsEarned };
      ui.updateResults(results);
    }, 400);
  },
  onChallenge: () => {
    log('onChallenge');
    ui.toast('Challenge link copied', 'info', 'Send it to a friend');
  },
  onHome: () => {
    log('onHome');
    goTitle();
  },
  onPause: (p) => {
    log(`onPause(${p})`);
    if (p) ui.showPause(settings);
    else ui.hidePause();
  },
  onRestart: () => {
    log('onRestart');
    ui.hidePause();
  },
  onSelectMountain: (id) => {
    log(`onSelectMountain(${id})`);
    selected = id;
    ui.showTitle(titleModel());
  },
  onDaily: () => log('onDaily'),
  onCup: () => log('onCup'),
  onSelectSled: (id) => {
    log(`onSelectSled(${id})`);
    sleds = sleds.map((s) => ({ ...s, equipped: s.id === id }));
    showGarage();
  },
  onBuySled: (id) => {
    log(`onBuySled(${id})`);
    const s = sleds.find((x) => x.id === id);
    if (!s) return;
    wallet -= s.price;
    sleds = sleds.map((x) => (x.id === id ? { ...x, owned: true } : { ...x, affordable: x.owned || x.price <= wallet }));
    showGarage();
  },
  onSettings: (s) => {
    settings = { ...settings, ...s };
    log(`onSettings(${JSON.stringify(s)})`);
  },
  onUiSound: () => undefined,
  onPaint: (id) => {
    log(`onPaint(${id})`);
    wearLook('paint', id);
  },
  onGarage: (shelf, id) => {
    log(`onGarage(${shelf}, ${id})`);
    wearLook(shelf, id);
  },
  onListenSound: (id) => log(`onListenSound(${id})`),
  onSwapMission: (id) => {
    log(`onSwapMission(${id})`);
    window.setTimeout(() => {
      results = { ...results, spine: results.spine ? { ...results.spine, swap: null } : null };
      ui.updateResults(results);
      ui.toast('Mission swapped', 'mission', 'Pass 2 ghosts in a tuck');
    }, 200);
  },
  onResultsBeat: (kind, i) => log(`onResultsBeat(${kind}, ${i})`),
  onOpenAlmanac: () => {
    log('onOpenAlmanac');
    ui.showAlmanac(almanacModel(spineD, SPINE_DAY));
  },
  onOpenAlbum: () => {
    log('onOpenAlbum');
    ui.showAlbum(albumModel(spineD));
  },
  onOpenSleds: () => showGarage(),
  onOpenSettings: () => ui.showSettings(settings),
};

// The garage's other shelves, as the game builds them (app.ts paintCards, garageShelves): the free item worn.
const looks: Record<'paint' | GarageShelfId, { owned: Set<string>; on: string }> = {
  paint: { owned: new Set(PAINTS.filter((p) => p.price === 0).map((p) => p.id)), on: PAINTS.find((p) => p.price === 0)?.id ?? PAINTS[0].id },
  scarf: { owned: new Set(['classic']), on: 'classic' },
  hat: { owned: new Set(['beanie']), on: 'beanie' },
  trail: { owned: new Set(SHELVES.trail.filter((t) => t.price === 0).map((t) => t.id)), on: SHELVES.trail.find((t) => t.price === 0)?.id ?? '' },
  sound: { owned: new Set(['runners']), on: 'runners' },
};
function paintCards(): PaintCard[] {
  const st = looks.paint;
  return PAINTS.map((p) => ({ id: p.id, name: p.name, hex: p.hex, price: p.price, owned: st.owned.has(p.id), on: st.on === p.id, affordable: wallet >= p.price }));
}
function shelves(): GarageShelf[] {
  return (['scarf', 'hat', 'trail', 'sound'] as const).map((id) => ({ id, items: SHELVES[id].map((i) => ({ id: i.id, name: i.name, blurb: i.blurb, price: i.price, owned: looks[id].owned.has(i.id), on: looks[id].on === i.id, affordable: wallet >= i.price })) }));
}
function showGarage(): void {
  // (Round 8: the Lantern Row from the spine save, three lit in Pinecrest's Old Town.)
  const d = spineD;
  d.gifts = wallet;
  d.lit = [0, 1, 2].map((i) => lanternId('pinecrest', i));
  ui.showSleds(sleds, wallet, paintCards(), shelves(), lanternRow(d, (m) => m === 'pinecrest' || m === 'frostfang'));
}
function wearLook(shelf: 'paint' | GarageShelfId, id: string): void {
  const st = looks[shelf];
  const price = shelf === 'paint' ? (PAINTS.find((p) => p.id === id)?.price ?? 0) : (SHELVES[shelf].find((i) => i.id === id)?.price ?? 0);
  if (!st.owned.has(id)) {
    if (wallet < price) return;
    wallet -= price;
    st.owned.add(id);
  }
  st.on = id;
  showGarage();
}

const ui = new UI(document.getElementById('app')!, handlers);
/** The live UI, for automation (window.__ui.toast(...) etc.). */
(window as unknown as { __ui: UI }).__ui = ui;

// The game owns Space/Enter for Ride and Run again, and P for pause. Simulate that here.
window.addEventListener('keydown', (e) => {
  log(`window keydown ${e.code}`);
  if (e.code === 'Space' || e.code === 'Enter') {
    if (ui.modal && screen !== 'results') return;
    if (screen === 'title') handlers.onRide();
    else if (screen === 'results') handlers.onRunAgain();
  } else if (e.code === 'KeyP' && screen === 'run') {
    handlers.onPause(!ui.modal);
  }
});

// Taps on empty scene space start a ride from the title (the overlay must let them through).
scene.addEventListener('pointerdown', () => {
  log('scene pointerdown (passed through)');
});

const rider = document.getElementById('rider')!;
function placeRider(): void {
  const r = rider.getBoundingClientRect();
  ui.setRiderScreen(r.left + r.width / 2, r.top + r.height / 2);
}
window.addEventListener('resize', placeRider);
placeRider();

function stopLive(): void {
  cancelAnimationFrame(live);
  live = 0;
}

/**
 * Round 8: a save part-way through its first weeks, for the spine's title corner and the books, read through the
 * game's own views (spineview.ts) so the Almanac's pages, the chapter and the album are the real ones.
 */
const SPINE_DAY = '2026-11-20';
function spineSave(o: { xp?: number; claimed?: number; stickers?: number; streak?: number; lastDay?: string; ember?: number; chapterXp?: number } = {}): SaveData {
  const d = defaultSave('Nico');
  d.runs = 24;
  d.gifts = wallet;
  d.rank = { xp: o.xp ?? 2610, claimed: o.claimed ?? 5 };
  const cat = albumCatalogue();
  const got: Record<string, number> = {};
  // Every third sticker of the first mountain and the tricks, as a few weeks of riding leave it.
  cat.filter((s, i) => i % 3 === 0 || s.group === 'trick').slice(0, o.stickers ?? 22).forEach((s, i) => (got[s.id] = i + 1));
  d.album = { got };
  d.flame = { last: o.lastDay ?? SPINE_DAY, streak: o.streak ?? 3, best: Math.max(5, o.streak ?? 3), ember: o.ember ?? 0, days: 9 };
  d.chapters = { [chapterKey(SPINE_DAY)]: { xp: o.chapterXp ?? 4200, claimed: 2 } };
  return d;
}
let spineD = spineSave();
function titleSpineOf(d: SaveData): TitleSpine {
  return titleSpine(d, SPINE_DAY, { week: '2026-W47', open: (m) => m === 'pinecrest' || m === 'frostfang' });
}

function goTitle(over: Partial<TitleModel> = {}): void {
  stopLive();
  screen = 'title';
  ui.hideHud();
  ui.hideResults();
  ui.hidePause();
  ui.closeMenus();
  ui.showTitle(titleModel(over));
}

function startRun(withReveal: boolean, moodId: Mood = Mood.Lantern, ev: ChaosEvent | null = ChaosEvent.Avalanche): void {
  screen = 'run';
  ui.hideTitle();
  ui.closeMenus();
  ui.showHud();
  const t0 = performance.now();
  const m = hudModel({ mood: moodId, danger: null, combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, draft: 0, driftTier: 0 });
  stopLive();
  const tick = (now: number) => {
    const t = (now - t0) / 1000;
    m.distance = t * 24;
    m.score = Math.round(m.distance * 9.7);
    m.gifts = Math.floor(t / 1.7);
    const cyc = t % 6;
    m.combo = { active: cyc > 1 && cyc < 5, pending: Math.round((cyc - 1) * 420), mult: 1 + Math.floor(Math.max(0, cyc - 1)), chain: 3, timer: 1 - ((cyc * 1.5) % 1) };
    m.draft = Math.max(0, Math.sin(t * 0.8));
    m.driftTier = cyc > 2 && cyc < 4 ? Math.min(3, 1 + Math.floor((cyc - 2) * 1.5)) : 0;
    m.nextGhost = { name: t % 10 < 5 ? 'Mika' : 'Juniper', kind: t % 10 < 5 ? 'pool' : 'grudge', gap: 40 - ((t * 6) % 70) };
    m.place = { rank: 3 + (Math.floor(t / 4) % 3), of: 7 };
    m.danger = t > 8 ? { kind: 'avalanche', gap: Math.max(8, 160 - (t - 8) * 14) } : null;
    ui.updateHud(m);
    live = requestAnimationFrame(tick);
  };
  live = requestAnimationFrame(tick);
  if (withReveal) void ui.reveal(reveal(moodId, ev)).then(() => log('reveal resolved'));
}

/**
 * A fixed HUD model, re-sent every frame like the game does (pass flashes expire on update). The model
 * is returned, so a scenario can change it later (a rank gain, a chase starting).
 */
function staticHud(over: Partial<HudModel> = {}): HudModel {
  stopLive();
  screen = 'run';
  ui.hideTitle();
  ui.showHud();
  const m = hudModel(over);
  ui.updateHud(m);
  const tick = () => {
    ui.updateHud(m);
    live = requestAnimationFrame(tick);
  };
  live = requestAnimationFrame(tick);
  return m;
}

// ?occ=1 outlines the cached ghost-tag occluder rects, to check them against the HUD.
if (params.get('occ') === '1') {
  const layer = document.createElement('div');
  layer.style.cssText = 'position:fixed;inset:0;z-index:99;pointer-events:none';
  document.body.append(layer);
  window.setInterval(() => {
    layer.replaceChildren();
    for (const r of ui.occluders()) {
      const b = document.createElement('div');
      b.style.cssText = `position:absolute;left:${r.x0}px;top:${r.y0}px;width:${r.x1 - r.x0}px;height:${r.y1 - r.y0}px;outline:1.5px solid #f0f;background:rgba(255,0,255,0.06)`;
      layer.append(b);
    }
  }, 120);
}

function showResults(over: Partial<ResultsModel> = {}): void {
  stopLive();
  screen = 'results';
  ui.hideTitle();
  ui.hideHud();
  results = resultsModel(over);
  ui.showResults(results);
}

function callouts(): void {
  const seq: Array<[string, number, number, 'normal' | 'big' | 'perfect' | 'lost']> = [
    ['Carve', 40, 1, 'normal'],
    ['Backflip', 320, 2, 'big'],
    ['Perfect landing', 310, 4, 'perfect'],
    ['Drift tier 2', 120, 4, 'normal'],
  ];
  seq.forEach(([l, p, mlt, tone], i) => window.setTimeout(() => ui.popStyle(l, p, mlt, tone), i * 260));
}

const quietHud: Partial<HudModel> = { combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, danger: null, draft: 0, driftTier: 0 };

/** A quiet HUD on a fresh run, for the onboarding hints. */
function hintRun(): HudModel {
  ui.hideHud();
  return staticHud({ ...quietHud });
}

// The rear-view mirror is WebGL in the game: here a painted stand-in fills the rect the HUD reports.
const mirrorStandIn = document.createElement('div');
mirrorStandIn.style.cssText =
  'position:fixed;z-index:5;pointer-events:none;display:none;border-radius:18px;background:linear-gradient(180deg,#9fb0de 0%,#4a5c9a 38%,#1d2a5a 62%,#e9e2ee 64%,#f6efe8 100%);box-shadow:inset 0 0 0 2px rgba(18,25,51,0.9),inset 0 0 0 3px rgba(111,195,255,0.5)';
document.body.append(mirrorStandIn);
// Every frame, like the world (contract C9: the rect never animates, but a banner can move the unit).
// The world draws the inset only once the chase is on, though the rect is out from the telegraph.
const followMirror = () => {
  const r = document.querySelector('.gs-hud.is-chased') ? ui.mirrorRect() : null;
  mirrorStandIn.style.display = r ? 'block' : 'none';
  if (r) Object.assign(mirrorStandIn.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
  requestAnimationFrame(followMirror);
};
requestAnimationFrame(followMirror);

const touchV: TouchVisual = { steer: null, action: null };

// ---------------------------------------------------------------- Beats (src/game/beats.ts)

const ghost = (name: string, kind: GhostKind = 'pool', dx = 1.5): GhostRef => ({ id: name.length * 7 + kind.length, name, kind, dx });
/** One frame's beats, the way the director hands them over. */
const beats = (...list: Beat[]): void => ui.beats(list);
/** A cash-in of `points` at `mult`, graded the way the director grades it (skill chain 6, given best). */
function bankBeat(points: number, mult: number, best = 0, bump = false): Beat {
  const tier: BankTier = bankTier(points, 6, best);
  return { type: 'bank', tick: 0, points, mult, origin: Math.round(points / mult), tier, header: bankHeader(points, tier, best), bump };
}
const passBeat = (g: GhostRef, word: PassWord, text: string, muted = false): Beat => ({ type: 'pass', tick: 0, ghost: g, word, text, first: true, chain: 0, ladder: 5, octave: false, gifts: 5, muted });
const quietCombo = { active: false, pending: 0, mult: 1, chain: 0, timer: 0 };
/** A HUD whose combo banks the moment the beat arrives (the meter drops as the figure takes over). */
function bankHud(): HudModel {
  const m = staticHud({ ...quietHud, combo: { active: true, pending: 1240, mult: 4, chain: 12, timer: 0.1, stake: 4960 } });
  return m;
}
function cashIn(m: HudModel, b: Beat, at: number): void {
  window.setTimeout(() => {
    if (b.type === 'bank') m.combo = { active: true, pending: b.origin, mult: b.mult, chain: 12, timer: 0.05, stake: b.points };
    window.setTimeout(() => {
      m.combo = { ...quietCombo };
      beats(b);
    }, 260);
  }, at);
}

const SCENARIOS: Record<string, () => void> = {
  title: () => goTitle(),
  'title-first': () => goTitle({ firstVisit: true }),
  // A save's first run ends at the first stage's line (game/shortrun.ts): what the title says of it.
  'title-short': () => goTitle({ firstVisit: true, goal: { kind: 'short' } as TitleModel['goal'] }),
  // The Twelve: the ladder open; nobody to duel yet; the King up; the last race; the crown.
  'title-twelve': () => {
    goTitle(ladderTitle());
    window.setTimeout(() => document.querySelector<HTMLElement>('[data-fk="t12-ladder"]')?.click(), 300);
  },
  'title-twelve-wait': () => goTitle(ladderTitle({ twelve: twelve(3, [0]) })),
  'title-twelve-king': () => goTitle(ladderTitle({ twelve: twelve(11, [0, 1, 2, 3, 4]) })),
  'title-twelve-final': () => goTitle(ladderTitle({ twelve: twelve(12, [0, 1, 2, 3, 4]) })),
  'title-twelve-crowned': () => goTitle(ladderTitle({ twelve: twelve(12, [0, 1, 2, 3, 4], true) })),
  // A returning player: ranks and medals on the cards, the name above you on Ride, the Cup by the Daily.
  'title-ladder': () => goTitle(ladderTitle()),
  // Round 9: the picker holding eight, three of them locked with what opens them.
  'title-eight': () => goTitle(eightTitle()),
  'title-cup-waiting': () => goTitle(ladderTitle({ cup: { key: '2026-W45', week: 45, ready: false, mood: 'Blizzard', event: null, best: 0, medal: 0 } })),
  'title-cup-picked': () => goTitle(ladderTitle({ selected: 'cup', nextRung: null, cup: { key: '2026-W45', week: 45, ready: true, mood: 'Glass Ice', event: 'Spirit Train', best: 0, medal: 0 } })),
  // The medal wall, opened.
  'title-medals': () => {
    goTitle(ladderTitle());
    window.setTimeout(() => document.querySelector<HTMLElement>('[data-fk="medals"]')?.click(), 300);
  },
  'title-challenge': () => goTitle({ challenge: { name: 'Mika', score: 15420, mountain: 'Frostfang' } }),
  'title-challenge-closed': () => goTitle({ challenge: { name: 'Mika', score: 15420, mountain: '', daily: true } }),
  'title-challenge-cup': () => goTitle({ selected: 'cup', challenge: { name: 'Mika', score: 15420, mountain: 'the Weekly Cup', distance: 4500, time: 171.4 } }),
  'title-challenge-cup-waiting': () => goTitle({ selected: 'cup', challenge: { name: 'Mika', score: 15420, mountain: 'the Weekly Cup', distance: 4500, time: 171.4, waiting: true } }),
  'title-missions': () => {
    goTitle();
    window.setTimeout(() => (document.querySelector('[data-fk="missions"]') as HTMLElement | null)?.click(), 450);
  },
  'title-touch': () => goTitle({ inputMode: 'touch' }),
  // A returning player with nothing yet: no zero chips, and the picked card says what it is like.
  'title-zero': () =>
    goTitle({
      wallet: 0,
      best: 0,
      mountains: titleModel().mountains.map((m) => ({ ...m, best: 0, locked: m.id !== 'pinecrest', unlockText: m.id === 'pinecrest' ? '' : `Finish ${m.id === 'frostfang' ? 'Pinecrest' : m.id === 'ember' ? 'Gablefall' : 'Old Run'} to unlock` })),
      daily: { key: '2026-10-24', best: 0, ready: true },
    }),
  hud: () => staticHud(),
  'hud-live': () => startRun(false, Mood.Haunted, null),
  'hud-grudge': () => staticHud({ nextGhost: { name: 'Juniper', kind: 'grudge', gap: -12 }, danger: { kind: 'avalanche', gap: 18 }, driftTier: 3, draft: 1 }),
  'hud-you': () => staticHud({ nextGhost: { name: 'Your best', kind: 'you', gap: 8 }, danger: null, combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, draft: 0, driftTier: 1, mood: Mood.None }),
  'hud-even': () => staticHud({ nextGhost: { name: 'Mika', kind: 'pool', gap: 0.8 }, danger: null }),
  'hud-behind': () => staticHud({ nextGhost: { name: 'Yusuf42', kind: 'pool', gap: -13 }, place: { rank: 1, of: 6 }, danger: null }),
  // Your own best run as the rival is "Your best" in gold-white (contract C7), whatever its name.
  'hud-you-named': () => staticHud({ ...quietHud, nextGhost: { name: 'Nico Sledsen', kind: 'you', gap: 2 }, place: { rank: 5, of: 7 } }),
  // A gained place: the numeral flips, the pill punches and flashes mint (every 1.6 s, 5th up to 1st).
  'rank-gain': () => {
    const m = staticHud({ ...quietHud, place: { rank: 5, of: 7 } });
    let r = 5;
    const step = () => {
      if (!ui.modal && screen === 'run' && r > 1) {
        r -= 1;
        m.place = { rank: r, of: 7 };
        window.setTimeout(step, 1600);
      }
    };
    window.setTimeout(step, 700);
  },
  // Two places at once, then one back: "5th of 7" reads "3rd ▲2" in mint, then "4th ▼1" dimmed, in
  // the "of 7" slot (the row never changes width).
  'rank-swing': () => {
    const m = staticHud({ ...quietHud, place: { rank: 5, of: 7 }, nextGhost: { name: 'Kai_on_Tour', kind: 'pool', gap: 6 } });
    window.setTimeout(() => (m.place = { rank: 3, of: 7 }), 700);
    window.setTimeout(() => (m.place = { rank: 4, of: 7 }), 2600);
  },
  'rank-first': () => staticHud({ ...quietHud, place: { rank: 1, of: 6 }, nextGhost: { name: 'bjorn.swoosh', kind: 'pool', gap: -9 } }),
  // Leading in a Blizzard with your best behind: the gap reads "7 m behind" in gold-white, your
  // best's own colour (contract C12: a number and a word, never a sign or a chevron).
  'rank-first-you': () => staticHud({ ...quietHud, place: { rank: 1, of: 7 }, nextGhost: { name: 'Nico Sledsen', kind: 'you', gap: -7 }, mood: Mood.Blizzard }),
  // Slipstream charge: two of five lit (ink-grey unlit chevrons, mint lit ones), then the full state
  // (a mint-filled pill). Slipstream ticks never get a callout line while the pill names them.
  'draft-pill': () => {
    const m = staticHud({ ...quietHud, draft: 0.4, combo: { active: true, pending: 40, mult: 1, chain: 1, timer: 0.9 } });
    ui.popStyle('Draft', 40, 1, 'normal');
    window.setTimeout(() => (m.draft = 1), 1800);
  },
  // Night moods: navy pills get a moon-blue hairline so their edges hold on a navy sky.
  'night-pills': () => {
    staticHud({ ...quietHud, mood: Mood.Lantern, draft: 1, place: { rank: 2, of: 7 }, nextGhost: { name: 'Kai_on_Tour', kind: 'pool', gap: 6 } });
    ui.toast('Mission complete', 'mission', 'Land 5 perfect stomps');
  },
  // One move at x1: the total shows over the timer with no "x1" chip, and the line names the move
  // without repeating its number ("+120" over "BOOSTED POP"); a second move brings the line's own back.
  'combo-single': () => {
    const m = staticHud({ ...quietHud, combo: { active: true, pending: 120, mult: 1, chain: 1, timer: 0.9 } });
    ui.popStyle('Boosted pop', 120, 1, 'normal');
    window.setTimeout(() => {
      m.combo = { active: true, pending: 160, mult: 1, chain: 2, timer: 0.95 };
      ui.popStyle('Carve', 40, 1, 'normal');
    }, 1500);
  },
  callouts: () => {
    staticHud({ combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, danger: null, draft: 0, driftTier: 0 });
    callouts();
  },
  // Repeats merge into one callout ("SLIPSTREAM", count pips, "+28": never "x3", which is the combo
  // multiplier's; the sim's "Draft" renamed at display time); empty and "0" labels never render.
  'callouts-merge': () => {
    staticHud(quietHud);
    ui.popStyle('', 50, 1, 'normal');
    ui.popStyle('0', 50, 1, 'normal');
    [8, 9, 11].forEach((p, i) => window.setTimeout(() => ui.popStyle('Draft', p, 2, 'normal'), i * 180));
  },
  // One landing fires several style events in the same frame: a perfect landing becomes one stamp
  // beside the rider, the flip folded into its sub-line and the air tick into the combo total.
  'callouts-landing': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 1203, mult: 2, chain: 3, timer: 0.8 }, nextGhost: { name: 'Brave Rhea', kind: 'pool', gap: 1 }, place: { rank: 5, of: 6 } });
    ui.popStyle('Air', 113, 1, 'normal');
    ui.popStyle('Backflip', 600, 2, 'big');
    ui.popStyle('Perfect landing', 490, 2, 'perfect');
  },
  // A late stomp: the clean landing line shows for a moment, then the perfect stamp takes it back.
  'callouts-late-stomp': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 980, mult: 3, chain: 7, timer: 0.9 } });
    ui.popStyle('360', 300, 3, 'big');
    ui.popStyle('Clean landing', 80, 3, 'normal');
    window.setTimeout(() => ui.popStyle('Perfect landing', 250, 3, 'perfect'), 80);
  },
  // A plain stomp, no tricks: the stamp alone.
  'callouts-perfect': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 250, mult: 1, chain: 1, timer: 1 } });
    ui.popStyle('Perfect landing', 250, 1, 'perfect');
  },
  // During a chase: one callout line above the mirror, and the stamp under the unit.
  'callouts-chase': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 1203, mult: 2, chain: 3, timer: 0.5 }, danger: { kind: 'avalanche', gap: 31 } });
    ui.popStyle('Slipstream', 40, 2, 'normal');
    ui.popStyle('Deep carve', 120, 2, 'normal');
    window.setTimeout(() => {
      ui.popStyle('Backflip', 600, 2, 'big');
      ui.popStyle('Perfect landing', 490, 2, 'perfect');
    }, 500);
  },
  // A banner during a chase: the combo steps into the callout line, never into the mirror.
  'callouts-chase-band': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 1203, mult: 2, chain: 3, timer: 0.5 }, danger: { kind: 'avalanche', gap: 24 } });
    ui.warn('Avalanche! Outrun it', ChaosEvent.Avalanche);
    ui.popStyle('Deep carve', 120, 2, 'normal');
  },
  // The same burst while a banner holds the band: the race row fades, the second tier steps down.
  'callouts-band': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 1203, mult: 2, chain: 3, timer: 0.8 } });
    ui.warn('Avalanche! Outrun it', ChaosEvent.Avalanche);
    ui.popStyle('Backflip', 600, 2, 'big');
    ui.popStyle('Perfect landing', 490, 2, 'perfect');
  },
  // A pass flashes in the race row while a landing pays out under the combo: still two tiers.
  'callouts-pass': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 1203, mult: 2, chain: 3, timer: 0.8 }, place: { rank: 2, of: 7 } });
    ui.ghostPass('Mika', 'pool', true);
    ui.popStyle('Draft', 40, 1, 'normal');
    ui.popStyle('Backflip', 600, 2, 'big');
  },
  lost: () => {
    staticHud({ combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, danger: null });
    ui.popStyle('Combo lost', 1240, 4, 'lost');
  },
  bank: () => {
    staticHud({ danger: null });
    window.setTimeout(() => {
      ui.updateHud(hudModel({ danger: null, combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 } }));
      ui.comboBank(4960, 4);
    }, 300);
  },
  toasts: () => {
    staticHud({ combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, danger: null });
    ui.toast('Mission complete', 'mission', 'Land 5 perfect stomps');
    window.setTimeout(() => ui.toast('+5 gifts', 'gift', 'Gift gate'), 150);
    window.setTimeout(() => ui.toast('Juniper is out for revenge', 'grudge'), 300);
  },
  'toasts-2': () => {
    staticHud({ combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, danger: null });
    ui.toast('Mika is on your tail', 'ghost', 'Draft to gain');
    window.setTimeout(() => ui.toast('Thin ice ahead', 'warn'), 150);
    window.setTimeout(() => ui.toast('No ad available right now', 'info'), 300);
  },
  'results-doubled': () => showResults({ doubled: true, canDouble: false, giftsEarned: 76, canRevive: false }),
  // A finish: the time is the hero, with the place, the medal, the style score and the splits, and the
  // order reads times for finishers and metres for the rest.
  'results-finish': () =>
    showResults({
      score: 15862,
      distance: 4612,
      finishZ: 4500,
      finish: {
        seconds: 171.45,
        medal: 2,
        bestTime: 174.3,
        newBest: true,
        splits: [
          { name: 'Stage 1', seconds: 54.2, vsBest: -0.8 },
          { name: 'Stage 2', seconds: 111.6, vsBest: 1.2 },
          { name: 'Stage 3', seconds: 171.45, vsBest: -2.85 },
        ],
      },
      crashCause: '',
      crashKind: null,
      canRevive: false,
      ghosts: [
        { name: 'Rook', kind: 'pool', score: 17320, distance: 4630, time: 166.8, passed: false },
        { name: 'Ansel', kind: 'pool', score: 16700, distance: 4598, time: 170.3, passed: false },
        { name: 'Your best', kind: 'you', score: 14280, distance: 4588, time: 174.3, passed: true },
        { name: 'Juniper', kind: 'grudge', score: 15990, distance: 4621, time: 178.9, passed: true },
        { name: 'Mika', kind: 'pool', score: 15420, distance: 3120, passed: true },
        { name: 'Tove', kind: 'friend', score: 13010, distance: 2460, passed: true },
      ],
    }),
  // A save's first run, the short one (game/shortrun.ts): third of six at the first line, then won.
  'results-line': () => showResults(FIRST_LINE),
  'results-line-win': () => showResults({ ...FIRST_LINE, ghosts: (FIRST_LINE.ghosts ?? []).map((g) => ({ ...g, time: (g.time ?? 0) + 2, passed: true })) }),
  // The ladder beside the card, and the stage table folded under the race.
  'results-ladder': () => showResults(FINISH),
  // The moment (round 7): a win, and a duel of The Twelve won, lost, opening Lanternfall, and the crown.
  'results-win': () => showResults({ ...FINISH, ghosts: (FINISH.ghosts ?? []).map((g) => (typeof g.time === 'number' && g.time < 171.45 ? { ...g, time: g.time + 9, passed: true } : g)) }),
  'results-duel': () =>
    showResults({
      ...{ ...FINISH, ghosts: (FINISH.ghosts ?? []).map((g) => (typeof g.time === 'number' && g.time < 171.45 ? { ...g, time: g.time + 9, passed: true } : g)) },
      twelve: { tone: 'fell', line: 'Bram Oakhollow falls. 3 of 12 beaten.', rider: { key: 'bram', name: 'Bram Oakhollow', hat: 'antlers', emblem: 'leaf', accent: '#CFE8B8' }, says: 'Good on you.', beaten: 3, of: 12, gifts: 40 },
      runAgainLabel: { text: 'Duel Juno Vale', aria: 'Duel Juno Vale, run again' },
    }),
  'results-duel-lost': () =>
    showResults({
      ...FINISH,
      finish: { ...FINISH.finish!, newBest: false },
      twelve: { tone: 'held', line: 'Old Wren held you off by 1.2 s.', rider: { key: 'wren', name: 'Old Wren', hat: 'stovepipe', emblem: 'bell', accent: '#E6E0C8' }, says: 'Patience, child.', beaten: 2, of: 12, gifts: 0 },
      runAgainLabel: { text: 'Rematch Old Wren', aria: 'Duel Old Wren, run again' },
    }),
  'results-duel-opens': () =>
    showResults({
      ...{ ...FINISH, ghosts: (FINISH.ghosts ?? []).map((g) => (typeof g.time === 'number' && g.time < 171.45 ? { ...g, time: g.time + 9, passed: true } : g)) },
      twelve: { tone: 'fell', line: 'Mila Frost falls. Lanternfall is open.', rider: { key: 'mila', name: 'Mila Frost', hat: 'hood', emblem: 'snowflake', accent: '#BFE6FF' }, says: 'Well ridden.', beaten: 11, of: 12, gifts: 40 },
      unlocked: ['Lanternfall'],
      unlockedMountains: [{ id: 'lanternfall', name: 'Lanternfall', biome: 'lantern', tagline: 'Where the spirit lights come from' }],
    }),
  'results-crowned': () =>
    showResults({
      ...{ ...FINISH, ghosts: (FINISH.ghosts ?? []).map((g) => (typeof g.time === 'number' && g.time < 171.45 ? { ...g, time: g.time + 9, passed: true } : g)) },
      mountain: 'Lanternfall',
      twelve: { tone: 'crowned', line: 'All twelve beaten in one race. The crown is yours.', rider: null, says: null, beaten: 12, of: 12, gifts: 200 },
    }),
  // Climbing: the name beaten, the new rank, what it paid, and a medal landing.
  'results-climb': () =>
    showResults({
      ...FINISH,
      ladder: { ...LADDER, rank: 16, up: 3, fresh: [0], medals: { stages: [3, 2, 0], run: 1 }, moment: 'Beat KestrelHailstone and 2 more. Gold on Stage 1.', gifts: 40 },
      raceLine: { text: '0.4 s from gold in Stage 2.', tone: 'medal' },
    }),
  // The top of the ladder: the real achievement.
  'results-top': () =>
    showResults({
      ...FINISH,
      ladder: { ...LADDER, rank: 1, top: true, next: null, up: 1, medals: { stages: [3, 3, 3], run: 3 }, fresh: [2, 3], moment: 'Top of the Pinecrest ladder. All 36 riders beaten.', topNow: true, gifts: 175 },
      runAgainLabel: { text: 'Rematch your best', aria: 'Rematch your best, run again' },
    }),
  // A wreck that still took a stage gold: the card is a wreck's, the strip says what it earned.
  'results-wreck-medal': () =>
    showResults({
      score: 9120,
      distance: 3212,
      finishZ: 4500,
      newBest: false,
      canRevive: false,
      crashCause: 'Hugged a tree',
      crashKind: 'tree',
      ghosts: [
        { name: 'Rook', kind: 'pool', score: 17320, distance: 4630, time: 166.8, passed: false },
        { name: 'Mika', kind: 'pool', score: 8420, distance: 2980, passed: true },
        { name: 'Tove', kind: 'friend', score: 13010, distance: 2460, passed: true },
      ],
      raceLine: { text: 'You lost 2.1 s to Rook in Stage 1.', tone: 'rung' },
      ladder: { ...LADDER, rank: 33, next: 'Next: ida_runs, 2:29.7', fresh: [0], medals: { stages: [3, 0, 0], run: 0 }, moment: 'Gold on Stage 1.', gifts: 50 },
      stages: { rival: { name: 'Rook', kind: 'pool' }, best: false, line: 'You lost 2.1 s to Rook in Stage 1.', rows: [{ name: 'Stage 1', seconds: 54.2, medal: 3, rival: 52.1, best: null }] },
      runAgainLabel: { text: 'Race ida_runs', aria: 'Race ida_runs, run again' },
    }),
  // A finish with no field: the card stands on its own.
  'results-finish-solo': () =>
    showResults({
      score: 15862,
      distance: 4612,
      finishZ: 4500,
      finish: { seconds: 171.45, medal: 0, bestTime: null, newBest: true, splits: [{ name: 'Stage 1', seconds: 54.2, vsBest: null }, { name: 'Stage 2', seconds: 111.6, vsBest: null }, { name: 'Stage 3', seconds: 171.45, vsBest: null }] },
      crashCause: '',
      crashKind: null,
      canRevive: false,
      ghosts: [],
    }),
  // Wrecked behind a finisher: rows read a time above you and metres beside you.
  'results-short': () =>
    showResults({
      score: 9120,
      distance: 3212,
      finishZ: 4500,
      newBest: false,
      canRevive: false,
      crashCause: 'Hugged a tree',
      crashKind: 'tree',
      ghosts: [
        { name: 'Rook', kind: 'pool', score: 17320, distance: 4630, time: 166.8, passed: false },
        { name: 'Mika', kind: 'pool', score: 8420, distance: 2980, passed: true },
        { name: 'Tove', kind: 'friend', score: 7010, distance: 2460, passed: true },
      ],
    }),
  pass: () => {
    staticHud({ combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, danger: null });
    ui.ghostPass('Mika', 'pool', true);
  },
  'pass-grudge': () => {
    staticHud({ combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, danger: null });
    ui.ghostPass('Juniper', 'grudge', true);
  },
  // Being passed is quiet: "<name> passed you" a step smaller, no glow, for about a second, and the
  // place ticks down (the numeral drops in and a dim down-arrow and "1" stand after it) once the
  // standings settle.
  'passed-by': () => {
    const m = staticHud({ combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, danger: null, place: { rank: 4, of: 6 } });
    window.setTimeout(() => {
      ui.ghostPass('Brave Rhea', 'pool', false);
      m.place = { rank: 5, of: 6 };
    }, 400);
  },
  'passed-by-grudge': () => {
    const m = staticHud({ ...quietHud, place: { rank: 2, of: 7 } });
    window.setTimeout(() => {
      ui.ghostPass('Juniper', 'grudge', false);
      m.place = { rank: 3, of: 7 };
    }, 400);
  },
  // The overtake frame the critics saw: a combo while slipstreaming, a ghost getting past you, then a
  // perfect landing with a backflip. The stamp is the headline (the stamp's sub-line labels each
  // number); a pass in its beat waits and flashes in the race row once it has gone.
  'overtake-frame': () => {
    const m = staticHud({ ...quietHud, combo: { active: true, pending: 1243, mult: 2, chain: 6, timer: 0.9 }, place: { rank: 4, of: 6 }, draft: 1, nextGhost: { name: 'MarmotMateo', kind: 'pool', gap: 2.4 } });
    ui.popStyle('Draft', 40, 2, 'normal');
    window.setTimeout(() => {
      ui.ghostPass('Brave Rhea', 'pool', false);
      m.place = { rank: 5, of: 6 };
    }, 300);
    window.setTimeout(() => {
      ui.popStyle('Air', 113, 2, 'normal');
      ui.popStyle('Backflip', 600, 2, 'big');
      ui.popStyle('Perfect landing', 490, 2, 'perfect');
      ui.popStyle('Draft', 8, 2, 'normal');
    }, 600);
  },
  // A big landing: three parts break onto two sub-lines, "PERFECT +490" over the tricks.
  'callouts-landing-big': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 2480, mult: 3, chain: 6, timer: 0.9 } });
    ui.popStyle('Spin 540', 450, 3, 'big');
    ui.popStyle('Double Backflip', 1200, 3, 'big');
    ui.popStyle('Perfect landing', 490, 3, 'perfect');
  },
  // Your own best run passing you, and you passing it (contract C7): never your own name.
  'passed-by-you': () => {
    staticHud({ ...quietHud, nextGhost: { name: 'Nico Sledsen', kind: 'you', gap: -1 } });
    ui.ghostPass('Nico Sledsen', 'you', false);
  },
  'pass-you': () => {
    staticHud({ ...quietHud, place: { rank: 4, of: 7 } });
    ui.ghostPass('Nico Sledsen', 'you', true);
  },
  // A pass and a perfect landing together: one message per beat. The stamp lands, and the pass that
  // started flashing in the same beat steps back and flashes once the stamp has gone.
  'pass-landing': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 1203, mult: 2, chain: 3, timer: 0.8 }, place: { rank: 4, of: 7 } });
    ui.ghostPass('Mika', 'pool', true);
    ui.popStyle('Backflip', 600, 2, 'big');
    ui.popStyle('Perfect landing', 490, 2, 'perfect');
  },
  // A stamp already up when you pass someone holds; the pass waits and flashes after it, and a ghost
  // getting past you in the same moment waits behind that pass.
  'landing-pass': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 1203, mult: 2, chain: 3, timer: 0.8 }, place: { rank: 4, of: 7 } });
    ui.popStyle('Perfect landing', 490, 2, 'perfect');
    window.setTimeout(() => ui.ghostPass('Mika', 'pool', true), 500);
    window.setTimeout(() => ui.ghostPass('Brave Rhea', 'pool', false), 700);
  },
  // The game sends the grudge toast and the grudge pass in the same tick: one banner, one sub-line.
  'pass-grudge-settled': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 640, mult: 3, chain: 4, timer: 0.7 } });
    ui.toast('Grudge settled', 'grudge', '+10 gifts');
    ui.ghostPass('Juniper', 'grudge', true);
  },
  // Priority queue: a pass beats "passed you", bad news during a celebration is dropped, the mission
  // toast waits its turn, and an event telegraph cuts in (the celebration comes back after it).
  queue: () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 640, mult: 3, chain: 4, timer: 0.7 } });
    ui.ghostPass('Ansel', 'pool', false);
    window.setTimeout(() => ui.ghostPass('Mika', 'pool', true), 300);
    window.setTimeout(() => ui.ghostPass('Rook', 'pool', false), 500);
    window.setTimeout(() => ui.toast('Mission complete', 'mission', 'Pass 3 ghosts'), 600);
    window.setTimeout(() => ui.warn('Avalanche! Outrun it', ChaosEvent.Avalanche), 900);
  },
  reveal: () => startRun(true, Mood.Blizzard, null),
  'reveal-lantern': () => startRun(true, Mood.Lantern, ChaosEvent.Avalanche),
  'reveal-comet': () => startRun(true, Mood.Comet, null),
  'reveal-haunted': () => startRun(true, Mood.Haunted, null),
  // Avalanche meter at three gaps: far (just started, with its "Avalanche" tag the first time in a
  // run), closing, and urgent (under 20 m: the bar and the rider badge pulse).
  'danger-far': () => {
    ui.hideHud();
    staticHud({ ...quietHud, danger: { kind: 'avalanche', gap: 45 } });
  },
  'danger-mid': () => staticHud({ ...quietHud, danger: { kind: 'avalanche', gap: 28 }, driftTier: 2, draft: 0.6 }),
  // A chase starting: the telegraph, then the mirror, its nameplate and the meter, all in their slot
  // from the chase's first frame (contract C9). The wall then closes from 45 m.
  'danger-chase': () => {
    ui.hideHud();
    const m = staticHud({ ...quietHud, combo: { active: true, pending: 640, mult: 2, chain: 3, timer: 0.9 } });
    ui.warn('Avalanche! Outrun it', ChaosEvent.Avalanche);
    const t0 = performance.now() + 3000;
    const step = () => {
      const t = (performance.now() - t0) / 1000;
      if (screen !== 'run') return;
      if (t >= 0) m.danger = { kind: 'avalanche', gap: Math.max(6, 45 - t * 3.2) };
      window.setTimeout(step, 50);
    };
    step();
  },
  'danger-urgent': () => staticHud({ ...quietHud, danger: { kind: 'avalanche', gap: 9 }, driftTier: 1 }),
  // Under 25 m the mirror's rim pulses in a dark hazard tone; under 12 m the bottom edge darkens too.
  'danger-near': () => staticHud({ ...quietHud, danger: { kind: 'avalanche', gap: 21 } }),
  'reveal-event': () => startRun(true, Mood.GlassIce, ChaosEvent.Yeti),
  'reveal-plain': () => startRun(true, Mood.None, ChaosEvent.GiftStorm),
  'warn-avalanche': () => {
    staticHud({ combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, danger: null });
    ui.warn('Avalanche! Outrun it', ChaosEvent.Avalanche);
  },
  'warn-yeti': () => {
    staticHud({ combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, danger: null });
    ui.warn('Yeti crossing ahead', ChaosEvent.Yeti);
  },
  'warn-gifts': () => {
    staticHud({ combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, danger: null });
    ui.warn('Gift storm incoming', ChaosEvent.GiftStorm);
  },
  'warn-train': () => {
    staticHud({ combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, danger: null });
    ui.warn('Spirit train! Draft them', ChaosEvent.GhostTrain);
  },
  // Hints start a fresh run (the HUD reopens), since a move already done this run keeps its hint away.
  'hint-steer': () => {
    hintRun();
    ui.hint('steer', mode);
  },
  'hint-crouch': () => {
    hintRun();
    ui.hint('crouch', mode);
  },
  'hint-drift': () => {
    hintRun();
    ui.hint('drift', mode);
  },
  'hint-pop': () => {
    hintRun();
    ui.hint('pop', mode);
  },
  'hint-stomp': () => {
    hintRun();
    ui.hint('stomp', mode);
  },
  'hint-draft': () => {
    hintRun();
    ui.hint('draft', mode);
  },
  // Round 8: the lantern's lesson (on a phone it points at the lantern button), and the grab's correction.
  'hint-dash': () => {
    const m = hintRun();
    m.lantern = { charge: 220, cells: 2, dashing: false, wards: 0, dashes: 0 };
    ui.updateHud(m);
    ui.hint('dash', mode);
  },
  'hint-flipspin': () => {
    hintRun();
    ui.hint('flipSpin', mode);
  },
  // Round 8's named tricks on the callout line: the longest names, "New" the first time in a run.
  'tricks-long': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 4200, mult: 4, chain: 6, timer: 0.9 } });
    ui.popStyle('New Lamppost Swing 720', 2400, 4, 'big');
    window.setTimeout(() => ui.popStyle('Late Crosswind', 1500, 4, 'big'), 300);
  },
  // A perfect landing that names two long tricks: the stamp's sub-line wraps inside the stamp, on the screen.
  'stamp-long': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 5400, mult: 4, chain: 7, timer: 0.9 } });
    ui.popStyle('Paper Wheel 360', 1800, 4, 'big');
    ui.popStyle('Lamppost Swing 720', 2400, 4, 'big');
    ui.popStyle('Perfect landing', 1200, 4, 'perfect');
  },
  // The player starts drifting while "Hold while turning to drift" is up: it goes at once, and does not
  // come back this run when the game asks for it again after the drift's release.
  'hint-drift-done': () => {
    const m = hintRun();
    ui.hint('drift', mode);
    window.setTimeout(() => (m.driftTier = 1), 1500);
    window.setTimeout(() => {
      m.driftTier = 0;
      ui.hint(null, mode, false);
      ui.hint('drift', mode, false);
    }, 2600);
  },
  // Touch: the player steers and drifts while the zones are up; the outlines fade out for good.
  'hint-learn': () => {
    hintRun();
    ui.hint('drift', mode, false);
    window.setTimeout(() => ui.hint('drift', mode, true), 1500);
    window.setTimeout(() => ui.hint('pop', mode), 3200);
  },
  // Stress cases: long names and copy everywhere they can appear, to catch overflow and truncation.
  'title-long': () =>
    goTitle({
      challenge: { name: 'Maximilian the Unstoppable', score: 1234567, mountain: 'Sakura Ridge Night Descent' },
      sledName: 'Lodge Toboggan Deluxe Edition',
      mountains: titleModel().mountains.map((m, i) => (i === 0 ? { ...m, name: 'Pinecrest Grand Traverse', best: 1234567 } : m)),
      missions: [{ text: 'Pass 3 ghosts in a single run without crashing into anything at all', progress: 1, target: 3, reward: 1200, done: false, justCompleted: false }, ...missions],
    }),
  'hud-long': () => {
    staticHud({ score: 12345678, distance: 123456, gifts: 12345, nextGhost: { name: 'Maximilian the Unstoppable', kind: 'friend', gap: 1234 }, place: { rank: 12, of: 14 } });
    ui.toast('Mission complete: pass three ghosts in a single run without crashing', 'mission', 'Pass 3 ghosts in one run, reward 40 gifts');
    ui.ghostPass('Maximilian the Unstoppable', 'friend', true);
  },
  results: () => showResults(),
  // ------------------------------------------------------------ Round 8: the spine on the title, and the books
  // The corner: the flame (lit today, day 3), Rider Rank's card toward page 6, the album's count, the day's news.
  'title-spine': () => {
    spineD = spineSave();
    goTitle(ladderTitle({ spine: titleSpineOf(spineD) }));
  },
  // A returning player who has not ridden today: the flame hollow, the ember held, the news line on the ember.
  'title-spine-risk': () => {
    spineD = spineSave({ lastDay: '2026-11-18', ember: 1, streak: 6 });
    goTitle(ladderTitle({ spine: titleSpineOf(spineD) }));
  },
  // The flame's calendar open.
  'title-flame': () => {
    spineD = spineSave({ streak: 4 });
    goTitle(ladderTitle({ spine: titleSpineOf(spineD) }));
    document.querySelector<HTMLElement>('[data-fk="flame"]')?.click();
  },
  // A first week: page 1, no album yet (it opens on page 3), the flame on day 1.
  'title-spine-early': () => {
    spineD = spineSave({ xp: 420, claimed: 1, stickers: 0, streak: 1 });
    spineD.album = undefined;
    goTitle({ spine: titleSpineOf(spineD) });
  },
  almanac: () => {
    spineD = spineSave();
    goTitle(ladderTitle({ spine: titleSpineOf(spineD) }));
    handlers.onOpenAlmanac?.();
  },
  // Round 9 (U4): the Long Night once the three new mountains are in, sixteen legs (eight, then the same mirrored), on
  // the eight-mountain title: its block in the Progress room, its depth, its Ride.
  'night-sixteen': () => {
    spineD = spineSave();
    const sp = titleSpineOf(spineD);
    goTitle({ ...eightTitle(), spine: { ...sp, longNight: { legs: 16, best: { legs: 11, z: 2340 } } } });
    window.setTimeout(() => document.querySelector<HTMLElement>('[data-fk="door-progress"]')?.click(), 400);
  },
  // Round 9 (U4): the beat between two legs, deep in a sixteen-leg night (the twelfth leg, a mountain mirrored).
  'night-beat-sixteen': () => {
    goTitle(eightTitle());
    ui.hideTitle();
    void import('./nightbeat').then((nb) => nb.showNightBeat(document.body, { n: 12, of: 16, mountain: 'Gablefall', mirror: true, mood: 'Blizzard', event: 'Avalanche', lantern: 0.62, getUps: 2, charms: ['Kite String', 'Bark Skin'] }, false, () => log('night beat done')));
  },
  album: () => {
    spineD = spineSave({ stickers: 40 });
    goTitle(ladderTitle({ spine: titleSpineOf(spineD) }));
    handlers.onOpenAlbum?.();
  },

  // ------------------------------------------------------------ Round 8: the results as a sequence (sequence.ts)
  // Each plays its five seconds; a tap or a key lands it. ?view=details opens Details on any results scenario.
  // A first run: a page turned (0 to 1), its reward turned over, the button Run Again with the next page as its line.
  'seq-first': () =>
    showResults({
      ...FINISH,
      ladder: null,
      stages: null,
      finish: { ...FINISH.finish!, newBest: true, bestTime: null, medal: 1 },
      runAgainLabel: { text: 'Run Again', aria: 'Run Again' },
      spine: spine({ xp0: 0, xp1: 420, opened: rankBar(0).next ?? [], streak: 1 }),
    }),
  // A rematch: third, 1.2 s behind Ansel, no page turned, nothing opened.
  'seq-rematch': () => showResults(FINISH),
  // A big one: a page turned, a mountain opened, two rewards and two stickers (the last slot says how many more).
  'seq-turn': () =>
    showResults({
      ...FINISH,
      unlockedMountains: [{ id: 'ember', name: 'Ember Peak', biome: 'volcanic', tagline: 'Ash snow over a lava glow' }],
      runAgainLabel: { text: 'Run Again', aria: 'Run Again' },
      spine: spine({ xp0: 1900, xp1: 2400, opened: [...(rankBar(1900).next ?? []), { kind: 'gifts', name: '150 gifts', page: 5, chapter: null }], stickers: STICKERS, streak: 4 }),
    }),
  // Two cards, no mountain: a page turned with its reward, and a sticker.
  'seq-cards': () =>
    showResults({
      ...FINISH,
      runAgainLabel: { text: 'Run Again', aria: 'Run Again' },
      spine: spine({ xp0: 1500, xp1: 1700, opened: rankBar(1500).next ?? [], stickers: STICKERS.slice(0, 1), streak: 2 }),
    }),
  // A wreck with both ad offers up and a mission 12 m short as the button.
  'seq-wreck': () =>
    showResults({
      runAgainLabel: { text: 'Finish the mission', aria: 'Finish the mission, Ride 800 m in one run, 12 m short, run again' },
      finishZ: 4500,
      spine: spine({ xp0: 640, xp1: 900, primary: { kind: 'mission', text: 'Finish the mission', sub: 'Ride 800 m in one run: 12 m short', aria: 'Finish the mission' }, swap: true }),
    }),
  // The longest label the spine names: a duel of The Twelve.
  'seq-duel': () =>
    showResults({
      ...FINISH,
      runAgainLabel: { text: 'Next Duel: Bram Oakhollow', aria: 'Duel Bram Oakhollow' },
      spine: spine({ xp0: 3400, xp1: 3990, primary: { kind: 'duel', text: 'Next Duel: Bram Oakhollow', sub: 'Time to beat 2:09.2', aria: 'Duel Bram Oakhollow' } }),
    }),
  // First place: clear of second, the button today's Daily.
  'seq-win': () =>
    showResults({
      ...FINISH,
      ghosts: (FINISH.ghosts ?? []).map((g) => (typeof g.time === 'number' && g.time < 171.45 ? { ...g, time: g.time + 9, passed: true } : g)),
      runAgainLabel: { text: "Today's Daily", aria: "Ride today's Daily" },
      spine: spine({ xp0: 2700, xp1: 3300, primary: { kind: 'daily', text: "Today's Daily", sub: 'Keep the flame lit', aria: "Ride today's Daily" }, streak: 6 }),
    }),
  'results-plain': () =>
    showResults({ newBest: false, score: 9120, canRevive: false, canDouble: false, canChallenge: false, crashCause: 'Hit a rock', mood: '', missions: missions.map((m) => ({ ...m, justCompleted: false })), unlocked: [] }),
  'results-unlock': () => showResults({ unlocked: ['Ember Peak'], canRevive: false }),
  // A personal record (the optional `records` the game may send) shows first, with a Record tag.
  'results-record': () => showResults({ records: ['maxAir'], perfects: 0, canRevive: false }),
  // A first run on a phone: sixth of eight after passing every ghost once (most went on further),
  // a new mountain, no ad offers yet. The race must tell one story and Run again must fit.
  'results-mid': () =>
    showResults({
      score: 429,
      distance: 270,
      best: 0,
      newBest: true,
      giftsEarned: 56,
      wallet: 115,
      ghosts: [
        { name: 'TobogganTeo', kind: 'pool', score: 4100, distance: 605, passed: true },
        { name: 'Kai_on_Tour', kind: 'pool', score: 3900, distance: 604, passed: true },
        { name: 'Tundra Hana', kind: 'pool', score: 2400, distance: 388, passed: true },
        { name: 'xavi.hops', kind: 'pool', score: 2300, distance: 372, passed: true },
        { name: 'thabo.swoosh', kind: 'grudge', score: 2200, distance: 365, passed: true },
        { name: 'KestrelHailstone', kind: 'pool', score: 1500, distance: 256, passed: true },
        { name: 'Your best', kind: 'you', score: 1200, distance: 215, passed: true },
      ],
      ghostsPassed: 7,
      crashCause: 'Hugged a tree',
      crashKind: 'tree',
      bestCombo: 0,
      perfects: 0,
      maxAir: 0.4,
      mood: 'Clear Skies',
      canRevive: false,
      canDouble: false,
      unlocked: ['Ember Peak'],
      unlockedMountains: [{ id: 'ember', name: 'Ember Peak', biome: 'volcanic', tagline: 'Basalt, ash snow, steam vents' }],
    }),
  // Last of seven: nobody beaten, a mission done (its stamp and the reward fly).
  'results-last': () =>
    showResults({
      score: 77,
      distance: 77,
      best: 605,
      newBest: false,
      giftsEarned: 10,
      wallet: 152,
      ghosts: [
        { name: 'FlurrySpruce', kind: 'pool', score: 5200, distance: 702, passed: false },
        { name: 'TobogganTeo', kind: 'pool', score: 4100, distance: 605, passed: false },
        { name: 'Kai_on_Tour', kind: 'pool', score: 3900, distance: 604, passed: false },
        { name: 'Tundra Hana', kind: 'pool', score: 2400, distance: 388, passed: true },
        { name: 'xavi.hops', kind: 'pool', score: 2300, distance: 372, passed: false },
        { name: 'Your best', kind: 'you', score: 1200, distance: 286, passed: true },
      ],
      crashCause: 'Lost in the forest',
      crashKind: 'forest',
      mood: 'Clear Skies',
      canRevive: false,
    }),
  // A bad first run: no tricks scored and no gifts, so the zero stats give way to one tip and the
  // gifts line shows only the wallet.
  'results-zero': () =>
    showResults({
      score: 96,
      distance: 133,
      best: 242,
      newBest: false,
      giftsEarned: 0,
      wallet: 592,
      ghosts: [
        { name: 'Brave Rhea', kind: 'pool', score: 4100, distance: 604, passed: false },
        { name: 'MarmotMateo', kind: 'pool', score: 3900, distance: 489, passed: false },
        { name: 'nils_goes', kind: 'pool', score: 2400, distance: 372, passed: false },
        { name: 'thabo.swoosh', kind: 'pool', score: 2300, distance: 365, passed: false },
        { name: 'Your best', kind: 'you', score: 242, distance: 133, passed: false },
        { name: 'ida_runs', kind: 'pool', score: 900, distance: 124, passed: true },
      ],
      missions: missions.map((m) => ({ ...m, done: false, justCompleted: false, progress: Math.min(m.progress, m.target - 1) })),
      crashCause: 'Lost in the forest',
      crashKind: 'forest',
      bestCombo: 0,
      perfects: 0,
      maxAir: 0,
      mood: 'Clear Skies',
      canRevive: false,
      canDouble: false,
    }),
  pause: () => {
    staticHud();
    ui.showPause(settings);
  },
  sleds: () => {
    goTitle();
    showGarage();
  },
  // Round 8: the garage open on the Lantern Row.
  lanterns: () => {
    goTitle();
    showGarage();
    document.querySelector<HTMLElement>('[data-fk="gtab-lanterns"]')?.click();
  },
  settings: () => {
    goTitle();
    ui.showSettings(settings);
  },
  touch: () => {
    staticHud({ combo: { active: false, pending: 0, mult: 1, chain: 0, timer: 0 }, danger: null });
    const w = innerWidth;
    const hgt = innerHeight;
    touchV.steer = { ox: w * 0.22, x: w * 0.3, y: hgt * 0.8 };
    touchV.action = { x: w * 0.82, y: hgt * 0.78 };
    ui.touchVisual(touchV, true);
  },
  loading: () => {
    goTitle();
    let p = 0;
    const step = () => {
      p += 0.07;
      ui.setLoading(p >= 1 ? null : p);
      if (p < 1) window.setTimeout(step, 120);
    };
    step();
  },
  'loading-hold': () => {
    goTitle();
    ui.setLoading(0.62);
  },

  // ------------------------------------------------------------ Beats: cash-in (src/game/stake.ts)
  // Four tiers in a row, 2.4 s apart: "+80" alone; "+600 x4" rolling to "+2,400"; "+1,500 x6" to
  // "+9,000" with sparks; "+5,000 x8" to "+40,000" under MASSIVE. Each lands on the product alone.
  'bank-tiers': () => {
    const m = bankHud();
    [bankBeat(80, 1), bankBeat(2400, 4), bankBeat(9000, 6), bankBeat(40000, 8)].forEach((b, i) => cashIn(m, b, 300 + i * 2400));
  },
  'bank-t0': () => cashIn(bankHud(), bankBeat(80, 1), 200),
  'bank-t1': () => cashIn(bankHud(), bankBeat(2400, 4), 200),
  'bank-t2': () => cashIn(bankHud(), bankBeat(9000, 6), 200),
  'bank-t3': () => cashIn(bankHud(), bankBeat(40000, 8), 200),
  // A new lifetime best combo (best 3,000 at the start): tier 3 with the gold-white header.
  'bank-best': () => cashIn(bankHud(), bankBeat(4960, 4, 3000), 200),
  // A draft-only x10 never slams: capped at tier 1 by its skill chain.
  'bank-draft': () => {
    const m = bankHud();
    cashIn(m, { type: 'bank', tick: 0, points: 12400, mult: 10, origin: 1240, tier: bankTier(12400, 1, 0), header: null, bump: false }, 200);
  },
  // A bump bank: the same roll, kept small, no sparks.
  'bank-bump': () => cashIn(bankHud(), bankBeat(9000, 6, 0, true), 200),
  // The stake line from x2, then the pace (gold-white, after the Best combo pace beat), then the fuse
  // throbbing faster as the timer drains.
  stake: () => {
    const m = staticHud({ ...quietHud, combo: { active: true, pending: 620, mult: 2, chain: 6, timer: 0.9, stake: 1240 } });
    window.setTimeout(() => (m.combo = { active: true, pending: 1240, mult: 4, chain: 12, timer: 0.85, stake: 4960 }), 900);
    window.setTimeout(() => {
      m.combo = { active: true, pending: 1240, mult: 4, chain: 12, timer: 0.8, stake: 4960, pace: true };
      beats({ type: 'bestComboPace', tick: 0, stake: 4960 });
    }, 1900);
  },
  'stake-fuse': () => {
    const m = staticHud({ ...quietHud, combo: { active: true, pending: 1240, mult: 4, chain: 12, timer: 0.38, stake: 4960, fuse: 0.05 } });
    let t = 0.38;
    const step = () => {
      if (screen !== 'run' || t <= 0.02) return;
      t -= 0.01;
      m.combo = { active: true, pending: 1240, mult: 4, chain: 12, timer: t, stake: 4960, fuse: 1 - t / 0.4 };
      window.setTimeout(step, 90);
    };
    window.setTimeout(step, 600);
  },
  'stake-held': () => staticHud({ ...quietHud, combo: { active: true, pending: 1240, mult: 4, chain: 12, timer: 0.3, stake: 4960, fuse: 0.6 } }),
  // A crash with 4,960 on the line: the figure cracks, greys, tilts and falls under COMBO LOST.
  'lost-crack': () => {
    const m = staticHud({ ...quietHud, combo: { active: true, pending: 1240, mult: 4, chain: 12, timer: 0.6, stake: 4960 } });
    window.setTimeout(() => {
      m.combo = { ...quietCombo };
      beats({ type: 'comboLost', tick: 0, points: 4960, stake: 4960, best: false, crack: true });
    }, 700);
  },
  'lost-best': () => {
    const m = staticHud({ ...quietHud, combo: { active: true, pending: 2480, mult: 5, chain: 15, timer: 0.6, stake: 12400 } });
    window.setTimeout(() => {
      m.combo = { ...quietCombo };
      beats({ type: 'comboLost', tick: 0, points: 12400, stake: 12400, best: true, crack: true });
    }, 700);
  },
  'lost-small': () => {
    const m = staticHud({ ...quietHud, combo: { active: true, pending: 120, mult: 1, chain: 2, timer: 0.6, stake: 120 } });
    window.setTimeout(() => {
      m.combo = { ...quietCombo };
      beats({ type: 'comboLost', tick: 0, points: 120, stake: 120, best: false, crack: false });
    }, 700);
  },

  // ------------------------------------------------------------ Beats: stomps
  // Perfect landing, then Double, Triple, Quad stomp and Stomp streak 5, 1.9 s apart, with a spin folded in.
  streak: () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 2480, mult: 4, chain: 12, timer: 0.9, stake: 9920 } });
    const titles = ['Perfect landing', 'Double stomp', 'Triple stomp', 'Quad stomp', 'Stomp streak 5'];
    titles.forEach((title, i) =>
      window.setTimeout(() => {
        const n = i + 1;
        const lead = [{ label: n === 1 ? 'Stomp' : 'Perfect', points: 250 }];
        beats(
          { type: 'callout', tick: 0, source: 'spin', say: { label: 'Spin 540', points: 450, tone: 'big' } },
          { type: 'stomp', tick: 0, streak: n, late: false, title, lead, x: 0, z: 0, heading: 0, yetiHop: false },
        );
      }, 300 + i * 1900),
    );
    window.setTimeout(() => beats({ type: 'streakBroken', tick: 0, was: 5 }), 300 + 5 * 1900);
  },
  'streak-5': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 2480, mult: 4, chain: 12, timer: 0.9, stake: 9920 } });
    beats(
      { type: 'callout', tick: 0, source: 'flip', say: { label: 'Backflip', points: 600, tone: 'big' } },
      { type: 'callout', tick: 0, source: 'spin', say: { label: 'Spin 360', points: 300, tone: 'big' } },
      { type: 'stomp', tick: 0, streak: 5, late: false, title: 'Stomp streak 5', lead: [{ label: 'Perfect', points: 250 }], x: 0, z: 0, heading: 0, yetiHop: false },
    );
  },

  // ------------------------------------------------------------ Beats: the race row
  // Every pass word, 1.7 s apart (jostle is muted: nothing shows).
  'pass-words': () => {
    staticHud({ ...quietHud, place: { rank: 4, of: 7 } });
    const words: Array<[PassWord, string, GhostRef]> = [
      ['jostle', 'Passed', ghost('ida_runs')],
      ['passed', 'Passed', ghost('Mika')],
      ['double', 'Double pass', ghost('Kai_on_Tour')],
      ['triple', 'Triple pass', ghost('TobogganTeo')],
      ['streak', 'Pass streak 4', ghost('MarmotMateo')],
      ['slung', 'Slung past', ghost('Brave Rhea')],
      ['tookBack', 'Took back', ghost('thabo.swoosh')],
      ['beat', 'Beat', ghost('KestrelHailstone')],
      ['duelWon', 'Duel won', ghost('fjord348')],
      ['heldOff', 'Held off', ghost('Juniper', 'grudge')],
      ['yourBest', 'Passed', ghost('Nico Sledsen', 'you')],
    ];
    words.forEach(([w, text, g], i) => window.setTimeout(() => beats(passBeat(g, w, text, w === 'jostle')), 200 + i * 1700));
  },
  'pass-streak': () => {
    staticHud({ ...quietHud, place: { rank: 3, of: 7 } });
    beats(passBeat(ghost('MaximilianTheUnstoppable'), 'streak', 'Pass streak 4'));
  },
  // Race news: a wipeout ahead, your best, the grudge's lantern line, behind you, and the unlock tease.
  'race-news': () => {
    staticHud({ ...quietHud, place: { rank: 4, of: 7 }, nextGhost: { name: 'Mika', kind: 'pool', gap: 18 } });
    const lines: Array<[GhostRef, string]> = [
      [ghost('Tess'), 'Tess wiped out'],
      [ghost('Nico Sledsen', 'you'), 'Your best wiped out'],
      [ghost('Juniper', 'grudge'), 'Juniper wiped out. Pass the lantern'],
      [ghost('Kai_on_Tour'), 'Kai_on_Tour wiped out behind you'],
      [ghost('Tess'), '1 more ghost opens Frostfang Glacier'],
    ];
    lines.forEach(([g, text], i) =>
      window.setTimeout(() => beats({ type: 'raceNews', tick: 0, ghost: g, news: i === 4 ? 'unlockTease' : 'wipeout', text, pan: 0, gain: 1 }), 200 + i * 1600),
    );
  },
  // A pass arriving over news: the pass takes the pill at once; news waiting behind a pass is dropped first.
  'race-queue': () => {
    staticHud({ ...quietHud, place: { rank: 4, of: 7 } });
    beats({ type: 'raceNews', tick: 0, ghost: ghost('Tess'), news: 'wipeout', text: 'Tess wiped out', pan: 0, gain: 1 });
    window.setTimeout(() => beats(passBeat(ghost('Mika'), 'passed', 'Passed')), 400);
    window.setTimeout(() => beats({ type: 'passedBy', tick: 0, ghost: ghost('Brave Rhea'), muted: false }), 500);
    window.setTimeout(() => beats({ type: 'raceNews', tick: 0, ghost: ghost('Rook'), news: 'wipeout', text: 'Rook wiped out', pan: 0, gain: 1 }), 600);
    window.setTimeout(() => beats({ type: 'raceNews', tick: 0, ghost: ghost('Ansel'), news: 'wipeout', text: 'Ansel wiped out', pan: 0, gain: 1 }), 700);
  },
  // The start-line call: "CHASE fjord348", then (as on later runs) the rose "REMATCH Juniper" and "NEMESIS".
  'race-call': () => {
    staticHud({ ...quietHud, place: { rank: 5, of: 6 }, nextGhost: { name: 'fjord348', kind: 'pool', gap: 42 } });
    beats({ type: 'raceCall', tick: 0, ghost: ghost('fjord348'), word: 'chase', sr: 'Chase fjord348. fjord348 rode 1,820 m.' });
  },
  'race-call-grudge': () => {
    staticHud({ ...quietHud, place: { rank: 5, of: 6 }, nextGhost: { name: 'Juniper', kind: 'grudge', gap: 12 } });
    beats({ type: 'raceCall', tick: 0, ghost: ghost('Juniper', 'grudge'), word: 'rematch', sr: 'Rematch Juniper. Juniper beat you by 38 m.' });
  },
  'race-call-you': () => {
    staticHud({ ...quietHud, place: { rank: 5, of: 6 }, nextGhost: { name: 'Nico Sledsen', kind: 'you', gap: 30 } });
    beats({ type: 'raceCall', tick: 0, ghost: ghost('Nico Sledsen', 'you'), word: 'chase', sr: 'Chase your best. 1,240 m.' });
  },
  // A duel: "DUEL Mika" with its ring beating, neck and neck, then "DUEL WON Mika".
  duel: () => {
    const m = staticHud({ ...quietHud, place: { rank: 3, of: 7 }, nextGhost: { name: 'Mika', kind: 'pool', gap: 0.6, duel: true } });
    beats({ type: 'duel', tick: 0, phase: 'open', ghost: ghost('Mika'), gifts: 0 });
    window.setTimeout(() => (m.nextGhost = { name: 'Mika', kind: 'pool', gap: -2.6, duel: true }), 1800);
    window.setTimeout(() => {
      m.nextGhost = { name: 'Rook', kind: 'pool', gap: 22 };
      m.place = { rank: 2, of: 7 };
      beats({ type: 'duel', tick: 0, phase: 'won', ghost: ghost('Mika'), gifts: 5 }, passBeat(ghost('Mika'), 'duelWon', 'Duel won'));
    }, 3200);
  },
  'duel-lost': () => {
    const m = staticHud({ ...quietHud, place: { rank: 3, of: 7 }, nextGhost: { name: 'Juniper', kind: 'grudge', gap: 1.1, duel: true } });
    window.setTimeout(() => {
      m.nextGhost = { name: 'Juniper', kind: 'grudge', gap: 5 };
      beats({ type: 'duel', tick: 0, phase: 'lost', ghost: ghost('Juniper', 'grudge'), gifts: 0 });
    }, 1400);
  },
  // Taking the lead: the crown pulses with a gold-white ring as the pill turns to first place.
  lead: () => {
    const m = staticHud({ ...quietHud, place: { rank: 2, of: 7 }, nextGhost: { name: 'Rook', kind: 'pool', gap: 3 } });
    window.setTimeout(() => {
      m.place = { rank: 1, of: 7 };
      m.nextGhost = { name: 'Rook', kind: 'pool', gap: -2 };
      beats(passBeat(ghost('Rook'), 'passed', 'Passed'), { type: 'lead', tick: 0, of: 7 });
    }, 600);
  },

  // ------------------------------------------------------------ Beats: banners and best
  'grudge-settled': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 640, mult: 3, chain: 4, timer: 0.7, stake: 1920 } });
    const g = ghost('Juniper', 'grudge');
    beats({ type: 'grudgeSettled', tick: 0, ghost: g, nemesis: false, after: 1, paid: 10 }, passBeat(g, 'passed', 'Passed'));
  },
  'nemesis-down': () => {
    staticHud({ ...quietHud });
    const g = ghost('MarmotMateo', 'grudge');
    beats({ type: 'grudgeSettled', tick: 0, ghost: g, nemesis: true, after: 3, paid: 20 }, passBeat(g, 'passed', 'Passed'));
  },
  'finale-avalanche': () => {
    staticHud({ ...quietHud, mood: Mood.Blizzard });
    beats({ type: 'finale', tick: 0, event: ChaosEvent.Avalanche, outcome: 'outran', text: 'Outran the avalanche', sub: '+2,000 style', gifts: 0, grade: 1, banner: true, stamp: false });
  },
  'finale-storm': () => {
    staticHud({ ...quietHud, mood: Mood.Powder });
    beats({ type: 'finale', tick: 0, event: ChaosEvent.GiftStorm, outcome: 'caught', text: 'Caught 48 of 48', sub: 'Clean sweep: +10 gifts', gifts: 10, grade: 3, banner: true, stamp: false });
  },
  'finale-train': () => {
    staticHud({ ...quietHud, mood: Mood.Haunted });
    beats({ type: 'finale', tick: 0, event: ChaosEvent.GhostTrain, outcome: 'rode', text: 'Rode the Spirit Train 6.2 s', sub: '+6 gifts', gifts: 6, grade: 2, banner: true, stamp: false });
  },
  'finale-yeti': () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 1500, mult: 1, chain: 1, timer: 1 } });
    beats({ type: 'finale', tick: 0, event: ChaosEvent.Yeti, outcome: 'hopped', text: 'Yeti hop', sub: 'Yeti hop +1,500', gifts: 0, grade: 1, banner: false, stamp: true });
  },
  'finale-dodged': () => {
    staticHud({ ...quietHud });
    beats({ type: 'finale', tick: 0, event: ChaosEvent.Yeti, outcome: 'dodged', text: 'Yeti dodged', sub: null, gifts: 5, grade: 1, banner: false, stamp: false });
  },
  // Priority: a mission pop on stage yields to a finale, then comes back; the unlock waits its turn.
  pops: () => {
    staticHud({ ...quietHud });
    beats({ type: 'missionPop', tick: 0, id: 'pass1', text: 'Pass a ghost', reward: 40 });
    window.setTimeout(() => beats({ type: 'finale', tick: 0, event: ChaosEvent.Avalanche, outcome: 'outran', text: 'Outran the avalanche', sub: '+2,000 style', gifts: 0, grade: 1, banner: true, stamp: false }), 1100);
    window.setTimeout(() => beats({ type: 'unlockPop', tick: 0, id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier' }), 1300);
  },
  'pop-mission': () => {
    staticHud({ ...quietHud });
    beats({ type: 'missionPop', tick: 0, id: 'pass1', text: 'Pass a ghost', reward: 40 });
  },
  'pop-unlock': () => {
    staticHud({ ...quietHud });
    beats({ type: 'unlockPop', tick: 0, id: 'frostfang', name: 'Frostfang Glacier', biome: 'glacier' });
  },
  'new-best': () => {
    staticHud({ ...quietHud, score: 5020 });
    beats({ type: 'newBest', tick: 0, score: 5020 });
  },
  'friend-beaten': () => {
    staticHud({ ...quietHud });
    beats({ type: 'friendBeaten', tick: 0, name: 'Mila', distance: 2340 });
  },
  // Say on any beat: a whisker, a max drift, In the flow, 1 km, New ground.
  says: () => {
    staticHud({ ...quietHud, combo: { active: true, pending: 980, mult: 3, chain: 9, timer: 0.9, stake: 2940 } });
    const list: Beat[] = [
      { type: 'nearMiss', tick: 0, grade: 'whisker', gap: 0.2, side: 1, x: 0, z: 0, obs: 'pine', speed: 24, say: { label: 'Whisker', points: 120, tone: 'big' } },
      { type: 'flow', tick: 0, phase: 'in', say: { label: 'In the flow', points: 0, tone: 'big' } },
      { type: 'km', tick: 0, km: 1, say: { label: '1 km', points: 0, tone: 'big' } },
      { type: 'newGround', tick: 0, z: 0, say: { label: 'New ground', points: 0, tone: 'best' } },
    ];
    list.forEach((b, i) => window.setTimeout(() => beats(b), 200 + i * 1400));
  },
  // The countdown chip beside the mood chip, "Best in 240 m" under the distance, both counting down.
  countdown: () => {
    const m = staticHud({ ...quietHud, mood: Mood.Haunted, distance: 1000, bestIn: 240, countdown: { event: ChaosEvent.Avalanche, metres: 380 } });
    let d = 380;
    let b = 240;
    const step = () => {
      if (screen !== 'run') return;
      d = Math.max(10, d - 10);
      b = Math.max(0, b - 10);
      m.countdown = { event: ChaosEvent.Avalanche, metres: d };
      m.bestIn = b > 0 ? b : null;
      window.setTimeout(step, 420);
    };
    window.setTimeout(step, 1200);
  },
  'countdown-storm': () => staticHud({ ...quietHud, mood: Mood.Powder, bestIn: 120, countdown: { event: ChaosEvent.GiftStorm, metres: 90 } }),
  'countdown-plain': () => staticHud({ ...quietHud, mood: Mood.None, countdown: { event: ChaosEvent.GhostTrain, metres: 260 } }),
  'countdown-yeti': () => staticHud({ ...quietHud, mood: Mood.Lantern, bestIn: 60, countdown: { event: ChaosEvent.Yeti, metres: 120 } }),
  // A portrait phone in a chase with the stake line and a big cash-in: the row stays clear of the unit.
  'chase-stake': () => {
    const m = staticHud({ ...quietHud, combo: { active: true, pending: 1240, mult: 4, chain: 12, timer: 0.55, stake: 4960 }, danger: { kind: 'avalanche', gap: 30 } });
    window.setTimeout(() => {
      m.combo = { ...quietCombo };
      beats(bankBeat(4960, 4));
    }, 1600);
  },
};

// ---------------------------------------------------------------- Control panel

const panel = document.getElementById('harness')!;
if (bare) panel.hidden = true;
const head = document.createElement('div');
head.className = 'row';
const toggle = document.createElement('button');
toggle.textContent = 'harness';
toggle.addEventListener('click', () => panel.classList.toggle('min'));
head.append(toggle, document.createTextNode(` mode=${mode}`));
panel.append(head);
const groups = document.createElement('div');
groups.className = 'groups';
const GROUPS: Record<string, string[]> = {
  title: ['title', 'title-eight', 'title-first', 'title-short', 'title-twelve', 'title-twelve-wait', 'title-twelve-king', 'title-twelve-final', 'title-twelve-crowned', 'title-ladder', 'title-medals', 'title-cup-waiting', 'title-cup-picked', 'title-zero', 'title-challenge', 'title-challenge-cup', 'title-challenge-cup-waiting', 'title-missions', 'title-touch', 'title-long', 'loading'],
  hud: ['hud', 'hud-live', 'hud-grudge', 'hud-you', 'hud-you-named', 'hud-even', 'hud-behind', 'hud-long', 'rank-gain', 'rank-swing', 'rank-first', 'rank-first-you', 'combo-single', 'draft-pill', 'night-pills', 'touch', 'danger-far', 'danger-mid', 'danger-near', 'danger-urgent', 'danger-chase'],
  fx: ['callouts', 'callouts-merge', 'callouts-landing', 'callouts-landing-big', 'callouts-late-stomp', 'callouts-perfect', 'callouts-chase', 'callouts-chase-band', 'callouts-band', 'callouts-pass', 'overtake-frame', 'lost', 'bank', 'toasts', 'toasts-2', 'pass', 'pass-you', 'pass-landing', 'landing-pass', 'pass-grudge', 'pass-grudge-settled', 'passed-by', 'passed-by-grudge', 'passed-by-you', 'queue'],
  chaos: ['reveal', 'reveal-lantern', 'reveal-comet', 'reveal-haunted', 'reveal-event', 'reveal-plain', 'warn-avalanche', 'warn-yeti', 'warn-gifts', 'warn-train'],
  hints: ['hint-steer', 'hint-crouch', 'hint-drift', 'hint-drift-done', 'hint-pop', 'hint-stomp', 'hint-draft', 'hint-dash', 'hint-flipspin', 'hint-learn', 'tricks-long', 'stamp-long'],
  spine: ['seq-first', 'seq-rematch', 'seq-turn', 'seq-cards', 'seq-wreck', 'seq-duel', 'seq-win', 'title-spine', 'title-spine-risk', 'title-flame', 'title-spine-early', 'almanac', 'album', 'lanterns', 'night-sixteen', 'night-beat-sixteen'],
  menus: ['results', 'results-win', 'results-duel', 'results-duel-lost', 'results-duel-opens', 'results-crowned', 'results-finish', 'results-line', 'results-line-win', 'results-finish-solo', 'results-short', 'results-plain', 'results-unlock', 'results-record', 'results-mid', 'results-last', 'results-zero', 'results-doubled', 'pause', 'sleds', 'settings'],
  cash: ['bank-tiers', 'bank-t0', 'bank-t1', 'bank-t2', 'bank-t3', 'bank-best', 'bank-draft', 'bank-bump', 'stake', 'stake-fuse', 'stake-held', 'lost-crack', 'lost-best', 'lost-small', 'chase-stake'],
  beats: ['streak', 'streak-5', 'pass-words', 'pass-streak', 'race-news', 'race-queue', 'race-call', 'race-call-grudge', 'race-call-you', 'duel', 'duel-lost', 'lead', 'grudge-settled', 'nemesis-down', 'finale-avalanche', 'finale-storm', 'finale-train', 'finale-yeti', 'finale-dodged', 'pops', 'pop-mission', 'pop-unlock', 'new-best', 'friend-beaten', 'says', 'countdown', 'countdown-storm', 'countdown-plain', 'countdown-yeti'],
};
for (const [g, list] of Object.entries(GROUPS)) {
  const row = document.createElement('div');
  row.className = 'row';
  const b = document.createElement('b');
  b.textContent = g;
  row.append(b);
  for (const s of list) {
    const btn = document.createElement('button');
    btn.textContent = s.replace(/^(title|hud|hint|warn|reveal|results)-/, '');
    btn.title = s;
    btn.addEventListener('click', () => run(s));
    row.append(btn);
  }
  groups.append(row);
}
const modes = document.createElement('div');
modes.className = 'row';
const mb = document.createElement('b');
mb.textContent = 'mode';
modes.append(mb);
for (const m of ['keyboard', 'mouse', 'touch']) {
  const btn = document.createElement('button');
  btn.textContent = m;
  btn.addEventListener('click', () => {
    const q = new URLSearchParams(location.search);
    q.set('mode', m);
    location.search = q.toString();
  });
  modes.append(btn);
}
groups.append(modes);
panel.append(groups, logEl);

function run(s: string): void {
  const fn = SCENARIOS[s];
  if (!fn) return;
  ui.hint(null, mode);
  ui.touchVisual(touchV, false);
  ui.hidePause();
  ui.closeMenus();
  fn();
  // Round 8: ?view=details opens a results scenario one level down; ?land=1 lands its sequence at once.
  if (params.get('land') === '1' || params.get('view') === 'details') document.querySelector<HTMLElement>('.gs-results')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  if (params.get('view') === 'details') document.querySelector<HTMLElement>('[data-fk="details"]')?.click();
  log(`scenario ${s}`);
  const q = new URLSearchParams(location.search);
  q.set('s', s);
  history.replaceState(null, '', `?${q.toString()}`);
}

// (Round 10, the load2 lane: the run's UI and the results are a chunk of their own, built before any scenario.)
void ui.loadRun().then(() => run(params.get('s') ?? 'title'));
