/**
 * 설치 안내에 필요한 환경 판별.
 * - 인앱 브라우저(카카오톡 등)는 홈 화면에 추가할 수 없고, 기록도 Safari/Chrome과 따로 저장된다.
 * - iOS는 Safari의 공유 메뉴로, Android는 Chrome 설치 버튼(beforeinstallprompt)이나 메뉴로 추가한다.
 */

export type Platform = 'ios' | 'android' | 'desktop'
export type InApp = 'kakao' | 'other' | null

export interface Env {
  platform: Platform
  /** 홈 화면에서 연 앱이면 true */
  standalone: boolean
  inApp: InApp
  /** iOS에서 Safari가 아닌 브라우저 (Chrome, Firefox 등) */
  iosOtherBrowser: boolean
  samsung: boolean
}

export function detect(ua = navigator.userAgent, nav: Navigator & { standalone?: boolean } = navigator): Env {
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && (nav.maxTouchPoints ?? 0) > 1)
  const android = /Android/i.test(ua)
  const inApp: InApp = /KAKAOTALK/i.test(ua)
    ? 'kakao'
    : /NAVER\(inapp|Instagram|FBAN|FBAV|FB_IAB|Line\/|DaumApps|everytimeApp|; wv\)/i.test(ua)
      ? 'other'
      : null
  const standalone =
    nav.standalone === true ||
    (typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches === true)
  return {
    platform: ios ? 'ios' : android ? 'android' : 'desktop',
    standalone,
    inApp,
    iosOtherBrowser: ios && /CriOS|FxiOS|EdgiOS|OPiOS|Whale|NAVER/i.test(ua),
    samsung: /SamsungBrowser/i.test(ua),
  }
}

/** 카카오톡 인앱 브라우저에서 기본 브라우저(Safari/Chrome)로 여는 주소 */
export function kakaoExternalUrl(href = location.href) {
  return `kakaotalk://web/openExternal?url=${encodeURIComponent(href)}`
}

// Android Chrome의 설치 버튼. 이벤트가 앱보다 먼저 올 수 있어 모듈을 불러올 때부터 받아 둔다.
interface InstallPrompt extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
let deferred: InstallPrompt | null = null
const listeners = new Set<() => void>()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as InstallPrompt
    listeners.forEach((f) => f())
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    listeners.forEach((f) => f())
  })
}

export const canPrompt = () => deferred !== null
export function onPromptChange(f: () => void) {
  listeners.add(f)
  return () => void listeners.delete(f)
}
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false
  const d = deferred
  await d.prompt()
  const { outcome } = await d.userChoice
  deferred = null
  listeners.forEach((f) => f())
  return outcome === 'accepted'
}
