import { StrictMode, startTransition } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { StaticRouter } from 'react-router'
import { HydratedRouter } from 'react-router/dom'
import { ThemeProvider } from '@/components/theme-provider'
import { HeaderActions } from './components/header'

// 静态 HTML 可能来自上一年。挂载前对齐年份，避免 React 重建整页。
const year = document.querySelector('footer [data-year]')
if (year) year.textContent = String(new Date().getFullYear())

// 静态 404.html 也可能出现在 /post/:slug 等地址。只挂载页头按钮，
// 避免按浏览器地址重新匹配到缺少预渲染数据的路由。
const actions = document.querySelector('header > [data-404-actions]')
if (actions) {
  createRoot(actions).render(
    <StaticRouter location="/404">
      <ThemeProvider>
        <HeaderActions />
      </ThemeProvider>
    </StaticRouter>,
  )
} else {
  startTransition(() => {
    hydrateRoot(
      document,
      <StrictMode>
        <HydratedRouter />
      </StrictMode>,
    )
  })
}
