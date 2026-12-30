import { ITEMS, ANY } from './items.js';
/** Yığınlı çanta: ilk 9 göz kısayol çubuğudur. */
export class Bag {
  constructor(n = 36, s = null) { this.s = Array.from({ length: n }, (_, i) => { const q = s?.[i]; return q && ITEMS[q.id] ? { id: q.id, n: Math.max(1, Math.min(999, q.n | 0)) } : null; }); this.on = null; this.free = false; /* yaratıcı mod: kullanılan eşya eksilmez */ }
  count(id) { const f = ANY[id]; let n = 0; for (const q of this.s) if (q && (f ? f.includes(q.id) : q.id === id)) n += q.n; return n; }
  has(id) { return this.s.some((q) => q?.id === id); }
  room(id, n = 1) { const m = ITEMS[id].stack; let r = 0; for (const q of this.s) r += !q ? m : q.id === id ? m - q.n : 0; return r >= n; }
  /** Sığmayan miktarı döndürür. */
  add(id, n = 1) { const m = ITEMS[id]?.stack; if (!m) return 0; for (const q of this.s) if (q && q.id === id && q.n < m && n > 0) { const k = Math.min(n, m - q.n); q.n += k; n -= k; } for (let i = 0; i < this.s.length && n > 0; i++) if (!this.s[i]) { const k = Math.min(n, m); this.s[i] = { id, n: k }; n -= k; } this.on?.(); return n; }
  take(id, n = 1) { if (this.free) return true; if (this.count(id) < n) return false; const f = ANY[id]; for (let i = this.s.length - 1; i >= 0 && n > 0; i--) { const q = this.s[i]; if (!q || !(f ? f.includes(q.id) : q.id === id)) continue; const k = Math.min(n, q.n); q.n -= k; n -= k; if (q.n <= 0) this.s[i] = null; } this.on?.(); return true; }
  use(i, n = 1, force = false) { const q = this.s[i]; if (!q || (this.free && !force)) return; q.n -= n; if (q.n <= 0) this.s[i] = null; this.on?.(); }
  can(r) { return this.free || Object.entries(r.need).every(([k, n]) => this.count(k) >= n); }
  craft(r) { if (!this.can(r) || !this.room(r.out, r.n)) return false; for (const [k, n] of Object.entries(r.need)) this.take(k, n); this.add(r.out, r.n); return true; }
  /** Sürükle-bırak: iki göz arasında taşı, birleştir ya da yer değiştir. */
  static move(A, i, B, j, half = false) { const a = A.s[i], b = B.s[j]; if (!a || (A === B && i === j)) return; if (half && a.n > 1 && (!b || b.id === a.id)) { const k = Math.min(Math.ceil(a.n / 2), b ? ITEMS[a.id].stack - b.n : 999); if (k > 0) { if (b) b.n += k; else B.s[j] = { id: a.id, n: k }; a.n -= k; if (!a.n) A.s[i] = null; } } else if (b && b.id === a.id && ITEMS[a.id].stack > 1) { const k = Math.min(a.n, ITEMS[a.id].stack - b.n); b.n += k; a.n -= k; if (!a.n) A.s[i] = null; } else { A.s[i] = b; B.s[j] = a; } A.on?.(); if (B !== A) B.on?.(); }
  sort() { const o = ['weapon', 'tool', 'armor', 'relic', 'use', 'food', 'seed', 'heart', 'mat', 'block']; const r = this.s.slice(9).filter(Boolean); const m = new Map(); for (const q of r) { if (ITEMS[q.id].stack === 1) m.set(Symbol(), q); else if (m.has(q.id)) m.get(q.id).n += q.n; else m.set(q.id, { ...q }); } const out = []; for (const q of m.values()) { let n = q.n; const st = ITEMS[q.id].stack; while (n > 0) { out.push({ id: q.id, n: Math.min(st, n) }); n -= st; } } out.sort((a, b) => o.indexOf(ITEMS[a.id].kind) - o.indexOf(ITEMS[b.id].kind) || a.id.localeCompare(b.id)); for (let i = 9; i < this.s.length; i++) this.s[i] = out[i - 9] || null; this.on?.(); }
  json() { return this.s.map((q) => (q ? { id: q.id, n: q.n } : 0)); }
}
