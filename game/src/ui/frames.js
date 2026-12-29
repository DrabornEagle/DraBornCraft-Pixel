// Piksel çerçeveler: 9 dilimli kenarlıklar küçük tuvallere çizilir, CSS'e değişken olarak verilir.
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f((x, y, W, H, col) => { g.fillStyle = col; g.fillRect(x, y, W, H); }, (x, y, W, H) => g.clearRect(x, y, W, H)); return `url(${c.toDataURL()})`; };
const box = (o) => paint(24, 24, (r, clr) => {
  r(1, 0, 22, 24, o.line); r(0, 1, 24, 22, o.line); r(1, 1, 22, 22, o.b); r(1, 1, 22, 1, o.a); r(1, 1, 1, 22, o.a); r(1, 22, 22, 1, o.c); r(22, 1, 1, 22, o.c); if (o.band) { r(3, 3, 18, 18, o.line); r(4, 4, 16, 16, o.in); r(4, 4, 16, 1, o.inS); r(4, 4, 1, 16, o.inS); r(19, 5, 1, 15, o.inH); r(5, 19, 15, 1, o.inH); for (const [x, y] of [[1, 1], [20, 1], [1, 20], [20, 20]]) { r(x, y, 3, 3, o.line); r(x, y, 2, 2, o.stud); r(x, y, 1, 1, o.studH); } } else { r(2, 2, 20, 20, o.in); }
});
export function installFrames() {
  const s = document.documentElement.style; const L = '#0a1a1f';
  s.setProperty('--f-panel', box({ line: L, a: '#d79a56', b: '#95602f', c: '#5a3719', band: 1, in: '#153841', inS: '#0e2830', inH: '#22535d', stud: '#ffd35c', studH: '#fff3bf' }));
  s.setProperty('--f-stone', box({ line: L, a: '#8fb0ae', b: '#54777a', c: '#33525a', band: 1, in: '#12303a', inS: '#0c232b', inH: '#1d4852', stud: '#8fe0c8', studH: '#e6fff6' }));
  s.setProperty('--f-slot', box({ line: L, a: '#0c242b', b: '#1b454f', c: '#4d8b90', in: '#1d4a54' })); s.setProperty('--f-slot-on', box({ line: '#3a2205', a: '#fff3bf', b: '#ffd35c', c: '#d08a20', in: '#2f6a6c' }));
  const btn = (a, b, c, l = L) => paint(24, 24, (r) => { r(1, 0, 22, 24, l); r(0, 1, 24, 22, l); r(1, 1, 22, 21, b); r(1, 1, 22, 2, a); r(1, 18, 22, 5, c); r(1, 1, 1, 17, a); });
  const dn = (a, b, c, l = L) => paint(24, 24, (r) => { r(1, 0, 22, 24, l); r(0, 1, 24, 22, l); r(1, 1, 22, 22, b); r(1, 1, 22, 3, c); r(1, 21, 22, 2, a); });
  for (const [k, a, b, c] of [['go', '#ffe59a', '#ff9d3c', '#c4551a'], ['moss', '#c9f7a6', '#59b765', '#2c7a4a'], ['pond', '#8fd6cf', '#2f7d84', '#1a525c'], ['rust', '#ffb59d', '#d1553a', '#8a2c20'], ['glac', '#d6f6ff', '#4bb4e0', '#22749f']]) { s.setProperty('--b-' + k, btn(a, b, c)); s.setProperty('--b-' + k + '-d', dn(a, b, c)); }
}
