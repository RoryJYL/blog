# blog

https://blog.rorytech.com —— Rory 的个人博客。纯静态站点，没有运行时服务端。

## 技术栈

| 层     | 选型                                                                                        |
| ------ | ------------------------------------------------------------------------------------------- |
| 框架   | [React Router](https://reactrouter.com/) 8（framework mode，`ssr: false` + 全量 prerender） |
| 构建   | Vite 8（Rolldown 打包，Oxc 转换和压缩 JS）                                                  |
| 内容层 | [Velite](https://velite.js.org/)（`content/` 下的 MDX）                                     |
| 样式   | Tailwind CSS 4（`@tailwindcss/vite`）                                                       |
| 托管   | Cloudflare Workers Static Assets                                                            |

## 命令

```bash
pnpm dev       # velite watch + vite dev（http://localhost:5173）
pnpm build     # velite → react-router build → 生成 atom/sitemap/404
pnpm preview   # 用 wrangler 在本地跑真实产物（http://localhost:8787）
pnpm run deploy  # wrangler deploy（pnpm deploy 是 pnpm 内建命令，必须带 run）
pnpm typecheck # react-router typegen + tsc --noEmit
pnpm images:sync         # 补齐新图片的宽高，清理已删除的引用
pnpm images:sync --force # 同一 URL 换图后，重新获取所有尺寸
```

`pnpm dev` 默认连本地游戏 API（`localhost:8787` / `localhost:8788`）。
`pnpm dev:remote` 使用线上数据。开发时服务端直接读取游戏档案，浏览器通过 Vite 同源代理获取单个游戏的详情。远程开发时在线状态也走代理。

## 本地评论联调

按 [评论服务说明](../blog-comments-api/README.md) 准备本地 D1 和测试密钥。从游客版升级也要在后端补齐 `EMAIL_CODE_SECRET` 并运行 `pnpm db:migrate`。两个项目都使用 Node.js 26（见 [`.nvmrc`](./.nvmrc)），分别在两个终端启动。

```sh
# 在 blog 目录启动博客
pnpm dev

# 在另一个终端从 blog 目录启动评论服务
pnpm --dir ../blog-comments-api dev --mode blog
```

从 [絮语列表](http://localhost:5173/thoughts) 点击「回应」，或打开 [文章评论](http://localhost:5173/post/iOS-simulator-sync-pasteboard#comments)。请使用 `localhost:5173`，Worker 会校验来源并从博客读取 [已发布路径清单](http://localhost:5173/comment-paths.json)。管理后台在 [127.0.0.1:8789/ui/](http://127.0.0.1:8789/ui/)。

公开阅读无需登录。点「写回应」或「回复」后可先写正文，再用 `reader@example.test` 登录，从 [Local Explorer](http://127.0.0.1:8789/cdn-cgi/local/explorer) 的模拟发件箱读取本次验证码。确认公开昵称后手动发布。GitHub 登录需要在后端单独配置 OAuth App，联调回调地址为 `http://localhost:5173/api/comments/auth/github/callback`。

开发环境通过 [.env.development](./.env.development) 开启评论并使用 Turnstile 公开测试密钥。单独开发博客时可用 `VITE_COMMENTS_ENABLED=false pnpm dev` 隐藏入口。普通构建默认关闭界面，仍生成清单。启用界面需在构建时提供 `VITE_COMMENTS_ENABLED=true` 和对应环境的 `VITE_TURNSTILE_SITE_KEY`。私钥只配置在评论 Worker。

评论默认归属当前 URL。改文件名时，用 frontmatter 的 `commentPath` 保留旧键，并在 [重定向表](./public/_redirects) 添加旧 URL 到新 URL 的跳转。草稿不进入清单，非法或重复的键会中止构建。

### 评论编辑器测试

两个项目都安装依赖后，在装有 Chrome 的机器上从博客目录运行。测试使用本地构建产物和隔离的 D1，模拟外部请求。

```sh
pnpm --dir ../blog-comments-api build
VITE_COMMENTS_ENABLED=true VITE_TURNSTILE_SITE_KEY=1x00000000000000000000BB pnpm build
pnpm test:comments:browser
```

### 本地测试真实邮件

按[后端说明](../blog-comments-api/README.md#本地真实发信-mailtest)准备本地 D1 和 `../blog-comments-api/.dev.vars.mailtest`。首次使用时将 [.env.mailtest.example](./.env.mailtest.example) 复制到 `.env.mailtest.local`，填写允许 `localhost` 的 Turnstile 公开站点密钥。两个本地文件均由 Git 忽略。

先停掉占用 5173 和 8789 端口的开发服务，再在博客目录执行 `pnpm dev:mailtest`。该命令同时启动博客和评论 Worker。在 [文章评论](http://localhost:5173/post/iOS-simulator-sync-pasteboard#comments) 选择邮箱登录，使用自己的真实邮箱。每次获取或重发都会通过 Resend 投递，消耗邮件额度。按 Ctrl+C 停止两个服务，常规开发仍使用上面的模拟发件箱。

## 结构

```
app/
├─ entry.client.tsx    # 正常页面由 React Router 接管，静态 404 只挂载页头按钮
├─ root.tsx            # html/head/body + Provider + Header/Footer
├─ routes.ts           # 路由表
└─ routes/             # 每个路由一个模块
content/               # MDX 原文，posts/ 与 thoughts/
lib/
├─ content.server.ts   # 构建期查询，按页面裁剪正文和导航索引
├─ routes-manifest.ts  # prerender 路径清单
├─ mdx.tsx             # MDX function-body → React 组件
├─ content-helpers.ts  # TOC / 摘要 / 阅读时长
└─ content-images.ts   # 提取 Markdown 图片、校验尺寸
scripts/gen-static.mjs # atom.xml、sitemap.xml、404.html、comment-paths.json
```

## 构建期约定

- **游戏档案**：每个平台在预渲染时读取一次线上档案。`lib/playstation-data.ts` 和 `lib/steam-data.ts` 只保留页面用到的字段。HTML 和 `.data` 包含账号、统计和游戏列表，每款游戏按剧透开关的两种状态分别保留前 7 条可见的已解锁记录，重复条目共享引用。完整的奖杯和成就详情保存在 `build/client/api/{trophy-details,achievement-details}/`，打开弹窗时按需读取，同一页面内复用已加载的详情。在线状态仍从 Worker 轮询。
- **新增远程图片**后，运行 `pnpm images:sync`，将 `content/image-sizes.json` 和文章一起提交。同步跳过草稿。构建时 Velite 只读清单，缺少尺寸会报错。未指定封面时使用正文第一张图片。
- **日期**：frontmatter 里的挂钟时间按东八区渲染成 `YYYY-MM-DD`，见 `velite.config.ts`。日期在构建时格式化，客户端不再做时区换算。
- **URL**：索引页是规范路径（`/posts`、`/thoughts`），`/posts/1`、`/thoughts/1` 由 `public/_redirects` 301 过去。
- **404**：`not_found_handling = "404-page"` 由边缘返回真 404 状态码，页面本体来自 prerender 出的 `404.html`。
- **静态文件**：`atom.xml` / `sitemap.xml` / `404.html` 由 `scripts/gen-static.mjs` 生成，不走路由。
