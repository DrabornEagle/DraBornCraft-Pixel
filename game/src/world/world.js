import * as THREE from 'three';
import { CS, H, SEA, REALM, idx, ckey, WORLD_R } from './const.js';
import { B, BLOCKS, isSolid, isOpaque, SHAPE, shapeOf } from './blocks.js';
import { Gen } from './gen.js';
import { terrainMaterial, waterMaterial, reliefMaterial, G } from '../render/materials.js';

const MAXQ = 24576; let sharedIndex = null;
function quadIndex() { if (!sharedIndex) { const a = new Uint32Array(MAXQ * 6); for (let i = 0; i < MAXQ; i++) { const v = i * 4, o = i * 6; a[o] = v; a[o + 1] = v + 1; a[o + 2] = v + 2; a[o + 3] = v; a[o + 4] = v + 2; a[o + 5] = v + 3; } sharedIndex = new THREE.BufferAttribute(a, 1); } return sharedIndex; }
export function quadGeometry(m) {
  const g = new THREE.BufferGeometry(); const ib = new THREE.InterleavedBuffer(m.pos, 4); g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('aW', new THREE.InterleavedBufferAttribute(ib, 1, 3)); g.setAttribute('aInfo', new THREE.BufferAttribute(m.info, 4)); g.setIndex(quadIndex()); g.setDrawRange(0, Math.min(m.n, MAXQ) * 6); return g;
}

