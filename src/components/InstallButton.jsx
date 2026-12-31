import React, { useEffect, useRef, useState } from 'react'

// Trình duyệt có thể phát sự kiện này trước khi React vẽ xong, nên bắt ngay khi nạp file.
let loiMoi = null
const nghe = new Set()
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); loiMoi = e; nghe.forEach((f) => f()) })

const daCai = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
const ua = navigator.userAgent
const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
const HUONG_DAN = iOS
  ? ['Mở trang này bằng Safari.', 'Bấm nút Chia sẻ (ô vuông có mũi tên lên).', 'Chọn “Thêm vào MH chính”, rồi bấm “Thêm”.']
  : /Android/.test(ua)
    ? ['Mở trang này bằng Chrome.', 'Bấm nút ba chấm ở góc trên bên phải.', 'Chọn “Thêm vào màn hình chính” hoặc “Cài đặt ứng dụng”.']
    : ['Mở trang này bằng Chrome hoặc Edge.', 'Bấm biểu tượng cài đặt ở cuối thanh địa chỉ. Nếu không thấy, mở nút ba chấm và tìm mục cài đặt trang này làm ứng dụng.', 'Bấm “Cài đặt”. Biểu tượng sẽ có ở màn hình hoặc menu Start.']

export default function InstallButton() {
  const [, ve] = useState(0)
  const [an, setAn] = useState(daCai)
  const hop = useRef(null)
  useEffect(() => {
    const f = () => ve((n) => n + 1), xong = () => setAn(true)
    nghe.add(f)
    addEventListener('appinstalled', xong)
    return () => { nghe.delete(f); removeEventListener('appinstalled', xong) }
  }, [])
  if (an) return null
  const bam = async () => {
    if (!loiMoi) return hop.current.showModal()
    const e = loiMoi
    loiMoi = null // mỗi lời mời chỉ dùng được một lần
    e.prompt()
    await e.userChoice
  }
  return (
    <>
      <button type="button" className="cai" onClick={bam}>Thêm ra màn hình</button>
      <dialog ref={hop} className="hop" aria-labelledby="hop-ten">
        <h2 id="hop-ten">Thêm biểu tượng ra màn hình</h2>
        <ol>{HUONG_DAN.map((x) => <li key={x}>{x}</li>)}</ol>
        <p className="mo">Nếu đang mở từ Zalo hoặc Facebook, hãy chọn mở bằng trình duyệt trước.</p>
        <button type="button" className="btn" onClick={() => hop.current.close()}>Đóng</button>
      </dialog>
    </>
  )
}
