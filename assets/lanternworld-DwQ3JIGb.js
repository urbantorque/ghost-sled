import{t as e}from"./defineProperty-BbfpZ9Tg.js";import{D as t,d as n,w as r}from"./course-DbLU63PP.js";import{Bn as i,H as a,U as o,V as s,a as c,at as l,bn as u,bt as d,d as f,it as p,k as m,o as h,p as g,pt as _,xt as v,y,yt as b}from"./three.core-DIgiH0b1.js";import{B as x,Cn as S,Dn as C,F as w,I as ee,In as te,It as T,L as ne,M as E,N as D,P as re,R as ie,Rn as ae,U as O,Ut as k,bn as A,lt as oe,qt as j,z as se,zn as ce}from"./meshes-CvUYJZ6y.js";import{s as M}from"./palette-BLYpPCsH.js";import{St as le,ht as ue,mt as de,pt as N}from"./index-D68pi2ym.js";var P=new g(`#FFD34D`),F=new g(`#FFF3C4`),I=new g(`#FFB24E`),L=new g(`#FF8A3C`),R=new g(`#7A74C8`),z=[1,.66,.2],B={low:{valley:2100,release:160,puffs:10,sheets:1,sprites:160,floats:0,lampAhead:170},medium:{valley:3600,release:360,puffs:18,sheets:2,sprites:320,floats:36,lampAhead:240},high:{valley:6e3,release:600,puffs:28,sheets:3,sprites:480,floats:72,lampAhead:300}},V=2.7,fe=36,pe=70,me=400,he=14,ge=6.5,_e=12,ve=26,H=220,U=120,W=e=>{let t=e<0?0:e>1?1:e;return t*t*(3-2*t)},G=1,K=()=>(G=G*1664525+1013904223>>>0,G/4294967296),ye=2600,be=.006;function xe(e){let t=e.cloud;return e.ground(e.centerX(t.z0+62),t.z0+62)+3}function Se(e,t){let n=e.cloud;if(!n)return 0;let r=n.z0+55,i=M(n);return t<=r||t>=i+50?0:W((t-r)/150)*(1-W((t-(i-10))/60))}var Ce=`
uniform float uH;
uniform vec2 uFogR;
uniform float uCloud;

float lightPx(float size, float d) { return size * projectionMatrix[1][1] * uH * 0.5 / max(d, 0.5); }

float lightAir(float d) {
float f = clamp((d - uFogR.x) / max(uFogR.y - uFogR.x, 1.0), 0.0, 1.0);
return (1.0 - 0.45 * f * f) * smoothstep(1.5, 5.0, d);
}
`,we=`
float mote(vec2 q) { float r2 = dot(q, q); return exp(-r2 * 3.4) * (1.0 - smoothstep(0.55, 1.0, r2)); }
vec3 paperLantern(vec2 q, vec3 col) {
vec2 b = q / vec2(0.4, 0.56);
float sq = pow(pow(abs(b.x), 2.8) + pow(abs(b.y), 2.8), 1.0 / 2.8);
#ifdef POSTER
float body = 1.0 - step(1.0, sq);
float core = 1.0 - step(0.5, sq);
return col * (body * 0.75 + core * 0.45);
#else
float body = 1.0 - smoothstep(0.82, 1.0, sq);
float flame = exp(-(q.x * q.x * 26.0 + (q.y + 0.2) * (q.y + 0.2) * 12.0));


float halo = exp(-dot(q, q) * 2.4) * 0.4 * (1.0 - smoothstep(0.45, 1.0, dot(q, q)));


float waist = 1.0 - 0.5 * b.y * b.y;
float roundK = 1.0 - 0.42 * b.x * b.x;
float rib = 1.0 - 0.38 * (1.0 - smoothstep(0.0, 0.075, abs(fract(b.y * 2.0 + 0.5) - 0.5)));
return col * (body * (0.42 + 0.42 * waist) * roundK * rib + halo) + vec3(1.0, 0.93, 0.72) * flame * body * 0.7;
#endif
}

float lanternCap(vec2 q) {
float cap = (1.0 - smoothstep(0.24, 0.28, abs(q.x))) * smoothstep(0.5, 0.52, q.y) * (1.0 - smoothstep(0.64, 0.66, q.y));
float foot = (1.0 - smoothstep(0.16, 0.2, abs(q.x))) * smoothstep(-0.65, -0.63, q.y) * (1.0 - smoothstep(-0.53, -0.51, q.y));
float tassel = (1.0 - smoothstep(0.02, 0.04, abs(q.x))) * smoothstep(-0.9, -0.86, q.y) * (1.0 - smoothstep(-0.65, -0.63, q.y));
return max(max(cap, foot), tassel * 0.8);
}
vec3 flameShape(vec2 q, vec3 col, float seed, float t) {

float lean = sin(t * 9.0 + seed * 40.0) * 0.08 + sin(t * 15.0 + seed * 71.0) * 0.04;
vec2 p = vec2(q.x - lean * (q.y + 0.6), q.y + 0.25);
float w = 0.34 * (1.0 - smoothstep(-0.5, 0.95, p.y)) + 0.02;
float inside = 1.0 - smoothstep(w * 0.6, w, abs(p.x));
inside *= smoothstep(-0.62, -0.42, p.y) * (1.0 - smoothstep(0.75, 0.98, p.y));
#ifdef POSTER

float fat = 1.0 - step(w * 1.5 + 0.05, abs(p.x));
fat *= step(-0.62, p.y) * step(p.y, 0.9);

return col * fat * 0.8 + vec3(1.0, 0.86, 0.6) * fat * step(abs(p.x), w * 0.6) * step(p.y, 0.25) * 0.3;
#else
float core = inside * (1.0 - smoothstep(0.0, w * 0.5, abs(p.x))) * (1.0 - smoothstep(-0.3, 0.5, p.y));
float halo = exp(-dot(q, q) * 2.0) * 0.45 * (1.0 - smoothstep(0.45, 1.0, dot(q, q)));
return col * (inside * 0.9 + halo) + vec3(1.0, 0.95, 0.8) * core * 0.9;
#endif
}
`;function q(e){return e?{POSTER:1}:{}}function Te(e){return new u({transparent:!0,depthWrite:!1,blending:5,blendSrc:201,blendDst:205,blendSrcAlpha:200,blendDstAlpha:201,defines:q(e),uniforms:{uTime:S.uTime,uH:{value:720},uFogR:{value:[60,600]},uCloud:{value:0},uShow:{value:0},uSurge:{value:0},uRelease:{value:-1},uMinPx:{value:e?4.6:2.1},uGain:{value:e?1.7:1.9}},vertexShader:`
attribute vec4 aA;
attribute vec2 aB;
uniform float uTime;
uniform float uShow;
uniform float uSurge;
uniform float uRelease;
uniform float uMinPx;
varying vec3 vCol;
varying float vA;
varying float vBig;
${Ce}
void main() {
vec3 p = position;
float a = 1.0;
float size = aA.z;
if (aB.y < 1.5) {
float t = fract(aA.x + uTime * aA.y * (1.0 + uSurge * 0.9) / aA.w);
p.y += t * aA.w;
a = smoothstep(0.0, 0.07, t) * (1.0 - smoothstep(0.86, 1.0, t)) * uShow;
p.x += sin(uTime * 0.31 + aA.x * 40.0) * 1.8;
p.z += cos(uTime * 0.27 + aA.x * 31.0) * 1.8;
if (aB.y > 0.5) a *= uSurge;
size *= 1.0 + uSurge * 0.2;
} else {
float t = uTime - uRelease - aA.x;
a = uRelease < 0.0 || t < 0.0 ? 0.0 : smoothstep(0.0, 0.7, t) * (1.0 - smoothstep(45.0, 80.0, t));
t = max(t, 0.0);
p.y += t * aA.y * (0.55 + 0.45 * min(t, 5.0) / 5.0);
p.x += sin(t * 0.5 + aB.x * 20.0) * (0.5 + t * 0.16);
p.z += cos(t * 0.43 + aB.x * 17.0) * (0.5 + t * 0.16);
}
vec4 mv = modelViewMatrix * vec4(p, 1.0);
float d = -mv.z;
float px = lightPx(size, d);

a *= clamp(px / uMinPx, 0.5, 1.0) * lightAir(d);
gl_PointSize = a < 0.004 ? 0.0 : min(max(px, uMinPx), 200.0);
vBig = smoothstep(4.0, 11.0, px);
vCol = mix(vec3(1.0, 0.5, 0.1), vec3(1.0, 0.76, 0.3), aB.x) * (0.86 + 0.2 * sin(uTime * (1.6 + aB.x * 2.4) + aA.x * 90.0));
vA = a;
gl_Position = projectionMatrix * mv;
}
`,fragmentShader:`
uniform float uGain;
varying vec3 vCol;
varying float vA;
varying float vBig;
${we}
void main() {
vec2 q = gl_PointCoord * 2.0 - 1.0;
q.y = -q.y;
#ifdef POSTER

float dotK = 1.0 - smoothstep(0.5, 0.8, length(q));
#else
float dotK = mote(q) * 1.25;
#endif
vec2 b = q / vec2(0.4, 0.56);
float bodyK = 1.0 - smoothstep(0.8, 1.0, pow(pow(abs(b.x), 2.8) + pow(abs(b.y), 2.8), 1.0 / 2.8));
vec3 col = mix(vCol * dotK, paperLantern(q, vCol), vBig);


float cover = mix(min(dotK, 1.0) * 0.28, bodyK * 0.92, vBig) * vA;
#ifndef POSTER

float capK = lanternCap(q) * smoothstep(0.7, 1.0, vBig);
col *= 1.0 - capK;
cover = max(cover, capK * 0.95 * vA);
#endif
gl_FragColor = vec4(col * vA * uGain, cover);
}
`})}function Ee(e){return new u({transparent:!0,depthWrite:!1,blending:2,defines:q(e),uniforms:{uTime:S.uTime,uH:{value:720},uFogR:{value:[60,600]},uCloud:{value:0},uGain:{value:e?1:1.3}},vertexShader:`
attribute vec3 aS;
attribute vec3 aC;
uniform float uTime;
varying vec3 vCol;
varying float vKind;
varying float vSeed;
${Ce}
void main() {
vec4 mv = modelViewMatrix * vec4(position, 1.0);
float d = -mv.z;
float f = clamp((d - uFogR.x) / max(uFogR.y - uFogR.x, 1.0), 0.0, 1.0);

float size = aS.x * (1.0 + uCloud * f * (aS.y < 0.5 ? 3.6 : 1.4));
float px = lightPx(size, d);
float a = lightAir(d) * clamp(px / 1.5, 0.25, 1.0) * (1.0 - uCloud * f * 0.35);
gl_PointSize = a < 0.004 ? 0.0 : min(max(px, 1.5), 256.0);
vCol = aC * a;
vKind = aS.y;
vSeed = aS.z;
gl_Position = projectionMatrix * mv;
}
`,fragmentShader:`
uniform float uTime;
uniform float uGain;
varying vec3 vCol;
varying float vKind;
varying float vSeed;
${we}
void main() {
vec2 q = gl_PointCoord * 2.0 - 1.0;
q.y = -q.y;
vec3 col;
if (vKind < 0.5) {
#ifdef POSTER
col = vCol * (1.0 - smoothstep(0.15, 0.9, length(q))) * 0.4;
#else
col = vCol * mote(q * 0.9);
#endif
} else if (vKind < 1.5) col = flameShape(q, vCol, vSeed, uTime);
else col = paperLantern(q, vCol);
#ifdef POSTER

col *= uGain;
col /= max(1.0, max(col.r, max(col.g, col.b)));
gl_FragColor = vec4(col, 1.0);
return;
#endif
gl_FragColor = vec4(col * uGain, 1.0);
}
`})}function De(e){return new u({transparent:!0,depthWrite:!1,side:2,blending:1,defines:q(e),uniforms:{uTime:S.uTime,uK:{value:1},uR:{value:2600},uLit:{value:new g},uShade:{value:new g},uRim:{value:new g},uWarm:{value:new g},uHaze:{value:new g},uMoon:{value:new i(.3,.3,-.9)}},vertexShader:`
attribute float aL;
varying vec3 vW;
varying float vL;
void main() {
vec4 w = modelMatrix * vec4(position, 1.0);
vW = w.xyz;
vL = aL;
gl_Position = projectionMatrix * viewMatrix * w;
}
`,fragmentShader:`
uniform float uTime;
uniform float uK;
uniform float uR;
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uRim;
uniform vec3 uWarm;
uniform vec3 uHaze;
uniform vec3 uMoon;
varying vec3 vW;
varying float vL;
${le}
float billow(vec2 q) {
float n = snoise(q) * 0.6 + snoise(q * 2.7 + 3.1) * 0.28;
#ifndef POSTER
n += snoise(q * 7.1 + 1.7) * 0.12;
#endif
return n;
}
void main() {


vec2 q = vW.xz * 0.0048 + vec2(uTime * 0.004, uTime * 0.0015);
float n = billow(q);

float cover = smoothstep(0.42 - vL * 0.9, 0.62 - vL * 0.8, n * 0.5 + 0.5);
vec2 sxz = normalize(uMoon.xz + vec2(0.0001, 0.0));
float facing = clamp(0.5 + (n - billow(q - sxz * 0.16)) * 3.2, 0.0, 1.0);
float l = facing * 0.7 + (n * 0.5 + 0.5) * 0.4 - 0.14 + (1.0 - vL) * 0.12;
#ifdef POSTER


l += 0.5;
#endif
l = clamp(l, 0.0, 0.999) * 3.0;
float st = (floor(l) + smoothstep(0.35, 0.65, fract(l))) / 3.0;
#ifdef POSTER

vec3 col = mix(mix(uShade, uLit, 0.3), uLit, st);
#else
vec3 col = mix(uShade, uLit, st);
#endif
col = mix(col, uRim, pow(facing, 3.0) * 0.6 * (1.0 - vL));

vec2 wq = vW.xz * 0.00042;
float pool = snoise(wq + vec2(1.7, -4.2)) * 0.6 + snoise(wq * 2.3 + vec2(-3.1, 2.6)) * 0.4;
pool = smoothstep(0.22, 0.78, pool + 0.08 * sin(uTime * 0.21 + wq.x * 3.0));
col += uWarm * pool * (0.3 + 0.7 * (1.0 - smoothstep(-0.35, 0.55, n))) * (0.45 + 0.55 * vL);
#ifdef POSTER

col = mix(col, uLit, 0.18 * pool);
#endif
float d = distance(vW, cameraPosition);
float a = cover * (1.0 - smoothstep(0.7, 1.0, length(vW.xz - cameraPosition.xz) / uR)) * smoothstep(3.0, 26.0, d);
col = mix(col, uHaze, smoothstep(700.0, 2500.0, d) * 0.85);
gl_FragColor = vec4(col, a * uK);
}
`})}function Oe(){return new u({transparent:!0,depthWrite:!1,blending:1,uniforms:{uK:{value:0},uReach:{value:60}},vertexShader:`
attribute vec4 aP;
attribute vec4 aQ;
uniform float uK;
uniform float uReach;
varying vec2 vUv;
varying vec4 vCol;
void main() {
vec4 mv = viewMatrix * vec4(aP.xyz, 1.0);
float d = -mv.z;
mv.xy += position.xy * aP.w;
vUv = position.xy * 2.0;
vCol = vec4(aQ.rgb, aQ.a * uK * smoothstep(2.0, 14.0, d) * (1.0 - smoothstep(uReach * 0.55, uReach, d)));
gl_Position = projectionMatrix * mv;
}
`,fragmentShader:`
varying vec2 vUv;
varying vec4 vCol;
void main() {
float r = dot(vUv, vUv);
float a = (1.0 - smoothstep(0.05, 1.0, r));
gl_FragColor = vec4(vCol.rgb, a * a * vCol.a);
}
`})}function ke(){return new u({transparent:!0,depthWrite:!1,blending:2,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{uFogR:{value:[60,600]}},vertexShader:`
attribute vec4 aP;
attribute vec4 aG;
attribute vec4 aQ;
uniform vec2 uFogR;
varying vec2 vUv;
varying vec3 vCol;
void main() {
vec2 l = position.xz * aG.zw;
float c = cos(aP.w);
float s = sin(aP.w);
vec3 w = vec3(aP.x + l.x * c + l.y * s, aP.y + l.x * aG.x + l.y * aG.y, aP.z - l.x * s + l.y * c);
vec4 mv = viewMatrix * vec4(w, 1.0);
float f = clamp((-mv.z - uFogR.x) / max(uFogR.y - uFogR.x, 1.0), 0.0, 1.0);
vUv = position.xz * 2.0;
vCol = aQ.rgb * aQ.a * (1.0 - 0.8 * f);
gl_Position = projectionMatrix * mv;
}
`,fragmentShader:`
varying vec2 vUv;
varying vec3 vCol;
void main() {
float r = dot(vUv, vUv);
float a = 1.0 - smoothstep(0.1, 1.0, r);
gl_FragColor = vec4(vCol * a * a, 1.0);
}
`})}function Ae(e){return new u({defines:q(e),uniforms:{uTime:S.uTime,uFog:S.uFog,uFogR:{value:[60,600]},uSky:S.uSkyZenith,uStone:{value:new g(`#2C2850`)}},vertexShader:`
attribute vec2 aUv;
attribute float aKind;
varying vec2 vUv;
varying float vKind;
varying float vD;
void main() {
vUv = aUv;
vKind = aKind;
vec4 mv = modelViewMatrix * vec4(position, 1.0);
vD = -mv.z;
gl_Position = projectionMatrix * mv;
}
`,fragmentShader:`
uniform float uTime;
uniform vec3 uFog;
uniform vec2 uFogR;
uniform vec3 uSky;
uniform vec3 uStone;
varying vec2 vUv;
varying float vKind;
varying float vD;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() {
vec3 col;
if (vKind > 0.5) {

col = mix(uStone * 0.7, uStone * 1.25, step(0.5, fract(vUv.y * 0.31)) * 0.5 + 0.25);
if (vKind > 1.5) col = vec3(0.78, 0.76, 0.92);
} else {
float flow = vUv.y - uTime * 2.6;
col = mix(vec3(0.02, 0.018, 0.07), uSky * 0.55, 0.35 + 0.25 * sin(flow * 0.8 + sin(vUv.x * 9.0) * 0.7));

vec3 glow = vec3(0.0);


for (int k = 0; k < 2; k++) {
float cell = 4.0 + float(k) * 2.5;
float id = floor(flow / cell) + float(k) * 57.0;
float fy = fract(flow / cell) * cell - cell * 0.5;
float fx = (vUv.x - (0.2 + 0.6 * hash(id))) * ${N.toFixed(1)};
float on = step(0.2, hash(id + 9.0));
float core = exp(-(fx * fx * 2.6 + fy * fy * 2.6));
float streak = exp(-(fx * fx * 2.2)) * exp(-max(fy, 0.0) * 0.55) * step(0.0, fy) * 0.5;
glow += vec3(1.0, 0.66, 0.24) * (core * 2.8 + streak) * on * (0.8 + 0.2 * sin(uTime * 3.0 + id));
}
col += glow;
}
float f = clamp((vD - uFogR.x) / max(uFogR.y - uFogR.x, 1.0), 0.0, 1.0);
gl_FragColor = vec4(mix(col, uFog, f * f * 0.9), 1.0);
}
`})}function je(e,t,n){let r=new g(re),i=new g(w),a=[];for(let o of[-1,1]){let s=n(o*e);for(let n of[-2.6,2.6])a.push(O([o*(e+1.4),s-1,n*1.5],[o*e,t+1.2,n*.4],.36,r)),a.push(x(1.3,.9,1.3,new g(`#3E3960`),[o*(e+1.4),s+.2,n*1.5]));a.push(x(.5,.5,6.4,i,[o*(e+.8),s+(t-s)*.45,0])),a.push(x(.9,.2,2.2,new g(D),[o*e,t+1.9,0])),a.push(x(.8,.26,2,T,[o*e,t+2.1,0]))}for(let n of[-.55,.55])a.push(x(2*e+2.4,.8,.55,i,[0,t+.6,n]));return a.push(x(2*e+3,.2,2,new g(D),[0,t+1.2,0])),a.push(x(2*e+2.6,.24,1.7,T,[0,t+1.42,0])),k(a)}function Me(e){return[-1,1].map(t=>O([t*1.5,e+.3,0],[t*1.1,e-2.1,0],.07,new g(E),4))}function Ne(e,t){let n=new y(e*.72,e*.72,t,16,6),r=n.getAttribute(`position`);for(let e=0;e<r.count;e++){let n=r.getY(e)/(t/2),i=1+.39*(1-n*n);r.setX(e,r.getX(e)*i),r.setZ(e,r.getZ(e)*i)}n.translate(0,-2.2-t/2,0);let i=new g(re),a=[];for(let n=0;n<8;n++){let r=n/8*Math.PI*2;for(let n=0;n<4;n++){let o=-1+n/4*2,s=-1+(n+1)/4*2,c=e*.72*(1+.39*(1-o*o))+.06,l=e*.72*(1+.39*(1-s*s))+.06;a.push(O([Math.cos(r)*c,-2.2-t/2+o*t/2,Math.sin(r)*c],[Math.cos(r)*l,-2.2-t/2+s*t/2,Math.sin(r)*l],.11,i))}}for(let n of[-.55,0,.55]){let r=e*.72*(1+.39*(1-n*n))+.07;a.push(j(new y(r,r,.16,16,1,!0),i,{pos:[0,-2.2-t/2+n*t/2,0]}))}return a.push(j(new y(e*.5,e*.78,.7,12),new g(D),{pos:[0,-1.95,0]})),a.push(j(new y(e*.8,e*.8,.14,12),T,{pos:[0,-1.55,0],scale:[.8,1,.8]})),a.push(j(new y(e*.76,e*.46,.6,12),new g(D),{pos:[0,-2.2-t-.2,0]})),a.push(O([0,-2.2-t-.5,0],[0,-2.2-t-2.1,0],.09,new g(E),5)),a.push(j(new y(.3,.05,1.1,6),new g(`#8E86C8`),{pos:[0,-2.2-t-2.6,0]})),{paper:j(n,new g(ee)),frame:k(a)}}var J=1.4,Y=[3.4,10.6,1.2];function Pe(){let e=new g(`#4A4092`),t=new g(`#6C5EB8`),n=[],r=new y(.7,1.75,7.2,9,3);n.push(j(r,e,{pos:[0,3.6,0],jitter:.12})),n.push(j(new y(.5,1.15,2.2,9,1),t,{pos:[0,7.1,0]})),n.push(j(new y(.78,.8,.18,9),new g(`#B4A8E0`),{pos:[0,5.1,0]})),n.push(j(new y(.2,.72,1.7,8,1),t,{pos:[0,8.6,-.1],rot:[-.18,0,0]})),n.push(j(new y(.44,.44,.1,8),new g(`#0E0C22`),{pos:[0,8.25,.42],rot:[Math.PI/2-.2,0,0]}));let i=new g(`#241E52`);n.push(j(new y(1.78,1.82,.5,9,1,!0),i,{pos:[0,.35,0]}));for(let e=0;e<5;e++){let t=-.9+e*.45;n.push(O([Math.sin(t)*.82,5,Math.cos(t)*.82],[Math.sin(t)*1.72,.6,Math.cos(t)*1.72],.07,i,4))}return n.push(j(new y(.84,.86,.14,9,1,!0),new g(E),{pos:[0,5.35,0]})),n.push(O([-.5,5.3,.6],[-.62,4.5,.82],.03,new g(E),3)),n.push(j(new y(.26,.26,.55,6),ie(1.2),{pos:[-.64,4.2,.86]})),n.push(O([-.55,7.4,.1],[-1.05,5.4,.35],.34,t,6)),n.push(O([.55,7.4,.1],[1.3,6.2,.7],.2,t,5)),n.push(O([.9,.2,.5],[Y[0],Y[1],Y[2]],.11,new g(w),5)),n.push(O([Y[0],Y[1],Y[2]],[Y[0],Y[1]-.9,Y[2]],.03,new g(E),4)),k(n)}var X=new p,Fe=new v,Z=new i,Q=new i,Ie=new i(0,1,0),$={x:0,z:0},Le=class{constructor(t){e(this,`particles`,void 0),e(this,`root`,new _),e(this,`course`,null),e(this,`detail`,`high`),e(this,`built`,!1),e(this,`hPx`,720),e(this,`kept`,()=>!1),e(this,`valley`,null),e(this,`valleyN`,0),e(this,`sprites`,null),e(this,`spP`,new Float32Array),e(this,`spS`,new Float32Array),e(this,`spC`,new Float32Array),e(this,`nSp`,0),e(this,`sheets`,null),e(this,`puffs`,null),e(this,`puffP`,new Float32Array),e(this,`puffQ`,new Float32Array),e(this,`pools`,null),e(this,`poolP`,new Float32Array),e(this,`poolG`,new Float32Array),e(this,`poolQ`,new Float32Array),e(this,`nPool`,0),e(this,`lamps`,[]),e(this,`lampMesh`,null),e(this,`lampAll`,new Float32Array),e(this,`lampZ`,[]),e(this,`lampWin`,``),e(this,`hamlets`,[]),e(this,`canal`,null),e(this,`reaches`,[]),e(this,`greatRoot`,null),e(this,`greatPaper`,null),e(this,`greatNode`,null),e(this,`greatSide`,0),e(this,`greatWalk`,-1),e(this,`tall`,null),e(this,`owned`,[]),e(this,`cloudTop`,0),e(this,`plays`,[]),e(this,`dark`,new Map),e(this,`caught`,new Map),e(this,`kindleWon`,-1),e(this,`guideK`,1),e(this,`guideEnd`,-1),e(this,`guideWon`,!1),e(this,`guidePulse`,-9),e(this,`gutter`,!1),e(this,`flare`,-9),e(this,`flameOut`,-1),e(this,`greatLit`,-1),e(this,`greatWon`,!1),e(this,`surge`,0),e(this,`show`,0),e(this,`time`,0),e(this,`sparkAcc`,0),e(this,`tallZ`,0),e(this,`look`,{key:``,name:``,phase:0,k:0,peak:0,x:0,y:0,z:0,side:1,kind:``,ahead:0}),e(this,`lookLive`,!1),this.particles=t}setViewport(e){this.hPx=e}setDetail(e){e!==this.detail&&(this.detail=e,this.course&&this.build(this.course))}setCourse(e){this.course=e,this.build(e)}reset(){this.caught.clear(),this.kindleWon=-1,this.guideK=1,this.guideEnd=-1,this.guideWon=!1,this.guidePulse=-9,this.gutter=!1,this.flare=-9,this.flameOut=-1,this.greatLit=-1,this.greatWon=!1,this.greatSide=0,this.greatWalk=-1,this.greatNode&&this.greatNode.position.set(0,0,0),this.surge=0,this.tallZ=0,this.valley&&(this.valley.material.uniforms.uRelease.value=-1)}clearings(e,t,n){de(this.reaches,e,t,n)}dispose(){for(let e of[...this.root.children])this.root.remove(e);for(let e of this.owned)e.dispose();this.owned.length=0,this.valley=this.sprites=null,this.sheets=this.puffs=this.pools=this.canal=this.greatPaper=this.tall=null,this.lampMesh=null,this.greatRoot=this.greatNode=null,this.lamps=[],this.reaches=[],this.built=!1}keep(e){return this.owned.push(e),e}build(e){if(this.dispose(),this.plays=[],this.dark.clear(),this.reset(),e.biome!==`lantern`||!e.cloud)return;let t=this.detail===`low`,n=B[this.detail];this.cloudTop=xe(e),this.buildValley(e,n.valley,n.release,t),this.buildSheets(n.sheets,t),this.buildPuffs(n.puffs),this.buildSprites(n.sprites,t),this.buildPools(t?40:96),this.buildLamps(e),t||this.buildCanal(e),this.buildGreat(e);let r=new l(this.keep(Pe()),this.keep(A({coolShade:.35,rim:.55})));r.visible=!1,r.frustumCulled=!1,this.tall=r,this.root.add(r),this.built=!0}buildValley(e,t,n,r){G=1714146;let i=e.cloud,a=i.z1-70,o=e.finishZ+760,s=t*2+n,l=new Float32Array(s*3),u=new Float32Array(s*4),f=new Float32Array(s*2),p=e.ground(e.centerX(i.z1),i.z1)+16;for(let n=0;n<t*2;n++){let r=a+K()*(o-a),i=Math.min(r,e.finishZ+250),s=e.centerX(i),c=e.halfWidth(i),d=e.ground(s,i)-Math.max(0,r-i)*.05,m=K(),h=K()<.5?-1:1,g,_,v,y=m<.17;y?(g=c+8+K()**1.4*60,_=e.ground(s+h*g,i)+1.5+K()*12,v=2.6+K()*1.8):m<.22?(g=K()*(c+13),_=d+42+K()*120,v=3+K()*2):m<.56?(g=95+K()*400,_=d-30+K()**1.6*420,v=5+K()*5):(g=480+K()**1.25*1900,_=d-110+K()**1.4*620,v=11+K()*11);let b=y?26+K()*44:70+K()*190;_=Math.min(_,p-20-b*.5),l[n*3]=s+h*g,l[n*3+1]=_,l[n*3+2]=-r,u[n*4]=K(),u[n*4+1]=y?.5+K()*.9:1.3+K()*2.4,u[n*4+2]=v,u[n*4+3]=b,f[n*2]=K(),f[n*2+1]=n<t?0:1}for(let r=0;r<n;r++){let n=t*2+r,i=e.finishZ-60+K()*190,a=e.centerX(i),o=e.halfWidth(i),s=(K()<.5?-1:1)*(o+3+K()**1.3*46);l[n*3]=a+s,l[n*3+1]=e.ground(a+s,i)+2+K()*9,l[n*3+2]=-i,u[n*4]=K()**1.5*7,u[n*4+1]=2.4+K()*2.8,u[n*4+2]=.9+K()*.7,u[n*4+3]=1,f[n*2]=K(),f[n*2+1]=2}this.hamlets=[];for(let t=0;t<18;t++){let n=i.z1+260+K()*(e.finishZ+500-i.z1-260),r=Math.min(n,e.finishZ+250),a=e.centerX(r)+(t%2==0?-1:1)*(170+K()**1.3*1150);this.hamlets.push([a,e.ground(a,r)-Math.max(0,n-r)*.05+6,n,70+K()*90])}let m=this.keep(new h);m.setAttribute(`position`,new c(l,3)),m.setAttribute(`aA`,new c(u,4)),m.setAttribute(`aB`,new c(f,2));let g=new d(m,this.keep(Te(r)));g.frustumCulled=!1,g.renderOrder=4,g.visible=!1,this.valley=g,this.valleyN=t,this.root.add(g)}buildSheets(e,t){let n=[];for(let r=0;r<e;r++){let i=new f(1,t?20:40);i.rotateX(-Math.PI/2);let a=e===1?1:r/(e-1);i.translate(0,-a*(e===3?.0092:be),0);let o=new Float32Array(i.getAttribute(`position`).count).fill(a);i.setAttribute(`aL`,new c(o,1)),i.deleteAttribute(`uv`),i.deleteAttribute(`normal`),n.push(i)}let r=this.keep(k(n.reverse())),i=new l(r,this.keep(De(t)));i.frustumCulled=!1,i.renderOrder=2,i.visible=!1,i.scale.setScalar(ye),this.sheets=i,this.root.add(i)}buildPuffs(e){let t=this.keep(new a),n=new b(1,1);t.setAttribute(`position`,n.getAttribute(`position`)),t.setIndex(n.getIndex()),this.puffP=new Float32Array(e*4),this.puffQ=new Float32Array(e*4);for(let t=0;t<e;t++)this.puffP[t*4+1]=-1e5;let r=new s(this.puffP,4),i=new s(this.puffQ,4);r.setUsage(m),i.setUsage(m),t.setAttribute(`aP`,r),t.setAttribute(`aQ`,i),t.instanceCount=e;let o=new l(t,this.keep(Oe()));o.frustumCulled=!1,o.renderOrder=3,o.visible=!1,this.puffs=o,this.root.add(o)}buildSprites(e,t){this.spP=new Float32Array(e*3),this.spS=new Float32Array(e*3),this.spC=new Float32Array(e*3);let n=this.keep(new h);for(let[e,t]of[[`position`,this.spP],[`aS`,this.spS],[`aC`,this.spC]]){let r=new c(t,3);r.setUsage(m),n.setAttribute(e,r)}let r=new d(n,this.keep(Ee(t)));r.frustumCulled=!1,r.renderOrder=7,this.sprites=r,this.root.add(r)}buildPools(e){let t=this.keep(new a),n=new b(1,1).rotateX(-Math.PI/2);t.setAttribute(`position`,n.getAttribute(`position`)),t.setIndex(n.getIndex()),this.poolP=new Float32Array(e*4),this.poolG=new Float32Array(e*4),this.poolQ=new Float32Array(e*4);for(let[e,n]of[[`aP`,this.poolP],[`aG`,this.poolG],[`aQ`,this.poolQ]]){let r=new s(n,4);r.setUsage(m),t.setAttribute(e,r)}t.instanceCount=0;let r=new l(t,this.keep(ke()));r.frustumCulled=!1,r.renderOrder=5,r.visible=!1,this.pools=r,this.root.add(r)}buildLamps(e){let t=e.cloud,n=[],r=0;for(let i=46;i<e.finishZ-20;r++){let a=i>t.z0+40&&i<M(t),o=r%2==0?-1:1,s=e.section(i);if(s.kind!==`street`&&s.kind!==`bridge`&&s.kind!==`tunnel`&&s.kind!==`finish`&&s.kind!==`start`&&!te(e,i,8)){let t=e.edgeLimit(i),a=t<3.9000000000000004||!ae(e,i,V),s=a?Math.max(.5,Math.min(t,V)-.2):V,c=e.centerX(i)+o*(e.halfWidth(i)+s);this.kept(c,i)||n.push({x:c,y:a?e.ground(c,i)+3.1:ce(e,c,i)-.1,z:i,hung:a,seed:r*.618034%1})}i+=(a?fe*.72:fe)/2}this.lamps=n;let i=n.filter(e=>!e.hung),a=new o(this.keep(se()),this.keep(A({coolShade:.45,rim:.3,nearFade:[1.6,3.4],stone:!0})),i.length+1);i.forEach((e,t)=>{X.compose(Z.set(e.x,e.y,-e.z),Fe.setFromAxisAngle(Ie,e.seed*6.283),Q.setScalar(1)),a.setMatrixAt(t,X)}),X.makeScale(0,0,0),a.setMatrixAt(i.length,X),this.lampAll=new Float32Array(a.instanceMatrix.array),this.lampZ=i.map(e=>e.z),this.lampWin=``,a.frustumCulled=!1,this.lampMesh=a,this.root.add(a)}buildCanal(e){if(this.reaches=ue(e,this.detail,this.kept),!this.reaches.length)return;let t=[],n=[],r=[],i=(e,i,a,o,s,c,l,u,d)=>{t.push(...e,...i,...a,...e,...a,...o),n.push(...s,...c,...l,...s,...l,...u);for(let e=0;e<6;e++)r.push(d)};for(let e of this.reaches){for(let t=1;t<e.pts.length;t++)e.pts[t][1]=Math.min(e.pts[t][1],e.pts[t-1][1]);for(let t=0;t<e.pts.length-1;t++){let[n,r,a]=e.pts[t],[o,s,c]=e.pts[t+1],l=N/2,u=a-e.z0,d=c-e.z0;i([n-l,r,-a],[n+l,r,-a],[o+l,s,-c],[o-l,s,-c],[0,u],[1,u],[1,d],[0,d],0);for(let e of[-1,1]){let t=n+e*l,f=o+e*l,p=n+e*(l+.7),m=o+e*(l+.7);i([t,r,-a],[t,r+.5,-a],[f,s+.5,-c],[f,s,-c],[0,u],[0,u],[0,d],[0,d],1),i([t,r+.5,-a],[p,r+.5,-a],[m,s+.5,-c],[f,s+.5,-c],[0,u],[0,u],[0,d],[0,d],2),i([p,r+.5,-a],[p,r-3,-a],[m,s-3,-c],[m,s+.5,-c],[0,u],[0,u],[0,d],[0,d],1)}}}let a=this.keep(new h);a.setAttribute(`position`,new c(new Float32Array(t),3)),a.setAttribute(`aUv`,new c(new Float32Array(n),2)),a.setAttribute(`aKind`,new c(new Float32Array(r),1));let o=this.keep(Ae(!1));o.side=2;let s=new l(a,o);s.frustumCulled=!1,this.canal=s,this.root.add(s)}buildGreat(e){let t=e.finishZ+he,n=e.centerX(t),r=e.halfWidth(t)+e.edgeLimit(t)+3.2,i=e.ground(n,t),a=18.1,o=new _;o.position.set(n,i,-t);let s=Ne(3.3,6.6);s.frame.translate(0,a,0);let c=this.keep(A({coolShade:.4,rim:.3})),u=new l(this.keep(je(r,a,r=>ce(e,n+r,t)-i)),c),d=new l(this.keep(k([s.frame,...Me(a)])),c),f=new l(this.keep(s.paper),this.keep(A({coolShade:.25,rim:.2,emissive:new g(`#FFB84E`),emissiveStrength:0})));f.position.y=a;let p=new _;p.userData.reach=Math.max(0,r-4.5);for(let e of[u,d,f])e.frustumCulled=!1;p.add(d,f),o.add(u,p),this.greatRoot=o,this.greatPaper=f,this.greatNode=p,this.root.add(o)}sprite(e,t,n,r,i,a,o,s=0){let c=this.nSp;c*3>=this.spP.length||(this.spP[c*3]=e,this.spP[c*3+1]=t,this.spP[c*3+2]=-n,this.spS[c*3]=r,this.spS[c*3+1]=i,this.spS[c*3+2]=s,this.spC[c*3]=a.r*o,this.spC[c*3+1]=a.g*o,this.spC[c*3+2]=a.b*o,this.nSp=c+1)}flameAt(e,t,n,r,i,a,o){this.sprite(e,t+.28*r,n,.85*r,1,i,a,o),this.sprite(e,t+.2*r,n,2.2*r,0,i,.2*a,o)}pool(e,t,n,r,i,a,o){let s=this.nPool;s*4>=this.poolP.length||o<=.01||(e.gradient(t,n,$),this.poolP[s*4]=t,this.poolP[s*4+1]=e.ground(t,n)+.1,this.poolP[s*4+2]=-n,this.poolP[s*4+3]=0,this.poolG[s*4]=$.x,this.poolG[s*4+1]=-$.z,this.poolG[s*4+2]=r,this.poolG[s*4+3]=i,this.poolQ[s*4]=a.r,this.poolQ[s*4+1]=a.g,this.poolQ[s*4+2]=a.b,this.poolQ[s*4+3]=o,this.nPool=s+1)}beats(e,t){if(this.built)for(let n of e){if(n.type===`finish`){this.greatLit<0&&(this.greatLit=this.time+(this.greatWon?0:1.1));continue}if(n.type!==`moment`)continue;let e=Z.set(t.vx,0,-t.vz);n.verb===`follow`?n.phase===`step`?this.guidePulse=this.time:(n.phase===`won`||n.phase===`lost`)&&(this.guideEnd=this.time,this.guideWon=n.phase===`won`):n.verb===`kindle`?n.phase===`won`&&(this.kindleWon=this.time,this.particles.sparkle(Q.set(t.x,t.y+1.2,-t.z),P,46,5,.9,.28,e,.6)):n.verb===`carry`&&(n.phase===`trail`?this.gutter=!0:n.phase===`lead`?(this.gutter=!1,this.flare=this.time,this.particles.sparkle(Q.set(t.x,t.y+1.3,-t.z),F,26,3.4,.6,.22,e,.6)):n.phase===`step`?this.particles.sparkle(Q.set(t.x,t.y+1.2,-t.z),L,8,2.2,.5,.16,e,.2):n.phase===`won`?(this.greatWon=!0,this.greatLit=this.time):n.phase===`lost`&&(this.flameOut=this.time))}}update(e,t,n,i,a,o,s){if(!this.built||!this.course)return;let c=this.course;this.time=t;let l=this.detail===`low`,u=B[this.detail],d=n!==`title`&&a!==null&&a.course===c,f=Math.max(0,i.z),p=c.cloud,m=Se(c,f),h=[S.uFogNear.value,S.uFogFar.value],g=d?a.plays:this.plays.length?this.plays:r(c);if(g!==this.plays){this.plays=g,this.dark.clear();for(let e of g)e.verb===`kindle`&&e.lamps.forEach((t,n)=>t.dark&&this.dark.set(Math.round(t.x*8)*100003+Math.round(t.z*8),{play:e.index,i:n}));this.placeBrazier(c)}let _=d?a.mo:null;if(this.sheets){let e=o.position.y-this.cloudTop,t=(1-m)*W((e-4)/20)*(1-W((f-p.z0)/50));if(this.sheets.visible=t>.01,this.sheets.visible){this.sheets.position.set(o.position.x,this.cloudTop,o.position.z);let e=this.sheets.material.uniforms;e.uK.value=t,e.uLit.value.copy(s.clouds.lit).lerp(s.snowLit,.25),e.uShade.value.copy(s.clouds.shade).lerp(s.skyHorizon,.1),e.uRim.value.copy(s.rim),e.uWarm.value.copy(s.deck.glow).multiplyScalar(s.massif.seaWarm*(l?.4:.95)),e.uHaze.value.copy(s.skyHorizon).lerp(s.fog,.3),e.uMoon.value.copy(s.diskDir)}}if(this.puffs&&(this.puffs.visible=m>.02,this.puffs.visible)){let t=this.puffP.length/4,n=Math.sin(i.heading),r=-Math.cos(i.heading),a=!1;for(let e=0;e<t;e++){let t=this.puffP[e*4]-o.position.x,i=this.puffP[e*4+2]-o.position.z,s=t*n+i*r;if(this.puffP[e*4+1]<-9e4||s<-6||s>74||Math.abs(t*r-i*n)>44){let t=this.puffP[e*4+1]<-9e4?8+K()*62:62*(.75+K()*.3),i=(K()-.5)*60,s=o.position.x+n*t-r*i,l=o.position.z+r*t+n*i,u=12+K()*16;this.puffP[e*4]=s,this.puffP[e*4+1]=c.ground(s,-l)+u*(.1+K()*.5),this.puffP[e*4+2]=l,this.puffP[e*4+3]=u;let d=.92+K()*.2;this.puffQ[e*4]=d,this.puffQ[e*4+1]=d,this.puffQ[e*4+2]=d,this.puffQ[e*4+3]=.2+K()*.22,a=!0}}for(let n=0;n<t;n++)this.puffP[n*4]+=e*1.6;let s=this.puffs.geometry;s.getAttribute(`aP`).needsUpdate=!0,a&&(s.getAttribute(`aQ`).needsUpdate=!0);let l=this.puffs.material.uniforms;l.uK.value=m,l.uReach.value=62;let u=S.uFog.value;for(let e=0;e<t;e++){let t=.92+e*.618034%1*.2;this.puffQ[e*4]=u.r*t,this.puffQ[e*4+1]=u.g*t,this.puffQ[e*4+2]=u.b*t}s.getAttribute(`aQ`).needsUpdate=!0}let v=d?a.legend:null,y=!!v&&v.key===`rising`&&a.lg.phase===2;this.surge+=(+!!y-this.surge)*Math.min(1,e*(y?1.4:.5));let b=W((f-(M(p)-12))/46);if(this.show+=(b-this.show)*Math.min(1,e*6),this.valley){let e=this.valley.material.uniforms;this.valley.visible=this.show>.01||e.uRelease.value>=0,e.uShow.value=this.show,e.uSurge.value=this.surge,e.uH.value=this.hPx,e.uFogR.value=h,this.valley.geometry.setDrawRange(0,this.surge>.01||e.uRelease.value>=0?this.valleyN*2+B[this.detail].release:this.valleyN)}this.windowLamps(f),this.nSp=0,this.nPool=0;let x=Math.min(1.25,.55+.5*s.lamps);for(let e of this.lamps){let n=e.z-f;if(n<-45||n>u.lampAhead)continue;let r=.85+.15*Math.sin(t*7+e.seed*50)*Math.sin(t*3.1+e.seed*20),i=e.hung?e.y:e.y+ne;if(e.hung?this.sprite(e.x,i,e.z,1.15,2,I,1.25*r,e.seed):this.sprite(e.x,i+.26,e.z,.8,1,I,1.5*r,e.seed),n<(l?90:170)&&this.sprite(e.x,i+.2,e.z,2.4,0,I,.16*r,e.seed),n>-22&&n<84&&C(e.x,i+.4,-e.z,z[0],z[1],z[2],e.hung?14:16.5,1.1*r*x),!l&&n>-24&&n<150){let t=Math.sign(c.centerX(e.z)-e.x);this.pool(c,e.x+t*3.2,e.z,11,12,P,.2*r*Math.min(1.2,s.lamps))}}let w=Math.floor(f/64);for(let e=Math.max(0,w-1);e<=w+(l?3:5);e++)for(let n of c.chunk(e).obstacles){if(n.kind!==`lantern`)continue;let e=Math.round(n.x*8)*100003+Math.round(n.z*8),r=this.dark.get(e),i=n.id*.618034%1,o=n.y+1.02*(n.scale||1),s=1.5,l=1;if(r&&d){let e=g[r.play],u=_.active===e.index,d=_.next>e.index&&!u,p=(a.stats.momentMask>>e.index&1)==1,m=r.play*64+r.i,h=this.caught.get(m);if(u&&h===void 0&&_.mask>>r.i&1&&(h=t,this.caught.set(m,h),this.particles.sparkle(Q.set(n.x,o+.3,-n.z),F,18,3,.55,.2,null,.7)),h===void 0&&!(d&&p)){if(this.sprite(n.x,o+.1,n.z,.5,0,R,.55+.2*Math.sin(t*2+i*9),i),!d){let i=e.lamps[r.i],a=u&&n.z>f-2;this.pool(c,n.x-i.side*2.1,n.z,2.6,4.2,P,a?.3+.12*Math.sin(t*5+r.i):.12)}continue}let v=h===void 0?9:t-h;l=1+1.6*Math.exp(-v*4),s=1.5+1.3*Math.exp(-v*3)}let u=this.playAt(g,n.z);if(u&&this.kindleWon>=0&&u.verb===`kindle`){let e=t-this.kindleWon-Math.max(0,(n.z-f)*.012);if(e>0){l*=1.25+.9*Math.exp(-e*.5),s*=1.2+.8*Math.exp(-e*.6);let t=e-i*1.5;t>0&&t<9&&this.sprite(n.x,o+.6+t*(1.6+t*.22),n.z,.8,2,I,1.4*(1-W((t-6)/3)),i)}}let p=.86+.14*Math.sin(t*8+i*40);this.flameAt(n.x,o,n.z,l,I,s*p,i);let m=n.z-f;m>-20&&m<70&&C(n.x,o+.5,-n.z,z[0],z[1],z[2],9.5+3*(l-1),Math.min(1.15,.75*s*p*.66)*x)}if(u.floats>0)for(let e of this.reaches){if(e.z1<f-30||e.z0>f+220)continue;for(let n=0;n<u.floats;n++){let r=((n*.618034+t*.011*(.8+n%5*.1))%1+1)%1*(e.pts.length-1),i=Math.floor(r),a=e.pts[i],o=e.pts[Math.min(e.pts.length-1,i+1)],s=r-i,c=a[2]+(o[2]-a[2])*s;if(c<f-30||c>f+220)continue;let l=(n*.37%1-.5)*(N-2);this.sprite(a[0]+(o[0]-a[0])*s+l,a[1]+(o[1]-a[1])*s+.45,c,.85,2,I,1.4,n*.37%1)}let n=Math.max(e.z0,Math.min(e.z1,f+18));if(Math.abs(n-f)<60){let t=Math.min(e.pts.length-1,Math.round((n-e.z0)/Math.max(1,e.z1-e.z0)*(e.pts.length-1)));C(e.pts[t][0],e.pts[t][1]+1.2,-e.pts[t][2],1,.6,.2,15,.6*x)}}if(d?(this.follow(c,i,a,t,e,l,x),this.carry(c,i,a,t,e,x),this.lamplighter(c,i,a,t,l,x)):this.tall&&(this.tall.visible=!1),this.aimLegend(d?a:null,i),this.great(c,i,t,e,n,x,o),this.show>.01)for(let e=0;e<this.hamlets.length;e++){let t=this.hamlets[e],n=t[2]-f;if(n<120||n>2600)continue;let r=W((n-120)/200)*this.show;if(this.sprite(t[0],t[1],t[2],t[3],0,I,.45*r,e*.13),!l)for(let n=0;n<4;n++){let i=e*2.4+n*1.9;this.sprite(t[0]+Math.cos(i)*t[3]*.16,t[1]+2+n*1.5,t[2]+Math.sin(i)*t[3]*.16,5+n,0,P,.9*r,n*.2)}}if(this.sprites){let e=this.sprites.geometry;e.setDrawRange(0,this.nSp),this.sprites.visible=this.nSp>0;for(let t of[`position`,`aS`,`aC`])e.getAttribute(t).needsUpdate=!0;let t=this.sprites.material.uniforms;t.uH.value=this.hPx,t.uFogR.value=h,t.uCloud.value=m}if(this.pools){let e=this.pools.geometry;e.instanceCount=this.nPool,this.pools.visible=this.nPool>0;for(let t of[`aP`,`aG`,`aQ`])e.getAttribute(t).needsUpdate=!0;this.pools.material.uniforms.uFogR.value=h}this.canal&&(this.canal.visible=this.reaches.some(e=>e.z1>f-60&&e.z0<f+420),this.canal.material.uniforms.uFogR.value=h)}playAt(e,t){for(let n of e)if(t>=n.z0-4&&t<=n.z1+4)return n;return null}placeBrazier(e){if(!this.lampMesh)return;let t=this.plays.find(e=>e.verb===`carry`)?.relight??null;t?X.compose(Z.set(t.x,e.ground(t.x,t.z)-.15,-t.z),Fe.identity(),Q.set(1.7,.72,1.7)):X.makeScale(0,0,0),X.toArray(this.lampAll,this.lampZ.length*16),this.lampWin=``}windowLamps(e){let t=this.lampMesh;if(!t)return;let n=this.lampZ,r=0;for(;r<n.length&&n[r]<e-pe;)r++;let i=r;for(;i<n.length&&n[i]<e+me;)i++;let a=r+`:`+i;if(a===this.lampWin)return;this.lampWin=a;let o=t.instanceMatrix.array;o.set(this.lampAll.subarray(r*16,i*16),0),o.set(this.lampAll.subarray(n.length*16,n.length*16+16),(i-r)*16),t.count=i-r+1,t.instanceMatrix.needsUpdate=!0}follow(e,n,r,i,a,o,s){let c=this.plays.find(e=>e.verb===`follow`);if(!c||!c.path||n.z<c.z0-320||n.z>c.z1+140)return;let l=r.mo,u=l.active===c.index,d=!u&&l.next>c.index,f=u?l.ahead?1:.38:.8;this.guideK+=(f-this.guideK)*Math.min(1,a*5);let p=this.guideK,m=0;if(d){let e=this.guideEnd<0?9:i-this.guideEnd;if(e>2.2)return;this.guideWon?(m=e*e*9,p=1.6*(1-W((e-1.2)/1))+2.5*Math.exp(-e*6)):p*=1-W(e/1.2)}let h=Math.max(c.path.z0,Math.min(c.path.z1,n.z+ve)),g=t(e,c.path,h),_=.28*Math.sin(i*2.6)+.1*Math.sin(i*6.3),v=e.ground(g,h)+2.3+_+m,y=Math.exp(-(i-this.guidePulse)*4);this.sprite(g,v,h,1.5+.5*y,2,F,1.7*p,.3),this.sprite(g,v-.1,h,.9,0,F,2.2*p),this.sprite(g,v,h,9+4*y,0,P,(.6+.5*y)*p);for(let e=0;e<3;e++){let t=i*2.2+e*Math.PI*2/3;this.sprite(g+Math.cos(t)*.9,v+Math.sin(t*1.3)*.35,h+Math.sin(t)*.9,.34,0,F,1.4*p)}let b=o?5:9;for(let n=1;n<=b;n++){let r=h-n*2.6;if(r<c.path.z0)break;let a=t(e,c.path,r),o=1-n/(b+1);this.sprite(a+.3*Math.sin(i*3+n),e.ground(a,r)+.5+1.7*o*o+.15*Math.sin(i*4+n*1.7),r,.3+.35*o,0,P,1.2*o*p)}if(C(g,v,-h,1,.82,.42,17,(1.1+.6*y)*Math.min(1.4,p)*s),!d){let r=u&&l.ahead,a=Math.max(c.path.z0,n.z-12),d=r||!u?P:R;for(let s=a-a%5+5,l=0;s<h-2&&l<(o?6:9);s+=5,l++){let a=t(e,c.path,s),l=1-Math.min(1,Math.abs(s-n.z)/40);this.pool(e,a,s,2*c.hw+.6,6.4,d,(r?.5:.2)*(o?.45:1)*(.5+.5*l)*(.85+.15*Math.sin(i*3-s*.3)))}r&&C(t(e,c.path,n.z+8),e.ground(n.x,n.z+8)+1.2,-(n.z+8),1,.8,.36,10,.55*s)}}carry(e,t,n,r,i,a){let o=this.plays.find(e=>e.verb===`carry`);if(!o)return;let s=n.mo,c=s.active===o.index,l=!c&&s.next>o.index,u=c?s.mask:0,d=o.relight;if(d&&!l&&t.z>o.z0-300&&t.z<d.z+60){let t=(u&1)==1,n=e.ground(d.x,d.z),i=.85+.15*Math.sin(r*9);this.flameAt(d.x,n+1.5,d.z,t?1.2:2.3,t?I:F,(t?1:1.9)*i,.7),t||this.pool(e,d.x,d.z,2*d.r,2*d.r,P,.34+.12*Math.sin(r*4)),C(d.x,n+2,-d.z,1,.62,.2,16,(t?.7:1.3)*i*a)}if(!c){this.flameOut>=0&&r-this.flameOut<1.2&&this.sprite(t.x,t.y+1.2+(r-this.flameOut)*1.4,t.z,.8,0,R,.5*(1-(r-this.flameOut)/1.2));return}let f=Math.max(0,Math.min(1,s.pace));if(f<=0)return;let p=this.gutter||s.at>0||f<.22,m=Math.sin(t.heading),h=Math.cos(t.heading),g=t.x-m*.5+h*.58,_=t.z-h*.5-m*.58,v=t.y+1.7,y=p?.35+.65*Math.abs(Math.sin(r*19)*Math.sin(r*7.3)):.88+.12*Math.sin(r*11),b=p?L:f<.45?I:P,x=1+.9*Math.exp(-(r-this.flare)*5),S=(.3+.42*f)*x*(p?.8:1),w=Math.min(.5,t.speed/90);this.sprite(g-m*w*S,v+.34*S,_-h*w*S,1.05*S,1,b,(1.5+.6*f)*y,.12),this.sprite(g,v+.3*S,_,1.7*S,0,b,.12*y),C(g,v+.6,-_,1,p?.5:.72,p?.16:.3,5+4*f,(.16+.2*f)*y*x*a),this.sparkAcc+=i*(p?8:2+3*(1-f)),this.sparkAcc>1&&(this.sparkAcc=0,this.particles.sparkle(Q.set(g,v+.4,-_),p?L:I,p?2:1,1.6,.5,.1,Z.set(t.vx*.8,.6,-t.vz*.8),.5))}legendShot(){return this.lookLive?this.look:null}aimLegend(e,t){this.lookLive=!1;let n=e?.legend;if(!e||!n||n.key!==`rising`&&n.key!==`lamplighter`)return;let r=e.lg;if(r.phase===0||t.z>n.z1+U)return;let i=this.look,a=Math.max(1,n.z1-n.z0),o=Math.max(0,Math.min(1,(t.z-(n.z0-H))/H)),s=Math.max(0,Math.min(1,(t.z-n.z1)/U));i.key=n.key,i.name=n.name,i.phase=r.phase,i.side=n.side,i.kind=n.kind,i.k=Math.max(0,Math.min(1,(t.z-(n.z0-H))/(a+H+U))),i.peak=r.phase===2?.35+.65*Math.sin(Math.PI*Math.max(0,Math.min(1,(t.z-n.z0)/a))):r.phase===1?.35*o:.35*(1-s);let c=this.tall;n.key===`lamplighter`&&c&&c.visible?(i.x=c.position.x,i.y=c.position.y+Y[1]-1.2,i.z=c.position.z):(i.x=t.x+n.side*40,i.y=t.y+34,i.z=-(t.z+160)),i.ahead=-i.z-t.z,this.lookLive=!0}lamplighter(e,r,i,a,o,s){let c=i.legend,l=this.tall;if(!l)return;if(!c||c.key!==`lamplighter`||!c.path||r.z<c.z0-420||r.z>c.z1+90){l.visible=!1;return}this.tallZ=Math.max(this.tallZ,Math.min(c.z1+6,Math.max(c.z0+30,r.z+27)));let u=this.tallZ,d=c.side,f=t(e,c.path,Math.min(u,c.path.z1))+d*(n+3.4),p=e.ground(f,u),m=Math.sin(a*2.1);l.visible=!0,l.position.set(f,p-.2+Math.abs(m)*.12,-u),l.rotation.set(0,d>0?-.5:.5,m*.03),l.scale.set(d>0?-1.4:J,J,J);let h=f+(d>0?-1:1)*Y[0]*J,g=p+(Y[1]-1.2)*J,_=u-Y[2]*J,v=i.lg.phase===2?1.3:.9;this.sprite(h,g,_,2,2,F,1.8*v,.5),this.sprite(h,g,_,9,0,P,.5*v),this.sprite(f,p+8.25*J,u-.45*J,.6,0,R,.9),C(h,g,-_,1,.8,.4,22,1.2*v*s);let y=Math.max(c.path.z0,r.z-14);for(let i=y-y%6+6,s=0;i<c.path.z1&&s<(o?10:20);i+=6,s++){let o=1-Math.min(1,Math.abs(i-r.z)/90);this.pool(e,t(e,c.path,i),i,2*n+.8,7.6,F,(.12+.14*o)*v*(.85+.15*Math.sin(a*2+i*.2)))}r.z>c.path.z0-10&&r.z<c.path.z1&&C(t(e,c.path,r.z+6),e.ground(r.x,r.z+6)+1.4,-(r.z+6),1,.85,.5,11,.28*v*s)}great(e,t,n,r,i,a,o){let s=this.greatRoot,c=this.greatPaper;if(!s||!c)return;let l=e.finishZ+he;if(s.visible=i!==`title`&&t.z>e.finishZ-760,!s.visible)return;let u=l-t.z;if(u>160){let t=Math.min(1,(u-160)/200);for(let n=0;n<9;n++){let r=e.finishZ-250+n*48,i=n%2==0?-1:1,a=e.centerX(r)+i*(e.halfWidth(r)+9+n%3*5);this.sprite(a,e.ground(a,r)+9+n%4*2,r,7+n%3*2,0,I,.34*t,n*.11)}}this.greatLit<0&&i!==`title`&&t.z>=e.finishZ&&(this.greatLit=n+(this.greatWon?0:1.1));let d=this.greatLit<0?-1:n-this.greatLit,f=d<0?0:W(d/.35),p=c.material.uniforms,m=d<0?0:Math.exp(-d*2.2),h=this.greatWon?1:.72;p.uEmissiveStrength.value=f*h*(1.9+.7*m+.06*Math.sin(n*5))+(1-f)*.34;let g=this.greatNode;if(g){let r=o.position.x-t.x;this.greatSide===0&&i!==`title`&&t.z>=e.finishZ+4&&Math.abs(r)>.5&&(this.greatSide=r>0?-1:1,this.greatWalk=n);let a=Math.min(_e,g.userData.reach),s=this.greatWalk<0?0:W((n-this.greatWalk)/1.2);g.position.x=this.greatSide*a*s,g.position.y=-3.6*s}let _=s.position.x+(g?g.position.x:0),v=s.position.y+(g?g.position.y:0)+ge+11.6-2.2-3.3;if(c.rotation.z=.02*Math.sin(n*.9),f>0){if(this.sprite(_,v,l,17+6*m,0,P,(.3+.25*m)*f*h),this.sprite(_,v-.6,l,6,0,I,(.5+.4*m)*f*h),C(_,v-3,-l,1,.7,.3,36,(.3+.08*m)*f*h*a),oe(_,v,-l,1,.72,.34,(.75+.35*m)*f*h,3.6),this.valley){let e=this.valley.material.uniforms;if(e.uRelease.value<0&&d>.25){e.uRelease.value=n;for(let e=0;e<(this.greatWon?5:2);e++)this.particles.sparkle(Q.set(_+(e-2)*2.2,v-3+e*.6,-l),e%2?F:P,40,7,1.2,.34,null,.9)}}}else this.sprite(_,v+2.6,l,4.5,0,R,.2)}};export{Le as LanternWorld};