import { Vector3, type PerspectiveCamera } from 'three';
import { CHARMS, type CharmGate, charmFamily, laneX } from '../sim/charms';
import type { Course } from '../sim/course';
import { charmWords } from '../ui/deck/names';
import { FAMILY_HEX } from './charmglyphs';
import { INK, PAPER, rgb, type LabelBatch, type RGB, type Run } from './labels';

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

/** The arch and its medallion as the gates draw them (charmgates.ts ARCH_TOP, MEDAL_HALF, MEDAL_FLOOR_PX, MEDAL_CAP),
 *  kept here as numbers so this file stays in the first chunk without fetching the gates' (round 10, the load3 lane:
 *  world.ts reads charmgates.ts as a type only). tests/r11teach.test.ts holds them equal. */
export const ARCH_TOP_M = [3 + Math.sqrt(3) * 1.75, 3 + 1.75, 4.3] as const;
export const MEDAL = { half: 0.95, floorPx: 32, cap: 5 } as const;

/** Tags show from this far out (m), fully from FULL_M, and fade out from OUT_M to GONE_M before the arch. (Round 11,
 *  clear3: from 90 m, where 60 m gave a new player about a second and a half to read three tags at a run's pace.) */
export const TAG_FROM_M = 90;
const FULL_M = 80;
const OUT_M = 9;
const GONE_M = 3;
/** Round 11 (clear3): a tag at this alpha or more keeps the riders' tags off it (ArchTags.join). */
const KEEP_A = 0.3;
/** A tag under one of the HUD's boxes is drawn at this share of its alpha. */
const HUSHED = 0.15;

/** Whether a tag whose pointer's tip is at (x, y) meets any of the HUD's boxes (the occluders, CSS px). */
function under(x: number, y: number, w: number, run: Run | null, occ?: ReadonlyArray<{ x0: number; y0: number; x1: number; y1: number }>): boolean {
  if (!occ || !run) return false;
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const y1 = y;
  const y0 = y - 5 - run.h - 6;
  for (const o of occ) if (o.x0 < x1 && o.x1 > x0 && o.y0 < y1 && o.y1 > y0) return true;
  return false;
}

/** The gap kept between two tags (px), and between a tag's pointer and the medallion under it. */
const GAP_PX = 6;
const LIFT_PX = 8;
/** Round 11 (clear3): a row of tags under the HUD's words steps down clear of them by up to this (px), its lift and a
 *  little of its pointer, so a tag never stands on its medallion's face. Hushed under a combo's line, the second gate's
 *  tags read to the second reading as a trace. */
export const DROP_PX = LIFT_PX + 4;

type Box = { x0: number; y0: number; x1: number; y1: number };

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

const v = new Vector3();
const FAM: Record<string, RGB> = { speed: rgb(FAMILY_HEX.speed), style: rgb(FAMILY_HEX.style), survival: rgb(FAMILY_HEX.survival) };

/** Where each of a row of tags stands: the arches' x (in order), each tag's width, parted so no two are closer than `gap`.
 *  Tags that would overlap stand as one block centred where their arches are (the least move for each), and blocks that
 *  then meet join, so the row keeps the arches' order and never overlaps. */
export function partTags(xs: readonly number[], ws: readonly number[], gap = GAP_PX): number[] {
  // A block: its first and last tag, and each tag's offset from the block's first.
  const blocks: Array<{ i: number; j: number; offs: number[]; at: number }> = [];
  for (let k = 0; k < xs.length; k++) {
    blocks.push({ i: k, j: k, offs: [0], at: xs[k] });
    for (;;) {
      const n = blocks.length;
      if (n < 2) break;
      const a = blocks[n - 2];
      const b = blocks[n - 1];
      const aEnd = a.at + a.offs[a.offs.length - 1];
      const need = (ws[a.j] + ws[b.i]) / 2 + gap;
      if (b.at - aEnd >= need) break;
      // Join: b's tags follow a's at their spacing; the block stands where its tags' arches are, on average.
      const base = a.offs[a.offs.length - 1] + need;
      const offs = [...a.offs, ...b.offs.map((o) => base + o)];
      let sum = 0;
      for (let t = 0; t < offs.length; t++) sum += xs[a.i + t] - offs[t];
      blocks.splice(n - 2, 2, { i: a.i, j: b.j, offs, at: sum / offs.length });
    }
  }
  const out: number[] = [];
  for (const b of blocks) for (const o of b.offs) out.push(b.at + o);
  return out;
}

export class ArchTags {
  private readonly xs: number[] = [];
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

