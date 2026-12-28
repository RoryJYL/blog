import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { chromium } from 'playwright-core'
import { setup, site } from '../../blog-comments-api/test/runtime.ts'

const article = '/post/iOS-simulator-sync-pasteboard'
assert.ok(
  readFileSync(`build/client${article}/index.html`, 'utf8').includes(
    'id="comments"',
  ),
  '请先按 README.md 的「评论编辑器测试」一节构建启用评论的博客和本地 Worker',
)
const draft = '保留这段未发布的正文'
const button = (page, name) => page.getByRole('button', { name, exact: true })
const version = 'x-comment-session'

// 在真实页面和隔离 Worker 之间传递浏览器实际发出的 Cookie 和版本。
async function forward(route, app) {
  const request = route.request()
  const headers = await request.allHeaders()
  const response = await app.fetch(request.url(), {
    method: request.method(),
    headers: { ...headers, 'CF-Connecting-IP': '192.0.2.1' },
    body: request.postData() ?? undefined,
  })
  const cookies = response.headers.getSetCookie()
  const result = Object.fromEntries(response.headers)
  if (cookies.length) result['set-cookie'] = cookies.join('\n')
  return route.fulfill({
    status: response.status,
    headers: result,
    body: await response.text(),
  })
}

async function fixture(t, overrides) {
  const app = await setup(t, overrides)
  app.network.manifest = () => Response.json([article])
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const context = await browser.newContext()
  context.setDefaultTimeout(6000)
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin === 'https://challenges.cloudflare.com')
      return route.fulfill({
        contentType: 'text/javascript',
        body: `window.turnstile = {
          render(el, opts) {
            const id = crypto.randomUUID()
            opts.callback(opts.action === 'email_send' ? 'email-' + id : 'ok')
            return id
          },
          remove() {}
        }`,
      })
    if (url.origin !== site) return route.abort()
    if (url.pathname.startsWith('/api/comments')) return forward(route, app)
    const path = resolve(
      'build/client',
      `.${url.pathname}${url.pathname === article ? '/index.html' : ''}`,
    )
    return existsSync(path)
      ? route.fulfill({ path })
      : route.fulfill({ status: 404 })
  })
  async function signIn(name, id) {
    const cookie = await app.signIn(name, id)
    await app.db
      .prepare("INSERT INTO reader_identities VALUES('github',?,?)")
      .bind(id, id)
      .run()
    await context.addCookies([
      {
        name: 'comment_session',
        value: cookie.split('=')[1],
        domain: new URL(site).hostname,
        path: '/api/comments',
        httpOnly: true,
        secure: true,
        sameSite: 'Lax',
      },
    ])
  }
  async function open() {
    const page = await context.newPage()
    await page.goto(`${site}${article}#comments`)
    await button(page, '写下第一条评论').click()
    await page.getByLabel('正文', { exact: true }).fill(draft)
    return page
  }
  return { app, signIn, open }
}

test('首次发言必须自行填写昵称，回访沿用已确认的署名', async (t) => {
  const { app, signIn, open } = await fixture(t)
  await signIn(null, '1001')
  const page = await open()
  const name = page.getByLabel('公开昵称')
  const send = button(page, '发布评论')
  assert.equal(await name.inputValue(), '')
  await name.fill('手填昵称')
  await page.locator('.send:enabled').waitFor()
  for (const value of ['', ' 　']) {
    await name.fill(value)
    assert.ok(await send.isDisabled())
  }
  await name.fill(' 手填昵称 ')
  await send.click()
  await page.getByText('发布成功').waitFor()
  assert.equal(
    await app.db.prepare('SELECT nick FROM wl_Comment').first('nick'),
    '手填昵称',
  )
  await button(page, '写评论').click()
  assert.equal(
    await button(page, '发言身份及联系方式').textContent(),
    '手填昵称',
  )
  assert.equal(await name.count(), 0)
})

