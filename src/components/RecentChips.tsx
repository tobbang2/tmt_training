import { fromISO } from '../parser'
import type { Past, Target } from '../store'
import { setsLine } from '../store'

const md = (iso: string) => {
  const d = fromISO(iso)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

/** 입력창 위: 최근 종목 칩. 누르면 지난 기록 → 오늘 목표와 [지난번처럼] */
export function RecentChips({
  names,
  selected,
  last,
  target,
  onSelect,
  onRepeat,
}: {
  names: string[]
  selected: string | null
  last?: Past
  target: Target | null
  onSelect: (name: string | null) => void
  onRepeat: (name: string) => void
}) {
  if (!names.length) return null
  return (
    <div className="mx-auto max-w-lg px-4 pt-2.5">
      {selected && last && (
        <div className="card mb-2 px-3.5 py-3" aria-live="polite">
          <div className="flex items-baseline gap-2">
            <span className="text-[15px] font-semibold">{selected}</span>
            <span className="num text-[13px] text-sub">{md(last.date)}</span>
            <button type="button" onClick={() => onSelect(null)} className="ml-auto -mr-1 px-1 text-[13px] text-sub" aria-label="닫기">
              닫기
            </button>
          </div>
          <p className="num mt-1 text-[15px] leading-6">
            <span className="text-sub">지난번</span> {setsLine(last.entry, { working: true }) || setsLine(last.entry)}
            {target && (
              <>
                {' '}
                <span className="text-sub">→ 오늘</span>{' '}
                <span className={target.kind === 'pain' ? 'text-warn' : 'text-accent'}>{target.short}</span>
              </>
            )}
          </p>
          {target?.kind === 'pain' && <p className="mt-0.5 text-[13px] text-warn">지난번 불편함 있었음</p>}
          {target?.repeatPain && <p className="mt-0.5 text-[13px] text-sub">{target.repeatPain}</p>}
          <button
            type="button"
            onClick={() => onRepeat(selected)}
            className="mt-2.5 w-full rounded-xl bg-accent py-2.5 text-[15px] font-semibold text-bg"
          >
            지난번처럼
          </button>
        </div>
      )}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none]" role="list" aria-label="최근 종목">
        {names.map((n) => (
          <button
            key={n}
            type="button"
            role="listitem"
            aria-pressed={n === selected}
            onClick={() => onSelect(n === selected ? null : n)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-[14px] ${
              n === selected ? 'border-accent/60 text-accent' : 'border-line bg-white/5 text-fg'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}
