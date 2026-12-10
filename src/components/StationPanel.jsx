import React, { useEffect, useState } from 'react'
import { loadStation, beaufort, dirName, fmtTime } from '../api.js'
import { STATION_API, REFRESH_MS } from '../config.js'

export default function StationPanel() {
  const [st, setSt] = useState(null)
  const [err, setErr] = useState(null)

  useEffect(() => {
    if (!STATION_API) return
    let alive = true
    const run = () =>
      loadStation()
        .then((d) => alive && (setSt(d), setErr(null)))
        .catch((e) => alive && setErr(e.message))
    run()
    const t = setInterval(run, REFRESH_MS)
    return () => { alive = false; clearInterval(t) }
  }, [])

  return (
    <div className="card">
      <div className="card-h">
        <h2>Số liệu thực đo – trạm Cảng Quảng Trạch 1</h2>
      </div>
      {!STATION_API && <div className="muted pad">Chưa kết nối nguồn số liệu trạm.</div>}
      {err && <div className="msg err">{err}</div>}
      {st && (
        <>
          <div className="obs">
            <Obs label="Hướng gió" value={dirName(st.windDirDeg) ?? '—'} />
            <Obs
              label="Gió trung bình"
              value={st.windMs != null ? `Cấp ${beaufort(st.windMs)}` : '—'}
              note={st.windMs != null ? `${st.windMs.toFixed(1)} m/s` : ''}
            />
            <Obs
              label="Gió giật"
              value={st.gustMs != null ? `Cấp ${beaufort(st.gustMs)}` : '—'}
              note={st.gustMs != null ? `${st.gustMs.toFixed(1)} m/s` : ''}
            />
            <Obs label="Mực nước" value={st.waterLevel != null ? `${st.waterLevel} ${st.waterUnit}` : '—'} />
          </div>
          <Spark series={st.series} />
          <div className="muted small pad-x">Quan trắc lúc {fmtTime(st.time)}</div>
        </>
      )}
    </div>
  )
}

const Obs = ({ label, value, note }) => (
  <div className="obs-i">
    <div className="obs-l">{label}</div>
    <div className="obs-v">{value}</div>
    {note && <div className="obs-n">{note}</div>}
  </div>
)

// Biểu đồ nhỏ mực nước 24h (nếu endpoint có chuỗi số liệu).
function Spark({ series }) {
  const pts = (series || []).filter((s) => s.waterLevel != null)
  if (pts.length < 2) return null
  const W = 300, H = 70, P = 4
  const v = pts.map((p) => p.waterLevel)
  const lo = Math.min(...v), hi = Math.max(...v), span = hi - lo || 1
  const d = pts
    .map((p, i) => `${i ? 'L' : 'M'}${(P + (i * (W - 2 * P)) / (pts.length - 1)).toFixed(1)},${(H - P - ((p.waterLevel - lo) * (H - 2 * P)) / span).toFixed(1)}`)
    .join(' ')
  return (
    <div className="spark pad-x">
      <div className="obs-l">Mực nước 24 giờ qua ({lo} – {hi})</div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Diễn biến mực nước 24 giờ qua">
        <path d={d} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}
