// Arayüz simgeleri ve altıgen tuş taşları. Eşyalarla aynı ressamla çizilir.
import { Pix, tone, mix } from '../game/pix.js'; import { PAL } from '../game/icons.js';
const K = [0x8a7a58, 0xcdbf98, 0xf6eccf, 0xffffff], S = PAL.stone, A = PAL.gold, DK = 0x14181d;
const D = {
  bag: (P) => { P.arc(12, 6, 3.4, 1.8, -3.14, 0, K, { b: 0.6 }); P.poly([[5, 6], [19, 6], [21, 10], [21, 21], [3, 21], [3, 10]], K, { b: 1.4, k: 0.55 }).poly([[3, 9], [21, 9], [19, 13], [5, 13]], A, { b: 1, k: 0.6 }).poly([[10, 11], [14, 11], [14, 16], [10, 16]], DK).poly([[11, 12], [13, 12], [13, 15], [11, 15]], A, { b: 0.6, k: 0.8 }); },
  chat: (P) => { P.poly([[4, 3], [20, 3], [22, 5], [22, 15], [20, 17], [12, 17], [6, 22], [7, 17], [4, 17], [2, 15], [2, 5]], K, { b: 1.4, k: 0.6 }); for (const x of [6, 11, 16]) P.poly([[x, 9], [x + 2, 9], [x + 2, 11.5], [x, 11.5]], 0x3a4653); },
  view: (P) => { P.poly([[1, 12], [6, 6.5], [12, 4.5], [18, 6.5], [23, 12], [18, 17.5], [12, 19.5], [6, 17.5]], K, { b: 1.3, k: 0.7 }).ball(12, 12, 5, 5, PAL.crystal).ball(12, 12, 2.3, 2.3, DK).dots(0xffffff, 0, [10, 9], [11, 9], [10, 10]); },
  menu: (P) => { for (const [y, w] of [[4, 18], [10.5, 14], [17, 18]]) P.poly([[3, y], [3 + w, y], [3 + w, y + 3.6], [3, y + 3.6]], K, { b: 1, k: 0.6 }); P.poly([[18.5, 10.5], [21, 10.5], [21, 14], [18.5, 14]], A, { b: 0.8, k: 0.7 }); },
  gear: (P) => { const L = []; for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283 + 0.1, r = (i & 3) < 2 ? 10.8 : 7.6; L.push([12 + Math.cos(a) * r, 12 + Math.sin(a) * r]); } P.poly(L, S, { b: 1.4, k: 0.72 }).ball(12, 12, 4.2, 4.2, tone(S, 0.1)).ball(12, 12, 2.4, 2.4, DK); },
  fist: (P) => { P.poly([[5, 8], [8, 5], [19, 5], [21, 8], [21, 15], [17, 19], [8, 19], [4, 14]], PAL.sand, { b: 1.8, k: 0.6 }); for (const x of [8.5, 12, 15.5]) P.poly([[x, 5], [x + 0.9, 5], [x + 0.9, 11.5], [x, 11.5]], tone(PAL.sand, 0.08)); P.poly([[4, 11], [13, 11], [14, 14], [6, 15.5]], PAL.sand, { b: 1, k: 0.75 }).poly([[8, 18], [18, 18], [18, 23], [8, 23]], PAL.red, { b: 1.1, k: 0.55 }); },
  hand: (P) => { for (const [x, y] of [[6, 5], [9.6, 2.5], [13.2, 3], [16.8, 6]]) P.poly([[x, y + 1], [x + 1, y], [x + 2, y], [x + 3, y + 1], [x + 3, 14], [x, 14]], PAL.sand, { b: 0.9, k: 0.66 }); P.poly([[6, 12], [20, 12], [19.6, 17], [16, 21], [9, 21], [2, 13], [3, 11.5], [5, 11.6]], PAL.sand, { b: 1.4, k: 0.6 }).poly([[9, 20], [17, 20], [17, 24], [9, 24]], PAL.blue, { b: 0.9 }); },
  jump: (P) => { P.poly([[12, 1], [21, 10], [16, 10], [16, 15], [8, 15], [8, 10], [3, 10]], K, { b: 1.5, k: 0.72 }); P.poly([[7, 17], [17, 17], [17, 19], [7, 19]], A, { b: 0.7, k: 0.8 }).poly([[9, 21], [15, 21], [15, 23], [9, 23]], A, { b: 0.7, k: 0.5 }); },
  dodge: (P) => { P.poly([[1, 4], [6, 4], [12, 12], [6, 20], [1, 20], [7, 12]], A, { b: 1.2, k: 0.55 }).poly([[10, 4], [15, 4], [22, 12], [15, 20], [10, 20], [16, 12]], K, { b: 1.4, k: 0.72 }); },
  tmode: (P) => { P.poly([[12, 1.5], [22, 7], [12, 12.5], [2, 7]], PAL.crystal, { b: 1.2, k: 0.62 }).poly([[2, 8], [11.5, 13.4], [11.5, 23], [2, 17.6]], [0x0e6a4a, 0x2cc89c, 0x7ff0bc, 0xe0fff0], { b: 1.2, k: 0.55 }).poly([[22, 8], [12.5, 13.4], [12.5, 23], [22, 17.6]], [0x8a4a10, 0xe08a20, 0xffc05a, 0xfff0c0], { b: 1.2, k: 0.45 }); },
  fly: (P) => { for (const s of [-1, 1]) { const X = (x) => 12 + x * s; P.poly([[X(1.5), 10], [X(6), 4], [X(11.5), 3], [X(10.5), 8], [X(9), 12], [X(6.5), 15], [X(1.5), 17]], K, { b: 1.2, k: s < 0 ? 0.75 : 0.55 }); P.poly([[X(3), 12], [X(9.4), 7.6], [X(9), 8.8], [X(3), 13.4]], 0x8a7a58); } P.poly([[12, 5], [14.4, 9], [13.4, 20], [12, 22.5], [10.6, 20], [9.6, 9]], A, { b: 1, k: 0.62 }); },
};
const done = new Map(); const keep = (k, f) => { if (!done.has(k)) done.set(k, f()); return done.get(k); };
export const uiIcon = (k) => keep(k, () => { const P = new Pix(24); D[k](P); return P.out(0.85).canvas().toDataURL(); });
export const uiImg = (k) => { const e = document.createElement('img'); e.src = uiIcon(k); e.alt = ''; e.draggable = false; return e; };
/** Prizma biçiminde altıgen taş: çelik çerçeve, üç yüzü ayrı ışık alan renkli çekirdek */
export const plate = (name, c) => keep('p' + name, () => {
  const P = new Pix(44, 48), H = (k) => [[22, k * 1.12], [43.5 - k, 11.5 + k * 0.55], [43.5 - k, 36.5 - k * 0.55], [22, 48 - k * 1.12], [0.5 + k, 36.5 - k * 0.55], [0.5 + k, 11.5 + k * 0.55]];
  P.poly(H(0), 0x0b0e12).poly(H(1.4), [0x39434e, 0x6b7784, 0xa9b4bf, 0xf2f6fa], { b: 1.6, k: 0.42 }).poly(H(4.2), 0x0b0e12); const [t, a, b, d, e] = H(5.4), f = H(5.4)[5], m = [22, 23.5];
  P.poly([t, a, m, f], mix(c, 0xffffff, 0.2)).poly([f, m, d, e], c).poly([a, b, d, m], mix(c, 0x0b0e12, 0.24)); P.poly([[t[0], t[1]], [a[0], a[1]], [a[0], a[1] + 1.4], [t[0], t[1] + 1.6], [f[0], f[1] + 1.4], [f[0], f[1]]], mix(c, 0xffffff, 0.55)).poly([[e[0], e[1]], [d[0], d[1]], [b[0], b[1]], [b[0], b[1] - 1.6], [d[0], d[1] - 1.8], [e[0], e[1] - 1.6]], mix(c, 0x0b0e12, 0.45));
  for (const [x, y] of [[22, 2.6], [22, 44.4]]) P.poly([[x - 2, y], [x, y - 1.6], [x + 2, y], [x, y + 1.6]], 0xffd35c); return P.canvas().toDataURL();
});
export function installPlates() { const s = document.documentElement.style; for (const [k, c] of [['kirmizi', 0xc8432c], ['yesil', 0x2f8f57], ['bakir', 0xb8702a], ['tas', 0x34404b], ['altin', 0xd59a26], ['d2', 0xc98220], ['iso', 0x2a9c6c], ['d3', 0x2a86b4], ['krem', 0xd9cba4]]) s.setProperty('--t-' + k, `url(${plate(k, c)})`); }
