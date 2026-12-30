// Oyuncu karakteri: görünüş seçeneklerinden mikro-voksel gövde kurar ve kodla canlandırır.
import * as THREE from 'three';
import { Vox, part, joint, shade, blend } from './vox.js';
import { voxMaterial } from '../render/materials.js';
import { clamp, lerp, damp, sstep, easeOut, TAU, hash3 } from '../core/util.js';

export const SKINS = [0xffe0c2, 0xf6c9a0, 0xe0a878, 0xc48652, 0x9a6238, 0x6d4326, 0x8fc7b0, 0x9bb7dd];
export const HAIR_COLORS = [0x2a1d1a, 0x5a3520, 0x9b5a2a, 0xd9a441, 0xf1e3bd, 0xc2402c, 0x2fae9b, 0xe9eef5, 0xff7a4d, 0x3c6fb8];
export const EYES = [0x2f6fae, 0x3f8a4a, 0x6a4326, 0xe09a22, 0x22b8a8, 0xd8453a];
export const HAIRS = ['Kısa', 'Dalgalı', 'At Kuyruğu', 'Dağınık', 'Uzun', 'Örgü', 'Mohikan', 'Kazıtılmış'];
export const CLOTH = [0xc6452f, 0x2f7f8c, 0x3f8a4a, 0xd49a2c, 0x2f4f86, 0x4a4f58, 0xe8e0cf, 0x7a4a2c, 0xe8743b, 0x1fae9a];
export const OUTFITS = [
  { name: 'Gezgin', desc: 'Eşarplı yol kıyafeti' }, { name: 'Muhafız', desc: 'Omuzluklu ağır gövdelik' }, { name: 'Korucu', desc: 'Kapüşonlu orman ceketi' },
  { name: 'Rün Bilgesi', desc: 'Işıyan işlemeli cüppe' }, { name: 'Madenci', desc: 'Askılı tulum ve kask lambası' }, { name: 'Bozkır Göçeri', desc: 'Kürk yakalı kaftan' }];
export const CAPES = ['Yok', 'Düz', 'Prizma', 'Alev', 'Kök'];
export const BODIES = ['Atletik', 'İnce', 'İri'];
export const ORIGINS = [
  { id: 'hunter', name: 'Avcı', desc: 'Yay ile başlar. Koşu hızı +%8.', perk: 'speed' }, { id: 'miner', name: 'Madenci', desc: 'Taş kazma ile başlar. Kazma hızı +%15.', perk: 'mine' },
  { id: 'mage', name: 'Boyut Bilgesi', desc: 'Kor asası ile başlar. Boyut enerjisi +%30.', perk: 'dim' }, { id: 'guard', name: 'Muhafız', desc: 'Taş kılıç ile başlar. Can +20.', perk: 'hp' }];
export const defaultLook = () => ({ body: 0, skin: 1, hair: 0, hairC: 1, eyes: 0, outfit: 0, c1: 0, c2: 5, cape: 1, capeC: 0, origin: 'guard' });
export const randomLook = () => { const r = (n) => (Math.random() * n) | 0; return { body: r(3), skin: r(SKINS.length), hair: r(HAIRS.length), hairC: r(HAIR_COLORS.length), eyes: r(EYES.length), outfit: r(OUTFITS.length), c1: r(CLOTH.length), c2: r(CLOTH.length), cape: r(CAPES.length), capeC: r(CLOTH.length), origin: ORIGINS[r(4)].id }; };
export function cleanLook(l) { const d = defaultLook(); const lim = { body: 3, skin: SKINS.length, hair: HAIRS.length, hairC: HAIR_COLORS.length, eyes: EYES.length, outfit: OUTFITS.length, c1: CLOTH.length, c2: CLOTH.length, cape: CAPES.length, capeC: CLOTH.length }; for (const k in lim) { const v = Number(l?.[k]); d[k] = Number.isInteger(v) && v >= 0 && v < lim[k] ? v : d[k]; } if (ORIGINS.some((o) => o.id === l?.origin)) d.origin = l.origin; return d; }
export const ARMOR_COL = { hide: [0x8a5a34, 0x5f3b22, 0xb98a58], copper: [0xc9713a, 0x8a4220, 0xf0a56a], iron: [0xb4bfca, 0x6d7884, 0xeef4f8], crystal: [0x2fa8dc, 0x14618f, 0xaef2ff], prism: [0x35d0a4, 0x146e66, 0xffd97a] };

