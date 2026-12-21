# blog

https://blog.rorytech.com —— Rory 的个人博客。纯静态站点，没有运行时服务端。

## 技术栈

| 层     | 选型                                                                                        |
| ------ | ------------------------------------------------------------------------------------------- |
| 框架   | [React Router](https://reactrouter.com/) 8（framework mode，`ssr: false` + 全量 prerender） |
| 构建   | Vite 7                                                                                      |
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
scripts/gen-static.mjs # atom.xml、sitemap.xml、404.html
```

## 构建期约定

- **游戏档案**：每个平台在预渲染时读取一次线上档案。`lib/playstation-data.ts` 和 `lib/steam-data.ts` 只保留页面用到的字段。HTML 和 `.data` 包含账号、统计和游戏列表，每款游戏按剧透开关的两种状态分别保留前 7 条可见的已解锁记录，重复条目共享引用。完整的奖杯和成就详情保存在 `build/client/api/{trophy-details,achievement-details}/`，打开弹窗时按需读取，同一页面内复用已加载的详情。在线状态仍从 Worker 轮询。
- **新增远程图片**后，运行 `pnpm images:sync`，将 `content/image-sizes.json` 和文章一起提交。同步跳过草稿。构建时 Velite 只读清单，缺少尺寸会报错。未指定封面时使用正文第一张图片。
- **日期**：frontmatter 里的挂钟时间按东八区渲染成 `YYYY-MM-DD`，见 `velite.config.ts`。日期在构建时格式化，客户端不再做时区换算。
- **URL**：索引页是规范路径（`/posts`、`/thoughts`），`/posts/1`、`/thoughts/1` 由 `public/_redirects` 301 过去。
- **404**：`not_found_handling = "404-page"` 由边缘返回真 404 状态码，页面本体来自 prerender 出的 `404.html`。
- **静态文件**：`atom.xml` / `sitemap.xml` / `404.html` 由 `scripts/gen-static.mjs` 生成，不走路由。
