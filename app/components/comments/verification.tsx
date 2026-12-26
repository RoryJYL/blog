import { useEffect, useRef, useState } from 'react'
import { useTheme } from '@/components/theme-provider'

type Size = 'normal' | 'compact'

type Turnstile = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string
      action: string
      appearance: 'interaction-only'
      size: Size
      theme: 'auto' | 'dark' | 'light'
      language: 'zh-cn'
      retry: 'never'
      'response-field': false
      callback: (token: string) => void
      'expired-callback': () => void
      'timeout-callback': () => void
      'error-callback': () => void
    },
  ) => string
  remove: (id: string) => void
}

let script: Promise<Turnstile> | undefined

function loadTurnstile() {
  script ??= new Promise<Turnstile>((resolve, reject) => {
    const element = document.createElement('script')
    const timer = setTimeout(fail, 12000)
    function fail() {
      clearTimeout(timer)
      element.remove()
      script = undefined
      reject()
    }
    element.src =
      'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    element.onerror = fail
    element.onload = () => {
      clearTimeout(timer)
      const api = (window as Window & { turnstile?: Turnstile }).turnstile
      if (api) resolve(api)
      else fail()
    }
    document.head.append(element)
  })
  return script
}

export function Verification({
  action,
  onToken,
}: {
  action: 'comment' | 'email_send'
  onToken: (token: string) => void
}) {
  const container = useRef<HTMLDivElement>(null)
  const { theme } = useTheme()
  const [size, setSize] = useState<Size>()
  const [visible, setVisible] = useState(false)
  const [failed, setFailed] = useState(false)
  const sitekey = import.meta.env.VITE_TURNSTILE_SITE_KEY

  useEffect(() => {
    if (!container.current) return
    // 回复框可能比页面窄。Turnstile 横版最少需要 300px，自动验证时高度为零。
    const observer = new ResizeObserver(([{ contentRect }]) => {
      setSize(contentRect.width >= 300 ? 'normal' : 'compact')
      setVisible(contentRect.height > 0)
    })
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const target = container.current
    if (!sitekey || !size || !target || failed) return
    let active = true
    let remove: (() => void) | undefined
    const fail = () => {
      if (!active) return
      onToken('')
      setFailed(true)
    }
    loadTurnstile()
      .then((api) => {
        if (!active) return
        const id = api.render(target, {
          sitekey,
          action,
          appearance: 'interaction-only',
          size,
          theme: theme === 'system' ? 'auto' : theme,
          language: 'zh-cn',
          retry: 'never',
          'response-field': false,
          callback: (token) => active && onToken(token),
          'expired-callback': fail,
          'timeout-callback': fail,
          'error-callback': fail,
        })
        remove = () => api.remove(id)
      })
      .catch(fail)
    return () => {
      active = false
      remove?.()
      onToken('')
    }
  }, [action, failed, onToken, size, theme])

  if (!sitekey)
    return (
      <p className="form-error col-span-full">暂时无法提交，请稍后再试。</p>
    )
  return (
    <>
      <div
        ref={container}
        className="verification"
        data-visible={visible || undefined}
      />
      {failed && (
        <div
          className="form-error col-span-full flex items-center gap-2"
          role="alert"
        >
          验证失败
          <button
            className="min-h-9 text-link"
            type="button"
            onClick={() => setFailed(false)}
          >
            重试
          </button>
        </div>
      )}
    </>
  )
}