const S = 1 / 16;
// Eşya modelinde sap +Y, keskin ağız -X yönündedir. Elde sap öne (-Z), ağız aşağı (-Y) bakar: kol inerken önce ağız değer.
const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)));
const GRIP = basis([0, 1, 0], [0, 0, -1], [-1, 0, 0]), BOW = basis([0, 0, 1], [0, -1, 0], [1, 0, 0]).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 4)), UP = new THREE.Vector3(0, 1, 0), RQ = new THREE.Quaternion();
const REST = 0.62; // bilek: sap öne ve hafif yukarı
function head(L, helm) {
  const v = new Vox(14, 16, 14), sk = SKINS[L.skin], hc = HAIR_COLORS[L.hairC], ey = EYES[L.eyes]; const x0 = 2, y0 = 1, z0 = 2; // kafa 10x9x10
  v.box(x0, y0, z0, x0 + 9, y0 + 8, z0 + 9, (x, y, z) => { const cx = (x === x0 || x === x0 + 9) + (z === z0 || z === z0 + 9) + (y === y0); return cx >= 3 ? sk : shade(sk, 1.02 - (y0 + 8 - y) * 0.012); });
  for (const x of [x0, x0 + 9]) for (const z of [z0, z0 + 9]) { v.set(x, y0, z, -1); }
  const f = z0; // ön yüz
  for (const s of [0, 1]) { const ex = s ? x0 + 6 : x0 + 2; v.set(ex, y0 + 4, f, 0xffffff); v.set(ex + 1, y0 + 4, f, 0xffffff); v.set(ex, y0 + 3, f, 0xf2f2f0); v.set(ex + 1, y0 + 3, f, 0xf2f2f0); const px = s ? ex : ex + 1; v.set(px, y0 + 4, f, shade(ey, 0.62)); v.set(px, y0 + 3, f, ey); v.set(ex, y0 + 5, f, shade(hc, 0.75)); v.set(ex + 1, y0 + 5, f, shade(hc, 0.75)); v.set(s ? x0 + 8 : x0 + 1, y0 + 2, f, blend(sk, 0xe8705a, 0.32)); }
  v.set(x0 + 4, y0 + 1, f, shade(sk, 0.7)); v.set(x0 + 5, y0 + 1, f, shade(sk, 0.7)); v.set(x0 + 4, y0 + 2, f - 1, shade(sk, 0.96)); v.set(x0 + 5, y0 + 2, f - 1, shade(sk, 0.96));
  for (const x of [x0 - 1, x0 + 10]) { v.set(x, y0 + 3, z0 + 5, shade(sk, 0.92)); v.set(x, y0 + 4, z0 + 5, sk); }
  const hairAt = (x, y, z) => shade(hc, 0.82 + hash3(x, y >> 1, z, 5) * 0.34);
  const cap = (yb, front = 7) => v.carve((x, y, z) => { const ox = x < x0 || x > x0 + 9, oz = z < z0 || z > z0 + 9; if (x < x0 - 1 || x > x0 + 10 || z < z0 - 1 || z > z0 + 10 || y > y0 + 9) return null; const edge = (x === x0 - 1 || x === x0 + 10) && (z === z0 - 1 || z === z0 + 10); if (edge) return null; if (y === y0 + 9) return ox || oz ? null : hairAt(x, y, z); if (!(ox || oz)) return null; const lim = z <= z0 + 1 ? y0 + front : yb + (z < z0 + 5 ? 2 : 0); return y >= lim ? hairAt(x, y, z) : null; });
  const st = L.hair; if (!helm) {
    if (st === 0) cap(y0 + 4); if (st === 1) { cap(y0 + 1); v.box(x0 + 1, y0 + 10, z0 + 1, x0 + 8, y0 + 10, z0 + 8, hairAt); v.box(x0, y0 + 6, z0 - 1, x0 + 4, y0 + 8, z0 - 1, hairAt); }
    if (st === 2) { cap(y0 + 5); v.ell(x0 + 4.5, y0 + 7, z0 + 11, 2, 2, 1.6, hairAt); v.cap(x0 + 4.5, y0 + 6, 13, x0 + 4.5, y0 - 1, 13, 1.7, 1, hairAt); }
    if (st === 3) { cap(y0 + 3, 6); for (let i = 0; i < 26; i++) { const x = x0 + hash3(i, 1, 2) * 10, z = z0 + hash3(i, 3, 2) * 10; v.box(x, y0 + 9, z, x + 1, y0 + 10 + hash3(i, 5, 1) * 2.4, z, hairAt); } v.set(x0 + 3, y0 + 6, z0 - 1, hc); v.set(x0 + 7, y0 + 6, z0 - 1, hc); }
    if (st === 4) { cap(0, 7); v.box(x0 - 1, 0, z0 + 6, x0 + 10, y0 + 6, z0 + 10, (x, y, z) => (x === x0 - 1 || x === x0 + 10 || z === z0 + 10 ? hairAt(x, y, z) : v.get(x, y, z) & 0xffffff || hairAt(x, y, z))); v.box(x0, y0 + 10, z0 + 2, x0 + 9, y0 + 10, z0 + 8, hairAt); }
    if (st === 5) { cap(y0 + 4); for (const x of [x0 - 1, x0 + 10]) for (let y = 0; y < y0 + 5; y++) { v.set(x, y, z0 + 3 + (y & 1), y === 1 ? 0xd9a441 : hairAt(x, y, 1)); v.set(x, y, z0 + 4 - (y & 1), hairAt(x, y, 2)); } v.box(x0 + 1, y0 + 10, z0 + 1, x0 + 8, y0 + 10, z0 + 8, hairAt); }
    if (st === 6) { v.box(x0 + 3, y0 + 9, z0, x0 + 6, y0 + 9, z0 + 9, hairAt); for (let z = z0 - 1; z <= z0 + 10; z++) v.box(x0 + 4, y0 + 9, z, x0 + 5, y0 + 11 + Math.round(Math.sin((z - z0) / 9 * Math.PI) * 2), z, hairAt); v.box(x0 + 4, y0 + 3, z0 + 10, x0 + 5, y0 + 9, z0 + 10, hairAt); }
    if (st === 7) v.paint((x, y, z, c) => (y >= y0 + 6 && c !== 0xffffff && (z > z0 + 1 || y >= y0 + 8) ? blend(c, hc, 0.55) : null));
    if (L.outfit === 2) { const c = CLOTH[L.c1]; v.carve((x, y, z) => { const ox = x < x0 || x > x0 + 9, oz = z > z0 + 9; if (y === y0 + 9 && x >= x0 && x <= x0 + 9 && z >= z0) return shade(c, 0.95); if ((ox || oz) && x >= x0 - 1 && x <= x0 + 10 && z >= z0 && z <= z0 + 10 && y <= y0 + 9) return shade(c, 0.8 + 0.02 * y); return null; }); v.box(x0 + 3, y0 + 10, z0 + 3, x0 + 6, y0 + 10, z0 + 10, shade(c, 1.1)); }
    if (L.outfit === 4) { v.box(x0 - 1, y0 + 7, z0 - 1, x0 + 10, y0 + 8, z0 + 10, (x, y, z) => (x < x0 || x > x0 + 9 || z < z0 || z > z0 + 9 ? 0xe0a030 : v.get(x, y, z) & 0xffffff)); v.box(x0, y0 + 9, z0, x0 + 9, y0 + 10, z0 + 9, 0xe8ac38); v.box(x0 + 2, y0 + 11, z0 + 2, x0 + 7, y0 + 11, z0 + 7, 0xf2bc4c); v.box(x0 + 4, y0 + 8, z0 - 2, x0 + 5, y0 + 9, z0 - 2, 0xfff2c0, 1); }
    if (L.outfit === 3) { v.box(x0 - 1, y0 + 6, z0 - 1, x0 + 10, y0 + 6, z0 + 10, (x, y, z) => (x < x0 || x > x0 + 9 || z < z0 || z > z0 + 9 ? 0xd9a441 : v.get(x, y, z) & 0xffffff)); v.box(x0 + 4, y0 + 6, z0 - 2, x0 + 5, y0 + 7, z0 - 2, 0x5ff0e0, 1); }
  } else {
    const [a, b, c] = ARMOR_COL[helm]; v.carve((x, y, z) => { if (x < x0 - 1 || x > x0 + 10 || z < z0 - 1 || z > z0 + 10 || y > y0 + 10) return null; const ox = x < x0 || x > x0 + 9, oz = z < z0 || z > z0 + 9; if (y >= y0 + 9) return ox || oz ? null : y === y0 + 10 && (x < x0 + 1 || x > x0 + 8 || z < z0 + 1 || z > z0 + 8) ? null : x === x0 + 4 || x === x0 + 5 ? c : a; if (!(ox || oz)) return null; if ((x < x0 && z < z0) || (x > x0 + 9 && z < z0) || (x < x0 && z > z0 + 9) || (x > x0 + 9 && z > z0 + 9)) return null; if (z < z0 && y < y0 + 6 && x > x0 && x < x0 + 9 && !((x === x0 + 4 || x === x0 + 5) && y > y0 + 3)) return null; if (y < y0 + 1) return null; return y === y0 + 6 ? b : a; });
    if (helm === 'crystal' || helm === 'prism') { v.box(x0 + 4, y0 + 7, z0 - 2, x0 + 5, y0 + 9, z0 - 2, c, 0.9); v.box(x0 + 4, y0 + 10, z0 - 1, x0 + 5, y0 + 12, z0 + 1, c, 0.7); } if (helm === 'iron') v.box(x0 + 4, y0 + 11, z0 + 1, x0 + 5, y0 + 12, z0 + 9, 0xb03a2c); if (helm === 'hide') v.box(x0 - 1, y0 + 6, z0 - 1, x0 + 10, y0 + 6, z0 + 10, (x, y, z) => (x < x0 || x > x0 + 9 || z < z0 || z > z0 + 9 ? 0xe8dcc0 : v.get(x, y, z) & 0xffffff)); if (helm === 'copper') { v.box(x0 - 2, y0 + 7, z0 + 4, x0 - 2, y0 + 10, z0 + 5, c); v.box(x0 + 11, y0 + 7, z0 + 4, x0 + 11, y0 + 10, z0 + 5, c); }
  }
  return v.geo(S, 7, 1, 7);
}
function torso(L, ar) {
  const w = L.body === 2 ? 10 : L.body === 1 ? 7 : 8, v = new Vox(14, 12, 9); const x0 = 7 - w / 2, x1 = x0 + w - 1, c1 = CLOTH[L.c1], c2 = CLOTH[L.c2]; const z0 = 2, z1 = 6; const g = (c) => (x, y, z) => shade(c, 0.9 + hash3(x, y, z, 2) * 0.16);
  v.box(x0, 0, z0, x1, 9, z1, g(c1)); const o = L.outfit;
  v.box(x0, 1, z0, x1, 1, z1, 0x4a2f1c); v.box(6, 1, z0 - 1, 7, 1, z0 - 1, 0xe0b04a);
  if (o === 0) { v.box(x0, 8, z0 - 1, x1, 9, z1 + 1, g(c2)); v.box(x0 + 1, 4, z0 - 1, x0 + 2, 7, z0 - 1, g(c2)); v.box(6, 2, z0, 7, 7, z0, shade(c1, 0.7)); }
  if (o === 1) { v.box(x0, 3, z0 - 1, x1, 8, z0 - 1, g(c2)); v.box(6, 3, z0 - 1, 7, 8, z0 - 1, shade(c2, 1.35)); v.box(x0, 3, z1 + 1, x1, 8, z1 + 1, g(c2)); }
  if (o === 2) { v.box(x0, 0, z0 - 1, x0 + 1, 8, z0 - 1, g(c1)); v.box(x1 - 1, 0, z0 - 1, x1, 8, z0 - 1, g(c1)); v.box(x0 + 2, 2, z0, x1 - 2, 9, z0, g(c2)); for (let i = 0; i < 9; i++) v.set(x0 + i * (w - 1) / 8, 9 - i, z0 - 1, 0x6a4326); v.box(x0, 9, z0 - 1, x1, 9, z1 + 1, shade(c1, 0.85)); }
  if (o === 3) { v.box(6, 0, z0 - 1, 7, 9, z0 - 1, 0xd9a441); v.set(6, 7, z0 - 1, 0x5ff0e0, 1); v.set(7, 7, z0 - 1, 0x5ff0e0, 1); v.set(6, 4, z0 - 1, 0x5ff0e0, 0.8); v.set(7, 4, z0 - 1, 0x5ff0e0, 0.8); v.box(x0, 9, z0 - 1, x1, 9, z1 + 1, g(c2)); }
  if (o === 4) { v.box(x0, 6, z0, x1, 9, z1, g(c2)); v.box(x0 + 1, 5, z0 - 1, x0 + 1, 9, z0 - 1, c1); v.box(x1 - 1, 5, z0 - 1, x1 - 1, 9, z0 - 1, c1); v.box(x0 + 1, 2, z0 - 1, x1 - 1, 5, z0 - 1, g(c1)); v.box(6, 3, z0 - 1, 7, 4, z0 - 1, shade(c1, 0.75)); }
  if (o === 5) { v.box(x0 - 1, 8, z0 - 1, x1 + 1, 10, z1 + 1, (x, y, z) => shade(0xd9c7a2, 0.8 + hash3(x, y, z, 7) * 0.4)); for (let i = 0; i < 8; i++) v.set(x0 + 1 + i * (w - 3) / 7, 7 - i, z0 - 1, 0xe0b04a); v.box(x0, 2, z0 - 1, x1, 2, z0 - 1, g(c2)); }
  if (ar) { const [a, b, c] = ARMOR_COL[ar]; v.box(x0, 2, z0 - 1, x1, 9, z0 - 1, (x, y) => (x === 6 || x === 7 ? c : y === 5 ? b : a)); v.box(x0, 2, z1 + 1, x1, 9, z1 + 1, (x, y) => (y === 5 ? b : a)); v.box(x0 - 1, 3, z0, x0 - 1, 8, z1, a); v.box(x1 + 1, 3, z0, x1 + 1, 8, z1, a); v.box(6, 7, z0 - 2, 7, 8, z0 - 2, c, ar === 'crystal' || ar === 'prism' ? 1 : 0); }
  return v.geo(S, 7, 0, 4.5);
}
function arm(L, side, ar) {
  const v = new Vox(6, 12, 7), c1 = CLOTH[L.c1], c2 = CLOTH[L.c2], sk = SKINS[L.skin]; const w = L.body === 1 ? 2 : 3; const x0 = 1, x1 = x0 + w - 1; const g = (c) => (x, y, z) => shade(c, 0.9 + hash3(x, y, z, 3 + side) * 0.16);
  v.box(x0, 0, 2, x1, 9, 4, g(sk)); v.box(x0, [4, 3, 1, 1, 5, 2][L.outfit], 2, x1, 9, 4, g(L.outfit === 4 ? c2 : c1)); if (L.outfit === 0) v.box(x0, 2, 2, x1, 3, 4, 0x6a4326);
  if (L.outfit === 1) { v.box(x0 - 1, 7, 1, x1 + 1, 10, 5, g(c2)); v.box(x0, 1, 1, x1, 3, 5, g(shade(c2, 0.85))); } if (L.outfit === 3) { v.box(x0, 1, 1, x1, 2, 5, g(c1)); v.box(x0, 1, 1, x1, 1, 5, 0xd9a441); } if (L.outfit === 5) v.box(x0, 2, 1, x1, 3, 5, (x, y, z) => shade(0xd9c7a2, 0.8 + hash3(x, y, z, 9) * 0.4)); if (L.outfit === 4) v.box(x0, 0, 2, x1, 2, 4, 0x8a5a2c);
  if (ar) { const [a, b, c] = ARMOR_COL[ar]; v.box(0, 7, 1, x1 + 1, 10, 5, (x, y) => (y === 7 ? b : a)); v.box(x0, 1, 1, x1, 4, 5, (x, y) => (y === 4 ? c : a)); }
  return v.geo(S, side ? 1 : 1 + w, 9, 3.5);
}
function leg(L, side, ar) {
  const v = new Vox(6, 12, 8), c2 = CLOTH[L.c2]; const w = L.body === 2 ? 5 : L.body === 1 ? 3 : 4; const g = (c) => (x, y, z) => shade(c, 0.88 + hash3(x, y, z, 5 + side) * 0.18); const pants = [shade(c2, 0.8), shade(c2, 0.7), shade(c2, 0.75), CLOTH[L.c1], CLOTH[L.c1], shade(c2, 0.8)][L.outfit];
  v.box(1, 0, 2, w, 9, 5, g(pants)); v.box(1, 0, 1, w, 3, 5, g(0x4a3020)); v.box(1, 3, 1, w, 3, 5, 0x6d4a2c); v.box(1, 0, 1, w, 0, 5, 0x2a1c14); if (L.outfit === 3) v.box(0, 4, 1, w + 1, 9, 6, g(CLOTH[L.c1])); if (L.outfit === 5) v.box(0, 6, 1, w + 1, 9, 6, g(CLOTH[L.c1]));
  if (ar) { const [a, b, c] = ARMOR_COL[ar]; v.box(0, 0, 0, w + 1, 4, 6, (x, y) => (y === 4 ? c : y === 0 ? b : a)); v.box(1, 7, 1, w, 8, 1, a); }
  return v.geo(S, 1 + w / 2, 10, 4);
}
function cape(L) {
  if (!L.cape) return null; const v = new Vox(12, 18, 2), c = CLOTH[L.capeC]; v.box(1, 0, 0, 10, 17, 0, (x, y) => shade(c, 0.72 + y * 0.018 + ((x + (y >> 2)) % 3 ? 0 : 0.08))); v.box(1, 0, 0, 10, 0, 0, 0xe0b04a);
  if (L.cape === 2) { const m = [0xffb648, 0x5fe3a1, 0x5cc8ff]; for (let y = 0; y < 8; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) + Math.abs(y - 4) < 4) v.set(5.5 + x, 6 + y, 0, m[(y / 3) | 0] ?? m[2], 0.8); }
  if (L.cape === 3) for (let x = 1; x < 11; x++) { const h = 3 + hash3(x, 2, 3) * 6; for (let y = 0; y < h; y++) v.set(x, y, 0, y < h * 0.5 ? 0xffb63a : 0xf0601c, 0.7); }
  if (L.cape === 4) { v.path([[5, 0, 0], [6, 5, 0], [5, 9, 0], [6, 14, 0]], 0.8, 0.5, 0x5f8a3a); for (const [x, y] of [[4, 6], [7, 8], [4, 11], [7, 13], [3, 3]]) v.ell(x, y, 0, 1.2, 1, 1, 0x7bd389); }
  return v.geo(S, 6, 17, 0);
}
const cache = new Map(); const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

