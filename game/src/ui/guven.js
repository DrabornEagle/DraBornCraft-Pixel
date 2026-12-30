// Topluluk kuralları: bağlantılar, bildirme formu ve engelleme. Launcher ile oyun içi pencereler birlikte kullanır.
import { h } from '../core/util.js';
import { api } from '../net/api.js';
const SITE = 'https://www.draborneagle.com/DraBornCraft-Pixel/';
export const LINKS = { kosul: SITE + 'kosullar.html', gizlilik: SITE + 'gizlilik.html', sil: SITE + 'hesap-sil.html' };
export const TERMS = 1, link = (k, t) => h('a', { href: LINKS[k], target: '_blank', rel: 'noopener' }, t);
export const WHY = [['sohbet', 'Kötü söz ya da rahatsız eden mesaj'], ['taciz', 'Tehdit, taciz ya da nefret'], ['ad', 'Uygunsuz oyuncu ya da dünya adı'], ['yapi', 'Uygunsuz yapı'], ['hile', 'Hile'], ['diger', 'Başka bir sorun']];
/** Bildirme formu. `chat` o kişinin son mesajlarıdır, sunucu sohbeti saklamadığı için bildirimle birlikte gider. */
export function reportForm(who, { chat = [], world = '' } = {}, done) {
  const why = h('select.field', { name: 'why', 'aria-label': 'Bildirme nedeni' }, ...WHY.map(([v, t]) => h('option', { value: v }, t))), note = h('textarea.field', { rows: 2, maxLength: 300, placeholder: 'İstersen ne olduğunu yaz' }), er = h('p.err', { role: 'alert' }), blk = h('input', { type: 'checkbox', checked: true }), b = h('button.btn.rust', { type: 'submit' }, 'Bildir');
  return h('form.stack', { onkeydown: (e) => e.stopPropagation(), onsubmit: async (ev) => { ev.preventDefault(); b.disabled = true; er.textContent = ''; try { let r = await api.call('report', { id: who.id, why: why.value, note: note.value, chat, world }); if (blk.checked) r = { note: r.note + ' ' + (await api.call('block', { id: who.id })).note }; done(r.note, blk.checked); } catch (e) { er.textContent = e.message; b.disabled = false; } } },
    h('label.fl', h('span', 'Neden'), why), h('label.fl', h('span', 'Açıklama'), note), h('label.onay', blk, h('span', `${who.name} adlı oyuncuyu engelle`)), h('p', { style: { color: 'var(--sis)' } }, chat.length ? `Son ${chat.length} mesajı da bildirime eklenir.` : 'Bildirimin adınla birlikte denetçiye gider, oyuncuya gösterilmez.'), er, b);
}
