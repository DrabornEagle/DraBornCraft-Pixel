// Canavar iskeletlerinin ortak parçaları: önbellek, doku, dört ayaklı ve iki ayaklı kurulum.
import * as THREE from 'three';
import { Vox, part, joint, shade } from './vox.js';
import { clamp, hash3 } from '../core/util.js';

export const S = 1 / 16; const mem = new Map(); export const memo = (k, f) => { if (!mem.has(k)) mem.set(k, f()); return mem.get(k); };
export const g = (c, k = 0.12, s = 0) => (x, y, z) => shade(c, 1 - k + hash3(x, y, z, s) * k * 2);
export const eyes = (v, y, z, x0, x1, c = 0x1a1a22, e = 0, h = 2) => { for (const x of [x0, x1]) for (let i = 0; i < h; i++) v.set(x, y + i, z, c, e); };
/** Dört ayaklı iskelet */
export function quad(m, { legs, body, head, tail, hw, hl, lh, hp }) {
  const r = new THREE.Group(), b = joint(0, lh * S, 0, r); part(body, m, 0, 0, 0, b); const L = []; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const j = joint(sx * hw * S, lh * S, sz * hl * S, r); part(legs, m, 0, 0, 0, j); L.push(j); }
  const H = joint(0, (lh + hp[0]) * S, hp[1] * S, r); part(head, m, 0, 0, 0, H); let T = null; if (tail) { T = joint(0, (lh + tail[1]) * S, tail[2] * S, r); part(tail[0], m, 0, 0, 0, T); }
  return { root: r, H, up(t, s) { const w = s.walk, a = clamp(s.speed / 3, 0, 1) * 0.8; L[0].rotation.x = L[3].rotation.x = Math.sin(w) * a; L[1].rotation.x = L[2].rotation.x = -Math.sin(w) * a; b.position.y = lh * S + Math.abs(Math.cos(w)) * a * 0.04; H.rotation.x = Math.sin(t * 1.4) * 0.06 + (s.graze ? 0.75 : 0) - s.atk * 0.5; H.rotation.y = s.look || 0; H.position.z = hp[1] * S - s.atk * 0.25; if (T) T.rotation.y = Math.sin(t * 6) * 0.35; } };
}
export const legGeo = (k, w, h, c, c2) => memo(k, () => { const v = new Vox(w, h, w); v.box(0, 0, 0, w - 1, h - 1, w - 1, (x, y, z) => shade(y < 2 ? c2 : c, 0.9 + hash3(x, y, z) * 0.2)); return v.geo(S, w / 2, h, w / 2); });
/** İki ayaklı iskelet. up(t, s, k): k.arms kolların bekleyiş açısı, k.lean öne eğim, k.lift vuruşta kalkış */
export function biped(m, { legs, body, head, arm, arm2, hip, hw, sh, hp, k = {} }) {
  const r = new THREE.Group(), L = [-1, 1].map((s) => { const j = joint(s * hw * S, hip * S, 0, r); part(legs, m, 0, 0, 0, j); return j; }); const b = joint(0, hip * S, 0, r); part(body, m, 0, 0, 0, b); const H = joint(0, hp[0] * S, hp[1] * S, b); part(head, m, 0, 0, 0, H);
  const A = [-1, 1].map((s) => { const j = joint(s * sh[0] * S, sh[1] * S, (sh[2] || 0) * S, b); part(s < 0 ? arm2 || arm : arm, m, 0, 0, 0, j); return j; });
  return { root: r, b, H, A, L, up(t, s) { const w = s.walk * 1.25, a = clamp(s.speed / 2.6, 0, 1), sn = Math.sin(w); L[0].rotation.x = sn * a * 0.75; L[1].rotation.x = -sn * a * 0.75; b.position.y = hip * S + Math.abs(Math.cos(w)) * a * 0.05; b.rotation.x = -(k.lean ?? 0.08) - s.atk * 0.28; b.rotation.z = sn * a * (k.sway ?? 0.05); b.rotation.y = -sn * a * 0.1; H.rotation.x = (k.lean ?? 0.08) * 0.8 + Math.sin(t * 1.3) * 0.05; H.rotation.z = Math.sin(t * 0.9) * (k.loll ?? 0.03); const q = k.arms ?? [0.1, 0.1], lf = k.lift ?? 1.9; A[0].rotation.x = q[0] + (k.stiff ? Math.sin(t * 1.7) * 0.08 : -sn * a * 0.6) + s.atk * (lf - q[0] * 0.5); A[1].rotation.x = q[1] + (k.stiff ? Math.sin(t * 1.7 + 1.4) * 0.08 : sn * a * 0.6) + s.atk * (lf - q[1] * 0.5); A[0].rotation.z = -(k.out ?? 0.08); A[1].rotation.z = k.out ?? 0.08; k.more?.(t, s, this); } };
}
