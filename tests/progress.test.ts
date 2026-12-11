import { describe, expect, it } from 'vitest'
import {
  addMemo, aiSummary, emptyData, getSession, loadLastSession, nextTarget, recentNames, repeatLast, setRepGoal,
  topSet, historyOf, type Data,
} from '../src/store'

/** [날짜, 메모] 순서대로 기록 */
function build(rows: [string, string][]): Data {
  let d = emptyData()
  for (const [date, text] of rows) d = addMemo(d, text, date, new Date(`${date}T10:00:00`)).data
  return d
}

describe('대표 세트', () => {
  it('최근 3회 중 웜업을 뺀 가장 무거운 무게와, 그 무게를 마지막으로 한 날의 횟수', () => {
    const d = build([
      ['2026-12-01', '벤치 70 8 7 6'],
      ['2026-12-03', '벤치 72.5kg 6 5'],
      ['2026-12-05', '벤치 60 10 10 10'], // 하루 가볍게 한 날
    ])
    expect(topSet(historyOf(d, '벤치프레스'))).toEqual({ date: '2026-12-03', weight: 72.5, reps: [6, 5] })
  })

  it('4회 전 기록은 보지 않는다', () => {
    const d = build([
      ['2026-11-20', '벤치 80 5 5'],
      ['2026-12-01', '벤치 70 8 8'],
      ['2026-12-03', '벤치 70 8 7'],
      ['2026-12-05', '벤치 70 7 7'],
    ])
    expect(topSet(historyOf(d, '벤치프레스'))?.weight).toBe(70)
  })

  it('웜업은 대표 세트가 아니다', () => {
    const d = build([['2026-12-05', '스쿼트 웜업 100kg 3회, 80kg 10 10 9']])
    expect(topSet(historyOf(d, '스쿼트'))).toMatchObject({ weight: 80, reps: [10, 10, 9] })
  })
})

describe('다음 목표', () => {
  it('모든 세트가 기준 횟수 이상이면 2.5kg 올리기 (벤치프레스 기준 8회)', () => {
    const d = build([['2026-12-05', '벤치 70 8 8 8']])
    expect(nextTarget(d, '벤치프레스')).toMatchObject({ kind: 'up', weight: 72.5, text: '72.5kg로 올리기' })
  })

  it('아니면 같은 무게에서 총 횟수 1회 더', () => {
    const d = build([['2026-12-05', '벤치 70 8 8 7']])
    expect(nextTarget(d, '벤치프레스')).toMatchObject({ kind: 'reps', weight: 70, reps: [8, 8, 8], text: '70kg 총 24회 (8·8·8)' })
  })

  it('벤치프레스가 아닌 종목은 기준 10회', () => {
    const d = build([['2026-12-05', '스쿼트 100 9 9 9']])
    expect(nextTarget(d, '스쿼트')).toMatchObject({ kind: 'reps', reps: [9, 9, 10] })
    const d2 = build([['2026-12-05', '스쿼트 100 10 10 10']])
    expect(nextTarget(d2, '스쿼트')).toMatchObject({ kind: 'up', weight: 102.5 })
  })

  it('기준 횟수는 사용자가 고칠 수 있다', () => {
    const d = setRepGoal(build([['2026-12-05', '스쿼트 100 8 8 8']]), '스쿼트', 8)
    expect(nextTarget(d, '스쿼트')?.kind).toBe('up')
  })

  it('하루 가볍게 한 날이 목표를 끌어내리지 않는다', () => {
    const d = build([
      ['2026-12-01', '벤치 70 8 8 7'],
      ['2026-12-05', '벤치 60 12 12'],
    ])
    expect(nextTarget(d, '벤치프레스')).toMatchObject({ kind: 'reps', weight: 70, reps: [8, 8, 8] })
  })

  it('맨몸운동은 첫 세트 1회 더', () => {
    const d = build([['2026-12-05', '풀업 12 11 10']])
    expect(nextTarget(d, '턱걸이')).toMatchObject({ kind: 'bodyweight', text: '첫 세트 13회' })
  })

  it('지난번 그 종목 관련 관절에 통증이 있으면 올리지 않는다', () => {
    const d = build([['2026-12-05', '레그익스텐션 85kg 10-10-10. 무릎 살짝 뻐근함']])
    expect(nextTarget(d, '레그익스텐션')).toMatchObject({ kind: 'pain', text: '지난번 불편함 있었음, 같거나 가볍게' })
  })

  it('관계없는 관절 통증은 영향을 주지 않는다', () => {
    const d = build([['2026-12-05', '벤치 70 8 8 8. 무릎 살짝 뻐근함']])
    expect(nextTarget(d, '벤치프레스')?.kind).toBe('up')
  })

  it('단위 없이 적은 소수 무게도 읽는다 (72.5로 올린 다음 날)', () => {
    const d = build([['2026-12-05', '벤치 72.5 6 5']])
    expect(nextTarget(d, '벤치프레스')).toMatchObject({ kind: 'reps', weight: 72.5, reps: [6, 6] })
  })

  it('"안 아팠다"는 통증이 아니다', () => {
    const d = build([['2026-12-05', '벤치 70 8 8 8. 어깨 안 아팠다']])
    expect(nextTarget(d, '벤치프레스')?.kind).toBe('up')
  })

  it('통증이 반복되면 진료를 권하는 한 줄', () => {
    const d = build([
      ['2026-12-01', '벤치 70 8 8 8. 어깨 아픔'],
      ['2026-12-05', '벤치 70 8 8 8. 어깨 불편'],
    ])
    const t = nextTarget(d, '벤치프레스')!
    expect(t.kind).toBe('pain')
    expect(t.repeatPain).toMatch(/진료/)
    expect(t.text).not.toMatch(/진단|처방/)
  })

  it('through 날짜까지만 본다 (칩은 어제까지, 카드는 그 날까지)', () => {
    const d = build([
      ['2026-12-05', '벤치 70 8 8 7'],
      ['2026-12-10', '벤치 70 8 8 8'],
    ])
    expect(nextTarget(d, '벤치프레스', '2026-12-09')?.kind).toBe('reps')
    expect(nextTarget(d, '벤치프레스', '2026-12-10')?.kind).toBe('up')
  })

  it('기록이 없거나 숫자 무게가 없으면 목표를 지어내지 않는다', () => {
    expect(nextTarget(emptyData(), '벤치프레스')).toBeNull()
    const d = build([['2026-12-05', '러닝 5km']])
    expect(nextTarget(d, '러닝')).toBeNull()
  })
})

