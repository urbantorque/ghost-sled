import { BufferAttribute } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ghostRiderGeometry, sledSeat } from '../../../src/render/meshes';
const t = (f: () => void) => { const a = performance.now(); f(); return performance.now() - a; };
for (const [sled, hat] of [[0, null], [3, null], [0, 'hood'], [0, null]] as const) {
  const seat = sledSeat(sled);
  let g: any; let m: any;
  const a = t(() => { g = ghostRiderGeometry(false, seat, hat as any); });
  const b = t(() => { const sw = g.getAttribute('aSway'); const part = new Float32Array(sw.count); for (let i = 0; i < sw.count; i++) part[i] = sw.getX(i); g.setAttribute('aPart', new BufferAttribute(part, 1)); g.deleteAttribute('color'); g.deleteAttribute('normal'); g.deleteAttribute('aSway'); m = mergeVertices(g, 0.02); m.computeVertexNormals(); });
  console.log(`sled ${sled} hat ${hat}: geometry ${a.toFixed(2)} ms, merge and normals ${b.toFixed(2)} ms, ${m.getAttribute('position').count} vertices`);
}
