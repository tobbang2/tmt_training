import { formatDate } from '../lib/format'
import type { Memo } from '../store'

/** "월욜", "어제", "저번"처럼 날짜를 짐작한 메모: 맞는지 확인하거나 바꾼다 */
export function DateBanner({ memo, onConfirm, onMove }: { memo: Memo; onConfirm: () => void; onMove: (date: string) => void }) {
  return (
    <div className="card flex flex-wrap items-center gap-x-2 gap-y-2 px-4 py-2.5 text-[14px]">
      <span className="min-w-0 flex-1">
        <span className="text-warn">날짜 확인</span> “{memo.dateWord}”{' '}
        {memo.dateUncertain ? '날짜를 몰라서 이 날에 저장했어요' : `→ ${formatDate(memo.date)}`}
      </span>
      <button type="button" onClick={onConfirm} className="rounded-lg bg-white/5 px-2.5 py-1">
        맞아요
      </button>
      <label className="relative rounded-lg bg-white/5 px-2.5 py-1">
        바꾸기
        <input
          type="date"
          aria-label="날짜 바꾸기"
          defaultValue={memo.date}
          onChange={(e) => e.target.value && onMove(e.target.value)}
          className="absolute inset-0 opacity-0"
        />
      </label>
    </div>
  )
}
