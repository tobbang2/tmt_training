import type { Note } from '../store'

const LABEL: Record<Note['kind'], string> = { memo: '메모', question: '질문', discomfort: '불편함', unread: '못 읽음' }

/** 운동으로 읽지 않은 문장: 감상, 질문, 통증, 못 읽은 부분. 버리지 않고 보여준다. */
export function NotesCard({ notes, onDelete }: { notes: Note[]; onDelete: (id: string) => void }) {
  if (!notes.length) return null
  return (
    <article className="card px-4 py-3">
      <ul className="space-y-1.5">
        {notes.map((n) => (
          <li key={n.id} className="flex items-start gap-2 text-[15px] leading-6">
            <span
              className={`shrink-0 pt-px text-[12px] leading-6 ${n.kind === 'unread' || n.kind === 'discomfort' ? 'text-warn' : 'text-sub'}`}
            >
              {LABEL[n.kind]}
            </span>
            <span className="min-w-0 flex-1 break-words">{n.text}</span>
            <button type="button" aria-label="메모 삭제" onClick={() => onDelete(n.id)} className="shrink-0 px-1 text-sub">
              ×
            </button>
          </li>
        ))}
      </ul>
    </article>
  )
}
