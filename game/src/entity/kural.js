// Düşman kuralları: kaç tane doğar, kim saldırır, kim sırasını bekler, kim kimi iter. Saf kod, testi test/kural.test.mjs.
/** Sakin kurt da düşman sayılır: gündüz saldırmasa bile sayıya girer. */
export const isFoe = (d) => d.ai !== 'graze' && !d.neutral;
export const ANIMALS = 4;
export const foeCap = ({ night, cave, realm }) => (cave || realm ? 4 : night ? 5 : 3);
/** Bir düşman grubundan sonra yenisi gelene kadar geçen süre (sn) */
export const foeRest = (night) => (night ? 7 : 14);
/** Sınırı aşan düşmanlardan en uzaktaki, dövüşte olmayanı seçer (arkadaşlar buluşunca sayı katlanmasın). l: [{m, d}] */
export function surplus(l, cap) { if (l.length <= cap + 2) return null; let b = null; for (const q of l) if (q.own && !q.m.angry && !q.m.boss && q.d > 24 && (!b || q.d > b.d)) b = q; return b && b.m; }
/** Aynı hedefe aynı anda en çok `max` düşman vurur, gerisi çevrede bekler. Vuran bir süre geri çekilir, sıra ötekine geçer.
 *  l: [{m, d, dx, mine}] — d hedefe uzaklık, dx hedefe göre yatay konum, dy yükseklik farkı (ağaç tepesindeki sıra tutmaz). flat: 2B düzlem, her yandan bir kişi. */
export function turns(l, { max = 2, flat = false } = {}) {
  let left = max; const side = { [-1]: 0, 1: 0 }; const s = (q) => Math.sign(q.dx) || 1;
  for (const q of l) if (!q.mine && q.d < 3) { left--; side[s(q)]++; }
  const o = l.filter((q) => q.mine).sort((a, b) => key(a) - key(b)); const rank = { [-1]: 0, 1: 0, 0: 0 };
  if (flat) o.sort((a, b) => a.d - b.d || 0); // 2B'de sıra bozulmaz: öndeki dinlenirken arkadaki onun içinden geçip gelmez
  for (const q of o) { const k = s(q), far = Math.abs(q.dy || 0) > 4, ok = left > 0 && !far && !(flat && (side[k] || q.m.restT > 0)); q.m.turn = ok; if (ok) { left--; side[k]++; } else if (flat && !far && q.m.restT > 0) side[k]++; }
  for (const q of [...o].sort((a, b) => a.d - b.d)) if (!q.m.turn) q.m.rank = rank[flat ? s(q) : 0]++; // bekleyenler uzaklığa göre dizilir, birbirinin içinden geçmez
}
const key = (q) => q.d + (Math.abs(q.dy || 0) > 4 ? 40 : 0) - (q.m.turn ? 2 : 0) - (q.m.atkT > 0 ? 99 : 0) + (q.m.restT > 0 ? 7 : 0);
/** Çakışan gövdelerden uzaklaştıran hız. l: [{x, y, z, w, h, k?}] */
export function apart(m, l, flat, gap = 0.3) {
  let px = 0, pz = 0; for (const q of l) { if (q === m) continue; const r = m.w + q.w + gap; const dx = m.x - q.x, dz = m.z - q.z; if (Math.abs(dx) > r || Math.abs(dz) > (flat ? 1.6 : r) || m.y > q.y + q.h || q.y > m.y + m.h) continue; const d = flat ? Math.abs(dx) : Math.hypot(dx, dz); if (d >= r) continue; const f = 7 * (1 - d / r) * (q.k || 1); if (d < 0.05) { const a = tie(m, q); px += (flat ? Math.sign(Math.cos(a)) : Math.cos(a)) * f; if (!flat) pz += Math.sin(a) * f; } else { px += dx / d * f; if (!flat) pz += dz / d * f; } }
  const L = Math.hypot(px, pz); return L > 7 ? [px / L * 7, pz / L * 7] : [px, pz];
}
const num = (q) => { const s = String(q.id || ''); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; };
/** Tam üst üste gelen iki gövde ters yönlere ayrılır */
function tie(a, b) { const x = num(a), y = num(b), t = (x + y) % 6.28; return x < y ? t : t + Math.PI; }
export const spin = (m) => (num(m) % 2 ? 1 : -1);
/** Sırasını bekleyenin hızı: hedefin çevresinde halka, 2B'de kendi yanında kuyruk. dx, dz: hedefe doğru. */
export function wait(m, dx, dz, sp, flat) {
  const L = Math.hypot(dx, dz) || 1, R = m.w + 3.9 + (m.rank || 0) * (flat ? 1.3 : 0.45), c = (v) => Math.max(-1, Math.min(1, v));
  if (flat) { const s = Math.sign(-dx) || 1; return [c((dx + s * R) * 1.5) * sp * 0.8, c(dz * 2) * sp * 0.4]; }
  const k = c((L - R) * 1.4) * 0.8, t = 0.42 * spin(m); return [(dx * k - dz * t) / L * sp, (dz * k + dx * t) / L * sp];
}
