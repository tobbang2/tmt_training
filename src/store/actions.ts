import { findExercise, markLightSets, normName, parseMemo, type ParseResult, type ParsedSet } from '../parser'
import { emptyData, uid, type Data, type Entry, type Memo, type Prefs, type Session, type SetRec, type WeightMeaning } from './model'

/** 모든 변경은 새 Data를 돌려준다 (되돌리기는 이전 Data로 바꾸면 끝) */
const clone = (d: Data): Data => structuredClone(d)

export function getSession(d: Data, date: string): Session {
  return d.sessions[date] ?? { date, entries: [], notes: [] }
}

function ensureSession(d: Data, date: string): Session {
  if (!d.sessions[date]) d.sessions[date] = { date, entries: [], notes: [] }
  return d.sessions[date]
}

function dropEmptySession(d: Data, date: string) {
  const s = d.sessions[date]
  if (s && !s.entries.length && !s.notes.length) delete d.sessions[date]
}

/** 종목명 없이 보낸 메모를 이어 붙일 곳: 그 날짜에서 가장 최근에 기록한 종목 */
export function lastEntry(d: Data, date: string): Entry | undefined {
  const s = d.sessions[date]
  if (!s) return undefined
  let best: Entry | undefined
  for (const e of s.entries) if (e.name && (!best || (e.touchedAt ?? '') >= (best.touchedAt ?? ''))) best = e
  return best
}

const toSetRec = (s: ParsedSet, memoId: string): SetRec => ({ id: uid(), memoId, ...s, tags: [...s.tags] })

export interface AddResult {
  data: Data
  memo: Memo
  parsed: ParseResult
}

/**
 * 메모 하나를 저장한다. 확인 팝업 없이 바로 저장하고, 되돌리기는 이전 Data로 한다.
 * @param today 실제 오늘 ("어제", "월욜"의 기준)
 * @param baseDate 날짜 말이 없을 때 저장할 날짜 (보고 있는 날짜, 보통 오늘)
 */
export function addMemo(data: Data, text: string, today: string, now = new Date(), baseDate = today): AddResult {
  const d = clone(data)
  const last = lastEntry(d, baseDate)
  const parsed = parseMemo(text, {
    today,
    aliases: d.prefs.aliases,
    bodyweightNames: d.prefs.bodyweightNames,
    lastExercise: last?.name ? { name: last.name, bodyweight: last.bodyweight } : undefined,
  })
  const date = parsed.dateHint?.date ?? baseDate
  const memo: Memo = {
    id: uid(),
    text,
    createdAt: now.toISOString(),
    date,
    ...(parsed.dateHint ? { dateWord: parsed.dateHint.word } : {}),
    ...(parsed.dateHint && !parsed.dateHint.date ? { dateUncertain: true } : {}),
  }
  d.memos.push(memo)
  const s = ensureSession(d, date)
  const stamp = now.toISOString()

  for (const ex of parsed.exercises) {
    const sets = ex.sets.map((x) => toSetRec(x, memo.id))
    const meaning = ex.name ? d.prefs.weightMeaning[ex.name] : undefined
    // 같은 날 같은 종목이면 한 카드에 이어 붙인다
    const target = ex.name ? s.entries.find((e) => e.name === ex.name) : undefined
    if (target) {
      target.sets.push(...sets)
      markLightSets(target.sets)
      target.checks.push(...ex.checks)
      if (ex.cardio) target.cardio = { ...target.cardio, ...ex.cardio }
      if (ex.weightNote && !target.weightNote) target.weightNote = ex.weightNote
      if (ex.askWeight && !meaning && !target.weightNote) target.askWeight = ex.askWeight
      target.touchedAt = stamp
      continue
    }
    const entry: Entry = {
      id: uid(),
      memoId: memo.id,
      name: ex.name,
      rawName: ex.rawName,
      known: ex.known,
      bodyweight: ex.bodyweight,
      sets,
      checks: [...ex.checks],
      touchedAt: stamp,
      ...(ex.cardio ? { cardio: ex.cardio } : {}),
      ...(ex.weightNote ? { weightNote: ex.weightNote } : {}),
    }
    if (ex.askWeight) {
      if (meaning) entry.weightNote = meaning
      else entry.askWeight = ex.askWeight
    }
    s.entries.push(entry)
  }
  for (const n of parsed.notes) s.notes.push({ id: uid(), memoId: memo.id, ...n })
  for (const u of parsed.unread) s.notes.push({ id: uid(), memoId: memo.id, kind: 'unread', text: u })
  dropEmptySession(d, date)
  return { data: d, memo, parsed }
}

