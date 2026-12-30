// Piksel çerçeveler: 9 dilimli kenarlıklar küçük tuvallere çizilir, CSS'e değişken olarak verilir.
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f((x, y, W, H, col) => { g.fillStyle = col; g.fillRect(x, y, W, H); }, (x, y, W, H) => g.clearRect(x, y, W, H)); return `url(${c.toDataURL()})`; };
const box = (o) => paint(24, 24, (r, clr) => {
  r(1, 0, 22, 24, o.line); r(0, 1, 24, 22, o.line); r(1, 1, 22, 22, o.b); r(1, 1, 22, 1, o.a); r(1, 1, 1, 22, o.a); r(1, 22, 22, 1, o.c); r(22, 1, 1, 22, o.c); if (o.band) { r(3, 3, 18, 18, o.line); r(4, 4, 16, 16, o.in); if (o.open) clr(7, 7, 10, 10); r(4, 4, 16, 1, o.inS); r(4, 4, 1, 16, o.inS); r(19, 5, 1, 15, o.inH); r(5, 19, 15, 1, o.inH); for (const [x, y] of [[1, 1], [20, 1], [1, 20], [20, 20]]) { r(x, y, 3, 3, o.line); r(x, y, 2, 2, o.stud); r(x, y, 1, 1, o.studH); } } else { r(2, 2, 20, 20, o.in); }
});
export function installFrames() {
  const s = document.documentElement.style; const L = '#0b0e12';
  s.setProperty('--f-panel', box({ line: L, a: '#d79a56', b: '#95602f', c: '#5a3719', band: 1, open: 1, in: '#252d35', inS: '#191f25', inH: '#3d4955', stud: '#ffd35c', studH: '#fff3bf' }));
  s.setProperty('--f-stone', box({ line: L, a: '#a7b2be', b: '#606b77', c: '#3e4852', band: 1, open: 1, in: '#252d35', inS: '#181e24', inH: '#2e3740', stud: '#ffd35c', studH: '#fff3bf' }));
  s.setProperty('--f-slot', box({ line: L, a: '#13181d', b: '#303942', c: '#647281', in: '#303943' })); s.setProperty('--f-slot-on', box({ line: '#3a2205', a: '#fff3bf', b: '#ffd35c', c: '#d08a20', in: '#5a4223' }));
  // Zemin: üst üste oturan bazalt blokları. Fark az tutulur, yazı okunur kalır.
  s.setProperty('--f-tas', paint(32, 32, (r) => { r(0, 0, 32, 32, '#252d35'); for (const [x, y, w, h] of [[0, 0, 13, 9], [13, 0, 19, 9], [0, 9, 21, 8], [21, 9, 11, 8], [0, 17, 9, 8], [9, 17, 16, 8], [25, 17, 7, 8], [0, 25, 17, 7], [17, 25, 15, 7]]) { r(x, y, w, 1, '#2a333c'); r(x, y, 1, h, '#283039'); r(x, y + h - 1, w, 1, '#20262d'); r(x + w - 1, y, 1, h, '#20262d'); } for (const [x, y] of [[4, 3], [19, 5], [27, 3], [6, 13], [15, 11], [25, 14], [4, 21], [17, 20], [28, 21], [9, 28], [23, 29]]) r(x, y, 2, 1, '#2c343c'); }));
  const btn = (a, b, c, l = L) => paint(24, 24, (r) => { r(1, 0, 22, 24, l); r(0, 1, 24, 22, l); r(1, 1, 22, 21, b); r(1, 1, 22, 2, a); r(1, 18, 22, 5, c); r(1, 1, 1, 17, a); });
  const dn = (a, b, c, l = L) => paint(24, 24, (r) => { r(1, 0, 22, 24, l); r(0, 1, 24, 22, l); r(1, 1, 22, 22, b); r(1, 1, 22, 3, c); r(1, 21, 22, 2, a); });
  for (const [k, a, b, c] of [['go', '#ffe59a', '#ff9d3c', '#c4551a'], ['moss', '#c9f7a6', '#59b765', '#2c7a4a'], ['pond', '#afbecc', '#505f6f', '#2f3842'], ['rust', '#ffb59d', '#d1553a', '#8a2c20'], ['glac', '#d6f6ff', '#4bb4e0', '#22749f']]) { s.setProperty('--b-' + k, btn(a, b, c)); s.setProperty('--b-' + k + '-d', dn(a, b, c)); }
}
