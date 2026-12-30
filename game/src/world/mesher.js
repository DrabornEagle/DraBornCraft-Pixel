// Işık yayılımı + açgözlü (greedy) yüzey birleştirme. İşçi içinde çalışır.
import { CS, H } from './const.js';
import { BLOCKS, isOpaque, lightOf, shapeOf, isLeaf, SHAPE, B } from './blocks.js';

const P = 46, OFF = 15;                 // 3x3 parçanın ortasına ±15 blok pay
const vol = new Uint8Array(P * P * H), sky = new Uint8Array(P * P * H), blk = new Uint8Array(P * P * H);
const q = new Int32Array(P * P * H * 2);
const vi = (x, y, z) => y * P * P + z * P + x;
const NB = [1, -1, P, -P, P * P, -P * P];

export class QuadBuf {
  constructor(n = 4096) { this.cap = n; this.n = 0; this.pos = new Int16Array(n * 16); this.info = new Uint8Array(n * 16); }
  grow() { const c = this.cap * 2; const a = new Int16Array(c * 16); a.set(this.pos); this.pos = a; const b = new Uint8Array(c * 16); b.set(this.info); this.info = b; this.cap = c; }
  // köşeler 1/16 blok; ao/sky/blk köşe başına
  quad(v, w, layer, s, b, ao) {
    if (this.n >= this.cap) this.grow();
    const flip = ao[0] + ao[2] < ao[1] + ao[3]; const o = this.n * 16;
    for (let k = 0; k < 4; k++) { const c = flip ? (k + 1) & 3 : k; const p = o + k * 4; this.pos[p] = v[c * 3]; this.pos[p + 1] = v[c * 3 + 1]; this.pos[p + 2] = v[c * 3 + 2]; this.pos[p + 3] = w; this.info[p] = layer; this.info[p + 1] = s[c]; this.info[p + 2] = b[c]; this.info[p + 3] = ao[c] * 85; }
    this.n++;
  }
  done() { return this.n ? { pos: this.pos.slice(0, this.n * 16), info: this.info.slice(0, this.n * 16), n: this.n } : null; }
}

/** Tek çizimlik paket. Sıra: ışık gören yüzler, bitkiler, zifiri karanlık yüzler. Gölge yalnız ilkini, uzak parça ilk ikisini çizer. */
function pack(solid, flora) {
  const n = solid.n + flora.n; if (!n) return null; const pos = new Int16Array(n * 16), info = new Uint8Array(n * 16); let o = 0, y0 = 1e4, y1 = -1; const put = (B, i) => { pos.set(B.pos.subarray(i * 16, i * 16 + 16), o * 16); info.set(B.info.subarray(i * 16, i * 16 + 16), o * 16); o++; };
  const dark = []; for (let i = 0; i < solid.n; i++) { const p = i * 16, I = solid.info; if (I[p + 1] | I[p + 2] | I[p + 5] | I[p + 6] | I[p + 9] | I[p + 10] | I[p + 13] | I[p + 14]) { put(solid, i); for (let k = 1; k < 16; k += 4) { const y = solid.pos[p + k]; if (y < y0) y0 = y; if (y > y1) y1 = y; } } else dark.push(i); }
  const lit = o; for (let i = 0; i < flora.n; i++) put(flora, i); const far = o; for (const i of dark) put(solid, i); return { pos, info, n, lit, far, y0: Math.min(y0, y1), y1: Math.max(y1, 0) + (flora.n ? 16 : 0) };
}

