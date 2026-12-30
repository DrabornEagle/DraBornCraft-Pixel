// Yayın paketleyicisi. game/dist içeriğini paketlere böler ve launcher'ın okuduğu manifest.json dosyasını yazar.
//   node tools/release.mjs [--apk dosya.apk] [--eski manifest.json]
// core: oyun kodu ve görseller, ses: müzikler, hd2k: isteğe bağlı 2K dokular.
// Paketin kimliği içeriğinden üretilir. İçerik değişmediyse kimlik değişmez ve telefonlar o paketi yeniden indirmez.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url)), dist = join(root, 'game/dist'), out = join(root, 'yayin'), assets = join(root, 'android/app/src/main/assets/oyun');
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? resolve(process.argv[i + 1]) : null; };
const sha = (b) => createHash('sha256').update(b).digest('hex');
const walk = (d, p = '') => readdirSync(join(d, p), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d, join(p, e.name)) : [join(p, e.name)])).sort();
const packOf = (f) => (f.startsWith('audio/') ? 'ses' : f.startsWith('packs/hd2k/') ? 'hd2k' : 'core');
const REPO = process.env.GITHUB_REPOSITORY || 'DrabornEagle/DraBornCraft-Pixel';
const { version, build } = JSON.parse(readFileSync(join(dist, 'version.json'), 'utf8')); const tag = 'v' + version.replace(/\.0$/, ''); const link = (f) => `https://github.com/${REPO}/releases/download/${tag}/${f}`;
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const groups = { core: [], ses: [], hd2k: [] }; for (const f of walk(dist)) groups[packOf(f)].push(f);
const packs = []; const day = new Date('2026-01-01T00:00:00Z');
for (const [name, files] of Object.entries(groups)) {
  if (!files.length) throw new Error(`${name} paketi boş`);
  const id = sha(files.map((f) => `${f}\0${sha(readFileSync(join(dist, f)))}\n`).join('')).slice(0, 16), file = `${name}-${id}.zip`, tmp = join(out, '.' + name);
  for (const f of files) { cpSync(join(dist, f), join(tmp, f)); utimesSync(join(tmp, f), day, day); }
  execFileSync('zip', ['-X', '-q', '-9', '-n', '.mp3:.webp:.png:.jpg:.woff2', join(out, file), '-@'], { cwd: tmp, input: files.join('\n'), env: { ...process.env, TZ: 'UTC' } }); rmSync(tmp, { recursive: true });
  const b = readFileSync(join(out, file)); packs.push({ name, id, url: link(file), sha256: sha(b), size: b.length, ...(name === 'hd2k' && { optional: true }) });
}
// APK içine giren kopya: 2K paketi hariç her şey.
rmSync(assets, { recursive: true, force: true }); for (const f of [...groups.core, ...groups.ses]) cpSync(join(dist, f), join(assets, f));
writeFileSync(join(assets, 'paketler.json'), JSON.stringify({ version, build, packs: Object.fromEntries(packs.filter((p) => !p.optional).map((p) => [p.name, p.id])) }));
const gradle = readFileSync(join(root, 'android/app/build.gradle'), 'utf8'); const code = +gradle.match(/versionCode (\d+)/)[1], name = gradle.match(/versionName '([^']+)'/)[1];
let apk = null; const file = arg('apk'), old = arg('eski');
if (file) { const f = `DraBornCraft-Pixel-v${name}.apk`; cpSync(file, join(out, f)); const b = readFileSync(join(out, f)); apk = { code, name, url: link(f), sha256: sha(b), size: b.length }; } else if (old && existsSync(old)) apk = JSON.parse(readFileSync(old, 'utf8')).apk || null;
const manifest = { app: 'DraBornCraft Pixel', tag, game: { version, build, minApk: 1, packs }, ...(apk && { apk }) };
writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
for (const f of readdirSync(out)) console.log((statSync(join(out, f)).size / 1048576).toFixed(2).padStart(7) + ' MB  ' + f); console.log('etiket', tag, 'yapı', build, 'apk', apk?.name || 'yok');
