# 博客评论上线与回滚

**下一步是发布路径清单，先保持评论入口和提交关闭。** 博客推送到 `main` 就会自动构建并部署。清单验收通过后，先开放后端提交，再用同一份博客代码重新构建，显示评论入口。第二次构建无需再推一次代码。

## 当前进度

2026-12-27 核对。下列步骤从博客仓库根目录开始，使用 Node.js 24、pnpm、cf 1.4 和 jq。

| 项目 | 状态 |
| --- | --- |
| [Waline 后台](https://comments-admin.rorytech.com/ui/) | 已有 1 位管理员。匿名访问跳转到 Cloudflare Access，账号成员通过后仍需登录 Waline。无需再次注册。 |
| 评论服务 | `blog-comments-api` 已部署。生产 D1 已完成 5 个迁移，读者和评论均为 0。公开列表和匿名会话返回 200。 |
| 生产认证 | GitHub OAuth、Resend、Turnstile 和 Worker Secrets 已配置。真实登录、发信和发评论仍待线上验收。 |
| [路径清单](https://blog.rorytech.com/comment-paths.json) | 当前返回 404。公开读取不查清单，读取成功不能证明可以发评论。 |

两个开关彼此独立。博客的 `VITE_COMMENTS_ENABLED` 控制构建产物里的界面，当前未设置。评论 Worker 的 `COMMENTS_ENABLED` 控制读者提交，生产值为 `"false"`。关掉提交后，读取、登录、验证码发信和管理后台仍可用。

## 1. 先发布清单

- [ ] 在博客仓库检查本次会一起发布的内容。当前待推送范围还包含首页手柄图库的焦点修复。确认生产构建已有 `VITE_TURNSTILE_SITE_KEY`，`VITE_COMMENTS_ENABLED` 未设置或为 `false`。预览环境保持原样。

```sh
git status -sb
git log --oneline origin/main..HEAD
pnpm typecheck
VITE_COMMENTS_ENABLED=false pnpm build
jq -e 'type == "array" and length > 0 and (unique | length) == length' build/client/comment-paths.json
```

- [ ] 确认发布范围后，在 `main` 执行 `git push origin main`。等待 Cloudflare 的 `blog` 生产构建和部署成功，记下这次构建的 Git 提交和部署版本。这个版本可用于隐藏评论入口。
- [ ] 在同一工作目录核对线上清单和本次构建结果。下面的命令只读取公开信息。

```sh
site=https://blog.rorytech.com
curl -fsS "$site/comment-paths.json" |
  jq -e --slurpfile local build/client/comment-paths.json 'sort == ($local[0] | sort)'
curl -fsS "$site/api/comments?path=%2Fpost%2FiOS-simulator-sync-pasteboard&page=1"
curl -fsS "$site/api/comments/session"
curl -sS -o /dev/null -w '%{http_code}\n' https://comments-admin.rorytech.com/ui/
```

清单比较应输出 `true`，列表含 `items` 数组，匿名会话为 `{"user":null}`，后台匿名访问返回 302。打开[文章](https://blog.rorytech.com/post/iOS-simulator-sync-pasteboard)和[絮语](https://blog.rorytech.com/thought/live-your-life)，确认正文正常且没有评论入口。**清单请求失败、内容不一致或后台绕过 Access 时，停在这一步。**

## 2. 开放读者提交

- [ ] 在相邻的 `blog-comments-api` 仓库修改 [cloudflare.config.ts](../blog-comments-api/cloudflare.config.ts)。将 `COMMENTS_ENABLED: bindings.text(live ? "false" : "true")` 改为 `COMMENTS_ENABLED: bindings.text("true")`。单独提交这一处改动，方便回滚。保留现有密钥、路由和 D1 绑定。
- [ ] 在后端目录运行检查和部署预演。

```sh
cd ../blog-comments-api
pnpm check
cf deploy --mode live --dry-run
```

- [ ] 核对目标是 `blog-comments-api`、`blog-comments-prod` 和生产域名，确认开关为 `true`。在同一目录执行 `cf deploy --mode live --prebuilt`。预演和部署之间不要再执行普通构建或测试，它们会覆盖生产产物。
- [ ] 下方匿名请求没有 Cookie、正文或验证码，不能生成评论。开关打开后应返回 `401 login_required`，关闭时为 `503 not_submitted`。若仍返回 503，先检查部署版本和绑定。

```sh
curl -sS -w '\n%{http_code}\n' https://blog.rorytech.com/api/comments \
  -H 'Origin: https://blog.rorytech.com' \
  -H 'Content-Type: application/json' --data '{}'
```

此时知道接口地址的已登录读者已可提交。当前 `COMMENT_AUDIT=false`，有效评论默认直接公开。若希望先审后发，在本次部署前将生产 `COMMENT_AUDIT` 设为 `"true"`。

## 3. 用同一提交开放博客界面

回到博客仓库。下面只改 `blog` 的生产构建变量，保留 Turnstile 公钥。用第一步已验证的 Git 提交重新构建，避免夹带其他改动。

```sh
cd ../blog
blog_tag=$(cf workers scripts search --name blog |
  jq -er '[.[] | select(.script_name == "blog")] | select(length == 1) | .[0].id')
release_sha=$(git rev-parse HEAD)
echo "$blog_tag $release_sha"
```

- [ ] 确认标识非空，`release_sha` 与第一步线上构建的提交相同。若本地已有后续提交，改用第一步记录的完整提交哈希。
- [ ] 以下命令将修改生产配置。确认回读输出为 `true`，即界面已启用且公钥仍在。

```sh
cf builds workers edit "$blog_tag" --production-settings-environment-variables \
  '{"VITE_COMMENTS_ENABLED":{"value":"true","is_secret":false}}' >/dev/null
cf builds workers get "$blog_tag" | jq -e '.production_settings.environment_variables |
  .VITE_COMMENTS_ENABLED.value == "true" and (.VITE_TURNSTILE_SITE_KEY.value | length > 0)'
```

- [ ] 启动第二次生产构建，等待部署成功后刷新文章页。

```sh
cf builds create "$blog_tag" --commit-hash "$release_sha"
```

## 4. 线上验收

**先用 GitHub 登录，再从同一个读者账号关联邮箱。** 分别用两种方式首次登录会创建两个读者，之后无法直接合并。Waline 管理员与前台读者互相独立。

- [ ] 在文章里先写草稿，再登录 GitHub。确认回到原文、草稿仍在、没有自动发布。选定长期使用的昵称，首次保存后不能修改，`Rory` 是保留名。通过 Turnstile 后手动发一条可以公开的评论。
- [ ] 再打开编辑器，点昵称 →「关联邮箱」。验证成功后退出，再用该邮箱登录，确认显示同一昵称。正常流程共发两封验证码，重发会另计一封。每次获取、重发和提交评论都要使用新令牌。
- [ ] 在絮语列表点「回应」，确认跳到对应详情页。同一 IP 连续发言至少间隔 60 秒。用无痕窗口确认文章和絮语各自显示正确，公开响应不含邮箱、IP 或读者 ID。
- [ ] 在 [Waline 后台](https://comments-admin.rorytech.com/ui/) 回复测试评论，检查前台博主署名。用测试内容验证隐藏、恢复和删除。若开启先审后发，确认待审期间访客不可见，批准后再公开。
- [ ] 手机端检查输入、验证码和回复。复查首页、游戏页和不存在的路径，确认浏览正常，真实 404 仍返回 404。

## 出问题时怎么处理

| 现象 | 处理 |
| --- | --- |
| 需要立即停止新评论 | 恢复第二步原来的 `COMMENTS_ENABLED` 表达式，按第二步重新部署并验证匿名探测返回 503。保留 Access、D1 和后台。 |
| 需要隐藏评论界面 | 将第三步设置和回读命令中的 `"true"` 都改为 `"false"`，确认回读通过后再用已确认的博客提交重建。也可先回滚至第一步记录的无入口版本，再改回构建变量，避免下次推送重新开启。 |
| 公开读取正常，提交返回 404 或 503 | `unpublished` 检查路径和 `commentPath`，`not_submitted` 检查后端开关、线上清单、Turnstile 绑定和会话。 |
| 验证失败或收不到邮件 | 检查生产组件主机名和前后端密钥配对，再看 Resend 投递状态。关闭评论提交不会停止验证码发送。 |
| 502 或提交时断网 | 先刷新列表或查看后台，确认是否已写入再决定是否重试。不要自动重发。 |

回滚代码不会回滚 D1。保留生产数据，不要用本地库覆盖。接口细节见 [COMMENTS.md](./COMMENTS.md)，生产绑定和密钥用途见[后端说明](../blog-comments-api/README.md#生产部署)。
