// Başın izini süren gövde: Şahmeran ve Tengiz'in ortak omurgası.
import { THREE, clamp, lerp } from './base.js';
const P = new THREE.Vector3();
export class Chain {
  /** segs: halka modelleri (baştan kuyruğa), gap: halka aralığı, first: başla ilk halka arası */
  constructor(segs, gap, first = 1.2, thin = 0.7) { this.s = segs; this.gap = gap; this.first = first; this.thin = thin; this.tr = []; }
  reset() { this.tr = []; }
  at(i) { return this.first + i * this.gap * lerp(1, this.thin, i / this.s.length); }
  update(x, y, z, t, sway = 0.06) {
    const H = new THREE.Vector3(x, y, z), T = this.tr, N = this.s.length; if (!T.length || T[0].distanceTo(H) > 0.18) { T.unshift(H); const max = Math.ceil(this.at(N) / 0.18) + 30; if (T.length > max) T.length = max; }
    let d = H.distanceTo(T[0]), i = 0, prev = H; for (let k = 0; k < T.length && i < N; k++) { const a = k ? T[k - 1] : H, sl = a.distanceTo(T[k]) || 1e-3; if (k) d += sl; while (i < N && d >= this.at(i)) { const q = this.s[i], f = clamp((d - this.at(i)) / sl); P.copy(T[k]).lerp(a, f); q.position.copy(P); q.position.y += Math.sin(t * 3 + i * 0.7) * sway; q.up.set(0, 1, 0.001); const L = prev.distanceTo(q.position); if (L > 1e-3) { q.lookAt(q.position.x * 2 - prev.x, q.position.y * 2 - prev.y, q.position.z * 2 - prev.z); q.rotateY(Math.PI); } prev = q.position.clone(); i++; } }
    const e = T[T.length - 1] || H; for (; i < N; i++) { this.s[i].position.set(e.x, e.y - 0.35 * (i % 5), e.z); } for (const q of this.s) q.updateMatrixWorld(true);
  }
}
