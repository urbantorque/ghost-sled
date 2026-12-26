import{t as e}from"./defineProperty-BbfpZ9Tg.js";import{D as t,d as n}from"./course-DbLU63PP.js";import{Bn as r,H as i,V as a,Vn as o,a as s,at as c,bn as l,o as u,p as d,pt as f,xt as p,yt as m}from"./three.core-DIgiH0b1.js";import{B as h,Cn as g,Dn as _,U as v,Ut as y,V as b,Yt as x,qt as S}from"./meshes-DSIFCESJ.js";import{wt as C,yt as w}from"./index-CQ_eQDpD.js";var ee=new r(0,0,1),T=new p,te=new r;function E(e,t,n){let r=[...e].sort((e,t)=>e[0]-t[0]),i=[],a=(e,n)=>{let r=n/t*Math.PI*2+Math.PI/t;return[Math.cos(r)*e[2],e[1]+Math.sin(r)*e[3],e[0]]};for(let e=0;e<r.length-1;e++)for(let n=0;n<t;n++){let t=a(r[e],n),o=a(r[e],n+1),s=a(r[e+1],n+1),c=a(r[e+1],n);i.push(...t,...o,...s,...t,...s,...c)}let o=r[0],c=r[r.length-1];for(let e=0;e<t;e++)i.push(0,o[1],o[0],...a(o,e+1),...a(o,e)),i.push(0,c[1],c[0],...a(c,e),...a(c,e+1));let l=new u;return l.setAttribute(`position`,new s(new Float32Array(i),3)),S(l,n)}function ne(e,t,n){return te.set(n[0]-t[0],n[1]-t[1],n[2]-t[2]).normalize(),T.setFromUnitVectors(ee,te),e.applyQuaternion(T),e.translate(t[0],t[1],t[2]),e.computeVertexNormals(),e}function D(e,t,n,r,i,a=6,o=1){let s=Math.hypot(t[0]-e[0],t[1]-e[1],t[2]-e[2]);return ne(E([[0,0,n*o,n],[s*.5,0,(n+r)*.52*o,(n+r)*.52],[s,0,r*o,r]],a,i),e,t)}function O(e,t,n,r){let i=new u;return i.setAttribute(`position`,new s(new Float32Array([...e,...t,...n,...e,...n,...t]),3)),S(i,r)}var k={stand:1.5,neck:[0,.2,-.82],front:[.17,-.2,-.6],hind:[.17,-.12,.6],upper:.72};function re(e){let t=new d(e?`#F2F7FF`:`#DCEBFF`),n=new d(e?`#FFF6DC`:`#F1F8FF`).multiplyScalar(e?1.5:1.35),r=new d(`#CFE6FF`).multiplyScalar(1.6),i=e?1:1.14,a=y([b(E([[-.98,.12,.1*i,.17*i],[-.78,.03,.24*i,.38*i],[-.4,-.06,.31*i,.45*i],[.15,-.02,.28*i,.37*i],[.62,.02,.27,.34],[.9,.08,.1,.14]],8,t),-.5,.42,.66,1.06),D([0,.18,.84],[0,.36,1.1],.075,.03,t,5)]),o=e?[0,.8,-.4]:[0,.5,-.62],s=e?[0,.66,-1.02]:[0,.28,-1.22],c=[o[0],o[1]-.04,o[2]+.06],l=te.set(s[0]-c[0],s[1]-c[1],s[2]-c[2]).length(),u=[b(ne(E([[0,0,.2*i,.27*i],[.45,0,.16*i,.21*i],[.92,0,.12,.15]],7,t),[0,-.05,.05],o),-.1,.8,.74,1.06),ne(E([[0,0,.11,.12],[l*.3,0,.13,.14],[l*.72,0,.08,.09],[l,0,.052,.06]],6,t),c,s)];e||u.push(D([0,.1,-.2],[0,-.42,-.42],.2,.05,x(t,.9),5,.7));for(let r of[-1,1]){u.push(D([r*.09,o[1]+.04,o[2]+.02],[r*.3,o[1]+.2,o[2]+.12],.055,.012,t,4,.5));let i=[r*.07,o[1]+.06,o[2]-.02],a=(e,t,n)=>[i[0]+r*e,i[1]+t,i[2]+n],s=e?[a(0,0,0),a(.25,.4,.17),a(.43,.85,.12),a(.45,1.25,-.13),a(.35,1.5,-.43)]:[a(0,0,0),a(.26,.42,.32),a(.42,.9,.6),a(.38,1.3,.42),a(.26,1.52,.1)],c=e?[[0,a(.1,.2,-.4)],[1,a(.43,.52,-.3)],[2,a(.75,1.1,-.08)],[3,a(.23,1.62,.07)],[3,a(.66,1.52,-.3)]]:[[1,a(.5,.56,.5)],[3,a(.56,1.5,.52)],[4,a(.3,1.74,-.08)],[4,a(.1,1.62,-.14)]];for(let e=0;e<s.length-1;e++)u.push(v(s[e],s[e+1],.045-e*.006,n,4));for(let[e,t]of c)u.push(D(s[e],t,.034,.012,n,4));e||u.push(O(a(0,.02,-.04),a(.02,.34,-.5),a(.04,.04,-.46),n))}let f=b(D([0,.06,0],[0,-k.upper,0],.13*i,.062,t,6,.78),-k.upper,0,.74,1.02),p=y([D([0,.03,0],[0,-.74,0],.056,.04,x(t,.86),5),h(.11,.1,.15,r,[0,-.78,-.02])]);return{torso:a,head:y(u),upper:f,lower:p}}function ie(e,t){return new l({vertexColors:!0,transparent:!0,uniforms:{uFog:g.uFog,uFogNear:g.uFogNear,uFogFar:g.uFogFar,uAlpha:{value:1},uBody:{value:e},uRim:{value:t}},vertexShader:`
varying vec3 vCol;
varying vec3 vN;
varying vec3 vV;
varying float vDist;
void main() {
vCol = color;
#ifdef USE_INSTANCING_COLOR
vCol *= instanceColor;
#endif
#ifdef USE_INSTANCING
mat4 m = modelMatrix * instanceMatrix;
#else
mat4 m = modelMatrix;
#endif
vec4 wp = m * vec4(position, 1.0);
vN = normalize(mat3(m) * normal);
vV = cameraPosition - wp.xyz;
vec4 mv = viewMatrix * wp;
vDist = -mv.z;
gl_Position = projectionMatrix * mv;
}
`,fragmentShader:`
uniform vec3 uFog;
uniform float uFogNear;
uniform float uFogFar;
uniform float uAlpha;
uniform float uBody;
uniform float uRim;
varying vec3 vCol;
varying vec3 vN;
varying vec3 vV;
varying float vDist;
void main() {
vec3 n = normalize(vN);
float fr = 1.0 - abs(dot(n, normalize(vV)));
fr = fr * fr;

vec3 c = vCol * mix(vec3(0.62, 0.74, 0.98), vec3(1.0), 0.5 + 0.5 * n.y) + vCol * fr * uRim;
float f = 0.5 * smoothstep(uFogNear, uFogFar, vDist);
gl_FragColor = vec4(mix(c, uFog, f), uAlpha * mix(uBody, 1.0, fr));
}
`})}function ae(){let e=new d(`#FF7A2E`),t=new d(`#FFD06A`).multiplyScalar(1.5);return y([b(E([[-.66,0,.44,.38],[-.22,.02,.74,.62],[.34,0,.66,.54],[.66,0,.42,.36]],7,e),-.6,.6,.5,1.15),O([0,.46,-.5],[0,1.3,.28],[0,.44,.6],t),O([.5,.1,-.3],[1.02,.34,.42],[.46,.06,.4],x(t,.8)),O([-.5,.1,-.3],[-1.02,.34,.42],[-.46,.06,.4],x(t,.8))])}function oe(){let e=new d(`#FFB24A`).multiplyScalar(1.25),t=new d(`#FFF1C2`).multiplyScalar(1.9),n=new d(`#FFD06A`).multiplyScalar(1.5),r=[b(E([[-1.7,-.1,.16,.13],[-1.15,-.04,.42,.3],[-.4,.06,.8,.6],[.3,.05,.84,.68],[.9,0,.5,.44]],7,e),-.6,.7,.55,1.2),E([[-1.5,-.42,.14,.07],[-.5,-.5,.5,.12],[.2,-.42,.42,.1]],5,x(e,.8))];for(let e of[-1,1])r.push(h(.2,.16,.34,t,[e*.5,.36,-.62],[0,e*.3,0])),r.push(O([e*.42,.52,-.2],[e*.95,1.5,1.25],[e*.5,.4,.6],n)),r.push(O([e*.72,.1,-.1],[e*1.7,.36,1.1],[e*.7,0,.6],n));return r.push(O([0,.62,-.5],[0,1.7,.7],[0,.6,.8],t)),y(r)}function se(){let e=new d(`#FFF6E4`),t=new d(`#5E1F33`),n=new d(`#FFD98A`).multiplyScalar(1.3);return y([b(E([[-.6,0,.6,.6],[-.3,0,.8,.8],[.3,0,.8,.8],[.6,0,.6,.6]],10,e),-.8,.8,1.25,.9,0),E([[-.7,0,.5,.5],[-.58,0,.63,.63]],10,t),E([[.58,0,.63,.63],[.7,0,.5,.5]],10,t),E([[-.73,0,.3,.3],[-.705,0,.47,.47]],10,n),E([[.705,0,.47,.47],[.73,0,.3,.3]],10,n),O([0,.76,-.5],[0,1.5,.1],[0,.76,.5],new d(`#FFE9EE`).multiplyScalar(1.15)),D([0,-.78,0],[0,-1.25,.12],.07,.02,n,4)])}function ce(){let e=new d(`#FFD25A`).multiplyScalar(1.15),t=new d(`#FF8FA8`).multiplyScalar(1.1),n=new d(`#5E1F33`),r=new d(`#FFE2A0`).multiplyScalar(1.45),i=new d(`#FFFBEA`).multiplyScalar(1.9),a=[b(E([[-2.3,-.12,.3,.22],[-1.5,0,.52,.4],[-.6,.18,.92,.78],[.25,.12,.95,.86],[.8,0,.6,.6]],8,e),-.7,.9,1.2,.92,0),E([[-2.05,-.72,.24,.08],[-1,-.86,.5,.14],[.1,-.7,.6,.16]],6,n),h(.9,.07,1.5,r,[0,-.7,-1],[.1,0,0]),h(.5,.26,.3,n,[0,.14,-2.3]),h(1.5,.2,.5,n,[0,.86,-.72],[.25,0,0])];for(let e of[-1,1]){a.push(h(.3,.3,.12,i,[e*.62,.52,-.95],[0,e*.5,0]));let n=[e*.45,.9,-.3],o=[e*.75,1.75,.5];a.push(D(n,o,.11,.07,r,5),D(o,[e*.6,2.6,1.2],.07,.02,r,4),D(o,[e*1.25,2.15,1.05],.06,.02,r,4)),a.push(O([e*.9,.5,-.4],[e*1.8,.95,1.2],[e*.92,0,.5],t)),a.push(O([e*.86,-.1,-.2],[e*1.55,-.3,1.3],[e*.8,-.5,.5],new d(`#FFF3F6`))),a.push(O([e*.3,.9,0],[e*.5,1.5,1.5],[e*.3,.8,.9],t))}return y(a)}function le(){let e=new d(`#FF8FA8`).multiplyScalar(1.15),t=new d(`#FFF3F6`).multiplyScalar(1.1);return y([O([0,.3,-.3],[0,1.7,1.9],[0,.1,1.2],e),O([0,0,-.3],[0,.1,2.5],[0,-.5,1.3],t),O([0,-.3,-.3],[0,-1.5,1.9],[0,-.6,1],e),O([-.2,0,-.2],[-1.2,.2,1.8],[-.3,0,1.2],t),O([.2,0,-.2],[1.2,.2,1.8],[.3,0,1.2],t)])}function ue(){let e=new d(`#FFFFFF`);return y([O([-.09,0,0],[.09,0,0],[.07,0,1.02],e),O([-.09,0,0],[.07,0,1.02],[-.07,0,1.02],e)])}function de(e,t){let n=e.length/3,o=new m(1,1),s=new i;s.index=o.index,s.setAttribute(`position`,o.getAttribute(`position`)),s.setAttribute(`aBase`,new a(e,3)),s.setAttribute(`aSeed`,new a(t,4));let c=new a(new Float32Array(n).fill(1e9),1);return s.setAttribute(`aLaunch`,c),s.instanceCount=n,{geo:s,mat:new l({transparent:!0,depthWrite:!1,blending:5,blendSrc:201,blendDst:205,uniforms:{uFog:g.uFog,uFogNear:g.uFogNear,uFogFar:g.uFogFar,uNow:{value:0},uFade:{value:1},uMove:{value:1},uWind:{value:new r(1,0,0)},uSize:{value:1}},vertexShader:`
attribute vec3 aBase;
attribute vec4 aSeed;
attribute float aLaunch;
uniform float uNow;
uniform float uMove;
uniform float uSize;
uniform vec3 uWind;
varying vec2 vP;
varying float vDist;
varying float vSeed;
varying float vAge;
void main() {
float age = uNow - aLaunch;
vAge = age;
vSeed = aSeed.z;
vP = position.xy * 2.0;
if (age < 0.0) {
gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
vDist = 0.0;
return;
}

float up = aSeed.y * (age - (1.0 - exp(-age * 0.8)) / 0.8);
vec3 c = aBase + vec3(0.0, up, 0.0) + vec3(uWind.x * aSeed.w, uWind.y * abs(aSeed.w), uWind.z * abs(aSeed.w)) * age;
c.x += sin(age * 0.55 + aSeed.z * 31.0) * 1.3 * uMove;
c.z += cos(age * 0.43 + aSeed.z * 17.0) * 1.3 * uMove;
vec4 mv = viewMatrix * vec4(c, 1.0);
float s = aSeed.x * uSize * smoothstep(0.0, 1.4, age);
mv.xy += position.xy * s * 2.0;
vDist = -mv.z;
gl_Position = projectionMatrix * mv;
}
`,fragmentShader:`
uniform vec3 uFog;
uniform float uFogNear;
uniform float uFogFar;
uniform float uNow;
uniform float uFade;
uniform float uMove;
varying vec2 vP;
varying float vDist;
varying float vSeed;
varying float vAge;
void main() {

vec2 p = vP * 2.0;
float y = clamp(p.y, -1.0, 1.0);
float w = mix(0.4, 0.66, smoothstep(-0.8, 0.35, y));
float crown = max(0.0, (y - 0.45) / 0.5);
w *= sqrt(max(0.0, 1.0 - crown * crown));
float body = (1.0 - smoothstep(w - 0.07, w + 0.02, abs(p.x))) * step(-0.85, p.y) * step(p.y, 0.95);
float flick = 1.0 + 0.08 * uMove * sin(uNow * 7.0 + vSeed * 40.0);

vec3 paper = mix(vec3(1.75, 1.2, 0.45), vec3(1.2, 0.5, 0.12), smoothstep(-0.85, 0.75, p.y));
paper = mix(paper, vec3(1.0, 0.36, 0.1), smoothstep(0.5, 1.0, p.y) * 0.6);
paper *= (1.0 - 0.25 * abs(p.x) / max(w, 0.05)) * flick;
float r = length(vP * vec2(1.0, 0.9) + vec2(0.0, 0.18));
float halo = max(0.0, 1.0 - r);
halo = halo * halo * 0.5;

float f = 0.55 * smoothstep(uFogNear, uFogFar * 1.6, vDist);
paper = mix(paper, uFog * 1.1 + vec3(0.25, 0.14, 0.02), f);
float a = body * uFade;
gl_FragColor = vec4(paper * a + vec3(1.0, 0.62, 0.2) * halo * flick * uFade, a);
}
`}),launch:c}}function fe(){return new l({transparent:!0,depthWrite:!1,side:2,blending:2,uniforms:{uT:{value:0},uDown:{value:0},uHeight:{value:24},uFade:{value:1},uMove:{value:1},uGain:{value:1}},vertexShader:`
attribute vec3 aUv;
attribute vec3 aAcross;
uniform float uT;
uniform float uDown;
uniform float uHeight;
uniform float uMove;
varying vec2 vUv;
varying float vDist;
varying float vLift;
varying float vHeld;
void main() {
vUv = aUv.xy;
vLift = aAcross.z;

float held = clamp(uDown * 1.6 - aUv.x * 0.0016, 0.0, 1.0);
held = held * held * (3.0 - 2.0 * held);
vec3 p = position;
p.y += aAcross.z + uHeight * aUv.z * aUv.y * (0.6 + 0.4 * held) + (1.0 - held) * 56.0;
vHeld = held;
float fold = sin(aUv.x * 0.105 - uT * 0.9) * 1.5 + sin(aUv.x * 0.041 + uT * 0.33) * 2.6;
p.xz += aAcross.xy * fold * (0.12 + aUv.y) * uMove;
vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0);
vDist = -mv.z;
gl_Position = projectionMatrix * mv;
}
`,fragmentShader:`
uniform float uT;
uniform float uFade;
uniform float uMove;
uniform float uGain;
varying vec2 vUv;
varying float vDist;
varying float vLift;
varying float vHeld;
void main() {
float u = vUv.x;
float v = clamp(vUv.y, 0.0, 1.0);
float t = uT * uMove;
float rays = 0.5 + 0.5 * sin(u * 2.1 + sin(u * 0.31 + t * 0.5) * 3.0);
rays = 0.3 + 0.7 * rays * (0.6 + 0.4 * sin(u * 0.63 - t * 1.2));
float hem = exp(-v * 11.0);
float body = pow(1.0 - v, 1.5);

vec3 col = mix(vec3(0.5, 0.3, 1.0), vec3(1.0, 0.36, 0.74), smoothstep(0.1, 0.8, v + 0.14 * sin(u * 0.047 + t * 0.21)));
col = mix(col, vec3(0.86, 0.94, 1.0), min(1.0, hem * 1.2));
float a = (body * rays * 0.6 + hem * 0.85) * uFade * uGain;

a *= (1.0 + 0.9 * (1.0 - vHeld)) * smoothstep(5.0, 16.0, vDist) * (1.0 - smoothstep(0.0, 60.0, vLift) * 0.6);
gl_FragColor = vec4(col * a, 1.0);
}
`})}function pe(e){return new l({transparent:!0,depthWrite:!1,blending:2,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4,uniforms:{uT:{value:0},uFade:{value:1},uMove:{value:1},uCharge:{value:0},uEdge:{value:e},uDown:{value:0}},vertexShader:`
attribute vec3 aUv;
varying vec3 vUv;
void main() {
vUv = aUv;
gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`,fragmentShader:`
uniform float uT;
uniform float uFade;
uniform float uMove;
uniform float uCharge;
uniform float uEdge;
uniform float uDown;
varying vec3 vUv;
void main() {
float u = vUv.x;
float v = vUv.y;
float t = uT * uMove;
float across = max(0.0, 1.0 - v * v);
float flow = 0.5 + 0.5 * sin(u * 0.33 - t * 2.4 + 2.0 * sin(v * 2.2 + u * 0.07));
float e = (abs(v) - uEdge) / 0.06;
float edge = exp(-e * e);
vec3 col = mix(vec3(0.52, 0.32, 1.0), vec3(1.0, 0.4, 0.76), 0.5 + 0.5 * sin(u * 0.05 + v * 1.4 + t * 0.4));


float a = across * across * (0.1 + 0.2 * flow * flow) * (1.0 + 0.7 * uCharge) + edge * (0.4 + 0.45 * uCharge);
col = mix(col, vec3(0.88, 0.95, 1.0), edge * 0.8 + uCharge * 0.25 * flow);

float laid = clamp(uDown * 2.2 - 0.6 - u * 0.0016, 0.0, 1.0);
gl_FragColor = vec4(col * a * vUv.z * uFade * laid, 1.0);
}
`})}function me(e,t){let n=[],c=[],u=[],d=(e,t,r,i,a=0,o=0,s=0)=>{n.push(...e,...t,...r),c.push(a,o,s),u.push(i,i,i)},f=[0,0,-.34],p=[0,0,.34],m=[0,.17,0];d(f,m,[-.15,0,0],.86),d(m,p,[-.15,0,0],.74),d(f,[.15,0,0],m,1),d(m,[.15,0,0],p,.9),d([-.05,0,-.26],[.05,0,-.26],[0,.46,-.68],.95),d([0,.46,-.68],[0,.36,-.9],[0,.38,-.62],.7),d([-.05,0,.26],[.05,0,.26],[0,.52,.74],.8);for(let e of[-1,1]){let t=[e*.1,.08,-.22],n=[e*.1,.08,.24],r=[e*.1,.13,0],i=[e*.98,.1,.06];d(t,i,r,e>0?1:.88,0,e,0),d(r,i,n,e>0?.82:.72,0,e,0)}let h=new i;h.setAttribute(`position`,new s(new Float32Array(n),3)),h.setAttribute(`aPart`,new s(new Float32Array(c),1)),h.setAttribute(`aShade`,new s(new Float32Array(u),1));let _=new Float32Array(e*4),v=new Float32Array(e*4),y=2654435769,b=()=>(y=Math.imul(y,1664525)+1013904223>>>0,y/4294967296);for(let n=0;n<e;n++){let e=n%t,r=b(),i=b()*Math.PI*2,a=Math.sqrt(b());_.set([e,r,Math.cos(i)*a,Math.sin(i)*a],n*4),v.set([b(),.8+b()*.7,b(),e===0?b()*.3:.2+b()*.8],n*4)}h.setAttribute(`aA`,new a(_,4)),h.setAttribute(`aB`,new a(v,4)),h.instanceCount=e;let x=()=>Array.from({length:6},()=>new o);return{geo:h,mat:new l({side:2,uniforms:{uFog:g.uFog,uFogNear:g.uFogNear,uFogFar:g.uFogFar,uT:{value:0},uRise:{value:0},uLeave:{value:0},uMove:{value:1},uSize:{value:1},uOrigin:{value:new r},uRibA:{value:x()},uRibB:{value:x()},uRibC:{value:x()}},vertexShader:`
attribute float aPart;
attribute float aShade;
attribute vec4 aA;
attribute vec4 aB;
uniform float uT;
uniform float uRise;
uniform float uLeave;
uniform float uMove;
uniform float uSize;
uniform vec3 uOrigin;
uniform vec4 uRibA[6];
uniform vec4 uRibB[6];
uniform vec4 uRibC[6];
varying vec3 vCol;
varying float vDist;
vec3 along(vec4 a, vec4 b, vec4 c, float q) {
float th = q / a.z + c.z;
float x = a.x + a.y * sin(th);
float y = a.w + b.x * sin(th * 1.37 + c.z * 2.0) + b.y * q;

float z = b.w == 0.0 ? b.z + a.y * cos(th) : b.z + b.w * q;
return vec3(x, y, -z);
}
void main() {
int k = int(aA.x + 0.5);
vec4 a = uRibA[k];
vec4 b = uRibB[k];
vec4 c = uRibC[k];
float q = fract(aA.y + uT * c.x / c.y) * c.y;
float ends = smoothstep(0.0, 0.07, q / c.y) * (1.0 - smoothstep(0.9, 1.0, q / c.y));
vec3 p0 = along(a, b, c, q);
vec3 fw = normalize(along(a, b, c, q + 2.0) - p0);
vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)));
vec3 up = cross(rt, fw);

vec3 ctr = uOrigin + p0 + (rt * aA.z + up * aA.w * 0.6) * c.w;
ctr.y += sin(uT * 1.7 + aB.x * 40.0) * 0.5 * uMove;

float on = smoothstep(aB.w, aB.w + 0.22, uRise);
ctr.y -= (1.0 - on) * (1.0 - on) * 46.0;
ctr.y += uLeave * uLeave * (60.0 + 70.0 * aB.x);
float size = aB.y * uSize * ends * on * (1.0 - smoothstep(0.55, 1.0, uLeave));

float beat = sin(uT * (6.0 + aB.x * 3.0) + aB.x * 50.0);
float ang = (0.12 + 0.7 * beat * uMove + 0.25 * (1.0 - uMove)) * aPart;
vec3 l = position;
if (aPart != 0.0) {
float x0 = 0.1 * aPart;
float dx = l.x - x0;
float cs = cos(ang);
float sn = sin(ang);
l.x = x0 + dx * cs;
l.y = l.y + abs(dx) * sn * sign(aPart) * sign(dx);
}
l *= size;
vec3 wp = ctr + rt * l.x + up * l.y - fw * l.z;

vec3 paper = aB.z < 0.4 ? vec3(1.0, 0.99, 0.97) : aB.z < 0.92 ? vec3(1.0, 0.52, 0.66) : vec3(1.0, 0.86, 0.56);

vCol = paper * mix(vec3(0.5, 0.56, 0.86), vec3(1.1), aShade * aShade);
vec4 mv = viewMatrix * vec4(wp, 1.0);
vDist = -mv.z;
gl_Position = projectionMatrix * mv;
}
`,fragmentShader:`
uniform vec3 uFog;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vCol;
varying float vDist;
void main() {
float f = 0.45 * smoothstep(uFogNear, uFogFar * 1.5, vDist);
gl_FragColor = vec4(mix(vCol, uFog, f), 1.0);
}
`})}}var A={value:new r(0,1020,-4400)},j=`
vec4 place(vec2 p) {
vec2 d = normalize(uAt.xz);
float drop = clamp(-p.y / 2120.0, 0.0, 0.98);
float rho = 3700.0 * (1.0 - pow(1.0 - drop, 0.5714) * 0.925);
float x = clamp(p.x, -0.92 * rho, 0.92 * rho);
float toward = p.y < 0.0 ? sqrt(max(0.0, rho * rho - x * x)) : 0.0;
vec3 wp = cameraPosition + uAt + vec3(-d.y, 0.0, d.x) * x - vec3(d.x, 0.0, d.y) * toward + vec3(0.0, p.y + (p.y < 0.0 ? 28.0 : 0.0), 0.0);
return projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;function he(e,t){let n=new m(e,t);return n.translate(0,t/2,0),n}function ge(e,t){let n=new l({transparent:!0,depthWrite:!1,blending:2,uniforms:{uAt:A,uT:{value:0},uPower:{value:0},uMove:{value:1}},vertexShader:`
uniform vec3 uAt;
${j}
varying vec2 vUv;
void main() {
vUv = uv;
gl_Position = place(position.xy);
}
`,fragmentShader:`
uniform float uT;
uniform float uPower;
uniform float uMove;
varying vec2 vUv;
void main() {
float x = (vUv.x - 0.5) * 2.0;
float t = uT * uMove;

float top = uPower * (0.72 + 0.2 * sin(t * 1.7) + 0.08 * sin(t * 4.3));
float y = vUv.y / max(0.05, top);
float wide = 0.05 + 0.62 * pow(clamp(y, 0.0, 1.0), 1.25);
float core = max(0.0, 1.0 - abs(x) / wide);

float jets = 0.55 + 0.45 * sin(x / wide * 7.0 + sin(vUv.y * 9.0 - t * 5.0) * 1.6 + t * 0.7);
float a = core * core * (1.0 - smoothstep(0.55, 1.05, y)) * (0.45 + 0.55 * jets);
a += exp(-dot(vec2(x * 3.2, vUv.y * 9.0), vec2(x * 3.2, vUv.y * 9.0))) * 1.6 * min(1.0, uPower * 2.0);
vec3 col = mix(vec3(1.9, 1.5, 0.75), vec3(1.5, 0.42, 0.08), smoothstep(0.0, 0.75, y));
col = mix(col, vec3(0.9, 0.12, 0.04), smoothstep(0.6, 1.0, y));
gl_FragColor = vec4(col * a * min(1.0, uPower * 3.0), 1.0);
}
`});return{geo:he(e,t),mat:n}}function _e(e,t){let n=new l({transparent:!0,depthWrite:!1,uniforms:{uAt:A,uT:{value:0},uGrow:{value:0},uGlow:{value:1},uMove:{value:1},uFade:{value:1}},vertexShader:`
uniform vec3 uAt;
${j}
varying vec2 vUv;
void main() {
vUv = uv;
gl_Position = place(position.xy);
}
`,fragmentShader:`
uniform float uT;
uniform float uGrow;
uniform float uGlow;
uniform float uMove;
uniform float uFade;
varying vec2 vUv;
float billow(vec2 p) {
return sin(p.x) * sin(p.y) + 0.5 * sin(p.x * 2.3 + 1.7) * sin(p.y * 2.1 + 0.6) + 0.25 * sin(p.x * 4.7 + 0.3) * sin(p.y * 5.3 + 2.1);
}
void main() {
float x = (vUv.x - 0.5) * 2.0;
float t = uT * uMove;
float y = vUv.y / max(0.04, uGrow);

float wide = 0.16 + 0.3 * y + 0.4 * smoothstep(0.55, 1.0, y);
float b = billow(vec2(x * 5.0 + sin(y * 3.0) * 0.6, vUv.y * 11.0 - t * 0.55));
float edge = wide * (0.82 + 0.16 * b);
float in_ = 1.0 - smoothstep(edge - 0.1, edge, abs(x));
float head = 1.0 - smoothstep(0.86 + 0.06 * b, 1.0, y);
float a = in_ * head;

float lit = exp(-vUv.y * 5.5) * 1.5 + max(0.0, 0.5 - abs(x) / wide) * exp(-vUv.y * 2.4) * 0.9;
vec3 smoke = mix(vec3(0.16, 0.085, 0.1), vec3(0.34, 0.2, 0.2), 0.5 + 0.5 * b);
vec3 col = smoke + vec3(1.5, 0.52, 0.12) * lit * uGlow * (0.75 + 0.25 * b);
gl_FragColor = vec4(col, a * 0.92 * uFade);
}
`});return{geo:he(e,t),mat:n}}function ve(e){let t=[],n=[];for(let e=0;e<=5;e++)t.push(e/5,-1,0,e/5,1,0);for(let e=0;e<5;e++)n.push(e*2,e*2+1,e*2+2,e*2+1,e*2+3,e*2+2);let r=new i;r.setAttribute(`position`,new s(new Float32Array(t),3)),r.setIndex(n);let o=new Float32Array(e*4),c=1374496523,u=()=>(c=Math.imul(c,1664525)+1013904223>>>0,c/4294967296);for(let t=0;t<e;t++){let e=(u()-.5)*2;o.set([e*(90+u()*190),105+u()*130,8+u()*4,u()],t*4)}return r.setAttribute(`aArc`,new a(o,4)),r.instanceCount=e,{geo:r,mat:new l({transparent:!0,depthWrite:!1,side:2,blending:2,uniforms:{uAt:A,uT:{value:0},uPower:{value:0},uWidth:{value:16}},vertexShader:`
attribute vec4 aArc;
uniform float uT;
uniform float uPower;
uniform float uWidth;
varying float vK;
varying float vAge;
uniform vec3 uAt;
${j}
varying float vOn;
vec2 arc(float t) {
return vec2(aArc.x * t, aArc.y * t - 34.0 * t * t);
}
void main() {

float cycle = uT / aArc.z + aArc.w;
float t = fract(cycle) * aArc.z;
float born = (floor(cycle) - aArc.w) * aArc.z;
vOn = step(0.0, born) * step(0.02, uPower);
vK = position.x;
vAge = t / aArc.z;
float tt = max(0.0, t - position.x * 0.9);
vec2 p = arc(tt);
vec2 v = normalize(vec2(aArc.x, aArc.y - 68.0 * tt) + vec2(0.0001));
p += vec2(-v.y, v.x) * position.y * uWidth * (1.0 - position.x) * (1.0 - 0.5 * vAge);
gl_Position = place(p);
}
`,fragmentShader:`
varying float vK;
varying float vAge;
varying float vOn;
void main() {

vec3 col = mix(vec3(2.0, 1.5, 0.7), vec3(1.2, 0.2, 0.04), clamp(vK * 0.9 + vAge * 0.7, 0.0, 1.0));
float a = (1.0 - vK) * (1.0 - vK) * (1.0 - smoothstep(0.75, 1.0, vAge)) * vOn;
gl_FragColor = vec4(col * a, 1.0);
}
`})}}function ye(e,t){let n=[],r=[],i=[];for(let a=0;a<e;a++){let o=e===1?0:(a/(e-1)-.5)*2,s=n.length/3,c=t*(.62+.38*Math.abs(Math.sin(a*2.4+1)));for(let e=0;e<=14;e++){let t=e/14,i=t*c,s=o*(30+i*.5)+Math.sin(t*7+a*1.9)*60*t,l=22+46*t;n.push(s-l,-i,0,s+l,-i,0),r.push(t,-1,a,t,1,a)}for(let e=0;e<14;e++)i.push(s+e*2,s+e*2+2,s+e*2+1,s+e*2+1,s+e*2+2,s+e*2+3)}let a=new u;return a.setAttribute(`position`,new s(new Float32Array(n),3)),a.setAttribute(`aUv`,new s(new Float32Array(r),3)),a.setIndex(i),{geo:a,mat:new l({transparent:!0,depthWrite:!1,side:2,blending:2,uniforms:{uAt:A,uT:{value:0},uFlow:{value:0},uMove:{value:1},uFade:{value:1}},vertexShader:`
attribute vec3 aUv;
uniform vec3 uAt;
${j}
varying vec3 vUv;
void main() {
vUv = aUv;
gl_Position = place(position.xy);
}
`,fragmentShader:`
uniform float uT;
uniform float uFlow;
uniform float uMove;
uniform float uFade;
varying vec3 vUv;
void main() {
float u = vUv.x;

float reach = uFlow * (0.75 + 0.25 * sin(vUv.z * 3.1 + 0.7));
float behind = reach - u;
float on = smoothstep(0.0, 0.03, behind);
float head = exp(-behind * behind * 500.0);
float core = exp(-vUv.y * vUv.y * 5.0);
float pulse = 0.7 + 0.3 * sin(u * 34.0 - uT * 2.6 * uMove + vUv.z * 2.0);
vec3 col = mix(vec3(1.7, 0.62, 0.12), vec3(2.0, 1.5, 0.7), head + core * core * 0.35);
gl_FragColor = vec4(col * core * (on * pulse * (1.0 - 0.45 * u) + head) * uFade, 1.0);
}
`})}}var be=new Set([`stag`,`fleet`,`aurora`,`herd`,`eruption`,`wyrm`,`dragon`,`cranes`]),M=220,xe=520,N=150,P=new d(`#DDEBFF`),Se=new d(`#EFE6FF`),Ce=new d(`#B9A6FF`),we=new d(`#E4EEFF`),Te=new d(`#8FB4FF`),F=new d(`#BFD9FF`),I=new d(`#FFD9A0`),L=new d(`#FFB84A`),Ee=new d(`#FF8FA8`),De=new d(`#9A6BFF`),R=new d(`#FF63B8`),z=new d(`#FF6A1E`),B=new d(`#FFC66A`),Oe=new d(`#FFE9B4`),V=[new d(`#FF7A2E`).multiplyScalar(1.6),new d(`#FFC25A`).multiplyScalar(1.6),new d(`#E23A12`).multiplyScalar(1.4)],ke=[new d(`#FFB7C8`),new d(`#FFF3F6`),new d(`#FF8FA8`)],Ae=[new d(`#FFC24A`),new d(`#FF8FA8`),new d(`#FFF1D6`),new d(`#FFA63A`)],je=new r(0,1,0),H=new r(1,0,0),Me=new r(0,0,-1),Ne=new r(0,0,1),U=new p,W=new p,G=new p,K=new r,q=new r,J=new r,Y=new r,X=e=>e<0?0:e>1?1:e,Z=e=>{let t=X(e);return t*t*(3-2*t)},Q=e=>e-Math.floor(e),$=(e,t)=>Q(Math.sin(e*127.1+t*311.7)*43758.5453),Pe=40,Fe=class{constructor(t){e(this,`kit`,void 0),e(this,`root`,new f),e(this,`look`,{key:``,name:``,phase:0,k:0,peak:0,x:0,y:0,z:0,side:1,kind:``,ahead:0}),e(this,`live`,!1),e(this,`tSaid`,0),e(this,`tOver`,0),e(this,`kIn`,0),e(this,`kExit`,0),e(this,`puff`,0),e(this,`stride`,-1),e(this,`lastN`,0),e(this,`riding`,0),e(this,`rz`,0),e(this,`kOut`,0),e(this,`off`,0),e(this,`own`,[]),e(this,`chain`,new Float32Array(120)),e(this,`stag`,null),e(this,`herd`,null),e(this,`plates`,null),e(this,`wyrmHead`,null),e(this,`drums`,null),e(this,`dragonHead`,null),e(this,`dragonTail`,null),e(this,`links`,null),e(this,`fleet`,null),e(this,`aurora`,null),e(this,`cranes`,null),e(this,`erupt`,null),e(this,`coneAz`,7),this.kit=t}owns(e){return be.has(e)}setCourse(e){this.reset()}setConeBearing(e){this.coneAz=e}reset(){this.live=!1,this.tSaid=0,this.tOver=0,this.puff=0,this.stride=-1,this.lastN=0,this.riding=0,this.fleet&&(this.fleet.said=!1),this.hide()}hide(){for(let e of this.own)e.visible=!1}add(e,t){return e.frustumCulled=!1,e.renderOrder=t,e.visible=!1,this.root.add(e),this.own.push(e),e}cost(){let e=0,t=0;for(let n of this.own){if(!n.visible)continue;e++;let r=n.geometry,i=r.index?Math.min(r.index.count,r.drawRange.count):Math.min(r.getAttribute(`position`).count,r.drawRange.count);t+=i/3*(r.instanceCount!==void 0&&Number.isFinite(r.instanceCount)?r.instanceCount:1)}return{draws:e,tris:t}}update(e){this.hide(),this.live=!1;let t=e.sim,n=t?.legend;if(!t||!n||e.mode!==`run`||!be.has(n.key)||n.key===`fleet`&&e.course.kit?.id===`gullhaven`)return;let r=e.s;if(r.z<n.z0-xe||r.z>n.z1+N)return;let i=t.lg;i.phase===0&&(this.tSaid=0,this.tOver=0,this.fleet&&(this.fleet.said=!1)),i.phase>=1&&(this.tSaid+=e.dt),i.phase>=3&&(this.tOver+=e.dt),this.kIn=i.phase===0?0:i.phase===1?X((r.z-(n.z0-M))/M):1,this.kExit=X((r.z-n.z1)/N),this.puff+=e.dt;let a=e.dt>0&&this.puff>=.07;a&&(this.puff=0);let o=this.look;if(o.key=n.key,o.name=n.name,o.phase=i.phase,o.side=n.side,o.kind=n.kind,o.k=X((r.z-(n.z0-M))/(n.z1+N-(n.z0-M))),o.peak=i.phase===2?.35+.65*Math.sin(Math.PI*X((r.z-n.z0)/Math.max(1,n.z1-n.z0))):i.phase===1?.35*this.kIn:.35*(1-this.kExit),this.focus(e,r.x+n.side*6,r.y+4,r.z+40),n.kind===`runner`){if(i.phase===0||!n.path)return;this.runner(e,n),n.key===`stag`?this.stageStag(e,n,a):n.key===`herd`?this.stageHerd(e,n,a):n.key===`wyrm`?this.stageWyrm(e,n,a):this.stageDragon(e,n,a)}else n.key===`fleet`?this.stageFleet(e,n):n.key===`aurora`?this.stageAurora(e,n,a):n.key===`eruption`?this.stageEruption(e,a):n.key===`cranes`&&this.stageCranes(e,n,a);this.live=!0}shot(){return this.live?this.look:null}focus(e,t,n,r){this.look.x=t,this.look.y=n,this.look.z=-r,this.look.ahead=r-e.s.z}runner(e,t){let n=e.s,r=e.sim.lg;if(r.phase===1){let e=1-this.kIn;this.rz=n.z+18+46*e*e}else this.rz=Math.max(r.phase===2?r.head:t.z1,n.z+18);this.kOut=X((this.rz-(t.z1-6))/100);let i=1-Z(this.kIn);this.off=t.side*(22*i*i+34*Z(this.kOut)*this.kOut)}lineX(e,n,r){return n.path?t(e,n.path,r):e.safeX(r)}deerPools(e){let t=re(e),n=e?ie(.94,1.5):ie(.74,2),r=e?1:16;return{torso:this.kit.pool(t.torso,r,n),head:this.kit.pool(t.head,r,n),upper:this.kit.pool(t.upper,r*4,n),lower:this.kit.pool(t.lower,r*4,n),mat:n}}deer(e,t,n,r,i,a,o,s,c,l,u=0){let d=(s>0?o:.12)*Math.PI*2,f=t.ground(n,r),p=Math.atan((t.ground(n,r+1.5)-t.ground(n,r-1.5))/3),m=s*(.16+.26*Math.max(0,-Math.sin(d)))*a,h=p*.8+s*.11*Math.cos(d),g=f+u+k.stand*a*.93+m;U.setFromAxisAngle(je,-i),W.setFromAxisAngle(H,h).premultiply(U),e.torso.put(n,g,r,W,a,a,a,c,l),K.set(k.neck[0],k.neck[1],k.neck[2]).multiplyScalar(a).applyQuaternion(W),G.setFromAxisAngle(H,h*.4+s*.07*Math.sin(d+.6)).premultiply(U),e.head.put(n+K.x,g+K.y,r-K.z,G,a,a,a,c,l*1.08);for(let t=0;t<4;t++){let i=t<2,o=t%2==0?-1:1,s=i?k.front:k.hind,u=d+(i?0:Math.PI)+o*.36,f=Math.sin(u),p=Math.max(0,Math.cos(u)),m=i?.12+.78*f:-.16+.7*f,h=i?m-.1-1.25*p:m+.42-1.25*p;K.set(s[0]*o,s[1],s[2]).multiplyScalar(a).applyQuaternion(W);let _=n+K.x,v=g+K.y,y=r-K.z;G.setFromAxisAngle(H,m).premultiply(U),e.upper.put(_,v,y,G,a,a,a,c,l),q.set(0,-k.upper*a,0).applyQuaternion(G),G.setFromAxisAngle(H,h).premultiply(U),e.lower.put(_+q.x,v+q.y,y-q.z,G,a,a,a,c,l)}}stageStag(e,t,n){let r=this.stag??(this.stag=this.deerPools(!0)),i=e.course,a=+!e.reduced,o=2.8,s=this.rz,c=(1-Z(this.kOut*2))*i.halfWidth(s)*.42,l=e=>c*Math.sin(e/34),u=this.lineX(i,t,s)+this.off+l(s),d=Math.atan2(this.lineX(i,t,s+3)+l(s+3)-this.lineX(i,t,s-3)-l(s-3)+t.side*3.4*Z(this.kOut),6),f=(1-Z((this.kOut-.5)/.5))*Z(this.kIn*5+ +(e.sim.lg.phase>1));r.mat.uniforms.uAlpha.value=f;let p=Q(s/12);this.deer(r,i,u,s,d,o,p,a,e.low?Te:we,e.low?1.45:1.7,.6*this.kOut*a*Math.max(0,-Math.sin(p*6.283)));let m=i.ground(u,s),h=m+k.stand*o;e.kit.glow(u,h+.6,s+.5,15,F,.44*f,0,1.25),e.kit.glow(u,h+5.6,s-2,4,P,.8*f*(.8+.2*a*Math.sin(e.time*7)),2),e.kit.decal(i,u,s,7,9,F,.5*f,0);let g=Math.floor(s/12),v=t.z0-M;for(let n=1;n<=(e.low?6:10);n++){let r=(g-n+1)*12-2.2;if(r<v||r<e.s.z+6||r>t.z1+20)continue;let a=this.lineX(i,t,r)+l(r),o=1-n/11;e.kit.decal(i,a-.8,r,2.1,3.2,P,1.7*o,0),e.kit.decal(i,a+.8,r+1.6,2.1,3.2,P,1.7*o,0),n<2&&e.kit.decal(i,a,r+.8,4.5+n*1.5,4.5+n*1.5,F,.7*o,1)}_(u,h+1,-s,.8,.9,1,17,1.7*f),_(u,m+.8,-(s-12*1.2),.85,.92,1,9,.9*f),e.dt>0&&g!==this.stride&&(this.stride=g,a&&(e.particles.burst(K.set(u,m+.2,-s),.55,e.low?6:14,Y.set(0,1,-12)),e.particles.sparkle(K,P,e.low?3:7,3.2,.6,.22,null,.6))),n&&a&&f>.3&&e.particles.sparkle(K.set(u,h+1.9,-(s+1.6)),P,2,1.2,.8,.16,Y.set(0,0,-e.s.speed*.8),.2),this.focus(e,u,h+1.5,s)}stageHerd(e,t,n){let r=this.herd??(this.herd=this.deerPools(!1)),i=e.course,a=+!e.reduced,o=w(e.tier,[6,10,14,16]),s=(1-Z((this.kOut-.45)/.55))*Z(this.kIn*4+ +(e.sim.lg.phase>1));r.mat.uniforms.uAlpha.value=s;let c=e.low?20:27,l=0,u=0;for(let d=0;d<o;d++){let f=d%2==0?t.side:-t.side,p=d===0?c:$(d,1)*(c-5)+a*2.5*Math.sin(e.time*.7+d*2.1),m=this.rz+Math.max(0,p)+2,h=i.halfWidth(m),g=Math.max(3.8,h*(.52+.74*$(d,2))),v=i.safeX(m)+f*g+this.off*(.5+$(d,5)),y=d===0?3:2+.7*$(d,3),b=Math.atan2(i.safeX(m+3)-i.safeX(m-3)+t.side*3*Z(this.kOut),6),x=Q(m/(6.2+1.6*$(d,4))+$(d,6));this.deer(r,i,v,m,b,y,x,a,d%3==0?P:Se,1.8+.3*$(d,7));let S=i.ground(v,m);e.kit.decal(i,v,m,3.2*y,4.2*y,Se,.6*s,0),(!e.low||d<3)&&e.kit.glow(v,S+1.5*y,m+.4,5.2*y,Ce,.3*s,0,1.2),e.low||e.kit.glow(v,S+1.65*y,m-1.5*y,1.1*y*(.7+.3*Math.sin(x*6.283)),P,.4*s,0,1.6),d===0?(l=v,u=S+3,e.kit.glow(v,S+4.7*y*.6+1.2,m-1,2.8,I,.8*s,2),_(v,S+2,-m,.8,.76,1,18,1.7*s)):(d===1||d===2)&&_(v,S+2,-m,.8,.76,1,15,1.3*s),n&&a&&d===Math.floor(e.time*9)%o&&s>.3&&e.particles.burst(K.set(v,S+.2,-m),.4,6,Y.set(0,1,-10))}this.focus(e,l,u,this.rz+c*.6)}lay(e,t,n,r,i,a){for(let o=0;o<n;o++){let n=r-o*i,s=this.lineX(e,t,n)+this.off;a(o,s,e.ground(s,n),n)}}along(e,t,n){let r=this.chain,i=Math.max(0,e-1)*3,a=Math.min(t-1,e+1)*3;return J.set(r[i]-r[a],r[i+1]-r[a+1],-(r[i+2]-r[a+2])),J.lengthSq()<1e-6?n.identity():n.setFromUnitVectors(Me,J.normalize())}stageWyrm(e,t,n){let r=this.plates??(this.plates=this.kit.pool(ae(),Pe,this.kit.lit)),i=this.wyrmHead??(this.wyrmHead=this.kit.pool(oe(),1,this.kit.lit)),a=e.course,o=+!e.reduced,s=w(e.tier,[14,22,30,34]),c=30/s,l=2.2,u=e.time*o,d=-9*(1-Z(this.kIn*2.2))-11*Z(this.kOut*1.3),f=this.chain,p=this.kOut>.05;this.lay(a,t,s,this.rz+30,c,(e,t,n,r)=>{let i=Math.min(4.4,a.halfWidth(r)-1.6)*Math.sin(r*.2+u*1.5)*Math.min(1,.3+e/5),o=n+d+1.7+4.3*Math.sin(r*.16-u*2.3);!p&&e<5&&(o=Math.max(o,n+d+3.6-e*.7)),f[e*3]=t+i,f[e*3+1]=o,f[e*3+2]=r});let m=.9+.1*o*Math.sin(e.time*11),h=0;for(let t=0;t<s;t++){let u=f[t*3],d=f[t*3+1],p=f[t*3+2],g=a.ground(u,p),v=d-g;this.along(t,s,W);let y=l*(1-.6*(t/s)**1.7);t===0?i.put(u,d,p,W,l*1.3,l*1.3,l*1.3,Oe,1.5):v>-2.2*y&&r.put(u,d,p,W,y,y,y*Math.max(1,c*1.5/(1.32*y)),Oe,1.35+.25*Math.sin(t*.9-e.time*5*o)),v>-.5&&t%(e.low?5:3)==0&&e.kit.glow(u,d+.6,p,y/l*6.5,z,.3*m,0,1.3),t>0&&f[(t-1)*3+1]-a.ground(f[(t-1)*3],f[(t-1)*3+2])>0!=v>0&&(e.kit.decal(a,u,p,6,6,B,.7,1),e.kit.glow(u,g+1.3,p,3.4,B,.8*m,3),n&&o&&e.particles.sparkle(K.set(u,g+.4,-p),V[t%3],e.low?2:5,4.5,.7,.2,Y.set(0,2,-8),1.3),h<2&&(h++,_(u,g+1.5,-p,1,.5,.16,12,.9)))}let g=f[0],v=f[1],y=f[2];if(v>a.ground(g,y)-2){for(let t=0;t<(e.low?3:6);t++){let n=.5+.5*Math.sin(e.time*9*o+t*1.9);e.kit.glow(g+($(t,9)-.5)*2.4,v+1.6+.5*t*n,y-.8-t*1.5,3.4-t*.3,t<2?B:z,(1-t*.12)*m,3,.9,.35*($(t,3)-.5))}e.kit.glow(g,v+.6,y+1.2,11,z,.5*m,0),e.kit.glow(g,v+.9,y+2.4,2.6,B,1.3,2),_(g,v+1,-y,1,.55,.18,20,1.3),n&&o&&(e.particles.sparkle(K.set(g,v+1.4,-(y-2)),V[1],e.low?2:5,3.2,.9,.2,Y.set(0,0,-e.s.speed*.9),.8),e.particles.flakes(f[(s>>1)*3],f[(s>>1)*3+1]+1,-f[(s>>1)*3+2],V,e.low?1:3,2.5,.6,.13))}let b=(s>>1)*3;_(f[b],Math.max(f[b+1],a.ground(f[b],f[b+2]))+1.5,-f[b+2],1,.5,.16,16,.9),this.focus(e,g,v+1,y)}stageDragon(e,t,n){let r=this.drums??(this.drums=this.kit.pool(se(),Pe,this.kit.lit)),i=this.dragonHead??(this.dragonHead=this.kit.pool(ce(),1,this.kit.lit)),a=this.dragonTail??(this.dragonTail=this.kit.pool(le(),1,this.kit.lit)),o=this.links??(this.links=this.kit.pool(ue(),40,this.kit.lit)),s=e.course,c=+!e.reduced,l=w(e.tier,[13,20,25,29]),u=27/(l-1),d=e.low?2.3:2.1,f=e.time*c,p=1-Z(this.kIn),m=15*p*p+52*this.kOut*this.kOut,h=1-Z((this.kOut-.62)/.38),g=this.chain;this.lay(s,t,l,this.rz+27+70*this.kOut*this.kOut,u,(e,t,n,r)=>{let i=Math.min(9,s.halfWidth(r)*.55+3);g[e*3]=t+i*Math.sin(r*.15-f*1.1)*Math.min(1,.35+e/5),g[e*3+1]=n+7+m+2.3*Math.sin(r*.27-f*2)+(e===0?.6:0),g[e*3+2]=r});let v=t=>1.22+.1*c*Math.sin(e.time*6+t*2.4);for(let t=0;t<l;t++){let n=g[t*3],c=g[t*3+1],p=g[t*3+2];if(this.along(t,l,W),t===0){let t=d*1.3*h;i.put(n,c,p,W,t,t,t,null,1.15),e.kit.glow(n,c+.6,p+1.4,3.2,I,1.2*h,2),e.kit.glow(n,c,p,12,L,.4*h,0),_(n,c-.5,-p,1,.72,.3,24,1.4*h);for(let r of[-1,1]){K.set(r*.5*t,-.25*t,-2.1*t).applyQuaternion(W);let i=n+K.x,a=c+K.y,s=p-K.z,l=e.low?4:7;for(let e=0;e<l;e++){let t=.45*Math.sin(f*4.2-e*.85+r);q.set(r*(.75-e*.07),.32*t+.12*(e-2),1).normalize(),q.applyQuaternion(W),G.setFromUnitVectors(Ne,J.copy(q));let n=1.25*d;o.put(i,a,s,G,2.4*(1-e/(l+2))*h,1,n,e%2?Ee:I,1.35),i+=q.x*n,a+=q.y*n,s-=q.z*n}}}else if(t===l-1){let e=d*1.5*h;a.put(n,c,p,W,e,e,e,null,1.2)}else{let i=d*(.74+.36*Math.sin(t/(l-1)*Math.PI))*h;r.put(n,c,p,W,i,i,i*Math.max(1,u/(1.3*i)),Ae[t%Ae.length],v(t)),t%(e.low?4:2)==0&&e.kit.glow(n,c,p,5.2*i,t%4==1?Ee:L,.3*h,0),(t===Math.floor(l/3)||t===Math.floor(2*l/3))&&_(n,c-.5,-p,1,.66,.34,20,1.1*h),t%3==1&&e.kit.decal(s,n,p,6.5,7.5,L,.36*h*(1-X(m/30)),0)}}if(n&&h>.2){let t=(1+Math.floor(Math.random()*(l-1)))*3;e.particles.flakes(g[t],g[t+1]-.6,-g[t+2],ke,e.low?1:3,1.6,1.4,.17);let n=(l-1)*3;e.particles.flakes(g[n],g[n+1],-g[n+2],ke,e.low?1:2,1.2,1,.17)}this.focus(e,g[0],g[1],g[2])}buildFleet(e,t){let n=1300,r=new Float32Array(n*3),i=new Float32Array(n*4),a=new Float32Array(n*2),o=(e.seed^20973)>>>0||1,s=()=>(o=Math.imul(o,1664525)+1013904223>>>0,o/4294967296),l=t.z1-t.z0;for(let o=0;o<n;o++){let n=s()<.56?t.side:-t.side,c=s(),u=s(),d=u<.52?t.z0-60+s()*(l+150):u<.84?t.z1+20+s()*400:t.z0-40+s()*(l+420),f=e.halfWidth(d)+(u<.52?5+c*c*48:u<.84?6+c*130:40+c*190),p=e.centerX(d)+n*f;r[o*3]=p,r[o*3+1]=e.ground(p,d)+.6,r[o*3+2]=-d,i.set([1.5+s()*1.7,3.4+s()*3.8,s(),-n*(.3+s()*.7)],o*4),a[o*2]=d-(t.z0-M)+f*.35,a[o*2+1]=s()}let u=this.fleet,d=de(r,i);return u?(u.field.geo.dispose(),u.mesh.geometry=d.geo,u.mesh.material=d.mat,u.field.mat.dispose(),u.field=d,u.at=a,u.made=e,u.said=!1,u):{field:d,mesh:this.add(new c(d.geo,d.mat),6),n,at:a,made:e,said:!1}}stageFleet(e,t){let n=e.course;this.fleet&&this.fleet.made===n||(this.fleet=this.buildFleet(n,t));let r=this.fleet;if(e.sim.lg.phase===0)return;if(!r.said){r.said=!0;let e=r.field.launch.array;for(let t=0;t<r.n;t++)e[t]=this.tSaid+Math.max(0,r.at[t*2]/95-1.2)+r.at[t*2+1]*2.6;r.field.launch.needsUpdate=!0}let i=r.field.mat.uniforms,a=e.s,o=Z(this.kExit*1.1);r.field.geo.instanceCount=w(e.tier,[170,620,1100,1300]),i.uNow.value=this.tSaid,i.uMove.value=+!e.reduced,i.uSize.value=e.low?2:1.25,i.uFade.value=1-o,i.uWind.value.set(1.5+1.5*o,1.6*o,-.4-1.2*o),r.mesh.visible=!0;let s=Z(this.tSaid/5)*(1-o),c=Math.floor(a.z/26)*26;for(let r=0;r<(e.low?5:9);r++){let i=c+r*26;if(i<t.z0-60||i>t.z1+380)continue;let a=s*Z((this.tSaid-(i-(t.z0-M))/95)/2.5);for(let t of[-1,1]){let o=n.centerX(i)+t*(n.halfWidth(i)+2+8*$(r+c,t+2));e.kit.decal(n,o,i+13*$(r+c,t+5),22,28,L,.3*a,0)}}for(let e of[-1,1]){let t=a.z+34,r=n.centerX(t)+e*(n.halfWidth(t)+12);_(r,n.ground(r,t)+9,-t,1,.68,.3,46,1.5*s)}this.focus(e,n.centerX(a.z+90)+t.side*(n.halfWidth(a.z+90)+24),a.y+12+14*s,a.z+90)}buildAurora(e,r){let i=r.path,a=Math.max(2,Math.floor((i.z1-i.z0)/4)+1),o=(a-1)*4,l=[{off:r.side*(n+1.1),h:1},{off:r.side*12,h:1.55},{off:-r.side*15,h:1.25}],d=[0,.1,.42,1],f=[],p=[],m=[],h=[],g=0;l.forEach((n,r)=>{let s=f.length/3;for(let s=0;s<a;s++){let a=i.z0+s*4,c=t(e,i,a)+n.off,l=t(e,i,a+2)-t(e,i,a-2),u=Math.hypot(l,4),h=64*(1-Z(Math.min(s*4,o-s*4)/46))**2,g=e.ground(c,a)-.25;for(let e of d)f.push(c,g,-a),p.push(s*4+r*37,e,n.h),m.push(4/u,l/u,h)}let c=d.length;for(let e=0;e<a-1;e++)for(let t=0;t<c-1;t++)h.push(s+e*c+t,s+(e+1)*c+t,s+e*c+t+1,s+e*c+t+1,s+(e+1)*c+t,s+(e+1)*c+t+1);r===0&&(g=h.length)});let _=new u;_.setAttribute(`position`,new s(new Float32Array(f),3)),_.setAttribute(`aUv`,new s(new Float32Array(p),3)),_.setAttribute(`aAcross`,new s(new Float32Array(m),3)),_.setIndex(h);let v=3.3,y=[],b=[],x=[],S=[-1,-.5,0,.5,1];for(let n=0;n<a;n++){let r=i.z0+n*4,a=t(e,i,r),s=Z(Math.min(n*4,o-n*4)/30);for(let t of S){let i=a+t*v;y.push(i,e.ground(i,r)+.14,-r),b.push(n*4,t,s)}}for(let e=0;e<a-1;e++)for(let t=0;t<4;t++)x.push(e*5+t,e*5+t+1,(e+1)*5+t,e*5+t+1,(e+1)*5+t+1,(e+1)*5+t);let C=new u;C.setAttribute(`position`,new s(new Float32Array(y),3)),C.setAttribute(`aUv`,new s(new Float32Array(b),3)),C.setIndex(x);let w=this.aurora;if(w)return w.curtain.geometry.dispose(),w.lane.geometry.dispose(),w.curtain.geometry=_,w.lane.geometry=C,w.made=e,w.one=g,w;let ee=fe(),T=pe(n/v);return{curtain:this.add(new c(_,ee),6),lane:this.add(new c(C,T),5),cm:ee,lm:T,made:e,one:g}}stageAurora(e,r,i){if(!r.path)return;let a=e.course;this.aurora&&this.aurora.made===a||(this.aurora=this.buildAurora(a,r));let o=this.aurora,s=e.sim.lg,c=e.s;if(s.phase===0)return;let l=+!e.reduced,u=s.phase>=2?(e.sim.tick-s.t0)/60:0,d=Math.min(1.3,this.kIn*.72+u*.3)*(1-Z(this.tOver/3.2)),f=1-Z(this.kExit*1.15),p=o.cm.uniforms;p.uT.value=e.time,p.uDown.value=d,p.uMove.value=l,p.uFade.value=f*Z(this.tSaid/.8),p.uHeight.value=e.low?22:27,p.uGain.value=(e.low?1.25:1)*(1+.9*(1-X(d))),o.curtain.geometry.setDrawRange(0,e.low?o.one:1/0),o.curtain.visible=!0;let m=X(s.n/100);if(e.dt>0){let t=+(s.n>this.lastN);this.lastN=s.n,this.riding+=(t-this.riding)*Math.min(1,e.dt*7)}let h=o.lm.uniforms;h.uT.value=e.time,h.uMove.value=l,h.uFade.value=f,h.uDown.value=d,h.uCharge.value=Math.max(m*.6,this.riding),o.lane.visible=!0;let g=r.path,v=w(e.tier,[8,14,20,24]),y=Math.floor(c.z/7)*7;for(let r=0;r<v;r++){let i=y+10+r*7;if(i<g.z0+4||i>g.z1-4)continue;let o=i/7,s=Q(e.time*.32*(l?1:.2)+$(o,1)),c=t(a,g,i)+($(o,2)-.5)*2*n,u=X(d*2.2-.6-(i-g.z0)*.0016);e.kit.glow(c,a.ground(c,i)+.3+s*6,i,.9+.7*$(o,3),r%3==0?P:r%3==1?R:De,1.1*(1-s)*f*u,2)}for(let e of[24,62]){let n=Math.min(g.z1,Math.max(g.z0,c.z+e)),i=t(a,g,n)+r.side*3;_(i,a.ground(i,n)+4,-n,.62,.36,1,26,1.5*f*X(d))}this.riding>.02&&(_(c.x,c.y+1.4,-c.z,1,.5,.9,9,1.3*this.riding),e.kit.glow(c.x,c.y+.9,c.z,5.5,R,.16*this.riding,0),e.kit.decal(a,c.x,c.z,5,7,P,.3*this.riding,0),i&&l&&e.particles.sparkle(K.set(c.x,c.y+.5,-c.z),Math.random()<.5?R:De,e.low?1:3,2.2,.6,.18,Y.set(c.vx,c.vy,-c.vz),.9));let b=Math.min(g.z1,Math.max(g.z0,c.z+46)),x=t(a,g,b)+r.side*n;this.focus(e,x,a.ground(x,b)+7,b)}buildEruption(){let e=_e(2100,2900),t=ge(900,1250),n=ve(44),r=ye(7,2100);return{smoke:this.add(new c(e.geo,e.mat),1),runs:this.add(new c(r.geo,r.mat),2),fount:this.add(new c(t.geo,t.mat),3),bombs:this.add(new c(n.geo,n.mat),4)}}stageEruption(e,t){if(e.sim.lg.phase===0)return;let n=this.erupt??(this.erupt=this.buildEruption()),r=e.s,i=+!e.reduced,a=this.coneAz*Math.PI/180,o=A.value.set(Math.sin(a)*4400,C-38,-Math.cos(a)*4400),s=2.3,c=this.tSaid,l=c-s,u=1-Z(this.kExit),d=Z(l/.7)*(.3+.7*u),f=.78+.22*i*Math.sin(c*2.3)*Math.sin(c*.9+1),p=n.smoke.material.uniforms;p.uT.value=c,p.uMove.value=i,p.uGrow.value=.1*Z(c/s)+.9*Z(l/7.5),p.uGlow.value=(.5+1.1*d)*f,p.uFade.value=Z(c/1.2)*u,n.smoke.visible=!0;let m=n.fount.material.uniforms;if(m.uT.value=c,m.uMove.value=i,m.uPower.value=.08*Z(c/s)*(1-d)+d,n.fount.visible=!0,l>0){let t=n.bombs.material.uniforms;t.uT.value=i?l:3.1+l*.08,t.uPower.value=d*u,t.uWidth.value=e.low?46:34,n.bombs.geometry.instanceCount=w(e.tier,[14,28,40,44]),n.bombs.visible=u>.02;let r=n.runs.material.uniforms;r.uT.value=c,r.uMove.value=i,r.uFlow.value=X((l-.4)/6.5),r.uFade.value=u,n.runs.visible=!0}let h=r.x+o.x,g=r.y+3+o.y,v=r.z-7-o.z,y=l>0?Math.exp(-l*1.5):0,b=e.kit;b.glow(h,g+40,v,700+500*d,B,(.5*Z(c/s)+.9*d)*f*u,0,1.5),y>.01&&b.glow(h,g+200,v,5200,I,1.5*y,0,1.4),b.glow(h,g+700,v,2600,z,.5*d*f*u,0,3.2),b.glow(h+2600,g-60,v,2e3,z,.36*d*(1.56-f)*u,0,2.6),b.glow(h-2700,g-40,v,2200,z,.36*d*f*u,0,2.6),b.glow(h-1500,g-420,v,2300,z,.34*d*f*u,0,2.2),b.glow(h+1500,g-420,v,2300,z,.34*d*(1.56-f)*u,0,2.2),l>0&&l<6&&(i?b.glow(h,g+150,v,500+2700*l,I,.9*Math.exp(-l*.55)*u,1,1):b.glow(h,g+150,v,2400,I,.5*Math.exp(-l*.55),1,1));let x=r.x+Math.sin(a)*40;if(_(x,r.y+30,-(r.z+46),1,.46,.14,120,(.5*d*f+1.8*y+.15*Z(c/s))*u),_(r.x-Math.sin(a)*20,r.y+16,-(r.z+8),1,.4,.12,60,.22*d*f*u),t&&l>1.4&&u>.1){let t=e.low?2:5;for(let n=0;n<t;n++){let t=r.z+8+Math.random()*60;e.particles.flakes(r.x+(Math.random()-.5)*34,r.y+5+Math.random()*9,-t,V,1,3,i?2.2:.6,.15)}!e.low&&i&&e.kit.glow(r.x+(Math.random()-.5)*30,r.y+10+Math.random()*8,r.z+30+Math.random()*50,1.2,B,1.2,2)}this.focus(e,h,g+300,v),this.look.ahead=4400}buildCranes(e,t){let n=this.cranes??(()=>{let e=me(960,6);return{mesh:this.add(new c(e.geo,e.mat),0),mat:e.mat,made:null,mid:new r}})();n.made=e;let i=e.leaps.find(e=>e.z>t.z0-40&&e.z<t.z1+20),a=i?i.z:t.z0+20,o=e.safeX(a),s=e.ground(o,a),l=t.z1-a+70,u=(e.ground(e.safeX(a+l),a+l)-e.ground(e.safeX(a-110),a-110))/(l+110);n.mat.uniforms.uOrigin.value.set(o,s,-a);let d=n.mat.uniforms.uRibA.value,f=n.mat.uniforms.uRibB.value,p=n.mat.uniforms.uRibC.value,m=t.side,h=(e,t,n,r,i,a,o,s,c,l,m,h)=>{d[e].set(t,n,r,i+u*o),f[e].set(a,s===0?0:u*s,o,s),p[e].set(c,l,m,h)};return h(0,m*11,5,26,5,2,-120,1,31,340,.4,4.2),h(1,-m*14,7,31,9,3,-140,1,34,360,2.1,5),h(2,0,26,15,16,4,-90,1,29,330,4,5),h(3,m*10,38,38,27,5,l-20,0,21,2*Math.PI*38,0,6.5),h(4,-m*42,12,30,36,5,l+260,-1,19,430,1.3,8),h(5,-m*30,27,27,19,4,l+90,0,18,2*Math.PI*27,2.6,5),n.mid.set(o+m*10,s+u*(l-20)+24,a+l-20),n}stageCranes(e,t,n){let r=e.course;this.cranes&&this.cranes.made===r||(this.cranes=this.buildCranes(r,t));let i=this.cranes,a=e.sim.lg;if(a.phase===0)return;let o=i.mat.uniforms,s=a.phase>=2?(e.sim.tick-a.t0)/60:0;if(o.uT.value=e.reduced?this.tSaid*.3:this.tSaid+40,o.uMove.value=+!e.reduced,o.uRise.value=.8*Z(this.kIn*1.25)+.5*Z(s/1.2),o.uLeave.value=Z((this.kExit-.2)/.8),o.uSize.value=e.low?3.2:2.6,i.mesh.geometry.instanceCount=w(e.tier,[150,520,900,960]),i.mesh.visible=!0,n&&!e.reduced&&!e.low&&a.phase>=2&&this.kExit<.5&&Math.random()<.5){let t=e.s;e.particles.flakes(t.x+(Math.random()-.5)*24,t.y+8+Math.random()*8,-(t.z+20+Math.random()*40),ke,1,2,.8,.16)}this.focus(e,i.mid.x,i.mid.y,i.mid.z)}};export{Fe as LegendWorld};