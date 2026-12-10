import React from 'react'
import { fmtTime } from '../api.js'

export default function WarningBanner({ items, onOpen }) {
  if (!items.length) return null
  return (
    <div className="warn">
      {items.map((b) => (
        <button key={b.id} className="warn-item" onClick={() => onOpen(b.id)}>
          <span className="warn-tag">CẢNH BÁO</span>
          <span className="warn-text">
            <b>{b.hien_tuong || b.tieu_de}</b>
            {b.tom_tat ? ` – ${b.tom_tat}` : ''}
          </span>
          <span className="warn-time">Hiệu lực đến {fmtTime(b.hieu_luc_den)}</span>
        </button>
      ))}
    </div>
  )
}
