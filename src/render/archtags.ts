import { Vector3, type PerspectiveCamera } from 'three';
import { CHARM, CHARMS, type CharmGate, laneX } from '../sim/charms';
import type { Course } from '../sim/course';
import { coastFrom, coastTable, type CoastTable } from '../sim/moments';
import { charmWords } from '../ui/deck/names';
import { archFamily, drawGlyph, FAMILY_HEX } from './charmglyphs';
import { INK, PAPER, rgb, type LabelBatch, type RGB, type Run } from './labels';
import { RANK, rowDue, rowReserveOn, voice, type Ask } from '../game/voice';
import { CHIP_BOX } from '../ui/rects';

// Round 11 (teach1, T3: DECISIONS 435, notes/r11-teach0.md 7): each charm arch wears what its charm does as a tag over
// it ("a free hit", "longer combos", "a deep crouch"), drawn as the riders' tags are (labels.ts, the one batched draw),
// from 60 m out until it is ridden. They replace the offers line, 16 words on the one callout line that was said in a
// set piece or a chase 10 times in 17. Not on a save's first run, which says nothing of charms (DECISIONS 413).
//
// An ink pill with its family's colour as its hairline and pointer (the arch's own colour: blue speed, violet style,
// green survival), the gist in off-white. Far off the three arches stand closer than three tags are wide, so the tags
// stand in a row over the gate, in the arches' order, and part to stand over their own arches as the gate comes
// close; a tag never overlaps another. Each stands over its arch's medallion (charmgates.ts sizes it), never on it.
// Fades in over the first 10 m and out over the last few metres before the gate. On a mirrored run the world projects
// them as the player sees the screen (world.ts mirrorView, as the riders' tags are: labels.ts setFlip).
//
// Round 12 (q1, Q4: DECISIONS 454): the gate's row. From run 2 it stands whole from three seconds out at the sled's
// speed (voice.ts rowFrom; 90 m was under two seconds at a second gate's pace), never faded in and never hushed: the
// Voice gives it the low place over the lesson (the gate's own lesson rides under it as its caption) and keeps the
// callout line empty while it stands, and 1.5 s before it no new thing comes, so the row is the one new thing. Each arch
// shows the sketch's disc in its family's colour and shape (speed pointed, style round, survival square, as the arches'
// own shapes are) with the charm's own glyph on it, and its gain in the deck's gist words (two to four), one size up.

/** The arch and its medallion as the gates draw them (charmgates.ts ARCH_TOP, MEDAL_HALF, MEDAL_FLOOR_PX, MEDAL_CAP),
 *  kept here as numbers so this file stays in the first chunk without fetching the gates' (round 10, the load3 lane:
 *  world.ts reads charmgates.ts as a type only). tests/r11teach.test.ts holds them equal. */
export const ARCH_TOP_M = [3 + Math.sqrt(3) * 1.75, 3 + 1.75, 4.3] as const;
export const MEDAL = { half: 0.95, floorPx: 32, cap: 5 } as const;

/** The row fades out from OUT_M to GONE_M before the arch. (Round 11, clear3, stood its tags from 90 m and faded them in
 *  over 10 m; round 12 stands the row whole from three seconds out at the sled's speed, voice.ts rowFrom.) */
const OUT_M = 9;
const GONE_M = 3;
/** Round 12 (q5): a landscape row's tags follow their arches out past an edge (keepTags) only from KEEP_OUT_FROM_M before
 *  the gate, by a share that grows to all of it over KEEP_OUT_RAMP_M: the arches spread past the edges from about 15 m
 *  out (907x510 to 1920x1080, Frostfang, Ember and Pinecrest's first gates); farther out, an arch past an edge is the
 *  camera's swing, and its tag stays whole at the edge. */
export const KEEP_OUT_FROM_M = 24;
export const KEEP_OUT_RAMP_M = 10;
/** Round 12 (q2, e3): how far before a gate (m) the coast to it is read: past the row's reserve at the top speed (46 m/s,
 *  4.65 s: 214 m). */
export const COAST_REACH_M = 240;
/** Round 12 (q2, e3, the sixth sitting): the most a wake's slingshot pays (m/s; sim.ts draft: 2.5 + 3.5 at a full charge). */
const SLING_MAX = 6;
/** Round 12 (q4, m1b's fifth finding): what a dash may add to the row's speed (m/s; sim.ts startDash: DASH_BOOST's 7, and
 *  the air's drag mostly lifted while it runs). Touch run 2 dashed 0.56 s after its second gate's row rose, went from 29
 *  to 37 m/s under it, and the row stood 2.66 s. A dash is the rider's to spend at any frame, so a row reckoned without it
 *  is short whenever it is spent under the row. */
export const DASH_READY = 8;
/** Round 12 (q4): and what a landing to come may add in the air (m/s; sim.ts land: a falling slope turns the drop into up to
 *  8 m/s, a perfect landing pays 2.5 and more into the boost pool). Bots on every mountain's second gate, in the air as the
 *  row came due, met the gate 2.70 to 2.97 s after it rose: 38 m/s at the due and 42.5 a frame after the landing. Four is
 *  the least that keeps those rows at three seconds (the critic of q4, minor 2: six, added to a dash's eight, latched an
 *  airborne reckoning, and at 30 m/s a row stood up to 4.8 s). */
