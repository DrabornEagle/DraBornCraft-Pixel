// Sürüm denetimi. Web'de yeni yayını algılar, Android'de GitHub'dan paket indiren yerel katmanla konuşur.
import { Emitter } from '../core/util.js';
/* global __VERSION__, __BUILD__ */
export const VERSION = __VERSION__, BUILD = __BUILD__; const N = () => globalThis.DBNative;
/** Android'de uygulamanın kendi sürümü. Oyun paketi ondan bağımsız güncellenir. */
export const appInfo = () => { try { return `, Android uygulaması ${JSON.parse(N().info()).app}`; } catch { return ''; } };
class Updater extends Emitter {
  constructor() { super(); this.s = 'check'; this.k = 0; this.v = ''; this.native = !!N(); if (this.native) { globalThis.onNativeUpdate = (j) => { const m = typeof j === 'string' ? JSON.parse(j) : j; this.put(m.s, m.k ?? 0, m.v || ''); }; } }
  put(s, k = 0, v = '') { this.s = s; this.k = k; this.v = v; this.emit('change', this); }
  async check() {
    if (this.s === 'down' || this.s === 'ready') return; this.put('check'); if (this.native) { try { N().check(); } catch { this.put('off'); } return; }
    try { const r = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' }); const j = await r.json(); if (j.build && j.build !== BUILD && !/^dev/.test(j.build)) this.put('ready', 1, j.version); else this.put('ok', 1, VERSION); } catch { this.put('off', 1); }
  }
  /** Yeni sürüme geçer. Aynı sürüme iki kez üst üste geçmeye çalışmaz. */
  apply() { if (this.native) { try { this.s === 'apk' ? N().installApk() : N().apply(); } catch { /* yerel katman yok */ } return; } location.reload(); }
  get auto() { if (this.s !== 'ready') return false; if (this.native) return true; try { if (sessionStorage.getItem('dbcp:up') === this.v + BUILD) return false; sessionStorage.setItem('dbcp:up', this.v + BUILD); return true; } catch { return false; } }
  text() { return { check: 'Güncelleme denetleniyor', ok: `Oyun güncel, sürüm ${VERSION}`, off: `Çevrimdışı, sürüm ${VERSION}`, down: `Yeni sürüm iniyor, %${Math.round(this.k * 100)}`, ready: `Sürüm ${this.v || 'yeni'} hazır`, apk: `Yeni uygulama ${this.v} hazır` }[this.s]; }
}
export const upd = new Updater();
