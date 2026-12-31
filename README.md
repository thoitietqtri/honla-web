# honla-web – Thời tiết, hải văn Nhiệt điện Quảng Trạch

Giao diện React + Vite. **Chỉ chứa giao diện**: bản tin và số liệu được đọc khi chạy từ repo
`honla-data` (GitHub Pages), nên đăng bản tin hằng ngày không kích hoạt deploy Netlify.

| Tab | Nội dung | Nguồn |
|---|---|---|
| Dự báo | Bảng, biểu đồ 10 ngày; thời tiết 3 ngày đầu theo đêm, ngày | Bản tin của Đài; Open-Meteo (tham khảo) |
| Thực đo | Mực nước, gió 24 giờ; tổng hợp 6 giờ | Trạm Hòn La; phụ biểu bản tin |
| Bản tin | Lời văn, PDF, kho bản tin định kỳ và nguy hiểm | `honla-data` |

## Cấu hình (biến môi trường Netlify, hoặc `.env.local` khi chạy thử)
| Biến | Ý nghĩa | Mặc định |
|---|---|---|
| `VITE_DATA_BASE` | Địa chỉ gốc của repo dữ liệu | `https://thoitietqtri.github.io/honla-data/` |
| `VITE_OPEN_METEO` | Đặt `0` để tắt phần mô hình Open-Meteo | bật |
| `VITE_STATION_API` | Function số liệu trạm Hòn La (`0` = tắt) | function `kttvtudong` của app dự báo xã, phường |

Tọa độ điểm lấy mô hình: `DIEM_NHA_MAY`, `DIEM_BIEN` trong `src/config.js`.

Tài khoản kttvtudong.com chỉ nằm ở biến môi trường của app dự báo xã, phường. Nếu app đó dừng hoặc đổi
địa chỉ thì sửa `VITE_STATION_API`.

## Chạy thử / build
```
npm install
npm run dev
npm run build
```
