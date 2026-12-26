"""Shell V-Power 100 fiyatlarını find.shell.com'dan okuyup JSON'a yazar.

find.shell.com tarayıcıdan erişime izin vermediği (CORS) için web uygulaması bu sayfaları
doğrudan okuyamaz. GitHub Actions bu betiği çalıştırır ve sonucu `veri` dalına yazar.

Kullanım: python3 scripts/vpower.py vpower.json
"""
import json
import re
import sys
import urllib.request
from datetime import datetime, timezone

# Benzin.js içindeki listeyle aynı kalmalıdır.
SHELL_PAGES = [
    "11139133-roedermark-frankfurter-str-70",
    "10024704-darmstadt-pallaswiesenstr",
    "10026408-darmstadt-gross-gerauer-weg",
    "10024195-darmstadt-frankfurter-str",
    "11359342-darmstadt-ruedesheimer-str",
    "10026380-rodgau-frankfurter-str-97",
    "10026403-dietzenbach-just-v-liebig-s",
    "10051380-weiterstadt-robert-koch-str-1",
    "10024705-darmstadt-w-rathenau-s-t",
    "10025135-rodgau-weiskircher-str",
    "10026414-dieburg-frankfurter-str-105",
    "10026312-dreieich-offenbacher-str-69",
    "10024239-egelsbach-darmstaedter-land",
    "10026706-seeheim-jugenheim-heidelber",
]
SHELL_URL = "https://find.shell.com/de/fuel/"
VPOWER_KEY = "super_premium_gasoline"
PAGE_RE = re.compile(r'<script data-page="app" type="application/json">(.*?)</script>', re.S)


def title_case(s):
    """BÜYÜK HARFLİ adresleri okunur hale getirir."""
    return re.sub(r"(^|[\s\-.])(\w)", lambda m: m.group(1) + m.group(2).upper(), s.lower())


def read_station(slug):
    """Tek bir istasyon sayfasını okur; fiyat yoksa `price` None olur."""
    req = urllib.request.Request(SHELL_URL + slug, headers={"User-Agent": "Mozilla/5.0 benzin-app"})
    with urllib.request.urlopen(req, timeout=20) as r:
        page = r.read().decode("utf-8")
    m = PAGE_RE.search(page)
    if not m:
        raise ValueError("Shell sayfa yapısı değişmiş")
    loc = json.loads(m.group(1))["props"]["location"]
    price = ((loc.get("fuel_pricing") or {}).get("prices") or {}).get(VPOWER_KEY)
    addr = (loc.get("formatted_address") or ",,").split(",")
    words = addr[0].split()
    if len(words) > 1 and words[-1] == words[-2]:
        addr[0] = " ".join(words[:-1])  # "Frankfurter Str. 70 70" düzeltmesi
    return {
        "slug": slug,
        "open": loc.get("open_status") != "closed",
        "price": price if isinstance(price, (int, float)) and price > 0 else None,
        "station": "Shell, " + title_case(addr[0].strip()),
        "place": title_case(addr[-2].strip()) if len(addr) > 1 else "",
        "lat": loc.get("lat"),
        "lng": loc.get("lng"),
    }


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else "vpower.json"
    stations, errors = [], []
    for slug in SHELL_PAGES:
        try:
            stations.append(read_station(slug))
        except Exception as e:  # tek istasyonun hatası diğerlerini durdurmamalı
            errors.append(f"{slug}: {e}")
            print(f"Okunamadı {slug}: {e}", file=sys.stderr)
    if not stations:
        sys.exit("Hiçbir Shell sayfası okunamadı")
    data = {
        "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "stations": stations,
        "errors": errors,
    }
    with open(out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print(f"{len(stations)} istasyon yazıldı -> {out}")


if __name__ == "__main__":
    main()
