import { BufferAttribute, BufferGeometry, Mesh, OrthographicCamera, Scene, type ShaderMaterial, type WebGLRenderTarget, type WebGLRenderer } from 'three';

// One full-screen triangle for every pass of postfx/. Each pass is a ShaderMaterial drawn through it
// into its own target; nothing here clears or blends unless the material says so.

export const QUAD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Round 10 (the smooth lane): the passes' compiles still running (Quad.compile), which the world's warm waits on before
 *  it draws (world.ts warm). */
const pending = new Set<Promise<unknown>>();

/** Settles once every pass's compile begun so far has. */
export function passesReady(): Promise<unknown> {
  return Promise.allSettled([...pending]);
}

/** A pass's compile is still running. */
export function passesCompiling(): boolean {
  return pending.size > 0;
}

export class Quad {
  private mesh: Mesh;
  private scene = new Scene();
  private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(private renderer: WebGLRenderer) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.mesh = new Mesh(g);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  draw(mat: ShaderMaterial, target: WebGLRenderTarget | null): void {
    this.mesh.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.cam);
  }

  /** Compiles a pass's program now, so its first frame (a camera beat's first frame) does not stall. (Round 10: without
   *  waiting on the driver, as compileAsync; the world's warm waits for it, passesReady.) */
  compile(mat: ShaderMaterial, target: WebGLRenderTarget | null): void {
    const p = this.compileAsync(mat, target);
    pending.add(p);
    const gone = (): void => {
      pending.delete(p);
    };
    p.then(gone, gone);
  }

  /** As compile(), without waiting on the driver where the browser compiles in parallel: settles once the
   *  program is linked. */
  compileAsync(mat: ShaderMaterial, target: WebGLRenderTarget | null): Promise<unknown> {
    this.mesh.material = mat;
    const prev = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(target);
    const done = this.renderer.compileAsync(this.scene, this.cam);
    this.renderer.setRenderTarget(prev);
    return done;
  }
}
