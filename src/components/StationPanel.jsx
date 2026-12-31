import React from 'react'
import { beaufort, dirOf, fmtTime, fmtShort, sauGio, vn } from '../api.js'
import { STATION_API } from '../config.js'

const PHUT = 60e3
const cham = (st) => Date.now() - st.time > 90 * PHUT

function xuThe(st) {
  const moc = st.time - 60 * PHUT
  const truoc = st.series.findLast((s) => s.level != null && s.time <= moc)
  if (st.last.level == null || !truoc || moc - truoc.time > 60 * PHUT) return ''
  const d = st.last.level - truoc.level
  return Math.abs(d) < 0.02 ? 'ít thay đổi' : d > 0 ? 'đang lên' : 'đang xuống'
}

export function NowStrip({ st }) {
  if (!st) return null
  const l = st.last
  const cap = (v) => [v != null && `Cấp ${beaufort(v)}`, v != null && `${vn(v)} m/s`]
  const o = [
    ['Hướng gió', dirOf(l.windDir)?.[0], dirOf(l.windDir)?.[1]],
    ['Gió trung bình', ...cap(l.windMs)],
    ['Gió giật', ...cap(l.gustMs)],
    ['Sóng', l.hs != null && `${vn(l.hs, 2)} m`, l.hmax != null && `lớn nhất ${vn(l.hmax, 2)} m`],
    ['Mực nước', l.level != null && `${vn(l.level, 2)} m`, xuThe(st)],
    ['Dòng chảy', l.cur != null && `${vn(l.cur, 2)} m/s`, dirOf(l.curDir)?.[1]],
    ['Tầm nhìn xa', l.vis != null && `${vn(l.vis, l.vis < 10 ? 1 : 0)} km`, ''],
  ]
  return (
    <section className="hien-tai" aria-label="Số liệu mới nhất ở trạm Hòn La">
      <div className="ht-ten">
        <strong>{cham(st) ? 'Số liệu gần nhất, trạm Hòn La' : 'Hiện tại, trạm Hòn La'}</strong>
        <span>Thực đo lúc {fmtTime(st.time)}</span>
      </div>
      <div className="ht-luoi">
        {o.map(([ten, v, phu]) => (
          <div key={ten}><span>{ten}</span><b>{v || '—'}</b>{phu && <small>{phu}</small>}</div>
        ))}
      </div>
    </section>
  )
}

