import { mix } from '../game/pix.js'; import { installPlates } from './simge.js';
// Piksel çerçeveler: 9 dilimli kenarlıklar küçük tuvallere çizilir, CSS'e değişken olarak verilir.
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f((x, y, W, H, col) => { g.fillStyle = col; g.fillRect(x, y, W, H); }, (x, y, W, H) => g.clearRect(x, y, W, H)); return `url(${c.toDataURL()})`; };
const box = (o) => paint(24, 24, (r, clr) => {
  r(1, 0, 22, 24, o.line); r(0, 1, 24, 22, o.line); r(1, 1, 22, 22, o.b); r(1, 1, 22, 1, o.a); r(1, 1, 1, 22, o.a); r(1, 22, 22, 1, o.c); r(22, 1, 1, 22, o.c); if (o.band) { r(3, 3, 18, 18, o.line); r(4, 4, 16, 16, o.in); if (o.open) clr(7, 7, 10, 10); r(4, 4, 16, 1, o.inS); r(4, 4, 1, 16, o.inS); r(19, 5, 1, 15, o.inH); r(5, 19, 15, 1, o.inH); for (const [x, y] of [[1, 1], [20, 1], [1, 20], [20, 20]]) { r(x, y, 3, 3, o.line); r(x, y, 2, 2, o.stud); r(x, y, 1, 1, o.studH); } } else { r(2, 2, 20, 20, o.in); }
});
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
export function installFrames() {
  const s = document.documentElement.style; const L = '#0b0e12';
  s.setProperty('--f-panel', box({ line: L, a: '#d79a56', b: '#95602f', c: '#5a3719', band: 1, open: 1, in: '#252d35', inS: '#191f25', inH: '#3d4955', stud: '#ffd35c', studH: '#fff3bf' }));
  s.setProperty('--f-stone', box({ line: L, a: '#a7b2be', b: '#606b77', c: '#3e4852', band: 1, open: 1, in: '#252d35', inS: '#181e24', inH: '#2e3740', stud: '#ffd35c', studH: '#fff3bf' }));
  // Eşya yuvası: köşesi kesik koyu kuyu. 20x20, dilim 4.
  const slot = (line, rim, lo, top, bot) => paint(20, 20, (r) => { for (let y = 0; y < 20; y++) { const k = y === 0 || y === 19 ? 2 : y === 1 || y === 18 ? 1 : 0; r(k, y, 20 - k * 2, 1, line); if (y < 1 || y > 18) continue; const q = y === 1 || y === 18 ? 2 : 1; r(q, y, 20 - q * 2, 1, y < 10 ? rim : lo); if (y > 1 && y < 18) { const w = y === 2 || y === 17 ? 3 : 2; r(w, y, 20 - w * 2, 1, hex(mix(top, bot, (y - 2) / 15))); } } r(3, 2, 14, 1, 'rgba(0,0,0,.35)'); });
  s.setProperty('--f-slot', slot(L, '#566372', '#39434e', 0x161b20, 0x2a323b)); s.setProperty('--f-slot-on', slot('#2a1204', '#ffe59a', '#ff9d3c', 0x4a3012, 0x8a5a1c));
  // Zemin: üst üste oturan bazalt blokları. Fark az tutulur, yazı okunur kalır.
  s.setProperty('--f-tas', paint(32, 32, (r) => { r(0, 0, 32, 32, '#252d35'); for (const [x, y, w, h] of [[0, 0, 13, 9], [13, 0, 19, 9], [0, 9, 21, 8], [21, 9, 11, 8], [0, 17, 9, 8], [9, 17, 16, 8], [25, 17, 7, 8], [0, 25, 17, 7], [17, 25, 15, 7]]) { r(x, y, w, 1, '#2a333c'); r(x, y, 1, h, '#283039'); r(x, y + h - 1, w, 1, '#20262d'); r(x + w - 1, y, 1, h, '#20262d'); } for (const [x, y] of [[4, 3], [19, 5], [27, 3], [6, 13], [15, 11], [25, 14], [4, 21], [17, 20], [28, 21], [9, 28], [23, 29]]) r(x, y, 2, 1, '#2c343c'); }));
  // Düğme: köşesi kesik taş, üstte ışık çizgisi, altta kalın etek. 32x32, dilim 8 8 10 8.
  const cut = (y, n) => (y === 0 || y === n - 1 ? 3 : y === 1 || y === n - 2 ? 2 : y === 2 || y === n - 3 ? 1 : 0);
  const btn = (hi, a, b, c, down, line = L) => paint(32, 32, (r) => {
    for (let y = 0; y < 32; y++) { const k = cut(y, 32); r(k, y, 32 - k * 2, 1, line); if (y < 1 || y > 30) continue; const q = Math.max(cut(y - 1, 30), 0) + 1, lip = y > (down ? 28 : 25), t = (y - 1) / 25, m = mix(a, b, down ? 1 - t * 0.7 : t); r(q, y, 32 - q * 2, 1, hex(lip ? c : m)); if (!lip) { r(q, y, 1, 1, hex(mix(m, hi, down ? 0.1 : 0.55))); r(31 - q, y, 1, 1, hex(mix(m, c, 0.6))); } }
    if (!down) { r(3, 1, 26, 1, hex(hi)); r(4, 2, 24, 1, hex(mix(a, hi, 0.45))); r(2, 25, 28, 1, hex(mix(b, c, 0.45))); r(2, 26, 28, 1, hex(mix(c, hi, 0.18))); } else r(3, 1, 26, 2, hex(c));
  });
  for (const [k, hi, a, b, c, l] of [['go', 0xfff6cf, 0xffd062, 0xff8a2c, 0xa8430f, '#2a1204'], ['moss', 0xeaffd2, 0x8fe07c, 0x3da35a, 0x1c5f3c], ['pond', 0xb4c2cf, 0x5a6979, 0x3a4652, 0x1c232a], ['rust', 0xffd2c0, 0xea7456, 0xb63f2a, 0x6a1c14], ['glac', 0xeefcff, 0x86dcf8, 0x3398c8, 0x175a80], ['tas', 0x5c6a78, 0x323c46, 0x222931, 0x11161b]]) { s.setProperty('--b-' + k, btn(hi, a, b, c, false, l)); s.setProperty('--b-' + k + '-d', btn(hi, a, b, c, true, l)); }
  installPlates();
}