/* ───────────── 카드에서 고치기 ───────────── */

function findEntry(d: Data, date: string, entryId: string): Entry | undefined {
  return d.sessions[date]?.entries.find((e) => e.id === entryId)
}

export function updateSet(data: Data, date: string, entryId: string, setId: string, patch: Partial<SetRec>): Data {
  const d = clone(data)
  const set = findEntry(d, date, entryId)?.sets.find((s) => s.id === setId)
  if (!set) return data
  Object.assign(set, patch)
  // 숫자를 직접 고치면 보존해 둔 글자 표기는 더 이상 맞지 않는다
  if ('weight' in patch) delete set.weightText
  if ('reps' in patch) delete set.repsText
  return d
}

/** 같은 무게 묶음의 무게를 한 번에 고친다 */
export function updateWeight(data: Data, date: string, entryId: string, setIds: string[], weight: number | null): Data {
  const d = clone(data)
  const e = findEntry(d, date, entryId)
  if (!e) return data
  for (const s of e.sets) if (setIds.includes(s.id)) {
    s.weight = weight
    delete s.weightText
  }
  return d
}

export function addSet(data: Data, date: string, entryId: string): Data {
  const d = clone(data)
  const e = findEntry(d, date, entryId)
  if (!e) return data
  const prev = e.sets[e.sets.length - 1]
  e.sets.push({ id: uid(), weight: prev?.weight ?? null, reps: prev?.reps ?? null, kind: prev?.kind === 'warmup' ? 'main' : (prev?.kind ?? 'main'), tags: [] })
  return d
}

export function deleteSet(data: Data, date: string, entryId: string, setId: string): Data {
  const d = clone(data)
  const e = findEntry(d, date, entryId)
  if (!e) return data
  e.sets = e.sets.filter((s) => s.id !== setId)
  return d
}

export function deleteEntry(data: Data, date: string, entryId: string): Data {
  const d = clone(data)
  const s = d.sessions[date]
  if (!s) return data
  s.entries = s.entries.filter((e) => e.id !== entryId)
  dropEmptySession(d, date)
  return d
}

export function deleteNote(data: Data, date: string, noteId: string): Data {
  const d = clone(data)
  const s = d.sessions[date]
  if (!s) return data
  s.notes = s.notes.filter((n) => n.id !== noteId)
  dropEmptySession(d, date)
  return d
}

export function clearChecks(data: Data, date: string, entryId: string): Data {
  const d = clone(data)
  const e = findEntry(d, date, entryId)
  if (!e) return data
  e.checks = []
  return d
}

/** "30키로씩"의 뜻을 답하면 그 종목은 다음부터 묻지 않는다 */
export function answerWeight(data: Data, date: string, entryId: string, meaning: WeightMeaning): Data {
  const d = clone(data)
  const e = findEntry(d, date, entryId)
  if (!e) return data
  e.weightNote = meaning
  delete e.askWeight
  if (e.name) {
    d.prefs.weightMeaning[e.name] = meaning
    // 같은 종목의 다른 날 기록에도 남은 질문이 있으면 같이 답한다
    for (const s of Object.values(d.sessions))
      for (const x of s.entries)
        if (x.name === e.name && x.askWeight) {
          x.weightNote = meaning
          delete x.askWeight
        }
  }
  return d
}

/**
 * 종목 이름 정하기. 모르는 종목을 사전 종목에 연결하거나, 새 종목으로 기억하거나,
 * 종목명 없이 보낸 기록에 이름을 붙인다. 적힌 이름은 다음부터 자동으로 연결된다.
 */
