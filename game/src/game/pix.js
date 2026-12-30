// Piksel ressamı: çokgen ve küreleri sol üstten gelen ışıkla pahlayarak küçük bir ızgaraya boyar.
const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b), f = (i) => Math.max(0, Math.min(255, Math.round(A[i] + (B[i] - A[i]) * t))); return (f(0) << 16) | (f(1) << 8) | f(2); };
/** Paletten ton: 0 koyu, 1 açık. Sekiz basamağa yuvarlanır, piksel sanatı düz kalır. */
export const tone = (R, v) => { v = Math.round(Math.max(0, Math.min(1, v)) * 8) / 8 * (R.length - 1); const i = Math.min(R.length - 2, Math.floor(v)); return mix(R[i], R[i + 1], v - i); };
const LX = -0.6, LY = -0.8;
export class Pix {
  constructor(n = 32, m = n) { this.n = n; this.h = m; this.a = new Int32Array(n * m).fill(-1); this.g = new Uint8Array(n * m); this.o = new Uint8Array(n * m); }
  px(x, y, c, e = 0) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= this.n || y >= this.h) return this; const i = y * this.n + x; this.a[i] = c; this.g[i] = c < 0 ? 0 : e; return this; }
  dots(c, e, ...L) { for (const [x, y] of L) this.px(x, y, c, e); return this; }
  /** Çokgen. R: palet ya da düz renk. b: pah kalınlığı, k: gövde tonu, e: ışır */
  poly(L, R, { b = 1.5, k = 0.5, e = 0, on = 0 } = {}) {
    const flat = typeof R === 'number', E = []; let area = 0; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length]; area += p[0] * q[1] - q[0] * p[1]; } const w = area > 0 ? 1 : -1;
    for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; E.push([p[0], p[1], dx, dy, l * l, (dy / l) * w * LX + (-dx / l) * w * LY]); }
    const X = L.map((p) => p[0]), Y = L.map((p) => p[1]), x0 = Math.max(0, Math.floor(Math.min(...X))), x1 = Math.min(this.n - 1, Math.ceil(Math.max(...X))), y0 = Math.max(0, Math.floor(Math.min(...Y))), y1 = Math.min(this.h - 1, Math.ceil(Math.max(...Y))), S = (x1 - x0 + y1 - y0) || 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = x + 0.5, v = y + 0.5; let inn = false, D = 1e9, f = 0; for (const [ax, ay, dx, dy, l2, n] of E) { if ((ay > v) !== (ay + dy > v) && u < ax + dx * (v - ay) / dy) inn = !inn; const t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - ay) * dy) / l2)), d = Math.hypot(u - ax - dx * t, v - ay - dy * t); if (d < D - 1e-6) { D = d; f = n; } }
      if (!inn || (on && this.a[y * this.n + x] < 0)) continue; this.px(x, y, flat ? R : tone(R, D < b ? k + f * 0.45 : k + 0.1 - 0.2 * (x - x0 + y - y0) / S), e);
    } return this;
  }
  /** Küre ya da elips */
  ball(cx, cy, rx, ry, R, { e = 0, s = 1 } = {}) { const flat = typeof R === 'number'; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, q = u * u + v * v; if (q > 1) continue; const z = Math.sqrt(1 - q), l = u * -0.5 + v * -0.62 + z * 0.6; this.px(x, y, flat ? R : tone(R, 0.24 + l * 0.72 * s), e); } return this; }
  /** Ucu yuvarlak olmayan kalın çizgi */
  bar(x0, y0, x1, y1, w, R, o) { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, a = -dy / l * w / 2, b = dx / l * w / 2; return this.poly([[x0 + a, y0 + b], [x1 + a, y1 + b], [x1 - a, y1 - b], [x0 - a, y0 - b]], R, { b: Math.max(0.6, w * 0.34), ...o }); }
  arc(cx, cy, r, w, a0, a1, R, o) { const L = [], M = 14; for (let i = 0; i <= M; i++) { const a = a0 + (a1 - a0) * i / M; L.push([cx + Math.cos(a) * (r + w / 2), cy + Math.sin(a) * (r + w / 2)]); } for (let i = M; i >= 0; i--) { const a = a0 + (a1 - a0) * i / M; L.push([cx + Math.cos(a) * (r - w / 2), cy + Math.sin(a) * (r - w / 2)]); } return this.poly(L, R, o); }
  /** Alet ekseni: s sap boyunca sol alttan sağ üste, p ona dik (sol üst artı) */
  at(s, p) { return [4 + (s - p) * 0.7071, 28 - (s + p) * 0.7071]; }
  q(L, R, o) { return this.poly(L.map((a) => this.at(...a)), R, o); }
  qb(s, p, r, R, o) { const [x, y] = this.at(s, p); return this.ball(x, y, r, r, R, o); }
  qd(c, e, ...L) { for (const a of L) this.px(...this.at(...a), c, e); return this; }
  /** Dış çizgi: komşu pikselin koyusu, düz siyah değil */
  out(k = 0.72) { const { n, h } = this, s = this.a.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (s[i] >= 0) continue; for (const [a, b] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= n || Y >= h || s[Y * n + X] < 0) continue; this.a[i] = mix(s[Y * n + X], 0x0b0e12, k); this.o[i] = 1; break; } } return this; }
  canvas() { const c = document.createElement('canvas'); c.width = this.n; c.height = this.h; const g = c.getContext('2d'), m = g.createImageData(this.n, this.h); for (let i = 0; i < this.a.length; i++) if (this.a[i] >= 0) { m.data[i * 4] = this.a[i] >> 16; m.data[i * 4 + 1] = (this.a[i] >> 8) & 255; m.data[i * 4 + 2] = this.a[i] & 255; m.data[i * 4 + 3] = 255; } g.putImageData(m, 0, 0); return c; }
}
