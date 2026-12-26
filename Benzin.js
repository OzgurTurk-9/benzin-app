// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: orange; icon-glyph: gas-pump;

/*
 * Benzin ⛽: Rödermark ve Darmstadt çevresindeki Shell fiyatları (iPhone, Scriptable)
 *
 *   - Super E5 ve Super E10: Tankerkönig (MTS-K verisi)
 *   - Shell V-Power 100: Shell istasyon sayfaları (find.shell.com)
 *   - En ucuz istasyon ve uzaklığı hesaba katan "daha yakın" öneri
 *   - Adrese dokununca Google Maps yol tarifi
 *   - Günün veya haftanın en düşük fiyatı için işaret
 *   - Üç yakıtın en ucuz fiyatını gösteren ana ekran widget'ı
 *
 * Tüm veriler doğrudan telefondan okunur, sunucu gerekmez. Tankerkönig API anahtarı
 * ilk açılışta sorulur ve iPhone Anahtar Zinciri'nde saklanır.
 * Kurulum: https://github.com/OzgurTurk-9/benzin-app/blob/main/belgeler/kurulum.md
 */

// ---- Ayarlar -------------------------------------------------------------
const HOME = { lat: 49.982663, lng: 8.823763 } // Shell Rödermark, Frankfurter Str. 70

const SEARCH_AREAS = [
  { name: "Rödermark", lat: 49.9770, lng: 8.8280, rad: 10 },
  { name: "Darmstadt", lat: 49.8728, lng: 8.6512, rad: 10 },
]
const FUELS = { e5: "Super E5", e10: "Super E10", vpower: "Shell V-Power 100" }

// Uzaklığın bedeli: her km, litre fiyatına bu kadar € eklenmiş gibi hesaplanır.
const KM_PENALTY = 0.003

const SHELL_PAGES = [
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
const SHELL_URL = "https://find.shell.com/de/fuel/"
const VPOWER_KEY = "super_premium_gasoline"
const API_URL = "https://creativecommons.tankerkoenig.de/json/list.php"
const KEYCHAIN_KEY = "benzin_tankerkoenig_api_key"
const SCRIPT_URL = "scriptable:///run/" + encodeURIComponent(Script.name()) // widget'a dokununca açılır
// --------------------------------------------------------------------------


// ---- Yardımcılar ---------------------------------------------------------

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

function pad(n) { return String(n).padStart(2, "0") }

function berlinNow() {
  // Tarih anahtarları telefonun yerel saatinden üretilir.
  const d = new Date()
  const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  // ISO hafta numarası
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const wd = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - wd)
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((t - yearStart) / 86400000 + 1) / 7)
  return { date: d, day, week: `${t.getUTCFullYear()}-W${pad(week)}`,
           hm: `${pad(d.getHours())}:${pad(d.getMinutes())}` }
}

async function getJSON(url) {
  const req = new Request(url)
  req.timeoutInterval = 20
  req.headers = { "User-Agent": "benzin-app/1.0" }
  return await req.loadJSON()
}

async function getText(url) {
  const req = new Request(url)
  req.timeoutInterval = 20
  req.headers = { "User-Agent": "Mozilla/5.0 benzin-app" }
  return await req.loadString()
}


// ---- Veri toplama --------------------------------------------------------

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

/** Shell istasyon sayfasındaki gömülü JSON'dan V-Power teklifini çıkarır; kapalı veya fiyatsızsa null. */
function parseShellPage(page) {
  const m = page.match(/<script data-page="app" type="application\/json">([\s\S]*?)<\/script>/)
  if (!m) throw new Error("Shell sayfa yapısı değişmiş")
  const loc = JSON.parse(m[1]).props.location
  const price = ((loc.fuel_pricing || {}).prices || {})[VPOWER_KEY]
  if (loc.open_status === "closed" || typeof price !== "number" || price <= 0) return null
  const addr = (loc.formatted_address || ",,").split(",")
  const words = addr[0].trim().split(/\s+/)
  if (words.length > 1 && words[words.length - 1] === words[words.length - 2]) {
    addr[0] = words.slice(0, -1).join(" ") // "Frankfurter Str. 70 70" düzeltmesi
  }
  return {
    price, station: "Shell, " + titleCase(addr[0].trim()),
    place: titleCase((addr[addr.length - 2] || "").trim()),
    lat: loc.lat, lng: loc.lng, dist: distanceKm(loc.lat, loc.lng),
  }
}

