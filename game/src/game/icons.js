// 16x16 piksel simgeler: kodla çizilir, palet değiştirir, elde tutulurken voksele çevrilir.
import { BLOCKS, SHAPE } from '../world/blocks.js';
import { Vox, shade } from '../entity/vox.js';

export const PAL = {
  wood: [0x4e3018, 0x82522a, 0xad7a40, 0xd6ab6c], stone: [0x3b4350, 0x626c7a, 0x8d98a5, 0xbcc6cf], copper: [0x7a3418, 0xb85a2c, 0xe28a4c, 0xffc490], iron: [0x55606c, 0x8f9ba8, 0xc6ced6, 0xf6fafc], crystal: [0x105684, 0x1c94c8, 0x58ccf4, 0xd0f8ff], prism: [0x0e6a62, 0x2cc89c, 0xffcf62, 0xffffff],
  gold: [0x8a5210, 0xd08a20, 0xf6be48, 0xfff0a8], hide: [0x4c2e18, 0x7c4e2c, 0xa87444, 0xd0a070], ember: [0x7a1c08, 0xd8420e, 0xff8a28, 0xffe08a], frost: [0x2a5a90, 0x5a9cd8, 0xa4dcf8, 0xf4feff], leaf: [0x1c4a26, 0x34803c, 0x64b852, 0xb0e47c], ink: [0x0e1220, 0x222a3e, 0x46526c, 0xe6dab8], sand: [0x8a5e26, 0xc8944a, 0xecc888, 0xfff0c8], spore: [0x0e4a4a, 0x1c8480, 0x4cd8c0, 0xd0fff0], red: [0x5e1414, 0xa82a24, 0xe05440, 0xffa890], bone: [0x7c745e, 0xb8b094, 0xe0dac2, 0xfcfaf0], dusk: [0x1a1624, 0x3a2f40, 0xe04a5a, 0xffd2a0], green: [0x24502a, 0x3f8a46, 0x79c65c, 0xd0f490], blue: [0x1a3a6a, 0x2f6cb0, 0x62aee8, 0xcaeaff],
};
class Pix {
  constructor() { this.a = new Int32Array(256).fill(-1); this.g = new Uint8Array(256); }
  p(x, y, c, e = 0) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < 16 && y < 16) { this.a[y * 16 + x] = c; this.g[y * 16 + x] = e; } return this; }
  l(x0, y0, x1, y1, c, w = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let k = 0; k < w; k++) this.p(x + k, y, typeof c === 'function' ? c(i / n, k) : c); } return this; }
  r(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.p(x, y, typeof c === 'function' ? c(x, y) : c); return this; }
  e(cx, cy, rx, ry, P, e = 0) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const u = (x - cx) / rx, v = (y - cy) / ry, q = u * u + v * v; if (q > 1) continue; const s = -(u + v) * 0.6 + (1 - q) * 0.3; this.p(x, y, Array.isArray(P) ? P[s > 0.55 ? 3 : s > 0.05 ? 2 : 1] : P, e); } return this; }
  m(rows, map, ox = 0, oy = 0) { rows.forEach((r, y) => [...r].forEach((ch, x) => { const c = map[ch]; if (c !== undefined) this.p(ox + x, oy + y, c); })); return this; }
  out(c = 0x141821) { const s = [...this.a]; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (s[y * 16 + x] < 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < 16 && Y < 16 && s[Y * 16 + X] >= 0) { this.a[y * 16 + x] = c; break; } } return this; }
}
const stick = (P, W = PAL.wood) => P.l(3, 13, 10, 6, (t, k) => W[k ? 1 : 2], 2);
const D = {
  torch: (P) => { P.l(6, 14, 8, 7, (t, k) => PAL.wood[k ? 1 : 2], 2); P.r(7, 4, 9, 6, 0xffcf62).r(8, 2, 9, 5, 0xfff3bf).p(8, 1, 0xffcf62).p(6, 5, 0xff8a28).p(10, 4, 0xff8a28).p(7, 7, 0xff8a28).p(9, 7, 0xd8420e).p(6, 6, 0xff8a28); },
  pick: (P, M) => { stick(P); P.l(5, 2, 9, 3, (t) => M[3]).l(5, 3, 9, 4, M[2]).l(9, 3, 12, 6, (t, k) => M[k ? 2 : 3], 2).l(12, 6, 13, 10, (t, k) => M[k ? 1 : 2], 1).p(4, 3, M[1]).p(13, 11, M[1]).p(11, 7, M[1]).p(10, 5, M[1]).l(12, 7, 12, 9, M[1]); },
  axe: (P, M) => { P.l(3, 13, 12, 4, (t, k) => PAL.wood[k ? 1 : 2], 2); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const s = (x - 3 + 13 - y) / 1.414 - 9.7, p = (13 - y - x + 3) / 1.414; if (p > 5.6 - s * s * 0.07 || p < -1.9) continue; if (p > 0.4 ? Math.abs(s) < 1.5 + p * 0.42 : Math.abs(s) < 1.5) P.p(x, y, p > 4.3 ? M[3] : p > 2.6 ? M[2] : p > 0.4 ? M[1] : s > 0 ? M[1] : M[0]); } P.p(12, 4, PAL.wood[2]).p(13, 4, PAL.wood[1]); },
  shovel: (P, M) => { stick(P); P.m(['..33.', '.3322', '33222', '22221', '.211.'], { 1: M[1], 2: M[2], 3: M[3] }, 9, 1); },
  sword: (P, M) => { P.l(5, 10, 13, 2, (t, k) => M[k ? 1 : 3], 2).l(6, 10, 14, 2, M[2]).p(14, 1, M[3]).l(3, 8, 7, 12, PAL.gold[1]).l(3, 9, 6, 12, PAL.gold[2]).l(2, 13, 4, 11, (t, k) => PAL.wood[k ? 1 : 2], 2).p(1, 14, PAL.gold[2]).p(2, 14, PAL.gold[1]); },
  hammer: (P, M) => { stick(P, PAL.stone); P.r(5, 1, 14, 7, (x, y) => (x + y < 9 ? M[3] : x + y > 16 ? M[0] : (x + y) % 5 === 0 ? M[2] : M[1])).p(5, 1, -1).p(14, 7, -1); },
  spear: (P, M) => { P.l(2, 14, 10, 6, (t, k) => PAL.wood[k ? 1 : 2], 1).l(2, 13, 9, 6, PAL.wood[1]).m(['...33', '.3322', '3222.', '322..', '.1...'], { 1: PAL.red[2], 2: M[2], 3: M[3] }, 9, 1); },
  bow: (P, M) => { P.l(4, 2, 9, 3, M[2]).l(9, 3, 12, 6, M[2]).l(12, 6, 13, 11, M[2]).l(5, 1, 10, 2, M[3]).l(10, 3, 13, 6, M[1]).l(14, 7, 14, 11, M[1]).l(3, 3, 12, 12, 0xe8e4d6).p(3, 2, M[1]).p(13, 12, M[1]).r(11, 4, 12, 5, PAL.gold[2]); },
  staff: (P, M) => { stick(P, PAL.wood); P.e(11.5, 4, 3.3, 3.3, M, 1).p(8, 5, PAL.gold[2]).p(9, 7, PAL.gold[2]).p(11, 8, PAL.gold[1]).p(8, 3, PAL.gold[1]).p(10, 3, 0xffffff, 1); },
  brush: (P, M) => { P.l(2, 14, 9, 7, (t, k) => PAL.red[k ? 1 : 2], 2).l(8, 8, 9, 7, PAL.gold[2], 2).m(['....0', '..100', '.1100', '1110.', '.21..'], { 0: M[0], 1: M[1], 2: M[2] }, 10, 2).p(14, 1, M[0]); },
  helm: (P, M) => { P.r(4, 4, 11, 6, (x) => M[x < 7 ? 3 : x < 10 ? 2 : 1]).r(3, 6, 12, 9, (x) => M[x < 6 ? 3 : x < 10 ? 2 : 1]).r(3, 10, 5, 12, M[2]).r(10, 10, 12, 12, M[1]).r(7, 8, 8, 11, M[1]).r(5, 3, 10, 3, M[3]).r(4, 7, 11, 7, M[0]); },
  chest: (P, M) => { P.r(4, 5, 11, 13, (x) => M[x < 7 ? 3 : x < 10 ? 2 : 1]).r(2, 3, 5, 7, M[3]).r(10, 3, 13, 7, M[1]).r(6, 3, 9, 4, -1).r(4, 9, 11, 9, M[0]).r(7, 6, 8, 7, PAL.gold[2]); },
  boots: (P, M) => { for (const x of [3, 9]) { P.r(x, 4, x + 2, 11, (a) => M[a === x ? 3 : 2]).r(x, 11, x + 4, 13, (a, b) => M[b === 13 ? 0 : 1]).r(x, 6, x + 2, 6, M[0]); } },
  ingot: (P, M) => { P.m(['....33333.', '...333332.', '..3333321.', '.22222211.', '.2222211..', '.111111...'], { 1: M[1], 2: M[2], 3: M[3] }, 2, 5); },
  raw: (P, M) => { P.e(6, 9, 3.6, 3.4, M).e(10.5, 7, 3, 3, M).e(10, 11, 2.6, 2.2, M).p(5, 7, M[3]).p(10, 5, M[3]); },
  gem: (P, M) => { P.m(['...33...', '..3322..', '.333221.', '33322211', '33222111', '.322211.', '.322111.', '..3211..', '..2211..', '...21...'], { 1: M[1], 2: M[2], 3: M[3] }, 4, 3); },
  shard: (P, M) => { P.m(['......3.', '.....33.', '....332.', '3..3322.', '33.3221.', '3323221.', '.322221.', '.222211.', '..2211..', '...11...'], { 1: M[1], 2: M[2], 3: M[3] }, 4, 3); },
  heart: (P, M) => { P.m(['.33...22.', '3333.2222', '333322221', '333222221', '.3222211.', '..22211..', '...211...', '....1....'], { 1: M[1], 2: M[2], 3: M[3] }, 4, 4).p(5, 5, 0xffffff, 1).p(8, 7, PAL.gold[3], 1); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; P.p(8 + Math.cos(a) * 7, 8 + Math.sin(a) * 7, M[2], 1); } },
  berry: (P, M) => { P.e(5.5, 10, 2.6, 2.6, M).e(10.5, 10.5, 2.6, 2.6, M).e(8, 6.5, 2.6, 2.6, M).l(8, 3, 10, 1, PAL.leaf[1]).l(10, 2, 12, 3, PAL.leaf[2]).p(11, 1, PAL.leaf[3]); },
  meat: (P, M) => { P.e(7, 7, 5, 4.4, M).l(10, 10, 13, 13, PAL.bone[3], 2).p(14, 12, PAL.bone[2]).p(13, 14, PAL.bone[2]).p(5, 5, M[3]); },
  bread: (P, M) => { P.e(8, 9, 6.2, 3.8, M).l(5, 7, 6, 10, M[1]).l(8, 6, 9, 10, M[1]).l(11, 7, 12, 10, M[1]); },
  bowl: (P, M) => { P.e(8, 7, 5.6, 2.2, M).r(3, 8, 13, 9, PAL.wood[2]).r(4, 10, 12, 11, PAL.wood[1]).r(6, 12, 10, 12, PAL.wood[0]).p(6, 7, M[3]).p(9, 6, M[3]); },
  potion: (P, M) => { P.r(6, 2, 9, 2, PAL.wood[2]).r(7, 3, 8, 5, 0xd8eef2).e(7.5, 10, 4.6, 4.4, M, 0).p(5, 8, 0xffffff).p(5, 9, 0xe8fbff).r(6, 1, 9, 1, PAL.wood[1]); },
  arrow: (P, M) => { P.l(3, 12, 11, 4, PAL.wood[2]).m(['.33', '223', '12.'], { 1: M[1], 2: M[2], 3: M[3] }, 11, 2).p(2, 11, 0xe8e4d6).p(2, 13, 0xe8e4d6).p(4, 13, 0xe8e4d6).p(3, 11, 0xb8c0c8).p(4, 12, 0xb8c0c8); },
  stick: (P) => { P.l(3, 13, 12, 4, (t, k) => PAL.wood[k ? 1 : 2], 2); },
  fiber: (P, M) => { for (let i = 0; i < 5; i++) P.l(4 + i * 2, 13, 3 + i * 2.6 - (i & 1), 3 + (i & 1) * 2, M[1 + (i % 3)]); P.r(4, 9, 12, 9, PAL.sand[2]); },
  seeds: (P, M) => { for (const [x, y] of [[5, 6], [9, 5], [7, 9], [11, 9], [5, 11], [9, 12]]) P.p(x, y, M[3]).p(x + 1, y, M[2]).p(x, y + 1, M[1]); },
  wheat: (P, M) => { P.l(4, 14, 9, 5, PAL.leaf[1]).l(7, 14, 11, 6, PAL.leaf[2]); for (let i = 0; i < 4; i++) P.p(8 + i * 0.6, 5 - i, M[3]).p(10 + i * 0.5, 5 - i, M[2]).p(9, 3 + i, M[2]).p(12, 4 + i, M[1]).p(7, 3 + i, M[2]); },
  hidei: (P, M) => { P.m(['.22...22.', '222222222', '.2333332.', '.2333322.', '.2333222.', '222222222', '.11...11.'], { 1: M[1], 2: M[2], 3: M[3] }, 3, 4); },
  orb: (P, M) => { P.e(8, 8, 4.8, 4.8, M, 1).p(6, 6, 0xffffff, 1).p(7, 5, 0xffffff, 1); },
  feather: (P, M) => { P.l(3, 14, 12, 3, M[3]).l(5, 10, 11, 3, M[2], 3).l(6, 11, 12, 5, M[1], 2); },
  wing: (P, M) => { P.m(['2..........2', '32........21', '332..11..211', '3332111.2211', '.33322222211', '..332222211.', '...3.22.1...', '.....11.....'], { 1: M[1], 2: M[2], 3: M[3] }, 2, 4); },
  home: (P, M) => { P.e(8, 9, 5.6, 5, PAL.stone).m(['..3..', '.333.', '33333', '.222.', '.2.2.'], { 2: M[2], 3: M[3] }, 6, 6); },
  lantern: (P, M) => { P.l(6, 1, 9, 1, M[1]).p(5, 2, M[1]).p(10, 2, M[1]).r(4, 3, 11, 4, M[2]).r(4, 12, 11, 13, M[2]).r(5, 5, 10, 11, (x, y) => (x === 5 || x === 10 ? M[0] : 0xffe9a0)); for (let y = 6; y < 11; y++) for (let x = 6; x < 10; x++) P.p(x, y, Math.hypot(x - 7.5, y - 8.5) < 1.8 ? 0xffffff : 0xffd25a, 1); P.r(6, 14, 9, 14, M[1]); },
  crown: (P, M) => { P.m(['...33....', '..3223...', '3.3..3..3', '32.33.223', '322332223', '322222221', '111111111'], { 1: PAL.gold[1], 2: M[2], 3: M[3] }, 4, 4).p(8, 9, 0xff6a5a, 1).p(5, 9, PAL.gold[3], 1).p(11, 9, PAL.gold[3], 1).r(4, 11, 12, 12, PAL.gold[2]).p(7, 5, 0xffffff, 1).p(8, 5, 0xffffff, 1); },
  pearl: (P, M) => { P.m(['.1.......1.', '121.....121', '1221...1221', '.1222.2221.', '..1222221..'], { 1: M[1], 2: M[2] }, 3, 9).e(8, 7, 4.2, 4.2, [0x8fc8dc, 0xc8ecf4, 0xeafcff, 0xffffff], 1).p(6, 5, 0xffffff, 1); },
  charm: (P, M) => { P.l(3, 1, 7, 5, PAL.hide[2]).l(12, 1, 9, 5, PAL.hide[2]).e(8, 9.5, 4.8, 4.8, PAL.gold).e(8, 9.5, 3, 3, M, 1).p(7, 8, 0xffffff, 1); },
  trident: (P, M) => { P.l(2, 14, 9, 7, (t, k) => PAL.wood[k ? 1 : 2], 2).m(['..3..3', '.32.32', '32.32.', '.232..', '3222..', '.32...'], { 2: M[2], 3: M[3] }, 9, 1).l(8, 4, 11, 1, M[3]).l(11, 7, 14, 4, M[2]); },
  lampst: (P, M) => { P.l(2, 14, 9, 5, (t, k) => PAL.wood[k ? 1 : 2], 2).l(9, 4, 12, 3, PAL.wood[1]).p(12, 4, M[1]).r(10, 5, 14, 5, M[2]).r(10, 10, 14, 10, M[2]).r(11, 6, 13, 9, 0xffe07a).p(12, 7, 0xffffff, 1).p(12, 8, 0xffffff, 1).p(11, 7, 0xffd25a, 1).p(13, 8, 0xffd25a, 1); },
  star: (P, M) => { P.m(['....3....', '....3....', '...332...', '333332222', '.3332221.', '..33221..', '..32121..', '.32...21.', '.2.....1.'], { 1: M[1], 2: M[2], 3: M[3] }, 4, 3); },
};
const cache = new Map();
export function sprite(kind, pal) { const k = kind + '|' + pal; if (!cache.has(k)) { const P = new Pix(); D[kind](P, PAL[pal] || PAL.iron); P.out(); cache.set(k, P); } return cache.get(k); }

