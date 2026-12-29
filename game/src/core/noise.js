import { rng } from './util.js';
/** Tohumlu 2B/3B gradyan gürültüsü (Perlin türevi). */
export class Noise {
  constructor(seed) {
    const r = rng(seed); const p = new Uint8Array(256); for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = p[i]; p[i] = p[j]; p[j] = t; }
    this.p = new Uint8Array(512); for (let i = 0; i < 512; i++) this.p[i] = p[i & 255];
  }
  n2(x, y) {
    const p = this.p; let X = Math.floor(x), Y = Math.floor(y); const fx = x - X, fy = y - Y; X &= 255; Y &= 255;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const g = (h, a, b) => { switch (h & 7) { case 0: return a + b; case 1: return a - b; case 2: return -a + b; case 3: return -a - b; case 4: return a * 1.414; case 5: return -a * 1.414; case 6: return b * 1.414; default: return -b * 1.414; } };
    const A = p[X] + Y, B = p[X + 1] + Y;
    const a = g(p[A], fx, fy), b = g(p[B], fx - 1, fy), c = g(p[A + 1], fx, fy - 1), d = g(p[B + 1], fx - 1, fy - 1);
    const l = a + (b - a) * u; return (l + (c + (d - c) * u - l) * v) * 0.75;
  }
  n3(x, y, z) {
    const p = this.p; let X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); const fx = x - X, fy = y - Y, fz = z - Z; X &= 255; Y &= 255; Z &= 255;
    const f = (t) => t * t * t * (t * (t * 6 - 15) + 10); const u = f(fx), v = f(fy), w = f(fz);
    const g = (h, a, b, c) => { h &= 15; const q = h < 8 ? a : b, r = h < 4 ? b : h === 12 || h === 14 ? a : c; return ((h & 1) ? -q : q) + ((h & 2) ? -r : r); };
    const A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z; const L = (a, b, t) => a + (b - a) * t;
    return L(L(L(g(p[AA], fx, fy, fz), g(p[BA], fx - 1, fy, fz), u), L(g(p[AB], fx, fy - 1, fz), g(p[BB], fx - 1, fy - 1, fz), u), v),
      L(L(g(p[AA + 1], fx, fy, fz - 1), g(p[BA + 1], fx - 1, fy, fz - 1), u), L(g(p[AB + 1], fx, fy - 1, fz - 1), g(p[BB + 1], fx - 1, fy - 1, fz - 1), u), v), w);
  }
  fbm(x, y, o = 4, g = 0.5) { let s = 0, a = 1, t = 0; for (let i = 0; i < o; i++) { s += this.n2(x, y) * a; t += a; a *= g; x = x * 2.03 + 17.7; y = y * 2.03 - 9.2; } return s / t; }
  ridge(x, y, o = 4) { let s = 0, a = 1, t = 0; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(this.n2(x, y)) * 1.7; s += n * n * a; t += a; a *= 0.5; x = x * 2.1 + 3.1; y = y * 2.1 + 7.3; } return s / t; }
}
