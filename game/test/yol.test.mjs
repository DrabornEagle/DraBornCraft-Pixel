import test from 'node:test'; import assert from 'node:assert/strict';
import { step, bestPick, Route, SRC } from '../src/game/rota.js'; import { Bag } from '../src/game/inv.js'; import { ITEMS, QUESTS, KADIM } from '../src/game/items.js'; import { B } from '../src/world/blocks.js';
const ctx = (bag, o = {}) => ({ pick: bestPick(bag), near: () => false, known: () => false, ...o });
const bag = (o) => { const b = new Bag(36); for (const [k, n] of Object.entries(o)) b.add(k, n); return b; };
test('yol gösterici sıradaki adımı doğru bulur', () => {
  let b = bag({}); assert.equal(step(b, 'WORKBENCH', 1, ctx(b)).id, 'LOG');
  b = bag({ OAK_LOG: 1 }); assert.equal(step(b, 'WORKBENCH', 1, ctx(b)).out, 'PLANKS'); b = bag({ PLANKS: 4 }); assert.equal(step(b, 'WORKBENCH', 1, ctx(b)).out, 'WORKBENCH');
  b = bag({ OAK_LOG: 5 }); assert.equal(step(b, 'coal', 6, ctx(b)).do, 'craft', 'kazma yokken önce kazma yapılır'); b = bag({ wood_pick: 1 }); assert.equal(step(b, 'coal', 6, ctx(b)).id, 'coal');
  b = bag({ wood_pick: 1, raw_copper: 1, coal: 1, FURNACE: 1 }); assert.deepEqual([step(b, 'copper', 1, ctx(b)).do, step(b, 'copper', 1, ctx(b, { known: () => true })).do, step(b, 'copper', 1, ctx(b, { near: () => true })).do], ['place', 'goto', 'craft']);
  b = bag({ copper: 1 }); assert.equal(step(b, 'copper', 1, ctx(b)), null);
});
test('üretim görevleri baştan sona izlenince biter', () => {
  for (const q of QUESTS.filter((x) => x.type === 'craft' || x.type === 'have')) { const b = new Bag(60); const id = q.any || q.id2; let k = 0; for (; k < 200; k++) { const s = step(b, id, q.n || 1, ctx(b, { near: (u) => ({ workbench: b.count('WORKBENCH'), furnace: b.count('FURNACE'), anvil: b.count('RUNE_ANVIL') })[u] > 0 })); if (!s) break; assert.ok(['gather', 'craft', 'hunt'].includes(s.do), q.id + ' takıldı: ' + JSON.stringify(s)); if (s.do === 'craft') assert.ok(b.craft(s.rec), q.id + ' üretilemedi: ' + s.out); else b.add({ LOG: 'OAK_LOG', ROCK: 'COBBLE' }[s.id] || s.id, 1); } assert.ok(k < 200, q.id + ' bitmedi'); }
});
test('kaynak blokları ve kadim eşyaları tanımlı', () => { for (const k in SRC) for (const b of SRC[k].b || []) assert.ok(B[b], b); for (const k in KADIM) for (const i of ['heart_', 'w_', 'charm_']) assert.ok(ITEMS[i + k], i + k); });
const world = (f) => ({ solid: (x, y, z) => f(x, y, z) === 1, liquid: (x, y, z) => (f(x, y, z) === 2 ? 1 : f(x, y, z) === 3 ? 2 : 0) });
const solve = (w, a, b, o) => { const r = new Route(w, a, b, o); let n = 0; while (!r.run(100)) assert.ok(++n < 50); return r; };
test('yol duvarın çevresinden dolaşır, lava basmaz, yüksek duvara tırmanmaz', () => {
  const w = world((x, y, z) => (y < 10 ? (x === 12 && z > 6 ? 3 : 1) : x === 5 && Math.abs(z) < 6 && y < 13 ? 1 : 0)); const r = solve(w, [0.5, 10, 0.5], [18.5, 10, 0.5]); assert.ok(r.full); for (const [x, y, z] of r.path) { assert.equal(y, 10); assert.ok(!(Math.floor(x) === 5 && Math.abs(Math.floor(z)) < 6)); } for (let i = 1; i < r.path.length; i++) assert.ok(Math.abs(r.path[i][0] - r.path[i - 1][0]) <= 1);
  const lav = solve(world((x, y) => (y < 10 ? (x === 6 ? 3 : 1) : 0)), [0.5, 10, 0.5], [12.5, 10, 0.5]); assert.ok(!lav.full); assert.ok(lav.path.every(([x]) => x < 6));
});
test('basamak çıkar, uzak hedefe doğru ilerler, 2B’de şeritten ayrılmaz', () => {
  const s = solve(world((x, y) => (y < 10 + Math.max(0, Math.min(6, Math.floor(x))) ? 1 : 0)), [0.5, 10, 0.5], [9.5, 16, 0.5]); assert.ok(s.full); assert.equal(s.path.at(-1)[1], 16);
  const far = solve(world((x, y) => (y < 10 ? 1 : 0)), [0.5, 10, 0.5], [400, 10, 200]); assert.ok(far.path.length > 15); const e = far.path.at(-1); assert.ok(e[0] > 15 && e[2] > 5);
  const l = solve(world((x, y) => (y < 10 ? 1 : 0)), [0.5, 10, 3.5], [14.5, 10, 9.5], { lane: 3 }); assert.ok(l.path.every(([, , z]) => z === 3.5)); assert.ok(l.path.at(-1)[0] > 12);
  const kapali = solve(world((x, y, z) => (y < 10 || (Math.max(Math.abs(x), Math.abs(z)) === 2 && y < 14) ? 1 : 0)), [0.5, 10, 0.5], [30, 10, 0.5]); assert.ok(kapali.path.length < 5);
});
