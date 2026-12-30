// Giriş noktası: motoru kurar, launcher ile oyun arasında geçişi yönetir.
import { Engine } from './render/engine.js';
import { Game } from './game/game.js';
import { packs } from './launcher/packs.js';
import { Stage } from './launcher/stage.js';
import { Launcher } from './launcher/launcher.js';
import { upd } from './launcher/update.js';
import { installFrames } from './ui/frames.js';
import { isTouch } from './core/util.js';
import { loadCfg, saveCfg, autoShadow, ls, idb } from './core/store.js';
import { api } from './net/api.js';
import { Room } from './net/room.js';
import { audio } from './audio/audio.js';
import './ui/style.css';
import './launcher/launcher.css';
const boot = document.getElementById('boot'); const step = (k, t) => { boot?.style.setProperty('--k', k); if (t) boot?.querySelector('p')?.replaceChildren(t); };
let engine, cfg, stage = null, ui = null, game = null, t = 0;
function openLauncher(msg, first) { stage = new Stage(engine, cfg); ui = new Launcher({ engine, cfg, stage, start, msg }); if (first) { stage.onLoad = (r) => step(0.6 + r * 0.4); stage.onReady = () => { boot?.classList.add('off'); setTimeout(() => boot?.remove(), 700); globalThis.DBNative?.booted(); }; ui.title(); } else { ui.enter(); } window.stage = stage; window.ui = ui; }
async function start(kind, a) {
  const look = ui.look, name = ui.user?.name || ls.get('name') || 'Gezgin'; let o; const on = kind === 'join' || a.kind === 'on';
  if (on) { const room = new Room(() => api.call(kind === 'join' ? 'join' : 'play', { id: a.id })); const hi = await room.open(); ls.set('world', hi.w.id); o = { net: room, pid: hi.pid, seed: hi.w.seed, worldName: hi.w.name, edits: hi.edits, kv: hi.kv, save: hi.save }; if (ls.get('yeniYaratici') === hi.w.id) { o.creative = true; ls.del('yeniYaratici'); } } else { const w = await idb.get('worlds', a.id); if (!w) throw new Error('Bu dünya bulunamadı.'); const put = (d) => idb.set('worlds', a.id, Object.assign(w, d, { played: Date.now() })); await put({}); o = { seed: w.seed, worldName: w.name, edits: w.edits, kv: w.kv, save: w.save, time: w.time, onSave: put }; navigator.storage?.persist?.().catch(() => {}); }
  let why = ''; const back = () => { game = window.g = null; document.body.classList.remove('ingame'); openLauncher(why); }; ui.dispose(); stage.dispose(); ui = stage = null; document.body.classList.add('ingame');
  game = window.g = new Game({ engine, root: document.body, cfg, look, name, ...o, onLoad: (r) => { if (game) game.hud.lb.style.transform = `scaleX(${r})`; }, onReady: () => { window.READY = 1; }, onExit: back, onKicked: (w) => { why = w; if (game?.live) { game.dispose(); back(); } } });
}
const loop = (n) => { requestAnimationFrame(loop); const raw = Math.max(0, (n - t) / 1000) /* yavaş telefonda ilk karenin damgası geçmişten gelebilir */, dt = Math.min(0.1, raw); t = n; engine.smart = cfg.smart ?? true; engine.pace(raw); if (game) game.update(dt); else if (stage) { stage.update(dt); ui.frame(); } window.FR = (window.FR || 0) + 1; };
async function main() {
  installFrames(); cfg = loadCfg(); let note = ''; if (/[?&]guvenli=1/.test(location.search)) { cfg.quality = 'low'; saveCfg(cfg); note = 'Görüntü durduğu için kalite Performans’a alındı. Ayarlar’dan değiştirebilirsin.'; } audio.volumes(cfg); const cv = document.getElementById('view'); try { engine = new Engine(cv, cfg.quality); autoShadow(cfg, engine.gpu, isTouch); engine.configure(cfg); engine.onShadow = () => { cfg.shadow = false; cfg.shLow = true; saveCfg(cfg); }; } catch { step(1, 'Bu tarayıcı WebGL 2 açamıyor. Tarayıcını güncelle ya da donanım hızlandırmayı aç.'); boot.classList.add('bad'); return; }
  addEventListener('resize', () => engine.resize()); step(0.15); await Promise.all([packs.apply(cfg.pack || 'base'), document.fonts.load('600 20px Jersey'), document.fonts.load('400 16px Barlow'), document.fonts.load('600 16px Barlow')]); step(0.5); openLauncher(note, true); upd.check(); setInterval(() => { if (!game && !document.hidden) upd.check(); }, 600000); t = performance.now(); requestAnimationFrame(loop);
}
addEventListener('contextmenu', (e) => { if (e.target.id === 'view') e.preventDefault(); }); window.onNativeBack = () => { if (game) { if (game.hud.open) game.hud.close(); else game.hud.show('pause'); return true; } if (ui?.modal) { ui.modal.remove(); ui.modal = null; return true; } if (ui?.screen === 'lobby' && ui.tab !== 'play') { ui.go('play'); return true; } return false; }; window.onNativePause = () => { game?.save(); };
main().catch((e) => { console.error(e); step(1, 'Oyun açılamadı. Sayfayı yenile; sürerse tarayıcı önbelleğini temizle.'); boot?.classList.add('bad'); });
