# DraBornCraft Pixel

2D, 2.5D ve 3D arasında geçen çevrimiçi hayatta kalma oyunu. Web ve Android. Metinler Türkçe.

## Oturum kuralı

Oturum başında DEVAM.md dosyasını oku. Her iş bitince DEVAM.md'yi güncelle ve commit et.

## Yapı

- `game/`: oyun (three.js, düz JS modülleri, Vite). `src/world` dünya, `src/game` oynanış, `src/boss` muhafızlar, `src/launcher` launcher, `src/net` sunucu istemcisi, `src/render` motor.
- `server/`: Cloudflare Worker `draborncraft-pixel` (Durable Object: `Hub` hesaplar, `WorldRoom` dünyalar).
- `android/`: WebView kabuğu ve yamacı (`Patcher.java`). Bağımlılık yok.
- `play/`: Google Play görselleri, metinleri ve rehberi.
- `indir/`: README'nin gösterdiği imzalı APK.
- `tools/`: müzik (`music/`), simge ve README görselleri (`art/`), yayın paketleme (`release.mjs`, `publish.mjs`).

## Komutlar

```bash
cd game && npm ci && npm run dev     # dev-game.html: launcher'sız oyun (?poi=altar0&give=prism_sword)
cd game && npm test && npm run build
node server/test.mjs <adres>         # sunucu testi, açtığı hesapları siler (denetim için MOD_CODE)
cd android && gradle testDebugUnitTest
cd android && gradle bundlePlay       # Google Play AAB; önce oyunu derle ve node tools/release.mjs çalıştır
```

## Kurallar

- Oyunu `game/package.json`, uygulamayı `android/app/build.gradle` sürümler. Android kodu değişince `versionCode` artmalı, yoksa telefonlara gitmez.
- Anahtar deposu ve şifreler depoya girmez. İmza anahtarı değişirse yüklü uygulamalar güncellenemez.
- `MainActivity.HOST` ile `applicationId` değişmemeli: telefondaki kayıtlar bunlara bağlı.
- `play` derlemesine APK kuran kod ya da izin ekleme, Google Play yasaklıyor. Oyun içeriği iki derlemede de GitHub yayınından güncellenir.
- Gizlilik, koşullar ve hesap silme sayfaları `game/public/` içinde. Saklanan veri değişirse gizlilik metnini ve Play veri güvenliği formunu da güncelle.
- Durable Object belleği uykuda silinir. Kalıcı durum yalnız SQL'de tutulur.
- Dünya üretimi tohumdan belirlenir. `src/world/gen.js` değişirse eski dünyaların arazisi değişir, `edits` eski yerinde kalır.
- Blok ve eşya kimliklerini yeniden sıralama, yenileri sona ekle.
- Arayüzde mor zemin kullanma. Renkler `src/ui/style.css` başında.
