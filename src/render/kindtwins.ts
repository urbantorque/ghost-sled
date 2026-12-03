import type { Material, Mesh, ShaderMaterial } from 'three';

// Round 11 (the perf2 lane, notes/r11-perf2.md 2b): one material drawn by two kinds of mesh wants a program for each
// kind (three tells an instanced draw from a plain one, one with an instance colour from one without, vertex alphas,
// skinning and batching apart), and three finds the material's program again at every draw that changes kind: its
// parameters and its program key, a string of a hundred parts, made afresh, a run's garbage and its time, every frame.
// Found on all eight mountains (the overlooks' rails and rocks, a prop's instanced and plain parts) and more on the Old
// Run and Gullhaven. The second kind is given a twin of the material: a shader material, whose state is its uniforms,
// which the twin shares, with its defines (the same shader, so the same picture and the same program text). Render
// only; nothing here touches the sim.

/** The uniforms three points at its light state for each draw (getProgram), which a twin must not share with its
 *  material: drawn under another light state (the reconstruction's after pass has none), it would leave the material's
 *  pointing at that state's, and the material's next draw read lights that are not there. */
const LIGHT_UNIFORMS = ['ambientLightColor', 'lightProbe', 'sunLights', 'sunLightShadows', 'directionalLights', 'directionalLightShadows', 'spotLights', 'spotLightShadows', 'rectAreaLights', 'ltc_1', 'ltc_2', 'pointLights', 'pointLightShadows', 'hemisphereLights', 'sunShadowMatrix', 'sunShadowCascade', 'directionalShadowMatrix', 'spotLightMatrix', 'spotLightMap', 'pointShadowMatrix', 'clippingPlanes'];

/** A twin's uniforms: the material's own uniform objects (so every value the game sets reaches both), but its own for
 *  the lights three wires (LIGHT_UNIFORMS). */
export function twinUniforms(src: ShaderMaterial['uniforms']): ShaderMaterial['uniforms'] {
  const u: ShaderMaterial['uniforms'] = { ...src };
  for (const k of LIGHT_UNIFORMS) if (k in src) u[k] = { value: src[k].value };
  return u;
}

/** What kind of mesh `o` draws `m` as, the way three tells programs apart (bits). */
export function kindOf(o: Mesh, m: Material): number {
  const i = o as Mesh & { isInstancedMesh?: boolean; instanceColor?: unknown; isSkinnedMesh?: boolean; isBatchedMesh?: boolean };
  const col = o.geometry?.attributes.color;
  return (i.isInstancedMesh ? 1 : 0) | (i.isInstancedMesh && i.instanceColor ? 2 : 0) | (m.vertexColors && col && col.itemSize === 4 ? 4 : 0) | (i.isSkinnedMesh ? 8 : 0) | (i.isBatchedMesh ? 16 : 0);
}

export class KindTwins {
  /** Each material's kind as first drawn. */
  private readonly first = new WeakMap<Material, number>();
  /** Each material's twins, by kind. */
  private readonly twins = new WeakMap<Material, Map<number, Material>>();
  /** Each twin's material, and that material's version when the twin last followed it. */
  private readonly base = new WeakMap<Material, { of: Material; version: number }>();
  /** Twins made (for play-tests). */
  made = 0;

  /** The material `o` should draw with in place of `m` (`m` itself unless `m` is drawn by another kind first), set on
   *  `o` when it changes. A twin follows its material's remakes (a version moved: the defines, which it shares, may
   *  have changed). */
  own(o: Mesh, m: Material): Material {
    const b = this.base.get(m);
    if (b) {
      if (b.version !== b.of.version) {
        b.version = b.of.version;
        m.needsUpdate = true;
      }
      return m;
    }
    const kind = kindOf(o, m);
    const first = this.first.get(m);
    if (first === undefined) {
      this.first.set(m, kind);
      return m;
    }
    if (first === kind || !(m as ShaderMaterial).isShaderMaterial) return m;
    let byKind = this.twins.get(m);
    if (!byKind) this.twins.set(m, (byKind = new Map()));
    let t = byKind.get(kind);
    if (!t) {
      t = m.clone();
      (t as ShaderMaterial).uniforms = twinUniforms((m as ShaderMaterial).uniforms);
      (t as ShaderMaterial).defines = (m as ShaderMaterial).defines;
      t.onBeforeCompile = m.onBeforeCompile;
      t.customProgramCacheKey = m.customProgramCacheKey;
      byKind.set(kind, t);
      this.base.set(t, { of: m, version: m.version });
      this.made++;
    }
    o.material = t;
    return t;
  }
}
