import{t as e}from"./defineProperty-BbfpZ9Tg.js";import{i as t}from"./chaos-CwGHuR5_.js";import{B as n,D as r,H as i,w as a,x as o}from"./course-DbLU63PP.js";import{o as s}from"./motion-49A_Vkhn.js";import{Bn as c,O as l,Tn as u,U as d,a as f,at as p,bn as m,bt as h,h as g,i as _,it as v,mt as y,o as b,ot as x,p as S,pt as C,xt as w,y as T,yt as E}from"./three.core-DIgiH0b1.js";import{B as D,Cn as O,Dn as k,H as A,It as j,Jn as ee,Ot as te,Qn as ne,U as re,Ut as M,Xn as ie,Zn as ae,bn as N,cn as oe,jn as P,jt as se,kt as ce,on as le,qn as ue,qt as F,zn as I}from"./meshes-CvUYJZ6y.js";import{c as de}from"./palette-BLYpPCsH.js";import{Ct as fe,Ut as pe,vt as me}from"./index-D68pi2ym.js";var he=new S(`#ECE6DA`),ge=new S(`#2E3448`),_e=new S(`#3E6CA8`),ve=new S(`#EEE4D0`),ye=new S(`#26242E`),be=new S(`#26242E`),xe=new S(`#FFF3C4`),Se=new S(`#FFD34D`),L=new S(`#FFE2BC`).convertSRGBToLinear(),Ce=new c(0,1,0),we=new S(`#FFC24A`),Te=new S(`#FFD34D`),Ee=new S(`#EAF2FF`),De=new S(`#CFE4FF`),Oe=[new S(`#FFFFFF`),new S(`#E4F0FF`),new S(`#C8DCF0`)],ke=new S(`#3A3E52`),Ae=new S(`#E6E8EE`),je=[new S(`#F4F2EE`),new S(`#E8E6E2`),new S(`#3A3E4C`)],Me=new v,Ne=new w,Pe=new c,Fe=new c,Ie=new S;function Le(){return new m({vertexShader:`
varying vec2 vUv;
varying vec3 vCol;
void main() {
vUv = uv;
#ifdef USE_INSTANCING_COLOR
vCol = instanceColor;
#else
vCol = vec3(1.0);
#endif
gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`,fragmentShader:`
varying vec2 vUv;
varying vec3 vCol;
void main() {
float d = length(vUv - 0.5) * 2.0;
float a = 1.0 - smoothstep(0.3, 1.0, d);


float k = max(vCol.r, max(vCol.g, vCol.b));
gl_FragColor = vec4(vCol / max(k, 0.001), a * a * min(0.85, k * 0.7));
}`,transparent:!0,depthWrite:!1,blending:1,polygonOffset:!0,polygonOffsetFactor:-4})}function Re(){return new m({uniforms:{uColor:{value:Ee.clone()},uK:{value:0}},vertexShader:`
varying float vAlong;
varying float vFace;
void main() {
vAlong = position.y;
vec4 mv = modelViewMatrix * vec4(position, 1.0);
vec3 n = normalize(normalMatrix * normal);
vFace = abs(dot(n, normalize(-mv.xyz)));
gl_Position = projectionMatrix * mv;
}`,fragmentShader:`
uniform vec3 uColor;
uniform float uK;
varying float vAlong;
varying float vFace;
void main() {
float a = pow(vFace, 2.0) * smoothstep(0.0, 0.7, vAlong) * (1.0 - smoothstep(0.72, 0.98, vAlong)) * uK;
gl_FragColor = vec4(uColor, a);
}`,transparent:!0,depthWrite:!1,blending:2,side:2})}var ze=class{constructor(t){e(this,`particles`,void 0),e(this,`root`,new C),e(this,`paint`,N({coolShade:.18,rim:.22})),e(this,`poolMat`,Le()),e(this,`shaftMat`,Re()),e(this,`lampMat`,new x({color:16777215})),e(this,`owned`,[this.paint,this.poolMat,this.shaftMat,this.lampMat]),e(this,`plays`,[]),e(this,`pools`,null),e(this,`shaft`,null),e(this,`lamps`,null),e(this,`lampAt`,[]),e(this,`marks`,new Map),e(this,`beamPlay`,-1),e(this,`soarPlay`,-1),e(this,`ended`,new Map),e(this,`time`,0),e(this,`flashAt`,-9),e(this,`flashes`,0),e(this,`flashDone`,0),e(this,`sprayAt`,-9),e(this,`course`,null),e(this,`lantern`,null),this.particles=t,this.root.name=`gullhaven-pieces`}keep(e){return this.owned.push(e),e}clear(){for(let e of[...this.root.children])this.root.remove(e);for(let e of this.owned.splice(4))e.dispose();this.pools=null,this.shaft=null,this.lamps=null,this.lampAt=[],this.marks.clear(),this.beamPlay=this.soarPlay=-1,this.plays=[]}reset(){this.ended.clear();for(let e of this.marks.values())for(let t of e)t.st=0}build(e,t,n){this.clear(),this.course=e,this.plays=t;let r=[];for(let i of t)i.verb===`beam`?this.beamFor(e,i,r,n):i.verb===`soar`?this.soarFor(e,i,r,n):i.verb===`stacks`&&this.stacksFor(e,i,r);if(r.length){let e=new p(this.keep(M(r)),this.paint);e.castShadow=!0,e.receiveShadow=!0,this.root.add(e)}let i=0;for(let e of this.marks.values())i+=e.length;if(i){let e=this.keep(new E(1,1).rotateX(-Math.PI/2)),t=new d(e,this.poolMat,i);t.frustumCulled=!1,t.renderOrder=4,t.count=0,t.setColorAt(0,Ie.setRGB(0,0,0)),this.root.add(t),this.pools=t}if(this.beamPlay>=0){let e=this.keep(new T(1,.05,1,n?8:14,1,!0).translate(0,.5,0)),t=new p(e,this.shaftMat);t.frustumCulled=!1,t.renderOrder=5,t.visible=!1,this.root.add(t),this.shaft=t}if(this.lampAt.length){let e=new d(this.keep(new u(.32,10,8)),this.lampMat,this.lampAt.length);this.lampAt.forEach((t,n)=>{e.setMatrixAt(n,Me.makeTranslation(t[0],t[1],-t[2])),e.setColorAt(n,Ie.setRGB(.2,.2,.26))}),e.computeBoundingSphere(),this.root.add(e),this.lamps=e}}stripe(e,t,n,r,i,a,o,s){let c=r-t,l=i-n,u=Math.hypot(c,l)||1,d=-l/u*(a/2),f=c/u*(a/2),p=(t,n)=>[t,e.ground(t,n)+.05,-n];s.push(A(p(t-d,n-f),p(r-d,i-f),p(r+d,i+f),p(t+d,n+f),o))}posts(e,t,n,r,i,a,o){let s=[],c=e.edgeLimit(t),l=e.halfWidth(t);for(let u of[-1,1]){let d=(u>0?Math.min(c,.8)+.6:c+.4)+r,f=e.centerX(t)+u*(l+d),p=e.ground(f,t)-.3;o.push(F(new T(r*.85,r,n+.3,6,1),he,{pos:[f,p+(n+.3)/2,-t]}));for(let e=0;e<a;e++)o.push(F(new T(r*.9+.02,r*.9+.02,n*.12,6,1,!0),i,{pos:[f,p+n*(.35+.5*e/Math.max(1,a)),-t]}));s.push([f,p+n+.6,t])}return s}beamFor(e,t,n,r){this.beamPlay=t.index;let i=[];for(let a of t.gates){if(this.posts(e,a.z,1.7,.16,ge,1,n),!r)for(let t of[-1,1])this.stripe(e,e.centerX(a.z)+t*(e.halfWidth(a.z)-.6),a.z-1.2,e.centerX(a.z)+t*(e.halfWidth(a.z)-.6),a.z+1.2,.35,ve,n);i.push({x:o(a,0),z:a.z,y:e.ground(o(a,0),a.z),w:a.hw,st:0,at:-9,gate:a})}this.marks.set(t.index,i)}soarFor(e,t,n,r){this.soarPlay=t.index;let i=t.far,a=this.posts(e,i,6.5,.2,_e,r?2:3,n);for(let e of a)n.push(F(new T(.4,.4,.12,8,1),be,{pos:[e[0],e[1]-.45,-i]}));this.lampAt.push(...a);let o=e.halfWidth(i),s=e.centerX(i),c=Math.floor(o*2/1.6);for(let t=0;t<c;t+=1){let r=s-o+t*1.6+.2;this.stripe(e,r,i,r+1.2,i,.5,t%2?ve:_e,n)}}stacksFor(e,t,n){let r=[];for(let i of t.targets){for(let t of[-1,1]){let r=i.x+t*(i.hw+.18);this.stripe(e,r,i.z-1.6,r,i.z+1.6,.32,ye,n)}let t=e.centerX(i.z)+e.halfWidth(i.z)+Math.min(e.edgeLimit(i.z),.8)+3.4,a=e.ground(e.centerX(i.z)+e.halfWidth(i.z),i.z)+4.5;n.push(F(new T(1.5,2.6,70,6,1),ke,{pos:[t,a-35,-i.z],rot:[0,i.z*.37%1,.04]})),n.push(F(new T(.9,1.5,1.6,6,1),Ae,{pos:[t,a+.7,-i.z],rot:[0,i.z*.37%1,0]})),r.push({x:i.x,z:i.z,y:e.ground(i.x,i.z),w:i.hw,st:0,at:-9,gate:null})}this.marks.set(t.index,r)}beats(e,t){for(let n of e){if(n.type!==`moment`)continue;let e=this.plays.find(e=>e.key===n.key);if(!e)continue;if(e.index===this.beamPlay&&(n.phase===`step`||n.phase===`won`)&&(this.flashAt=this.time,this.flashes=n.phase===`won`?3:1,this.flashDone=0),n.phase===`won`||n.phase===`lost`){if(this.ended.set(e.index,{t:this.time,won:n.phase===`won`}),e.index===this.soarPlay&&n.phase===`won`){for(let e of this.lampAt)this.particles?.sparkle(Pe.set(e[0],e[1],-e[2]),Se,30,3.6,.8,.24,null,.5);this.particles&&me(this.particles,t.x,t.y,t.z+14,Oe,50,6,4,2.2,.3,!1,-2.5,3)}if(e.verb===`stacks`&&n.phase===`won`){let e=this.course,n=e?e.centerX(t.z)+(e.halfWidth(t.z)+14):t.x+18;if(this.particles)for(let e=0;e<3;e++)me(this.particles,n+e*4,t.y+1+e,t.z+18+e*12,je,14,3.4,3,3.6,.46,!1,3,-.6)}}e.verb===`stacks`&&n.phase===`step`&&this.particles&&me(this.particles,t.x,t.y-.2,t.z+6,Oe,40,8,1.6,1.3,.32,!1,0,7);let r=this.marks.get(e.index);if(!r||n.phase!==`step`&&n.phase!==`miss`)continue;let i=null;for(let e of r)e.st===0&&e.z<=t.z+2&&(!i||e.z>i.z)&&(i=e);i&&(i.st=n.phase===`step`?1:-1,i.at=this.time,i.st===1&&this.particles?.sparkle(Pe.set(i.x,i.y+.6,-i.z),Se,22,3,.6,.2,null,.4))}}update(e,t,n,r,i,s,l,u){this.time=t;let d=i&&r?r.plays:this.plays.length?this.plays:a(e);d!==this.plays&&this.build(e,d,s);let f=i&&r?r.mo:null,p=l?.75:.6+.4*Math.sin(t*3.2),m=0,h=null,g=0,_=2,v=this.pools;for(let[i,a]of this.marks){if(!this.plays[i]||!v)continue;let c=f!==null&&f.active===i,d=this.ended.has(i)||f!==null&&f.next>i&&!c,y=c&&r?r.tick-f.t0:0,b=-1;if(!d){for(let e=0;e<a.length;e++)if(a[e].st===0){b=e;break}}for(let r=0;r<a.length;r++){let i=a[r];if(i.z<n.z-30||i.z>n.z+(s?220:320))continue;i.gate&&i.st===0&&c&&(i.x=o(i.gate,y));let f=t-i.at,x=0,S=i.gate?we:De;if(i.st===1?(x=f<.25?1.6:Math.max(.15,1.4*(1-(f-.25)/.9)),S=i.gate?Te:xe):x=i.st===-1?Math.max(0,.5*(1-f/.5)):d?0:r===b?.7+.5*p:.3,x<=.01)continue;i.y=e.ground(i.x,i.z);let C=i.y+.12;Me.compose(Pe.set(i.x,C,-i.z),Ne.identity(),Fe.set(i.w*2+1.2,1,i.gate?4.2:3.4)),v.setMatrixAt(m,Me),v.setColorAt(m,Ie.copy(S).multiplyScalar(x)),m++,i.gate&&r===b&&Math.abs(i.z-n.z)<200&&(h=[i.x,C,i.z],g=x,_=i.w),!i.gate&&r===b&&i.z>n.z+8&&i.z<n.z+240&&t-this.sprayAt>(l?2.4:1.1)&&(this.sprayAt=t,this.particles&&me(this.particles,i.x,i.y,i.z,Oe,30,9,Math.max(.8,i.w*.4),1.3,.34,s,0,7)),x>.6&&u>.3&&Math.abs(i.z-n.z)<80&&k(i.x,C+2,-i.z,L.r,L.g,L.b,7,Math.min(1.2,x*.5*u))}}if(v&&(v.count=m,v.instanceMatrix.needsUpdate=!0,v.instanceColor&&(v.instanceColor.needsUpdate=!0)),this.shaft){let e=this.lantern;if(this.shaft.visible=!!(e&&h),e&&h){let t=Pe.set(e[0],e[1],-e[2]),n=new c(h[0],h[1]+.2,-h[2]).sub(t),r=n.length();Ne.setFromUnitVectors(Ce,n.normalize()),this.shaft.position.copy(t),this.shaft.quaternion.copy(Ne),this.shaft.scale.set(_*2,r,_*2),this.shaftMat.uniforms.uK.value=Math.min(1,g)*(1.1+.3*Math.min(1,u))}}if(this.lantern&&this.flashes>0){let e=Math.floor((t-this.flashAt)/.45);if(e>=this.flashDone&&e<this.flashes){this.flashDone=e+1;let t=this.lantern;this.particles?.sparkle(Pe.set(t[0],t[1],-t[2]),xe,s?24:60,7,.6,.9,null,.05)}this.shaft&&this.shaft.visible&&t-this.flashAt<.45*this.flashes&&(this.shaftMat.uniforms.uK.value*=1.8),e>=this.flashes&&(this.flashes=0)}if(this.lamps&&this.soarPlay>=0){let e=this.plays[this.soarPlay],r=n.z>e.z0-(s?420:700)&&n.z<e.z1+120;if(this.lamps.visible=r,r){let e=f!==null&&f.active===this.soarPlay,r=this.ended.get(this.soarPlay),i=.1;if(r){let e=t-r.t;i=r.won?.9+2.2*Math.exp(-e*1.4):.5*Math.exp(-e*2)*(.6+.4*Math.sin(e*23))}else e?i=f.aux>0?1.1+.6*p:.45+.35*p:(!f||f.next<=this.soarPlay)&&(i=.35);Ie.copy(L).multiplyScalar(.5+i),i<.15&&Ie.setRGB(.2,.2,.26);for(let e=0;e<this.lampAt.length;e++){this.lamps.setColorAt(e,Ie);let t=this.lampAt[e];i>.5&&Math.abs(t[2]-n.z)<160&&k(t[0],t[1],-t[2],L.r,L.g,L.b,12,Math.min(1.4,i*.6))}this.lamps.instanceColor&&(this.lamps.instanceColor.needsUpdate=!0)}}}},Be=new S(`#C4CEE6`),R=new S(`#FFE7A8`),Ve=new S(`#FFE2BC`).convertSRGBToLinear(),He=new S(`#1C2232`),Ue=520,We=150,Ge=16,Ke=30,qe=2.3,Je=7,z=new v,B=new w,Ye=new c,Xe=new c,V=new S,Ze=new c(0,1,0);function Qe(e,t){let n=Math.imul(e^2654435769,2246822507)^Math.imul(t+1663821227,3266489909);return n^=n>>>15,n=Math.imul(n,739982445),n^=n>>>12,(n>>>0)/4294967296}function $e(e){return new m({vertexShader:`
varying vec2 vUv;
varying vec3 vCol;
void main() {
vUv = uv;
#ifdef USE_INSTANCING_COLOR
vCol = instanceColor;
#else
vCol = vec3(1.0);
#endif
${e?`gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);`:`vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
float k = length(instanceMatrix[0].xyz);
c.xy += position.xy * k;
gl_Position = projectionMatrix * c;`}
}`,fragmentShader:`
varying vec2 vUv;
varying vec3 vCol;
void main() {
vec2 q = vUv - 0.5;
float d = length(q) * 2.0;
float a = ${e?`(1.0 - smoothstep(0.0, 1.0, length(q * vec2(2.0, 1.0)) * 2.0)) * 0.7`:`exp(-d * d * 5.0) + (1.0 - smoothstep(0.0, 1.0, d)) * 0.25`};
gl_FragColor = vec4(vCol * a, a);
}`,transparent:!0,depthWrite:!1,blending:2})}function et(){let e=[],t=(t,n,r,i,a=0,o=0)=>{e.push(F(t,Be,{pos:[n,r,i],rot:[o,0,a]}))};return t(new T(.26,.46,1.35,8),0,.9,0),t(new T(.16,.2,.4,7),.12,.25,0),t(new T(.16,.2,.4,7),-.12,.25,0),t(new u(.17,8,6),0,1.75,0),t(new T(.34,.38,.05,10),0,1.86,.03),t(new T(.12,.17,.2,8),0,1.97,0),t(new T(.07,.08,.62,6),.36,1.36,-.1,1.05),t(new T(.07,.08,.6,6),-.3,1.1,0,-.25),M(e)}function tt(){let e=[],t=new T(1.6,1.1,13,6,1).rotateZ(Math.PI/2);return e.push(F(t,He,{pos:[0,.6,0]})),e.push(F(new g(1.6,3.4,6).rotateZ(-Math.PI/2),He,{pos:[8.1,.6,0]})),e.push(F(new T(1.1,1.1,2.2,4).rotateY(Math.PI/4),He,{pos:[-2.5,2.4,0]})),e.push(F(new T(.12,.16,7,5),He,{pos:[2.2,4.5,0]})),M(e)}var nt=class{constructor(){e(this,`root`,new C),e(this,`figMat`,new x({color:16777215,vertexColors:!0,transparent:!0,opacity:.8,depthWrite:!1})),e(this,`hullMat`,new x({color:16777215,vertexColors:!0,transparent:!0,opacity:.85,depthWrite:!1})),e(this,`glowMat`,$e(!1)),e(this,`lieMat`,$e(!0)),e(this,`keeper`,null),e(this,`keeperLamp`,null),e(this,`keeperPool`,null),e(this,`boats`,null),e(this,`boatLamps`,null),e(this,`boatLie`,null),e(this,`boatWake`,null),e(this,`wakeMat`,new m({vertexShader:`
varying vec2 vUv;
void main() {
vUv = uv;
gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}`,fragmentShader:`
varying vec2 vUv;
void main() {

float w = mix(0.08, 0.5, 1.0 - vUv.y);
float a = (1.0 - smoothstep(w * 0.6, w, abs(vUv.x - 0.5))) * smoothstep(0.0, 0.7, vUv.y) * 0.55;
gl_FragColor = vec4(vec3(0.86, 0.9, 0.96), a);
}`,transparent:!0,depthWrite:!1})),e(this,`fleetT`,0),e(this,`overAt`,-1),this.root.name=`gullhaven-legends`}ensure(e){if(this.keeper)return;let t=new p(et(),this.figMat);t.frustumCulled=!1,t.renderOrder=6,t.visible=!1,this.keeper=t;let n=new E(1,1),r=new d(n,this.glowMat,1);r.frustumCulled=!1,r.renderOrder=7,r.visible=!1,r.setColorAt(0,V.copy(R)),this.keeperLamp=r;let i=new d(new E(1,1).rotateX(-Math.PI/2),this.lieMat,1);i.frustumCulled=!1,i.renderOrder=5,i.visible=!1,this.keeperPool=i;let a=e?Ge/2:Ge,o=new d(tt(),this.hullMat,a);o.frustumCulled=!1,o.visible=!1,this.boats=o;let s=new d(n,this.glowMat,a);s.frustumCulled=!1,s.renderOrder=7,s.visible=!1,s.setColorAt(0,V.copy(R)),this.boatLamps=s;let c=new d(new E(1,1).rotateX(-Math.PI/2),this.lieMat,a);c.frustumCulled=!1,c.renderOrder=6,c.visible=!1,c.setColorAt(0,V.copy(R)),this.boatLie=c;let l=new d(new E(1,1).rotateX(-Math.PI/2),this.wakeMat,a);l.frustumCulled=!1,l.renderOrder=5,l.visible=!1,this.boatWake=l,this.root.add(t,r,i,o,s,c,l)}reset(){this.fleetT=0,this.overAt=-1,this.hide()}hide(){for(let e of this.root.children)e.visible=!1}update(e,t,n,r,i,a,o,s,c,l){this.hide();let u=a&&i?i.legend:null;if(!i||!u||r.z<u.z0-Ue||r.z>u.z1+We)return;this.ensure(o);let d=i.lg;u.key===`keeper`&&u.path&&d.phase>=1?this.keeperAt(e,t,r,u,d.phase,d.head,s):u.key===`fleet`&&this.fleetAt(e,t,n,r,u,d.phase,s,c,l)}keeperAt(e,t,n,i,a,o,s){let c=i.path,l=a>=3,u=a===2?o:i.z0+18;u=Math.max(u,n.z+Math.max(18,Ke)),l&&(u=Math.max(u,Math.min(c.z1+40,n.z+18+10)));let d=Math.max(c.z0,Math.min(c.z1,u)),f=r(e,c,d)+i.side*Je,p=e.ground(f,d),m=l?Math.max(0,1-(n.z-i.z1)/90):a===1?.75:1;if(m<=.01)return;let h=s?0:t*6.5,g=Math.abs(Math.sin(h))*.07,_=Math.sin(h)*.05,v=(r(e,c,Math.min(c.z1,d+2))-r(e,c,Math.max(c.z0,d-2)))/4,y=this.keeper;y.visible=!0,y.position.set(f,p+g,-d),y.rotation.set(0,Math.PI+Math.atan(v),_),y.scale.setScalar(qe),this.figMat.opacity=.8*m;let b=f+.75*qe*Math.cos(Math.atan(v)),x=p+1.35*qe+g+.05*Math.sin(h*2),S=this.keeperLamp;S.visible=!0,z.compose(Ye.set(b,x,-d+.1),B.identity(),Xe.setScalar(4.5)),S.setMatrixAt(0,z),S.setColorAt(0,V.copy(R).multiplyScalar((1.6+.2*Math.sin(t*11))*m)),S.instanceMatrix.needsUpdate=!0,S.instanceColor&&(S.instanceColor.needsUpdate=!0);let C=this.keeperPool;C.visible=!0,z.compose(Ye.set(f+.3,p+.08,-d),B.identity(),Xe.set(9,1,14)),C.setMatrixAt(0,z),C.setColorAt(0,V.copy(R).multiplyScalar(.5*m)),C.instanceMatrix.needsUpdate=!0,C.instanceColor&&(C.instanceColor.needsUpdate=!0),Math.abs(d-n.z)<140&&k(b,x,-d,Ve.r,Ve.g,Ve.b,9,.9*m)}fleetAt(e,t,n,r,i,a,o,s,c){a===0&&(this.fleetT=0,this.overAt=-1),this.fleetT+=o?0:n,a>=3&&this.overAt<0&&(this.overAt=t);let l=a===0?.25:a===1?.6:a===2?1:Math.max(0,1-(t-this.overAt)/6);if(l<=.01)return;let u=this.boats,d=this.boatLamps,f=this.boatLie,p=this.boatWake,m=u.count,h=i.z0+320+this.fleetT*7;for(let n=0;n<m;n++){let i=n%2,a=h-Math.floor(n/2)*68-i*30+(Qe(n,1)-.5)*10,m=260+i*170+40*Math.sin(a*.004+i)+(Qe(n,2)-.5)*20,g=c(Math.max(0,Math.min(e.finishZ,a)))+m,_=-.03+.06*Qe(n,4),y=o?0:.05*Math.sin(t*(.9+Qe(n,5))+n);B.setFromAxisAngle(Ze,-Math.PI/2+_),z.compose(Ye.set(g,s+.4,-a),B,Xe.set(1.5,1.5,1.5)),z.multiply(new v().makeRotationX(y)),u.setMatrixAt(n,z);let b=Math.hypot(g-r.x,a-r.z);z.compose(Ye.set(g,s+12,-a),B.identity(),Xe.setScalar(10+b*.035)),d.setMatrixAt(n,z),d.setColorAt(n,V.copy(R).multiplyScalar((1.3+.4*Qe(n,6))*l));let x=Math.atan2(r.x-g,-(r.z-a));B.setFromAxisAngle(Ze,x),z.compose(Ye.set(g,s+2.5,-a),B,Xe.set(10+b*.008,1,50+b*.05)),f.setMatrixAt(n,z),f.setColorAt(n,V.copy(R).multiplyScalar(.7*l)),B.setFromAxisAngle(Ze,_),z.compose(Ye.set(g,s+.8,-(a-15)),B,Xe.set(9,1,24)),p.setMatrixAt(n,z)}for(let e of[u,d,f,p])e.visible=!0,e.instanceMatrix.needsUpdate=!0,e.instanceColor&&(e.instanceColor.needsUpdate=!0);this.hullMat.opacity=.85*Math.min(1,l+.4)}dispose(){for(let e of this.root.children)e.geometry?.dispose();this.figMat.dispose(),this.hullMat.dispose(),this.glowMat.dispose(),this.lieMat.dispose(),this.wakeMat.dispose()}},rt=new S(`#363850`),it=new S(`#26283C`),at=new S(`#4C4E68`),ot=new S(`#9A8E86`),st=new S(`#C2B6A6`),ct=new S(`#8A7E76`),H=new S(`#7E7C8E`),U=new S(`#5C5A6E`),lt=new S(`#EEEAE2`),ut=new S(`#E4DED2`),dt=new S(`#3C3E54`),ft=new S(`#3A3236`),pt=new S(`#4E4246`),W=new S(`#262430`),G=new S(`#2A2E48`),mt=new S(`#3E6CA8`),ht=new S(`#E8E2D2`),gt=new S(`#E8E2D2`),_t=new S(`#4A72AE`),vt=[new S(`#2E4A6A`),new S(`#3E5E50`),new S(`#E4DED0`),new S(`#4C3E5A`),new S(`#2A3A4E`)],yt=new S(`#F4F2EE`),bt=new S(`#EEE4D0`),xt=new S(`#D6E0F2`),St=new S(`#A8AEBC`),Ct=new S(`#2A2A34`),wt=new S(`#FFC88A`),Tt=new S(`#FFE2BC`).convertSRGBToLinear(),Et=new S(`#FFB27A`).convertSRGBToLinear(),Dt=48,Ot=-8,kt=3.2,At=4,jt=.8,K=new v,q=new w,J=new c,Y=new c,X=new c(0,1,0);function Z(e,t){let n=Math.imul(e^2654435769,2246822507)^Math.imul(t+1663821227,3266489909);return n^=n>>>15,n=Math.imul(n,739982445),n^=n>>>12,(n>>>0)/4294967296}function Q(e,t,n,r,i){let a=new v().compose(new c(t,n,-r),new w().setFromAxisAngle(X,i),new c(1,1,1));for(let t of e)t.applyMatrix4(a);return e}function $(e,t){return e.centerX(t)+e.halfWidth(t)}function Mt(e,t){return $(e,t)+Math.min(e.edgeLimit(t),jt)+.08}function Nt(e,t,n){let r=$(e,t),i=.8;for(;i<160&&!(P(e,r+i,t)<=n+.5);i+=4);let a=Math.max(.6,i-4),o=i;for(let i=0;i<6;i++){let i=(a+o)/2;P(e,r+i,t)<=n+.5?o=i:a=i}return r+o}function Pt(e,t){return new m({uniforms:{...e,uTime:O.uTime},defines:{SEA_Q:t},vertexShader:`
varying vec3 vW;
void main() {
vec4 w = modelMatrix * vec4(position, 1.0);
vW = w.xyz;
gl_Position = projectionMatrix * viewMatrix * w;
}
`,fragmentShader:`
uniform float uTime;
varying vec3 vW;
${fe}
void main() {
vec3 d = normalize(vW - cameraPosition);
gl_FragColor = vec4(seaOfClouds(d).rgb, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}
`})}function Ft(e,t,n){let r=[0,0,0];for(let i=1;i<=t;i++){let a=e*(i/t)**2;for(let e=0;e<n;e++){let t=e/n*Math.PI*2;r.push(Math.sin(t)*a,0,Math.cos(t)*a)}}let i=[];for(let e=0;e<n;e++)i.push(0,1+e,1+(e+1)%n);for(let e=1;e<t;e++){let t=1+(e-1)*n,r=1+e*n;for(let e=0;e<n;e++){let a=(e+1)%n;i.push(t+e,r+e,t+a,t+a,r+e,r+a)}}let a=new b;return a.setAttribute(`position`,new f(new Float32Array(r),3)),a.setIndex(i),a}function It(e){return new m({transparent:!0,depthWrite:!1,side:2,uniforms:{...e,uTime:O.uTime,uFoam:{value:new S},uFoamShade:{value:new S},uLive:{value:1}},defines:{SEA_Q:0},vertexShader:`
attribute float aU;
attribute float aS;
varying float vU;
varying float vS;
varying vec3 vW;
void main() {
vU = aU;
vS = aS;
vec4 w = modelMatrix * vec4(position, 1.0);
vW = w.xyz;
gl_Position = projectionMatrix * viewMatrix * w;
}
`,fragmentShader:`
uniform float uTime;
uniform float uLive;
uniform vec3 uFoam;
uniform vec3 uFoamShade;
varying float vU;
varying float vS;
varying vec3 vW;
${fe}
void main() {
float T = uTime * uLive;

float run = vU * 6.0 + T * 0.55 + snoise(vec2(vS * 0.05, 1.0)) * 1.5;
float line = smoothstep(0.55, 0.95, sin(run * 3.14159) * 0.5 + 0.5) * smoothstep(-0.3, 0.5, snoise(vec2(vS * 0.08, vU * 3.0 - T * 0.2)));
float wash = 1.0 - smoothstep(0.0, 0.35, vU);
float a = max(line * (1.0 - vU) * 0.8, wash * (0.75 + 0.25 * sin(T * 0.9 + vS * 0.03)));
a *= smoothstep(1.0, 0.7, vU);
vec3 d = vW - cameraPosition;
float dist = length(d);
a *= 1.0 - smoothstep(2600.0, 4200.0, dist);
if (a < 0.01) discard;
vec3 col = mix(uFoamShade, uFoam, smoothstep(0.2, 0.9, line + wash * 0.5));
float t = dist;
col = mix(col, uSeaHaze, smoothstep(2500.0, 18000.0, t) * 0.85);
gl_FragColor = vec4(col, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}
`})}function Lt(){return new m({transparent:!0,depthWrite:!1,blending:1,uniforms:{...O,uLive:{value:1},uScale:{value:400},uLit:{value:new S},uShade:{value:new S}},vertexShader:`
uniform float uTime;
uniform float uLive;
uniform float uScale;
attribute vec4 aSeed;
attribute vec3 aSpan;
varying float vA;
varying float vH;
void main() {
float T = uTime * uLive;

float H = aSpan.x;
float k = fract(aSeed.w + T * aSpan.y / H);
vec3 p = position;
p.y += k * H;

float sw = sin(T * 1.7 + aSeed.x * 6.28 + k * 9.0);
p.x += sw * aSpan.z * 0.5 - smoothstep(0.65, 1.0, k) * 4.0;
p.z += cos(T * 1.3 + aSeed.y * 6.28 + k * 7.0) * 1.2;
vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0);
gl_Position = projectionMatrix * mv;
gl_PointSize = clamp(uScale * (0.2 + 0.24 * aSeed.z) / max(-mv.z, 1.0), 1.5, 18.0);

vA = smoothstep(0.0, 0.18, k) * (1.0 - smoothstep(0.62, 1.0, k)) * (1.0 - smoothstep(160.0, 420.0, -mv.z)) * smoothstep(7.0, 22.0, -mv.z);
vH = k;
}
`,fragmentShader:`
uniform vec3 uLit;
uniform vec3 uShade;
varying float vA;
varying float vH;
void main() {
vec2 q = gl_PointCoord - 0.5;

float r = length(vec2(q.x * 2.6, q.y * 0.9));
float a = (1.0 - smoothstep(0.12, 0.5, r)) * vA * 0.72;
if (a < 0.01) discard;
gl_FragColor = vec4(mix(uShade, uLit, 0.4 + 0.6 * vH), a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}
`})}function Rt(){return new m({transparent:!0,depthWrite:!1,side:2,blending:2,uniforms:{uK:{value:.3},uCol:{value:new S(`#F4F2E6`)}},vertexShader:`
varying float vAlong;
varying float vFace;
varying float vFade;
void main() {

vAlong = clamp(position.x / 900.0, 0.0, 1.0);
vec4 mv = modelViewMatrix * vec4(position, 1.0);
vec3 n = normalize(normalMatrix * normal);
vFace = abs(dot(n, normalize(-mv.xyz)));
vFade = smoothstep(12.0, 40.0, -mv.z);
gl_Position = projectionMatrix * mv;
}
`,fragmentShader:`
uniform float uK;
uniform vec3 uCol;
varying float vAlong;
varying float vFace;
varying float vFade;
void main() {
float a = pow(vFace, 2.2) * pow(1.0 - vAlong, 2.6) * uK * vFade * 0.5;
gl_FragColor = vec4(uCol * a, 1.0);
}
`})}function zt(){return new m({transparent:!0,depthWrite:!1,side:2,uniforms:{...O,uLit:{value:new S},uShade:{value:new S},uFire:{value:new S(`#FF9A5A`)},uLive:{value:1}},vertexShader:`
varying vec2 vUv;
void main() {
vUv = uv;
gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`,fragmentShader:`
uniform float uTime;
uniform float uLive;
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uFire;
varying vec2 vUv;
${Bt}
void main() {
float T = uTime * uLive;

float t = vUv.x;
float yc = 0.12 + 0.35 * pow(t, 0.55) * 0.5 + 0.03 * sin(t * 9.0 - T * 1.4);
float w = 0.02 + 0.13 * t;
float dy = (vUv.y - yc) / w;
float n = snoise2(vec2(t * 5.0 - T * 0.5, vUv.y * 6.0)) * 0.6 + snoise2(vec2(t * 13.0 - T * 1.1, vUv.y * 15.0 + 2.0)) * 0.4;
float dens = exp(-dy * dy * 1.4) * (0.7 + 0.5 * n) * (1.0 - smoothstep(0.55, 1.0, t)) * smoothstep(0.0, 0.04, t);
float a = smoothstep(0.12, 0.6, dens) * 0.4;
if (a < 0.01) discard;
vec3 col = mix(uShade, uLit, clamp(0.5 + n * 0.4 - dy * 0.2, 0.0, 1.0));
col = mix(col, uFire, (1.0 - smoothstep(0.0, 0.05, t)) * 0.35);
gl_FragColor = vec4(col, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}
`})}var Bt=`
vec3 g289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 g289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 gperm(vec3 x) { return g289(((x * 34.0) + 10.0) * x); }
float snoise2(vec2 v) {
const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
vec2 i = floor(v + dot(v, C.yy));
vec2 x0 = v - i + dot(i, C.xx);
vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
vec4 x12 = x0.xyxy + C.xxzz;
x12.xy -= i1;
i = g289(i);
vec3 p = gperm(gperm(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
m = m * m;
m = m * m;
vec3 x = 2.0 * fract(p * C.www) - 1.0;
vec3 h = abs(x) - 0.5;
vec3 ox = floor(x + 0.5);
vec3 a0 = x - ox;
m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
vec3 g;
g.x = a0.x * x0.x + h.x * x0.y;
g.yz = a0.yz * x12.xz + h.yz * x12.yw;
return 130.0 * dot(m, g);
}
`,Vt=class{constructor(t,n){e(this,`root`,new C),e(this,`course`,null),e(this,`detail`,`high`),e(this,`sea`,0),e(this,`mat`,void 0),e(this,`glow`,void 0),e(this,`cloth`,void 0),e(this,`rockMat`,void 0),e(this,`fenceMat`,void 0),e(this,`paintMat`,void 0),e(this,`owned`,[]),e(this,`seaMat`,void 0),e(this,`seaMesh`,void 0),e(this,`surfMat`,void 0),e(this,`driftMat`,void 0),e(this,`beamMat`,void 0),e(this,`smokeMat`,void 0),e(this,`windows`,[]),e(this,`lamps`,[]),e(this,`pierLamps`,[]),e(this,`pierHalo`,null),e(this,`haloMat`,$e(!1)),e(this,`fire`,null),e(this,`light`,null),e(this,`beam`,null),e(this,`gulls`,null),e(this,`wheel`,[]),e(this,`hang`,[]),e(this,`pieces`,void 0),e(this,`legends`,new nt),e(this,`stackSpots`,[]),this.root.name=`gullhaven-world`,this.pieces=new ze(t),this.mat=N({coolShade:.5,stone:!0}),this.glow=N({coolShade:.4,emissive:wt.clone(),emissiveStrength:0}),this.cloth=N({coolShade:.45,cloth:!0,doubleSided:!0}),this.rockMat=N({coolShade:.12,doubleSided:!0,rim:.12,deepClear:!0}),this.fenceMat=N({coolShade:.3}),this.paintMat=N({coolShade:.18,rim:.22}),this.cloth.uniforms.uCloth.value=.16,this.seaMat=Pt(n,1),this.seaMesh=new p(Ft(4800,28,96),this.seaMat),this.seaMesh.name=`sea`,this.seaMesh.frustumCulled=!1,this.seaMesh.renderOrder=pe(`sea`)?Dt:Ot,this.surfMat=It(n),this.driftMat=Lt(),this.beamMat=Rt(),this.smokeMat=zt()}setDetail(e){if(e===this.detail)return;this.detail=e,this.seaMesh.renderOrder=pe(`sea`)?Dt:Ot;let t=e===`low`?0:1;this.seaMat.defines.SEA_Q!==t&&(this.seaMat.defines.SEA_Q=t,this.seaMat.needsUpdate=!0),this.course&&this.build(this.course)}setCourse(e){e!==this.course&&(this.course=e,this.build(e))}reset(){this.pieces.reset(),this.legends.reset()}beats(e,t){this.course&&ie(this.course)&&this.pieces.beats(e,t)}dispose(){for(let e of[...this.root.children])this.root.remove(e);for(let e of this.owned)e.dispose();this.owned.length=0,this.pieces.clear(),this.windows=[],this.lamps=[],this.pierLamps=[],this.pierHalo=null,this.fire=null,this.light=null,this.beam=null,this.gulls=null,this.wheel=[],this.hang=[]}keep(e){return this.owned.push(e),e}add(e,t=this.mat,n=-1/0,r=1/0,i=!0){let a=new p(this.keep(e),t);return n>-1/0&&this.windows.push({m:a,z0:n,z1:r}),a.castShadow=i&&t!==this.glow,a.receiveShadow=!0,a.matrixAutoUpdate=!1,a.updateMatrix(),this.root.add(a),a}inst(e,t,n=this.mat){let r=new d(this.keep(e),n,Math.max(1,t));return r.castShadow=!0,r.receiveShadow=!0,r}build(e){if(this.dispose(),!ie(e))return;this.sea=ne(e);let t=this.detail===`low`;if(this.root.add(this.seaMesh),le(t?`low`:`full`,()=>{this.fence(e,t),this.brow,this.moorWall(e,t),this.moorStones(e,t),this.gullies(e,t),this.stacks(e,t),this.surf(e,t),this.beacon(e,t),this.lighthouse(e,t),this.harbour(e,t),this.birds(e,t)}),this.pieces.lantern=this.light,this.root.add(this.pieces.root),this.root.add(this.legends.root),this.pierLamps.length){let e=new d(this.keep(new E(1,1)),this.haloMat,this.pierLamps.length);this.pierLamps.forEach(([t,n,r],i)=>{e.setMatrixAt(i,new v().compose(new c(t,n,-r),new w,new c(7,7,7))),e.setColorAt(i,new S(0,0,0))}),e.frustumCulled=!1,e.renderOrder=7,e.name=`pier-halos`,this.root.add(e),this.pierHalo=e}}fence(e,t){let r=kt*(t?2:1),a=i(e).harbour+8,o=Math.ceil((a-4)/r)+1,s=F(new T(.06,.08,1.45,t?4:5,1),ot,{pos:[0,.62,0]}),l=[F(new T(.035,.035,1,4,1),ct,{pos:[0,1.15,.5],rot:[Math.PI/2,0,0]})];t||l.push(F(new T(.03,.03,1,4,1),ct,{pos:[0,.38,.5],rot:[Math.PI/2,0,0]}));let u=M(l),d=[];for(let e=0;e<4;e++)d.push(D(.03,1.1,.12,st,[0,.72+e%2*.05,(e+.5)/4]));let f=M(d),p=this.inst(s,o,this.fenceMat),m=this.inst(u,o,this.fenceMat),h=t?null:this.inst(f,o,this.fenceMat);h&&(h.castShadow=!1);let g=Math.ceil(o/At),_=this.inst(Wt(mt),g,this.cloth),v=t?null:this.inst(Wt(ht),g,this.cloth),y=F(new T(.025,.025,1,4,1),ot,{pos:[0,1.85,0]}),b=t?null:this.inst(y,g,this.fenceMat),x=n(e),S=e=>{let t=0;for(let n of x)e<n.zL-30||e>n.zL+n.column+20||(t=Math.max(t,Ht(n.zL-24,n.zL-6,e)*(1-Ht(n.zL+n.column-10,n.zL+n.column+14,e))));return t},C=0,E=0,O=0,k=0,A=0,j=null;for(let t=0;t<o;t++){let n=Math.min(a,4+t*r),i=Mt(e,n),o=I(e,i,n);if(J.set(i,o-.06,-n),K.compose(J,q.identity(),Y.set(1,1,1)),p.setMatrixAt(C++,K),j){let e=J.clone().sub(j),t=e.length();if(q.setFromUnitVectors(new c(0,0,1),e.clone().normalize()),K.compose(j,q,Y.set(1,1,t)),m.setMatrixAt(E,K),h){let t=Math.atan2(e.x,e.z);q.setFromAxisAngle(X,t),K.compose(j,q,Y.set(1,1,Math.hypot(e.x,e.z)));let n=K.elements;n[9]+=e.y,h.setMatrixAt(E,K)}E++}if(j=J.clone(),t%At===0){b&&b.setMatrixAt(O++,K.compose(J,q.identity(),Y.set(1,1,1)));let e=S(n),r=Math.PI+(Z(t,3)-.5)*.3,i=-.18-e*1.35;q.setFromAxisAngle(X,r).multiply(new w().setFromAxisAngle(new c(0,0,1),-i)),K.compose(J.clone().add(new c(0,b?1.98:1.2,0)),q,Y.set(1,1,1)),!v||Math.floor(t/At)%2==0?_.setMatrixAt(k++,K):v.setMatrixAt(A++,K)}}p.count=C,m.count=E,h&&(h.count=E),b&&(b.count=O),_.count=k,v&&(v.count=A);for(let e of[b,_,v])e&&(e.castShadow=!1);for(let e of[p,m,h,b,_,v])e&&(e.computeBoundingSphere(),e.name=`fence`,this.root.add(e))}brow(e,t){let r=oe({rx:.5,rz:.5,h:1,foot:3,layers:t?4:6,sides:t?5:7,rock:[it,rt,at],lie:j,taper:.25,shift:.2,dip:.2,warp:.35,rough:.35,lieMin:.12,seed:2880}),a=[],o=n(e),s=i(e).descent;for(let n=40,r=0;n<s;r++){if(n+=(t?34:18)+Z(r,61)*22,o.some(e=>n>e.zL-12&&n<e.zL+6)||Math.abs(n-ue.z)<20||Math.abs(n-ae(e))<30)continue;let i=$(e,n)+1.6+Z(r,62)*2.5,s=e.ground($(e,n)-.2,n),c=3+Z(r,63)*5;a.push([i,s-c*.55,n,c,Z(r,64)*6.28])}let c=this.inst(r,a.length,this.rockMat);a.forEach(([e,t,n,r,i],a)=>{q.setFromAxisAngle(X,i),K.compose(J.set(e,t,-n),q,Y.set(r,r*.8,r)),c.setMatrixAt(a,K)}),c.computeBoundingSphere(),c.name=`brow`,this.root.add(c)}moorWall(e,t){let n=2.6,r=[];if(t)r.push(F(new T(.42,.55,1,5,2),H,{pos:[0,.48,0],rot:[0,.3,0],scale:[1,1,n*1.04/1],jitter:.12})),r.push(F(new T(.36,.42,.14,5,1),j,{pos:[0,1,0],rot:[0,.3,0],scale:[1,1,n*1.02/.82],jitter:.06}));else{for(let e=0;e<3;e++)r.push(F(new _(.62,.42,.9),e%2?H:U,{pos:[0,.21,-2.6/2+.45+e*.86],jitter:.07}));for(let e=0;e<3;e++)r.push(F(new _(.5,.36,.82),e%2?U:H,{pos:[0,.6,-2.6/2+.85+e*.86],jitter:.07}));for(let e=0;e<6;e++)r.push(F(new _(.38,.32,.16),e%2?U:H,{pos:[0,.94,-1.08+e*.43],rot:[.12*(e%3-1),0,0],jitter:.04}));r.push(F(new _(.42,.08,n*.98),j,{pos:[.02,1.12,0],jitter:.03}))}let a=M(r),o=[],s=i(e).descent,c=4.2;for(let t=210;t<s;t+=n*1){if(Z(Math.floor(t/37),11)<.16)continue;let r=e.centerX(t)-e.halfWidth(t)-c,i=e.centerX(t+n)-e.halfWidth(t+n)-c;o.push([r,I(e,r,t),t,Math.atan2(i-r,n)])}for(let r=0;r<40;r++){let i=300+r*210+Z(r,5)*90;if(i>s-40)break;let a=30+Z(r,6)*80,l=e.centerX(i)-e.halfWidth(i)-c;for(let s=1.5;s<a;s+=n){if(t&&Z(r,Math.floor(s))<.2)continue;let n=l-s,a=i+s*.12;o.push([n,I(e,n,a),a,Math.PI/2+.12])}}let l=this.inst(a,o.length);o.forEach(([e,t,n,r],i)=>{q.setFromAxisAngle(X,r),K.compose(J.set(e,t-.12,-n),q,Y.set(1,.85+Z(i,1)*.3,1)),l.setMatrixAt(i,K)}),l.computeBoundingSphere(),l.name=`moor-wall`,this.root.add(l)}moorStones(e,t){let n=F(new l(1,0),at,{jitter:.35}),r=F(new u(.8,5,3,0,Math.PI*2,0,Math.PI/2),j,{pos:[.15,.55,-.1],scale:[1,.45,1],jitter:.1}),a=M([n,r]),o=[],s=i(e).sheds,c=t?24:12;for(let t=120,n=0;t<s;t+=c,n++){let r=9+Z(n,21)*120,i=e.centerX(t)-e.halfWidth(t)-r,a=t+Z(n,22)*c;o.push([i,I(e,i,a),a,.6+Z(n,23)*1.6,Z(n,24)*6.28])}let d=this.inst(a,o.length);o.forEach(([e,t,n,r,i],a)=>{q.setFromAxisAngle(X,i),K.compose(J.set(e,t-r*.35,-n),q,Y.set(r*1.3,r*.8,r)),d.setMatrixAt(a,K)}),d.computeBoundingSphere(),d.name=`moor-stones`,this.root.add(d);let f=[];for(let t=0;t<14;t++){let n=260+t*330+Z(t,31)*120;if(n>s)break;let r=e.centerX(n)-e.halfWidth(n)-18-Z(t,32)*50,i=I(e,r,n),a=1.6+Z(t,33)*1.4;f.push(F(new g(.9,a,6,3),U,{pos:[r,i+a/2-.1,-n],jitter:.18})),f.push(F(new u(.35,5,3),H,{pos:[r,i+a-.05,-n],jitter:.08}))}f.length&&(this.add(M(f)).name=`cairns`)}gullies(e,t){let r=[],i=[],a=[],o=[],s=[],c=[];for(let l of n(e)){this.lip(e,l,r),this.sock(e,l,i),this.geoWalls(e,l,c,t);let n=t?70:220,u=e.baseY(l.zL);for(let t=0;t<n;t++){let n=Z(l.index*977+t,41),r=Z(l.index*977+t,42),i=l.zL-4+n*(l.column+8),c=l.bx+2.5+r*($(e,i)-l.bx+7),d=u-26-r*10;a.push(c,d,-i),o.push(Z(t,l.index),Z(t+7,l.index),Z(t+13,l.index),Z(t+29,l.index)),s.push(40+n*8,6+r*4,3.4)}}if(this.add(M(t?[...r,...i.map(e=>(e.deleteAttribute(`aSway`),e))]:r)).name=`cornices`,c.length&&(this.add(M(c),this.rockMat).name=`geo-walls`),i.length&&!t){let e=new p(this.keep(M(i)),this.cloth);e.name=`windsocks`,e.castShadow=!0,this.root.add(e)}let l=this.keep(new b);l.setAttribute(`position`,new f(new Float32Array(a),3)),l.setAttribute(`aSeed`,new f(new Float32Array(o),4)),l.setAttribute(`aSpan`,new f(new Float32Array(s),3));let u=new h(l,this.driftMat);u.frustumCulled=!1,u.name=`spindrift`,u.renderOrder=3,this.root.add(u)}geoWalls(e,t,n,r){let i=this.sea-25;for(let[a,o]of[[t.zL-10,1],[t.zL+t.mouth-1,-1]]){let s=Mt(e,a)+.15,c=Math.max(s+20,Nt(e,a+o*14,this.sea)+8),l=r?8:16,u=null,d=null;for(let r=0;r<=l;r++){let f=s+(c-s)*r/l,p=a+o*(Z(t.index*31+r,o>0?5:6)-.5)*3,m=[f,Math.max(i,P(e,f,a+o*16))+.2,-p],h=[f,i,-p];if(u&&d){let e=r%3?rt:it;n.push(A(d,h,m,u,e)),n.push(A(u,m,h,d,e));let a=u[1]-i;for(let e=1;e<6;e++){let s=i+e/6*a+(Z(r,e+t.index)-.5)*6;if(s>Math.min(u[1],m[1])-2)continue;let c=o*-.6;n.push(A([u[0],s,u[2]+c],[m[0],s+1.2,m[2]+c],[m[0],s+2.4,m[2]+c],[u[0],s+1.6,u[2]+c],e%2?at:j))}}u=m,d=h}}}lip(e,t,n){let r=t.zL,i=e.centerX(r)+9.5,a=Mt(e,r)-.3,o=[[-1.6,-.02,0],[-.4,.04,0],[.35,.03,0],[.85,-.1,1],[1.1,-.4,1],[.95,-.85,2],[.5,-1.25,2]],s=[j,new S(`#D4DCF0`),new S(`#9CA6CA`)];for(let c=0;c<16;c++){let l=i+(a-i)*c/16,u=i+(a-i)*(c+1)/16,d=e.ground(l,r-1.8),f=e.ground(u,r-1.8),p=.65+.7*Z(t.index*53+c,71),m=.65+.7*Z(t.index*53+c+1,71);for(let e=0;e+1<o.length;e++){let[t,i]=o[e],[a,c,h]=o[e+1],g=[l,d+i,-(r+t*(t>0?p:1))],_=[u,f+i,-(r+t*(t>0?m:1))],v=[l,d+c,-(r+a*(a>0?p:1))],y=[u,f+c,-(r+a*(a>0?m:1))];n.push(A(g,_,y,v,s[h]))}}}sock(e,t,n){let r=t.zL-1,i=Mt(e,r),a=I(e,i,r);n.push(Ut(F(new T(.035,.05,5.2,5,1),st,{pos:[0,2.6,0]}),i,a,r));for(let e=0;e<5;e++){let t=.34-e*.04,o=t-.04,s=new T(o,t,.42,8,1,!0),c=new Float32Array(s.getAttribute(`position`).count).fill(Math.min(1,e/4+.1)),l=F(s,e%2?_t:gt,{pos:[0,5.4+e*.42,0]});l.setAttribute(`aSway`,new f(new Float32Array(l.getAttribute(`position`).count).fill(c[0]),1)),l.applyMatrix4(new v().makeRotationZ(.14)),n.push(Ut(l,i,a,r))}for(let e of n)e.getAttribute(`aSway`)||e.setAttribute(`aSway`,new f(new Float32Array(e.getAttribute(`position`).count),1))}stacks(e,t){let n=[{h:5,rx:.5,rz:.4,layers:13,seed:1514},{h:3,rx:.55,rz:.45,layers:10,seed:1515},{h:1.6,rx:.6,rz:.5,layers:7,seed:1516}].filter((e,n)=>!t||n===1).map(e=>oe({rx:e.rx,rz:e.rz,h:e.h,layers:t?Math.ceil(e.layers*.6):e.layers,sides:t?6:8,rock:[it,rt,at],lie:null,taper:.28,shift:.12,dip:.07,warp:.25,bays:.25,rough:.3,seed:e.seed})),r=[[],[],[]],o=i(e).sheds-200,s=a(e).find(e=>e.verb===`stacks`);for(let[n,i]of(s?.targets??[]).entries()){let a=Nt(e,i.z,this.sea),o=12+Z(n,151)*8;r[t?0:n%2?1:2].push([a+26+Z(n,152)*24,i.z+(Z(n,153)-.5)*16,o,Z(n,154)*6.28,0])}let c=0;for(let n=60;n<o&&(n+=(t?220:120)+Z(c,51)*140,!(n>o));c++){let i=Nt(e,n,this.sea),a=40+Z(c,52)*220,o=16+Z(c,54)*20,s=t?0:Math.floor(Z(c,53)*3);r[s].push([i+a,n,o,Z(c,55)*6.28,0]),Z(c,56)<.45&&r[t?0:(s+1)%3].push([i+a+20+Z(c,57)*24,n+14+Z(c,58)*30,o*.55,Z(c,59)*6.28,0])}this.stackSpots=[],n.forEach((e,t)=>{let n=r[t];if(!n.length)return;let i=this.inst(e,n.length,this.rockMat);n.forEach(([e,t,n,r],a)=>{q.setFromAxisAngle(X,r),K.compose(J.set(e,this.sea-n*.6,-t),q,Y.set(n,n,n)),i.setMatrixAt(a,K),this.stackSpots.push([e,t,n*.5])}),i.computeBoundingSphere(),i.name=`sea-stacks`,this.root.add(i)})}surf(e,t){let n=[],r=[],i=[],a=[],o=this.sea+.15,s=t?8:4,c=-1,l=0,u=e.finishZ+400;for(let t=-60;t<=u;t+=s){let u=Nt(e,t,this.sea),d=n.length/3;n.push(u-.6,o,-t,u+9,o,-t),r.push(0,1),i.push(l,l),c>=0&&a.push(c,d,c+1,c+1,d,d+1),c=d,l+=s}for(let[e,t,s]of this.stackSpots){let c=n.length/3;for(let l=0;l<=14;l++){let u=l/14*Math.PI*2,d=s*.95;if(n.push(e+Math.sin(u)*d,o,-(t+Math.cos(u)*d),e+Math.sin(u)*(d+6.3),o,-(t+Math.cos(u)*(d+6.3))),r.push(0,1),i.push(l*6,l*6),l>0){let e=c+(l-1)*2,t=c+l*2;a.push(e,t,e+1,e+1,t,t+1)}}}let d=new b;d.setAttribute(`position`,new f(new Float32Array(n),3)),d.setAttribute(`aU`,new f(new Float32Array(r),1)),d.setAttribute(`aS`,new f(new Float32Array(i),1)),d.setIndex(a);let m=new p(this.keep(d),this.surfMat);m.frustumCulled=!1,m.renderOrder=-7,m.name=`surf`,this.root.add(m)}beacon(e,t){let n=ue.z,r=$(e,n)+ue.e,i=P(e,r,n),a=[];a.push(F(new u(6.4,9,4,0,Math.PI*2,0,Math.PI/2),j,{pos:[0,-.4,0],scale:[1,.32,1],jitter:.3}));let o=1.5;a.push(F(new T(2.1*o,2.5*o,5.2*o,t?8:12,4),U,{pos:[0,2.6*o,0],jitter:.08}));for(let e=0;e<4;e++)a.push(F(new T((2.52-e*.1)*o,(2.52-e*.1)*o,.1,t?8:12,1),H,{pos:[0,(.8+e*1.3)*o,0]}));a.push(F(new T(2.55*o,2.15*o,.5*o,t?8:12,1),H,{pos:[0,5.4*o,0]})),a.push(F(new T(2.6*o,2.6*o,.2,t?8:12,1),j,{pos:[0,5.75*o,0]})),a.push(D(.2,2.2,1.1,G,[-2.25*o,1.1,0]));let s=t?6:10;for(let e=0;e<s;e++){let t=e/s*Math.PI*2;a.push(re([Math.cos(t)*.7*o,5.85*o,Math.sin(t)*.7*o],[Math.cos(t)*1.15*o,7.3*o,Math.sin(t)*1.15*o],.07,W))}a.push(F(new T(1.18*o,1.18*o,.1,10,1,!0),W,{pos:[0,7.3*o,0]})),a.push(F(new T(.72*o,.72*o,.1,10,1),W,{pos:[0,5.85*o,0]})),this.add(M(Q(a,r,i,n,0)),this.mat,n-10,n+10).name=`beacon`;let c=M([F(new g(1.4,2.2,7,1),new S(`#FFB060`),{pos:[0,10.65,0],jitter:.16}),F(new g(.75,2,5,1),new S(`#FFE0A0`),{pos:[.3,11.150000000000002,.15],jitter:.12})]),l=this.add(M(Q([c],r,i,n,0)),this.glow,n-10,n+10,!1);l.name=`beacon-fire`,this.fire=[r,i+7*o,n];let d=new E(1,1);d.translate(.5,.5,0);let f=new p(this.keep(d),this.smokeMat);f.position.set(r,i+7.2*o,-n),f.rotation.set(0,Math.PI,0),f.scale.set(60,26,1),f.frustumCulled=!1,f.renderOrder=4,f.name=`beacon-smoke`,this.root.add(f),this.windows.push({m:f,z0:n-10,z1:n+10})}lighthouse(e,t){let n=ae(e),r=$(e,n)+ee.e+4,i=P(e,r,n),a=[],o=t?10:16;a.push(F(new T(2.4,3.3,24,o,1),lt,{pos:[0,12,0]})),a.push(F(new T(3.6,3.7,.9,o,1),H,{pos:[0,.45,0]}));for(let e=1;e<6;e++){let t=24*e/6,n=3.3-.9*t/24;a.push(F(new T(n+.06,n+.06,.18,o,1,!0),ut,{pos:[0,t,0]}))}if(a.push(F(new T(2.86,2.98,3.2,o,1,!0),dt,{pos:[0,12,0]})),a.push(D(.3,2.3,1.3,G,[-3.15,1.6,0])),!t)for(let[e,t]of[[6.5,.4],[11.5,-.6],[17,.2],[21,-.3]])a.push(D(.25,1.1,.6,G,[-Math.cos(t)*(3.15-.9*e/24),e,Math.sin(t)*(3.15-.9*e/24)],[0,-t,0]));a.push(F(new T(3.4,2.5,.5,o,1),W,{pos:[0,24.2,0]})),a.push(F(new T(3.3,3.3,.12,o,1,!0),W,{pos:[0,25.4,0]}));for(let e=0;e<(t?8:16);e++){let n=e/(t?8:16)*Math.PI*2;a.push(re([Math.cos(n)*3.25,24.4,Math.sin(n)*3.25],[Math.cos(n)*3.25,25.45,Math.sin(n)*3.25],.04,W))}a.push(F(new T(1.9,1.9,.5,t?8:12,1),W,{pos:[0,24.7,0]})),a.push(F(new g(2.2,1.6,t?8:12,1),W,{pos:[0,28.4,0]})),a.push(F(new u(.35,6,4),W,{pos:[0,29.3,0]}));for(let e=0;e<(t?6:10);e++){let n=e/(t?6:10)*Math.PI*2;a.push(re([Math.cos(n)*1.85,24.95,Math.sin(n)*1.85],[Math.cos(n)*1.85,27.6,Math.sin(n)*1.85],.06,W))}a.push(D(6,3.4,9,ut,[-8,1.7,0])),a.push(F(new T(0,4.9,2.6,4,1).rotateY(Math.PI/4),dt,{pos:[-8,4.7,0],scale:[.95,1,1.35]})),a.push(F(new T(0,3.43,1.82,4,1).rotateY(Math.PI/4),j,{pos:[-8,5.17,0],scale:[.95,1,1.35]})),a.push(D(.8,2.2,.8,U,[-8,5.4,3.2])),a.push(D(.12,2,1,G,[-11.03,1.1,2.4])),this.add(M(Q(a,r,i,n,0)),this.paintMat).name=`lighthouse`;let s=M(Q([F(new T(1.8,1.8,2.6,t?8:12,1),G,{pos:[0,26.25,0]}),D(.1,1.2,1.2,G,[-11.03,1.8,-2]),D(.1,1.2,1.2,G,[-11.03,1.8,1])],r,i,n,0));this.add(s,this.glow).name=`lighthouse-lamp`,this.light=[r,i+24+2.3,n];let c=new T(26,.9,900,t?10:18,1,!0);c.rotateZ(Math.PI/2),c.translate(450,0,0);let l=new p(this.keep(c),this.beamMat);l.position.set(r,i+24+2.3,-n),l.frustumCulled=!1,l.renderOrder=5,l.name=`lighthouse-beam`,this.root.add(l),this.beam=l}harbour(e,n){let r=i(e),a=e.finishZ,o=[],s=[];for(let t=0,n=r.descent+70;n<r.harbour+40;t++){let r=5+Z(t,71)*2,i=7+Z(t,72)*4,a=Z(t,73)<.7?-1:1,c=a<0?5+Z(t,74)*3:Math.max(1.5,e.edgeLimit(n)+.3),l=e.centerX(n)+a*(e.halfWidth(n)+c+r/2),u=a<0?I(e,l,n):e.ground($(e,n)-.5,n),d=3.2+Z(t,75)*1.2,f=[];if(f.push(D(r,d,i,Z(t,76)<.5?ft:pt,[0,d/2,0])),f.push(F(new T(0,r*.74,r*.55,4,1).rotateY(Math.PI/4),dt,{pos:[0,d+r*.27,0],scale:[1,1,i/r*1.02]})),f.push(F(new T(0,r*.59,r*.44,4,1).rotateY(Math.PI/4),j,{pos:[0,d+r*.325+.08,0],scale:[1,1,i/r*1.02]})),a>0)for(let e of[-i/2+.4,i/2-.4])for(let t of[-r/2+.3,r/2-.3])f.push(D(.25,18,.25,ft,[t,-9,e]));let p=-a*(r/2+.02);f.push(D(.06,2.2,1.6,new S(`#5A4A40`),[p,1.1,0]));let m=D(.06,.8,.9,G,[p,d-.8,i/4]);o.push(...Q(f,l,u,n,Math.PI/2*0)),s.push(...Q([m],l,u,n,0)),this.lamps.push([l-a*(r/2+1.5),u+2,n,11]),n+=i+2+Z(t,77)*9}let c=r.harbour+10,l=Mt(e,c)+3,u=[];u.push(D(6,1.2,40,H,[0,-.6,0],[-.06,0,0])),u.push(D(.6,1.6,40,U,[3.2,-.2,0],[-.06,0,0])),o.push(...Q(u,l,e.ground($(e,c)-.5,c),c+20,0));let d=r.harbour-10,p=a+160,m=[],h=[],_=Math.ceil((p-d)/8);for(let t=0;t<=_;t++){let n=d+t*8,r=e.centerX(n),i=e.halfWidth(n),o=e.ground(r+i,n)+.03,s=n<a?i+14:i+30+10*Math.sin(n*.11)-(n-a)*.1;if(m.push(r+i-.6,o,-n,r+s,o,-n),t>0){let e=(t-1)*2,n=t*2;h.push(e,e+1,n,e+1,n+1,n)}}let v=new b;v.setAttribute(`position`,new f(new Float32Array(m),3)),v.setIndex(h),o.push(F(v,xt));let y=[],x=t=>e.edgeLimit(t)+.05,C=t=>{let n=e.centerX(t);return Math.max(e.ground(n,t)+1.2,e.ground(n-e.halfWidth(t)-e.edgeLimit(t),t)+.35)};for(let t of[-1,1]){let i=t>0?r.harbour+30:r.harbour+60,o=t>0?4.4:3;for(let r=i;r<a;r+=8){let i=e.centerX(r),a=e.halfWidth(r),s=e.ground(i,r),c=t>0?13:x(r+4),l=t>0?s+1.2:C(r+4),u=i+t*(a+c+o/2);y.push(D(o,l-s+2,8.2,r%16<8?H:U,[u,(l+s-2)/2,-(r+4)])),y.push(D(o-.2,.25,8,j,[u,l+.12,-(r+4)])),t<0&&!n&&y.push(F(new T(.22,.28,.7,6,1),W,{pos:[u+o*.3,l+.4,-(r+2)]}))}let c=e.centerX(a),l=e.ground(c,a),u=t>0?l+1.4:C(a)+.2,d=c+t*(e.halfWidth(a)+(t>0?13+o/2:x(a)+4.05));y.push(F(new T(3.6,4,u-l+1.6,12,1),U,{pos:[d,(u+l-1.6)/2,-a]})),y.push(F(new T(3.4,3.4,.25,12,1),j,{pos:[d,u+.05,-a]})),y.push(F(new T(1.1,1.5,8,10,1),lt,{pos:[d,u+4.1,-a]})),y.push(F(new T(1.3,1.3,.3,10,1),W,{pos:[d,u+8.2,-a]})),y.push(F(new g(1.15,1,10,1),W,{pos:[d,u+9.9,-a]})),s.push(F(new T(.8,.8,1.3,8,1),G,{pos:[d,u+9,-a]})),this.lamps.push([d,u+9,a,18]),this.pierLamps.push([d,u+9,a])}o.push(...y);for(let t=0;t<(n?6:11);t++){let n=r.harbour+40+t*22+Z(t,81)*10;if(n>a-14)break;let i=e.centerX(n),s=i+e.halfWidth(n)+5.4+Z(t,82)*3.1999999999999993,c=e.ground(i,n)-.3,l=7+Z(t,83)*4,u=vt[t%vt.length],d=[];d.push(F(new T(1.4,.9,l,8,1),u,{pos:[0,.6,0],rot:[Math.PI/2,0,0],scale:[1,1,.55]})),d.push(F(new g(1.4,2.2,8,1),u,{pos:[0,.6,-l/2-1],rot:[-Math.PI/2,0,0],scale:[1,.55,1]})),d.push(D(2.5,.12,l+1,j,[0,1.36,-.4])),d.push(D(1.6,1.6,2,ut,[0,2.1,1])),d.push(D(1.8,.2,2.3,j,[0,3,1])),d.push(re([0,1.4,-1.8],[0,6.8,-1.8],.07,W)),o.push(...Q(d,s,c,n,(Z(t,84)-.5)*.7+.15))}let w=e.halfWidth(a),E=[],O=1.1,k=Math.floor(w*2/O);for(let t=0;t<4;t++)for(let n=0;n<k;n++){let r=a+t*O,i=r+O,o=(t,n)=>{let r=e.centerX(n)-w+t;return[r,e.ground(r,n)+.04,-n]};E.push(A(o(n*O,r),o((n+1)*O,r),o((n+1)*O,i),o(n*O,i),(n+t)%2?bt:W))}let ee=[];for(let t=0;t<(n?6:11);t++){let n=t%2,i=r.harbour-30+Math.floor(t/2)*44+n*20+Z(t,91)*10;if(i>a+70)break;let o=e.centerX(i),c=12+n*15+Z(t,92)*5,l=o-e.halfWidth(i)-c,u=I(e,l,i)-.3,d=6+Z(t,93)*2.5,f=5+Z(t,94)*2,p=4+Z(t,95)*2.2,m=Z(t,96)<.55?ut:Z(t,96)<.8?pt:new S(`#C8B6A0`),h=[];h.push(D(f,p,d,m,[0,p/2,0])),h.push(F(new T(0,d*.68,d*.42,4,1).rotateY(Math.PI/4),dt,{pos:[0,p+d*.2,0],scale:[f/d*1.05,1,1.02]})),h.push(F(new T(0,d*.51,d*.315,4,1).rotateY(Math.PI/4),j,{pos:[0,p+d*.2525+.08,0],scale:[f/d*1.05,1,1.02]})),h.push(D(.7,1.8,.7,U,[.6,p+d*.3,d/2-.6])),h.push(D(.08,2,.95,new S(`#4A3E3A`),[f/2+.02,1,-d/4])),ee.push(...Q(h,l,u,i,0)),s.push(...Q([D(.08,1,.9,G,[f/2+.03,p*.62,d/5]),D(.08,1,.9,G,[f/2+.03,p*.62,-d/2.6])],l,u,i,0)),this.lamps.push([l+f/2+2,u+2,i,10])}o.push(...ee),this.add(M(o),this.paintMat,r.descent-60,a+260).name=`harbour`;let ne=this.add(M(E),this.paintMat,a-300,a+260,!1);ne.name=`finish-line`,this.add(M(s),this.glow,r.descent-60,a+260).name=`harbour-lights`;let ie=de(`gullhaven`,t.None),{coats:ae,hats:N}=ce(`gullhaven`,ie),oe=[],P=0;for(let t=a-90;t<a+16;t+=3.1){if(P++,n&&P%2)continue;let r=e.centerX(t)-e.halfWidth(t)-x(t)-.6-Z(P,97)*1.6,i=Math.max(C(t),I(e,r,t))+.05;oe.push({x:r,y:i,z:-(t+(Z(P,98)-.5)*1.2),face:1,coat:ae[P%ae.length],hat:N[P*3%N.length]})}if(oe.length){let e=this.add(se(oe,`gullhaven`,n?te:1),this.mat,r.harbour,a+200);e.name=`onlookers`,e.castShadow=!1}}birds(e,t){let r=e=>{let t=t=>[t[0]*e,t[1],t[2]],n=t([.06,.02,.1]),r=t([.62,.16,.04]),i=t([.6,.15,-.16]),a=t([.06,.02,-.12]),o=t([1.22,.04,-.12]),s=t([1.18,.04,-.22]);return[A(n,r,i,a,St),A(a,i,r,n,yt),A(r,o,s,i,Ct),A(i,s,o,r,yt)]},i=M([F(new y(.1,0),yt,{scale:[1,.9,3.4]}),F(new y(.07,0),yt,{pos:[0,.04,.32]}),A([0,.01,-.26],[.09,0,-.44],[-.09,0,-.44],[0,.01,-.26],St),...r(1),...r(-1)]),a=t?2:4,o=n(e),s=t?14:30,c=this.inst(i,o.length*a+s,this.mat);c.castShadow=!1;for(let t of o){let n=e.baseY(t.zL);for(let e=0;e<a;e++){let r=t.zL+10+e/a*t.column*.8+Z(t.index,e)*8;this.hang.push([t.bx+(Z(e,t.index+3)-.5)*5,n+9+Z(e,t.index+5)*14,r,Z(e,t.index+7)*6.28,this.hang.length])}}for(let t=0;t<s;t++){let n=150+t/s*(e.finishZ-200)+Z(t,91)*60,r=Nt(e,n,this.sea),i=$(e,n),a=e.baseY(n)-20-Z(t,92)*60;this.wheel.push([this.hang.length+t,(i+r)/2+30+Z(t,93)*60,a,n,18+Z(t,94)*30,.15+Z(t,95)*.12,Z(t,96)*6.28])}c.count=this.hang.length+this.wheel.length,c.frustumCulled=!1,c.name=`gulls`,this.gulls=c,this.place(0,-1e9),this.root.add(c)}place(e,t){let n=this.gulls;if(n){for(let[r,i,a,o,s]of this.hang){if(Math.abs(a-t)>500&&t>-1e8)continue;let l=Math.sin(e*1.3+o)*.12,u=new w().setFromAxisAngle(X,Math.PI/2+Math.sin(o)*.3).multiply(new w().setFromAxisAngle(new c(0,0,1),l));K.compose(J.set(r,i+Math.sin(e*.9+o)*.6,-a),u,Y.set(1.1,1.1,1.1)),n.setMatrixAt(s,K)}for(let[r,i,a,o,s,l,u]of this.wheel){if(Math.abs(o-t)>900&&t>-1e8)continue;let d=e*l+u,f=new w().setFromAxisAngle(X,-d).multiply(new w().setFromAxisAngle(new c(0,0,1),.35));K.compose(J.set(i+Math.cos(d)*s,a+Math.sin(d*2)*3,-(o+Math.sin(d)*s)),f,Y.set(1.2,1.2,1.2)),n.setMatrixAt(r,K)}n.instanceMatrix.needsUpdate=!0}}update(e,t,n,r,i,a,o){if(!this.course)return;let c=+!s(),l=this.detail===`low`;this.seaMesh.position.set(a.position.x,this.sea,a.position.z),this.seaMesh.updateMatrixWorld();let u=l?520:900;for(let e of this.windows)e.m.visible=r.z>e.z0-u&&r.z<e.z1+120;this.surfMat.uniforms.uFoam.value.copy(o.snowLit).lerp(o.fog,.25),this.surfMat.uniforms.uFoamShade.value.copy(o.snowShade).lerp(o.fog,.35),this.surfMat.uniforms.uLive.value=c*+!l,this.driftMat.uniforms.uLit.value.copy(o.snowLit).lerp(o.rim,.2),this.driftMat.uniforms.uShade.value.copy(o.snowShade).lerp(o.snowLit,.4),this.driftMat.uniforms.uLive.value=c,this.driftMat.uniforms.uScale.value=1500,this.smokeMat.uniforms.uLit.value.copy(o.clouds.lit).lerp(o.fog,.5),this.smokeMat.uniforms.uShade.value.copy(o.clouds.shade).lerp(o.fog,.55),this.smokeMat.uniforms.uLive.value=c,this.place(t*c,r.z);let d=O.uLampK.value;this.beam&&(this.beam.rotation.set(0,t*c*.63,-.025),this.beamMat.uniforms.uK.value=.26*Math.max(0,Math.min(1,(d-.6)/.8)),this.beam.visible=this.beamMat.uniforms.uK.value>.004);let f=Math.max(0,Math.min(1.6,(d-.35)/.8));this.glow.uniforms.uEmissiveStrength.value=Math.max(.35*!!this.fire,Math.min(1.25,f*1.3)),this.fire&&Math.abs(this.fire[2]-r.z)<220&&k(this.fire[0],this.fire[1],-this.fire[2],Et.r,Et.g,Et.b,22,.6*(.85+.15*Math.sin(t*9*c))),this.light&&Math.abs(this.light[2]-r.z)<400&&k(this.light[0],this.light[1],-this.light[2],1,.97,.9,30,.3+.5*Math.min(1,d)),this.pieces.update(this.course,t,r,i,n===`run`,l,s(),d);let p=this.course;if(this.legends.update(p,t,e,r,i,n===`run`,l,s(),this.sea,e=>Nt(p,e,this.sea)),this.pierHalo){let e=this.pierLamps.some(e=>Math.abs(e[2]-r.z)<700);if(this.pierHalo.visible=e&&f>.02,this.pierHalo.visible){let e=Math.min(1,f)*(.85+.15*Math.sin(t*2.1*c));for(let t=0;t<this.pierLamps.length;t++)this.pierHalo.setColorAt(t,new S().copy(wt).multiplyScalar(e));this.pierHalo.instanceColor&&(this.pierHalo.instanceColor.needsUpdate=!0)}}if(!(f<=.02))for(let[e,t,n,i]of this.lamps)n>r.z-30&&n<r.z+160&&k(e,t,-n,Tt.r,Tt.g,Tt.b,i,.5*Math.min(1,f))}},Ht=(e,t,n)=>{let r=n<=e?0:n>=t?1:(n-e)/(t-e);return r*r*(3-2*r)};function Ut(e,t,n,r){return e.applyMatrix4(new v().makeTranslation(t,n,-r)),e}function Wt(e){let t=new b;t.setAttribute(`position`,new f(new Float32Array([0,0,0,.95,.16,0,0,.36,0,0,0,0,0,.36,0,.95,.16,0]),3)),t.setAttribute(`aSway`,new f(new Float32Array([0,1,0,0,0,1]),1));let n=new Float32Array(18);for(let t=0;t<6;t++)n.set([e.r,e.g,e.b],t*3);return t.setAttribute(`color`,new f(n,3)),t.computeVertexNormals(),t}export{Vt as GullhavenWorld};