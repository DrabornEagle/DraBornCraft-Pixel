// Voksel logo: harfler tek tek küplerden kurulur ve dünyanın kamerasıyla birlikte 2B, 2.5B ve 3B arasında döner.
import * as THREE from 'three';
import { clamp, damp, hash2, hash3, lerp } from '../core/util.js';
const F = {
  D: ['111110.', '1111111', '11...11', '11...11', '11...11', '11...11', '11...11', '1111111', '111110.'], R: ['111110.', '1111111', '11...11', '11...11', '111111.', '11111..', '11.111.', '11..111', '11...11'], A: ['..111..', '.11111.', '111.111', '11...11', '11...11', '1111111', '1111111', '11...11', '11...11'],
  B: ['111110.', '1111111', '11...11', '111111.', '111111.', '11...11', '11...11', '1111111', '111110.'], O: ['.11111.', '1111111', '11...11', '11...11', '11...11', '11...11', '11...11', '1111111', '.11111.'], N: ['11...11', '111..11', '1111.11', '1111111', '11.1111', '11..111', '11...11', '11...11', '11...11'],
  C: ['.11111.', '1111111', '11...11', '11.....', '11.....', '11.....', '11...11', '1111111', '.11111.'], F: ['1111111', '1111111', '11.....', '11.....', '111111.', '111111.', '11.....', '11.....', '11.....'], T: ['1111111', '1111111', '..111..', '..111..', '..111..', '..111..', '..111..', '..111..', '..111..'],
};
const S = { P: ['1111.', '11.11', '1111.', '11...', '11...'], I: ['1111', '.11.', '.11.', '.11.', '1111'], X: ['11.11', '.111.', '..1..', '.111.', '11.11'], E: ['1111', '11..', '111.', '11..', '1111'], L: ['11..', '11..', '11..', '11..', '1111'] };
const RAMP = { a: [0xfff6cf, 0xffe58a, 0xffd35c, 0xffc04a, 0xffab3e, 0xff9232, 0xf17a28, 0xd9601f, 0xb94a1a], b: [0xeafff0, 0xc4f8c6, 0x98f0b0, 0x6fe6a4, 0x52d79a, 0x3cc192, 0x2ca888, 0x1f8c7c, 0x166f6c], c: [0xf2fdff, 0xbfeeff, 0x8adfff, 0x5cc8ff, 0x3aa5e6] };
const LINE = 0x0b2229, LINE2 = 0x123640;
function build() {
  const cell = new Map(); const put = (x, y, z, c, r) => cell.set(x + ',' + y + ',' + z, [x, y, z, c, r]);
  const W = 55; const row = (txt, font, top, x0, ramp, gap, line) => { let x = x0; const n = font[txt[0]].length; for (const ch of txt) { const g = font[ch], w = g[0].length; for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) if (g[j][i] === '1') { const X = x + i, Y = top - j; const c = ramp[Math.min(ramp.length - 1, j)]; const k = 0.95 + hash2(X, Y, 3) * 0.1; for (let z = 0; z < 3; z++) put(X, Y, z, mul(z === 2 ? c : ramp[Math.min(ramp.length - 1, j + 3)], k), line); } x += w + gap; } return x - gap; };
  row('DRABORN', F, 28, 0, RAMP.a, 1, 0); row('CRAFT', F, 17, 8, RAMP.b, 1, 1); row('PIXEL', S, 6, 14, RAMP.c, 1, 2);
  // yosun ve sarkan yapraklar: harflerin üst kenarında yaşam
  for (const [k, v] of [...cell]) { const [x, y, z, , line] = v; if (line > 1 || cell.has(`${x},${y + 1},${z}`)) continue; const h = hash2(x, line * 7 + 1, 11); if (hash2(x >> 2, line, 5) < 0.42) { const g = [0x7ddb86, 0x59b765, 0x3f9a58][(hash3(x, y, z, 2) * 3) | 0]; if (z === 2 && h < 0.3) { put(x, y, 3, g, line); if (h < 0.1) put(x, y - 1, 3, mul(g, 0.82), line); } if (h > 0.12) put(x, y + 1, z, mul(g, 1.08), line); } void k; }
  // arka levha: harflerin çevresini saran koyu kontur
  const back = new Map(); for (const [x, y, z, , line] of cell.values()) if (z < 3) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) back.set(`${x + dx},${y + dy}`, line); for (const [k, line] of back) { const [x, y] = k.split(',').map(Number); for (const z of [-1, -2]) if (!cell.has(`${x},${y},${z}`)) put(x, y, z, z === -1 ? LINE : LINE2, line); }
  // yanlardaki üç boyut taşı
  const cube = (cx, cy, r, top, l, d) => { for (let z = -r; z <= r; z++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) === r) put(cx + x, cy + y, z + 1, y === r ? top : z === r ? l : d, 3); };
  cube(2, 13, 2, 0xffe58a, 0xffb648, 0xc4702a); cube(W - 3, 13, 2, 0xbfeeff, 0x5cc8ff, 0x2a78b4); return [...cell.values()].map((v) => ({ x: v[0] - W / 2 + 0.5, y: v[1] - 14.5, z: v[2], c: v[3], r: v[4] }));
}
const mul = (c, k) => { const f = (v) => clamp(Math.round(v * k), 0, 255); return (f(c >> 16) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255); };
export class Logo {
  constructor(engine) {
    this.e = engine; const L = build(); const b = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry(); g.index = b.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, b.attributes[k]); const P = new Float32Array(L.length * 4), C = new Uint8Array(L.length * 4);
    L.forEach((v, i) => { P.set([v.x, v.y, v.z, hash3(v.x * 2, v.y, v.z, 9)], i * 4); C.set([v.c >> 16, (v.c >> 8) & 255, v.c & 255, v.r * 60], i * 4); }); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 4, true)); g.instanceCount = L.length;
    this.u = { t: { value: 0 }, as: { value: 0 }, flat2: { value: 1 }, gl: { value: -80 }, pop: { value: 0 } };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: `attribute vec4 iP,iC; uniform float t,as,pop; varying vec3 vC,vN; varying vec2 vU,vP; varying float vE;
      vec3 h3(float n){ return fract(sin(vec3(n*91.7,n*47.3+1.,n*13.1+2.))*vec3(4375.5,2217.3,9812.1))-.5; }
      void main(){ float line=floor(iC.a*255./60.+.5); float d=iP.w*.45+(iP.x+30.)/60.*.5+line*.16; float k=clamp(as*2.5-d,0.,1.); float q=1.-pow(1.-k,3.); vec3 r=h3(iP.w+iP.x*.013+iP.y*.07); vec3 p=iP.xyz+r*vec3(90.,60.,70.)*(1.-q)+vec3(0.,(1.-q)*-18.,0.);
        float a=(1.-q)*7.*(r.x+.3); mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a)); vec3 v=position*mix(.2,1.,q); v.xy=m*v.xy; vec3 n=normal; n.xy=m*n.xy; if(line>2.5){ float s=sign(iP.x); vec3 c=vec3(s*(iP.x>0.?24.5:-25.)*s,-1.5,1.); c.x=iP.x>0.?25.:-25.; float w=t*.9*s; mat2 y=mat2(cos(w),sin(w),-sin(w),cos(w)); p-=c; p.xz=y*p.xz; v.xz=y*v.xz; n.xz=y*n.xz; p+=c; p.y+=sin(t*1.7+s)*.5; } else p.y+=sin(t*1.3+iP.x*.09)*.16; p.z+=pop*2.*sin(iP.x*.4+t*8.);
        vC=iC.rgb; vN=n; vU=uv; vP=iP.xy; vE=step(2.5,line); gl_Position=k<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p+v,1.); }`,
      fragmentShader: `uniform float flat2,gl; varying vec3 vC,vN; varying vec2 vU,vP; varying float vE; void main(){ vec3 n=normalize(vN); float l=n.y>.5?1.16:n.z>.5?1.:n.y<-.5?.5:n.x<0.?.82:.66; if(vE>.5) l=.72+.4*max(0.,dot(n,normalize(vec3(-.4,.8,.6)))); l=mix(l,n.z>.5?1.:l,flat2); vec2 e=step(vec2(.88),vU); vec2 b=step(vU,vec2(.12)); float s=l+(max(e.y,b.x)-max(b.y,e.x))*.045; vec3 c=vC*s; float g=1.-smoothstep(0.,3.4,abs(vP.x+vP.y*.55-gl)); c+=g*vec3(.55,.5,.38)*step(.5,n.z); gl_FragColor=vec4(c,1.); }` });
    this.scene = new THREE.Scene(); const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; this.scene.add(m); this.cam = new THREE.PerspectiveCamera(30, 2, 1, 4000); this.rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4 });
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { m: { value: this.rt.texture }, o: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D m; uniform float o; varying vec2 v; void main(){ gl_FragColor=texture2D(m,v)*o; }' })); this.q.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.q); this.rect = null; this.asm = 0; this.sway = 0; this.op = 1; this.opT = 1;
  }
  /** Logonun ekranda duracağı kutu (DOM öğesi). Kutu değişince logo oraya süzülür. */
  render(dt, box, w, ptr) {
    const e = this.e, r = e.r; this.op = damp(this.op, this.opT, 9, dt); if (!box || this.op < 0.01) return; const R = box.getBoundingClientRect(); if (R.width < 8) return; const T = [R.left, R.top, R.width, R.height]; if (!this.rect) this.rect = T; else for (let i = 0; i < 4; i++) this.rect[i] = damp(this.rect[i], T[i], 6, dt); const u = this.u;
    this.asm = Math.min(1, this.asm + dt / 1.9); u.as.value = this.asm; u.t.value += dt; u.flat2.value = w.d2; u.pop.value = damp(u.pop.value, 0, 5, dt); u.gl.value += dt * 46; if (u.gl.value > 190) u.gl.value = -60;
    const [x, y, W, H] = this.rect; const k = e.W / e.cw; const pw = Math.max(4, Math.round(W * k)), ph = Math.max(4, Math.round(H * k)); if (this.rt.width !== pw || this.rt.height !== ph) this.rt.setSize(pw, ph);
    const t = u.t.value; const yaw = w.iso * 0.52 + w.d3 * (Math.sin(t * 0.55) * 0.3 + (ptr?.x || 0) * 0.22), pitch = w.iso * 0.4 + w.d3 * (0.1 + Math.sin(t * 0.4) * 0.07 - (ptr?.y || 0) * 0.12), fov = 5 * w.d2 + 7 * w.iso + 22 * w.d3; const asp = W / H; const need = Math.max(33 + pitch * 14, 61 / asp); const d = need / 2 / Math.tan(fov * Math.PI / 360); const c = this.cam; c.fov = fov; c.aspect = asp; c.near = Math.max(0.5, d - 90); c.far = d + 200; const cp = Math.cos(pitch); c.position.set(Math.sin(yaw) * cp * d, Math.sin(pitch) * d, Math.cos(yaw) * cp * d); c.lookAt(0, 0, 0); c.updateProjectionMatrix();
    const old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.render(this.scene, c); r.setRenderTarget(old); r.setViewport(Math.round(x * k), Math.round((e.ch - y - H) * k), pw, ph); this.q.material.uniforms.o.value = this.op; r.render(this.qs, c); r.setViewport(0, 0, e.W, e.H);
  }
  burst() { this.u.pop.value = 1; this.u.gl.value = -60; } replay() { this.asm = 0; }
  dispose() { this.rt.dispose(); this.mat.dispose(); }
}
void lerp;
