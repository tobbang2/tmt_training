import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { parseMemo } from '../src/parser'
import { setToText } from './helpers/summarize'

/**
 * 실제 메모 전체를 파서에 통과시킨다 (tests/fixtures/memos.txt, git에 올리지 않음).
 * 메모 구분: '---' 줄이 있으면 그것으로, 없으면 빈 줄로 나눈다.
 * 결과는 tests/fixtures/memos.report.txt 에 쓴다 (못 읽음, 확인, 모르는 종목 목록).
 * 확인한 정답은 tests/fixtures/memos.expect.json 에 둔다 (git에 올리지 않음).
 * 파서를 고친 뒤 결과가 바뀌면 테스트가 실패한다. 바뀐 결과가 맞으면 `npm run memos:update`로 정답을 갱신한다.
 */
const path = fileURLToPath(new URL('./fixtures/memos.txt', import.meta.url))
const reportPath = fileURLToPath(new URL('./fixtures/memos.report.txt', import.meta.url))
const expectPath = fileURLToPath(new URL('./fixtures/memos.expect.json', import.meta.url))
const updating = process.env.UPDATE_MEMOS === '1'

export function splitMemos(text: string): string[] {
  const body = text.replace(/\r\n?/g, '\n')
  const parts = /^-{3,}\s*$/m.test(body) ? body.split(/^-{3,}\s*$/m) : body.split(/\n\s*\n/)
  return parts.map((s) => s.trim()).filter(Boolean)
}

describe.skipIf(!existsSync(path))('실제 메모 (tests/fixtures/memos.txt)', () => {
  const memos = existsSync(path) ? splitMemos(readFileSync(path, 'utf8')) : []
  const lines: string[] = []
  let unreadCount = 0
  const expected: Record<string, string[]> =
    !updating && existsSync(expectPath) ? JSON.parse(readFileSync(expectPath, 'utf8')) : {}
  const actual: Record<string, string[]> = {}

  for (const [i, memo] of memos.entries()) {
    it(`메모 ${i + 1}: ${memo.slice(0, 30).replace(/\n/g, ' / ')}`, () => {
      const r = parseMemo(memo, { today: '2026-12-10' })
      expect(r.raw).toBe(memo)
      const problems: string[] = []
      for (const u of r.unread) problems.push(`  못 읽음: ${u}`)
      for (const e of r.exercises) {
        if (e.name === null) problems.push(`  종목 없음: ${e.text}`)
        else if (!e.known) problems.push(`  모르는 종목: ${e.name}`)
        for (const c of e.checks) problems.push(`  확인(${e.name ?? '?'}): ${c}`)
        if (e.askWeight) problems.push(`  무게 질문(${e.name}): ${e.askWeight}`)
      }
      unreadCount += r.unread.length
      const out: string[] = []
      for (const e of r.exercises) {
        const sets = e.sets.map((s) => setToText(s, e.bodyweight)).join(' ')
        const cardio = e.cardio ? ` ${JSON.stringify(e.cardio)}` : ''
        out.push(`${e.name ?? '(종목?)'}${e.weightNote ? `(${e.weightNote})` : ''}: ${sets}${cardio}`)
      }
      for (const n of r.notes) out.push(`메모[${n.kind}${n.part ? `:${n.part}` : ''}]: ${n.text}`)
      if (r.dateHint) out.push(`날짜: ${r.dateHint.word} → ${r.dateHint.date ?? '확인 필요'}`)
      out.push(...problems.map((p) => p.trim()))
      lines.push(`#${i + 1} ${memo.replace(/\n/g, ' / ')}`, ...out.map((l) => `  ${l}`))
      actual[memo] = out
      if (expected[memo]) expect(out).toEqual(expected[memo])
    })
  }

  it('보고서 쓰기', () => {
    writeFileSync(reportPath, [`메모 ${memos.length}개, 못 읽음 ${unreadCount}개`, '', ...lines].join('\n'))
    if (updating) writeFileSync(expectPath, JSON.stringify(actual, null, 2) + '\n')
  })
})
