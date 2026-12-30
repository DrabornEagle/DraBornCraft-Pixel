// Karakter yaratma: değişiklikler anında kamp ateşinin başındaki kahramana yansır.
import { h } from '../core/util.js';
import { SKINS, HAIR_COLORS, EYES, HAIRS, CLOTH, OUTFITS, CAPES, BODIES, ORIGINS, randomLook, cleanLook } from '../entity/human.js';
import { audio } from '../audio/audio.js';
import { iconURL } from '../game/icons.js';
import { ITEMS } from '../game/items.js';
const hex = (c) => '#' + c.toString(16).padStart(6, '0'); const OI = { hunter: 'bow_crystal', miner: 'iron_pick', mage: 'staff_ember', guard: 'iron_sword' };
export function creator(look, { onChange, onDone, done = 'Kaydet', title = 'Karakterin' }) {
  let L = cleanLook(look); const set = (k, v) => { L = { ...L, [k]: v }; audio.sfx('tick'); onChange(L); draw(); }; const body = h('div.cr-b');
  const sw = (label, k, arr, names) => h('fieldset.cr-f', h('legend', label), h('div.cr-sw', ...arr.map((c, i) => h('button' + (L[k] === i ? '.on' : ''), { style: { '--c': hex(c) }, 'aria-label': `${label} ${names?.[i] || i + 1}`, 'aria-pressed': String(L[k] === i), onclick: () => set(k, i) }))));
  const step = (label, k, arr) => h('div.cr-s', h('span', label), h('button', { 'aria-label': 'Önceki ' + label, onclick: () => set(k, (L[k] + arr.length - 1) % arr.length) }, '‹'), h('b', arr[L[k]].name || arr[L[k]]), h('button', { 'aria-label': 'Sonraki ' + label, onclick: () => set(k, (L[k] + 1) % arr.length) }, '›'));
  let tab = 'origin'; const T = { origin: 'Köken', body: 'Beden', cloth: 'Kıyafet' };
  const V = { origin: () => [h('div.cr-o', ...ORIGINS.map((o) => h('button' + (L.origin === o.id ? '.on' : ''), { 'aria-pressed': String(L.origin === o.id), onclick: () => set('origin', o.id) }, h('img', { src: iconURL(ITEMS[OI[o.id]]), alt: '' }), h('b', o.name), h('span', o.desc))))], body: () => [step('Yapı', 'body', BODIES), step('Saç', 'hair', HAIRS), sw('Saç rengi', 'hairC', HAIR_COLORS), sw('Ten', 'skin', SKINS), sw('Göz', 'eyes', EYES)], cloth: () => [step('Kıyafet', 'outfit', OUTFITS), h('p.cr-n', OUTFITS[L.outfit].desc), sw('Ana renk', 'c1', CLOTH), sw('İkinci renk', 'c2', CLOTH), step('Pelerin', 'cape', CAPES), L.cape ? sw('Pelerin rengi', 'capeC', CLOTH) : null] };
  const tabs = h('div.tabs', { role: 'tablist' }); const draw = () => { tabs.replaceChildren(...Object.entries(T).map(([k, n]) => h('button' + (tab === k ? '.on' : ''), { role: 'tab', 'aria-selected': String(tab === k), onclick: () => { tab = k; audio.sfx('tick'); draw(); } }, n))); const y = body.scrollTop; body.replaceChildren(...V[tab]().filter(Boolean)); body.scrollTop = y; }; draw();
  return h('section.panel.cr', h('h2', title), tabs, body, h('div.row', h('button.btn', { onclick: () => { L = randomLook(); audio.sfx('equip'); onChange(L); draw(); } }, 'Rastgele'), h('button.btn.go', { onclick: () => onDone(L) }, done)));
}
