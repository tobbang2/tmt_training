import { describe, expect, it } from 'vitest'
import { parseMemo } from '../src/parser'
import { summarize } from './helpers/summarize'
import fixture from './fixtures/examples.json'

describe('정답이 정해진 예시 (tests/fixtures/examples.json)', () => {
  for (const c of fixture.cases) {
    it(`[${c.group}] ${c.memo.replace(/\n/g, ' / ')}`, () => {
      const r = parseMemo(c.memo, { today: fixture.today })
      expect(r.raw).toBe(c.memo)
      expect(summarize(r)).toMatchObject(c.expect)
    })
  }
})
