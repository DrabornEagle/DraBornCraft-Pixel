// Yol göstericinin aklı: sıradaki adımı bulan ve yürünebilir yol arayan saf işlevler (ekran gerekmez).
import { ITEMS, RECIPES, ANY, TIERS } from './items.js';

/** Doğadan toplananlar: nereden (b: blok anahtarları), en az hangi kazma (t), nasıl. */
export const SRC = {
  LOG: { b: ANY.LOG, n: 'Ağaç', h: 'Gövdesine basılı tut.', biome: 0 },
  ROCK: { b: ['STONE', 'COBBLE', 'BASALT', 'INKSTONE', 'CLOUDSTONE', 'REDROCK', 'MOSS_STONE'], t: 1, n: 'Taş', h: 'Kazmanla kaz.' },
  coal: { b: ['COAL_ORE'], t: 1, n: 'Kömür damarı', h: 'Taşın içinde olur. 2D’de parlar.' },
  raw_copper: { b: ['COPPER_ORE'], t: 1, n: 'Bakır damarı', h: 'Taşın içinde olur. 2D’de parlar.' },
  raw_iron: { b: ['IRON_ORE'], t: 2, n: 'Demir damarı', h: 'Derinde ve mağaralarda olur.' },
  ember: { b: ['EMBER_ORE'], t: 3, n: 'Kor damarı', h: 'Küllü diyarda, yanardağın çevresinde olur.', biome: 4 },
  crystal: { b: ['CRYSTAL_ORE'], t: 4, n: 'Kristal damarı', h: 'Çok derinde olur.' },
  fiber: { b: ['TALLGRASS', 'FERN', 'REEDS', 'INKGRASS_T', 'SKYGRASS_T', 'SWAMPGRASS_T'], n: 'Uzun ot', h: 'Biç, lif düşer.', biome: 0 },
  SAND: { b: ['SAND'], n: 'Kum', h: 'Kürekle hızlı kazılır.' }, CLAY: { b: ['CLAY'], n: 'Kil', h: 'Kürekle hızlı kazılır.' },
  essence: { hunt: 1, h: 'Gece canavarlarından düşer.' }, feather: { hunt: 1, h: 'Kuşlardan düşer.' }, hide: { hunt: 1, h: 'Geyik ve kurtlardan düşer.' },
};
export const STATION = { workbench: 'WORKBENCH', furnace: 'FURNACE', anvil: 'RUNE_ANVIL' };
const PICK = TIERS.map(([id]) => id + '_pick');

/**
 * id eşyasından n tane için şimdi ne yapılmalı? Hepsi varsa null.
 * bag.count(id) sayar; ctx: {pick: elindeki en iyi kazma, near(use): yanında mı, known(use): dünyada kurulu mu}
 */
export function step(bag, id, n, ctx, seen = []) {
  const have = bag.count(id); if (have >= n) return null; if (seen.includes(id)) return { do: 'find', id }; const sn = [...seen, id];
  const s = SRC[id]; if (s) { if (s.hunt) return { do: 'hunt', id, n, have, src: s }; if ((s.t || 0) > ctx.pick) { const q = step(bag, PICK[s.t - 1], 1, ctx, sn); if (q) return q; } return { do: 'gather', id, n, have, src: s }; }
  const ids = ANY[id] || [id]; const r = RECIPES.find((q) => ids.includes(q.out)); if (!r) return { do: 'find', id, n, have };
  const times = Math.ceil((n - have) / r.n); for (const [k, q] of Object.entries(r.need)) { const w = step(bag, k, q * times, ctx, sn); if (w) return w; }
  if (r.at && !ctx.near(r.at)) { if (ctx.known(r.at)) return { do: 'goto', use: r.at, out: r.out }; const st = STATION[r.at]; return step(bag, st, 1, ctx, sn) || { do: 'place', id: st, out: r.out }; }
  return { do: 'craft', out: r.out, rec: r };
}
export const bestPick = (bag) => { let t = 0; for (const q of bag.s) { const it = q && ITEMS[q.id]; if (it?.tool === 'pick') t = Math.max(t, it.tier || 0); } return t; };

/**
 * Yürünebilir yol (A*). Kare kare ilerletilir: run(n) bitince true döner, sonuç path: [[x, y, z], …].
 * w: {solid(x,y,z), liquid(x,y,z): 0 yok, 1 su, 2 lav}. lane verilirse yalnız o şeritte arar (2B).
 */
