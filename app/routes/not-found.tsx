import { useLayoutEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { getRecentPosts } from '@/lib/content.server'
import { pageMeta } from '@/lib/meta'
import type { Route } from './+types/not-found'

// 静态 404.html 可能出现在 /post/:slug 等地址。先按预渲染的 /404
// 匹配路由，再用 mask 保留访客输入的地址和后退历史。
let originalURL: string | undefined
if (
  typeof document !== 'undefined' &&
  document.getElementById('not-found') &&
  location.pathname !== '/404'
) {
  originalURL = location.pathname + location.search + location.hash
  history.replaceState(history.state, '', '/404')
}

export function loader() {
  return getRecentPosts()
}

export const meta = () => [
  ...pageMeta("页面不存在 | Rory's blog"),
  // 别让 404 页自己被索引
  { name: 'robots', content: 'noindex' },
]

export default function NotFound({
  loaderData: recentPosts,
}: Route.ComponentProps) {
  const navigate = useNavigate()
  useLayoutEffect(() => {
    if (!originalURL) return
    navigate('/404', { replace: true, mask: originalURL })
    originalURL = undefined
  }, [navigate])

  return (
    <div id="not-found" className="py-24">
      <div className="mx-auto max-w-md text-center space-y-6">
        <p className="text-7xl font-bold text-primary/20">404</p>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">这个页面不存在或者已经搬走了</h1>
          <p className="text-muted-foreground">
            可能是链接打错了，也可能是我改过地址。
          </p>
        </div>
        <Link to="/" className="text-link hover:text-emphasis">
          返回首页
        </Link>
      </div>

      {recentPosts.length > 0 && (
        <section className="mx-auto mt-16 max-w-md space-y-2">
          <h2 className="text-sm text-muted-foreground">最近的文章</h2>
          <ul className="divide-y border-y">
            {recentPosts.map((post) => (
              <li key={post.slug}>
                <Link
                  to={post.url}
                  className="block py-3 text-copy hover:text-emphasis"
                >
                  {post.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
