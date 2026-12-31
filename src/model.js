// Dự báo mô hình lấy từ Open-Meteo (ECMWF IFS và mô hình sóng), chỉ để tham khảo.
import { FORECAST_API, MARINE_API, DIEM_NHA_MAY, DIEM_BIEN } from './config.js'

// PAKT mục 5.1b: ngày dự báo tính từ 19h ngày liền trước đến 19h ngày ghi trên bảng.
const ngayDuBao = (t) => {
  const d = t.slice(0, 10)
  if (+t.slice(11, 13) <= 19) return d
  return new Date(Date.parse(d + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10)
}

// Cấp Beaufort dạng số lẻ, để đặt vạch đúng vị trí trên thang cấp gió.
const MOC = [0, 0.3, 1.6, 3.4, 5.5, 8.0, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7]
export const capLe = (ms) => {
  let i = MOC.findIndex((x) => ms < x) - 1
  if (i < 0) i = MOC.length - 1
  const tren = MOC[i + 1] ?? MOC[i] + 4.3
  return i + Math.min(0.99, (ms - MOC[i]) / (tren - MOC[i]))
}

async function lay(base, q) {
  const res = await fetch(`${base}?${new URLSearchParams(q)}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()).hourly
}

function gomNgay(h, bien) {
  const kq = {}
  h.time.forEach((t, i) => {
    const o = (kq[ngayDuBao(t)] ||= Object.fromEntries(bien.map((b) => [b, []])))
    bien.forEach((b) => h[b]?.[i] != null && o[b].push(h[b][i]))
  })
  return kq
}
const du = (a) => a && a.length >= 20 // thiếu giờ thì bỏ, không báo số nửa ngày
const huongTB = (a) => {
  const r = Math.PI / 180
  const x = a.reduce((s, d) => s + Math.sin(d * r), 0), y = a.reduce((s, d) => s + Math.cos(d * r), 0)
  return ((Math.atan2(x, y) / r) + 360) % 360
}

export async function loadModel() {
  const chung = { timezone: 'Asia/Ho_Chi_Minh', past_days: 1, forecast_days: 12 }
  const song = { latitude: DIEM_BIEN.lat, longitude: DIEM_BIEN.lon, ...chung, hourly: 'wave_height,wave_direction' }
  const [tt, bien, bien2] = await Promise.allSettled([
    lay(FORECAST_API, { latitude: DIEM_NHA_MAY.lat, longitude: DIEM_NHA_MAY.lon, ...chung, models: 'ecmwf_ifs',
      wind_speed_unit: 'ms', hourly: 'precipitation,wind_speed_10m,wind_direction_10m' }),
    lay(MARINE_API, song),
    // Mô hình sóng mặc định không đủ 10 ngày: các ngày cuối lấy từ ECMWF WAM.
    lay(MARINE_API, { ...song, models: 'ecmwf_wam025' }),
  ])
  if ([tt, bien, bien2].every((r) => r.status === 'rejected')) throw new Error('Không tải được Open-Meteo')
  const a = tt.status === 'fulfilled' ? gomNgay(tt.value, ['precipitation', 'wind_speed_10m', 'wind_direction_10m']) : {}
  const b = bien.status === 'fulfilled' ? gomNgay(bien.value, ['wave_height', 'wave_direction']) : {}
  const b2 = bien2.status === 'fulfilled' ? gomNgay(bien2.value, ['wave_height', 'wave_direction']) : {}
  const kq = {}
  for (const d of new Set([...Object.keys(a), ...Object.keys(b), ...Object.keys(b2)])) {
    const x = a[d] || {}, y = du(b[d]?.wave_height) ? b[d] : b2[d] || {}
    kq[d] = {
      mua: du(x.precipitation) ? x.precipitation.reduce((s, v) => s + v, 0) : null,
      gio: du(x.wind_speed_10m) ? Math.max(...x.wind_speed_10m) : null,
      huong: du(x.wind_direction_10m) ? huongTB(x.wind_direction_10m) : null,
      song: du(y.wave_height) ? Math.max(...y.wave_height) : null,
      huongSong: du(y.wave_direction) ? huongTB(y.wave_direction) : null,
    }
  }
  return kq
}
