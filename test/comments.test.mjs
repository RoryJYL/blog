import assert from 'node:assert/strict'
import { test } from 'node:test'
import { restore, saveDraft } from '../lib/comment-draft.ts'
import { draftKey } from '../lib/comments.ts'
import { post, readSession, submitComment } from '../lib/submit-comment.ts'

const version = 'a'.repeat(43)
const headers = { 'X-Comment-Session': version }
const user = {
  name: '青山',
  website: null,
  contactEmail: null,
  shareLoginEmail: false,
  providers: ['email'],
}
const path = '/post/old-name'
const draft = { path, page: 1, parentId: '14', text: '待发布的回复' }
const first = { page: 1, totalPages: 2, items: [{ id: '3', replies: [] }] }
const signal = new AbortController().signal

function browser(t) {
  const values = new Map()
  const location = new URL(
    'https://example.test/post/new-name?commentAuth=cancelled#comments',
  )
  const history = {
    replaceState: (_, __, url) => {
      location.href = url
    },
  }
  const sessionStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  }
  for (const [key, value] of Object.entries({
    location,
    history,
    sessionStorage,
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous)
      else Reflect.deleteProperty(globalThis, key)
    })
  }
  return { location, values }
}

test('GitHub 返回时按评论键补读下一页，只恢复一次，不自动发布', async (t) => {
  const { location, values } = browser(t)
  saveDraft(draft)
  const reply = { id: '14', parentId: '1' }
  const group = { id: '1', replies: [reply] }
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/comments?path=%2Fpost%2Fold-name&page=2')
    assert.equal(options.method ?? 'GET', 'GET')
    assert.equal(options.credentials, 'omit')
    return Response.json({
      page: 2,
      totalPages: 2,
      items: [...first.items, group],
    })
  })
  const { restored, initial } = await restore(path, first, signal)
  assert.deepEqual(restored, {
    reason: 'cancelled',
    text: draft.text,
    target: { rootId: '1', item: reply },
  })
  assert.deepEqual(initial.items, [...first.items, group])
  assert.equal(location.search, '')
  assert.equal(location.hash, '#comments')
  assert.equal(values.size, 0)
  assert.deepEqual(await restore(path, first, signal), { initial: first })
  assert.equal(fetch.mock.callCount(), 1)
})

test('回复对象消失时保留正文，不转成主评论', async (t) => {
  browser(t)
  saveDraft(draft)
  const { restored } = await restore(path, { ...first, totalPages: 1 }, signal)
  assert.equal(restored.text, draft.text)
  assert.equal(restored.target, 'missing')
})

test('路径不符、评论键变化或授权超时均丢弃草稿', async (t) => {
  const { location, values } = browser(t)
  saveDraft(draft)
  location.pathname = '/post/other'
  assert.equal((await restore(path, first, signal)).restored, undefined)
  assert.equal(values.size, 0)
  saveDraft(draft)
  assert.equal(
    (await restore('/post/other', first, signal)).restored,
    undefined,
  )
  assert.equal(values.size, 0)
  saveDraft(draft)
  t.mock.method(Date, 'now', () => JSON.parse(values.get(draftKey)).expires)
  assert.equal((await restore(path, first, signal)).restored, undefined)
  assert.equal(values.size, 0)
})

test('发言带同源凭据，只提交正文、路径、令牌和直接父项', async (t) => {
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(null, { status: 202 }),
  )
  assert.equal(
    await submitComment(path, ' 回复 ', 'test', version, draft.parentId),
    null,
  )
  const [url, options] = fetch.mock.calls[0].arguments
  assert.equal(url, '/api/comments')
  assert.equal(options.credentials, 'same-origin')
  assert.equal(options.redirect, 'error')
  assert.equal(options.headers['X-Comment-Session'], version)
  assert.deepEqual(JSON.parse(options.body), {
    path,
    text: '回复',
    turnstile: 'test',
    parentId: '14',
  })
})

test('过期要求再次登录，断线和异常响应提示确认结果，均不重放', async (t) => {
  const responses = [
    Response.json({ code: 'login_required' }, { status: 401 }),
    Response.json({ code: 'not_submitted' }, { status: 503 }),
    Response.json({ code: 'upstream_error' }, { status: 502 }),
    new Response(null, { status: 204 }),
    Response.json({ id: '1' }, { status: 201 }),
    null,
  ]
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    const response = responses.shift()
    if (!response) throw new TypeError('offline')
    return response
  })
  for (const code of [
    'login_required',
    'not_submitted',
    ...Array(4).fill('uncertain'),
  ]) {
    await assert.rejects(submitComment(path, '正文', 'test', version), { code })
  }
  assert.equal(fetch.mock.callCount(), 6)
})

