import * as THREE from 'three';
import { G, depthMaterial, skyMaterial, particleMaterial } from './materials.js';
import { Post } from './post.js';
import { clamp, lerp, smooth, damp, dampAngle, angDiff, easeInOut, sstep, TAU, isTouch } from '../core/util.js';
import { BIOMES } from '../world/const.js';

const SCALE = [1, 0.85, 0.72, 0.6];
export const QUALITY = {
  low: { name: 'Performans (720p)', h: 720, msaa: 0, pbr: false, hq: false, shadow: 1024, radius: 5, bloom: true, relief: 10 },
  std: { name: 'Full HD (1080p)', h: 1080, msaa: 2, pbr: true, hq: false, shadow: 2048, radius: 7, bloom: true, relief: 8 },
  high: { name: 'Yüksek (1080p+)', h: 1080, msaa: 4, pbr: true, hq: true, shadow: 2048, radius: 9, bloom: true, relief: 6 },
  ultra: { name: 'Ultra 2K (1440p)', h: 1440, msaa: 4, pbr: true, hq: true, shadow: 2048, radius: 12, bloom: true, relief: 5 },
};

/** 2B, 2.5B ve 3B arasında kesintisiz "dolly zoom" yapan kamera. */
export class Rig {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(68, 1.7, 0.1, 2000); this.mode = 'd3'; this.w = { d2: 0, iso: 0, d3: 1 }; this.t = 1; this.dur = 1.35; this.from = null;
    this.yaw = 0; this.pitch = -0.12; this.isoYaw = Math.PI / 4; this.isoCur = Math.PI / 4; this.target = new THREE.Vector3(); this.first = false; this.wide = 0; this.wideT = 0; this.zoom = 1; this.shake = 0; this.fovKick = 0; this.fwd = new THREE.Vector3(0, 0, -1); this.dist = 5; this.cur = null; this.lift = 0; this.cine = null; this.block = null;
  }
  params(m) {
    const asp = this.cam.aspect, tall = asp < 1 ? 1 / Math.max(0.55, asp) * 0.8 : 1, w = this.wide;
    if (m === 'd2') return { fov: 9, vh: lerp(13.5, 23, w) * this.zoom * Math.max(1, tall * 0.9), yaw: 0, pitch: -0.045, ox: 0, oy: lerp(1.6, 4.5, w), sh: 0 };
    if (m === 'iso') return { fov: 7, vh: lerp(15.5, 29, w) * this.zoom * Math.max(1, tall * 0.9), yaw: this.isoCur, pitch: -0.6155, ox: 0, oy: lerp(0.8, 2, w), sh: 0 };
    const d = this.first ? 0.02 : lerp(4.6, 9.5, w) * (0.75 + this.zoom * 0.25); const fov = 66 + this.fovKick * 9 + (asp < 1 ? 14 : 0); return { fov, vh: 2 * d * Math.tan(fov * Math.PI / 360), yaw: this.yaw, pitch: this.pitch, ox: 0, oy: this.first ? 1.62 : lerp(1.75, 2.6, w), sh: this.first ? 0 : 0.62 };
  }
  to(mode, dur = 1.35) { if (mode === this.mode && this.t >= 1) return false; this.from = { ...(this.cur || this.params(this.mode)) }; this.fromW = { ...this.w }; this.mode = mode; this.t = 0; this.dur = dur; return true; }
  update(dt, focus) {
    this.isoCur = dampAngle(this.isoCur, this.isoYaw, 9, dt); this.wide = damp(this.wide, this.wideT, 1.6, dt); this.shake = Math.max(0, this.shake - dt * 1.7); this.fovKick = damp(this.fovKick, 0, 5, dt);
    if (!Number.isFinite(this.target.x + this.target.y + this.target.z + this.yaw + this.pitch + this.wide + this.zoom)) { this.target.copy(focus); this.yaw = Number.isFinite(this.yaw) ? this.yaw : 0; this.pitch = Number.isFinite(this.pitch) ? this.pitch : -0.12; this.wide = this.wideT; this.zoom = 1; this.t = 1; }
    let p = this.params(this.mode);
    if (this.t < 1) { this.t = Math.min(1, this.t + dt / this.dur); const e = easeInOut(this.t), f = this.from; p = { fov: Math.exp(lerp(Math.log(f.fov), Math.log(p.fov), e)), vh: Math.exp(lerp(Math.log(Math.max(0.1, f.vh)), Math.log(Math.max(0.1, p.vh)), e)), yaw: f.yaw + angDiff(f.yaw, p.yaw) * e, pitch: lerp(f.pitch, p.pitch, e) - Math.sin(this.t * Math.PI) * 0.12, ox: 0, oy: lerp(f.oy, p.oy, e), sh: lerp(f.sh, p.sh, e) }; for (const k in this.w) this.w[k] = lerp(this.fromW[k], k === this.mode ? 1 : 0, sstep(0.25, 0.9, this.t)); }
    else for (const k in this.w) this.w[k] = k === this.mode ? 1 : 0;
    this.cur = p; const c = this.cam; const cp = Math.cos(p.pitch); this.fwd.set(-Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp);
    const k = this.mode === 'd3' && this.t >= 1 ? 26 : 9; this.target.x = damp(this.target.x, focus.x, k, dt); this.target.z = damp(this.target.z, focus.z, k, dt); this.target.y = damp(this.target.y, focus.y, this.mode === 'd3' ? 18 : 7, dt); if (this.target.distanceToSquared(focus) > 400) this.target.copy(focus);
    let dist = p.vh / 2 / Math.tan(p.fov * Math.PI / 360); const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    const tx = this.target.x + rx * p.sh, ty = this.target.y + p.oy, tz = this.target.z + rz * p.sh;
    if (this.block && this.w.d3 > 0.6 && !this.first) dist = Math.min(dist, this.block(tx, ty, tz, -this.fwd.x, -this.fwd.y, -this.fwd.z, dist)); this.dist = dist;
    c.position.set(tx - this.fwd.x * dist, ty - this.fwd.y * dist, tz - this.fwd.z * dist);
    const look = new THREE.Vector3(tx + this.fwd.x * 10, ty + this.fwd.y * 10, tz + this.fwd.z * 10);
    if (this.cine) { const q = smooth(this.cine.k); c.position.lerp(this.cine.pos, q); look.lerp(this.cine.look, q); p = { ...p, fov: lerp(p.fov, this.cine.fov ?? 50, q) }; dist = lerp(dist, 14, q); }
    if (this.shake > 0) { const s = this.shake * this.shake * p.vh * 0.028, t = performance.now() / 1000; c.position.x += Math.sin(t * 47) * s; c.position.y += Math.sin(t * 61 + 1) * s; c.position.z += Math.sin(t * 53 + 2) * s * 0.5; }
    c.up.set(0, 1, 0); c.lookAt(look); c.fov = p.fov; c.near = dist > 30 ? dist - 28 - p.vh * 1.4 : 0.06; if (c.near < 0.06) c.near = 0.06; c.far = dist + (this.w.d3 > 0.02 ? 1500 : 260); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
}

