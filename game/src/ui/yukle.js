// Yükleme ekranı: dünya hazırlandıkça küçük bir ada blok blok kurulur, sonunda Prizma yanar.
import { h, clamp } from '../core/util.js'; import { B, BLOCKS } from '../world/blocks.js'; import { cubeSprite } from '../game/icons.js';
const IN = [['Kaya katmanları diziliyor', 0], ['Toprak ve su yayılıyor', 0.3], ['Ağaçlar dikiliyor', 0.52], ['Kırık Taç yükseliyor', 0.72], ['Prizma uyanıyor', 0.93]];
const TH = [
  { art: ['yggrath', 'ignarok', 'sahmeran', 'vhalgrim', 'camp', 'tengiz'], top: 'GRASS', in: 'DIRT', deep: 'STONE', ore: ['COPPER_ORE', 'COAL_ORE', 'CRYSTAL_ORE'], log: 'OAK_LOG', leaf: 'OAK_LEAVES', col: 'STONE_BRICK', run: 'RUNE_BRICK', path: 'MARBLE' },
  { art: ['nyxaal'], top: 'PAPER', in: 'INKSTONE', deep: 'INKSTONE', ore: ['INK_BRICK', 'INKSTONE', 'INK_BRICK'], log: 'INK_LOG', leaf: 'INKSTONE', col: 'INK_BRICK', run: 'INK_LAMP', path: 'INK_BRICK' },
  { art: ['oktaron'], top: 'GRASS', in: 'CLOUDSTONE', deep: 'CLOUDSTONE', ore: ['PRISM_MINT', 'PRISM_BLUE', 'PRISM_AMBER'], log: 'BIRCH_LOG', leaf: 'OAK_LEAVES', col: 'MARBLE', run: 'GOLD_TRIM', path: 'MARBLE' },
];
const N = 9, C = 4, rnd = (a, b, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
function island(T) {
  const L = [], put = (x, y, z, k, w) => k in B && L.push({ x, y, z, id: B[k], w: w + rnd(x, z, y) * 0.1 });
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) { const r = Math.hypot(x - C, z - C) + rnd(x, z) * 0.7; if (r > 4.7) continue; const D = Math.round((4.9 - r) * 0.95); for (let y = -D; y < -1; y++) put(x, y, z, rnd(x, z, y) > 0.86 ? T.ore[(rnd(z, x, y) * 3) | 0] : T.deep, 0.02 + (y + 5) * 0.04); if (D > 0) put(x, -1, z, T.in, 0.26); const yol = x === C && z > C; put(x, 0, z, yol || r < 1.6 ? T.path : T.top, 0.36); }
  const tree = (x, z, n) => { for (let y = 1; y <= n; y++) put(x, y, z, T.log, 0.5 + y * 0.02); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let y = 0; y < 2; y++) if ((a || b || y) && !(a && b && (y || rnd(x + a, z + b) > 0.6))) put(x + a, n + y, z + b, T.leaf, 0.58 + y * 0.05); };
  tree(1, 5, 3); tree(6, 1, 4); tree(7, 6, 2); const S = [[2, 2, 4], [2, 6, 1], [6, 3, 2]]; for (const [x, z, n] of S) for (let y = 1; y <= n; y++) put(x, y, z, y === n ? T.run : T.col, 0.74 + y * 0.025);
  return L.sort((a, b) => a.x + a.z - b.x - b.z || a.y - b.y || a.x - b.x);
}
export class Loading {
  constructor(name, tips) { this.tips = tips; this.r = 0; this.v = 0; this.on = false; this.c = h('canvas', { width: 560, height: 560, 'aria-hidden': 'true' });
    this.el = h('div.load', { role: 'status' }, (this.bg = h('div.ld-bg')), h('div.ld-in', this.c, h('div.ld-t', (this.h = h('h2', name)), (this.s = h('p.ld-s', h('span'), h('b'))), h('div.ld-bar', { role: 'progressbar' }, ...['d2', 'iso', 'd3'].map((m) => h('i.' + m, h('u')))), (this.p = h('p.ld-tip'))))); this.u = [...this.el.querySelectorAll('.ld-bar u')]; this.show(name); }
  show(name, realm = 0) { const T = TH[realm] || TH[0]; this.r = this.v = 0; this.L = island(T); this.on = true; this.last = performance.now(); this.t = 0; if (name) this.h.textContent = name; this.p.textContent = this.tips[(Math.random() * this.tips.length) | 0]; this.bg.style.backgroundImage = `url(${import.meta.env.BASE_URL}art/${T.art[(Math.random() * T.art.length) | 0]}.webp)`; this.el.classList.remove('off'); this.paint(); cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.tick); }
  set(r) { this.r = Math.max(this.r, clamp(r)); }
  hide() { this.r = 1; this.el.classList.add('off'); setTimeout(() => { if (this.el.classList.contains('off')) this.stop(); }, 900); }
  stop() { this.on = false; cancelAnimationFrame(this.raf); }
  tick = (n) => { if (!this.on) return; this.raf = requestAnimationFrame(this.tick); const dt = Math.min(0.1, (n - this.last) / 1000); this.last = n; this.t += dt; this.v += (Math.max(this.r, Math.min(0.12, this.t * 0.1)) - this.v) * Math.min(1, dt * (this.r >= 1 ? 9 : 3.5)); this.paint(); };
  paint() {
    const v = this.v, t = this.t, g = this.c.getContext('2d'), W = 560, X = 30, Y = 15.7, Z = 34.3; g.clearRect(0, 0, W, W); const bob = Math.sin(t * 1.2) * 5, ox = W / 2, oy = 266 + bob;
    const gl = g.createRadialGradient(ox, oy + 60, 20, ox, oy + 60, 260); gl.addColorStop(0, `rgba(255,211,92,${0.1 + v * 0.22})`); gl.addColorStop(1, 'rgba(255,211,92,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, W); g.imageSmoothingEnabled = true;
    for (const b of this.L) { const k = clamp((v * 1.02 - b.w * 0.92) / 0.07); if (k <= 0) continue; const e = 1 - Math.pow(1 - k, 3), a = b.x - C, c = b.z - C; g.globalAlpha = Math.min(1, k * 2); g.drawImage(cubeSprite(BLOCKS[b.id]), ox + (a - c) * X - 30.6, oy + (a + c) * Y - b.y * Z - (1 - e) * 140 - 16.2, 61.2, 67.4); }
    g.globalAlpha = 1; const p = clamp((v - 0.2) / 0.78), py = oy - 92 - Math.sin(t * 2) * 6, R = 20 + p * 16, tw = Math.sin(t * 0.9) * 0.16; if (p > 0) { // Prizma: üç yüzü üç boyutun rengi
      g.save(); g.translate(ox, py); g.rotate(tw); g.globalAlpha = 0.35 + p * 0.65; g.shadowColor = '#ffe9a0'; g.shadowBlur = 10 + p * 34 + Math.sin(t * 5) * 5 * p; const q = R * 0.866, F = [['#5cc8ff', [0, -R], [q, -R / 2], [0, 0], [-q, -R / 2]], ['#5fe3a1', [-q, -R / 2], [0, 0], [0, R], [-q, R / 2]], ['#ffb648', [q, -R / 2], [0, 0], [0, R], [q, R / 2]]]; const gap = (1 - p) * 9; F.forEach(([c, ...L], i) => { const [mx, my] = [[0, -gap], [-gap, gap * 0.6], [gap, gap * 0.6]][i]; g.fillStyle = c; g.beginPath(); L.forEach(([x, y], j) => (j ? g.lineTo(x + mx, y + my) : g.moveTo(x + mx, y + my))); g.fill(); g.shadowBlur = 0; }); g.restore();
      if (v > 0.9) { const l = (v - 0.9) * 10; const B1 = g.createLinearGradient(0, 0, 0, py); B1.addColorStop(0, 'rgba(255,240,190,0)'); B1.addColorStop(1, `rgba(255,240,190,${0.55 * l})`); g.fillStyle = B1; g.fillRect(ox - 7 * l, 0, 14 * l, py - R); }
      for (let i = 0; i < 10; i++) { const a = t * (0.5 + rnd(i, 1) * 0.5) + i * 0.63, d = 46 + rnd(i, 2) * 70; g.fillStyle = ['#ffb648', '#5fe3a1', '#5cc8ff'][i % 3]; g.globalAlpha = p * (0.5 + 0.5 * Math.sin(t * 3 + i)); g.fillRect(Math.round(ox + Math.cos(a) * d), Math.round(py + 26 + Math.sin(a) * d * 0.42), 5, 5); } g.globalAlpha = 1; }
    this.u.forEach((u, i) => { u.style.transform = `scaleX(${clamp(v * 3 - i)})`; }); const st = IN.filter(([, w]) => v >= w).pop()[0], pc = '%' + Math.round(clamp(v) * 100); if (this.s.firstChild.textContent !== st) this.s.firstChild.textContent = st; if (this.s.lastChild.textContent !== pc) this.s.lastChild.textContent = pc;
  }
  remove() { this.stop(); this.el.remove(); }
}