test('验证码发送和退出使用各自的成功状态，限流保留重试秒数', async (t) => {
  const replies = [
    Response.json({ resendAt: 123 }, { status: 202 }),
    Response.json(
      { code: 'too_fast' },
      { status: 429, headers: { 'Retry-After': '30' } },
    ),
    new Response(null, { status: 204 }),
  ]
  t.mock.method(globalThis, 'fetch', async () => replies.shift())
  const form = {
    email: 'reader@example.test',
    intent: 'login',
    turnstile: 'test',
  }
  assert.deepEqual(await post('/auth/email/send', form), { resendAt: 123 })
  await assert.rejects(
    post('/auth/email/send', { ...form, turnstile: 'retry' }),
    {
      code: 'too_fast',
      wait: 30,
    },
  )
  await post('/logout', {}, version)
})

test('只接受有效的本人资料和会话版本，匿名只允许出现在查询结果中', async (t) => {
  const response = (value) => Response.json({ user: value }, { headers })
  assert.equal(await readSession(Response.json({ user: null })), null)
  assert.deepEqual(await readSession(response(user)), { ...user, version })
  await assert.rejects(readSession(Response.json({ user })), {
    code: 'session_unknown',
  })
  let value
  t.mock.method(globalThis, 'fetch', async () => response(value))
  for (value of [
    undefined,
    null,
    {},
    ...Object.keys(user).map((key) => ({ ...user, [key]: undefined })),
    { ...user, providers: [] },
    { ...user, providers: ['email', 'email'] },
    { ...user, providers: ['other'] },
    { ...user, name: {} },
    { ...user, contactEmail: 1 },
    { ...user, website: [] },
    { ...user, shareLoginEmail: 'false' },
  ]) {
    await assert.rejects(readSession(response(value)), {
      code: 'session_unknown',
    })
    await assert.rejects(post('/auth/email/verify', {}), {
      code: 'session_unknown',
    })
    await assert.rejects(post('/profile', {}, version), {
      code: 'session_unknown',
    })
  }
  value = user
  await assert.rejects(post('/profile', {}, 'b'.repeat(43)), {
    code: 'session_unknown',
  })
  assert.deepEqual(await post('/profile', {}, version), {
    user: { ...user, version },
  })
})

test('旧会话写入失败后不自动提交或改变版本', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async (_, options) => {
    assert.equal(options.headers['X-Comment-Session'], version)
    return Response.json({ code: 'session_changed' }, { status: 409 })
  })
  const routes = [
    '/logout',
    '/profile',
    '/auth/email/send',
    '/auth/email/verify',
    '/auth/github/start',
  ]
  for (const route of routes)
    await assert.rejects(post(route, {}, version), { code: 'session_changed' })
  await assert.rejects(submitComment(path, '正文', 'test', version), {
    code: 'session_changed',
  })
  assert.equal(fetch.mock.callCount(), routes.length + 1)
})

test('发送和核验分别读取 429 的等待时间，非 JSON 响应也能限流', async (t) => {
  const form = { email: 'reader@example.test', intent: 'link' }
  const send = (turnstile) => post('/auth/email/send', { ...form, turnstile })
  const replies = [
    new Response(null, { status: 429, headers: { 'Retry-After': '7' } }),
    Response.json(
      { code: 'too_fast' },
      {
        status: 429,
        headers: { 'Retry-After': '120' },
      },
    ),
    new Response('Too Many Requests', {
      status: 429,
      headers: { 'Retry-After': '-5' },
    }),
    Response.json(
      { code: 'email_unavailable' },
      {
        status: 503,
        headers: { 'Retry-After': '60' },
      },
    ),
  ]
  const fetch = t.mock.method(globalThis, 'fetch', async () => replies.shift())
  await assert.rejects(send('first'), {
    code: 'too_fast',
    wait: 7,
  })
  await assert.rejects(
    post('/auth/email/verify', { ...form, code: '000123' }),
    {
      code: 'too_fast',
      wait: 120,
    },
  )
  await assert.rejects(send('second'), {
    code: 'too_fast',
    wait: 0,
  })
  await assert.rejects(send('third'), {
    code: 'email_unavailable',
    wait: 0,
  })
  assert.equal(fetch.mock.callCount(), 4)
})