export class Route {
  constructor(w, from, to, { r = 26, lane = null, max = 1100 } = {}) {
    this.w = w; this.r = r; this.lane = lane; this.max = max; this.sx = Math.floor(from[0]); this.sz = lane ?? Math.floor(from[2]); this.tx = Math.floor(to[0]); this.ty = to[1]; this.tz = lane ?? Math.floor(to[2]); this.heap = []; this.seen = new Map(); this.path = null; this.n = 0;
    let y = Math.floor(from[1] + 0.2); for (let k = 0; k < 14 && !this.floor(this.sx, y, this.sz); k++) y--; const a = { x: this.sx, y, z: this.sz, g: 0, h: this.dist(this.sx, this.sz), p: null }; this.best = a; this.h0 = a.h; this.push(a); this.seen.set(this.key(a.x, a.y, a.z), 0);
  }
  key(x, y, z) { return ((x - this.sx + 64) << 14) | ((z - this.sz + 64) << 7) | (y & 127); }
  dist(x, z) { const a = Math.abs(x - this.tx), b = Math.abs(z - this.tz); return Math.max(a, b) + 0.41 * Math.min(a, b); }
  free(x, y, z) { return !this.w.solid(x, y, z) && !this.w.solid(x, y + 1, z); }
  floor(x, y, z) { return this.w.solid(x, y - 1, z) || this.w.liquid(x, y - 1, z) === 1; }
  push(q) { q.f = q.g + q.h * 1.15; const H = this.heap; let i = H.push(q) - 1; while (i > 0) { const p = (i - 1) >> 1; if (H[p].f <= H[i].f) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }
  pop() { const H = this.heap, t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let a = i * 2 + 1; if (a >= H.length) break; if (a + 1 < H.length && H[a + 1].f < H[a].f) a++; if (H[i].f <= H[a].f) break; [H[a], H[i]] = [H[i], H[a]]; i = a; } } return t; }
  /** komşu sütunda ayak basılacak yükseklik; yoksa -1 */
  next(x, y, z, cx, cz) {
    if (this.free(x, y, z)) { for (let d = 0; d <= 5; d++) { if (this.w.liquid(x, y - d, z) === 2 || this.w.liquid(x, y - d - 1, z) === 2) return -1; if (this.floor(x, y - d, z)) return y - d; } return -1; }
    return this.free(x, y + 1, z) && !this.w.solid(cx, y + 2, cz) && this.floor(x, y + 1, z) ? y + 1 : -1;
  }
  run(steps = 160) {
    const D = this.lane !== null ? [[1, 0], [-1, 0]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (steps-- > 0) {
      const q = this.heap.length ? this.pop() : null; if (!q || ++this.n > this.max) return this.end(this.best); if (q.g > this.seen.get(this.key(q.x, q.y, q.z))) continue; if (q.h < this.best.h - 0.01) this.best = q; if (q.h < 1.5 && Math.abs(q.y - this.ty) < 5) return this.end(q); if (Math.max(Math.abs(q.x - this.sx), Math.abs(q.z - this.sz)) >= this.r) return this.end(q);
      for (const [dx, dz] of D) { const x = q.x + dx, z = q.z + dz; if (dx && dz && !(this.free(q.x + dx, q.y, q.z) && this.free(q.x, q.y, q.z + dz))) continue; const y = this.next(x, q.y, z, q.x, q.z); if (y < 1) continue; const c = (dx && dz ? 1.41 : 1) + (y > q.y ? 0.5 : (q.y - y) * 0.25) + (this.w.liquid(x, y - 1, z) || this.w.liquid(x, y, z) ? 2.2 : 0); const g = q.g + c, k = this.key(x, y, z); if (g >= (this.seen.get(k) ?? 1e9)) continue; this.seen.set(k, g); this.push({ x, y, z, g, h: this.dist(x, z), p: q }); }
    }
    return false;
  }
  end(q) { const P = []; for (let a = q; a; a = a.p) P.push([a.x + 0.5, a.y, a.z + 0.5]); P.reverse(); this.path = this.h0 - q.h > 1.5 || q.h < 1.5 ? P : []; this.full = q.h < 1.5; return true; }
}
