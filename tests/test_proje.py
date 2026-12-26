"""V-Power sayfa okuyucusunu ve dosyalar arasındaki ortak değerleri denetler.

Çalıştırma: python3 -m unittest discover -s tests -v
"""
import io
import json
import re
import sys
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import vpower  # noqa: E402


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def shell_page(**location):
    """find.shell.com istasyon sayfasının okuyucu için gereken bölümünü üretir."""
    data = json.dumps({"props": {"location": location}})
    return f'<html><script data-page="app" type="application/json">{data}</script></html>'


class ReadStationTest(unittest.TestCase):
    def read_station(self, page):
        with mock.patch("urllib.request.urlopen", return_value=io.BytesIO(page.encode("utf-8"))):
            return vpower.read_station("ornek-istasyon")

    def test_fiyat_ve_adres_okunur(self):
        station = self.read_station(shell_page(
            open_status="open",
            fuel_pricing={"prices": {"super_premium_gasoline": 2.059}},
            formatted_address="FRANKFURTER STR. 70 70, 63322, ROEDERMARK, DE",
            lat=49.98, lng=8.82,
        ))
        self.assertEqual(station["price"], 2.059)
        self.assertTrue(station["open"])
        self.assertEqual(station["station"], "Shell, Frankfurter Str. 70")
        self.assertEqual(station["place"], "Roedermark")

    def test_kapali_ve_fiyatsiz_istasyon(self):
        station = self.read_station(shell_page(open_status="closed", fuel_pricing=None))
        self.assertFalse(station["open"])
        self.assertIsNone(station["price"])

    def test_degisen_sayfa_yapisi_hata_verir(self):
        with self.assertRaises(ValueError):
            self.read_station("<html></html>")


class OrtakDegerlerTest(unittest.TestCase):
    def test_istasyon_listeleri_ayni(self):
        block = re.search(r"const SHELL_PAGES = \[(.*?)\]", read("Benzin.js"), re.S).group(1)
        self.assertEqual(re.findall(r'"([^"]+)"', block), vpower.SHELL_PAGES)

    def test_konum_ve_mesafe_ayarlari_ayni(self):
        for pattern in (r"const HOME = (\{.*?\})", r"const SEARCH_AREAS = (\[.*?\n\])",
                        r"const KM_PENALTY = ([\d.]+)"):
            with self.subTest(pattern=pattern):
                values = [re.search(pattern, read(f), re.S).group(1)
                          for f in ("Benzin.js", "docs/app.js")]
                self.assertEqual(values[0], values[1])

    def test_onbellek_surumleri_ayni(self):
        sw = read("docs/sw.js")
        versions = re.findall(r"(?:app|map)\.js\?v=(\d+)", read("docs/index.html") + sw)
        self.assertEqual(len(versions), 4)
        versions += re.findall(r'CACHE = "benzin-v(\d+)"', sw)
        self.assertEqual(len(versions), 5)
        self.assertEqual(len(set(versions)), 1, versions)


if __name__ == "__main__":
    unittest.main()
