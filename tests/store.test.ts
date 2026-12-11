import { describe, expect, it } from 'vitest'
import {
  addMemo, answerWeight, deleteEntry, emptyData, exportJSON, getSession, importJSON, load, moveMemo,
  save, setEntryName, updateSet, SCHEMA_VERSION, STORAGE_KEY,
} from '../src/store'

const today = '2026-12-10'

class MemStorage implements Storage {
  private m = new Map<string, string>()
  get length() { return this.m.size }
  clear() { this.m.clear() }
  getItem(k: string) { return this.m.get(k) ?? null }
  key(i: number) { return [...this.m.keys()][i] ?? null }
  removeItem(k: string) { this.m.delete(k) }
  setItem(k: string, v: string) { this.m.set(k, v) }
}

describe('기록 저장', () => {
  it('보내면 바로 오늘 기록에 들어가고 원문을 보존한다', () => {
    const { data } = addMemo(emptyData(), '벤치 70 8 8 7', today)
    const s = getSession(data, today)
    expect(s.entries[0].name).toBe('벤치프레스')
    expect(s.entries[0].sets.map((x) => x.reps)).toEqual([8, 8, 7])
    expect(data.memos[0].text).toBe('벤치 70 8 8 7')
  })

  it('종목명 없는 메모는 직전 종목에 붙고 확인 표시', () => {
    let d = addMemo(emptyData(), '랫풀 50kg 12 12', today).data
    d = addMemo(d, '12회 2세트 더', today).data
    const e = getSession(d, today).entries
    expect(e).toHaveLength(1)
    expect(e[0].sets).toHaveLength(4)
    expect(e[0].checks.some((c) => c.includes('직전 종목'))).toBe(true)
  })

  it('운동 중 조금씩 보내도 같은 종목은 한 카드로 모이고, 가벼운 첫 세트를 표시', () => {
    let d = addMemo(emptyData(), '벤치 50kg 15', today).data
    d = addMemo(d, '벤치 70kg 8 8 8', today).data
    const e = getSession(d, today).entries
    expect(e).toHaveLength(1)
    expect(e[0].sets.map((s) => s.kind)).toEqual(['light', 'main', 'main', 'main'])
  })

  it('되돌리기는 이전 데이터를 그대로 쓰면 된다 (원본은 바뀌지 않음)', () => {
    const before = addMemo(emptyData(), '벤치 70 8 8 7', today).data
    const snapshot = JSON.stringify(before)
    addMemo(before, '스쿼트 100 5 5 5', today)
    deleteEntry(before, today, before.sessions[today].entries[0].id)
    expect(JSON.stringify(before)).toBe(snapshot)
  })

  it('숫자 칸은 완전히 비울 수 있고 0을 채우지 않는다', () => {
    const d = addMemo(emptyData(), '벤치 70 8 8 7', today).data
    const e = d.sessions[today].entries[0]
    const d2 = updateSet(d, today, e.id, e.sets[0].id, { reps: null })
    expect(d2.sessions[today].entries[0].sets[0].reps).toBeNull()
  })

  it('"월욜" 메모는 그 날짜에 저장되고, 다른 날로 옮길 수 있다', () => {
    const r = addMemo(emptyData(), '월욜 상체 벤치 70 8 8 7', today)
    expect(r.memo.date).toBe('2026-12-07')
    expect(r.memo.dateWord).toBe('월욜')
    const moved = moveMemo(r.data, r.memo.id, '2026-11-30')
    expect(moved.sessions['2026-12-07']).toBeUndefined()
    expect(moved.sessions['2026-11-30'].entries[0].name).toBe('벤치프레스')
  })

  it('무게 뜻(30키로씩)은 종목별로 한 번만 묻는다', () => {
    let d = addMemo(emptyData(), '인클라인 30키로씩 꽂고 14-14-11-8', today).data
    const e = d.sessions[today].entries[0]
    expect(e.askWeight).toBeTruthy()
    d = answerWeight(d, today, e.id, '한 손')
    d = addMemo(d, '인클라인 32키로씩 12 10', '2026-12-12').data
    const e2 = d.sessions['2026-12-12'].entries[0]
    expect(e2.askWeight).toBeUndefined()
    expect(e2.weightNote).toBe('한 손')
  })

  it('모르는 종목을 한 번 연결하면 다음부터 알아본다', () => {
    let d = addMemo(emptyData(), '철봉 10 9 8', today).data
    const e = d.sessions[today].entries[0]
    expect(e.known).toBe(false)
    d = setEntryName(d, today, e.id, '풀업')
    d = addMemo(d, '철봉 11 10 9', '2026-12-12').data
    expect(d.sessions['2026-12-12'].entries[0]).toMatchObject({ name: '턱걸이', known: true, bodyweight: true })
  })

  it('내보내기 → 불러오기가 같은 데이터를 돌려준다', () => {
    const d = addMemo(emptyData(), '벤치 70 8 8 7. 어깨 살짝 불편', today).data
    const back = importJSON(exportJSON(d))
    expect(back).toEqual(d)
    expect(back.schemaVersion).toBe(SCHEMA_VERSION)
  })

  it('형식이 다른 파일은 거절한다', () => {
    expect(() => importJSON('hello')).toThrow()
    expect(() => importJSON('{"foo":1}')).toThrow()
    expect(() => importJSON(JSON.stringify({ ...emptyData(), schemaVersion: 99 }))).toThrow(/새 버전/)
  })

  it('localStorage에 저장하고 다시 읽는다. 깨진 데이터는 따로 남긴다', () => {
    const st = new MemStorage()
    const d = addMemo(emptyData(), '스쿼트 100 5 5 5', today).data
    save(d, st)
    expect(load(st)).toEqual(d)
    st.setItem(STORAGE_KEY, '{broken')
    expect(load(st).memos).toEqual([])
    expect(st.length).toBe(2)
  })
})