test('绑定的博主无需填写昵称，首次发言即使用 Rory 署名', async (t) => {
  const { signIn, open } = await fixture(t, { AUTHOR_READER_ID: 'author' })
  await signIn(null, 'author')
  const page = await open()
  const identity = button(page, '发言身份及联系方式')
  assert.equal(await identity.textContent(), 'Rory')
  assert.equal(await page.getByLabel('公开昵称').count(), 0)
  await button(page, '发布评论').click()
  await page.getByText('发布成功').waitFor()
  assert.equal(
    await page.locator('#comments strong.italic').textContent(),
    'Rory',
  )
})

test('切换账号后，旧编辑器不能发言或发起关联，确认新署名后才写入', async (t) => {
  const { app, signIn, open } = await fixture(t)
  await signIn('青山', '1001')
  const editor = await open()
  const link = await open()
  const other = await open()
  await editor.getByText('青山').waitFor()
  await button(link, '发言身份及联系方式').click()
  await link.locator('[name=website]').fill('https://old.example.test')
  await button(link, '关联 邮箱').click()
  await link.locator('[name=email]').fill('link@example.test')
  await button(other, '发言身份及联系方式').click()
  await button(other, '退出登录').click()
  await button(other, '邮箱登录').waitFor()
  await signIn('晚风', '1002')
  await button(editor, '发布评论').click()
  await button(link, '获取验证码').click()
  for (const page of [editor, link]) {
    await page.getByText('晚风').waitFor()
    await page.getByText('登录状态已变化', { exact: false }).waitFor()
    assert.equal(await page.locator('textarea').inputValue(), draft)
    assert.equal(await page.locator('[name=website]').inputValue(), '')
  }
  assert.equal(
    await app.db.prepare('SELECT COUNT(*) n FROM wl_Comment').first('n'),
    0,
  )
  assert.equal(
    await app.db.prepare('SELECT COUNT(*) n FROM email_codes').first('n'),
    0,
  )
  await button(editor, '发布评论').click()
  await editor.getByText('发布成功').waitFor()
  assert.deepEqual(
    await app.db.prepare('SELECT reader_id, nick FROM wl_Comment').first(),
    { reader_id: '1002', nick: '晚风' },
  )
})

test('取消关联后保留网站，已清空的联系邮箱不随评论保存', async (t) => {
  const { app, signIn, open } = await fixture(t)
  await signIn('青山', '1001')
  assert.equal(
    (await app.profile({ contactEmail: 'old@example.test' })).status,
    200,
  )
  const page = await open()
  await button(page, '发言身份及联系方式').click()
  const website = 'https://new.example.test'
  await page.locator('[name=website]').fill(website)
  await page.locator('[name=contactEmail]').fill('')
  await button(page, '关联 邮箱').click()
  await button(page, '取消').click()
  assert.equal(await page.locator('[name=website]').inputValue(), website)
  assert.equal(await page.locator('[name=contactEmail]').inputValue(), '')
  await button(page, '发布评论').click()
  await page.getByText('发布成功').waitFor()
  assert.deepEqual(
    await app.db.prepare('SELECT mail, link FROM wl_Comment').first(),
    { mail: null, link: website },
  )
})

test('邮箱登录首次发送和重发分别验证，输入六位码不消耗额外令牌', async (t) => {
  const { app, open } = await fixture(t)
  const page = await open()
  await page.clock.install()
  await button(page, '邮箱登录').click()
  await page.locator('[name=email]').fill('reader@example.test')
  await button(page, '获取验证码').click()
  const pin = page.locator('[name=pin]')
  await pin.waitFor()
  assert.ok(await page.locator('.resend').isDisabled())
  assert.equal(app.network.emails.length, 1)

  await app.db.exec('UPDATE email_codes SET sent_at=sent_at-31')
  await page.clock.fastForward(31000)
  const resent = page.waitForResponse((res) =>
    res.url().endsWith('/auth/email/send'),
  )
  await button(page, '重新发送').click()
  assert.equal((await resent).status(), 202)
  assert.equal(app.network.emails.length, 2)
  const tokens = app.network.tokens.map((form) => form.get('response'))
  assert.equal(new Set(tokens).size, 2)
  await pin.fill(app.network.emails[1].text.match(/\b\d{6}\b/)[0])
  await page.getByLabel('公开昵称').waitFor()
  assert.equal(app.network.tokens.length, 2)
  assert.equal(await page.locator('textarea').inputValue(), draft)
})

