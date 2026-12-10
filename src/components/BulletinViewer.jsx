import React, { useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { fileUrl, fmtTime, isActiveWarning } from '../api.js'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export default function BulletinViewer({ item, loading }) {
  const box = useRef(null)
  const [state, setState] = useState('idle') // idle | loading | ok | error
  const [width, setWidth] = useState(0)
  const pdfUrl = fileUrl(item?.pdf)

  // Theo dõi bề rộng khung để vẽ lại PDF vừa màn hình (điện thoại / máy tính).
  useEffect(() => {
    const el = box.current
    if (!el) return
    let t
    const ro = new ResizeObserver(([e]) => {
      clearTimeout(t)
      t = setTimeout(() => setWidth(Math.floor(e.contentRect.width)), 150)
    })
    ro.observe(el)
    return () => { ro.disconnect(); clearTimeout(t) }
  }, [])

  useEffect(() => {
    const el = box.current
    if (!el || !pdfUrl || !width) return
    let cancelled = false
    let doc
    setState('loading')
    el.innerHTML = ''
    ;(async () => {
      try {
        doc = await pdfjs.getDocument({ url: pdfUrl }).promise
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        for (let i = 1; i <= doc.numPages && !cancelled; i++) {
          const page = await doc.getPage(i)
          const base = page.getViewport({ scale: 1 })
          const vp = page.getViewport({ scale: (width / base.width) * dpr })
          const canvas = document.createElement('canvas')
          canvas.width = vp.width
          canvas.height = vp.height
          canvas.style.width = '100%'
          canvas.className = 'pdf-page'
          if (cancelled) break
          el.appendChild(canvas)
          await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise
        }
        if (!cancelled) setState('ok')
      } catch (e) {
        if (!cancelled) setState('error')
      }
    })()
    return () => { cancelled = true; doc?.destroy() }
  }, [pdfUrl, width])

  const warn = item?.loai === 'canhbao'
  // Luôn giữ cùng một khung pdf-box để ResizeObserver không bị mất phần tử theo dõi.
  return (
    <div className="card viewer">
      {!item && (
        <div className="muted pad">{loading ? 'Đang tải…' : 'Chưa có bản tin nào được đăng.'}</div>
      )}
      {item && (
      <div className={`vh ${warn ? 'vh-warn' : ''}`}>
        <div>
          <div className="vh-kind">
            {warn ? 'BẢN TIN CẢNH BÁO' : 'BẢN TIN DỰ BÁO ĐỊNH KỲ'}
            {isActiveWarning(item) && <span className="live-tag">ĐANG HIỆU LỰC</span>}
          </div>
          <h2>{item.tieu_de}</h2>
          <div className="vh-meta">
            Phát hành {fmtTime(item.phat_hanh)}
            {item.so ? ` · Số ${item.so}` : ''}
            {warn && item.hieu_luc_den ? ` · Hiệu lực đến ${fmtTime(item.hieu_luc_den)}` : ''}
          </div>
          {item.tom_tat && <p className="vh-sum">{item.tom_tat}</p>}
        </div>
        <div className="vh-btns">
          <a className="btn" href={pdfUrl} target="_blank" rel="noopener">Mở PDF</a>
          {item.docx && (
            <a className="btn ghost" href={fileUrl(item.docx)} download>Tải Word</a>
          )}
        </div>
      </div>
      )}
      {item && state === 'loading' && <div className="muted pad">Đang hiển thị bản tin…</div>}
      {item && state === 'error' && (
        <div className="msg err">Không hiển thị được file. Bấm “Mở PDF” để xem trực tiếp.</div>
      )}
      <div ref={box} className="pdf-box" />
    </div>
  )
}
