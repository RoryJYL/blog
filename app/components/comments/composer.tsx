import { type RefObject, useEffect, useRef, useState } from 'react'
import { CornerDownRight, LoaderCircle, Mail } from 'lucide-react'
import { GithubIcon } from '@/components/icons'
import { discardDraft, saveDraft } from '@/lib/comment-draft'
import {
  type Comment,
  displayName,
  type Reader,
  type Session,
  type Submission,
} from '@/lib/comments'
import { CommentError, post, submitComment } from '@/lib/submit-comment'
import { Identity } from './identity'
import { Verification } from './verification'
import './composer.css'

export { readSession } from '@/lib/submit-comment'

// location.assign 同步返回。保留操作锁，直到取消、跳转失败或从浏览器缓存返回。
function navigateGithub(href: string, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const events = new AbortController()
    const options = { signal: events.signal }
    const timer = window.setTimeout(() => {
      window.stop()
      finish('failed')
    }, 20000)
    function finish(reason?: string) {
      events.abort()
      clearTimeout(timer)
      discardDraft()
      if (reason) reject(new CommentError(reason))
      else resolve()
    }
    signal.addEventListener('abort', () => finish('cancelled'), options)
    window.addEventListener(
      'pagehide',
      () => {
        clearTimeout(timer)
        window.addEventListener('pageshow', () => finish(), options)
      },
      options,
    )
    if ('navigation' in window && window.navigation instanceof EventTarget)
      window.navigation.addEventListener(
        'navigateerror',
        () => finish('failed'),
        options,
      )
    try {
      location.assign(href)
    } catch {
      finish('failed')
    }
  })
}

export type EditorProps = {
  path: string
  title: string
  page: number
  parent?: Comment
  saved: RefObject<string>
  missing: boolean
  reason?: string | null
  busy: boolean
  onBusy: (busy: boolean) => void
  onCancel: () => void
  onPublished: (result: Submission) => void
}
type Props = EditorProps & {
  session: Session
  setSession: (session: Session) => void
  reload: () => void
}

