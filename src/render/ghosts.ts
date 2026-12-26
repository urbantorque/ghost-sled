import { type WebGLRenderer, AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Mesh, MeshBasicMaterial, NormalBlending, Object3D, PerspectiveCamera, Quaternion, ShaderMaterial, SphereGeometry, Vector2, Vector3, Vector4 } from 'three';
import { Course } from '../sim/course';
import type { GhostKind } from '../ui/contract';
import type { GhostPose } from '../game/ghosts';
import { IDLE_FEEL, type Beat, type Feel, type GhostRole } from '../game/beats';
import { GHOST_MOOD_GLSL, ghostStencil, makeGhostMaterial, makeToonMaterial, shared } from './materials';
import { HAT_LIFT, RIDER_COLORS, RIDER_SCALE, RIDER_SHOULDER, ghostLegsGeometry, ghostRiderGeometry, sledGeometryFor, sledSeat, type SledSeat } from './meshes';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GhostTrails } from './trails';
import { GHOST_PATH } from '../ui/icons';
import { fmt, NBSP } from '../ui/fmt';
import { FACES, INK, LabelBatch, PAPER, rgb, type FaceId, type RGB, type Run } from './labels';
import { graveCopy, type GravePlace } from './graves';
import { tr } from '../ui/deck/hud';
import { ROSTER, riderByName, type Emblem, type HatKind, type Rider } from '../bot/roster';
import { reduced as reducedMotion } from '../ui/motion';
import { figures } from '../ui/figures';
import { drawFigures } from './hudfigs';
import { fx } from './fxhub';
import { pushLocalLight } from './lights';
import { emptyTrickPose, trickPose, type TrickIn } from './trickpose';
import { riderSaid } from '../ui/deck/names';
import { GIFT_DX, GIFT_MAX } from '../sim/rivals';
import { RANK, voice, WORLD_FREE_RUN, type Ask } from '../game/voice';

/** Round 12 (q1): every tag that may be a dot is one: under the landing stamp (`busy`), and with the Voice on runs 1 to 3,
 *  where one rider is named, the rival or the one speaking. From run 4 today's declutter places them (Q0). */
export function allDots(busy: boolean, v: { readonly on: boolean; readonly run: number }): boolean {
  return busy || (v.on && v.run < WORLD_FREE_RUN);
}

/**
 * Round 12 (q1): a tag's ask of the Voice, written into `a` (one Ask a tag, rewritten in place). A rider's name (`form`
 * 'ghost') is the low place's 'name', with the race; from run 4 a rider not the rival (prio 0 and up) stands beside it,
 * counted. While a race card holds the top (`top`: a race's start, a duel's, a grudge's) the rival's (prio under 0) asks
 * at the card's rank: a card brings its rider's tag. Your own fall's line hushes names (kind 'name'). A graveyard ahead
 * warns, the low place's from the race's arrival, over a name; a crash marker's and a band's are the world's. (A crash
 * marker names its rider, "Old Wren wiped out here": your fall's and save's lines hush it as a name, the critics'
 * recheck n10.)
 */
/** Round 12 (q1): the rival's edge chip's ask (its words rewritten each frame): a rider's name, the low place's, which
 *  your fall's and save's lines hush (kind 'name'; the critics' recheck n8). */
export function edgeAsk(): Ask {
  return { id: 'edge', place: 'low', rank: RANK.name, sys: 'name', kind: 'name', words: '', settle: 150 };
}

export function tagAsk(a: Ask, id: string, form: string, prio: number, words: string, top: Readonly<Ask> | null, run: number): Ask {
  a.id = id;
  a.words = words;
  if (form === 'ghost') {
    const card = prio < 0 && top !== null && top.rank === RANK.raceCard && top.sys === 'race';
    a.place = prio >= 0 && run >= WORLD_FREE_RUN ? 'side' : 'low';
    a.rank = card ? RANK.raceCard : RANK.name;
    a.sys = 'name';
    a.kind = 'name';
    return a;
  }
  a.place = 'low';
  a.rank = form === 'line' ? RANK.best : form === 'grave' ? RANK.grave : RANK.world;
  a.sys = form === 'grave' ? 'grave' : 'world';
  a.kind = form === 'marker' ? 'name' : undefined;
  return a;
}

// Spectral ghosts: one glass silhouette per rider (a depth prepass, then the glass), a wisp ribbon
// tail, a kind-tinted shadow that sells their height, a luminous groove line showing their line, a
// floating name pill, and a lantern marker planted where they crashed (ART.md section 6).
//
// Round 7: every pill, emblem, ring, speech chip and the edge chip is drawn in the canvas (labels.ts: one
// batched draw from a sprite atlas), not in the DOM. The placement, the priorities and the occlusion
// against the HUD's rects are as they were; only the drawing moved. Moving DOM pills round riders who are
// in the frame all run cost a throttled Low frame about half its time in page work (decisions 217, 238).
// They are decoration over what the HUD's rival pill states in text, so nothing here is for a reader.
//
// The fun pass: the tags react to the race. The duel ghost's ring beats at 1.2 Hz (Feel.duelId,
// contract C11) and the start-line call pings it; a ghost that stomps a perfect landing near you rings
// its tag once, and one that lands a trick swaps its name for the trick ('Backflip') for 0.9 s (never
// the rival's under your own fresh stamp); a ghost riding past your wreck wears the rival's ring while
// the HUD names it; a grudge on a three-run streak reads 'nemesis', and a settled one drops the word
// for the rest of the run; and your best and a friend's line on the snow carry a tag with the distance
// ('Your best · 1,240 m'). A graveyard's cairn on the bank carries its name over how many fell there
// ('4 ghosts fell here').
//
// Signature riders (bot/roster.ts, keyed on the ghost's name): the ghost wears its rider's hat in the
// same glass (merged into its body geometry, so no extra draw), its tag carries the rider's emblem in a
// disc of its accent and a thin inner edge of it, and its scarf wisp streams in the accent. The body
// keeps its kind colour (mint, rose for a grudge). When it passes you or you pass it, a short line of
// its own floats over its tag for 1.6 s (say()).

export const GHOST_COLORS: Record<GhostKind, string> = {
  pool: '#8FF3E4',
  daily: '#8FF3E4',
  friend: '#8FF3E4',
  you: '#FFE08A',
  grudge: '#FF5A7A',
};

/**
 * The off-screen rival chip's text for the rival's gap as shown (contract C12): a positive whole number
 * of metres, the arrow giving the side. The director holds that gap in signed whole metres (GapReadout),
 * so this is the rival pill's number too (hud.ts pillGap).
 */
export function rivalChipText(gap: number, secs?: number): string {
  // (Round 12, q2, R3: in the last 300 m the pill's seconds, director.ts out.rival.s.)
  if (secs !== undefined) return `${secs.toFixed(1)} s`;
  return `${Math.max(1, Math.round(Math.abs(gap)))} m`;
}

/**
 * The edge chip's name for its rider (round 10): the name whole while it is short, as the tag over the rider reads it
 * ("Old Wren", never "Old"), your best as "Your best" (C7), and a longer name its first word, cut to ten letters and an
 * ellipsis, so the chip stays a chip.
 */
export function chipName(name: string): string {
  const n = name.trim().replace(/\s+/g, ' ');
  if (n === tr('label.best') || n.length <= CHIP_NAME_MAX) return n;
  const first = n.split(' ')[0] ?? '';
  return first.length > 11 ? `${first.slice(0, 10)}\u2026` : first;
}
/** Round 11 (clear3): the room kept clear of other riders' tags over the rider's head (px): HAT_MIN_PX and HAT_SHARE
 *  of the rider's height on screen, at most HAT_MAX_PX. */
const HAT_MIN_PX = 6;
const HAT_SHARE = 0.16;
const HAT_MAX_PX = 26;
/** The longest name the edge chip shows whole (every rider and legend in the data is 16 letters or fewer). */
const CHIP_NAME_MAX = 16;

/**
 * Whether a ghost's tag wears the rival's ring (in its kind colour, placed before every other tag,
 * never a dot, pulled in from the screen edge): the ghost the HUD's rival pill names (`rivalId`, -1 for
 * none), or one riding past your wreck while its call runs (`wreckT` seconds left; the HUD's pill names
 * it then), while the race's tags show (`named`: labels on, not the title reel) and it still rides.
 */
export function wearsRing(id: number, rivalId: number, wreckT: number, named: boolean, done: boolean): boolean {
  return (id === rivalId || (wreckT > 0 && named)) && !done;
}

/**
 * A ghost tag's placement priority (lowest first): a ringed tag riding past your wreck (`wreckT`
 * seconds of its call left, the ghost the HUD's pill names now) before the rival's own ring, then the
 * tag's own (`basePrio`).
 */
export function tagPrio(ringed: boolean, wreckT: number, basePrio: number): number {
  return ringed ? (wreckT > 0 ? -2 : -1) : basePrio;
}

type Rect = { x0: number; y0: number; x1: number; y1: number };

/** What a pill shows: a ghost's name (with its emblem and kind word), a crash marker's line, a band's
 *  line on the snow, or a graveyard's two lines. `c` is its kind colour, `a` a signature rider's accent. */
interface TagArt {
  form: 'ghost' | 'marker' | 'line' | 'grave';
  c: RGB;
  a: RGB | null;
  emblem: Emblem | null;
  text: string;
  /** A ghost's kind word ('grudge'), or a graveyard's count line. */
  sub: string | null;
}

/** One floating pill: a ghost's name tag or its crash marker's tag. */
interface Tag {
  art: TagArt;
  /** Placement priority: special kinds, then pool ghosts, then crash markers. */
  prio: number;
  x: number;
  y: number;
  scale: number;
  /** Distance to the camera (placement order within a priority). */
  d: number;
  /** Distance to the player (which pool ghosts earn a tag). */
  dp: number;
  ok: boolean;
  want: boolean;
  /** Seconds it has been wanted without a break (a tag shows only once it has settled). */
  held: number;
  a: number;
  w: number;
  h: number;
  op: string;
  tx: number;
  ty: number;
  ts: number;
  stacked: boolean;
  /** Collapsed to a small kind-coloured dot above its ghost (it would overlap another pill, or sit by
   *  a callout or the landing stamp). */
  dot: boolean;
  /** This frame's placement wants the dot. */
  wantDot: boolean;
  /** Pulled in from the screen edge while its anchor is on screen, rather than hidden (a landmark on
   *  the bank, which a phone's narrow frame puts right at its edge). */
  pull?: boolean;
  /** Round 12 (q1): its id with the Voice (game/voice.ts), as declutter asks for it. */
  vid?: string;
  /** Round 12 (q1): its ask of the Voice, kept and rewritten in place (voiced). */
  ask?: Ask;
}

interface Item {
  id: number;
  kind: GhostKind;
  name: string;
  mesh: Mesh;
  mat: ShaderMaterial;
  depth: ShaderMaterial;
  /** Its own motion (round 7): the uniform both its materials read, the carve lean it is carried into
   *  on a spring, the body's bob and the pom-pom's (metres, and their rates), how far its arms are out,
   *  and its height and vertical speed last frame (a landing is a jump in that speed). */
  pose: { value: Vector4 };
  leanS: number;
  leanV: number;
  bob: number;
  bobV: number;
  pom: number;
  pomV: number;
  armS: number;
  /** Round 8 (the events lane): the trick pose its glass takes in the air (trickpose.ts, read off its record), eased:
   *  how much (0 to 1), the body's fold, roll and lift, and how much one arm is raised over the other (its
   *  material's uShoulder.w, the shoulders' own uniform). */
  shoulder: { value: Vector4 };
  trickK: number;
  tPitch: number;
  tRoll: number;
  tLift: number;
  lastYaw: number;
  lastPitch: number;
  lastY: number;
  lastVy: number;
  /** The sled this ghost rode (meshes.ts sledGeometryFor id), how it sits it, its glass sled's
   *  vertices in the field's merged sled mesh (first vertex, count), and the eased tilt to the
   *  snow's slope under it. */
  sled: number;
  seat: SledSeat;
  /** The signature hat its body wears, and whether that body is made yet (on its first pose: see update). */
  hat: HatKind | null;
  body: boolean;
  sv0: number;
  svN: number;
  tilt: Quaternion;
  /** This frame's sled pose (world), for its glass sled. */
  sledQ: Quaternion;
  sledP: Vector3;
  tag: Tag;
  marker: Object3D | null;
  markTag: Tag | null;
  wasGrounded: boolean;
  fade: number;
  /** Whether the name tag is wanted (with hysteresis, so a ghost at the edge of a fade never flickers it). */
  tagOn: boolean;
  /** Linear kind colour, and its deep shade for the shadow. */
  col: Color;
  deep: Color;
  /** Recent wisp anchor positions (a ring, newest at hHead - 1). */
  hist: Float32Array;
  hHead: number;
  hCount: number;
  /** 0 on the snow, easing to 1 in the air (the wisp's droop). */
  air: number;
  /** Who leads by more than 0.8 m (the race's own pass rule): 1 you, -1 the ghost, 0 not yet. */
  side: number;
  /** Seconds left of a pass beat (you passed it or it passed you): it may thin, never vanish. */
  passT: number;
  /** The tag's placement priority when it is not the rival the HUD names. */
  basePrio: number;
  /** The tag carries the rival ring (contract C11). */
  ringed: boolean;
  /** Eased dimming (1 none) for the one further back where two ghosts overlap on screen. */
  dim: number;
  /** How much larger than its true size it is drawn this frame (FAR_TALL). */
  big: number;
  /** How much of the ghost shows this frame after every fade (0 to 1). */
  shown: number;
  /** Round 8 (the lowperf lane): whether it was posed last frame (one coming back on screen snaps to its pose), and
   *  whether its wisp, shadow, halo and glass sled hold anything (hideFx clears them once, not every frame). */
  posed: boolean;
  fxOn: boolean;
  /** This frame's chest on screen (CSS px), its radius there and its depth from the lens; sr 0 when
   *  the ghost is not drawn. */
  sx: number;
  sy: number;
  sr: number;
  sd: number;
  /** The trick word swapped in for the name ('' for none), seconds left of the swap, and the name
   *  pill's measured size to restore. */
  tw: string;
  trickT: number;
  nameW: number;
  nameH: number;
  /** Seconds left of the start-line call's ring ping, and of a perfect landing's stomp ping. */
  callT: number;
  stompT: number;
  /** Seconds left of a wreck pass's call (it rode past your wreck: the HUD's pill names it), while
   *  which its tag counts as the rival's (ringed, placed first, never a dot). */
  wreckT: number;
  /** Round 11 (clear3): seconds left of a live "passed you" line naming it, while which its tag is placed before
   *  every tag but the rival's, so the rider the line names is one the player can see. */
  saidT: number;
  /** Round 8 (the events lane): seconds since you passed it (-1: not now). It starts, flares in its kind colour and
   *  comes apart into motes as it falls back (moveGhost, poseGhost). */
  reactT: number;
  /** Round 11: how bright its light burns for a gift in reach (0 to 1, eased; giftGlow). */
  giftK: number;
  /** The tag's kind word ('grudge', 'nemesis', 'challenge', 'daily'), if it has one, and whether a
   *  settled grudge has dropped it for the rest of the run. */
  kw: string | null;
  kwOff: boolean;
  /** The rings that play this frame (duel heartbeat, call ping, stomp ping). */
  duelOn: boolean;
  callOn: boolean;
  stompOn: boolean;
  /** Seconds left of the drop-back when you pass it (its pill flashes and falls back), and whether it
   *  plays this frame. */
  dropT: number;
  dropOn: boolean;
  /** The signature rider it is (bot/roster.ts), or null for the crowd; its accent (linear), which its
   *  scarf wisp streams in; how far its hat raises the tag; and which of its lines it says next. */
  rider: Rider | null;
  acc: Color | null;
  lift: number;
  line: number;
}

/** A speech chip's hold over its ghost's tag (s), and how long a showing chip keeps its place before
 *  a newer line may take it. */
const SAY_HOLD = 1.6;
const SAY_KEEP = 0.9;

/** How long a ghost's trick word replaced its name (round 11, clear3: no longer swapped in; the draw keeps its ease). */
const TRICK_HOLD = 0.9;
/** A stamp this recent keeps the rival's tag as it is. */
const STAMP_QUIET = 1.5;
/** The start-line call's ring ping (the HUD's pill call lasts as long). */
const CALL_HOLD = 2.6;
/** A ghost's perfect landing near you rings its tag once (the world drops a ring of motes there). */
const STOMP_HOLD = 0.55;
/** Round 8: a ghost's trick pose, worked out in place each frame (trickpose.ts). */
const ghostTrickPose = emptyTrickPose();
const ghostTrickIn: TrickIn = { move: 0, grab: 0, tier: 0, tweak: 0, spin: 0, flip: 0, danger: 0, time: 0, calm: false };
/** Core ride (DECISIONS 504): the light a ghost casts on the snow round it. How many of them cast one (the nearest; one
 *  on Low, where a light is a painted pool), its reach (m), and its strength before the palette's own scale, which is
 *  divided out so a ghost lights the noon snow as it does the night's, only fainter. */
const LIGHTS = 3;
const LIGHT_R = 6.5;
const LIGHT_DAY = 0.34;
const LIGHT_NIGHT = 0.9;
/** A pass's flash: how far its light reaches and how many times over it burns, falling away in half a second. */
const FLASH_R = 13;
const FLASH_K = 3.2;
/** Round 8: how long a passed ghost's start lasts (s), and its motes' carrier. */
const REACT_S = 0.9;
const reactCar = new Vector3();
const reactAway = new Vector3();
const reactAt = new Vector3();
/** The best and friend line tags show from this far (metres from the lens). */
const LINE_RANGE = 120;
/** A graveyard's tag shows from this far: a landmark, so further out than a single crash marker's. */
const GRAVE_RANGE = 95;

/** How long a pass beat keeps the ghost in it on screen (about as long as the HUD's pass toast). */
const PASS_HOLD = 2.6;
/** On Low a ghost under this share of the frame's height is drawn without its depth pass (round 8, the lowperf lane). */
const LOW_DEPTH_FROM = 1 / 12;
/** DECISIONS 530: a rider down the course is drawn larger than life, so a body is still a body at the range you chase it:
 *  never less than FAR_TALL of the frame's height, until that takes more than FAR_MOST times its true size. */
const FAR_TALL = 0.085;
const FAR_MOST = 1.7;
/** A passed ghost's pill flashes, drops back and shrinks, then settles (s). */
const DROP_HOLD = 0.9;

// Smooth normals make the fresnel glow read as soft spectral light instead of glass facets. Two
// groups over the same triangles: the depth prepass (material 0) draws right before the glass
// (material 1), so each ghost is one silhouette while ghosts behind it still show through. The body
// rides without its sled (each ghost's glass sled is drawn apart, below), seated as the rider sits
// that sled: legs out on a deck, cross-legged on a saucer or a tray. A signature rider's hat is part
// of the same geometry. Built on first use, one per seat and hat.
const bodyGeos = new Map<string, BufferGeometry>();
/** A ghost's body until its first pose (setField): nothing to draw, never disposed. */
const NO_BODY = new BufferGeometry();
function ghostBodyGeometry(seat: SledSeat, hat: HatKind | null): BufferGeometry {
  const key = `${seat.crossLegged ? 1 : 0}${hat ?? ''}`;
  let merged = bodyGeos.get(key);
  if (!merged) {
    const geo = ghostRiderGeometry(false, seat, hat);
    // What moves on a ghost (round 7, GHOST_POSE_GLSL): the pom-pom's and the hood's share of the bob
    // (positive), and which arm a vertex belongs to (-3 the left, -4 the right).
    const sw = geo.getAttribute('aSway');
    const part = new Float32Array(sw.count);
    for (let i = 0; i < sw.count; i++) part[i] = sw.getX(i) < -2.5 ? sw.getX(i) : Math.max(0, sw.getX(i)) + 0.5 * sw.getZ(i);
    geo.setAttribute('aPart', new BufferAttribute(part, 1));
    geo.deleteAttribute('color');
    geo.deleteAttribute('normal');
    geo.deleteAttribute('aSway');
    merged = mergeVertices(geo, 0.02);
    merged.computeVertexNormals();
    merged.addGroup(0, Infinity, 0);
    merged.addGroup(0, Infinity, 1);
    bodyGeos.set(key, merged);
  }
  return merged;
}

/** Each signature rider's emblem as a 16 px glyph in ink (`s`: drawn as strokes, else filled), shown in
 *  a disc of the rider's accent before its name. Original, simple marks. */
