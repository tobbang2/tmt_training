import { useEffect, useState } from 'react'
import { canPrompt, kakaoExternalUrl, onPromptChange, promptInstall, type Env } from '../lib/install'

const copyUrl = async (setDone: (v: boolean) => void) => {
  try {
    await navigator.clipboard.writeText(location.href)
    setDone(true)
  } catch {
    window.prompt('주소를 길게 눌러 복사하세요', location.href)
  }
}

/** 카카오톡 등 인앱 브라우저로 열었을 때 메인 화면 맨 위에 뜨는 안내 */
export function InAppNotice({ env }: { env: Env }) {
  const [copied, setCopied] = useState(false)
  const browser = env.platform === 'ios' ? 'Safari' : 'Chrome'
  return (
    <div className="card px-4 py-3.5" role="note">
      <p className="text-[15px] font-semibold">{browser}에서 열어 주세요</p>
      <p className="mt-1 text-[14px] leading-6 text-sub">
        {env.inApp === 'kakao' ? '카카오톡' : '앱'} 안 브라우저에서는 홈 화면에 추가할 수 없고, 적은 기록도 {browser}와 따로 저장돼요.
      </p>
      <div className="mt-3 flex gap-2">
        {env.inApp === 'kakao' && (
          <a href={kakaoExternalUrl()} className="flex-1 rounded-xl bg-accent py-2.5 text-center text-[15px] font-semibold text-bg">
            {browser}로 열기
          </a>
        )}
        <button type="button" onClick={() => copyUrl(setCopied)} className="flex-1 rounded-xl bg-white/5 py-2.5 text-[15px]">
          {copied ? '복사했어요' : '주소 복사'}
        </button>
      </div>
      <p className="mt-2 text-[13px] leading-5 text-sub">
        {env.inApp === 'kakao'
          ? env.platform === 'ios'
            ? '버튼이 안 되면 오른쪽 아래 공유(⋯) 버튼에서 "Safari로 열기"를 누르세요.'
            : '버튼이 안 되면 오른쪽 위 ⋮ 메뉴에서 "다른 브라우저로 열기"를 누르세요.'
          : `메뉴(⋯ 또는 ⋮)에서 "다른 브라우저로 열기"를 누르거나, 주소를 복사해 ${browser}에 붙여 넣으세요.`}
      </p>
    </div>
  )
}

/** 메뉴 안: 홈 화면에 추가하는 방법 (이미 홈 화면 앱으로 열었으면 보이지 않는다) */
export function InstallGuide({ env }: { env: Env }) {
  const [prompt, setPrompt] = useState(canPrompt)
  useEffect(() => onPromptChange(() => setPrompt(canPrompt())), [])
  if (env.standalone) return null

  let steps: string[]
  if (env.inApp) steps = [`먼저 ${env.platform === 'ios' ? 'Safari' : 'Chrome'}에서 이 주소를 여세요.`]
  else if (env.platform === 'ios')
    steps = env.iosOtherBrowser
      ? ['Safari에서 이 주소를 여는 게 가장 확실해요.', '주소창 옆 공유 버튼 → "홈 화면에 추가"']
      : ['주소창 옆 공유 버튼 □↑ 누르기 (안 보이면 ⋯ 버튼 안에 있어요)', '"홈 화면에 추가" 누르기 (안 보이면 목록을 내려 보세요)', '오른쪽 위 "추가"']
  else if (env.platform === 'android')
    steps = env.samsung
      ? ['아래 ≡ 메뉴 → "현재 페이지 추가"', '"홈 화면" 선택']
      : ['오른쪽 위 ⋮ 메뉴', '"홈 화면에 추가" 또는 "앱 설치" 누르기']
  else steps = ['폰의 Safari(아이폰)나 Chrome(안드로이드)에서 이 주소를 열고, 메뉴에서 "홈 화면에 추가"를 누르세요.']

  return (
    <section className="mb-5">
      <h3 className="text-[13px] text-sub">홈 화면에 추가</h3>
      {prompt && !env.inApp ? (
        <button
          type="button"
          onClick={() => promptInstall()}
          className="mt-2 w-full rounded-xl bg-accent py-2.5 text-[15px] font-semibold text-bg"
        >
          홈 화면에 추가
        </button>
      ) : (
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[15px] leading-6">
          {steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
      <p className="mt-2 text-[13px] leading-5 text-sub">
        추가하면 앱처럼 열리고 인터넷 없이도 돼요.
        {env.platform === 'ios' && ' 아이폰은 홈 화면 앱과 Safari의 기록이 따로라서, 이미 적은 기록은 JSON 내보내기 → 홈 화면 앱에서 불러오기로 옮기세요.'}
      </p>
    </section>
  )
}
