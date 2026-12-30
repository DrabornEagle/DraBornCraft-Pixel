import { h } from '../core/util.js';
import { QUALITY } from '../render/engine.js';
import { audio } from '../audio/audio.js';
import { packs } from '../launcher/packs.js';
import { saveCfg } from '../core/store.js';
/** Oyun içi ve launcher ayarları aynı görünümü paylaşır. ctx: {e, cfg, world?} */
export function settingsView(ctx) {
  const c = ctx.cfg; const root = h('div.stack'); const sw = (k, d = true) => { const b = h('button.sw' + ((c[k] ?? d) ? '.on' : ''), { role: 'switch', 'aria-checked': String(c[k] ?? d), 'aria-label': k, onclick: () => { c[k] = !(c[k] ?? d); b.classList.toggle('on', c[k]); b.setAttribute('aria-checked', String(c[k])); saveCfg(c); audio.sfx('tick'); } }); return b; }; const range = (k, a, b, s, d, f) => h('input', { type: 'range', min: a, max: b, step: s, value: c[k] ?? d, 'aria-label': k, oninput: (e) => { c[k] = +e.target.value; f?.(c[k]); saveCfg(c); } });
  const q = h('select.field', { onchange: () => { c.quality = q.value; saveCfg(c); ctx.e.setQuality(c.quality); if (ctx.world) { ctx.world.radius = ctx.e.q.radius; ctx.world.makeMaterials(); ctx.world.requestRelief(); } } }, ...Object.entries(QUALITY).map(([k, v]) => h('option', { value: k, selected: k === ctx.e.qname }, v.name)));
  root.append(h('div.set', h('label', 'Görüntü kalitesi', h('small', 'Standart Full HD’dir. Telefonun ısınırsa düşür.')), q, h('label', 'Akıllı çözünürlük', h('small', 'Kare hızı düşerse çözünürlüğü geçici olarak azaltır.')), sw('smart', true), h('label', 'Müzik'), range('music', 0, 1, 0.05, 0.7, () => audio.volumes(c)), h('label', 'Ses efektleri'), range('sfx', 0, 1, 0.05, 0.8, () => audio.volumes(c)), h('label', 'Bakış hızı'), range('sens', 0.3, 2.5, 0.05, 1), h('label', 'Dikey bakışı ters çevir'), sw('invert', false), h('label', 'Otomatik basamak', h('small', 'Bir blokluk engele zıplamadan çıkar.')), sw('step', true)), packs.view(ctx)); return root;
}
