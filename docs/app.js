/*
 * Benzin ⛽: web uygulaması (PWA)
 *
 *   - Super E5 ve Super E10: doğrudan Tankerkönig'den okunur (API anahtarı cihazda saklanır).
 *   - Shell V-Power 100: GitHub Actions'ın `veri` dalına yazdığı vpower.json dosyasından okunur,
 *     çünkü find.shell.com tarayıcıdan erişime izin vermez (CORS).
 *
 * Bu dosya değişince sürüm numarasını artırın: belgeler/mimari.md
 */
"use strict"

// ---- Ayarlar (ortak olanlar Benzin.js ile aynı kalmalıdır) -------------
const HOME = { lat: 49.982663, lng: 8.823763 } // Shell Rödermark, Frankfurter Str. 70
const SEARCH_AREAS = [
  { name: "Rödermark", lat: 49.9770, lng: 8.8280, rad: 10 },
  { name: "Darmstadt", lat: 49.8728, lng: 8.6512, rad: 10 },
]
const FUELS = { e5: "Super E5", e10: "Super E10", vpower: "Shell V-Power 100" }
const KM_PENALTY = 0.003 // uzaklığın bedeli: her km, litre fiyatına bu kadar € eklenmiş gibi hesaplanır
const API_URL = "https://creativecommons.tankerkoenig.de/json/list.php"
const VPOWER_URL = "https://raw.githubusercontent.com/OzgurTurk-9/benzin-app/veri/vpower.json"
const VPOWER_STALE_MIN = 90 // V-Power verisi bundan eskiyse uyarı gösterilir (dakika)
const KEY_STORE = "benzin_tankerkoenig_api_key"
const STATE_STORE = "benzin_state"
const LAST_STORE = "benzin_last"
// ---------------------------------------------------------------------------

const $ = (id) => document.getElementById(id)

/** Referans noktasına (HOME) kuş uçuşu uzaklık, km. */
function distanceKm(lat, lng) {
  if (lat == null || lng == null) return 0
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(lat - HOME.lat), dLng = rad(lng - HOME.lng)
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(HOME.lat)) * Math.cos(rad(lat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(a))
}

/** Metni HTML içine güvenle yerleştirmek için özel karakterleri dönüştürür. */
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])
}

function titleCase(s) {
  return s.toLowerCase().replace(/(^|[\s\-.])(\p{L})/gu, (m, p, c) => p + c.toUpperCase())
}

