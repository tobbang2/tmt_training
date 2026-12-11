import { useCallback, useEffect, useMemo, useState } from 'react'
import { DateBanner } from './components/DateBanner'
import { ExerciseCard } from './components/ExerciseCard'
import { ExerciseSheet } from './components/ExerciseSheet'
import { InAppNotice } from './components/InstallGuide'
import { InputBar } from './components/InputBar'
import { Menu } from './components/Menu'
import { NotesCard } from './components/NotesCard'
import { RecentChips } from './components/RecentChips'
import { formatDate, withObject } from './lib/format'
import { detect } from './lib/install'
import { useKeyboardInset } from './lib/useKeyboardInset'
import { addDays, EXERCISES, toISO } from './parser'
import {
  addMemo, addSet, answerWeight, clearChecks, confirmMemoDate, deleteEntry, deleteNote, deleteSet, exportJSON,
  getSession, historyOf, importJSON, load, loadLastSession, moveMemo, nextTarget, recentNames, repeatLast, repGoalOf, save,
  setEntryName, setRepGoal, updateSet, updateWeight, type Data,
} from './store'

interface Undo {
  prev: Data
  label: string
  key: number
}

export default function App() {
  useKeyboardInset()
  const [data, setData] = useState<Data>(() => load())
  const [undo, setUndo] = useState<Undo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const today = toISO(new Date())
  const [view, setView] = useState(today)
  const [openId, setOpenId] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const [chip, setChip] = useState<string | null>(null)
  const env = useMemo(() => detect(), [])

  useEffect(() => {
    if (!save(data)) setError('저장 공간이 부족해서 저장하지 못했어요. 백업을 내보내 주세요.')
  }, [data])

  useEffect(() => {
    if (!undo) return
    const t = setTimeout(() => setUndo(null), 8000)
    return () => clearTimeout(t)
  }, [undo])

  const commit = useCallback(
    (next: Data, label?: string) => {
      if (next === data) return
      if (label) setUndo({ prev: data, label, key: Date.now() })
      setData(next)
    },
    [data],
  )

  const session = getSession(data, view)
  const memosHere = data.memos.filter((m) => m.date === view)
  const dateMemos = memosHere.filter((m) => m.dateWord)
  const open = session.entries.find((e) => e.id === openId)

  const chips = useMemo(() => recentNames(data, view), [data, view])
  const chipName = chip && chips.includes(chip) ? chip : null
  const chipLast = chipName ? historyOf(data, chipName, addDays(view, -1))[0] : undefined
  const chipTarget = chipName ? nextTarget(data, chipName, addDays(view, -1)) : null

  const repeat = (name: string) => {
    const r = repeatLast(data, name, view)
    commit(r.data, `${withObject(name)} 지난번처럼 저장했어요`)
    setChip(null)
    setError(null)
  }

  const loadLast = () => {
    const r = loadLastSession(data, view)
    setMenu(false)
    if (!r.count) {
      setError(r.from ? '지난 세션 종목은 이미 모두 적혀 있어요.' : '불러올 지난 세션이 없어요.')
      return
    }
    commit(r.data, `${formatDate(r.from!)} 세션을 불러왔어요`)
    setError(null)
  }

  const names = useMemo(() => {
    const set = new Set(EXERCISES.map((e) => e.name))
    for (const v of Object.values(data.prefs.aliases)) set.add(v)
    return [...set].sort((a, b) => a.localeCompare(b, 'ko'))
  }, [data.prefs.aliases])

  const send = (text: string) => {
    const r = addMemo(data, text, today, new Date(), view)
    const nothing = !r.parsed.exercises.length && !r.parsed.notes.length && !r.parsed.unread.length
    commit(r.data, nothing ? '메모만 저장했어요' : '저장했어요')
    if (r.memo.date !== view) setView(r.memo.date)
    setError(null)
  }

  const doExport = async () => {
    const json = exportJSON(data)
    const name = `운동노트-${today}.json`
    const file = new File([json], name, { type: 'application/json' })
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: name })
        return
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') return
    }
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const doImport = async (file: File) => {
    try {
      const next = importJSON(await file.text())
      commit(next, '불러왔어요')
      setMenu(false)
      setView(today)
    } catch (err) {
      setError(`불러오지 못했어요: ${(err as Error).message}`)
    }
  }

  return (
    <div className="min-h-dvh">
      <header className="safe-top mx-auto flex max-w-lg items-center gap-2 px-4 pb-3">
        <h1 className="num text-[20px] font-bold">{formatDate(view)}</h1>
        {view !== today && (
          <button type="button" onClick={() => setView(today)} className="rounded-full bg-white/5 px-2.5 py-0.5 text-[13px] text-sub">
            오늘로
          </button>
        )}
        <button type="button" onClick={() => setMenu(true)} aria-label="메뉴" className="ml-auto -mr-2 p-2 text-fg">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
            <path d="M4 6h14M4 11h14M4 16h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <main className="mx-auto max-w-lg space-y-3 px-4" style={{ paddingBottom: 'calc(var(--bar-h) + var(--kb) + 20px)' }}>
        {env.inApp && <InAppNotice env={env} />}

        {dateMemos.map((m) => (
          <DateBanner
            key={m.id}
            memo={m}
            onConfirm={() => commit(confirmMemoDate(data, m.id))}
            onMove={(d) => {
              commit(moveMemo(data, m.id, d), `${formatDate(d)}로 옮겼어요`)
              setView(d)
            }}
          />
        ))}

        {session.entries.map((e) => (
          <ExerciseCard
            key={e.id}
            entry={e}
            target={e.name ? nextTarget(data, e.name, view) : null}
            actions={{
              onWeight: (ids, w) => commit(updateWeight(data, view, e.id, ids, w)),
              onSet: (sid, patch) => commit(updateSet(data, view, e.id, sid, patch)),
              onAnswerWeight: (m) => commit(answerWeight(data, view, e.id, m)),
              onName: (n, bw) => commit(setEntryName(data, view, e.id, n, bw)),
              onOpen: () => setOpenId(e.id),
            }}
          />
        ))}

        <NotesCard notes={session.notes} onDelete={(id) => commit(deleteNote(data, view, id), '메모를 지웠어요')} />

        {!session.entries.length && !session.notes.length && (
          <div className="px-1 pt-16 text-center text-[15px] leading-7 text-sub">
            {view === today ? '오늘 한 운동을 적어 보세요.' : '이 날은 기록이 없어요.'}
            <br />
            <span className="num">예: 벤치 70 8 8 7</span>
            {!env.standalone && !env.inApp && (
              <>
                <br />
                <button type="button" onClick={() => setMenu(true)} className="mt-4 text-[14px] text-sub underline underline-offset-4">
                  홈 화면에 추가하는 방법
                </button>
              </>
            )}
          </div>
        )}
      </main>

      <datalist id="exercise-names">
        {names.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>

      <InputBar
        onSend={send}
        chips={<RecentChips names={chips} selected={chipName} last={chipLast} target={chipTarget} onSelect={setChip} onRepeat={repeat} />}
        toast={
          (undo || error) && (
            <div className="mx-auto flex max-w-lg items-center gap-3 px-4 pt-2 text-[14px]" role="status">
              {error ? (
                <>
                  <span className="flex-1 text-error">{error}</span>
                  <button type="button" className="text-sub" onClick={() => setError(null)}>
                    닫기
                  </button>
                </>
              ) : (
                undo && (
                  <>
                    <span className="flex-1 text-sub">{undo.label}</span>
                    <button
                      type="button"
                      className="font-semibold text-accent"
                      onClick={() => {
                        setData(undo.prev)
                        setUndo(null)
                      }}
                    >
                      되돌리기
                    </button>
                  </>
                )
              )}
            </div>
          )
        }
      />

      {open && (
        <ExerciseSheet
          key={open.id}
          entry={open}
          memos={data.memos.filter((m) => m.id === open.memoId || open.sets.some((s) => s.memoId === m.id))}
          onClose={() => setOpenId(null)}
          onSet={(sid, patch) => commit(updateSet(data, view, open.id, sid, patch))}
          onAddSet={() => commit(addSet(data, view, open.id))}
          onDeleteSet={(sid) => commit(deleteSet(data, view, open.id, sid), '세트를 지웠어요')}
          onName={(n, bw) => commit(setEntryName(data, view, open.id, n, bw))}
          onClearChecks={() => commit(clearChecks(data, view, open.id))}
          repGoal={open.name ? repGoalOf(data, open.name) : 10}
          onRepGoal={(n) => open.name && commit(setRepGoal(data, open.name, n))}
          onDelete={() => {
            commit(deleteEntry(data, view, open.id), `${withObject(open.name ?? '종목')} 지웠어요`)
            setOpenId(null)
          }}
        />
      )}

      {menu && (
        <Menu
          data={data}
          view={view}
          env={env}
          onLoadLast={loadLast}
          onClose={() => setMenu(false)}
          onPick={(d) => {
            setView(d)
            setMenu(false)
          }}
          onExport={doExport}
          onImport={doImport}
        />
      )}
    </div>
  )
}
