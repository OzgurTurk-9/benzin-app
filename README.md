# Benzin ⛽ (iPhone uygulaması)

Telegram botunun (benzin-bildirim) iPhone versiyonu. Açınca Telegram'daki "Depo az" mesajının
aynısını gösterir: Rödermark–Darmstadt çevresindeki Shell'lerde en ucuz **Super E5**, **Super E10**
ve **Shell V-Power 100**, mesafeyi hesaba katan "daha yakın" öneri ve adrese dokununca Google Maps
yol tarifi. Fiyat bugünün veya bu haftanın en düşüğüyse yeşil işaret çıkar.

Altında sadece iki düğme var: **🔄 Yenile** ve **⚙️ API anahtarı**. İstersen ana ekrana
küçük bir widget da eklenebilir (3 yakıtın en ucuz fiyatı).

Ücretsiz [Scriptable](https://apps.apple.com/app/scriptable/id1405459188) uygulamasında çalışır:
Mac, sunucu veya Apple geliştirici hesabı gerekmez. Fiyatlar doğrudan telefondan okunur
(E5/E10: Tankerkönig, V-Power: find.shell.com). Telegram botundan tamamen bağımsızdır.

İki sürümü var, ikisi de aynı mesajı gösterir:

- **Web uygulaması (PWA)**: Safari'den ana ekrana eklenir, uygulama yüklemek gerekmez. Kodu `docs/` klasöründe.
- **Scriptable**: `Benzin.js`, ücretsiz Scriptable uygulamasında çalışır, ana ekran widget'ı da var.

## Web uygulaması (PWA)

Adres: **https://ozgurturk-9.github.io/benzin-app/**

- E5/E10 fiyatlarını telefon doğrudan Tankerkönig'den okur. API anahtarı ilk açılışta sorulur ve
  sadece telefonda (Safari'nin site verisinde) saklanır; kodda veya GitHub'da anahtar yoktur.
- V-Power fiyatlarını tarayıcı find.shell.com'dan okuyamıyor (site buna izin vermiyor). Bunun yerine
  `.github/workflows/vpower.yml` her 30 dakikada (Berlin 06–22) `scripts/vpower.py`'yi çalıştırıp
  sonucu `veri` dalına `vpower.json` olarak yazar; uygulama bu dosyayı okur ve ne zaman
  toplandığını gösterir. 90 dakikadan eskiyse uyarı çıkar.
- Günün/haftanın en düşüğü telefonda saklanır (Scriptable sürümüyle aynı kural).
- **🗺️ Harita** düğmesi istasyonları haritada gösterir (bilgisayarda liste ile yan yana). Etiket seçili
  yakıtın (E5 / E10 / V-Power) fiyatı, yeşil = bölgedeki en ucuz. İşarete dokununca üç fiyat ve yol
  tarifi linki çıkar. Harita OpenStreetMap + Leaflet (ücretsiz, anahtar gerekmez); Google Maps'in
  harita API'si faturalandırma hesabı ve anahtar istediği için kullanılmadı.

### Bir kerelik kurulum

1. Bu değişikliklerin olduğu pull request'i **main**'e birleştir.
2. GitHub Pages ücretsiz hesapta sadece **public** repolarda çalışır: repo → **Settings** →
   **General** → en altta **Danger Zone** → **Change repository visibility** → **Make public**.
   (Repoda şifre/anahtar yok. Telegram botu `benzin-bildirim` private kalır.)
3. Repo → **Settings** → **Pages** → *Build and deployment* → Source: **Deploy from a branch** →
   Branch: **main**, klasör: **/docs** → **Save**. 1–2 dakika sonra adres açılır.
4. Repo → **Actions** → (sorarsa *I understand… enable*) → **V-Power fiyatları** → **Run workflow**.
   Bu ilk çalıştırma `veri` dalını oluşturur.
5. iPhone'da **Safari** ile adresi aç → **Teilen** (paylaş) düğmesi → **Zum Home-Bildschirm** →
   **Hinzufügen**. Ana ekrandaki **Benzin** ikonundan aç, API anahtarını gir.

### (İsteğe bağlı) cron-job.org

GitHub'ın kendi zamanlayıcısı bazen gecikir. Telegram botundaki gibi cron-job.org'a ikinci bir iş
eklersen V-Power daha düzenli güncellenir:

- URL: `https://api.github.com/repos/OzgurTurk-9/benzin-app/actions/workflows/vpower.yml/dispatches`
- Method: **POST**, Body: `{"ref":"main"}`
- Başlıklar: botun işindekilerin aynısı (`Authorization: Bearer <token>`,
  `Accept: application/vnd.github+json`). Token'ın **benzin-app** reposuna da *Actions: Read and write*
  izni olmalı (fine-grained token ise GitHub → Settings → Developer settings → token → Repository
  access'e benzin-app'i ekle).

Not: GitHub, 60 gün hiç commit olmayan public repolarda zamanlanmış işleri durdurur; öyle olursa
Actions sayfasında **Enable workflow** demek yeter.

## Scriptable kurulumu (5 dakika)

1. App Store'dan **Scriptable**'ı yükle.
2. `Benzin.js` dosyasının tüm içeriğini kopyala (bu dosyayı iPhone'da Claude uygulamasında aç →
   tümünü seç → kopyala).
3. Scriptable'ı aç → sağ üstte **+** → kopyaladığın kodu yapıştır → üstteki başlığa dokunup adını
   **Benzin** yap → **Done**.
4. **Benzin**'e dokun. İlk açılışta Tankerkönig API anahtarını sorar (Telegram botundaki anahtarın
   aynısı). Anahtar sadece iPhone'un Anahtar Zinciri'nde saklanır.
5. Ana ekran ikonu: Scriptable'da Benzin'e uzun bas → **Details** (veya ⚙️) →
   **Add to Home Screen**. Artık normal bir uygulama gibi ana ekrandan açılır.
6. (İsteğe bağlı) Widget: ana ekranda boş yere uzun bas → **+** → **Scriptable** → küçük boy →
   widget'a uzun bas → **Widget bearbeiten** → Script: **Benzin**, When Interacting: **Run Script**.

Alternatif (2. adım yerine): Windows'ta iCloud Drive kuruluysa `Benzin.js` dosyasını
`iCloud Drive/Scriptable/` klasörüne kopyala, Scriptable'da kendiliğinden görünür.

## Ayarlar

`Benzin.js` ve `docs/app.js` başındaki değerler Telegram botuyla aynıdır ve değiştirilebilir:
`HOME` (mesafelerin ölçüldüğü yer), `SEARCH_AREAS`, `KM_PENALTY` (km başına € cezası),
`SHELL_PAGES` (V-Power için Shell istasyonları; PWA için `scripts/vpower.py` içinde).
