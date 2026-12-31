// Ghép các bảng trong bản tin (Bảng 1, 2, 3) thành 10 ngày để hiển thị chung một bảng.
import { congNgay } from './api.js'

export const khoang = (v) => {
  if (!v) return null
  const s = v.trim()
  if (s === '-') return [0, 0]
  const m = s.match(/^[<>≤≥~]?\s*(-?\d+(?:[.,]\d+)?)(?:\s*-\s*(\d+(?:[.,]\d+)?))?$/)
  if (!m) return null
  const a = parseFloat(m[1].replace(',', '.'))
  return [a, m[2] ? parseFloat(m[2].replace(',', '.')) : a]
}

const cao = (ds, k) => {
  const co = ds.filter((x) => khoang(x[k]))
  return co.length ? co.reduce((a, b) => (khoang(b[k])[1] > khoang(a[k])[1] ? b : a)) : null
}
const so = (x) => String(+x.toFixed(1)).replace('.', ',')

// Mưa 24 giờ = đêm + ngày: cộng cận dưới với cận dưới, cận trên với cận trên.
function congMua(ds) {
  const v = ds.map((x) => x.mua).filter(Boolean)
  if (v.length < 2) return v[0] || ''
  if (v.every((x) => x === '-')) return '-'
  if (v.every((x) => x === '-' || x === '0,0')) return '0,0'
  if (v.some((x) => /[<>≤≥~]/.test(x) || !khoang(x))) return v.join(' và ')
  const [a, b] = v.map(khoang).reduce((s, r) => [s[0] + r[0], s[1] + r[1]])
  return a === b ? so(a) : `${so(a)}-${so(b)}`
}

export function muoiNgay(d) {
  const kq = d.hai_van.map((h) => h.ngay)
  const ngay3 = [...new Set([...kq, ...d.ba_ngay.filter((k) => k.ky === 'ngay').map((k) => k.ngay)])].sort()
  const dau = ngay3.map((n) => {
    // Ngày dự báo = đêm hôm trước (19h-07h) + ngày (07h-19h)
    const ky = d.ba_ngay.filter((k) => (k.ky === 'dem' && k.ngay === congNgay(n, -1)) || (k.ky === 'ngay' && k.ngay === n))
    const g = cao(ky, 'gio_max'), gi = cao(ky, 'giat'), t = ky.find((k) => k.ky === 'ngay') || ky[0] || {}
    const huong = [...new Set(ky.map((k) => k.huong_gio).filter(Boolean))]
    const tam = ky.filter((k) => khoang(k.tam_nhin)).sort((a, b) => khoang(a.tam_nhin)[0] - khoang(b.tam_nhin)[0])[0]
    return {
      ...(d.hai_van.find((h) => h.ngay === n) || {}),
      ngay: n, dau: true, mua: congMua(ky), gio_max: g?.gio_max || '', giat: gi?.giat || '',
      huong_gio: huong.length > 1 ? t.huong_gio : huong[0] || '', tam_nhin: tam?.tam_nhin || '',
    }
  })
  return [...dau, ...d.bay_ngay.map((x) => ({ ...x, dau: false }))]
}

export const tachHuong = (v) => {
  const m = (v || '').match(/^(.*?)\s*\(([A-Z]{1,3})\)\s*$/)
  return m ? [m[2], m[1]] : [v || '', '']
}
