import { addDays, exerciseByName, fromISO } from '../parser'
import { fmtNum } from '../lib/format'
import { uid, type Data, type Entry, type Memo, type Note, type Session, type SetRec } from './model'

/* ───────────── 종목 기록 찾기 ───────────── */

export interface Past {
  date: string
  entry: Entry
  session: Session
}

const sortedDates = (d: Data) => Object.keys(d.sessions).sort().reverse()

/** 이 종목을 한 날들 (최근 순). through가 있으면 그 날짜까지만 */
export function historyOf(d: Data, name: string, through?: string): Past[] {
  const out: Past[] = []
  for (const date of sortedDates(d)) {
    if (through && date > through) continue
    const session = d.sessions[date]
    const entry = session.entries.find((e) => e.name === name && (e.sets.length > 0 || e.cardio))
    if (entry) out.push({ date, entry, session })
  }
  return out
}

/** 최근 종목 칩: 보고 있는 날짜 이전에 한 종목, 최근 순. 그 날 이미 적은 종목은 뺀다 */
export function recentNames(d: Data, view: string, limit = 8): string[] {
  const done = new Set((d.sessions[view]?.entries ?? []).map((e) => e.name))
  const out: string[] = []
  for (const date of sortedDates(d)) {
    if (date >= view) continue
    for (const e of d.sessions[date].entries) {
      if (!e.name || done.has(e.name) || out.includes(e.name)) continue
      if (!e.sets.length && !e.cardio) continue
      out.push(e.name)
      if (out.length >= limit) return out
    }
  }
  return out
}

/* ───────────── 다음 목표 ───────────── */

export const DEFAULT_STEP = 2.5

/** 증량 기준 횟수: 벤치프레스 8, 그 외 10. 사용자가 고친 값이 먼저 */
export function repGoalOf(d: Data, name: string): number {
  return d.prefs.repGoal?.[name] ?? (name === '벤치프레스' ? 8 : 10)
}

const working = (sets: SetRec[]) => sets.filter((s) => s.kind !== 'warmup')

export interface TopSet {
  date: string
  weight: number
  reps: (number | null)[]
}

/**
 * 대표 세트: 최근 3회 기록 중 웜업을 뺀 가장 무거운 무게와,
 * 그 무게를 마지막으로 한 날의 그 무게 세트들.
 */
export function topSet(hist: Past[]): TopSet | null {
  const recent = hist.slice(0, 3)
  let max = -Infinity
  for (const p of recent) for (const s of working(p.entry.sets)) if (s.weight !== null && s.weight > max) max = s.weight
  if (max === -Infinity) return null
  for (const p of recent) {
    const at = working(p.entry.sets).filter((s) => s.weight === max)
    if (at.length) return { date: p.date, weight: max, reps: at.map((s) => s.reps) }
  }
  return null
}

/** 그 날 이 종목이나 관련 관절에 통증 표현이 있었나 */
export function hadDiscomfort(p: Past): Note | undefined {
  const joints = exerciseByName(p.entry.name ?? '')?.joints ?? []
  return p.session.notes.find(
    (n) =>
      n.kind === 'discomfort' &&
      // 관절을 적었으면 그 종목의 관련 관절인지로, 아니면 바로 앞 종목인지로 잇는다. 둘 다 없으면 그 날 전체
      (n.part !== undefined ? joints.includes(n.part) || n.part === p.entry.name : n.near === undefined || n.near === p.entry.name),
  )
}

export type TargetKind = 'up' | 'reps' | 'bodyweight' | 'pain'

export interface Target {
  kind: TargetKind
  /** 카드에 보여줄 한 줄 */
  text: string
  /** 칩 패널의 "→ 오늘 …" 부분 */
  short: string
  /** 통증이 반복될 때 진료를 권하는 한 줄 */
  repeatPain?: string
  weight?: number
  reps?: number[]
}

const repsLine = (reps: (number | null)[]) => reps.map((r) => (r === null ? '?' : String(r))).join('·')

/**
 * 다음 목표. through 날짜까지의 기록으로 계산한다.
 * 칩 패널은 어제까지(오늘 할 목표), 카드는 그 날까지(다음 번 목표).
 */
