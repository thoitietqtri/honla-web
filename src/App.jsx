import React, { useEffect, useMemo, useState } from 'react'
import { loadIndex, loadBulletinData, loadStation, isActiveWarning, fmtTime } from './api.js'
import { loadModel } from './model.js'
import { REFRESH_MS, STATION_API, USE_MODEL } from './config.js'
import WarningBanner from './components/WarningBanner.jsx'
import BulletinList from './components/BulletinList.jsx'
import BulletinViewer from './components/BulletinViewer.jsx'
import StationPanel, { NowStrip } from './components/StationPanel.jsx'
import ForecastPanel from './components/ForecastPanel.jsx'
import InstallButton from './components/InstallButton.jsx'

const TABS = [['du-bao', 'Dự báo'], ['thuc-do', 'Thực đo'], ['ban-tin', 'Bản tin']]

// Địa chỉ dạng #/du-bao, #/thuc-do, #/ban-tin/<mã> để gửi link thẳng tới một bản tin.
const docHash = () => {
  const [, tab, id] = decodeURIComponent(location.hash).split('/')
  return { tab: TABS.some(([k]) => k === tab) ? tab : 'du-bao', id: id || null }
}
const di = (tab, id) => { location.hash = `/${tab}${id ? '/' + id : ''}`; window.scrollTo(0, 0) }

// Tải lặp lại theo chu kỳ, giữ số liệu cũ khi một lần tải bị lỗi.
function useLoad(fn, ms, bat = true) {
  const [s, setS] = useState({ data: null, err: null, xong: !bat })
  useEffect(() => {
    if (!bat) return
    let song = true
    const chay = () => fn()
      .then((data) => song && setS({ data, err: null, xong: true }))
      .catch((e) => song && setS((c) => ({ data: c.data, err: e.message, xong: true })))
    chay()
    const t = setInterval(chay, ms)
    return () => { song = false; clearInterval(t) }
  }, [])
  return s
}

function useBulletinData(item) {
  const khoa = item?.data ? `${item.data}|${item.phat_hanh}` : ''
  const [s, setS] = useState({ khoa: '', data: null, err: null })
  useEffect(() => {
    if (!khoa) return
    let song = true
    loadBulletinData(item)
      .then((data) => song && setS({ khoa, data, err: null }))
      .catch((e) => song && setS({ khoa, data: null, err: e.message }))
    return () => { song = false }
  }, [khoa])
  const dung = khoa && s.khoa === khoa
  return { data: dung ? s.data : null, err: dung ? s.err : null, tai: Boolean(khoa) && !dung }
}

export default function App() {
  const [r, setR] = useState(docHash)
  useEffect(() => {
    const f = () => setR(docHash())
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])

  const dm = useLoad(loadIndex, REFRESH_MS)
  const tram = useLoad(loadStation, REFRESH_MS, Boolean(STATION_API))
  const mh = useLoad(loadModel, 60 * 60e3, USE_MODEL)

  const ds = dm.data?.bulletins || []
  const conHL = ds.filter((b) => isActiveWarning(b))
  const moiNhat = useMemo(() => ds.find((b) => b.loai === 'dinhky') || null, [dm.data])
  const theoId = ds.find((b) => b.id === r.id)
  const dkXem = (r.tab === 'du-bao' && theoId?.loai === 'dinhky' && theoId) || moiNhat
  const btXem = theoId || conHL[0] || ds[0] || null
  const soLieu = useBulletinData(dkXem)
  const soLieuBT = useBulletinData(r.tab === 'ban-tin' ? btXem : null)

  const xemCu = dkXem && moiNhat && dkXem.id !== moiNhat.id
  const tre = moiNhat && Date.now() - new Date(moiNhat.phat_hanh) > 24.5 * 3600e3
  const cu = xemCu ? `Đang xem bản tin cũ, phát lúc ${fmtTime(dkXem.phat_hanh)}.`
    : tre ? `Bản tin gần nhất phát lúc ${fmtTime(moiNhat.phat_hanh)}, chưa có bản tin mới hơn.` : null

  return (
    <>
      <header className="dau-trang">
        <div className="khung">
          <div className="ten-app">
            <div>Đài Khí tượng Thủy văn tỉnh Quảng Trị</div>
            <h1>Thời tiết, hải văn Nhiệt điện Quảng Trạch</h1>
          </div>
          <InstallButton />
          <nav aria-label="Chức năng">
            {TABS.map(([k, ten]) => (
              <a key={k} href={`#/${k}`} aria-current={r.tab === k ? 'page' : undefined}>{ten}</a>
            ))}
          </nav>
        </div>
      </header>
      <WarningBanner items={conHL} onOpen={(id) => di('ban-tin', id)} />

      <main className="khung">
        {dm.err && <p className="nhac">{dm.err}. Trang sẽ tự thử lại sau ít phút.</p>}
        {r.tab === 'du-bao' && (
          <>
            <NowStrip st={tram.data} />
            <ForecastPanel item={dkXem} data={soLieu.data} dataErr={soLieu.err} dangTai={!dm.xong || soLieu.tai || (!mh.xong && !moiNhat)}
              model={mh.data} modelErr={mh.err && !mh.data}
              cu={cu && <>{cu} {xemCu && <a href="#/du-bao">Về bản tin mới nhất</a>}</>} />
          </>
        )}
        {r.tab === 'thuc-do' && <StationPanel st={tram.data} err={tram.err} tai={!tram.xong} obs={soLieu.data?.thuc_do} item={dkXem} />}
        {r.tab === 'ban-tin' && (
          <div className="hai-cot">
            <BulletinList items={ds} loading={!dm.xong} selectedId={btXem?.id} onSelect={(id) => {
              di('ban-tin', id)
              if (innerWidth < 900) setTimeout(() => document.querySelector('.xem')?.scrollIntoView(), 50)
            }} />
            <BulletinViewer item={btXem} data={soLieuBT.data} loading={!dm.xong || soLieuBT.tai} onForecast={(id) => di('du-bao', id)} />
          </div>
        )}
        <footer>Bản tin là thông tin tham khảo phục vụ quản lý, vận hành, không thay thế quyết định của người có thẩm quyền.</footer>
      </main>
    </>
  )
}
