# Devam

Son güncelleme: 2026-12-30

## Durum

- v0.5 (Android kodu 2): üç boyut geçişi, 5 biyom ve 2 diyar, 11 boss (8 muhafız, 3 kadim), 27 yaratık, 16 müzik ve ses bankası, yaratıcı mod, yol gösterici, görüş mesafesi ayarı, launcher, karakter yaratma, 3D harita, hesap ve arkadaş sistemi, ortak dünyalar, bildirme, engelleme ve denetim.
- Sunucu canlı: `https://draborncraft-pixel.draborneagle.workers.dev` (`/health` ile bakılır).
- Android paket adı `com.draborneagle.draborncraft` (30 Aralık 2026'da `com.draborneagle.dbcpixel` yerine geçti). Varsayılan dal `claude/draborncraft`.
- İmzalı APK `indir/` klasöründe. Oyun paketleri GitHub Releases sayfasına `Yayın` akışıyla çıkar, `manifest.json` son paketleri ve APK'yı gösterir.
- Web sayfası `DrabornEagle_Web/DraBornCraft-Pixel/` klasöründe. O depodaki `draborncraft-pixel-web-sync.yml` akışı yayını kendisi çeker. GitHub zamanlayıcısı akışı saatlerce atladığı için site 0.1'de kalmıştı; akış artık web deposundaki diğer akışlar bitince de çalışır. Site Pages akışıyla yayınlanır, bu yaklaşık on dakika sürer.

## v0.5'te eklenenler ve yerleri

- **Eşya çizimleri:** `game/src/game/pix.js` küçük bir piksel çizim sınıfı, `icons.js` her eşyayı 32x32 çizer. Çanta görseli `iconURL`, eldeki 3D hâli `itemGeo`, nadirlik `rarity` (0-4). Yeni eşya eklersen çizimini `icons.js` içine koy.
- **Tuş simgeleri ve altıgenler:** `game/src/ui/simge.js`. `uiIcon` arayüz simgeleri, `plate` altıgen zeminler (`--t-*` CSS değişkenleri).
- **Düğmeler ve yuvalar:** `ui/frames.js` içindeki `--b-*` ve `--f-slot*`. Renk eklemek için oradaki listeye bir satır yeter.
- **Dokunmatik tuşlar:** `game/input.js`. `face(k, url)` tuşun resmini, `cool(k, v, low)` bekleme göstergesini değiştirir.
- **Yükleme ekranı:** `game/src/ui/yukle.js`. Diyara göre ada ve görsel `TH` tablosunda. Sayfa ilk açılırken görünen ada `game/index.html` içindeki küçük betiktir, logosunu `tools/art/acilis.py` üretir.

## v0.4'te eklenenler ve yerleri

- **Boss görselleri:** `game/public/art/kart/<boss>.webp` (480x270). Yeni boss eklersen kartını da ekle. Kullanan yerler: `hud.vAltarFree`, `hud.vAltar`, `hud.vCodex`, launcher'daki Muhafızlar sayfası.
- **Panel zemini:** `ui/frames.js` içindeki `--f-tas` bazalt dokusu, renkler `ui/style.css` başında.
- **Topluluk kuralları:** ortak formlar `game/src/ui/guven.js`. Sunucuda `flags`, `blocks`, `reports` tabloları; `terms`, `block`, `unblock`, `report`, `mod/*`, `account/erase` adresleri. Bir günde üç ayrı oyuncu bildirirse sohbet bir gün kendiliğinden kapanır. Bildirimler 90 gün sonra silinir. Kaba söz listesi `worker.js` içindeki `KOK` ve `TAM`.
- **Denetim:** Ayarlar, "Denetçi girişi", kod. Kod Worker'ın `MOD_CODE` gizli değeridir, depoda yazmaz. Bildirimler orada incelenir: sorun yok, sohbeti 7 gün kapat, hesabı kapat, cezayı kaldır.
- **Kurallar değişirse** `worker.js` içindeki `TERMS` ile `guven.js` ve `api.js` içindeki sürümü birlikte artır, herkes yeniden onaylar.
- **Yasal sayfalar:** `game/public/gizlilik.html`, `kosullar.html`, `hesap-sil.html`. Türkçe ve İngilizce.
- **Google Play derlemesi:** `play` derleme türü, `android/app/src/play/AndroidManifest.xml`. APK kurma izni ve kodu yoktur (`BuildConfig.STORE`).

## Google Play

- Oyun içeriği (JavaScript, görsel, ses) Play sürümünde de GitHub yayınından güncellenir. **AAB yalnız şunlarda gerekir:** `android/` klasöründeki kod, izin, simge ya da hedef Android sürümü değişince.
- Yeni AAB: `versionCode` artır ve gönder. `Yayın` akışı imzalı paketi `google-play-aab` adıyla çalıştırma sayfasındaki Artifacts bölümüne koyar.
- Oyun paketi yeni Android kodu isterse `tools/release.mjs` içindeki `minApk` değerini artır. Eski Play sürümü oyuncuyu Play sayfasına yollar.
- Güncellemeyle toplanan veri, yaş uygunluğu ya da reklam durumu değişirse Play Console formlarını da güncelle.
- Metinler, form yanıtları ve adımlar `play/rehber.html`, görseller `play/gorseller/` içinde.
- İlk AAB (Play kodu 1, içinde oyun 0.5) 30 Aralık 2026'da hazırlandı ve sahibine verildi. Play kodu `build.gradle` içindeki `versionCode` değerinin bir eksiğidir, kendiliğinden hesaplanır.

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
3. Android launcher bir sonraki açılışta yalnız değişen paketi indirir. Web sitesi bir sonraki eşitlemeden sonra güncellenir. Hemen istersen web deposunda Actions, "DraBornCraft Pixel web sync", "Run workflow".

Yeni sürüm numarası için `game/package.json` içindeki `version` değerini artır (0.3.0 gibi). Yeni etiket ve yayın kendiliğinden açılır.

## Yeni APK

Android kodu değişmedikçe gerekmez. Gerekirse `android/app/build.gradle` içinde `versionCode` ve `versionName` artır. APK'yı GitHub'ın imzalaması için depoda Settings, Secrets and variables, Actions altında üç gizli değer bir kez eklenir:

- `DBC_KEYSTORE_B64`: anahtar deposunun base64 metni
- `DBC_STORE_PASSWORD`: şifre (`DBC_KEY_PASSWORD` isteğe bağlı, aynı şifre)
- `DBC_KEY_ALIAS`: `draborncraft`

Bu değerler yoksa oyun güncellemeleri yine yayınlanır, yalnız yeni APK üretilmez. Bilgisayarda imzalanmış APK'yı `indir/DraBornCraft-Pixel-v<versionName>.apk` adıyla koymak da yeter. Yeni APK'dan sonra README'deki indirme bağlantısını güncelle.

## Sunucu

`server/worker.js` değişince `cd server && npx wrangler deploy`. Gizli değerler korunur. Denetim kodunu değiştirmek için `npx wrangler secret put MOD_CODE`. Yerelde `server/.dev.vars` içine `MOD_CODE=...` yaz. Sınırlar dosyanın başında: 2000 hesap, dünya başına 8 oyuncu, oyuncu başına 5 dünya.

## Sırada

- Google Play'e ilk yükleme ve kapalı test.
- Yeni sesler ve müzikler yalnız ölçümle denetlendi, kulakla dinlenmedi. Rahatsız eden olursa düzeyi `efekt.py` içindeki `LOUD` ya da `audio.js` içindeki `SM` tablosundan kıs.
- Gerçek telefonlarda kare hızı ve ısınma gözlemi. Ayarlar'da kare sayacını aç. Düşükse önce görüş mesafesini, sonra görüntü kalitesini azalt.
- Yeni bossların zorluk ayarı: canları ve hasarları `boss/data.js` ile kendi dosyalarında.
- Arkadaşla uzun oturum denemesi.