export class Particles {
  constructor(scene, cap = 2600) {
    this.cap = cap; this.n = 0; this.d = new Float32Array(cap * 8); // vx vy vz grav life max size e
    const b = new THREE.BoxGeometry(1, 1, 1); const g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('normal', b.attributes.normal);
    this.p = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); this.c = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iPos', this.p); g.setAttribute('iCol', this.c); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, particleMaterial()); this.mesh.frustumCulled = false; scene.add(this.mesh); this.tmp = new THREE.Color(); this.solid = null;
  }
  add(x, y, z, o = {}) {
    let i = this.n; if (i >= this.cap) i = (Math.random() * this.cap) | 0; else this.n++; const s = o.spread ?? 1, d = this.d, k = i * 8, q = i * 4; const v = o.v || [0, 0, 0];
    d[k] = v[0] + (Math.random() - 0.5) * s * 2; d[k + 1] = v[1] + (Math.random() - 0.5) * s * 2 + (o.up || 0); d[k + 2] = v[2] + (Math.random() - 0.5) * s * 2; d[k + 3] = o.g ?? 12; d[k + 4] = d[k + 5] = (o.life ?? 0.7) * (0.6 + Math.random() * 0.8); d[k + 6] = (o.size ?? 0.1) * (0.6 + Math.random() * 0.8); d[k + 7] = o.drag ?? 1;
    const r = o.r ?? 0; this.p.array[q] = x + (Math.random() - 0.5) * r * 2; this.p.array[q + 1] = y + (Math.random() - 0.5) * r * 2; this.p.array[q + 2] = z + (Math.random() - 0.5) * r * 2; this.p.array[q + 3] = d[k + 6]; this.tmp.set(o.color ?? 0xffffff); const m = 0.8 + Math.random() * 0.35; this.c.array[q] = this.tmp.r * m; this.c.array[q + 1] = this.tmp.g * m; this.c.array[q + 2] = this.tmp.b * m; this.c.array[q + 3] = o.e ?? 0;
  }
  burst(x, y, z, n, o) { for (let i = 0; i < n; i++) this.add(x, y, z, o); }
  ring(x, y, z, n, rad, sp, o = {}) { for (let i = 0; i < n; i++) { const a = i / n * TAU; this.add(x + Math.cos(a) * rad, y, z + Math.sin(a) * rad, { ...o, v: [Math.cos(a) * sp, o.vy || 0, Math.sin(a) * sp], spread: 0.3 }); } }
  update(dt) {
    const d = this.d, p = this.p.array, c = this.c.array;
    for (let i = 0; i < this.n; i++) { const k = i * 8, q = i * 4; d[k + 4] -= dt; if (d[k + 4] <= 0) { this.n--; const j = this.n; if (i !== j) { for (let a = 0; a < 8; a++) d[k + a] = d[j * 8 + a]; for (let a = 0; a < 4; a++) { p[q + a] = p[j * 4 + a]; c[q + a] = c[j * 4 + a]; } i--; } continue; }
      d[k + 1] -= d[k + 3] * dt; const f = Math.exp(-d[k + 7] * dt); d[k] *= f; d[k + 2] *= f; const ny = p[q + 1] + d[k + 1] * dt; if (this.solid && d[k + 3] > 0 && d[k + 1] < 0 && this.solid(p[q], ny, p[q + 2])) { d[k + 1] *= -0.3; d[k] *= 0.6; d[k + 2] *= 0.6; } else p[q + 1] = ny; p[q] += d[k] * dt; p[q + 2] += d[k + 2] * dt; p[q + 3] = d[k + 6] * Math.min(1, d[k + 4] / d[k + 5] * 2.2); }
    this.mesh.geometry.instanceCount = this.n; this.p.needsUpdate = this.c.needsUpdate = true; this.p.clearUpdateRanges(); this.p.addUpdateRange(0, this.n * 4); this.c.clearUpdateRanges(); this.c.addUpdateRange(0, this.n * 4);
  }
}

