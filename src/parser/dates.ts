import type { DateHint } from './types'

const WEEKDAYS = '일월화수목금토'

export function toISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fromISO(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(iso: string, n: number): string {
  const d = fromISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

export function weekdayOf(iso: string): string {
  return WEEKDAYS[fromISO(iso).getDay()]
}

/** 가장 최근의 그 요일. 오늘이 그 요일이면 오늘. */
export function lastWeekday(today: string, wd: number): string {
  const diff = (fromISO(today).getDay() - wd + 7) % 7
  return addDays(today, -diff)
}

interface DateMatch {
  hint: DateHint
  /** 메모에서 지울 부분 (날짜 말은 운동 이름이 아니므로) */
  remove?: string
}

/**
 * 메모 안의 날짜 표현을 찾는다.
 * "어제", "그제", "월욜/월요일", "지난주 월욜", "12월 7일"은 날짜를 정하고,
 * "저번/지난번"은 날짜를 정하지 않고 카드에 확인 표시만 한다.
 */
export function findDate(text: string, today: string): DateMatch | undefined {
  let m = text.match(/(?:저번|지난)\s*주\s*([일월화수목금토])\s*(?:요일|욜)/)
  if (m) {
    const wd = WEEKDAYS.indexOf(m[1])
    // 이번 주 월요일을 기준으로 한 주 전
    const t = fromISO(today)
    const mondayThisWeek = addDays(today, -((t.getDay() + 6) % 7))
    const target = addDays(mondayThisWeek, -7 + ((wd + 6) % 7))
    return { hint: { word: m[0], date: target }, remove: m[0] }
  }
  m = text.match(/(^|[^가-힣])([일월화수목금토])\s*(?:요일|욜)/)
  if (m) {
    const word = m[0].slice(m[1].length)
    return { hint: { word, date: lastWeekday(today, WEEKDAYS.indexOf(m[2])) }, remove: word }
  }
  m = text.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/)
  if (m) {
    const t = fromISO(today)
    let d = new Date(t.getFullYear(), Number(m[1]) - 1, Number(m[2]))
    if (toISO(d) > today) d = new Date(t.getFullYear() - 1, Number(m[1]) - 1, Number(m[2]))
    return { hint: { word: m[0], date: toISO(d) }, remove: m[0] }
  }
  m = text.match(/그저께|그제/)
  if (m) return { hint: { word: m[0], date: addDays(today, -2) }, remove: m[0] }
  m = text.match(/어저께|어제/)
  if (m) return { hint: { word: m[0], date: addDays(today, -1) }, remove: m[0] }
  m = text.match(/저번|지난번/)
  if (m) return { hint: { word: m[0] } }
  return undefined
}
