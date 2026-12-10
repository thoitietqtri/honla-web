import { DATA_BASE, STATION_API } from './config.js'

export const fileUrl = (rel) => (rel ? DATA_BASE + rel.replace(/^\//, '') : null)

export async function loadIndex() {
  // GitHub Pages cache ~10 phút; tham số t tránh cache trình duyệt giữ bản cũ lâu hơn.
  const res = await fetch(`${DATA_BASE}bulletins/index.json?t=${Date.now()}`, { cache: 'no-store' })
  if (!res.ok) throw new Error(`Không tải được danh mục bản tin (HTTP ${res.status})`)
  const data = await res.json()
  const list = (data.bulletins || []).slice().sort((a, b) => (a.phat_hanh < b.phat_hanh ? 1 : -1))
  return { updated: data.updated, bulletins: list }
}

export const isActiveWarning = (b, now = new Date()) =>
  b.loai === 'canhbao' && b.hieu_luc_den && new Date(b.hieu_luc_den) > now

/* ---------------- Số liệu trạm ---------------- */
// Chuẩn hóa JSON trả về từ endpoint trạm về dạng:
// { station, time, windDirDeg, windMs, gustMs, waterLevel, waterUnit, series:[{time, waterLevel, windMs}] }
// Sửa hàm này cho khớp với định dạng của function lấy số liệu kttvtudong.
export function normalizeStation(j) {
  if (!j) return null
  const last = j.latest || j.last || j
  return {
    station: j.station || j.name || 'Cảng Quảng Trạch 1 (Hòn La)',
    time: last.time || last.thoi_gian || j.time || null,
    windDirDeg: num(last.windDir ?? last.wind_dir ?? last.huong_gio),
    windMs: num(last.windSpeed ?? last.wind_speed ?? last.toc_do_gio),
    gustMs: num(last.windGust ?? last.wind_gust ?? last.gio_giat),
    waterLevel: num(last.waterLevel ?? last.water_level ?? last.muc_nuoc),
    waterUnit: j.waterUnit || 'cm',
    series: (j.series || []).map((s) => ({
      time: s.time || s.thoi_gian,
      waterLevel: num(s.waterLevel ?? s.water_level ?? s.muc_nuoc),
      windMs: num(s.windSpeed ?? s.wind_speed ?? s.toc_do_gio),
    })),
  }
}
const num = (v) => (v === null || v === undefined || v === '' || isNaN(+v) ? null : +v)

export async function loadStation() {
  if (!STATION_API) return null
  const res = await fetch(STATION_API, { cache: 'no-store' })
  if (!res.ok) throw new Error(`Không tải được số liệu trạm (HTTP ${res.status})`)
  return normalizeStation(await res.json())
}

/* ---------------- Tiện ích hiển thị ---------------- */
const BF = [0.2, 1.5, 3.3, 5.4, 7.9, 10.7, 13.8, 17.1, 20.7, 24.4, 28.4, 32.6, 36.9, 41.4, 46.1, 50.9, 56.0, 61.2]
export const beaufort = (ms) => (ms == null ? null : (BF.findIndex((x) => ms <= x) + 1 || 18) - 1)

const DIRS = [
  ['Bắc', 'N'], ['Bắc đông bắc', 'NNE'], ['Đông bắc', 'NE'], ['Đông đông bắc', 'ENE'],
  ['Đông', 'E'], ['Đông đông nam', 'ESE'], ['Đông nam', 'SE'], ['Nam đông nam', 'SSE'],
  ['Nam', 'S'], ['Nam tây nam', 'SSW'], ['Tây nam', 'SW'], ['Tây tây nam', 'WSW'],
  ['Tây', 'W'], ['Tây tây bắc', 'WNW'], ['Tây bắc', 'NW'], ['Bắc tây bắc', 'NNW'],
]
export const dirName = (deg) => {
  if (deg == null) return null
  const [vi, code] = DIRS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16]
  return `${vi} (${code})`
}

export const fmtTime = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d)) return iso
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getHours())}h${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`
}
