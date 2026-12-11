import { emptyData, SCHEMA_VERSION, type Data } from './model'

export const STORAGE_KEY = 'workout-notes'

/** 예전 schemaVersion 데이터를 지금 형식으로 바꾼다. 새 버전이 생기면 여기에 단계를 추가한다. */
export function migrate(raw: unknown): Data {
  if (!raw || typeof raw !== 'object') throw new Error('운동 노트 데이터가 아닙니다')
  const obj = raw as Partial<Data>
  if (typeof obj.schemaVersion !== 'number') throw new Error('schemaVersion이 없습니다')
  if (obj.schemaVersion > SCHEMA_VERSION)
    throw new Error(`더 새 버전 앱에서 만든 파일입니다 (schemaVersion ${obj.schemaVersion})`)
  if (!obj.sessions || typeof obj.sessions !== 'object' || !Array.isArray(obj.memos))
    throw new Error('기록 형식이 맞지 않습니다')
  const base = emptyData()
  return {
    schemaVersion: SCHEMA_VERSION,
    sessions: obj.sessions,
    memos: obj.memos,
    prefs: { ...base.prefs, ...(obj.prefs ?? {}) },
  }
}

export function load(storage: Storage | undefined = globalThis.localStorage): Data {
  try {
    const text = storage?.getItem(STORAGE_KEY)
    if (!text) return emptyData()
    return migrate(JSON.parse(text))
  } catch (err) {
    console.error('저장된 기록을 읽지 못했습니다', err)
    // 읽지 못한 원본은 덮어쓰지 않도록 따로 남긴다
    try {
      const text = storage?.getItem(STORAGE_KEY)
      if (text) storage?.setItem(`${STORAGE_KEY}-broken-${Date.now()}`, text)
    } catch {
      /* 저장 공간 문제는 무시 */
    }
    return emptyData()
  }
}

export function save(data: Data, storage: Storage | undefined = globalThis.localStorage): boolean {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch (err) {
    console.error('저장 실패', err)
    return false
  }
}

export function exportJSON(data: Data): string {
  return JSON.stringify(data, null, 2)
}

export function importJSON(text: string): Data {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('JSON 파일이 아닙니다')
  }
  return migrate(parsed)
}
