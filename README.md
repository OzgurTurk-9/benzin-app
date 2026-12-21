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

## Kurulum (5 dakika)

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

`Benzin.js` başındaki değerler Telegram botuyla aynıdır ve değiştirilebilir:
`HOME` (mesafelerin ölçüldüğü yer), `SEARCH_AREAS`, `KM_PENALTY` (km başına € cezası),
`SHELL_PAGES` (V-Power için Shell istasyonları).
