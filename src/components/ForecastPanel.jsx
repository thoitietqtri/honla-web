import React, { useState } from 'react'
import { beaufort, dirOf, fmtTime, ngayVN, thu, vn, congNgay, homNay } from '../api.js'
import { khoang, muoiNgay, tachHuong } from '../bulletin.js'
import { capLe } from '../model.js'

const pc = (x) => `${Math.max(0, Math.min(100, x))}%`

// Ô có thanh khoảng giá trị (bản tin) và vạch cam (mô hình), chung một thang trục đứng từ 0.
function Cot({ r, max, dam, m }) {
  return (
    <div className="cot" aria-hidden="true">
      {r && r[1] > 0 && (
        <i className={dam ? 'thanh dam' : 'thanh'}
          style={{ bottom: pc((r[0] / max) * 100), height: `max(3px, ${pc(((r[1] - r[0]) / max) * 100)})` }} />
      )}
      {m != null && <i className="vach" style={{ bottom: `min(${pc((m / max) * 100)}, calc(100% - 4px))` }} />}
    </div>
  )
}

const O = ({ v, phu, md, children, nhat }) => (
  <td className={nhat ? 'nhat' : ''}>
    <b>{v || (phu || md ? '' : '—')}</b>
    {phu && <span className="phu">{phu}</span>}
    {children}
    {md && <span className="md">{md}</span>}
  </td>
)

const thang = (ds, min) => Math.max(min, ...ds.filter((x) => x != null)) * 1.05