export const AIR_READY = 4;
/** Round 12 (q4, the critic's minor 2): the most the row's speed is reckoned over the sled's own for a dash or a landing
 *  to come (m/s), the boost pool and a wake's slingshot included: a dash spent with a boost still paying (sim.ts: its 7 into
 *  the pool) reaches the pool's and the dash's together. A pool and a wake over it are reckoned whole, as q2 had them. */
export const ROW_EXTRA_MAX = 12;
/** One lantern, what a dash spends (sim.ts LANTERN, a number here: world.ts reads the sim as a type only, so this file
 *  stays in the first chunk; tests/r12q4.test.ts holds them equal). A Stone Lantern's dash spends one and a half; Ember
 *  Step's half of one, 0.7, inside EMBER_TICKS of a perfect landing (sim.ts startDash, EMBER_STEP_TICKS). */
export const DASH_COST = 100;
export const STONE_COST = 150;
export const STEP_COST = 70;
export const EMBER_TICKS = 24;
/** Phoenix, the pair whose get-up is a short dash (charms.ts SYNERGIES id 2; sim.ts getUp: half a dash's boost). */
const PHOENIX = 2;
/** Round 12 (q2, e3, the sixth sitting): the speed the row is reckoned at, the speed the sled will have: its own, the boost
 *  pool still to pay, and in a wake the slingshot the wake can give it, the most a wake gives (it is paid as the wake is
 *  left, any frame: the sixth sitting's Gullhaven start by touch sat in a ghost's wake to 88 m, left it with 26 m/s and
 *  met the gate at 32, the row up 2.65 s before it). Round 12 (q4): and with a dash's lantern held and no dash running,
 *  the dash the rider may spend under the row (DASH_READY); in the air, what its landing may pay (AIR_READY); the larger
 *  of the two, never both (a dash and a landing under one row are seldom both), and all of it over the sled's own speed
 *  at most ROW_EXTRA_MAX unless the pool and the wake are more. Phoenix's get-up dash, half a dash, is reckoned while the
 *  rider is down. Bots on every mountain's second gate, a dash spent as the row rose or none, a lantern or none: the row
 *  stood 3.02 to 4.45 s (tests/r12q4.test.ts), where the two added stood it to 4.73. */
export function rowSpeed(sim: { s: { speed: number; boostPool: number; drafting: boolean; lantern: number; dash: number; grounded: boolean; tumble?: number }; mood: { draft: number }; has(id: number): boolean; hasPair?(id: number): boolean; tick?: number; perfectTick?: number }): number {
  const s = sim.s;
  const sling = s.drafting ? SLING_MAX * sim.mood.draft * (sim.has(CHARM.kite) ? 1.5 : 1) : 0;
  const was = Math.max(0, s.boostPool) + sling;
  // (What a dash costs now: a Stone Lantern's more; Ember Step's less, in the air (its landing may be perfect) and just after
  // a perfect landing.)
  const step = sim.has(CHARM.step) && (!s.grounded || (sim.tick ?? 0) - (sim.perfectTick ?? -1e9) <= EMBER_TICKS);
  const cost = sim.has(CHARM.stone) ? STONE_COST : step ? STEP_COST : DASH_COST;
  const down = (s.tumble ?? 0) > 0;
  const dash = down ? (sim.hasPair?.(PHOENIX) === true ? DASH_READY / 2 : 0) : s.dash <= 0 && s.lantern >= cost ? DASH_READY : 0;
  const ready = Math.max(dash, s.grounded || down ? 0 : AIR_READY);
  return s.speed + Math.max(was, Math.min(was + ready, ROW_EXTRA_MAX));
}
/** Round 11 (clear3): a tag at this alpha or more keeps the riders' tags off it (ArchTags.join). */
const KEEP_A = 0.3;
/** Round 12 (q1): the row's disc (px across), its glyph, and the pill's padding round them. */
const DISC_PX = 24;
const GLYPH_PX = 20;
const PAD_L = 3;
const PAD_R = 12;
const DISC_GAP = 7;
/** A row tag's width beyond its words, and its half height. */
export const ROW_EXTRA_PX = PAD_L + DISC_PX + DISC_GAP + PAD_R;
const ROW_HH = DISC_PX / 2 + 3;

/** The gap kept between two tags (px), and between a tag's pointer and the medallion under it. */
const GAP_PX = 6;
const LIFT_PX = 8;
/** Round 11 (clear3): a row of tags under the HUD's words steps down clear of them by up to this (px), its lift and a
 *  little of its pointer, so a tag never stands on its medallion's face. Hushed under a combo's line, the second gate's
 *  tags read to the second reading as a trace. */
export const DROP_PX = LIFT_PX + 4;

