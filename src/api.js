import { DATA_BASE, STATION_API } from './config.js'

export const fileUrl = (rel) => (rel ? DATA_BASE + rel.replace(/^\//, '') : null)

// Lỗi mạng của trình duyệt báo bằng tiếng Anh, đổi sang câu dễ hiểu.
const tai = (url, opt) => fetch(url, opt).catch(() => { throw new Error('Không kết nối được máy chủ dữ liệu') })

export async function loadIndex() {
  // GitHub Pages cache ~10 phút; tham số t tránh cache trình duyệt giữ bản cũ lâu hơn.
  const res = await tai(`${DATA_BASE}bulletins/index.json?t=${Date.now()}`, { cache: 'no-store' })
  if (!res.ok) throw new Error(`Không tải được danh mục bản tin (HTTP ${res.status})`)
  const data = await res.json()
  const list = (data.bulletins || []).slice().sort((a, b) => (a.phat_hanh < b.phat_hanh ? 1 : -1))
  return { updated: data.updated, bulletins: list }
}

export const isActiveWarning = (b, now = new Date()) =>
  b.loai === 'canhbao' && b.hieu_luc_den && new Date(b.hieu_luc_den) > now

export async function loadBulletinData(item) {
  if (!item?.data) return null
  const res = await tai(`${fileUrl(item.data)}?t=${encodeURIComponent(item.cap_nhat || item.phat_hanh)}`)
  if (!res.ok) throw new Error(`Không tải được số liệu của bản tin (HTTP ${res.status})`)
  return res.json()
}

/* ---------------- Số liệu trạm ---------------- */
// Function trả { rows:[{ t (ms), ff, dd, fxfx2m, fxfx2s, h, hs, hmax, vTP, dirTP, tamNhin }] }, 10 phút một hàng.
// ff: gió trung bình (m/s); fxfx2m: gió mạnh nhất 2 phút; fxfx2s: gió giật 2 giây; h: mực nước (cm);
// hs, hmax: sóng có nghĩa, sóng lớn nhất (m); vTP, dirTP: dòng chảy (m/s, độ); tamNhin: tầm nhìn (m).
const num = (v) => (v === null || v === undefined || v === '' || isNaN(+v) ? null : +v)
const chia = (v, k) => (num(v) == null ? null : num(v) / k)

// Máy đo sóng, mực nước bằng ra đa: tàu thuyền đỗ hoặc đi qua dưới tia quét làm sóng lớn nhất vọt lên
// trong khi sóng có nghĩa vẫn nhỏ. Khi biển động thật thì cả hai cùng tăng nên không bị lọc.
const tauChe = (r) => r.hs != null && r.hmax != null && r.hmax - r.hs > 1 && r.hmax > 5 * r.hs

// Bỏ sóng ở lần đo bị che và mực nước trong vòng 10 phút quanh đó. Trả về các mốc giờ đã bỏ.
function locTauChe(series) {
  const moc = series.filter(tauChe).map((r) => r.time)
  for (const r of series) {
    if (moc.includes(r.time)) r.hs = r.hmax = null
    if (moc.some((t) => Math.abs(t - r.time) <= 600e3)) r.level = null
  }
  return moc
}

export function normalizeStation(j) {
  const series = (j?.rows || [])
    .filter((r) => num(r.t))
    .map((r) => ({
      time: num(r.t), windMs: num(r.ff), windDir: num(r.dd), maxMs: num(r.fxfx2m), gustMs: num(r.fxfx2s),
      level: chia(r.h, 100), hs: num(r.hs), hmax: num(r.hmax), cur: num(r.vTP), curDir: num(r.dirTP), vis: chia(r.tamNhin, 1000),
    }))
    .sort((a, b) => a.time - b.time)
  if (!series.length) return null
  const daLoc = locTauChe(series)
  const time = series.at(-1).time
  // Sóng đo 30 phút một lần nên lấy giá trị mới nhất của từng yếu tố, không quá 3 giờ so với mốc cuối.
  const last = {}
  for (const k of ['windMs', 'windDir', 'gustMs', 'level', 'hs', 'hmax', 'cur', 'curDir', 'vis']) {
    last[k] = series.findLast((r) => r[k] != null && time - r.time <= 3 * 3600e3)?.[k] ?? null
  }
  return { time, last, series, daLoc }
}

export async function loadStation() {
  const res = await tai(`${STATION_API}?loai=bang&hour=24`)
  if (!res.ok) throw new Error('Trạm Hòn La tạm thời chưa trả số liệu')
  const st = normalizeStation(await res.json())
  if (!st) throw new Error('Trạm Hòn La tạm thời chưa có số liệu')
  return st
}

// Tổng hợp theo thời đoạn 6 giờ của PAKT (mốc 01h, 07h, 13h, 19h): thời đoạn đang đo và 3 thời đoạn đã xong.
export function sauGio(st) {
  const H = 3600e3, gio = (ms) => new Date(ms + 7 * H).getUTCHours()
  // Mốc 13h00 là số liệu của 10 phút trước 13h, thuộc thời đoạn 07h-13h.
  let dau = Math.floor((st.time - 1 + 6 * H) / (6 * H)) * 6 * H - 6 * H
  const kq = []
  for (let i = 0; i < 4; i++, dau -= 6 * H) {
    const cuoi = dau + 6 * H, r = st.series.filter((x) => x.time > dau && x.time <= cuoi)
    const lay = (k) => r.map((x) => x[k]).filter((x) => x != null)
    const tb = (k) => { const a = lay(k); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null }
    const mx = (k) => { const a = lay(k); return a.length ? Math.max(...a) : null }
    const o = {}
    for (const x of r) if (x.windDir != null) { const h = dirOf(x.windDir)[0]; o[h] = (o[h] || 0) + 1 }
    const p = (n) => String(n).padStart(2, '0')
    kq.push({
      ten: `${p(gio(dau))}h-${p(gio(cuoi))}h`, dangDo: cuoi > st.time, thieu: r.length < (Math.min(cuoi, st.time) - dau) / 600e3 * 0.8,
      huong: Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] || null,
      tb: tb('windMs'), max: mx('maxMs') ?? mx('windMs'), giat: mx('gustMs'), hs: tb('hs'), hmax: mx('hmax'), cur: tb('cur'), vis: lay('vis').length ? Math.min(...lay('vis')) : null,
    })
  }
  return kq
}

/* ---------------- Tiện ích hiển thị ---------------- */
const BF = [0.2, 1.5, 3.3, 5.4, 7.9, 10.7, 13.8, 17.1, 20.7, 24.4, 28.4, 32.6, 36.9, 41.4, 46.1, 50.9, 56.0, 61.2]
export const beaufort = (ms) => (ms == null ? null : (BF.findIndex((x) => ms <= x) + 1 || 18) - 1)

const DIRS = [
  ['Bắc', 'N'], ['Bắc Đông Bắc', 'NNE'], ['Đông Bắc', 'NE'], ['Đông Đông Bắc', 'ENE'],
  ['Đông', 'E'], ['Đông Đông Nam', 'ESE'], ['Đông Nam', 'SE'], ['Nam Đông Nam', 'SSE'],
  ['Nam', 'S'], ['Nam Tây Nam', 'SSW'], ['Tây Nam', 'SW'], ['Tây Tây Nam', 'WSW'],
  ['Tây', 'W'], ['Tây Tây Bắc', 'WNW'], ['Tây Bắc', 'NW'], ['Bắc Tây Bắc', 'NNW'],
]
export const dirOf = (deg) => (deg == null ? null : DIRS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16])