let atlas = null, atlasN = 512; // blok simgeleri için temel doku paketinin tuvali
export function setAtlas(canvas) { atlas = canvas; atlasN = canvas.width; blockCache.clear(); urlCache.clear(); }
const tilePx = new Map();
/** Dokunun 16x16 pikselleri (RGBA) */
export function tilePixels(t) { if (tilePx.has(t)) return tilePx.get(t); if (!atlas) return null; const s = atlasN / 16; const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(atlas, (t % 16) * s, ((t / 16) | 0) * s, s, s, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data; tilePx.set(t, d); return d; }
const blockCache = new Map(), urlCache = new Map();
function blockCanvas(b) {
  const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; const s = atlasN / 16; const t = (i) => [(i % 16) * s, ((i / 16) | 0) * s, s, s]; if (!atlas) return c;
  if (b.shape === SHAPE.CROSS) { g.drawImage(atlas, ...t(b.tex[1]), 4, 4, 40, 40); return c; }
  const k = b.shape === SHAPE.BOX ? b.box[4] / 16 : 1, H = 22 * k, y0 = 24 - 22 + (22 - H); // eşölçülü küp
  const face = (i, a, bb, cc, d, e, f, dark) => { g.setTransform(a, bb, cc, d, e, f); g.drawImage(atlas, ...t(i), 0, 0, 16, 16); if (dark) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(8,14,26,${dark})`; g.fillRect(0, 0, 16, 16); g.globalCompositeOperation = 'source-over'; } };
  const w = 20 / 16, q = 11 / 16; face(b.tex[0], w, q, -w, q, 24, y0 + 1, 0); face(b.front, w, q, 0, H / 16, 4, y0 + 12, 0.2); face(b.tex[1], w, -q, 0, H / 16, 24, y0 + 23, 0.42); return c;
}
/** Eşya simgesi: veri adresi */
export function iconURL(it) {
  if (!it) return ''; if (urlCache.has(it.id)) return urlCache.get(it.id); let c;
  if (it.block !== undefined) c = blockCanvas(BLOCKS[it.block]); else { c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), im = g.createImageData(16, 16), P = sprite(it.icon[0], it.icon[1]); for (let i = 0; i < 256; i++) if (P.a[i] >= 0) { im.data[i * 4] = P.a[i] >> 16; im.data[i * 4 + 1] = (P.a[i] >> 8) & 255; im.data[i * 4 + 2] = P.a[i] & 255; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); }
  const u = c.toDataURL(); urlCache.set(it.id, u); return u;
}
const geos = new Map();
/** Elde/yerde duran voksel eşya */
export function itemGeo(it) {
  if (!it) return null; if (geos.has(it.id)) return geos.get(it.id); let g;
  if (it.block !== undefined && BLOCKS[it.block].shape !== SHAPE.CROSS && it.id !== 'TORCH') { const b = BLOCKS[it.block]; const v = new Vox(8, 8, 8); const P = b.tex.map(tilePixels), F = tilePixels(b.front); if (!P[0]) return null; const at = (d, x, y) => { const i = (Math.min(15, y * 2) * 16 + Math.min(15, x * 2)) * 4; return d[i + 3] < 80 ? -1 : (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; }; const hh = b.shape === SHAPE.BOX ? Math.round(b.box[4] / 2) : 8; v.carve((x, y, z) => { if (y >= hh) return null; const e = b.light > 9 ? 0.6 : 0; const c = y === hh - 1 ? at(P[0], x, z) : z === 0 ? at(F, x, 7 - y) : x === 0 || x === 7 || z === 7 ? at(P[1], z === 7 ? x : z, 7 - y) : y === 0 ? at(P[2], x, z) : null; return c === null || c < 0 ? null : e ? [c, e] : c; }); g = v.geo(1 / 8, 4, 0, 4); }
  else { const v = new Vox(16, 16, 3); if (it.block !== undefined) { const d = tilePixels(BLOCKS[it.block].tex[1]); if (!d) return null; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const i = ((15 - y) * 16 + x) * 4; if (d[i + 3] > 100) v.set(x, y, 1, (d[i] << 16) | (d[i + 1] << 8) | d[i + 2], BLOCKS[it.block].light > 6 && y > 6 ? 0.8 : 0); } g = v.geo(1 / 16, 8, 0, 1.5); }
    else { const P = sprite(it.icon[0], it.icon[1]); const thick = ['pick', 'axe', 'shovel', 'sword', 'hammer', 'spear', 'staff', 'bow', 'brush', 'trident', 'lampst'].includes(it.icon[0]); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const i = (15 - y) * 16 + x; if (P.a[i] < 0) continue; const o = P.a[i] === 0x141821; const em = P.g[i] ? 0.9 : it.glow && !o && x > 6 ? it.glow : 0; v.set(x, y, 1, o ? 0x1c222c : P.a[i], em); if (thick && !o) { v.set(x, y, 0, shade(P.a[i], 0.92), em); v.set(x, y, 2, shade(P.a[i], 0.92), em); } } const t = it.kind === 'tool' || it.kind === 'weapon'; g = v.geo(it.big ? 1 / 13 : 1 / 16, t ? 4 : 8, t ? 4 : 0, 1.5); if (t && it.icon[0] !== 'bow') g.rotateZ(Math.PI / 4); g.userData.k = it.big ? 16 / 13 : 1; } }
  geos.set(it.id, g); return g;
}
export function clearItemGeo() { geos.forEach((g) => g?.dispose()); geos.clear(); tilePx.clear(); }