export function setEntryName(data: Data, date: string, entryId: string, name: string, bodyweight?: boolean): Data {
  const d = clone(data)
  const s = d.sessions[date]
  const e = s?.entries.find((x) => x.id === entryId)
  // "풀업"처럼 사전에 있는 이름은 표준 이름(턱걸이)으로 저장한다
  const typed = name.trim()
  const clean = findExercise(typed)?.name ?? typed
  if (!s || !e || !clean) return data
  // 이름 없이 "이두는 …"처럼 부위만 적은 기록은 부위 이름을 종목으로 기억하지 않는다
  const fromKey = e.name === null ? '' : normName(e.rawName)
  if (fromKey) d.prefs.aliases[fromKey] = clean
  d.prefs.aliases[normName(clean)] = clean
  if (bodyweight !== undefined) {
    e.bodyweight = bodyweight
    const set = new Set(d.prefs.bodyweightNames)
    if (bodyweight) set.add(clean)
    else set.delete(clean)
    d.prefs.bodyweightNames = [...set]
  }
  // 같은 날 같은 이름 카드가 이미 있으면 합친다
  const same = s.entries.find((x) => x.id !== e.id && x.name === clean)
  if (same) {
    same.sets.push(...e.sets)
    same.checks.push(...e.checks.filter((c) => !c.includes('종목')))
    s.entries = s.entries.filter((x) => x.id !== e.id)
  } else {
    e.name = clean
    e.known = true
    e.checks = e.checks.filter((c) => !c.includes('어느 종목'))
  }
  // 다른 날의 같은 원래 이름도 연결
  if (fromKey)
    for (const ss of Object.values(d.sessions))
      for (const x of ss.entries)
        if (!x.known && normName(x.rawName) === fromKey) {
          x.name = clean
          x.known = true
        }
  return d
}

/** 메모 하나에서 나온 기록을 다른 날짜로 옮긴다 ("월욜"이 틀렸을 때) */
export function moveMemo(data: Data, memoId: string, newDate: string): Data {
  const d = clone(data)
  const memo = d.memos.find((m) => m.id === memoId)
  if (!memo || memo.date === newDate) return data
  const from = d.sessions[memo.date]
  const to = ensureSession(d, newDate)
  if (from) {
    for (const e of [...from.entries]) {
      const moving = e.sets.filter((s) => s.memoId === memoId)
      const onlyThisMemo = e.memoId === memoId && moving.length === e.sets.length
      if (!moving.length && e.memoId !== memoId) continue
      if (onlyThisMemo) {
        from.entries = from.entries.filter((x) => x !== e)
        const same = e.name ? to.entries.find((x) => x.name === e.name) : undefined
        if (same) same.sets.push(...e.sets)
        else to.entries.push(e)
      } else {
        e.sets = e.sets.filter((s) => s.memoId !== memoId)
        const same = e.name ? to.entries.find((x) => x.name === e.name) : undefined
        if (same) same.sets.push(...moving)
        else to.entries.push({ ...e, id: uid(), memoId, sets: moving, checks: [] })
      }
    }
    const notes = from.notes.filter((n) => n.memoId === memoId)
    from.notes = from.notes.filter((n) => n.memoId !== memoId)
    to.notes.push(...notes)
    dropEmptySession(d, memo.date)
  }
  memo.date = newDate
  delete memo.dateUncertain
  dropEmptySession(d, newDate)
  return d
}

/** 날짜 표시를 확인했다 (날짜는 그대로) */
export function confirmMemoDate(data: Data, memoId: string): Data {
  const d = clone(data)
  const memo = d.memos.find((m) => m.id === memoId)
  if (!memo) return data
  delete memo.dateWord
  delete memo.dateUncertain
  return d
}

export function setPrefs(data: Data, patch: Partial<Prefs>): Data {
  const d = clone(data)
  d.prefs = { ...d.prefs, ...patch }
  return d
}

export { emptyData }
