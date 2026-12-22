import type { ReactNode } from 'react'
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useMatches,
} from 'react-router'
import { Footer } from '@/app/components/footer'
import { Header } from '@/app/components/header'
import { PlaystationStoreProvider } from '@/components/playstation-store-provider'
import { SteamStoreProvider } from '@/components/steam-store-provider'
import { ThemeProvider, themeInitScript } from '@/components/theme-provider'
import { TooltipProvider } from '@/components/ui/tooltip'
import { pageMeta } from '@/lib/meta'
import './globals.css'
import './christmas.css'
import { cn } from '@/lib/tailwind-utils'

export const meta = () => pageMeta("Rory's blog")

// 静态页面按访客打开时的本地日期显示装饰，避免依赖构建日期。
const christmasInitScript = `{
  const today = new Date()
  if (today.getMonth() === 11 && today.getDate() >= 20 && today.getDate() <= 26) {
    document.documentElement.dataset.christmas = ''
  }
}`

export function Layout({ children }: { children: ReactNode }) {
  const isNotFound = useMatches().at(-1)?.id === 'routes/not-found'

  return (
    <html lang="zh-Hans-CN" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: christmasInitScript }} />
        <Meta />
        <Links />
      </head>
      <body
        className={cn(
          'bg-background text-foreground antialiased',
          'has-[dialog[open]]:overflow-hidden',
          'has-[[data-scroll-lock]]:overflow-hidden',
        )}
      >
        <ThemeProvider>
          <PlaystationStoreProvider>
            <SteamStoreProvider>
              <TooltipProvider delayDuration={300}>
                <div
                  className={cn(
                    'flex min-h-svh flex-col wrap-anywhere',
                    '[--site-gutter:max(7.25%,(100%-1120px)/2)]',
                    '[--content-top:24px]',
                    'mobile:[--site-gutter:22px] mobile:[--content-top:16px]',
                  )}
                >
                  <Header isNotFound={isNotFound} />
                  <main className="mx-(--site-gutter) flex-1">{children}</main>
                  <Footer />
                </div>
              </TooltipProvider>
            </SteamStoreProvider>
          </PlaystationStoreProvider>
        </ThemeProvider>
        {!isNotFound && <ScrollRestoration />}
        <Scripts />
      </body>
    </html>
  )
}

export default function App() {
  return <Outlet />
}

export function ErrorBoundary({ error }: { error: unknown }) {
  const isNotFound = isRouteErrorResponse(error) && error.status === 404

  return (
    <section className="py-24 text-center">
      <h1 className="text-4xl font-bold mb-4">
        {isNotFound ? '404' : '出错了'}
      </h1>
      <p className="text-muted-foreground mb-8">
        {isNotFound
          ? '这个页面不存在或者已经搬走了。'
          : '页面渲染时遇到了问题。'}
      </p>
      <a href="/" className="text-link hover:text-emphasis">
        返回首页
      </a>
    </section>
  )
}
