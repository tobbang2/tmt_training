import type { Cardio, NoteKind, SetKind } from '../parser'

export const SCHEMA_VERSION = 1

export interface SetRec {
  id: string
  weight: number | null
  weightText?: string
  reps: number | null
  repsText?: string
  kind: SetKind
  tags: string[]
  text?: string
  /** 이 세트를 만든 메모 (날짜를 옮길 때 같이 움직인다) */
  memoId?: string
}

export interface Entry {
  id: string
  /** 이 종목을 만든 메모 */
  memoId: string
  /** null이면 종목을 물어봐야 한다 */
  name: string | null
  rawName: string
  known: boolean
  bodyweight: boolean
  sets: SetRec[]
  cardio?: Cardio
  weightNote?: string
  /** "30키로씩"처럼 아직 답을 못 받은 무게 표기 */
  askWeight?: string
  /** 확인 표시 사유. 사용자가 확인하면 비운다 */
  checks: string[]
  /** 마지막으로 메모가 붙은 시각 (직전 종목 찾기용) */
  touchedAt?: string
}

export interface Note {
  id: string
  memoId: string
  kind: NoteKind | 'unread'
  text: string
  part?: string
  near?: string
}

export interface Memo {
  id: string
  /** 원문 그대로 */
  text: string
  createdAt: string
  date: string
  /** "월욜", "어제", "저번" 같은 날짜 표현 (카드에서 확인/변경) */
  dateWord?: string
  /** 날짜를 정하지 못했다 ("저번") */
  dateUncertain?: boolean
  /** [지난번처럼]이나 [지난 세션 불러오기]로 복사해 온 날짜 */
  copiedFrom?: string
}

export interface Session {
  date: string
  entries: Entry[]
  notes: Note[]
}

export type WeightMeaning = '한 손' | '한쪽 원판'

export interface Prefs {
  /** 정규화한 종목명 → 표준 종목명 (사용자가 한 번 연결한 것) */
  aliases: Record<string, string>
  /** 사용자가 맨몸운동으로 지정한 종목 */
  bodyweightNames: string[]
  /** "30키로씩"의 뜻을 종목별로 한 번만 묻고 기억 */
  weightMeaning: Record<string, WeightMeaning>
  /** 체중 (맨몸운동 계산이 필요할 때 처음 한 번 묻는다) */
  bodyweightKg?: number
  /** 종목별 증량 기준 횟수 (없으면 벤치프레스 8, 그 외 10) */
  repGoal?: Record<string, number>
}

export interface Data {
  schemaVersion: number
  sessions: Record<string, Session>
  memos: Memo[]
  prefs: Prefs
}

export const emptyData = (): Data => ({
  schemaVersion: SCHEMA_VERSION,
  sessions: {},
  memos: [],
  prefs: { aliases: {}, bodyweightNames: [], weightMeaning: {} },
})

let counter = 0
export const uid = () => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`
