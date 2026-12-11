import { useEffect, useRef, useState } from 'react'

export function InputBar({ onSend, toast, chips }: { onSend: (text: string) => void; toast?: React.ReactNode; chips?: React.ReactNode }) {
  const [text, setText] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)
  const barRef = useRef<HTMLDivElement>(null)

  // 글이 길어지면 칸을 키운다 (최대 6줄)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 6 * 24 + 18)}px`
  }, [text])

  // 본문이 입력창 뒤에 가리지 않게 높이를 알린다
  useEffect(() => {
    const el = barRef.current
    if (!el) return
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--bar-h', `${el.offsetHeight}px`))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const send = () => {
    const t = text.trim()
    if (!t) return
    onSend(text)
    setText('')
    ref.current?.focus()
  }

  return (
    <div ref={barRef} className="input-bar z-30 bg-bg/95 backdrop-blur border-t border-line">
      {toast}
      {chips}
      <div className="mx-auto flex max-w-lg items-end gap-2 px-4 pt-2.5">
        <textarea
          ref={ref}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // 데스크톱은 Enter로 보내고, 폰 키보드의 줄바꿈은 그대로 둔다
            const touch = window.matchMedia('(pointer: coarse)').matches
            if (e.key === 'Enter' && !e.shiftKey && !touch && !e.nativeEvent.isComposing) {
              e.preventDefault()
              send()
            }
          }}
          placeholder="벤치 70 8 8 7"
          aria-label="운동 기록 입력"
          // 키보드가 올라와 보이는 높이가 줄면 칸도 줄여서 카드가 보이게 한다
          style={{ maxHeight: 'max(66px, min(162px, calc((100dvh - var(--kb)) * 0.25)))' }}
          className="min-h-[42px] flex-1 resize-none rounded-2xl border border-line bg-card px-3.5 py-2 leading-6 text-fg outline-none placeholder:text-sub focus:border-white/15"
        />
        <button
          type="button"
          onClick={send}
          disabled={!text.trim()}
          aria-label="보내기"
          className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-accent text-bg disabled:bg-card disabled:text-sub"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
            <path d="M10 16V4M10 4l-5 5M10 4l5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}
