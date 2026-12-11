import { useEffect, useRef, useState } from 'react'
import { fmtNum } from '../lib/format'

/**
 * 눌러서 고치는 숫자. 칸을 완전히 비울 수 있고(null), 0을 자동으로 채우지 않는다.
 * display가 있으면 숫자 대신 그 글자를 보여준다 (예: "45~50kg", "맨몸").
 */
export function NumberField({
  value,
  display,
  onChange,
  label,
  className = '',
  alwaysInput = false,
}: {
  value: number | null
  display?: string
  onChange: (v: number | null) => void
  label: string
  className?: string
  alwaysInput?: boolean
}) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(value === null ? '' : fmtNum(value))
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editing) setText(value === null ? '' : fmtNum(value))
  }, [value, editing])
  useEffect(() => {
    if (editing && !alwaysInput) ref.current?.select()
  }, [editing, alwaysInput])

  const commit = () => {
    setEditing(false)
    const t = text.trim().replace(',', '.')
    if (t === '') return value !== null && onChange(null)
    const n = Number(t)
    if (Number.isFinite(n) && n >= 0) {
      if (n !== value) onChange(n)
    } else setText(value === null ? '' : fmtNum(value))
  }

  if (editing || alwaysInput) {
    return (
      <input
        ref={ref}
        aria-label={label}
        autoFocus={!alwaysInput}
        inputMode="decimal"
        enterKeyHint="done"
        className={`num w-14 rounded-md bg-bg border border-line px-1.5 py-0.5 text-center text-fg outline-none focus:border-accent ${className}`}
        value={text}
        placeholder="—"
        onFocus={() => setEditing(true)}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
          if (e.key === 'Escape') {
            setText(value === null ? '' : fmtNum(value))
            setEditing(false)
          }
        }}
      />
    )
  }
  const shown = display ?? (value === null ? '—' : fmtNum(value))
  return (
    <button
      type="button"
      aria-label={`${label} 고치기`}
      className={`num rounded px-0.5 -mx-0.5 active:bg-white/10 ${value === null && !display ? 'text-sub' : ''} ${className}`}
      onClick={() => setEditing(true)}
    >
      {shown}
    </button>
  )
}
