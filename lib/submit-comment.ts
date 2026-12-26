import { endpoint, type Reader, type Submission } from './comments.ts'

const messages: Record<string, string> = {
  invalid_request: '请检查昵称、邮箱和个人网站的格式。',
  invalid_code: '验证码错误或已过期，请重新输入。',
  login_required: '登录已过期，请重新登录。',
  session_changed: '登录状态已变化，请重新确认发言身份。',
  session_unknown: '无法确认操作结果，请核对发言身份和联系方式后再试。',
  forbidden: '请求被拒绝，请从本站提交。',
  account_disabled: '此账号已停用。',
  invalid_turnstile: '验证已失效，请重新验证后再试。',
  unpublished: '该内容当前不可评论。',
  profile_required: '请先确认公开昵称。',
  name_taken: '这个昵称已被使用，换一个吧。',
  identity_in_use: '这个登录方式已有其他署名。',
  duplicate: '内容重复，请勿重复发布。',
  invalid_parent: '回复对象已失效，请取消回复或刷新页面。',
  body_too_large: '提交内容过长，请精简后再试。',
  unsupported_media_type: '提交格式有误，请刷新页面后再试。',
  too_fast: '操作太频繁，请稍后再试。',
  not_submitted: '暂时无法提交，请稍后再试。',
  uncertain: '提交结果未知，请先刷新确认，避免重复发布。',
  storage_failed: '无法暂存草稿，请允许浏览器存储或使用邮箱登录。',
  auth_unavailable: '登录服务暂不可用，请稍后再试。',
  github_unavailable: 'GitHub 登录暂不可用，请稍后再试。',
  email_unavailable: '邮箱验证暂不可用，请稍后再试。',
  cancelled: '已取消 GitHub 授权。',
  failed: 'GitHub 授权失败，请重试。',
}

export class CommentError extends Error {
  readonly code: string
  readonly wait: number

  constructor(code: string, wait = 0) {
    super(
      Object.hasOwn(messages, code) ? messages[code] : '操作失败，请稍后重试。',
    )
    this.code = code
    this.wait = wait
  }

  get invalidatesSession() {
    return ['login_required', 'session_changed', 'session_unknown'].includes(
      this.code,
    )
  }
}

type Account = { user: Reader }
const versionHeader = 'X-Comment-Session'

function nullableString(value: unknown) {
  return value === null || typeof value === 'string'
}

export async function readSession(response: Response): Promise<Reader | null> {
  const version = response.headers.get(versionHeader)
  const data = await response.json()
  const user = data?.user
  if (user === null && !version) return null
  if (
    !version ||
    !/^[\w-]{43}$/.test(version) ||
    !user ||
    !nullableString(user.name) ||
    (user.name !== null && !user.name.trim()) ||
    !nullableString(user.website) ||
    !nullableString(user.contactEmail) ||
    typeof user.shareLoginEmail !== 'boolean' ||
    !Array.isArray(user.providers) ||
    !user.providers.length ||
    new Set(user.providers).size !== user.providers.length ||
    !user.providers.every((p: unknown) => p === 'github' || p === 'email') ||
    (user.shareLoginEmail &&
      (!user.providers.includes('email') || user.contactEmail))
  )
    throw new CommentError('session_unknown')
  return { ...user, version }
}

type Responses = {
  '/auth/email/send': { resendAt: number }
  '/auth/email/verify': Account
  '/auth/github/start': { url: string }
  '/profile': Account
  '/logout': undefined
}

async function request(route: string, data: object, version?: string) {
  const response = await fetch(endpoint + route, {
    method: 'POST',
    credentials: 'same-origin',
    redirect: 'error',
    headers: {
      'Content-Type': 'application/json',
      ...(version && { [versionHeader]: version }),
    },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(20000),
  })
  if (response.ok) return response
  if (response.status === 429) {
    const wait = Number(response.headers.get('Retry-After'))
    throw new CommentError(
      'too_fast',
      Number.isSafeInteger(wait) && wait > 0 ? wait : 0,
    )
  }
  const { code } = await response.json()
  if (!route && response.status >= 500 && code !== 'not_submitted')
    throw new CommentError('uncertain')
  throw new CommentError(code)
}

export async function post<K extends keyof Responses>(
  route: K,
  data: object,
  version?: string,
): Promise<Responses[K]> {
  const account = route === '/profile' || route === '/auth/email/verify'
  try {
    const response = await request(route, data, version)
    const status =
      route === '/logout' ? 204 : route === '/auth/email/send' ? 202 : 200
    if (response.status !== status)
      throw new CommentError(account ? 'session_unknown' : 'auth_unavailable')
    if (status === 204) return undefined as Responses[K]
    if (!account) return response.json()
    const user = await readSession(response)
    if (
      !user ||
      (route === '/profile'
        ? !user.name || user.version !== version
        : !user.providers.includes('email'))
    )
      throw new CommentError('session_unknown')
    return { user } as Responses[K]
  } catch (error) {
    if (account && !(error instanceof CommentError))
      throw new CommentError('session_unknown')
    throw error
  }
}

export type Profile = Pick<
  Reader,
  'website' | 'contactEmail' | 'shareLoginEmail' | 'name'
>

export async function submitComment(
  path: string,
  text: string,
  turnstile: string,
  version: string,
  parentId?: string,
): Promise<Submission> {
  try {
    const response = await request(
      '',
      {
        path,
        text: text.trim(),
        turnstile,
        parentId,
      },
      version,
    )
    if (response.status === 202) return null
    if (response.status !== 201) throw new CommentError('uncertain')
    const result = await response.json()
    if (
      typeof result?.id === 'string' &&
      typeof result.text === 'string' &&
      Number.isFinite(result.time) &&
      (parentId ? result.parentId === parentId : Array.isArray(result.replies))
    )
      return result
  } catch (error) {
    if (error instanceof CommentError) throw error
  }
  throw new CommentError('uncertain')
}
