export type SetKind = 'main' | 'warmup' | 'light'

export interface ParsedSet {
  /** kg. 맨몸이거나 숫자가 아니면 null */
  weight: number | null
  /** 숫자로 못 바꾸는 무게 표기를 적힌 그대로 보존 (예: "45~50kg", "빈봉") */
  weightText?: string
  reps: number | null
  /** 숫자로 못 바꾸는 횟수 표기를 그대로 보존 (예: "반복불능(20회 이상)", "1분") */
  repsText?: string
  kind: SetKind
  /** 스트랩, 드롭 같은 태그 */
  tags: string[]
  /** 이 세트를 만든 원래 조각 (예: "10+스트랩5") */
  text?: string
}

export interface Cardio {
  km?: number
  minutes?: number
}

export interface ParsedExercise {
  /** 표준 종목명. 종목명이 없고 붙일 직전 종목도 없으면 null (사용자에게 묻는다) */
  name: string | null
  /** 메모에 적힌 종목명 그대로 */
  rawName: string
  /** 사전이나 사용자가 연결한 종목이면 true */
  known: boolean
  bodyweight: boolean
  sets: ParsedSet[]
  cardio?: Cardio
  /** "한 팔", "한 다리", "원판" 같은 무게 기준 표시 */
  weightNote?: string
  /** "30키로씩"처럼 무게 의미를 한 번 물어야 하는 표기 */
  askWeight?: string
  /** 종목명 없이 보내서 직전 종목에 붙였다 */
  continuation?: boolean
  /** "확인" 표시 사유 */
  checks: string[]
  /** 이 종목을 읽은 원문 조각 */
  text: string
}

export type NoteKind = 'memo' | 'question' | 'discomfort'

export interface ParsedNote {
  kind: NoteKind
  text: string
  /** 통증 메모일 때 관절/부위 */
  part?: string
  /** 바로 앞에 적은 종목 (통증과 종목을 잇는 데 쓴다) */
  near?: string
}

export interface DateHint {
  /** 메모에 적힌 말 그대로 ("월욜", "어제", "저번") */
  word: string
  /** 정할 수 있으면 YYYY-MM-DD */
  date?: string
}

export interface ParseResult {
  raw: string
  dateHint?: DateHint
  exercises: ParsedExercise[]
  notes: ParsedNote[]
  /** 못 읽은 조각. 버리지 않고 카드에 보여준다 */
  unread: string[]
}

export interface ParseContext {
  /** 기준 날짜 (YYYY-MM-DD) */
  today: string
  /** 사용자가 연결한 종목명: 정규화한 이름 → 표준 종목명 */
  aliases?: Record<string, string>
  /** 사용자가 맨몸운동으로 지정한 종목 */
  bodyweightNames?: string[]
  /** 지금 세션의 마지막 종목 (종목명 없이 보낸 메모를 이어 붙일 곳) */
  lastExercise?: { name: string; bodyweight: boolean }
}
