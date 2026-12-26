// Uygulama dosyalarını önbelleğe alır; böylece uygulama çevrimdışıyken de açılır.
// Güncellemeler hemen gelsin diye önce ağ, erişilemezse önbellek kullanılır.
// Fiyat istekleri önbelleğe alınmaz.
const CACHE = "benzin-v5"
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png",
  "app.js?v=5", "map.js?v=5", "vendor/leaflet/leaflet.js?v=1.9.4", "vendor/leaflet/leaflet.css?v=1.9.4"]

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()))
})

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()))
})

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return
  e.respondWith(
    // no-cache: tarayıcının HTTP önbelleğindeki eski dosya yerine sunucuya sorulur (GitHub Pages 10 dakika önbellekler)
    fetch(e.request, { cache: "no-cache" })
      .then((res) => {
        const copy = res.clone()
        caches.open(CACHE).then((c) => c.put(e.request, copy))
        return res
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  )
})
