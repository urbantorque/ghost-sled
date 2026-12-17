// Round 12, q4 (item 8, m2b's two send mends): the draw reads what it read before. A census page (scripts/r12/m2b-sends.js)
// with two pieces of code: `init`, before the game's own, wraps the GL context's bufferData so each array three makes a
// buffer for is known by its buffer; `setup`, once the run is up, marks each drawn particle layer and moment-kit mesh
// (onBeforeRender) and, after each frame's last render call (a microtask after the frame's callback), reads back from
// the GPU the first n items of each of their buffers (n: what the draw reads, the layer's draw range, the mesh's
// instance count) and compares them with the arrays. A send too short would leave the GPU holding an older item the
// draw reads. Every 600 frames the totals go to the console as a warning ("q4gpu {...}"), which the page's result keeps.
// The release builds are served as /a/ (the base) and /b/ (this branch).
//   node scripts/r12/q4-gpu.mjs <port> > pages.txt   (then: bash scripts/r12/f4-pages.sh pages.txt <out> <dist-a> <dist-b> <lane> <port>)
const port = process.argv[2] || '4956';
const U = `http://127.0.0.1:${port}/`;

const init = `(() => {
  const P = WebGL2RenderingContext.prototype;
  const bd = P.bufferData;
  const M = new WeakMap();
  window.__q4bufs = M;
  P.bufferData = function (t, a, ...rest) {
    if (a && ArrayBuffer.isView(a) && t === this.ARRAY_BUFFER) M.set(a, this.getParameter(this.ARRAY_BUFFER_BINDING));
    return bd.call(this, t, a, ...rest);
  };
})();`;

const setup = `
const r = w.renderer;
const gl = r.getContext();
const M = window.__q4bufs;
const st = { frames: 0, checked: 0, items: 0, bad: 0, nobuf: 0, first: '', glowEmpty: 0, kitDrew: 0 };
window.__q4gpu = st;
const drawn = new Set();
const mark = (o) => {
  if (!o || o.__q4) return;
  o.__q4 = true;
  const ob = o.onBeforeRender;
  o.onBeforeRender = function (...a) {
    drawn.add(o);
    return ob.apply(this, a);
  };
};
const cmp = (name, a, n) => {
  if (!a || !(n > 0)) return;
  const len = n * a.itemSize;
  const buf = M.get(a.array);
  if (!buf) {
    st.nobuf++;
    if (!st.first) st.first = 'no buffer: ' + name;
    return;
  }
  const out = new a.array.constructor(len);
  const prev = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.getBufferSubData(gl.ARRAY_BUFFER, 0, out, 0, len);
  gl.bindBuffer(gl.ARRAY_BUFFER, prev);
  st.checked++;
  st.items += n;
  for (let i = 0; i < len; i++) {
    const x = out[i];
    const y = a.array[i];
    if (x !== y && !(x !== x && y !== y)) {
      st.bad++;
      if (!st.first) st.first = name + ' item ' + Math.floor(i / a.itemSize) + ' of ' + n + ': ' + x + ' on the GPU, ' + y + ' in the array';
      break;
    }
  }
};
const check = () => {
  queued = false;
  st.frames++;
  const P = w.particles;
  for (const k of ['powder', 'glow']) {
    const L = P && P[k];
    if (!L) continue;
    const pts = L.points;
    mark(pts);
    const geo = pts.geometry;
    const n = geo.drawRange.count;
    if (k === 'glow' && n === 0) st.glowEmpty++;
    if (!drawn.has(pts)) continue;
    for (const an of Object.keys(geo.attributes)) cmp(k + '.' + an, geo.attributes[an], n);
  }
  const K = w.marquee && w.marquee.kit;
  if (K) {
    mark(K.glows);
    mark(K.decals);
    for (const p of K.pools) mark(p.mesh);
    if (drawn.has(K.glows) || drawn.has(K.decals)) st.kitDrew++;
    if (drawn.has(K.glows)) {
      const ng = K.gGeo.instanceCount;
      cmp('kit.gCenter', K.gCenter, ng);
      cmp('kit.gTint', K.gTint, ng);
      cmp('kit.gShape', K.gShape, ng);
    }
    if (drawn.has(K.decals)) {
      const nd = K.decals.count;
      cmp('kit.decals.instanceMatrix', K.decals.instanceMatrix, nd);
      cmp('kit.decals.instanceColor', K.decals.instanceColor, nd);
      cmp('kit.dKind', K.dKind, nd);
    }
    for (const p of K.pools) {
      if (!drawn.has(p.mesh)) continue;
      cmp('kit.pool.instanceMatrix', p.mesh.instanceMatrix, p.mesh.count);
      cmp('kit.pool.instanceColor', p.mesh.instanceColor, p.mesh.count);
    }
  }
  drawn.clear();
  if (st.frames % 600 === 0) console.warn('q4gpu ' + JSON.stringify(st));
};
let queued = false;
const orig = r.render.bind(r);
r.render = function (s, c) {
  orig(s, c);
  if (!queued) {
    queued = true;
    queueMicrotask(check);
  }
};
`;

const page = (name, side, m, extra) => {
  const cfg = { name, base: U, path: `${side}/`, m, mode: 'census', top: 20, init, setup, ...extra };
  return `${name} scripts/r12/m2b-sends.js ${JSON.stringify(cfg)}`;
};
const lines = [];
for (const side of ['a', 'b']) {
  lines.push(page(`gpu-${side}-m0-held`, side, 0, { held: true, holds: [600], seconds: 12 }));
  lines.push(page(`gpu-${side}-m0-ride`, side, 0, { from: 600, seconds: 25 }));
  lines.push(page(`gpu-${side}-m2-ride`, side, 2, { from: 600, seconds: 25 }));
}
process.stdout.write(lines.join('\n') + '\n');