export function nextTarget(d: Data, name: string, through?: string): Target | null {
  const hist = historyOf(d, name, through)
  if (!hist.length) return null
  const last = hist[0]

  const painDays = hist.slice(0, 3).filter((p) => hadDiscomfort(p)).length
  const repeatPain = painDays >= 2 ? '불편함이 반복되고 있어요. 진료를 받아 보는 것을 권해요.' : undefined
  if (hadDiscomfort(last))
    return { kind: 'pain', text: '지난번 불편함 있었음, 같거나 가볍게', short: '같거나 가볍게', ...(repeatPain ? { repeatPain } : {}) }

  const lastWorking = working(last.entry.sets)
  const bw = last.entry.bodyweight && lastWorking.every((s) => s.weight === null)
  if (bw) {
    const first = lastWorking.find((s) => s.reps !== null)
    if (!first || first.reps === null) return null
    const r = first.reps + 1
    return { kind: 'bodyweight', text: `첫 세트 ${r}회`, short: `첫 세트 ${r}회`, reps: [r] }
  }

  const top = topSet(hist)
  if (!top) return null
  const goal = repGoalOf(d, name)
  const w = fmtNum(top.weight)
  if (top.reps.length && top.reps.every((r) => r !== null && r >= goal)) {
    const up = top.weight + DEFAULT_STEP
    return { kind: 'up', text: `${fmtNum(up)}kg로 올리기`, short: `${fmtNum(up)}kg`, weight: up }
  }
  // 같은 무게에서 총 횟수 1회 더: 가장 적게 한 세트(뒤쪽 우선)에 1회를 더한다
  const reps = top.reps.map((r) => r ?? 0)
  let idx = 0
  for (let i = 0; i < reps.length; i++) if (reps[i] <= reps[idx]) idx = i
  reps[idx] += 1
  const total = reps.reduce((a, b) => a + b, 0)
  return {
    kind: 'reps',
    text: `${w}kg 총 ${total}회 (${repsLine(reps)})`,
    short: `${w} × ${repsLine(reps)}`,
    weight: top.weight,
    reps,
  }
}

/* ───────────── 요약 글 ───────────── */

/** "웜업 20×10 / 70×8·8·7" */
export function setsLine(e: Entry, opts: { working?: boolean } = {}): string {
  const parts: string[] = []
  let cur: { label: string; w: string; reps: string[] } | null = null
  for (const s of opts.working ? working(e.sets) : e.sets) {
    const label = s.kind === 'warmup' ? '웜업 ' : s.kind === 'light' ? '가벼운 ' : s.tags.includes('드롭') ? '드롭 ' : ''
    const w = s.weightText ?? (s.weight !== null ? fmtNum(s.weight) : e.bodyweight ? '맨몸' : '?')
    const r = (s.reps !== null ? String(s.reps) : (s.repsText ?? '?')) + (s.tags.filter((t) => t !== '드롭').length ? `(${s.tags.filter((t) => t !== '드롭').join(' ')})` : '')
    if (cur && cur.label === label && cur.w === w) cur.reps.push(r)
    else {
      cur = { label, w, reps: [r] }
      parts.push('')
    }
    parts[parts.length - 1] = `${cur.label}${cur.w} × ${cur.reps.join('·')}`
  }
  if (e.cardio) {
    const c = [e.cardio.km !== undefined && `${fmtNum(e.cardio.km)}km`, e.cardio.minutes !== undefined && `${e.cardio.minutes}분`].filter(Boolean).join(' ')
    if (c) parts.unshift(c)
  }
  return parts.join(' / ')
}

const shortDate = (iso: string) => {
  const t = fromISO(iso)
  return `${t.getMonth() + 1}/${t.getDate()}`
}