type Box = { x0: number; y0: number; x1: number; y1: number; k?: string };

/** Round 11 (clear3): how far a row of tags whose pointers' tips stand at `y` steps down to clear the HUD's boxes, each
 *  tag `ws[i]` wide and `hs[i]` tall (its words) at `xs[i]`: 0 when none is under one, null when DROP_PX will not
 *  clear them all (the row stays and is hushed). */
export function dropClear(xs: readonly number[], ws: readonly number[], hs: readonly number[], y: number, occ?: ReadonlyArray<Box>): number | null {
  if (!occ) return 0;
  const meets = (yy: number): number => {
    let need = 0;
    for (let i = 0; i < xs.length; i++) {
      if (ws[i] <= 0) continue;
      const x0 = xs[i] - ws[i] / 2;
      const x1 = xs[i] + ws[i] / 2;
      const top = yy - 5 - hs[i] - 6;
      for (const o of occ) if (o.x0 < x1 && o.x1 > x0 && o.y0 < yy && o.y1 > top) need = Math.max(need, o.y1 - top);
    }
    return need;
  };
  const need = meets(y);
  if (need <= 0) return 0;
  if (need > DROP_PX || meets(y + need) > 0) return null;
  return need;
}

/** Round 12 (q1): whether a row of tags (as dropClear's) moved `dx` along its line meets one of the HUD's boxes. */
export function rowHits(xs: readonly number[], ws: readonly number[], hs: readonly number[], y: number, occ: ReadonlyArray<Box> | undefined, dx = 0): boolean {
  if (!occ) return false;
  for (let i = 0; i < xs.length; i++) if (tagHits(xs[i] + dx, ws[i], hs[i], y, occ)) return true;
  return false;
}

/** Round 12 (q2, the critics' second recheck t2): whether one tag (as dropClear's), its middle at `x` and its pointer's
 *  tip at `y`, meets one of the HUD's boxes (round 12, q3: of kind `k` only, if given: rects.ts CHIP_BOX). */
export function tagHits(x: number, w: number, hh: number, y: number, occ: ReadonlyArray<Box> | undefined, k?: string): boolean {
  if (!occ || w <= 0) return false;
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const top = y - 5 - hh - 6;
  for (const o of occ) if ((k === undefined || o.k === k) && o.x0 < x1 && o.x1 > x0 && o.y0 < y && o.y1 > top) return true;
  return false;
}

/** Round 12 (q3): the row's hush where it meets the combo chip's box (rects.ts CHIP_BOX) and neither step clears it: the
 *  callout line and the chip. Any other box met keeps the tag a trace, HUSHED_A, and the hush the line alone. */
export const ROW_HUSH_CHIP = 'line|chip';

/** Round 12 (q1): a row that neither the step down nor the move aside clears of a HUD box is drawn at this alpha, a trace
 *  under the box's words, never over them at full strength. */
export const HUSHED_A = 0.35;

/** Round 12 (q1, Q6): the farthest a row moves aside along its line to clear a HUD box the step down will not (px).
 *  (120, not 96: on touch at 800x450 the same gate's row needed 99 px, run 3's second gate in the final count.) */
export const SIDE_PX = 120;

/** Round 12 (q1, Q6): how far a row of tags (as dropClear's) moves along its line to clear the HUD's boxes when the step
 *  down will not: the least move, left or right, that clears every box and keeps the row `margin` inside the screen's
 *  `w`, at most SIDE_PX; 0 when none does (the row stays where it is). Never hushed, the row stood over the edge of the
 *  avalanche's unit in a chase (Q6's count, run 3's second gate). */
export function sideClear(xs: readonly number[], ws: readonly number[], hs: readonly number[], y: number, occ: ReadonlyArray<Box> | undefined, w: number, margin = 8): number {
  if (!occ || xs.length === 0) return 0;
  const hits = (dx: number): boolean => rowHits(xs, ws, hs, y, occ, dx);
  if (!hits(0)) return 0;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < xs.length; i++) {
    if (ws[i] <= 0) continue;
    lo = Math.min(lo, xs[i] - ws[i] / 2);
    hi = Math.max(hi, xs[i] + ws[i] / 2);
  }
  const cands: number[] = [];
  for (let i = 0; i < xs.length; i++) {
    if (ws[i] <= 0) continue;
    for (const o of occ) {
      cands.push(o.x0 - GAP_PX - (xs[i] + ws[i] / 2));
      cands.push(o.x1 + GAP_PX - (xs[i] - ws[i] / 2));
    }
  }
  cands.sort((a, b) => Math.abs(a) - Math.abs(b));
  for (const dx of cands) {
    if (dx === 0 || Math.abs(dx) > SIDE_PX || lo + dx < margin || hi + dx > w - margin) continue;
    if (!hits(dx)) return dx;
  }
  return 0;
}

const v = new Vector3();
const FAM: Record<string, RGB> = { speed: rgb(FAMILY_HEX.speed), style: rgb(FAMILY_HEX.style), survival: rgb(FAMILY_HEX.survival) };

