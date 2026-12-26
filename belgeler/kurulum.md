# Kurulum rehberi

Her iki sürüm için de E5 ve E10 fiyatlarını okuyan ücretsiz bir
[Tankerkönig](https://creativecommons.tankerkoenig.de/) API anahtarı gerekir. Anahtar girilmezse
yalnızca V-Power fiyatları gösterilir.

- [Web uygulaması (PWA)](#web-uygulaması-pwa)
- [Scriptable sürümü](#scriptable-sürümü)
- [Kendi kopyanızı yayımlama](#kendi-kopyanızı-yayımlama)
- [V-Power güncellemelerini düzenli hale getirme](#v-power-güncellemelerini-düzenli-hale-getirme)
- [Sorun giderme](#sorun-giderme)

Menü adları iPhone'un Almanca arayüzüne göre parantez içinde verilmiştir.

## Web uygulaması (PWA)

1. iPhone'da **Safari** ile <https://ozgurturk-9.github.io/benzin-app/> adresini açın.
2. **Paylaş** (Teilen) → **Ana Ekrana Ekle** (Zum Home-Bildschirm) → **Ekle** (Hinzufügen) seçin.
3. Ana ekrandaki **Benzin** simgesini açın ve API anahtarınızı girin.

Anahtarı daha sonra **⚙️ API anahtarı** düğmesiyle değiştirebilir veya silebilirsiniz.

## Scriptable sürümü

1. App Store'dan [Scriptable](https://apps.apple.com/app/scriptable/id1405459188) uygulamasını yükleyin.
2. [`Benzin.js`](https://raw.githubusercontent.com/OzgurTurk-9/benzin-app/main/Benzin.js) dosyasının tüm içeriğini kopyalayın.
3. Scriptable'da **+** ile yeni bir betik oluşturun, kodu yapıştırın ve betiğe **Benzin** adını verin.
4. Betiği çalıştırın ve API anahtarınızı girin.

**Ana ekran simgesi:** Betiğin ayarlarından **Add to Home Screen** seçeneğini kullanın.

**Widget:** Ana ekranda boş bir yere uzun basın, **+** ile küçük boy **Scriptable** widget'ı ekleyin.
Widget'a uzun basıp **Widget'ı Düzenle** (Widget bearbeiten) seçin, ardından *Script* için
**Benzin**, *When Interacting* için **Run Script** değerini belirleyin.

**iCloud Drive ile kurulum:** `Benzin.js` dosyasını `iCloud Drive/Scriptable/` klasörüne kopyalarsanız
2. ve 3. adımlara gerek kalmaz.

## Kendi kopyanızı yayımlama

1. Depoyu kendi hesabınıza çatallayın (fork). Ücretsiz GitHub hesabında Pages yalnızca herkese açık
   depolarda çalışır.
2. `docs/app.js` içindeki `VPOWER_URL` adresinde kullanıcı adını kendi hesabınızla değiştirin.
   Başka bir bölge için [ayarları](mimari.md#ayarlar) da güncelleyin.
3. **Settings → Pages** sayfasında kaynağı **Deploy from a branch**, dalı **main**, klasörü **/docs** yapın.
4. **Actions** sayfasında iş akışlarını etkinleştirin ve **V-Power fiyatları** iş akışını
   **Run workflow** ile bir kez çalıştırın. Bu çalıştırma `veri` dalını oluşturur.

Uygulama birkaç dakika içinde `https://<kullanıcı-adı>.github.io/benzin-app/` adresinde açılır.

## V-Power güncellemelerini düzenli hale getirme

GitHub'ın zamanlayıcısı iş akışlarını geciktirebilir veya atlayabilir; bu depoda 30 dakikalık plana
rağmen günde yalnızca birkaç kez çalıştığı görülmüştür. Düzenli güncelleme için iş akışı
[cron-job.org](https://cron-job.org/) gibi ücretsiz bir hizmetle tetiklenebilir:

| Alan | Değer |
| --- | --- |
| URL | `https://api.github.com/repos/OzgurTurk-9/benzin-app/actions/workflows/vpower.yml/dispatches` |
| Yöntem | `POST` |
| Gövde | `{"ref":"main"}` |
| `Authorization` başlığı | `Bearer <token>` |
| `Accept` başlığı | `application/vnd.github+json` |
| Beklenen yanıt | `204` |

`<token>` yerine, bu depo için *Actions: Read and write* izni olan bir GitHub *fine-grained* erişim
anahtarı yazın. Kendi kopyanızda URL'deki kullanıcı adını da değiştirin.

## Sorun giderme

| Belirti | Çözüm |
| --- | --- |
| "E5/E10 okunamadı" uyarısı | **⚙️ API anahtarı** ile anahtarın doğru girildiğini kontrol edin. |
| "V-Power fiyatı … önce toplandı" uyarısı | Veri 90 dakikadan eskidir. **Actions** sayfasından **V-Power fiyatları** iş akışını elle çalıştırın veya yukarıdaki düzenli tetiklemeyi kurun. |
| V-Power hiç güncellenmiyor | GitHub, 60 gün etkinlik olmayan herkese açık depolarda zamanlanmış iş akışlarını durdurur. **Actions** sayfasında **Enable workflow** seçin. |
| Eski sürüm görünüyor | Uygulamayı kapatıp yeniden açın. Bilgisayarda sayfayı **Ctrl+F5** ile yenileyin. |
