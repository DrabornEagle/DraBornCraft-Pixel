// Dünya odası bağlantısı: Game nesnesinin beklediği `net` arayüzü. Kopunca kendisi yeniden bağlanır.
import { Emitter } from '../core/util.js';
import { api, SERVER } from './api.js';
const REASON = { 4001: 'Giriş bileti geçersiz. Yeniden dene.', 4002: 'Bu hesapla başka bir yerden girildi.', 4003: 'Dünya dolu.', 4004: 'Bu dünyadan çıkarıldın.', 4005: 'Bu dünya silindi.', 4007: 'Hesabın topluluk kuralları nedeniyle kapatıldı.' };
const rows = (a) => { const o = []; for (let i = 0; i < a.length; i += 5) o.push([a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4]]); return o; };
export class Room extends Emitter {
  constructor(get) { super(); this.get = get; this.players = []; this.dead = false; this.q = []; this.tries = 0; this.tm = 0; this.t0 = 0; }
  /** get: () => Promise<{world, ticket}>. İlk bağlantıda karşılama verisini döndürür. */
  async open() { const { world, ticket } = await this.get(); this.world = world; return new Promise((res, rej) => this._dial(world.id, ticket, res, rej)); }
  _dial(id, ticket, res, rej) {
    const ws = (this.ws = new WebSocket(SERVER.replace(/^http/, 'ws') + '/ws/' + id + '?t=' + encodeURIComponent(ticket))); const to = setTimeout(() => { try { ws.close(); } catch { /* açılmamış */ } }, 12000);
    ws.onmessage = (e) => { if (e.data === 'pong') { this.pong = Date.now(); return; } let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'bye') { end({ code: m.c }); try { ws.close(); } catch { /* kapalı */ } return; } if (m.t === 'hi') { clearTimeout(to); this.pid = m.pid; this.tm = m.time; this.t0 = performance.now(); this.players = m.players; this.tries = 0; this.pong = Date.now(); m.edits = rows(m.edits); clearInterval(this.pi); this.pi = setInterval(() => { this._raw('ping'); if (Date.now() - this.pong > 65000) ws.close(); }, 25000); if (res) { res(m); res = rej = null; } else { this.emit('resync', m); this.emit('status', 'ok'); for (const s of this.q.splice(0)) this._raw(s); } return; } this._on(m); };
    const end = (e) => { if (ws.done) return; ws.done = true; clearTimeout(to); clearInterval(this.pi); if (this.dead || this.ws !== ws) return; const why = REASON[e.code]; if (rej) { rej(new Error(why || 'Dünyaya bağlanılamadı. Yeniden dene.')); this.dead = true; return; } if (why && e.code !== 4001) { this.dead = true; this.emit('status', 'full', why); this.emit('end', why); return; } this.emit('status', 'lost'); this._again(); }; ws.onclose = end;
  }
  _again() { if (this.dead) return; const w = Math.min(20000, 800 * 2 ** this.tries++); this.rt = setTimeout(async () => { try { const { world, ticket } = await api.call('play', { id: this.world.id }); if (!this.dead) this._dial(world.id, ticket); } catch (e) { if (['world', 'member', 'auth', 'ban'].includes(e.code)) { this.dead = true; this.emit('status', 'full', e.message); this.emit('end', e.message); } else this._again(); } }, w); }
  _on(m) { switch (m.t) { case 'r': this.emit('relay', m.f, m.m); break; case 'e': this.emit('edit', m.f, m.l); break; case 'kv': this.emit('kv', m.f, m.k, m.v); break; case 'chat': if (!api.data?.blocks?.some((b) => b.id === m.f)) this.emit('chat', m.n, m.m, m.f); break; case 'join': this.players = this.players.filter((q) => q.pid !== m.p.pid); this.players.push(m.p); this.emit('join', m.p); break; case 'leave': this.players = this.players.filter((q) => q.pid !== m.p); this.emit('leave', m.p); break; } }
  get ok() { return this.ws?.readyState === 1; } get others() { return this.players.length; } get code() { return this.world?.name || ''; }
  _raw(s) { if (this.ok) { this.ws.send(s); return true; } return false; }
  /** Önemli iletiler bağlantı koparsa kuyruğa girer, konum gibi anlık olanlar atılır. */
  _send(o, keep) { const s = JSON.stringify(o); if (!this._raw(s) && keep && this.q.length < 400) this.q.push(s); }
  edit(l) { for (let i = 0; i < l.length; i += 1500) this._send({ t: 'e', l: l.slice(i, i + 1500) }, true); } kv(k, v) { this._send({ t: 'kv', k, v }, true); } relay(m, to) { if (this.players.length) this._send(to ? { t: 'm', m, to } : { t: 'm', m }); } chat(m) { this._send({ t: 'chat', m }); } state(p) { if (this.players.length) this._send({ t: 's', p }); } save(d) { this._send({ t: 'save', d }, true); }
  worldTime() { return this.tm + (performance.now() - this.t0) / 1000; } bump() { this.bumped = true; }
  close() { this.dead = true; clearTimeout(this.rt); clearInterval(this.pi); const w = this.ws; setTimeout(() => { try { w?.close(1000, 'bye'); } catch { /* kapalı */ } }, 60); }
}
