import * as THREE from 'three';
import { COMMON, SKY, LIGHT, SHADOW_V } from './shaders.js';

const U = (v) => ({ value: v });
/** Tüm malzemelerin paylaştığı uniform'lar. */
export const G = {
  uTime: U(0), uNight: U(0), uClipZ: U(1e6), uCut: U(0), uShadowOn: U(1), uFogFar: U(110), uCave: U(0), uRealm: U(0), uWet: U(0),
  uSun: U(new THREE.Vector3(0.4, 0.8, 0.45).normalize()), uSunCol: U(new THREE.Color(2.4, 2.1, 1.7)), uAmb: U(new THREE.Color(0.5, 0.65, 0.85)), uGround: U(new THREE.Color(0.25, 0.22, 0.2)),
  uFocus: U(new THREE.Vector3()), uMode: U(new THREE.Vector3(0, 0, 1)), uCamP: U(new THREE.Vector3()), uCutDir: U(new THREE.Vector3(0, 1, 0)),
  uSkyA: U(new THREE.Color(0x3f8fd6)), uSkyB: U(new THREE.Color(0xbfe6f2)), uFogC: U(new THREE.Color(0x9fd4e8)),
  uPL: U(Array.from({ length: 8 }, () => new THREE.Vector4())), uPLc: U(Array.from({ length: 8 }, () => new THREE.Vector3())),
  uShadow: U(null), uShadowM: U(new THREE.Matrix4()), uStars: U(null), uAtlas: U(null), uMat: U(null),
};
const shared = (extra = {}) => ({ ...G, ...extra });

