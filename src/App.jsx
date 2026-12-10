import React, { useEffect, useMemo, useState } from 'react'
import { loadIndex, isActiveWarning, fmtTime } from './api.js'
import { REFRESH_MS } from './config.js'
import WarningBanner from './components/WarningBanner.jsx'
import BulletinList from './components/BulletinList.jsx'
import BulletinViewer from './components/BulletinViewer.jsx'
import StationPanel from './components/StationPanel.jsx'

export default function App() {
  const [data, setData] = useState({ updated: null, bulletins: [] })
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState(null)

  useEffect(() => {
    let alive = true
    const run = () =>
      loadIndex()
        .then((d) => alive && (setData(d), setError(null)))
        .catch((e) => alive && setError(e.message))
        .finally(() => alive && setLoading(false))
    run()
    const t = setInterval(run, REFRESH_MS)
    return () => { alive = false; clearInterval(t) }
  }, [])

  const active = useMemo(() => data.bulletins.filter((b) => isActiveWarning(b)), [data])
  const latestDaily = useMemo(() => data.bulletins.find((b) => b.loai === 'dinhky'), [data])
  const selected =
    data.bulletins.find((b) => b.id === selectedId) || active[0] || latestDaily || data.bulletins[0] || null

  return (
    <div className="app">
      <header className="top">
        <div className="org">ĐÀI KHÍ TƯỢNG THỦY VĂN TỈNH QUẢNG TRỊ</div>
        <h1>Dự báo, cảnh báo thời tiết – hải văn khu vực cảng Hòn La</h1>
        <div className="sub">
          Phục vụ vận hành Nhà máy Nhiệt điện Quảng Trạch I · Bản tin định kỳ phát lúc 16h30 hằng ngày
        </div>
      </header>

      <WarningBanner items={active} onOpen={setSelectedId} />

      {error && <div className="msg err">{error}. Trang sẽ tự thử lại sau ít phút.</div>}

      <main className="grid">
        <aside className="side">
          <StationPanel />
          <BulletinList
            items={data.bulletins}
            loading={loading}
            selectedId={selected?.id}
            onSelect={setSelectedId}
          />
        </aside>
        <section className="main">
          <BulletinViewer item={selected} loading={loading} />
        </section>
      </main>

      <footer className="foot">
        Danh mục cập nhật: {fmtTime(data.updated)} · Bản tin là thông tin tham khảo, không thay thế quyết định
        của người có thẩm quyền và quy trình vận hành.
      </footer>
    </div>
  )
}
