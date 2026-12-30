// Hesap ve arkadaş sunucusu istemcisi.
import { ls } from '../core/store.js';
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
export const SERVER = (Q?.get('server') && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? Q.get('server') : null) || 'https://draborncraft-pixel.draborneagle.workers.dev';
export class ApiError extends Error { constructor(code, msg, status) { super(msg); this.code = code; this.status = status; } }
export const api = {
  token: ls.get('token'), data: null, onAuthLost: null,
  async call(path, body) {
    let r; const c = new AbortController(), to = setTimeout(() => c.abort(), 15000); try { r = await fetch(SERVER + '/api/' + path, { method: body === undefined ? 'GET' : 'POST', headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(this.token ? { authorization: 'Bearer ' + this.token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), signal: c.signal }); } catch { throw new ApiError('net', 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.', 0); } finally { clearTimeout(to); }
    let j = {}; try { j = await r.json(); } catch { /* boş yanıt */ } if (!r.ok) { if (r.status === 401 && j.error === 'auth' && this.token) { this.setToken(null); this.data = null; this.onAuthLost?.(); } throw new ApiError(j.error || 'server', j.message || 'Sunucu yanıt vermedi. Birazdan yeniden dene.', r.status); } if (j.token) this.setToken(j.token); if (j.user) this.data = j; return j;
  },
  setToken(t) { this.token = t; if (t) ls.set('token', t); else ls.del('token'); },
  me() { return this.call('me'); },
  register(name, password, look) { return this.call('register', { name, password, look, terms: 1 }); }, login(name, password) { return this.call('login', { name, password }); }, recover(name, code, password) { return this.call('recover', { name, code, password }); },
  async logout() { try { await this.call('logout', {}); } catch { /* çevrimdışı olsa da çık */ } this.setToken(null); this.data = null; },
};