/** 메뉴의 [AI에게 물어보기용 복사]: 최근 4회 세션 요약 */
export function aiSummary(d: Data, through: string, count = 4): string {
  const dates = sortedDates(d).filter((x) => x <= through).slice(0, count).reverse()
  if (!dates.length) return ''
  const lines = [`내 최근 운동 기록 ${dates.length}회 (무게 kg × 횟수)`]
  if (d.prefs.bodyweightKg) lines.push(`체중 ${fmtNum(d.prefs.bodyweightKg)}kg`)
  for (const date of dates) {
    const s = d.sessions[date]
    lines.push('', `[${date}]`)
    for (const e of s.entries) {
      const name = e.name ?? e.rawName ?? '종목?'
      const note = e.weightNote ? ` (${e.weightNote})` : ''
      lines.push(`- ${name}${note}: ${setsLine(e) || '기록 없음'}`)
    }
    for (const n of s.notes) {
      const label = n.kind === 'discomfort' ? '불편' : n.kind === 'question' ? '질문' : n.kind === 'unread' ? '메모' : '메모'
      lines.push(`- ${label}: ${n.text}`)
    }
  }
  return lines.join('\n')
}

/* ───────────── 지난번처럼 / 지난 세션 불러오기 ───────────── */

const copySets = (sets: SetRec[], memoId: string): SetRec[] =>
  sets.map((s) => ({ ...s, id: uid(), memoId, tags: [...s.tags] }))

function copyEntry(e: Entry, memoId: string, stamp: string): Entry {
  return {
    id: uid(),
    memoId,
    name: e.name,
    rawName: e.rawName,
    known: e.known,
    bodyweight: e.bodyweight,
    sets: copySets(e.sets, memoId),
    checks: [],
    touchedAt: stamp,
    ...(e.cardio ? { cardio: { ...e.cardio } } : {}),
    ...(e.weightNote ? { weightNote: e.weightNote } : {}),
  }
}

/** [지난번처럼]: 지난번 이 종목의 세트를 그대로 date에 기록한다 */
export function repeatLast(data: Data, name: string, date: string, now = new Date()): { data: Data; from?: string } {
  const last = historyOf(data, name, addDays(date, -1))[0]
  if (!last) return { data }
  const d = structuredClone(data)
  const memo: Memo = { id: uid(), text: `지난번처럼: ${name} ${setsLine(last.entry)}`, createdAt: now.toISOString(), date, copiedFrom: last.date }
  d.memos.push(memo)
  const s = (d.sessions[date] ??= { date, entries: [], notes: [] })
  const entry = copyEntry(last.entry, memo.id, now.toISOString())
  const same = s.entries.find((e) => e.name === name)
  if (same) {
    same.sets.push(...entry.sets)
    same.touchedAt = entry.touchedAt
  } else s.entries.push(entry)
  return { data: d, from: last.date }
}

/** [지난 세션 불러오기]: date 이전 가장 최근 세션의 종목을 모두 복사한다 (이미 적은 종목은 건너뜀) */
export function loadLastSession(data: Data, date: string, now = new Date()): { data: Data; from?: string; count: number } {
  const from = sortedDates(data).find((x) => x < date && data.sessions[x].entries.some((e) => e.name && (e.sets.length || e.cardio)))
  if (!from) return { data, count: 0 }
  const d = structuredClone(data)
  const src = d.sessions[from].entries.filter((e) => e.name && (e.sets.length || e.cardio))
  const s = (d.sessions[date] ??= { date, entries: [], notes: [] })
  const todo = src.filter((e) => !s.entries.some((x) => x.name === e.name))
  if (!todo.length) {
    if (!s.entries.length && !s.notes.length) delete d.sessions[date]
    return { data, from, count: 0 }
  }
  const memo: Memo = {
    id: uid(),
    text: `지난 세션 불러오기 (${shortDate(from)})\n${todo.map((e) => `${e.name} ${setsLine(e)}`).join('\n')}`,
    createdAt: now.toISOString(),
    date,
    copiedFrom: from,
  }
  d.memos.push(memo)
  const stamp = now.toISOString()
  for (const e of todo) s.entries.push(copyEntry(e, memo.id, stamp))
  return { data: d, from, count: todo.length }
}

export function setRepGoal(data: Data, name: string, goal: number | null): Data {
  const d = structuredClone(data)
  const next = { ...(d.prefs.repGoal ?? {}) }
  if (goal === null || goal <= 0) delete next[name]
  else next[name] = goal
  d.prefs.repGoal = next
  return d
}
