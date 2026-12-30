// Yol gösterici: sıradaki hedefi bulur, rotayı yere çizer, hedefin üstüne ışık diker, görev kartını besler.
import * as THREE from 'three';
import { ITEMS, QUESTS, HEARTS, KADIM, STATION_NAME } from './items.js';
import { BLOCKS, B } from '../world/blocks.js';
import { BIOMES, CS, MODE_NAME, REALM } from '../world/const.js';
import { MOBS } from '../entity/mobs.js';
import { BOSSES } from '../boss/index.js';
import { SRC, step, bestPick, Route } from './rota.js';
import { clamp, damp, angDiff } from '../core/util.js';
import { audio } from '../audio/audio.js';

const N = 26, GOLD = 0xffd35c; const isWater = (id) => id === B.WATER, isLava = (id) => id === B.LAVA;
// aranacak bloklar (her parça bir kez taranır)
const WANT = new Uint8Array(256); for (const k in SRC) for (const b of SRC[k].b || []) if (B[b]) WANT[B[b]] = 1; for (const b of BLOCKS) if (b && ['workbench', 'furnace', 'anvil'].includes(b.use)) WANT[b.id] = 1;
const REALM_NAME = { 0: 'Kırık Taç', 1: 'Mürekkep Diyarı', 2: 'Eğik Adalar' };

