import { describe, expect, it } from 'vitest'
import { detect, kakaoExternalUrl } from '../src/lib/install'

const nav = (extra: object = {}) => ({ maxTouchPoints: 5, ...extra }) as unknown as Navigator

const UA = {
  iosSafari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
  iosKakao:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 10.9.0',
  iosChrome:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  androidChrome:
    'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  androidKakao:
    'Mozilla/5.0 (Linux; Android 14; SM-S921N Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36;KAKAOTALK 2410900',
  androidSamsung:
    'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36',
  androidInstagram:
    'Mozilla/5.0 (Linux; Android 14; SM-S921N Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Instagram 358.0.0.0',
  ipadDesktopMode:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
}

describe('설치 안내: 환경 판별', () => {
  it('카카오톡 인앱 브라우저 (iOS, Android)', () => {
    expect(detect(UA.iosKakao, nav())).toMatchObject({ platform: 'ios', inApp: 'kakao' })
    expect(detect(UA.androidKakao, nav())).toMatchObject({ platform: 'android', inApp: 'kakao' })
  })
  it('다른 인앱 브라우저', () => {
    expect(detect(UA.androidInstagram, nav()).inApp).toBe('other')
  })
  it('일반 브라우저는 인앱이 아니다', () => {
    for (const ua of [UA.iosSafari, UA.iosChrome, UA.androidChrome, UA.androidSamsung, UA.mac]) expect(detect(ua, nav()).inApp).toBeNull()
  })
  it('iOS Safari와 iOS의 다른 브라우저를 구분한다', () => {
    expect(detect(UA.iosSafari, nav()).iosOtherBrowser).toBe(false)
    expect(detect(UA.iosChrome, nav()).iosOtherBrowser).toBe(true)
  })
  it('데스크톱 모드 iPad는 iOS, 터치 없는 Mac은 데스크톱', () => {
    expect(detect(UA.ipadDesktopMode, nav()).platform).toBe('ios')
    expect(detect(UA.mac, nav({ maxTouchPoints: 0 })).platform).toBe('desktop')
  })
  it('삼성 인터넷', () => {
    expect(detect(UA.androidSamsung, nav())).toMatchObject({ platform: 'android', samsung: true })
  })
  it('홈 화면 앱(iOS standalone)', () => {
    expect(detect(UA.iosSafari, nav({ standalone: true })).standalone).toBe(true)
    expect(detect(UA.iosSafari, nav()).standalone).toBe(false)
  })
  it('카카오톡 외부 브라우저 열기 주소', () => {
    expect(kakaoExternalUrl('https://a.github.io/b/?x=1')).toBe('kakaotalk://web/openExternal?url=https%3A%2F%2Fa.github.io%2Fb%2F%3Fx%3D1')
  })
})
