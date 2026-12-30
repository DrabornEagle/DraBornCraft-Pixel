// Kaba yükseklik ızgarasından ufuk yüzeyi üretir. İşçide de ana iş parçacığında da çalışır, three.js'e dokunmaz.
import { SEA } from './const.js';
export function reliefArrays({ nx, nz, step, hs, cs, x0, z0 }) {
  let cap = nx * nz * 2 + 64, n = 0; let P = new Float32Array(cap * 12), N = new Int8Array(cap * 12), C = new Uint8Array(cap * 12); const at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= nz ? 0 : hs[j * nx + i]);
  const quad = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nX, nY, nZ, r, g, b) => {
    if (n >= cap) { cap *= 2; const p = new Float32Array(cap * 12), q = new Int8Array(cap * 12), c = new Uint8Array(cap * 12); p.set(P); q.set(N); c.set(C); P = p; N = q; C = c; }
    const o = n++ * 12; P[o] = ax; P[o + 1] = ay; P[o + 2] = az; P[o + 3] = bx; P[o + 4] = by; P[o + 5] = bz; P[o + 6] = cx; P[o + 7] = cy; P[o + 8] = cz; P[o + 9] = dx; P[o + 10] = dy; P[o + 11] = dz; for (let k = o; k < o + 12; k += 3) { N[k] = nX; N[k + 1] = nY; N[k + 2] = nZ; C[k] = r; C[k + 1] = g; C[k + 2] = b; } };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx;) {
    const o = j * nx + i, y = hs[o]; if (!y) { i++; continue; } const r = cs[o * 3], g = cs[o * 3 + 1], b = cs[o * 3 + 2], X = x0 + i * step, Z = z0 + j * step; let w = 1; if (y === SEA) while (i + w < nx && hs[o + w] === SEA && at(i + w, j - 1) >= SEA && at(i + w, j + 1) >= SEA && w < 40 && Math.abs(cs[(o + w) * 3 + 2] - b) < 40) w++; const X1 = X + step * w, Z1 = Z + step, t = y + 1, k = 0.72;
    quad(X, t, Z1, X1, t, Z1, X1, t, Z, X, t, Z, 0, 127, 0, r, g, b); let h = at(i + w, j); const f = (q) => q + (q ? 1 : 0);
    if (h < y) quad(X1, f(h), Z1, X1, f(h), Z, X1, t, Z, X1, t, Z1, 127, 0, 0, r * k, g * k, b * k); h = at(i - 1, j); if (h < y) quad(X, f(h), Z, X, f(h), Z1, X, t, Z1, X, t, Z, -127, 0, 0, r * k, g * k, b * k);
    h = at(i, j + 1); if (h < y) quad(X, f(h), Z1, X1, f(h), Z1, X1, t, Z1, X, t, Z1, 0, 0, 127, r * k, g * k, b * k); h = at(i, j - 1); if (h < y) quad(X1, f(h), Z, X, f(h), Z, X, t, Z, X1, t, Z, 0, 0, -127, r * k, g * k, b * k); i += w;
  }
  const I = n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6); for (let i = 0; i < n; i++) { const v = i * 4, o = i * 6; I[o] = v; I[o + 1] = v + 1; I[o + 2] = v + 2; I[o + 3] = v; I[o + 4] = v + 2; I[o + 5] = v + 3; } return { P: P.slice(0, n * 12), N: N.slice(0, n * 12), C: C.slice(0, n * 12), I };
}