export class Guide {
  constructor(g) {
    this.g = g; this.goal = null; this.card = null; this.t = 0; this.tp = 0; this.path = []; this.rt = null; this.way = null; this.time = 0; this.a = 0;
    const s = new THREE.PlaneGeometry(1, 1); this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { c: { value: new THREE.Color(GOLD) }, time: { value: 0 }, a: { value: 0 }, gh: { value: 0 } }, vertexShader: 'attribute vec3 k; uniform float gh; varying vec2 v,q; void main(){ v=uv; q=vec2(k.x,mix(k.y,k.z,gh)); vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.); q.y*=smoothstep(2.2,4.6,-m.z); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform float time,a; uniform vec3 c; varying vec2 v,q; void main(){ vec2 p=floor(v*12.)-5.5; float y=p.y+abs(p.x)*.92; float d=abs(y-1.2); if(d>3.4||abs(p.x)>5.) discard; float w=1.05+1.5*pow(.5+.5*sin(q.x*.85-time*6.),3.); bool i=d<2.1&&abs(p.x)<4.6; vec3 r=i?c*w:vec3(.012,.035,.045); gl_FragColor=vec4(r,q.y*a*(i?1.:.8)); }' });
    this.m = new THREE.InstancedMesh(s, this.mat, N); this.k = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); s.setAttribute('k', this.k); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.count = 0; g.scene.add(this.m); /* otun, tümseğin ardında kalan oklar soluk görünür */ this.mg = this.mat.clone(); this.mg.depthTest = false; this.mg.uniforms.gh.value = 1; this.m2 = new THREE.InstancedMesh(s, this.mg, N); this.m2.instanceMatrix = this.m.instanceMatrix; this.m2.frustumCulled = false; this.m2.renderOrder = 5; this.m2.count = 0; g.scene.add(this.m2);
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(GOLD) }, time: { value: 0 }, a: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float time,a; uniform vec3 c; varying vec2 v; void main(){ float y=floor(v.y*90.)/90.; float s=.6+.4*sin(floor(v.x*12.)*1.7+time*1.4); float k=(1.-y)*(1.-y)*s+.35*step(.93,fract(y*6.-time*.35))*(1.-y); gl_FragColor=vec4(c*1.3,k*a*.55); }' })); this.beam.frustumCulled = false; this.beam.renderOrder = 7; this.beam.visible = false; g.scene.add(this.beam);
    // hedefin üstünde sallanan ok
    const box = new THREE.BoxGeometry(1, 1, 1); this.pin = new THREE.Group(); const mt = new THREE.MeshBasicMaterial({ color: new THREE.Color(GOLD).multiplyScalar(1.25) }), md = new THREE.MeshBasicMaterial({ color: 0x3a2408 }); for (const [w, y, m] of [[0.16, 0, mt], [0.36, 0.14, mt], [0.56, 0.28, mt], [0.62, 0.37, md], [0.24, 0.5, mt], [0.24, 0.64, mt]]) { const q = new THREE.Mesh(box, m); q.scale.set(w, 0.14, w); q.position.y = y; this.pin.add(q); } this.pin.visible = false; g.scene.add(this.pin); this.o = new THREE.Object3D();
    const W = g.world; this.w = { solid: (x, y, z) => W.solid(x, y, z), liquid: (x, y, z) => { const b = W.get(x, y, z); return isWater(b) ? 1 : isLava(b) ? 2 : 0; } };
  }
  get on() { return this.g.cfg.guide ?? true; }
  /** haritadan seçilen yer */
  setWay(q) { this.way = q; this.t = 0; this.rt = null; this.path = []; }

  // ---- hedefi bulma ----
  /** Yüklü parçalardaki aranan blokları azar azar dizinler. */
  index(n = 3) { for (const c of this.g.world.chunks.values()) { if (!c.blocks || c._gi === c.blocks) continue; const o = {}, bl = c.blocks; for (let i = bl.length - 1; i > 255; i--) { const id = bl[i]; if (!WANT[id]) continue; const l = (o[id] ??= []); if (l.length < 60) { const up = bl[i + 256]; if (up === 0 || !this.stone(id) || l.length < 8) l.push(i); } } c._gi = bl; c._go = o; if (--n <= 0) return; } }
  stone(id) { return id === B.STONE || id === B.BASALT || id === B.INKSTONE || id === B.CLOUDSTONE || id === B.REDROCK || id === B.MOSS_STONE; }
  open(x, y, z) { const W = this.g.world; return !W.solid(x, y + 1, z) || !W.solid(x + 1, y, z) || !W.solid(x - 1, y, z) || !W.solid(x, y, z + 1) || !W.solid(x, y, z - 1); }
  nearest(keys, max = 90) {
    const g = this.g, p = g.player, W = g.world, ids = keys.map((k) => B[k]).filter(Boolean); let b = null, bs = 1e9; const keep = this.bl; if (keep && ids.includes(W.get(keep.x, keep.y, keep.z))) { b = keep; bs = Math.hypot(keep.x - p.x, keep.z - p.z) + Math.abs(keep.y - p.y) * 1.3 - 5; }
    for (const c of W.chunks.values()) { if (!c._go) continue; const X = c.cx * CS, Z = c.cz * CS; if (Math.hypot(X + 8 - p.x, Z + 8 - p.z) - 12 > Math.min(bs, max)) continue; for (const id of ids) for (const i of c._go[id] || []) { const x = X + (i & 15), y = i >> 8, z = Z + ((i >> 4) & 15); let s = Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) + Math.abs(y - p.y) * 1.3; if (s >= bs) continue; if (W.get(x, y, z) !== id) continue; if (!this.open(x, y, z)) s += g.mode === 'd2' ? 3 : 12; if (s < bs && s < max) { bs = s; b = { x, y, z, id }; } } }
    return (this.bl = b);
  }
  near(use) { const p = this.g.player, W = this.g.world; for (let y = -2; y <= 3; y++) for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { const u = BLOCKS[W.get(p.x + x, p.y + y, p.z + z)]?.use; if (u === use || (use === 'workbench' && u === 'anvil')) return true; } return false; }
  station(use) { const k = { workbench: ['WORKBENCH', 'RUNE_ANVIL'], furnace: ['FURNACE'], anvil: ['RUNE_ANVIL'] }[use]; return this.nearest(k, 70); }
  /** Muhafızların en kolayından başlayarak yenilmemiş ilk sunak */
  foe(ids) { const g = this.g, P = g.world.gen.pois; const l = ids.filter((k) => !g.player.codex[k]).sort((a, b) => BOSSES[a].hp - BOSSES[b].hp); for (const k of l) for (let r = 0; r < 3; r++) { const a = P[r].find((q) => q.boss === k); if (a) return { ...a, realm: r }; } return null; }
  /** Destanın gösterdiği yer (haritadaki sarı çerçeve) */
  poi() { const q = QUESTS[this.g.player.quest]; if (!q || this.g.creative) return null; if (q.type === 'boss') return this.foe([q.boss]); if (q.type === 'hearts') return this.foe(Object.keys(HEARTS).filter((k) => k !== 'umbrax')); if (q.type === 'kadim') return this.foe(Object.keys(KADIM)); if (q.type === 'realm') return { ...this.g.world.gen.pois[0].find((x) => x.to === q.realm), realm: 0 }; return null; }
  toPoi(a, text) {
    const g = this.g, r = g.world.realm; if (a.realm !== r) { const go = r === 0 ? a.realm : 0; const q = g.world.gen.pois[r].find((x) => x.type === 'portal' && x.to === go); return { goal: q && { ...q, realm: r, near: 2.2 }, hint: `Önce ${q?.name || 'geçit'} kapısından geç. ${a.name} ${REALM_NAME[a.realm]} tarafında.` }; }
    const d = Math.hypot(a.x - g.player.x, a.z - g.player.z); return { goal: { ...a, near: a.boss ? 7 : 3 }, hint: a.boss && d < 26 ? (g.inp.touch ? 'Sunağa yaklaş ve üstüne dokun.' : 'Sunağa yaklaş ve F’ye bas.') : text };
  }
  resolve() {
    const g = this.g, p = g.player, r = g.world.realm; const at = (b, name, near = 3.4) => b && { x: b.x, y: b.y, z: b.z, realm: r, name, near, block: 1 };
    if (this.way) { const w = this.way; if (w.r === r && Math.hypot(w.x - p.x, w.z - p.z) < 5) { g.toast(`Vardın: ${w.n}`, 'prism_shard'); audio.sfx('ping'); this.way = null; return this.resolve(); } const q = this.toPoi({ x: w.x, y: w.y, z: w.z, realm: w.r, name: w.n }, 'Haritadan seçtiğin yer.'); return { ...q, title: w.n, way: 1 }; }
    if (g.creative) return { title: 'Yaratıcı mod', free: 1, hint: 'Ölümsüzsün ve bütün eşyalar açık. Bir sunağa dokun, istediğin bossu çağır.', act: { t: 'Eşyaları aç', f: () => g.hud.show('items') } };
    const q = QUESTS[p.quest]; if (!q) return null; if (q.type === 'mode') return { act: { t: `${MODE_NAME[q.mode]}’ye geç`, f: () => g.cycleMode(q.mode) }, hint: q.d };
    const poi = this.poi(); if (poi) return this.toPoi(poi, !poi.boss ? q.d : Math.hypot(poi.x - p.x, poi.z - p.z) < 60 ? BOSSES[poi.boss].tip : q.type === 'boss' ? q.d : `Sıradaki: ${BOSSES[poi.boss].name}, ${poi.name}.`);
    const s = step(p.bag, q.any || q.id2, q.n || 1, { pick: bestPick(p.bag), near: (u) => this.near(u), known: (u) => !!this.station(u) }); if (!s) return { hint: q.d }; const nm = (id) => ITEMS[id]?.name || id;
    if (s.do === 'gather') { let b = this.nearest(s.src.b); let goal = at(b, s.src.n); if (!b && s.src.biome !== undefined) { const c = s.src.biome === 4 ? g.world.gen.volcano : g.world.gen.centers[s.src.biome]; if (r === 0) goal = { x: c.x, y: g.world.gen.height(Math.round(c.x), Math.round(c.z)), z: c.z, realm: 0, name: BIOMES[s.src.biome].name, near: 20 }; } const main = s.id === (q.any || q.id2); const dy = b ? Math.round(p.y - b.y) : 0; const hint = !b && goal ? `Yakında yok. ${goal.name} tarafına git.` : b && Math.hypot(b.x + 0.5 - p.x, b.z + 0.5 - p.z) < 9 && dy > 4 ? `${dy} blok aşağıda. Basamak basamak kaz.` : s.src.h; return { goal, hint, need: main ? null : [{ LOG: 'Kütük', ROCK: 'Taş' }[s.id] || nm(s.id), s.have, s.n] }; }
    if (s.do === 'craft') return { act: { t: `${nm(s.out)} yap`, ic: s.out, f: () => g.hud.craftAt(s.rec) }, hint: 'Malzemen hazır.' }; if (s.do === 'place') return { hint: `${nm(s.id)} çantanda. Kısayola al ve yere koy.`, act: { t: 'Çantayı aç', ic: s.id, f: () => g.hud.show('bag') } }; if (s.do === 'goto') return { goal: at(this.station(s.use), STATION_NAME[s.use]), hint: `${STATION_NAME[s.use]} yanında ${nm(s.out)} yapılır.` };
    if (s.do === 'hunt') { let m = null, bd = 60; for (const x of g.mobs.map.values()) if (MOBS[x.type]?.drops.some((d) => d[0] === s.id)) { const d = Math.hypot(x.x - p.x, x.z - p.z); if (d < bd) { bd = d; m = x; } } return { goal: m && { x: m.x - 0.5, y: m.y, z: m.z - 0.5, realm: r, name: m.d.name, near: 3 }, hint: s.src.h, need: [nm(s.id), s.have, s.n] }; } return { hint: q.d };
  }

  // ---- her kare ----
  update(dt) {
    const g = this.g, p = g.player, L = g.e.rig; this.time += dt; this.index(); const quiet = !!g.boss || p.dead || !!g.tilt; this.t -= dt; if (this.t < 0 && !quiet) { this.t = 0.6; const c = (this.card = this.resolve()); const o = this.goal, n = c?.goal || null; if (!n || !o || n.x !== o.x || n.z !== o.z || n.realm !== o.realm) { if (!n || !o || Math.hypot(n.x - o.x, n.z - o.z) > 3) this.path = []; this.tp = 0; } this.goal = n; }
    const G = this.goal, tx = G ? G.x + 0.5 : 0, tz = G ? G.z + 0.5 : 0; this.dist = G ? Math.hypot(tx - p.x, tz - p.z, G.block ? G.y - p.y : 0) : 0; const show = G && !quiet && this.on && this.dist > G.near; this.a = damp(this.a, show ? 1 : 0, 6, dt);
    if (show) { const lane = g.mode === 'd2' ? Math.floor(p.laneZ ?? p.z) : null; this.tp -= dt; const mv = this.from ? Math.hypot(p.x - this.from[0], p.z - this.from[2]) + Math.abs(p.y - this.from[1]) : 9; if (!this.rt && (this.tp < 0 || mv > 5 || lane !== this.lane) && (p.ground || p.swim || this.tp < -2)) { this.from = [p.x, p.y, p.z]; this.lane = lane; this.rt = new Route(this.w, this.from, [tx, G.y, tz], { lane }); } if (this.rt?.run(140)) { this.path = this.rt.path; this.rt = null; this.tp = 1.6; } }
    if (this.a < 0.02) { this.m.visible = this.m2.visible = this.beam.visible = this.pin.visible = false; return; }
    this.trail(); const fl = G && L.w.d3 > 0.3 && this.dist > 12 && !G.block; this.beam.visible = !!fl; if (fl) { const k = Math.min(1, 150 / this.dist); const x = p.x + (tx - p.x) * k, z = p.z + (tz - p.z) * k; this.beam.position.set(x, k < 1 ? p.y - 8 : G.y, z); const w = clamp(this.dist / 60, 0.6, 1.8); this.beam.scale.set(w, 80, w); const u = this.beam.material.uniforms; u.time.value = this.time; u.a.value = this.a * L.w.d3 * clamp((this.dist - 12) / 14); }
    this.pin.visible = !!(G?.block && this.dist < 46); if (this.pin.visible) { this.pin.position.set(tx, G.y + 1.25 + Math.abs(Math.sin(this.time * 3)) * 0.22, tz + (g.mode === 'd2' ? 0.4 : 0)); this.pin.rotation.y = this.time * 1.6; this.pin.scale.setScalar(this.a * clamp(this.dist / 16, 0.8, 1.7)); }
  }
  trail() {
    const g = this.g, p = g.player, P = this.path, m = this.m, o = this.o; m.visible = this.m2.visible = P.length > 1; if (!m.visible) return; this.mg.uniforms.time.value = this.time; this.mg.uniforms.a.value = this.a * 0.34; this.mat.uniforms.time.value = this.time; this.mat.uniforms.a.value = this.a; const flat = g.mode === 'd2', up = g.e.rig.w.d3, sy = Math.sin(g.e.rig.yaw), cy = Math.cos(g.e.rig.yaw); /* arkadan bakarken oklar hafifçe dikilir, yoksa ince çizgi gibi görünür */
    // oyuncuya en yakın noktadan başla
    let i0 = 0, bd = 1e9; for (let i = 0; i < Math.min(P.length, 16); i++) { const d = Math.hypot(P[i][0] - p.x, P[i][2] - p.z) + Math.abs(P[i][1] - p.y) * 0.5; if (d < bd) { bd = d; i0 = i; } }
    let n = 0; for (let i = i0 + 1; i < P.length && n < N; i++) { const b = P[i], c = P[Math.min(P.length - 1, i + 1)], z0 = P[Math.max(0, i - 2)]; const d = Math.hypot(b[0] - p.x, b[2] - p.z); if (d < 1.2) continue; const dx = c[0] - z0[0], dz = c[2] - z0[2]; o.position.set(b[0], b[1] + (flat ? 0.42 : Math.max(up * 0.42, g.world.get(b[0], b[1], b[2]) ? 0.3 : 0.07)), b[2] + (flat ? 0.45 : 0)); o.rotation.set(0, 0, 0); if (flat) o.rotation.z = dx > 0 ? -Math.PI / 2 : Math.PI / 2; else { o.rotation.order = 'YXZ'; o.rotation.y = Math.atan2(-dx, -dz); o.rotation.x = -Math.PI / 2 + up * 0.72 * -(dx * sy + dz * cy) / (Math.hypot(dx, dz) || 1); } o.scale.setScalar(flat ? 0.55 : 0.86); o.updateMatrix(); m.setMatrixAt(n, o.matrix); const al = clamp((d - 1) / 1.4) * clamp((N - n) / 9); this.k.setXYZ(n, i, al, al * clamp((d - 4) / 4)); n++; }
    m.count = this.m2.count = n; m.instanceMatrix.needsUpdate = true; this.k.needsUpdate = true;
  }
  /** Karttaki okun açısı (ekran yukarısı 0, saat yönü artı) */
  angle() { const g = this.g, p = g.player, G = this.goal; if (!G) return 0; const dx = G.x + 0.5 - p.x, dz = G.z + 0.5 - p.z; if (g.mode === 'd2') { const dy = G.y - p.y; return Math.abs(dx) < 1.5 ? (Math.abs(dz) > 1.5 ? (dz < 0 ? 0 : Math.PI) : dy > 0 ? 0 : Math.PI) : Math.atan2(dx, dy * 0.6); } const yaw = g.mode === 'iso' ? g.e.rig.isoCur : g.e.rig.yaw; return Math.hypot(dx, dz) < 1.6 && G.y < p.y - 2 ? Math.PI : angDiff(Math.atan2(-dx, -dz), yaw); }
  dispose() { for (const q of [this.m, this.m2, this.beam, this.pin]) q.removeFromParent(); this.m.dispose(); this.mat.dispose(); this.mg.dispose(); this.beam.material.dispose(); }
}
