import React, { useMemo, useState } from 'react'
import { fmtTime, isActiveWarning } from '../api.js'

const TABS = [
  ['all', 'Tất cả'],
  ['dinhky', 'Định kỳ 16h30'],
  ['canhbao', 'Cảnh báo'],
]

export default function BulletinList({ items, loading, selectedId, onSelect }) {
  const [tab, setTab] = useState('all')
  const months = useMemo(
    () => [...new Set(items.map((b) => (b.phat_hanh || '').slice(0, 7)).filter(Boolean))],
    [items]
  )
  const [month, setMonth] = useState('')
  const m = month || months[0] || ''
  const shown = items.filter(
    (b) => (tab === 'all' || b.loai === tab) && (!m || (b.phat_hanh || '').startsWith(m))
  )

  return (
    <div className="card">
      <div className="card-h">
        <h2>Kho bản tin</h2>
        {months.length > 0 && (
          <select value={m} onChange={(e) => setMonth(e.target.value)} aria-label="Chọn tháng">
            {months.map((x) => (
              <option key={x} value={x}>
                Tháng {x.slice(5)}/{x.slice(0, 4)}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>
      {loading && <div className="muted pad">Đang tải danh mục…</div>}
      {!loading && shown.length === 0 && <div className="muted pad">Chưa có bản tin.</div>}
      <ul className="blist">
        {shown.map((b) => (
          <li key={b.id}>
            <button className={b.id === selectedId ? 'sel' : ''} onClick={() => onSelect(b.id)}>
              <span className={`dot ${b.loai}${isActiveWarning(b) ? ' live' : ''}`} />
              <span className="bl-main">
                <span className="bl-title">{b.loai === 'canhbao' ? b.hien_tuong || b.tieu_de : b.tieu_de}</span>
                <span className="bl-meta">
                  {fmtTime(b.phat_hanh)}
                  {b.so ? ` · Số ${b.so}` : ''}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
