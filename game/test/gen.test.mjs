import test from 'node:test'; import assert from 'node:assert/strict';
import { Gen } from '../src/world/gen.js'; import { B, BLOCKS } from '../src/world/blocks.js'; import { idx } from '../src/world/const.js';
const has = (g, realm, p, id) => { const m = new Map(); const get = (cx, cz) => { const k = cx + ',' + cz; if (!m.has(k)) m.set(k, g.chunk(realm, cx, cz)); return m.get(k); }; for (let dy = -7; dy < 12; dy++) for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) { const x = p.x + dx, z = p.z + dz, y = p.y + dy; if (y < 0 || y > 95) continue; const c = get(x >> 4, z >> 4); if (c[idx(x & 15, y, z & 15)] === id) return true; } return false; };
test('dünya belirlenimci ve geçerli bloklardan oluşur', () => {
  const a = new Gen(42), b = new Gen(42); for (const [r, x, z] of [[0, 0, 0], [0, 12, -9], [1, 3, 0], [2, 1, 1]]) { const c = a.chunk(r, x, z); assert.deepEqual(c, b.chunk(r, x, z)); for (const v of c) assert.ok(v === 0 || BLOCKS[v], 'bilinmeyen blok ' + v); }
});
for (const seed of [1, 777, 20261229]) test('her tohumda 8 muhafız sunağı ve iki geçit bulunur: ' + seed, () => {
  const g = new Gen(seed); const bosses = g.pois.flat().filter((p) => p.boss).map((p) => p.boss).sort();
  assert.deepEqual(bosses, ['ignarok', 'morvenna', 'nyxaal', 'oktaron', 'sarhazar', 'umbrax', 'vhalgrim', 'yggrath']);
  for (const p of g.pois.flat().filter((q) => q.boss)) assert.ok(has(g, p.realm, { ...p, y: p.y + 1 }, B.ALTAR), p.boss + ' sunağı yok');
  assert.equal(g.pois[0].filter((p) => p.type === 'portal').length, 2);
  const s = g.spawn(0); const c = g.chunk(0, Math.floor(s.x) >> 4, Math.floor(s.z) >> 4); const at = (y) => c[idx(Math.floor(s.x) & 15, y, Math.floor(s.z) & 15)]; assert.equal(at(Math.floor(s.y)), 0); assert.ok(BLOCKS[at(Math.floor(s.y) - 1)].solid);
});