test('交互验证始终另起一行靠左，自动通过后不留空行', async (t) => {
  const { open } = await fixture(t)
  const page = await open()
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.turnstile = {
        render(el, opts) {
          const frame = document.createElement('div')
          frame.style.cssText = opts.size === 'compact'
            ? 'width:150px;height:140px' : 'width:300px;height:65px'
          frame.style.display = 'inline-block'
          el.append(frame)
          return frame
        },
        remove(frame) { frame.remove() }
      }`,
    }),
  )
  await button(page, '邮箱登录').click()
  const field = page.locator('[name=email]')
  await field.fill('reader@example.test')
  const frame = page.locator('.verification > div')
  for (const width of [1440, 390, 320, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await page.waitForFunction(
      (expected) => {
        const box = document.querySelector('.verification[data-visible] > div')
        return box?.offsetWidth === expected
      },
      width === 320 ? 150 : 300,
    )
    const challenge = await frame.boundingBox()
    const address = await page.locator('.email-flow .address').boundingBox()
    assert.equal(challenge.x, address.x)
    assert.ok(challenge.y >= address.y + address.height + 12)
    assert.ok(challenge.x + challenge.width <= width)
  }
  await frame.evaluate((el) => {
    el.style.display = 'none'
  })
  await page
    .locator('.verification[data-visible]')
    .waitFor({ state: 'detached' })
  assert.ok((await page.locator('.email-flow').boundingBox()).height <= 44)
  assert.equal(await field.inputValue(), 'reader@example.test')
})

test('获取前等待验证，令牌过期或被拒后可重试，不自动发信', async (t) => {
  const { app, open } = await fixture(t)
  const page = await open()
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.turnstile = {
        render(el, opts) { window.challenge = opts; return 'widget' },
        remove() { delete window.challenge }
      }`,
    }),
  )
  await button(page, '邮箱登录').click()
  const field = page.locator('[name=email]')
  await field.fill('reader@example.test')
  const send = button(page, '获取验证码')
  await page.waitForFunction(() => window.challenge)
  assert.ok(await send.isDisabled())
  await field.press('Enter')
  await page.evaluate(() => window.challenge['expired-callback']())
  await button(page, '重试').click()
  assert.equal(app.network.tokens.length, 0)
  await page.waitForFunction(() => window.challenge)
  await page.evaluate(() => window.challenge.callback('expired'))
  await send.click()
  await page.getByText('验证已失效，请重新验证后再试。').waitFor()
  assert.ok(await send.isDisabled())
  assert.equal(app.network.emails.length, 0)
  await page.waitForFunction(() => window.challenge)
  await page.evaluate(() => window.challenge.callback('email-retry'))
  await send.click()
  await page.locator('[name=pin]').waitFor()
  assert.equal(app.network.emails.length, 1)
  assert.equal(app.network.tokens.length, 2)
})