describe('최근 종목 칩과 두 번 눌러 기록', () => {
  const d = build([
    ['2026-12-03', '스쿼트 100 5 5 5'],
    ['2026-12-05', '벤치 웜업 40kg 10회, 70kg 8 8 7\n랫풀 50 12 12 10'],
  ])

  it('최근 순으로, 오늘 이미 적은 종목은 뺀다', () => {
    expect(recentNames(d, '2026-12-10')).toEqual(['벤치프레스', '랫풀다운', '스쿼트'])
    const d2 = addMemo(d, '벤치 70 8', '2026-12-10').data
    expect(recentNames(d2, '2026-12-10')).toEqual(['랫풀다운', '스쿼트'])
  })

  it('[지난번처럼]은 지난번 세트를 웜업까지 그대로 오늘에 저장한다', () => {
    const r = repeatLast(d, '벤치프레스', '2026-12-10')
    expect(r.from).toBe('2026-12-05')
    const e = getSession(r.data, '2026-12-10').entries[0]
    expect(e.name).toBe('벤치프레스')
    expect(e.sets.map((s) => [s.weight, s.reps, s.kind])).toEqual([
      [40, 10, 'warmup'], [70, 8, 'main'], [70, 8, 'main'], [70, 7, 'main'],
    ])
    // 원본은 그대로, 새 세트는 새 id
    expect(e.sets[0].id).not.toBe(d.sessions['2026-12-05'].entries[0].sets[0].id)
    expect(r.data.memos.at(-1)).toMatchObject({ date: '2026-12-10', copiedFrom: '2026-12-05' })
  })

  it('[지난 세션 불러오기]는 가장 최근 세션 전체를 복사하고, 이미 적은 종목은 건너뛴다', () => {
    const d2 = addMemo(d, '벤치 72.5 6', '2026-12-10').data
    const r = loadLastSession(d2, '2026-12-10')
    expect(r.from).toBe('2026-12-05')
    expect(r.count).toBe(1)
    const names = getSession(r.data, '2026-12-10').entries.map((e) => e.name)
    expect(names).toEqual(['벤치프레스', '랫풀다운'])
  })
})

describe('AI에게 물어보기용 복사', () => {
  it('최근 4회 세션을 오래된 순으로 요약한다', () => {
    const d = build([
      ['2026-11-28', '데드 120 5'],
      ['2026-12-01', '벤치 70 8 8 7'],
      ['2026-12-03', '스쿼트 100 5 5 5'],
      ['2026-12-05', '풀업 12 11 10. 어깨 살짝 불편'],
      ['2026-12-08', '벤치 70 8 8 8'],
    ])
    const t = aiSummary(d, '2026-12-10')
    expect(t).not.toMatch(/데드리프트/)
    expect(t.indexOf('[2026-12-01]')).toBeLessThan(t.indexOf('[2026-12-08]'))
    expect(t).toMatch(/벤치프레스: 70 × 8·8·7/)
    expect(t).toMatch(/턱걸이: 맨몸 × 12·11·10/)
    expect(t).toMatch(/불편: .*어깨/)
  })
})
