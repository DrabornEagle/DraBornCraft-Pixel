// Ortak GLSL: ışık, gölge, sis, gökyüzü ve üç boyutun kesit kuralları.
export const COMMON = /* glsl */`
precision highp sampler2DArray; precision highp sampler2DShadow;
uniform float uTime, uNight, uClipZ, uCut, uShadowOn, uFogFar, uCave, uRealm, uWet;
uniform vec3 uSun, uSunCol, uAmb, uGround, uFocus, uMode, uCamP, uCutDir, uSkyA, uSkyB, uFogC;
uniform vec4 uPL[8]; uniform vec3 uPLc[8];
uniform sampler2DShadow uShadow; uniform mat4 uShadowM;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p=fract(p*vec3(.1031,.1130,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm2(vec2 p){ return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17; }
`;
export const SKY = /* glsl */`
uniform sampler2D uStars;
vec3 skyBase(vec3 d){
  float h=clamp(d.y,0.,1.); vec3 c=mix(uSkyB,uSkyA,pow(h,.55));
  float s=max(dot(d,uSun),0.); c+=uSunCol*(pow(s,6.)*.10+pow(s,60.)*.22)*(1.-uNight*.85);
  return c;
}
// ufuk silüetleri: 2B kesitte ve mürekkep diyarında kayan dağ katmanları
vec3 ridges(vec3 c, vec2 uv, float par){
  for(int i=0;i<4;i++){ float f=float(i); float sp=.004*(f+1.)*(f+1.); float x=uv.x*(2.6-f*.35)+uFocus.x*sp*par+f*13.7;
    float hgt=.30-f*.085+(fbm2(vec2(x*1.4,f*9.))-.5)*(.55-f*.06)+ (uRealm>.5&&uRealm<1.5? .06*vn(vec2(x*9.,f)) : .02*vn(vec2(x*14.,f)));
    hgt=floor(hgt*150.)/150.; float m=smoothstep(.004,-.004,uv.y-hgt);
    vec3 col= uRealm>.5&&uRealm<1.5 ? mix(uSkyB*.86,vec3(.055,.065,.095),.12+f*.17) : mix(uSkyB,mix(uSkyA*.35,uFogC*.42,.45),.18+f*.17);
    if(uRealm>.5&&uRealm<1.5) col=mix(col,uSkyB,.55*smoothstep(0.,.5,hgt-uv.y)); else col=mix(col,uSkyB,.35*smoothstep(0.,.6,hgt-uv.y));
    c=mix(c,col,m); }
  return c;
}
vec3 fogColor(vec3 d){ return mix(uFogC,skyBase(vec3(d.x,.04,d.z)),.55); }
`;
export const LIGHT = /* glsl */`
varying vec4 vSh;
float shadowAt(float ndl){
  if(uShadowOn<.5) return 1.; vec3 s=vSh.xyz; if(s.x<.01||s.x>.99||s.y<.01||s.y>.99||s.z>1.) return 1.;
  float e=1./2048.; float r=0.; float b=.00035+.0012*(1.-ndl);
  #ifdef HQ
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) r+=texture(uShadow,vec3(s.xy+vec2(x,y)*e*1.1,s.z-b)); r/=9.;
  #else
  r=(texture(uShadow,vec3(s.xy+vec2(-.5,-.5)*e,s.z-b))+texture(uShadow,vec3(s.xy+vec2(.5,.5)*e,s.z-b)))*.5;
  #endif
  vec2 q=abs(s.xy-.5)*2.; return mix(r,1.,smoothstep(.82,.98,max(q.x,q.y)));
}
vec3 pointLights(vec3 wp, vec3 N){ vec3 c=vec3(0.); for(int i=0;i<8;i++){ float R=uPL[i].w; if(R<=0.) break; vec3 L=uPL[i].xyz-wp; float d=length(L); if(d>R) continue; float a=1.-d/R; c+=uPLc[i]*a*a*(.45+.55*max(dot(N,L/max(d,.001)),0.)); } return c; }
vec3 lightAt(vec3 wp, vec3 N, float sky, float blk, float ao){
  float s=sky*sky*(.35+.65*sky), b=blk*blk*(.3+.7*blk); float ndl=max(dot(N,uSun),0.);
  vec3 amb=mix(uGround,uAmb,N.y*.5+.5)*s*mix(.45,1.,ao); 
  float sh=ndl>0.&&sky>.3?shadowAt(ndl):0.; vec3 sun=uSunCol*ndl*sh*smoothstep(.35,.95,sky);
  vec3 t=mix(vec3(1.5,.62,.22),vec3(1.7,1.25,.8),b)*b*1.5*mix(.6,1.,ao);
  return amb+sun+t+pointLights(wp,N)*mix(.6,1.,ao)+vec3(.018,.024,.034)*(.4+.6*ao);
}
// Oyuncu mağaradayken gün görmeyen yüzeylerin sisi gökyüzü renginde değil, karanlık olur.
float fogSky=0.;
vec3 applyFog(vec3 c, vec3 wp){
  vec3 v=wp-uFocus; float dh=length(v.xz); vec3 d=normalize(wp-uCamP);
  float f3=1.-exp(-pow(max(dh-uFogFar*.16,0.)/(uFogFar*.62),1.8)); f3*=uMode.z;
  float dz=max(uFocus.z-1.2-wp.z,0.); float f2=(1.-exp(-pow(dz/26.,1.15)))*.86*uMode.x;
  c=mix(c,fogColor(d)*(1.-.93*uCave*(1.-fogSky)),clamp(f3,0.,1.)); c=mix(c,mix(uSkyB,uSkyA,.18),f2); return c;
}
bool sliced(vec3 wp){
  if(wp.z>uClipZ+.002) return true;
  if(uCut>.01){ vec3 d=wp-(uFocus+vec3(0.,.4,0.)); float al=dot(d,uCutDir); vec3 pr=d-uCutDir*al; float r=length(pr)+h31(floor(wp*2.))*.5; if(al>1.1&&wp.y>uFocus.y+.15&&r<4.4*uCut) return true; }
  return false;
}
`;
export const SHADOW_V = /* glsl */`vSh=uShadowM*vec4(wp+NN*.055,1.);`;