// (partTags' scratch, kept between frames: each tag's offset from its block's first, and each block's first and last tag
// and where it stands. Round 12, q1: the critics' recheck n15, the row built its blocks anew each frame.)
const OFF: number[] = [];
const BI: number[] = [];
const BJ: number[] = [];
const BAT: number[] = [];

/** Where each of a row of tags stands: the arches' x (in order), each tag's width, parted so no two are closer than `gap`.
 *  Tags that would overlap stand as one block centred where their arches are (the least move for each), and blocks that
 *  then meet join, so the row keeps the arches' order and never overlaps. Written into `out` (a frame's row passes its
 *  own, so nothing is built a frame). */
export function partTags(xs: readonly number[], ws: readonly number[], gap = GAP_PX, out: number[] = []): number[] {
  let nb = 0;
  for (let k = 0; k < xs.length; k++) {
    // A block of one: the tag, at its arch.
    OFF[k] = 0;
    BI[nb] = k;
    BJ[nb] = k;
    BAT[nb] = xs[k];
    nb++;
    while (nb >= 2) {
      const a = nb - 2;
      const b = nb - 1;
      const aEnd = BAT[a] + OFF[BJ[a]];
      const need = (ws[BJ[a]] + ws[BI[b]]) / 2 + gap;
      if (BAT[b] - aEnd >= need) break;
      // Join: b's tags follow a's at their spacing; the block stands where its tags' arches are, on average.
      const base = OFF[BJ[a]] + need;
      for (let t = BI[b]; t <= BJ[b]; t++) OFF[t] = base + OFF[t];
      BJ[a] = BJ[b];
      let sum = 0;
      for (let t = BI[a]; t <= BJ[a]; t++) sum += xs[t] - OFF[t];
      BAT[a] = sum / (BJ[a] - BI[a] + 1);
      nb--;
    }
  }
  out.length = 0;
  for (let q = 0; q < nb; q++) for (let t = BI[q]; t <= BJ[q]; t++) out.push(BAT[q] + OFF[t]);
  return out;
}

/** Round 12 (q2): a line of the row above the one under it (a tag's height and the gap), and the row's margin inside the
 *  screen's edges (px). */
const LINE_PX = ROW_HH * 2 + GAP_PX;
const EDGE_PX = 8;

/** Round 12 (q2, the critics' second recheck t2): the highest a row of `lines` lines may stand, as the pointer's tip of
 *  its lowest line (px from the screen's top): its top line's tags `EDGE_PX` inside the top edge. On an upright phone
 *  the stair's upper line rose off the screen's top about 10 m before the arches. */
export function rowFloor(lines: number): number {
  return EDGE_PX + 5 + ROW_HH * 2 + Math.max(0, lines - 1) * LINE_PX;
}
const LX: number[] = [];
const LW: number[] = [];
const LK: number[] = [];
const LP: number[] = [];

/**
 * Round 12 (q5, qa's first fault): a landscape row on one line kept inside the screen's edges tag by tag, in place.
 * `p` the parted line (partTags, in the arches' order), `arch` each tag's arch, `ws` each tag's width. Each tag stands
 * at least `margin` inside an edge while its arch's middle stands on the screen; once that has gone past the edge the
 * tag follows it out at twice its pace, gone whole when it stands half of the tag's width and the margin past the edge,
 * and from there the tag stands where partTags put it. (`out`, 0 to 1: how far a tag may follow its arch out. Far from
 * the gate it may not, so a row that rises with its arches past an edge, the camera swung by a jump, stands every tag
 * whole at that edge; near the gate it ramps to 1 as the arches spread past the edges, KEEP_OUT_FROM_M. The blind critic
 * of q5: at 800x450 Frostfang's row rose with two arches past the left edge, and its left tag followed them out.)
 * A tag moved in pushes the next along only as far as the gap
 * between them asks, so no tag stands off its arch more than the edge makes it, and every move grows and shrinks with
 * the arches, never a jump. At 907x510 a first gate's arches stood left of the middle as the row rose (the camera swung
 * by a jump at the start), and the row, one block centred on them, stood its left tag off the screen whole or in part.
 * The tags side by side fit the screen (fitRow's lines), so both edges hold together.
 */
export function keepTags(p: number[], arch: readonly number[], ws: readonly number[], w: number, gap = GAP_PX, margin = EDGE_PX, out = 1): void {
  const n = p.length;
  for (let k = 0; k < n; k++) {
    let lo = margin + ws[k] / 2 + 2 * out * Math.min(0, arch[k]);
    if (k > 0) lo = Math.max(lo, p[k - 1] + (ws[k - 1] + ws[k]) / 2 + gap);
    if (p[k] < lo) p[k] = lo;
  }
  for (let k = n - 1; k >= 0; k--) {
    let hi = w - margin - ws[k] / 2 + 2 * out * Math.max(0, arch[k] - w);
    if (k < n - 1) hi = Math.min(hi, p[k + 1] - (ws[k] + ws[k + 1]) / 2 - gap);
    if (p[k] > hi) p[k] = hi;
  }
}

