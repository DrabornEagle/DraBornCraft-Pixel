// Mikro-voksel heykel aracı: karakterler, canavarlar ve bosslar burada kodla yontulur.
import * as THREE from 'three';
import { hash3 } from '../core/util.js';

const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
export const shade = (c, k) => { const [r, g, b] = rgb(c); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return (f(r) << 16) | (f(g) << 8) | f(b); };
export const blend = (a, b, t) => { const A = rgb(a), C = rgb(b); return (Math.round(A[0] + (C[0] - A[0]) * t) << 16) | (Math.round(A[1] + (C[1] - A[1]) * t) << 8) | Math.round(A[2] + (C[2] - A[2]) * t); };

export class Vox {
  constructor(w, h, d) { this.w = w; this.h = h; this.d = d; this.c = new Uint32Array(w * h * d); this.e = new Uint8Array(w * h * d); }
  i(x, y, z) { return (y * this.d + z) * this.w + x; }
  in(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.w && y < this.h && z < this.d; }
  get(x, y, z) { return this.in(x, y, z) ? this.c[this.i(x, y, z)] : 0; }
  /** col: 0xRRGGBB; e: 0-1 kendinden ışıma. col < 0 siler. */
  set(x, y, z, col, e = 0) { x = Math.round(x); y = Math.round(y); z = Math.round(z); if (!this.in(x, y, z)) return; const i = this.i(x, y, z); this.c[i] = col < 0 ? 0 : (col | 0x1000000) >>> 0; this.e[i] = col < 0 ? 0 : Math.round(e * 255); }
  box(x0, y0, z0, x1, y1, z1, col, e = 0) { for (let y = Math.max(0, y0 | 0); y <= y1; y++) for (let z = Math.max(0, z0 | 0); z <= z1; z++) for (let x = Math.max(0, x0 | 0); x <= x1; x++) { const c = typeof col === 'function' ? col(x, y, z) : col; if (c === null || c === undefined) continue; if (Array.isArray(c)) this.set(x, y, z, c[0], c[1]); else this.set(x, y, z, c, e); } return this; }
  /** Genel yontma: f(x,y,z) renk döndürürse doldurur, null ise dokunmaz. */
  carve(f, b = [0, 0, 0, this.w - 1, this.h - 1, this.d - 1]) { for (let y = Math.max(0, Math.floor(b[1])); y <= Math.min(this.h - 1, b[4]); y++) for (let z = Math.max(0, Math.floor(b[2])); z <= Math.min(this.d - 1, b[5]); z++) for (let x = Math.max(0, Math.floor(b[0])); x <= Math.min(this.w - 1, b[3]); x++) { const c = f(x, y, z); if (c === null || c === undefined) continue; if (Array.isArray(c)) this.set(x, y, z, c[0], c[1]); else this.set(x, y, z, c); } return this; }
  ell(cx, cy, cz, rx, ry, rz, col, e = 0) { return this.carve((x, y, z) => { const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2; return q <= 1 ? (typeof col === 'function' ? col(x, y, z, q) : e ? [col, e] : col) : null; }, [cx - rx, cy - ry, cz - rz, cx + rx, cy + ry, cz + rz]); }
  /** Uçları farklı yarıçaplı kapsül: dal, uzuv, boynuz */
  cap(ax, ay, az, bx, by, bz, r0, r1, col, e = 0) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1, R = Math.max(r0, r1);
    return this.carve((x, y, z) => { let t = ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; const r = r0 + (r1 - r0) * t; const q = (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2 + (z - az - dz * t) ** 2; return q <= r * r ? (typeof col === 'function' ? col(x, y, z, t) : e ? [col, e] : col) : null; }, [Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.min(az, bz) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R, Math.max(az, bz) + R]);
  }
  path(pts, r0, r1, col, e = 0) { for (let i = 0; i < pts.length - 1; i++) { const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1); this.cap(...pts[i], ...pts[i + 1], r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, col, e); } return this; }
  paint(f) { for (let y = 0; y < this.h; y++) for (let z = 0; z < this.d; z++) for (let x = 0; x < this.w; x++) { const i = this.i(x, y, z); if (!this.c[i]) continue; const c = f(x, y, z, this.c[i] & 0xffffff); if (c == null) continue; if (Array.isArray(c)) this.set(x, y, z, c[0], c[1]); else if (c < 0) { this.c[i] = 0; this.e[i] = 0; } else this.c[i] = (c | 0x1000000) >>> 0; } return this; }
  /** Yüzeye piksel dokusu verir. */
  grain(k = 0.1, s = 0) { return this.paint((x, y, z, c) => (this.e[this.i(x, y, z)] ? null : shade(c, 1 - k + hash3(x, y, z, s) * k * 2))); }
  mirrorX() { for (let y = 0; y < this.h; y++) for (let z = 0; z < this.d; z++) for (let x = 0; x < this.w >> 1; x++) { const a = this.i(x, y, z), b = this.i(this.w - 1 - x, y, z); this.c[b] = this.c[a]; this.e[b] = this.e[a]; } return this; }
  /** Örgü: s = voksel boyu, (ox,oy,oz) = modelin sıfır noktası (voksel cinsinden). */
  geo(s = 1 / 16, ox = this.w / 2, oy = 0, oz = this.d / 2) {
    const P = [], N = [], C = [], I = []; const { w, h, d } = this; const full = (x, y, z) => (this.in(x, y, z) && this.c[this.i(x, y, z)] ? 1 : 0);
    const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; const UV = [[[0, 1, 0], [0, 0, 1]], [[0, 0, 1], [0, 1, 0]], [[0, 0, 1], [1, 0, 0]], [[1, 0, 0], [0, 0, 1]], [[1, 0, 0], [0, 1, 0]], [[0, 1, 0], [1, 0, 0]]];
    const ao = (x, y, z, n, u, v, a, b) => { const X = x + n[0], Y = y + n[1], Z = z + n[2]; const s1 = full(X + u[0] * a, Y + u[1] * a, Z + u[2] * a), s2 = full(X + v[0] * b, Y + v[1] * b, Z + v[2] * b), c = full(X + u[0] * a + v[0] * b, Y + u[1] * a + v[1] * b, Z + u[2] * a + v[2] * b); return s1 && s2 ? 0 : 3 - s1 - s2 - c; };
    const AO = [0.34, 0.58, 0.8, 1];
    for (let f = 0; f < 6; f++) {
      const n = F[f], [u, v] = UV[f]; const dims = [w, h, d]; const ua = u.indexOf(1), va = v.indexOf(1), na = n.findIndex((q) => q !== 0);
      for (let k = 0; k < dims[na]; k++) for (let b = 0; b < dims[va]; b++) for (let a = 0; a < dims[ua];) {
        const p = [0, 0, 0]; p[na] = k; p[ua] = a; p[va] = b; const i = this.i(...p); if (!this.c[i] || full(p[0] + n[0], p[1] + n[1], p[2] + n[2])) { a++; continue; }
        const q = [ao(...p, n, u, v, -1, -1), ao(...p, n, u, v, 1, -1), ao(...p, n, u, v, 1, 1), ao(...p, n, u, v, -1, 1)]; let L = 1; const flatQ = q[0] === q[1] && q[1] === q[2] && q[2] === q[3];
        if (flatQ) while (a + L < dims[ua]) { const r = [...p]; r[ua] = a + L; const j = this.i(...r); if (this.c[j] !== this.c[i] || this.e[j] !== this.e[i] || full(r[0] + n[0], r[1] + n[1], r[2] + n[2])) break; if ([[-1, -1], [1, -1], [1, 1], [-1, 1]].some(([aa, bb]) => ao(...r, n, u, v, aa, bb) !== q[0])) break; L++; }
        const o = P.length / 3; const col = rgb(this.c[i] & 0xffffff), em = this.e[i]; const base = [p[0] + (n[0] > 0 ? 1 : 0), p[1] + (n[1] > 0 ? 1 : 0), p[2] + (n[2] > 0 ? 1 : 0)];
        for (const [aa, bb, qq] of [[0, 0, 0], [L, 0, 1], [L, 1, 2], [0, 1, 3]]) { P.push((base[0] + u[0] * aa + v[0] * bb - ox) * s, (base[1] + u[1] * aa + v[1] * bb - oy) * s, (base[2] + u[2] * aa + v[2] * bb - oz) * s); N.push(n[0] * 127, n[1] * 127, n[2] * 127); const A = AO[q[qq]]; C.push(...col, em ? 129 + (em >> 1) * 0.99 : A * 127); }
        if (q[0] + q[2] >= q[1] + q[3]) I.push(o, o + 1, o + 2, o, o + 2, o + 3); else I.push(o + 1, o + 2, o + 3, o + 1, o + 3, o); a += L;
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Int8BufferAttribute(N, 3, true)); g.setAttribute('aCol', new THREE.Uint8BufferAttribute(C, 4, true)); g.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
  }
}
/** Gölge düşüren voksel parça */
export function part(geo, mat, x = 0, y = 0, z = 0, parent = null) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.layers.enable(1); parent?.add(m); return m; }
export function joint(x, y, z, parent) { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; }