const TERRAIN_V = /* glsl */`
${COMMON}
attribute float aW; attribute vec4 aInfo;
varying vec3 vP; varying vec2 vUv; varying vec3 vL; varying vec4 vSh; flat varying float vLay; flat varying vec3 vN; flat varying float vDir;
const vec3 NS[6]=vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1));
void main(){
  int w=int(aW+.5); int dir=w&7; bool sway=(w&8)!=0; vec3 p=position/16.; vec3 wp=(modelMatrix*vec4(position,1.)).xyz; int c=gl_VertexID&3;
  if(dir==0) vUv=vec2(-p.z,-p.y); else if(dir==1) vUv=vec2(p.z,-p.y); else if(dir<4) vUv=vec2(p.x,p.z); else if(dir==4) vUv=vec2(p.x,-p.y); else if(dir==5) vUv=vec2(-p.x,-p.y); else vUv=vec2((c==1||c==2)?.995:.005,c>=2?.005:.995);
  vec3 NN=dir<6?NS[dir]:vec3(0.,1.,0.);
  if(sway){ float t=uTime*1.6+wp.x*.7+wp.z*.9; vec3 o=vec3(sin(t)+.5*sin(t*2.3+wp.y),0.,cos(t*.8))*.045; if(dir==6){ if(c>=2){ o*=2.2; vec2 q=wp.xz-uFocus.xz; float dd=length(q); if(dd<1.3&&abs(wp.y-uFocus.y)<1.6) o.xz+=normalize(q+.001)*(1.3-dd)*.35; } else o*=0.; } wp+=o; }
  vP=wp; vL=aInfo.yzw/255.; vLay=aInfo.x; vN=NN; vDir=float(dir);
  ${SHADOW_V}
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const TERRAIN_F = /* glsl */`
${COMMON}${SKY}${LIGHT}
uniform sampler2DArray uAtlas, uMat;
varying vec3 vP; varying vec2 vUv; varying vec3 vL; flat varying float vLay; flat varying vec3 vN; flat varying float vDir;
void main(){
  if(sliced(vP)) discard;
  vec4 t=texture(uAtlas,vec3(vUv,vLay)); if(t.a<.5) discard;
  vec3 N=vN; vec3 cell=floor(vP-vN*.02); vec3 alb=t.rgb*(.94+.12*h31(cell)); 
  #ifdef HQ
  alb*=mix(.86,1.12,fbm2(vP.xz/19.));
  #else
  alb*=mix(.89,1.09,vn(vP.xz/15.));
  #endif
 
  float e=0., rough=.9;
  #ifdef PBR
  vec3 m=texture(uMat,vec3(vUv,vLay)).rgb; vec2 n=(m.rg*2.-1.); 
  if(vDir<5.5){ vec3 T=abs(vN.y)>.5?vec3(1,0,0):vec3(vN.z,0.,-vN.x); vec3 Bt=abs(vN.y)>.5?vec3(0,0,1):vec3(0,-1,0); if(vN.x>.5) T=vec3(0,0,-1); if(vN.x<-.5) T=vec3(0,0,1); N=normalize(vN+(T*n.x+Bt*n.y)*.9); }
  e=m.b>.5?(m.b-.5)*2.:0.; rough=m.b>.5?.6:m.b*2.;
  #else
  e=max(0.,vL.y-.35)*step(1.35,max(t.r,max(t.g,t.b))+max(t.r,max(t.g,t.b))-min(t.r,min(t.g,t.b)))*.5;
  #endif
  vec3 c=alb*lightAt(vP,N,vL.x,vL.y,vL.z); fogSky=smoothstep(0.,.4,vL.x);
  #ifdef PBR
  vec3 V=normalize(uCamP-vP); vec3 Hh=normalize(V+uSun); float sp=pow(max(dot(N,Hh),0.),mix(90.,8.,rough))*(1.-rough)*1.6; c+=uSunCol*sp*vL.x*shadowAt(1.)*step(.6,vL.x);
  c+=alb*e*e*(2.6+.5*sin(uTime*2.+vP.x+vP.z)); if(uWet>.0){ c=mix(c,c*.78+skyBase(reflect(-V,N))*.12,uWet*vL.x*max(N.y,0.)); }
  #else
  c+=alb*e*2.;
  #endif
  gl_FragColor=vec4(applyFog(c,vP),1.);
}`;
export function terrainMaterial(q) { return new THREE.ShaderMaterial({ uniforms: shared(), vertexShader: TERRAIN_V, fragmentShader: TERRAIN_F, defines: { ...(q.pbr ? { PBR: 1 } : {}), ...(q.hq ? { HQ: 1 } : {}) } }); }

const WATER_F = /* glsl */`
${COMMON}${SKY}${LIGHT}
uniform sampler2DArray uAtlas, uMat;
varying vec3 vP; varying vec2 vUv; varying vec3 vL; flat varying float vLay; flat varying vec3 vN; flat varying float vDir;
void main(){
  if(sliced(vP)) discard; vec3 V=normalize(uCamP-vP); float px=16.; vec2 q=floor(vP.xz*px)/px; float t=floor(uTime*8.)/8.;
  vec2 g=vec2(vn(q*.9+t*.35)-.5+(vn(q*2.7-t*.6)-.5)*.6, vn(q.yx*.9+9.-t*.3)-.5+(vn(q.yx*2.6+t*.5)-.5)*.6);
  vec3 N=vN.y>.5?normalize(vec3(g.x*.38,1.,g.y*.38)):vN; vec4 a=texture(uAtlas,vec3(vUv+vec2(t*.03,t*.05)*step(.5,vN.y),vLay));
  float fr=pow(1.-max(dot(N,V),0.),3.); vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 deep=mix(vec3(.012,.09,.14),vec3(.03,.25,.30),a.g)*(uRealm>.5?vec3(.4):vec3(1.));
  vec3 c=deep*(lightAt(vP,N,vL.x,vL.y,1.)*.9); c=mix(c,skyBase(R)*vL.x*mix(1.,.55,uNight),fr*.75+.10); float cs=smoothstep(.55,.95,a.b); c+=uSunCol*cs*.05*vL.x;
  float sp=pow(max(dot(R,uSun),0.),220.); c+=uSunCol*step(.35,sp)*1.4*vL.x*shadowAt(1.);
  gl_FragColor=vec4(applyFog(c,vP),mix(.72,.95,fr));
}`;
export const waterMaterial = () => new THREE.ShaderMaterial({ uniforms: shared(), vertexShader: TERRAIN_V, fragmentShader: WATER_F, transparent: true, depthWrite: true, side: THREE.DoubleSide });

const TDEPTH = new THREE.ShaderMaterial({ uniforms: G, vertexShader: /* glsl */`varying vec3 vP; void main(){ vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
 p=instanceMatrix*p;
#endif
 vec4 w=modelMatrix*p; vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: /* glsl */`uniform float uClipZ; varying vec3 vP; void main(){ if(vP.z>uClipZ+.002) discard; gl_FragColor=vec4(1.); }`, side: THREE.DoubleSide });
export const depthMaterial = TDEPTH;
// ---- voksel heykeller (karakter, canavar, boss) ----
const VOX_V = /* glsl */`
${COMMON}
attribute vec4 aCol; varying vec3 vP; varying vec4 vC; varying vec3 vNn; varying vec4 vSh;
#ifdef USE_INSTANCING_COLOR
varying vec3 vIC;
#endif
void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
  #endif
  vec4 w=modelMatrix*p; vec3 NN=normalize(mat3(modelMatrix)*n); vec3 wp=w.xyz; vP=wp; vC=vec4(pow(aCol.rgb,vec3(2.2)),aCol.a); vNn=NN; ${SHADOW_V}
  #ifdef USE_INSTANCING_COLOR
  vC.rgb*=instanceColor;
  #endif
  gl_Position=projectionMatrix*viewMatrix*w; }`;
