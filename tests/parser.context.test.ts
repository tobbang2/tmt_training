import { describe, expect, it } from 'vitest'
import { parseMemo } from '../src/parser'
import { summarize } from './helpers/summarize'

const today = '2026-12-10'

describe('앞뒤 맥락', () => {
  it('종목명 없이 보내면 직전 종목에 붙이고 확인 표시', () => {
    const r = parseMemo('12회 2세트 더', { today, lastExercise: { name: '랫풀다운', bodyweight: false } })
    expect(r.exercises).toHaveLength(1)
    expect(r.exercises[0]).toMatchObject({ name: '랫풀다운', continuation: true })
    expect(r.exercises[0].checks[0]).toContain('직전 종목')
    expect(summarize(r).exercises[0].sets).toEqual(['x12', 'x12'])
  })

  it('직전 종목이 맨몸운동이면 숫자는 모두 횟수', () => {
    const r = parseMemo('8 7 6', { today, lastExercise: { name: '턱걸이', bodyweight: true } })
    expect(summarize(r).exercises[0].sets).toEqual(['맨몸x8', '맨몸x7', '맨몸x6'])
  })

  it('모르는 종목은 한 번 연결하면 기억한다', () => {
    const before = parseMemo('케틀벨스윙 16kg 20 20', { today })
    expect(before.exercises[0].known).toBe(false)
    const after = parseMemo('케틀벨 스윙 16kg 20 20', { today, aliases: { 케틀벨스윙: '케틀벨 스윙' } })
    expect(after.exercises[0]).toMatchObject({ name: '케틀벨 스윙', known: true })
  })

  it('사전 종목으로 연결하면 사전 성질(맨몸)도 따른다', () => {
    const r = parseMemo('철봉 10 9 8', { today, aliases: { 철봉: '턱걸이' } })
    expect(summarize(r).exercises[0]).toMatchObject({ name: '턱걸이', sets: ['맨몸x10', '맨몸x9', '맨몸x8'] })
  })

  it('원문 메모는 항상 그대로 보존', () => {
    const memo = '  벤치 70키로 8회!!  \n 무릎 괜찮음 '
    expect(parseMemo(memo, { today }).raw).toBe(memo)
  })
})
