import { useRef, useState } from 'react'
import { formatDate } from '../lib/format'
import { aiSummary, setsLine, type Data } from '../store'
import type { Env } from '../lib/install'
import { InstallGuide } from './InstallGuide'
import { Sheet } from './Sheet'

export function Menu({
  data,
  view,
  env,
  onClose,
  onPick,
  onLoadLast,
  onExport,
  onImport,
}: {
  data: Data
  /** 보고 있는 날짜 (불러오기와 요약의 기준) */
  view: string
  env: Env
  onClose: () => void
  onPick: (date: string) => void
  onLoadLast: () => void
  onExport: () => void
  onImport: (file: File) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [copied, setCopied] = useState<'ok' | string | null>(null)
  const dates = Object.keys(data.sessions).sort().reverse()
  const hasPast = dates.some((d) => d < view)

  const copy = async () => {
    const text = aiSummary(data, view)
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied('ok')
    } catch {
      // 복사 권한이 없으면 글을 보여 주고 직접 복사하게 한다
      setCopied(text)
    }
  }

  return (
    <Sheet title="메뉴" onClose={onClose}>
      {/* 홈 화면 앱으로 열었으면 보이지 않는다 */}
      <InstallGuide env={env} />
      <section className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onLoadLast} disabled={!hasPast} className="rounded-xl bg-white/5 py-2.5 text-[15px] disabled:text-sub">
          지난 세션 불러오기
        </button>
        <button type="button" onClick={copy} disabled={!dates.length} className="rounded-xl bg-white/5 py-2.5 text-[15px] disabled:text-sub">
          AI에게 물어보기용 복사
        </button>
      </section>
      {copied === 'ok' && <p className="mt-2 text-[13px] text-accent">최근 4회 기록을 복사했어요. AI 채팅에 붙여 넣고 물어보세요.</p>}
      {copied && copied !== 'ok' && (
        <textarea
          readOnly
          value={copied}
          rows={6}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="복사할 기록"
          className="mt-2 w-full rounded-lg border border-line bg-bg p-2 text-[13px] text-sub"
        />
      )}

      <section className="mt-5">
        <h3 className="text-[13px] text-sub">지난 기록</h3>
        {dates.length === 0 ? (
          <p className="mt-2 text-[15px] text-sub">아직 기록이 없어요.</p>
        ) : (
          <ul className="mt-1">
            {dates.map((d) => {
              const s = data.sessions[d]
              return (
                <li key={d}>
                  <button
                    type="button"
                    onClick={() => onPick(d)}
                    className={`w-full border-b border-line py-2.5 text-left ${d === view ? 'text-accent' : ''}`}
                  >
                    <span className="num block text-[15px]">{formatDate(d)}</span>
                    {s.entries.map((e) => (
                      <span key={e.id} className="num block truncate text-[13px] leading-5 text-sub">
                        {e.name ?? '종목?'} {setsLine(e, { working: true }) || setsLine(e)}
                      </span>
                    ))}
                    {!s.entries.length && <span className="block text-[13px] text-sub">메모만 있음</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="mt-5 mb-2">
        <h3 className="text-[13px] text-sub">백업</h3>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={onExport} className="rounded-xl bg-white/5 py-2.5 text-[15px]">
            JSON 내보내기
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className="rounded-xl bg-white/5 py-2.5 text-[15px]">
            JSON 불러오기
          </button>
        </div>
        <p className="mt-2 text-[13px] text-sub">기록은 이 기기 브라우저에만 저장돼요. 가끔 내보내 두세요.</p>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onImport(f)
            e.target.value = ''
          }}
        />
      </section>
    </Sheet>
  )
}
