import"./sim-WGSXALT-.js";import{t as e}from"./defineProperty-BbfpZ9Tg.js";import{t}from"./chaos-CUuS5MLL.js";import{d as n,i as r}from"./charms-CMstO_L4.js";import{y as i}from"./course-qgUKIdqd.js";import{o as a}from"./motion-49A_Vkhn.js";import{A as o,B as s,Bn as c,Dn as l,Q as u,Tn as d,U as f,V as p,Z as m,a as h,at as g,bn as _,d as v,fn as y,h as b,i as x,it as S,k as C,l as w,o as T,p as E,pt as D,wn as O,xt as k,y as A,yt as ee,zn as te}from"./three.core-DIgiH0b1.js";import{Cn as j,Ct as ne,Dn as M,Tt as N,_n as re,b as ie,bn as P,h as ae,mn as oe,un as se,wt as ce,yn as le}from"./meshes-7zf4iX1Z.js";import{Ct as ue,Rt as de,Tt as fe,cn as pe,dn as me,ln as he,on as ge,sn as _e,wt as ve}from"./index-QeAWeokn.js";import{t as ye}from"./presence-Bd15FgPB.js";function F(e,t){let n=e.index?e.toNonIndexed():e;n.deleteAttribute(`uv`),n.computeVertexNormals();let r=new E(t),i=n.getAttribute(`position`).count,a=new Float32Array(i*3);for(let e=0;e<i;e++)a.set([r.r,r.g,r.b],e*3);return n.setAttribute(`color`,new h(a,3)),n}function be(){let e=`#E4EEFA`,t=`#B9C8E4`,n=`#3A4560`;return{body:se([F(new s(.95,1).scale(1,1.25,.85).translate(0,1.55,0),e),F(new s(.6,1).scale(1,.9,.6).translate(0,1.35,-.42),t),F(new s(.55,1).translate(0,2.55,-.05),e),F(new d(.34,10,8).scale(1,.85,.6).translate(0,2.5,-.38),n),F(new d(.06,6,5).translate(-.12,2.6,-.58),`#FFE08A`),F(new d(.06,6,5).translate(.12,2.6,-.58),`#FFE08A`),F(new x(.26,.06,.06).translate(0,2.36,-.55),`#FFFFFF`),F(new A(.26,.3,.9,7).translate(-.4,.45,0),t),F(new A(.26,.3,.9,7).translate(.4,.45,0),t),F(new x(.42,.16,.6).translate(-.4,.06,-.1),n),F(new x(.42,.16,.6).translate(.4,.06,-.1),n)]),arm:se([F(new A(.2,.24,1.3,7).translate(0,-.65,0),e),F(new d(.24,8,6).translate(0,-1.35,0),n)])}}function xe(){return se([F(new x(2.2,.8,1.2).translate(0,.6,0),`#FF4D2E`),F(new x(2.6,.12,.12).translate(0,.05,-.5),`#FFD34D`),F(new x(2.6,.12,.12).translate(0,.05,.5),`#FFD34D`),F(new x(.8,.7,.8).translate(.3,1.3,0),`#FFD34D`),F(new s(.45,0).translate(-3.4,.9,0),`#8A5A3C`),F(new b(.08,.6,4).translate(-3.6,1.5,.2),`#5A3A28`),F(new b(.08,.6,4).translate(-3.6,1.5,-.2),`#5A3A28`),F(new s(.45,0).translate(-5,1,0),`#8A5A3C`),F(new d(.12,6,5).translate(-5.4,1.1,0),`#FF4D2E`)])}function Se(){return new _({transparent:!0,depthWrite:!1,uniforms:{uTime:j.uTime,uLit:j.uSnowLit,uShade:j.uSnowShade,uDeep:j.uSnowDeep,uSunDir:j.uSunDir,uSunColor:j.uSunColor,uInk:{value:new E(Ce)},uFog:j.uFog,uFogNear:j.uFogNear,uFogFar:j.uFogFar},vertexShader:`
varying vec2 vQ;
varying float vH;
varying float vSeed;
varying float vFog;
varying vec3 vSun;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uSunDir;
void main() {
vQ = position.xy * 2.0;
vec4 center = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
float s = length(instanceMatrix[0].xyz);
vH = instanceMatrix[2].z;
vSeed = fract(instanceMatrix[3].x * 0.137 + instanceMatrix[3].z * 0.071);

vSun = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
vec4 mv = center + vec4(position.xy * s, 0.0, 0.0);
vFog = smoothstep(uFogNear, uFogFar, -mv.z);
gl_Position = projectionMatrix * mv;
}
`,fragmentShader:`
uniform float uTime;
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uDeep;
uniform vec3 uSunColor;
uniform vec3 uInk;
uniform vec3 uFog;
varying vec2 vQ;
varying float vH;
varying float vSeed;
varying float vFog;
varying vec3 vSun;
void main() {
float r = length(vQ);
float crest = smoothstep(0.32, 0.72, vH);


float dust = step(1.2, vH);


float ang = atan(vQ.y, vQ.x);
float edge = 0.88 + 0.06 * sin(ang * 5.0 + vSeed * 40.0 + uTime * 1.7) + 0.04 * sin(ang * 9.0 - vSeed * 23.0);
float a = smoothstep(edge, edge - mix(mix(0.1, 0.2, crest), 0.6, dust), r) * mix(1.0, 0.55 * smoothstep(1.5, 1.56, vH) * (1.0 - smoothstep(1.7, 1.95, vH)), dust);
if (a < 0.01) discard;
vec3 n = vec3(vQ, sqrt(max(1.0 - r * r, 0.0)));

float t = smoothstep(-0.25, 0.6, dot(n, vSun));
vec3 powder = mix(mix(uShade, uDeep, 0.3), uLit * uSunColor * 0.92, t);

powder += uLit * uSunColor * smoothstep(0.45, 0.95, n.y) * t * 0.08;

vec3 churn = mix(uInk, mix(uDeep, uShade, 0.25) * 0.55, 0.2 + 0.45 * t);
vec3 col = mix(churn, powder, crest);

col = mix(col, col * vec3(0.36, 0.42, 0.62), smoothstep(0.1, -0.8, n.y) * mix(0.85, 0.55, crest) * (1.0 - dust));
col = mix(col, mix(uLit * uSunColor * 0.9, uShade, 0.3), dust * 0.5);
col = mix(col, uFog, vFog * 0.55);
gl_FragColor = vec4(col, a);
#include <colorspace_fragment>
}
`})}var Ce=`#161C38`;function we(){let e=new s(1,0),t=e.index?e.toNonIndexed():e,n=t.getAttribute(`position`);for(let e=0;e<n.count;e++){let t=n.getX(e),r=n.getY(e),i=n.getZ(e),a=Math.sin(t*12.9898+r*78.233+i*37.719)*43758.5453,o=.74+.4*(a-Math.floor(a));n.setXYZ(e,t*o*1.2,r*o*.8,i*o)}t.deleteAttribute(`uv`),t.deleteAttribute(`normal`),t.computeVertexNormals();let r=t.getAttribute(`normal`),i=new E(`#1E2646`),a=new E(`#303D66`),o=new E(`#8F9DC6`),c=new Float32Array(n.count*3);for(let e=0;e<n.count;e+=3){let t=r.getY(e)>.72?o:e/3%3==0?a:i;for(let n=0;n<3;n++)c.set([t.r,t.g,t.b],(e+n)*3)}return t.setAttribute(`color`,new h(c,3)),t}var Te=96,Ee=52,De={low:{puffs:0,chunks:0},medium:{puffs:12,chunks:8},high:{puffs:24,chunks:14},ultra:{puffs:24,chunks:14}},I=Te+De.high.puffs,L=Ee+De.high.chunks,Oe=16,ke=new c(0,1,0),Ae={low:{puffs:40,chunks:22},medium:{puffs:70,chunks:38},high:{puffs:Te,chunks:Ee},ultra:{puffs:Te,chunks:Ee}},je=(e,t,n)=>{let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)},Me=class{constructor(n){e(this,`course`,void 0),e(this,`root`,new D),e(this,`event`,t.None),e(this,`detail`,`high`),e(this,`puffs`,void 0),e(this,`puffSeeds`,void 0),e(this,`puffData`,new Float32Array(I*5)),e(this,`puffDist`,new Float32Array(I)),e(this,`puffOrder`,[]),e(this,`debris`,void 0),e(this,`chunkSeeds`,void 0),e(this,`e`,new o),e(this,`avFront`,0),e(this,`avBuriedAt`,-1),e(this,`yeti`,new D),e(this,`yetiArmL`,new D),e(this,`yetiArmR`,new D),e(this,`prints`,void 0),e(this,`storm`,void 0),e(this,`storm5`,void 0),e(this,`sleigh`,void 0),e(this,`spirits`,[]),e(this,`near`,new fe),e(this,`danger`,0),e(this,`lastTime`,-1),e(this,`m`,new S),e(this,`q`,new k),e(this,`v`,new c),e(this,`s`,new c),this.course=n,this.puffs=new f(new ee(1,1),Se(),I),this.puffs.frustumCulled=!1,this.puffs.renderOrder=6,this.puffSeeds=new Float32Array(I*4);for(let e=0;e<I*4;e++)this.puffSeeds[e]=Math.random();for(let e=0;e<I;e++)this.puffOrder.push(e);this.debris=new f(we(),P({coolShade:.6,rim:.4,tint:new E(.8,.9,1.25)}),L),this.debris.frustumCulled=!1,this.chunkSeeds=new Float32Array(L*4);for(let e=0;e<L*4;e++)this.chunkSeeds[e]=Math.random();let r=new E;for(let e=0;e<L;e++)this.debris.setColorAt(e,r.setScalar(.78+this.chunkSeeds[e*4+3]*.4));let i=P({coolShade:.4}),a=be(),s=new g(a.body,i);s.castShadow=!0;let l=new g(a.arm,i),u=new g(a.arm,i);this.yetiArmL.position.set(-.95,2.1,0),this.yetiArmR.position.set(.95,2.1,0),this.yetiArmL.add(l),this.yetiArmR.add(u),this.yeti.add(s,this.yetiArmL,this.yetiArmR),this.yeti.scale.setScalar(1.3);let d=F(new A(.28,.28,.02,10).scale(1,1,1.6),`#3A4580`);this.prints=new f(d,P({coolShade:.1}),Oe),this.prints.frustumCulled=!1;let p=P({coolShade:.1,emissive:new E(`#FFD34D`),emissiveStrength:.62});this.storm=new f(ie(!1),p,64),this.storm5=new f(ie(!0),p,16),this.storm.frustumCulled=this.storm5.frustumCulled=!1,this.sleigh=new g(xe(),i),this.sleigh.scale.setScalar(1.8);let m=ae();for(let e=0;e<8;e++){let t=le(new E(e%3==0?`#C8FFF4`:`#8FF3E4`));t.uniforms.uGlow.value=2.6,t.blending=2,t.stencilWrite=!0,t.stencilFunc=517,t.stencilRef=1,t.stencilFuncMask=1,t.stencilWriteMask=0;let n=new g(m,t);n.frustumCulled=!1,n.renderOrder=5,n.scale.setScalar(1.15),this.spirits.push(n)}this.root.add(this.debris,this.puffs,this.yeti,this.prints,this.storm,this.storm5,this.sleigh,...this.spirits,this.near.points),this.hideAll()}setCourse(e){this.course=e}begin(e){this.event=e,this.avBuriedAt=-1,this.danger=0,this.near.clear(),this.hideAll()}hideAll(){this.puffs.visible=!1,this.debris.visible=!1,this.yeti.visible=!1,this.prints.visible=!1,this.storm.visible=this.storm5.visible=!1,this.sleigh.visible=!1;for(let e of this.spirits)e.visible=!1}update(e,n,r){let i=e.dyn,a=this.course,o=0,s=this.lastTime<0?0:Math.max(0,Math.min(.1,n-this.lastTime));this.lastTime=n;let c=i.avalanche,l=this.event===t.Avalanche&&c.phase===2&&!e.s.crashed?Math.max(0,Math.min(1,1-(e.s.z-c.z-4)/56)):0;switch(this.danger+=(l-this.danger)*Math.min(1,s*3),this.danger<.002&&(this.danger=0),ye.air=!e.s.grounded&&!e.s.crashed,this.near.update({course:a,camPos:r,x:e.s.x,z:e.s.z,speed:e.s.speed,boost:e.s.boostGlow,danger:this.danger,live:!e.s.crashed,dt:s,tier:this.detail}),this.event){case t.Avalanche:{let t=i.avalanche;t.phase===1&&(o=.08+t.ticks/180*.25);let a=t.phase===3&&e.s.crashed&&e.s.crashCause===`avalanche`;a&&this.avBuriedAt<0&&(this.avBuriedAt=n);let s=t.phase===2||a&&n-this.avBuriedAt<4;this.puffs.visible=this.debris.visible=s,s&&(t.phase===2?this.avFront=t.z:(this.avFront=t.z+Math.min(n-this.avBuriedAt,1.2)*14,o=.35),this.updateAvalanche(this.avFront,n,r,t.phase===2?e.s:null));break}case t.Yeti:{let e=i.yeti,t=e.phase===1||e.phase===2;if(this.yeti.visible=t,this.prints.visible=e.phase===1||e.phase===2&&e.ticks<240,t){let t=a.ground(e.x,e.z),r=e.phase===2?Math.sin(n*7):0;if(this.yeti.position.set(e.x,t+Math.abs(r)*.12,-e.z),this.yeti.rotation.set(0,e.dir>0?-Math.PI/2:Math.PI/2,r*.05),e.phase===1){let e=.5+.5*Math.sin(n*10);this.yeti.rotation.y=Math.PI,this.yetiArmL.rotation.set(0,0,-2.3-e*.3),this.yetiArmR.rotation.set(0,0,2.3+e*.3),o=.12*e}else this.yetiArmL.rotation.set(r*.8,0,-.25),this.yetiArmR.rotation.set(-r*.8,0,.25);let i=a.halfWidth(e.z)+6,s=a.centerX(e.z)-e.dir*i,c=e.phase===1?Math.min(1,e.ticks/120):1;for(let t=0;t<Oe;t++){let n=t/15,r=n<=c,o=s+e.dir*n*i*2,l=e.z+(t%2==0?-.35:.35);this.v.set(o,a.ground(o,l)+.03,-l),this.m.compose(this.v,this.q.setFromAxisAngle(ke,Math.PI/2),this.s.setScalar(+!!r)),this.prints.setMatrixAt(t,this.m)}this.prints.instanceMatrix.needsUpdate=!0}break}case t.GiftStorm:{if(this.sleigh.visible=i.stormPhase===1||i.stormPhase===2,this.sleigh.visible){let t=i.stormPhase===1?i.stormTicks/120-1:i.stormTicks/720,r=e.s.z+80,o=a.centerX(r)+(t*2-1)*70;this.sleigh.position.set(o,a.ground(a.centerX(r),r)+22+Math.sin(n*2)*1.5,-r),this.sleigh.rotation.set(0,Math.PI,Math.sin(n*1.3)*.08)}let t=0,r=0;for(let a of i.storm){if(a.collected||e.tick<a.spawnTick)continue;let i=e.stormGiftY(a);this.v.set(a.x,i,-a.z),this.q.setFromAxisAngle(ke,n*2+a.id),this.m.compose(this.v,this.q,this.s.setScalar(1)),a.value>1&&r<16?this.storm5.setMatrixAt(r++,this.m):t<64&&this.storm.setMatrixAt(t++,this.m)}this.storm.count=t,this.storm5.count=r,this.storm.instanceMatrix.needsUpdate=this.storm5.instanceMatrix.needsUpdate=!0,this.storm.visible=t>0,this.storm5.visible=r>0;break}case t.GhostTrain:{let e=i.trainPhase===2;this.spirits.forEach((t,o)=>{let s=i.spirits[o];if(t.visible=e&&!!s,s){t.position.set(s.x,s.y+.15+Math.sin(n*6+o)*.1,-s.z);let e=a.safeX(s.z+4)-s.x+s.offset;t.rotation.set(0,-Math.atan2(e,4),0);let i=t.position.distanceTo(r);t.material.uniforms.uFade.value=Math.min(1,i/6)}});break}}return o}updateAvalanche(e,t,n,r){let i=this.course,a=Ae[this.detail],o=De[this.detail],s=r?je(.04,.45,this.danger):0,c=s>0?o.puffs:0,l=s>0?o.chunks:0,u=typeof window<`u`&&window.innerWidth<window.innerHeight,d=-n.z,f=i.centerX(e),p=i.halfWidth(e)+9,m=a.chunks,h=Math.round(m*.38),g=Math.round(m*.32);for(let r=0;r<m;r++){let a=this.chunkSeeds[r*4],o=this.chunkSeeds[r*4+1],s=this.chunkSeeds[r*4+2],c,l,u,d,m,_=1;if(r<h)c=-1+2*(r+.2+a*.6)/h,d=1.8+o*1.3,l=.8+s*2.2+Math.sin(t*2.1+a*30)*.4,u=d*.45+Math.abs(Math.sin(t*3.2+o*20))*.5,m=t*(1.6+s*1.4)+a*20;else if(r<h+g){c=-1+2*(r-h+.5+(a-.5)*.8)/g,d=1.1+o*1.2;let e=s*6.283-t*(1.3+a*.5);l=3+Math.cos(e)*2.4,u=7.5+Math.sin(e)*4+o*2.5,m=-e*1.4}else{let e=(t/(2.2+o*.9)+s)%1;c=a*2-1,d=.55+o*.9,l=-(4+a*4)*4*e*(1-e),u=e<.35?7.5*(1-(e/.35)**2)+d*.6:d*.6+Math.abs(Math.sin((e-.35)*12.6))*1.5*(1-e),m=e*14+a*10,_=Math.min(1,e/.08)*Math.min(1,(1-e)/.15)}let v=e-l,y=f+c*p;this.v.set(y,i.ground(y,v)+u,-v),this.q.setFromEuler(this.e.set(-m,a*6.283,s*.6)),this.v.distanceToSquared(n)<(d+2.5)*(d+2.5)&&(_=0);let b=d*_;this.m.compose(this.v,this.q,this.s.set(b*(.9+s*.3),b*(.8+o*.3),b)),this.debris.setMatrixAt(r,this.m)}for(let e=0;e<l;e++){let a=m+e,o=this.chunkSeeds[a*4],c=this.chunkSeeds[a*4+1],l=this.chunkSeeds[a*4+2],u=e%2==0?-1:1,f=(t/(2.6+c*1.4)+l)%1,p=d-7+f*(34+o*14),h=i.centerX(p)+u*(i.halfWidth(p)-1.5+o*4.5),g=(.55+c*1.1)*(.55+.45*this.danger),_=Math.abs(Math.sin(f*Math.PI*(4+Math.floor(l*3))));this.v.set(h,i.ground(h,p)+g*.55+_*(.6+o*1.2)*(1-f*.6),-p),this.q.setFromEuler(this.e.set(-t*(3+l*3)-o*9,c*6.283,o*.8));let v=+(c<.25+.75*s)*Math.min(1,f/.08)*Math.min(1,(1-f)/.25);r&&Math.abs(h-r.x)<2.6&&p>d-1&&p<r.z+3&&(v=0),this.v.distanceToSquared(n)<(g+2.5)*(g+2.5)&&(v=0);let y=g*v;this.m.compose(this.v,this.q,this.s.set(y*(1+l*.4),y*(.7+c*.3),y)),this.debris.setMatrixAt(a,this.m)}this.debris.count=m+l,this.debris.instanceMatrix.needsUpdate=!0;let _=a.puffs,v=this.puffData;for(let r=0;r<_;r++){let a=this.puffSeeds[r*4],o=this.puffSeeds[r*4+1],s=this.puffSeeds[r*4+2],c=this.puffSeeds[r*4+3],l=1.6+o*o*20,u=s*6.283-t*(.9+c*.8),d=16+l*.5,m=e-l-Math.cos(u)*1.4,h=f+(a*2-1)*(p+3),g=i.ground(h,m),_=c>.86,y=_?(t*(.25+s*.2)+a)%1:0,b=_?g+d+1+y*9:g+3.5+(d-3.5)*c+Math.sin(u)*1.3,x=(5+s*6+Math.sin(t*1.7+a*17)*.8)*(.8+.4*c)*(_?1.3+y*.9:1),S=h-n.x,C=b-n.y,w=-m-n.z,T=Math.sqrt(S*S+C*C+w*w);T<x*.8+2&&(x=0),v[r*5]=h,v[r*5+1]=b,v[r*5+2]=-m,v[r*5+3]=x,v[r*5+4]=_?1.5+y*.45:Math.min(1,Math.max(.02,(b-g)/(d+2))),this.puffDist[r]=T}let y=d+(u?14+48*this.danger:4+36*this.danger),b=Math.max(e,d+(u?8:3)),x=c>>2,S=_;for(let e=0;e<c;e++,S++){let r=this.puffSeeds[S*4],a=this.puffSeeds[S*4+1],o=this.puffSeeds[S*4+2],c=this.puffSeeds[S*4+3],l=e&1?1:-1,u=!!(e&2),d=e>>2,f=Math.min(1,(d+.5+(a-.5)*.5)/Math.max(1,x)),p=o*6.283-t*(1.1+c*.6),m=b+(y-b)*f-Math.cos(p)*.8,h=i.centerX(m)+l*(i.halfWidth(m)+5.5+r*3.5),g=i.ground(h,m),_=(1-.55*f)*(.65+.35*this.danger),C=(7+o*3)*_,w=(u?C*(.75+.2*c):C)+Math.sin(t*1.9+r*13)*.4,T=g+C*.28+(u?C*(.55+.15*c):0)+Math.sin(p)*.5;w*=s*+(y>b);let E=h-n.x,D=T-n.y,O=-m-n.z,k=Math.sqrt(E*E+D*D+O*O);k<w*.8+2&&(w=0),v[S*5]=h,v[S*5+1]=T,v[S*5+2]=-m,v[S*5+3]=Math.max(0,w),v[S*5+4]=u?.88:.5,this.puffDist[S]=k}let C=S,w=this.puffOrder;if(w.length!==C){w.length=0;for(let e=0;e<C;e++)w.push(e)}let T=this.puffDist;for(let e=1;e<C;e++){let t=w[e],n=T[t],r=e-1;for(;r>=0&&T[w[r]]<n;)w[r+1]=w[r],r--;w[r+1]=t}this.q.identity();for(let e=0;e<C;e++){let t=w[e]*5;this.v.set(v[t],v[t+1],v[t+2]),this.m.compose(this.v,this.q,this.s.set(v[t+3],v[t+3],v[t+4])),this.puffs.setMatrixAt(e,this.m)}this.puffs.count=C,this.puffs.instanceMatrix.needsUpdate=!0}},R=1.75,z=4.3,Ne=.4,B=[3+Math.sqrt(3)*R,4.75,z],Pe=29,V=5,Fe=.17,H=[2.6,2.2],Ie=.95,Le=.4,Re=.9,ze=.5,Be=1.1,U=10,Ve=2.5,He=1.5,W=-1e9,Ue=Math.max(...B)+Le+2*Ie*5,We=15.6;function Ge(e){let t=e.cloud;if(!t)return null;let n=e.ground(e.centerX(t.z0+62),t.z0+62)+3;return{top:n,floor:n-We,gone:t.z0+50}}function Ke(e,t,n,r,i,a){if(!e||t>=e.gone||i===1/0)return{order:2,cut:W};let o=r?e.floor:e.top;return i>=o?{order:Ve,cut:W}:a<o?{order:He,cut:W}:{order:Ve,cut:n-e.top>4?o:W}}var qe=e=>e+Ue,Je=e=>e+46+2;function Ye(e,t=Pe){let n=R,r=[],i=(e,t,n,i)=>{for(let a=0;a<24;a++)r.push([e+(n-e)*a/24,t+(i-t)*a/24])},a=(e,t,n,i,a)=>{for(let o=0;o<48;o++){let s=i+(a-i)*o/48;r.push([e+Math.cos(s)*n,t+Math.sin(s)*n])}};if(e===0)i(-1.75,-1,-1.75,3),a(n,3,2*n,Math.PI,2*Math.PI/3),a(-1.75,3,2*n,Math.PI/3,0);else if(e===1)i(-1.75,-1,-1.75,3),a(0,3,n,Math.PI,0);else{let e=Ne;i(-1.75,-1,-1.75,3.9),a(-1.35,3.9,e,Math.PI,Math.PI/2),i(-1.35,z,1.35,z),a(1.35,3.9,e,Math.PI/2,0)}r.push([n,e===2?3.9:3]),i(n,e===2?3.9:3,n,-1),r.push([n,-1]);let o=[0];for(let e=1;e<r.length;e++)o.push(o[e-1]+Math.hypot(r[e][0]-r[e-1][0],r[e][1]-r[e-1][1]));let s=o[o.length-1],c=[],l=0;for(let e=0;e<t;e++){let n=s*e/(t-1);for(;l<o.length-2&&o[l+1]<n;)l++;let i=(n-o[l])/Math.max(1e-6,o[l+1]-o[l]);c.push([r[l][0]+(r[l+1][0]-r[l][0])*i,r[l][1]+(r[l+1][1]-r[l][1])*i])}return c}function Xe(){let e=[],t=[],n=[],r=[];for(let i=0;i<3;i++){let a=Ye(i),o=e.length/3;for(let r=0;r<a.length;r++){let o=a[Math.max(0,r-1)],s=a[Math.min(a.length-1,r+1)],c=s[0]-o[0],l=s[1]-o[1],u=Math.hypot(c,l)||1;c/=u,l/=u;let d=-l,f=c;for(let o=0;o<V;o++){let s=o/V*Math.PI*2;e.push(a[r][0],a[r][1],0),t.push(d*Math.cos(s),f*Math.cos(s),Math.sin(s)),n.push(0,i,r/(a.length-1),0)}}for(let e=0;e<a.length-1;e++)for(let t=0;t<V;t++){let n=o+e*V+t,i=o+e*V+(t+1)%V,a=n+V,s=i+V;r.push(n,a,i,i,a,s)}}for(let i of[1,2]){let a=e.length/3;for(let[r,a]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.push(r,a,0),t.push(0,0,0),n.push(i,-1,0,0);r.push(a,a+1,a+2,a,a+2,a+3)}let i=new T;return i.setAttribute(`position`,new h(new Float32Array(e),3)),i.setAttribute(`aOff`,new h(new Float32Array(t),3)),i.setAttribute(`aInfo`,new h(new Float32Array(n),4)),i.setIndex(r),i}function G(e){let t=new E(e);return`vec3(${t.r.toFixed(4)}, ${t.g.toFixed(4)}, ${t.b.toFixed(4)})`}function Ze(){return{m:new Float32Array(160),inst:new Float32Array(40),state:new Float32Array(40),tint:new Float32Array(30)}}function Qe(e){return new _({transparent:!0,depthWrite:!1,side:2,blending:5,blendEquation:100,blendSrc:201,blendDst:205,uniforms:{uTime:j.uTime,uFog:j.uFog,uSunDir:j.uSunDir,uFogNear:j.uFogNear,uFogFar:j.uFogFar,uViewH:{value:720},uLow:{value:0},uDeep:{value:0},uCalm:{value:0},uAtlas:{value:null},uAtlasOn:{value:0},uClipY:{value:W},uSlotM:{value:e.m},uSlotInst:{value:e.inst},uSlotState:{value:e.state},uSlotTint:{value:e.tint}},vertexShader:`
attribute vec3 aOff;
attribute vec4 aInfo;
uniform mat4 uSlotM[${U}];
uniform vec4 uSlotInst[${U}];
uniform vec4 uSlotState[${U}];
uniform vec3 uSlotTint[${U}];
uniform float uTime;
uniform float uViewH;
uniform float uCalm;
varying vec3 vWorld;
varying vec3 vN;
varying vec2 vQ;
varying float vPart;
varying float vFam;
varying float vMarker;
varying float vGlyph;
varying vec4 vState;
varying float vNext;
varying float vSeed;
varying vec3 vTint;
varying float vPx;
varying float vTop;
float topOf(float f) { return f < 0.5 ? ${B[0].toFixed(3)} : (f < 1.5 ? ${B[1].toFixed(3)} : ${B[2].toFixed(3)}); }
void main() {

vec4 aInst = uSlotInst[gl_InstanceID];
vec4 aState = uSlotState[gl_InstanceID];
vec3 aTint = uSlotTint[gl_InstanceID];
float part = aInfo.x;
float marker = step(2.5, aInst.x);
float fam = marker > 0.5 ? 2.0 : aInst.x;
vec2 mk = marker > 0.5 ? vec2(${H[0].toFixed(2)}, ${H[1].toFixed(2)}) : vec2(1.0);
mat4 m = modelMatrix * uSlotM[gl_InstanceID];
vec3 mid = (m * vec4(0.0, 2.5 * mk.y, 0.0, 1.0)).xyz;
float dist = max(1.0, distance(mid, cameraPosition));

float px = 2.0 * dist / (projectionMatrix[1][1] * uViewH);
float b = aState.x;

float grow = 1.0 + 0.22 * b * (2.0 - b) * (1.0 - uCalm) + aInst.z * (1.0 - uCalm) * 0.025 * sin(uTime * 3.4 + aInst.w * 6.0);
float top = topOf(fam);
vec3 p;
vec3 n = vec3(0.0, 0.0, 1.0);
vPx = 0.0;
vQ = vec2(0.0);
if (part < 0.5) {

if (abs(aInfo.y - fam) > 0.5) {
gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
return;
}
float r = max(${Fe.toFixed(2)}, 2.6 * px) * (1.0 + 0.5 * b) * (marker > 0.5 ? 1.5 : 1.0);
n = aOff;
p = vec3(position.xy * mk, 0.0) + aOff * r;
vQ = vec2(aInfo.z, position.y * mk.y);
} else if (part < 1.5) {

if (aInst.y < -0.5 && marker < 0.5) {
gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
return;
}



float half0 = ${Ie.toFixed(2)};
float half1 = half0 * clamp(${16 .toFixed(1)} * px / half0, 1.0, ${5 .toFixed(1)});
vec2 hs = marker > 0.5 ? vec2(4.3, 0.85) : vec2(half1);
float cy = marker > 0.5 ? ${(z*H[1]).toFixed(2)} - 0.55 : top + 0.35 + half1;
float spread = marker > 0.5 ? 0.0 : aState.w * max(0.0, 2.0 * half1 + ${Le.toFixed(2)} - ${r.toFixed(2)});
p = vec3(position.x * hs.x + spread, cy + position.y * hs.y, 0.14);
vQ = position.xy;
vPx = px / hs.y;
} else {

// 46 m over its posts, so the finish of the race is found over a crest from its start (in metres).
if (marker > 0.5) {
p = vec3(position.x * (${R.toFixed(2)} * mk.x + 1.5), (position.y * 0.5 + 0.5) * ${46 .toFixed(1)}, -0.06);
vQ = p.xy;
vPx = px;
} else {
p = vec3(position.x * ${R.toFixed(2)} * mk.x, (position.y * 0.5 + 0.5) * top * mk.y, -0.06);
vQ = vec2(position.x * ${R.toFixed(2)}, (position.y * 0.5 + 0.5) * top);
}
}
p.xy = vec2(p.x * grow, (p.y - 2.2 * mk.y) * grow + 2.2 * mk.y);
vec4 wp = m * vec4(p, 1.0);
vWorld = wp.xyz;
vN = normalize(mat3(m) * n);
vPart = part;
vFam = fam;
vMarker = marker;
vGlyph = aInst.y;
vState = aState;
vNext = aInst.z;
vSeed = aInst.w;
vTint = aTint;
vTop = top;
gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform float uTime;
uniform vec3 uFog;
uniform vec3 uSunDir;
uniform float uFogNear;
uniform float uFogFar;
uniform float uLow;
uniform float uDeep;
uniform float uCalm;
uniform sampler2D uAtlas;
uniform float uAtlasOn;
uniform float uClipY;
varying vec3 vWorld;
varying vec3 vN;
varying vec2 vQ;
varying float vPart;
varying float vFam;
varying float vMarker;
varying float vGlyph;
varying vec4 vState;
varying float vNext;
varying float vSeed;
varying vec3 vTint;
varying float vPx;
varying float vTop;
const vec3 SPEED = ${G(ge.speed)};
const vec3 STYLE = ${G(ge.style)};
const vec3 STYLE_DEEP = ${G(pe)};
const vec3 SURVIVAL = ${G(ge.survival)};
const vec3 INK = ${G(`#121933`)};
const vec3 CREAM = ${G(`#F5F3FF`)};
const vec3 GOLDW = ${G(`#FFE08A`)};
const vec3 EMBER = ${G(`#4A3436`)};
const vec3 DEEPGOLD = ${G(`#D08A1E`)};
vec3 famCol(float f) { return f < 0.5 ? SPEED : (f < 1.5 ? mix(STYLE, STYLE_DEEP, uDeep) : SURVIVAL); }

float medal(vec2 q, float f) {
if (vMarker > 0.5) {
vec2 d = abs(q) - vec2(0.97);
return max(d.x, d.y);
}
if (f < 0.5) {

float side = max(abs(q.x) - 0.75, -(q.y + 0.92));
float yb = -0.35;
float arcs = max(length(q - vec2(-0.75, yb)), length(q - vec2(0.75, yb))) - 1.5;
return q.y > yb ? max(side, arcs) : side;
}
if (f < 1.5) return length(q) - 0.94;
vec2 d = abs(q) - vec2(0.88 - 0.22);
return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.22;
}

float opening(vec2 q, float f) {
float a = ${R.toFixed(2)};
float y0 = ${3 .toFixed(2)};
if (abs(q.x) > a) return 0.0;
if (f < 0.5) return q.y < y0 ? 1.0 : step(max(length(q - vec2(a, y0)), length(q - vec2(-a, y0))), 2.0 * a);
if (f < 1.5) return q.y < y0 ? 1.0 : step(length(q - vec2(0.0, y0)), a);
return step(q.y, ${z.toFixed(2)});
}
void main() {

if (vWorld.y < uClipY) discard;
vec3 fc = vMarker > 0.5 ? GOLDW : famCol(vFam);
float burst = vState.x;
float gutter = vState.y;
float alpha = vState.z;
vec3 dv = vWorld - cameraPosition;
float d = length(dv);

float fogK = smoothstep(uFogNear, uFogFar, d) * 0.5;
float breath = vNext * (uCalm > 0.5 ? 0.1 : 0.1 + 0.16 * sin(uTime * 3.4 + vSeed * 6.0));
float lit = mix(0.62, 1.0, vNext) + breath;

float flare = clamp(burst * (1.0 - burst) * 4.0, 0.0, 1.0);
float fade = 1.0 - burst * burst;
vec3 col;
float a;
if (vPart < 0.5) {



vec3 nn = normalize(vN);
float face = abs(dot(nn, normalize(-dv)));
float l = dot(nn, normalize(uSunDir));
vec3 litC = mix(fc, vec3(1.0, 0.98, 0.92), 0.42);
vec3 shadeC = mix(fc * 0.5, vec3(0.16, 0.18, 0.34), 0.25);
if (uLow > 0.5) {

col = mix(fc, litC, step(0.3, l));
} else {
col = mix(shadeC, fc, smoothstep(-0.3, -0.12, l));
col = mix(col, litC, smoothstep(0.22, 0.4, l));
col = mix(col * 0.78, col, smoothstep(0.08, 0.3, face));
float run = pow(max(0.0, cos((vQ.x - uTime * 0.18 - vSeed) * 6.2831)), 14.0) * (1.0 - uCalm);
col = mix(col, mix(fc, vec3(1.0), 0.55), run * 0.35 * vNext);
}
col *= lit;
a = smoothstep(-0.1, 1.3, vQ.y);
} else if (vPart < 1.5) {
vec2 q = vQ;
float sd = medal(q, vFam);
float aa = max(vPx * 1.5, 0.02);
float inside = 1.0 - smoothstep(-aa, aa, sd);
if (inside <= 0.0) discard;
if (vMarker > 0.5) {

float ck = mod(floor((q.x + 1.0) * 9.0) + floor((q.y + 1.0) * 1.5), 2.0);
col = mix(INK, CREAM, ck);
col = mix(col, vTint, step(q.y, -0.55));
col = mix(col, vTint * 1.4 + 0.25, flare);
a = inside * 0.95;
} else {
float rw = max(0.09, vPx * 2.6);
float rim = smoothstep(-rw - aa, -rw + aa, sd);
col = mix(INK, fc * lit, rim);
float ga = 0.0;
if (uAtlasOn > 0.5 && vGlyph >= 0.0) {
vec2 g = q / 1.14 + 0.5;
if (g.x > 0.0 && g.x < 1.0 && g.y > 0.0 && g.y < 1.0) {
float cx = mod(vGlyph, ${8 .toFixed(1)});
float cy = floor(vGlyph / ${8 .toFixed(1)});
vec2 uv = vec2((cx + g.x) / ${8 .toFixed(1)}, 1.0 - (cy + 1.0 - g.y) / ${4 .toFixed(1)});
ga = texture2D(uAtlas, uv).a;
}
}
col = mix(col, mix(fc, vec3(1.0), 0.4) * lit, ga * (1.0 - rim));
a = inside * mix(0.8, 1.0, max(rim, ga));
}
} else {


if (vMarker > 0.5) {
float post = ${(R*H[0]).toFixed(2)};
float w = max(0.35, 2.5 * vPx);
float dx = (abs(vQ.x) - post) / w;
float beam = exp(-dx * dx) * (1.0 - smoothstep(${(46*.6).toFixed(1)}, ${46 .toFixed(1)}, vQ.y));
if (beam < 0.01) discard;


col = mix(DEEPGOLD, mix(fc, vec3(1.0), 0.35), smoothstep(0.35, 0.05, dx * dx)) * (1.0 + 2.0 * flare);
a = beam * 0.8 * (1.0 + flare);
col = mix(col, mix(vTint, vec3(1.0), 0.4) * 1.6, flare);
a *= alpha * (1.0 - burst * burst);
col = mix(col, uFog, fogK * 0.6);
gl_FragColor = vec4(linearToOutputTexel(vec4(col, 1.0)).rgb * a, a);
return;
}
float inside = opening(vQ, vFam);
if (inside <= 0.0) discard;
float h = clamp(vQ.y / vTop, 0.0, 1.0);
float k = uLow > 0.5 ? 0.12 : 0.05 + 0.15 * h * h;
col = fc * lit;
a = k * (vMarker > 0.5 ? 0.5 : 1.0) * (0.6 + 0.4 * lit) * (1.0 + 2.0 * flare);
}
col = mix(col, mix(fc, vec3(1.0), 0.6) * 2.0, flare);

col = mix(col, EMBER, gutter);
a *= alpha * fade * (1.0 - 0.75 * gutter);

a *= smoothstep(4.0, 16.0, d);
col = mix(col, uFog, fogK);
gl_FragColor = vec4(linearToOutputTexel(vec4(col, 1.0)).rgb * a, a);
}
`})}function $e(e,t,n,r,i){if(e.offers[t]<0)return null;let a=e.z-r;if(a>460||a<-25)return null;let o=Math.max(0,Math.min(1,(460-a)/60));if(e.lane>=0){if(e.lane===t){let e=Math.min(1,i/Re);return e>=1?null:{next:0,burst:e,gutter:0,alpha:o}}let n=Math.min(1,i/ze);return i>.9?null:{next:0,burst:0,gutter:n,alpha:o}}return{next:+!!n,burst:0,gutter:0,alpha:o}}var et=class{constructor(){e(this,`mesh`,null),e(this,`mat`,null),e(this,`atlas`,null),e(this,`slots`,Ze()),e(this,`stage`,`out`),e(this,`host`,null),e(this,`course`,null),e(this,`sea`,null),e(this,`low`,!1),e(this,`viewH`,720),e(this,`clock`,0),e(this,`takenAt`,new Map),e(this,`marker`,null),e(this,`m`,new S),e(this,`q`,new k),e(this,`v`,new c),e(this,`one`,new c(1,1,1)),e(this,`up`,new c(0,1,0)),e(this,`deep`,!1),e(this,`mirrored`,!1)}setCourse(e){this.course=e,this.sea=Ge(e),this.deep=e.biome===`blossom`,this.mat&&(this.mat.uniforms.uDeep.value=+!!this.deep),this.reset()}reset(){this.takenAt.clear(),this.marker=null}setMirrored(e){if(e===this.mirrored)return;this.mirrored=e;let t=this.atlas,n=t?me(e):null;t&&n&&(t.image=n,t.needsUpdate=!0)}setLow(e){this.low=e,this.mat&&(this.mat.uniforms.uLow.value=+!!e)}setViewport(e){this.viewH=Math.max(1,e),this.mat&&(this.mat.uniforms.uViewH.value=this.viewH)}showdown(e,t){this.marker={z:e,tint:t.clone(),endAt:-1,won:null}}showdownEnd(e,t){this.marker&&(this.marker.tint.copy(e),this.marker.endAt=this.clock,this.marker.won=t)}joinNow(){this.join(!0)}join(e=!1){let t=this.host;if(this.stage!==`out`||!t)return;this.stage=`waiting`;let n=()=>{let e=Xe(),n=Qe(this.slots);n.uniforms.uLow.value=+!!this.low,n.uniforms.uDeep.value=+!!this.deep,n.uniforms.uViewH.value=this.viewH;let r=me(this.mirrored);if(r){let e=new w(r);e.colorSpace=``,e.minFilter=u,e.magFilter=m,e.anisotropy=4,this.atlas=e,n.uniforms.uAtlas.value=e,n.uniforms.uAtlasOn.value=1}this.mat=n;let i=new f(e,n,U);i.count=0,i.visible=!1,i.frustumCulled=!1,i.renderOrder=2,i.name=`charmGates`;let a=()=>{this.mesh=i,t.scene.add(i),this.stage=`in`};i.visible=!0,t.renderer.compileAsync(i,t.camera,t.scene).then(a,a)};e?n():typeof requestIdleCallback==`function`?requestIdleCallback(n,{timeout:1500}):setTimeout(n,400)}update(e,t,r,i){this.clock+=e,this.stage===`out`&&this.join();let a=this.mesh,o=this.mat,s=this.course;if(!a||!o||!s)return;o.uniforms.uCalm.value=+!!i;let c=0,{m:l,inst:u,state:d,tint:f}=this.slots,p=1/0,m=-1/0,h=1/0,g=1/0,_=1/0,v=-1/0,y=-1/0,b=-1/0,x=(e,t,n)=>{h=Math.min(h,e),g=Math.min(g,t),_=Math.min(_,n),v=Math.max(v,e),y=Math.max(y,t),b=Math.max(b,n)};if(t){let e=-1;for(let n of t)if(n.lane<0&&n.offers.some(e=>e>=0)){e=n.index;break}for(let i of t){i.lane>=0&&!this.takenAt.has(i.index)&&this.takenAt.set(i.index,this.clock);let t=i.z-r;if(t>460||t<-25)continue;let a=i.lane>=0?this.clock-(this.takenAt.get(i.index)??this.clock):0,o=(s.safeX(i.z+4)-s.safeX(i.z-4))/8;this.q.setFromAxisAngle(this.up,Math.atan2(-o,1));for(let t=0;t<3;t++){let o=$e(i,t,i.index===e,r,a);if(!o||c>=9)continue;let h=i.offers[t],g=n(i.x,t),_=s.ground(g,i.z);p=Math.min(p,_+-1),m=Math.max(m,qe(_)),x(g,_,-i.z),this.m.compose(this.v.set(g,_,-i.z),this.q,this.one).toArray(l,c*16),u[c*4]=_e[he(i.offers,t)],u[c*4+1]=h,u[c*4+2]=o.next,u[c*4+3]=((i.index*.618+t*.29)%1+1)%1,d[c*4]=o.burst,d[c*4+1]=o.gutter,d[c*4+2]=o.alpha,d[c*4+3]=t-1,f[c*3]=f[c*3+1]=f[c*3+2]=1,c++}}let i=this.marker,h=i&&i.endAt>=0?(this.clock-i.endAt)/Be:0;i&&h>=1&&(i=this.marker=null);let g=i?s.safeX(i.z):0,_=i?s.ground(g,i.z):0;i&&(p=Math.min(p,_+-1),m=Math.max(m,Je(_)));let v=Ke(this.sea,r,this.host?this.host.camera.position.y:1/0,this.low,p,m);if(a.renderOrder=v.order,o.uniforms.uClipY.value=v.cut,i){let e=(s.safeX(i.z+4)-s.safeX(i.z-4))/8;this.q.setFromAxisAngle(this.up,Math.atan2(-e,1)),x(g,_,-i.z),this.m.compose(this.v.set(g,_,-i.z),this.q,this.one).toArray(l,c*16),u[c*4]=3,u[c*4+1]=-1,u[c*4+2]=i.endAt>=0?0:1,u[c*4+3]=.37,d[c*4]=i.endAt>=0?Math.min(1,h):0,d[c*4+1]=0,d[c*4+2]=Math.max(0,Math.min(1,(660-(i.z-r))/60)),d[c*4+3]=0,f[c*3]=i.tint.r,f[c*3+1]=i.tint.g,f[c*3+2]=i.tint.b,c++}}if(a.count=c,a.visible=c>0,c>0){o.uniformsNeedUpdate=!0;let e=a.geometry;e.boundingSphere||e.computeBoundingSphere();let t=a.boundingSphere??(a.boundingSphere=new O);t.center.set((h+v)/2,(g+y)/2,(_+b)/2),t.radius=Math.hypot(v-h,y-g,b-_)/2+(e.boundingSphere?e.boundingSphere.radius:0)}}crown(e,t,r){let i=this.course,a=n(e.x,t),o=_e[he(e.offers,t)];return r.set(a,(i?i.ground(a,e.z):0)+B[o]-.3,-e.z)}get drawn(){return{in:this.stage===`in`,count:this.mesh?.visible?this.mesh.count:0}}dispose(){this.mesh?.geometry.dispose(),this.mat?.dispose(),this.atlas?.dispose()}},tt=14,K=5,nt=.8,rt=13,it=.5;function at(e){if(e>20||e<-1.5)return 0;let t=Math.min(1,(20-e)/15),n=e<0?1+e/1.5:1;return t*t*(3-2*t)*n}var ot=class{constructor(t){e(this,`course`,void 0),e(this,`root`,new D),e(this,`k`,0),e(this,`t`,0),e(this,`at`,new c),e(this,`pos`,new Float32Array(210)),e(this,`geo`,new T),e(this,`mat`,new _({transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3,blending:1,uniforms:{uColor:{value:new E(`#FF4F6D`)},uAlpha:{value:0}},vertexShader:`
attribute vec2 aP;
varying vec2 vP;
void main() { vP = aP; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`,fragmentShader:`
uniform vec3 uColor;
uniform float uAlpha;
varying vec2 vP;
void main() {

float side = 1.0 - smoothstep(0.35, 1.0, abs(vP.x));
float core = 1.0 - smoothstep(0.0, 0.5, abs(vP.x));
float far = 1.0 - smoothstep(0.45, 1.0, vP.y);
vec3 col = mix(uColor, vec3(1.0, 0.86, 0.72), core * 0.35);
gl_FragColor = vec4(col, side * far * (0.55 + 0.45 * core) * uAlpha);
#include <colorspace_fragment>
}
`})),e(this,`mesh`,void 0),this.course=t;let n=new Float32Array(140),r=[];for(let e=0;e<tt;e++)for(let t=0;t<K;t++){let i=e*K+t;n[i*2]=t/4*2-1,n[i*2+1]=e/13,e<13&&t<4&&r.push(i,i+1,i+K,i+1,i+K+1,i+K)}this.geo.setAttribute(`position`,new h(this.pos,3)),this.geo.setAttribute(`aP`,new h(n,2)),this.geo.setIndex(r),this.geo.boundingSphere=new O(new c,1e6),this.mat.side=2,this.mesh=new g(this.geo,this.mat),this.mesh.frustumCulled=!1,this.mesh.visible=!1,this.root.add(this.mesh)}setCourse(e){this.course=e,this.k=0,this.mesh.visible=!1}update(e,t,n,r){let i=e?at(t.z-e.z):0;if(this.k+=(i-this.k)*(1-Math.exp(-n*(i>this.k?5:3))),e&&this.at.set(e.x,0,e.z),this.mesh.visible=this.k>.02,!this.mesh.visible)return;this.t+=n*(1+1.8*this.k);let a=r?1:.82+.18*Math.sin(this.t*Math.PI*2);this.mat.uniforms.uAlpha.value=.78*this.k*a;let o=Math.max(1,Math.hypot(t.vx,t.vz)),s=t.x+t.vx/o*7-this.at.x,c=t.z+t.vz/o*7-this.at.z,l=Math.max(1,Math.hypot(s,c)),u=s/l,d=c/l,f=Math.max(4,l-7+rt*(.45+.55*this.k));for(let e=0;e<tt;e++){let t=e/13,n=nt+f*t,r=it+2.4*t;for(let t=0;t<K;t++){let i=(t/4*2-1)*r,a=this.at.x+u*n-d*i,o=this.at.z+d*n+u*i,s=(e*K+t)*3;this.pos[s]=a,this.pos[s+1]=this.course.ground(a,o)+.07,this.pos[s+2]=-o}}this.geo.attributes.position.needsUpdate=!0}dispose(){this.geo.dispose(),this.mat.dispose()}};function st(){return new _({transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4,blending:1,uniforms:{uColor:{value:new E(`#FFFFFF`)},uEdge:{value:j.uSnowDeep.value.clone()},uAlpha:{value:0},uHot:{value:0},uInner:{value:.62},uSpin:{value:0}},vertexShader:`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`,fragmentShader:`
uniform vec3 uColor;
uniform vec3 uEdge;
uniform float uAlpha;
uniform float uHot;
uniform float uInner;
uniform float uSpin;
varying vec2 vUv;
void main() {
float d = length(vUv - 0.5) * 2.0;
float band = smoothstep(uInner, uInner + 0.1, d) * smoothstep(0.9, 0.82, d);

float edge = smoothstep(0.82, 0.88, d) * smoothstep(1.0, 0.93, d);


float glow = smoothstep(uInner - 0.14, uInner, d) * 0.3 * uHot;
vec3 col = uColor * (1.0 + uHot * 0.9);


vec2 q = vUv - 0.5;
float turn = fract(atan(q.y, q.x) / 6.2831853 * 14.0 + uSpin);
float dash = mix(smoothstep(0.0, 0.06, turn) * smoothstep(0.62, 0.56, turn), 1.0, uHot);
float a = max(band * dash, glow);
edge *= dash;
vec3 c = mix(uEdge, col, a / max(a + edge * 0.55, 0.001));
gl_FragColor = vec4(c, max(a, edge * 0.55) * uAlpha);
#include <colorspace_fragment>
}
`})}function ct(){return new _({transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{uColor:{value:new E(`#3E4C9A`)},uAlpha:{value:.4}},vertexShader:`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`,fragmentShader:`
uniform vec3 uColor;
uniform float uAlpha;
varying vec2 vUv;
void main() {
float d = length((vUv - 0.5) * vec2(1.0, 0.75)) * 2.0;
gl_FragColor = vec4(uColor, smoothstep(1.0, 0.1, d) * uAlpha);
#include <colorspace_fragment>
}
`})}var q=4.2,lt=24,ut=6,dt=.42,ft=.55,pt=9.4/q,J=27,Y=13,mt=class{constructor(){e(this,`hts`,new Float64Array(729)),e(this,`spare`,new Float64Array(729)),e(this,`cx`,0),e(this,`cz`,0),e(this,`h`,0),e(this,`asked`,0)}forget(){this.h=0}lay(e,t,n,r,i,a){let o=r/(lt/2),s=Math.round(t/o),c=Math.round(n/o),l=this.h===o,u=s-this.cx,d=this.cz-c,f=this.hts,p=this.spare,m=0;for(let t=0;t<J;t++){let n=(c+Y-t)*o,r=t+d,a=l&&r>=0&&r<J;for(let c=0;c<J;c++){let l=t*J+c,d=(s+c-Y)*o,h=c+u,g;a&&h>=0&&h<J?g=f[r*J+h]:(g=e.ground(d,n),m++),p[l]=g,i[l*3]=d,i[l*3+1]=g+.05,i[l*3+2]=-n}}this.spare=f,this.hts=p,this.cx=s,this.cz=c,this.h=o,this.asked=m,a.x=(s*o-t)/r,a.y=(n-c*o)/r}};function ht(){return new _({transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3,blending:1,uniforms:{uT:{value:0},uSeed:{value:0},uFwd:{value:new c(0,0,-1)},uSunDir:j.uSunDir,uSunColor:j.uSunColor,uLit:j.uSnowLit,uShade:j.uSnowShade,uDeep:j.uSnowDeep,uFog:j.uFog,uFogNear:j.uFogNear,uFogFar:j.uFogFar,uFocus:j.uFocus,uExt:{value:1},uOff:{value:new te}},vertexShader:`
attribute vec2 aP;
uniform vec2 uOff;
varying vec2 vQ;
varying vec3 vWorldPos;
void main() {

vQ = aP + uOff;
vWorldPos = position;
gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`,fragmentShader:`
uniform float uT;
uniform float uSeed;
uniform vec3 uFwd;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uDeep;
uniform vec3 uFog;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uFocus;
uniform float uExt;
varying vec2 vQ;
varying vec3 vWorldPos;
float h11(float x) { return fract(sin(x * 127.1 + uSeed * 311.7) * 43758.5453); }

#define M(x) ((x) / ${q.toFixed(2)})
#define FOLLOW_S ${dt.toFixed(2)}
#define WAVE_S ${ft.toFixed(2)}

float band(float r, float lo, float hi, float aa) {
return smoothstep(lo - aa, lo + aa, r) * smoothstep(hi + aa, hi - aa, r);
}
void main() {


vec2 vP = vQ * uExt;
float r = length(vP);
if (r > uExt) discard;


float aa = min(fwidth(r) * 0.75, M(0.03));
vec2 dir = vP / max(r, 0.0001);
vec2 sun = uSunDir.xz / max(length(uSunDir.xz), 0.001);
float sunward = dot(dir, sun);
float t = uT;


float open = 1.0 - pow(1.0 - clamp(t / 0.1, 0.0, 1.0), 3.0);
float shoot = 1.0 - pow(1.0 - clamp(t / 0.14, 0.0, 1.0), 2.0);


float flash = exp(-t * 14.0);


float goldK = 1.0 - smoothstep(FOLLOW_S - 0.1, FOLLOW_S + 0.3, t);
float ang = atan(vP.y, vP.x);
vec2 fw2 = normalize(uFwd.xz + vec2(0.0001));
float ahead = dot(dir, fw2);

float sideK = abs(dir.x * fw2.y - dir.y * fw2.x);






float R0 = M(1.4) * (0.5 + 0.5 * open);
vec3 gold = vec3(1.0, 0.76, 0.3);

vec3 powder = mix(uLit, vec3(1.0, 0.97, 0.92), 0.4) * mix(vec3(1.0), uSunColor, 0.35) * 1.05;


vec3 shadeP = mix(uShade, uDeep, 0.3);

vec3 P = vec3(0.0);
float A = 0.0;

float kb = (1.0 - smoothstep(R0 - M(0.4), R0 - M(0.05), r)) * 0.18;
P = uShade * kb;
A = kb;





float N = 12.0;
float u = (ang / 6.2831853 + 0.5) * N;
float sec = floor(u);
float jit = (h11(sec) - 0.5) * 0.36;
float sAcross = (fract(u) - 0.5 - jit) * 6.2831853 * r / N;
float across = abs(sAcross);
float r0 = R0 + M(0.04);
float len = M(1.2 + 1.0 * h11(sec + 7.0)) * mix(0.5, 1.0, sideK) * mix(1.0, 0.7, smoothstep(0.3, 0.9, abs(ahead)));
float tip = r0 + len * shoot;
float along = clamp((r - r0) / max(len, 0.01), 0.0, 1.0);
float w = M(0.22) * (1.0 - along) + 0.0005;
float awx = min(fwidth(across), M(0.02)) + w * 0.35;
float ray = smoothstep(w + awx, w - awx, across) * smoothstep(r0 - M(0.1), r0 + M(0.05), r) * smoothstep(tip + M(0.12), tip - M(0.25), r);

vec2 tang = vec2(-dir.y, dir.x);
float awaySun = sAcross * sign(dot(tang, sun) + 0.0001);
vec3 rayCol = mix(powder, shadeP, smoothstep(-0.25 * w, 0.6 * w, -awaySun) * 0.85);
rayCol = mix(rayCol, mix(powder, gold, 0.5), 0.4 * (1.0 - smoothstep(0.0, 0.35, along)) * goldK);
rayCol = mix(rayCol, vec3(1.0, 0.95, 0.82), flash * 0.6);
float kr = ray * mix(0.9, 0.3, along);
P = rayCol * kr + P * (1.0 - kr);
A = kr + A * (1.0 - kr);



float Rc = R0 + M(0.06);
float lw = M(0.3);
float q = (r - Rc) / lw;
float face = clamp(q * 1.6, -1.0, 1.0) * sunward;
float litK = smoothstep(-0.55, 0.45, face + 0.12);
vec3 lipCol = mix(shadeP, powder, litK);


lipCol = mix(lipCol, mix(powder, gold, 0.7), litK * goldK * 0.3);
lipCol = mix(lipCol, mix(lipCol, vec3(1.0, 0.98, 0.94), 0.45), (1.0 - smoothstep(0.0, 0.35, abs(q))) * (0.4 + 0.6 * litK));
lipCol = mix(lipCol, vec3(1.25, 1.18, 1.05), flash);
float kk = smoothstep(-1.15, -0.55, q) * (1.0 - smoothstep(0.4, 1.5, q)) * 0.96;
P = lipCol * kk + P * (1.0 - kk);
A = kk + A * (1.0 - kk);



float sw = clamp(t / 0.34, 0.0, 1.0);
float Rs = R0 + M(0.25) + M(2.2) * (1.0 - pow(1.0 - sw, 2.2));
float sq = (r - Rs) / M(0.14 + 0.26 * sw);
float swK = (1.0 - sw) * (1.0 - sw) * smoothstep(0.0, 0.025, t);
float faceW = smoothstep(-0.6, 0.6, -sq * sunward + 0.2);
float kt = exp(-(sq + 1.7) * (sq + 1.7) * 1.4) * swK * 0.5;
P = shadeP * kt + P * (1.0 - kt);
A = kt + A * (1.0 - kt);
float kc = exp(-sq * sq * 2.4) * swK * 0.9;
vec3 crestC = mix(mix(shadeP, powder * 1.1, 0.55 + 0.45 * faceW), vec3(1.2, 1.12, 0.98), flash * 0.7);
P = crestC * kc + P * (1.0 - kc);
A = kc + A * (1.0 - kc);






if (t < WAVE_S) {
float wk = t / WAVE_S;
float run = 1.0 - pow(1.0 - wk, 2.4);


float Rw = M(3.4) + M(${5.1.toFixed(2)}) * run;
float ww = M(0.14 + 0.3 * wk);
float wq = (r - Rw) / ww;
float wK = pow(1.0 - wk, 1.4) * smoothstep(0.0, 0.03, t);
float hot = exp(-t * 11.0);

float wFace = smoothstep(-0.7, 0.7, sunward + 0.25);
vec3 waveC = mix(shadeP, powder * 1.12, 0.45 + 0.55 * wFace);
waveC = mix(waveC, vec3(1.25, 1.12, 0.86), hot * 0.75);

float kw = (1.0 - smoothstep(Rw * 0.6, Rw, r)) * hot * 0.1;
P = mix(powder, vec3(1.15, 1.06, 0.88), 0.5) * kw + P * (1.0 - kw);
A = kw + A * (1.0 - kw);
float kTr = exp(-(wq + 2.0) * (wq + 2.0) * 0.9) * wK * 0.3;
P = shadeP * kTr + P * (1.0 - kTr);
A = kTr + A * (1.0 - kTr);
float kCr = exp(-wq * wq * 2.2) * wK * 0.7;
P = waveC * kCr + P * (1.0 - kCr);
A = kCr + A * (1.0 - kCr);
}
float life = 1.0 - smoothstep(4.0, ${ut}.0, t);
float d = length(cameraPosition - vWorldPos);
float fogF = smoothstep(uFogNear, uFogFar, d);
vec3 col = mix(P / max(A, 0.001), uFog, fogF);




float zf = -(viewMatrix * vec4(vWorldPos, 1.0)).z;
float zr = -(viewMatrix * vec4(uFocus - vec3(0.0, 0.9, 0.0), 1.0)).z;
float nearK = zr > 1.0 ? mix(smoothstep(zr * 0.38, zr * 0.62, zf), smoothstep(zr * 0.55, zr * 0.9, zf), smoothstep(${dt.toFixed(2)}, ${.9199999999999999.toFixed(2)}, t)) : 1.0;
float a = A * life * (1.0 - fogF) * nearK;
if (a < 0.004) discard;
gl_FragColor = vec4(col, a);
#include <colorspace_fragment>
}
`})}var gt=class{constructor(){e(this,`mesh`,void 0),e(this,`mat`,ht()),e(this,`geo`,new T),e(this,`pos`,void 0),e(this,`grid`,new mt),e(this,`t`,-1),e(this,`following`,!1),e(this,`scale`,1),e(this,`ext`,1),e(this,`at`,{x:0,z:0,fx:0,fz:-1}),e(this,`course`,null);let t=J;this.pos=new Float32Array(2187);let n=new Float32Array(1458);for(let e=0;e<t;e++)for(let r=0;r<t;r++)n[(e*t+r)*2]=(r-Y)/(lt/2),n[(e*t+r)*2+1]=(e-Y)/(lt/2);let r=[];for(let e=0;e<26;e++)for(let n=0;n<26;n++){let i=e*t+n;r.push(i,i+t,i+1,i+1,i+t,i+t+1)}this.geo.setAttribute(`position`,new h(this.pos,3)),this.geo.setAttribute(`aP`,new h(n,2)),this.geo.setIndex(r),this.geo.boundingSphere=new O(new c,q*1.6*pt*1.5),this.mesh=new g(this.geo,this.mat),this.mesh.renderOrder=2,this.mesh.visible=!1,this.mesh.matrixAutoUpdate=!1}stamp(e,t,n,r,i,a=1){this.scale=a,this.ext=pt,this.mat.uniforms.uExt.value=pt,this.course=e,this.grid.forget(),this.place(e,t,n,r,i),this.mat.uniforms.uSeed.value=Math.random()*100,this.mat.uniforms.uT.value=0,this.t=0,this.following=!0,this.mesh.visible=!0}place(e,t,n,r,i){let a=q*this.scale*this.ext;this.at.x=t,this.at.z=n,this.at.fx=r,this.at.fz=i,this.grid.lay(e,t,n,a,this.pos,this.mat.uniforms.uOff.value),this.geo.getAttribute(`position`).needsUpdate=!0,this.geo.boundingSphere.center.set(t,e.ground(t,n),-n),this.mat.uniforms.uFwd.value.set(r,0,i)}update(e){this.t<0||(this.t+=e,this.t>=dt&&(this.following=!1),this.ext>1&&this.t>=.55&&this.course&&(this.ext=1,this.mat.uniforms.uExt.value=1,this.place(this.course,this.at.x,this.at.z,this.at.fx,this.at.fz)),this.t>=ut?(this.t=-1,this.mesh.visible=!1):this.mat.uniforms.uT.value=this.t)}},_t=new c,vt=new c(0,0,1),yt=9;function bt(e){return(e?15:yt)/60}var xt=`#FFB040`,St=new E(`#FFE08A`),Ct=new E(`#F5F3FF`),wt=new E(xt),Tt=class{constructor(t){e(this,`course`,void 0),e(this,`root`,new D),e(this,`ring`,void 0),e(this,`ringMat`,st()),e(this,`painted`,!1),e(this,`blob`,void 0),e(this,`blobMat`,ct()),e(this,`q`,new k),e(this,`g`,{x:0,z:0}),e(this,`timeToLand`,1/0),e(this,`eye`,null),e(this,`probe`,new c),e(this,`shown`,0),e(this,`craters`,[]),e(this,`next`,0),e(this,`clearT`,0),e(this,`streak`,0),e(this,`stompS`,bt(!1)),e(this,`deepGrab`,!1),e(this,`warnT`,0),e(this,`blobAt`,{x:0,z:0,on:!1}),this.course=t,this.ring=new g(new y(.5,1,48,1),this.ringMat),this.ring.renderOrder=2,this.blob=new g(new v(1,24),this.blobMat),this.blob.renderOrder=2,this.root.add(this.ring,this.blob);for(let e=0;e<3;e++){let e=new gt;this.craters.push(e),this.root.add(e.mesh)}}pulse(e,t,n=0,r=1){this.stamp(e,t,n,r),this.clearT=.5,this.shown=0,this.ring.visible=!1}stamp(e,t,n=0,r=1){let i=this.craters[this.next];this.next=(this.next+1)%this.craters.length,i.stamp(this.course,e,t,Math.sin(n),-Math.cos(n),Math.max(1,Math.min(1.6,r)))}hush(){this.clearT=.5,this.shown=0,this.ring.visible=!1}setCourse(e){this.course=e,this.clearT=0,j.uFocusClear.value=0;for(let e of this.craters)e.t=-1,e.mesh.visible=!1}update(e,t,n,r,i){let o=this.course;for(let t of this.craters)t.update(r),t.following&&(e.grounded&&!e.crashed?t.place(o,e.x,e.z,Math.sin(e.heading),-Math.cos(e.heading)):t.following=!1);this.clearT=Math.max(0,this.clearT-r),j.uFocusClear.value=Math.min(1,this.clearT/.2);let s=this.g,c=o.ground(e.x,e.z),l=Math.max(0,e.y-c);if(this.blob.visible=i&&!e.crashed,this.blobAt.on=!1,this.blob.visible){let t=1-j.uShadowK.value,n=Math.hypot(e.vx,e.vz),r=n>.5?l*(.55+.6*t)/n:0,i=e.x+e.vx*r,a=e.z+e.vz*r;if(this.eye&&l>.3&&n>.5){let t=Math.max(.6,l*.3)/n;for(let n=0;n<12&&!(this.probe.set(i,o.ground(i,a),-a).project(this.eye).y>-.78);n++)r+=t,i=e.x+e.vx*r,a=e.z+e.vz*r}if(this.painted){let e=j.uSunDir.value,t=Math.hypot(e.x,e.z);if(t>.05){let n=Math.min(.75,.3+.3*t/Math.max(.25,e.y));i-=e.x/t*n,a+=e.z/t*n}}let c=o.ground(i,a);o.gradient(i,a,s);let u=_t.set(-s.x,1,s.z).normalize();this.blob.position.set(i,c+.03,-a),o.kit&&this.blob.position.set(i+u.x*.07,c+u.y*.07,-a+u.z*.07),this.blobAt.x=i,this.blobAt.z=a,this.blobAt.on=!0,this.blob.quaternion.setFromUnitVectors(vt,u),this.blob.rotateZ(-e.heading);let d=1+l*.09,f=this.painted?1.45:1;this.blob.scale.set(.55*d*f,.95*d*(this.painted?1.25:1),1),this.blobMat.uniforms.uColor.value.copy(j.uSnowDeep.value).multiplyScalar(.75-.15*t),this.painted&&this.blobMat.uniforms.uColor.value.lerp(j.uSnowShade.value,.55).multiplyScalar(.8),this.blobMat.uniforms.uAlpha.value=Math.min(.7,Math.max(.3+.2*t,(.5+.25*t)/(1+l*.15)))+(this.painted?.14:0)}this.timeToLand=1/0;let u=e.x,d=e.y,f=e.z;if(!e.grounded&&!e.crashed){let n=e.vy,r=1/60,i=e.y-c,a=0;for(;a<5;){if(i>4){let s=u,c=d,l=f,p=n,m=a;for(let i=0;i<3&&a<5;i++)n-=t*r,u+=e.vx*r,d+=n*r,f+=e.vz*r,a+=r;let h=d-o.ground(u,f);if(h>4){i=h;continue}u=s,d=c,f=l,n=p,a=m;for(let s=0;s<3&&a<5;s++){n-=t*r,u+=e.vx*r,d+=n*r,f+=e.vz*r,a+=r;let s=o.ground(u,f);if(d<=s){this.timeToLand=a;break}i=d-s}if(this.timeToLand<1/0)break;continue}n-=t*r,u+=e.vx*r,d+=n*r,f+=e.vz*r,a+=r;let s=o.ground(u,f);if(d<=s){this.timeToLand=a;break}i=d-s}}let p=+(this.timeToLand<5&&n>14);if(this.shown+=(p-this.shown)*Math.min(1,r*(p?14:12)),this.ring.visible=this.shown>.02,!this.ring.visible)return;if(!p){this.ringMat.uniforms.uAlpha.value=this.shown;return}let m=this.timeToLand,h=+(m<=this.stompS+1e-6),g=this.deepGrab&&m<.55;this.warnT=g?this.warnT+r:0;let _=1.05+1.9*Math.min(1,m/1.1);g&&!h&&this.blobAt.on&&(u=this.blobAt.x,f=this.blobAt.z),o.gradient(u,f,s);let v=_t.set(-s.x,1,s.z).normalize();this.ring.position.set(u,o.ground(u,f)+.05,-f),this.ring.quaternion.copy(this.q.setFromUnitVectors(vt,v)),this.ring.scale.setScalar(_*(h?1.08+.04*Math.min(5,Math.max(0,this.streak)):g?1.3:1)),this.ringMat.uniforms.uColor.value.copy(h?St:g?wt:Ct),g&&h?this.ringMat.uniforms.uEdge.value.copy(wt):this.ringMat.uniforms.uEdge.value.copy(j.uSnowDeep.value).multiplyScalar(.7),this.ringMat.uniforms.uHot.value=h||(g?a()?.85:.6+.4*(.5+.5*Math.cos(this.warnT*44)):0),this.ringMat.uniforms.uSpin.value=m*1%1,this.ringMat.uniforms.uInner.value=h?.68:g?.64:.75,this.ringMat.uniforms.uAlpha.value=this.shown*(h||g?1:.7+.25*(1-Math.min(1,m/1.1)))}},Et=new E(`#F4F7FF`),Dt=new E(`#C9D4F2`),Ot=[new E(`#DDF6FF`),new E(`#A9D8F2`),new E(`#7FB6E0`)],kt=[new E(`#6E4A36`),new E(`#8A6248`),new E(`#4E3428`)],At=new E(`#FF8A2A`),jt=new E(`#1A1A28`),Mt=new E(`#3E7FD8`);function Nt(){let e=[[0,.62,.05],[-.5,-.1,.34],[.46,-.16,.3],[.08,-.2,-.5],[0,-.55,0]],t=[[0,1,2],[0,2,3],[0,3,1],[4,2,1],[4,3,2],[4,1,3]],n=[];for(let r of t)for(let t of r)n.push(...e[t]);let r=new T;return r.setAttribute(`position`,new h(new Float32Array(n),3)),r.computeVertexNormals(),r}function Pt(){return new _({uniforms:{uSunDir:j.uSunDir,uSunColor:j.uSunColor,uShade:j.uShadeTint,uFog:j.uFog,uFogNear:j.uFogNear,uFogFar:j.uFogFar},vertexShader:`
attribute vec4 aTint;
uniform vec3 uSunDir;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vCol;
varying float vLit;
varying float vFog;
varying float vGlint;
void main() {
vCol = aTint.rgb;
vec3 n = normalize(mat3(modelMatrix * instanceMatrix) * normal);
vLit = smoothstep(-0.25, 0.6, dot(n, uSunDir));
vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
vec3 toCam = normalize(cameraPosition - wp.xyz);

vGlint = aTint.a * pow(max(dot(reflect(-uSunDir, n), toCam), 0.0), 12.0);
vec4 mv = viewMatrix * wp;
vFog = smoothstep(uFogNear, uFogFar, -mv.z);
gl_Position = projectionMatrix * mv;
}
`,fragmentShader:`
uniform vec3 uSunColor;
uniform vec3 uShade;
uniform vec3 uFog;
varying vec3 vCol;
varying float vLit;
varying float vFog;
varying float vGlint;
void main() {

vec3 shade = mix(vCol * 0.62, uShade, 0.3);
vec3 col = mix(shade, vCol * mix(vec3(1.0), uSunColor, 0.5), vLit) + uSunColor * vGlint * 1.6;
gl_FragColor = vec4(mix(col, uFog, vFog), 1.0);
#include <colorspace_fragment>
}
`})}var Ft=class{constructor(t){e(this,`particles`,void 0),e(this,`mesh`,void 0),e(this,`cap`,void 0),e(this,`tint`,void 0),e(this,`p`,void 0),e(this,`v`,void 0),e(this,`axis`,void 0),e(this,`size`,void 0),e(this,`life`,void 0),e(this,`spin`,void 0),e(this,`angle`,void 0),e(this,`bounced`,void 0),e(this,`next`,0),e(this,`alive`,0),e(this,`course`,null),e(this,`icicleAcc`,0),e(this,`m`,new S),e(this,`q`,new k),e(this,`a`,new c),e(this,`s`,new c),e(this,`at`,new c),e(this,`car`,new c),e(this,`count`,0),this.particles=t,this.cap=ne.shards[3];let n=this.cap,r=Nt();this.tint=new p(new Float32Array(n*4),4).setUsage(C),r.setAttribute(`aTint`,this.tint),this.mesh=new f(r,Pt(),n),this.mesh.count=0,this.mesh.visible=!1,this.mesh.frustumCulled=!1,this.p=new Float32Array(n*3),this.v=new Float32Array(n*3),this.axis=new Float32Array(n*3),this.size=new Float32Array(n*3),this.life=new Float32Array(n),this.spin=new Float32Array(n),this.angle=new Float32Array(n),this.bounced=new Uint8Array(n)}setCourse(e){this.course=e,this.clear()}clear(){this.life.fill(0),this.alive=0,this.count=0,this.mesh.count=0,this.mesh.visible=!1}get pieces(){return this.alive}get budget(){return ce(ne.shards)}piece(e,t,n,r,i,a,o,s,c,l,u,d=0){let f=this.budget,p=this.next%f;this.next=(this.next+1)%f,this.p.set([e,t,n],p*3),this.v.set([r,i,a],p*3),this.a.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize(),this.axis.set([this.a.x,this.a.y,this.a.z],p*3),this.size.set([s,c,l],p*3),this.life[p]=u,this.spin[p]=N.reduced?2:5+Math.random()*9,this.angle[p]=Math.random()*6.28,this.bounced[p]=0;let m=.92+Math.random()*.16;this.tint.setXYZW(p,o.r*m,o.g*m,o.b*m,d)}shatter(e,t,n,r,i,a=1,o=0){let s=N.tier,c=Math.round((e===`snowman`?16:e===`icicle`?4:11)*a*[.5,.8,1,1.3][s]),l=i?i.x*.86:0,u=i?Math.max(i.y,-Math.hypot(i.x,i.z)*.7)*.86:0,d=i?i.z*.86:0;this.count++;for(let i=0;i<c;i++){let s=Math.random()*Math.PI*2,c=(1.5+Math.random()*4)*(N.reduced?.5:1),f=Math.cos(s),p=Math.sin(s);o!==0&&(f=o*Math.abs(f));let m=1.5+Math.random()*4.5;if(e===`ice`||e===`icicle`){let a=Ot[i%3],o=e===`icicle`?.5+Math.random()*.5:.16+Math.random()*.3;e===`icicle`?this.piece(t+f*.4,n,r+p*.4,l*.2+f*.6,-1-Math.random()*2,d*.2+p*.6,a,.1,o,.1,1.1,1):this.piece(t+f*.3,n+.3+Math.random()*.8,r+p*.3,l+f*c,u+m,d+p*c,a,o*.6,o,o*.5,.7+Math.random()*.5,1)}else if(e===`wood`){let e=kt[i%3],a=.3+Math.random()*.6;this.piece(t+f*.2,n+.3+Math.random()*.7,r+p*.2,l+f*c,u+m*.8,d+p*c,e,.07,a,.1,.8+Math.random()*.5)}else{let o=e===`snowman`&&i<5?i:-1,s=o===0?At:o===1||o===2?jt:o===3?Mt:i%3==0?Dt:Et,h=o>=0?.14+(o===0?.1:0):.18+Math.random()*.34*Math.min(1.4,a);this.piece(t+f*.3,n+.3+Math.random()*(e===`snowman`?1.5:.8),r+p*.3,l+f*c*.8,u+m*(e===`snowman`?1:.6),d+p*c*.8,s,h,o===0?h*2.2:h*.8,h,.8+Math.random()*.6)}}this.at.set(t,n+(e===`icicle`?-1:.3),r),e===`snowman`?this.particles.burst(this.at,1.3,22,i??void 0):e===`snow`?this.particles.burst(this.at,1*a,16,i??void 0):e===`ice`&&this.particles.burst(this.at,.6,8,i??void 0,Ot[0]),this.mesh.visible=!0}cornice(e,t,n,r,i,a=null){let o=Math.max(2,Math.round(r/4*[.5,.8,1,1.2][N.tier]));for(let s=0;s<o;s++){let c=n+(s/Math.max(1,o-1)-.5)*r;this.shatter(`snow`,e,t,c,a,1.3,Math.sign(i)||1)}}update(e,t,n,r){let i=this.course;if(i&&r&&N.tier>0&&!N.reduced&&n>14&&(this.icicleAcc+=e,this.icicleAcc>.3)){this.icicleAcc=0;let e=t+10+Math.random()*16;if(i.section(e).kind===`gully`){let t=Math.random()<.5?-1:1,n=i.centerX(e)+t*(i.halfWidth(e)+i.shapeAt(e).limit+1.6);this.shatter(`icicle`,n,i.ground(n,e)+4.2,-e,null,1)}}if(this.alive===0&&!this.mesh.visible)return;let a=this.budget,o=0,s=0;for(let t=0;t<a;t++){if(this.life[t]<=0){this.m.makeScale(0,0,0),this.mesh.setMatrixAt(t,this.m);continue}this.life[t]-=e;let n=t*3;if(this.v[n+1]-=13*e,this.p[n]+=this.v[n]*e,this.p[n+1]+=this.v[n+1]*e,this.p[n+2]+=this.v[n+2]*e,i){let e=i.ground(this.p[n],-this.p[n+2]);this.p[n+1]<e+.05&&(this.p[n+1]=e+.05,this.bounced[t]?(this.v[n+1]=0,this.v[n]*=.8,this.v[n+2]*=.8,this.spin[t]=0):(this.bounced[t]=1,this.v[n+1]=Math.abs(this.v[n+1])*.3,this.v[n]*=.6,this.v[n+2]*=.6,this.spin[t]*=.5,t&3||this.particles.burst(this.at.set(this.p[n],e+.05,this.p[n+2]),.35,3)))}this.angle[t]+=this.spin[t]*e;let r=Math.min(1,this.life[t]/.3);this.q.setFromAxisAngle(this.a.set(this.axis[n],this.axis[n+1],this.axis[n+2]),this.angle[t]),this.m.compose(this.at.set(this.p[n],this.p[n+1],this.p[n+2]),this.q,this.s.set(this.size[n]*r,this.size[n+1]*r,this.size[n+2]*r)),this.mesh.setMatrixAt(t,this.m),o++,s=t+1}this.alive=o,this.mesh.count=s,this.mesh.visible=o>0,o>0&&(this.mesh.instanceMatrix.clearUpdateRanges(),this.mesh.instanceMatrix.addUpdateRange(0,s*16),this.mesh.instanceMatrix.needsUpdate=!0,this.tint.clearUpdateRanges(),this.tint.addUpdateRange(0,s*4),this.tint.needsUpdate=!0)}demo(e,t){let n=this.course;if(!n)return 0;let r=[`snowman`,`ice`,`wood`,`snow`];return r.forEach((r,i)=>{let a=e+(i-1.5)*3.2,o=t+16+i%2*4;this.shatter(r,a,n.ground(a,o),-o,this.car.set(0,0,-8),1.2)}),this.cornice(e-9,n.ground(e-9,t+26)+2.5,-(t+26),12,1),this.shatter(`icicle`,e+7,n.ground(e+7,t+14)+4,-(t+14),null,1.5),r.length+2}},It=.7,Lt=.072,Rt=new E(`#FFD34D`),zt=new E(`#FFF3C4`),Bt=new E(`#E07A12`);function Vt(){let e=new l(1,Lt,6,60).toNonIndexed();e.deleteAttribute(`uv`);let t=e.getAttribute(`position`),n=t.count,r=new Float32Array((n+6)*3);r.set(t.array,0);let i=[-1,-1,1,-1,1,1,-1,-1,1,1,-1,1];for(let e=0;e<6;e++)r.set([i[e*2],i[e*2+1],0],(n+e)*3);let a=new Float32Array(n+6);for(let e=n;e<n+6;e++)a[e]=1;let o=new T;return o.setAttribute(`position`,new h(r,3)),o.setAttribute(`aPart`,new h(a,1)),o}function Ht(){return new _({transparent:!0,depthWrite:!1,side:2,blending:5,blendEquation:100,blendSrc:201,blendDst:205,uniforms:{...j,uViewH:{value:720},uGlowK:{value:1},uCoreK:{value:1},uAmber:{value:Bt.clone()},uMarigold:{value:Rt.clone()},uWhiteGold:{value:zt.clone()}},vertexShader:`
attribute float aPart;
attribute float aBurst;
attribute float aSeed;
uniform float uTime;
uniform float uViewH;
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying vec2 vUv;
varying float vAng;
varying float vPart;
varying float vBurst;
varying float vSeed;
varying float vW;
varying float vM;
void main() {
vec3 p = position;
mat4 m = modelMatrix * instanceMatrix;
float sc = length(m[0].xyz);
vec3 centre = (m * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
float dist = max(1.0, distance(centre, cameraPosition));

float px = 2.0 * dist / (projectionMatrix[1][1] * uViewH) / sc;
float b = aBurst;

float grow = (1.0 + 0.6 * b * (2.0 - b)) * (1.0 + 0.03 * sin(uTime * 2.1 + aSeed * 7.0));
vPart = aPart;
vBurst = b;
vSeed = aSeed;
vec3 nrm = vec3(0.0, 0.0, 1.0);
if (aPart < 0.5) {
vec2 dir = normalize(p.xy);
vec3 c = vec3(dir, 0.0);
vec3 tube = p - c;

float t = max(${Lt.toFixed(3)}, 2.7 * px) * (1.0 - 0.5 * b);
nrm = tube / ${Lt.toFixed(3)};
p = c * grow + nrm * t;
vAng = atan(dir.y, dir.x);
vW = 0.0;
vM = 0.0;
} else {

float w = max(0.2, 10.0 * px);
vW = w;
vM = max(0.11, 5.0 * px);
float span = 1.0 + 2.6 * w;
vUv = p.xy * span;
p.xy *= span * grow;
vAng = 0.0;
}
vec4 wp = m * vec4(p, 1.0);
vWorldPos = wp.xyz;
vNormalW = normalize(mat3(m) * nrm);
gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
${oe}
uniform float uGlowK;
uniform float uCoreK;
uniform vec3 uAmber;
uniform vec3 uMarigold;
uniform vec3 uWhiteGold;
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying vec2 vUv;
varying float vAng;
varying float vPart;
varying float vBurst;
varying float vSeed;
varying float vW;
varying float vM;
void main() {
vec3 dv = vWorldPos - cameraPosition;
float d = length(dv);

float fogK = smoothstep(uFogNear, uFogFar, d);
float b = vBurst;
float fade = 1.0 - b * b;
float spin = uTime * 1.1 + vSeed * 6.2831;
if (vPart < 0.5) {
vec3 v = normalize(-dv);
float face = abs(dot(normalize(vNormalW), v));



float shim = 0.5 + 0.5 * sin(vAng * 3.0 - uTime * 2.4 + vSeed * 9.0);
float run = pow(max(0.0, cos(vAng - spin * 1.3)), 18.0);
vec3 col = mix(uAmber, uMarigold, smoothstep(0.12, 0.62, face));
col = mix(col, uWhiteGold, smoothstep(0.78, 1.0, face) * 0.75 + run * 0.6);
col *= (1.0 + 0.16 * shim + 0.5 * run) * mix(1.0, uCoreK, smoothstep(0.7, 1.0, face));
col = mix(col, uWhiteGold * 2.2, b);
col = mix(col, fogged(col, vWorldPos), 0.45 * fogK);
gl_FragColor = vec4(linearToOutputTexel(vec4(col, 1.0)).rgb * fade, fade);
return;
}
float r = length(vUv);
float w = vW;
float x = (r - 1.0) / w;
float glow = 0.72 * exp(-x * x * 1.6) + 0.22 * exp(-x * x * 0.22);

glow += 0.06 * (1.0 - smoothstep(0.2, 1.0, r));

float motes = 0.0;
float hot = 0.0;
for (int k = 0; k < 4; k++) {
float a = spin * 0.35 + float(k) * 1.5708;
vec2 c = vec2(cos(a), sin(a));
float dm = length(vUv - c) / vM;
float pulse = 0.65 + 0.35 * sin(uTime * 3.2 + float(k) * 1.9 + vSeed * 4.0);
motes += exp(-dm * dm * 1.4) * pulse;
hot += exp(-dm * dm * 5.0) * pulse;
}
motes = min(motes, 1.0);


float burst = b * (1.0 - b) * 4.0;
float ga = clamp(glow * uGlowK * (1.0 + burst) * fade * (1.0 - 0.6 * fogK), 0.0, 1.0);
float ma = clamp(motes * fade * (1.0 - 0.5 * fogK), 0.0, 1.0);
vec3 gc = linearToOutputTexel(vec4(mix(uMarigold, uWhiteGold, b), 1.0)).rgb;
vec3 mc = linearToOutputTexel(vec4(mix(uMarigold, uWhiteGold, clamp(hot, 0.0, 1.0)), 1.0)).rgb;
vec3 col = gc * ga * 0.62 + mc * ma * 0.9;
float alpha = ga * 0.58 + ma * 0.55;
gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
}
`})}var Ut=class{constructor(){e(this,`mesh`,void 0),e(this,`burst`,void 0),e(this,`seed`,void 0),e(this,`mat`,void 0),e(this,`gates`,[]),e(this,`flown`,new Map),e(this,`m`,new S),e(this,`q`,new k),e(this,`v`,new c),e(this,`s`,new c),e(this,`dirty`,!0),this.mat=Ht();let t=Vt();this.burst=new p(new Float32Array(16),1).setUsage(C),this.seed=new p(new Float32Array(16),1),t.setAttribute(`aBurst`,this.burst),t.setAttribute(`aSeed`,this.seed),this.mesh=new f(t,this.mat,16),this.mesh.count=0,this.mesh.frustumCulled=!1,this.mesh.renderOrder=2}setViewport(e){this.mat.uniforms.uViewH.value=Math.max(1,e)}setBloom(e){this.mat.uniforms.uGlowK.value=e?.85:1.1,this.mat.uniforms.uCoreK.value=e?1.45:1}setGates(e){this.gates=e.slice(0,16),this.flown.clear(),this.dirty=!0}reset(){this.flown.clear(),this.dirty=!0}fly(e){this.flown.has(e)||this.flown.set(e,0),this.dirty=!0}get(e){return this.gates.find(t=>t.id===e)}update(e){if(this.flown.size>0){for(let[t,n]of this.flown)n<It&&this.flown.set(t,n+e);this.dirty=!0}if(!this.dirty)return;this.dirty=!1;let t=0,n=this.burst.array,r=this.seed.array;for(let e of this.gates){let i=this.flown.get(e.id);i!==void 0&&i>=It||(this.q.identity(),this.s.setScalar(e.r),this.m.compose(this.v.set(e.x,e.y,-e.z),this.q,this.s),this.mesh.setMatrixAt(t,this.m),n[t]=i===void 0?0:Math.min(1,i/It),r[t]=((e.id*.618034+e.z*.0137)%1+1)%1,t++)}this.mesh.count=t,this.mesh.instanceMatrix.needsUpdate=!0,this.burst.needsUpdate=!0,this.seed.needsUpdate=!0}},Wt=new E(`#FFD34D`),Gt=new E(`#FFF3C4`),Kt=new E(`#FFF1D6`),qt=new E(`#FF9E1A`),Jt=1.8,Yt=1.08,Xt=.08,Zt=5,Qt=10,$t=50,en=.035,tn=.09,nn=.2,rn=1.5,an=.62,X=.95,on=.6;function Z(e){let t=Math.max(0,Math.min(1,e/Jt));return Yt*(.42+.58*Math.sin(Math.PI*t))}function sn(){let e=new T;return e.setAttribute(`position`,new h(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,-.5,0,.5,.5,0,-.5,.5,0]),3)),e.setAttribute(`uv`,new h(new Float32Array([0,0,1,0,1,1,0,0,1,1,0,1]),2)),e}function cn(){let e=new _({transparent:!0,depthWrite:!1,side:2,blending:5,blendEquation:100,blendSrc:201,blendDst:205,uniforms:{uMarigold:{value:Wt.clone()},uWhiteGold:{value:Gt.clone()},uCream:{value:Kt.clone()},uAmber:{value:qt.clone()}},vertexShader:`
attribute vec4 aWard;
attribute float aSeed;
varying vec2 vUv;
varying vec4 vWard;
varying float vSeed;
varying float vFace;
varying float vDist;
void main() {
vUv = uv;
vWard = aWard;
vSeed = aSeed;
vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
vec3 n = normalize(mat3(modelMatrix * instanceMatrix) * vec3(0.0, 0.0, 1.0));
vFace = abs(dot(n, normalize(cameraPosition - wp.xyz)));
vDist = distance(cameraPosition, wp.xyz);
gl_Position = projectionMatrix * viewMatrix * wp;
}
`,fragmentShader:`
uniform vec3 uMarigold;
uniform vec3 uWhiteGold;
uniform vec3 uCream;
uniform vec3 uAmber;
varying vec2 vUv;
varying vec4 vWard;
varying float vSeed;
varying float vFace;
varying float vDist;
float h1(float x) { return fract(sin(x * 91.17) * 43758.5453); }
void main() {


float alpha = vWard.x * (vWard.y > 0.5 && vWard.w < 0.5 ? smoothstep(2.5, 5.0, vDist) : 1.0);
float crack = vWard.y;
float heat = vWard.z;
vec2 q = vUv - 0.5;
if (vWard.w > 0.5) {

float r = length(q) * 2.0;
if (r > 1.0) discard;
float band = exp(-pow((r - 0.9) / 0.06, 2.0));
float wash = 0.12 * smoothstep(1.0, 0.3, r) * smoothstep(0.0, 0.5, r);


float k = (band + wash) * alpha;
vec3 col = linearToOutputTexel(vec4(mix(uMarigold, uWhiteGold, band * 0.5), 1.0)).rgb;
gl_FragColor = vec4(col * k * 0.9, clamp(k * 0.6, 0.0, 0.9));
return;
}

float a1 = h1(vSeed) * 6.2831;
float a2 = h1(vSeed + 3.7) * 6.2831;
vec2 n1 = vec2(cos(a1), sin(a1));
vec2 n2 = vec2(cos(a2), sin(a2));
float c1 = 0.12 + 0.18 * h1(vSeed + 1.3);
float c2 = 0.12 + 0.18 * h1(vSeed + 5.1);
float d1 = dot(q, n1) - c1;
float d2 = dot(q, n2) - c2;
if (crack > 0.5 && (d1 > 0.0 || d2 > 0.0)) discard;

float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
float rib = smoothstep(0.0, 0.09, e);
float g = clamp(1.0 - length(q) * 1.5, 0.0, 1.0);
vec3 paper = mix(uMarigold, mix(uMarigold, uCream, 0.45) * 1.15, g) * (0.6 + 0.4 * rib);





float torn = smoothstep(0.0, 0.16, min(-d1, -d2));
paper = mix(paper, mix(uAmber * 0.85, mix(uMarigold, uCream, 0.3), torn * (0.55 + 0.45 * g)), crack);

float lines = (1.0 - smoothstep(0.0, 0.035, abs(d1))) + (1.0 - smoothstep(0.0, 0.035, abs(d2)));


vec3 glow = uWhiteGold * (lines * heat * 1.25 * (1.0 - crack) + heat * 0.6 * crack);


float a = alpha * mix(0.34 + 0.22 * g + 0.3 * (1.0 - vFace), 0.62 * smoothstep(1.6, 4.2, vDist), crack);
gl_FragColor = vec4(linearToOutputTexel(vec4(paper, 1.0)).rgb * a + linearToOutputTexel(vec4(glow, 1.0)).rgb * alpha, a);
}
`});return re(e),e}var ln=class{constructor(){e(this,`mesh`,void 0),e(this,`ward`,void 0),e(this,`seed`,void 0),e(this,`shards`,[]),e(this,`t`,-1),e(this,`broken`,!1),e(this,`reduced`,!1),e(this,`anchor`,new c),e(this,`carrier`,new c),e(this,`ringAt`,new c),e(this,`m`,new S),e(this,`q`,new k),e(this,`s`,new c),e(this,`v`,new c),e(this,`flat`,new k().setFromAxisAngle(new c(1,0,0),-Math.PI/2));let t=sn();this.ward=new p(new Float32Array(204),4).setUsage(C),this.seed=new p(new Float32Array(51),1),t.setAttribute(`aWard`,this.ward),t.setAttribute(`aSeed`,this.seed),this.mesh=new f(t,cn(),51),this.mesh.count=0,this.mesh.visible=!1,this.mesh.frustumCulled=!1,this.mesh.renderOrder=3;let n=new c(0,1,0),r=this.seed.array;for(let e=0;e<Zt;e++){let t=e/Zt*Jt,i=(e+1)/Zt*Jt,a=(t+i)/2,o=Z(a),s=(Z(i)-Z(t))/(i-t);for(let l=0;l<Qt;l++){let u=(l+e%2*.5)/Qt*Math.PI*2,d=new c(Math.sin(u),0,Math.cos(u)),f=d.clone().multiplyScalar(o).setY(Xt+a),p=d.clone().addScaledVector(n,-s).normalize(),m=new k().setFromUnitVectors(new c(0,0,1),p),h=2*Math.PI*o/Qt*1.02,g=Math.hypot(i-t,Z(i)-Z(t))*1.02,_=this.shards.length;r[_]=_*1.618+.37,this.shards.push({p:new c,v:new c,q:new k,axis:new c,spin:0,w:h,h:g,rest:f,restQ:m,out:p,life:0})}}r[$t]=0,this.seed.needsUpdate=!0}start(e,t,n){this.t=0,this.broken=!1,this.reduced=n,this.anchor.copy(e),this.carrier.copy(t),this.mesh.visible=!0}get playing(){return this.t>=0}update(e,t,n){if(this.t<0)return;this.t+=e;let r=this.t,i=this.reduced?nn:tn;this.broken||(this.anchor.copy(t),this.carrier.copy(n)),!this.broken&&r>=i&&this.breakOpen(t);let a=this.ward.array,o=0;if(this.broken){let t=r-i,n=Math.exp(-2.2*e);for(let r of this.shards){if(r.life<=0)continue;r.life-=e,r.v.x=this.carrier.x*X+(r.v.x-this.carrier.x*X)*n,r.v.z=this.carrier.z*X+(r.v.z-this.carrier.z*X)*n,r.v.y-=6*e,r.p.addScaledVector(r.v,e),r.q.premultiply(this.q.setFromAxisAngle(r.axis,r.spin*e));let i=Math.max(0,r.life),s=Math.min(1,i/.4),c=(.7+.3*s)*on;this.m.compose(r.p,r.q,this.s.set(r.w*c,r.h*c,1)),this.mesh.setMatrixAt(o,this.m);let l=Math.max(0,1-t/.6);a.set([s,1,l,0],o*4),o++}if(t<an){let n=t/an,r=.9+7.6*(1-(1-n)*(1-n));this.ringAt.addScaledVector(this.carrier,e*.97),this.m.compose(this.v.copy(this.ringAt),this.flat,this.s.set(r*2,r*2,1)),this.mesh.setMatrixAt(o,this.m),a.set([(1-n)*(1-n)*(this.reduced?.7:1),0,0,1],o*4),o++}}else{let e=this.reduced?Math.min(1,r/.12):Math.min(1,r/.03),t=.86+.14*e*(2-e),n=Math.max(0,Math.min(1,(r-en)/Math.max(.01,i-en)));for(let r of this.shards)this.v.copy(r.rest).multiplyScalar(t),this.v.y=r.rest.y*(.9+.1*t),this.m.compose(this.v.add(this.anchor),r.restQ,this.s.set(r.w*t,r.h*t,1)),this.mesh.setMatrixAt(o,this.m),a.set([.9*e,0,n*(this.reduced?.6:1),0],o*4),o++}this.mesh.count=o,this.mesh.instanceMatrix.needsUpdate=!0,this.ward.needsUpdate=!0,(r>rn||this.broken&&o===0)&&this.stop()}breakOpen(e){this.broken=!0,this.ringAt.copy(e).setY(e.y+.25);for(let e=0;e<this.shards.length;e++){let t=this.shards[e];t.p.copy(t.rest).add(this.anchor),t.q.copy(t.restQ);let n=3.4+Math.random()*3.6;this.v.copy(t.out).setY(0);let r=Math.abs(this.v.x*this.carrier.z-this.v.z*this.carrier.x)/Math.max(.5,Math.hypot(this.carrier.x,this.carrier.z));t.v.copy(this.carrier).addScaledVector(t.out,n*(.7+.5*r)),t.v.y+=2.2+Math.random()*3.2,t.axis.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize(),t.spin=(this.reduced?3:7)+Math.random()*8,t.life=e%2==0?.6+Math.random()*.35:0}}stop(){this.t=-1,this.broken=!1,this.mesh.count=0,this.mesh.visible=!1}},Q=new E(`#FFD34D`),$=new E(`#FFF3C4`),un=new E(`#D9FFF8`),dn=new E(`#FFF6DC`),fn=new E(`#FF9A4A`),pn=new E(`#FFC9DA`),mn=new E(`#FFE29A`),hn=[[.35,0,.7,120],[.7,-.62,.58,104],[.95,.64,.66,112],[1.5,-.25,.86,130],[1.85,.34,.8,118],[2.4,-.7,.72,100],[2.7,.72,.6,106],[3.3,.08,.9,126]],gn=[[.95,-.24,.3,96],[1.25,.28,.36,104],[1.6,0,.42,112],[2,-.3,.34,100],[2.35,.32,.28,94],[2.8,-.06,.44,118]],_n=[[4.3,-.78,.5,112,`willow`],[4.45,.76,.52,112,`willow`],[4.6,-.42,.74,126,`peony`],[4.75,.44,.76,126,`peony`],[4.9,0,.6,104,`chrysanthemum`],[5.1,-.6,.86,134,`crackle`],[5.25,.6,.88,134,`crackle`],[5.5,-.2,.66,110,`willow`],[5.6,.2,.66,110,`willow`],[6.3,0,.84,122,`ring`],[6.45,0,.84,124,`crackle`]],vn=.9,yn=3,bn=.65,xn=class{constructor(t,n=null){e(this,`particles`,void 0),e(this,`cam`,void 0),e(this,`root`,new D),e(this,`gates`,void 0),e(this,`ward`,void 0),e(this,`fireworks`,void 0),e(this,`trees`,void 0),e(this,`breaks`,void 0),e(this,`fallAcc`,0),e(this,`pulses`,Array.from({length:8},()=>({x:0,y:0,z:0,r:0,g:0,b:0,radius:1,power:0,life:0,max:1,ride:!1}))),e(this,`pulseNext`,0),e(this,`v`,new c),e(this,`w`,new c),e(this,`carry`,new c),e(this,`dir`,new c),e(this,`trailAcc`,0),e(this,`ghostAcc`,0),e(this,`air`,null),e(this,`airAcc`,0),e(this,`show`,[]),e(this,`showT`,0),e(this,`flashOut`,0),e(this,`reduced`,!1),e(this,`course`,null),e(this,`at`,new c),e(this,`vel`,new c),e(this,`phased`,new Set),e(this,`dashWas`,!1),e(this,`lit`,0),e(this,`lightK`,1),e(this,`gateKey`,``),this.particles=t,this.cam=n,this.gates=new Ut,this.ward=new ln,this.fireworks=new ve,this.trees=new de(t),this.breaks=new Ft(t),this.root.add(this.gates.mesh,this.ward.mesh,this.fireworks.mesh,this.breaks.mesh)}takeFlash(){let e=this.flashOut;return this.flashOut=0,e}setViewport(e,t){this.gates.setViewport(t),this.fireworks.setViewport(t,e/Math.max(1,t))}setQuality(e,t){this.gates.setBloom(t),this.fireworks.setQuality(e,t)}setReduced(e){this.reduced=e,N.reduced=e,this.fireworks.setReduced(e)}beats(e){for(let t of e)if(t.type===`marquee`)this.air=t.phase===`enter`?t.light:null,t.phase===`exit`&&t.light===`dawn`&&(this.flashOut=.45);else if(t.type===`finish`&&t.rank===1)this.schedule(!0);else if(t.type===`moment`&&t.verb===`gates`&&t.phase===`won`)this.course?.biome!==`glacier`&&this.schedule(!1);else if(t.type===`moment`&&t.verb===`gates`&&t.phase===`step`){let e=this.course?.biome===`volcanic`,t=e?fn:mn;this.particles.sparkle(this.v.copy(this.at).setY(this.at.y+2.2),t,22,3.4,.9,.24,this.carry.copy(this.vel).setY(0),.9),e||this.pulse(this.at.x,this.at.y+1.5,this.at.z,t,14,1.9,.6,!0)}else t.type===`nearMiss`&&(t.obs===`pine`||t.obs===`blossom`||t.obs===`charpine`)?this.trees.nearMiss(t.x,t.z,t.grade===`whisker`):t.type===`nearMiss`&&(t.obs===`spire`||t.obs===`serac`||t.obs===`iceblock`)&&this.course&&this.breaks.shatter(`ice`,t.x,this.course.ground(t.x,t.z),-t.z,this.carry.copy(this.vel).setY(0),t.grade===`whisker`?1:.6,t.side)}schedule(e){let t=e?hn:gn,n=this.showT,r=e?[`peony`,`chrysanthemum`,`crackle`,`ring`,`willow`,`peony`,`crackle`,`chrysanthemum`]:[`crackle`,`peony`,`ring`,`chrysanthemum`,`willow`,`crackle`];t.forEach(([t,i,a,o],s)=>this.show.push({at:n+Math.max(0,t-vn),sky:e,a:i,b:a,c:o,pair:s%ue.length,kind:r[s%r.length]})),e&&_n.forEach(([t,r,i,a,o],s)=>{N.tier===0&&s%2==1&&s<_n.length-2||this.show.push({at:n+t-vn,sky:e,a:r,b:i,c:a,pair:(s+1)%ue.length,kind:o})}),this.show.sort((e,t)=>e.at-t.at)}coolK(e){let t=Math.max(0,Math.min(1,e));return t*t*(3-2*t)}ghostHazard(e,t,n){let r=this.course;if(!r)return;let i=r.ground(e.x,e.z),a=Math.max(.8,Math.min(9,e.h*(e.scale||1))),o=Math.max(.35,Math.min(2.2,e.r)),s=Math.round((t?26:12)*(n?.5:1)*Math.min(1.6,.6+a/5)),c=this.carry.set(this.vel.x*.15,0,this.vel.z*.15);for(let n=0;n<s;n++){let r=Math.random()*Math.PI*2,s=i+Math.random()**.8*a,l=o*(e.kind===`pine`||e.kind===`charpine`||e.kind===`spire`?1.1-.75*((s-i)/a):1);this.particles.sparkle(this.w.set(e.x+Math.cos(r)*l,s,-e.z+Math.sin(r)*l),n%3==0?$:dn,1,.9,t?.75:.55,t?.2:.16,c,.9)}t&&(this.particles.ring(this.w.set(e.x,i+.1,-e.z),dn,n?8:16,3.2,c,3,1.2,.45,.16),n||this.pulse(e.x,i+1.2,-e.z,$,7,.9,.35))}dashPass(e,t,n){if(!t){this.dashWas&&this.phased.clear(),this.dashWas=!1;return}this.dashWas=!0;let r=this.course;if(!r)return;let i=Math.max(0,Math.floor(e.z/64));for(let t=i;t<=i+1;t++)for(let i of r.chunk(t).obstacles){if(this.phased.has(i.id)||i.soft)continue;let t=i.z-e.z;if(t<-1||t>2.5)continue;let r=Math.abs(i.x-e.x)-i.r;r>6||(this.phased.add(i.id),this.ghostHazard(i,r<.7,n))}}pulse(e,t,n,r,i,a,o,s=!1){let c=this.pulses[this.pulseNext];this.pulseNext=(this.pulseNext+1)%this.pulses.length,c.x=e,c.y=t,c.z=n,c.r=r.r,c.g=r.g,c.b=r.b,c.radius=i,c.power=a*(this.reduced?.6:1),c.max=c.life=o,c.ride=s}light(e,t,n){this.lit=0;let r=Math.hypot(t.vx,t.vz)||1,i=t.x+t.vx/r*yn,a=-(t.z+t.vz/r*yn);for(let n of this.pulses){if(n.life<=0||(n.life-=e,n.life<=0))continue;let r=n.life/n.max;n.ride?M(i,t.y+.9,a,n.r,n.g,n.b,n.radius,n.power*r*r*bn*this.lightK):M(n.x,n.y,n.z,n.r,n.g,n.b,n.radius,n.power*r*r*this.lightK),this.lit++}n&&(M(i,t.y+.8,a,$.r,$.g,$.b,10,1.3*bn*this.lightK),this.lit++);let o=this.course;if(o)for(let e of o.skyGates){let n=e.z-t.z;n<2||n>110||(M(e.x,e.y,-e.z,Q.r,Q.g,Q.b,4+e.r*3,.7),this.lit++)}}setCourse(e){this.course=e,this.gates.setGates(e.skyGates),this.trees.setCourse(e),this.breaks.setCourse(e),this.gateKey=``}reset(){this.air=null,this.show.length=0,this.gates.reset(),this.ward.stop(),this.fireworks.clear(),this.trees.reset(),this.breaks.clear()}onEvent(e,t){let n=this.v.set(t.x,t.y+.6,-t.z),r=this.carry.set(t.vx,0,-t.vz);switch(e.type){case`skyGate`:{this.gates.fly(e.id);let t=this.gates.get(e.id);if(t){let e=this.w.set(t.x,t.y,-t.z);this.particles.sparkle(e,$,44,4.8,.85,.26,r,.2),this.particles.sparkle(e,Q,20,7.5,.6,.22,r,.1),this.particles.sparkle(e,Q,16,2.2,1.1,.3,null,.1),this.pulse(e.x,e.y,e.z,$,18,2.4,.55)}break}case`dash`:e.phase===`start`?(this.particles.sparkle(n,$,26,3.2,.5,.22,r,.25),this.w.set(t.x,t.y+.15,-t.z),this.particles.ring(this.w,$,26,7.5,r,4,1.6,.42,.2),this.particles.ring(this.w,Q,14,4.2,r,0,1.4,.6,.18),this.pulse(t.x,t.y+.9,-t.z,$,16,2.6,.4,!0)):(this.w.set(t.x,t.y+.15,-t.z),this.particles.ring(this.w,Q,12,3,r,3,1.3,.5,.17));break;case`light`:this.pulse(e.x,e.y+.4,-e.z,Q,e.value>1?9:5.5,e.value>1?1.5:.9,.28,!0);break;case`ward`:this.ward.start(this.w.set(t.x,t.y,-t.z),this.carry.set(t.vx,t.vy,-t.vz),this.reduced),this.particles.sparkle(n,Q,30,4,.6,.24,this.carry.set(t.vx,0,-t.vz),.4),this.particles.burst(n,.9,16,this.carry,$),this.pulse(t.x,t.y+.9,-t.z,Q,15,2.8,.7,!0);break;case`lantern`:this.particles.sparkle(this.v.set(t.x,t.y+1.2,-t.z),Q,10,1.4,.45,.18,r,.6),this.pulse(t.x,t.y+.9,-t.z,Q,9,1.3,.55,!0);break;case`smash`:this.breaks.shatter(`snowman`,e.x,e.y,-e.z,r,1);break;case`scrape`:{let n=this.course?this.course.section(t.z).kind:`cruise`,i=n===`street`||n===`bridge`||n===`finish`?`wood`:this.course&&this.course.biome===`glacier`?`ice`:`snow`;this.breaks.shatter(i,t.x+e.side*.9,t.y,-t.z,r,Math.min(1.4,.5+e.speed/40),-e.side);break}}}update(e,t,n,r,a,o){if(r&&r.course===this.course){let e=r.plays.map(e=>e.variant).join(`.`);e!==this.gateKey&&(this.gateKey=e,this.gates.setGates(r.skyGates))}if(this.at.set(n.x,n.y,-n.z),this.vel.set(n.vx,n.vy,-n.vz),this.gates.update(e),this.ward.update(e,this.at,this.vel),this.trees.update(e,t,n,a),this.breaks.update(e,n.z,n.speed,t===`run`),t===`run`&&r&&r.mo.active>=0){let t=r.plays[r.mo.active];if(t&&t.verb===`collapse`){let n=r.course,a=i(t,r.tick-r.mo.t0,r.mo.pace);if(this.fallAcc+=e,a>t.z0-2&&a<t.z1&&this.fallAcc>(o?.3:.14)){this.fallAcc=0;let e=Math.random()<.5?-1:1,t=n.centerX(a)+e*(n.halfWidth(a)+.6);this.breaks.shatter(Math.random()<.35?`ice`:`snow`,t,n.ground(t,a)+.4,-a,null,1.2,e)}}}this.trailAcc+=e;let s=t===`run`&&!!r&&r.s.dash>0;if(this.dashPass(n,s,o),s&&this.trailAcc>(o?.07:.035)){this.trailAcc=0,o||this.particles.sparkle(this.v.set(n.x+(Math.random()-.5)*.5,n.y+1.25,-n.z+.3),$,2,.7,.7,.15,this.carry.set(n.vx*.82,0,-n.vz*.82),1.2),this.particles.sparkle(this.v.set(n.x,n.y+.5,-n.z+.8),$,o?2:3,.9,.55,.2,this.carry.set(n.vx*.6,0,-n.vz*.6),.15);let e=Math.hypot(n.vx,n.vz)||1,t=n.vz/e,r=n.vx/e,i=this.carry.set(n.vx*.34,0,-n.vz*.34);for(let a of[-1,1])this.particles.line(this.v.set(n.x+t*a*.34,n.y+.02,-n.z+r*a*.34),this.w.set(n.x+t*a*.4-n.vx/e*.9,n.y+.02,-n.z+r*a*.4+n.vz/e*.9),$,o?1:2,i,1.5);o||this.particles.sparkle(this.v.set(n.x,n.y+1,-n.z+.5),Q,2,1.4,.9,.17,this.carry.set(n.vx*.8,0,-n.vz*.8),.3)}if(this.light(e,n,s),this.airAcc+=e,t===`run`&&this.air&&this.air!==`dawn`&&this.air!==`aurora`&&this.airAcc>(o?.16:.08)){this.airAcc=0;let e=this.air===`embers`?fn:this.air===`petals`?pn:mn,t=10+Math.random()*18;this.particles.sparkle(this.v.set(n.x+(Math.random()-.5)*14,n.y+1.5+Math.random()*4,-n.z-t),e,o?2:4,.8,1.1,.22,null,-.4)}if(this.stepShow(e),this.fireworks.update(e),this.ghostAcc+=e,this.ghostAcc>(o?.12:.06)){this.ghostAcc=0;for(let e of a.values()){if(!e||e.done||!(e.dashing||e.warded))continue;let t=e.z-n.z;t<-30||t>160||this.particles.sparkle(this.v.set(e.x,e.y+.6,-e.z+.6),e.warded?Q:un,e.warded?6:2,1,.5,.22,null,.2)}}}stepShow(e){if(this.show.length===0){this.showT=0;return}this.showT+=e;let t=this.course;for(;this.show.length&&this.show[0].at<=this.showT;){let e=this.show.shift(),[n,r]=ue[e.pair],i=this.w;if(!this.cam||!t)continue;let a=this.cam,o=this.dir.set(e.a,e.b,.5).unproject(a).sub(a.position).normalize();i.copy(a.position).addScaledVector(this.vel,1.2).addScaledVector(o,e.c),i.y=Math.max(i.y,t.ground(i.x,-i.z)+(e.sky?18:10));let s=this.v.set(i.x+(Math.random()-.5)*6,t.ground(i.x,-i.z)+1,i.z+(Math.random()-.5)*6);this.fireworks.shell(s,i,vn,n,r,e.kind)}}};export{Me as ChaosVisuals,et as CharmGates,ot as HuntLight,Tt as LandingAid,xn as SpiritFx,bt as stompWindowS};