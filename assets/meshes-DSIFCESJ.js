import{t as e}from"./defineProperty-BbfpZ9Tg.js";import{i as t,r as n}from"./chaos-CwGHuR5_.js";import{$ as r,A as i,B as a,F as o,G as s,I as c,J as l,K as u,M as d,Q as f,W as p,X as m,Y as h,at as g,q as _,tt as v,z as y}from"./course-DbLU63PP.js";import{s as b,t as x}from"./beats-BMRwMgk3.js";import{$ as S,$n as C,A as w,An as T,B as E,Bn as D,C as O,Ct as k,Dn as A,Dt as ee,E as te,En as ne,F as re,Fn as ie,Gn as ae,Hn as oe,I as se,In as ce,J as le,Jn as ue,Kn as de,Ln as fe,M as pe,N as me,Nn as he,On as ge,Ot as _e,P as ve,Q as ye,Qn as be,Rn as xe,S as Se,T as Ce,Tn as j,U as we,Un as Te,V as Ee,Vn as De,Wn as Oe,Xn as ke,Yn as Ae,Z as je,Zn as Me,_ as Ne,_n as Pe,_t as Fe,a as M,an as Ie,at as Le,b as Re,bn as ze,cn as Be,ct as Ve,dn as He,dt as Ue,er as We,et as N,f as Ge,ft as Ke,g as qe,gt as P,h as F,ht as Je,i as I,in as Ye,it as Xe,j as Ze,jn as Qe,k as $e,kn as et,ln as tt,lt as nt,m as rt,mt as it,n as at,o as L,on as ot,ot as st,p as R,pt as ct,q as lt,qn as ut,r as dt,rt as ft,sn as pt,st as mt,tr as ht,tt as gt,ut as _t,v as vt,vn as yt,vt as bt,w as xt,wn as St,x as Ct,xn as wt,xt as Tt,y as z,yn as Et,yt as Dt,z as Ot,zn as kt}from"./three.core-DIgiH0b1.js";import{S as At,T as jt,f as Mt}from"./palette-BLYpPCsH.js";function Nt(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function Pt(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var Ft={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,cube_uv_reflection_fragment:`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureCubeUV( envMap, envMapRotation * retroVec, roughness );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_CUBE_UV
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#ifdef USE_LIGHT_PROBES_GRID
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		irradiance += getLightProbeGridIrradiance( probeWorldPos, probeWorldNormal );
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#ifdef USE_LIGHT_PROBES_GRID
uniform highp sampler3D probesSH;
uniform vec3 probesMin;
uniform vec3 probesMax;
uniform vec3 probesResolution;
vec3 getLightProbeGridIrradiance( vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 resMinusOne = res - 1.0;
	vec3 probeSpacing = gridRange / resMinusOne;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.0, 1.0 );
	uvw = uvw * resMinusOne / res + 0.5 / res;
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			shadowCoord.z += shadowBias;
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				float radius = shadowRadius * texelSize.x;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float dp = ( shadowCameraNear * ( shadowCameraFar - viewSpaceZ ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp -= shadowBias;
			#else
				float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp += shadowBias;
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			vec2 sample0 = vogelDiskSample( 0, 5, phi );
			vec2 sample1 = vogelDiskSample( 1, 5, phi );
			vec2 sample2 = vogelDiskSample( 2, 5, phi );
			vec2 sample3 = vogelDiskSample( 3, 5, phi );
			vec2 sample4 = vogelDiskSample( 4, 5, phi );
			shadow = (
				texture( shadowMap, vec4( bd3D + ( tangent * sample0.x + bitangent * sample0.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample1.x + bitangent * sample1.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample2.x + bitangent * sample2.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample3.x + bitangent * sample3.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample4.x + bitangent * sample4.y ) * texelSize, dp ) )
			) * 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},B={common:{diffuse:{value:new R(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new ft},alphaMap:{value:null},alphaMapTransform:{value:new ft},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new ft}},envmap:{envMap:{value:null},envMapRotation:{value:new ft},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new ft}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new ft}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new ft},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new ft},normalScale:{value:new kt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new ft},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new ft}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new ft}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new ft}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new R(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:null},probesMin:{value:new D},probesMax:{value:new D},probesResolution:{value:new D}},points:{diffuse:{value:new R(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new ft},alphaTest:{value:0},uvTransform:{value:new ft}},sprite:{diffuse:{value:new R(16777215)},opacity:{value:1},center:{value:new kt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new ft},alphaMap:{value:null},alphaMapTransform:{value:new ft},alphaTest:{value:0}}},It={basic:{uniforms:be([B.common,B.specularmap,B.envmap,B.aomap,B.lightmap,B.fog]),vertexShader:Ft.meshbasic_vert,fragmentShader:Ft.meshbasic_frag},lambert:{uniforms:be([B.common,B.specularmap,B.envmap,B.aomap,B.lightmap,B.emissivemap,B.bumpmap,B.normalmap,B.displacementmap,B.fog,B.lights,{emissive:{value:new R(0)},envMapIntensity:{value:1}}]),vertexShader:Ft.meshlambert_vert,fragmentShader:Ft.meshlambert_frag},phong:{uniforms:be([B.common,B.specularmap,B.envmap,B.aomap,B.lightmap,B.emissivemap,B.bumpmap,B.normalmap,B.displacementmap,B.fog,B.lights,{emissive:{value:new R(0)},specular:{value:new R(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Ft.meshphong_vert,fragmentShader:Ft.meshphong_frag},standard:{uniforms:be([B.common,B.envmap,B.aomap,B.lightmap,B.emissivemap,B.bumpmap,B.normalmap,B.displacementmap,B.roughnessmap,B.metalnessmap,B.fog,B.lights,{emissive:{value:new R(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Ft.meshphysical_vert,fragmentShader:Ft.meshphysical_frag},toon:{uniforms:be([B.common,B.aomap,B.lightmap,B.emissivemap,B.bumpmap,B.normalmap,B.displacementmap,B.gradientmap,B.fog,B.lights,{emissive:{value:new R(0)}}]),vertexShader:Ft.meshtoon_vert,fragmentShader:Ft.meshtoon_frag},matcap:{uniforms:be([B.common,B.bumpmap,B.normalmap,B.displacementmap,B.fog,{matcap:{value:null}}]),vertexShader:Ft.meshmatcap_vert,fragmentShader:Ft.meshmatcap_frag},points:{uniforms:be([B.points,B.fog]),vertexShader:Ft.points_vert,fragmentShader:Ft.points_frag},dashed:{uniforms:be([B.common,B.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Ft.linedashed_vert,fragmentShader:Ft.linedashed_frag},depth:{uniforms:be([B.common,B.displacementmap]),vertexShader:Ft.depth_vert,fragmentShader:Ft.depth_frag},normal:{uniforms:be([B.common,B.bumpmap,B.normalmap,B.displacementmap,{opacity:{value:1}}]),vertexShader:Ft.meshnormal_vert,fragmentShader:Ft.meshnormal_frag},sprite:{uniforms:be([B.sprite,B.fog]),vertexShader:Ft.sprite_vert,fragmentShader:Ft.sprite_frag},background:{uniforms:{uvTransform:{value:new ft},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Ft.background_vert,fragmentShader:Ft.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new ft}},vertexShader:Ft.backgroundCube_vert,fragmentShader:Ft.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Ft.cube_vert,fragmentShader:Ft.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Ft.equirect_vert,fragmentShader:Ft.equirect_frag},distance:{uniforms:be([B.common,B.displacementmap,{referencePosition:{value:new D},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Ft.distance_vert,fragmentShader:Ft.distance_frag},shadow:{uniforms:be([B.lights,B.fog,{color:{value:new R(0)},opacity:{value:1}}]),vertexShader:Ft.shadow_vert,fragmentShader:Ft.shadow_frag}};It.physical={uniforms:be([It.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new ft},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new ft},clearcoatNormalScale:{value:new kt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new ft},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new ft},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new ft},sheen:{value:0},sheenColor:{value:new R(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new ft},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new ft},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new ft},transmissionSamplerSize:{value:new kt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new ft},attenuationDistance:{value:0},attenuationColor:{value:new R(0)},specularColor:{value:new R(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new ft},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new ft},anisotropyVector:{value:new kt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new ft}}]),vertexShader:Ft.meshphysical_vert,fragmentShader:Ft.meshphysical_frag};var Lt={r:0,b:0,g:0},Rt=new Xe,zt=new ft;zt.set(-1,0,0,0,1,0,0,0,1);function Bt(e,t,n,r,i,a){let o=new R(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&(i.isCubeTexture||i.mapping===306)?(l===void 0&&(l=new Le(new I(1,1,1),new ze({name:`BackgroundCubeMaterial`,uniforms:ae(It.backgroundCube.uniforms),vertexShader:It.backgroundCube.vertexShader,fragmentShader:It.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(Rt.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isCubeTexture&&i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(zt),l.material.toneMapped=rt.getTransfer(i.colorSpace)!==yt,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new Le(new Dt(2,2),new ze({name:`BackgroundMaterial`,uniforms:ae(It.background.uniforms),vertexShader:It.background.vertexShader,fragmentShader:It.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=rt.getTransfer(i.colorSpace)!==yt,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(Lt,ke(e)),n.buffers.color.setClear(Lt.r,Lt.g,Lt.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function Vt(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.stride,p=s.offset;if(t.isInstancedInterleavedBuffer){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function Ht(e,t,n){let r;function i(e){r=e}function a(t,i){e.drawArrays(r,t,i),n.update(i,r,1)}function o(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))}function s(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}this.setMode=i,this.render=a,this.renderInstances=o,this.renderMultiDraw=s}function Ut(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(We(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.logarithmicDepthBuffer===!0,f=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`);n.reversedDepthBuffer===!0&&f===!1&&We(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:d,reversedDepthBuffer:f,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function Wt(e){let t=this,n=null,r=0,i=!1,a=!1,o=new bt,s=new ft,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var Gt=4,Kt=6,qt=20,Jt=256,Yt=new Je,Xt=new R,Zt=null,Qt=0,$t=0,en=!1,tn=new D,nn=new D,rn=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._sizeLods=[],this._lodMeshes=[],this._backgroundBox=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=tn}=i;Zt=this._renderer.getRenderTarget(),Qt=this._renderer.getActiveCubeFace(),$t=this._renderer.getActiveMipmapLevel(),en=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(a);let s=this._allocateTargets();return s.depthBuffer=!0,this._sceneToCubeUV(e,n,r,s,o),t>0&&this._blur(s,0,0,t),this._applyPMREM(s),this._cleanup(s),s}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=dn(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=un(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._backgroundBox!==null&&(this._backgroundBox.geometry.dispose(),this._backgroundBox.material.dispose())}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=2**this._lodMax}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodMeshes.length;e++)this._lodMeshes[e].geometry.dispose()}_cleanup(e){this._renderer.setRenderTarget(Zt,Qt,$t),this._renderer.xr.enabled=en,e.scissorTest=!1,sn(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),Zt=this._renderer.getRenderTarget(),Qt=this._renderer.getActiveCubeFace(),$t=this._renderer.getActiveMipmapLevel(),en=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:je,minFilter:je,generateMipmaps:!1,type:Ot,format:ee,colorSpace:N,depthBuffer:!1},r=on(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=on(e,t,n);let{_lodMax:r}=this;({lodMeshes:this._lodMeshes,sizeLods:this._sizeLods}=an(r)),this._blurMaterial=ln(r,e,t),this._ggxMaterial=cn(r,e,t)}return r}_compileMaterial(e){let t=new Le(new L,e);this._renderer.compile(t,Yt)}_sceneToCubeUV(e,t,n,r,i){let a=new Fe(90,1,t,n),o=[1,-1,1,1,1,1],s=[1,1,1,-1,-1,-1],c=this._renderer,l=c.autoClear,u=c.toneMapping;c.getClearColor(Xt),c.toneMapping=0,c.autoClear=!1,c.state.buffers.depth.getReversed()&&(c.setRenderTarget(r),c.clearDepth(),c.setRenderTarget(null)),this._backgroundBox===null&&(this._backgroundBox=new Le(new I,new st({name:`PMREM.Background`,side:1,depthWrite:!1,depthTest:!1})));let d=this._backgroundBox,f=d.material,p=!1,m=e.background;m?m.isColor&&(f.color.copy(m),e.background=null,p=!0):(f.color.copy(Xt),p=!0);for(let t=0;t<6;t++){let n=t%3;n===0?(a.up.set(0,o[t],0),a.position.set(i.x,i.y,i.z),a.lookAt(i.x+s[t],i.y,i.z)):n===1?(a.up.set(0,0,o[t]),a.position.set(i.x,i.y,i.z),a.lookAt(i.x,i.y+s[t],i.z)):(a.up.set(0,o[t],0),a.position.set(i.x,i.y,i.z),a.lookAt(i.x,i.y,i.z+s[t]));let l=this._cubeSize;sn(r,n*l,t>2?l:0,l,l),c.setRenderTarget(r),p&&c.render(d,a),c.render(e,a)}c.toneMapping=u,c.autoClear=l,e.background=m}_textureToCubeUV(e,t){let n=this._renderer,r=e.mapping===301||e.mapping===302;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=dn()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=un());let i=r?this._cubemapMaterial:this._equirectMaterial,a=this._lodMeshes[0];a.material=i;let o=i.uniforms;o.envMap.value=e;let s=this._cubeSize;sn(t,0,0,3*s,2*s),n.setRenderTarget(t),n.render(a,Yt)}_applyPMREM(e){let t=this._renderer,n=t.autoClear;t.autoClear=!1;let r=this._lodMeshes.length;for(let t=1;t<r;t++)this._applyGGXFilter(e,t-1,t);t.autoClear=n}_applyGGXFilter(e,t,n){let r=this._renderer,i=this._pingPongRenderTarget,a=this._ggxMaterial,o=this._lodMeshes[n];o.material=a;let s=a.uniforms,c=n/(this._lodMeshes.length-1),l=t/(this._lodMeshes.length-1),u=Math.sqrt(c*c-l*l)*(c*1.25),{_lodMax:d}=this,f=this._sizeLods[n],p=3*f*(n>d-Gt?n-d+Gt:0),m=4*(this._cubeSize-f);s.envMap.value=e.texture,s.roughness.value=u,s.mipInt.value=d-t,sn(i,p,m,3*f,2*f),r.setRenderTarget(i),r.render(o,Yt),s.envMap.value=i.texture,s.roughness.value=0,s.mipInt.value=d-n,sn(e,p,m,3*f,2*f),r.setRenderTarget(e),r.render(o,Yt)}_blur(e,t,n,r){let i=this._pingPongRenderTarget,a=Math.min(r,Math.PI)/Math.SQRT2;this._blurPass(e,i,t,n,a),this._blurPass(i,e,n,n,a)}_blurPass(e,t,n,r,i){let a=this._renderer,o=this._blurMaterial,s=this._lodMeshes[r];s.material=o;let c=o.uniforms;c.envMap.value=e.texture,c.sigma.value=i,c.mipInt.value=this._lodMax-n;let l=this._sizeLods[r];sn(t,3*l*(r>this._lodMax-Gt?r-this._lodMax+Gt:0),4*(this._cubeSize-l),3*l,2*l),a.setRenderTarget(t),a.render(s,Yt)}};function an(e){let t=[],n=[],r=e,i=e-Gt+1+Kt;for(let e=0;e<i;e++){let e=2**r;t.push(e);let i=1/(e-2),a=-i,o=1+i,s=[a,a,o,a,o,o,a,a,o,o,a,o],c=new Float32Array(108),l=new Float32Array(108);for(let e=0;e<6;e++){let t=e%3*2/3-1,n=e>2?0:-1,r=[t,n,0,t+2/3,n,0,t+2/3,n+1,0,t,n,0,t+2/3,n+1,0,t,n+1,0];c.set(r,18*e);for(let t=0;t<6;t++){let n=s[t*2]*2-1,r=s[t*2+1]*2-1;e===0?nn.set(1,r,n):e===1?nn.set(-n,1,-r):e===2?nn.set(-n,r,1):e===3?nn.set(-1,r,-n):e===4?nn.set(-n,-1,r):nn.set(n,r,-1),nn.toArray(l,(e*6+t)*3)}}let u=new L;u.setAttribute(`position`,new M(c,3)),u.setAttribute(`outputDirection`,new M(l,3)),n.push(new Le(u,null)),r>Gt&&r--}return{lodMeshes:n,sizeLods:t}}function on(e,t,n){let r=new Te(e,t,n);return r.texture.mapping=306,r.texture.name=`PMREM.cubeUv`,r.scissorTest=!0,r}function sn(e,t,n,r,i){e.viewport.set(t,n,r,i),e.scissor.set(t,n,r,i)}function cn(e,t,n){return new ze({name:`PMREMGGXConvolution`,defines:{GGX_SAMPLES:Jt,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},roughness:{value:0},mipInt:{value:0}},vertexShader:fn(),fragmentShader:`

			precision highp float;
			precision highp int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform float roughness;
			uniform float mipInt;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			#define PI 3.14159265359

			// Van der Corput radical inverse
			float radicalInverse_VdC(uint bits) {
				bits = (bits << 16u) | (bits >> 16u);
				bits = ((bits & 0x55555555u) << 1u) | ((bits & 0xAAAAAAAAu) >> 1u);
				bits = ((bits & 0x33333333u) << 2u) | ((bits & 0xCCCCCCCCu) >> 2u);
				bits = ((bits & 0x0F0F0F0Fu) << 4u) | ((bits & 0xF0F0F0F0u) >> 4u);
				bits = ((bits & 0x00FF00FFu) << 8u) | ((bits & 0xFF00FF00u) >> 8u);
				return float(bits) * 2.3283064365386963e-10; // / 0x100000000
			}

			// Hammersley sequence
			vec2 hammersley(uint i, uint N) {
				return vec2(float(i) / float(N), radicalInverse_VdC(i));
			}

			// GGX VNDF importance sampling (Eric Heitz 2018)
			// "Sampling the GGX Distribution of Visible Normals"
			// https://jcgt.org/published/0007/04/01/
			vec3 importanceSampleGGX_VNDF(vec2 Xi, vec3 V, float roughness) {
				float alpha = roughness * roughness;

				// Section 4.1: Orthonormal basis
				vec3 T1 = vec3(1.0, 0.0, 0.0);
				vec3 T2 = cross(V, T1);

				// Section 4.2: Parameterization of projected area
				float r = sqrt(Xi.x);
				float phi = 2.0 * PI * Xi.y;
				float t1 = r * cos(phi);
				float t2 = r * sin(phi);
				float s = 0.5 * (1.0 + V.z);
				t2 = (1.0 - s) * sqrt(1.0 - t1 * t1) + s * t2;

				// Section 4.3: Reprojection onto hemisphere
				vec3 Nh = t1 * T1 + t2 * T2 + sqrt(max(0.0, 1.0 - t1 * t1 - t2 * t2)) * V;

				// Section 3.4: Transform back to ellipsoid configuration
				return normalize(vec3(alpha * Nh.x, alpha * Nh.y, max(0.0, Nh.z)));
			}

			void main() {
				vec3 N = normalize(vOutputDirection);
				vec3 V = N; // Assume view direction equals normal for pre-filtering

				vec3 prefilteredColor = vec3(0.0);
				float totalWeight = 0.0;

				// For very low roughness, just sample the environment directly
				if (roughness < 0.001) {
					gl_FragColor = vec4(bilinearCubeUV(envMap, N, mipInt), 1.0);
					return;
				}

				// Tangent space basis for VNDF sampling
				vec3 up = abs(N.z) < 0.999 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
				vec3 tangent = normalize(cross(up, N));
				vec3 bitangent = cross(N, tangent);

				for(uint i = 0u; i < uint(GGX_SAMPLES); i++) {
					vec2 Xi = hammersley(i, uint(GGX_SAMPLES));

					// For PMREM, V = N, so in tangent space V is always (0, 0, 1)
					vec3 H_tangent = importanceSampleGGX_VNDF(Xi, vec3(0.0, 0.0, 1.0), roughness);

					// Transform H back to world space
					vec3 H = normalize(tangent * H_tangent.x + bitangent * H_tangent.y + N * H_tangent.z);
					vec3 L = normalize(2.0 * dot(V, H) * H - V);

					float NdotL = max(dot(N, L), 0.0);

					if(NdotL > 0.0) {
						// Sample environment at fixed mip level
						// VNDF importance sampling handles the distribution filtering
						vec3 sampleColor = bilinearCubeUV(envMap, L, mipInt);

						// Weight by NdotL for the split-sum approximation
						// VNDF PDF naturally accounts for the visible microfacet distribution
						prefilteredColor += sampleColor * NdotL;
						totalWeight += NdotL;
					}
				}

				if (totalWeight > 0.0) {
					prefilteredColor = prefilteredColor / totalWeight;
				}

				gl_FragColor = vec4(prefilteredColor, 1.0);
			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function ln(e,t,n){return new ze({name:`SphericalGaussianBlur`,defines:{SAMPLES:qt,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},sigma:{value:0},mipInt:{value:0}},vertexShader:fn(),fragmentShader:`

			precision highp float;
			precision highp int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform float sigma;
			uniform float mipInt;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			#define PI 3.14159265359
			#define GOLDEN_ANGLE 2.39996322973

			void main() {

				if ( sigma == 0.0 ) {

					gl_FragColor = vec4( bilinearCubeUV( envMap, vOutputDirection, mipInt ), 1.0 );
					return;

				}

				vec3 outputDirection = normalize( vOutputDirection );

				vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, outputDirection ) );
				vec3 bitangent = cross( outputDirection, tangent );

				// Truncate the kernel at three standard deviations or at the antipode.
				float thetaMax = min( 3.0 * sigma, PI );
				float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

				vec3 accumColor = vec3( 0.0 );
				float accumWeight = 0.0;

				for ( int i = 0; i < SAMPLES; i ++ ) {

					// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
					float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
					float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
					float phi = float( i ) * GOLDEN_ANGLE;

					vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
					vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

					// Correct the planar sample density to solid angle.
					float weight = sin( theta ) / theta;

					accumColor += weight * bilinearCubeUV( envMap, sampleDirection, mipInt );
					accumWeight += weight;

				}

				gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function un(){return new ze({name:`EquirectangularToCubeUV`,uniforms:{envMap:{value:null}},vertexShader:fn(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function dn(){return new ze({name:`CubemapToCubeUV`,uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:fn(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function fn(){return`

		precision mediump float;
		precision mediump int;

		attribute vec3 outputDirection;

		varying vec3 vOutputDirection;

		void main() {

			vOutputDirection = outputDirection;
			gl_Position = vec4( position, 1.0 );

		}
	`}var pn=class extends Te{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new vt(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new I(5,5,5),i=new ze({name:`CubemapFromEquirect`,uniforms:ae(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new Le(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=je),new qe(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}};function mn(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n)){let e=t.get(n).texture;return s(e,n.mapping)}{let r=n.image;if(r&&r.height>0){let i=new pn(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new rn(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new rn(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function hn(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&ht(`WebGLRenderer: `+e+` extension not supported.`),t}}}function gn(e,t,n,r){let i={},a=new WeakMap;function o(e){let s=e.target;s.index!==null&&t.remove(s.index);for(let e in s.attributes)t.remove(s.attributes[e]);s.removeEventListener(`dispose`,o),delete i[s.id];let c=a.get(s);c&&(t.remove(c),a.delete(s)),r.releaseStatesOfGeometry(s),s.isInstancedBufferGeometry===!0&&delete s._maxInstanceCount,n.memory.geometries--}function s(e,t){return i[t.id]===!0||(t.addEventListener(`dispose`,o),i[t.id]=!0,n.memory.geometries++),t}function c(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function l(e){let n=[],r=e.index,i=e.attributes.position,o=0;if(i===void 0)return;if(r!==null){let e=r.array;o=r.version;for(let t=0,r=e.length;t<r;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];n.push(r,i,i,a,a,r)}}else{let e=i.array;o=i.version;for(let t=0,r=e.length/3-1;t<r;t+=3){let e=t+0,r=t+1,i=t+2;n.push(e,r,r,i,i,e)}}let s=new(i.count>=65535?et:ge)(n,1);s.version=o;let c=a.get(e);c&&t.remove(c),a.set(e,s)}function u(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)}return{get:s,update:c,getWireframeAttribute:u}}function _n(e,t,n){let r;function i(e){r=e}let a,o;function s(e){a=e.type,o=e.bytesPerElement}function c(t,i){e.drawElements(r,i,a,t*o),n.update(i,r,1)}function l(t,i,s){s!==0&&(e.drawElementsInstanced(r,i,a,t*o,s),n.update(i,r,s))}function u(e,i,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,i,0,a,e,0,o);let s=0;for(let e=0;e<o;e++)s+=i[e];n.update(s,r,1)}this.setMode=i,this.setIndex=s,this.render=c,this.renderInstances=l,this.renderMultiDraw=u}function vn(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:ue(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function yn(e,t,n){let r=new WeakMap,i=new De;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new Ct(h,p,m,u);g.type=re,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new kt(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function bn(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var xn={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function Sn(e,t,n,r,i,a){let o=new Te(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=new L;l.setAttribute(`position`,new ve([-1,3,0,-1,-1,0,3,-1,0],3)),l.setAttribute(`uv`,new ve([0,2,0,0,2,0],2));let u=new ot({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),d=new Le(l,u),f=new Je(-1,1,1,-1,0,1),p=null,m=null,h=!1,g,_=null,v=[],y=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<v.length;n++){let r=v[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){v=e,y=v.length>0&&v[0].isRenderPass===!0;let t=o.width,n=o.height;v.length>0&&s===null&&(s=new Te(t,n,{type:Ot,depthBuffer:!1,stencilBuffer:!1}),c=new Te(t,n,{type:Ot,depthBuffer:!1,stencilBuffer:!1}));for(let e=0;e<v.length;e++){let r=v[e];r.setSize&&r.setSize(t,n)}},this.begin=function(e,t){if(h||e.toneMapping===0&&v.length===0)return!1;if(_=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return y===!1&&e.setRenderTarget(o),g=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return y},this.end=function(e,t){e.toneMapping=g,h=!0;let n=o,r=s;for(let i=0;i<v.length;i++){let a=v[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(p!==e.outputColorSpace||m!==e.toneMapping){p=e.outputColorSpace,m=e.toneMapping,u.defines={},rt.getTransfer(p)===`srgb`&&(u.defines.SRGB_TRANSFER=``);let t=xn[m];t&&(u.defines[t]=``),u.needsUpdate=!0}u.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(_),e.render(d,f),_=null,h=!1},this.isCompositing=function(){return h},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),l.dispose(),u.dispose()}}var Cn=new ne,wn=new te(1,1),Tn=new Ct,En=new Re,Dn=new vt,On=[],kn=[],An=new Float32Array(16),jn=new Float32Array(9),Mn=new Float32Array(4);function Nn(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=On[i];if(a===void 0&&(a=new Float32Array(i),On[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function Pn(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function Fn(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function In(e,t){let n=kn[t];n===void 0&&(n=new Int32Array(t),kn[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function Ln(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function Rn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Pn(n,t))return;e.uniform2fv(this.addr,t),Fn(n,t)}}function zn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(Pn(n,t))return;e.uniform3fv(this.addr,t),Fn(n,t)}}function Bn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Pn(n,t))return;e.uniform4fv(this.addr,t),Fn(n,t)}}function Vn(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Pn(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),Fn(n,t)}else{if(Pn(n,r))return;Mn.set(r),e.uniformMatrix2fv(this.addr,!1,Mn),Fn(n,r)}}function Hn(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Pn(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),Fn(n,t)}else{if(Pn(n,r))return;jn.set(r),e.uniformMatrix3fv(this.addr,!1,jn),Fn(n,r)}}function Un(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(Pn(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),Fn(n,t)}else{if(Pn(n,r))return;An.set(r),e.uniformMatrix4fv(this.addr,!1,An),Fn(n,r)}}function Wn(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function Gn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Pn(n,t))return;e.uniform2iv(this.addr,t),Fn(n,t)}}function Kn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Pn(n,t))return;e.uniform3iv(this.addr,t),Fn(n,t)}}function qn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Pn(n,t))return;e.uniform4iv(this.addr,t),Fn(n,t)}}function Jn(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function Yn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(Pn(n,t))return;e.uniform2uiv(this.addr,t),Fn(n,t)}}function Xn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(Pn(n,t))return;e.uniform3uiv(this.addr,t),Fn(n,t)}}function Zn(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(Pn(n,t))return;e.uniform4uiv(this.addr,t),Fn(n,t)}}function Qn(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;this.type===e.SAMPLER_2D_SHADOW?(wn.compareFunction=n.isReversedDepthBuffer()?518:515,a=wn):a=Cn,n.setTexture2D(t||a,i)}function $n(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||En,i)}function er(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTextureCube(t||Dn,i)}function tr(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||Tn,i)}function nr(e){switch(e){case 5126:return Ln;case 35664:return Rn;case 35665:return zn;case 35666:return Bn;case 35674:return Vn;case 35675:return Hn;case 35676:return Un;case 5124:case 35670:return Wn;case 35667:case 35671:return Gn;case 35668:case 35672:return Kn;case 35669:case 35673:return qn;case 5125:return Jn;case 36294:return Yn;case 36295:return Xn;case 36296:return Zn;case 35678:case 36198:case 36298:case 36306:case 35682:return Qn;case 35679:case 36299:case 36307:return $n;case 35680:case 36300:case 36308:case 36293:return er;case 36289:case 36303:case 36311:case 36292:return tr}}function rr(e,t){e.uniform1fv(this.addr,t)}function ir(e,t){let n=Nn(t,this.size,2);e.uniform2fv(this.addr,n)}function ar(e,t){let n=Nn(t,this.size,3);e.uniform3fv(this.addr,n)}function or(e,t){let n=Nn(t,this.size,4);e.uniform4fv(this.addr,n)}function sr(e,t){let n=Nn(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function cr(e,t){let n=Nn(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function lr(e,t){let n=Nn(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function ur(e,t){e.uniform1iv(this.addr,t)}function dr(e,t){e.uniform2iv(this.addr,t)}function fr(e,t){e.uniform3iv(this.addr,t)}function pr(e,t){e.uniform4iv(this.addr,t)}function mr(e,t){e.uniform1uiv(this.addr,t)}function hr(e,t){e.uniform2uiv(this.addr,t)}function gr(e,t){e.uniform3uiv(this.addr,t)}function _r(e,t){e.uniform4uiv(this.addr,t)}function vr(e,t,n){let r=this.cache,i=t.length,a=In(n,i);Pn(r,a)||(e.uniform1iv(this.addr,a),Fn(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?wn:Cn;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function yr(e,t,n){let r=this.cache,i=t.length,a=In(n,i);Pn(r,a)||(e.uniform1iv(this.addr,a),Fn(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||En,a[e])}function br(e,t,n){let r=this.cache,i=t.length,a=In(n,i);Pn(r,a)||(e.uniform1iv(this.addr,a),Fn(r,a));for(let e=0;e!==i;++e)n.setTextureCube(t[e]||Dn,a[e])}function xr(e,t,n){let r=this.cache,i=t.length,a=In(n,i);Pn(r,a)||(e.uniform1iv(this.addr,a),Fn(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||Tn,a[e])}function Sr(e){switch(e){case 5126:return rr;case 35664:return ir;case 35665:return ar;case 35666:return or;case 35674:return sr;case 35675:return cr;case 35676:return lr;case 5124:case 35670:return ur;case 35667:case 35671:return dr;case 35668:case 35672:return fr;case 35669:case 35673:return pr;case 5125:return mr;case 36294:return hr;case 36295:return gr;case 36296:return _r;case 35678:case 36198:case 36298:case 36306:case 35682:return vr;case 35679:case 36299:case 36307:return yr;case 35680:case 36300:case 36308:case 36293:return br;case 36289:case 36303:case 36311:case 36292:return xr}}var Cr=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=nr(t.type)}},wr=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Sr(t.type)}},Tr=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},Er=/(\w+)(\])?(\[|\.)?/g;function Dr(e,t){e.seq.push(t),e.map[t.id]=t}function Or(e,t,n){let r=e.name,i=r.length;for(Er.lastIndex=0;;){let a=Er.exec(r),o=Er.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){Dr(n,l===void 0?new Cr(s,e,t):new wr(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new Tr(s),Dr(n,e)),n=e}}}var kr=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);Or(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function Ar(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var jr=37297,Mr=0;function Nr(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var Pr=new ft;function Fr(e){rt._getMatrix(Pr,rt.workingColorSpace,e);let t=`mat3( ${Pr.elements.map(e=>e.toFixed(4))} )`;switch(rt.getTransfer(e)){case gt:return[t,`LinearTransferOETF`];case yt:return[t,`sRGBTransferOETF`];default:return We(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function Ir(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+Nr(e.getShaderSource(t),r)}return i}function Lr(e,t){let n=Fr(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( value.rgb * ${n[0]}, value.a ) );`,`}`].join(`
`)}var Rr={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function zr(e,t){let n=Rr[t];return n===void 0?(We(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var Br=new D;function Vr(){return rt.getLuminanceCoefficients(Br),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${Br.x.toFixed(4)}, ${Br.y.toFixed(4)}, ${Br.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function Hr(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(Gr).join(`
`)}function Ur(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function Wr(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function Gr(e){return e!==``}function Kr(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function qr(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Jr=/^[ \t]*#include +<([\w\d./]+)>/gm;function Yr(e){return e.replace(Jr,Zr)}var Xr=new Map;function Zr(e,t){let n=Ft[t];if(n===void 0){let e=Xr.get(t);if(e!==void 0)n=Ft[e],We(`WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.`,t,e);else throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`)}return Yr(n)}var Qr=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function $r(e){return e.replace(Qr,ei)}function ei(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function ti(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var ni={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function ri(e){return ni[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var ii={301:`ENVMAP_TYPE_CUBE`,302:`ENVMAP_TYPE_CUBE`,306:`ENVMAP_TYPE_CUBE_UV`};function ai(e){return e.envMap===!1?`ENVMAP_TYPE_CUBE`:ii[e.envMapMode]||`ENVMAP_TYPE_CUBE`}var oi={302:`ENVMAP_MODE_REFRACTION`};function si(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:oi[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var ci={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function li(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:ci[e.combine]||`ENVMAP_BLENDING_NONE`}function ui(e){let t=e.envMapCubeUVHeight;if(t===null)return null;let n=Math.log2(t)-2,r=1/t;return{texelWidth:1/(3*Math.max(2**n,112)),texelHeight:r,maxMip:n}}function di(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=ri(n),l=ai(n),u=si(n),d=li(n),f=ui(n),p=Hr(n),m=Ur(a),h=i.createProgram(),g,_,v=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(Gr).join(`
`),g.length>0&&(g+=`
`),_=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(Gr).join(`
`),_.length>0&&(_+=`
`)):(g=[ti(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(Gr).join(`
`),_=[ti(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,f?`#define CUBEUV_TEXEL_WIDTH `+f.texelWidth:``,f?`#define CUBEUV_TEXEL_HEIGHT `+f.texelHeight:``,f?`#define CUBEUV_MAX_MIP `+f.maxMip+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.numLightProbeGrids>0?`#define USE_LIGHT_PROBES_GRID`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:Ft.tonemapping_pars_fragment,n.toneMapping===0?``:zr(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,Ft.colorspace_pars_fragment,Lr(`linearToOutputTexel`,n.outputColorSpace),Vr(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(Gr).join(`
`)),o=Yr(o),o=Kr(o,n),o=qr(o,n),s=Yr(s),s=Kr(s,n),s=qr(s,n),o=$r(o),s=$r(s),n.isRawShaderMaterial!==!0&&(v=`#version 300 es
`,g=[p,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+g,_=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+_);let y=v+g+o,b=v+_+s,x=Ar(i,i.VERTEX_SHADER,y),S=Ar(i,i.FRAGMENT_SHADER,b);i.attachShader(h,x),i.attachShader(h,S),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(h,0,`position`):i.bindAttribLocation(h,0,n.index0AttributeName),i.linkProgram(h);function C(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(h)||``,r=i.getShaderInfoLog(x)||``,a=i.getShaderInfoLog(S)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(h,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,h,x,S);else{let e=Ir(i,x,`vertex`),n=Ir(i,S,`fragment`);ue(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(h,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):We(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:g},fragmentShader:{log:c,prefix:_}})}i.deleteShader(x),i.deleteShader(S),w=new kr(i,h),T=Wr(i,h)}let w;this.getUniforms=function(){return w===void 0&&C(this),w};let T;this.getAttributes=function(){return T===void 0&&C(this),T};let E=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return E===!1&&(E=i.getProgramParameter(h,jr)),E},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(h),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=Mr++,this.cacheKey=t,this.usedTimes=1,this.program=h,this.vertexShader=x,this.fragmentShader=S,this}var fi=0,pi=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new mi(e),t.set(e,n)),n}},mi=class{constructor(e){this.id=fi++,this.code=e,this.usedTimes=0}};function hi(e){return e===1030||e===37490||e===36285}function gi(e,t,n,r,i,a){let o=new le,s=new pi,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f=r.precision,p={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function m(e){return c.add(e),e===0?`uv`:`uv${e}`}function h(i,o,l,u,h,g){let _=u.fog,v=h.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=x&&x.mapping===306?x.image.height:null,C=p[i.type];i.precision!==null&&(f=r.getMaxPrecision(i.precision),f!==i.precision&&We(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,f,`instead.`));let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0;v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3);let D,O,k,A;if(C){let e=It[C];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let ee=e.getRenderTarget(),te=e.state.buffers.depth.getReversed(),ne=h.isInstancedMesh===!0,re=h.isBatchedMesh===!0,ie=!!i.map,ae=!!i.matcap,oe=!!x,se=!!i.aoMap,ce=!!i.lightMap,le=!!i.bumpMap&&i.wireframe===!1,ue=!!i.normalMap,de=!!i.displacementMap,fe=!!i.emissiveMap,pe=!!i.metalnessMap,me=!!i.roughnessMap,he=i.anisotropy>0,ge=i.clearcoat>0,_e=i.dispersion>0,ve=i.retroreflectivity>0,ye=i.iridescence>0,be=i.sheen>0,xe=i.transmission>0,Se=he&&!!i.anisotropyMap,Ce=ge&&!!i.clearcoatMap,j=ge&&!!i.clearcoatNormalMap,we=ge&&!!i.clearcoatRoughnessMap,Te=ye&&!!i.iridescenceMap,Ee=ye&&!!i.iridescenceThicknessMap,De=be&&!!i.sheenColorMap,Oe=be&&!!i.sheenRoughnessMap,ke=!!i.specularMap,Ae=!!i.specularColorMap,je=!!i.specularIntensityMap,Me=xe&&!!i.transmissionMap,Ne=xe&&!!i.thicknessMap,Pe=!!i.gradientMap,Fe=!!i.alphaMap,M=i.alphaTest>0,Ie=!!i.alphaHash,Le=!!i.extensions,Re=0;i.toneMapped&&(ee===null||ee.isXRRenderTarget===!0)&&(Re=e.toneMapping);let ze={shaderID:C,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:f,batching:re,batchingColor:re&&h._colorsTexture!==null,instancing:ne,instancingColor:ne&&h.instanceColor!==null,instancingMorph:ne&&h.morphTexture!==null,outputColorSpace:ee===null?e.outputColorSpace:ee.isXRRenderTarget===!0?ee.texture.colorSpace:rt.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:ie,matcap:ae,envMap:oe,envMapMode:oe&&x.mapping,envMapCubeUVHeight:S,aoMap:se,lightMap:ce,bumpMap:le,normalMap:ue,displacementMap:de,emissiveMap:fe,normalMapObjectSpace:ue&&i.normalMapType===1,normalMapTangentSpace:ue&&i.normalMapType===0,packedNormalMap:ue&&i.normalMapType===0&&hi(i.normalMap.format),metalnessMap:pe,roughnessMap:me,anisotropy:he,anisotropyMap:Se,clearcoat:ge,clearcoatMap:Ce,clearcoatNormalMap:j,clearcoatRoughnessMap:we,dispersion:_e,retroreflection:ve,iridescence:ye,iridescenceMap:Te,iridescenceThicknessMap:Ee,sheen:be,sheenColorMap:De,sheenRoughnessMap:Oe,specularMap:ke,specularColorMap:Ae,specularIntensityMap:je,transmission:xe,transmissionMap:Me,thicknessMap:Ne,gradientMap:Pe,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:Fe,alphaTest:M,alphaHash:Ie,combine:i.combine,mapUv:ie&&m(i.map.channel),aoMapUv:se&&m(i.aoMap.channel),lightMapUv:ce&&m(i.lightMap.channel),bumpMapUv:le&&m(i.bumpMap.channel),normalMapUv:ue&&m(i.normalMap.channel),displacementMapUv:de&&m(i.displacementMap.channel),emissiveMapUv:fe&&m(i.emissiveMap.channel),metalnessMapUv:pe&&m(i.metalnessMap.channel),roughnessMapUv:me&&m(i.roughnessMap.channel),anisotropyMapUv:Se&&m(i.anisotropyMap.channel),clearcoatMapUv:Ce&&m(i.clearcoatMap.channel),clearcoatNormalMapUv:j&&m(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:we&&m(i.clearcoatRoughnessMap.channel),iridescenceMapUv:Te&&m(i.iridescenceMap.channel),iridescenceThicknessMapUv:Ee&&m(i.iridescenceThicknessMap.channel),sheenColorMapUv:De&&m(i.sheenColorMap.channel),sheenRoughnessMapUv:Oe&&m(i.sheenRoughnessMap.channel),specularMapUv:ke&&m(i.specularMap.channel),specularColorMapUv:Ae&&m(i.specularColorMap.channel),specularIntensityMapUv:je&&m(i.specularIntensityMap.channel),transmissionMapUv:Me&&m(i.transmissionMap.channel),thicknessMapUv:Ne&&m(i.thicknessMap.channel),alphaMapUv:Fe&&m(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(ue||he),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:h.isPoints===!0&&!!v.attributes.uv&&(ie||Fe),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&ue===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:te,skinning:h.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:g.length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:Re,decodeVideoTexture:ie&&i.map.isVideoTexture===!0&&rt.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:fe&&i.emissiveMap.isVideoTexture===!0&&rt.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:Le&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(Le&&i.extensions.multiDraw===!0||re)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return ze.vertexUv1s=c.has(1),ze.vertexUv2s=c.has(2),ze.vertexUv3s=c.has(3),c.clear(),ze}function g(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(_(n,t),v(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function _(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapCubeUVHeight),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.morphAttributeCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function v(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function y(e){let t=p[e.type],n;if(t){let e=It[t];n=T.clone(e.uniforms)}else n=e.uniforms;return n}function b(t,n){let r=u.get(n);return r===void 0?(r=new di(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function x(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function S(e){s.remove(e)}function C(){s.dispose()}return{getParameters:h,getProgramCacheKey:g,getUniforms:y,acquireProgram:b,releaseProgram:x,releaseShaderCache:S,programs:l,dispose:C}}function _i(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function vi(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function yi(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function bi(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||vi),r.length>1&&r.sort(t||yi),i.length>1&&i.sort(t||yi)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function xi(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new bi,e.set(t,[i])):n>=r.length?(i=new bi,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function Si(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new D,color:new R};break;case`SpotLight`:n={position:new D,direction:new D,color:new R,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new D,color:new R,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new D,skyColor:new R,groundColor:new R};break;case`RectAreaLight`:n={color:new R,position:new D,halfWidth:new D,halfHeight:new D}}return e[t.id]=n,n}}}function Ci(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new kt};break;case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new kt};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new kt,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var wi=0;function Ti(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function Ei(e){let t=new Si,n=Ci(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new D);let i=new D,a=new Xe,o=new Xe;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(Ti);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=B.LTC_FLOAT_1,r.rectAreaLTC2=B.LTC_FLOAT_2):(r.rectAreaLTC1=B.LTC_HALF_1,r.rectAreaLTC2=B.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=wi++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function Di(e){let t=new Ei(e),n=[],r=[],i=[];function a(e){d.camera=e,n.length=0,r.length=0,i.length=0}function o(e){n.push(e)}function s(e){r.push(e)}function c(e){i.push(e)}function l(){t.setup(n)}function u(e){t.setupView(n,e)}let d={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:d,setupLights:l,setupLightsView:u,pushLight:o,pushShadow:s,pushLightProbeGrid:c}}function Oi(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new Di(e),t.set(n,[a])):r>=i.length?(a=new Di(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var ki=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Ai=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,ji=[new D(1,0,0),new D(-1,0,0),new D(0,1,0),new D(0,-1,0),new D(0,0,1),new D(0,0,-1)],Mi=[new D(0,-1,0),new D(0,-1,0),new D(0,0,1),new D(0,0,-1),new D(0,-1,0),new D(0,-1,0)],Ni=new Xe,Pi=new D,Fi=new D;function Ii(e,t,n){let r=new se,i=new kt,a=new kt,o=new De,s=new mt,c=new Ve,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new ze({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new kt},radius:{value:4}},vertexShader:ki,fragmentShader:Ai}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new L;m.setAttribute(`position`,new M(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new Le(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(We(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){We(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){We(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new Te(i.x,i.y,{format:Ye,type:Ot,minFilter:je,magFilter:je,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new te(i.x,i.y,re),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=xt,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=_t,d.map.depthTexture.magFilter=_t}else l.isPointLight?(d.map=new pn(i.x),d.map.depthTexture=new Ne(i.x,ie)):(d.map=new Te(i.x,i.y),d.map.depthTexture=new te(i.x,i.y,ie)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=xt,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=je,d.map.depthTexture.magFilter=je):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=_t,d.map.depthTexture.magFilter=_t);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let g=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);for(let t=0;t<g;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),Pi.setFromMatrixPosition(l.matrixWorld),e.position.copy(Pi),Fi.copy(e.position),Fi.add(ji[t]),e.up.copy(Mi[t]),e.lookAt(Fi),e.updateMatrixWorld(),n.makeTranslation(-Pi.x,-Pi.y,-Pi.z),Ni.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(Ni,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),b(n,s,i,l,this.type)}d.isPointLightShadow!==!0&&this.type===3&&v(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function v(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new Te(i.x,i.y,{format:Ye,type:Ot}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function y(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,x)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function b(n,i,a,o,s){if(n.visible===!1)return;if(n.layers.test(i.layers)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&s===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),c=n.material;if(Array.isArray(c)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=c[u.materialIndex];if(d&&d.visible){let t=y(n,d,o,s);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(c.visible){let t=y(n,c,o,s);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let c=n.children;for(let e=0,t=c.length;e<t;e++)b(c[e],i,a,o,s)}function x(e){e.target.removeEventListener(`dispose`,x);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function Li(e,t){function n(){let t=!1,n=new De,r=null,i=new De(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?me(e.DEPTH_TEST):he(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=He[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?me(e.STENCIL_TEST):he(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c=new WeakMap,l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new R(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,ee=null,te=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),ne=!1,re=0,ie=e.getParameter(e.VERSION);ie.indexOf(`WebGL`)===-1?ie.indexOf(`OpenGL ES`)!==-1&&(re=parseFloat(/^OpenGL ES (\d)/.exec(ie)[1]),ne=re>=2):(re=parseFloat(/^WebGL (\d)/.exec(ie)[1]),ne=re>=1);let ae=null,oe={},se=e.getParameter(e.SCISSOR_BOX),ce=e.getParameter(e.VIEWPORT),le=new De().fromArray(se),de=new De().fromArray(ce);function fe(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let pe={};pe[e.TEXTURE_2D]=fe(e.TEXTURE_2D,e.TEXTURE_2D,1),pe[e.TEXTURE_CUBE_MAP]=fe(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),pe[e.TEXTURE_2D_ARRAY]=fe(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),pe[e.TEXTURE_3D]=fe(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),me(e.DEPTH_TEST),o.setFunc(3),Ce(!1),j(1),me(e.CULL_FACE),xe(0);function me(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function he(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function ge(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function _e(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function ve(t){return h!==t&&(e.useProgram(t),h=t,!0)}let ye={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};ye[103]=e.MIN,ye[104]=e.MAX;let be={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function xe(t,n,r,i,a,o,s,c,l,u){if(t===0)g===!0&&(he(e.BLEND),g=!1);else if(g===!1&&(me(e.BLEND),g=!0),t!==5){if(t!==_||u!==E){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:ue(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:ue(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:ue(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:ue(`WebGLState: Invalid blending: `,t)}y=null,b=null,S=null,C=null,w.set(0,0,0),T=0,_=t,E=u}}else a=a||n,o=o||r,s=s||i,(n!==v||a!==x)&&(e.blendEquationSeparate(ye[n],ye[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(be[r],be[i],be[o],be[s]),y=r,b=i,S=o,C=s),(c.equals(w)===!1||l!==T)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),T=l),_=t,E=!1}function Se(t,n){t.side===2?he(e.CULL_FACE):me(e.CULL_FACE);let r=t.side===1;n&&(r=!r),Ce(r),t.blending===1&&t.transparent===!1?xe(0):xe(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),Te(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?me(e.SAMPLE_ALPHA_TO_COVERAGE):he(e.SAMPLE_ALPHA_TO_COVERAGE)}function Ce(t){D!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),D=t)}function j(t){t===0?he(e.CULL_FACE):(me(e.CULL_FACE),t!==O&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),O=t}function we(t){t!==k&&(ne&&e.lineWidth(t),k=t)}function Te(t,n,r){t?(me(e.POLYGON_OFFSET_FILL),(A!==n||ee!==r)&&(A=n,ee=r,o.getReversed()&&(n=-n),e.polygonOffset(n,r))):he(e.POLYGON_OFFSET_FILL)}function Ee(t){t?me(e.SCISSOR_TEST):he(e.SCISSOR_TEST)}function Oe(t){t===void 0&&(t=e.TEXTURE0+te-1),ae!==t&&(e.activeTexture(t),ae=t)}function ke(t,n,r){r===void 0&&(r=ae===null?e.TEXTURE0+te-1:ae);let i=oe[r];i===void 0&&(i={type:void 0,texture:void 0},oe[r]=i),(i.type!==t||i.texture!==n)&&(ae!==r&&(e.activeTexture(r),ae=r),e.bindTexture(t,n||pe[t]),i.type=t,i.texture=n)}function Ae(){let t=oe[ae];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function je(){try{e.compressedTexImage2D(...arguments)}catch(e){ue(`WebGLState:`,e)}}function Me(){try{e.compressedTexImage3D(...arguments)}catch(e){ue(`WebGLState:`,e)}}function Ne(){try{e.texSubImage2D(...arguments)}catch(e){ue(`WebGLState:`,e)}}function Pe(){try{e.texSubImage3D(...arguments)}catch(e){ue(`WebGLState:`,e)}}function Fe(){try{e.compressedTexSubImage2D(...arguments)}catch(e){ue(`WebGLState:`,e)}}function M(){try{e.compressedTexSubImage3D(...arguments)}catch(e){ue(`WebGLState:`,e)}}function Ie(){try{e.texStorage2D(...arguments)}catch(e){ue(`WebGLState:`,e)}}function Le(){try{e.texStorage3D(...arguments)}catch(e){ue(`WebGLState:`,e)}}function Re(){try{e.texImage2D(...arguments)}catch(e){ue(`WebGLState:`,e)}}function ze(){try{e.texImage3D(...arguments)}catch(e){ue(`WebGLState:`,e)}}function Be(t){return d[t]===void 0?e.getParameter(t):d[t]}function Ve(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function Ue(t){le.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),le.copy(t))}function We(t){de.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),de.copy(t))}function N(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),r.set(t,i))}function Ge(t,n){let r=l.get(n).get(t);c.get(n)!==r&&(e.uniformBlockBinding(n,r,t.__bindingPointIndex),c.set(n,r))}function Ke(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},ae=null,oe={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new R(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,ee=null,le.set(0,0,e.canvas.width,e.canvas.height),de.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:me,disable:he,bindFramebuffer:ge,drawBuffers:_e,useProgram:ve,setBlending:xe,setMaterial:Se,setFlipSided:Ce,setCullFace:j,setLineWidth:we,setPolygonOffset:Te,setScissorTest:Ee,activeTexture:Oe,bindTexture:ke,unbindTexture:Ae,compressedTexImage2D:je,compressedTexImage3D:Me,texImage2D:Re,texImage3D:ze,pixelStorei:Ve,getParameter:Be,updateUBOMapping:N,uniformBlockBinding:Ge,texStorage2D:Ie,texStorage3D:Le,texSubImage2D:Ne,texSubImage3D:Pe,compressedTexSubImage2D:Fe,compressedTexSubImage3D:M,scissor:Ue,viewport:We,reset:Ke}}function Ri(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new kt,u=new WeakMap,d=new Set,f,p=new WeakMap,m=!1;try{m=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function h(e,t){return m?new OffscreenCanvas(e,t):ut(`canvas`)}function g(e,t,n){let r=1,i=Fe(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=h(n,a));let o=t?h(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),We(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&We(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function _(e){return e.generateMipmaps}function v(t){e.generateMipmap(t)}function y(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function b(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];We(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&(c=t.get(`EXT_texture_norm16`),c||We(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?gt:rt.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function x(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,We(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function C(e,t){return _(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps!==void 0&&e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function w(e){let t=e.target;t.removeEventListener(`dispose`,w),E(t),t.isVideoTexture&&u.delete(t),t.isHTMLTexture&&d.delete(t)}function T(e){let t=e.target;t.removeEventListener(`dispose`,T),O(t)}function E(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&D(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}function D(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}function O(t){let n=r.get(t);if(t.depthTexture&&(t.depthTexture.dispose(),r.remove(t.depthTexture)),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let i=t.textures;for(let t=0,n=i.length;t<n;t++){let n=r.get(i[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(i[t])}r.remove(t)}let k=0;function A(){k=0}function ee(){return k}function te(e){k=e}function ne(){let e=k;return e>=i.maxTextures&&We(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),k+=1,e}function re(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function ie(t,i){let a=r.get(t);if(t.isVideoTexture&&Ne(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)We(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)We(`WebGLRenderer: Texture marked for update but image is incomplete`);else{ge(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function ae(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ge(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))}function oe(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?ge(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)}function se(t,i){let a=r.get(t);t.isCubeDepthTexture!==!0&&t.version>0&&a.__version!==t.version?_e(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let ce={[tt]:e.REPEAT,[Ge]:e.CLAMP_TO_EDGE,[nt]:e.MIRRORED_REPEAT},le={[_t]:e.NEAREST,[Ke]:e.NEAREST_MIPMAP_NEAREST,[Ue]:e.NEAREST_MIPMAP_LINEAR,[je]:e.LINEAR,[S]:e.LINEAR_MIPMAP_NEAREST,[ye]:e.LINEAR_MIPMAP_LINEAR},de={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function fe(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&We(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,ce[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,ce[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,ce[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,le[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,le[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,de[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function pe(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,w));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=re(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&D(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function me(e,t,n){return Math.floor(Math.floor(e/n)/t)}function he(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=me(n.start,r.width,4),c=me(t.start,r.width,4);n.start<=i+1&&a===c&&me(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function ge(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=pe(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=rt.getPrimaries(rt.workingColorSpace),r=o.colorSpace===``?null:rt.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=g(o.image,!1,i.maxTextureSize);t=Pe(o,t);let r=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=b(o.internalFormat,r,p,o.normalized,o.colorSpace,o.isVideoTexture);fe(c,o);let h,y=o.mipmaps,S=o.isVideoTexture!==!0,w=f.__version===void 0||l===!0,T=u.dataReady,E=C(o,t);if(o.isDepthTexture)m=x(o.format===Ce,o.type),w&&(S?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,null));else if(o.isDataTexture){if(y.length>0){S&&w&&n.texStorage2D(e.TEXTURE_2D,E,m,y[0].width,y[0].height);for(let t=0,i=y.length;t<i;t++)h=y[t],S?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data);o.generateMipmaps=!1}else S?(w&&n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height),T&&he(o,t,r,p)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,t.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){S&&w&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,y[0].width,y[0].height,t.depth);for(let i=0,a=y.length;i<a;i++)if(h=y[i],o.format!==1023){if(r!==null){if(S){if(T){if(o.layerUpdates.size>0){let t=Ae(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0)}else We(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else S?T&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,p,h.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{S&&w&&n.texStorage2D(e.TEXTURE_2D,E,m,y[0].width,y[0].height);for(let t=0,i=y.length;t<i;t++)h=y[t],o.format===1023?S?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data):r===null?We(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):S?T&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(S){if(w&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,t.width,t.height,t.depth),T){if(o.layerUpdates.size>0){let i=Ae(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,p,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,p,t.data)}else if(o.isData3DTexture)S?(w&&n.texStorage3D(e.TEXTURE_3D,E,m,t.width,t.height,t.depth),T&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isFramebufferTexture){if(w){if(S)n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<E;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,p,null),i>>=1,a>>=1}}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),d.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(y.length>0){if(S&&w){let t=Fe(y[0]);n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height)}for(let t=0,i=y.length;t<i;t++)h=y[t],S?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,p,h):n.texImage2D(e.TEXTURE_2D,t,m,r,p,h);o.generateMipmaps=!1}else if(S){if(w){let r=Fe(t);n.texStorage2D(e.TEXTURE_2D,E,m,r.width,r.height)}T&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,p,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,p,t);_(o)&&v(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function _e(t,o,s){if(o.image.length!==6)return;let c=pe(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=rt.getPrimaries(rt.workingColorSpace),r=o.colorSpace===``?null:rt.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=g(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=Pe(o,m[e]);let h=m[0],y=a.convert(o.format,o.colorSpace),x=a.convert(o.type),S=b(o.internalFormat,y,x,o.normalized,o.colorSpace),w=o.isVideoTexture!==!0,T=u.__version===void 0||c===!0,E=l.dataReady,D=C(o,h);fe(e.TEXTURE_CUBE_MAP,o);let O;if(f){w&&T&&n.texStorage2D(e.TEXTURE_CUBE_MAP,D,S,h.width,h.height);for(let t=0;t<6;t++){O=m[t].mipmaps;for(let r=0;r<O.length;r++){let i=O[r];o.format===1023?w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,y,x,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,S,i.width,i.height,0,y,x,i.data):y===null?We(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):w?E&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,y,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,S,i.width,i.height,0,i.data)}}}else{if(O=o.mipmaps,w&&T){O.length>0&&D++;let t=Fe(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,D,S,t.width,t.height)}for(let t=0;t<6;t++)if(p){w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,y,x,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,S,m[t].width,m[t].height,0,y,x,m[t].data);for(let r=0;r<O.length;r++){let i=O[r].image[t].image;w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,y,x,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,S,i.width,i.height,0,y,x,i.data)}}else{w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,y,x,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,S,y,x,m[t]);for(let r=0;r<O.length;r++){let i=O[r];w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,y,x,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,S,y,x,i.image[t])}}}_(o)&&v(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function ve(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=b(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),Me(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,ke(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function be(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=x(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;Me(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ke(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ke(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=b(o.internalFormat,c,l,o.normalized,o.colorSpace);Me(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ke(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ke(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function xe(t,i,o){let c=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let l=r.get(i.depthTexture);if(l.__renderTarget=i,l.__webglTexture&&i.depthTexture.image.width===i.width&&i.depthTexture.image.height===i.height||(i.depthTexture.image.width=i.width,i.depthTexture.image.height=i.height,i.depthTexture.needsUpdate=!0),c){if(l.__webglInit===void 0&&(l.__webglInit=!0,i.depthTexture.addEventListener(`dispose`,w)),l.__webglTexture===void 0){l.__webglTexture=e.createTexture(),n.bindTexture(e.TEXTURE_CUBE_MAP,l.__webglTexture),fe(e.TEXTURE_CUBE_MAP,i.depthTexture);let t=a.convert(i.depthTexture.format),r=a.convert(i.depthTexture.type),o;i.depthTexture.format===1026?o=e.DEPTH_COMPONENT24:i.depthTexture.format===1027&&(o=e.DEPTH24_STENCIL8);for(let n=0;n<6;n++)e.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0,o,i.width,i.height,0,t,r,null)}}else ie(i.depthTexture,0);let u=l.__webglTexture,d=ke(i),f=c?e.TEXTURE_CUBE_MAP_POSITIVE_X+o:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)Me(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)Me(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function Se(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)xe(i.__webglFramebuffer[e],t,e);else{let e=t.texture.mipmaps;e&&e.length>0?xe(i.__webglFramebuffer[0],t,0):xe(i.__webglFramebuffer,t,0)}}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),be(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else{let r=t.texture.mipmaps;if(r&&r.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),be(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}}n.bindFramebuffer(e.FRAMEBUFFER,null)}function j(t,n,i){let a=r.get(t);n!==void 0&&ve(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&Se(t)}function we(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,T);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps&&i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps&&i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&Me(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=b(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=ke(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),be(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),fe(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps&&i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)ve(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else ve(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);_(i)&&v(e.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),fe(c,a),ve(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),_(a)&&v(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),fe(r,i),i.mipmaps&&i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)ve(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else ve(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);_(i)&&v(r),n.unbindTexture()}t.depthBuffer&&Se(t)}function Te(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(_(a)){let t=y(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),v(t),n.unbindTexture()}}}let Ee=[],De=[];function Oe(t){if(t.samples>0){if(Me(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer);let f=t.texture.mipmaps;f&&f.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(Ee.length=0,De.length=0,Ee.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&(Ee.push(l),De.push(l),e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,De)),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,Ee))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}}function ke(e){return Math.min(i.maxSamples,e.samples)}function Me(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function Ne(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}function Pe(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(rt.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&We(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):ue(`WebGLTextures: Unsupported texture color space:`,n)),t}function Fe(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=ne,this.resetTextureUnits=A,this.getTextureUnits=ee,this.setTextureUnits=te,this.setTexture2D=ie,this.setTexture2DArray=ae,this.setTexture3D=oe,this.setTextureCube=se,this.rebindTextures=j,this.setupRenderTarget=we,this.updateRenderTargetMipmap=Te,this.updateMultisampleRenderTarget=Oe,this.setupDepthRenderbuffer=Se,this.setupFrameBufferTexture=ve,this.useMultisampledRTT=Me,this.isReversedDepthBuffer=function(){return n.buffers.depth.getReversed()}}function zi(e,t){function n(n,r=``){let i,a=rt.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var Bi=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Vi=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Hi=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new pe(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new ze({vertexShader:Bi,fragmentShader:Vi,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Le(new Dt(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Ui=class extends Ze{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new Hi,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],S=new kt,C=null,w=null,T=new Fe;T.viewport=new De;let E=new Fe;E.viewport=new De;let O=[T,E],A=new at,ne=null,re=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new Oe,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new Oe,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new Oe,b[e]=t),t.getHandSpace()};function ae(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function oe(){r.removeEventListener(`select`,ae),r.removeEventListener(`selectstart`,ae),r.removeEventListener(`selectend`,ae),r.removeEventListener(`squeeze`,ae),r.removeEventListener(`squeezestart`,ae),r.removeEventListener(`squeezeend`,ae),r.removeEventListener(`end`,oe),r.removeEventListener(`inputsourceschange`,se);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}ne=null,re=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,_e.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(S.width,S.height,!1),w!==null){let e=w.camera;e.fov=w.fov,e.zoom=w.zoom,e.updateProjectionMatrix(),w=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&We(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&We(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if(r=l,r!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,ae),r.addEventListener(`selectstart`,ae),r.addEventListener(`selectend`,ae),r.addEventListener(`squeeze`,ae),r.addEventListener(`squeezestart`,ae),r.addEventListener(`squeezeend`,ae),r.addEventListener(`end`,oe),r.addEventListener(`inputsourceschange`,se),_.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(S),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?Ce:xt,a=_.stencil?he:ie);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new Te(d.textureWidth,d.textureHeight,{format:ee,type:Qe,depthTexture:new te(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new Te(f.framebufferWidth,f.framebufferHeight,{format:ee,type:Qe,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),_e.setContext(r),_e.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function se(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}let ce=new D,le=new D;function ue(e,t,n){ce.setFromMatrixPosition(t.matrixWorld),le.setFromMatrixPosition(n.matrixWorld);let r=ce.distanceTo(le),i=t.projectionMatrix.elements,a=n.projectionMatrix.elements,o=i[14]/(i[10]-1),s=i[14]/(i[10]+1),c=(i[9]+1)/i[5],l=(i[9]-1)/i[5],u=(i[8]-1)/i[0],d=(a[8]+1)/a[0],f=o*u,p=o*d,m=r/(-u+d),h=m*-u;if(t.matrixWorld.decompose(e.position,e.quaternion,e.scale),e.translateX(h),e.translateZ(m),e.matrixWorld.compose(e.position,e.quaternion,e.scale),e.matrixWorldInverse.copy(e.matrixWorld).invert(),i[10]===-1)e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse);else{let t=o+m,n=s+m,i=f-h,a=p+(r-h),u=c*s/n*t,d=l*s/n*t;e.projectionMatrix.makePerspective(i,a,u,d,t,n),e.projectionMatrixInverse.copy(e.projectionMatrix).invert()}}function de(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),A.near=E.near=T.near=t,A.far=E.far=T.far=n,(ne!==A.near||re!==A.far)&&(r.updateRenderState({depthNear:A.near,depthFar:A.far}),ne=A.near,re=A.far),A.layers.mask=e.layers.mask|6,T.layers.mask=A.layers.mask&-5,E.layers.mask=A.layers.mask&-3;let i=e.parent,a=A.cameras;de(A,i);for(let e=0;e<a.length;e++)de(a[e],i);a.length===2?ue(A,T,E):A.projectionMatrix.copy(T.projectionMatrix),w===null&&e.isPerspectiveCamera&&(w={camera:e,fov:e.fov,zoom:e.zoom}),fe(e,A,i)};function fe(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=k*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return A},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(A)},this.getCameraTexture=function(e){return g[e]};let me=null;function ge(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==A.cameras.length&&(A.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=O[n];o===void 0&&(o=new Fe,o.layers.enable(n),o.viewport=new De,O[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(A.matrix.copy(o.matrix),A.matrix.decompose(A.position,A.quaternion,A.scale)),i===!0&&A.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new pe,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}me&&me(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}let _e=new Nt;_e.setAnimationLoop(ge),this.setAnimationLoop=function(e){me=e},this.dispose=function(){}}},Wi=new Xe,Gi=new ft;Gi.set(-1,0,0,0,1,0,0,0,1);function Ki(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,ke(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(Wi.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(Gi),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessRange[0],e.iridescenceThicknessMaximum.value=t.iridescenceThicknessRange[1],t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function qi(e,t,n,r){let i={},a={},o=[],s=e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS);function c(e,t){let n=t.program;r.uniformBlockBinding(e,n)}function l(e,n){let o=i[e.id];o===void 0&&(g(e),o=u(e),i[e.id]=o,e.addEventListener(`dispose`,v));let s=n.program;r.updateUBOMapping(e,s);let c=t.render.frame;a[e.id]!==c&&(f(e),a[e.id]=c)}function u(t){let n=d();t.__bindingPointIndex=n;let r=e.createBuffer(),i=t.__size,a=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,r),e.bufferData(e.UNIFORM_BUFFER,i,a),e.bindBuffer(e.UNIFORM_BUFFER,null),e.bindBufferBase(e.UNIFORM_BUFFER,n,r),r}function d(){for(let e=0;e<s;e++)if(o.indexOf(e)===-1)return o.push(e),e;return ue(`WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached.`),0}function f(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)p(t[n],e,n,a);else p(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function p(t,n,r,i){if(h(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=_(i);m(i,t.__data,e),typeof i!=`number`&&typeof i!=`boolean`&&!i.isMatrix3&&!ArrayBuffer.isView(i)&&(e+=a.storage/Float32Array.BYTES_PER_ELEMENT)}}else m(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function m(e,t,n){typeof e==`number`||typeof e==`boolean`?t[0]=e:e.isMatrix3?(t[0]=e.elements[0],t[1]=e.elements[1],t[2]=e.elements[2],t[3]=0,t[4]=e.elements[3],t[5]=e.elements[4],t[6]=e.elements[5],t[7]=0,t[8]=e.elements[6],t[9]=e.elements[7],t[10]=e.elements[8],t[11]=0):ArrayBuffer.isView(e)?t.set(new e.constructor(e.buffer,e.byteOffset,t.length)):e.toArray(t,n)}function h(e,t,n,r){let i=e.value,a=t+`_`+n;if(r[a]===void 0)return r[a]=typeof i==`number`||typeof i==`boolean`?i:ArrayBuffer.isView(i)?i.slice():i.clone(),!0;{let e=r[a];if(typeof i==`number`||typeof i==`boolean`){if(e!==i)return r[a]=i,!0}else if(ArrayBuffer.isView(i))return!0;else if(e.equals(i)===!1)return e.copy(i),!0}return!1}function g(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let e=0,t=r.length;e<t;e++){let t=r[e],i=Array.isArray(t.value)?t.value:[t.value];for(let e=0,r=i.length;e<r;e++){let r=i[e],a=_(r),o=n%16,s=o%a.boundary,c=o+s;n+=s,c!==0&&16-c<a.storage&&(n+=16-c),t.__data=new Float32Array(a.storage/Float32Array.BYTES_PER_ELEMENT),t.__offset=n,n+=a.storage}}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function _(e){let t={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(t.boundary=4,t.storage=4):e.isVector2?(t.boundary=8,t.storage=8):e.isVector3||e.isColor?(t.boundary=16,t.storage=12):e.isVector4?(t.boundary=16,t.storage=16):e.isMatrix3?(t.boundary=48,t.storage=48):e.isMatrix4?(t.boundary=64,t.storage=64):e.isTexture?We(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(t.boundary=16,t.storage=e.byteLength):We(`WebGLRenderer: Unsupported uniform value type.`,e),t}function v(t){let n=t.target;n.removeEventListener(`dispose`,v);let r=o.indexOf(n.__bindingPointIndex);o.splice(r,1),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function y(){for(let t in i)e.deleteBuffer(i[t]);o=[],i={},a={}}return{bind:c,update:l,dispose:y}}var Ji=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Yi=null;function Xi(){return Yi===null&&(Yi=new Se(Ji,16,16,Ye,Ot),Yi.name=`DFG_LUT`,Yi.minFilter=je,Yi.magFilter=je,Yi.wrapS=Ge,Yi.wrapT=Ge,Yi.generateMipmaps=!1,Yi.needsUpdate=!0),Yi}var Zi=class{constructor(e={}){let{canvas:t=de(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=Qe}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([_e,Ie,Be]),g=new Set([Qe,ie,xe,he,ce,fe]),_=new Uint32Array(4),v=new Int32Array(4),y=new D,b=null,x=null,S=[],w=[],T=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let E=this,O=!1,k=null,A=null,ee=null,te=null;this._outputColorSpace=Pe;let ne=0,re=0,ae=null,le=-1,pe=null,me=new De,ge=new De,ve=null,be=new R(0),Se=0,Ce=t.width,j=t.height,we=1,Ee=null,Oe=null,ke=new De(0,0,Ce,j),Ae=new De(0,0,Ce,j),je=!1,Ne=new se,Fe=!1,M=!1,Le=new Xe,Re=new D,ze=new De,Ve={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},He=!1;function Ue(){return ae===null?we:1}let N=n;function Ge(e,n){return t.getContext(e,n)}let Ke,qe,P,F,Je,I,Ye,Ze,$e,et,tt,nt,it,at,L,ot,st,ct,lt,ut,dt,ft,pt;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r186`),t.addEventListener(`webglcontextlost`,gt,!1),t.addEventListener(`webglcontextrestored`,_t,!1),t.addEventListener(`webglcontextcreationerror`,vt,!1),N===null){let t=`webgl2`;if(N=Ge(t,e),N===null)throw Ge(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}mt()}catch(e){throw t.removeEventListener(`webglcontextlost`,gt,!1),t.removeEventListener(`webglcontextrestored`,_t,!1),t.removeEventListener(`webglcontextcreationerror`,vt,!1),ue(`WebGLRenderer: `+e.message),e}function mt(){Ke=new hn(N),Ke.init(),dt=new zi(N,Ke),qe=new Ut(N,Ke,e,dt),P=new Li(N,Ke),qe.reversedDepthBuffer&&d&&P.buffers.depth.setReversed(!0),A=N.createFramebuffer(),ee=N.createFramebuffer(),te=N.createFramebuffer(),F=new vn(N),Je=new _i,I=new Ri(N,Ke,P,Je,qe,dt,F),Ye=new mn(E),Ze=new Pt(N),ft=new Vt(N,Ze),$e=new gn(N,Ze,F,ft),et=new bn(N,$e,Ze,ft,F),ct=new yn(N,qe,I),L=new Wt(Je),tt=new gi(E,Ye,Ke,qe,ft,L),nt=new Ki(E,Je),it=new xi,at=new Oi(Ke),st=new Bt(E,Ye,P,et,p,s),ot=new Ii(E,et,qe),pt=new qi(N,F,qe,P),lt=new Ht(N,Ke,F),ut=new _n(N,Ke,F),F.programs=tt.programs,E.capabilities=qe,E.extensions=Ke,E.properties=Je,E.renderLists=it,E.shadowMap=ot,E.state=P,E.info=F}m!==1009&&(T=new Sn(m,t.width,t.height,o,r,i));let ht=new Ui(E,N);this.xr=ht,this.getContext=function(){return N},this.getContextAttributes=function(){return N.getContextAttributes()},this.forceContextLoss=function(){let e=Ke.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Ke.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return we},this.setPixelRatio=function(e){e!==void 0&&(we=e,this.setSize(Ce,j,!1))},this.getSize=function(e){return e.set(Ce,j)},this.setSize=function(e,n,r=!0){ht.isPresenting?We(`WebGLRenderer: Can't change size while VR device is presenting.`):(Ce=e,j=n,t.width=Math.floor(e*we),t.height=Math.floor(n*we),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),T!==null&&T.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(Ce*we,j*we).floor()},this.setDrawingBufferSize=function(e,n,r){Ce=e,j=n,we=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009)ue(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){We(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}T.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(me)},this.getViewport=function(e){return e.copy(ke)},this.setViewport=function(e,t,n,r){e.isVector4?ke.set(e.x,e.y,e.z,e.w):ke.set(e,t,n,r),P.viewport(me.copy(ke).multiplyScalar(we).round())},this.getScissor=function(e){return e.copy(Ae)},this.setScissor=function(e,t,n,r){e.isVector4?Ae.set(e.x,e.y,e.z,e.w):Ae.set(e,t,n,r),P.scissor(ge.copy(Ae).multiplyScalar(we).round())},this.getScissorTest=function(){return je},this.setScissorTest=function(e){P.setScissorTest(je=e)},this.setOpaqueSort=function(e){Ee=e},this.setTransparentSort=function(e){Oe=e},this.getClearColor=function(e){return e.copy(st.getClearColor())},this.setClearColor=function(){st.setClearColor(...arguments)},this.getClearAlpha=function(){return st.getClearAlpha()},this.setClearAlpha=function(){st.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(ae!==null){let t=ae.texture.format;e=h.has(t)}if(e){let e=ae.texture.type,t=g.has(e),n=st.getClearColor(),r=st.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,N.clearBufferuiv(N.COLOR,0,_)):(v[0]=i,v[1]=a,v[2]=o,v[3]=r,N.clearBufferiv(N.COLOR,0,v))}else r|=N.COLOR_BUFFER_BIT}t&&(r|=N.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=N.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),r!==0&&N.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),k=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,gt,!1),t.removeEventListener(`webglcontextrestored`,_t,!1),t.removeEventListener(`webglcontextcreationerror`,vt,!1),st.dispose(),it.dispose(),at.dispose(),Je.dispose(),Ye.dispose(),et.dispose(),ft.dispose(),pt.dispose(),tt.dispose(),ht.dispose(),ht.removeEventListener(`sessionstart`,Tt),ht.removeEventListener(`sessionend`,z),Et.stop()};function gt(e){e.preventDefault(),Me(`WebGLRenderer: Context Lost.`),O=!0}function _t(){Me(`WebGLRenderer: Context Restored.`),O=!1;let e=F.autoReset,t=ot.enabled,n=ot.autoUpdate,r=ot.needsUpdate,i=ot.type;mt(),F.autoReset=e,ot.enabled=t,ot.autoUpdate=n,ot.needsUpdate=r,ot.type=i}function vt(e){ue(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function yt(e){let t=e.target;t.removeEventListener(`dispose`,yt),bt(t)}function bt(e){xt(e),Je.remove(e)}function xt(e){let t=Je.get(e).programs;t!==void 0&&(t.forEach(function(e){tt.releaseProgram(e)}),e.isShaderMaterial&&tt.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=Ve);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=Rt(e,t,n,r,i);P.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=$e.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;ft.setup(i,r,s,n,c);let h,g=lt;if(c!==null&&(h=Ze.get(c),g=ut,g.setIndex(h)),i.isMesh)r.wireframe===!0?(P.setLineWidth(r.wireframeLinewidth*Ue()),g.setMode(N.LINES)):g.setMode(N.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),P.setLineWidth(e*Ue()),i.isLineSegments?g.setMode(N.LINES):i.isLineLoop?g.setMode(N.LINE_LOOP):g.setMode(N.LINE_STRIP)}else i.isPoints?g.setMode(N.POINTS):i.isSprite&&g.setMode(N.TRIANGLES);if(i.isBatchedMesh){if(Ke.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?Ze.get(c).bytesPerElement:1,o=Je.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(N,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function St(e,t,n,r){k!==null&&e.isNodeMaterial&&k.setObject(r,e),Fe===!0&&L.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,Ft(e,t,r),e.side=0,e.needsUpdate=!0,Ft(e,t,r),e.side=2):Ft(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),k!==null&&k.renderStart(e,t,n),x=at.get(n),x.init(t),w.push(x),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),x.setupLights(),k!==null&&k.updateLights(x.state.lightsArray),M=this.localClippingEnabled,Fe=L.init(this.clippingPlanes,M),Fe===!0&&L.setGlobalState(this.clippingPlanes,t),k!==null&&ot.render(x.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];St(o,n,t,e),r.add(o)}else St(i,n,t,e),r.add(i)}}),x=w.pop(),k!==null&&k.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=Je.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Ke.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let Ct=null;function wt(e){Ct&&Ct(e)}function Tt(){Et.stop()}function z(){Et.start()}let Et=new Nt;Et.setAnimationLoop(wt),typeof self<`u`&&Et.setContext(self),this.setAnimationLoop=function(e){Ct=e,ht.setAnimationLoop(e),e===null?Et.stop():Et.start()},ht.addEventListener(`sessionstart`,Tt),ht.addEventListener(`sessionend`,z),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){ue(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(O===!0)return;k!==null&&k.renderStart(e,t);let n=ht.enabled===!0&&ht.isPresenting===!0,r=T!==null&&(ae===null||n)&&T.begin(E,ae);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),ht.enabled===!0&&ht.isPresenting===!0&&(T===null||T.isCompositing()===!1)&&(ht.cameraAutoUpdate===!0&&ht.updateCamera(t),t=ht.getCamera()),e.isScene===!0&&e.onBeforeRender(E,e,t,ae),x=at.get(e,w.length),x.init(t),x.state.textureUnits=I.getTextureUnits(),w.push(x),Le.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),Ne.setFromProjectionMatrix(Le,oe,t.reversedDepth),M=this.localClippingEnabled,Fe=L.init(this.clippingPlanes,M),b=it.get(e,S.length),b.init(),S.push(b),ht.enabled===!0&&ht.isPresenting===!0){let e=E.xr.getDepthSensingMesh();e!==null&&Dt(e,t,-1/0,E.sortObjects)}Dt(e,t,0,E.sortObjects),b.finish(),k!==null&&k.updateLights(x.state.lightsArray),E.sortObjects===!0&&b.sort(Ee,Oe),He=ht.enabled===!1||ht.isPresenting===!1||ht.hasDepthSensing()===!1,He&&st.addToRenderList(b,e),this.info.render.frame++,this.info.autoReset===!0&&this.info.reset(),Fe===!0&&L.beginShadows();let i=x.state.shadowsArray;if(ot.render(i,e,t),Fe===!0&&L.endShadows(),(r&&T.hasRenderPass())===!1){let n=b.opaque,r=b.transmissive;if(x.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++){let a=i[t];At(n,r,e,a)}He&&st.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];kt(b,e,n,n.viewport)}}else r.length>0&&At(n,r,e,t),He&&st.render(e),kt(b,e,t)}ae!==null&&re===0&&(I.updateMultisampleRenderTarget(ae),I.updateRenderTargetMipmap(ae)),r&&T.end(E),e.isScene===!0&&e.onAfterRender(E,e,t),ft.resetDefaultState(),le=-1,pe=null,w.pop(),w.length>0?(x=w[w.length-1],I.setTextureUnits(x.state.textureUnits),Fe===!0&&L.setGlobalState(E.clippingPlanes,x.state.camera)):x=null,S.pop(),b=S.length>0?S[S.length-1]:null,k!==null&&k.renderEnd()};function Dt(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLightProbeGrid)x.pushLightProbeGrid(e);else if(e.isLight)x.pushLight(e),e.castShadow&&x.pushShadow(e);else if(e.isSprite){if(!e.frustumCulled||e.intersectsFrustum(Ne)){r&&ze.setFromMatrixPosition(e.matrixWorld).applyMatrix4(Le);let i=et.update(e),a=e.material;a.visible&&b.push(e,i,a,n,ze.z,null,t)}}else if((e.isMesh||e.isLine||e.isPoints)&&(!e.frustumCulled||e.intersectsFrustum(Ne))){let i=et.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),ze.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),ze.copy(e.boundingSphere.center)),ze.applyMatrix4(e.matrixWorld).applyMatrix4(Le)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&b.push(e,i,c,n,ze.z,s,t)}}else a.visible&&b.push(e,i,a,n,ze.z,null,t)}}let i=e.children;for(let e=0,a=i.length;e<a;e++)Dt(i[e],t,n,r)}function kt(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;x.setupLightsView(n),Fe===!0&&L.setGlobalState(E.clippingPlanes,n),r&&P.viewport(me.copy(r)),i.length>0&&jt(i,t,n),a.length>0&&jt(a,t,n),o.length>0&&jt(o,t,n),P.buffers.depth.setTest(!0),P.buffers.depth.setMask(!0),P.buffers.color.setMask(!0),P.setPolygonOffset(!1)}function At(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(x.state.transmissionRenderTarget[r.id]===void 0){let e=Ke.has(`EXT_color_buffer_half_float`)||Ke.has(`EXT_color_buffer_float`);x.state.transmissionRenderTarget[r.id]=new Te(1,1,{generateMipmaps:!0,type:e?Ot:Qe,minFilter:ye,samples:Math.max(4,qe.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:rt.workingColorSpace})}let a=x.state.transmissionRenderTarget[r.id],o=r.viewport||me;a.setSize(o.z*E.transmissionResolutionScale,o.w*E.transmissionResolutionScale);let s=E.getRenderTarget(),c=E.getActiveCubeFace(),l=E.getActiveMipmapLevel();E.setRenderTarget(a),E.getClearColor(be),Se=E.getClearAlpha(),Se<1&&E.setClearColor(16777215,.5),E.clear(),He&&st.render(n);let u=E.toneMapping;E.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),x.setupLightsView(r),Fe===!0&&L.setGlobalState(E.clippingPlanes,r),jt(e,n,r),I.updateMultisampleRenderTarget(a),I.updateRenderTargetMipmap(a),Ke.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,Mt(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(I.updateMultisampleRenderTarget(a),I.updateRenderTargetMipmap(a))}E.setRenderTarget(s,c,l),E.setClearColor(be,Se),d!==void 0&&(r.viewport=d),E.toneMapping=u}function jt(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&Mt(o,t,n,s,l,c)}}function Mt(e,t,n,r,i,a){k!==null&&i.isNodeMaterial&&k.setObject(e,i),e.onBeforeRender(E,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(E,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,E.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,E.renderBufferDirect(n,t,r,i,e,a),i.side=2):E.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(E,t,n,r,i,a)}function Ft(e,t,n){t.isScene!==!0&&(t=Ve);let r=Je.get(e),i=x.state.lights,a=x.state.shadowsArray,o=i.state.version,s=tt.getParameters(e,i.state,a,t,n,x.state.lightProbeGridArray),c=tt.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Ye.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,yt),l=new Map,r.programs=l);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return It(e,s),d}else s.uniforms=tt.getUniforms(e),k!==null&&e.isNodeMaterial&&k.build(e,n,s),e.onBeforeCompile(s,E),d=tt.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=L.uniform),It(e,s),r.needsLights=Gt(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.lightProbeGrid=x.state.lightProbeGridArray.length>0,r.currentProgram=d,r.uniformsList=null,d}function B(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=kr.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function It(e,t){let n=Je.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function Lt(e,t){if(e.length===0)return null;if(e.length===1)return e[0].texture===null?null:e[0];y.setFromMatrixPosition(t.matrixWorld);for(let t=0,n=e.length;t<n;t++){let n=e[t];if(n.texture!==null&&n.boundingBox.containsPoint(y))return n}return null}function Rt(e,t,n,r,i){t.isScene!==!0&&(t=Ve),I.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=ae===null?E.outputColorSpace:ae.isXRRenderTarget===!0?ae.texture.colorSpace:rt.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=Ye.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(ae===null||ae.isXRRenderTarget===!0)&&(h=E.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=Je.get(r),y=x.state.lights;if(Fe===!0&&(M===!0||e!==pe)){let t=e===pe&&r.id===le;L.setState(r,e,t)}let b=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version?b=!0:v.outputColorSpace===s?i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==L.numPlanes||v.numIntersection!==L.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.toneMapping===h&&v.morphTargetsCount===_?!!v.lightProbeGrid!=x.state.lightProbeGridArray.length>0&&(b=!0):b=!0:b=!0:b=!0:(b=!0,v.__version=r.version);let S=v.currentProgram;b===!0&&(S=Ft(r,t,i),k&&r.isNodeMaterial&&k.onUpdateProgram(r,S,v));let C=!1,w=!1,T=!1,D=S.getUniforms(),O=v.uniforms;if(P.useProgram(S.program)&&(C=!0,w=!0,T=!0),r.id!==le&&(le=r.id,w=!0),v.needsLights){let e=Lt(x.state.lightProbeGridArray,i);v.lightProbeGrid!==e&&(v.lightProbeGrid=e,w=!0)}if(C||pe!==e){P.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),D.setValue(N,`projectionMatrix`,e.projectionMatrix),D.setValue(N,`viewMatrix`,e.matrixWorldInverse);let t=D.map.cameraPosition;t!==void 0&&t.setValue(N,Re.setFromMatrixPosition(e.matrixWorld)),qe.logarithmicDepthBuffer&&D.setValue(N,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&D.setValue(N,`isOrthographic`,e.isOrthographicCamera===!0),pe!==e&&(pe=e,w=!0,T=!0)}if(v.needsLights&&(y.state.sunShadowMap.length>0&&D.setValue(N,`sunShadowMap`,y.state.sunShadowMap,I),y.state.directionalShadowMap.length>0&&D.setValue(N,`directionalShadowMap`,y.state.directionalShadowMap,I),y.state.spotShadowMap.length>0&&D.setValue(N,`spotShadowMap`,y.state.spotShadowMap,I),y.state.pointShadowMap.length>0&&D.setValue(N,`pointShadowMap`,y.state.pointShadowMap,I)),i.isSkinnedMesh){D.setOptional(N,i,`bindMatrix`),D.setOptional(N,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),D.setValue(N,`boneTexture`,e.boneTexture,I))}i.isBatchedMesh&&(D.setOptional(N,i,`batchingTexture`),D.setValue(N,`batchingTexture`,i._matricesTexture,I),D.setOptional(N,i,`batchingIdTexture`),D.setValue(N,`batchingIdTexture`,i._indirectTexture,I),D.setOptional(N,i,`batchingColorTexture`),i._colorsTexture!==null&&D.setValue(N,`batchingColorTexture`,i._colorsTexture,I));let A=n.morphAttributes;if((A.position!==void 0||A.normal!==void 0||A.color!==void 0)&&ct.update(i,n,S),(w||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,D.setValue(N,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(O.envMapIntensity.value=t.environmentIntensity),O.dfgLUT!==void 0&&(O.dfgLUT.value=Xi()),w){if(D.setValue(N,`toneMappingExposure`,E.toneMappingExposure),v.needsLights&&zt(O,T),a&&r.fog===!0&&nt.refreshFogUniforms(O,a),nt.refreshMaterialUniforms(O,r,we,j,x.state.transmissionRenderTarget[e.id]),v.needsLights&&v.lightProbeGrid){let e=v.lightProbeGrid;O.probesSH.value=e.texture,O.probesMin.value.copy(e.boundingBox.min),O.probesMax.value.copy(e.boundingBox.max),O.probesResolution.value.copy(e.resolution)}kr.upload(N,B(v),O,I)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(kr.upload(N,B(v),O,I),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&D.setValue(N,`center`,i.center),D.setValue(N,`modelViewMatrix`,i.modelViewMatrix),D.setValue(N,`normalMatrix`,i.normalMatrix),D.setValue(N,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];pt.update(n,S),pt.bind(n,S)}}return S}function zt(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function Gt(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return ne},this.getActiveMipmapLevel=function(){return re},this.getRenderTarget=function(){return ae},this.setRenderTargetTextures=function(e,t,n){let r=Je.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),Je.get(e.texture).__webglTexture=t,Je.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=Je.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){ae=e,ne=t,re=n;let r=null,i=!1,a=!1;if(e){let o=Je.get(e);if(o.__useDefaultFramebuffer!==void 0){P.bindFramebuffer(N.FRAMEBUFFER,o.__webglFramebuffer),me.copy(e.viewport),ge.copy(e.scissor),ve=e.scissorTest,P.viewport(me),P.scissor(ge),P.setScissorTest(ve),le=-1;return}if(o.__webglFramebuffer===void 0)I.setupRenderTarget(e);else if(o.__hasExternalTextures)I.rebindTextures(e,Je.get(e.texture).__webglTexture,Je.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&Je.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);I.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=Je.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&I.useMultisampledRTT(e)===!1?Je.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,me.copy(e.viewport),ge.copy(e.scissor),ve=e.scissorTest}else me.copy(ke).multiplyScalar(we).floor(),ge.copy(Ae).multiplyScalar(we).floor(),ve=je;if(n!==0&&(r=A),P.bindFramebuffer(N.FRAMEBUFFER,r)&&P.drawBuffers(e,r),P.viewport(me),P.scissor(ge),P.setScissorTest(ve),i){let r=Je.get(e.texture);N.framebufferTexture2D(N.FRAMEBUFFER,N.COLOR_ATTACHMENT0,N.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=Je.get(e.textures[t]);N.framebufferTextureLayer(N.FRAMEBUFFER,N.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=Je.get(e.texture);N.framebufferTexture2D(N.FRAMEBUFFER,N.COLOR_ATTACHMENT0,N.TEXTURE_2D,t.__webglTexture,n)}le=-1};function Kt(e){let t=Je.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=qe.textureFormatReadable(e.format),t.__typeReadable=qe.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){ue(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=Je.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),c){P.bindFramebuffer(N.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&N.readBuffer(N.COLOR_ATTACHMENT0+s);let u=Kt(o);if(u.__formatReadable===!1){ue(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){ue(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&N.readPixels(t,n,r,i,dt.convert(c),dt.convert(l),a)}finally{let e=ae===null?null:Je.get(ae).__webglFramebuffer;P.bindFramebuffer(N.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=Je.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){P.bindFramebuffer(N.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&N.readBuffer(N.COLOR_ATTACHMENT0+s);let d=Kt(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=N.createBuffer();N.bindBuffer(N.PIXEL_PACK_BUFFER,f),N.bufferData(N.PIXEL_PACK_BUFFER,a.byteLength,N.STREAM_READ),N.readPixels(t,n,r,i,dt.convert(l),dt.convert(u),0),N.bindBuffer(N.PIXEL_PACK_BUFFER,null);let p=ae===null?null:Je.get(ae).__webglFramebuffer;P.bindFramebuffer(N.FRAMEBUFFER,p);let m=N.fenceSync(N.SYNC_GPU_COMMANDS_COMPLETE,0);return N.flush(),await C(N,m,4),N.bindBuffer(N.PIXEL_PACK_BUFFER,f),N.getBufferSubData(N.PIXEL_PACK_BUFFER,0,a),N.bindBuffer(N.PIXEL_PACK_BUFFER,null),N.deleteBuffer(f),N.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;I.setTexture2D(e,0),N.copyTexSubImage2D(N.TEXTURE_2D,n,0,0,o,s,i,a),P.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=dt.convert(t.format),_=dt.convert(t.type),v;t.isData3DTexture?(I.setTexture3D(t,0),v=N.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(I.setTexture2DArray(t,0),v=N.TEXTURE_2D_ARRAY):(I.setTexture2D(t,0),v=N.TEXTURE_2D),P.activeTexture(N.TEXTURE0),P.pixelStorei(N.UNPACK_FLIP_Y_WEBGL,t.flipY),P.pixelStorei(N.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),P.pixelStorei(N.UNPACK_ALIGNMENT,t.unpackAlignment);let y=P.getParameter(N.UNPACK_ROW_LENGTH),b=P.getParameter(N.UNPACK_IMAGE_HEIGHT),x=P.getParameter(N.UNPACK_SKIP_PIXELS),S=P.getParameter(N.UNPACK_SKIP_ROWS),C=P.getParameter(N.UNPACK_SKIP_IMAGES);P.pixelStorei(N.UNPACK_ROW_LENGTH,h.width),P.pixelStorei(N.UNPACK_IMAGE_HEIGHT,h.height),P.pixelStorei(N.UNPACK_SKIP_PIXELS,l),P.pixelStorei(N.UNPACK_SKIP_ROWS,u),P.pixelStorei(N.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=Je.get(e),r=Je.get(t),h=Je.get(n.__renderTarget),g=Je.get(r.__renderTarget);P.bindFramebuffer(N.READ_FRAMEBUFFER,h.__webglFramebuffer),P.bindFramebuffer(N.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(N.framebufferTextureLayer(N.READ_FRAMEBUFFER,N.COLOR_ATTACHMENT0,Je.get(e).__webglTexture,i,d+n),N.framebufferTextureLayer(N.DRAW_FRAMEBUFFER,N.COLOR_ATTACHMENT0,Je.get(t).__webglTexture,a,m+n)),N.blitFramebuffer(l,u,o,s,f,p,o,s,N.DEPTH_BUFFER_BIT,N.NEAREST);P.bindFramebuffer(N.READ_FRAMEBUFFER,null),P.bindFramebuffer(N.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||Je.has(e)){let n=Je.get(e),r=Je.get(t);P.bindFramebuffer(N.READ_FRAMEBUFFER,ee),P.bindFramebuffer(N.DRAW_FRAMEBUFFER,te);for(let e=0;e<c;e++)w?N.framebufferTextureLayer(N.READ_FRAMEBUFFER,N.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):N.framebufferTexture2D(N.READ_FRAMEBUFFER,N.COLOR_ATTACHMENT0,N.TEXTURE_2D,n.__webglTexture,i),T?N.framebufferTextureLayer(N.DRAW_FRAMEBUFFER,N.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):N.framebufferTexture2D(N.DRAW_FRAMEBUFFER,N.COLOR_ATTACHMENT0,N.TEXTURE_2D,r.__webglTexture,a),i===0?T?N.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):N.copyTexSubImage2D(v,a,f,p,l,u,o,s):N.blitFramebuffer(l,u,o,s,f,p,o,s,N.COLOR_BUFFER_BIT,N.NEAREST);P.bindFramebuffer(N.READ_FRAMEBUFFER,null),P.bindFramebuffer(N.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?N.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?N.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):N.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?N.texSubImage2D(N.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?N.compressedTexSubImage2D(N.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):N.texSubImage2D(N.TEXTURE_2D,a,f,p,o,s,g,_,h);P.pixelStorei(N.UNPACK_ROW_LENGTH,y),P.pixelStorei(N.UNPACK_IMAGE_HEIGHT,b),P.pixelStorei(N.UNPACK_SKIP_PIXELS,x),P.pixelStorei(N.UNPACK_SKIP_ROWS,S),P.pixelStorei(N.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps&&N.generateMipmap(v),P.unbindTexture()},this.initRenderTarget=function(e){Je.get(e).__webglFramebuffer===void 0&&I.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?I.setTextureCube(e,0):e.isData3DTexture?I.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?I.setTexture2DArray(e,0):I.setTexture2D(e,0),P.unbindTexture()},this.resetState=function(){ne=0,re=0,ae=null,P.reset(),ft.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return oe}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=rt._getDrawingBufferColorSpace(e),t.unpackColorSpace=rt._getUnpackColorSpace()}};function Qi(e){return e.kit?.id===`gullhaven`}var $i=new WeakMap;function ea(e){let t=$i.get(e);return t===void 0&&(t=e.ground(e.centerX(e.finishZ+200),e.finishZ+200)-.6,$i.set(e,t)),t}function ta(e,t){for(let n of a(e))if(!(t<n.zL-20||t>n.zL+n.mouth+12))return na(n.zL-16,n.zL-6,t)*(1-na(n.zL+n.mouth-8,n.zL+n.mouth+6,t));return 0}var na=(e,t,n)=>{let r=n<=e?0:n>=t?1:(n-e)/(t-e);return r*r*(3-2*r)},ra={z:132,e:8,r:9};function ia(e){return y(e,`cape`).z1+10}var aa={e:20,r:22};function oa(e){return[ra,{z:ia(e),...aa}]}function sa(e,t,n){let r=0;for(let i of oa(e)){let e=n-i.z;if(e>i.r||e<-i.r)continue;let a=Math.hypot(t-i.e,e),o=1-na(i.r*.72,i.r,a);o>r&&(r=o)}return r}function ca(e,t,n,r){Qi(e)&&(r.push({side:1,e:600,z0:t-10,z1:n+10,w:610}),r.push({side:-1,e:600,z0:t-10,z1:n+10,w:610}))}function la(e){return e.kit?.id===`gablefall`}var ua=.3,da=2.8,fa=.95,pa=5.5,ma=.18,ha=e=>e<=0?0:e>=1?1:e*e*(3-2*e);function ga(e,t){let n=e.baseY(80);return Math.min(e.baseY(t)-.5,n+ma*(80-t))}function _a(e,t,n){let r=e.ground(t,n),i=e.centerX(n),a=e.halfWidth(n),s=t-i,c=(s<0?-s:s)-a,l=e.edgeLimit(n);if(c<=l)return r;let u=e.baseY(n),d=r+(u+ua-r)*ha((c-l)/1.2),f=o(e).quay;if(n>=f-24){let e=ha((n-f+24)/24),t=ha((c-l)/.3),i=(s<0?-s:s)-62;return d+(r+((s<0?u+da:u+(i>0?8*ha(i/22)+.04*i:0))-r)*t-d)*e}if(n>=120)return d;let p=e.ground(i+(s<0?-1:1)*(a+l),n),m=ga(e,n),h=c<5.5?p-fa*(c-l):m;return c>=5.5&&c<6.1&&(h=p-fa*(pa-l)+(m-p+fa*(pa-l))*ha((c-pa)/.6)),h<m&&(h=m),h+(d-h)*ha((n-80)/40)}function va(){let e=[];for(let t of[i,6,16.6])e.push(t-.03,t+.03);return e}function ya(e,t,n,r){if(la(e))for(let i of[-1,1]){let a=c(e,i,(t+n)/2)??c(e,i,t)??c(e,i,n-.01);if(a)for(let e of a.pieces){if(e.z0>=n)break;for(let i of[e.z0-.02,e.z0+.02,e.z0+.5])i>t&&i<n&&r.add(i)}}}function ba(e,t){let n=o(e).quay;return ha((t-80-6)/30)*(1-ha((t-n+4)/20))}function xa(e,t){return .72*ha((t-o(e).quay-16)/14)}function Sa(e){return 1-ha((e-d+.7)/.8)}function Ca(e,t,n,r){la(e)&&(r.push({side:1,e:600,z0:t-10,z1:n+10,w:610}),r.push({side:-1,e:600,z0:t-10,z1:n+10,w:610}))}var wa=5,Ta=4.5,Ea=15,Da=.6,Oa=2.2,ka=.85,Aa=(e,t,n)=>{let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)};function ja(e,t,n){let r=Math.imul(e,374761393)+Math.imul(t,668265263)+Math.imul(n,1442695041)|0;return r=Math.imul(r^r>>>13,1274126177),r^=r>>>16,(r>>>0)/4294967296}function Ma(e,t,n){let r=Math.floor(e),i=Math.floor(t),a=e-r,o=t-i;a=a*a*(3-2*a),o=o*o*(3-2*o);let s=ja(r,i,n),c=ja(r+1,i,n),l=ja(r,i+1,n),u=ja(r+1,i+1,n);return s+(c-s)*a+(l-s)*o+(s-c-l+u)*a*o}function Na(e,t,n){let r=Math.floor(e),i=Math.floor(t),a=e-r,o=t-i,s=ja(r,i,n),c=ja(r+1,i,n),l=ja(r,i+1,n),u=ja(r+1,i+1,n);return ja(r,i,n+1)<.5?a>o?s+(c-s)*a+(u-c)*o:s+(u-l)*a+(l-s)*o:a+o<1?s+(c-s)*a+(l-s)*o:u+(l-u)*(1-a)+(c-u)*(1-o)}function Pa(e){return Math.min(1,e/wa)}function Fa(e){return e+Ta+2.5}function Ia(e,t,n,r,i){if(r<=0||t<=i)return 0;let a=Aa(i,i+Ta,t),o=1-Aa(i+Ea*.6,i+Ea,t);if(o<=0)return 0;let s=+(n>0),c=Na(e/7.5+s*41,t/4.2,301+s),l=Na(e/3.1+s*17,t/2.3,311+s);return r*a*o*(2.5+11.5*c*c+2.6*l)*(.55+.45*Math.min(1,r*r))}function La(e,t,n=0){for(let r of e.ledges){if(t>=r.z-n&&t<=r.foot+n)return r;if(r.z-n>t)break}return null}function Ra(e,t){let n=Math.floor(t/16)*16,r=n+16;for(let t of e.ledges){if(t.foot>=n&&t.z<=r)return!0;if(t.z>r)break}return!1}function za(e,t,n,r,i){if(i<=24)return t;let a=Math.floor(r/16)*16,o=a+16,s=e.ground(e.centerX(a)+n,a);return t+(s+(e.ground(e.centerX(o)+n,o)-s)*(r-a)/16-t)*Aa(24,44,i)}var Ba=new WeakMap;function Va(e,t){t?Ba.set(e,t):Ba.delete(e)}var Ha=new WeakMap,Ua=16,Wa=e=>e<=0?0:e>=1?1:e*e*(3-2*e);function Ga(e,t,n){let i=v(e,n),a=Math.sqrt(1+i.p*i.p),o=t-i.cx,c=(o>=0?o:-o)/a;if((c-2.6)/4.9<=1.25)return e.ground(t,n);let l=o>=0?i.hr:i.hl,d=e.baseY(n),f=c-_-u*r,m=l*u*u,h=2*l*u/r;if(f<=1.2)return d+m+h*f-h*f*f/(2*s);let g=m+h*s/2;return d+g-(g-(l+p))*Wa((f-s)/Ua)}var Ka=.6,qa=2.5,Ja=6;function Ya(e,t,n){let r=e.ground(t,n),i=e.centerX(n),a=e.halfWidth(n);if(t<i){let o=i-a-t;if(o<=qa)return r;let s=Math.max(qa,e.edgeLimit(n));if(o<=s)return r;let c=e.ground(i-a,n)+Xa(o,t,n);return o>=Ja?c:r+(c-r)*Wa((o-s)/(Ja-s))}let o=t-i-a;if(o<=.6)return r;let s=Math.max(Ka,e.edgeLimit(n));if(o<=s)return r;let c=ea(e)-30,l=sa(e,o,n);if(l>0){let t=r+(e.ground(i+a+s,n)-1-r)*l*Wa((o-s)/1.5);return t>c?t:c}let u=ta(e,n);if(u<=0)return r>c?r:c;let d=e.ground(i+a+s,n),f=d-30*Wa((o-s)/2.4)-Math.max(0,d-c-30)*Wa((o-s-2.4)/105),p=r+(Math.min(r,f)-r)*u;return p>c?p:c}function Xa(e,t,n){return(e<3?.16*e*e:1.44+.96*(e-3)*(1-Wa((e-3)/8))+.17*Math.max(0,e-3)*Wa((e-3)/8))+((Ma(t/23,n/31,41)-.5)*2.4*Wa((e-5)/14)+(Ma(t/70,n/96,43)-.5)*9*Wa((e-12)/40))+6e-4*Math.max(0,e-20)*Math.max(0,e-20)}function Za(e){let t=Ha.get(e);return t||(t=e.kit?.id===`oldrun`?(t,n)=>Ga(e,t,n):e.kit?.id===`gullhaven`?(t,n)=>Ya(e,t,n):e.kit?.id===`gablefall`?(t,n)=>_a(e,t,n):(t,n)=>e.ground(t,n),Ha.set(e,t)),t}function Qa(e,t,n){let r=t-e.centerX(n),i=Math.abs(r)-e.halfWidth(n),a=e.ground(t,n);if(i>0&&e.kit?.id===`oldrun`)return Ga(e,t,n);if(i>0&&e.kit?.id===`gullhaven`)return Ya(e,t,n);if(i>0&&e.kit?.id===`gablefall`)return _a(e,t,n);if(i<=0)return a;let o=e.shapeAt(n),s=o.wall,c=o.limit,l=i>c?Ba.get(e):void 0,u=l?l(t,n,a):0;return s>0&&(a+=Ia(n,i,Math.sign(r),Pa(s),c)),i>24&&Ra(e,n)&&(a=za(e,a,r,n,i)),a+u}function $a(e,t,n,r){let i=Qa(e,t,r);return i-e.ground(t,r)>.02&&n<i}function eo(e,t,n,r,i,a,o,s,c,l){let u=0;if(t>.3){let e=a<0?0:1,n=.55+1.5*Ma(c*.085,e*3,7),o=Fa(r)+1.5+3*Ma(c*.05,e*3,9);u=Pa(t)*Aa(n,n+1.1,i)*(1-Aa(o,o+3.5,i))}if(e>.4){let t=Oa*(.25+1.5*Ma(c*.06+a*.05,2,11)),n=1-Aa(t*.5,t,Math.abs(a));u=Math.max(u,n*Aa(.45,.95,e/3.2)*Aa(.42,.56,Ma(c*.045,5,13)))}return n>1&&Math.abs(o)>ka*.7&&(u=Math.max(u,Aa(ka*.7,ka*1.3,Math.abs(o)))),!l&&s<-.75&&(u=Math.max(u,Aa(.75,1.15,-s))),u}function to(e,t,n){let r=e.shapeAt(t);return e.pipeK(t)>0&&n<r.limit+2||r.wall>.3&&n<Fa(r.limit)+6?!1:La(e,t,2.5)===null}function no(e,t,n){let r=e.shapeAt(t);return r.fall<1&&n<=r.limit+Da&&to(e,t,n)}var ro=1.1,io=2,ao=34,oo=18,so=408,co=-1e9,lo=-99999,uo=20,fo=23,po=300,mo=-90,ho=-1600,go=[.1,.028],_o=[.25,.03],vo=.82,yo=.55,bo=3,xo=.04,So=112,Co=1.5,wo=1.5,To=1,Eo=3,Do=20,Oo=170,ko=260,Ao=1500,jo=.1,Mo=110,No=4,Po=148,Fo=75,Io=64/No+1,Lo=24,Ro=3,zo=.4,Bo=10,Vo=264,Ho=200;function Uo(e,t={sx:0,sz:1,tanE:.3}){let n=Math.hypot(e.x,e.z);return n<1e-4?(t.sx=0,t.sz=1,t.tanE=50,t):(t.sx=e.x/n,t.sz=-e.z/n,t.tanE=Math.max(jo,e.y/n),t)}var Wo=.72,Go=.96,Ko=class{constructor(){e(this,`sx`,0),e(this,`sz`,1),e(this,`tanE`,.3),e(this,`a0`,0),e(this,`b0`,0),e(this,`da`,1),e(this,`db`,1),e(this,`na`,0),e(this,`nb`,0),e(this,`occ`,new Float32Array),e(this,`ceil`,new Float32Array),e(this,`dist`,new Float32Array)}fit(e,t,n,r,i,a,o,s){this.sx=e.sx,this.sz=e.sz,this.tanE=e.tanE,this.da=o,this.db=s;let c=1/0,l=-1/0,u=1/0,d=-1/0;for(let a=0;a<4;a++){let o=a&1?n:t,s=a&2?i:r,f=o*e.sx+s*e.sz,p=-o*e.sz+s*e.sx;c=Math.min(c,f),l=Math.max(l,f),u=Math.min(u,p),d=Math.max(d,p)}this.a0=c-o,this.b0=u-s,this.na=Math.ceil((l+a-this.a0)/o)+2,this.nb=Math.ceil((d-this.b0)/s)+2;let f=this.na*this.nb;this.occ.length<f&&(this.occ=new Float32Array(f),this.ceil=new Float32Array(f),this.dist=new Float32Array(f)),this.occ.fill(co,0,f)}cellX(e,t){let n=this.a0+(e+.5)*this.da,r=this.b0+(t+.5)*this.db;return n*this.sx-r*this.sz}cellZ(e,t){let n=this.a0+(e+.5)*this.da,r=this.b0+(t+.5)*this.db;return n*this.sz+r*this.sx}point(e,t,n){let r=Math.floor((e*this.sx+t*this.sz-this.a0)/this.da),i=Math.floor((-e*this.sz+t*this.sx-this.b0)/this.db);if(r<0||i<0||r>=this.na||i>=this.nb)return;let a=i*this.na+r;n>this.occ[a]&&(this.occ[a]=n)}cone(e,t,n,r,i){let a=e*this.sx+t*this.sz-this.a0,o=-e*this.sz+t*this.sx-this.b0,s=i+Math.max(this.da,this.db),c=Math.max(0,Math.floor((a-s)/this.da)),l=Math.min(this.na-1,Math.floor((a+s)/this.da)),u=Math.max(0,Math.floor((o-s)/this.db)),d=Math.min(this.nb-1,Math.floor((o+s)/this.db)),f=r-n,p=!1,m=this.da/2,h=this.db/2;for(let e=u;e<=d;e++){let t=Math.max(0,Math.abs((e+.5)*this.db-o)-h);for(let r=c;r<=l;r++){let o=Math.max(0,Math.abs((r+.5)*this.da-a)-m),s=Math.sqrt(o*o+t*t);if(s>i)continue;let c=n+f*Math.max(0,1-s/Math.max(i,.01)),l=e*this.na+r;c>this.occ[l]&&(this.occ[l]=c),p=!0}}p||this.point(e,t,r)}box(e,t,n,r,i,a,o){let s=e*this.sx+t*this.sz-this.a0,c=-e*this.sz+t*this.sx-this.b0,l=i*this.sx+a*this.sz,u=-i*this.sz+a*this.sx,d=Math.abs(l)*n+Math.abs(u)*r+this.da,f=Math.abs(u)*n+Math.abs(l)*r+this.db,p=Math.max(0,Math.floor((s-d)/this.da)),m=Math.min(this.na-1,Math.floor((s+d)/this.da)),h=Math.max(0,Math.floor((c-f)/this.db)),g=Math.min(this.nb-1,Math.floor((c+f)/this.db)),_=n+.35*this.da,v=r+.35*this.db,y=!1;for(let e=h;e<=g;e++){let t=(e+.5)*this.db-c;for(let n=p;n<=m;n++){let r=(n+.5)*this.da-s,i=r*l+t*u,a=-r*u+t*l;if(Math.abs(i)>_||Math.abs(a)>v)continue;let c=e*this.na+n;o>this.occ[c]&&(this.occ[c]=o),y=!0}}y||this.point(e,t,o)}sweep(){let e=this.na,t=this.da*this.tanE;for(let n=0;n<this.nb;n++){let r=n*e,i=co,a=0;for(let n=e-1;n>=0;n--){let e=r+n;this.ceil[e]=i,this.dist[e]=a;let o=this.occ[e];o>=i&&(i=o,a=0),i-=t,a+=this.da}}}sample(e,t,n,r){let i=(e*this.sx+t*this.sz-this.a0)/this.da-.5,a=(-e*this.sz+t*this.sx-this.b0)/this.db-.5,o=Math.max(0,Math.min(this.na-2,Math.floor(i))),s=Math.max(0,Math.min(this.nb-2,Math.floor(a))),c=Math.max(0,Math.min(1,i-o)),l=Math.max(0,Math.min(1,a-s)),u=s*this.na+o,d=u+this.na,f=this.ceil,p=this.dist,m=Math.max(n,f[u]),h=Math.max(n,f[u+1]),g=Math.max(n,f[d]),_=Math.max(n,f[d+1]);r.x=(m*(1-c)+h*c)*(1-l)+(g*(1-c)+_*c)*l;let v=m;return r.y=p[u],h>v&&(v=h,r.y=p[u+1]),g>v&&(v=g,r.y=p[d]),_>v&&(v=_,r.y=p[d+1]),v<=n&&(r.y=0),r}},qo=class{constructor(){e(this,`data`,new Float32Array(4608)),e(this,`n`,0)}clear(){this.n=0}room(){if((this.n+1)*9>this.data.length){let e=new Float32Array(this.data.length*2);e.set(this.data),this.data=e}return this.n++*9}cone(e,t,n,r,i){let a=this.room(),o=this.data;o[a]=0,o[a+1]=e,o[a+2]=t,o[a+3]=n,o[a+4]=r,o[a+5]=i}box(e,t,n,r,i,a,o,s){let c=this.room(),l=this.data;l[c]=1,l[c+1]=e,l[c+2]=t,l[c+3]=n,l[c+4]=r,l[c+5]=i,l[c+6]=a,l[c+7]=o,l[c+8]=s}},Jo=`
uniform sampler2D uFarMap;
/** The field's table, one texel each (TABLE_W): per slot, the sim x its columns centre on, the chunk (fine) or tile
*  (coarse) it holds, its ceilings' base height, and how far its casters have faded in, fine slots first; then the
*  near shadow map's box: its middle and half size (w 0: no map), and the light's two axes across it. */
uniform highp sampler2D uFarTable;
/** x: 1 while any tile is ready, y: the field's strength (the palette's), z: how far a shadow thins, w: how
*  much wider every soft band is (1 in a clear sun). */
uniform vec4 uFarK;
float farShadow(vec3 wp, float nearShadow) {
if (uFarK.x <= 0.0) return nearShadow;
float z = -wp.z;
float ci = floor(z * ${(1/64).toFixed(6)});
float k = mod(ci, ${12 .toFixed(1)});
vec4 sl = texelFetch(uFarTable, ivec2(int(k + 0.5), 0), 0);
float u = ${128 .toFixed(1)} + (wp.x - sl.x) * ${(1/ro).toFixed(6)};
vec2 px;
if (sl.y == ci && u > 1.0 && u < ${255 .toFixed(1)}) {
px = vec2(u, k * ${ao.toFixed(1)} + 1.0 + (z - ci * ${64 .toFixed(1)}) * ${(1/io).toFixed(6)});
} else {
float ti = floor(z * ${(1/256).toFixed(6)});
k = mod(ti, ${8 .toFixed(1)});
sl = texelFetch(uFarTable, ivec2(12 + int(k + 0.5), 0), 0);
u = ${128 .toFixed(1)} + (wp.x - sl.x) * ${(1/10).toFixed(6)};
if (sl.y != ti || u < 1.0 || u > ${255 .toFixed(1)}) return nearShadow;
px = vec2(u, ${so.toFixed(1)} + k * ${oo.toFixed(1)} + 1.0 + (z - ti * ${256 .toFixed(1)}) * ${(1/16).toFixed(6)});
}
vec4 f = textureLod(uFarMap, px * vec2(${(1/256).toFixed(8)}, ${(1/552).toFixed(8)}), 0.0);
float y = wp.y - sl.z;
f.yw *= uFarK.w;
float terr = smoothstep(-f.y, f.y, y - f.x);

float obj = max(smoothstep(-f.w, f.w, y - f.z), uFarK.z * smoothstep(${go[0].toFixed(3)}, ${(go[0]+go[1]*70).toFixed(3)}, f.w / uFarK.w));
vec4 b0 = texelFetch(uFarTable, ivec2(${uo}, 0), 0);
float nearK = 0.0;
if (b0.w > 0.0) {
vec3 r = wp - b0.xyz;
float q = max(abs(dot(r, texelFetch(uFarTable, ivec2(21, 0), 0).xyz)), abs(dot(r, texelFetch(uFarTable, ivec2(22, 0), 0).xyz))) / b0.w;
nearK = 1.0 - smoothstep(${Wo.toFixed(3)}, ${Go.toFixed(3)}, q);
}

return min(mix(mix(1.0, obj, uFarK.y * sl.w), nearShadow, nearK), mix(1.0, terr, uFarK.y * ${vo.toFixed(2)}));
}
`,Yo=new Se(new Uint16Array([0,0,0,0]),1,1,ee,Ot);Yo.needsUpdate=!0;var Xo=Array.from({length:20},()=>new De(0,lo,0,0)),Zo=[new De,new De(1,0,0,0),new De(0,1,0,0)],Qo=new Se(new Float32Array(92),fo,1,ee,re);Qo.minFilter=_t,Qo.magFilter=_t,Qo.generateMipmaps=!1,Qo.flipY=!1,Qo.needsUpdate=!0;var $o={uFarMap:{value:Yo},uFarTable:{value:Qo},uFarK:{value:new De(0,1,.42,1)}};function es(e){typeof requestIdleCallback==`function`?requestIdleCallback(t=>e(t),{timeout:is}):setTimeout(()=>e(null),30)}var ts=new kt,ns=new kt,rs=new D,is=200,as=1.6,os=900,ss=.6,cs=class{constructor(t){e(this,`world`,void 0),e(this,`atlas`,null),e(this,`stageFine`,new Se(new Uint16Array(256*ao*4),256,ao,ee,Ot)),e(this,`stageCoarse`,new Se(new Uint16Array(256*oo*4),256,oo,ee,Ot)),e(this,`fine`,Array.from({length:12},()=>({key:NaN,xc:0,base:0,age:0,sites:new Set,stale:!1,missing:[],rows:[],sz:0}))),e(this,`coarse`,Array.from({length:8},()=>({key:NaN,xc:0,base:0,age:0,sites:new Set,stale:!1,missing:[],rows:[],sz:0,ceil:new Float32Array(256*oo),soft:new Float32Array(256*oo)}))),e(this,`job`,null),e(this,`obj`,new Ko),e(this,`ter`,new Ko),e(this,`val`,new Ko),e(this,`casters`,new qo),e(this,`cCeil`,new Float32Array(256*oo)),e(this,`cSoft`,new Float32Array(256*oo)),e(this,`vrow`,new Float32Array(Vo*Ho)),e(this,`vrowKey`,new Float64Array(Ho).fill(NaN)),e(this,`grid`,new Float32Array(1800*Io)),e(this,`gKey`,new Float64Array(Lo).fill(NaN)),e(this,`gFill`,new Float64Array(Lo).fill(NaN)),e(this,`gRow`,new Int32Array(Lo)),e(this,`gXc`,new Float32Array(Lo)),e(this,`vrowXc`,new Float32Array(Ho)),e(this,`siteCells`,new Map),e(this,`renderer`,null),e(this,`idleOpen`,!1),e(this,`idleBusy`,!1),e(this,`tableSent`,new Float32Array(92)),e(this,`tableIn`,!1),e(this,`looked`,!1),e(this,`started`,!1),e(this,`c0`,0),e(this,`c1`,-1),e(this,`t0`,0),e(this,`t1`,-1),e(this,`riderZ`,0),e(this,`gen`,0),e(this,`rowCheck`,0),e(this,`sunOut`,new D),e(this,`stats`,{maxJobMs:0,jobs:0,fineMs:0,coarseMs:0,fineTiles:0,coarseTiles:0,siteMs:0,uploadMs:0,initMs:0,uploads:[],worst:``,top:[],over:[0,0,0,0],stale:[0,0,0]}),this.world=t,this.stageFine.flipY=!1,this.stageCoarse.flipY=!1}invalidate(){this.gen++,this.job=null;for(let e of this.fine)e.key=NaN;for(let e of this.coarse)e.key=NaN;this.vrowKey.fill(NaN),this.gKey.fill(NaN),this.gFill.fill(NaN);for(let e of Xo)e.y=lo;$o.uFarK.value.x=0,this.siteCells.clear(),this.looked=!1,this.pump()}update(e,t,n,r,i,a,o,s){this.renderer=e,this.started||(this.started=!0,setTimeout(()=>{this.idleOpen=!0,this.pump()},os)),this.riderZ=t;let c=Math.floor((t-200)/256),l=Math.min(c+8-1,Math.floor((t+i)/256));(n!==this.c0||r!==this.c1||c!==this.t0||l!==this.t1)&&(this.looked=!1),this.c0=n,this.c1=r,this.t0=c,this.t1=l;let u=Xo,d=!1;for(let e=0;e<12;e++){let t=this.fine[e];Number.isNaN(t.key)||(t.key<n||t.key>r?(t.key=NaN,u[e].y=lo):(t.age+=s,u[e].w=Math.min(1,t.age/ss),d=!0))}for(let e=0;e<8;e++){let t=this.coarse[e];Number.isNaN(t.key)||(t.key<this.t0||t.key>this.t1?(t.key=NaN,u[12+e].y=lo):(t.age+=s,u[12+e].w=Math.min(1,t.age/ss),d=!0))}let f=$o.uFarK.value;f.x=+!!d,f.y=a,f.w=o;let p=this.job;p&&(p.fine?p.key<n||p.key>r:p.key<this.t0||p.key>this.t1)&&(this.job=null),this.rowCheck+=s,this.rowCheck>zo&&(this.rowCheck=0,this.looked=!1,this.lookStale(n,r)),this.syncTable(e),this.pump()}lookStale(e,t){for(let e of this.fine)this.staleRows(e);for(let e of this.coarse)this.staleRows(e);for(let e of this.fine){if(Number.isNaN(e.key)||e.stale||e.missing.length===0)continue;let t=!0;for(let n of e.missing)this.world.casters(n,null)||(t=!1);t&&(e.stale=!0,this.stats.stale[1]++)}this.world.sites((e-1)*64-po,(t+2)*64+po,e=>{for(let t of this.fine){if(Number.isNaN(t.key)||t.stale||t.sites.has(e.n))continue;let n=po*Math.max(0,t.sz)+20,r=po*Math.max(0,-t.sz)+20;e.z+e.len>t.key*64-r&&e.z-e.len<(t.key+1)*64+n&&(t.stale=!0,this.stats.stale[2]++)}})}staleRows(e){if(Number.isNaN(e.key)||e.stale||e.rows.length===0)return;let t=0;for(let n of e.rows)this.world.shoulders(n,0,0,0,this.vrow,0)===1&&t++;t*2>=e.rows.length&&(e.stale=!0,this.stats.stale[0]++)}syncTable(e){let t=Qo.image.data;for(let e=0;e<uo;e++)Xo[e].toArray(t,e*4);for(let e=0;e<3;e++)Zo[e].toArray(t,(uo+e)*4);let n=this.tableSent,r=this.tableIn;for(let e=0;r&&e<t.length;e++)t[e]!==n[e]&&(r=!1);if(r)return;this.tableIn||e.initTexture(Qo);let i=e.properties.get(Qo).__webglTexture;if(this.tableIn=!!i,!i)return;let a=e.getContext();e.state.bindTexture(a.TEXTURE_2D,i),e.state.pixelStorei(a.UNPACK_FLIP_Y_WEBGL,!1),e.state.pixelStorei(a.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.state.pixelStorei(a.UNPACK_ALIGNMENT,4),e.state.pixelStorei(a.UNPACK_ROW_LENGTH,0),e.state.pixelStorei(a.UNPACK_SKIP_PIXELS,0),e.state.pixelStorei(a.UNPACK_SKIP_ROWS,0),a.texSubImage2D(a.TEXTURE_2D,0,0,0,fo,1,a.RGBA,a.FLOAT,t),n.set(t)}setNearBox(e,t,n,r,i){let a=Zo,o=Math.hypot(i.x,i.z);o<1e-4||r<=0?a[0].set(0,0,0,0):(a[0].set(e,t,n,r),a[1].set(i.z/o,0,-i.x/o,0),rs.set(i.z/o,0,-i.x/o),rs.crossVectors(i,rs).normalize(),a[2].set(rs.x,rs.y,rs.z,0))}nextJob(){this.world.course;let e=this.riderZ,t=Math.floor(e/64),n=Math.floor(e/256),r=[];r.push([!1,n]);for(let e=0;e<=this.c1-this.c0+1;e++)for(let n of e===0?[t]:[t+e,t-e]){if(n<this.c0||n>this.c1)continue;let e=Math.floor(n*64/256);!this.hasCoarse(e)&&e>=this.t0&&e<=this.t1&&r.push([!1,e]),r.push([!0,n])}for(let e=this.t0;e<=this.t1;e++)r.push([!1,e]);for(let[e,n]of r){if(e){let e=(n%12+12)%12,r=this.fine[e];if(r.key===n&&!r.stale||!Number.isNaN(r.key)&&r.key!==n&&r.key>=this.c0&&r.key<=this.c1||n>t+Ro&&!this.laidOut(n))continue;return this.makeJob(!0,n,e)}if(n<this.t0||n>this.t1)continue;let r=(n%8+8)%8,i=this.coarse[r];if((i.key!==n||i.stale)&&!(!Number.isNaN(i.key)&&i.key!==n&&i.key>=this.t0&&i.key<=this.t1))return this.makeJob(!1,n,r)}return null}laidOut(e){for(let t=e-3;t<=e+3;t++)if(t>=0&&!this.world.casters(t,null))return!1;return!0}hasCoarse(e){let t=(e%8+8)%8;return this.coarse[t].key===e}makeJob(e,t,n){let r=this.world.course,i=e?t*64:t*256,a=i+(e?64:256),o=(i+a)/2;return{fine:e,key:t,slot:n,stage:0,row:0,sun:Uo(this.world.sunAt(o,this.sunOut)),lit:Uo(this.world.keyAt(o,this.sunOut)),xc:r.centerX(o),base:r.baseY(o),z0:i,z1:a,sites:new Set,missing:[],rows:[],cell:0}}pump(){if(!this.idleOpen||this.idleBusy)return;if(!this.job){if(this.looked)return;if(this.job=this.nextJob(),!this.job){this.looked=!0;return}}this.idleBusy=!0;let e=this.gen;es(t=>{if(this.idleBusy=!1,e!==this.gen)this.pump();else{for(let e=0;e<8;e++){this.job||(this.job=this.nextJob());let e=this.job;if(!e)break;let n=performance.now(),r=e.stage,i=this.step(e,n+as),a=performance.now()-n;this.stats.jobs++;let o=this.stats;a>o.maxJobMs&&(o.worst=(e.fine?`fine `:`coarse `)+r+`..`+e.stage),o.maxJobMs=Math.max(o.maxJobMs,a);for(let e=0;e<4;e++)a>2<<e&&o.over[e]++;if(a>2&&(o.top.push(a.toFixed(1)+` `+(e.fine?`fine `:`coarse `)+r+`..`+e.stage),o.top.sort((e,t)=>parseFloat(t)-parseFloat(e)),o.top.length>5&&(o.top.length=5)),e.fine?this.stats.fineMs+=a:this.stats.coarseMs+=a,i&&(this.job=null),!t||t.timeRemaining()<3)break}this.pump()}})}step(e,t){return e.fine?this.stepFine(e,t):this.stepCoarse(e,t)}valleyRow(e){let t=(e%Ho+Ho)%Ho;if(this.vrowKey[t]===e)return!0;let n=this.world.course,r=e*16,i=n.centerX(r),a=i-(Vo/2-.5)*Bo,o=t*Vo,s=this.world.shoulders(e,a,Bo,Vo,this.vrow,o);if(s<=0)return s<0;let c=n.halfWidth(r);for(let e=0;e<Vo;e++){let t=a+e*Bo;(Number.isNaN(this.vrow[o+e])||Math.abs(t-i)-c<=Mo)&&(this.vrow[o+e]=this.world.ground(t,r))}return this.vrowKey[t]=e,this.vrowXc[t]=a,!0}groundChunk(e,t){let n=(e%Lo+Lo)%Lo;if(this.gKey[n]===e)return!0;let r=this.world.course;this.gFill[n]!==e&&(this.gFill[n]=e,this.gRow[n]=0,this.gXc[n]=r.centerX(e*64+32));let i=this.gXc[n]-Po,a=n*Fo*Io;for(let o=this.gRow[n];o<Io;o++){let s=e*64+o*No;if(!this.known(s))this.grid.fill(co,a+o*Fo,a+(o+1)*Fo);else{let e=r.centerX(s),t=r.halfWidth(s);for(let n=0;n<Fo;n++){let r=i+n*No;this.grid[a+o*Fo+n]=Math.abs(r-e)-t<=Mo?this.world.ground(r,s):co}}if(this.gRow[n]=o+1,performance.now()>t&&o<Io-1)return!1}return this.gKey[n]=e,!0}groundAt(e,t){let n=Math.floor(t/64),r=(n%Lo+Lo)%Lo;if(this.gKey[r]!==n)return co;let i=(e-this.gXc[r]+Po)/No;if(i<0||i>74)return co;let a=(t-n*64)/No,o=Math.min(73,Math.floor(i)),s=Math.min(Io-2,Math.floor(a)),c=i-o,l=a-s,u=r*Fo*Io+s*Fo+o,d=this.grid,f=(d[u]*(1-c)+d[u+1]*c)*(1-l)+(d[u+Fo]*(1-c)+d[u+Fo+1]*c)*l;return f<co*.5?co:f}known(e){let t=Math.floor(e/16),n=(t%Ho+Ho)%Ho,r=(n+1)%Ho;return this.vrowKey[n]===t&&this.vrowKey[r]===t+1}rows(e,t,n,r){let i=Math.floor(t/16),a=Math.ceil(n/16);for(let t=i+e.row;t<=a;t++,e.row++)if(this.valleyRow(t)||e.rows.push(t),performance.now()>r)return e.row++,!1;return!0}valleyAt(e,t){let n=t/16,r=Math.floor(n),i=n-r,a=this.rowY(r,e),o=this.rowY(r+1,e);return a<=co||o<=co?Math.max(a,o):a+(o-a)*i}rowY(e,t){let n=(e%Ho+Ho)%Ho;if(this.vrowKey[n]!==e)return co;let r=(t-this.vrowXc[n])/Bo;if(r<0||r>263)return co;let i=Math.min(262,Math.floor(r)),a=n*Vo+i;return this.vrow[a]+(this.vrow[a+1]-this.vrow[a])*(r-i)}stepCoarse(e,t){let n=this.val,r=1280;if(e.stage===0){let i=e.z0-32+Math.min(0,e.lit.sz)*Ao,a=e.z1+32+Math.max(0,e.lit.sz)*Ao;if(!this.rows(e,i,a,t))return!1;n.fit(e.lit,e.xc-r,e.xc+r,e.z0-16,e.z1+16,Ao,Do,Do),e.stage=1,e.row=0}if(e.stage===1){for(let r=e.row;r<n.nb;r++,e.row++){let i=r*n.na;for(let e=0;e<n.na;e++)n.occ[i+e]=this.valleyAt(n.cellX(e,r),n.cellZ(e,r));if(performance.now()>t)return e.row++,!1}e.stage=2,e.row=0}if(e.stage===2&&(n.sweep(),e.stage=3,performance.now()>t))return!1;let i=this.coarse[e.slot],a=this.cCeil,o=this.cSoft;if(e.stage===3){for(let r=e.row;r<oo;r++,e.row++){let i=e.z0+(r-1+.5)*16;for(let t=0;t<256;t++){let s=e.xc+(t+.5-128)*10;n.sample(s,i,e.base+ho,ts);let c=r*256+t;a[c]=ts.x-bo-e.base,o[c]=_o[0]*4+_o[1]*ts.y}if(performance.now()>t&&r<17)return e.row++,!1}if(e.stage=4,e.row=0,performance.now()>t)return!1}let s=this.stageCoarse.image.data,c=O.toHalfFloat,l=c(ho),u=c(1);for(let n=e.row;n<oo;n++,e.row++){for(let e=n*256;e<(n+1)*256;e++)s[e*4]=c(a[e]),s[e*4+1]=c(o[e]),s[e*4+2]=l,s[e*4+3]=u;if(performance.now()>t&&n<17)return e.row++,!1}if(!this.upload(this.stageCoarse,so+e.slot*oo))return!1;if(i.key===e.key)for(let t of this.fine)Math.floor(t.key*64/256)===e.key&&(t.stale=!0);return i.key=e.key,i.xc=e.xc,i.base=e.base,i.age=0,i.ceil.set(a),i.soft.set(o),Xo[12+e.slot].set(e.xc,e.key,e.base,0),i.stale=!1,i.rows=e.rows,this.stats.coarseTiles++,!0}coarseAt(e,t,n){let r=Math.floor(t/256),i=(r%8+8)%8,a=this.coarse[i];if(a.key!==r)return null;let o=(e-a.xc)/10+128-.5,s=(t-r*256)/16+.5,c=Math.max(0,Math.min(254,Math.floor(o))),l=Math.max(0,Math.min(16,Math.floor(s))),u=Math.max(0,Math.min(1,o-c)),d=Math.max(0,Math.min(1,s-l)),f=l*256+c,p=a.ceil,m=a.soft;return n.x=a.base+(p[f]*(1-u)+p[f+1]*u)*(1-d)+(p[f+256]*(1-u)+p[f+256+1]*u)*d,n.y=(m[f]*(1-u)+m[f+1]*u)*(1-d)+(m[f+256]*(1-u)+m[f+256+1]*u)*d,n}stepFine(e,t){let n=128*ro,r=e.xc-n,i=e.xc+n,a=e.z0-io,o=e.z1+io,s=this.ter,c=this.obj,l=this.world.course,u=a-Math.max(0,-e.sun.sz)*ko-16,d=o+Math.max(0,e.sun.sz)*ko+16;if(e.stage===0){if(!this.rows(e,u,d,t))return!1;e.stage=1,e.row=0}if(e.stage===1){for(let n=Math.floor(u/64)+e.row;n<=Math.floor(d/64);n++,e.row++)if(!this.groundChunk(n,t))return!1;s.fit(e.sun,r,i,a,o,ko,Eo,Eo),e.stage=2,e.row=0}if(e.stage===2){for(let n=e.row;n<s.nb;n++,e.row++){let r=n*s.na;for(let e=0;e<s.na;e++)s.occ[r+e]=this.groundAt(s.cellX(e,n),s.cellZ(e,n));if(performance.now()>t)return e.row++,!1}e.stage=3}if(e.stage===3&&(s.sweep(),c.fit(e.sun,r,i,a,o,Oo,wo,To),e.stage=4,e.row=0,performance.now()>t))return!1;if(e.stage===4){let n=Math.floor((a+Math.min(0,e.sun.sz)*Oo)/64)-1,r=Math.floor((o+Math.max(0,e.sun.sz)*Oo)/64)+1;for(let i=n+e.row;i<=r;i++,e.row++){let n=this.casters;n.clear(),this.world.casters(i,n)||e.missing.push(i);let r=n.data;for(let e=0;e<n.n;e++){let t=e*9;r[t]===0?c.cone(r[t+1],r[t+2],r[t+3],r[t+4],r[t+5]):c.box(r[t+1],r[t+2],r[t+5],r[t+6],r[t+7],r[t+8],r[t+4])}if(performance.now()>t)return e.row++,!1}e.stage=5,e.row=0}if(e.stage===5){let n=!1,r=0;if(this.world.sites(e.z0-po,e.z1+po,(i,a)=>{if(n||r++<e.row)return;let o=this.siteCells.get(i.n);if(o&&o.geo===a||(o={geo:a,cells:null,job:new ls(i,a,l)},this.siteCells.set(i.n,o)),!o.cells){let e=performance.now(),r=o.job.step(t);if(this.stats.siteMs+=performance.now()-e,!r){n=!0;return}o.cells=r,o.job=null}let s=o.cells;for(let r=e.cell;r<s.length;r+=3)if(c.point(s[r],s[r+1],s[r+2]),r%12288==0&&performance.now()>t){e.cell=r+3,n=!0;return}e.cell=0,e.row++,e.sites.add(i.n)}),n)return!1;if(this.siteCells.size>24)for(let e of[...this.siteCells.keys()].slice(0,this.siteCells.size-24))this.siteCells.delete(e);if(e.stage=6,performance.now()>t)return!1}if(e.stage===6&&(c.sweep(),e.stage=7,e.row=0,performance.now()>t))return!1;if(e.stage===7){let n=this.stageFine.image.data,r=O.toHalfFloat;for(let i=e.row;i<ao;i++,e.row++){let a=e.z0+(i-1+.5)*io;for(let t=0;t<256;t++){let o=e.xc+(t+.5-128)*ro;s.sample(o,a,e.base+mo,ts);let l=ts.x-yo,u=_o[0]+_o[1]*ts.y,d=this.coarseAt(o,a,ns);d&&d.x>l&&(l=d.x,u=d.y);let f=Math.abs(t+.5-128),p=f<So?0:Math.min(1,(f-So)/(126-So));p>0&&d&&(l+=(d.x-l)*p,u+=(d.y-u)*p);let m=Math.max(e.base+mo,l-Co);c.sample(o,a,m,ts);let h=(i*256+t)*4;n[h]=r(Math.max(mo,l-e.base)),n[h+1]=r(u),n[h+2]=r(Math.max(m,ts.x-xo-40*p*p)-e.base),n[h+3]=r(go[0]+go[1]*ts.y)}if(performance.now()>t&&i<33)return e.row++,!1}if(e.stage=8,performance.now()>t)return!1}if(!this.upload(this.stageFine,e.slot*ao))return!1;let f=this.fine[e.slot],p=f.key===e.key;return f.key=e.key,f.xc=e.xc,f.base=e.base,p||(f.age=0),f.sites=e.sites,f.stale=!1,f.missing=e.missing,f.rows=e.rows,f.sz=e.sun.sz,Xo[e.slot].set(e.xc,e.key,e.base,p?Xo[e.slot].w:0),this.stats.fineTiles++,!0}upload(e,t){let n=this.renderer;if(!n)return!1;let r=performance.now();if(!this.atlas){let e=new Se(new Uint16Array(565248),256,552,ee,Ot);e.minFilter=je,e.magFilter=je,e.generateMipmaps=!1,e.needsUpdate=!0,n.initTexture(e),this.atlas=e,$o.uFarMap.value=e,this.stats.initMs=performance.now()-r,r=performance.now()}let i=e.image.data,a=e.image.width*e.image.height*4,o=n.getContext(),s=n.properties.get(this.atlas).__webglTexture;if(!s)return!1;n.state.bindTexture(o.TEXTURE_2D,s),n.state.pixelStorei(o.UNPACK_FLIP_Y_WEBGL,!1),n.state.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),n.state.pixelStorei(o.UNPACK_ALIGNMENT,4),n.state.pixelStorei(o.UNPACK_ROW_LENGTH,0),n.state.pixelStorei(o.UNPACK_SKIP_PIXELS,0),n.state.pixelStorei(o.UNPACK_SKIP_ROWS,0),o.texSubImage2D(o.TEXTURE_2D,0,0,t,e.image.width,e.image.height,o.RGBA,o.HALF_FLOAT,i,0),this.atlas.image.data.set(i.subarray(0,a),t*256*4);let c=performance.now()-r;return this.stats.uploadMs=Math.max(this.stats.uploadMs,c),this.stats.uploads.length<12&&this.stats.uploads.push(+c.toFixed(2)),!0}sample(e,t){let n=this.atlas;if(!n)return null;let r=Math.floor(t/64),i=(r%12+12)%12,a=this.fine[i],o,s,c,l;if(a.key===r&&Math.abs(e-a.xc)<127*1.1)o=128+(e-a.xc)/ro,s=i*ao+1+(t-r*64)/io,c=a.base,l=`fine `+r;else{let n=Math.floor(t/256),r=(n%8+8)%8,i=this.coarse[r];if(i.key!==n||Math.abs(e-i.xc)>1270)return null;o=128+(e-i.xc)/10,s=so+r*oo+1+(t-n*256)/16,c=i.base,l=`coarse `+n}let u=(Math.floor(s)*256+Math.floor(o))*4,d=n.image.data,f=O.fromHalfFloat;return{tile:l,terrain:c+f(d[u]),terrainSoft:f(d[u+1]),casters:c+f(d[u+2]),castersSoft:f(d[u+3]),base:c}}get pending(){let e=0,t=Math.floor(this.riderZ/64);for(let n=this.c0;n<=this.c1;n++){let r=this.fine[(n%12+12)%12];(r.key!==n||r.stale)&&!(n>t+Ro&&!this.laidOut(n))&&e++}for(let t=this.t0;t<=this.t1;t++){let n=this.coarse[(t%8+8)%8];(n.key!==t||n.stale)&&e++}return e}dispose(){this.atlas?.dispose(),this.atlas=null,$o.uFarMap.value=Yo}},ls=class{constructor(t,n,r){e(this,`course`,void 0),e(this,`stage`,0),e(this,`at`,0),e(this,`pos`,void 0),e(this,`index`,void 0),e(this,`verts`,void 0),e(this,`count`,void 0),e(this,`cy`,void 0),e(this,`sy`,void 0),e(this,`site`,void 0),e(this,`x0`,1/0),e(this,`x1`,-1/0),e(this,`z0`,1/0),e(this,`z1`,-1/0),e(this,`d`,1),e(this,`w`,0),e(this,`h`,0),e(this,`top`,new Float32Array),e(this,`bot`,new Float32Array),e(this,`out`,new Float32Array(3072)),e(this,`n`,0),this.course=r,this.site={...t};let i=n.getAttribute(`position`);this.pos=i.array,this.verts=i.count;let a=n.getIndex();this.index=a?a.array:null,this.count=a?a.count/3:i.count/3,this.cy=Math.cos(t.yaw),this.sy=Math.sin(t.yaw)}step(e){let t=this.pos;if(this.stage===0){for(;this.at<this.verts;this.at++){let n=t[this.at*3],r=t[this.at*3+2],i=n*this.cy+r*this.sy,a=n*this.sy-r*this.cy;if(i<this.x0&&(this.x0=i),i>this.x1&&(this.x1=i),a<this.z0&&(this.z0=a),a>this.z1&&(this.z1=a),!(this.at&1023)&&performance.now()>e)return this.at++,null}if(this.x0>this.x1)return new Float32Array;this.d=(this.x1-this.x0)*(this.z1-this.z0)>25e4?2:1,this.w=Math.ceil((this.x1-this.x0)/this.d)+1,this.h=Math.ceil((this.z1-this.z0)/this.d)+1,this.top=new Float32Array(this.w*this.h).fill(co),this.site.span&&!this.site.roof&&(this.bot=new Float32Array(this.w*this.h).fill(1e9)),this.stage=1,this.at=0}if(this.stage===1){let n=this.index;for(;this.at<this.count;this.at++){let r=this.at*3,i=(n?n[r]:r)*3,a=(n?n[r+1]:r+1)*3,o=(n?n[r+2]:r+2)*3,s=t[i],c=t[i+1],l=t[i+2],u=t[a]-s,d=t[a+1]-c,f=t[a+2]-l,p=t[o]-s,m=t[o+1]-c,h=t[o+2]-l,g=Math.max(Math.hypot(u,f),Math.hypot(p,h),Math.hypot(p-u,h-f),.5),_=Math.min(24,Math.ceil(g/this.d));for(let e=0;e<=_;e++)for(let t=0;t<=_-e;t++)this.add(s+(u*e+p*t)/_,c+(d*e+m*t)/_,l+(f*e+h*t)/_);if(!(this.at&15)&&performance.now()>e)return this.at++,null}this.stage=2,this.at=0}let n=this.site,r=this.course;for(;this.at<this.h;this.at++){let t=n.z+this.z0+(this.at+.5)*this.d,i=r.centerX(t),a=r.halfWidth(t)+.6,o=this.at*this.w;for(let e=0;e<this.w;e++){let s=this.top[o+e];if(s<=co)continue;let c=n.x+this.x0+(e+.5)*this.d;if(!(n.span&&!n.roof&&(Math.abs(c-i)<a&&s>r.ground(c,t)+2.5||this.bot[o+e]>r.ground(c,t)+2.5))){if(this.n+3>this.out.length){let e=new Float32Array(this.out.length*2);e.set(this.out),this.out=e}this.out[this.n++]=c,this.out[this.n++]=t,this.out[this.n++]=s}}if(performance.now()>e&&this.at<this.h-1)return this.at++,null}return this.top=new Float32Array,this.bot=new Float32Array,this.out.slice(0,this.n)}add(e,t,n){let r=Math.floor((e*this.cy+n*this.sy-this.x0)/this.d),i=Math.floor((e*this.sy-n*this.cy-this.z0)/this.d);if(r<0||i<0||r>=this.w||i>=this.h)return;let a=i*this.w+r,o=this.site.y+t;o>this.top[a]&&(this.top[a]=o),this.bot.length&&o<this.bot[a]&&(this.bot[a]=o)}},us={pushed:0,count:0,pos:new Float32Array(32),col:new Float32Array(32)},ds={uLocalPos:{value:us.pos},uLocalCol:{value:us.col},uLocalCount:{value:0},uLocalProps:{value:0}},fs={x:0,y:0,z:0},ps=new Float32Array(8),ms=new Uint8Array(8),hs=new Float32Array(8),gs=!1;function _s(e){gs=e,vs()}function vs(){ds.uLocalCount.value=us.count,ds.uLocalProps.value=gs?0:us.count}var ys=[];function bs(e){return ys.includes(e)||ys.push(e),()=>{let t=ys.indexOf(e);t>=0&&ys.splice(t,1)}}function xs(e=0,t=0,n=0){fs.x=e,fs.y=t,fs.z=n,us.pushed=0,us.count=0,ms.fill(0);for(let r=0;r<ys.length;r++)ys[r](e,t,n);vs()}function Ss(e,t,n,r,i,a,o,s=1){o>0&&s>0&&ws(e,t,n,r,i,a,o,s,-1)}function Cs(e,t,n,r,i,a,o,s=1){if(!(o>0)||!(s>0))return;let c=us,l=gs?1:2,u=0,d=-1;for(let e=0;e<c.count;e++)ms[e]&&(u++,(d<0||hs[e]<hs[d])&&(d=e));u<l?ws(e,t,n,r,i,a,o,s,-1,!0):(c.pushed++,d>=0&&s>hs[d]&&ws(e,t,n,r,i,a,o,s,d,!0))}function ws(e,t,n,r,i,a,o,s,c,l=!1){let u=us;c<0&&u.pushed++;let d=e-fs.x,f=t-fs.y,p=n-fs.z,m=Math.sqrt(d*d+f*f+p*p)-o,h=gs?4:8,g=c>=0?c:u.count;if(!(c>=0)){if(g>=h){g=-1;let e=m;for(let t=0;t<h;t++)ps[t]>e&&(e=ps[t],g=t);if(g<0)return}else u.count++}ps[g]=m,ms[g]=+!!l,hs[g]=s;let _=g*4;u.pos[_]=e,u.pos[_+1]=t,u.pos[_+2]=n,u.pos[_+3]=o,u.col[_]=r,u.col[_+1]=i,u.col[_+2]=a,u.col[_+3]=s,vs()}var Ts={uIceMirror:{value:new De(0,0,.3,5200)},tMirrorColor:{value:null},tMirrorDepth:{value:null},uMirrorVP:{value:new Xe}},Es=`
uniform vec4 uIceMirror;
uniform sampler2D tMirrorColor;
uniform sampler2D tMirrorDepth;
uniform mat4 uMirrorVP;
float mirrorLin(float d) { return uIceMirror.z * uIceMirror.w / (uIceMirror.w - d * (uIceMirror.w - uIceMirror.z)); }


vec3 iceMirror(vec3 sky, vec3 wp, vec3 rr, float lakeK) {
if (uIceMirror.x < 0.5) return sky;

if (uLakeMap.z > 0.0 && rr.z < -0.02 && lakeK < 1.0) {
vec2 buv = vec2(rr.x / -rr.z / uLakeMap.x * 0.5 + 0.5, rr.y / -rr.z / uLakeMap.y);



if (buv.y < 1.0 && buv.y > 0.0) sky = mix(sky, textureLod(uLakeSky, clamp(buv, vec2(0.002), vec2(0.998)), 0.0).rgb, 0.8 * uLakeMap.z * smoothstep(0.0, 0.1, 1.0 - buv.y) * smoothstep(0.0, 0.09, buv.y) * (1.0 - lakeK));
}
if (uIceMirror.x < 1.5 || uIceMirror.y < 0.5) {


vec3 tf = uFocus - wp;
if (lakeK < 0.5 && dot(tf.xz, tf.xz) < 90.0) {
vec2 rh = normalize(rr.xz + vec2(0.0001, 0.0));
float along = dot(tf.xz, rh);
float miss = abs(tf.x * rh.y - tf.z * rh.x);
float hb = along * rr.y / max(length(rr.xz), 0.05) - (tf.y - 0.9);
float wide = mix(0.46, 0.3, smoothstep(0.16, 0.3, hb)) * mix(1.0, 0.7, smoothstep(0.6, 1.0, hb));
float fig = (1.0 - smoothstep(wide * 0.55, wide * 1.2, miss)) * smoothstep(-0.08, 0.06, hb) * (1.0 - smoothstep(1.08, 1.32, hb)) * step(0.0, along);
vec3 figC = mix(vec3(0.42, 0.16, 0.07), vec3(0.018, 0.028, 0.075), smoothstep(0.14, 0.26, hb));
figC = mix(figC, vec3(0.62, 0.06, 0.03), smoothstep(0.76, 0.84, hb) * (1.0 - smoothstep(0.9, 0.98, hb)));
sky = mix(sky, figC, fig * 0.6);
}
return sky;
}






float stepLen = 0.12;
float t = 0.26;
float tPrev = 0.1;
bool front = true;
vec2 hitUv = vec2(-1.0);
float edge = 1.0;
for (int i = 0; i < 24; i++) {
vec4 c = uMirrorVP * vec4(wp + rr * t, 1.0);
if (c.w <= 0.05) break;
vec2 uv = c.xy / c.w * 0.5 + 0.5;
if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) break;
float raw = textureLod(tMirrorDepth, uv, 0.0).r;
bool behind = raw < 1.0 && c.w > mirrorLin(raw);
if (behind && front) {
float lo = tPrev;
float hi = t;
vec2 at = uv;
float gap = c.w - mirrorLin(raw);
for (int k = 0; k < 5; k++) {
float mid = 0.5 * (lo + hi);
vec4 cm = uMirrorVP * vec4(wp + rr * mid, 1.0);
vec2 um = cm.xy / max(cm.w, 0.05) * 0.5 + 0.5;
float rm = textureLod(tMirrorDepth, um, 0.0).r;
float gm = cm.w - mirrorLin(rm);
if (rm < 1.0 && gm > 0.0) { hi = mid; at = um; gap = gm; } else lo = mid;
}
if (gap < 0.12 + 0.06 * stepLen + 0.012 * c.w) {
hitUv = at;
break;
}
}
front = !behind;
tPrev = t;
t += stepLen;
stepLen *= 1.25;
}
if (hitUv.x < 0.0) {

vec4 c = uMirrorVP * vec4(rr, 0.0);
if (c.w > 0.0) {
vec2 uv = c.xy / c.w * 0.5 + 0.5;
if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0 && textureLod(tMirrorDepth, uv, 0.0).r >= 1.0) hitUv = uv;
}
}
if (hitUv.x >= 0.0) {
vec2 e = min(hitUv, 1.0 - hitUv);
edge = smoothstep(0.0, 0.06, min(e.x, e.y));

vec3 got = min(textureLod(tMirrorColor, hitUv, 0.0).rgb, vec3(1.6));
sky = mix(sky, got, edge * 0.9);
}
return sky;
}
`;function Ds(e,t,n,r,i,a){let o=Ts,s=e===2&&t!==null&&n!==null;o.uIceMirror.value.set(e,+!!s,i,a),o.tMirrorColor.value=s?t:null,o.tMirrorDepth.value=s?n:null,o.uMirrorVP.value.copy(r)}function Os(e,t,n){let r=Math.imul(e|0,668265261)^Math.imul(t|0,374761393)^Math.imul(n|0,2654435761);return r=Math.imul(r^r>>>15,2246822507),r=Math.imul(r^r>>>13,3266489909),((r^r>>>16)>>>0)/4294967296}var ks=(e,t)=>(e%t+t)%t;function As(e,t,n,r,i){let a=Math.floor(e),o=Math.floor(t),s=e-a,c=t-o;s=s*s*(3-2*s),c=c*c*(3-2*c);let l=ks(a,n),u=ks(a+1,n),d=ks(o,r),f=ks(o+1,r),p=Os(l,d,i),m=Os(u,d,i),h=Os(l,f,i),g=Os(u,f,i);return p+(m-p)*s+(h-p)*c+(p-m-h+g)*s*c}var js=(e,t,n)=>{let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)},Ms=5.6,Ns=11.2,Ps=56/Ms,Fs=56/Ns,Is=null;function Ls(){if(Is)return Is;Is=[];for(let e=0;e<Fs;e++)for(let t=0;t<Ps;t++){if(Os(t,e,11)>.9){Is.push(null);continue}let n=(Os(t,e,17)-.5)*.45;Is.push({u:(t+.25+.5*Os(t,e,12))*Ms,v:(e+.2+.6*Os(t,e,13))*Ns,half:2.4+1.4*Os(t,e,14),len:4.4+3.4*Os(t,e,15),tall:.4+.6*Os(t,e,16),ca:Math.cos(n),sa:Math.sin(n)})}return Is}function Rs(e,t){let n=Ls(),r=Math.floor(e/Ms),i=Math.floor(t/Ns),a=1;for(let o=-1;o<=1;o++)for(let s=-1;s<=1;s++){let c=r+s,l=i+o,u=n[ks(l,Fs)*Ps+ks(c,Ps)];if(!u)continue;let d=e-(u.u+(c-ks(c,Ps))*Ms),f=t-(u.v+(l-ks(l,Fs))*Ns),p=d*u.ca-f*u.sa,m=d*u.sa+f*u.ca,h=m>0?u.len*1.6:u.len*1.25,g=u.half*1.4,_=p/g*(p/g)+m/h*(m/h);if(_>=1)continue;let v=(1-_)*(1-_)*(1-_);a*=1-v*u.tall}let o=As(e/14,t/28,4,2,21)*.7+As(e/7,t/14,8,4,22)*.3;return(1-a)*.8+o*.35}function zs(e,t){return js(.36,.62,As(e/14,t/7,4,8,31)*.7+As(e/4,t/3.5,14,16,32)*.3)}function Bs(e,t){let n=e/14,r=t/14,i=9*n+As(n*1,r*3,1,3,41)*2.4+As(n*3,r*7,3,7,42)*.7,a=i-Math.floor(i),o=js(0,.84,a)*(1-js(.84,1,a)),s=ks(Math.floor(i),9),c=js(.3,.62,As(r*7+s*.37,s*1.7,7,9,43));return o*(.5+.5*As(n*5,r*4,5,4,44))*c}var Vs=class{constructor(t,n,r=null){e(this,`metres`,void 0),e(this,`height`,void 0),e(this,`more`,void 0),e(this,`h`,void 0),e(this,`extra`,void 0),e(this,`gu`,void 0),e(this,`gv`,void 0),e(this,`row`,0),e(this,`lo`,1/0),e(this,`hi`,-1/0),e(this,`slope`,1e-6),this.metres=t,this.height=n,this.more=r,this.h=new Float32Array(65536),this.extra=new Float32Array(65536),this.gu=new Float32Array(65536),this.gv=new Float32Array(65536)}get done(){return this.row>=512}rows(e,t=()=>performance.now()){let n=this.metres/256;for(;this.row<256;){let r=(this.row+.5)*n,i=this.row*256;for(let e=0;e<256;e++){let t=(e+.5)*n,a=this.height(t,r);this.h[i+e]=a,a<this.lo&&(this.lo=a),a>this.hi&&(this.hi=a),this.more&&(this.extra[i+e]=this.more(t,r))}if(this.row++,t()>e)return!1}let r=this.h,i=1/(2*n*Math.max(this.hi-this.lo,1e-6));for(;this.row<512;){let n=this.row-256,a=(n+1)%256*256,o=(n+256-1)%256*256,s=n*256;for(let e=0;e<256;e++){let t=(r[s+(e+1===256?0:e+1)]-r[s+(e===0?255:e-1)])*i,n=(r[a+e]-r[o+e])*i;this.gu[s+e]=t,this.gv[s+e]=n,this.slope=Math.max(this.slope,Math.abs(t),Math.abs(n))}if(this.row++,t()>e)return!1}return!0}pack(){this.done||this.rows(1/0);let e=Math.max(this.hi-this.lo,1e-6),t=new Uint8Array(262144),n=127.5/this.slope;for(let r=0;r<65536;r++)t[r*4]=(this.h[r]-this.lo)/e*255+.5,t[r*4+1]=127.5+this.gu[r]*n,t[r*4+2]=127.5+this.gv[r]*n,t[r*4+3]=Math.max(0,Math.min(1,this.extra[r]))*255+.5;return{data:t,slope:this.slope}}};function Hs(e){let t=new Se(e.data,256,256,ee,Qe);return t.wrapS=tt,t.wrapT=tt,t.magFilter=je,t.minFilter=ye,t.generateMipmaps=!0,t.anisotropy=4,t.flipY=!1,t.needsUpdate=!0,t}var Us=new Se(new Uint8Array([0,128,128,0]),1,1,ee,Qe);Us.needsUpdate=!0;var Ws={uReliefP:{value:Us},uReliefS:{value:Us},uRelief:{value:new De(0,1,1,1.1)},uReliefK:{value:new De(.8,.09,1.2,1)}};if(typeof location<`u`){let e=new URLSearchParams(location.search);if(e.has(`debug`)){let t=(e.get(`rk`)??``).split(`,`).map(Number),n=Ws.uReliefK.value;t.length===4&&t.every(e=>Number.isFinite(e))&&n.set(t[0],t[1],t[2],t[3]);let r=Number(e.get(`rg`));e.has(`rg`)&&Number.isFinite(r)&&(Ws.uRelief.value.w=r)}}var Gs=!1;function Ks(e){if(Gs||typeof window>`u`)return;Gs=!0;let t=new Vs(56,Rs,zs),n=new Vs(14,Bs),r=()=>typeof performance.getEntriesByName!=`function`||performance.getEntriesByName(`gs-first-frame`).length>0,i=(e=0)=>{e>0?setTimeout(()=>i(),e):typeof requestIdleCallback==`function`?requestIdleCallback(a,{timeout:500}):setTimeout(()=>a(null),60)};function a(a){if(!r())return i(250);let o=performance.now()+Math.min(4,a&&!a.didTimeout?Math.max(1,a.timeRemaining()):4);if(!e())return i(1e3);if(t.row<256){if(!t.rows(o))return i();let e=t.pack();return Ws.uReliefP.value=Hs(e),Ws.uRelief.value.x=1,Ws.uRelief.value.y=e.slope,i()}if(!e())return i(1e3);if(!n.rows(o))return i();let s=n.pack();Ws.uReliefS.value=Hs(s),Ws.uRelief.value.z=s.slope}i()}var V={uNoiseFrame:{value:0},uSunDir:{value:new D(0,1,0)},uSunColor:{value:new R(1,1,1)},uHemi:{value:new R(.5,.6,.9)},uRim:{value:new R(1,.8,.7)},uFog:{value:new R(1,.8,.8)},uFogNear:{value:60},uFogFar:{value:500},uLanternPos:{value:new D},uLanternColor:{value:new R(`#FFB45E`)},uLantern:{value:0},uLanternLow:{value:new De(0,0,0,0)},uTime:{value:0},uSnowLit:{value:new R(1,1,1)},uSnowShade:{value:new R(.6,.7,.9)},uSnowDeep:{value:new R(.4,.45,.8)},uSparkle:{value:1},uIceMood:{value:0},uGlazeCool:{value:0},uShadeTint:{value:new R(`#5868B8`)},uFocus:{value:new D},uFocusClear:{value:0},uSkyZenith:{value:new R(.2,.3,.6)},uSkyHorizon:{value:new R(1,.8,.7)},uShadowScale:{value:new kt(30,1/219)},uHazardDim:{value:1},uDiskDir:{value:new D(0,.2,-1).normalize()},uResults:{value:0},uTitleClear:{value:0},uGiftGlow:{value:0},uShadowK:{value:1},uHazardFog:{value:1},uDayK:{value:1},uCloudShadow:{value:0},uMist:{value:new kt(0,7)},uMistDeep:{value:0},uMistColor:{value:new R(1,1,1)},uFogFloor:{value:new kt(0,0)},uFogSun:{value:0},uMistDrift:{value:0},uSnowFx:{value:1},uSnowBands:{value:1},uAirFar:{value:new R(.5,.6,.9)},uAirCool:{value:new R(1,1,1)},uAir:{value:new De(1,.35,0,0)},uKey2:{value:new De(0,0,0,0)},uKey2Shade:{value:new R(.3,.2,.6)},uUnder:{value:new De(0,0,0,0)},uLampK:{value:.3},uLampAir:{value:0},uPoolSoft:{value:0},uPoolSilver:{value:new De(0,0,0,0)},uLeaf:{value:0},uLiftK:{value:new De(0,0,0,0)},uBounce:{value:new R(0,0,0)},uSkyUp:{value:new R(0,0,0)},uSkySide:{value:new R(0,0,0)},...ds,...qs(),...$o};function qs(){return{uPoster:{value:new De(0,0,0,0)},uPosterShade:{value:new De(0,0,0,0)},uPosterSnow:{value:new De(0,0,0,0)}}}var Js={shafts:0,place:1,light:new R(1,1,1),shade:new R(.1,.12,.3),foot:0,vignette:0},Ys=!0,Xs=0,Zs=0;function Qs(e){Ys=e,V.uCloudShadow.value=e?Xs:0,V.uSnowFx.value=+!!e,V.uMistDrift.value=e?Zs:0,_s(!e),At(!e),V.uPoster.value.x=+!e,$s&&nc($s)}var $s=null,ec=new R,tc=new R;function nc(e){$s=e;let t=e.lift,n=Math.max(e.sunColor.r,e.sunColor.g,e.sunColor.b,.001),r=V.uDayK.value;ec.setRGB(.85+.15*e.sunColor.r/n,.85+.15*e.sunColor.g/n,.85+.15*e.sunColor.b/n),ec.lerp(e.sunColor,1-r).multiply(e.snowLit).multiplyScalar(.88*(1-.06*r)),tc.copy(e.snowShade).lerp(e.snowDeep,.2);let i=V.uBounce.value.copy(tc).lerp(ec,t.sun);e.key2.k>0&&i.lerp(tc.copy(e.key2.color).multiplyScalar(.7),Math.min(.4,e.key2.k*.32)),i.multiply(t.tint),V.uSkyUp.value.copy(e.skyMid??e.skyZenith).lerp(e.skyZenith,.35).lerp(e.hemiSky,.4),V.uSkySide.value.copy(e.skyHorizon).lerp(e.fog,.3).lerp(V.uSkyUp.value,.55).multiply(e.air.cool);let a=V.uUnder.value;if(a.set(e.under.color.r,e.under.color.g,e.under.color.b,e.under.k),Ys)V.uLiftK.value.set(t.bounce,t.sky,t.through,t.sheen);else{V.uLiftK.value.set(0,0,0,0);let e=t.bounce*.55;if(e>0){let t=a.x*a.w+i.r*e,n=a.y*a.w+i.g*e,r=a.z*a.w+i.b*e,o=Math.max(t,n,r,1e-4);a.set(t/o,n/o,r/o,o)}}}var rc={uBestZ:{value:0},uBestX:{value:0},uBestHW:{value:0},uBestK:{value:0},uBestWave:{value:0},uBestC:{value:new R(x)},uFriendZ:{value:0},uFriendX:{value:0},uFriendHW:{value:0},uFriendC:{value:new R(b)},uBandPx:{value:1}},ic={uRockLit:{value:new R(.5,.45,.55)},uRockShade:{value:new R(.2,.18,.28)},uRockDeep:{value:new R(.1,.09,.16)},uRockLedge:{value:new R(1,1,1)},uRockGlow:{value:new R(0,0,0)},uRockStyle:{value:new De(1.35,3.6,0,.1)}},ac={uLakeSky:{value:null},uLakeMap:{value:new D(3.7,1.2,0)},uLakeTrees:{value:new R(.05,.2,.2)},uGroundTime:{value:0}},oc={summit:{lit:`#94889E`,shade:`#3C3654`,deep:`#25213A`,ledge:`#FFFFFF`,style:[1.35,3.6,0,.1]},fang:{lit:`#8FCDF2`,shade:`#1B4A9E`,deep:`#071A58`,ledge:`#D6ECFF`,style:[2.4,9.5,1,0]},volcano:{lit:`#43383F`,shade:`#17131A`,deep:`#0B0910`,ledge:`#7A7076`,style:[1.5,6.5,2,0]},cone:{lit:`#94868C`,shade:`#4A3E4C`,deep:`#2A2230`,ledge:`#AEA4B6`,style:[1.2,2.5,3,.02]}};function sc(e){let t=oc[e.massif.peak]??oc.summit,n=e.snowLit.r*.3+e.snowLit.g*.59+e.snowLit.b*.11,r=.3+.7*Math.min(1,n);if(ic.uRockLit.value.set(t.lit).multiplyScalar(r),ic.uRockShade.value.set(t.shade).lerp(e.snowDeep,.18).multiplyScalar(.5+.5*r),ic.uRockDeep.value.set(t.deep).multiplyScalar(.5+.5*r),ic.uRockLedge.value.set(t.ledge).multiplyScalar(t.style[2]===3?r:1),ic.uRockGlow.value.copy(e.accentProp).multiplyScalar(e.massif.lava>0?1.1:0),t.style[2]===1){ic.uRockGlow.value.setRGB(.04,.38,.62).multiplyScalar(.3+.32*Math.min(1,e.lamps));let t=Math.min(1,e.hazardDim/.78);ic.uRockLit.value.multiplyScalar(t*t),ic.uRockShade.value.multiplyScalar(t*t),ic.uRockDeep.value.multiplyScalar(t)}ic.uRockStyle.value.set(...t.style),ac.uLakeTrees.value.copy(e.tallDark).lerp(e.tall,.35).multiplyScalar(.8)}var cc=.2;function lc(e){let t=jt(e);sc(t),V.uSunDir.value.copy(t.sunDir),V.uSunColor.value.copy(t.sunColor),V.uHemi.value.copy(t.hemiSky),V.uRim.value.copy(t.rim),V.uFog.value.copy(t.fog),V.uFogNear.value=t.fogNear,V.uFogFar.value=t.fogFar,V.uLantern.value=t.lantern?1:t.lanternGlow,Xs=t.clouds.shadow,V.uCloudShadow.value=Ys?Xs:0,V.uSnowLit.value.copy(t.snowLit),V.uSnowShade.value.copy(t.snowShade).lerp(t.snowDeep,cc*t.shadowK),V.uSnowDeep.value.copy(t.snowDeep),V.uSparkle.value=t.sparkle,V.uIceMood.value=t.ice,V.uGlazeCool.value=t.glazeCool,V.uShadeTint.value.copy(t.snowShade).lerp(t.snowDeep,.5),V.uSkyZenith.value.copy(t.skyMid??t.skyZenith).lerp(t.skyZenith,.5),V.uSkyHorizon.value.copy(t.skyHorizon),V.uHazardDim.value=t.hazardDim,V.uDiskDir.value.copy(t.diskDir),V.uGiftGlow.value=t.giftGlow,V.uShadowK.value=t.shadowK,V.uHazardFog.value=t.hazardFog;let n=(t.snowLit.r*.3+t.snowLit.g*.59+t.snowLit.b*.11-.7)/.25,r=Math.max(0,Math.min(1,n));V.uDayK.value=r*r*(3-2*r);let i=Math.max(0,Math.min(1,(260-t.fogFar)/110));t.mist?V.uMistColor.value.copy(t.mist).lerp(t.fog,.3):V.uMistColor.value.copy(t.fog).lerp(t.skyHorizon,.35).lerp(t.snowLit,.25*V.uDayK.value),V.uMist.value.set((t.mist?.5+.3*t.mistK:.58)*(1-.5*i),5+4*i+3*t.atmo.drift*(t.mist?1:.4)),V.uMistDeep.value=+(t.massif.seaOcean>0),V.uSnowBands.value=t.massif.seaOcean>0?.3:1,Zs=t.atmo.drift,V.uMistDrift.value=Ys?Zs:0,V.uFogSun.value=(.2+.4*V.uDayK.value)*(1-.6*i)*t.air.scatter*Math.min(1,.25+.75*t.sunDisc),V.uAirFar.value.copy(t.air.far),V.uAirCool.value.copy(t.air.cool),V.uAir.value.set(1,t.air.low*(1-.7*i),0,0),V.uKey2.value.set(t.key2.color.r,t.key2.color.g,t.key2.color.b,t.key2.k),V.uKey2Shade.value.copy(t.key2.shade),V.uLampK.value=t.lamps,V.uLampAir.value=t.lampAir,V.uPoolSoft.value=t.poolSoft,V.uPoolSilver.value.set(t.poolSilver.color.r,t.poolSilver.color.g,t.poolSilver.color.b,t.poolSilver.k),V.uLeaf.value=t.leaf;let a=t.poster;V.uPoster.value.set(V.uPoster.value.x,a.rim,a.hero,a.edge),V.uPosterShade.value.set(a.shadow.r,a.shadow.g,a.shadow.b,a.shadowK),V.uPosterSnow.value.set(a.steps,a.soft,0,0),Js.shafts=t.grade.shafts*a.shafts,Js.place=a.shafts;let o=t.sunColor,s=Math.max(o.r,o.g,o.b,.001);Js.light.setRGB(o.r/s,o.g/s,o.b/s).lerp(t.clouds.rim,.3),Js.shade.copy(t.snowDeep).lerp(t.snowShade,.35).lerp(a.shadow,.5).multiplyScalar(.55),Js.foot=a.foot,Js.vignette=a.vignette,nc(t)}var uc=`
uniform float uNoiseFrame;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uHemi;
uniform vec3 uRim;
uniform vec3 uFog;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uLanternPos;
uniform vec3 uLanternColor;
uniform float uLantern;
uniform vec4 uLanternLow;
uniform float uTime;
uniform vec3 uShadeTint;
uniform vec3 uDiskDir;
uniform vec3 uAirFar;
uniform vec3 uAirCool;
uniform vec4 uAir;
uniform vec4 uKey2;
uniform vec3 uKey2Shade;
uniform vec4 uUnder;
uniform float uLampK;
uniform float uLampAir;
uniform float uPoolSoft;
uniform vec4 uPoolSilver;
uniform float uLeaf;
uniform vec4 uLocalPos[8];
uniform vec4 uLocalCol[8];
uniform float uLocalCount;
uniform float uLocalProps;

uniform vec4 uLiftK;
uniform vec3 uBounce;
uniform vec3 uSkyUp;
uniform vec3 uSkySide;

/** The sky's fill and the snow's bounce on a surface of colour lit facing n, laid on col (the key's
*  picture of it) mostly on its shade side (t is how much of the key it takes). The sky is a light of its
*  own: its bright half stands opposite the key and high, so on the shade side a face turned up and back
*  toward the lens is lighter and bluer than one turned across the slope, and the side toward the key
*  darkest: the shade gets three values where it had one. What faces down and sideways takes the bounce.
*  What it adds is the surface's own colour lit, never a wash: the fill's own hue is half held back, so a
*  plum lacquer stays plum and the navy navy; a dark surface takes a quarter of it (ink, basalt, trunks and
*  the coat are the frame's darks, its spine); and the shade side's own flat value gives back about what
*  the fill puts in, so it gains form, not milk. The lit side is left as the key draws it. */
vec3 liftFill(vec3 col, vec3 lit, vec3 n, float t) {
if (uLiftK.x + uLiftK.y <= 0.0) return col;
vec3 skyDir = normalize(vec3(-uSunDir.x, 0.9, -uSunDir.z));
float sky = clamp(0.5 + 0.5 * dot(n, skyDir), 0.0, 1.0);
sky *= sky;
float ground = smoothstep(0.3, -0.9, n.y);
vec3 skyC = mix(uSkySide, uSkyUp, smoothstep(-0.3, 0.6, n.y));
vec3 fill = skyC * (sky * uLiftK.y) + uBounce * (ground * uLiftK.x);
fill = mix(vec3(dot(fill, vec3(0.2126, 0.7152, 0.0722))), fill, 0.5);
float shadeK = 1.0 - 0.75 * t;
float litL = dot(lit, vec3(0.2126, 0.7152, 0.0722));
float give = 0.24 * smoothstep(0.02, 0.2, litL);
return col * (1.0 - give * (1.0 - t) * min(uLiftK.x + uLiftK.y, 1.0)) + lit * fill * (shadeK * mix(0.25, 1.0, smoothstep(0.03, 0.25, litL)));
}

/** How much of the key light comes through a thin surface facing n, seen from v, when the key is behind
*  it: through a face turned from the light, where it is thinnest (thin, 0 at a face seen square on, 1 at
*  its outline), so it gathers at the rim and a big face keeps its shade plane (the critic: lit across
*  the whole of it, a canopy went to one value and an ice rib lost its plane). A cheap translucency: the
*  light's direction bent by the normal. 0 on Low. */
float liftThrough(vec3 n, vec3 v, float thin) {
if (uLiftK.z <= 0.0) return 0.0;
float bent = clamp(dot(v, -normalize(uSunDir + n * 0.45)), 0.0, 1.0);
return uLiftK.z * bent * bent * bent * (0.1 + 0.9 * thin);
}


/** The local lights (lights.ts: lamps, windows, lantern gates, lava, fireworks) on a surface at wp facing
*  n, as light to multiply the surface's own colour by. Each falls off smoothly to nothing at its radius
*  (no spike at the lamp, no edge on the snow) and wraps a third of the way round a form. count is how
*  many this surface takes: the loop stops there, so a frame with no lamp near costs one compare. */
vec3 localLight(vec3 wp, vec3 n, float count) {
vec3 acc = vec3(0.0);
for (int i = 0; i < 8; i++) {
if (float(i) >= count) break;
vec4 lp = uLocalPos[i];
vec3 d = lp.xyz - wp;
float d2 = dot(d, d);
float q = d2 / (lp.w * lp.w);
if (q < 1.0) {
float a = 1.0 - q;
float ndl = dot(n, d) * inversesqrt(max(d2, 1e-4));

acc += uLocalCol[i].rgb * (uLocalCol[i].a * a * a * (0.35 + 0.65 * max(ndl, 0.0) + uLiftK.x * max(-n.y, 0.0)));
}
}
return acc * uLampK;
}

/** Round 8, the hours lane: a lamp's pool on the snow as Lanternfall paints it (ART.md 15: lilac snow with a
*  silver lit side, never a gold floor). The light lane added each pool's marigold to the lilac snow, and three
*  critics read the darker road that made the pools strong as a peach or gold floor. Here a pool keeps the snow's
*  own lilac and lifts its value toward silver (uPoolSilver.rgb, as far as uPoolSilver.w), and the lamp's own hue
*  is laid only at its heart, so the marigold is the lamp and a small warm core under it. L is localLight's sum
*  at this point; painted (Low) gives the same pool in flat values: a silver disc and a smaller warm heart, the
*  poster's painted pool, never a stain of the lamp's colour across the snow. */
vec3 silverPool(vec3 col, vec3 L, float painted) {
float li = max(L.r, max(L.g, L.b));
vec3 hue = L / max(li, 1e-4);
float lift;
float heart;
if (painted > 0.5) {

lift = smoothstep(0.03, 0.09, li) * 0.32 + smoothstep(0.2, 0.32, li) * 0.26;
heart = smoothstep(0.6, 0.72, li) * 0.32;
} else {


lift = smoothstep(0.08, 0.6, li) * 0.8;
heart = smoothstep(0.35, 1.1, li) * min(li, 1.4) * 0.55;
}
vec3 c = mix(col, max(col, uPoolSilver.rgb), lift * uPoolSilver.w);
return c + hue * heart;
}

vec3 toonLightK(vec3 lit, vec3 shade, vec3 n, vec3 v, float shadow, float rimK) {
float ndl = dot(n, uSunDir);
float t = smoothstep(-0.12, 0.42, ndl) * mix(0.18, 1.0, shadow);
vec3 col = mix(shade, lit * uSunColor, t);
col += uHemi * 0.07 * (0.5 + 0.5 * n.y);


col += (lit * 0.8 + 0.03) * uUnder.rgb * (uUnder.a * smoothstep(0.55, -0.7, n.y));

col = liftFill(col, lit, n, t);
float fres = 1.0 - clamp(dot(n, v), 0.0, 1.0);
fres = fres * fres * fres;
col += uRim * fres * rimK * (0.35 + 0.65 * t);
return col;
}

vec3 toonLight(vec3 lit, vec3 shade, vec3 n, vec3 v, float shadow) {
return toonLightK(lit, shade, n, v, shadow, 0.3);
}

vec3 lanternLight(vec3 col, vec3 base, vec3 wp, vec3 n) {
if (uLantern <= 0.0) return col;
vec3 d = uLanternPos - wp;
float dist = length(d);
float att = clamp(1.0 - dist / 34.0, 0.0, 1.0);
att *= att * uLantern * 1.3;


att *= 1.0 - 0.6 * uLanternLow.w * (1.0 - smoothstep(1.2, 3.2, length(wp - uLanternLow.xyz)));
float ndl = max(dot(n, d / max(dist, 0.001)), 0.0) * 0.75 + 0.25;


float whiteB = smoothstep(0.55, 0.85, min(base.r, min(base.g, base.b)));
vec3 lit = col + base * uLanternColor * att * ndl * 1.7 * (1.0 - 0.6 * whiteB);





vec3 dl = wp - uLanternLow.xyz;
float fill = uLanternLow.w * (1.0 - smoothstep(0.12, 1.0, dl.y)) * step(-0.4, dl.y) * (1.0 - smoothstep(0.9, 1.9, length(dl.xz)));
vec3 lampC = mix(vec3(dot(uLanternColor, vec3(0.2126, 0.7152, 0.0722))), uLanternColor, 0.66);
lit += (base * 0.45 + 0.09) * lampC * fill * (0.6 + 0.4 * clamp(0.5 - 0.5 * n.y, 0.0, 1.0)) * uLantern;



float hiB = max(base.r, 0.001);
float warmK = smoothstep(0.55, 0.85, (base.r - max(base.g, base.b)) / hiB) * smoothstep(0.05, 0.4, att * ndl + fill * 0.5);
return mix(lit, base / hiB * lit.r, warmK);
}

uniform vec2 uMist;
uniform float uMistDeep;
uniform vec3 uMistColor;
uniform vec2 uFogFloor;
uniform float uFogSun;
uniform float uMistDrift;

/** How much of the low mist lies over a point d metres from the lens: it settles on the course's floor
*  (uFogFloor) and thins with height above it, and it only gathers with distance, so the rider and the
*  snow round it always stay clear. */
float mistNoise(vec2 p) {
vec2 i = floor(p);
vec2 f = fract(p);
f = f * f * (3.0 - 2.0 * f);



vec4 px = fract((i.x + vec4(0.0, 1.0, 0.0, 1.0)) * 0.1031);
vec4 py = fract((i.y + vec4(0.0, 0.0, 1.0, 1.0)) * 0.1031);
vec4 d = px * (py + 33.33) + py * (px + 33.33) + px * (px + 33.33);
vec4 h = fract(((px + d) + (py + d)) * (px + d));
return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
}
float mistAt(vec3 wp, float d) {
float h = wp.y - (uFogFloor.x + uFogFloor.y * wp.z);
float m = uMist.x * exp(-max(h, 0.0) / max(uMist.y, 0.5)) * smoothstep(18.0, 120.0, d);

m *= 1.0 - uMistDeep * smoothstep(-30.0, -160.0, h);
if (uMistDrift > 0.0) {



vec2 q = wp.xz * 0.034 + vec2(uTime * 0.11, uTime * 0.045);
float n = mistNoise(q) * 0.65 + mistNoise(q * 2.3 + vec2(3.1, -uTime * 0.05)) * 0.35;
m *= mix(1.0, 0.25 + 0.75 * n, uMistDrift);
}
return m;
}

/** The air's colour along a sight line, d metres out (round 7: aerial perspective in hue, not only in
*  value). Near, it is the mood's fog; with distance it turns to the far plane's colour (uAirFar: the
*  mountain's blue, or its own air). Toward the sun's disc it glows with the sun's scatter, a tight
*  glow round the disc and a broad one across that side of the sky; away from the sun it cools. */
vec3 fogColor(vec3 dir, float d) {
vec3 c = mix(uFog, uAirFar, smoothstep(uFogFar * 0.3, uFogFar * 1.5, d) * uAir.x);
float sd = dot(dir, uDiskDir);
float fwd = pow(max(sd, 0.0), 6.0) + 0.3 * max(sd, 0.0) * max(sd, 0.0);
c = mix(c, max(c, uSunColor * 0.94), min(fwd * uFogSun, 0.85));
return c * mix(vec3(1.0), uAirCool, max(-sd, 0.0) * 0.7);
}

/** How much of the air lies between the lens and a point d metres out: the mood's distance fog, and
*  the air below the course's own floor lying thicker (uAir.y), so a valley and what stands in it gather
*  haze well before the run ahead or a crest at the same distance does. (Below the floor, not below the
*  lens: the whole run ahead is below the lens.) */
float fogAmount(vec3 wp, float d) {
float f = smoothstep(uFogNear, uFogFar, d);
float h = wp.y - (uFogFloor.x + uFogFloor.y * wp.z);
float low = smoothstep(-12.0, -190.0, h) * smoothstep(uFogNear * 0.7, uFogFar * 0.55, d);
return 1.0 - (1.0 - f) * (1.0 - uAir.y * 0.7 * low);
}

/** Round 8 (V5, the light lane): the air takes a lamp's colour near it. Only the materials that already read the
*  local lights (the snow and the shared toon model, LAMP_AIR) draw it: in every other program that fogs (the
*  mid-ground, the village, life, the gates) the lights' two vec4 arrays were compiled out, and naming them here made
*  them live, so three re-sent them at each material change, about five uniform4fv calls a Low frame (glcount.js;
*  notes/r8-perf.md, never a uniform array of vectors in a shared material). Each local light the props take (none on
*  Low) hangs a haze of its own hue round it, and a sight line d metres long in dir gathers what it passes
*  through: an inverse-square haze whose integral along the line is closed (two atans), normalised so a line
*  through the light's heart across its whole breadth gathers 1, and cut off at the light's reach so a frame is
*  never washed by a lamp beside it. A light the lens stands inside (the ones that ride with the rider) gives
*  little, so the hero is never seen through a fog of its own light. */
#ifdef LAMP_AIR
vec3 lampAir(vec3 dir, float d) {
vec3 acc = vec3(0.0);
if (uLampAir <= 0.0) return acc;
for (int i = 0; i < 8; i++) {
if (float(i) >= uLocalProps) break;
vec4 lp = uLocalPos[i];
vec3 rel = lp.xyz - cameraPosition;
float b = dot(rel, dir);
float r2 = dot(rel, rel);
float h2 = max(r2 - b * b, 0.0);
float s = lp.w * 0.3;
float H = sqrt(h2 + s * s);
float g = s * (atan((d - b) / H) + atan(b / H)) / (3.14159 * H);
g *= max(1.0 - h2 / (lp.w * lp.w), 0.0) * smoothstep(0.5, 1.2, sqrt(r2) / lp.w);
acc += uLocalCol[i].rgb * (uLocalCol[i].a * max(g, 0.0));
}
return acc * (uLampK * uLampAir);
}
#endif

vec3 fogged(vec3 col, vec3 wp) {
vec3 dv = wp - cameraPosition;
float d = length(dv);
float f = fogAmount(wp, d);
#ifdef DEEP_CLEAR



f *= 1.0 - 0.9 * smoothstep(-30.0, -160.0, wp.y - (uFogFloor.x + uFogFloor.y * wp.z)) * (1.0 - smoothstep(2500.0, 6000.0, d));
#endif
col = mix(col, uMistColor, mistAt(wp, d) * (1.0 - f));
vec3 dir = dv / max(d, 0.001);
#ifdef LAMP_AIR
return mix(col, fogColor(dir, d), f) + lampAir(dir, d);
#else
return mix(col, fogColor(dir, d), f);
#endif
}

float hash13(vec3 p) {
p = fract(p * 0.1031);
p += dot(p, p.zyx + 31.32);
return fract((p.x + p.y) * p.z);
}
/** Round 10 (the smooth2 lane): hash13 at a lattice cell's four corners, (i), (i + x), (i + y), (i + x + y), with z 0,
*  hash13's own steps on each lane of a vec4 (z's fract is 0, so its terms drop out of the dot). The same values to a
*  rounding; the D3D compiler, which inlines every call of a shader's noise, gets a quarter of the instructions for
*  them, and the snow (43 value noises) compiles a fifth sooner (notes/r10-smooth2.md). */
vec4 hash13x4(vec2 i) {
vec4 px = fract((i.x + vec4(0.0, 1.0, 0.0, 1.0)) * 0.1031);
vec4 py = fract((i.y + vec4(0.0, 0.0, 1.0, 1.0)) * 0.1031);
vec4 d = px * 31.32 + py * (py + 31.32);
return fract(((px + d) + (py + d)) * d);
}
/** Round 10: hash13(vec3(c, z.x)) and hash13(vec3(c, z.y)) side by side, as hash13x4 (the cell's x and y shared). */
vec2 hash13z2(vec2 c, vec2 z) {
vec2 q = fract(c * 0.1031);
vec2 pz = fract(z * 0.1031);
vec2 d = q.x * (pz + 31.32) + q.y * (q.y + 31.32) + pz * (q.x + 31.32);
return fract(((q.x + d) + (q.y + d)) * (pz + d));
}
${Jo}
`,dc=`
float lanternPool(vec2 p, vec4 low) {
float d = length(p - low.xz) / mix(0.6, 1.0, low.w);
return exp(-d * d * 0.62) * (1.0 - smoothstep(1.7, 2.3, d)) * low.w;
}
vec3 lanternLamp(vec3 lanternColor) {

return mix(vec3(dot(lanternColor, vec3(0.2126, 0.7152, 0.0722))), lanternColor, 0.66);
}
`,fc=`
uniform vec4 uPoster;
uniform vec4 uPosterShade;
uniform vec4 uPosterSnow;


#ifndef POSTER_ON
#define POSTER_ON uPoster.x
#endif
/** The snow's light in a poster's flat values: shade to lit in uPosterSnow.x steps (2: shade, a middle and lit),
*  each edge a short soft ramp uPosterSnow.y wide, so a slope reads as shapes of light and shade rather
*  than an airbrushed fall-off. */
float posterValue(float t) {
if (POSTER_ON <= 0.0 || uPosterSnow.x < 0.5) return t;
float q = clamp(t, 0.0, 1.0) * uPosterSnow.x;
return (floor(q) + smoothstep(0.5 - uPosterSnow.y, 0.5 + uPosterSnow.y, fract(q))) / uPosterSnow.x;
}
vec3 posterRim(vec3 col, vec3 base, vec3 n, vec3 v, float shadow, float k, float hero) {
if (POSTER_ON <= 0.0) return col;
float edge = 1.0 - clamp(dot(n, v), 0.0, 1.0);

float facing = smoothstep(-0.15, 0.35, dot(n, uSunDir));
float behind = smoothstep(0.0, 0.6, dot(-v, uSunDir));
float side = max(facing, behind * 0.85);



float from = mix(0.64, 0.48, hero);
float band = smoothstep(from, from + mix(0.1, 0.07, hero), edge) * mix(side, 0.6 + 0.4 * side, hero);
vec3 keyC = uSunColor / max(max(uSunColor.r, uSunColor.g), max(uSunColor.b, 0.001));
vec3 rimC = mix(uRim, keyC, mix(0.65, side, hero));
float hiB = max(base.r, 0.001);
float warm = smoothstep(0.5, 0.8, (base.r - max(base.g, base.b)) / hiB);
rimC = mix(rimC, base / hiB * 1.08, warm);
float amt = band * mix(0.5, 1.0, shadow) * clamp(k * mix(uPoster.y, uPoster.z, hero) * mix(2.2, 3.0, hero), 0.0, 1.0);
return mix(col, max(col, rimC), amt);
}
float posterShadow(float s) {
if (POSTER_ON <= 0.0) return s;
return mix(s, smoothstep(0.38, 0.62, s), uPoster.w);
}
vec3 posterShade(vec3 shade, float s) {
if (POSTER_ON <= 0.0) return shade;
return mix(shade, uPosterShade.rgb, uPosterShade.w * (1.0 - s));
}
`,pc=`
#include <common>
#include <shadowmap_pars_vertex>
`,mc=`
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
`,hc=`
#include <beginnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <project_vertex>
#include <worldpos_vertex>
#include <shadowmap_vertex>
vec4 wp4 = vec4(transformed, 1.0);
vec3 nrm = objectNormal;
#ifdef USE_INSTANCING
wp4 = instanceMatrix * wp4;
nrm = mat3(instanceMatrix) * nrm;
#endif
wp4 = modelMatrix * wp4;
vWorldPos = wp4.xyz;
vNormalW = normalize(mat3(modelMatrix) * nrm);
`;function gc(){return T.clone(B.lights)}var _c=`




const float CORDUROY_RIB = 0.0;
/** Round 8, second attempt (snowrelief.ts): the relief's height in metres, powder's pillows and the sastrugi. */

#define RELIEF_PILLOW uReliefK.x
#define RELIEF_SASTRUGI uReliefK.y
/** The slope of the light the relief is drawn by: the key's own bearing, never higher than about 18 degrees, as a
*  painter lowers the light to model a form (under a high noon sun a pillow was barely there). */
const float RELIEF_TAN = 0.32;
/** Value noise with its gradient (value, d/dx, d/dy) in one pass, on vnoise's own lattice. */
vec3 vnoiseD(vec2 p) {
vec2 i = floor(p);
vec2 f = fract(p);
vec2 u = f * f * (3.0 - 2.0 * f);
vec2 du = 6.0 * f * (1.0 - f);
vec4 h = hash13x4(i);
float a = h.x;
float b = h.y;
float c = h.z;
float d = h.w;
float k = a - b - c + d;
return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, du * (vec2(b - a, c - a) + k * u.yx));
}
/** Powder laid by the wind in soft pillows, a metre or two across the wind and two or three times that along
*  it, lying as the ripples do (about 30 degrees off the fall line, so never converging like speed lines): x
*  how high (0 a hollow, 1 a crest), yz its slope per metre of world x and z. */
vec3 snowPillows(vec2 p) {
const vec2 RA = vec2(0.866, 0.5);
const vec2 RB = vec2(-0.5, 0.866);
vec2 q = vec2(dot(p, RA), dot(p, RB));
vec3 a = vnoiseD(q * vec2(0.62, 0.24) + vec2(3.7, 1.3));
vec3 b = vnoiseD(q * vec2(1.45, 0.6) + vec2(11.3, 5.9));
vec2 g = a.yz * vec2(0.62, 0.24) * 0.7 + b.yz * vec2(1.45, 0.6) * 0.3;
return vec3(a.x * 0.7 + b.x * 0.3, RA * g.x + RB * g.y);
}
/** A groomed lane: the groomer's swaths 4.3 m wide down the lane, each a soft value step of its own (never an
*  edge: long straight lines down the fall line read as speed lines, ART.md 4), and corduroy ribs 30 cm apart
*  lying across the fall line, as on a leap's landing. across is metres across the lane (the corridor's own
*  lateral), z metres along, fw metres a pixel spans along the run, sunZ the sun's side along it (-1 behind the
*  lens .. 1 ahead). x: the rib's light (the face turned to the sun lit, the other in its own shade; with the sun
*  square across the run the troughs alone read), y: the swath's step (-1..1), z: unused, w: how much of the ribs
*  shows (they go before they could alias into dune bands). */
vec4 corduroy(float across, float z, float fw, float sunZ) {
float swh = vnoise(vec2(across / 4.3, 3.7)) * 2.0 - 1.0;

float ph = fract(z / 0.3 + 0.37 * floor(across / 4.3 + 0.5));
float face = sin(6.2831853 * ph);
float trough = smoothstep(0.25, 0.5, abs(ph - 0.5)) - 0.5;
float lit = sign(face * sunZ) * pow(abs(face * sunZ), 0.6) - trough * 0.55;
return vec4(lit, swh, 0.0, 1.0 - smoothstep(0.12, 0.28, fw / 0.3));
}
/** The snow's grain under the lens, painted: a stipple of small dabs lying along the wind, each a step lighter,
*  level or darker than the snow and tilted its own way. x the step (-1, 0, 1), yz the dab's tilt (its normal's
*  world xz), w how much of a dab covers this point. */
vec4 snowGrain(vec2 p) {
const vec2 RA = vec2(0.866, 0.5);
vec2 q = vec2(dot(p, RA), dot(p, vec2(-RA.y, RA.x))) * vec2(11.0, 3.4);
vec2 c = floor(q);
vec2 f = fract(q) - 0.5;
float h = hash13(vec3(c, 37.0));
vec2 o = hash13z2(c, vec2(5.3, 8.9)) - 0.5;
float m = 1.0 - smoothstep(0.2, 0.4, length(f - o * 0.34));
return vec4(h < 0.36 ? -1.0 : (h > 0.7 ? 1.0 : 0.0), o * 2.0, m);
}
/** A crystal's facet, tilted off the snow's normal n by tilt (its normal's xz): how nearly its mirror of the
*  key light turns to the eye v (1 dead on). As the lens moves other facets catch it. */
float facetMirror(vec3 n, vec2 tilt, vec3 v) {
return max(dot(reflect(-uSunDir, normalize(n + vec3(tilt.x, 0.0, tilt.y))), v), 0.0);
}
/** Round 8, second attempt (the snow2 lane): the wind's relief as forms the light draws (snowrelief.ts). Two
*  baked tiles, world-anchored: powder's pillows (RGB its height and slope, A where sastrugi lie) and the
*  sastrugi (RGB). The relief's height at p (world xz) with the pillows at ap metres and the sastrugi at as,
*  read with the base point's own derivatives (gp, gs: the tiles' uv a pixel either way). */
const vec2 R_PU = vec2(0.866, 0.5);
const vec2 R_PV = vec2(-0.5, 0.866);
const vec2 R_SU = vec2(0.42, 0.91);
const vec2 R_SV = vec2(-0.91, 0.42);
vec2 reliefUvP(vec2 p) { return vec2(dot(p, R_PU), dot(p, R_PV)) * (1.0 / 56.0); }
vec2 reliefUvS(vec2 p) { return vec2(dot(p, R_SU), dot(p, R_SV)) * (1.0 / 14.0); }
float reliefH(vec2 p, float ap, float as, vec4 gp, vec4 gs) {
vec4 a = textureGrad(uReliefP, reliefUvP(p), gp.xy, gp.zw);
float s = as > 0.0 ? textureGrad(uReliefS, reliefUvS(p), gs.xy, gs.zw).r * a.a : 0.0;
return ap * a.r + as * s;
}
/** How much of the key light reaches p past the relief upwind of it (1 all, 0 none): the height is marched toward
*  the light a few steps, and the light must clear every one at the light's height over the ground's own rise
*  (lift: the light's slope less the ground's toward it). Crisp at the form, soft further out, long under a low
*  sun. Low takes two steps over the pillows alone. */
float reliefShadow(vec2 p, float h0, float ap, float as, vec2 toL, float lift, vec4 gp, vec4 gs, bool fine) {
float m = 1.0;
if (fine) {
m = min(m, lift - (reliefH(p + toL * 0.3, ap, as, gp, gs) - h0) / 0.3);
m = min(m, lift - (reliefH(p + toL * 0.75, ap, as, gp, gs) - h0) / 0.75);
m = min(m, lift - (reliefH(p + toL * 1.35, ap, as, gp, gs) - h0) / 1.35);
m = min(m, lift - (reliefH(p + toL * 2.2, ap, as, gp, gs) - h0) / 2.2);
m = min(m, lift - (reliefH(p + toL * 3.4, ap, as, gp, gs) - h0) / 3.4);
} else {
m = min(m, lift - (reliefH(p + toL * 0.7, ap, 0.0, gp, gs) - h0) / 0.7);
m = min(m, lift - (reliefH(p + toL * 1.8, ap, 0.0, gp, gs) - h0) / 1.8);
}
return smoothstep(-0.05, 0.05, m);
}
/** The cool light that bleeds through snow at a shadow's edge: the shade's own hue, richer, at about the lit
*  snow's brightness (on Ember its plum, on Sakura its lavender). */
vec3 snowBleed(vec3 lit, vec3 shade) {
vec3 hue = shade / max(max(shade.r, max(shade.g, shade.b)), 0.001);
float l = dot(hue, vec3(0.2126, 0.7152, 0.0722));
return max(mix(vec3(l), hue, 1.35), vec3(0.0)) * dot(lit, vec3(0.2126, 0.7152, 0.0722)) * 0.78;
}
`,vc=`
  #ifdef TRACK
    /** The glaze's band, in shares up the wall (oldrun.ts GLAZE_LO, GLAZE_HI). */
    const float T_GLAZE_LO = ${m.toFixed(3)};
    const float T_GLAZE_HI = ${h.toFixed(3)};
    /** Where the parapet's crest starts to round over, in shares up the wall (oldrun.ts CREST_U). */
    const float T_CREST = ${u.toFixed(3)};
  #endif
`;function yc(e=!1,t=!1,n=!1,r=!1){return Ks(()=>V.uSnowFx.value>0),new ze({lights:!0,userData:{compileCost:n||r?3:7},defines:{LAMP_AIR:1,...e?{TRACK:1}:{},...t?{STREET:1}:{},...n?{SNOW_LOW:1}:r?{SNOW_LITE:1}:{}},uniforms:{...gc(),...V,...rc,...ic,...ac,...Ts,...Ws},vertexShader:`
${pc}
#ifdef TRACK
attribute vec4 aTrack;
varying vec4 vTrack;
#endif
attribute float aEdge;
attribute float aIce;
attribute vec4 aKick;
attribute vec2 aSnow;
attribute vec4 aRock;
attribute vec4 aPaint;
attribute float aGroom;
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying float vEdge;
varying float vIce;
varying vec4 vKick;
varying vec2 vSnow;
varying vec4 vRock;
varying vec4 vPaint;
varying float vGroom;
void main() {
${hc}
vGroom = aGroom;
vEdge = aEdge;
vIce = aIce;
#ifdef TRACK
vTrack = aTrack;
#endif
vKick = aKick;
vSnow = aSnow;
vRock = aRock;
vPaint = aPaint;
}
`,fragmentShader:`
${mc}
${uc}
${dc}
${vc}
#ifdef TRACK
varying vec4 vTrack;
#endif
uniform vec3 uSnowLit;
uniform vec3 uSnowShade;
uniform vec3 uSnowDeep;
uniform float uSparkle;
uniform float uIceMood;
uniform float uGlazeCool;
uniform float uHazardDim;
uniform vec3 uFocus;
uniform vec3 uSkyZenith;
uniform vec3 uSkyHorizon;
uniform float uBestZ;
uniform float uBestX;
uniform float uBestHW;
uniform float uBestK;
uniform float uBestWave;
uniform vec3 uBestC;
uniform float uFriendZ;
uniform float uFriendX;
uniform float uFriendHW;
uniform vec3 uFriendC;
uniform float uBandPx;
uniform vec3 uRockLit;
uniform vec3 uRockShade;
uniform vec3 uRockDeep;
uniform vec3 uRockLedge;
uniform vec3 uRockGlow;
uniform vec4 uRockStyle;
uniform sampler2D uLakeSky;
uniform vec3 uLakeMap;
${Es}
uniform vec3 uLakeTrees;
uniform float uGroundTime;
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying float vEdge;
varying float vIce;
varying vec4 vKick;
/** Terrain (aSnow): metres across from the corridor's centreline, and how near a drift's crest. */
varying vec2 vSnow;
/** Terrain (aRock): how bare the ground is, its height over the floor and metres along the face,
*  and the crest of the wall standing here over the floor (0: none). */
varying vec4 vRock;
/** Terrain (aPaint): the lake, the fork's strip, a leap's groomed landing, a tree run's canopy. */
varying vec4 vPaint;
/** Terrain (aGroom, round 8): how groomed the corridor's lane is here (snowsurf.ts). */
varying float vGroom;
uniform float uSnowFx;



#ifdef SNOW_LOW
#define uSnowFx 0.0
#define POSTER_ON 1.0
#elif defined(SNOW_LITE)


#define uSnowFx 0.0
#define POSTER_ON 0.0
#else
#define POSTER_ON 0.0
#endif
uniform float uSnowBands;
uniform sampler2D uReliefP;
uniform sampler2D uReliefS;
uniform vec4 uRelief;
uniform vec4 uReliefK;
${fc}
/** A distance band across the corridor at three.js z0 (centre x0, half-width hw), halfD metres
*  deep each way: 1 on it, feathering out over its last metre and a half at the banks. Never
*  thinner than about two pixels (fwz: metres of z one pixel spans), so a band far down the
*  slope stays a thin bright line you can aim for instead of breaking up; that far it thins a
*  little by coverage. (Round 12, G2: its coverage stays a drawn pixel's, as round 11 drew it, and only that
*  thinning is reckoned in full-size pixels, fwz uBandPx. At the scaler's 0.6 a drawn pixel spans 1/0.6 of a
*  full-size one's metres, so the floor's dimming reckoned its 1.1 pixels as 1.8 full-size ones and dimmed a far
*  band a little more than at full size; it is now up to a sixth brighter there, (1/0.6)^0.3. A blind strip pair saw
*  no difference. The core and its feathered edge are round 11's. DECISIONS 445's grey line at 0.6 is not this
*  band but the "Your best" ghost's rails, which take the same split in wave B: trails.ts GhostTrails rail().) */
float distBand(float z0, float x0, float hw, float halfD, float fwz) {
float hd = max(halfD, fwz * 1.1);
float dz = abs(vWorldPos.z - z0);
float m = 1.0 - smoothstep(hd - fwz * 0.5, hd + fwz * 0.5, dz);
m *= 1.0 - smoothstep(hw - 1.5, hw, abs(vWorldPos.x - x0));
return m * pow(halfD / max(halfD, fwz * uBandPx * 1.1), 0.3);
}
/** The band's light spilling onto the snow either side of it (its glow on the powder). */
float bandSpill(float z0, float x0, float hw, float reach) {
float dz = abs(vWorldPos.z - z0);
return exp(-dz / reach) * (1.0 - smoothstep(hw - 1.5, hw + 0.5, abs(vWorldPos.x - x0)));
}
float vnoise(vec2 p) {
vec2 i = floor(p);
vec2 f = fract(p);
f = f * f * (3.0 - 2.0 * f);

vec4 h = hash13x4(i);
return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
}
float dunes(vec2 p) {

vec2 q = vec2(p.x * 0.55, p.y * 0.22);
return vnoise(q) * 0.65 + vnoise(q * 2.7 + 13.1) * 0.35;
}
/** Round 7's wind slab's profile: a sawtooth across the wind (a long gentle windward rise and a short steep lee
*  drop under a crisp crest), the crests wandering. 0..1 at p. (The finer sastrugi are baked now, with round 8's
*  pillows: snowrelief.ts.) */
float sastrugi(vec2 p) {
const vec2 W = vec2(0.42, 0.91);
vec2 sp = vec2(dot(p, W), dot(p, vec2(-W.y, W.x)));
float s = fract(sp.x * 0.62 + vnoise(sp * vec2(0.09, 0.22)) * 2.4 + vnoise(sp * vec2(0.4, 0.9) + 3.0) * 0.25);
return smoothstep(0.0, 0.84, s) * (1.0 - smoothstep(0.84, 1.0, s));
}
${_c}
/** Old sled tracks down the corridor's packed middle lane: pairs of faint runner grooves that
*  wander a little and come and go. lat is metres from the centreline, z the three.js z, w the
*  groove's half-width with its anti-aliasing. */
float oldTracks(float lat, float z, float w) {
float acc = 0.0;
for (int i = 0; i < 3; i++) {
float fi = float(i);
float c = (fi - 1.0) * 1.9 + 1.0 * sin(z * 0.021 + fi * 2.3) + 0.45 * sin(z * 0.057 + fi * 1.1);
float dl = abs(abs(lat - c) - 0.32);
float on = smoothstep(0.3, 0.55, vnoise(vec2(z * 0.03, fi * 7.3)));
acc = max(acc, (1.0 - smoothstep(w * 0.4, w, dl)) * on);
}
return acc;
}
/** 1 on the border between two cells of a jittered grid (plates of ice). pw is how many
*  cells one pixel spans, for anti-aliasing (derivatives are not reliable inside a branch). */
float iceCracks(vec2 p, float pw, float thin) {
vec2 i = floor(p);
vec2 f = fract(p);
float d1 = 8.0;
float d2 = 8.0;
vec2 c1 = vec2(0.0);
vec2 c2 = vec2(0.0);
for (int y = -1; y <= 1; y++) {
for (int x = -1; x <= 1; x++) {
vec2 g = vec2(float(x), float(y));
vec2 o = hash13z2(i + g, vec2(3.1, 7.7)) * 0.85 + 0.075;
float d = length(g + o - f);
if (d < d1) {
d2 = d1;
c2 = c1;
d1 = d;
c1 = i + g;
} else if (d < d2) {
d2 = d;
c2 = i + g;
}
}
}
float e = d2 - d1;


float hs = hash13(vec3(c1 + c2, 11.3));
float w = (0.006 + 0.02 * hash13(vec3(c1 + c2, 2.9))) * thin;
return (1.0 - smoothstep(w, w + 0.022 * thin + pw * 1.5, e)) * smoothstep(0.3, 0.62, hs) * (0.5 + 0.5 * hs) * (1.0 - smoothstep(0.1, 0.3, pw));
}
/** Bare ground as gouache: one cell of the mountain's cut at p (metres along the face, metres up
*  it), in flat planes with hard edges and no noise: a few hashes a pixel, no search. tilt turns the
*  plane (along, up), tone is its value, ledge says it lies flat enough to hold snow, ash or moss,
*  and crack is a thin line along its edge (fp: metres one pixel spans). */
void rockCells(vec2 p, float fp, out vec2 tilt, out float tone, out float ledge, out float crack) {
float kind = uRockStyle.z;

bool upright = kind > 0.5 && kind < 2.5;
vec2 q = upright ? p.yx : p;
q.y += uRockStyle.w * q.x + 0.55 * sin(q.x * 0.17) + 0.3 * sin(q.x * 0.41 + 1.7);

q.y += 0.42 * uRockStyle.x * sin(q.y * 1.7 / uRockStyle.x);
float ry = q.y / uRockStyle.x;
float r = floor(ry);
float fy = ry - r;
float h0 = hash13(vec3(r, 3.3, 9.1));
float cw = uRockStyle.y * (0.7 + 0.6 * h0);
float x = q.x / cw + h0 * 31.0;
float c = floor(x);
float fx = x - c;
float h = hash13(vec3(c, r, 1.3));
tilt = vec2(0.0);
tone = 1.0;
ledge = 0.0;
crack = 0.0;
if (kind < 0.5) {


float tri = step(h < 0.5 ? fx : 1.0 - fx, fy);
float a = hash13(vec3(c, r, 2.1 + tri));
float b = hash13(vec3(c, r, 4.7 + tri));
tilt = vec2(a - 0.5, b - 0.42);
tone = 0.74 + 0.5 * a;
ledge = step(0.6 + 0.32 * b, fy) * step(0.34, h);
} else if (kind < 1.5) {


float diag = (h < 0.5 ? fx : 1.0 - fx) - fy;
float tri = step(diag, 0.0);
float a = hash13(vec3(c, r, 2.1 + tri));
float b = hash13(vec3(c, r, 4.7 + tri));


tilt = vec2((a - 0.5) * 1.8 + (fy - 0.5) * 0.8, (b - 0.5) * 0.8);
tone = 0.66 + 0.62 * a;
crack = (1.0 - smoothstep(0.014, 0.034 + fp * 0.5, abs(diag))) * step(0.5, b);
} else if (kind < 2.5) {


float a = hash13(vec3(c, r, 2.1));
float face = step(0.5, fy);
tilt = vec2(mix(-0.8, 0.8, face), (a - 0.5) * 0.3);
tone = (0.78 + 0.34 * a) * mix(0.8, 1.14, face);
ledge = step(0.94 + 0.05 * h, fx) * step(0.5, a);


float edge = min(fy, 1.0 - fy) * uRockStyle.x;
float width = 0.012 + 0.03 * smoothstep(0.0, 0.5, min(fx, 1.0 - fx)) + fp * 0.3;
crack = (1.0 - smoothstep(width * 0.5, width, edge)) * step(0.9, hash13(vec3(c, r, 6.1)));
} else {


float jx = min(fx, 1.0 - fx) * cw;
float jy = min(fy, 1.0 - fy) * uRockStyle.x;
tilt = vec2(fx - 0.5, fy - 0.5) * vec2(0.7, 1.1);
tone = 0.8 + 0.4 * h;
crack = 1.0 - smoothstep(0.04, 0.09 + fp, min(jx, jy));

float mossy = vnoise(p * vec2(0.075, 0.19) + 2.0) * 0.7 + vnoise(p * vec2(0.23, 0.5)) * 0.3;
ledge = smoothstep(0.5, 0.56, mossy + (fy - 0.62) * 0.34 + (h - 0.5) * 0.16);
}
}
uniform vec2 uShadowScale;
uniform float uShadowK;
uniform float uCloudShadow;
vec2 vogel(int i, int count, float phi) {
float r = sqrt((float(i) + 0.5) / float(count));
float th = float(i) * 2.39996323 + phi;
return vec2(cos(th), sin(th)) * r;
}
/** Cast shadows on the snow (pines, banks, the rider), crisp right by their caster and softer
*  and fainter the further they reach from it, like real penumbrae: the treeline's long raking
*  shadows taper off into soft blue instead of printing hard blocks across the banks. How far
*  away the caster is comes from asking the shadow map again a few metres nearer the light:
*  still in shadow there means whatever casts it stands well off. */
float snowShadow() {
#if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF) && NUM_DIR_LIGHT_SHADOWS > 0
if (!receiveShadow) return 1.0;
vec4 sc = vDirectionalShadowCoord[0];
sc.xyz /= sc.w;
sc.z += directionalLightShadows[0].shadowBias;
if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0) return 1.0;
vec2 tx = uShadowScale.x / directionalLightShadows[0].shadowMapSize;
float phi = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uNoiseFrame * 5.588238, vec2(0.06711056, 0.00583715)))) * 6.2831853;




float nb = 1.0 - textureLod(directionalShadowMap[0], sc.xyz, 0.0);
vec2 o;
#pragma unroll_loop_start
for ( int i = 0; i < 4; i ++ ) {
o = sc.xy + vogel(UNROLLED_LOOP_INDEX, 4, phi) * tx * 0.5;
nb += 1.0 - textureLod(directionalShadowMap[0], vec3(o, sc.z), 0.0);
}
#pragma unroll_loop_end
if (nb < 0.01) return 1.0;




float jit = fract(phi * 0.1591549);
float far = 0.0;
#pragma unroll_loop_start
for ( int i = 0; i < 4; i ++ ) {
far += 1.0 - textureLod(directionalShadowMap[0], vec3(sc.xy, sc.z - uShadowScale.y * (1.5 + 2.0 * (float(UNROLLED_LOOP_INDEX) + jit))), 0.0);
}
#pragma unroll_loop_end
far = smoothstep(0.0, 1.0, far * 0.25);



vec2 rad = tx * mix(0.04, 0.34, far) * mix(2.6, 1.0, uShadowK);
float s = 0.0;
#pragma unroll_loop_start
for ( int i = 0; i < 8; i ++ ) {
s += textureLod(directionalShadowMap[0], vec3(sc.xy + vogel(UNROLLED_LOOP_INDEX, 8, phi + 1.3) * rad, sc.z), 0.0);
}
#pragma unroll_loop_end
return mix(s / 8.0, 1.0, far * 0.42);
#elif defined(USE_SHADOWMAP)
return getShadowMask();
#else
return 1.0;
#endif
}
void main() {
vec3 n = normalize(vNormalW);
vec3 v = normalize(cameraPosition - vWorldPos);

float shadow = farShadow(vWorldPos, mix(1.0, snowShadow(), uShadowK));


if (vRock.w > 0.5) {
float across = abs(vSnow.x) - vEdge - sign(uSunDir.x) * vSnow.x + 4.0;
float crest = vRock.w + (vnoise(vec2(vRock.z * 0.13, 3.0)) - 0.5) * 8.0;
float cleared = across * uSunDir.y / max(abs(uSunDir.x), 0.05) + vRock.y - crest;
shadow = min(shadow, mix(1.0, 0.28 + 0.72 * smoothstep(-1.5, 1.5, cleared), uShadowK));
}


shadow = posterShadow(shadow);
vec3 dpx = dFdx(vWorldPos);
vec3 dpy = dFdy(vWorldPos);

vec4 rgP = vec4(reliefUvP(dpx.xz), reliefUvP(dpy.xz));
vec4 rgS = vec4(reliefUvS(dpx.xz), reliefUvS(dpy.xz));
float dist = length(cameraPosition - vWorldPos);

float footprint = length(fwidth(vWorldPos.xz));
float fwz = fwidth(vWorldPos.z);
float fwx = fwidth(vWorldPos.x);


float fwr = fwidth(dot(vWorldPos.xz, vec2(0.866, 0.5)));

float bare = smoothstep(0.8, 1.0, vRock.x);

float lakeK = max(vPaint.x, 0.0);

float pond = max(-vPaint.x, 0.0);
float shoreIn = 0.0;
if (lakeK > 0.0) {
float wob = vnoise(vWorldPos.xz * 0.075) * 3.4 + vnoise(vWorldPos.xz * vec2(0.3, 0.13) + 4.0) * 1.8;
shoreIn = 1.0 - smoothstep(-5.6, -0.5, vEdge + wob - 2.6);
lakeK *= shoreIn;
}


float bigW = vIce > 1.0 ? vIce - 1.0 : clamp(-vIce, 0.0, 1.0);
float ice = max(max(max(clamp(vIce, 0.0, 1.0), vPaint.y), lakeK), uIceMood >= 1.0 ? 0.85 : uIceMood * 0.55) * (1.0 - bare);

float iceM = ice;
#ifdef TRACK



float tu = vTrack.x;
float tFw = fwidth(tu);
float tAA = min(tFw, 0.2) * 0.75 + 0.006;


float tIn = 1.0 - smoothstep(T_CREST - 0.06, T_CREST + max(tAA, 0.04), tu);
float tGlaze = vTrack.y * smoothstep(T_GLAZE_LO - tAA, T_GLAZE_LO + tAA, tu) * (1.0 - smoothstep(T_GLAZE_HI - tAA, T_GLAZE_HI + tAA, tu));
float tSlush = smoothstep(0.5, 1.0, vTrack.z) * (1.0 - smoothstep(-0.07 - tAA, 0.02 + tAA, tu));
ice = max(ice, tIn);

iceM = ice * mix(0.32, 0.8, tGlaze) * (1.0 - tSlush);
#endif

float dayK = smoothstep(0.7, 0.95, dot(uSnowLit, vec3(0.3, 0.59, 0.11)));

float detail = (1.0 - smoothstep(25.0, 140.0, dist)) * (1.0 - ice * 0.8) * (1.0 - bare);


vec2 rip = vec2(0.0);
float trough = 0.0;
float crestR = 0.0;



float packed = (1.0 - smoothstep(-1.5, 0.5, vEdge)) * (1.0 - smoothstep(2.2, 4.8, abs(vSnow.x - 0.9 * sin(vWorldPos.z * 0.017)))) * uSnowFx * (1.0 - ice);




float groomK = vGroom * (1.0 - smoothstep(-2.2, -0.4, vEdge)) * (1.0 - ice) * (1.0 - bare);
float powderK = (1.0 - groomK) * (1.0 - ice) * (1.0 - bare) * (1.0 - smoothstep(0.85, 1.0, vPaint.z));
packed *= 1.0 - groomK;
#ifdef STREET

packed *= 1.0 - smoothstep(0.0, 0.05, vPaint.w);
#endif

vec4 grain = vec4(0.0);
float grainK = 0.0;




float relSh = 1.0;
float relC = 0.0;
float relL = 0.0;
float relTop = 0.0;



float slabC = 0.0;
float slabL = 0.0;
float slabK = (1.0 - smoothstep(60.0, 150.0, dist)) * (1.0 - smoothstep(0.5, 1.4, footprint)) * (1.0 - ice) * (1.0 - bare) * (1.0 - 0.75 * packed) * (1.0 - 0.7 * groomK) * uSnowBands;

vec2 relG = vec2(0.0);
if (detail > 0.0) {
vec2 p = vWorldPos.xz;
float h0 = dunes(p);
float hx = dunes(p + vec2(0.35, 0.0));
float hz = dunes(p + vec2(0.0, 0.35));

vec3 pert = vec3(h0 - hx, 0.0, h0 - hz) * 1.05 * detail * mix(0.5, 1.0, smoothstep(5.0, 24.0, dist)) * (1.0 - 0.6 * groomK) * uSnowBands;







float pilK = powderK * (1.0 - smoothstep(0.3, 0.8, fwz)) * (1.0 - smoothstep(25.0, 45.0, dist)) * (1.0 - smoothstep(0.5, 3.5, vEdge)) * uSnowFx;
if (pilK > 0.0) pert.xz -= snowPillows(p).yz * 0.45 * pilK;
float floorK = 1.0 - smoothstep(-2.0, 0.5, vEdge);
float relK = uRelief.x * (1.0 - ice) * (1.0 - bare) * (1.0 - smoothstep(55.0, 110.0, dist)) * (1.0 - smoothstep(0.02, 0.3, vKick.x)) * (1.0 - smoothstep(0.1, 0.6, vPaint.z)) * (1.0 - pond);


relK *= mix(0.7, 1.0, smoothstep(3.0, 12.0, dist)) * uSnowFx;
if (relK > 0.0) {

float ap = RELIEF_PILLOW * relK * mix(1.0, mix(0.3, 0.05, groomK), floorK);
float as = RELIEF_SASTRUGI * relK * mix(1.0, mix(0.55, 0.0, groomK), floorK) * uSnowFx * mix(0.15, 1.0, shadow);
vec4 rp = textureGrad(uReliefP, reliefUvP(p), rgP.xy, rgP.zw);
vec4 rq = as > 0.0 ? textureGrad(uReliefS, reliefUvS(p), rgS.xy, rgS.zw) : vec4(0.0, 0.5, 0.5, 0.0);
vec2 sP = (rp.gb * 2.0 - 1.0) * uRelief.y;
vec2 sS = (rq.gb * 2.0 - 1.0) * uRelief.z;
relG = ap * (R_PU * sP.x + R_PV * sP.y) + as * rp.a * (R_SU * sS.x + R_SV * sS.y);
pert.xz -= relG;
float h0 = ap * rp.r + as * rq.r * rp.a;




vec3 ng = normalize(vNormalW);
vec2 toL = normalize(uSunDir.xz + vec2(0.0001, 0.0));
float sinT = dot(ng, uSunDir);


float tanT = sinT / sqrt(max(1.0 - sinT * sinT, 0.01));
float lift = clamp(tanT, 0.18, max(RELIEF_TAN, tanT * 0.6));
relSh = mix(1.0, reliefShadow(p, h0, ap, as, toL, lift, rgP, rgS, uSnowFx > 0.0), (1.0 - smoothstep(40.0, 90.0, dist)) * smoothstep(0.08, 0.22, sinT) * (1.0 - 0.5 * floorK));
relC = smoothstep(0.7, 0.9, rq.r) * rp.a * as / max(RELIEF_SASTRUGI, 0.001);
relL = (1.0 - smoothstep(0.05, 0.4, rq.r)) * rp.a * as / max(RELIEF_SASTRUGI, 0.001);
relTop = smoothstep(0.55, 0.85, rp.r) * ap / max(RELIEF_PILLOW, 0.001);
}
if (slabK > 0.0) {
vec2 sp = p * 0.22 + vec2(7.3, 1.9);
float s0 = sastrugi(sp);
float k = slabK * (0.3 + 0.7 * smoothstep(0.3, 0.62, vnoise(p * vec2(0.033, 0.017) + 5.5)));
if (uSnowFx > 0.0) pert.xz += vec2(s0 - sastrugi(sp + vec2(0.035, 0.0)), s0 - sastrugi(sp + vec2(0.0, 0.035))) * 0.55 * k;
slabC = smoothstep(0.7, 0.86, s0) * k;
slabL = (1.0 - smoothstep(0.02, 0.36, s0)) * k;
}

grainK = uSnowFx * (1.0 - ice) * (1.0 - smoothstep(0.018, 0.04, fwr)) * (1.0 - smoothstep(0.12, 0.3, fwz)) * (1.0 - smoothstep(5.0, 9.0, dist)) * (1.0 - smoothstep(-1.0, 1.0, vEdge));
if (grainK > 0.0) {
grain = snowGrain(p);
pert.xz += grain.yz * grain.w * 0.16 * grainK;
}


float rk = (1.0 - smoothstep(6.0, 34.0, dist)) * smoothstep(0.28, 0.6, h0) * (1.0 - ice) * (1.0 - 0.6 * packed) * (1.0 - 0.85 * groomK);
if (rk > 0.0) {


vec2 rq = vec2(dot(p, vec2(0.866, 0.5)) * 4.2 + h0 * 5.0, dot(p, vec2(-0.5, 0.866)) * 0.3);
pert.xz += vec2(0.866, 0.5) * (vnoise(rq) - vnoise(rq + vec2(0.3, 0.0))) * 1.1 * rk;
}







float nk = (1.0 - smoothstep(0.035, 0.08, fwr)) * (1.0 - smoothstep(18.0, 34.0, dist)) * (1.0 - ice) * (1.0 - 0.55 * packed) * (1.0 - 0.8 * groomK);
if (nk > 0.0) {

const vec2 RA = vec2(0.866, 0.5);
vec2 pr = vec2(dot(p, RA), dot(p, vec2(-RA.y, RA.x)));
float warp = vnoise(pr * vec2(0.5, 0.12) + 4.7) * 1.8 + vnoise(pr * vec2(1.3, 0.3) + 9.1) * 0.5;
vec2 rq = vec2(pr.x * 2.6 + warp, pr.y * 0.42);
vec2 rq1 = rq + vec2(0.18, 0.0);
float r0 = vnoise(rq) * 0.7 + vnoise(rq * vec2(2.1, 1.7) + 3.3) * 0.3;
float r1 = vnoise(rq1) * 0.7 + vnoise(rq1 * vec2(2.1, 1.7) + 3.3) * 0.3;
float k = nk * (0.45 + 0.55 * smoothstep(0.3, 0.75, vnoise(pr * vec2(0.18, 0.08) + 1.3)));
rip = RA * ((r0 - r1) * 1.25 * k);
pert.xz += rip;

trough = smoothstep(0.42, 0.3, r0) * k;

crestR = smoothstep(0.62, 0.7, r0) * smoothstep(0.84, 0.72, r0) * k;
}
n = normalize(n + pert);
}
vec3 lit = uSnowLit;
vec3 shade = mix(uSnowShade, uSnowDeep, 0.2);

float bank = smoothstep(0.0, 10.0, vEdge);
shade = mix(shade, uSnowDeep, bank * 0.35);


shade = mix(shade, uSnowDeep, (1.0 - shadow) * 0.3);
shade = mix(shade, shade * 0.55 + uSkyZenith * 0.5, (0.1 + 0.16 * (1.0 - shadow)) * dayK);

shade = posterShade(shade, shadow);
lit = mix(lit, mix(lit, uSnowShade, 0.25), smoothstep(9.0, 16.0, vEdge));


lit *= 0.88 * mix(1.0, 0.94, dayK);
float ndl = dot(n, uSunDir);


float shadowR = shadow * mix(1.0, relSh, 0.8);
float t = smoothstep(-0.12, 0.42, ndl) * mix(0.18, 1.0, shadowR);



if (uCloudShadow > 0.0) {
vec2 cp = vWorldPos.xz * vec2(0.011, 0.008) + vec2(uTime * 0.017, uTime * 0.006);
float cn = vnoise(cp) * 0.65 + vnoise(cp * 2.3 + 5.1) * 0.35;
t *= 1.0 - smoothstep(0.5, 0.74, cn) * uCloudShadow;
}


#ifndef STREET
if (vPaint.w > 0.0) {
vec2 dq = vWorldPos.xz + vec2(sin(vWorldPos.z * 0.05) * 3.0, 0.0);
float pools = smoothstep(0.42, 0.66, vnoise(dq * vec2(0.26, 0.13)) * 0.62 + vnoise(dq * vec2(0.7, 0.42) + 6.0) * 0.38);
t *= 1.0 - vPaint.w * (0.82 - 0.62 * pools);
}
#endif




vec3 sunN = uSunColor / max(max(uSunColor.r, uSunColor.g), max(uSunColor.b, 0.001));
vec3 sunSnow = mix(uSunColor, mix(vec3(1.0), sunN, 0.15), dayK);


float macro = vnoise(vWorldPos.xz * 0.012 + 3.1) * 0.6 + vnoise(vWorldPos.xz * 0.031 + 8.3) * 0.4;
float mk = smoothstep(0.28, 0.72, macro) - 0.5;
lit = mix(lit, lit * mix(vec3(1.0), sunN, 0.3) * 1.03, max(mk, 0.0) * 0.9);
lit = mix(lit, mix(lit, uSnowShade, 0.4), max(-mk, 0.0) * 0.7);
shade = mix(shade, uSnowDeep, max(-mk, 0.0) * 0.3);



float driftK = smoothstep(10.5, 16.0, vEdge);
t = mix(t, smoothstep(0.0, 0.2, ndl) * mix(0.18, 1.0, shadowR), driftK * 0.45);

t = posterValue(t);
vec3 col = mix(shade, lit * sunSnow, t);
col = mix(col, col * mix(vec3(0.92), uSnowShade / max(uSnowLit, vec3(0.05)), 0.4), driftK * (1.0 - vSnow.y) * 0.3);
col += lit * sunSnow * smoothstep(0.55, 0.95, vSnow.y) * 0.09 * t;

col *= mix(1.0, 0.8 + 0.28 * smoothstep(0.1, 0.95, ndl), t);



float relFace = clamp(-dot(relG, normalize(uSunDir.xz + vec2(0.0001, 0.0))), -0.4, 0.4);
col *= 1.0 + relFace * mix(0.1, 0.6, t) * uReliefK.z;
if (uKey2.a > 0.0) {




vec2 ap = vWorldPos.xz * vec2(0.013, 0.0046) + vec2(uGroundTime * 0.012, uGroundTime * 0.004);
float cur = vnoise(ap) * 0.62 + vnoise(ap * vec2(2.3, 2.1) + 3.7) * 0.38;



float a2 = smoothstep(0.3, 0.6, cur) * clamp(n.y * 1.25 - 0.25, 0.0, 1.0) * mix(0.3, 1.0, shadow);
float lv = dot(col, vec3(0.2126, 0.7152, 0.0722));


col = mix(col, uKey2Shade * (lv * 2.0 + 0.02), uKey2.a * mix(0.5, 0.16, t) * (1.0 - a2));



col = mix(col, uKey2.rgb * (lv * 2.7 + 0.36) + col * 0.16, a2 * uKey2.a * 0.8);
}



vec2 sunXZ = normalize(uSunDir.xz + vec2(0.0001, 0.0));
float sunAcross = dot(vec2(0.866, 0.5), sunXZ);
col *= 1.0 + dot(rip, vec2(0.866, 0.5)) * sign(sunAcross) * max(abs(sunAcross), 0.6);

vec3 warmC = mix(sunN, vec3(1.0, 0.9, 0.76), 0.55);
col += lit * sunSnow * mix(vec3(1.0), warmC, 0.6) * (crestR * (0.07 + 0.07 * powderK) + relC * 0.14 + relTop * 0.05 + slabC * 0.1) * t;
col = mix(col, col * mix(vec3(0.9), uSnowShade / max(uSnowLit, vec3(0.05)), 0.55), relL * 0.08 * t + slabL * 0.4);

if (groomK > 0.01 && dist < 140.0) {



float sunZ = -uSunDir.z / max(length(uSunDir.xz), 0.001);
vec4 cd = corduroy(vSnow.x, vWorldPos.z, fwz, sunZ);
float gk = groomK * (1.0 - smoothstep(0.85, 1.0, vPaint.z));
float swK = 1.0 - smoothstep(30.0, 70.0, dist);
col *= 1.0 + cd.y * 0.035 * gk * swK;


cd.w *= 1.0 - smoothstep(7.0, 13.0, dist);
col *= 1.0 + cd.x * CORDUROY_RIB * cd.w * gk * uSnowFx * mix(0.5, 1.0, shadow);
col = mix(col, col * mix(vec3(1.0), warmC, 0.25) * 1.03, gk * 0.5 * t);
}
if (grainK > 0.0) {

col *= 1.0 + (max(grain.x, 0.0) * 0.04 + dot(grain.yz, sunXZ) * 0.04) * grain.w * grainK * mix(0.5, 1.0, shadowR);
}






float pen = smoothstep(0.06, 0.4, shadow) * (1.0 - smoothstep(0.5, 0.95, shadow)) * (1.0 - smoothstep(16.0, 28.0, dist));
if (pen > 0.0) {
vec3 bleed = snowBleed(lit, uSnowShade);
bleed *= dot(col, vec3(0.2126, 0.7152, 0.0722)) * 1.08 / max(dot(bleed, vec3(0.2126, 0.7152, 0.0722)), 0.001);

col = mix(col, bleed, pen * 0.24 * mix(0.35, 1.0, dayK) * (1.0 - ice) * (1.0 - bare));
}


float sheen = pow(max(dot(reflect(-uSunDir, n), v), 0.0), 7.0) * smoothstep(35.0, 140.0, dist) * shadowR * t;
col += lit * sunSnow * sheen * 0.2;
if (uLiftK.w > 0.0) {




float lobe = max(dot(reflect(-uSunDir, n), v), 0.0);
float graze = 1.0 - clamp(dot(n, v), 0.0, 1.0);
float fwd = lobe * lobe * lobe * graze * graze * smoothstep(5.0, 18.0, dist) * (1.0 - smoothstep(70.0, 160.0, dist));
#ifdef TRACK


fwd *= 1.0 - tIn;
#endif
col += lit * mix(sunSnow, sunN, 0.35) * (fwd * shadowR * t * 0.32 * uLiftK.w);
}




float relLit = length(relG);
if (relLit > 0.001) {
float rl = pow(max(dot(reflect(-uSunDir, n), v), 0.0), 10.0) * smoothstep(0.03, 0.15, relLit);
col += lit * mix(sunSnow, sunN, 0.35) * rl * smoothstep(4.0, 12.0, dist) * (1.0 - smoothstep(60.0, 110.0, dist)) * shadowR * t * 0.35 * uReliefK.w;
}





if (uSnowBands < 1.0) trough *= 0.5;
col = mix(col, col * mix(vec3(1.0), uSnowShade / max(uSnowLit, vec3(0.05)), 0.5 + 0.2 * powderK * shadow), trough * (0.8 + 0.15 * powderK * shadow));



float scour = smoothstep(0.52, 0.8, vnoise(vWorldPos.xz * vec2(0.17, 0.055) + 7.7)) * (1.0 - smoothstep(18.0, 50.0, dist)) * (1.0 - ice);
col = mix(col, col * mix(vec3(0.92), uSnowShade / max(uSnowLit, vec3(0.05)), 0.4), scour * (0.22 + 0.12 * dayK));
if (packed > 0.01 && dist < 60.0) {


vec3 coolP = mix(vec3(0.93), uSnowShade / max(uSnowLit, vec3(0.05)), 0.4);
col = mix(col, col * coolP, packed * 0.25);
float w = 0.08 + fwx * 1.5;
float tr = oldTracks(vSnow.x, vWorldPos.z, w) * packed * min(1.0, 0.1 / w) * (1.0 - smoothstep(28.0, 60.0, dist));
col = mix(col, col * coolP * coolP * 0.8, tr * 0.95);


float lipT = oldTracks(vSnow.x + (uSunDir.x < 0.0 ? 0.13 : -0.13), vWorldPos.z, w * 0.8) * packed * min(1.0, 0.1 / w) * (1.0 - smoothstep(16.0, 34.0, dist)) * (1.0 - tr);
col += mix(uSnowShade * 0.35, lit * sunSnow * 0.2, t) * lipT;
}



float stepK = (1.0 - smoothstep(40.0, 95.0, dist)) * (1.0 - smoothstep(1.2, 3.4, fwz)) * (1.0 - ice) * (1.0 - bare) * (1.0 - bigW) * (1.0 - 0.4 * groomK) * (1.0 - smoothstep(0.02, 0.2, vKick.x)) * (1.0 - smoothstep(0.1, 0.5, vPaint.z)) * (1.0 - pond);
if (stepK > 0.01) {
vec2 wp = vWorldPos.xz;
float bow = 1.5 * sin(wp.x * 0.37 + 2.2 * vnoise(wp * vec2(0.05, 0.02))) + 5.0 * vnoise(wp * vec2(0.075, 0.03) + 2.7);
float u = (bow - wp.y) / 9.0;
float id = floor(u);
float s = u - id;

float far = step(0.0, uSunDir.z);
s = mix(s, 1.0 - s, far);
float aa = clamp(fwz / 9.0, 0.004, 0.2);
float on = smoothstep(0.34, 0.46, vnoise(vec2(wp.x * 0.13 + id * 5.3, id * 2.9))) * stepK;
float face = smoothstep(0.62, 0.95, s) * (1.0 - smoothstep(1.0 - aa, 1.0, s)) * on;
float top = (1.0 - smoothstep(0.02, 0.3, s)) * on;
vec3 cool = uSnowShade / max(uSnowLit, vec3(0.05));

col = mix(col, mix(col * 0.66, col * mix(vec3(0.8), cool, 0.7), t), face * 0.9);
col += mix(uSnowShade * 0.3, lit * mix(sunSnow, warmC, 0.5) * 0.16, t) * top;
}
if (vKick.x > 0.002) {





vec3 coolK = mix(vec3(0.9), uSnowShade / max(uSnowLit, vec3(0.05)), 0.35);
float faceK = smoothstep(0.04, 0.2, vKick.y) * (1.0 - smoothstep(0.985, 1.0, vKick.y)) * smoothstep(0.5, 0.9, vKick.x);
float cord = smoothstep(0.3, 0.48, abs(fract(vKick.z / 0.3) - 0.5));
col = mix(col, col * coolK * (1.0 - 0.08 * cord), faceK * 0.8);
float flank = smoothstep(0.03, 0.35, vKick.x) * (1.0 - smoothstep(0.55, 0.92, vKick.x)) * smoothstep(0.02, 0.3, vKick.y) * (1.0 - smoothstep(0.0, 0.3, vKick.w));
col = mix(col, col * coolK * coolK, flank * 0.7);
float wall = smoothstep(0.0, 0.2, vKick.w) * (1.0 - smoothstep(1.2, 1.5, vKick.w));
float foot = smoothstep(1.1, 1.5, vKick.w) * (1.0 - smoothstep(1.7, 2.8, vKick.w));
col = mix(col, mix(uSnowShade, uSnowDeep, 0.35), (wall * 0.55 + foot * 0.4) * smoothstep(0.2, 0.8, vKick.x));
}
if (vPaint.z > 0.0) {


float gk = vPaint.z * (1.0 - smoothstep(-3.5, 0.5, vEdge));
vec3 coolG = mix(vec3(0.9), uSnowShade / max(uSnowLit, vec3(0.05)), 0.38);
float fineG = smoothstep(0.26, 0.44, abs(fract(vWorldPos.z / 0.8) - 0.5)) * (1.0 - smoothstep(0.03, 0.09, fwz));
float broadG = smoothstep(0.16, 0.34, abs(fract(vWorldPos.z / 5.5 + 0.05 * sin(vWorldPos.x * 0.21)) - 0.5));


col = mix(col, col * coolG, gk * (0.14 + 0.2 * fineG * mix(0.0, 1.0, uSnowFx) + 0.12 * broadG * (1.0 - smoothstep(0.5, 1.2, fwz))));
}
#ifdef STREET




if (vPaint.w > 0.002) {
float tro = vnoise(vec2(vSnow.x * 0.4, vWorldPos.z * 0.1) + 2.3) * 0.6 + vnoise(vec2(vSnow.x * 1.1, vWorldPos.z * 0.33) + 7.1) * 0.4;
col = mix(col, col * mix(vec3(0.9), uSnowShade / max(uSnowLit, vec3(0.05)), 0.4), vPaint.w * (0.3 + 0.12 * tro));
}
#endif
col += uHemi * 0.07 * (0.5 + 0.5 * n.y);


float fres = 1.0 - clamp(dot(n, v), 0.0, 1.0);
col += uRim * fres * fres * fres * 0.05 * (0.35 + 0.65 * t);


float nearK = 1.0 - smoothstep(3.0, 11.0, dist);
col = mix(col, col * mix(vec3(0.94), uSnowShade / max(uSnowLit, vec3(0.05)), 0.28), nearK * mix(0.35, 0.42, dayK));
if (ice > 0.0) {




vec3 ng = normalize(mix(n, normalize(vNormalW), 0.8));

ng = normalize(mix(ng, vec3(0.0, 1.0, 0.0), lakeK));
float frs = 1.0 - clamp(dot(ng, v), 0.0, 1.0);





float fr = mix(0.32 + 0.68 * pow(frs, 2.6), 0.34 + 0.64 * pow(frs, 1.7), lakeK);
vec3 rr = reflect(-v, ng);
vec3 body = mix(uSnowShade, uSnowDeep, 0.55) * (0.6 + 0.4 * shadow);


body = mix(body, uSnowDeep * vec3(0.3, 0.36, 0.5), lakeK);
body = mix(body, uSnowDeep * vec3(0.62, 0.8, 1.0), vPaint.y);
float crackK = 1.0;
#ifdef TRACK



vec3 tBody = col * mix(vec3(0.93), uSnowShade / max(uSnowLit, vec3(0.05)), 0.42);
vec3 gBody = mix(uSnowShade, uSnowDeep, 0.75) * vec3(0.72, 0.9, 1.1) * (0.45 + 0.45 * shadow);
body = mix(mix(tBody, gBody, tGlaze), col, tSlush);

crackK = mix(0.22, 0.3, tGlaze);
#endif


float nearC = 1.0 - smoothstep(5.0, 24.0, dist);
if (nearC > 0.0) {
float crack = max(iceCracks(vWorldPos.xz * 0.42, footprint * 0.42, 1.0), iceCracks(vWorldPos.xz * 1.1 + 5.3, footprint * 1.1, 1.0) * 0.55);




body = mix(body, mix(uSnowShade, uSnowLit, 0.6), crack * nearC * mix(0.5, 0.1, lakeK) * (1.0 - 0.75 * uGlazeCool) * crackK);
}
#ifdef TRACK
col = mix(col, body, (0.62 + 0.3 * tGlaze) * ice);
#else
col = mix(col, body, 0.62 * ice);
#endif


vec3 sky = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.42, rr.y));
float az = atan(rr.x, -rr.z);
float ridgeH = 0.03 + 0.05 * vnoise(vec2(az * 5.0, 1.7)) + 0.025 * vnoise(vec2(az * 16.0, 4.2));
sky = mix(sky, mix(uSkyHorizon, uSnowDeep, 0.55), smoothstep(ridgeH + 0.006, ridgeH - 0.006, rr.y) * 0.7);
if (lakeK > 0.0) {


if (uLakeMap.z > 0.0 && rr.z < -0.02) {
vec2 uv = vec2(rr.x / -rr.z / uLakeMap.x * 0.5 + 0.5, rr.y / -rr.z / uLakeMap.y);
if (uv.y < 1.0) sky = mix(sky, textureLod(uLakeSky, clamp(uv, vec2(0.002), vec2(0.998)), 0.0).rgb, uLakeMap.z * smoothstep(0.0, 0.1, 1.0 - uv.y) * lakeK);
}


float sd = rr.x >= 0.0 ? 1.0 : -1.0;
float dp = abs(vSnow.x) - vEdge + 11.0 - sd * vSnow.x;
float ta = dp / max(abs(rr.x), 0.03);
float hr = ta * rr.y;
float zr = vWorldPos.z + rr.z * ta;


#ifdef STREET
float tips = -1e4;
#else
float tips = 16.5 + 7.0 * vnoise(vec2(zr * 0.07, sd + 2.0)) + 4.0 * abs(fract(zr * 0.21) - 0.5) + 2.5 * abs(fract(zr * 0.53 + 0.3) - 0.5);
#endif
float near = 1.0 - smoothstep(90.0, 340.0, ta);
vec3 stood = mix(uLakeTrees, uFog, 0.12 + 0.5 * smoothstep(40.0, 240.0, ta));
stood = mix(stood, mix(uSnowShade, uSnowLit, 0.45), smoothstep(10.5, 9.0, hr));
sky = mix(sky, stood, smoothstep(tips + 0.5, tips - 0.5, hr) * near * lakeK);
}

#ifdef TRACK



sky = mix(sky, mix(uSkyZenith, uSnowDeep, 0.4), 0.7);
#else
sky = iceMirror(sky, vWorldPos, rr, lakeK);
#endif



sky = mix(sky, mix(uSkyZenith, uSnowDeep, 0.3), 0.5 * vPaint.y * (1.0 - lakeK));



sky = mix(sky, mix(uSkyZenith, uSnowDeep, 0.3), 0.5 * clamp((sky.r - sky.b) * 2.5, 0.0, 1.0) * (1.0 - lakeK));


sky = mix(sky, mix(uSkyZenith, uSnowDeep, 0.6), uGlazeCool * (1.0 - lakeK));
col = mix(col, sky * (0.72 + 0.28 * shadow), clamp(fr * 1.15, 0.0, 0.95) * iceM * (1.0 - 0.8 * vPaint.y));
if (lakeK > 0.0) {
vec2 lp = vWorldPos.xz;



vec3 tf = uFocus - vWorldPos;
if (dot(tf.xz, tf.xz) < 90.0) {
vec2 rh = normalize(rr.xz + vec2(0.0001, 0.0));
float along = dot(tf.xz, rh);
float miss = abs(tf.x * rh.y - tf.z * rh.x);
float hb = along * rr.y / max(length(rr.xz), 0.05) - (tf.y - 0.9);
float wide = mix(0.46, 0.3, smoothstep(0.16, 0.3, hb)) * mix(1.0, 0.7, smoothstep(0.6, 1.0, hb));
float fig = (1.0 - smoothstep(wide * 0.55, wide * 1.2, miss)) * smoothstep(-0.08, 0.06, hb) * (1.0 - smoothstep(1.08, 1.32, hb)) * step(0.0, along);
vec3 figC = mix(vec3(0.42, 0.16, 0.07), vec3(0.018, 0.028, 0.075), smoothstep(0.14, 0.26, hb));
figC = mix(figC, vec3(0.62, 0.06, 0.03), smoothstep(0.76, 0.84, hb) * (1.0 - smoothstep(0.9, 0.98, hb)));
figC = mix(figC, vec3(0.22, 0.05, 0.08), smoothstep(0.92, 1.0, hb));

col = mix(col, mix(figC, sky, 0.14), fig * lakeK * 0.7);
}


vec2 deep = lp - v.xz / max(v.y, 0.12) * 0.75;

if (uSnowFx > 0.0 && dist < 130.0) {
float major = iceCracks(lp * 0.05 + 3.1, footprint * 0.05, 0.13) * (1.0 - smoothstep(80.0, 130.0, dist));


col = mix(col, mix(uSnowShade, uSnowLit, 0.7), major * 0.5 * lakeK);
}
if (uSnowFx > 0.0 && dist < 30.0) {
float under = iceCracks(deep * 0.34 + 7.7, footprint * 0.34, 0.7) * (1.0 - smoothstep(16.0, 30.0, dist));
col = mix(col, mix(uSnowShade, uSnowDeep, 0.3) * 1.3, under * 0.55 * lakeK);

vec2 bq = deep * 2.6;
vec2 bc = floor(bq);
float bh = hash13(vec3(bc, 12.0));
if (bh > 0.86) {
float br = length(fract(bq) - 0.5 - (hash13z2(bc, vec2(3.0, 5.0)) - 0.5) * 0.5);
float bs = 0.09 + 0.1 * (bh - 0.86) / 0.14;
col = mix(col, mix(uSnowShade, uSnowLit, 0.8), (1.0 - smoothstep(bs * 0.7, bs + footprint * 2.6, br)) * 0.5 * lakeK * (1.0 - smoothstep(7.0, 22.0, dist)));
}
}


const vec2 WD = vec2(0.423, 0.906);
vec2 wq = vec2(dot(lp, vec2(WD.y, -WD.x)), dot(lp, WD));
float s1 = vnoise(vec2(wq.x * 0.13, wq.y * 0.0085) + 3.0);
float s2 = vnoise(vec2(wq.x * 0.52, wq.y * 0.028) + 8.0);
float s3 = vnoise(vec2(wq.x * 1.9, wq.y * 0.075) + 1.0);
float lie = smoothstep(0.5 + 0.12 * shoreIn, 0.72 + 0.1 * shoreIn, s1 * 0.62 + s2 * 0.26 + s3 * 0.12);
lie *= 1.0 - smoothstep(150.0, 260.0, dist) * 0.5;
vec3 onIce = mix(mix(uSnowShade, uSnowDeep, 0.15), uSnowLit * sunSnow * 0.9, t);
col = mix(col, onIce, lie * 0.86 * lakeK);

if (uSnowFx > 0.0 && dist < 46.0) {
float wisp = vnoise(vec2(wq.x * 0.7 + uGroundTime * 0.25, wq.y * 0.05 - uGroundTime * 0.85));
wisp = smoothstep(0.66, 0.8, wisp) * vnoise(vec2(wq.x * 3.2, wq.y * 0.32 - uGroundTime * 2.2));
col += uSnowLit * sunSnow * wisp * 0.3 * lakeK * (1.0 - smoothstep(24.0, 46.0, dist));
}
}
vec3 glaze = col;



vec2 sAz = normalize(uSunDir.xz + vec2(0.0001, 0.0));
vec2 sq = vec2(dot(vWorldPos.xz, vec2(-sAz.y, sAz.x)), dot(vWorldPos.xz, sAz));
vec3 hv = normalize(uSunDir + v);
vec3 alongV = normalize(v - ng * dot(v, ng) + vec3(0.0, 0.0, 0.0001));
vec3 acrossV = cross(ng, alongV);
float hs = dot(hv, acrossV);
float ha = dot(hv, alongV);
float hn = max(dot(hv, ng), 0.2);
float aniso = exp(-(hs * hs / 0.005 + ha * ha / 0.09) / (hn * hn));
float polish = smoothstep(0.3, 0.75, vnoise(vec2(sq.x * 1.1, sq.y * 0.035)));

float open = mix(0.2, 1.0, smoothstep(0.82, 0.96, ng.y));
#ifdef STREET


aniso *= 0.12;
#endif
col += uSunColor * aniso * (0.25 + 0.85 * polish) * iceM * shadow * open * 0.45;


float sunR = pow(max(dot(rr, uSunDir), 0.0), 14.0);
float scratch = smoothstep(0.62, 0.92, vnoise(vec2(sq.x * 6.0, sq.y * 0.06)));
col += mix(uSunColor, vec3(1.0), 0.3) * scratch * (0.012 + 0.6 * sunR) * iceM * shadow * (1.0 - smoothstep(14.0, 70.0, dist));


vec3 over = max(col - 0.6, 0.0);
col = mix(col, max(glaze, min(col, vec3(0.6)) + 0.16 * (1.0 - exp(-over / 0.16))), iceM);




vec3 dd = normalize(uDiskDir);
vec2 rA = normalize(rr.xz + vec2(0.0001, 0.0));
vec2 dA = normalize(dd.xz + vec2(0.0001, 0.0));
float acrossA = rA.x * dA.y - rA.y * dA.x;
float elevD = rr.y - dd.y;
float path = exp(-acrossA * acrossA / 0.005 - elevD * elevD / 0.08) * step(0.0, dot(rA, dA));
float runs = 0.55 + 0.45 * smoothstep(0.25, 0.7, vnoise(vec2(sq.x * 0.9, sq.y * 0.05)));
vec3 goldC = mix(mix(uSunColor, vec3(1.0, 0.78, 0.4), 0.5) * 0.86, uSunColor * 0.95, lakeK * 0.75);
#ifdef TRACK

col = mix(col, goldC, path * runs * iceM * mix(0.25, 1.0, shadow) * open * 0.92 * (1.0 - 0.75 * tIn));
#else
col = mix(col, goldC, path * runs * iceM * mix(0.25, 1.0, shadow) * open * 0.92);
#endif
}
#ifdef TRACK
if (tIn > 0.0) {








float tw = min(tFw * 1.5 + 0.0005, 0.035);
float scribe = (1.0 - smoothstep(0.015, 0.05, tFw)) * smoothstep(3.0, 9.0, dist) * vTrack.y * max(1.0 - smoothstep(tw * 0.4, tw, abs(tu - T_GLAZE_HI)), 0.6 * (1.0 - smoothstep(tw * 0.4, tw, abs(tu - T_GLAZE_LO))));

col = mix(col, mix(lit, uSnowShade, 0.22) * 0.96, scribe * 0.45 * tIn);



float rime = smoothstep(0.5, 0.72, vnoise(vec2(vTrack.w * 0.42, vWorldPos.z * 0.05) + 2.0) * 0.65 + vnoise(vec2(vTrack.w * 1.3, vWorldPos.z * 0.16) + 5.0) * 0.35);
float clear = 1.0 - smoothstep(0.25, 0.45, vnoise(vec2(vTrack.w * 0.3, vWorldPos.z * 0.035) + 9.0));
float plain = tIn * (1.0 - tGlaze) * (1.0 - tSlush);
col = mix(col, mix(col, lit * mix(sunSnow, vec3(1.0), 0.5) * mix(0.62, 0.92, t), 0.55), rime * plain * 0.55);
col = mix(col, col * mix(vec3(0.88), uSnowShade / max(uSnowLit, vec3(0.05)), 0.5), clear * plain * 0.35);
if (uSnowFx > 0.0 && dist < 22.0) {
vec2 bq = vec2(vTrack.w, vWorldPos.z) * 2.2;
vec2 bc = floor(bq);
float bh = hash13(vec3(bc, 21.0));
if (bh > 0.88) {
float br = length(fract(bq) - 0.5 - (hash13z2(bc, vec2(4.0, 6.0)) - 0.5) * 0.5);
float bs = 0.08 + 0.1 * (bh - 0.88) / 0.12;
col = mix(col, mix(uSnowShade, uSnowLit, 0.85), (1.0 - smoothstep(bs * 0.7, bs + footprint * 2.4, br)) * 0.4 * (1.0 - tSlush) * (1.0 - smoothstep(8.0, 22.0, dist)));
}
}


if (tSlush > 0.0) {
vec2 sq2 = vec2(vTrack.w, vWorldPos.z);
float cl = vnoise(sq2 * vec2(1.3, 0.45)) * 0.65 + vnoise(sq2 * vec2(3.4, 1.3) + 3.0) * 0.35;

vec3 sl = mix(mix(shade, uSnowShade, 0.3), lit * sunSnow, t * 0.7);
float lum = dot(sl, vec3(0.2126, 0.7152, 0.0722));
sl = mix(sl, vec3(lum), 0.12) * mix(0.93, 1.0, smoothstep(0.3, 0.72, cl));
sl = mix(sl, sl * mix(vec3(0.92), uSnowShade / max(uSnowLit, vec3(0.05)), 0.5), (1.0 - smoothstep(0.25, 0.5, cl)) * 0.25);
float w = 0.08 + fwx * 1.5;
float rut = oldTracks(vTrack.w, vWorldPos.z, w) * min(1.0, 0.1 / w) * (1.0 - smoothstep(20.0, 50.0, dist));
sl = mix(sl, sl * mix(vec3(0.9), uSnowShade / max(uSnowLit, vec3(0.05)), 0.5), rut * 0.5);
col = mix(col, sl, tSlush);
}
}
#endif
if (pond > 0.01) {


float brim = vnoise(vWorldPos.xz * 0.45) * 0.22;
float pk = smoothstep(0.34 + brim, 0.46 + brim, pond);
vec3 pr = reflect(-v, vec3(0.0, 1.0, 0.0));
vec3 psky = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.5, pr.y));
float pf = 0.3 + 0.7 * pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0);
vec3 water = mix(uSnowDeep * vec3(0.3, 0.42, 0.5), psky, pf) * (0.75 + 0.25 * shadow);
water += uSunColor * pow(max(dot(pr, uDiskDir), 0.0), 90.0) * 0.9 * shadow;
col = mix(col, uSnowLit * 0.92, smoothstep(0.2 + brim, 0.34 + brim, pond) * (1.0 - pk) * 0.55);
col = mix(col, water, pk);
}





float nightK = 1.0 - smoothstep(0.35, 0.6, dot(uSnowLit, vec3(0.3, 0.59, 0.11)));
if (nightK > 0.0 && ice < 0.5) {


float drift = vnoise(vWorldPos.xz * vec2(0.045, 0.014));
float lift = smoothstep(-0.05, 0.4, ndl);
col *= 1.0 + (drift - 0.45) * 0.42 * nightK * mix(0.6, 1.0, lift);
float rip = vnoise(vec2(vWorldPos.x * 1.05 + drift * 5.0, vWorldPos.z * 0.085));
float crest = smoothstep(0.6, 0.78, rip) * smoothstep(0.92, 0.78, rip);
col += uSunColor * uSnowLit * crest * 0.16 * nightK * lift * smoothstep(5.0, 12.0, dist) * (1.0 - smoothstep(70.0, 120.0, dist));
}
float glint = 0.0;

float glintFar = mix(44.0, 72.0, nightK);
if (dist < glintFar && uSparkle > 0.0) {
vec2 gp = vWorldPos.xz * 2.4;
vec2 cell = floor(gp);
float h = hash13(vec3(cell, 5.0));


float nearG = 1.0 - smoothstep(4.0, 18.0, dist);


float toSun = smoothstep(0.35, 0.95, dot(normalize(vWorldPos.xz - cameraPosition.xz + vec2(0.0001, 0.0)), normalize(uSunDir.xz + vec2(0.0001, 0.0))));






float gather = toSun * uRelief.w * dayK;
if (h > 0.5 - 0.12 * nightK - 0.1 * nearG - 0.14 * gather) {
vec2 pt = cell + 0.18 + 0.64 * hash13z2(cell, vec2(1.7, 9.2));
vec2 o = (gp - pt) / 2.4;
float rad = 0.008 + 0.004 * nearG + dist * 0.0021;

vec2 q = vec2(o.x, o.y * max(abs(dot(v, n)), 0.12)) / rad;



float farG = smoothstep(4.0, 10.0, dist);
q = mix(q, o / max(vec2(fwx, fwz) * 1.7, vec2(0.0005)), farG);
float core = smoothstep(1.0, 0.0, length(q));
float rays = (smoothstep(0.3, 0.0, abs(q.y)) * smoothstep(3.0, 0.0, abs(q.x)) + smoothstep(0.3, 0.0, abs(q.x)) * smoothstep(3.0, 0.0, abs(q.y))) * (1.0 - farG);
#ifdef TRACK


rays *= 1.0 - tIn;
#endif
vec2 ftilt = (hash13z2(cell, vec2(2.3, 6.1)) - 0.5) * 2.2;
float fm = facetMirror(n, ftilt, v);
float on = smoothstep(0.94 - 0.1 * nightK - 0.03 * gather, 0.985 - 0.06 * nightK - 0.015 * gather, fm);

float facing = (0.55 + 0.6 * fract(h * 37.0)) * (1.0 + 0.35 * powderK) + 0.3 * toSun;
glint = on * (core * core + rays * 0.45) * facing * uSparkle * (1.0 - ice * 0.6) * (1.0 - smoothstep(glintFar * 0.64, glintFar, dist));
col += uSunColor * glint * smoothstep(0.05 - 0.15 * nightK, 0.45 - 0.15 * nightK, ndl) * mix(shadowR, 1.0, 0.45 * nightK) * 3.4;
}
}
if (uSnowFx > 0.0 && dist < 22.0 && ice < 0.5) {



vec2 mp = vWorldPos.xz * 7.0;
vec2 mc = floor(mp);
float mh = hash13(vec3(mc, 21.0));
float mSun = smoothstep(0.3, 0.95, dot(normalize(vWorldPos.xz - cameraPosition.xz + vec2(0.0001, 0.0)), normalize(uSunDir.xz + vec2(0.0001, 0.0))));
if (mh > 0.5 - 0.1 * mSun) {
vec2 mpt = mc + 0.2 + 0.6 * hash13z2(mc, vec2(4.1, 6.6));
vec2 mo = (mp - mpt) / 7.0;

vec2 mq = mo / max(vec2(fwx, fwz) * 1.1, vec2(0.002));

float mon = smoothstep(0.93, 0.98, facetMirror(n, (hash13z2(mc, vec2(1.9, 3.3)) - 0.5) * 2.2, v));
vec3 prism = mix(vec3(1.0), 0.5 + 0.5 * cos(6.2831 * (mh * 7.0 + vec3(0.0, 0.33, 0.67))), 0.1);
col += mix(uSunColor, vec3(1.0), 0.3) * prism * smoothstep(1.0, 0.25, length(mq)) * mon * (1.0 - smoothstep(12.0, 22.0, dist)) * (1.0 + 0.8 * mSun) * smoothstep(0.0, 0.35, ndl) * mix(shadowR, 1.0, 0.3) * 1.8 * uSparkle;
}
}
if (vPaint.y > 0.01) {


float scribe = smoothstep(0.1, 0.4, vPaint.y) * (1.0 - smoothstep(0.4, 0.8, vPaint.y));



col += mix(uSnowLit, vec3(1.0), 0.4) * scribe * 0.22;
vec2 sq = vWorldPos.xz * vec2(0.8, 0.22);
vec2 sc = floor(sq);
float sh = hash13(vec3(sc, 31.0));
float st = fract(sh * 17.0 + dot(v, vec3(9.0, 3.0, 13.0)) * 1.4);
vec2 so = (fract(sq) - 0.5) / max(vec2(fwx * 0.8, fwz * 0.22) * 2.6, vec2(0.04));
col += mix(uSunColor, vec3(1.0), 0.5) * step(0.5, sh) * smoothstep(0.78, 0.9, st) * max(0.0, 1.0 - length(so)) * vPaint.y * 3.2;
}
if (vRock.x > 0.004) {



float kind = uRockStyle.z;
vec2 tilt;
float tone;
float shelf;
float crack;
rockCells(vec2(vRock.z, vRock.y), footprint, tilt, tone, shelf, crack);
float fine = 1.0 - smoothstep(0.1, 0.42, footprint);
float rk = smoothstep(0.46, 0.54, vRock.x + (tone - 1.0) * 0.55 * fine);
vec3 gn = normalize(vNormalW);
vec3 fl = normalize(cross(dpx, dpy));
fl *= sign(dot(fl, gn));



float meshK = kind > 0.5 && kind < 1.5 ? 0.8 : 0.4;
gn = normalize(mix(fl, gn, meshK + (1.0 - meshK) * smoothstep(40.0, 120.0, dist)));
vec3 tu = cross(vec3(0.0, 1.0, 0.0), gn);
tu /= max(length(tu), 0.08);
vec3 tv = cross(gn, tu);
vec3 rn = normalize(gn + (tu * tilt.x + tv * tilt.y) * fine);
float ndr = dot(rn, uSunDir);
float tr = smoothstep(-0.05, 0.5, ndr);

tr = mix(tr, (floor(tr * 2.999) + 0.5) / 3.0, 0.75) * mix(0.14, 1.0, shadow);
vec3 sunRock = mix(vec3(1.0), sunN, 0.45);
vec3 rc = mix(uRockShade, uRockLit * sunRock, tr);
rc *= mix(1.0, tone, fine);
float over = vRock.y / max(vRock.w, 14.0);
if (kind > 0.5 && kind < 1.5) {

float dk = clamp(over, 0.0, 1.0);
vec3 ramp = mix(uRockDeep, uRockShade * 1.15, smoothstep(0.0, 0.5, dk));
ramp = mix(ramp, uRockLit, smoothstep(0.42, 1.0, dk) * (0.35 + 0.65 * tr));


float tone3 = tone < 0.87 ? 0.5 : tone < 1.08 ? 0.94 : 1.42;
rc = ramp * mix(1.0, mix(tone, tone3, 0.8), mix(0.55, 1.0, fine)) + uRockLit * 0.1 * tr;
float fres = pow(1.0 - clamp(dot(rn, v), 0.0, 1.0), 3.0);
rc += mix(uSkyHorizon, uSnowLit, 0.5) * fres * 0.25;
rc += uSunColor * pow(max(dot(reflect(-v, rn), uSunDir), 0.0), 26.0) * 0.5 * shadow;
rc = mix(rc, uRockLit * 1.15, crack * fine * (0.45 + 0.45 * dk));



float caveR = clamp(uHazardDim / 0.75, 0.0, 1.0);
caveR = caveR * caveR * caveR;
rc *= caveR;



rc += uRockGlow * smoothstep(0.02, 0.2, dk) * (1.0 - smoothstep(mix(0.12, 0.22, caveR), mix(0.34, 0.62, caveR), dk)) * (0.35 + 0.65 * tone * tone) * (1.0 - 0.6 * dayK);


rc = mix(rc, uKey2.rgb * (0.5 + 0.4 * tone), uKey2.a * smoothstep(0.5, 1.0, dk) * (0.3 + 0.7 * tr) * 0.55);
} else {

rc = mix(rc, uRockDeep, (1.0 - smoothstep(0.0, 0.34, abs(over))) * 0.55 * step(0.5, vRock.w));
}
if (kind > 2.5) rc = mix(rc, uRockDeep, crack * fine * 0.8);
float lay = shelf * fine;
if (kind < 0.5) {
vec3 sn = mix(mix(uSnowShade, uSnowDeep, 0.25), uSnowLit * sunSnow * 0.92, tr);
rc = mix(rc, sn, lay);
} else if (kind > 2.5) {
rc = mix(rc, uRockLedge * (0.55 + 0.6 * tr) * (0.8 + 0.3 * tone), lay * 0.92);
} else {
rc = mix(rc, uRockLedge * (0.5 + 0.7 * tr), lay);
}
float fresR = 1.0 - clamp(dot(rn, v), 0.0, 1.0);
rc += uRim * fresR * fresR * fresR * 0.1 * (0.35 + 0.65 * tr);
col = mix(col, rc, rk);
if (kind > 1.5 && kind < 2.5) {

float breathe = 0.7 + 0.3 * sin(uGroundTime * 1.1 + vRock.z * 0.13);
col += uRockGlow * crack * rk * breathe * (1.0 - smoothstep(24.0, 80.0, dist)) * (1.0 - 0.6 * shelf);
}
}
if (uLocalCount > 0.0) {



vec3 L = localLight(vWorldPos, n, uLocalCount);

if (uPoolSilver.w > 0.0) col = silverPool(col, L, uSnowFx <= 0.0 ? 1.0 : 0.0);
else {
if (uSnowFx <= 0.0) {
float li = max(L.r, max(L.g, L.b));
vec3 L0 = L;
L *= (smoothstep(0.03, 0.06, li) * 0.22 + smoothstep(0.22, 0.27, li) * 0.4) / max(li, 0.001);


if (uPoolSoft > 0.0) {
float lv = dot(col, vec3(0.2126, 0.7152, 0.0722));


vec3 Lw = L0 * (smoothstep(0.012, 0.1, li) * 0.22 + smoothstep(0.17, 0.32, li) * 0.4) / max(li, 0.001);
vec3 ls = mix(vec3(max(Lw.r, max(Lw.g, Lw.b))), Lw, 0.8) * max(1.0 - lv, 0.0) * 0.75;
L = mix(L, ls, uPoolSoft);
}
}
col += L * mix(vec3(0.86, 0.88, 0.94), uRockLit * 1.3, smoothstep(0.46, 0.54, vRock.x));
}


if (uSnowFx <= 0.0 && max(L.r, max(L.g, L.b)) > 0.001) col /= max(1.0, max(col.r, max(col.g, col.b)));
}
if (uLantern > 0.0) {





float pool = lanternPool(vWorldPos.xz, uLanternLow) * uLantern;
#ifdef TRACK




pool *= 1.0 - smoothstep(0.6, 1.5, abs(vWorldPos.y - uLanternLow.y));
#endif
vec3 lamp = lanternLamp(uLanternColor);

lamp *= (0.55 + 0.45 * clamp(n.y, 0.0, 1.0)) * (1.0 + dot(rip, normalize(uLanternPos.xz - vWorldPos.xz + vec2(0.0001, 0.0))) * 0.55);
col = col * (1.0 - 0.88 * min(pool, 1.0)) + lamp * pool * 1.1;
col += uLanternColor * glint * pool * 2.5;
}





if (uBestHW > 0.0) {
float m = distBand(uBestZ, uBestX, uBestHW, 0.175 + 0.5 * uBestK, fwz);
vec3 bc = uBestC * (1.4 + 1.1 * uBestK);
col += uBestC * bandSpill(uBestZ, uBestX, uBestHW, 0.7 + 1.2 * uBestK) * (0.2 + 0.4 * uBestK);
col = mix(col, bc * mix(0.86, 1.0, shadow), m);
if (uBestWave > 0.0) {


float down = uBestZ - vWorldPos.z;
float d = down - uBestWave;
float wave = exp(-abs(d) / 0.45) + (d < 0.0 && down > 0.0 ? exp(d / 3.5) * 0.35 : 0.0);
col += uBestC * wave * uBestK * 1.1 * (1.0 - smoothstep(uBestHW - 1.5, uBestHW, abs(vWorldPos.x - uBestX)));
}
}
if (uFriendHW > 0.0) {
float m = distBand(uFriendZ, uFriendX, uFriendHW, 0.175, fwz);
col += uFriendC * bandSpill(uFriendZ, uFriendX, uFriendHW, 0.7) * 0.15;
col = mix(col, uFriendC * 1.25 * mix(0.86, 1.0, shadow), m);
}
if (bigW > 0.0) {



float up = clamp(vEdge / 21.0, 0.0, 1.0);
vec3 fill = mix(uSnowShade, uSnowLit, 0.2 + 0.34 * up) * mix(vec3(1.0), vec3(0.5, 0.95, 1.12), ice);
col = mix(col, max(col, fill), bigW * 0.62);
float fe = fwidth(vEdge) + 0.001;
float row = vEdge / 3.4;
float at = abs(fract(row) - 0.5) * 3.4;
float ln = 1.0 - smoothstep(0.05 + fe * 0.4, 0.05 + fe * 1.4, at);
float dash = smoothstep(0.42, 0.46, fract(vWorldPos.z / 13.0 + floor(row) * 0.37)) * smoothstep(1.0, 0.96, fract(vWorldPos.z / 13.0 + floor(row) * 0.37));
col = mix(col, uSnowLit * mix(vec3(1.0), vec3(0.8, 1.02, 1.1), ice), ln * dash * bigW * (0.22 + 0.3 * up) * (1.0 - smoothstep(60.0, 190.0, dist)));
float rim = (1.0 - smoothstep(0.09 + fe * 0.4, 0.09 + fe * 1.4, abs(vEdge - 19.4))) * smoothstep(0.3, 0.34, fract(vWorldPos.z / 6.0));
col = mix(col, vec3(1.0, 0.77, 0.28), rim * bigW * 0.75 * (1.0 - smoothstep(120.0, 300.0, dist)));
}
col = fogged(col, vWorldPos);
gl_FragColor = vec4(col, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}
`})}function bc(e={}){return new ze({lights:!0,vertexColors:!0,alphaToCoverage:!!e.coverageFade,side:e.doubleSided?2:0,uniforms:{...gc(),...V,uTint:{value:e.tint??new R(1,1,1)},uCool:{value:e.coolShade??.45},uEmissive:{value:e.emissive??new R(0,0,0)},uEmissiveStrength:{value:e.emissiveStrength??0},uSway:{value:e.sway??0},uRimK:{value:e.rim??.3},uCloth:{value:.35},uNearFade:{value:new kt(...e.nearFade??[.9,3.2])},uStoneSnow:V.uSnowLit,uStoneShade:V.uSnowShade},defines:{LAMP_AIR:1,...e.bob?{BOB:1}:{},...e.clearFocus?{CLEAR_FOCUS:1}:{},...e.coverageFade?{COVERAGE_FADE:1}:{},...e.hazard?{HAZARD:1}:{},...e.glowMask?{GLOW_MASK:1}:{},...e.ice?{ICE:1}:{},...e.aerial?{AERIAL:1}:{},...e.cloth?{CLOTH:1}:{},...e.stone||e.hazard?{STONE:1}:{},...e.hero?{HERO:1}:{},...e.deepClear?{DEEP_CLEAR:1}:{}},vertexShader:`
${pc}
#ifdef CLOTH
attribute float aSway;
uniform float uCloth;
#endif
uniform float uTime;
uniform float uSway;
uniform vec2 uNearFade;
uniform vec3 uFocus;
uniform float uFocusClear;
uniform float uResults;
uniform float uTitleClear;
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying vec3 vColor;
varying float vGlow;
varying vec4 vClip;
varying float vLocalY;
varying float vCull;
/** Closest distance between segments p1-q1 and p2-q2. */
float segSeg(vec3 p1, vec3 q1, vec3 p2, vec3 q2) {
vec3 d1 = q1 - p1;
vec3 d2 = q2 - p2;
vec3 r = p1 - p2;
float a = dot(d1, d1);
float e = dot(d2, d2);
float f = dot(d2, r);
float c = dot(d1, r);
float b = dot(d1, d2);

float den = a * e - b * b;
float s = clamp((b * f - c * e) / max(den, 1e-5), 0.0, 1.0) * step(1e-5, den);
float t = (b * s + f) / max(e, 1e-5);
if (t < 0.0) {
t = 0.0;
s = clamp(-c / max(a, 1e-5), 0.0, 1.0);
} else if (t > 1.0) {
t = 1.0;
s = clamp((b - c) / max(a, 1e-5), 0.0, 1.0);
}
return length(p1 + d1 * s - p2 - d2 * t);
}
void main() {
vColor = color;
vLocalY = position.y;
vCull = 0.0;
#ifdef USE_INSTANCING_COLOR
vColor *= instanceColor;
#endif
vGlow = 0.0;
#include <beginnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#ifdef USE_INSTANCING
vec3 ip = instanceMatrix[3].xyz;
float phase = ip.x * 0.37 + ip.z * 0.21;
#else
float phase = 0.0;
#endif
if (uSway > 0.0) {
float k = max(transformed.y, 0.0) / 6.0;
transformed.x += sin(uTime * 1.3 + phase) * uSway * k * k;
transformed.z += cos(uTime * 1.1 + phase * 1.3) * uSway * 0.6 * k * k;
}
#ifdef CLOTH
if (aSway > 0.0) {


vec3 cw = (modelMatrix * vec4(transformed, 1.0)).xyz;
float cph = cw.x * 0.23 + cw.z * 0.19;
float g = sin(uTime * 2.1 + cph) * 0.62 + sin(uTime * 3.4 + cph * 1.7 + 1.3) * 0.38;
transformed.x += g * aSway * uCloth * 0.55;
transformed.z += g * aSway * uCloth;
transformed.y += abs(g) * aSway * uCloth * 0.3;
}
#endif
#ifdef BOB
float a = uTime * 2.2 + phase * 3.0;
float ca = cos(a);
float sa = sin(a);
transformed = vec3(transformed.x * ca - transformed.z * sa, transformed.y + sin(uTime * 3.0 + phase * 5.0) * 0.12, transformed.x * sa + transformed.z * ca);
objectNormal = vec3(objectNormal.x * ca - objectNormal.z * sa, objectNormal.y, objectNormal.x * sa + objectNormal.z * ca);
vGlow = 1.0;
#ifdef USE_INSTANCING


vec3 gc = (modelMatrix * vec4(ip, 1.0)).xyz;
float keepG = smoothstep(uNearFade.x, uNearFade.y, distance(gc, cameraPosition));
vec3 segG = uFocus - cameraPosition;
float segGL = length(segG);
vec3 segGD = segG / max(segGL, 0.001);
float alongG = dot(gc - cameraPosition, segGD);
float offG = length(gc - (cameraPosition + segGD * alongG));
if (alongG > 0.0 && alongG < segGL - 1.2) keepG = min(keepG, smoothstep(0.8, 2.0, offG));
#ifdef CLEAR_FOCUS




float gd = distance(gc, uFocus);
float crowd = smoothstep(mix(1.0, 2.4, uFocusClear), mix(1.7, 3.4, uFocusClear), gd);
vec4 rv = viewMatrix * vec4(uFocus, 1.0);
vec4 gv = viewMatrix * vec4(gc, 1.0);
if (rv.z < -0.5 && gv.z < -0.3) {


vec2 reach = vec2(0.85, 1.0) / -rv.z + 0.42 / -gv.z;
float ov = length((gv.xy / -gv.z - rv.xy / -rv.z) / reach);
crowd = min(crowd, mix(1.0, smoothstep(1.0, 1.3, ov), 1.0 - smoothstep(7.0, 12.0, gd)));
}
keepG = min(keepG, crowd);
#endif


if (uResults > 0.0) {
vec4 cg = projectionMatrix * viewMatrix * vec4(gc, 1.0);
if (cg.w > 0.1) {
vec2 e = abs(cg.xy / cg.w) + vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * 0.5 / cg.w;
keepG = min(keepG, mix(1.0, smoothstep(1.0, 0.92, max(e.x, e.y)), uResults));
}
}
transformed *= keepG;
#endif
#endif
#if defined(HAZARD) && defined(USE_INSTANCING)




if (uResults > 0.0) {
vec3 b0 = (modelMatrix * vec4(ip, 1.0)).xyz;
float sx = min(length(instanceMatrix[0].xyz), 2.0);
vec3 b1 = b0 + vec3(0.0, 5.0 * length(instanceMatrix[1].xyz), 0.0);
vec3 sl = uFocus - cameraPosition;
float sll = length(sl);
vec3 a1 = cameraPosition + sl * max(sll - 1.3, 0.0) / max(sll, 0.001);
float line = segSeg(cameraPosition, a1, b0, b1) - sx * 1.1;
float lens = segSeg(cameraPosition, cameraPosition, b0, b1) - sx * 0.8;
vCull = max(1.0 - smoothstep(0.9, 1.3, line), 1.0 - smoothstep(3.6, 4.4, lens));
}



if (uTitleClear > 0.0) {
vec3 t0 = (modelMatrix * vec4(ip, 1.0)).xyz;
vec4 rv = viewMatrix * vec4(uFocus, 1.0);
vec4 bv = viewMatrix * vec4(t0 + vec3(0.0, 0.5, 0.0), 1.0);
float back = rv.z - bv.z;
if (rv.z < -0.5 && back > -0.5 && back < 25.0) {


vec2 off = (bv.xy / -bv.z - rv.xy / -rv.z) * -rv.z;
float hl = min(length(instanceMatrix[0].xyz), 8.0) * 0.5 * (rv.z / bv.z);
float ov = length(off / vec2(1.5 + hl, 1.4 + hl * 0.4));
vCull = max(vCull, (1.0 - smoothstep(0.9, 1.25, ov)) * (1.0 - smoothstep(18.0, 25.0, back)));
}
}
#endif
#include <project_vertex>
vClip = gl_Position;
#include <worldpos_vertex>
#include <shadowmap_vertex>
vec4 wp4 = vec4(transformed, 1.0);
vec3 nrm = objectNormal;
#ifdef USE_INSTANCING
wp4 = instanceMatrix * wp4;
nrm = mat3(instanceMatrix) * nrm;
#endif
wp4 = modelMatrix * wp4;
vWorldPos = wp4.xyz;
vNormalW = normalize(mat3(modelMatrix) * nrm);
}
`,fragmentShader:`
${mc}
${uc}
uniform vec3 uTint;
uniform float uSway;
uniform float uRimK;
uniform vec3 uFocus;
uniform vec2 uNearFade;
uniform float uCool;
uniform vec3 uEmissive;
uniform float uEmissiveStrength;
uniform float uHazardDim;
uniform float uResults;
uniform float uTitleClear;
uniform float uGiftGlow;
uniform float uShadowK;
uniform float uHazardFog;
uniform float uDayK;
uniform vec3 uStoneSnow;
uniform vec3 uStoneShade;
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying vec3 vColor;
varying float vGlow;
varying vec4 vClip;
varying float vLocalY;
varying float vCull;
${fc}
void main() {
vec3 n = normalize(vNormalW);
vec3 v = normalize(cameraPosition - vWorldPos);

float fwy = fwidth(vWorldPos.y) + fwidth(vWorldPos.x) * 0.15;
float shadow = 1.0;
#ifdef USE_SHADOWMAP
shadow = mix(1.0, getShadowMask(), uShadowK);
#endif


shadow = farShadow(vWorldPos, shadow);
float keep = 1.0;
#ifndef BOB

float dCam = length(cameraPosition - vWorldPos);
vec3 seg = uFocus - cameraPosition;
float segL = length(seg);
vec3 segD = seg / max(segL, 0.001);
float along = dot(vWorldPos - cameraPosition, segD);
float los = 1.0;
if (along > 0.0 && along < segL - 0.8) los = smoothstep(0.7, 2.2, length(vWorldPos - (cameraPosition + segD * along)));
keep = min(smoothstep(uNearFade.x, uNearFade.y, dCam), los);
#ifdef HAZARD



keep = min(keep, smoothstep(uNearFade.x + 1.4 * uResults, uNearFade.y + 1.2 * uResults, dCam));



vec3 fwdV = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
float rd = dot(uFocus - cameraPosition, fwdV);
float side = smoothstep(0.6, 0.9, abs(vClip.x / max(vClip.w, 0.001))) * smoothstep(rd + 2.5, rd + 0.5, dot(vWorldPos - cameraPosition, fwdV));
keep = min(keep, mix(1.0, smoothstep(3.0, 7.0, dCam), side));
keep = min(keep, 1.0 - vCull * max(uResults, uTitleClear));
#endif
#ifdef COVERAGE_FADE



keep = smoothstep(0.42, 0.58, keep);
if (keep < 0.02) discard;
#else
if (keep < 1.0) {







float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uNoiseFrame * 5.588238, vec2(0.06711056, 0.00583715))));


if (ign >= (keep - 0.475) / 0.05) discard;
}
keep = 1.0;
#endif
#endif
vec3 base = vColor * uTint;
float stoneK = 0.0;
float ledgeK = 0.0;
#if defined(STONE) && !defined(ICE)
if (uSway <= 0.0) {





float hiS = max(base.r, max(base.g, base.b));
float loS = min(base.r, min(base.g, base.b));
stoneK = (1.0 - smoothstep(0.5, 0.68, (hiS - loS) / max(hiS, 0.001))) * smoothstep(0.004, 0.014, hiS) * (1.0 - smoothstep(0.4, 0.58, loS));
if (stoneK > 0.01) {
const float BED = 1.15;
float wy = vWorldPos.y + vWorldPos.x * 0.11 + vWorldPos.z * 0.06 + 0.32 * sin(vWorldPos.x * 0.29 + vWorldPos.z * 0.21);
float bq = wy / BED;
float bi = floor(bq);
float bf = bq - bi;
float bh = hash13(vec3(bi, floor((vWorldPos.x + vWorldPos.z * 0.7) * 0.09 + bi * 0.37), 5.0));
float fineS = stoneK * (1.0 - smoothstep(0.3, 0.8, fwy / BED));
float tone = bh < 0.34 ? 0.76 : bh < 0.67 ? 1.0 : 1.24;
float parting = 1.0 - smoothstep(0.0, 0.07 + fwy / BED, bf);
base *= mix(1.0, tone * (1.0 - 0.35 * parting), fineS);
ledgeK = fineS * step(0.45, fract(bh * 7.31)) * smoothstep(0.84 - fwy / BED, 0.9, bf);
}
}
#endif
vec3 shade = mix(base * 0.42, uShadeTint * (0.35 + 0.4 * dot(base, vec3(0.33))), uCool);


vec3 sunN = uSunColor / max(max(uSunColor.r, uSunColor.g), max(uSunColor.b, 0.001));
float whiteK = smoothstep(0.78, 0.92, min(base.r, min(base.g, base.b))) * uDayK;
vec3 litBase = mix(base, base * mix(vec3(1.0), sunN, 0.15) / max(uSunColor, vec3(0.05)), whiteK);
vec3 col = toonLightK(litBase, shade, n, v, shadow, uRimK);
#if defined(STONE) && !defined(ICE)
if (stoneK > 0.01) {

float tS = smoothstep(-0.12, 0.42, dot(n, uSunDir)) * mix(0.18, 1.0, shadow);
vec3 snowC = mix(mix(uStoneShade, uShadeTint, 0.3), uStoneSnow * mix(uSunColor, vec3(1.0), 0.6 * uDayK) * 0.9, tS);
float lie = max(smoothstep(0.52, 0.74, n.y) * stoneK, ledgeK * smoothstep(-0.35, 0.2, n.y));
col = mix(col, snowC, lie * 0.92);
}
#endif
vec3 L = vec3(0.0);
if (uLocalProps > 0.0) {
L = localLight(vWorldPos, n, uLocalProps);
#ifdef HAZARD


float frL = 1.0 - clamp(dot(n, v), 0.0, 1.0);
col += (base * 0.3 + 0.03) * L * (0.35 + 1.5 * frL * frL);
#else

col += (base * 0.9 + 0.05) * L;
#endif
}
#ifdef ICE




float iceK = 1.0 - smoothstep(0.72, 0.88, min(base.r, min(base.g, base.b)));
float tipK = smoothstep(0.3, 4.6, vLocalY);
float fr = 1.0 - clamp(dot(n, v), 0.0, 1.0);

vec3 body = mix(base, vec3(0.78, 0.94, 1.0), tipK * 0.4 * uHazardFog) * 0.92;
vec3 iceShade = mix(base * 0.4, uShadeTint * 0.45, 0.5) * vec3(0.85, 0.92, 1.12);
float iceT = smoothstep(-0.12, 0.42, dot(n, uSunDir)) * mix(0.25, 1.0, shadow);
vec3 iceCol = mix(iceShade, body * mix(vec3(1.0), sunN, 0.3), iceT) + uHemi * 0.06;
iceCol += vec3(0.3, 0.7, 1.0) * 0.1 * (0.35 + 0.65 * tipK) * (1.0 - fr);



float heart = (1.0 - fr) * (1.0 - fr);
iceCol *= mix(vec3(1.0), vec3(0.42, 0.56, 0.82), heart * 0.6);
iceCol = mix(iceCol, vec3(0.8, 0.94, 1.0) * (0.45 + 0.55 * iceT), smoothstep(0.55, 0.95, fr) * 0.3);
float fineI = 1.0 - smoothstep(0.02, 0.09, fwy);
if (fineI > 0.0) {
float c1 = dot(vWorldPos, vec3(0.83, 0.31, 0.47)) + 0.25 * sin(vWorldPos.y * 1.3);
float c2 = dot(vWorldPos, vec3(-0.42, 0.27, 0.86)) * 0.7 + 0.2 * sin(vWorldPos.x * 1.1);
float k1 = step(0.55, hash13(vec3(floor(c1), 3.0, 7.0))) * (1.0 - smoothstep(0.012, 0.03 + fwy, abs(fract(c1) - 0.5)));
float k2 = step(0.6, hash13(vec3(floor(c2), 5.0, 1.0))) * (1.0 - smoothstep(0.012, 0.03 + fwy, abs(fract(c2) - 0.5)));
iceCol = mix(iceCol, vec3(0.82, 0.95, 1.0) * (0.5 + 0.5 * iceT), max(k1, k2) * 0.55 * fineI);
vec3 bg = vWorldPos * 2.6;
vec3 bc = floor(bg);
float bhh = hash13(bc + 4.0);
if (bhh > 0.9) {
float bd = length(fract(bg) - 0.5 - (vec3(hash13(bc + 1.0), hash13(bc + 2.0), hash13(bc + 3.0)) - 0.5) * 0.5);
iceCol = mix(iceCol, vec3(0.86, 0.96, 1.0) * (0.55 + 0.45 * iceT), (1.0 - smoothstep(0.1, 0.2, bd)) * 0.45 * fineI * heart);
}
}




float trI = liftThrough(n, v, fr * fr) * 0.8;
vec3 iceLit = body * mix(vec3(1.0), sunN, 0.3);
vec3 iceGlow = vec3(0.35, 0.74, 1.0) * mix(uSunColor, vec3(1.0), 0.5) * trI * (0.35 + 0.65 * tipK) * uHazardFog;
iceCol += min(iceGlow, max(iceLit - iceCol, vec3(0.0)) * 0.5);
#ifndef HAZARD




float caveK = clamp(uHazardDim / 0.75, 0.0, 1.0);
iceCol = iceCol * (caveK * caveK * caveK) + (base * 0.8 + 0.03) * L;
#endif
col = mix(col, iceCol, iceK);
#endif
#ifdef GLOW_MASK
float hiC = max(base.r, max(base.g, base.b));
float loC = min(base.r, min(base.g, base.b));
col += uEmissive * uEmissiveStrength * smoothstep(0.85, 0.95, hiC) * smoothstep(0.3, 0.45, (hiC - loC) / max(hiC, 0.001));
#else
col += uEmissive * uEmissiveStrength;
#endif
col += base * vGlow * 0.18;
#ifdef BOB

col += vec3(1.0, 0.62, 0.16) * uGiftGlow * (0.3 + 0.3 * max(dot(n, uSunDir), 0.0));
#endif
#ifdef HAZARD
col *= uHazardDim;
if (uSway > 0.0 && uLeaf > 0.0) {



float back = pow(max(dot(-v, uSunDir), 0.0), 2.0);
float petal = smoothstep(0.25, 0.6, max(base.r, max(base.g, base.b))) * (1.0 - smoothstep(0.8, 0.95, min(base.r, min(base.g, base.b))));


float thin = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 1.5);
col += base * mix(vec3(1.0), uSunColor, 0.5) * (uLeaf * petal * (0.14 + 0.9 * back * (0.3 + 0.7 * thin)) * (0.5 + 0.5 * n.y));


float rimL = thin * thin * max(smoothstep(-0.1, 0.7, dot(n, uSunDir)), back);
col += mix(uSunColor, vec3(1.0, 0.86, 0.8), 0.5) * (uLeaf * petal * rimL * 0.85);
}
if (uSway > 0.0) {







float thinT = 1.0 - abs(dot(n, v));
float trL = liftThrough(n, v, thinT * thinT);
if (trL > 0.0) {
float snowB = smoothstep(0.7, 0.88, min(base.r, min(base.g, base.b)));
float hiL = max(base.r, max(base.g, base.b));
float bloomK = smoothstep(0.25, 0.6, hiL) * min(uLeaf, 1.0);
vec3 petalC = mix(base / max(hiL, 0.001), vec3(1.0, 0.584, 0.701), 0.4) * mix(0.75, 0.95, thinT);
vec3 through = mix(base * 0.9 * mix(uSunColor, vec3(1.0), 0.5), petalC, bloomK);
float keepUnder = 0.3 + 0.7 * smoothstep(-0.55, 0.45, n.y);
float nearL = smoothstep(7.0, 18.0, length(cameraPosition - vWorldPos));


float rimB = mix(1.0, smoothstep(0.35, 0.8, thinT), bloomK);
col += through * trL * (1.0 - snowB) * mix(0.55, 1.15, bloomK) * rimB * keepUnder * mix(0.35, 1.0, nearL) * uHazardDim;
}
}


col *= mix(vec3(0.6, 0.66, 0.84), vec3(1.0), smoothstep(-0.25, 0.95, vLocalY));
#ifdef ICE


float sunSide = smoothstep(-0.1, 0.6, dot(normalize(n.xz + vec2(0.0001, 0.0)), normalize(uSunDir.xz + vec2(0.0001, 0.0))));
vec3 rimC = mix(vec3(0.72, 0.93, 1.0), mix(uRim, vec3(1.0, 0.86, 0.6), 0.4), sunSide);
col += rimC * pow(fr, 2.2) * 0.55 * iceK * (0.35 + 0.65 * uHazardFog);
col += uSunColor * pow(max(dot(reflect(-v, n), uSunDir), 0.0), 20.0) * 0.45 * iceK * shadow;
#endif
if (uLantern > 0.0) {

float fr2 = 1.0 - clamp(dot(n, v), 0.0, 1.0);
col += uRim * fr2 * fr2 * 0.4 * uLantern * (0.5 + 0.5 * smoothstep(-0.3, 0.4, dot(n, uSunDir)));
}
#else
col = lanternLight(col, base, vWorldPos, n);
#endif

#ifdef HERO
col = posterRim(col, base, n, v, shadow, uRimK, 1.0);
#else
col = posterRim(col, base, n, v, shadow, uRimK, 0.0);
#endif
#ifdef BOB

col = mix(fogged(col, vWorldPos), col, 0.8 * uGiftGlow);
#elif defined(HAZARD)


float dH = length(vWorldPos - cameraPosition);

col = mix(col, uMistColor, mistAt(vWorldPos, dH) * 0.7 * uHazardFog);
vec3 dirH = (vWorldPos - cameraPosition) / max(dH, 0.001);
col = mix(col, fogColor(dirH, dH), fogAmount(vWorldPos, dH) * uHazardFog);
#ifdef AERIAL


col = mix(col, fogColor(dirH, dH), smoothstep(22.0, 150.0, dH) * 0.45 * uHazardFog);
#endif
#else
col = fogged(col, vWorldPos);
#endif

gl_FragColor = vec4(col, keep);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}
`})}var xc=`
float ghostDay(vec3 snowLit) {
return smoothstep(0.25, 0.65, dot(snowLit, vec3(0.2126, 0.7152, 0.0722)));
}
float ghostBlaze(float glow) {
return clamp((glow - 1.4) / 0.8, 0.0, 1.0);
}
vec3 ghostSat(vec3 c) {
float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
return max(mix(vec3(l), c, 1.25), vec3(0.0));
}
float ghostRise(float h, float farK, float climb) {
return mix(smoothstep(mix(0.12, 0.66, climb), mix(0.86, 1.12, climb), h), 1.0, 0.45 * farK * (1.0 - climb));
}

float ghostHash(vec2 p) {
p = fract(p * vec2(0.1031, 0.1030));
p += dot(p, p.yx + 33.33);
return fract((p.x + p.y) * p.x);
}
float ghostNoise(vec2 p) {
vec2 i = floor(p);
vec2 f = fract(p);
f = f * f * (3.0 - 2.0 * f);
return mix(mix(ghostHash(i), ghostHash(i + vec2(1.0, 0.0)), f.x), mix(ghostHash(i + vec2(0.0, 1.0)), ghostHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;function Sc(e){e.stencilWrite=!0,e.stencilWriteMask=0,e.stencilFunc=517,e.stencilRef=1,e.stencilFuncMask=1}function Cc(e,t=0){let n=new ze({transparent:!0,depthWrite:!1,blending:1,premultipliedAlpha:!0,uniforms:{uColor:{value:e.clone()},uTime:V.uTime,uFade:{value:1},uBody:{value:1},uLens:{value:1},uNear:{value:1},uDim:{value:1},uMood:{value:0},uFog:V.uFog,uFogNear:V.uFogNear,uFogFar:V.uFogFar,uSunDir:V.uSunDir,uSnowLit:V.uSnowLit,uLiftK:V.uLiftK,uGlow:{value:1},uGlass:{value:t},...$o},vertexShader:`
varying vec3 vN;
varying vec3 vWorldPos;
varying float vH;
void main() {
vec4 wp = modelMatrix * vec4(position, 1.0);
vWorldPos = wp.xyz;
vN = normalize(mat3(modelMatrix) * normal);
vH = position.y;

gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`,fragmentShader:`
uniform vec3 uColor;
uniform float uTime;
uniform float uFade;
uniform float uBody;
uniform float uLens;
uniform float uNear;
uniform float uDim;
uniform float uMood;
uniform float uGlow;
uniform float uGlass;
uniform vec3 uFog;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uSunDir;
uniform vec3 uSnowLit;
uniform vec4 uLiftK;
varying vec3 vN;
varying vec3 vWorldPos;
varying float vH;
${xc}
${Jo}
void main() {
vec3 n = normalize(vN);
vec3 v = normalize(cameraPosition - vWorldPos);
float fres = 1.0 - abs(dot(n, v));
float day = ghostDay(uSnowLit);
float blaze = ghostBlaze(uGlow);

float glowK = max(blaze, uMood);
float d = length(cameraPosition - vWorldPos);

float farK = smoothstep(14.0, 45.0, d);



float band = smoothstep(0.58 - 0.18 * farK, 0.88 - 0.3 * farK, fres);
float lip = smoothstep(0.78, 0.97, fres);


float rise = ghostRise(vH, farK, 1.0 - min(uBody, uNear));

float inner = smoothstep(0.3, 0.56, fres) * (1.0 - band) * day;
vec3 kc = ghostSat(uColor);

vec3 deep = kc * kc * 0.38;
vec3 mid = kc * 0.66;
float sunK = 0.5 + 0.5 * dot(n, uSunDir);

float up = smoothstep(0.3, 1.35, vH);
vec3 face = mix(deep, mid, up * mix(1.0, 0.65 + 0.35 * sunK, day));

face = max(mix(vec3(dot(face, vec3(0.2126, 0.7152, 0.0722))), face, 1.3), vec3(0.0));

face *= mix(1.45, 1.0 + 0.3 * blaze, day) * (1.0 + 0.4 * uMood);


face = mix(face, mix(mix(kc * kc * 0.5, kc * 0.9, up), vec3(1.0), 0.12) * mix(1.25, 1.0, day), uGlass);






float thin = 1.0 - min(uLens, uNear);
face = mix(face, ghostSat(ghostSat(kc)) * mix(0.92, 0.62, thin), thin * 0.8 * day);


float farDay = smoothstep(9.0, 26.0, d) * day;
vec3 shade = mix(kc * kc * 0.17, mid * 0.55, uGlass);
face = mix(face, shade * mix(1.0, 2.0, up * sunK), 0.85 * farDay);
face = mix(face, deep * 0.85, inner * 0.5);

float faint = 1.0 - uFade;
vec3 rim = mix(kc * mix(1.3, 1.08, day), kc * 0.78, faint * day);

rim = mix(rim, kc * vec3(1.0, 0.82, 0.55) * mix(1.25, 1.0, day), uGlass);



vec3 lipCol = mix(kc, vec3(1.0), 0.12 * (1.0 - glowK)) * (1.25 + 2.4 * blaze + 0.9 * uMood);



rim = mix(rim, lipCol * mix(0.35, 1.0, rise), lip * mix(0.6, 0.9, glowK) * mix(0.3, 1.0, uNear) * mix(0.6, 1.0, uBody));
rim = mix(rim, shade * 1.3, 0.9 * farDay * (1.0 - 0.45 * lip));

float wave = sin(vWorldPos.y * 9.0 - uTime * 4.5);
float shimmer = 0.92 + 0.08 * wave;
float flicker = 0.95 + 0.05 * sin(uTime * 37.7 + vWorldPos.y * 5.0);
vec3 col = mix(face, rim, max(band, smoothstep(0.55, 1.0, wave) * 0.18));


float farLit = farShadow(vWorldPos, 1.0);
col *= mix(1.0, mix(0.78, 1.0, farLit), day);
float glint = pow(max(dot(reflect(-v, n), uSunDir), 0.0), 18.0) * farLit;
col += kc * glint * 0.5 * day;


float backG = clamp(dot(v, -normalize(uSunDir + n * 0.45)), 0.0, 1.0);
col += kc * (backG * backG * backG * fres * uLiftK.z * 0.4 * day);




float fill = mix(mix(mix(0.48, 0.66, day), mix(0.44, 0.6, day), uGlass), 0.95, farDay);
float body = fill * mix(0.8, 1.0, smoothstep(0.05, 0.45, fres)) * (1.0 + 0.3 * inner) * shimmer * mix(0.75, 1.0, uBody) * mix(0.45, 1.0, uNear) * uFade * uFade * rise;




float rimA = pow(uFade, 0.7) * mix(0.03, 1.0, rise) * mix(0.22, 1.0, uNear) * mix(0.6, 1.0, uBody);


float a = mix(body * mix(0.8, 1.0, uDim), rimA * uDim, max(band, farK * 0.6)) * flicker;
col *= mix(0.62, 1.0, uDim);

float fogF = smoothstep(uFogNear, uFogFar * 1.4, d) * (1.0 - 0.92 * glowK);

col = mix(col, uFog, fogF * 0.2);


a *= (1.0 - fogF * 0.6) * smoothstep(0.5, 1.6, d) * uLens;



vec3 core = kc * ((1.0 - day) * 0.2 + uGlass * uFade * mix(0.4, 0.12, day) + 0.35 * uMood) * (1.0 - 0.6 * band) * (1.0 - 0.8 * farDay) * a;


float cover = a * mix(0.72, 1.0, day);
vec3 c = linearToOutputTexel(vec4(col, 1.0)).rgb * a + linearToOutputTexel(vec4(core, 1.0)).rgb;
gl_FragColor = vec4(c, cover);
}
`});return Sc(n),n}function wc(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new L,l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let e in d.morphAttributes){if(!i.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;o[e]===void 0&&(o[e]=[]),o[e].push(d.morphAttributes[e])}if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=Tc(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=Tc(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function Tc(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;if(i===-1&&(i=s.gpuType),i!==s.gpuType)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new M(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}function Ec(e,t=1e-4){t=Math.max(t,2**-52);let n={},r=e.getIndex(),i=e.getAttribute(`position`),a=r?r.count:i.count,o=0,s=Object.keys(e.attributes),c={},l={},u=[],d=[`getX`,`getY`,`getZ`,`getW`],f=[`setX`,`setY`,`setZ`,`setW`];for(let t=0,n=s.length;t<n;t++){let n=s[t],r=e.attributes[n];c[n]=new r.constructor(new r.array.constructor(r.count*r.itemSize),r.itemSize,r.normalized);let i=e.morphAttributes[n];i&&(l[n]||(l[n]=[]),i.forEach((e,t)=>{let r=new e.array.constructor(e.count*e.itemSize);l[n][t]=new e.constructor(r,e.itemSize,e.normalized)}))}let p=t*.5,m=10**Math.log10(1/t),h=p*m;for(let t=0;t<a;t++){let i=r?r.getX(t):t,a=``;for(let t=0,n=s.length;t<n;t++){let n=s[t],r=e.getAttribute(n),o=r.itemSize;for(let e=0;e<o;e++)a+=`${Math.trunc(r[d[e]](i)*m+h)},`}if(a in n)u.push(n[a]);else{for(let t=0,n=s.length;t<n;t++){let n=s[t],r=e.getAttribute(n),a=e.morphAttributes[n],u=r.itemSize,p=c[n],m=l[n];for(let e=0;e<u;e++){let t=d[e],n=f[e];if(p[n](o,r[t](i)),a)for(let e=0,r=a.length;e<r;e++)m[e][n](o,a[e][t](i))}}n[a]=o,u.push(o),o++}}let g=e.clone();for(let t in e.attributes){let e=c[t];if(g.setAttribute(t,new e.constructor(e.array.slice(0,o*e.itemSize),e.itemSize,e.normalized)),t in l)for(let e=0;e<l[t].length;e++){let n=l[t][e];g.morphAttributes[t][e]=new n.constructor(n.array.slice(0,o*n.itemSize),n.itemSize,n.normalized)}}return g.setIndex(u),g}var Dc=1;function Oc(){return Dc=Dc*1664525+1013904223>>>0,Dc/4294967296}var kc=new R(`#6E6A80`),Ac=new R(`#4A4560`),jc=new R(`#7C6C84`),Mc=new R(`#E6E0DA`),Nc=new R(`#34303E`),Pc=new R(`#86627A`);function Fc(e,t,n,r,i,a){let o=t[0]-e[0],s=t[1]-e[1],c=t[2]-e[2],l=Math.hypot(o,s,c),u=new z(r,n,l,a,1,!0);return u.translate(0,l/2,0),u.rotateZ(-Math.atan2(Math.hypot(o,c),s)),u.rotateY(-Math.atan2(c,o)),u.translate(e[0],e[1],e[2]),H(u,i)}function Ic(e,t,n,r,i,a,o){for(let s=0;s<a;s++){let c=Math.atan2(t[0],t[2])+(s/Math.max(1,a-1)-.5)*1.5+(Oc()-.5)*.4,l=Math.asin(Math.max(-1,Math.min(1,t[1])))*.7+(Oc()-.5)*.7-i*.9,u=n*(.65+.45*Oc()),d=[Math.sin(c)*Math.cos(l),Math.sin(l),Math.cos(c)*Math.cos(l)];o.push(Fc(e,[e[0]+d[0]*u,e[1]+d[1]*u,e[2]+d[2]*u],.035+.012*n,.006,r,3))}}function Lc(e,t,n,r,i=0){let a=Math.atan2(t[0],t[2]),o=H(new it(n,0),r,{pos:[e[0]+t[0]*n*.45,e[1]+t[1]*n*.3-i*n*.35,e[2]+t[2]*n*.45],rot:[.25*(Oc()-.5),a,.3*(Oc()-.5)],scale:[.7+.25*Oc(),.3+.3*i,1.15+.25*Oc()],jitter:n*.2}),s=o.getAttribute(`position`),c=o.getAttribute(`color`);for(let t=0;t<s.count;t+=3){let r=(s.getY(t)+s.getY(t+1)+s.getY(t+2))/3-e[1],i=r>n*.1?1.16:r<-n*.15?.82:1;for(let e=t;e<t+3;e++)c.setXYZ(e,c.getX(e)*i,c.getY(e)*i,c.getZ(e)*i)}return o}function Rc(e,t,n,r){if(t[1]-e[1]>Math.hypot(t[0]-e[0],t[2]-e[2])*2.6)return null;let i=n*.7;return Fc([e[0],e[1]+i,e[2]],[t[0],t[1]+i*.6,t[2]],n*.85,n*.35,W,Math.max(3,r-1))}function zc(e,t){let n=[new kt(e*1.6,-.3),new kt(e,.1),new kt(.15,-.05)],r=new lt(n,t).toNonIndexed();r.deleteAttribute(`uv`),r.computeVertexNormals();let i=r.getAttribute(`position`),a=new Float32Array(i.count*3),o=W.clone().lerp(new R(`#8C96D2`),.45);for(let t=0;t<i.count;t+=3){let n=0;for(let e=t;e<t+3;e++)n+=Math.hypot(i.getX(e),i.getZ(e))/3;let r=n<e*.85?o:W;for(let e=t;e<t+3;e++)a.set([r.r,r.g,r.b],e*3)}return r.setAttribute(`color`,new M(a,3)),r}function Bc(e){switch(e){case`beech`:return{seed:9101,height:10.5,trunkR:.34,from:.36,limbs:6,reach:.42,rise:[.45,.85],fanR:1.05,hang:0,bark:kc,barkDark:Ac,twig:jc,rings:!1,twin:!1};case`oldbeech`:return{seed:9137,height:9,trunkR:.42,from:.3,limbs:5,reach:.5,rise:[.3,.7],fanR:1.15,hang:.1,bark:kc.clone().multiplyScalar(.94),barkDark:Ac,twig:jc.clone().multiplyScalar(.95),rings:!1,twin:!1};case`birch`:return{seed:9203,height:11,trunkR:.2,from:.48,limbs:7,reach:.27,rise:[.95,1.25],fanR:.82,hang:.7,bark:Mc,barkDark:Nc,twig:Pc,rings:!0,twin:!1};case`twinbirch`:return{seed:9241,height:9,trunkR:.16,from:.45,limbs:4,reach:.25,rise:[.95,1.3],fanR:.75,hang:.8,bark:Mc,barkDark:Nc,twig:Pc,rings:!0,twin:!0}}}function Vc(e,t,n,r,i,a,o,s){let c=e.height*o,l=e.trunkR*o,u=t===0?6:t===1?5:4,d=t===0?5:4,f=[n+i*c*.45+(Oc()-.5)*.25,c*.5,r+a*c*.45+(Oc()-.5)*.25],p=[n+i*c+(Oc()-.5)*.4,c,r+a*c+(Oc()-.5)*.4];if(s.push(Fc([n,-.5,r],f,l,l*.7,e.bark,u)),s.push(Fc(f,p,l*.7,l*.16,e.bark,u)),e.rings&&t<2){for(let t=.5+Oc()*.6;t<c*.62;t+=.55+Oc()*1.1){let i=t/c,a=n+(f[0]-n)*Math.min(1,i*2),o=r+(f[2]-r)*Math.min(1,i*2),d=l*(1-i*.55)*1.03;s.push(H(new z(d,d,.08+Oc()*.12,u,1,!0),e.barkDark,{pos:[a,t,o],rot:[0,Oc()*3,0]}))}s.push(Fc([n,-.4,r],[n+i*1.2,.9,r+a*1.2],l*1.04,l*.98,e.barkDark,u))}let m=[],h=e.limbs,g=Oc()*6.283;for(let i=0;i<h;i++){let a=c*(e.from+(1-e.from)*.82*i/Math.max(1,h-1)+(Oc()-.5)*.06),o=(a/c-.5)/.5,u=o<=0?[n+(f[0]-n)*(a/(c*.5)),a,r+(f[2]-r)*(a/(c*.5))]:[f[0]+(p[0]-f[0])*o,a,f[2]+(p[2]-f[2])*o],_=g+i*2.4+(Oc()-.5)*.6,v=e.rise[0]+(e.rise[1]-e.rise[0])*(.4*Oc()+.6*(i/Math.max(1,h-1))),y=c*e.reach*(1.15-.5*(i/Math.max(1,h-1)))*(.85+.3*Oc()),b=[Math.cos(_)*Math.cos(v),Math.sin(v),Math.sin(_)*Math.cos(v)],x=[u[0]+b[0]*y*.55,u[1]+b[1]*y*.42,u[2]+b[2]*y*.55],S=[x[0]+b[0]*y*.45,x[1]+(b[1]*.6+.3)*y*.45,x[2]+b[2]*y*.45],C=l*(.5-i/h*.15);if(s.push(Fc(u,x,C,C*.62,e.bark,d)),s.push(Fc(x,S,C*.62,C*.25,e.bark,d)),t<2){let e=Rc(u,x,C,d);e&&s.push(e)}if(e.seed===9137&&i===1){s.pop(),s.pop(),s.push(Fc(u,[u[0]+b[0]*.9,u[1]+.2,u[2]+b[2]*.9],C,C*.8,e.barkDark,d));continue}m.push([S,b,1]);let w=t===0?3:t===1?2:0;for(let n=0;n<w;n++){let r=n===0?x:[x[0]+(S[0]-x[0])*.55,x[1]+(S[1]-x[1])*.55,x[2]+(S[2]-x[2])*.55],i=_+(n%2==0?.75:-.75)+(Oc()-.5)*.4,a=v+.25+Oc()*.3,o=y*(.32+.18*Oc()),c=[Math.cos(i)*Math.cos(a),Math.sin(a),Math.sin(i)*Math.cos(a)],l=[r[0]+c[0]*o,r[1]+c[1]*o,r[2]+c[2]*o];if(s.push(Fc(r,l,C*.4,C*.14,e.bark,4)),t===0){let e=Rc(r,l,C*.4,4);e&&s.push(e)}m.push([l,c,.7])}}m.push([p,[0,1,0],.85]);let _=t===0?e.twin?3:4:t===1?e.twin?2:3:0,v=t===2?1.1:.62;for(let[n,r,i]of m){let a=e.twig.clone().multiplyScalar(.94+.12*Oc());_>0&&Ic(n,r,e.fanR*o*i*1.5,U(a,.8),e.hang,_,s),t<2||t===2&&i<.75||s.push(Lc(n,r,e.fanR*o*i*v*(.85+.3*Oc()),a,e.hang))}t<2&&s.push(H(new it(l*1.6,0),W,{pos:[n+i*c*e.from,c*e.from+l*.6,r+a*c*e.from],scale:[1,.35,1],jitter:.03}))}function Hc(e,t=0){let n=Bc(e);Dc=n.seed;let r=[],i=n.seed===9137?.05:.015;return Vc(n,t,0,0,i,i*.4,1,r),n.twin&&Vc(n,t,.45,.2,.09,.05,.78,r),r.push(zc(n.trunkR*(n.twin?3.2:2.6),t===2?5:7)),Cl(_l(r))}var Uc=class{constructor(){e(this,`pos`,[]),e(this,`col`,[]),e(this,`grp`,[]),e(this,`group`,0),e(this,`soft`,.6)}get triangles(){return this.pos.length/9}tri(e,t,n,r,i,a=1,o=a,s=a){let c=t[0]-e[0],l=t[1]-e[1],u=t[2]-e[2],d=n[0]-e[0],f=n[1]-e[1],p=n[2]-e[2],m=l*p-u*f,h=u*d-c*p,g=c*f-l*d;if(m*m+h*h+g*g<1e-10)return;let _=m*i[0]+h*i[1]+g*i[2]>=0,v=_?t:n,y=_?n:t,b=_?o:s,x=_?s:o;this.pos.push(e[0],e[1],e[2],v[0],v[1],v[2],y[0],y[1],y[2]),this.grp.push(this.group),this.col.push(r.r*a,r.g*a,r.b*a,r.r*b,r.g*b,r.b*b,r.r*x,r.g*x,r.b*x)}quad(e,t,n,r,i,a,o=1,s=o){this.tri(e,t,n,i,a,o,o,s),this.tri(e,n,r,i,a,o,s,s)}place(e,t,n,r,i=0,a=0,o=0){let s=Math.cos(i),c=Math.sin(i),l=Math.cos(a),u=Math.sin(a),d=Math.cos(o),f=Math.sin(o);for(let i=e*9;i<this.pos.length;i+=3){let e=this.pos[i],a=this.pos[i+1],o=this.pos[i+2],p=a*l-o*u;o=a*u+o*l,a=p,p=e*d-a*f,a=e*f+a*d,e=p,p=e*s+o*c,o=-e*c+o*s,e=p,this.pos[i]=e+t,this.pos[i+1]=a+n,this.pos[i+2]=o+r}}build(){let e=new L;return e.setAttribute(`position`,new M(new Float32Array(this.pos),3)),e.setAttribute(`color`,new M(new Float32Array(this.col),3)),e.computeVertexNormals(),this.grp.some(e=>e>0)&&this.soften(e.getAttribute(`normal`)),e.computeBoundingSphere(),e}soften(e){let t=this.pos,n=e=>`${this.grp[Math.floor(e/3)]}|${Math.round(t[e*3]*500)},${Math.round(t[e*3+1]*500)},${Math.round(t[e*3+2]*500)}`,r=new Map;for(let e=0;e<this.grp.length;e++){if(this.grp[e]===0)continue;let i=e*9,a=t[i+3]-t[i],o=t[i+4]-t[i+1],s=t[i+5]-t[i+2],c=t[i+6]-t[i],l=t[i+7]-t[i+1],u=t[i+8]-t[i+2],d=o*u-s*l,f=s*c-a*u,p=a*l-o*c;for(let t=0;t<3;t++){let i=n(e*3+t),a=r.get(i)??[0,0,0];a[0]+=d,a[1]+=f,a[2]+=p,r.set(i,a)}}for(let t=0;t<this.grp.length;t++)if(this.grp[t]!==0)for(let i=0;i<3;i++){let a=t*3+i,o=r.get(n(a)),s=Math.hypot(o[0],o[1],o[2])||1,c=e.getX(a)+(o[0]/s-e.getX(a))*this.soft,l=e.getY(a)+(o[1]/s-e.getY(a))*this.soft,u=e.getZ(a)+(o[2]/s-e.getZ(a))*this.soft,d=Math.hypot(c,l,u)||1;e.setXYZ(a,c/d,l/d,u/d)}}};function Wc(e){let t=e>>>0||1;return()=>(t=t*1664525+1013904223>>>0,t/4294967296)}function Gc(e,t){let n=Wc(t.seed),r=Math.max(5,t.sides),i=Math.max(1,t.layers),a=t.foot??.5,o=t.taper??.25,s=t.shift??.1,c=t.rough??.2,l=t.dip??0,u=t.dipZ??0,d=t.warp??.2,f=t.jut??c*.35,p=t.bays??0,m=Math.min(t.rx,t.rz),h=t.square??1,g=e=>Math.sign(e)*Math.abs(e)**+h,_=[],v=[];for(let e=0;e<r;e++)_.push((e+(n()-.5)*.5)/r*Math.PI*2),v.push(1-c*n());if(p>0){let e=n()*6.28;for(let t=0;t<r;t++)v[t]*=1-p*(.5+.5*Math.sin(_[t]*3+e))*(.6+.4*n())}let y=Math.max(...v);for(let e=0;e<r;e++)v[e]/=y;let b=[-a],x=0,S=[];for(let e=0;e<i;e++)S.push(.65+n()*.7),x+=S[e];let C=0;for(let e=0;e<i;e++)C+=S[e],b.push(C/x*t.h);let w=t.h/i,T=[];for(let e=0;e<=i;e++)T.push([n()*6.28,n()*6.28,1+Math.floor(n()*2),.5+n()*.5]);let E=[];for(let e=0;e<r;e++)E.push((.12+.5*n())*S[i-1]/x*t.h);let D=(e,n,r,o)=>{if(e>=i)return t.flat?t.h:t.h-E[n];let s=T[e],c=b[e]+r*l+o*u+d*w*s[3]*(.65*Math.sin(_[n]*s[2]+s[0])+.35*Math.sin(_[n]*3+s[1]));return Math.min(t.flat?t.h:t.h-E[n]-.02,Math.max(.04-a*.5,c))},O=[],k=1;for(let e=0;e<i;e++){let a=e===i-1,c=e===0?0:s*(.4+.6*n()),l=n()*Math.PI*2,u=Math.max(0,1-c),d=Math.min(k,u),p=Math.cos(l)*c*m,h=Math.sin(l)*c*m,y=[],x=[];for(let i=0;i<r;i++){let r=v[i]*(1-f*(a&&t.flat?.3:1)*n()),o=g(Math.cos(_[i]))*t.rx*d*r+p,s=g(Math.sin(_[i]))*t.rz*d*r+h,c=g(Math.cos(_[i]))*t.rx*d*r*.95+p,l=g(Math.sin(_[i]))*t.rz*d*r*.95+h,u=D(e+1,i,c,l),m=e===0?t.ground?Math.min(t.ground(o,s)-1,u-.2):b[0]:Math.min(u,D(e,i,o,s));y.push([o,m,s]),x.push([c,u,l])}O.push({lo:y,hi:x,cx:p,cz:h,tone:e%t.rock.length}),k=d-o/Math.max(1,i-1)*(.5+n()),k=Math.max(1-o-.1,k)}let A=[0,-1,0],ee=[0,1,0],te=e.group;for(let a=0;a<i;a++){let o=O[a],s=t.rock[o.tone];t.smooth&&(e.group=1e3+a);for(let i=0;i<r;i++){let a=(i+1)%r,c=[(o.lo[i][0]+o.lo[a][0])/2-o.cx,0,(o.lo[i][2]+o.lo[a][2])/2-o.cz],l=.9+n()*.2,u=n()<.2?t.rock[(o.tone+1)%t.rock.length]:s;e.quad(o.lo[i],o.lo[a],o.hi[a],o.hi[i],u,c,.78*l,1.06*l)}if(e.group=te,a===i-1)break;let c=O[a+1],l=t.rock[0];for(let n=0;n<r;n++){let i=(n+1)%r,a=(o.hi[n][0]+o.hi[i][0])/2,s=(o.hi[n][2]+o.hi[i][2])/2,u=(c.lo[n][0]+c.lo[i][0])/2,d=(c.lo[n][2]+c.lo[i][2])/2,f=Math.hypot(u-o.cx,d-o.cz),p=Math.hypot(a-o.cx,s-o.cz)-f;if(p>0){if(t.lie&&p>m*(t.lieMin??.05)){let r=Math.max(0,Math.min(p*.7,(Math.min(c.hi[n][1],c.hi[i][1])-Math.max(c.lo[n][1],c.lo[i][1]))*.45)),a=[c.lo[n][0],c.lo[n][1]+r,c.lo[n][2]],s=[c.lo[i][0],c.lo[i][1]+r,c.lo[i][2]];e.quad(o.hi[n],o.hi[i],s,a,t.lie,ee,.93,1)}else e.quad(o.hi[n],o.hi[i],c.lo[i],c.lo[n],t.rock[t.rock.length-1],ee,1.05)}else e.quad(o.hi[n],o.hi[i],c.lo[i],c.lo[n],l,A,.62)}}let ne=O[i-1];if(t.flat){let i=t.lie??t.rock[t.rock.length-1],a=[ne.cx,t.h+.02,ne.cz];for(let o=0;o<r;o++){let s=(o+1)%r,c=[ne.hi[o][0],t.h+.02,ne.hi[o][2]],l=[ne.hi[s][0],t.h+.02,ne.hi[s][2]];if(e.tri(a,c,l,i,ee),!t.lie)continue;let u=.22+.2*n(),d=[ne.cx+(c[0]-ne.cx)*1.03,t.h-u,ne.cz+(c[2]-ne.cz)*1.03],f=[ne.cx+(l[0]-ne.cx)*1.03,t.h-u*(.7+.5*n()),ne.cz+(l[2]-ne.cz)*1.03];e.quad(d,f,l,c,i,[c[0]-ne.cx,.4,c[2]-ne.cz],.88,1)}}else{let i=[ne.cx+(n()-.5)*m*.3,t.h,ne.cz+(n()-.5)*m*.3];for(let a=0;a<r;a++){let o=(a+1)%r,s=ne.hi[a],c=ne.hi[o],l=t.lie&&n()<.72;e.tri(i,s,c,l?t.lie:t.rock[t.rock.length-1],ee,l?.96+n()*.04:1.02)}}let re=t.apron??0;if(re>0&&t.lie){let i=O[0];for(let o=0;o<r;o++){let s=(o+1)%r,c=(e,r)=>{let i=r?e[0]:e[0]*(1+re),o=r?e[2]:e[2]*(1+re),s=t.ground?t.ground(i,o):0;return[i,r?s+.16*t.h*(.5+n()):s-(t.ground?.15:a),o]},l=c(i.lo[o],!0),u=c(i.lo[s],!0);e.quad(c(i.lo[o],!1),c(i.lo[s],!1),u,l,t.lie,[i.lo[o][0],m,i.lo[o][2]],.95,1)}}}function Kc(e){let t=new Uc;return Gc(t,e),t.build()}function qc(e,t,n){let r=e.triangles,i=t.foot??.4,a=t.yaw??0,o=t.slant??[0,0],s=[],c=[];for(let e=0;e<6;e++){let n=a+e/6*Math.PI*2,r=Math.cos(n)*t.r,l=Math.sin(n)*t.r;s.push([r*1.04,-i,l*1.04]),c.push([r,t.h-Math.abs(o[0])*t.r-Math.abs(o[1])*t.r+r*o[0]+l*o[1],l])}let l=Math.max(1,Math.floor(t.drums??1)),u=Math.min(...c.map(e=>e[1])),d=[];for(let e=1;e<l;e++)d.push(u*((e+(n()-.5)*.5)/l));let f=s;for(let r=0;r<l;r++){let i=r===l-1,o=r===0?1:.84+.1*n(),s=r===0?0:(n()-.5)*.3,u=r===0?0:(n()-.5)*.12*t.r,p=r===0?0:(n()-.5)*.12*t.r,m=e=>c.map((n,r)=>{let i=a+s+r/6*Math.PI*2;return e===null?[n[0]*o,n[1],n[2]*o]:[Math.cos(i)*t.r*o+u,e,Math.sin(i)*t.r*o+p]}),h=r===0?f:m(d[r-1]),g=i?r===0?c:m(null):m(d[r]),_=.94+n()*.12;for(let r=0;r<6;r++){let i=(r+1)%6,a=(r%2?.86:1.04)*(.95+n()*.1)*_;e.quad(h[r],h[i],g[i],g[r],t.col,[h[r][0]+h[i][0],0,h[r][2]+h[i][2]],.62*a,1.05*a)}if(!i)for(let n=1;n<5;n++)e.tri(g[0],g[n],g[n+1],t.broke,[0,1,0],1.05);else if(r>0)for(let e=0;e<6;e++)c[e]=g[e];f=g}let p=t.top??t.broke;for(let r=1;r<5;r++)e.tri(c[0],c[r],c[r+1],p,[0,1,0],t.top?.96+n()*.06:.9+n()*.2);let m=t.lean??[0,0];e.place(r,t.x,t.y??0,t.z,0,m[0],m[1])}function Jc(e,t){let n=Wc(t.seed),r=t.broken??.45;t.cols.forEach(([i,a,o,s],c)=>{let l=n()<r,u=n()*Math.PI*2,d=l?.35+n()*.45:n()*.12;qc(e,{x:i,z:a,r:o,h:s,foot:t.foot,yaw:(n()-.5)*.35,slant:[Math.cos(u)*d,Math.sin(u)*d],col:t.rock[c%2],top:l?null:t.top,broke:t.broke,drums:t.drum?Math.max(1,Math.min(3,Math.round(s/t.drum*(.75+.5*n())))):1},n)})}function Yc(e,t,n){let r=n*1.74,i=n*1.5,a=[];for(let n=0;n<t;n++){let t=e-n;for(let e=0;e<t;e++)a.push([(e-(t-1)/2)*r,-n*i])}return a}var Xc=.2,Zc=.06,Qc=.16,$c=.11,el=`full`,tl=null;function nl(){return tl??el}function rl(e){el=e?`low`:`full`}function il(e,t){let n=el;el=e;try{return t()}finally{el=n}}function al(e,t,n,r,i=!1){if(nl()!==`full`)return 0;let a=Math.min(e,t,n);return a<(i?Zc:Xc)||r&&(Math.max(r.r,r.g,r.b)>1.001||Math.min(r.r,r.g,r.b)>.86)?0:Math.min($c,a*Qc)}function ol(e){return tl===`off`?0:e}function sl(e,t,n,r,i=!1){let a=al(e,t,n,r,i);return a>0?cl(e,t,n,a):new I(e,t,n)}function cl(e,t,n,r,i=[1,1]){let a=[e/2,t/2,n/2],o=Math.max(0,Math.min(r,.45*Math.min(e,t,n))),s=[],c=[],l=(e,t,n,r,i)=>{let a=t[0]-e[0],o=t[1]-e[1],l=t[2]-e[2],u=n[0]-e[0],d=n[1]-e[1],f=n[2]-e[2],p=(o*f-l*d)*r[0]+(l*u-a*f)*r[1]+(a*d-o*u)*r[2]<0?[e,n,t]:[e,t,n];for(let e of p)s.push(e[0],e[1],e[2]);c.push(i,i,i)},u=(e,t,n,r,i,a)=>{l(e,t,n,i,a),l(e,n,r,i,a)},d=(e,t,n,r,i,o,s,c,l)=>{let u=[0,0,0];return u[e]=t*(a[e]-s),u[n]=r*(a[n]-c),u[i]=o*(a[i]-l),u},f=[[0,1,2],[1,2,0],[2,0,1]];for(let[e,t,n]of f)for(let r of[-1,1]){let i=[0,0,0];i[e]=r,u(d(e,r,t,-1,n,-1,0,o,o),d(e,r,t,1,n,-1,0,o,o),d(e,r,t,1,n,1,0,o,o),d(e,r,t,-1,n,1,0,o,o),i,0)}if(o>0){for(let[e,t,n]of f)for(let r of[-1,1])for(let i of[-1,1]){let a=[0,0,0];a[e]=r,a[t]=i,u(d(e,r,t,i,n,-1,0,o,o),d(e,r,t,i,n,1,0,o,o),d(e,r,t,i,n,1,o,0,o),d(e,r,t,i,n,-1,o,0,o),a,1)}for(let e of[-1,1])for(let t of[-1,1])for(let n of[-1,1])l(d(0,e,1,t,2,n,0,o,o),d(0,e,1,t,2,n,o,0,o),d(0,e,1,t,2,n,o,o,0),[e,t,n],1)}if(i[0]!==1||i[1]!==1)for(let e=0;e<s.length;e+=3){let n=(s[e+1]+a[1])/Math.max(t,1e-6);s[e]*=1+(i[0]-1)*n,s[e+2]*=1+(i[1]-1)*n}let p=new L;return p.setAttribute(`position`,new M(new Float32Array(s),3)),p.computeVertexNormals(),p.userData.edge=new Float32Array(c),p}function ll(e,t=`y`){let n=e.index?e.toNonIndexed():e;n.deleteAttribute(`normal`),n.computeVertexNormals();let r=n.getAttribute(`normal`),i=new Float32Array(r.count);for(let e=0;e+2<r.count;e+=3){let n=Math.abs(t===`y`?r.getY(e):r.getZ(e)),a=+(n>.3&&n<.95);i[e]=i[e+1]=i[e+2]=a}return n.userData.edge=i,n}var ul=.22,dl=.3;function fl(e){let t=e.userData.edge;if(!t)return;let n=e.getAttribute(`normal`),r=e.getAttribute(`color`);for(let e=0;e<r.count&&e<t.length;e++){if(t[e]===0)continue;let i=n.getY(e),a=1.1+(i>=0?ul*i:dl*i),o=r.getX(e),s=r.getY(e),c=r.getZ(e),l=Math.max(o,s,c);l>1||(a>1&&(a=Math.min(a,1/Math.max(l,.001))),r.setXYZ(e,o*a,s*a,c*a))}delete e.userData.edge}var pl=12345;function ml(){return pl=pl*1664525+1013904223>>>0,pl/4294967296}function hl(e){pl=e>>>0}function H(e,t,n={}){let r=e.index?e.toNonIndexed():e;if(n.jitter){let e=r.getAttribute(`position`),t=new Map;for(let r=0;r<e.count;r++){let i=(Math.round(e.getX(r)*1e3)+49999)*1e10+(Math.round(e.getY(r)*1e3)+49999)*1e5+(Math.round(e.getZ(r)*1e3)+49999),a=t.get(i);a||(a=[(ml()-.5)*n.jitter,(ml()-.5)*n.jitter,(ml()-.5)*n.jitter],t.set(i,a)),e.setXYZ(r,e.getX(r)+a[0],e.getY(r)+a[1],e.getZ(r)+a[2])}}let i=new Xe().compose(new D(...n.pos??[0,0,0]),new Tt().setFromEuler(new w(...n.rot??[0,0,0])),new D(...n.scale??[1,1,1]));r.applyMatrix4(i),r.deleteAttribute(`uv`),r.computeVertexNormals();let a=t instanceof R?t:new R(t),o=r.getAttribute(`position`).count,s=new Float32Array(o*3);for(let e=0;e<o;e++)s[e*3]=a.r,s[e*3+1]=a.g,s[e*3+2]=a.b;return r.setAttribute(`color`,new M(s,3)),fl(r),r}function gl(e,t,n={}){let r=new Xe().compose(new D(...n.pos??[0,0,0]),new Tt().setFromEuler(new w(...n.rot??[0,0,0])),new D(...n.scale??[1,1,1]));e.applyMatrix4(r),e.deleteAttribute(`uv`),e.computeVertexNormals();let i=e.index?e.toNonIndexed():e,a=t instanceof R?t:new R(t),o=i.getAttribute(`position`).count,s=new Float32Array(o*3);for(let e=0;e<o;e++)s[e*3]=a.r,s[e*3+1]=a.g,s[e*3+2]=a.b;return i.setAttribute(`color`,new M(s,3)),i}function _l(e){let t=wc(e,!1);if(!t)throw Error(`merge failed`);return t.computeBoundingSphere(),t}function U(e,t){return e.clone().multiplyScalar(t)}function vl(e,t,n,r,i,a){let o=e.getAttribute(`position`),s=e.getAttribute(`color`);for(let e=0;e<o.count;e+=3){let c=1+(ml()-.5)*a;for(let a=e;a<e+3&&a<o.count;a++){let e=Math.max(0,Math.min(1,(o.getY(a)-t)/(n-t))),l=(r+(i-r)*e)*c;s.setXYZ(a,s.getX(a)*l,s.getY(a)*l,s.getZ(a)*l)}}return e}function yl(e,t,n,r,i){let a=t*1.7;return _l([H(new z(t*.9,t,n,6),e,{pos:[0,n/2,0]}),H(new F(t*.9,a,6),U(e,1.12),{pos:[0,n+a/2,0]})]).applyMatrix4(new Xe().compose(new D(...r),new Tt().setFromEuler(new w(...i)),new D(1,1,1)))}var W=new R(`#F4F7FF`),bl=new R(`#4F4459`),xl=new R(`#3A3144`),Sl=new R(`#8A5A3C`);function Cl(e){if(e.index)return e;let t=e.getAttribute(`position`),n=[],r=(e,n)=>Math.hypot(t.getX(e)-t.getX(n),t.getY(e)-t.getY(n),t.getZ(e)-t.getZ(n));for(let e=0;e+2<t.count;e+=3)Math.min(r(e,e+1),r(e+1,e+2),r(e+2,e))>.002&&n.push(e);if(n.length*3===t.count)return e;for(let t of Object.keys(e.attributes)){let r=e.getAttribute(t),i=r.itemSize,a=new Float32Array(n.length*3*i);n.forEach((e,t)=>a.set(r.array.subarray(e*i,(e+3)*i),t*3*i)),e.setAttribute(t,new M(a,i))}return e.computeBoundingSphere(),e}function wl(e){let t=e.map((e,t)=>{let n=new L;return n.setAttribute(`position`,e.getAttribute(`position`)),n.setAttribute(`normal`,e.getAttribute(`normal`)),n.setAttribute(`color`,e.getAttribute(`color`)),Cl(n),n.setAttribute(`aVar`,new M(new Float32Array(n.getAttribute(`position`).count).fill(t),1)),n}),n=_l(t),r=[0];for(let e of t)r.push(r[r.length-1]+e.getAttribute(`position`).count);return n.userData.variantStarts=r,n}function Tl(e,t){let n=new L;for(let t of[`position`,`normal`,`color`,`aVar`])n.setAttribute(t,e.getAttribute(t));return n.setAttribute(`aPick`,t),n.boundingSphere=e.boundingSphere,n.userData.variantStarts=e.userData.variantStarts,n}function El(e,t,n){let r=e.userData.variantStarts;if(!r)return;let i=t.array,a=r.length,o=-1;for(let e=0;e<n;e++){let t=i[e]>=15.5?i[e]-16:i[e];t<a&&(a=t),t>o&&(o=t)}o<0?e.setDrawRange(0,0):e.setDrawRange(r[a],r[Math.min(o+1,r.length-1)]-r[a])}var Dl=`#include <begin_vertex>
float aPickV = aPick - ${16 .toFixed(1)} * step(${15.5.toFixed(1)}, aPick);
#ifdef AERIAL_PICK
vAerialPick = step(${15.5.toFixed(1)}, aPick);
#endif
if (abs(aVar - aPickV) > 0.5) {
gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
return;
}`,Ol=`attribute float aVar;
attribute float aPick;
`,kl=`* 0.45 * uHazardFog`;function Al(e,t=!1){if(!e.vertexShader.includes(`#include <begin_vertex>`))throw Error(`variantMaterial: no begin_vertex`);if(e.vertexShader=Ol+e.vertexShader.replace(`#include <begin_vertex>`,Dl),t){if(!e.fragmentShader.includes(kl))throw Error(`variantMaterial: no aerial lift`);e.defines={...e.defines,AERIAL_PICK:1},e.vertexShader=`varying float vAerialPick;
`+e.vertexShader,e.fragmentShader=`varying float vAerialPick;
`+e.fragmentShader.replace(kl,`* 0.45 * vAerialPick * uHazardFog`)}return e}var jl=null;function Ml(){if(jl)return jl;let e=new mt;return e.onBeforeCompile=e=>{e.vertexShader=Ol+e.vertexShader.replace(`#include <begin_vertex>`,Dl)},e.customProgramCacheKey=()=>`gs-variant-depth`,jl=e,e}var Nl={needle:new R(`#2C6A56`),under:new R(`#123230`)},Pl=8;function Fl(e,t,n,r,i,a,o=!1){let{top:s,h:c,r:l}=e,u=[new kt(.001,s),new kt(l*.5,s-c*.46),new kt(l,s-c),new kt(o?0:l*.26,s-c*.7)],d=new lt(u,a),f=d.getAttribute(`position`),p=u.length;for(let e=0;e<=a;e++){let t=e%a,n=t%2==0;hl(9e3+Math.round(i*1e3)+t*7);let r=.92+ml()*.16,s=(ml()-.5)*.12*c;for(let t=1;t<(o?p-1:p);t++){let a=e*p+t,o=f.getX(a),l=f.getY(a),u=f.getZ(a);if(t===1)o*=r,u*=r,l+=s;else{let e=(n?1.04:.74)*r;o*=e,u*=e,l+=(n?-.13:.09)*c*(t===2?1:.6)}let d=Math.cos(i),m=Math.sin(i);f.setXYZ(a,o*d-u*m,l,o*m+u*d)}}let m=d.toNonIndexed();m.deleteAttribute(`uv`),m.computeVertexNormals();let h=m.getAttribute(`position`),g=m.getAttribute(`normal`),_=new Float32Array(h.count*3),v=new R;for(let e=0;e<h.count;e+=3){let i=g.getY(e),a=0,o=0;for(let t=e;t<e+3;t++)a+=h.getY(t)/3,o+=Math.hypot(h.getX(t),h.getZ(t))/3;let u=Math.max(0,Math.min(1,(s-a)/c)),d=1+(ml()-.5)*.16;i<-.05?v.copy(n).multiplyScalar(d):u<r*(.75+.5*ml())||i>.62&&o>l*.6&&ml()<.7*r+.2?v.copy(W).multiplyScalar((1-u*.12)*(.97+ml()*.05)):v.copy(t).multiplyScalar((1.08-u*.32)*d);for(let t=e;t<e+3;t++)_.set([v.r,v.g,v.b],t*3)}return m.setAttribute(`color`,new M(_,3)),m}function Il(e,t,n=6){let r=[new kt(e*1.45,-.3),new kt(e,.12),new kt(.2,-.04)],i=new lt(r,n).toNonIndexed();i.deleteAttribute(`uv`),i.computeVertexNormals();let a=i.getAttribute(`position`),o=new Float32Array(a.count*3),s=W.clone().lerp(t,.55);for(let t=0;t<a.count;t+=3){let n=0;for(let e=t;e<t+3;e++)n+=Math.hypot(a.getX(e),a.getZ(e))/3;let r=n<e*.8?s:W;for(let e=t;e<t+3;e++)o.set([r.r,r.g,r.b],e*3)}return i.setAttribute(`color`,new M(o,3)),i}function Ll(e,t,n=0,r){hl(t.seed);let i=U(t.tones?t.tones.needle:e.tall,t.tone),a=t.tones?U(t.tones.under,t.tone):U(e.tallDark.clone().lerp(e.tall,.3),.62*t.tone),o=[H(new z(t.trunkR*.65,t.trunkR,t.trunk,n===0?5:n===1?4:3,1,!0),Sl,{pos:[0,t.trunk/2,0]})];return t.tiers.forEach((e,s)=>{let c=ml()*6.28;r?.push(c);let l=s===t.tiers.length-1&&s>2,u=n===0?l?6:Pl:l?4:6;if(o.push(Fl(e,s%2?U(i,.9):i,a,t.snow*(1-s*.08),c,u,n>0)),s<(n===0?2:+(n===1)))for(let n=0;n<t.clumps;n++){let t=(n*2+s*2)*Math.PI*2/u,r=e.r*.9,i=Math.sin(t)*r,a=Math.cos(t)*r,l=i*Math.cos(c)-a*Math.sin(c),d=i*Math.sin(c)+a*Math.cos(c);o.push(H(new it(.2+.05*ml(),0),W,{pos:[l,e.top-e.h*1.06+.12,d],scale:[1.5,.62,1.2],rot:[0,Math.atan2(l,d),0],jitter:.05}))}}),o.push(Il(Math.max(.7,t.tiers[0].r*.62),e.snowShade,n===2?5:6)),Cl(_l(o))}function Rl(e,t=0,n){return e===`hazard`?{tones:n,seed:511,trunk:1.3,trunkR:.24,snow:.3,clumps:1,tone:.96,tiers:[{top:2.95,h:2.05,r:1.45},{top:3.9,h:1.85,r:1.15},{top:4.75,h:1.55,r:.86},{top:5.5,h:1.2,r:.55}]}:e===`heavy`?{tones:n,seed:121,trunk:1.1,trunkR:.27,snow:.7,clumps:2,tone:.9,tiers:[{top:2.75,h:2.1,r:1.68},{top:3.7,h:1.9,r:1.32},{top:4.5,h:1.55,r:.95},{top:5.15,h:1.15,r:.58}]}:e===`young`?{tones:n,seed:131,trunk:.7,trunkR:.12,snow:.36,clumps:1,tone:1.06,tiers:[{top:1.95,h:1.45,r:.95},{top:2.65,h:1.2,r:.68},{top:3.2,h:.85,r:.4}]}:{tones:n,seed:501+t,trunk:1.3,trunkR:.24,snow:.42,clumps:1,tone:1,tiers:[{top:2.95,h:2.05,r:1.5},{top:3.9,h:1.85,r:1.18},{top:4.75,h:1.55,r:.88},{top:5.5,h:1.2,r:.56}]}}function zl(e,t=0,n=0,r){return Ll(e,Rl(`bough`,t,r),n)}function Bl(e,t){return Ll(e,Rl(`hazard`,0,t))}function Vl(e,t=0){return Ll(e,Rl(`heavy`),t)}function Hl(e,t=0,n){return Ll(e,Rl(`young`,0,n),t)}var Ul={fine:{outer:{col:.3,row:.4,under:3,shelf:3},inner:{col:.42,row:.45,under:2,shelf:0}},lean:{outer:{col:.42,row:.52,under:2,shelf:2},inner:{col:.6,row:.6,under:2,shelf:0}}};function Wl(e,t,n){let r=[],i=[];for(let a=0;a<n;a++)hl(9e3+Math.round(t*1e3)+a*7),r.push(.92+ml()*.16),i.push((ml()-.5)*.12*e.h);return{jr:r,jy:i}}function Gl(e,t){let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)}function Kl(e,t,n,r,i,a,o,s,c,l){let{top:u,h:d,r:f}=t,p=Wl(t,o,s),m=Math.PI*2/s,h=s*Math.max(2,Math.min(5,Math.ceil(m*f/c.col))),g=Math.max(3,Math.min(9,Math.ceil(Math.hypot(f,d)/c.row))),_=Math.cos(o),v=Math.sin(o),y=[],b=[],x=[];for(let e=0;e<=h;e++){let t=e/h*Math.PI*2/m,n=Math.floor(t)%s,r=t-Math.floor(t),i=(n+1)%s,a=n%2==0?r:1-r;y.push(Math.cos(a*Math.PI/2)**.8),b.push(p.jr[n]+(p.jr[i]-p.jr[n])*r),x.push(p.jy[n]+(p.jy[i]-p.jy[n])*r)}let S=l?f*.92:f,C=l?d*.72:d,w=l?u-d*.3:u,T=e=>l?1-y[e]:y[e],E=(e,t)=>{let n=T(e),r=(.74+.3*n)*b[e],i=(.09-.22*n)*C,a,o;if(t<=.5){let n=t/.5;a=S*.5*b[e]*n*(1+.04*Math.sin(Math.PI*n)),o=w+n*(-.46*C+x[e])}else{let s=(t-.5)/.5;a=S*(.5*b[e]+(r-.5*b[e])*s);let c=w-.46*C+x[e];o=c+(w-C+i-c)*s+.05*C*(n-.45)*Math.sin(Math.PI*s)}let s=e/h*Math.PI*2,c=Math.sin(s)*a,l=Math.cos(s)*a;return[c*_-l*v,o,c*v+l*_]},D=e=>[e[0],.35,e[2]],O=[];for(let e=0;e<=h;e++){let t=e%h,n=T(t),r=l?a*.35:.22+a*.45+(.18+.3*a)*n**1.2,i=t/h*s*2,c=Math.floor(i),d=i-c,f=d*d*(3-2*d),p=Gl(c%(s*2)+o*10,u)*(1-f)+Gl((c+1)%(s*2)+o*10,u)*f;O.push(Math.max(.06,Math.min(.94,r+.26*(p-.5))))}O[h]=O[0];let k=new R,A=Array.from({length:g+1},(e,t)=>(t/g)**.85),ee=c.shelf>0?Math.max(c.shelf,Math.ceil(Math.max(...O)*g*.9)):0;for(let t=0;t<h;t++)for(let r=0;r<g;r++){let i=A[r+1]<=Math.min(O[t],O[t+1])-.02;if(i&&ee>0)continue;let a=E(t,A[r]),s=E(t+1,A[r]),c=E(t+1,A[r+1]),d=E(t,A[r+1]),f=(T(t)+T(t+1))/2,p=(A[r]+A[r+1])/2;i?k.copy(W).multiplyScalar(.95-.08*p):k.copy(n).multiplyScalar((1.08-p*.3)*(.8+.22*f)*(.93+.14*Gl(t*3.1+o,r+u))*(l?.86:1)),e.quad(a,s,c,d,k,D(a))}let te=c.under,ne=e=>{let t=E(e,1),n=T(e%h),r=e/h*Math.PI*2,i=(.74+.3*n)*b[e],a=(.09-.22*n)*C,o=Math.sin(r),s=Math.cos(r),c=(e,t)=>[o*e*_-s*e*v,t,o*e*v+s*e*_],l=t[1]-C*(.035+.03*n),u=[t,c(S*i*.95,l)];for(let e=1;e<=te;e++){let t=e/te;u.push(c(S*i*(.95-.69*t),l+(w-C*.7+a*.6-l)*t**.8))}return u};for(let t=0;t<h;t++){let n=ne(t),i=ne(t+1);for(let a=0;a+1<n.length;a++)k.copy(r).multiplyScalar(a===0?1.35*(.95+.1*Gl(t,u)):1.12-.14*(a/(n.length-1))),e.quad(n[a],i[a],i[a+1],n[a+1],k,a===0?[n[a][0],-.2,n[a][2]]:[0,-1,0])}if(ee===0)return;let re=(l?.025:.03)+.02*a,ie=(e,t)=>{let n=E(e,t),r=E(e,Math.min(1,t+.04)),i=Math.hypot(r[0],r[2])-Math.hypot(n[0],n[2]),a=n[1]-r[1],o=Math.hypot(i,a)||1,s=Math.hypot(n[0],n[2])||1,c=i/o,l=a/o;return[n[0]+n[0]/s*l*re,n[1]+c*re,n[2]+n[2]/s*l*re]};if(l&&a<.2)return;let ae=new R,oe=W.clone().lerp(i,.25);for(let t=0;t<h;t++){for(let n=0;n<ee;n++){let r=ie(t,O[t]*n/ee),i=ie(t+1,O[t+1]*n/ee),a=ie(t+1,O[t+1]*(n+1)/ee),s=ie(t,O[t]*(n+1)/ee);ae.copy(W).multiplyScalar((1-.1*((n+.5)/ee)*O[t])*(.97+.05*Gl(t+n*7.3,u+o))),e.quad(r,i,a,s,ae,[r[0]*.3,1,r[2]*.3])}let n=ie(t,O[t]),r=ie(t+1,O[t+1]),i=E(t,Math.min(1,O[t]+.035)),a=E(t+1,Math.min(1,O[t+1]+.035));i[1]-=re*.7,a[1]-=re*.7,e.quad(n,r,a,i,oe,[n[0],.2,n[2]])}}function ql(e,t,n=0,r,i=`fine`){let a=Rl(t,n,r),o=[];Ll(e,a,0,o).dispose();let s=U(a.tones?a.tones.needle:e.tall,a.tone),c=a.tones?U(a.tones.under,a.tone):U(e.tallDark.clone().lerp(e.tall,.3),.62*a.tone),l=new Uc,u=i===`fine`;a.tiers.forEach((t,n)=>{let r=n===a.tiers.length-1&&n>2,d=r?6:Pl,f=n%2?U(s,.9):s,p=a.snow*(1-n*.08)*(a.tones?.6:1);!r&&(u||n<2)&&Kl(l,t,f,c,e.snowShade,p,o[n],d,Ul[i].inner,!0),Kl(l,t,f,c,e.snowShade,p,o[n],d,Ul[i].outer,!1)});let d=l.build();hl(a.seed+77);let f=Sl.clone().multiplyScalar(.82),p=a.tiers[Math.min(2,a.tiers.length-1)].top-.4,m=H(new z(a.trunkR*.42,a.trunkR*1.05,p,u?8:6,u?4:2,!0),f,{pos:[0,p/2,0],jitter:a.trunkR*.12}),h=m.getAttribute(`position`),g=m.getAttribute(`color`);for(let e=0;e<h.count;e+=3){let t=(h.getX(e)+h.getX(e+1)+h.getX(e+2))/3,n=(h.getZ(e)+h.getZ(e+1)+h.getZ(e+2))/3,r=(.82+.3*Gl(Math.round(Math.atan2(n,t)*4),3))*(.85+.15*Math.min(1,h.getY(e)/.8));for(let t=e;t<e+3;t++)g.setXYZ(t,g.getX(t)*r,g.getY(t)*r,g.getZ(t)*r)}let _=[d,m],v=a.tiers[0].top-a.tiers[0].h*.75;for(let e=0;e<(u?4:2);e++){let t=ml()*6.28,n=.35+.3*ml();_.push(H(new z(.012,.03,n,3,1,!0),xl,{pos:[Math.cos(t)*n*.45,v-.15*e,Math.sin(t)*n*.45],rot:[0,-t,-1.2]}))}_.push(Il(Math.max(.7,a.tiers[0].r*.62),e.snowShade,u?12:9));for(let e of _)e.getAttribute(`uv`)&&e.deleteAttribute(`uv`);return Cl(_l(_.map(e=>e.index?e.toNonIndexed():e)))}function Jl(e=0){hl(141);let t=vl(H(new z(.1,.27,4.2,5,3),bl,{pos:[0,2.1,0],jitter:.07}),0,4.2,.8,1.15,.2),n=e===2;if(n){t.dispose();let e=pl;t=vl(H(new z(.1,.27,4.2,4,2,!0),bl,{pos:[0,2.1,0],jitter:.07}),0,4.2,.8,1.15,.2),pl=e}let r=[t];r.push(H(new F(.13,.55,4),xl,{pos:[.04,4.42,0],rot:[0,0,.35]}));for(let e=0;e<5;e++){let t=1.6+e*.5,i=ml()*6.28,a=1.25-e*.16,o=Math.cos(i),s=Math.sin(i);r.push(H(n?new z(.03,.06,a,3,1,!0):new z(.03,.06,a,4),xl,{pos:[o*a*.42,t+.18,s*a*.42],rot:[0,-i,-1.05]})),e%2==0&&r.push(H(new I(a*.5,.07,.12),W,{pos:[o*a*.42,t+.44,s*a*.42],rot:[0,-i,-.5]}))}return r.push(H(new E(.7,0),W,{pos:[0,.04,0],scale:[1.3,.32,1.2],jitter:.1})),_l(r)}function Yl(e){return hl(616),_l([H(new z(.28,.95,3.6,5,2),e.tall,{pos:[0,1.8,0],jitter:.2}),H(new F(.34,.55,5),U(e.tall,1.15),{pos:[.05,3.85,0],rot:[.2,0,.3],jitter:.08}),H(new F(.6,4.4,5,1),e.tallDark,{pos:[.8,2.2,-.25],rot:[0,0,-.12],jitter:.12}),H(new F(.32,1.7,5),U(e.tall,1.1),{pos:[-1,.32,.6],rot:[.3,0,1.45]}),H(new E(1.25,0),W,{pos:[0,.05,0],scale:[1.3,.28,1.2],jitter:.18})])}function Xl(e){return hl(626),_l([H(new E(1.1,0),U(e.tallDark,.8),{pos:[0,.3,0],scale:[1.4,.55,1.2],rot:[ml(),ml()*3,ml()],jitter:.26}),yl(e.tall,.45,1.7,[0,.2,0],[.1,.3,-.15]),yl(e.tallDark,.35,1.15,[.8,.1,.3],[.3,.5,.45]),yl(U(e.tall,1.1),.3,.9,[-.7,.05,-.3],[-.35,.2,-.4]),yl(e.tall,.22,.6,[.2,.05,-.8],[-.5,1,.1]),H(new E(1.3,0),W,{pos:[0,.02,0],scale:[1.3,.25,1.15],jitter:.16})])}function Zl(e){hl(212);let t=[vl(H(new z(.1,.3,3.1,5,2),e.tall,{pos:[0,1.55,0],jitter:.07}),0,3.1,.75,1.15,.25)];t.push(H(new F(.12,.5,4),e.tallDark,{pos:[-.04,3.3,0],rot:[0,0,-.4]}));for(let n=0;n<2;n++){let r=ml()*6.28;t.push(H(new z(.04,.07,.8,4),e.tallDark,{pos:[Math.cos(r)*.3,1.9+n*.7,Math.sin(r)*.3],rot:[0,-r,1]}))}return t.push(H(new E(.6,0),W,{pos:[0,.04,0],scale:[1.3,.3,1.2],jitter:.1})),_l(t)}var Ql=W.clone().lerp(new R(`#B9AEB6`),.3);function $l(e){let t=new R(`#15121B`);return{rock:[e.tallDark.clone().lerp(t,.55),e.tall.clone().lerp(t,.38)],broke:e.tall.clone().lerp(new R(`#5E566C`),.5)}}function eu(e,t,n,r,i,a,o,s=7){for(let c=0;c<s;c++){let l=c/s*Math.PI*2,u=(c+1)/s*Math.PI*2,d=.85+.3*ml(),f=.85+.3*ml();e.quad([t+Math.cos(l)*r*a,-.5,n+Math.sin(l)*i*a],[t+Math.cos(u)*r*a,-.5,n+Math.sin(u)*i*a],[t+Math.cos(u)*r*.82,o*f,n+Math.sin(u)*i*.82],[t+Math.cos(l)*r*.82,o*d,n+Math.sin(l)*i*.82],Ql,[Math.cos(l),1,Math.sin(l)],.93,1)}}function tu(e){hl(828);let t=$l(e),n=new Uc,r=.46,i=e=>{let t=(e+4.2)/8.4,n=t<.36?t/.36:1-(t-.36)/.64;return 2.6+6.6*Math.max(0,n)**.8},a=[];for(let[e,t]of Yc(10,3,r)){let n=Math.round(-t/(r*1.5));a.push([e,t+.35,r*(.92+.14*ml()),i(e)*(.72+.14*n)*(.86+.28*ml())])}Jc(n,{cols:a,rock:t.rock,broke:t.broke,top:Ql,broken:.5,seed:8281});let o=()=>ml();return qc(n,{x:-2.3,z:1.7,r:.42,h:1.5,foot:0,yaw:.4,col:t.rock[1],top:null,broke:t.broke,lean:[1.35,.3]},o),qc(n,{x:1.6,z:1.5,r:.4,h:1.2,foot:0,yaw:1.1,col:t.rock[0],top:null,broke:t.broke,lean:[1.3,-.5]},o),eu(n,0,.1,4.6,1.7,1.25,.5,9),n.build()}function nu(e){hl(838);let t=$l(e),n=new Uc;return Jc(n,{cols:[[0,0,.44,4.2],[.74,.2,.4,3.1],[-.7,.3,.38,2.3],[.16,-.72,.42,3.5],[.5,.82,.34,1.5],[-.52,-.5,.36,2.8]],rock:t.rock,broke:t.broke,top:Ql,broken:.5,drum:1.8,seed:8381}),qc(n,{x:-.6,z:1.15,r:.36,h:2.4,foot:.2,yaw:.3,col:t.rock[0],top:null,broke:t.broke,lean:[-.95,.15]},()=>ml()),eu(n,0,.15,1.5,1.4,1.3,.34),n.build()}function ru(e){hl(848);let t=$l(e),n=new Uc,r=()=>ml();return qc(n,{x:0,z:0,r:.58,h:10.3,col:t.rock[1],top:null,broke:t.broke,slant:[.9,.3],drums:4},r),qc(n,{x:.86,z:.42,r:.44,h:7.1,yaw:.3,col:t.rock[0],top:null,broke:t.broke,slant:[-.5,.4],drums:3},r),qc(n,{x:-.7,z:.62,r:.42,h:3.4,yaw:.1,col:t.rock[0],top:Ql,broke:t.broke,slant:[.06,.04]},r),qc(n,{x:.3,z:-.84,r:.4,h:4.8,yaw:.5,col:t.rock[1],top:Ql,broke:t.broke,slant:[.05,-.08],drums:2},r),qc(n,{x:1.5,z:-.2,r:.36,h:1.7,yaw:.2,col:t.rock[1],top:null,broke:t.broke,slant:[.4,.2]},r),eu(n,.3,.1,1.6,1.3,1.3,.34),n.build()}function iu(e,t,n){return e===`close`?new E(t,n?2:1):e===`rich`?n?new E(t,1):new it(t,1):e===`near`&&n&&t>1.2?new it(t,1):new E(t,0)}function au(e,t,n,r){let i=Math.sin(Math.round(e*97)*12.9898+Math.round(t*97)*78.233+Math.round(n*97)*37.719+r*4.37)*43758.5453;return i-Math.floor(i)}var ou=new R(`#FFF0F4`),su=new R(`#8A3458`);function cu(e,t,n,r,i,a,o,s,c){let l=0,u=0,d=0,f=0;for(let[t,n,r,i]of e){let e=i*i*i;l+=t*e,u+=n*e,d+=r*e,f+=e}l/=f,u=u/f-.45,d/=f;let p=Math.min(n.r,n.g,n.b)<.85,m=[];return e.forEach(([e,f,h,g,_=1],v)=>{let y=iu(t,1,v<5),b=y.index?y.toNonIndexed():y,x=b.getAttribute(`position`),S=new Float32Array(x.count*3),C=new Float32Array(x.count*3),w=t===`far`?.08:.16;for(let t=0;t<x.count;t++){let n=x.getX(t),i=x.getY(t),a=x.getZ(t),o=1+w*(au(n,i,a,c+v)-.5),s=e+n*g*o,p=f+i*g*o*r,m=h+a*g*o;x.setXYZ(t,s,p,m);let _=n,y=i/r,b=a,C=Math.hypot(_,y,b)||1,T=s-l,E=p-u,D=m-d,O=Math.hypot(T,E,D)||1;_=_/C+T/O,y=y/C+E/O,b=b/C+D/O,C=Math.hypot(_,y,b)||1,S.set([_/C,y/C,b/C],t*3)}for(let e=0;e+2<x.count;e+=3){let t=(x.getY(e)+x.getY(e+1)+x.getY(e+2))/3,r=(S[e*3+1]+S[e*3+4]+S[e*3+7])/3,c=Math.max(0,Math.min(1,(t-i)/(a-i)))*.8+.25*r,l=c<.3?0:c<.68?1:2,u=(l===0?o*1.05:l===1?(o+s)/2+.04:s)*_,d=p&&l===0?.32:0,f=p&&l===2?.16:0,m=n.r+(su.r-n.r)*d,h=n.g+(su.g-n.g)*d,g=n.b+(su.b-n.b)*d,v=[(m+(ou.r-m)*f)*u,(h+(ou.g-h)*f)*u,(g+(ou.b-g)*f)*u];for(let t=e;t<e+3;t++)C.set(v,t*3)}b.setAttribute(`normal`,new M(S,3)),t===`lean`&&b.computeVertexNormals(),b.setAttribute(`color`,new M(C,3)),b.deleteAttribute(`uv`),m.push(b)}),_l(m)}function lu(e,t,n){return cu([[t[0],t[1],t[2],n]],e===`lean`?`lean`:e===`close`?`close`:`near`,W,.5,t[1]-n,t[1]+n*.5,.86,1,41)}function uu(e,t=`rich`){hl(303);let n=new R(`#5A3A3E`),r=t===`far`,i=t===`close`,a=[H(new z(r?.2:.18,.3,2.6,r?3:t===`lean`?5:i?8:6,i?3:1,r||t===`lean`),n,{pos:[0,1.3,0],jitter:r?0:.05})];(t===`rich`||i)&&(a.push(H(new z(.07,.13,1.3,4,1,!0),n,{pos:[.35,2.75,.1],rot:[.1,0,-.6]})),a.push(H(new z(.07,.12,1.2,4,1,!0),n,{pos:[-.3,2.7,-.15],rot:[-.15,0,.65]})));let o=r?[[0,3.5,0,1.68],[1,3,.3,1.12,.94],[-.9,3.1,-.35,1.15,1.04]]:t===`lean`?[[0,3.4,0,1.5],[1,2.9,.3,1.05,.92],[-.9,3,-.4,1.1,1.05],[.3,4.3,-.5,1,.96],[-.4,3.9,.8,.95,1.04]]:[[0,3.45,0,1.36],[1.05,2.95,.35,.98,.92],[-.95,3.05,-.4,1.02,1.05],[.3,4.25,-.45,.96,.97],[-.4,3.95,.82,.92,1.04],[.9,3.75,-.85,.68,.98],[-.95,3.45,.8,.7,.93]];return a.push(cu(o,t,e.tall,.92,2,5,.62,1.08,3)),r||a.push(lu(t,[.05,4.5,-.1],.82)),Cl(_l(a))}function du(e,t=`near`){hl(313);let n=t===`far`,r=[H(new z(.14,.26,3,n?3:t===`lean`?5:6,1,n||t===`lean`),new R(`#5A3A3E`),{pos:[.12,1.5,0],rot:[0,0,-.08],jitter:n?0:.05})],i=e.tall.clone().lerp(new R(`#FFFFFF`),.42),a=n?[[.2,3.45,0,1.35],[1.3,3.05,.2,.98,.9],[-1.1,3.1,-.3,1,1.04]]:t===`lean`?[[.2,3.5,0,1.2],[1.4,3.05,.2,.9,.88],[-1.1,3.15,-.3,.95,1.03],[.3,3,1.15,.82,.9],[-.2,2.95,-1.15,.86,1.02]]:[[.2,3.55,0,1.12],[1.4,3.08,.2,.86,.88],[-1.1,3.18,-.3,.9,1.03],[.3,3.02,1.15,.8,.9],[-.2,2.98,-1.15,.84,1.02],[.95,3.5,.85,.62,.97],[-.75,3.62,.7,.6,.94]];return r.push(cu(a,t,i,.78,2.2,4.4,.66,1.06,9)),n||r.push(lu(t,[.2,4,0],.86)),Cl(_l(r))}function fu(e,t,n,r){return cu(t,`near`,e,.82,n,r,.74,1.04,17)}function pu(e,t,n,r=0){let i=n===`a`;if(e===`alpine`)return i?[()=>zl(t,1,r),()=>Vl(t,r)]:[()=>Hl(t,r),()=>Jl(r)];if(e===`glacier`)return i?[()=>Fb(t),()=>Yl(t)]:[()=>Ib(t),()=>Xl(t)];if(e===`volcanic`)return i?[()=>Ab(t),()=>Zl(t)]:[()=>tu(t),()=>nu(t),()=>ru(t)];if(e===`lantern`)return i?[()=>zl(t,5,r),()=>Vl(t,r)]:[()=>cb(0,!1),()=>cb(1,!0)];if(e===`oldrun`)return i?[()=>Hc(`beech`,r),()=>Hc(`oldbeech`,r)]:[()=>Hc(`birch`,r),()=>Hc(`twinbirch`,r)];let a=r===0?`near`:r===1?`lean`:`far`;return i?[()=>uu(t,a),()=>du(t,a)]:[()=>zl(t,3,r,Nl),()=>Hl(t,r,Nl)]}function mu(e,t,n,r){let i=n===`a`,a=r===`fine`?`close`:`rich`;return e===`alpine`?i?[()=>ql(t,`bough`,1,void 0,r),()=>ql(t,`heavy`,0,void 0,r)]:[()=>ql(t,`young`,0,void 0,r),()=>Jl(0)]:e===`lantern`?i?[()=>ql(t,`bough`,5,void 0,r),()=>ql(t,`heavy`,0,void 0,r)]:pu(e,t,n,0):e===`blossom`?i?[()=>uu(t,a),()=>du(t,a)]:[()=>ql(t,`bough`,3,Nl,r),()=>ql(t,`young`,0,Nl,r)]:pu(e,t,n,0)}function hu(e){return e===`alpine`||e===`lantern`||e===`blossom`}function gu(e,t){return e===`alpine`||e===`blossom`||e===`oldrun`||e===`lantern`&&t===`a`}var _u={alpine:{a:.3,b:.24},oldrun:{a:.25,b:.33},glacier:{a:.3,b:.4},volcanic:{a:.35,b:.4},blossom:{a:.4,b:.4},lantern:{a:.3,b:.3},gullhaven:{a:.3,b:.24},gablefall:{a:.3,b:.24}};function vu(e,t,n){return e===`alpine`?t!==`a`||n!==1:e===`glacier`||e===`volcanic`?t===`a`:!0}function yu(e,t,n,r){for(let i of e)if(i.side===t&&r>=i.z0&&r<=i.z1&&Math.abs(n-i.e)<i.w)return!0;return!1}function bu(e,t,n){let r=Math.imul(e^2654435769,2246822507)^Math.imul(t+1663821227,3266489909)^Math.imul(n+668265263,374761393);return r^=r>>>15,r=Math.imul(r,739982445),r^=r>>>12,(r>>>0)/4294967296}function xu(e){return e===`volcanic`||e===`blossom`}var Su=28,Cu=.32,wu=.66;function Tu(e,t){let n=t<0?0:1,r=bu(e,n,401);return r<Cu?bu(e-1,n,401)<Cu?`stand`:`formation`:r<wu?`stand`:`clear`}function Eu(e){return Math.floor(e/Su)}function Du(e,t){return Math.atan2(-e*.65,.76)+t}function Ou(e){return e*6.2832}function ku(e,t,n,r,i,a){let o=t*64,s=o+64,c=(t,n,r)=>r>=o&&r<s&&to(e,r,n)&&!(i.length>0&&yu(i,t,n,r)),l=t=>{let n=e.shapeAt(t);return n.wall>.3?Fa(n.limit)+5:10},u=(e,t,n,r,i,o,s,l,u)=>{c(r,i,o)&&a(e,t,n,r,i,o,s,l,u)};for(let e=-1;e<=1;e+=2){let t=e<0?0:1;for(let i=Math.floor((o-12)/Su);i<=Math.floor((s+12)/Su);i++){let a=Tu(i,e);if(a===`clear`)continue;let o=(i+.5)*Su+(bu(i,t,402)-.5)*8,s=l(o),c=e=>bu(i,t,410+e);if(a===`formation`){let t=s+1.4+c(1)*2.6;u(!0,`b`,0,e,t,o,.95+c(2)*.35,Du(e,(c(3)-.5)*.4),.85+c(4)*.35),r&&(u(!0,`b`,1,e,t+1.5+c(5)*2,o-6-c(6)*3,.9+c(7)*.4,Ou(c(8)),.9+c(9)*.3),c(10)<.6&&u(!0,`b`,1,e,t+.5+c(11)*2,o+6+c(12)*3,.8+c(13)*.3,Ou(c(14)),.8+c(15)*.3));let n=24+c(16)*34;u(!1,`b`,0,e,n,o+(c(17)-.5)*10,1.5+c(18)*.8,Du(e,(c(19)-.5)*.6),.9+c(20)*.4),r&&u(!1,`b`,1,e,n+3+c(21)*3,o+(c(22)-.5)*14,1.2+c(23)*.5,Ou(c(24)),1)}else[[s+2.5+c(30)*4,o,Math.round((6+c(31)*6)*Math.max(.45,n)),!0],[22+c(32)*40,o+(c(33)-.5)*12,Math.round((4+c(34)*5)*Math.max(.45,n)),!1]].forEach(([n,a,o,l],d)=>{let f=1.9+Math.sqrt(o)*1.25;for(let p=0;p<o;p++){let m=Math.sqrt((p+.5)/o),h=p*2.39996+c(40+d),g=bu(i*31+p,t+2*d,450),_=Math.max(s+.6+g*.6,n+Math.cos(h)*f*m*.75+(g-.5)*.8),v=a+Math.sin(h)*f*m*1.3,y=r&&m>.78&&bu(i*31+p,t,451)<.55;u(l&&_<s+9,`a`,+!!y,e,_,v,.85+bu(i*31+p,t,452)*.45,Ou(bu(i*31+p,t,453)),.8+.45*bu(i*31+p,t,454))}})}}for(let t of e.ledges){if(t.kind!==`leap`)continue;let e=t.z-36;if(!(e<o-2||e>=s+2))for(let n=-1;n<=1;n+=2){let i=bu(Math.round(t.z),n<0?0:1,470);u(!0,`b`,r?2:0,n,l(e)+1.6+i*1.2,e+(i-.5)*4,r?1:1.1,Du(n,0),r?.95+i*.2:1.1)}}}var Au=5,ju=7,Mu=5,Nu=6,Pu=5,Fu=7,Iu=new WeakMap;function Lu(e,t){let n=Iu.get(e);return n||(n=[Ru(e,0),Ru(e,1)],Iu.set(e,n)),n[t<0?0:1]}function Ru(e,t){let n=[],r=e.finishZ+1e3,i=e.ledges.filter(e=>e.kind===`leap`).map(e=>[e.z+8,e.z+260]),a=(e,t)=>i.some(([n,r])=>t>n&&e<r),o=-20+t*17;for(let e=0;o<r;e++){let r=bu(e,t,501);if(e%3<2||a(o,o+48)){let i=(Nu+Math.floor(r*Pu))*Au;n.push({kind:`orchard`,z0:o,z1:o+i,pale:bu(e,t,502)<.32&&!a(o,o+i)}),o+=i+Fu}else{let i=22+r*26;n.push({kind:bu(e,t,503)<.55?`pines`:`meadow`,z0:o,z1:o+i,pale:!1}),o+=i+Fu*.5}}return n}function zu(e,t,n,r,i,a){let o=t*64,s=o+64,c=r?n>=.9?Mu:4:3,l=r?Au:Au*1.2;for(let u=-1;u<=1;u+=2){let d=u<0?0:1;for(let t of Lu(e,u))if(!(t.z1<o-6||t.z0>s+6)){if(t.kind===`orchard`)for(let n=0;n<c;n++)for(let c=t.z0;c<=t.z1;c+=l){if(c<o||c>=s)continue;let f=Math.round(c/l)*8+n,p=e.shapeAt(c),m=(p.wall>.3?Fa(p.limit)+5:10)+1.2+n*ju+(bu(f,d,510)-.5)*.2;if(bu(f,d,511)<.07+n*.03)continue;let h=c+(bu(f,d,512)-.5)*.3;!to(e,h,m)||i.length>0&&yu(i,u,m,h)||a(n<2,`a`,t.pale&&r?1:0,u,m,h,1.1+bu(f,d,513)*.24,Ou(bu(f,d,514)),.92+bu(f,d,515)*.16)}else if(t.kind===`pines`){let c=Math.round((t.z1-t.z0)*.55*Math.max(.5,n)*(r?1:.6));for(let n=0;n<c;n++){let c=Math.round(t.z0)*64+n,l=t.z0+bu(c,d,520)*(t.z1-t.z0);if(l<o||l>=s)continue;let f=e.shapeAt(l),p=f.wall>.3?Fa(f.limit)+5:10,m=p+.8+bu(c,d,521)**1.4*26;!to(e,l,m)||i.length>0&&yu(i,u,m,l)||a(m<p+9,`b`,r&&bu(c,d,522)<.3?1:0,u,m,l,.95+bu(c,d,523)*.5,Ou(bu(c,d,524)),.85+.35*bu(c,d,525))}}}let f=r?Math.round(6*n):0;for(let n=0;n<f;n++){let r=o+bu(t,n*2+d,530)*64,s=10+c*ju+8+bu(t,n*2+d,531)**1.3*50;!to(e,r,s)||i.length>0&&yu(i,u,s,r)||a(!1,`b`,0,u,s,r,.85+bu(t,n*2+d,533)*.6,Ou(bu(t,n*2+d,534)),.85+.3*bu(t,n*2+d,535))}}}var Bu={valley:{up:.7,back:0,aside:.3,yaw:.1,horizon:-.02,row:-.04},canyon:{up:.2,back:0,aside:0,yaw:0,horizon:.03,row:-.05},ridge:{up:.5,back:0,aside:.6,yaw:.06,horizon:.02,row:-.03},terraces:{up:.5,back:0,aside:0,yaw:.07,horizon:.02,row:-.03},crest:{up:1.2,back:.2,aside:0,yaw:0,horizon:.02,row:-.04}},Vu=9,Hu=26,Uu=52,Wu=.6,Gu=2.5,Ku=.45,qu=.03,Ju=1.8,Yu=8,Xu=4,Zu=2.4,Qu=3,$u=9,ed=6,td=70,nd=100,rd=.3,id=40,ad=8,od=34,sd=46,cd=80,ld=20,ud=90,dd=180,fd=260,pd=Aa;function md(e){let t=Wu*pd(0,Gu,e),n=e-Gu;if(n<=0)return t;let r=1.35/(2*qu);return t-(n<r?Ku*n+qu*n*n:25.312500000000007+Ju*(n-r))}function hd(e,t){let n=e-Qu;if(n<=0)return 0;let r=10.4,i=t>0?$u:ed,a=Math.min(i,Math.floor(n/r)),o=n-a*r,s=a*Xu;return a<i?s+=Xu*pd(Yu,r,o):t>0&&(s+=Xu/r*o),-t*s}function gd(e,t,n,r){let i=pd(rd,Vu,e)**.8,a=+(r>0),o=Na(n/8.5+a*31,e/6,401+a),s=Na(n/3.3+a*13,e/2.6,409+a),c=Na(n/5.2+a*7,e/3.4,417+a);return i*(t*(.62+.55*o)+2.4*s+4.5*(c-.5)*pd(2,7,e))}function _d(e,t){return e===`wall`?1-pd(Hu,Uu,t):e===`rise`?1-pd(td,nd,t):1}function vd(e,t,n){return e.kind===`wall`?gd(t,e.h,n,e.side):e.kind===`fall`?md(t):e.kind===`steps`?hd(t,1):e.kind===`rise`?hd(t,-1):0}function yd(e,t){return t<=e.z0||t>=e.z1?0:pd(e.z0,e.z0+e.rin,t)*(1-pd(e.z1-e.rout,e.z1,t))}var bd=1.4;function xd(e,t,n){if(e.kind!==`fall`&&e.kind!==`steps`)return yd(e,t);if(t<=e.z0||t>=e.z1)return 0;let r=(e.z1-e.z0)/2,i=Math.min(r,e.rin+n*bd),a=Math.min(r,e.rout+n*bd);return pd(e.z0,e.z0+i,t)*(1-pd(e.z1-a,e.z1,t))}function Sd(e,t,n){let r=n>0?-1:1;switch(e){case`alpine`:return{look:`valley`,open:n,stand:n,banks:[{side:n,kind:`fall`,h:0}]};case`glacier`:return t===`opening`?{look:`canyon`,open:0,stand:0,banks:[{side:-1,kind:`wall`,h:30},{side:1,kind:`wall`,h:30}]}:{look:`ridge`,open:n,stand:r,banks:[{side:n,kind:`fall`,h:0},{side:r,kind:`wall`,h:26}]};case`volcanic`:return{look:`ridge`,open:n,stand:r,banks:[{side:n,kind:`fall`,h:0},{side:r,kind:`wall`,h:11}]};case`blossom`:return{look:`terraces`,open:n,stand:0,banks:[{side:n,kind:`steps`,h:0},{side:r,kind:`rise`,h:0}]};default:return{look:`crest`,open:0,stand:0,banks:[{side:-1,kind:`fall`,h:0},{side:1,kind:`fall`,h:0}]}}}var Cd=class{constructor(t,n){e(this,`course`,void 0),e(this,`src`,void 0),e(this,`looks`,Bu),e(this,`list`,[]),e(this,`segs`,[]),e(this,`done`,!1),e(this,`lo`,1/0),e(this,`hi`,-1/0),this.course=t,this.src=n}get planned(){return this.plan(),this.list}plan(){if(this.done)return;this.done=!0;let e=this.course;if(e.kit?.id===`oldrun`||e.kit?.id===`gullhaven`||e.kit?.id===`gablefall`)return;let t=[];for(let n=0;n<e.finishZ;){let r=e.section(n);t.push(r),n=r.z1}let n=this.src.sites(),r=this.src.overlooks(),i=[],a=t[0],o=t.find(e=>e.kind===`leap`||e.kind===`terraces`);a&&a.kind===`start`&&o&&i.push([a.z1,o.z0,`opening`]);for(let e of t)e.gate&&i.push([e.z0,e.z1,`stage`]);for(let[t,a,o]of i){let i=t,s=a;for(let e of n){let t=e.kind===`start`?ad:id,n=e.z-e.len-t,r=e.z+e.len+t;r<=i||n>=s||(e.z<=(i+s)/2?i=Math.max(i,r):s=Math.min(s,n))}if(s-i<ud)continue;let c=Y_(e.seed,(i+s)/2,-1)<=Y_(e.seed,(i+s)/2,1)?-1:1,l=0;for(let e of r){let t=Math.min(s,e.z1)-Math.max(i,e.z0);e.side!==0&&t>l&&(l=t,c=e.side)}let u=Sd(e.biome,o,c),d=this.list.length,f=u.banks.map(e=>({side:e.side,kind:e.kind,z0:i,z1:s,rin:Math.min(e.kind===`fall`?cd:od,(s-i)/3),rout:Math.min(sd,(s-i)/3),h:e.h}));if(e.biome===`glacier`&&o===`opening`){let e=r.find(e=>e.side!==0&&e.z1>i&&e.z0<s);if(e){let t=Math.max(i+ud,Math.min(s-60,e.z1-20)),n=f.find(t=>t.side===e.side);if(n){n.z1=t+20,n.rout=40;let r=Math.max(i,Math.min(t-ud,e.z0-ld));for(let e of f)e.kind===`wall`&&(e.z0=r);f.push({side:e.side,kind:`fall`,z0:t-10,z1:s,rin:40,rout:Math.min(sd,(s-t)/3),h:0})}}}this.list.push({n:d,at:o,z0:i,z1:s,look:u.look,open:u.open,stand:u.stand,banks:f});for(let e of f)this.segs.push(e),this.lo=Math.min(this.lo,e.z0),this.hi=Math.max(this.hi,e.z1)}}delta(e,t,n){if(this.plan(),t<=this.lo||t>=this.hi)return 0;let r=this.course,i=r.centerX(t),a=r.halfWidth(t),o=e-i,s=o<0?-1:1,c=r.shapeAt(t).limit,l=Math.abs(o)-a-c;if(l<=rd)return 0;let u=0,d=NaN;for(let e of this.segs){if(e.side!==s||e.kind===`none`)continue;let o=xd(e,t,l);if(o<=0)continue;let f=_d(e.kind,l)*pd(rd,.8999999999999999,l);f<=0||(Number.isNaN(d)&&(d=r.ground(i+s*(a+c),t)),u+=o*f*(d+vd(e,l,t)-n))}return u}rock(e,t){if(this.plan(),t<=this.lo||t>=this.hi)return 0;let n=this.course,r=e-n.centerX(t),i=r<0?-1:1,a=Math.abs(r)-n.halfWidth(t)-n.shapeAt(t).limit;if(a<=rd)return 0;let o=0;for(let e of this.segs){if(e.side!==i)continue;let n=yd(e,t);if(n<=0)continue;let r=n*Math.abs(vd(e,a+.4,t)-vd(e,a-.4,t))/.8,s=e.kind===`wall`?pd(.7,1.3,r)*_d(e.kind,a):e.kind===`fall`?pd(1.15,1.7,r):pd(.6,1.1,r);o=Math.max(o,s)}return o}shaped(e,t){if(this.plan(),e<=this.lo||e>=this.hi)return 0;let n=0;for(let r of this.segs)r.side===t&&r.kind!==`none`&&(n=Math.max(n,yd(r,e)));return n}kindAt(e,t){if(this.plan(),e<=this.lo||e>=this.hi)return`none`;let n=0,r=`none`;for(let i of this.segs){let a=i.side===t?yd(i,e):0;a>n&&(n=a,r=i.kind)}return n>.3?r:`none`}wide(e,t){if(this.plan(),e<=this.lo-dd||e>=this.hi+fd)return 0;let n=0;for(let r of this.segs)r.side!==t||r.kind!==`fall`&&r.kind!==`steps`||(n=Math.max(n,pd(r.z0-dd,r.z0+r.rin,e)*(1-pd(r.z1-r.rout,r.z1+fd,e))));return n}keeps(e,t,n){if(this.plan(),!(t<=this.lo||e>=this.hi))for(let r of this.segs){if(r.z1<e-10||r.z0>t+10||r.kind===`none`)continue;let i=r.z0+r.rin*.25,a=r.z1-r.rout*.25;if(r.kind===`wall`)n.push({side:r.side,e:25,z0:i,z1:a,w:15});else if(r.kind===`fall`)n.push({side:r.side,e:13,z0:i,z1:a,w:3.2});else{let e=r.kind===`steps`?$u:ed;for(let t=0;t<e;t++){let e=13+t*10.4+Yu+Zu/2;n.push({side:r.side,e,z0:i,z1:a,w:2.5999999999999996})}}}}at(e){if(this.plan(),e<=this.lo||e>=this.hi)return null;for(let t of this.list){if(e<=t.z0||e>=t.z1)continue;let n=0;for(let r of t.banks)n=Math.max(n,yd(r,e));return{c:t,w:n}}return null}sideShots(e){this.plan();let t=[];for(let n of e){if(n.kind!==`place`){t.push(n);continue}let e=this.list.find(e=>n.at>e.z0-80&&n.at<e.z1);e&&(n.open=e.open,n.stand=e.stand,t.push(n))}return t}place(e,t){let n=this.at(e),r=n?n.w:0,i=n?Bu[n.c.look]:Bu.valley;return t.up=i.up*r,t.back=i.back*r,t.aside=n?i.aside*r*n.c.stand:0,t.yaw=n?i.yaw*r*n.c.open:0,t.horizon=i.horizon*r,t.row=i.row*r,t}};function wd(e,t){let n=new Cd(e,t);return Va(e,(e,t,r)=>n.delta(e,t,r)),n}var Td=new D(0,1,0),Ed=new WeakMap;function Dd(e,t,n){let r=Ed.get(e);r||Ed.set(e,r=new Map);let i=r.get(t);return i||r.set(t,i=Md(n())),i}var Od=new Xe,kd=new Tt,Ad=new D,jd=new D;function Md(e){let t=e.index?e.toNonIndexed():e,n=new L;n.setAttribute(`position`,t.getAttribute(`position`).clone()),t.getAttribute(`normal`)||t.computeVertexNormals(),n.setAttribute(`normal`,t.getAttribute(`normal`).clone());let r=t.getAttribute(`color`);if(r&&r.itemSize===3)n.setAttribute(`color`,r.clone());else{let e=t.getAttribute(`position`).count;n.setAttribute(`color`,new M(new Float32Array(e*3).fill(1),3))}return n}function Nd(e,t,n,r,i,a,o=0){return kd.setFromAxisAngle(Td,i),o!==0&&kd.premultiply(new Tt().setFromAxisAngle(new D(0,0,1),-o)),Od.compose(Ad.set(t,n,r),kd,jd.set(a,a,a)),Md(e).applyMatrix4(Od)}function Pd(e){if(e.length===0)return null;let t=0;for(let n of e)t+=n.getAttribute(`position`).count;let n=new Float32Array(t*3),r=new Float32Array(t*3),i=new Float32Array(t*3),a=0;for(let t of e){let e=t.getAttribute(`position`).count;n.set(t.getAttribute(`position`).array,a*3),r.set(t.getAttribute(`normal`).array,a*3),i.set(t.getAttribute(`color`).array,a*3),a+=e,t.dispose()}let o=new L;return o.setAttribute(`position`,new M(n,3)),o.setAttribute(`normal`,new M(r,3)),o.setAttribute(`color`,new M(i,3)),o.computeBoundingSphere(),o}function Fd(e,t,n,r){let i=e.centerX(r)+t*(e.halfWidth(r)+n);return[i,Qa(e,i,r),-r]}function Id(e,t){let n=new R(`#93405A`),r=new R(`#6A2A40`),i=new R(`#24202E`),a=[];for(let r of[-1,1])a.push(H(new z(.34,.42,t,10),n,{pos:[r*e*.5,t/2-.4,0]})),a.push(H(new z(.52,.58,.7,10),i,{pos:[r*e*.5,.1,0]}));a.push(Y(e+1.6,.42,.34,n,[0,t*.78,0])),a.push(Y(.3,t*.2,.26,r,[0,t*.88,0]));let o=e+3.2;for(let e=0;e<8;e++){let r=-o/2+o*e/8,s=-o/2+o*(e+1)/8,c=e=>.5*(Math.abs(e)/(o/2))**2.6;a.push(X([r,t+c(r),0],[s,t+c(s),0],.26,n,4)),a.push(X([r,t+.36+c(r)*1.15,0],[s,t+.36+c(s)*1.15,0],.3,i,4)),a.push(X([r,t+.62+c(r)*1.15,0],[s,t+.62+c(s)*1.15,0],.16,W,4))}return a}function Ld(e){let t=U(e.low.clone().lerp(new R(`#9A9AA6`),.6),.9);return[Y(.9,.3,.9,U(t,.85),[0,.15,0]),H(new z(.2,.26,1.2,6),t,{pos:[0,.9,0]}),Y(.8,.6,.8,new R(`#F2C27A`),[0,1.8,0]),H(new z(.1,.75,.5,4),U(t,.8),{pos:[0,2.35,0],rot:[0,Math.PI/4,0]}),H(new z(.05,.55,.3,4),W,{pos:[0,2.6,0],rot:[0,Math.PI/4,0]})]}function Rd(e,t,n,r){let i=[],a=[new R(`#7FC4E6`),new R(`#A8DDF2`),new R(`#5E9FD0`)],o=Fd(e,-1,n+13,t),s=Fd(e,1,n+13,t),c=Math.min(o[1],s[1]),l=[];for(let e=0;e<=18;e++){let n=e/18,i=o[0]+(s[0]-o[0])*n,a=o[1]+(s[1]-o[1])*n,u=Math.sin(Math.PI*n);l.push([i,Math.max(a,c)+r*u**.6-4*(1-u),-t+Math.sin(n*7.1)*1.4])}for(let e=0;e<18;e++){let t=2.6+1.6*(1-Math.sin(Math.PI*(e+.5)/18));if(i.push(X(l[e],l[e+1],t,a[e%3],5)),e>1&&e<16){let n=[(l[e][0]+l[e+1][0])/2,(l[e][1]+l[e+1][1])/2-t*.8,(l[e][2]+l[e+1][2])/2],r=2+e*37%5;i.push(H(new z(.5,.02,r,4),a[1],{pos:[n[0],n[1]-r/2,n[2]]}))}}for(let e=1;e<17;e+=2)i.push(H(new E(1,0),W,{pos:[l[e][0],l[e][1]+2.4,l[e][2]],scale:[3.2,.7,2.2],jitter:.12}));return i}function zd(e,t,n,r,i,a){let o=i.low.clone().lerp(new R(`#C9BBAE`),.7),s=new R(`#4F6B4A`);for(let i=0;i<6;i++){let c=3+i*10.4+8+1.2;for(let l=n;l<r-1;l+=15){let n=Math.min(r,l+15)-15/2,u=e.shapeAt(n).limit,d=Fd(e,t,u+c-2.6,n),f=Fd(e,t,u+c+2.6,n)[1]-d[1];if(f<1)continue;let p=Fd(e,t,u+c,n);for(let e=0;e<3;e++){let n=Math.sin(i*3.1+l*.37+e*2.3),r=.84+.22*(.5+.5*n),s=.12*Math.sin(e*1.7+l*.9+i),c=H(new I(1.4,f+.5+.25*n,4.78),o.clone().multiplyScalar(r),{pos:[0,(f+.5)/2,0],jitter:.06});a.push(Nd(c,p[0]-t*(.6+s),d[1]-.2,p[2]-15/2+5*(e+.5),0,1))}a.push(Nd(H(new I(1.6,.35,14.9),s),p[0]-t*.6,d[1]+f+.42,p[2],0,1))}}}function Bd(e,t,n,r){let i=[],a=t.planned[n];return a&&Vd(e,a,r,i),Pd(i)}function Vd(e,t,n,r){let i=t.z1-t.z0,a=t=>e.shapeAt(t).limit,o=e=>t.z0+i*e,s=e.biome;if(s===`alpine`){let i=t.open||1,s=Dd(n,`pine`,()=>Vl(n));for(let[t,n,c,l]of[[.24,4,2.3,.16],[.29,6,1.7,.1],[.66,4,2.1,.2],[.76,5,1.6,.12]]){let u=o(t),d=Fd(e,i,a(u)+n,u);r.push(Nd(s,d[0],d[1]-.2,d[2],t*9,c,l*i))}}else if(s===`glacier`){if(t.look===`canyon`){let n=t.banks.filter(e=>e.kind===`wall`),i=Math.min(...n.map(e=>e.z1-e.rout)),o=Math.max(...n.map(e=>e.z0+e.rin));if(i-o>30)for(let t of Rd(e,o+(i-o)*.55,a(o),30))r.push(Nd(t,0,0,0,0,1))}for(let n of t.banks)if(n.kind===`wall`)for(let t=0;t<4;t++){let i=n.z0+n.rin+(n.z1-n.rout-n.z0-n.rin)*(t+.5)/4,o=Fd(e,n.side,a(i)+11+t%2*3,i);r.push(Nd(H(new I(2.6,9,2.2),new R(t%2?`#A8DDF2`:`#7FC4E6`),{jitter:.35}),o[0],o[1]+3,o[2],t*1.7,1+t%3*.3,.12*n.side*(t%2?1:-1)))}}else if(s===`volcanic`){let i=Dd(n,`organ`,()=>tu(n)),o=Dd(n,`sentinel`,()=>ru(n));for(let n of t.banks)if(n.kind===`wall`){let t=Math.max(3,Math.round((n.z1-n.z0)/20));for(let o=0;o<t;o++){let s=(o+.5)/t,c=Math.abs(Math.sin(o*12.9898+n.z0*.0137)*43758.5453)%1,l=n.z0+(n.z1-n.z0)*s+(c-.5)*6,u=Fd(e,n.side,a(l)+8+2.5*c,l);r.push(Nd(i,u[0],u[1]-.6,u[2],(n.side>0?-Math.PI/2:Math.PI/2)+(c-.5)*.5,1.05+.5*c))}}else if(n.kind===`fall`)for(let t of[.3,.68]){let i=n.z0+(n.z1-n.z0)*t,s=Fd(e,n.side,a(i)+3.4,i);r.push(Nd(o,s[0],s[1]-.3,s[2],t*5,1.25))}}else if(s===`blossom`){let i=Id(5.6,6.2);for(let i of t.banks)i.kind===`rise`&&zd(e,i.side,i.z0+i.rin*.6,i.z1-i.rout*.6,n,r);let o=Ld(n);for(let n of t.banks)if(n.kind===`steps`||n.kind===`rise`)for(let[t,s]of[[.3,0],[.62,1]]){let c=n.z0+(n.z1-n.z0)*t,l=a(c)+3+s*10.4+4.2,u=Fd(e,n.side,l,c);for(let e of i)r.push(Nd(e,u[0],u[1]-.1,u[2],0,1));for(let t of[-6,6]){let i=Fd(e,n.side,l-1.5,c+t);for(let e of o)r.push(Nd(e,i[0],i[1]-.05,i[2],.4,1))}}}}var Hd=1.62,Ud=.27,Wd=1,Gd=.32,Kd=.55,qd=0,Jd=1,Yd=2,Xd=3,Zd=4,Qd=5,$d=6,ef=7,tf=8,nf=9,rf=10,af=0,of=1,sf=2,cf=3,lf=4;function uf(e,t,n={}){let r=e.getAttribute(`position`).count,i=new Float32Array(r*4),a=(n.v??-1)+1+(n.fine?20:0);for(let e=0;e<r;e++)i[e*4]=t,i[e*4+1]=n.arm??0,i[e*4+2]=n.grp??af,i[e*4+3]=a;return e.setAttribute(`aPart`,new M(i,4)),e}function df(e,t,n=Math.PI*.82){return new j(e,9,5,Math.PI/2+t,Math.PI*2-2*t,0,n)}function ff(e,t=.52,n=8){return new j(e,n,2,0,Math.PI*2,0,Math.PI*t)}var pf={alpine:{coat:[.2,.27,.62,.68],sleeve:[.06,.075]},oldrun:{coat:[.2,.27,.62,.68],sleeve:[.06,.075]},glacier:{coat:[.23,.3,.66,.67],sleeve:[.075,.09]},volcanic:{coat:[.2,.33,.86,.56],sleeve:[.06,.08]},blossom:{coat:[.2,.28,.82,.58],sleeve:[.06,.13]},lantern:{coat:[.19,.34,.96,.5],sleeve:[.07,.14]},gullhaven:{coat:[.2,.27,.62,.68],sleeve:[.06,.075]},gablefall:{coat:[.2,.27,.62,.68],sleeve:[.06,.075]}},mf={alpine:[.35,.3,.1,0],oldrun:[.35,.3,.1,0],glacier:[.12,.25,0,1],volcanic:[.15,.3,0,1],blossom:[3.15,-.3,0,2],lantern:[2.95,-.2,0,2],gullhaven:[.35,.3,.1,0],gablefall:[.35,.3,.1,0]},hf={value:new De(...mf.alpine)};function gf(e=`alpine`){let t=`#FFFFFF`,n=new R(`#F2C9A8`),r=new R(`#3A3550`),i=new R(`#5A5470`),a=new R(`#1E2238`),o=new R(`#E9E2D6`),s=pf[e],[c,l,u,d]=s.coat,f=d+u/2,p=[],m=(e,t,n)=>p.push(uf(e,t,n));m(gl(new z(.34,.34,.02,7,1,!0),new R(`#5A6496`),{pos:[0,.01,0],scale:[1,1,.8]}),qd);for(let e of[-1,1])m(H(new z(.07,.085,.42,5,1,!0),r,{pos:[e*.1,.2,0]}),qd);m(gl(new z(c,l,u,8,1,!0),t,{pos:[0,d,0]}),Jd),m(gl(new j(c+.005,8,2,0,Math.PI*2,0,Math.PI/2),t,{pos:[0,f,0],scale:[1,.5,1]}),Jd),m(gl(new j(.235,8,5),n,{pos:[0,1.32,0]}),qd,{grp:of});for(let e of[-1,1])m(gl(new it(.038,0),a,{pos:[e*.085,1.33,.212]}),qd,{grp:of,fine:!0});for(let e of[-1,1])m(H(new z(s.sleeve[0],s.sleeve[1],.42,5,1,!0),t,{pos:[e*Ud,.78,0],rot:[0,0,e*.12]}),Jd,{arm:e}),m(gl(new it(.085,0),i,{pos:[e*Gd,Kd,0]}),qd,{arm:e});if(m(H(new z(.008,.008,.14,3),a,{pos:[Gd,.4600000000000001,.02]}),Xd,{arm:1,grp:lf}),m(H(new it(.075,0),new R(`#FFB45E`).multiplyScalar(2.6),{pos:[Gd,.3400000000000001,.02]}),Xd,{arm:1,grp:lf}),m(H(new z(.012,.012,.62,3),a,{pos:[-.33,.28,.03]}),rf,{arm:-1}),m(H(new I(.3,.2,.012),t,{pos:[-.49,.07999999999999996,.03]}),Zd,{arm:-1}),m(H(new it(.11,1),new R(`#F6F8FF`),{}),$d,{grp:cf}),e===`alpine`){m(gl(new z(.15,.17,.11,8,1,!0),t,{pos:[0,1.06,0]}),Yd),m(H(new I(.1,.3,.05),t,{pos:[.09,.88,.15],rot:[.15,0,.1],scale:[1,1,.55]}),Yd,{fine:!0}),m(H(new z(.24,.245,.05,8,1,!0),t,{pos:[0,.74,0]}),tf,{fine:!0}),m(gl(ff(.248),t,{pos:[0,1.36,-.01]}),Yd,{grp:of,v:0}),m(gl(new z(.252,.252,.08,8,1,!0),t,{pos:[0,1.37,-.01]}),ef,{grp:of,v:0}),m(H(new it(.1,0),t,{pos:[0,1.65,-.02]}),ef,{grp:of,v:0}),m(H(new z(.34,.34,.03,10),t,{pos:[0,1.47,0]}),tf,{grp:of,v:1}),m(H(new z(.15,.2,.21,7),t,{pos:[0,1.58,-.01],scale:[1,1,.86]}),tf,{grp:of,v:1}),m(H(new z(.205,.205,.05,7,1,!0),t,{pos:[0,1.5,-.01]}),Yd,{grp:of,v:1}),m(H(new I(.03,.24,.06),t,{pos:[.19,1.63,-.08],rot:[0,0,-.55]}),ef,{grp:of,v:1,fine:!0}),m(gl(ff(.252),t,{pos:[0,1.36,-.01]}),Yd,{grp:of,v:2});for(let e of[-1,1])m(H(new I(.06,.22,.17),t,{pos:[e*.236,1.27,-.01]}),ef,{grp:of,v:2});m(H(new I(.32,.08,.06),t,{pos:[0,1.53,.2],rot:[-.35,0,0]}),ef,{grp:of,v:2}),m(H(new I(.03,.14,.02),new R(`#3A2E2E`),{pos:[Gd,.47000000000000003,0]}),Qd,{arm:1,grp:lf}),m(H(new z(.06,.12,.18,6),new R(`#8C7B5A`),{pos:[Gd,.33000000000000007,0]}),Qd,{arm:1,grp:lf})}else if(e===`glacier`){for(let e of[.56,.8]){let n=l+(c-l)*(e-(d-u/2))/u+.012;m(H(new z(n,n,.035,8,1,!0),t,{pos:[0,e,0]}),tf,{fine:!0})}m(gl(new z(.305,.31,.07,8,1,!0),o,{pos:[0,d-u/2+.03,0]}),qd),m(gl(df(.29,.85),t,{pos:[0,1.34,-.03]}),Jd,{grp:of,v:0}),m(gl(new A(.2,.075,4,9),o,{pos:[0,1.31,.15]}),qd,{grp:of,v:0}),m(gl(ff(.25),t,{pos:[0,1.36,-.01]}),Yd,{grp:of,v:1}),m(H(new z(.255,.255,.05,8,1,!0),a,{pos:[0,1.44,0]}),qd,{grp:of,v:1});for(let e of[-1,1])m(H(new I(.11,.075,.05),new R(`#A8DDF2`),{pos:[e*.075,1.46,.235]}),qd,{grp:of,v:1,fine:!0});m(gl(new z(.26,.275,.2,8,1,!0),new R(`#BDB6AE`),{pos:[0,1.48,-.01]}),qd,{grp:of,v:2}),m(gl(ff(.262,.5),t,{pos:[0,1.57,-.01],scale:[1,.45,1]}),Yd,{grp:of,v:2}),m(H(new z(.018,.018,.64,4),new R(`#3A3A4E`),{pos:[Gd,.29000000000000004,0]}),Qd,{arm:1,grp:sf}),m(H(new I(.04,.035,.34),new R(`#6A7890`),{pos:[Gd,-.019999999999999907,.02]}),Qd,{arm:1,grp:sf})}else if(e===`volcanic`)m(gl(new F(.35,.34,8,1,!0),t,{pos:[0,f-.06,0]}),tf),m(H(new z(.255,.26,.04,8,1,!0),t,{pos:[0,.74,0]}),ef,{fine:!0}),m(gl(df(.28,.8),t,{pos:[0,1.34,-.02]}),tf,{grp:of,v:0}),m(H(new F(.16,.36,6),t,{pos:[0,1.63,-.11],rot:[-.55,0,0]}),tf,{grp:of,v:0}),m(gl(ff(.262,.5),t,{pos:[0,1.37,0]}),Yd,{grp:of,v:1}),m(H(new z(.31,.31,.025,10),t,{pos:[0,1.38,.01]}),Yd,{grp:of,v:1}),m(H(new I(.1,.075,.06),new R(`#FFE6B8`),{pos:[0,1.5,.25]}),nf,{grp:of,v:1}),m(gl(new z(.245,.24,.13,8,1,!0),t,{pos:[0,1.235,0]}),Yd,{grp:of,v:2}),m(gl(ff(.252),t,{pos:[0,1.36,-.01]}),tf,{grp:of,v:2}),m(H(new z(.02,.02,.74,4),new R(`#4A3A34`),{pos:[Gd,.25000000000000006,0]}),Qd,{arm:1,grp:sf}),m(H(new I(.05,.05,.38),new R(`#3A3A44`),{pos:[Gd,-.10999999999999999,.04],rot:[.15,0,0]}),Qd,{arm:1,grp:sf});else if(e===`lantern`)m(gl(new z(.218,.23,.09,8,1,!0),t,{pos:[0,.78,0]}),Yd),m(gl(new F(.33,.3,8,1,!0),t,{pos:[0,f-.04,0]}),tf),m(gl(df(.285,.82),t,{pos:[0,1.34,-.02]}),Jd,{grp:of,v:0}),m(H(new F(.13,.26,5),t,{pos:[0,1.66,-.05],rot:[-.3,0,0]}),Jd,{grp:of,v:0}),m(gl(new z(.2,.25,.3,8,1,!0),t,{pos:[0,1.6,-.01]}),Yd,{grp:of,v:1}),m(H(new z(.2,.2,.02,8),t,{pos:[0,1.75,-.01]}),Yd,{grp:of,v:1}),m(H(new z(.256,.256,.06,8,1,!0),t,{pos:[0,1.48,-.01]}),ef,{grp:of,v:1}),m(gl(ff(.252),t,{pos:[0,1.36,-.01]}),Yd,{grp:of,v:2}),m(H(new I(.16,.34,.03),t,{pos:[0,1.2,-.25],rot:[.2,0,0]}),Yd,{grp:of,v:2,fine:!0}),m(H(new z(.014,.016,1.5,4),new R(`#2A2140`),{pos:[Gd,-.06999999999999995,0]}),Qd,{arm:1,grp:sf}),m(H(new it(.075,0),new R(`#FFC46A`).multiplyScalar(2.6),{pos:[Gd,-.8899999999999999,0],scale:[1,1.7,1]}),Qd,{arm:1,grp:sf});else{m(gl(new z(.228,.235,.1,8,1,!0),t,{pos:[0,.8,0]}),Yd);for(let e of[-1,1])m(H(new I(.06,.26,.02),t,{pos:[e*.06,.93,.205],rot:[.1,0,e*.38]}),ef,{fine:!0});m(H(new F(.44,.2,10),new R(`#D6C08E`),{pos:[0,1.6,0]}),qd,{grp:of,v:0}),m(H(new z(.22,.22,.04,8,1,!0),t,{pos:[0,1.52,0]}),Yd,{grp:of,v:0,fine:!0});let e=new R(`#2B2333`);m(gl(ff(.246,.56),e,{pos:[0,1.335,-.015]}),qd,{grp:of,v:1}),m(gl(new j(.1,6,4),e,{pos:[0,1.6,-.09]}),qd,{grp:of,v:1}),m(H(new I(.22,.022,.022),t,{pos:[.03,1.62,-.09],rot:[0,0,.3]}),Yd,{grp:of,v:1,fine:!0}),m(gl(ff(.246,.56),e,{pos:[0,1.335,-.015]}),qd,{grp:of,v:2}),m(H(new z(.252,.252,.055,8,1,!0),t,{pos:[0,1.43,-.01]}),Yd,{grp:of,v:2}),m(H(new I(.06,.2,.02),t,{pos:[.05,1.32,-.25],rot:[0,0,.35]}),Yd,{grp:of,v:2,fine:!0}),m(H(new z(.012,.012,.86,4),new R(`#5A3A40`),{pos:[Gd,.25000000000000006,0]}),Qd,{arm:1,grp:sf}),m(H(new F(.56,.18,10),t,{pos:[Gd,-.10999999999999999,0],rot:[Math.PI,0,0]}),Yd,{arm:1,grp:sf,v:9})}let h=_l(p);return h.deleteAttribute(`uv`),Ec(h,1e-4)}function _f(e,t){if(hf.value.set(...mf[t]),e.userData.biome===t)return;let n=gf(t);e.dispose();for(let t of[`position`,`normal`,`color`,`aPart`])e.setAttribute(t,n.getAttribute(t));e.setIndex(n.getIndex()),e.userData.biome=t}var vf={alpine:{coats:[`#4E6B4C`,`#3A4058`,`#2F5A52`,`#2E3A66`,`#6A4058`,`#CFC2A8`,`#4A6390`,`#6B5646`,`#7A8C6A`],hats:[`#F0E8D8`,`#9CC0EE`,`#3F5A44`,`#B9A6E0`,`#FFFFFF`,`#5B8FD6`,`#8A6E5A`,`#D7E3F4`]},oldrun:{coats:[`#33344A`,`#2C3A5C`,`#54404E`,`#465A48`,`#7A6650`,`#C8BCA6`,`#4A4A58`,`#6A5A4A`],hats:[`#26242E`,`#E8E0D2`,`#6A5A4C`,`#8A8C96`,`#3A4A3E`,`#D8CCB8`]},glacier:{coats:[`#4C6FA8`,`#2D6670`,`#DDE6EF`,`#55607A`,`#9C8452`,`#34406E`,`#6A86B8`,`#3E4A62`],hats:[`#E8E0D2`,`#BDEBFF`,`#9CB4D8`,`#F4F6FA`,`#5B8FD6`,`#7A8AA6`]},volcanic:{coats:[`#5E5A62`,`#3A3640`,`#4A3E5A`,`#3A5058`,`#5A4A44`,`#7A6A86`,`#48424E`,`#6A5E58`],hats:[`#B9AAB4`,`#D8D0C8`,`#2E2A34`,`#8E8296`,`#6A7A84`,`#A89A8E`]},blossom:{coats:[`#34406E`,`#6A4C86`,`#7E9A88`,`#EDE4D8`,`#D9B6C4`,`#2F6E78`,`#5A2F42`,`#8A7DB8`],hats:[`#F4CFDC`,`#F2EBDD`,`#EBC2D4`,`#B9A6E0`,`#9CC0EE`,`#FFFFFF`,`#5B6E9A`]},lantern:{coats:[`#3A3478`,`#54407E`,`#2E2C5C`,`#6A5C9C`,`#2F5A70`,`#C9C2DC`,`#463A6A`,`#7A6CA8`],hats:[`#DAD2F2`,`#F0ECF8`,`#B4A8E0`,`#8E86C8`,`#E6E0D2`,`#5E5490`]},gullhaven:{coats:[`#2E3A5C`,`#3E5A4A`,`#4A5068`,`#5A4638`,`#D2C6B0`,`#6A6E78`,`#34404E`,`#5E6A5A`],hats:[`#3A4660`,`#D8CCB4`,`#5E5A50`,`#8A7A62`,`#2E3448`,`#A8A49C`]},gablefall:{coats:[`#3E5446`,`#2E3654`,`#4E3A52`,`#3A3A44`,`#B8AC96`,`#5A4E44`,`#465A6E`,`#6A6070`],hats:[`#E6DECE`,`#8A8A96`,`#5A4E62`,`#C8C0B0`,`#3A4258`,`#9A8C7A`]}};function yf(e,t){let n=vf[e],r=e===`lantern`?1:t.lantern||t.moon?.72:1;return{coats:n.coats.map(e=>new R(e).multiplyScalar(r)),hats:n.hats.map(e=>new R(e).multiplyScalar(r))}}var bf=56;function xf(e,t,n){let r=Math.sin(e*12.9898+t*78.233+n*37.719)*43758.5453;return r-Math.floor(r)}function Sf(e,t,n=1){let r=e.length*bf*3,i=new Float32Array(r*3),a=new Float32Array(r*3),o=new Float32Array(r*3),s=0,c=new D,l=new D,u=new D,d=(e,t)=>{i[s]=e[0],i[s+1]=e[1],i[s+2]=e[2],a[s]=u.x,a[s+1]=u.y,a[s+2]=u.z,o[s]=t.r,o[s+1]=t.g,o[s+2]=t.b,s+=3},f=(e,t,n,r,a,o=a,f=a)=>{s+9>i.length||(c.set(t[0]-e[0],t[1]-e[1],t[2]-e[2]),l.set(n[0]-e[0],n[1]-e[1],n[2]-e[2]),u.crossVectors(c,l).normalize(),u.x*r[0]+u.y*r[1]+u.z*r[2]<0?(u.negate(),d(e,a),d(n,f),d(t,o)):(d(e,a),d(t,o),d(n,f)))},p=(e,t,n,r,i,a,o=a)=>{f(e,t,n,i,a,a,o),f(e,n,r,i,a,o,o)},m=0,h=()=>m===0?[-1,1]:[m],g=(e,t,n,r,i,a,o,s=o,c=!0)=>{let l=(o,s,c)=>[e+o*r,t+s*i,n+c*a];for(let e of h())p(l(e,-1,-1),l(e,-1,1),l(e,1,1),l(e,1,-1),[e,0,0],o,s);p(l(-1,-1,1),l(1,-1,1),l(1,1,1),l(-1,1,1),[0,0,1],o,s),c&&p(l(-1,1,-1),l(1,1,-1),l(1,1,1),l(-1,1,1),[0,1,0],s)},_=(e,t,n,r)=>{let i=t[1]-e[1],a=t[2]-e[2],o=Math.hypot(i,a)||1,s=-a/o*n*.5,c=i/o*n*.5;for(let n of h())p([e[0],e[1]+s,e[2]+c],[e[0],e[1]-s,e[2]-c],[t[0],t[1]-s,t[2]-c],[t[0],t[1]+s,t[2]+c],[n,0,0],r)},v=(e,t,n,r,i,a)=>{let o=[e,t+r,n],s=[[e-i,t,n-i],[e+i,t,n-i],[e+i,t,n+i],[e-i,t,n+i]];for(let t=0;t<4;t++){let r=s[t],c=s[(t+1)%4],l=[(r[0]+c[0])/2-e,.3*i,(r[2]+c[2])/2-n];m!==0&&l[0]*m<-1e-6||l[2]<-1e-6||f(r,c,o,l,a)}},y=new R(`#F2C9A8`),b=new R(`#E9E2D6`),x=new R(`#BDB6AE`),S=new R(`#D6C08E`),C=new R(`#2B2333`),w=new R(`#2A2E44`),T=new R(`#8C7B5A`),E=new R;for(let r of e){m=r.face??0;let e=e=>xf(r.x,r.z,e),i=n*(e(1)<.15?.76:.94+e(2)*.12),{x:a,y:o,z:s}=r;E.copy(r.coat).multiplyScalar(.55);let c=Math.floor(e(4)*3);g(a,o+.42*i,s,.17*i,.42*i,.23*i*(.9+.2*e(3)),r.coat,r.coat,!1);let l=r.hat;t===`alpine`&&c===1||t===`volcanic`&&c!==1?l=E:t===`blossom`&&c!==0&&(l=C);let u=o+1.02*i,d=o+1.19*i;t===`glacier`&&c===0?(g(a,u+.02*i,s,.13*i,.22*i,.24*i,b),g(a,u,s,.17*i,.13*i,.13*i,y)):g(a,u,s,.17*i,.17*i,.17*i,y,l),t===`alpine`?c===1?(g(a,d+.01*i,s,.27*i,.022*i,.27*i,E),g(a,d+.1*i,s,.13*i,.08*i,.13*i,E)):c===2&&g(a,u-.04*i,s,.19*i,.1*i,.2*i,r.hat):t===`glacier`?c===1?g(a,u+.09*i,s,.178*i,.03*i,.178*i,w):c===2&&g(a,d+.1*i,s,.19*i,.11*i,.19*i,x,r.hat):t===`volcanic`?c===0?v(a,d-.08*i,s,.46*i,.22*i,E):c===1?g(a,d-.01*i,s,.25*i,.02*i,.25*i,r.hat):g(a,u-.08*i,s,.18*i,.06*i,.18*i,r.hat):c===0?v(a,d-.03*i,s,.17*i,.36*i,S):c===1?g(a,d+.06*i,s,.075*i,.075*i,.075*i,C):g(a,u+.12*i,s,.178*i,.03*i,.178*i,r.hat);let f=e(5),D=n>1?.1:0,O=o+.78*i,k=a+m*.12*i,A=(e,t=.46)=>{let n=[k,o+1.42*i,s+e*t*i];return _([k,O,s+e*.2*i],n,.1*i,r.coat),n},ee=e(6)<.5?-1:1;if(f<.34+D)A(-1),A(1);else if(f<.52+D*1.5)A(ee);else if(f<.64+D*2){let e=A(ee,.34),t=[e[0],e[1]+.55*i,e[2]+ee*.05*i];_(e,t,.035*i,w);for(let e of h())p(t,[t[0],t[1]-.2*i,t[2]],[t[0],t[1]-.2*i,t[2]+ee*.3*i],[t[0],t[1],t[2]+ee*.3*i],[e,0,0],r.hat)}else if(f<.72+D*2){let e=A(ee,.3),n=[e[0],e[1]+.5*i,e[2]-ee*.1*i];_(e,n,.035*i,w),t===`blossom`?v(n[0],n[1]-.08*i,n[2],.14*i,.42*i,r.hat):g(n[0],n[1],n[2],.04*i,.035*i,.17*i,t===`alpine`?T:w)}}let O=new L;return O.setAttribute(`position`,new M(i.slice(0,s),3)),O.setAttribute(`normal`,new M(a.slice(0,s),3)),O.setAttribute(`color`,new M(o.slice(0,s),3)),O}var Cf=1.16,wf=.5;function Tf(e,t,n){let{coats:r,hats:i}=yf(t,n),a=[];for(let t of e)xf(t.x,t.z,11)>wf||a.push({x:t.x,y:t.y,z:t.z,face:Math.sign(Math.sin(t.yaw)),coat:r[Math.floor(xf(t.x,t.z,12)*r.length)],hat:i[Math.floor(xf(t.x,t.z,13)*i.length)]});return a.length?[Sf(a,t,Cf)]:[]}var Ef={value:0},Df=`
attribute vec4 aPart;
attribute vec3 aCoat;
attribute vec3 aHat;
attribute vec4 aSeed;
uniform vec4 uCheer;
uniform vec3 uRider;
uniform float uLamps;
uniform float uWave;
uniform float uRoar;
uniform vec4 uProp;


vec3 crowdArm(vec3 q, float arm, float sr, float fp, float yw) {
float c = cos(fp);
float s = -sin(fp);
q.yz = vec2(q.y * c - q.z * s, q.y * s + q.z * c);
float a = sr * arm;
c = cos(a);
s = sin(a);
q.xy = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
a = yw * arm;
c = cos(a);
s = sin(a);
q.xz = vec2(q.x * c - q.z * s, q.x * s + q.z * c);
return q;
}
`,Of=Ud.toFixed(3),kf=Wd.toFixed(3),Af=Gd.toFixed(3),jf=Kd.toFixed(3),Mf=`#include <begin_vertex>
{
vec3 ip = instanceMatrix[3].xyz;
float isc = length(instanceMatrix[0].xyz);
float ph = aSeed.x * 6.2831;
float hA = fract(aSeed.x * 7.31 + aSeed.y * 3.17);
float hB = fract(aSeed.x * 13.7 + aSeed.y * 5.31);
float hC = fract(aSeed.x * 3.91 + aSeed.y * 11.13);
float slot = aPart.x;
float arm = aPart.y;
float grp = aPart.z;
float fine = step(19.5, aPart.w);
float vari = aPart.w - 20.0 * fine - 1.0;
bool flagger = aSeed.w > 0.5;
bool lamper = aSeed.z > 0.5 && uLamps > 0.5;

bool kid = isc < 0.85 || hC < 0.1;

float pose = floor(hA * 6.0);
if (kid) pose = mod(pose, 3.0);
if (lamper && abs(pose - 4.0) < 0.5) pose = 0.0;
float hat = floor(hB * 3.0);
float camD = distance(ip, cameraPosition);

vec2 toR = uRider.xz - ip.xz;
float dR = length(toR);
float nearK = 1.0 - smoothstep(20.0, 70.0, dR);
float closeK = 1.0 - smoothstep(8.0, 30.0, dR);
float headK = 1.0 - smoothstep(35.0, 120.0, dR);
float dC = distance(ip.xz, uCheer.xy);
float tc = uTime - uCheer.z - dC / 40.0;
float cheer = uCheer.w * smoothstep(0.0, 0.1, tc) * (1.0 - smoothstep(1.3, 2.8, tc)) * (1.0 - smoothstep(60.0, 120.0, dC));
float tcyc = fract(uTime * 0.45 + aSeed.x);
float act = clamp(max(closeK * 1.3, cheer), 0.0, 1.0);
bool hide = (vari > -0.5 && vari < 8.5 && abs(vari - hat) > 0.5)
|| (slot > 2.5 && slot < 3.5 && !lamper)
|| (((slot > 3.5 && slot < 4.5) || slot > 9.5) && !flagger)
|| ((slot > 4.5 && slot < 5.5 || vari > 8.5) && abs(pose - 4.0) > 0.5)
|| (slot > 5.5 && slot < 6.5 && (abs(pose - 3.0) > 0.5 || act < 0.3 || tcyc < 0.4 || tcyc > 0.78))
|| (fine > 0.5 && camD > 46.0 * isc);
if (hide) {
gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
return;
}


float wv = sin(-ip.z * 0.12 - uTime * 3.2);
float waveK = uWave * pow(max(wv, 0.0), 6.0) * (1.0 - smoothstep(60.0, 140.0, dR));

float roarK = uRoar * (1.0 - smoothstep(110.0, 220.0, dR)) * (0.75 + 0.25 * sin(uTime * 2.6 + ph * 2.0));

float idle = smoothstep(0.8, 0.97, sin(uTime * 0.31 + ph * 5.0 + hC * 9.0)) * (1.0 - nearK);
float ex = clamp(max(max(cheer, closeK * 0.7), max(waveK, roarK)), 0.0, 1.0);
if (kid) ex = min(1.0, ex * 1.3);
float wave = sin(uTime * (4.0 + aSeed.y * 3.0) + ph);
if (grp > 2.5 && grp < 3.5) {

float u = (tcyc - 0.4) / 0.38;
float T = u * 0.85;
vec3 bp = vec3(0.25 - 0.2 * T, 1.75 + 3.2 * T - 4.9 * T * T, -0.05 + 7.0 * T);
transformed = bp + transformed * smoothstep(0.0, 0.06, u) * (1.0 - smoothstep(0.88, 1.0, u)) * 1.3;
} else {
if (arm != 0.0) {

float sr = 0.18 + 0.06 * sin(uTime * 1.3 + ph);
float fp = 0.0;
float yw = 0.0;
float up = 2.55 + 0.3 * sin(uTime * 9.0 + ph + arm);
float vK = ex;
if (pose < 0.5) {
if (arm > 0.0) sr = 2.35 + 0.42 * wave;
} else if (pose < 1.5) {

float k = max(max(ex, idle), 0.25 + 0.25 * sin(uTime * 0.7 + ph));
fp = 1.3 * k;
yw = (0.4 + 0.14 * sin(uTime * (11.0 + 4.0 * ex) + ph)) * k;
sr = mix(sr, 0.05, k);
vK = cheer > 0.5 ? cheer * 0.6 : 0.0;
} else if (pose < 2.5) {
vK = max(ex, idle);
} else if (pose < 3.5) {

float wind = smoothstep(0.0, 0.32, tcyc) * (1.0 - smoothstep(0.36, 0.46, tcyc));
float follow = smoothstep(0.36, 0.46, tcyc) * (1.0 - smoothstep(0.62, 0.95, tcyc));
if (arm > 0.0) {
sr = mix(sr, mix(mix(0.2, 2.75, wind), 1.0, follow), act);
fp = mix(0.0, mix(mix(0.0, -0.6, wind), 1.3, follow), act);
} else {
fp = 0.6 * act;
sr = mix(sr, 0.5, act);
}
vK = act > 0.3 ? 0.0 : max(ex, idle) * 0.7;
} else if (pose < 4.5) {
if (arm > 0.0) {
sr = uProp.x;
fp = uProp.y;
yw = uProp.z;

float k = max(ex, idle);
if (uProp.w < 0.5) { sr = mix(sr, 2.6 + 0.25 * sin(uTime * 16.0 + ph), k); fp = mix(fp, 0.0, k); yw = mix(yw, 0.0, k); }
else if (uProp.w < 1.5) { sr = mix(sr, 2.5 + 0.35 * sin(uTime * 6.0 + ph), k); fp = mix(fp, 0.25, k); yw = mix(yw, 0.0, k); }
else sr += 0.12 * k * sin(uTime * 5.0 + ph);
vK = 0.0;
} else vK = max(ex, idle) * 0.8;
} else {

float k = max(ex, idle * 0.6);
fp = mix(0.85, 2.15, k);
yw = mix(0.82, 0.5, k);
sr = mix(0.02, 0.1, k);
vK = cheer > 0.6 ? cheer * 0.8 : 0.0;
}
if (flagger && arm < 0.0) {
sr = 2.45 + 0.45 * sin(uTime * 5.5 + ph);
fp = 0.0;
yw = 0.0;
}
if (lamper && arm > 0.0) {
sr = 0.5 + 0.08 * wave;
fp = 0.0;
yw = 0.0;
vK = 0.0;
}
sr = mix(sr, up, vK);
fp = mix(fp, 0.0, vK);
yw = mix(yw, 0.0, vK);
vec3 sh = vec3(arm * ${Of}, ${kf}, 0.0);
if (grp > 3.5) {

vec3 hand = crowdArm(vec3(arm * ${Af}, ${jf}, 0.0) - sh, arm, sr, fp, yw) + sh;
vec3 off = transformed - vec3(arm * ${Af}, ${jf}, 0.0);
float sw = 0.25 * sin(uTime * (uProp.w < 0.5 && pose > 3.5 ? 15.0 : 2.4) + ph) * (0.4 + ex);
off.xy = vec2(off.x * cos(sw) - off.y * sin(sw), off.x * sin(sw) + off.y * cos(sw));
transformed = hand + off;
} else {
if (grp > 1.5 && uProp.w > 1.5) {

float tw = uTime * 1.6 + ph;
vec2 r = transformed.xz - vec2(arm * ${Af}, 0.0);
r = vec2(r.x * cos(tw) - r.y * sin(tw), r.x * sin(tw) + r.y * cos(tw));
transformed.xz = r + vec2(arm * ${Af}, 0.0);
}
transformed = crowdArm(transformed - sh, arm, sr, fp, yw) + sh;
objectNormal = crowdArm(objectNormal, arm, sr, fp, yw);
}
}


vec3 lr0 = transpose(mat3(instanceMatrix)) * vec3(toR.x, 0.0, toR.y);
float want = atan(lr0.x, max(lr0.z, -0.2));
float yaw = clamp(want, -1.2, 1.2) * nearK;
if (grp > 0.5 && grp < 1.5) {
float hy = clamp(want - yaw, -0.8, 0.8) * headK + 0.5 * sin(uTime * 0.23 + ph * 2.0) * (1.0 - headK);
float nod = 0.12 * headK;
vec3 q = transformed - vec3(0.0, 1.1, 0.0);
q.yz = vec2(q.y * cos(nod) - q.z * sin(nod), q.y * sin(nod) + q.z * cos(nod));
q.xz = vec2(q.x * cos(hy) + q.z * sin(hy), -q.x * sin(hy) + q.z * cos(hy));
transformed = q + vec3(0.0, 1.1, 0.0);
objectNormal.xz = vec2(objectNormal.x * cos(hy) + objectNormal.z * sin(hy), -objectNormal.x * sin(hy) + objectNormal.z * cos(hy));
}

float coming = smoothstep(-8.0, 6.0, uRider.z - ip.z);
float lean = (0.16 * nearK * coming + 0.1 * ex) * (pose > 4.5 ? 1.5 : 1.0);
float lw = smoothstep(0.3, 0.62, transformed.y) * lean;
vec3 q = transformed - vec3(0.0, 0.42, 0.0);
q.yz = vec2(q.y * cos(lw) - q.z * sin(lw), q.y * sin(lw) + q.z * cos(lw));
transformed = q + vec3(0.0, 0.42, 0.0);

if (grp < 0.5) transformed.xz *= vec2(0.9 + 0.22 * fract(hC * 7.7), 0.95 + 0.1 * fract(hC * 7.7));
}
if (kid && isc >= 0.85) transformed *= 0.74;

vec3 lr = transpose(mat3(instanceMatrix)) * vec3(toR.x, 0.0, toR.y);
float byaw = clamp(atan(lr.x, max(lr.z, -0.2)), -1.2, 1.2) * nearK;

float sway = sin(uTime * 1.7 + ph) * (0.05 + 0.06 * ex);
float cy = cos(byaw);
float sy = sin(byaw);
if (transformed.y > 0.05) {
transformed.xz = vec2(transformed.x * cy + transformed.z * sy, -transformed.x * sy + transformed.z * cy);
objectNormal.xz = vec2(objectNormal.x * cy + objectNormal.z * sy, -objectNormal.x * sy + objectNormal.z * cy);
if (grp < 2.5 || grp > 3.5) {
transformed.x += sway * transformed.y;
float hop = max(cheer, roarK) * abs(sin(uTime * 7.5 + ph)) * (kid ? 0.55 : 0.42) + nearK * (kid ? 0.16 : 0.08) * abs(sin(uTime * 6.0 + ph)) + waveK * 0.3 + idle * 0.12 * abs(sin(uTime * 6.5 + ph));
transformed.y += 0.03 * sin(uTime * 2.2 + ph) + hop;
}
}
}`,Nf=`vColor = color;
if (aPart.x > 0.5 && aPart.x < 1.5) vColor = aCoat;
else if (aPart.x > 1.5 && aPart.x < 2.5) vColor = aHat;
else if (aPart.x > 3.5 && aPart.x < 4.5) vColor = aHat;
else if (aPart.x > 6.5 && aPart.x < 7.5) vColor = mix(aCoat, vec3(0.94, 0.91, 0.86), 0.62);
else if (aPart.x > 7.5 && aPart.x < 8.5) vColor = aCoat * 0.55 + vec3(0.02, 0.02, 0.035);
else if (aPart.x > 8.5 && aPart.x < 9.5) vColor = color * mix(0.75, 2.6, uLamps);`;function Pf(e){let t=bc({coolShade:.4,rim:.42,nearFade:[3.4,5]});if(!t.vertexShader.includes(`#include <begin_vertex>`)||!t.vertexShader.includes(`vColor = color;`))throw Error(`crowdMaterial: shader hooks missing`);return t.vertexShader=Df+t.vertexShader.replace(`vColor = color;`,Nf).replace(`#include <begin_vertex>`,Mf),Object.assign(t.uniforms,e,{uRoar:Ef,uProp:hf}),t}function Ff(e,t){let n=[],r=[];for(let i=0;i<e.length;i++){let a=e[Math.max(0,i-1)],o=e[Math.min(e.length-1,i+1)],s=o[0]-a[0],c=o[1]-a[1],l=Math.hypot(s,c)||1,u=-c/l,d=s/l;n.push([e[i][0]+u*t/2,e[i][1]+d*t/2]),r.push([e[i][0]-u*t/2,e[i][1]-d*t/2])}return[...n,...r.reverse()]}function If(e,t,n,r,i,a,o){let s=[];for(let c=0;c<=o;c++){let l=(i+(a-i)*c/o)*Math.PI/180;s.push([e+Math.cos(l)*n,t+Math.sin(l)*r])}return s}var Lf=1.2,Rf={F:{o:[[0,0],[Lf,0],[Lf,3.05],[4.1,3.05],[4.1,4.2],[Lf,4.2],[Lf,5.8],[4.9,5.8],[4.9,7],[0,7]]},I:{o:[[.8,0],[4.2,0],[4.2,1.1],[3.1,1.1],[3.1,5.9],[4.2,5.9],[4.2,7],[.8,7],[.8,5.9],[1.9,5.9],[1.9,1.1],[.8,1.1]]},N:{o:[[0,0],[Lf,0],[Lf,4.5],[3.65,0],[5,0],[5,7],[3.8,7],[3.8,2.5],[1.35,7],[0,7]]},H:{o:[[0,0],[Lf,0],[Lf,2.95],[3.8,2.95],[3.8,0],[5,0],[5,7],[3.8,7],[3.8,4.1],[Lf,4.1],[Lf,7],[0,7]]},T:{o:[[1.9,0],[3.1,0],[3.1,5.8],[5,5.8],[5,7],[0,7],[0,5.8],[1.9,5.8]]},A:{o:[[0,0],[1.25,0],[1.62,1.6],[3.38,1.6],[3.75,0],[5,0],[3.25,7],[1.75,7]],h:[[[1.9,2.75],[3.1,2.75],[2.5,5.35]]]},R:{o:[[0,0],[Lf,0],[Lf,2.8],[2.25,2.8],[3.7,0],[5.05,0],[3.5,3],[4.2,3.2],[4.75,3.65],[5,4.35],[5,5.6],[4.75,6.4],[4.1,6.9],[3.4,7],[0,7]],h:[[[Lf,3.95],[3.2,3.95],[3.65,4.25],[3.8,4.9],[3.65,5.55],[3.2,5.85],[Lf,5.85]]]},S:{o:Ff([...If(2.5,4.97,1.9,1.47,22,270,12),...If(2.5,2.03,1.9,1.47,90,-158,12).slice(1)],Lf)}},zf=!1;function Bf(e){let t=e!==zf;return zf=e,t}var Vf=new Map;function Hf(e){let t=Rf[e];if(!t)return null;let n=zf?`~${e}`:e,r=Vf.get(n);if(!r){let e=([e,t])=>new kt(zf?5-e:e,t);r=new wt(t.o.map(e));for(let n of t.h??[])r.holes.push(new P(n.map(e)));Vf.set(n,r)}return r}function Uf(e,t,n,r,i){let a=[],o=6*r,s=-((e.length*o-r)/2),c=.1,l=Math.min(.045,r*.12);for(let u=0;u<e.length;u++){let d=Hf(e[zf?e.length-1-u:u]);if(!d)continue;let f=nl()===`low`?0:ol(l)/r,p=new me(d,{depth:c/r,bevelEnabled:f>0,bevelThickness:f,bevelSize:f,bevelOffset:-f,bevelSegments:1,curveSegments:4});a.push(H(ll(p,`z`),i,{pos:[s+u*o,t,n-c-f*r+.005],scale:[r,r,r]}))}return a}var Wf=5.2,Gf=2.6,Kf=3.4,qf=13,Jf=72;function Yf(e,t,n,r){let i=e+2.9,a=t+Wf+.8,o=-n*i,s=-n*(i+46),c=-n*(i+92),l=Math.max(a,r(s,0)+14),u=Math.max(l-18,r(c,0)+9);return{C:a,nodes:[[n*(i+8),a],[o,a],[s,l],[c,u]]}}function Xf(e,t,n,r){return[H(new I(.42,.62,.32),n,{pos:[e,t+.32,-.08]}),H(new I(.17,.16,.56),new R(`#3A3550`),{pos:[e-.11,t+.02,.24]}),H(new I(.17,.16,.56),new R(`#3A3550`),{pos:[e+.11,t+.02,.24]}),H(new I(.15,.5,.15),new R(`#3A3550`),{pos:[e-.11,t-.26,.48]}),H(new I(.15,.5,.15),new R(`#3A3550`),{pos:[e+.11,t-.26,.48]}),gl(new j(.2,7,5),new R(`#F2C9A8`),{pos:[e,t+.82,-.05]}),gl(new j(.215,7,3,0,Math.PI*2,0,Math.PI*.55),r,{pos:[e,t+.86,-.05]})]}function Zf(e){let t=new R(`#3A3D52`),n=[H(new z(.34,.34,.2,8),t,{pos:[0,.05,0],rot:[0,0,Math.PI/2]}),H(new I(.09,.09,.09).scale(1,28,1),t,{pos:[0,-1.3,0]})];if(e===`alpine`){let e=new R(`#3F6A6E`);n.push(H(new I(.09,.09,.09).scale(1,24,1),t,{pos:[0,-3.75,-.3]})),n.push(H(new I(1.5,.12,.62),e,{pos:[0,-4.15,.02]})),n.push(H(new I(1.5,.7,.1),e,{pos:[0,-3.8,-.3]})),n.push(H(new I(1.5,.05,.05),t,{pos:[0,-3.5,.56]})),n.push(...Xf(-.38,-4.05,new R(`#3E5A9A`),new R(`#F2EBDD`)),...Xf(.38,-4.05,new R(`#6A4C86`),new R(`#9CC0EE`)))}else if(e===`volcanic`){let e=new R(`#4A3E44`),r=new z(1,.72,1.3,7);n.push(H(new I(.09,.09,.09).scale(1,28,1),t,{pos:[0,-3.6,0]})),n.push(H(r,e,{pos:[0,-4.5,0],scale:[1,1,.8]})),n.push(H(new z(.96,.96,.1,7),new R(`#2A2230`),{pos:[0,-3.86,0],scale:[1,1,.8]}))}else{let r=e===`blossom`,i=e===`lantern`,a=i?new R(`#3A2E52`):r?new R(`#EDE4D8`):new R(`#B5523E`),o=i?new R(`#DCD6F0`):r?new R(`#93405A`):new R(`#EEF4FA`);n.push(H(new I(.09,.09,.09).scale(1,12,1),t,{pos:[0,-2.9,0]})),n.push(H(new I(1.7,1.5,1.5),a,{pos:[0,-4.05,0]})),n.push(H(new I(1.74,.5,1.54),new R(`#2A2D48`),{pos:[0,-3.85,0]})),n.push(H(new I(1.76,.12,1.56),o,{pos:[0,-4.45,0]}));let s=new F(1.4,.5,4);n.push(H(s,o,{pos:[0,-3.03,0],rot:[0,Math.PI/4,0]})),n.push(gl(new j(.9,7,3,0,Math.PI*2,0,Math.PI/2),W,{pos:[0,-2.92,0],scale:[1,.3,1]}))}return _l(n)}var Qf=class{constructor(t,n){e(this,`mesh`,void 0),e(this,`lines`,[]),e(this,`biome`,void 0),e(this,`m`,new Xe),e(this,`q`,new Tt),e(this,`v`,new D),e(this,`s`,new D(1,1,1)),e(this,`up`,new D(0,1,0)),this.biome=n,this.mesh=new we(Zf(n),t,Jf),this.mesh.instanceMatrix.setUsage($e),this.mesh.count=0,this.mesh.visible=!1,this.mesh.castShadow=!1,this.mesh.frustumCulled=!1}setBiome(e){e!==this.biome&&(this.biome=e,this.mesh.geometry.dispose(),this.mesh.geometry=Zf(e))}clear(){this.lines.length=0}add(e,t){let n=Math.cos(t.yaw),r=Math.sin(t.yaw),{nodes:i}=Yf(t.post,t.clear,t.side,(i,a)=>e.ground(t.x+i*n+a*r,t.z+i*r-a*n)-t.y),a=(e,i,a)=>new D(t.x+e*n+a*r,t.y+i,-t.z-e*r+a*n),o=[...i.map(([e,t])=>a(e,t,Gf)),...i.slice().reverse().map(([e,t])=>a(e,t,-2.6))];o.push(o[0].clone());let s=[0];for(let e=1;e<o.length;e++)s.push(s[e-1]+o[e].distanceTo(o[e-1]));this.lines.push({pts:o,at:s,total:s[s.length-1]})}update(e){let t=0;for(let n of this.lines){let r=Math.min(Math.floor(n.total/qf),Jf-t),i=n.total/Math.max(1,r);for(let a=0;a<r;a++){let r=(e*Kf+a*i)%n.total,o=1;for(;o<n.at.length-1&&n.at[o]<r;)o++;let s=n.pts[o-1],c=n.pts[o],l=(r-n.at[o-1])/(n.at[o]-n.at[o-1]||1);this.v.lerpVectors(s,c,l),this.q.setFromAxisAngle(this.up,Math.atan2(c.x-s.x,c.z-s.z)),this.m.compose(this.v,this.q,this.s),this.mesh.setMatrixAt(t++,this.m)}}this.mesh.count=t,this.mesh.visible=t>0,t>0&&(this.mesh.instanceMatrix.needsUpdate=!0)}},$f=6.3,ep=13,tp=1.2,G=e=>new R(e);function np(e,t,n,r,i){let a=new z(1,1,n,3);return a.rotateX(-Math.PI/2),a.scale(e/2/.866,t/1.5,1),a.translate(i[0],i[1]+t/3,i[2]),H(a,r)}function rp(e,t,n,r,i,a,o,s=1){let c=[np(e,r,t,o,[0,n,0])],l=Math.atan2(r,e/2),u=e/2+i,d=u/Math.cos(l);for(let e of[-1,1]){let o=e*u/2,f=n+r-u/2*Math.tan(l),p=e*Math.sin(l),m=Math.cos(l);c.push(Y(d,.42,t+2*i,a,[o+p*.22,f+m*.22,0],[0,0,-e*l]));let h=(d-.25)*s,g=(d-.25-h)/2;c.push(H(ap(h,.6,t+2*i-.2),W,{pos:[o+p*.7-e*Math.cos(l)*g,f+m*.7+Math.sin(l)*g,0],rot:[0,0,-e*l],jitter:.1}))}return c.push(gl(new z(.5,.5,t+2*i,8),W,{pos:[0,n+r+.75,0],rot:[Math.PI/2,0,0],scale:[1.1,1,.75]})),c}function ip(e,t){return H(new E(1,1),W,{pos:e,scale:t,jitter:.1})}function ap(e,t,n){let r=new z(Math.SQRT1_2,Math.SQRT1_2,1,4,2);return r.rotateY(Math.PI/4),r.scale(e,t,n),r}function op(e,t,n,r,i,a,o,s){let c=r/2,l=i/2;if(o===`z`)return cy([e-c,t-l,n],[e+c,t-l,n],[e+c,t+l,n],[e-c,t+l,n],a);let u=n+s*c,d=n-s*c;return cy([e,t-l,u],[e,t-l,d],[e,t+l,d],[e,t+l,u],a)}function sp(e,t,n,r,i,a,o,s,c,l,u){if(c===`z`){if(e.push(op(t,n,r+.02,i+.3,a+.3,s,`z`,1)),e.push(op(t,n,r+.05,i,a,o,`z`,1)),e.push(Y(i+.5,.16,.34,W,[t,n-a/2-.2,r+l*.12])),u)for(let o of[-1,1])e.push(op(t+o*(i*.74+.1),n,r+.08,i*.48,a+.1,u,`z`,1))}else if(e.push(op(t+l*.02,n,r,i+.3,a+.3,s,`x`,l)),e.push(op(t+l*.05,n,r,i,a,o,`x`,l)),u)for(let o of[-1,1])e.push(op(t+l*.08,n,r+o*(i*.74+.1),i*.48,a+.1,u,`x`,l))}function cp(e,t,n,r,i,a){e.push(Y(t,.3,i,a,[0,n,r+i/2])),e.push(op(0,n+.62,r+i-.06,t,.94,U(a,1.25),`z`,1));for(let o=-t/2+.1;o<=t/2;o+=t/4-.05)e.push(Y(.1,1.1,.1,a,[o,n+.65,r+i-.02]));e.push(Y(t+.1,.16,.34,W,[0,n+1.28,r+i-.08])),e.push(Y(t,.1,i-.2,W,[0,n+.2,r+i/2]))}function lp(e,t,n,r,i,a,o=`#FFB45E`){e.push(H(new j(i,6,4),oy(a,o),{pos:[t,n,r],scale:[1,1.2,1]})),!(i<.4)&&(e.push(Y(i*1.05,i*.26,i*1.05,Q,[t,n+i*1.14,r])),e.push(Y(i*1.05,i*.22,i*1.05,Q,[t,n-i*1.14,r])))}function up(e,t,n,r,i){let a=[],o=Math.hypot(t[0]-e[0],t[2]-e[2]),s=Math.max(4,Math.round(o/3.4)),c=r=>[e[0]+(t[0]-e[0])*r,e[1]+(t[1]-e[1])*r-n*4*r*(1-r),e[2]+(t[2]-e[2])*r];for(let e=0;e<s;e++){let t=Sy(e/s),n=Sy((e+1)/s),o=c(e/s),l=c((e+1)/s),u=Math.max(1e-6,Math.hypot(l[0]-o[0],l[2]-o[2]));if(a.push(xy(X(o,l,.04,Q,3),(e,r,i)=>.3*(t+(n-t)*Math.hypot(e-o[0],i-o[2])/u))),e>0){let n=c(e/s),o=a.length;lp(a,n[0],n[1]-.75,n[2],.36,r,i);for(let e=o;e<a.length;e++)xy(a[e],()=>.75*t)}}return a}function dp(e,t){switch(e){case`oldrun`:case`gullhaven`:case`gablefall`:case`alpine`:return{lower:[G(`#ECE4D6`),G(`#E4DACA`),G(`#D9CDBB`)],upper:[py,G(`#7A5440`),G(`#8A5E44`),G(`#5E4032`)],roof:G(`#3A3448`),trim:my,shutters:[G(`#3F6A6E`),G(`#6A3A48`),G(`#3E5A8A`),G(`#4A6A48`)],lamp:`#FFB45E`,lampAlways:!1};case`glacier`:return{lower:[G(`#B5523E`),G(`#D8923A`),G(`#D8E2EE`),G(`#4F7FA8`)],upper:[G(`#D8E2EE`),G(`#B5523E`),G(`#D8923A`)],roof:G(`#56607A`),trim:G(`#2E3A52`),shutters:[G(`#2E3A52`)],lamp:`#FFD08A`,lampAlways:!1};case`volcanic`:return{lower:[U(t.low,.6),U(t.low,.7),U(t.low,.52)],upper:[G(`#5E4436`),G(`#6E5040`),U(t.low,.8)],roof:G(`#2E2834`),trim:G(`#241E26`),shutters:[G(`#3A2A30`)],lamp:`#FF9A50`,lampAlways:!0};case`blossom`:return{lower:[G(`#4A3440`),G(`#3E2E38`),G(`#55404A`)],upper:[G(`#C4B09C`),G(`#7E2E44`),G(`#B4A08E`),G(`#D0BEAA`)],roof:G(`#2E2A3E`),trim:G(`#2E2230`),shutters:[G(`#2E2230`)],lamp:`#FFB45E`,lampAlways:!0};case`lantern`:return{lower:[vy(t,.8),vy(t,.9),vy(t,.7)],upper:[G(`#3A2E52`),G(`#44345C`),G(`#302848`),G(`#4C3E66`)],roof:G(`#24244E`),trim:G(`#1E1936`),shutters:[G(`#1E1936`)],lamp:`#FFC46A`,lampAlways:!0}}}var fp=3.3;function pp(e,t,n,r,i,a,o,s){if(a.back&&nl()===`full`)return il(`low`,()=>pp(e,t,n,r,i,a,o,s));if(t===`lantern`)return gb(e,r,i,a,o);let c=[],{w:l,d:u,storeys:d,s:f}=a,p=a.jet??0,m=a.eave??1.3,h=a.room??3,g=!!a.back||!!a.low,_=e.lower[Math.floor(q()*e.lower.length)],v=e.upper[Math.floor(q()*e.upper.length)],y=e.shutters[Math.floor(q()*e.shutters.length)],b=t===`volcanic`?oy(!0,`#FF9A50`).multiplyScalar(n?1:.55):t===`blossom`&&!n?G(`#F4CA92`).multiplyScalar(1.1):sy(n),x=fp,S=r+d*x,C=(d-1)*p,w=(t,n,r,i,o,s,l,u)=>{a.low?c.push(s===`z`?Y(i,o,.14,b,[t,n,r]):Y(.14,o,i,b,[t,n,r])):sp(c,t,n,r,i,o,b,e.trim,s,l,u)};if(t===`glacier`){for(let t of[-1,1])for(let n of[-1,1])c.push(X([t*(l/2-.5),i-1,n*(u/2-.5)],[t*(l/2-.5),r,n*(u/2-.5)],.22,e.trim,5));c.push(Y(l+.2,.35,u+.2,e.trim,[0,r-.15,0]))}else c.push(Z(Y(l+.4,r-i+1.5,u+.2,o,[0,(r+i-1.5)/2,0]),i-1.5,r,.68,.95)),a.sunk||c.push(Y(l+1.4,.22,u+1.4,W,[0,r+.02,0]));for(let n=0;n<d;n++){let i=r+n*x,o=n===0?_:v,s=n*p,d=u/2+s;if(c.push(Z(Y(l,x,u+s,o,[0,i+x/2,s/2]),i,i+x,.86,1.03)),t===`glacier`&&!g)for(let e=-l/2+1.2;e<l/2;e+=2.4)c.push(op(e,i+x/2,d+.02,.1,3.0999999999999996,U(o,.82),`z`,1));if(t===`blossom`&&n===0&&!g)for(let t=-l/2+.25;t<l/2;t+=.42)c.push(op(t,i+x/2,d+.06,.14,2.8,U(e.trim,1.3),`z`,1));let m=a.low?0:Math.max(2,Math.floor(l/2.7));if(a.low&&(n!==0||!a.shop&&t!==`blossom`))for(let e of[-1,1])c.push(op(e*l*.24,i+x*.52,d+.04,l*.36,1.2,b,`z`,1));for(let e=0;e<m;e++){let r=-l/2+(e+.5)*l/m;n===0&&a.shop&&Math.abs(r)<l*.3||(n!==0||a.shop||e!==Math.floor(m/2))&&t!==`blossom`&&w(r,i+x*.52,d+.04,t===`glacier`?1.6:1.15,t===`glacier`?.8:1.35,`z`,1,t===`alpine`?y:void 0)}if(!g&&!a.sunk){let e=Math.max(1,Math.floor(u/3.2));for(let n=0;n<e;n++){let r=-u/2+(n+.5)*u/e;w(f*(l/2+.04),i+x*.52,r,1.1,1.3,`x`,f,t===`alpine`?y:void 0)}}if(t===`blossom`&&n>0&&!a.low){let t=l*.84,n=i+x*.5;if(c.push(op(0,n,d+.03,t+.3,1.75,e.trim,`z`,1)),c.push(op(0,n,d+.05,t,1.45,b,`z`,1)),!g){for(let r=-t/2+.3;r<t/2-.1;r+=.46)c.push(op(r,n,d+.07,.07,1.45,e.trim,`z`,1));c.push(op(0,n+.22,d+.07,t,.06,e.trim,`z`,1))}}let S=u/2+(n-1)*p,C=Math.min(1.1,(h-.25-(n-1)*p)/.92);n>0&&t===`blossom`&&!a.back&&C>.35?(c.push(Y(l+.5,.24,C+.2,e.roof,[0,i+.08,S+C*.42-.1],[.34,0,0])),g||c.push(Y(l+.4,.12,C*.5,W,[0,i+.28,S+C*.22-.1],[.34,0,0]))):n>0&&c.push(Y(l+.15,.22,u+s+.15,e.trim,[0,i,s/2]));let T=Math.min(1.4,h-.2-s);a.balconies&&n>0&&T>.7&&!a.low&&cp(c,l*.86,i-.05,d,T,t===`blossom`?e.trim:my)}let T=u/2;if(a.shop){let t=l*.56;c.push(Y(t+.3,2.3,.14,e.trim,[0,r+1.45,T+.04])),c.push(Y(t,2,.16,n?oy(!0,`#FFC27A`):G(`#3A3650`),[0,r+1.45,T+.07]));let i=[G(`#3E5A9A`),gy,G(`#2F6E78`),G(`#6A4C86`)],o=i[Math.floor(q()*i.length)],s=oy(!0,`#FFE0A8`).multiplyScalar(.85),u=Math.min(t*.8,4.2);if(a.low)c.push(Y(u,.5,.12,n?s:gy,[0,r+2.85,T+.1])),c.push(Y(u*.62,.1,.14,Q,[0,r+2.85,T+.11]));else{let i=Math.min(1.5,h-.2);for(let e=0;e<6;e++)c.push(Y(t/6+.02,.12,i,e%2?gy:o,[-t/2+(e+.5)*(t/6),r+2.95,T+i/2],[.35,0,0]));c.push(Y(t+.1,.14,i-.2,W,[0,r+3.12,T+i/2],[.35,0,0]));let a=T+i-.12;c.push(ny(u+.16,.56,.08,e.trim,[0,r+2.43,a])),c.push(ny(u,.42,.1,n?s:gy,[0,r+2.43,a+.02])),c.push(Y(u*.62,.09,.12,Q,[0,r+2.43,a+.03])),c.push(X([-l/2+.4,r+3.6,T],[-l/2+.4,r+3.6,T+i-.1],.05,Q,4)),c.push(ny(.1,.8,i*.66,n?o.clone().multiplyScalar(2.1):o,[-l/2+.4,r+3.05,T+i*.62]))}}else c.push(Y(1.3,2.3,.16,e.trim,[0,r+1.15,T+.05])),t===`blossom`&&!g&&c.push(Y(1.7,.9,.06,G(`#2E3A66`),[0,r+2.05,T+.16]));if(a.back||(t===`blossom`||t===`volcanic`?lp(c,l/2-.9,r+2.4,T+.3,.3,n||e.lampAlways,e.lamp):c.push(H(new j(.22,8,6),oy(n,e.lamp),{pos:[.95,r+2.5,T+.25]}))),t===`alpine`){c.push(...uy(rp(l,u+C,0,l*.3,m,e.roof,v),0,S,C/2,0)),g||c.push(Y(.3,1.8,.3,my,[0,S+l*.3-1.1,T+C+Math.min(1.1,m)]));let t=(q()-.5)*l*.4;c.push(Y(1,3,1,o,[t,S+l*.2+.8,-u*.2])),c.push(Y(1.3,.4,1.3,W,[t,S+l*.2+2.4,-u*.2])),s?.push([t,S+l*.2+2.7,-u*.2])}else if(t===`glacier`)c.push(Y(l+.8,.5,u+C+2*Math.min(.4,m),e.roof,[0,S+.25,C/2])),c.push(H(ap(l+1,1.2,u+C+2*Math.min(.5,m)),W,{pos:[0,S+1,C/2],jitter:.12})),c.push(X([l/3,S+.5,-u/4],[l/3,S+3.2,-u/4],.16,Q,6)),s?.push([l/3,S+3.4,-u/4]),g||(c.push(X([-l/3,S+.5,0],[-l/3,S+5.5,0],.05,Q,4)),c.push(X([-l/3-.7,S+4.6,0],[-l/3+.7,S+4.6,0],.04,Q,4)));else if(t===`volcanic`)c.push(...uy(rp(u+C,l,0,l*.22,Math.min(1.2,m),e.roof,v),0,S,C/2,Math.PI/2)),c.push(Y(1.2,3.2,1.2,o,[-l*.25,S+2.4,-u*.15])),s?.push([-l*.25,S+4.2,-u*.15]);else{if(c.push(...uy(rp(u+C,l,0,u*.24,Math.min(1.6,m),e.roof,v,.25),0,S,C/2,Math.PI/2)),m>.55){let t=Math.min(1.6,m+.3);c.push(Y(l+.6,.3,t,e.roof,[0,r+x+.15,T+t*.44],[.32,0,0])),g||c.push(Y(l+.6,.22,t-.2,W,[0,r+x+.42,T+t*.42],[.32,0,0]))}if(!g&&m>=1)for(let t of[-1,1])c.push(X([t*(l/2+.6),S+.3,T+C+m*.7],[t*(l/2+1.4),S+1.1,T+C+m*.9],.16,e.trim))}return c}function mp(e,t,n,r,i,a,o){if(t===`lantern`)return _b(a,r,i,!1);let s=[],c=vy(a,.95),l=sy(n);if(s.push(Z(Y(21,r-i+1.5,15,c,[0,(r+i-1.5)/2,0]),i-1.5,r,.68,.95)),s.push(Y(21.2,.22,15.2,W,[0,r+.02,0])),t===`alpine`){let t=G(`#ECE6EE`);s.push(Z(Y(11,9,14,t,[-2,r+4.5,-.5]),r,r+9,.85,1.02)),s.push(...uy(rp(11,14,0,4.6,.8,e.roof,t),-2,r+9,-.5,0));for(let e=0;e<3;e++)s.push(Y(1.3,3.6,.16,l,[-5+e*3,r+4.8,6.54]));s.push(H(new z(1.6,1.6,.2,14),l,{pos:[-2,r+10.2,6.6],rot:[Math.PI/2,0,0]}));let n=6.2;s.push(Z(Y(5,22,5,t,[n,r+11,4]),r,r+22,.85,1.03)),s.push(Y(5.5,.6,5.5,e.trim,[n,r+22.3,4]));for(let[e,t]of[[0,1],[1,0]])s.push(Y(e?.2:1.6,2.6,t?.2:1.6,Q,[n+e*2.55*o,r+19,4+t*2.55]));s.push(H(new z(1.4,1.4,.2,16),gy,{pos:[n,r+15.5,6.56],rot:[Math.PI/2,0,0]})),s.push(Y(.12,1,.12,Q,[n,r+15.9,6.7])),s.push(Y(.7,.12,.12,Q,[6.5,r+15.5,6.7])),s.push(H(new F(3.6,13,4),G(`#3E3A5C`),{pos:[n,r+29.1,4],rot:[0,Math.PI/4,0]})),s.push(H(new F(2.6,6,4),W,{pos:[n,r+26.1,4],rot:[0,Math.PI/4,0],jitter:.06})),s.push(X([n,r+35.5,4],[n,r+38.5,4],.08,G(`#C9A867`),4)),s.push(X([5.4,r+37.5,4],[7,r+37.5,4],.07,G(`#C9A867`),4))}else if(t===`glacier`){let e=G(`#EEF4FA`);s.push(Z(H(new z(5.2,5.6,7,12),G(`#D8E2EE`),{pos:[-3,r+3.5,-1]}),r,r+7,.85,1.02)),s.push(H(new E(6.4,1),e,{pos:[-3,r+10.5,-1]})),s.push(H(new j(5,12,4,0,Math.PI*2,0,.9),W,{pos:[-3,r+11.2,-1]}));for(let e=0;e<6;e++)sp(s,-3+Math.sin(e-2.5)*5.4,r+3.6,-1+Math.cos(e-2.5)*5.4,1.2,.8,l,Q,`z`,1);s.push(Z(Y(10,4.2,8,G(`#B5523E`),[5.5,r+2.1,2]),r,r+4.2,.85,1.02)),s.push(H(ap(10.8,1.1,8.8),W,{pos:[5.5,r+4.7,2],jitter:.1}));for(let e=0;e<4;e++)sp(s,2+e*2.4,r+2.4,6.05,1.6,.8,l,Q,`z`,1);for(let[e,t]of[[-1,-1],[1,-1],[1,1],[-1,1]])s.push(X([7+e*1.1,r,-4+t*1.1],[7+e*.25,r+30,-4+t*.25],.09,G(`#C8CCD8`),4));for(let e=r+3;e<r+29;e+=3.4)s.push(Y(2*(1.1-(e-r)/30*.85),.1,2*(1.1-(e-r)/30*.85),G(`#C8CCD8`),[7,e,-4]));s.push(H(new j(.5,8,6),oy(!0,`#FF7060`),{pos:[7,r+30.6,-4]})),s.push(H(new z(1.6,1.6,.25,12),G(`#C8CCD8`),{pos:[7,r+22,-3.1],rot:[1.1,0,0]}))}else if(t===`volcanic`){let t=U(a.low,.62);s.push(Z(Y(16,7,11,t,[-1,r+3.5,-1]),r,r+7,.8,1)),s.push(...uy(rp(11,16,0,3.2,1.4,e.roof,t),-1,r+7,-1,Math.PI/2));for(let e=0;e<5;e++)s.push(Y(1.6,2.2,.16,oy(!0,`#FF9A50`),[-7+e*3,r+3.4,4.55]));s.push(Y(2.6,3,.2,G(`#241E26`),[-1,r+1.5,4.56])),s.push(Y(3.2,1.1,.08,G(`#2E3A66`),[-1,r+2.6,4.7])),s.push(Z(H(new z(1.3,1.8,24,8),U(a.low,.5),{pos:[7.2,r+12,-3]}),r,r+24,.7,1)),s.push(H(new z(1.5,1.5,.6,8),Q,{pos:[7.2,r+24,-3]})),s.push(H(new z(4.2,4.2,.3,14),G(`#4E9AA0`),{pos:[3.5,r+.1,5.2],scale:[1,1,.55]}));for(let e=0;e<10;e++){let t=e/10*6.28;s.push(iy(U(a.low,.55+q()*.15),[3.5+Math.cos(t)*4.4,r+.3,5.2+Math.sin(t)*2.5],[.9,.6,.8],.3))}}else{let t=G(`#93405A`);s.push(Z(Y(16,1.6,12,c,[0,r+.8,-1]),r,r+1.6,.8,1));for(let e=0;e<6;e++)s.push(H(new z(.42,.45,6,8),t,{pos:[-6.5+e*2.6,r+4.6,4.2]}));s.push(Y(14,6,9,G(`#EDE4D8`),[0,r+4.6,-1.5]));for(let e=0;e<4;e++)s.push(Y(1.8,2.6,.16,n?oy(!0,`#FFC27A`):G(`#3A2A36`),[-4.8+e*3.2,r+4.4,3.04]));s.push(Y(16.4,.6,10.4,t,[0,r+7.9,-1])),s.push(...uy(ky(19,0,e.roof,t),0,r+8.3,-1,0).map(e=>e.scale(1,1,.78))),s.push(Y(8,3,6,G(`#EDE4D8`),[0,r+11.5,-1])),s.push(...uy(ky(11,0,e.roof,t),0,r+13.2,-1,0)),s.push(X([0,r+15.5,-1],[0,r+19,-1],.2,G(`#5E5468`),6));for(let e=0;e<4;e++)s.push(H(new A(.5-e*.05,.12,4,10),G(`#5E5468`),{pos:[0,r+16.2+e*.6,-1],rot:[Math.PI/2,0,0]}));for(let t of[-4,4])lp(s,t,r+7.1,5.2,.65,!0,e.lamp)}return s}function hp(e,t,n,r,i){if(t===`lantern`)return vb(r,i);let a=[],o=oy(n||e.lampAlways,e.lamp);return t===`blossom`?(a.push(Y(.9,.5,.9,i,[0,r+.25,0])),a.push(Y(.45,1.4,.45,i,[0,r+1.2,0])),a.push(Y(1,.25,1,i,[0,r+2,0])),a.push(H(new z(.34,.34,.66,6,1,!0),o,{pos:[0,r+2.45,0]})),a.push(H(new F(.95,.6,4),i,{pos:[0,r+3.1,0],rot:[0,Math.PI/4,0]})),a.push(H(new F(.8,.4,4),W,{pos:[0,r+3.3,0],rot:[0,Math.PI/4,0]})),a):t===`volcanic`?(a.push(H(new z(.45,.6,3.2,6),U(i,.7),{pos:[0,r+1.6,0]})),a.push(H(new z(.75,.45,.6,7),Q,{pos:[0,r+3.5,0]})),a.push(H(new F(.55,1.4,6),oy(!0,`#FFA040`),{pos:[0,r+4.4,0],jitter:.2})),a):(a.push(X([0,r-.3,0],[0,r+4.6,0],.09,Q,6)),a.push(X([0,r+4.4,0],[0,r+4.6,.8],.05,Q,4)),a.push(H(new j(.3,5,3),o,{pos:[0,r+4.05,.8],scale:[1,1.3,1]})),a.push(H(new F(.42,.4,4),Q,{pos:[0,r+4.6,.8],rot:[0,Math.PI/4,0]})),a.push(ay([0,r,0],[.45,.2,.45])),a)}function gp(e,t,n,r){let i=[],a=hy;i.push(Y(3.2,1,1.4,a,[0,n+.5,0]));for(let e of[-1,1])for(let t of[-1,1])i.push(X([e*1.55,n,t*.65],[e*1.55,n+2.6,t*.65],.06,my,4));let o=r[Math.floor(q()*r.length)];for(let e=0;e<5;e++)i.push(Y(.68,.1,2,e%2?gy:o,[-1.36+e*.68,n+2.75,.15],[.22,0,0]));i.push(Y(3.4,.16,1.8,W,[0,n+2.92,.1],[.22,0,0]));for(let e=0;e<6;e++){let t=[G(`#C9A867`),G(`#8A5E44`),G(`#9CC0EE`),gy,G(`#6A4C86`),G(`#47704A`)][Math.floor(q()*6)];i.push(Y(.32,.26+q()*.2,.32,t,[-1.2+e*.48,n+1.15,.2+(q()-.5)*.4]))}return i.push(H(new j(.18,6,5),oy(t||e.lampAlways,e.lamp),{pos:[0,n+2.35,.6]})),i}function _p(e,t){let n=[];n.push(gl(new E(.62,1),W,{pos:[0,e+.5,0]})),n.push(gl(new E(.46,1),W,{pos:[0,e+1.25,0]})),n.push(gl(new E(.33,1),W,{pos:[0,e+1.82,0]})),n.push(H(new z(.32,.36,.14,8),t,{pos:[0,e+1.56,0]})),n.push(H(new F(.07,.36,5),G(`#D9823F`),{pos:[0,e+1.82,.42],rot:[Math.PI/2,0,0]}));for(let t of[-1,1])n.push(H(new E(.045,0),Q,{pos:[t*.12,e+1.92,.3]}));for(let t of[-1,1])n.push(X([t*.4,e+1.3,0],[t*1,e+1.7,.1],.03,my,3));return n.push(H(new z(.2,.24,.32,8),Q,{pos:[0,e+2.2,0]})),n}function vp(e,t){let n=[];for(let t of[-1,1])n.push(X([t*.32,e,.35],[t*.32,e+1.5,.05],.035,Q,4));for(let r=0;r<4;r++)n.push(Y(.75,.06,.2,t,[0,e+.3+r*.32,.3-r*.06],[-.2,0,0]));return n}function yp(e){let t=[];for(let n=0;n<3;n++)for(let r=0;r<4-n;r++)t.push(H(new z(.17,.17,1.1,6),r%2?py:hy,{pos:[-.55+r*.36+n*.18,e+.18+n*.31,0],rot:[Math.PI/2,0,0]}));return t.push(Y(1.5,.14,1.2,W,[0,e+1,0])),t}function bp(e){let t=[],n=G(`#4A3A46`);t.push(X([0,e-.3,0],[.4,e+2.6,.2],.28,n,5)),t.push(X([.4,e+2.6,.2],[1.6,e+3.6,.6],.18,n,5)),t.push(X([.4,e+2.6,.2],[-1,e+3.8,-.3],.18,n,5));let r=[[.3,e+4.35,.2,1.45,1.02]];for(let t=0;t<5;t++){let n=t/5*6.28+q();r.push([.3+Math.cos(n)*1.5,e+3.9+q()*.8,.2+Math.sin(n)*1.3,1.05+.2*q(),[.9,1.06,.95][t%3]])}return t.push(fu(G(`#EBC2D4`),r,e+2.9,e+5.6)),t.push(gl(new E(1,1),W,{pos:[.3,e+5.45,.2],scale:[1.4,.3,1.25]})),t}function xp(e,t){let n=[];n.push(H(new z(2.2,2.2,.3,12),G(`#4E9AA0`),{pos:[0,e+.12,0],scale:[1,1,.6]}));for(let r=0;r<8;r++){let i=r/8*6.28;n.push(iy(U(t.low,.55+q()*.15),[Math.cos(i)*2.3,e+.25,Math.sin(i)*1.4],[.6,.45,.55],.3))}return n}function Sp(e,t){let n=[];n.push(Z(Y(2.6,2.3,2.2,t,[0,e+1.35,0]),e,e+2.5,.85,1.02)),n.push(Y(3,.25,2.6,G(`#56607A`),[0,e+2.6,0],[.12,0,0])),n.push(Y(3,.35,2.5,W,[0,e+2.85,0],[.12,0,0]));for(let t of[-1,1])n.push(Y(.12,.15,2.6,Q,[t*1.1,e+.12,0]));return n.push(Y(.8,1.6,.12,Q,[.6,e+1,1.12])),n.push(X([-.8,e+2.6,-.4],[-.8,e+4,-.4],.1,Q,6)),n.push(H(new z(.45,.45,.04,10),G(`#2A3A5A`),{pos:[1.9,e+.03,.8]})),n}var Cp=.25,wp=200;function Tp(e){return Math.min(3.4,1.75+(e-2)*.65)}function Ep(e,t){return e.limit(t)+Cp}function Dp(e,t){let n=e.limit(t);return n+Cp+Tp(n)}function Op(e,t,n){return t.sunk?Math.max(e.gy(-t.w/2,t.d/2),e.gy(0,t.d/2),e.gy(t.w/2,t.d/2))+.2:n+.4}function kp(e,t,n,r){let i=[],a=[r[0],gy,r[2],gy];for(let r of[-1,1]){let o=null,s=Math.round(q()*8);for(let c=t;c<=n;c+=3.2,s++){let t=e.at(c,r,Ep(e,c)),n=[t.x,t.y,t.z];if(i.push(Y(.14,1.32,.14,Q,[t.x,t.y+.55,t.z])),o){let e=a[s%a.length],t=.18,c=1.08,l=[o[0],o[1]+t,o[2]],u=[n[0],n[1]+t,n[2]],d=[o[0],o[1]+c,o[2]],f=[n[0],n[1]+c,n[2]];i.push(r>0?cy(u,l,d,f,e):cy(l,u,f,d,e)),i.push(X([o[0],o[1]+1.2,o[2]],[n[0],n[1]+1.2,n[2]],.05,Q,3))}o=n}}return i}function Ap(e,t){let n=e.rail;if(!n)throw Error(`streetPiece: no rail`);let{p:r,biome:i,night:a}=e,o=!!e.low,s=dp(i,r),c=i===`volcanic`?U(r.low,.55):vy(r,.85),l=yy(r);J(e.seed+201);let u=[],d=[],f=e.side;for(let[e,r]of t.runs){let a=(r-e)/2,s=(e+r)/2,c=n.limit(s)<6,l=s+(q()-.5)*a*.5,p=Math.max(1,(r-e)/wp),m=s+(q()-.5)*a*.6;for(let a of t.houses?[-1,1]:[]){let s=e+1+q()*4,h=0,g=!t.mark||c,_=!t.hotel;for(;s<r-4;){let e=n.limit(s+5)<6,t=q()<.42?`shop`:`house`,c=e?7.5+q()*4:9+q()*4.5,v=e?7+q()*1.5:8.5+q()*2.5,y=i===`glacier`?(e?2:1)+ +(q()<.5):(e&&i!==`blossom`?3:2)+ +(q()<.42),b=0;if(a===f&&!g&&s+10>l?(t=`landmark`,c=21,v=15,b=.8,g=!0):a!==f&&!_&&s+10>m&&(t=`hotel`,c=17+q()*4,v=e?8.5:11,y=i===`glacier`?3:i===`blossom`?3+ +(q()<.5):e?5+ +(q()<.4):4+ +(q()<.5),b=.3,_=!0),s+c>r-1)break;let x=e=>n.at(e,0,0).hw,S=Math.max(Math.abs(x(s)-x(s+c/2)),Math.abs(x(s+c)-x(s+c/2))),C=Math.max(n.limit(s),n.limit(s+c/2),n.limit(s+c))+S,w=Math.max(Dp(n,s),Dp(n,s+c/2),Dp(n,s+c))+S,T=e&&t!==`hotel`&&t!==`landmark`&&h>0&&q()<.24;T&&(t=`house`);let E=T?C+Cp+.65:w+(e?q()*.3:b+q()*1.2),D=E-C-Cp-.1,O=e&&!T&&t!==`hotel`&&t!==`landmark`&&q()<.55,k=T?.2:O?.6:Math.min(1.3,D-.55),A=O?Math.min(.5,Math.max(0,D-.7-k)/Math.max(1,y-1)):0,ee=t===`hotel`||i===`alpine`&&!T&&!O&&q()<.6;u.push({s:a,dz:s+c/2,w:c,d:v,e:E,kind:t,storeys:y,jet:A,eave:k,room:D,balconies:ee,back:!1,sunk:e&&t!==`landmark`}),h++;let te=e?.3+q()*.9:1.6+q()*2.2;if(h%3==0&&s+c+8<r-6&&!o){te=e?4+q()*2:7+q()*2;let t=s+c+te/2,r=i===`blossom`?`tree`:i===`volcanic`?`pool`:i===`glacier`?`shanty`:q()<.5?`stall`:`wood`;d.push({s:a,dz:t,e:Dp(n,t)+(r===`shanty`?2.8:2.2),kind:r})}s+=(c+te)*p}if(c&&!o){let n=e+6+q()*8,o=0,s=!t.mark||a!==f;for(;n<r-6;){let e=9+q()*4.5,t=8+q()*2.5,c=`house`,d=13.2+q()*1.4;if(!s&&n+10>l&&(c=`landmark`,e=21,t=15,d=14.4,s=!0),n+e>r-2)break;u.push({s:a,dz:n+e/2,w:e,d:t,e:d,kind:c,storeys:i===`glacier`?1+ +(q()<.6):2+ +(q()<.5),jet:0,eave:1.3,room:9,balconies:!1,back:!0,sunk:!1}),o++,n+=(e+2.5+q()*4+(o%3==0?5:0)+(i===`lantern`?10:0))*p}}else c&&a===f&&t.mark&&u.push({s:a,dz:l,w:21,d:15,e:14.4,kind:`landmark`,storeys:1,jet:0,eave:1.3,room:9,balconies:!1,back:!0,sunk:!1})}for(let i of[-1,1])if(t.houses){for(let t=e+6+(i>0?7:0);t<r-4;t+=(15+q()*4)*p)d.push({s:i,dz:t,e:Ep(n,t)+1.15,kind:`lamp`});if(!c)for(let t=e+12+q()*10;t<r-8;t+=(18+q()*14)*p){let e=q();d.push({s:i,dz:t,e:Dp(n,t)-.6,kind:e<.45?`stall`:e<.75?`snowman`:`sled`})}}}let p=[];t.runs.forEach(([e,n],r)=>{let i=p.length,a=t.houses?o?24:14:34;for(let t=e+6+q()*4;t<n-4;t+=a+q()*6)p.push({dz:t,banner:!1,across:!1,yA:0,run:r});p.length-i>4&&(p[i+1].banner=!0,p[p.length-2].banner=!0)});let m=e=>Dp(n,e)-.45+(t.standBack??0);for(let e of p){let t=n.at(e.dz,-1,m(e.dz)),r=n.at(e.dz,1,m(e.dz)),i=(e.banner?2.6:1.3)+1.2,a=n.air(e.dz-4,e.dz+4)+$f+i,o=Math.max(t.y,r.y);e.across=a<o+28,e.yA=e.across?Math.max(o+11,a):o+11;for(let t of[-1,1])d.push({s:t,dz:e.dz,e:m(e.dz),kind:`pole`})}let h=p,g=[],_=u.filter(e=>!e.back),v=(e,t,n)=>d.some(r=>r.s===e&&Math.abs(r.dz-t)<(r.kind===`stall`?2.4:.9)&&Math.abs(r.e-n)<(r.kind===`stall`?1.4:.8))||_.some(r=>r.s===e&&Math.abs(r.dz-t)<r.w/2+.4&&n>r.e-.45);for(let[e,r]of t.runs){let i=Math.max(1,(r-e)/wp);for(let a of[-1,1]){let o=Math.min(3,Math.floor(Tp(n.limit((e+r)/2))/.58));for(let s=0;s<o;s++)for(let o=e+1+s*.6;o<r-1;o+=1.25*i){if(q()<.12+s*.06)continue;let e=o+(q()-.5)*.5,r=Ep(n,e)+.5+s*.6+(q()-.5)*.14;if(v(a,e,r)||t.stands?.some(([t,n])=>e>t&&e<n))continue;let i=n.at(e,a,r);g.push({x:i.x,y:i.y-.03,z:i.z,yaw:i.yaw+a*.6+(q()-.5)*.6,flag:q()<.2})}}}for(let t of _){if(t.kind!==`hotel`||o)continue;let r=n.at(t.dz,t.s,t.e+t.d/2),i=new dy(e,r.x,r.z,r.yaw),a=Op(i,t,i.range(t.w/2+.6,t.d/2+.6)[1]);for(let e=1;e<t.storeys;e++)for(let n=-t.w*.38;n<t.w*.4;n+=1.7+q()*1.2){if(q()<.3)continue;let r=i.spot(n,a+e*fp+.2,t.d/2+.7,(q()-.5)*.7);g.push({...r,flag:q()<.3})}}let y=[];for(let e of d){if(e.kind!==`lamp`)continue;let t=n.at(e.dz,e.s,e.e-2.2);y.push({x:t.x,z:t.z,r:3.9})}for(let e of u){if(e.back||e.kind!==`shop`&&e.kind!==`hotel`)continue;let t=n.at(e.dz,e.s,e.e-1.8);y.push({x:t.x,z:t.z,r:2.8})}let b=[];for(let t of d){if(t.kind!==`pool`)continue;let r=n.at(t.dz,t.s,t.e);b.push([r.x,e.gy(r.x,r.z)+.5,r.z])}if(i===`volcanic`)for(let t of u){if(t.kind!==`landmark`)continue;let r=n.at(t.dz,t.s,t.e+t.d/2),i=new dy(e,r.x,r.z,r.yaw),a=i.range(t.w/2+.6,t.d/2+.6)[1]+.4;for(let[e,t,n]of[[7.2,24.8,-3],[3.5,.6,5.2],[1.6,.6,5.6],[5.4,.6,4.9]]){let r=i.spot(e,a+t,n,0);b.push([r.x,r.y,r.z])}}let x=[],S=[];o&&x.push(()=>Tf(g,i,r));let C=o?4:2;for(let t=0;t<u.length;t+=C)x.push(()=>{J(e.seed+211+t);let d=[];for(let f of u.slice(t,t+C)){let t=n.at(f.dz,f.s,f.e+f.d/2),u=new dy(e,t.x,t.z,t.yaw),[p,m]=u.range(f.w/2+.6,f.d/2+.6),h=Op(u,f,m);if(f.kind===`landmark`)d.push(...u.out(mp(s,i,a,h,p,r,f.s)));else{let e=[];if(d.push(...u.out(pp(s,i,a,h,p,{w:f.w,d:f.d,storeys:f.storeys,shop:f.kind===`shop`,balconies:f.balconies,s:f.s,jet:f.jet,eave:f.eave,room:f.room,back:f.back,low:o,sunk:f.sunk},c,e))),q()<.55)for(let[t,n,r]of e){let e=u.spot(t,n,r,0);S.push([e.x,e.y,e.z])}!o&&!f.back&&f.room>1&&q()<.3&&d.push(...u.out(uy(q()<.5?vp(h,l[Math.floor(q()*l.length)]):yp(h),(q()-.5)*f.w*.7,0,f.d/2+.3,0)))}}return d});t.runs.forEach(([t,r],i)=>{x.push(()=>(J(e.seed+261+i),kp(n,t,r,l)))});for(let t=0;t<d.length;t+=10)x.push(()=>{J(e.seed+271+t);let u=[];for(let f of d.slice(t,t+10)){let t=n.at(f.dz,f.s,f.e),d=new dy(e,t.x,t.z,t.yaw),p=d.gy(0,0);switch(f.kind){case`lamp`:u.push(...d.out(hp(s,i,a,p,c)));break;case`stall`:u.push(...d.out(gp(s,a,p,l)));break;case`snowman`:u.push(...d.out(_p(p,l[Math.floor(q()*l.length)])));break;case`sled`:u.push(...d.out(vp(p,l[Math.floor(q()*l.length)])));break;case`wood`:u.push(...d.out(yp(p)));break;case`tree`:u.push(...d.out(bp(p)));break;case`shanty`:u.push(...d.out(Sp(p,s.lower[Math.floor(q()*s.lower.length)])));break;case`pool`:u.push(...d.out(xp(p,r)));break;case`pole`:{let e=h.find(e=>e.dz===f.dz),n=e?e.yA+.6:p+9,r=i===`blossom`?G(`#6E2C48`):i===`lantern`?G(`#2A2140`):my;u.push(Z(X([t.x,p-.5,t.z],[t.x,n,t.z],.17,r,6),p,n,.8,1.05));for(let e=p+3,r=0;e<n-1&&!o;e+=3.2,r++)u.push(H(new z(.2,.2,.7,4,1,!0),r%2?gy:l[0],{pos:[t.x,e,t.z]}));u.push(ip([t.x,p,t.z],[.45,.2,.45])),u.push(H(new j(.28,4,3),G(`#C9A867`),{pos:[t.x,n+.2,t.z]}));let a=new F(.5,3.2,3);a.rotateZ(f.s*Math.PI/2),a.scale(1,1,.12),u.push(H(a,l[(Math.round(f.dz)&1)*2],{pos:[t.x+f.s*1.6,n-.6,t.z]}));break}}}return u});if(x.push(()=>{J(e.seed+281);let r=[],c=i===`blossom`||i===`volcanic`||i===`lantern`;for(let e of h){if(!e.across)continue;let t=n.at(e.dz,-1,m(e.dz)),i=n.at(e.dz,1,m(e.dz)),o=[t.x,e.yA,t.z],u=[i.x,e.yA,i.z];if(e.banner){r.push(X(o,u,.05,Q,3));let n=(t.x+i.x)/2,a=(t.z+i.z)/2,s=Math.atan2(-(i.z-t.z),i.x-t.x),c=Math.min(14,Math.hypot(i.x-t.x,i.z-t.z)*.45),d=[];d.push(Y(c,2.4,.08,gy,[0,-1.25,0])),d.push(Y(c,.36,.1,l[0],[0,-.35,0])),d.push(Y(c,.36,.1,l[2],[0,-2.15,0]));let f=new z(.8,.8,.14,14);f.rotateX(Math.PI/2),d.push(H(f,Q,{pos:[0,-1.25,.06]})),d.push(H(new F(.55,.7,3).scale(1,1,.1),gy,{pos:[0,-1.2,.14]}));for(let e of[-1,1])d.push(X([e*c*.5,0,0],[e*c*.5,-.05,0],.04,Q,3));for(let e of d)xy(e,(e,t)=>.2+.4*Math.min(1,-t/2.5));r.push(...uy(d,n,e.yA-.02,a,s))}else c?r.push(...up(o,u,1,a||s.lampAlways,s.lamp)):r.push(...Cy(o,u,1,l,.95))}if(!o&&t.houses)for(let e of[-1,1])for(let t=(e+1)/2;t+1<h.length;t+=2){if(h[t].run!==h[t+1].run)continue;let i=n.at(h[t].dz,e,m(h[t].dz)),o=n.at(h[t+1].dz,e,m(h[t+1].dz)),u=i.y+6.6,d=o.y+6.6;c?r.push(...up([i.x,u,i.z],[o.x,d,o.z],1.2,a||s.lampAlways,s.lamp)):r.push(...Cy([i.x,u,i.z],[o.x,d,o.z],1.4,l,.8))}return r}),t.gates){let[o,c]=[t.runs[0][0],t.runs[t.runs.length-1][1]];for(let t of[-1,1])x.push(()=>{J(e.seed+291+t);let u=t<0?o+2:c-2,d=n.air(u-5,u+5)+$f,f=n.at(u,0,0),p=new dy(e,f.x,f.z,f.yaw),m=f.hw+Ep(n,u)+1.4,h=p.gy(-m,0),g=p.gy(m,0),_=Math.max(d,Math.max(h,g)+7,n.floor(u)+16);if(_-Math.max(h,g)>26)return[];let v=[];if(i===`lantern`){let t=[];for(let n of[-1,1]){let i=n<0?h:g;t.push(eb(v,r,n*(m+1.2),i,0,{w:3,stem:Math.max(3.5,_-i-3),n:2,storey:2.6,fine:!e.low,foot:i-1}))}let n=_+2.2,i=1.2;for(let e=0;e<=9;e++){let t=e/9,r=-(m+1.2)+2*(m+1.2)*t,a=n-i*4*t*(1-t);if(e<9){let t=(e+1)/9;v.push(X([r,a,0],[-(m+1.2)+2*(m+1.2)*t,n-i*4*t*(1-t),0],.04,G(`#2A2140`),3))}e>0&&e<9&&v.push(Y(.55,.75,.55,Uy(1.05),[r,a-.6,0]))}return p.out(v)}let y=i===`blossom`,b=y?G(`#93405A`):i===`volcanic`?U(r.low,.55):i===`glacier`?G(`#6A7088`):py;for(let e of[-1,1]){let t=e<0?h:g;y?v.push(Z(H(new z(.75,.9,_+3-t+1.5,10),b,{pos:[e*m,(_+3+t-1.5)/2,0]}),t,_+3,.75,1.05)):v.push(Z(Y(1.2,_+3-t+1.5,1.2,b,[e*m,(_+3+t-1.5)/2,0]),t,_+3,.75,1.05)),v.push(ip([e*(m+.3),t,0],[.9,.4,.9])),lp(v,e*m,_-2,1,.5,a||s.lampAlways,s.lamp)}let x=2*m+3;if(y){v.push(Y(x-1,1,.8,b,[0,_+.5,0]));for(let e=0;e<10;e++){let t=-x/2-1+(x+2)*e/10,n=-x/2-1+(x+2)*(e+1)/10,r=e=>1.4*(Math.abs(e)/(x/2+1))**2.6;v.push(X([t,_+3.2+r(t),0],[n,_+3.2+r(n),0],.7,G(`#24202E`),4)),v.push(X([t,_+3.85+r(t),0],[n,_+3.85+r(n),0],.35,W,4))}v.push(Y(2.2,2,.3,G(`#24202E`),[0,_+2,.3])),v.push(Y(1.7,1.5,.32,G(`#C9A867`),[0,_+2,.32]))}else{v.push(Z(Y(x,.8,.9,b,[0,_+.4,0]),_,_+.8,.85,1.05)),v.push(Y(x,.6,.9,b,[0,_+3.1,0])),v.push(Y(x+.3,.35,1.1,W,[0,_+3.55,0]));let e=Math.min(x*.45,13);v.push(Y(e,2,.25,gy,[0,_+1.75,.5])),v.push(Y(e,.32,.27,l[0],[0,_+2.45,.52])),v.push(Y(e,.32,.27,l[2],[0,_+1.05,.52]));let t=new z(.75,.75,.2,14);t.rotateX(Math.PI/2),v.push(H(t,Q,{pos:[0,_+1.75,.64]})),v.push(H(new F(.5,.65,3).scale(1,1,.1),gy,{pos:[0,_+1.8,.75]})),v.push(...Cy([-m,_+3,.5],[m,_+3,.5],.4,l,.7))}return p.out(v)})}return{steps:x,spots:g,ice:!1,glows:y,steam:b,chimneys:S}}function jp(e){let t=e.rail;if(!t)throw Error(`villagePiece: no rail`);return Ap(e,{runs:[[-t.len,t.len]],houses:!0,hotel:!0,mark:!0,gates:!0})}function Mp(e,t,n,r=-t.len,i=t.len){let a=[],o=Math.max(1,Math.round((i-r)/n)),s=(i-r)/o;for(let n=0;n<o;n++){let i=r+(n+.5)*s,o=t.at(i,0,0),c=Math.cos(o.yaw),l=Math.sin(o.yaw),u=0,d=o.hw,f=t.limit(i);for(let e of[-s/2-.5,s/2+.5]){let n=t.at(i+e,0,0);u=Math.max(u,Math.abs((n.x-o.x)*c-(n.z-o.z)*l)),d=Math.max(d,n.hw),f=Math.max(f,t.limit(i+e))}let p=e.clear>0?Math.max(t.floor(i)+e.clear,t.air(i-s-4,i+s+4)+$f+.7):t.floor(i)+ep,m=(t.floor(i-s/2)-t.floor(i+s/2))/s;a.push({f:new dy(e,o.x,o.z,o.yaw),dz:i,X:d+u+f+.45,R:p,pitch:-Math.atan(m),hw:d})}for(let e=0;e<2;e++){let n=e?a.slice().reverse():a;for(let e=1;e<n.length;e++){let r=n[e-1].R-t.floor(n[e-1].dz);n[e].R=Math.max(n[e].R,t.floor(n[e].dz)+r-tp)}}return a}function Np(e,t){for(let n of t)n.rotateX(e.pitch),n.translate(0,e.R,0);return t}function Pp(e,t){let n=e.p.sunDir,r=n.x*Math.cos(t)-n.z*Math.sin(t);return Math.abs(r)>.12?Math.sign(r):e.side}function Fp(e){let t=e.rail;if(!t)throw Error(`galleryPiece: no rail`);let{p:n,biome:r,night:i}=e,a=Mp(e,t,6),o=Pp(e,a[Math.floor(a.length/2)].f.yaw),s=r===`blossom`,c=s?G(`#4A3A40`):r===`volcanic`?U(n.low,.6):r===`glacier`?G(`#9AA4BC`):G(`#B4AEB4`).lerp(n.low,.18),l=U(c,.72),u=oy(!0,`#FFC27A`),d=yy(n),f=[],p=.6,m=e.clear>0;for(let t=0;t<a.length;t+=4)f.push(()=>{J(e.seed+301+t);let n=[];for(let e of a.slice(t,t+4)){let t=o*(e.X+p+.15),r=-o*(e.X+.75),i=e.X*2+2*p+3.4,a=o*.8,d=[];if(m?d.push(Z(Y(i,.9,s?.6:.85,l,[a,.45,0]),0,.9,.8,1)):d.push(Y(1.1,.7,6.06,l,[t,.5,0]),Y(1.1,.7,6.06,l,[r,.5,0])),m){if(d.push(Y(i,s?.45:.7,6.06,c,[a,.9+(s?.22:.35),0])),s)for(let e=-2;e<=2;e++)d.push(Y(i,.12,.25,l,[a,1.42,e*1.2]));d.push(H(ap(i+.6,1.3,6.2),W,{pos:[a-o*.3,2.1,0],jitter:.16})),d.push(gl(new z(.8,.8,6.1,8),W,{pos:[a+o*(i/2+.1),1.8,0],rot:[Math.PI/2,0,0],scale:[1.2,1,.9]}));for(let t of[-.42,.42])d.push(Y(2.2,.28,.12,u,[t*e.hw,.5,(s?.3:.425)+.05]))}n.push(...e.f.out(Np(e,d)));let f=e.R+.9,h=e.f.gy(t,0),g=[];s?g.push(Z(X([t,h-1,0],[t,f,0],p,c,4),h,f,.7,1)):g.push(Z(Y(2*p,f-h+1,2*p,c,[t,(f+h-1)/2,0]),h,f,.7,1)),g.push(X([t,f-2.4,0],[t+o*1.6,f-.3,0],.22,l)),g.push(ip([t+o*.25,h,0],[.6,.35,.8]));let _=e.f.gy(r,0);g.push(Z(Y(1.5,f-_+1.5,6.05,c,[r,(f+_-1.5)/2,0]),_,f,.62,.95)),g.push(Y(1.2,(f-_)*.8,1.2,l,[r-o*1.3,_+(f-_)*.4,0])),Math.round(e.dz/6)%2==0&&g.push(Y(.12,.6,1.6,u,[r+o*.78,f-2.6,0])),g.push(ip([r-o*1.6,_+.2,0],[1.4,.9,6*.55])),n.push(...e.f.out(g))}return n});for(let t of[0,a.length-1])f.push(()=>{J(e.seed+351+t);let n=a[t],r=t===0?1:-1,s=r*3.5,u=n.X*2+2*p+4.2,f=[];if(m){let e=[];e.push(Z(Y(u,3.6,1.2,c,[o*.8,1.8,s]),0,3.6,.8,1.02));let t=Math.round(u/1.6);for(let n=0;n<t;n++)e.push(Y(.8,.9,.08,n%2?Q:gy,[o*.8-u/2+(n+.5)*(u/t),.85,s+r*.62],[0,0,.5]));e.push(Y(u*.3,1.2,.1,d[0],[o*.8,2.5,s+r*.62])),e.push(H(ap(u+.5,1.6,2.4),W,{pos:[o*.8,4.1,s],jitter:.2})),f.push(...n.f.out(Np(n,e)))}for(let e of[-1,1]){let t=e*(n.X+1.1),a=n.f.gy(t,s);f.push(...n.f.out([Z(Y(2.2,n.R+3.6-a+1.5,1.6,l,[t,(n.R+3.6+a-1.5)/2,s]),a,n.R+3.6,.65,.95)])),f.push(...n.f.out([H(new j(.35,8,6),oy(i,`#FFC27A`),{pos:[t,n.R-1.2,s+r*.95]})]))}return f});return{steps:f,spots:[],ice:!1}}function Ip(e,t,n,r=.28){let i=Math.max(n[0],n[1],n[2])>2.2;return H(Rp(+!!i),e,{pos:t,scale:n,jitter:i?r*.55:r})}var Lp=[];function Rp(e){return(Lp[e]??(Lp[e]=new L().copy(new E(1,e)))).clone()}function zp(e,t,n,r,i,a){let o=e.X;if(i){let n=[];for(let e=-o-3;e<o+3;){let r=2.2+q()*3.4,i=1.2+q()*1.5;n.push(Ip(t[Math.floor(q()*t.length)],[e+r*.7,i*1.3+.12,(q()-.5)*1.4],[r,i,3+q()*1.6],.34)),e+=r*1.3}n.push(ay([0,5,0],[o+4,1.1,3.4])),a.push(...e.f.out(Np(e,n)))}for(let i of[-1,1])if(!(r&&i===n))for(let n=e.f.gy(i*(o+2.4),0)-1;n<e.R+1.5;){let r=1.5+q()*1.5,s=i*(o+.2+r*1.26);a.push(...e.f.out([Ip(t[Math.floor(q()*t.length)],[s,n+r*.7,(q()-.5)*1.6],[r,r*(.8+q()*.5),3+q()*1.2],.24)])),n+=r*1.5}}function Bp(e,t,n){let r=e.X,i=[];for(let e=-r-8;e<r+8;){let n=5+q()*4;i.push(Ip(t[Math.floor(q()*t.length)],[e+n/2,6.6+q()*2,(q()-.5)*3],[n,5+q()*3,6],.3)),e+=n*1.25}i.push(ay([0,13,0],[r+9,2,6])),n.push(...e.f.out(Np(e,i)));for(let i of[-1,1]){let a=i*(r+6.2),o=e.f.gy(a,0);for(let r=o;r<e.R+3;){let o=3.6+q()*2;n.push(...e.f.out([Ip(t[Math.floor(q()*t.length)],[a+i*(o-3.4),r+o*.6,(q()-.5)*2],[o,o,5.4],.28)])),r+=o*1.4}}}var Vp=7.5;function Hp(e,t,n,r,i,a){let o=[],s=e.f.gy(0,0),c=Math.max(t+.3,e.R-.8),l=e.X+.9,u=a?2:4;for(let d of[-1,1]){let f=Math.max(e.f.gy(d*l,0)+3,s+Vp);if(f>=t)continue;let p=[d*(l+1.2),f-5,0],m=[d*(l+.3),t+.4,.2];o.push(X(p,[d*(l+.5),f,-.2],1,n[0],a?3:4)),o.push(X([d*(l+.5),f,-.2],m,.85,n[1%n.length],a?3:4)),p=m;for(let e=1;e<=u;e++){let r=e/u*Math.PI/2,i=[d*(l+.3)*Math.cos(r),t+.4+(c-t-.4)*Math.sin(r),(e%2?.25:-.25)*(1-e/u)];o.push(X(p,i,.7-e/u*.3,n[e%n.length],a?3:4)),p=i}if(!a)for(let e=0;e<4;e++){let t=1.6+q()*2.2;o.push(yl(e%2?i:r,.28+q()*.22,t,[d*(l+.9+.25*e),f-1.2+e*.5,(e-1.5)*.7],[(q()-.5)*.5,0,-d*(.25+q()*.3)]))}}for(let e=0;e<(a?1:3);e++){let n=1.2+q()*1.3;c-n<t||o.push(H(new F(.3+q()*.25,n,5),e===0?i:r,{pos:[(e-1)*.6,c-n/2+.2,(q()-.5)*.8],rot:[Math.PI,q(),0]}))}return o}function Up(e){let t=e.rail;if(!t)throw Error(`iceTunnelPiece: no rail`);let n=Mp(e,t,5),r=Pp(e,n[Math.floor(n.length/2)].f.yaw),i=[new R(`#7FC4E6`),new R(`#A8DDF2`),new R(`#5E9FD0`),new R(`#93D2EE`)],a=[new R(`#3E78C0`),new R(`#2E5EA8`),new R(`#4A8ACC`)],o=new R(`#D8F2FF`),s=new R(`#BFF0FF`).multiplyScalar(1.75),c=!!e.low,l=[];for(let u=0;u<n.length;u+=4)l.push(()=>{J(e.seed+401+u);let l=[];return n.slice(u,u+4).forEach((n,d)=>{let f=e.clear>0;if(zp(n,i,r,(u+d)%3==1,f,l),f){let e=[];for(let t=0;t<2;t++){let r=3+q()*3,i=1.4+q()*1.2;e.push(Ip(a[Math.floor(q()*a.length)],[(t-.5)*n.hw*.9+(q()-.5)*2,i*1.3+.3,(q()-.5)*2],[r,i,2.8],.3))}for(let t=0;t<(c?1:3);t++){let r=2.6+q()*4.4,a=.45+q()*.6+r*.08;e.push(H(new F(a,r,5),t===0?o:i[1],{pos:[(q()-.5)*1.7*n.hw,.4+r/2,(q()-.5)*3],rot:[Math.PI,q(),0]}))}l.push(...n.f.out(Np(n,e))),(u+d)%(c?5:3)==1&&l.push(...n.f.out(Hp(n,t.air(n.dz-4,n.dz+4)+$f,a,o,s,c)))}for(let e of[-1,1]){if(e===r&&(u+d)%3==1)continue;let a=[],f=n.f.gy(e*(n.X+1),0),p=f+5+q()*Math.max(2,Math.min(9,n.R-f-9));a.push(Ip(i[Math.floor(q()*i.length)],[e*(n.X+1.9),p+.3,0],[1.4,.45,2.7],.2));for(let t=0;t<(c?3:6);t++){let r=1.2+q()*2.8,i=.16+q()*.18;a.push(H(new F(i,r,5),o,{pos:[e*(n.X+.55+i+q()*.6),p-r/2+.1,-2.1+t/5*4.2],rot:[Math.PI,0,0]}))}if(l.push(...n.f.out(a)),(u+d+ +(e>0))%2==0){let r=(q()-.5)*2.4,i=Gp(t,n,e,.5,.3,r),a=n.f.gy(e*i,r),o=[];for(let t=0;t<(c?2:3);t++){let n=(t===0?1.5:.7)+q()*.9;o.push(yl(s,t===0?.3:.2,n,[e*(i+.25*t),a-.2,r+(t-1)*.55],[(q()-.5)*.3,0,-e*(.12+.25*t)]))}l.push(...n.f.out(o))}}}),l});if(e.clear>0)for(let t of[n[0],n[n.length-1]])l.push(()=>{J(e.seed+491+t.dz);let n=[];return Bp(t,i,n),n});return{steps:l,spots:[],ice:!0}}function Wp(e){let t=e.rail;if(!t)throw Error(`lavaTunnelPiece: no rail`);let{p:n}=e,r=Mp(e,t,5),i=Pp(e,r[Math.floor(r.length/2)].f.yaw),a=[U(n.low,.5),U(n.low,.62),U(n.low,.42)],o=oy(!0,`#FF7A30`),s=[];for(let t=0;t<r.length;t+=4)s.push(()=>{J(e.seed+451+t);let n=[];return r.slice(t,t+4).forEach((r,s)=>{zp(r,a,i,(t+s)%4==2,e.clear>0,n);let c=[];for(let t=0;t<3&&e.clear>0;t++)c.push(Y(.3,.3,1.6+q()*2,o,[(q()-.5)*2*r.hw,.35,(q()-.5)*2],[0,q()-.5,0]));n.push(...r.f.out(Np(r,c)));for(let e of[-1,1]){let t=e*(r.X+.5),i=r.f.gy(t,0),a=i+1+q()*Math.max(1,r.R-i-6),s=(q()-.5)*3;for(let e=0;e<3;e++){let i=1.2+q()*1.2,c=(e%2?1:-1)*(.5+q()*.5);n.push(...r.f.out([X([t,a,s],[t,a+i,s+c],.13,o,4)])),a+=i,s+=c}}}),n});return s.push(()=>{J(e.seed+499);let t=[];for(let i of[r[0],r[r.length-1]]){e.clear>0&&Bp(i,a,t);for(let e of[-1,1]){let r=e*(i.X+1.4),a=i.f.gy(r,0);t.push(...i.f.out([H(new z(.8,1,3,6),U(n.low,.45),{pos:[r,a+1.5,0]}),H(new z(1.2,.7,.8,8),Q,{pos:[r,a+3.4,0]}),H(new F(1,2.6,7),oy(!0,`#FFA040`),{pos:[r,a+5,0],jitter:.3})]))}}return t}),{steps:s,spots:[],ice:!1}}function Gp(e,t,n,r,i,a=0){let o=e.limit(t.dz)+i,s=t.hw+o+r;for(let i=0;i<24;i++){let i=n*(s-r);if(e.edge(t.f.x+i*t.f.c+a*t.f.s,t.f.z-i*t.f.s+a*t.f.c)>=o)break;s+=.1}return s}function Kp(e){let t=e.rail;if(!t)throw Error(`toriiRowPiece: no rail`);let{night:n}=e,r=Mp(e,t,4.2),i=new R(`#A8324E`),a=new R(`#701C38`),o=new R(`#24202E`),s=.72,c=.95,l=[];for(let u=0;u<r.length;u+=6)l.push(()=>{J(e.seed+501+u);let l=[];return r.slice(u,u+6).forEach((r,d)=>{let f=u+d,p=[Gp(t,r,-1,c,.15),Gp(t,r,1,c,.15)],m=Math.max(p[0],p[1]),h=r.R+3;p.forEach((e,t)=>{let n=(t===0?-1:1)*e,u=r.f.gy(n,0);l.push(...r.f.out([Z(H(new z(s,s*1.08,h-u+1.5,8),f%2?i:a,{pos:[n,(h+u-1.5)/2,0]}),u,h,.62,1.1),H(new z(c*.92,c,1.5,8),o,{pos:[n,u+.25,0]})]))});let g=[],_=2*m+2.4;g.push(Z(Y(_-1.2,.9,.7,i,[0,.45,0]),0,.9,.85,1.05));let v=e.low?4:8;for(let e=0;e<v;e++){let t=-_/2-1+(_+2)*e/v,n=-_/2-1+(_+2)*(e+1)/v,r=e=>1.2*(Math.abs(e)/(_/2+1))**2.6;g.push(X([t,3+r(t),0],[n,3+r(n),0],.55,i,4)),g.push(X([t,3.75+r(t),0],[n,3.75+r(n),0],.6,o,4)),g.push(X([t,4.3+r(t),0],[n,4.3+r(n),0],.3,W,4))}if(g.push(Y(.6,2,.5,a,[0,1.95,0])),f%3==0)for(let e of[-.45,0,.45])lp(g,e*r.hw,1.75,.6,.42,!0,`#FFB45E`);for(let e of g)e.translate(0,r.R,0);if(e.clear>0&&l.push(...r.f.out(g)),f%2==1)for(let i of[-1,1]){let a=i*Gp(t,r,i,.75,.35,2.1),o=r.f.gy(a,2.1);l.push(...r.f.out(uy(hp(dp(`blossom`,e.p),`blossom`,n,o,vy(e.p,.85)),a,0,2.1,0)))}}),l});return{steps:l,spots:[],ice:!1}}var K=e=>new R(e);function qp(e,t,n,r,i){return Uf(e,t,n+.06,r,i)}function Jp(e,t,n,r=3.4){let i=new F(.55,r,3);return i.rotateZ(t*Math.PI/2),i.scale(1,1,.12),H(i,n,{pos:[e[0]+t*r/2,e[1],e[2]]})}function Yp(e,t){let{p:n}=t;switch(e){case`glacier`:return{post:K(`#BFEAFF`),rail:K(`#E4F6FF`),beam:K(`#7FC4E6`),dark:K(`#5E9FD0`),arch:!0,rise:14,ice:!0};case`volcanic`:return{post:K(`#3E3440`),rail:K(`#4A3E4A`),beam:K(`#3A3040`),dark:U(n.low,.42),arch:!1,rise:7,ice:!1};case`blossom`:return{post:K(`#93405A`),rail:K(`#6A2A40`),beam:K(`#93405A`),dark:K(`#3A2A36`),arch:!0,rise:11,ice:!1};case`oldrun`:case`gullhaven`:case`gablefall`:case`alpine`:return{post:my,rail:hy,beam:py,dark:my,arch:!1,rise:4,ice:!1};case`lantern`:return{post:vy(n,.8),rail:K(`#4A3A60`),beam:vy(n,.95),dark:K(`#2A2140`),arch:!0,rise:12,ice:!1}}}var Xp=new R(`#78B4E6`),Zp=new R(`#A6D4F4`);function Qp(e){let t=e.rail;if(!t)throw Error(`viaductPiece: no rail`);let{biome:n}=e,r=Yp(n,e),i=t.len,a=yy(e.p),o=[],s=e=>t.at(e,0,0).y,c=e=>Math.max(t.limit(e-1.3),t.limit(e),t.limit(e+1.3))+.14;for(let n of[-1,1])o.push(()=>{J(e.seed+601+n);let a=[],o=null,s=[],l=[];for(let e=-i-34;e<=i+34;e+=2.4){let u=c(e);if(u>5){o=null;continue}let d=t.at(e,n,u),f=[d.x,d.y,d.z];if(r.ice){let r=t.at(e,n,u+.62);a.push(H(new E(1,1),q()<.6?Xp:Zp,{pos:[r.x,d.y+.55,r.z],scale:[.42,.72,1.25],rot:[0,(q()-.5)*.3,0],jitter:.05}))}else a.push(Z(Y(.2,1.42,.2,r.post,[d.x,d.y+.62,d.z]),d.y,d.y+1.3,.8,1.05));if(o&&(a.push(X([o[0],o[1]+1.25,o[2]],[f[0],f[1]+1.25,f[2]],.09,r.rail,4)),a.push(X([o[0],o[1]+.68,o[2]],[f[0],f[1]+.68,f[2]],.05,r.rail,3))),o=f,e>=-i-4&&e<=i+4){let r=t.at(e,n,u+.7);s.push([r.x,d.y+.1,r.z]),l.push([r.x,d.y-1.5,r.z])}}let u=s.map((e,t)=>[(e[0]+l[t][0])/2,(e[1]+l[t][1])/2,(e[2]+l[t][2])/2]);return a.push(...n>0?[ly(l,u,r.beam),ly(u,s,r.beam)]:[ly(s,u,r.beam),ly(u,l,r.beam)]),a});for(let a of[-1,1])o.push(()=>{J(e.seed+611+a);let o=[],l=e=>Math.max(1.3,c(e)+.45),u=(e,n)=>{let r=t.at(e,a,l(e));return[r.x,s(e)+n,r.z]};if(r.arch){let e=e=>1.2+(r.rise-1.2)*(1-(e/i)**2);for(let t=0;t<22;t++){let a=-i+2*i*t/22,s=-i+2*i*(t+1)/22;o.push(X(u(a,e(a)),u(s,e(s)),.5,t%2&&n!==`blossom`?r.beam:r.dark,5)),t%2==0&&t>0&&o.push(X(u(a,e(a)),u(a,.2),.1,r.rail,4)),n===`glacier`?o.push(H(new F(.2,1+q()*1.6,5),r.rail,{pos:u((a+s)/2,e((a+s)/2)-1.2),rot:[Math.PI,0,0]})):t%3==1&&lp(o,...u(a,e(a)-1.1),.42,!0,`#FFB45E`)}}else{let e=Math.round(2*i/6),t=r.rise;for(let a=0;a<=e;a++){let s=-i+2*i*a/e;if(o.push(X(u(s,0),u(s,t),.2,r.beam,4)),a===e)break;let c=-i+2*i*(a+1)/e;o.push(X(u(s,t),u(c,t),.26,r.beam,4)),o.push(a<e/2?X(u(s,t),u(c,0),.13,r.rail,4):X(u(s,0),u(c,t),.13,r.rail,4)),n===`volcanic`&&a%3==1&&lp(o,...u(s+3,t-1),.4,!0,`#FF9A50`)}}return o});for(let c of[-1,1])o.push(()=>{J(e.seed+621+c);let o=[],l=c*(i+2);for(let e of[-1,1]){let i=2.6,c=t.at(l,e,Math.max(t.limit(l+4),t.limit(l-4))+2.6),u=s(l),d=r.arch?12:9.5;if(r.ice){for(let e=0;e<4;e++)o.push(iy(e%2?r.beam:r.dark,[c.x,u+1+e*2.7,c.z],[i*.8,1.9,i*.8],.22));o.push(ay([c.x,u+11.4,c.z],[1.9,.6,1.9]))}else if(n===`blossom`){o.push(Z(Y(i*.72,d+8,i*.72,r.dark,[c.x,u+(d-8)/2,c.z]),u-8,u+d,.65,1.05));for(let e of[-1,1])for(let t of[-1,1])o.push(Z(H(new z(.36,.42,d+8,8),r.post,{pos:[c.x+e*i*.4,u+(d-8)/2,c.z+t*i*.4]}),u-8,u+d,.65,1.08));for(let e of[u+d*.42,u+d-.2])o.push(Y(2.9,.38,2.9,r.dark,[c.x,e,c.z]));o.push(Y(2.7,.26,2.7,r.post,[c.x,u+d*.72,c.z])),o.push(H(new F(i*1.05,1.5,4,1),K(`#2E2A3E`),{pos:[c.x,u+d+.75,c.z],rot:[0,Math.PI/4,0]})),o.push(H(new F(i*.55,.8,4,1),W,{pos:[c.x,u+d+1.12,c.z],rot:[0,Math.PI/4,0]}))}else o.push(Z(Y(i,d+8,i,n===`volcanic`?r.dark:r.post,[c.x,u+(d-8)/2,c.z]),u-8,u+d,.65,1.05)),o.push(Y(3.4000000000000004,.5,3.4000000000000004,r.dark,[c.x,u+d,c.z])),o.push(Y(3.1,.5,3.1,W,[c.x,u+d+.4,c.z]));n===`volcanic`?(o.push(H(new z(1.1,.6,.7,8),Q,{pos:[c.x,u+d+.95,c.z]})),o.push(H(new F(.85,2.2,7),oy(!0,`#FFA040`),{pos:[c.x,u+d+2.2,c.z],jitter:.25}))):lp(o,c.x+e*0,u+d-2.4,c.z+1.6,.46,!0,`#FFB45E`);let f=u+d+(r.ice?2:.6);o.push(X([c.x,f,c.z],[c.x,f+5,c.z],.07,Q,4)),o.push(Jp([c.x,f+4.4,c.z],e,a[0]))}return o});let l=[];for(let e=-i+4;e<=i-2;e+=11)l.push(e);for(let n=0;n<l.length&&!e.low;n+=3)o.push(()=>{J(e.seed+631+n);let a=[];for(let e of l.slice(n,n+3))for(let n of[-1,1]){let o=s(e),c=t.at(e,n,1.5),l=t.at(e,n,13),u=[c.x,o-.8,c.z],d=[l.x,l.y-1.4,l.z],f=[(u[0]+d[0])/2,(u[1]+d[1])/2,(u[2]+d[2])/2];a.push(Z(X(u,d,r.ice?.6:.42,r.beam,5),d[1],u[1],.62,1.02));let p=e+11;if(p<=i-2){let e=t.at(p,n,1.5),i=t.at(p,n,13),o=s(p),c=[(e.x+i.x)/2,(o-.8+i.y-1.4)/2,(e.z+i.z)/2];a.push(X(f,c,r.ice?.3:.22,r.dark,4)),a.push(X(u,c,.13,r.dark,4)),a.push(X(f,[e.x,o-.8,e.z],.13,r.dark,4))}}return a});return n===`volcanic`&&o.push(()=>{J(e.seed+651);let n=[],r=oy(!0,`#FF6A20`),i=oy(!0,`#FFB050`),a=K(`#2A2026`),o=(e,t)=>t*6+Math.sin(e*.05+t)*14+e/140*t*26;for(let e of[-1,1]){let s=[[],[],[],[]];for(let n=10;n<=150;n+=12){let r=o(n,e),i=6+n*.05;[-i-4,-i,i,i+4].forEach((i,a)=>{let o=t.at(r+i,e,n);s[a].push([o.x,o.y+(a===0||a===3?.12:.5),o.z])})}let c=e>0?[s[1],s[2]]:[s[2],s[1]];n.push(ly(c[0],c[1],r)),n.push(e>0?ly(s[0],s[1],a):ly(s[1],s[0],a)),n.push(e>0?ly(s[2],s[3],a):ly(s[3],s[2],a));let l=s[1].map((e,t)=>[(e[0]+s[2][t][0])/2,e[1]+.1,(e[2]+s[2][t][2])/2]),u=s[1].map((e,t)=>[e[0]*.4+s[2][t][0]*.6,e[1]+.1,e[2]*.4+s[2][t][2]*.6]);n.push(e>0?ly(l,u,i):ly(u,l,i))}return n}),{steps:o,spots:[],ice:r.ice,glows:[]}}var $p=3,em=4.5,tm=3,nm=.14,rm=new R(`#9C90D0`);function im(e,t,n,r,i){let a=[];for(let r=0;r<8;r++){let o=r/8*Math.PI*2,s=new j(7,2,8,o,Math.PI*2/8);a.push(H(s,r%2?gy:i[(r>>1)%2?2:0],{pos:[e,t,n],scale:[1,1.16,1]}))}return a.push(H(new F(4.34,5,8),i[0],{pos:[e,t-8.12,n],rot:[Math.PI,0,0]})),a.push(Y(1.6,1.1,1.6,py,[e,t-8.12-4,n])),a.push(X([e,t-8.12-4.6,n],[e,r,n],.05,_y,3)),a}function am(e,t,n,r,i,a){let o=[],s=e===`lantern`?Uy(.95):n?oy(!0,`#FFC27A`):K(`#2A2D48`),c=e===`alpine`?K(`#ECE4D6`):e===`glacier`?K(`#B5523E`):e===`volcanic`?U(a.p.low,.62):K(e===`lantern`?`#3A2E52`:`#EDE4D8`);o.push(Z(Y(49,r-i+2,19,vy(a.p,.8),[0,(r+i-2)/2,0]),i-2,r,.7,.95)),o.push(Z(Y(46,15,16,c,[0,r+15/2,0]),r,r+15,.82,1.03));for(let t=0;t<2;t++)for(let n=0;n<11;n++)t===0&&Math.abs(n-5)<1||(o.push(Y(2.4,3.6,.2,s,[-20+n*4,r+3.4+t*6.4,8.05])),o.push(Y(2.9,.26,.5,e===`blossom`?K(`#93405A`):W,[-20+n*4,r+1.45+t*6.4,8.2])));o.push(Y(6.5,6.5,.3,t.trim,[0,r+3.25,8.05])),o.push(Y(5.5,5.5,.34,n?oy(!0,`#FFC27A`):K(`#3A3650`),[0,r+3,8.08])),e===`blossom`?o.push(...uy(om(54,t),0,r+15+.4,0,0).map(e=>e.scale(1,1,.5))):(o.push(Y(49,.9,19,t.roof,[0,r+15+.3,0])),o.push(Y(49.6,1.1,19.6,W,[0,r+15+1.1,0])));let l=yy(a.p);for(let e of[-16,-8,8,16])o.push(Y(2.2,11,.12,l[(e+16)%3?0:2],[e,r+15-6.4,8.24]));return o}function om(e,t){let n=[];return n.push(Y(e,.8,e,t.roof,[0,0,0])),n.push(H(new F(e*.72,e*.16,4,1),t.roof,{pos:[0,e*.08,0],rot:[0,Math.PI/4,0]})),n.push(H(new F(e*.66,e*.13,4,1),W,{pos:[0,e*.1,0],rot:[0,Math.PI/4,0],jitter:.06})),n}function sm(e,t,n){let{biome:r,night:i,p:a}=e,o=t.at(n,0,0),s=new dy(e,o.x,o.z,o.yaw),c=dp(r,a),l=yy(a),u=o.hw+Ep(t,n)+1.9,d=Math.max(t.air(n-6,n+6)+$f,t.floor(n)+10),f=d+6+2.2,p=r===`blossom`,m=p?K(`#6E2C48`):r===`volcanic`?U(a.low,.55):r===`glacier`?K(`#B5523E`):r===`lantern`?vy(a,.85):py,h=[];for(let t of[-1,1]){let n=t*u,o=s.gy(n,0);h.push(Z(Y(3.4,f-o+2,3.4,m,[n,(f+o-2)/2,0]),o,f,.68,1.05)),h.push(Y(4,2.4,4,vy(a,.8),[n,o+.8,0]));for(let e of[-.9,.9])h.push(Y(1.3,f-o-3.4,.08,l[e<0?0:2],[n+e,(f+o)/2+.6,1.76])),h.push(Y(1.3,.34,.1,gy,[n+e,o+2.1,1.77]));lp(h,n,d-1.4,2.4,.55,i||c.lampAlways,c.lamp),r===`alpine`?(h.push(H(new F(3.4,5.4,4),c.roof,{pos:[n,f+2.7,0],rot:[0,Math.PI/4,0]})),h.push(H(new F(2.7,3.4,4),W,{pos:[n,f+2.2,0],rot:[0,Math.PI/4,0],jitter:.06}))):r===`glacier`?(h.push(Y(4,.6,4,K(`#EEF4FA`),[n,f+.3,0])),h.push(X([n,f+.6,0],[n,f+7,0],.12,K(`#C8CCD8`),5)),h.push(H(new j(.45,8,6),oy(!0,`#FF7060`),{pos:[n,f+7.2,0]}))):r===`volcanic`?(h.push(H(new z(2.1,1.2,1.3,8),Q,{pos:[n,f+.6,0]})),h.push(H(new F(1.7,4.4,7),oy(!0,`#FFA040`),{pos:[n,f+3.3,0],jitter:.3}))):r===`lantern`?h.push(...yb(n,f,!!e.low)):h.push(...uy(om(5.6,c),n,f+.3,0,0))}let g=2*u+3.4,_=e.biome===`lantern`?K(`#CEC2E2`):gy;if(h.push(Y(g,6,1.5,_,[0,d+3,0])),h.push(Y(g+.3,.5,1.8,m,[0,d+.1,0])),h.push(Y(g+.3,.5,1.8,m,[0,d+6+.05,0])),p)for(let e=0;e<12;e++){let t=-g/2-2+(g+4)*e/12,n=-g/2-2+(g+4)*(e+1)/12,r=e=>1.8*(Math.abs(e)/(g/2+2))**2.6;h.push(X([t,d+6+1.1+r(t),0],[n,d+6+1.1+r(n),0],.8,K(`#24202E`),4)),h.push(X([t,d+6+1.8+r(t),0],[n,d+6+1.8+r(n),0],.36,W,4))}else h.push(Y(g+.6,.5,2,W,[0,d+6+.55,0]));let v=Math.round(g/.9);for(let e of[.78,-.78])for(let t=0;t<v;t++){let n=-g/2+(t+.5)*(g/v);h.push(Y(g/v,.72,.06,t&1?_:Q,[n,d+.74,e])),h.push(Y(g/v,.72,.06,(t&1)==1?Q:_,[n,d+6-.54,e]))}h.push(...qp(`FINISH`,d+1.42,.86,.46,Q));for(let e of[-1,1])h.push(...Cy([e*u,f-.8,2],[e*1.2,d+6+.6,2],1.1,l,1));return h.push(...cm(e,u,d,6,f,g,[s.gy(-u,0),s.gy(u,0)])),s.out(h)}function cm(e,t,n,r,i,a,o){let{biome:s,p:c,night:l}=e,u=[],d=n+r+.8;if(s===`alpine`){let e=a*.62,t=5.2;for(let n=0;n<6;n++){let r=-e/2+e*n/6,i=r+e/6,a=n=>t*(1-Math.abs(n)/(e/2));u.push(Y(e/6+.02,Math.max(.3,(a(r)+a(i))/2),1.2,K(`#ECE6EE`),[(r+i)/2,d+Math.max(.3,(a(r)+a(i))/2)/2,0]))}u.push(H(new z(1.6,1.6,.25,12,1),gy,{pos:[0,d+2.2,.66],rot:[Math.PI/2,0,0]})),u.push(H(new z(1.75,1.75,.18,12,1),Q,{pos:[0,d+2.2,.6],rot:[Math.PI/2,0,0]})),u.push(Y(.16,1.1,.08,Q,[0,d+2.6,.82]),Y(.8,.14,.08,Q,[.35,d+2.2,.82])),u.push(Y(2.4,3.2,2.4,K(`#ECE6EE`),[0,d+t+1.4,0]),Y(2.7,.3,2.7,K(`#C9A867`),[0,d+t+3.1,0])),u.push(H(new F(1.9,7.5,4),K(`#3E3A5C`),{pos:[0,d+t+6.9,0],rot:[0,Math.PI/4,0]})),u.push(X([0,d+t+10.6,0],[0,d+t+13,0],.08,K(`#C9A867`),4))}else if(s===`glacier`){let e=t,n=Math.max(5,t*.55);for(let t=0;t<13;t++){let r=Math.PI*((t+.5)/13),a=-Math.cos(r)*e,o=i-.5+Math.sin(r)*n,s=t%2?K(`#CFE6FF`):K(`#E8F2FC`);u.push(Y(2.1,1.5,2.2,s,[a,o,0],[0,0,r-Math.PI/2]))}u.push(H(new j(.7,10,8),oy(!0,`#BFE4FF`),{pos:[0,i-.5+n+1.3,0]}))}else if(s===`volcanic`){let e=U(c.low,.42);for(let n of[-1,1]){let r=o[n<0?0:1]-.6;for(let a=0;a<3;a++){let o=i-r+.8-a*1.7;u.push(H(new z(.75,.8,o,6),U(e,1+.12*a),{pos:[n*(t+1.5+a%2*.9),r+o/2,(a-1)*1.1]}))}}u.push(Y(a+5,2.2,3.2,e,[0,d+1.1,0]),Y(a+5.4,.5,3.4,U(e,1.3),[0,d+2.4,0]));for(let e of[-.5,-.17,.17,.5])u.push(Y(.16,2.2,3.26,oy(!0,`#FF7A2A`),[e*a,d+1.1,0]))}else if(s===`blossom`)for(let e of[-1,1]){let n=o[e<0?0:1]-.6;u.push(H(new z(1,1.15,i-n+1.2,14),K(`#24202E`),{pos:[e*t,n+(i-n+1.2)/2,1.95]}))}return u}function lm(e){let t=e.rail;if(!t)throw Error(`stageFinish: no rail`);J(e.seed+721);let n=t.at(0,0,0),r=new dy(e,n.x,n.z,n.yaw);return[...sm(e,t,0),...r.out(um(r,n.hw+t.limit(0)))]}function um(e,t,n=gy){let r=Math.round(2*t/$p),i=2*t/r,a=(t,n)=>e.gy(t,n)+nm,o=[];for(let e=0;e<4;e++)for(let s=0;s<r;s++){let r=s+e&1?n:Q;for(let n=0;n<tm;n++){let c=-t+(s+n/tm)*i,l=-t+(s+(n+1)/tm)*i;for(let t=0;t<tm;t++){let n=(e-2+t/tm)*em,i=(e-2+(t+1)/tm)*em;o.push(cy([c,a(c,n),n],[c,a(c,i),i],[l,a(l,i),i],[l,a(l,n),n],r))}}}return o}function dm(e,t,n,r,i,a,o,s,c,l=0){let{p:u,biome:d}=e,{coats:f,hats:p}=yf(d,u),m=[],h=d===`blossom`?K(`#5A2F42`):d===`volcanic`?U(u.low,.7):d===`glacier`?K(`#7A8098`):hy,g=U(h,.72),_=.95,v=(e,r)=>{let i=Ep(t,e)+.6+r*_;return Math.max(t.at(e,n,i).y,t.at(e,n,i+_).y)+.2+r*l};for(let e=0;e<a;e++){let a=[],o=[],s=[];for(let c=r;c<=i+.01;c+=7){let r=Ep(t,c)+.6+e*_,i=v(c,e),l=t.at(c,n,r),u=t.at(c,n,r+_);a.push([l.x,i,l.z]),o.push([u.x,i,u.z]),s.push([l.x,e>0?v(c,e-1):l.y-.2,l.z])}m.push(n>0?ly(a,o,e%2?h:U(h,.9)):ly(o,a,e%2?h:U(h,.9))),m.push(n>0?ly(s,a,g):ly(a,s,g))}let y=[];for(let e=r+4;e<i-2;e+=13){let r=Ep(t,e)+.6+a*_+.5,i=t.at(e,n,r);y.push({pos:[i.x,Math.max(i.y,v(e,a-1)),i.z],dz:e})}let b=!!e.low;for(let e=0;e<a;e++)for(let a=r+.6+(e&1)*.45;a<i-.5;a+=e<2?1.05:b?2.4:.92){if(q()<.08)continue;let r=a+(q()-.5)*.3,i=Ep(t,r)+.6+e*_+.45,c=t.at(r,n,i),l=v(r,e);e<2&&!b?o.push({x:c.x,y:l,z:c.z,yaw:c.yaw+n*.5+(q()-.5)*.5,flag:q()<.34}):s.push({x:c.x,y:l,z:c.z,face:Math.sign(Math.sin(c.yaw)),coat:f[Math.floor(q()*f.length)],hat:p[Math.floor(q()*p.length)]})}for(let e=r+6;e<i;e+=18){let r=t.at(e,n,Ep(t,e)+1.2);c.push({x:r.x,z:r.z,r:3.6})}return{seats:m,masts:y}}function fm(e,t,n){let r=yy(e.p),i=[];for(let{pos:a,dz:o}of t){let t=a[1]+13+(Math.round(o)&3);i.push(Z(X([a[0],a[1]-1,a[2]],[a[0],t,a[2]],.15,e.biome===`blossom`?K(`#6E2C48`):my,5),a[1],t,.8,1.05)),i.push(Y(1.5,7.5,.08,r[(Math.round(o/13)&1)*2],[a[0],t-4.6,a[2]+1])),i.push(Y(1.5,.3,.1,gy,[a[0],t-8.3,a[2]+1])),i.push(Jp([a[0],t,a[2]],n,r[0]))}for(let e=0;e+1<t.length;e++){let n=t[e].pos,a=t[e+1].pos;i.push(...Cy([n[0],n[1]+12,n[2]],[a[0],a[1]+12,a[2]],1.4,r,1))}return i}function pm(e){let t=e.rail;if(!t)throw Error(`finishPiece: no rail`);let{p:n,biome:r,night:i}=e,a=e.line??0,o=e.lastZ??t.len,s=dp(r,n),c=yy(n),l=!!e.low,u=a-72,d=a+118,f=Ap(e,{runs:[[-t.len,u],[d,o-8]],houses:!0,hotel:!0,mark:!1,gates:!0}),p=f.steps,m=f.spots,h=f.glows??[];J(e.seed+701);let g=[],_=[-1,1].map(n=>dm(e,t,n,u+3,d-3,l?4:6,m,g,h));p.push(()=>_.flatMap(e=>e.seats));for(let e=0;e<g.length;e+=500)p.push(()=>[Sf(g.slice(e,e+500),r)]);p.push(()=>(J(e.seed+711),_.flatMap((t,n)=>fm(e,t.masts,n?1:-1)))),p.push(()=>(J(e.seed+713),kp(t,u,d,c))),p.push(()=>{J(e.seed+721);let n=sm(e,t,a),r=t.at(a,0,0),i=new dy(e,r.x,r.z,r.yaw);return[...n,...i.out(um(i,r.hw+t.limit(a),e.biome===`lantern`?rm:gy))]});for(let o of[-1,1])p.push(()=>{J(e.seed+731+o);let c=[],u=o===e.side,d=a+(u?46:14),f=Ep(t,d)+.6+6.6+(u?7.4:6),p=t.at(d,o,f+6),m=new dy(e,p.x,p.z,p.yaw+(u?o*-.25:o*.2)),[h,g]=m.range(11,8);if(u)c.push(...m.out(mp(s,r,i,g+.4,h,n,o)));else{let e=r===`volcanic`?U(n.low,.55):vy(n,.85);c.push(...m.out(pp(s,r,i,g+.4,h,{w:22,d:12,storeys:r===`glacier`?4:6,shop:!0,balconies:!0,s:o,eave:1.3,room:3,low:l},e)))}return c});return p.push(()=>{J(e.seed+741);let a=o+26,c=t.at(a,0,0),u=new dy(e,c.x,c.z,c.yaw),[d,f]=u.range(23,8),p=u.out(am(r,s,i,f+.4,d,e)),m=new dy(e,c.x,c.z-0,c.yaw),h=f+.4+15;if(r===`blossom`){let e=2.5,t=Ry(i,h,h-1,n);for(let n of t)n.translate(0,-h,0).scale(e,3.5,e).translate(0,h,0);p.push(...m.out(uy(t,0,0,-1,0)))}else if(r===`lantern`)p.push(...m.out(bb(n,h,11,l?4:5,l)));else if(r===`alpine`){let e=K(`#ECE6EE`);p.push(...m.out([Z(Y(9,26,9,e,[0,h+13,0]),h,h+26,.85,1.03),Y(10,.8,10,s.trim,[0,h+26.3,0]),H(new F(6.6,19,4),K(`#3E3A5C`),{pos:[0,h+36,0],rot:[0,Math.PI/4,0]}),H(new F(4.8,9,4),W,{pos:[0,h+31.5,0],rot:[0,Math.PI/4,0],jitter:.06}),H(new z(2.8,2.8,.3,18),gy,{pos:[0,h+19,4.6],rot:[Math.PI/2,0,0]}),X([0,h+45,0],[0,h+50,0],.14,K(`#C9A867`),4)]))}else r===`glacier`?p.push(...m.out([H(new z(9.5,10.5,9,14),K(`#D8E2EE`),{pos:[0,h+4.5,0]}),H(new j(11.5,14,9),K(`#EEF4FA`),{pos:[0,h+13.5,0]}),X([0,h+24,0],[0,h+46,0],.3,K(`#C8CCD8`),6),H(new j(.8,8,6),oy(!0,`#FF7060`),{pos:[0,h+46.6,0]})])):p.push(...m.out([Z(H(new z(3.6,5.6,46,10),U(n.low,.5),{pos:[0,h+23,0]}),h,h+46,.7,1),H(new z(4.2,4.2,1.2,10),Q,{pos:[0,h+46.4,0]}),H(new F(3.4,8,8),oy(!0,`#FFA040`),{pos:[0,h+51,0],jitter:.4})]));return p}),!l&&r!==`lantern`&&p.push(()=>{J(e.seed+751);let n=[];for(let[r,i,o]of[[e.side,a+30,62],[-e.side,a-40,74]]){let e=t.at(i,r,34);n.push(...im(e.x,t.floor(i)+o,e.z,e.y,c))}return n}),{steps:p,spots:m,ice:!1,glows:h,steam:f.steam,chimneys:f.chimneys}}var mm=[[2,30],[38,114]],hm=9,gm=5,_m=.62,vm=4,ym=14;function bm(e,t,n,r,i){let{p:a,biome:o,night:s}=e,c=dp(o,a),l=yy(a),u=o===`volcanic`?U(a.low,.55):vy(a,.85),d=t.at(r,n,Dp(t,r)+ym),f=new dy(e,d.x,d.z,d.yaw+n*.45),[p,m]=f.range(i/2+.6,5.6),h=m+.4,g=pp(c,o,s,h,p,{w:i,d:9,storeys:2,shop:!0,balconies:!0,s:n,low:e.low},u);return g.push(Y(i*.7,2.2,.2,l[0],[0,h+8.2+i*.05,5.6])),g.push(...qp(n===e.side?`START`:``,h+7.4+i*.05,5.74,.28,gy)),f.out(g)}function xm(e){let t=e.rail;if(!t)throw Error(`startPiece: no rail`);let{p:n,biome:r,night:i}=e,a=dp(r,n),o=yy(n),s=!!e.low,c=mm.map(([e,n])=>[-t.len+e,-t.len+n]),l=Ap(e,{runs:[[-t.len+2,t.len]],houses:!1,hotel:!1,mark:!1,gates:!1,stands:c,standBack:6.5}),u=l.steps,d=[],f=[];u.push(()=>(J(e.seed+791),f=[-1,1].flatMap(n=>c.map(([r,i])=>({s:n,...dm(e,t,n,r,i,s?gm:hm,l.spots,d,[],_m)}))),f.flatMap(e=>e.seats)));for(let e=0;e<vm;e++)u.push(()=>d.length>e*500?[Sf(d.slice(e*500,(e+1)*500),r)]:[]);u.push(()=>(J(e.seed+793),f.flatMap(t=>fm(e,t.masts,t.s)))),u.push(()=>{J(e.seed+801);let s=-t.len+34,c=t.at(s,0,0),l=new dy(e,c.x,c.z,c.yaw),u=c.hw+Ep(t,s)+2,d=Math.max(t.air(s-6,s+6)+$f,t.floor(s)+12),f=r===`blossom`?K(`#93405A`):r===`volcanic`?U(n.low,.55):r===`glacier`?K(`#B5523E`):py,p=3.6,m=[];for(let e of[-1,1]){let t=l.gy(e*u,0),n=d+p+1.4;m.push(Z(Y(2.2,n-t+2,2.2,f,[e*u,(n+t-2)/2,0]),t,n,.7,1.05)),m.push(Y(2.8,.5,2.8,W,[e*u,n+.2,0])),m.push(X([e*u,n,0],[e*u,n+6,0],.08,Q,4)),m.push(Jp([e*u,n+5.4,0],e,o[0],4)),lp(m,e*(u-1.7),d-1.2,.8,.45,i||a.lampAlways,a.lamp)}let h=2*u+2.2;return m.push(Y(h,p,.9,gy,[0,d+p/2,0])),m.push(Y(h,.4,1.1,f,[0,d+.1,0])),m.push(Y(h,.4,1.1,f,[0,d+p,0])),m.push(Y(h+.3,.32,1.3,W,[0,d+p+.34,0])),m.push(...qp(`START`,d+.82,.52,.34,Q)),l.out(m)});for(let n of[-1,1])u.push(()=>(J(e.seed+811+n),bm(e,t,n,-t.len+50+(n===e.side?0:16),n===e.side?13:10)));return{steps:u,spots:l.spots,ice:!1,glows:l.glows,steam:l.steam}}function Sm(e){let t=-6+q()*3,n=3+q()*3,r=q()<.5?[0,1.7+q()*.5,.8]:[.9,0,1.8+q()*.5];return e>0&&r.reverse(),[{v0:-13.6,v1:t,up:r[0]},{v0:t,v1:n,up:r[1]},{v0:n,v1:13.6,up:r[2]}]}function Cm(e){let{p:t,biome:n,post:r}=e,i=!!e.low,a=n===`volcanic`?[U(t.low,.54),U(t.low,.62),U(t.low,.74)]:n===`glacier`?[K(`#5E7098`),K(`#7C8EB0`),K(`#9AAECC`)]:[vy(t,.74),vy(t,.92),vy(t,1.08)],o=yy(t),s=[],c=[];J(e.seed+901);let l=[];for(let t of[-1,1]){let i=t*(r+11.6),a=-1/0;for(let t of[-6,0,6])for(let n of[-13,0,13])a=Math.max(a,e.gy(i+t,n));let o=a+1.9,s=n===`volcanic`?[]:Sm(t);l.push({s:t,y:o,x:i,tiers:s});let u=e=>s.find(t=>e>=t.v0&&e<t.v1)?.up??0;for(let e=0;e<3;e++)for(let n=-13;n<=13;n+=1.3){if(q()<.14+e*.08)continue;let r=n+(q()-.5)*.4;c.push({x:i-t*(5.8-e*1.05),y:o+u(r),z:r,yaw:Math.atan2(-t,.55)+(q()-.5)*.5,flag:q()<.3})}}let u=7.4;for(let{s:r,y:c,x:d,tiers:f}of l)s.push(()=>{J(e.seed+903+r);let s=[],l=new Uc,p=e.seed*7+903+ +(r>0);if(n===`volcanic`){let n=$l(t);Gc(l,{rx:8.3,rz:17.2,h:u,foot:0,layers:1,sides:8,rock:[n.rock[0],n.rock[1]],lie:Ql,taper:0,shift:0,flat:!0,rough:.08,square:.55,ground:(t,n)=>e.gy(d+t,n)-(c-u),seed:p}),l.place(0,d,c-u,0);let a=i?3.1:2,o=i?1.75:1.14,s=[];for(let e=-17;e<=17.01;e+=a)s.push([d-r*8.4,e]);for(let e=-8.4+a;e<=6;e+=a)s.push([d+r*e,17.4],[d+r*e,-17.4]);if(s.forEach(([t,r],a)=>{let s=Math.min(e.gy(t,r),c-2)-1.2,u=c+.3-1.1*q()-(q()<.22?1.6:0),d=q()<.4,f=q()*6.28,p=d?.3+q()*.4:q()*.1;qc(l,{x:t,z:r,y:s,r:o*(.9+.2*q()),h:u-s,foot:0,yaw:q()*.4,slant:[Math.cos(f)*p,Math.sin(f)*p],col:n.rock[a%2],top:d?null:Ql,broke:n.broke,drums:i?1:2+a%2},q)}),!i)for(let t=-15;t<=15.01;t+=3.75){let i=d-r*(9.9+q()*.5),a=t+(q()-.5)*1.6,o=e.gy(i,a),s=Math.min(c-2.2,o+1.4+q()*3.2);qc(l,{x:i,z:a,y:o-1.2,r:.8+q()*.25,h:s-o+1.2,foot:0,yaw:q(),slant:[(q()-.5)*.9,(q()-.5)*.9],col:n.rock[q()<.5?0:1],top:q()<.4?Ql:null,broke:n.broke},q)}}else{let t=W;Gc(l,{rx:8.9,rz:17.8,h:u,foot:0,layers:i?3:6,sides:i?8:18,rock:a,lie:t,taper:.1,shift:.1,dip:.05*r,dipZ:.085,warp:.34,jut:i?.06:.11,bays:i?0:.1,flat:!0,rough:.18,square:.6,apron:.1,ground:(t,n)=>e.gy(d+t,n)-(c-u),seed:p}),l.place(0,d,c-u,0);let o=i?[[5.9,2,2.6,6.5,4.2]]:[[6.1,9.5,2.4,5.2,4.6],[5.7,-1.5,2.9,6.4,3.1],[6.3,-12,2.2,4.6,5.4]],s=n===`alpine`&&!i;o.forEach(([e,n,i,o,u],f)=>{let m=l.triangles,h=s?i*1.35:i,g=s?o*1.15:o,_=s?1.6+u*.38:u;Gc(l,{rx:h,rz:g,h:_+1,foot:0,layers:s?5:3,sides:s?8:6,rock:a,lie:t,taper:s?.34:.62,shift:.16,dip:.1*r,dipZ:.12,warp:.4,jut:.16,rough:.3,seed:p+31+f}),l.place(m,d+r*e,c-1,n,q()*.5-.25)});for(let n=0;n<(i?1:2);n++){let i=18.5+n*4.2,o=d+r*(n*.8-.5),s=e.gy(o,i),u=Math.max(s+1.2,c-2.2-n*2.4),f=l.triangles;Gc(l,{rx:6.6-n*1.5,rz:3.6-n*.6,h:u-s+1.5,foot:0,layers:3,sides:7,rock:a,lie:t,taper:.4,shift:.14,dip:.05*r,dipZ:.1,warp:.4,jut:.14,rough:.28,apron:.12,ground:(t,n)=>e.gy(o+t,i+n)-(s-1.5),seed:p+41+n}),l.place(f,o,s-1.5,i)}for(let n=0;n<(i?1:4);n++){let o=-14+(n+q()*.8)/(i?1:4)*28,s=d-r*(8.3+q()*.8),u=e.gy(s,o),f=l.triangles;Gc(l,{rx:1.5+q()*.4,rz:2.1+q()*1.2,h:Math.min(c-u-1.2,2.4+q()*2.2)+1,foot:0,layers:3,sides:6,rock:a,lie:t,taper:.45,shift:.16,dip:.1*r,dipZ:.1,warp:.4,jut:.14,rough:.28,apron:.2,ground:(t,n)=>e.gy(s+t,o+n)-(u-1),seed:p+11+n}),l.place(f,s,u-1,o,q()*.6-.3)}f.forEach((e,n)=>{if(e.up<=0)return;let o=l.triangles;Gc(l,{rx:4.4,rz:(e.v1-e.v0)/2,h:e.up+1.4,foot:0,layers:i?1:2,sides:i?6:9,rock:a,lie:t,taper:.06,shift:.08,dip:0,dipZ:0,warp:.25,jut:i?.05:.1,flat:!0,rough:.16,square:.7,seed:p+61+n}),l.place(o,d-r*3.1,c-1.4,(e.v0+e.v1)/2)});let m=i?8:20,h=e=>[1+.45*Math.sin(e*.9+r)+.25*Math.sin(e*2.3),.35+.35*(.5+.5*Math.sin(e*.42+1.3*r))];for(let e=0;e<m;e++){let t=-16+32*e/m,n=-16+32*(e+1)/m,[i,a]=h(t),[o,s]=h(n),u=[d-r*7.4,c+.12,t],f=[d-r*7.4,c+.12,n],p=[d-r*(8.9+i),c-a,t],g=[d-r*(8.9+o),c-s,n];l.quad(u,f,g,p,W,[0,1,0],1,.92),l.quad(p,g,[g[0]+r*.3,g[1]-.45,n],[p[0]+r*.3,p[1]-.45,t],W,[-r,-.3,0],.86,.72)}}if(s.push(l.build()),n!==`volcanic`)for(let n=0;n<(i?2:5);n++){let a=-15+(n+.2+q()*.6)/(i?2:5)*30,o=d+r*(9.6+q()*4.5),c=e.gy(o,a),l=6+q()*5;s.push(H(new z(.2,.3,1.6,5),my,{pos:[o,c+.6,a]}));for(let e=0;e<3;e++){let n=(1.9-e*.5)*(l/9),r=l*.42,i=c+1.2+e*l*.26+r/2;s.push(H(new F(n,r,7,1),e%2?U(t.tall,.82):t.tall,{pos:[o,i,a],rot:[0,q()*3,0],jitter:.1})),s.push(H(new F(n*.6,r*.4,7,1),W,{pos:[o,i+r*.3,a],rot:[0,q()*3,0],jitter:.06}))}}let m=e=>f.find(t=>e>=t.v0&&e<t.v1)?.up??0,h=null;for(let e=-15;e<=15;e+=5){let t=[d-r*6.5,c+m(e),e];s.push(X(t,[t[0],t[1]+1.1,e],.05,Q,3)),h&&s.push(X([h[0],h[1]+1,h[2]],[t[0],t[1]+1,e],.03,_y,3)),h=t}for(let e of[-13,0,13]){let t=c+5+q()*7;s.push(X([d+r*3,c-.5,e],[d+r*3,t,e],.08,my,4)),s.push(Jp([d+r*3,t-.3,e],r,o[(Math.round(e)&1)*2]))}return s});return{steps:s,spots:c,ice:!1}}var wm=K(`#2C6A66`);function Tm(e){let{p:t,biome:n,night:r}=e,i=e.side,{C:a,nodes:o}=Yf(e.post,e.clear,i,e.gy),s=n===`lantern`,c=K(s?`#2A2140`:n===`volcanic`?`#3E3440`:`#6A7088`),l=K(s?`#1C1630`:n===`volcanic`?`#2E2830`:`#4A5068`),u=s?vy(t,.8):n===`alpine`?K(`#E4DACA`):n===`glacier`?K(`#B5523E`):n===`volcanic`?U(t.low,.6):K(n===`blossom`?`#C4B09C`:`#EDE4D8`),d=s?K(`#2A2140`):n===`alpine`?py:n===`glacier`?K(`#D8E2EE`):n===`volcanic`?U(t.low,.8):K(`#93405A`),f=K(n===`blossom`?`#2E2A3E`:`#3A3448`),p=n===`blossom`?K(`#2E2230`):my,m=s?Uy(.85):n===`blossom`&&!r?K(`#F4CA92`).multiplyScalar(1.1):sy(r),h=yy(t),g=[],_=[],v=o[0][0],y=v+i*5,b=Math.min(e.gy(y-7,-6),e.gy(y+7,-6),e.gy(y-7,6),e.gy(y+7,6)),x=Math.max(e.gy(y-7,-6),e.gy(y+7,-6),e.gy(y-7,6),e.gy(y+7,6));J(e.seed+951);for(let t=0;t<16;t++){let t=9+q()*9,n=y-i*(4-q()*8);_.push({x:n,y:e.gy(n,t)-.03,z:t,yaw:Math.PI+(q()-.5)*1.2,flag:q()<.2})}return g.push(()=>{J(e.seed+953);let r=[],o=a-3.2,c=b-2;if(r.push(Z(Y(15,x+.6-c,14,vy(t,.8),[y,(x+.6+c)/2,0]),c,x+.6,.68,.95)),r.push(Z(Y(14,o-x,13,u,[y,(o+x)/2,0]),x,o,.84,1.02)),s)for(let e=x+3.4,n=0;e<o-1.2;e+=3.6,n++){let i=14.5-n*.12;r.push(Y(i,.42,13.5-n*.12,vy(t,.62),[y,e,0])),r.push(Y(i+.1,.14,13.6-n*.12,W,[y,e+.27,0]))}for(let t=x+2.6;!s&&t<o-1.6;t+=3.3){for(let a=0;a<4;a++){if(r.push(Y(1.5,1.5,.14,m,[y-7+(a+.5)*(14/4),t,6.54])),r.push(Y(.14,1.5,1.5,m,[y-i*14/2-i*.04,t,-13/2+(a+.5)*(13/4)])),n===`alpine`&&!e.low){let e=y-7+(a+.5)*(14/4),n=-13/2+(a+.5)*(13/4),o=y-i*14/2-i*.05;for(let i of[-1,1])r.push(Y(.42,1.6,.1,wm,[e+i*.98,t,6.56])),r.push(Y(.1,1.6,.42,wm,[o,t,n+i*.98]));r.push(Y(2.5,.16,.34,W,[e,t-.86,6.66])),r.push(Y(.34,.16,2.5,W,[o-i*.1,t-.86,n]))}s&&r.push(Y(.1,1.5,.18,p,[y-7+(a+.5)*(14/4),t,6.56]),Y(1.5,.1,.18,p,[y-7+(a+.5)*(14/4),t,6.56]))}n===`alpine`&&r.push(Y(14.24,.26,13.24,py,[y,t-1.5,0]))}if(r.push(Y(14.5,.4,13.5,p,[y,o,0])),r.push(Z(Y(16,6.4,15,s?Uy(.72):d,[y+i*.6,o+3.2,0]),o,o+6.4,s?1.1:.84,s?.66:1.02)),s){for(let e=0;e<=6;e++){let t=-.5+e/6;r.push(Y(.22,6.4,.22,d,[y+i*.6+t*16,o+3.2,7.54])),r.push(Y(.22,6.4,.22,d,[y+i*.6+t*16,o+3.2,-13/2-1.04]))}for(let e of[7.5600000000000005,-13/2-1.06])r.push(Y(16.1,.16,.16,d,[y+i*.6,o+4.1,e]))}r.push(Y(1.6,5,15.2,K(`#1E2238`),[y-i*7.7,o+3.1,0]));let g=new A(Gf,.26,6,18);g.rotateX(Math.PI/2),r.push(H(g,l,{pos:[v,a,0]})),r.push(X([v,a-.1,-Gf],[v,a-.1,Gf],.2,l,5)),r.push(X([v-i*2.2,a,0],[y,a,0],.32,l,5));let _=o+6.8;return r.push(Y(21,.6,18,f,[y-i*1.5,_,0])),r.push(H(new z(1,1,1,4),W,{pos:[y-i*1.5,_+.6,0],rot:[0,Math.PI/4,0],scale:[15.12,.9,18*.72],jitter:.1})),s?r.push(...yb(y-i*1.5,_+.4,!1)):(r.push(X([y,_,-3],[y,_+8,-3],.09,Q,4)),r.push(Jp([y,_+7.4,-3],i,h[0],4))),r.push(Y(14*.8,1.8,.2,gy,[y,o+1.6,7.6])),r.push(Y(14*.8,.34,.24,h[0],[y,o+2.3,7.62])),r.push(Y(2.4,Math.max(3,o-x-2),.1,h[2],[y-i*4.6,(o+x)/2,6.6])),r}),g.push(()=>{J(e.seed+955);let t=[];for(let r=1;r<o.length;r++){let[i,a]=o[r];t.push(...by(e,i,0,3.4,a-.6,n===`alpine`?py:c,n===`alpine`||s?my:l)),t.push(Y(2.2,.5,2*Gf+1.6,l,[i,a-.6,0]));for(let e of[-Gf,Gf])t.push(H(new z(.42,.42,.3,8),l,{pos:[i,a-.14,e],rot:[0,0,Math.PI/2]}))}for(let e of[-Gf,Gf])for(let n=0;n+1<o.length;n++)t.push(X([o[n][0],o[n][1],e],[o[n+1][0],o[n+1][1],e],.075,Q,4));return t}),{steps:g,spots:_,ice:!1}}var Em=256,Dm=16384,Om=class{constructor(t){e(this,`parts`,void 0),e(this,`stage`,0),e(this,`i`,0),e(this,`plain`,!0),e(this,`sway`,!1),e(this,`names`,[]),e(this,`a`,0),e(this,`off`,0),e(this,`attrs`,[]),e(this,`box`,new dt),e(this,`v`,new D),e(this,`center`,new D),e(this,`maxSq`,0),e(this,`out`,null),this.parts=t}run(e){do this.slice();while(!this.out&&performance.now()<e);return this.out}slice(){let e=this.parts;switch(this.stage){case 0:{let t=Math.min(e.length,this.i+Em);for(let n=this.i;n<t;n++){let t=e[n];t.index!==null&&(this.plain=!1);let r=t.morphAttributes;for(let e in r)r[e].length&&(this.plain=!1);for(let e in t.attributes)(!(t.attributes[e]instanceof M)||t.attributes[e].isInterleavedBufferAttribute)&&(this.plain=!1);t.getAttribute(`aSway`)&&(this.sway=!0)}if(this.i=t,t<e.length)return;if(!this.plain||e.length===0){this.out=Vy(e),this.stage=7;return}this.next(1);return}case 1:{if(!this.sway)return this.next(2);let t=Math.min(e.length,this.i+Em);for(let n=this.i;n<t;n++){let t=e[n];t.getAttribute(`aSway`)||t.setAttribute(`aSway`,new M(new Float32Array(t.getAttribute(`position`).count),1))}this.i=t,t===e.length&&this.next(2);return}case 2:{this.i===0&&(this.names=Object.keys(e[0].attributes),this.names.includes(`position`)||(this.plain=!1));let t=this.names,n=e[0].attributes,r=Math.min(e.length,this.i+Em);for(let i=this.i;i<r&&this.plain;i++){let r=e[i].attributes,a=0;for(let e in r){let t=r[e],i=n[e];i&&t.array.constructor===i.array.constructor&&t.itemSize===i.itemSize&&t.normalized===i.normalized&&t.gpuType===i.gpuType||(this.plain=!1),a++}(a!==t.length||e[i].morphTargetsRelative!==e[0].morphTargetsRelative)&&(this.plain=!1)}if(this.i=r,!this.plain){this.out=Vy(e),this.stage=7;return}r===e.length&&this.next(3);return}case 3:{let t=this.names[this.a],n=e[0].attributes[t],r=0;for(let i of e)r+=i.attributes[t].count*n.itemSize;let i=n.array.constructor,a=new M(new i(r),n.itemSize,n.normalized);n.gpuType!==void 0&&(a.gpuType=n.gpuType),this.attrs.push(a),++this.a===this.names.length&&(this.a=0,this.next(4));return}case 4:{let t=this.names[this.a],n=this.attrs[this.a].array,r=Math.min(e.length,this.i+Em);for(let i=this.i;i<r;i++){let r=e[i].attributes[t];n.set(r.array,this.off),this.off+=r.count*r.itemSize}if(this.i=r,r<e.length)return;if(this.off=0,++this.a<this.names.length){this.i=0;return}this.box.makeEmpty(),this.next(5);return}case 5:{let e=this.position(),t=Math.min(e.count,this.i+Dm);for(let n=this.i;n<t;n++)this.box.expandByPoint(this.v.fromBufferAttribute(e,n));if(this.i=t,t<e.count)return;this.box.getCenter(this.center),this.next(6);return}case 6:{let t=this.position(),n=Math.min(t.count,this.i+Dm);for(let e=this.i;e<n;e++)this.maxSq=Math.max(this.maxSq,this.center.distanceToSquared(this.v.fromBufferAttribute(t,e)));if(this.i=n,n<t.count)return;let r=new L;this.names.forEach((e,t)=>r.setAttribute(e,this.attrs[t])),r.boundingSphere=new St(this.center.clone(),Math.sqrt(this.maxSq)),isNaN(r.boundingSphere.radius)&&console.error(`THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,r);for(let t of e)t.dispose();this.attrs=[],this.out=r,this.stage=7;return}case 7:return}}next(e){this.stage=e,this.i=0}position(){return this.attrs[this.names.indexOf(`position`)]}},km={tier:2,budget:1,reduced:!1,trees:null,snow:null};function Am(e){km.budget=e,km.tier=e<.6?0:e<.9?1:e<=1.001?2:3}function jm(e){return e[km.tier]}var Mm={rutSamples:[360,480,720,720],rutGap:[.9,.75,.6,.6],rutFar:[330,420,520,620],rutCoarse:[70,110,140,180],shards:[24,72,128,192],shivers:[0,4,4,4],streaks:[420,900,1700,2600],showLights:[1,2,3,4],hangEvery:[1/0,4.5,3,2.5],spindrift:[0,7,12,16]},Nm={tDepth:{value:null},uDepthNF:{value:new De(.3,5200,1/Math.log2(5201),0)},uProj:{value:new De(1,1,0,0)},uProjScale:{value:new kt(1,1)},uDepthTexel:{value:new kt(1,1)},uReproject:{value:new Xe},uViewToWorld:{value:new Xe}},Pm=`
uniform sampler2D tDepth;
uniform vec4 uDepthNF;
uniform vec4 uProj;
uniform vec2 uProjScale;
uniform vec2 uDepthTexel;

float linDepth(float d) { return uDepthNF.x * uDepthNF.y / (uDepthNF.y - d * (uDepthNF.y - uDepthNF.x)); }


float depthAt(vec2 uv) { return linDepth(texture2DLodEXT(tDepth, uv, 0.0).r); }

vec3 viewPos(vec2 uv, float lin) { return vec3(((uv * 2.0 - 1.0) * uProj.xy + uProj.zw) * lin, -lin); }

vec2 viewToUv(vec3 p) { return ((p.xy / -p.z) - uProj.zw) / uProj.xy * 0.5 + 0.5; }


float depthKey(float lin) { return clamp(log2(lin + 1.0) * uDepthNF.z, 0.0, 1.0); }
vec2 packKey(float k) { float v = k * 255.0; float hi = floor(v); return vec2(hi / 255.0, v - hi); }
float unpackKey(vec2 p) { return p.x + p.y / 255.0; }
`,Fm=new Xe,Im=new Xe,Lm=new Xe,Rm=!1,zm=new D;function Bm(e,t,n,r,i){let a=Nm,o=(i??e.projectionMatrix).elements;a.tDepth.value=t,a.uDepthNF.value.set(e.near,e.far,1/Math.log2(e.far+1),+!!t),a.uProj.value.set(1/o[0],1/o[5],o[8]/o[0],o[9]/o[5]),a.uProjScale.value.set(o[0],o[5]),a.uDepthTexel.value.set(1/Math.max(1,n),1/Math.max(1,r)),a.uViewToWorld.value.copy(e.matrixWorld),Fm.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),Rm||Im.copy(Fm),a.uReproject.value.multiplyMatrices(Im,e.matrixWorld)}function Vm(){return Im}function Hm(){Im.copy(Fm),Rm=!0}function Um(){return Rm}function Wm(e,t){if(!Rm)return 0;Lm.copy(e.matrixWorld).invert().premultiply(e.projectionMatrix);let n=0;for(let r=0;r<3;r++){zm.set(r===0?0:r===1?-4:4,-1.5,r===0?-6:-10).applyMatrix4(e.matrixWorld);let i=zm.x,a=zm.y,o=zm.z;zm.applyMatrix4(Lm);let s=zm.x,c=zm.y;zm.set(i,a,o).applyMatrix4(Im),n=Math.max(n,Math.hypot(s-zm.x,c-zm.y)*.5*t)}return n}var Gm=`
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`,Km=new Set;function qm(){return Promise.allSettled([...Km])}function Jm(){return Km.size>0}var Ym=class{constructor(t){e(this,`renderer`,void 0),e(this,`mesh`,void 0),e(this,`scene`,new Et),e(this,`cam`,new Je(-1,1,1,-1,0,1)),this.renderer=t;let n=new L;n.setAttribute(`position`,new M(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),this.mesh=new Le(n),this.mesh.frustumCulled=!1,this.scene.add(this.mesh)}draw(e,t){this.mesh.material=e,this.renderer.setRenderTarget(t),this.renderer.render(this.scene,this.cam)}compile(e,t){let n=this.compileAsync(e,t);Km.add(n);let r=()=>{Km.delete(n)};n.then(r,r)}compileAsync(e,t){this.mesh.material=e;let n=this.renderer.getRenderTarget();this.renderer.setRenderTarget(t);let r=this.renderer.compileAsync(this.scene,this.cam);return this.renderer.setRenderTarget(n),r}},Xm={pushed:0,strength:0,pos:new D,color:new R(1,1,1),radius:4};function Zm(){Xm.pushed=0,Xm.strength=0}function Qm(e,t,n,r,i,a,o,s=4){let c=Xm;c.pushed++,!(o<=c.strength)&&(c.strength=o,c.pos.set(e,t,n),c.color.setRGB(r,i,a),c.radius=s)}var $m=`
precision highp float;
${Pm}
uniform sampler2D tScene;


uniform vec4 uSrc;

uniform vec2 uLum;
varying vec2 vUv;
float open(vec2 uv) {
uv = clamp(uv, vec2(0.001), vec2(0.999));
float raw = texture2D(tDepth, uv).r;
float past = uSrc.z <= 0.0 ? step(1.0, raw) : step(uSrc.z, linDepth(raw));
if (past <= 0.0) return 0.0;
return smoothstep(uLum.x, uLum.y, dot(texture2D(tScene, uv).rgb, vec3(0.2126, 0.7152, 0.0722)));
}
void main() {
vec2 toS = (uSrc.xy - vUv) * (uSrc.w / float(TAPS));
float acc = 0.0;
for (int i = 0; i < TAPS; i++) acc += open(vUv + toS * (float(i) + 0.5));
gl_FragColor = vec4(acc / float(TAPS));
}
`,eh=`
precision highp float;
uniform sampler2D tSrc;
uniform vec4 uSrc;
varying vec2 vUv;
void main() {
vec2 toS = (uSrc.xy - vUv) * (uSrc.w / float(TAPS));
float acc = 0.0;
for (int i = 0; i < TAPS; i++) acc += texture2D(tSrc, clamp(vUv + toS * float(i), vec2(0.001), vec2(0.999))).r;
gl_FragColor = vec4(acc / float(TAPS));
}
`,th={tShaftSun:{value:null},tShaftPlace:{value:null},uShaftSun:{value:new De(.5,.8,0,0)},uShaftPlace:{value:new De(.5,.5,0,0)},uShaftPlaceColor:{value:new R(1,1,1)},uShaftAir:{value:42}},nh=`
uniform sampler2D tShaftSun;
uniform sampler2D tShaftPlace;
uniform vec4 uShaftSun;
uniform vec4 uShaftPlace;
uniform vec3 uShaftPlaceColor;
uniform float uShaftAir;



vec3 pipeShaft(sampler2D t, vec4 src, vec3 color, vec2 uv, float lin) {
vec2 toS = src.xy - uv;
float dS = length(toS * vec2(uAspect, 1.0));
if (dS >= 1.05) return vec3(0.0);
float acc = texture2D(t, uv).r;
float ang = atan(toS.y, toS.x * uAspect);
float grain = 0.4 + 0.6 * vnoise(vec2(ang * 11.0 + uTime * 0.03, 1.7)) * vnoise(vec2(ang * 23.0 + 4.0 - uTime * 0.05, 3.1)) * 2.0;
float fall = (exp(-dS * 2.5) + 0.14 * exp(-dS * 0.9)) * (1.0 - smoothstep(0.7, 1.05, dS));

float reach = src.w > 0.0 ? min(lin, src.w) : lin;



float air = 1.0 - exp(-max(reach - 10.0, 0.0) / uShaftAir);
return color * (acc * grain * fall * air * src.z);
}
vec3 pipeShafts(vec2 uv, vec3 sunColor) {
if (uShaftSun.z + uShaftPlace.z <= 0.001) return vec3(0.0);
float raw = texture2D(tDepth, uv).r;
float lin = raw >= 1.0 ? 4000.0 : linDepth(raw);
vec3 sum = vec3(0.0);
if (uShaftSun.z > 0.001) sum += pipeShaft(tShaftSun, uShaftSun, mix(sunColor, vec3(1.0, 0.7, 0.4), 0.5), uv, lin) * 1.15;
if (uShaftPlace.z > 0.001) sum += pipeShaft(tShaftPlace, uShaftPlace, uShaftPlaceColor, uv, lin) * 1.15;
return sum;
}
`,rh=new D,ih=class{constructor(t){e(this,`quad`,void 0),e(this,`rts`,[]),e(this,`march`,void 0),e(this,`spread`,void 0),e(this,`taps`,0),e(this,`div`,4),e(this,`w`,2),e(this,`h`,2),e(this,`fw`,2),e(this,`fh`,2),this.quad=t,this.march=new ze({vertexShader:Gm,fragmentShader:$m,defines:{TAPS:6},uniforms:{tDepth:Nm.tDepth,uDepthNF:Nm.uDepthNF,tScene:{value:null},uSrc:{value:new De},uLum:{value:new kt(.45,1.3)}},depthTest:!1,depthWrite:!1}),this.spread=new ze({vertexShader:Gm,fragmentShader:eh,defines:{TAPS:6},uniforms:{tSrc:{value:null},uSrc:{value:new De}},depthTest:!1,depthWrite:!1})}target(e){let t=this.rts[e];return t||(t=new Te(this.w,this.h,{format:pt,type:Qe,minFilter:je,magFilter:je,depthBuffer:!1,stencilBuffer:!1,generateMipmaps:!1}),t.texture.name=`shafts-`+e,this.rts[e]=t),t}configure(e,t){if(e===this.taps&&t===this.div)return;let n=t!==this.div;this.taps=e,this.div=t,e>0&&(this.march.defines={TAPS:e},this.spread.defines={TAPS:e},this.march.needsUpdate=this.spread.needsUpdate=!0,this.quad.compile(this.march,this.target(0)),this.quad.compile(this.spread,this.target(1))),n&&this.setSize(this.fw,this.fh)}setSize(e,t){this.fw=e,this.fh=t,this.w=Math.max(1,Math.ceil(e/this.div)),this.h=Math.max(1,Math.ceil(t/this.div));for(let e of this.rts)e?.setSize(this.w,this.h)}one(e,t,n,r,i,a,o){let s=this.target(e*2),c=this.target(e*2+1),l=this.march.uniforms;l.tScene.value=t,l.uSrc.value.set(n,r,i,.25),l.uLum.value.set(a,o),this.quad.draw(this.march,s);let u=this.spread.uniforms;return u.tSrc.value=s.texture,u.uSrc.value.set(n,r,i,.9),this.quad.draw(this.spread,c),c.texture}render(e,t,n,r){let i=th,a=0;r>.001?(i.tShaftSun.value=this.one(0,e,n.x,n.y,0,.45,1.3),i.uShaftSun.value.set(n.x,n.y,r,0),a++):i.uShaftSun.value.z=0;let o=Xm,s=0,c=0;if(o.strength>.001&&(c=-rh.copy(o.pos).applyMatrix4(t.matrixWorldInverse).z,c>.5)){rh.copy(o.pos).project(t);let e=Math.max(Math.abs(rh.x),Math.abs(rh.y));s=o.strength*(1-Math.max(0,Math.min(1,(e-1)/.35)))}if(s>.001){let t=rh.x*.5+.5,n=rh.y*.5+.5,r=Math.max(.5,c-o.radius);i.tShaftPlace.value=this.one(1,e,t,n,r,.25,.9),i.uShaftPlace.value.set(t,n,s,c),i.uShaftPlaceColor.value.copy(o.color),a++}else i.uShaftPlace.value.z=0;return a}rest(){th.uShaftSun.value.z=0,th.uShaftPlace.value.z=0}dispose(){for(let e of this.rts)e?.dispose();this.march.dispose(),this.spread.dispose()}},ah=new Set([`start`,`cruise`,`benches`,`switchbacks`,`street`,`bridge`,`tunnel`,`finish`]),oh=(e,t,n)=>{let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)};function sh(e,t){let n=e.section(t),r=+!!ah.has(n.kind),i=n.prev?+!!ah.has(n.prev.kind):r,a=i+(r-i)*oh(n.z0,n.z0+28,t);for(let e of n.ledges)e.kind===`leap`&&t>e.foot&&(a=Math.max(a,oh(e.foot,e.land0,t)*(1-oh(e.land1-24,e.land1,t))));return a}function ch(e,t,n){if(e.kit?.id===`oldrun`)return e.surface(t,n)===f?.85:2;if(e.surface(t,n).ice)return 2;let r=oh(-1.5,.5,e.edgeExcess(t,n));return sh(e,n)*(1-r)}var lh=(e,t,n)=>{let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)},uh=(e,t)=>e.section(t).kind,dh=40,fh=[12,16,22,30,42,58,80,110],ph=[11.5,13,14.5,16,18,20,22,24.5,27,30,34,38,42,47,52,58,66,74,80,92,110],mh=10.5;function hh(e,t,n,r){if(n<=10.5)return r[0]=0,r[1]=0,r;let i=Math.min(1,(n-mh)/11.5),a=i*i*(3-2*i),o=e*.906+t*.423,s=-e*.423+t*.906,c=Ma(o*.02,s*.02,7)*3.2,l=Ma(s*.07+c,o*.02,3)*.7+Ma(s*.15+c,o*.05,5)*.3,u=Math.max(0,l-.3)/.7,d=u*u,f=Math.exp(-((n-13)*(n-13))/10)*Ma(e*.3,t*.22,11);return r[0]=a*(d*1.7+.3*Ma(e*.06,t*.06,13))+f*.45*Math.min(1,(n-mh)*.6),r[1]=a*u,r}function gh(e,t,n,r){e.fill(r,t,t+n)}function _h(e,t,n){return e*(1-n*lh(29,39,t))-n*X_(t)}function vh(e,t){let n=e.params.halfWidthStart+2.6,r=n+10,i=Math.ceil(r*2/(e.kit?.id===`oldrun`?Math.min(t.inner,1.05):t.inner)),a=[];for(let e of t.reach>60?ph:fh)e>10&&e<=t.reach&&a.push(-(n+e),n+e);for(let e=0;e<=i;e++)a.push(-r+e*r*2/i);if(e.kit?.id===`gablefall`)for(let e of va())a.push(-e,e);return a.sort((e,t)=>e-t),a}function yh(e,t,n){let r=t*64,i=r+64,a=new Set;for(let e=r;e<=i+1e-6;e+=n.row)a.add(Math.min(e,i));a.add(i);for(let n=t-2;n<=t;n++){if(n<0)continue;let t=e.zones(n);for(let e of t.ramps)for(let t=e.z-.5;t<=e.z+e.len+2.9;t+=.45)t>r&&t<i&&a.add(t);for(let e of t.drops)for(let t=e.z-1;t<=e.z+e.len+2;t+=.6)t>r&&t<i&&a.add(t);for(let e of t.moguls)for(let t=e.z0;t<=e.z1;t+=.8)t>r&&t<i&&a.add(t)}return ya(e,r,i,a),[...a].sort((e,t)=>e-t)}var bh=class{constructor(t,n,r,i=null){e(this,`course`,void 0),e(this,`index`,void 0),e(this,`ov`,void 0),e(this,`zRows`,void 0),e(this,`offs`,void 0),e(this,`pos`,void 0),e(this,`nrm`,void 0),e(this,`edge`,void 0),e(this,`ice`,void 0),e(this,`kick`,void 0),e(this,`snow`,void 0),e(this,`rock`,void 0),e(this,`paint`,void 0),e(this,`groom`,void 0),e(this,`track`,void 0),e(this,`gnd`,void 0),e(this,`cliff`,void 0),e(this,`town`,void 0),e(this,`ramps`,[]),e(this,`drift`,[0,0]),e(this,`row`,0),this.course=t,this.index=n,this.ov=i,this.zRows=yh(t,n,r),this.offs=vh(t,r);let a=this.zRows.length*this.offs.length;this.pos=new Float32Array(a*3),this.nrm=new Float32Array(a*3),this.edge=new Float32Array(a),this.ice=new Float32Array(a),this.kick=new Float32Array(a*4),this.snow=new Float32Array(a*2),this.rock=new Float32Array(a*4),this.paint=new Float32Array(a*4),this.groom=new Float32Array(a),this.track=t.kit?.id===`oldrun`?new Float32Array(a*4):null,this.gnd=Za(t),this.cliff=t.kit?.id===`gullhaven`,this.town=t.kit?.id===`gablefall`}get done(){return this.row>=this.zRows.length}step(e){let t=this.course,n=this.offs.length,i=.25;for(;this.row<this.zRows.length;){let a=this.zRows[this.row],o=t.centerX(a),s=t.halfWidth(a),c=t.shapeAt(a),u=c.wall,d=c.ridge,p=c.fall,m=c.limit,h=Pa(u),g=t.pipeK(a),y=h>0?h*(u+16)*(1-g):0,b=this.town?xa(t,a):Aa(.3,.7,c.ice),x=t.biome===`blossom`&&uh(t,a)===`terraces`,S=t.baseY(a),C=t.section(a),w=C.z0+C.blend,T=C.kind===`treerun`?Aa(C.z0+C.blend*.3,w,a)*(1-Aa(C.z1-24,C.z1,a)):0,E=La(t,a,1),D=E?t.baseY(E.z):0,O=0;for(let e of C.ledges)e.kind===`leap`&&a>e.foot&&(O=Aa(e.foot,e.land0,a)*(1-Aa(e.land1-24,e.land1,a)));let k=d>=1.6?t.altX(a):null,A=k===null?0:Aa(1.6,2.4,d),ee=Ra(t,a),te=Math.floor(a/16)*16,ne=te+16,re=ee?t.centerX(te):0,ie=ee?t.centerX(ne):0,ae=!1,oe=Math.floor(a/64);for(let e=oe-1;e<=oe&&!ae;e++)if(!(e<0))for(let n of t.zones(e).ice)Math.abs(a-n.z)<n.rz&&(ae=!0);let se=this.ramps;se.length=0;for(let e=oe-2;e<=oe;e++)if(!(e<0))for(let n of t.zones(e).ramps)a>n.z-.6&&a<n.z+n.len+3&&se.push(n);let ce=this.ov?this.ov.fall(a,-1):0,le=this.ov?this.ov.fall(a,1):0,ue=this.ov?this.ov.compose:null,de=ue?ue.shaped(a,-1):0,fe=ue?ue.shaped(a,1):0,pe=ue&&de>0&&ue.kindAt(a,-1)===`wall`?de:0,me=ue&&fe>0&&ue.kindAt(a,1)===`wall`?fe:0,he=this.row*n;gh(this.groom,he,n,sh(t,a));let ge=this.track,_e=1,ve=0,ye=0,be=0;if(ge){let e=v(t,a);_e=Math.sqrt(1+e.p*e.p);let n=(_+.65*r)*_e;ve=+(t.surface(o-n,a)===l),ye=+(t.surface(o+n,a)===l),be=+(t.surface(o,a)===f)}let xe=this.gnd,Se=this.town?ba(t,a):0;for(let e=0;e<n;e++){let n=o+this.offs[e],c=Math.abs(this.offs[e])-s,l=this.offs[e],f=l<0?-1:1,v=xe(n,a),C=v,w=xe(n+i,a),oe=xe(n,a+i);if(ge){let e=Math.abs(l)/_e;ge[he*4]=(e-_)/r,ge[he*4+1]=f<0?ve:ye,ge[he*4+2]=be,ge[he*4+3]=f*e}let Ce=(w-v)/i,j=(oe-v)/i,we=Ce,Te=j;this.snow[he*2]=l;let Ee=this.cliff&&f>0&&c>.6;if(c>10.5&&!Ee&&!this.town){let r=hh(n,a,c,this.drift)[0];this.snow[he*2+1]=this.drift[1];let o=hh(n+i,a,t.edgeExcess(n+i,a),this.drift)[0],s=hh(n,a+i,t.edgeExcess(n,a+i),this.drift)[0],l=this.offs[e]<0?ce:le,u=(1-(this.offs[e]<0?de:fe))*(g>0?1-g*(1-Aa(m,m+4,c)):1);u<1&&(r*=u,o*=u,s*=u),l>0&&c>24&&(r=_h(r,c,l),o=_h(o,t.edgeExcess(n+i,a),l),s=_h(s,t.edgeExcess(n,a+i),l)),we=(w+o-C-r)/i,Te=(oe+s-C-r)/i,C+=r}else this.snow[he*2+1]=0;if(ee&&c>24){let e=t.ground(re+l,te),n=t.ground(ie+l,ne),r=Aa(24,44,c);C+=(e+(n-e)*(a-te)/16-v)*r,Te+=((n-e)/16-Te)*r}if(h>0&&c>m){let e=Ia(a,c,f,h,m);we+=(Ia(a,t.edgeExcess(n+i,a),f,h,m)-e)/i,Te+=(Ia(a+i,t.edgeExcess(n,a+i),f,h,m)-e)/i,C+=e}let De=0;if(ue&&(f<0?de:fe)>0&&c>m){let e=ue.delta(n,a,v);we+=(ue.delta(n+i,a,w)-e)/i,Te+=(ue.delta(n,a+i,oe)-e)/i,C+=e,De=ue.rock(n,a)}this.pos[he*3]=n,this.pos[he*3+1]=C,this.pos[he*3+2]=-a;let Oe=1/Math.sqrt(we*we+1+Te*Te);this.nrm[he*3]=-we*Oe,this.nrm[he*3+1]=Oe,this.nrm[he*3+2]=Te*Oe,this.edge[he]=c,this.ice[he]=ae&&b===0&&t.surface(n,a).ice?1:0;let ke=g>0&&c>0?g*Aa(.4,5,c)*(1-Aa(m,m+1.5,c)):0;ke>0&&(this.ice[he]=t.biome===`glacier`?2*ke:-ke);let Ae=he*4;this.kick[Ae]=0,this.kick[Ae+1]=-1,this.kick[Ae+2]=0,this.kick[Ae+3]=-10;for(let e of se){let t=Math.abs(n-e.x);if(t>e.w*.5+1.6)continue;let r=Math.max(0,Math.min(1,(t-e.w*.5)/1.4));this.kick[Ae]=1-r*r*(3-2*r),this.kick[Ae+1]=(a-e.z)/e.len,this.kick[Ae+2]=n-e.x,this.kick[Ae+3]=a-e.z-e.len;break}let je=he*4;this.rock[je]=ge||this.town?0:Math.max(eo(d,u,p,m,c,l,Ce,j,a,this.kick[Ae]>0),De,Ee?Aa(.7,1.5,Math.sqrt(we*we+Te*Te)):0)*(g>0?1-g*(1-Aa(m-.6,m+1.4,c)):1),this.rock[je+1]=E?C-D:C-S,this.rock[je+2]=E?n:a,this.rock[je+3]=Math.max(y,c>0?(f<0?pe:me)*dh:0),this.paint[je]=x&&b===0?-Aa(.4,1.6,c)*(1-Aa(8.5,11,c))*(1-Aa(.05,.16,Math.abs(j)))*(1-Aa(.06,.2,Math.abs(Ce))):b,this.paint[je+1]=k===null?0:A*(1-Aa(2.3,3.1,Math.abs(n-k))),this.paint[je+2]=O,this.paint[je+3]=this.town?Se>0&&v-S<.25?Se*Sa(Math.abs(l)):0:T,this.town&&(this.groom[he]=Math.max(this.paint[je+3],this.groom[he])),he++}if(this.row++,performance.now()>e)return}}geometry(){let e=this.zRows.length,t=this.offs.length,n=new Uint32Array((e-1)*(t-1)*6),r=0;for(let i=0;i<e-1;i++)for(let e=0;e<t-1;e++){let a=i*t+e,o=a+1,s=a+t,c=s+1;n[r++]=a,n[r++]=o,n[r++]=s,n[r++]=o,n[r++]=c,n[r++]=s}let i=new L;return i.setAttribute(`position`,new M(this.pos,3)),i.setAttribute(`normal`,new M(this.nrm,3)),i.setAttribute(`aEdge`,new M(this.edge,1)),i.setAttribute(`aIce`,new M(this.ice,1)),i.setAttribute(`aKick`,new M(this.kick,4)),i.setAttribute(`aSnow`,new M(this.snow,2)),i.setAttribute(`aRock`,new M(this.rock,4)),i.setAttribute(`aPaint`,new M(this.paint,4)),i.setAttribute(`aGroom`,new M(this.groom,1)),this.track&&i.setAttribute(`aTrack`,new M(this.track,4)),this.town&&(i.userData.street=!0),i.setIndex(new M(n,1)),i.computeBoundingSphere(),i.computeBoundingBox(),i}},xh=-2,Sh=4;function Ch(e,t,n,r=null){let i=new bh(e,t,n,r);return i.step(1/0),i.geometry()}var wh=class{constructor(t,n,r){e(this,`course`,void 0),e(this,`detail`,void 0),e(this,`shadows`,void 0),e(this,`root`,new ct),e(this,`material`,void 0),e(this,`trackMat`,null),e(this,`streetMat`,null),e(this,`meshes`,new Map),e(this,`job`,null),e(this,`fogCourse`,null),e(this,`budgetMs`,2.5),e(this,`overlooks`,null),e(this,`plan`,null),e(this,`standIn`,null),e(this,`startKept`,new Map),e(this,`startJob`,null),e(this,`groundLights`,(e,t,n)=>{let r=this.course,i=r.biome;if(i===`alpine`)return;let a=-n,o=V.uTime.value;for(let e=0;e<2;e++){let t=r.section(e===0?a:a+80);if(e===1&&t===r.section(a))break;if(t.kind===`ravine`||t.kind===`tunnel`){let e=i===`volcanic`?24:i===`glacier`?28:21;if(i===`blossom`&&t.kind!==`tunnel`)continue;let n=Math.max(t.z0+t.blend*.6,a-30),s=Math.min(t.z1-6,a+84);for(let a=Math.ceil(n/e);a*e<=s;a++){let n=a*e,s=a%2==0?-1:1,c=r.centerX(n)+s*(r.halfWidth(n)+(i===`blossom`?1.6:2.6)),l=r.ground(c,n);if(i===`volcanic`){let e=.8+.2*Math.sin(o*1.1+a*2.3),t=this.detail.reach<=60;Ss(c,l+1.3,-n,1,t?.2:.3,t?.04:.07,t?10:15,(t?.85:1.35)*e)}else i===`glacier`?Ss(c,l+1.6,-n,.16,.7,1,11,t.kind===`tunnel`?.7:.5):Ss(c,l+1.5,-n,1,.62,.3,11,.9)}}if(i===`volcanic`&&t.kind===`leap`)for(let e of t.ledges){if(e.kind!==`leap`)continue;let t=(e.z+e.land0)/2;if(Math.abs(t-a)>190)continue;let n=r.centerX(t);Ss(n,r.ground(n,t)+3,-t,1,.34,.08,85,.8+.1*Math.sin(o*.9))}}}),e(this,`kitStandIns`,new Map),e(this,`low`,!1),e(this,`lite`,!1),e(this,`unbuilt`,!0),this.course=t,this.detail=n,this.shadows=r,this.material=yc(),this.root.name=`terrain`,bs(this.groundLights)}setCourse(e){e!==this.course&&(this.course=e,this.clear())}prepare(){let e=this.course.kit?.id,t=e===`oldrun`?this.trackMat??(this.trackMat=yc(!0,!1,this.low,this.lite)):e===`gablefall`?this.streetMat??(this.streetMat=yc(!1,!0,this.low,this.lite)):this.material;if(!this.standIn){let e=new L;e.setAttribute(`position`,new M(new Float32Array(3),3)),e.setAttribute(`normal`,new M(new Float32Array([0,1,0]),3)),this.standIn=new Le(e,t),this.standIn.name=`terrain stand-in`,this.standIn.visible=!1,this.standIn.frustumCulled=!1,this.standIn.matrixAutoUpdate=!1,this.root.add(this.standIn)}this.standIn.material=t,this.standIn.receiveShadow=this.shadows}get standInMesh(){return this.standIn}kitStandIn(e){if(e===this.course.kit?.id)return null;let t=e===`oldrun`?this.trackMat??(this.trackMat=yc(!0,!1,this.low,this.lite)):e===`gablefall`?this.streetMat??(this.streetMat=yc(!1,!0,this.low,this.lite)):null;if(!t)return null;let n=this.kitStandIns.get(e);if(!n){let r=new L;r.setAttribute(`position`,new M(new Float32Array(3),3)),r.setAttribute(`normal`,new M(new Float32Array([0,1,0]),3)),n=new Le(r,t),n.frustumCulled=!1,this.kitStandIns.set(e,n)}return n.material=t,n.receiveShadow=this.shadows,n}setSnowLow(e){e!==this.low&&(this.low=e,this.snowDefines())}setSnowLite(e){e!==this.lite&&(this.lite=e,this.snowDefines())}snowDefines(){for(let e of[this.material,this.trackMat,this.streetMat]){if(!e)continue;let t=+!!this.low,n=!this.low&&this.lite?1:0;((e.defines.SNOW_LOW??0)!==t||(e.defines.SNOW_LITE??0)!==n)&&(t?e.defines.SNOW_LOW=1:delete e.defines.SNOW_LOW,n?e.defines.SNOW_LITE=1:delete e.defines.SNOW_LITE,e.userData.compileCost=t||n?3:7,e.needsUpdate=!0)}}fullStandIn(){let e=this.course.kit?.id,t=new L;t.setAttribute(`position`,new M(new Float32Array(3),3)),t.setAttribute(`normal`,new M(new Float32Array([0,1,0]),3));let n=new Le(t,yc(e===`oldrun`,e===`gablefall`,!1,!1));return n.frustumCulled=!1,n.receiveShadow=this.shadows,n}get building(){return this.unbuilt}setDetail(e,t){this.detail=e,this.shadows=t,this.clear()}clear(){for(let e of this.meshes.values())e.geometry.dispose(),this.root.remove(e);this.meshes.clear(),this.job=null,this.unbuilt=!0;for(let e of this.startKept.values())e.dispose();this.startKept.clear(),this.startJob=null}fitFogFloor(e){let t=Math.max(0,e+1)*64,n=t+256,r=this.course.baseY(t),i=(this.course.baseY(n)-r)/(n-t),a=r-i*t,o=V.uFogFloor.value;Math.abs(o.x-a)>25||this.fogCourse!==this.course?o.set(a,-i):o.set(o.x+(a-o.x)*.04,o.y+(-i-o.y)*.04),this.fogCourse=this.course}update(e,t){this.syncPlan(),this.fitFogFloor(e);for(let[n,r]of this.meshes)(n<e-1||n>t+1)&&(n>=xh&&n<=Sh&&!this.startKept.has(n)?this.startKept.set(n,r.geometry):r.geometry.dispose(),this.root.remove(r),this.meshes.delete(n));this.job&&(this.job.index<e-1||this.job.index>t+1||this.job.course!==this.course)&&(this.job=null);let n=performance.now()+this.budgetMs;for(;performance.now()<n;){if(!this.job){let n=-1;for(let r=Math.max(-2,e);r<=t;r++)if(!this.meshes.has(r)){n=r;break}if(n<0){this.unbuilt=!1;return}if(this.takeStart(n))continue;this.job=new bh(this.course,n,this.detail,this.plan)}this.job.step(n),this.job.done&&(this.add(this.job.index,this.job.geometry()),this.job=null)}this.unbuilt=!0}prime(e,t){this.syncPlan();for(let n=Math.max(-2,e);n<=t;n++)this.meshes.has(n)||(this.job?.index===n&&(this.job=null),!this.takeStart(n)&&this.add(n,Ch(this.course,n,this.detail,this.plan)))}takeStart(e){let t=this.startKept.get(e);return t?(this.startKept.delete(e),this.startJob?.index===e&&(this.startJob=null),this.add(e,t),!0):!1}prepareStart(e){this.syncPlan();for(let t=xh;t<=Sh;t++){if(this.meshes.has(t)||this.startKept.has(t))continue;if(performance.now()>=e)return!1;let n=this.startJob?.index===t&&this.startJob.course===this.course?this.startJob:this.startJob=new bh(this.course,t,this.detail,this.plan);if(n.step(e),!n.done)return!1;this.startKept.set(t,n.geometry()),this.startJob=null}return!0}syncPlan(){let e=this.overlooks,t=e&&e.open&&e.plan.course===this.course?e.plan:null;t!==this.plan&&(this.plan=t,this.clear())}add(e,t){let n=t.getAttribute(`aTrack`)!==void 0;n&&!this.trackMat&&(this.trackMat=yc(!0,!1,this.low,this.lite));let r=t.userData.street===!0;r&&!this.streetMat&&(this.streetMat=yc(!1,!0,this.low,this.lite));let i=new Le(t,n?this.trackMat:r?this.streetMat:this.material);i.receiveShadow=this.shadows,i.matrixAutoUpdate=!1,i.updateMatrix(),this.root.add(i),this.meshes.set(e,i)}},Th=420,Eh=new R(1,.56,.24),Dh=180;function Oh(e=!1){return new ze({defines:e?{NEAR_FADE:1}:{},uniforms:{uK:{value:1},uFogNear:V.uFogNear,uFogFar:V.uFogFar},vertexShader:`
attribute vec3 color;
varying vec3 vC;
varying vec3 vW;
void main() {
vC = color;
vec4 w = modelMatrix * vec4(position, 1.0);
vW = w.xyz;
gl_Position = projectionMatrix * viewMatrix * w;
}
`,fragmentShader:`
uniform float uK;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vC;
varying vec3 vW;
void main() {
float fog = 1.0 - 0.8 * smoothstep(uFogNear, uFogFar, length(vW - cameraPosition));
#ifdef NEAR_FADE
fog *= smoothstep(6.0, 30.0, length(vW - cameraPosition));
#endif
gl_FragColor = vec4(max(vC, 0.0) * uK * fog, 1.0);
#include <colorspace_fragment>
}
`,transparent:!0,blending:2,depthWrite:!1,side:2})}function kh(e){return new ze({defines:e?{LAVA_LOW:1}:{},uniforms:{uFlow:{value:0},uFog:V.uFog,uFogNear:V.uFogNear,uFogFar:V.uFogFar,uFocus:V.uFocus},vertexShader:`
attribute float aHeat;
attribute float aCover;
varying float vHeat;
varying float vCover;
varying vec3 vW;
void main() {
vHeat = aHeat;
vCover = aCover;
vec4 w = modelMatrix * vec4(position, 1.0);
vW = w.xyz;
gl_Position = projectionMatrix * viewMatrix * w;
}
`,fragmentShader:`
uniform float uFlow;
uniform vec3 uFog;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uFocus;
varying float vHeat;
varying float vCover;
varying vec3 vW;
vec2 hash2(vec2 p) {
p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
return fract(sin(p) * 43758.5453);
}
float vn(vec2 p) {
vec2 i = floor(p);
vec2 f = fract(p);
f = f * f * (3.0 - 2.0 * f);
return mix(mix(hash2(i).x, hash2(i + vec2(1.0, 0.0)).x, f.x), mix(hash2(i + vec2(0.0, 1.0)).x, hash2(i + vec2(1.0, 1.0)).x, f.x), f.y);
}
void main() {
float heat = clamp(vHeat, 0.0, 1.0);

heat = clamp(heat * (0.55 + 0.8 * vn(vW.xz * 0.045 + 3.7)), 0.0, 1.0);

vec2 p = vec2(vW.x, vW.z + vW.y * 0.6) * 0.21;

vec3 crust = mix(vec3(0.065, 0.03, 0.032), vec3(0.2, 0.035, 0.012), heat * heat * 0.6);
#ifdef LAVA_LOW



p += (vec2(vn(p * 0.31 + 1.3), vn(p * 0.31 + 8.7)) - 0.5) * 1.3;
vec2 n = floor(p);
vec2 f = fract(p);
float f1 = 8.0;
float f2 = 8.0;
float id = 0.0;
for (int j = -1; j <= 1; j++) {
for (int i = -1; i <= 1; i++) {
vec2 g = vec2(float(i), float(j));
vec2 o = hash2(n + g);
vec2 r = g + o - f;
float d = dot(r, r);
if (d < f1) { f2 = f1; f1 = d; id = o.x; } else if (d < f2) { f2 = d; }
}
}
float edge = sqrt(f2) - sqrt(f1);


float ln = vn(p * 0.9 + 11.0) * 0.55 + vn(p * 0.3 + 4.0) * 0.45;
float live = smoothstep(0.52, 0.8, ln + heat * 0.6 - 0.1);
float pool = step(1.0 - 0.3 * heat * heat, id);
float hot = max(step(edge, mix(0.04, 0.2, heat * heat)), pool);

vec3 fire = mix(vec3(1.05, 0.14, 0.03), vec3(1.5, 0.36, 0.05), heat);
vec3 seam = mix(vec3(0.28, 0.03, 0.008), fire, max(live, pool));
vec3 col = mix(crust * (0.5 + 0.45 * id), seam, hot);
#else
p.y += uFlow * 0.16;

p += (vec2(vn(p * 0.31 + 1.3), vn(p * 0.31 + 8.7)) - 0.5) * 1.3;
vec2 n = floor(p);
vec2 f = fract(p);
float md = 8.0;
vec2 mr = vec2(0.0);
float id = 0.0;
for (int j = -1; j <= 1; j++) {
for (int i = -1; i <= 1; i++) {
vec2 g = vec2(float(i), float(j));
vec2 o = hash2(n + g);
vec2 r = g + o - f;
float d = dot(r, r);
if (d < md) { md = d; mr = r; id = o.x; }
}
}

float ed = 8.0;
for (int j = -1; j <= 1; j++) {
for (int i = -1; i <= 1; i++) {
vec2 g = vec2(float(i), float(j));
vec2 r = g + hash2(n + g) - f;
vec2 dr = r - mr;
float l2 = dot(dr, dr);
if (l2 > 0.0001) ed = min(ed, dot(0.5 * (mr + r), dr * inversesqrt(l2)));
}
}
float breathe = 0.85 + 0.15 * sin(uFlow * 0.7 + id * 6.28);


float w = mix(0.03, 0.3, heat * heat) * (0.6 + 0.8 * vn(p * 0.7 + 3.1)) * breathe;
float gone = step(1.0 - 0.32 * heat * heat * heat, id);


gone *= smoothstep(8.0, 18.0, length(vW - cameraPosition));
float crack = max(1.0 - smoothstep(w * 0.55, w, ed), gone);



float ln = vn(p * 0.9 + 11.0) * 0.55 + vn(p * 0.3 + 4.0) * 0.45;
float live = max(smoothstep(0.52, 0.82, ln + heat * 0.6 - 0.1), gone);


float nearL = 1.0 - smoothstep(6.0, 22.0, length(vW - cameraPosition));
live = max(live, nearL * smoothstep(0.35, 0.6, ln));


float streak = vn(vec2(vW.x * 0.5, (vW.z + vW.y * 0.6) * 0.07 + uFlow * 0.05));
vec3 melt = mix(vec3(0.95, 0.13, 0.02), vec3(1.75, 0.5, 0.07), smoothstep(0.15, 0.85, streak * 0.75 + heat * 0.45));
melt = mix(melt, vec3(2.7, 1.3, 0.3), smoothstep(0.72, 1.0, streak) * heat * 0.8);

float core = max(1.0 - smoothstep(0.0, w * 0.45, ed), gone);

vec3 seam = mix(vec3(0.5, 0.05, 0.012), melt * mix(0.5, 1.0, smoothstep(0.25, 0.7, heat)), core * live);
seam *= mix(0.28, 1.0, live);

float halo = (1.0 - smoothstep(w, w + 0.14 + 0.12 * heat, ed)) * live;
vec3 raft = mix(crust * (0.6 + 0.8 * id), vec3(0.4, 0.05, 0.012), halo * 0.6);
vec3 col = mix(raft, seam, crack);
#endif

if (vCover < 0.999 && vCover < 0.22 + 0.6 * id) discard;

vec2 dq = (vW.xz - uFocus.xz) * vec2(1.0, 0.8);
float hgt = max(uFocus.y - vW.y, 0.0);
float rad = 1.2 + hgt * 0.12;
col *= 1.0 - (1.0 - smoothstep(rad * 0.45, rad, length(dq))) * 0.8 / (1.0 + hgt * 0.05) * step(hgt, 60.0);
float fog = smoothstep(uFogNear, uFogFar, length(vW - cameraPosition));

gl_FragColor = vec4(mix(col, uFog, fog * 0.35), 1.0);
#include <colorspace_fragment>
}
`,side:2,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2})}function Ah(){return new ze({uniforms:{uFlow:{value:0},uFogNear:V.uFogNear,uFogFar:V.uFogFar},vertexShader:`
attribute vec3 aBase;
attribute vec3 aSeed;
uniform float uFlow;
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vUv;
varying float vA;
void main() {
float t = fract(uFlow * (0.035 + 0.04 * aSeed.y) + aSeed.x);
float rise = t * (26.0 + 22.0 * aSeed.z);
vec3 c = aBase + vec3(sin(t * 9.0 + aSeed.x * 40.0) * (1.0 + 3.0 * t), rise, cos(t * 7.0 + aSeed.y * 31.0) * (1.0 + 2.0 * t));
float size = (0.1 + 0.2 * aSeed.z) * (1.0 - 0.5 * t);
vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
float dist = length(c - cameraPosition);

size = max(size, dist * 0.0016);
vec3 w = c + (right * position.x + up * position.y) * size;
vUv = position.xy;
float tw = 0.65 + 0.35 * sin(uFlow * (5.0 + 6.0 * aSeed.y) + aSeed.x * 60.0);
vA = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.6, 1.0, t)) * tw * (1.0 - 0.7 * smoothstep(uFogNear, uFogFar, dist));
gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
`,fragmentShader:`
varying vec2 vUv;
varying float vA;
void main() {
float r = dot(vUv, vUv);
float a = (1.0 - smoothstep(0.15, 1.0, r)) * vA;
gl_FragColor = vec4(vec3(3.2, 1.25, 0.28) * a, 1.0);
#include <colorspace_fragment>
}
`,transparent:!0,blending:2,depthWrite:!1})}function jh(e,t){let n=(Math.imul(e|0,2654435761)^Math.imul(t|0,2246822507))>>>0;return n=Math.imul(n^n>>>15,739982445)>>>0,n=Math.imul(n^n>>>12,695872825)>>>0,((n^n>>>15)>>>0)/4294967296}var Mh=[0,0];function Nh(e,t,n){return Qa(e,t,n)+hh(t,n,e.edgeExcess(t,n),Mh)[0]}var Ph={low:{inner:1.6,row:3,reach:60},medium:{inner:1.1,row:2.2,reach:90},high:{inner:.85,row:2,reach:110}},Fh=(e,t,n)=>{let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)},Ih=class{constructor(){e(this,`pos`,[]),e(this,`col`,[])}quad(e,t,n,r,i,a,o,s,c){let l=(e,t)=>{this.pos.push(e[0],e[1],e[2]),this.col.push(i.r*t,i.g*t,i.b*t)};l(e,a),l(t,o),l(n,s),l(e,a),l(n,s),l(r,c)}get triangles(){return this.pos.length/9}build(){let e=new L;return e.setAttribute(`position`,new M(new Float32Array(this.pos),3)),e.setAttribute(`color`,new M(new Float32Array(this.col),3)),e}},Lh=new WeakMap;function Rh(e){let t=Lh.get(e);if(t!==void 0)return t;if(t=null,e.biome===`volcanic`){let n=0,r=null;for(let i=0;i<e.finishZ&&!t;i+=40){let a=e.section(i);a!==r&&(r=a,a.kind===`leap`&&n++===1&&(t=a.ledges.find(e=>e.kind===`leap`)??null))}}return Lh.set(e,t),t}var zh=new WeakMap;function Bh(e){let t=zh.get(e);if(t)return t;if(t=[],e.biome===`volcanic`){let n=null;for(let r=0;r<e.finishZ;r+=20){let i=e.section(r);i!==n&&(n=i,(i.kind===`ravine`||i.kind===`tunnel`)&&t.push({z0:i.z0+i.blend*.6,z1:i.z1-8,roof:i.kind===`tunnel`}))}}return zh.set(e,t),t}var Vh=new WeakMap;function Hh(e){let t=Vh.get(e);if(t)return t;if(t=[],e.biome===`blossom`){let n=null;for(let r=0;r<e.finishZ;r+=20){let i=e.section(r);i!==n&&(n=i,i.kind===`terraces`&&t.push([i.z0+i.blend*.5,i.z1-6]))}}return Vh.set(e,t),t}var Uh=8;function Wh(){return new ze({uniforms:{uFlow:{value:0},uSkyZenith:V.uSkyZenith,uSkyHorizon:V.uSkyHorizon,uSunColor:V.uSunColor,uDiskDir:V.uDiskDir,uFog:V.uFog,uFogNear:V.uFogNear,uFogFar:V.uFogFar},vertexShader:`
varying vec3 vW;
void main() {
vec4 w = modelMatrix * vec4(position, 1.0);
vW = w.xyz;
gl_Position = projectionMatrix * viewMatrix * w;
}
`,fragmentShader:`
uniform float uFlow;
uniform vec3 uSkyZenith;
uniform vec3 uSkyHorizon;
uniform vec3 uSunColor;
uniform vec3 uDiskDir;
uniform vec3 uFog;
uniform float uFogNear;
uniform float uFogFar;
varying vec3 vW;
void main() {
vec3 d = cameraPosition - vW;
float dist = max(length(d), 0.001);
vec3 v = d / dist;

float sh = sin(vW.x * 0.9 + vW.z * 0.35 + uFlow * 1.3) * sin(vW.z * 0.7 - uFlow * 0.9);
vec3 n = normalize(vec3(sh * 0.025, 1.0, sh * 0.018));
vec3 r = reflect(-v, n);


vec3 sky = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.75, r.y));
float f = 0.25 + 0.75 * pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0);




vec3 deep = mix(uSkyZenith, sky, 0.2);
deep = mix(vec3(dot(deep, vec3(0.3, 0.59, 0.11))), deep, 1.6) * 0.8;


vec3 col = mix(deep, sky * 0.98, f * 0.4);
vec3 dd = normalize(uDiskDir);
float gl = max(dot(r, dd), 0.0);


col += uSunColor * (pow(gl, 260.0) * 2.2 + pow(gl, 40.0) * 0.22);
float fog = smoothstep(uFogNear, uFogFar, dist) * 0.35;
gl_FragColor = vec4(mix(col, uFog, fog), 1.0);
#include <colorspace_fragment>
}
`,side:2})}var Gh=class{constructor(t,n,r,i){e(this,`course`,void 0),e(this,`palette`,void 0),e(this,`tier`,void 0),e(this,`rockMat`,void 0),e(this,`root`,new ct),e(this,`stats`,{stages:0,triangles:0}),e(this,`made`,new Map),e(this,`beamMat`,Oh()),e(this,`airMat`,Oh(!0)),e(this,`lavaMat`,void 0),e(this,`emberMat`,Ah()),e(this,`paddyMat`,Wh()),e(this,`flow`,0),e(this,`lastT`,0),e(this,`caldera`,null),e(this,`cols`,null),this.course=t,this.palette=n,this.tier=r,this.rockMat=i,this.lavaMat=kh(r===`low`),this.find()}setCourse(e,t){this.course=e,this.palette=t,this.clear(),this.find()}setQuality(e){e!==this.tier&&(this.tier=e,this.lavaMat.dispose(),this.lavaMat=kh(e===`low`),this.cols=null,this.clear())}clear(){for(let e of this.made.values())this.drop(e);this.made.clear()}drop(e){this.root.remove(e.root),e.root.traverse(e=>{let t=e;t.geometry&&t.geometry.dispose()})}find(){this.caldera=Rh(this.course),this.cols=null}drawnY(e,t){let n=this.course,r=Nh(n,e,t),i=this.cols??(this.cols=vh(n,Ph[this.tier])),a=n.centerX(t),o=e-a;if(o<=i[0]||o>=i[i.length-1])return r;let s=0;for(;i[s+1]<o;)s++;let c=i[s],l=i[s+1],u=Nh(n,a+c,t),d=Nh(n,a+l,t);return Math.max(r,u+(d-u)*(o-c)/(l-c))}update(e,t,n,r){let i=Math.max(0,Math.min(.1,t-this.lastT));this.lastT=t,km.reduced||(this.flow+=i),this.lavaMat.uniforms.uFlow.value=this.flow,this.emberMat.uniforms.uFlow.value=this.flow,this.paddyMat.uniforms.uFlow.value=this.flow;let a=(t,n,r,i)=>{if(!(e<n-Th||e>r+Dh)&&!this.made.has(t)){let e=i();this.made.set(t,e),this.root.add(e.root)}},o=this.caldera;o&&a(`caldera`,o.z-30,o.land1+50+14,()=>this.makeCaldera(o)),Bh(this.course).forEach((e,t)=>a(`river`+t,e.z0,e.z1,()=>this.makeRivers(`river`+t,e.z0,e.z1,e.roof))),Hh(this.course).forEach(([e,t],n)=>a(`paddies`+n,e,t,()=>this.makePaddies(`paddies`+n,e,t)));for(let e of n)!e.flown||e.len<=0||(e.kind===`icetunnel`&&e.clear>0?a(`mouth`+e.n,e.z-e.len,e.z+e.len,()=>this.makeMouth(e,r)):e.kind===`lavatunnel`&&e.clear>0&&this.tier!==`low`?a(`mouth`+e.n,e.z-e.len,e.z+e.len,()=>this.makeMouth(e,r,!0)):e.kind===`toriirow`&&!r&&a(`torii`+e.n,e.z-e.len,e.z+e.len,()=>this.makeTorii(e)));let s=0;for(let[n,r]of this.made)e<r.z0-Th-60||e>r.z1+Dh?(this.drop(r),this.made.delete(n)):(r.lights&&e>r.z0-160&&e<r.z1+40&&r.lights(e,t),r.root.traverse(e=>{let t=e.geometry;t&&(s+=(t.index?t.index.count:t.getAttribute(`position`).count)/3)}));this.stats.stages=this.made.size,this.stats.triangles=s}makeCaldera(e){let t=this.course,n=this.tier===`low`,r=new ct,i=e.z-10,a=e.land1+50,o=t.params.halfWidthStart+2.6,s=(n?[12,16,22,30,42,58]:[11.5,13,14.5,16,18,20,22,24.5,27,30,34,38,42,47,52,58]).map(e=>o+e),c=[];for(let t=i;t<a;)c.push(t),t+=t>e.z-2&&t<e.foot+4?1:n?3:2;c.push(a);let l=[],u=[],d=[],f=[],p=e=>Fh(i,i+24,e)*(1-Fh(a-46,a,e)),m=(e,t)=>11*Math.min(1,Math.max(0,e))**1.5*p(t),h=e.foot+2,g=e.land1+50-2,_=e.land0+6,v=(n,r)=>{let i=t.edgeLimit(n)+2,a=Fh(e.z+17,e.z+30,n),o=1.6*Math.sin(n*.19+r*1.7)+1.1*Math.sin(n*.53+r);return Math.max(i,i+(1-a)*24+(o+1.2)*a)},y=(e,t)=>{let n=(e-i)/(a-i),r=Math.sin(Math.PI*Math.min(1,Math.max(0,n*.92+.06)))**.6;return Math.min(52,v(e,t)+9+30*r+2.5*Math.sin(e*.11+t*2.3))};for(let e of[-1,1]){let n=l.length/3,r=s.length;for(let n=0;n<c.length;n++){let o=c[n],f=t.centerX(o),p=t.halfWidth(o),_=v(o,e),b=y(o,e),x=Fh(i,i+14,o)*(1-Fh(a-40,a,o));for(let n=0;n<r;n++){let i=n===0?_:n===r-1?b:Math.max(_,Math.min(b,s[n]-p)),a=f+e*(p+i),c=b>_?(i-_)/(b-_):0;l.push(a,Nh(t,a,o)+.45+m(c,o),-o);let v=Fh(h,h+8,o)*(1-Fh(g-22,g,o));u.push(Math.max(Math.sin(Math.PI*Math.min(1,Math.max(0,c)))**.7*(.35+.65*x),.34*v)),d.push(1)}}for(let t=0;t+1<c.length;t++)for(let i=0;i+1<r;i++){let a=n+t*r+i,o=a+1,s=a+r,c=s+1;e>0?f.push(a,s,o,o,s,c):f.push(a,o,s,o,c,s)}}{let e=n?7:13,r=n?4:9,i=e+2*r,a=l.length/3,o=c.filter(e=>e>=h&&e<=g);for(let a of o){let o=t.centerX(a),s=t.halfWidth(a),c=o-(s+v(a,-1)),f=o+(s+v(a,1)),p=Fh(h,h+8,a)*(1-Fh(g-22,g,a)),m=p*(1-Fh(_,_+12,a)),y=o-(s+1),b=o+(s+1);for(let h=0;h<i;h++){let i,g=0;h<r?(g=1-h/r,i=y+(c-y)*g):h>=r+e?(g=(h-r-e+1)/r,i=b+(f-b)*g):i=y+(b-y)*(h-r)/(e-1),l.push(i,Nh(t,i,a)+(n?.3:.16)+(g>0?.3+.25*g:0),-a),u.push(.2+.14*g);let _=Math.abs(i-o)-s,v=t.edgeLimit(a);d.push(m+(p-m)*Fh(v-1,v+1.5,_))}}for(let e=0;e+1<o.length;e++)for(let t=0;t+1<i;t++){let n=a+e*i+t;f.push(n,n+i,n+1,n+1,n+i,n+i+1)}}let b=new L;b.setAttribute(`position`,new M(new Float32Array(l),3)),b.setAttribute(`aHeat`,new M(new Float32Array(u),1)),b.setAttribute(`aCover`,new M(new Float32Array(d),1)),b.setIndex(f);let x=new Le(b,this.lavaMat);r.add(x);let S=new Uc,C=$l(this.palette),w=(t.seed^23713)>>>0,T=()=>(w=Math.imul(w,1664525)+1013904223>>>0,w/4294967296);for(let r of[-1,1]){for(let i=e.z+20;i<a;i+=n?7.5:3.1){let e=i+(T()-.5)*1.6,a=t.centerX(e)+r*(t.halfWidth(e)+(y(e,r)+.6+T()*2.4)),o=Nh(t,a,e),s=m(1,e),c=(n?5:3.6)+T()*7+(T()<.25?6:0),l=T()*6.28,u=T()*.5;qc(S,{x:a,z:-e,y:o-1.5,r:(n?2.3:1.7)*(.85+.4*T()),h:c+s+1.5,foot:0,yaw:T(),slant:[Math.cos(l)*u,Math.sin(l)*u],col:C.rock[T()<.5?0:1],top:T()<.5?Ql:null,broke:C.broke,drums:n?1:2},T)}if(!n)for(let n=e.z+32;n<a-6;n+=4.6){if(T()<.25)continue;let e=n+(T()-.5)*2,i=t.centerX(e)+r*(t.halfWidth(e)+v(e,r)-.5-T()*.9),a=Nh(t,i,e);qc(S,{x:i,z:-e,y:a-1,r:.75+T()*.3,h:1.5+T()*1.3,foot:0,yaw:T(),slant:[(T()-.5)*.8,(T()-.5)*.8],col:C.rock[0],top:null,broke:C.broke},T)}}let E=new Le(S.build(),this.rockMat);r.add(E);let D=this.tier===`high`?420:this.tier===`medium`?200:0;if(D>0){let n=new Float32Array(D*12),i=new Float32Array(D*12),o=new Float32Array(D*12),s=[];for(let r=0;r<D;r++){let c=e.z+4+T()*(a-e.z-10),l=T()<.5?-1:1,u=t.centerX(c),d=t.halfWidth(c),f=T()<.45&&c>h&&c<_+20,p=f?-d*T():v(c,l)+T()*Math.max(1,y(c,l)-v(c,l)),g=u+l*(d+p),b=Nh(t,g,c)+.5+(f?0:m((p-v(c,l))/Math.max(1,y(c,l)-v(c,l)),c)),x=T(),S=T(),C=T();for(let e=0;e<4;e++){let t=(r*4+e)*3;n[t]=e===0||e===3?-1:1,n[t+1]=e<2?-1:1,i[t]=g,i[t+1]=b,i[t+2]=-c,o[t]=x,o[t+1]=S,o[t+2]=C}s.push(r*4,r*4+1,r*4+2,r*4,r*4+2,r*4+3)}let c=new L;c.setAttribute(`position`,new M(n,3)),c.setAttribute(`aBase`,new M(i,3)),c.setAttribute(`aSeed`,new M(o,3)),c.setIndex(s);let l=new Le(c,this.emberMat);l.frustumCulled=!1,l.renderOrder=4,r.add(l)}let O=new Ih,k=new R(1,.3,.06);for(let n of[-1,1])for(let r=e.z+26;r<a-30;r+=34){let e=Math.min(a-8,r+34),i=(e,r)=>{let i=t.centerX(e),a=t.halfWidth(e),o=(v(e,n)+y(e,n))/2,s=i+n*(a+o+r*.35);return[s,Nh(t,s,e)+.7+r+m(.5,e),-e]},o=.2;O.quad(i(r,0),i(e,0),i(e,26),i(r,26),k,o,o,0,0)}let A=new Le(O.build(),this.beamMat);return A.renderOrder=3,r.add(A),{key:`caldera`,z0:i,z1:a,root:r,lights:(r,i)=>{let o=Math.max(e.z+22,Math.min(a-12,r+12));for(let e of[-1,1]){if(n&&e>0)continue;let r=t.centerX(o)+e*(t.halfWidth(o)+(v(o,e)+y(o,e))/2),a=.9+.12*Math.sin(i*1.3+e);Ss(r,Nh(t,r,o)+2.2+m(.5,o),-o,1,.33,.07,46,1.25*a)}if(!n&&r>h-30&&r<_+14){let e=Math.max(h,Math.min(_+6,r+3)),n=t.centerX(e);Ss(n,Nh(t,n,e)+.8,-e,1,.36,.08,30,1.1+.12*Math.sin(i*1.7))}}}}makeRivers(e,t,n,r){let i=this.course,a=this.tier===`low`,o=new ct,s=[],c=[],l=[],u=[],d=a?4:2,f=new Ih,p=new R(1,.3,.06),m=(e,r)=>Fh(.4,.56,Ma(e*.021,r*3.3,31))*Fh(t,t+16,e)*(1-Fh(n-16,n,e)),h=[0,.3,.68,1],g=r?[.24,.46,.42,.2]:[.4,.8,.72,.3];for(let e of[-1,1]){let r=s.length/3,o=0;for(let r=t;r<=n;r+=d,o++){let t=i.centerX(r),u=i.halfWidth(r),_=i.edgeLimit(r),v=m(r,e),y=1+.5*Ma(r*.09,e*5.1,17);for(let n=0;n<4;n++){let i=t+e*(u+_-.25+y*h[n]);s.push(i,this.drawnY(i,r)+.4,-r),c.push(g[n]*(.55+.45*v)),l.push(Math.min(.99,v))}if(!a&&v>.5&&o%4==0){let t=Math.min(n,r+d*4),a=(t,n)=>{let r=i.centerX(t)+e*(i.halfWidth(t)+i.edgeLimit(t)-.6);return[r,this.drawnY(r,t)+.3+n,-t]},o=.1*v;f.quad(a(r,0),a(t,0),a(t,4.5),a(r,4.5),p,o,o,0,0)}}for(let e=0;e+1<o;e++)for(let t=0;t<3;t++){let n=r+e*4+t;u.push(n,n+4,n+1,n+1,n+4,n+5)}}let _=new L;_.setAttribute(`position`,new M(new Float32Array(s),3)),_.setAttribute(`aHeat`,new M(new Float32Array(c),1)),_.setAttribute(`aCover`,new M(new Float32Array(l),1)),_.setIndex(u);let v=new Le(_,this.lavaMat);if(o.add(v),!a){let e=new Le(f.build(),this.airMat);e.renderOrder=3,o.add(e)}if(!r&&!a){let e=new Uc,r=$l(this.palette),a=(i.seed^Math.imul(Math.round(t),40503))>>>0,s=()=>(a=Math.imul(a,1664525)+1013904223>>>0,a/4294967296);for(let a of[-1,1])for(let o=t+6;o<n-6;o+=2.7){let t=Ma(o*.034,a*2.1,53);if(t<.45)continue;let n=o+(s()-.5)*1.2,c=i.halfWidth(n)+i.edgeLimit(n),l=i.centerX(n)+a*(c+.7+s()*.6),u=this.drawnY(l,n)+.5,d=8+10*(t-.45)/.55+s()*4;qc(e,{x:l,z:-n,y:u-2,r:1.15*(.85+.4*s()),h:d+2,foot:0,yaw:s(),slant:[(s()-.5)*.3,(s()-.5)*.3],col:r.rock[s()<.5?0:1],top:s()<.4?Ql:null,broke:r.broke,drums:2},s)}o.add(new Le(e.build(),this.rockMat))}return{key:e,z0:t,z1:n,root:o,lights:null}}makePaddies(e,t,n){let r=this.course,i=this.tier===`low`,a=new ct,o=i?3:this.tier===`medium`?4:5,s=i?16:11,c=i?2:3,l=[],u=new Uc,d=new R(`#4A2C44`),f=new R(`#6A4256`),p=(e,t,n,i)=>{let a=r.centerX(n)+e*(r.halfWidth(n)+t);return[a,i??Nh(r,a,n),-n]};for(let e of[-1,1])for(let a=t;a<n-4;a+=s){let t=Math.min(n,a+s),m=(a+t)/2,h=r.edgeLimit(m)+4;for(let n=0;n<o;n++){let r=h+n*Uh,o=r+Uh,s=p(e,o,m)[1]-.3;if(p(e,r,a)[1]>s&&p(e,r,t)[1]>s)continue;let g=(t,n)=>p(e,t,n,s),_=g(r,a),v=g(o+1.5,a),y=g(o+1.5,t),b=g(r,t);l.push(..._,...v,...y,..._,...y,...b);let x=s+.25,S=[-e,0,0];for(let n=0;n<c;n++){let i=a+(t-a)*n/c,o=a+(t-a)*(n+1)/c,s=p(e,r,i)[1],l=p(e,r,o)[1];(s<x||l<x)&&u.quad(p(e,r,i,Math.min(s,x)-.4),p(e,r,o,Math.min(l,x)-.4),p(e,r,o,x),p(e,r,i,x),d,S,.8,1),u.quad(p(e,r-.25,i,x+.12),p(e,r-.25,o,x+.12),p(e,r+.5,o,x+.12),p(e,r+.5,i,x+.12),f,[0,1,0])}if(!i)for(let[n,i]of[[a,1],[t,-1]])for(let t=0;t<3;t++){let a=r+(o-r)*t/3,s=r+(o-r)*(t+1)/3,c=p(e,a,n)[1],l=p(e,s,n)[1];c>=x&&l>=x||(u.quad(p(e,a,n,Math.min(c,x)-.4),p(e,s,n,Math.min(l,x)-.4),p(e,s,n,x),p(e,a,n,x),d,[0,0,-i],.8,1),u.quad(p(e,a,n-.2,x+.1),p(e,s,n-.2,x+.1),p(e,s,n+.2,x+.1),p(e,a,n+.2,x+.1),f,[0,1,0]))}}}let m=new L;m.setAttribute(`position`,new M(new Float32Array(l),3));let h=new Le(m,this.paddyMat);h.frustumCulled=!1,a.add(h);let g=new Le(u.build(),this.rockMat);return g.frustumCulled=!1,a.add(g),{key:e,z0:t,z1:n,root:a,lights:null}}makeMouth(e,t,n=!1){let r=this.course,i=this.tier===`low`,a=new ct,o=new Ih,s=e.z+e.len,c=n?new R(1,.3,.06):t?new R(.5,.62,1):new R(1,.42,.26),l=n?new R(1,.4,.1):t?new R(.7,.8,1):new R(1,.62,.22),u=n?.8:t?.5:1,d=(e,t,n)=>{let i=r.centerX(e)+t;return[i,r.ground(i,e)+n,-e]},f=r.halfWidth(s)+r.edgeLimit(s),p=i?4:10,m=e=>.2+Math.max(0,Qa(r,r.centerX(e),e)-r.ground(r.centerX(e),e));for(let e=0;e<p;e++){let t=s-70*(1-e/p),n=s-70*(1-(e+1)/p),a=.4+f*.55*(e/p)**1.6,c=.4+f*.55*((e+1)/p)**1.6,h=(i?.55:.95)*(e/p)**1.2*u,g=(i?.55:.95)*((e+1)/p)**1.2*u;for(let e of[-1,1])o.quad(d(t,0,m(t)),d(n,0,m(n)),d(n,e*c,m(n)+(c>r.halfWidth(n)?.5:0)),d(t,e*a,m(t)),l,h,g,0,0)}let h=i?o:new Ih,g=Math.max(22,e.clear+8),_=t?c:new R(1,.5,.42),v=(i?.45:1)*u,y=t?l:new R(1,.48,.16);for(let e of[-1,1]){let t=e*f*1.25,n=e*f*1.15;h.quad(d(s+2,0,0),d(s+2,t,0),d(s+2,n,g*.35),d(s+2,0,g*.35),y,1*v,.25*v,.6*v,1.9*v),h.quad(d(s+2,0,g*.35),d(s+2,n,g*.35),d(s+2,n,g*.6),d(s+2,0,g*.6),y,1.9*v,.6*v,.15*v,.6*v),h.quad(d(s+2,0,g*.6),d(s+2,n,g*.6),d(s+2,e*f,g),d(s+2,0,g),_,.6*v,.15*v,0,0)}if(!i){let e=t?c:new R(1,.56,.24);for(let[t,n,r,i]of[[-.55,4.6,46,.85],[-.12,3.4,62,.7],[.3,5,40,.85],[.66,3,54,.62],[-.82,2.6,32,.55]]){let a=t*f*.9,o=t*f*.7,c=g*(.55+.25*Math.abs(t)),l=i*u;for(let t of[-1,1])h.quad(d(s+1,o,c),d(s+1,o+t*n*.45,c),d(s-r,a+t*n,.4),d(s-r,a,.4),e,l,0,0,l*.15)}}for(let[e,t]of[[o,this.beamMat],...h===o?[]:[[h,this.airMat]]]){let r=new Le(e.build(),t);n||(r.frustumCulled=!1),r.renderOrder=3,a.add(r)}return{key:`mouth`+e.n,z0:e.z-e.len,z1:s,root:a,lights:e=>{if(e<s-150||e>s+20)return;let a=s-4,o=r.centerX(a);if(Ss(o,r.ground(o,a)+4,-a,c.r,c.g,c.b,24,1*u),i&&!n){let e=s+2,n=r.centerX(e),i=t?c:Eh;Qm(n,r.ground(n,e)+g*.35,-e,i.r,i.g,i.b,u,f)}}}}makeTorii(e){let t=this.course,n=this.tier===`low`,r=new ct,i=new Ih,a=e.z-e.len,o=Math.max(1,Math.round(2*e.len/4.2)),s=2*e.len/o,c=this.palette.sunDir.x>=0?1:-1,l=new R(1,.66,.4),u=(e,n,r)=>{let i=t.centerX(e)+n;return[i,t.ground(i,e)+r,-e]};for(let r=1;r<o;r++){let d=a+r*s,f=t.halfWidth(d)+Math.min(3,t.edgeLimit(d)),p=(.3+.3*jh(e.n*31+7,r))*Fh(0,3,r)*Fh(0,3,o-r)*(n?.3:1.45),m=s*.3,h=n?3:6;for(let e=0;e<h;e++){let t=-f+2*f*e/h,n=-f+2*f*(e+1)/h,r=p*(.55+.45*(c*t*.5)/f+.225),a=p*(.55+.45*(c*n*.5)/f+.225);i.quad(u(d-m,t,.1),u(d-m,n,.1),u(d,n,.1),u(d,t,.1),l,0,0,a,r),i.quad(u(d,t,.1),u(d,n,.1),u(d+m,n,.1),u(d+m,t,.1),l,r,a,0,0)}if(!n&&(this.tier===`high`||r%2==0)){let t=Math.min(13,Math.max(9,e.clear-1)),n=p*.2,r=c*(f+1.2),a=-c*f*.82;i.quad(u(d-m*.8,r,t),u(d+m*.8,r,t),u(d+m*1.2,a,.2),u(d-m*1.2,a,.2),l,n,n,n*.25,n*.25)}}let d=e.z+e.len,f=t.halfWidth(d)+t.edgeLimit(d),p=Math.max(10,e.clear);for(let e of[-1,1])i.quad(u(d+1.5,0,0),u(d+1.5,e*f,0),u(d+1.5,e*f,p),u(d+1.5,0,p),l,.07,.03,0,.02);let m=new Le(i.build(),this.beamMat);return m.frustumCulled=!1,m.renderOrder=3,r.add(m),{key:`torii`+e.n,z0:a,z1:d,root:r,lights:e=>{if(e<a-30||e>d+6)return;let r=(e,n,r)=>{let i=t.centerX(e)+n;return[i,t.ground(i,e)+r,-e]},i=(e-a)/s,u=(.5+.5*Math.cos(i*Math.PI*2))**2,f=Fh(a-4,a+10,e)*(1-Fh(d-6,d+4,e));if(f>0){let[t,i,a]=r(e+.6,c*2.6,3.4);Ss(t,i,a,l.r,l.g*.92,l.b*.8,8.5,(km.reduced?.42:.2+.85*u)*f*(n?.5:1))}let p=Math.max(1,Math.ceil(i));for(let e=p+1;e<=p+(n?1:3)&&e<o;e+=2){let i=a+e*s,o=t.halfWidth(i),[u,d,f]=r(i,-c*(o-1.2),4.5);Ss(u,d,f,l.r,l.g*.86,l.b*.74,11,n?.4:.7)}}}}},Kh=282,qh=-8,Jh=118,Yh=.4,Xh=34,Zh=900,Qh=110,$h=new Set([`chute`,`cruise`,`switchbacks`,`benches`,`split`]),eg=505,tg=120,ng=new Set([`bowl`,`split`,`benches`,`lake`,`cruise`,`switchbacks`]),rg=900,ig=130,ag=100,og=50,sg=90,cg=22,lg=56,ug=380,dg=7,fg=9.4,pg=900,mg=1e3,hg=6,gg=16,_g=3,vg=6,yg=500,bg=560,xg=380,Sg=25,Cg=150,wg=12,Tg=160,Eg=30,Dg={alpine:[1,.56,.2],oldrun:[1,.56,.2],glacier:[1,.68,.3],volcanic:[1,.4,.12],blossom:[1,.6,.26],lantern:[1,.66,.2],gullhaven:[1,.56,.2],gablefall:[1,.56,.2]},Og=.45,kg={gallery:13.5,icetunnel:12.5,lavatunnel:12.5,toriirow:11.5},Ag=44,jg=2,Mg={alpine:[`gate`,`bridge`],oldrun:[`gate`,`bridge`],glacier:[`arch`,`gate`],volcanic:[`basalt`,`arch`,`bridge`],blossom:[`torii`,`bridge`],lantern:[`gate`,`bridge`],gullhaven:[`gate`,`bridge`],gablefall:[`gate`,`bridge`]},Ng={alpine:[`hut`,`tower`,`jump`],oldrun:[`hut`,`tower`,`jump`],glacier:[`falls`,`dome`,`guardian`],volcanic:[`guardian`,`hut`,`tower`,`falls`],blossom:[`pagoda`,`guardian`,`hut`],lantern:[`tower`,`guardian`,`tower`],gullhaven:[`hut`,`tower`,`jump`],gablefall:[`hut`,`tower`,`jump`]},Pg={alpine:[`gallery`],oldrun:[`gallery`],glacier:[`icetunnel`,`gallery`],volcanic:[`lavatunnel`,`gallery`],blossom:[`toriirow`,`gallery`],lantern:[`gallery`],gullhaven:[`gallery`],gablefall:[`gallery`]},Fg={chute:.8,gully:.85,ravine:1,treerun:.7,cruise:.55,switchbacks:.5,benches:.35,bowl:.3,split:.3,fork:.3,lake:.15,terraces:.2,leap:.15,start:0,street:0,bridge:0,tunnel:0,finish:0,track:0,labyrinth:0,outrun:0,house:0,cliffpath:0,geo:0,beacon:0,descent:0,sheds:0,harbour:0,nave:0,square:0,rooftops:0,quay:0},Ig=new Set([`ravine`,`gully`,`tunnel`,`treerun`]),Lg=new Set([`gate`,`torii`,`basalt`,`bridge`,`hut`,`jump`,`pagoda`,`village`,`finish`,`start`,`lip`,`lift`]),Rg=new Set([`village`,`finish`,`start`,`lip`,`lift`]),zg=new Set([`village`,`finish`,`start`]);function Bg(e,t,n){let r=Math.imul(e^2654435769,2246822507)^Math.imul(t+1663821227,3266489909)^Math.imul(n+668265263,374761393);return r^=r>>>15,r=Math.imul(r,739982445),r^=r>>>12,(r>>>0)/4294967296}function Vg(e){typeof requestIdleCallback==`function`?requestIdleCallback(t=>e(t.didTimeout?null:t),{timeout:mg}):setTimeout(()=>e(null),50)}function Hg(e){return Math.min(46,6+Math.sqrt(19.62*.4*Math.max(0,e)))}function Ug(e,t,n,r,i){let a=-1/0;return Gg(e,t,n,r,i,(e,n)=>{e>=t&&n>a&&(a=n)}),a}function Wg(e,t,n,r,i){let a=Math.max(1,Math.ceil((n-t)/jg)),o=new Float32Array(a).fill(-1/0),s=(e,n)=>{let r=Math.floor((e-t)/jg);r>=0&&r<a&&n>o[r]&&(o[r]=n)};return Gg(e,t,n,r,i,(e,t,n,r)=>{s(e,t);for(let i=Math.ceil(n/jg)*jg;i<e;i+=jg)s(i,Math.max(t,r))}),o}function Gg(e,t,n,r,i,a,o=!0){let s=9.81*r,c=5.6*i,l=(r,i,o,c)=>{let l=e.ground(r,i),u=o,d=i,f=.08;for(let i=0;i<200;i++){let o=d,p=l;if(d+=c*f,l+=u*f,u-=s*f,d>n||(d>=t&&a(d,l,o,p),(i&1)==1&&l<e.ground(r,d)))return}},u=Math.max(0,t-ug),d=Math.min(n,e.finishZ);for(let t=u;o&&t<=d;t+=5){let n=e.centerX(t),r=Hg(t),i=(e.ground(n,t+.6)-e.ground(n,t-.6))/1.2;for(let e of[1,.75]){let a=r*e;l(n,t,Math.max(0,a*i)+c,a)}}for(let t=Math.floor(u/64);t<=Math.floor(n/64);t++){if(t<0)continue;let i=e.zones(t);for(let t of i.ramps){let r=t.z+t.len;if(r>n||r<u)continue;let i=Hg(r),a=(e.ground(t.x,r-.3)-e.ground(t.x,r-.9))/.6;for(let e of[1,.75])l(t.x,r,Math.max(0,i*e*a)+c*1.3,i*e)}for(let e of i.vents){if(e.z>n||e.z<u)continue;let t=Hg(e.z);for(let n of[1,.6])l(e.x,e.z,e.power*(r<1?.8:1)+c,t*n)}}}function Kg(e){return[e.z-e.len,e.z+e.len]}function qg(e,t){return!Xv.has(e.kind)||e.clear<=0||t<e.z-e.len-10||t>e.z+e.len+10?0:__((t-(e.z-e.len))/10)*(1-__((t-(e.z+e.len-6))/6))}function Jg(e,t,n){if(!e.air)return-1/0;let r=Math.max(0,Math.floor((t-e.airZ)/jg)),i=Math.min(e.air.length-1,Math.floor((n-e.airZ)/jg)),a=-1/0;for(let t=r;t<=i;t++)a=Math.max(a,e.air[t]);return a}function Yg(e,t){let n=Math.cos(t.yaw),r=Math.sin(t.yaw),i=(e,i)=>(e-t.x)*n+(i-t.z)*r,a=(e,i)=>(e-t.x)*r-(i-t.z)*n;return{len:t.len,at(n,r,o){let s=t.z+n,c=e.centerX(s),l=e.halfWidth(s),u=r===0?c:c+r*(l+o),d=e.centerX(s-1),f=e.centerX(s+1),p=i(d,s-1)-i(f,s+1),m=a(d,s-1)-a(f,s+1),h=Math.hypot(p,m)||1;p/=h,m/=h;let g=r===0?p:-r*m,_=r===0?m:r*p;return{x:i(u,s),z:a(u,s),y:e.ground(u,s)-t.y,yaw:Math.atan2(g,_),hw:l}},floor:n=>e.baseY(t.z+n)-t.y,limit:n=>e.edgeLimit(t.z+n),air:(e,n)=>Jg(t,t.z+e,t.z+n)-t.y,edge(i,a){return e.edgeExcess(t.x+i*n+a*r,t.z+i*r-a*n)}}}function Xg(e,t){let n=Math.cos(t.yaw),r=Math.sin(t.yaw);return(i,a)=>{let o=t.x+i*n+a*r,s=t.z+i*r-a*n;return e.ground(o,s)-t.y}}function Zg(e,t,n,r,i){let a=Math.cos(e.yaw),o=Math.sin(e.yaw);return i.set(e.x+t*a+r*o,e.y+n,-e.z-t*o+r*a)}function Qg(e,t){let n=qv(e.section(t));return n&&t>n.z0-40&&t<n.z1+40?n:null}var $g=!1,e_=new WeakMap,t_=e=>e.z-e.len,n_=e=>e.z+e.len,r_=class{constructor(t,r){e(this,`course`,void 0),e(this,`list`,[]),e(this,`laid`,!1),e(this,`next`,0),e(this,`gravity`,void 0),e(this,`pop`,void 0),e(this,`spanI`,0),e(this,`bankI`,0),e(this,`stats`,{maxPlanMs:0}),this.course=t;let i=(n[r]??n[0]).params;this.gravity=i.gravity,this.pop=i.pop}get planned(){return this.lay(),this.list}get reach(){return 1/0}planNext(){this.lay()}planTo(e){this.lay()}get flownTo(){this.lay();let e=this.list[this.next];return e?e.z-e.len:1/0}flyNext(){this.lay();let e=this.list[this.next];if(!e)return;let t=typeof performance<`u`?performance.now():0;this.fly(e),this.next++,t&&(this.stats.maxPlanMs=Math.max(this.stats.maxPlanMs,performance.now()-t))}flyTo(e){for(;this.flownTo<=e;)this.flyNext()}round(e,t,n,r){let i=t===4?0:Math.floor(Bg(this.course.seed,t,9)*e.length),a=e[(i+n)%e.length];return a===r&&e.length>1?e[(i+n+1)%e.length]:a}nextBank(e,t){let n=Ng[this.course.biome],r=Ig.has(this.course.section(e).kind);for(let e=0;e<=n.length;e++){let e=this.round(n,5,this.bankI++,t);if(!(r&&e===`falls`))return e}return n[0]}lay(){if(this.laid)return;this.laid=!0;let e=this.course,t=$g?void 0:e_.get(e),n=t?t.drafts:this.layout();!t&&!$g&&e_.set(e,{drafts:n,bankI:this.bankI}),t&&(this.bankI=t.bankI),n.forEach((t,n)=>{let r=e.centerX(t.z),i=(e.centerX(t.z+1)-e.centerX(t.z-1))/2;this.list.push({n,kind:t.kind,span:t.span,side:t.side,z:t.z,x:r,y:e.ground(r,t.z),yaw:-Math.atan(i),post:e.halfWidth(t.z)+fg,clear:0,len:t.len,air:null,airZ:0,flown:!1})})}layout(){let e=this.course;if(e.kit?.id===`oldrun`||e.kit?.id===`gullhaven`||e.kit?.id===`gablefall`)return[];let t=e.finishZ+e.runOut,n=e.seed,r=[];for(let n=0;n<t;){let t=e.section(n);r.push(t),n=t.z1}let i=e=>Bg(n,e,6)<.5?-1:1,a=(e,t,n,r)=>({kind:e,z:(t+n)/2,len:(n-t)/2,span:!1,side:i(r)}),o=[a(`start`,qh,Jh,0)],s=0;if(r.forEach((n,r)=>{let c=n.z0+n.blend;if(n.kind===`street`)o.push(a(`village`,n.z0+n.blend*Yh,n.z1-1,r));else if(n.kind===`tunnel`){let t=Pg[e.biome];o.push(a(t[s++%t.length],c+1,n.z1-1,r))}else if(n.kind===`bridge`)o.push(a(`viaduct`,c,n.z1,r));else if(n.kind===`finish`)o.push(a(`finish`,n.z0+n.blend*Yh,t+Xh,r));else if(n.kind===`leap`)o.push({kind:`lip`,z:n.ledges[0].z,len:0,span:!1,side:i(r)});else if(n.kind===`ravine`){let t=o[o.length-1],a=this.round(Mg[e.biome],4,this.spanI++,t.span?t.kind:null);o.push({kind:a,z:this.offKm(n.z1-og,1/0),len:0,span:!0,side:i(r)})}}),!r.some(e=>e.kind===`street`)){let e=null;for(let t of r){let n=t.z1-t.z0-t.blend;t.z0<Zh||!$h.has(t.kind)||n<Qh||(!e||n>e.z1-e.z0-e.blend)&&(e=t)}e&&o.push(a(`village`,e.z0+e.blend,e.z1-2,99))}o.sort((e,t)=>e.z-t.z),this.addLifts(r,o),$g||this.fill(o),o.sort((e,t)=>e.z-t.z);for(let t=1;t<o.length;t++){let n=o[t];if(!(n.kind!==o[t-1].kind||n.len>0||n.kind===`lip`||n.kind===`lift`)){if(n.span){let t=Mg[e.biome];n.kind=t[(t.indexOf(n.kind)+1)%t.length]}else n.kind=this.nextBank(n.z,n.kind)}}return o}addLifts(e,t){let n=this.course,r=n.leaps.length>0?n.leaps[0].z:620,i=(e,r)=>{let i=this.offKm(e),a=Qg(n,i),o=a?a.side>0?-1:1:Bg(n.seed,r,61)<.5?-1:1;t.push({kind:`lift`,z:i,len:0,span:!0,side:o})},a=Math.max(eg,r-tg);i(a,1);let o=null,s=-1/0;for(let r of e){if(!ng.has(r.kind))continue;let e=r.z0+r.blend;if(r.z1-e<90)continue;let i=(e+r.z1)/2;if(Math.abs(i-a)<rg||t.some(e=>i>t_(e)-130&&i<n_(e)+130))continue;let c=(r.kind===`bowl`?300:0)-Math.abs(i-n.finishZ*.55);c>s&&(s=c,o=r)}o&&i(Math.round((o.z0+o.blend+o.z1)/2),2),t.sort((e,t)=>e.z-t.z)}offKm(e,t=-1/0){let n=Math.round(e/1e3);if(n<1||Math.abs(e-n*1e3)>=sg)return e;let r=n*1e3+sg,i=n*1e3-sg;return r-t<=Kh||i-t<ag?r:i}fill(e){let t=this.course,n=t.seed,r=t.finishZ+t.runOut;$g=!0;let i=new Q_(t);i.planTo(r),$g=!1;let a=[],o=0,s=(e,r)=>{let i=this.offKm(e,r),s=Fg[t.section(i).kind]>Bg(n,o+100,3),c=a.length>0?a[a.length-1].kind:null,l=s?this.round(Mg[t.biome],4,this.spanI++,c):this.nextBank(i,c);return a.push({kind:l,z:i,len:0,span:s,side:Bg(n,o+100,6)<.5?-1:1}),o++,i},c=(e,t,r)=>{for(let i=0,a=e;t-a>Kh;i++){let e=Math.ceil((t-a)/Kh),o=a+(t-a)/e+(Bg(n,r,i+7)-.5)*24;a=s(Math.max(t-(e-1)*Kh,Math.min(a+Kh,o)),a)}};for(let t=0;t+1<e.length;t++){let n=t_(e[t+1]),r=n_(e[t]);for(let e of i.planned){if(e.z1<r||e.z0>n)continue;let i=e.z0-ig-1;e.z0-r>Kh&&(c(r,i,t+e.n*100),s(i,-1/0)),r=e.z1;let a=r+ig+1;n-a>152&&(r=s(a,1/0))}c(r,n,t)}e.push(...a)}stageSite(e){let t=this.course,n=t.stages[e].z1,r=t.centerX(n),i={n:-1,kind:`finish`,span:!0,side:1,z:n,x:r,y:t.ground(r,n),yaw:-Math.atan((t.centerX(n+1)-t.centerX(n-1))/2),post:t.halfWidth(n)+fg,clear:0,len:wg,air:null,airZ:0,flown:!1};return this.fly(i),i}fly(e){let t=this.course;if(e.flown=!0,e.len>0){if(e.airZ=e.z-e.len-8,e.air=Wg(t,e.airZ,e.z+e.len+8,this.gravity,this.pop),Xv.has(e.kind)){let[t,n]=this.roofNeed(e,e.kind);e.clear=this.gravity>=.95&&t<=Ag&&this.quiet(e.z-e.len,e.z+e.len)?n:0}return}if(e.post=a_(t,e),!e.span)return;let n=this.spanNeed(e.z);n>lg?(e.span=!1,e.kind=this.nextBank(e.z,e.n>0?this.list[e.n-1].kind:null)):e.clear=n}quiet(e,t){let n=this.course;for(let r=Math.floor((e-40)/64);r<=Math.floor(t/64);r++){if(r<0)continue;let i=n.zones(r);for(let n of i.ramps)if(n.z+n.len+2>e-12&&n.z<t+6)return!1;for(let n of i.drops)if(n.z+n.len+n.rec>e-10&&n.z<t+6)return!1;for(let n of i.vents)if(n.z+n.r>e-20&&n.z-n.r<t+6)return!1}return!0}roofNeed(e,t){let n=this.course,r=0,i=0;for(let a=-e.len-6;a<=e.len+6;a+=jg){let o=e.z+a,s=n.baseY(o);r=Math.max(r,Jg(e,o-4,o+4)+6-s);let c=n.centerX(o),l=n.halfWidth(o);for(let e=-4;e<=4;e++)i=Math.max(i,n.ground(c+e/4*l,o)-s+(kg[t]??13))}return[r+1,i+1]}spanNeed(e){let t=this.course,n=Ug(t,e-dg,e+dg,this.gravity,this.pop),r=-1/0;for(let n of[-7,0,dg])for(let i=-4;i<=4;i++){let a=e+n,o=t.centerX(a)+i/4*t.halfWidth(a);r=Math.max(r,t.ground(o,a))}return Math.max(n+6,r+cg)-t.ground(t.centerX(e),e)}clearings(e,t,n){this.lay();let r=Rh(this.course);if(r&&r.land1+50+6>e&&r.z+14<t)for(let e of[-1,1])n.push({side:e,e:33,z0:r.z+14,z1:r.land1+50+6,w:23});for(let[r,i]of Hh(this.course))if(i>e&&r<t)for(let e of[-1,1])n.push({side:e,e:36,z0:r-4,z1:i+4,w:24});for(let r of this.list){if(r.z+r.len<e-60||r.z-r.len>t+60)continue;let[i,a]=Kg(r);if(r.kind===`lip`)for(let e of[-1,1])n.push({side:e,e:16,z0:r.z-26,z1:r.z+20,w:7});else if(r.kind===`lift`){n.push({side:r.side,e:26,z0:r.z-20,z1:r.z+20,w:17}),n.push({side:-r.side,e:56,z0:r.z-9,z1:r.z+9,w:48});for(let e of[-1,1])n.push({side:e,e:12,z0:r.z-12,z1:r.z+12,w:3.2})}else if(r.len>0)for(let e of[-1,1])r.kind===`village`||r.kind===`finish`?n.push({side:e,e:26,z0:i-12,z1:a+12,w:26}):r.kind===`start`?n.push({side:e,e:24,z0:i-12,z1:a+12,w:16}):r.kind===`viaduct`?n.push({side:e,e:14,z0:i-8,z1:a+8,w:14}):n.push({side:e,e:9,z0:i-8,z1:a+8,w:9});else{for(let e of[-1,1])n.push({side:e,e:12,z0:r.z-36,z1:r.z+30,w:3.2});if(n.push({side:r.side,e:30,z0:r.z-32,z1:r.z+30,w:21}),n.push({side:-r.side,e:12,z0:r.z-20,z1:r.z+16,w:3.2}),Yv.has(r.kind))for(let e of[-1,1])n.push({side:e,e:13.4,z0:r.z-dg-4,z1:r.z+dg+4,w:9})}}}};function i_(e,t,n,r,i){return{p:n,biome:e.biome,gy:Xg(e,t),post:t.post,clear:t.clear,side:t.side,night:r,seed:(e.seed^t.n*7919)>>>0,rail:t.len>0?Yg(e,t):void 0,low:i,line:e.finishZ-t.z,lastZ:e.finishZ+e.runOut-t.z}}function a_(e,t){let n=Math.cos(t.yaw),r=Math.sin(t.yaw),i=0;for(let a of[-1,1]){let o=e.halfWidth(t.z)*.8;for(;o<200;o+=.25){let i=!0;for(let s of[-7,-3,0,3,dg]){let c=t.x+a*o*n+s*r,l=t.z+a*o*r-s*n;if(e.edgeExcess(c,l)<fg){i=!1;break}}if(i)break}i=Math.max(i,o)}return i}function o_(e){return e.lantern||e.moon||e.comet||e.stars>.5}var s_=160,c_=10,l_=21,u_=.8,d_=.3,f_=72,p_=4;function m_(){return new ze({uniforms:{uColor:{value:new R(`#FFB060`)},uK:{value:.8},uFogNear:V.uFogNear,uFogFar:V.uFogFar},vertexShader:`
attribute float aK;
varying float vK;
varying vec3 vW;
void main() {
vK = aK;
vec4 w = modelMatrix * vec4(position, 1.0);
vW = w.xyz;
gl_Position = projectionMatrix * viewMatrix * w;
}
`,fragmentShader:`
uniform vec3 uColor;
uniform float uK;
uniform float uFogNear;
uniform float uFogFar;
varying float vK;
varying vec3 vW;
void main() {
float a = vK * vK * (3.0 - 2.0 * vK);
float fog = 1.0 - smoothstep(uFogNear, uFogFar, length(vW - cameraPosition));
gl_FragColor = vec4(uColor * a * uK * fog, 1.0);
#include <colorspace_fragment>
}
`,transparent:!0,blending:2,depthWrite:!1,side:2,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2})}function h_(){return new ze({uniforms:{uTime:V.uTime,uFog:V.uFog,uSunColor:V.uSunColor,uHemi:V.uHemi,uFogNear:V.uFogNear,uFogFar:V.uFogFar},vertexShader:`
attribute vec3 aBase;
attribute vec2 aSeed;
uniform float uTime;
varying vec2 vUv;
varying float vA;
varying vec3 vW;
void main() {
float t = fract(uTime * (0.11 + 0.05 * aSeed.y) + aSeed.x);
vec3 c = aBase + vec3(sin(t * 3.0 + aSeed.x * 9.0) * 1.2 * t, t * 9.0, cos(t * 2.0 + aSeed.y * 7.0) * 0.8 * t);
float size = (1.2 + 3.4 * t) * (0.8 + 0.4 * aSeed.y);
vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
vec3 w = c + (right * position.x + up * position.y) * size;
vUv = position.xy;
vA = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.45, 1.0, t));
vW = w;
gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}
`,fragmentShader:`
uniform vec3 uFog;
uniform vec3 uSunColor;
uniform vec3 uHemi;
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vUv;
varying float vA;
varying vec3 vW;
void main() {
float r = length(vUv);
float a = (1.0 - smoothstep(0.3, 1.0, r)) * vA * 0.55;
vec3 col = mix(vec3(0.94, 0.95, 1.0) * (0.55 + 0.45 * uSunColor), uFog, 0.3) + uHemi * 0.08;
float fog = smoothstep(uFogNear, uFogFar, length(vW - cameraPosition));
gl_FragColor = vec4(mix(col, uFog, fog), a * (1.0 - fog));
#include <colorspace_fragment>
}
`,transparent:!0,side:2,depthWrite:!1})}var g_=class{get movers(){return[this.chairs.mesh]}constructor(t,n,r,i,a){e(this,`course`,void 0),e(this,`palette`,void 0),e(this,`mood`,void 0),e(this,`root`,new ct),e(this,`plan`,void 0),e(this,`slots`,[]),e(this,`shown`,Array(_g).fill(null)),e(this,`plain`,void 0),e(this,`iceMat`,void 0),e(this,`crowdMat`,void 0),e(this,`crowd`,void 0),e(this,`aCoat`,void 0),e(this,`aHat`,void 0),e(this,`aSeed`,void 0),e(this,`chairs`,void 0),e(this,`stages`,void 0),e(this,`pools`,void 0),e(this,`poolPos`,void 0),e(this,`steam`,void 0),e(this,`steamBase`,void 0),e(this,`steamSeed`,void 0),e(this,`built`,new Map),e(this,`pieceIce`,new Map),e(this,`extras`,new Map),e(this,`queue`,[]),e(this,`wantReach`,0),e(this,`viewEnd`,0),e(this,`stats`,{jobs:0,maxJobMs:0,madeNow:0,nowFrames:0,maxNowMs:0,maxNowJobMs:0}),e(this,`figures`,new Map),e(this,`crowdKey`,``),e(this,`windowZ`,-1e9),e(this,`idleOpen`,!1),e(this,`madeOpen`,!1),e(this,`idleBusy`,!1),e(this,`started`,!1),e(this,`tier`,void 0),e(this,`shadows`,void 0),e(this,`night`,!1),e(this,`uniforms`,{uCheer:{value:new De(0,0,-99,0)},uRider:{value:new D},uLamps:{value:0},uWave:{value:0}}),e(this,`light`,{shade:0,flash:0}),e(this,`exitFlash`,0),e(this,`inside`,null),e(this,`lastT`,0),e(this,`m`,new Xe),e(this,`q`,new Tt),e(this,`v`,new D),e(this,`s`,new D),e(this,`up`,new D(0,1,0)),e(this,`keepBuf`,[]),e(this,`nearBuf`,[]),e(this,`riderZ`,0),e(this,`stageEnd`,null),e(this,`stageAt`,null),e(this,`stageMesh`,void 0),e(this,`startPins`,new Set),e(this,`startMade`,!1),e(this,`farSite`,{n:0,x:0,y:0,z:0,yaw:0,len:0,span:!1,roof:!1}),e(this,`chimneyKey`,0),this.course=t,this.palette=n,this.mood=r,this.tier=i,this.shadows=a,this.plan=new r_(t,r);let o=[1.8,3.6];this.plain=bc({coolShade:.5,nearFade:o,cloth:!0,stone:!0}),this.iceMat=bc({coolShade:.5,nearFade:o,ice:!0});for(let e=0;e<_g;e++){let e=new Le(new L,this.plain);e.visible=!1,e.matrixAutoUpdate=!1,this.slots.push(e),this.root.add(e)}this.stageMesh=new Le(new L,this.plain),this.stageMesh.visible=!1,this.stageMesh.matrixAutoUpdate=!1,this.root.add(this.stageMesh),this.crowdMat=Pf(this.uniforms);let s=gf(t.biome);s.userData.biome=t.biome,this.aCoat=new Ee(new Float32Array(bg*3),3),this.aHat=new Ee(new Float32Array(bg*3),3),this.aSeed=new Ee(new Float32Array(bg*4),4),s.setAttribute(`aCoat`,this.aCoat),s.setAttribute(`aHat`,this.aHat),s.setAttribute(`aSeed`,this.aSeed),this.crowd=new we(s,this.crowdMat,bg),this.crowd.count=0,this.crowd.castShadow=!1,this.root.add(this.crowd),this.chairs=new Qf(this.plain,t.biome),this.root.add(this.chairs.mesh);let c=new L;this.poolPos=new M(new Float32Array(10080),3);let l=new Float32Array(3360),u=[];for(let e=0;e<s_;e++){let t=e*l_;l[t]=1;for(let e=0;e<c_;e++){l[t+1+e]=.5,l[t+1+c_+e]=0;let n=(e+1)%c_;u.push(t,t+1+e,t+1+n),u.push(t+1+e,t+1+c_+e,t+1+c_+n),u.push(t+1+e,t+1+c_+n,t+1+n)}}c.setAttribute(`position`,this.poolPos),c.setAttribute(`aK`,new M(l,1)),c.setIndex(u),c.setDrawRange(0,0),this.pools=new Le(c,m_()),this.pools.frustumCulled=!1,this.pools.visible=!1,this.pools.renderOrder=2,this.root.add(this.pools);let d=new L,f=new Float32Array(864),p=[];for(let e=0;e<f_;e++){for(let t=0;t<4;t++)f[(e*4+t)*3]=t===0||t===3?-1:1,f[(e*4+t)*3+1]=t<2?-1:1;p.push(e*4,e*4+1,e*4+2,e*4,e*4+2,e*4+3)}d.setAttribute(`position`,new M(f,3)),this.steamBase=new M(new Float32Array(864),3),this.steamSeed=new M(new Float32Array(576),2),d.setAttribute(`aBase`,this.steamBase),d.setAttribute(`aSeed`,this.steamSeed),d.setIndex(p),d.setDrawRange(0,0),this.steam=new Le(d,h_()),this.steam.frustumCulled=!1,this.steam.visible=!1,this.steam.renderOrder=3,this.root.add(this.steam),this.stages=new Gh(t,n,i,this.plain),this.root.add(this.stages.root),this.setPalette(n)}setCourse(e,t,r){let i=e!==this.course||(n[r]??n[0]).params.gravity!==(n[this.mood]??n[0]).params.gravity||(n[r]??n[0]).params.pop!==(n[this.mood]??n[0]).params.pop;this.course=e,this.mood=r,i&&(this.plan=new r_(e,r)),this.chairs.setBiome(e.biome),this.palette=t,this.setPalette(t),this.stages.setCourse(e,t)}setStageFinish(e){e!==this.stageEnd&&(this.stageEnd=e,this.dropStage())}dropStage(){this.stageAt=null,this.stageMesh.visible=!1,this.stageMesh.geometry.dispose(),this.stageMesh.geometry=new L,this.stageEnd!==null&&Vg(()=>this.makeStage())}makeStage(){if(this.stageEnd===null||this.stageAt)return;let e=this.plan.stageSite(this.stageEnd),t=this.stageMesh;t.geometry=Vy(lm(this.ctxFor(e))),t.position.set(e.x,e.y,-e.z),t.quaternion.setFromAxisAngle(this.up,e.yaw),t.updateMatrix(),t.updateMatrixWorld(!0),this.stageAt=e}farSites(e,t,n){let r=this.plan.planned,i=this.farSite;for(let[a,o]of this.built){let s=r[a];!s||s.z+s.len<e||s.z-s.len>t||!this.shown.includes(s)||(i.n=a,i.x=s.x,i.y=s.y,i.z=s.z,i.yaw=s.yaw,i.len=s.len,i.span=s.span,i.roof=Xv.has(s.kind)&&s.clear>0,n(i,o))}}get planned(){return this.plan.planned}clearings(e,t,n){if(this.plan.clearings(e,t,n),this.stageEnd===null)return;let r=this.course.stages[this.stageEnd].z1;if(!(r+wg<e||r-wg>t))for(let e of[-1,1])n.push({side:e,e:this.course.edgeLimit(r)+4,z0:r-wg,z1:r+wg,w:7})}chimneys(e,t,n){let r=0;for(let i=0,a=0,o=0;i<2;i++){let s=Math.max(1,Math.ceil(r/e.length));for(let c of this.shown){if(!c||!this.built.has(c.n))continue;let l=this.extras.get(c.n)?.chimneys;if(l)for(let u of l){let l=Zg(c,u[0],u[1],u[2],this.v);-l.z<t||-l.z>n||(i===0?r++:o++%s===0&&a<e.length&&e[a++].copy(l))}}if(i===1)return a}return 0}keeps(e,t){let n=this.course,r=this.keepBuf;r.length=0,this.clearings(t-1,t+1,r);let i=e-n.centerX(t);return Wv(r,i<0?-1:1,Math.abs(i)-n.halfWidth(t),t)}setQuality(e,t){this.tier=e,this.shadows=t,this.stages.setQuality(e),this.crowdKey=``,this.shown=this.shown.map(()=>null)}setPalette(e){this.palette=e,this.night=o_(e),this.uniforms.uLamps.value=+!!this.night,this.plain.uniforms.uCloth.value=e.windStreaks>0?.6:this.night?.22:.36;for(let e of this.slots)e.visible=!1,e.geometry=new L;for(let e of this.built.values())e.dispose();this.built.clear(),this.startPins.clear(),this.startMade=!1,this.pieceIce.clear(),this.extras.clear(),this.queue=[],this.figures.clear(),this.crowdKey=``,this.shown=this.shown.map(()=>null),_f(this.crowd.geometry,this.course.biome),this.dropStage()}litAt(e){return this.night||this.mood===t.None&&Mt(this.course.biome,e)>=Og}ctxFor(e){return i_(this.course,e,this.palette,this.litAt(e.z),this.tier===`low`)}drawn(e){return e.flown&&(this.tier!==`low`||e.span||e.len>0)}enqueue(e){this.built.has(e.n)||this.queue.some(t=>t.site.n===e.n)||(this.queue.push({site:e,piece:zy(e.kind,this.ctxFor(e)),made:[],step:0}),this.queue.sort((e,t)=>e.site.z-e.site.len-(t.site.z-t.site.len)),this.pump())}makeSome(e,t){if(this.built.has(e.n))return!0;let n=performance.now(),r=this.queue.find(t=>t.site.n===e.n);if(!r){if(this.enqueue(e),r=this.queue.find(t=>t.site.n===e.n),!r)return this.built.has(e.n);if(performance.now()-n>=t)return this.stats.nowFrames++,this.stats.maxNowMs=Math.max(this.stats.maxNowMs,performance.now()-n),!1}let i=!1;for(;;){let e=performance.now();if(r.step<r.piece.steps.length)r.made.push(...r.piece.steps[r.step++]());else{var a;let e=((a=r).merging??(a.merging=new Om(r.made))).run(n+t);if(!e)break;this.queue=this.queue.filter(e=>e!==r),this.finish(r,e),this.shown=this.shown.map(()=>null),i=!0}let o=performance.now();if(this.stats.maxNowJobMs=Math.max(this.stats.maxNowJobMs,o-e),i||o-n>=t)break}return this.stats.nowFrames++,this.stats.maxNowMs=Math.max(this.stats.maxNowMs,performance.now()-n),i}prepareStart(){if(this.startMade)return!0;if(this.plan.flownTo<=252)return this.plan.flyNext(),!1;let e=!0;for(let t of this.plan.planned)t.z-t.len>=252||t.z+t.len<-160||!this.drawn(t)||(this.startPins.add(t.n),this.built.has(t.n)||(e=!1,this.enqueue(t)));return this.startMade=e,e}startDue(){for(;this.plan.flownTo<=252;)this.plan.flyNext();for(let e of this.plan.planned)if(!(e.z-e.len>=252||e.z+e.len<-160||!this.drawn(e)||this.built.has(e.n)))return e;return null}get startPieceDue(){return this.startDue()!==null}makeStartPiece(){let e=this.startDue();return e?(this.startPins.add(e.n),this.makeSome(e,gg),!0):!1}finish(e,t){if(e.made=[],e.merging=void 0,this.built.set(e.site.n,t),this.pieceIce.set(e.site.n,e.piece.ice),this.extras.set(e.site.n,{glows:e.piece.glows,steam:e.piece.steam,spots:e.piece.spots,chimneys:e.piece.chimneys}),this.built.size>vg){let e=this.plan.planned;for(let[t,n]of this.built){if(this.built.size<=vg)break;this.shown.some(e=>e&&e.n===t)||e[t].z+e[t].len>this.riderZ-Tg||this.startPins.has(t)||(n.dispose(),this.built.delete(t),this.pieceIce.delete(t),this.extras.delete(t),this.figures.delete(t))}}return t}pump(){!this.idleOpen||this.idleBusy||this.queue.length===0&&this.plan.flownTo>=this.wantReach||(this.idleBusy=!0,Vg(e=>{this.idleBusy=!1;for(let t=0;t<6;t++){let t=performance.now(),n=this.queue[0];if(this.plan.flownTo<this.wantReach&&!(n&&n.site.z-n.site.len<this.viewEnd))this.plan.flyNext();else if(n){if(n.step<n.piece.steps.length)n.made.push(...n.piece.steps[n.step++]());else{let r=(n.merging??(n.merging=new Om(n.made))).run(t+(e?Math.max(1,e.timeRemaining()-1):hg));r&&(this.queue.shift(),this.finish(n,r),this.shown=this.shown.map(()=>null))}}else break;let r=performance.now()-t;if(this.stats.jobs++,this.stats.maxJobMs=Math.max(this.stats.maxJobMs,r),!e||e.timeRemaining()<Math.max(6,r*1.5))break}this.pump()}))}update(e,t,n,r,i){this.started||(this.started=!0,setTimeout(()=>{this.idleOpen=!0,this.pump()},pg),setTimeout(()=>{this.madeOpen=!0},2700));let a=Math.max(0,Math.min(.1,r-this.lastT));this.lastT=r,this.uniforms.uRider.value.copy(n);for(let e of i)this.cheer(e,n,r);this.riderZ=e;let o=this.plan;if(this.wantReach=e+t+1400,this.viewEnd=e+t+60,this.madeOpen&&o.flyTo(e+192+60),this.pump(),this.stageEnd!==null){let n=this.course.stages[this.stageEnd].z1-e;n<t+yg&&this.makeStage(),this.stageMesh.visible=this.stageAt!==null&&n>-172&&n<t+60,this.stageMesh.castShadow=this.shadows}this.uniforms.uLamps.value=+!!this.litAt(e);let s=this.nearBuf;s.length=0;let c=!0;for(let n of o.planned)n.z+n.len<e-Tg||n.z-n.len>e+t+60||!this.drawn(n)||(this.built.has(n.n)||(n.z-n.len-e<252&&this.madeOpen&&c?(this.makeSome(n,hg)&&this.stats.madeNow++,c=!1):this.enqueue(n)),s.push(n));for(;s.length>_g&&s[0].z+s[0].len<e-Eg;)s.shift();let l=s[s.length-1];for(;s.length>_g;)s.splice(2,1);l&&s.length===_g&&s[2]!==l&&l.kind===`finish`&&(s[2]=l);let u=Array(_g).fill(null),d=null;for(let e=0;e<s.length;e++){let t=s[e];u[e]=t,zg.has(t.kind)&&(!d||t.kind!==`start`)&&(d=t)}for(let n of o.planned)n.z-n.len>this.viewEnd&&n.z-n.len<e+t+yg&&this.drawn(n)&&this.enqueue(n);u.some((e,t)=>e!==this.shown[t])?this.show(u,e):d&&Math.abs(e-this.windowZ)>12&&this.fillCrowd(u,e);let f=d&&e>d.z-d.len-30&&e<d.z+d.len?1:0;this.uniforms.uWave.value+=(f-this.uniforms.uWave.value)*Math.min(1,a*2),this.chairs.update(r),this.enclosure(e,a),this.lampLights(e),this.stages.update(e,r,o.planned,this.night)}lampLights(e){let t=this.v,n=Dg[this.course.biome];for(let r of this.shown){if(!r||Math.abs(r.z-e)>r.len+90)continue;let i=this.extras.get(r.n);if(!i||!i.glows||!(this.litAt(r.z)||this.course.biome===`volcanic`||this.course.biome===`blossom`||this.course.biome===`lantern`))continue;let a=Xg(this.course,r);for(let o of i.glows)Zg(r,o.x,0,o.z,t),!(Math.abs(-t.z-e)>70)&&(Zg(r,o.x,a(o.x,o.z)+3.1,o.z,t),Ss(t.x,t.y,t.z,n[0],n[1],n[2],o.r*2.3,.85))}}enclosure(e,t){let n=0,r=0,i=null;for(let t of this.plan.planned){let a=qg(t,e);if(a<=0)continue;let o=t.z-t.len;if(a>n&&(n=a,i=t),!this.night&&(t.kind===`gallery`||t.kind===`toriirow`)){let n=t.kind===`gallery`?6:4.2,i=Math.cos(2*Math.PI*(e-o)/n);r=Math.max(r,a*.07*i*i*i*i)}}if(n>.5)this.inside=i;else if(this.inside){let t=this.inside.z+this.inside.len;e>t-12&&e<t+15&&(this.exitFlash=this.night?.2:this.course.biome===`volcanic`?.12:.3),this.inside=null}this.exitFlash=Math.max(0,this.exitFlash-t*1.3),this.light.shade+=(n-this.light.shade)*Math.min(1,t*5),this.light.flash=this.exitFlash+r}show(e,t){this.shown=e,this.chimneyKey++;let n=0,r=0,i=this.v;this.chairs.clear();for(let t=0;t<_g;t++){let a=e[t],o=this.slots[t],s=a?this.built.get(a.n):void 0;if(!a||!s){o.visible=!1;continue}o.geometry=s,o.material=this.pieceIce.get(a.n)?this.iceMat:this.plain,o.position.set(a.x,a.y,-a.z),o.quaternion.setFromAxisAngle(this.up,a.yaw),o.updateMatrix(),o.updateMatrixWorld(!0),o.castShadow=this.shadows&&t<2&&(a.span&&a.kind!==`lift`||Xv.has(a.kind)||(a.kind===`village`||a.kind===`finish`||a.kind===`viaduct`)&&this.tier===`high`),o.visible=!0,a.kind===`lift`&&this.tier!==`low`&&this.chairs.add(this.course,a);let c=this.extras.get(a.n);if(c){if(c.glows&&this.litAt(a.z)&&this.tier!==`low`){let e=Xg(this.course,a),t=this.poolPos.array;for(let r of c.glows){if(n>=s_)break;let o=n*l_*3,s=(n,r)=>{Zg(a,n,e(n,r)+.12,r,i),t[o++]=i.x,t[o++]=i.y,t[o++]=i.z};s(r.x,r.z);for(let e of[.5,1])for(let t=0;t<c_;t++)s(r.x+Math.cos(t/c_*6.2832)*r.r*e,r.z+Math.sin(t/c_*6.2832)*r.r*e);n++}}if(c.steam&&this.tier!==`low`){let e=this.steamBase.array,t=this.steamSeed.array;for(let n=0;n<c.steam.length;n++){let o=c.steam[n];Zg(a,o[0],o[1],o[2],i);for(let a=0;a<p_&&r<f_;a++,r++)for(let o=0;o<4;o++){let s=r*4+o;e[s*3]=i.x,e[s*3+1]=i.y,e[s*3+2]=i.z,t[s*2]=a/p_+Bg(n,a,31)*.2,t[s*2+1]=Bg(n,a,32)}}}}}this.pools.material.uniforms.uK.value=this.night?u_:d_,this.poolPos.needsUpdate=!0,this.pools.geometry.setDrawRange(0,n*c_*9),this.pools.visible=n>0,this.steamBase.needsUpdate=!0,this.steamSeed.needsUpdate=!0,this.steam.geometry.setDrawRange(0,r*6),this.steam.visible=r>0,this.fillCrowd(e,t)}fillCrowd(e,t){let n=e.some(e=>e&&zg.has(e.kind)),r=e.map(e=>e&&this.built.has(e.n)?e.n:-1).join(`,`)+this.tier+(n?`:`+Math.round(t/12):``);if(r===this.crowdKey)return;this.crowdKey=r,this.windowZ=t;let i=this.tier===`high`?bg:xg,a=0;if(this.tier!==`low`)for(let n of e){if(!n||!this.built.has(n.n))continue;let e=this.figuresFor(n),r=0,o=zg.has(n.kind);if(o)for(;r<e.length&&-e[r].z<t-Sg;)r++;for(let n=r;n<e.length;n++){let r=e[n];if(a>=i||o&&-r.z>t+Cg)break;this.q.setFromAxisAngle(this.up,r.yaw),this.v.set(r.x,r.y,r.z),this.s.setScalar(r.scale),this.m.compose(this.v,this.q,this.s),this.crowd.setMatrixAt(a,this.m),this.aCoat.setXYZ(a,r.coat.r,r.coat.g,r.coat.b),this.aHat.setXYZ(a,r.hat.r,r.hat.g,r.hat.b),this.aSeed.setXYZW(a,r.seed.x,r.seed.y,r.seed.z,r.seed.w),a++}}this.crowd.count=a,this.crowd.instanceMatrix.needsUpdate=!0,this.aCoat.needsUpdate=!0,this.aHat.needsUpdate=!0,this.aSeed.needsUpdate=!0,a>0&&this.crowd.computeBoundingSphere(),this.crowd.visible=a>0}figuresFor(e){let t=this.figures.get(e.n);if(t)return t;if(t=[],Lg.has(e.kind)){let n=this.course,{coats:r,hats:i}=yf(n.biome,this.palette),a=(n.seed^e.n*2654435761)>>>0,o=0,s=(e,n,s,c,l=!1)=>{let u=e=>Bg(a,o,e);t.push({x:e,y:n,z:s,yaw:c,scale:(u(1)<.12?.74:.92+u(2)*.16)*(Hd/1.62),coat:r[Math.floor(u(3)*r.length)],hat:i[Math.floor(u(4)*i.length)],seed:new De(u(5),u(6),+(u(7)<.3),+!!l)}),o++},c=Rg.has(e.kind)?[]:e.span?[-1,1]:[e.side,-e.side];for(let t of c){let r=e.span||t===e.side;for(let i=0;i<2;i++){let c=9.55+i*1.25,l=r?34:18;for(let u=-l;u<=l*.8;u+=2.2){if(e.span&&Math.abs(u)<5.5||Bg(a,Math.round(u*10)+i*1e3+t*5e3,9)<(r?.28:.5))continue;let l=e.z+u+(i?.95:0)+(Bg(a,o,10)-.5)*.8,d=n.pipeK(l)>0?Math.max(0,n.edgeLimit(l)+.9-fg):0,f=n.centerX(l)+t*(n.halfWidth(l)+c+d+Bg(a,o,11)*.5),p=Math.atan2(-t,.55)+(Bg(a,o,12)-.5)*.5;s(f,n.ground(f,l)-.03,-l,p)}}}let l=this.extras.get(e.n)?.spots??zy(e.kind,this.ctxFor(e)).spots;for(let t of l){let n=Zg(e,t.x,t.y,t.z,this.v);s(n.x,n.y,n.z,t.yaw+e.yaw,t.flag)}zg.has(e.kind)&&t.sort((e,t)=>t.z-e.z)}return this.figures.set(e.n,t),t}cheer(e,t,n){let r=0;switch(e.type){case`stomp`:case`grudgeSettled`:case`finale`:r=1;break;case`pass`:r=+!e.muted;break;case`bank`:r=.45+.18*e.tier;break;case`nearMiss`:r=e.grade===`whisker`?.7:0;break;case`driftRelease`:r=e.tier>=3?.8:e.tier===2?.5:0;break;case`flow`:r=e.phase===`in`?.75:0;break;case`newGround`:case`km`:r=.7}if(r<=0)return;let i=this.uniforms.uCheer.value,a=i.w*Math.max(0,1-(n-i.z)/2.6);r<a||i.set(t.x,t.z,n,r)}};function __(e){let t=Math.max(0,Math.min(1,e));return t*t*(3-2*t)}var v_=10.3,y_=40,b_=.45,x_=650,S_=400,C_=160,w_=520,T_=120,E_=200,D_=110,O_=120,k_=260,A_=340,j_=90,M_=600,N_=120,P_=3,F_=1500,I_=60,L_=30,R_=30,z_=.2,B_=new Set([`cruise`,`benches`,`switchbacks`]),V_=new Set([`ravine`,`treerun`,`street`,`bridge`,`tunnel`,`gully`,`leap`,`terraces`,`lake`,`fork`,`finish`]),H_=260,U_=320,W_=420,G_=80,K_=6,q_=(e,t,n)=>{let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)};function J_(e,t,n){let r=Math.imul(e^2654435769,2246822507)^Math.imul(t+1663821227,3266489909)^Math.imul(n+668265263,374761393);return r^=r>>>15,r=Math.imul(r,739982445),r^=r>>>12,(r>>>0)/4294967296}function Y_(e,t,n){return q_(-.35,.35,n*(g(e^20973,t/820)*.7+g(e^10775,t/330)*.3)*1.6+.12+g(e^(n>0?30625:6595),t/600)*.35)}function X_(e){if(e<=25)return 0;if(e<31)return-.8*q_(25,31,e);let t=e-31;return t*t*.0125+.35*t*q_(0,4,t)-.8}function Z_(e){return J_(Math.round(e.z0),4599,1)>=(e.kind===`bowl`||e.kind===`split`?.55:e.kind===`cruise`?.2:0)||e.z1-e.z0<180?null:{side:J_(Math.round(e.z0),4599,2)<.5?-1:1,z0:e.z0+30,z1:e.z1-30}}var Q_=class{constructor(t){e(this,`course`,void 0),e(this,`list`,[]),e(this,`nextZ`,j_),e(this,`done`,!1),e(this,`sites`,[]),e(this,`compose`,null),this.course=t;let r=new Set;for(let e of n){let n=e.params.gravity+`:`+e.params.pop;r.has(n)||(r.add(n),this.sites.push(new r_(t,e.id)))}}get planned(){return this.list}siteList(){let e=[];for(let t of this.sites)e.push(...t.planned);return e}get reach(){return this.done?1/0:0}planTo(e){if(this.done||(this.done=!0,this.course.kit?.id===`oldrun`||this.course.kit?.id===`gullhaven`||this.course.kit?.id===`gablefall`))return;let t=this.course.finishZ+this.course.runOut;for(;this.nextZ<=t;)this.planNext(t);this.close(t)}ok(e,t,n,r=!1){let i=this.course.section(e);if(n===0&&!B_.has(i.kind)||V_.has(i.kind))return!1;let a=Z_(i);if(a&&(t===0||a.side===t)&&e>a.z0-40&&e<a.z1+40)return!1;for(let t of this.sites){t.planTo(e+N_+160);for(let n of t.planned)if(Math.abs(n.z-e)<(r?n.kind===`lift`?L_:n.len>0?R_:I_:N_)+10+n.len)return!1}return!0}find(e,t,n,r,i,a,o=!1){let s=this.course.seed;for(let c=t;c<=n;c+=10){let t=c+r/2,n=a?0:Y_(s,t,-1)<=Y_(s,t,1)?-1:1;if(!this.ok(c,n,i,o)&&(!o||n===0||(n=n>0?-1:1,!this.ok(c,n,i,o))))continue;let l=c;for(;l-c<r&&this.ok(l+10,n,i,o);)l+=10;if(l-c>=O_)return{n:e,z0:c,z1:l,side:n,oz0:c,oz1:l,tight:o};c=l}return null}planNext(e){let t=this.course,n=this.list.length,r=O_+J_(t.seed,n,71)*180,i;if(this.nextZ===j_){if(i=this.find(n,j_,480,r,2,!1),!i){this.nextZ=M_;return}}else{let a=J_(t.seed,n,72)<z_;if(i=this.find(n,this.nextZ,Math.min(e,this.nextZ+700),r,0,a)??this.find(n,this.nextZ,Math.min(e,this.nextZ+3e3),r,1,a),!i){this.nextZ+=3e3;return}}this.outer(i),this.list.push(i),this.nextZ=i.z1+k_+J_(t.seed,n,73)*A_}close(e){let t=this.course,n=this.list,r=n.length===0||n[0].z1>F_;for(;r||n.length<P_;){let i=[],a=j_;for(let e of n)i.push([a,e.z0-k_-O_]),a=e.z1+k_;i.push([a,e-O_]),r&&(i=[[i[0][0],Math.min(i[0][1],1380)]]),i.sort((e,t)=>t[1]-t[0]-(e[1]-e[0])||e[0]-t[0]);let o=n.length,s=O_+J_(t.seed,o,71)*180,c=null;for(let[e,t]of i)if(c=this.find(o,e,t,s,1,!1,!0))break;if(!c&&!r)return;r=!1,c&&(this.outer(c),n.push(c),n.sort((e,t)=>e.z0-t.z0),n.forEach((e,t)=>e.n=t))}}outer(e){let t=e.z0-C_,n=e.z1+w_;for(let r of this.sites){r.planTo(n+D_+160);for(let i of r.planned)i.z<e.z0&&i.z+i.len>t-D_&&(t=Math.max(t,i.z+i.len+D_)),i.z>e.z1&&i.z-i.len<n+D_&&(n=Math.min(n,i.z-i.len-D_))}let r=this.course;for(let i=t;i<=n;i+=20){let a=Z_(r.section(i));!a||e.side!==0&&a.side!==e.side||i<a.z0-40||i>a.z1+40||(a.z1+40<e.z0?t=Math.max(t,a.z1+40):a.z0-40>e.z1&&(n=Math.min(n,a.z0-40)))}e.oz0=Math.min(t,e.z0),e.oz1=Math.max(n,e.z1)}weight(e,t){this.planTo(e+10);let n=0;for(let r=this.list.length-1;r>=0;r--){let i=this.list[r];if(i.z1<e-10)break;e<=i.z0||e>=i.z1||i.side!==0&&i.side!==t||(n=Math.max(n,q_(i.z0,i.z0+y_,e)*(1-q_(i.z1-(i.z1-i.z0)*b_,i.z1,e))))}return n}wide(e,t){this.planTo(e+220+10);let n=this.compose?this.compose.wide(e,t):0;for(let r=this.list.length-1;r>=0;r--){let i=this.list[r];if(i.z1+x_<e)break;(i.side===0||i.side===t)&&(n=Math.max(n,q_(i.z0-220,i.z0+20,e)*(1-q_(i.z1+x_-S_,i.z1+x_,e))))}return n*this.off(e)}off(e){let t=this.course.pipeK(e);return t>0?Math.max(0,1-3*t):1}fall(e,t){this.planTo(e+C_+10);let n=0;for(let r=this.list.length-1;r>=0;r--){let i=this.list[r];if(i.oz1<e-10){if(i.z1+w_<e)break;continue}if(e<=i.oz0||i.side!==0&&i.side!==t)continue;let a=Math.min(T_,Math.max(1,i.z0+y_-i.oz0)),o=Math.min(E_,Math.max(1,i.oz1-i.z1+(i.z1-i.z0)*b_));n=Math.max(n,q_(i.oz0,i.oz0+a,e)*(1-q_(i.oz1-o,i.oz1,e)))}return Math.max(n*this.off(e),this.weight(e,t))}drop(e,t,n){if(n<=25)return 0;let r=this.fall(e,t);return r>0&&this.compose&&(r*=1-this.compose.shaped(e,t)),r>0?r*X_(n):0}clearings(e,t,n){this.planTo(t+C_+10);for(let r of this.list)if(!(r.oz1<e-10||r.oz0>t+10))for(let i of r.side===0?[-1,1]:[r.side])r.z1>=e-10&&r.z0<=t+10&&n.push({side:i,e:55,z0:r.z0-6,z1:r.z1+6,w:46}),n.push({side:i,e:125/2,z0:r.oz0-6,z1:r.oz1+6,w:77/2})}open(e){let t=this.weight(e,-1);return this.weight(e,1)-t}openness(e){return Math.max(this.weight(e,-1),this.weight(e,1))}};function $_(e,t){return e===`glacier`?{post:new R(`#3A3C52`),rail:new R(`#B9C4D6`).lerp(t.lowLit,.2)}:e===`volcanic`?{post:new R(`#2E2834`),rail:new R(`#4A3E44`)}:e===`lantern`?{post:new R(`#221C3C`),rail:new R(`#4A3A60`)}:e===`blossom`?{post:new R(`#3A2A36`),rail:U(t.accentProp,.5).lerp(new R(`#3A2A36`),.4)}:{post:new R(`#5A4438`),rail:new R(`#7A5A44`)}}function ev(e,t){let{post:n,rail:r}=$_(e,t),i=[];for(let e of[-2.9,0])i.push(H(new z(.09,.11,1.55,6),n,{pos:[e,.5,0]})),i.push(H(new z(.13,.1,.12,6),W,{pos:[e,1.31,0]}));return i.push(H(new I(6.2,.12,.08),r,{pos:[0,.62,.11],rot:[.05,0,0]})),i.push(H(new I(6.2,.14,.1),r,{pos:[0,1.1,.11]})),i.push(H(new I(6.1,.07,.17),W,{pos:[0,1.2,.11]})),_l(i)}function tv(e){hl(5303);let t=e.low.clone().lerp(e.lowLit,.25);return _l([H(new E(.55,0),t,{pos:[0,.18,0],scale:[1.25,.9,1.05],jitter:.16}),H(new E(.34,0),U(t,.86),{pos:[.42,.05,.22],rot:[.4,1.1,0],jitter:.1}),H(new E(.5,0),W,{pos:[-.05,.52,0],scale:[1.2,.32,.95],jitter:.07})])}var nv=class{constructor(t,n,r){e(this,`course`,void 0),e(this,`root`,new ct),e(this,`plan`,void 0),e(this,`compose`,void 0),e(this,`frames`,void 0),e(this,`framesFor`,null),e(this,`framesWant`,null),e(this,`framesN`,-1),e(this,`framesWantN`,-1),e(this,`palette`,void 0),e(this,`mat`,void 0),e(this,`rails`,void 0),e(this,`rocks`,void 0),e(this,`shown`,``),e(this,`enabled`,void 0),e(this,`m`,new Xe),e(this,`q`,new Tt),e(this,`v`,new D),e(this,`s`,new D),e(this,`a`,new D),e(this,`b`,new D),e(this,`xa`,new D),e(this,`ya`,new D),e(this,`za`,new D),e(this,`up`,new D(0,1,0)),e(this,`col`,new R),e(this,`rocksOn`,!0),this.course=t,this.root.name=`overlooks`,this.enabled=r!==`low`||!0,this.rocksOn=r!==`low`,this.plan=new Q_(t),this.compose=this.composeOf(this.plan),this.mat=bc({coolShade:.5,nearFade:[.9,3.2]}),this.rails=new we(ev(t.biome,n),this.mat,H_),this.palette=n,this.frames=new Le(new L,bc({coolShade:.5,nearFade:[.9,3.2]})),this.frames.frustumCulled=!1,this.frames.visible=!1,this.frames.name=`compose-frames`,this.root.add(this.frames),this.rocks=new we(tv(n),this.mat,U_);for(let e of[this.rails,this.rocks])e.count=0,e.frustumCulled=!1,e.visible=!1,this.root.add(e);this.rocks.setColorAt(0,this.col.setRGB(1,1,1))}get open(){return this.enabled}setCourse(e,t){e!==this.course&&(this.course=e,this.plan=new Q_(e),this.compose=this.composeOf(this.plan),this.shown=``),this.setPalette(t)}composeOf(e){let t=wd(e.course,{sites:()=>e.siteList(),overlooks:()=>(e.planTo(1/0),e.planned)});return e.compose=t,t}keeps(e,t,n){this.compose.keeps(e,t,n)}setPalette(e){this.rails.geometry.dispose(),this.rails.geometry=ev(this.course.biome,e),this.rocks.geometry.dispose(),this.rocks.geometry=tv(e),this.palette=e,this.framesFor=this.framesWant=null}updateFrames(e){let t=this.compose.planned.some(t=>t.z1>e-G_&&t.z0<e+W_),n=this.compose.planned.findIndex(t=>t.z1>e-G_&&t.z0<e+W_),r=n;if(t&&(this.framesFor!==this.compose||this.framesN!==r)&&(this.framesWant!==this.compose||this.framesWantN!==r)){let e=this.framesWant=this.compose;this.framesWantN=r;let t=()=>{this.framesWant===e&&this.compose===e&&this.framesWantN===r&&(this.framesFor=e,this.framesN=r,this.framesWant=null,this.frames.geometry.dispose(),this.frames.geometry=Bd(this.course,e,r,this.palette)??new L)},n=globalThis.requestIdleCallback;n?n(t,{timeout:1500}):setTimeout(t,0)}this.frames.visible=t&&this.framesFor===this.compose&&this.framesN===n&&this.frames.geometry.getAttribute(`position`)!==void 0}setTier(e){this.enabled=e!==`low`||!0,this.rocksOn=e!==`low`,this.shown=``}lean(e){return this.enabled?this.plan.open(e)*(1-(this.compose.at(e)?.w??0)):0}openness(e){return this.enabled?this.plan.openness(e):0}drop(e,t,n){return this.enabled?this.plan.drop(e,t,n):0}update(e){if(this.updateFrames(e),!this.enabled){this.rails.visible=this.rocks.visible=!1;return}let t=e-G_,n=e+W_;this.plan.planTo(n);let r=``;for(let e of this.plan.planned)e.z1>t&&e.z0<n&&(r+=e.n+`,`);for(let e of this.compose.planned)e.z1>t&&e.z0<n&&(r+=`c`+e.n+`,`);if(r===this.shown)return;this.shown=r;let i=0,a=0;for(let e of this.compose.planned)if(!(e.z1<=t||e.z0>=n)){for(let t of e.banks)if(t.kind===`fall`||t.kind===`steps`)for(let e=t.z0+t.rin*.4+K_/2;e<t.z1-t.rout*.4&&i<H_;e+=K_)this.plan.weight(e,t.side)>0||this.rails.setMatrixAt(i++,this.alongBank(t.side,v_,e,K_))}for(let e of this.plan.planned)if(!(e.z1<=t||e.z0>=n))for(let t of e.side===0?[-1,1]:[e.side]){let n=this.course;for(let r=e.z0+K_/2;r<e.z1&&i<H_;r+=K_){if(n.pipeK(r)>0)continue;let e=Fv(n,r);e.kind===`benches`&&e.k>.2||this.compose.kindAt(r,t)!==`wall`&&this.rails.setMatrixAt(i++,this.alongBank(t,v_,r,K_))}for(let r=0,i=e.z0+8;this.rocksOn&&i<e.z1-8&&a<U_;r++){let o=J_(e.n*31+t,r,81);i+=4+9*o;let s=this.plan.weight(i,t)*(1-this.compose.shaped(i,t));if(s<.35)continue;let c=28.5+J_(e.n*31+t,r,82)*6.5,l=n.centerX(i)+t*(n.halfWidth(i)+c),u=n.ground(l,i)-this.plan.drop(i,t,c),d=(1.1+2.2*J_(e.n*31+t,r,83)**1.6)*(.6+.4*s);this.q.setFromAxisAngle(this.up,J_(e.n*31+t,r,84)*6.28),this.v.set(l,u-d*.32,-i),this.s.set(d*(.9+.5*J_(e.n*31+t,r,85)),d,d),this.m.compose(this.v,this.q,this.s),this.rocks.setMatrixAt(a,this.m);let f=.88+.16*J_(e.n*31+t,r,86);this.rocks.setColorAt(a,this.col.setRGB(f,f,f*1.02)),a++}}this.rails.count=i,this.rocks.count=a,this.rails.instanceMatrix.needsUpdate=!0,this.rocks.instanceMatrix.needsUpdate=!0,this.rocks.instanceColor&&(this.rocks.instanceColor.needsUpdate=!0),this.rails.visible=i>0,this.rocks.visible=a>0}alongBank(e,t,n,r){let i=this.course,a=(n,r)=>{let a=i.centerX(n)+e*(i.halfWidth(n)+t);return r.set(a,i.ground(a,n),-n)};a(n-r/2,this.a),a(n+r/2,this.b),this.xa.subVectors(this.b,this.a).normalize(),e>0&&this.xa.negate(),this.ya.copy(this.up).addScaledVector(this.xa,-this.xa.dot(this.up)).normalize(),this.za.crossVectors(this.xa,this.ya),a(n,this.v);let o=Math.min(this.v.y,(this.a.y+this.b.y)/2);return this.m.makeBasis(this.xa,this.ya,this.za),this.m.setPosition(this.v.x,o-.05,this.v.z),this.m}clearings(e,t,n){this.enabled&&this.plan.clearings(e,t,n)}},rv=6,iv=6,av=9.6,ov=8.6,sv=30,cv=15.5;function lv(e,t,n){return e.clone().lerp(t,n)}function uv(e,t,n){let r=[];for(let t of[-2.9,0,2.9])r.push(H(new z(.07,.085,1.5,5),e,{pos:[t,.45,0]})),r.push(H(new F(.11,.1,5),W,{pos:[t,1.24,0]}));return r.push(H(new I(rv,.09,.06),t,{pos:[0,.55,.06]})),r.push(H(new I(rv,.1,.07),n,{pos:[0,.98,.06]})),r.push(H(new I(rv,.07,.13),W,{pos:[0,1.06,.06]})),_l(r)}function dv(e){hl(9101);let t=[H(new E(.75,0),W,{pos:[0,.12,0],scale:[1.45,.62,1.25],jitter:.12})];for(let n=0;n<4;n++){let r=n/4*6.28+.4;t.push(H(new E(.34,0),n%2?e:U(e,.82),{pos:[Math.cos(r)*.62,.36,Math.sin(r)*.5],rot:[r,r*2,0],jitter:.1}))}return t.push(H(new E(.42,0),W,{pos:[.1,.5,0],scale:[1.3,.5,1.1],jitter:.08})),_l(t)}function fv(e,t){return _l([H(new z(.32,.42,.62,7),e,{pos:[0,.26,0],jitter:.04}),H(new z(.3,.31,.04,7),t,{pos:[0,.58,0]}),H(new z(.26,.33,.16,7),W,{pos:[.04,.66,0],scale:[1,1,.9]}),H(new E(.55,0),W,{pos:[0,.02,0],scale:[1.4,.3,1.3],jitter:.08})])}function pv(){return _l([H(new z(.045,.055,2.5,5),new R(`#E6E8F2`),{pos:[0,1.15,0]}),H(new I(.95,.66,.03),new R(`#FFFFFF`),{pos:[.48,2.02,0]}),H(new I(.95,.1,.035),new R(`#C8CCDC`),{pos:[.48,1.86,0]}),H(new E(.28,0),W,{pos:[0,0,0],scale:[1.2,.4,1.2]})])}function mv(e){return Kc({rx:1.3,rz:1,h:1.05,foot:.5,layers:3,sides:6,rock:[U(e.low,.74),U(e.low,.95),e.low.clone().lerp(e.lowLit,.6)],lie:W,taper:.38,shift:.22,dip:.18,dipZ:.1,warp:.5,jut:.14,lieMin:.16,rough:.3,apron:.2,seed:9202})}var hv=7;function gv(){return hv=hv*1664525+1013904223>>>0,hv/4294967296}function _v(){let e=new R(`#6E5C62`);return _l([H(new z(.06,.07,1.7,5),e,{pos:[0,.7,0]}),H(new I(.7,.36,.05),new R(`#D9D2CC`),{pos:[0,1.38,.05]}),H(new I(.74,.08,.12),W,{pos:[0,1.6,.05]}),H(new E(.3,0),W,{pos:[0,0,0],scale:[1.2,.4,1.2]})])}function vv(e){let t=e.lowLit.clone().lerp(new R(`#DDF4FF`),.35);return _l([yl(t,.24,1.3,[0,0,0],[.12,.2,-.2]),yl(U(t,.85),.18,.9,[.35,0,.2],[.3,.9,.45]),yl(U(t,1.08),.15,.65,[-.32,0,-.1],[-.3,.3,-.5]),H(new E(.6,0),W,{pos:[0,0,0],scale:[1.3,.3,1.2],jitter:.08})])}function yv(e){hl(9303);let t=U(e.low,.7),n=new R(`#E8E4F0`);return _l([H(new I(2.4,.3,.7,3,1,1),t,{pos:[0,.05,0],jitter:.18}),H(new I(2,.12,.3),new R(`#2A2032`),{pos:[0,.2,0]}),H(new E(.55,0),n,{pos:[-.5,.75,0],scale:[1.1,.8,.9],jitter:.06}),H(new E(.45,0),n,{pos:[.4,1.25,.1],scale:[1,.9,.9],jitter:.06}),H(new E(.35,0),n,{pos:[.1,1.75,-.05],jitter:.05}),H(new E(.7,0),W,{pos:[0,-.02,.55],scale:[1.8,.3,.6],jitter:.08}),H(new E(.7,0),W,{pos:[0,-.02,-.55],scale:[1.8,.3,.6],jitter:.08})])}function bv(e){let t=$l(e),n=new Uc;return Jc(n,{cols:[[0,0,.42,1.7],[.62,.22,.34,1],[-.3,.55,.3,.6]],rock:t.rock,broke:t.broke,top:Ql,broken:.5,seed:9303}),_l([n.build(),H(new E(.75,0),Ql,{pos:[.2,0,.1],scale:[1.4,.3,1.2],jitter:.08})])}function xv(){let e=new R(`#8A8496`),t=new R(`#5E586C`);return _l([H(new I(.7,.2,.7),t,{pos:[0,.1,0]}),H(new z(.12,.16,.5,6),e,{pos:[0,.45,0]}),H(new I(.55,.42,.55),e,{pos:[0,.88,0]}),H(new I(.34,.24,.57),new R(`#4A4458`),{pos:[0,.88,0]}),H(new F(.5,.3,4),t,{pos:[0,1.24,0],rot:[0,Math.PI/4,0]}),H(new F(.4,.16,4),W,{pos:[0,1.35,0],rot:[0,Math.PI/4,0]})])}function Sv(e){let t=new R(`#3A2A36`),n=U(e.accentProp,.5).lerp(new R(`#3A2A36`),.35),r=[];for(let e of[-2.6,2.6])r.push(H(new z(.1,.12,1.8,6),t,{pos:[e,.7,0]}));return r.push(H(new I(5.6,.1,.1),t,{pos:[0,1.1,0]})),r.push(H(new I(6.4,.16,.2),n,{pos:[0,1.6,0]})),r.push(H(new I(.5,.14,.2),n,{pos:[-3.3,1.66,0],rot:[0,0,.3]})),r.push(H(new I(.5,.14,.2),n,{pos:[3.3,1.66,0],rot:[0,0,-.3]})),r.push(H(new I(6.2,.08,.26),W,{pos:[0,1.72,0]})),_l(r)}function Cv(e,t){if(e===`alpine`)return[()=>dv(U(t.tall,.9)),()=>fv(bl,new R(`#9A8890`)),()=>uv(new R(`#5E4E56`),new R(`#6E5C62`),new R(`#6E5C62`)),pv,()=>mv(t),_v];if(e===`glacier`){let e=new R(`#5A5E78`);return[()=>dv(lv(t.lowLit,new R(`#DDF4FF`),.2)),()=>mv(t),()=>uv(e,new R(`#3A3C52`),e),pv,()=>vv(t),_v]}if(e===`volcanic`){let e=new R(`#2E2836`);return[()=>dv(new R(`#3A3242`)),()=>fv(e,new R(`#4E4658`)),()=>uv(e,new R(`#3A3344`),new R(`#3A3344`)),pv,()=>yv(t),()=>bv(t)]}if(e===`lantern`){let e=new R(`#2E2648`);return[()=>dv(lv(t.lowLit,new R(`#DCD6F0`),.25)),()=>ob(t),()=>uv(e,new R(`#221C3C`),new R(`#4A3A60`)),pv,rb,()=>ib(t)]}return[()=>dv(U(t.tall,.72)),()=>fv(bl,new R(`#9A8890`)),()=>uv(new R(`#3A2A36`),new R(`#3A2A36`),U(t.accentProp,.45)),pv,xv,()=>Sv(t)]}function wv(e,t){let n=e===`volcanic`?U(t.low,.9):e===`blossom`?new R(`#5E4650`):e===`lantern`?new R(`#3A2E52`):new R(`#5A4A50`),r=new R(`#2E2A3A`),i=U(t.low,1.05),a=new R(`#2A2540`);return _l([H(new I(4.2,2.3,3.2),n,{pos:[0,1,0]}),H(new I(4.2,1.6,1.6),U(n,.9),{pos:[0,2.15,0],rot:[Math.PI/4,0,0]}),H(new I(4.8,.16,2.35),r,{pos:[0,2.72,.82],rot:[Math.PI/4.2,0,0]}),H(new I(4.8,.16,2.35),r,{pos:[0,2.72,-.82],rot:[-Math.PI/4.2,0,0]}),H(new I(4.9,.32,2.2),W,{pos:[0,2.92,.74],rot:[Math.PI/4.2,0,0]}),H(new I(4.9,.32,2.2),W,{pos:[0,2.92,-.74],rot:[-Math.PI/4.2,0,0]}),H(new z(.28,.28,4.9,7),W,{pos:[0,3.62,0],rot:[0,0,Math.PI/2],scale:[1,1,.8]}),H(new I(.45,1.3,.45),i,{pos:[1.3,3.3,-.5]}),H(new I(.55,.16,.55),W,{pos:[1.3,4,-.5]}),H(new I(.7,.6,.06),a,{pos:[-1.1,1.3,1.61]}),H(new I(.7,.6,.06),a,{pos:[1.1,1.3,1.61]}),H(new I(.06,.6,.7),a,{pos:[2.11,1.3,0]}),H(new I(.06,1.5,.8),U(n,.7),{pos:[-2.11,.85,.4]}),H(new E(1.2,0),W,{pos:[0,0,1.8],scale:[2,.4,.7],jitter:.12}),H(new E(1.2,0),W,{pos:[0,0,-1.8],scale:[2,.45,.7],jitter:.12})])}function Tv(){let e=new R(`#4A4E66`),t=new R(`#33354A`);return _l([H(new I(1.3,.7,1.3),new R(`#8A8496`),{pos:[0,.15,0]}),H(new z(.2,.34,av,6),e,{pos:[0,av/2,0]}),H(new I(.34,.34,3.6),t,{pos:[0,av,0]}),H(new I(.5,.26,.4),e,{pos:[0,9.45,1.6]}),H(new I(.5,.26,.4),e,{pos:[0,9.45,-1.6]}),H(new I(.4,.1,3.6),W,{pos:[0,9.82,0]}),H(new E(1,0),W,{pos:[0,.1,0],scale:[1.3,.4,1.3],jitter:.1})])}function Ev(){let e=new R(`#5E4A44`),t=new R(`#40343A`);return _l([H(new z(.12,.17,9.2,6),e,{pos:[0,ov/2-.3,0]}),H(new I(.16,.16,3.6),t,{pos:[0,ov,0]}),H(new z(.035,.035,1.3,4),t,{pos:[0,8.15,.45],rot:[.8,0,0]}),H(new z(.07,.07,.18,6),new R(`#BFD8E4`),{pos:[0,8.639999999999999,1.6]}),H(new z(.07,.07,.18,6),new R(`#BFD8E4`),{pos:[0,8.639999999999999,-1.6]}),H(new I(.2,.07,3.4),W,{pos:[0,8.709999999999999,0]}),H(new F(.17,.14,6),W,{pos:[0,8.969999999999999,0]}),H(new E(.6,0),W,{pos:[0,.05,0],scale:[1.3,.35,1.3],jitter:.08})])}function Dv(){let e=new R(`#2A2838`);return _l([H(new I(1,.05,.05),e,{pos:[.5,-.15,1.6]}),H(new I(1,.05,.05),e,{pos:[.5,-.15,-1.6]})])}function Ov(e){return e.massif.peak===`cone`?[new R(`#3A3038`),new R(`#54464E`),new R(`#7C6E76`)]:[U(e.low,.62),U(e.low,.8),U(e.lowLit,.84)]}function kv(e){let t=Ov(e),n=new Uc,r=(e,r,i,a,o,s,c)=>{let l=n.triangles;Gc(n,{rx:a,rz:1.25,h:o,foot:.9,layers:3,sides:7,rock:t,lie:W,taper:.2,shift:.16,dip:.07,rough:.2,square:.75,apron:.14,seed:s}),n.place(l,e,r,i,c)};return r(-.9,0,.5,2.9,1.5,9404,.08),r(1,1.15,-.5,2.5,1.45,9405,-.1),r(-.5,2.3,-1.4,1.9,1.25,9406,.05),n.build()}function Av(e){let t=lv(W,e.snowShade,.85),n=[];for(let[e,r,i,a]of[[-2.1,1.15,1,2.5],[.1,1.45,1.35,2.7],[2.2,1.25,1.15,2.4]])n.push(gl(new j(1,8,4),W,{pos:[e,r*.55,.4+i*.35],scale:[a*.62,r*.62,i]})),n.push(gl(new j(1,6,3),t,{pos:[e,r*.2,.3+i*.55],scale:[a*.5,r*.3,i*.62]}));return n.push(gl(new j(1,8,3),W,{pos:[0,.35,-1.2],scale:[iv*.6,.95,2]})),_l(n)}function jv(e){hl(9505),hv=9505;let t=new R(`#E2F2FF`),n=Ov(e),r=new Uc;Gc(r,{rx:3.5,rz:1.25,h:5.5,foot:1.2,layers:6,sides:9,rock:n,lie:W,taper:.14,shift:.2,dip:.05,rough:.2,square:.7,seed:9505});let i=r.triangles;Gc(r,{rx:1.5,rz:1,h:2.7,foot:1,layers:3,sides:6,rock:n,lie:W,taper:.3,shift:.16,dip:.05,rough:.24,apron:.16,seed:9506}),r.place(i,2.5,0,.75,.3);let a=[r.build()];for(let e=0;e<8;e++){let n=-2.9+e*.82+(gv()-.5)*.3,r=.7+gv()*1.1,i=.1+gv()*.08,o=e%2==0;a.push(H(new F(i,r,5),t,{pos:[n,(o?4.6:2.3)-r/2,o?1:1.18],rot:[Math.PI,0,0]}))}return _l(a)}function Mv(){let e=new R(`#5E4E56`),t=new R(`#EDE6DA`),n=new R(`#3A3550`),r=(e,r,i)=>[H(new I(1.15,.32,.07),t,{pos:[e*.62,r,.1],rot:[0,0,e*i]}),H(new F(.3,.42,3),t,{pos:[e*1.38,r-e*i*.75,.1],rot:[0,0,-e*Math.PI/2+e*i],scale:[1,1,.25]}),H(new I(.7,.07,.08),n,{pos:[e*.6,r,.12],rot:[0,0,e*i]}),H(new I(1.15,.07,.12),W,{pos:[e*.62,r+.2,.1],rot:[0,0,e*i]})];return _l([H(new z(.08,.1,3.1,6),e,{pos:[0,1.35,0]}),H(new F(.14,.16,6),W,{pos:[0,2.98,0]}),...r(-1,2.55,.16),...r(1,2.1,.16),H(new E(.45,0),W,{pos:[0,0,0],scale:[1.3,.4,1.3]})])}function Nv(e,t){return[()=>wv(e,t),Tv,Dv,Mv,Ev,()=>kv(t),()=>Av(t),()=>jv(t)]}function Pv(e){let t={h:0,s:0,l:0};e.skyZenith.getHSL(t);let n=t.h*360;return(n<215||n>290)&&(n=n>=150&&n<215?228:262),[new R().setHSL(n/360,.6,.42),new R().setHSL((n+34)%360/360,.5,.36)]}function Fv(e,t){let n=e.section(t),r=Iv(n.z0+10,n.z0+60,t)*(1-Iv(n.z1-20,n.z1,t));return{kind:n.kind,k:r,sec:n}}function Iv(e,t,n){let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)}function Lv(e,t,n){let r=Math.imul(e^2654435769,2246822507)^Math.imul(t+1663821227,3266489909)^Math.imul(n+668265263,374761393);return r^=r>>>15,r=Math.imul(r,739982445),r^=r>>>12,(r>>>0)/4294967296}var Rv=new Set([`pine`,`spire`,`basalt`,`charpine`,`blossom`,`serac`,`pillar`]),zv={pine:1.15,blossom:2.3,charpine:.9,spire:1,basalt:1.2,pillar:.6};function Bv(e,t){let n=-1;for(let r=t.z0;r<t.z1;r+=2)if(e.shapeAt(r).split>=.3){n=r;break}if(n<0)return null;let r=null;for(let t=Math.floor(n/64);t<=Math.floor(n/64)+1;t++)for(let i of e.chunk(t).obstacles)i.soft||!Rv.has(i.kind)||i.z<n-1||Math.abs(i.x-e.centerX(i.z))>1.7||(!r||i.z<r.z)&&(r={x:i.x,z:i.z,clear:Math.max(i.r+.5,(zv[i.kind]??1)*i.scale)});return r}function Vv(e){return Lv(Math.round(e.z0),4599,1)>=(e.kind===`bowl`||e.kind===`split`?.55:e.kind===`cruise`?.2:0)||e.z1-e.z0<180?null:{side:Lv(Math.round(e.z0),4599,2)<.5?-1:1,e:24+Lv(Math.round(e.z0),4599,3)*14,z0:e.z0+30,z1:e.z1-30}}var Hv=46,Uv=class{constructor(t,n,r){e(this,`c`,void 0),e(this,`dens`,void 0),e(this,`m`,new Xe),e(this,`q`,new Tt),e(this,`v`,new D),e(this,`s`,new D),e(this,`a`,new D),e(this,`b`,new D),e(this,`xa`,new D),e(this,`ya`,new D),e(this,`za`,new D),e(this,`up`,new D(0,1,0)),e(this,`heads`,new Map),e(this,`flags`,void 0),e(this,`wireLine`,void 0),this.c=t,this.dens=r,this.flags=Pv(n)}chunk(e,t,n,r=[]){let i=this.c,a=(e,n,a,o,s,c)=>{if(e===`dr:l`&&(a===1||a===2))return t(e,n,a,o,s,c);let l=-n.elements[14],u=n.elements[12]-i.centerX(l),d=Math.abs(u)-i.halfWidth(l);!(e===`dr:l`&&a>=5)&&!to(i,l,d)||La(i,l,2.5)||r.length!==0&&Wv(r,u<0?-1:1,d,l)||t(e,n,a,o,s,c)},o=e*64,s=o+64;if(s<60)return;let c=[];for(let e=o;e<s;e+=8){let t=i.section(e);c.includes(t)||c.push(t)}for(let t of c){let r=Vv(t);r&&this.lift(e,r,a,n),t.kind===`split`&&this.splitHead(e,t,a)}this.wire(e,a,n,r);for(let t=-1;t<=1;t+=2)this.signatures(e,t,a),this.shore(e,t,a),this.cabin(e,t,a,n,c),this.clutter(e,t,a)}wirePlan(){if(this.wireLine!==void 0)return this.wireLine;let e=this.c;if(this.wireLine=null,e.biome!==`alpine`)return null;let t=null;for(let n=0;n<e.finishZ;){let r=e.section(n);if(r.kind===`lake`){t=r;break}n=r.z1}if(!t)return null;let n=e.ledges.find(e=>e.kind===`leap`&&e.z<t.z0),r=t.z0+80,i=Math.max(n?n.foot+140:0,r-620),a=Y_(e.seed,t.z0,-1)<Y_(e.seed,t.z0,1)?-1:1;return this.wireLine={z0:i,z1:r,side:a},this.wireLine}wire(e,t,n,r){let i=this.wirePlan();if(!i)return;let a=this.c,o=e*64,s=o+64;if(i.z1<o||i.z0>s+sv)return;n.push({side:i.side,e:cv,z0:Math.max(o,i.z0-4),z1:Math.min(s,i.z1+4),w:2.4});let c=e=>{let t=a.section(e).kind;return t!==`treerun`&&t!==`ravine`&&t!==`tunnel`&&t!==`street`&&t!==`bridge`&&to(a,e,cv)&&!La(a,e,6)&&!(r.length>0&&Wv(r,i.side,cv,e))};for(let e=Math.ceil(i.z0/sv);e*sv<=i.z1;e++){let n=e*sv;if(n<o||n>=s||!c(n))continue;this.bankPoint(i.side,cv,n-1,this.a),this.bankPoint(i.side,cv,n+1,this.b);let r=Math.atan2(-(this.b.z-this.a.z),this.b.x-this.a.x),a=this.bankPoint(i.side,cv,n,this.v),l=a.x,u=a.y-.3,d=a.z;t(`dr:l`,this.upright(l,u,d,r,1),4,1,1,1);let f=n+sv;if(f>i.z1||!c(f))continue;let p=this.bankPoint(i.side,cv,f,this.b);this.a.set(l,u+ov+.15,d),this.b.set(p.x,p.y-.3+ov+.15,p.z),this.xa.subVectors(this.b,this.a);let m=this.xa.length();this.xa.divideScalar(m),this.ya.copy(this.up).addScaledVector(this.xa,-this.xa.dot(this.up)).normalize(),this.za.crossVectors(this.xa,this.ya),this.m.makeBasis(this.xa.multiplyScalar(m),this.ya,this.za),this.m.setPosition(this.a),t(`dr:l`,this.m,2,1,1,1)}}bankPoint(e,t,n,r){let i=this.c,a=i.centerX(n)+e*(i.halfWidth(n)+t);return r.set(a,Qa(i,a,n),-n)}alongBank(e,t,n,r,i,a,o,s){this.bankPoint(e,t,n-r/2,this.a),this.bankPoint(e,t,n+r/2,this.b),this.xa.subVectors(this.b,this.a).normalize(),e>0&&this.xa.negate(),this.ya.copy(this.up).addScaledVector(this.xa,-this.xa.dot(this.up)).normalize(),this.za.crossVectors(this.xa,this.ya),this.bankPoint(e,t,n,this.v);let c=Math.min(this.v.y,(this.a.y+this.b.y)/2);return this.m.makeBasis(this.xa.multiplyScalar(i),this.ya.multiplyScalar(a),this.za.multiplyScalar(o)),this.m.setPosition(this.v.x,c-s,this.v.z),this.m}upright(e,t,n,r,i){return this.q.setFromAxisAngle(this.up,r),this.v.set(e,t,n),this.s.setScalar(i),this.m.compose(this.v,this.q,this.s)}signatures(e,t,n){let r=this.c,i=e*64,a=t<0?0:1;for(let o=0;o<13;o++){let s=i+o*5+2.5,c=Fv(r,s);if(c.k<=0||Lv(e,o*2+a,21)>c.k*1.15)continue;let l=Lv(e,o*2+a,22);if(c.kind===`gully`)n(`dr:l`,this.alongBank(t,9.9+l*.5,s,5,1+l*.12,.9+.45*Lv(e,o*2+a,23),1,.6),7,1,1,1);else if(c.kind===`ravine`||c.kind===`tunnel`){if(l>.55)continue;let r=Fa(c.sec.shape.limit)-.5+l*3;n(`dr:l`,this.alongBank(t,r,s,5,1.1+l*.5,1.2+1.3*Lv(e,o*2+a,23),1.4,1),7,1,1,1)}else c.kind===`bowl`&&n(`dr:l`,this.alongBank(t,10.2,s,5,.95+l*.15,.85+.45*Lv(e,o*2+a,23),1,.25),6,1,1,1)}for(let o=0;o<10;o++){let s=i+o*6.4+3.2,c=Fv(r,s);c.kind!==`benches`||Lv(e,o*2+a,31)>c.k*.85||n(`dr:s`,this.alongBank(t,9.4,s,rv,1.04,1,1,.05),2,1,1,1)}for(let e=0;e<6;e++){let a=i+e*11+(t<0?2:7.5),o=Fv(r,a);if(o.kind!==`chute`||o.k<.3)continue;let s=Math.floor(a/11),c=this.flags[s&1],l=this.bankPoint(t,9.3,a,this.v);n(`dr:s`,this.upright(l.x,l.y-.05,l.z,t<0?0:Math.PI,1),3,c.r,c.g,c.b)}for(let o=0;o<3;o++){let s=i+o*21+Lv(e,o*2+a,41)*12,c=Fv(r,s);if(c.kind!==`chute`||Lv(e,o*2+a,42)>c.k)continue;let l=Lv(e,o*2+a,43);n(`dr:l`,this.alongBank(t,10.4+l*1.6,s,5,.8+l*.5,.8+.6*Lv(e,o*2+a,44),1,.6),5,1,1,1)}}shore(e,t,n){let r=this.c,i=t<0?0:1;for(let a=0;a<8;a++){let o=e*64+Lv(e,a*2+i,71)*64,s=Fv(r,o);if(s.kind!==`lake`||s.k<.5||Lv(e,a*2+i,72)>.6)continue;let c=this.bankPoint(t,1.2+Lv(e,a*2+i,73)*5,o,this.v),l=Lv(e,a*2+i,74)<.6;n(`dr:s`,this.upright(c.x,c.y-.1,c.z,Lv(e,a*2+i,75)*6.28,l?1.1+Lv(e,a*2+i,76)*1.1:1.1),l?4:0,1,1,1)}}splitHead(e,t,n){let r=this.heads.get(t.z0);if(r===void 0&&(r=Bv(this.c,t),this.heads.set(t.z0,r)),!r)return;let i=r.z-r.clear;if(Math.floor(i/64)!==e)return;let a=this.c;n(`dr:l`,this.upright(r.x,a.ground(r.x,i)-.25,-i,0,1.4),3,1,1,1)}lift(e,t,n,r){let i=e*64,a=i+64;if(t.z1<i||t.z0>a)return;r.push({side:t.side,e:t.e,z0:Math.max(i,t.z0-4),z1:Math.min(a,t.z1+4),w:3.4});let o=Math.max(0,Math.ceil((i-t.z0)/Hv));for(let e=o;;e++){let r=t.z0+e*Hv;if(r>=a||r>t.z1)break;this.bankPoint(t.side,t.e,r-1,this.a),this.bankPoint(t.side,t.e,r+1,this.b);let i=Math.atan2(-(this.b.z-this.a.z),this.b.x-this.a.x),o=this.bankPoint(t.side,t.e,r,this.v),s=o.x,c=o.y,l=o.z;n(`dr:l`,this.upright(s,c-.3,l,i,1),1,1,1,1);let u=r+Hv;if(u>t.z1)continue;let d=this.bankPoint(t.side,t.e,u,this.b);this.a.set(s,c-.3+av,l),this.b.set(d.x,d.y-.3+av,d.z),this.xa.subVectors(this.b,this.a);let f=this.xa.length();this.xa.divideScalar(f),this.ya.copy(this.up).addScaledVector(this.xa,-this.xa.dot(this.up)).normalize(),this.za.crossVectors(this.xa,this.ya),this.m.makeBasis(this.xa.multiplyScalar(f),this.ya,this.za),this.m.setPosition(this.a),n(`dr:l`,this.m,2,1,1,1)}}cabin(e,t,n,r,i){let a=t<0?0:1,o=i.some(e=>e.kind===`bowl`||e.kind===`split`);if(Lv(e,a,51)>(o?.26:.09)*this.dens)return;let s=e*64+12+Lv(e,a,52)*40,c=14+Lv(e,a,53)*6;for(let e of i){let n=Vv(e);if(n&&n.side===t&&Math.abs(n.e-c)<9&&s>n.z0-10&&s<n.z1+10)return}r.push({side:t,e:c,z0:s-7,z1:s+7,w:6.5});let l=this.bankPoint(t,c,s,this.v),u=(t<0?Math.PI/2:-Math.PI/2)+(Lv(e,a,54)-.5)*.5;n(`dr:l`,this.upright(l.x,l.y-.35,l.z,u,1),0,1,1,1);let d=s+5.5;n(`dr:s`,this.alongBank(t,c-1.5,d,rv,1,1,1,.05),2,1,1,1);let f=this.bankPoint(t,c+3.2,s-4.2,this.v);n(`dr:s`,this.upright(f.x,f.y-.05,f.z,Lv(e,a,55)*6.28,1),1,1,1,1)}emberClutter(e,t,n){let r=t<0?0:1,i=e*64;for(let e=Eu(i);e<=Eu(i+64-.01);e++){let a=Tu(e,t),o=(e+.5)*28+(Lv(e,r,81)-.5)*16;if(o<i||o>=i+64)continue;let s=Lv(e,r,82);if(a===`formation`){let e=this.bankPoint(t,9.4+s*.8,o+3,this.v);n(`dr:s`,this.upright(e.x,e.y-.08,e.z,s*6.28,.9+.4*s),5,1,1,1)}else if(a===`stand`){if(s>.5)continue;let e=this.bankPoint(t,9.5+s*2,o-7,this.v);n(`dr:s`,this.upright(e.x,e.y-.05,e.z,s*9.1,1),1,1,1,1)}else s<.5&&n(`dr:s`,this.alongBank(t,11+s*12,o,2.4,1+s*.6,1,1+s*.4,.05),4,1,1,1)}}clutter(e,t,n){let r=this.c;if(r.biome===`volcanic`)return this.emberClutter(e,t,n);let i=t<0?0:1,a=Math.round((3+2*Lv(e,i,61))*this.dens),o=e*64;for(let s=0;s<a;s++){let a=s*2+i,c=o+Lv(e,a,62)*64,l=Fv(r,c),u=Lv(e,a,63)<.6&&!((l.kind===`gully`||l.kind===`bowl`||l.kind===`lake`)&&l.k>.2)?9.3+Lv(e,a,64)*1.1:11.5+Lv(e,a,64)*16,d=Lv(e,a,65),f;f=d<.34?0:d<.52?1:d<.74?4:d<.9?5:2;let p=.92+.1*Lv(e,a,66);if(f===2){n(`dr:s`,this.alongBank(t,u,c,rv,1,1,1,.05),2,p,p,p);continue}let m=this.bankPoint(t,u,c,this.v);n(`dr:s`,this.upright(m.x,m.y-.08,m.z,Lv(e,a,67)*6.28,.8+.5*Lv(e,a,68)),f,p,p,p)}}};function Wv(e,t,n,r){for(let i of e)if(!(i.side!==t||r<i.z0||r>i.z1)&&Math.abs(n-i.e)<i.w)return!0;return!1}function Gv(e,t){return e===`gully`?.8*t:e===`chute`?.3*t:e===`bowl`?.35*t:0}var Kv=av;function qv(e){return Vv(e)}function Jv(e,t,n,r){let i=t*64;if(i+64<60)return null;let a=[];for(let t=i;t<i+64;t+=8){let n=e.section(t);a.includes(n)||a.push(n)}let o=n<0?0:1,s=a.some(e=>e.kind===`bowl`||e.kind===`split`);if(Lv(t,o,51)>(s?.26:.09)*r)return null;let c=i+12+Lv(t,o,52)*40,l=14+Lv(t,o,53)*6;for(let e of a){let t=Vv(e);if(t&&t.side===n&&Math.abs(t.e-l)<9&&c>t.z0-10&&c<t.z1+10)return null}let u=e.centerX(c)+n*(e.halfWidth(c)+l),d=(n<0?Math.PI/2:-Math.PI/2)+(Lv(t,o,54)-.5)*.5;return{x:u,y:Qa(e,u,c)-.35,z:-c,yaw:d}}var Yv=new Set([`gate`,`bridge`,`arch`,`basalt`,`torii`,`lift`]),Xv=new Set([`gallery`,`icetunnel`,`lavatunnel`,`toriirow`]),Zv=new D(0,1,0),Qv=new Tt,$v=new D,ey=new Xe,ty=1;function q(){return ty=ty*1664525+1013904223>>>0,ty/4294967296}function J(e){ty=e>>>0||1,hl(e)}function Y(e,t,n,r,i,a){return H(sl(e,t,n,r),r,{pos:i,rot:a})}function ny(e,t,n,r,i,a){return H(sl(e,t,n,r,!0),r,{pos:i,rot:a})}function X(e,t,n,r,i=4){$v.set(t[0]-e[0],t[1]-e[1],t[2]-e[2]);let a=Math.max(.01,$v.length()),o=new z(n,n,a,i);return i===4&&o.rotateY(Math.PI/4),Qv.setFromUnitVectors(Zv,$v.normalize()),o.applyQuaternion(Qv),o.translate((e[0]+t[0])/2,(e[1]+t[1])/2,(e[2]+t[2])/2),H(o,r)}function ry(e,t,n,r,i,a,o){let s=Math.hypot(n-e,r-t),c=Math.atan2(r-t,n-e);return Y(s+.05,a,i,o,[(e+n)/2-a/2*Math.sin(c),(t+r)/2+a/2*Math.cos(c),0],[0,0,c])}function iy(e,t,n,r=.32){return H(new E(1,0),e,{pos:t,scale:n,rot:[q()*.5,q()*6.28,q()*.5],jitter:r})}function ay(e,t){return H(new E(1,1),W,{pos:e,scale:t,rot:[0,q()*3,0],jitter:.1})}function oy(e,t=`#FFB45E`){return new R(t).multiplyScalar(e?2.8:1.5)}function sy(e){return e?new R(`#FFC27A`).multiplyScalar(1.9):new R(`#2A2D48`)}function cy(e,t,n,r,i){let a=new L;return a.setAttribute(`position`,new M(new Float32Array([...e,...t,...n,...e,...n,...r]),3)),H(a,i)}function ly(e,t,n){let r=e.length-1,i=new Float32Array(r*18),a=0,o=e=>{i[a++]=e[0],i[a++]=e[1],i[a++]=e[2]};for(let n=0;n<r;n++)o(e[n]),o(e[n+1]),o(t[n+1]),o(e[n]),o(t[n+1]),o(t[n]);let s=new L;return s.setAttribute(`position`,new M(i,3)),H(s,n)}function uy(e,t,n,r,i){ey.makeRotationY(i).setPosition(t,n,r);for(let t of e)t.applyMatrix4(ey);return e}var dy=class{constructor(t,n,r,i){e(this,`ctx`,void 0),e(this,`x`,void 0),e(this,`z`,void 0),e(this,`yaw`,void 0),e(this,`c`,void 0),e(this,`s`,void 0),this.ctx=t,this.x=n,this.z=r,this.yaw=i,this.c=Math.cos(i),this.s=Math.sin(i)}gy(e,t){return this.ctx.gy(this.x+e*this.c+t*this.s,this.z-e*this.s+t*this.c)}range(e,t){let n=1/0,r=-1/0;for(let i=-2;i<=2;i++)for(let a=-2;a<=2;a++){let o=this.gy(i/2*e,a/2*t);n=Math.min(n,o),r=Math.max(r,o)}return[n,r]}out(e){return uy(e,this.x,0,this.z,this.yaw)}spot(e,t,n,r){return{x:this.x+e*this.c+n*this.s,y:t,z:this.z-e*this.s+n*this.c,yaw:r+this.yaw}}};function fy(e,t,n=0,r=.55){let i=e.side;return new dy(e,i*(e.post+t),n,-i*r)}function Z(e,t,n,r,i,a=.06){return vl(e,t,n,r,i,a)}var py=new R(`#6E4A36`),my=new R(`#4E3428`),hy=new R(`#8A6248`),gy=new R(`#F0E6D2`),Q=new R(`#2A2D48`),_y=new R(`#3A3046`);function vy(e,t=1){return e.low.clone().lerp(new R(`#9A94A8`),.45).multiplyScalar(t)}function yy(e){let[t,n]=Pv(e);return[t,gy,n,new R(`#2F6E78`),gy]}function by(e,t,n,r,i,a,o){let s=[],c=r/2,l=r*.36,u=1/0;for(let[r,i]of[[-1,-1],[1,-1],[1,1],[-1,1]])u=Math.min(u,e.gy(t+r*c,n+i*c));u-=1.4;let d=(e,r,a)=>{let o=(a-u)/(i-u),s=c+(l-c)*o;return[t+e*s,a,n+r*s]},f=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let[e,t]of f)s.push(Z(X(d(e,t,u),d(e,t,i),.34,a),u,i,.72,1.06));let p=4.6;for(let e=u+3.2;e<i-.5;e+=p){let t=Math.min(i,e+p);for(let n=0;n<4;n++){let[r,i]=f[n],[a,c]=f[(n+1)%4];s.push(X(d(r,i,e),d(a,c,e),.13,o)),s.push(X(d(r,i,e),d(a,c,t),.08,o)),s.push(X(d(a,c,e),d(r,i,t),.08,o))}}return s.push(ay([t,e.gy(t,n)-.2,n],[r*.55,.5,r*.55])),s}function xy(e,t){let n=e.getAttribute(`position`),r=new Float32Array(n.count);for(let e=0;e<n.count;e++)r[e]=t(n.getX(e),n.getY(e),n.getZ(e));return e.setAttribute(`aSway`,new M(r,1)),e}function Sy(e){return Math.sin(Math.PI*Math.max(0,Math.min(1,e)))}function Cy(e,t,n,r,i=.9){let a=[],o=Math.hypot(t[0]-e[0],t[1]-e[1],t[2]-e[2]),s=Math.max(4,Math.round(o/(i*1.5))),c=r=>[e[0]+(t[0]-e[0])*r,e[1]+(t[1]-e[1])*r-n*4*r*(1-r),e[2]+(t[2]-e[2])*r],l=t[0]-e[0],u=t[2]-e[2],d=Math.max(1e-6,l*l+u*u),f=(t,n)=>((t-e[0])*l+(n-e[2])*u)/d;for(let n=0;n<s;n++){let o=c(n/s),l=c((n+1)/s);if(a.push(xy(X(o,l,.04,_y,3),(e,t,n)=>.3*Sy(f(e,n)))),n===0)continue;let u=(e[0]===t[0]&&e[2]===t[2]?1:(t[0]-e[0])/Math.hypot(t[0]-e[0],t[2]-e[2]))*i*.45,d=(e[0]===t[0]&&e[2]===t[2]?0:(t[2]-e[2])/Math.hypot(t[0]-e[0],t[2]-e[2]))*i*.45,p=new L,m=[o[0],o[1]-i,o[2]];p.setAttribute(`position`,new M(new Float32Array([o[0]-u,o[1],o[2]-d,m[0],m[1],m[2],o[0]+u,o[1],o[2]+d,o[0]+u,o[1],o[2]+d,m[0],m[1],m[2],o[0]-u,o[1],o[2]-d]),3));let h=Sy(n/s);a.push(xy(H(p,r[n%r.length]),(e,t)=>h*(.3+.7*Math.min(1,(o[1]-t)/i))))}return a}function wy(e){let{p:t,clear:n,night:r}=e,i=e.biome===`glacier`,a=i?new R(`#6A7088`):py,o=i?new R(`#4A5068`):my,s=i?new R(`#7A8098`):hy,c=e.post+2.9,l=n+8,u=yy(t),d=[];for(let t of[-1,1])d.push(()=>{J(e.seed+t*7);let n=t*c,i=by(e,n,0,3.6,l,a,o);i.push(H(new F(2.9,2.4,4),o,{pos:[n,l+1.15,0],rot:[0,Math.PI/4,0]})),i.push(H(new F(2.4,1.5,4),W,{pos:[n,l+1.85,0],rot:[0,Math.PI/4,0],jitter:.08})),i.push(Y(2.6,.3,2.6,s,[n,l,0])),i.push(Z(Y(3.4,3.4,3.4,s,[n,l-1.85,0]),l-3.6,l,.82,1.04)),i.push(Y(3.6,.3,3.6,o,[n,l-3.55,0])),i.push(Y(1.8,1.1,.12,sy(r),[n,l-1.6,1.72])),i.push(Y(.12,1.1,1.8,sy(r),[n-t*1.72,l-1.6,0])),i.push(H(new j(.5,10,8),oy(r),{pos:[n,l-4.3,1.95]})),i.push(X([n,l+2.2,0],[n,l+8,0],.09,Q,5));let d=new F(.7,4.4,3);d.rotateZ(-t*Math.PI/2),d.scale(1,1,.12),i.push(H(d,u[0],{pos:[n-t*2.2,l+7.2,0]}));for(let e=0;e<2;e++){let r=n+(e===0?-.8:.8),a=9+(e===0?0:-2.2);i.push(Y(1.25,a,.06,u[(e+ +(t>0))*2%u.length],[r,l-1.6-a/2,1.95])),i.push(Y(1.25,.32,.08,u[3],[r,l-1.6-a+.16,1.97])),i.push(X([r-.8,l-1.5,1.95],[r+.8,l-1.5,1.95],.06,Q,4))}return i});return d.push(()=>{J(e.seed+3);let t=[],r=2*c,i=3.4,a=n+.35,d=n+i;for(let e of[-.85,.85]){t.push(Z(Y(r+1.2,.85,.7,s,[0,a,e]),a-.3,a+.3,.85,1.05)),t.push(Z(Y(r+1.2,.85,.7,s,[0,d,e]),d-.3,d+.3,.85,1.05));let n=Math.max(6,Math.round(r/4.2));for(let i=0;i<=n;i++){let s=-r/2+r*i/n;if(t.push(X([s,a,e],[s,d,e],.18,o)),i<n){let c=-r/2+r*(i+1)/n,l=i<n/2==(i%2==0);t.push(l?X([s,a,e],[c,d,e],.13,o):X([s,d,e],[c,a,e],.13,o))}}}t.push(gl(new z(.55,.55,r+1.6,10,1),W,{pos:[0,d+.42,0],rot:[0,0,Math.PI/2],scale:[.55,1,1.9]}));let f=Math.min(r*.5,22),p=n+i/2+.15;t.push(Y(f,2.9,.25,gy,[0,p,1.2])),t.push(Y(f,.42,.28,u[0],[0,p+.95,1.22])),t.push(Y(f,.42,.28,u[2],[0,p-.95,1.22]));let m=new z(2.1,2.1,.3,20);m.rotateX(Math.PI/2),t.push(H(m,Q,{pos:[0,p,1.4]}));let h=new F(1.35,1.7,3);h.scale(1,1,.1),t.push(H(h,gy,{pos:[0,p+.1,1.58]}));let g=new F(.52,.6,3);g.scale(1,1,.1),t.push(H(g,W,{pos:[0,p+.65,1.66]}));for(let e of[-1,1])t.push(...Cy([e*c,l-.4,.3],[e*f*.52,n+i+.4,.3],1.2,u,1));return t}),{steps:d,spots:[],ice:!1}}function Ty(e){let{p:t,clear:n,night:r,biome:i}=e,a=i===`blossom`,o=i===`volcanic`,s=a?new R(`#5A2F42`):o?U(t.low,.72):i===`glacier`?new R(`#6A7088`):py,c=a?new R(`#2E2230`):o?U(t.low,.55):i===`glacier`?new R(`#4A5068`):my,l=a?new R(`#3A2A36`):o?U(t.low,.62):hy,u=e.post+1.6,d=a?3.2:0,f=e=>n+.2+(Math.abs(e)<u?d*(1-(e/u)**2):0),p=[],m=[];p.push(()=>{J(e.seed+11);let t=[],n=u+30,r=Math.round(2*n/3);for(let e=0;e<r;e++){let i=-n+2*n*e/r,a=-n+2*n*(e+1)/r,o=f(i),s=f(a);t.push(ry(i,o,a,s,4.2,.9,l))}for(let e of[-1.75,1.75]){let n=Math.round(2*u/3.2);for(let r=0;r<=n;r++){let i=-u+2*u*r/n,l=f(i)+1.1,d=o?2:3;if(t.push(X([i,l,e],[i,l+d,e],o?.32:.17,c)),r<n){let p=-u+2*u*(r+1)/n,m=f(p)+1.1;t.push(X([i,l+d,e],[p,m+d,e],.22,s)),o||t.push(r%2==0==r<n/2?X([i,l,e],[p,m+d,e],.1,c):X([i,l+d,e],[p,m,e],.1,c)),a&&t.push(X([i,l+d+.25,e],[p,m+d+.25,e],.13,gy))}}for(let n of[-1,1])for(let r=u;r<u+30;r+=2.5){let i=f(n*r)+1.1;t.push(X([n*r,i,e],[n*r,i+1.2,e],.07,c)),t.push(X([n*r,i+1.2,e],[n*(r+2.5),i+1.2,e],.07,s))}}if(t.push(Y(2*n,.18,.7,W,[0,f(u)+1.15,1.3])),!a)for(let e of[-1.75,1.75])t.push(Y(2*u,.16,.45,W,[0,f(0)+1.1+(o?2:3)+.2,e]));return t});for(let t of[-1,1])p.push(()=>{J(e.seed+13+t);let n=[];for(let r=0;r<5;r++){let i=t*(u+r*7+(o?1.8:0)),a=f(i);if(o){let t=Math.min(e.gy(i,-1.5),e.gy(i,1.5))-1.5;n.push(Z(H(new z(1.5,1.9,a-t,6),s,{pos:[i,(a+t)/2,0]}),t,a,.7,1)),n.push(H(new z(1.7,1.7,.4,6),W,{pos:[i,a-.1,0]}));continue}for(let t of[-1,1]){let r=e.gy(i,t*3.6)-1;n.push(Z(X([i,r,t*3.6],[i,a,t*1.6],.26,s),r,a,.75,1.05)),n.push(ay([i,e.gy(i,t*3.6)-.2,t*3.6],[.8,.35,.8]))}let l=Math.min(e.gy(i,3.6),e.gy(i,-3.6));for(let e=l+3;e<a-1.5;e+=5){let t=3.6+-2*((e-l)/(a-l)),r=3.6+-2*Math.min(1,(e+5-l)/(a-l));n.push(X([i,e,-t],[i,e,t],.14,c)),e+5<a&&(n.push(X([i,e,-t],[i,e+5,r],.09,c)),n.push(X([i,e,t],[i,e+5,-r],.09,c)))}r>0&&n.push(X([i-t*7,a-2.5,0],[i,a-.6,0],.1,c))}if(o||a){let e=t*u,i=f(e)+1.1;n.push(H(new z(.55,.3,.6,7),Q,{pos:[e,i+2.2,2.2]})),n.push(H(new j(.55,10,8),oy(r||o,o?`#FF9A40`:`#FFB45E`),{pos:[e,i+2.9,2.2],scale:[1,o?1.4:1.2,1]})),n.push(X([e,i,2.2],[e,i+2,2.2],.08,c,5))}return n});for(let e=0;e<18;e++){let t=(e+.5)/18,n=-u*.92+2*u*.92*t+(e*7919%13/13-.5)*1.2;m.push({x:n,y:f(n)+1,z:1.05,yaw:0})}return{steps:p,spots:m,ice:!1}}function Ey(e){let{p:t,clear:n,biome:r}=e,i=r===`glacier`,a=e.post,o=a+6,s=(1-(a/o)**4)**.25,c=(n+2.2)/s,l=e=>{let t=Math.cos(e),n=Math.sin(e);return[o*Math.sign(t)*Math.sqrt(Math.abs(t)),c*Math.sqrt(Math.abs(n))]},u=[0];for(let e=1;e<=64;e++){let[t,n]=l((e-1)/64*(Math.PI/2)),[r,i]=l(e/64*(Math.PI/2));u.push(u[e-1]+Math.hypot(r-t,i-n))}let d=e=>{let t=e*u[64],n=1;for(;n<64&&u[n]<t;)n++;let r=(t-u[n-1])/Math.max(1e-6,u[n]-u[n-1]);return(n-1+r)/64*(Math.PI/2)},f=i?[new R(`#7FC4E6`),new R(`#A8DDF2`),new R(`#5E9FD0`)]:[U(t.low,.6),U(t.low,.75),U(t.low,.5)],p=[];for(let t of[0,1])p.push(()=>{J(e.seed+21+t);let r=[];for(let e=0;e<16;e++){let n=t?Math.PI-d((e+.5)/16):d((e+.5)/16),[i,a]=l(n),s=i/o,u=a/c,p=Math.hypot(s,u)||1,m=6.5+(1-Math.abs(Math.sin(n)))*4,h=i+s/p*m*.98,g=a+u/p*m*.9;r.push(iy(f[e%3],[h,g,(q()-.5)*2],[m*.95,m*.8,6.5+q()*2.5],.3)),e%2==0&&r.push(iy(f[(e+1)%3],[h+(q()-.5)*3,g+(q()-.2)*2,(q()-.5)*6],[m*.6,m*.55,4.5],.28)),Math.abs(Math.cos(n))<.75&&r.push(ay([h,g+m*.6,0],[m*.85,.9,4.6]))}t||(r.push(iy(f[1],[0,c+6.2,0],[7.5,6.2,8],.3)),r.push(ay([0,c+11.4,0],[6.2,1.3,5])));let a=t?-1:1;r.push(iy(f[2],[a*(o+6),e.gy(a*(o+6),0)+2,0],[8,9,9],.3)),r.push(iy(f[0],[a*(o+9),e.gy(a*(o+9),2)+1,3],[6,6,6],.3));let s=i?new R(`#E4F6FF`):oy(!0,`#FF8A3C`);for(let e=0;e<9;e++){let e=t?Math.PI-d(.35+.65*q()):d(.35+.65*q()),[a,o]=l(e),c=i?1.2+q()*2:.6+q()*.8;o-c<n+.5||(i?r.push(H(new F(.25+q()*.25,c,5),s,{pos:[a,o-c/2+.2,(q()-.5)*5],rot:[Math.PI,0,0]})):r.push(Y(.3,c,1.8+q()*2,s,[a,o+.2,(q()-.5)*4],[0,0,q()-.5])))}return r});return{steps:p,spots:[],ice:i}}function Dy(e){let{p:t,clear:n}=e,r=e.post+4.6,i=$l(t),a=i.rock[1],o=i.rock[0],s=i.broke,c=oy(!0,`#FFA040`),l=oy(!0,`#FF6A30`),u=[];for(let t of[-1,1])u.push(()=>{J(e.seed+31+t);let i=[],u=new Uc,d=[[0,0,1.7,n+8.5],[1.9,1.2,1.3,n+3.5],[-1.6,1.5,1.2,n+1.5],[1.4,-1.8,1.25,n-2],[-1.9,-1.3,1.4,n+5.5],[3.2,-.2,1,n-6],[-3.1,.4,1.05,n-4]];for(let[n,i,c,l]of d){let d=t*r+n,f=e.gy(d,i)-2,p=q()*6.28,m=n===0?0:.15+q()*.35;qc(u,{x:d,z:i,y:f,r:c*1.06,h:l-f,foot:0,yaw:q(),slant:[Math.cos(p)*m,Math.sin(p)*m],col:n===0?o:a,top:m<.3?Ql:null,broke:s,drums:e.low?1:3},q);for(let t=0;t<2;t++){let n=p+2.1+t*2.3,r=c*(.52-t*.08),m=d+Math.cos(n)*(c+r*.72),h=i+Math.sin(n)*(c+r*.72);if(Math.abs(m)<e.post+1.2)continue;let g=.2+q()*.5;qc(u,{x:m,z:h,y:f,r,h:(l-f)*(.5+q()*.3-t*.12),foot:0,yaw:q(),slant:[Math.cos(n)*g,Math.sin(n)*g],col:t?o:a,top:q()<.4?Ql:null,broke:s},q)}}i.push(u.build());let f=t*r,p=n+8.5;return i.push(H(new z(1.9,1.1,1.3,8),Q,{pos:[f,p+.75,0]})),i.push(H(new F(1.7,4.2,7),c,{pos:[f,p+3.1,0],jitter:.3})),i.push(H(new F(1.1,3,6),l,{pos:[f+.6,p+2.5,.4],jitter:.2})),i});return u.push(()=>{J(e.seed+35);let t=[],i=2*r+7;for(let[e,r,s]of[[n+1.6,.6,1.4],[n+1.6,-1.6,1.3],[n+3.8,-.5,1.45]]){let c=new z(s,s,i,6);c.rotateZ(Math.PI/2),t.push(H(c,e>n+3?o:a,{pos:[0,e,r]}))}t.push(ay([0,n+5.3,-.5],[i*.45,.5,1.3]));for(let e=-6;e<=6;e++){let i=r/7.5*e;t.push(Y(.22,1.1,.2,l,[i,n+1.7,2],[0,0,e%2*.5-.25])),e%3==0&&t.push(Y(.9,.2,.2,l,[i,n+2.15,2]))}return t}),{steps:u,spots:[],ice:!1}}function Oy(e){let{clear:t,night:n}=e,r=e.post+3.2,i=new R(`#93405A`),a=new R(`#6A2A40`),o=new R(`#24202E`),s=[],c=t+9;return s.push(()=>{J(e.seed+41);let a=[];for(let s of[-1,1]){let l=s*r,u=e.gy(l,0)-2;a.push(Z(H(new z(1.75,2.05,c-u,14),i,{pos:[l,(c+u)/2,0]}),u,c,.7,1.05)),a.push(H(new z(2.5,2.8,2.6,14),o,{pos:[l,e.gy(l,0)+.6,0]})),a.push(ay([l,e.gy(l,0)+1.8,0],[2.1,.45,2.1])),a.push(H(new j(.75,12,8),oy(n),{pos:[l,t-3,2.6],scale:[1,1.3,1]})),a.push(Y(.9,.2,.9,o,[l,t-1.9,2.6])),a.push(Y(.9,.2,.9,o,[l,t-4.1,2.6]))}return a}),s.push(()=>{let e=[];e.push(Z(Y(2*r+6,1.8,1.3,i,[0,t+1.35,0]),t+.45,t+2.25,.85,1.05)),e.push(Y(1.1,c-t-2.4,.9,a,[0,(t+1.75+c-.6)/2,0])),e.push(Y(3,4,.35,o,[0,t+4.6,.7])),e.push(Y(2.4,3.3,.38,new R(`#C9A867`),[0,t+4.6,.72]));let n=2*r+12;for(let t=0;t<14;t++){let r=-n/2+n*t/14,a=-n/2+n*(t+1)/14,s=e=>2.2*(Math.abs(e)/(n/2))**2.6;e.push(X([r,c+.3+s(r),0],[a,c+.3+s(a),0],1.05,i,4)),e.push(X([r,c+1.5+s(r)*1.15,0],[a,c+1.5+s(a)*1.15,0],1.2,o,4)),e.push(X([r,c+2.45+s(r)*1.15,0],[a,c+2.45+s(a)*1.15,0],.55,W,4))}return e}),{steps:s,spots:[],ice:!1}}function ky(e,t,n,r){let i=[];i.push(H(new F(e*.74,e*.28,4,1),n,{pos:[0,t+e*.12,0],rot:[0,Math.PI/4,0]})),i.push(Y(e,.45,e,n,[0,t,0])),i.push(H(new F(e*.66,e*.22,4,1),W,{pos:[0,t+e*.17,0],rot:[0,Math.PI/4,0],jitter:.06}));for(let[n,a]of[[-1,-1],[1,-1],[1,1],[-1,1]])i.push(X([n*e*.38,t,a*e*.38],[n*e*.6,t+e*.12,a*e*.6],.22,r));return i}function Ay(e){let{p:t,night:n,biome:r}=e,i=fy(e,27,0,.5),[a,o]=i.range(11*1.4,12*1.4),s=o+.6-(o+.6-a)/1.4,c=o+.6,l=r===`volcanic`,u=r===`blossom`,d=l?U(t.low,.62):vy(t,.95),f=l?U(t.low,.8):u?new R(`#EDE4D8`):r===`glacier`?new R(`#7A6458`):py,p=u?new R(`#3A2A36`):l?Q:my,m=u?new R(`#3E3A50`):new R(`#3A3448`),h=l?oy(!0,`#FF9A50`):sy(n),g=yy(t),_=[];_.push(()=>{J(e.seed+51);let n=[];if(n.push(Z(Y(21,c-s+2,23,vy(t,.8),[0,(c+s-2)/2,2.5]),s-2,c,.7,1)),n.push(Y(21.2,.25,23.2,W,[0,c+.05,2.5])),n.push(Z(Y(18,5,12,d,[0,c+2.5,0]),c,c+5,.82,1)),n.push(Z(Y(17.8,5,11.8,f,[0,c+7.5,0]),c+5,c+10,.88,1.05)),u){for(let e=-9;e<=9.01;e+=3)n.push(Y(.35,10,.25,p,[e,c+5,6.05]));n.push(Y(18,.4,.3,p,[0,c+5,6.08]))}for(let e=0;e<4;e++)n.push(Y(2,1.6,.2,h,[-6.4+12.8/3*e,c+2.6,6.02]));for(let e=0;e<5;e++)n.push(Y(1.6,1.8,.2,h,[-6.8+13.6/4*e,c+7.6,5.92]));return n.push(Y(2.4,3.4,.25,p,[0,c+1.7,6.05])),n}),_.push(()=>{J(e.seed+52);let r=[],i=c+10;if(u)r.push(...uy(ky(22,0,m,p),0,i,0,0).map(e=>e.scale(1,1,16/22))),r.push(...uy(ky(18*.6,0,m,p),0,i+4.2,0,0)),r.push(Y(9,3.4,6,f,[0,i+2.4,0]));else{let e=12/Math.SQRT2;r.push(H(new I(17.8,e,e),U(f,.9),{pos:[0,i,0],rot:[Math.PI/4,0,0]}));let n=6/Math.cos(Math.PI/4)+1.8;for(let e of[-1,1])r.push(Y(20.4,.5,n,m,[0,i+3-.3,e*3.35],[e*Math.PI/4,0,0])),r.push(gl(new I(20.6,.8,n-.3,2,1,2),W,{pos:[0,i+3+.3,e*3.25],rot:[e*Math.PI/4,0,0]}));r.push(gl(new z(.75,.75,20.6,10),W,{pos:[0,i+6-.05,0],rot:[0,0,Math.PI/2],scale:[.7,1,1]})),r.push(Y(1.4,4.2,1.4,vy(t,.9),[18/4,i+6,-1.5])),r.push(Y(1.8,.5,1.8,W,[18/4,i+6+2.2,-1.5]))}r.push(Y(19,.35,2.2,p,[0,c+5.2,7.1]));for(let e=-9;e<=9.01;e+=1.5)r.push(Y(.14,1.1,.14,p,[e,c+5.9,8.1]));if(r.push(Y(19,.16,.2,p,[0,c+6.45,8.1])),r.push(Y(19,.14,.32,W,[0,c+6.6,8.1])),u)for(let e=0;e<5;e++)r.push(H(new j(.42,10,8),oy(n),{pos:[-7.5+15/4*e,c+4.4,7.7],scale:[1,1.3,1]}));else r.push(H(new j(.3,8,6),oy(n),{pos:[1.7,c+3.2,6.4]}));return r.push(X([-10.2,c,12],[-10.2,c+15,12],.12,Q,6)),r.push(Y(.06,5.5,2.2,g[0],[-10.2,c+11.6,13.2])),r}),_.push(()=>{J(e.seed+53);let t=[];for(let e=0;e<4;e++){let n=-6.5+13/3*e,r=10.6+e%2*1.2;t.push(X([n,c,r],[n,c+2.8,r],.06,Q,5)),t.push(H(new F(1.9,.75,8),e%2?gy:g[0],{pos:[n,c+2.9,r]})),t.push(H(new F(1.5,.45,8),W,{pos:[n,c+3.25,r]})),t.push(H(new z(.75,.75,.12,10),hy,{pos:[n,c+.85,r]}))}for(let e=-10;e<=10.01;e+=1.6)t.push(Y(.12,1,.12,p,[e,c+.5,13.7]));return t.push(Y(20.5,.14,.18,p,[0,c+1,13.7])),t});let v=[],y=1.4,b=e=>e.map(e=>e.translate(0,-c,0).scale(y,y,y).translate(0,c,0));for(let e=0;e<10;e++)v.push(i.spot(y*(-7.8+15.6/9*e),c+.05,y*(12.6+e*3%4*.25),0));return{steps:_.map(e=>()=>i.out(b(e()))),spots:v,ice:!1}}function jy(e,t,n,r){let i=[],[a]=e.range(t,t),o=n-a;i.push(iy(r[0],[0,a+o*.4,0],[t*1.05,o*.75,t*1],.25));for(let e=0;e<6;e++){let n=e/6*6.28+q(),s=t*(.6+q()*.25);i.push(iy(r[e%r.length],[Math.cos(n)*s,a+o*(.25+q()*.3),Math.sin(n)*s],[t*.55,o*(.45+q()*.3),t*.5],.3))}return i.push(ay([0,n-.2,0],[t*.85,.7,t*.8])),i}function My(e){let{p:t,night:n,biome:r}=e,i=fy(e,22,0,.45),a=r===`volcanic`,o=a?U(t.low,.62):vy(t,.92),s=a?U(t.low,.45):vy(t,.72),c=a?[U(t.low,.55),U(t.low,.68)]:[U(t.low,.8),U(t.lowLit,.8)],l=a?oy(!0,`#FF8A3C`):sy(n),u=4.4,d=[],[,f]=i.range(7,7),p=f+5,m=p+24;return d.push(()=>(J(e.seed+61),jy(i,9,p+.6,c))),d.push(()=>{J(e.seed+62);let n=[];n.push(Z(H(new z(u,u*1.15,m-p+1,12),o,{pos:[0,(p+m)/2-.5,0]}),p,m,.75,1.02,.1));for(let e of[p+7,p+15,m-1])n.push(H(new z(u*1.1,u*1.1,.6,12),s,{pos:[0,e,0]})),n.push(H(new z(u*1.12,u*1.1,.25,12),W,{pos:[0,e+.42,0]}));for(let[e,t]of[[p+4,.2],[p+11,-.4],[p+11,.7],[p+19,.1]])n.push(Y(.7,2.2,.4,l,[Math.sin(t)*4.42,e,Math.cos(t)*4.42],[0,t,0]));for(let e=0;e<12;e++){if(e>=2&&e<=4)continue;let t=e/12*6.28,r=1.6+(e===5||e===1?-.7:0);n.push(Y(1.5,r,.9,o,[Math.sin(t)*4.2,m+r/2,Math.cos(t)*4.2],[0,t,0])),n.push(Y(1.55,.25,1,W,[Math.sin(t)*4.2,m+r+.1,Math.cos(t)*4.2],[0,t,0]))}n.push(iy(s,[Math.sin(2.2)*u,m-1.4,Math.cos(2.2)*u],[1.6,1.8,1.4],.4)),n.push(ay([0,m+.1,0],[u*.9,.4,u*.9])),n.push(X([0,m,0],[0,m+9,0],.11,Q,6));let r=new I(3.6,2,.06,6,1,1);return n.push(H(r,yy(t)[0],{pos:[1.85,m+7.6,0],jitter:.25})),n}),{steps:d.map(e=>()=>i.out(e())),spots:[],ice:!1}}function Ny(e){let{p:t,night:n}=e,r=fy(e,24,0,.4),[,i]=r.range(8,8),a=i+6,o=[];return o.push(()=>(J(e.seed+71),jy(r,10,a+.6,[new R(`#6E8CB8`),new R(`#9CC2E2`),U(t.low,.85)]))),o.push(()=>{J(e.seed+72);let t=[],r=new R(`#C9D2E2`),i=new R(`#E8EEF8`);t.push(Z(H(new z(6.4,7,9,16),r,{pos:[0,a+4.5,0]}),a,a+9,.8,1.02)),t.push(H(new z(7.2,7.2,.6,16),Q,{pos:[0,a+9,0]})),t.push(gl(new j(6.6,18,10,0,Math.PI*2,0,Math.PI/2),i,{pos:[0,a+9.2,0]}));let o=new j(6.66,4,10,-.28,.56,.05,Math.PI/2-.05);t.push(gl(o,Q,{pos:[0,a+9.2,0]})),t.push(X([0,a+10,.5],[0,a+15.5,6.2],1.05,new R(`#5A6488`),10)),t.push(H(new z(1.2,1.2,.5,10),Q,{pos:[0,a+15.6,6.3],rot:[-.85,0,0]})),t.push(gl(new A(5.6,.7,6,18),W,{pos:[0,a+11.6,0],rot:[Math.PI/2,0,0],scale:[1,1,.5]}));let s=n?oy(!0,`#CFE4FF`):new R(`#3A4466`);for(let e=0;e<10;e++){let n=e/10*6.28;t.push(Y(1.1,1.6,.3,s,[Math.sin(n)*6.55,a+5,Math.cos(n)*6.55],[0,n,0]))}t.push(X([-6,a,-4],[-6,a+22,-4],.16,Q,5));for(let e=a+4;e<a+22;e+=4)t.push(X([-6.8,e,-4],[-5.2,e,-4],.06,Q,4));return t.push(H(new j(.35,8,6),oy(!0,`#FF8090`),{pos:[-6,a+22.3,-4]})),t}),{steps:o.map(e=>()=>r.out(e())),spots:[],ice:!1}}function Py(e){let{p:t,night:n}=e,r=new dy(e,e.side*(e.post+17),0,0),i=[],a=r.gy(0,30)+30,o=r.gy(0,-16)+5,s=e=>o+((e- -16)/46)**1.35*(a-o),c=yy(t);return i.push(()=>{J(e.seed+81);let t=[];for(let e=0;e<16;e++){let n=-16+46*e/16,r=-16+46*(e+1)/16;t.push(X([0,s(n),n],[0,s(r),r],2.4,hy,4)),t.push(X([0,s(n)+.45,n],[0,s(r)+.45,r],1.5,W,4));for(let i of[-1.9,1.9])t.push(X([i,s(n)+1,n],[i,s(r)+1,r],.08,my)),e%2==0&&t.push(X([i,s(n),n],[i,s(n)+1,n],.07,my));if(e%3==0)for(let r of[-1.9,1.9]){t.push(X([r,s(n)+1,n],[r,s(n)+2.6,n],.05,Q,4));let i=new I(.05,.8,1.1);t.push(H(i,c[e/3%c.length],{pos:[r,s(n)+2.2,n-.55]}))}}return t}),i.push(()=>{J(e.seed+82);let t=[];for(let e=-14;e<30;e+=6){let n=s(e)-.6;for(let i of[-1.8,1.8]){let a=r.gy(i*1.8,e)-1;t.push(Z(X([i*1.8,a,e],[i,n,e],.22,py),a,n,.72,1.05))}let i=Math.min(r.gy(-3.2,e),r.gy(3.2,e));for(let r=i+3;r<n-1;r+=4.5)t.push(X([-3,r,e],[3,r,e],.1,my)),r+4.5<n&&t.push(X([-3,r,e],[3,r+4.5,e],.07,my));e+6<30&&t.push(X([0,n-1.5,e],[0,s(e+6)-3,e+6],.1,my))}let i=s(30);t.push(Y(5.5,4,5,py,[0,i+1.5,31.5])),t.push(H(new F(4.6,2.6,4),new R(`#3A3448`),{pos:[0,i+4.8,31.5],rot:[0,Math.PI/4,0]})),t.push(H(new F(4,1.8,4),W,{pos:[0,i+5.4,31.5],rot:[0,Math.PI/4,0]})),t.push(Y(2.6,1.2,.2,sy(n),[0,i+2,28.95])),t.push(Y(4.4,.5,1.4,my,[0,s(-16)+.1,-16.4]));for(let[e,i]of[[-6,6],[6,-8]]){let a=r.gy(e,i);t.push(X([e,a-1,i],[e,a+26,i],.2,Q,6)),t.push(Y(2.6,1,.6,Q,[e,a+26.4,i])),t.push(Y(2.2,.6,.2,oy(n,`#E8F0FF`),[e,a+26.4,i+.35]))}return t}),{steps:i.map(e=>()=>r.out(e())),spots:[],ice:!1}}function Fy(e){let{p:t,biome:n}=e,r=n===`volcanic`,i=fy(e,34,0,.62),[a,o]=i.range(22,6),s=o+30,c=r?[U(t.low,.48),U(t.low,.6),U(t.low,.4)]:[new R(`#46506E`),new R(`#566282`),new R(`#3A4460`)],l=r?[oy(!0,`#FF8A3C`),oy(!0,`#FFB050`),new R(`#3A2A30`)]:[new R(`#CFEFFF`),new R(`#F0FAFF`),new R(`#A8DCF4`)],u=[];for(let t of[-1,1])u.push(()=>{J(e.seed+91+t);let n=[];for(let e=0;e<7;e++){let r=e/7,i=a+r*(s-a),o=(s-a)/7*(.75+q()*.5),l=12+q()*6-r*5,u=t*(8.2+l/2+(q()-.5)*2);n.push(Z(Y(l+3,o,8+q()*3,c[e%3],[u,i+o/2,-5-e*.9-q()],[0,(q()-.5)*.14,(q()-.5)*.05*t]),i,i+o,.78,1.04)),q()<.7&&n.push(Y(l*.8,.36,2.2,W,[u,i+o+.1,-2.6-e*.9]))}return n.push(iy(c[1],[t*5.4,s+.5,-2],[5,2.2,4],.22)),n.push(ay([t*5.4,s+2.6,-2.2],[4.6,.8,3.6])),n});return u.push(()=>{J(e.seed+95);let t=[];t.push(Y(15,s-a,3,r?c[0]:new R(`#7FB4DA`),[0,(s+a)/2,-2.4]));for(let e=0;e<26;e++){let n=-8.4+16.8*(e+q()*.6)/26,i=(s-a)*(.62+q()*.38),o=s+1-(1-Math.abs(n)/9)*1.5-q()*4,c=.7+q()*.75;t.push(H(new z(c*.55,c*1.1,i,6,2),l[e%3==2&&r?0:e%3],{pos:[n,o-i/2,-.6+q()*1.4],jitter:.16}))}for(let e=0;e<14;e++){let n=1.5+q()*3;t.push(H(new F(.28+q()*.26,n,5),l[1],{pos:[-8+e*1.25,s-n/2+.2,1.1],rot:[Math.PI,0,0]}))}for(let e=0;e<6;e++)t.push(H(new E(1,1),l[e%2],{pos:[(q()-.5)*14,a+.8,2+q()*3],scale:[3.5+q()*2,1.4,2.6],jitter:.2}));return t}),{steps:u.map(e=>()=>i.out(e())),spots:[],ice:!1}}function Iy(e){let{p:t,biome:n,night:r}=e,i=fy(e,21,0,.5),[a,o]=i.range(7,7),s=n===`volcanic`?U(t.low,.6):vy(t,.95),c=n===`volcanic`?U(t.low,.45):vy(t,.75),l=[],u=o+2.4;return l.push(()=>{J(e.seed+101);let t=[];return t.push(Z(Y(14,u-a+2,14,c,[0,(u+a-2)/2,0]),a-2,u,.7,1)),t.push(Y(14.2,.3,14.2,W,[0,u+.05,0])),t.push(Y(10,2.4,10,s,[0,u+1.2,0])),t.push(Y(10.2,.3,10.2,W,[0,u+2.5,0])),t}),n===`blossom`?l.push(()=>{J(e.seed+102);let t=[],n=u+2.4,i=oy(!0,`#FFB45E`);t.push(H(new z(3.4,4,2.2,6),s,{pos:[0,n+1.1,0]})),t.push(Z(H(new z(1.5,1.7,9,8),s,{pos:[0,n+6.6,0]}),n+2,n+11,.8,1.02)),t.push(H(new z(4.2,3,1.6,6),s,{pos:[0,n+11.8,0]})),t.push(Y(5.2,4.2,5.2,c,[0,n+14.7,0]));for(let e of[0,Math.PI/2,Math.PI,-Math.PI/2])t.push(Y(2.4,2.6,.3,r?i:new R(`#E8D2A8`),[Math.sin(e)*2.62,n+14.9,Math.cos(e)*2.62],[0,e,0]));t.push(H(new F(6.6,3.4,6),c,{pos:[0,n+18.4,0]})),t.push(H(new F(5.6,2.4,6),W,{pos:[0,n+19,0],jitter:.08}));for(let e=0;e<6;e++){let r=e/6*6.28;t.push(H(new j(.5,6,4),c,{pos:[Math.cos(r)*6.2,n+17.2,Math.sin(r)*6.2]}))}return t.push(H(new j(1.1,10,8),s,{pos:[0,n+21.2,0]})),t.push(H(new F(.9,1.6,8),s,{pos:[0,n+22.6,0]})),t}):l.push(()=>{J(e.seed+103);let t=[],r=u+2.4,i=n===`volcanic`?oy(!0,`#FF9A40`):oy(!0,`#CFF4FF`);t.push(Z(H(new z(3.4,5.2,14,10),s,{pos:[0,r+7,0],jitter:.25}),r,r+14,.78,1,.1));for(let e=0;e<5;e++){let n=-.9+e*.45;t.push(X([Math.sin(n)*4.9,r+.3,Math.cos(n)*4.9],[Math.sin(n)*3.3,r+12,Math.cos(n)*3.3],.45,c,5))}t.push(H(new z(4,3.4,5,10),s,{pos:[0,r+16.4,0]})),t.push(H(new j(4.1,12,6),s,{pos:[0,r+18.6,0],scale:[1,.55,.8]})),t.push(H(new j(2.8,12,10),s,{pos:[0,r+22,-.2],jitter:.15})),t.push(H(new F(2.2,3.6,8),s,{pos:[0,r+24.2,-1.6],rot:[-.7,0,0]})),t.push(gl(new j(1.95,12,10),new R(`#1C1A2C`),{pos:[0,r+21.7,1.25],scale:[1,1.1,.7]}));for(let e of[-.7,.7])t.push(H(new j(.34,8,6),i,{pos:[e,r+22,2.45],scale:[1.3,.8,.6]}));t.push(ay([0,r+24,-.6],[2.3,.7,2.2]));for(let e of[-1,1])t.push(ay([e*2.8,r+19.8,0],[1.9,.55,2.2]));for(let e of[-1,1])t.push(X([e*3.6,r+17.5,.4],[e*.9,r+12.6,4],1.15,s,8));return t.push(H(new j(1.5,10,8),c,{pos:[0,r+12.4,4.2],scale:[1.4,1,1]})),t.push(X([0,r-2.2,4.4],[0,r+25.5,4.4],.55,c,7)),t.push(H(new E(1.3,0),i,{pos:[0,r+26.8,4.4],scale:[1,1.6,1]})),t.push(H(new A(1.4,.25,5,10),c,{pos:[0,r+25.6,4.4],rot:[Math.PI/2,0,0]})),t}),{steps:l.map(e=>()=>i.out(e())),spots:[],ice:!1}}function Ly(e){let{p:t,night:n}=e,r=fy(e,18,0,.5),[i,a]=r.range(7,7),o=a+1.5;return{steps:[()=>(J(e.seed+111),r.out(Ry(n,o,i,t)))],spots:[],ice:!1}}function Ry(e,t,n,r){let i=new R(`#2E2A3E`),a=new R(`#24182A`),o=new R(`#8E2E46`),s=new R(`#5E5468`),c=[];c.push(Z(Y(13,t-n+2,13,vy(r,.85),[0,(t+n-2)/2,0]),n-2,t,.7,1)),c.push(Y(13.2,.3,13.2,W,[0,t+.05,0]));let l=t;for(let t=0;t<5;t++){let n=8.6-t*1.15,r=t===0?4.4:3.2;c.push(Z(Y(n,r,n,o,[0,l+r/2,0]),l,l+r,.9,1.03));for(let e of[-1,1])for(let t of[-1,1])c.push(Y(.35,r,.35,a,[e*n/2,l+r/2,t*n/2]));let s=oy(e,`#FFC27A`);for(let e of[0,Math.PI/2,-Math.PI/2])c.push(Y(n*.32,r*.45,.2,s,[Math.sin(e)*(n/2+.02),l+r*.5,Math.cos(e)*(n/2+.02)],[0,e,0]));l+=r;let u=n+4.2,d=ky(u,0,i,a);d[2].dispose(),d[2]=H(new F(u*.36,u*.14,4,1),W,{pos:[0,u*.2,0],rot:[0,Math.PI/4,0]}),c.push(...uy(d,0,l+.1,0,0)),l+=1.6}let u=t+4.4+12.8+8+1.2;c.push(X([0,u-1,0],[0,u+8,0],.32,s,8));for(let e=0;e<7;e++)c.push(H(new A(.75-e*.05,.16,5,12),s,{pos:[0,u+1.5+e*.8,0],rot:[Math.PI/2,0,0]}));return c.push(H(new j(.55,10,8),s,{pos:[0,u+8.3,0]})),c}function zy(e,t){let n=t.low?`low`:`full`,r=il(n,()=>By(e,t));return r.steps=r.steps.map(e=>()=>il(n,e)),r}function By(e,t){if(t.biome===`lantern`){let n=mb(e,t);if(n)return n}switch(e){case`gate`:return wy(t);case`bridge`:return Ty(t);case`arch`:return Ey(t);case`basalt`:return Dy(t);case`torii`:return Oy(t);case`hut`:return Ay(t);case`tower`:return My(t);case`jump`:return Py(t);case`falls`:return Fy(t);case`dome`:return Ny(t);case`guardian`:return Iy(t);case`pagoda`:return Ly(t);case`village`:return jp(t);case`gallery`:return Fp(t);case`icetunnel`:return Up(t);case`lavatunnel`:return Wp(t);case`toriirow`:return Kp(t);case`viaduct`:return Qp(t);case`finish`:return pm(t);case`start`:return xm(t);case`lip`:return Cm(t);case`lift`:return Tm(t)}}function Vy(e){if(e.some(e=>e.getAttribute(`aSway`)))for(let t of e)t.getAttribute(`aSway`)||t.setAttribute(`aSway`,new M(new Float32Array(t.getAttribute(`position`).count),1));let t=_l(e);for(let t of e)t.dispose();return t}var Hy=e=>new R(e);function Uy(e=1){return Hy(`#FFD070`).multiplyScalar(1.6*e)}var Wy=`#5A4E84`,Gy=`#2A2140`,Ky=`#4A3A60`,qy=`#24244E`,Jy=`#6A5238`,Yy=`#B6B2D6`;function Xy(e,t,n,r,i,a=al(e,n,e,r)){if(a>0)return H(cl(e,n,e,a,[t/e,t/e]),r,{pos:[i[0],i[1]+n/2,i[2]]});let o=new z(t*Math.SQRT1_2,e*Math.SQRT1_2,n,4);return o.rotateY(Math.PI/4),H(o,r,{pos:[i[0],i[1]+n/2,i[2]]})}function Zy(e,t,n,r,i,a){return H(cl(e,t,n,ol(r)),i,{pos:a})}function Qy(e,t,n,r,i,a=[0,0,0],o=!0){let s=()=>new F(Math.SQRT1_2,1,4).rotateY(Math.PI/4),c=[H(s(),i,{pos:[a[0],r+n/2,a[2]],scale:[e,n,t]})];return o&&c.push(H(s(),W,{pos:[a[0],r+n*.6,a[2]],scale:[e*.74,n*.82,t*.74],jitter:.05})),c}function $y(e,t,n,r,i,a,o,s=1){let c=Hy(Gy),l=s>0?Uy(s):Hy(Wy);e.push(Z(Y(i-.36,a,i-.36,l,[t,n+a/2,r]),n,n+a,s>0?1.12:.9,s>0?.62:1.05,.03));let u=i/2-.12;for(let i of[-1,1])for(let o of[-1,1])e.push(Y(.3,a,.3,c,[t+i*u,n+a/2,r+o*u]));if(e.push(Y(i+.16,.28,i+.16,c,[t,n+.02,r])),o)for(let[o,s]of[[0,1],[0,-1],[1,0],[-1,0]]){let l=t+o*(i/2-.16),u=r+s*(i/2-.16);for(let t of[-1,1])e.push(Y(o?.1:.12,a,o?.12:.1,c,[l+(o?0:t*i/6),n+a/2,u+(o?t*i/6:0)]));e.push(Y(o?.1:i-.4,.12,o?i-.4:.1,c,[l,n+a*.62,u]))}e.push(Y(i+1.5,.2,i+1.5,Hy(qy),[t,n+a+.1,r])),e.push(Y(i+1.2,.24,i+1.2,W,[t,n+a+.3,r]))}function eb(e,t,n,r,i,a){let o=vy(t,.95),s=vy(t,.7),c=a.foot??r,l=a.w*.78;e.push(Z(Xy(l+.9,l,r+a.stem-c+1,o,[n,c-1,i]),c-1,r+a.stem,.66,1.02,.08));for(let t of[.38,.86]){let o=r+a.stem*t,c=l+.9*(1-t)+.3;e.push(Y(c,.4,c,s,[n,o,i])),e.push(Y(c+.06,.16,c+.06,W,[n,o+.28,i]))}e.push(Y(1.1,2.3,.14,Uy(.9),[n,r+1.3,i+(l+.9)/2-.02]));let u=r+a.stem,d=a.w;for(let t=0;t<a.n;t++)$y(e,n,u,i,d,a.storey,a.fine),u+=a.storey+.42,d*=.86;e.push(...Qy(d+1.4,d+1.4,d*1.25,u,Hy(qy),[n,0,i]));let f=u+d*1.25;return e.push(X([n,f-.4,i],[n,f+2.4,i],.1,Hy(Jy),5)),e.push(H(new E(.42,0),Uy(1.25),{pos:[n,f+2.7,i]})),f+3.1}function tb(e=!1){let t=Hy(`#3A3558`),n=Hy(`#262240`),r=t=>e?0:t,i=[Zy(.86,.18,.86,r(.03),n,[0,.09,0]),Zy(.64,.1,.64,r(.024),t,[0,.23,0]),Xy(.42,.3,.6,t,[0,.28,0],ol(.03)),Zy(.74,.1,.74,.026,n,[0,.9,0])];e||(i.push(gl(new E(.62,0),W,{pos:[0,0,0],scale:[1.05,.2,1.02]})),i.push(Zy(.4,.05,.4,.014,n,[0,.66,0])),i.push(Zy(.7,.06,.7,.016,n,[0,1.37,0])),i.push(Zy(.12,.1,.12,.02,t,[0,1.74,0])));for(let e of[-1,1])for(let t of[-1,1])i.push(Zy(.1,.4,.1,0,n,[e*.28,1.15,t*.28]));return i.push(Zy(.98,.06,.98,r(.02),t,[0,1.42,0])),i.push(...Qy(.92,.92,.3,1.45,n)),_l(i)}var nb=2.34;function rb(){let e=Hy(`#3E3960`),t=Hy(`#27223F`),n=(e,t,n,r,i)=>H(new I(e,t,n),r,{pos:i}),r=[n(1.1,.24,1.1,t,[0,.02,0]),n(.8,.22,.8,e,[0,.24,0]),Xy(.46,.3,1.66,e,[0,.34,0]),n(.82,.14,.82,t,[0,2.07,0])];for(let e of[-1,1])for(let i of[-1,1])r.push(n(.1,.52,.1,t,[e*.31,2.4,i*.31]));return r.push(...Qy(1.06,1.06,.42,2.66,t)),r.push(H(new E(.5,0),W,{pos:[0,.1,.2],scale:[1.5,.4,1.3],jitter:.1})),_l(r)}function ib(e){hl(4606);let t=U(e.low,1.15),n=e.lowLit.clone().lerp(e.low,.35);return _l([Z(H(new z(.38,.72,4.9,7,5,!0),t,{pos:[0,2.45,0],rot:[.03,.4,-.04],jitter:.22}),0,5,.8,1.15,.12),H(new z(.53,.57,.24,5),n,{pos:[.02,3.2,.02],rot:[.03,.4,-.04]}),H(new z(.66,.7,.2,5,1,!0),U(t,.72),{pos:[0,1.45,0],rot:[.03,.4,-.04]}),H(new z(.6,.68,.09,5,1,!0),W,{pos:[0,1.6,0],rot:[.03,.4,-.04]}),H(new z(.47,.5,.18,5,1,!0),U(t,.72),{pos:[.02,4.05,.02],rot:[.03,.4,-.04]}),H(new z(.42,.49,.08,5,1,!0),W,{pos:[.02,4.18,.02],rot:[.03,.4,-.04]}),H(new z(.2,.42,1.7,4),U(t,.85),{pos:[.4,.55,.22],rot:[.2,.9,-.42],jitter:.08}),H(new E(.42,0),W,{pos:[0,4.86,0],scale:[1,.36,1],jitter:.08}),H(new E(.8,0),W,{pos:[.1,.02,.1],scale:[1.15,.22,1.1],jitter:.1})])}function ab(e,t=!1){hl(4607);let n=U(e.low,1.1),r=U(e.low,.85),i=[],a=[[0,0,.5,5,n],[.52,.34,.34,3.4,r],[-.5,-.3,.36,2.6,r]];for(let[e,n,r,o,s]of a)if(i.push(Z(H(new z(r*.62,r,o,5,t?1:2),s,{pos:[e,o/2,n],rot:[0,e*2.1+.3,0],jitter:.12}),0,5,.82,1.12,.1)),i.push(H(new E(r*.7,0),W,{pos:[e,o-.02,n],scale:[1,.34,1],jitter:.06})),!t){let t=r*(1-.38*.58);i.push(H(new z(t+.05,t+.08,.2,5,1,!0),U(s,.7),{pos:[e,o*.58,n],rot:[0,e*2.1+.3,0]})),i.push(H(new z(t,t+.07,.08,5,1,!0),W,{pos:[e,o*.58+.14,n],rot:[0,e*2.1+.3,0]}))}return i.push(H(new E(.9,0),W,{pos:[0,.02,0],scale:[1.1,.2,1.05],jitter:.1})),_l(i)}function ob(e){hl(4608);let t=U(e.low,1.05);return _l([Z(H(new z(.62,.82,.9,6,1),t,{pos:[0,.45,0],rot:[0,.5,0],jitter:.1}),0,1,.82,1.1,.1),H(new z(.66,.7,.1,6),e.lowLit.clone().lerp(e.low,.4),{pos:[0,.62,0],rot:[0,.5,0]}),H(new E(.6,0),W,{pos:[.05,.9,.04],scale:[1.05,.34,1],jitter:.08}),H(new E(.62,0),W,{pos:[-.5,.1,.32],scale:[1.1,.3,.9],jitter:.08})])}function sb(e,t,n,r,i,a=4){let o=t[0]-e[0],s=t[1]-e[1],c=t[2]-e[2],l=Math.hypot(o,s,c),u=new z(r,n,l,a,1,!0);return u.translate(0,l/2,0),u.rotateZ(-Math.atan2(Math.hypot(o,c),s)),u.rotateY(-Math.atan2(c,o)),u.translate(e[0],e[1],e[2]),H(u,i)}function cb(e=0,t=!1){hl(4701+e*17);let n=Hy(Yy),r=Hy(`#7A76A4`),i=[],a=[.25,3+q()*.5,.1];i.push(sb([0,-.4,0],a,.24,.15,r));let o=[];for(let t=0;t<3;t++){let r=t/3*6.283+q()*.8+e,s=1.2+q()*.7,c=[a[0]+Math.cos(r)*s,a[1]+1.4+q()*.7,a[2]+Math.sin(r)*s];i.push(sb(a,c,.14,.08,n));for(let e=0;e<2;e++){let t=r+(e===0?-.7:.6)+(q()-.5)*.4,a=[c[0]+Math.cos(t)*(.8+q()*.5),c[1]+1.1+q()*.9,c[2]+Math.sin(t)*(.8+q()*.5)];i.push(sb(c,a,.075,.025,n,3)),o.push(a)}i.push(H(new z(0,.36,.2,4,1,!0),W,{pos:[c[0],c[1]+.12,c[2]]}))}if(t)for(let t=0;t<3;t++){let n=o[(t*2+e)%o.length],r=n[1]-1.1-t*.25;i.push(sb([n[0],r+.2,n[2]],[n[0],n[1]-.2,n[2]],.012,.012,Hy(Gy))),i.push(H(new z(.17,.14,.34,5),Uy(1.15),{pos:[n[0],r,n[2]]}))}return _l(i)}function lb(e,t,n=0,r=.55){let i=e.side;return new dy(e,i*(e.post+t),n,-i*r)}function ub(e){let{p:t}=e,n=lb(e,20,0,.5),[r,i]=n.range(5,5),a=i+.6,o=[];return o.push(()=>{J(e.seed+811);let n=[];for(let e=0;e<3;e++){let i=9.5-e*1.7;n.push(Z(H(new z(i*.62,i*.7,a-r+1-e*.5,6,1),U(t.low,.95+e*.12),{pos:[0,(a+r-1)/2-e*.25+e*.5,0],rot:[0,e*.5,0],jitter:.5}),r-1,a,.75,1.05,.12))}return n.push(ay([0,a-.1,0],[4.6,.5,4.4])),n}),o.push(()=>{J(e.seed+812);let n=[];return eb(n,t,0,a,0,{w:5,stem:8.5,n:e.low?3:4,storey:4.4,fine:!e.low,foot:r}),n}),{steps:o.map(e=>()=>n.out(e())),spots:[],ice:!1,glows:[{x:n.x,z:n.z+4,r:10}]}}function db(e){let{p:t}=e,n=lb(e,17,0,.5),[r,i]=n.range(4,4),a=[];return a.push(()=>{J(e.seed+821);let a=[],o=vy(t,.9);a.push(Z(H(new z(1.5,2.5,13+i-r+1,5,4),o,{pos:[0,(i+r-1+13)/2,0],rot:[0,.3,0],jitter:.5}),r-1,i+13,.68,1.06,.12)),a.push(Y(1.7,2.3,3.4,Hy(`#16132C`),[0,i+13-2.6,0])),a.push(H(new F(.62,1.5,6),Uy(1.5),{pos:[0,i+13-3,0],jitter:.2})),a.push(H(new E(1.5,0),W,{pos:[0,i+13+.1,0],scale:[1,.35,1],jitter:.12}));for(let e=0;e<7;e++){let r=e/7*6.283+.3,i=.9+q()*1.1;a.push(iy(U(t.low,.9+q()*.25),[Math.cos(r)*4.6,n.gy(Math.cos(r)*4.6,Math.sin(r)*4.6)+i*.4,Math.sin(r)*4.6],[.6,i,.55],.25))}return a.push(ay([0,i+.1,0],[3.4,.5,3.2])),a}),{steps:a.map(e=>()=>n.out(e())),spots:[],ice:!1,glows:[{x:n.x,z:n.z+3,r:8}]}}function fb(e){let{clear:t,low:n}=e,r=e.post+2.8,i=t+4.3,a=Hy(Gy),o=Hy(Ky),s=[];for(let t of[-1,1])s.push(()=>{J(e.seed+831+t);let s=[],c=t*r;for(let t of[-1,1])for(let n of[-1,1]){let r=c+t*2.1,o=n*1.9,l=e.gy(r,o);s.push(Z(X([r,l-.6,o],[c+t*.75,i+.4,n*.7],.3,a),l,i,.8,1.1)),s.push(Y(1,.7,1,vy(e.p,.8),[r,l+.2,o]))}for(let t of[.36,.7]){let n=e.gy(c,0)+(i-e.gy(c,0))*t,r=4.4-2.9*t;s.push(Y(r,.26,r*.9,o,[c,n,0])),s.push(Y(r+.1,.14,r*.9+.1,W,[c,n+.2,0]))}return $y(s,c,i+.9,0,2.6,2.6,!n),s.push(...Qy(3.6,3.6,2.6,i+3.95,Hy(qy),[c,0,0])),n||s.push(...up([c+t*1.4,i+.6,.3],[c+t*13,e.gy(c+t*13,.3)+3.2,.3],1.4,!0,`#FFC46A`)),s.push(X([c+t*13,e.gy(c+t*13,.3)-.3,.3],[c+t*13,e.gy(c+t*13,.3)+3.4,.3],.12,a,5)),s});return s.push(()=>{J(e.seed+833);let t=[],a=2*r;for(let e of[-.5,.5])t.push(Z(Y(a+2,.7,.5,o,[0,i,e]),i-.3,i+.3,.8,1.08));t.push(Y(a+3,.16,2.6,Hy(qy),[0,i+.8,0])),t.push(gl(new z(.5,.5,a+2.6,8,1),W,{pos:[0,i+1.05,0],rot:[0,0,Math.PI/2],scale:[.5,1,2.3]}));let s=Hy(Jy);for(let e=0;e<5;e++){let r=e-2,o=r*Math.min(a*.62,30)/4,c=1.25-Math.abs(r)*.24,l=c*1.5,u=i-.5;t.push(X([o,u,0],[o,u-.5,0],.09,Hy(Gy),4));let d=new z(c*.46,c,l,n?6:9,2);t.push(Z(H(d,s,{pos:[o,u-.5-l/2,0]}),u-.5-l,u-.5,1.15,.8,.04)),t.push(H(new z(c*1.03,c*1.03,.1,n?6:9),Uy(.55),{pos:[o,u-.5-l+.05,0]}))}return t}),{steps:s,spots:[],ice:!1}}function pb(e){let{p:t,clear:n,low:r}=e,i=e.post+3.2,a=vy(t,.92),o=vy(t,.7),s=[],c=e=>n+.3+3.4*(1-e/i*(e/i)),l=e=>c(Math.max(-i,Math.min(i,e)))+1.25-Math.max(0,Math.abs(e)-i)*.12,u=[];u.push(()=>{J(e.seed+841);let t=[],n=r?8:14;for(let e=0;e<n;e++){let r=-i+2*i*e/n,s=-i+2*i*(e+1)/n,u=c(r),d=c(s),f=Math.hypot(s-r,d-u),p=Math.atan2(d-u,s-r);t.push(Y(f+.06,.9,3.6,e%2?o:a,[(r+s)/2-Math.sin(p)*.45,(u+d)/2+Math.cos(p)*.45,0],[0,0,p]));let m=Math.max(l(r),l(s)),h=Math.min(u,d)+.8;m-h>.2&&t.push(Y(s-r+.04,m-h,3.2,a,[(r+s)/2,(m+h)/2,0])),t.push(Y(s-r+.06,.3,4.4,o,[(r+s)/2,m+.15,0])),t.push(Y(s-r+.06,.2,3.5,W,[(r+s)/2,m+.36,0]))}return t});for(let t of[-1,1])u.push(()=>{J(e.seed+843+t);let n=[],s=t*(i+1.6),u=Math.min(e.gy(s,-2),e.gy(s,2),e.gy(s+t*2,0));n.push(Z(Xy(5.4,4.2,l(s)-u+1.5,a,[s,u-1.5,0]),u-1,l(s),.66,1.03,.1)),n.push(Y(4.6,.34,4.6,o,[s,c(t*i)-.2,0])),$y(n,s,l(s)+.5,0,3.6,3.2,!r),n.push(...Qy(4.6,4.6,2.8,l(s)+3.95,Hy(qy),[s,0,0]));for(let e of[-1,1]){let t=l(s)-2.2,r=Math.max(u+1.2,t-9),i=((t+r)/2-(u-1.5))/Math.max(1,l(s)-u+1.5);t-r>2&&n.push(Z(Y(.7,t-r,.14,Uy(.8),[s,(t+r)/2,e*((5.4-1.2*i)/2+.05)]),r,t,1.15,.7,.03))}for(let r=1;r<=5;r++){let i=s+t*r*3.4,c=e.gy(i,0),u=l(i);if(u-c<.6)break;n.push(Z(Y(3.5,u-c+1,3.3,r%2?o:a,[i,(u+c-1)/2,0]),c-1,u,.68,1.02,.08)),n.push(Y(3.5,.2,3.5,W,[i,u+.36,0]))}return n});u.push(()=>{J(e.seed+846);let t=[],n=r?5:9;for(let e of[-1.95,1.95]){let a=null;for(let o=0;o<n;o++){let s=-i-1.2+(2*i+2.4)*o/(n-1),c=l(s)+.4;t.push(X([s,c-.3,e],[s,c+2.3,e],.09,Hy(Gy),4)),t.push(Y(.5,.56,.5,Uy(1.1),[s,c+2.5,e])),t.push(...Qy(.74,.74,.3,c+2.78,Hy(qy),[s,0,e],!1));let u=[s,c+2.2,e];a&&!r&&e>0&&t.push(...up(a,u,.5,!0,`#FFC46A`)),a=u,o>0&&o<n-1&&t.push(Y((2*i+2.4)/(n-1)*.96,.14,.14,Hy(Ky),[s-(2*i+2.4)/(n-1)/2,c+.75,e]))}}return t});for(let e=0;e<7;e++){let t=(e-3)*(i/4.2);s.push({x:t,y:l(t)+.46,z:1.1,yaw:0,flag:e%3==0})}return{steps:u,spots:s,ice:!1,glows:[{x:-i-3,z:2,r:7},{x:i+3,z:2,r:7}]}}function mb(e,t){switch(e){case`tower`:case`pagoda`:case`dome`:return ub(t);case`guardian`:case`hut`:case`falls`:case`jump`:return db(t);case`gate`:case`torii`:case`basalt`:return fb(t);case`bridge`:case`arch`:return pb(t);default:return null}}var hb=3.3;function gb(e,t,n,r,i){let a=[],{w:o,d:s,storeys:c,s:l}=r,u=r.jet??0,d=Math.min(1.2,r.eave??1.2),f=!!r.back||!!r.low,p=e.upper[Math.floor(q()*e.upper.length)],m=e.lower[Math.floor(q()*e.lower.length)],h=t+c*hb,g=(c-1)*u;a.push(Z(Y(o+.4,t-n+1.5,s+.2,i,[0,(t+n-1.5)/2,0]),n-1.5,t,.68,.95)),r.sunk||a.push(Y(o+1.4,.22,s+1.4,W,[0,t+.02,0]));for(let n=0;n<c;n++){let i=t+n*hb,c=n*u,d=s/2+c,h=n===0?m:p;a.push(Z(Y(o,hb,s+c,h,[0,i+hb/2,c/2]),i,i+hb,.84,1.04)),n>0&&a.push(Y(o+.18,.24,s+c+.18,e.trim,[0,i,c/2]));let g=n===0||q()<.78,_=g?Uy(n===0?.95:.62+q()*.22):Hy(Wy);if(n===0){if(a.push(Y(1.4,2.4,.14,e.trim,[r.shop?-o*.3:0,t+1.2,d+.04])),a.push(Y(1,2,.16,_,[r.shop?-o*.3:0,t+1.15,d+.07])),r.shop&&(a.push(Y(o*.46+.3,1.9,.12,e.trim,[o*.16,t+1.7,d+.04])),a.push(Z(Y(o*.46,1.6,.14,_,[o*.16,t+1.7,d+.07]),t+.9,t+2.5,1.15,.55,.03)),!f))for(let n=1;n<4;n++)a.push(Y(.09,1.6,.16,e.trim,[o*.16-o*.23+n*o*.46/4,t+1.7,d+.09]));continue}let v=r.low?2:Math.max(2,Math.floor(o/2.6)),y=o/v;for(let t=0;t<v;t++){let n=-o/2+(t+.5)*y;a.push(Z(Y(y-.5,2.3,.1,_,[n,i+hb*.52,d+.05]),i+.6,i+hb-.3,g?1.18:1,g?.5:.8,.03)),f||(a.push(Y(y-.5,.09,.14,e.trim,[n,i+hb*.66,d+.07])),a.push(Y(.09,2.3,.14,e.trim,[n,i+hb*.52,d+.07])))}if(!f&&!r.sunk){let e=Math.max(1,Math.floor(s/3.4));for(let t=0;t<e;t++)a.push(Z(Y(.1,2.3,s/e-.6,_,[l*(o/2+.05),i+hb*.52,-s/2+(t+.5)*s/e]),i+.6,i+hb-.3,g?1.18:1,g?.5:.8,.03))}}let _=Math.min(o,s+g)*.62+1.2;return a.push(...Qy(o+2*d,s+g+2*d,_,h,e.roof,[0,0,g/2])),a.push(Y(o+2*d+.1,.26,s+g+2*d+.1,e.trim,[0,h+.05,g/2])),r.back||(a.push(Y(.8,.9,.8,Uy(1.2),[0,h+_+.25,g/2])),a.push(...Qy(1.2,1.2,.6,h+_+.7,e.trim,[0,0,g/2],!1))),a}function _b(e,t,n,r,i=1){let a=[],o=vy(e,.95);a.push(Z(Y(21,t-n+1.5,15,o,[0,(t+n-1.5)/2,0]),n-1.5,t,.68,.95)),a.push(Y(21.2,.22,15.2,W,[0,t+.02,0])),a.push(Z(Y(11,5,10,vy(e,.85),[5,t+2.5,-1]),t,t+5,.8,1.02));for(let e=0;e<3;e++)a.push(Y(1.7,2.4,.16,Uy(.9),[2+e*3,t+2.6,4.06]));a.push(...Qy(12.6,11.6,4.2,t+5,Hy(qy),[5,0,-1]));let s=eb(a,e,-4.6,t,.5,{w:7.2*i,stem:9*i,n:r?4:5,storey:5*i,fine:!r});return a.push(ay([-4.6,s-3.2,.5],[.5,.2,.5])),a}function vb(e,t){let n=[],r=U(t,.62);n.push(Y(1,.4,1,r,[0,e+.2,0])),n.push(Xy(.5,.34,2,U(t,.8),[0,e+.4,0])),n.push(Y(.9,.16,.9,r,[0,e+2.48,0])),n.push(Y(.56,.62,.56,Uy(1.2),[0,e+2.87,0]));for(let t of[-1,1])for(let i of[-1,1])n.push(Y(.1,.62,.1,r,[t*.31,e+2.87,i*.31]));return n.push(...Qy(1.1,1.1,.46,e+3.18,r)),n.push(ay([0,e,0],[.5,.2,.5])),n}function yb(e,t,n){let r=[];return $y(r,e,t+.2,0,4,3.6,!n),r.push(...Qy(5.4,5.4,4.6,t+4.3,Hy(qy),[e,0,0])),r.push(H(new j(.45,8,6),Uy(1.3),{pos:[e,t+9.4,0]})),r}function bb(e,t,n,r,i){let a=[];return eb(a,e,0,t,0,{w:n,stem:n*1.5,n:r,storey:n*.8,fine:!i}),a}var xb=12345;function Sb(){return xb=xb*1664525+1013904223>>>0,xb/4294967296}function Cb(e){xb=e>>>0}function $(e,t,n={}){let r=e.index?e.toNonIndexed():e;if(n.jitter){let e=r.getAttribute(`position`),t=new Map;for(let r=0;r<e.count;r++){let i=`${e.getX(r).toFixed(3)},${e.getY(r).toFixed(3)},${e.getZ(r).toFixed(3)}`,a=t.get(i);a||(a=[(Sb()-.5)*n.jitter,(Sb()-.5)*n.jitter,(Sb()-.5)*n.jitter],t.set(i,a)),e.setXYZ(r,e.getX(r)+a[0],e.getY(r)+a[1],e.getZ(r)+a[2])}}let i=new Xe().compose(new D(...n.pos??[0,0,0]),new Tt().setFromEuler(new w(...n.rot??[0,0,0])),new D(...n.scale??[1,1,1]));r.applyMatrix4(i),r.deleteAttribute(`uv`),r.computeVertexNormals();let a=t instanceof R?t:new R(t),o=r.getAttribute(`position`).count,s=new Float32Array(o*3);for(let e=0;e<o;e++)s[e*3]=a.r,s[e*3+1]=a.g,s[e*3+2]=a.b;return r.setAttribute(`color`,new M(s,3)),fl(r),r}function wb(e){let t=wc(e,!1);if(!t)throw Error(`merge failed`);return t.computeBoundingSphere(),t}function Tb(e,t){return e.clone().multiplyScalar(t)}var Eb=new R(`#F4F7FF`),Db=new R(`#8A5A3C`);function Ob(e,t,n,r,i,a){let o=e.getAttribute(`position`),s=e.getAttribute(`color`);for(let e=0;e<o.count;e+=3){let c=1+(Sb()-.5)*a;for(let a=e;a<e+3&&a<o.count;a++){let e=Math.max(0,Math.min(1,(o.getY(a)-t)/(n-t))),l=(r+(i-r)*e)*c;s.setXYZ(a,s.getX(a)*l,s.getY(a)*l,s.getZ(a)*l)}}return e}function kb(e,t=0){Cb(101+t);let n=e.tall,r=[$(new z(.16,.24,1.4,6),Db,{pos:[0,.7,0]})];return[{r:1.35,h:2.6,y:1.9},{r:1.05,h:2.2,y:3.3},{r:.72,h:1.9,y:4.6}].forEach((e,t)=>{let i=t%2==0?n:Tb(n,.82),a=e.y-e.h/2,o=$(new F(e.r,e.h,7,1),i,{pos:[0,e.y,0],rot:[0,Sb()*3,0],jitter:.12});r.push(Ob(o,a,a+e.h,.74+t*.12,1.06+t*.1,.14)),r.push($(new F(e.r*.62,e.h*.42,7,1),Eb,{pos:[0,e.y+e.h*.3,0],rot:[0,Sb()*3,0],jitter:.06}))}),wb(r)}function Ab(e){Cb(202);let t=[$(new z(.14,.26,4.6,5),e.tall,{pos:[0,2.3,0],jitter:.06})];for(let n=0;n<4;n++){let r=2.2+n*.8,i=Sb()*6.28;t.push($(new z(.05,.08,1.2-n*.18,4),e.tallDark,{pos:[Math.cos(i)*.45,r,Math.sin(i)*.45],rot:[0,-i,1]}))}return t.push($(new F(.4,.5,5),Eb,{pos:[0,4.75,0]})),wb(t)}var jb=1.1;function Mb(e,t,n,r=!1){return Kc({rx:1.05,rz:.98,h:1,foot:.5,layers:r?2:3,sides:r?6:8,smooth:!r,rock:[Tb(e,.74),Tb(e,.96),e.clone().lerp(t,.6)],lie:Eb,taper:.38,shift:.24,dip:.2,dipZ:-.12,warp:.5,jut:.14,lieMin:.16,rough:.3,apron:.2,seed:404+n*17})}function Nb(e,t,n,r,i){let a=t*1.7,o=Math.max(1,Math.round(n/1.1));return wb([$(new z(t*.9,t,n,6,o),e,{pos:[0,n/2,0]}),$(new F(t*.9,a,6),Tb(e,1.12),{pos:[0,n+a/2,0]})]).applyMatrix4(new Xe().compose(new D(...r),new Tt().setFromEuler(new w(...i)),new D(1,1,1)))}function Pb(e){Cb(505);let t=Tb(e.low,.62);return wb([$(new E(.78,0),t,{pos:[0,.26,0],scale:[1.22,.72,1.06],rot:[Sb(),Sb()*3,Sb()],jitter:.26}),$(new E(.5,0),Tb(e.low,.8),{pos:[.48,.16,.3],rot:[Sb(),Sb(),Sb()],jitter:.16}),Nb(e.low,.27,.72,[-.16,.22,.04],[.12,.3,.24]),Nb(e.lowLit,.21,.52,[.26,.24,-.14],[-.22,1,-.44]),Nb(Tb(e.lowLit,.92),.17,.38,[.1,.14,.42],[.62,.2,-.12]),Nb(e.low,.15,.34,[-.56,.08,-.26],[-.38,.6,.64]),Nb(e.lowLit,.11,.22,[.6,.06,-.42],[-.5,0,-.8]),$(new E(.42,0),Eb,{pos:[.3,.62,.16],scale:[1.25,.28,1],jitter:.1}),$(new E(.3,0),Eb,{pos:[-.5,.42,.28],scale:[1.1,.3,.9],jitter:.08})])}function Fb(e){return Cb(606),wb([$(new F(.95,5.5,8,5),e.tall,{pos:[0,2.75,0],jitter:.2}),$(new F(.55,3.2,7,3),e.tallDark,{pos:[.6,1.6,.3],rot:[0,0,-.25],jitter:.12}),$(new F(.45,2.4,6,2),Tb(e.tall,1.15),{pos:[-.55,1.2,-.2],rot:[.2,0,.3],jitter:.08})])}function Ib(e){return Cb(707),wb([$(new E(1.25,1),Tb(e.tallDark,.8),{pos:[.1,.35,.1],scale:[1.35,.6,1.2],rot:[Sb(),Sb()*3,Sb()],jitter:.18}),Nb(e.tall,.95,3.1,[0,.2,0],[.06,.3,-.1]),Nb(e.tallDark,.68,2.2,[1.15,.1,.55],[.16,.9,.3]),Nb(Tb(e.tall,1.1),.55,1.6,[-1.1,.05,-.45],[-.2,.4,.42]),Nb(Tb(e.tallDark,1.2),.42,1.1,[.3,.05,-1.1],[-.42,1.3,-.12]),Nb(Tb(e.tall,.92),.36,.9,[-.55,.05,1],[.5,.2,.3]),$(new E(1.5,1),Eb,{pos:[.45,0,.8],scale:[.85,.26,.7],rot:[0,.5,0],jitter:.14}),$(new E(.5,0),Eb,{pos:[.75,1.15,.35],scale:[1.1,.35,.9],jitter:.1})])}function Lb(e,t=!1){Cb(808);let n=$l(e),r=new Uc,i=[[0,0,.36,5]];[4.3,3.5,2.5,1.7,2.2,3.2].forEach((e,t)=>{let n=t/6*Math.PI*2+.5;i.push([Math.cos(n)*.6,Math.sin(n)*.6,.31+.03*Sb(),e*(.94+.12*Sb())])}),Jc(r,{cols:i,rock:n.rock,broke:n.broke,top:Ql,broken:.55,drum:t?0:2.6,seed:8081});for(let e=0;e<6;e++){let t=e/6*Math.PI*2,n=(e+1)/6*Math.PI*2;r.quad([Math.cos(t)*.98,-.45,Math.sin(t)*.98],[Math.cos(n)*.98,-.45,Math.sin(n)*.98],[Math.cos(n)*.62,.3,Math.sin(n)*.62],[Math.cos(t)*.62,.22,Math.sin(t)*.62],Ql,[Math.cos(t),1,Math.sin(t)],.92,1)}return r.build()}function Rb(e,t=!1){return Kc({rx:1.05,rz:.95,h:1,foot:.5,layers:t?2:3,sides:6,smooth:!t,rock:[Tb(e.low,.58),Tb(e.low,.8),Tb(e.low,1.08)],lie:Ql,taper:.34,shift:.24,dip:-.18,dipZ:.12,warp:.5,jut:.14,lieMin:.16,rough:.3,apron:.2,seed:909})}function zb(e,t,n,r={},i=0){return $(ll(new lt(e.map(([e,t])=>new kt(e,t)),t,i)),n,r)}function Bb(e,t,n,r,i,a,o,s,c){let l=[],u=(i,o,s,c)=>{let l=i*Math.PI/2,u=Math.cos(l),d=Math.sin(l),f=e+(r-e)*s**.8,p=t+n*s**1.7+a*Math.abs(o)**4*(1-s)**2+c;return[u*f-d*o*f,p,d*f+u*o*f]},d=(e,t,n,r,i,a=c)=>{for(let o=0;o<4;o++){let s=[],c=[];for(let r=0;r<=a;r++)for(let c=0;c<=4;c++){let l=-1+2*c/4,d=i&&r===0?e-.08*Math.cos(l*1.4)+.05*Math.sin(o*2.1+c*1.7):e,f=d+(t-d)*r/a;s.push(...u(o,l,f,n))}for(let e=0;e<a;e++)for(let t=0;t<4;t++){let n=e*5+t;c.push(n,n+4+1,n+1,n+1,n+4+1,n+4+2)}let d=new L;d.setAttribute(`position`,new M(new Float32Array(s),3)),d.setIndex(c),d.computeVertexNormals();let f=d.getAttribute(`normal`),p=Math.floor(a/2)*5+2,m=o*Math.PI/2;if(f.getX(p)*Math.cos(m)+f.getZ(p)*Math.sin(m)+f.getY(p)<0){for(let e=0;e<c.length;e+=3)[c[e+1],c[e+2]]=[c[e+2],c[e+1]];d.setIndex(c),d.computeVertexNormals()}l.push(Jx(d,r))}};d(0,1,0,o,!1),s>0&&d(1-s,1,.022,Eb,!0,Math.max(1,c-1));let f=[];for(let e=0;e<4;e++)for(let t=0;t<4;t++)f.push(u(e,-1+2*t/4,0,0));let p=new Uc;for(let e=0;e<f.length;e++){let n=f[e],r=f[(e+1)%f.length];p.quad([n[0],n[1]-i,n[2]],[r[0],r[1]-i,r[2]],r,n,o,[n[0]+r[0],0,n[2]+r[2]],.9,1.08),p.tri([0,t-i,0],[r[0],r[1]-i,r[2]],[n[0],n[1]-i,n[2]],o,[0,-1,0],.72)}return l.push(p.build()),l}function Vb(e=!1){Cb(3141);let t=new R(`#8A8496`),n=new R(`#5E586C`),r=new R(`#4E485C`),i=new R(`#BFE2FF`),a=ol(.022),o=[Jx(new E(.56,0),Eb,{pos:[0,0,0],scale:[1.08,.2,1.04]}),zb([[.001,-.08],[.44,-.08],[.44,.1],[.4,.14],[.001,.14]],6,n,{},Math.PI/6),zb([[.001,.13],[.33,.13],[.33,.2],[.3,.23],[.001,.23]],6,t,{},Math.PI/6),Jx(new z(.125,.15,.53,e?6:9,1,!0),t,{pos:[0,.495,0]}),zb([[.158,.4],[.172,.418],[.158,.46]],e?6:8,r),zb([[.13,.75],[.33,.84],[.35,.86],[.35,.9],[.32,.93],[.001,.93]],6,t,{},Math.PI/6),$(cl(.42,.3,.42,a),n,{pos:[0,1.08,0]})];for(let e=0;e<4;e++){let t=e*Math.PI/2,n=Math.sin(t),r=Math.cos(t);o.push($(new Dt(.24,.17),i,{pos:[n*.214,1.085,r*.214],rot:[0,t,0]}))}return o.push($(cl(.5,.04,.5,ol(.012)),t,{pos:[0,1.25,0]})),o.push(...Bb(.45,1.29,.24,.06,.05,.07,n,.55,e?2:3)),o.push(Jx(new lt([new kt(.075,1.51),new kt(.075,1.55),new kt(.06,1.57),new kt(.075,1.61),new kt(.05,1.66),new kt(.001,1.71)],6),t)),Cl(wb(o))}function Hb(e){let t=Math.max(0,Math.min(1,(.5-Math.abs(e))/.13));return t*t*(3-2*t)}function Ub(e,t=!1){if(t){let t=new R(`#2C2A44`);return wb([$(new z(.26,.4,4.6,8),e.accentProp,{pos:[0,2.3,0]}),$(new z(.5,.5,.35,8),new R(`#2A2230`),{pos:[0,.17,0]}),$(sl(.62,.2,.62),t,{pos:[0,4.66,0]}),$(new I(.52,.72,.52),new R(`#FFD070`).multiplyScalar(2.2),{pos:[0,5.1,0]}),$(new F(.5,.5,4),t,{pos:[0,5.7,0],rot:[0,Math.PI/4,0]})])}return wb([$(new z(.34,.4,5.2,8),e.accentProp,{pos:[0,2.6,0]}),$(new z(.5,.5,.35,8),new R(`#2A2230`),{pos:[0,.17,0]})])}function Wb(e,t=!1){return t?$(new I(1,.06,.06),new R(`#4A3A2A`),{pos:[0,4.95,0]}):wb([$(sl(1,.42,.55),e.accentProp,{pos:[0,4.4,0]}),$(sl(1.25,.32,.7),new R(`#2A2230`),{pos:[0,5.2,0]}),$(new I(1.2,.12,.62),Eb,{pos:[0,5.42,0]})])}function Gb(e){Cb(1112);let t=$l(e),n=new Uc;return[[-.5,-.172,.4,.01,.2],[-.168,.212,.415,-.015,.75],[.216,.5,.385,.012,.4]].forEach(([e,r,i,a,o],s)=>{let c=(e,t)=>{let n=o+t/6*Math.PI*2;return[e,.4+Math.sin(n)*i,a+Math.cos(n)*i]};for(let i=0;i<6;i++){let a=o+(i+.5)/6*Math.PI*2,l=Math.sin(a),u=l>.55&&(s!==1||i%2==0),d=(i%2?.86:1.04)*(.95+Sb()*.1);n.quad(c(e,i),c(r,i),c(r,i+1),c(e,i+1),u?Ql:t.rock[s%2],[0,l,Math.cos(a)],u?.95:d*(.7+.3*Math.max(0,l)))}for(let[i,a]of[[e,-1],[r,1]])for(let e=1;e<5;e++)n.tri(c(i,0),c(i,e),c(i,e+1),t.broke,[a,0,0],.85+Sb()*.25)}),wb([n.build(),$(new z(.22,.22,.98,6),Ql,{rot:[0,0,Math.PI/2],pos:[0,.03,.36],scale:[.5,1,1.2],jitter:.05}),$(new z(.22,.22,.98,6),Ql,{rot:[0,0,Math.PI/2],pos:[0,.03,-.36],scale:[.5,1,1.2],jitter:.05})])}function Kb(e){Cb(1111);let t=!!e&&e.embers>0;if(t)return Gb(e);let n=t?6:9,r=new R(t?`#2E2836`:`#4F4459`),i=new R(t?`#1D1923`:`#3A3144`),a=new R(t?`#4E4658`:`#8A8292`),o=new R(`#C4C2E6`),s=$(new z(.42,.42,.96,n,3),r,{rot:[0,0,Math.PI/2],pos:[0,.4,0],jitter:t?.08:.05});return wb([t?Ob(s,0,.82,.78,1.18,.4):s,$(new z(.42,.35,.025,n),i,{rot:[0,0,Math.PI/2],pos:[.4925,.4,0]}),$(new z(.35,.42,.025,n),i,{rot:[0,0,Math.PI/2],pos:[-.4925,.4,0]}),$(new z(.33,.33,1.012,n),a,{rot:[0,0,Math.PI/2],pos:[0,.4,0]}),$(new z(.13,.13,1.02,7),new R(t?`#3A3344`:`#5A5266`),{rot:[0,0,Math.PI/2],pos:[0,.4,0]}),$(new z(.3,.3,.94,7),Eb,{rot:[0,0,Math.PI/2],pos:[0,.74,0],scale:[.42,1,.78],jitter:.04}),$(new z(.22,.22,.98,7),o,{rot:[0,0,Math.PI/2],pos:[0,.04,.38],scale:[.55,1,1.25],jitter:.04}),$(new z(.22,.22,.98,7),o,{rot:[0,0,Math.PI/2],pos:[0,.04,-.38],scale:[.55,1,1.25],jitter:.04})])}function qb(){return wb([$(new j(.62,10,8),Eb,{pos:[0,.55,0]}),$(new j(.45,10,8),Eb,{pos:[0,1.25,0]}),$(new j(.32,10,8),Eb,{pos:[0,1.78,0]}),$(new F(.06,.32,6),new R(`#FF8A2A`),{pos:[0,1.8,-.42],rot:[-Math.PI/2,0,0]}),$(new j(.045,6,4),new R(`#1A1A28`),{pos:[-.11,1.9,-.28]}),$(new j(.045,6,4),new R(`#1A1A28`),{pos:[.11,1.9,-.28]}),$(new z(.03,.03,.8,4),Db,{pos:[.62,1.38,0],rot:[0,0,1]}),$(new z(.03,.03,.8,4),Db,{pos:[-.62,1.38,0],rot:[0,0,-1]}),$(new A(.34,.08,6,12),new R(`#3E7FD8`),{pos:[0,1.5,0],rot:[Math.PI/2,0,0]}),$(new z(.24,.26,.3,10),new R(`#1A1A28`),{pos:[0,2.12,0]})])}function Jb(e,t,n,r,i,a){let o=new I(e*2,t*2,n*2,i,i,i).toNonIndexed();o.deleteAttribute(`uv`);let s=o.getAttribute(`position`),c=o.getAttribute(`normal`),l=new Float32Array(s.count*3),u=[e,t,n],d=[0,0,0];for(let e=0;e<s.count;e+=3){let t=(s.getX(e)+s.getX(e+1)+s.getX(e+2))/3,n=(s.getY(e)+s.getY(e+1)+s.getY(e+2))/3,r=(s.getZ(e)+s.getZ(e+1)+s.getZ(e+2))/3,o=Math.abs(c.getY(e))>.5?1:Math.abs(c.getX(e))>.5?0:2,f=o===0?2:0,p=o===1?2:1,m=(e,t)=>((t===0?s.getX(e):t===1?s.getY(e):s.getZ(e))+u[t])/(2*u[t]/i),h=-1,g=0,_=0;for(let t=0;t<3;t++){let n=e+t,r=e+(t+1)%3,i=m(r,f)-m(n,f),a=m(r,p)-m(n,p);i*i+a*a>h&&(h=i*i+a*a,g=i,_=a)}d[0]=t,d[1]=n,d[2]=r;let v=(d[f]+u[f])/(2*u[f]/i),y=(d[p]+u[p])/(2*u[p]/i),b=a(t,n,r,o,Math.floor(g*_>0?v-y+64:v+y));for(let t=e;t<e+3;t++)l.set([b.r,b.g,b.b],t*3)}for(let i=0;i<s.count;i++){let a=s.getX(i),o=s.getY(i),l=s.getZ(i),u=Math.max(-e+r,Math.min(e-r,a)),d=Math.max(-t+r,Math.min(t-r,o)),f=Math.max(-n+r,Math.min(n-r,l)),p=Math.hypot(a-u,o-d,l-f)||1;s.setXYZ(i,u+(a-u)/p*r,d+(o-d)/p*r,f+(l-f)/p*r),c.setXYZ(i,(a-u)/p,(o-d)/p,(l-f)/p)}return o.setAttribute(`color`,new M(l,3)),o}function Yb(e,t=!1){let n=e?2.5:1.7,r=new R(t?e?`#FFB848`:`#FFA63A`:e?`#FFD86A`:`#FFC94A`),i=new R(t?`#FFE4B4`:`#FFF6D8`).multiplyScalar(1.5),a=(e,t,n,r)=>Kx([[0,-.2*e],[.13*e,-.15*e],[.2*e,-.02*e],[.17*e,.14*e],[.09*e,.3*e],[0,.46*e]],9,r,{pos:[t,n,0]}),o=[a(n,0,0,r),a(n*.62,0,-.02*n,i)];return e&&(o.push($(new A(.34*n,.025*n,4,18),i.clone().multiplyScalar(.8),{rot:[Math.PI/2,0,0],pos:[0,.02*n,0]})),o.push(a(.42,.42*n,.22*n,r))),wb(o)}function Xb(e){Cb(e?3131:3030);let t=e?1.35:1,n=e?new R(`#FFD86A`):new R(`#FFBE2E`),r=e?new R(`#FFF2C4`):new R(`#FFE27A`),i=e?new R(`#FFF6DA`).multiplyScalar(1.6):new R(`#FFE9A0`).multiplyScalar(1.55),a=e?new R(`#8FF3E4`):new R(`#FF4D2E`),o=e?new R(`#C8FFF6`):new R(`#FF6A4A`),s=Tb(a,.78),c=.31*t,l=.28*t,u=2*c/5,d=Jb(c,l,c,.07*t,5,(e,t,c,l,d)=>{let f=Math.abs(e),p=Math.abs(c),m=u*.5;return(l===1?f<m||p<m:l===0?p<m:f<m)?l===1&&f<m&&p<m?o:d%2==0?a:s:d%2==0?n:Sb()<.18?i:r}),f=a.clone().multiplyScalar(1.45),p=l+.01*t;return wb([d,Jx(new A(.14*t,.042*t,5,12),a,{pos:[-.13*t,p+.075*t,0],rot:[.35,.55,.42],scale:[1.15,.8,.6]}),Jx(new A(.14*t,.042*t,5,12),a,{pos:[.13*t,p+.075*t,0],rot:[.35,-.55,-.42],scale:[1.15,.8,.6]}),$(new I(.075*t,.014*t,.2*t),s,{pos:[.05*t,p+.012*t,.1*t],rot:[.12,.3,0]}),$(new I(.075*t,.014*t,.2*t),s,{pos:[-.05*t,p+.012*t,-.1*t],rot:[-.12,.3,0]}),Jx(new j(.068*t,8,6),f,{pos:[0,p+.035*t,0],scale:[1.15,.9,1]})])}function Zb(){let e=new R(`#3A3046`);return wb([$(new z(.07,.09,2.6,6),e,{pos:[0,1.3,0]}),$(new I(.42,.06,.06),e,{pos:[.14,2.52,0]}),$(new I(.22,.26,.22),new R(`#FFB45E`),{pos:[.3,2.32,0]}),$(new F(.2,.14,4),e,{pos:[.3,2.52,0],rot:[0,Math.PI/4,0]}),$(new F(.17,.08,4),Eb,{pos:[.3,2.6,0],rot:[0,Math.PI/4,0]})])}var Qb=[null,null];function $b(e){let t=+!!e,n=Qb[t];if(!n){let r=new R(`#3A3046`),i=e?new R(`#FFF1D6`).multiplyScalar(2.2):new R(`#FFB45E`).multiplyScalar(2.8);n=wb([$(new I(.03,.22,.03),r,{pos:[0,-.11,0]}),$(new j(.19,8,6),i,{pos:[0,-.42,0],scale:[1,1.2,1]}),$(new z(.08,.1,.07,6),r,{pos:[0,-.18,0]})]),n.boundingSphere=null,Qb[t]=n}return n}function ex(e,t=!1){Cb(1717);let n=e/2,r=new R(`#6E4A36`),i=new R(`#7E5640`),a=new R(`#3A3046`),o=new R(`#FFB45E`).multiplyScalar(2.8),s=new R(`#2F6F68`),c=[];if(t){let t=new R(`#3A3462`),r=new R(`#2C2A44`);for(let e of[-1,1]){let i=e*n;c.push(Ob($(sl(.9,13,.9),t,{pos:[i,1/2-.6,0]}),-6,5.8,.6,1.05,.1));for(let e of[.3,.68])c.push($(sl(1.14,.26,1.14),r,{pos:[i,7*e,0]})),c.push($(sl(1.2,.1,1.2),Eb,{pos:[i,7*e+.17,0]}));c.push($(sl(1.2,.3,1.2),r,{pos:[i,4.6,0]})),c.push(Ob($(new I(.92,1.3,.92),new R(`#FFC870`).multiplyScalar(1.7),{pos:[i,5.45,0]}),4.8,6.1,1.2,.62,.04));for(let e of[-1,1])for(let t of[-1,1])c.push($(new I(.12,1.36,.12),r,{pos:[i+e*.47,5.45,t*.47]}));for(let[e,t]of[[1,0],[0,1]])c.push($(new I(e?.96:.98,.08,t?.96:.98),r,{pos:[i,5.65,0]}));c.push($(new F(1,.9,4),r,{pos:[i,6.55,0],rot:[0,Math.PI/4,0]})),c.push($(new z(.66,.78,.5,8),Eb,{pos:[i,.05,0],jitter:.06}))}let i=Math.max(6,Math.round(e/1.6)),o=Math.min(2.2,.07*e),s=t=>[-n+e*t,6-o*4*t*(1-t)];for(let e=0;e<i;e++){let[t,n]=s(e/i),[r,o]=s((e+1)/i),l=Math.hypot(r-t,o-n);c.push($(new I(l,.035,.035),a,{pos:[(t+r)/2,(n+o)/2,0],rot:[0,0,Math.atan2(o-n,r-t)]})),e!==0&&c.push($b(e%4==0).clone().translate(t,n,0))}return wb(c)}for(let e of[-1,1]){let t=e*n;c.push(Ob($(sl(.58,13,.58),r,{pos:[t,1/2-.35,0]}),-6,7,.7,1.08,.12)),c.push($(new z(.62,.78,.5,8),Eb,{pos:[t,.05,0],jitter:.06})),c.push($(new z(.34,.36,.22,8),Eb,{pos:[t,7.08,0],scale:[1,1,1]})),c.push($(sl(.2,2,.2),i,{pos:[t-e*.62,5.75,0],rot:[0,0,e*.785]}))}c.push(Ob($(sl(e+1.6,.62,.56),i,{pos:[0,6.64,0]}),6.38,6.9,.82,1.06,.1)),c.push($(new z(.34,.34,e+1.7,9,3),Eb,{pos:[0,6.96,0],rot:[0,0,Math.PI/2],scale:[.5,1,.95],jitter:.03})),c.push($(new A(.5,.16,6,14),s,{pos:[0,6.5,.36],jitter:.04})),c.push($(new j(.11,8,6),o,{pos:[0,6.02,.42]}));let l=Math.max(6,Math.round(e/1.6)),u=Math.min(1.4,.04*e),d=t=>[-n+.5+(e-1)*t,6.1-u*4*t*(1-t)];for(let e=0;e<l;e++){let[t,n]=d(e/l),[r,i]=d((e+1)/l),o=Math.hypot(r-t,i-n);c.push($(new I(o,.035,.035),a,{pos:[(t+r)/2,(n+i)/2,0],rot:[0,0,Math.atan2(i-n,r-t)]})),e!==0&&c.push($b(e%4==0).clone().translate(t,n,0))}return wb(c)}function tx(e){Cb(2929);let t=Tb(e.low,.85),n=Tb(e.lowLit,.9),r=new R(`#5E4232`),i=new R(b),a=i.clone().multiplyScalar(2.4),o=[];[[.78,0,0,.05],[.62,.42,.08,-.04],[.48,.78,-.06,.05],[.36,1.08,.04,0],[.24,1.32,-.02,.03]].forEach(([e,r,i,a],s)=>{o.push($(new E(e,0),s%2?n:t,{pos:[i,r-.12,a],scale:[1.15,.55,1],rot:[Sb()*.3,Sb()*3,Sb()*.3],jitter:e*.3})),o.push($(new E(e*.78,0),Eb,{pos:[i,r+e*.22,a],scale:[1.1,.22,.95],jitter:e*.12}))}),o.push($(new E(1.05,0),Eb,{pos:[0,-.32,0],scale:[1.25,.32,1.1],jitter:.14})),o.push(Ob($(new I(.12,2.3,.12),r,{pos:[.28,1.25,-.1],rot:[.06,0,-.16]}),0,2.4,.75,1.05,.1)),o.push($(new I(.62,.1,.1),r,{pos:[.43,1.95,-.06],rot:[.06,0,-.16]})),o.push($(new I(.16,.08,.16),i,{pos:[.4,1.78,-.08],rot:[.06,0,-.16]})),o.push($(new I(.05,.62,.02),i,{pos:[.5,1.48,-.02],rot:[.12,0,.32]})),o.push($(new I(.05,.5,.02),i,{pos:[.56,1.52,-.12],rot:[-.1,0,.5]}));for(let[e,t]of[[-.75,.42],[.62,.55]])o.push($(new z(.07,.09,.1,6),r,{pos:[e,-.02,t]})),o.push($(new j(.15,8,6),a,{pos:[e,.16,t],scale:[1,1.15,1]}));return wb(o)}function nx(){return Cb(1313),wb([$(new A(1.2,.35,5,9),new R(`#2B2830`),{rot:[Math.PI/2,0,0],pos:[0,.05,0],jitter:.15}),$(new z(1,1,.08,9),new R(`#FF7A3A`),{pos:[0,.02,0]})])}function rx(e,t=!1){let n=!!e&&e.ice>0,r=new R(n?`#B8E2F4`:`#B5774B`),i=new R(n?`#C6E6F2`:`#A8714A`),a=ol(.014),o=[$(cl(1,.13,.07,a),Tb(r,.86),{pos:[0,-.155,-.26]}),$(cl(1,.12,.07,a),r,{pos:[0,-.025,-.26]}),$(cl(1.004,.05,.1,ol(.016)),i,{pos:[0,.06,-.26]})],s=[[-.215,-.03],[-.205,.05],[-.188,.082],[-.145,.1],[-.075,.098],[.005,.075],[.1,.042],[.22,.013],[.36,-.012],[.47,-.03]],c=t?[-.5,-.46,-.41,-.36,0,.36,.41,.46,.5]:[-.5,-.475,-.445,-.41,-.37,-.18,0,.18,.37,.41,.445,.475,.5],l=[],u=[];for(let e of c){let t=Hb(e),n=1+t*(.1*Math.sin(e*9.4+.7)+.06*Math.sin(e*23.2+2.1)),r=-.035-.07*(1-t);for(let[i,a]of s)l.push(e,r+(a-r)*t*n,-.2+(i+.2)*(.15+.85*t))}let d=s.length;for(let e=0;e+1<c.length;e++)for(let t=0;t+1<d;t++){let n=e*d+t;u.push(n,n+1,n+d,n+1,n+d+1,n+d)}let f=new L;if(f.setAttribute(`position`,new M(new Float32Array(l),3)),f.setIndex(u),f.computeVertexNormals(),f.getAttribute(`normal`).getY(Math.floor(c.length/2)*d+3)<0){for(let e=0;e<u.length;e+=3)[u[e+1],u[e+2]]=[u[e+2],u[e+1]];f.setIndex(u),f.computeVertexNormals()}let p=e?e.snowLit:Eb,m=Jx(f,p),h=m.getAttribute(`position`),g=m.getAttribute(`color`);for(let e=0;e<h.count;e++){let t=1-.07*Math.max(0,Math.min(1,(h.getZ(e)-.02)/.35));g.setXYZ(e,p.r*t,p.g*t,p.b*t)}return o.push(m),wb(o)}function ix(e,t,n=!1,r){if(r===`lantern`){if(e===`spire`)return ib(t);if(e===`basalt`)return ab(t,n);if(e===`iceblock`)return ob(t);if(e===`lantern`)return tb(n);if(e===`pillar`)return Ub(t,!0)}switch(e){case`pine`:return Bl(t,r===`blossom`?Nl:void 0);case`charpine`:return Ab(t);case`blossom`:return uu(t,n?`lean`:`rich`);case`rock`:return Mb(t.low,t.lowLit,0,n);case`iceblock`:return Pb(t);case`spire`:return Fb(t);case`serac`:return Ib(t);case`basalt`:return Lb(t,n);case`lavarock`:return Rb(t,n);case`lantern`:return Vb(n);case`pillar`:return Ub(t);case`log`:return Kb(t);case`snowman`:return qb();case`chimney`:return ox()}}var ax=.6;function ox(){let e=new R(`#5A5C72`),t=new R(`#3C3E52`);return wb([$(sl(.86,2.1,.86),e,{pos:[0,.5,0]}),$(sl(.96,.13,.96),new R(`#464860`),{pos:[0,1.3,0]}),$(sl(1.02,.12,1.02),t,{pos:[0,1.62,0]}),$(new I(.94,.1,.94),Eb,{pos:[0,1.73,0]}),$(new z(.1,.12,.3,6),new R(`#44465C`),{pos:[-.2,1.85,.05]}),$(new z(.1,.12,.24,6),new R(`#44465C`),{pos:[.21,1.82,-.06]})])}function sx(e){switch(e){case`rock`:case`lavarock`:return jb;case`iceblock`:return 1;case`serac`:return 1.9;case`basalt`:return 1;case`chimney`:return ax;default:return 0}}var cx={coat:new R(`#22307A`),pants:new R(`#29356A`),skin:new R(`#F4C9A6`),hair:new R(`#8E5534`),yoke:new R(`#2C4199`),strap:new R(`#3C58B4`),accent:new R(`#FF4D2E`),pom:new R(`#FFF4EA`),goggles:new R(`#12182E`),lens:new R(`#FFB86A`),wood:new R(`#E0A060`),woodDark:new R(`#B07840`)},lx=new R(`#B9C3D8`),ux=new D(0,.6,.245);function dx(e,t,n){let r=e.getAttribute(`position`),i=e.getAttribute(`color`);for(let e=0;e<r.count;e+=3){let a=(r.getX(e)+r.getX(e+1)+r.getX(e+2))/3,o=(r.getZ(e)+r.getZ(e+1)+r.getZ(e+2))/3,s=.9+.13*(Math.sin(a*160+Math.sin(o*5.3)*1.6)*.5+.5)+(Sb()-.5)*.06;Sb()<.035&&(s*=.72),Math.min(o-t,n-o)<.05&&(s*=.82);for(let t=e;t<e+3;t++)i.setXYZ(t,i.getX(t)*s,i.getY(t)*s,i.getZ(t)*s)}return e}function fx(e=cx.accent,t=!1){let n=cx;Cb(5150);let r=[],i=t?3:5,a=.6,o=a/i-.016;for(let e=0;e<i;e++){let s=-.6/2+(e+.5)*(a/i);r.push(dx($(new I(o,.055,1.28,t?1:2,1,t?4:10),e%2?n.woodDark:n.wood,{pos:[s,.2,.05]}),-.59,.6900000000000001))}r.push(dx($(new I(.64,.05,.1,t?2:6,1,1),n.woodDark,{pos:[0,.165,-.42]}),-.47,-.37)),r.push(dx($(new I(.64,.05,.1,t?2:6,1,1),n.woodDark,{pos:[0,.165,.5]}),.45,.55));let s=t?5:7,c=[],l=t?5:8;for(let e=0;e<=l;e++){let t=e/l,n=-Math.PI/2+t*Math.PI*1.42,r=.185*(1-.3*t*t);c.push(new D(0,.215+r*Math.sin(n),-.71-r*Math.cos(n)))}for(let n of[-.3,.3]){r.push($(new I(.052,.052,1.46),e,{pos:[n,.03,.03]})),r.push($(new I(.036,.016,1.44),lx,{pos:[n,0,.03]}));for(let t=0;t<l;t++){let i=t/l;r.push(qx(c[t].clone().setX(n),c[t+1].clone().setX(n),.03-.008*i,.03-.008*(i+1/l),e,s))}r.push(qx(new D(n,.03,.74),new D(n,.1,.86),.028,.02,e,s));for(let i of t?[.4,-.32]:[.5,.08,-.36])r.push($(new I(.04,.15,.045),e,{pos:[n,.105,i]}))}let u=c[Math.round(l*.63)];if(r.push($(new z(.027,.027,.7,t?5:7),n.woodDark,{pos:[0,u.y,u.z],rot:[0,0,Math.PI/2]})),!t){let e=[];for(let t=0;t<=6;t++){let n=t/6*Math.PI;e.push(new D(-.29*Math.cos(n),.215+.13*Math.sin(n),.66+.03*Math.sin(n)))}for(let t=0;t<6;t++)r.push(qx(e[t],e[t+1],.024,.024,t%2?n.wood:n.woodDark,6))}return wb(r)}function px(e,t){if(!t)return e;let n=e.getAttribute(`color`);if(!n)return e;let r=new R(t),i=.2126*r.r+.7152*r.g+.0722*r.b,a=[cx.accent,lx,cx.pom],o=new R;for(let e=0;e<n.count;e++){if(o.setRGB(n.getX(e),n.getY(e),n.getZ(e)),a.some(e=>Math.abs(e.r-o.r)+Math.abs(e.g-o.g)+Math.abs(e.b-o.b)<.32))continue;let t=.2126*o.r+.7152*o.g+.0722*o.b,s=Math.max(.35,Math.min(1.6,t/.52))*(i>.6?.92:1);n.setXYZ(e,r.r*s,r.g*s,r.b*s)}return n.needsUpdate=!0,e}var mx=new R(`#F3E6D4`),hx=new R(`#2E2420`),gx=new R(`#6E4A2E`),_x=e=>e-Math.floor(e),vx=(e,t)=>_x(Math.sin(e*127.1+t*311.7)*43758.5453);function yx(e,t,n){if(!t.hex&&t.motif===`none`)return e;let r=e.getAttribute(`color`),i=e.getAttribute(`position`);if(!r||!i||e.index)return t.hex?px(e,t.hex):e;e.computeBoundingBox();let a=e.boundingBox,o=Math.max(.3,Math.max(-a.min.x,a.max.x)),s=Math.max(a.min.z,-.9),c=Math.min(a.max.z,1.05),l=n?.05:0,u=n?.62:1,d=t.hex?new R(t.hex):null,f=d?.2126*d.r+.7152*d.g+.0722*d.b:.5,p=t.accent===`cream`?mx:hx,m=[cx.accent,lx,cx.pom,mx],h=new R,g=new R,_=new D,v=new D,y=new D,b=(e,t)=>{let n=0;for(let r=e;r<e+3;r++)for(let e=t;e<t+3;e++)Math.abs(i.getX(r)-i.getX(e))+Math.abs(i.getY(r)-i.getY(e))+Math.abs(i.getZ(r)-i.getZ(e))<1e-5&&n++;return n>=2};for(let e=0;e+2<r.count;){let a=e+5<r.count&&b(e,e+3)?6:3,x=e;if(e+=a,h.setRGB(r.getX(x),r.getY(x),r.getZ(x)),m.some(e=>Math.abs(e.r-h.r)+Math.abs(e.g-h.g)+Math.abs(e.b-h.b)<.32))continue;let S=0,C=0,w=0;for(let e=x;e<x+a;e++)S+=i.getX(e)/a,C+=i.getY(e)/a,w+=i.getZ(e)/a;_.set(i.getX(x+1)-i.getX(x),i.getY(x+1)-i.getY(x),i.getZ(x+1)-i.getZ(x)),v.set(i.getX(x+2)-i.getX(x),i.getY(x+2)-i.getY(x),i.getZ(x+2)-i.getZ(x)),y.crossVectors(_,v).normalize();let T=y.y>.55,E=y.z>.55,D=.2126*h.r+.7152*h.g+.0722*h.b,O=Math.max(.55,Math.min(1.3,D/.52))*(f>.6?.94:1);d?g.copy(d).multiplyScalar(O):g.copy(h);let k=(w-s)/Math.max(.1,c-s),A=Math.abs(S)/o,ee=n?Math.hypot(S,(w-l)/1.1)/u:0,te=!1,ne=!1;switch(t.motif){case`pinstripe`:te=n?T&&ee>.8&&ee<.9:T&&(A>.84&&A<.98||k>.9&&k<.97&&A<.9);break;case`stars`:{let e=.17,t=Math.floor(S/e),r=Math.floor((w+C)/e),i=Math.abs(S-(t+.5)*e)<.045&&Math.abs(w+C-(r+.5)*e)<.06;te=(T||E)&&(n||k>.2)&&i&&vx(t,r)<.6;break}case`twotone`:te=t.accent===`ink`?n?T&&ee>.72:T&&(A>.7||k<.08||k>.9):n?T&&ee>.8:T&&(A>.78||k<.06||k>.92);break;case`scroll`:ne=(n?ee>.62:k<.16||k>.8||A>.82)&&Math.sin(S*42+Math.sin(w*31)*2.4+C*20)>.15;break;case`chequer`:te=(n?T&&ee>.55||E:k>.7||E)&&(Math.floor(S/.15)+Math.floor(w/.15)+Math.floor(C/.15))%2==0;break;case`hex`:{let e=.17,t=Math.abs(_x(S/e+w/(e*1.73))-.5),n=Math.abs(_x(S/e-w/(e*1.73))-.5),r=Math.abs(_x((w+C)/(e*.87))-.5);te=(T||E)&&(t>.47||n>.47||r>.475);break}case`stripes`:te=n?(T||E)&&Math.abs(S)<.13:(T||E)&&A<.21;break;case`gilt`:te=(n?ee>.7:A>.78||k>.86||k<.1||E)&&Math.sin(w*36+S*22+C*30)>.25;break;case`ruled`:te=T&&_x(w/.15)<.4}te?g.copy(t.motif===`twotone`&&t.accent===`ink`?gx:p).multiplyScalar(t.accent===`cream`?Math.min(1.05,O):1):ne&&g.multiplyScalar(.42);for(let e=x;e<x+a;e++)r.setXYZ(e,g.r,g.g,g.b)}return r.needsUpdate=!0,e}var bx={0:[.34,.78,.84],1:[.42,.72,.5],2:[.34,.72,.98],3:[.3,.78,.88],4:[.34,.8,.86],5:[.46,.7,.74]};function xx(e,t,n,r,i){let a=[];for(let o=0;o<e.length-1;o++){let s=o/(e.length-1),c=(o+1)/(e.length-1);a.push(qx(e[o],e[o+1],t+(n-t)*s,t+(n-t)*c,typeof r==`function`?r(o):r,i))}return a}function Sx(e,t,n,r,i,a){let o=[];for(let s=0;s<=a;s++){let c=s/a,l=-Math.PI/2+c*Math.PI*2*i,u=r*(1-.4*c);o.push(new D(e,t+r+u*Math.sin(l),n+u*Math.cos(l)))}return o}function Cx(e,t,n,r,i){let a=[];for(let o=0;o<=i;o++){let s=o/i-.5;a.push(new D(s*2*e,t+n*Math.cos(s*Math.PI*.92),r))}return a}function wx(e,t,n,r,i){let a=cx,o=Cx(e,t+.06,n,r,i?6:12),s=[];for(let e=0;e<o.length-1;e++){let n=o[e],i=o[e+1],c=(n.y+i.y)/2-t;s.push($(new I(i.x-n.x+.004,c,.04),Tb(a.wood,e%2?.9:1.04),{pos:[(n.x+i.x)/2,t+c/2,r]}))}if(s.push(...xx(o.map(e=>e.clone().setZ(r+.005)),.032,.032,a.accent,i?4:6)),!i)for(let n of[-1,1])s.push($(new A(.05,.016,4,10,Math.PI*1.5),a.accent,{pos:[n*(e+.02),t+.1,r],rot:[0,Math.PI/2,n*.6]}));return s}function Tx(e,t,n,r,i,a){let o=[],s=e/i,c=t/a;for(let l=0;l<i;l++)for(let i=0;i<a;i++)o.push($(new I(s*.96,.05,c*.96),Tb(mx,(l+i)%2?.9:1),{pos:[-e/2+(l+.5)*s,n+.02,r-t/2+(i+.5)*c]}));return o.push($(new I(e+.04,.03,t+.04),Tb(mx,.78),{pos:[0,n,r]})),o}function Ex(e,t){return xx(e,t*3.2,t*3.2,mx,4)}function Dx(e,t,n=!1){let r=cx,i=[],a=[],o=n?4:6,s=n?5:9,c=Math.max(0,Math.min(5,Math.floor(t))),l=bx[e]??bx[0],u=(e,t)=>{i.push(...xx([new D(l[0],e,t),new D(l[0],l[1]-.02,l[2])],.024,.02,r.woodDark,o)),i.push($(new z(.032,.026,.04,o+2),r.woodDark,{pos:[l[0],l[1],l[2]]}))};switch(e){case 1:if(c>=1&&(i.push($(new A(.56,.028,o,n?16:28),lx,{pos:[0,.035,.05],rot:[Math.PI/2,0,0]})),i.push($(new A(.625,.014,4,n?16:28),Tb(lx,1.15),{pos:[0,.1,.05],rot:[Math.PI/2,0,0]}))),c>=2){let e=n?8:14;for(let t=0;t<e;t++)i.push($(new j(.075,o+1,4),Tb(mx,t%2?.9:1),{pos:[Math.sin(t/e*Math.PI*2)*.34,.18,.05+Math.cos(t/e*Math.PI*2)*.34],scale:[1.3,.75,1.3]}))}if(c>=3){let e=[];for(let t=0;t<=s;t++){let n=-.6+t/s*1.2;e.push(new D(Math.sin(n)*.52,.15+.3*Math.cos(n*1.2),.05+Math.cos(n)*.52))}for(let t=0;t<e.length-1;t++){let n=e[t],a=e[t+1],o=(n.y+a.y)/2-.12;i.push($(new I(Math.hypot(a.x-n.x,a.z-n.z)+.01,o,.035),r.wood,{pos:[(n.x+a.x)/2,.12+o/2,(n.z+a.z)/2],rot:[0,Math.atan2(-(a.z-n.z),a.x-n.x),0]}))}i.push(...xx(e.map(e=>e.clone().setY(e.y+.01)),.018,.018,r.accent,o))}if(c>=4&&u(.12,l[2]),c>=5){let e=[];for(let t=0;t<=(n?10:22);t++){let r=t/(n?10:22)*Math.PI*4,i=.05+t/(n?10:22)*.38;e.push(new D(Math.sin(r)*i,.14,.05+Math.cos(r)*i))}a.push(...Ex(e,.012))}break;case 5:{let e=(e,t,n,r,i)=>$(new A(e,n,4,i),r,{pos:[0,t,.05],rot:[Math.PI/2,0,0],scale:[1,1.2,1]}),t=new R(`#B9C1CF`);if(c>=1){i.push(e(.64,.19,.016,t,n?18:32));let r=n?10:20;for(let e=0;e<r;e++){let n=e/r*Math.PI*2;i.push($(new I(.018,.1,.018),t,{pos:[Math.sin(n)*.64,.14,.05+Math.cos(n)*.64*1.2]}))}}if(c>=2&&(i.push($(new z(.44,.44,.012,n?16:28),mx,{pos:[0,.09,.05],scale:[1,1,1.2]})),i.push(e(.36,.097,.012,Tb(mx,.8),n?16:28)),i.push(e(.24,.097,.01,Tb(mx,.82),n?12:22))),c>=3)for(let[e,t,a]of[[.84,.2,1],[-.74,.12,-1]])i.push($(new A(t,.035,n?4:6,n?10:14,Math.PI*1.3),new R(`#B9C1CF`),{pos:[0,.09+t,e],rot:[0,Math.PI/2,a>0?-.6:Math.PI+.6]})),i.push(...xx([new D(-.22,.1,e-.02*a),new D(0,.12+t*1.5,e),new D(.22,.1,e-.02*a)],.02,.02,r.accent,o));c>=4&&u(.1,l[2]),c>=5&&a.push(e(.5,.094,.012,hx,n?18:32));break}case 2:if(c>=1)for(let e of[-.21,0,.21])i.push($(new I(.035,.014,1.6),lx,{pos:[e,.05,.15]})),i.push(...xx(Sx(e,.05,.98,.09,.8,s),.016,.01,lx,o));if(c>=2){i.push($(new z(.1,.1,.62,n?8:14),mx,{pos:[0,.2,.78],rot:[0,0,Math.PI/2]}));for(let e of[-.18,.18])i.push($(new A(.104,.014,4,n?8:12),r.woodDark,{pos:[e,.2,.78],rot:[0,Math.PI/2,0]}))}if(c>=3&&(i.push($(new A(.24,.05,n?5:6,n?10:14,Math.PI*1.25),r.wood,{pos:[0,.32,1.02],rot:[0,Math.PI/2,Math.PI*.5],scale:[1,1,3.6]})),i.push(...xx(Cx(.31,.5,.06,1.12,n?5:8),.02,.02,r.accent,o))),c>=4&&u(.1,l[2]),c>=5)for(let e of[-.1,.1])a.push(...Ex([new D(e,.11,-.55),new D(e,.11,.95)],.01));break;case 3:if(c>=1)for(let e of[-.27,.27])i.push(...xx(Sx(e,.11,.87,.11,.85,s),.02,.012,lx,o));if(c>=2){i.push(...Tx(.44,.1,.25,.7,3,1));for(let e=0;e<3;e++)i.push($(new I(.13,.16,.05),Tb(mx,e%2?.9:1),{pos:[-.14+e*.14,.36,.74]}))}if(c>=3){let{lacquer:e,comet:t}=Px;for(let n of[-1,1]){for(let t=0;t<5;t++){let r=t/4,a=.5+r*.32,o=.06+r*.32;i.push($(new I(.035,o,.08),e,{pos:[n*.34,.3+o/2,a]}))}i.push(...xx([new D(n*.345,.34,.5),new D(n*.345,.66,.84)],.02,.02,t,o))}}if(c>=4&&i.push(...xx([new D(l[0],.41,.84),new D(l[0],l[1]-.02,l[2])],.02,.018,lx,o)),c>=5)for(let e of[-.33,.33])a.push(...Ex([new D(e,.33,-.25),new D(e,.33,.68)],.01));break;case 4:{let e=Mx.deck;if(c>=1)for(let e of[-.28,.28])i.push(...xx(Sx(e,.03,.78,.16,1.35,n?7:14),.016,.008,Mx.runner,o));if(c>=2){i.push($(new I(.5,.035,.52),Tb(e,.96),{pos:[0,.24,.3]}));for(let e of[.12,.3,.48])i.push(...xx([new D(-.27,.265,e),new D(.27,.265,e)],.016,.016,mx,o))}if(c>=3)for(let t of[-1,1]){let n=new L,r=[t*.29,.22,.12,t*.29,.22,.62,t*.7,.44,.82,t*.29,.22,.12,t*.7,.44,.82,t*.58,.36,.3];n.setAttribute(`position`,new M(new Float32Array([...r,...[0,1,2,3,4,5].reverse().flatMap(e=>[r[e*3],r[e*3+1]-.012,r[e*3+2]])]),3)),i.push($(n,e))}if(c>=4){let e=[];for(let t=0;t<=s;t++){let n=t/s;e.push(new D(l[0],.22+(l[1]-.24)*Math.sin(n*Math.PI*.5),.62+(l[2]-.62)*n*n))}i.push(...xx(e,.02,.012,Mx.runner,o))}if(c>=5)for(let e of[-1,1])a.push(...Ex([new D(e*.34,.235,.24),new D(e*.5,.33,.48),new D(e*.6,.4,.66)],.01));break}default:if(c>=1){for(let e of[-.3,.3]){let t=[];for(let n=0;n<=s;n++){let r=n/s;t.push(new D(e*(1+.25*r),.1+.48*Math.sin(r*Math.PI*.5),.86+.26*r-.1*r*r*r))}i.push(...xx(t,.042,.022,r.wood,o)),i.push($(new j(.05,o,4),mx,{pos:[e*1.25,.6,1.02]}))}i.push(...xx([new D(-.375,.6,1.02),new D(.375,.6,1.02)],.032,.032,mx,o))}if(c>=2){i.push(...Tx(.86,.5,.23,.28,n?2:4,n?2:3)),i.push($(new z(.11,.11,1,n?8:14),mx,{pos:[0,.5,.6],rot:[0,0,Math.PI/2]}));for(let e of[-.3,.3])i.push($(new A(.113,.02,4,n?8:12),r.woodDark,{pos:[e,.5,.6],rot:[0,Math.PI/2,0]}));for(let e of[-.3,.3])i.push($(new I(.03,.3,.03),r.woodDark,{pos:[e,.33,.6]}))}if(c>=3&&i.push(...wx(.32,.2,.45,.7,n)),c>=4&&u(.2,l[2]),c>=5){for(let e of[-1,1])a.push(...Ex([new D(e*.33,.04,-.62),new D(e*.33,.04,.74),new D(e*.33,.11,.87)],.013));if(a.push(...Ex([new D(-.3,.165,.558),new D(.3,.165,.558)],.012)),a.push(...Ex(Cx(.27,.22,c>=3?.47:.11,c>=3?.725:.69,n?6:12),.011)),c>=3&&a.push($(new I(.15,.15,.012),mx,{pos:[0,.42,.73],rot:[0,0,Math.PI/4]})),c>=3)for(let e of[-1,1]){let t=[],r=n?8:14;for(let n=0;n<=r;n++){let i=n/r*Math.PI*3,a=.075*(1-n/r*.7);t.push(new D(e*.16+Math.cos(i)*a*e,.42+Math.sin(i)*a,.728))}a.push(...Ex(t,.011))}}}return{body:i,glow:[],inlay:a}}function Ox(e,t){let n=e.getAttribute(`color`);for(let e=0;e<n.count;e++)n.setXYZ(e,n.getX(e)*t.r,n.getY(e)*t.g,n.getZ(e)*t.b);n.needsUpdate=!0}function kx(e,t=!1){let n=cx,r=[],i=[],a=t?6:10,o=e=>new R(`#FFF4E0`).multiplyScalar(e),s=(e,t,s,c=4)=>{r.push(...xx([new D(0,0,0),new D(0,.02,.1),new D(0,-.02,.14)],.012,.01,n.woodDark,4));let l=-s;for(let n=0;n<c;n++){let r=l-t/2+n/c*t,s=l-t/2+(n+1)/c*t,u=(n+.5)/c,d=n=>e*(.62+.38*Math.sin((n-(l-t/2))/t*Math.PI));i.push(Kx([[d(r),r],[d(s),s]],a,o(1.25+.55*Math.sin(u*Math.PI)),{pos:[0,0,.14]}))}r.push($(new z(e*.5,e*.7,.04,a),hx,{pos:[0,l+t/2+.02,.14]})),r.push($(new z(e*.66,e*.48,.035,a),hx,{pos:[0,l-t/2-.016,.14]})),r.push($(new F(.02,.07,5),hx,{pos:[0,l-t/2-.07,.14],rot:[Math.PI,0,0]}))};switch(e){case`cowbell`:{r.push(...xx([new D(0,0,0),new D(0,.02,.12)],.012,.01,n.woodDark,4));let e=Kx([[.03,0],[.065,-.03],[.09,-.13],[.13,-.25],[.14,-.28],[0,-.28]],a,mx,{pos:[0,-.02,.12]});r.push(e,$(new A(.095,.02,4,a+4),hx,{pos:[0,-.15,.12],rot:[Math.PI/2,0,0]}));break}case`icefang`:for(let e=0;e<4;e++)r.push($(new F(.1-e*.02,.16,t?8:12),mx,{pos:[.04*e,.08+e*.14,0],rot:[0,0,-.18*e]}));i.push($(new j(.05,a,5),new R(`#FFF4E0`).multiplyScalar(1.5),{pos:[.14,.58,0]}));break;case`basaltcrown`:for(let[e,t,n]of[[-.06,0,.3],[.06,.02,.22],[0,-.07,.38]])r.push($(new z(.055,.055,n,6),new R(`#9A8676`),{pos:[e,n/2,t]})),r.push($(new z(.056,.056,.02,6),new R(`#B8B2B0`),{pos:[e,n+.01,t]}));i.push($(new I(.02,.26,.02),new R(`#FFE2A8`).multiplyScalar(1.5),{pos:[0,.15,-.015]}));break;case`papercrane`:r.push($(new F(.05,.16,4),mx,{pos:[0,.08,0],rot:[Math.PI/2,0,0]}));for(let e of[-1,1])r.push($(new I(.2,.008,.09),Tb(mx,e>0?1:.9),{pos:[e*.1,.13,0],rot:[0,0,e*.55]}));r.push($(new F(.018,.14,4),mx,{pos:[0,.16,-.1],rot:[-.6,0,0]}));break;case`greatlantern`:for(let e=0;e<3;e++){let t=.06+e*.13;i.push($(new z(.075-e*.012,.085-e*.012,.1,a),o(1.6-e*.15),{pos:[0,t,0]})),r.push($(new F(.11-e*.015,.035,a),hx,{pos:[0,t+.065,0]}))}break;case`timingclock`:r.push($(new I(.11,.42,.1),n.wood,{pos:[0,.21,0]})),r.push($(new I(.13,.025,.12),n.woodDark,{pos:[0,.43,0]})),r.push($(new F(.1,.07,4),new R(`#5E5A60`),{pos:[0,.475,0],rot:[0,Math.PI/4,0]})),r.push($(new j(.016,5,4),hx,{pos:[0,.52,0]})),i.push($(new z(.085,.085,.012,a+4),o(1.5),{pos:[0,.33,.058],rot:[Math.PI/2,0,0]})),r.push($(new A(.087,.013,4,a+6),hx,{pos:[0,.33,.062]})),r.push($(new I(.012,.065,.006),hx,{pos:[0,.355,.067]})),r.push($(new I(.048,.012,.006),hx,{pos:[.022,.33,.067]}));break;case`lighthouse`:for(let e=0;e<4;e++){let t=e/4*.38,i=(e+1)/4*.38,o=e=>.085-e/.38*.03;r.push(Kx([[o(t),t],[o(i),i]],a,e%2?n.accent:mx))}r.push($(new z(.075,.075,.018,a),hx,{pos:[0,.39,0]})),i.push($(new z(.045,.045,.07,a),o(1.7),{pos:[0,.435,0]})),r.push($(new F(.058,.06,a),hx,{pos:[0,.5,0]}));break;case`gablehouse`:{let e=new R(`#5A5E6A`),t=new R(`#8C8478`);r.push($(new I(.26,.12,.16),t,{pos:[0,.06,0]}));let n=new L;n.setAttribute(`position`,new M(new Float32Array([-.13,0,0,.13,0,0,0,.16,0]),3));for(let e of[.0805,-.0805])r.push($(n.clone(),t,{pos:[0,.12,e],rot:[0,e>0?0:Math.PI,0]}));for(let t of[-1,1])r.push($(new I(.19,.016,.2),e,{pos:[t*.07,.2,0],rot:[0,0,-t*.9]})),r.push($(new I(.17,.03,.19),mx,{pos:[t*.066,.214,0],rot:[0,0,-t*.9]}));r.push($(new I(.04,.1,.04),new R(`#7A6A5E`),{pos:[.08,.25,-.03]})),r.push($(new I(.05,.02,.05),mx,{pos:[.08,.31,-.03]}));for(let e of[-.06,.06])i.push($(new I(.045,.05,.006),o(1.6),{pos:[e,.065,.082]}));break}case`ch1orn`:{let e=new R(`#E8B24A`);r.push($(new z(.13,.13,.025,a+6,1,!1,-Math.PI/2,Math.PI),e,{pos:[0,.04,0],rot:[Math.PI/2,0,0]}));for(let t=0;t<7;t++){let n=-Math.PI/2+(t+.5)/7*Math.PI;r.push($(new F(.035,.07,4),Tb(e,.92),{pos:[Math.sin(n)*.17,.04+Math.cos(n)*.17,0],rot:[0,0,-n]}))}r.push($(new I(.36,.03,.04),mx,{pos:[0,.035,.01]}));break}case`ch2orn`:r.push($(new I(.34,.05,.07),n.woodDark,{pos:[-.06,.06,.04]})),r.push($(new I(.36,.03,.09),mx,{pos:[-.06,.1,.04]}));for(let e=0;e<7;e++){let n=-.21+e*.05,i=[.12,.22,.16,.3,.14,.24,.1][e];r.push($(new F(.022,i,t?5:7),mx,{pos:[n,.035-i/2,.06],rot:[Math.PI,0,0]}))}break;case`ch3orn`:s(.075,.3,.17,4);for(let e of i)e.getAttribute(`color`)&&Ox(e,new R(`#D6E6FF`));for(let e of[-.03,.02])r.push($(new j(.02,5,4),mx,{pos:[e,-.36-Math.abs(e),.14],scale:[1,1.8,1]}));break;case`ch4orn`:r.push(...xx([new D(0,0,0),new D(.08,.14,0),new D(.02,.3,0),new D(.1,.42,0)],.016,.01,new R(`#8A6444`),4));for(let[e,t]of[[.14,.14],[-.04,.27],[.14,.42]])for(let n=0;n<5;n++){let i=n/5*Math.PI*2;r.push($(new j(.026,5,4),mx,{pos:[e+Math.sin(i)*.03,t+Math.cos(i)*.03,0],scale:[1,1,.4]}))}break;case`ch5orn`:r.push(Kx([[.04,0],[.1,.03],[.13,.12],[.135,.13]],a,new R(`#4A4448`)));for(let e of[-1,1])r.push($(new I(.016,.1,.016),new R(`#4A4448`),{pos:[e*.07,-.04,0]}));i.push($(new j(.11,a,4,0,Math.PI*2,0,Math.PI/2),new R(`#FFE2A8`).multiplyScalar(1.6),{pos:[0,.11,0],scale:[1,.55,1]}));break;case`ch6orn`:r.push($(new A(.12,.022,5,a+8),n.wood,{pos:[0,.14,0]})),i.push($(new j(.04,a,5),new R(`#FFE2A0`).multiplyScalar(1.6),{pos:[0,.14,0]}));for(let e=0;e<6;e++){let t=e/6*Math.PI*2;r.push($(new I(.016,.1,.016),n.woodDark,{pos:[Math.sin(t)*.075,.14+Math.cos(t)*.075,0],rot:[0,0,-t]}))}break;case`ch7orn`:{let e=[];for(let t=0;t<=8;t++){let n=t/8;e.push(new D(-.62*n,-.16*Math.sin(n*Math.PI)-.04*n,.06+.1*n))}r.push(...xx(e,.008,.008,n.woodDark,3));for(let t=1;t<=3;t++){let n=e[Math.round(t/4*8)];i.push($(new j(.07,a,5),o(1.65),{pos:[n.x,n.y-.09,n.z],scale:[1,1.25,1]})),r.push($(new z(.03,.045,.03,a),hx,{pos:[n.x,n.y-.005,n.z]}))}break}case`ch8orn`:for(let e=0;e<9;e++)r.push($(new I(.04,.22,.006),e%2?n.woodDark:mx,{pos:[Math.sin((e/8-.5)*2.4)*.11,.06+Math.cos((e/8-.5)*2.4)*.11,0],rot:[0,0,-(e/8-.5)*2.4]}));break;case`ch9orn`:r.push($(new A(.11,.028,4,a+6,Math.PI*1.15),mx,{pos:[0,.16,0],rot:[0,0,Math.PI*.92+Math.PI]}));break;case`ch10orn`:r.push(...xx([new D(0,0,0),new D(0,.02,.12)],.012,.01,n.woodDark,4)),i.push($(new j(.095,a,a-2),new R(`#FFB24A`).multiplyScalar(1.5),{pos:[0,-.13,.12],scale:[1,.9,1]})),r.push($(new j(.115,a,a-2,0,Math.PI*2,0,Math.PI),new R(`#8A5A3A`),{pos:[0,-.13,.1],scale:[1,.9,.85]})),r.push($(new z(.05,.08,.04,a),hx,{pos:[0,-.03,.12]}));for(let[e,t]of[[-.045,-.105],[.045,-.105],[0,-.175]])i.push($(new j(.03,6,4),new R(`#FFC86A`).multiplyScalar(1.7),{pos:[e,t,.23],scale:[1.3,.8,.4]}));break;case`ch11orn`:r.push($(new E(.11,+!t),new R(`#FFFDF6`),{pos:[0,.11,0]}),$(new E(.08,+!t),new R(`#FFFDF6`),{pos:[0,.27,0]})),r.push($(new j(.07,a,4,0,Math.PI*2,0,Math.PI/2),mx,{pos:[0,.33,0]}),$(new j(.025,5,4),mx,{pos:[0,.405,0]}));for(let e of[-.025,.025])r.push($(new j(.011,4,3),hx,{pos:[e,.29,-.075]}));r.push(...xx([new D(.05,.12,0),new D(.18,.2,0)],.008,.006,n.woodDark,3));break;case`ch12orn`:r.push(...xx([new D(0,0,0),new D(0,.02,.12)],.012,.01,n.woodDark,4));for(let e=0;e<5;e++){let t=e/5*Math.PI*2;i.push($(new F(.075,.15,4),o(1.6),{pos:[Math.sin(t)*.12,-.2+Math.cos(t)*.12,.12],rot:[0,0,-t],scale:[1,1,.5]}))}i.push($(new z(.1,.1,.05,10),o(1.75),{pos:[0,-.2,.12],rot:[Math.PI/2,0,0]})),r.push($(new A(.1,.012,3,12),hx,{pos:[0,-.2,.15]}));break;default:s(.09,.22,.17)}if(/^ch\d+orn$/.test(e))for(let e of[...r,...i])e.scale(1.35,1.35,1.35);return{body:r,glow:i}}function Ax(e,t,n,r,i=!1){let a=jx(e,i),o=Dx(e,t,i),s=[...o.glow],c=null,l=[];if(t>=4){let t=bx[e]??bx[0];c=new D(t[0],t[1],t[2]);let r=kx(n,i);for(let e of r.body)l.push(e.translate(t[0],t[1],t[2]));for(let e of r.glow)s.push(e.translate(t[0],t[1],t[2]))}let u=o.body.length?wb([a,...o.body]):a;return r&&(u=yx(u,r,e===1||e===5)),l.length&&(u=wb([u,...l])),{body:u,glow:s.length?wb(s):null,inlay:o.inlay.length?wb(o.inlay):null,post:c}}function jx(e,t=!1){let n=cx;switch(e){case 1:return wb([$(new z(.62,.5,.1,18),Nx,{pos:[0,.08,.05]}),$(new A(.6,.045,6,22),n.accent,{pos:[0,.13,.05],rot:[Math.PI/2,0,0]}),$(new z(.2,.2,.02,12),new R(`#FFF4EA`),{pos:[0,.14,.05]})]);case 2:{let e=[];for(let t=0;t<3;t++)e.push($(new I(.2,.05,1.7),t===1?n.woodDark:n.wood,{pos:[-.21+t*.21,.08,.15]}));e.push($(new A(.28,.05,6,14,Math.PI*1.2),n.wood,{pos:[0,.34,-.72],rot:[0,Math.PI/2,0],scale:[1,1,3.4]})),e.push($(new z(.02,.02,.66,5),n.accent,{pos:[0,.18,.1],rot:[0,0,Math.PI/2]}));for(let t of[-1,1])e.push($(new I(.035,.045,1.6),n.accent,{pos:[t*.325,.11,.15]}));return e.push($(new I(.69,.05,.04),n.accent,{pos:[0,.1,.98]})),wb(e)}case 3:return Fx(t);case 4:return wb([$(new I(.58,.05,1.2),Mx.deck,{pos:[0,.2,.05]}),$(new I(.04,.04,1.5),Mx.runner,{pos:[-.28,.03,.05]}),$(new I(.04,.04,1.5),Mx.runner,{pos:[.28,.03,.05]}),$(new A(.2,.024,5,10,Math.PI*1.4),Mx.runner,{pos:[-.28,.22,-.72],rot:[0,Math.PI/2,0]}),$(new A(.2,.024,5,10,Math.PI*1.4),Mx.runner,{pos:[.28,.22,-.72],rot:[0,Math.PI/2,0]}),$(new I(.03,.03,1.18),n.accent,{pos:[-.3,.225,.05]}),$(new I(.03,.03,1.18),n.accent,{pos:[.3,.225,.05]}),$(new I(.63,.035,.035),n.accent,{pos:[0,.215,.66]})]);case 5:{let e=new R(`#8C95A6`),t=new R(`#B9C1CF`),r=new R(`#3A4256`);return wb([$(new z(.66,.57,.055,20),r,{pos:[0,.035,.05],scale:[1,1,1.2]}),$(new z(.655,.655,.022,20),e,{pos:[0,.071,.05],scale:[1,1,1.2]}),$(new A(.64,.03,5,24),t,{pos:[0,.09,.05],rot:[Math.PI/2,0,0],scale:[1,1.2,1]}),$(new A(.52,.016,4,24),t,{pos:[0,.083,.05],rot:[Math.PI/2,0,0],scale:[1,1.2,1]}),$(new A(.45,.02,4,24),n.accent,{pos:[0,.083,.05],rot:[Math.PI/2,0,0],scale:[1,1.2,1]}),$(new A(.1,.025,5,10,Math.PI),t,{pos:[0,.12,-.78],rot:[Math.PI/2,0,0]})])}default:return fx(cx.accent,t)}}var Mx={deck:new R(`#ECE9F1`),runner:new R(`#A9B6CC`)},Nx=new R(`#7E4E33`),Px={lacquer:new R(`#5A3E96`),lacquerDark:new R(`#3F2A70`),comet:new R(`#F4E8CF`)};function Fx(e){let t=cx,{lacquer:n,lacquerDark:r,comet:i}=Px;Cb(5153);let a=[],o=e?3:5,s=.6,c=s/o-.016;for(let t=0;t<o;t++){let i=-.6/2+(t+.5)*(s/o);a.push(dx($(new I(c,.05,1.22,e?1:2,1,e?4:10),t%2?r:n,{pos:[i,.2,.12]}),-.49,.73))}for(let t of[-.36,.5])a.push($(new I(.64,.05,.1,e?1:4,1,1),r,{pos:[0,.165,t]}));for(let t of[-1,1])a.push($(new I(.035,.11,1,1,1,e?2:5),r,{pos:[t*.322,.27,.2]})),a.push($(new I(.04,.018,.94),i,{pos:[t*.33,.3,.2]}));a.push($(new j(1,e?8:14,e?3:5,0,Math.PI*2,0,Math.PI/2),n,{pos:[0,.2,-.36],scale:[.335,.27,.46]})),a.push($(new A(.3,.022,4,e?10:16,Math.PI),r,{pos:[0,.2,-.14],rot:[0,0,0],scale:[1.1,.86,1]})),a.push(Jx(new E(.08,+!e),i,{pos:[0,.275,-.83]}));let l=[];for(let e=0;e<=4;e++){let t=.3+e/4*1.22;l.push(new D(0,.2+.27*Math.sin(t)+.012,-.36-.46*Math.cos(t)-.012))}for(let t=0;t<4;t++)a.push(qx(l[t],l[t+1],.045-.008*t,.045-.008*(t+1),i,e?5:7));let u=e?5:7,d=[],f=e?4:6;for(let e=0;e<=f;e++){let t=e/f,n=-Math.PI/2+t*Math.PI*.95,r=.16*(1-.25*t*t);d.push(new D(0,.19+r*Math.sin(n),-.71-r*Math.cos(n)))}for(let n of[-.27,.27]){a.push($(new I(.05,.05,1.46),t.accent,{pos:[n,.03,.03]})),a.push($(new I(.034,.016,1.44),lx,{pos:[n,0,.03]}));for(let e=0;e<f;e++){let r=e/f;a.push(qx(d[e].clone().setX(n),d[e+1].clone().setX(n),.028-.006*r,.028-.006*(r+1/f),t.accent,u))}a.push(qx(new D(n,.03,.74),new D(n,.11,.87),.027,.02,t.accent,u));for(let r of e?[.42,-.3]:[.5,.1,-.3])a.push($(new I(.04,.15,.045),t.accent,{pos:[n,.105,r]}));e||a.push(qx(new D(n*.85,.25,.66),new D(n*.85,.41,.84),.018,.018,lx,6))}return e||a.push(qx(new D(-.23,.41,.84),new D(.23,.41,.84),.017,.017,lx,6)),wb(a)}var Ix=.42,Lx={crossLegged:!1,y:.24,z:.1,lean:0};function Rx(e){return e===1?{crossLegged:!0,y:.28,z:.08,lean:Ix}:e===5?{crossLegged:!0,y:.23,z:.08,lean:Ix}:Lx}var zx=1.2,Bx=1.3*zx,Vx=.55*zx;function Hx(e,t=[0,0]){let n=e.getAttribute(`position`),r=new Float32Array(n.count*4);for(let e=0;e<n.count;e++){let i=typeof t==`function`?t(n.getX(e),n.getY(e),n.getZ(e)):t;r[e*4]=i[0],r[e*4+1]=i[1],r[e*4+2]=i[2]??0,r[e*4+3]=i[3]??0}return e.setAttribute(`aSway`,new M(r,4)),e}function Ux(e,t){let n=e.getAttribute(`position`),r=[0,0,0];for(let e=0;e<n.count;e++)t(n.getX(e),n.getY(e),n.getZ(e),r),n.setXYZ(e,r[0],r[1],r[2]);return e.computeVertexNormals(),e}function Wx(e){return e.getAttribute(`aSway`)?e:Hx(e)}function Gx(e){return wb(e.map(Wx))}function Kx(e,t,n,r={}){return $(new lt(e.map(([e,t])=>new kt(e,t)),t),n,r)}function qx(e,t,n,r,i,a=9,o=1){let s=t.clone().sub(e),c=s.length(),l=[];for(let e=0;e<=2;e++){let t=-Math.PI/2+e/2*(Math.PI/2);l.push([n*Math.cos(t),n*Math.sin(t)])}for(let e=0;e<=2;e++){let t=e/2*(Math.PI/2);l.push([r*Math.cos(t),c+r*Math.sin(t)])}l[0][0]=0,l[l.length-1][0]=0;let u=new w().setFromQuaternion(new Tt().setFromUnitVectors(new D(0,1,0),s.normalize()));return Kx(l,a,i,{pos:[e.x,e.y,e.z],rot:[u.x,u.y,u.z],scale:[1,1,o]})}function Jx(e,t,n={}){let r=new Xe().compose(new D(...n.pos??[0,0,0]),new Tt().setFromEuler(new w(...n.rot??[0,0,0])),new D(...n.scale??[1,1,1]));e.applyMatrix4(r);let i=e.index?e.toNonIndexed():e;i.deleteAttribute(`uv`);let a=i.getAttribute(`position`).count,o=new Float32Array(a*3);for(let e=0;e<a;e++)o.set([t.r,t.g,t.b],e*3);return i.setAttribute(`color`,new M(o,3)),i}function Yx(e,t,n){let r=e.getAttribute(`position`),i=e.getAttribute(`color`);for(let e=0;e<r.count;e+=3){let a=(r.getX(e)+r.getX(e+1)+r.getX(e+2))/3,o=(r.getZ(e)+r.getZ(e+1)+r.getZ(e+2))/3;if(!(Math.floor((Math.atan2(o,a)+Math.PI)/(Math.PI*2)*t)%2))for(let t=e;t<e+3;t++)i.setXYZ(t,i.getX(t)*n,i.getY(t)*n,i.getZ(t)*n)}return e}var Xx=new D(0,.64,0),Zx=new D(0,1.235,.02);function Qx(e=!1,t=`beanie`,n=!1){Cb(4242);let r=cx;if(e){let e=Hx($(new E(.115,1),r.pom,{pos:[Zx.x,Zx.y,Zx.z],jitter:.03}),[1,0]);return Gx([$(new j(.24,12,9),r.skin,{pos:[0,.86,0]}),$(new j(.25,14,6,0,Math.PI*2,0,Math.PI/2),r.accent,{pos:[0,.915,.01],scale:[1.04,1.12,1.04]}),e])}let i=new R(`#1B1E36`),a=new R(`#FF8E9E`),o=[$(new j(.24,n?10:14,n?7:10),r.skin,{pos:[0,.86,0]}),Jx(new j(.249,n?10:18,n?5:8,-.25,Math.PI+.5,1.3,1.15),r.hair,{pos:[0,.86,.004],scale:[1.05,1,1.08]})];for(let[e,t]of[[-.95,.85],[-.48,1],[0,1.08],[.48,1],[.95,.85]]){let i=.212;o.push(Jx(new j(.056*t,n?6:8,n?4:6),r.hair,{pos:[Math.sin(e)*i*1.05,.725-.012*Math.abs(e),Math.cos(e)*i*1.08-.01],rot:[.35,e,0],scale:[1.45,1.25,.6]}))}for(let e of[-1,1])o.push($(new j(.04,n?6:9,n?4:7),i,{pos:[e*.08,.82,-.211],rot:[0,-e*.34,0],scale:[.8,1.18,.5]})),!n&&o.push($(new j(.012,5,4),r.pom,{pos:[e*.091,.836,-.229]}),$(new j(.006,4,3),r.pom,{pos:[e*.072,.808,-.232]}),$(new j(.042,8,6),a,{pos:[e*.14,.77,-.168],rot:[0,-e*.68,0],scale:[1.25,.72,.32]}),Jx(new j(.05,7,5),r.hair,{pos:[e*.07,.868,-.2],rot:[.5,-e*.3,e*.5],scale:[1.5,.6,.5]}));return n||o.push($(new j(.025,7,5),Tb(r.skin,.93),{pos:[0,.797,-.238],scale:[1,.85,.7]}),$(new A(.032,.007,4,8,Math.PI*.62),new R(`#B4524E`),{pos:[0,.782,-.219],rot:[.2,0,Math.PI*1.19]})),o.push(...$x(t,n)),Gx(o)}function $x(e,t=!1){let n=cx,r=Tb(n.accent,.8),i=[],a=(e=1.12)=>$(new j(.25,t?10:14,t?4:6,0,Math.PI*2,0,Math.PI/2),n.accent,{pos:[0,.915,.01],scale:[1.04,e,1.04]}),o=(e,n,i,a)=>Yx($(new z(e,n,i,t?12:24,1,!0),r,{pos:[0,a,.01]}),t?12:24,.84),s=(e=1.12)=>$(new j(.256,t?10:14,1,0,Math.PI*2,.85,.16),n.pom,{pos:[0,.915,.01],scale:[1.04,e,1.04]}),c=(e=1.12)=>$(new A(.26,.009,3,8,Math.PI/2),Tb(n.accent,.7),{pos:[0,.915,.01],rot:[0,-Math.PI/2,0],scale:[1.04,e,1.04]}),l=(e=[.5,1.5,.98],n=.775)=>{for(let a of[-1,1])i.push($(new j(.085,t?6:9,t?4:6),r,{pos:[a*.238,n,.035],rot:[0,0,a*.1],scale:e}))},u=(e,r,i,a,o=1)=>Hx($(new E(a,+!t),n.pom,{pos:[e,r,i],jitter:.3*a}),[o,0]),d=(e=1.005,r=-.232)=>{for(let a of[-1,1])i.push($(new j(.06,t?6:10,t?4:7),n.lens,{pos:[a*.086,e,r],rot:[.28,-a*.36,0],scale:[1.12,.86,.42]}),$(new A(.06,.017,t?3:5,t?8:14),n.goggles,{pos:[a*.086,e,r+.003],rot:[.28,-a*.36,0],scale:[1.12,.86,1]}));i.push($(new I(.06,.03,.04),n.goggles,{pos:[0,e-.005,r-.013],rot:[.28,0,0]}))},f=(e=.247,r=1)=>$(new A(e,.019,t?3:4,t?10:18),n.strap,{pos:[0,r,.01],rot:[Math.PI/2+.06,0,0]});switch(e){case`watch`:i.push(Jx(new j(.252,t?10:18,t?5:8,0,Math.PI*2,0,1.35),n.hair,{pos:[0,.86,.004],scale:[1.04,1.06,1.06]})),i.push(Yx($(new z(.205,.215,.1,t?12:22,1,!0),r,{pos:[0,1.04,0]}),t?12:22,.84)),i.push($(new z(.188,.2,.12,t?12:22),n.accent,{pos:[0,1.145,0]})),i.push($(new A(.205,.018,4,t?12:20),Tb(r,.9),{pos:[0,1.09,0],rot:[Math.PI/2,0,0]})),d(.965,-.236);break;case`trapper`:{i.push(a(1.08),c(1.08));let e=$(new A(.272,.058,7,26),n.pom,{pos:[0,.9,.01],rot:[Math.PI/2,0,0],jitter:.02});i.push(e),i.push($(new j(.16,10,6,0,Math.PI*2,0,Math.PI/2),n.pom,{pos:[0,.95,-.2],rot:[-1.2,0,0],scale:[1.35,.5,.9],jitter:.015}));for(let e of[-1,1])i.push($(new j(.1,10,8),n.accent,{pos:[e*.25,.72,.04],rot:[0,0,e*.08],scale:[.5,2,1.2]})),i.push($(new j(.1,10,8),n.pom,{pos:[e*.258,.6,.04],scale:[.48,.55,1.1],jitter:.01}));i.push($(new j(.25,14,6,Math.PI*.18,Math.PI*.64,Math.PI/2,.55),n.accent,{pos:[0,.9,.03],scale:[1.08,1,1.1]})),d(1.03,-.24);break}case`chullo`:i.push(Kx([[.262,.86],[.27,.95],[.25,1.04],[.19,1.14],[.11,1.23],[.04,1.3],[0,1.33]],14,n.accent,{pos:[0,0,.01]})),i.push($(new z(.259,.27,.035,18,1,!0),n.pom,{pos:[0,.99,.01]})),i.push(u(0,1.35,.01,.06,1));for(let e of[-1,1]){i.push($(new F(.12,.28,8),r,{pos:[e*.25,.71,.08],rot:[Math.PI,0,-e*.1],scale:[.55,1,1.15]}));for(let t=0;t<8;t++){let r=.6-t*.052;i.push(Hx($(new j(.044,6,5),t%2?n.pom:n.accent,{pos:[e*(.27+.014*t),r,.1+.018*t]}),[.15+.12*t,0]))}i.push(Hx($(new F(.055,.13,6),n.pom,{pos:[e*.39,.16,.25]}),[1,0]))}d(1,-.236);break;case`longcap`:{i.push(a(),o(.268,.274,.095,.905),s(),c()),i.push($(new A(.27,.018,4,18),Tb(n.accent,.9),{pos:[0,.952,.01],rot:[Math.PI/2,0,0]}));let e=[new D(0,1.08,.04),new D(.03,1.18,.17),new D(.08,1.18,.32),new D(.15,1.1,.45),new D(.22,.97,.54),new D(.28,.82,.58)],t=[.17,.13,.1,.075,.058,.045];for(let r=0;r<e.length-1;r++){let a=r/(e.length-1)*.9,o=(r+1)/(e.length-1)*.9,s=qx(e[r],e[r+1],t[r],t[r+1],r%2?Tb(n.accent,.92):n.accent,10);i.push(Hx(s,(t,n,i)=>{let s=Math.max(0,Math.min(1,((t-e[r].x)*(e[r+1].x-e[r].x)+(n-e[r].y)*(e[r+1].y-e[r].y)+(i-e[r].z)*(e[r+1].z-e[r].z))/e[r].distanceToSquared(e[r+1])));return[a+(o-a)*s,0]}))}i.push(u(.29,.77,.59,.085,1)),l(),d(),i.push(f());break}case`twinpom`:i.push(a(),o(.268,.274,.095,.905),c()),i.push($(new A(.27,.018,4,18),Tb(n.accent,.9),{pos:[0,.952,.01],rot:[Math.PI/2,0,0]}));for(let e of[-1,1])i.push(Hx(qx(new D(e*.262,.87,.03),new D(e*.39,.64,.08),.018,.016,r,t?4:5),[.25,0])),i.push(u(e*.41,.53,.1,.155,.7));d(),i.push(f());break;case`bobbles`:{i.push(a(),o(.268,.274,.095,.905),c()),i.push($(new A(.27,.018,4,18),Tb(n.accent,.9),{pos:[0,.952,.01],rot:[Math.PI/2,0,0]}));let e=t?7:9;for(let n=0;n<e;n++){let a=-1.05+n/(e-1)*2.1,o=Math.sin(a)*.27,s=.03+Math.cos(a)*.27,c=.74-n%2*.025;i.push(Hx(qx(new D(Math.sin(a)*.27,.87,.01+Math.cos(a)*.27),new D(o,c+.04,s),.01,.01,r,4),[.3,0])),i.push(Hx($(new E(.068,+!t),hx,{pos:[o,c,s],jitter:.02}),[.55,0]))}l(),d(),i.push(f());break}case`muffs`:i.push(Jx(new j(.252,t?10:18,t?5:8,0,Math.PI*2,0,1.35),n.hair,{pos:[0,.86,.004],scale:[1.04,1.06,1.06]})),i.push(Yx($(new j(.262,t?12:20,t?5:8,0,Math.PI*2,0,1.05),n.accent,{pos:[0,.88,0],scale:[1.07,1.1,1.05]}),t?12:20,.84));for(let e of[-1,1])i.push(Hx($(new E(.135,+!t),n.accent,{pos:[e*.29,.83,.03],scale:[.7,1,1],jitter:.03}),[.25,0])),i.push($(new A(.115,.03,t?4:5,t?10:14),n.pom,{pos:[e*.27,.83,.03],rot:[0,Math.PI/2,0],jitter:.01}));d(.985,-.236);break;case`downcap`:{let e=[],r=t?12:24;for(let t=0;t<=r;t++){let n=t/r,i=Math.PI/2*n,a=1+.12*Math.abs(Math.sin(n*Math.PI*3));e.push([Math.max(.001,.34*Math.cos(i)*a),.85+.36*Math.sin(i)*a])}let a=Kx(e,t?10:18,n.accent,{pos:[0,0,.012]}),o=a.getAttribute(`position`),s=a.getAttribute(`color`);for(let e=0;e<o.count;e+=3){let t=(o.getY(e)+o.getY(e+1)+o.getY(e+2))/3,n=Math.asin(Math.max(-1,Math.min(1,(t-.85)/.4)))/(Math.PI/2),r=Math.abs(Math.sin(n*Math.PI*3))<.3?.66:1;for(let t=e;t<e+3;t++)s.setXYZ(t,s.getX(t)*r,s.getY(t)*r,s.getZ(t)*r)}i.push(a),i.push($(new z(.27,.27,.03,t?10:18,1,!1,-Math.PI/2-1,2),Tb(n.accent,.82),{pos:[0,.885,-.16],scale:[1,1,1.25]})),i.push($(new A(.34,.04,t?4:5,t?14:24),n.pom,{pos:[0,.86,.012],rot:[Math.PI/2,0,0]})),d(1.06,-.29);break}case`twintails`:i.push(a(),o(.268,.274,.095,.905),s(),c()),i.push($(new A(.27,.018,4,18),Tb(n.accent,.9),{pos:[0,.952,.01],rot:[Math.PI/2,0,0]}));for(let e of[-1,1]){let r=[new D(e*.1,1.08,.12),new D(e*.17,1.06,.3),new D(e*.25,1,.46),new D(e*.31,.93,.6),new D(e*.35,.88,.7)],a=[.08,.07,.058,.048,.04];for(let e=0;e<r.length-1;e++){let o=e/(r.length-1)*.95,s=(e+1)/(r.length-1)*.95,c=r[e],l=r[e+1];i.push(Hx(qx(c,l,a[e],a[e+1],e%2?Tb(n.accent,.9):n.accent,t?6:9),(e,t,n)=>{let r=Math.max(0,Math.min(1,((e-c.x)*(l.x-c.x)+(t-c.y)*(l.y-c.y)+(n-c.z)*(l.z-c.z))/c.distanceToSquared(l)));return[0,0,o+(s-o)*r]}))}i.push(Hx($(new E(.07,+!t),n.pom,{pos:[e*.36,.86,.72],jitter:.02}),[0,0,1]))}l(),d(),i.push(f());break;default:i.push(a(),u(Zx.x,Zx.y,Zx.z,.115)),i.push(o(.268,.274,.095,.905)),i.push($(new A(.27,.018,4,18),Tb(n.accent,.9),{pos:[0,.952,.01],rot:[Math.PI/2,0,0]})),i.push(s(),c()),l(),d(),i.push(f())}return i}var eS=[[0,0],[.2,.004],[.262,.03],[.288,.078],[.272,.14],[.226,.215],[.216,.3],[.24,.4],[.262,.49]],tS=[[.262,.49],[.262,.55],[.24,.605],[.182,.648],[.095,.672],[0,.68]],nS=.9,rS=.02,iS=new D(.295,.56,0);function aS(e,t,n,r){let i=cS((t-.34)/.18)*(1-cS((t-.6)/.09)),a=(1-cS((t-.02)/.2))*cS((n-rS)/.2);r[0]=e*(1+.17*i),r[1]=t,r[2]=rS+(n-rS)*(1+.2*a)}function oS(e,t,n=0){let r=e<=.49?eS:tS,i=r[r.length-1][0];for(let t=1;t<r.length;t++)if(e<=r[t][1]){let[n,a]=r[t-1],[o,s]=r[t];i=n+(o-n)*(e-a)/Math.max(1e-6,s-a);break}let a=[0,0,0];return aS(Math.sin(t)*(i+n),e,rS+Math.cos(t)*(i+n)*nS,a),new D(a[0],a[1],a[2])}function sS(e,t){let n=cx,r=t?10:16,i=(e,t)=>[0,1-cS((t-.05)/.16)],a=(e,t)=>Ux(Kx(e,r,t,{pos:[0,0,rS],scale:[1,1,nS]}),aS),o=[Hx(a(eS,n.coat),i),Hx(a(tS,n.yoke))],s=[0,0,.6];if(o.push(Hx($(new j(.13,t?8:12,t?5:8),n.yoke,{pos:[0,.47,.25],scale:[1.2,1.1,.52]}),s)),e||(Cb(2718),o.push(Hx($(new A(.145,.036,t?4:6,t?8:14,Math.PI*1.2),n.pom,{pos:[0,.53,.292],rot:[-.14,0,Math.PI*.9],scale:[1.08,1.2,.8],jitter:t?0:.016}),s)),t))return wb(o.map(Wx));let c=Tb(n.coat,.72);for(let e of[.3,.4]){let t=[];for(let n=0;n<=16;n++)t.push(oS(e,n/16*Math.PI*2,.002));for(let e=0;e<16;e++)o.push($(new I(.012,.012,t[e].distanceTo(t[e+1])+.004),c,{pos:t[e].clone().lerp(t[e+1],.5).toArray(),rot:[0,Math.atan2(t[e+1].x-t[e].x,t[e+1].z-t[e].z),0]}))}let l=[];for(let e=0;e<=16;e++)l.push(oS(.222,e/16*Math.PI*2,.004));for(let e=0;e<16;e++)o.push($(new I(.014,.04,l[e].distanceTo(l[e+1])+.006),n.strap,{pos:l[e].clone().lerp(l[e+1],.5).toArray(),rot:[0,Math.atan2(l[e+1].x-l[e].x,l[e+1].z-l[e].z),0]}));let u=oS(.222,Math.PI,.012);o.push($(new I(.06,.05,.014),lx,{pos:[u.x,u.y,u.z]}));for(let e=0;e<7;e++){let t=.07+e*.07,n=oS(t,Math.PI,.004),r=oS(t+.07,Math.PI,.004);Math.abs(t+.035-.222)<.03||o.push($(new I(.02,.074,.01),lx,{pos:[0,(n.y+r.y)/2,(n.z+r.z)/2],rot:[Math.atan2(r.z-n.z,r.y-n.y),0,0]}))}for(let e of[.14,.33,.46]){let t=oS(e,Math.PI,.016);o.push(qx(new D(-.04,t.y,t.z),new D(.04,t.y,t.z),.014,.014,n.wood,5))}for(let e of[-1,1]){let t=Math.PI-e*.62,r=oS(.125,t,.006);o.push($(new I(.11,.05,.014),n.yoke,{pos:[r.x,r.y,r.z],rot:[0,t,0]}))}return wb(o.map(Wx))}function cS(e){let t=e<0?0:e>1?1:e;return t*t*(3-2*t)}function lS(e,t,n){return qx(e,t,.09,.08,cx.goggles,n,.8)}function uS(e=!1,t=!1,n=!1){let r=cx,i=[...fS(e,t,n),sS(t,n)];return t||i.push($(new A(.19,.07,n?5:6,n?10:14),r.accent,{pos:[0,.655,.02],rot:[Math.PI/2+.18,0,0]}),$(new E(.085,0),Tb(r.accent,.88),{pos:[ux.x,ux.y,ux.z-.015],scale:[1.2,.9,.85]})),Gx(i)}function dS(e=Lx){let t=Gx(fS(e.crossLegged,!0,!0));return t.rotateX(-.15-e.lean),t.translate(0,e.y,e.z),t}function fS(e,t,n){let r=cx,i=[],a=n?6:9,o=(e,t,i)=>{let a=new w().setFromQuaternion(new Tt().setFromUnitVectors(new D(0,0,1),t.clone().normalize()));return Hx($(new A(.088,.03,n?4:5,n?7:10),r.pom,{pos:[e.x,e.y,e.z],rot:[a.x,a.y,a.z],jitter:n?0:.012}),i)};if(e){let e=[Kx([[0,-.15],[.2,-.14],[.255,-.08],[.25,0],[.2,.05],[0,.06]],n?8:12,r.pants,{pos:[0,0,.03]})];for(let n of[-1,1]){let i=new D(n*.42,-.07,-.18),s=new D(-n*.15,n>0?-.09:-.12,-.38);e.push(qx(new D(n*.1,-.03,.02),i,.122,.108,r.pants,a),qx(i,s,.104,.088,r.pants,a),lS(s.clone().add(new D(-n*.02,0,0)),s.clone().add(new D(-n*.12,0,-.09)),a)),t||e.push(o(s,s.clone().sub(i),[0,0]))}let s=Gx(e);s.rotateX(.57),i.push(s)}else for(let e of[-1,1]){let s=new D(e*.12,.05,-.02),c=new D(e*.13,.125,-.34),l=new D(e*.13,.045,-.58),u=new D(l.x,l.y-.03,l.z-.075),d=new D(l.x,l.y+.135,l.z-.105),f=[-1,0],p=(e,t)=>[-1,0,.5*cS((t-l.y)/.16)];if(i.push(Hx(qx(s,c,.124,.108,r.pants,a),f),Hx(qx(c,l,.102,.09,r.pants,a),f),Hx(qx(l,u,.094,.094,r.goggles,a),f),Hx(qx(u,d,.094,.082,r.goggles,a,1),p)),t||(i.push(o(l.clone().lerp(c,.12),l.clone().sub(c),f)),n))continue;i.push(Hx($(new j(.075,7,5),r.strap,{pos:[c.x,c.y+.062,c.z+.01],scale:[1,.45,1.15]}),f));let m=u.clone().lerp(d,.5),h=Math.atan2(d.z-u.z,d.y-u.y);i.push(Hx($(new I(.15,.3,.03),Tb(r.pom,.82),{pos:[m.x,m.y,m.z-.085],rot:[h,0,0]}),p));for(let e=0;e<3;e++){let t=u.clone().lerp(d,.2+.3*e);i.push(Hx($(new I(.13,.03,.012),r.goggles,{pos:[t.x,t.y,t.z-.102],rot:[h,0,0]}),p))}}return i}var pS=new D(0,-.235,0),mS=new D(0,-.43,0),hS=.5;function gS(e={}){let t=cx,n=!!e.lite,r=n?6:9,i=new D(0,-.02,0),a=[0,0,0,1],o=[0,0,0,2],s=mS.clone().setY(mS.y-.035),c=mS.clone().setY(mS.y-.125),l=[$(new j(.102,n?7:10,n?5:7),t.yoke,{pos:[i.x,i.y+.01,i.z]}),qx(i,pS,.092,.078,t.coat,r),Hx(qx(pS,mS,.076,.066,t.coat,r),a),Hx(qx(s,c,.092,.082,t.accent,r,.8),o),Hx(qx(s.clone().setY(s.y-.015),new D(0,s.y-.03,-.085),.038,.032,Tb(t.accent,.9),n?5:6),o)];e.ghost||(Cb(1618),l.push(Hx($(new A(.07,.03,n?4:5,n?7:10),t.pom,{pos:[0,mS.y-.005,0],rot:[Math.PI/2,0,0],jitter:n?0:.012}),a)),n||l.push(Hx($(new j(.06,7,5),t.strap,{pos:[0,pS.y-.03,.058],scale:[1,1.25,.4]}),a)));let u=Gx(l),d=e.bend??.5;if(d!==0){let e=u.getAttribute(`position`),t=u.getAttribute(`normal`),n=u.getAttribute(`aSway`),r=Math.cos(d),i=Math.sin(d);for(let a=0;a<e.count;a++){if(n.getW(a)<.5)continue;let o=e.getY(a)-pS.y,s=e.getZ(a)-pS.z;e.setY(a,pS.y+o*r-s*i),e.setZ(a,pS.z+o*i+s*r);let c=t.getY(a),l=t.getZ(a);t.setY(a,c*r-l*i),t.setZ(a,c*i+l*r)}}return u}var _S={hood:.4,antlers:.2,topknot:.26,brim:0,stovepipe:.32,bobble:.26,beak:.2,lantern:.2,horns:0,aviator:0,foxears:.12,crown:.16};function vS(e){let t=cx.pom,n=(e,t,n)=>new D(e,t,n),r=()=>$(new j(.24,12,9),t,{pos:[0,.86,0]}),i=()=>$(new j(.275,12,9),t,{pos:[0,.88,.02]}),a=(e=.255,n=1.1)=>$(new j(e,12,6,0,Math.PI*2,0,Math.PI/2),t,{pos:[0,.91,.01],scale:[1.04,n,1.04]}),o=(e,t,n,r)=>{let i=e.getAttribute(`position`);for(let e=0;e<i.count;e++){let[a,o]=n(Math.max(0,(i.getY(e)-t)/r));i.setXYZ(e,i.getX(e)+a,i.getY(e),i.getZ(e)+o)}return e.computeVertexNormals(),e},s=[];switch(e){case`hood`:{let e=Kx([[.21,.6599999999999999],[.285,.76],[.3,.9],[.27,1.06],[.2,1.22],[.13,1.38],[.07,1.52],[.03,1.6400000000000001],[0,1.7]],12,t,{pos:[0,0,.02]});s.push(o(e,1.04,e=>[.3*e*e,.12*e*e],.66));break}case`antlers`:s.push(i());for(let e of[-1,1]){let r=n(e*.15,1.06,.02),i=n(e*.38,1.3599999999999999,.06),a=r.clone().lerp(i,.55);s.push(qx(r,i,.055,.04,t,7),qx(a,n(e*.24,1.48,.02),.042,.032,t,6),qx(r.clone().lerp(i,.25),n(e*.36,1.12,-.04),.04,.03,t,6))}break;case`topknot`:s.push(r(),a(.248,1)),s.push($(new z(.085,.1,.07,10),t,{pos:[0,1.13,.03]})),s.push($(new j(.11,10,8),t,{pos:[0,1.24,.03],scale:[1,1.25,1]}));for(let[e,n]of[[0,0],[-.07,-.45],[.07,.45]])s.push($(new F(.075,.24,8),t,{pos:[e,1.42,.03],rot:[Math.PI,0,n],scale:[1,1,.7]}));break;case`brim`:s.push(r()),s.push($(new z(.5,.5,.05,20),t,{pos:[0,.99,.02],rot:[.08,0,0]})),s.push($(new z(.19,.23,.17,14),t,{pos:[0,1.09,.03],rot:[.08,0,0]}));break;case`stovepipe`:s.push(r()),s.push($(new z(.29,.29,.05,16),t,{pos:[0,1.03,.02],rot:[.1,0,-.06]})),s.push($(new z(.17,.16,.56,14),t,{pos:[.02,1.32,.05],rot:[.1,0,-.06]}));break;case`bobble`:s.push(r(),a()),s.push($(new E(.21,1),t,{pos:[0,1.3599999999999999,.03]}));break;case`beak`:s.push(i()),s.push(qx(n(0,.96,-.18),n(0,1.52,-.56),.14,.02,t,8,.6)),s.push(qx(n(0,.98,.2),n(0,.82,.44),.1,.03,t,7,.6));break;case`lantern`:{s.push(r(),$(new A(.25,.04,6,16),t,{pos:[0,.94,0],rot:[Math.PI/2,0,0]}));let e=n(.2,.98,.1),i=n(.28,1.48,.12),a=n(.52,1.52,.1);s.push(qx(e,i,.045,.04,t,6),qx(i,a,.04,.04,t,6)),s.push($(new z(.1,.115,.22,8),t,{pos:[.52,1.28,.1]})),s.push($(new F(.13,.1,8),t,{pos:[.52,1.44,.1]}));break}case`horns`:s.push(a(.262,1.05),r());for(let e of[-1,1]){let r=[n(.18,1.04,0),n(.36,1.15,.05),n(.48,1.03,.12),n(.47,.87,.1),n(.39,.8,-.01),n(.33,.86,-.1)];for(let n=0;n<r.length-1;n++){let i=.075-n*.009;s.push(qx(r[n].clone().setX(e*r[n].x),r[n+1].clone().setX(e*r[n+1].x),i,i-.009,t,7))}}break;case`aviator`:s.push(r(),a(.255,1));for(let e of[-1,1])s.push($(new j(.11,8,7),t,{pos:[e*.3,.76,.03],rot:[0,0,e*.6],scale:[.45,1.7,.95]})),s.push($(new j(.085,8,6),t,{pos:[e*.11,1.17,-.05],rot:[-.35,0,e*.25],scale:[1.1,.9,.8]}));break;case`foxears`:s.push(i());for(let e of[-1,1])s.push($(new F(.11,.36,8),t,{pos:[e*.15,1.24,.03],rot:[0,0,-e*.32],scale:[1,1,.45]}));break;case`crown`:s.push(r(),Kx([[.235,.98],[.255,1.06],[.3,1.16],[.29,1.2]],14,t));for(let e=0;e<7;e++){let n=e/7*Math.PI*2,r=e%2==0?.3:.18;s.push($(new F(.08,r,6),t,{pos:[Math.sin(n)*.27,1.2+r/2-.03,Math.cos(n)*.27],rot:[Math.cos(n)*.25,0,-Math.sin(n)*.25]}))}}return Gx(s)}function yS(e=!0,t=Lx,n=null){let r=-.15-t.lean,i=uS(t.crossLegged,!0,!0);i.rotateX(r);let a=t.crossLegged?.15:.03,o=Xx.clone().applyAxisAngle(new D(1,0,0),r),s=wb([i,(n?vS(n):Qx(!0)).translate(-Xx.x,-Xx.y,-Xx.z).rotateX(r-(r+.15)*.7+.06).translate(o.x,o.y+a,o.z)]);s.translate(0,t.y,t.z);let c=[s];for(let e of[-1,1]){let n=new D(e*iS.x,iS.y,iS.z).applyAxisAngle(new D(1,0,0),r),i=gS({lite:!0,ghost:!0});i.rotateZ(e*(t.crossLegged?.14:.3)),i.rotateX(.72+r),i.translate(n.x,n.y+t.y,n.z+t.z);let a=i.getAttribute(`aSway`);for(let t=0;t<a.count;t++)a.setX(t,e<0?-3:-4);c.push(i)}return e&&c.unshift(Wx(fx())),wb(c)}export{Gv as $,Zi as $n,El as $t,nx as A,cs as An,Ef as At,Y as B,ua as Bn,yl as Bt,kb as C,V as Cn,Mm as Ct,jx as D,Ss as Dn,Bf as Dt,uS as E,xs as En,Am as Et,Ky as F,$a as Fn,Nl as Ft,Kv as G,ga as Gn,mu as Gt,cy as H,fa as Hn,gu as Ht,Wy as I,La as In,W as It,Wv as J,aa as Jn,hl as Jt,Jv as K,la as Kn,hu as Kt,nb as L,no as Ln,_u as Lt,Jy as M,Fa as Mn,ku as Mt,qy as N,Ga as Nn,xu as Nt,Rx as O,Cs as On,Cf as Ot,Gy as P,Za as Pn,zu as Pt,Cv as Q,ea as Qn,Al as Qt,Uy as R,to as Rn,uu as Rt,sx as S,Qs as Sn,Wm as St,Qx as T,Ts as Tn,km as Tt,X as U,da as Un,_l as Ut,Z as V,pa as Vn,pu as Vt,Uv as W,Ca as Wn,ql as Wt,qv as X,Qi as Xn,gl as Xt,Nv as Y,ca as Yn,U as Yt,Fv as Z,ia as Zn,Ml as Zt,rx as _,Sc as _n,Bm as _t,cx as a,rl as an,ch as at,Yb as b,bc as bn,Vm as bt,Xx as c,Kc as cn,Zm as ct,ux as d,Ec as dn,Xm as dt,wl as en,nv as et,tx as f,xc as fn,Gm as ft,Xb as g,rc as gn,Pm as gt,yS as h,lc as hn,qm as ht,_S as i,ol as in,sh as it,Wx as j,Ya as jn,Sf as jt,Ax as k,_s as kn,yf as kt,zx as l,Gc as ln,Qm as lt,dS as m,uc as mn,Jm as mt,hS as n,cl as nn,g_ as nt,Vx as o,il as on,nh as ot,Wb as p,dc as pn,Ym as pt,Pv as q,ra as qn,H as qt,mS as r,nl as rn,wh as rt,Bx as s,Uc as sn,ih as st,pS as t,Tl as tn,Y_ as tt,iS as u,wc as un,th as ut,ex as v,ac as vn,Nm as vt,gS as w,Ds as wn,jm as wt,ix as x,Js as xn,Um as xt,Zb as y,Cc as yn,Hm as yt,rb as z,Qa as zn,vu as zt};