/**
 * Round 12 (q2): the row fitted to the screen's width `w`. A row whose tags side by side are wider than the screen (an
 * upright phone: three tags of about 170 px on 390) stands on as few lines as fit: every other tag a line up (the outer
 * two under, the middle over, its pointer between them), one a line on the narrowest. Each line is parted as one row
 * (partTags). On more than one line, or on an upright screen (`keepIn`), each line is then moved along as far as it
 * needs to stand `margin` inside the edges, or as far as the other side lets it (no farther: a line wider than the
 * screen stays where it is), a move that grows and shrinks with the arches, never a jump. Writes each tag's x into
 * `out` and its line (0 under) into `up`; returns the lines. The lines a row takes hang on its words and the screen's
 * width alone, so a row keeps them from its first frame to its last.
 *
 * Round 12 (q4, m1b's sixth finding): one tag a line (a stair) stands the leftmost arch's tag on top, so the row reads
 * down as the arches stand across, and the stair falls the way they do. It stood the right arch's on top, and read
 * from the top the row came in reverse (a 390 px phone on Lanternfall; reader 10 of Q6a read it right only by colour and
 * glyph).
 *
 * Round 12 (q5, qa's first fault): a landscape screen's row on one line is kept inside the edges tag by tag (keepTags):
 * at 907x510 it stood at its arches (partTags) whatever the edges, and lost its left tag where a first gate's arches
 * stood left of the middle. Its arches' spread past the edges near the gate takes each tag out with its arch.
 */
export function fitRow(xs: readonly number[], ws: readonly number[], w: number, out: number[], up: number[], keepIn = false, gap = GAP_PX, margin = EDGE_PX, follow = 1): number {
  const n = xs.length;
  out.length = up.length = 0;
  const room = w - 2 * margin;
  let lines = 1;
  for (; lines < n; lines++) {
    let fits = true;
    for (let j = 0; j < lines && fits; j++) {
      let sum = 0;
      let c = 0;
      for (let k = j; k < n; k += lines) {
        if (ws[k] <= 0) continue;
        sum += ws[k];
        c++;
      }
      if (sum + gap * Math.max(0, c - 1) > room) fits = false;
    }
    if (fits) break;
  }
  for (let k = 0; k < n; k++) {
    out.push(xs[k]);
    up.push(lines === n ? n - 1 - k : k % lines);
  }
  for (let j = 0; j < lines; j++) {
    LX.length = LW.length = LK.length = 0;
    for (let k = j; k < n; k += lines) {
      LX.push(xs[k]);
      LW.push(ws[k]);
      LK.push(k);
    }
    const p = partTags(LX, LW, gap, LP);
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < p.length; i++) {
      if (LW[i] <= 0) continue;
      lo = Math.min(lo, p[i] - LW[i] / 2);
      hi = Math.max(hi, p[i] + LW[i] / 2);
    }
    let dx = 0;
    if ((keepIn || lines > 1) && lo !== Infinity) dx = Math.min(Math.max(0, margin - lo), Math.max(0, w - margin - hi)) - Math.min(Math.max(0, hi - (w - margin)), Math.max(0, lo - margin));
    // (Round 12, q5: a landscape row on one line, tag by tag.)
    else if (lo !== Infinity) keepTags(p, LX, LW, w, gap, margin, follow);
    for (let i = 0; i < p.length; i++) out[LK[i]] = p[i] + dx;
  }
  return lines;
}

/** A pointer's half width (the diamond under a tag). */
const POINT_PX = 5;

/**
 * Round 12 (q2, decision 6 at the critics' recheck): where each tag's pointer stands, as an offset from its tag's middle
 * (`at`, its line `up`, `ws` wide), or null for none. Slid toward its arch (`arch`), as far as the tag's straight
 * lower edge goes: a parted tag's pointer stood at its middle, about 45 px off its arch on a phone's lower line (the
 * blind critic's one finding on the new row). None where its tip would stand on a tag of the line under it: a stair's
 * upper tags stood their pointers on the tags below, and a middle tag over two of unequal widths does (c3, c4); its
 * colour and glyph match its arch. Its tip is what lands: the 6 px gap between two lower tags takes it.
 */
export function pointers(arch: readonly number[], at: readonly number[], ws: readonly number[], up: readonly number[], out: Array<number | null>): Array<number | null> {
  out.length = 0;
  for (let k = 0; k < at.length; k++) {
    const lim = Math.max(0, ws[k] / 2 - ROW_HH - POINT_PX);
    const p = Math.max(-lim, Math.min(lim, arch[k] - at[k]));
    let hit = false;
    for (let j = 0; j < at.length && !hit && up[k] > 0; j++) if (up[j] === up[k] - 1 && ws[j] > 0 && Math.abs(at[k] + p - at[j]) < ws[j] / 2) hit = true;
    out.push(hit ? null : p);
  }
  return out;
}