const pad = (n) => String(n).padStart(2, "0")
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`

function nowKeys() {
  const d = new Date()
  const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const wd = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - wd)
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((t - yearStart) / 86400000 + 1) / 7)
  return { date: d, day, week: `${t.getUTCFullYear()}-W${pad(week)}`, hm: hm(d) }
}

async function getJSON(url) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20000)
  try {
    const r = await fetch(url, { signal: ctrl.signal, cache: "no-store" })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return await r.json()
  } catch (e) {
    if (e.name === "AbortError") throw new Error("zaman aşımı")
    throw e
  } finally {
    clearTimeout(timer)
  }
}


// ---- Veri toplama ----------------------------------------------------------

/** İstasyon adı; adın içinde geçmiyorsa sokak ve kapı numarası eklenir. */
function stationLabel(st) {
  const name = (st.name || "Shell").trim()
  const street = `${st.street || ""} ${st.houseNumber || ""}`.trim()
  return !street || name.includes(st.street || "") ? name : `${name}, ${street}`
}

/** Arama alanlarındaki açık Shell istasyonlarının E5 ve E10 fiyatlarını okur. */
async function fetchTankerkoenig(apiKey) {
  const stations = {}
  for (const area of SEARCH_AREAS) {
    const q = `lat=${area.lat}&lng=${area.lng}&rad=${area.rad}&sort=dist&type=all&apikey=${encodeURIComponent(apiKey)}`
    const data = await getJSON(`${API_URL}?${q}`)
    if (!data.ok) throw new Error(`Tankerkönig: ${data.message || "bilinmeyen hata"}`)
    for (const st of data.stations || []) {
      if ((st.brand || "").toLowerCase().includes("shell")) stations[st.id] = st
    }
  }
  const offers = { e5: [], e10: [] }
  for (const st of Object.values(stations)) {
    if (!st.isOpen) continue
    for (const fuel of ["e5", "e10"]) {
      const price = st[fuel]
      if (typeof price === "number" && price > 0) {
        offers[fuel].push({
          price, station: stationLabel(st), place: titleCase(st.place || ""),
          lat: st.lat, lng: st.lng, dist: distanceKm(st.lat, st.lng),
        })
      }
    }
  }
  return offers
}

/** GitHub Actions'ın topladığı V-Power fiyatlarını ve toplanma zamanını okur. */
async function fetchVpower() {
  const data = await getJSON(`${VPOWER_URL}?t=${Date.now()}`)
  const offers = (data.stations || [])
    .filter((s) => s.open && typeof s.price === "number" && s.price > 0)
    .map((s) => ({
      price: s.price, station: s.station, place: s.place,
      lat: s.lat, lng: s.lng, dist: distanceKm(s.lat, s.lng),
    }))
  return { offers, updated: new Date(data.updated) }
}

/** En ucuz teklif; fiyatlar eşitse yakın olan. */
function cheapest(offers) {
  return offers.reduce((b, o) => (!b || o.price < b.price ||
    (o.price === b.price && o.dist < b.dist) ? o : b), null)
}

/** Uzaklık da fiyata katıldığında (KM_PENALTY) en uygun teklif. */
function recommended(offers) {
  const score = (o) => o.price + KM_PENALTY * o.dist
  return offers.reduce((b, o) => (!b || score(o) < score(b) ||
    (score(o) === score(b) && o.dist < b.dist) ? o : b), null)
}


// ---- Gün / hafta en düşükleri (telefonda saklanır) -------------------------

function loadState() {
  try { return JSON.parse(localStorage.getItem(STATE_STORE)) || {} } catch (e) { return {} }
}

/** Rekorları günceller; bugün veya bu hafta görülen en düşük fiyata eşit ya da altındaki yakıtları işaretler. */
function updateRecords(state, best, now) {
  const notes = {}
  for (const [period, key] of [["day", now.day], ["week", now.week]]) {
    if (!state[period] || state[period].key !== key) state[period] = { key, fuels: {} }
    const rec = state[period].fuels
    for (const [fuel, o] of Object.entries(best)) {
      const old = rec[fuel]
      if (old == null) {
        rec[fuel] = o.price
      } else if (o.price <= old + 1e-9) {
        rec[fuel] = Math.min(o.price, old)
        notes[fuel] = period
      }
    }
  }
  return notes
}


// ---- Liste ekranı ----------------------------------------------

/** Google Maps yol tarifi adresi. */
function mapsUrl(o) {
  const dest = o.lat != null ? `${o.lat},${o.lng}` : `${o.station}, ${o.place}`
  return "https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=" +
    encodeURIComponent(dest)
}

function mapsLink(o) {
  return `<a href="${esc(mapsUrl(o))}" target="_blank" rel="noopener">${esc(o.station)}, ${esc(o.place)}</a>`
}

/** Tek bir yakıt türünün liste ekranındaki bölümü. */
function fuelBlock(fuel, offers, note, extra) {
  const best = cheapest(offers), rec = recommended(offers)
  const badge = note === "week" ? ` <span class="badge">Haftanın en düşüğü</span>`
    : note === "day" ? ` <span class="badge">Günün en düşüğü</span>` : ""
  let html = `<p><b>${FUELS[fuel]}</b>: <span class="price">${best.price.toFixed(3)} €</span>${badge}` +
    `<br>📍 ${mapsLink(best)} (${best.dist.toFixed(0)} km)`
  const same = offers.filter((o) => o !== best && Math.abs(o.price - best.price) < 1e-9).length
  if (same) html += `<br><span class="small">Aynı fiyat ${same} Shell istasyonunda daha var (en yakını gösteriliyor)</span>`
  if (rec !== best && rec.price !== best.price) {
    const diff = (rec.price - best.price) * 100
    html += `<br>🏠 Daha yakın: ${rec.price.toFixed(3)} € (+${diff.toFixed(0)} ct, ${rec.dist.toFixed(0)} km)` +
      `<br>&nbsp;&nbsp;&nbsp;&nbsp;${mapsLink(rec)}`
  }
  if (extra) html += `<br><span class="small">${extra}</span>`
  return html + "</p>"
}

/** Tüm fiyatları okur; bir kaynak hata verirse diğeri yine gösterilir. */
async function collect() {
  const now = nowKeys()
  const offers = {}, warnings = []
  const apiKey = localStorage.getItem(KEY_STORE) || ""
  let vpUpdated = null

  const [tk, vp] = await Promise.allSettled([
    apiKey ? fetchTankerkoenig(apiKey) : Promise.reject(new Error("API anahtarı girilmedi")),
    fetchVpower(),
  ])
  if (tk.status === "fulfilled") Object.assign(offers, tk.value)
  else warnings.push(`E5/E10 okunamadı: ${tk.reason.message || tk.reason}`)
  if (vp.status === "fulfilled") {
    offers.vpower = vp.value.offers
    vpUpdated = vp.value.updated
    const ageMin = (Date.now() - vpUpdated) / 60000
    if (ageMin > VPOWER_STALE_MIN) {
      const age = ageMin < 120 ? `${Math.round(ageMin)} dk` : `${Math.round(ageMin / 60)} saat`
      warnings.push(`V-Power fiyatı ${age} önce toplandı, güncel olmayabilir.`)
    }
  } else warnings.push(`V-Power okunamadı: ${vp.reason.message || vp.reason}`)

  for (const f of Object.keys(offers)) if (!offers[f].length) delete offers[f]
  const best = {}
  for (const [f, o] of Object.entries(offers)) best[f] = cheapest(o)

  const state = loadState()
  const notes = updateRecords(state, best, now)
  localStorage.setItem(STATE_STORE, JSON.stringify(state))
  return { now, offers, notes, warnings, vpUpdated }
}

function messageHtml(data) {
  let body = `<p class="head">⛽ Shell fiyatları (${data.now.hm})</p>`
  for (const f of Object.keys(FUELS)) {
    if (!data.offers[f]) continue
    const extra = f === "vpower" && data.vpUpdated ? `V-Power verisi: ${hm(data.vpUpdated)}` : ""
    body += fuelBlock(f, data.offers[f], data.notes[f], extra)
  }
  if (!Object.keys(data.offers).length) body += "<p>Şu an açık Shell istasyonu bulunamadı.</p>"
  for (const w of data.warnings) body += `<p class="warn">⚠️ ${esc(w)}</p>`
  return body
}


// ---- Arayüz ----------------------------------------------------------------

let loading = false, again = false, lastLoad = 0

async function refresh() {
  if (loading) { again = true; return } // bitince bir kez daha yenile (ör. anahtar yeni kaydedildi)
  loading = true
  $("refresh").disabled = true
  $("msg").classList.add("loading")
  try {
    const data = await collect()
    const html = messageHtml(data)
    $("msg").innerHTML = html
    try { updateMap(data) } catch (e) { console.log("Harita: " + e) }
    // Hiç fiyat gelmediyse son başarılı ekranı da göster (çevrimdışı vb.)
    if (Object.keys(data.offers).length) {
      localStorage.setItem(LAST_STORE, html)
    } else {
      const last = localStorage.getItem(LAST_STORE)
      if (last) $("msg").innerHTML += `<hr><p class="small">Son başarılı okuma:</p>${last}`
    }
    lastLoad = Date.now()
  } catch (e) {
    $("msg").innerHTML = `<p class="warn">⚠️ ${esc(e.message || e)}</p>`
  } finally {
    loading = false
    $("refresh").disabled = false
    $("msg").classList.remove("loading")
    if (again) { again = false; refresh() }
  }
}

function openKeyDialog() {
  $("keyInput").value = localStorage.getItem(KEY_STORE) || ""
  $("keyDialog").hidden = false
  $("keyInput").focus()
}

function closeKeyDialog(save) {
  if (save) {
    const key = $("keyInput").value.trim()
    if (key) localStorage.setItem(KEY_STORE, key)
    else localStorage.removeItem(KEY_STORE)
  }
  $("keyDialog").hidden = true
  if (save) refresh()
}

$("refresh").addEventListener("click", refresh)
$("settings").addEventListener("click", openKeyDialog)
$("keySave").addEventListener("click", () => closeKeyDialog(true))
$("keyCancel").addEventListener("click", () => closeKeyDialog(false))
$("keyForm").addEventListener("submit", (e) => { e.preventDefault(); closeKeyDialog(true) })

// Uygulamaya geri dönünce (5 dk'dan eskiyse) kendiliğinden yenile.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && Date.now() - lastLoad > 5 * 60 * 1000) refresh()
})

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {})

if (!localStorage.getItem(KEY_STORE)) openKeyDialog()
refresh()
