// yayin/ klasörünü GitHub yayınına yükler. Sıra önemli: önce paketler, en son manifest.json.
// Böylece launcher hiçbir an var olmayan bir paketi göstermeyen bir liste okur.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('../yayin/', import.meta.url)), repo = process.env.GITHUB_REPOSITORY || 'DrabornEagle/DraBornCraft-Pixel';
const gh = (...a) => execFileSync('gh', ['api', ...a], { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] });
const m = JSON.parse(readFileSync(dir + 'manifest.json', 'utf8')); const files = readdirSync(dir).filter((f) => f !== 'manifest.json');
const find = () => { try { return JSON.parse(gh(`repos/${repo}/releases/tags/${m.tag}`)); } catch { return null; } };
const sha = process.env.GITHUB_SHA || execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); const notes = fileURLToPath(new URL('../yayin-notu.md', import.meta.url));
let r = find(); if (!r) r = JSON.parse(gh(`repos/${repo}/releases`, '-f', `tag_name=${m.tag}`, '-f', `target_commitish=${sha}`, '-f', `name=DraBornCraft Pixel ${m.tag}`, '-f', `body=${existsSync(notes) ? readFileSync(notes, 'utf8') : ''}`));
const assets = () => JSON.parse(gh(`repos/${repo}/releases/${r.id}/assets?per_page=100`)); let have = assets(); const del = (a) => gh('-X', 'DELETE', `repos/${repo}/releases/assets/${a.id}`);
const up = (f, as = f) => { const type = f.endsWith('.json') ? 'application/json' : f.endsWith('.apk') ? 'application/vnd.android.package-archive' : 'application/zip'; for (let i = 1; ; i++) try { gh('-X', 'POST', '-H', `Content-Type: ${type}`, `https://uploads.github.com/repos/${repo}/releases/${r.id}/assets?name=${encodeURIComponent(as)}`, '--input', dir + f); return console.log('yüklendi', f); } catch (e) { if (i === 3) throw e; const half = assets().find((a) => a.name === as); if (half) del(half); } };
// APK bu yayında yoksa ve yeniden derlenmediyse manifest eski yayındaki bağlantıyı gösterir, taşımak gerekmez.
for (const f of files) { const old = have.find((a) => a.name === f); if (old && f.endsWith('.zip') && old.state === 'uploaded') continue; if (old) del(old); up(f); }
const prev = have.find((a) => a.name === 'manifest.json'); let last = []; if (prev) last = (JSON.parse(gh('-H', 'Accept: application/octet-stream', `repos/${repo}/releases/assets/${prev.id}`)).game?.packs || []).map((p) => `${p.name}-${p.id}.zip`);
// Yeni liste yan adla yüklenir ve yer değiştirir, böylece launcher listeyi neredeyse hiç boş bulmaz.
const side = have.find((a) => a.name === 'manifest-yeni.json'); if (side) del(side); up('manifest.json', 'manifest-yeni.json'); const fresh = assets().find((a) => a.name === 'manifest-yeni.json'); if (prev) del(prev); gh('-X', 'PATCH', `repos/${repo}/releases/assets/${fresh.id}`, '-f', 'name=manifest.json');
// Bir önceki sürümün paketleri kalır: o sırada indiren telefon yarıda kalmasın.
have = assets(); const keep = new Set([...files, ...last, 'manifest.json']); for (const a of have) if (a.name.endsWith('.zip') && !keep.has(a.name)) { del(a); console.log('silindi', a.name); }
console.log(`https://github.com/${repo}/releases/tag/${m.tag}`);