const VOX_F = /* glsl */`
${COMMON}${SKY}${LIGHT}
uniform vec4 uEnt; uniform vec3 uTint; uniform vec4 uGlow;
varying vec3 vP; varying vec4 vC; varying vec3 vNn;
void main(){
  if(uEnt.w>0.){ float n=h31(floor(vP*6.)); if(n<uEnt.w) discard; if(n<uEnt.w+.08){ gl_FragColor=vec4(uGlow.rgb*3.,1.); return; } }
  vec3 N=normalize(vNn); vec3 V=normalize(uCamP-vP); vec3 a=vC.rgb*uTint; float em=vC.a>.5?(vC.a-.5)*2.:0.;
  vec3 c=a*lightAt(vP,N,uEnt.x,uEnt.y,vC.a>.5?1.:vC.a*2.); float rim=pow(1.-max(dot(N,V),0.),3.); c+=rim*a*(uAmb*uEnt.x*.9+.06); c+=uGlow.rgb*uGlow.a*(rim*1.6+.12);
  c+=a*em*(2.2+.6*sin(uTime*3.+vP.y*2.)); c=mix(c,vec3(3.2,2.6,2.2),uEnt.z);
  gl_FragColor=vec4(applyFog(c,vP),1.);
}`;
/** uEnt: (gökIşığı, blokIşığı, vuruşParlaması, erime) */
export const voxMaterial = () => new THREE.ShaderMaterial({ uniforms: shared({ uEnt: U(new THREE.Vector4(1, 0, 0, 0)), uTint: U(new THREE.Color(1, 1, 1)), uGlow: U(new THREE.Vector4(1, 0.7, 0.3, 0)) }), vertexShader: VOX_V, fragmentShader: VOX_F });