export class World {
  constructor(engine, seed) {
    this.e = engine; this.scene = engine.scene; this.seed = seed; this.gen = new Gen(seed); this.realm = 0; this.chunks = new Map(); this.pending = new Map(); this.edits = [new Map(), new Map(), new Map()]; this.over = new Map(); this.kv = {}; this.group = new THREE.Group(); this.scene.add(this.group);
    this.mats = {}; this.makeMaterials(); this.ver = 0; this.loaded = 0; this.radius = engine.q.radius; this.onEdit = null; this.slice = { key: '', mesh: null, dirty: true };
    const n = Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) - 2)); this.workers = Array.from({ length: n }, () => { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.busy = 0; w.onmessage = (ev) => this._msg(w, ev.data); w.postMessage({ t: 'init', seed }); return w; });
    this.reliefCb = new Map(); this.requestRelief();
  }
  makeMaterials() { this.mats.solid?.dispose(); this.mats.solid = terrainMaterial(this.e.q); this.mats.water ??= waterMaterial(); for (const c of this.chunks?.values() || []) { if (c.m.solid) c.m.solid.material = this.mats.solid; if (c.m.flora) c.m.flora.material = this.mats.solid; } if (this.slice) this.slice.dirty = true; }
  dispose() { this.workers.forEach((w) => w.terminate()); this.clear(); this.scene.remove(this.group); this.reliefMesh && this.scene.remove(this.reliefMesh); }
  clear() { for (const c of this.chunks.values()) this._drop(c); this.chunks.clear(); this.pending.clear(); this.ver++; this.slice.dirty = true; if (this.slice.mesh) this.slice.mesh.visible = false; }
  _drop(c) { for (const k in c.m) if (c.m[k]) { this.group.remove(c.m[k]); c.m[k].geometry.dispose(); } c.m = {}; }
  setRealm(r) { this.realm = r; G.uRealm.value = r; this.clear(); if (this.reliefMesh) this.reliefMesh.visible = r === 0; }

  // ---- ufuk ----
  requestRelief() { const step = this.e.q.relief; const n = Math.floor(WORLD_R * 2 / step); this.relief(0, -WORLD_R, -WORLD_R, n, n, step).then((d) => { this.reliefMesh && this.scene.remove(this.reliefMesh); const m = reliefFromData(d); this.reliefMesh = m; m.visible = this.realm === 0; this.scene.add(m); }); }
  relief(realm, x0, z0, nx, nz, step, real = false) { return new Promise((res) => { const id = Math.random(); this.reliefCb.set(id, res); this.workers[this.workers.length - 1].postMessage({ t: 'relief', realm, x0, z0, nx, nz, step, id, real }); }); }

  _msg(w, d) {
    if (d.t === 'relief') { this.reliefCb.get(d.id)?.(d); this.reliefCb.delete(d.id); return; }
    w.busy--; const k = ckey(d.cx, d.cz); const p = this.pending.get(k); if (d.realm !== this.realm) return; if (p && p.ver === d.ver) this.pending.delete(k); else if (!p) return; else if (p.ver !== d.ver) return;
    let c = this.chunks.get(k); if (!c) { c = { cx: d.cx, cz: d.cz, m: {} }; this.chunks.set(k, c); this.loaded++; } this._drop(c);
    const ed = this.edits[this.realm].get(k); if (ed) for (const [i, id] of ed) d.blocks[i] = id; const ov = this.over.get(k); if (ov) for (const i of ov.keys()) d.blocks[i] = 0;
    c.blocks = d.blocks; c.light = d.light; c.maxY = d.maxY; c.born ??= performance.now();
    for (const t of ['solid', 'flora', 'water']) if (d[t]) { const g = quadGeometry(d[t]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(128, d.maxY * 8, 128), Math.hypot(190, d.maxY * 8)); const m = new THREE.Mesh(g, t === 'water' ? this.mats.water : this.mats.solid); m.position.set(d.cx * CS, 0, d.cz * CS); m.scale.setScalar(1 / 16); m.matrixAutoUpdate = false; m.updateMatrix(); if (t === 'solid') m.layers.enable(1); if (t === 'water') m.renderOrder = 5; c.m[t] = m; this.group.add(m); }
    if (this.slice.z !== undefined && Math.abs(d.cz * CS + 8 - this.slice.z) < 10) this.slice.dirty = true;
  }
  _req(cx, cz, w = null) {
    const k = ckey(cx, cz); const ver = ++this.ver; this.pending.set(k, { ver }); w = w || this.workers[Math.abs((cx >> 2) + (cz >> 2) * 3) % this.workers.length]; w.busy++; w.postMessage({ t: 'mesh', realm: this.realm, cx, cz, ver });
  }
  update(px, pz) {
    const ccx = Math.floor(px / CS), ccz = Math.floor(pz / CS), R = this.radius; let budget = 0; for (const w of this.workers) budget += Math.max(0, 4 - w.busy);
    if (budget > 0) { if (this._spiralR !== R) { this._spiral = []; for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, z); if (d <= R + 0.5) this._spiral.push([x, z, d]); } this._spiral.sort((a, b) => a[2] - b[2]); this._spiralR = R; } for (const [x, z] of this._spiral) { const cx = ccx + x, cz = ccz + z, k = ckey(cx, cz); if (this.chunks.has(k) || this.pending.has(k)) continue; this._req(cx, cz); if (--budget <= 0) break; } }
    if (((this._gc = (this._gc || 0) + 1) & 31) === 0) for (const [k, c] of this.chunks) if (Math.hypot(c.cx - ccx, c.cz - ccz) > R + 2) { this._drop(c); this.chunks.delete(k); }
    const hole = Math.max(20, (R - 0.8) * CS); if (this.reliefMesh) { this.reliefMesh.material.uniforms.uHole.value = hole; this.reliefMesh.visible = this.realm === 0 && G.uMode.value.z > 0.03; }
  }
  ready(px, pz, r = 2) { const cx = Math.floor(px / CS), cz = Math.floor(pz / CS); let n = 0, t = 0; for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) { t++; if (this.chunks.has(ckey(cx + x, cz + z))) n++; } return n / t; }

  // ---- blok erişimi ----
  get(x, y, z) { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); if (y < 0) return this.realm === 0 ? B.BEDROCK : 0; if (y >= H) return 0; const c = this.chunks.get(ckey(x >> 4, z >> 4)); return c ? c.blocks[idx(x & 15, y, z & 15)] : 0; }
  loadedAt(x, z) { return this.chunks.has(ckey(Math.floor(x) >> 4, Math.floor(z) >> 4)); }
  solid(x, y, z) { const b = this.get(x, y, z); return isSolid[b] === 1; }
  light(x, y, z) { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); const c = this.chunks.get(ckey(x >> 4, z >> 4)); if (!c || y < 0) return [1, 0]; if (y >= H) return [1, 0]; const l = c.light[idx(x & 15, y, z & 15)]; return [(l >> 4) / 15, (l & 15) / 15]; }
  top(x, z, from = H - 1) { for (let y = Math.min(H - 1, Math.floor(from)); y > 0; y--) if (this.solid(x, y, z)) return y + 1; return 0; }
  /** Yer değiştirme. silent: ağa bildirme. */
  set(x, y, z, id, { silent = false, realm = this.realm } = {}) { this.setMany([[x, y, z, id]], { silent, realm }); }
  setMany(list, { silent = false, realm = this.realm } = {}) {
    const touch = new Set(), ed = [];
    for (const [x, y, z, id] of list) {
      if (y < 0 || y >= H) continue; const cx = x >> 4, cz = z >> 4, k = ckey(cx, cz), i = idx(x & 15, y, z & 15); const m = this.edits[realm]; if (!m.has(k)) m.set(k, new Map()); m.get(k).set(i, id); ed.push([realm, cx, cz, i, id]);
      if (realm === this.realm) { const c = this.chunks.get(k); if (c) c.blocks[i] = id; touch.add(k); const lx = x & 15, lz = z & 15; const wide = BLOCKS[id]?.light > 0 ? 6 : 1; if (lx < wide) touch.add(ckey(cx - 1, cz)); if (lx > 15 - wide) touch.add(ckey(cx + 1, cz)); if (lz < wide) touch.add(ckey(cx, cz - 1)); if (lz > 15 - wide) touch.add(ckey(cx, cz + 1)); }
    }
    for (const w of this.workers) w.postMessage({ t: 'edit', list: ed }); for (const k of touch) if (this.chunks.has(k)) { const [a, b] = k.split(',').map(Number); this._req(a, b); } this.slice.dirty = true; if (!silent) this.onEdit?.(list.map(([x, y, z, id]) => [realm, x, y, z, id]));
  }
  /** Kalıcı kayıttan / sunucudan gelen değişiklikler */
  loadEdits(rows) { const ed = []; for (const [r, x, y, z, id] of rows) { const cx = x >> 4, cz = z >> 4, k = ckey(cx, cz), i = idx(x & 15, y, z & 15); const m = this.edits[r]; if (!m.has(k)) m.set(k, new Map()); m.get(k).set(i, id); ed.push([r, cx, cz, i, id]); } for (const w of this.workers) w.postMessage({ t: 'edit', list: ed }); }
  exportEdits() { const out = []; this.edits.forEach((m, r) => { for (const [k, e] of m) { const [cx, cz] = k.split(',').map(Number); for (const [i, id] of e) out.push([r, cx * 16 + (i & 15), i >> 8, cz * 16 + ((i >> 4) & 15), id]); } }); return out; }

  // ---- geçici söküm (Dünya Yutan): asıl kayda dokunmaz ----
  overlayRemove(cells) { const touch = new Set(), ed = []; for (const [x, y, z] of cells) { const cx = x >> 4, cz = z >> 4, k = ckey(cx, cz), i = idx(x & 15, y, z & 15); const c = this.chunks.get(k); if (!c || !c.blocks[i]) continue; if (!this.over.has(k)) this.over.set(k, new Map()); this.over.get(k).set(i, c.blocks[i]); c.blocks[i] = 0; ed.push([this.realm, cx, cz, i, 0]); touch.add(k); if ((x & 15) === 0) touch.add(ckey(cx - 1, cz)); if ((x & 15) === 15) touch.add(ckey(cx + 1, cz)); if ((z & 15) === 0) touch.add(ckey(cx, cz - 1)); if ((z & 15) === 15) touch.add(ckey(cx, cz + 1)); } if (!ed.length) return; for (const w of this.workers) w.postMessage({ t: 'edit', list: ed }); for (const k of touch) if (this.chunks.has(k)) { const [a, b] = k.split(',').map(Number); this._req(a, b); } this.slice.dirty = true; }
  overlayRestore() { const all = [], ed = []; for (const [k, m] of this.over) { const [cx, cz] = k.split(',').map(Number); for (const [i, id] of m) { ed.push([this.realm, cx, cz, i, id]); all.push([cx * 16 + (i & 15), i >> 8, cz * 16 + ((i >> 4) & 15), id]); const c = this.chunks.get(k); if (c) c.blocks[i] = id; } } const keys = [...this.over.keys()]; this.over.clear(); if (ed.length) { for (const w of this.workers) w.postMessage({ t: 'edit', list: ed }); for (const k of keys) if (this.chunks.has(k)) { const [a, b] = k.split(',').map(Number); this._req(a, b); } this.slice.dirty = true; } return all; }

  // ---- ışın ----
  raycast(ox, oy, oz, dx, dy, dz, max, test) {
    let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz); const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz); const tdx = Math.abs(1 / dx), tdy = Math.abs(1 / dy), tdz = Math.abs(1 / dz); let tx = dx ? (sx > 0 ? x + 1 - ox : ox - x) * tdx : 1e9, ty = dy ? (sy > 0 ? y + 1 - oy : oy - y) * tdy : 1e9, tz = dz ? (sz > 0 ? z + 1 - oz : oz - z) * tdz : 1e9; let n = [0, 0, 0], t = 0; const f = test || ((b) => b && shapeOf[b] !== SHAPE.LIQUID && b !== B.PORTAL);
    for (let i = 0; i < 700 && t <= max; i++) { const b = this.get(x, y, z); if (f(b, x, y, z)) return { x, y, z, id: b, n, t }; if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; n = [-sx, 0, 0]; } else if (ty < tz) { y += sy; t = ty; ty += tdy; n = [0, -sy, 0]; } else { z += sz; t = tz; tz += tdz; n = [0, 0, -sz]; } } return null;
  }

  // ---- 2B kesit: dünyayı z düzleminde keser, yeraltını gösterir ----
  updateSlice(z0, px, py, on, see = 5) {
    const s = this.slice; if (!on) { if (s.mesh) s.mesh.visible = false; s.z = undefined; return; } const bx = Math.floor(px / 8); if (!s.dirty && s.z === z0 && s.bx === bx && s.see === see) { if (s.mesh) s.mesh.visible = true; return; } s.dirty = false; s.z = z0; s.bx = bx; s.see = see;
    const X0 = bx * 8 - 44, W = 96; const cells = new Uint8Array(W * H), dist = new Uint8Array(W * H).fill(255); const q = []; for (let x = 0; x < W; x++) { const c = this.chunks.get(ckey((X0 + x) >> 4, z0 >> 4)); for (let y = 0; y < H; y++) { const b = c ? c.blocks[idx((X0 + x) & 15, y, z0 & 15)] : 0; const i = y * W + x; cells[i] = b; if (!isOpaque[b]) { dist[i] = 0; q.push(i); } } }
    for (let h = 0; h < q.length; h++) { const i = q[h], d = dist[i] + 1; if (d > see + 1) continue; const x = i % W; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < cells.length && dist[j] > d) { dist[j] = d; q.push(j); } }
    // köşe başına yumuşatılmış ışık: önce hücre değerleri, sonra dört komşunun ortalaması
    const lightAt = (x, y) => { if (y >= H) return 240; if (x < 0 || x >= W || y < 0) return 0; const c = this.chunks.get(ckey((X0 + x) >> 4, z0 >> 4)); return c ? c.light[idx((X0 + x) & 15, y, z0 & 15)] : 0; };
    const cs = new Float32Array(W * H), cb = new Float32Array(W * H), cv = new Float32Array(W * H); let n = 0, nw = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, b = cells[i], d = dist[i]; const l0 = lightAt(x, y); if (!isOpaque[b]) { cs[i] = (l0 >> 4) * 17; cb[i] = (l0 & 15) * 17; cv[i] = 1; if (b === B.WATER) nw++; continue; } n++; let sk = 0, bl = 0; if (d <= see + 1) for (let r = 1; r <= d; r++) for (const [a, c] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const l = lightAt(x + a, y + c); sk = Math.max(sk, (l >> 4) - (r - 1) * 1.6); bl = Math.max(bl, (l & 15) - (r - 1) * 1.6); } const vis = d > see + 1 ? 0 : 1 - (d - 1) / (see + 1); cv[i] = vis; cs[i] = Math.max(sk * 17 * vis, 62 + vis * 58); cb[i] = Math.max(bl * 17 * vis, 30 + vis * 40); }
    const avg = (A, x, y, own) => { let t = 0, k = 0; for (const [a, c] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const X = x + a, Y = y + c; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (!isOpaque[cells[j]]) continue; t += A[j]; k++; } return k ? t / k : own; };
    const mk = (cnt) => ({ pos: new Int16Array(cnt * 16), info: new Uint8Array(cnt * 16), n: cnt }); const S = mk(n), WQ = mk(nw); let o = 0, ow = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, b = cells[i]; const isW = b === B.WATER; if (!isOpaque[b] && !isW) continue; const m = isW ? WQ : S, q0 = isW ? ow : o; const px0 = x * 16, py0 = y * 16, bd = BLOCKS[b]; const h1 = isW && cells[i + W] !== B.WATER ? 14 : 16; const c4 = [[0, 0], [1, 0], [1, 1], [0, 1]]; const ore = bd.ore ? 34 : 0;
      for (let k = 0; k < 4; k++) { const p = q0 + k * 4, [a, c] = c4[k]; m.pos[p] = px0 + a * 16; m.pos[p + 1] = py0 + c * h1; m.pos[p + 2] = 0; m.pos[p + 3] = 4; m.info[p] = bd.tex[1]; m.info[p + 1] = isW ? cs[i] : avg(cs, x + a, y + c, cs[i]); m.info[p + 2] = Math.min(255, (isW ? cb[i] : avg(cb, x + a, y + c, cb[i])) + ore * cv[i]); m.info[p + 3] = isW ? 255 : 110 + avg(cv, x + a, y + c, cv[i]) * 145; }
      if (isW) ow += 16; else o += 16;
    }
    if (s.mesh) { s.mesh.traverse((m) => m.geometry?.dispose()); this.group.remove(s.mesh); } s.mesh = new THREE.Group(); for (const [q2, mat] of [[S, this.mats.solid], [WQ, this.mats.water]]) { if (!q2.n) continue; const m = new THREE.Mesh(quadGeometry(q2), mat); m.frustumCulled = false; if (mat === this.mats.water) m.renderOrder = 6; s.mesh.add(m); } s.mesh.scale.setScalar(1 / 16); s.mesh.position.set(X0, 0, z0 + 1); this.group.add(s.mesh);
  }
}

