import { Box3, BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three';
import { mergePiece } from './landmarkKit';

// Round 11 (the smooth3 lane): a set piece's merge a share at a time. A finish town is 10,606 parts and 442k corners, and
// its merge (landmarkKit.ts mergePiece: the cloth's weights given to the parts without, three's mergeGeometries, the
// bounding sphere) was one job of 24 to 36 ms, the one job of a piece's making that a frame or an idle period could not
// cut: a frame of 57 ms on the finish town's approach on Ultra (notes/r11-smooth3.md 1). Here the same work is done in
// slices of parts and of corners, the clock read between slices, and what comes out is mergePiece's geometry to the bit
// (tests/setpiecesteps.test.ts). A piece that is not plain (indexed parts, morph targets, interleaved attributes, parts
// that do not match) is merged at once by mergePiece, as before, with its errors.

/** Parts a slice (the scan, the weights, each attribute's copy). */
const PARTS_A_SLICE = 256;
/** Corners a slice (the bounding box, then the radius). */
const CORNERS_A_SLICE = 16384;

const enum Stage {
  Scan,
  Sway,
  Check,
  Alloc,
  Copy,
  Box,
  Radius,
  Done,
}

export class PieceMerge {
  private stage = Stage.Scan;
  private i = 0;
  private plain = true;
  private sway = false;
  private names: string[] = [];
  private a = 0;
  private off = 0;
  private attrs: BufferAttribute[] = [];
  private readonly box = new Box3();
  private readonly v = new Vector3();
  private readonly center = new Vector3();
  private maxSq = 0;
  private out: BufferGeometry | null = null;

  constructor(private readonly parts: BufferGeometry[]) {}

  /** Slices until performance.now() reaches `until` (one at least). The merged geometry once it is made, else null. */
  run(until: number): BufferGeometry | null {
    do this.slice();
    while (!this.out && performance.now() < until);
    return this.out;
  }

  private slice(): void {
    const parts = this.parts;
    switch (this.stage) {
      case Stage.Scan: {
        // (What mergePiece would merge as this does: no index, no morph targets, nothing interleaved.)
        const end = Math.min(parts.length, this.i + PARTS_A_SLICE);
        for (let k = this.i; k < end; k++) {
          const q = parts[k];
          if (q.index !== null) this.plain = false;
          const morph = q.morphAttributes as Record<string, unknown[]>;
          for (const n in morph) if (morph[n].length) this.plain = false;
          for (const n in q.attributes) if (!(q.attributes[n] instanceof BufferAttribute) || (q.attributes[n] as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute) this.plain = false;
          if (q.getAttribute('aSway')) this.sway = true;
        }
        this.i = end;
        if (end < parts.length) return;
        if (!this.plain || parts.length === 0) {
          this.out = mergePiece(parts);
          this.stage = Stage.Done;
          return;
        }
        this.next(Stage.Sway);
        return;
      }
      case Stage.Sway: {
        // (Cloth carries a weight per corner: whatever else is in the piece is held fast. mergePiece's own.)
        if (!this.sway) return this.next(Stage.Check);
        const end = Math.min(parts.length, this.i + PARTS_A_SLICE);
        for (let k = this.i; k < end; k++) {
          const q = parts[k];
          if (!q.getAttribute('aSway')) q.setAttribute('aSway', new BufferAttribute(new Float32Array(q.getAttribute('position').count), 1));
        }
        this.i = end;
        if (end === parts.length) this.next(Stage.Check);
        return;
      }
      case Stage.Check: {
        // (Every part has the first one's attributes, each of the same kind: else mergeGeometries refuses them, and so
        // does mergePiece, which is left to say so.)
        if (this.i === 0) {
          this.names = Object.keys(parts[0].attributes);
          if (!this.names.includes('position')) this.plain = false;
        }
        const names = this.names;
        const first = parts[0].attributes;
        const end = Math.min(parts.length, this.i + PARTS_A_SLICE);
        for (let k = this.i; k < end && this.plain; k++) {
          const at = parts[k].attributes;
          let n = 0;
          for (const name in at) {
            const x = at[name] as BufferAttribute;
            const f = first[name] as BufferAttribute | undefined;
            if (!f || x.array.constructor !== f.array.constructor || x.itemSize !== f.itemSize || x.normalized !== f.normalized || x.gpuType !== f.gpuType) this.plain = false;
            n++;
          }
          if (n !== names.length || parts[k].morphTargetsRelative !== parts[0].morphTargetsRelative) this.plain = false;
        }
        this.i = end;
        if (!this.plain) {
          this.out = mergePiece(parts);
          this.stage = Stage.Done;
          return;
        }
        if (end === parts.length) this.next(Stage.Alloc);
        return;
      }
      case Stage.Alloc: {
        // (One attribute's array a slice, as long as mergeAttributes makes it.)
        const name = this.names[this.a];
        const f = parts[0].attributes[name] as BufferAttribute;
        let len = 0;
        for (const q of parts) len += q.attributes[name].count * f.itemSize;
        const Typed = f.array.constructor as new (n: number) => BufferAttribute['array'];
        const attr = new BufferAttribute(new Typed(len), f.itemSize, f.normalized);
        if (f.gpuType !== undefined) attr.gpuType = f.gpuType;
        this.attrs.push(attr);
        if (++this.a === this.names.length) {
          this.a = 0;
          this.next(Stage.Copy);
        }
        return;
      }
      case Stage.Copy: {
        const name = this.names[this.a];
        const into = this.attrs[this.a].array;
        const end = Math.min(parts.length, this.i + PARTS_A_SLICE);
        for (let k = this.i; k < end; k++) {
          const x = parts[k].attributes[name] as BufferAttribute;
          into.set(x.array, this.off);
          this.off += x.count * x.itemSize;
        }
        this.i = end;
        if (end < parts.length) return;
        this.off = 0;
        if (++this.a < this.names.length) {
          this.i = 0;
          return;
        }
        this.box.makeEmpty();
        this.next(Stage.Box);
        return;
      }
      case Stage.Box: {
        // (BufferGeometry.computeBoundingSphere's own steps: the box of every corner, its centre, the farthest corner.)
        const pos = this.position();
        const end = Math.min(pos.count, this.i + CORNERS_A_SLICE);
        for (let k = this.i; k < end; k++) this.box.expandByPoint(this.v.fromBufferAttribute(pos, k));
        this.i = end;
        if (end < pos.count) return;
        this.box.getCenter(this.center);
        this.next(Stage.Radius);
        return;
      }
      case Stage.Radius: {
        const pos = this.position();
        const end = Math.min(pos.count, this.i + CORNERS_A_SLICE);
        for (let k = this.i; k < end; k++) this.maxSq = Math.max(this.maxSq, this.center.distanceToSquared(this.v.fromBufferAttribute(pos, k)));
        this.i = end;
        if (end < pos.count) return;
        const g = new BufferGeometry();
        this.names.forEach((name, k) => g.setAttribute(name, this.attrs[k]));
        g.boundingSphere = new Sphere(this.center.clone(), Math.sqrt(this.maxSq));
        if (isNaN(g.boundingSphere.radius)) console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.', g);
        for (const q of parts) q.dispose();
        this.attrs = [];
        this.out = g;
        this.stage = Stage.Done;
        return;
      }
      case Stage.Done:
        return;
    }
  }

  private next(s: Stage): void {
    this.stage = s;
    this.i = 0;
  }

  private position(): BufferAttribute {
    return this.attrs[this.names.indexOf('position')];
  }
}