function Bang({ cot, hang, nhan }) {
  return (
    <div className="cuon" tabIndex={0} role="region" aria-label={`${nhan}, cuộn ngang để xem thêm`}>
      <table className="bang b6">
        <thead><tr>{cot.map((x) => <th scope="col" key={x}>{x}</th>)}</tr></thead>
        <tbody>
          {hang.map(([ten, ...o], k) => (
            <tr key={k}><th scope="row">{ten}</th>{o.map((v, i) => <td key={i}>{v || '—'}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function StationPanel({ st, err, tai, obs, item }) {
  const cap = (v) => v != null && String(beaufort(v))
  const s = (v, k) => v != null && vn(v, k)
  const ky = st ? sauGio(st) : []
  return (
    <>
      <NowStrip st={st} />
      <section className="card">
        <h2>Diễn biến 24 giờ qua, trạm Hòn La</h2>
        {!STATION_API && <p className="nhac">Chưa kết nối số liệu tự động của trạm Hòn La.</p>}
        {tai && <p className="mo">Đang lấy số liệu trạm, có thể mất tới 10 giây…</p>}
        {err && <p className="nhac">{err}. {st ? 'Đang hiện số liệu của lần lấy trước.' : 'Trang sẽ tự thử lại sau ít phút.'}</p>}
        {st && (
          <div className="bieu-do">
            <Chart ten="Mực nước (m)" series={st.series} ds={[['level', 'Thực đo']]} k={2} />
            <Chart ten="Tốc độ gió (m/s)" series={st.series} ds={[['windMs', 'Trung bình'], ['gustMs', 'Gió giật']]} k={1} tu0 />
            <Chart ten="Độ cao sóng (m)" series={st.series} ds={[['hs', 'Sóng có nghĩa'], ['hmax', 'Lớn nhất']]} k={2} tu0 />
            <Chart ten="Vận tốc dòng chảy (m/s)" series={st.series} ds={[['cur', 'Thực đo']]} k={2} tu0 />
          </div>
        )}
        {st?.daLoc.length > 0 && (
          <p className="ghi-chu">
            Đã ẩn số liệu sóng, mực nước lúc {st.daLoc.map(fmtShort).join(', ')} vì nghi tàu thuyền che máy đo ra đa.
          </p>
        )}
      </section>

      {st && (
        <section className="card">
          <h2>Tổng hợp theo thời đoạn 6 giờ</h2>
          <Bang nhan="Bảng tổng hợp 6 giờ từ trạm"
            cot={['Thời đoạn', 'Hướng gió', 'Gió TB (cấp)', 'Mạnh nhất (cấp)', 'Giật (cấp)', 'Sóng TB (m)', 'Sóng lớn nhất (m)', 'Dòng chảy (m/s)', 'Tầm nhìn thấp nhất (km)']}
            hang={ky.map((r) => [
              <>{r.ten}{(r.dangDo || r.thieu) && <span>{r.dangDo ? 'đang đo' : 'thiếu số liệu'}</span>}</>,
              r.huong, cap(r.tb), cap(r.max), cap(r.giat), s(r.hs, 2), s(r.hmax, 2), s(r.cur, 2), s(r.vis, 1),
            ])} />
          <p className="ghi-chu">Tự tính từ số liệu 10 phút của trạm, chưa qua kiểm tra. Trạm không đo mưa.</p>
        </section>
      )}

      <section className="card">
        <h2>Phụ biểu thực đo trong bản tin</h2>
        {obs?.length ? (
          <>
            <div className="mo">Bản tin{item.so ? ` số ${item.so}` : ''}, phát lúc {fmtTime(item.phat_hanh)}</div>
            <Bang nhan="Phụ biểu thực đo 24 giờ qua"
              cot={['Thời đoạn', 'Mưa (mm)', 'Hướng gió', 'Gió TB (cấp)', 'Mạnh nhất (cấp)', 'Sóng (m)', 'Dòng chảy (m/s)']}
              hang={obs.map((r) => [r.thoi_doan, r.mua, r.huong_gio, r.gio_tb, r.gio_max && r.gio_max + (r.giat ? `, giật ${r.giat}` : ''), r.song, r.dong_chay])} />
          </>
        ) : <p className="mo">{item ? 'Bản tin gần nhất chưa có số liệu ở phụ biểu.' : 'Chưa có bản tin.'}</p>}
      </section>
    </>
  )
}

function buoc(span) {
  const p = 10 ** Math.floor(Math.log10(span / 5 || 1))
  return [1, 2, 5, 10].map((x) => x * p).find((x) => span / x <= 5) || p * 10
}

function Chart({ ten, series, ds, k, tu0 }) {
  const cuoi = +new Date(series.at(-1).time), dau = cuoi - 24 * 3600e3
  const pts = series.filter((s) => +new Date(s.time) >= dau)
  const v = pts.flatMap((p) => ds.map(([f]) => p[f])).filter((x) => x != null)
  if (v.length < 2) return <div><h3>{ten}</h3><p className="mo">Không có số liệu.</p></div>
  let lo = tu0 ? 0 : Math.min(...v), hi = Math.max(...v)
  const b = buoc(hi - lo || 1)
  lo = Math.floor(lo / b) * b; hi = Math.ceil(hi / b) * b || b
  const X = (t) => ((+new Date(t) - dau) / (cuoi - dau)) * 600
  const Y = (y) => 219 - ((y - lo) / (hi - lo)) * 218
  const moc = Array.from({ length: Math.round((hi - lo) / b) + 1 }, (_, i) => lo + i * b)
  const duong = (f) => {
    // Đứt đoạn khi mất số liệu quá 2 giờ, không nối thẳng qua chỗ trống.
    let d = '', truoc = null
    for (const p of pts) {
      if (p[f] == null) continue
      const t = +new Date(p.time)
      d += `${truoc == null || t - truoc > 2 * 3600e3 ? 'M' : 'L'}${X(p.time).toFixed(1)} ${Y(p[f]).toFixed(1)}`
      truoc = t
    }
    return d
  }
  const cu = pts.filter((p) => p[ds[0][0]] != null)
  const g = (f) => Math[f](...cu.map((p) => p[ds[0][0]]))
  return (
    <div>
      <h3>{ten}</h3>
      <div className="ve">
        <div className="truc-y" aria-hidden="true">{moc.map((m) => <span key={m} style={{ bottom: `${((m - lo) / (hi - lo)) * 100}%` }}>{vn(m, b < 1 ? (b < 0.1 ? 2 : 1) : 0)}</span>)}</div>
        <svg viewBox="0 0 600 220" preserveAspectRatio="none" role="img"
          aria-label={`${ten} 24 giờ qua, từ ${vn(g('min'), k)} đến ${vn(g('max'), k)}`}>
          {moc.map((m) => <path key={m} d={`M0 ${Y(m)}H600`} className="luoi" />)}
          {ds.map(([f], i) => <path key={f} d={duong(f)} className={i ? 'd2' : 'd1'} />)}
        </svg>
      </div>
      <div className="truc-x" aria-hidden="true">{[0, 6, 12, 18, 24].map((h) => <span key={h}>{fmtShort(new Date(dau + h * 3600e3).toISOString()).slice(0, h % 24 ? -6 : undefined)}</span>)}</div>
      {ds.length > 1 && <div className="chu-giai kd">{ds.map(([f, t], i) => <span key={f}><i className={i ? 'n2' : 'n1'} aria-hidden="true" />{t}</span>)}</div>}
    </div>
  )
}
