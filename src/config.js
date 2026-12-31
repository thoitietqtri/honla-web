// Nơi đặt dữ liệu: repo honla-data phục vụ qua GitHub Pages (không qua Netlify).
// Khi chạy thử local có thể đặt VITE_DATA_BASE trong file .env.local.
export const DATA_BASE = (import.meta.env.VITE_DATA_BASE ||
  'https://thoitietqtri.github.io/honla-data/').replace(/\/?$/, '/')

// Số liệu trạm Hòn La (Cảng Quảng Trạch 1): gọi function kttvtudong đang chạy ở app
// dự báo xã, phường (function đó giữ tài khoản kttvtudong.com, web này không cần).
// Đặt VITE_STATION_API=0 để tắt.
const TRAM = import.meta.env.VITE_STATION_API ||
  'https://dubao-thoitiet-phuongxa-quangtri.netlify.app/.netlify/functions/kttvtudong'
export const STATION_API = TRAM === '0' ? '' : TRAM

// Dự báo mô hình Open-Meteo. Đặt VITE_OPEN_METEO=0 để tắt hẳn phần này.
export const USE_MODEL = import.meta.env.VITE_OPEN_METEO !== '0'
export const FORECAST_API = import.meta.env.VITE_FORECAST_API || 'https://api.open-meteo.com/v1/forecast'
export const MARINE_API = import.meta.env.VITE_MARINE_API || 'https://marine-api.open-meteo.com/v1/marine'
export const DIEM_NHA_MAY = { lat: 17.9408, lon: 106.5159 } // thời tiết, tại trạm Hòn La
export const DIEM_BIEN = { lat: 17.95, lon: 106.58 } // sóng, ngoài khơi cảng

export const REFRESH_MS = 5 * 60 * 1000
