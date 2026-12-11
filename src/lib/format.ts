import { fromISO, weekdayOf } from '../parser'
import type { Entry, SetRec } from '../store'

export function formatDate(iso: string): string {
  const d = fromISO(iso)
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${weekdayOf(iso)})`
}

export const fmtNum = (n: number) => (Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2))))

export interface Row {
  kind: SetRec['kind']
  weightLabel: string
  weight: number | null
  drop: boolean
  sets: SetRec[]
}

/** 같은 무게·종류가 이어진 세트를 한 줄로: "70 × 8 · 8 · 7" */
export function toRows(e: Entry): Row[] {
  const rows: Row[] = []
  for (const s of e.sets) {
    const drop = s.tags.includes('드롭')
    const weightLabel = s.weightText ?? (s.weight !== null ? fmtNum(s.weight) : e.bodyweight ? '맨몸' : '')
    const last = rows[rows.length - 1]
    if (last && last.kind === s.kind && last.weightLabel === weightLabel && last.drop === drop) last.sets.push(s)
    else rows.push({ kind: s.kind, weightLabel, weight: s.weight, drop, sets: [s] })
  }
  return rows
}


export const KIND_LABEL: Record<SetRec['kind'], string> = { main: '', warmup: '웜업', light: '가벼운' }

/** 받침에 따라 을/를 (예: "데드리프트를", "벤치프레스를", "레그컬을") */
export function withObject(word: string): string {
  const last = word.charCodeAt(word.length - 1)
  if (last < 0xac00 || last > 0xd7a3) return `${word}을(를)`
  return `${word}${(last - 0xac00) % 28 ? '을' : '를'}`
}
