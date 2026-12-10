// Nơi đặt dữ liệu: repo honla-data phục vụ qua GitHub Pages (không qua Netlify).
// Khi chạy thử local có thể đặt VITE_DATA_BASE trong file .env.local.
export const DATA_BASE = (import.meta.env.VITE_DATA_BASE ||
  'https://thoitietqtri.github.io/honla-data/').replace(/\/?$/, '/')

// Endpoint số liệu trạm Cảng Quảng Trạch 1 (Hòn La). Để trống = ẩn số liệu thực đo,
// chỉ hiện ô thông báo. Xem hàm normalizeStation() trong api.js.
export const STATION_API = import.meta.env.VITE_STATION_API || ''

export const REFRESH_MS = 5 * 60 * 1000