/** Canlandırılabilir oyuncu gövdesi. Ayaklar y=0'da, ön yüz -z. */
export class Avatar {
  constructor(look, gear = {}) {
    this.mat = voxMaterial(); this.root = new THREE.Group(); this.body = joint(0, 0, 0, this.root); this.hip = joint(0, 10 * S, 0, this.body); this.hip.scale.x = -1; /* kahraman sağ elini kullanır */ this.t = Math.random() * 9; this.walk = 0; this.sw = 0; this.blend = {}; this.capeA = 0; this.held = null; this.heldId = null; this.chop = 0; this.hitN = 0; this.build(look, gear);
  }
  build(look, gear = {}) {
    this.look = look = cleanLook(look); this.gear = gear; const k = JSON.stringify([look.body, look.skin, look.hair, look.hairC, look.eyes, look.outfit, look.c1, look.c2]); const old = this.p; const m = this.mat;
    if (old) { this.hip.clear(); } const p = this.p = {}; const bw = (look.body === 2 ? 5 : look.body === 1 ? 3.5 : 4) * S, lw = (look.body === 2 ? 2.5 : look.body === 1 ? 1.75 : 2) * S;
    p.torso = joint(0, 0, 0, this.hip); part(memo('t' + k + gear.chest, () => torso(look, gear.chest)), m, 0, 0, 0, p.torso); p.neck = joint(0, 10 * S, 0, p.torso); part(memo('h' + k + gear.helm, () => head(look, gear.helm)), m, 0, 0, 0, p.neck);
    p.armR = joint(-bw, 9 * S, 0, p.torso); part(memo('a0' + k + gear.chest, () => arm(look, 0, gear.chest)), m, 0, 0, 0, p.armR); p.armL = joint(bw, 9 * S, 0, p.torso); part(memo('a1' + k + gear.chest, () => arm(look, 1, gear.chest)), m, 0, 0, 0, p.armL);
    p.legR = joint(-lw, 0, 0, this.hip); part(memo('l0' + k + gear.boots, () => leg(look, 0, gear.boots)), m, 0, 0, 0, p.legR); p.legL = joint(lw, 0, 0, this.hip); part(memo('l1' + k + gear.boots, () => leg(look, 1, gear.boots)), m, 0, 0, 0, p.legL);
    p.cape = joint(0, 9.6 * S, 3.4 * S, p.torso); const cg = look.cape ? memo('c' + look.cape + look.capeC, () => cape(look)) : null; if (cg) part(cg, m, 0, 0, 0, p.cape); p.hand = joint(-1.5 * S, -8 * S, -0.5 * S, p.armR); p.handL = joint(1.5 * S, -8 * S, -0.5 * S, p.armL); p.glider = joint(0, 13 * S, 3 * S, p.torso); if (this.held) (this.kind === 'bow' ? p.handL : p.hand).add(this.held);
  }
  /** geo: eşya geometrisi (vox biçimi); kind: 'tool' | 'block' | 'bow' */
  hold(id, geo, kind) { if (this.heldId === id) return; this.heldId = id; this.held?.removeFromParent(); this.held = null; this.kind = kind; if (!geo) return; const h = new THREE.Mesh(geo, this.mat); h.layers.enable(1); if (kind === 'block') { h.scale.setScalar(0.34); h.position.set(0, -0.06, -0.2); h.rotation.set(0.2, 0.7, 0); } else if (kind === 'bow') { const k = geo.userData.k || 1; h.quaternion.copy(BOW); h.position.set(0, 0.619 * k, -0.044 * k); } else if (kind === 'tool') { h.quaternion.copy(GRIP); h.position.set(0, -0.02, 0); } else { h.scale.setScalar(0.45); h.position.set(0, -0.05, -0.16); h.rotation.set(-0.4, Math.PI / 2, 0); } this.held = h; (kind === 'bow' ? this.p.handL : this.p.hand).add(h); }
  setLight(sky, blk, dt = 0.05) { const e = this.mat.uniforms.uEnt.value; e.x = damp(e.x, sky, 8, dt); e.y = damp(e.y, blk, 8, dt); }
  flash(v = 0.8) { this.mat.uniforms.uEnt.value.z = v; }
  /** s: {speed, ground, vy, atk(0-1), atkType: melee|thrust|shoot, combo, mine, mineT: alet türü, pitch, roll(0-1), sit, swim, dead, bow, cast, glide, emote, turn} */
  update(dt, s) {
    this.t += dt; const p = this.p, t = this.t, B = this.blend; const b = (k, v, q = 12) => (B[k] = damp(B[k] ?? 0, v, q, dt)); const e = this.mat.uniforms.uEnt.value; e.z = damp(e.z, 0, 9, dt);
    const run = b('run', clamp(s.speed / 6, 0, 1.4)), air = b('air', s.ground || s.swim ? 0 : 1, 10), swim = b('swim', s.swim ? 1 : 0, 6), glide = b('glide', s.glide ? 1 : 0, 8), mine = b('mine', s.mine ? 1 : 0, 16), dead = b('dead', s.dead ? 1 : 0, 5), bow = b('bow', s.bow ? 1 : 0, 14), cast = b('cast', s.cast ? 1 : 0, 14), sit = b('sit', s.sit ? 1 : 0, 8);
    this.walk += dt * (2.2 + s.speed * 2.05) * (s.speed > 0.2 || s.swim ? 1 : 0); const w = this.walk, sn = Math.sin(w), cs = Math.cos(w); const amp = run * (1 - air) * 0.95 + swim * 0.6;
    const idle = Math.sin(t * 1.9) * 0.03; this.hip.position.y = 10 * S + Math.abs(cs) * run * 0.075 * (1 - air) + Math.sin(t * 1.9) * 0.008 - sit * 0.42; this.hip.rotation.set(-run * 0.16 * (1 - air) - glide * 1.1 - swim * 0.9, 0, 0); p.torso.rotation.set(idle * 0.5, sn * run * 0.13, 0);
    p.legR.rotation.x = sn * amp * 0.95 + air * 0.35 * (s.vy > 0 ? 1.3 : 0.4) + sit * 1.45; p.legL.rotation.x = -sn * amp * 0.95 - air * 0.45 + sit * 1.45; p.legR.rotation.z = -sit * 0.12; p.legL.rotation.z = sit * 0.12;
    let wr = REST, roll = 0; let ax = -sn * amp * 0.85 + idle, az = -0.07 - run * 0.05 - air * 0.5, ay = 0; let bx = sn * amp * 0.85 - idle, bz = 0.07 + run * 0.05 + air * 0.6; if (this.held && this.kind !== 'bow') ax = lerp(ax, ax * 0.55 + 0.32, 0.9);
    if (s.mine) { const o = this.chop; this.chop += dt * 2.5; if (Math.floor(this.chop - 0.64) > Math.floor(o - 0.64)) this.hitN++; } else if (mine < 0.05) this.chop = 0.34;
    if (mine > 0.02) { // kaldır, hızla indir, kısa bekle
      const c = this.chop % 1, up = sstep(0, 0.46, c) * (1 - sstep(0.5, 0.64, c)), down = sstep(0.5, 0.64, c) * (1 - sstep(0.82, 1, c)), aim = clamp(s.pitch, -1, 1) * 0.7; const dig = s.mineT === 'shovel';
      ax = lerp(ax, dig ? 0.75 + aim + up * 0.5 - down * 0.15 : 0.95 + aim + up * 1.45 - down * 0.2, mine); az = lerp(az, 0.06, mine); wr = lerp(wr, dig ? -0.5 - down * 0.55 + up * 0.3 : 0.15 + up * 0.75 - down * 0.35, mine); if (dig || !this.held) bx = lerp(bx, dig ? 0.9 + aim + up * 0.4 : bx, mine);
      if (s.side) { ax = lerp(ax, 1.42 + aim * 0.6, mine); ay = (1.25 * up - 0.42 * down) * mine; az = lerp(az, 0.05, mine); wr = lerp(wr, -1.05 + up * 0.35, mine); roll = -Math.PI / 2 * mine; }
      p.torso.rotation.y += (0.3 * up - 0.34 * down) * mine * (s.side ? -1.5 : 1); p.torso.rotation.x += (0.1 * up - 0.24 * down) * mine * (s.side ? 0.3 : 1); }
    if (s.atk < 1) { // üç vuruşluk seri: çapraz iniş, geri savurma, dönerek ezme
      const q = s.atk, wind = sstep(0, 0.28, q), hit = sstep(0.28, 0.55, q), out = 1 - sstep(0.62, 1, q); const c = s.combo % 3; if (s.atkType === 'shoot') { ax = lerp(ax, 1.5 + (1 - q) * 0.4, out); wr = lerp(wr, -0.95, out); } else if (s.atkType === 'thrust') { ax = lerp(ax, 0.55 * wind + 0.9 * hit + clamp(s.pitch, -1, 1) * 0.6, out); wr = lerp(wr, -0.45 * wind - 0.95 * hit, out); bx = lerp(bx, 1.1 * hit, out); p.torso.rotation.y += (0.75 * wind - 1.15 * hit) * out; this.hip.rotation.x -= 0.16 * hit * out; } else if (c === 0) { ax = lerp(ax, lerp(2.75 * wind, 0.42, hit), out); wr = lerp(wr, lerp(REST + 0.45 * wind, -0.2, hit), out); p.torso.rotation.x += (0.12 * wind - 0.3 * hit) * out; az = lerp(az, -0.45 + hit * 0.75, out); p.torso.rotation.y += (0.45 * wind - 0.95 * hit) * out; } else if (c === 1) { ax = lerp(ax, 1.35 + hit * 0.15, out); wr = lerp(wr, -1.3, out); roll = Math.PI / 2 * out; ay = (-1.1 * wind + 2.2 * hit) * out; az = lerp(az, 0.35, out); p.torso.rotation.y += (-0.6 * wind + 1.25 * hit) * out; } else { ax = lerp(ax, lerp(3.05 * wind, 0.4, hit), out); wr = lerp(wr, lerp(REST + 0.5 * wind, -0.25, hit), out); bx = lerp(bx, lerp(2.9 * wind, 0.35, hit), out); p.torso.rotation.x += (0.3 * wind - 0.62 * hit) * out; this.hip.position.y += Math.sin(q * Math.PI) * 0.16; } }
    bx = lerp(bx, 1.52 + s.pitch, bow); ax = lerp(ax, 1.42 + s.pitch, bow); az = lerp(az, 0.55, bow); ax = lerp(ax, 1.75, cast * 0.8); wr = lerp(wr, -0.8, cast); ax = lerp(ax, 2.9, glide); bx = lerp(bx, 2.9, glide); az = lerp(az, -0.5, glide); bz = lerp(bz, 0.5, glide); if (swim > 0.02) { ax = lerp(ax, 1.6 + Math.sin(w * 0.9) * 1.2, swim); bx = lerp(bx, 1.6 + Math.sin(w * 0.9 + Math.PI) * 1.2, swim); }
    const em = s.emote; if (em === 'wave') { bx = 2.7; bz = 0.4 + Math.sin(t * 9) * 0.35; } if (em === 'dance') { ax = 1.6 + Math.sin(t * 8) * 0.9; bx = 1.6 - Math.sin(t * 8) * 0.9; p.torso.rotation.y = Math.sin(t * 4) * 0.5; this.hip.position.y += Math.abs(Math.sin(t * 8)) * 0.09; } if (em === 'cheer') { ax = 2.9 + Math.sin(t * 12) * 0.2; bx = 2.9 - Math.sin(t * 12) * 0.2; this.hip.position.y += Math.abs(Math.sin(t * 7)) * 0.2; }
    p.armR.rotation.set(ax, ay, az, 'YXZ'); p.armL.rotation.set(bx, 0, bz, 'YXZ'); p.hand.rotation.x = this.kind === 'tool' ? wr : 0; p.handL.rotation.x = (1 - bow) * 1.45; if (this.held && this.kind === 'tool') this.held.quaternion.copy(GRIP).multiply(RQ.setFromAxisAngle(UP, roll)); p.neck.rotation.set(clamp(s.pitch, -0.9, 0.9) * 0.75 + run * 0.12 * (1 - air) + glide * 0.9 + swim * 0.7, clamp(s.turn || 0, -0.8, 0.8), 0);
    this.capeA = damp(this.capeA, 0.1 + run * 0.62 + air * clamp(-s.vy * 0.07 + 0.2, 0, 1.6) + glide * 0.2, 6, dt); p.cape.rotation.set(-this.capeA - Math.sin(t * 5 + 1) * 0.05 * (0.3 + run), 0, Math.sin(t * 3.1) * 0.02);
    this.body.rotation.x = s.roll < 1 ? -easeOut(s.roll) * TAU : 0; this.body.position.y = s.roll < 1 ? Math.sin(s.roll * Math.PI) * 0.25 : 0; if (s.roll < 1) { const o = this.body; const a = o.rotation.x; o.position.y += 0.8 - Math.cos(a) * 0.8; o.position.z = -Math.sin(-a) * -0.8 * 0; const cy = 0.8; o.position.y = cy - Math.cos(a) * cy + Math.sin(s.roll * Math.PI) * -0.25; o.position.z = -Math.sin(a) * cy; } else this.body.position.z = 0;
    if (dead > 0.01) { this.body.rotation.x = dead * 1.5; this.body.position.y = dead * 0.12; }
  }
  dispose() { this.mat.dispose(); this.root.removeFromParent(); }
}
