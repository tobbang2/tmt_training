import type { ParseResult, ParsedSet } from '../../src/parser'

/** 테스트에서 읽기 쉽게: "70x8", "맨몸x12", "웜업:빈봉x15", "x12[스트랩]" */
export function setToText(s: ParsedSet, bodyweight: boolean): string {
  const prefix = s.kind === 'warmup' ? '웜업:' : s.kind === 'light' ? '가벼운:' : ''
  const w = s.weightText ?? (s.weight !== null ? String(s.weight) : bodyweight ? '맨몸' : '')
  const r = s.reps !== null ? String(s.reps) : (s.repsText ?? '')
  const tags = s.tags.length ? `[${s.tags.join(',')}]` : ''
  return `${prefix}${w}x${r}${tags}`
}

export function summarize(r: ParseResult) {
  return {
    date: r.dateHint ? (r.dateHint.date ?? null) : undefined,
    dateWord: r.dateHint?.word,
    exercises: r.exercises.map((e) => ({
      name: e.name,
      known: e.known,
      sets: e.sets.map((s) => setToText(s, e.bodyweight)),
      weightNote: e.weightNote,
      ask: !!e.askWeight,
      cardio: e.cardio,
      checks: e.checks,
    })),
    notes: r.notes.map((n) => ({ kind: n.kind, part: n.part, text: n.text })),
    unread: r.unread,
  }
}
