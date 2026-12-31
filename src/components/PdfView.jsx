import React, { useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export default function PdfView({ url }) {
  const box = useRef(null)
  const [state, setState] = useState('loading')
  const [width, setWidth] = useState(0)

  // Theo dõi bề rộng khung để vẽ lại PDF vừa màn hình (điện thoại / máy tính).
  useEffect(() => {
    let t
    const ro = new ResizeObserver(([e]) => {
      clearTimeout(t)
      t = setTimeout(() => setWidth(Math.floor(e.contentRect.width)), 150)
    })
    ro.observe(box.current)
    return () => { ro.disconnect(); clearTimeout(t) }
  }, [])

  useEffect(() => {
    const el = box.current
    if (!el || !url || !width) return
    let cancelled = false, task
    setState('loading')
    el.innerHTML = ''
    ;(async () => {
      try {
        task = pdfjs.getDocument({ url })
        const doc = await task.promise
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        for (let i = 1; i <= doc.numPages && !cancelled; i++) {
          const page = await doc.getPage(i)
          const vp = page.getViewport({ scale: (width / page.getViewport({ scale: 1 }).width) * dpr })
          const canvas = document.createElement('canvas')
          canvas.width = vp.width
          canvas.height = vp.height
          if (cancelled) break
          el.appendChild(canvas)
          await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise
        }
        if (!cancelled) setState('ok')
      } catch (e) {
        if (!cancelled) setState('error')
      }
    })()
    return () => { cancelled = true; task?.destroy() }
  }, [url, width])

  return (
    <>
      {state === 'loading' && <p className="mo">Đang mở bản PDF…</p>}
      {state === 'error' && <p className="nhac">Không hiện được file ở đây. Bấm “Mở file PDF” để xem trực tiếp.</p>}
      <div ref={box} className="pdf" />
    </>
  )
}