const EMBLEMS: Record<Emblem, { d: string; s?: 1; n?: number }> = {
  snowflake: { d: 'M8 1.5v13M2.4 4.75l11.2 6.5M2.4 11.25l11.2-6.5M6.2 2.6 8 4.2l1.8-1.6M6.2 13.4 8 11.8l1.8 1.6', s: 1 },
  leaf: { d: 'M14 2C6.5 2 2.2 6 2.6 13.2L1.4 14.4l.9.9 1.2-1.2C10.4 14.4 14 9.8 14 2Z' },
  flame: { d: 'M8 .8c1.2 3.2 4.6 4.8 4.6 9a4.6 4.6 0 0 1-9.2 0c0-2.4 1.4-3.6 2-5.6 1 1.4 1.5 2.4 1.6 3.6C8.4 6 8.6 3.4 8 .8Z' },
  petal: { d: 'M8 8C5.9 6.2 6 2.8 8 1.3 10 2.8 10.1 6.2 8 8Z', n: 5 },
  bell: { d: 'M8 1.2c-.8 0-1.3.6-1.3 1.3C4.6 3.2 4 5.2 4 7.4v3L2.4 12.2h11.2L12 10.4v-3c0-2.2-.6-4.2-2.7-4.9 0-.7-.5-1.3-1.3-1.3ZM6.3 13.2a1.7 1.7 0 0 0 3.4 0Z' },
  star: { d: 'M8 .8l2.2 4.6 5 .6-3.7 3.5 1 5L8 12 3.5 14.5l1-5L.8 6l5-.6Z' },
  feather: { d: 'M14.4 1.6C9.6 2 5.2 5.6 4.6 11.2L1.8 14l.6.6 2.8-2.8c3.8-.4 6.8-2.6 7.6-5.4h-2.4l3-1.6c.6-1 1-2.2 1-3.2Z' },
  moon: { d: 'M10.2 1.2a6.8 6.8 0 1 0 4.6 10.4 5.6 5.6 0 0 1-4.6-10.4Z' },
  fang: { d: 'M3.6 1.4h8.8c0 4.6-1.6 9.2-5.2 13.2.4-4.6-.8-8.4-3.6-13.2Z' },
  bolt: { d: 'M9.8.8 2.8 9.2h4.6L6 15.2l7.2-8.6H8.6Z' },
  wave: { d: 'M1.5 6c2-3 4.2-3 6.5 0s4.5 3 6.5 0M1.5 11c2-3 4.2-3 6.5 0s4.5 3 6.5 0', s: 1 },
  crown: { d: 'M1.6 4.2 5 7.4 8 2.4l3 5 3.4-3.2-1.2 8.2H2.8ZM2.8 13.4h10.4v1.6H2.8Z' },
};

/** The edge chip's arrowhead, in a 14 unit box, pointing right. */
const ARROW_PATH = 'M2.5 1.8 12.6 7 2.5 12.2 4.6 7Z';

/** A ring's ease as it opens (the CSS it replaces eased out). */
const easeOut = (p: number) => 1 - (1 - p) * (1 - p);

/** A passed ghost's pill at `p` (0 to 1) of its drop: up a little and larger, back and smaller, home. */
export function dropPose(p: number): { y: number; s: number } {
  const seg = (a: number, b: number) => easeOut(Math.max(0, Math.min(1, (p - a) / (b - a))));
  if (p < 0.12) return { y: -5 * seg(0, 0.12), s: 1 + 0.14 * seg(0, 0.12) };
  if (p < 0.55) return { y: -5 + 20 * seg(0.12, 0.55), s: 1.14 - 0.34 * seg(0.12, 0.55) };
  return { y: 15 - 15 * seg(0.55, 1), s: 0.8 + 0.2 * seg(0.55, 1) };
}

/** Dev only (?debug&riders=N): the field's riders wear the roster in turn from rider N, by name and hat,
 *  so the signature looks can be seen before the pools carry those names. -1 when off. */
const DEV_RIDERS = (() => {
  if (typeof location === 'undefined') return -1;
  const q = new URLSearchParams(location.search);
  const r = q.get('riders');
  return (import.meta.env.DEV || q.has('debug')) && r !== null ? Math.max(0, Math.floor(Number(r) || 0)) : -1;
})();

/** The signature rider behind a field entry (the n-th of the field), or null for the crowd. */
function signature(name: string, kind: GhostKind, n: number): Rider | null {
  if (kind === 'you') return null;
  return riderByName(name) ?? (DEV_RIDERS >= 0 ? ROSTER[(n + DEV_RIDERS) % ROSTER.length] : null);
}

/** A ghost's glass sled, in the sled's own frame: positions, flat normals, and how much each vertex
 *  glows (the runners and their curls, a saucer's or a tray's rim, the vermillion trim: whatever is
 *  the sled's accent, plus everything within a few centimetres of the snow). Cached per sled id. */
interface SledSource {
  pos: Float32Array;
  nrm: Float32Array;
  glow: Float32Array;
  count: number;
}
const sledSources = new Map<number, SledSource>();
/** How many ghosts' sleds the sled mesh's uniforms hold. */
const MAX_SLEDS = 24;
function sledSource(id: number): SledSource {
  let s = sledSources.get(id);
  if (!s) {
    // (Low's build of the sled: the glass shows its outline and its runners, never its grain.)
    const sled = sledGeometryFor(id, true);
    const sn = sled.getAttribute('position').count;
    // The ghost's legs ride along as a faint glass lap (glow -1): the body's glass dissolves from the
    // chest down, and without them the head and shoulders floated a body length over an empty sled.
    const legs = ghostLegsGeometry(sledSeat(id));
    legs.deleteAttribute('aSway');
    const g = mergeGeometries([sled, legs])!;
    // Drawn at the rider's own scale (the sled mesh places these positions in the world itself).
    const low = new Float32Array(g.getAttribute('position').count);
    for (let i = 0; i < low.length; i++) low[i] = g.getAttribute('position').getY(i);
    g.scale(RIDER_SCALE, RIDER_SCALE, RIDER_SCALE);
    const pos = g.getAttribute('position');
    const col = g.getAttribute('color');
    const glow = new Float32Array(pos.count);
    // (Round 9, G6: the Wisp's runners are silver now, never the ghosts' mint, so its glass sled glows them by the new
    // colour; the old mint is no sled's.)
    const hot = [RIDER_COLORS.accent, new Color('#A9B6CC'), new Color('#B9C1CF')];
    for (let i = 0; i < pos.count; i++) {
      if (i >= sn) {
        glow[i] = -1;
        continue;
      }
      const r = col.getX(i);
      const gg = col.getY(i);
      const b = col.getZ(i);
      const accent = hot.some((c) => Math.abs(c.r - r) + Math.abs(c.g - gg) + Math.abs(c.b - b) < 0.03);
      glow[i] = accent ? 1 : low[i] < 0.06 ? 0.75 : 0;
    }
    s = { pos: pos.array as Float32Array, nrm: g.getAttribute('normal').array as Float32Array, glow, count: pos.count };
    sledSources.set(id, s);
  }
  return s;
}

/** The ghosts' glass sleds (one merged mesh for the field, rebuilt in world space each frame): faint
 *  tinted glass in the kind colour with a brighter fresnel edge, and glowing runners that read as
 *  the sled's line on the snow, so a ghost is a racer on a sled rather than a figure floating over
 *  the snow. Like every ghost layer it never draws on the rider's pixels (contract C10). Glowing
 *  moods run the runners hot enough to bloom. */
