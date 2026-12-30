# Devam

Son güncelleme: 2026-12-30

## Durum

- v0.3 (Android kodu değişmedi, kod 1): üç boyut geçişi, 5 biyom ve 2 diyar, 11 boss (8 muhafız, 3 kadim), 27 yaratık, 16 müzik ve ses bankası, yaratıcı mod, yol gösterici, görüş mesafesi ayarı, launcher, karakter yaratma, 3D harita, hesap ve arkadaş sistemi, ortak dünyalar.
- Sunucu canlı: `https://draborncraft-pixel.draborneagle.workers.dev` (`/health` ile bakılır).
- Android paket adı `com.draborneagle.draborncraft` (30 Aralık 2026'da `com.draborneagle.dbcpixel` yerine geçti). Varsayılan dal `claude/draborncraft`.
- İmzalı APK `indir/` klasöründe. Oyun paketleri GitHub Releases sayfasına `Yayın` akışıyla çıkar, `manifest.json` son paketleri ve APK'yı gösterir.
- Web sayfası `DrabornEagle_Web/DraBornCraft-Pixel/` klasöründe. O depodaki `draborncraft-pixel-web-sync.yml` akışı yayını kendisi çeker.

## v0.3'te eklenenler ve yerleri

- **Yaratıcı mod:** dünya ayarıdır (`kv.yaratici`), dünyadaki herkes için geçerlidir, yalnız dünyanın sahibi değiştirir. `game.js` içinde `creative`, `applyCreative`, `setCreative`; ölümsüzlük `player.hurt` ve `player.fill`, uçuş `player.setFly`; eşya listesi `hud.vItems`.
- **Boss çağırma:** `hud.vAltarFree`. Yaratıcı modda her sunak, hayatta kalmada başlangıçtaki Kırık Taç (`crown`). `boss+` iletisi `id` taşır, boss kendi sunağında olmayabilir.
- **Düşman kuralları:** `game/src/entity/kural.js` (saf kod, testi `test/kural.test.mjs`): sayı sınırı, saldırı sırası, birbirini itme.
- **Gölge:** `engine.js` içindeki `_shadow()` gölge haritasını kapalıyken de ayırır, beyaz ekranın sebebi buydu. Zayıf cihazda kapalı başlatma `core/store.js` içindeki `autoShadow`.
- **Sesler:** `tools/music/efekt.py` bütün efektleri üretir ve `game/public/audio/efekt.mp3` ile `efekt.json` dosyalarına yazar. `audio/audio.js` içindeki `SM` tablosu çalar; dosya yüklenmezse eski üretilen sesler çalar. Boss başına `k_` kükreme, `a_` kısa, `b_` uzun saldırı, `e_` darbe.
- **Boss müzikleri:** `tools/music/engine.py` içindeki `finale()` koro, bakır, davul katmanlarını ve son yükselişi ekler. Yeniden üretmek için `cd tools/music && python3 songs.py ../../game/public/audio yggrath` (fluidsynth, FluidR3 ve ffmpeg gerekir).

## v0.2'de eklenenler ve yerleri

- **Dünya akışı:** `game/src/world/world.js` parçaları oyuncunun gittiği yöne göre sırayla yükler. Ayarlar'da "Görüş mesafesi" (`cfg.view`) ve kare sayacı (`cfg.fps`) var.
- **Düşmanlar:** `game/src/entity/mobs.js`. Her tür kendi biyomunda ve saatinde çıkar.
- **Kadim bosslar:** `game/src/boss/gulyabani.js`, `sahmeran.js`, `tengiz.js`. `boss/data.js` içinde `kadim: 1` ile işaretli, ana destan için şart değiller. Alanları `world/gen.js` içindeki `_kadim` kurar.
- **Yol gösterici:** `game/src/game/rota.js` hedefi ve yolu hesaplar (saf kod, testi `test/yol.test.mjs`), `yol.js` okları ve ışığı çizer. Masaüstünde N, telefonda görev kartındaki düğme.
- **Eski dünyalar:** `test/gen.test.mjs` eski yerlerin ve arazinin aynı kaldığını özetlerle denetler. Yalnız üç yeni boss alanının olduğu yerlerde arazi değişti.

## Güncelleme nasıl yayınlanır

1. Dosyayı değiştir ve varsayılan dala gönder. Telefonda GitHub uygulaması yeter.
2. `Yayın` akışı testleri çalıştırır, oyunu derler ve son yayındaki paketleri yeniler. Yaklaşık iki dakika sürer.
3. Android launcher bir sonraki açılışta yalnız değişen paketi indirir. Web sitesi en geç bir sonraki eşitlemede güncellenir. Hemen istersen web deposunda Actions, "DraBornCraft Pixel web sync", "Run workflow".

Yeni sürüm numarası için `game/package.json` içindeki `version` değerini artır (0.3.0 gibi). Yeni etiket ve yayın kendiliğinden açılır.

## Yeni APK

Android kodu değişmedikçe gerekmez. Gerekirse `android/app/build.gradle` içinde `versionCode` ve `versionName` artır. APK'yı GitHub'ın imzalaması için depoda Settings, Secrets and variables, Actions altında üç gizli değer bir kez eklenir:

- `DBC_KEYSTORE_B64`: anahtar deposunun base64 metni
- `DBC_STORE_PASSWORD`: şifre (`DBC_KEY_PASSWORD` isteğe bağlı, aynı şifre)
- `DBC_KEY_ALIAS`: `draborncraft`

Bu değerler yoksa oyun güncellemeleri yine yayınlanır, yalnız yeni APK üretilmez. Bilgisayarda imzalanmış APK'yı `indir/DraBornCraft-Pixel-v<versionName>.apk` adıyla koymak da yeter. Yeni APK'dan sonra README'deki indirme bağlantısını güncelle.

## Sunucu

`server/worker.js` değişince `cd server && npx wrangler deploy`. Sınırlar dosyanın başında: 2000 hesap, dünya başına 8 oyuncu, oyuncu başına 5 dünya.

## Sırada

- Yeni sesler ve müzikler yalnız ölçümle denetlendi, kulakla dinlenmedi. Rahatsız eden olursa düzeyi `efekt.py` içindeki `LOUD` ya da `audio.js` içindeki `SM` tablosundan kıs.
- Gerçek telefonlarda kare hızı ve ısınma gözlemi. Ayarlar'da kare sayacını aç. Düşükse önce görüş mesafesini, sonra görüntü kalitesini azalt.
- Yeni bossların zorluk ayarı: canları ve hasarları `boss/data.js` ile kendi dosyalarında.
- Arkadaşla uzun oturum denemesi.
