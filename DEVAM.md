# Devam

Son güncelleme: 2026-12-30

## Durum

- v0.1 (Android kod 1): üç boyut geçişi, 5 biyom ve 2 diyar, 8 muhafız, 13 müzik, launcher, karakter yaratma, 3D harita, hesap ve arkadaş sistemi, ortak dünyalar.
- Sunucu canlı: `https://draborncraft-pixel.draborneagle.workers.dev` (`/health` ile bakılır).
- Android paket adı `com.draborneagle.draborncraft` (30 Aralık 2026'da `com.draborneagle.dbcpixel` yerine geçti). Varsayılan dal `claude/draborncraft`.
- İmzalı APK `indir/` klasöründe. Oyun paketleri GitHub Releases sayfasına `Yayın` akışıyla çıkar, `manifest.json` son paketleri ve APK'yı gösterir.
- Web sayfası `DrabornEagle_Web/DraBornCraft-Pixel/` klasöründe. O depodaki `draborncraft-pixel-web-sync.yml` akışı yayını kendisi çeker.

## İlk yayın (bir kez)

GitHub'da Actions, "Yayın", "Run workflow". Bu ilk çalıştırma v0.1 yayınını açar ve `indir/` klasöründeki APK'yı ekler. O zamana kadar gönderimler yalnız test edilir ve derlenir, launcher'lar içlerindeki sürümle çalışır.

## Güncelleme nasıl yayınlanır

1. Dosyayı değiştir ve varsayılan dala gönder. Telefonda GitHub uygulaması yeter.
2. `Yayın` akışı testleri çalıştırır, oyunu derler ve son yayındaki paketleri yeniler. Yaklaşık iki dakika sürer.
3. Android launcher bir sonraki açılışta yalnız değişen paketi indirir. Web sitesi en geç bir sonraki eşitlemede güncellenir. Hemen istersen web deposunda Actions, "DraBornCraft Pixel web sync", "Run workflow".

Yeni sürüm numarası için `game/package.json` içindeki `version` değerini artır (0.2.0 gibi). Yeni etiket ve yayın kendiliğinden açılır.

## Yeni APK

Android kodu değişmedikçe gerekmez. Gerekirse `android/app/build.gradle` içinde `versionCode` ve `versionName` artır. APK'yı GitHub'ın imzalaması için depoda Settings, Secrets and variables, Actions altında üç gizli değer bir kez eklenir:

- `DBC_KEYSTORE_B64`: anahtar deposunun base64 metni
- `DBC_STORE_PASSWORD`: şifre (`DBC_KEY_PASSWORD` isteğe bağlı, aynı şifre)
- `DBC_KEY_ALIAS`: `draborncraft`

Bu değerler yoksa oyun güncellemeleri yine yayınlanır, yalnız yeni APK üretilmez. Bilgisayarda imzalanmış APK'yı `indir/DraBornCraft-Pixel-v<versionName>.apk` adıyla koymak da yeter. Yeni APK'dan sonra README'deki indirme bağlantısını güncelle.

## Sunucu

`server/worker.js` değişince `cd server && npx wrangler deploy`. Sınırlar dosyanın başında: 2000 hesap, dünya başına 8 oyuncu, oyuncu başına 5 dünya.

## Sırada

- Gerçek telefonlarda kare hızı ve ısınma gözlemi. Varsayılan kalite Full HD, zayıf cihazda Ayarlar'dan Performans seçilir.
- İki oyuncuyla uzun oturum ve muhafız dövüşü denemesi.
