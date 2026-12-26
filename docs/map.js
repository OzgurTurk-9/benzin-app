/*
 * Harita ekranı: Shell istasyonlarını OpenStreetMap üzerinde gösterir (Leaflet).
 * Yol tarifi bağlantıları Google Maps'i açar.
 * app.js her yenilemede updateMap(data) işlevini çağırır.
 */
"use strict"

const MAP_FUELS = { e5: "E5", e10: "E10", vpower: "V-Power" }
let map = null, layer = null, lastMapData = null
let mapFuel = localStorage.getItem("benzin_map_fuel") || "e5"

/** Yakıt bazlı teklifleri (offers) istasyon bazına çevirir: aynı yerdeki kayıtlar birleşir. */
function stationsFromOffers(offers) {
  const list = []
  for (const [fuel, arr] of Object.entries(offers)) {
    for (const o of arr) {
      if (o.lat == null) continue
      // Tankerkönig ve Shell sayfası koordinatları birkaç metre farklı olabilir (~250 m tolerans).
      let st = list.find((s) => Math.abs(s.lat - o.lat) < 0.0025 && Math.abs(s.lng - o.lng) < 0.0035)
      if (!st) {
        st = { lat: o.lat, lng: o.lng, dist: o.dist, prices: {}, offer: o }
        list.push(st)
      }
      st.prices[fuel] = o.price
      if (fuel !== "vpower") st.offer = o // Tankerkönig adı daha açıklayıcı
    }
  }
  return list
}

/** Haritayı ilk kullanımda oluşturur. */
function ensureMap() {
  if (map) return map
  map = L.map("map", { zoomControl: true, attributionControl: true })
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
  }).addTo(map)
  layer = L.layerGroup().addTo(map)
  map.setView([HOME.lat, HOME.lng], 11)
  return map
}

/** İstasyon etiketlerini son okunan fiyatlarla yeniden çizer. */
function drawMap() {
  const data = lastMapData
  if (!data || $("mapView").hidden && !wideLayout()) return
  ensureMap()
  map.invalidateSize()
  layer.clearLayers()

  const best = {}
  for (const [f, arr] of Object.entries(data.offers)) best[f] = Math.min(...arr.map((o) => o.price))

  const stations = stationsFromOffers(data.offers)
  const points = []
  for (const st of stations) {
    const cheapFuels = Object.keys(st.prices).filter((f) => Math.abs(st.prices[f] - best[f]) < 1e-9)
    const rows = Object.keys(MAP_FUELS).filter((f) => st.prices[f] != null).map((f) => {
      const cheap = cheapFuels.includes(f)
      return `<tr${cheap ? ' class="cheap"' : ""}><td>${MAP_FUELS[f]}</td>` +
        `<td><b>${st.prices[f].toFixed(3)} €</b>${cheap ? " ✓" : ""}</td></tr>`
    }).join("")
    const html = `<div class="pop"><b>${esc(st.offer.station)}</b><br>${esc(st.offer.place)} · ${st.dist.toFixed(0)} km` +
      `<table>${rows}</table>` +
      `<a href="${esc(mapsUrl(st.offer))}" target="_blank" rel="noopener">🧭 Yol tarifi (Google Maps)</a>` +
      (cheapFuels.length ? `<div class="small">✓ = bölgedeki en ucuz fiyat</div>` : "") + `</div>`
    // Etiket: seçili yakıtın fiyatı; yeşil = o yakıtta bölgedeki en ucuz. Bu yakıt yoksa gri nokta.
    const p = st.prices[mapFuel]
    const isBest = p != null && Math.abs(p - best[mapFuel]) < 1e-9
    const icon = L.divIcon({
      className: "",
      html: p != null ? `<div class="pin${isBest ? " best" : ""}">${p.toFixed(3)}</div>` : `<div class="dot"></div>`,
      iconSize: null, iconAnchor: p != null ? [26, 30] : [6, 6], popupAnchor: [0, p != null ? -28 : -6],
    })
    L.marker([st.lat, st.lng], { icon, title: st.offer.station, zIndexOffset: isBest ? 1000 : 0 })
      .bindPopup(html, { maxWidth: 260 }).addTo(layer)
    points.push([st.lat, st.lng])
  }
  L.circleMarker([HOME.lat, HOME.lng], { radius: 6, color: "#168acd", fillOpacity: 1 })
    .bindTooltip("Uzaklıkların ölçüldüğü nokta").addTo(layer)
  points.push([HOME.lat, HOME.lng])
  if (!drawMap.fitted && points.length > 1) {
    map.fitBounds(points, { padding: [50, 40] })
    drawMap.fitted = true
  }
}

/** Geniş ekranda liste ve harita yan yana durur. */
function wideLayout() { return window.matchMedia("(min-width: 900px)").matches }

function updateMap(data) {
  lastMapData = data
  drawMap()
}

function showView(view) {
  const mapOn = view === "map"
  $("listView").hidden = mapOn
  $("mapView").hidden = !mapOn
  $("toggleView").textContent = mapOn ? "📋 Liste" : "🗺️ Harita"
  localStorage.setItem("benzin_view", view)
  if (mapOn) setTimeout(drawMap, 0)
}

function setMapFuel(f) {
  mapFuel = f
  localStorage.setItem("benzin_map_fuel", f)
  for (const b of document.querySelectorAll("#fuelPick button")) b.classList.toggle("on", b.dataset.fuel === f)
  drawMap()
}
for (const b of document.querySelectorAll("#fuelPick button")) b.addEventListener("click", () => setMapFuel(b.dataset.fuel))
setMapFuel(mapFuel)

$("toggleView").addEventListener("click", () => showView($("mapView").hidden ? "map" : "list"))
window.addEventListener("resize", () => { if (map) map.invalidateSize() })
showView(localStorage.getItem("benzin_view") === "map" && !wideLayout() ? "map" : "list")
if (wideLayout()) { $("mapView").hidden = false }