export class Engine {
  constructor(canvas, q = 'std') {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); this.r.autoClear = false; this.r.info.autoReset = false; this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.toneMapping = THREE.NoToneMapping; this.r.setPixelRatio(1);
    this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false; /* render() kare başına bir kez günceller */ this.rig = new Rig(); this.post = new Post(this.r);
    this.sky = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), skyMaterial()); this.sky.frustumCulled = false; this.skyS = new THREE.Scene(); this.skyS.add(this.sky);
    this.shCam = new THREE.OrthographicCamera(-46, 46, 46, -46, 1, 220); this.shCam.layers.set(1); this.parts = new Particles(this.scene); this.time = 0; this.day = 0.36; this.biome = BIOMES[0]; this.mix = { a: new THREE.Color(), b: new THREE.Color(), f: new THREE.Color(), g: new THREE.Vector3(1, 1, 1) }; this.lights = []; this.fx = { rift: 0, hurt: 0, fade: 0, fadeT: 0, cold: 0, water: 0 }; this.storm = 0; this.stormC = new THREE.Color(0x1a0f16); this.tint = null; this.setQuality(q); this.quarter = 0; this.touchy = isTouch;
  }
  setQuality(q) {
    this.step = 0; this.pc = null; this.qname = q; this.q = QUALITY[q] || QUALITY.std; this._shadow(); this.resize();
  }
  /** Gölge haritası. Gölge kapalıyken de küçük ve temizlenmiş bir harita bağlı kalır: gölgelendirici onu her karede okur, hiç çizilmemiş doku bütün dünyayı beyaz bırakır. */
  _shadow() {
    const r = this.r, s = this.shOff ? 16 : this.q.shadow; if (this.shRT?.width === s) return; const old = this.shRT; const d = new THREE.DepthTexture(s, s, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.shRT = new THREE.WebGLRenderTarget(s, s, { depthTexture: d, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); G.uShadow.value = d; const t = r.getRenderTarget(); r.setRenderTarget(this.shRT); r.clear(); r.setRenderTarget(t); old?.dispose(); this.shN = 0;
  }
  /** Ekran kartının adı: zayıf telefonlarda gölge kapalı başlar */
  get gpu() { try { const g = this.r.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''); } catch { return ''; } }
  /** Ayarlar'daki seçimler: görüş mesafesi (parça, boşsa kendiliğinden) ve gölge. */
  configure(cfg) { this.viewSet = cfg.view || 0; this.shOff = cfg.shadow === false; this.shAuto = !cfg.shSet; this._shadow(); this.shN = 0; }
  get view() { return this.viewSet ? clamp(this.viewSet, 3, 12) : Math.max(4, (isTouch ? Math.min(6, this.q.radius) : this.q.radius) - (this.ease || 0)); }
  resize(w = innerWidth, h = innerHeight) {
    w = Math.max(1, w); h = Math.max(1, h); this.cw = w; this.ch = h; const dpr = Math.min(window.devicePixelRatio || 1, 3); const nh = Math.min(this.q.h * (w < h ? 1.5 : 1), Math.max(h * dpr, this.q.h * 0.999 >= 1080 && !matchMedia('(pointer: coarse)').matches ? 1080 : h * dpr)); const cap = isTouch ? Math.min(1, Math.sqrt(this.q.h * this.q.h * 16 / 9 / (nh * nh * w / h))) : 1; /* uzun telefon ekranı Full HD piksel sayısını aşmasın */ const k = nh / h * cap * SCALE[this.step || 0]; const W = Math.round(w * k), Hh = Math.round(h * k);
    this.r.setSize(W, Hh, false); this.post.resize(W, Hh, this.q.msaa, isTouch); this.rig.cam.aspect = w / h; this.W = W; this.H = Hh;
  }
  /** Akıllı çözünürlük: kare hızı düşerse iç çözünürlüğü kademeli indirir, rahatlayınca geri çıkar. İndirmek işe yaramazsa darboğaz işlemcidir: eski çözünürlüğe döner, görüş mesafesini bir parça kısar. */
  pace(dt) {
    const p = (this.pc ||= { t: 0, n: 0, prev: 0, skip: 2, wait: 0, ok: 0, need: 8 }); if (!this.smart) { if (this.step) { this.step = 0; this.resize(); } return; } if (dt > 0.25) { p.t = p.n = 0; p.skip = Math.max(p.skip, 1); return; }
    p.t += dt; if (++p.n < 12 || p.t < 1.6) return; const a = p.t / p.n; p.t = p.n = 0; if (p.skip > 0) { p.skip--; return; } p.wait--; const go = (d) => { this.step += d; p.skip = 1; p.ok = 0; this.resize(); };
    if (p.prev) { const r = a / p.prev; p.prev = 0; if (r > 0.93) { p.wait = 40; this.ease = Math.min(2, (this.ease || 0) + 1); go(-1); return; } }
    if (a > 1 / 44 && this.shAuto && !this.shOff && (this.touchy || (this.step || 0) >= SCALE.length - 1)) { this.shOff = true; this._shadow(); this.onShadow?.(); p.skip = 1; p.ok = 0; return; } /* gölge en pahalı iş: seçimi oyuncu yapmadıysa önce o kapanır */
    if (a > 1 / 44 && p.wait <= 0 && (this.step || 0) < SCALE.length - 1) { p.prev = a; this.step ||= 0; go(1); } else if (a < 1 / 55 && this.step) { if (++p.ok >= p.need) { p.need = Math.min(64, p.need * 2); go(-1); } } else p.ok = 0;
  }
  light(x, y, z, r, color, k = 1) { this.lights.push({ x, y, z, r, c: color, k }); }
  _env(dt) {
    const b = this.biome, m = this.mix; const k = 1 - Math.exp(-dt * 0.9); const tmp = new THREE.Color(); m.a.lerp(tmp.setHex(b.sky[0]), k); m.b.lerp(tmp.setHex(b.sky[1]), k); m.f.lerp(tmp.setHex(b.fog), k); m.g.lerp(new THREE.Vector3(...b.grade), k);
    const realm = G.uRealm.value; const t = realm === 1 ? 0.42 : realm === 2 ? 0.4 : this.day; const a = (t - 0.25) * TAU; const el = Math.sin(a); const night = sstep(0.08, -0.14, el) ; const low = 1 - sstep(0.02, 0.42, Math.abs(el));
    const s = G.uSun.value; const dirS = night > 0.5 ? -1 : 1; s.set(Math.cos(a) * dirS * 0.8, Math.max(0.16, Math.abs(el)), 0.42 + (this.rig.w.d2) * 0.5).normalize(); if (this.rig.w.d2 > 0.5) s.x = clamp(s.x, -0.55, 0.55), s.normalize();
    const dayC = new THREE.Color(2.05, 1.78, 1.38), dusk = new THREE.Color(2.4, 1.05, 0.42), moon = new THREE.Color(0.20, 0.30, 0.48); const sc = G.uSunCol.value.copy(dayC).lerp(dusk, low).lerp(moon, night); const hz = sstep(0, 0.12, Math.abs(el)); sc.multiplyScalar(hz);
    G.uAmb.value.setRGB(0.46, 0.58, 0.76).lerp(tmp.setRGB(0.5, 0.44, 0.52), low * 0.6).lerp(tmp.setRGB(0.085, 0.12, 0.20), night); G.uGround.value.setRGB(0.30, 0.27, 0.23).multiplyScalar(lerp(1, 0.22, night)); if (realm === 1) { sc.setRGB(1.55, 1.38, 1.1); G.uAmb.value.setRGB(0.56, 0.52, 0.45); G.uGround.value.setRGB(0.34, 0.31, 0.27); }
    const A = G.uSkyA.value.copy(m.a), B = G.uSkyB.value.copy(m.b), F = G.uFogC.value.copy(m.f); const nA = tmp.setRGB(0.008, 0.02, 0.045).clone(), nB = new THREE.Color(0.03, 0.075, 0.12); A.lerp(new THREE.Color(0.16, 0.17, 0.32), low * 0.55 * (realm ? 0 : 1)).lerp(nA, night * 0.96); B.lerp(new THREE.Color(1.25, 0.5, 0.2), low * 0.75 * (realm ? 0 : 1) * (1 - night)).lerp(nB, night * 0.95); F.lerp(new THREE.Color(0.95, 0.45, 0.25), low * 0.5 * (realm ? 0 : 1) * (1 - night)).lerp(nB, night * 0.95);
    if (this.storm > 0.001) { const q = this.storm; A.lerp(tmp.copy(this.stormC).multiplyScalar(0.5), q * 0.92); B.lerp(tmp.copy(this.stormC).multiplyScalar(1.5), q * 0.85); F.lerp(tmp.copy(this.stormC).multiplyScalar(1.1), q * 0.85); sc.multiplyScalar(1 - q * 0.55); G.uAmb.value.lerp(tmp.copy(this.stormC).addScalar(0.13), q * 0.6); }
    G.uNight.value = night * (realm ? 0 : 1); this.night = night * (realm ? 0 : 1); this.post.u.grade.value.copy(m.g); this.post.u.paper.value = damp(this.post.u.paper.value, realm === 1 ? 1 : 0, 2, dt);
  }
  snapEnv() { const b = this.biome; this.mix.a.setHex(b.sky[0]); this.mix.b.setHex(b.sky[1]); this.mix.f.setHex(b.fog); this.mix.g.set(...b.grade); }
  render(dt, focus) {
    this.time += dt; const r = this.r, rig = this.rig, cam = rig.cam; G.uTime.value = this.time; rig.update(dt, focus); this._env(dt); G.uFocus.value.copy(rig.target); G.uFocus.value.y += 1; G.uCamP.value.copy(cam.position); G.uMode.value.set(rig.w.d2, rig.w.iso, rig.w.d3); G.uCutDir.value.copy(rig.fwd).negate();
    // en yakın 8 ışık
    const L = this.lights.sort((a, b) => ((a.x - focus.x) ** 2 + (a.z - focus.z) ** 2) / a.k - ((b.x - focus.x) ** 2 + (b.z - focus.z) ** 2) / b.k); const c = new THREE.Color(); for (let i = 0; i < 8; i++) { const l = L[i]; if (l) { G.uPL.value[i].set(l.x, l.y, l.z, l.r); c.set(l.c); G.uPLc.value[i].set(c.r * l.k, c.g * l.k, c.b * l.k); } else G.uPL.value[i].w = 0; } this.lights = [];
    r.info.reset(); this.scene.updateMatrixWorld();
    // gölge
    const shOn = this.q.shadow && !this.shOff; G.uShadowOn.value = shOn ? 1 : 0; // telefonda gölge iki karede bir yenilenir, harita aynı matrisle okunur
    if (shOn && (this.shN = (this.shN || 0) + 1) % (isTouch && rig.t >= 1 ? 2 : 1) === (isTouch && rig.t >= 1 ? 1 : 0)) { const S = (isTouch ? 38 : 46) + rig.wide * 14, s = G.uSun.value, sh = this.shCam; const f = rig.target; sh.left = -S; sh.right = S; sh.top = S; sh.bottom = -S; sh.position.set(f.x + s.x * 110, f.y + s.y * 110, f.z + s.z * 110); sh.up.set(0, 1, 0.001); sh.lookAt(f.x, f.y, f.z); sh.updateMatrixWorld(); const tx = 2 * S / this.q.shadow; const inv = sh.matrixWorldInverse.copy(sh.matrixWorld).invert(); const o = new THREE.Vector3(0, 0, 0).applyMatrix4(inv); const dx = (Math.round(o.x / tx) * tx - o.x), dy = (Math.round(o.y / tx) * tx - o.y); sh.left -= dx; sh.right -= dx; sh.top -= dy; sh.bottom -= dy; sh.updateProjectionMatrix();
      G.uShadowM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(sh.projectionMatrix).multiply(inv); r.setRenderTarget(this.shRT); r.clear(); this.scene.overrideMaterial = depthMaterial; r.render(this.scene, sh); this.scene.overrideMaterial = null; }
    // sahne
    r.setRenderTarget(this.post.rt); r.clear(); const su = this.sky.material.uniforms; su.uInv.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert(); su.uAsp.value = cam.aspect; r.render(this.skyS, cam); r.render(this.scene, cam);
    this.post.bloom(); const u = this.post.u, fx = this.fx; u.time.value = this.time; u.rift.value = fx.rift; fx.rift = Math.max(0, fx.rift - dt / 1.25); fx.hurt = damp(fx.hurt, 0, 3.5, dt); u.hurt.value = Math.max(fx.hurt, fx.low || 0); fx.fade = damp(fx.fade, fx.fadeT, 7, dt); u.fade.value = fx.fade; u.cold.value = damp(u.cold.value, fx.cold, 1.5, dt); u.water.value = damp(u.water.value, fx.water, 8, dt);
    const sp = G.uSun.value.clone().multiplyScalar(500).add(cam.position).project(cam); const vis = sp.z < 1 && Math.abs(sp.x) < 1.25 && Math.abs(sp.y) < 1.25 && this.q.hq ? (1 - this.night * 0.8) * rig.w.d3 : 0; u.sun.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5, vis * (1 - this.storm));
    this.post.finish(null);
  }
  /** Başka bir sahneyi (menü, harita, karakter) aynı boru hattıyla çizer. */
  renderScene(scene, cam, dt, { shadowFocus, shadowSize = 30, sky = true } = {}) { this.shN = 0;
    this.time += dt; const r = this.r; G.uTime.value = this.time; G.uCamP.value.copy(cam.position); r.info.reset(); scene.updateMatrixWorld(); cam.updateMatrixWorld();
    if (shadowFocus && !this.shOff) { G.uShadowOn.value = 1; const s = G.uSun.value, sh = this.shCam, f = shadowFocus, S = shadowSize; sh.left = sh.bottom = -S; sh.right = sh.top = S; sh.position.set(f.x + s.x * 110, f.y + s.y * 110, f.z + s.z * 110); sh.up.set(0, 1, 0.001); sh.lookAt(f.x, f.y, f.z); sh.updateMatrixWorld(); sh.updateProjectionMatrix(); const inv = sh.matrixWorldInverse.copy(sh.matrixWorld).invert(); G.uShadowM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(sh.projectionMatrix).multiply(inv); r.setRenderTarget(this.shRT); r.clear(); scene.overrideMaterial = depthMaterial; r.render(scene, sh); scene.overrideMaterial = null; } else G.uShadowOn.value = 0;
    r.setRenderTarget(this.post.rt); r.clear(); const su = this.sky.material.uniforms; su.uInv.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert(); su.uAsp.value = cam.aspect; if (sky) r.render(this.skyS, cam); r.render(scene, cam); this.post.bloom(); const u = this.post.u; u.time.value = this.time; u.sun.value.z = 0; u.hurt.value = u.cold.value = u.water.value = 0; u.rift.value = this.fx.rift; this.fx.rift = Math.max(0, this.fx.rift - dt / 1.25); this.fx.fade = damp(this.fx.fade, this.fx.fadeT, 7, dt); u.fade.value = this.fx.fade; this.post.finish(null);
  }
}