export default function ForecastPanel({ item, data, model, modelErr, dangTai, dataErr, cu }) {
  const [hien, setHien] = useState(true)
  const days = data ? muoiNgay(data)
    : model ? Array.from({ length: 10 }, (_, i) => ({ ngay: congNgay(homNay(), i + 1) })) : []
  const coMH = model && days.some((d) => model[d.ngay])
  const M = (d) => (coMH && (hien || !data) ? model[d.ngay] : null)

  const mMua = thang(days.flatMap((d) => [khoang(d.mua)?.[1], M(d)?.mua]), 10)
  const mGio = thang(days.flatMap((d) => [khoang(d.gio_max)?.[1], M(d)?.gio != null ? capLe(M(d).gio) : null]), 8)
  const mSong = thang(days.flatMap((d) => [khoang(d.song)?.[1], M(d)?.song]), 4)
  const mTrieu = thang(days.map((d) => khoang(d.dinh)?.[1]), 2)
  const cap = (ms) => `Cấp ${beaufort(ms)}`

  const hang = [
    ['Mưa', 'mm/ngày', (d) => <O v={d.mua} md={M(d)?.mua != null && vn(M(d).mua)}><Cot r={khoang(d.mua)} max={mMua} m={M(d)?.mua} /></O>],
    ['Gió mạnh nhất', 'cấp Beaufort', (d) => {
      const g = khoang(d.gio_max)
      return (
        <O v={d.gio_max} phu={data && (d.giat ? `giật ${d.giat}` : '\u00a0')} md={M(d)?.gio != null && cap(M(d).gio)}>
          <Cot r={g} max={mGio} dam={g?.[1] >= 6 || khoang(d.giat)?.[1] >= 7} m={M(d)?.gio != null ? capLe(M(d).gio) : null} />
        </O>
      )
    }],
    ['Hướng gió', 'thịnh hành', (d) => {
      const [a, b] = data ? tachHuong(d.huong_gio) : [dirOf(M(d)?.huong)?.[1], dirOf(M(d)?.huong)?.[0]]
      return <O v={a} phu={b} />
    }],
    data && ['Tầm nhìn xa', 'km', (d) => <O v={d.tam_nhin} />],
    ['Sóng', 'm', (d) => {
      const r = khoang(d.song)
      return (
        <O v={d.song} phu={data ? d.huong_song : dirOf(M(d)?.huongSong)?.[0]} md={M(d)?.song != null && vn(M(d).song)}>
          <Cot r={r} max={mSong} dam={r?.[1] >= 2.5} m={M(d)?.song} />
        </O>
      )
    }],
    data && ['Đỉnh triều', 'm, giờ xuất hiện', (d) => <O v={d.dinh} phu={d.dinh_gio}><Cot r={khoang(d.dinh) && [0, khoang(d.dinh)[1]]} max={mTrieu} /></O>],
    data && ['Chân triều', 'm, giờ xuất hiện', (d) => <O v={d.chan} phu={d.chan_gio} />],
    data && ['Dòng chảy', 'm/s, 3 ngày đầu', (d) => (d.dau ? <O v={d.dong_chay} phu={d.huong_dc} /> : <td />)],
  ].filter(Boolean)

  return (
    <>
      <section className="card">
        <div className="card-h">
          <div>
            <h2>Dự báo 10 ngày</h2>
            <div className="mo">
              {days.length > 0 && `Từ ${ngayVN(days[0].ngay)} đến ${ngayVN(days.at(-1).ngay)}/${days.at(-1).ngay.slice(0, 4)}. `}
              {data && `Bản tin${item.so ? ` số ${item.so}` : ''}, phát lúc ${fmtTime(item.phat_hanh)}`}
            </div>
          </div>
          <div className="chu-giai">
            {data && <span><i className="k-thanh" aria-hidden="true" />Bản tin của Đài</span>}
            {coMH && (data ? (
              <button type="button" className={hien ? 'nut-mh on' : 'nut-mh'} aria-pressed={hien} onClick={() => setHien(!hien)}>
                <i className="k-vach" aria-hidden="true" />{hien ? 'Mô hình Open-Meteo (tham khảo)' : 'Hiện mô hình Open-Meteo'}
              </button>
            ) : <span><i className="k-vach" aria-hidden="true" />Mô hình Open-Meteo (tham khảo)</span>)}
          </div>
        </div>

        {cu && <p className="nhac">{cu}</p>}
        {dataErr && <p className="nhac">{dataErr}</p>}
        {!data && !dangTai && !dataErr && (
          <p className="nhac">
            {item ? 'Bản tin gần nhất chỉ có bản PDF, chưa có bảng số. ' : 'Chưa có bản tin dự báo của Đài. '}
            {days.length > 0 && 'Bảng dưới đây chỉ là kết quả mô hình Open-Meteo, chưa qua nhận định của dự báo viên.'}
          </p>
        )}
        {modelErr && <p className="nhac">Tạm thời chưa lấy được mô hình Open-Meteo.</p>}
        {dangTai && !days.length && <p className="mo">Đang tải số liệu…</p>}

        {days.length > 0 && (
          <div className="cuon" tabIndex={0} role="region" aria-label="Bảng dự báo 10 ngày, cuộn ngang để xem thêm">
            <table className="bang b10">
              <thead>
                <tr>
                  <th scope="col">Yếu tố</th>
                  {days.map((d) => (
                    <th scope="col" key={d.ngay} className={d.dau ? 'dau' : ''}><span>{thu(d.ngay)}</span>{ngayVN(d.ngay)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {hang.map(([ten, dv, f]) => (
                  <tr key={ten}>
                    <th scope="row">{ten}<span>{dv}</span></th>
                    {days.map((d) => React.cloneElement(f(d), { key: d.ngay, ...(f(d).type === 'td' ? {} : { nhat: d.dau }) }))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {days.length > 0 && (
          <p className="ghi-chu">
            Mỗi ngày tính từ 19h hôm trước đến 19h ngày ghi trên bảng.
            {data && ' Ba ngày đầu gộp từ đêm và ngày: mưa cộng dồn, gió lấy giá trị lớn nhất, tầm nhìn xa lấy giá trị thấp nhất.'}
            {coMH && (hien || !data) && <> Mô hình: ECMWF IFS và mô hình sóng qua <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0).</>}
          </p>
        )}
      </section>

      {data?.ba_ngay.length > 0 && <BaNgay ky={data.ba_ngay} />}
    </>
  )
}

function BaNgay({ ky }) {
  const gio = (k) => (k.gio_max ? k.gio_max + (k.giat ? `, giật ${k.giat}` : '') : '')
  const hang = [
    ['Lượng mưa (mm)', (k) => k.mua], ['Hướng gió', (k) => k.huong_gio], ['Gió trung bình (cấp)', (k) => k.gio_tb],
    ['Gió mạnh nhất (cấp)', gio], ['Tầm nhìn xa (km)', (k) => k.tam_nhin],
  ]
  return (
    <section className="card">
      <h2>Thời tiết 3 ngày đầu theo đêm và ngày</h2>
      <div className="cuon" tabIndex={0} role="region" aria-label="Bảng thời tiết 3 ngày đầu, cuộn ngang để xem thêm">
        <table className="bang b3">
          <thead>
            <tr>
              <th scope="col">Yếu tố</th>
              {ky.map((k) => (
                <th scope="col" key={k.ky + k.ngay} className={k.ky}>{k.ky === 'dem' ? 'Đêm' : 'Ngày'}<span>{ngayVN(k.ngay)}</span></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hang.map(([ten, f]) => (
              <tr key={ten}>
                <th scope="row">{ten}</th>
                {ky.map((k) => <td key={k.ky + k.ngay} className={k.ky}>{f(k) || '—'}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ghi-chu">Ngày từ 07h đến 19h, đêm từ 19h đến 07h hôm sau. Dấu (-) là không mưa; 0,0 là có mưa không đáng kể.</p>
    </section>
  )
}
