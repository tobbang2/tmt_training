import { useEffect, type ReactNode } from 'react'

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60" onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        className="card w-full max-w-lg rounded-b-none max-h-[calc((100dvh-var(--kb))*0.85)] overflow-y-auto"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 16px)', marginBottom: 'var(--kb)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between bg-card px-5 pt-4 pb-3">
          <h2 className="text-[17px] font-semibold">{title}</h2>
          <button onClick={onClose} className="text-sub px-2 py-1 -mr-2 text-[15px]" aria-label="닫기">
            닫기
          </button>
        </div>
        <div className="px-5 pb-2">{children}</div>
      </div>
    </div>
  )
}
