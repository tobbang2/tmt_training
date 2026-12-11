import { useState } from 'react'
import type { Entry, Memo, SetRec } from '../store'
import { NumberField } from './NumberField'
import { Sheet } from './Sheet'

const KINDS: { v: SetRec['kind']; label: string }[] = [
  { v: 'main', label: '본' },
  { v: 'light', label: '가벼운' },
  { v: 'warmup', label: '웜업' },
]

export function ExerciseSheet({
  entry,
  memos,
  onClose,
  onSet,
  onAddSet,
  onDeleteSet,
  onName,
  onClearChecks,
  onDelete,
  repGoal,
  onRepGoal,
}: {
  repGoal: number
  onRepGoal: (n: number | null) => void
  entry: Entry
  memos: Memo[]
  onClose: () => void
  onSet: (setId: string, patch: Partial<SetRec>) => void
  onAddSet: () => void
  onDeleteSet: (setId: string) => void
  onName: (name: string, bodyweight?: boolean) => void
  onClearChecks: () => void
  onDelete: () => void
}) {
  const [name, setName] = useState(entry.name ?? '')
  return (
    <Sheet title={entry.name ?? (entry.rawName ? `${entry.rawName} 종목?` : '종목?')} onClose={onClose}>
      {entry.checks.length > 0 && (
        <section className="mb-4 rounded-xl border border-warn/30 px-3 py-2.5">
          <ul className="space-y-1 text-[14px]">
            {entry.checks.map((c, i) => (
              <li key={i}>
                <span className="text-warn">확인</span> {c}
              </li>
            ))}
          </ul>
          <button type="button" onClick={onClearChecks} className="mt-2 rounded-lg bg-white/5 px-3 py-1.5 text-[14px]">
            확인했어요
          </button>
        </section>
      )}

      <section>
        <div className="grid grid-cols-[2rem_1fr_1fr_auto_2rem] items-center gap-x-2 gap-y-2 text-[15px]">
          <span className="text-[12px] text-sub">#</span>
          <span className="text-[12px] text-sub">무게(kg)</span>
          <span className="text-[12px] text-sub">횟수</span>
          <span className="text-[12px] text-sub">종류</span>
          <span />
          {entry.sets.map((s, i) => (
            <SetRow key={s.id} i={i} s={s} bodyweight={entry.bodyweight} onSet={onSet} onDelete={() => onDeleteSet(s.id)} />
          ))}
        </div>
        <button type="button" onClick={onAddSet} className="mt-3 w-full rounded-xl border border-line py-2 text-[15px] text-sub">
          + 세트 추가
        </button>
      </section>

      <section className="mt-5">
        <label className="text-[13px] text-sub" htmlFor="ex-name">
          종목 이름 (바꾸면 다음부터 이 이름으로 연결)
        </label>
        <form
          className="mt-1.5 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim() && name.trim() !== entry.name) onName(name.trim())
          }}
        >
          <input
            id="ex-name"
            list="exercise-names"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-2.5 py-1.5 outline-none focus:border-accent"
          />
          <button type="submit" className="rounded-lg bg-white/5 px-3 py-1.5 text-[14px]">
            바꾸기
          </button>
        </form>
        {entry.name && !entry.bodyweight && (
          <div className="mt-3 flex items-center gap-2 text-[15px]">
            <span>증량 기준</span>
            <NumberField alwaysInput label="증량 기준 횟수" value={repGoal} onChange={onRepGoal} className="w-16" />
            <span className="text-sub">회 (모든 세트가 넘으면 2.5kg 올리기)</span>
          </div>
        )}
        {entry.name && (
          <label className="mt-3 flex items-center gap-2 text-[15px]">
            <input
              type="checkbox"
              checked={entry.bodyweight}
              onChange={(e) => onName(entry.name!, e.target.checked)}
              className="h-4 w-4 accent-[#4ADE80]"
            />
            맨몸운동
          </label>
        )}
      </section>

      {memos.length > 0 && (
        <section className="mt-5">
          <h3 className="text-[13px] text-sub">원문 메모</h3>
          {memos.map((m) => (
            <p key={m.id} className="mt-1.5 whitespace-pre-wrap rounded-lg bg-bg px-3 py-2 text-[14px] text-sub">
              {m.text}
            </p>
          ))}
        </section>
      )}

      <button type="button" onClick={onDelete} className="mt-6 mb-2 w-full rounded-xl border border-error/30 py-2.5 text-[15px] text-error">
        이 종목 삭제
      </button>
    </Sheet>
  )
}

function SetRow({
  i,
  s,
  bodyweight,
  onSet,
  onDelete,
}: {
  i: number
  s: SetRec
  bodyweight: boolean
  onSet: (setId: string, patch: Partial<SetRec>) => void
  onDelete: () => void
}) {
  const extra = [s.weightText, s.repsText, s.tags.join(' ')].filter(Boolean).join(' · ')
  return (
    <>
      <span className="num text-sub">{i + 1}</span>
      <div>
        <NumberField alwaysInput label={`${i + 1}세트 무게`} value={s.weight} onChange={(weight) => onSet(s.id, { weight })} className="w-full" />
        {bodyweight && s.weight === null && <span className="sr-only">맨몸</span>}
      </div>
      <div>
        <NumberField alwaysInput label={`${i + 1}세트 횟수`} value={s.reps} onChange={(reps) => onSet(s.id, { reps })} className="w-full" />
      </div>
      <div className="flex rounded-lg bg-bg p-0.5">
        {KINDS.map((k) => (
          <button
            key={k.v}
            type="button"
            onClick={() => onSet(s.id, { kind: k.v })}
            className={`rounded-md px-1.5 py-0.5 text-[12px] ${s.kind === k.v ? 'bg-white/10 text-fg' : 'text-sub'}`}
          >
            {k.label}
          </button>
        ))}
      </div>
      <button type="button" aria-label={`${i + 1}세트 삭제`} onClick={onDelete} className="text-sub text-[18px] leading-none">
        ×
      </button>
      {extra && <span className="col-span-5 -mt-1.5 pl-10 text-[12px] text-sub">적은 그대로: {extra}</span>}
    </>
  )
}