function sledGlassMaterial(): ShaderMaterial {
  return withStencil(new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    premultipliedAlpha: true,
    uniforms: {
      uTime: shared.uTime,
      uSnowLit: shared.uSnowLit,
      uFog: shared.uFog,
      uFogNear: shared.uFogNear,
      uFogFar: shared.uFogFar,
      uGlow: { value: 1 },
      uMood: { value: 0 },
      // Per ghost: its sled's turn (a quaternion) and its place (xyz) and strength (w).
      uQ: { value: Array.from({ length: MAX_SLEDS }, () => new Vector4(0, 0, 0, 1)) },
      uP: { value: Array.from({ length: MAX_SLEDS }, () => new Vector4()) },
      // How much larger than its true size it is drawn (Item.big).
      uBig: { value: new Array<number>(MAX_SLEDS).fill(1) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aCol;
      attribute float aGlow;
      attribute float aIdx;
      uniform vec4 uQ[${MAX_SLEDS}];
      uniform vec4 uP[${MAX_SLEDS}];
      uniform float uBig[${MAX_SLEDS}];
      varying vec3 vN;
      varying vec4 vCol;
      varying float vGlow;
      varying vec3 vWorldPos;
      vec3 turn(vec4 q, vec3 v) {
        return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
      }
      void main() {
        int i = int(aIdx + 0.5);
        vec4 q = uQ[i];
        vec4 p = uP[i];
        vN = turn(q, normal);
        vCol = vec4(aCol, p.w);
        vGlow = aGlow;
        vWorldPos = turn(q, position) * uBig[i] + p.xyz;
        // A hidden sled collapses to a point (no fragments at all).
        gl_Position = p.w > 0.004 ? projectionMatrix * viewMatrix * vec4(vWorldPos, 1.0) : vec4(0.0, 0.0, -2.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSnowLit;
      uniform vec3 uFog;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform float uGlow;
      uniform float uMood;
      varying vec3 vN;
      varying vec4 vCol;
      varying float vGlow;
      varying vec3 vWorldPos;
      ${GHOST_MOOD_GLSL}
      void main() {
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vWorldPos);
        float fres = 1.0 - abs(dot(n, v));
        float day = ghostDay(uSnowLit);
        float glowK = max(ghostBlaze(uGlow), uMood);
        vec3 kc = ghostSat(vCol.rgb);
        // Deep tinted glass inside a brighter edge, like the body's lower half; by day deeper still,
        // so it holds against bright snow and never reads as cream.
        float farDay = smoothstep(9.0, 26.0, length(cameraPosition - vWorldPos)) * day;
        vec3 deep = kc * kc * mix(0.42, 0.18, farDay);
        float rim = smoothstep(0.3, 0.9, fres);
        vec3 col = mix(mix(deep, kc * 0.7, 0.45 - 0.2 * day), kc * mix(1.35, 1.08, day), rim * (1.0 - 0.7 * farDay));
        // Runners: a hot line of the kind colour, past the bloom threshold at night and in the glow.
        // (By day a touch deeper, so the gold runs amber rather than lemon and the mint stays mint.)
        vec3 hot = mix(kc * (1.7 + 1.6 * glowK), mix(kc, kc * kc * 1.1, 0.35) * (1.1 + 0.5 * glowK), day);
        float g = max(vGlow, 0.0);
        col = mix(col, hot, g);
        float shimmer = 0.88 + 0.12 * sin(vWorldPos.y * 9.0 + (vWorldPos.x + vWorldPos.z) * 2.0 - uTime * 4.5);
        float a = mix((mix(0.2, 0.3, day) + mix(0.32, 0.45, day) * rim) * shimmer, mix(0.5, 0.66, day), g);
        a = mix(a, max(a, 0.85), farDay);
        // The lap (legs): a soft fill with only a breath of edge, so the limbs never draw their own
        // outlines (an x-ray tangle) and the lower body reads as the glass thinning into the sled.
        if (vGlow < -0.5) {
          col = mix(mix(deep, kc * 0.75, 0.5), kc, 0.3 * rim);
          a = (mix(0.1, 0.16, day) + 0.1 * rim) * shimmer;
          a = mix(a, 0.85, farDay);
        }
        a *= vCol.a;
        float d = length(cameraPosition - vWorldPos);
        float fogF = smoothstep(uFogNear, uFogFar * 1.4, d) * (1.0 - 0.92 * glowK);
        col = mix(col, uFog, fogF * 0.2);
        a *= (1.0 - fogF * 0.6) * smoothstep(0.5, 1.6, d);
        gl_FragColor = vec4(linearToOutputTexel(vec4(col, 1.0)).rgb * a, a * mix(0.72, 1.0, day));
      }
    `,
  }));
}
let markerGeo: BufferGeometry | null = null;

function markerGeometry(): BufferGeometry {
  if (!markerGeo) {
    const parts = [new CylinderGeometry(0.05, 0.06, 1.5, 6).translate(0, 0.75, 0), new BoxGeometry(0.26, 0.06, 0.26).translate(0, 1.5, 0)].map((g) => {
      const n = g.toNonIndexed();
      n.deleteAttribute('uv');
      const count = n.getAttribute('position').count;
      const col = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) col.set([0.3, 0.22, 0.2], i * 3);
      n.setAttribute('color', new BufferAttribute(col, 3));
      n.computeVertexNormals();
      return n;
    });
    markerGeo = mergeGeometries(parts);
  }
  return markerGeo!;
}

/** A ghost's own motion, in its vertex shader (round 7): the hero's secondary motion on a replay. uPose
 *  is x how far the arms are lifted out from the sides (radians: out in the air, down on the snow), y the
 *  body's squash about its seat (1 none: a landing compresses it and it springs back), z the bob of the
 *  pom-pom and the hood (metres), w the seat's height; uShoulder is where the right arm hangs from. The
 *  depth prepass runs the same code, so the glass's front surface still passes LEQUAL. */
const GHOST_POSE_GLSL = /* glsl */ `
  attribute float aPart;
  uniform vec4 uPose;
  uniform vec4 uShoulder;
  vec3 ghostPose(vec3 p, inout vec3 nrm) {
    if (aPart < -2.5) {
      float s = aPart < -3.5 ? 1.0 : -1.0;
      vec3 sh = vec3(s * uShoulder.x, uShoulder.y, uShoulder.z);
      // (Round 8: uShoulder.w raises the right arm over the left by twice itself, for a ghost's trick pose.)
      float a = s * (uPose.x + s * uShoulder.w);
      float c = cos(a);
      float sn = sin(a);
      vec3 q = p - sh;
      q.xy = vec2(q.x * c - q.y * sn, q.x * sn + q.y * c);
      nrm.xy = vec2(nrm.x * c - nrm.y * sn, nrm.x * sn + nrm.y * c);
      p = q + sh;
    }
    p.y += max(aPart, 0.0) * uPose.z;
    p.y = uPose.w + (p.y - uPose.w) * uPose.y;
    return p;
  }
`;

/** Glass (round 7, ART.md 6): the shared ghost material with the hero lane's own terms worked into it.
 *    A refraction that needs no scene texture: the sight line is bent through the body as through a
 *    lens, and what it would land on is drawn inside the glass, the sky and the snow of the frame the
 *    ghost is in (the shared palette), upside down and squeezed as a glass ball shows them, tinted by
 *    how much glass it passed through. The body covers what is really behind it there, which is what
 *    sells the bend. (A screen-space sample of the frame would be truer where a tree stands behind a
 *    ghost; the frame is not readable while it is being drawn, and at the size a ghost is, the sky over
 *    the snow is what is behind it.)
 *    A hard glint and a soft one from the frame's light, and a second, dimmer glint through the far side.
 *    A spirit's own glow: a light in the chest that breathes, in the kind colour.
 *  `level` 2 is all of it (High), 1 drops the far glint and the breathing (Medium), 0 is the shared
 *  material as it was, with the ghost's motion (Low). Mint stays mint: every term is multiplied through
 *  the kind colour, never added over it in white. */
function ghostGlassMaterial(color: Color, gold: number, level: number, pose: { value: Vector4 }, shoulder: { value: Vector4 }): ShaderMaterial {
  const m = makeGhostMaterial(color, gold);
  m.uniforms.uPose = pose;
  m.uniforms.uShoulder = shoulder;
  m.uniforms.uSkyZenith = shared.uSkyZenith;
  m.uniforms.uSkyHorizon = shared.uSkyHorizon;
  m.uniforms.uSnowShade = shared.uSnowShade;
  m.uniforms.uSunColor = shared.uSunColor;
  const v0 = m.vertexShader;
  let vs = v0.replace('varying vec3 vN;', GHOST_POSE_GLSL + '\n      varying vec3 vN;');
  vs = vs.replace('vec4 wp = modelMatrix * vec4(position, 1.0);', 'vec3 gn = normal;\n        vec3 gp = ghostPose(position, gn);\n        vec4 wp = modelMatrix * vec4(gp, 1.0);');
  vs = vs.replace('vN = normalize(mat3(modelMatrix) * normal);', 'vN = normalize(mat3(modelMatrix) * gn);');
  vs = vs.replace('gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);', 'gl_Position = projectionMatrix * modelViewMatrix * vec4(gp, 1.0);');
  if (!vs.includes('gl_Position = projectionMatrix * modelViewMatrix * vec4(gp, 1.0);') || !vs.includes('ghostPose(position')) {
    console.warn('ghost material: vertex anchors not found, ghost motion disabled');
    vs = v0;
    // (The depth prepass must then stand still too.)
    pose.value.set(0, 1, 0, 0);
  }
  m.vertexShader = vs;
  if (level <= 0) return m;
  let fs = m.fragmentShader.replace('uniform vec3 uSnowLit;', 'uniform vec3 uSnowLit;\n      uniform vec3 uSkyZenith;\n      uniform vec3 uSkyHorizon;\n      uniform vec3 uSnowShade;\n      uniform vec3 uSunColor;');
  const faceAt = 'face = mix(face, deep * 0.85, inner * 0.5);';
  const rimAt = 'float rimA =';
  if (!fs.includes(faceAt) || !fs.includes(rimAt) || !fs.includes('uniform vec3 uSkyZenith;')) {
    console.warn('ghost material: fragment anchors not found, glass disabled');
    return m;
  }
  fs = fs.replace(
    faceAt,
    /* glsl */ `${faceAt}
        // Glass. The sight line bent through the body: a lens shows the world behind it upside down, so
        // the bent ray's height is turned over, and it is squeezed toward the middle of the body.
        vec3 gBent = refract(-v, n, 0.72);
        float gH = -(gBent.y * 1.6 + n.y * 0.55) + 0.05 * sin(vWorldPos.y * 7.0 + uTime * 1.3);
        vec3 gSky = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.75, gH));
        vec3 gSnow = mix(uSnowLit, uSnowShade, smoothstep(0.0, -0.6, gH) * 0.8);
        vec3 gBehind = mix(gSnow, gSky, smoothstep(-0.05, 0.05, gH));
        // Thicker glass takes more of the kind colour out of what it shows (and never lets a pale sky
        // through as cream: the tint's floor is the kind colour itself).
        float gThick = 1.0 - fres;
        vec3 gSeen = gBehind * mix(mix(vec3(1.0), kc, 0.62), kc * kc, 0.55 * gThick) * mix(0.9, 0.6, day);
        float gK = ${level >= 2 ? '0.62' : '0.45'} * smoothstep(0.02, 0.3, gThick) * rise * (1.0 - uGlass * 0.3) * mix(0.55, 1.0, min(uBody, uNear));
        // (Down the course the bent sky is a pale smear over a small body: there it is all but plain glass.)
        gK *= 1.0 - 0.85 * farDay;
        face = mix(face, max(gSeen, deep * 0.6), gK);`,
  );
  fs = fs.replace(
    rimAt,
    /* glsl */ `// (Where the glass shows the bent world it covers the real one.)
        body = mix(body, max(body, 0.82 * uFade * uFade * rise * mix(0.45, 1.0, uNear)), gK);
        // The frame's light on the glass: a hard point and a soft sheen where it strikes${level >= 2 ? ', and a dimmer point where it leaves through the far side' : ''}.
        vec3 gR = reflect(-v, n);
        float gSpec = pow(max(dot(gR, uSunDir), 0.0), 70.0) * 1.6 + pow(max(dot(gR, uSunDir), 0.0), 9.0) * 0.22;
        ${level >= 2 ? 'gSpec += pow(max(dot(reflect(-v, -n), uSunDir), 0.0), 26.0) * 0.4;' : ''}
        vec3 gLight = mix(uSunColor, vec3(1.0), 0.35) * mix(kc, vec3(1.0), 0.45);
        col += gLight * gSpec * rise * uFade * mix(0.7, 1.0, day);
        // The spirit's own light: low in the chest, in the kind colour${level >= 2 ? ', breathing' : ''}.
        float gHeart = exp(-pow((vH - 0.62) / 0.3, 2.0)) * gThick * gThick;
        col += kc * gHeart * (0.28 + 0.5 * glowK) * ${level >= 2 ? '(0.8 + 0.2 * sin(uTime * 2.1 + vWorldPos.x))' : '0.9'};
        ${rimAt}`,
  );
  m.fragmentShader = fs;
  return m;
}

/** Depth only, pushed back a hair so the glass pass's front surface always wins LEQUAL. The
 *  dissolved lower body (legs and sled, all but invisible glass) writes no depth: an invisible sled
 *  would otherwise cut a sled-shaped hole in every wisp, spark and faint ghost drawn behind it. */
function makeDepthMaterial(pose: { value: Vector4 }, shoulder: { value: Vector4 }): ShaderMaterial {
  return withStencil(new ShaderMaterial({
    transparent: true,
    colorWrite: false,
    depthWrite: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 2,
    uniforms: { uCut: { value: 0.36 }, uPose: pose, uShoulder: shoulder },
    vertexShader: /* glsl */ `
      ${GHOST_POSE_GLSL}
      varying float vH;
      void main() {
        vH = position.y;
        vec3 gn = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(ghostPose(position, gn), 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uCut;
      varying float vH;
      void main() {
        if (vH < uCut) discard;
        gl_FragColor = vec4(0.0);
      }
    `,
  }));
}

/** Contract C10 on a ghost layer: it draws only off the rider's own pixels (see ghostStencil). */
function withStencil<M extends ShaderMaterial | MeshBasicMaterial>(m: M): M {
  ghostStencil(m);
  return m;
}

// Wisp ribbon tails: one merged, camera-facing strip per ghost, rebuilt in place every frame. The
// body dissolves from the chest down, and the wisp carries on from the waist: a luminous ribbon that
// streams out to one side and flutters, so it reads from the chase camera even at thumbnail size.
// The tail follows the ghost's horizontal path only and is at most 2.6 m long, so a ghost in the air
// or mid-flip trails a ribbon behind it, never a column of smoke above it.
const WISP_SEG = 12;
const WISP_PTS = WISP_SEG + 1;
const HIST = 32;
const WISP_LIFT = 0.5 * RIDER_SCALE;
const WISP_MAX = 2.6;
/** The aura's centre (the chest, in the rider model) and radius: a soft glow round head and shoulders. */
const AURA_LIFT = 0.98 * RIDER_SCALE;
const AURA_R = 0.82 * RIDER_SCALE;

function wispMaterial(): ShaderMaterial {
  return withStencil(new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    // The strip is rebuilt facing the camera, but its winding flips with the side it is seen from.
    side: DoubleSide,
    blending: NormalBlending,
    premultipliedAlpha: true,
    uniforms: {
      uTime: shared.uTime,
      uSnowLit: shared.uSnowLit,
      uFog: shared.uFog,
      uFogNear: shared.uFogNear,
      uFogFar: shared.uFogFar,
      uGlow: { value: 1 },
      uMood: { value: 0 },
      // Clip-space y where the ribbon starts and finishes fading out under the top HUD row.
      uTop: { value: new Vector2(0.7, 0.8) },
    },
    vertexShader: /* glsl */ `
      attribute vec2 aUv;
      attribute vec4 aCol;
      varying vec2 vUv;
      varying vec4 vCol;
      varying vec3 vWorldPos;
      varying float vNdcY;
      void main() {
        vUv = aUv;
        vCol = aCol;
        vWorldPos = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
        vNdcY = gl_Position.y / max(gl_Position.w, 1e-3);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSnowLit;
      uniform vec3 uFog;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform float uGlow;
      uniform float uMood;
      uniform vec2 uTop;
      varying vec2 vUv;
      varying vec4 vCol;
      varying vec3 vWorldPos;
      varying float vNdcY;
      ${GHOST_MOOD_GLSL}
      void main() {
        float t = vUv.x;
        float across = abs(vUv.y);
        float soft = 1.0 - smoothstep(0.42, 1.0, across);
        float edge = smoothstep(0.1, 0.85, across);
        // A gentle noise scrolling back along the ribbon breaks it into wisps, more toward the tip:
        // a smooth ribbon read as an opaque mint blade.
        float nz = 0.65 * ghostNoise(vec2(t * 6.0 - uTime * 2.2, vUv.y * 1.3 + 3.7)) + 0.35 * ghostNoise(vec2(t * 13.0 - uTime * 3.6, vUv.y * 2.4));
        float breakup = mix(1.0, 0.3 + 0.9 * nz, smoothstep(0.05, 0.55, t));
        // It grows softly out of the dissolving body (no hard start at the waist) and fades to
        // nothing over the last 60% of its length.
        float a = soft * smoothstep(0.0, 0.16, t) * (1.0 - smoothstep(0.4, 1.0, t)) * breakup * vCol.a;
        float d = length(cameraPosition - vWorldPos);
        float glowK = max(ghostBlaze(uGlow), uMood);
        a *= (1.0 - smoothstep(uFogNear, uFogFar * 1.4, d) * 0.7 * (1.0 - 0.92 * glowK)) * smoothstep(1.2, 3.6, d);
        // A ghost overhead never runs its tail through the race pills along the top of the screen.
        a *= 1.0 - smoothstep(uTop.x, uTop.y, vNdcY);
        float day = ghostDay(uSnowLit);
        // A hot core inside a saturated edge: by day the edge deepens toward teal (amber, crimson) so
        // the ribbon holds its own against bright snow, by night it is the plain kind colour.
        vec3 kc = ghostSat(vCol.rgb);
        vec3 deep = kc * kc * 0.5;
        vec3 core = mix(kc * 1.12, vec3(1.0), 0.14 * (1.0 - day));
        vec3 col = mix(core, mix(kc, deep, day), edge);
        // Hot in the whiteout; in the dark moods a little less, so the core keeps its mint.
        col *= 1.0 + max(ghostBlaze(uGlow) * 0.9, uMood * 0.45) * (1.0 - edge);
        // By day the ribbon tints the snow (a glassy veil, not paint); at night it is pure light.
        float cover = a * mix(0.12, 0.78, day);
        gl_FragColor = vec4(linearToOutputTexel(vec4(col, 1.0)).rgb * a, cover);
      }
    `,
  }));
}

/** Soft kind-tinted blob on the snow: a shadow by day, a pool of ghost light at night. */
function shadowMaterial(): ShaderMaterial {
  return withStencil(new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    side: DoubleSide,
    blending: NormalBlending,
    premultipliedAlpha: true,
    uniforms: { uSnowLit: shared.uSnowLit, uFog: shared.uFog, uFogNear: shared.uFogNear, uFogFar: shared.uFogFar },
    vertexShader: /* glsl */ `
      attribute vec2 aUv;
      attribute vec4 aCol;
      attribute vec3 aGlow;
      varying vec2 vUv;
      varying vec4 vCol;
      varying vec3 vGlow;
      varying vec3 vWorldPos;
      void main() {
        vUv = aUv;
        vCol = aCol;
        vGlow = aGlow;
        vWorldPos = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSnowLit;
      uniform vec3 uFog;
      uniform float uFogNear;
      uniform float uFogFar;
      varying vec2 vUv;
      varying vec4 vCol;
      varying vec3 vGlow;
      varying vec3 vWorldPos;
      ${GHOST_MOOD_GLSL}
      void main() {
        float r = length(vUv);
        float a = smoothstep(1.0, 0.1, r) * vCol.a;
        a *= 1.0 - smoothstep(uFogNear, uFogFar, length(cameraPosition - vWorldPos));
        float day = ghostDay(uSnowLit);
        vec3 col = mix(vGlow, vCol.rgb, day);
        gl_FragColor = vec4(linearToOutputTexel(vec4(col, 1.0)).rgb * a, a * day);
      }
    `,
  }));
}

/** A soft additive glow round each ghost's head and shoulders: spirit light, not a glass statue.
 *  Faint by day (a breath of mint where the head meets the sky), a real halo at night and in the
 *  glowing moods. Depth tested, so the rider in front of a ghost always hides it. */
function auraMaterial(): ShaderMaterial {
  return withStencil(new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uSnowLit: shared.uSnowLit, uFog: shared.uFog, uFogNear: shared.uFogNear, uFogFar: shared.uFogFar, uMood: { value: 0 }, uGlow: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec2 aUv;
      attribute vec4 aCol;
      varying vec2 vUv;
      varying vec4 vCol;
      varying vec3 vWorldPos;
      void main() {
        vUv = aUv;
        vCol = aCol;
        vWorldPos = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSnowLit;
      uniform vec3 uFog;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform float uMood;
      uniform float uGlow;
      varying vec2 vUv;
      varying vec4 vCol;
      varying vec3 vWorldPos;
      ${GHOST_MOOD_GLSL}
      void main() {
        // Taller than wide (head over shoulders), falling off smoothly to nothing at the quad's edge.
        vec2 q = vUv * vec2(1.25, 1.0);
        float r2 = dot(q, q);
        float g = exp(-r2 * 3.2) * (1.0 - smoothstep(0.55, 1.0, r2));
        float day = ghostDay(uSnowLit);
        float glowK = max(ghostBlaze(uGlow), uMood);
        float d = length(cameraPosition - vWorldPos);
        float k = mix(0.55 * (1.0 + 1.4 * glowK), 0.07 * (1.0 + glowK), day) * (1.0 - smoothstep(uFogNear, uFogFar * 1.6, d) * (1.0 - 0.9 * glowK));
        vec3 col = ghostSat(vCol.rgb) * g * k * vCol.a;
        gl_FragColor = vec4(linearToOutputTexel(vec4(col, 1.0)).rgb, 1.0);
      }
    `,
  }));
}

/** A ghost's height on screen (a share of the frame's) from which one nearer the lens than the rider dissolves
 *  whatever holds it, and over how much more it is gone (round 7: the rider stands about a fifth of the frame). */
const FILL_FROM = 0.2;
const FILL_SPAN = 0.12;

/** Pool ghosts beyond the nearest few keep their bodies but lose their tags. */
const POOL_TAGS = 3;
/** A collapsed tag's dot (CSS px, its ring included). */
const DOT = 12;
const TAG_RANGE = 140;
const MARK_RANGE = 70;

const tmp = new Vector3();
const tmpP = new Vector3();
const tmpF = new Vector3();
const tmpA = new Vector3();
const UP = new Vector3(0, 1, 0);
const AX = new Vector3(1, 0, 0);
const AZ = new Vector3(0, 0, 1);
const tmpN = new Vector3();
const hip = new Vector3();
const tmpQ = new Quaternion();
const sledQ = new Quaternion();
const grad = { x: 0, z: 0 };

const smooth01 = (x: number) => {
  const k = x < 0 ? 0 : x > 1 ? 1 : x;
  return k * k * (3 - 2 * k);
};
const mix01 = (a: number, b: number, k: number) => a + (b - a) * k;

function newTag(art: TagArt, prio: number): Tag {
  return { art, prio, x: 0, y: 0, scale: 1, d: 0, dp: 0, ok: false, want: false, held: 0, a: 0, w: 0, h: 0, op: '0', tx: -1e9, ty: -1e9, ts: -1e9, stacked: false, dot: false, wantDot: false };
}

/** A ghost whose track ran out at or past the finish line finished its run; anywhere else it crashed
 *  (GhostPose.done says only that the track has ended). */
/** Round 11: how far into a ghost's gift reach the rider is (0 to 1), by how far the ghost is ahead (m, along the run)
 *  and across (m): full from 3 m behind it to level and inside GIFT_DX across, easing to nothing at 16 m behind and
 *  2.5 m wider. */
export function giftReach(ahead: number, across: number): number {
  if (ahead < -0.5 || ahead > 16) return 0;
  const along = ahead <= 3 ? 1 : 1 - (ahead - 3) / 13;
  const side = across <= GIFT_DX ? 1 : Math.max(0, 1 - (across - GIFT_DX) / 2.5);
  return along * side;
}

export function rodeHome(z: number, finishZ: number): boolean {
  return z >= finishZ - 0.5;
}

/** Seconds a finished ghost takes to fade, riding on into the square, and how hard it eases up. */
const HOME_FADE_S = 2.6;
const HOME_BRAKE = 7;

/** Metres a finished ghost has ridden on, `t` seconds after its track ended at `speed`. */
export function coastOn(speed: number, t: number): number {
  const stop = speed / HOME_BRAKE;
  const s = Math.min(Math.max(0, t), stop);
  return speed * s - 0.5 * HOME_BRAKE * s * s;
}

export class GhostVisuals {
  readonly root = new Object3D();
  /** Every label, drawn in the canvas in one call (labels.ts). */
  readonly batch = new LabelBatch();
  private items: Item[] = [];
  private near: Item[] = [];
  private nearD: number[] = [];
  private glow = 1;
  labels = true;
  /** A mirrored run (the modes lane): the edge chip measures its rival on the screen as the player sees it. */
  mirrored = false;
  /** The title's attract reel: ghosts may race closer beside the hero before they fade. */
  reel = false;
  /** The rider is in a slipstream this frame (the sim's drafting): the ghost it rides behind lays a
   *  mint wake on the snow (trails.ts) and glows a little brighter. */
  drafting = false;
  /** The wake's eased strength (0 to 1) and its ghost's linear kind colour (world.ts streams motes of
   *  it past the runners). */
  wakeK = 0;
  readonly wakeCol = new Color();
  private wakeIdx = -1;
  /** Round 11 (the ghosts' gift, rivals.ts): a run with the gift on and the rider riding clean (world.ts sets it each
   *  frame); the ghosts that have given this run (their 'steal' beats with gift), so the rest may still. */
  giftsOn = false;
  private readonly gifted = new Set<number>();
  private lanternMat = withStencil(new MeshBasicMaterial({ color: '#8FF3E4', transparent: true, blending: AdditiveBlending, depthWrite: false }));
  private markerMat = makeToonMaterial({ coolShade: 0.5 });
  private lanternGeo = new SphereGeometry(0.16, 10, 8);
  private wispMat = wispMaterial();
  private shadowMat = shadowMaterial();
  private auraMat = auraMaterial();
  private sledMat = sledGlassMaterial();
  private wisp: Mesh | null = null;
  private shadow: Mesh | null = null;
  private aura: Mesh | null = null;
  /** Every ghost's glass sled in one mesh, and every ghost's runner lines in one more. */
  private sleds: Mesh | null = null;
  private trails: GhostTrails | null = null;
  /** 0 to 1: how much brighter ghosts glow in this mood (night, a dark dusk sky, the whiteout). */
  private mood = 0;
  private lastTime = NaN;
  private dt = 0;
  // Reused every frame: label candidates, placed rects (x0, y0, x1, y1).
  private cands: Tag[] = [];
  private pool: Tag[] = [];
  private rects = new Float32Array(64 * 4);
  /** How many of `rects` are placed this frame (the first is the rider's). */
  private nr = 0;
  /** Scratch: one wisp centre line. */
  private wc = new Float32Array(WISP_PTS * 3);
  private riderRect: Rect = { x0: -1, y0: -1, x1: -1, y1: -1 };
  private viewW = 0;
  private byPrio = (a: Tag, b: Tag) => a.prio - b.prio || a.d - b.d;
  private byPlayer = (a: Tag, b: Tag) => a.dp - b.dp;
  // The off-screen rival marker: an edge chevron pointing at the ghost the HUD's rival pill names.
  /** The gap text on the chip, and the name before it (round 10: a bare "13 m" said nothing of who). */
  private rivalTxt = '';
  private rivalName = '';
  /** Round 12 (q1): the edge chip's ask, rewritten in place (a rider's name: your fall's and save's lines hush it). */
  private readonly edgeAsk: Ask = edgeAsk();
  private rivalA = 0;
  private rivalId = -1;
  /** The chip's kind colour. */
  private rivalC: RGB = rgb(GHOST_COLORS.pool);
  /** The chip's width (0 until its digits are in the atlas). */
  private rivalW = 0;
  /** Safe-area insets (CSS px), read once per viewport size from a probe padded with env(). */
  private safe = { t: 0, r: 0, b: 0, l: 0 };
  private safeProbe: HTMLDivElement;
  private viewKey = -1;
  /** Seconds the rival has been off screen (it must stay off a moment before the marker shows). */
  private rivalOff = 0;
  private rivalX = 0;
  private rivalY = 0;
  private rivalAng = 0;
  /** The rival is within 3 m: the chip pulses. */
  private rivalClose = false;
  /** Seconds since the run began (passes in its first moments, off the start line, are no news). */
  private runT = 0;

  /** The top safe-area inset (CSS px), as of the last update. */
  get safeTop(): number {
    return this.safe.t;
  }

  constructor(
    private course: Course,
    host: HTMLElement,
  ) {
    // Safe-area insets, read once a viewport size from a hidden probe padded with env().
    this.safeProbe = document.createElement('div');
    this.safeProbe.setAttribute('aria-hidden', 'true');
    this.safeProbe.style.cssText =
      'position:absolute;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    host.appendChild(this.safeProbe);
  }

  setCourse(course: Course): void {
    this.course = course;
    this.trails?.setCourse(course);
  }

  /** Blizzard makes ghosts blaze so they can guide you through the white. Called after the mood's
   *  palette is applied: on dark snow (Lantern Night, Haunted Hollow) and under a dark dusk sky (Comet
   *  Night) the ghosts glow brighter too, with longer, hotter wisps, so the one you are chasing stays
   *  a light in the frame instead of fading into the night with the ridges. */
  /** Core ride: the nearest ghosts light the snow they ride on (lights.ts), and one you have just passed bursts with it. */
  private castLight(player: Vector3): void {
    if (this.reel) return;
    const most = fx.tier === 0 ? 1 : LIGHTS;
    const night = this.mood;
    const k = (LIGHT_DAY + (LIGHT_NIGHT - LIGHT_DAY) * night) / Math.max(0.2, shared.uLampK.value);
    // (The nearest to the rider first, by a pass over the field for each light: nothing is made a frame.)
    let from = -1;
    for (let n = 0; n < most; n++) {
      let best: Item | null = null;
      let bd = Infinity;
      for (const it of this.items) {
        if (it.shown < 0.08 && it.reactT < 0) continue;
        const d = it.sledP.distanceToSquared(player);
        if (d > from && d < bd) {
          bd = d;
          best = it;
        }
      }
      if (!best || bd > 90 * 90) return;
      from = bd;
      const flash = best.reactT >= 0 && !this.feel.reduced ? Math.exp(-best.reactT * 5) : 0;
      const p = best.sledP;
      pushLocalLight(p.x, p.y + 0.7, p.z, best.col.r, best.col.g, best.col.b, LIGHT_R + (FLASH_R - LIGHT_R) * flash, k * (Math.max(best.shown, flash) + FLASH_K * flash));
    }
  }

  setGlow(g: number): void {
    this.glow = g;
    const lum = (c: Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    const night = 1 - smooth01((lum(shared.uSnowLit.value) - 0.25) / 0.4);
    const dusk = 1 - smooth01((lum(shared.uSkyZenith.value) - 0.012) / 0.03);
    this.mood = Math.min(1, Math.max(night, dusk, smooth01((g - 1.4) / 0.8)));
    this.wispMat.uniforms.uGlow.value = g;
    this.wispMat.uniforms.uMood.value = this.mood;
    this.auraMat.uniforms.uGlow.value = g;
    this.auraMat.uniforms.uMood.value = this.mood;
    this.sledMat.uniforms.uGlow.value = g;
    this.sledMat.uniforms.uMood.value = this.mood;
    for (const it of this.items) {
      it.mat.uniforms.uGlow.value = g;
      it.mat.uniforms.uMood.value = this.mood;
    }
  }

  /** This frame's feel (the duel ghost, the best and friend lines), for update(). */
  private feel: Feel = IDLE_FEEL;
  /** Seconds since the last landing stamp (stomp or finale stamp), and since the last trick whisper. */
  private sinceStamp = Infinity;
  private sinceTrick = Infinity;
  /** The ghost the HUD names (contract C11), as of the last update. */
  private rivalNow = -1;
  /** Tags for the gold-white band of your best and the mint band of a friend's line (contract C8,
   *  priority 2 like the crash markers), created on first use. */
  private bestTag: Tag | null = null;
  private friendTag: Tag | null = null;
  private bestTxt = '';
  private friendTxt = '';
  /** The side of the course each line tag stands on (-1 or 1): away from the rider, chosen while the
   *  tag is hidden and kept while it shows (the rider rides the middle, where a centred tag hid). */
  private bestSide = 1;
  private friendSide = -1;
  /** This run's graveyard tags over their cairns (contract C8: priority 2 like the crash markers, so
   *  never a dot; one touching the HUD or another tag hides). Kept across setField. */
  private graves: Array<{ tag: Tag; x: number; y: number; z: number }> = [];

  /** This run's graveyards (World.setGraveyards forwards the placed cairns, sim metres, with the tag's
   *  anchor height): a two-line tag at each, the place's name over '4 ghosts fell here', on every tier
   *  (Low draws no cairn). An empty list clears them. */
  setGraveyards(list: ReadonlyArray<GravePlace>): void {
    this.graves = list.map((g) => {
      const copy = graveCopy(g.name, g.fell);
      const tag = newTag({ form: 'grave', c: rgb(GHOST_COLORS.pool), a: null, emblem: null, text: copy.name, sub: copy.line }, 2);
      tag.pull = true;
      return { tag, x: g.x, y: g.y, z: g.z };
    });
  }

  /** This frame's named moments and feel: the start-line call pings its ghost's ring, a stamp quiets
   *  the rival's tag, and a ghost's trick near you swaps its name for the trick. Never keeps the list. */
  beats(list: readonly Beat[], feel: Feel): void {
    this.feel = feel;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.type === 'stomp' || (b.type === 'finale' && b.stamp)) {
        this.sinceStamp = 0;
        // The rival's tag never changes under the stamp: a swap on it ends now.
        const r = this.items.find((it) => it.id === this.rivalNow);
        if (r && r.trickT > 0) this.endTrick(r);
      } else if (b.type === 'raceCall') {
        const it = this.items.find((g) => g.id === b.ghost.id);
        if (it) it.callT = CALL_HOLD;
      } else if (b.type === 'steal' && b.gift) {
        this.gifted.add(b.ghost.id);
      } else if (b.type === 'passedBy' && b.wreck) {
        // A ghost riding past your wreck: the HUD's pill names it, so its tag pings its ring and, for as
        // long as the call runs, counts as the rival's (ringed, placed first, pulled in from the edge).
        // The pill names only the latest passer, so one that rode past just before gives its ring and
        // its ping up (in a pack an earlier passer kept the slot and the named ghost's tag never showed).
        // It shows on the pill's own frame: a tag hidden until now skips the tenth of a second a tag
        // settles (one not placed this frame still waits, contract C8).
        const it = this.items.find((g) => g.id === b.ghost.id);
        for (const o of this.items) if (o !== it && o.wreckT > 0) o.callT = o.wreckT = 0;
        if (it) {
          it.callT = it.wreckT = CALL_HOLD;
          it.tag.held = Math.max(it.tag.held, 0.1);
        }
        this.riderSays(b.ghost.id, b.muted, true);
      } else if (b.type === 'passedBy') {
        // (Round 11, clear3: the rider the line names shows its tag at once and keeps its place while the line runs.)
        const it = b.muted ? undefined : this.items.find((g) => g.id === b.ghost.id);
        if (it && !this.reel) {
          it.saidT = CALL_HOLD;
          it.tag.held = Math.max(it.tag.held, 0.1);
        }
        this.riderSays(b.ghost.id, b.muted, true);
      } else if (b.type === 'pass') {
        // You passed it: its pill flashes, drops back and shrinks, then settles (the world shatters
        // its glass into petals, world.ts passFx).
        const it = this.items.find((g) => g.id === b.ghost.id);
        if (it && !this.reel) it.dropT = DROP_HOLD;
        if (it && !this.reel && !b.muted) it.reactT = 0;
        this.riderSays(b.ghost.id, b.muted, false);
      } else if (b.type === 'grudgeSettled') {
        // A settled grudge is a grudge no more this run: its tag drops the word, so the one riding past
        // your wreck never contradicts the card.
        const it = this.items.find((g) => g.id === b.ghost.id);
        if (it) this.dropWord(it);
      } else if (b.type === 'ghostTrick') {
        const it = this.items.find((g) => g.id === b.ghost.id);
        if (!it) continue;
        // A perfect landing rings the tag once; a spin or a flip swaps the name for the trick. The
        // rival's tag stays as it is under a fresh stamp.
        if (it.id === this.rivalNow && this.sinceStamp < STAMP_QUIET) continue;
        if (b.quality === 'perfect') it.stompT = STOMP_HOLD;
        // (Round 11, clear3: a tag never shows a trick in place of its name: "Backflip" read as a rider called Backflip,
        // and the pill beside it named a ghost the tags no longer did. The ring says a landing; the name stays.)
      }
    }
  }

  /** A signature rider's line on a pass: one of its `pass` lines when it goes by you, of its `passed`
   *  lines when you go by it. Start-line jostles (muted) say nothing. */
  private riderSays(id: number, muted: boolean, byIt: boolean): void {
    if (muted || !this.labels || this.reel) return;
    const it = this.items.find((g) => g.id === id);
    // (Round 10: the deck's words for what it says, by the rider: deck/names.ts riderSaid.)
    const r = it?.rider;
    if (!it || !r) return;
    const line = this.riderLine(it, riderSaid(r, byIt ? 'pass' : 'passed'));
    if (line) this.say(id, line);
  }

  /** Drops the tag's kind word for the rest of the run (a settled grudge): a trick swap on it ends
   *  first, and the pill is measured again on its next placement. */
  private dropWord(it: Item): void {
    if (!it.kw || it.kwOff) return;
    this.endTrick(it);
    it.kwOff = true;
    it.tag.art.sub = null;
    it.tag.w = 0;
  }

  private endTrick(it: Item): void {
    it.trickT = 0;
    if (!it.tw) return;
    it.tw = '';
    if (it.nameW) {
      it.tag.w = it.nameW;
      it.tag.h = it.nameH;
    }
  }

  /** The field's ghosts. `sled` is the sled each rode (a pool record's sled id; absent, the wooden
   *  sled): its glass sled takes that shape, and the ghost sits it as the rider would. */
  setField(list: Array<{ id: number; name: string; kind: GhostKind; role?: GhostRole; nemesis?: boolean; sled?: number }>): void {
    this.clear();
    // A new field's names: the atlas starts over (its glyphs and digits come back on first use).
    this.batch.reset();
    this.rivalW = 0;
    this.sayIt = null;
    list.forEach((g, n) => {
      const color = new Color(GHOST_COLORS[g.kind]);
      // Your best rides in gold-white glass; the others in the default spectral glass.
      const sled = g.sled !== undefined && g.sled >= 0 && g.sled <= 5 ? Math.floor(g.sled) : 0;
      const seat = sledSeat(sled);
      // The ghost's own motion (GHOST_POSE_GLSL): at rest until its first frame.
      const pose = { value: new Vector4(0, 1, 0, seat.y) };
      const pitch = -0.15 - seat.lean;
      const sh = RIDER_SHOULDER.clone().applyAxisAngle(AX, pitch).add(tmp.set(0, seat.y, seat.z));
      const shoulder = { value: new Vector4(sh.x, sh.y, sh.z, 0) };
      const mat = ghostGlassMaterial(color, g.kind === 'you' ? 1 : 0, this.glass, pose, shoulder);
      mat.uniforms.uGlow.value = this.glow;
      mat.uniforms.uMood.value = this.mood;
      const depth = makeDepthMaterial(pose, shoulder);
      // A signature rider wears its hat in the same glass (its body geometry carries it).
      const rider = signature(g.name, g.kind, n);
      // (Its body is made on its first pose, not here: a field set on the title comes before its replays do, and a
      // dozen seats and hats built for the very first frame, which draws none of them, cost it about 50 ms at 6x.)
      const mesh = new Mesh(NO_BODY, [depth, mat]);
      mesh.frustumCulled = false;
      mesh.renderOrder = 5;
      // A ghost is the hero's size: the same toy, in glass.
      mesh.scale.setScalar(RIDER_SCALE);
      // Contract C7: your own best is never named by your own name, which read as a rival wearing it.
      // A grudge that has beaten you three runs running is a nemesis (rose, like any grudge).
      // (Round 10: the kind words from the deck. The grudge is not named before run 11: it is the ghost who beat you.)
      const kw = g.kind === 'pool' || g.kind === 'you' ? null : g.kind === 'grudge' ? tr(g.nemesis ? 'label.kind.nemesis' : 'label.kind.grudge') : g.kind === 'friend' ? tr('label.kind.challenge') : tr('label.kind.daily');
      const art: TagArt = { form: 'ghost', c: rgb(GHOST_COLORS[g.kind]), a: rider ? rgb(rider.accent) : null, emblem: rider?.emblem ?? null, text: g.kind === 'you' ? tr('label.best') : rider?.name ?? g.name, sub: kw };
      this.root.add(mesh);
      const special = g.kind === 'you' || g.kind === 'grudge' || g.kind === 'friend';
      this.items.push({
        id: g.id,
        kind: g.kind,
        name: g.name,
        mesh,
        mat,
        depth,
        sled,
        seat,
        hat: rider?.hat ?? null,
        body: false,
        pose,
        leanS: 0,
        leanV: 0,
        bob: 0,
        bobV: 0,
        pom: 0,
        pomV: 0,
        armS: 0,
        shoulder,
        trickK: 0,
        tPitch: 0,
        tRoll: 0,
        tLift: 0,
        lastYaw: 0,
        lastPitch: 0,
        lastY: NaN,
        lastVy: 0,
        sv0: 0,
        svN: 0,
        tilt: new Quaternion(),
        sledQ: new Quaternion(),
        sledP: new Vector3(),
        tag: newTag(art, special ? 0 : 1),
        marker: null,
        markTag: null,
        wasGrounded: true,
        fade: 1,
        tagOn: false,
        col: color,
        deep: color.clone().multiply(color).multiplyScalar(0.22),
        hist: new Float32Array(HIST * 3),
        hHead: 0,
        hCount: 0,
        air: 0,
        side: 0,
        passT: 0,
        basePrio: special ? 0 : 1,
        ringed: false,
        dim: 1,
        big: 1,
        shown: 0,
        posed: false,
        fxOn: false,
        sx: 0,
        sy: 0,
        sr: 0,
        sd: 0,
        tw: '',
        trickT: 0,
        nameW: 0,
        nameH: 0,
        callT: 0,
        stompT: 0,
        wreckT: 0,
        saidT: 0,
        reactT: -1,
        giftK: 0,
        kw,
        kwOff: false,
        duelOn: false,
        callOn: false,
        stompOn: false,
        dropT: 0,
        dropOn: false,
        rider,
        acc: rider ? new Color(rider.accent) : null,
        lift: rider ? HAT_LIFT[rider.hat] : 0,
        line: n,
      });
    });
    this.buildFx(list.length);
  }

  // The speech chip: one line at a time over a signature rider's tag.
  /** Its lines as wrapped (a line's text and its sprite), its accent, and its text. */
  private sayLines: Array<{ text: string; run: Run | null }> = [];
  private sayAcc: RGB = PAPER;
  private sayText = '';
  /** Round 12 (q1): the rider's line's ask, rewritten in place. */
  private readonly sayAsk: Ask = { id: 'say', place: 'low', rank: RANK.chatter, sys: 'chatter', words: '' };
  /** The ghost saying it, seconds left, seconds shown, its size (measured once per line), whether it
   *  shows this frame, and where it was last written. */
  private sayIt: Item | null = null;
  private sayT = 0;
  private sayAge = 0;
  private sayW = 0;
  private sayH = 0;
  private sayOn = false;
  /** Seconds it has shown (its pop). */
  private sayShown = 0;
  private sayX = -1e9;
  private sayY = -1e9;

  /**
   * A short line floated over a ghost's tag for 1.6 s: by default its signature rider's pass lines (the
   * ghost layer says them itself on the race's pass beats), and open to the game layer for any other
   * moment (`text`, at most about 30 characters). One chip at a time: a newer line takes the place of
   * one shown for at least 0.9 s, and otherwise waits its turn by being dropped. It shows only while
   * its ghost's full tag does (never over a dot), above it, and hides while it would touch the HUD, the
   * rider, another tag or the screen's edge (contract C8); a portrait phone shows none. Returns whether
   * the line was taken.
   */
  say(ghostId: number, text: string): boolean {
    const it = this.items.find((g) => g.id === ghostId);
    if (!it || !text || !this.labels || this.reel) return false;
    if (this.sayIt && this.sayT > 0 && this.sayAge < SAY_KEEP && this.sayIt !== it) return false;
    this.sayAcc = it.rider ? rgb(it.rider.accent) : rgb(GHOST_COLORS[it.kind]);
    // (Typographic apostrophes: the roster's lines are typed with straight ones.)
    this.sayText = text.replace(/'/g, '’');
    this.sayW = 0;
    this.sayIt = it;
    this.sayT = SAY_HOLD;
    this.sayAge = 0;
    this.sayOn = false;
    this.sayShown = 0;
    return true;
  }

  /** A signature rider's next line of one kind (it takes them in turn). */
  private riderLine(it: Item, lines: readonly string[] | undefined): string | null {
    if (!lines || lines.length === 0) return null;
    return lines[it.line++ % lines.length];
  }

  /** The chip over its ghost's tag, after the tags are placed (so it knows where its pill stands). */
  private placeSay(occluders: ReadonlyArray<Rect> | undefined, w: number, h: number, dt: number): void {
    const it = this.sayIt;
    if (!it) return;
    if (!this.sayW) this.wrapSay(w);
    this.sayT -= dt;
    this.sayAge += dt;
    const t = it.tag;
    let show = this.sayW > 0 && this.sayT > 0 && this.labels && !this.reel && !(w < h && w < 560) && t.want && t.a === 1 && !t.dot && !it.trickT;
    let x = 0;
    let y = 0;
    if (show) {
      const safe = this.safe;
      const hw = this.sayW / 2;
      x = Math.max(8 + safe.l + hw, Math.min(w - 8 - safe.r - hw, t.x));
      // The tag's transform puts its pointer at (t.x, t.y): its top is a pill's height above.
      y = t.y - t.h * t.scale - 9;
      const x0 = x - hw;
      const y0 = y - this.sayH;
      show = y0 > 6 + safe.t && !this.onHud(occluders, x0, y0, x + hw, y + 4, 6) && !this.hits(x0, y0, x + hw, y + 4);
      // (Round 12, q1: a rider's line is chatter to the Voice: under its rider's name, from run 3 in a quiet moment.)
      if (show && voice.on) {
        this.sayAsk.words = this.sayText;
        this.sayAsk.joins = t.vid;
        show = voice.state(this.sayAsk);
      }
      if (show) this.claim(x0, y0, x + hw, y + 4);
    }
    if (show) {
      this.sayX = x;
      this.sayY = y;
      // The pop plays the first time it shows; a chip that hides and returns comes back plain.
      this.sayShown += dt;
    }
    this.sayOn = show;
    if (this.sayT <= 0) {
      this.sayIt = null;
      this.sayOn = false;
    }
  }

  /** Wraps the chip's line to its width's cap (220 px, or three fifths of a narrow screen), balanced over
   *  two lines when it needs them, and sizes the chip. Leaves sayW at 0 until the atlas has the words. */
  private wrapSay(viewW: number): void {
    const max = Math.min(220, 0.6 * viewW) - 20;
    const whole = this.batch.run(this.sayText, 'say');
    if (!whole) return;
    let lines = [this.sayText];
    if (whole.w > max) {
      // The break that leaves the two lines nearest in length (text-wrap: balance).
      const words = this.sayText.split(' ');
      let best = Infinity;
      for (let k = 1; k < words.length; k++) {
        const a = words.slice(0, k).join(' ');
        const b = words.slice(k).join(' ');
        const d = Math.abs(a.length - b.length);
        if (d < best) {
          best = d;
          lines = [a, b];
        }
      }
    }
    this.sayLines = lines.map((text) => ({ text, run: lines.length === 1 ? whole : this.batch.run(text, 'say') }));
    let lw = 0;
    for (const l of this.sayLines) {
      if (!l.run) return;
      lw = Math.max(lw, l.run.w);
    }
    this.sayW = Math.ceil(lw + 20);
    this.sayH = Math.ceil(9 + FACES.say.lh * lines.length);
  }

  /** One merged mesh each for every wisp (the tails and the scarf wisps), every shadow, every halo,
   *  every glass sled and every pair of runner lines: five draw calls for the field. */
  private buildFx(n: number): void {
    if (n === 0) return;
    // Two ribbons per ghost: its wisp tail (slot 2i) and its short scarf wisp (slot 2i + 1).
    const wv = n * 2 * WISP_PTS * 2;
    const wgeo = new BufferGeometry();
    wgeo.setAttribute('position', new BufferAttribute(new Float32Array(wv * 3), 3).setUsage(DynamicDrawUsage));
    wgeo.setAttribute('aCol', new BufferAttribute(new Float32Array(wv * 4), 4).setUsage(DynamicDrawUsage));
    const wuv = new Float32Array(wv * 2);
    const widx: number[] = [];
    for (let g = 0; g < n * 2; g++) {
      for (let k = 0; k < WISP_PTS; k++) {
        const v = (g * WISP_PTS + k) * 2;
        wuv.set([k / WISP_SEG, -1, k / WISP_SEG, 1], v * 2);
        if (k < WISP_SEG) widx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      }
    }
    wgeo.setAttribute('aUv', new BufferAttribute(wuv, 2));
    wgeo.setIndex(widx);
    this.wisp = new Mesh(wgeo, this.wispMat);
    this.wisp.frustumCulled = false;
    // After the bodies: the tail streams toward the chase camera, in front of the glass.
    this.wisp.renderOrder = 6;

    const sv = n * 4;
    const sgeo = new BufferGeometry();
    sgeo.setAttribute('position', new BufferAttribute(new Float32Array(sv * 3), 3).setUsage(DynamicDrawUsage));
    sgeo.setAttribute('aCol', new BufferAttribute(new Float32Array(sv * 4), 4).setUsage(DynamicDrawUsage));
    const glow = new Float32Array(sv * 3);
    const suv = new Float32Array(sv * 2);
    const sidx: number[] = [];
    for (let g = 0; g < n; g++) {
      const it = this.items[g];
      for (let k = 0; k < 4; k++) glow.set([it.col.r * 0.45, it.col.g * 0.45, it.col.b * 0.45], (g * 4 + k) * 3);
      suv.set([-1, -1, 1, -1, 1, 1, -1, 1], g * 8);
      const v = g * 4;
      sidx.push(v, v + 1, v + 2, v, v + 2, v + 3);
    }
    sgeo.setAttribute('aGlow', new BufferAttribute(glow, 3));
    sgeo.setAttribute('aUv', new BufferAttribute(suv, 2));
    sgeo.setIndex(sidx);
    this.shadow = new Mesh(sgeo, this.shadowMat);
    this.shadow.frustumCulled = false;
    this.shadow.renderOrder = 2;

    // The auras: one camera-facing quad per ghost (same corner layout as the shadows).
    const ageo = new BufferGeometry();
    ageo.setAttribute('position', new BufferAttribute(new Float32Array(sv * 3), 3).setUsage(DynamicDrawUsage));
    ageo.setAttribute('aCol', new BufferAttribute(new Float32Array(sv * 4), 4).setUsage(DynamicDrawUsage));
    ageo.setAttribute('aUv', new BufferAttribute(suv.slice(), 2));
    ageo.setIndex(sidx);
    this.aura = new Mesh(ageo, this.auraMat);
    this.aura.frustumCulled = false;
    this.aura.renderOrder = 6;

    // The glass sleds: each ghost's sled shape laid end to end in its own frame, built once; the
    // vertex shader places each by its ghost's uniforms (one draw, nothing uploaded per frame but
    // two vec4s a ghost). A field past MAX_SLEDS leaves the rest without (none is that big).
    let total = 0;
    this.items.forEach((it, i) => {
      it.sv0 = total;
      it.svN = i < MAX_SLEDS ? sledSource(it.sled).count : 0;
      total += it.svN;
    });
    const lpos = new Float32Array(total * 3);
    const lnrm = new Float32Array(total * 3);
    const lcol = new Float32Array(total * 3);
    const lglow = new Float32Array(total);
    const lidx = new Float32Array(total);
    this.items.forEach((it, i) => {
      if (!it.svN) return;
      const src = sledSource(it.sled);
      lpos.set(src.pos, it.sv0 * 3);
      lnrm.set(src.nrm, it.sv0 * 3);
      lglow.set(src.glow, it.sv0);
      lidx.fill(i, it.sv0, it.sv0 + it.svN);
      for (let v = it.sv0; v < it.sv0 + it.svN; v++) lcol.set([it.col.r, it.col.g, it.col.b], v * 3);
    });
    const lgeo = new BufferGeometry();
    lgeo.setAttribute('position', new BufferAttribute(lpos, 3));
    lgeo.setAttribute('normal', new BufferAttribute(lnrm, 3));
    lgeo.setAttribute('aCol', new BufferAttribute(lcol, 3));
    lgeo.setAttribute('aGlow', new BufferAttribute(lglow, 1));
    lgeo.setAttribute('aIdx', new BufferAttribute(lidx, 1));
    for (const p of this.sledMat.uniforms.uP.value as Vector4[]) p.w = 0;
    this.sleds = new Mesh(lgeo, this.sledMat);
    this.sleds.frustumCulled = false;
    // Under the bodies: their glass draws over the sled they sit on.
    this.sleds.renderOrder = 4;

    this.trails = new GhostTrails(this.course, n, 360, this.items.map((it) => it.col));
    this.root.add(this.wisp, this.shadow, this.aura, this.sleds, this.trails.mesh);
  }

  /** Round 11 (the smooth1 lane): every body of the field made now (a run's, on the frame after its start, which draws
   *  nothing either: app.ts startNext), not on each one's first pose in the run's first picture (18 to 25 ms of it,
   *  notes/r11-perf.md 4b). The title's reel still makes its own on their first poses. */
  makeBodies(): void {
    for (const it of this.items) {
      if (it.body) continue;
      it.body = true;
      it.mesh.geometry = ghostBodyGeometry(it.seat, it.hat);
    }
  }

  clear(): void {
    for (const it of this.items) {
      this.root.remove(it.mesh);
      it.mat.dispose();
      it.depth.dispose();
      if (it.marker) this.root.remove(it.marker);
    }
    this.items = [];
    for (const m of [this.wisp, this.shadow, this.aura, this.sleds]) {
      if (!m) continue;
      this.root.remove(m);
      m.geometry.dispose();
    }
    this.wisp = this.shadow = this.aura = this.sleds = null;
    this.hush();
    if (this.trails) {
      this.root.remove(this.trails.mesh);
      this.trails.dispose();
      this.trails = null;
    }
  }

  /** Restart trails and markers for a new run on the same field. */
  resetRun(): void {
    this.trails?.clear();
    for (const it of this.items) {
      if (it.marker) this.root.remove(it.marker);
      it.marker = null;
      it.markTag = null;
      it.fade = 1;
      it.tagOn = false;
      it.hCount = 0;
      it.air = 0;
      it.side = 0;
      it.passT = 0;
      it.dim = 1;
      this.endTrick(it);
      it.callT = 0;
      it.stompT = 0;
      it.wreckT = 0;
      it.saidT = 0;
      it.reactT = -1;
      it.giftK = 0;
      if (it.kw && it.kwOff) {
        it.tag.art.sub = it.kw;
        it.kwOff = false;
        it.tag.w = 0;
      }
    }
    this.rivalOff = 0;
    this.runT = 0;
    this.gifted.clear();
    this.wakeK = 0;
    this.wakeIdx = -1;
    this.sinceStamp = Infinity;
    this.sinceTrick = Infinity;
    this.hush();
  }

  /** Drops any speech chip. */
  private hush(): void {
    this.sayIt = null;
    this.sayT = 0;
    this.sayOn = false;
  }

  /** This frame's time (the rings' and the chip's pulses run on it). */
  private time = 0;
  /** The frame's pixel ratio (the world sets it with the tier): the atlas is rasterised at it. */
  pixelRatio = 1;
  /** Low: the HUD's running figures are drawn here too, so the page does no work for them. */
  lowPage = false;

  /** The labels over the finished frame: one draw call. The world calls it last. */
  drawLabels(renderer: WebGLRenderer): void {
    // Low's running figures ride in the same draw (hudfigs.ts).
    figures.canvas = this.lowPage;
    drawFigures(this.batch, this.dt, this.feel.reduced || reducedMotion());
    this.batch.draw(renderer);
    // (The first frame is out: from the next one on, words may be rasterised.)
    this.batch.arm();
  }

  update(
    poses: Map<number, GhostPose | null>,
    camera: PerspectiveCamera,
    w: number,
    h: number,
    time: number,
    player: Vector3,
    onPoof: (p: Vector3, c: Color) => void,
    occluders?: ReadonlyArray<Rect>,
    rival?: { id: number; gap: number; s?: number } | null,
  ): void {
    const dt = Number.isNaN(this.lastTime) ? 0 : Math.max(0, Math.min(0.1, time - this.lastTime));
    this.lastTime = time;
    this.dt = dt;
    // (Labels move on every frame on every tier: in the canvas a moved pill is four vertices, where in
    // the DOM it was a style, a layout and a paint, and Low had to hold them to the page's beat.)
    this.time = time;
    this.viewW = w;
    this.runT += dt;
    this.syncView(w, h);
    this.batch.begin(w, h, this.pixelRatio);
    // The rider is the hero: no tag ever sits on it.
    this.riderBounds(player, camera, w, h);
    this.playerAt.copy(player);
    const portrait = w < h;
    const rivalId = rival && this.labels && !this.reel ? rival.id : -1;
    // Screen-size fades are measured against the frame height (a phone's narrow width caps it).
    const sizeRef = portrait ? Math.min(h, 1.6 * w) : h;
    const tanV = Math.tan((camera.fov * Math.PI) / 360);
    const fwd = camera.getWorldDirection(tmpF);
    const riderDepth = (player.x - camera.position.x) * fwd.x + (player.y + 0.55 - camera.position.y) * fwd.y + (player.z - camera.position.z) * fwd.z;
    // The wisp fades out under the top HUD row (about 90 px).
    const top = this.wispMat.uniforms.uTop.value as Vector2;
    top.set(1 - (2 * 130) / h, 1 - (2 * 70) / h);
    this.rivalNow = rivalId;
    this.sinceStamp += dt;
    this.sinceTrick += dt;
    const duelId = this.labels && !this.reel ? this.feel.duelId : null;
    // The slipstream: the nearest ghost 1 to 26 m ahead and roughly in line (the sim's own draft cone
    // is wider, but the wake belongs to the one you are tucked behind).
    let wakeBest = -1;
    let wakeLead = Infinity;
    for (let i = 0; i < this.items.length && this.drafting && !this.reel; i++) {
      const p = poses.get(this.items[i].id);
      if (!p || p.done) continue;
      const lead = p.z + player.z;
      if (lead > 1 && lead < 26 && lead < wakeLead && Math.abs(p.x - player.x) < 1.6 + lead * 0.05) {
        wakeLead = lead;
        wakeBest = i;
      }
    }
    if (wakeBest >= 0 && (this.wakeK < 0.05 || wakeBest === this.wakeIdx)) this.wakeIdx = wakeBest;
    this.wakeK += ((wakeBest >= 0 && wakeBest === this.wakeIdx ? 1 : 0) - this.wakeK) * Math.min(1, dt * 5);
    if (this.wakeK < 0.01) this.wakeK = 0;
    if (this.wakeIdx >= 0 && this.wakeIdx < this.items.length) this.wakeCol.copy(this.items[this.wakeIdx].col);
    this.trails?.setWake(this.wakeIdx, this.wakeK);
    // (Whether any ghost on screen has a wisp, shadow, halo or sled this frame: with none, those four draws rest.)
    let fxShown = false;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      const p = poses.get(it.id);
      it.tag.ok = false;
      if (it.markTag) it.markTag.ok = false;
      // The tag's race state: a trick word running out, the call's ring ping, the duel's heartbeat.
      if (it.trickT > 0) {
        it.trickT -= dt;
        if (it.trickT <= 0) this.endTrick(it);
      }
      it.callT = Math.max(0, it.callT - dt);
      const call = it.callT > 0 && this.labels && !this.reel;
      it.callOn = call;
      it.wreckT = Math.max(0, it.wreckT - dt);
      it.saidT = Math.max(0, it.saidT - dt);
      it.stompT = Math.max(0, it.stompT - dt);
      const stomp = it.stompT > 0 && !call && this.labels && !this.reel;
      it.stompOn = stomp;
      it.dropT = Math.max(0, it.dropT - dt);
      const drop = it.dropT > 0 && this.labels;
      it.dropOn = drop;
      const duel = duelId === it.id && !!p && !p.done;
      it.duelOn = duel;
      if (!p) {
        it.shown = 0;
        it.mesh.visible = false;
        it.posed = false;
        this.hideFx(i);
        continue;
      }
      if (!it.body) {
        it.body = true;
        it.mesh.geometry = ghostBodyGeometry(it.seat, it.hat);
      }
      const pos = tmp.set(p.x, p.y, -p.z);
      // Round 11: a ghost that can still give brightens as the rider closes on it within reach across the run (its range
      // shown, DECISIONS 435): from 16 m behind it to level, and a little wider than the gift's reach, fading over 2.5 m.
      const gift = this.giftsOn && !this.reel && !p.done && !p.finished && p.fall === 0 && !this.gifted.has(it.id) && this.gifted.size < GIFT_MAX ? giftReach(p.z + player.z, Math.abs(p.x - player.x)) : 0;
      it.giftK += (gift - it.giftK) * Math.min(1, dt * 8);
      if (p.done && rodeHome(p.z, this.course.finishZ)) {
        // It finished: no wreck and no lantern. It rides on into the square, easing up, and fades.
        const d = coastOn(p.speed, p.sinceDone);
        const z = p.z + Math.cos(p.heading) * d;
        const x = p.x + Math.sin(p.heading) * d;
        pos.set(x, this.course.ground(x, z), -z);
        it.fade = Math.max(0, 1 - p.sinceDone / HOME_FADE_S);
      } else if (p.done) {
        // Crashed: fade out with a poof, leave a lantern marker.
        if (it.fade === 1) onPoof(pos.clone().add(new Vector3(0, 0.8, 0)), it.col.clone());
        it.fade = Math.max(0, 1 - p.sinceDone / 0.6);
        if (!it.marker) this.plantMarker(it, pos);
      } else {
        it.fade = 1;
      }
      // (Posed below, once it is known to be on screen: what follows reads only where it is.)
      // A ghost fades only where it would hide or tint the rider, or fill the lens; anywhere else in
      // the frame it is a glass spirit, head and shoulders solid and dissolving into its wisp (the
      // overtake beside you is the duel the game is about, and a ghost thinned to a few mint hairlines
      // read as no ghost at all). These fades are even, rim and all: an outline left behind over the
      // rider read as reticle rings round its head, and a pill hanging over nothing as a glitch.
      // Sitting on top of you (DECISIONS 34): blending in linear light lets even a few percent of
      // bright mint per ghost wash the dark coat teal at the start line, so a ghost whose body runs
      // into yours goes, from about 0.9 m in. One a metre off, side by side, hides nothing (behind you
      // the depth test hides it, in front `over` below takes it). The title reel's riders bunch for
      // its first seconds, so there the fade starts a little further out.
      const dPlayer = pos.distanceTo(player);
      const near = this.reel ? smooth01((dPlayer - 0.7) / 0.8) : smooth01((dPlayer - 0.5) / 0.4);
      // A pass beat (the race's own rule: one of you leads the other by 0.8 m where the other led):
      // the ghost you just passed, or that just passed you, stays on screen while the HUD names it.
      if (!this.reel && !p.done) {
        // Sim z runs downhill; the player position is in three.js space (z negated).
        const lead = p.z + player.z;
        const side = lead > 0.8 ? -1 : lead < -0.8 ? 1 : it.side;
        if (side !== it.side) {
          if (it.side !== 0 || this.runT > 1.5) it.passT = PASS_HOLD;
          it.side = side;
        }
      }
      it.passT = Math.max(0, it.passT - dt);
      const beat = smooth01(it.passT / 0.4);
      // (A ghost riding past your wreck counts as the rival while its wreck call runs: the pill names it.)
      const isRival = wearsRing(it.id, rivalId, it.wreckT, this.labels && !this.reel, p.done);
      // By size: from about 30% of the screen height (sooner when the frame edge cuts it) a ghost's
      // dissolve climbs from the hips toward its shoulders, so none outweighs the rider and none
      // hollows into an outline; from about 40% it goes evenly, gone by about 60% (riding beside the
      // lens at 80% it hung in the sky as a giant soap-bubble head). One in a pass beat keeps at least
      // half, and never vanishes until it is right at the lens.
      let body = 1;
      let lens = 1;
      let crop = 0;
      // (Its height on screen as a share of the frame's, for Low's far ghosts below.)
      let tall = 1;
      it.sr = 0;
      tmpP.copy(pos).addScaledVector(UP, 0.8);
      const depth = (tmpP.x - camera.position.x) * fwd.x + (tmpP.y - camera.position.y) * fwd.y + (tmpP.z - camera.position.z) * fwd.z;
      if (depth < 0.4) lens = 0;
      else {
        const pxPerM = h / (2 * tanV * depth);
        const size = (1.7 * pxPerM) / sizeRef;
        tall = (1.7 * pxPerM) / h;
        const c = tmpP.project(camera);
        const cx = (c.x * 0.5 + 0.5) * w;
        const cy = (-c.y * 0.5 + 0.5) * h;
        const half = 0.5 * pxPerM;
        crop = smooth01((Math.abs(cx - w * 0.5) + half - w * 0.5) / (2 * half));
        body = 1 - smooth01((size * (1 + 0.45 * crop) - 0.28) / 0.22);
        lens = 1 - smooth01((size - 0.38) / 0.24);
        // One flipping over the lens shows only its sled's underside, cut by the top edge under the
        // race pills: it goes evenly as its chest climbs past the top tenth of the screen.
        if (depth < 7) lens *= smooth01(cy / (0.1 * h));
        // (Only level with the rider or beyond it: one you have just passed is sliding past the lens,
        // where it must still go.)
        const k = beat * smooth01((depth - riderDepth + 0.2) / 0.4);
        if (k > 0) {
          body = Math.max(body, 0.5 * k);
          lens = Math.max(lens, 0.6 * k);
        }
        // Round 7 (the shared lane): whatever holds it (a pass beat's floor above all), a ghost nearer the lens than
        // the rider never fills the frame. Once it stands a fifth again taller than the rider on screen and a fifth
        // of the frame's height, it dissolves, gone by a third of the frame, its wisp, sled and tag with it. One
        // riding the bank beside the lens through the beat of being passed stood twice the rider's height at full
        // strength (Frostfang's 2850 m, every review pass; probed at 1:29.9). One level with the rider is the rider's
        // size and stays, however big the rider stands (a phone frames it larger). (The title reel frames its duel
        // partner at the hero's own size, near: it keeps the rules above.)
        if (!this.reel) {
          const rel = riderDepth / depth;
          const fill = 1 - smooth01((size * (1 + 0.45 * crop) - FILL_FROM) / FILL_SPAN) * smooth01((rel - 1.2) / 0.4);
          body = Math.min(body, fill);
          lens = Math.min(lens, fill);
        }
        // Its head and shoulders on screen, for the overlap dimming below.
        it.sx = cx;
        it.sy = cy - 0.25 * pxPerM;
        it.sr = 0.62 * pxPerM;
        it.sd = depth;
        // Between the lens and the rider, over the rider on screen (a chaser right behind you, or one
        // you have just passed): it goes, rim and all, as one sitting on top of you does. Thinned there
        // it hung over the rider's head as a giant hollow outline.
        const rr = this.riderRect;
        if (depth < riderDepth - 0.4 && rr.x1 > rr.x0 && !this.reel) {
          const ox = Math.max(rr.x0 - cx, 0, cx - rr.x1);
          const oy = Math.max(rr.y0 - it.sy, 0, it.sy - rr.y1);
          lens *= 1 - 0.9 * (1 - smooth01(Math.hypot(ox, oy) / (0.6 * it.sr)));
        }
      }
      it.big = this.reel ? 1 : Math.min(FAR_MOST, Math.max(1, FAR_TALL / tall));
      it.mesh.scale.setScalar(RIDER_SCALE * it.big);
      // Near the lens fill, rim and lip thin together (the material's uNear), so a near ghost frames
      // the rider as a faint tinted veil: on a phone to about a tenth within 3 m of the
      // lens (two near-lens ghosts filled both lower quarters with milky fog), on a wide screen within
      // about 2.5 m, and sooner for one the frame edge cuts (a just-passed ghost at the right edge
      // covered a fifth of the frame at near full strength).
      const camD = tmpP.copy(pos).addScaledVector(UP, 0.8).distanceTo(camera.position);
      // (The title reel's low lens rides about 4.6 m behind the hero, with its duel partner level with
      // it: there only a ghost right by the lens thins.)
      let nearCam = portrait ? (this.reel ? 0.1 + 0.9 * smooth01((camD - 2.2) / 1.6) : 0.1 + 0.9 * smooth01((camD - 3.0) / 2.6)) : 0.2 + 0.8 * smooth01((camD - 2.0) / 2.0);
      nearCam = Math.min(nearCam, 1 - 0.75 * crop * (1 - smooth01((camD - 4) / 4)));
      // Everywhere else a ghost is a glass spirit, head and shoulders solid and dissolving into its
      // wisp, whether it rides beside, behind or in front of you: contract C10 keeps every ghost layer
      // off the rider's own pixels, so a ghost overlapping the rider on screen shows around its
      // silhouette (the slipstreamed ghost squarely ahead, the one passing you) and never tints the
      // coat. These fades are even, rim and all: an outline left behind read as reticle rings, and a
      // pill hanging over nothing as a glitch. Sitting on top of you (DECISIONS 34) a ghost goes, from
      // about 0.9 m in, which is the whole field on the shared start line. The title reel's riders
      // bunch for its first seconds, so there the fade starts a little further out.
      // (A ghost passing right through you keeps a little of itself through its pass beat: the stencil
      // keeps it off your silhouette, and faded to nothing it read as a few stray sparkles.)
      const nearK = Math.max(near, 0.45 * beat);
      const core = it.fade * nearK * lens;
      const vis = core * nearCam;
      // A crashing ghost keeps its rim as it poofs; every other fade, near the lens included, is even.
      it.mat.uniforms.uFade.value = it.fade;
      it.mat.uniforms.uLens.value = nearK * lens * mix01(0.45, 1, nearCam);
      it.mat.uniforms.uBody.value = body;
      it.mat.uniforms.uNear.value = nearCam;
      it.mat.uniforms.uDim.value = it.dim;
      // (Round 8: passed, its glass flares in its own colour and settles as it comes apart.)
      it.mat.uniforms.uGlow.value = (it.reactT >= 0 ? this.glow * (1 + 1.6 * Math.exp(-it.reactT * 6)) : this.glow) * (1 + 1.4 * it.giftK);
      it.mesh.visible = core > 0.004;
      it.shown = vis;
      // Round 8 (the lowperf lane): only a ghost on screen is posed and has its wisp, shadow, halo and glass sled
      // built. One off it (behind the lens, faded at the rider, crashed out, past the finish) keeps its clocks, its
      // motes and its wisp's path, and snaps to its pose the frame it comes back: most of a field is off screen most
      // of a run, and each one posed cost a Low frame its springs, two ribbons and three samples of the snow.
      const onScreen = it.mesh.visible;
      if (onScreen) {
        this.poseGhost(it, p, pos, dt, !it.posed);
        it.posed = true;
      } else {
        this.restGhost(it, p, pos, dt);
        it.posed = false;
      }
      if (!it.mesh.visible) it.sr = 0;
      // Every ghost writes depth (head and torso), so its own limbs stay hidden behind its glass:
      // without it every limb draws its own rim, an x-ray tangle instead of one soft silhouette with a
      // clean mint edge. A faint ghost (beside you, passing the lens, poofing) draws after every solid
      // ghost and wisp instead, so its depth never hard-cuts anything behind it along its outline.
      it.mesh.renderOrder = vis > 0.6 ? 5 : 7;
      // Round 8 (the lowperf lane): Low draws a far ghost, under about a twelfth of the frame's height, as its glass alone,
      // without the depth pass (one draw, not two). At that size its limbs' rims behind its chest are a pixel or two, and
      // the field races beside you, so most of a Low frame's ghosts are far ones.
      it.depth.visible = this.glass > 0 || tall >= LOW_DEPTH_FROM;
      if (!p.done && this.trails) {
        if (p.grounded) this.trails.add(i, p.x, p.z, time);
        else if (it.wasGrounded) this.trails.lift(i);
        it.wasGrounded = p.grounded;
      }
      if (onScreen) {
        // Its glass sled goes as its lower body does (a ghost grown big on screen is a head and
        // shoulders over its wisp), dims with it, and keeps a breath of itself in a pass beat.
        // Near the lens it goes sooner than the body (whose glass there is a faint veil of head and
        // shoulders): bright runners at the bottom of the frame read as scribbles on the snow.
        this.updateSled(i, it, vis * body * mix01(0.45, 1, it.dim) * smooth01((camD - 2.4) / 3));
        // Near the lens the wisp shortens with the fade, so a tail never sweeps a lower corner; a big
        // ghost keeps half its wisp (the tail streams on from the dissolving waist), and the one further
        // back of an overlapping pair dims with its body.
        const fx = vis * mix01(0.5, 1, body) * it.dim;
        this.updateWisp(i, it, pos, p, fx, camera, nearCam);
        this.updateShadow(i, it, p, vis * body);
        // The halo stays off a ghost right by you: around your silhouette it read as an outline ring.
        // (The ghost you are drafting glows a little brighter: the slipstream is its light.)
        const wakeGlow = (i === this.wakeIdx ? 1 + 0.7 * this.wakeK : 1) * (1 + 1.6 * it.giftK);
        this.updateAura(i, it, pos, fx * body * smooth01((dPlayer - 1.2) / 1.0) * wakeGlow, camera);
        it.fxOn = true;
        this.fxDirty = true;
        fxShown = true;
      } else this.hideFx(i);

      // A ghost inside any of the fades shows no tag at all (with a little hysteresis). Contract C11:
      // the ghost the HUD's rival pill names keeps its tag whenever it is on screen and not sitting on
      // you or at the lens, ringed in its kind colour and placed before every other tag. The one riding
      // past your wreck goes before even the HUD's rival: the pill names it now.
      it.ringed = isRival;
      // (Round 11, clear3: and one a live "passed you" line names goes next: "Old Wren passed you" came with Old Wren's
      // tag a dot behind two others.)
      it.tag.prio = !isRival && it.saidT > 0 ? -0.5 : tagPrio(isRival, it.wreckT, it.basePrio);
      // (The title reel names the ghost racing at the hero's shoulder, about the hero's size, so its
      // size-based dissolve does not hide the tag there.)
      it.tagOn = this.labels && !p.done && (isRival ? core > (it.tagOn ? 0.2 : 0.3) : vis * (this.reel ? 1 : body) > (it.tagOn ? 0.9 : 0.97));
      if (it.tagOn) {
        // Above the body's centre, wherever a flip has swung it, not above the sled's pivot (and over
        // a tall hat's top).
        tmpP.set(0, 0.8 * RIDER_SCALE * it.big, 0).applyQuaternion(it.mesh.quaternion).add(pos).addScaledVector(UP, (0.95 + it.lift) * RIDER_SCALE * it.big);
        this.project(it.tag, tmpP, camera, w, h, TAG_RANGE);
        it.tag.dp = dPlayer;
      }
      // The title reel names only the ghost racing the hero; crash markers keep to the race.
      if (it.marker && it.markTag && this.labels && !this.reel) {
        tmpP.copy(it.marker.position).addScaledVector(UP, 1.95);
        this.project(it.markTag, tmpP, camera, w, h, MARK_RANGE);
      }
    }
    this.lineTags(camera, w, h, player);
    // Graveyard tags keep to the race, like the crash markers.
    const graves = this.labels && !this.reel;
    for (const g of this.graves) {
      g.tag.ok = false;
      if (graves) this.project(g.tag, tmpP.set(g.x, g.y, -g.z), camera, w, h, GRAVE_RANGE);
    }
    this.dimOverlaps(dt, riderDepth);
    this.castLight(player);
    this.trails?.flush();
    // The wisps, shadows, halos and glass sleds are sent only when one of them changed, and drawn only while a ghost
    // on screen has them (round 8, the lowperf lane: with the field off screen they were four draws and six
    // uploads of nothing at all, every frame).
    for (const m of [this.wisp, this.shadow, this.aura, this.sleds]) if (m) m.visible = fxShown;
    if (this.fxDirty) {
      this.fxDirty = false;
      for (const m of [this.wisp, this.shadow, this.aura]) {
        if (!m) continue;
        m.geometry.getAttribute('position').needsUpdate = true;
        m.geometry.getAttribute('aCol').needsUpdate = true;
      }
    }
    this.declutter(occluders, h);
    this.animateTags(dt);
    this.drawTags();
    this.placeSay(occluders, w, h, dt);
    this.drawSay();
    this.placeRival(rival ?? null, poses, camera, w, h, dt, occluders);
  }

  /** The tags over the best and friend bands on the snow: 'Your best · 1,240 m' in gold-white and
   *  'Mila · 2,340 m' in mint, standing at the band on the side of the course away from the rider
   *  (centred, it sat behind the rider and hid). Your best's tag goes
   *  once its ghost has crashed there (its lantern marker says it from then on). */
  private lineTags(camera: PerspectiveCamera, w: number, h: number, player: Vector3): void {
    const f = this.feel;
    const on = this.labels && !this.reel;
    const best = on ? f.bestLine : null;
    if (this.bestTag) this.bestTag.ok = false;
    if (best && !this.items.some((it) => it.kind === 'you' && it.marker)) {
      const txt = tr('label.band', { name: tr('label.best'), m: `${fmt(best.distance)}${NBSP}m` }).replace(' · ', `${NBSP}·${NBSP}`);
      const t = (this.bestTag ??= this.makeLineTag(GHOST_COLORS.you));
      if (txt !== this.bestTxt) {
        this.bestTxt = txt;
        t.art.text = txt;
        t.w = 0;
      }
      if (t.a === 0) this.bestSide = this.awaySide(best.z, player);
      this.projectLine(t, best.z, this.bestSide, camera, w, h);
    }
    const friend = on ? f.friendLine : null;
    if (this.friendTag) this.friendTag.ok = false;
    if (friend) {
      const txt = tr('label.band', { name: friend.name, m: `${fmt(friend.distance)}${NBSP}m` }).replace(' · ', `${NBSP}·${NBSP}`);
      const t = (this.friendTag ??= this.makeLineTag(GHOST_COLORS.friend));
      if (txt !== this.friendTxt) {
        this.friendTxt = txt;
        t.art.text = txt;
        t.w = 0;
      }
      if (t.a === 0) this.friendSide = this.awaySide(friend.z, player);
      this.projectLine(t, friend.z, this.friendSide, camera, w, h);
    }
  }

  private makeLineTag(color: string): Tag {
    const t = newTag({ form: 'line', c: rgb(color), a: null, emblem: null, text: '', sub: null }, 2);
    // (A band across the snow: on a phone its tag's spot is often at the frame's edge.)
    t.pull = true;
    return t;
  }

  /** The side of the course at a band away from the rider (player is three.js: sim z is -z). */
  private awaySide(z: number, player: Vector3): number {
    const c = this.course;
    const pz = Math.min(-player.z, z);
    return player.x > c.centerX(pz) ? -1 : 1;
  }

  /** A line tag over the band at sim z, standing on one side of the course, halfway to its edge. */
  private projectLine(t: Tag, z: number, side: number, camera: PerspectiveCamera, w: number, h: number): void {
    const c = this.course;
    const x = c.centerX(z) + side * c.halfWidth(z) * 0.45;
    tmpP.set(x, c.ground(x, z) + 1.7, -z);
    this.project(t, tmpP, camera, w, h, LINE_RANGE);
  }

  /** Where two ghosts overlap on screen, the one further from the lens dims to under half (body, rim,
   *  wisp and halo), so the pair reads as one ghost in front of another rather than two glass
   *  outlines tangled into one shape round the rider's head. Eased, so a ghost sliding behind another
   *  never pops; applied from the next frame. */
  private dimOverlaps(dt: number, riderDepth: number): void {
    const items = this.items;
    const k = dt === 0 ? 1 : Math.min(1, dt * 6);
    const rr = this.riderRect;
    // The rider's head on screen (its rect's top fifth): a ghost right behind it, bigger than it,
    // showed only as a ring round the beanie (a reticle), so it dims to about half there too.
    const hx = (rr.x0 + rr.x1) / 2;
    const hr = (rr.y1 - rr.y0) * 0.22;
    const hy = rr.y0 + hr * 1.3;
    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      let target = 1;
      if (a.sr > 0 && rr.x1 > rr.x0 && a.sd > riderDepth + 0.3 && !this.reel) {
        const r = a.sr + hr;
        target = 1 - 0.5 * (1 - smooth01((Math.hypot(a.sx - hx, a.sy - hy) - 0.25 * r) / (0.6 * r)));
      }
      if (a.sr > 0) {
        for (let j = 0; j < items.length; j++) {
          const b = items[j];
          // Only a ghost at least 0.3 m nearer the lens dims this one.
          if (j === i || b.sr <= 0 || b.sd > a.sd - 0.3) continue;
          const r = a.sr + b.sr;
          const over = 1 - smooth01((Math.hypot(a.sx - b.sx, a.sy - b.sy) - 0.3 * r) / (0.6 * r));
          target = Math.min(target, 1 - 0.58 * over);
        }
      }
      a.dim += (target - a.dim) * k;
    }
  }

  /** The rider's screen rect (CSS px), with a little headroom above the pom-pom so no tag sits on the
   *  head. Snug to the seated rider and its scarf: a rect half as wide again and 80 px taller left a
   *  ghost racing right beside or behind the rider nowhere to hang its name. */
  private riderBounds(player: Vector3, camera: PerspectiveCamera, w: number, h: number): Rect {
    const rr = this.riderRect;
    const foot = tmpP.copy(player).project(camera);
    const fx = (foot.x * 0.5 + 0.5) * w;
    const fy = (-foot.y * 0.5 + 0.5) * h;
    const fz = foot.z;
    // (1.5 m: the pom-pom's top on the seated rider.)
    const head = tmpP.copy(player).addScaledVector(UP, 1.5).project(camera);
    const hy = (-head.y * 0.5 + 0.5) * h;
    const span = Math.max(20, fy - hy);
    if (fz < 1 && head.z < 1) {
      rr.x0 = fx - span * 0.46;
      rr.x1 = fx + span * 0.46;
      rr.y0 = hy - 4 - span * 0.06;
      rr.y1 = fy;
    } else rr.x0 = rr.x1 = rr.y0 = rr.y1 = -1;
    return rr;
  }

  /** Contract C1: while the ghost the HUD's rival pill names is off screen or behind the lens, a
   *  chip sits on the screen edge with its glyph and a filled arrowhead in its kind colour pointing
   *  at it, and the gap in metres (contract C12). It hides while the ghost is in frame and slides clear
   *  of the HUD's own elements. */
  /** On a viewport size change: re-read the safe-area insets and drop the measured chip widths (the
   *  HUD's type scales with the viewport). Style reads only, once per resize. */
  private syncView(w: number, h: number): void {
    const key = w * 100000 + h;
    if (key === this.viewKey) return;
    this.viewKey = key;
    this.rivalW = 0;
    const cs = getComputedStyle(this.safeProbe);
    this.safe.t = parseFloat(cs.paddingTop) || 0;
    this.safe.r = parseFloat(cs.paddingRight) || 0;
    this.safe.b = parseFloat(cs.paddingBottom) || 0;
    this.safe.l = parseFloat(cs.paddingLeft) || 0;
  }

  /** The chip's gap text and its within-3 m pulse for the rival's shown gap (written only on change). */
  private rivalText(gap: number, secs?: number): void {
    this.rivalClose = Math.abs(gap) < 3;
    const txt = rivalChipText(gap, secs);
    if (txt !== this.rivalTxt || !this.rivalW) {
      this.rivalTxt = txt;
      // The chip's width, from its sprites: 7 px, the glyph's 16, a 4 px gap, the name and 6 px, the gap, 11 px.
      const tw = this.chipText(0, 0, false);
      const nw = this.chipNameW(0, 0, false);
      this.rivalW = tw > 0 && nw >= 0 ? Math.ceil(38 + (nw > 0 ? nw + 6 : 0) + tw) : 0;
    }
  }

  private placeRival(
    rival: { id: number; gap: number; s?: number } | null,
    poses: Map<number, GhostPose | null>,
    camera: PerspectiveCamera,
    w: number,
    h: number,
    dt: number,
    occluders?: ReadonlyArray<Rect>,
  ): void {
    let it: Item | null = null;
    if (rival) for (const g of this.items) if (g.id === rival.id) it = g;
    const p = it ? poses.get(it.id) : null;
    let off = false;
    if (it && p && !p.done && this.labels) {
      // The ghost's chest in view space (the camera looks down -z).
      const v = tmpP.set(p.x, p.y + 0.8, -p.z).applyMatrix4(camera.matrixWorldInverse);
      // (A mirrored run's chip is laid out on the screen as the player sees it: the modes lane, world.ts setMirrored.)
      if (this.mirrored) v.x = -v.x;
      const tanV = Math.tan((camera.fov * Math.PI) / 360);
      const tanH = tanV * camera.aspect;
      let sx: number;
      let sy: number;
      // A chaser between the lens and you is faded off your silhouette (update), so it counts as
      // behind the lens: pointed at from the bottom edge, never left with neither a body nor a marker.
      if (-v.z > 0.3 && !(it.shown < 0.3 && rival!.gap < 0)) {
        sx = (v.x / (-v.z * tanH)) * w * 0.5;
        sy = (-v.y / (-v.z * tanV)) * h * 0.5;
        off = Math.abs(sx) > w * 0.5 - 6 || Math.abs(sy) > h * 0.5 - 6;
        // (Round 11, clear3: a rider ahead is never pointed at from the bottom half of the screen, which reads as behind
        // you. Below the frame (down a drop, or under the lens in the air) its tag is often still on screen, pulled in at
        // the edge, and the pill says where it is: no chip. A chip moved to the top named it in two places at once.)
        if (rival!.gap > 0 && sy > 0) off = false;
      } else {
        // Behind the lens means behind you: the marker sits on the bottom edge, on the ghost's side.
        sx = Math.max(-1, Math.min(1, v.x / Math.max(1.5, Math.abs(v.z)))) * w * 0.5;
        sy = h;
        // Only a chaser close enough to threaten your lead (within about 15 m and a lane or so either
        // side) earns the marker; a ghost further back is no news. (At 10 m a leader 10 m clear saw no
        // rival anywhere in the frame.)
        const gap = Math.abs(rival!.gap);
        // (Round 11, clear3: never a rider ahead: the bottom edge says behind, and the pill says where it is.)
        off = rival!.gap <= 0 && gap < 15 && Math.abs(v.x) < 3.2 + 0.1 * gap;
      }
      if (off) {
        if (it.id !== this.rivalId) {
          this.rivalId = it.id;
          this.rivalC = it.tag.art.c;
          this.rivalName = chipName(it.kind === 'you' ? tr('label.best') : it.rider?.name ?? it.name);
          this.rivalW = 0;
        }
        this.rivalText(rival!.gap, rival!.s);
        // Room for the arrowhead outside the chip, on whichever side it points.
        const hw = (this.rivalW || 64) / 2 + 22;
        const hh = 14 + 22;
        // Walk out from the centre of the screen toward the ghost until the chip meets the edge,
        // then keep it inside the safe area (a notch or the home indicator in landscape).
        const ax = Math.abs(sx) > 1e-3 ? (w * 0.5 - hw) / Math.abs(sx) : Infinity;
        const ay = Math.abs(sy) > 1e-3 ? (h * 0.5 - hh) / Math.abs(sy) : Infinity;
        const k = Math.min(ax, ay);
        const safe = this.safe;
        let x = Math.max(hw + safe.l, Math.min(w - hw - safe.r, w * 0.5 + sx * k));
        // On a portrait phone the bottom quarter belongs to the thumbs (the steer and drift zones):
        // the chip stays above it, so a ghost behind you is pointed at from beside the rider's sled.
        const bottom = w < h ? Math.min(h - hh - safe.b, h * 0.75 - hh) : h - hh - safe.b;
        let y = Math.max(hh + safe.t, Math.min(bottom, h * 0.5 + sy * k));
        // Slide clear of a HUD element: below it in the top half (the race pills), above it in the
        // bottom half (the thumb controls).
        if (occluders) {
          for (let pass = 0; pass < 2; pass++) {
            for (let j = 0; j < occluders.length; j++) {
              const o = occluders[j];
              if (x - hw + 10 < o.x1 && x + hw - 10 > o.x0 && y - hh + 10 < o.y1 && y + hh - 10 > o.y0) {
                y = y < h * 0.5 ? o.y1 + hh - 4 : o.y0 - hh + 4;
              }
            }
          }
        }
        this.rivalX = x;
        this.rivalY = y;
        // The arrowhead points from the chip at the ghost itself (from where the chip ended up, after
        // the safe area and the HUD moved it).
        this.rivalAng = Math.atan2(h * 0.5 + sy - y, w * 0.5 + sx - x);
      }
    }
    // A chip fading out (its ghost back in frame, or further back than the marker reaches) still names
    // that ghost: its number keeps following the rival pill's (C12), not the one it had when it went
    // ('14 m' against the pill's '15 m' as the rival dropped past 15 m behind).
    if (!off && rival && rival.id === this.rivalId && this.rivalA > 0) {
      this.rivalText(rival.gap, rival.s);
    }
    // Only a rival that stays out of frame for a moment earns the marker (no flicker at the edge);
    // once earned it comes in fast, so it is never caught half transparent.
    this.rivalOff = off ? this.rivalOff + dt : 0;
    // (Round 12, q1: the pill names the rider and its gap: while it stands the chip is not said again; otherwise it is the
    // low place's one name, with the race's arrival, game/voice.ts.)
    this.edgeAsk.words = this.rivalName;
    const want = off && this.rivalOff > 0.2 && (!voice.on || (!voice.stands('pill') && voice.state(this.edgeAsk)));
    const target = want ? 1 : 0;
    this.rivalA = dt === 0 ? target : this.rivalA + (target - this.rivalA) * Math.min(1, dt * 16);
    if (Math.abs(this.rivalA - target) < 0.02) this.rivalA = target;
    if (this.rivalA > 0 && this.rivalW > 0) this.drawChip();
  }

  /** The chip's name, one sprite at local (x, y): returns its width (0 with no name, -1 with its sprite still to
   *  come), and draws it when asked, in the rider's kind colour. */
  private chipNameW(x: number, y: number, draw: boolean): number {
    if (this.rivalName === '') return 0;
    const r = this.batch.run(this.rivalName, 'chip');
    if (!r) return -1;
    if (draw) this.batch.sprite(r, x, y, this.rivalC, 1);
    return r.w;
  }

  /** The chip's gap, set from its digits' sprites at local (x, y): returns its width (0 with a sprite
   *  still to come), and draws it when asked. */
  private chipText(x: number, y: number, draw: boolean): number {
    const b = this.batch;
    const txt = this.rivalTxt;
    let w = 0;
    for (let i = 0; i < txt.length; i++) {
      // The digits one by one (tabular), then ' m' as one sprite.
      const digit = txt.charCodeAt(i) >= 48 && txt.charCodeAt(i) <= 57;
      const r = b.run(digit ? txt[i] : txt.slice(i), 'chip');
      if (!r) return 0;
      if (draw) b.sprite(r, x + w, y, PAPER, 1);
      w += r.w;
      if (!digit) break;
    }
    return w;
  }

  /** The edge chip (contract C1): a solid ink-navy plate with the ghost glyph in the ghost's kind colour
   *  (at partial opacity on bright snow the old chip all but vanished) and the gap in metres (C12, the
   *  short form '6 m': the arrow says which way), and a filled arrowhead just outside it pointing at the
   *  ghost. The plate pulses while the rival is within 3 m. */
  private drawChip(): void {
    const b = this.batch;
    const c = this.rivalC;
    const w = this.rivalW;
    const glyph = b.glyph('ghost', GHOST_PATH, 24, 16, { evenodd: true });
    const arrowF = b.glyph('arrowF', ARROW_PATH, 14, 14);
    const arrowS = b.glyph('arrowS', ARROW_PATH, 14, 14, { stroke: 1.6 });
    if (!glyph || !arrowF || !arrowS) return;
    const close = this.rivalClose;
    const k = close && !reducedMotion() ? 1 + 0.05 * (1 - Math.cos((this.time * Math.PI * 2) / 0.9)) : 1;
    b.at(this.rivalX, this.rivalY, k, this.rivalA);
    const hw = w / 2;
    b.shadow(0, 0, hw, 14, 14, c, close ? 0.75 : 0.45, close ? 20 : 12);
    b.shadow(0, 2, hw, 14, 14, INK, 0.45, 8);
    b.box(0, 0, hw, 14, 14, INK, 1, c, 1, close ? 2 : 1.5);
    b.sprite(glyph, -hw + 7, -8, c, 1);
    const nw = Math.max(0, this.chipNameW(-hw + 27, -8, true));
    this.chipText(-hw + 27 + (nw > 0 ? nw + 6 : 0), -8, true);
    // The arrowhead: out from the chip's centre to just past its pill-shaped edge along its direction.
    const co = Math.cos(this.rivalAng);
    const si = Math.sin(this.rivalAng);
    const ph = 14;
    const cx = Math.max(0, hw - ph);
    let t = ph / Math.max(Math.abs(si), 1e-3);
    if (Math.abs(co) * t > cx) {
      const e = Math.abs(co) * cx;
      t = e + Math.sqrt(Math.max(0, e * e - cx * cx + ph * ph));
    }
    b.at(this.rivalX, this.rivalY, 1, this.rivalA);
    b.spriteAt(arrowF, co * (t + 7), si * (t + 7), this.rivalAng, c, 1);
    b.spriteAt(arrowS, co * (t + 7), si * (t + 7), this.rivalAng, INK, 1);
  }

  /** Seats the ghost on its sled as rider.ts seats the rider: the sled tilts to the slope under it
   *  (eased, level in the air), turns to its heading and air yaw, pitches with a flip and banks a
   *  little into the carve; the body leans further into the carve about its hips, so the ghost bends
   *  into the turn over its sled rather than tipping over with it as one rigid block. */
  private poseGhost(it: Item, p: GhostPose, pos: Vector3, dt: number, snap = false): void {
    this.moveGhost(it, p, dt, snap);
    if (p.grounded) {
      this.course.gradient(p.x, p.z, grad);
      tmpN.set(-grad.x, 1, grad.z).normalize();
    } else tmpN.copy(UP);
    tmpQ.setFromUnitVectors(UP, tmpN);
    // (The first frame of a run snaps, and so does one back on screen.)
    it.tilt.slerp(tmpQ, dt === 0 || snap ? 1 : Math.min(1, dt * (p.grounded ? 14 : 4)));
    const q = it.mesh.quaternion;
    sledQ.copy(it.tilt).multiply(tmpQ.setFromAxisAngle(UP, -(p.heading + p.airYaw)));
    sledQ.multiply(tmpQ.setFromAxisAngle(AX, -p.airPitch)).multiply(tmpQ.setFromAxisAngle(AZ, -p.lean * 0.2));
    // (The body is carried into the carve on its spring: it lags the sled's bank and settles past it.)
    q.copy(sledQ).multiply(tmpQ.setFromAxisAngle(AZ, -it.leanS * 0.28));
    // Round 8: passed, it rocks back on its sled for a moment, and its glass comes apart into motes of its kind
    // colour that hang back past the rider (mint, rose for a grudge, gold-white for your best).
    if (it.reactT >= 0 && !this.feel.reduced) q.multiply(tmpQ.setFromAxisAngle(AX, 0.42 * Math.sin(Math.min(1, it.reactT / 0.5) * Math.PI)));
    this.reactMotes(it, p, pos, dt);
    // (Round 8: and its trick pose's fold and roll, about the hips too.)
    if (Math.abs(it.tPitch) + Math.abs(it.tRoll) > 1e-3) q.multiply(tmpQ.setFromAxisAngle(AX, it.tPitch)).multiply(tmpQ.setFromAxisAngle(AZ, it.tRoll));
    // Turned about the hips: position = pos + sled * hips - body * hips.
    hip.set(0, it.seat.y, it.seat.z).multiplyScalar(RIDER_SCALE * it.big);
    it.mesh.position.copy(pos).add(tmpA.copy(hip).applyQuaternion(sledQ)).sub(hip.applyQuaternion(q));
    if (it.tLift !== 0) it.mesh.position.addScaledVector(UP, it.tLift * RIDER_SCALE * it.big);
    it.sledQ.copy(sledQ);
    it.sledP.copy(pos);
  }

  /** A ghost off screen this frame (round 8, the lowperf lane): no pose, but its pass reaction's clock runs and its
   *  motes still leave (they play out beside the rider, where the ghost itself may be out of the lens), and its wisp
   *  keeps the path its body takes, upright, so a ghost coming into view trails the tail it would have had. */
  private restGhost(it: Item, p: GhostPose, pos: Vector3, dt: number): void {
    if (it.reactT >= 0) {
      it.reactT += dt;
      if (it.reactT > REACT_S) it.reactT = -1;
    }
    this.reactMotes(it, p, pos, dt);
    if (!this.wisp) return;
    it.air += ((p.grounded ? 0 : 1) - it.air) * Math.min(1, this.dt * 6);
    this.wispPath(it, pos.x, pos.y + WISP_LIFT, pos.z);
  }

  /** Records the wisp's anchor every 12 cm; a jump (a new run, a revive) restarts the history. */
  private wispPath(it: Item, ax: number, ay: number, az: number): void {
    const hist = it.hist;
    const last = ((it.hHead - 1 + HIST) % HIST) * 3;
    const d2 = it.hCount > 0 ? (ax - hist[last]) ** 2 + (ay - hist[last + 1]) ** 2 + (az - hist[last + 2]) ** 2 : Infinity;
    if (d2 > 36) it.hCount = 0;
    if (d2 >= 0.0144) {
      const n = it.hHead * 3;
      hist[n] = ax;
      hist[n + 1] = ay;
      hist[n + 2] = az;
      it.hHead = (it.hHead + 1) % HIST;
      it.hCount = Math.min(HIST, it.hCount + 1);
    }
  }

  /** Round 8: passed, its glass comes apart into motes of its kind colour that hang back past the rider (mint, rose
   *  for a grudge, gold-white for your best). */
  private reactMotes(it: Item, p: GhostPose, pos: Vector3, dt: number): void {
    if (it.reactT >= 0) {
      const t = it.reactT;
      const sink = fx.snow;
      if (sink && t < 0.5 && dt > 0) {
        const sp = p.speed;
        reactCar.set(Math.sin(p.heading) * sp, 0, -Math.cos(p.heading) * sp);
        // (Off its side away from the rider and out from it, so none crosses the hero: contract C10.)
        reactAway.set(pos.x - this.playerAt.x, 0, pos.z - this.playerAt.z);
        const al = Math.hypot(reactAway.x, reactAway.z);
        if (al > 0.01) reactAway.multiplyScalar(1 / al);
        else reactAway.set(1, 0, 0);
        // (The race's pass rule fires with the ghost a little behind the rider, often beside the lens: the motes
        // leave from level with the rider at the ghost's side of the run, so they play out beside the hero and
        // stream back past it, as world.ts passFx places its shatter.)
        // (And a metre out from the ghost's far side, from its waist down: a ghost passed right beside the rider put
        // its motes against the rider's chest.)
        reactAt.set(pos.x + reactAway.x * 0.9, pos.y, Math.min(pos.z, this.playerAt.z - 0.9) + reactAway.z * 0.9);
        sink.ghostMotes(reactAt, 0.9 * RIDER_SCALE, it.col, reactCar, ((t < 0.08 ? 40 : 15) * dt * 60 * (fx.tier === 0 ? 0.4 : 1)) / (t < 0.08 ? 5 : 1), reactAway);
      }
    }
  }

  /** The ghosts drawn this frame, nearest the lens first and at most n, for the temporal reconstruction's
   *  own motion (postfx/taa.ts): each one's id and its sled's pose (world), as this frame placed it. */
  nearestPoses(from: Vector3, n: number, cb: (id: number, pos: Vector3, q: Quaternion) => void): void {
    // (An insertion into the n nearest so far: nothing is made a frame.)
    const near = this.near;
    const d = this.nearD;
    let k = 0;
    for (const it of this.items) {
      if (!it.mesh.visible || !it.body) continue;
      const dd = it.sledP.distanceToSquared(from);
      let j = Math.min(k, n);
      if (j === n && dd >= d[n - 1]) continue;
      while (j > 0 && d[j - 1] > dd) {
        if (j < n) {
          d[j] = d[j - 1];
          near[j] = near[j - 1];
        }
        j--;
      }
      d[j] = dd;
      near[j] = it;
      k = Math.min(n, k + 1);
    }
    for (let i = 0; i < k; i++) cb(near[i].id, near[i].sledP, near[i].sledQ);
  }

  /** The rider this frame (three.js), so a passed ghost's motes go off its far side (round 8). */
  private readonly playerAt = new Vector3();

  /** How much glass the ghosts are drawn in (ghostGlassMaterial): 2 High, 1 Medium, 0 Low. Read as
   *  the field is set. */
  glass = 2;

  /** A ghost's secondary motion, from its replayed pose alone (the hero's, rider.ts, on fewer springs):
   *  its lean lags the sled's bank and settles; a landing (its vertical speed jumping) drops the body
   *  into its knees and the pom-pom and hood after it, and they spring back; its arms come out in the
   *  air and down on the snow. Reduced motion keeps the lean and the arms and drops the springs. */
  private moveGhost(it: Item, p: GhostPose, dt: number, snap = false): void {
    const h = Math.min(dt, 1 / 30);
    const calm = this.feel.reduced;
    if (h <= 0 || snap || Number.isNaN(it.lastY) || Math.abs(p.y - it.lastY) > 6) {
      // The first frame, a frozen one, a jump (the title reel changing leads) or one back on screen: at rest where it is.
      it.leanS = p.lean;
      it.leanV = it.bob = it.bobV = it.pom = it.pomV = 0;
      it.lastVy = 0;
    } else {
      const vy = (p.y - it.lastY) / h;
      const dvy = Math.max(-12, Math.min(12, vy - it.lastVy));
      it.lastVy = vy;
      if (!calm) {
        if (p.grounded) it.bobV -= Math.max(0, dvy) * 0.2;
        it.pomV -= dvy * 0.1;
      }
      const sub = Math.ceil(h * 240);
      const s = h / sub;
      for (let i = 0; i < sub; i++) {
        it.leanV += (-(it.leanS - p.lean) * 340 - it.leanV * 20) * s;
        it.leanS += it.leanV * s;
        it.bobV += (-it.bob * 620 - it.bobV * 22) * s;
        it.bob += it.bobV * s;
        it.pomV += (-360 * it.pom - 11 * it.pomV) * s;
        it.pom += it.pomV * s;
      }
      if (calm) it.bob = it.bobV = it.pom = it.pomV = 0;
      it.bob = Math.max(-0.1, Math.min(0.04, it.bob));
      it.pom = Math.max(-0.06, Math.min(0.05, it.pom));
    }
    it.lastY = p.y;
    // Arms out in the air (and waving a little), up for a drift's balance, down on the snow.
    let want = p.grounded ? (p.drifting ? 0.45 : 0) : 0.95 + (calm ? 0 : 0.18 * Math.sin(shared.uTime.value * 9 + it.id));
    // Passed (round 8): it starts, arms flung up and out, as you go by (reduced motion: no start, the flare and
    // the motes still say it).
    if (it.reactT >= 0) {
      it.reactT += dt;
      if (it.reactT > REACT_S) it.reactT = -1;
      else if (!calm) want = Math.max(want, 1.7 * (1 - smooth01((it.reactT - 0.25) / 0.4)));
    }
    // Round 8: in the air its glass takes the rider's trick pose (trickpose.ts, from what its record says it is doing),
    // cheaply: the body's fold, roll and lift and how high each arm is raised, eased in as fast as the rider's.
    const tp = ghostTrickPose;
    let tk = 0;
    let armD = 0;
    if (!p.grounded && p.move > 0 && p.fall === 0 && h > 0) {
      const ti = ghostTrickIn;
      ti.move = p.move;
      ti.grab = p.grab;
      ti.tier = p.tier;
      ti.tweak = 0;
      ti.spin = snap ? 0 : (p.airYaw - it.lastYaw) / h;
      ti.flip = snap ? 0 : (p.airPitch - it.lastPitch) / h;
      ti.danger = 0;
      ti.time = shared.uTime.value;
      ti.calm = calm;
      trickPose(ti, tp);
      tk = tp.k;
      if (tk > 0) {
        const l = want + (tp.arm[1] - want) * tp.armK[0];
        const r = want + (tp.arm[3] - want) * tp.armK[1];
        want = (l + r) / 2;
        armD = (r - l) / 2;
      }
    }
    it.lastYaw = p.airYaw;
    it.lastPitch = p.airPitch;
    const ek = Math.min(1, dt === 0 || snap ? 1 : dt * (tk > it.trickK ? 14 : 8));
    it.trickK += (tk - it.trickK) * ek;
    it.tPitch += ((tk > 0 && !Number.isNaN(tp.pitch) ? tp.pitch : 0) - it.tPitch) * ek;
    it.tRoll += ((tk > 0 ? tp.roll : 0) - it.tRoll) * ek;
    it.tLift += ((tk > 0 ? tp.lift : 0) - it.tLift) * ek;
    it.shoulder.value.w += (armD - it.shoulder.value.w) * ek;
    it.armS += (want - it.armS) * Math.min(1, dt === 0 || snap ? 1 : dt * (tk > 0 ? 14 : 8));
    it.pose.value.set(it.armS, 1 + it.bob * 2.2, it.pom, it.seat.y);
  }

  /** Places ghost i's glass sled (its sled pose, at strength `a`) through the sled mesh's uniforms. */
  private updateSled(i: number, it: Item, a: number): void {
    if (i >= MAX_SLEDS) return;
    const u = this.sledMat.uniforms;
    const q = it.sledQ;
    (u.uQ.value as Vector4[])[i].set(q.x, q.y, q.z, q.w);
    (u.uP.value as Vector4[])[i].set(it.sledP.x, it.sledP.y, it.sledP.z, a < 0.004 ? 0 : a);
    (u.uBig.value as number[])[i] = it.big;
  }

  /** Whether a wisp, shadow or halo was written this frame (they are sent only then). */
  private fxDirty = false;

  private hideFx(i: number): void {
    // (Once, as it leaves the screen: cleared, they stay clear.)
    const it = this.items[i];
    if (!it.fxOn) return;
    it.fxOn = false;
    this.fxDirty = true;
    if (this.wisp) {
      const col = this.wisp.geometry.getAttribute('aCol').array as Float32Array;
      for (let v = i * 2 * WISP_PTS * 2; v < (i + 1) * 2 * WISP_PTS * 2; v++) col[v * 4 + 3] = 0;
    }
    if (i < MAX_SLEDS) (this.sledMat.uniforms.uP.value as Vector4[])[i].w = 0;
    for (const m of [this.shadow, this.aura]) {
      if (!m) continue;
      const col = m.geometry.getAttribute('aCol').array as Float32Array;
      for (let v = i * 4; v < i * 4 + 4; v++) col[v * 4 + 3] = 0;
    }
  }

  /** The aura: a camera-facing quad round the head and shoulders (wherever a flip has swung them). */
  private updateAura(i: number, it: Item, pos: Vector3, vis: number, camera: PerspectiveCamera): void {
    if (!this.aura) return;
    const c = tmpA.set(0, AURA_LIFT * it.big, 0).applyQuaternion(it.mesh.quaternion).add(pos);
    const e = camera.matrixWorld.elements;
    const posA = this.aura.geometry.getAttribute('position').array as Float32Array;
    const colA = this.aura.geometry.getAttribute('aCol').array as Float32Array;
    for (let k = 0; k < 4; k++) {
      const su = (k === 0 || k === 3 ? -1 : 1) * AURA_R * it.big;
      const sv = (k < 2 ? -1 : 1) * AURA_R * it.big;
      const v = (i * 4 + k) * 3;
      posA[v] = c.x + e[0] * su + e[4] * sv;
      posA[v + 1] = c.y + e[1] * su + e[5] * sv;
      posA[v + 2] = c.z + e[2] * su + e[6] * sv;
      const o = (i * 4 + k) * 4;
      colA[o] = it.col.r;
      colA[o + 1] = it.col.g;
      colA[o + 2] = it.col.b;
      colA[o + 3] = vis;
    }
  }

  /** The wisp follows where the ghost's body has just been across the snow (its horizontal path, held
   *  at the ghost's own height), tapering to a point 1 to 2 m back. */
  private updateWisp(i: number, it: Item, pos: Vector3, p: GhostPose, vis: number, camera: PerspectiveCamera, lenK: number): void {
    if (!this.wisp) return;
    const hist = it.hist;
    // Anchored at the shoulders as the body turns, so a flipping ghost's tail sweeps an arc behind
    // the flip instead of hanging off the empty air above its sled.
    const anc = tmpA.set(0, WISP_LIFT * it.big, 0).applyQuaternion(it.mesh.quaternion);
    const ax = pos.x + anc.x;
    const ay = pos.y + anc.y;
    const az = pos.z + anc.z;
    // In the air the tip droops a little instead of lifting: seen from the chase camera below, a tail
    // held level above eye height already climbs the screen toward the lens.
    it.air += ((p.grounded ? 0 : 1) - it.air) * Math.min(1, this.dt * 6);
    const rise = 0.12 - 0.3 * it.air;
    // Record the anchor every 12 cm; a jump (new run, revive) restarts the history.
    this.wispPath(it, ax, ay, az);
    // Length grows with speed; walk back along the recorded path (newest first) by horizontal arc
    // length. Height is left out on purpose: a ghost dropping from a jump or mid-flip would otherwise
    // trail a vertical column up into the sky.
    let avail = 0;
    let px = ax;
    let pz = az;
    for (let k = 0; k < it.hCount; k++) {
      const o = ((it.hHead - 1 - k + HIST * 2) % HIST) * 3;
      avail += Math.sqrt((hist[o] - px) ** 2 + (hist[o + 2] - pz) ** 2);
      px = hist[o];
      pz = hist[o + 2];
    }
    // Longer in the glowing moods, where the trail is how you find the ghost ahead.
    const len = Math.min(avail, Math.max(1.2, Math.min(WISP_MAX, 1.5 + (p.speed - 10) * 0.05 + this.mood * 0.4)) * (0.35 + 0.65 * lenK));
    const strength = len > 0.3 ? vis * Math.min(1, len / 1.0) : 0;
    let acc = 0;
    let k = 0;
    let seg = 0;
    px = ax;
    pz = az;
    let qx = ax;
    let qz = az;
    let sl = 0;
    const t0 = this.lastTime * 7 + i * 1.7;
    const side = i % 2 === 0 ? 1 : -1;
    const wc = this.wc;
    while (k < WISP_PTS) {
      const target = (k / WISP_SEG) * len;
      // Advance along the history until the current segment spans the target arc length.
      while (acc + sl < target && seg < it.hCount) {
        acc += sl;
        px = qx;
        pz = qz;
        const o = ((it.hHead - 1 - seg + HIST * 2) % HIST) * 3;
        qx = hist[o];
        qz = hist[o + 2];
        sl = Math.sqrt((qx - px) ** 2 + (qz - pz) ** 2);
        seg++;
      }
      const u = sl > 1e-4 ? Math.min(1, Math.max(0, (target - acc) / sl)) : 0;
      const x = px + (qx - px) * u;
      const z = pz + (qz - pz) * u;
      // Direction along the tail (toward the tip), for the sideways flutter.
      let tx = qx - px;
      let tz = qz - pz;
      let tl = Math.sqrt(tx * tx + tz * tz);
      if (tl < 1e-4) {
        // Straight back from the sled (world forward is (sin, 0, -cos) of the heading).
        tx = -Math.sin(p.heading);
        tz = Math.cos(p.heading);
        tl = 1;
      }
      tx /= tl;
      tz /= tl;
      const t = k / WISP_SEG;
      // A travelling wave flutters the ribbon sideways, growing toward the tip, and the tail lifts a
      // little as it trails off. Straight back it would hide behind the ghost's own body from the
      // chase camera; this way it streams out past the silhouette. Each ghost streams to its own
      // side, so the flutter never folds the tail back behind the body.
      const fl = (side * 0.62 + Math.sin(t * 5.2 - t0 * 1.3) * 0.2) * t ** 1.1;
      const o = k * 3;
      wc[o] = x - tz * fl;
      wc[o + 1] = ay + rise * t ** 1.4 + Math.sin(t * 3.6 - t0) * 0.06 * t;
      wc[o + 2] = z + tx * fl;
      k++;
    }
    this.ribbon(i * 2, it.col, strength, camera, 0);

    // The scarf wisp: a short, narrow streamer of the kind colour from the back of the neck, trailing
    // off the other shoulder from the tail (the rider's scarf without its red), fluttering harder with
    // speed. It is built straight back from the body each frame (no history: it is short).
    // (A signature rider's streams in its own accent, a little longer and wider: its ribbon.)
    const knot = tmpA.set(0, it.seat.y + 0.58, it.seat.z + 0.24).applyQuaternion(it.mesh.quaternion).add(it.mesh.position);
    const hx = Math.sin(p.heading);
    const hz = -Math.cos(p.heading);
    const sl2 = Math.min(1, p.speed / 20);
    const slen = (0.45 + 0.4 * sl2) * (it.acc ? 1.45 : 1);
    const t1 = this.lastTime * 13 + i * 2.3;
    for (let q = 0; q < WISP_PTS; q++) {
      const t = q / WISP_SEG;
      const back = t * slen;
      const lat = -side * (0.22 * t + Math.sin(t * 6.5 - t1) * (0.04 + 0.05 * sl2) * t);
      const o = q * 3;
      wc[o] = knot.x - hx * back - hz * lat;
      wc[o + 1] = knot.y - 0.1 * t * (1 - 0.5 * sl2) + Math.sin(t * 5 - t1 * 0.8) * 0.035 * t;
      wc[o + 2] = knot.z - hz * back + hx * lat;
    }
    this.ribbon(i * 2 + 1, it.acc ?? it.col, vis * (it.acc ? 1 : 0.9), camera, it.acc ? 1.7 : 1);
  }

  /** Writes ribbon `slot` of the wisp mesh along this.wc, camera-facing, with the tail's flame profile
   *  or (`scarf` > 0, its width) the scarf's narrow one. */
  private ribbon(slot: number, col: Color, strength: number, camera: PerspectiveCamera, scarf: number): void {
    if (!this.wisp) return;
    const wc = this.wc;
    const posA = this.wisp.geometry.getAttribute('position').array as Float32Array;
    const colA = this.wisp.geometry.getAttribute('aCol').array as Float32Array;
    const base = slot * WISP_PTS * 2;
    const cx = camera.position.x;
    const cy = camera.position.y;
    const cz = camera.position.z;
    let k = 0;
    // Camera-facing width from the tangent of the curled centre line itself. Where the tail points
    // into the lens the cross product with the view vanishes and its sign is noise, so each step
    // keeps the previous side's orientation and leans on it when the cross product gets short.
    const e = camera.matrixWorld.elements;
    let ux = e[0];
    let uy = e[1];
    let uz = e[2];
    for (k = 0; k < WISP_PTS; k++) {
      const o = k * 3;
      const a = Math.max(0, k - 1) * 3;
      const b = Math.min(WISP_SEG, k + 1) * 3;
      const tx = wc[b] - wc[a];
      const ty = wc[b + 1] - wc[a + 1];
      const tz = wc[b + 2] - wc[a + 2];
      const vx = wc[o] - cx;
      const vy = wc[o + 1] - cy;
      const vz = wc[o + 2] - cz;
      let sx = ty * vz - tz * vy;
      let sy = tz * vx - tx * vz;
      let sz = tx * vy - ty * vx;
      const sl2 = Math.sqrt(sx * sx + sy * sy + sz * sz);
      const ref = Math.sqrt(tx * tx + ty * ty + tz * tz) * Math.sqrt(vx * vx + vy * vy + vz * vz);
      // How much to trust the cross product: the sine of the angle between the tail and the view.
      const trust = ref > 1e-6 ? Math.min(1, sl2 / ref / 0.35) : 0;
      if (sl2 > 1e-9) {
        sx /= sl2;
        sy /= sl2;
        sz /= sl2;
        if (sx * ux + sy * uy + sz * uz < 0) {
          sx = -sx;
          sy = -sy;
          sz = -sz;
        }
      }
      sx = sx * trust + ux * (1 - trust);
      sy = sy * trust + uy * (1 - trust);
      sz = sz * trust + uz * (1 - trust);
      const sn = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
      ux = sx / sn;
      uy = sy / sn;
      uz = sz / sn;
      const t = k / WISP_SEG;
      // A flame profile: narrow where it leaves the waist, fullest about a quarter of the way, then a
      // point (as wide as the waist at the root, it read as a blade cut from the body).
      // (The scarf: a ribbon about 9 cm wide at its fullest, tapering to its tip.)
      const hw = scarf ? (0.012 + 0.04 * (1 - t) * smooth01(t / 0.2)) * scarf : 0.03 + 0.3 * (1 - t) ** 1.3 * (0.22 + 0.78 * smooth01(t / 0.3));
      const v = (base + k * 2) * 3;
      posA[v] = wc[o] - ux * hw;
      posA[v + 1] = wc[o + 1] - uy * hw;
      posA[v + 2] = wc[o + 2] - uz * hw;
      posA[v + 3] = wc[o] + ux * hw;
      posA[v + 4] = wc[o + 1] + uy * hw;
      posA[v + 5] = wc[o + 2] + uz * hw;
      const c = (base + k * 2) * 4;
      colA[c] = colA[c + 4] = col.r;
      colA[c + 1] = colA[c + 5] = col.g;
      colA[c + 2] = colA[c + 6] = col.b;
      colA[c + 3] = colA[c + 7] = strength;
    }
  }

  /** A kind-tinted blob on the snow under the ghost; it spreads and softens as the ghost climbs. */
  private updateShadow(i: number, it: Item, p: GhostPose, vis: number): void {
    if (!this.shadow) return;
    const c = this.course;
    const gy = c.ground(p.x, p.z);
    c.gradient(p.x, p.z, grad);
    const hgt = Math.max(0, p.y - gy);
    const air = Math.min(1, Math.max(0, (hgt - 0.15) / 0.7));
    const spread = Math.min(2.2, 0.8 + hgt * 0.16);
    const alpha = vis * (0.22 + 0.4 * air) * (1 - Math.min(1, Math.max(0, (hgt - 2) / 8)) * 0.55);
    // Along and across the heading, in world space (sim z is negated).
    const fx = Math.sin(p.heading);
    const fz = -Math.cos(p.heading);
    const rx = -fz;
    const rz = fx;
    // Long along the heading: the low chase camera sees the snow at a grazing angle.
    const la = spread * 1.25;
    const lb = spread * 0.62;
    const posA = this.shadow.geometry.getAttribute('position').array as Float32Array;
    const colA = this.shadow.geometry.getAttribute('aCol').array as Float32Array;
    for (let k = 0; k < 4; k++) {
      const su = k === 0 || k === 3 ? -1 : 1;
      const sv = k < 2 ? -1 : 1;
      const dx = rx * su * lb + fx * sv * la;
      const dz = rz * su * lb + fz * sv * la;
      const v = (i * 4 + k) * 3;
      posA[v] = p.x + dx;
      // Lie on the local slope plane (gradient is in sim space, where z points downhill).
      posA[v + 1] = gy + grad.x * dx - grad.z * dz + 0.06;
      posA[v + 2] = -p.z + dz;
      const o = (i * 4 + k) * 4;
      colA[o] = it.deep.r;
      colA[o + 1] = it.deep.g;
      colA[o + 2] = it.deep.b;
      colA[o + 3] = alpha;
    }
  }

  private project(tag: Tag, world: Vector3, camera: PerspectiveCamera, w: number, h: number, range: number): void {
    const d = world.distanceTo(camera.position);
    if (d > range) return;
    const v = world.project(camera);
    if (v.z > 1 || v.z < -1) return;
    tag.x = (v.x * 0.5 + 0.5) * w;
    tag.y = (-v.y * 0.5 + 0.5) * h - 4;
    const far = Math.max(0, Math.min(1, (d - range * 0.35) / (range * 0.65)));
    // The title reel's one tag names the ghost racing at the hero's shoulder: a touch larger than a
    // run's on a wide screen (at 0.86 the hook barely showed), a little smaller on a phone.
    tag.scale = (1 - 0.22 * far) * (this.reel ? (w < h ? 0.92 : 1.12) : 1);
    tag.d = d;
    tag.ok = true;
  }

  /** The rival the HUD names first (contract C11), then special kinds, then the nearest pool ghosts,
   *  then crash markers (contract C8). Each pill sits right over its own ghost's head; no tag ever
   *  covers the rider (one that clips it slides out to its side). Pills never stack: a ghost tag that
   *  would overlap one already placed, or sit within a few pixels of a HUD element, collapses to a
   *  small dot in its kind colour over its ghost (a staircase of overlapping pills tied no name to a
   *  ghost), and while the landing stamp is up every tag but the rival's does. The rival's pill never
   *  collapses. A tag cut by the screen edge or on a HUD element, or a dot with no room, hides. The
   *  title reel names only the ghost nearest the hero: a row of names competed with the menu. */
  private declutter(occluders: ReadonlyArray<Rect> | undefined, h: number): void {
    const cands = this.cands;
    const pool = this.pool;
    cands.length = 0;
    pool.length = 0;
    for (const it of this.items) {
      it.tag.want = false;
      it.tag.vid ??= `name:${it.id}`;
      if (it.markTag) {
        it.markTag.want = false;
        it.markTag.vid ??= `mark:${it.id}`;
      }
      if (it.tag.ok) (it.tag.prio <= 0 && !this.reel ? cands : pool).push(it.tag);
      if (it.markTag && it.markTag.ok) cands.push(it.markTag);
    }
    for (const t of [this.bestTag, this.friendTag]) {
      if (!t) continue;
      t.want = false;
      t.vid ??= t === this.bestTag ? 'line:best' : 'line:friend';
      if (t.ok) cands.push(t);
    }
    for (let k = 0; k < this.graves.length; k++) {
      const g = this.graves[k];
      g.tag.want = false;
      g.tag.vid ??= `grave:${k}`;
      if (g.tag.ok) cands.push(g.tag);
    }
    pool.sort(this.byPlayer);
    for (let i = 0; i < pool.length && i < (this.reel ? 1 : POOL_TAGS); i++) cands.push(pool[i]);
    cands.sort(this.byPrio);
    const r = this.rects;
    const rr = this.riderRect;
    // (Round 11, clear3: and a hat's room over the rider's head. A ghost hidden in the rider's own pixels, or riding
    // right behind it, hung its tag on the player's hat, and the player read the name as their own.)
    const hat = rr.x1 > rr.x0 ? Math.min(HAT_MAX_PX, HAT_MIN_PX + HAT_SHARE * (rr.y1 - rr.y0)) : 0;
    r[0] = rr.x0;
    r[1] = rr.y0 - hat;
    r[2] = rr.x1;
    r[3] = rr.y1;
    this.nr = 1;
    const safe = this.safe;
    const W = this.viewW;
    // The landing stamp (a big card in the middle of the screen, never a pill or a meter): while it
    // is up, every tag but the rival's is a dot.
    let busy = false;
    if (occluders) {
      for (let k = 0; k < occluders.length && !busy; k++) {
        const o = occluders[k];
        const cy = (o.y0 + o.y1) / 2;
        busy = (o.x1 - o.x0) * (o.y1 - o.y0) > 0.018 * W * h && cy > 0.2 * h && cy < 0.8 * h;
      }
    }
    for (const t of cands) {
      if (this.nr >= 64) break;
      // A label's size never changes, so it is measured once, from its words' sprites (no layout is
      // ever read). Until the atlas has them (the first frame, a full atlas) the tag waits.
      if (!t.w && !this.measure(t, null)) continue;
      t.wantDot = false;
      const tw = t.w * t.scale;
      const th = t.h * t.scale;
      const y = t.y;
      const y0 = y - th;
      // A ghost's own tag (not the rival's, not a crash marker's, not on the title) may collapse.
      const canDot = t.prio >= 0 && t.prio < 2 && !this.reel;
      let placed = false;
      let gone = false;
      // (Round 12, q1: with the Voice, on runs 1 to 3 one rider is named, the rival or the one speaking, in the low place;
      // every other rider is a dot. From run 4 today's declutter places them, under the Voice's budget (Q0). One the Voice
      // does not name now is a dot too.)
      const dots = canDot && allDots(busy, voice);
      let hushed = false;
      // Centred over its ghost first; a tag that only clips the rider then slides out to the side of
      // the rider (up to about half its width) rather than up over the rider's head.
      for (let pass = 0; pass < 2 && !dots; pass++) {
        let x = t.x;
        // The rival's tag (contract C11), the title's one tag, a graveyard's and a line's are pulled in
        // from the screen edge rather than hidden while what they name is on screen: a ghost racing
        // beside you on a phone sits right at the edge, and so do a cairn on the bank and a band's tag.
        if ((t.prio < 0 || this.reel || t.pull) && t.x > 0 && t.x < W) x = Math.max(8 + safe.l + tw / 2, Math.min(W - 8 - safe.r - tw / 2, x));
        if (pass === 1) {
          if (!(y0 < rr.y1 && y > rr.y0 - hat && rr.x1 > rr.x0)) break;
          const slide = x >= (rr.x0 + rr.x1) / 2 ? rr.x1 + 3 - (x - tw / 2) : rr.x0 - 3 - (x + tw / 2);
          // The title's one tag, and the rival's (contract C11), may slide a whole width: the ghost
          // racing the hero, or the one the HUD names, is named, always.
          if (Math.abs(slide) > tw * (this.reel || t.prio < 0 ? 1 : 0.55)) break;
          x += slide;
        }
        const x0 = x - tw / 2;
        const x1 = x + tw / 2;
        // A tag on the HUD (a collapsible one: within a few pixels of it), or cut by the screen edge,
        // never shows as a pill.
        if (x0 < 6 + safe.l || x1 > W - 6 - safe.r || y0 < 4 + safe.t || y > h - 4 - safe.b || this.onHud(occluders, x0, y0, x1, y, canDot ? 24 : 0)) {
          gone = pass === 0;
          break;
        }
        if (this.hits(x0, y0, x1, y)) continue;
        if (!this.voiced(t)) {
          hushed = t.art.form === 'ghost';
          break;
        }
        this.claim(x0, y0, x1, y);
        t.want = true;
        // A slid tag drops its pointer: it no longer sits right above its ghost.
        const slid = Math.abs(x - t.x) > 4;
        t.x = x;
        t.stacked = slid;
        placed = true;
        break;
      }
      if (placed || !(canDot || hushed) || (gone && (t.x < 0 || t.x > W))) continue;
      // (DECISIONS 530: only one with a word of its own, a grudge or a friend, keeps a dot. Seven mint dots marked bodies
      // too small to see; the bodies are drawn to be seen now, and the dots only covered them.)
      if (!t.art.sub) continue;
      // Collapsed: a dot right over its ghost's head, where nothing else sits. A dot is small enough
      // to sit beside the rider's body inside its rect's margin (kept for the scarf and the pills).
      const d0x = t.x - DOT / 2;
      const d1x = t.x + DOT / 2;
      const d0y = y - DOT - 2;
      const bx = (rr.x1 - rr.x0) * 0.3;
      const onBody = d0x < (rr.x0 + rr.x1) / 2 + bx && d1x > (rr.x0 + rr.x1) / 2 - bx && d0y < rr.y1 && y > rr.y0 - hat;
      if (onBody || d0x < 6 + safe.l || d1x > W - 6 - safe.r || d0y < 4 + safe.t || y > h - 4 - safe.b || this.onHud(occluders, d0x, d0y, d1x, y, 4) || this.hits(d0x, d0y, d1x, y, 1)) continue;
      this.claim(d0x, d0y, d1x, y);
      t.want = true;
      t.wantDot = true;
    }
  }

  /**
   * Round 12 (q1): whether the Voice lets a tag with words stand (game/voice.ts), asked only for one that has its room on
   * screen: a rider's name is the low place's 'name' (one at a time, with the race: run 1 from 20 s, run 2 from 6 s; from
   * run 4 the other riders' stand beside it, counted); a graveyard ahead is a warning, the low place's from the race's
   * arrival, over a name; a crash marker's and a band's are the world's (from run 3 in a quiet moment, run 4 always).
   * One Ask a tag, rewritten in place.
   */
  private voiced(t: Tag): boolean {
    if (!voice.on || this.reel) return true;
    const a = (t.ask ??= { id: '', place: 'low', rank: 0, words: '', settle: 150 });
    return voice.state(tagAsk(a, t.vid ?? t.art.form, t.art.form, t.prio, t.art.text, t.prio < 0 ? voice.holderAsk('top') : null, voice.run));
  }

  private claim(x0: number, y0: number, x1: number, y1: number): void {
    const r = this.rects;
    const k = this.nr++ * 4;
    r[k] = x0;
    r[k + 1] = y0;
    r[k + 2] = x1;
    r[k + 3] = y1;
  }

  /** Whether a rect overlaps any placed rect from index `from` on (0, the rider's, by default). */
  private hits(x0: number, y0: number, x1: number, y1: number, from = 0): boolean {
    const r = this.rects;
    for (let k = from; k < this.nr; k++) if (x0 < r[k * 4 + 2] && x1 > r[k * 4] && y0 < r[k * 4 + 3] && y1 > r[k * 4 + 1]) return true;
    return false;
  }

  /** Whether a rect comes within `pad` px of any HUD element. */
  private onHud(occluders: ReadonlyArray<Rect> | undefined, x0: number, y0: number, x1: number, y1: number, pad: number): boolean {
    if (!occluders) return false;
    for (let k = 0; k < occluders.length; k++) {
      const o = occluders[k];
      if (x0 < o.x1 + pad && x1 > o.x0 - pad && y0 < o.y1 + pad && y1 > o.y0 - pad) return true;
    }
    return false;
  }

  /** Contract C8: a tag is shown at full opacity or hidden, never half transparent (a fade caught
   *  mid-way read as an orphaned pill floating over the snow). */
  private animateTags(dt: number): void {
    for (const it of this.items) {
      this.animate(it.tag, dt);
      if (it.markTag) this.animate(it.markTag, dt);
    }
    if (this.bestTag) this.animate(this.bestTag, dt);
    if (this.friendTag) this.animate(this.friendTag, dt);
    for (const g of this.graves) this.animate(g.tag, dt);
  }

  private animate(t: Tag, dt: number): void {
    // It shows once it has held its place for a tenth of a second (no flicker as its ghost crosses a
    // fade threshold or two tags trade a slot) and hides the frame it is no longer wanted.
    t.held = t.want ? t.held + dt : 0;
    const on = t.want && (t.a === 1 || t.held >= 0.1);
    // Pill or dot (the dot's size is fixed, so the pill's measured size stays valid).
    if (t.want && t.wantDot !== t.dot) t.dot = t.wantDot;
    t.a = on ? 1 : 0;
    t.op = on ? '1' : '0';
  }

  /** A sprite for one of a tag's words, kept on the tag while the atlas holds it. */
  private word(text: string, face: FaceId): Run | null {
    return this.batch.run(text, face);
  }

  /** Sizes a tag from its words (CSS px, as its CSS laid it out): false while the atlas has not got them.
   *  `it` is its ghost when a trick word may stand in for the name. */
  private measure(t: Tag, it: Item | null): boolean {
    const a = t.art;
    if (a.form === 'grave') {
      const n = this.word(a.text, 'mark');
      const l = this.word(a.sub ?? '', 'fell');
      if (!n || !l) return false;
      t.w = Math.ceil(22 + Math.max(Math.min(190, n.w), l.w));
      t.h = 36;
      return true;
    }
    const trick = a.form === 'ghost' && it !== null && it.tw !== '';
    const main = this.word(trick ? it!.tw : a.text, trick ? 'trick' : a.form === 'marker' ? 'mark' : 'name');
    if (!main) return false;
    let w = 18 + main.w + (a.emblem ? (a.form === 'marker' ? 16 : 15) : 0);
    if (a.form === 'ghost' && a.sub && !trick) {
      const kw = this.word(a.sub, 'kind');
      if (!kw) return false;
      w += 5 + kw.w;
    }
    t.w = Math.ceil(w);
    t.h = 20;
    return true;
  }

  /** This frame's tags into the batch, in the order the DOM stacked them: landmarks under ghosts, the
   *  rival's on top. */
  private drawTags(): void {
    for (const g of this.graves) if (g.tag.a === 1) this.drawTag(g.tag, null);
    for (const it of this.items) if (it.markTag && it.markTag.a === 1) this.drawTag(it.markTag, null);
    if (this.bestTag && this.bestTag.a === 1) this.drawTag(this.bestTag, null);
    if (this.friendTag && this.friendTag.a === 1) this.drawTag(this.friendTag, null);
    let ringed: Item | null = null;
    for (const it of this.items) {
      if (it.tag.a !== 1) continue;
      if (it.ringed) ringed = it;
      else this.drawTag(it.tag, it);
    }
    if (ringed) this.drawTag(ringed.tag, ringed);
  }

  /** One pill (ART.md 10: a full pill in its ghost's kind colour with ink type, a marker's in ink with
   *  its colour for type): its glow, its shadow, its edge, its pointer, its emblem, its words, and the
   *  ring a duel, a call or a stomp plays round it. */
  private drawTag(t: Tag, it: Item | null): void {
    const b = this.batch;
    const art = t.art;
    const c = art.c;
    const still = this.feel.reduced || reducedMotion();
    if (t.dot) {
      // Collapsed: a dot in its kind colour, ringed in ink.
      b.at(t.x, t.y - 6.5, 1, 1);
      b.shadow(0, 0, 4.5, 4.5, 4.5, c, 0.65, 8);
      b.box(0, 0, 6, 6, 6, INK, 1);
      b.box(0, 0, 4.5, 4.5, 4.5, c, 1);
      return;
    }
    let s = t.scale;
    let dy = 0;
    if (it && it.dropOn && !still) {
      const d = dropPose(1 - it.dropT / DROP_HOLD);
      dy = d.y;
      s *= d.s;
    }
    const w = t.w;
    const h = t.h;
    const hw = w / 2;
    const hh = h / 2;
    b.at(t.x - hw * s, t.y + dy - h * s, s, 1);
    const ghost = art.form === 'ghost';
    const dark = !ghost;
    const r = art.form === 'grave' ? 9 : hh;
    const bg = dark ? INK : c;
    if (ghost && it && it.ringed) {
      // The rival's ring (contract C11): ink, then its kind colour, outside the pill.
      b.shadow(hw, hh, hw, hh, r, c, 0.6, 16);
      b.shadow(hw, hh + 2, hw, hh, r, INK, 0.35, 8);
      b.box(hw, hh, hw + 3.5, hh + 3.5, r + 3.5, c, 1);
      b.box(hw, hh, hw + 1.5, hh + 1.5, r + 1.5, INK, 1);
    } else if (ghost) {
      b.shadow(hw, hh, hw, hh, r, c, 0.55, 14);
      b.shadow(hw, hh + 2, hw, hh, r, INK, 0.3, 6);
      b.box(hw, hh, hw + 1, hh + 1, r + 1, INK, 0.3);
    } else {
      if (art.form === 'line') b.shadow(hw, hh, hw, hh, r, c, 0.4, 12);
      b.shadow(hw, hh + 2, hw, hh, r, INK, art.form === 'line' ? 0.35 : 0.3, 6);
    }
    // The pill: a signature rider's wears a thin inner edge of its accent; a dark one, of its colour.
    if (ghost) b.box(hw, hh, hw, hh, r, c, 1, art.a, 1, 1.5);
    else if (art.form === 'line') b.box(hw, hh, hw, hh, r, INK, 1, c, 1, 1.5);
    else b.box(hw, hh, hw, hh, r, INK, 1, c, 0.55, 1);
    // Its pointer (a slid tag drops it: it no longer sits right above its ghost).
    if (!t.stacked) {
      b.diamond(hw, h + 0.7, 4.95, INK, 0.3);
      b.diamond(hw, h - 0.5, 4.95, bg, 1);
    }
    let x = 9;
    if (art.emblem && art.a) {
      const ex = art.form === 'marker' ? 12.5 : 11.5;
      const e = EMBLEMS[art.emblem];
      const g = b.glyph(art.emblem, e.d, 16, 11, { stroke: e.s ? 1.9 : undefined, n: e.n });
      b.box(ex, hh + 0.5, 8.5, 8.5, 8.5, INK, 0.6);
      b.box(ex, hh + 0.5, 7.5, 7.5, 7.5, art.a, 1);
      if (g) b.sprite(g, ex - 5.5, hh - 5, INK, 1);
      x += art.form === 'marker' ? 16 : 15;
    }
    if (art.form === 'grave') {
      const n = this.word(art.text, 'mark');
      const l = this.word(art.sub ?? '', 'fell');
      if (n) b.sprite(n, hw - Math.min(190, n.w) / 2, 4, c, 1);
      if (l) b.sprite(l, hw - l.w / 2, 4 + FACES.mark.lh + 2, PAPER, 1);
      return;
    }
    const ink = dark ? c : INK;
    if (ghost && it && it.tw) {
      // The trick word pops in where the name was (a plain fade under reduced motion).
      const tr = this.word(it.tw, 'trick');
      const p = Math.min(1, (TRICK_HOLD - it.trickT) / 0.22);
      const k = still ? 1 : p < 0.6 ? 0.55 + 0.57 * easeOut(p / 0.6) : 1.12 - 0.12 * ((p - 0.6) / 0.4);
      if (tr) b.sprite(tr, x + (tr.w / 2) * (1 - k), 3 + (tr.h / 2) * (1 - k), ink, Math.min(1, p / 0.6), k);
    } else {
      const nm = this.word(art.text, art.form === 'marker' ? 'mark' : 'name');
      if (nm) b.sprite(nm, x, 3, ink, 1);
      if (ghost && art.sub && nm) {
        const kw = this.word(art.sub, 'kind');
        if (kw) b.sprite(kw, x + nm.w + 5, 3 + nm.base - kw.base, ink, 0.9);
      }
    }
    if (!ghost || !it) return;
    // The ring round the pill: the start-line call's three pings, a perfect landing's one, or the duel's
    // heartbeat at 1.2 Hz (contract C11). Reduced motion holds the duel's and the call's still.
    let op = 0;
    let sx = 1;
    let sy = 1;
    if (it.callOn) {
      const el = CALL_HOLD - it.callT;
      if (still) op = 1;
      else if (el < 2.598) {
        const e = easeOut((el % 0.866) / 0.866);
        op = 1 - e;
        sx = 1 + 0.32 * e;
        sy = 1 + 0.9 * e;
      }
    } else if (it.stompOn) {
      const p = 1 - it.stompT / STOMP_HOLD;
      const e = easeOut(p);
      op = 1 - (still ? p : e);
      if (!still) {
        sx = 0.92 + 0.53 * e;
        sy = 0.92 + 1.28 * e;
      }
    } else if (it.duelOn) {
      if (still) op = 1;
      else {
        const e = easeOut(Math.min(1, ((this.time % 0.833) / 0.833) / 0.7));
        op = 0.95 * (1 - e);
        sx = 1 + 0.18 * e;
        sy = 1 + 0.55 * e;
      }
    }
    if (op > 0.01) b.ring(hw, hh, (hw + 5) * sx, (hh + 5) * sy, 999, c, op, 2);
  }

  /** The speech chip: an ink plate edged in its rider's accent, the line in paper italics, a pointer
   *  down to the tag. It pops the first time it shows (a fade under reduced motion). */
  private drawSay(): void {
    if (!this.sayOn || !this.sayIt) return;
    const b = this.batch;
    const w = this.sayW;
    const h = this.sayH;
    const p = Math.min(1, this.sayShown / 0.2);
    const still = this.feel.reduced || reducedMotion();
    const k = still ? 1 : 0.6 + 0.4 * (p < 0.7 ? 1.08 * easeOut(p / 0.7) : 1.08 - 0.08 * ((p - 0.7) / 0.3));
    b.at(this.sayX - (w / 2) * k, this.sayY - h * k, k, still ? p : 1);
    b.shadow(w / 2, h / 2 + 2, w / 2, h / 2, 10, INK, 0.45, 8);
    b.diamond(w / 2, h, 5.66, this.sayAcc, 1);
    b.box(w / 2, h / 2, w / 2, h / 2, 10, INK, 1, this.sayAcc, 1, 1.5);
    b.diamond(w / 2, h - 2.1, 5.66, INK, 1);
    for (let i = 0; i < this.sayLines.length; i++) {
      const l = this.sayLines[i];
      const run = this.word(l.text, 'say');
      if (run) b.sprite(run, (w - run.w) / 2, 4 + i * FACES.say.lh, PAPER, 1);
    }
  }

  /** How much larger than its true size a rider is drawn now (what is hung over its head goes up with it). */
  bigOf(id: number): number {
    for (const it of this.items) if (it.id === id) return it.big;
    return 1;
  }

  /** Play-tests: the tags showing this frame, by kind (what strips.js once read from the DOM). */
  tagsNow(): Record<string, number | string> {
    const out: Record<string, number | string> = {};
    const add = (k: string) => {
      out[k] = ((out[k] as number) || 0) + 1;
    };
    for (const it of this.items) {
      if (it.tag.a === 1) {
        add(it.tag.dot ? 'dot' : 'ghost');
        if (it.duelOn) out.duelRing = 1;
        if (it.tw) out.trick = it.tw;
        if (it.tag.art.sub === tr('label.kind.nemesis')) out.nemesis = 1;
      }
      if (it.markTag && it.markTag.a === 1) add('marker');
    }
    for (const g of this.graves) if (g.tag.a === 1) add('grave');
    for (const t of [this.bestTag, this.friendTag]) if (t && t.a === 1) add('line');
    if (this.sayOn) add('say');
    if (this.rivalA > 0.5) add('chip');
    return out;
  }

  private plantMarker(it: Item, pos: Vector3): void {
    const g = new Object3D();
    const post = new Mesh(markerGeometry(), this.markerMat);
    const lantern = new Mesh(this.lanternGeo, this.lanternMat.clone());
    (lantern.material as MeshBasicMaterial).color.set(GHOST_COLORS[it.kind]);
    lantern.position.set(0, 1.68, 0);
    g.add(post, lantern);
    const gy = this.course.ground(pos.x, -pos.z);
    g.position.set(pos.x, gy, pos.z);
    this.root.add(g);
    it.marker = g;
    // Contract C7: your own best is "Your best", never your name. A signature rider's marker carries its
    // emblem too.
    const who = it.kind === 'you' ? tr('label.best') : it.rider?.name ?? it.name;
    const art: TagArt = { form: 'marker', c: it.tag.art.c, a: it.tag.art.a, emblem: it.tag.art.emblem, text: tr('label.marker', { name: who }), sub: null };
    it.markTag = newTag(art, 2);
  }
}
