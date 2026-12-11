import { Fragment, useState } from 'react'
import { KIND_LABEL, fmtNum, toRows } from '../lib/format'
import type { Entry, SetRec, Target, WeightMeaning } from '../store'
import { NumberField } from './NumberField'

export interface CardActions {
  onWeight: (setIds: string[], w: number | null) => void
  onSet: (setId: string, patch: Partial<SetRec>) => void
  onAnswerWeight: (m: WeightMeaning) => void
  onName: (name: string, bodyweight?: boolean) => void
  onOpen: () => void
}

export function ExerciseCard({ entry, actions, target }: { entry: Entry; actions: CardActions; target?: Target | null }) {
  const rows = toRows(entry)
  const c = entry.cardio
  return (
    <article className="card px-4 py-3.5">
      <header className="flex items-start gap-2">
        <button type="button" onClick={actions.onOpen} className="min-w-0 flex-1 text-left">
          <span className="text-[17px] font-semibold">{entry.name ?? (entry.rawName ? `${entry.rawName} 종목?` : '종목?')}</span>
          {entry.weightNote && <span className="ml-1.5 text-[13px] text-sub">{entry.weightNote}</span>}
        </button>
        {entry.checks.length > 0 && (
          <button
            type="button"
            onClick={actions.onOpen}
            className="shrink-0 rounded-full border border-warn/40 px-2 py-0.5 text-[12px] text-warn"
          >
            확인
          </button>
        )}
        <button type="button" onClick={actions.onOpen} aria-label="자세히" className="shrink-0 -mr-1 px-1 text-sub">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
            <circle cx="4" cy="10" r="1.6" />
            <circle cx="10" cy="10" r="1.6" />
            <circle cx="16" cy="10" r="1.6" />
          </svg>
        </button>
      </header>

      {c && (c.km !== undefined || c.minutes !== undefined) && (
        <p className="num mt-1.5 text-[16px]">{[c.km !== undefined && `${fmtNum(c.km)}km`, c.minutes !== undefined && `${c.minutes}분`].filter(Boolean).join(' · ')}</p>
      )}

      {rows.length > 0 && (
        <ul className="mt-1.5 space-y-1">
          {rows.map((row) => (
            <li key={row.sets[0].id} className="num flex items-baseline gap-2 text-[16px] leading-7">
              {(row.kind !== 'main' || row.drop) && (
                <span className="w-11 shrink-0 text-[13px] text-sub">{row.drop ? '드롭' : KIND_LABEL[row.kind]}</span>
              )}
              <span className="flex flex-wrap items-baseline gap-x-1.5">
                {row.weightLabel === '맨몸' ? (
                  <span className="text-sub">맨몸</span>
                ) : (
                  <NumberField
                    label="무게"
                    value={row.weight}
                    display={row.sets[0].weightText}
                    onChange={(w) => actions.onWeight(row.sets.map((s) => s.id), w)}
                  />
                )}
                <span className="text-sub">×</span>
                {row.sets.map((s, i) => (
                  <Fragment key={s.id}>
                    {i > 0 && <span className="text-sub">·</span>}
                    <NumberField
                      label={`${i + 1}세트 횟수`}
                      value={s.reps}
                      display={s.reps === null ? s.repsText : undefined}
                      onChange={(reps) => actions.onSet(s.id, { reps })}
                    />
                    {s.tags.filter((t) => t !== '드롭').length > 0 && (
                      <span className="text-[12px] text-sub">{s.tags.filter((t) => t !== '드롭').join(' ')}</span>
                    )}
                  </Fragment>
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}

      {target && (
        <p className="num mt-2 text-[14px] leading-5">
          <span className="text-sub">다음</span>{' '}
          <span className={target.kind === 'pain' ? 'text-warn' : 'text-fg'}>{target.text}</span>
        </p>
      )}
      {target?.repeatPain && <p className="mt-0.5 text-[13px] text-sub">{target.repeatPain}</p>}

      {entry.askWeight && <AskWeight text={entry.askWeight} onAnswer={actions.onAnswerWeight} />}
      {(entry.name === null || !entry.known) && <AskName entry={entry} onName={actions.onName} />}
    </article>
  )
}

function AskWeight({ text, onAnswer }: { text: string; onAnswer: (m: WeightMeaning) => void }) {
  return (
    <div className="mt-3 rounded-xl border border-line px-3 py-2.5">
      <p className="text-[14px]">
        <span className="text-warn">확인</span> “{text.replace('kg', '키로')}”는 어떤 무게인가요? <span className="text-sub">(이 종목은 한 번만 물어요)</span>
      </p>
      <div className="mt-2 flex gap-2">
        <button type="button" className="rounded-lg bg-white/5 px-3 py-1.5 text-[14px]" onClick={() => onAnswer('한 손')}>
          덤벨 한 손 무게
        </button>
        <button type="button" className="rounded-lg bg-white/5 px-3 py-1.5 text-[14px]" onClick={() => onAnswer('한쪽 원판')}>
          한쪽 원판 무게
        </button>
      </div>
    </div>
  )
}

function AskName({ entry, onName }: { entry: Entry; onName: (n: string, bw?: boolean) => void }) {
  const [text, setText] = useState('')
  const isNew = entry.name !== null
  return (
    <form
      className="mt-3 rounded-xl border border-line px-3 py-2.5"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim()) onName(text.trim())
      }}
    >
      <p className="text-[14px]">
        <span className="text-warn">확인</span>{' '}
        {isNew
          ? '처음 보는 종목이에요. 아는 종목이면 연결해 주세요.'
          : entry.rawName
            ? `“${entry.rawName}”는 어느 종목인가요?`
            : '어느 종목인가요?'}
      </p>
      <div className="mt-2 flex gap-2">
        <input
          list="exercise-names"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={isNew ? '예: 턱걸이' : '종목 이름'}
          className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-2.5 py-1.5 outline-none focus:border-accent"
        />
        <button type="submit" className="rounded-lg bg-white/5 px-3 py-1.5 text-[14px]">
          연결
        </button>
        {isNew && (
          <button type="button" className="rounded-lg bg-white/5 px-3 py-1.5 text-[14px]" onClick={() => onName(entry.name!)}>
            새 종목
          </button>
        )}
      </div>
    </form>
  )
}
