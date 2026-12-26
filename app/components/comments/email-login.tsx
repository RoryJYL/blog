import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, X } from 'lucide-react'
import { InputGroup, InputGroupInput } from '@/components/ui/input-group'
import { InputOTP, InputOTPSlot } from '@/components/ui/input-otp'
import type { Reader } from '@/lib/comments'
import { CommentError, post } from '@/lib/submit-comment'
import { Verification } from './verification'

type Props = {
  version?: string
  busy: boolean
  onBusy: (value: boolean) => void
  onBack: () => void
  onCancel: () => void
  onLogin: (user: Reader) => void
  onError: (message: string) => void
  onSessionError: (error: CommentError) => void
}

function digits(value: string) {
  return value.normalize('NFKC').replace(/\D/g, '').slice(0, 6)
}

function useCooldown(address: string) {
  const [deadlines, setDeadlines] = useState(() => new Map<string, number>())
  const at = deadlines.get(address) ?? 0
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    if (!at) return
    setNow(Date.now())
    const timer = setInterval(() => {
      const time = Date.now()
      setNow(time)
      if (time >= at) clearInterval(timer)
    }, 1000)
    return () => clearInterval(timer)
  }, [at])

  function waitUntil(time: number) {
    setDeadlines((current) => new Map(current).set(address, time))
  }
  return [Math.max(0, Math.ceil((at - now) / 1000)), waitUntil] as const
}

export function EmailLogin({
  version,
  busy,
  onBusy,
  onBack,
  onCancel,
  onLogin,
  onError,
  onSessionError,
}: Props) {
  const [email, setEmail] = useState('')
  const [pin, setPin] = useState('')
  const [sent, setSent] = useState(false)
  const [token, setToken] = useState('')
  const [attempt, setAttempt] = useState(0)
  const field = useRef<HTMLInputElement>(null)
  const pending = useRef(false)
  const linking = !!version
  const data = { email: email.trim(), intent: linking ? 'link' : 'login' }
  const address = data.email.toLowerCase()
  const [sendWait, delaySend] = useCooldown(address)
  const [verifyWait, delayVerify] = useCooldown(address)
  const sendBlocked = sendWait > 0 || !token

  useEffect(() => {
    const input = field.current
    input?.focus({ preventScroll: true })
    if (!sent) input?.select()
    input?.form?.scrollIntoView({ block: 'nearest' })
  }, [sent])

  async function request(code?: string) {
    if (busy || pending.current || (code ? verifyWait : sendBlocked)) return
    pending.current = true
    onBusy(true)
    onError('')
    try {
      if (code) {
        const { user } = await post(
          '/auth/email/verify',
          {
            ...data,
            code,
          },
          version,
        )
        onLogin(user)
      } else {
        const { resendAt } = await post(
          '/auth/email/send',
          { ...data, turnstile: token },
          version,
        )
        if (!Number.isSafeInteger(resendAt) || resendAt <= 0)
          throw new CommentError('email_unavailable')
        delaySend(resendAt)
        setSent(true)
        setPin('')
      }
    } catch (error) {
      if (error instanceof CommentError && error.invalidatesSession)
        return onSessionError(error)
      if (error instanceof CommentError && error.code === 'identity_in_use')
        onBack()
      if (error instanceof CommentError && error.code === 'too_fast') {
        const delay = code ? delayVerify : delaySend
        delay(Date.now() + (error.wait || 30) * 1000)
        return
      }
      onError(
        error instanceof CommentError
          ? error.message
          : '邮箱验证失败，请重试。',
      )
    } finally {
      pending.current = false
      onBusy(false)
      if (code) setPin('')
      else {
        // 发信请求即使超时，令牌也可能已被消费。
        setToken('')
        setAttempt((n) => n + 1)
      }
      requestAnimationFrame(() => field.current?.focus({ preventScroll: true }))
    }
  }

  function goBack() {
    if (!sent) return onBack()
    setSent(false)
    setPin('')
    onError('')
  }

  function changePin(input: string) {
    if (busy || verifyWait) return
    const value = digits(input)
    setPin(value)
    onError('')
    if (value.length === 6) request(value)
  }

  const back = sent ? '换邮箱' : '其他方式'
  const [mailbox, domain] = data.email.split('@')
  return (
    <form
      className="email-flow"
      onSubmit={(event) => {
        event.preventDefault()
        if (!sent) request()
      }}
    >
      <div className="address">
        {(sent || !linking) && (
          <button
            type="button"
            className="mail-icon"
            title={back}
            aria-label={back}
            disabled={busy}
            onClick={goBack}
          >
            <ArrowLeft size={17} aria-hidden />
          </button>
        )}
        {sent ? (
          <span className="recipient" role="status" title={data.email}>
            <span className="sr-only">验证码已发至 </span>
            <span>{mailbox}</span>
            <span>@{domain}</span>
          </span>
        ) : (
          <InputGroup aria-label={linking ? '关联邮箱' : '邮箱登录'}>
            <InputGroupInput
              ref={field}
              aria-label={linking ? '关联邮箱' : '登录邮箱'}
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              placeholder="邮箱地址"
              value={email}
              disabled={busy}
              onChange={(event) => {
                setEmail(event.target.value)
                onError('')
              }}
            />
            <button
              type="submit"
              className="request-code"
              disabled={busy || !data.email || sendBlocked}
            >
              {busy
                ? '发送中…'
                : sendWait
                  ? `${sendWait}s 后重试`
                  : '获取验证码'}
            </button>
          </InputGroup>
        )}
      </div>
      {sent && (
        <>
          <InputOTP
            ref={field}
            name="pin"
            aria-label="邮箱验证码"
            aria-description="6 位数字"
            containerClassName="digits"
            pushPasswordManagerStrategy="none"
            autoComplete="one-time-code"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            readOnly={busy || verifyWait > 0}
            pasteTransformer={digits}
            onChange={changePin}
            onBeforeInput={(event) => {
              // 整串填入时先去掉分隔符，避免浏览器按 maxLength 截掉末位。
              if (event.data?.length > 6 && digits(event.data).length === 6) {
                event.preventDefault()
                changePin(event.data)
              }
            }}
          >
            {[0, 1, 2, 3, 4, 5].map((index) => (
              <InputOTPSlot key={index} index={index} />
            ))}
          </InputOTP>
          <button
            type="button"
            className="resend"
            disabled={busy || sendBlocked}
            onClick={() => request()}
          >
            {sendWait ? `${sendWait}s 后重发` : '重新发送'}
          </button>
        </>
      )}
      <button
        type="button"
        className="mail-icon"
        title="取消"
        aria-label="取消"
        disabled={busy}
        onClick={linking ? onBack : onCancel}
      >
        <X size={17} aria-hidden />
      </button>
      {sent && verifyWait > 0 && (
        <span className="col-span-full text-[13px]" aria-live="off">
          核验过于频繁，{verifyWait}s 后可重新输入。
        </span>
      )}
      {!sendWait && (
        <Verification key={attempt} action="email_send" onToken={setToken} />
      )}
    </form>
  )
}