/** Kaba araziyi basamaklı voksel yüzeye çevirir. */
export function reliefGeometry(d, { flat = false, skip = null } = {}) {
  const { nx, nz, step, hs, cs, x0, z0 } = d; const P = [], N = [], C = [], I = []; const at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= nz ? 0 : hs[j * nx + i]); const quad = (a, b, c, e, n, r, g, bl, k) => { const o = P.length / 3; P.push(...a, ...b, ...c, ...e); for (let q = 0; q < 4; q++) { N.push(...n); C.push(r * k, g * k, bl * k); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx;) {
    const o = j * nx + i, y = hs[o]; if (!y) { i++; continue; } const r = cs[o * 3] / 255, g = cs[o * 3 + 1] / 255, b = cs[o * 3 + 2] / 255; const X = x0 + i * step, Z = z0 + j * step; let w = 1; if (y === SEA) while (i + w < nx && hs[o + w] === SEA && at(i + w, j - 1) >= SEA && at(i + w, j + 1) >= SEA && w < 40 && Math.abs(cs[(o + w) * 3 + 2] - cs[o * 3 + 2]) < 40) w++; const X1 = X + step * w, Z1 = Z + step;
    quad([X, y + 1, Z1], [X1, y + 1, Z1], [X1, y + 1, Z], [X, y + 1, Z], [0, 1, 0], r, g, b, 1);
    const sd = [[at(i + w, j), [X1, 0, Z1], [X1, 0, Z], [1, 0, 0]], [at(i - 1, j), [X, 0, Z], [X, 0, Z1], [-1, 0, 0]], [at(i, j + 1), [X, 0, Z1], [X1, 0, Z1], [0, 0, 1]], [at(i, j - 1), [X1, 0, Z], [X, 0, Z], [0, 0, -1]]];
    for (const [h2, a, e, n] of sd) if (h2 < y) quad([a[0], h2 + (h2 ? 1 : 0), a[2]], [e[0], h2 + (h2 ? 1 : 0), e[2]], [e[0], y + 1, e[2]], [a[0], y + 1, a[2]], n, r, g, b, 0.72); i += w;
  }
  const G1 = new THREE.BufferGeometry(); G1.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G1.setAttribute('normal', new THREE.Int8BufferAttribute(N.map((v) => v * 127), 3, true)); G1.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); G1.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1)); return G1;
}
function reliefFromData(d) { const m = new THREE.Mesh(reliefGeometry(d), reliefMaterial()); m.frustumCulled = false; m.renderOrder = -1; return m; }