test('成功关联邮箱后保留未保存的联系地址，使用新会话发布', async (t) => {
  const { app, signIn, open } = await fixture(t)
  await signIn('青山', '1001')
  const page = await open()
  const contact = 'other@example.test'
  await button(page, '发言身份及联系方式').click()
  await page.locator('[name=contactEmail]').fill(contact)
  await button(page, '关联 邮箱').click()
  await page.locator('[name=email]').fill('link@example.test')
  await button(page, '获取验证码').click()
  await page.locator('[name=pin]').waitFor()
  const [message] = app.network.emails
  assert.equal(message.to, 'link@example.test')
  await page.locator('[name=pin]').fill(message.text.match(/\b\d{6}\b/)[0])
  await page.locator('[name=shareLoginEmail]').waitFor()
  assert.equal(await page.locator('[name=contactEmail]').inputValue(), contact)
  assert.equal(await page.locator('[name=shareLoginEmail]').isChecked(), false)
  await button(page, '发布评论').click()
  await page.getByText('发布成功').waitFor()
  const tokens = app.network.tokens.map((form) => form.get('response'))
  assert.match(tokens[0], /^email-/)
  assert.equal(tokens[1], 'ok')
  assert.deepEqual(
    await app.db.prepare('SELECT reader_id, mail FROM wl_Comment').first(),
    { reader_id: '1001', mail: contact },
  )
})

test('邮箱核验和资料保存返回残缺数据时，保留正文、重查身份并停止发布', async (t) => {
  const { app, signIn, open } = await fixture(t)
  await signIn('青山', '1001')
  const page = await open()
  let reads = 0
  page.on('request', (request) => {
    if (request.url().endsWith('/session')) reads++
  })
  const broken = (route) =>
    route.fulfill({
      json: { user: {} },
      headers: { [version]: 'a'.repeat(43) },
    })
  await page.route('**/auth/email/verify', broken)
  await page.route('**/profile', broken)
  await button(page, '发言身份及联系方式').click()
  const before = reads
  await button(page, '关联 邮箱').click()
  await page.locator('[name=email]').fill('link@example.test')
  await button(page, '获取验证码').click()
  await page.locator('[name=pin]').fill('123456')
  await page.getByText('无法确认操作结果', { exact: false }).waitFor()
  await button(page, '发言身份及联系方式').click()
  assert.equal(reads, before + 1)
  await page.locator('[name=website]').fill('https://new.example.test')
  await button(page, '发布评论').click()
  await page.getByText('无法确认操作结果', { exact: false }).waitFor()
  await page.getByText('青山').waitFor()
  assert.equal(reads, before + 2)
  assert.equal(await page.locator('textarea').inputValue(), draft)
  assert.equal(app.network.paths, 0)
})

test('GitHub 跳转等待期间锁定正文和授权入口，取消后恢复编辑', async (t) => {
  const { open } = await fixture(t)
  const page = await open()
  let starts = 0
  let navigations = 0
  page.on('request', (request) => {
    if (request.url().endsWith('/auth/github/start')) starts++
  })
  await page.route('https://github.com/**', () => {
    navigations++
  })
  // 浏览器导航未结束时 Playwright 会等待新页面，直接在原页面检查操作锁。
  const locked = await button(page, 'GitHub 登录').evaluate(async (element) => {
    const panel = element.closest('.auth')
    element.click()
    element.click()
    for (let i = 0; i < 50 && panel.contains(element); i++)
      await new Promise((resolve) => setTimeout(resolve, 50))
    await new Promise((resolve) => setTimeout(resolve, 300))
    const result = {
      waiting: panel.textContent.includes('正在前往 GitHub'),
      readOnly: document.querySelector('#comments textarea').readOnly,
      buttons: Array.from(
        panel.querySelectorAll('button:enabled'),
        (b) => b.textContent,
      ),
    }
    panel.querySelector('.github')?.click()
    panel.querySelector('.dismiss')?.click()
    return result
  })
  assert.deepEqual(locked, { waiting: true, readOnly: true, buttons: ['取消'] })
  assert.equal(starts, 1)
  assert.equal(navigations, 1)
  await button(page, 'GitHub 登录').waitFor()
  assert.equal(await page.locator('textarea').isEditable(), true)
  assert.equal(await page.locator('textarea').inputValue(), draft)
  assert.equal(
    await page.evaluate(() => sessionStorage.getItem('comments:github')),
    null,
  )
})
