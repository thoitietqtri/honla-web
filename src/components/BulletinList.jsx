import React, { useMemo, useState } from 'react'
import { fmtTime, isActiveWarning } from '../api.js'

const LOC = [['all', 'Tất cả'], ['dinhky', 'Định kỳ'], ['canhbao', 'Nguy hiểm']]

export default function BulletinList({ items, loading, selectedId, onSelect }) {
  const [loc, setLoc] = useState('all')
  const [month, setMonth] = useState('')
  const months = useMemo(() => [...new Set(items.map((b) => (b.phat_hanh || '').slice(0, 7)).filter(Boolean))], [items])
  const m = months.includes(month) ? month : months[0] || ''
  const shown = items.filter((b) => (loc === 'all' || b.loai === loc) && (b.phat_hanh || '').startsWith(m))

  return (
    <section className="card ds">
      <div className="card-h">
        <h2>Bản tin</h2>
        {months.length > 0 && (
          <select value={m} onChange={(e) => setMonth(e.target.value)} aria-label="Chọn tháng">
            {months.map((x) => <option key={x} value={x}>Tháng {x.slice(5)}/{x.slice(0, 4)}</option>)}
          </select>
        )}
      </div>
      <div className="loc">
        {LOC.map(([k, ten]) => (
          <button key={k} type="button" aria-pressed={loc === k} onClick={() => setLoc(k)}>{ten}</button>
        ))}
      </div>
      {loading && <p className="mo">Đang tải danh mục…</p>}
      {!loading && !shown.length && <p className="mo">{items.length ? 'Tháng này không có bản tin loại này.' : 'Chưa có bản tin.'}</p>}
      <ul>
        {shown.map((b) => {
          const nh = b.loai === 'canhbao', con = isActiveWarning(b)
          return (
            <li key={b.id}>
              <button type="button" aria-pressed={b.id === selectedId} onClick={() => onSelect(b.id)}>
                <span className={nh ? (con ? 'nhan nh' : 'nhan het') : 'nhan'}>
                  {nh ? (con ? 'Nguy hiểm, còn hiệu lực' : 'Nguy hiểm, đã hết hiệu lực') : 'Định kỳ'}
                </span>
                <span className="luc">{fmtTime(b.phat_hanh)}</span>
                <span className="ten">{b.tieu_de}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