/** V-Power fiyatlarını okur; tek bir sayfanın hatası diğerlerini etkilemez. */
async function fetchVpower() {
  const results = await Promise.all(SHELL_PAGES.map(async (slug) => {
    try {
      return { ok: true, offer: parseShellPage(await getText(SHELL_URL + slug)) }
    } catch (e) {
      console.log(`Shell sayfası okunamadı (${slug}): ${e}`)
      return { ok: false }
    }
  }))
  if (!results.some((r) => r.ok)) throw new Error("Hiçbir Shell sayfası okunamadı")
  return results.filter((r) => r.offer).map((r) => r.offer)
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


// ---- Gün / hafta en düşükleri (telefonda saklanır) -----------------------

function stateFile() {
  const fm = FileManager.local()
  return fm.joinPath(fm.documentsDirectory(), "benzin-state.json")
}

function loadState() {
  const fm = FileManager.local(), path = stateFile()
  try { return fm.fileExists(path) ? JSON.parse(fm.readString(path)) : {} } catch (e) { return {} }
}

function saveState(state) {
  FileManager.local().writeString(stateFile(), JSON.stringify(state))
}

/**
 * Rekorları günceller; her yakıt için "day"/"week" en düşük mü bilgisini döndürür.
 * Uygulama veya widget her açıldığında okunan fiyatlar kaydedilir; şu anki fiyat,
 * bugün/bu hafta görülen en düşük fiyata eşit ya da ondan düşükse işaretlenir.
 */
function updateRecords(state, best, now) {
  const notes = {}
  for (const [period, key] of [["day", now.day], ["week", now.week]]) {
    if (!state[period] || state[period].key !== key) state[period] = { key, fuels: {} }
    const rec = state[period].fuels
    for (const [fuel, o] of Object.entries(best)) {
      const old = rec[fuel]
      if (old == null) {
        rec[fuel] = o.price // dönemin ilk okuması: sadece başlangıç değeri
      } else if (o.price <= old + 1e-9) {
        rec[fuel] = Math.min(o.price, old)
        notes[fuel] = period // "week" "day"in üzerine yazar
      }
    }
  }
  return notes
}


// ---- Liste ekranı ---------------------------------------------

/** Google Maps yol tarifi adresi. */
function mapsUrl(o) {
  const dest = o.lat != null ? `${o.lat},${o.lng}` : `${o.station}, ${o.place}`
  return "https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=" +
    encodeURIComponent(dest)
}

function mapsLink(o) {
  return `<a href="${esc(mapsUrl(o))}">${esc(o.station)}, ${esc(o.place)}</a>`
}

/** Tek bir yakıt türünün liste ekranındaki bölümü. */
function fuelBlock(fuel, offers, note) {
  const best = cheapest(offers), rec = recommended(offers)
  const badge = note === "week" ? ` <span class="badge">Haftanın en düşüğü</span>`
    : note === "day" ? ` <span class="badge">Günün en düşüğü</span>` : ""
  let html = `<p><b>${FUELS[fuel]}</b>: <span class="price">${best.price.toFixed(3)} €</span>${badge}` +
    `<br>📍 ${mapsLink(best)} (${best.dist.toFixed(0)} km)`
  if (rec !== best && rec.price !== best.price) {
    const diff = (rec.price - best.price) * 100
    html += `<br>🏠 Daha yakın: ${rec.price.toFixed(3)} € (+${diff.toFixed(0)} ct, ${rec.dist.toFixed(0)} km)` +
      `<br>&nbsp;&nbsp;&nbsp;&nbsp;${mapsLink(rec)}`
  }
  return html + "</p>"
}

function pageHtml(bodyHtml) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root { color-scheme: light dark; }
  body { font: 17px -apple-system, system-ui, sans-serif; margin: 0; padding: 16px;
         background: #e6ebee; color: #000; }
  .msg { background: #fff; border-radius: 16px; padding: 4px 14px; line-height: 1.45;
         box-shadow: 0 1px 2px rgba(0,0,0,.15); }
  .msg p { margin: 12px 0; }
  .head { font-weight: 600; }
  .price { font-weight: 600; }
  .badge { font-size: 13px; background: #34c759; color: #fff; border-radius: 6px; padding: 1px 6px; }
  .warn { color: #c0392b; font-size: 15px; }
  a { color: #168acd; text-decoration: none; }
  .menu { display: flex; gap: 10px; margin-top: 16px; }
  .menu a { flex: 1; text-align: center; background: #fff; border-radius: 12px; padding: 12px;
            font-weight: 600; box-shadow: 0 1px 2px rgba(0,0,0,.15); }
  @media (prefers-color-scheme: dark) {
    body { background: #0e1621; color: #fff; }
    .msg, .menu a { background: #182533; }
    a { color: #6ab3f3; }
  }
</style></head><body>
<div class="msg">${bodyHtml}</div>
<div class="menu">
  <a href="benzin://yenile">🔄 Yenile</a>
  <a href="benzin://ayar">⚙️ API anahtarı</a>
</div>
</body></html>`
}


// ---- Ayarlar (API anahtarı) ----------------------------------------------

async function askApiKey() {
  const a = new Alert()
  a.title = "Tankerkönig API anahtarı"
  a.message = "E5 ve E10 fiyatları için gereklidir. Ücretsiz anahtar: creativecommons.tankerkoenig.de. " +
    "Anahtar yalnızca bu iPhone'un Anahtar Zinciri'nde saklanır."
  a.addTextField("xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
    Keychain.contains(KEYCHAIN_KEY) ? Keychain.get(KEYCHAIN_KEY) : "")
  a.addAction("Kaydet")
  a.addCancelAction("Vazgeç")
  if ((await a.presentAlert()) === 0) {
    const key = a.textFieldValue(0).trim()
    if (key) Keychain.set(KEYCHAIN_KEY, key)
    else if (Keychain.contains(KEYCHAIN_KEY)) Keychain.remove(KEYCHAIN_KEY)
  }
}


// ---- Veriyi topla ---------------------------------------------------------

/** Tüm fiyatları okur; bir kaynak hata verirse diğeri yine gösterilir. */
async function collect() {
  const now = berlinNow()
  const offers = {}, warnings = []
  const apiKey = Keychain.contains(KEYCHAIN_KEY) ? Keychain.get(KEYCHAIN_KEY) : ""

  const [tk, vp] = await Promise.allSettled([
    apiKey ? fetchTankerkoenig(apiKey) : Promise.reject(new Error("API anahtarı girilmedi")),
    fetchVpower(),
  ])
  if (tk.status === "fulfilled") Object.assign(offers, tk.value)
  else warnings.push(`E5/E10 okunamadı: ${tk.reason.message || tk.reason}`)
  if (vp.status === "fulfilled") offers.vpower = vp.value
  else warnings.push(`V-Power okunamadı: ${vp.reason.message || vp.reason}`)

  for (const f of Object.keys(offers)) if (!offers[f].length) delete offers[f]
  const best = {}
  for (const [f, o] of Object.entries(offers)) best[f] = cheapest(o)

  const state = loadState()
  const notes = updateRecords(state, best, now)
  saveState(state)
  return { now, offers, best, notes, warnings }
}


// ---- Widget ---------------------------------------------------------------

function buildWidget(data) {
  const w = new ListWidget()
  w.backgroundColor = Color.dynamic(new Color("#ffffff"), new Color("#182533"))
  w.url = SCRIPT_URL
  const title = w.addText("⛽ Shell")
  title.font = Font.semiboldSystemFont(14)
  w.addSpacer(6)
  const short = { e5: "E5", e10: "E10", vpower: "V-Power" }
  for (const f of Object.keys(FUELS)) {
    const o = data.best[f]
    const row = w.addStack()
    row.centerAlignContent()
    const l = row.addText(short[f])
    l.font = Font.systemFont(13)
    row.addSpacer()
    const p = row.addText(o ? o.price.toFixed(3) + " €" : "–")
    p.font = Font.semiboldSystemFont(14)
    if (data.notes[f]) p.textColor = Color.green()
    w.addSpacer(3)
  }
  w.addSpacer()
  const t = w.addText(data.now.hm)
  t.font = Font.systemFont(10)
  t.textOpacity = 0.6
  w.refreshAfterDate = new Date(Date.now() + 20 * 60 * 1000)
  return w
}


// ---- Ana akış ------------------------------------------------------------

function messageHtml(data) {
  let body = `<p class="head">⛽ Shell fiyatları (${data.now.hm})</p>`
  for (const f of Object.keys(FUELS)) {
    if (data.offers[f]) body += fuelBlock(f, data.offers[f], data.notes[f])
  }
  if (!Object.keys(data.offers).length) body += "<p>Şu an açık Shell istasyonu bulunamadı.</p>"
  for (const w of data.warnings) body += `<p class="warn">⚠️ ${esc(w)}</p>`
  return pageHtml(body)
}

async function main() {
  if (!config.runsInWidget && !Keychain.contains(KEYCHAIN_KEY)) await askApiKey()

  if (config.runsInWidget) {
    Script.setWidget(buildWidget(await collect()))
    return
  }

  const wv = new WebView()
  const refresh = async () => {
    await wv.loadHTML(pageHtml('<p class="head">⛽ Fiyatlar yükleniyor…</p>'))
    await wv.loadHTML(messageHtml(await collect()))
  }
  // Menü (benzin://) sayfanın içinde işlenir; Google Maps bağlantıları dışarıda açılır.
  wv.shouldAllowRequest = (req) => {
    const url = req.url
    if (url === "benzin://yenile") { refresh(); return false }
    if (url === "benzin://ayar") { askApiKey().then(refresh); return false }
    if (url.startsWith("http")) { Safari.open(url); return false }
    return true
  }
  await wv.loadHTML(messageHtml(await collect()))
  await wv.present(false)
}

await main()
Script.complete()
