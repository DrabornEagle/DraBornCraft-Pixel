import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
// Motor WebGL istediği için yalnız çözünürlük ayarının kendisi alınıp denenir.
const src = readFileSync(new URL('../src/render/engine.js', import.meta.url), 'utf8'); const SCALE = JSON.parse(src.match(/const SCALE = (\[.*?\]);/)[1]); const a = src.indexOf('  pace(dt) {'), b = src.indexOf('\n  }\n', a); const pace = new Function('SCALE', 'return function ' + src.slice(a, b + 4).trim())(SCALE);
const run = (cost, secs, e = { smart: true, step: 0, resize() {} }) => { for (let t = 0; t < secs;) { const dt = cost(SCALE[e.step || 0]); pace.call(e, dt); t += dt; } return e; };
test('yavaş ekran kartında çözünürlük iner', () => { const e = run((k) => Math.max(1 / 60, 0.034 * k * k), 40); assert.ok(e.step >= 2, 'kademe ' + e.step); });
test('hızlı cihazda Full HD kalır', () => assert.equal(run(() => 1 / 60, 60).step, 0));
test('30 kareye kilitli cihazda boşuna inmez', () => assert.equal(run(() => 1 / 30, 50).step, 0));
test('cihaz rahatlayınca geri çıkar', () => { const e = run((k) => 0.034 * k * k, 30); assert.ok(e.step > 0); run(() => 1 / 60, 240, e); assert.equal(e.step, 0); });
test('kapatılınca tam çözünürlüğe döner', () => { const e = run((k) => 0.05 * k * k, 30); e.smart = false; run(() => 1 / 60, 1, e); assert.equal(e.step, 0); });
