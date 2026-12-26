# Mimari ve geliştirme

Uygulamanın kendine ait bir sunucusu yoktur. Fiyatlar cihazda okunur ve karşılaştırılır; yalnızca
V-Power verisi web uygulaması için önceden toplanır.

## Veri akışı

```mermaid
flowchart LR
  TK[Tankerkönig API] -->|E5, E10| PWA[Web uygulaması]
  TK -->|E5, E10| SC[Scriptable sürümü]
  SH[find.shell.com] -->|V-Power| SC
  SH -->|V-Power| GA[GitHub Actions<br>scripts/vpower.py]
  GA -->|vpower.json| VD[(veri dalı)]
  VD --> PWA
```

- **E5 ve E10:** Her iki sürüm de Tankerkönig API'sini doğrudan cihazdan sorgular.
- **V-Power 100:** Tankerkönig bu yakıtı sunmadığı için fiyat Shell'in istasyon sayfalarından okunur.
  Bu sayfalar tarayıcıdan erişime (CORS) izin vermez. Bu nedenle `vpower.yml` iş akışı fiyatları
  toplar ve `veri` dalına `vpower.json` olarak yazar.
- **`veri` dalı:** Her çalıştırmada tek commit olarak yeniden yazılır. Böylece fiyat güncellemeleri
  `main` dalının geçmişini doldurmaz.
- **Harita:** Google Maps'in harita API'si faturalandırma hesabı istediği için Leaflet ve
  OpenStreetMap kullanılır. Yol tarifi bağlantıları Google Maps'i açar.

## Hesaplama kuralları

- **En ucuz:** En düşük fiyatlı açık istasyondur. Fiyatlar eşitse yakın olan gösterilir.
- **Daha yakın öneri:** Her istasyon için `fiyat + KM_PENALTY × kuş uçuşu uzaklık` hesaplanır. En düşük
  sonuç en ucuz istasyondan farklı ve daha pahalı bir istasyona aitse öneri olarak eklenir.
- **Günün ve haftanın en düşüğü:** Cihazın o gün ve o hafta gördüğü en düşük fiyatlar saklanır. Yeni
  fiyat bu değere eşit veya daha düşükse işaret çıkar. Dönemin ilk okuması yalnızca başlangıç değeridir.

## Ayarlar

| Ayar | Anlamı | Bulunduğu dosyalar |
| --- | --- | --- |
| `HOME` | Uzaklıkların ölçüldüğü nokta | `docs/app.js`, `Benzin.js` |
| `SEARCH_AREAS` | E5 ve E10 için arama merkezleri ve yarıçapları (km) | `docs/app.js`, `Benzin.js` |
| `KM_PENALTY` | Kilometre başına litre fiyatına eklenen değer (€) | `docs/app.js`, `Benzin.js` |
| `SHELL_PAGES` | V-Power fiyatı okunan istasyon sayfaları | `scripts/vpower.py`, `Benzin.js` |
| `VPOWER_STALE_MIN` | V-Power verisinin eski sayıldığı süre (dakika) | `docs/app.js` |

İki dosyada bulunan bir ayar değiştirildiğinde diğer dosya da güncellenmelidir.

## Geliştirme

Derleme adımı ve kurulacak bağımlılık yoktur. Python 3 yeterlidir:

```bash
# Web uygulamasını yerelde açma: http://localhost:8000
python3 -m http.server 8000 --directory docs

# Testleri çalıştırma
python3 -m unittest discover -s tests -v

# V-Power fiyatlarını yerelde toplama
python3 scripts/vpower.py vpower.json
```

### Web uygulamasını güncelleme

`app.js` veya `map.js` değiştiğinde, cihazların eski dosyayı önbellekten açmaması için sürüm
numarasını şu üç yerde birlikte artırın:

1. `docs/index.html` içindeki `?v=` değerleri
2. `docs/sw.js` içindeki `FILES` listesindeki `?v=` değerleri
3. `docs/sw.js` içindeki `CACHE` adı

`kontrol.yml` iş akışı her pull request'te bu numaraların ve iki dosyadaki ortak ayarların uyumunu,
kodun söz dizimini ve V-Power sayfa okuyucusunu denetler. `main` dalına birleştirilen değişiklikler
GitHub Pages ile kendiliğinden yayımlanır.