/** get(dx,dz) -> komşu parça blok dizisi */
export function meshChunk(get, realmSky = 15) {
  let maxY = 0;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const c = get(dx, dz); const x0 = Math.max(0, dx * CS + OFF), x1 = Math.min(P, dx * CS + OFF + CS), z0 = Math.max(0, dz * CS + OFF), z1 = Math.min(P, dz * CS + OFF + CS); const ax = x0 - (dx * CS + OFF), n = x1 - x0;
    for (let y = 0; y < H; y++) for (let z = z0; z < z1; z++) { const s = (y << 8) | ((z - (dz * CS + OFF)) << 4) | ax; vol.set(c.subarray(s, s + n), vi(x0, y, z)); }
    for (let i = c.length - 1; i > 0; i--) if (c[i]) { maxY = Math.max(maxY, i >> 8); break; }
  }
  maxY = Math.min(H - 1, maxY + 2);
  sky.fill(0); blk.fill(0);
  // gökyüzü ışığı
  let head = 0, tail = 0; const top = maxY;
  for (let y = maxY + 1; y < H; y++) sky.fill(realmSky, y * P * P, (y + 1) * P * P);
  for (let z = 0; z < P; z++) for (let x = 0; x < P; x++) {
    let l = realmSky; for (let y = top; y >= 0; y--) { const i = vi(x, y, z), b = vol[i]; if (isOpaque[b]) break; if (b === B.WATER) l = Math.max(0, l - 2); else if (isLeaf[b]) l = Math.max(0, l - 1); if (!l) break; sky[i] = l; }
  }
  for (let y = 0; y <= top; y++) for (let z = 1; z < P - 1; z++) for (let x = 1; x < P - 1; x++) { const i = vi(x, y, z), l = sky[i]; if (l > 1) { if ((sky[i + 1] < l - 1 && !isOpaque[vol[i + 1]]) || (sky[i - 1] < l - 1 && !isOpaque[vol[i - 1]]) || (sky[i + P] < l - 1 && !isOpaque[vol[i + P]]) || (sky[i - P] < l - 1 && !isOpaque[vol[i - P]])) q[tail++] = i; } }
  const spread = (L) => {
    while (head < tail) { const i = q[head++], l = L[i] - 1; if (l <= 0) continue; const y = (i / (P * P)) | 0, z = ((i - y * P * P) / P) | 0, x = i - y * P * P - z * P;
      if (x < P - 1) push(L, i + 1, l); if (x > 0) push(L, i - 1, l); if (z < P - 1) push(L, i + P, l); if (z > 0) push(L, i - P, l); if (y < H - 1) push(L, i + P * P, l); if (y > 0) push(L, i - P * P, l); }
  };
  const push = (L, j, l) => { const b = vol[j]; if (L[j] < l && !isOpaque[b]) { L[j] = l; if (tail < q.length) q[tail++] = j; } };
  spread(sky); head = tail = 0;
  for (let i = 0, e = (top + 1) * P * P; i < e; i++) { const l = lightOf[vol[i]]; if (l) { blk[i] = l; q[tail++] = i; } }
  spread(blk);

  // ---- yüzeyler ----
  const solid = new QuadBuf(), flora = new QuadBuf(512), water = new QuadBuf(512);
  const V = new Int16Array(12), S = [0, 0, 0, 0], K = [0, 0, 0, 0], A = [3, 3, 3, 3];
  const DIRS = [ // normal, u, v eksenleri; köşe sırası dışarıdan saat yönü tersi
    { n: [1, 0, 0], u: 2, v: 1, f: 1, flip: true }, { n: [-1, 0, 0], u: 2, v: 1, f: 0, flip: false },
    { n: [0, 1, 0], u: 0, v: 2, f: 1, flip: true }, { n: [0, -1, 0], u: 0, v: 2, f: 0, flip: false },
    { n: [0, 0, 1], u: 0, v: 1, f: 1, flip: false }, { n: [0, 0, -1], u: 0, v: 1, f: 0, flip: true }];
  const step = [1, P * P, P]; const LIM = [CS, maxY + 1, CS];
  const occ = (b) => isOpaque[b];
  const corner = (i, du, dv, k) => { // i: yüzün önündeki hücre
    const s1 = occ(vol[i + du]), s2 = occ(vol[i + dv]), c = s1 && s2 ? 1 : occ(vol[i + du + dv]);
    A[k] = 3 - s1 - s2 - c; let n = 1, sl = sky[i], bl = blk[i];
    if (!s1) { n++; sl += sky[i + du]; bl += blk[i + du]; } if (!s2) { n++; sl += sky[i + dv]; bl += blk[i + dv]; } if (!c) { n++; sl += sky[i + du + dv]; bl += blk[i + du + dv]; }
    S[k] = (sl / n) * 17; K[k] = (bl / n) * 17;
  };
  const mask = new Int32Array(CS * H); const mS = new Uint8Array(CS * H), mB = new Uint8Array(CS * H);
  for (let d = 0; d < 6; d++) {
    const D = DIRS[d], ax = d >> 1, U = LIM[D.u], VL = LIM[D.v], N = LIM[ax]; const du = step[D.u], dv = step[D.v], dn = step[ax] * (D.f ? 1 : -1);
    for (let s = 0; s < N; s++) {
      mask.fill(0, 0, U * VL); let any = false;
      for (let v = 0; v < VL; v++) for (let u = 0; u < U; u++) {
        const p = [0, 0, 0]; p[ax] = s; p[D.u] = u; p[D.v] = v; const i = vi(p[0] + OFF, p[1], p[2] + OFF), b = vol[i]; if (!b) continue; const sh = shapeOf[b]; if (sh !== 0) continue;
        if (p[1] === 0 && d === 3) continue; const o = p[1] === H - 1 && d === 2 ? 0 : vol[i + dn]; if (isOpaque[o]) continue; if (o === b && (!isLeaf[b] || ((p[0] + p[1] + p[2]) & 1))) continue;
        const bd = BLOCKS[b]; const layer = d === 2 ? bd.tex[0] : d === 3 ? bd.tex[2] : d === 4 ? bd.front : bd.tex[1]; const f = i + dn;
        if (f + P * P * 2 >= vol.length || p[1] === 0) { A.fill(3); S.fill(sky[f] * 17 || 0); K.fill(blk[f] * 17 || 0); }
        else { corner(f, -du, -dv, 0); corner(f, du, -dv, 1); corner(f, du, dv, 2); corner(f, -du, dv, 3); }
        const uni = A[0] === A[1] && A[1] === A[2] && A[2] === A[3] && (S[0] | 0) === (S[1] | 0) && (S[1] | 0) === (S[2] | 0) && (S[2] | 0) === (S[3] | 0) && (K[0] | 0) === (K[1] | 0) && (K[1] | 0) === (K[2] | 0) && (K[2] | 0) === (K[3] | 0);
        const sway = bd.sway ? 1 : 0;
        if (uni) { const m = v * U + u; mask[m] = 1 + layer + (A[0] << 8) + (sway << 10) + ((S[0] | 0) << 11) + ((K[0] | 0) << 19); any = true; } else emit(d, D, ax, s, u, v, 1, 1, layer, sway);
      }
      if (!any) continue;
      for (let v = 0; v < VL; v++) for (let u = 0; u < U;) {
        const m = mask[v * U + u]; if (!m) { u++; continue; } let w = 1; while (u + w < U && mask[v * U + u + w] === m) w++; let hh = 1; out: for (; v + hh < VL; hh++) for (let k = 0; k < w; k++) if (mask[(v + hh) * U + u + k] !== m) break out;
        for (let a = 0; a < hh; a++) for (let k = 0; k < w; k++) mask[(v + a) * U + u + k] = 0;
        const t = m - 1; A.fill((t >> 8) & 3); S.fill((t >> 11) & 255); K.fill((t >> 19) & 255); emit(d, D, ax, s, u, v, w, hh, t & 255, (t >> 10) & 1); u += w;
      }
    }
  }
  function emit(d, D, ax, s, u, v, w, hh, layer, sway) {
    const n = (s + D.f) * 16; const c = [[u, v], [u + w, v], [u + w, v + hh], [u, v + hh]];
    for (let k = 0; k < 4; k++) { const e = c[k]; V[k * 3 + ax] = n; V[k * 3 + D.u] = e[0] * 16; V[k * 3 + D.v] = e[1] * 16; }
    put(solid, d | (sway << 3), layer, D.flip);
  }
  function put(buf, w, layer, flip) {
    if (flip) { for (let k = 0; k < 3; k++) { const t = V[3 + k]; V[3 + k] = V[9 + k]; V[9 + k] = t; } let t = S[1]; S[1] = S[3]; S[3] = t; t = K[1]; K[1] = K[3]; K[3] = t; t = A[1]; A[1] = A[3]; A[3] = t; }
    buf.quad(V, w, layer, S, K, A);
  }
  // ---- özel şekiller ----
  for (let y = 0; y <= maxY && y < H - 1; y++) for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) {
    const i = vi(x + OFF, y, z + OFF), b = vol[i]; if (!b) continue; const sh = shapeOf[b]; if (sh === 0) continue; const bd = BLOCKS[b]; const s = sky[i] * 17, k = blk[i] * 17; const X = x * 16, Y = y * 16, Z = z * 16;
    if (sh === SHAPE.CROSS) {
      const off = b >= 51 && b <= 53 ? 0 : (((x * 7 + z * 13) % 5) - 2);
      for (const [x0, z0, x1, z1] of [[1, 1, 15, 15], [15, 1, 1, 15]]) for (const back of [0, 1]) { S.fill(s); K.fill(k); A[0] = A[1] = 2; A[2] = A[3] = 3; const a = back ? [x1, z1, x0, z0] : [x0, z0, x1, z1]; V.set([X + a[0] + off, Y, Z + a[1], X + a[2] + off, Y, Z + a[3], X + a[2] + off, Y + 16, Z + a[3], X + a[0] + off, Y + 16, Z + a[1]]); flora.quad(V, 6 | (back << 4) | (1 << 3), bd.tex[1], S, K, A); }
    } else if (sh === SHAPE.LIQUID) {
      const up = vol[i + P * P] === b; const h1 = up ? 16 : 14;
      for (let d = 0; d < 6; d++) { const D = DIRS[d], ax = d >> 1; const o = vol[i + step[ax] * (D.f ? 1 : -1)]; if (o === b || (d === 3 ? isOpaque[o] || y === 0 : d === 2 ? false : isOpaque[o])) continue; if (d === 2 && up) continue; const n = [x, y, z][ax] * 16 + (D.f ? (ax === 1 ? h1 : 16) : 0); const u0 = [X, Y, Z][D.u], v0 = [X, Y, Z][D.v]; const vh = D.v === 1 ? h1 : 16; const c = [[u0, v0], [u0 + 16, v0], [u0 + 16, v0 + vh], [u0, v0 + vh]]; for (let t = 0; t < 4; t++) { V[t * 3 + ax] = n; V[t * 3 + D.u] = c[t][0]; V[t * 3 + D.v] = c[t][1]; } S.fill(d === 2 ? sky[i + P * P] * 17 : s); K.fill(k); A.fill(3); put(b === B.LAVA ? solid : water, d, bd.tex[0], D.flip); }
    } else if (sh === SHAPE.BOX) {
      const [a0, b0, c0, a1, b1, c1] = bd.box; const lo = [X + a0, Y + b0, Z + c0], hi = [X + a1, Y + b1, Z + c1];
      for (let d = 0; d < 6; d++) { const D = DIRS[d], ax = d >> 1; const n = D.f ? hi[ax] : lo[ax]; const c = [[lo[D.u], lo[D.v]], [hi[D.u], lo[D.v]], [hi[D.u], hi[D.v]], [lo[D.u], hi[D.v]]]; for (let t = 0; t < 4; t++) { V[t * 3 + ax] = n; V[t * 3 + D.u] = c[t][0]; V[t * 3 + D.v] = c[t][1]; } S.fill(s); K.fill(k); A.fill(3); put(solid, d, d === 2 ? bd.tex[0] : d === 3 ? bd.tex[2] : d === 4 ? bd.front : bd.tex[1], D.flip); }
    }
  }
  // ana iş parçacığı için ışık kopyası
  const light = new Uint8Array(CS * CS * H);
  for (let y = 0; y < H; y++) for (let z = 0; z < CS; z++) { let a = vi(OFF, y, z + OFF), o = (y << 8) | (z << 4); for (let x = 0; x < CS; x++, a++, o++) light[o] = (sky[a] << 4) | blk[a]; }
  return { light, land: pack(solid, flora), water: water.done(), maxY };
}
