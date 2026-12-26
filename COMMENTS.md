# 文章评论与絮语回应

交接记录 · 2026-12-25 · 登录版前后端已接通并通过本地联调，云端未部署

## 下次会话从这里开始

**上线目标是公开阅读、登录后发言。** 文章评论、絮语回应和所有回复统一支持 **GitHub OAuth 和邮箱验证码**。两条路径共用博客自己的 **Cookie + D1 Session**。暂不接 Apple，不开放游客发言，不设密码或独立注册页。读者能先写草稿，登录成功后由本人点发布。

**当前只做本地验证。** [博客组件](./app/components/comments/)和[评论 Worker](../blog-comments-api/README.md)已接入登录。GitHub 第三方授权和换取身份使用模拟服务。常规开发使用本地模拟发件箱，`mailtest` 已通过真实 Turnstile 验证并由 Resend 投递验证码。真实 GitHub 应用、HTTPS Cookie、Access 和云端路由尚未验证。第 5 节记录本地验收和后续测试范围。

- **发言流程**沿用[登录交互稿](./.scratch/comment-login/index.html)，视觉和文案以第 2 节的实际组件为准。可看[首次登录与回访](./.scratch/comment-login/flow.png)、[邮箱原地验证](./.scratch/comment-login/email-flow.png)、[桌面](./.scratch/comment-login/desktop.png)和[手机](./.scratch/comment-login/reply.png)。离线稿仅模拟交互，演示码 `246810` 仅限该稿，开发和线上服务均不得接受固定通用码。
- **只读布局**沿用[文章评论](./.scratch/comments-design/post.png)、[絮语列表](./.scratch/comments-design/list.png)和[絮语回应](./.scratch/comments-design/thought.png)。旧稿的游客表单已废弃。设计稿均在 Git 忽略的 `.scratch/` 下，换工作目录后可按第 2 节还原。
- **本地复测**先按[后端说明](../blog-comments-api/README.md)准备本地密钥并运行 `pnpm db:migrate`。使用两个终端，博客运行 `pnpm dev`，评论服务运行 `pnpm dev --mode blog`，访问 [localhost:5173](http://localhost:5173/thoughts)。普通构建默认关闭评论界面。

采用 **静态博客 + 同源评论 API + 独立 Waline Worker + D1**。读者用博客自己的 React 界面，博主通过受保护的 Waline 后台回复和审核。博客构建和发布不依赖评论服务。即使评论服务故障，读者仍能读完正文、翻篇和浏览列表。

## 当前进度

| 范围 | 状态 |
| --- | --- |
| [独立后端](../blog-comments-api/README.md) | 已完成 5 个本地迁移。读者认证、公开评论和管理后台通过 `pnpm check` 的类型检查、Biome、构建和 44 个测试。 |
| 前端设计 | 在博客实际组件上检查了 320–1440 px 的 17 个宽度、明暗主题、长昵称和邮箱、登录、回复和关联。 |
| 博客 | Vite 同源代理已覆盖评论和认证子路径。文章、絮语和回复共用一个编辑器。普通构建默认关闭评论。 |
| 读者认证 | 登录、首次署名、回访、关联、退出、过期和 GitHub 返回草稿恢复已本地验证。发言仍须本人点击发布。 |
| Cloudflare | 当前评论 Worker 只有本地配置。测试域名、同源 Route、真实 Access 策略、独立测试 D1 和生产部署均待完成。 |

## 1. 请求怎么走

```text
浏览器
  ├─ blog.rorytech.com/post/*、/thought/*、静态资源及其他路径
  │    └─ 现有 blog Worker → Static Assets
  │
  ├─ blog.rorytech.com/api/comments*              Cloudflare Route
  │    └─ blog-comments-api Worker
  │         ├─ 读取 → Waline → D1，不查 Session
  │         ├─ 登录 → GitHub 或邮箱验证 → D1 Session → Set-Cookie
  │         ├─ 会话、署名与关联 → D1
  │         └─ 发布 → 核验 Session、路径和 Turnstile → Waline → D1
  │
  └─ comments-admin.rorytech.com/*               独立管理域名，拟用
       └─ Cloudflare Access → 同一个 blog-comments-api Worker
                               └─ Waline /ui/ 和管理 API → 同一个 D1
```

**同源有利于复用连接，独立 Worker 保留部署边界。** 当前 [博客配置](./wrangler.toml) 用 Custom Domain 托管静态资源。给评论 Worker 单独注册 `blog.rorytech.com/api/comments*`，只接管这个前缀。评论请求直接到评论 Worker，博客无需添加服务端脚本或反向代理。现有游戏 API、静态文件和 404 行为保持原样。

Cloudflare 的 [Route 可在 Custom Domain 前匹配](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/#interaction-with-routes)。[匹配规则包含查询串](https://developers.cloudflare.com/workers/configuration/routing/routes/)，末尾需要通配符。[Worker 入口](../blog-comments-api/src/index.ts)和 [Vite 代理](./vite.config.ts)已覆盖 `/api/comments` 和第 3 节列出的子路径。Vite 不代理 `/api/comments-extra` 等相似前缀，Worker 精确校验主机、路径和方法。上线前在测试域名验证路由与回滚。

### 为什么先试同源

上次在香港入口和香港 D1 上实测，目标是读取 100 条主评论中的前 10 条。下表记录从需要数据到收完响应的时间，单位为 ms。

| 交错测试 | 样本 | P50 | P75 | P95 |
| --- | ---: | ---: | ---: | ---: |
| 临时新建连接 | 40 | 235 | 270 | 319 |
| 提前约 300 ms 建连 | 40 | 88 | 109 | 148 |
| 同一连接的第二次请求 | 80 | 83 | 102 | 132 |

同源请求有机会复用页面连接，浏览器也无需为跨域 JSON 提交发起预检。上表来自独立 `workers.dev` 域名和 Node.js HTTP/2 客户端，尚未测浏览器、真实同源路由或跨区访问。长文读完后连接可能已关闭。**默认不加全站 preconnect**。若实测同源仍频繁重连，再对比提前取数和预连接。登录和回调依赖博客同源 Cookie，切换域名需重新设计会话边界。

## 2. 博客构建与前端交互

| 位置 | 改动 |
| --- | --- |
| [文章详情](./app/routes/post.tsx) 与 [絮语详情](./app/routes/thought.tsx) | 在 `AdjacentNav` 之后放共用的 `Comments`，标题分别为「评论」「回应」。放在正文和目录范围外，避免载入时移动翻篇按钮。 |
| [絮语列表](./app/routes/thoughts.tsx) | [ThoughtCard](./app/components/thought-card/index.tsx) 已用 `href` 区分列表和详情。仅有 `href` 时，在 `ArticleWrapper` 后、`article` 内放气泡图标和「回应」链接，指向 `href + '#comments'`。不改列表外层结构，不挂载评论或加载评论分包。 |
| 首页、文章列表、游戏页、404 | 不请求评论或验证码，不预加载评论模块。 |
| [Velite](./velite.config.ts) 与 [详情数据](./lib/content.server.ts) | 过滤草稿后统一计算 `commentPath = item.commentPath ?? item.url`，构建期检查路径合法且全站唯一。详情和路径清单共用这个值。 |

### 评论归属与发布

文章键为 `/post/<slug>`，絮语键为 `/thought/<slug>`。slug 只含英文字母、数字、下划线和连字符，区分大小写，不含域名、参数、片段或尾斜杠。改标题无需迁移。改文件名时在 frontmatter 中用 `commentPath` 保留旧键，并在 [重定向表](./public/_redirects) 把旧 URL 转到新 URL。旧键继续关联原讨论，不能分配给另一篇内容。

由 [静态资源生成脚本](./scripts/gen-static.mjs) 从 Velite 产物生成 `/comment-paths.json`，内容为不重复的 JSON 字符串数组，例如 `["/post/example", "/thought/example"]`。只列已发布的评论键。清单随博客一起发布和回滚，新增文章无需重新部署评论 Worker。改名后清单保留旧键，撤稿时移除对应键。

评论 Worker 仅在已登录读者提交 `POST /api/comments` 时从当前环境的 `SITE_URL` 读取清单，精确匹配 `path`。清单路径位于评论 Route 之外。键不存在返回 404。清单不可用、格式错误、重定向、超过 1 MiB 或读取超过 5 秒，均在评论写库前返回 503。读取和登录不依赖清单。撤稿会停止新发言，若要隐藏历史讨论，需在后台另行处理。首版不加自定义缓存，清单读取耗时计入提交延迟。

### 前端结构

沿用 React、Tailwind 和主题变量。表单样式与提交逻辑随表单分包加载。只有选择邮箱登录或关联邮箱时，才加载邮箱表单和 `input-otp`。

```text
app/components/comments/
  index.tsx       静态锚点、局部错误边界、触发加载、请求取消、失败重试
  thread.tsx      评论列表、加载更多、展开回复、选择回复对象
  composer.tsx    正文、登录切换、会话过期和提交状态
  email-login.tsx 邮箱、验证码输入、重发和关联
  identity.tsx    首次署名、联系方式、关联入口和退出
  verification.tsx  按需加载 Turnstile，过期与失败重试
  composer.css    表单布局、可选字段和触控尺寸
components/ui/input-group.tsx  共用边框和焦点样式的输入组
components/ui/input-otp.tsx    验证码输入和逐位显示
lib/comments.ts   公开接口类型、显示昵称和读取
lib/submit-comment.ts  认证和评论 POST、公开错误转换
lib/comment-draft.ts   GitHub 返回时核对页面、补读列表并恢复回复
```

### 界面定稿

沿用[博客主题](./app/globals.css)、正文栏宽度、系统字体和 Lucide 图标。明暗色均使用现有变量。设计稿的[样式](./.scratch/comments-design/comments.css)可供核对尺寸。

| 位置 | 样式与交互 |
| --- | --- |
| 详情页 | 只有详情页展示讨论。翻篇导航下方留 32 px，细横线下是左对齐标题和右侧蓝色笔形图标加「写评论」或「写回应」。标题桌面 21 px、手机 19 px。空列表只保留一处「写下第一条评论」或「写下第一条回应」入口。 |
| 主评论 | 平铺排版，讨论组间用细横线分隔。无头像、卡片或总数。首行左侧依次是昵称、时间，右侧是「回复」。时间用弱化色，桌面显示 `YYYY-MM-DD HH:mm`，宽度 ≤ 480 px 只显示日期。正文 16 px、行高 1.8，保留换行，长串可折行。 |
| 回复 | 所有回复只缩进一层，左侧 2 px 细竖线，桌面内距 21 px、手机 15 px。正文 15 px。回复另一条回复时，昵称后用弱化色显示 `@对方昵称`。直接回复主评论或父项不可见时省略。默认 3 条，超出显示「展开另外 N 条回复」，展开后可收起。 |
| 读者昵称 | 有 `website` 时保持普通昵称的字色，加 1 px 淡下划线，偏移 3 px，悬停或聚焦时变蓝。去掉外链箭头。新窗口打开，设置 `rel="nofollow ugc noopener noreferrer"`。无网站就显示纯文字。 |
| 博主签名 | 仅凭接口的 `isAuthor === true` 启用。借用[首页](./app/routes/home.tsx)的蓝色斜体，显示 *Rory*，不加句点、手柄、动效或「博主」标签。用 `var(--link)`、Georgia、18 px、正常字重、行高 1.2、字距 `-0.035em`。历史同名游客仍按普通昵称渲染。首页保持原样。 |

### 发言表单与登录

不在导航栏加登录入口。点击「写评论」或「写回应」在标题下展开，点击「回复」在目标留言下展开。正文立即获得焦点，随输入增高。回复对象和字数放在正文下方同一行，操作区用一条细线隔开。**登录只替换正文下方的操作区，绝不自动发布。**

| 状态 | 读者看到的操作 |
| --- | --- |
| 未登录 | 正文下方直接显示「GitHub 登录」「邮箱登录」和「取消」。可以先写，也可以先登录。 |
| GitHub | 点击后在当前标签页前往 GitHub 登录并授权，回到原文、原回复位置。拒绝授权或返回时仍可改用邮箱。博客不收集 GitHub 密码。 |
| 邮箱 | 邮箱地址和「获取验证码」共用一个边框。左箭头返回登录方式，右侧 × 取消。发送成功后显示收件地址、验证码和重发倒计时，左箭头可换邮箱。验证码用**一个**输入框分六格显示，自动聚焦，不显示占位文字。支持整串粘贴和系统自动填充，填满自动核验，出错可原地重试。 |
| 首次登录 | 「公开昵称」默认为空，读者自行填写。未填写或只输入空白时禁用发布。首次发布时确认昵称，确认后不可修改，重名提示「这个昵称已被使用，换一个吧。」 |
| 已登录 | 显示当前署名、「取消」和带纸飞机图标的「发布」。点击署名可展开联系方式、关联另一种登录方式或退出。再次发言只需填写正文。 |
| 发布中 | 纸飞机原位换成旋转图标，保留「发布」和按钮宽度，沿用禁用颜色。保存资料和提交期间禁用评论区按钮及输入框。失败后保留草稿，恢复编辑。 |
| 会话过期 | 原地提示「登录已过期，请重新登录。」重新登录后展示当前署名，等待本人再次点击发布。查询出错时提供重试，不退回游客提交。 |

「联系方式」选填，默认折叠。网站随评论或回应公开，联系邮箱仅博主可见。邮箱登录时单独提供「允许博主通过登录邮箱联系我」开关，默认关闭。GitHub 登录时可另填联系邮箱。两种登录方式都不默认公开个人主页。收取登录验证码不代表同意联系或订阅。

邮箱输入和发送始终同排。操作区内宽不足 440 px 时，验证码和重发按钮移到收件地址下方。视口宽度 ≤ 750 px 时发布按钮视觉高度 **32 px**，字号 13 px，圆角 6 px，点击范围至少 44 px。手机输入框字号至少 16 px。文章页宽度 ≤ 940 px 时，展开编辑器和联系方式会为右下角的目录和回顶按钮预留滚动空间。仅保留必要的隐私和错误提示，不显示 IP 限流说明或验证成功文案。

### 草稿和登录返回

- 在同一编辑器内关联邮箱，保留尚未提交的网站、联系地址和分享选择，包含已清空的值。切换账号清除旧资料。关联 GitHub 前若有未保存的联系方式，先提示用户确认。联系方式不进入草稿。
- 等待 GitHub 页面打开时锁住输入和其他操作，允许取消。跳转失败或等待超过 20 秒会恢复编辑，浏览器从缓存返回时重新查询会话。

- 常规编辑仍用页面内存。取消或切换回复对象保留正文，切换文章或絮语时清空。邮箱验证全程保留正文、回复对象和滚动位置。
- GitHub 跳转前，临时将正文、当前页面路径、`commentPath`、`parentId`、必要的翻页和定位信息存入当前标签页的 `sessionStorage`，有效期 10 分钟。页面路径用于返回，`commentPath` 用于核对归属，两者在文章改名后可能不同。存储失败时保留当前编辑器，提供邮箱方式。
- 授权成功、取消或失败返回后，只在原页面匹配时恢复草稿。从第一页查找回复，最多补读到离开时已加载页数的下一页，找到后自动展开。找不到目标则保留正文、提示重新选择，不能改发成主评论。恢复后清除临时副本，过期、放弃或切换内容时丢弃。草稿不进入 OAuth 参数、URL、日志或第三方服务。

### 加载时序

1. **预渲染**输出稳定的 `<section id="comments">`、标题和操作入口。构建期 loader 不查询评论。入口随详情路由加载，列表和表单代码拆开，避免被静态导入拉回首包。
2. **长文**用 IntersectionObserver 观察锚点，初始下边距取 600 px。进入范围时同一轮启动 `import('./thread')` 和第一页 GET。两者并行，列表加载成功后复用这份结果，禁止挂载再请求一次。
3. **短絮语**若首屏已命中，先让正文完成首次绘制，再在空闲时启动，设置有界等待。点击「回应」、直接访问 `#comments` 或从列表跳入时立即加载，不等待滚动。预留紧凑的加载区域，已有正文不移动。
4. **准备发言**时并行加载表单和查询 Session，查询期间可以输入。打开邮箱表单或已登录且准备提交时才加载 Turnstile。只读用户不发会话请求，不加载认证分包、验证脚本、头像、富文本解析器或 Waline 客户端。
5. **切页**以 `commentPath` 作为组件 key。清理观察器、空闲任务和未完成的 GET，用当前请求标识丢弃迟到结果。处理 StrictMode 重挂载和快速点击，保证同一页同一时刻只有一个有效读取。提交中的 POST 不自动重放。

### 故障隔离

静态锚点和标题始终保留。在其下用独立的 React `ErrorBoundary` 包住全部评论交互组件，渲染异常只替换评论区，避免触发[根级错误边界](./app/root.tsx)。异步导入、网络请求和验证码加载失败由调用处处理。列表或表单分包加载失败时允许重试，验证码失败时仍能阅读评论。

读失败只在评论区显示「重试」，空列表按内容类型显示「写下第一条评论」或「写下第一条回应」。读取更多时保留已有内容，按 ID 去重。加载更多、登录、回复和重试可用键盘操作，状态变化通过 `aria-live="polite"` 提示。

## 3. 同源接口

评论 Worker 自己处理读者认证和会话。评论读写通过 `createWalineWorker().fetch()` 在进程内调用 [Waline 原生 API](https://waline.js.org/reference/server/api.html)。适配层负责身份、路径、回复关系、字段转换、错误映射和响应裁剪。分页、评论存储和审核沿用 Waline。

### 登录与会话接口

下表路径均相对于 `/api/comments`。请求字段、响应示例和限额见[读者接口](../blog-comments-api/README.md#读者接口)。认证响应和重定向均设 `Cache-Control: no-store`。POST 只接收同源 JSON，校验 `Origin` 与 `SITE_URL` 完全一致。GitHub 回调单独按下述规则校验。

| 方法与路径 | 用途及结果 |
| --- | --- |
| `GET /session` | 未登录或已过期返回 200 和 `{"user":null}`。有效时返回本人的公开昵称、已关联方式及表单所需的本人设置，昵称为空表示待确认。存储故障返回 503。 |
| `POST /auth/github/start` | 发起登录或关联。Worker 建立一次性授权流程，返回 GitHub 授权地址供浏览器跳转。 |
| `GET /auth/github/callback` | 校验本次流程并在服务端换取身份。成功后设置 Cookie，303 返回原文的 `#comments`。取消或失败时携带 `?commentAuth=状态#comments`，恢复后移除参数。无法确认来源时回首页。 |
| `POST /auth/email/send` | 接收 `email`、登录或关联意图 `intent` 和一次性令牌 `turnstile`。受理后返回 202 及可重发时间，对新老邮箱响应一致。 |
| `POST /auth/email/verify` | 核验当前流程的 6 位码。成功后设置 Cookie，返回与会话查询一致的本人信息。 |
| `POST /profile` | 需要有效 Session。首次原子占用昵称，后续只更新选填联系方式。仅在首次或有更改时保存，成功后再提交评论。 |
| `POST /logout` | 撤销当前 Session 并清除 Cookie。重复调用返回 204。 |

**跨标签页切换。** 有效的会话查询、邮箱核验和资料保存响应通过 `X-Comment-Session` 返回会话版本。版本随登录或关联轮换，仅保存在当前编辑器内存中，不能用于登录。发言、保存资料、退出及两种关联请求必须带上页面所见版本。保存资料和随后发言使用同一版本。版本不符时保留正文和回复对象，清除旧身份、联系方式和验证状态，重新查询会话，等待本人再次确认。认证成功响应缺字段也会中止操作，禁止继续发布。

**GitHub。** 采用 [OAuth App 网页授权流程](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)，只需[公开信息权限](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)，不申请私有仓库和私人邮箱权限。按环境固定回调地址。随机一次性 `state` 绑定发起浏览器、用途和本站返回路径，配合 PKCE S256。Worker 校验有效期、匹配关系和单次消费，在服务端换取令牌并读取 GitHub 的稳定[用户 ID](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/best-practices-for-creating-an-oauth-app)，用完丢弃令牌。只允许返回本站文章或絮语详情，无法确认来源时回固定安全页，禁止任意重定向。最终 URL 不带授权码、令牌或会话 ID。

**邮箱。** 验证码绑定地址、浏览器和用途，服务端生成并仅存带密钥的校验值。5 分钟过期、30 秒后可重发，每个码最多尝试 5 次。重发使旧码失效，验证成功原子消费。对地址和 IP 分别限制发送与验证次数，重发不能清空累计限额。验证码错误和过期统一返回 400 `invalid_code`，限流返回 429 和 `Retry-After`。发信不可用时只暂停邮箱入口，保留 GitHub 和已有会话。参见 [OWASP 一次性验证码建议](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html#one-time-password-otp-handling-and-storage)。

登录和关联邮箱都复用评论区的 `Verification` 组件。首次发送与每次重发分别获取 `email_send` 令牌，冷却结束后才重新加载组件。Worker 在生成验证码前通过 Siteverify 核对操作和站点主机名。验证失败返回 403 `invalid_turnstile`，保留旧码，不自动发信。核验六位码无需 Turnstile。发布评论另取 `comment` 令牌。

同一邮箱表单按规范化地址分别记录发送和核验的等待时间。首次发送遇到 429 时留在邮箱输入页，禁用获取按钮。核验遇到 429 时只锁定验证码输入，重发倒计时照常运行，重发成功也不提前解除核验限制。两者均按 `Retry-After` 秒数恢复，缺少有效正整数时暂等 30 秒。到期后由读者重试。

**账号关联。** 首次验证创建读者账号，回访按登录方式和稳定标识找回。只有已登录读者主动点击「关联」，并验证另一种方式后才允许绑定。流程须绑定原会话和账号，完成时重新核验。身份已属于其他账号时保留原会话。邮箱返回 409 `identity_in_use`，GitHub 回调通过 303 返回同名状态。禁止按同名、联系方式、GitHub 公开邮箱或历史游客邮箱自动合并。

### Cookie + D1 Session

1. 两种登录成功后都由 Worker 签发新的高强度随机会话 ID。浏览器 Cookie 只存该 ID，D1 存其摘要、读者 ID、创建时间和到期时间。登录或成功关联时轮换 ID，旧 ID 失效。浏览器不持有 GitHub 令牌、Waline JWT 或刷新令牌。
2. 会话 Cookie 名为 `comment_session`，设置 `HttpOnly`、`Secure`、`SameSite=Lax`、`Path=/api/comments`、`Max-Age=2592000`，省略 `Domain`。有效期固定 30 天。本地 HTTP 开发时省略 `Secure`。路径限制随请求发送的范围，权限由服务端校验。见 [MDN Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)。
3. 浏览器自动随同源请求带上 Cookie。Worker 对受保护的请求逐次校验会话、到期时间和账号状态，从服务端取得身份。客户端只通过 `GET /session` 读取本人状态，不将凭据放入 Web Storage。公开评论 GET 不查会话，即使收到 Cookie 也不改变列表内容。
4. 退出时删除当前会话并用相同作用域清除 Cookie。封禁时撤销该账号全部会话并阻止再次登录。过期以服务端时间为准，定期清理失效记录。参见 [OWASP 会话管理建议](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)。

### 读取

```http
GET /api/comments?path=%2Fpost%2Fexample&page=1
```

内部调用 `GET /api/comment`，固定 `pageSize=10`，主评论按置顶优先、时间倒序排列。公开接口把 Waline 的 `data.data` 转成 `items`，把 `children` 转成 `replies`。

```json
{
  "page": 1,
  "totalPages": 1,
  "items": [
    {
      "id": "42",
      "name": "小林",
      "website": "https://example.com/blog/",
      "text": "这个做法在手机上也适用吗？",
      "time": 1798106400000,
      "isAuthor": false,
      "replies": [
        {
          "id": "43",
          "parentId": "42",
          "name": "Rory",
          "text": "适用，我把手机上的步骤补进文章了。",
          "time": 1798107000000,
          "isAuthor": true
        }
      ]
    }
  ]
}
```

- `totalPages` 按可见主评论计算，用于决定是否显示「加载更多」。首版不返回 `count`，也不额外查询总数。Waline 0.3.0 会把隐藏主评论下仍为公开状态的回复计入总数，可能出现列表为空但计数为 1 的情况。
- 时间为 Unix 毫秒，ID 统一为字符串。博主签名由 Worker 按第 4 节的可信绑定判定，昵称不能证明身份。
- GET 和提交成功的 201 使用同一份公开字段白名单。主评论和回复都可带 `website`，未填写或读取时校验不通过则省略。公开响应不含邮箱、IP、头像哈希、读者 ID、登录方式、第三方账号或会话字段。
- 回复按时间正序在同一层展示，通过 `parentId` 表达回复关系。主评论隐藏时整组不可见。仅中间回复隐藏时，其余可见回复保留，找不到直接父项时省略引用。每组先显示 3 条，其他点击展开。
- **10 条主评论不等于 10 条记录。** 实测 10 条主评论带 90 条回复，Waline 返回全部 100 条，原始 JSON 约 53 KB。折叠只减少渲染。先记录返回条数、体积和实际延迟，超出预算再评估独立的回复分页。禁止悄悄截断数据。
- 公开实例用 `services.markdown.render` 原样返回文本，禁用头像生成。React 用文本节点和 `white-space: pre-wrap` 展示，禁止把内容传进 HTML 或 MDX 渲染器。管理端保留 Waline 默认渲染。两端读取同一份原文。

### 署名与联系方式

`POST /api/comments/profile` 仅修改当前会话所属读者的资料。首次发布时在同一次用户操作中先保存资料，再发评论。资料已保存而发布失败时，重试复用已确认的身份。改动只影响后续发言。

| 字段 | 规则 |
| --- | --- |
| `name` | 首次必填，去掉首尾空白后为 1–32 个 Unicode 码点。展示保留原写法，唯一键按 NFKC、忽略大小写和空白处理，拒绝不可见控制字符、空键和保留名 Rory。由 D1 唯一约束处理并发重名。确定后不能在发言时换名。 |
| `website` | 选填，显示为昵称链接。完整 HTTP 或 HTTPS 地址，最长 2,048 个字符，不含用户名、密码、空白或反斜杠。 |
| `contactEmail` | 选填，仅供博主联系。沿用[联系方式校验](../blog-comments-api/src/contact.ts)，最长 254 个字符，@ 前最多 64 个字符。不得用来登录、关联或找回账号。 |
| `shareLoginEmail` | 仅在用户明确勾选后为真，Worker 从已验证的邮箱身份取值，不采信客户端代填的登录邮箱。与手填联系邮箱互斥，默认关闭。 |

省略字段保留原设置，明确清空网站或联系邮箱、取消授权后不再写入新的评论。过往公开链接和已提交的联系信息属于当时的评论记录。复用同一昵称提交资料应幂等。资料接口和评论接口各自拒绝未定义字段。

### 发布与回复

**所有主评论和回复都要求有效会话和已确认的昵称。** 旧请求无会话返回 401，已登录时额外提交游客署名字段也会被拒绝。读取协议保持兼容。

```http
POST /api/comments
Content-Type: application/json
```

```json
{
  "path": "/post/example",
  "text": "谢谢，我在手机上试过了。",
  "parentId": "43",
  "turnstile": "<Turnstile 一次性令牌>"
}
```

| 博客字段 | Waline 字段 | 约束 |
| --- | --- | --- |
| `path` | 读 `path`，写 `url` | 必填。仅允许规范的文章和絮语路径，拒绝完整 URL、路径穿越、查询串和片段。写入还须命中已发布路径清单。 |
| `text` | `comment` | 必填。去掉首尾空白后为 1–2,000 个 Unicode 码点。 |
| `parentId` | `pid` | 主评论省略。回复只传直接父项的 ID，使用正整数的十进制字符串。根 ID 由服务端推导。 |
| `turnstile` | `turnstile` | 必填。令牌最长 2,048 个字符，由 Waline 在服务端验证一次。缺失密钥时关闭提交，读取继续可用。 |

Worker 从当前读者资料写入 `nick`、可选的 `link` 和经授权的 `mail`，同时记录内部读者 ID。提交体只接受表中字段，拒绝 `name`、`email`、`website`、`user_id`、`reader_id`、`isAuthor`、`rid`、`pid` 等额外字段。邮箱验证码和 GitHub 授权码均不进入评论接口。

主评论无需查找父项。回复在公开实例的 `preSave` 中通过 `createD1Models(DB).Comment.select` 校验。

1. 按 `pid` 读取直接父项，确认状态为 `approved` 且 `url` 与提交路径相同。
2. 父项是主评论时，令 `rid = pid`。父项是回复时，沿用它的 `rid`，并确认该根记录确实是同一路径下已公开的主评论。
3. 任一项缺失、隐藏、跨文章或关系异常，统一拒绝并返回 409。校验通过后将推导出的 `rid` 写入待保存记录。上例中回复 `43`，最终保存 `pid=43`、`rid=42`。

### 写入结果与错误映射

**前端只处理公开接口的 HTTP 状态和错误体中的 `code`。** Worker 负责检查 Waline 的 `errno`。0.3.0 的重复提交、发言过快和钩子拒绝都会返回 HTTP 200、`errno=1001`。通过 `onError` 捕获当前请求的 `error.code` 和必要的拒绝原因，按下表映射。错误信息只保存在本次调用内，禁止使用模块级可变状态或匹配本地化的 `errmsg`。

| 来源 | 公开状态 | 客户端行为 |
| --- | --- | --- |
| 保存成功且已公开 | 201 | 直接返回单条评论对象。回复带 `parentId`，插入对应讨论。主评论带 `replies: []`，回到第一页，按 ID 去重。 |
| 保存成功但未公开 | 202，响应体为空 | 跳过 JSON 解析，清空已提交草稿并提示「已提交，审核后显示」。 |
| 参数错误 | 400 `invalid_request` | 保留输入，提示修正。 |
| 缺少、过期或被撤销的会话 | 401 `login_required` | 保留草稿并原地登录，成功后手动确认发布。 |
| 来源不符、账号禁用或 Turnstile 失败 | 403 `forbidden`、`account_disabled` 或 `invalid_turnstile` | 仅 Turnstile 失败时刷新验证，避免反复弹出登录。 |
| 路径未收录 | 404 `unpublished` | 提示该内容当前不可评论。 |
| 有效会话与编辑器版本不符或缺版本 | 409 `session_changed` | 重新查询身份，保留正文，不自动重试写入。 |
| 昵称未确认或已被占用 | 409 `profile_required` 或 `name_taken` | 展开昵称输入框，保留正文和登录状态。 |
| 短时间重复提交 | 409 `duplicate` | 提示内容重复，保留输入。 |
| `HOOK_REJECTED` 且原因为回复关系无效 | 409 `invalid_parent` | 提示回复对象已失效，允许取消回复或刷新列表。 |
| 请求体超过 32 KiB 或媒体类型不符 | 413 `body_too_large` 或 415 `unsupported_media_type` | 保留输入，检查请求体和 JSON 类型。 |
| `COMMENT_TOO_FAST` | 429 `too_fast` | 保留输入，提示稍后再试。 |
| 清单不可用、提交关闭、缺少验证码密钥或可信连接 IP | 503 `not_submitted` | 保留输入，提示「暂时无法提交，请稍后再试。」 |
| 未识别的上游错误、超时或网络中断 | 502 `upstream_error`、其他 5xx 或无响应 | 结果可能已落库。保留草稿，提示先刷新确认，不自动重放。 |

公开错误体仅含 `code`，例如 `{"code":"invalid_parent"}`。只有明确在写入前拒绝的 503 才带 `not_submitted`。不透传 Waline 原始错误。

客户端提交期间禁用重复点击。D1 触发器拦截并发重复写入，规则见第 4 节。

## 4. 管理、隐私与运行环境

### 公开与管理实例

同一 Worker 按主机分流，两个 Waline 实例共用 D1，分别按白名单传入配置。关闭评论 Worker 的公共 `workers.dev` 和预览地址，未知主机直接拒绝。博客原有预览设置保持不变。

| 实例 | 访问与配置 |
| --- | --- |
| 博客 | 只开放第 3 节列出的同源接口。读者认证在 Worker 内完成，不对外开放 Waline 的注册、登录、OAuth、用户或管理接口。只有公开评论实例接收 `TURNSTILE_SECRET`，缺失密钥时在调用 Waline 前拒绝发布。 |
| 管理 | 先为整个管理域名配置 [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/)，仅允许博主，再绑定域名。Worker 校验 `ctx.access.aud` 与 `ADMIN_ACCESS_AUD` 一致。确认保护生效后，通过 `/ui/` 注册首个管理员。保留 Waline 登录，支持回复、审核和删除。管理实例不传 `TURNSTILE_KEY` 或 `TURNSTILE_SECRET`。 |

**署名与管理权限分离。** Waline 空库的首个注册账号会成为管理员。读者账号独立存储，不调用 Waline 注册，不将读者 ID 填入 `wl_Comment.user_id`。后台回复仍按 Waline 的 `administrator` 和有效 `user_id` 识别。若博主要在博客前台直接回复，由部署者在服务端显式绑定自己的稳定读者 ID，仅赋予 *Rory* 署名，不授予后台权限。未绑定时只有后台回复显示博主签名。昵称、邮箱和 GitHub 用户名均不能触发此标识。

Waline 0.3.0 配置 Turnstile 后，注册和登录也会校验令牌。管理实例如果只收到 Secret，后台页面拿不到站点密钥，注册和登录都会返回 403。目前已通过 `WALINE_ADMIN_MODULE_ASSET_URL` 将后台脚本固定为 `@waline/admin@0.37.0`，与 Worker 一起做升级回归。

### 防滥用与隐私

- 使用[同源校验](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#checking-the-origin-header)保护写操作。Worker 自行读取会话 Cookie，重建内部请求时仅传必要字段和可信连接 IP，不向 Waline 透传 Cookie、Authorization、OAuth 参数或任意上游查询参数。公开响应按字段白名单生成并设 `Cache-Control: no-store`。
- `COMMENTS_ENABLED="true"` 且身份校验通过才允许提交，关闭后仍可阅读和退出。保留 Turnstile、IP 限流和 `COMMENT_AUDIT` 审核开关。[Turnstile 令牌](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) 有效期 5 分钟且只能使用一次，登录返回后不能复用旧令牌。它负责防滥用，邮箱验证码仅用于验证身份。
- **查重按账号、评论路径、直接回复对象和正文限定短时间窗口**，窗口为 60 秒，主评论使用空父项。不同账号、回复不同的人或超过窗口都不算重复。保留独立频率限制，现有每 IP 60 秒一次仍可能触发 429，联调时分开验收。查重不使用昵称、邮箱和网站。
- Waline Core 0.2.0 的默认查重没有时间和回复对象条件，且早于 `preSave` 执行。[Waline 适配层](../blog-comments-api/src/waline.ts)已替换默认查重，数据库另用 `prevent_duplicate` 防并发重复。路径、父项、限流和审核校验保留。
- 两个实例均禁用基于邮箱的头像生成，关闭地区和设备展示。D1 仍保存 IP 用于限流。应用日志、追踪和错误响应不记录邮箱、IP、正文、验证码、Cookie、OAuth 参数或令牌。回调路径需复查查询串脱敏。

### 部署与数据库

同级独立项目 [blog-comments-api](../blog-comments-api/README.md) 已固定 `@waline/worker@0.3.0` 和 pnpm 锁文件。[Worker 配置](../blog-comments-api/cloudflare.config.ts) 使用 `cf` CLI，D1 绑定名为 `DB`。当前配置仅供本地使用，未绑定远端数据库或路由。

```text
blog-comments-api/
  src/index.ts          按来源和路径分流，校验管理端 Access 身份
  src/auth.ts           认证路由，GitHub 和邮箱流程分别见 github.ts 和 email.ts
  src/session.ts        会话、身份关联和清理，署名设置见 profile.ts
  src/comments.ts       校验入参和已发布路径、调用 Waline、裁剪字段并转换错误
  src/contact.ts        校验选填联系方式，公开读取时复查网站链接
  src/waline.ts         隔离实例配置，处理纯文本、回复关系、查重和请求内错误捕获
  migrations/           维护项目索引和认证迁移，保留上游迁移原样
  test/                 用构建后的 Worker 和独立本地 D1 测试公开协议、管理与迁移
```

**登录版已加入 [0005_reader_auth.sql](../blog-comments-api/migrations/0005_reader_auth.sql)。** 正文和标题仍由 MDX 管理。在原有 D1 中保留 Waline 的原始迁移和现有数据，增加以下存储。

| 数据 | 约束 |
| --- | --- |
| 读者及身份 | 读者表存内部 ID、可空的唯一昵称键、展示名、状态和选填联系方式。身份表按「登录方式 + 稳定标识」唯一绑定读者，标识取 GitHub 数字 ID 或已验证邮箱。邮箱规范化规则在发送、核验和绑定时保持一致，不自行折叠别名。 |
| 会话与临时验证 | 会话摘要唯一，按读者和到期时间建立必要索引。验证码、OAuth 临时状态和限流记录与会话分开，短期留存并清理。 |
| 评论归属 | `wl_Comment` 新增可空的 `reader_id`，由 Worker 在同一次评论写入中赋值。旧游客留言和后台留言保持空值，不按同名或邮箱追认。继续使用 `nick`、`mail`、`link` 存当次署名和联系方式。 |

`pnpm db:migrate` 先执行 Waline 随包的 3 个迁移，再按顺序执行项目迁移 0004 和 0005。 [0004_comment_ip_time.sql](../blog-comments-api/migrations/0004_comment_ip_time.sql) 为 `wl_Comment` 增加联合索引 `wl_comment_ip_time (ip, insertedAt)`。在 2,000 条背景评论和 1 条命中记录上，[本地 D1 测试](../blog-comments-api/test/migrations.test.ts) 确认限流查询从全表扫描变为索引范围查找，`rows_read` 从 2,001 降至 2。该结果只覆盖这一条查询，完整提交的扫描量仍需在测试 D1 复测。

| 环境 | 连接方式 | 数据隔离 |
| --- | --- | --- |
| 本地后端 | 在后端项目运行 `pnpm dev`。公开接口为 `http://localhost:8789/api/comments`，后台为 `http://127.0.0.1:8789/ui/`。两者按主机区分。 | 本地 D1、模拟 Access、Turnstile 测试密钥、[样例清单](../blog-comments-api/test/fixtures/comment-paths.json) |
| 博客本地联调 | Vite 转发评论请求时保留 Host 和 Origin。后端用 `--mode blog` 将 `SITE_URL` 切换到 `http://localhost:5173`，由博客提供清单。GitHub 回调也经过同一代理。 | 使用本地 D1 和测试密钥，清单与 Velite 的已发布内容一致 |
| 本地真实发信 | 博客目录运行 [`pnpm dev:mailtest`](./README.md#本地测试真实邮件) 启动前后端。通过 `localhost:5173` 测试登录和重发。 | 共用本地 D1，独立读取 `.env.mailtest.local` 和 `.dev.vars.mailtest`，调用真实 Turnstile 和 Resend |
| 预览 | 默认不启用评论，需要联调时显式配置独立测试路由 | 独立测试 D1 和对应预览清单，绝不回退到生产 |
| 生产 | 同源 Route 和受保护的管理域名 | 生产清单和独立生产 D1，优先亚太区，部署后核对实际落点 |

生产配置中 `SITE_URL` 指向博客，`SERVER_URL` 指向管理服务。各环境独立配置 GitHub OAuth App、回调地址和密钥。生产回调拟为 `https://blog.rorytech.com/api/comments/auth/github/callback`。GitHub 客户端密钥、`EMAIL_CODE_SECRET`、`TURNSTILE_SECRET` 和管理端专用的 `JWT_TOKEN` 放入 Worker Secrets，禁止写入博客构建产物。真实 Cookie 和 OAuth 回调在 HTTPS 测试域名验收。

登录和关联邮箱的验证码由评论 Worker 通过 [Resend](../blog-comments-api/README.md#resend-验证码邮件) 发送。先验证发信域名，再将 `EMAIL_FROM` 和 `RESEND_API_KEY` 配为 Worker Secrets。本地开发用模拟发件箱，自动化测试拦截 Resend 请求。同一环境内，发信和提交评论共用一组 `VITE_TURNSTILE_SITE_KEY` 和 `TURNSTILE_SECRET`，分别申请一次性令牌。

生产环境可沿用已验证的 `mail.rorytech.com`。单独创建仅限该域名的 [Resend Sending access 密钥](https://resend.com/docs/dashboard/api-keys/permissions)，以便独立轮换。另建生产 Turnstile 组件，仅配置 `blog.rorytech.com`，[排除本地测试主机](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)。将公开站点密钥注入博客构建，私钥只放在生产评论 Worker。

## 5. 实施与验收

### 登录版本地联调（已完成）

- **开发库升级**已在本地备份后执行 0005。原有 6 条留言和 Waline 用户的原始字段逐条比对一致，历史留言的 `reader_id` 全部为空。保留 `.dev.vars` 原值，仅补齐随机的 `EMAIL_CODE_SECRET`。测试账号和新发言使用隔离 D1。
- **自动化**在博客目录执行 `node --test test/comments.test.mjs`，用 Node.js 24 复测[草稿、提交与限流响应](./test/comments.test.mjs)。后端运行 `pnpm check`，覆盖[认证](../blog-comments-api/test/auth.test.ts)、评论、后台和迁移。
- **编辑器回归**使用 [Chrome 和隔离 D1](./scripts/check-comment-editor.mjs)，覆盖跨标签页切换、取消与完成邮箱关联、认证响应损坏及 GitHub 慢跳转。两仓安装依赖后，在有 Chrome 的机器上从博客目录执行以下命令。脚本只读取本地构建产物，模拟外部请求。

  ```sh
  pnpm --dir ../blog-comments-api build
  VITE_COMMENTS_ENABLED=true VITE_TURNSTILE_SITE_KEY=1x00000000000000000000BB pnpm build
  pnpm test:comments:browser
  ```

- **Chrome 与本地 Worker**通过 Vite 同源代理和本地 D1 测试邮箱登录。用模拟发件箱取当次随机验证码，验证错码重试、粘贴、首次署名、联系方式默认不分享、Turnstile 测试密钥发言、刷新回读和退出。未发送真实邮件。
- **发信验证**使用 [Turnstile 官方测试密钥](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) 和隔离 D1，在 Chrome 完成首次获取、等待 30 秒、重发和登录。模拟令牌已被消费时，接口返回 403，发件箱无新邮件，320 px 页面保留邮箱和正文。正式域名和操作匹配由集成测试模拟，仍需在正式密钥下验收。
- **GitHub 与故障**使用构建后的 Worker 和独立 Miniflare D1，模拟 GitHub 授权、换取身份及 Siteverify。验证取消授权、回复移到下一页后的定位和展开、父项隐藏、重名、账号关联、会话过期和重新登录后手动发布。另用浏览器注入故障，验证存储不可用、分包失败、列表超时、验证码失效、重复点击、异常返回和断线不重放。
- **界面**在 Chrome 用同一组数据核对[改版前](./.scratch/style-qa/before/start-1280.png)、[改版后](./.scratch/style-qa/after/start-1280.png)、[邮箱输入](./.scratch/email-ui/after/email-734.png)、[六位验证码](./.scratch/email-ui/after/partial-734.png)、[手机验证码](./.scratch/email-ui/after/clock-390.png)、[选填联系方式](./.scratch/style-qa/after/contact-390.png)和[回复](./.scratch/style-qa/after/reply-390.png)。320–1440 px 共 17 个宽度检查了 7 种状态，另在 20 个宽度复查长正文、长昵称和超长邮箱，未见横向溢出。截图和 Chrome 联调脚本在 Git 忽略的 `.scratch/style-qa/` 和 `.scratch/email-ui/`。
- **本地入口**复查了 [文章评论](http://localhost:5173/post/iOS-simulator-sync-pasteboard#comments) 和 [絮语回应](http://localhost:5173/thought/live-your-life#comments) 的公开读取、会话查询及邮箱表单。另在 `mailtest` 下通过真实 Turnstile 发送一封验证码，Resend 显示已投递，同一令牌再次验证返回 403。真实 GitHub 授权、HTTPS Cookie 和隔离测试域名仍待验收。

### 登录版本地测量

博客通过 `pnpm typecheck`、相关文件的 Biome 检查和两种 `pnpm build`。普通构建不挂载评论，开启评论的构建与普通构建都输出相同的 13 条路径。Chrome 测试首页、两个列表、两个游戏页和 404，均无评论请求或评论专用分包。长文接近讨论区才并行加载列表和第一页数据，只发一次 GET。打开编辑器才查询一次会话。

| 登录版首次接入时 Chrome 本机测量，每组 8 次，P75 | 桌面 1280 px | 手机 390 px |
| --- | ---: | ---: |
| 开发站长文滚到评论区至空状态可见 | 61 ms | 157 ms |
| 开发站絮语 API 第一次 / 第二次读取 | 16 / 13 ms | 81 / 82 ms |
| 静态构建絮语 LCP，关闭 → 开启评论 | 32 → 44 ms | 32 → 40 ms |
| 静态构建絮语 CLS，关闭 → 开启评论 | 0 → 0 | 0 → 0 |

开发站手机组模拟 75 ms 延迟、下行 1.2 MB/s。Vite 前后两次读取不保证复用连接。构建组均用本机网络，只切换视口。正文和翻篇导航未见跳动。结果不代表线上速度。

**体积仍超过 5 KB 优化目标。** 按构建分包分别 gzip 估算，详情入口扣除共用翻篇模块后约 2.56 KB，列表与回复交互 4.19 KB，只读合计 6.75 KB。打开编辑器再加载署名、验证和提交逻辑 6.05 KB 以及草稿恢复 0.91 KB。选择邮箱登录或关联才加载邮箱表单和 `input-otp`，共 6.07 KB。含邮箱输入的完整 JS 增量约 19.78 KB。未计独立共享依赖，表单 CSS 另计 2.45 KB。这组测量早于邮箱发信接入 Turnstile，当时 `api.js` 传输约 29.5 KB，不含验证框资源。

**限流修正后复测。** 用 Chrome 分别打开关闭和开启评论的生产构建，按每个页面实际请求的本地 JS 文件逐个 gzip 后求差，包含共享依赖和路由清单。长文首屏增加 3.47 KB，滚到评论区后累计 7.66 KB。短絮语首屏已加载回应，累计 8.11 KB。打开编辑器另加 8.84 KB，选择邮箱再加 6.29 KB，累计分别为 22.79 KB 和 23.24 KB。编辑器 CSS 另加 2.40 KB。未计 Turnstile、接口数据和网络开销。首页、两个列表、两个游戏页和 404 均未请求评论接口或评论专用分包。

- [ ] **TODO 优化只读评论的 JS 体积**，目标是 gzip 增量 ≤ 5 KB。按上面的测量方式复测长文和短絮语，区分首屏、只读列表、编辑器和邮箱输入。优先检查列表中仅发言时需要的代码，保留列表与数据并行加载、错误隔离和重试能力。

### 登录版验收清单

| 验收场景 | 必须验证 |
| --- | --- |
| 只读与故障 | 只读请求不查 Session，不加载登录模块。登录服务失败仍可读正文和评论。已登录与未登录的公开响应相同。 |
| GitHub | 首次与回访、取消、无效或重放的 `state`、回调超时和非法返回地址。回到原文、分页和回复，正文不丢失，不自动发布。 |
| 邮箱 | 首次获取和重发分别通过 Turnstile，拒绝过期、重放、操作和域名不符的令牌。覆盖同表单输入及粘贴，换邮箱、过期、重发、错误次数上限、并发核验仅一次成功。验证登录邮箱未获同意时不会写入评论。 |
| 会话 | 刷新和重开浏览器后仍可发言。检查 Cookie 属性、到期、退出、封禁、关联后旧 ID 失效。缺少会话、跨源 POST、伪造署名和旧游客请求均不能写入。 |
| 身份 | 首位读者无后台权限。并发抢同名只有一人成功，保留名受保护。主动关联后两种方式返回同一署名，冲突不合并，旧评论不归户。 |
| 发言 | 同人同目标短时重复返回 409，换目标或超过窗口不误判。与 IP 限流 429 分开测试。保留待审、父项隐藏、Turnstile 过期和断线不重放用例。 |

### 原游客版后端验收记录

在 `../blog-comments-api` 运行 `pnpm check` 可复测。集成测试使用构建后的 Worker、每个用例独立的 Miniflare D1 和真实迁移，模拟清单、Siteverify 和 Access。另用本地开发服务和 Turnstile 测试密钥完成过提交与回读，在浏览器检查过后台登录和注册页。

- [公开接口](../blog-comments-api/test/comments.test.ts) 已覆盖纯文本往返、分页、取消置顶后的时间排序、10 条主评论带 90 条回复、仅传 `parentId` 的多级回复、隐藏父项或根、跨文章拒绝、清单变化、验证码失败、限流和并发错误隔离。
- **联系方式**已覆盖分别填写、同时填写、空白省略和无效输入。确认网站能随主评论和回复返回，后台可读邮箱，公开响应和查重结果不泄露邮箱。
- [管理后台](../blog-comments-api/test/admin.test.ts) 已覆盖缺少 Access 身份或 AUD 不符时拒绝访问、首个管理员注册、重新登录、审核、回复和删除。管理端不要求游客验证码。

### 原游客版博客联调记录

两边使用 Node.js 24，按[后端 README](../blog-comments-api/README.md) 准备本地 D1 和测试密钥。保留已有 `.dev.vars`。两个终端都从博客目录运行，分别执行 `pnpm dev` 和 `pnpm --dir ../blog-comments-api dev --mode blog`。单独启动后端仍可省略模式，使用 8789 端口和样例清单。

```sh
curl -fsS 'http://localhost:5173/comment-paths.json'
curl -i 'http://localhost:5173/api/comments?path=%2Fthought%2Flive-your-life&page=1'
```

- Velite 从已发布条目生成 `.velite/comment-paths.json`，Vite 逐次读取，构建脚本复制同一份清单。当前 6 篇文章和 7 条絮语的清单在开发和两种构建中一致。已验证热增删、改名保留旧键、排除草稿、非法键和重复键构建失败。
- [开发环境](./.env.development) 设 `VITE_COMMENTS_ENABLED=true`，使用 `VITE_TURNSTILE_SITE_KEY` 公开测试密钥。普通构建默认关闭界面，仍生成清单。后端 `COMMENTS_ENABLED` 仅控制写入。
- 博客通过 `pnpm typecheck`、修改文件的 Biome 检查、默认和开启评论的 `pnpm build`。后端通过 `pnpm check` 的 24 组测试。原有独立开发模式和本地管理页均已复查。
- Chrome 通过 `localhost:5173` 在 [iOS 文章](http://localhost:5173/post/iOS-simulator-sync-pasteboard#comments) 和 [Live Your Life](http://localhost:5173/thought/live-your-life#comments) 实际发言、回复、回复另一条回复并刷新回读。本地 D1 新增 4 条测试记录。已验证纯文本、联系方式、公开响应无邮箱、重复发言 409、限流 429 和验证码刷新。
- 另用构建后的 Worker、临时 Miniflare D1 和模拟 Siteverify 验证待审、管理员审核与回复、同名访客、父项或根被隐藏后的 409。未注册或修改持久开发库的管理员。
- 用设计稿数据和故障注入覆盖折叠、分页去重、分包与验证码加载失败、超时、渲染异常、重复点击、迟到结果和提交时切页。实际停掉后端后仍能阅读和翻篇。首页、文章及絮语列表、两个游戏页和 404 没有评论请求或评论专用 JS 请求。

### 游客版本地测量（登录版对照基线）

- 每组 8 次。开发站长文直接滚到评论区至首条内容或空状态出现，P75 为桌面 68 ms、模拟移动网络 151 ms（Chrome，75 ms 延迟，下行 1.2 MB/s）。本地 API 前后两次请求的 P75 分别为 19/15 ms 和 81/82 ms。Vite 代理会关闭连接，不能由此推断同一连接复用收益。
- 本机构建版 `/thought/live-your-life` 接入前后，1280 px 和 390 px 的 LCP P75 分别为 32 → 36 ms、28 → 40 ms，CLS P75 均为 0。正文和翻篇位置不随读取变化。以上为本机观测，真实网络与云端仍需另测。
- JS gzip 按构建分包估算，入口扣除共用翻篇模块后新增约 2.41 KB，列表 3.81 KB，表单及提交 3.11 KB，三者约 9.33 KB，超过 5 KB 目标。分包包含交互、错误隔离、文案和部分图标，未计独立共享依赖。提交逻辑已移出首包。表单 CSS 另计 1.18 KB。Turnstile 的 `api.js` 本次传输约 29.5 KB，不含验证框资源，仅准备发言时请求。
- [桌面文章](./.scratch/comments-qa/post.png)、[手机回复](./.scratch/comments-qa/phone-reply.png) 使用设计稿数据。[真实回复](./.scratch/comments-qa/built-mobile.png) 使用本地 D1。截图和本次浏览器验证脚本留在 Git 忽略的 `.scratch/comments-qa/`。

### 云端工作（未开始）

1. **部署隔离测试环境。** 先发布测试博客清单，配置独立 D1、密钥和管理域名 Access，再绑定域名和同源 Route。验证真实 Access 拦截、后台操作、带查询参数的请求、Turnstile、D1 扫描量、新发、改名、撤稿和回滚。复查首页、旧文章、游戏静态 API、真 404 和 PR 预览。
2. **生产发布。** 测试环境验收后，先发布真实清单，执行迁移并在关闭提交时部署后端。确认管理端保护、公开读取、两种登录和拒绝匿名写入，再发布登录界面并开放提交。

### 浏览器验收

分别在桌面和移动网络下测试首次打开、长时间停留后滚动、点击「回应」和直接访问 `#comments`。确认登录、关联和联系方式仅在对应的私有流程中使用，公开评论和回复无邮箱，网站链接均可正常打开。

| 验收项 | 建议目标 |
| --- | --- |
| 非详情页 | 0 个评论相关请求，0 个评论专用 JS 分包 |
| 长文未接近评论区 | 不请求列表、表单和验证码。正文不等待评论服务。 |
| 首次读取 | 1 次 GET，列表代码与数据并行。目标网络下 API P75 ≤ 200 ms，分开报告首次和复用连接。 |
| 前端体积 | 自研评论代码 gzip 增量以 ≤ 5 KB 为优化目标，单列入口、列表和表单。超出时先分析构成，保留可维护性和故障隔离。Turnstile 单独计量，仅在邮箱表单或准备发言时加载。 |
| 体验 | 记录评论进入视口至内容可见 P75，目标 ≤ 200 ms。与无评论版本对比 LCP、CLS，正文和导航无可见跳动。 |
| 切页与故障 | 不串文，重复点击只发送一次，结果不明时不自动重放。评论报错不触发整页错误边界。 |

监控按接口和状态聚合请求延迟、错误率、响应体积和 D1 扫描行数。此前增加 2,000 条其他文章评论后，评论第一页的读取扫描仍为 413 行，发帖可观测的扫描行数中位数从 224 升至 2,248。复测时用同一组数据对比加索引前后的扫描量，单列路径清单和验证码校验耗时。

**回滚时先关闭提交。** 必要时回滚博客到未挂载评论的构建，再撤评论 Route。保留 D1 和受保护的后台，禁止回滚后重新开放游客写入。升级 Waline 或迁移前保存 [D1 恢复点](https://developers.cloudflare.com/d1/reference/time-travel/)，在测试库验证迁移和旧版兼容性。回滚 Worker 不会回滚数据库。

### 验证码邮件与回复通知

**登录版需要发送验证码，暂不发送评论回复通知。** 验证码由读者认证流程发送，独立于 Waline 通知。选填联系邮箱仅供博主直接联系。将来若启用回复通知，需单独征得订阅同意，明确邮箱的保留和删除方式，再按 [Worker 版说明](https://github.com/walinejs/waline/blob/main/packages/worker/README.md) 配置通知服务，邮件链接指向对应内容的 `#comments`。

Waline 0.3.0 在写库后等待通知处理。单独验证审核前后通知时机、邮件失败、改名后的链接跳转和完整提交耗时。发信失败不能触发重复发帖。

### 早期验证的适用范围

文中的香港连接耗时和发帖扫描量来自原生 Waline 接口，报告位于仓库忽略的 `docs/waline-performance-2026-12-24/`。早期内存 SQLite 验证使用 Worker 0.3.0 和随包的 Core 0.2.0，复现过隐藏主评论后的计数偏差、并发重复写入和管理端只配验证码 Secret 时注册登录失败。当前 `blog-comments-api` 的云端性能和线上浏览器体验仍待测量。