  /** No tags this frame (not a run, a first run, labels off): none kept for join. */
  clear(): void {
    this.nRects = 0;
  }

  /** This frame's tags into the labels' batch (after GhostVisuals.update began it, before it draws). */
  draw(b: LabelBatch, cam: PerspectiveCamera, w: number, h: number, gates: readonly CharmGate[] | null, riderZ: number, course: Course, occluders?: ReadonlyArray<{ x0: number; y0: number; x1: number; y1: number }>): void {
    this.nRects = 0;
    if (!gates || !b.ready) return;
    const tanV = Math.tan((cam.fov * Math.PI) / 360);
    for (const g of gates) {
      if (g.lane >= 0) continue;
      const dz = g.z - riderZ;
      if (dz > TAG_FROM_M || dz < GONE_M) continue;
      const a = Math.min(1, (TAG_FROM_M - dz) / (TAG_FROM_M - FULL_M), (dz - GONE_M) / (OUT_M - GONE_M));
      if (a <= 0.01) continue;
      this.xs.length = this.ys.length = this.ws.length = this.runs.length = this.cols.length = 0;
      for (let lane = 0; lane < 3; lane++) {
        const id = g.offers[lane];
        if (id < 0) continue;
        const key = CHARMS[id]?.key;
        const text = key ? charmWords(key, 'gist') : '';
        if (!text) continue;
        const fam = charmFamily(id);
        const x = laneX(g.x, lane);
        const top = course.ground(x, g.z) + ARCH_TOP_M[fam === 'speed' ? 0 : fam === 'style' ? 1 : 2];
        // Over the medallion: its half size at this distance, as the gate's shader sizes it.
        const dist = v.set(x, top, -g.z).distanceTo(cam.position);
        const px = (2 * dist * tanV) / h;
        const half = MEDAL.half * Math.min(MEDAL.cap, Math.max(1, ((MEDAL.floorPx / 2) * px) / MEDAL.half));
        v.set(x, top + 0.35 + 2 * half, -g.z).project(cam);
        if (v.z > 1 || v.z < -1) continue;
        const sx = (v.x * 0.5 + 0.5) * w;
        const run = b.run(text, 'name');
        this.xs.push(sx);
        this.ys.push((-v.y * 0.5 + 0.5) * h - LIFT_PX);
        this.runs.push(run);
        this.ws.push(run ? run.w + 18 : 0);
        this.cols.push(FAM[fam]);
      }
      if (this.xs.length === 0) continue;
      // (In the arches' order as the player sees them, so a parted row never swaps two.)
      const order = this.xs.map((_, i) => i).sort((p, q) => this.xs[p] - this.xs[q]);
      const placed = partTags(
        order.map((i) => this.xs[i]),
        order.map((i) => this.ws[i]),
      );
      // One row: the highest anchor, so a parted tag never sits on a neighbour's medallion.
      const top = Math.min(...this.ys);
      // (Round 11, clear3: a row under the HUD's words steps down clear of them when a few pixels will do.)
      const drop = dropClear(
        placed,
        order.map((i) => this.ws[i]),
        order.map((i) => this.runs[i]?.h ?? 0),
        top,
        occluders,
      );
      const y = top + (drop ?? 0);
      // (A tag the HUD stands over, a callout line or a card, steps back to a trace, as a rider's tag gives way: the words
      // over it read first.)
      order.forEach((i, k) => {
        const run = this.runs[i];
        this.tag(b, placed[k], y, run, this.cols[i], under(placed[k], y, this.ws[i], run, occluders) ? a * HUSHED : a);
        if (run && a >= KEEP_A) this.keep(placed[k] - this.ws[i] / 2, y - 5 - run.h - 6, placed[k] + this.ws[i] / 2, y);
      });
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

  /** One tag, its pointer's tip at (x, y): an ink pill, its family's hairline and pointer, the gist in off-white. */
  private tag(b: LabelBatch, x: number, y: number, run: Run | null, col: RGB, a: number): void {
    if (!run) return;
    const hw = run.w / 2 + 9;
    const hh = run.h / 2 + 3;
    b.at(x, y - 5 - hh, 1, a);
    b.shadow(0, 2, hw, hh, hh, INK, 0.35, 6);
    b.box(0, 0, hw, hh, hh, INK, 0.9, col, 1, 1.5);
    b.diamond(0, hh - 0.5, 4.5, col, 1);
    b.sprite(run, -run.w / 2, -run.h / 2, PAPER, 1);
  }
}