export class ArchTags {
  private readonly xs: number[] = [];
  /** Round 12 (q1): the row's parted x this frame (partTags' out). */
  private readonly placed: number[] = [];
  /** Round 12 (q2): each parted tag's line, 0 under (fitRow). */
  private readonly up: number[] = [];
  /** Round 12 (q2): each tag's pointer, from its middle, or none (pointers). */
  private readonly pts: Array<number | null> = [];
  private readonly at: number[] = [];
  private readonly ys: number[] = [];
  private readonly ws: number[] = [];
  private readonly runs: Array<Run | null> = [];
  private readonly cols: RGB[] = [];
  /** Round 11 (clear3): where last frame's tags stood (CSS px), and the HUD's boxes with them (join). */
  private readonly rects: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
  private nRects = 0;
  private readonly joined: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];

  /** The HUD's boxes and last frame's arch tags as one list, for the riders' tags to stay off (ghosts.ts places them
   *  before these are drawn, so the frame before's stand in): a rider's tag never covers an arch's. */
  join(occluders?: ReadonlyArray<{ x0: number; y0: number; x1: number; y1: number }>): ReadonlyArray<{ x0: number; y0: number; x1: number; y1: number }> | undefined {
    if (this.nRects === 0) return occluders;
    const out = this.joined;
    out.length = 0;
    if (occluders) for (const o of occluders) out.push(o);
    for (let i = 0; i < this.nRects; i++) out.push(this.rects[i]);
    return out;
  }

  /** Round 12 (q2, e3): the coast's table over the reach of the gate it was read for (moments.ts coastTable), read once a
   *  gate (about a third of a millisecond), and the seconds from the rider to that gate each frame from it. */
  private coast: CoastTable | null = null;
  /** Round 12 (q2, e3): the gate whose row has come (the run's own gate object: a new run's gates are new). */
  private dueGate: CharmGate | null = null;
  /** Round 12 (q5, qa's second fault): the gate whose row's reserve is on. It holds while the reckoning would ask for it
   *  within a second (voice.ts rowReserveOn): a draft's pull reckoned in and then out again no longer opens a gap a race's
   *  pill comes up in, its 1.5 s then holding the row (Gablefall, a first visit's run 3: the reserve on at 0.53 s on a
   *  draft, off at 0.73 as it ended, the pill up at 0.93, the row due at 2.02 and up at 2.62). A fall lets it go, with no
   *  reserve while the rider is down (the critic's M1: held to the due, a fall in the window held it through the fall and
   *  the get-up, seconds of race words, relabels and a pill's change of rider let go or refused; and n1), and so does a
   *  frame with no tags (clear: a crash's results, so a revive asks afresh). */
  private reserveGate: CharmGate | null = null;
  private coastCourse: Course | null = null;
  private coastTo(course: Course, gz: number, riderZ: number, dz: number, speed: number): number {
    if (dz > COAST_REACH_M || dz <= 0) return Infinity;
    let t = this.coast;
    if (t === null || t.z1 !== gz || this.coastCourse !== course) {
      t = this.coast = coastTable(course, gz - COAST_REACH_M, gz, true);
      this.coastCourse = course;
    }
    return coastFrom(t, riderZ, gz, speed);
  }

  /** No tags this frame (not a run, a first run, labels off): none kept for join. */
  clear(): void {
    this.nRects = 0;
    this.reserveGate = null;
  }

  /** Round 12 (q1): each arch's charm (its glyph) and family, in the arches' order, for this frame's row. */
  private readonly ids: number[] = [];
  private readonly fams: string[] = [];
  /** Round 12 (q1): the row's ask of the Voice and its words, kept while its charms are the same (no object a frame);
   *  and the row in the arches' screen order, its widths and heights. */
  private readonly rowAsk: Ask = { id: 'row', place: 'low', rank: RANK.row, words: '', hush: 'line' };
  /** Round 12 (q3): the gate whose row met a HUD box neither step clears: until it goes, the row hushes the combo's chip
   *  as well as the line (ROW_HUSH_CHIP), and the chip yields (hud.ts). */
  private blockGate: CharmGate | null = null;
  private rowSig = -1;
  private readonly order: number[] = [];
  private readonly ox: number[] = [];
  private readonly ow: number[] = [];
  private readonly oh: number[] = [];
  private readonly byX = (p: number, q: number): number => this.xs[p] - this.xs[q];

  /** This frame's tags into the labels' batch (after GhostVisuals.update began it, before it draws). `speed`: the sled's
   *  (m/s), for the row's three seconds (round 12; the speed it will have, rowSpeed). `down`: the rider is falling, lying
   *  in the snow, getting up or crashed (round 12, q5: no reserve then; required, so every call says it, world.ts). */
  draw(b: LabelBatch, cam: PerspectiveCamera, w: number, h: number, gates: readonly CharmGate[] | null, riderZ: number, course: Course, occluders: ReadonlyArray<{ x0: number; y0: number; x1: number; y1: number }> | undefined, speed: number, down: boolean): void {
    this.nRects = 0;
    if (!gates || !b.ready) return;
    const tanV = Math.tan((cam.fov * Math.PI) / 360);
    // (Round 12, q1: from three seconds out at the sled's speed, never under 36 m.)
    for (const g of gates) {
      if (g.lane >= 0) continue;
      const dz = g.z - riderZ;
      // (Round 12, q2, the critics' second recheck e3: and by the time the course gives the sled to the gate, tucked, with the
      // Voice's settle on top (voice.ts rowDue): a sled still gathering speed met its row 2.2 s out.)
      const secs = this.coastTo(course, g.z, riderZ, dz, speed);
      // (Once due it stays due to its gate: a sled slower than the coast's reckoning does not take its row away again.)
      const due = g === this.dueGate || rowDue(dz, speed, secs);
      if (due) this.dueGate = g;
      // (The 1.5 s before the row: the Voice lets nothing new under it come, so the row is the one new thing. Once on for a
      // gate, it holds while its reckoning would ask for it within a second, q5. Down (falling, lying in the snow, getting
      // up, crashed) it is off and holds nothing: the coast reckons a sled at 8 m/s at least (moments.ts coastFrom), so from
      // a standstill it reads the reserve due from about 66 m out on Gablefall's first gate, and asked afresh while down it
      // stayed on while the rider lay (the critic's n1); the get-up and a revive ask again as the reckoning does.)
      if (!due) {
        if (!down && rowReserveOn(g === this.reserveGate, dz, speed, secs)) {
          this.reserveGate = g;
          voice.reserve(RANK.row);
        } else if (g === this.reserveGate) this.reserveGate = null;
      }
      if (!due || dz < GONE_M) continue;
      // (Whole from its first frame; out over the last metres before the arch.)
      const a = Math.min(1, (dz - GONE_M) / (OUT_M - GONE_M));
      if (a <= 0.01) continue;
      this.xs.length = this.ys.length = this.ws.length = this.runs.length = this.cols.length = this.ids.length = this.fams.length = 0;
      for (let lane = 0; lane < 3; lane++) {
        const id = g.offers[lane];
        if (id < 0) continue;
        const key = CHARMS[id]?.key;
        const text = key ? charmWords(key, 'gist') : '';
        if (!text) continue;
        const fam = archFamily(g.offers, lane);
        const x = laneX(g.x, lane);
        const top = course.ground(x, g.z) + ARCH_TOP_M[fam === 'speed' ? 0 : fam === 'style' ? 1 : 2];
        // Over the medallion: its half size at this distance, as the gate's shader sizes it.
        const dist = v.set(x, top, -g.z).distanceTo(cam.position);
        const px = (2 * dist * tanV) / h;
        const half = MEDAL.half * Math.min(MEDAL.cap, Math.max(1, ((MEDAL.floorPx / 2) * px) / MEDAL.half));
        v.set(x, top + 0.35 + 2 * half, -g.z).project(cam);
        if (v.z > 1 || v.z < -1) continue;
        const sx = (v.x * 0.5 + 0.5) * w;
        const run = b.run(text, 'row');
        this.xs.push(sx);
        this.ys.push((-v.y * 0.5 + 0.5) * h - LIFT_PX);
        this.runs.push(run);
        this.ws.push(run ? run.w + ROW_EXTRA_PX : 0);
        this.cols.push(FAM[fam]);
        this.ids.push(id);
        this.fams.push(fam);
      }
      if (this.xs.length === 0) continue;
      // (Round 12, q1: the row is one thing in the low place, the callout line kept empty while it stands. It stands
      // from the Voice's settle after it is asked: the frame after its three seconds begin. Its words are built only when
      // its charms change.)
      let sig = 0;
      for (const id of this.ids) sig = sig * 256 + id + 1;
      if (sig !== this.rowSig) {
        this.rowSig = sig;
        let words = '';
        for (const id of this.ids) words += (words ? ' / ' : '') + charmWords(CHARMS[id]?.key ?? '', 'gist');
        this.rowAsk.words = words;
      }
      // (Round 12, q3: m1's 320x568 Lanternfall row stood a tag under the chip's "+6,335" from its rise to 1.6 s out, a
      // trace, and the gate did not read: where the row meets the chip's box and cannot clear it, the chip gives way, rank
      // 88 over 50.)
      this.rowAsk.hush = this.blockGate === g ? ROW_HUSH_CHIP : 'line';
      if (!voice.state(this.rowAsk)) {
        // (Round 12, q5: asked and not yet up, it keeps its reserve: in the frames it waits for its settle, or for a
        // thing in its place to have stood its turn, nothing new under it comes up first and holds it 1.5 s.)
        voice.reserve(RANK.row);
        continue;
      }
      // (In the arches' order as the player sees them, so a parted row never swaps two.)
      const order = this.order;
      const ox = this.ox;
      const ow = this.ow;
      const oh = this.oh;
      order.length = ox.length = ow.length = oh.length = 0;
      for (let i = 0; i < this.xs.length; i++) order.push(i);
      order.sort(this.byX);
      let top = Infinity;
      for (const i of order) {
        ox.push(this.xs[i]);
        ow.push(this.ws[i]);
        // One row: the highest anchor, so a parted tag never sits on a neighbour's medallion.
        top = Math.min(top, this.ys[i]);
      }
      // (Round 12, q2: on a screen narrower than the row, on two lines, inside the edges: an upright phone's ran off both.)
      const placed = this.placed;
      const up = this.up;
      const lines = fitRow(ox, ow, w, placed, up, w < h, GAP_PX, EDGE_PX, Math.min(1, Math.max(0, (KEEP_OUT_FROM_M - dz) / KEEP_OUT_RAMP_M)));
      // (A tag a line up stands as tall as its line and the one under it, for the HUD's boxes.)
      for (let k = 0; k < order.length; k++) oh.push(ROW_HH * 2 - 6 + up[k] * LINE_PX);
      // (Round 12, q2, the critics' second recheck t2: every line inside the screen's top edge until the row goes.)
      const floor = Math.max(top, rowFloor(lines));
      // (Round 11, clear3: a row under the HUD's words steps down clear of them when a few pixels will do.)
      const drop = dropClear(placed, ow, oh, floor, occluders);
      const y = floor + (drop ?? 0);
      // (Round 12, q1, Q6: where the step down will not clear a HUD box, the avalanche's unit in a chase, the row moves
      // aside along its line when a little will do.)
      const dx = drop === null ? sideClear(placed, ow, oh, floor, occluders, w) : 0;
      const at = this.at;
      at.length = 0;
      for (let k = 0; k < order.length; k++) at.push(placed[k] + dx);
      const pts = pointers(ox, at, ow, up, this.pts);
      for (let k = 0; k < order.length; k++) {
        const i = order[k];
        const run = this.runs[i];
        const x = at[k];
        const yk = y - up[k] * LINE_PX;
        // (Round 12, q1: the Voice keeps the callout line empty while the row stands. Where neither step clears a HUD box
        // the row is a trace under it, HUSHED_A, and keeps nothing off. Round 12, q2, the second recheck's t2: the tag
        // under the box, not the whole row: on an upright phone the stair's middle tag stood clear between the corners.)
        const hit = drop === null && tagHits(x, ow[k], ROW_HH * 2 - 6, yk, occluders);
        // (Round 12, q3: only the chip's own box gives the chip's hush. Set on any box, it took a live chip on a desk and at
        // 390 for a corner, the avalanche's unit or a save's line met, the critic's q2.)
        if (hit && tagHits(x, ow[k], ROW_HH * 2 - 6, yk, occluders, CHIP_BOX)) this.blockGate = g;
        const ra = hit ? Math.min(a, HUSHED_A) : a;
        this.tag(b, x, yk, run, this.cols[i], ra, this.ids[i], this.fams[i], pts[k]);
        if (run && ra >= KEEP_A) this.keep(x - this.ws[i] / 2, yk - 5 - ROW_HH * 2, x + this.ws[i] / 2, yk);
      }
    }
  }

  private keep(x0: number, y0: number, x1: number, y1: number): void {
    const r = (this.rects[this.nRects] ??= { x0: 0, y0: 0, x1: 0, y1: 0 });
    r.x0 = x0;
    r.y0 = y0;
    r.x1 = x1;
    r.y1 = y1;
    this.nRects++;
  }

  /** One tag, its middle's foot at (x, y), its pointer `pt` from its middle (none for null): an ink pill ringed in its family's colour, with its pointer; the charm's
   *  glyph in ink on a disc of that colour, shaped as its family's arch is; the gist in off-white. (Round 12, q1: the
   *  sketch's look. The glyph is ink on the colour, not the sketch's white: white on the azure and the leaf read under
   *  3 to 1, ink over 6.) */
  private tag(b: LabelBatch, x: number, y: number, run: Run | null, col: RGB, a: number, id: number, fam: string, pt: number | null): void {
    if (!run) return;
    const hw = (run.w + ROW_EXTRA_PX) / 2;
    const hh = ROW_HH;
    b.at(x, y - 5 - hh, 1, a);
    b.shadow(0, 2, hw, hh, hh, INK, 0.4, 7);
    b.box(0, 0, hw, hh, hh, INK, 0.92, col, 1, 2);
    if (pt !== null) b.diamond(pt, hh - 0.5, POINT_PX, col, 1);
    const cx = -hw + PAD_L + DISC_PX / 2;
    const r = DISC_PX / 2;
    // (The family's shape: speed pointed at its top left, style round, survival square.)
    b.box(cx, 0, r, r, fam === 'survival' ? 6 : r, col, 1);
    if (fam === 'speed') b.box(cx - r / 2, -r / 2, r / 2, r / 2, 2, col, 1);
    const gl = b.paint(`charm:${id}`, GLYPH_PX, (g, s) => drawGlyph(g, id, s));
    if (gl) b.sprite(gl, cx - GLYPH_PX / 2, -GLYPH_PX / 2, INK, 1);
    b.sprite(run, cx + r + DISC_GAP, -run.h / 2, PAPER, 1);
  }
}
