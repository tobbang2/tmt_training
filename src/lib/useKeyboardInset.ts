import { useEffect } from 'react'

/**
 * iOS Safari는 키보드가 올라와도 레이아웃 높이를 줄이지 않는다.
 * visualViewport로 키보드 높이를 구해 --kb 변수에 넣고, 하단 입력창을 그만큼 올린다.
 * (Android Chrome은 interactive-widget=resizes-content라 화면 자체가 줄어들고 --kb는 0이다.)
 *
 * 카드의 숫자 칸을 고칠 때는 브라우저가 칸을 키보드 위로만 올려 주고 하단 입력창은 모른다.
 * 그래서 칸이 입력창 뒤에 가리면 그만큼 더 올린다.
 */
export function useKeyboardInset() {
  useEffect(() => {
    const vv = window.visualViewport
    const root = document.documentElement
    let timer = 0
    let last = -1

    const reveal = () => {
      const el = document.activeElement
      if (!(el instanceof HTMLInputElement) || !el.closest('main')) return
      const bar = document.querySelector('.input-bar')
      const bottom = bar ? bar.getBoundingClientRect().top : (vv?.height ?? window.innerHeight)
      const r = el.getBoundingClientRect()
      if (r.bottom > bottom - 12) window.scrollBy({ top: r.bottom - bottom + 24, behavior: 'smooth' })
      else if (r.top < 64) window.scrollBy({ top: r.top - 80, behavior: 'smooth' })
    }
    const later = () => {
      clearTimeout(timer)
      timer = window.setTimeout(reveal, 320)
    }

    const update = () => {
      if (!vv) return
      const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
      if (kb === last) return
      last = kb
      root.style.setProperty('--kb', `${kb}px`)
      root.classList.toggle('kb-open', kb > 80)
      later()
    }
    update()
    vv?.addEventListener('resize', update)
    vv?.addEventListener('scroll', update)
    window.addEventListener('resize', later)
    document.addEventListener('focusin', later)
    return () => {
      clearTimeout(timer)
      vv?.removeEventListener('resize', update)
      vv?.removeEventListener('scroll', update)
      window.removeEventListener('resize', later)
      document.removeEventListener('focusin', later)
    }
  }, [])
}
