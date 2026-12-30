import * as THREE from 'three';
const FS = `varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const mk = (f, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FS, fragmentShader: f, depthTest: false, depthWrite: false });

/** HDR sahne -> bloom zinciri -> ton eşleme, renk derecelendirme, boyut yırtılması. */
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.mesh = new THREE.Mesh(tri, null); this.mesh.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.mesh);
    this.down = mk(`uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 v; vec3 s(vec2 o){ vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.15,2.6,l); } return c; } void main(){ vec3 c=s(vec2(0))*.25+(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125+(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2))+s(vec2(0,2)))*.0625; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.up = mk(`uniform sampler2D t; uniform sampler2D b; uniform vec2 px; varying vec2 v; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=texture2D(t,v+vec2(x,y)*px).rgb*w; } gl_FragColor=vec4(c/16.*.95+texture2D(b,v).rgb,1.); }`, { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
    this.u = { t: { value: null }, b: { value: null }, b2: { value: null }, time: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, bloom: { value: 0.55 }, expo: { value: 1.0 }, grade: { value: new THREE.Vector3(1, 1, 1) }, sat: { value: 1.07 }, vig: { value: 0.32 }, hurt: { value: 0 }, rift: { value: 0 }, riftC: { value: new THREE.Color(0x5cc8ff) }, sun: { value: new THREE.Vector3(0.5, 0.5, 0) }, fade: { value: 0 }, fadeC: { value: new THREE.Color(0) }, cold: { value: 0 }, water: { value: 0 }, paper: { value: 0 } };
    this.comp = mk(`uniform sampler2D t,b,b2; uniform float time,bloom,expo,sat,vig,hurt,rift,fade,cold,water,paper; uniform vec2 res; uniform vec3 grade,riftC,sun,fadeC; varying vec2 v;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      vec3 tm(vec3 x){ x*=.62; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 uv=v; vec2 q=uv-.5; float asp=res.x/res.y; float edge=0.; 
        if(water>.01){ uv+=vec2(sin(uv.y*22.+time*2.),cos(uv.x*18.+time*1.7))*.0022*water; }
        if(rift>.001){ float k=rift; float n=mix(900.,46.,k*k); vec2 g=vec2(n,n/asp); vec2 pu=(floor(uv*g)+.5)/g; float r=length(q*vec2(asp,1.)); float wave=fract(1.15-rift)*1.4; edge=smoothstep(.10,.0,abs(r-wave*1.05))*k; uv=mix(uv,pu,smoothstep(.15,.6,k)*.85); vec2 dir=normalize(q+1e-4); uv+=dir*edge*.035; uv.x+=(h(vec2(floor(uv.y*60.),floor(time*24.)))-.5)*.02*k*step(.72,h(vec2(floor(uv.y*24.),floor(time*18.)))); }
        vec3 c; float ca=.0009+rift*.011+hurt*.004; c.r=texture2D(t,uv+q*ca).r; c.g=texture2D(t,uv).g; c.b=texture2D(t,uv-q*ca).b;
        vec3 bl=texture2D(b,uv).rgb; c+=bl*bloom*.16;
        if(sun.z>.01){ vec2 d=(sun.xy-uv)/14.; vec2 p=uv; vec3 s=vec3(0.); float w=1.; for(int i=0;i<14;i++){ p+=d; s+=texture2D(b2,p).rgb*w*step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.); w*=.9; } c+=s*sun.z*.022; }
        c*=expo*grade; c=tm(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c=mix(c,c*c*(3.-2.*c),.22);
        c+=riftC*edge*.9; float vg=smoothstep(.45,1.05,length(q*vec2(1.05,1.15))*1.25); c*=1.-vg*vig; c=mix(c,vec3(.62,.05,.03)*(.4+l),hurt*vg*.9); c=mix(c,vec3(.75,.9,1.),cold*vg*(.35+.65*h(floor(v*vec2(120.,68.))))*.8); c=mix(c,c*vec3(.45,.8,.9)+vec3(0.,.04,.06),water*.7);
        if(paper>.01){ float g=h(floor(v*res*.5))*.05; c=mix(c,c*(1.02-g)*vec3(1.02,1.,.95),paper); }
        c=pow(max(c,0.),vec3(1./2.2)); c+=(h(v*res+time)-.5)/255.; c=mix(c,fadeC,fade); gl_FragColor=vec4(c,1.); }`, this.u);
    this.levels = [];
  }
  /** lite: parıltı zinciri dörtte bir çözünürlükten başlar (telefon) */
  resize(w, h, msaa, lite = false) {
    this.rt?.dispose(); this.levels.forEach((l) => l.dispose()); const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: msaa }); this.w = w; this.h = h; this.levels = []; let a = lite ? w >> 1 : w, b = lite ? h >> 1 : h; const N = lite ? 5 : 6;
    for (let i = 0; i < N; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.levels.push(new THREE.WebGLRenderTarget(a, b, o)); } this.ups = this.levels.slice(0, N - 1).map((l) => new THREE.WebGLRenderTarget(l.width, l.height, o));
    this.levels.push(...this.ups); this.n = N; this.u.res.value.set(w, h);
  }
  pass(m, rt) { this.mesh.material = m; this.r.setRenderTarget(rt); this.r.render(this.sc, this.cam); }
  bloom() {
    const d = this.down.uniforms; let src = this.rt;
    for (let i = 0; i < this.n; i++) { d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.first.value = i === 0 ? 1 : 0; this.pass(this.down, this.levels[i]); src = this.levels[i]; }
    let up = this.levels[this.n - 1]; for (let i = this.n - 2; i >= 0; i--) { const u = this.up.uniforms; u.t.value = up.texture; u.b.value = this.levels[i].texture; u.px.value.set(1 / up.width, 1 / up.height); this.pass(this.up, this.ups[i]); up = this.ups[i]; }
    this.u.b.value = up.texture; this.u.b2.value = this.ups[1].texture;
  }
  finish(target = null) { this.u.t.value = this.rt.texture; this.pass(this.comp, target); this.r.setRenderTarget(null); }
}
