# Benzin ⛽

[![Kontrol](https://github.com/OzgurTurk-9/benzin-app/actions/workflows/kontrol.yml/badge.svg)](https://github.com/OzgurTurk-9/benzin-app/actions/workflows/kontrol.yml)
[![V-Power fiyatları](https://github.com/OzgurTurk-9/benzin-app/actions/workflows/vpower.yml/badge.svg)](https://github.com/OzgurTurk-9/benzin-app/actions/workflows/vpower.yml)

Rödermark ve Darmstadt (Almanya) çevresindeki Shell istasyonlarının güncel benzin fiyatlarını
gösteren, iPhone için hazırlanmış küçük bir uygulama. En ucuz istasyonu bulur, mesafeyi hesaba
katarak daha yakın bir seçenek önerir ve tek dokunuşla yol tarifi açar.

**Uygulamayı açın: [ozgurturk-9.github.io/benzin-app](https://ozgurturk-9.github.io/benzin-app/)**

| Liste | Harita |
| :---: | :---: |
| <img src="belgeler/gorseller/liste.png" alt="Üç yakıt türü için en ucuz istasyonları gösteren liste ekranı" width="300"> | <img src="belgeler/gorseller/harita.png" alt="İstasyonları fiyat etiketleriyle gösteren harita ekranı" width="300"> |

<sub>Görsellerdeki fiyatlar örnektir.</sub>

## Özellikler

- **Üç yakıt türü:** Super E5, Super E10 ve Shell V-Power 100.
- **En ucuz istasyon:** Fiyat, adres ve uzaklık bir arada gösterilir.
- **Daha yakın öneri:** Biraz daha pahalı ama belirgin şekilde yakın bir istasyon varsa ayrıca belirtilir.
- **En düşük fiyat işareti:** Fiyat, cihazda o gün veya o hafta görülen en düşük değerdeyse yeşil etiket çıkar.
- **Harita:** İstasyonlar seçilen yakıtın fiyatıyla gösterilir, en ucuz olanlar yeşildir.
- **Yol tarifi:** Adrese dokunmak Google Maps'i açar.
- **Çevrimdışı kullanım:** Bağlantı yokken son başarılı okuma gösterilir.

## Sürümler

| | Web uygulaması (PWA) | Scriptable |
| --- | --- | --- |
| Kurulum | Safari'den ana ekrana eklenir | Ücretsiz [Scriptable](https://apps.apple.com/app/scriptable/id1405459188) uygulaması gerekir |
| Harita | Var | Yok |
| Çevrimdışı kullanım | Var | Yok |
| Ana ekran widget'ı | Yok | Var |
| V-Power fiyatı | GitHub Actions tarafından toplanır | Doğrudan telefondan okunur |
| Kaynak kod | [`docs/`](docs/) | [`Benzin.js`](Benzin.js) |

## Hızlı başlangıç

1. [Tankerkönig](https://creativecommons.tankerkoenig.de/) üzerinden ücretsiz bir API anahtarı alın.
2. iPhone'da **Safari** ile [uygulamayı](https://ozgurturk-9.github.io/benzin-app/) açın.
3. **Paylaş** (Teilen) → **Ana Ekrana Ekle** (Zum Home-Bildschirm) seçeneğine dokunun.
4. Ana ekrandaki **Benzin** simgesini açın ve API anahtarınızı girin.

Scriptable sürümü, widget ve kendi kopyanızı yayımlama adımları için
[kurulum rehberine](belgeler/kurulum.md) bakın.

## Gizlilik

API anahtarı yalnızca cihazda saklanır: web uygulamasında tarayıcının yerel depolamasında,
Scriptable sürümünde iPhone Anahtar Zinciri'nde. Anahtar, fiyat sorgusu için yalnızca
Tankerkönig'e gönderilir. Bu depoda anahtar veya parola bulunmaz.

## Proje yapısı

```text
benzin-app/
├── docs/                 Web uygulaması (GitHub Pages bu klasörü yayımlar)
│   ├── index.html        Sayfa ve stiller
│   ├── app.js            Fiyatları okuma, karşılaştırma ve liste ekranı
│   ├── map.js            Harita ekranı
│   ├── sw.js             Çevrimdışı kullanım (service worker)
│   └── vendor/leaflet/   Leaflet harita kütüphanesi
├── Benzin.js             Scriptable sürümü ve widget
├── scripts/vpower.py     V-Power fiyatlarını toplayan betik
├── tests/                Otomatik testler
├── belgeler/             Kurulum ve mimari belgeleri
└── .github/workflows/    Fiyat toplama ve kontrol iş akışları
```

Verinin nereden geldiği, ayarlar ve geliştirme adımları
[mimari belgesinde](belgeler/mimari.md) anlatılır.

## Veri kaynakları ve teşekkür

- E5 ve E10 fiyatları: [Tankerkönig](https://creativecommons.tankerkoenig.de/) (MTS-K verisi), CC BY 4.0
- V-Power fiyatları: [find.shell.com](https://find.shell.com/de/fuel/)
- Harita: [Leaflet](https://leafletjs.com/) ve © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları

Bu proje kişisel kullanım için geliştirilmiştir ve Shell ile bağlantılı değildir. Fiyatlar
gecikmeli veya hatalı olabilir; geçerli olan, istasyondaki fiyattır.
