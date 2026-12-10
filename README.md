# honla-web – web app bản tin thời tiết, hải văn cảng Hòn La

Giao diện React + Vite. **Chỉ chứa giao diện**: bản tin và danh mục bản tin được đọc khi chạy từ repo
`honla-data` (GitHub Pages), nên đăng bản tin hằng ngày không kích hoạt deploy Netlify.
Chỉ deploy lại khi sửa giao diện.

## Cấu hình (biến môi trường Netlify, hoặc `.env.local` khi chạy thử)
| Biến | Ý nghĩa | Mặc định |
|---|---|---|
| `VITE_DATA_BASE` | Địa chỉ gốc của repo dữ liệu | `https://thoitietqtri.github.io/honla-data/` |
| `VITE_STATION_API` | Endpoint JSON số liệu trạm Cảng Quảng Trạch 1 (để trống = ẩn khung số liệu) | rỗng |

Khi nối số liệu trạm, sửa `normalizeStation()` trong `src/api.js` cho khớp JSON thực tế
(function Netlify `/.netlify/functions/...` của app dự báo phường xã đang lấy từ kttvtudong).

## Chạy thử / build
```
npm install
npm run dev
npm run build
```