export default function Composer({
  path,
  title,
  page,
  parent,
  saved,
  missing,
  reason,
  busy,
  onBusy,
  onCancel,
  onPublished,
  session,
  setSession,
  reload,
}: Props) {
  const [text, setText] = useState(() => saved.current)
  const [emailForm, setEmailForm] = useState<typeof import('./email-login')>()
  const [error, setError] = useState(() =>
    reason ? new CommentError(reason).message : '',
  )
  const input = useRef<HTMLTextAreaElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [token, setToken] = useState('')
  const [publishing, setPublishing] = useState(false)
  const [redirect, setRedirect] = useState<AbortController>()
  const [attempt, setAttempt] = useState(0)
  const pending = useRef(false)
  const user = typeof session === 'object' ? session : null
  const kind = parent ? '回复' : title
  const count = [...text.trim()].length
  const ready =
    !!user && !emailForm && !redirect && !missing && count > 0 && count <= 2000

  useEffect(() => {
    input.current?.focus({ preventScroll: true })
    input.current
      ?.closest('.comment-form')
      ?.scrollIntoView({ block: 'nearest' })
  }, [])
  useEffect(() => {
    if (!ready) setToken('')
  }, [ready])
  useEffect(() => () => redirect?.abort(), [redirect])
  useEffect(() => {
    if (session === 'pending') return
    panel.current?.scrollIntoView({ block: 'nearest' })
  }, [session])

  function changeUser(reader: Reader | null) {
    setEmailForm(undefined)
    setSession(reader)
    setToken('')
    setAttempt((n) => n + 1)
    setError('')
    requestAnimationFrame(() => {
      const nick = panel.current?.querySelector<HTMLInputElement>('[name=name]')
      if (nick) nick.select()
      else input.current?.focus({ preventScroll: true })
    })
  }
  function sessionError(error: CommentError) {
    changeUser(null)
    if (error.code !== 'login_required') reload()
    setError(error.message)
  }
  function chooseEmail() {
    run(async () => setEmailForm(await import('./email-login')))
  }

  function closeEmail() {
    setEmailForm(undefined)
    setError('')
  }

  async function run(action: () => Promise<void>) {
    if (busy || pending.current) return
    pending.current = true
    onBusy(true)
    setError('')
    try {
      await action()
    } catch (error) {
      if (error instanceof CommentError) {
        if (error.invalidatesSession) return sessionError(error)
        if (error.code === 'profile_required') reload()
        if (error.code === 'account_disabled') changeUser(null)
      }
      setError(
        error instanceof CommentError
          ? error.message
          : '操作失败，请稍后重试。',
      )
    } finally {
      pending.current = false
      onBusy(false)
    }
  }

  function github() {
    run(async () => {
      const returnPath = location.pathname
      const { url } = await post(
        '/auth/github/start',
        {
          returnPath,
          intent: user ? 'link' : 'login',
        },
        user?.version,
      )
      if (!input.current || location.pathname !== returnPath) return
      const target = new URL(url)
      if (
        target.origin !== 'https://github.com' ||
        target.pathname !== '/login/oauth/authorize'
      )
        throw new CommentError('failed')
      try {
        saveDraft({ text: saved.current, path, page, parentId: parent?.id })
      } catch {
        throw new CommentError('storage_failed')
      }
      const controller = new AbortController()
      setRedirect(controller)
      try {
        await navigateGithub(target.href, controller.signal)
        reload()
      } finally {
        setRedirect(undefined)
      }
    })
  }

  function cancelRedirect() {
    redirect?.abort()
    window.stop()
  }

  function publish(prepare: () => Promise<void>) {
    if (!user || !ready || !token) return
    run(async () => {
      setPublishing(true)
      try {
        await prepare()
        if (!input.current) return
        // 只有进入评论提交后令牌才可能已消费，昵称冲突无需重新验证。
        const result = await submitComment(
          path,
          text,
          token,
          user.version,
          parent?.id,
        ).finally(() => {
          setToken('')
          setAttempt((n) => n + 1)
        })
        if (input.current) onPublished(result)
      } finally {
        setPublishing(false)
      }
    })
  }

  const cancel = (
    <button
      type="button"
      className="dismiss"
      disabled={busy}
      onClick={onCancel}
    >
      取消
    </button>
  )
  function controls() {
    if (missing)
      return (
        <div className="auth-foot">回复对象已失效，请重新选择。{cancel}</div>
      )
    if (session === 'pending')
      return (
        <div className="auth-foot">
          <LoaderCircle
            size={16}
            className="motion-safe:animate-spin"
            aria-hidden
          />
          <span className="sr-only">正在查询登录状态…</span>
          {cancel}
        </div>
      )
    if (session === 'failed')
      return (
        <div className="auth-foot">
          <button type="button" className="bare" onClick={reload}>
            登录状态查询失败，重试
          </button>
          {cancel}
        </div>
      )
    const login = emailForm && (
      <emailForm.EmailLogin
        version={user?.version}
        busy={busy}
        onBusy={onBusy}
        onBack={closeEmail}
        onCancel={onCancel}
        onLogin={changeUser}
        onSessionError={sessionError}
        onError={setError}
      />
    )
    const navigating = redirect && (
      <div className="auth-foot">
        正在前往 GitHub…
        <button type="button" className="dismiss" onClick={cancelRedirect}>
          取消
        </button>
      </div>
    )
    if (user)
      return (
        <>
          <Identity
            user={user}
            hidden={!!emailForm || !!redirect}
            kind={kind}
            busy={busy}
            publishing={publishing}
            disabled={!ready || !token}
            onCancel={onCancel}
            onGithub={github}
            onEmail={chooseEmail}
            onChange={() => setError('')}
            onSaved={setSession}
            onPublish={publish}
            onLogout={() =>
              run(async () => {
                await post('/logout', {}, user.version)
                changeUser(null)
              })
            }
          />
          {login}
          {navigating}
        </>
      )
    if (navigating || login) return navigating || login
    return (
      <div className="auth-foot choices">
        <button
          type="button"
          className="method github"
          disabled={busy}
          onClick={github}
        >
          <GithubIcon width={19} height={19} />
          GitHub 登录
        </button>
        <button
          type="button"
          className="method"
          disabled={busy}
          onClick={chooseEmail}
        >
          <Mail size={16} strokeWidth={1.7} aria-hidden />
          邮箱登录
        </button>
        {cancel}
      </div>
    )
  }

  return (
    <fieldset
      className="comment-form"
      disabled={publishing}
      data-article={title === '评论' || undefined}
      aria-label={`写${kind}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && redirect) return cancelRedirect()
        if (event.key === 'Escape' && !busy && !event.nativeEvent.isComposing) {
          if (emailForm) closeEmail()
          else onCancel()
        }
      }}
    >
      <div className="editor">
        <textarea
          name="text"
          ref={input}
          aria-label="正文"
          rows={3}
          placeholder={`写下${kind}…`}
          value={text}
          readOnly={busy && !emailForm}
          onChange={(event) => {
            saved.current = event.target.value
            setText(saved.current)
            setError('')
          }}
        />
        <div className="editor-meta">
          {parent && (
            <span className="in-reply-to">
              <CornerDownRight size={14} aria-hidden />
              <span>
                <span className="sr-only">回复 </span>
                {displayName(parent)}
              </span>
            </span>
          )}
          <span className={count > 2000 ? 'counter excess' : 'counter'}>
            {count.toLocaleString('en-US')} / 2,000
          </span>
        </div>
      </div>
      <div className="auth" ref={panel} aria-live="polite">
        {controls()}
      </div>
      <div className="form-error" role="alert">
        {count > 2000 ? '正文最多 2,000 个字。' : error}
      </div>
      {ready && (
        <Verification key={attempt} action="comment" onToken={setToken} />
      )}
    </fieldset>
  )
}
