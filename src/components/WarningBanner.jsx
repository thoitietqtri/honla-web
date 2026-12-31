import React from 'react'
import { fmtTime } from '../api.js'

export default function WarningBanner({ items, onOpen }) {
  if (!items.length) return null
  return (
    <div className="canh-bao" role="region" aria-label="Cảnh báo còn hiệu lực">
      {items.map((b) => (
        <div key={b.id} className="cb-o">
          <strong>Cảnh báo {(b.hien_tuong || b.tieu_de).toLowerCase()}</strong>
          <span className="cb-chu">{b.tom_tat}</span>
          <span className="cb-gio">Hiệu lực đến {fmtTime(b.hieu_luc_den)}</span>
          <button type="button" onClick={() => onOpen(b.id)}>Xem bản tin</button>
        </div>
      ))}
    </div>
  )
}
