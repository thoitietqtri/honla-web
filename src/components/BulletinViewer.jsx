import React, { Suspense, lazy, useState } from 'react'
import { fileUrl, fmtTime, isActiveWarning } from '../api.js'

const PdfView = lazy(() => import('./PdfView.jsx'))

export default function BulletinViewer({ item, data, loading, onForecast }) {
  const [mo, setMo] = useState(null) // id bản tin đang mở bản PDF
  if (!item) return <section className="card xem"><p className="mo">{loading ? 'Đang tải…' : 'Chưa có bản tin nào được đăng.'}</p></section>
  const nh = item.loai === 'canhbao'
  const loiVan = data?.loi_van || []
  const xemPdf = !loiVan.length || mo === item.id
  return (
    <section className="card xem">
      <div className="xem-h">
        <div>
          <div className="mo">
            {item.so ? `Số ${item.so}, phát` : 'Phát'} lúc {fmtTime(item.phat_hanh)}
            {nh && item.hieu_luc_den && `. ${isActiveWarning(item) ? 'Hiệu lực đến' : 'Đã hết hiệu lực lúc'} ${fmtTime(item.hieu_luc_den)}`}
          </div>
          <h2>{item.tieu_de}</h2>
        </div>
        <div className="nut">
          <a className="btn" href={fileUrl(item.pdf)} target="_blank" rel="noopener">Mở file PDF</a>
          {data?.ba_ngay?.length > 0 && <button type="button" className="btn phu-btn" onClick={() => onForecast(item.id)}>Xem bảng số</button>}
        </div>
      </div>
      {item.tom_tat && <p className="tom-tat">{item.tom_tat}</p>}
      {loiVan.length > 0 && (
        <article>
          {loiVan.map((d, i) => (
            <React.Fragment key={i}>
              <h3>{d.h}</h3>
              {d.t.map((p, j) => <p key={j}>{p}</p>)}
            </React.Fragment>
          ))}
        </article>
      )}
      {loiVan.length > 0 && (
        <button type="button" className="btn phu-btn mo-pdf" aria-expanded={xemPdf} onClick={() => setMo(xemPdf ? null : item.id)}>
          {xemPdf ? 'Ẩn bản PDF' : 'Xem bản PDF đầy đủ ngay tại đây'}
        </button>
      )}
      {xemPdf && item.pdf && <Suspense fallback={<p className="mo">Đang mở bản PDF…</p>}><PdfView url={fileUrl(item.pdf)} /></Suspense>}
    </section>
  )
}