// ---- dokulu örnek küpler: sökülen bloklar, düşen eşyalar ----
export const blockInstMaterial = () => new THREE.ShaderMaterial({
  uniforms: shared(), vertexShader: /* glsl */`${COMMON} attribute vec3 aLay; varying vec3 vP; varying vec2 vUv; varying vec3 vNn; varying vec4 vSh; flat varying float vLay; varying float vE;
  void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vec3 NN=normalize(mat3(instanceMatrix)*normal); vec3 wp=w.xyz; vP=wp; vNn=NN; vUv=vec2(uv.x,1.-uv.y); vLay=normal.y>.5?aLay.x:aLay.y; vE=aLay.z; ${SHADOW_V} gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: /* glsl */`${COMMON}${SKY}${LIGHT} uniform sampler2DArray uAtlas; varying vec3 vP; varying vec2 vUv; varying vec3 vNn; flat varying float vLay; varying float vE;
  void main(){ vec4 t=texture(uAtlas,vec3(vUv,vLay)); if(t.a<.4) discard; vec3 c=t.rgb*lightAt(vP,normalize(vNn),.95,vE,1.)+t.rgb*vE*.8; gl_FragColor=vec4(applyFog(c,vP),1.); }`,
});

// ---- parçacıklar: piksel küpler ----
export const particleMaterial = () => new THREE.ShaderMaterial({
  uniforms: shared(), vertexShader: /* glsl */`${COMMON} attribute vec4 iPos; attribute vec4 iCol; varying vec4 vC; varying vec4 vSh; varying vec3 vNn; varying vec3 vP; void main(){ vSh=vec4(2.); vec3 p=position*iPos.w; float a=iPos.x*7.+iPos.z*3.; float s=sin(a),c=cos(a); p.xz=mat2(c,-s,s,c)*p.xz; vP=p+iPos.xyz; vC=iCol; vNn=normal; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
  fragmentShader: /* glsl */`${COMMON}${SKY}${LIGHT} varying vec4 vC; varying vec3 vNn; varying vec3 vP; void main(){ vec3 c=vC.rgb*mix(uAmb*(.55+.45*vNn.y)+uSunCol*max(dot(vNn,uSun),0.)*.6+pointLights(vP,vNn),vec3(1.),step(.01,vC.a))+vC.rgb*vC.a; gl_FragColor=vec4(applyFog(c,vP),1.); }`,
});

// ---- uzak ufuk arazisi ----
export const reliefMaterial = () => new THREE.ShaderMaterial({
  uniforms: shared({ uHole: U(90), uRim: U(90), uDrop: U(2.5) }), vertexShader: /* glsl */`${COMMON} attribute vec3 aC; uniform float uHole,uRim,uDrop; varying vec3 vP; varying vec3 vC; varying vec4 vSh; varying vec3 vNn; void main(){ vSh=vec4(2.); vec3 p=position; float d=length(p.xz-uFocus.xz); p.y-=uDrop*smoothstep(uRim+60.,uRim,d)+4.*smoothstep(uRim+4.,uRim-8.,d); vP=p; vC=pow(aC,vec3(2.2)); vNn=normal; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader: /* glsl */`${COMMON}${SKY}${LIGHT} uniform float uHole; varying vec3 vP; varying vec3 vC; varying vec3 vNn; void main(){ if(length(vP.xz-uFocus.xz)<uHole) discard; vec3 N=normalize(vNn); vec3 c=vC*(mix(uGround,uAmb,N.y*.5+.5)+uSunCol*max(dot(N,uSun),0.)*.9); gl_FragColor=vec4(applyFog(c,vP),1.); }`,
});

// ---- gökyüzü ----
export const skyMaterial = () => new THREE.ShaderMaterial({
  uniforms: shared({ uInv: U(new THREE.Matrix4()), uAsp: U(1.77) }), depthTest: false, depthWrite: false,
  vertexShader: `varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=vec4(position.xy,1.,1.); }`,
  fragmentShader: /* glsl */`${COMMON}${SKY} uniform mat4 uInv; uniform float uAsp; varying vec2 vQ;
  float clouds(vec2 p){ p=floor(p*10.)/10.; return fbm2(p*.55+uTime*.008)+.35*fbm2(p*1.7-uTime*.012)-.62; }
  void main(){
    vec4 a=uInv*vec4(vQ,-1.,1.), b=uInv*vec4(vQ,1.,1.); vec3 d3=normalize(b.xyz/b.w-a.xyz/a.w); vec3 flatD=normalize(vec3(vQ.x*uAsp*.7,vQ.y*.55+.28,-1.)); float f=clamp(uMode.x+uMode.y,0.,1.); vec3 d=normalize(mix(d3,flatD,f));
    vec3 c=skyBase(vec3(d.x,max(d.y,0.),d.z));
    if(uNight>.02&&uRealm<.5||uRealm>1.5){ vec2 g=d.xz/(abs(d.y)+.35)*70.; vec2 id=floor(g); float s=h21(id); vec2 o=abs(fract(g)-.5); float st=step(.982,s)*step(max(o.x,o.y),.16+.2*fract(s*91.)); c+=st*(.5+.5*sin(uTime*2.+s*60.))*vec3(.8,.95,1.)*uNight*1.5*smoothstep(0.,.25,d.y); 
      vec3 mo=uSun; vec3 md=d-mo*dot(d,mo); if(dot(d,mo)>0.){ vec2 mq=vec2(dot(md,normalize(cross(mo,vec3(0,1,0)))),dot(md,normalize(cross(cross(mo,vec3(0,1,0)),mo)))); mq=floor(mq*90.)/90.; float r=length(mq); if(r<.075) c=mix(c,vec3(1.35,1.4,1.25)*(.72+.28*step(.5,vn(mq*46.))),uNight); c+=vec3(.25,.4,.5)*uNight*.35*exp(-r*9.); } }
    float sd=dot(d,uSun); if(uRealm<.5||uRealm>1.5){ vec3 up=vec3(0,1,0); vec3 rx=normalize(cross(uSun,up)), ry=cross(rx,uSun); vec2 sq=floor(vec2(dot(d,rx),dot(d,ry))*70.)/70.; float r=max(abs(sq.x),abs(sq.y))*.6+length(sq)*.4; if(sd>0.&&r<.052) c=mix(c,vec3(9.,7.4,4.6)*(uSunCol/2.4),1.-uNight); }
    if(uRealm<.5||uRealm>1.5){ if(d.y>.015){ vec2 p=mix(d.xz/d.y*1.6,vec2(vQ.x*uAsp*3.4,vQ.y*4.2),f)+uFocus.xz*.012*mix(1.,.35,f); float k=clouds(p); float k2=clouds(p+uSun.xz*.22); float m=smoothstep(.02,.05,k)*smoothstep(.015,.14,d.y); vec3 cc=mix(uSkyB*.82+uAmb*.18,vec3(1.12,1.08,1.02)*(uAmb*.5+uSunCol*.32),clamp(.55+(k-k2)*3.2,0.,1.)); c=mix(c,cc,m*mix(.92,.75,uNight)); } }
    if(uMode.x>.02||(uRealm>.5&&uRealm<1.5)) c=mix(c,ridges(c,vec2(vQ.x*uAsp*.5,vQ.y*.5+.18+uFocus.y*.0016),1.),max(uMode.x,.85*step(.5,uRealm)*step(uRealm,1.5)));
    if(uRealm>1.5){ vec2 g=vQ*vec2(uAsp,1.)*3.; g.y+=uTime*.02; g=mat2(.866,.5,-.866,.5)*g; vec2 fq=abs(fract(g)-.5); float ln=step(.485,max(fq.x,fq.y)); c+=ln*vec3(.10,.16,.14)*uMode.y; c=mix(c,uSkyA*.8,uMode.y*.45*smoothstep(.6,-1.,vQ.y)); }
    gl_FragColor=vec4(c,1.);
  }`,
});
