// Doku paketleri: temel paket oyunla gelir, 2K paket istenince indirilip cihazda saklanır.
import { h } from '../core/util.js';
import { idb, saveCfg } from '../core/store.js';
import { loadPack } from '../render/textures.js';
import { G } from '../render/materials.js';
import { setAtlas } from '../game/icons.js';
import { audio } from '../audio/audio.js';
export const SITE = 'https://www.draborneagle.com/DraBornCraft-Pixel/';
const RAW = 'https://raw.githubusercontent.com/DrabornEagle/DraBornCraft-Pixel/HEAD/game/public/';
/** Web'de paket siteyle birlikte gelir. Android'de önce GitHub'dan, olmazsa siteden iner. */
const get = async (f) => { for (const b of globalThis.DBNative ? [RAW, SITE] : ['./', RAW]) { const r = await fetch(b + 'packs/hd2k/' + f, { cache: 'no-cache' }).catch(() => null); if (r?.ok) return r; } throw new Error('indirilemedi'); };
export const packs = {
  cur: null, busy: null,
  async has() { try { const p = await idb.get('packs', 'hd2k'); return !!p?.albedo && p.v === 1; } catch { return false; } },
  async apply(name) { let f = { albedo: './packs/base/albedo.png', material: './packs/base/material.png' }; if (name === 'hd2k') { const p = await idb.get('packs', 'hd2k').catch(() => null); if (p?.albedo) f = p; else name = 'base'; } const r = await loadPack(f, name === 'hd2k' ? 4 : 1); G.uAtlas.value?.dispose?.(); G.uMat.value?.dispose?.(); G.uAtlas.value = r.albedo; G.uMat.value = r.material; if (name === 'base' || !this.cur) setAtlas(r.canvas); this.cur = name; return name; },
  async download(onP) { const files = ['albedo.png', 'material.png'], out = {}; const got = [0, 0], tot = [0, 0]; for (let i = 0; i < 2; i++) { const r = await get(files[i]); tot[i] = +r.headers.get('content-length') || 1.4e6; const rd = r.body.getReader(), ch = []; for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); got[i] += value.length; onP?.(Math.min(0.99, (got[0] + got[1]) / Math.max(got[0] + got[1], tot[0] + (tot[1] || 1.45e6)))); } out[files[i].split('.')[0]] = new Blob(ch, { type: 'image/png' }); } await createImageBitmap(out.albedo); await idb.set('packs', 'hd2k', { ...out, v: 1 }); onP?.(1); },
  view(ctx) {
    const c = ctx.cfg, el = h('div.det', { style: { minHeight: 0, margin: 0, display: 'block' } }); const draw = async (msg) => { const has = await this.has(); const on = this.cur === 'hd2k'; const bar = h('u'); const pr = h('div.bar.xp', { style: { position: 'static', transform: 'none', width: '100%', maxWidth: 'none', height: '16px', display: 'none', marginTop: '.5rem' } }, bar); bar.style.transform = 'scaleX(0)'; const say = h('p', msg || (on ? '2K dokular açık.' : has ? 'Paket cihazında hazır.' : 'Her blok 128 piksel çözünürlükte. Yaklaşık 2,5 MB iner ve cihazında kalır.')); const acts = [];
      if (!has) acts.push(h('button.btn.go', { onclick: async (e) => { e.target.disabled = true; pr.style.display = ''; try { await this.download((k) => { bar.style.transform = `scaleX(${k})`; say.textContent = `İndiriliyor, %${Math.round(k * 100)}`; }); await this.apply('hd2k'); c.pack = 'hd2k'; saveCfg(c); audio.sfx('quest'); draw(); } catch { draw('İndirme tamamlanamadı. Bağlantını kontrol edip yeniden dene.'); } } }, '2K doku paketini indir')); else { acts.push(h('button.btn' + (on ? '' : '.go'), { onclick: async () => { c.pack = on ? 'base' : 'hd2k'; saveCfg(c); await this.apply(c.pack); draw(); } }, on ? 'Standart dokulara dön' : '2K dokuları aç'), h('button.btn.rust', { onclick: async () => { await idb.del('packs', 'hd2k'); c.pack = 'base'; saveCfg(c); await this.apply('base'); draw(); } }, 'Paketi sil')); } el.replaceChildren(h('h3', '2K doku paketi'), say, pr, h('div.acts', ...acts)); }; draw(); return el;
  },
};