const VN = (iso) => {
  // Luôn hiển thị giờ Việt Nam, kể cả khi máy người xem đặt múi giờ khác.
  const d = new Date(iso)
  if (!iso || isNaN(d)) return null
  const x = new Date(d.getTime() + 7 * 3600e3)
  const p = (n) => String(n).padStart(2, '0')
  return { h: p(x.getUTCHours()), m: p(x.getUTCMinutes()), d: p(x.getUTCDate()), t: p(x.getUTCMonth() + 1), n: x.getUTCFullYear() }
}
export const fmtTime = (iso) => {
  const v = VN(iso)
  return v ? `${v.h}h${v.m} ngày ${v.d}/${v.t}/${v.n}` : '—'
}
export const fmtShort = (iso) => {
  const v = VN(iso)
  return v ? `${v.h}h${v.m === '00' ? '' : v.m} ${v.d}/${v.t}` : ''
}
export const vn = (x, k = 1) => (x == null ? '—' : x.toFixed(k).replace('.', ','))
export const ngayVN = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
export const thu = (d) => ['CN', 'Th 2', 'Th 3', 'Th 4', 'Th 5', 'Th 6', 'Th 7'][new Date(d + 'T00:00:00Z').getUTCDay()]
export const congNgay = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10)
export const homNay = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
