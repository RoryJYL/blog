import { useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  Globe2,
  LoaderCircle,
  Mail,
  Send,
} from 'lucide-react'
import { GithubIcon } from '@/components/icons'
import type { Reader } from '@/lib/comments'
import { CommentError, type Profile, post } from '@/lib/submit-comment'

type Props = {
  user: Reader
  hidden: boolean
  kind: string
  busy: boolean
  publishing: boolean
  disabled: boolean
  onCancel: () => void
  onLogout: () => void
  onGithub: () => void
  onEmail: () => void
  onPublish: (prepare: () => Promise<void>) => void
  onSaved: (reader: Reader) => void
  onChange: () => void
}

const labels = { email: '邮箱', github: 'GitHub' }

export function Identity({
  user,
  hidden,
  kind,
  busy,
  publishing,
  disabled,
  onCancel,
  onLogout,
  onGithub,
  onEmail,
  onPublish,
  onSaved,
  onChange,
}: Props) {
  const fresh = !user.name
  const [name, setName] = useState(user.name ?? '')
  const [website, setWebsite] = useState(user.website ?? '')
  const [contact, setContact] = useState(user.contactEmail ?? '')
  const [share, setShare] = useState(user.shareLoginEmail)
  const [expanded, setExpanded] = useState(false)
  const nickname = useRef<HTMLInputElement>(null)
  const prefs = useRef<HTMLDivElement>(null)
  const canShare = user.providers.includes('email')
  // 关联邮箱后仍要能编辑关联前填写的联系地址。
  const [manual] = useState(() => !canShare || Boolean(user.contactEmail))
  if (hidden) return null
  const length = [...name.trim()].length
  const chevron = <ChevronDown size={14} className="chevron" aria-hidden />

  function toggle() {
    setExpanded(!expanded)
    if (!expanded)
      requestAnimationFrame(() => {
        prefs.current?.querySelector('input')?.focus({ preventScroll: true })
        prefs.current?.closest('form')?.scrollIntoView({ block: 'nearest' })
      })
  }

  function changes() {
    const fields: Partial<Profile> = {}
    if (fresh) fields.name = name.trim()
    if (website.trim() !== (user.website ?? '')) fields.website = website.trim()
    if (contact.trim() !== (user.contactEmail ?? ''))
      fields.contactEmail = contact.trim()
    if (share !== user.shareLoginEmail) fields.shareLoginEmail = share
    return fields
  }

  function linkGithub() {
    if (
      Object.keys(changes()).length &&
      !window.confirm('跳转到 GitHub 会丢弃未保存的联系方式。继续关联吗？')
    )
      return
    onGithub()
  }

  async function prepare() {
    const fields = changes()
    if (!Object.keys(fields).length) return
    try {
      const result = await post('/profile', fields, user.version)
      onSaved(result.user)
    } catch (error) {
      if (error instanceof CommentError && error.code === 'name_taken')
        requestAnimationFrame(() => nickname.current?.select())
      throw error
    }
  }

  function provider(method: keyof typeof labels, link: () => void) {
    const github = method === 'github'
    const icon = github ? (
      <GithubIcon width={18} height={18} />
    ) : (
      <Mail size={15} aria-hidden />
    )
    if (user.providers.includes(method))
      return (
        <span aria-hidden="true">
          {icon}
          {labels[method]}
          <Check size={13} />
        </span>
      )
    return (
      <button
        type="button"
        className="bare"
        aria-label={`关联 ${labels[method]}`}
        onClick={link}
      >
        {icon}关联{github ? ' GitHub' : '邮箱'}
      </button>
    )
  }

  const contacts = (
    <div className="prefs" hidden={!expanded} ref={prefs}>
      <label className="field">
        <Globe2 size={16} aria-hidden />
        <input
          aria-label="个人网站"
          name="website"
          type="url"
          placeholder="个人网站"
          pattern="[hH][tT][tT][pP][sS]?://.+"
          maxLength={2048}
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
        <small>公开</small>
      </label>
      {manual && (
        <label className="field">
          <Mail size={16} aria-hidden />
          <input
            aria-label="联系邮箱"
            name="contactEmail"
            type="email"
            placeholder="联系邮箱"
            maxLength={254}
            value={contact}
            disabled={share}
            onChange={(event) => setContact(event.target.value)}
          />
          <small>仅博主可见</small>
        </label>
      )}
      {canShare && (
        <label className="check">
          <input
            type="checkbox"
            name="shareLoginEmail"
            checked={share}
            onChange={(event) => {
              setShare(event.target.checked)
              if (event.target.checked) setContact('')
            }}
          />
          允许博主通过登录邮箱联系我
        </label>
      )}
    </div>
  )
  return (
    <form
      autoComplete="off"
      onChange={onChange}
      onSubmit={(event) => event.preventDefault()}
      onInvalidCapture={(event) => {
        const input = event.target
        if (!(input instanceof HTMLInputElement) || input.offsetWidth) return
        event.preventDefault()
        setExpanded(true)
        requestAnimationFrame(() => input.reportValidity())
      }}
    >
      <fieldset disabled={busy} className="min-w-0">
        {fresh && (
          <div className="nickname">
            <label className="field">
              公开昵称
              <input
                name="name"
                ref={nickname}
                required
                placeholder="昵称"
                title="首次确认后不可修改"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <button type="button" className="bare" onClick={onLogout}>
              换账号
            </button>
          </div>
        )}
        {length > 32 && (
          <p className="form-error" role="alert">
            昵称最多 32 个字。
          </p>
        )}
        {contacts}
        {!fresh && expanded && (
          <div className="bound">
            <span className="sr-only">
              已关联 {user.providers.map((p) => labels[p]).join('、')}
            </span>
            {provider('github', linkGithub)}
            {provider('email', onEmail)}
            <button type="button" className="dismiss" onClick={onLogout}>
              退出登录
            </button>
          </div>
        )}
        <div className="auth-foot">
          {fresh ? (
            <button
              type="button"
              className="bare"
              aria-label="联系方式（选填）"
              aria-expanded={expanded}
              onClick={toggle}
            >
              联系方式
              {chevron}
            </button>
          ) : (
            <button
              type="button"
              aria-label="发言身份及联系方式"
              aria-expanded={expanded}
              className="person"
              onClick={toggle}
            >
              <span>{user.name}</span>
              {chevron}
            </button>
          )}
          <div className="aux">
            <button type="button" className="dismiss" onClick={onCancel}>
              取消
            </button>
            <button
              type="button"
              className="send"
              aria-label={publishing ? '发布中…' : `发布${kind}`}
              aria-busy={publishing}
              disabled={disabled || !length || length > 32}
              onClick={(event) => {
                if (event.currentTarget.form?.reportValidity())
                  onPublish(prepare)
              }}
            >
              {publishing ? (
                <LoaderCircle
                  size={14}
                  className="motion-safe:animate-spin"
                  aria-hidden
                />
              ) : (
                <Send size={14} aria-hidden />
              )}
              发布
            </button>
          </div>
        </div>
      </fieldset>
    </form>
  )
}
